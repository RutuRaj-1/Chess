// GameRepository — Phase 4 Module A
// Typed repository abstraction separating original imported games from derived engine analyses
// and suggested puzzles. Cloud-migration friendly versioned JSON persistence via localStorage.

import {
  GameAnalysisRecord,
  ImportedGame,
  SuggestedPuzzle,
} from '../../types/analysis';

const GAMES_STORAGE_KEY = 'chess_atlas_games_v1';
const ANALYSES_STORAGE_KEY = 'chess_atlas_game_analyses_v1';

interface GamesStorageSchema {
  version: 1;
  games: ImportedGame[];
}

interface AnalysesStorageSchema {
  version: 1;
  analyses: Record<string, GameAnalysisRecord>;
}

export interface GameFilterQuery {
  search?: string;
  color?: 'all' | 'white' | 'black';
  result?: 'all' | '1-0' | '0-1' | '1/2-1/2' | '*';
  opening?: string;
  sortBy?: 'date-desc' | 'date-asc' | 'imported-desc';
}

export interface IGameRepository {
  getAllGames(): ImportedGame[];
  getGameById(id: string): ImportedGame | undefined;
  saveGame(game: ImportedGame): void;
  deleteGame(id: string): boolean;
  queryGames(filter: GameFilterQuery): ImportedGame[];
  exportOriginalPgn(id: string): string;
  getAnalysis(gameId: string): GameAnalysisRecord | undefined;
  saveAnalysis(record: GameAnalysisRecord): void;
  updatePuzzleStatus(gameId: string, puzzleId: string, status: SuggestedPuzzle['status']): boolean;
  getAllSavedOrDraftPuzzles(): SuggestedPuzzle[];
  subscribe(listener: () => void): () => void;
}

class LocalGameRepository implements IGameRepository {
  private games: ImportedGame[] = [];
  private analyses: Record<string, GameAnalysisRecord> = {};
  private listeners: Set<() => void> = new Set();

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    if (typeof localStorage === 'undefined') return;
    try {
      const rawGames = localStorage.getItem(GAMES_STORAGE_KEY);
      if (rawGames) {
        const parsed = JSON.parse(rawGames) as Partial<GamesStorageSchema>;
        if (parsed.version === 1 && Array.isArray(parsed.games)) {
          this.games = parsed.games;
        }
      }
      const rawAnalyses = localStorage.getItem(ANALYSES_STORAGE_KEY);
      if (rawAnalyses) {
        const parsed = JSON.parse(rawAnalyses) as Partial<AnalysesStorageSchema>;
        if (parsed.version === 1 && parsed.analyses) {
          this.analyses = parsed.analyses;
        }
      }
    } catch {
      this.games = [];
      this.analyses = {};
    }
  }

  private persistGames(): void {
    if (typeof localStorage !== 'undefined') {
      try {
        const payload: GamesStorageSchema = { version: 1, games: this.games };
        localStorage.setItem(GAMES_STORAGE_KEY, JSON.stringify(payload));
      } catch {
        // Ignore storage quota failure gracefully
      }
    }
    this.notify();
  }

  private persistAnalyses(): void {
    if (typeof localStorage !== 'undefined') {
      try {
        const payload: AnalysesStorageSchema = { version: 1, analyses: this.analyses };
        localStorage.setItem(ANALYSES_STORAGE_KEY, JSON.stringify(payload));
      } catch {
        // Ignore storage quota failure gracefully
      }
    }
    this.notify();
  }

  private notify(): void {
    this.listeners.forEach((fn) => fn());
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  public getAllGames(): ImportedGame[] {
    return [...this.games];
  }

  public getGameById(id: string): ImportedGame | undefined {
    return this.games.find((g) => g.id === id);
  }

  public saveGame(game: ImportedGame): void {
    const idx = this.games.findIndex((g) => g.id === game.id);
    if (idx !== -1) {
      this.games[idx] = { ...game, updatedAt: new Date().toISOString() };
    } else {
      this.games.unshift(game);
    }
    this.persistGames();
  }

  public deleteGame(id: string): boolean {
    const before = this.games.length;
    this.games = this.games.filter((g) => g.id !== id);
    if (this.analyses[id]) {
      delete this.analyses[id];
      this.persistAnalyses();
    }
    this.persistGames();
    return this.games.length < before;
  }

  public queryGames(filter: GameFilterQuery): ImportedGame[] {
    const search = (filter.search ?? '').trim().toLowerCase();
    const opening = (filter.opening ?? '').trim().toLowerCase();
    const color = filter.color ?? 'all';
    const result = filter.result ?? 'all';

    const filtered = this.games.filter((g) => {
      const w = g.headers.White.toLowerCase();
      const b = g.headers.Black.toLowerCase();

      if (search) {
        if (color === 'white' && !w.includes(search)) return false;
        if (color === 'black' && !b.includes(search)) return false;
        if (
          color === 'all' &&
          !w.includes(search) &&
          !b.includes(search) &&
          !g.title.toLowerCase().includes(search)
        ) {
          return false;
        }
      }

      if (result !== 'all' && g.result !== result) return false;

      if (opening) {
        const opStr = `${g.headers.Opening ?? ''} ${g.headers.ECO ?? ''}`.toLowerCase();
        if (!opStr.includes(opening)) return false;
      }

      return true;
    });

    const sortBy = filter.sortBy ?? 'imported-desc';
    filtered.sort((a, b) => {
      if (sortBy === 'date-desc') {
        return (b.headers.Date ?? b.createdAt).localeCompare(a.headers.Date ?? a.createdAt);
      }
      if (sortBy === 'date-asc') {
        return (a.headers.Date ?? a.createdAt).localeCompare(b.headers.Date ?? b.createdAt);
      }
      return b.createdAt.localeCompare(a.createdAt);
    });

    return filtered;
  }

  public exportOriginalPgn(id: string): string {
    return this.getGameById(id)?.originalPgn ?? '';
  }

  public getAnalysis(gameId: string): GameAnalysisRecord | undefined {
    return this.analyses[gameId];
  }

  public saveAnalysis(record: GameAnalysisRecord): void {
    this.analyses[record.gameId] = record;
    this.persistAnalyses();
  }

  public updatePuzzleStatus(
    gameId: string,
    puzzleId: string,
    status: SuggestedPuzzle['status']
  ): boolean {
    const analysis = this.analyses[gameId];
    if (!analysis) return false;
    const puzzle = analysis.suggestedPuzzles.find((p) => p.id === puzzleId);
    if (!puzzle) return false;
    puzzle.status = status;
    this.persistAnalyses();
    return true;
  }

  public getAllSavedOrDraftPuzzles(): SuggestedPuzzle[] {
    const list: SuggestedPuzzle[] = [];
    for (const analysis of Object.values(this.analyses)) {
      for (const puzzle of analysis.suggestedPuzzles) {
        if (puzzle.status !== 'dismissed') {
          list.push(puzzle);
        }
      }
    }
    return list;
  }

  public clearAllForTests(): void {
    this.games = [];
    this.analyses = {};
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(GAMES_STORAGE_KEY);
      localStorage.removeItem(ANALYSES_STORAGE_KEY);
    }
    this.notify();
  }
}

export const gameRepository = new LocalGameRepository();
