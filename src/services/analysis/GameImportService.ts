// GameImportService — Phase 4 Module A
// Orchestrates PGN preview, validation, single/batch import, and sparing game archiving.

import { PgnParser } from './PgnParser';
import { gameRepository } from './GameRepository';
import {
  ImportedGame,
  ParsedPgnGameResult,
  PgnImportBatchPreview,
} from '../../types/analysis';

function makeGameId(): string {
  return `game-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export class GameImportService {
  /**
   * Produces a validated preview of one or more PGN games without saving yet.
   */
  public static previewImport(rawPgnText: string): PgnImportBatchPreview {
    return PgnParser.parseBatch(rawPgnText);
  }

  /**
   * Commits all valid games from a preview or raw PGN batch into GameRepository.
   */
  public static importPgnText(rawPgnText: string): {
    imported: ImportedGame[];
    invalid: ParsedPgnGameResult[];
  } {
    const preview = PgnParser.parseBatch(rawPgnText);
    const imported = GameImportService.commitValidResults(preview.validGames);
    return { imported, invalid: preview.invalidGames };
  }

  public static commitValidResults(validResults: ParsedPgnGameResult[]): ImportedGame[] {
    const now = new Date().toISOString();
    const saved: ImportedGame[] = [];

    for (const res of validResults) {
      if (!res.valid || !res.game) continue;
      const entity: ImportedGame = {
        ...res.game,
        id: makeGameId(),
        createdAt: now,
        updatedAt: now,
      };
      gameRepository.saveGame(entity);
      saved.push(entity);
    }

    return saved;
  }

  /**
   * Convenience helper to import a recently completed AI Sparring match straight into Game Analysis Lab.
   */
  public static importFromSparringPgn(pgn: string, title?: string): ImportedGame | null {
    const parsed = PgnParser.parseSingleGame(pgn);
    if (!parsed.valid || !parsed.game) return null;
    const now = new Date().toISOString();
    const entity: ImportedGame = {
      ...parsed.game,
      sourceFormat: 'sparring',
      title: title || `AI Sparring (${parsed.game.headers.White} vs ${parsed.game.headers.Black})`,
      id: makeGameId(),
      createdAt: now,
      updatedAt: now,
    };
    gameRepository.saveGame(entity);
    return entity;
  }
}
