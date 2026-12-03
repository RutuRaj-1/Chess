// AcademyProgressService — Phase 5 Module B
// Tracks real user interactions & mastery attempts in Tactical Arena, Opening Explorer,
// and Italian Game Lesson without altering existing view contracts.

const ACADEMY_PROGRESS_KEY = 'chess_atlas_academy_progress_v1';

export interface TacticsAttemptRecord {
  puzzleId: string;
  motif: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  solved: boolean;
  firstTryClean: boolean;
  hintsUsed: number;
  attempts: number;
  timestamp: string;
}

export interface OpeningStudyRecord {
  key: string; // e.g. 'lesson:italian-game' or 'opening:italian:giuoco-piano'
  openingId: string;
  title: string;
  completed: boolean;
  visits: number;
  lastStudiedAt: string;
}

export interface AcademyProgressStore {
  version: 1;
  tacticsAttempts: TacticsAttemptRecord[];
  openingStudies: Record<string, OpeningStudyRecord>;
}

function loadStore(): AcademyProgressStore {
  if (typeof localStorage === 'undefined') {
    return { version: 1, tacticsAttempts: [], openingStudies: {} };
  }
  try {
    const raw = localStorage.getItem(ACADEMY_PROGRESS_KEY);
    if (!raw) return { version: 1, tacticsAttempts: [], openingStudies: {} };
    const parsed = JSON.parse(raw) as Partial<AcademyProgressStore>;
    if (parsed.version === 1) {
      return {
        version: 1,
        tacticsAttempts: Array.isArray(parsed.tacticsAttempts) ? parsed.tacticsAttempts : [],
        openingStudies: parsed.openingStudies ?? {},
      };
    }
  } catch {
    // ignore corrupt storage
  }
  return { version: 1, tacticsAttempts: [], openingStudies: {} };
}

export class AcademyProgressService {
  private store: AcademyProgressStore = loadStore();
  private listeners: Set<() => void> = new Set();

  public subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private commit(): void {
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(ACADEMY_PROGRESS_KEY, JSON.stringify(this.store));
      } catch {
        // ignore quota error
      }
    }
    this.listeners.forEach((fn) => fn());
  }

  public getStore(): AcademyProgressStore {
    return {
      version: 1,
      tacticsAttempts: [...this.store.tacticsAttempts],
      openingStudies: { ...this.store.openingStudies },
    };
  }

  public replaceStore(next: AcademyProgressStore): void {
    this.store = next;
    this.commit();
  }

  public recordTacticsOutcome(record: Omit<TacticsAttemptRecord, 'timestamp'>): void {
    const entry: TacticsAttemptRecord = {
      ...record,
      timestamp: new Date().toISOString(),
    };
    this.store.tacticsAttempts = [entry, ...this.store.tacticsAttempts].slice(0, 200);
    this.commit();
  }

  public recordOpeningStudy(openingId: string, key: string, title: string, completed: boolean): void {
    const prev = this.store.openingStudies[key];
    this.store.openingStudies[key] = {
      key,
      openingId,
      title,
      completed: Boolean(prev?.completed || completed),
      visits: (prev?.visits ?? 0) + 1,
      lastStudiedAt: new Date().toISOString(),
    };
    this.commit();
  }

  public resetAll(): void {
    this.store = { version: 1, tacticsAttempts: [], openingStudies: {} };
    this.commit();
  }
}

export const academyProgressService = new AcademyProgressService();
