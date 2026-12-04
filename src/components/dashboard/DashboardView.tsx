import React, { useEffect, useState } from 'react';
import { ProgressionBanner } from './ProgressionBanner';
import { WorldsGrid } from './WorldsGrid';
import { DailyChallengeCard } from './DailyChallengeCard';
import { RecentActivity } from './RecentActivity';
import { SkillRadarWidget } from './SkillRadarWidget';
import { DailyMissionsWidget } from './DailyMissionsWidget';
import { learningReviewService } from '../../services/review/LearningReviewService';
import { ActiveTab } from '../layout/Sidebar';
import { useSparring } from '../../hooks/useSparring';
import { useEndgameLesson } from '../../hooks/useEndgameLesson';
import { useRepertoire } from '../../hooks/useRepertoire';
import { repertoireService } from '../../services/RepertoireService';
import { gameRepository } from '../../services/analysis/GameRepository';
import { strategyProgressService } from '../../services/StrategyProgressService';
import { checkmateProgressService } from '../../services/CheckmateProgressService';
import { grandmasterProgressService } from '../../services/GrandmasterProgressService';
import { academyProgressService } from '../../services/AcademyProgressService';
import { SkillMetricsService } from '../../services/skills/SkillMetricsService';
import { RecommendationService } from '../../services/skills/RecommendationService';
import { ENDGAME_LESSONS } from '../../content/endgameLessons';
import {
  Activity,
  AlertTriangle,
  Award,
  Bot,
  Brain,
  Castle,
  Clock,
  Crown,
  Layers,
  ArrowRight,
} from 'lucide-react';

interface DashboardViewProps {
  onNavigate: (tab: ActiveTab) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ onNavigate }) => {
  const { recentGames } = useSparring();
  const { progressMap } = useEndgameLesson();
  const { repertoires } = useRepertoire();

  const [importedGamesCount, setImportedGamesCount] = useState(() => gameRepository.getAllGames().length);
  const [latestImportedGame, setLatestImportedGame] = useState(() => gameRepository.getAllGames()[0]);
  const [draftMistakesCount, setDraftMistakesCount] = useState(
    () => gameRepository.getAllSavedOrDraftPuzzles().length
  );
  const [strategyDone, setStrategyDone] = useState(
    () => Object.values(strategyProgressService.getAll()).filter((e) => e.completed).length
  );
  const [checkmatesSolved, setCheckmatesSolved] = useState(
    () => Object.values(checkmateProgressService.getAll()).filter((e) => e.solved).length
  );
  const [recentGmCount, setRecentGmCount] = useState(
    () => grandmasterProgressService.getRecentList().length
  );
  const [skillRevision, setSkillRevision] = useState(0);

  useEffect(() => {
    const refreshRadar = () => setSkillRevision((r) => r + 1);
    const u1 = gameRepository.subscribe(() => {
      const all = gameRepository.getAllGames();
      setImportedGamesCount(all.length);
      setLatestImportedGame(all[0]);
      setDraftMistakesCount(gameRepository.getAllSavedOrDraftPuzzles().length);
      refreshRadar();
    });
    const u2 = strategyProgressService.subscribe(() => {
      setStrategyDone(
        Object.values(strategyProgressService.getAll()).filter((e) => e.completed).length
      );
      refreshRadar();
    });
    const u3 = checkmateProgressService.subscribe(() => {
      setCheckmatesSolved(
        Object.values(checkmateProgressService.getAll()).filter((e) => e.solved).length
      );
      refreshRadar();
    });
    const u4 = grandmasterProgressService.subscribe(() => {
      setRecentGmCount(grandmasterProgressService.getRecentList().length);
      refreshRadar();
    });
    const u5 = academyProgressService.subscribe(refreshRadar);
    const u6 = learningReviewService.subscribe(refreshRadar);
    return () => {
      u1();
      u2();
      u3();
      u4();
      u5();
      u6();
    };
  }, []);

  const skillTelemetry = React.useMemo(
    () => SkillMetricsService.collectLiveTelemetry(),
    [skillRevision, recentGames, progressMap, repertoires]
  );
  const skillRadar = React.useMemo(
    () => SkillMetricsService.computeSnapshot(skillTelemetry),
    [skillTelemetry]
  );
  const recommendations = React.useMemo(
    () => RecommendationService.generate(skillRadar, skillTelemetry),
    [skillRadar, skillTelemetry]
  );

  const latestAiGame = recentGames[0];
  const latestAnalysis = latestImportedGame
    ? gameRepository.getAnalysis(latestImportedGame.id)
    : undefined;
  const masteredEndgames = Object.values(progressMap).filter(
    (p) => p.masteryStatus === 'mastered'
  ).length;
  const totalLines = repertoires.reduce((sum, r) => sum + r.lines.length, 0);
  const dueRevisions = repertoireService.getTotalDueCount();

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 animate-fadeIn">
      {/* Progression Hero */}
      <ProgressionBanner onContinue={() => onNavigate('lesson')} />

      {/* Phase 6 Adaptive Daily Missions, Study Streak & Review Queue */}
      <DailyMissionsWidget onNavigate={onNavigate} />

      {/* Phase 5 Unified 7-Domain Skill Radar & Recommendations */}
      <SkillRadarWidget
        radar={skillRadar}
        recommendations={recommendations}
        onNavigate={onNavigate}
      />

      {/* Phase 4 Real-Data Telemetry Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          onClick={() => onNavigate('analysis')}
          className="text-left p-4 rounded-xl bg-atlas-card border border-atlas-border hover:border-teal-500/40 transition space-y-1.5"
        >
          <div className="flex items-center justify-between text-xs text-teal-400 font-mono">
            <span className="flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5" /> Game Analysis Lab
            </span>
            <ArrowRight className="w-3.5 h-3.5" />
          </div>
          <div className="font-serif text-sm font-bold text-atlas-ivory truncate">
            {latestImportedGame
              ? `${latestImportedGame.headers.White} vs ${latestImportedGame.headers.Black}`
              : 'No imported games yet'}
          </div>
          <div className="text-[11px] text-gray-400">
            {latestAnalysis
              ? `${latestAnalysis.criticalMoments.length} critical swings · ${importedGamesCount} saved`
              : importedGamesCount > 0
              ? `${importedGamesCount} imported PGN ready for review`
              : 'Paste Chess.com / Lichess PGNs'}
          </div>
        </button>

        <button
          onClick={() => onNavigate('analysis')}
          className="text-left p-4 rounded-xl bg-atlas-card border border-atlas-border hover:border-amber-500/40 transition space-y-1.5"
        >
          <div className="flex items-center justify-between text-xs text-amber-400 font-mono">
            <span className="flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5" /> Mistake Drills
            </span>
            <ArrowRight className="w-3.5 h-3.5" />
          </div>
          <div className="font-serif text-sm font-bold text-atlas-ivory">
            {draftMistakesCount} Extracted {draftMistakesCount === 1 ? 'Puzzle' : 'Puzzles'}
          </div>
          <div className="text-[11px] text-gray-400">
            {draftMistakesCount > 0
              ? 'Practise critical moments from games'
              : 'Analyse a game to extract drills'}
          </div>
        </button>

        <button
          onClick={() => onNavigate('strategy')}
          className="text-left p-4 rounded-xl bg-atlas-card border border-atlas-border hover:border-indigo-500/40 transition space-y-1.5"
        >
          <div className="flex items-center justify-between text-xs text-indigo-400 font-mono">
            <span className="flex items-center gap-1.5">
              <Brain className="w-3.5 h-3.5" /> Strategy Chamber
            </span>
            <ArrowRight className="w-3.5 h-3.5" />
          </div>
          <div className="font-serif text-sm font-bold text-atlas-ivory">
            {strategyDone} / 8 Concepts Completed
          </div>
          <div className="text-[11px] text-gray-400">
            IQP, Minority Attack & Outposts
          </div>
        </button>

        <button
          onClick={() => onNavigate('checkmates')}
          className="text-left p-4 rounded-xl bg-atlas-card border border-atlas-border hover:border-teal-400/40 transition space-y-1.5"
        >
          <div className="flex items-center justify-between text-xs text-teal-300 font-mono">
            <span className="flex items-center gap-1.5">
              <Crown className="w-3.5 h-3.5" /> Checkmate Vault
            </span>
            <ArrowRight className="w-3.5 h-3.5" />
          </div>
          <div className="font-serif text-sm font-bold text-atlas-ivory">
            {checkmatesSolved} / 10 Patterns Solved
          </div>
          <div className="text-[11px] text-gray-400">
            Classic mating nets & defence
          </div>
        </button>

        <button
          onClick={() => onNavigate('grandmaster')}
          className="text-left p-4 rounded-xl bg-atlas-card border border-atlas-border hover:border-yellow-500/40 transition space-y-1.5"
        >
          <div className="flex items-center justify-between text-xs text-yellow-400 font-mono">
            <span className="flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5" /> GM Archives
            </span>
            <ArrowRight className="w-3.5 h-3.5" />
          </div>
          <div className="font-serif text-sm font-bold text-atlas-ivory">
            {recentGmCount} / 6 Studied Games
          </div>
          <div className="text-[11px] text-gray-400">
            Morphy, Fischer, Capablanca & Tal era
          </div>
        </button>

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
              <Layers className="w-3.5 h-3.5" /> Personal Repertoire
            </span>
            <ArrowRight className="w-3.5 h-3.5" />
          </div>
          <div className="font-serif text-sm font-bold text-atlas-ivory">
            {repertoires.length} Systems · {totalLines} Lines
          </div>
          <div className="text-[11px] text-gray-400 flex items-center gap-1">
            <Clock className="w-3 h-3 text-amber-400" />
            <span>{dueRevisions} due for recall review</span>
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
