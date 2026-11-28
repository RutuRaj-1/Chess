import React from 'react';
import { Target, Flame, ArrowRight, ShieldAlert } from 'lucide-react';

interface DailyChallengeCardProps {
  onStartChallenge: () => void;
}

export const DailyChallengeCard: React.FC<DailyChallengeCardProps> = ({ onStartChallenge }) => {
  return (
    <div className="rounded-xl bg-gradient-to-br from-atlas-card to-atlas-panel border border-atlas-gold/30 p-5 relative overflow-hidden shadow-lg">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-atlas-gold/15 text-atlas-gold border border-atlas-gold/30">
            <Target className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-serif text-base font-bold text-atlas-ivory">Daily Tactical Trial</h3>
            <span className="text-[11px] font-mono text-atlas-gold">Expires in 7h 24m</span>
          </div>
        </div>
        <span className="text-xs font-mono px-2.5 py-1 rounded bg-atlas-gold/20 text-atlas-gold font-semibold">
          +150 XP
        </span>
      </div>

      <div className="mb-4">
        <h4 className="text-sm font-semibold text-atlas-ivory mb-1">The Italian Bishop Sacrifice (f7 Strike)</h4>
        <p className="text-xs text-gray-400 leading-relaxed">
          Black has left the king uncastled and vulnerable. Find the breakthrough move that obliterates the defensive shield.
        </p>
      </div>

      <div className="flex items-center justify-between pt-3 border-t border-atlas-border">
        <div className="flex items-center gap-2 text-xs text-gray-400">
          <Flame className="w-3.5 h-3.5 text-orange-400" />
          <span>Difficulty: Medium</span>
        </div>
        <button
          onClick={onStartChallenge}
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-atlas-panel border border-atlas-gold/40 text-atlas-gold text-xs font-medium hover:bg-atlas-gold hover:text-atlas-bg transition"
        >
          <span>Solve Challenge</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
