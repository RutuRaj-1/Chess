// StudyStreakService — Phase 6 Module B
// DST-safe local-calendar study streak tracker.
// Only genuine qualifying learning actions count toward streaks; passive app opens do NOT.

import { StudyStreakState } from '../../types/missions';

export const STUDY_STREAK_STORAGE_KEY = 'chess_atlas_study_streak_v1';

/**
 * Formats a Date into YYYY-MM-DD using the user's local timezone (or explicit timeZone).
 */
export function toLocalDateKey(date: Date = new Date(), timeZone?: string): string {
  try {
    const fmt = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    return fmt.format(date);
  } catch {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
}

/**
 * Computes exact whole calendar days between two YYYY-MM-DD strings via UTC midnight,
 * making streak gaps immune to Daylight Saving Time 23-hour/25-hour transitions.
 */
export function calendarDayDiff(fromDateKey: string, toDateKey: string): number {
  const [y1, m1, d1] = fromDateKey.split('-').map(Number);
  const [y2, m2, d2] = toDateKey.split('-').map(Number);
  if (!y1 || !m1 || !d1 || !y2 || !m2 || !d2) return 0;
  const ms1 = Date.UTC(y1, m1 - 1, d1);
  const ms2 = Date.UTC(y2, m2 - 1, d2);
  return Math.round((ms2 - ms1) / 86_400_000);
}

const DEFAULT_STREAK_STATE: StudyStreakState = {
  version: 1,
  currentStreak: 0,
  longestStreak: 0,
  lastStudyDateKey: null,
  activeDateKeys: [],
};

function loadStreak(): StudyStreakState {
  if (typeof localStorage === 'undefined') return { ...DEFAULT_STREAK_STATE };
  try {
    const raw = localStorage.getItem(STUDY_STREAK_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STREAK_STATE };
    const parsed = JSON.parse(raw) as Partial<StudyStreakState>;
    if (parsed.version === 1) {
      return {
        version: 1,
        currentStreak: parsed.currentStreak ?? 0,
        longestStreak: parsed.longestStreak ?? 0,
        lastStudyDateKey: parsed.lastStudyDateKey ?? null,
        activeDateKeys: Array.isArray(parsed.activeDateKeys) ? parsed.activeDateKeys : [],
      };
    }
  } catch {
    // ignore corrupt storage
  }
  return { ...DEFAULT_STREAK_STATE };
}

function saveStreak(state: StudyStreakState): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(STUDY_STREAK_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

class StudyStreakService {
  private state: StudyStreakState = loadStreak();
  private listeners: Set<(s: StudyStreakState) => void> = new Set();

  public reloadFromStorage(): void {
    this.state = loadStreak();
    this.notify();
  }

  public getState(now: Date = new Date(), timeZone?: string): StudyStreakState & {
    studiedToday: boolean;
    effectiveStreak: number;
  } {
    const todayKey = toLocalDateKey(now, timeZone);
    const lastKey = this.state.lastStudyDateKey;
    const studiedToday = lastKey === todayKey;
    let effectiveStreak = this.state.currentStreak;
    if (lastKey) {
      const gap = calendarDayDiff(lastKey, todayKey);
      if (gap > 1) {
        effectiveStreak = 0;
      }
    }
    return {
      ...this.state,
      activeDateKeys: [...this.state.activeDateKeys],
      studiedToday,
      effectiveStreak,
    };
  }

  /**
   * Call ONLY when the player completes a genuine learning action (review, lesson, analysis, sparring).
   */
  public recordQualifyingActivity(now: Date = new Date(), timeZone?: string): StudyStreakState {
    const todayKey = toLocalDateKey(now, timeZone);
    const prevKey = this.state.lastStudyDateKey;

    if (prevKey === todayKey) {
      // Idempotent on the same calendar day
      return { ...this.state, activeDateKeys: [...this.state.activeDateKeys] };
    }

    let nextStreak = 1;
    if (prevKey) {
      const diff = calendarDayDiff(prevKey, todayKey);
      if (diff === 1) {
        nextStreak = this.state.currentStreak + 1;
      } else if (diff < 0) {
        // Clock went backwards relative to last recorded study date; do not overwrite forward state
        return { ...this.state, activeDateKeys: [...this.state.activeDateKeys] };
      } else {
        nextStreak = 1;
      }
    }

    const updatedDates = [...new Set([...this.state.activeDateKeys, todayKey])].slice(-60);
    this.state = {
      version: 1,
      currentStreak: nextStreak,
      longestStreak: Math.max(this.state.longestStreak, nextStreak),
      lastStudyDateKey: todayKey,
      activeDateKeys: updatedDates,
    };

    saveStreak(this.state);
    this.notify();
    return { ...this.state, activeDateKeys: [...this.state.activeDateKeys] };
  }

  public clearAll(): void {
    this.state = { ...DEFAULT_STREAK_STATE };
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(STUDY_STREAK_STORAGE_KEY);
    }
    this.notify();
  }

  public subscribe(listener: (s: StudyStreakState) => void): () => void {
    this.listeners.add(listener);
    listener({ ...this.state, activeDateKeys: [...this.state.activeDateKeys] });
    return () => this.listeners.delete(listener);
  }

  private notify(): void {
    const snap = { ...this.state, activeDateKeys: [...this.state.activeDateKeys] };
    this.listeners.forEach((fn) => fn(snap));
  }
}

export const studyStreakService = new StudyStreakService();
