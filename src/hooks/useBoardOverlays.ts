import { useEffect, useState } from 'react';
import { boardOverlayService } from '../services/BoardOverlayService';
import { BoardOverlaySnapshot, OverlayToggleConfig } from '../types/overlays';

export function useBoardOverlays() {
  const [snapshot, setSnapshot] = useState<BoardOverlaySnapshot>(() => boardOverlayService.getSnapshot());

  useEffect(() => {
    return boardOverlayService.subscribe(setSnapshot);
  }, []);

  const updateToggles = (patch: Partial<OverlayToggleConfig>) => {
    boardOverlayService.updateToggles(patch);
  };

  return {
    snapshot,
    toggles: snapshot.toggles,
    updateToggles,
    service: boardOverlayService,
  };
}
