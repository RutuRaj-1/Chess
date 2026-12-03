import React from 'react';
import { ProgressionBanner } from './ProgressionBanner';
import { WorldsGrid } from './WorldsGrid';
import { DailyChallengeCard } from './DailyChallengeCard';
import { RecentActivity } from './RecentActivity';
import { ActiveTab } from '../layout/Sidebar';
import { useSparring } from '../../hooks/useSparring';
import { useEndgameLesson } from '../../hooks/useEndgameLesson';
import { useRepertoire } from '../../hooks/useRepertoire';
import { repertoireService } from '../../services/RepertoireService';
import { ENDGAME_LESSONS } from '../../content/endgameLessons';
import { Bot, Castle, Layers, Clock, ArrowRight } from 'lucide-react';

interface DashboardViewProps {
  onNavigate: (tab: ActiveTab) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ onNavigate }) => {
  const { recentGames } = useSparring();
  const { progressMap } = useEndgameLesson();
  const { repertoires } = useRepertoire();

  const latestAiGame = recentGames[0];
  const masteredEndgames = Object.values(progressMap).filter(
    (p) => p.masteryStatus === 'mastered'
  ).length;
  const totalLines = repertoires.reduce((sum, r) => sum + r.lines.length, 0);
  const dueRevisions = repertoireService.getTotalDueCount();

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 animate-fadeIn">
      {/* Progression Hero */}
      <ProgressionBanner onContinue={() => onNavigate('lesson')} />

      {/* Phase 3 Live Academy Telemetry Strip */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <button
          onClick={() => onNavigate('sparring')}
          className="text-left p-4 rounded-xl bg-atlas-card border border-atlas-border hover:border-purple-500/40 transition space-y-1.5"
        >
          <div className="flex items-center justify-between text-xs text-purple-400 font-mono">
            <span className="flex items-center gap-1.5">
              <Bot className="w-3.5 h-3.5" /> Recent AI Match
            </span>
            <ArrowRight className="w-3.5 h-3.5" />
          </div>
          <div className="font-serif text-sm font-bold text-atlas-ivory">
            {latestAiGame
              ? `${latestAiGame.winner === 'player' ? 'Victory' : latestAiGame.winner === 'draw' ? 'Draw' : 'Loss'} vs ${latestAiGame.difficulty}`
              : 'No matches recorded'}
          </div>
          <div className="text-[11px] text-gray-400">
            {latestAiGame
              ? `${latestAiGame.movesPlayed} ply · ${latestAiGame.reason}`
              : 'Challenge Stockfish 19 Lite'}
          </div>
        </button>

        <button
          onClick={() => onNavigate('endgames')}
          className="text-left p-4 rounded-xl bg-atlas-card border border-atlas-border hover:border-blue-500/40 transition space-y-1.5"
        >
          <div className="flex items-center justify-between text-xs text-blue-400 font-mono">
            <span className="flex items-center gap-1.5">
              <Castle className="w-3.5 h-3.5" /> Endgame Citadel
            </span>
            <ArrowRight className="w-3.5 h-3.5" />
          </div>
          <div className="font-serif text-sm font-bold text-atlas-ivory">
            {masteredEndgames} / {ENDGAME_LESSONS.length} Mastered
          </div>
          <div className="text-[11px] text-gray-400">
            Opposition, Lucena & Mate drills
          </div>
        </button>

        <button
          onClick={() => onNavigate('repertoire')}
          className="text-left p-4 rounded-xl bg-atlas-card border border-atlas-border hover:border-emerald-500/40 transition space-y-1.5"
        >
          <div className="flex items-center justify-between text-xs text-emerald-400 font-mono">
            <span className="flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5" /> Saved Repertoires
            </span>
            <ArrowRight className="w-3.5 h-3.5" />
          </div>
          <div className="font-serif text-sm font-bold text-atlas-ivory">
            {repertoires.length} Systems · {totalLines} Lines
          </div>
          <div className="text-[11px] text-gray-400">
            White & Black lines with PGN/JSON
          </div>
        </button>

        <button
          onClick={() => onNavigate('repertoire')}
          className="text-left p-4 rounded-xl bg-atlas-card border border-atlas-border hover:border-amber-500/40 transition space-y-1.5"
        >
          <div className="flex items-center justify-between text-xs text-amber-400 font-mono">
            <span className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" /> Due Revisions
            </span>
            <ArrowRight className="w-3.5 h-3.5" />
          </div>
          <div className="font-serif text-sm font-bold text-atlas-ivory">
            {dueRevisions} {dueRevisions === 1 ? 'Line Due' : 'Lines Due'}
          </div>
          <div className="text-[11px] text-gray-400">
            Spaced-repetition recall queue
          </div>
        </button>
      </div>

      {/* Main Grid: Worlds + Sidebar Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <WorldsGrid onSelectWorld={onNavigate} />
        </div>
        <div className="space-y-6">
          <DailyChallengeCard onStartChallenge={() => onNavigate('tactics')} />
          <RecentActivity />
        </div>
      </div>
    </div>
  );
};
