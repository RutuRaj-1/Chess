import { describe, it, expect, beforeEach } from 'vitest';
import {
  RealtimeConnectionStatus,
  RealtimeSyncManager,
  RealtimeTransport,
  RealtimeTableName,
} from './RealtimeSyncManager';
import { AuthService, IAuthBackend } from './AuthService';
import { CloudSyncService, ICloudStoreAdapter } from './CloudSyncService';
import { SyncQueue } from './SyncQueue';
import { settingsService } from '../SettingsService';
import { gameRepository } from '../analysis/GameRepository';

describe('RealtimeSyncManager & CloudSyncService Realtime Reconciliation', () => {
  beforeEach(() => {
    settingsService.deleteAllLocalData();
  });

  it('applies user-scoped live INSERT/UPDATE/DELETE deltas cleanly, ignores echoed own writes and cross-user events, and catches up on reconnect', async () => {
    let emitChange!: (raw: {
      table: RealtimeTableName;
      eventType: 'INSERT' | 'UPDATE' | 'DELETE';
      newRow: Record<string, unknown> | null;
      oldRow: Record<string, unknown> | null;
    }) => void;
    let emitStatus!: (s: RealtimeConnectionStatus, err?: string) => void;
    let disconnectedCount = 0;

    const fakeTransport: RealtimeTransport = {
      connect: async (_userId, _tables, onChange, onStatus) => {
        emitChange = onChange;
        emitStatus = onStatus;
        onStatus('subscribed');
        return async () => {
          disconnectedCount += 1;
        };
      },
    };

    const mockAuthBackend: IAuthBackend = {
      getSession: async () => null,
      signUp: async (email) => ({ success: true, user: { userId: 'user-a', email } }),
      signIn: async (email) => ({ success: true, user: { userId: 'user-a', email } }),
      signOut: async () => ({ success: true, user: null }),
      resetPassword: async () => ({ success: true }),
    };

    const auth = new AuthService(mockAuthBackend);
    await auth.signIn('usera@chessatlas.dev', 'pass');

    let fetchedCount = 0;
    const mockStore: ICloudStoreAdapter = {
      upsertRecord: async () => {},
      deleteRecord: async () => {},
      fetchAllUserRecords: async () => {
        fetchedCount += 1;
        return [];
      },
    };

    const queue = new SyncQueue('rt_test_queue');
    queue.clear();
    const realtime = new RealtimeSyncManager(fakeTransport);
    const syncSvc = new CloudSyncService({ auth, store: mockStore, queue, realtime });

    settingsService.updateSettings({ cloudSyncOptIn: true });
    await syncSvc.reconcileRealtimeLifecycle();
    expect(syncSvc.getStatus().realtimeStatus).toBe('subscribed');

    // 1. Remote INSERT for user-a applies into GameRepository without reload
    emitChange({
      table: 'games',
      eventType: 'INSERT',
      newRow: {
        id: 'rt-game-1',
        user_id: 'user-a',
        updated_at: '2026-12-04T05:00:00Z',
        game_payload: {
          id: 'rt-game-1',
          title: 'Realtime Synced Game',
          sourceFormat: 'pgn',
          originalPgn: '1. e4 e5 *',
          startingFen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
          headers: { White: 'Alice', Black: 'Bob', Result: '*', Event: 'Cloud', Date: '2026.12.04' },
          moves: [],
          importedAt: '2026-12-04T05:00:00Z',
          updatedAt: '2026-12-04T05:00:00Z',
        },
      },
      oldRow: null,
    });
    expect(gameRepository.getGameById('rt-game-1')?.title).toBe('Realtime Synced Game');

    // 2. Echoed local write signature is suppressed cleanly
    realtime.markLocalWrite('game:rt-game-echo', '2026-12-04T05:05:00Z');
    emitChange({
      table: 'games',
      eventType: 'INSERT',
      newRow: {
        id: 'rt-game-echo',
        user_id: 'user-a',
        updated_at: '2026-12-04T05:05:00Z',
        game_payload: { id: 'rt-game-echo', title: 'Echo Ignored' },
      },
      oldRow: null,
    });
    expect(gameRepository.getGameById('rt-game-echo')).toBeUndefined();

    // 3. Cross-user payload filtered defensively
    emitChange({
      table: 'games',
      eventType: 'INSERT',
      newRow: {
        id: 'user-b-secret-game',
        user_id: 'user-b',
        updated_at: '2026-12-04T05:06:00Z',
        game_payload: { id: 'user-b-secret-game', title: 'Leak' },
      },
      oldRow: null,
    });
    expect(gameRepository.getGameById('user-b-secret-game')).toBeUndefined();

    // 4. Remote DELETE removes local record cleanly
    emitChange({
      table: 'games',
      eventType: 'DELETE',
      newRow: null,
      oldRow: { id: 'rt-game-1', user_id: 'user-a' },
    });
    expect(gameRepository.getGameById('rt-game-1')).toBeUndefined();

    // 5. Reconnect transition triggers automatic catch-up sync
    emitStatus('reconnecting');
    emitStatus('subscribed');
    await new Promise((r) => setTimeout(r, 20));
    expect(fetchedCount).toBeGreaterThanOrEqual(1);

    // 6. Opt-out / sign-out cleans up channel
    settingsService.updateSettings({ cloudSyncOptIn: false });
    await syncSvc.reconcileRealtimeLifecycle();
    expect(disconnectedCount).toBeGreaterThanOrEqual(1);
    expect(syncSvc.getStatus().realtimeStatus).toBe('disconnected');
  });
});
