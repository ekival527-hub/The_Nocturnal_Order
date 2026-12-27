import React from 'react';
import { Award, Crown, Sparkles, Trophy } from 'lucide-react';
import { ChapterConfig } from '../game/chapters';
import { GRAND_TROPHY_IMAGE } from '../game/artwork';
import { getYearWishMessage } from '../game/inspirations';

interface StatusModalProps {
  mode: 'paused' | 'victory' | 'campaign_complete' | 'defeat';
  chapter: ChapterConfig;
  cluesFound: number;
  elapsedSeconds: number;
  defeatCause: string;
  rpgLevel?: number;
  rpgGold?: number;
  zonesUnlockedCount?: number;
  totalIllustrationsFound?: number;
  onResume?: () => void;
  onNextChapter?: () => void;
  onRestartChapter: () => void;
  onReturnTitle: () => void;
}

export const StatusModal: React.FC<StatusModalProps> = ({
  mode,
  chapter,
  cluesFound,
  elapsedSeconds,
  defeatCause,
  rpgLevel = 1,
  rpgGold = 0,
  zonesUnlockedCount = 7,
  totalIllustrationsFound = 0,
  onResume,
  onNextChapter,
  onRestartChapter,
  onReturnTitle,
}) => {
  const isFinale = mode === 'campaign_complete';

  const title =
    mode === 'paused'
      ? 'Expedición en Pausa'
      : mode === 'victory'
        ? `Capítulo ${chapter.roman} Completado`
        : isFinale
          ? 'Trofeo del Soberano de la Noche'
          : 'La Noche te ha Consumido';

  const subtitle =
    mode === 'paused'
      ? `${chapter.title} · ${chapter.subtitle}`
      : mode === 'victory'
        ? 'Has sellado los mecanismos y sobrevivido a las sombras. El siguiente acto aguarda.'
        : isFinale
          ? 'Has conquistado el último mundo de Drácula: Soberano de la Noche. Recibes la Corona-Cáliz Eterna y el título de Soberano Inmortal 2027.'
          : defeatCause || 'Tu farol se extinguió antes de alcanzar el refugio.';

  const yearWish = getYearWishMessage(mode, chapter.index);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/84 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={`w-full ${isFinale ? 'max-w-lg' : 'max-w-md'} max-h-[92vh] overflow-y-auto gothic-scroll rounded border p-6 text-[#e6dfd5] shadow-2xl ${
          isFinale
            ? 'border-[#f5cf87]/80 bg-gradient-to-b from-[#21190f] via-[#141218] to-[#0e1017] shadow-[0_0_55px_rgba(245,207,135,0.28)]'
            : 'border-[#b08d57]/55 bg-[#101218]'
        }`}
      >
        <div className="flex items-center gap-2 font-mono-tabular text-xs text-[#c99e52]">
          {isFinale && <Crown className="h-4 w-4 text-[#ffd97d]" />}
          <span>
            {isFinale
              ? 'GRAN FINAL · RECOMPENSA LEGENDARIA DESBLOQUEADA'
              : `THE NOCTURNAL ORDER · CAPÍTULO ${chapter.roman}`}
          </span>
        </div>

        <h2
          className={`mt-1 font-display text-2xl font-semibold ${
            isFinale ? 'text-[#ffe8a6]' : 'text-[#f5efe6]'
          }`}
        >
          {title}
        </h2>

        {/* Grand Finale Trophy Showcase */}
        {isFinale && (
          <div
            data-testid="grand-trophy-card"
            className="mt-4 overflow-hidden rounded-lg border-2 border-[#f5cf87]/75 bg-black shadow-[0_0_32px_rgba(245,207,135,0.3)]"
          >
            <div className="relative mx-auto flex max-h-60 items-center justify-center bg-[#0c0a09]">
              <img
                src={GRAND_TROPHY_IMAGE}
                alt="Trofeo Cáliz-Corona del Soberano de la Noche"
                className="h-56 w-56 object-contain"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#f5cf87]/45 bg-[#241b0f] px-4 py-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-display font-semibold text-[#ffe8a6]">
                <Trophy className="h-4 w-4 text-[#ffd97d]" />
                <span>Título: Soberano Inmortal 2027</span>
              </span>
              <span className="inline-flex items-center gap-1 font-mono-tabular text-[11px] font-semibold text-[#7fe3b6]">
                <Award className="h-3.5 w-3.5" />
                <span>+500 Oro · +400 XP</span>
              </span>
            </div>
          </div>
        )}

        <p className="mt-3 text-sm leading-relaxed text-[#cfc6b8]">{subtitle}</p>

        {/* Mastery / Progress Metrics */}
        <div className="mt-4 grid grid-cols-3 gap-2 rounded border border-white/10 bg-[#161922] p-3 text-center font-mono-tabular">
          <div>
            <div className="text-[11px] text-[#9c9488]">Nivel / Oro</div>
            <div className="mt-0.5 text-sm font-semibold text-[#ffd97d]">
              Nv.{rpgLevel} · {rpgGold}g
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#9c9488]">
              {isFinale ? 'Zonas / Grabados' : 'Zonas / Diarios'}
            </div>
            <div className="mt-0.5 text-sm font-semibold text-[#f2ebe0]">
              {zonesUnlockedCount}/7 · {isFinale ? totalIllustrationsFound : `${cluesFound}/${chapter.clues.length}`}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#9c9488]">Tiempo</div>
            <div className="mt-0.5 text-sm font-semibold text-[#f2ebe0]">
              {Math.round(elapsedSeconds)} s
            </div>
          </div>
        </div>

        {/* Full Uplifting 2027 Wish Banner */}
        <div className="mt-4 rounded border border-[#5cc4ff]/45 bg-[#101a28] px-3.5 py-2.5 text-xs">
          <div className="flex items-center gap-1.5 font-semibold text-[#72d4ff]">
            <Sparkles className="h-3.5 w-3.5 text-[#f5cf87]" />
            <span>Mensaje de Aliento para el 2027</span>
          </div>
          <p className="mt-1 leading-relaxed text-[#dce6f2]">{yearWish}</p>
        </div>

        <div className="mt-5 flex flex-col gap-2.5">
          {mode === 'paused' && onResume && (
            <button
              type="button"
              onClick={onResume}
              className="w-full rounded border border-[#d4af72]/70 bg-[#7a2026] px-4 py-2.5 text-xs font-semibold text-[#f7f1e8] hover:bg-[#932830]"
            >
              Reanudar Expedición
            </button>
          )}

          {mode === 'victory' && onNextChapter && (
            <button
              type="button"
              data-start="true"
              onClick={onNextChapter}
              className="w-full rounded border border-[#63d2ba]/70 bg-[#183834] px-4 py-2.5 text-xs font-semibold text-[#e2faf4] hover:bg-[#214b46]"
            >
              Continuar al Siguiente Capítulo
            </button>
          )}

          <button
            type="button"
            data-start={mode === 'defeat' || isFinale ? 'true' : undefined}
            onClick={onRestartChapter}
            className="w-full rounded border border-white/15 bg-[#191c26] px-4 py-2.5 text-xs font-medium text-[#e6dfd5] hover:bg-[#232734]"
          >
            {isFinale
              ? 'Jugar Campaña de Nuevo'
              : mode === 'defeat'
                ? 'Reintentar (4 Vidas)'
                : 'Reiniciar Capítulo'}
          </button>

          <button
            type="button"
            onClick={onReturnTitle}
            className="w-full rounded border border-white/10 bg-transparent px-4 py-2 text-xs text-[#a8a095] hover:bg-white/5 hover:text-[#e6dfd5]"
          >
            Volver al Título
          </button>
        </div>
      </div>
    </div>
  );
};
