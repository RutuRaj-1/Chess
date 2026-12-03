import React, { useEffect, useState } from 'react';
import { AppLayout } from './components/layout/AppLayout';
import { ActiveTab } from './components/layout/Sidebar';
import { DashboardView } from './components/dashboard/DashboardView';
import { LessonView } from './components/lesson/LessonView';
import { OpeningExplorerView } from './components/openings/OpeningExplorerView';
import { TacticsView } from './components/tactics/TacticsView';
import { EndgameView } from './components/endgames/EndgameView';
import { SparringView } from './components/sparring/SparringView';
import { RepertoireView } from './components/repertoire/RepertoireView';
import { boardOverlayService } from './services/BoardOverlayService';
import { stockfishService } from './services/engine/StockfishService';

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');

  const handleSelectTab = (next: ActiveTab) => {
    stockfishService.stop();
    boardOverlayService.clearPositionOverlays();
    setActiveTab(next);
  };

  useEffect(() => {
    return () => {
      stockfishService.stop();
    };
  }, []);

  return (
    <AppLayout activeTab={activeTab} onSelectTab={handleSelectTab}>
      {activeTab === 'dashboard' && <DashboardView onNavigate={handleSelectTab} />}
      {activeTab === 'sparring' && (
        <SparringView onReturnToAcademy={() => handleSelectTab('dashboard')} />
      )}
      {activeTab === 'endgames' && (
        <EndgameView onNavigateToBoard={() => handleSelectTab('endgames')} />
      )}
      {activeTab === 'repertoire' && <RepertoireView />}
      {activeTab === 'lesson' && <LessonView />}
      {activeTab === 'openings' && (
        <OpeningExplorerView onNavigateToBoard={() => handleSelectTab('lesson')} />
      )}
      {activeTab === 'tactics' && (
        <TacticsView onNavigateToBoard={() => handleSelectTab('lesson')} />
      )}
    </AppLayout>
  );
}

export default App;
