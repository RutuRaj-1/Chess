import { describe, it, expect, beforeEach } from 'vitest';
import {
  calendarDayDiff,
  studyStreakService,
  toLocalDateKey,
} from './StudyStreakService';

describe('StudyStreakService (DST-Safe Local Timezone Streaks)', () => {
  beforeEach(() => {
    studyStreakService.clearAll();
  });

  it('computes exact local calendar day diffs across Daylight Saving Time transitions', () => {
    // 2026-03-08 is US Spring Forward (23-hour day in America/New_York)
    const dayBefore = toLocalDateKey(new Date('2026-03-07T23:30:00-05:00'), 'America/New_York');
    const dstDay = toLocalDateKey(new Date('2026-03-08T18:00:00-04:00'), 'America/New_York');
    const dayAfter = toLocalDateKey(new Date('2026-03-09T09:00:00-04:00'), 'America/New_York');

    expect(dayBefore).toBe('2026-03-07');
    expect(dstDay).toBe('2026-03-08');
    expect(dayAfter).toBe('2026-03-09');
    expect(calendarDayDiff(dayBefore, dstDay)).toBe(1);
    expect(calendarDayDiff(dstDay, dayAfter)).toBe(1);
  });

  it('stays 0 until a genuine qualifying learning activity occurs, deduplicates same-day, and resets after missed days', () => {
    const initial = studyStreakService.getState(new Date('2026-12-01T10:00:00Z'), 'UTC');
    expect(initial.currentStreak).toBe(0);
    expect(initial.studiedToday).toBe(false);

    // Day 1 qualifying study
    const s1a = studyStreakService.recordQualifyingActivity(new Date('2026-12-01T10:00:00Z'), 'UTC');
    expect(s1a.currentStreak).toBe(1);

    // Repeat activity same day MUST NOT increment streak twice
    const s1b = studyStreakService.recordQualifyingActivity(new Date('2026-12-01T21:00:00Z'), 'UTC');
    expect(s1b.currentStreak).toBe(1);

    // Consecutive Day 2
    const s2 = studyStreakService.recordQualifyingActivity(new Date('2026-12-02T08:00:00Z'), 'UTC');
    expect(s2.currentStreak).toBe(2);
    expect(s2.longestStreak).toBe(2);

    // Checking state after 2 missed days shows effectiveStreak = 0 cleanly
    const stale = studyStreakService.getState(new Date('2026-12-05T09:00:00Z'), 'UTC');
    expect(stale.effectiveStreak).toBe(0);

    // Next qualifying study restarts streak cleanly at 1 while preserving longestStreak
    const restarted = studyStreakService.recordQualifyingActivity(new Date('2026-12-05T09:30:00Z'), 'UTC');
    expect(restarted.currentStreak).toBe(1);
    expect(restarted.longestStreak).toBe(2);
  });
});
