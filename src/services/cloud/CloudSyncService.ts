// CloudSyncService — Phase 5 Module C
// Local-first optional synchronisation engine with explicit opt-in gating,
// offline queue persistence, reconnect flushing, and non-destructive conflict resolution.

import {
  ConflictResolutionChoice,
  SyncConflictRecord,
  SyncEntityType,
  SyncQueueItem,
  SyncStatusSnapshot,
} from '../../types/cloud';
import { getCloudConfig, getSupabaseClient } from './SupabaseClient';
import { AuthService, authService } from './AuthService';
import { SyncQueue } from './SyncQueue';
import { SyncConflictResolver } from './SyncConflictResolver';
import { settingsService } from '../SettingsService';
import { gameRepository } from '../analysis/GameRepository';
import { LocalRepertoireRepository } from '../repertoire/RepertoireRepository';
import { academyProgressService } from '../AcademyProgressService';
import { ImportedGame, GameAnalysisRecord } from '../../types/analysis';
import { RepertoireEntry } from '../../types/repertoire';
import { LearningReview } from '../../types/review';
import { learningReviewService } from '../review/LearningReviewService';
import {
  RealtimeDeltaEvent,
  RealtimeSyncManager,
} from './RealtimeSyncManager';

const SYNC_META_KEY = 'chess_atlas_sync_meta_v1';

export interface RemoteRecordEnvelope {
  entityType: SyncEntityType;
  entityId: string;
  userId: string;
  updatedAt: string;
  payload: unknown;
}

export interface ICloudStoreAdapter {
  upsertRecord(userId: string, item: SyncQueueItem): Promise<void>;
  deleteRecord(userId: string, entityType: SyncEntityType, entityId: string): Promise<void>;
  fetchAllUserRecords(userId: string): Promise<RemoteRecordEnvelope[]>;
}

class SupabaseCloudStoreAdapter implements ICloudStoreAdapter {
  public async upsertRecord(userId: string, item: SyncQueueItem): Promise<void> {
    const client = await getSupabaseClient();
    if (!client) throw new Error('SUPABASE_NOT_CONFIGURED');

    if (item.entityType === 'game') {
      const g = item.payload as ImportedGame;
      const { error } = await client.from('games').upsert({
        id: g.id,
        user_id: userId,
        title: g.title,
        source_format: g.sourceFormat,
        original_pgn: g.originalPgn,
        game_payload: g,
        updated_at: g.updatedAt,
      });
      if (error) throw new Error(error.message);
    } else if (item.entityType === 'analysis') {
      const a = item.payload as GameAnalysisRecord;
      const { error } = await client.from('game_analyses').upsert({
        game_id: a.gameId,
        user_id: userId,
        mode: a.mode,
        engine_version: a.engineVersion,
        analysis_payload: a,
        updated_at: a.completedAt,
      });
      if (error) throw new Error(error.message);
    } else if (item.entityType === 'repertoire') {
      const r = item.payload as RepertoireEntry;
      const { error } = await client.from('repertoires').upsert({
        id: r.id,
        user_id: userId,
        title: r.title,
        color: r.color,
        repertoire_payload: r,
        updated_at: r.updatedAt,
      });
      if (error) throw new Error(error.message);
    } else if (item.entityType === 'progress') {
      const { error } = await client.from('learning_progress').upsert({
        domain_key: item.entityId,
        user_id: userId,
        progress_payload: item.payload,
        updated_at: item.localUpdatedAt,
      });
      if (error) throw new Error(error.message);
    } else if (item.entityType === 'settings') {
      const { error } = await client.from('user_settings').upsert({
        user_id: userId,
        settings_json: item.payload,
        updated_at: item.localUpdatedAt,
      });
      if (error) throw new Error(error.message);
    }
  }

  public async deleteRecord(
    userId: string,
    entityType: SyncEntityType,
    entityId: string
  ): Promise<void> {
    const client = await getSupabaseClient();
    if (!client) throw new Error('SUPABASE_NOT_CONFIGURED');

    const tableMap: Record<SyncEntityType, { table: string; idCol: string }> = {
      game: { table: 'games', idCol: 'id' },
      analysis: { table: 'game_analyses', idCol: 'game_id' },
      repertoire: { table: 'repertoires', idCol: 'id' },
      progress: { table: 'learning_progress', idCol: 'domain_key' },
      settings: { table: 'user_settings', idCol: 'user_id' },
    };
    const meta = tableMap[entityType];
    const { error } = await client
      .from(meta.table)
      .delete()
      .eq('user_id', userId)
      .eq(meta.idCol, entityId);
    if (error) throw new Error(error.message);
  }

  public async fetchAllUserRecords(userId: string): Promise<RemoteRecordEnvelope[]> {
    const client = await getSupabaseClient();
    if (!client) return [];

    const records: RemoteRecordEnvelope[] = [];
    const [gamesRes, analysesRes, repRes, progRes, settingsRes] = await Promise.all([
      client.from('games').select('id, updated_at, game_payload').eq('user_id', userId),
      client.from('game_analyses').select('game_id, updated_at, analysis_payload').eq('user_id', userId),
      client.from('repertoires').select('id, updated_at, repertoire_payload').eq('user_id', userId),
      client.from('learning_progress').select('domain_key, updated_at, progress_payload').eq('user_id', userId),
      client.from('user_settings').select('user_id, updated_at, settings_json').eq('user_id', userId),
    ]);

    for (const row of gamesRes.data ?? []) {
      records.push({
        entityType: 'game',
        entityId: row.id as string,
        userId,
        updatedAt: row.updated_at as string,
        payload: row.game_payload,
      });
    }
    for (const row of analysesRes.data ?? []) {
      records.push({
        entityType: 'analysis',
        entityId: row.game_id as string,
        userId,
        updatedAt: row.updated_at as string,
        payload: row.analysis_payload,
      });
    }
    for (const row of repRes.data ?? []) {
      records.push({
        entityType: 'repertoire',
        entityId: row.id as string,
        userId,
        updatedAt: row.updated_at as string,
        payload: row.repertoire_payload,
      });
    }
    for (const row of progRes.data ?? []) {
      records.push({
        entityType: 'progress',
        entityId: row.domain_key as string,
        userId,
        updatedAt: row.updated_at as string,
        payload: row.progress_payload,
      });
    }
    for (const row of settingsRes.data ?? []) {
      records.push({
        entityType: 'settings',
        entityId: row.user_id as string,
        userId,
        updatedAt: row.updated_at as string,
        payload: row.settings_json,
      });
    }
    return records;
  }
}

export class CloudSyncService {
  private auth: AuthService;
  private store: ICloudStoreAdapter;
  private queue: SyncQueue;
  private realtime: RealtimeSyncManager;
  private conflicts: SyncConflictRecord[] = [];
  private lastSyncedAt: string | null = null;
  private lastError: string | null = null;
  private syncState: SyncStatusSnapshot['syncState'] = 'idle';
  private listeners: Set<(snap: SyncStatusSnapshot) => void> = new Set();

  constructor(options?: {
    auth?: AuthService;
    store?: ICloudStoreAdapter;
    queue?: SyncQueue;
    realtime?: RealtimeSyncManager;
  }) {
    this.auth = options?.auth ?? authService;
    this.store = options?.store ?? new SupabaseCloudStoreAdapter();
    this.queue = options?.queue ?? new SyncQueue();
    this.realtime = options?.realtime ?? new RealtimeSyncManager();

    if (typeof localStorage !== 'undefined') {
      try {
        const meta = localStorage.getItem(SYNC_META_KEY);
        if (meta) {
          const parsed = JSON.parse(meta) as { lastSyncedAt?: string | null };
          this.lastSyncedAt = parsed.lastSyncedAt ?? null;
        }
      } catch {
        // ignore
      }
    }

    // Automatically flush queued changes when network returns & user has opted in
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => {
        void this.syncPendingIfReady();
      });
    }

    this.queue.subscribe(() => this.notify());
    this.realtime.subscribeStatus(() => this.notify());
    this.auth.subscribe(() => {
      void this.reconcileRealtimeLifecycle();
    });
    settingsService.subscribe(() => {
      void this.reconcileRealtimeLifecycle();
    });
  }

  public getStatus(): SyncStatusSnapshot {
    const isConfigured = this.auth.isConfigured() || getCloudConfig().isConfigured;
    const isOnline =
      typeof navigator === 'undefined' || navigator.onLine === undefined
        ? true
        : Boolean(navigator.onLine);
    const cloudSyncOptIn = settingsService.getSettings().cloudSyncOptIn;

    let effectiveState = this.syncState;
    if (!isConfigured || !cloudSyncOptIn) effectiveState = 'disabled';
    else if (!isOnline) effectiveState = 'offline';
    else if (this.conflicts.length > 0) effectiveState = 'conflict';

    const rt = this.realtime.getStatus();
    return {
      isConfigured,
      cloudSyncOptIn,
      isOnline,
      syncState: effectiveState,
      pendingCount: this.queue.getAll().length,
      conflicts: [...this.conflicts],
      lastSyncedAt: this.lastSyncedAt,
      lastError: this.lastError,
      realtimeStatus: rt.status,
      realtimeLastEventAt: rt.lastEventAt,
      realtimeError: rt.lastError,
    };
  }

  public async reconcileRealtimeLifecycle(): Promise<void> {
    const isConfigured = this.auth.isConfigured() || getCloudConfig().isConfigured;
    const cloudSyncOptIn = settingsService.getSettings().cloudSyncOptIn;
    const user = this.auth.getCurrentUser();

    if (!isConfigured || !cloudSyncOptIn || !user) {
      await this.realtime.stop();
      return;
    }

    await this.realtime.start(
      user.userId,
      (delta) => this.handleRealtimeDelta(delta),
      async () => {
        await this.syncPendingIfReady();
      }
    );
  }

  public handleRealtimeDelta(delta: RealtimeDeltaEvent): void {
    const user = this.auth.getCurrentUser();
    if (!user || (delta.userId && delta.userId !== user.userId)) return;

    const entityType =
      delta.entityType === 'repertoire_line' || delta.entityType === 'achievement'
        ? null
        : delta.entityType;
    if (!entityType) return;

    const key = `${entityType}:${delta.entityId}`;
    const localPending = this.queue.getAll().find((i) => i.key === key);

    if (delta.eventType === 'DELETE') {
      if (entityType === 'game') {
        gameRepository.deleteGame(delta.entityId);
      } else if (entityType === 'repertoire') {
        new LocalRepertoireRepository().deleteRepertoire(delta.entityId);
      }
      this.notify();
      return;
    }

    if (localPending && localPending.operation === 'upsert') {
      const conflictMeta = {
        entityType,
        entityId: delta.entityId,
        title:
          ((localPending.payload as Record<string, unknown>)?.title as string) ??
          `${entityType} (${delta.entityId})`,
        localUpdatedAt: localPending.localUpdatedAt,
        remoteUpdatedAt: delta.updatedAt,
        lastSyncedAt: this.lastSyncedAt,
        localPayload: localPending.payload,
        remotePayload: delta.payload,
      };
      if (SyncConflictResolver.hasConflict(conflictMeta)) {
        if (!this.conflicts.some((c) => c.id === `conflict:${key}`)) {
          this.conflicts.push(SyncConflictResolver.buildConflictRecord(conflictMeta));
          this.syncState = 'conflict';
          this.notify();
        }
        return;
      }
    }

    this.applyRemotePayloadToLocal({
      entityType,
      entityId: delta.entityId,
      userId: delta.userId,
      updatedAt: delta.updatedAt,
      payload: delta.payload,
    });
    this.notify();
  }

  public subscribe(fn: (snap: SyncStatusSnapshot) => void): () => void {
    this.listeners.add(fn);
    fn(this.getStatus());
    return () => this.listeners.delete(fn);
  }

  private notify(): void {
    const snap = this.getStatus();
    this.listeners.forEach((fn) => fn(snap));
  }

  public enqueueChange(
    entityType: SyncEntityType,
    entityId: string,
    operation: 'upsert' | 'delete',
    payload: unknown
  ): void {
    if (!settingsService.getSettings().cloudSyncOptIn) return;
    this.queue.enqueue(entityType, entityId, operation, payload);
    this.notify();
  }

  /**
   * Snapshots current local games, analyses, repertoires, and progress into the sync queue
   * ONLY after explicit opt-in & authentication.
   */
  public enqueueAllLocalRecords(): void {
    if (!settingsService.getSettings().cloudSyncOptIn) return;

    for (const g of gameRepository.getAllGames()) {
      this.queue.enqueue('game', g.id, 'upsert', g);
      const a = gameRepository.getAnalysis(g.id);
      if (a) this.queue.enqueue('analysis', g.id, 'upsert', a);
    }

    const repSchema = new LocalRepertoireRepository().loadAll();
    for (const r of repSchema.repertoires) {
      this.queue.enqueue('repertoire', r.id, 'upsert', r);
    }

    this.queue.enqueue('progress', 'academy', 'upsert', academyProgressService.getStore());
    this.queue.enqueue('progress', 'learning_reviews', 'upsert', learningReviewService.getAllReviews());
    this.queue.enqueue('settings', 'user_settings', 'upsert', settingsService.getSettings());
  }

  public async syncPendingIfReady(): Promise<{ synced: number; conflicts: number; error?: string }> {
    const status = this.getStatus();
    const user = this.auth.getCurrentUser();
    if (!status.isConfigured || !status.cloudSyncOptIn || !user) {
      return { synced: 0, conflicts: 0 };
    }
    if (!status.isOnline) {
      this.syncState = 'offline';
      this.notify();
      return { synced: 0, conflicts: 0, error: 'Offline — changes queued safely locally.' };
    }

    this.syncState = 'syncing';
    this.lastError = null;
    this.notify();

    let synced = 0;
    try {
      // 1. Fetch remote state to detect concurrent modifications
      const remoteRecords = await this.store.fetchAllUserRecords(user.userId);
      const pendingItems = this.queue.getAll();
      const pendingKeys = new Set(pendingItems.map((i) => i.key));

      // Detect conflicts for pending local edits that also changed remotely
      for (const remote of remoteRecords) {
        if (remote.userId !== user.userId) continue; // strict ownership boundary check
        const key = `${remote.entityType}:${remote.entityId}`;
        const localPending = pendingItems.find((i) => i.key === key && i.operation === 'upsert');

        if (localPending) {
          const conflictMeta = {
            entityType: remote.entityType,
            entityId: remote.entityId,
            title:
              ((localPending.payload as Record<string, unknown>)?.title as string) ??
              `${remote.entityType} (${remote.entityId})`,
            localUpdatedAt: localPending.localUpdatedAt,
            remoteUpdatedAt: remote.updatedAt,
            lastSyncedAt: this.lastSyncedAt,
            localPayload: localPending.payload,
            remotePayload: remote.payload,
          };

          if (SyncConflictResolver.hasConflict(conflictMeta)) {
            if (!this.conflicts.some((c) => c.id === `conflict:${key}`)) {
              this.conflicts.push(SyncConflictResolver.buildConflictRecord(conflictMeta));
            }
            continue;
          }
        } else if (!pendingKeys.has(key)) {
          // Pull non-conflicting remote record into local repository
          this.applyRemotePayloadToLocal(remote);
        }
      }

      // 2. Upload non-conflicting queued items idempotently
      const conflictIds = new Set(this.conflicts.map((c) => `${c.entityType}:${c.entityId}`));
      for (const item of pendingItems) {
        if (conflictIds.has(item.key)) continue;
        try {
          if (item.operation === 'delete') {
            await this.store.deleteRecord(user.userId, item.entityType, item.entityId);
          } else {
            this.realtime.markLocalWrite(item.key, item.localUpdatedAt);
            await this.store.upsertRecord(user.userId, item);
          }
          this.queue.markSuccess(item.key);
          synced++;
        } catch (err) {
          this.queue.markFailure(item.key, err instanceof Error ? err.message : 'Upload failed');
        }
      }

      this.lastSyncedAt = new Date().toISOString();
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(SYNC_META_KEY, JSON.stringify({ lastSyncedAt: this.lastSyncedAt }));
      }
      this.syncState = this.conflicts.length > 0 ? 'conflict' : 'idle';
      this.notify();
      return { synced, conflicts: this.conflicts.length };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Cloud sync failed.';
      this.lastError = msg;
      this.syncState = 'error';
      this.notify();
      return { synced, conflicts: this.conflicts.length, error: msg };
    }
  }

  public async resolveConflict(
    conflictId: string,
    choice: ConflictResolutionChoice
  ): Promise<void> {
    const conflict = this.conflicts.find((c) => c.id === conflictId);
    if (!conflict) return;

    const { applyToLocal, uploadToRemote } = SyncConflictResolver.resolve(conflict, choice);
    const user = this.auth.getCurrentUser();

    for (const payload of applyToLocal) {
      this.applyRemotePayloadToLocal({
        entityType: conflict.entityType,
        entityId: (payload as Record<string, unknown>)?.id as string || conflict.entityId,
        userId: user?.userId ?? 'local',
        updatedAt: new Date().toISOString(),
        payload,
      });
    }

    for (const payload of uploadToRemote) {
      const entityId = (payload as Record<string, unknown>)?.id as string || conflict.entityId;
      this.queue.enqueue(conflict.entityType, entityId, 'upsert', payload);
    }

    this.conflicts = this.conflicts.filter((c) => c.id !== conflictId);
    // Remove superseded conflict queue entry if keep-remote chosen
    if (choice === 'keep-remote') {
      this.queue.markSuccess(`${conflict.entityType}:${conflict.entityId}`);
    }

    this.syncState = this.conflicts.length > 0 ? 'conflict' : 'idle';
    this.notify();

    if (user && uploadToRemote.length > 0) {
      await this.syncPendingIfReady();
    }
  }

  private applyRemotePayloadToLocal(remote: RemoteRecordEnvelope): void {
    if (remote.entityType === 'game' && remote.payload) {
      gameRepository.saveGame(remote.payload as ImportedGame);
    } else if (remote.entityType === 'analysis' && remote.payload) {
      gameRepository.saveAnalysis(remote.payload as GameAnalysisRecord);
    } else if (remote.entityType === 'repertoire' && remote.payload) {
      const repo = new LocalRepertoireRepository();
      repo.upsertRepertoire(remote.payload as RepertoireEntry);
    } else if (remote.entityType === 'progress' && remote.entityId === 'academy' && remote.payload) {
      academyProgressService.replaceStore(remote.payload as ReturnType<typeof academyProgressService.getStore>);
    } else if (remote.entityType === 'progress' && remote.entityId === 'learning_reviews' && Array.isArray(remote.payload)) {
      learningReviewService.syncExternalItems(remote.payload as LearningReview[]);
    } else if (remote.entityType === 'settings' && remote.payload) {
      const incomingSettings = remote.payload as ReturnType<typeof settingsService.getSettings>;
      if (incomingSettings.updatedAt > settingsService.getSettings().updatedAt) {
        settingsService.replaceSettings(incomingSettings);
      }
    }
  }
}

export const cloudSyncService = new CloudSyncService();
