// DailyMissionsWidget — Phase 6 Module B
// Displays adaptive daily study missions, Quick/Standard/Deep workload selector,
// study streak summary, Review Centre shortcut, and Visual Appearance shortcut.

import React, { useEffect, useState } from 'react';
import {
  Brain,
  CheckCircle2,
  Circle,
  Cloud,
  Flame,
  Palette,
  RotateCcw,
  Sparkles,
  Target,
} from 'lucide-react';
import { ActiveTab } from '../layout/Sidebar';
import {
  dailyStudyPlannerService,
  DailyPlannerSnapshot,
} from '../../services/missions/DailyStudyPlannerService';
import { studyStreakService } from '../../services/missions/StudyStreakService';
import { learningReviewService } from '../../services/review/LearningReviewService';
import { cloudSyncService } from '../../services/cloud/CloudSyncService';
import { themeService } from '../../services/theme/ThemeService';
import { StudyWorkloadMode } from '../../types/missions';

interface DailyMissionsWidgetProps {
  onNavigate: (tab: ActiveTab) => void;
}

const WORKLOAD_OPTIONS: { id: StudyWorkloadMode; label: string; hint: string }[] = [
  { id: 'quick', label: 'Quick', hint: '2 missions (~5m)' },
  { id: 'standard', label: 'Standard', hint: '3 missions (~15m)' },
  { id: 'deep', label: 'Deep Study', hint: '4 missions (~30m)' },
];

export const DailyMissionsWidget: React.FC<DailyMissionsWidgetProps> = ({ onNavigate }) => {
  const [planner, setPlanner] = useState<DailyPlannerSnapshot>(() =>
    dailyStudyPlannerService.getSnapshot()
  );
  const [streak, setStreak] = useState(() => studyStreakService.getState());
  const [reviewSummary, setReviewSummary] = useState(() => learningReviewService.getSummary());
  const [sync, setSync] = useState(() => cloudSyncService.getStatus());
  const [boardTheme, setBoardTheme] = useState(() => themeService.getBoardTheme());

  useEffect(() => {
    const u1 = dailyStudyPlannerService.subscribe(setPlanner);
    const u2 = studyStreakService.subscribe(() => setStreak(studyStreakService.getState()));
    const u3 = learningReviewService.subscribe(() =>
      setReviewSummary(learningReviewService.getSummary())
    );
    const u4 = cloudSyncService.subscribe(setSync);
    const u5 = themeService.subscribe(() => setBoardTheme(themeService.getBoardTheme()));
    return () => {
      u1();
      u2();
      u3();
      u4();
      u5();
    };
  }, []);

  return (
    <div
      data-testid="daily-missions-widget"
      className="rounded-2xl bg-atlas-card border border-atlas-border p-5 space-y-5"
    >
      {/* Top Row: Title + Workload Switcher + Quick Shortcuts */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-3 border-b border-atlas-border/60">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-atlas-gold uppercase tracking-wider">
            <Target className="w-4 h-4" />
            <span>Today&apos;s Adaptive Study Mission</span>
          </div>
          <h2 className="font-serif text-xl font-bold text-atlas-ivory mt-1">
            Level {planner.rank.level} {planner.rank.title} · {planner.rank.totalXp.toLocaleString()} XP
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg bg-atlas-panel border border-atlas-border p-0.5">
            {WORKLOAD_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                data-testid={`workload-${opt.id}`}
                title={opt.hint}
                onClick={() => dailyStudyPlannerService.setWorkloadMode(opt.id)}
                className={`px-3 py-1 rounded-md text-xs font-medium transition ${
                  planner.workloadMode === opt.id
                    ? 'bg-atlas-gold text-atlas-bg font-bold'
                    : 'text-gray-400 hover:text-atlas-ivory'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            onClick={() => onNavigate('settings')}
            data-testid="dashboard-theme-shortcut"
            className="px-3 py-1.5 rounded-lg bg-atlas-panel border border-atlas-border text-xs text-gray-300 hover:border-atlas-gold/40 flex items-center gap-1.5"
          >
            <Palette className="w-3.5 h-3.5 text-atlas-gold" />
            <span>{boardTheme.name}</span>
          </button>
        </div>
      </div>

      {/* Middle Row: 3 Summary Cards (Review Centre, Study Streak, Cloud/Sync) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <button
          data-testid="dashboard-review-card"
          onClick={() => onNavigate('review')}
          className="p-3.5 rounded-xl bg-atlas-panel border border-atlas-border hover:border-amber-400/50 transition text-left space-y-1"
        >
          <div className="flex items-center justify-between text-xs font-mono text-amber-300">
            <span className="flex items-center gap-1.5">
              <RotateCcw className="w-3.5 h-3.5" />
              Review Centre Queue
            </span>
            <span className="font-bold">{reviewSummary.dueCount} due</span>
          </div>
          <div className="text-sm font-semibold text-atlas-ivory">
            {reviewSummary.overdueCount > 0
              ? `${reviewSummary.overdueCount} Overdue · ${reviewSummary.learningCount} Learning`
              : `${reviewSummary.newCount} New · ${reviewSummary.masteredCount} Mastered`}
          </div>
          <div className="text-[11px] text-gray-400">
            Unified recall across all 6 curriculum worlds
          </div>
        </button>

        <div className="p-3.5 rounded-xl bg-atlas-panel border border-atlas-border space-y-1">
          <div className="flex items-center justify-between text-xs font-mono text-orange-300">
            <span className="flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5" />
              Study Streak
            </span>
            <span>Best: {streak.longestStreak}d</span>
          </div>
          <div className="text-sm font-semibold text-atlas-ivory">
            {streak.effectiveStreak} Consecutive Day{streak.effectiveStreak === 1 ? '' : 's'}
          </div>
          <div className="text-[11px] text-gray-400">
            {streak.studiedToday
              ? 'Qualified study recorded today.'
              : 'Complete a review, drill, sparring, or analysis today.'}
          </div>
        </div>

        <button
          onClick={() => onNavigate('settings')}
          className="p-3.5 rounded-xl bg-atlas-panel border border-atlas-border hover:border-sky-400/40 transition text-left space-y-1"
        >
          <div className="flex items-center justify-between text-xs font-mono text-sky-300">
            <span className="flex items-center gap-1.5">
              <Cloud className="w-3.5 h-3.5" />
              Cloud &amp; Realtime
            </span>
            <span className="uppercase text-[10px]">
              {sync.cloudSyncOptIn && sync.isConfigured ? sync.realtimeStatus ?? sync.syncState : 'Local-First'}
            </span>
          </div>
          <div className="text-sm font-semibold text-atlas-ivory">
            {sync.cloudSyncOptIn && sync.isConfigured
              ? `${sync.pendingCount} Pending · ${sync.conflicts.length} Conflicts`
              : 'Private Local Browser Storage'}
          </div>
          <div className="text-[11px] text-gray-400">
            Configure optional Supabase sync &amp; themes
          </div>
        </button>
      </div>

      {/* Mission Checklist */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {planner.missions.map((mission) => (
          <div
            key={mission.id}
            data-testid={`mission-card-${mission.id}`}
            className={`p-3.5 rounded-xl border flex flex-col justify-between gap-2 transition ${
              mission.completed
                ? 'bg-emerald-500/10 border-emerald-500/40'
                : 'bg-atlas-panel/70 border-atlas-border'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2.5">
                {mission.completed ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <Circle className="w-4 h-4 text-atlas-gold shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="text-xs font-semibold text-atlas-ivory">{mission.title}</div>
                  <div className="text-[11px] text-gray-400 mt-0.5">{mission.description}</div>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded bg-atlas-bg border border-atlas-border text-[10px] font-mono text-atlas-gold shrink-0">
                +{mission.xpReward} XP
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <div className="flex-1">
                <div className="flex justify-between text-[10px] font-mono text-gray-400 mb-1">
                  <span>{mission.rationale}</span>
                  <span className="ml-2 shrink-0">
                    {mission.progressCount}/{mission.requiredCount}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-atlas-bg overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      mission.completed ? 'bg-emerald-400' : 'bg-atlas-gold'
                    }`}
                    style={{
                      width: `${Math.round((mission.progressCount / Math.max(1, mission.requiredCount)) * 100)}%`,
                    }}
                  />
                </div>
              </div>

              {!mission.completed && (
                <button
                  onClick={() => onNavigate(mission.targetTab)}
                  className="px-2.5 py-1 rounded-md bg-atlas-gold/15 border border-atlas-gold/40 text-atlas-gold text-[11px] font-medium hover:bg-atlas-gold/25 shrink-0 flex items-center gap-1"
                >
                  <Sparkles className="w-3 h-3" />
                  Train
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {reviewSummary.dueCount > 0 && (
        <div className="flex items-center justify-between pt-1 text-[11px] text-gray-400">
          <span className="flex items-center gap-1.5">
            <Brain className="w-3.5 h-3.5 text-atlas-gold" />
            Missions prioritize overdue reviews, game mistakes, and weakest evidenced domains.
          </span>
          <button
            onClick={() => onNavigate('review')}
            className="text-atlas-gold hover:underline font-medium shrink-0"
          >
            Open Review Centre →
          </button>
        </div>
      )}
    </div>
  );
};
