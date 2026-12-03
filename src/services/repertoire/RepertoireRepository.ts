import { RepertoireEntry, RepertoireStorageSchema, ReviewSchedule } from '../../types/repertoire';
import { RepertoireStorage } from './RepertoireStorage';

/**
 * Abstract repository contract so future cloud sync (e.g., Supabase or REST API)
 * can swap behind the repository layer without changing application services or UI.
 */
export interface IRepertoireRepository {
  loadAll(): RepertoireStorageSchema;
  saveAll(schema: RepertoireStorageSchema): void;
  getRepertoireById(id: string): RepertoireEntry | undefined;
  upsertRepertoire(entry: RepertoireEntry): void;
  deleteRepertoire(id: string): boolean;
  upsertSchedule(schedule: ReviewSchedule): void;
}

export class LocalRepertoireRepository implements IRepertoireRepository {
  private cache: RepertoireStorageSchema;

  constructor(initialData?: RepertoireStorageSchema) {
    this.cache = initialData ?? RepertoireStorage.load();
  }

  public reload(): RepertoireStorageSchema {
    this.cache = RepertoireStorage.load();
    return this.cache;
  }

  public loadAll(): RepertoireStorageSchema {
    return {
      version: 2,
      repertoires: [...this.cache.repertoires],
      reviewSchedules: [...this.cache.reviewSchedules],
    };
  }

  public saveAll(schema: RepertoireStorageSchema): void {
    this.cache = schema;
    RepertoireStorage.save(schema);
  }

  public getRepertoireById(id: string): RepertoireEntry | undefined {
    return this.cache.repertoires.find((r) => r.id === id);
  }

  public upsertRepertoire(entry: RepertoireEntry): void {
    const idx = this.cache.repertoires.findIndex((r) => r.id === entry.id);
    if (idx === -1) {
      this.cache.repertoires.push(entry);
    } else {
      this.cache.repertoires[idx] = entry;
    }
    this.saveAll(this.cache);
  }

  public deleteRepertoire(id: string): boolean {
    const before = this.cache.repertoires.length;
    const removedLineIds = new Set(
      (this.getRepertoireById(id)?.lines ?? []).map((l) => l.id)
    );
    this.cache.repertoires = this.cache.repertoires.filter((r) => r.id !== id);
    this.cache.reviewSchedules = this.cache.reviewSchedules.filter(
      (s) => !removedLineIds.has(s.lineId)
    );
    this.saveAll(this.cache);
    return this.cache.repertoires.length < before;
  }

  public upsertSchedule(schedule: ReviewSchedule): void {
    const idx = this.cache.reviewSchedules.findIndex((s) => s.lineId === schedule.lineId);
    if (idx === -1) {
      this.cache.reviewSchedules.push(schedule);
    } else {
      this.cache.reviewSchedules[idx] = schedule;
    }
    this.saveAll(this.cache);
  }
}
