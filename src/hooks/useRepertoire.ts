// useRepertoire — Phase 3 Module D
// Reactive hook for RepertoireService.

import { useState, useEffect, useCallback } from 'react';
import { repertoireService } from '../services/RepertoireService';
import { RepertoireColor, RepertoireDifficulty, RepertoireEntry } from '../types/repertoire';
import { OpeningEntry, OpeningVariation } from '../types/chess';

export function useRepertoire() {
  const [repertoires, setRepertoires] = useState<RepertoireEntry[]>(() =>
    repertoireService.getAll()
  );

  useEffect(() => {
    const unsub = repertoireService.subscribe(setRepertoires);
    return unsub;
  }, []);

  const create = useCallback(
    (
      title: string,
      color: RepertoireColor,
      options?: {
        description?: string;
        openingFamily?: string;
        startingFen?: string;
        difficulty?: RepertoireDifficulty;
        tags?: string[];
      }
    ) => repertoireService.create(title, color, options),
    []
  );

  const rename = useCallback((id: string, title: string) => repertoireService.rename(id, title), []);

  const update = useCallback(
    (id: string, patch: Parameters<typeof repertoireService.update>[1]) =>
      repertoireService.update(id, patch),
    []
  );

  const remove = useCallback((id: string) => repertoireService.delete(id), []);

  const addLine = useCallback(
    (
      repertoireId: string,
      name: string,
      moves: string[],
      options?: Parameters<typeof repertoireService.addLine>[3]
    ) => repertoireService.addLine(repertoireId, name, moves, options),
    []
  );

  const addOpeningVariation = useCallback(
    (repertoireId: string, opening: OpeningEntry, variation?: OpeningVariation | null) =>
      repertoireService.addOpeningVariation(repertoireId, opening, variation),
    []
  );

  const updateLine = useCallback(
    (
      repertoireId: string,
      lineId: string,
      patch: Parameters<typeof repertoireService.updateLine>[2]
    ) => repertoireService.updateLine(repertoireId, lineId, patch),
    []
  );

  const togglePreferredLine = useCallback(
    (repertoireId: string, lineId: string) =>
      repertoireService.togglePreferredLine(repertoireId, lineId),
    []
  );

  const addBranch = useCallback(
    (
      repertoireId: string,
      lineId: string,
      branchName: string,
      branchAtPly: number,
      branchMoves: string[],
      comment?: string
    ) => repertoireService.addBranch(repertoireId, lineId, branchName, branchAtPly, branchMoves, comment),
    []
  );

  const deleteLine = useCallback(
    (repertoireId: string, lineId: string) => repertoireService.deleteLine(repertoireId, lineId),
    []
  );

  const exportPgn = useCallback((id: string) => repertoireService.exportPgn(id), []);
  const importPgn = useCallback((id: string, pgn: string) => repertoireService.importPgn(id, pgn), []);
  const exportJson = useCallback((id?: string) => repertoireService.exportJson(id), []);
  const importJson = useCallback((rawJson: string) => repertoireService.importJson(rawJson), []);
  const getDueLines = useCallback((id: string) => repertoireService.getDueLines(id), []);
  const recordReview = useCallback(
    (lineId: string, wasCorrect: boolean) => repertoireService.recordReview(lineId, wasCorrect),
    []
  );

  return {
    repertoires,
    create,
    rename,
    update,
    remove,
    addLine,
    addOpeningVariation,
    updateLine,
    togglePreferredLine,
    addBranch,
    deleteLine,
    exportPgn,
    importPgn,
    exportJson,
    importJson,
    getDueLines,
    recordReview,
  };
}
