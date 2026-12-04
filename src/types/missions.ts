// Daily Missions, Study Streaks & Progression Types — Phase 6 Module B

import { ActiveTab } from '../components/layout/Sidebar';
import { SkillDomainId } from './skills';

export type StudyWorkloadMode = 'quick' | 'standard' | 'deep';

export type MissionCategory =
  | 'spaced-review'
  | 'mistake-drill'
  | 'weakness-domain'
  | 'new-lesson'
  | 'analysis-or-sparring';

export interface DailyMission {
  id: string;
  dateKey: string; // YYYY-MM-DD local timezone
  category: MissionCategory;
  title: string;
  description: string;
  rationale: string;
  targetTab: ActiveTab;
  domain?: SkillDomainId;
  requiredCount: number;
  progressCount: number;
  xpReward: number;
  completed: boolean;
  claimed: boolean;
  claimedAt?: string;
}

export interface StudyStreakState {
  version: 1;
  currentStreak: number;
  longestStreak: number;
  lastStudyDateKey: string | null;
  activeDateKeys: string[]; // Recent qualifying YYYY-MM-DD local dates
}

export interface XpLedgerState {
  version: 1;
  totalXp: number;
  claimedMissionKeys: string[]; // `${dateKey}:${missionId}` for idempotency
  activityXpKeys: string[];     // `${dateKey}:${activityId}` for idempotency
  updatedAt: string;
}

export interface PlayerRankInfo {
  level: number;
  title: string;
  totalXp: number;
  levelStartXp: number;
  nextLevelXp: number;
  progressPercent: number;
}

export type StudyActivityEvent =
  | { type: 'review-completed'; itemId: string; domain: SkillDomainId; outcome: 'independent' | 'hinted' | 'partial' | 'incorrect' }
  | { type: 'lesson-completed'; lessonId: string; domain: SkillDomainId; independent: boolean }
  | { type: 'analysis-completed'; gameId: string }
  | { type: 'sparring-completed'; gameId: string }
  | { type: 'repertoire-drilled'; lineId: string };
