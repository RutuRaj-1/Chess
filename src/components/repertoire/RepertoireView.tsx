// RepertoireView — Phase 3 Module D
// Personal Repertoire Builder with White/Black separation, custom & Opening Kingdom line import,
// variation branching, personal notes, JSON/PGN import-export, and interactive Phaser recall training.

import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Plus,
  Trash2,
  Download,
  Upload,
  Brain,
  Star,
  Clock,
  Edit3,
  X,
  Check,
  Layers,
  Play,
  Search,
  GitBranch,
  FileJson,
  ArrowLeft,
} from 'lucide-react';
import { Chess } from 'chess.js';
import { useRepertoire } from '../../hooks/useRepertoire';
import { useChessState } from '../../hooks/useChessState';
import { RepertoireEntry, RepertoireLine, STANDARD_STARTING_FEN } from '../../types/repertoire';
import { VERIFIED_OPENINGS } from '../../content/openings';
import { repertoireService } from '../../services/RepertoireService';
import { sessionManager } from '../../services/ChessController';
import { audioManager } from '../../services/AudioManager';
import { PhaserGameContainer } from '../game/PhaserGameContainer';
import { learningReviewService } from '../../services/review/LearningReviewService';
import { dailyStudyPlannerService } from '../../services/missions/DailyStudyPlannerService';

// ─── Create Repertoire Dialog ────────────────────────────────────────────────

const CreateRepertoireDialog: React.FC<{
  onClose: () => void;
  onCreate: (title: string, color: 'w' | 'b', description?: string, openingFamily?: string) => void;
}> = ({ onClose, onCreate }) => {
  const [title, setTitle] = useState('');
  const [color, setColor] = useState<'w' | 'b'>('w');
  const [openingFamily, setOpeningFamily] = useState('');
  const [description, setDescription] = useState('');

  const handleCreate = () => {
    if (!title.trim()) return;
    onCreate(
      title.trim(),
      color,
      description.trim() || undefined,
      openingFamily.trim() || undefined
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="bg-atlas-card border border-atlas-border rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4">
        <div className="flex justify-between items-center">
          <h3 className="font-serif text-lg font-bold text-atlas-ivory">Create Personal Repertoire</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-atlas-ivory">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="text-xs font-mono text-atlas-goldDim block mb-1">Repertoire Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. White e4 Attack / Sicilian Najdorf"
              className="w-full px-3 py-2 bg-atlas-bg border border-atlas-border rounded-lg text-sm text-atlas-ivory focus:outline-none focus:border-atlas-gold"
            />
          </div>

          <div>
            <label className="text-xs font-mono text-atlas-goldDim block mb-1">Side</label>
            <div className="flex gap-2">
              {(['w', 'b'] as const).map((c) => (
                <button
                  key={c}
                  onClick={() => setColor(c)}
                  className={`flex-1 py-2 rounded-lg border text-xs font-semibold transition ${
                    color === c
                      ? 'bg-atlas-gold/15 border-atlas-gold/50 text-atlas-gold'
                      : 'bg-atlas-panel border-atlas-border text-gray-300'
                  }`}
                >
                  {c === 'w' ? 'White Repertoire' : 'Black Repertoire'}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-mono text-atlas-goldDim block mb-1">Opening Family (optional)</label>
            <input
              type="text"
              value={openingFamily}
              onChange={(e) => setOpeningFamily(e.target.value)}
              placeholder="e.g. Sicilian Defence, Italian Game"
              className="w-full px-3 py-2 bg-atlas-bg border border-atlas-border rounded-lg text-xs text-atlas-ivory focus:outline-none focus:border-atlas-gold"
            />
          </div>

          <div>
            <label className="text-xs font-mono text-atlas-goldDim block mb-1">Notes / Overview</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              placeholder="Goals or themes for this system..."
              className="w-full px-3 py-2 bg-atlas-bg border border-atlas-border rounded-lg text-xs text-atlas-ivory focus:outline-none focus:border-atlas-gold resize-none"
            />
          </div>
        </div>

        <div className="flex gap-3 pt-1">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl border border-atlas-border text-xs font-semibold text-gray-300 hover:bg-atlas-hover"
          >
            Cancel
          </button>
          <button
            onClick={handleCreate}
            disabled={!title.trim()}
            className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-atlas-gold to-amber-500 text-atlas-bg text-xs font-bold disabled:opacity-40"
          >
            Create Repertoire
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── Add / Edit Line Modal ───────────────────────────────────────────────────

const AddLineDialog: React.FC<{
  repertoire: RepertoireEntry;
  initialLine?: RepertoireLine | null;
  onClose: () => void;
  onSave: (
    name: string,
    moves: string[],
    notes?: string,
    tags?: string[]
  ) => void;
}> = ({ repertoire, initialLine, onClose, onSave }) => {
  const [name, setName] = useState(initialLine?.name ?? '');
  const [movesText, setMovesText] = useState(initialLine?.moves.join(' ') ?? '');
  const [notes, setNotes] = useState(initialLine?.personalNotes ?? '');
  const [tagsText, setTagsText] = useState(initialLine?.tags.join(', ') ?? '');
  const [error, setError] = useState('');

  const handleSave = () => {
    if (!name.trim()) {
      setError('Please enter a line name.');
      return;
    }
    const cleanedTokens = movesText
      .replace(/\d+\.+/g, ' ')
      .trim()
      .split(/\s+/)
      .filter(Boolean);

    if (cleanedTokens.length === 0) {
      setError('Enter at least one SAN move.');
      return;
    }

    const chess = new Chess(initialLine?.startingFen || repertoire.startingFen || STANDARD_STARTING_FEN);
    const normalized: string[] = [];
    for (const san of cleanedTokens) {
      try {
        const res = chess.move(san);
        if (!res) {
          setError(`Illegal move: ${san}`);
          return;
        }
        normalized.push(res.san);
      } catch {
        setError(`Illegal move: ${san}`);
        return;
      }
    }

    const tags = tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    onSave(name.trim(), normalized, notes.trim() || undefined, tags);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="bg-atlas-card border border-atlas-border rounded-2xl p-6 max-w-lg w-full shadow-2xl space-y-4">
        <div className="flex justify-between items-center">
          <h3 className="font-serif text-lg font-bold text-atlas-ivory">
            {initialLine ? 'Edit Opening Line' : 'Add Custom Line'}
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-atlas-ivory">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="text-xs font-mono text-atlas-goldDim block mb-1">Line Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Giuoco Piano — Main c3 d4 Plan"
              className="w-full px-3 py-2 bg-atlas-bg border border-atlas-border rounded-lg text-sm text-atlas-ivory focus:outline-none focus:border-atlas-gold"
            />
          </div>

          <div>
            <label className="text-xs font-mono text-atlas-goldDim block mb-1">
              Moves (SAN, move numbers optional)
            </label>
            <input
              type="text"
              value={movesText}
              onChange={(e) => {
                setMovesText(e.target.value);
                setError('');
              }}
              placeholder="e.g. 1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5"
              className="w-full px-3 py-2 bg-atlas-bg border border-atlas-border rounded-lg text-xs font-mono text-atlas-ivory focus:outline-none focus:border-atlas-gold"
            />
          </div>

          <div>
            <label className="text-xs font-mono text-atlas-goldDim block mb-1">Personal Notes</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              placeholder="Key ideas, pawn breaks, or pitfalls to remember..."
              className="w-full px-3 py-2 bg-atlas-bg border border-atlas-border rounded-lg text-xs text-atlas-ivory focus:outline-none focus:border-atlas-gold resize-none"
            />
          </div>

          <div>
            <label className="text-xs font-mono text-atlas-goldDim block mb-1">Tags (comma-separated)</label>
            <input
              type="text"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="sharp, central-control, C50"
              className="w-full px-3 py-2 bg-atlas-bg border border-atlas-border rounded-lg text-xs text-atlas-ivory focus:outline-none focus:border-atlas-gold"
            />
          </div>

          {error && <p className="text-xs text-red-400">{error}</p>}
        </div>

        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl border border-atlas-border text-xs font-semibold text-gray-300"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-atlas-gold to-amber-500 text-atlas-bg text-xs font-bold"
          >
            {initialLine ? 'Save Changes' : 'Save Line'}
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── Interactive Board Repertoire Training Mode ──────────────────────────────

const InteractiveTrainingPanel: React.FC<{
  repertoire: RepertoireEntry;
  dueLines: RepertoireLine[];
  onRecordReview: (lineId: string, wasCorrect: boolean) => void;
  onExit: () => void;
}> = ({ repertoire, dueLines, onRecordReview, onExit }) => {
  const trainController = sessionManager.getSession('repertoire-training');
  const linesToTrain = dueLines.length > 0 ? dueLines : repertoire.lines;
  const [lineIdx, setLineIdx] = useState(0);
  const [plyIdx, setPlyIdx] = useState(0);
  const [feedback, setFeedback] = useState<{ type: 'info' | 'correct' | 'error'; text: string }>({
    type: 'info',
    text: 'Play your repertoire moves directly on the chessboard.',
  });
  const [lineMistakes, setLineMistakes] = useState(0);
  const [completedCount, setCompletedCount] = useState(0);

  const isProgrammaticRef = useRef(false);
  const processedFenRef = useRef(STANDARD_STARTING_FEN);
  const plyRef = useRef(0);

  const currentLine = linesToTrain[lineIdx];

  const setupLineOnBoard = (line: RepertoireLine) => {
    isProgrammaticRef.current = true;
    const startFen = line.startingFen || STANDARD_STARTING_FEN;
    trainController.loadFen(startFen, false);
    trainController.setOrientation(repertoire.color === 'w' ? 'white' : 'black');
    trainController.setInteractiveColor(repertoire.color);
    trainController.setInteractionLocked(false);
    sessionManager.setActiveSession('repertoire-training');

    let nextPly = 0;
    const startTurn = startFen.includes(' b ') ? 'b' : 'w';
    // If repertoire color is opponent-to-move first (e.g. Black repertoire from standard start), play White's opening move automatically
    if (startTurn !== repertoire.color && line.moves.length > 0) {
      trainController.makeSanMove(line.moves[0], false);
      nextPly = 1;
    }

    plyRef.current = nextPly;
    setPlyIdx(nextPly);
    setLineMistakes(0);
    processedFenRef.current = trainController.getState().fen;
    isProgrammaticRef.current = false;

    setFeedback({
      type: 'info',
      text:
        nextPly >= line.moves.length
          ? 'Line already complete.'
          : `Find your repertoire move #${nextPly + 1} for ${repertoire.color === 'w' ? 'White' : 'Black'}.`,
    });
  };

  useEffect(() => {
    if (currentLine) {
      setupLineOnBoard(currentLine);
    }
    return () => {
      trainController.setInteractiveColor(null);
      trainController.setInteractionLocked(false);
    };
  }, [lineIdx]);

  // Listen to player moves on 'repertoire-training' controller without mutating source repertoire
  useEffect(() => {
    if (!currentLine) return;
    const unsub = trainController.subscribe((state) => {
      if (isProgrammaticRef.current) return;
      if (state.fen === processedFenRef.current) return;
      if (state.historySan.length === 0) return;

      // Wait for move away from player's color
      if (state.turn === repertoire.color && !state.isGameOver) return;

      const playedSan = state.historySan[state.historySan.length - 1];
      const expectedSan = currentLine.moves[plyRef.current];
      if (!playedSan || !expectedSan) return;

      if (playedSan.replace(/[+#?!]+$/g, '') === expectedSan.replace(/[+#?!]+$/g, '')) {
        processedFenRef.current = state.fen;
        const note = currentLine.moveAnnotations?.[plyRef.current];
        let nextPly = plyRef.current + 1;

        if (nextPly >= currentLine.moves.length) {
          audioManager.play('success');
          onRecordReview(currentLine.id, lineMistakes === 0);
          setCompletedCount((c) => c + 1);
          plyRef.current = nextPly;
          setPlyIdx(nextPly);
          trainController.setInteractionLocked(true);
          setFeedback({
            type: 'correct',
            text: `Line "${currentLine.name}" recalled cleanly!${note ? ` Note: ${note}` : ''}`,
          });
          return;
        }

        // Play opponent response automatically
        const oppMove = currentLine.moves[nextPly];
        setFeedback({
          type: 'correct',
          text: `Correct (${playedSan})!${note ? ` ${note}` : ''} Opponent responds ${oppMove}...`,
        });

        trainController.setInteractionLocked(true);
        setTimeout(() => {
          isProgrammaticRef.current = true;
          trainController.makeSanMove(oppMove, true);
          processedFenRef.current = trainController.getState().fen;
          nextPly += 1;
          plyRef.current = nextPly;
          setPlyIdx(nextPly);
          isProgrammaticRef.current = false;

          if (nextPly >= currentLine.moves.length) {
            audioManager.play('success');
            onRecordReview(currentLine.id, lineMistakes === 0);
            learningReviewService.recordOutcome(
              'repertoire',
              currentLine.id,
              lineMistakes === 0 ? 'correct-independent' : 'partial'
            );
            dailyStudyPlannerService.recordStudyEvent({
              type: 'repertoire-drilled',
              lineId: currentLine.id,
            });
            setCompletedCount((c) => c + 1);
            trainController.setInteractionLocked(true);
            setFeedback({
              type: 'correct',
              text: `Line "${currentLine.name}" complete!`,
            });
          } else {
            trainController.setInteractionLocked(false);
          }
        }, 450);
      } else {
        audioManager.play('failure');
        setLineMistakes((m) => m + 1);
        setFeedback({
          type: 'error',
          text: `Played ${playedSan}, but your repertoire expects ${expectedSan}. Try again!`,
        });
        setTimeout(() => {
          isProgrammaticRef.current = true;
          trainController.undo(false);
          processedFenRef.current = trainController.getState().fen;
          isProgrammaticRef.current = false;
        }, 380);
      }
    });

    return unsub;
  }, [currentLine, lineMistakes, repertoire.color, onRecordReview, trainController]);

  if (!currentLine) {
    return (
      <div className="rounded-xl bg-atlas-card border border-atlas-border p-8 text-center space-y-4">
        <div className="text-4xl">🎓</div>
        <h3 className="font-serif text-xl font-bold text-atlas-ivory">All Lines Trained!</h3>
        <p className="text-xs text-gray-400">Add lines to this repertoire or review scheduled lines later.</p>
        <button onClick={onExit} className="px-5 py-2 rounded-xl bg-atlas-gold text-atlas-bg text-xs font-bold">
          Back to Repertoire Studio
        </button>
      </div>
    );
  }

  const lineDone = plyIdx >= currentLine.moves.length;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <div className="lg:col-span-7 flex flex-col items-center space-y-3">
        <PhaserGameContainer className="w-full" />
        <div
          className={`w-full max-w-[620px] p-3.5 rounded-xl border text-xs leading-relaxed ${
            feedback.type === 'correct'
              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
              : feedback.type === 'error'
              ? 'bg-red-500/15 border-red-500/40 text-red-200'
              : 'bg-atlas-panel border-atlas-border text-gray-300'
          }`}
        >
          {feedback.text}
        </div>
      </div>

      <div className="lg:col-span-5 rounded-xl bg-atlas-card border border-atlas-border p-5 space-y-4 shadow-xl">
        <div className="flex items-center justify-between pb-3 border-b border-atlas-border">
          <div>
            <span className="text-[10px] font-mono uppercase text-emerald-400">
              Interactive Recall Mode · Session Isolated
            </span>
            <h3 className="font-serif text-lg font-bold text-atlas-ivory">{currentLine.name}</h3>
          </div>
          <button
            onClick={onExit}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-atlas-border text-xs text-gray-300 hover:text-atlas-ivory"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Exit
          </button>
        </div>

        <div className="p-3 rounded-lg bg-atlas-panel border border-atlas-border space-y-1.5 text-xs">
          <div className="flex justify-between text-gray-400">
            <span>Progress in Line</span>
            <span className="font-mono text-atlas-ivory">
              {plyIdx} / {currentLine.moves.length} ply
            </span>
          </div>
          <div className="font-mono text-atlas-gold pt-1">
            {plyIdx > 0 ? currentLine.moves.slice(0, plyIdx).join(' ') : '(Starting position)'}
          </div>
        </div>

        {currentLine.personalNotes && (
          <div className="p-3 rounded-lg bg-atlas-bg border border-atlas-border text-xs text-gray-400">
            <span className="text-atlas-gold font-semibold block mb-0.5">Study Note:</span>
            {currentLine.personalNotes}
          </div>
        )}

        <div className="flex items-center justify-between text-xs text-gray-400 font-mono">
          <span>Line {lineIdx + 1} of {linesToTrain.length}</span>
          <span>Completed: {completedCount}</span>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => setupLineOnBoard(currentLine)}
            className="flex-1 py-2.5 rounded-xl border border-atlas-border text-xs font-semibold text-gray-300 hover:bg-atlas-hover"
          >
            Retry Line
          </button>
          <button
            onClick={() => {
              if (lineIdx + 1 < linesToTrain.length) {
                setLineIdx((i) => i + 1);
              } else {
                onExit();
              }
            }}
            className={`flex-1 py-2.5 rounded-xl text-xs font-bold ${
              lineDone
                ? 'bg-gradient-to-r from-emerald-500 to-emerald-600 text-white'
                : 'bg-atlas-gold text-atlas-bg'
            }`}
          >
            {lineIdx + 1 < linesToTrain.length ? 'Next Line →' : 'Finish Training'}
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── Main RepertoireView ─────────────────────────────────────────────────────

export const RepertoireView: React.FC = () => {
  const {
    repertoires,
    create,
    rename,
    remove,
    addLine,
    addOpeningVariation,
    updateLine,
    togglePreferredLine,
    addBranch,
    deleteLine,
    exportPgn,
    importPgn,
    exportJson,
    importJson,
    recordReview,
  } = useRepertoire();

  const openingController = sessionManager.getSession('opening');
  useChessState(openingController);

  const [colorFilter, setColorFilter] = useState<'all' | 'w' | 'b'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(() => repertoires[0]?.id ?? null);
  const [showCreate, setShowCreate] = useState(false);
  const [editingLine, setEditingLine] = useState<RepertoireLine | null>(null);
  const [showAddLine, setShowAddLine] = useState(false);
  const [showOpeningImport, setShowOpeningImport] = useState(false);
  const [isTraining, setIsTraining] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const filteredReps = repertoires.filter((r) => colorFilter === 'all' || r.color === colorFilter);
  const selected = repertoires.find((r) => r.id === selectedId) ?? filteredReps[0] ?? null;

  const filteredLines = (selected?.lines ?? []).filter((line) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      line.name.toLowerCase().includes(q) ||
      line.moves.join(' ').toLowerCase().includes(q) ||
      (line.personalNotes && line.personalNotes.toLowerCase().includes(q)) ||
      line.tags.some((t) => t.toLowerCase().includes(q))
    );
  });

  const downloadFile = (filename: string, content: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportPgn = (id: string) => {
    const pgn = exportPgn(id);
    if (!pgn) return;
    downloadFile(`repertoire-${id}.pgn`, pgn, 'text/plain');
  };

  const handleExportJson = (id?: string) => {
    const json = exportJson(id);
    if (!json) return;
    downloadFile(`chess-atlas-repertoire${id ? `-${id}` : ''}.json`, json, 'application/json');
  };

  const handleImportPgn = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!selected) return;
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const pgn = String(ev.target?.result ?? '');
      const res = importPgn(selected.id, pgn);
      if (res.imported > 0) {
        setStatusMessage({ type: 'ok', text: `Imported ${res.imported} line(s) from PGN.` });
      } else {
        setStatusMessage({ type: 'err', text: res.errors[0] || 'No valid PGN games found.' });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const raw = String(ev.target?.result ?? '');
      const res = importJson(raw);
      if (res.importedCount > 0) {
        setStatusMessage({ type: 'ok', text: `Imported ${res.importedCount} validated repertoire(s) from JSON.` });
      } else {
        setStatusMessage({ type: 'err', text: res.errors[0] || 'JSON validation failed.' });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handlePreviewLine = (line: RepertoireLine) => {
    const ctrl = sessionManager.getSession('opening');
    ctrl.loadFen(line.startingFen || STANDARD_STARTING_FEN, false);
    for (const san of line.moves) {
      ctrl.makeSanMove(san, false);
    }
    ctrl.setOrientation(selected?.color === 'b' ? 'black' : 'white');
    sessionManager.setActiveSession('opening');
    setStatusMessage({ type: 'ok', text: `Loaded "${line.name}" onto Opening Explorer board.` });
  };

  const handleQuickAddBranch = (line: RepertoireLine) => {
    if (!selected || line.moves.length === 0) return;
    const plyInput = window.prompt(
      `Enter 0-based ply index to branch from (0 to ${line.moves.length}):`,
      String(Math.min(2, line.moves.length))
    );
    if (plyInput === null) return;
    const branchPly = Number(plyInput);
    const branchMovesText = window.prompt('Enter continuation SAN moves for branch (space-separated):');
    if (!branchMovesText) return;
    const res = addBranch(
      selected.id,
      line.id,
      `Branch @ ply ${branchPly + 1}`,
      branchPly,
      branchMovesText.trim().split(/\s+/)
    );
    setStatusMessage(
      res
        ? { type: 'ok', text: `Added branch "${res.name}" (${res.moves.join(' ')}).` }
        : { type: 'err', text: 'Invalid branch ply or illegal chess move.' }
    );
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-atlas-border">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-emerald-400 mb-1">
            <Layers className="w-4 h-4" />
            <span>PERSONAL REPERTOIRE BUILDER · SPACED REPETITION</span>
          </div>
          <h1 className="font-serif text-2xl font-bold text-atlas-ivory">My Opening Systems</h1>
          <p className="text-xs text-gray-400 mt-1">
            Build separate White & Black repertoires, import Opening Kingdom lines or PGN/JSON files, and drill lines on the board.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-atlas-border bg-atlas-panel text-xs font-medium text-gray-300 hover:bg-atlas-hover cursor-pointer transition">
            <FileJson className="w-3.5 h-3.5 text-atlas-gold" />
            <span>Import JSON</span>
            <input type="file" accept=".json" className="hidden" onChange={handleImportJson} />
          </label>

          {repertoires.length > 0 && (
            <button
              onClick={() => handleExportJson()}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-atlas-border bg-atlas-panel text-xs font-medium text-gray-300 hover:bg-atlas-hover transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Backup JSON</span>
            </button>
          )}

          <button
            onClick={() => setShowCreate(true)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-700 text-white text-xs font-bold hover:brightness-110 transition shadow-lg shadow-emerald-900/30"
          >
            <Plus className="w-4 h-4" />
            <span>New Repertoire</span>
          </button>
        </div>
      </div>

      {statusMessage && (
        <div
          className={`p-3 rounded-xl border text-xs flex items-center justify-between ${
            statusMessage.type === 'ok'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-red-500/10 border-red-500/30 text-red-300'
          }`}
        >
          <span>{statusMessage.text}</span>
          <button onClick={() => setStatusMessage(null)} className="text-current opacity-70 hover:opacity-100">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {isTraining && selected ? (
        <InteractiveTrainingPanel
          repertoire={selected}
          dueLines={repertoireService.getDueLines(selected.id)}
          onRecordReview={recordReview}
          onExit={() => setIsTraining(false)}
        />
      ) : repertoires.length === 0 ? (
        <div className="rounded-2xl bg-atlas-card border border-atlas-border text-center py-16 px-6 space-y-4">
          <BookOpen className="w-12 h-12 text-emerald-400/60 mx-auto" />
          <h3 className="font-serif text-lg font-bold text-atlas-ivory">Build Your Personal Repertoire</h3>
          <p className="text-xs text-gray-400 max-w-md mx-auto leading-relaxed">
            Create dedicated White and Black repertoires, pull verified theory from the Opening Kingdom, or import PGN/JSON files.
          </p>
          <button
            onClick={() => setShowCreate(true)}
            className="px-5 py-2.5 rounded-xl bg-atlas-gold text-atlas-bg text-xs font-bold"
          >
            Create First Repertoire
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left — Repertoire Selector & White/Black filter (4 cols) */}
          <div className="lg:col-span-4 space-y-3">
            <div className="flex gap-1.5">
              {(['all', 'w', 'b'] as const).map((c) => (
                <button
                  key={c}
                  onClick={() => setColorFilter(c)}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border transition ${
                    colorFilter === c
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                      : 'bg-atlas-panel border-atlas-border text-gray-400'
                  }`}
                >
                  {c === 'all' ? 'All' : c === 'w' ? 'White' : 'Black'}
                </button>
              ))}
            </div>

            {filteredReps.map((rep) => {
              const dueCount = repertoireService.getDueLines(rep.id).length;
              return (
                <button
                  key={rep.id}
                  onClick={() => setSelectedId(rep.id)}
                  className={`w-full text-left p-4 rounded-xl border transition-all ${
                    selected?.id === rep.id
                      ? 'bg-atlas-card border-emerald-500/50 ring-1 ring-emerald-500/20'
                      : 'bg-atlas-panel/70 border-atlas-border hover:bg-atlas-card'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-serif text-sm font-bold text-atlas-ivory">{rep.title}</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-atlas-panel border border-atlas-border text-gray-300">
                      {rep.color === 'w' ? 'White' : 'Black'}
                    </span>
                  </div>
                  {rep.openingFamily && (
                    <div className="text-[11px] text-atlas-goldDim mb-1">{rep.openingFamily}</div>
                  )}
                  {rep.description && (
                    <p className="text-xs text-gray-400 line-clamp-2 mb-2">{rep.description}</p>
                  )}
                  <div className="flex items-center justify-between text-[11px] text-gray-500 font-mono">
                    <span>{rep.lines.length} lines</span>
                    {dueCount > 0 && (
                      <span className="flex items-center gap-1 text-amber-400 font-semibold">
                        <Clock className="w-3 h-3" /> {dueCount} due
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right — Selected Repertoire Studio (8 cols) */}
          {selected && (
            <div className="lg:col-span-8 space-y-4">
              <div className="rounded-xl bg-atlas-card border border-atlas-border p-5 space-y-4 shadow-xl">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-atlas-border">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="font-serif text-xl font-bold text-atlas-ivory">{selected.title}</h2>
                      <button
                        onClick={() => {
                          const nextTitle = window.prompt('Rename repertoire:', selected.title);
                          if (nextTitle && nextTitle.trim()) rename(selected.id, nextTitle);
                        }}
                        title="Rename repertoire"
                        className="p-1 rounded text-gray-400 hover:text-atlas-gold"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {selected.color === 'w' ? 'White' : 'Black'} Repertoire · {selected.lines.length} lines
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => setIsTraining(true)}
                      disabled={selected.lines.length === 0}
                      className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/30 disabled:opacity-40"
                    >
                      <Brain className="w-3.5 h-3.5" />
                      <span>Train Recall</span>
                    </button>

                    <button
                      onClick={() => handleExportPgn(selected.id)}
                      className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-atlas-border text-xs font-medium text-gray-300 hover:bg-atlas-hover"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Export PGN</span>
                    </button>

                    <label className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-atlas-border text-xs font-medium text-gray-300 hover:bg-atlas-hover cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Import PGN</span>
                      <input type="file" accept=".pgn,.txt" className="hidden" onChange={handleImportPgn} />
                    </label>

                    <button
                      onClick={() => handleExportJson(selected.id)}
                      className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-atlas-border text-xs font-medium text-gray-300 hover:bg-atlas-hover"
                    >
                      <FileJson className="w-3.5 h-3.5" />
                      <span>JSON</span>
                    </button>

                    <button
                      onClick={() => {
                        remove(selected.id);
                        setSelectedId(null);
                      }}
                      title="Delete repertoire"
                      className="flex items-center gap-1 px-2.5 py-2 rounded-lg border border-red-500/30 text-xs text-red-400 hover:bg-red-500/10"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Line Search + Add Actions */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search lines, moves, tags, or notes..."
                      className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-atlas-bg border border-atlas-border text-xs text-atlas-ivory focus:outline-none focus:border-atlas-gold"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setShowOpeningImport((v) => !v)}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-atlas-border bg-atlas-panel text-xs text-gray-300 hover:text-atlas-gold"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>From Theory</span>
                    </button>
                    <button
                      onClick={() => {
                        setEditingLine(null);
                        setShowAddLine(true);
                      }}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-atlas-gold/15 border border-atlas-gold/40 text-xs font-semibold text-atlas-gold hover:bg-atlas-gold/25"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Custom Line</span>
                    </button>
                  </div>
                </div>

                {/* Quick Import from Opening Kingdom */}
                {showOpeningImport && (
                  <div className="p-3 rounded-xl bg-atlas-panel border border-atlas-border space-y-2">
                    <div className="flex items-center justify-between text-xs font-mono text-atlas-gold">
                      <span>Add Verified Variation from Opening Kingdom</span>
                      <button onClick={() => setShowOpeningImport(false)} className="text-gray-400">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="max-h-44 overflow-y-auto space-y-1.5">
                      {VERIFIED_OPENINGS.map((op) =>
                        op.variations.map((v) => (
                          <div
                            key={v.id}
                            className="flex items-center justify-between px-3 py-1.5 rounded bg-atlas-bg border border-atlas-border/80 text-xs"
                          >
                            <span className="truncate text-gray-200">
                              <strong className="text-atlas-gold">{op.name}</strong> · {v.name} ({v.eco})
                            </span>
                            <button
                              onClick={() => {
                                addOpeningVariation(selected.id, op, v);
                                setStatusMessage({
                                  type: 'ok',
                                  text: `Added "${op.name}: ${v.name}" to repertoire.`,
                                });
                              }}
                              className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-semibold ml-2 shrink-0 hover:bg-emerald-500/30"
                            >
                              + Add
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {/* Saved Lines List */}
                <div className="space-y-2.5">
                  {filteredLines.length === 0 ? (
                    <div className="text-center py-8 text-gray-500 text-xs">
                      No matching lines. Add a custom line or pull a variation from Opening Kingdom!
                    </div>
                  ) : (
                    filteredLines.map((line) => {
                      const schedule = repertoireService.getOrCreateSchedule(line.id);
                      const isDue = new Date(schedule.nextReviewAt) <= new Date();
                      return (
                        <div
                          key={line.id}
                          className="p-3.5 rounded-xl bg-atlas-panel border border-atlas-border space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <button
                                onClick={() => togglePreferredLine(selected.id, line.id)}
                                title={line.isPreferred ? 'Preferred line' : 'Mark as preferred'}
                                className={`shrink-0 ${line.isPreferred ? 'text-amber-400' : 'text-gray-600 hover:text-amber-300'}`}
                              >
                                <Star className={`w-4 h-4 ${line.isPreferred ? 'fill-current' : ''}`} />
                              </button>
                              <span className="text-sm font-semibold text-atlas-ivory truncate">
                                {line.name}
                              </span>
                              {isDue && (
                                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-400">
                                  due
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                onClick={() => handlePreviewLine(line)}
                                title="Load onto Explorer board"
                                className="p-1.5 rounded border border-atlas-border text-gray-400 hover:text-atlas-ivory"
                              >
                                <Play className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleQuickAddBranch(line)}
                                title="Add variation branch"
                                className="p-1.5 rounded border border-atlas-border text-gray-400 hover:text-indigo-300"
                              >
                                <GitBranch className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => {
                                  setEditingLine(line);
                                  setShowAddLine(true);
                                }}
                                title="Edit line & notes"
                                className="p-1.5 rounded border border-atlas-border text-gray-400 hover:text-atlas-gold"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => deleteLine(selected.id, line.id)}
                                title="Delete line"
                                className="p-1.5 rounded border border-red-500/20 text-red-400 hover:bg-red-500/10"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          <div className="text-xs font-mono text-gray-300 leading-relaxed">
                            {line.moves.join(' ')}
                          </div>

                          {line.branches && line.branches.length > 0 && (
                            <div className="pl-3 border-l-2 border-indigo-500/40 space-y-1">
                              {line.branches.map((br) => (
                                <div key={br.id} className="text-[11px] font-mono text-indigo-300">
                                  Branch @{br.branchAtPly + 1}: {br.moves.join(' ')}
                                </div>
                              ))}
                            </div>
                          )}

                          {line.personalNotes && (
                            <p className="text-[11px] text-gray-400 italic">{line.personalNotes}</p>
                          )}

                          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-gray-500 pt-1 border-t border-atlas-border/50">
                            <span>
                              {line.moves.length} moves · {Math.round(schedule.successRate * 100)}% recall ·{' '}
                              {schedule.attempts} attempts · next {schedule.intervalDays}d
                            </span>
                            {line.tags.length > 0 && (
                              <div className="flex gap-1">
                                {line.tags.map((t) => (
                                  <span
                                    key={t}
                                    className="px-1.5 py-0.5 rounded bg-atlas-bg border border-atlas-border text-gray-400"
                                  >
                                    #{t}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {showCreate && (
        <CreateRepertoireDialog
          onClose={() => setShowCreate(false)}
          onCreate={(title, color, description, family) => {
            const rep = create(title, color, { description, openingFamily: family });
            setSelectedId(rep.id);
          }}
        />
      )}

      {showAddLine && selected && (
        <AddLineDialog
          repertoire={selected}
          initialLine={editingLine}
          onClose={() => {
            setShowAddLine(false);
            setEditingLine(null);
          }}
          onSave={(name, moves, notes, tags) => {
            if (editingLine) {
              updateLine(selected.id, editingLine.id, {
                name,
                moves,
                personalNotes: notes,
                tags,
              });
            } else {
              addLine(selected.id, name, moves, { personalNotes: notes, tags });
            }
          }}
        />
      )}
    </div>
  );
};
