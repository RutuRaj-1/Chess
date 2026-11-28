import React from 'react';
import { 
  BookOpen, 
  Swords, 
  Castle, 
  Brain, 
  Crown, 
  Award, 
  Cpu, 
  Crosshair,
  ArrowRight,
  Lock
} from 'lucide-react';
import { ActiveTab } from '../layout/Sidebar';

interface WorldsGridProps {
  onSelectWorld: (tab: ActiveTab) => void;
}

export const WorldsGrid: React.FC<WorldsGridProps> = ({ onSelectWorld }) => {
  const worlds = [
    {
      id: 'openings' as ActiveTab,
      title: 'The Opening Kingdom',
      subtitle: '8 Classical & Modern Repertoires',
      icon: <BookOpen className="w-6 h-6 text-amber-400" />,
      status: 'Available',
      accentColor: 'border-amber-500/40 hover:border-amber-400',
      description: 'Master central control, move orders, and strategic variation trees in interactive openings.',
    },
    {
      id: 'tactics' as ActiveTab,
      title: 'The Tactical Arena',
      subtitle: 'Forks, Pins, Skewers & Attacks',
      icon: <Swords className="w-6 h-6 text-red-400" />,
      status: 'Available',
      accentColor: 'border-red-500/40 hover:border-red-400',
      description: 'Sharpen tactical calculation, double attacks, and checkmate motifs under game pressure.',
    },
    {
      id: 'endgames' as ActiveTab,
      title: 'The Endgame Citadel',
      subtitle: 'Opposition & Theoretical Endings',
      icon: <Castle className="w-6 h-6 text-blue-400" />,
      status: 'Available',
      accentColor: 'border-blue-500/40 hover:border-blue-400',
      description: 'Unlock precise endgame conversion techniques: pawn promotion, rook bridges, and king activity.',
    },
    {
      id: 'strategy',
      title: 'The Strategy Chamber',
      subtitle: 'Pawn Structures & Outposts',
      icon: <Brain className="w-6 h-6 text-purple-400" />,
      status: 'Phase 2',
      accentColor: 'border-purple-500/20 opacity-70',
      description: 'Formulate masterplans, evaluate weak complexes, and dominate open files.',
    },
    {
      id: 'checkmates',
      title: 'The Checkmate Vault',
      subtitle: 'Classic Mating Patterns',
      icon: <Crown className="w-6 h-6 text-emerald-400" />,
      status: 'Phase 2',
      accentColor: 'border-emerald-500/20 opacity-70',
      description: 'Anastasias mate, Smothered mate, Arabian mate and the legendary corridor strikes.',
    },
    {
      id: 'grandmaster',
      title: 'Grandmaster Archives',
      subtitle: 'Immortal Games & Annotations',
      icon: <Award className="w-6 h-6 text-yellow-400" />,
      status: 'Phase 2',
      accentColor: 'border-yellow-500/20 opacity-70',
      description: 'Walk in the footprints of Kasparov, Fischer, Capablanca, and Tal.',
    },
    {
      id: 'engine',
      title: 'The Engine Laboratory',
      subtitle: 'Stockfish Analysis & Depth Eval',
      icon: <Cpu className="w-6 h-6 text-teal-400" />,
      status: 'Phase 2',
      accentColor: 'border-teal-500/20 opacity-70',
      description: 'Explore neural network evaluations, candidate moves, and engine lines.',
    },
    {
      id: 'trials',
      title: 'Grandmaster Trials',
      subtitle: 'Ranked Boss Battles',
      icon: <Crosshair className="w-6 h-6 text-rose-400" />,
      status: 'Phase 2',
      accentColor: 'border-rose-500/20 opacity-70',
      description: 'Face interactive AI simulated personalities in high-stakes test gauntlets.',
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-serif text-xl font-bold text-atlas-ivory">The Eight Learning Worlds</h2>
          <p className="text-xs text-gray-400">Select a realm to commence your tactical progression</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {worlds.map((w) => {
          const isInteractive = w.status === 'Available';
          return (
            <div
              key={w.id}
              onClick={() => isInteractive && onSelectWorld(w.id as ActiveTab)}
              className={`group relative rounded-xl bg-atlas-card/90 border p-5 flex flex-col justify-between transition-all duration-300 ${
                isInteractive
                  ? `${w.accentColor} hover:shadow-xl hover:-translate-y-1 cursor-pointer bg-gradient-to-b from-atlas-card to-atlas-panel`
                  : 'border-atlas-border/50 cursor-not-allowed bg-atlas-bg/40 opacity-60'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="p-2.5 rounded-lg bg-atlas-bg/80 border border-atlas-border">
                    {w.icon}
                  </div>
                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded-full uppercase tracking-wider ${
                      isInteractive
                        ? 'bg-atlas-gold/20 text-atlas-gold border border-atlas-gold/40'
                        : 'bg-gray-800 text-gray-400 border border-gray-700'
                    }`}
                  >
                    {isInteractive ? (
                      'Playable'
                    ) : (
                      <span className="flex items-center gap-1">
                        <Lock className="w-2.5 h-2.5" /> Phase 2
                      </span>
                    )}
                  </span>
                </div>

                <h3 className="font-serif text-base font-bold text-atlas-ivory group-hover:text-atlas-gold transition">
                  {w.title}
                </h3>
                <p className="text-xs text-atlas-goldDim font-medium mb-2">{w.subtitle}</p>
                <p className="text-[12px] text-gray-400 leading-relaxed line-clamp-3">
                  {w.description}
                </p>
              </div>

              <div className="pt-4 mt-3 border-t border-atlas-border/50 flex items-center justify-between text-xs">
                {isInteractive ? (
                  <>
                    <span className="text-atlas-gold font-medium">Enter Realm</span>
                    <ArrowRight className="w-4 h-4 text-atlas-gold group-hover:translate-x-1 transition" />
                  </>
                ) : (
                  <span className="text-gray-500 font-mono text-[11px]">Unlocks in Phase 2</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
