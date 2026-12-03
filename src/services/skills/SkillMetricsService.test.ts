import { describe, it, expect } from 'vitest';
import {
  SkillMetricsService,
  SkillTelemetrySnapshot,
  determineConfidence,
  scoreMastery,
} from './SkillMetricsService';
import { RecommendationService } from './RecommendationService';

function emptyTelemetry(): SkillTelemetrySnapshot {
  return {
    academy: { version: 1, tacticsAttempts: [], openingStudies: {} },
    endgames: {},
    strategy: {},
    checkmates: {},
    repertoires: [],
    reviewSchedules: [],
    sparringGames: [],
    importedGames: [],
    analyses: [],
  };
}

describe('SkillMetricsService & RecommendationService', () => {
  it('returns zero scores and insufficient confidence when user has no recorded data', () => {
    const empty = emptyTelemetry();
    const radar = SkillMetricsService.computeSnapshot(empty);

    expect(radar.domains).toHaveLength(7);
    expect(radar.overallMastery).toBe(0);
    expect(radar.strongestDomain).toBeNull();
    expect(radar.weakestEvidencedDomain).toBeNull();
    for (const d of radar.domains) {
      expect(d.masteryScore).toBe(0);
      expect(d.confidence).toBe('insufficient');
    }

    const recs = RecommendationService.generate(radar, empty);
    expect(recs.length).toBeGreaterThanOrEqual(2);
    expect(recs[0].evidenceSource).toContain('0 ');
  });

  it('prevents a single lucky solve from producing high confidence or near-100 mastery', () => {
    expect(determineConfidence(0)).toBe('insufficient');
    expect(determineConfidence(1)).toBe('low');
    expect(determineConfidence(3)).toBe('moderate');
    expect(determineConfidence(6)).toBe('high');

    const singleAttemptScore = scoreMastery(100, 100, 100, 1);
    const sixAttemptScore = scoreMastery(100, 100, 100, 6);
    expect(singleAttemptScore).toBeLessThan(65);
    expect(sixAttemptScore).toBe(100);
  });

  it('rewards independent clean tactical solves more strongly than hint-assisted ones and computes trend delta', () => {
    const t = emptyTelemetry();
    // Recent 3 clean solves vs older 3 hint-heavy solves
    t.academy.tacticsAttempts = [
      { puzzleId: 'p1', motif: 'Fork', difficulty: 'Advanced', solved: true, firstTryClean: true, hintsUsed: 0, attempts: 1, timestamp: '2026-12-04T01:00:00Z' },
      { puzzleId: 'p2', motif: 'Pin', difficulty: 'Advanced', solved: true, firstTryClean: true, hintsUsed: 0, attempts: 1, timestamp: '2026-12-03T01:00:00Z' },
      { puzzleId: 'p3', motif: 'Skewer', difficulty: 'Intermediate', solved: true, firstTryClean: true, hintsUsed: 0, attempts: 1, timestamp: '2026-12-02T01:00:00Z' },
      { puzzleId: 'p4', motif: 'Fork', difficulty: 'Beginner', solved: false, firstTryClean: false, hintsUsed: 3, attempts: 2, timestamp: '2026-12-01T01:00:00Z' },
      { puzzleId: 'p5', motif: 'Pin', difficulty: 'Beginner', solved: false, firstTryClean: false, hintsUsed: 2, attempts: 2, timestamp: '2026-11-30T01:00:00Z' },
      { puzzleId: 'p6', motif: 'Fork', difficulty: 'Beginner', solved: true, firstTryClean: false, hintsUsed: 2, attempts: 1, timestamp: '2026-11-29T01:00:00Z' },
    ];

    const radar = SkillMetricsService.computeSnapshot(t);
    const tactics = radar.domains.find((d) => d.domain === 'tactics')!;
    expect(tactics.confidence).toBe('high');
    expect(tactics.hintsUsed).toBe(7);
    expect(tactics.recentDelta).toBeGreaterThan(0);

    const independentOnly = scoreMastery(100, 100, 80, 6);
    const hintDependent = scoreMastery(100, 20, 80, 6);
    expect(independentOnly).toBeGreaterThan(hintDependent);
  });

  it('generates explainable data-backed recommendations from recurring mistakes and endgame struggles', () => {
    const t = emptyTelemetry();
    t.endgames = {
      'lesson-lucena': {
        lessonId: 'lesson-lucena',
        attempts: 3,
        correctMoves: 4,
        mistakes: 5,
        repeatedMistakes: 2,
        hintsUsed: 4,
        completions: 0,
        accuracyPercent: 44,
        masteryStatus: 'practicing',
        lastPracticedAt: '2026-12-04T00:00:00Z',
      },
    };
    t.analyses = [
      {
        gameId: 'g1',
        mode: 'standard',
        engineVersion: '19.0.1',
        thresholds: {
          excellentMaxCpLoss: 20,
          goodMaxCpLoss: 55,
          inaccuracyMaxCpLoss: 120,
          mistakeMaxCpLoss: 250,
          criticalCpLossThreshold: 110,
        },
        completedAt: '2026-12-04T00:00:00Z',
        plies: [],
        criticalMoments: [
          {
            id: 'cm1',
            gameId: 'g1',
            ply: 14,
            moveNumber: 7,
            sideToMove: 'w',
            fenBefore: '',
            playedSan: 'Nd5',
            bestMoveSan: 'Be3',
            bestMoveUci: 'c1e3',
            evalBefore: { scoreCp: 50, winProbability: 55 },
            evalAfter: { scoreCp: -250, winProbability: 22 },
            cpLossMover: 300,
            isMateSwing: false,
            pvSan: ['Be3'],
            pvUci: ['c1e3'],
            classification: 'blunder',
            conceptTags: ['Fork'],
            explanationStatus: 'auto-heuristic',
            summary: 'Walked into a knight fork.',
          },
        ],
        suggestedPuzzles: [],
        whiteSummary: { accuracyHeuristic: 62, best: 5, excellent: 2, good: 3, inaccuracy: 1, mistake: 1, blunder: 1 },
        blackSummary: { accuracyHeuristic: 84, best: 8, excellent: 2, good: 2, inaccuracy: 0, mistake: 0, blunder: 0 },
      },
    ];

    const radar = SkillMetricsService.computeSnapshot(t);
    const recs = RecommendationService.generate(radar, t);

    expect(recs.some((r) => r.title.includes('Fork'))).toBe(true);
    expect(recs.some((r) => r.title.toLowerCase().includes('lucena'))).toBe(true);
    expect(recs.every((r) => r.rationale.length > 10 && r.evidenceSource.length > 3)).toBe(true);
  });
});
