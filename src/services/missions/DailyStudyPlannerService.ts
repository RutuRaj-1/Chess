// DailyStudyPlannerService — Phase 6 Module B
// Generates adaptive daily study missions from real telemetry, manages Quick/Standard/Deep
// study workload modes, and awards idempotent XP & progression levels.

import {
  DailyMission,
  PlayerRankInfo,
  StudyActivityEvent,
  StudyWorkloadMode,
  XpLedgerState,
} from '../../types/missions';
import { learningReviewService } from '../review/LearningReviewService';
import { SkillMetricsService } from '../skills/SkillMetricsService';
import { studyStreakService, toLocalDateKey } from './StudyStreakService';

export const MISSIONS_STORAGE_KEY = 'chess_atlas_missions_v1';

interface StoredMissionData {
  version: 1;
  workloadMode: StudyWorkloadMode;
  dateKey: string;
  missions: DailyMission[];
  xpLedger: XpLedgerState;
}

const RANKS: { minXp: number; title: string }[] = [
  { minXp: 0, title: 'Initiate' },
  { minXp: 150, title: 'Apprentice' },
  { minXp: 400, title: 'Squire' },
  { minXp: 800, title: 'Acolyte' },
  { minXp: 1400, title: 'Tactician' },
  { minXp: 2200, title: 'Strategist' },
  { minXp: 3200, title: 'Candidate' },
  { minXp: 4500, title: 'Atlas Scholar' },
  { minXp: 6200, title: 'Grand Scholar' },
];

export function computePlayerRank(totalXp: number): PlayerRankInfo {
  const safeXp = Math.max(0, Math.floor(totalXp));
  let idx = 0;
  for (let i = 0; i < RANKS.length; i++) {
    if (safeXp >= RANKS[i].minXp) idx = i;
  }
  const level = idx + 1;
  const levelStartXp = RANKS[idx].minXp;
  const nextLevelXp =
    idx + 1 < RANKS.length ? RANKS[idx + 1].minXp : levelStartXp + 2000;
  const span = Math.max(1, nextLevelXp - levelStartXp);
  const progressPercent = Math.min(
    100,
    Math.round(((safeXp - levelStartXp) / span) * 100)
  );

  return {
    level,
    title: RANKS[idx].title,
    totalXp: safeXp,
    levelStartXp,
    nextLevelXp,
    progressPercent,
  };
}

function defaultLedger(): XpLedgerState {
  return {
    version: 1,
    totalXp: 0,
    claimedMissionKeys: [],
    activityXpKeys: [],
    updatedAt: new Date().toISOString(),
  };
}

function loadStore(now: Date = new Date()): StoredMissionData {
  const todayKey = toLocalDateKey(now);
  if (typeof localStorage === 'undefined') {
    return {
      version: 1,
      workloadMode: 'standard',
      dateKey: todayKey,
      missions: [],
      xpLedger: defaultLedger(),
    };
  }
  try {
    const raw = localStorage.getItem(MISSIONS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredMissionData>;
      if (parsed.version === 1) {
        return {
          version: 1,
          workloadMode: parsed.workloadMode ?? 'standard',
          dateKey: parsed.dateKey ?? todayKey,
          missions: Array.isArray(parsed.missions) ? parsed.missions : [],
          xpLedger: parsed.xpLedger ?? defaultLedger(),
        };
      }
    }
  } catch {
    // ignore corrupt JSON
  }
  return {
    version: 1,
    workloadMode: 'standard',
    dateKey: todayKey,
    missions: [],
    xpLedger: defaultLedger(),
  };
}

function saveStore(data: StoredMissionData): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(MISSIONS_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore quota errors
  }
}

export interface DailyPlannerSnapshot {
  dateKey: string;
  workloadMode: StudyWorkloadMode;
  missions: DailyMission[];
  xpLedger: XpLedgerState;
  rank: PlayerRankInfo;
  completedCount: number;
}

class DailyStudyPlannerService {
  private store: StoredMissionData = loadStore();
  private listeners: Set<(snap: DailyPlannerSnapshot) => void> = new Set();

  public reloadFromStorage(now: Date = new Date()): void {
    this.store = loadStore(now);
    this.ensureTodayMissions(now);
    this.notify();
  }

  public getSnapshot(now: Date = new Date()): DailyPlannerSnapshot {
    this.ensureTodayMissions(now);
    return {
      dateKey: this.store.dateKey,
      workloadMode: this.store.workloadMode,
      missions: this.store.missions.map((m) => ({ ...m })),
      xpLedger: { ...this.store.xpLedger },
      rank: computePlayerRank(this.store.xpLedger.totalXp),
      completedCount: this.store.missions.filter((m) => m.completed).length,
    };
  }

  public setWorkloadMode(mode: StudyWorkloadMode, now: Date = new Date()): DailyPlannerSnapshot {
    if (this.store.workloadMode !== mode) {
      this.store.workloadMode = mode;
      this.store.missions = this.buildAdaptiveMissions(this.store.dateKey, mode, now, this.store.missions);
      saveStore(this.store);
      this.notify();
    }
    return this.getSnapshot(now);
  }

  /**
   * Generates deterministic adaptive daily missions from live learning telemetry.
   */
  public ensureTodayMissions(now: Date = new Date()): void {
    const todayKey = toLocalDateKey(now);
    if (this.store.dateKey !== todayKey || this.store.missions.length === 0) {
      this.store.dateKey = todayKey;
      this.store.missions = this.buildAdaptiveMissions(todayKey, this.store.workloadMode, now, []);
      saveStore(this.store);
    }
  }

  private buildAdaptiveMissions(
    dateKey: string,
    mode: StudyWorkloadMode,
    now: Date,
    existing: DailyMission[]
  ): DailyMission[] {
    const byId = new Map(existing.map((m) => [m.id, m]));
    const reviewSummary = learningReviewService.getSummary(now);
    const telemetry = SkillMetricsService.collectLiveTelemetry();
    const radar = SkillMetricsService.computeSnapshot(telemetry);

    const reviewTarget: number = mode === 'quick' ? 2 : mode === 'standard' ? 4 : 7;
    const drillTarget: number = mode === 'quick' ? 1 : mode === 'standard' ? 2 : 3;

    const candidates: DailyMission[] = [];

    // Priority 1: Overdue / due spaced-repetition recall queue
    const dueLabel =
      reviewSummary.overdueCount > 0
        ? `Clear ${Math.min(reviewTarget, reviewSummary.overdueCount)} Overdue Review${reviewSummary.overdueCount === 1 ? '' : 's'}`
        : `Complete ${reviewTarget} Spaced-Repetition Recall${reviewTarget === 1 ? '' : 's'}`;
    candidates.push({
      id: 'mission-spaced-review',
      dateKey,
      category: 'spaced-review',
      title: dueLabel,
      description: `Recall ${reviewTarget} due position${reviewTarget === 1 ? '' : 's'} in the Review Centre without peeking first.`,
      rationale:
        reviewSummary.overdueCount > 0
          ? `${reviewSummary.overdueCount} overdue and ${reviewSummary.dueCount} total due items in Review Centre.`
          : `${reviewSummary.dueCount} scheduled item(s) waiting in unified spaced-repetition queue.`,
      targetTab: 'review',
      requiredCount: reviewTarget,
      progressCount: 0,
      xpReward: mode === 'quick' ? 45 : mode === 'standard' ? 75 : 110,
      completed: false,
      claimed: false,
    });

    // Priority 2: Game mistake drills if any exist, otherwise weakest evidenced domain
    const pendingGameDrills = telemetry.analyses
      .flatMap((a) => a.suggestedPuzzles)
      .filter((p) => p.status === 'draft' || p.status === 'saved');

    if (pendingGameDrills.length > 0) {
      candidates.push({
        id: 'mission-mistake-drill',
        dateKey,
        category: 'mistake-drill',
        title: `Train ${Math.min(drillTarget, pendingGameDrills.length)} Mistake Drill${pendingGameDrills.length === 1 ? '' : 's'}`,
        description: 'Convert your own reviewed critical moments into corrected calculation patterns.',
        rationale: `${pendingGameDrills.length} unpractised mistake drill(s) found in Game Analysis Lab.`,
        targetTab: 'analysis',
        domain: 'analysis',
        requiredCount: Math.min(drillTarget, pendingGameDrills.length),
        progressCount: 0,
        xpReward: 70,
        completed: false,
        claimed: false,
      });
    } else if (radar.weakestEvidencedDomain) {
      const weak = radar.weakestEvidencedDomain;
      candidates.push({
        id: 'mission-weakness-domain',
        dateKey,
        category: 'weakness-domain',
        title: `Sharpen ${weak.label} (${weak.masteryScore}/100)`,
        description: `Complete ${drillTarget} focused drill${drillTarget === 1 ? '' : 's'} in ${weak.label} to lift accuracy & confidence.`,
        rationale: `${weak.label} is currently your lowest evidenced domain (${weak.rawAccuracyPercent}% raw accuracy).`,
        targetTab: weak.targetTab,
        domain: weak.domain,
        requiredCount: drillTarget,
        progressCount: 0,
        xpReward: 65,
        completed: false,
        claimed: false,
      });
    } else {
      candidates.push({
        id: 'mission-tactical-warmup',
        dateKey,
        category: 'weakness-domain',
        title: `Solve ${drillTarget} Tactical Pattern${drillTarget === 1 ? '' : 's'}`,
        description: 'Build tactical pattern recognition in the Tactical Arena or Checkmate Vault.',
        rationale: 'Insufficient domain evidence yet — building baseline tactical telemetry.',
        targetTab: 'tactics',
        domain: 'tactics',
        requiredCount: drillTarget,
        progressCount: 0,
        xpReward: 55,
        completed: false,
        claimed: false,
      });
    }

    // Priority 3: Standard/Deep add Strategic/Endgame study & Analysis/Sparring
    if (mode === 'standard' || mode === 'deep') {
      candidates.push({
        id: 'mission-concept-study',
        dateKey,
        category: 'new-lesson',
        title: 'Master an Endgame or Strategic Concept',
        description: 'Complete at least 1 interactive Endgame Citadel or Strategy Chamber lesson cleanly.',
        rationale: 'Balanced growth pairs tactical calculation with positional & endgame technique.',
        targetTab: 'endgames',
        domain: 'endgames',
        requiredCount: 1,
        progressCount: 0,
        xpReward: 60,
        completed: false,
        claimed: false,
      });
    }

    if (mode === 'deep') {
      candidates.push({
        id: 'mission-sparring-analysis',
        dateKey,
        category: 'analysis-or-sparring',
        title: 'Test Ideas in AI Sparring or Analysis Lab',
        description: 'Play one rated academy sparring game or analyse a full PGN with Stockfish.',
        rationale: 'Deep Study includes practical application under game conditions.',
        targetTab: 'sparring',
        domain: 'sparring',
        requiredCount: 1,
        progressCount: 0,
        xpReward: 85,
        completed: false,
        claimed: false,
      });
    }

    return candidates.map((m) => {
      const prev = byId.get(m.id);
      if (prev && prev.dateKey === dateKey) {
        const progressCount = Math.min(m.requiredCount, prev.progressCount);
        const completed = progressCount >= m.requiredCount;
        return {
          ...m,
          progressCount,
          completed,
          claimed: prev.claimed,
          claimedAt: prev.claimedAt,
        };
      }
      const missionKey = `${dateKey}:${m.id}`;
      const alreadyClaimed = this.store.xpLedger.claimedMissionKeys.includes(missionKey);
      return {
        ...m,
        claimed: alreadyClaimed,
        completed: alreadyClaimed,
        progressCount: alreadyClaimed ? m.requiredCount : 0,
      };
    });
  }

  /**
   * Records a genuine study event, updates qualifying missions & streak,
   * and grants idempotent XP once per unique activity/mission key.
   */
  public recordStudyEvent(event: StudyActivityEvent, now: Date = new Date()): {
    xpEarned: number;
    snapshot: DailyPlannerSnapshot;
  } {
    this.ensureTodayMissions(now);
    const dateKey = this.store.dateKey;
    let xpEarned = 0;

    // 1. Update study streak (strictly qualifying activity)
    studyStreakService.recordQualifyingActivity(now);

    // 2. Grant idempotent activity XP (once per unique activityId per day)
    let activityId = '';
    let baseXp = 0;
    if (event.type === 'review-completed') {
      activityId = `review:${event.itemId}:${event.outcome}`;
      baseXp =
        event.outcome === 'independent'
          ? 20
          : event.outcome === 'hinted'
          ? 10
          : event.outcome === 'partial'
          ? 8
          : 5;
    } else if (event.type === 'lesson-completed') {
      activityId = `lesson:${event.domain}:${event.lessonId}`;
      baseXp = event.independent ? 30 : 18;
    } else if (event.type === 'analysis-completed') {
      activityId = `analysis:${event.gameId}`;
      baseXp = 35;
    } else if (event.type === 'sparring-completed') {
      activityId = `sparring:${event.gameId}`;
      baseXp = 40;
    } else if (event.type === 'repertoire-drilled') {
      activityId = `rep:${event.lineId}`;
      baseXp = 22;
    }

    const fullActivityKey = `${dateKey}:${activityId}`;
    const isNewActivityToday = !this.store.xpLedger.activityXpKeys.includes(fullActivityKey);
    if (isNewActivityToday && baseXp > 0) {
      this.store.xpLedger.activityXpKeys = [
        ...this.store.xpLedger.activityXpKeys.slice(-200),
        fullActivityKey,
      ];
      this.store.xpLedger.totalXp += baseXp;
      xpEarned += baseXp;
    }

    // 3. Advance matching daily missions idempotently (only on novel events today)
    if (isNewActivityToday) {
      this.store.missions = this.store.missions.map((mission) => {
        if (mission.completed) return mission;
        const matches =
          (mission.category === 'spaced-review' &&
            (event.type === 'review-completed' || event.type === 'repertoire-drilled')) ||
          (mission.category === 'mistake-drill' && event.type === 'analysis-completed') ||
          (mission.category === 'weakness-domain' &&
            ((event.type === 'lesson-completed' && (!mission.domain || event.domain === mission.domain)) ||
              (event.type === 'review-completed' && event.domain === mission.domain))) ||
          (mission.category === 'new-lesson' &&
            event.type === 'lesson-completed' &&
            (event.domain === 'endgames' || event.domain === 'strategy' || event.domain === 'checkmates')) ||
          (mission.category === 'analysis-or-sparring' &&
            (event.type === 'sparring-completed' || event.type === 'analysis-completed'));

        if (!matches) return mission;

        const nextProgress = Math.min(mission.requiredCount, mission.progressCount + 1);
        const nowCompleted = nextProgress >= mission.requiredCount;
        const missionKey = `${dateKey}:${mission.id}`;
        let claimed = mission.claimed;
        let claimedAt = mission.claimedAt;

        if (nowCompleted && !claimed && !this.store.xpLedger.claimedMissionKeys.includes(missionKey)) {
          claimed = true;
          claimedAt = now.toISOString();
          this.store.xpLedger.claimedMissionKeys = [
            ...this.store.xpLedger.claimedMissionKeys.slice(-200),
            missionKey,
          ];
          this.store.xpLedger.totalXp += mission.xpReward;
          xpEarned += mission.xpReward;
        }

        return {
          ...mission,
          progressCount: nextProgress,
          completed: nowCompleted,
          claimed,
          claimedAt,
        };
      });
    }

    this.store.xpLedger.updatedAt = now.toISOString();
    saveStore(this.store);
    this.notify();

    return {
      xpEarned,
      snapshot: this.getSnapshot(now),
    };
  }

  public clearAll(): void {
    const todayKey = toLocalDateKey(new Date());
    this.store = {
      version: 1,
      workloadMode: 'standard',
      dateKey: todayKey,
      missions: [],
      xpLedger: defaultLedger(),
    };
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(MISSIONS_STORAGE_KEY);
    }
    this.ensureTodayMissions();
    this.notify();
  }

  public subscribe(listener: (snap: DailyPlannerSnapshot) => void): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => this.listeners.delete(listener);
  }

  private notify(): void {
    const snap = this.getSnapshot();
    this.listeners.forEach((fn) => fn(snap));
  }
}

export const dailyStudyPlannerService = new DailyStudyPlannerService();
