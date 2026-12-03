// PwaService — Phase 5 Module D
// Manages Service Worker registration, installability prompt capture, safe deferred updates,
// offline asset preparation, and opt-in streaming download of Stockfish 19 WASM for offline use.

import { sparringService } from '../SparringService';
import { analysisJobService } from '../analysis/AnalysisJobService';

export const ENGINE_CACHE_NAME = 'chess-atlas-engine-v1';
export const CONTENT_CACHE_NAME = 'chess-atlas-content-v1';

const ENGINE_ASSET_URLS = [
  '/engine/stockfish-19-lite-single.js',
  '/engine/stockfish-19-lite-single.wasm',
];

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export interface PwaStateSnapshot {
  isOnline: boolean;
  swSupported: boolean;
  swRegistered: boolean;
  installable: boolean;
  isStandalone: boolean;
  updateAvailable: boolean;
  updateBlockedByActiveGame: boolean;
  engineCached: boolean;
  engineDownloading: boolean;
  engineDownloadPercent: number;
  engineBytesLoaded: number;
  engineTotalBytes: number;
  contentPrepared: boolean;
  cachedAssetsCount: number;
  lastError: string | null;
}

class PwaService {
  private deferredPrompt: BeforeInstallPromptEvent | null = null;
  private waitingWorker: ServiceWorker | null = null;
  private initialized: boolean = false;
  private listeners: Set<(snap: PwaStateSnapshot) => void> = new Set();

  private state: PwaStateSnapshot = {
    isOnline: typeof navigator === 'undefined' || navigator.onLine === undefined ? true : Boolean(navigator.onLine),
    swSupported: typeof navigator !== 'undefined' && 'serviceWorker' in navigator,
    swRegistered: false,
    installable: false,
    isStandalone:
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(display-mode: standalone)').matches),
    updateAvailable: false,
    updateBlockedByActiveGame: false,
    engineCached: false,
    engineDownloading: false,
    engineDownloadPercent: 0,
    engineBytesLoaded: 0,
    engineTotalBytes: 1875000, // ~1.87 MB combined Stockfish 19 Lite JS+WASM
    contentPrepared: false,
    cachedAssetsCount: 0,
    lastError: null,
  };

  public getState(): PwaStateSnapshot {
    return { ...this.state };
  }

  public subscribe(fn: (snap: PwaStateSnapshot) => void): () => void {
    this.listeners.add(fn);
    fn(this.getState());
    return () => this.listeners.delete(fn);
  }

  private update(patch: Partial<PwaStateSnapshot>): void {
    this.state = { ...this.state, ...patch };
    const snap = this.getState();
    this.listeners.forEach((fn) => fn(snap));
  }

  public async init(): Promise<void> {
    if (this.initialized || typeof window === 'undefined') return;
    this.initialized = true;

    window.addEventListener('online', () => this.update({ isOnline: true }));
    window.addEventListener('offline', () => this.update({ isOnline: false }));
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      this.deferredPrompt = e as BeforeInstallPromptEvent;
      this.update({ installable: true });
    });
    window.addEventListener('appinstalled', () => {
      this.deferredPrompt = null;
      this.update({ installable: false, isStandalone: true });
    });

    await this.refreshCacheStatus();

    if ('serviceWorker' in navigator && import.meta.env.PROD) {
      try {
        const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
        this.update({ swRegistered: true });

        if (reg.waiting) {
          this.waitingWorker = reg.waiting;
          this.update({ updateAvailable: true });
        }

        reg.addEventListener('updatefound', () => {
          const newWorker = reg.installing;
          if (!newWorker) return;
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              this.waitingWorker = newWorker;
              this.update({ updateAvailable: true });
            }
          });
        });
      } catch (err) {
        this.update({
          lastError: err instanceof Error ? err.message : 'Service worker registration skipped.',
        });
      }
    }
  }

  public isGameOrAnalysisActive(): boolean {
    const sparPhase = sparringService.getState().phase;
    const analysisStatus = analysisJobService.getProgress().status;
    return (
      sparPhase === 'active' ||
      sparPhase === 'engine-thinking' ||
      analysisStatus === 'running' ||
      analysisStatus === 'initializing'
    );
  }

  public async promptInstall(): Promise<'accepted' | 'dismissed' | 'unavailable'> {
    if (!this.deferredPrompt) return 'unavailable';
    await this.deferredPrompt.prompt();
    const { outcome } = await this.deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      this.deferredPrompt = null;
      this.update({ installable: false });
    }
    return outcome;
  }

  public applyPendingUpdate(force: boolean = false): boolean {
    if (!force && this.isGameOrAnalysisActive()) {
      this.update({ updateBlockedByActiveGame: true });
      return false;
    }
    if (this.waitingWorker) {
      this.waitingWorker.postMessage({ type: 'SKIP_WAITING' });
      this.update({ updateAvailable: false, updateBlockedByActiveGame: false });
      if (typeof window !== 'undefined') {
        window.location.reload();
      }
      return true;
    }
    return false;
  }

  public async refreshCacheStatus(): Promise<void> {
    if (typeof caches === 'undefined') return;
    try {
      const engCache = await caches.open(ENGINE_CACHE_NAME);
      const engMatches = await Promise.all(ENGINE_ASSET_URLS.map((u) => engCache.match(u)));
      const engineCached = engMatches.every(Boolean);

      const contentCache = await caches.open(CONTENT_CACHE_NAME);
      const contentKeys = await contentCache.keys();

      this.update({
        engineCached,
        engineDownloadPercent: engineCached ? 100 : this.state.engineDownloadPercent,
        contentPrepared: contentKeys.length > 0,
        cachedAssetsCount: contentKeys.length,
      });
    } catch {
      // CacheStorage may be restricted in non-secure contexts
    }
  }

  /**
   * Explicitly caches Stockfish 19 Lite WASM assets into CacheStorage for offline use
   * while reporting byte download progress without polling overhead.
   */
  public async downloadEngineForOffline(): Promise<boolean> {
    if (typeof caches === 'undefined') {
      this.update({ lastError: 'CacheStorage is not supported in this browser.' });
      return false;
    }

    this.update({
      engineDownloading: true,
      engineDownloadPercent: 0,
      engineBytesLoaded: 0,
      lastError: null,
    });

    try {
      const cache = await caches.open(ENGINE_CACHE_NAME);
      let loaded = 0;
      const estimatedTotal = 1875000;

      for (const assetUrl of ENGINE_ASSET_URLS) {
        const response = await fetch(assetUrl);
        if (!response.ok) throw new Error(`HTTP ${response.status} fetching ${assetUrl}`);

        const contentLen = Number(response.headers.get('content-length') || 0);
        const targetTotal = Math.max(estimatedTotal, loaded + contentLen);

        if (response.body) {
          const reader = response.body.getReader();
          const chunks: Uint8Array[] = [];
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            if (value) {
              chunks.push(value);
              loaded += value.byteLength;
              this.update({
                engineBytesLoaded: loaded,
                engineTotalBytes: targetTotal,
                engineDownloadPercent: Math.min(99, Math.round((loaded / targetTotal) * 100)),
              });
            }
          }
          const combined = new Uint8Array(chunks.reduce((s, c) => s + c.byteLength, 0));
          let offset = 0;
          for (const c of chunks) {
            combined.set(c, offset);
            offset += c.byteLength;
          }
          const storedResp = new Response(combined, {
            status: response.status,
            statusText: response.statusText,
            headers: response.headers,
          });
          await cache.put(assetUrl, storedResp);
        } else {
          await cache.put(assetUrl, response.clone());
        }
      }

      this.update({
        engineDownloading: false,
        engineCached: true,
        engineDownloadPercent: 100,
      });
      await this.refreshCacheStatus();
      return true;
    } catch (err) {
      this.update({
        engineDownloading: false,
        lastError: err instanceof Error ? err.message : 'Failed to cache Stockfish engine.',
      });
      return false;
    }
  }

  /**
   * Pre-warms offline cache with learning route chunks & static shell assets (excluding Stockfish).
   */
  public async cacheLearningContentOffline(): Promise<number> {
    if (typeof caches === 'undefined') return 0;
    try {
      const res = await fetch('/offline-assets.json');
      if (!res.ok) return 0;
      const manifest = (await res.json()) as { assets?: string[] };
      const urls = (manifest.assets ?? []).filter((u) => !u.startsWith('/engine/'));
      const cache = await caches.open(CONTENT_CACHE_NAME);
      await cache.addAll(urls);
      await this.refreshCacheStatus();
      return urls.length;
    } catch (err) {
      this.update({
        lastError: err instanceof Error ? err.message : 'Offline content caching failed.',
      });
      return 0;
    }
  }
}

export const pwaService = new PwaService();
