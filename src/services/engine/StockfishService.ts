import { EngineAnalysis, EngineMetadata, EngineStatus } from '../../types/chess';
import { UCIParser, UCIOptionSpec } from './UCIParser';

export const ENGINE_WORKER_PATH = '/engine/stockfish-19-lite-single.js';

export const DEFAULT_ENGINE_METADATA: EngineMetadata = {
  name: 'Stockfish 19 Lite WASM',
  version: '19.0.1',
  build: 'lite-single-wasm',
  license: 'GPL-3.0',
  sourceUrl: 'https://github.com/nmrugg/stockfish.js',
  workerPath: ENGINE_WORKER_PATH,
  nnueNetwork: 'nn-61e7af4bb97d.nnue',
  supportsLimitStrength: true,
  supportsMultiPv: true,
  eloRange: { min: 1320, max: 3190 },
  skillLevelRange: { min: 0, max: 20 },
  discoveredOptions: [],
};

export interface EngineState {
  status: EngineStatus;
  analysis: EngineAnalysis | null;
  activeFen: string | null;
  targetDepth: number;
  multiPv: number;
  metadata: EngineMetadata;
  error?: string;
}

export interface SearchBestMoveRequest {
  fen: string;
  depth: number;
  movetime: number;
  skillLevel?: number;
  limitStrength?: boolean;
  uciElo?: number;
  onBestMove: (uci: string | null) => void;
}

export interface EvaluatePositionRequest {
  fen: string;
  depth?: number;
  movetime?: number;
  multiPv?: number;
}

export type EngineStateListener = (state: EngineState) => void;

class StockfishService {
  private worker: Worker | null = null;
  private status: EngineStatus = 'unloaded';
  private analysis: EngineAnalysis | null = null;
  private activeFen: string | null = null;
  private targetDepth: number = 12;
  private multiPv: number = 3;
  private generationId: number = 0;
  private listeners: Set<EngineStateListener> = new Set();
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;
  private readyTimer: ReturnType<typeof setTimeout> | null = null;
  private isReady: boolean = false;
  private pendingCommands: string[] = [];
  private metadata: EngineMetadata = { ...DEFAULT_ENGINE_METADATA };
  private discoveredOptions: Map<string, UCIOptionSpec> = new Map();

  // Active one-shot move search (for AI Sparring / Hints)
  private activeMoveRequest: {
    generationId: number;
    fen: string;
    onBestMove: (uci: string | null) => void;
  } | null = null;

  // Active sequential full-evaluation Promise (for batch game analysis queue)
  private activeEvalRequest: {
    generationId: number;
    fen: string;
    startedAt: number;
    resolve: (analysis: EngineAnalysis) => void;
    reject: (err: Error) => void;
  } | null = null;

  constructor() {
    // Lazy worker initialization on first call to init()
  }

  public getState(): EngineState {
    return {
      status: this.status,
      analysis: this.analysis,
      activeFen: this.activeFen,
      targetDepth: this.targetDepth,
      multiPv: this.multiPv,
      metadata: { ...this.metadata },
    };
  }

  public getMetadata(): EngineMetadata {
    return { ...this.metadata };
  }

  public subscribe(listener: EngineStateListener): () => void {
    this.listeners.add(listener);
    listener(this.getState());
    return () => this.listeners.delete(listener);
  }

  private notify(): void {
    const state = this.getState();
    this.listeners.forEach((fn) => fn(state));
  }

  public init(): void {
    if (this.worker || this.status === 'loading' || this.status === 'ready') {
      return;
    }

    try {
      this.status = 'loading';
      this.notify();

      // Spawn dedicated Web Worker using locally hosted Stockfish 19 lite single-threaded WASM
      this.worker = new Worker(ENGINE_WORKER_PATH);

      this.worker.onmessage = (e: MessageEvent) => {
        const line = typeof e.data === 'string' ? e.data : '';
        this.handleEngineMessage(line);
      };

      this.worker.onerror = () => {
        this.status = 'error';
        if (this.activeEvalRequest) {
          const req = this.activeEvalRequest;
          this.activeEvalRequest = null;
          req.reject(new Error('STOCKFISH_WORKER_ERROR'));
        }
        this.notify();
      };

      // Initiate UCI Handshake directly on worker so commands send before readyok
      this.worker.postMessage('uci');
      this.worker.postMessage('isready');
    } catch {
      this.status = 'error';
      this.notify();
    }
  }

  private send(cmd: string): void {
    if (this.worker && this.isReady) {
      this.worker.postMessage(cmd);
    } else {
      this.pendingCommands.push(cmd);
    }
  }

  private sendRaw(cmd: string): void {
    if (this.worker) {
      this.worker.postMessage(cmd);
    }
  }

  private handleEngineMessage(line: string): void {
    if (!line) return;
    const parsed = UCIParser.parseLine(line);

    if (parsed.type === 'id') {
      if (parsed.idField === 'name' && parsed.idValue) {
        this.metadata = { ...this.metadata, name: parsed.idValue };
      }
    } else if (parsed.type === 'option' && parsed.option) {
      this.discoveredOptions.set(parsed.option.name, parsed.option);
      const limitOpt = this.discoveredOptions.get('UCI_LimitStrength');
      const eloOpt = this.discoveredOptions.get('UCI_Elo');
      const skillOpt = this.discoveredOptions.get('Skill Level');
      const multiPvOpt = this.discoveredOptions.get('MultiPV');

      this.metadata = {
        ...this.metadata,
        supportsLimitStrength: Boolean(limitOpt && eloOpt),
        supportsMultiPv: Boolean(multiPvOpt),
        eloRange:
          eloOpt && eloOpt.min !== undefined && eloOpt.max !== undefined
            ? { min: eloOpt.min, max: eloOpt.max }
            : this.metadata.eloRange,
        skillLevelRange:
          skillOpt && skillOpt.min !== undefined && skillOpt.max !== undefined
            ? { min: skillOpt.min, max: skillOpt.max }
            : this.metadata.skillLevelRange,
        discoveredOptions: Array.from(this.discoveredOptions.keys()),
      };
    } else if (parsed.type === 'uciok') {
      this.notify();
    } else if (parsed.type === 'readyok') {
      this.isReady = true;
      if (this.status === 'loading') {
        this.status = 'ready';
        this.notify();
      }
      // Flush any queued commands
      while (this.pendingCommands.length > 0) {
        const cmd = this.pendingCommands.shift();
        if (cmd) this.sendRaw(cmd);
      }
    } else if (parsed.type === 'info') {
      if (this.isReady && this.status === 'analyzing' && this.activeFen && !this.activeMoveRequest) {
        this.analysis = UCIParser.formatAnalysis(parsed, this.activeFen, this.analysis || undefined);
        if (!this.activeEvalRequest) {
          this.notify();
        }
      }
    } else if (parsed.type === 'bestmove') {
      // Discard any bestmove arriving from an earlier stopped search before readyok
      if (!this.isReady) {
        return;
      }
      // Handle dedicated move search request first
      if (this.activeMoveRequest) {
        const req = this.activeMoveRequest;
        this.activeMoveRequest = null;
        if (this.status === 'analyzing') {
          this.status = 'ready';
        }
        const move = parsed.bestMoveUci && parsed.bestMoveUci !== '(none)' ? parsed.bestMoveUci : null;
        if (req.generationId === this.generationId) {
          this.notify();
          req.onBestMove(move);
        }
        return;
      }

      // Handle async full-position evaluation Promise (AnalysisJobService)
      if (this.activeEvalRequest) {
        const req = this.activeEvalRequest;
        this.activeEvalRequest = null;
        if (this.status === 'analyzing') {
          this.status = 'ready';
        }
        if (req.generationId === this.generationId && this.activeFen) {
          const raw = { ...parsed, type: 'info' as const };
          const finalized = UCIParser.formatAnalysis(raw, this.activeFen, this.analysis || undefined);
          finalized.timeMs = finalized.timeMs ?? Date.now() - req.startedAt;
          this.analysis = finalized;
          this.notify();
          req.resolve(finalized);
        } else {
          req.reject(new Error('STALE_EVALUATION'));
        }
        return;
      }

      if (this.status === 'analyzing') {
        this.status = 'ready';
        if (this.activeFen && parsed.bestMoveUci) {
          const raw = { ...parsed, type: 'info' as const };
          this.analysis = UCIParser.formatAnalysis(raw, this.activeFen, this.analysis || undefined);
        }
        this.notify();
      }
    }
  }

  private prepareForNewSearch(): void {
    if (this.status === 'analyzing' && this.worker && this.isReady) {
      this.isReady = false;
      this.pendingCommands = [];
      this.worker.postMessage('stop');
      this.worker.postMessage('isready');
    }
  }

  public analyze(fen: string, depth: number = 12, multiPv: number = 3): void {
    if (!this.worker) {
      this.init();
    }

    this.targetDepth = depth;
    this.multiPv = multiPv;
    this.generationId++;
    const currentGen = this.generationId;
    this.activeMoveRequest = null;

    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
    }

    this.debounceTimer = setTimeout(() => {
      if (currentGen !== this.generationId) return;

      this.prepareForNewSearch();
      this.activeFen = fen;
      this.analysis = null;
      this.status = 'analyzing';
      this.notify();

      this.send('setoption name UCI_LimitStrength value false');
      this.send('setoption name Skill Level value 20');
      this.send(`setoption name MultiPV value ${Math.max(1, Math.min(5, multiPv))}`);
      this.send(`position fen ${fen}`);
      this.send(`go depth ${depth}`);
    }, 120);
  }

  /**
   * Race-safe one-shot engine move search used by AI Sparring Arena and move hints.
   * Rejects stale responses automatically via generationId matching.
   */
  public searchForBestMove(request: SearchBestMoveRequest): number {
    if (!this.worker) {
      this.init();
    }

    this.generationId++;
    const capturedGen = this.generationId;

    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
    if (this.readyTimer) {
      clearTimeout(this.readyTimer);
      this.readyTimer = null;
    }

    this.prepareForNewSearch();
    if (this.isReady) {
      this.pendingCommands = [];
    }

    this.activeFen = request.fen;
    this.status = 'analyzing';
    this.activeMoveRequest = {
      generationId: capturedGen,
      fen: request.fen,
      onBestMove: request.onBestMove,
    };
    this.notify();

    // Configure UCI options safely based on discovered engine capabilities
    this.send('setoption name MultiPV value 1');

    if (request.limitStrength && this.metadata.supportsLimitStrength && request.uciElo !== undefined) {
      const range = this.metadata.eloRange ?? { min: 1320, max: 3190 };
      const clampedElo = Math.max(range.min, Math.min(range.max, Math.round(request.uciElo)));
      this.send('setoption name UCI_LimitStrength value true');
      this.send(`setoption name UCI_Elo value ${clampedElo}`);
    } else {
      this.send('setoption name UCI_LimitStrength value false');
      const skill = request.skillLevel ?? 20;
      const skillRange = this.metadata.skillLevelRange ?? { min: 0, max: 20 };
      const clampedSkill = Math.max(skillRange.min, Math.min(skillRange.max, Math.round(skill)));
      this.send(`setoption name Skill Level value ${clampedSkill}`);
    }

    this.send(`position fen ${request.fen}`);
    if (request.movetime > 0 && request.depth > 0) {
      this.send(`go depth ${request.depth} movetime ${request.movetime}`);
    } else if (request.depth > 0) {
      this.send(`go depth ${request.depth}`);
    } else {
      this.send(`go movetime ${Math.max(100, request.movetime)}`);
    }

    return capturedGen;
  }

  /**
   * Backwards-compatible wrapper for Sparring move searches.
   */
  public analyzeForMove(
    fen: string,
    depth: number,
    movetime: number,
    skillLevel: number,
    onBestMove: (uci: string | null) => void
  ): void {
    this.searchForBestMove({
      fen,
      depth,
      movetime,
      skillLevel,
      onBestMove,
    });
  }

  /**
   * Sequential async evaluation returning a full EngineAnalysis snapshot for a single position.
   * Used by AnalysisJobService for queued multi-ply game analysis without spawning multiple workers.
   */
  public evaluatePositionAsync(request: EvaluatePositionRequest): Promise<EngineAnalysis> {
    if (!this.worker) {
      this.init();
    }

    if (this.activeEvalRequest) {
      this.activeEvalRequest.reject(new Error('ANALYSIS_CANCELLED'));
      this.activeEvalRequest = null;
    }

    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }

    this.generationId++;
    const capturedGen = this.generationId;
    const depth = request.depth ?? 12;
    const movetime = request.movetime ?? 0;
    const multiPv = Math.max(1, Math.min(5, request.multiPv ?? 3));

    return new Promise<EngineAnalysis>((resolve, reject) => {
      if (this.status === 'error') {
        reject(new Error('STOCKFISH_UNAVAILABLE'));
        return;
      }

      this.prepareForNewSearch();
      if (this.isReady) {
        this.pendingCommands = [];
      }

      this.activeMoveRequest = null;
      this.activeFen = request.fen;
      this.analysis = null;
      this.targetDepth = depth;
      this.multiPv = multiPv;
      this.status = 'analyzing';
      this.activeEvalRequest = {
        generationId: capturedGen,
        fen: request.fen,
        startedAt: Date.now(),
        resolve,
        reject,
      };
      this.notify();

      this.send('setoption name UCI_LimitStrength value false');
      this.send('setoption name Skill Level value 20');
      this.send(`setoption name MultiPV value ${multiPv}`);
      this.send(`position fen ${request.fen}`);
      if (movetime > 0 && depth > 0) {
        this.send(`go depth ${depth} movetime ${movetime}`);
      } else if (depth > 0) {
        this.send(`go depth ${depth}`);
      } else {
        this.send(`go movetime ${Math.max(100, movetime)}`);
      }
    });
  }

  public stop(): void {
    this.generationId++;
    this.activeMoveRequest = null;
    if (this.activeEvalRequest) {
      const req = this.activeEvalRequest;
      this.activeEvalRequest = null;
      req.reject(new Error('ANALYSIS_CANCELLED'));
    }
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
    if (this.readyTimer) {
      clearTimeout(this.readyTimer);
      this.readyTimer = null;
    }
    this.pendingCommands = [];

    if (this.status === 'analyzing') {
      if (this.worker && this.isReady) {
        this.isReady = false;
        this.sendRaw('stop');
        this.sendRaw('isready');
      }
      this.status = 'ready';
      this.notify();
    }
  }

  public restart(): void {
    if (this.activeFen) {
      this.analyze(this.activeFen, this.targetDepth, this.multiPv);
    }
  }

  public terminate(): void {
    this.stop();
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    this.isReady = false;
    this.status = 'unloaded';
    this.analysis = null;
    this.activeFen = null;
    this.activeMoveRequest = null;
    this.notify();
  }
}

export const stockfishService = new StockfishService();

// Re-export class for dedicated sparring or evaluation instances
export { StockfishService };
