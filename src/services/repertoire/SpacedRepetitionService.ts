import { RepertoireLine, ReviewSchedule } from '../../types/repertoire';

/**
 * Transparent SM-2-inspired spaced-repetition scheduler.
 * Note: This implements a deterministic educational review heuristic for memory spacing —
 * it is NOT presented as a clinically or scientifically calibrated psychometric model.
 */
export class SpacedRepetitionService {
  private static readonly MIN_EASE = 1.3;
  private static readonly DEFAULT_EASE = 2.5;

  public static createDefaultSchedule(lineId: string, now: Date = new Date()): ReviewSchedule {
    return {
      lineId,
      nextReviewAt: now.toISOString(),
      attempts: 0,
      successfulRecalls: 0,
      repeatedMistakes: 0,
      reviewCount: 0,
      successRate: 0.5,
      easeFactor: SpacedRepetitionService.DEFAULT_EASE,
      intervalDays: 1,
    };
  }

  public static computeNextReview(
    schedule: ReviewSchedule,
    wasCorrect: boolean,
    now: Date = new Date()
  ): ReviewSchedule {
    const q = wasCorrect ? 4 : 1;
    const newEF = Math.max(
      SpacedRepetitionService.MIN_EASE,
      schedule.easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
    );

    const newInterval = wasCorrect
      ? schedule.reviewCount === 0
        ? 1
        : schedule.reviewCount === 1
        ? 6
        : Math.round(schedule.intervalDays * newEF)
      : 1;

    const attempts = schedule.attempts + 1;
    const successfulRecalls = schedule.successfulRecalls + (wasCorrect ? 1 : 0);
    const repeatedMistakes = schedule.repeatedMistakes + (wasCorrect ? 0 : 1);
    const successRate = Number((successfulRecalls / attempts).toFixed(2));

    const nextDate = new Date(now.getTime());
    nextDate.setDate(nextDate.getDate() + newInterval);

    return {
      ...schedule,
      lastReviewedAt: now.toISOString(),
      nextReviewAt: nextDate.toISOString(),
      attempts,
      successfulRecalls,
      repeatedMistakes,
      reviewCount: wasCorrect ? schedule.reviewCount + 1 : 0,
      successRate,
      easeFactor: Number(newEF.toFixed(2)),
      intervalDays: newInterval,
    };
  }

  public static isLineDue(schedule: ReviewSchedule | undefined, now: Date = new Date()): boolean {
    if (!schedule) return true;
    return new Date(schedule.nextReviewAt).getTime() <= now.getTime();
  }

  public static getDueLines(
    lines: RepertoireLine[],
    schedules: ReviewSchedule[],
    now: Date = new Date()
  ): RepertoireLine[] {
    const byId = new Map(schedules.map((s) => [s.lineId, s]));
    return lines.filter((l) => SpacedRepetitionService.isLineDue(byId.get(l.id), now));
  }
}
