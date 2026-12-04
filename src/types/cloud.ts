// Cloud Synchronisation, Auth, Profile Settings & Conflict Resolution Types — Phase 5 Module C & Phase 6
import { BoardThemeId, PieceThemeId } from './theme';

export interface CloudConfigState {
  isConfigured: boolean;
  supabaseUrl: string | null;
  reasonIfDisabled?: string;
}

export interface AuthUserSession {
  userId: string;
  email: string;
  displayName?: string;
  lastSignInAt?: string;
}

export type SyncEntityType = 'game' | 'analysis' | 'repertoire' | 'progress' | 'settings';

export interface SyncQueueItem {
  key: string; // idempotent key e.g. "repertoire:rep-123"
  entityType: SyncEntityType;
  entityId: string;
  operation: 'upsert' | 'delete';
  payload: unknown;
  localUpdatedAt: string;
  attempts: number;
  lastError?: string;
}

export interface SyncConflictRecord {
  id: string;
  entityType: SyncEntityType;
  entityId: string;
  title: string;
  localUpdatedAt: string;
  remoteUpdatedAt: string;
  localPayload: unknown;
  remotePayload: unknown;
  detectedAt: string;
}

export type ConflictResolutionChoice = 'keep-local' | 'keep-remote' | 'keep-both';

export interface SyncStatusSnapshot {
  isConfigured: boolean;
  cloudSyncOptIn: boolean;
  isOnline: boolean;
  syncState: 'idle' | 'syncing' | 'error' | 'offline' | 'disabled' | 'conflict';
  pendingCount: number;
  conflicts: SyncConflictRecord[];
  lastSyncedAt: string | null;
  lastError: string | null;
  realtimeStatus?: 'disconnected' | 'connecting' | 'subscribed' | 'reconnecting' | 'error';
  realtimeLastEventAt?: string | null;
  realtimeError?: string | null;
}

export interface UserProfileSettings {
  version: 1;
  displayName: string;
  experienceLevel: 'Beginner' | 'Intermediate' | 'Advanced' | 'Master';
  defaultEngineDepth: number;
  autoAnalyzeOnOpen: boolean;
  boardTheme: BoardThemeId | 'classic-slate';
  pieceTheme?: PieceThemeId;
  showCoordinates?: boolean;
  highlightLastMove?: boolean;
  cloudSyncOptIn: boolean;
  offlineEngineRequested: boolean;
  updatedAt: string;
}

export interface UnifiedLocalExportBundle {
  schemaVersion: 1;
  exportedAt: string;
  source: 'The Chess Atlas';
  profileSettings: UserProfileSettings;
  games: unknown[];
  analyses: Record<string, unknown>;
  repertoires: unknown;
  academyProgress: unknown;
  endgameProgress: unknown;
  strategyProgress: unknown;
  checkmateProgress: unknown;
  grandmasterProgress: unknown;
}
