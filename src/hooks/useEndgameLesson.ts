// useEndgameLesson — Phase 3 Module C
// Reactive hook for EndgameValidator and EndgameProgressService.

import { useState, useEffect, useCallback } from 'react';
import { endgameValidator, EndgameLessonState } from '../services/EndgameValidator';
import { endgameProgressService } from '../services/EndgameProgressService';
import { EndgameLesson, EndgameProgressEntry } from '../types/endgame';

export function useEndgameLesson() {
  const [lessonState, setLessonState] = useState<EndgameLessonState | null>(() =>
    endgameValidator.getState()
  );
  const [progressMap, setProgressMap] = useState<Record<string, EndgameProgressEntry>>(() =>
    endgameProgressService.getAll()
  );

  useEffect(() => {
    const unsubLesson = endgameValidator.subscribe(setLessonState);
    const unsubProgress = endgameProgressService.subscribe(setProgressMap);
    return () => {
      unsubLesson();
      unsubProgress();
    };
  }, []);

  const startLesson = useCallback((lesson: EndgameLesson) => {
    endgameValidator.startLesson(lesson);
  }, []);

  const reset = useCallback(() => {
    endgameValidator.reset();
  }, []);

  const validateMove = useCallback((san: string, prevFen?: string) => {
    return endgameValidator.validateMove(san, prevFen);
  }, []);

  const requestProgressiveHint = useCallback(() => {
    return endgameValidator.requestProgressiveHint();
  }, []);

  const currentNode = lessonState
    ? lessonState.lesson.nodes[lessonState.currentNodeId] ?? null
    : null;

  return {
    lessonState,
    currentNode,
    progressMap,
    startLesson,
    reset,
    validateMove,
    requestProgressiveHint,
  };
}
