import { describe, it, expect, beforeEach } from 'vitest';
import {
  computePlayerRank,
  dailyStudyPlannerService,
} from './DailyStudyPlannerService';
import { learningReviewService } from '../review/LearningReviewService';
import { studyStreakService } from './StudyStreakService';

describe('DailyStudyPlannerService (Missions & Idempotent XP Ledger)', () => {
  beforeEach(() => {
    learningReviewService.clearAll();
    studyStreakService.clearAll();
    dailyStudyPlannerService.clearAll();
  });

  it('switches cleanly between Quick (2), Standard (3), and Deep Study (4) workloads', () => {
    const now = new Date('2026-12-04T10:00:00Z');
    const quick = dailyStudyPlannerService.setWorkloadMode('quick', now);
    expect(quick.missions).toHaveLength(2);

    const std = dailyStudyPlannerService.setWorkloadMode('standard', now);
    expect(std.missions).toHaveLength(3);

    const deep = dailyStudyPlannerService.setWorkloadMode('deep', now);
    expect(deep.missions).toHaveLength(4);
  });

  it('prevents duplicate XP exploits when replaying or completing identical items multiple times today', () => {
    const now = new Date('2026-12-04T12:00:00Z');
    const first = dailyStudyPlannerService.recordStudyEvent(
      {
        type: 'review-completed',
        itemId: 'tactic:puzzle-fork-1',
        domain: 'tactics',
        outcome: 'independent',
      },
      now
    );
    expect(first.xpEarned).toBe(20);
    const xpAfterFirst = first.snapshot.xpLedger.totalXp;

    // Repeating identical event same day grants 0 extra XP and cannot inflate mission counter
    const duplicate = dailyStudyPlannerService.recordStudyEvent(
      {
        type: 'review-completed',
        itemId: 'tactic:puzzle-fork-1',
        domain: 'tactics',
        outcome: 'independent',
      },
      now
    );
    expect(duplicate.xpEarned).toBe(0);
    expect(duplicate.snapshot.xpLedger.totalXp).toBe(xpAfterFirst);
  });

  it('computes player ranks consistently without synthetic inflation', () => {
    expect(computePlayerRank(0).level).toBe(1);
    expect(computePlayerRank(0).title).toBe('Initiate');
    expect(computePlayerRank(850).title).toBe('Acolyte');
    expect(computePlayerRank(850).level).toBe(4);
  });
});
