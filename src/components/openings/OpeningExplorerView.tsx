import React, { useState, useEffect } from 'react';
import { VERIFIED_OPENINGS } from '../../content/openings';
import { OpeningEntry, OpeningVariation, MoveAnnotation } from '../../types/chess';
import { Chess } from 'chess.js';
import { sessionManager } from '../../services/ChessController';
import { boardOverlayService } from '../../services/BoardOverlayService';
import { academyProgressService } from '../../services/AcademyProgressService';
import { useChessState } from '../../hooks/useChessState';
import { PhaserGameContainer } from '../game/PhaserGameContainer';
import { EngineAnalysisPanel } from '../engine/EngineAnalysisPanel';
import { 
  BookOpen, 
  Search, 
  Play, 
  ChevronRight, 
  ChevronLeft, 
  RotateCcw, 
  Layers, 
  Sparkles, 
  Compass, 
  AlertTriangle,
  Lightbulb,
  CheckCircle2
} from 'lucide-react';

interface OpeningExplorerViewProps {
  onNavigateToBoard?: () => void;
}

export const OpeningExplorerView: React.FC<OpeningExplorerViewProps> = () => {
  const openingController = sessionManager.getSession('opening');

  const [selectedOpening, setSelectedOpening] = useState<OpeningEntry>(VERIFIED_OPENINGS[0]);
  const [activeVariation, setActiveVariation] = useState<OpeningVariation | null>(null);
  const [currentMoveIdx, setCurrentMoveIdx] = useState<number>(-1);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>('all');
  const [isExploratory, setIsExploratory] = useState<boolean>(false);
  const [customFenInput, setCustomFenInput] = useState<string>('');
  const [fenError, setFenError] = useState<string | null>(null);

  const gameState = useChessState(openingController);

  // Set active session in sessionManager on mount
  useEffect(() => {
    sessionManager.setActiveSession('opening');
    loadOpeningLine(selectedOpening, null);
  }, []);

  const loadOpeningLine = (opening: OpeningEntry, variation: OpeningVariation | null) => {
    sessionManager.setActiveSession('opening');
    setSelectedOpening(opening);
    setActiveVariation(variation);
    setIsExploratory(false);

    openingController.reset(false);
    const movesToPlay = variation ? variation.moves : opening.mainline;

    for (const move of movesToPlay) {
      openingController.makeSanMove(move, false);
    }
    setCurrentMoveIdx(movesToPlay.length - 1);
    academyProgressService.recordOpeningStudy(
      opening.id,
      `opening:${opening.id}:${variation ? variation.id : 'mainline'}`,
      variation ? `${opening.name}: ${variation.name}` : opening.name,
      true
    );
  };

  const jumpToMoveIndex = (targetIdx: number) => {
    const activeMoves = activeVariation ? activeVariation.moves : selectedOpening.mainline;
    if (targetIdx < -1 || targetIdx >= activeMoves.length) return;

    openingController.reset(false);
    for (let i = 0; i <= targetIdx; i++) {
      openingController.makeSanMove(activeMoves[i], false);
    }
    setCurrentMoveIdx(targetIdx);
    setIsExploratory(false);
  };

  const handleStepPrev = () => {
    if (currentMoveIdx >= 0) {
      jumpToMoveIndex(currentMoveIdx - 1);
    }
  };

  const handleLoadCustomFen = () => {
    const trimmed = customFenInput.trim();
    if (!trimmed) return;
    const ok = openingController.loadFen(trimmed, false);
    if (!ok) {
      setFenError('Invalid FEN position.');
      return;
    }
    setFenError(null);
    setIsExploratory(true);
    openingController.setInteractionLocked(false);
    openingController.setInteractiveColor(null);
  };

  const handleStepNext = () => {
    const activeMoves = activeVariation ? activeVariation.moves : selectedOpening.mainline;
    if (currentMoveIdx + 1 < activeMoves.length) {
      jumpToMoveIndex(currentMoveIdx + 1);
    }
  };

  const handleResetToStart = () => {
    jumpToMoveIndex(-1);
  };

  const activeMoves = activeVariation ? activeVariation.moves : selectedOpening.mainline;
  const currentSan = currentMoveIdx >= 0 && currentMoveIdx < activeMoves.length ? activeMoves[currentMoveIdx] : null;

  // Sync selected variation arrow to Visual Board Intelligence
  useEffect(() => {
    const activeMoves = activeVariation ? activeVariation.moves : selectedOpening.mainline;
    const nextMoveSan = activeMoves[currentMoveIdx + 1];
    if (!nextMoveSan) {
      boardOverlayService.setVariationArrow(null, null);
      return;
    }
    try {
      const c = new Chess(gameState.fen);
      const m = c.move(nextMoveSan);
      if (m) {
        boardOverlayService.setVariationArrow(m.from, m.to, m.san);
      } else {
        boardOverlayService.setVariationArrow(null, null);
      }
    } catch {
      boardOverlayService.setVariationArrow(null, null);
    }
  }, [gameState.fen, activeVariation, selectedOpening, currentMoveIdx]);

  // Retrieve curated annotation for current move
  let currentAnnotation: MoveAnnotation | undefined;
  if (activeVariation?.annotations && activeVariation.annotations[currentMoveIdx]) {
    currentAnnotation = activeVariation.annotations[currentMoveIdx];
  }

  const filteredOpenings = VERIFIED_OPENINGS.filter((op) => {
    const matchesSearch =
      op.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      op.eco.toLowerCase().includes(searchTerm.toLowerCase()) ||
      op.family.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDiff = selectedDifficulty === 'all' || op.difficulty.toLowerCase() === selectedDifficulty.toLowerCase();
    return matchesSearch && matchesDiff;
  });

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 animate-fadeIn">
      {/* Header & Breadcrumbs */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-atlas-border">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-atlas-gold mb-1">
            <BookOpen className="w-4 h-4" />
            <span>The Opening Kingdom • Interactive Variation Tree</span>
          </div>
          <div className="flex items-center gap-2">
            <h1 className="font-serif text-2xl font-bold text-atlas-ivory">{selectedOpening.name}</h1>
            <span className="font-mono text-xs px-2.5 py-0.5 rounded bg-atlas-gold/20 text-atlas-gold border border-atlas-gold/40">
              {activeVariation ? activeVariation.eco : selectedOpening.eco}
            </span>
            {activeVariation && (
              <span className="text-xs text-atlas-goldDim font-mono">
                / {activeVariation.name}
              </span>
            )}
          </div>
          <p className="text-xs text-gray-400 mt-1 max-w-2xl">{selectedOpening.explanation}</p>
        </div>

        {/* Search & Filter */}
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search repertoires..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-3 py-1.5 rounded-lg bg-atlas-card border border-atlas-border text-xs text-atlas-ivory focus:outline-none focus:border-atlas-gold w-52"
            />
          </div>
          <select
            value={selectedDifficulty}
            onChange={(e) => setSelectedDifficulty(e.target.value)}
            className="px-2.5 py-1.5 bg-atlas-card border border-atlas-border rounded-lg text-xs text-gray-300 focus:outline-none focus:border-atlas-gold"
          >
            <option value="all">All Difficulties</option>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
        </div>
      </div>

      {/* 3-Column Layout: Left (Catalog/Branches) - Center (Chessboard) - Right (Analysis & Principles) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Opening Catalogue & Variation Tree (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          {/* Opening Repertoires Dropdown/List */}
          <div className="rounded-xl bg-atlas-card border border-atlas-border p-4 space-y-3">
            <div className="text-xs font-mono uppercase tracking-wider text-atlas-goldDim flex items-center justify-between">
              <span>Select Repertoire</span>
              <span className="text-[10px] text-gray-500">{filteredOpenings.length} Systems</span>
            </div>

            <div className="grid grid-cols-1 gap-1.5 max-h-48 overflow-y-auto pr-1">
              {filteredOpenings.map((op) => {
                const isSelected = selectedOpening.id === op.id;
                return (
                  <button
                    key={op.id}
                    onClick={() => loadOpeningLine(op, null)}
                    className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium text-left transition ${
                      isSelected
                        ? 'bg-atlas-gold/15 text-atlas-gold border border-atlas-gold/40'
                        : 'bg-atlas-panel/60 text-gray-300 hover:bg-atlas-hover hover:text-atlas-ivory'
                    }`}
                  >
                    <span>{op.name}</span>
                    <span className="font-mono text-[10px] text-gray-400">{op.eco}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Branching Variations Selector */}
          <div className="rounded-xl bg-atlas-card border border-atlas-border p-4 space-y-3">
            <div className="text-xs font-mono uppercase tracking-wider text-atlas-goldDim flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-atlas-gold" />
              <span>Variation Branches</span>
            </div>

            <div className="space-y-2">
              <button
                onClick={() => loadOpeningLine(selectedOpening, null)}
                className={`w-full p-2.5 rounded-lg text-left text-xs transition border ${
                  activeVariation === null
                    ? 'bg-atlas-gold/15 border-atlas-gold/40 text-atlas-gold font-bold'
                    : 'bg-atlas-panel/50 border-atlas-border text-gray-300 hover:border-atlas-border/80'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span>Mainline Sequence</span>
                  <span className="font-mono text-[10px] text-gray-400">{selectedOpening.mainline.length} moves</span>
                </div>
              </button>

              {selectedOpening.variations.map((v) => {
                const isActive = activeVariation?.id === v.id;
                return (
                  <button
                    key={v.id}
                    onClick={() => loadOpeningLine(selectedOpening, v)}
                    className={`w-full p-2.5 rounded-lg text-left text-xs transition border ${
                      isActive
                        ? 'bg-atlas-gold/15 border-atlas-gold/40 text-atlas-gold font-bold shadow-sm'
                        : 'bg-atlas-panel/50 border-atlas-border text-gray-300 hover:border-atlas-border/80'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-semibold text-atlas-ivory">{v.name}</span>
                      <span className="font-mono text-[10px] px-1.5 py-0.2 rounded bg-atlas-bg text-atlas-goldDim">
                        {v.eco}
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-400 line-clamp-1 leading-snug">{v.description}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Strategic Themes of this system */}
          <div className="rounded-xl bg-atlas-card border border-atlas-border p-4 space-y-2">
            <div className="text-xs font-serif font-bold text-atlas-gold flex items-center gap-2">
              <Compass className="w-3.5 h-3.5" />
              <span>Core Strategic Themes</span>
            </div>
            <ul className="space-y-1.5">
              {selectedOpening.concepts.map((concept, i) => (
                <li key={i} className="text-xs text-gray-300 flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-atlas-gold mt-1.5 shrink-0" />
                  <span>{concept}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Center Column: Phaser Chessboard & Move Chronology (5 cols) */}
        <div className="lg:col-span-5 space-y-4 flex flex-col items-center">
          <PhaserGameContainer className="w-full" />

          {/* Move Sequence Interactive Strip */}
          <div className="w-full max-w-[620px] p-3 rounded-xl bg-atlas-card border border-atlas-border space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-mono text-[11px] text-atlas-goldDim uppercase">
                Variation Moves ({activeMoves.length})
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  data-testid="opening-flip-board"
                  onClick={() =>
                    openingController.setOrientation(
                      openingController.getOrientation() === 'white' ? 'black' : 'white'
                    )
                  }
                  title="Flip board orientation"
                  className="px-2 py-1 rounded bg-atlas-panel border border-atlas-border text-[11px] font-mono text-gray-300 hover:text-atlas-gold"
                >
                  Flip
                </button>
                <button
                  onClick={handleResetToStart}
                  title="Reset to starting position"
                  className="p-1.5 rounded bg-atlas-panel border border-atlas-border text-gray-400 hover:text-atlas-ivory"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  disabled={currentMoveIdx < 0}
                  onClick={handleStepPrev}
                  className={`p-1.5 rounded border ${
                    currentMoveIdx >= 0
                      ? 'bg-atlas-panel border-atlas-border text-atlas-ivory hover:text-atlas-gold'
                      : 'opacity-40 cursor-not-allowed border-atlas-border/40 text-gray-600'
                  }`}
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  disabled={currentMoveIdx + 1 >= activeMoves.length}
                  onClick={handleStepNext}
                  className={`p-1.5 rounded border ${
                    currentMoveIdx + 1 < activeMoves.length
                      ? 'bg-atlas-gold text-atlas-bg border-atlas-gold font-bold hover:brightness-110'
                      : 'opacity-40 cursor-not-allowed border-atlas-border/40 text-gray-600'
                  }`}
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Clickable Move Pills */}
            <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto font-mono text-xs">
              <button
                onClick={() => jumpToMoveIndex(-1)}
                className={`px-2 py-0.5 rounded text-[11px] border ${
                  currentMoveIdx === -1
                    ? 'bg-atlas-gold/25 border-atlas-gold text-atlas-gold font-bold'
                    : 'bg-atlas-panel/60 border-atlas-border text-gray-400 hover:text-atlas-ivory'
                }`}
              >
                Start
              </button>
              {activeMoves.map((san, idx) => {
                const isCurrent = currentMoveIdx === idx;
                const moveNumber = Math.floor(idx / 2) + 1;
                const isWhite = idx % 2 === 0;
                return (
                  <button
                    key={idx}
                    onClick={() => jumpToMoveIndex(idx)}
                    className={`px-2 py-0.5 rounded text-[11px] border transition ${
                      isCurrent
                        ? 'bg-atlas-gold border-atlas-gold text-atlas-bg font-bold shadow-sm'
                        : 'bg-atlas-panel/80 border-atlas-border text-gray-300 hover:text-atlas-gold'
                    }`}
                  >
                    {isWhite ? `${moveNumber}. ` : ''}{san}
                  </button>
                );
              })}
            </div>

            {/* Sandbox FEN Loader for interactive exploration & promotion drills */}
            <div className="pt-2 border-t border-atlas-border/60 flex flex-col gap-1.5">
              <div className="flex items-center gap-1.5">
                <input
                  data-testid="opening-custom-fen-input"
                  value={customFenInput}
                  onChange={(e) => setCustomFenInput(e.target.value)}
                  placeholder="Custom FEN sandbox (e.g. promotable position)"
                  className="flex-1 px-2.5 py-1 rounded bg-atlas-panel border border-atlas-border text-[11px] font-mono text-gray-200 focus:outline-none focus:border-atlas-gold"
                />
                <button
                  data-testid="opening-load-fen-btn"
                  onClick={handleLoadCustomFen}
                  className="px-2.5 py-1 rounded bg-atlas-gold/15 border border-atlas-gold/40 text-atlas-gold text-[11px] font-mono hover:bg-atlas-gold/25 shrink-0"
                >
                  Load FEN
                </button>
              </div>
              {fenError && <span className="text-[10px] text-rose-400 font-mono">{fenError}</span>}
            </div>
          </div>
        </div>

        {/* Right Column: Move Deep Dive & Stockfish Engine Analysis (3 cols) */}
        <div className="lg:col-span-3 space-y-4">
          {/* Move Explanation Card */}
          <div className="rounded-xl bg-atlas-card border border-atlas-border p-4 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-atlas-border/60">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-atlas-gold" />
                <span className="font-serif text-sm font-bold text-atlas-ivory">Move Explanation</span>
              </div>
              {currentSan && (
                <span className="font-mono text-xs px-2 py-0.5 rounded bg-atlas-gold/20 text-atlas-gold font-bold">
                  {currentSan}
                </span>
              )}
            </div>

            {currentAnnotation ? (
              <div className="space-y-2.5 text-xs animate-fadeIn">
                <div className="font-semibold text-atlas-ivory">{currentAnnotation.title}</div>
                <p className="text-gray-300 leading-relaxed">{currentAnnotation.explanation}</p>
                {currentAnnotation.threats && (
                  <div className="p-2 rounded bg-atlas-panel border border-atlas-border text-amber-200">
                    <span className="font-bold text-atlas-gold block text-[11px]">Threat Profile:</span>
                    {currentAnnotation.threats}
                  </div>
                )}
                {currentAnnotation.plans && (
                  <div className="p-2 rounded bg-atlas-panel border border-atlas-border text-teal-200">
                    <span className="font-bold text-teal-400 block text-[11px]">Strategic Plans:</span>
                    {currentAnnotation.plans}
                  </div>
                )}
              </div>
            ) : (
              <div className="text-xs text-gray-400 leading-relaxed py-2">
                {currentSan ? (
                  <p>Move <strong className="text-atlas-gold font-mono">{currentSan}</strong> played in this line. Develops pieces toward optimal central squares and establishes foundational pawn pressure.</p>
                ) : (
                  <p className="text-gray-500 italic">Select any move in the variation sequence above to review its strategic objective and threats.</p>
                )}
              </div>
            )}
          </div>

          {/* Integrated Stockfish Analysis Panel */}
          <EngineAnalysisPanel currentFen={gameState.fen} />
        </div>
      </div>
    </div>
  );
};
