import React, { useEffect, useState } from 'react';
import { BookOpen, Compass, Image as ImageIcon, Lock, Puzzle, Sparkles, X } from 'lucide-react';
import { ChapterConfig, EpistolaryClue } from '../game/chapters';
import { IllustrationInfo, getClueIllustration } from '../game/artwork';
import { getInspirationByEvent } from '../game/inspirations';

interface DiaryModalProps {
  open: boolean;
  chapter: ChapterConfig;
  initialClue: EpistolaryClue | null;
  collectedClues: string[];
  claimedBonusClues: string[];
  onClaimBonus: (clueId: string) => void;
  onOpenJigsaw?: (art: IllustrationInfo, clue?: EpistolaryClue) => void;
  onClose: () => void;
}

function describeLocationHint(x: number, z: number): string {
  const ew = x < -2 ? 'Ala Oeste' : x > 2 ? 'Ala Este' : 'Nave Central';
  const ns = z < -5 ? 'zona Norte' : z > 5 ? 'zona Sur' : 'patio medio';
  return `${ew} · ${ns}`;
}

export const DiaryModal: React.FC<DiaryModalProps> = ({
  open,
  chapter,
  initialClue,
  collectedClues,
  claimedBonusClues,
  onClaimBonus,
  onOpenJigsaw,
  onClose,
}) => {
  const [selectedId, setSelectedId] = useState<string>(
    initialClue?.id || chapter.clues[0]?.id || '',
  );

  useEffect(() => {
    if (initialClue) {
      setSelectedId(initialClue.id);
    } else if (open) {
      const firstUnlocked = chapter.clues.find((c) => collectedClues.includes(c.id));
      setSelectedId(firstUnlocked?.id || chapter.clues[0]?.id || '');
    }
  }, [open, initialClue, chapter.clues, collectedClues]);

  if (!open) return null;

  const selectedClueIndex = Math.max(
    0,
    chapter.clues.findIndex((c) => c.id === selectedId),
  );
  const selectedClue = chapter.clues[selectedClueIndex] || chapter.clues[0] || null;
  const isUnlocked = selectedClue ? collectedClues.includes(selectedClue.id) : false;
  const bonusClaimed = selectedClue ? claimedBonusClues.includes(selectedClue.id) : false;
  const art = selectedClue ? getClueIllustration(selectedClue.id, chapter.index) : null;
  const unlockedCount = chapter.clues.filter((c) => collectedClues.includes(c.id)).length;
  const wish2027 = getInspirationByEvent('diary', chapter.index * 2 + selectedClueIndex);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/84 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Diario y Códice Ilustrado"
    >
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded border border-[#b08d57]/60 bg-[#17130f] text-[#ece2d0] shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#b08d57]/25 px-6 py-4">
          <div>
            <div className="flex items-center gap-2 font-mono-tabular text-[11px] uppercase tracking-wider text-[#c99e52]">
              <BookOpen className="h-3.5 w-3.5" />
              <span>Diario Epistolar Ilustrado · Capítulo {chapter.roman}</span>
            </div>
            <h2 className="mt-0.5 font-display text-xl font-semibold text-[#f7efe2]">
              Archivo Secreto de Grabados y Cartas
            </h2>
          </div>
          <button
            type="button"
            aria-label="Cerrar diario"
            onClick={onClose}
            className="rounded border border-white/15 p-1.5 text-[#b5ada0] hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* How to discover hidden illustrations */}
        <div className="border-b border-[#b08d57]/20 bg-[#211a12] px-6 py-2 text-xs text-[#f2d9a7]">
          Cada página descubierta en los{' '}
          <strong className="text-[#ffe4a8]">atriles dorados [E]</strong> revela un{' '}
          <strong className="text-[#8ef0dc]">grabado ilustrado que puedes armar como rompecabezas 3×3</strong> y un mensaje de luz para el 2027.
        </div>

        <div className="gothic-scroll flex-1 overflow-y-auto px-6 py-4 space-y-4">
          {/* Clue Selector Tabs */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {chapter.clues.map((c, idx) => {
              const unlocked = collectedClues.includes(c.id);
              const active = selectedClue?.id === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  data-testid={`diary-tab-${c.id}`}
                  onClick={() => setSelectedId(c.id)}
                  className={`flex items-center justify-between gap-2 rounded border px-3 py-2 text-left text-xs transition-colors ${
                    active
                      ? 'border-[#e5c17d] bg-[#2a2117] text-[#fff3db]'
                      : unlocked
                        ? 'border-[#b08d57]/35 bg-[#1e1913] text-[#e6dbc8] hover:border-[#d4af72]'
                        : 'border-white/10 bg-[#141210] text-[#9c9284] hover:border-white/25'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-mono-tabular text-[10px] text-[#c99e52]">
                      Grabado {idx + 1} · {unlocked ? 'Revelado' : 'Sellado'}
                    </div>
                    <div className="truncate font-semibold">{c.title}</div>
                  </div>
                  {unlocked ? (
                    <ImageIcon className="h-4 w-4 shrink-0 text-[#f5cf87]" />
                  ) : (
                    <Lock className="h-4 w-4 shrink-0 text-[#787065]" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Active Clue Content or Mysterious Sealed Illustration Preview */}
          {selectedClue && isUnlocked && art ? (
            <div className="space-y-3.5 rounded border border-[#b08d57]/45 bg-[#1e1812] p-4">
              {/* Revealed Gothic Illustration Plate */}
              <div className="relative overflow-hidden rounded border border-[#d4af72]/60 bg-black shadow-xl">
                <img
                  src={art.src}
                  alt={art.caption}
                  data-testid="diary-revealed-image"
                  className="aspect-[16/9] w-full object-cover"
                />
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#d4af72]/40 bg-[#14100b]/95 px-3 py-2 text-[11px] text-[#ffe4a8]">
                  <span className="inline-flex items-center gap-1.5 font-display font-semibold">
                    <ImageIcon className="h-3.5 w-3.5 text-[#f5cf87]" />
                    <span>{art.caption}</span>
                  </span>
                  {onOpenJigsaw ? (
                    <button
                      type="button"
                      data-testid="diary-play-jigsaw-btn"
                      onClick={() => onOpenJigsaw(art, selectedClue)}
                      className="inline-flex items-center gap-1.5 rounded border border-[#f5cf87]/80 bg-[#7a2026] px-3 py-1 text-[11px] font-semibold text-[#fff5e0] transition-colors hover:bg-[#992a32]"
                    >
                      <Puzzle className="h-3.5 w-3.5" />
                      <span>¡Armar este Rompecabezas!</span>
                    </button>
                  ) : (
                    <span className="font-mono-tabular text-[10px] uppercase tracking-wider text-[#7fe3b6]">
                      Descubierto
                    </span>
                  )}
                </div>
              </div>

              <div className="border-b border-[#b08d57]/20 pb-2">
                <div className="font-mono-tabular text-[11px] text-[#c99e52]">
                  {selectedClue.date} · {selectedClue.location}
                </div>
                <h3 className="mt-0.5 font-display text-lg font-semibold text-[#f7efe2]">
                  {selectedClue.title}
                </h3>
                <div className="text-xs italic text-[#b8ab96]">Autor: {selectedClue.author}</div>
              </div>

              <p className="text-sm leading-relaxed text-[#ece1ce]">{selectedClue.excerpt}</p>

              <div className="rounded border border-[#c99e52]/45 bg-[#292016] p-3 text-xs leading-relaxed text-[#f5dda8]">
                <strong className="font-semibold">Pista para el sello central: </strong>
                {selectedClue.puzzleHint}
              </div>

              {/* Full uplifting 2027 message */}
              <div className="rounded border border-[#5cc4ff]/45 bg-[#0f1a28] px-3.5 py-2.5 text-xs leading-relaxed text-[#dce9f7]">
                <div className="flex items-center gap-1.5 font-mono-tabular text-[10px] uppercase tracking-wider text-[#72d4ff]">
                  <Sparkles className="h-3 w-3 text-[#f5cf87]" />
                  <span>Mensaje Luz 2027 · The Nocturnal Order</span>
                </div>
                <p className="mt-1">{wish2027}</p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <span className="text-[11px] text-[#a8c4e0]">
                  Asimilar este grabado fortalece tu mente contra las sombras.
                </span>
                <button
                  type="button"
                  disabled={bonusClaimed}
                  onClick={() => onClaimBonus(selectedClue.id)}
                  className={`inline-flex items-center gap-1.5 rounded border px-4 py-2 text-xs font-semibold transition-colors ${
                    bonusClaimed
                      ? 'border-[#52ccb4]/40 bg-[#132622] text-[#7fe3b6] cursor-default'
                      : 'border-[#5cc4ff]/70 bg-[#15283d] text-[#d6f0ff] hover:bg-[#1f3b59]'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>
                    {bonusClaimed
                      ? 'Lucidez Aplicada (+15 Cordura / +12 Volta)'
                      : 'Asimilar Grabado (+15 Cordura y +12 Volta)'}
                  </span>
                </button>
              </div>
            </div>
          ) : selectedClue && art ? (
            <div className="overflow-hidden rounded border border-dashed border-[#b08d57]/40 bg-[#161310]">
              <div className="relative h-44 overflow-hidden bg-black">
                <img
                  src={art.src}
                  alt="Grabado sellado"
                  className="h-full w-full scale-110 object-cover opacity-25 blur-md grayscale"
                />
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/45 p-4 text-center">
                  <Lock className="h-8 w-8 text-[#f5cf87]" />
                  <div className="font-display text-base font-semibold text-[#ffe6b0]">
                    Grabado Oculto — Aún Sellado
                  </div>
                  <div className="text-[11px] text-[#d6ccbc]">
                    Descúbrelo en el escenario para revelar esta ilustración y armarla como rompecabezas 3×3
                  </div>
                </div>
              </div>
              <div className="flex flex-col items-center gap-2 p-5 text-center">
                <Compass className="h-5 w-5 text-[#d4af72]" />
                <p className="max-w-md text-xs leading-relaxed text-[#cfc4b2]">
                  Busca el atril dorado de <strong>{selectedClue.title}</strong> en:{' '}
                  <strong className="text-[#ffe2a3]">
                    {describeLocationHint(selectedClue.x, selectedClue.z)}
                  </strong>{' '}
                  (x {selectedClue.x}, z {selectedClue.z}). Pulsa <strong>[E]</strong> al acercarte.
                </p>
              </div>
            </div>
          ) : null}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-white/10 px-6 py-3">
          <span className="font-mono-tabular text-[11px] text-[#a89e90]">
            Ilustraciones descubiertas: {unlockedCount} / {chapter.clues.length}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-[#d4af72]/60 bg-[#7a2026] px-5 py-2 text-xs font-semibold text-[#f7f1e8] hover:bg-[#932830]"
          >
            Volver al Combate
          </button>
        </div>
      </div>
    </div>
  );
};
