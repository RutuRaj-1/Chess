import React, { useState } from 'react';
import { AppLayout } from './components/layout/AppLayout';
import { ActiveTab } from './components/layout/Sidebar';
import { DashboardView } from './components/dashboard/DashboardView';
import { LessonView } from './components/lesson/LessonView';
import { OpeningExplorerView } from './components/openings/OpeningExplorerView';
import { TacticsView } from './components/tactics/TacticsView';
import { EndgameView } from './components/endgames/EndgameView';

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');

  return (
    <AppLayout activeTab={activeTab} onSelectTab={setActiveTab}>
      {activeTab === 'dashboard' && <DashboardView onNavigate={setActiveTab} />}
      {activeTab === 'lesson' && <LessonView />}
      {activeTab === 'openings' && (
        <OpeningExplorerView onNavigateToBoard={() => setActiveTab('lesson')} />
      )}
      {activeTab === 'tactics' && (
        <TacticsView onNavigateToBoard={() => setActiveTab('lesson')} />
      )}
      {activeTab === 'endgames' && (
        <EndgameView onNavigateToBoard={() => setActiveTab('lesson')} />
      )}
    </AppLayout>
  );
}

export default App;
