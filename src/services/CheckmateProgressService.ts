// Checkmate Vault Progress Service — Phase 4 Module C

const CHECKMATE_PROGRESS_KEY = 'chess_atlas_checkmate_progress_v1';

export interface CheckmateProgressEntry {
  patternId: string;
  solved: boolean;
  patternRecognized: boolean;
  attempts: number;
  updatedAt: string;
}

class CheckmateProgressService {
  private map: Record<string, CheckmateProgressEntry> = {};
  private listeners: Set<() => void> = new Set();

  constructor() {
    this.load();
  }

  private load(): void {
    if (typeof localStorage === 'undefined') return;
    try {
      const raw = localStorage.getItem(CHECKMATE_PROGRESS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { version?: number; entries?: Record<string, CheckmateProgressEntry> };
        if (parsed.version === 1 && parsed.entries) {
          this.map = parsed.entries;
        }
      }
    } catch {
      this.map = {};
    }
  }

  private save(): void {
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(CHECKMATE_PROGRESS_KEY, JSON.stringify({ version: 1, entries: this.map }));
      } catch {
        // ignore quota error
      }
    }
    this.listeners.forEach((fn) => fn());
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  public getAll(): Record<string, CheckmateProgressEntry> {
    return { ...this.map };
  }

  public recordSolved(patternId: string, recognized: boolean): void {
    const prev = this.map[patternId];
    this.map[patternId] = {
      patternId,
      solved: true,
      patternRecognized: Boolean(prev?.patternRecognized || recognized),
      attempts: (prev?.attempts ?? 0) + 1,
      updatedAt: new Date().toISOString(),
    };
    this.save();
  }
}

export const checkmateProgressService = new CheckmateProgressService();
