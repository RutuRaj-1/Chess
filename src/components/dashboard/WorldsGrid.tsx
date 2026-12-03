import React from 'react';
import {
  BookOpen,
  Swords,
  Castle,
  Brain,
  Crown,
  Award,
  Bot,
  Layers,
  ArrowRight,
  Lock,
} from 'lucide-react';
import { ActiveTab } from '../layout/Sidebar';

interface WorldsGridProps {
  onSelectWorld: (tab: ActiveTab) => void;
}

export const WorldsGrid: React.FC<WorldsGridProps> = ({ onSelectWorld }) => {
  const worlds = [
    {
      id: 'sparring' as ActiveTab,
      title: 'AI Sparring Arena',
      subtitle: 'Play Stockfish 19 Across 6 Tiers',
      icon: <Bot className="w-6 h-6 text-purple-400" />,
      status: 'Available',
      accentColor: 'border-purple-500/40 hover:border-purple-400',
      description: 'Play complete White or Black games from Cadet to Grandmaster strength with analysis.',
    },
    {
      id: 'endgames' as ActiveTab,
      title: 'The Endgame Citadel',
      subtitle: 'Opposition, Lucena & Mating Nets',
      icon: <Castle className="w-6 h-6 text-blue-400" />,
      status: 'Available',
      accentColor: 'border-blue-500/40 hover:border-blue-400',
      description: 'Execute interactive theoretical endgames step-by-step with visual guides.',
    },
    {
      id: 'repertoire' as ActiveTab,
      title: 'Personal Repertoire',
      subtitle: 'Custom Lines, PGN & Recall Drills',
      icon: <Layers className="w-6 h-6 text-emerald-400" />,
      status: 'Available',
      accentColor: 'border-emerald-500/40 hover:border-emerald-400',
      description: 'Build your own White & Black opening systems and train via spaced repetition.',
    },
    {
      id: 'openings' as ActiveTab,
      title: 'The Opening Kingdom',
      subtitle: 'Verified Variation Trees & Engine',
      icon: <BookOpen className="w-6 h-6 text-amber-400" />,
      status: 'Available',
      accentColor: 'border-amber-500/40 hover:border-amber-400',
      description: 'Master central control, move orders, and strategic variation trees with MultiPV arrows.',
    },
    {
      id: 'tactics' as ActiveTab,
      title: 'The Tactical Arena',
      subtitle: 'Forks, Pins, Skewers & Attacks',
      icon: <Swords className="w-6 h-6 text-red-400" />,
      status: 'Available',
      accentColor: 'border-red-500/40 hover:border-red-400',
      description: 'Sharpen tactical calculation, double attacks, and checkmate motifs under pressure.',
    },
    {
      id: 'strategy',
      title: 'The Strategy Chamber',
      subtitle: 'Pawn Structures & Outposts',
      icon: <Brain className="w-6 h-6 text-indigo-400" />,
      status: 'Phase 4',
      accentColor: 'border-indigo-500/20 opacity-70',
      description: 'Formulate masterplans, evaluate weak complexes, and dominate open files.',
    },
    {
      id: 'checkmates',
      title: 'The Checkmate Vault',
      subtitle: 'Classic Mating Patterns',
      icon: <Crown className="w-6 h-6 text-teal-400" />,
      status: 'Phase 4',
      accentColor: 'border-teal-500/20 opacity-70',
      description: 'Anastasia’s mate, Smothered mate, Arabian mate, and corridor strikes.',
    },
    {
      id: 'grandmaster',
      title: 'Grandmaster Archives',
      subtitle: 'Immortal Games & Annotations',
      icon: <Award className="w-6 h-6 text-yellow-400" />,
      status: 'Phase 4',
      accentColor: 'border-yellow-500/20 opacity-70',
      description: 'Walk in the footprints of Kasparov, Fischer, Capablanca, and Tal.',
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-serif text-xl font-bold text-atlas-ivory">The Learning Realms</h2>
          <p className="text-xs text-gray-400">Select an active realm or arena to train your chess mastery</p>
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
                        <Lock className="w-2.5 h-2.5" /> Phase 4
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
                  <span className="text-gray-500 font-mono text-[11px]">Unlocks in Phase 4</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
