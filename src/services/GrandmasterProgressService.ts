// Grandmaster Archives Progress Service — Phase 4 Module D

const GM_PROGRESS_KEY = 'chess_atlas_gm_progress_v1';

export interface GrandmasterViewRecord {
  gameId: string;
  lastPlyViewed: number;
  predictionsCorrect: number;
  lastViewedAt: string;
}

class GrandmasterProgressService {
  private map: Record<string, GrandmasterViewRecord> = {};
  private listeners: Set<() => void> = new Set();

  constructor() {
    this.load();
  }

  private load(): void {
    if (typeof localStorage === 'undefined') return;
    try {
      const raw = localStorage.getItem(GM_PROGRESS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { version?: number; entries?: Record<string, GrandmasterViewRecord> };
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
        localStorage.setItem(GM_PROGRESS_KEY, JSON.stringify({ version: 1, entries: this.map }));
      } catch {
        // ignore
      }
    }
    this.listeners.forEach((fn) => fn());
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  public getAll(): Record<string, GrandmasterViewRecord> {
    return { ...this.map };
  }

  public getRecentList(): GrandmasterViewRecord[] {
    return Object.values(this.map).sort((a, b) => b.lastViewedAt.localeCompare(a.lastViewedAt));
  }

  public recordView(gameId: string, ply: number, predictedCorrect?: boolean): void {
    const prev = this.map[gameId];
    this.map[gameId] = {
      gameId,
      lastPlyViewed: Math.max(prev?.lastPlyViewed ?? 0, ply),
      predictionsCorrect: (prev?.predictionsCorrect ?? 0) + (predictedCorrect ? 1 : 0),
      lastViewedAt: new Date().toISOString(),
    };
    this.save();
  }
}

export const grandmasterProgressService = new GrandmasterProgressService();
