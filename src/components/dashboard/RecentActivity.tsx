import React, { useEffect, useState } from 'react';
import { History, CheckCircle2, Compass } from 'lucide-react';
import { gameRepository } from '../../services/analysis/GameRepository';
import { strategyProgressService } from '../../services/StrategyProgressService';
import { checkmateProgressService } from '../../services/CheckmateProgressService';
import { grandmasterProgressService } from '../../services/GrandmasterProgressService';
import { sparringService } from '../../services/SparringService';

interface ActivityEntry {
  id: string;
  title: string;
  category: string;
  timestamp: string;
  result: string;
}

function collectLocalActivities(): ActivityEntry[] {
  const items: ActivityEntry[] = [];

  for (const g of gameRepository.getAllGames().slice(0, 3)) {
    const an = gameRepository.getAnalysis(g.id);
    items.push({
      id: `game-${g.id}`,
      title: g.title,
      category: 'Game Analysis Lab',
      timestamp: an?.completedAt ?? g.createdAt,
      result: an ? `${an.criticalMoments.length} critical moments` : `${g.totalPlies} ply (${g.result})`,
    });
  }

  for (const sp of sparringService.getState().recentGames.slice(0, 3)) {
    items.push({
      id: `spar-${sp.completedAt}`,
      title: `vs Stockfish (${sp.difficulty})`,
      category: 'AI Sparring Arena',
      timestamp: sp.completedAt,
      result: `${sp.winner === 'player' ? 'Win' : sp.winner === 'draw' ? 'Draw' : 'Loss'} (${sp.reason})`,
    });
  }

  for (const st of Object.values(strategyProgressService.getAll()).slice(0, 2)) {
    items.push({
      id: `strat-${st.lessonId}`,
      title: st.lessonId.replace('strategy-', '').replace(/-/g, ' '),
      category: 'Strategy Chamber',
      timestamp: st.updatedAt,
      result: st.completed ? 'Concept mastered' : `${st.attempts} attempts`,
    });
  }

  for (const cm of Object.values(checkmateProgressService.getAll()).slice(0, 2)) {
    items.push({
      id: `cm-${cm.patternId}`,
      title: cm.patternId.replace('mate-', '').replace(/-/g, ' '),
      category: 'Checkmate Vault',
      timestamp: cm.updatedAt,
      result: cm.solved ? 'Pattern solved' : 'Practised',
    });
  }

  for (const gm of grandmasterProgressService.getRecentList().slice(0, 2)) {
    items.push({
      id: `gm-${gm.gameId}`,
      title: gm.gameId.replace('gm-', '').replace(/-/g, ' '),
      category: 'Grandmaster Archives',
      timestamp: gm.lastViewedAt,
      result: `Ply ${gm.lastPlyViewed}`,
    });
  }

  return items
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
    .slice(0, 5);
}

export const RecentActivity: React.FC = () => {
  const [activities, setActivities] = useState<ActivityEntry[]>(() => collectLocalActivities());

  useEffect(() => {
    const refresh = () => setActivities(collectLocalActivities());
    const u1 = gameRepository.subscribe(refresh);
    const u2 = strategyProgressService.subscribe(refresh);
    const u3 = checkmateProgressService.subscribe(refresh);
    const u4 = grandmasterProgressService.subscribe(refresh);
    const u5 = sparringService.subscribe(refresh);
    return () => {
      u1();
      u2();
      u3();
      u4();
      u5();
    };
  }, []);

  return (
    <div className="rounded-xl bg-atlas-card border border-atlas-border p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2 text-atlas-ivory font-serif font-bold text-base">
          <History className="w-4 h-4 text-atlas-gold" />
          <span>Recent Chronicles</span>
        </div>
        <span className="text-xs font-mono text-gray-400">Local Storage</span>
      </div>

      {activities.length === 0 ? (
        <div className="p-4 rounded-lg bg-atlas-panel/50 border border-atlas-border/60 text-xs text-gray-400 flex items-start gap-2.5">
          <Compass className="w-4 h-4 text-atlas-gold shrink-0 mt-0.5" />
          <span>
            No local activity recorded yet. Import a PGN game, solve a mate pattern, or spar with Stockfish to build your real study log.
          </span>
        </div>
      ) : (
        <div className="space-y-3">
          {activities.map((act) => (
            <div
              key={act.id}
              className="flex items-center justify-between p-3 rounded-lg bg-atlas-panel/60 border border-atlas-border/60 hover:border-atlas-border transition"
            >
              <div className="flex items-center gap-3 min-w-0">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-atlas-ivory capitalize truncate">
                    {act.title}
                  </div>
                  <div className="text-[11px] text-gray-400">
                    {act.category} ·{' '}
                    <span className="text-gray-500">
                      {new Date(act.timestamp).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </div>
              <div className="text-right ml-2 shrink-0">
                <div className="text-[10px] font-mono text-emerald-400">{act.result}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
