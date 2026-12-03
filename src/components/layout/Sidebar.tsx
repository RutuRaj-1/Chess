import React from 'react';
import {
  Compass,
  BookOpen,
  Swords,
  Castle,
  Crown,
  Brain,
  Award,
  Sparkles,
  Bot,
  Layers,
} from 'lucide-react';

export type ActiveTab =
  | 'dashboard'
  | 'openings'
  | 'tactics'
  | 'endgames'
  | 'lesson'
  | 'sparring'
  | 'repertoire'
  | 'world';

interface SidebarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ activeTab, onSelectTab }) => {
  const navItems: { id: ActiveTab; label: string; icon: React.ReactNode; badge?: string }[] = [
    { id: 'dashboard', label: 'Sanctum Dashboard', icon: <Compass className="w-4 h-4" /> },
    { id: 'sparring', label: 'AI Sparring Arena', icon: <Bot className="w-4 h-4 text-purple-400" />, badge: 'VS AI' },
    { id: 'endgames', label: 'Endgame Citadel', icon: <Castle className="w-4 h-4 text-blue-400" />, badge: 'Solver' },
    { id: 'repertoire', label: 'Personal Repertoire', icon: <Layers className="w-4 h-4 text-emerald-400" />, badge: 'Train' },
    { id: 'openings', label: 'Opening Kingdom', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'tactics', label: 'Tactical Arena', icon: <Swords className="w-4 h-4" /> },
    { id: 'lesson', label: 'Italian Game Lesson', icon: <Sparkles className="w-4 h-4 text-atlas-gold" /> },
  ];

  const upcomingWorlds = [
    { label: 'Strategy Chamber', icon: <Brain className="w-4 h-4" /> },
    { label: 'Checkmate Vault', icon: <Crown className="w-4 h-4" /> },
    { label: 'Grandmaster Archives', icon: <Award className="w-4 h-4" /> },
  ];

  return (
    <aside className="w-64 bg-atlas-card border-r border-atlas-border flex flex-col justify-between p-4 shrink-0 overflow-y-auto">
      <div>
        <div className="px-3 py-2 text-[10px] uppercase font-mono tracking-wider text-atlas-goldDim">
          Academy Navigation
        </div>
        <nav className="space-y-1">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                  isActive
                    ? 'bg-atlas-gold/15 text-atlas-gold border border-atlas-gold/30 shadow-sm'
                    : 'text-gray-300 hover:text-atlas-ivory hover:bg-atlas-hover'
                }`}
              >
                <div className="flex items-center gap-3">
                  {item.icon}
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-atlas-gold/20 text-atlas-gold border border-atlas-gold/40">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="mt-8 px-3 py-2 text-[10px] uppercase font-mono tracking-wider text-atlas-goldDim">
          Upcoming Realms
        </div>
        <div className="space-y-1">
          {upcomingWorlds.map((world, idx) => (
            <div
              key={idx}
              className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs text-gray-500 cursor-not-allowed opacity-75"
            >
              <div className="flex items-center gap-3">
                {world.icon}
                <span>{world.label}</span>
              </div>
              <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-atlas-panel border border-atlas-border text-gray-400">
                Phase 4
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Footer Info */}
      <div className="pt-4 border-t border-atlas-border/60">
        <div className="p-3 rounded-lg bg-atlas-panel/80 border border-atlas-border text-xs">
          <div className="flex items-center gap-2 text-atlas-gold font-serif font-semibold mb-1">
            <Castle className="w-3.5 h-3.5" />
            <span>The Chess Atlas</span>
          </div>
          <p className="text-[11px] text-gray-400 leading-relaxed">
            Phase 3 Active. Phaser 3 + Chess.js + Stockfish 19 Lite WASM.
          </p>
        </div>
      </div>
    </aside>
  );
};
