// PwaStatusBar — Phase 5 Module D & E
// Shows honest offline/online state, cloud sync status, installability, and active-game-safe updates.

import React, { useEffect, useState } from 'react';
import { Cloud, CloudOff, Download, RefreshCw, WifiOff, AlertTriangle } from 'lucide-react';
import { pwaService, PwaStateSnapshot } from '../../services/pwa/PwaService';
import { cloudSyncService } from '../../services/cloud/CloudSyncService';
import { SyncStatusSnapshot } from '../../types/cloud';

interface PwaStatusBarProps {
  onOpenSettings: () => void;
}

export const PwaStatusBar: React.FC<PwaStatusBarProps> = ({ onOpenSettings }) => {
  const [pwa, setPwa] = useState<PwaStateSnapshot>(() => pwaService.getState());
  const [sync, setSync] = useState<SyncStatusSnapshot>(() => cloudSyncService.getStatus());

  useEffect(() => {
    const u1 = pwaService.subscribe(setPwa);
    const u2 = cloudSyncService.subscribe(setSync);
    return () => {
      u1();
      u2();
    };
  }, []);

  const showBanner =
    !pwa.isOnline || pwa.updateAvailable || pwa.installable || sync.conflicts.length > 0;

  if (!showBanner) return null;

  return (
    <div className="px-6 py-2 bg-atlas-panel/90 border-b border-atlas-border flex flex-wrap items-center justify-between gap-2 text-xs">
      <div className="flex flex-wrap items-center gap-3">
        {!pwa.isOnline && (
          <span
            data-testid="offline-indicator"
            className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-300 font-mono"
          >
            <WifiOff className="w-3.5 h-3.5" />
            Offline Mode — Cached lessons & local persistence active
          </span>
        )}

        {!pwa.isOnline && sync.cloudSyncOptIn && (
          <span className="flex items-center gap-1 text-gray-400 font-mono">
            <CloudOff className="w-3.5 h-3.5" />
            Sync paused offline ({sync.pendingCount} queued)
          </span>
        )}

        {sync.conflicts.length > 0 && (
          <button
            onClick={onOpenSettings}
            className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-red-500/15 border border-red-500/40 text-red-300 font-mono"
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            {sync.conflicts.length} Sync Conflict(s) Need Review
          </button>
        )}

        {pwa.updateAvailable && (
          <div className="flex items-center gap-2 text-teal-300 font-mono">
            <RefreshCw className="w-3.5 h-3.5" />
            <span>
              {pwa.updateBlockedByActiveGame
                ? 'Update ready — deferred while active game/analysis is running'
                : 'New Chess Atlas update available'}
            </span>
            <button
              onClick={() => pwaService.applyPendingUpdate(false)}
              className="px-2 py-0.5 rounded bg-teal-500/20 border border-teal-400/40 hover:bg-teal-500/30 font-semibold"
            >
              Install Update
            </button>
          </div>
        )}
      </div>

      {pwa.installable && (
        <button
          onClick={() => void pwaService.promptInstall()}
          className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-atlas-gold/20 border border-atlas-gold/40 text-atlas-gold font-semibold hover:bg-atlas-gold/30 transition"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Install Chess Atlas App</span>
        </button>
      )}
    </div>
  );
};
