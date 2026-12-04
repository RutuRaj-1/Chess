// LearningReviewService — Phase 6 Module A
// Unified SM-2-inspired spaced-repetition scheduler across Openings, Tactics, Endgames,
// Strategy, Checkmates, and Personal Repertoire.

import { Chess } from 'chess.js';
import {
  DEFAULT_REVIEW_SCHEDULER_CONFIG,
  LearningReview,
  ReviewCenterSummary,
  ReviewContentType,
  ReviewOutcome,
  ReviewQueueStatus,
  ReviewSchedulerConfig,
} from '../../types/review';
import { SkillDomainId } from '../../types/skills';
import { VERIFIED_TACTICAL_PUZZLES } from '../../content/tactics';
import { ENDGAME_LESSONS } from '../../content/endgameLessons';
import { STRATEGY_LESSONS } from '../../content/strategyLessons';
import { CHECKMATE_VAULT_PATTERNS } from '../../content/checkmateVault';
import { VERIFIED_OPENINGS } from '../../content/openings';
import { repertoireService } from '../RepertoireService';

export const LEARNING_REVIEWS_STORAGE_KEY = 'chess_atlas_learning_reviews_v1';

interface StoredLearningReviews {
  version: 1;
  items: Record<string, LearningReview>;
  updatedAt: string;
}

const DOMAIN_BY_TYPE: Record<ReviewContentType, SkillDomainId> = {
  opening: 'openings',
  tactic: 'tactics',
  endgame: 'endgames',
  strategy: 'strategy',
  checkmate: 'checkmates',
  repertoire: 'openings',
};

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function addDays(base: Date, days: number): Date {
  const next = new Date(base.getTime());
  next.setDate(next.getDate() + days);
  return next;
}

export function makeReviewId(contentType: ReviewContentType, contentId: string): string {
  return `${contentType}:${contentId}`;
}

/**
 * Pure deterministic scheduler transition for a single LearningReview item.
 * Note: Implements an educational SM-2-inspired spacing heuristic — not a clinical memory claim.
 */
export function computeNextLearningReview(
  item: LearningReview,
  outcome: ReviewOutcome,
  now: Date = new Date(),
  config: ReviewSchedulerConfig = DEFAULT_REVIEW_SCHEDULER_CONFIG
): LearningReview {
  const nowIso = now.toISOString();

  if (outcome === 'abandoned') {
    return {
      ...item,
      abandonedCount: item.abandonedCount + 1,
      lastOutcome: outcome,
      nextReviewAt: nowIso, // keeps item immediately due without incrementing attempts/mastery
      updatedAt: nowIso,
    };
  }

  let easeFactor = item.easeFactor;
  let repetitions = item.repetitions;
  let lapses = item.lapses;
  let intervalDays = item.intervalDays;
  let independentSolves = item.independentSolves;
  let hintedSolves = item.hintedSolves;
  let partialAttempts = item.partialAttempts;
  let status: ReviewQueueStatus = item.status;

  if (outcome === 'correct-independent') {
    independentSolves += 1;
    // q = 5 equivalent
    easeFactor = clamp(easeFactor + 0.1, config.minEase, config.maxEase);
    repetitions += 1;
    if (repetitions === 1) {
      intervalDays = config.initialLearningDays;
      status = 'learning';
    } else if (repetitions === 2) {
      intervalDays = config.graduatingDays;
      status = 'review';
    } else {
      intervalDays = Math.max(config.graduatingDays, Math.round(intervalDays * easeFactor));
      status =
        repetitions >= config.masteryStreakThreshold &&
        intervalDays >= config.masteryMinIntervalDays
          ? 'mastered'
          : 'review';
    }
  } else if (outcome === 'correct-hinted') {
    hintedSolves += 1;
    // q = 3 equivalent
    easeFactor = clamp(easeFactor - 0.14, config.minEase, config.maxEase);
    repetitions += 1;
    const rawInterval =
      repetitions === 1
        ? config.initialLearningDays
        : repetitions === 2
        ? config.graduatingDays
        : Math.round(intervalDays * easeFactor);
    intervalDays = Math.max(1, Math.round(rawInterval * config.hintIntervalMultiplier));
    // Assisted solves remain in learning/review until solved independently
    status = repetitions >= 2 && intervalDays >= 3 ? 'review' : 'learning';
  } else if (outcome === 'partial') {
    partialAttempts += 1;
    // q = 2.5 equivalent: preserve streak from resetting to 0 but shorten next interval
    easeFactor = clamp(easeFactor - 0.18, config.minEase, config.maxEase);
    const rawInterval = Math.max(1, intervalDays);
    intervalDays = Math.max(1, Math.round(rawInterval * config.partialIntervalMultiplier));
    status = 'learning';
  } else {
    // incorrect
    lapses += 1;
    repetitions = 0;
    easeFactor = clamp(easeFactor - 0.25, config.minEase, config.maxEase);
    intervalDays = config.lapseIntervalDays;
    status = 'learning';
  }

  const nextDate = addDays(now, intervalDays);

  return {
    ...item,
    easeFactor: Number(easeFactor.toFixed(2)),
    intervalDays,
    repetitions,
    lapses,
    attempts: item.attempts + 1,
    independentSolves,
    hintedSolves,
    partialAttempts,
    status,
    lastOutcome: outcome,
    lastReviewedAt: nowIso,
    nextReviewAt: nextDate.toISOString(),
    updatedAt: nowIso,
  };
}

function loadStore(): StoredLearningReviews {
  if (typeof localStorage === 'undefined') {
    return { version: 1, items: {}, updatedAt: new Date().toISOString() };
  }
  try {
    const raw = localStorage.getItem(LEARNING_REVIEWS_STORAGE_KEY);
    if (!raw) return { version: 1, items: {}, updatedAt: new Date().toISOString() };
    const parsed = JSON.parse(raw) as Partial<StoredLearningReviews>;
    if (parsed.version === 1 && parsed.items && typeof parsed.items === 'object') {
      return {
        version: 1,
        items: parsed.items,
        updatedAt: parsed.updatedAt ?? new Date().toISOString(),
      };
    }
  } catch {
    // fall through to clean empty store on corrupt JSON
  }
  return { version: 1, items: {}, updatedAt: new Date().toISOString() };
}

function saveStore(store: StoredLearningReviews): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(LEARNING_REVIEWS_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore quota limits safely
  }
}

export interface ReviewItemDescriptor {
  contentId: string;
  contentType: ReviewContentType;
  title: string;
  subtitle: string;
  fen: string;
  orientation: 'white' | 'black';
  expectedSan: string;
  acceptableSanList?: string[];
  hintText: string;
  explanation?: string;
}

class LearningReviewService {
  private store: StoredLearningReviews = loadStore();
  private listeners: Set<(items: LearningReview[]) => void> = new Set();
  private seeded = false;

  public reloadFromStorage(): void {
    this.store = loadStore();
    this.seeded = false;
    this.notify();
  }

  public getAllReviews(): LearningReview[] {
    this.ensureCatalogSeeded();
    return Object.values(this.store.items).sort(
      (a, b) => new Date(a.nextReviewAt).getTime() - new Date(b.nextReviewAt).getTime()
    );
  }

  public getReviewById(id: string): LearningReview | undefined {
    this.ensureCatalogSeeded();
    return this.store.items[id];
  }

  public isDue(item: LearningReview, now: Date = new Date()): boolean {
    return new Date(item.nextReviewAt).getTime() <= now.getTime();
  }

  public isOverdue(item: LearningReview, now: Date = new Date()): boolean {
    const dueMs = new Date(item.nextReviewAt).getTime();
    // Overdue = scheduled in the past by at least 24 hours after prior review or missed schedule
    return item.attempts > 0 && now.getTime() - dueMs >= 24 * 60 * 60 * 1000;
  }

  public getDueQueue(
    filterType: 'all' | ReviewContentType = 'all',
    filterStatus: 'all' | 'due' | 'overdue' | ReviewQueueStatus = 'due',
    now: Date = new Date()
  ): LearningReview[] {
    const all = this.getAllReviews();
    return all
      .filter((item) => filterType === 'all' || item.contentType === filterType)
      .filter((item) => {
        if (filterStatus === 'all') return true;
        if (filterStatus === 'due') return this.isDue(item, now);
        if (filterStatus === 'overdue') return this.isOverdue(item, now);
        return item.status === filterStatus;
      })
      .sort((a, b) => {
        // Prioritize overdue lapses -> learning due -> new/due sorted by oldest schedule
        const score = (x: LearningReview) => {
          let s = new Date(x.nextReviewAt).getTime();
          if (x.status === 'learning' && x.lapses > 0) s -= 7 * 24 * 3600 * 1000;
          return s;
        };
        return score(a) - score(b);
      });
  }

  public getSummary(now: Date = new Date()): ReviewCenterSummary {
    const all = this.getAllReviews();
    const dueByType: Record<ReviewContentType, number> = {
      opening: 0,
      tactic: 0,
      endgame: 0,
      strategy: 0,
      checkmate: 0,
      repertoire: 0,
    };

    let dueCount = 0;
    let overdueCount = 0;
    let newCount = 0;
    let learningCount = 0;
    let reviewCount = 0;
    let masteredCount = 0;

    for (const item of all) {
      if (this.isDue(item, now)) {
        dueCount += 1;
        dueByType[item.contentType] += 1;
      }
      if (this.isOverdue(item, now)) overdueCount += 1;
      if (item.status === 'new') newCount += 1;
      else if (item.status === 'learning') learningCount += 1;
      else if (item.status === 'review') reviewCount += 1;
      else if (item.status === 'mastered') masteredCount += 1;
    }

    return {
      totalItems: all.length,
      dueCount,
      overdueCount,
      newCount,
      learningCount,
      reviewCount,
      masteredCount,
      dueByType,
    };
  }

  public upsertItem(desc: ReviewItemDescriptor, now: Date = new Date()): LearningReview {
    const id = makeReviewId(desc.contentType, desc.contentId);
    const existing = this.store.items[id];
    if (existing) {
      return existing;
    }
    const iso = now.toISOString();
    const created: LearningReview = {
      id,
      contentId: desc.contentId,
      contentType: desc.contentType,
      domain: DOMAIN_BY_TYPE[desc.contentType],
      title: desc.title,
      subtitle: desc.subtitle,
      fen: desc.fen,
      orientation: desc.orientation,
      expectedSan: desc.expectedSan,
      acceptableSanList:
        desc.acceptableSanList && desc.acceptableSanList.length > 0
          ? desc.acceptableSanList
          : [desc.expectedSan],
      hintText: desc.hintText,
      explanation: desc.explanation,
      easeFactor: DEFAULT_REVIEW_SCHEDULER_CONFIG.defaultEase,
      intervalDays: DEFAULT_REVIEW_SCHEDULER_CONFIG.initialLearningDays,
      repetitions: 0,
      lapses: 0,
      attempts: 0,
      independentSolves: 0,
      hintedSolves: 0,
      partialAttempts: 0,
      abandonedCount: 0,
      status: 'new',
      nextReviewAt: iso,
      createdAt: iso,
      updatedAt: iso,
    };
    this.store.items[id] = created;
    this.persist();
    return created;
  }

  public recordOutcome(
    contentType: ReviewContentType,
    contentId: string,
    outcome: ReviewOutcome,
    fallbackDescriptor?: Omit<ReviewItemDescriptor, 'contentType' | 'contentId'>,
    now: Date = new Date(),
    config: ReviewSchedulerConfig = DEFAULT_REVIEW_SCHEDULER_CONFIG
  ): LearningReview | null {
    this.ensureCatalogSeeded(now);
    const id = makeReviewId(contentType, contentId);
    let existing = this.store.items[id];

    if (!existing && fallbackDescriptor) {
      existing = this.upsertItem(
        {
          contentType,
          contentId,
          ...fallbackDescriptor,
        },
        now
      );
    }

    if (!existing) return null;

    const updated = computeNextLearningReview(existing, outcome, now, config);
    this.store.items[id] = updated;
    this.persist();
    return updated;
  }

  public syncExternalItems(incoming: LearningReview[]): number {
    let changed = 0;
    for (const item of incoming) {
      const local = this.store.items[item.id];
      if (!local || new Date(item.updatedAt).getTime() > new Date(local.updatedAt).getTime()) {
        this.store.items[item.id] = item;
        changed += 1;
      }
    }
    if (changed > 0) this.persist();
    return changed;
  }

  public clearAll(): void {
    this.store = { version: 1, items: {}, updatedAt: new Date().toISOString() };
    this.seeded = false;
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(LEARNING_REVIEWS_STORAGE_KEY);
    }
    this.notify();
  }

  public subscribe(listener: (items: LearningReview[]) => void): () => void {
    this.listeners.add(listener);
    listener(this.getAllReviews());
    return () => this.listeners.delete(listener);
  }

  private persist(): void {
    this.store.updatedAt = new Date().toISOString();
    saveStore(this.store);
    this.notify();
  }

  private notify(): void {
    const list = Object.values(this.store.items).sort(
      (a, b) => new Date(a.nextReviewAt).getTime() - new Date(b.nextReviewAt).getTime()
    );
    this.listeners.forEach((fn) => fn(list));
  }

  /**
   * Seeds review entries for verified content across all 6 learning categories so the
   * Review Centre is populated cleanly without duplicating existing schedules.
   */
  public ensureCatalogSeeded(now: Date = new Date()): void {
    if (this.seeded) return;
    this.seeded = true;
    let added = false;
    const iso = now.toISOString();

    const addIfMissing = (desc: ReviewItemDescriptor) => {
      const id = makeReviewId(desc.contentType, desc.contentId);
      if (this.store.items[id]) return;
      this.store.items[id] = {
        id,
        contentId: desc.contentId,
        contentType: desc.contentType,
        domain: DOMAIN_BY_TYPE[desc.contentType],
        title: desc.title,
        subtitle: desc.subtitle,
        fen: desc.fen,
        orientation: desc.orientation,
        expectedSan: desc.expectedSan,
        acceptableSanList:
          desc.acceptableSanList && desc.acceptableSanList.length > 0
            ? desc.acceptableSanList
            : [desc.expectedSan],
        hintText: desc.hintText,
        explanation: desc.explanation,
        easeFactor: DEFAULT_REVIEW_SCHEDULER_CONFIG.defaultEase,
        intervalDays: DEFAULT_REVIEW_SCHEDULER_CONFIG.initialLearningDays,
        repetitions: 0,
        lapses: 0,
        attempts: 0,
        independentSolves: 0,
        hintedSolves: 0,
        partialAttempts: 0,
        abandonedCount: 0,
        status: 'new',
        nextReviewAt: iso,
        createdAt: iso,
        updatedAt: iso,
      };
      added = true;
    };

    // 1. Tactics
    for (const p of VERIFIED_TACTICAL_PUZZLES) {
      if (p.solution.length === 0) continue;
      addIfMissing({
        contentId: p.id,
        contentType: 'tactic',
        title: p.title,
        subtitle: `${p.motif} • ${p.difficulty}`,
        fen: p.fen,
        orientation: p.turn === 'w' ? 'white' : 'black',
        expectedSan: p.solution[0].playerMove,
        acceptableSanList: [p.solution[0].playerMove],
        hintText: p.hint1 || p.hint2,
        explanation: p.explanation,
      });
    }

    // 2. Endgames
    for (const e of ENDGAME_LESSONS) {
      const rootNode = e.nodes[e.rootNodeId];
      if (!rootNode || rootNode.acceptableMoves.length === 0) continue;
      addIfMissing({
        contentId: e.id,
        contentType: 'endgame',
        title: e.title,
        subtitle: `${e.category} • ${e.difficulty}`,
        fen: e.initialFen,
        orientation: e.playerColor,
        expectedSan: rootNode.acceptableMoves[0].san,
        acceptableSanList: rootNode.acceptableMoves.map((m) => m.san),
        hintText: rootNode.hints.level1StrategicObjective,
        explanation: e.objectiveDescription,
      });
    }

    // 3. Strategy
    for (const s of STRATEGY_LESSONS) {
      addIfMissing({
        contentId: s.id,
        contentType: 'strategy',
        title: s.name,
        subtitle: `${s.category} • ${s.difficulty}`,
        fen: s.startingFen,
        orientation: s.playerColor === 'w' ? 'white' : 'black',
        expectedSan: s.exercise.acceptableMoves[0],
        acceptableSanList: s.exercise.acceptableMoves,
        hintText: s.exercise.hint,
        explanation: s.exercise.successFeedback,
      });
    }

    // 4. Checkmates
    for (const c of CHECKMATE_VAULT_PATTERNS) {
      if (c.steps.length === 0) continue;
      addIfMissing({
        contentId: c.id,
        contentType: 'checkmate',
        title: c.patternName,
        subtitle: `${c.category} • ${c.difficulty}`,
        fen: c.startingFen,
        orientation: c.sideToSolve === 'w' ? 'white' : 'black',
        expectedSan: c.steps[0].acceptableMoves[0],
        acceptableSanList: c.steps[0].acceptableMoves,
        hintText: c.hints[0] ?? c.explanation,
        explanation: c.explanation,
      });
    }

    // 5. Openings (key variation defining move before leaf)
    for (const op of VERIFIED_OPENINGS) {
      const v = op.variations[0];
      if (!v || v.moves.length === 0) continue;
      try {
        const chess = new Chess();
        for (let i = 0; i < v.moves.length - 1; i++) {
          chess.move(v.moves[i]);
        }
        const keyMove = v.moves[v.moves.length - 1];
        const turnColor = chess.turn();
        addIfMissing({
          contentId: op.id,
          contentType: 'opening',
          title: `${op.name}: ${v.name}`,
          subtitle: `${v.eco} • ${op.family}`,
          fen: chess.fen(),
          orientation: turnColor === 'w' ? 'white' : 'black',
          expectedSan: keyMove,
          acceptableSanList: [keyMove],
          hintText: v.tacticalIdeas?.[0] ?? v.description,
          explanation: v.description,
        });
      } catch {
        // skip if invalid line
      }
    }

    // 6. Personal Repertoire lines
    try {
      const repertoires = repertoireService.getAll();
      for (const rep of repertoires) {
        const orientation: 'white' | 'black' = rep.color === 'w' ? 'white' : 'black';
        for (const line of rep.lines) {
          if (!line.moves || line.moves.length === 0) continue;
          // Choose the defining move on the player's side (latest player ply)
          let targetIdx = line.moves.length - 1;
          for (let i = line.moves.length - 1; i >= 0; i--) {
            const isWhitePly = i % 2 === 0;
            if ((rep.color === 'w' && isWhitePly) || (rep.color === 'b' && !isWhitePly)) {
              targetIdx = i;
              break;
            }
          }
          const expectedSan = line.moves[targetIdx];
          if (!expectedSan) continue;
          try {
            const chess = new Chess(line.startingFen || undefined);
            for (let i = 0; i < targetIdx; i++) {
              chess.move(line.moves[i]);
            }
            addIfMissing({
              contentId: line.id,
              contentType: 'repertoire',
              title: `${rep.title} — ${line.name}`,
              subtitle: `Personal Repertoire (${orientation})`,
              fen: chess.fen(),
              orientation,
              expectedSan,
              acceptableSanList: [expectedSan],
              hintText:
                line.moveAnnotations?.[targetIdx] ||
                line.comment ||
                `Recall your prepared ${orientation} continuation.`,
            });
          } catch {
            // ignore malformed repertoire line
          }
        }
      }
    } catch {
      // ignore if storage unavailable
    }

    if (added) {
      saveStore(this.store);
    }
  }
}

export const learningReviewService = new LearningReviewService();
