import { useState, useEffect } from 'react';
import { sessionManager, ChessController } from '../services/ChessController';
import { ChessGameState } from '../types/chess';

export function useChessState(customController?: ChessController): ChessGameState {
  const [controller, setController] = useState<ChessController>(
    () => customController || sessionManager.getActiveController()
  );
  const [state, setState] = useState<ChessGameState>(() => controller.getState());

  useEffect(() => {
    if (customController) {
      setController(customController);
      return customController.subscribe((newState) => {
        setState(newState);
      });
    }

    // Follow active session
    let unsubState: (() => void) | undefined;
    const unsubSession = sessionManager.subscribeActive((activeCtrl) => {
      setController(activeCtrl);
      if (unsubState) unsubState();
      unsubState = activeCtrl.subscribe((newState) => {
        setState(newState);
      });
    });

    return () => {
      unsubSession();
      if (unsubState) unsubState();
    };
  }, [customController]);

  return state;
}
