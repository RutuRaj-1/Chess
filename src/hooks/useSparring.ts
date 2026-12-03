// useSparring — Phase 3
// Reactive hook for SparringService state.

import { useState, useEffect, useCallback } from 'react';
import { sparringService } from '../services/SparringService';
import { SparringGameState, SparringSettings } from '../types/sparring';

export function useSparring() {
  const [state, setState] = useState<SparringGameState>(() => sparringService.getState());

  useEffect(() => {
    const unsub = sparringService.subscribe(setState);
    return unsub;
  }, []);

  const startGame = useCallback((settings: SparringSettings) => {
    sparringService.startGame(settings);
  }, []);

  const restartGame = useCallback(() => {
    sparringService.restartGame();
  }, []);

  const resign = useCallback(() => {
    sparringService.resign();
  }, []);

  const undoLastMove = useCallback(() => {
    return sparringService.undoLastMove();
  }, []);

  const resetGame = useCallback(() => {
    sparringService.resetGame();
  }, []);

  const getHint = useCallback(() => {
    return sparringService.getHint();
  }, []);

  const onPlayerMoved = useCallback(() => {
    sparringService.onPlayerMoved();
  }, []);

  return {
    ...state,
    startGame,
    restartGame,
    resign,
    undoLastMove,
    resetGame,
    getHint,
    onPlayerMoved,
  };
}
