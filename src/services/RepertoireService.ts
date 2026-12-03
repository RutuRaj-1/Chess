// RepertoireService — Phase 3 Module D
// Facade coordinating RepertoireRepository, RepertoireImportExport, RepertoireSchema, and SpacedRepetitionService.

import { Chess } from 'chess.js';
import {
  RepertoireBranch,
  RepertoireColor,
  RepertoireDifficulty,
  RepertoireEntry,
  RepertoireLine,
  ReviewSchedule,
  STANDARD_STARTING_FEN,
} from '../types/repertoire';
import { OpeningEntry, OpeningVariation } from '../types/chess';
import { IRepertoireRepository, LocalRepertoireRepository } from './repertoire/RepertoireRepository';
import { RepertoireSchema } from './repertoire/RepertoireSchema';
import { RepertoireImportExport } from './repertoire/RepertoireImportExport';
import { SpacedRepetitionService } from './repertoire/SpacedRepetitionService';

function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export type RepertoireListener = (repertoires: RepertoireEntry[]) => void;

export class RepertoireService {
  private repo: IRepertoireRepository;
  private listeners: Set<RepertoireListener> = new Set();

  constructor(repository?: IRepertoireRepository) {
    this.repo = repository ?? new LocalRepertoireRepository();
  }

  public subscribe(listener: RepertoireListener): () => void {
    this.listeners.add(listener);
    listener(this.getAll());
    return () => this.listeners.delete(listener);
  }

  private notify(): void {
    const all = this.getAll();
    this.listeners.forEach((fn) => fn(all));
  }

  // ── Queries & Search ──

  public getAll(colorFilter?: RepertoireColor): RepertoireEntry[] {
    const all = this.repo.loadAll().repertoires;
    return colorFilter ? all.filter((r) => r.color === colorFilter) : all;
  }

  public getById(id: string): RepertoireEntry | undefined {
    return this.repo.getRepertoireById(id);
  }

  public searchLines(query: string, colorFilter?: RepertoireColor): Array<{ repertoire: RepertoireEntry; line: RepertoireLine }> {
    const q = query.trim().toLowerCase();
    const reps = this.getAll(colorFilter);
    const results: Array<{ repertoire: RepertoireEntry; line: RepertoireLine }> = [];
    for (const rep of reps) {
      for (const line of rep.lines) {
        if (
          !q ||
          line.name.toLowerCase().includes(q) ||
          rep.title.toLowerCase().includes(q) ||
          line.moves.join(' ').toLowerCase().includes(q) ||
          (line.personalNotes && line.personalNotes.toLowerCase().includes(q)) ||
          line.tags.some((t) => t.toLowerCase().includes(q))
        ) {
          results.push({ repertoire: rep, line });
        }
      }
    }
    return results;
  }

  // ── CRUD ──

  public create(
    title: string,
    color: RepertoireColor,
    options?: {
      description?: string;
      openingFamily?: string;
      startingFen?: string;
      difficulty?: RepertoireDifficulty;
      tags?: string[];
    }
  ): RepertoireEntry {
    const startingFen =
      options?.startingFen && RepertoireSchema.isValidFen(options.startingFen)
        ? options.startingFen.trim()
        : STANDARD_STARTING_FEN;
    const now = new Date().toISOString();
    const entry: RepertoireEntry = {
      id: generateId('rep'),
      title: title.trim() || 'Untitled Repertoire',
      color,
      openingFamily: options?.openingFamily,
      startingFen,
      description: options?.description,
      difficulty: options?.difficulty ?? 'Intermediate',
      tags: options?.tags ?? [],
      lines: [],
      createdAt: now,
      updatedAt: now,
    };
    this.repo.upsertRepertoire(entry);
    this.notify();
    return entry;
  }

  public rename(id: string, newTitle: string): boolean {
    if (!newTitle.trim()) return false;
    return this.update(id, { title: newTitle.trim() });
  }

  public update(
    id: string,
    patch: Partial<Pick<RepertoireEntry, 'title' | 'description' | 'color' | 'openingFamily' | 'difficulty' | 'tags'>>
  ): boolean {
    const existing = this.repo.getRepertoireById(id);
    if (!existing) return false;
    this.repo.upsertRepertoire({
      ...existing,
      ...patch,
      updatedAt: new Date().toISOString(),
    });
    this.notify();
    return true;
  }

  public delete(id: string): boolean {
    const deleted = this.repo.deleteRepertoire(id);
    if (deleted) this.notify();
    return deleted;
  }

  // ── Lines & Branches ──

  public addLine(
    repertoireId: string,
    name: string,
    moves: string[],
    options?: {
      comment?: string;
      personalNotes?: string;
      tags?: string[];
      startingFen?: string;
      openingFamily?: string;
      difficulty?: RepertoireDifficulty;
      isPreferred?: boolean;
      moveAnnotations?: Record<number, string>;
      sourceOpeningId?: string;
    }
  ): RepertoireLine | null {
    const rep = this.repo.getRepertoireById(repertoireId);
    if (!rep) return null;

    const startingFen =
      options?.startingFen && RepertoireSchema.isValidFen(options.startingFen)
        ? options.startingFen
        : rep.startingFen || STANDARD_STARTING_FEN;

    const seq = RepertoireSchema.validateMoveSequence(moves, startingFen);
    if (!seq.valid) return null;

    const line: RepertoireLine = {
      id: generateId('line'),
      name: name.trim() || 'Custom Line',
      openingFamily: options?.openingFamily ?? rep.openingFamily,
      startingFen,
      moves: seq.normalizedMoves,
      branches: [],
      moveAnnotations: options?.moveAnnotations ?? {},
      personalNotes: options?.personalNotes,
      comment: options?.comment,
      finalFen: seq.finalFen,
      tags: options?.tags ?? [],
      difficulty: options?.difficulty ?? rep.difficulty,
      isPreferred: options?.isPreferred ?? false,
      sourceOpeningId: options?.sourceOpeningId,
    };

    this.repo.upsertRepertoire({
      ...rep,
      lines: [...rep.lines, line],
      updatedAt: new Date().toISOString(),
    });
    this.notify();
    return line;
  }

  public addOpeningVariation(
    repertoireId: string,
    opening: OpeningEntry,
    variation?: OpeningVariation | null
  ): RepertoireLine | null {
    const moves = variation ? variation.moves : opening.mainline;
    const name = variation ? `${opening.name}: ${variation.name}` : `${opening.name} (Mainline)`;
    const moveAnnotations: Record<number, string> = {};
    if (variation?.annotations) {
      for (const [idx, ann] of Object.entries(variation.annotations)) {
        moveAnnotations[Number(idx)] = ann.explanation;
      }
    }
    return this.addLine(repertoireId, name, moves, {
      startingFen: STANDARD_STARTING_FEN,
      openingFamily: opening.family,
      personalNotes: variation?.description ?? opening.explanation,
      tags: [...opening.tags, variation ? variation.eco : opening.eco],
      difficulty: variation?.difficulty ?? opening.difficulty,
      moveAnnotations,
      sourceOpeningId: opening.id,
    });
  }

  public updateLine(
    repertoireId: string,
    lineId: string,
    patch: {
      name?: string;
      moves?: string[];
      personalNotes?: string;
      isPreferred?: boolean;
      tags?: string[];
      moveAnnotations?: Record<number, string>;
    }
  ): boolean {
    const rep = this.repo.getRepertoireById(repertoireId);
    if (!rep) return false;
    const idx = rep.lines.findIndex((l) => l.id === lineId);
    if (idx === -1) return false;

    const target = rep.lines[idx];
    let normalizedMoves = target.moves;
    let finalFen = target.finalFen;

    if (patch.moves) {
      const seq = RepertoireSchema.validateMoveSequence(patch.moves, target.startingFen);
      if (!seq.valid) return false;
      normalizedMoves = seq.normalizedMoves;
      finalFen = seq.finalFen;
    }

    const updatedLines = [...rep.lines];
    updatedLines[idx] = {
      ...target,
      ...patch,
      moves: normalizedMoves,
      finalFen,
    };

    this.repo.upsertRepertoire({
      ...rep,
      lines: updatedLines,
      updatedAt: new Date().toISOString(),
    });
    this.notify();
    return true;
  }

  public togglePreferredLine(repertoireId: string, lineId: string): boolean {
    const rep = this.repo.getRepertoireById(repertoireId);
    const line = rep?.lines.find((l) => l.id === lineId);
    if (!line) return false;
    return this.updateLine(repertoireId, lineId, { isPreferred: !line.isPreferred });
  }

  public addBranch(
    repertoireId: string,
    lineId: string,
    branchName: string,
    branchAtPly: number,
    branchMoves: string[],
    comment?: string
  ): RepertoireBranch | null {
    const rep = this.repo.getRepertoireById(repertoireId);
    if (!rep) return null;
    const idx = rep.lines.findIndex((l) => l.id === lineId);
    if (idx === -1) return null;

    const line = rep.lines[idx];
    if (branchAtPly < 0 || branchAtPly > line.moves.length) return null;

    const chess = new Chess(line.startingFen || STANDARD_STARTING_FEN);
    for (let i = 0; i < branchAtPly; i++) {
      chess.move(line.moves[i]);
    }

    const seq = RepertoireSchema.validateMoveSequence(branchMoves, chess.fen());
    if (!seq.valid) return null;

    const branch: RepertoireBranch = {
      id: generateId('branch'),
      name: branchName.trim() || `Branch @ ply ${branchAtPly + 1}`,
      branchAtPly,
      moves: seq.normalizedMoves,
      comment,
      finalFen: seq.finalFen,
    };

    const updatedLines = [...rep.lines];
    updatedLines[idx] = {
      ...line,
      branches: [...(line.branches ?? []), branch],
    };

    this.repo.upsertRepertoire({
      ...rep,
      lines: updatedLines,
      updatedAt: new Date().toISOString(),
    });
    this.notify();
    return branch;
  }

  public deleteLine(repertoireId: string, lineId: string): boolean {
    const rep = this.repo.getRepertoireById(repertoireId);
    if (!rep) return false;
    const nextLines = rep.lines.filter((l) => l.id !== lineId);
    if (nextLines.length === rep.lines.length) return false;
    this.repo.upsertRepertoire({
      ...rep,
      lines: nextLines,
      updatedAt: new Date().toISOString(),
    });
    this.notify();
    return true;
  }

  // ── PGN & JSON Import / Export ──

  public exportPgn(repertoireId: string): string {
    const rep = this.getById(repertoireId);
    return rep ? RepertoireImportExport.exportPgn(rep) : '';
  }

  public importPgn(repertoireId: string, pgn: string): { imported: number; errors: string[] } {
    const rep = this.repo.getRepertoireById(repertoireId);
    if (!rep) return { imported: 0, errors: ['Repertoire not found.'] };

    const parsed = RepertoireImportExport.parsePgnToLines(pgn);
    if (parsed.lines.length === 0) {
      return { imported: 0, errors: parsed.errors };
    }

    this.repo.upsertRepertoire({
      ...rep,
      lines: [...rep.lines, ...parsed.lines],
      updatedAt: new Date().toISOString(),
    });
    this.notify();
    return { imported: parsed.lines.length, errors: parsed.errors };
  }

  public exportJson(repertoireId?: string): string {
    if (repertoireId) {
      const rep = this.getById(repertoireId);
      return rep ? RepertoireImportExport.exportJson([rep]) : '';
    }
    return RepertoireImportExport.exportJson(this.getAll());
  }

  public importJson(rawJson: string): { importedCount: number; errors: string[] } {
    const res = RepertoireImportExport.importJson(rawJson);
    if (res.errors.length > 0 || res.repertoires.length === 0) {
      return { importedCount: 0, errors: res.errors };
    }

    for (const incoming of res.repertoires) {
      // Assign fresh non-colliding IDs on import if conflict exists
      const duplicate = this.repo.getRepertoireById(incoming.id);
      const entry: RepertoireEntry = duplicate
        ? { ...incoming, id: generateId('rep'), updatedAt: new Date().toISOString() }
        : incoming;
      this.repo.upsertRepertoire(entry);
    }
    this.notify();
    return { importedCount: res.repertoires.length, errors: [] };
  }

  // ── Spaced Repetition Delegation ──

  public getSchedule(lineId: string): ReviewSchedule {
    const existing = this.repo.loadAll().reviewSchedules.find((s) => s.lineId === lineId);
    return existing ?? SpacedRepetitionService.createDefaultSchedule(lineId);
  }

  public getOrCreateSchedule(lineId: string): ReviewSchedule {
    return this.getSchedule(lineId);
  }

  public recordReview(lineId: string, wasCorrect: boolean): ReviewSchedule {
    const base = this.getSchedule(lineId);
    const updated = SpacedRepetitionService.computeNextReview(base, wasCorrect);
    this.repo.upsertSchedule(updated);
    this.notify();
    return updated;
  }

  public getDueLines(repertoireId: string): RepertoireLine[] {
    const rep = this.getById(repertoireId);
    if (!rep) return [];
    const schedules = this.repo.loadAll().reviewSchedules;
    return SpacedRepetitionService.getDueLines(rep.lines, schedules);
  }

  public getTotalDueCount(): number {
    const { repertoires, reviewSchedules } = this.repo.loadAll();
    let due = 0;
    for (const rep of repertoires) {
      due += SpacedRepetitionService.getDueLines(rep.lines, reviewSchedules).length;
    }
    return due;
  }
}

export const repertoireService = new RepertoireService();
