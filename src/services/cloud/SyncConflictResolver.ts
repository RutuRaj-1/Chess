// SyncConflictResolver — Phase 5 Module C
// Explicit conflict detection & non-destructive resolution policy.
// Policy: Never silently overwrite concurrently edited local and remote records.

import { ConflictResolutionChoice, SyncConflictRecord, SyncEntityType } from '../../types/cloud';

export interface VersionedRecordMeta {
  entityType: SyncEntityType;
  entityId: string;
  title: string;
  localUpdatedAt: string;
  remoteUpdatedAt: string;
  lastSyncedAt: string | null;
  localPayload: unknown;
  remotePayload: unknown;
}

export class SyncConflictResolver {
  /**
   * Determines whether both local and remote copies modified independently after `lastSyncedAt`.
   */
  public static hasConflict(meta: VersionedRecordMeta): boolean {
    if (!meta.lastSyncedAt) {
      // First sync where both local and remote exist with different payloads/timestamps
      const diffMs = Math.abs(
        new Date(meta.localUpdatedAt).getTime() - new Date(meta.remoteUpdatedAt).getTime()
      );
      return diffMs > 1000 && JSON.stringify(meta.localPayload) !== JSON.stringify(meta.remotePayload);
    }

    const lastSyncMs = new Date(meta.lastSyncedAt).getTime();
    const localMs = new Date(meta.localUpdatedAt).getTime();
    const remoteMs = new Date(meta.remoteUpdatedAt).getTime();

    const localEditedSinceSync = localMs > lastSyncMs + 500;
    const remoteEditedSinceSync = remoteMs > lastSyncMs + 500;

    return (
      localEditedSinceSync &&
      remoteEditedSinceSync &&
      JSON.stringify(meta.localPayload) !== JSON.stringify(meta.remotePayload)
    );
  }

  public static buildConflictRecord(meta: VersionedRecordMeta): SyncConflictRecord {
    return {
      id: `conflict:${meta.entityType}:${meta.entityId}`,
      entityType: meta.entityType,
      entityId: meta.entityId,
      title: meta.title,
      localUpdatedAt: meta.localUpdatedAt,
      remoteUpdatedAt: meta.remoteUpdatedAt,
      localPayload: meta.localPayload,
      remotePayload: meta.remotePayload,
      detectedAt: new Date().toISOString(),
    };
  }

  /**
   * Produces resolved local and remote payloads according to explicit user decision.
   */
  public static resolve(
    conflict: SyncConflictRecord,
    choice: ConflictResolutionChoice
  ): {
    applyToLocal: unknown[];
    uploadToRemote: unknown[];
  } {
    if (choice === 'keep-local') {
      return {
        applyToLocal: [conflict.localPayload],
        uploadToRemote: [conflict.localPayload],
      };
    }
    if (choice === 'keep-remote') {
      return {
        applyToLocal: [conflict.remotePayload],
        uploadToRemote: [],
      };
    }

    // keep-both: retain remote original and clone local copy under a fresh non-colliding ID when applicable
    const baseLocal = conflict.localPayload as Record<string, unknown>;
    const forkedId = `${conflict.entityId}-copy-${Date.now().toString(36)}`;
    const forkedLocal = {
      ...baseLocal,
      id: forkedId,
      title: typeof baseLocal.title === 'string' ? `${baseLocal.title} (Local Copy)` : forkedId,
      updatedAt: new Date().toISOString(),
    };
    return {
      applyToLocal: [conflict.remotePayload, forkedLocal],
      uploadToRemote: [forkedLocal],
    };
  }
}
