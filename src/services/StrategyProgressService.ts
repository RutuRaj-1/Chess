// Strategy Chamber Progress persistence — Phase 4 Module B

const STRATEGY_PROGRESS_KEY = 'chess_atlas_strategy_progress_v1';

export interface StrategyProgressEntry {
  lessonId: string;
  completed: boolean;
  planSelectedId?: string;
  attempts: number;
  updatedAt: string;
}

class StrategyProgressService {
  private map: Record<string, StrategyProgressEntry> = {};
  private listeners: Set<() => void> = new Set();

  constructor() {
    this.load();
  }

  private load(): void {
    if (typeof localStorage === 'undefined') return;
    try {
      const raw = localStorage.getItem(STRATEGY_PROGRESS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { version?: number; entries?: Record<string, StrategyProgressEntry> };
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
        localStorage.setItem(STRATEGY_PROGRESS_KEY, JSON.stringify({ version: 1, entries: this.map }));
      } catch {
        // ignore quota errors
      }
    }
    this.listeners.forEach((fn) => fn());
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  public getAll(): Record<string, StrategyProgressEntry> {
    return { ...this.map };
  }

  public markAttempt(lessonId: string, completed: boolean, planSelectedId?: string): void {
    const prev = this.map[lessonId];
    this.map[lessonId] = {
      lessonId,
      completed: Boolean(prev?.completed || completed),
      planSelectedId: planSelectedId ?? prev?.planSelectedId,
      attempts: (prev?.attempts ?? 0) + 1,
      updatedAt: new Date().toISOString(),
    };
    this.save();
  }
}

export const strategyProgressService = new StrategyProgressService();
