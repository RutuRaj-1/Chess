import { describe, it, expect, beforeEach } from 'vitest';
import {
  computeNextLearningReview,
  learningReviewService,
} from './LearningReviewService';
import { DEFAULT_REVIEW_SCHEDULER_CONFIG } from '../../types/review';
import { repertoireService } from '../RepertoireService';

describe('LearningReviewService (Unified Adaptive Spaced Repetition)', () => {
  beforeEach(() => {
    learningReviewService.clearAll();
  });

  it('seeds verified curriculum reviews across all 6 learning categories cleanly', () => {
    const rep = repertoireService.create('Test Italian', 'w');
    repertoireService.addLine(rep.id, 'Mainline Giuoco Piano', ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5']);
    const summary = learningReviewService.getSummary(new Date('2026-12-04T10:00:00Z'));
    expect(summary.totalItems).toBeGreaterThan(25);
    expect(summary.dueByType.tactic).toBeGreaterThan(0);
    expect(summary.dueByType.endgame).toBeGreaterThan(0);
    expect(summary.dueByType.strategy).toBeGreaterThan(0);
    expect(summary.dueByType.checkmate).toBeGreaterThan(0);
    expect(summary.dueByType.opening).toBeGreaterThan(0);
    expect(summary.dueByType.repertoire).toBeGreaterThan(0);
  });

  it('advances intervals aggressively on independent solves and penalises hinted or partial recalls', () => {
    const item = learningReviewService.upsertItem({
      contentId: 'test-tactic-1',
      contentType: 'tactic',
      title: 'Test Fork',
      subtitle: 'Fork • Beginner',
      fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1',
      orientation: 'white',
      expectedSan: 'Rd8#',
      hintText: 'Check the 8th rank.',
    });

    const d1 = new Date('2026-12-01T12:00:00Z');
    const r1 = computeNextLearningReview(item, 'correct-independent', d1);
    expect(r1.repetitions).toBe(1);
    expect(r1.intervalDays).toBe(1);
    expect(r1.status).toBe('learning');

    const d2 = new Date('2026-12-02T12:00:00Z');
    const r2 = computeNextLearningReview(r1, 'correct-independent', d2);
    expect(r2.repetitions).toBe(2);
    expect(r2.intervalDays).toBe(6);
    expect(r2.status).toBe('review');

    // Hinted solve grows slower than an independent solve
    const d3 = new Date('2026-12-08T12:00:00Z');
    const hinted = computeNextLearningReview(r2, 'correct-hinted', d3);
    const indep = computeNextLearningReview(r2, 'correct-independent', d3);
    expect(indep.intervalDays).toBeGreaterThan(hinted.intervalDays);
    expect(indep.status).toBe('mastered');
    expect(hinted.status).toBe('review');

    // Partial shortens interval without resetting repetitions to 0
    const partial = computeNextLearningReview(indep, 'partial', d3);
    expect(partial.intervalDays).toBeLessThan(indep.intervalDays);
    expect(partial.status).toBe('learning');

    // Incorrect resets repetitions & clamps ease floor
    const failed = computeNextLearningReview(indep, 'incorrect', d3);
    expect(failed.repetitions).toBe(0);
    expect(failed.lapses).toBe(1);
    expect(failed.intervalDays).toBe(DEFAULT_REVIEW_SCHEDULER_CONFIG.lapseIntervalDays);
    expect(failed.easeFactor).toBeGreaterThanOrEqual(DEFAULT_REVIEW_SCHEDULER_CONFIG.minEase);
  });

  it('tracks abandoned outcomes without inflating attempts or delaying due date', () => {
    const base = new Date('2026-12-04T09:00:00Z');
    const item = learningReviewService.upsertItem(
      {
        contentId: 'test-endgame-1',
        contentType: 'endgame',
        title: 'Test Opposition',
        subtitle: 'Endgame',
        fen: '4k3/8/8/4P3/8/4K3/8/8 w - - 0 1',
        orientation: 'white',
        expectedSan: 'Ke4',
        hintText: 'Step up.',
      },
      base
    );

    const later = new Date('2026-12-04T11:00:00Z');
    const abandoned = computeNextLearningReview(item, 'abandoned', later);
    expect(abandoned.attempts).toBe(0);
    expect(abandoned.abandonedCount).toBe(1);
    expect(abandoned.nextReviewAt).toBe(later.toISOString());
    expect(abandoned.status).toBe('new');
  });
});
