// RealtimeSyncManager — Phase 6 Module C
// User-scoped Supabase Realtime subscription manager with deduplication, echo suppression,
// reconnect recovery, and zero-reload local state reconciliation.

import { SyncEntityType } from '../../types/cloud';
import { getSupabaseClient } from './SupabaseClient';

export type RealtimeConnectionStatus =
  | 'disconnected'
  | 'connecting'
  | 'subscribed'
  | 'reconnecting'
  | 'error';

export type RealtimeTableName =
  | 'games'
  | 'game_analyses'
  | 'repertoires'
  | 'repertoire_lines'
  | 'learning_progress'
  | 'user_settings'
  | 'achievements';

export interface RealtimeDeltaEvent {
  table: RealtimeTableName;
  eventType: 'INSERT' | 'UPDATE' | 'DELETE';
  entityType: SyncEntityType | 'repertoire_line' | 'achievement';
  entityId: string;
  userId: string;
  updatedAt: string;
  payload: unknown;
}

export interface RealtimeTransport {
  connect(
    userId: string,
    tables: RealtimeTableName[],
    onChange: (raw: {
      table: RealtimeTableName;
      eventType: 'INSERT' | 'UPDATE' | 'DELETE';
      newRow: Record<string, unknown> | null;
      oldRow: Record<string, unknown> | null;
    }) => void,
    onStatus: (status: RealtimeConnectionStatus, err?: string) => void
  ): Promise<() => Promise<void>>;
}

class SupabaseRealtimeTransport implements RealtimeTransport {
  public async connect(
    userId: string,
    tables: RealtimeTableName[],
    onChange: (raw: {
      table: RealtimeTableName;
      eventType: 'INSERT' | 'UPDATE' | 'DELETE';
      newRow: Record<string, unknown> | null;
      oldRow: Record<string, unknown> | null;
    }) => void,
    onStatus: (status: RealtimeConnectionStatus, err?: string) => void
  ): Promise<() => Promise<void>> {
    const client = await getSupabaseClient();
    if (!client) {
      throw new Error('SUPABASE_NOT_CONFIGURED');
    }

    onStatus('connecting');
    const channel = client.channel(`chess_atlas_sync_${userId}`);

    for (const table of tables) {
      channel.on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table,
          filter: `user_id=eq.${userId}`,
        },
        (payload: {
          eventType?: string;
          new?: Record<string, unknown>;
          old?: Record<string, unknown>;
        }) => {
          const evt = (payload.eventType ?? 'UPDATE').toUpperCase() as
            | 'INSERT'
            | 'UPDATE'
            | 'DELETE';
          onChange({
            table,
            eventType: evt,
            newRow: payload.new ?? null,
            oldRow: payload.old ?? null,
          });
        }
      );
    }

    channel.subscribe((status: string, err?: Error) => {
      if (status === 'SUBSCRIBED') onStatus('subscribed');
      else if (status === 'TIMED_OUT' || status === 'CLOSED') {
        onStatus('reconnecting', err?.message);
      } else if (status === 'CHANNEL_ERROR') {
        onStatus('error', err?.message ?? 'Realtime channel error');
      }
    });

    return async () => {
      await client.removeChannel(channel);
    };
  }
}

export const REALTIME_TABLES: RealtimeTableName[] = [
  'games',
  'game_analyses',
  'repertoires',
  'repertoire_lines',
  'learning_progress',
  'user_settings',
  'achievements',
];

export function mapRawRealtimePayload(raw: {
  table: RealtimeTableName;
  eventType: 'INSERT' | 'UPDATE' | 'DELETE';
  newRow: Record<string, unknown> | null;
  oldRow: Record<string, unknown> | null;
}): RealtimeDeltaEvent | null {
  const row = raw.eventType === 'DELETE' ? raw.oldRow ?? raw.newRow : raw.newRow;
  if (!row) return null;

  const userId = String(row.user_id ?? '');
  const updatedAt = String(row.updated_at ?? new Date().toISOString());

  switch (raw.table) {
    case 'games':
      return {
        table: raw.table,
        eventType: raw.eventType,
        entityType: 'game',
        entityId: String(row.id ?? ''),
        userId,
        updatedAt,
        payload: row.game_payload,
      };
    case 'game_analyses':
      return {
        table: raw.table,
        eventType: raw.eventType,
        entityType: 'analysis',
        entityId: String(row.game_id ?? ''),
        userId,
        updatedAt,
        payload: row.analysis_payload,
      };
    case 'repertoires':
      return {
        table: raw.table,
        eventType: raw.eventType,
        entityType: 'repertoire',
        entityId: String(row.id ?? ''),
        userId,
        updatedAt,
        payload: row.repertoire_payload,
      };
    case 'repertoire_lines':
      return {
        table: raw.table,
        eventType: raw.eventType,
        entityType: 'repertoire_line',
        entityId: String(row.id ?? ''),
        userId,
        updatedAt,
        payload: row.line_payload,
      };
    case 'learning_progress':
      return {
        table: raw.table,
        eventType: raw.eventType,
        entityType: 'progress',
        entityId: String(row.domain_key ?? ''),
        userId,
        updatedAt,
        payload: row.progress_payload,
      };
    case 'user_settings':
      return {
        table: raw.table,
        eventType: raw.eventType,
        entityType: 'settings',
        entityId: userId,
        userId,
        updatedAt,
        payload: row.settings_json,
      };
    case 'achievements':
      return {
        table: raw.table,
        eventType: raw.eventType,
        entityType: 'achievement',
        entityId: String(row.id ?? ''),
        userId,
        updatedAt,
        payload: row.metadata,
      };
  }
}

export class RealtimeSyncManager {
  private transport: RealtimeTransport;
  private status: RealtimeConnectionStatus = 'disconnected';
  private activeUserId: string | null = null;
  private disconnectFn: (() => Promise<void>) | null = null;
  private recentLocalEchoes: Map<string, number> = new Map();
  private listeners: Set<(status: RealtimeConnectionStatus, lastEventAt: string | null, lastError: string | null) => void> = new Set();
  private lastEventAt: string | null = null;
  private lastError: string | null = null;

  constructor(transport?: RealtimeTransport) {
    this.transport = transport ?? new SupabaseRealtimeTransport();
  }

  public getStatus(): {
    status: RealtimeConnectionStatus;
    activeUserId: string | null;
    lastEventAt: string | null;
    lastError: string | null;
  } {
    return {
      status: this.status,
      activeUserId: this.activeUserId,
      lastEventAt: this.lastEventAt,
      lastError: this.lastError,
    };
  }

  /**
   * Registers an echo fingerprint for a locally uploaded write so identical realtime
   * callbacks echoing back within a short window are ignored without duplicating work.
   */
  public markLocalWrite(entityKey: string, updatedAt: string): void {
    const sig = `${entityKey}@${updatedAt}`;
    this.recentLocalEchoes.set(sig, Date.now());
    if (this.recentLocalEchoes.size > 200) {
      const oldest = this.recentLocalEchoes.keys().next().value;
      if (oldest) this.recentLocalEchoes.delete(oldest);
    }
  }

  public isEchoedLocalWrite(entityKey: string, updatedAt: string): boolean {
    const sig = `${entityKey}@${updatedAt}`;
    const ts = this.recentLocalEchoes.get(sig);
    if (!ts) return false;
    if (Date.now() - ts < 15_000) return true;
    this.recentLocalEchoes.delete(sig);
    return false;
  }

  public async start(
    userId: string,
    onDelta: (delta: RealtimeDeltaEvent) => void,
    onReconnected?: () => Promise<void> | void
  ): Promise<void> {
    if (this.activeUserId === userId && this.status === 'subscribed') return;
    await this.stop();

    this.activeUserId = userId;
    this.lastError = null;
    this.setStatus('connecting');

    let wasSubscribedBefore = false;

    try {
      this.disconnectFn = await this.transport.connect(
        userId,
        REALTIME_TABLES,
        (raw) => {
          const delta = mapRawRealtimePayload(raw);
          if (!delta) return;
          // Enforce user-isolation even defensively on incoming payload
          if (delta.userId && delta.userId !== userId) return;

          const dedupeKey = `${delta.entityType}:${delta.entityId}`;
          if (delta.eventType !== 'DELETE' && this.isEchoedLocalWrite(dedupeKey, delta.updatedAt)) {
            return;
          }

          this.lastEventAt = new Date().toISOString();
          onDelta(delta);
          this.notify();
        },
        (nextStatus, err) => {
          if (err) this.lastError = err;
          if (nextStatus === 'subscribed') {
            const reconnected = wasSubscribedBefore && this.status === 'reconnecting';
            wasSubscribedBefore = true;
            this.setStatus('subscribed');
            if (reconnected && onReconnected) {
              void onReconnected();
            }
          } else {
            this.setStatus(nextStatus);
          }
        }
      );
    } catch (err) {
      this.lastError = err instanceof Error ? err.message : 'Realtime connection error';
      this.setStatus('error');
    }
  }

  public async stop(): Promise<void> {
    if (this.disconnectFn) {
      try {
        await this.disconnectFn();
      } catch {
        // ignore channel cleanup failure
      }
      this.disconnectFn = null;
    }
    this.activeUserId = null;
    this.setStatus('disconnected');
  }

  public subscribeStatus(
    fn: (status: RealtimeConnectionStatus, lastEventAt: string | null, lastError: string | null) => void
  ): () => void {
    this.listeners.add(fn);
    fn(this.status, this.lastEventAt, this.lastError);
    return () => this.listeners.delete(fn);
  }

  private setStatus(status: RealtimeConnectionStatus): void {
    this.status = status;
    this.notify();
  }

  private notify(): void {
    this.listeners.forEach((fn) => fn(this.status, this.lastEventAt, this.lastError));
  }
}
