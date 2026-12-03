import { describe, it, expect, beforeEach } from 'vitest';
import { AuthService, IAuthBackend } from './AuthService';
import { CloudSyncService, ICloudStoreAdapter, RemoteRecordEnvelope } from './CloudSyncService';
import { SyncQueue } from './SyncQueue';
import { SyncConflictResolver } from './SyncConflictResolver';
import { getCloudConfig } from './SupabaseClient';
import { settingsService } from '../SettingsService';
import { SyncQueueItem } from '../../types/cloud';

describe('Cloud Synchronisation, RLS Scoping, Offline Queue & Conflicts', () => {
  beforeEach(() => {
    settingsService.deleteAllLocalData();
  });

  it('operates cleanly in local-only mode when Supabase env vars are missing', () => {
    const cfg = getCloudConfig();
    expect(cfg.isConfigured).toBe(false);
    expect(cfg.reasonIfDisabled).toContain('local-first');
  });

  it('authenticates cleanly via backend adapter, uploads user-owned records, and deduplicates offline queue', async () => {
    const mockAuthBackend: IAuthBackend = {
      getSession: async () => null,
      signUp: async (email) => ({ success: true, user: { userId: 'user-1', email } }),
      signIn: async (email) => ({ success: true, user: { userId: 'user-1', email } }),
      signOut: async () => ({ success: true, user: null }),
      resetPassword: async () => ({ success: true }),
    };

    const remoteDb: RemoteRecordEnvelope[] = [
      // Record belonging to another user should never pass ownership checks
      {
        entityType: 'game',
        entityId: 'other-user-game',
        userId: 'user-999',
        updatedAt: '2026-12-04T00:00:00Z',
        payload: { id: 'other-user-game', title: 'Private Other User Game' },
      },
    ];

    const uploadedItems: Array<{ userId: string; item: SyncQueueItem }> = [];
    const mockStore: ICloudStoreAdapter = {
      upsertRecord: async (userId, item) => {
        uploadedItems.push({ userId, item });
      },
      deleteRecord: async () => {},
      fetchAllUserRecords: async (userId) => remoteDb.filter((r) => r.userId === userId),
    };

    const auth = new AuthService(mockAuthBackend);
    await auth.signIn('player@chessatlas.dev', 'secret123');
    settingsService.updateSettings({ cloudSyncOptIn: true });

    const queue = new SyncQueue('test_sync_queue_1');
    queue.clear();
    const syncSvc = new CloudSyncService({ auth, store: mockStore, queue });

    // Rapid repeated edits to same repertoire key deduplicate in SyncQueue
    syncSvc.enqueueChange('repertoire', 'rep-1', 'upsert', { id: 'rep-1', title: 'V1' });
    syncSvc.enqueueChange('repertoire', 'rep-1', 'upsert', { id: 'rep-1', title: 'V2' });
    expect(queue.getAll()).toHaveLength(1);

    const res = await syncSvc.syncPendingIfReady();
    expect(res.synced).toBe(1);
    expect(uploadedItems[0].userId).toBe('user-1');
    expect((uploadedItems[0].item.payload as { title: string }).title).toBe('V2');
    expect(queue.getAll()).toHaveLength(0);
  });

  it('detects concurrent local + remote edits and preserves both cleanly without silent overwrite', async () => {
    const conflictCheck = SyncConflictResolver.hasConflict({
      entityType: 'repertoire',
      entityId: 'rep-abc',
      title: 'Sicilian Najdorf',
      localUpdatedAt: '2026-12-04T04:10:00Z',
      remoteUpdatedAt: '2026-12-04T04:11:00Z',
      lastSyncedAt: '2026-12-04T03:00:00Z',
      localPayload: { id: 'rep-abc', title: 'Local Najdorf' },
      remotePayload: { id: 'rep-abc', title: 'Remote Najdorf' },
    });
    expect(conflictCheck).toBe(true);

    const record = SyncConflictResolver.buildConflictRecord({
      entityType: 'repertoire',
      entityId: 'rep-abc',
      title: 'Sicilian Najdorf',
      localUpdatedAt: '2026-12-04T04:10:00Z',
      remoteUpdatedAt: '2026-12-04T04:11:00Z',
      lastSyncedAt: '2026-12-04T03:00:00Z',
      localPayload: { id: 'rep-abc', title: 'Local Najdorf' },
      remotePayload: { id: 'rep-abc', title: 'Remote Najdorf' },
    });

    const keepBoth = SyncConflictResolver.resolve(record, 'keep-both');
    expect(keepBoth.applyToLocal).toHaveLength(2);
    expect(keepBoth.uploadToRemote).toHaveLength(1);
  });

  it('blocks sync upload gracefully when cloudSyncOptIn is false', async () => {
    const mockAuth = new AuthService({
      getSession: async () => ({ userId: 'u1', email: 'u1@example.com' }),
      signUp: async () => ({ success: true }),
      signIn: async () => ({ success: true }),
      signOut: async () => ({ success: true }),
      resetPassword: async () => ({ success: true }),
    });
    await mockAuth.restoreSession();

    const queue = new SyncQueue('test_sync_queue_optout');
    queue.clear();
    const syncSvc = new CloudSyncService({
      auth: mockAuth,
      store: {
        upsertRecord: async () => {
          throw new Error('Must not upload while opt-in is disabled');
        },
        deleteRecord: async () => {},
        fetchAllUserRecords: async () => [],
      },
      queue,
    });

    syncSvc.enqueueChange('game', 'g-1', 'upsert', { id: 'g-1' });
    expect(queue.getAll()).toHaveLength(0);
    const result = await syncSvc.syncPendingIfReady();
    expect(result.synced).toBe(0);
  });
});
