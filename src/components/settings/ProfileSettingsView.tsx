// ProfileSettingsView — Phase 5 Modules C, D & E
// Unified Player Profile, Mastery Overview, Audio/Engine Preferences, Offline PWA Controls,
// Optional Supabase Cloud Sync (with conflict resolver & RLS privacy notice), and Data Control.

import React, { useEffect, useMemo, useState } from 'react';
import {
  Cloud,
  CloudOff,
  Cpu,
  Download,
  HardDrive,
  Lock,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Trash2,
  User,
  Volume2,
  VolumeX,
  WifiOff,
  AlertTriangle,
} from 'lucide-react';
import { settingsService } from '../../services/SettingsService';
import { audioManager } from '../../services/AudioManager';
import { pwaService, PwaStateSnapshot } from '../../services/pwa/PwaService';
import { authService } from '../../services/cloud/AuthService';
import { cloudSyncService } from '../../services/cloud/CloudSyncService';
import { getCloudConfig } from '../../services/cloud/SupabaseClient';
import { SkillMetricsService } from '../../services/skills/SkillMetricsService';
import { UserProfileSettings, SyncStatusSnapshot, AuthUserSession } from '../../types/cloud';
import { AppearanceSettingsSection } from './AppearanceSettingsSection';

export const ProfileSettingsView: React.FC = () => {
  const [settings, setSettings] = useState<UserProfileSettings>(() => settingsService.getSettings());
  const [muted, setMuted] = useState(() => audioManager.isMuted());
  const [pwa, setPwa] = useState<PwaStateSnapshot>(() => pwaService.getState());
  const [sync, setSync] = useState<SyncStatusSnapshot>(() => cloudSyncService.getStatus());
  const [user, setUser] = useState<AuthUserSession | null>(() => authService.getCurrentUser());

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [authMsg, setAuthMsg] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const cloudCfg = getCloudConfig();
  const radar = useMemo(
    () => SkillMetricsService.computeSnapshot(SkillMetricsService.collectLiveTelemetry()),
    []
  );

  useEffect(() => {
    const u1 = settingsService.subscribe(setSettings);
    const u2 = audioManager.subscribe(setMuted);
    const u3 = pwaService.subscribe(setPwa);
    const u4 = cloudSyncService.subscribe(setSync);
    const u5 = authService.subscribe(setUser);
    return () => {
      u1();
      u2();
      u3();
      u4();
      u5();
    };
  }, []);

  const handleExportAll = () => {
    const bundle = settingsService.exportAllLocalData();
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chess-atlas-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusBanner('Exported full local academy data bundle as JSON.');
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthMsg(null);
    const res =
      authMode === 'signin'
        ? await authService.signIn(email.trim(), password)
        : await authService.signUp(email.trim(), password, settings.displayName);

    if (!res.success) {
      setAuthMsg(res.error ?? 'Authentication failed.');
    } else {
      setAuthMsg(
        authMode === 'signup'
          ? 'Account registered. Check confirmation email if required by your Supabase project.'
          : 'Signed in cleanly.'
      );
      setPassword('');
    }
  };

  const handleSyncNow = async () => {
    cloudSyncService.enqueueAllLocalRecords();
    const result = await cloudSyncService.syncPendingIfReady();
    if (result.error) {
      setStatusBanner(result.error);
    } else {
      setStatusBanner(
        `Sync complete: ${result.synced} record(s) uploaded, ${result.conflicts} conflict(s) flagged.`
      );
    }
  };

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-atlas-border">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-atlas-gold mb-1">
            <User className="w-4 h-4" />
            <span>PLAYER PROFILE, OFFLINE PWA & CLOUD CONTROL</span>
          </div>
          <h1 className="font-serif text-2xl font-bold text-atlas-ivory">
            Account & Application Settings
          </h1>
          <p className="text-sm text-gray-400 mt-1">
            Configure your profile, audio, offline engine cache, optional cloud sync, and data privacy controls.
          </p>
        </div>
      </div>

      {statusBanner && (
        <div className="p-3 rounded-xl bg-teal-500/15 border border-teal-400/40 text-xs text-teal-200 font-mono">
          {statusBanner}
        </div>
      )}

      {/* Visual Chess Customisation */}
      <AppearanceSettingsSection />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 1. Player Profile & Learning Preferences */}
        <div className="rounded-xl bg-atlas-card border border-atlas-border p-5 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-atlas-border/60">
            <span className="font-serif text-base font-bold text-atlas-ivory flex items-center gap-2">
              <User className="w-4 h-4 text-atlas-gold" />
              Player Profile & Preferences
            </span>
            <span className="font-mono text-xs text-atlas-gold">
              Skill Index: {radar.totalRecordedAttempts > 0 ? `${radar.overallMastery}/100` : 'Unranked'}
            </span>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label className="font-mono text-atlas-goldDim block mb-1">Display Name</label>
              <input
                value={settings.displayName}
                onChange={(e) => settingsService.updateSettings({ displayName: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-atlas-bg border border-atlas-border text-atlas-ivory focus:outline-none focus:border-atlas-gold"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-mono text-atlas-goldDim block mb-1">Experience Tier</label>
                <select
                  value={settings.experienceLevel}
                  onChange={(e) =>
                    settingsService.updateSettings({
                      experienceLevel: e.target.value as UserProfileSettings['experienceLevel'],
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-atlas-bg border border-atlas-border text-atlas-ivory"
                >
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                  <option value="Master">Master</option>
                </select>
              </div>

              <div>
                <label className="font-mono text-atlas-goldDim block mb-1">Default Engine Depth</label>
                <select
                  value={settings.defaultEngineDepth}
                  onChange={(e) =>
                    settingsService.updateSettings({
                      defaultEngineDepth: Number(e.target.value),
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-atlas-bg border border-atlas-border text-atlas-ivory"
                >
                  <option value={8}>Depth 8 (Fast)</option>
                  <option value={12}>Depth 12 (Balanced)</option>
                  <option value={16}>Depth 16 (Deep)</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <span className="text-gray-300 flex items-center gap-2">
                {muted ? <VolumeX className="w-4 h-4 text-gray-500" /> : <Volume2 className="w-4 h-4 text-atlas-gold" />}
                Board Audio Effects
              </span>
              <button
                onClick={() => audioManager.toggleMute()}
                className="px-3 py-1.5 rounded-lg bg-atlas-panel border border-atlas-border font-mono text-atlas-ivory hover:border-atlas-gold/40"
              >
                {muted ? 'Muted (Enable)' : 'Enabled (Mute)'}
              </button>
            </div>
          </div>
        </div>

        {/* 2. Offline PWA & Stockfish Engine Caching */}
        <div className="rounded-xl bg-atlas-card border border-atlas-border p-5 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-atlas-border/60">
            <span className="font-serif text-base font-bold text-atlas-ivory flex items-center gap-2">
              <HardDrive className="w-4 h-4 text-teal-400" />
              Offline Learning & PWA Cache
            </span>
            <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${
              pwa.isOnline
                ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                : 'bg-amber-500/15 border-amber-500/30 text-amber-300'
            }`}>
              {pwa.isOnline ? 'Online' : 'Offline'}
            </span>
          </div>

          <div className="space-y-3 text-xs">
            <div className="p-3 rounded-lg bg-atlas-panel border border-atlas-border flex items-center justify-between">
              <div>
                <div className="font-semibold text-atlas-ivory">Offline Learning Modules</div>
                <div className="text-[11px] text-gray-400">
                  {pwa.contentPrepared
                    ? `${pwa.cachedAssetsCount} shell & curriculum assets cached locally.`
                    : 'Cache openings, tactics, endgames, strategy, checkmates & GM archives (~400 kB).'}
                </div>
              </div>
              <button
                onClick={async () => {
                  const n = await pwaService.cacheLearningContentOffline();
                  setStatusBanner(n > 0 ? `Cached ${n} learning modules for offline use.` : 'Offline manifest ready only in production/preview builds.');
                }}
                className="px-3 py-1.5 rounded-lg bg-teal-500/20 border border-teal-400/40 text-teal-200 font-semibold hover:bg-teal-500/30 shrink-0"
              >
                Prepare Offline
              </button>
            </div>

            <div className="p-3 rounded-lg bg-atlas-panel border border-atlas-border space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-semibold text-atlas-ivory flex items-center gap-1.5">
                    <Cpu className="w-3.5 h-3.5 text-atlas-gold" />
                    <span>Stockfish 19 WASM Offline Engine (~1.87 MB)</span>
                  </div>
                  <div className="text-[11px] text-gray-400">
                    {pwa.engineCached
                      ? 'Cached in browser storage — Sparring & PGN review available offline.'
                      : 'Not pre-cached automatically; download explicitly for offline engine analysis.'}
                  </div>
                </div>
                <button
                  disabled={pwa.engineDownloading || pwa.engineCached}
                  onClick={() => void pwaService.downloadEngineForOffline()}
                  className="px-3 py-1.5 rounded-lg bg-atlas-gold/20 border border-atlas-gold/40 text-atlas-gold font-semibold disabled:opacity-45 shrink-0"
                >
                  {pwa.engineCached
                    ? 'Cached ✓'
                    : pwa.engineDownloading
                    ? `${pwa.engineDownloadPercent}%`
                    : 'Download Engine'}
                </button>
              </div>

              {(pwa.engineDownloading || pwa.engineCached) && (
                <div className="h-1.5 bg-atlas-bg rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-atlas-gold to-teal-400 transition-all"
                    style={{ width: `${pwa.engineDownloadPercent}%` }}
                  />
                </div>
              )}
            </div>

            <div className="text-[11px] text-gray-500 flex items-start gap-2">
              <WifiOff className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>
                Local study, PGN replay, repertoires, and cached Stockfish work offline. Cloud authentication and multi-device sync require an active connection.
              </span>
            </div>
          </div>
        </div>

        {/* 3. Optional Cloud Synchronisation (Supabase) */}
        <div className="rounded-xl bg-atlas-card border border-atlas-border p-5 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-atlas-border/60">
            <span className="font-serif text-base font-bold text-atlas-ivory flex items-center gap-2">
              {cloudCfg.isConfigured ? (
                <Cloud className="w-4 h-4 text-sky-400" />
              ) : (
                <CloudOff className="w-4 h-4 text-gray-400" />
              )}
              Optional Cloud Synchronisation
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-atlas-panel border border-atlas-border text-gray-300 uppercase">
              {sync.syncState} • RT: {sync.realtimeStatus ?? 'disconnected'}
            </span>
          </div>

          {!cloudCfg.isConfigured ? (
            <div
              data-testid="cloud-unconfigured-notice"
              className="p-3.5 rounded-lg bg-atlas-panel border border-atlas-border text-xs text-gray-300 space-y-1.5"
            >
              <div className="font-semibold text-atlas-gold flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5" />
                Local-Only Operating Mode
              </div>
              <p className="text-gray-400 leading-relaxed">
                {cloudCfg.reasonIfDisabled}
              </p>
              <p className="text-[11px] font-mono text-gray-500">
                Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env to enable optional sync.
              </p>
            </div>
          ) : (
            <div className="space-y-3 text-xs">
              <label className="flex items-center justify-between p-2.5 rounded-lg bg-atlas-panel border border-atlas-border cursor-pointer">
                <span>Opt-in to Cloud Sync (personal PGNs & progress uploaded only when enabled)</span>
                <input
                  type="checkbox"
                  checked={settings.cloudSyncOptIn}
                  onChange={(e) =>
                    settingsService.updateSettings({ cloudSyncOptIn: e.target.checked })
                  }
                  className="accent-amber-400"
                />
              </label>

              {!user ? (
                <form onSubmit={handleAuthSubmit} className="space-y-2.5">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setAuthMode('signin')}
                      className={`flex-1 py-1.5 rounded-lg border font-semibold ${
                        authMode === 'signin'
                          ? 'bg-atlas-gold/15 border-atlas-gold/40 text-atlas-gold'
                          : 'bg-atlas-panel border-atlas-border text-gray-400'
                      }`}
                    >
                      Sign In
                    </button>
                    <button
                      type="button"
                      onClick={() => setAuthMode('signup')}
                      className={`flex-1 py-1.5 rounded-lg border font-semibold ${
                        authMode === 'signup'
                          ? 'bg-atlas-gold/15 border-atlas-gold/40 text-atlas-gold'
                          : 'bg-atlas-panel border-atlas-border text-gray-400'
                      }`}
                    >
                      Create Account
                    </button>
                  </div>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email address"
                    className="w-full px-3 py-2 rounded-lg bg-atlas-bg border border-atlas-border text-atlas-ivory"
                  />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
                    className="w-full px-3 py-2 rounded-lg bg-atlas-bg border border-atlas-border text-atlas-ivory"
                  />
                  {authMsg && <p className="text-amber-300">{authMsg}</p>}
                  <button
                    type="submit"
                    className="w-full py-2 rounded-lg bg-sky-600 text-white font-bold hover:brightness-110 transition"
                  >
                    {authMode === 'signin' ? 'Sign In' : 'Sign Up'}
                  </button>
                </form>
              ) : (
                <div className="space-y-2.5">
                  <div className="p-2.5 rounded-lg bg-atlas-panel border border-atlas-border flex items-center justify-between">
                    <span>Signed in as <strong>{user.email}</strong></span>
                    <button
                      onClick={() => void authService.signOut()}
                      className="flex items-center gap-1 text-red-300 hover:underline"
                    >
                      <LogOut className="w-3.5 h-3.5" /> Sign Out
                    </button>
                  </div>

                  <button
                    disabled={!settings.cloudSyncOptIn || !sync.isOnline}
                    onClick={() => void handleSyncNow()}
                    className="w-full flex items-center justify-center gap-2 py-2 rounded-lg bg-sky-600/25 border border-sky-400/40 text-sky-200 font-semibold disabled:opacity-40"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Sync Now ({sync.pendingCount} pending)</span>
                  </button>
                </div>
              )}

              {/* Explicit Conflict Resolution UI */}
              {sync.conflicts.map((conflict) => (
                <div
                  key={conflict.id}
                  className="p-3 rounded-lg bg-red-500/10 border border-red-500/40 space-y-2"
                >
                  <div className="font-bold text-red-200 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Conflict: {conflict.title}
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      onClick={() => void cloudSyncService.resolveConflict(conflict.id, 'keep-local')}
                      className="px-2 py-1 rounded bg-atlas-panel border border-atlas-border text-gray-200"
                    >
                      Keep Local
                    </button>
                    <button
                      onClick={() => void cloudSyncService.resolveConflict(conflict.id, 'keep-remote')}
                      className="px-2 py-1 rounded bg-atlas-panel border border-atlas-border text-gray-200"
                    >
                      Keep Cloud
                    </button>
                    <button
                      onClick={() => void cloudSyncService.resolveConflict(conflict.id, 'keep-both')}
                      className="px-2 py-1 rounded bg-atlas-gold/20 border border-atlas-gold/40 text-atlas-gold"
                    >
                      Keep Both
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 4. Data Privacy & Control */}
        <div className="rounded-xl bg-atlas-card border border-atlas-border p-5 space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-atlas-border/60 font-serif text-base font-bold text-atlas-ivory">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Data Privacy & Ownership Controls</span>
          </div>

          <p className="text-xs text-gray-400 leading-relaxed">
            Your PGN games, repertoires, engine analyses, and learning logs reside locally in your browser by default. When optional cloud sync is enabled, only user-owned records encrypted over TLS and isolated by Supabase Row-Level Security (`auth.uid() = user_id`) are synchronized.
          </p>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={handleExportAll}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-atlas-panel border border-atlas-border text-xs font-semibold text-atlas-ivory hover:border-atlas-gold/40 transition"
            >
              <Download className="w-4 h-4 text-atlas-gold" />
              <span>Export All Local Data (JSON)</span>
            </button>

            {!confirmDelete ? (
              <button
                onClick={() => setConfirmDelete(true)}
                className="flex items-center gap-2 px-4 py-2 rounded-xl border border-red-500/30 text-xs font-semibold text-red-300 hover:bg-red-500/10 transition"
              >
                <Trash2 className="w-4 h-4" />
                <span>Delete Local Data</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    settingsService.deleteAllLocalData();
                    setConfirmDelete(false);
                    setStatusBanner('All local Chess Atlas storage cleared.');
                  }}
                  className="px-3 py-2 rounded-xl bg-red-600 text-white text-xs font-bold"
                >
                  Confirm Wipe
                </button>
                <button
                  onClick={() => setConfirmDelete(false)}
                  className="px-3 py-2 rounded-xl border border-atlas-border text-xs text-gray-300"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
