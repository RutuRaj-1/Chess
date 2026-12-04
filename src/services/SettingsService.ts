// SettingsService — Phase 5 Module E & Data Privacy Controls
// Manages local user profile, board/engine preferences, opt-in cloud sync preference,
// full local JSON export/import, and explicit user-controlled data deletion.

import { UserProfileSettings, UnifiedLocalExportBundle } from '../types/cloud';
import { gameRepository } from './analysis/GameRepository';
import { academyProgressService } from './AcademyProgressService';
import { endgameProgressService } from './EndgameProgressService';
import { LocalRepertoireRepository } from './repertoire/RepertoireRepository';
import { RepertoireStorage } from './repertoire/RepertoireStorage';
import { audioManager } from './AudioManager';
import { learningReviewService } from './review/LearningReviewService';
import { dailyStudyPlannerService } from './missions/DailyStudyPlannerService';
import { studyStreakService } from './missions/StudyStreakService';

const SETTINGS_STORAGE_KEY = 'chess_atlas_user_settings_v1';

export const DEFAULT_USER_SETTINGS: UserProfileSettings = {
  version: 1,
  displayName: 'Atlas Scholar',
  experienceLevel: 'Intermediate',
  defaultEngineDepth: 12,
  autoAnalyzeOnOpen: false,
  boardTheme: 'atlas-obsidian',
  pieceTheme: 'atlas-classic',
  showCoordinates: true,
  highlightLastMove: true,
  cloudSyncOptIn: false, // Explicit opt-in required for cloud uploads
  offlineEngineRequested: false,
  updatedAt: new Date().toISOString(),
};

function loadSettings(): UserProfileSettings {
  if (typeof localStorage === 'undefined') return { ...DEFAULT_USER_SETTINGS };
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_USER_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<UserProfileSettings>;
    if (parsed.version === 1) {
      return { ...DEFAULT_USER_SETTINGS, ...parsed };
    }
  } catch {
    // ignore invalid json
  }
  return { ...DEFAULT_USER_SETTINGS };
}

class SettingsService {
  private settings: UserProfileSettings = loadSettings();
  private listeners: Set<(s: UserProfileSettings) => void> = new Set();

  public getSettings(): UserProfileSettings {
    return { ...this.settings };
  }

  public subscribe(listener: (s: UserProfileSettings) => void): () => void {
    this.listeners.add(listener);
    listener(this.getSettings());
    return () => this.listeners.delete(listener);
  }

  public updateSettings(patch: Partial<Omit<UserProfileSettings, 'version'>>): UserProfileSettings {
    this.settings = {
      ...this.settings,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(this.settings));
      } catch {
        // ignore quota errors
      }
    }
    const snap = this.getSettings();
    this.listeners.forEach((fn) => fn(snap));
    return snap;
  }

  public replaceSettings(next: UserProfileSettings): UserProfileSettings {
    this.settings = { ...DEFAULT_USER_SETTINGS, ...next, version: 1 };
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(this.settings));
      } catch {
        // ignore quota errors
      }
    }
    const snap = this.getSettings();
    this.listeners.forEach((fn) => fn(snap));
    return snap;
  }

  public exportAllLocalData(): UnifiedLocalExportBundle {
    const games = gameRepository.getAllGames();
    const analyses: Record<string, unknown> = {};
    for (const g of games) {
      const a = gameRepository.getAnalysis(g.id);
      if (a) analyses[g.id] = a;
    }

    const repRepo = new LocalRepertoireRepository().loadAll();
    const safeParse = (k: string) => {
      if (typeof localStorage === 'undefined') return {};
      try {
        const v = localStorage.getItem(k);
        return v ? JSON.parse(v) : {};
      } catch {
        return {};
      }
    };

    return {
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      source: 'The Chess Atlas',
      profileSettings: this.getSettings(),
      games,
      analyses,
      repertoires: repRepo,
      academyProgress: academyProgressService.getStore(),
      endgameProgress: endgameProgressService.getAll(),
      strategyProgress: safeParse('chess_atlas_strategy_progress_v1'),
      checkmateProgress: safeParse('chess_atlas_checkmate_progress_v1'),
      grandmasterProgress: safeParse('chess_atlas_gm_progress_v1'),
    };
  }

  public deleteAllLocalData(): void {
    gameRepository.clearAllForTests();
    academyProgressService.resetAll();
    endgameProgressService.resetAll();
    RepertoireStorage.clear();
    if (typeof localStorage !== 'undefined') {
      [
        'chess_atlas_strategy_progress_v1',
        'chess_atlas_checkmate_progress_v1',
        'chess_atlas_gm_progress_v1',
        'chess_atlas_sparring_history_v1',
        'chess_atlas_sync_queue_v1',
        'chess_atlas_sync_meta_v1',
        SETTINGS_STORAGE_KEY,
      ].forEach((k) => localStorage.removeItem(k));
    }
    learningReviewService.clearAll();
    studyStreakService.clearAll();
    dailyStudyPlannerService.clearAll();
    this.settings = { ...DEFAULT_USER_SETTINGS, updatedAt: new Date().toISOString() };
    this.listeners.forEach((fn) => fn(this.getSettings()));
    void audioManager;
  }
}

export const settingsService = new SettingsService();
