// GameImportModal — Phase 4 Module A1
// Supports PGN text paste, single/multi-game PGN files, Chess.com/Lichess exports,
// validation preview with clear errors/warnings, and batch saving.

import React, { useState } from 'react';
import { Upload, FileText, X, CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import { GameImportService } from '../../services/analysis/GameImportService';
import { ImportedGame, PgnImportBatchPreview } from '../../types/analysis';

const SAMPLE_PGNS = {
  lichessSample: `[Event "Rated Rapid game"]
[Site "https://lichess.org/sample01"]
[Date "2026.02.14"]
[White "ClubPlayerA"]
[Black "TacticalBot"]
[Result "1-0"]
[WhiteElo "1480"]
[BlackElo "1510"]
[ECO "C50"]
[Opening "Italian Game"]
[TimeControl "600+0"]

1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. d3 Nf6 5. O-O d6 6. c3 a6 7. Bb3 Ba7 8. Nbd2 O-O 9. h3 h6 10. Re1 Re8 11. Nf1 Be6 12. Ng3 d5 13. exd5 Nxd5 14. Nxe5 Nxe5 15. Rxe5 Bxf2+ 16. Kxf2 Qf6+ 17. Qf3 Qxe5 18. d4 Qd6 19. Bxd5 Bxd5 20. Bf4 Bxf3 21. Bxd6 Bxg2 22. Kxg2 cxd6 1-0`,
  chesscomSample: `[Event "Live Chess"]
[Site "Chess.com"]
[Date "2026.03.08"]
[White "AtlasLearner"]
[Black "Opponent42"]
[Result "0-1"]
[WhiteElo "1290"]
[BlackElo "1340"]
[ECO "B01"]
[Opening "Scandinavian Defense"]
[TimeControl "300+3"]

1. e4 d5 { [%clk 0:05:00] } 2. exd5 Qxd5 { [%clk 0:04:58] } 3. Nc3 Qa5 4. d4 Nf6 5. Nf3 Bg4 6. h3 Bh5 7. g4 Bg6 8. Ne5 c6 9. h4 Nbd7 10. Nc4 Qc7 11. h5 Be4 12. Nxe4 Nxe4 13. Qf3 Ndf6 14. Bf4 Qd7 15. Ne5 Qxd4 16. c3 Qb6 17. O-O-O Qxf2 18. Qxf2 Nxf2 0-1`,
};

interface GameImportModalProps {
  onClose: () => void;
  onImported: (games: ImportedGame[]) => void;
}

export const GameImportModal: React.FC<GameImportModalProps> = ({ onClose, onImported }) => {
  const [pgnText, setPgnText] = useState('');
  const [preview, setPreview] = useState<PgnImportBatchPreview | null>(null);

  const handlePreview = (text: string) => {
    setPgnText(text);
    if (!text.trim()) {
      setPreview(null);
      return;
    }
    setPreview(GameImportService.previewImport(text));
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const content = String(ev.target?.result ?? '');
      handlePreview(content);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleCommitImport = () => {
    if (!preview || preview.validGames.length === 0) return;
    const saved = GameImportService.commitValidResults(preview.validGames);
    onImported(saved);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-fadeIn">
      <div className="bg-atlas-card border border-atlas-gold/40 rounded-2xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto space-y-5 shadow-2xl">
        <div className="flex items-center justify-between pb-3 border-b border-atlas-border">
          <div>
            <h2 className="font-serif text-xl font-bold text-atlas-ivory">
              Import Games (PGN)
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              Paste single or multi-game PGN text from Chess.com, Lichess, or upload a `.pgn` file.
            </p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-atlas-ivory">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* File & Sample controls */}
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-atlas-panel border border-atlas-border text-xs font-semibold text-atlas-ivory hover:border-atlas-gold/50 cursor-pointer transition">
            <Upload className="w-3.5 h-3.5 text-atlas-gold" />
            <span>Upload .pgn File</span>
            <input type="file" accept=".pgn,.txt" className="hidden" onChange={handleFileUpload} />
          </label>

          <button
            onClick={() => handlePreview(SAMPLE_PGNS.lichessSample)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-atlas-panel border border-atlas-border text-xs text-gray-300 hover:text-atlas-gold transition"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Load Sample (Lichess style)</span>
          </button>

          <button
            onClick={() => handlePreview(SAMPLE_PGNS.chesscomSample)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-atlas-panel border border-atlas-border text-xs text-gray-300 hover:text-atlas-gold transition"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Load Sample (Chess.com style)</span>
          </button>
        </div>

        {/* PGN Textarea */}
        <textarea
          value={pgnText}
          onChange={(e) => handlePreview(e.target.value)}
          rows={8}
          placeholder={`[Event "Rated Blitz game"]\n[White "Player1"]\n[Black "Player2"]\n[Result "1-0"]\n\n1. e4 e5 2. Nf3 Nc6 ...`}
          className="w-full p-3 rounded-xl bg-atlas-bg border border-atlas-border font-mono text-xs text-atlas-ivory placeholder-gray-600 focus:outline-none focus:border-atlas-gold"
        />

        {/* Import Validation Preview */}
        {preview && (
          <div className="space-y-3 p-4 rounded-xl bg-atlas-panel border border-atlas-border">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-atlas-goldDim uppercase">Import Validation Preview</span>
              <span className="text-gray-300">
                Detected: <strong>{preview.totalDetected}</strong> · Valid:{' '}
                <strong className="text-emerald-400">{preview.validGames.length}</strong> · Invalid:{' '}
                <strong className="text-red-400">{preview.invalidGames.length}</strong>
              </span>
            </div>

            {preview.validGames.map((res, idx) => (
              <div
                key={`valid-${idx}`}
                className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs space-y-1"
              >
                <div className="flex items-center justify-between text-emerald-300 font-semibold">
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {res.previewLabel}
                  </span>
                  <span className="font-mono text-[11px]">
                    {res.game?.totalPlies} ply · {res.game?.result}
                  </span>
                </div>
                {res.warnings.length > 0 && (
                  <div className="text-[11px] text-amber-300 flex items-start gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>{res.warnings.join(' ')}</span>
                  </div>
                )}
              </div>
            ))}

            {preview.invalidGames.map((res, idx) => (
              <div
                key={`invalid-${idx}`}
                className="p-2.5 rounded-lg bg-red-500/10 border border-red-500/30 text-xs space-y-1"
              >
                <div className="flex items-center gap-1.5 text-red-300 font-semibold">
                  <XCircle className="w-3.5 h-3.5" />
                  <span>{res.previewLabel || `Game #${idx + 1}`} — Rejected</span>
                </div>
                <p className="text-[11px] text-red-200 font-mono">{res.errors.join(' ')}</p>
              </div>
            ))}
          </div>
        )}

        <div className="flex gap-3 pt-2">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl border border-atlas-border text-xs font-semibold text-gray-300 hover:bg-atlas-hover transition"
          >
            Cancel
          </button>
          <button
            onClick={handleCommitImport}
            disabled={!preview || preview.validGames.length === 0}
            className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-atlas-gold to-amber-500 text-atlas-bg text-xs font-bold hover:brightness-110 transition disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Import {preview?.validGames.length ?? 0} Valid {preview?.validGames.length === 1 ? 'Game' : 'Games'}
          </button>
        </div>
      </div>
    </div>
  );
};
