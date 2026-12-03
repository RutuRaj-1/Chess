import React from 'react';
import { Header } from './Header';
import { Sidebar, ActiveTab } from './Sidebar';
import { PwaStatusBar } from './PwaStatusBar';

interface AppLayoutProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  children: React.ReactNode;
}

export const AppLayout: React.FC<AppLayoutProps> = ({
  activeTab,
  onSelectTab,
  children,
}) => {
  return (
    <div className="min-h-screen bg-atlas-bg text-atlas-ivory flex flex-col font-sans">
      <Header />
      <PwaStatusBar onOpenSettings={() => onSelectTab('settings')} />
      <div className="flex-1 flex overflow-hidden">
        <Sidebar activeTab={activeTab} onSelectTab={onSelectTab} />
        <main className="flex-1 overflow-y-auto bg-gradient-to-br from-atlas-bg via-[#0d1017] to-atlas-bg">
          {children}
        </main>
      </div>
    </div>
  );
};
