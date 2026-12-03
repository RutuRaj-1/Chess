import { useState, useEffect } from 'react';
import { stockfishService, EngineState } from '../services/engine/StockfishService';
import { boardOverlayService } from '../services/BoardOverlayService';

export function useEngineAnalysis(syncBoardOverlays: boolean = true) {
  const [engineState, setEngineState] = useState<EngineState>(() => stockfishService.getState());

  useEffect(() => {
    const unsub = stockfishService.subscribe((state) => {
      setEngineState(state);
      if (syncBoardOverlays) {
        boardOverlayService.setEngineAnalysis(state.analysis, state.activeFen);
      }
    });
    return unsub;
  }, [syncBoardOverlays]);

  const analyze = (fen: string, depth?: number, multiPv?: number) => {
    stockfishService.analyze(fen, depth, multiPv);
  };

  const stop = () => {
    stockfishService.stop();
  };

  const restart = () => {
    stockfishService.restart();
  };

  return {
    ...engineState,
    analyze,
    stop,
    restart,
  };
}
