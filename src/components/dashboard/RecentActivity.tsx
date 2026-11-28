import React from 'react';
import { History, CheckCircle2, ChevronRight } from 'lucide-react';

export const RecentActivity: React.FC = () => {
  const activities = [
    {
      id: 1,
      title: 'Giuoco Piano Exploration',
      category: 'Opening Repertoire',
      time: '2 hours ago',
      result: 'Mastered 6 moves',
      xp: '+120 XP',
    },
    {
      id: 2,
      title: 'Knight Fork Tactics #104',
      category: 'Tactics Arena',
      time: 'Yesterday',
      result: 'Perfect accuracy',
      xp: '+80 XP',
    },
    {
      id: 3,
      title: 'King & Pawn Opposition Drill',
      category: 'Endgame Citadel',
      time: '2 days ago',
      result: 'Solved in 7 moves',
      xp: '+95 XP',
    },
  ];

  return (
    <div className="rounded-xl bg-atlas-card border border-atlas-border p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2 text-atlas-ivory font-serif font-bold text-base">
          <History className="w-4 h-4 text-atlas-gold" />
          <span>Recent Chronicles</span>
        </div>
        <span className="text-xs font-mono text-gray-400">Past 7 Days</span>
      </div>

      <div className="space-y-3">
        {activities.map((act) => (
          <div
            key={act.id}
            className="flex items-center justify-between p-3 rounded-lg bg-atlas-panel/60 border border-atlas-border/60 hover:border-atlas-border transition"
          >
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <div>
                <div className="text-xs font-semibold text-atlas-ivory">{act.title}</div>
                <div className="text-[11px] text-gray-400">
                  {act.category} • <span className="text-gray-500">{act.time}</span>
                </div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs font-mono text-atlas-gold font-semibold">{act.xp}</div>
              <div className="text-[10px] text-emerald-400">{act.result}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
