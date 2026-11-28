import { EngineAnalysis, EngineStatus } from '../../types/chess';
import { UCIParser } from './UCIParser';

export interface EngineState {
  status: EngineStatus;
  analysis: EngineAnalysis | null;
  activeFen: string | null;
  targetDepth: number;
  error?: string;
}

export type EngineStateListener = (state: EngineState) => void;

class StockfishService {
  private worker: Worker | null = null;
  private status: EngineStatus = 'unloaded';
  private analysis: EngineAnalysis | null = null;
  private activeFen: string | null = null;
  private targetDepth: number = 12;
  private generationId: number = 0;
  private listeners: Set<EngineStateListener> = new Set();
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;
  private isReady: boolean = false;
  private pendingCommands: string[] = [];

  constructor() {
    // Lazy worker initialization on first call to init()
  }

  public getState(): EngineState {
    return {
      status: this.status,
      analysis: this.analysis,
      activeFen: this.activeFen,
      targetDepth: this.targetDepth,
    };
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

      // Spawn Web Worker from local self-hosted public engine file
      this.worker = new Worker('/engine/stockfish.js');

      this.worker.onmessage = (e: MessageEvent) => {
        const line = typeof e.data === 'string' ? e.data : '';
        this.handleEngineMessage(line);
      };

      this.worker.onerror = (err) => {
        this.status = 'error';
        this.notify();
      };

      // Initiate UCI Handshake
      this.send('uci');
      this.send('isready');
    } catch {
      this.status = 'error';
      this.notify();
    }
  }

  private send(cmd: string): void {
    if (this.worker) {
      this.worker.postMessage(cmd);
    } else {
      this.pendingCommands.push(cmd);
    }
  }

  private handleEngineMessage(line: string): void {
    const parsed = UCIParser.parseLine(line);

    if (parsed.type === 'uciok') {
      // UCI protocol acknowledged
    } else if (parsed.type === 'readyok') {
      this.isReady = true;
      if (this.status === 'loading') {
        this.status = 'ready';
        this.notify();
      }
      // Flush any queued commands
      while (this.pendingCommands.length > 0) {
        const cmd = this.pendingCommands.shift();
        if (cmd) this.send(cmd);
      }
    } else if (parsed.type === 'info') {
      if (this.status === 'analyzing' && this.activeFen) {
        this.analysis = UCIParser.formatAnalysis(parsed, this.activeFen, this.analysis || undefined);
        this.notify();
      }
    } else if (parsed.type === 'bestmove') {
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

  public analyze(fen: string, depth: number = 12): void {
    if (!this.worker) {
      this.init();
    }

    this.targetDepth = depth;
    this.generationId++;
    const currentGen = this.generationId;

    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
    }

    this.debounceTimer = setTimeout(() => {
      if (currentGen !== this.generationId) return;

      this.stop();
      this.activeFen = fen;
      this.analysis = null;
      this.status = 'analyzing';
      this.notify();

      this.send('ucinewgame');
      this.send(`position fen ${fen}`);
      this.send(`go depth ${depth}`);
    }, 120);
  }

  public stop(): void {
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
    if (this.status === 'analyzing') {
      this.send('stop');
      this.status = 'ready';
      this.notify();
    }
  }

  public restart(): void {
    if (this.activeFen) {
      this.analyze(this.activeFen, this.targetDepth);
    }
  }

  public terminate(): void {
    this.stop();
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    this.status = 'unloaded';
    this.analysis = null;
    this.activeFen = null;
    this.notify();
  }
}

export const stockfishService = new StockfishService();
