import { describe, it, expect, beforeEach } from 'vitest';
import { RepertoireService } from './RepertoireService';
import { LocalRepertoireRepository } from './repertoire/RepertoireRepository';
import { RepertoireStorage } from './repertoire/RepertoireStorage';
import { SpacedRepetitionService } from './repertoire/SpacedRepetitionService';
import { VERIFIED_OPENINGS } from '../content/openings';
import { sessionManager } from './ChessController';

describe('Personal Repertoire Builder, Import/Export & Spaced Repetition (Module D)', () => {
  let service: RepertoireService;

  beforeEach(() => {
    RepertoireStorage.clear();
    service = new RepertoireService(new LocalRepertoireRepository());
  });

  it('supports create, rename, White/Black filtering, edit, delete, and custom line/branch management', () => {
    const whiteRep = service.create('e4 Aggressive', 'w', { openingFamily: 'Italian Game' });
    const blackRep = service.create('Sicilian Najdorf', 'b');

    expect(service.getAll('w')).toHaveLength(1);
    expect(service.getAll('b')).toHaveLength(1);

    expect(service.rename(whiteRep.id, '1.e4 Main System')).toBe(true);
    expect(service.getById(whiteRep.id)?.title).toBe('1.e4 Main System');

    const line = service.addLine(whiteRep.id, 'Giuoco Piano', ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5'], {
      personalNotes: 'Aim for c3 + d4 center.',
      tags: ['italian', 'C50'],
    });
    expect(line).not.toBeNull();

    // Add variation branch at ply 5 (after Bc4)
    const branch = service.addBranch(whiteRep.id, line!.id, 'Two Knights', 5, ['Nf6', 'd3'], 'Solid reply');
    expect(branch).not.toBeNull();
    expect(service.getById(whiteRep.id)?.lines[0].branches).toHaveLength(1);

    // Toggle preferred
    service.togglePreferredLine(whiteRep.id, line!.id);
    expect(service.getById(whiteRep.id)?.lines[0].isPreferred).toBe(true);

    // Search
    expect(service.searchLines('Giuoco')).toHaveLength(1);
    expect(service.searchLines('NonExistentLine')).toHaveLength(0);

    // Delete Black repertoire
    expect(service.delete(blackRep.id)).toBe(true);
    expect(service.getAll()).toHaveLength(1);
  });

  it('imports verified variations directly from Opening Kingdom', () => {
    const rep = service.create('Theory Arsenal', 'b');
    const sicilian = VERIFIED_OPENINGS[0];
    const added = service.addOpeningVariation(rep.id, sicilian, sicilian.variations[0]);
    expect(added).not.toBeNull();
    expect(added!.moves).toEqual(sicilian.variations[0].moves);
  });

  it('exports and imports valid multi-game PGN preserving comments and variations, and rejects illegal moves', () => {
    const rep = service.create('PGN Master', 'w');
    const line = service.addLine(rep.id, 'Ruy Lopez', ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5'], {
      personalNotes: 'Classical Spanish pressure',
      moveAnnotations: { 4: 'Attacks defender of e5' },
    });
    service.addBranch(rep.id, line!.id, 'Berlin', 5, ['Nf6']);

    const pgn = service.exportPgn(rep.id);
    expect(pgn).toContain('[Event "Ruy Lopez"]');
    expect(pgn).toContain('Attacks defender of e5');

    const target = service.create('Imported Target', 'w');
    const importOk = service.importPgn(target.id, pgn);
    expect(importOk.imported).toBe(1);
    expect(service.getById(target.id)?.lines[0].moves).toEqual(['e4', 'e5', 'Nf3', 'Nc6', 'Bb5']);
    expect(service.getById(target.id)?.lines[0].moveAnnotations[4]).toContain('Attacks defender of e5');

    // Reject illegal PGN moves cleanly
    const badPgn = '[Event "Broken"]\n\n1. e4 e5 2. Ke9# *';
    const importFail = service.importPgn(target.id, badPgn);
    expect(importFail.imported).toBe(0);
    expect(importFail.errors.length).toBeGreaterThan(0);
  });

  it('exports and imports JSON with schema validation and rejects corrupt JSON payloads', () => {
    const rep = service.create('Caro-Kann Shield', 'b');
    service.addLine(rep.id, 'Mainline', ['e4', 'c6', 'd4', 'd5']);

    const json = service.exportJson();
    const svc2 = new RepertoireService(new LocalRepertoireRepository(RepertoireStorage.emptySchema()));
    const ok = svc2.importJson(json);
    expect(ok.importedCount).toBe(1);
    expect(svc2.getAll()[0].lines[0].moves).toEqual(['e4', 'c6', 'd4', 'd5']);

    // Corrupt JSON (illegal chess move + bad FEN)
    const badJson = JSON.stringify({
      version: 2,
      repertoires: [
        {
          id: 'bad-1',
          title: 'Illegal System',
          color: 'w',
          lines: [{ id: 'l1', name: 'Bad', moves: ['e4', 'Qh9#'] }],
        },
      ],
    });
    const rejected = svc2.importJson(badJson);
    expect(rejected.importedCount).toBe(0);
    expect(rejected.errors.length).toBeGreaterThan(0);
  });

  it('persists to storage cleanly and computes SM-2 spaced repetition schedules', () => {
    const rep = service.create('Persisted Rep', 'w');
    const line = service.addLine(rep.id, 'Queen Gambit', ['d4', 'd5', 'c4'])!;

    // Reload via fresh repository reading from localStorage if available
    if (typeof localStorage !== 'undefined') {
      const reloaded = new RepertoireService(new LocalRepertoireRepository());
      expect(reloaded.getById(rep.id)?.lines[0].name).toBe('Queen Gambit');
    }

    const base = SpacedRepetitionService.createDefaultSchedule(line.id, new Date('2026-01-01T00:00:00Z'));
    const pass1 = SpacedRepetitionService.computeNextReview(base, true, new Date('2026-01-01T00:00:00Z'));
    expect(pass1.intervalDays).toBe(1);
    expect(pass1.reviewCount).toBe(1);

    const pass2 = SpacedRepetitionService.computeNextReview(pass1, true, new Date('2026-01-02T00:00:00Z'));
    expect(pass2.intervalDays).toBe(6);

    const fail = SpacedRepetitionService.computeNextReview(pass2, false, new Date('2026-01-08T00:00:00Z'));
    expect(fail.intervalDays).toBe(1);
    expect(fail.reviewCount).toBe(0);
    expect(fail.repeatedMistakes).toBe(1);
  });

  it('keeps repertoire-training session isolated from stored repertoire lines', () => {
    const rep = service.create('Isolated Training', 'w');
    const line = service.addLine(rep.id, 'Main', ['e4', 'e5'])!;
    const trainCtrl = sessionManager.getSession('repertoire-training');
    trainCtrl.reset();
    trainCtrl.makeSanMove('d4', false);
    expect(service.getById(rep.id)?.lines[0].moves).toEqual(['e4', 'e5']);
    expect(line.moves).toEqual(['e4', 'e5']);
  });
});
