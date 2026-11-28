import React from 'react';
import { Sparkles, ArrowRight, ShieldCheck, Award } from 'lucide-react';

interface ProgressionBannerProps {
  onContinue: () => void;
}

export const ProgressionBanner: React.FC<ProgressionBannerProps> = ({ onContinue }) => {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-atlas-card via-atlas-panel to-atlas-card border border-atlas-border p-6 shadow-xl">
      {/* Background ambient lighting */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-atlas-gold/5 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />
      
      <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-atlas-gold/15 border border-atlas-gold/30 text-atlas-gold text-xs font-mono uppercase tracking-widest mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Path of the Grandmaster — Level 4</span>
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-atlas-ivory tracking-wide">
            Welcome to the Academy Sanctum
          </h1>
          <p className="mt-2 text-sm text-gray-400 max-w-xl leading-relaxed">
            Your current mastery track is <span className="text-atlas-gold font-semibold">The Classical Foundations</span>.
            Engage with interactive positions, master theoretical openings, and test your tactics in real-time.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
          <div className="p-4 rounded-xl bg-atlas-bg/80 border border-atlas-border/80 flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-atlas-gold/10 border border-atlas-gold/30 flex items-center justify-center text-atlas-gold">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <div className="text-xs text-gray-400 font-mono">Current Lesson</div>
              <div className="text-sm font-semibold text-atlas-ivory">Italian Game: Harmony</div>
              <div className="text-[11px] text-atlas-gold">Step 1 of 6 Ready</div>
            </div>
          </div>

          <button
            onClick={onContinue}
            className="flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-atlas-gold to-atlas-goldDim text-atlas-bg font-semibold text-sm hover:brightness-110 active:scale-95 transition shadow-gold-glow"
          >
            <span>Enter Lesson</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
