import React from 'react';
import { BookOpen, Music, Play, RotateCcw, Sparkles, UserCheck, Users } from 'lucide-react';
import {
  BAND_DEDICATION,
  GAME_TITLE,
  HERO_PERSONAS,
  HeroPersona,
} from '../game/inspirations';
import { PERSONA_RPG_BONUSES } from '../game/rpgSystem';

interface TitleScreenProps {
  heroPersona: HeroPersona;
  hasSavedAdventure: boolean;
  savedLevel?: number;
  savedZoneName?: string;
  onSelectPersona: (p: HeroPersona) => void;
  onContinueAdventure: () => void;
  onStartSolo: () => void;
  onOpenOnline: () => void;
  onOpenGdd: () => void;
  onOpenMusic: () => void;
  musicPlaying: boolean;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  heroPersona,
  hasSavedAdventure,
  savedLevel = 1,
  savedZoneName = 'Castillo de Drácula',
  onSelectPersona,
  onContinueAdventure,
  onStartSolo,
  onOpenOnline,
  onOpenGdd,
  onOpenMusic,
  musicPlaying,
}) => {
  const selectedBonus = PERSONA_RPG_BONUSES[heroPersona];

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between gap-2 overflow-y-auto bg-gradient-to-r from-[#090a0d]/95 via-[#090a0d]/68 to-transparent p-3.5 sm:p-5 lg:p-7">
      {/* Top utility action for Music */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-[10px] sm:text-[11px] tracking-widest text-[#b08d57] font-mono-tabular">
          BRAM STOKER &amp; MARY SHELLEY · THE NOCTURNAL ORDER
        </div>
        <button
          type="button"
          data-testid="open-music-mirror-btn"
          onClick={onOpenMusic}
          className="inline-flex items-center gap-2 rounded border border-[#d4af72]/60 bg-[#12131c]/95 px-3 py-1.5 text-[11px] font-medium tracking-wide text-[#f4e8d1] transition-colors hover:border-[#f5cf87] hover:bg-[#1e1a24] whitespace-nowrap shrink-0 shadow-lg"
        >
          <Music className="h-3.5 w-3.5 text-[#f5cf87]" />
          <span>
            {musicPlaying ? 'Espejo Musical · Sonando' : 'Espejo Musical · The Nocturnal Order'}
          </span>
        </button>
      </div>

      {/* Left-side Focal Lockup (keeps right side 100% open for 3D Front Hero Showcase) */}
      <div className="my-auto max-w-xl space-y-2 sm:space-y-2.5 py-1">
        <div>
          <div className="text-[10px] sm:text-[11px] font-mono-tabular uppercase tracking-[0.2em] text-[#e5c17d]">
            The Nocturnal Order · Banda Original
          </div>
          <h1
            className="font-display text-2xl sm:text-3xl lg:text-[2.65rem] font-semibold leading-[1.08] tracking-wide text-[#f2ebe0]"
            style={{ textWrap: 'balance', textShadow: '0 2px 14px rgba(0,0,0,0.85)' }}
          >
            {GAME_TITLE}
          </h1>
        </div>

        <p className="max-w-lg text-[11.5px] sm:text-xs leading-snug text-[#cfc6b8]">
          Crónica gótica donde convergen <strong>Van Helsing</strong>,{' '}
          <strong>Frankenstein</strong> y el <strong>Conde Drácula</strong>: enfrenta a las{' '}
          <strong>Novias</strong>, al <strong>Hombre Lobo</strong>, al{' '}
          <strong>barco Demeter</strong> y a <strong>Igor</strong> en 7 zonas (solo o cooperativo online).
        </p>

        {/* Interactive 3D Character / Artwork Persona Selector */}
        <div className="space-y-1.5 rounded border border-[#b08d57]/40 bg-[#0d1017]/92 p-2.5 shadow-lg">
          <div className="flex flex-wrap items-center justify-between gap-1 text-[10px]">
            <span className="inline-flex items-center gap-1.5 font-semibold uppercase tracking-wider text-[#f5cf87]">
              <UserCheck className="h-3.5 w-3.5" />
              <span>Elige tu Personaje 3D</span>
            </span>
            <span className="font-mono-tabular text-[#9eb6cf]">{selectedBonus.title}</span>
          </div>

          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {HERO_PERSONAS.map((persona) => {
              const active = persona.id === heroPersona;
              return (
                <button
                  key={persona.id}
                  type="button"
                  data-testid={`select-persona-${persona.id}`}
                  onClick={() => onSelectPersona(persona.id)}
                  className={`rounded border px-2 py-1.5 text-left transition-colors ${
                    active
                      ? 'border-[#f5cf87] bg-[#261a19] text-[#fff3dc]'
                      : 'border-white/12 bg-[#131720] text-[#b8b0a4] hover:border-white/30 hover:text-white'
                  }`}
                >
                  <div className="text-[11px] font-semibold leading-tight">{persona.name}</div>
                  <div
                    className="mt-0.5 text-[9.5px] leading-tight"
                    style={{ color: active ? persona.accentHex : '#8592a3' }}
                  >
                    {persona.badge}
                  </div>
                </button>
              );
            })}
          </div>
          <p className="text-[10.5px] leading-snug text-[#7fe3b6]">
            <strong>Ventaja:</strong> {selectedBonus.perkSummary}
          </p>
        </div>

        {/* Primary CTA Stack — Always prominently visible above the fold */}
        <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2 pt-0.5">
          {hasSavedAdventure ? (
            <>
              <button
                type="button"
                data-start="true"
                onClick={onContinueAdventure}
                className="inline-flex items-center justify-center gap-2 rounded border border-[#d4af72]/80 bg-[#7a2026] px-4 py-2 text-xs sm:text-sm font-semibold tracking-wide text-[#f7f1e8] shadow-lg transition-colors hover:bg-[#932830] whitespace-nowrap shrink-0"
              >
                <Play className="h-4 w-4" />
                <span>
                  Continuar (Nv.{savedLevel} · {savedZoneName})
                </span>
              </button>
              <button
                type="button"
                onClick={onStartSolo}
                className="inline-flex items-center justify-center gap-1.5 rounded border border-white/25 bg-[#161922] px-3.5 py-2 text-xs font-medium text-[#e6dfd5] transition-colors hover:bg-[#222633] whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5 text-[#f5cf87]" />
                <span>Nueva Aventura</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              data-start="true"
              onClick={onStartSolo}
              className="inline-flex items-center justify-center gap-2 rounded border border-[#d4af72]/80 bg-[#7a2026] px-5 py-2 text-xs sm:text-sm font-semibold tracking-wide text-[#f7f1e8] shadow-lg transition-colors hover:bg-[#932830] whitespace-nowrap shrink-0"
            >
              <Play className="h-4 w-4" />
              <span>Jugar en Solitario</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenOnline}
            className="inline-flex items-center justify-center gap-2 rounded border border-[#5ba898]/60 bg-[#142224]/95 px-3.5 py-2 text-xs sm:text-sm font-medium text-[#d9f0ea] transition-colors hover:bg-[#1b3033] whitespace-nowrap shrink-0"
          >
            <Users className="h-4 w-4 text-[#63d2ba]" />
            <span>Cooperativo Online</span>
          </button>

          <button
            type="button"
            onClick={onOpenGdd}
            className="inline-flex items-center justify-center gap-2 rounded border border-[#b08d57]/45 bg-[#12141a]/90 px-3.5 py-2 text-xs sm:text-sm font-medium text-[#e6dfd5] transition-colors hover:border-[#d4af72] hover:bg-[#1a1d26] whitespace-nowrap shrink-0"
          >
            <BookOpen className="h-4 w-4 text-[#d4af72]" />
            <span>Guía / GDD</span>
          </button>
        </div>

        {/* Compact Espejo Musical Preview Card for The Nocturnal Order */}
        <button
          type="button"
          onClick={onOpenMusic}
          className="group flex w-full max-w-lg items-center gap-3 rounded border border-[#d4af72]/45 bg-[#10121b]/95 px-3 py-1.5 text-left shadow-lg transition-colors hover:border-[#f5cf87]/80 hover:bg-[#181724]"
        >
          <div className="relative flex h-10 w-9 shrink-0 items-center justify-center overflow-hidden rounded-t-full border-2 border-[#d4af72]/80 bg-black shadow-inner">
            <img
              src={BAND_DEDICATION.artworkPath}
              alt="Espejo Musical de The Nocturnal Order"
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          </div>
          <div className="min-w-0 flex-1 text-[10.5px]">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#f5cf87]">
                <Sparkles className="h-3 w-3 shrink-0 text-[#6cc8ff]" />
                <span>{BAND_DEDICATION.bandName} · Espejo Musical</span>
              </span>
              <span className="font-mono-tabular text-[10px] text-[#72d4ff]">Ver videos →</span>
            </div>
            <p className="truncate text-[#d4dce8]">{BAND_DEDICATION.wishBanner}</p>
          </div>
        </button>
      </div>

      {/* Bottom control hint */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-2 text-[10.5px] text-[#9c9488] font-mono-tabular">
        <span>
          WASD Mover · E Abrir · Espacio Golpe · I Equipo · Q Zonas · H Retos · L Diario
        </span>
        <span>Enter para comenzar</span>
      </div>
    </div>
  );
};
