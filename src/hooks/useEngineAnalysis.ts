import { useState, useEffect } from 'react';
import { stockfishService, EngineState } from '../services/engine/StockfishService';

export function useEngineAnalysis() {
  const [engineState, setEngineState] = useState<EngineState>(() => stockfishService.getState());

  useEffect(() => {
    const unsub = stockfishService.subscribe((state) => {
      setEngineState(state);
    });
    return unsub;
  }, []);

  const analyze = (fen: string, depth?: number) => {
    stockfishService.analyze(fen, depth);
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
