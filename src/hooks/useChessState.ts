import { useState, useEffect } from 'react';
import { chessController } from '../services/ChessController';
import { ChessGameState } from '../types/chess';

export function useChessState(): ChessGameState {
  const [state, setState] = useState<ChessGameState>(() => chessController.getState());

  useEffect(() => {
    const unsubscribe = chessController.subscribe(newState => {
      setState(newState);
    });
    return unsubscribe;
  }, []);

  return state;
}
