import React, { Suspense, lazy, useEffect, useState } from 'react';
import { AppLayout } from './components/layout/AppLayout';
import { ActiveTab } from './components/layout/Sidebar';
import { DashboardView } from './components/dashboard/DashboardView';
import { boardOverlayService } from './services/BoardOverlayService';
import { stockfishService } from './services/engine/StockfishService';
import { GameImportService } from './services/analysis/GameImportService';
import { Loader2 } from 'lucide-react';

// On-demand dynamic module chunks (Phaser + heavy arenas load only when opened)
const LessonView = lazy(() =>
  import('./components/lesson/LessonView').then((m) => ({ default: m.LessonView }))
);
const OpeningExplorerView = lazy(() =>
  import('./components/openings/OpeningExplorerView').then((m) => ({
    default: m.OpeningExplorerView,
  }))
);
const TacticsView = lazy(() =>
  import('./components/tactics/TacticsView').then((m) => ({ default: m.TacticsView }))
);
const EndgameView = lazy(() =>
  import('./components/endgames/EndgameView').then((m) => ({ default: m.EndgameView }))
);
const SparringView = lazy(() =>
  import('./components/sparring/SparringView').then((m) => ({ default: m.SparringView }))
);
const RepertoireView = lazy(() =>
  import('./components/repertoire/RepertoireView').then((m) => ({ default: m.RepertoireView }))
);
const GameAnalysisLabView = lazy(() =>
  import('./components/analysis/GameAnalysisLabView').then((m) => ({
    default: m.GameAnalysisLabView,
  }))
);
const StrategyChamberView = lazy(() =>
  import('./components/strategy/StrategyChamberView').then((m) => ({
    default: m.StrategyChamberView,
  }))
);
const CheckmateVaultView = lazy(() =>
  import('./components/checkmates/CheckmateVaultView').then((m) => ({
    default: m.CheckmateVaultView,
  }))
);
const GrandmasterArchivesView = lazy(() =>
  import('./components/grandmaster/GrandmasterArchivesView').then((m) => ({
    default: m.GrandmasterArchivesView,
  }))
);
const ProfileSettingsView = lazy(() =>
  import('./components/settings/ProfileSettingsView').then((m) => ({
    default: m.ProfileSettingsView,
  }))
);
const ReviewCentreView = lazy(() =>
  import('./components/review/ReviewCentreView').then((m) => ({
    default: m.ReviewCentreView,
  }))
);

const ModuleLoadingFallback: React.FC = () => (
  <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3 text-atlas-gold">
    <Loader2 className="w-7 h-7 animate-spin" />
    <span className="text-xs font-mono tracking-wider uppercase text-gray-400">
      Loading Academy Realm...
    </span>
  </div>
);

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [analysisTargetGameId, setAnalysisTargetGameId] = useState<string | null>(null);

  const handleSelectTab = (next: ActiveTab) => {
    stockfishService.stop();
    boardOverlayService.clearPositionOverlays();
    setActiveTab(next);
  };

  const handleOpenSparringInLab = (pgn: string) => {
    const saved = GameImportService.importFromSparringPgn(pgn);
    if (saved) {
      setAnalysisTargetGameId(saved.id);
    }
    handleSelectTab('analysis');
  };

  useEffect(() => {
    return () => {
      stockfishService.stop();
    };
  }, []);

  return (
    <AppLayout activeTab={activeTab} onSelectTab={handleSelectTab}>
      {activeTab === 'dashboard' && <DashboardView onNavigate={handleSelectTab} />}

      <Suspense fallback={<ModuleLoadingFallback />}>
        {activeTab === 'analysis' && (
          <GameAnalysisLabView initialSelectedGameId={analysisTargetGameId} />
        )}
        {activeTab === 'sparring' && (
          <SparringView
            onReturnToAcademy={() => handleSelectTab('dashboard')}
            onOpenGameAnalysis={handleOpenSparringInLab}
          />
        )}
        {activeTab === 'strategy' && <StrategyChamberView />}
        {activeTab === 'checkmates' && <CheckmateVaultView />}
        {activeTab === 'grandmaster' && (
          <GrandmasterArchivesView
            onOpenInAnalysisLab={(gameId) => {
              setAnalysisTargetGameId(gameId);
              handleSelectTab('analysis');
            }}
          />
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
        {activeTab === 'settings' && <ProfileSettingsView />}
        {activeTab === 'review' && <ReviewCentreView />}
      </Suspense>
    </AppLayout>
  );
}

export default App;
