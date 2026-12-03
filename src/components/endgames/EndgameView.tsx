import React from 'react';
import { EndgameSolverView } from './EndgameSolverView';

interface EndgameViewProps {
  onNavigateToBoard?: () => void;
}

export const EndgameView: React.FC<EndgameViewProps> = ({ onNavigateToBoard }) => {
  return <EndgameSolverView onNavigateToBoard={onNavigateToBoard} />;
};
