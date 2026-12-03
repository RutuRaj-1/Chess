// AnalysisJobService — Phase 4 Module A2
// Controlled sequential Stockfish 19 game-analysis pipeline.
// Uses ONE dedicated StockfishService worker instance per job (no per-position worker spam),
// caches evaluations by (fen + mode), supports cancellation/retry, and isolates stale results.

import { Chess } from 'chess.js';
import { StockfishService, DEFAULT_ENGINE_METADATA } from '../engine/StockfishService';
import {
  ANALYSIS_MODE_CONFIGS,
  AnalysisJobProgress,
  AnalysisMode,
  ClassificationThresholds,
  CriticalMoment,
  DEFAULT_CLASSIFICATION_THRESHOLDS,
  GameAnalysisRecord,
  ImportedGame,
  PerspectiveScore,
  PlyEvaluation,
} from '../../types/analysis';
import { EngineAnalysis } from '../../types/chess';
import { gameRepository } from './GameRepository';
import {
  buildCriticalSummary,
  classifyMove,
  isCriticalPly,
  toPerspectiveScore,
} from './MoveClassifier';
import { detectSupportedConcepts, extractSuggestedPuzzles } from './MistakeAnalyzer';

export interface EngineEvaluatorAdapter {
  evaluatePositionAsync: (req: {
    fen: string;
    depth?: number;
    movetime?: number;
    multiPv?: number;
  }) => Promise<EngineAnalysis>;
  stop: () => void;
  getMetadata?: () => { version: string };
}

export type JobProgressListener = (progress: AnalysisJobProgress) => void;

export class AnalysisJobService {
  private engine: EngineEvaluatorAdapter;
  private cache: Map<string, EngineAnalysis> = new Map();
  private listeners: Set<JobProgressListener> = new Set();
  private activeJobId: string | null = null;
  private isCancelled: boolean = false;
  private progress: AnalysisJobProgress = {
    jobId: '',
    gameId: '',
    mode: 'standard',
    status: 'idle',
    currentPly: 0,
    completedPlies: 0,
    totalPlies: 0,
    percent: 0,
  };

  constructor(engineAdapter?: EngineEvaluatorAdapter) {
    // Dedicated engine worker instance — isolated from interactive analysis panel & AI sparring
    this.engine = engineAdapter ?? new StockfishService();
  }

  public getProgress(): AnalysisJobProgress {
    return { ...this.progress };
  }

  public subscribe(listener: JobProgressListener): () => void {
    this.listeners.add(listener);
    listener(this.getProgress());
    return () => this.listeners.delete(listener);
  }

  private emitProgress(patch: Partial<AnalysisJobProgress>): void {
    this.progress = { ...this.progress, ...patch };
    const snap = { ...this.progress };
    this.listeners.forEach((fn) => fn(snap));
  }

  public cancel(): void {
    this.isCancelled = true;
    this.activeJobId = null;
    this.engine.stop();
    if (this.progress.status === 'running' || this.progress.status === 'initializing') {
      this.emitProgress({ status: 'cancelled' });
    }
  }

  public clearCache(): void {
    this.cache.clear();
  }

  public getCacheSize(): number {
    return this.cache.size;
  }

  /**
   * Evaluates a complete ImportedGame position by position sequentially.
   * Guarded by jobId so stale callbacks never mutate another game.
   */
  public async analyzeGame(
    game: ImportedGame,
    mode: AnalysisMode = 'standard',
    thresholds: ClassificationThresholds = DEFAULT_CLASSIFICATION_THRESHOLDS,
    saveToRepository: boolean = true
  ): Promise<GameAnalysisRecord | null> {
    // Cancel any existing job cleanly
    if (this.activeJobId) {
      this.cancel();
    }

    const jobId = `job-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    this.activeJobId = jobId;
    this.isCancelled = false;

    const config = ANALYSIS_MODE_CONFIGS[mode];
    const totalPositions = game.moves.length + 1; // initial/starting position + each ply's resulting position
    const engineVersion = this.engine.getMetadata?.().version ?? DEFAULT_ENGINE_METADATA.version;

    this.emitProgress({
      jobId,
      gameId: game.id,
      mode,
      status: 'initializing',
      currentPly: 0,
      completedPlies: 0,
      totalPlies: totalPositions,
      percent: 0,
      error: undefined,
    });

    const evalAtPosition = async (fen: string): Promise<EngineAnalysis> => {
      const cacheKey = `${fen}::${mode}`;
      const cached = this.cache.get(cacheKey);
      if (cached) return cached;

      let lastErr: unknown;
      for (let attempt = 0; attempt < 2; attempt++) {
        if (this.isCancelled || this.activeJobId !== jobId) {
          throw new Error('ANALYSIS_CANCELLED');
        }
        try {
          const result = await this.engine.evaluatePositionAsync({
            fen,
            depth: config.depth,
            movetime: config.movetimeMs,
            multiPv: config.multiPv,
          });
          if (this.isCancelled || this.activeJobId !== jobId) {
            throw new Error('ANALYSIS_CANCELLED');
          }
          this.cache.set(cacheKey, result);
          return result;
        } catch (err) {
          lastErr = err;
          if (err instanceof Error && err.message === 'ANALYSIS_CANCELLED') {
            throw err;
          }
          // Brief backoff before single retry on transient failure
          await new Promise((r) => setTimeout(r, 80));
        }
      }
      throw lastErr instanceof Error ? lastErr : new Error('ENGINE_FAILURE');
    };

    try {
      this.emitProgress({ status: 'running' });

      // Position evaluations indexed 0..game.moves.length
      const posAnalyses: EngineAnalysis[] = [];

      // Evaluate starting position
      const startAnalysis = await evalAtPosition(game.startingFen);
      posAnalyses.push(startAnalysis);
      this.emitProgress({
        currentPly: 0,
        completedPlies: 1,
        percent: Math.round((1 / totalPositions) * 100),
      });

      // Evaluate position after each move sequentially
      for (let i = 0; i < game.moves.length; i++) {
        if (this.isCancelled || this.activeJobId !== jobId) {
          return null;
        }
        const move = game.moves[i];

        // Check if terminal game state (checkmate/stalemate) — skip unnecessary search
        const boardCheck = new Chess(move.fenAfter);
        let afterAnalysis: EngineAnalysis;
        if (boardCheck.isCheckmate()) {
          const winnerWhite = boardCheck.turn() === 'b'; // side without turn delivered checkmate
          afterAnalysis = {
            depth: config.depth,
            scoreMate: winnerWhite ? 1 : -1,
            winProbability: winnerWhite ? 99 : 1,
            pvUci: [],
            pvSan: [],
            timeMs: 0,
          };
        } else if (boardCheck.isDraw()) {
          afterAnalysis = {
            depth: config.depth,
            scoreCp: 0,
            winProbability: 50,
            pvUci: [],
            pvSan: [],
            timeMs: 0,
          };
        } else {
          afterAnalysis = await evalAtPosition(move.fenAfter);
        }

        posAnalyses.push(afterAnalysis);

        const done = i + 2;
        this.emitProgress({
          currentPly: i + 1,
          completedPlies: done,
          percent: Math.round((done / totalPositions) * 100),
        });
      }

      if (this.isCancelled || this.activeJobId !== jobId) {
        return null;
      }

      // Compute ply evaluations, move classifications, and critical moments
      const plies: PlyEvaluation[] = [];
      const criticalMoments: CriticalMoment[] = [];

      for (let i = 0; i < game.moves.length; i++) {
        const move = game.moves[i];
        const rawBefore = posAnalyses[i];
        const rawAfter = posAnalyses[i + 1];

        const evalBefore: PerspectiveScore = toPerspectiveScore(rawBefore);
        const evalAfter: PerspectiveScore = toPerspectiveScore(rawAfter);

        const legalCount = new Chess(move.fenBefore).moves().length;
        const isForced = legalCount <= 1;
        const bestMoveUci = rawBefore.bestMoveUci ?? move.uci;
        const bestMoveSan = rawBefore.bestMoveSan ?? move.san;

        const cls = classifyMove(
          move.uci,
          bestMoveUci,
          evalBefore,
          evalAfter,
          move.color,
          isForced,
          thresholds
        );

        const plyEval: PlyEvaluation = {
          ply: move.ply,
          moveNumber: move.moveNumber,
          sideToMove: move.color,
          playedSan: move.san,
          playedUci: move.uci,
          fenBefore: move.fenBefore,
          fenAfter: move.fenAfter,
          evalBefore,
          evalAfter,
          cpLossMover: cls.cpLossMover,
          isMateSwing: cls.isMateSwing,
          bestMoveUci,
          bestMoveSan,
          pvUci: rawBefore.pvUci ?? [],
          pvSan: rawBefore.pvSan ?? [],
          candidateLines: rawBefore.candidateLines?.map((c) => ({
            multipv: c.multipv,
            moveUci: c.moveUci,
            moveSan: c.moveSan,
            scoreCp: c.scoreCp,
            scoreMate: c.scoreMate,
            pvSan: c.pvSan,
          })),
          depth: rawBefore.depth ?? config.depth,
          timeMs: rawBefore.timeMs ?? 0,
          engineVersion,
          mode,
          classification: cls.classification,
          isForced,
        };
        plies.push(plyEval);

        if (isCriticalPly(plyEval, thresholds)) {
          const concepts = detectSupportedConcepts(move.fenBefore, move.san, plyEval);
          const moment: CriticalMoment = {
            id: `cm-${game.id}-ply${move.ply}`,
            gameId: game.id,
            ply: move.ply,
            moveNumber: move.moveNumber,
            sideToMove: move.color,
            fenBefore: move.fenBefore,
            playedSan: move.san,
            bestMoveSan,
            bestMoveUci,
            evalBefore,
            evalAfter,
            cpLossMover: cls.cpLossMover,
            isMateSwing: cls.isMateSwing,
            pvSan: rawBefore.pvSan ?? [],
            pvUci: rawBefore.pvUci ?? [],
            classification: cls.classification,
            conceptTags: concepts,
            explanationStatus: 'auto-heuristic',
            summary: buildCriticalSummary(move, plyEval),
          };
          criticalMoments.push(moment);
        }
      }

      const summarize = (side: 'w' | 'b') => {
        const sidePlies = plies.filter((p) => p.sideToMove === side);
        const counts = {
          best: sidePlies.filter((p) => p.classification === 'best' || p.classification === 'forced').length,
          excellent: sidePlies.filter((p) => p.classification === 'excellent').length,
          good: sidePlies.filter((p) => p.classification === 'good').length,
          inaccuracy: sidePlies.filter((p) => p.classification === 'inaccuracy').length,
          mistake: sidePlies.filter((p) => p.classification === 'mistake').length,
          blunder: sidePlies.filter((p) => p.classification === 'blunder').length,
        };
        const avgLoss =
          sidePlies.length > 0
            ? sidePlies.reduce((acc, p) => acc + Math.min(350, p.cpLossMover), 0) / sidePlies.length
            : 0;
        // Transparent heuristic accuracy curve based on average mover centipawn loss
        const accuracyHeuristic = Math.max(0, Math.min(100, Math.round(103.17 * Math.exp(-0.004 * avgLoss))));
        return { accuracyHeuristic, ...counts };
      };

      const suggestedPuzzles = extractSuggestedPuzzles(game.id, criticalMoments, plies);

      const record: GameAnalysisRecord = {
        gameId: game.id,
        mode,
        engineVersion,
        thresholds,
        completedAt: new Date().toISOString(),
        plies,
        criticalMoments,
        suggestedPuzzles,
        whiteSummary: summarize('w'),
        blackSummary: summarize('b'),
      };

      if (saveToRepository) {
        gameRepository.saveAnalysis(record);
      }

      this.activeJobId = null;
      this.emitProgress({ status: 'completed', percent: 100 });
      return record;
    } catch (err) {
      this.activeJobId = null;
      if (err instanceof Error && err.message === 'ANALYSIS_CANCELLED') {
        this.emitProgress({ status: 'cancelled' });
        return null;
      }
      this.emitProgress({
        status: 'error',
        error: err instanceof Error ? err.message : 'Game analysis failed.',
      });
      return null;
    }
  }
}

export const analysisJobService = new AnalysisJobService();
