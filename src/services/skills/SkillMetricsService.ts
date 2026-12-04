// SkillMetricsService — Phase 5 Module B
// Aggregates real user telemetry across all 7 chess domains into an explainable 0-100 educational mastery index.
// Deliberately avoids fabricating mastery or awarding high confidence from single lucky attempts.

import {
  DEFAULT_SKILL_WEIGHTS,
  EvidenceConfidence,
  PlayerSkillRadarSnapshot,
  SkillDomainMetric,
  SkillWeightsConfig,
} from '../../types/skills';
import { EndgameProgressEntry } from '../../types/endgame';
import { GameAnalysisRecord, ImportedGame } from '../../types/analysis';
import { RepertoireEntry, ReviewSchedule } from '../../types/repertoire';
import { GameResult } from '../../types/sparring';
import { LearningReview } from '../../types/review';
import { learningReviewService } from '../review/LearningReviewService';
import { AcademyProgressStore, academyProgressService } from '../AcademyProgressService';
import { endgameProgressService } from '../EndgameProgressService';
import { strategyProgressService, StrategyProgressEntry } from '../StrategyProgressService';
import { checkmateProgressService, CheckmateProgressEntry } from '../CheckmateProgressService';
import { sparringService } from '../SparringService';
import { gameRepository } from '../analysis/GameRepository';
import { RepertoireService } from '../RepertoireService';
import { LocalRepertoireRepository } from '../repertoire/RepertoireRepository';
import { SpacedRepetitionService } from '../repertoire/SpacedRepetitionService';

export interface SkillTelemetrySnapshot {
  academy: AcademyProgressStore;
  endgames: Record<string, EndgameProgressEntry>;
  strategy: Record<string, StrategyProgressEntry>;
  checkmates: Record<string, CheckmateProgressEntry>;
  repertoires: RepertoireEntry[];
  reviewSchedules: ReviewSchedule[];
  sparringGames: GameResult[];
  importedGames: ImportedGame[];
  analyses: GameAnalysisRecord[];
  learningReviews?: LearningReview[];
}

export function determineConfidence(attempts: number): EvidenceConfidence {
  if (attempts <= 0) return 'insufficient';
  if (attempts <= 2) return 'low';
  if (attempts <= 5) return 'moderate';
  return 'high';
}

/**
 * Computes conservative educational mastery score [0..100]:
 * - Combines weighted rawAccuracy, independent (no-hint) bonus, and difficulty factor.
 * - Multiplies by sample stabilization curve so 1 lucky solve cannot yield 95-100% mastery.
 */
export function scoreMastery(
  rawAccuracyPercent: number,
  independencePercent: number,
  difficultyFactorPercent: number,
  attempts: number,
  weights: SkillWeightsConfig = DEFAULT_SKILL_WEIGHTS
): number {
  if (attempts <= 0) return 0;

  const weightedCore =
    rawAccuracyPercent * weights.accuracyWeight +
    independencePercent * weights.independenceWeight +
    difficultyFactorPercent * weights.difficultyWeight;

  // Ramp confidence factor gradually: 1 attempt -> 0.48, 2 -> 0.65, 3 -> 0.77, >=6 -> 1.0
  const volumeRatio = Math.min(1, attempts / Math.max(1, weights.saturationAttempts));
  const stabilization = 0.32 + 0.68 * Math.sqrt(volumeRatio);

  return Math.max(0, Math.min(100, Math.round(weightedCore * stabilization)));
}

export class SkillMetricsService {
  public static collectLiveTelemetry(): SkillTelemetrySnapshot {
    const repRepo = new LocalRepertoireRepository().loadAll();
    const games = gameRepository.getAllGames();
    const analyses = games
      .map((g) => gameRepository.getAnalysis(g.id))
      .filter((a): a is GameAnalysisRecord => Boolean(a));

    return {
      academy: academyProgressService.getStore(),
      endgames: endgameProgressService.getAll(),
      strategy: strategyProgressService.getAll(),
      checkmates: checkmateProgressService.getAll(),
      repertoires: repRepo.repertoires,
      reviewSchedules: repRepo.reviewSchedules,
      sparringGames: sparringService.getState().recentGames,
      importedGames: games,
      analyses,
      learningReviews: learningReviewService.getAllReviews(),
    };
  }

  public static computeSnapshot(
    telemetry: SkillTelemetrySnapshot,
    weights: SkillWeightsConfig = DEFAULT_SKILL_WEIGHTS
  ): PlayerSkillRadarSnapshot {
    const openings = SkillMetricsService.computeOpeningsMetric(telemetry, weights);
    const tactics = SkillMetricsService.computeTacticsMetric(telemetry, weights);
    const endgames = SkillMetricsService.computeEndgamesMetric(telemetry, weights);
    const strategy = SkillMetricsService.computeStrategyMetric(telemetry, weights);
    const checkmates = SkillMetricsService.computeCheckmatesMetric(telemetry, weights);
    const sparring = SkillMetricsService.computeSparringMetric(telemetry, weights);
    const analysis = SkillMetricsService.computeAnalysisMetric(telemetry, weights);

    const domains = [openings, tactics, endgames, strategy, checkmates, sparring, analysis].map(
      (metric) => SkillMetricsService.enrichWithReviews(metric, telemetry, weights)
    );
    const evidenced = domains.filter(
      (d) => d.attempts >= weights.minEvidenceForWeaknessRanking
    );

    const strongestDomain =
      evidenced.length > 0
        ? [...evidenced].sort((a, b) => b.masteryScore - a.masteryScore)[0]
        : null;

    const weakestEvidencedDomain =
      evidenced.length > 1
        ? [...evidenced].sort((a, b) => a.masteryScore - b.masteryScore)[0]
        : null;

    const totalRecordedAttempts = domains.reduce((sum, d) => sum + d.attempts, 0);
    const domainsWithAnyData = domains.filter((d) => d.attempts > 0);
    const overallMastery =
      domainsWithAnyData.length > 0
        ? Math.round(
            domainsWithAnyData.reduce((s, d) => s + d.masteryScore, 0) /
              domainsWithAnyData.length
          )
        : 0;

    return {
      domains,
      strongestDomain,
      weakestEvidencedDomain,
      overallMastery,
      totalRecordedAttempts,
      generatedAt: new Date().toISOString(),
      disclaimer:
        'Educational mastery index (0–100) derived strictly from recorded academy exercises, recall reviews, and game reviews—not an official chess rating.',
    };
  }

  private static computeOpeningsMetric(
    t: SkillTelemetrySnapshot,
    w: SkillWeightsConfig
  ): SkillDomainMetric {
    const studies = Object.values(t.academy.openingStudies);
    const completedStudies = studies.filter((s) => s.completed).length;
    const totalLines = t.repertoires.reduce((sum, r) => sum + r.lines.length, 0);
    let dueCount = 0;
    for (const r of t.repertoires) {
      dueCount += SpacedRepetitionService.getDueLines(r.lines, t.reviewSchedules).length;
    }

    const totalReviews = t.reviewSchedules.reduce((sum, s) => sum + s.reviewCount, 0);
    const avgRecall =
      t.reviewSchedules.length > 0
        ? Math.round(
            (t.reviewSchedules.reduce((sum, s) => sum + s.successRate, 0) /
              t.reviewSchedules.length) *
              100
          )
        : studies.length > 0
        ? Math.round((completedStudies / Math.max(1, studies.length)) * 100)
        : 0;

    const attempts = totalReviews + studies.length;
    const masteryScore = scoreMastery(
      avgRecall,
      avgRecall,
      Math.min(100, 50 + totalLines * 8),
      attempts,
      w
    );

    return {
      domain: 'openings',
      label: 'Openings',
      targetTab: 'repertoire',
      masteryScore,
      rawAccuracyPercent: avgRecall,
      attempts,
      completedCount: completedStudies + totalLines,
      hintsUsed: 0,
      recentDelta: 0,
      confidence: determineConfidence(attempts),
      evidenceSummary:
        attempts === 0
          ? 'No opening studies or repertoire recall reviews recorded yet.'
          : `${totalLines} lines · ${totalReviews} recall reviews (${avgRecall}% accuracy)`,
      outstandingRevisions: dueCount,
      suggestedAction: {
        label: dueCount > 0 ? `Review ${dueCount} Due Line${dueCount === 1 ? '' : 's'}` : 'Explore Openings',
        targetTab: dueCount > 0 ? 'repertoire' : 'openings',
      },
    };
  }

  private static computeTacticsMetric(
    t: SkillTelemetrySnapshot,
    w: SkillWeightsConfig
  ): SkillDomainMetric {
    const records = t.academy.tacticsAttempts;
    const attempts = records.length;
    const solved = records.filter((r) => r.solved).length;
    const cleanFirstTry = records.filter((r) => r.firstTryClean).length;
    const hintsUsed = records.reduce((s, r) => s + r.hintsUsed, 0);
    const rawAcc = attempts > 0 ? Math.round((solved / attempts) * 100) : 0;
    const independence = attempts > 0 ? Math.round((cleanFirstTry / attempts) * 100) : 0;

    const diffScore =
      attempts > 0
        ? Math.round(
            records.reduce(
              (s, r) => s + (r.difficulty === 'Advanced' ? 95 : r.difficulty === 'Intermediate' ? 75 : 55),
              0
            ) / attempts
          )
        : 0;

    let recentDelta = 0;
    if (records.length >= 4) {
      const mid = Math.floor(records.length / 2);
      const recent = records.slice(0, mid);
      const older = records.slice(mid);
      const recentRate = (recent.filter((r) => r.solved).length / recent.length) * 100;
      const olderRate = (older.filter((r) => r.solved).length / older.length) * 100;
      recentDelta = Math.round(recentRate - olderRate);
    }

    return {
      domain: 'tactics',
      label: 'Tactics',
      targetTab: 'tactics',
      masteryScore: scoreMastery(rawAcc, independence, diffScore, attempts, w),
      rawAccuracyPercent: rawAcc,
      attempts,
      completedCount: solved,
      hintsUsed,
      recentDelta,
      confidence: determineConfidence(attempts),
      evidenceSummary:
        attempts === 0
          ? 'No tactical puzzle attempts recorded yet.'
          : `${solved}/${attempts} puzzles · ${independence}% unassisted accuracy`,
      outstandingRevisions: records.filter((r) => !r.solved).length,
      suggestedAction: { label: 'Solve Tactical Drills', targetTab: 'tactics' },
    };
  }

  private static computeEndgamesMetric(
    t: SkillTelemetrySnapshot,
    w: SkillWeightsConfig
  ): SkillDomainMetric {
    const entries = Object.values(t.endgames).filter((e) => e.attempts > 0);
    const attempts = entries.reduce((s, e) => s + e.attempts, 0);
    const completions = entries.filter((e) => e.masteryStatus === 'mastered').length;
    const hintsUsed = entries.reduce((s, e) => s + e.hintsUsed, 0);
    const totalCorrect = entries.reduce((s, e) => s + e.correctMoves, 0);
    const totalMoves = entries.reduce((s, e) => s + e.correctMoves + e.mistakes, 0);
    const rawAcc = totalMoves > 0 ? Math.round((totalCorrect / totalMoves) * 100) : 0;
    const independence =
      totalMoves > 0
        ? Math.max(0, Math.round(100 - (hintsUsed / Math.max(1, totalMoves)) * 45))
        : 0;

    return {
      domain: 'endgames',
      label: 'Endgames',
      targetTab: 'endgames',
      masteryScore: scoreMastery(rawAcc, independence, 70, attempts, w),
      rawAccuracyPercent: rawAcc,
      attempts,
      completedCount: completions,
      hintsUsed,
      recentDelta: 0,
      confidence: determineConfidence(attempts),
      evidenceSummary:
        attempts === 0
          ? 'No interactive endgame lessons attempted yet.'
          : `${completions} mastered · ${rawAcc}% move accuracy (${attempts} tries)`,
      outstandingRevisions: entries.filter((e) => e.masteryStatus === 'practicing').length,
      suggestedAction: { label: 'Practise Endgames', targetTab: 'endgames' },
    };
  }

  private static computeStrategyMetric(
    t: SkillTelemetrySnapshot,
    w: SkillWeightsConfig
  ): SkillDomainMetric {
    const entries = Object.values(t.strategy);
    const attempts = entries.reduce((s, e) => s + e.attempts, 0);
    const completed = entries.filter((e) => e.completed).length;
    const rawAcc = attempts > 0 ? Math.round((completed / Math.max(1, attempts)) * 100) : 0;

    return {
      domain: 'strategy',
      label: 'Strategy',
      targetTab: 'strategy',
      masteryScore: scoreMastery(Math.min(100, rawAcc), Math.min(100, rawAcc), 75, attempts, w),
      rawAccuracyPercent: Math.min(100, rawAcc),
      attempts,
      completedCount: completed,
      hintsUsed: 0,
      recentDelta: 0,
      confidence: determineConfidence(attempts),
      evidenceSummary:
        attempts === 0
          ? 'No strategic planning exercises attempted yet.'
          : `${completed}/8 concepts completed across ${attempts} attempts`,
      outstandingRevisions: Math.max(0, 8 - completed),
      suggestedAction: { label: 'Enter Strategy Chamber', targetTab: 'strategy' },
    };
  }

  private static computeCheckmatesMetric(
    t: SkillTelemetrySnapshot,
    w: SkillWeightsConfig
  ): SkillDomainMetric {
    const entries = Object.values(t.checkmates);
    const attempts = entries.reduce((s, e) => s + e.attempts, 0);
    const solved = entries.filter((e) => e.solved).length;
    const recognized = entries.filter((e) => e.patternRecognized).length;
    const rawAcc = entries.length > 0 ? Math.round((solved / Math.max(1, attempts)) * 100) : 0;
    const recognitionPct =
      solved > 0 ? Math.round((recognized / solved) * 100) : rawAcc;

    return {
      domain: 'checkmates',
      label: 'Checkmates',
      targetTab: 'checkmates',
      masteryScore: scoreMastery(
        Math.min(100, rawAcc),
        recognitionPct,
        70,
        attempts,
        w
      ),
      rawAccuracyPercent: Math.min(100, rawAcc),
      attempts,
      completedCount: solved,
      hintsUsed: 0,
      recentDelta: 0,
      confidence: determineConfidence(attempts),
      evidenceSummary:
        attempts === 0
          ? 'No Checkmate Vault patterns completed yet.'
          : `${solved}/10 patterns solved · ${recognized} motif-recognized`,
      outstandingRevisions: Math.max(0, 10 - solved),
      suggestedAction: { label: 'Train Checkmate Vault', targetTab: 'checkmates' },
    };
  }

  private static computeSparringMetric(
    t: SkillTelemetrySnapshot,
    w: SkillWeightsConfig
  ): SkillDomainMetric {
    const games = t.sparringGames;
    const attempts = games.length;
    // Do NOT equate win rate blindly with skill—combine results, tier difficulty, and hints used
    const wins = games.filter((g) => g.winner === 'player').length;
    const draws = games.filter((g) => g.winner === 'draw').length;
    const rawScorePct =
      attempts > 0 ? Math.round(((wins + draws * 0.5) / attempts) * 100) : 0;

    const avgTier =
      attempts > 0
        ? Math.round(
            games.reduce((s, g) => {
              const tierMap: Record<string, number> = {
                novice: 30,
                beginner: 45,
                intermediate: 60,
                advanced: 78,
                expert: 90,
                master: 98,
              };
              return s + (tierMap[g.difficulty] ?? 50);
            }, 0) / attempts
          )
        : 0;

    // Incorporate game-review accuracy from imported sparring games if available
    const sparringAnalyses = t.analyses.filter((a) => {
      const g = t.importedGames.find((gm) => gm.id === a.gameId);
      return g?.sourceFormat === 'sparring';
    });
    const avgReviewAcc =
      sparringAnalyses.length > 0
        ? Math.round(
            sparringAnalyses.reduce((s, a) => s + a.whiteSummary.accuracyHeuristic, 0) /
              sparringAnalyses.length
          )
        : rawScorePct;

    const blendedAccuracy =
      sparringAnalyses.length > 0
        ? Math.round(rawScorePct * 0.45 + avgReviewAcc * 0.55)
        : rawScorePct;

    return {
      domain: 'sparring',
      label: 'Sparring',
      targetTab: 'sparring',
      masteryScore: scoreMastery(blendedAccuracy, 75, avgTier, attempts, w),
      rawAccuracyPercent: rawScorePct,
      attempts,
      completedCount: attempts,
      hintsUsed: 0,
      recentDelta: 0,
      confidence: determineConfidence(attempts),
      evidenceSummary:
        attempts === 0
          ? 'No AI Sparring matches completed yet.'
          : `${wins}W-${draws}D-${attempts - wins - draws}L across ${attempts} games`,
      outstandingRevisions: 0,
      suggestedAction: { label: 'Play AI Sparring', targetTab: 'sparring' },
    };
  }

  private static computeAnalysisMetric(
    t: SkillTelemetrySnapshot,
    w: SkillWeightsConfig
  ): SkillDomainMetric {
    const gamesCount = t.importedGames.length;
    const analysesCount = t.analyses.length;
    const puzzles = t.analyses.flatMap((a) => a.suggestedPuzzles);
    const practised = puzzles.filter((p) => p.status === 'practised').length;
    const activePuzzles = puzzles.filter((p) => p.status !== 'dismissed');

    const avgAcc =
      analysesCount > 0
        ? Math.round(
            t.analyses.reduce(
              (s, a) =>
                s +
                Math.round(
                  (a.whiteSummary.accuracyHeuristic + a.blackSummary.accuracyHeuristic) / 2
                ),
              0
            ) / analysesCount
          )
        : 0;

    const practiseRate =
      activePuzzles.length > 0
        ? Math.round((practised / activePuzzles.length) * 100)
        : analysesCount > 0
        ? 60
        : 0;

    const attempts = analysesCount + practised;
    return {
      domain: 'analysis',
      label: 'Game Analysis',
      targetTab: 'analysis',
      masteryScore: scoreMastery(avgAcc, practiseRate, 72, attempts, w),
      rawAccuracyPercent: avgAcc,
      attempts,
      completedCount: analysesCount,
      hintsUsed: 0,
      recentDelta: 0,
      confidence: determineConfidence(attempts),
      evidenceSummary:
        gamesCount === 0
          ? 'No personal PGN games imported or reviewed yet.'
          : `${analysesCount}/${gamesCount} reviewed · ${practised}/${activePuzzles.length} mistake drills trained`,
      outstandingRevisions: puzzles.filter((p) => p.status === 'draft' || p.status === 'saved').length,
      suggestedAction: { label: 'Review Games in Lab', targetTab: 'analysis' },
    };
  }

  private static enrichWithReviews(
    metric: SkillDomainMetric,
    t: SkillTelemetrySnapshot,
    w: SkillWeightsConfig
  ): SkillDomainMetric {
    const reviews = (t.learningReviews ?? []).filter((r) => r.domain === metric.domain);
    if (reviews.length === 0) return metric;

    const nowMs = Date.now();
    const dueReviews = reviews.filter((r) => new Date(r.nextReviewAt).getTime() <= nowMs).length;
    const reviewedItems = reviews.filter((r) => r.attempts > 0);
    if (reviewedItems.length === 0) {
      return {
        ...metric,
        outstandingRevisions: Math.max(metric.outstandingRevisions, dueReviews),
      };
    }

    const revAttempts = reviewedItems.reduce((s, r) => s + r.attempts, 0);
    const indep = reviewedItems.reduce((s, r) => s + r.independentSolves, 0);
    const hinted = reviewedItems.reduce((s, r) => s + r.hintedSolves, 0);
    const revAcc = Math.round(((indep + hinted * 0.7) / Math.max(1, revAttempts)) * 100);
    const revIndepPct = Math.round((indep / Math.max(1, revAttempts)) * 100);

    const totalAttempts = metric.attempts + revAttempts;
    const blendedAcc =
      metric.attempts > 0
        ? Math.round((metric.rawAccuracyPercent * metric.attempts + revAcc * revAttempts) / totalAttempts)
        : revAcc;

    const masteryScore = scoreMastery(blendedAcc, revIndepPct, 74, totalAttempts, w);

    return {
      ...metric,
      attempts: totalAttempts,
      rawAccuracyPercent: blendedAcc,
      masteryScore,
      confidence: determineConfidence(totalAttempts),
      outstandingRevisions: Math.max(metric.outstandingRevisions, dueReviews),
      evidenceSummary:
        metric.attempts > 0
          ? `${metric.evidenceSummary} · ${revAttempts} SR recall${revAttempts === 1 ? '' : 's'}`
          : `${reviewedItems.length} spaced-repetition items reviewed (${revAcc}% recall)`,
    };
  }
}
