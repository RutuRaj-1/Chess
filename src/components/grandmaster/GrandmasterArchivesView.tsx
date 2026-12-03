// GrandmasterArchivesView — Phase 4 Module D
// Interactive Grandmaster Game Reconstruction with move navigation, curated annotations,
// "Guess the Master's Move" prediction mode, isolated session, source/licence metadata,
// optional live Stockfish evaluation (explicitly tagged engine-generated), and Lab handoff.

import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Cpu,
  ExternalLink,
  FlipHorizontal,
  Pause,
  Play,
  Sparkles,
  Target,
  XCircle,
} from 'lucide-react';
import { Chess } from 'chess.js';
import { GRANDMASTER_ARCHIVE_GAMES } from '../../content/grandmasterGames';
import { GrandmasterArchiveGame } from '../../types/grandmaster';
import { sessionManager } from '../../services/ChessController';
import { grandmasterProgressService } from '../../services/GrandmasterProgressService';
import { boardOverlayService } from '../../services/BoardOverlayService';
import { GameImportService } from '../../services/analysis/GameImportService';
import { useChessState } from '../../hooks/useChessState';
import { PhaserGameContainer } from '../game/PhaserGameContainer';
import { EngineAnalysisPanel } from '../engine/EngineAnalysisPanel';

interface GrandmasterArchivesViewProps {
  onOpenInAnalysisLab?: (gameId: string) => void;
}

export const GrandmasterArchivesView: React.FC<GrandmasterArchivesViewProps> = ({
  onOpenInAnalysisLab,
}) => {
  const gmController = sessionManager.getSession('grandmaster');
  const gameState = useChessState(gmController);

  const [selectedGame, setSelectedGame] = useState<GrandmasterArchiveGame>(
    GRANDMASTER_ARCHIVE_GAMES[0]
  );
  const [currentPly, setCurrentPly] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const [predictMode, setPredictMode] = useState(false);
  const [predictGuess, setPredictGuess] = useState('');
  const [predictFeedback, setPredictFeedback] = useState<{
    correct: boolean;
    message: string;
  } | null>(null);
  const [showEngine, setShowEngine] = useState(false);

  const parsedMoves = useMemo(() => {
    try {
      const c = new Chess();
      c.loadPgn(selectedGame.pgn);
      return c.history({ verbose: true });
    } catch {
      return [];
    }
  }, [selectedGame]);

  const navigateToPly = (targetPly: number) => {
    const clamped = Math.max(0, Math.min(parsedMoves.length, targetPly));
    sessionManager.setActiveSession('grandmaster');
    gmController.reset(false);
    for (let i = 0; i < clamped; i++) {
      gmController.makeSanMove(parsedMoves[i].san, false);
    }
    setCurrentPly(clamped);
    setPredictFeedback(null);
    setPredictGuess('');
    grandmasterProgressService.recordView(selectedGame.id, clamped);
  };

  useEffect(() => {
    sessionManager.setActiveSession('grandmaster');
    navigateToPly(0);
    return () => {
      setIsAutoPlaying(false);
      boardOverlayService.clearPositionOverlays();
    };
  }, [selectedGame]);

  useEffect(() => {
    if (!isAutoPlaying) return;
    if (currentPly >= parsedMoves.length) {
      setIsAutoPlaying(false);
      return;
    }
    const timer = setTimeout(() => {
      navigateToPly(currentPly + 1);
    }, 900);
    return () => clearTimeout(timer);
  }, [isAutoPlaying, currentPly, parsedMoves.length]);

  const currentAnnotation =
    selectedGame.curatedAnnotations.find((a) => a.ply === currentPly) ?? null;

  const nextPlayedMove = parsedMoves[currentPly];

  const handleCheckPrediction = () => {
    if (!nextPlayedMove || !predictGuess.trim()) return;
    try {
      const c = new Chess(gameState.fen);
      const attempted = c.move(predictGuess.trim());
      if (!attempted) {
        setPredictFeedback({ correct: false, message: `"${predictGuess}" is not a legal move here.` });
        return;
      }
      const isRight = attempted.san === nextPlayedMove.san;
      grandmasterProgressService.recordView(selectedGame.id, currentPly + 1, isRight);
      navigateToPly(currentPly + 1);
      setPredictFeedback({
        correct: isRight,
        message: isRight
          ? `Exact match! The Grandmaster played ${nextPlayedMove.san}.`
          : `You suggested ${attempted.san}; the Grandmaster played ${nextPlayedMove.san}.`,
      });
    } catch {
      setPredictFeedback({ correct: false, message: 'Enter valid SAN notation (e.g. Nxb5 or Qxd7+).' });
    }
  };

  const handleSendToAnalysisLab = () => {
    const imported = GameImportService.importFromSparringPgn(
      selectedGame.pgn,
      `${selectedGame.title} (${selectedGame.date.slice(0, 4)})`
    );
    if (imported && onOpenInAnalysisLab) {
      onOpenInAnalysisLab(imported.id);
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-atlas-border">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-yellow-400 mb-1">
            <Award className="w-4 h-4" />
            <span>GRANDMASTER ARCHIVES • HISTORICAL RECONSTRUCTION</span>
          </div>
          <h1 className="font-serif text-2xl font-bold text-atlas-ivory">{selectedGame.title}</h1>
          <p className="text-sm text-gray-400 mt-1">
            {selectedGame.white} vs {selectedGame.black} · {selectedGame.event} ({selectedGame.date.slice(0, 4)}) ·{' '}
            <span className="font-mono text-atlas-gold">{selectedGame.result}</span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          {onOpenInAnalysisLab && (
            <button
              onClick={handleSendToAnalysisLab}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-atlas-card border border-atlas-border text-xs text-teal-300 hover:border-teal-400/50 transition"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Open in Game Lab</span>
            </button>
          )}
          <button
            onClick={() => setPredictMode((v) => !v)}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-semibold transition ${
              predictMode
                ? 'bg-atlas-gold text-atlas-bg border-atlas-gold'
                : 'bg-atlas-card border-atlas-border text-atlas-gold hover:bg-atlas-hover'
            }`}
          >
            <Target className="w-3.5 h-3.5" />
            <span>{predictMode ? 'Predict Mode: ON' : 'Predict Next Move'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left — Game Catalogue & Source Metadata (3 cols) */}
        <div className="lg:col-span-3 space-y-4">
          <div className="space-y-2">
            <div className="text-xs font-mono uppercase tracking-wider text-atlas-goldDim">
              Archived Masterpieces ({GRANDMASTER_ARCHIVE_GAMES.length})
            </div>
            {GRANDMASTER_ARCHIVE_GAMES.map((g) => {
              const isSelected = g.id === selectedGame.id;
              return (
                <button
                  key={g.id}
                  onClick={() => {
                    setIsAutoPlaying(false);
                    setSelectedGame(g);
                  }}
                  className={`w-full text-left p-3.5 rounded-xl border transition ${
                    isSelected
                      ? 'bg-atlas-card border-yellow-400/60 ring-1 ring-yellow-500/25 shadow-md'
                      : 'bg-atlas-panel/70 border-atlas-border hover:bg-atlas-card'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] font-mono text-yellow-400 mb-1">
                    <span>{g.eco} · {g.date.slice(0, 4)}</span>
                    <span>{g.result}</span>
                  </div>
                  <div className="font-serif text-sm font-bold text-atlas-ivory">{g.title}</div>
                  <div className="text-[11px] text-gray-400 truncate mt-0.5">
                    {g.white} vs {g.black}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Provenance & Licensing Integrity Card */}
          <div className="rounded-xl bg-atlas-card border border-atlas-border p-4 space-y-2 text-[11px]">
            <div className="font-mono uppercase tracking-wider text-atlas-goldDim flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-yellow-400" />
              <span>Source & Licence Metadata</span>
            </div>
            <p className="text-gray-300">
              <strong>PGN Source:</strong> {selectedGame.sourceMetadata.pgnSource}
            </p>
            <p className="text-gray-400">
              <strong>Score Licence:</strong> {selectedGame.sourceMetadata.scoreLicense}
            </p>
            <p className="text-gray-400">
              <strong>Annotations:</strong> {selectedGame.sourceMetadata.commentaryAuthor} ({selectedGame.sourceMetadata.commentaryLicense})
            </p>
          </div>
        </div>

        {/* Center — Replay Board & Controls (5 cols) */}
        <div className="lg:col-span-5 flex flex-col items-center space-y-3">
          <PhaserGameContainer className="w-full" />

          {/* Controls */}
          <div className="w-full flex items-center justify-between p-2.5 rounded-xl bg-atlas-card border border-atlas-border">
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => navigateToPly(0)}
                disabled={currentPly === 0}
                className="p-2 rounded-lg bg-atlas-panel border border-atlas-border text-gray-300 hover:text-atlas-gold disabled:opacity-40"
              >
                <ChevronFirst className="w-4 h-4" />
              </button>
              <button
                onClick={() => navigateToPly(currentPly - 1)}
                disabled={currentPly === 0}
                className="p-2 rounded-lg bg-atlas-panel border border-atlas-border text-gray-300 hover:text-atlas-gold disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => setIsAutoPlaying((a) => !a)}
                className="p-2 rounded-lg bg-atlas-gold/20 border border-atlas-gold/40 text-atlas-gold"
                title={isAutoPlaying ? 'Pause Auto-Replay' : 'Auto-Replay'}
              >
                {isAutoPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
              </button>
              <button
                onClick={() => navigateToPly(currentPly + 1)}
                disabled={currentPly >= parsedMoves.length}
                className="p-2 rounded-lg bg-atlas-panel border border-atlas-border text-gray-300 hover:text-atlas-gold disabled:opacity-40"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => navigateToPly(parsedMoves.length)}
                disabled={currentPly >= parsedMoves.length}
                className="p-2 rounded-lg bg-atlas-panel border border-atlas-border text-gray-300 hover:text-atlas-gold disabled:opacity-40"
              >
                <ChevronLast className="w-4 h-4" />
              </button>
            </div>

            <span className="font-mono text-xs text-gray-400">
              Ply {currentPly} / {parsedMoves.length}
            </span>

            <button
              onClick={() =>
                gmController.setOrientation(gmController.getOrientation() === 'white' ? 'black' : 'white')
              }
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-atlas-panel border border-atlas-border text-xs text-gray-300 hover:text-atlas-gold"
            >
              <FlipHorizontal className="w-3.5 h-3.5" />
              <span>Flip</span>
            </button>
          </div>

          {/* Clickable Game Notation */}
          <div className="w-full rounded-xl bg-atlas-card border border-atlas-border p-3">
            <div className="flex flex-wrap gap-1 max-h-32 overflow-y-auto font-mono text-xs">
              {parsedMoves.map((m, idx) => {
                const ply = idx + 1;
                const hasNote = selectedGame.curatedAnnotations.some((a) => a.ply === ply);
                const isSelected = currentPly === ply;
                return (
                  <button
                    key={ply}
                    onClick={() => {
                      setIsAutoPlaying(false);
                      navigateToPly(ply);
                    }}
                    className={`px-2 py-0.5 rounded border text-[11px] transition ${
                      isSelected
                        ? 'bg-atlas-gold text-atlas-bg border-atlas-gold font-bold'
                        : hasNote
                        ? 'bg-yellow-500/15 border-yellow-500/40 text-yellow-200'
                        : 'bg-atlas-panel/70 border-atlas-border text-gray-300 hover:text-atlas-gold'
                    }`}
                  >
                    {m.color === 'w' ? `${Math.floor(idx / 2) + 1}. ` : ''}
                    {m.san}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right — Curated Annotations, Critical Moments, Predict & Optional Engine (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          {predictMode && nextPlayedMove && (
            <div className="rounded-xl bg-atlas-card border border-atlas-gold/40 p-4 space-y-3">
              <div className="font-serif text-sm font-bold text-atlas-gold flex items-center gap-2">
                <Target className="w-4 h-4" />
                <span>Guess the Master's Next Move</span>
              </div>
              <p className="text-xs text-gray-300">
                {selectedGame.curatedAnnotations.find((a) => a.ply === currentPly + 1)?.predictPrompt ||
                  `What would you play next as ${nextPlayedMove.color === 'w' ? 'White' : 'Black'}?`}
              </p>
              <div className="flex gap-2">
                <input
                  value={predictGuess}
                  onChange={(e) => setPredictGuess(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleCheckPrediction()}
                  placeholder="SAN move (e.g. Nxb5)"
                  className="flex-1 px-3 py-1.5 rounded-lg bg-atlas-bg border border-atlas-border font-mono text-xs text-atlas-ivory"
                />
                <button
                  onClick={handleCheckPrediction}
                  className="px-3.5 py-1.5 rounded-lg bg-atlas-gold text-atlas-bg text-xs font-bold"
                >
                  Check
                </button>
              </div>
              {predictFeedback && (
                <div
                  className={`p-2.5 rounded-lg border text-xs flex items-center gap-2 ${
                    predictFeedback.correct
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                      : 'bg-amber-500/15 border-amber-500/40 text-amber-200'
                  }`}
                >
                  {predictFeedback.correct ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                  ) : (
                    <XCircle className="w-4 h-4 shrink-0 text-amber-400" />
                  )}
                  <span>{predictFeedback.message}</span>
                </div>
              )}
            </div>
          )}

          {/* Curated Commentary Card */}
          <div className="rounded-xl bg-atlas-card border border-atlas-border p-4 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-atlas-border/60">
              <span className="font-serif text-sm font-bold text-atlas-ivory flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-yellow-400" />
                <span>Curated Educational Commentary</span>
              </span>
              <span className="text-[10px] font-mono text-gray-500">Author: Chess Atlas</span>
            </div>

            {currentAnnotation ? (
              <div className="space-y-1.5 text-xs">
                <div className="font-bold text-yellow-300">{currentAnnotation.title}</div>
                <p className="text-gray-300 leading-relaxed">{currentAnnotation.commentary}</p>
              </div>
            ) : (
              <p className="text-xs text-gray-400">
                Select a highlighted move or jump to a critical turning point below to read commentary.
              </p>
            )}

            {/* Critical Positions Jumps */}
            <div className="pt-2 border-t border-atlas-border/60 space-y-1.5">
              <div className="text-[10px] font-mono uppercase text-atlas-goldDim">
                Critical Moments in Game
              </div>
              <div className="flex flex-wrap gap-1.5">
                {selectedGame.curatedAnnotations
                  .filter((a) => a.isCriticalPosition)
                  .map((a) => (
                    <button
                      key={a.ply}
                      onClick={() => navigateToPly(a.ply)}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-mono transition ${
                        currentPly === a.ply
                          ? 'bg-yellow-500/20 border-yellow-400 text-yellow-200 font-bold'
                          : 'bg-atlas-panel border-atlas-border text-gray-300 hover:border-yellow-400/50'
                      }`}
                    >
                      Ply {a.ply}: {a.title}
                    </button>
                  ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 pt-2">
              {[...selectedGame.strategicThemes, ...selectedGame.tacticalThemes].map((theme) => (
                <span
                  key={theme}
                  className="text-[10px] font-mono px-2 py-0.5 rounded bg-atlas-panel border border-atlas-border text-gray-400"
                >
                  {theme}
                </span>
              ))}
            </div>
          </div>

          {/* Live Stockfish Toggle (distinct from historical commentary) */}
          <div className="space-y-2">
            <button
              onClick={() => setShowEngine((v) => !v)}
              className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl bg-atlas-card border border-atlas-border text-xs font-semibold text-teal-300 hover:border-teal-400/40 transition"
            >
              <span className="flex items-center gap-2">
                <Cpu className="w-4 h-4" />
                <span>{showEngine ? 'Hide Live Engine Evaluation' : 'Show Live Stockfish Evaluation (Engine-Generated)'}</span>
              </span>
            </button>

            {showEngine && <EngineAnalysisPanel currentFen={gameState.fen} />}
          </div>
        </div>
      </div>
    </div>
  );
};
