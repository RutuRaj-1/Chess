// SparringView — Phase 3 Module B
// Full AI Sparring Arena UI component with calibrated difficulty tiers, search controls,
// integrated analysis panel, visual board overlays, PGN export, and Return to Academy.

import React, { useEffect, useState } from 'react';
import {
  Bot,
  Flag,
  RotateCcw,
  Lightbulb,
  FlipHorizontal,
  Download,
  Play,
  RefreshCw,
  Cpu,
  Sliders,
  ArrowLeft,
  Info,
} from 'lucide-react';
import { useSparring } from '../../hooks/useSparring';
import { useChessState } from '../../hooks/useChessState';
import { sessionManager } from '../../services/ChessController';
import { stockfishService } from '../../services/engine/StockfishService';
import { DIFFICULTY_PRESETS, SparringDifficulty, SparringSettings, GameResult } from '../../types/sparring';
import { PhaserGameContainer } from '../game/PhaserGameContainer';
import { EngineAnalysisPanel } from '../engine/EngineAnalysisPanel';
import { BoardOverlayControls } from '../engine/BoardOverlayControls';
import { dailyStudyPlannerService } from '../../services/missions/DailyStudyPlannerService';

// ─── Difficulty Selector ───────────────────────────────────────────────────

const DifficultySelector: React.FC<{
  value: SparringDifficulty;
  onChange: (d: SparringDifficulty) => void;
}> = ({ value, onChange }) => (
  <div className="space-y-1.5">
    <div className="flex items-center justify-between mb-1">
      <span className="text-xs font-mono uppercase tracking-wider text-atlas-goldDim">
        Opponent Difficulty
      </span>
      <span className="text-[10px] font-mono text-gray-500">Approx. targets</span>
    </div>
    <div className="grid grid-cols-1 gap-1.5">
      {DIFFICULTY_PRESETS.map((preset) => (
        <button
          key={preset.id}
          onClick={() => onChange(preset.id)}
          className={`px-3 py-2 rounded-lg border text-xs font-semibold transition-all text-left flex items-center justify-between ${
            value === preset.id
              ? 'bg-atlas-gold/15 border-atlas-gold/50 text-atlas-gold shadow-sm'
              : 'bg-atlas-panel border-atlas-border text-gray-300 hover:bg-atlas-hover'
          }`}
        >
          <span>{preset.label}</span>
          <span className="text-[10px] font-mono text-gray-400 font-normal">
            {preset.approximateEloLabel}
          </span>
        </button>
      ))}
    </div>
  </div>
);

// ─── Color Selector ────────────────────────────────────────────────────────

const ColorSelector: React.FC<{
  value: 'white' | 'black' | 'random';
  onChange: (c: 'white' | 'black' | 'random') => void;
}> = ({ value, onChange }) => (
  <div className="space-y-1.5">
    <div className="text-xs font-mono uppercase tracking-wider text-atlas-goldDim mb-1.5">
      Play as
    </div>
    <div className="flex gap-2">
      {(['white', 'black', 'random'] as const).map((c) => (
        <button
          key={c}
          onClick={() => onChange(c)}
          className={`flex-1 py-2 rounded-lg border text-xs font-semibold capitalize transition-all ${
            value === c
              ? 'bg-atlas-gold/15 border-atlas-gold/40 text-atlas-gold'
              : 'bg-atlas-panel border-atlas-border text-gray-300 hover:bg-atlas-hover'
          }`}
        >
          {c === 'random' ? 'Random' : c}
        </button>
      ))}
    </div>
  </div>
);

// ─── Game Result Modal ─────────────────────────────────────────────────────

const GameResultModal: React.FC<{
  result: GameResult;
  onNewGame: () => void;
  onAnalyseGame: () => void;
  onDismiss: () => void;
}> = ({ result, onNewGame, onAnalyseGame, onDismiss }) => {
  const playerWon = result.winner === 'player';
  const isDraw = result.winner === 'draw';
  const preset = DIFFICULTY_PRESETS.find((p) => p.id === result.difficulty);

  const exportPgn = () => {
    const content = result.pgn || `[Result "*"]`;
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chess-atlas-sparring-${result.difficulty}.pgn`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm animate-fadeIn p-4">
      <div className="bg-atlas-card border border-atlas-gold/40 rounded-2xl p-7 max-w-md w-full shadow-2xl space-y-5">
        <div className="text-center space-y-2">
          <div className="text-5xl">{isDraw ? '🤝' : playerWon ? '🏆' : '🤖'}</div>
          <h2 className="font-serif text-2xl font-bold text-atlas-ivory">
            {isDraw ? 'Game Drawn' : playerWon ? 'Victory!' : 'Stockfish Wins'}
          </h2>
          <p className="text-xs text-gray-400 capitalize font-mono">
            {result.reason.replace('-', ' ')} · {result.movesPlayed} ply · vs{' '}
            {preset?.shortTitle ?? result.difficulty} ({result.playerColor})
          </p>
        </div>

        {result.pgn && (
          <div className="p-3 bg-atlas-bg rounded-lg border border-atlas-border text-left">
            <div className="text-[10px] font-mono uppercase text-atlas-goldDim mb-1">Game PGN</div>
            <div className="text-xs font-mono text-gray-300 max-h-28 overflow-y-auto leading-relaxed">
              {result.pgn}
            </div>
          </div>
        )}

        <div className="text-[11px] text-gray-500 text-center">
          Single-game results do not assign a calibrated competitive rating.
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            onClick={exportPgn}
            className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-atlas-border text-xs font-semibold text-gray-300 hover:bg-atlas-hover transition"
          >
            <Download className="w-3.5 h-3.5" />
            Export PGN
          </button>
          <button
            onClick={onAnalyseGame}
            className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-teal-500/20 border border-teal-500/40 text-xs font-semibold text-teal-300 hover:bg-teal-500/30 transition"
          >
            <Cpu className="w-3.5 h-3.5" />
            Analyse Game
          </button>
        </div>

        <div className="flex gap-2.5">
          <button
            onClick={onDismiss}
            className="flex-1 py-2.5 rounded-xl border border-atlas-border text-xs font-semibold text-gray-400 hover:text-atlas-ivory transition"
          >
            Inspect Board
          </button>
          <button
            onClick={onNewGame}
            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-gradient-to-r from-atlas-gold to-amber-500 text-atlas-bg text-xs font-bold hover:brightness-110 transition"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            New Game
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── Main SparringView ─────────────────────────────────────────────────────

interface SparringViewProps {
  onReturnToAcademy?: () => void;
  onOpenGameAnalysis?: (pgn: string) => void;
}

export const SparringView: React.FC<SparringViewProps> = ({
  onReturnToAcademy,
  onOpenGameAnalysis,
}) => {
  const sparring = useSparring();
  const sparringController = sessionManager.getSession('sparring');
  const chessState = useChessState(sparringController);

  const [settings, setSettings] = useState<SparringSettings>(() => ({
    ...sparring.settings,
  }));
  const [showHint, setShowHint] = useState(false);
  const [showAnalysisPanel, setShowAnalysisPanel] = useState(false);
  const [showResultModal, setShowResultModal] = useState(false);
  const [useCustomSearch, setUseCustomSearch] = useState(false);

  // Activate the isolated 'sparring' session when entering AI Sparring Arena
  useEffect(() => {
    sessionManager.setActiveSession('sparring');
    return () => {
      stockfishService.stop();
    };
  }, []);

  useEffect(() => {
    if (sparring.phase === 'game-over' && sparring.result) {
      setShowResultModal(true);
      dailyStudyPlannerService.recordStudyEvent({
        type: 'sparring-completed',
        gameId: `${sparring.result.completedAt}:${sparring.result.movesPlayed}`,
      });
    } else {
      setShowResultModal(false);
    }
  }, [sparring.phase, sparring.result]);

  const selectedPreset =
    DIFFICULTY_PRESETS.find((p) => p.id === settings.difficulty) ?? DIFFICULTY_PRESETS[0];

  const handleStartGame = () => {
    sparring.startGame(settings);
    setShowHint(false);
    setShowResultModal(false);
  };

  const handleRestart = () => {
    sparring.restartGame();
    setShowHint(false);
    setShowResultModal(false);
  };

  const handleResign = () => {
    sparring.resign();
  };

  const handleHint = () => {
    sparring.getHint();
    setShowHint(true);
    setShowAnalysisPanel(true);
  };

  const handleFlip = () => {
    sparringController.setOrientation(
      sparringController.getOrientation() === 'white' ? 'black' : 'white'
    );
  };

  const handleExportPgn = () => {
    const pgn = chessState.pgn;
    if (!pgn) return;
    const blob = new Blob([pgn], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'chess-atlas-sparring.pgn';
    a.click();
    URL.revokeObjectURL(url);
  };

  const isGameActive = sparring.phase === 'active' || sparring.phase === 'engine-thinking';
  const isEngineThinking = sparring.phase === 'engine-thinking';

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-5 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-atlas-border">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-purple-400 mb-1">
            <Bot className="w-4 h-4" />
            <span>AI SPARRING ARENA • STOCKFISH 19 OPPONENT</span>
          </div>
          <h1 className="font-serif text-2xl font-bold text-atlas-ivory">
            Grandmaster Trial Sparring
          </h1>
          <p className="text-xs text-gray-400 mt-1">
            Play complete games as White or Black against six calibrated Stockfish 19 Lite strength profiles.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {isGameActive && (
            <div
              data-testid="sparring-status"
              className={`flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-mono font-semibold ${
                isEngineThinking
                  ? 'bg-orange-500/15 border-orange-400/40 text-orange-300 animate-pulse'
                  : 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
              }`}
            >
              <div className="w-2 h-2 rounded-full bg-current" />
              {isEngineThinking ? 'Stockfish thinking…' : 'Your move'}
            </div>
          )}

          {onReturnToAcademy && (
            <button
              onClick={onReturnToAcademy}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-atlas-border bg-atlas-panel text-xs text-gray-300 hover:text-atlas-ivory hover:border-atlas-gold/40 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Return to Academy</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left column — Match Setup or Active Controls (3 cols) */}
        <div className="lg:col-span-3 space-y-4">
          {sparring.phase === 'idle' || sparring.phase === 'game-over' ? (
            <div className="rounded-xl bg-atlas-card border border-atlas-border p-4 space-y-4 shadow-xl">
              <div className="font-serif text-sm font-bold text-atlas-ivory flex items-center gap-2">
                <Play className="w-4 h-4 text-atlas-gold" />
                <span>New Sparring Match</span>
              </div>

              <DifficultySelector
                value={settings.difficulty}
                onChange={(d) => setSettings((s) => ({ ...s, difficulty: d }))}
              />

              <ColorSelector
                value={settings.playerColor}
                onChange={(c) => setSettings((s) => ({ ...s, playerColor: c }))}
              />

              {/* Practice Mode & Custom Search Overrides */}
              <div className="space-y-2 pt-2 border-t border-atlas-border/60">
                <label className="flex items-center justify-between text-xs text-gray-300 cursor-pointer">
                  <span>Practice Mode (allow Undo & Hints)</span>
                  <input
                    type="checkbox"
                    checked={settings.practiceMode}
                    onChange={(e) =>
                      setSettings((s) => ({ ...s, practiceMode: e.target.checked }))
                    }
                    className="accent-amber-400"
                  />
                </label>

                <button
                  onClick={() => setUseCustomSearch((v) => !v)}
                  className="flex items-center gap-1.5 text-[11px] font-mono text-gray-400 hover:text-atlas-gold transition"
                >
                  <Sliders className="w-3 h-3" />
                  <span>{useCustomSearch ? 'Hide' : 'Custom'} Search Limits</span>
                </button>

                {useCustomSearch && (
                  <div className="p-2.5 rounded-lg bg-atlas-panel border border-atlas-border space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-400">Depth Cap:</span>
                      <input
                        type="number"
                        min={1}
                        max={22}
                        value={settings.customDepth ?? selectedPreset.depth}
                        onChange={(e) =>
                          setSettings((s) => ({
                            ...s,
                            customDepth: Math.max(1, Math.min(22, Number(e.target.value) || 1)),
                          }))
                        }
                        className="w-16 px-2 py-1 rounded bg-atlas-bg border border-atlas-border text-right font-mono text-atlas-ivory"
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-400">Move Time (ms):</span>
                      <input
                        type="number"
                        min={100}
                        max={5000}
                        step={100}
                        value={settings.customMovetimeMs ?? selectedPreset.movetime}
                        onChange={(e) =>
                          setSettings((s) => ({
                            ...s,
                            customMovetimeMs: Math.max(
                              100,
                              Math.min(5000, Number(e.target.value) || 200)
                            ),
                          }))
                        }
                        className="w-20 px-2 py-1 rounded bg-atlas-bg border border-atlas-border text-right font-mono text-atlas-ivory"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="p-3 bg-atlas-panel rounded-lg border border-atlas-border text-[11px] text-gray-400 leading-relaxed space-y-1">
                <div className="text-purple-300 font-semibold">{selectedPreset.label}</div>
                <p>{selectedPreset.description}</p>
                <p className="text-[10px] text-gray-500 flex items-center gap-1 pt-0.5">
                  <Info className="w-3 h-3 shrink-0" />
                  <span>Displayed ratings are approximate targets, not verified tournament Elo.</span>
                </p>
              </div>

              <button
                onClick={handleStartGame}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-purple-700 text-white text-sm font-bold hover:brightness-110 active:scale-95 transition shadow-lg shadow-purple-900/30"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Start Game</span>
              </button>
            </div>
          ) : (
            <div className="rounded-xl bg-atlas-card border border-atlas-border p-4 space-y-3 shadow-xl">
              <div className="flex items-center justify-between">
                <div className="font-serif text-sm font-bold text-atlas-ivory flex items-center gap-2">
                  <Bot className="w-4 h-4 text-purple-400" />
                  <span>Match Controls</span>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-atlas-panel border border-atlas-border text-gray-400">
                  {sparring.settings.practiceMode ? 'Practice' : 'Strict'}
                </span>
              </div>

              <div className="p-3 bg-atlas-panel rounded-lg border border-atlas-border space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-gray-400">You play</span>
                  <span className="font-bold text-atlas-ivory capitalize">
                    {sparring.resolvedPlayerColor}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-gray-400">AI Opponent</span>
                  <span className="text-purple-300 font-semibold">{selectedPreset.shortTitle}</span>
                </div>
                <div className="text-[10px] font-mono text-gray-500">
                  {selectedPreset.approximateStrength}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={handleRestart}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg border border-atlas-border text-xs font-medium text-gray-300 hover:bg-atlas-hover transition"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Restart</span>
                </button>

                <button
                  onClick={handleFlip}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg border border-atlas-border text-xs font-medium text-gray-300 hover:bg-atlas-hover transition"
                >
                  <FlipHorizontal className="w-3.5 h-3.5" />
                  <span>Flip</span>
                </button>

                {sparring.settings.practiceMode && (
                  <button
                    onClick={() => sparring.undoLastMove()}
                    disabled={!chessState.moveHistory.length}
                    className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg border border-atlas-border text-xs font-medium text-gray-300 hover:bg-atlas-hover transition disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Undo</span>
                  </button>
                )}

                <button
                  onClick={handleHint}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg border border-amber-500/30 text-xs font-medium text-amber-400 hover:bg-amber-500/10 transition"
                >
                  <Lightbulb className="w-3.5 h-3.5" />
                  <span>Hint ({sparring.hintsUsed})</span>
                </button>

                <button
                  onClick={() => setShowAnalysisPanel((v) => !v)}
                  className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg border text-xs font-medium transition ${
                    showAnalysisPanel
                      ? 'bg-teal-500/20 border-teal-500/40 text-teal-300'
                      : 'border-atlas-border text-gray-300 hover:bg-atlas-hover'
                  }`}
                >
                  <Cpu className="w-3.5 h-3.5" />
                  <span>Analyse</span>
                </button>

                <button
                  onClick={handleExportPgn}
                  disabled={!chessState.pgn}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg border border-atlas-border text-xs font-medium text-gray-300 hover:bg-atlas-hover transition disabled:opacity-40"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>PGN</span>
                </button>
              </div>

              <button
                onClick={handleResign}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-red-500/30 text-xs font-medium text-red-400 hover:bg-red-500/10 transition"
              >
                <Flag className="w-3.5 h-3.5" />
                <span>Resign Game</span>
              </button>

              {showHint && sparring.lastHint && (
                <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-lg text-xs text-amber-200 leading-relaxed">
                  {sparring.lastHint}
                </div>
              )}
            </div>
          )}

          {/* Move History */}
          <div className="rounded-xl bg-atlas-card border border-atlas-border p-4" data-testid="sparring-move-chronicle">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-mono uppercase tracking-wider text-atlas-goldDim">
                Move Chronicle
              </span>
              <span className="text-[10px] font-mono text-gray-500">
                {chessState.moveHistory.length} ply
              </span>
            </div>
            {chessState.historySan.length === 0 ? (
              <div className="text-xs text-gray-500 italic">No moves played yet.</div>
            ) : (
              <div className="max-h-52 overflow-y-auto space-y-1">
                {chessState.historySan.reduce((acc: JSX.Element[], san, i) => {
                  if (i % 2 === 0) {
                    acc.push(
                      <div key={i} className="flex gap-2 text-xs font-mono">
                        <span className="text-gray-600 w-6">{Math.floor(i / 2) + 1}.</span>
                        <span className="text-atlas-ivory w-14">{san}</span>
                        <span className="text-gray-400">{chessState.historySan[i + 1] || ''}</span>
                      </div>
                    );
                  }
                  return acc;
                }, [])}
              </div>
            )}
          </div>
        </div>

        {/* Center — Phaser Chessboard (5 cols) */}
        <div className="lg:col-span-5 flex flex-col items-center space-y-3">
          <PhaserGameContainer className="w-full" />

          {chessState.isCheck && !chessState.isGameOver && (
            <div className="text-center text-xs font-mono font-bold text-red-400 animate-pulse">
              CHECK! Defend your King.
            </div>
          )}
        </div>

        {/* Right — Engine Info, Analysis & Visual Overlays (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          {showAnalysisPanel || sparring.phase === 'game-over' ? (
            <EngineAnalysisPanel currentFen={chessState.fen} showOverlayControls />
          ) : (
            <BoardOverlayControls />
          )}

          {/* Recent AI Sparring Results */}
          <div className="rounded-xl bg-atlas-card border border-atlas-border p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-wider text-atlas-goldDim">
                Recent Sparring Games
              </span>
              {sparring.phase !== 'idle' && (
                <button
                  onClick={() => setShowAnalysisPanel((v) => !v)}
                  className="text-[11px] font-mono text-teal-400 hover:underline"
                >
                  {showAnalysisPanel ? 'Hide Engine' : 'Open Analysis'}
                </button>
              )}
            </div>

            {sparring.recentGames.length === 0 ? (
              <div className="text-xs text-gray-500">Complete a game to see your match log here.</div>
            ) : (
              <div className="space-y-1.5 max-h-48 overflow-y-auto">
                {sparring.recentGames.slice(0, 5).map((g, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between px-3 py-2 rounded-lg bg-atlas-panel border border-atlas-border text-xs"
                  >
                    <div>
                      <span
                        className={`font-bold ${
                          g.winner === 'player'
                            ? 'text-emerald-400'
                            : g.winner === 'draw'
                            ? 'text-amber-300'
                            : 'text-red-400'
                        }`}
                      >
                        {g.winner === 'player' ? 'Win' : g.winner === 'draw' ? 'Draw' : 'Loss'}
                      </span>
                      <span className="text-gray-400 ml-2 capitalize">
                        vs {g.difficulty} ({g.playerColor})
                      </span>
                    </div>
                    <span className="text-[10px] font-mono text-gray-500 capitalize">
                      {g.reason.replace('-', ' ')} · {g.movesPlayed}p
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Game result modal */}
      {showResultModal && sparring.phase === 'game-over' && sparring.result && (
        <GameResultModal
          result={sparring.result}
          onNewGame={handleStartGame}
          onAnalyseGame={() => {
            setShowResultModal(false);
            if (onOpenGameAnalysis && sparring.result?.pgn) {
              onOpenGameAnalysis(sparring.result.pgn);
            } else {
              setShowAnalysisPanel(true);
              stockfishService.analyze(chessState.fen, 14, 3);
            }
          }}
          onDismiss={() => setShowResultModal(false)}
        />
      )}
    </div>
  );
};
