// SyncQueue — Phase 5 Module C
// Local-first idempotent persistent sync queue with deduplication and offline recovery.

import { SyncEntityType, SyncQueueItem } from '../../types/cloud';

const SYNC_QUEUE_KEY = 'chess_atlas_sync_queue_v1';

export class SyncQueue {
  private items: SyncQueueItem[] = [];
  private listeners: Set<(items: SyncQueueItem[]) => void> = new Set();

  constructor(storageKey: string = SYNC_QUEUE_KEY) {
    this.storageKey = storageKey;
    this.load();
  }

  private readonly storageKey: string;

  private load(): void {
    if (typeof localStorage === 'undefined') return;
    try {
      const raw = localStorage.getItem(this.storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as SyncQueueItem[];
        if (Array.isArray(parsed)) this.items = parsed;
      }
    } catch {
      this.items = [];
    }
  }

  private persist(): void {
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(this.storageKey, JSON.stringify(this.items));
      } catch {
        // ignore quota errors
      }
    }
    const snap = this.getAll();
    this.listeners.forEach((fn) => fn(snap));
  }

  public subscribe(fn: (items: SyncQueueItem[]) => void): () => void {
    this.listeners.add(fn);
    fn(this.getAll());
    return () => this.listeners.delete(fn);
  }

  public getAll(): SyncQueueItem[] {
    return [...this.items];
  }

  /**
   * Idempotently enqueues or updates a pending sync item keyed by `${entityType}:${entityId}`.
   * Prevents duplicate uploads for rapid repeated edits.
   */
  public enqueue(
    entityType: SyncEntityType,
    entityId: string,
    operation: 'upsert' | 'delete',
    payload: unknown
  ): SyncQueueItem {
    const key = `${entityType}:${entityId}`;
    const nextItem: SyncQueueItem = {
      key,
      entityType,
      entityId,
      operation,
      payload,
      localUpdatedAt: new Date().toISOString(),
      attempts: 0,
    };

    const existingIdx = this.items.findIndex((i) => i.key === key);
    if (existingIdx !== -1) {
      this.items[existingIdx] = nextItem;
    } else {
      this.items.push(nextItem);
    }
    this.persist();
    return nextItem;
  }

  public markSuccess(key: string): void {
    this.items = this.items.filter((i) => i.key !== key);
    this.persist();
  }

  public markFailure(key: string, errorMessage: string): void {
    const idx = this.items.findIndex((i) => i.key === key);
    if (idx !== -1) {
      this.items[idx] = {
        ...this.items[idx],
        attempts: this.items[idx].attempts + 1,
        lastError: errorMessage,
      };
      this.persist();
    }
  }

  public clear(): void {
    this.items = [];
    this.persist();
  }
}
