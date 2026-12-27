import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Check,
  Compass,
  Cross,
  Eye,
  Flame,
  Flower2,
  Heart,
  Image as ImageIcon,
  Lightbulb,
  Moon,
  Puzzle,
  RotateCcw,
  Shield,
  Sparkles,
  Sun,
  Sword,
  X,
  Zap,
} from 'lucide-react';
import { ChapterPuzzle, EpistolaryClue } from '../game/chapters';
import {
  IllustrationInfo,
  JIGSAW_GRID_SIZE,
  JIGSAW_TILE_COUNT,
  countJigsawCorrect,
  createShuffledJigsaw,
  getChapterPuzzleArtwork,
  isJigsawSolved,
  swapJigsawTiles,
} from '../game/artwork';
import { getInspirationByEvent } from '../game/inspirations';
import { validatePuzzleAnswer } from '../game/rules';

interface PuzzleModalProps {
  open: boolean;
  chapterIndex: number;
  puzzle: ChapterPuzzle;
  clue?: EpistolaryClue | null;
  clueDiscovered?: boolean;
  customArtwork?: IllustrationInfo | null;
  onClose: () => void;
  onSolved: () => void;
}

function getSealIcon(label: string) {
  const s = label.toLowerCase();
  if (s.includes('luna')) return <Moon className="h-4 w-4 text-[#9cd4ff]" />;
  if (s.includes('cruz') || s.includes('hostia')) return <Cross className="h-4 w-4 text-[#f5cf87]" />;
  if (s.includes('rosa') || s.includes('ajo')) return <Flower2 className="h-4 w-4 text-[#f2848f]" />;
  if (s.includes('lobo')) return <Eye className="h-4 w-4 text-[#a994ff]" />;
  if (s.includes('cobre') || s.includes('ámbar') || s.includes('platino') || s.includes('bobina')) {
    return <Zap className="h-4 w-4 text-[#7fe3b6]" />;
  }
  if (s.includes('estaca') || s.includes('plata')) return <Sword className="h-4 w-4 text-[#d6e4f0]" />;
  if (s.includes('sangre')) return <Heart className="h-4 w-4 text-[#ef5d67]" />;
  if (s.includes('ceniza') || s.includes('sacrificio')) return <Flame className="h-4 w-4 text-[#ffab70]" />;
  if (s.includes('aurora')) return <Sun className="h-4 w-4 text-[#ffe082]" />;
  if (s.includes('compasión')) return <Sparkles className="h-4 w-4 text-[#80e5ff]" />;
  if (s.includes('ambición') || s.includes('plomo')) return <Shield className="h-4 w-4 text-[#9da4b0]" />;
  return <Compass className="h-4 w-4 text-[#d4af72]" />;
}

export const PuzzleModal: React.FC<PuzzleModalProps> = ({
  open,
  chapterIndex,
  puzzle,
  clue = null,
  clueDiscovered = false,
  customArtwork = null,
  onClose,
  onSolved,
}) => {
  const [mode, setMode] = useState<'jigsaw' | 'seals'>('jigsaw');
  const [viewStep, setViewStep] = useState<'read' | 'play'>(clue ? 'read' : 'play');

  // Visual 3×3 Click-to-Swap Jigsaw State (no tile numbering)
  const [shuffleSeed, setShuffleSeed] = useState(1);
  const [tiles, setTiles] = useState<number[]>(() => createShuffledJigsaw(1));
  const [pickedPos, setPickedPos] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const [showPreview, setShowPreview] = useState(false);
  const [jigsawSolved, setJigsawSolved] = useState(false);

  // Legacy Seal Riddle State (available via optional tab)
  const [selected, setSelected] = useState<number[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(clueDiscovered);

  useEffect(() => {
    if (open) {
      const nextSeed = chapterIndex * 7 + Math.floor(Date.now() % 97) + 1;
      setMode('jigsaw');
      setViewStep(clue ? 'read' : 'play');
      setShuffleSeed(nextSeed);
      setTiles(createShuffledJigsaw(nextSeed));
      setPickedPos(null);
      setMoves(0);
      setShowPreview(false);
      setJigsawSolved(false);
      setSelected([]);
      setFeedback(null);
      setShowHint(clueDiscovered);
    }
  }, [open, puzzle.id, chapterIndex, clueDiscovered, customArtwork?.src, clue?.id]);

  if (!open) return null;

  const artwork = customArtwork || getChapterPuzzleArtwork(chapterIndex);
  const correctCount = countJigsawCorrect(tiles);
  const totalSlots = puzzle.expectedIndices.length;
  const orderMatters = chapterIndex !== 1;
  const fallbackShortHint = puzzle.expectedIndices
    .map((idx) => puzzle.options[idx])
    .join(orderMatters ? ' → ' : ' + ');
  const conciseHint = puzzle.shortHint || fallbackShortHint;

  function handleTileClick(pos: number) {
    if (jigsawSolved) return;
    if (pickedPos === null) {
      setPickedPos(pos);
      return;
    }
    if (pickedPos === pos) {
      setPickedPos(null);
      return;
    }

    const nextTiles = swapJigsawTiles(tiles, pickedPos, pos);
    setTiles(nextTiles);
    setPickedPos(null);
    setMoves((m) => m + 1);

    if (isJigsawSolved(nextTiles)) {
      setJigsawSolved(true);
    }
  }

  function handleReshuffle() {
    const nextSeed = shuffleSeed + 11;
    setShuffleSeed(nextSeed);
    setTiles(createShuffledJigsaw(nextSeed));
    setPickedPos(null);
    setMoves(0);
    setJigsawSolved(false);
  }

  function toggleOption(idx: number) {
    setFeedback(null);
    if (selected.includes(idx)) {
      setSelected(selected.filter((x) => x !== idx));
      return;
    }
    if (selected.length >= totalSlots) return;
    setSelected([...selected, idx]);
  }

  function handleSubmitSeals() {
    if (validatePuzzleAnswer(chapterIndex, selected, puzzle.expectedIndices)) {
      setSelected([]);
      setFeedback(null);
      onSolved();
    } else {
      setShowHint(true);
      setFeedback(
        orderMatters
          ? 'Ese orden no encaja. Pulsa los sellos guiándote por la pista superior.'
          : 'Sobrecarga eléctrica. Elige únicamente las 3 bobinas indicadas arriba.',
      );
    }
  }

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/84 p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={puzzle.title}
    >
      <div className="flex max-h-[94vh] w-full max-w-2xl flex-col overflow-hidden rounded border border-[#b08d57]/65 bg-[#11131a] text-[#e6dfd5] shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-white/10 px-5 py-3.5">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 font-mono-tabular text-[10px] uppercase tracking-wider text-[#c99e52]">
              <ImageIcon className="h-3.5 w-3.5" />
              <span>
                {customArtwork
                  ? 'Rompecabezas del Diario Ilustrado'
                  : `Rompecabezas Visual · Nivel ${chapterIndex + 1}/4`}
              </span>
            </div>
            <h2 className="mt-0.5 truncate font-display text-lg sm:text-xl font-semibold text-[#f5efe6]">
              {customArtwork ? artwork.caption : puzzle.title}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Cerrar rompecabezas"
            onClick={onClose}
            className="rounded border border-white/15 p-1.5 text-[#b5ada0] hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mode Tabs (only for chapter altars, not standalone diary puzzles) */}
        {!customArtwork && (
          <div className="grid grid-cols-2 gap-1.5 border-b border-white/10 bg-[#141722] px-5 py-2">
            <button
              type="button"
              data-testid="puzzle-tab-jigsaw"
              onClick={() => setMode('jigsaw')}
              className={`inline-flex items-center justify-center gap-1.5 rounded border px-3 py-1.5 text-xs font-semibold transition-colors ${
                mode === 'jigsaw'
                  ? 'border-[#e5c17d] bg-[#2c2115] text-[#ffe9be]'
                  : 'border-white/10 bg-transparent text-[#b5ada0] hover:text-white'
              }`}
            >
              <ImageIcon className="h-3.5 w-3.5" />
              <span>Armar Imagen (3×3)</span>
            </button>
            <button
              type="button"
              data-testid="puzzle-tab-seals"
              onClick={() => setMode('seals')}
              className={`inline-flex items-center justify-center gap-1.5 rounded border px-3 py-1.5 text-xs font-semibold transition-colors ${
                mode === 'seals'
                  ? 'border-[#e5c17d] bg-[#2c2115] text-[#ffe9be]'
                  : 'border-white/10 bg-transparent text-[#b5ada0] hover:text-white'
              }`}
            >
              <Compass className="h-3.5 w-3.5" />
              <span>Acertijo de Sellos</span>
            </button>
          </div>
        )}

        <div className="gothic-scroll flex-1 overflow-y-auto px-5 py-4">
          {mode === 'jigsaw' ? (
            <div className="space-y-3">
              {/* Step switch between Reading Manuscript & Assembling Jigsaw */}
              {clue && !jigsawSolved && (
                <div className="grid grid-cols-2 gap-1.5 rounded border border-[#b08d57]/30 bg-[#15120e] p-1">
                  <button
                    type="button"
                    data-testid="puzzle-step-read-btn"
                    onClick={() => setViewStep('read')}
                    className={`inline-flex items-center justify-center gap-1.5 rounded px-3 py-1.5 text-xs font-semibold transition-colors ${
                      viewStep === 'read'
                        ? 'border border-[#e5c17d]/80 bg-[#2a2015] text-[#ffe9be]'
                        : 'border border-transparent text-[#b8ab96] hover:text-white'
                    }`}
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>1. Leer manuscrito</span>
                  </button>
                  <button
                    type="button"
                    data-testid="puzzle-step-play-btn"
                    onClick={() => setViewStep('play')}
                    className={`inline-flex items-center justify-center gap-1.5 rounded px-3 py-1.5 text-xs font-semibold transition-colors ${
                      viewStep === 'play'
                        ? 'border border-[#63f2cf]/75 bg-[#122e2b] text-[#cafff2]'
                        : 'border border-transparent text-[#b8ab96] hover:text-white'
                    }`}
                  >
                    <Puzzle className="h-3.5 w-3.5" />
                    <span>2. Armar rompecabezas</span>
                  </button>
                </div>
              )}

              {jigsawSolved ? (
                <div className="space-y-3.5" data-testid="puzzle-solved-panel">
                  <div className="overflow-hidden rounded-lg border-2 border-[#f5cf87] bg-black shadow-[0_0_32px_rgba(245,207,135,0.35)]">
                    <img
                      src={artwork.src}
                      alt={artwork.caption}
                      className="aspect-[16/9] w-full object-cover"
                    />
                    <div className="flex flex-wrap items-center justify-center gap-2 bg-[#231b0e] px-4 py-2 text-xs font-display font-semibold text-[#ffe6a3]">
                      <Sparkles className="h-4 w-4 text-[#ffd97d]" />
                      <span>¡Rompecabezas Completado en {moves} movimientos!</span>
                    </div>
                  </div>

                  {clue && (
                    <div className="space-y-2 rounded border border-[#b08d57]/45 bg-[#1c1610] p-4">
                      <div className="border-b border-[#b08d57]/20 pb-1.5">
                        <div className="font-mono-tabular text-[10px] uppercase tracking-wider text-[#c99e52]">
                          {clue.date} · {clue.location}
                        </div>
                        <h3 className="mt-0.5 font-display text-base font-semibold text-[#f7efe2]">
                          {clue.title}
                        </h3>
                        <div className="text-[11px] italic text-[#b8ab96]">Autor: {clue.author}</div>
                      </div>
                      <p className="text-sm leading-relaxed text-[#ece1ce]">{clue.excerpt}</p>
                      <div className="rounded border border-[#c99e52]/40 bg-[#271e14] px-3 py-2 text-xs leading-relaxed text-[#f5dda8]">
                        <strong className="font-semibold">Pista del manuscrito: </strong>
                        {clue.puzzleHint}
                      </div>
                    </div>
                  )}

                  <div className="rounded border border-[#5cc4ff]/45 bg-[#0f1a28] px-3.5 py-2.5 text-xs leading-relaxed text-[#dce9f7]">
                    <div className="flex items-center gap-1.5 font-mono-tabular text-[10px] uppercase tracking-wider text-[#72d4ff]">
                      <Sparkles className="h-3 w-3 text-[#f5cf87]" />
                      <span>Mensaje Luz 2027 · The Nocturnal Order</span>
                    </div>
                    <p className="mt-1">
                      {getInspirationByEvent('diary', chapterIndex * 2 + 1)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handleReshuffle}
                      className="inline-flex items-center gap-1.5 rounded border border-white/15 bg-[#171a24] px-3.5 py-2 text-xs text-[#e6dfd5] hover:bg-[#23283a]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Armar de nuevo</span>
                    </button>
                    <button
                      type="button"
                      data-testid="puzzle-finish-btn"
                      onClick={onSolved}
                      className="inline-flex items-center gap-1.5 rounded border border-[#f5cf87]/85 bg-[#7a2026] px-5 py-2 text-xs font-semibold text-[#fff5e0] transition-colors hover:bg-[#992a32]"
                    >
                      <Check className="h-4 w-4" />
                      <span>Reclamar Recompensa y Continuar</span>
                    </button>
                  </div>
                </div>
              ) : clue && viewStep === 'read' ? (
                <div className="space-y-3.5" data-testid="puzzle-manuscript-view">
                  <div className="space-y-3 rounded border border-[#b08d57]/50 bg-[#1c1610] p-4">
                    <div className="border-b border-[#b08d57]/25 pb-2">
                      <div className="flex items-center gap-1.5 font-mono-tabular text-[10px] uppercase tracking-wider text-[#c99e52]">
                        <BookOpen className="h-3.5 w-3.5" />
                        <span>Manuscrito Completo · Léelo antes de armar</span>
                      </div>
                      <h3 className="mt-1 font-display text-lg font-semibold text-[#f7efe2]">
                        {clue.title}
                      </h3>
                      <div className="text-xs italic text-[#b8ab96]">
                        {clue.author} · {clue.date} · {clue.location}
                      </div>
                    </div>

                    <p className="text-sm leading-relaxed text-[#ece1ce]">{clue.excerpt}</p>

                    <div className="rounded border border-[#c99e52]/45 bg-[#292016] p-3 text-xs leading-relaxed text-[#f5dda8]">
                      <strong className="font-semibold">Pista para el sello central: </strong>
                      {clue.puzzleHint}
                    </div>

                    <div className="rounded border border-[#5cc4ff]/45 bg-[#0f1a28] px-3.5 py-2.5 text-xs leading-relaxed text-[#dce9f7]">
                      <div className="flex items-center gap-1.5 font-mono-tabular text-[10px] uppercase tracking-wider text-[#72d4ff]">
                        <Sparkles className="h-3 w-3 text-[#f5cf87]" />
                        <span>Mensaje Luz 2027 · The Nocturnal Order</span>
                      </div>
                      <p className="mt-1">
                        {getInspirationByEvent('diary', chapterIndex * 2)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <span className="text-[11px] text-[#c5beb2]">
                      Tómate tu tiempo para leerlo. Cuando estés listo, comienza a armar la imagen.
                    </span>
                    <button
                      type="button"
                      data-testid="puzzle-start-jigsaw-btn"
                      onClick={() => setViewStep('play')}
                      className="inline-flex items-center gap-2 rounded border border-[#f5cf87]/85 bg-[#7a2026] px-5 py-2.5 text-xs font-semibold text-[#fff5e0] transition-colors hover:bg-[#992a32]"
                    >
                      <Puzzle className="h-4 w-4" />
                      <span>Comenzar a Armar el Rompecabezas</span>
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {/* Simple, zero-confusion instruction bar */}
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#d4af72]/35 bg-[#1b1610] px-3 py-2 text-xs">
                    <span className="text-[#f7dda2]">
                      {pickedPos !== null
                        ? 'Ahora toca otra pieza para intercambiarlas.'
                        : 'Toca una pieza y luego otra para intercambiarlas hasta armar la imagen.'}
                    </span>
                    <span
                      data-testid="jigsaw-progress"
                      className="font-mono-tabular font-semibold text-[#7fe3b6]"
                    >
                      Piezas bien: {correctCount}/{JIGSAW_TILE_COUNT}
                    </span>
                  </div>

                  {/* Helper buttons (no numbering!) */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        data-testid="jigsaw-preview-btn"
                        onClick={() => setShowPreview((v) => !v)}
                        className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                          showPreview
                            ? 'border-[#63f2cf] bg-[#133530] text-[#cafff2]'
                            : 'border-white/20 bg-[#171a24] text-[#d6cfc2] hover:bg-[#222736]'
                        }`}
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>{showPreview ? 'Ocultar guía' : 'Ver imagen guía'}</span>
                      </button>
                      {clue && (
                        <button
                          type="button"
                          onClick={() => setViewStep('read')}
                          className="inline-flex items-center gap-1.5 rounded border border-[#d4af72]/45 bg-[#221b13] px-2.5 py-1 text-[11px] font-medium text-[#ffe6b0] hover:bg-[#2f2519]"
                        >
                          <BookOpen className="h-3.5 w-3.5" />
                          <span>Leer manuscrito</span>
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-2 text-[11px] font-mono-tabular text-[#b5ada0]">
                      <span>Movs: {moves}</span>
                      <button
                        type="button"
                        onClick={handleReshuffle}
                        className="inline-flex items-center gap-1 rounded border border-white/15 bg-[#171a24] px-2.5 py-1 text-[#e6dfd5] hover:bg-[#23283a]"
                      >
                        <RotateCcw className="h-3 w-3" />
                        <span>Mezclar</span>
                      </button>
                    </div>
                  </div>

                  {/* Interactive 3×3 Click-to-Swap Jigsaw Board + optional side-by-side guide */}
                  <div
                    className={`flex items-start justify-center gap-3 ${
                      showPreview ? 'flex-col sm:flex-row' : ''
                    }`}
                  >
                    {showPreview && (
                      <div className="w-full shrink-0 overflow-hidden rounded border border-[#63f2cf]/50 bg-black p-1.5 sm:w-44">
                        <img
                          src={artwork.src}
                          alt={`Guía: ${artwork.caption}`}
                          className="aspect-[16/9] w-full rounded object-cover"
                        />
                        <div className="mt-1.5 text-center text-[10px] leading-tight text-[#9ee8d8]">
                          Guía: {artwork.caption}
                        </div>
                      </div>
                    )}

                    <div
                      data-testid="jigsaw-board"
                      className={`grid aspect-[16/9] w-full grid-cols-3 grid-rows-3 gap-1.5 rounded-lg border-2 border-[#b08d57]/60 bg-[#090a10] p-1.5 shadow-xl ${
                        showPreview ? 'max-w-[440px]' : 'mx-auto max-w-[560px]'
                      }`}
                    >
                      {tiles.map((pieceId, pos) => {
                        const srcCol = pieceId % JIGSAW_GRID_SIZE;
                        const srcRow = Math.floor(pieceId / JIGSAW_GRID_SIZE);
                        const bgX = (srcCol / (JIGSAW_GRID_SIZE - 1)) * 100;
                        const bgY = (srcRow / (JIGSAW_GRID_SIZE - 1)) * 100;
                        const isPicked = pickedPos === pos;
                        const isRightSpot = pieceId === pos;

                        return (
                          <button
                            key={pos}
                            type="button"
                            data-testid={`jigsaw-tile-${pos}`}
                            data-piece={pieceId}
                            onClick={() => handleTileClick(pos)}
                            className={`relative overflow-hidden rounded border-2 transition-transform cursor-pointer ${
                              isPicked
                                ? 'z-10 scale-[1.03] border-[#63f2cf] shadow-[0_0_18px_rgba(99,242,207,0.85)]'
                                : isRightSpot
                                  ? 'border-[#52ccb4]/85 hover:brightness-110'
                                  : 'border-[#b08d57]/35 hover:border-[#f5cf87] hover:brightness-110'
                            }`}
                            style={{
                              backgroundImage: `url("${artwork.src}")`,
                              backgroundSize: '300% 300%',
                              backgroundPosition: `${bgX}% ${bgY}%`,
                            }}
                          >
                            {isRightSpot && (
                              <span className="absolute right-1.5 top-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#134a3f]/90 text-[#7fe3b6] shadow">
                                <Check className="h-3 w-3" />
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <p className="text-center text-[11px] text-[#b5ada0]">
                    Las piezas con borde <strong className="text-[#7fe3b6]">verde (✓)</strong> ya están en su sitio correcto. Al terminar podrás leer el manuscrito completo y continuar cuando quieras.
                  </p>
                </>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {/* Visual Memory Hint Bar */}
              <div className="flex items-center justify-between gap-2 rounded border border-[#d4af72]/35 bg-[#1b1610] px-3 py-2 text-xs">
                {showHint ? (
                  <div className="flex items-center gap-2 text-[#f7dda2]">
                    <Lightbulb className="h-4 w-4 shrink-0 text-[#f5cf87]" />
                    <span>
                      <strong>{clueDiscovered ? 'Pista de tus diarios:' : 'Guía rápida:'}</strong>{' '}
                      {conciseHint}
                    </span>
                  </div>
                ) : (
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="text-[#c5beb2]">¿No recuerdas la combinación?</span>
                    <button
                      type="button"
                      data-testid="puzzle-show-hint-btn"
                      onClick={() => setShowHint(true)}
                      className="inline-flex items-center gap-1 rounded border border-[#d4af72]/50 bg-[#2a2015] px-2.5 py-1 text-[11px] font-medium text-[#f7dda2] hover:bg-[#382b1c]"
                    >
                      <Lightbulb className="h-3.5 w-3.5" />
                      <span>Ver pista</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Numbered Target Slots */}
              <div className="grid grid-cols-3 gap-2">
                {Array.from({ length: totalSlots }).map((_, slotIdx) => {
                  const optionIdx = selected[slotIdx];
                  const hasItem = optionIdx !== undefined;
                  return (
                    <button
                      key={slotIdx}
                      type="button"
                      disabled={!hasItem}
                      onClick={() => hasItem && toggleOption(optionIdx)}
                      className={`flex min-h-[46px] flex-col items-center justify-center rounded border px-2 py-1.5 text-center transition-colors ${
                        hasItem
                          ? 'border-[#d4af72] bg-[#241c13] text-[#fff2d6] hover:bg-[#2f2417]'
                          : 'border-dashed border-white/20 bg-[#141721] text-[#7f8794]'
                      }`}
                    >
                      <span className="font-mono-tabular text-[10px] uppercase tracking-wider text-[#c9a96e]">
                        {orderMatters ? `Sello ${slotIdx + 1}` : `Bobina ${slotIdx + 1}`}
                      </span>
                      <span className="mt-0.5 flex items-center gap-1 text-[11px] font-medium leading-tight">
                        {hasItem ? (
                          <>
                            {getSealIcon(puzzle.options[optionIdx])}
                            <span className="truncate">{puzzle.options[optionIdx]}</span>
                          </>
                        ) : (
                          <span>Vacío</span>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Symbol Picker Buttons */}
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {puzzle.options.map((opt, idx) => {
                  const orderPos = selected.indexOf(idx);
                  const isSel = orderPos !== -1;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => toggleOption(idx)}
                      className={`flex items-center justify-between gap-2 rounded border px-3 py-2.5 text-left text-xs font-medium transition-colors ${
                        isSel
                          ? 'border-[#d4af72] bg-[#2a2117] text-[#f7e7cc]'
                          : 'border-white/15 bg-[#171a24] text-[#cfc6b8] hover:border-white/35 hover:text-white'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        {getSealIcon(opt)}
                        <span>{opt}</span>
                      </span>
                      {isSel && (
                        <span className="font-mono-tabular text-[11px] font-bold text-[#e5c17d]">
                          #{orderPos + 1}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {feedback && (
                <div className="rounded border border-[#b5333c]/60 bg-[#2b1216] px-3 py-2 text-xs text-[#f5b5ba]">
                  {feedback}
                </div>
              )}

              <div className="flex items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setSelected([]);
                    setFeedback(null);
                  }}
                  className="inline-flex items-center gap-1.5 rounded border border-white/15 bg-[#171a24] px-3.5 py-2 text-xs text-[#cfc6b8] hover:bg-[#202432]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Limpiar</span>
                </button>

                <button
                  type="button"
                  disabled={selected.length !== totalSlots}
                  onClick={handleSubmitSeals}
                  className="rounded border border-[#d4af72]/70 bg-[#7a2026] px-5 py-2 text-xs font-semibold text-[#f7f1e8] hover:bg-[#932830] disabled:opacity-40"
                >
                  Encajar Sello
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
