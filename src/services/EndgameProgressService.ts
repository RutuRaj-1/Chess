import { EndgameProgressEntry } from '../types/endgame';

const ENDGAME_PROGRESS_KEY = 'chess_atlas_endgame_progress_v1';

interface StoredProgress {
  version: 1;
  entries: Record<string, EndgameProgressEntry>;
}

function loadStorage(): StoredProgress {
  if (typeof localStorage === 'undefined') {
    return { version: 1, entries: {} };
  }
  try {
    const raw = localStorage.getItem(ENDGAME_PROGRESS_KEY);
    if (!raw) return { version: 1, entries: {} };
    const parsed = JSON.parse(raw) as Partial<StoredProgress>;
    if (parsed.version !== 1 || !parsed.entries) {
      return { version: 1, entries: {} };
    }
    return { version: 1, entries: parsed.entries };
  } catch {
    return { version: 1, entries: {} };
  }
}

function saveStorage(data: StoredProgress): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(ENDGAME_PROGRESS_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

export class EndgameProgressService {
  private store: StoredProgress = loadStorage();
  private listeners: Set<(entries: Record<string, EndgameProgressEntry>) => void> = new Set();

  public getAll(): Record<string, EndgameProgressEntry> {
    return { ...this.store.entries };
  }

  public getEntry(lessonId: string): EndgameProgressEntry {
    return (
      this.store.entries[lessonId] ?? {
        lessonId,
        attempts: 0,
        correctMoves: 0,
        mistakes: 0,
        repeatedMistakes: 0,
        hintsUsed: 0,
        completions: 0,
        accuracyPercent: 100,
        masteryStatus: 'unstarted',
        lastPracticedAt: '',
      }
    );
  }

  public subscribe(fn: (entries: Record<string, EndgameProgressEntry>) => void): () => void {
    this.listeners.add(fn);
    fn(this.getAll());
    return () => this.listeners.delete(fn);
  }

  private commit(): void {
    saveStorage(this.store);
    const snapshot = this.getAll();
    this.listeners.forEach((fn) => fn(snapshot));
  }

  public recordAttemptStart(lessonId: string): void {
    const entry = this.getEntry(lessonId);
    this.store.entries[lessonId] = {
      ...entry,
      attempts: entry.attempts + 1,
      masteryStatus: entry.masteryStatus === 'unstarted' ? 'practicing' : entry.masteryStatus,
      lastPracticedAt: new Date().toISOString(),
    };
    this.commit();
  }

  public recordStepOutcome(
    lessonId: string,
    wasCorrect: boolean,
    wasRepeatedMistake: boolean,
    hintsDelta: number = 0
  ): void {
    const entry = this.getEntry(lessonId);
    const correctMoves = entry.correctMoves + (wasCorrect ? 1 : 0);
    const mistakes = entry.mistakes + (wasCorrect ? 0 : 1);
    const total = correctMoves + mistakes;
    const accuracyPercent = total > 0 ? Math.round((correctMoves / total) * 100) : 100;

    this.store.entries[lessonId] = {
      ...entry,
      correctMoves,
      mistakes,
      repeatedMistakes: entry.repeatedMistakes + (wasRepeatedMistake ? 1 : 0),
      hintsUsed: entry.hintsUsed + hintsDelta,
      accuracyPercent,
      masteryStatus: entry.masteryStatus === 'unstarted' ? 'practicing' : entry.masteryStatus,
      lastPracticedAt: new Date().toISOString(),
    };
    this.commit();
  }

  public recordCompletion(lessonId: string): void {
    const entry = this.getEntry(lessonId);
    const completions = entry.completions + 1;
    const masteryStatus = entry.accuracyPercent >= 80 && completions >= 1 ? 'mastered' : 'practicing';
    this.store.entries[lessonId] = {
      ...entry,
      completions,
      masteryStatus,
      lastPracticedAt: new Date().toISOString(),
    };
    this.commit();
  }

  public resetAll(): void {
    this.store = { version: 1, entries: {} };
    this.commit();
  }
}

export const endgameProgressService = new EndgameProgressService();
