import { RepertoireStorageSchema, STANDARD_STARTING_FEN } from '../../types/repertoire';
import { RepertoireSchema } from './RepertoireSchema';

export const REPERTOIRE_STORAGE_KEY = 'chess_atlas_repertoires_v2';
const LEGACY_V1_KEY = 'chess_atlas_repertoires_v1';

export class RepertoireStorage {
  public static emptySchema(): RepertoireStorageSchema {
    return {
      version: 2,
      repertoires: [],
      reviewSchedules: [],
    };
  }

  public static load(): RepertoireStorageSchema {
    if (typeof localStorage === 'undefined') {
      return RepertoireStorage.emptySchema();
    }

    try {
      const v2Raw = localStorage.getItem(REPERTOIRE_STORAGE_KEY);
      if (v2Raw) {
        const parsed = JSON.parse(v2Raw);
        const validated = RepertoireSchema.validateStoragePayload(parsed);
        if (validated.valid && validated.data) {
          return validated.data;
        }
      }

      // Migrate seamlessly from v1 schema if present
      const v1Raw = localStorage.getItem(LEGACY_V1_KEY);
      if (v1Raw) {
        const legacy = JSON.parse(v1Raw) as {
          version?: number;
          repertoires?: Array<Record<string, unknown>>;
          reviewSchedules?: Array<Record<string, unknown>>;
        };
        if (legacy && legacy.version === 1 && Array.isArray(legacy.repertoires)) {
          const migratedRepertoires = legacy.repertoires.map((r) => ({
            ...r,
            startingFen: r.startingFen || STANDARD_STARTING_FEN,
            tags: Array.isArray(r.tags) ? r.tags : [],
            lines: Array.isArray(r.lines)
              ? (r.lines as Array<Record<string, unknown>>).map((l) => ({
                  ...l,
                  startingFen: l.startingFen || STANDARD_STARTING_FEN,
                  branches: Array.isArray(l.branches) ? l.branches : [],
                  moveAnnotations: l.moveAnnotations || {},
                }))
              : [],
          }));

          const validated = RepertoireSchema.validateStoragePayload({
            version: 2,
            repertoires: migratedRepertoires,
            reviewSchedules: legacy.reviewSchedules ?? [],
          });
          if (validated.valid && validated.data) {
            RepertoireStorage.save(validated.data);
            return validated.data;
          }
        }
      }
    } catch {
      // Corrupt storage falls back safely without crashing UI
    }

    return RepertoireStorage.emptySchema();
  }

  public static save(schema: RepertoireStorageSchema): void {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(REPERTOIRE_STORAGE_KEY, JSON.stringify(schema));
    } catch {
      // Ignore storage quota exceptions cleanly
    }
  }

  public static clear(): void {
    if (typeof localStorage === 'undefined') return;
    localStorage.removeItem(REPERTOIRE_STORAGE_KEY);
    localStorage.removeItem(LEGACY_V1_KEY);
  }
}
