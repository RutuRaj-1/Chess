// GameAnalysisLabView — Phase 4 Modules A, A2, A3, A4
// Complete Personal Game Analysis Laboratory: Game Library, PGN Import,
// Automated Stockfish 19 Multi-Ply Analysis, Interactive Review Board, Evaluation Graph,
// Critical Moments Explorer & Extracted Mistake Puzzle Practice.

import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BookmarkCheck,
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Download,
  FlipHorizontal,
  GitBranch,
  Play,
  Plus,
  Search,
  Sparkles,
  Square as SquareIcon,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import {
  ANALYSIS_MODE_CONFIGS,
  AnalysisJobProgress,
  AnalysisMode,
  CriticalMoment,
  GameAnalysisRecord,
  ImportedGame,
  MoveClassification,
  PlyEvaluation,
  SuggestedPuzzle,
} from '../../types/analysis';
import { gameRepository } from '../../services/analysis/GameRepository';
import { analysisJobService } from '../../services/analysis/AnalysisJobService';
import { sessionManager } from '../../services/ChessController';
import { boardOverlayService } from '../../services/BoardOverlayService';
import { useChessState } from '../../hooks/useChessState';
import { PhaserGameContainer } from '../game/PhaserGameContainer';
import { BoardOverlayControls } from '../engine/BoardOverlayControls';
import { EvaluationGraph } from './EvaluationGraph';
import { GameImportModal } from './GameImportModal';
import { Chess, Square } from 'chess.js';
import { dailyStudyPlannerService } from '../../services/missions/DailyStudyPlannerService';

const BADGE_STYLE: Record<MoveClassification, { bg: string; label: string }> = {
  best: { bg: 'bg-teal-500/20 text-teal-300 border-teal-500/40', label: 'Best' },
  excellent: { bg: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40', label: 'Excellent' },
  good: { bg: 'bg-sky-500/20 text-sky-300 border-sky-500/40', label: 'Good' },
  inaccuracy: { bg: 'bg-amber-500/20 text-amber-300 border-amber-500/40', label: 'Inaccuracy' },
  mistake: { bg: 'bg-orange-500/20 text-orange-300 border-orange-500/40', label: 'Mistake' },
  blunder: { bg: 'bg-red-500/20 text-red-300 border-red-500/40', label: 'Blunder' },
  forced: { bg: 'bg-gray-500/20 text-gray-300 border-gray-500/40', label: 'Forced' },
};

function formatPerspectiveScore(scoreCp?: number, scoreMate?: number): string {
  if (scoreMate !== undefined) {
    return `M${Math.abs(scoreMate)} ${scoreMate > 0 ? '(W)' : '(B)'}`;
  }
  if (scoreCp !== undefined) {
    const val = (scoreCp / 100).toFixed(2);
    return scoreCp >= 0 ? `+${val}` : val;
  }
  return '0.00';
}

// ─── Mistake Drill Modal (Module A4) ──────────────────────────────────────

const MistakeDrillModal: React.FC<{
  puzzle: SuggestedPuzzle;
  onClose: () => void;
  onMarkPractised: () => void;
}> = ({ puzzle, onClose, onMarkPractised }) => {
  const [attemptMove, setAttemptMove] = useState('');
  const [status, setStatus] = useState<'idle' | 'solved' | 'wrong'>('idle');
  const [feedback, setFeedback] = useState('');

  const handleSubmit = () => {
    const raw = attemptMove.trim();
    if (!raw) return;
    try {
      const c = new Chess(puzzle.fen);
      const played = c.move(raw);
      if (!played) {
        setStatus('wrong');
        setFeedback(`"${raw}" is not a legal move in this position.`);
        return;
      }
      if (played.san === puzzle.expectedMoveSan) {
        setStatus('solved');
        setFeedback(`Correct! ${puzzle.expectedMoveSan} resolves the critical position cleanly.`);
        onMarkPractised();
      } else {
        setStatus('wrong');
        setFeedback(
          `You played ${played.san}, whereas the engine found ${puzzle.expectedMoveSan} (${puzzle.continuationSan.join(' ')}).`
        );
      }
    } catch {
      setStatus('wrong');
      setFeedback('Could not parse SAN move. Try notation like Nf3 or Qxd4.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-fadeIn">
      <div className="bg-atlas-card border border-atlas-gold/40 rounded-2xl p-6 max-w-lg w-full space-y-4 shadow-2xl">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
              {puzzle.validationStatus} · Move {puzzle.moveNumber}
            </span>
            <h3 className="font-serif text-lg font-bold text-atlas-ivory mt-1">
              Find Better Than {puzzle.playedMistakeSan}
            </h3>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-atlas-ivory">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-3 rounded-lg bg-atlas-panel border border-atlas-border space-y-2 text-xs">
          <div className="flex flex-wrap gap-1.5">
            {puzzle.conceptTags.map((tag) => (
              <span
                key={tag}
                className="px-2 py-0.5 rounded bg-purple-500/15 text-purple-300 border border-purple-500/30 font-mono text-[10px]"
              >
                {tag}
              </span>
            ))}
          </div>
          <div className="text-gray-400 font-mono text-[11px] break-all">FEN: {puzzle.fen}</div>
          <div className="text-atlas-gold font-semibold">
            {puzzle.solvingSide === 'w' ? 'White to move' : 'Black to move'} — enter the winning SAN move:
          </div>
        </div>

        <div className="flex gap-2">
          <input
            value={attemptMove}
            onChange={(e) => setAttemptMove(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
            placeholder="e.g. Bxf7+ or Nxd5"
            className="flex-1 px-3 py-2 rounded-lg bg-atlas-bg border border-atlas-border font-mono text-xs text-atlas-ivory focus:outline-none focus:border-atlas-gold"
          />
          <button
            onClick={handleSubmit}
            className="px-4 py-2 rounded-lg bg-atlas-gold text-atlas-bg font-bold text-xs hover:brightness-110 transition"
          >
            Compare
          </button>
        </div>

        {feedback && (
          <div
            className={`p-3 rounded-lg border text-xs leading-relaxed ${
              status === 'solved'
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                : 'bg-red-500/15 border-red-500/40 text-red-200'
            }`}
          >
            <p>{feedback}</p>
            <p className="mt-1 text-gray-300">{puzzle.explanation}</p>
          </div>
        )}
      </div>
    </div>
  );
};

// ─── Main GameAnalysisLabView ──────────────────────────────────────────────

interface GameAnalysisLabViewProps {
  initialSelectedGameId?: string | null;
}

export const GameAnalysisLabView: React.FC<GameAnalysisLabViewProps> = ({
  initialSelectedGameId,
}) => {
  const analysisController = sessionManager.getSession('game-analysis');
  const boardState = useChessState(analysisController);

  const [games, setGames] = useState<ImportedGame[]>(() => gameRepository.getAllGames());
  const [selectedGameId, setSelectedGameId] = useState<string | null>(
    () => initialSelectedGameId ?? gameRepository.getAllGames()[0]?.id ?? null
  );
  const [analysisRecord, setAnalysisRecord] = useState<GameAnalysisRecord | undefined>(() =>
    selectedGameId ? gameRepository.getAnalysis(selectedGameId) : undefined
  );
  const [jobProgress, setJobProgress] = useState<AnalysisJobProgress>(() =>
    analysisJobService.getProgress()
  );

  // Filters for Game Library
  const [searchTerm, setSearchTerm] = useState('');
  const [colorFilter, setColorFilter] = useState<'all' | 'white' | 'black'>('all');
  const [resultFilter, setResultFilter] = useState<'all' | '1-0' | '0-1' | '1/2-1/2' | '*'>('all');
  const [openingFilter, setOpeningFilter] = useState('');
  const [sortBy, setSortBy] = useState<'date-desc' | 'date-asc' | 'imported-desc'>('imported-desc');

  // Interactive Review State
  const [currentPly, setCurrentPly] = useState<number>(0);
  const [analysisMode, setAnalysisMode] = useState<AnalysisMode>('standard');
  const [showImportModal, setShowImportModal] = useState(false);
  const [activeDrillPuzzle, setActiveDrillPuzzle] = useState<SuggestedPuzzle | null>(null);
  const [candidatePreviewLine, setCandidatePreviewLine] = useState<{
    baseFen: string;
    moves: string[];
    stepIdx: number;
  } | null>(null);

  useEffect(() => {
    sessionManager.setActiveSession('game-analysis');
    const unsubRepo = gameRepository.subscribe(() => {
      setGames(gameRepository.getAllGames());
      if (selectedGameId) {
        setAnalysisRecord(gameRepository.getAnalysis(selectedGameId));
      }
    });
    const unsubJob = analysisJobService.subscribe((prog) => {
      setJobProgress(prog);
    });
    return () => {
      unsubRepo();
      unsubJob();
      boardOverlayService.clearPositionOverlays();
    };
  }, [selectedGameId]);

  const filteredGames = useMemo(
    () =>
      gameRepository.queryGames({
        search: searchTerm,
        color: colorFilter,
        result: resultFilter,
        opening: openingFilter,
        sortBy,
      }),
    [games, searchTerm, colorFilter, resultFilter, openingFilter, sortBy]
  );

  const selectedGame = useMemo(
    () => games.find((g) => g.id === selectedGameId) ?? null,
    [games, selectedGameId]
  );

  // Sync analysisRecord whenever selected game changes
  useEffect(() => {
    if (!selectedGameId) {
      setAnalysisRecord(undefined);
      return;
    }
    setAnalysisRecord(gameRepository.getAnalysis(selectedGameId));
    navigateToPly(0, selectedGame ?? undefined);
  }, [selectedGameId]);

  // Helper: non-destructive replay into isolated 'game-analysis' session
  const navigateToPly = (targetPly: number, explicitGame?: ImportedGame) => {
    const game = explicitGame ?? selectedGame;
    if (!game) return;
    const clamped = Math.max(0, Math.min(game.moves.length, targetPly));
    setCandidatePreviewLine(null);

    sessionManager.setActiveSession('game-analysis');
    analysisController.loadFen(game.startingFen, false);
    for (let i = 0; i < clamped; i++) {
      analysisController.makeSanMove(game.moves[i].san, false);
    }
    setCurrentPly(clamped);
  };

  // Sync visual board arrows for the current ply evaluation
  useEffect(() => {
    if (!analysisRecord || currentPly === 0 || candidatePreviewLine) {
      if (!candidatePreviewLine) {
        boardOverlayService.setEngineAnalysis(null);
      }
      return;
    }

    // Show best move & candidate moves for the position BEFORE the current move or AFTER?
    // When viewing ply K (just played), plyEval[K-1] corresponds to the move just made (best move BEFORE ply K),
    // and plyEval[K] (if exists) shows best move FOR next ply. Show best move before ply K if critical, else next move!
    const evalForPlayedMove = analysisRecord.plies[currentPly - 1];
    if (!evalForPlayedMove) {
      boardOverlayService.setEngineAnalysis(null);
      return;
    }

    const candidates = evalForPlayedMove.candidateLines ?? [];
    const best = evalForPlayedMove.bestMoveUci;
    const alt1 = candidates.find((c) => c.multipv === 2)?.moveUci;

    if (best && best.length >= 4 && evalForPlayedMove.playedUci !== best) {
      boardOverlayService.setEngineAnalysis(
        {
          depth: evalForPlayedMove.depth,
          bestMoveUci: best,
          bestMoveSan: evalForPlayedMove.bestMoveSan,
          pvUci: evalForPlayedMove.pvUci,
          pvSan: evalForPlayedMove.pvSan,
          candidateLines: alt1
            ? [
                { multipv: 1, depth: evalForPlayedMove.depth, moveUci: best, moveSan: evalForPlayedMove.bestMoveSan, pvUci: evalForPlayedMove.pvUci, pvSan: evalForPlayedMove.pvSan },
                { multipv: 2, depth: evalForPlayedMove.depth, moveUci: alt1, moveSan: candidates[1]?.moveSan, pvUci: [alt1], pvSan: candidates[1]?.pvSan ?? [] },
              ]
            : undefined,
        },
        null
      );
    } else {
      boardOverlayService.setEngineAnalysis(null);
    }
  }, [analysisRecord, currentPly, candidatePreviewLine]);

  const handleStartAnalysis = async () => {
    if (!selectedGame) return;
    const result = await analysisJobService.analyzeGame(selectedGame, analysisMode);
    if (result && result.gameId === selectedGame.id) {
      setAnalysisRecord(result);
    }
  };

  const handleCancelAnalysis = () => {
    analysisJobService.cancel();
  };

  const handleExportOriginalPgn = (game: ImportedGame) => {
    const pgn = gameRepository.exportOriginalPgn(game.id);
    if (!pgn) return;
    const blob = new Blob([pgn], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${game.headers.White}-vs-${game.headers.Black}.pgn`.replace(/\s+/g, '_');
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExploreCandidateLine = (fenBefore: string, movesSan: string[], stepIdx: number) => {
    sessionManager.setActiveSession('game-analysis');
    analysisController.loadFen(fenBefore, false);
    for (let i = 0; i <= stepIdx; i++) {
      analysisController.makeSanMove(movesSan[i], false);
    }
    setCandidatePreviewLine({ baseFen: fenBefore, moves: movesSan, stepIdx });
  };

  const currentMoveRecord = currentPly > 0 && selectedGame ? selectedGame.moves[currentPly - 1] : null;
  const currentPlyEval: PlyEvaluation | undefined =
    currentPly > 0 && analysisRecord ? analysisRecord.plies[currentPly - 1] : undefined;
  const currentCriticalMoment: CriticalMoment | undefined = analysisRecord?.criticalMoments.find(
    (m) => m.ply === currentPly
  );

  const isRunningThisGame =
    (jobProgress.status === 'running' || jobProgress.status === 'initializing') &&
    jobProgress.gameId === selectedGame?.id;

  return (
    <div className="p-6 max-w-[1440px] mx-auto space-y-5 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-atlas-border">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-teal-400 mb-1">
            <Activity className="w-4 h-4" />
            <span>PERSONAL GAME ANALYSIS LABORATORY</span>
          </div>
          <h1 className="font-serif text-2xl font-bold text-atlas-ivory">
            Game Review & Mistake Laboratory
          </h1>
          <p className="text-sm text-gray-400 mt-1">
            Import PGN games from Chess.com or Lichess, run queued Stockfish 19 analysis, inspect critical swings, and train your mistakes.
          </p>
        </div>

        <button
          onClick={() => setShowImportModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-atlas-gold to-amber-500 text-atlas-bg text-xs font-bold hover:brightness-110 active:scale-95 transition shadow-gold-glow"
        >
          <Plus className="w-4 h-4" />
          <span>Import PGN Games</span>
        </button>
      </div>

      {/* Game Library Bar + Filters */}
      <div className="rounded-xl bg-atlas-card border border-atlas-border p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 flex-1">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search player..."
                className="pl-8 pr-3 py-1.5 rounded-lg bg-atlas-bg border border-atlas-border text-xs text-atlas-ivory focus:outline-none focus:border-atlas-gold w-44"
              />
            </div>

            <select
              value={colorFilter}
              onChange={(e) => setColorFilter(e.target.value as typeof colorFilter)}
              className="px-2.5 py-1.5 rounded-lg bg-atlas-bg border border-atlas-border text-xs text-gray-300"
            >
              <option value="all">Any Colour</option>
              <option value="white">Player as White</option>
              <option value="black">Player as Black</option>
            </select>

            <select
              value={resultFilter}
              onChange={(e) => setResultFilter(e.target.value as typeof resultFilter)}
              className="px-2.5 py-1.5 rounded-lg bg-atlas-bg border border-atlas-border text-xs text-gray-300"
            >
              <option value="all">All Results</option>
              <option value="1-0">1-0 (White won)</option>
              <option value="0-1">0-1 (Black won)</option>
              <option value="1/2-1/2">1/2-1/2 (Draw)</option>
              <option value="*">* (Incomplete)</option>
            </select>

            <input
              type="text"
              value={openingFilter}
              onChange={(e) => setOpeningFilter(e.target.value)}
              placeholder="Filter opening / ECO..."
              className="px-3 py-1.5 rounded-lg bg-atlas-bg border border-atlas-border text-xs text-atlas-ivory w-40"
            />

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="px-2.5 py-1.5 rounded-lg bg-atlas-bg border border-atlas-border text-xs text-gray-300"
            >
              <option value="imported-desc">Recently Imported</option>
              <option value="date-desc">Game Date (Newest)</option>
              <option value="date-asc">Game Date (Oldest)</option>
            </select>
          </div>

          <span className="text-xs font-mono text-gray-400">
            {filteredGames.length} {filteredGames.length === 1 ? 'game' : 'games'} in library
          </span>
        </div>

        {/* Horizontal scrollable selector cards */}
        {filteredGames.length === 0 ? (
          <div className="py-6 text-center text-xs text-gray-500">
            No imported games match your filter. Click <strong>Import PGN Games</strong> to load a Chess.com/Lichess PGN or paste moves.
          </div>
        ) : (
          <div className="flex gap-2.5 overflow-x-auto pb-1">
            {filteredGames.map((g) => {
              const isSelected = g.id === selectedGame?.id;
              const hasAnalysis = Boolean(gameRepository.getAnalysis(g.id));
              return (
                <div
                  key={g.id}
                  onClick={() => setSelectedGameId(g.id)}
                  className={`min-w-[240px] max-w-[260px] p-3 rounded-xl border cursor-pointer transition shrink-0 ${
                    isSelected
                      ? 'bg-atlas-gold/15 border-atlas-gold/50 shadow-md'
                      : 'bg-atlas-panel/70 border-atlas-border hover:bg-atlas-hover'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] font-mono mb-1">
                    <span className="text-atlas-goldDim uppercase">{g.headers.ECO || g.sourceFormat}</span>
                    <span className="text-gray-300 font-bold">{g.result}</span>
                  </div>
                  <div className="text-xs font-semibold text-atlas-ivory truncate">
                    {g.headers.White} vs {g.headers.Black}
                  </div>
                  <div className="flex items-center justify-between mt-1.5 text-[10px] text-gray-400">
                    <span>{g.totalPlies} ply · {g.headers.Date || 'No date'}</span>
                    {hasAnalysis && <span className="text-teal-400 font-mono">Analysed</span>}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Main 3-Column Game Analysis Studio */}
      {selectedGame && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left Panel — Game Information, Critical Moments & Puzzles (3 cols) */}
            <div className="lg:col-span-3 space-y-4">
              <div className="rounded-xl bg-atlas-card border border-atlas-border p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono uppercase tracking-wider text-atlas-goldDim">
                    Game Metadata
                  </span>
                  <div className="flex gap-1.5">
                    <button
                      onClick={() => handleExportOriginalPgn(selectedGame)}
                      title="Export Original PGN"
                      className="p-1.5 rounded border border-atlas-border text-gray-300 hover:text-atlas-gold"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => {
                        gameRepository.deleteGame(selectedGame.id);
                        setSelectedGameId(gameRepository.getAllGames()[0]?.id ?? null);
                      }}
                      title="Delete Game"
                      className="p-1.5 rounded border border-red-500/30 text-red-400 hover:bg-red-500/10"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-gray-400">White</span>
                    <span className="text-atlas-ivory font-semibold">
                      {selectedGame.headers.White}
                      {selectedGame.headers.WhiteElo ? ` (${selectedGame.headers.WhiteElo})` : ''}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Black</span>
                    <span className="text-atlas-ivory font-semibold">
                      {selectedGame.headers.Black}
                      {selectedGame.headers.BlackElo ? ` (${selectedGame.headers.BlackElo})` : ''}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Result</span>
                    <span className="font-mono text-atlas-gold font-bold">{selectedGame.result}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-gray-400 shrink-0">Opening</span>
                    <span className="text-gray-200 text-right truncate">
                      {selectedGame.headers.ECO ? `[${selectedGame.headers.ECO}] ` : ''}
                      {selectedGame.headers.Opening || 'Standard'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Date / TC</span>
                    <span className="font-mono text-gray-300">
                      {selectedGame.headers.Date || '—'} · {selectedGame.headers.TimeControl || '—'}
                    </span>
                  </div>
                </div>

                {analysisRecord && (
                  <div className="pt-3 border-t border-atlas-border/60 grid grid-cols-2 gap-2 text-xs">
                    <div className="p-2 rounded bg-atlas-panel border border-atlas-border">
                      <div className="text-[10px] text-gray-400">White Est. Acc.</div>
                      <div className="font-mono font-bold text-amber-200">
                        {analysisRecord.whiteSummary.accuracyHeuristic}%
                      </div>
                      <div className="text-[10px] text-gray-500">
                        {analysisRecord.whiteSummary.blunder}B / {analysisRecord.whiteSummary.mistake}M /{' '}
                        {analysisRecord.whiteSummary.inaccuracy}I
                      </div>
                    </div>
                    <div className="p-2 rounded bg-atlas-panel border border-atlas-border">
                      <div className="text-[10px] text-gray-400">Black Est. Acc.</div>
                      <div className="font-mono font-bold text-sky-200">
                        {analysisRecord.blackSummary.accuracyHeuristic}%
                      </div>
                      <div className="text-[10px] text-gray-500">
                        {analysisRecord.blackSummary.blunder}B / {analysisRecord.blackSummary.mistake}M /{' '}
                        {analysisRecord.blackSummary.inaccuracy}I
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Critical Moments List */}
              <div className="rounded-xl bg-atlas-card border border-atlas-border p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono uppercase tracking-wider text-atlas-goldDim flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                    <span>Critical Moments</span>
                  </span>
                  <span className="text-[10px] font-mono text-gray-400">
                    {analysisRecord?.criticalMoments.length ?? 0}
                  </span>
                </div>

                {!analysisRecord ? (
                  <p className="text-xs text-gray-500">Run game analysis to surface key inflection points.</p>
                ) : analysisRecord.criticalMoments.length === 0 ? (
                  <p className="text-xs text-emerald-400">Clean game — no major evaluation swings detected!</p>
                ) : (
                  <div className="space-y-1.5 max-h-56 overflow-y-auto">
                    {analysisRecord.criticalMoments.map((cm) => (
                      <button
                        key={cm.id}
                        onClick={() => navigateToPly(cm.ply)}
                        className={`w-full text-left p-2.5 rounded-lg border text-xs transition ${
                          currentPly === cm.ply
                            ? 'bg-amber-500/15 border-amber-400/50'
                            : 'bg-atlas-panel border-atlas-border hover:bg-atlas-hover'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-bold text-atlas-ivory">
                            {cm.moveNumber}
                            {cm.sideToMove === 'w' ? '.' : '...'} {cm.playedSan}
                          </span>
                          <span className={`px-1.5 py-0.2 text-[10px] font-mono rounded border ${BADGE_STYLE[cm.classification].bg}`}>
                            {BADGE_STYLE[cm.classification].label}
                          </span>
                        </div>
                        <div className="text-[11px] text-teal-300 font-mono mt-0.5">
                          Best: {cm.bestMoveSan} ({cm.conceptTags.join(', ')})
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Extracted Draft Training Puzzles (Module A4) */}
              {analysisRecord && analysisRecord.suggestedPuzzles.length > 0 && (
                <div className="rounded-xl bg-atlas-card border border-atlas-border p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono uppercase tracking-wider text-purple-300 flex items-center gap-1.5">
                      <Target className="w-3.5 h-3.5 text-purple-400" />
                      <span>Mistake-to-Lesson Drills</span>
                    </span>
                    <span className="text-[10px] font-mono text-gray-400">
                      {analysisRecord.suggestedPuzzles.filter((p) => p.status !== 'dismissed').length}
                    </span>
                  </div>

                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {analysisRecord.suggestedPuzzles
                      .filter((p) => p.status !== 'dismissed')
                      .map((pz) => (
                        <div
                          key={pz.id}
                          className="p-2.5 rounded-lg bg-atlas-panel border border-atlas-border space-y-1.5 text-xs"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-atlas-ivory font-semibold">
                              Move {pz.moveNumber}: Fix {pz.playedMistakeSan}
                            </span>
                            <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-atlas-bg text-gray-400 uppercase">
                              {pz.status}
                            </span>
                          </div>
                          <div className="text-[10px] text-purple-300 font-mono">
                            {pz.conceptTags.join(' · ')}
                          </div>
                          <div className="flex gap-1.5 pt-1">
                            <button
                              onClick={() => {
                                navigateToPly(pz.sourcePly - 1);
                                setActiveDrillPuzzle(pz);
                              }}
                              className="flex-1 py-1 rounded bg-purple-600/25 border border-purple-500/40 text-purple-200 font-semibold text-[11px] hover:bg-purple-600/40 transition"
                            >
                              Practise
                            </button>
                            <button
                              onClick={() =>
                                gameRepository.updatePuzzleStatus(selectedGame.id, pz.id, 'saved')
                              }
                              title="Save Puzzle"
                              className="px-2 py-1 rounded border border-atlas-border text-emerald-300 hover:bg-emerald-500/15"
                            >
                              <BookmarkCheck className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() =>
                                gameRepository.updatePuzzleStatus(selectedGame.id, pz.id, 'dismissed')
                              }
                              title="Dismiss"
                              className="px-2 py-1 rounded border border-atlas-border text-gray-400 hover:text-red-400"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </div>

            {/* Center Panel — Interactive Phaser Board & Move List (5 cols) */}
            <div className="lg:col-span-5 flex flex-col items-center space-y-3">
              <PhaserGameContainer className="w-full" />

              {/* Navigation Controls */}
              <div className="w-full flex items-center justify-between p-2.5 rounded-xl bg-atlas-card border border-atlas-border">
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => navigateToPly(0)}
                    disabled={currentPly === 0}
                    className="p-2 rounded-lg bg-atlas-panel border border-atlas-border text-gray-300 hover:text-atlas-gold disabled:opacity-40"
                    title="Start position"
                  >
                    <ChevronFirst className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => navigateToPly(currentPly - 1)}
                    disabled={currentPly === 0}
                    className="p-2 rounded-lg bg-atlas-panel border border-atlas-border text-gray-300 hover:text-atlas-gold disabled:opacity-40"
                    title="Previous move"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => navigateToPly(currentPly + 1)}
                    disabled={currentPly >= selectedGame.moves.length}
                    className="p-2 rounded-lg bg-atlas-panel border border-atlas-border text-gray-300 hover:text-atlas-gold disabled:opacity-40"
                    title="Next move"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => navigateToPly(selectedGame.moves.length)}
                    disabled={currentPly >= selectedGame.moves.length}
                    className="p-2 rounded-lg bg-atlas-panel border border-atlas-border text-gray-300 hover:text-atlas-gold disabled:opacity-40"
                    title="Final position"
                  >
                    <ChevronLast className="w-4 h-4" />
                  </button>
                </div>

                <span className="font-mono text-xs text-gray-400">
                  Ply {currentPly} / {selectedGame.moves.length}
                </span>

                <button
                  onClick={() =>
                    analysisController.setOrientation(
                      analysisController.getOrientation() === 'white' ? 'black' : 'white'
                    )
                  }
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-atlas-panel border border-atlas-border text-xs text-gray-300 hover:text-atlas-gold"
                >
                  <FlipHorizontal className="w-3.5 h-3.5" />
                  <span>Flip</span>
                </button>
              </div>

              {/* Scrollable Move History Strip (Non-destructive navigation) */}
              <div className="w-full rounded-xl bg-atlas-card border border-atlas-border p-3">
                <div className="flex flex-wrap gap-1 max-h-32 overflow-y-auto font-mono text-xs">
                  {selectedGame.moves.map((m, idx) => {
                    const ply = idx + 1;
                    const plyEval = analysisRecord?.plies[idx];
                    const isSelected = currentPly === ply && !candidatePreviewLine;
                    const critRing =
                      plyEval?.classification === 'blunder'
                        ? 'border-red-500/60 text-red-300'
                        : plyEval?.classification === 'mistake'
                        ? 'border-orange-500/50 text-orange-300'
                        : plyEval?.classification === 'inaccuracy'
                        ? 'border-amber-500/40 text-amber-300'
                        : 'border-atlas-border text-gray-300';
                    return (
                      <button
                        key={ply}
                        onClick={() => navigateToPly(ply)}
                        className={`px-2 py-0.5 rounded border text-[11px] transition ${
                          isSelected
                            ? 'bg-atlas-gold text-atlas-bg border-atlas-gold font-bold'
                            : `bg-atlas-panel/70 hover:text-atlas-gold ${critRing}`
                        }`}
                      >
                        {m.color === 'w' ? `${m.moveNumber}. ` : ''}
                        {m.san}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right Panel — Automated Engine Job Runner & Move Analysis (4 cols) */}
            <div className="lg:col-span-4 space-y-4">
              {/* Stockfish Batch Analysis Controller */}
              <div className="rounded-xl bg-atlas-card border border-atlas-border p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="font-serif text-sm font-bold text-atlas-ivory flex items-center gap-2">
                    <Cpu className="w-4 h-4 text-teal-400" />
                    <span>Automated Game Review</span>
                  </div>
                  <span className="text-[10px] font-mono text-gray-400">Stockfish 19 Lite</span>
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  {(['quick', 'standard', 'deep'] as AnalysisMode[]).map((modeKey) => {
                    const cfg = ANALYSIS_MODE_CONFIGS[modeKey];
                    return (
                      <button
                        key={modeKey}
                        disabled={isRunningThisGame}
                        onClick={() => setAnalysisMode(modeKey)}
                        className={`py-2 px-2 rounded-lg border text-xs font-semibold transition ${
                          analysisMode === modeKey
                            ? 'bg-teal-500/20 border-teal-400/50 text-teal-300'
                            : 'bg-atlas-panel border-atlas-border text-gray-400 hover:text-atlas-ivory'
                        }`}
                      >
                        {cfg.label.split(' ')[0]}
                      </button>
                    );
                  })}
                </div>

                <p className="text-[11px] text-gray-400 leading-relaxed">
                  {ANALYSIS_MODE_CONFIGS[analysisMode].description}
                </p>

                {isRunningThisGame ? (
                  <div data-testid="analysis-progress" className="space-y-2">
                    <div className="flex justify-between text-xs font-mono text-teal-300">
                      <span>
                        Evaluating ply {jobProgress.currentPly} / {selectedGame.moves.length}
                      </span>
                      <span>{jobProgress.percent}%</span>
                    </div>
                    <div className="h-2 bg-atlas-bg rounded-full overflow-hidden border border-atlas-border">
                      <div
                        className="h-full bg-gradient-to-r from-teal-500 to-emerald-400 transition-all duration-200"
                        style={{ width: `${jobProgress.percent}%` }}
                      />
                    </div>
                    <button
                      onClick={handleCancelAnalysis}
                      className="w-full flex items-center justify-center gap-2 py-2 rounded-lg bg-red-500/20 border border-red-500/40 text-xs font-bold text-red-300 hover:bg-red-500/30 transition"
                    >
                      <SquareIcon className="w-3.5 h-3.5 fill-current" />
                      <span>Cancel Analysis</span>
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={handleStartAnalysis}
                    className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 text-white text-xs font-bold hover:brightness-110 transition"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>{analysisRecord ? 'Re-run Stockfish Game Review' : 'Analyse Full Game'}</span>
                  </button>
                )}

                {jobProgress.status === 'error' && jobProgress.error && (
                  <div className="p-2 rounded bg-red-500/15 border border-red-500/30 text-xs text-red-300">
                    {jobProgress.error}
                  </div>
                )}
              </div>

              {/* Selected Move Inspection Card */}
              <div className="rounded-xl bg-atlas-card border border-atlas-border p-4 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-atlas-border/60">
                  <span className="font-serif text-sm font-bold text-atlas-ivory flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-atlas-gold" />
                    <span>Move Evaluation</span>
                  </span>
                  {currentPlyEval && (
                    <span className={`text-[11px] font-mono px-2 py-0.5 rounded border ${BADGE_STYLE[currentPlyEval.classification].bg}`}>
                      {BADGE_STYLE[currentPlyEval.classification].label}
                    </span>
                  )}
                </div>

                {currentMoveRecord ? (
                  <div className="space-y-2.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-sm font-bold text-atlas-ivory">
                        {currentMoveRecord.moveNumber}
                        {currentMoveRecord.color === 'w' ? '.' : '...'} {currentMoveRecord.san}
                      </span>
                      {currentPlyEval && (
                        <span className="font-mono text-teal-300 font-bold">
                          Eval:{' '}
                          {formatPerspectiveScore(
                            currentPlyEval.evalAfter.scoreCp,
                            currentPlyEval.evalAfter.scoreMate
                          )}
                        </span>
                      )}
                    </div>

                    {currentMoveRecord.comment && (
                      <div className="p-2.5 rounded-lg bg-atlas-panel border border-atlas-border text-gray-300">
                        <span className="text-[10px] font-mono text-atlas-goldDim uppercase block mb-0.5">
                          PGN Annotation
                        </span>
                        {currentMoveRecord.comment}
                      </div>
                    )}

                    {currentPlyEval && (
                      <>
                        <div className="grid grid-cols-2 gap-2">
                          <div className="p-2 rounded bg-atlas-panel border border-atlas-border">
                            <div className="text-[10px] text-gray-400">Engine Top Choice</div>
                            <div className="font-mono font-bold text-teal-300">
                              {currentPlyEval.bestMoveSan}
                            </div>
                          </div>
                          <div className="p-2 rounded bg-atlas-panel border border-atlas-border">
                            <div className="text-[10px] text-gray-400">Eval Loss (Heuristic)</div>
                            <div className="font-mono font-bold text-amber-300">
                              {(currentPlyEval.cpLossMover / 100).toFixed(2)} pawns
                            </div>
                          </div>
                        </div>

                        {currentCriticalMoment && (
                          <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-200 leading-relaxed">
                            <strong className="block text-[11px] text-amber-300 mb-0.5">
                              Critical Moment ({currentCriticalMoment.conceptTags.join(', ')})
                            </strong>
                            {currentCriticalMoment.summary}
                          </div>
                        )}

                        {/* Interactive Candidate Line Navigator */}
                        {currentPlyEval.pvSan.length > 0 && (
                          <div className="p-2.5 rounded-lg bg-atlas-panel border border-atlas-border space-y-1.5">
                            <div className="flex items-center justify-between text-[10px] font-mono text-gray-400 uppercase">
                              <span className="flex items-center gap-1">
                                <GitBranch className="w-3 h-3 text-indigo-400" />
                                Best Line (click move to inspect)
                              </span>
                              {candidatePreviewLine && (
                                <button
                                  onClick={() => navigateToPly(currentPly)}
                                  className="text-atlas-gold hover:underline"
                                >
                                  Return to game
                                </button>
                              )}
                            </div>
                            <div className="flex flex-wrap gap-1 font-mono text-[11px]">
                              {currentPlyEval.pvSan.slice(0, 8).map((san, i) => (
                                <button
                                  key={i}
                                  onClick={() =>
                                    handleExploreCandidateLine(
                                      currentPlyEval.fenBefore,
                                      currentPlyEval.pvSan,
                                      i
                                    )
                                  }
                                  className={`px-1.5 py-0.5 rounded border transition ${
                                    candidatePreviewLine?.stepIdx === i
                                      ? 'bg-indigo-500/30 border-indigo-400 text-indigo-200 font-bold'
                                      : 'bg-atlas-bg border-atlas-border text-gray-300 hover:border-indigo-400/50'
                                  }`}
                                >
                                  {san}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-gray-500">
                    Starting position. Step forward through the game or click any move below the board.
                  </p>
                )}
              </div>

              <BoardOverlayControls compact />
            </div>
          </div>

          {/* Bottom — Interactive White-Relative Evaluation Graph */}
          <EvaluationGraph
            plies={analysisRecord?.plies ?? []}
            currentPly={currentPly}
            onSelectPly={(ply) => navigateToPly(ply)}
          />
        </>
      )}

      {showImportModal && (
        <GameImportModal
          onClose={() => setShowImportModal(false)}
          onImported={(saved) => {
            if (saved.length > 0) setSelectedGameId(saved[0].id);
          }}
        />
      )}

      {activeDrillPuzzle && selectedGame && (
        <MistakeDrillModal
          puzzle={activeDrillPuzzle}
          onClose={() => setActiveDrillPuzzle(null)}
          onMarkPractised={() => {
            gameRepository.updatePuzzleStatus(selectedGame.id, activeDrillPuzzle.id, 'practised');
            dailyStudyPlannerService.recordStudyEvent({
              type: 'analysis-completed',
              gameId: `${selectedGame.id}:${activeDrillPuzzle.id}`,
            });
          }}
        />
      )}
    </div>
  );
};
