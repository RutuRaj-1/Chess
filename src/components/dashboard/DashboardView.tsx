import React from 'react';
import { ProgressionBanner } from './ProgressionBanner';
import { WorldsGrid } from './WorldsGrid';
import { DailyChallengeCard } from './DailyChallengeCard';
import { RecentActivity } from './RecentActivity';
import { ActiveTab } from '../layout/Sidebar';

interface DashboardViewProps {
  onNavigate: (tab: ActiveTab) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ onNavigate }) => {
  return (
    <div className="p-6 max-w-7xl mx-auto space-y-8 animate-fadeIn">
      {/* Progression Hero */}
      <ProgressionBanner onContinue={() => onNavigate('lesson')} />

      {/* Main Grid: Worlds + Sidebar Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <WorldsGrid onSelectWorld={onNavigate} />
        </div>
        <div className="space-y-6">
          <DailyChallengeCard onStartChallenge={() => onNavigate('lesson')} />
          <RecentActivity />
        </div>
      </div>
    </div>
  );
};
