import React, { useState } from 'react';
import { VERIFIED_OPENINGS } from '../../content/openings';
import { OpeningEntry, OpeningVariation } from '../../types/chess';
import { chessController } from '../../services/ChessController';
import { BookOpen, Search, Filter, Play, Check, ChevronRight, Layers } from 'lucide-react';
import { ActiveTab } from '../layout/Sidebar';

interface OpeningExplorerViewProps {
  onNavigateToBoard: () => void;
}

export const OpeningExplorerView: React.FC<OpeningExplorerViewProps> = ({ onNavigateToBoard }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>('all');
  const [selectedOpening, setSelectedOpening] = useState<OpeningEntry>(VERIFIED_OPENINGS[0]);
  const [activeVariation, setActiveVariation] = useState<OpeningVariation | null>(null);

  const filteredOpenings = VERIFIED_OPENINGS.filter((op) => {
    const matchesSearch =
      op.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      op.eco.toLowerCase().includes(searchTerm.toLowerCase()) ||
      op.family.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDiff = selectedDifficulty === 'all' || op.difficulty.toLowerCase() === selectedDifficulty.toLowerCase();
    return matchesSearch && matchesDiff;
  });

  const handleSelectOpening = (op: OpeningEntry) => {
    setSelectedOpening(op);
    setActiveVariation(null);
  };

  const handlePlayVariationOnBoard = (moves: string[]) => {
    chessController.reset();
    for (const san of moves) {
      chessController.makeSanMove(san);
    }
    onNavigateToBoard();
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-atlas-border">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-atlas-gold mb-1">
            <BookOpen className="w-4 h-4" />
            <span>The Opening Kingdom • Verified Repertoire Catalog</span>
          </div>
          <h1 className="font-serif text-2xl font-bold text-atlas-ivory">Opening Variation Explorer</h1>
          <p className="text-xs text-gray-400 mt-1 max-w-2xl">
            Explore classical and modern opening systems, ECO classifications, mainline move trees, and tactical plans.
          </p>
        </div>

        {/* Search & Filter */}
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by name, ECO, family..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-4 py-2 rounded-lg bg-atlas-card border border-atlas-border text-xs text-atlas-ivory placeholder-gray-500 focus:outline-none focus:border-atlas-gold w-64"
            />
          </div>

          <select
            value={selectedDifficulty}
            onChange={(e) => setSelectedDifficulty(e.target.value)}
            className="px-3 py-2 rounded-lg bg-atlas-card border border-atlas-border text-xs text-atlas-ivory focus:outline-none focus:border-atlas-gold"
          >
            <option value="all">All Difficulties</option>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Openings List */}
        <div className="lg:col-span-5 space-y-3">
          <div className="text-xs font-mono text-atlas-goldDim uppercase tracking-wider px-1">
            Repertoire Systems ({filteredOpenings.length})
          </div>

          <div className="space-y-2 max-h-[680px] overflow-y-auto pr-1">
            {filteredOpenings.map((op) => {
              const isSelected = selectedOpening.id === op.id;
              return (
                <div
                  key={op.id}
                  onClick={() => handleSelectOpening(op)}
                  className={`p-4 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-atlas-card border-atlas-gold/50 shadow-md ring-1 ring-atlas-gold/20'
                      : 'bg-atlas-panel/70 border-atlas-border hover:bg-atlas-card hover:border-atlas-border/90'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-mono text-xs px-2 py-0.5 rounded bg-atlas-gold/15 text-atlas-gold font-bold">
                      {op.eco}
                    </span>
                    <span
                      className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${
                        op.difficulty === 'Beginner'
                          ? 'bg-emerald-500/15 text-emerald-400'
                          : op.difficulty === 'Intermediate'
                          ? 'bg-amber-500/15 text-amber-400'
                          : 'bg-red-500/15 text-red-400'
                      }`}
                    >
                      {op.difficulty}
                    </span>
                  </div>

                  <h3 className="font-serif text-base font-bold text-atlas-ivory mb-1">
                    {op.name}
                  </h3>
                  <p className="text-xs text-gray-400 line-clamp-2 leading-relaxed mb-3">
                    {op.explanation}
                  </p>

                  <div className="flex items-center justify-between pt-2 border-t border-atlas-border/50 text-xs">
                    <span className="text-[11px] font-mono text-gray-400">
                      {op.variations.length} Variation{op.variations.length !== 1 ? 's' : ''}
                    </span>
                    <span className="flex items-center gap-1 text-atlas-gold font-semibold text-[11px]">
                      <span>Inspect Line</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Selected Opening Deep Dive */}
        <div className="lg:col-span-7 space-y-5">
          <div className="rounded-xl bg-atlas-card border border-atlas-border p-6 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-mono text-atlas-gold uppercase tracking-wider block mb-1">
                  {selectedOpening.family}
                </span>
                <h2 className="font-serif text-2xl font-bold text-atlas-ivory">
                  {selectedOpening.name} ({selectedOpening.eco})
                </h2>
              </div>

              <button
                onClick={() => handlePlayVariationOnBoard(selectedOpening.mainline)}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-atlas-gold to-atlas-goldDim text-atlas-bg text-xs font-bold hover:brightness-110 active:scale-95 transition shadow-gold-glow"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Load Mainline on Board</span>
              </button>
            </div>

            <p className="text-sm text-gray-300 leading-relaxed">
              {selectedOpening.explanation}
            </p>

            {/* Mainline Moves display */}
            <div className="p-3.5 rounded-lg bg-atlas-panel border border-atlas-border">
              <div className="text-[11px] font-mono text-atlas-goldDim uppercase tracking-wider mb-2">
                Mainline Sequence
              </div>
              <div className="flex flex-wrap gap-2">
                {selectedOpening.mainline.map((move, idx) => (
                  <span
                    key={idx}
                    className="font-mono text-xs px-2.5 py-1 rounded bg-atlas-bg border border-atlas-border text-atlas-ivory"
                  >
                    {idx % 2 === 0 ? `${Math.floor(idx / 2) + 1}. ` : ''}{move}
                  </span>
                ))}
              </div>
            </div>

            {/* Key Concepts */}
            <div>
              <div className="text-xs font-serif font-bold text-atlas-gold mb-2 flex items-center gap-2">
                <Layers className="w-4 h-4" />
                <span>Core Strategic Themes</span>
              </div>
              <ul className="space-y-1.5">
                {selectedOpening.concepts.map((concept, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs text-gray-300">
                    <span className="w-1.5 h-1.5 rounded-full bg-atlas-gold mt-1.5 shrink-0" />
                    <span>{concept}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Variations Branch Tree */}
            <div>
              <div className="text-xs font-serif font-bold text-atlas-gold mb-3 flex items-center gap-2">
                <BookOpen className="w-4 h-4" />
                <span>Branching Variations</span>
              </div>

              <div className="space-y-2.5">
                {selectedOpening.variations.map((v) => (
                  <div
                    key={v.id}
                    className="p-3.5 rounded-lg bg-atlas-panel/80 border border-atlas-border hover:border-atlas-gold/40 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-xs font-bold text-atlas-ivory">{v.name}</div>
                      <p className="text-[11px] text-gray-400 mt-0.5">{v.description}</p>
                      <div className="font-mono text-[11px] text-amber-300/80 mt-1">
                        {v.moves.join(' ')}
                      </div>
                    </div>
                    <button
                      onClick={() => handlePlayVariationOnBoard(v.moves)}
                      className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-atlas-bg border border-atlas-gold/40 text-atlas-gold text-xs font-medium hover:bg-atlas-gold hover:text-atlas-bg transition"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Explore Line</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
