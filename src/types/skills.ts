// Player Skill Radar & Recommendation types — Phase 5 Module B

import { ActiveTab } from '../components/layout/Sidebar';

export type SkillDomainId =
  | 'openings'
  | 'tactics'
  | 'endgames'
  | 'strategy'
  | 'checkmates'
  | 'sparring'
  | 'analysis';

export type EvidenceConfidence = 'insufficient' | 'low' | 'moderate' | 'high';

export interface SkillWeightsConfig {
  /** Weight of raw accuracy [0..1] */
  accuracyWeight: number;
  /** Weight of solving independently without hints [0..1] */
  independenceWeight: number;
  /** Weight of difficulty / higher-tier exposure [0..1] */
  difficultyWeight: number;
  /** Sample count after which evidence stabilization factor reaches 1.0 */
  saturationAttempts: number;
  /** Minimum attempts before confidence leaves 'insufficient' / 'low' */
  minEvidenceForWeaknessRanking: number;
}

export const DEFAULT_SKILL_WEIGHTS: SkillWeightsConfig = {
  accuracyWeight: 0.62,
  independenceWeight: 0.25,
  difficultyWeight: 0.13,
  saturationAttempts: 6,
  minEvidenceForWeaknessRanking: 2,
};

export interface SkillDomainMetric {
  domain: SkillDomainId;
  label: string;
  targetTab: ActiveTab;
  /** Educational mastery index 0–100 (NOT FIDE/USCF Elo) */
  masteryScore: number;
  /** Unweighted raw accuracy % across recorded items */
  rawAccuracyPercent: number;
  attempts: number;
  completedCount: number;
  hintsUsed: number;
  /** Recent vs earlier delta in percentage points (0 if insufficient trend history) */
  recentDelta: number;
  confidence: EvidenceConfidence;
  evidenceSummary: string;
  outstandingRevisions: number;
  suggestedAction: {
    label: string;
    targetTab: ActiveTab;
  };
}

export interface PlayerSkillRadarSnapshot {
  domains: SkillDomainMetric[];
  strongestDomain: SkillDomainMetric | null;
  weakestEvidencedDomain: SkillDomainMetric | null;
  overallMastery: number;
  totalRecordedAttempts: number;
  generatedAt: string;
  disclaimer: string;
}

export interface LearningRecommendation {
  id: string;
  title: string;
  domain: SkillDomainId;
  priority: 'high' | 'medium' | 'low';
  /** Clear data-backed explanation showing exact telemetry trigger */
  rationale: string;
  evidenceSource: string;
  actionLabel: string;
  targetTab: ActiveTab;
}
