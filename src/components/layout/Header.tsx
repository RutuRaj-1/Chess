import React, { useState, useEffect } from 'react';
import { Shield, Flame, Volume2, VolumeX, Trophy } from 'lucide-react';
import { audioManager } from '../../services/AudioManager';
import { dailyStudyPlannerService, DailyPlannerSnapshot } from '../../services/missions/DailyStudyPlannerService';
import { studyStreakService } from '../../services/missions/StudyStreakService';

export const Header: React.FC = () => {
  const [muted, setMuted] = useState<boolean>(() => audioManager.isMuted());
  const [planner, setPlanner] = useState<DailyPlannerSnapshot>(() => dailyStudyPlannerService.getSnapshot());
  const [streakState, setStreakState] = useState(() => studyStreakService.getState());

  useEffect(() => {
    const u1 = audioManager.subscribe((isMuted) => setMuted(isMuted));
    const u2 = dailyStudyPlannerService.subscribe(setPlanner);
    const u3 = studyStreakService.subscribe(() => setStreakState(studyStreakService.getState()));
    return () => {
      u1();
      u2();
      u3();
    };
  }, []);

  const handleToggleSound = () => {
    const nextMuted = audioManager.toggleMute();
    if (!nextMuted) {
      audioManager.play('select');
    }
  };

  return (
    <header className="h-16 px-6 bg-atlas-card/90 border-b border-atlas-border flex items-center justify-between sticky top-0 z-30 backdrop-blur-md">
      {/* Brand */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-atlas-gold to-atlas-goldDim flex items-center justify-center shadow-gold-glow">
          <Shield className="w-6 h-6 text-atlas-bg" />
        </div>
        <div>
          <span className="font-serif text-lg tracking-wider text-atlas-ivory font-bold block leading-tight">
            THE CHESS ATLAS
          </span>
          <span className="text-[10px] tracking-widest text-atlas-gold font-mono uppercase">
            Academy & Game Universe
          </span>
        </div>
      </div>

      {/* Player Progression & Badges */}
      <div className="flex items-center gap-6">
        {/* Study Streak */}
        <div
          data-testid="header-streak"
          className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full bg-atlas-panel border border-atlas-border text-xs text-atlas-ivory"
          title={streakState.studiedToday ? 'Qualifying study recorded today!' : 'Complete a review or drill to extend your streak'}
        >
          <Flame className={`w-4 h-4 ${streakState.studiedToday ? 'text-orange-400 fill-orange-400/40' : 'text-gray-400'}`} />
          <span className="font-mono font-semibold">
            {streakState.effectiveStreak} Day{streakState.effectiveStreak === 1 ? '' : 's'}
          </span>
        </div>

        {/* Level & XP */}
        <div data-testid="header-xp" className="flex items-center gap-3 px-3.5 py-1.5 rounded-lg bg-atlas-panel border border-atlas-border">
          <div className="w-7 h-7 rounded-full bg-atlas-gold/20 border border-atlas-gold/40 flex items-center justify-center text-atlas-gold text-xs font-bold font-mono">
            {planner.rank.level}
          </div>
          <div className="hidden md:block">
            <div className="flex justify-between items-center text-[11px] font-mono mb-1 gap-4">
              <span className="text-atlas-gold font-semibold">{planner.rank.title}</span>
              <span className="text-gray-400">
                {planner.rank.totalXp.toLocaleString()} / {planner.rank.nextLevelXp.toLocaleString()} XP
              </span>
            </div>
            <div className="w-32 h-1.5 rounded-full bg-atlas-bg overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-atlas-goldDim to-atlas-gold rounded-full transition-all duration-500"
                style={{ width: `${planner.rank.progressPercent}%` }}
              />
            </div>
          </div>
        </div>

        {/* Missions Summary Badge */}
        <div className="hidden lg:flex items-center gap-2 px-3 py-1 rounded-lg bg-atlas-gold/10 border border-atlas-gold/30 text-atlas-gold text-xs font-medium">
          <Trophy className="w-3.5 h-3.5" />
          <span>
            Missions: {planner.completedCount}/{planner.missions.length}
          </span>
        </div>

        {/* Audio Mute/Unmute Toggle */}
        <button 
          onClick={handleToggleSound}
          title={muted ? 'Unmute Board Audio' : 'Mute Board Audio'}
          aria-label={muted ? 'Unmute Board Audio' : 'Mute Board Audio'} 
          className="p-2 rounded-lg text-gray-400 hover:text-atlas-gold hover:bg-atlas-hover transition"
        >
          {muted ? (
            <VolumeX className="w-5 h-5 text-gray-500" />
          ) : (
            <Volume2 className="w-5 h-5 text-atlas-gold" />
          )}
        </button>
      </div>
    </header>
  );
};
