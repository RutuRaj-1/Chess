// Unified Adaptive Spaced Repetition Types — Phase 6 Module A

import { SkillDomainId } from './skills';

export type ReviewContentType =
  | 'opening'
  | 'tactic'
  | 'endgame'
  | 'strategy'
  | 'checkmate'
  | 'repertoire';

export type ReviewOutcome =
  | 'correct-independent'
  | 'correct-hinted'
  | 'incorrect'
  | 'partial'
  | 'abandoned';

export type ReviewQueueStatus = 'new' | 'learning' | 'review' | 'mastered';

export interface ReviewSchedulerConfig {
  minEase: number;
  defaultEase: number;
  maxEase: number;
  initialLearningDays: number;
  graduatingDays: number;
  hintIntervalMultiplier: number;
  partialIntervalMultiplier: number;
  masteryStreakThreshold: number;
  masteryMinIntervalDays: number;
  lapseIntervalDays: number;
}

export const DEFAULT_REVIEW_SCHEDULER_CONFIG: ReviewSchedulerConfig = {
  minEase: 1.3,
  defaultEase: 2.5,
  maxEase: 3.0,
  initialLearningDays: 1,
  graduatingDays: 6,
  hintIntervalMultiplier: 0.55,
  partialIntervalMultiplier: 0.45,
  masteryStreakThreshold: 3,
  masteryMinIntervalDays: 14,
  lapseIntervalDays: 1,
};

export interface LearningReview {
  id: string; // deterministic e.g. "tactic:puzzle-fork-1"
  contentId: string;
  contentType: ReviewContentType;
  domain: SkillDomainId;
  title: string;
  subtitle: string;
  fen: string;
  orientation: 'white' | 'black';
  expectedSan: string;
  acceptableSanList: string[];
  hintText: string;
  explanation?: string;

  // Scheduler telemetry
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  lapses: number;
  attempts: number;
  independentSolves: number;
  hintedSolves: number;
  partialAttempts: number;
  abandonedCount: number;
  status: ReviewQueueStatus;
  lastOutcome?: ReviewOutcome;
  lastReviewedAt?: string;
  nextReviewAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReviewCenterSummary {
  totalItems: number;
  dueCount: number;
  overdueCount: number;
  newCount: number;
  learningCount: number;
  reviewCount: number;
  masteredCount: number;
  dueByType: Record<ReviewContentType, number>;
}
