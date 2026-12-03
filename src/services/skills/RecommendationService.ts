// RecommendationService — Phase 5 Module B
// Generates explainable, evidence-backed learning recommendations derived from actual errors,
// weak domains, overdue revisions, and unfinished drills—never random suggestions.

import { LearningRecommendation, PlayerSkillRadarSnapshot } from '../../types/skills';
import { MistakeConcept } from '../../types/analysis';
import { SkillTelemetrySnapshot } from './SkillMetricsService';

export class RecommendationService {
  public static generate(
    radar: PlayerSkillRadarSnapshot,
    telemetry: SkillTelemetrySnapshot
  ): LearningRecommendation[] {
    const recs: LearningRecommendation[] = [];

    // 1. Recurring critical mistakes in reviewed games
    const conceptCounts = new Map<MistakeConcept, number>();
    for (const analysis of telemetry.analyses) {
      for (const cm of analysis.criticalMoments) {
        for (const tag of cm.conceptTags) {
          conceptCounts.set(tag, (conceptCounts.get(tag) ?? 0) + 1);
        }
      }
    }

    const topConcept = [...conceptCounts.entries()].sort((a, b) => b[1] - a[1])[0];
    if (topConcept && topConcept[1] >= 1) {
      const [concept, count] = topConcept;
      const isEndgameConcept = concept === 'Endgame Technique' || concept === 'Poor King Activity';
      const isOpeningConcept = concept === 'Opening Development';
      const isMateConcept = concept === 'Missed Checkmate' || concept === 'Back-Rank Weakness';

      recs.push({
        id: `rec-concept-${concept}`,
        title: `Address "${concept}" Blunders`,
        domain: isEndgameConcept ? 'endgames' : isOpeningConcept ? 'openings' : isMateConcept ? 'checkmates' : 'tactics',
        priority: 'high',
        rationale: `Detected ${count} critical moment${count === 1 ? '' : 's'} tagged with ${concept} across your reviewed games.`,
        evidenceSource: `${telemetry.analyses.length} Game Analysis Lab report(s)`,
        actionLabel: isEndgameConcept
          ? 'Practise Endgame Citadel'
          : isMateConcept
          ? 'Drill Checkmate Vault'
          : isOpeningConcept
          ? 'Review Openings'
          : 'Train Tactical Arena',
        targetTab: isEndgameConcept
          ? 'endgames'
          : isMateConcept
          ? 'checkmates'
          : isOpeningConcept
          ? 'openings'
          : 'tactics',
      });
    }

    // 2. Unpractised mistake drills extracted from games
    const unpractisedDrills = telemetry.analyses
      .flatMap((a) => a.suggestedPuzzles)
      .filter((p) => p.status === 'draft' || p.status === 'saved');

    if (unpractisedDrills.length > 0) {
      recs.push({
        id: 'rec-game-drills',
        title: `Practise ${unpractisedDrills.length} Mistake-to-Lesson Drill${unpractisedDrills.length === 1 ? '' : 's'}`,
        domain: 'analysis',
        priority: 'high',
        rationale: `${unpractisedDrills.length} verified tactical/strategic turning point(s) extracted from your own games await practice.`,
        evidenceSource: 'GameRepository -> MistakeAnalyzer drafts',
        actionLabel: 'Open Game Lab',
        targetTab: 'analysis',
      });
    }

    // 3. Overdue repertoire revisions
    const openingMetric = radar.domains.find((d) => d.domain === 'openings');
    if (openingMetric && openingMetric.outstandingRevisions > 0) {
      recs.push({
        id: 'rec-due-repertoire',
        title: `Complete ${openingMetric.outstandingRevisions} Scheduled Opening Revision${openingMetric.outstandingRevisions === 1 ? '' : 's'}`,
        domain: 'openings',
        priority: 'high',
        rationale: `Spaced-repetition scheduler marks ${openingMetric.outstandingRevisions} repertoire line(s) as due for recall check.`,
        evidenceSource: 'SpacedRepetitionService due queue',
        actionLabel: 'Train Repertoire',
        targetTab: 'repertoire',
      });
    }

    // 4. Weakest endgame lesson with low accuracy or high mistakes
    const strugglingEndgame = Object.values(telemetry.endgames)
      .filter((e) => e.attempts > 0 && (e.accuracyPercent < 75 || e.masteryStatus === 'practicing'))
      .sort((a, b) => a.accuracyPercent - b.accuracyPercent)[0];

    if (strugglingEndgame) {
      recs.push({
        id: `rec-endgame-${strugglingEndgame.lessonId}`,
        title: `Consolidate ${strugglingEndgame.lessonId.replace('lesson-', '').replace(/-/g, ' ')} Endgame`,
        domain: 'endgames',
        priority: 'medium',
        rationale: `Recorded accuracy is ${strugglingEndgame.accuracyPercent}% with ${strugglingEndgame.mistakes} mistake(s) across ${strugglingEndgame.attempts} attempt(s).`,
        evidenceSource: 'EndgameProgressService accuracy ledger',
        actionLabel: 'Revisit Endgame Drill',
        targetTab: 'endgames',
      });
    }

    // 5. Weakest domain with sufficient evidence
    if (radar.weakestEvidencedDomain && recs.length < 3) {
      const weak = radar.weakestEvidencedDomain;
      recs.push({
        id: `rec-weak-${weak.domain}`,
        title: `Strengthen ${weak.label} Mastery (${weak.masteryScore}/100)`,
        domain: weak.domain,
        priority: 'medium',
        rationale: `${weak.label} currently shows the lowest mastery (${weak.evidenceSummary}) among your evidenced domains.`,
        evidenceSource: `SkillMetricsService (${weak.confidence} confidence)`,
        actionLabel: weak.suggestedAction.label,
        targetTab: weak.suggestedAction.targetTab,
      });
    }

    // 6. Clean onboarding baseline recommendations when new user has zero evidence
    if (recs.length === 0) {
      recs.push(
        {
          id: 'rec-start-tactics',
          title: 'Calibrate Tactical Pattern Radar',
          domain: 'tactics',
          priority: 'medium',
          rationale: 'No tactical attempts recorded yet. Completing 2–3 drills populates your Tactics & Checkmates confidence.',
          evidenceSource: 'AcademyProgressService (0 attempts)',
          actionLabel: 'Start Tactical Arena',
          targetTab: 'tactics',
        },
        {
          id: 'rec-start-analysis',
          title: 'Import Your First PGN Game',
          domain: 'analysis',
          priority: 'low',
          rationale: 'Reviewing a personal Chess.com or Lichess game unlocks automated critical-moment recommendations.',
          evidenceSource: 'GameRepository (0 games)',
          actionLabel: 'Open Game Analysis Lab',
          targetTab: 'analysis',
        }
      );
    }

    return recs.slice(0, 4);
  }
}
