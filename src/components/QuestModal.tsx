import React from 'react';
import { BookOpen, CheckCircle2, Compass, Lock, MapPin, Play, Puzzle, ScrollText, Trophy, X, Zap } from 'lucide-react';
import { RpgSaveData, computeQuestProgress, getItemQuantity } from '../game/rpgSystem';
import { WORLD_ZONES, ZONE_ORDER, ZoneId } from '../game/worldZones';
import { ChallengeKind } from '../game/challenges';
import { GRAND_TROPHY_IMAGE } from '../game/artwork';
import { CHAPTERS } from '../game/chapters';

interface QuestModalProps {
  open: boolean;
  save: RpgSaveData;
  currentZoneId: ZoneId;
  currentChapterIndex?: number;
  solvedPuzzles?: string[];
  onClose: () => void;
  onTravelZone: (zoneId: ZoneId) => void;
  onSelectChapter?: (chapterIndex: number) => void;
  onOpenChapterPuzzle?: (chapterIndex: number) => void;
  onLaunchChallenge?: (kind: ChallengeKind) => void;
}

export const QuestModal: React.FC<QuestModalProps> = ({
  open,
  save,
  currentZoneId,
  currentChapterIndex = 0,
  solvedPuzzles = [],
  onClose,
  onTravelZone,
  onSelectChapter,
  onOpenChapterPuzzle,
  onLaunchChallenge,
}) => {
  if (!open) return null;

  const questProgress = computeQuestProgress(save);
  const completedCount = questProgress.filter((q) => q.completed).length;

  const legends: Array<{
    id: string;
    name: string;
    location: string;
    summary: string;
    unlocked: boolean;
    challenge: ChallengeKind;
    challengeLabel: string;
  }> = [
    {
      id: 'dracula',
      name: 'Conde Drácula',
      location: 'Castillo de Drácula',
      summary: 'Aguarda en su ataúd de piedra. Solo la Estaca de Plata [2] atraviesa su inmortalidad.',
      unlocked: save.draculaEmerged,
      challenge: 'lockpick',
      challengeLabel: 'Caza de ataúdes',
    },
    {
      id: 'van_helsing',
      name: 'Abraham Van Helsing',
      location: 'Castillo de Drácula',
      summary: 'Su carta oculta revela la debilidad de las Novias y te arma con plata consagrada.',
      unlocked: save.inspectedProps.includes('castle_van_helsing_note'),
      challenge: 'lockpick',
      challengeLabel: 'Caza de ataúdes',
    },
    {
      id: 'frankenstein',
      name: 'Víctor Frankenstein',
      location: 'Laboratorio Voltaico',
      summary: 'Sus manuscritos de Ingolstadt unen la chispa eléctrica con la alquimia del Conde.',
      unlocked:
        getItemQuantity(save.inventory, 'doc_lab_notes') > 0 ||
        save.unlockedZones.includes('frankenstein_lab'),
      challenge: 'coils',
      challengeLabel: 'Triqui eléctrico',
    },
    {
      id: 'igor',
      name: 'Igor',
      location: 'Laboratorio Voltaico',
      summary: 'El ayudante jorobado dejó su libreta secreta ocultando la verdad tras la Criatura.',
      unlocked: save.inspectedProps.includes('lab_igor_ledger'),
      challenge: 'coils',
      challengeLabel: 'Triqui vs Igor',
    },
    {
      id: 'brides',
      name: 'Las Novias de la Noche',
      location: 'Castillo y Demeter',
      summary: 'Marishka, Verona y Aleera custodian el ataúd y lanzan esferas de sangre.',
      unlocked: save.stakeUsedOnVampire || save.defeatedZoneBosses.includes('catacombs'),
      challenge: 'brides',
      challengeLabel: 'Tarot de parejas',
    },
    {
      id: 'demeter',
      name: 'El Barco Demeter',
      location: 'Cubierta del Demeter',
      summary: 'Bitácora maldita de la travesía Varna → Whitby con las cajas de tierra transilvana.',
      unlocked: save.inspectedProps.includes('cat_demeter_log'),
      challenge: 'demeter',
      challengeLabel: 'Radar de cajas',
    },
    {
      id: 'werewolf',
      name: 'El Hombre Lobo',
      location: 'Bosque de la Luna Llena',
      summary: 'La Bestia de la Luna Llena acecha entre las estelas de plata del claro sombrío.',
      unlocked: save.defeatedZoneBosses.includes('creature_garden'),
      challenge: 'brides',
      challengeLabel: 'Tarot lunar',
    },
  ];
  const discoveredLegends = legends.filter((l) => l.unlocked).length;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/82 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Misiones y Mapa de Zonas Góticas"
    >
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded border border-[#b08d57]/55 bg-[#101218] text-[#e6dfd5] shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/10 px-6 py-4">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-mono-tabular uppercase tracking-wider text-[#63d2ba]">
              <ScrollText className="h-3.5 w-3.5" />
              <span>Bitácora de Exploración · {completedCount}/{questProgress.length} Misiones</span>
            </div>
            <h2 className="mt-0.5 font-display text-xl font-semibold text-[#f5efe6]">
              Misiones de la Orden y Mapa de Zonas [Q]
            </h2>
          </div>
          <button
            type="button"
            aria-label="Cerrar misiones"
            onClick={onClose}
            className="rounded border border-white/15 p-1.5 text-[#b5ada0] hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="gothic-scroll flex-1 space-y-4 overflow-y-auto px-6 py-4">
          {/* Gran Trofeo Final */}
          <div
            className={`flex items-center gap-3.5 rounded border p-3 ${
              save.trophyUnlocked
                ? 'border-[#f5cf87]/80 bg-[#241b0f]'
                : 'border-[#b08d57]/40 bg-[#151316]'
            }`}
          >
            <img
              src={GRAND_TROPHY_IMAGE}
              alt="Trofeo del Soberano de la Noche"
              className={`h-14 w-14 shrink-0 rounded border border-[#f5cf87]/50 object-cover ${
                save.trophyUnlocked ? '' : 'opacity-45 grayscale'
              }`}
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#ffe6a3]">
                <Trophy className="h-3.5 w-3.5 text-[#ffd97d]" />
                <span>
                  {save.trophyUnlocked
                    ? '¡Trofeo Desbloqueado! Soberano Inmortal 2027'
                    : 'Recompensa del Último Mundo: Trofeo Corona-Cáliz'}
                </span>
              </div>
              <p className="mt-0.5 text-[11px] leading-snug text-[#d4cab8]">
                {save.trophyUnlocked
                  ? 'Has completado la campaña y ganado la Corona-Cáliz Eterna (+500 Oro · +400 XP).'
                  : 'Supera el Capítulo IV y cruza el portal final para recibir este trofeo legendario, +500 Oro, +400 XP y el título Soberano Inmortal 2027.'}
              </p>
            </div>
          </div>

          {/* 4 Niveles de la Historia (Capítulos I–IV) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#f5cf87]">
                <ScrollText className="h-3.5 w-3.5" />
                <span>4 Niveles de la Historia (Capítulos I–IV)</span>
              </div>
              <span className="font-mono-tabular text-[10px] text-[#7fe3b6]">
                Nivel actual: {currentChapterIndex + 1}/4
              </span>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {CHAPTERS.map((ch) => {
                const isActive = ch.index === currentChapterIndex;
                const puzzleDone = solvedPuzzles.includes(ch.puzzle.id);
                return (
                  <div
                    key={ch.index}
                    className={`flex flex-col justify-between rounded border p-2.5 ${
                      isActive
                        ? 'border-[#e5c17d] bg-[#2a1d17]'
                        : puzzleDone
                          ? 'border-[#63d2ba]/55 bg-[#10201f]'
                          : 'border-white/12 bg-[#141722]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-[10px] font-mono-tabular text-[#c99e52]">
                        <span>NIVEL {ch.index + 1} · CAP. {ch.roman}</span>
                        <span className={puzzleDone ? 'text-[#7fe3b6]' : 'text-[#b5ada0]'}>
                          {puzzleDone ? '✓ Rompecabezas resuelto' : 'Por completar'}
                        </span>
                      </div>
                      <div className="mt-0.5 text-xs font-semibold text-[#f5efe6]">
                        {ch.title}
                      </div>
                      <div className="mt-0.5 text-[10.5px] text-[#c7c0b4]">
                        Rompecabezas: <strong className="text-[#ffe4a8]">{ch.puzzle.title}</strong>
                      </div>
                    </div>
                    {(onSelectChapter || onOpenChapterPuzzle) && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {onSelectChapter && (
                          <button
                            type="button"
                            data-testid={`quest-chapter-btn-${ch.index}`}
                            onClick={() => onSelectChapter(ch.index)}
                            className={`flex-1 rounded border px-2 py-1 text-[11px] font-semibold transition-colors ${
                              isActive
                                ? 'border-[#f5cf87]/50 bg-[#3a261c] text-[#ffe9be]'
                                : 'border-[#e5c17d]/50 bg-[#1e1918] text-[#f2ebe0] hover:bg-[#33221c]'
                            }`}
                          >
                            {isActive ? 'Jugando este nivel' : `Ir al Nivel ${ch.index + 1} (${ch.roman})`}
                          </button>
                        )}
                        {onOpenChapterPuzzle && (
                          <button
                            type="button"
                            data-testid={`quest-puzzle-btn-${ch.index}`}
                            onClick={() => {
                              onClose();
                              onOpenChapterPuzzle(ch.index);
                            }}
                            className="inline-flex items-center justify-center gap-1 rounded border border-[#63f2cf]/55 bg-[#122e2b] px-2.5 py-1 text-[11px] font-semibold text-[#bdfaf0] transition-colors hover:bg-[#1a403c]"
                          >
                            <Puzzle className="h-3 w-3" />
                            <span>Armar</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Crónica de Leyendas */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#f5cf87]">
                <BookOpen className="h-3.5 w-3.5" />
                <span>Crónica de Leyendas</span>
              </div>
              <span className="font-mono-tabular text-[10px] text-[#63d2ba]">
                {discoveredLegends}/{legends.length} descubiertas
              </span>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {legends.map((entry) => (
                <div
                  key={entry.id}
                  className={`rounded border p-2.5 ${
                    entry.unlocked
                      ? 'border-[#63d2ba]/50 bg-[#10201f]'
                      : 'border-white/10 bg-[#141722]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-[11px] font-semibold text-[#f5efe6]">{entry.name}</span>
                    {entry.unlocked ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#63f2cf]" />
                    ) : (
                      <Lock className="h-3 w-3 shrink-0 text-[#8a8278]" />
                    )}
                  </div>
                  <div className="mt-0.5 text-[10px] font-mono-tabular text-[#d9a85b]">
                    {entry.location}
                  </div>
                  <p className="mt-1 text-[10px] leading-snug text-[#b5ada0]">{entry.summary}</p>
                  {onLaunchChallenge && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onLaunchChallenge(entry.challenge);
                      }}
                      className="mt-2 inline-flex items-center gap-1 rounded border border-[#f5cf87]/45 bg-[#241b13] px-2 py-0.5 text-[10px] font-semibold text-[#ffe8ba] hover:bg-[#33261a]"
                    >
                      <Play className="h-2.5 w-2.5" />
                      <span>{entry.challengeLabel}</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* 7 Explorable Zones Map */}
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#f5cf87]">
              <Compass className="h-3.5 w-3.5" />
              <span>7 Zonas del Mundo Gótico (Viaja entre zonas desbloqueadas)</span>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {ZONE_ORDER.map((zid) => {
                const zone = WORLD_ZONES[zid];
                const unlocked = save.unlockedZones.includes(zid);
                const isHere = zid === currentZoneId;
                const isLab = zid === 'frankenstein_lab';
                const openedHere = zone.containers.filter((c) =>
                  save.openedContainers.includes(c.id),
                ).length;

                return (
                  <div
                    key={zid}
                    className={`flex flex-col justify-between rounded border p-2.5 ${
                      isHere
                        ? 'border-[#f5cf87] bg-[#241c14]'
                        : isLab && unlocked
                          ? 'border-[#a78bfa]/75 bg-[#1b142c]'
                          : unlocked
                            ? 'border-[#5cc4ff]/40 bg-[#121822]'
                            : 'border-white/10 bg-[#12141a] opacity-75'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5 text-xs font-semibold text-[#f5efe6]">
                          {unlocked ? (
                            isLab ? (
                              <Zap className="h-3.5 w-3.5 text-[#c4b5fd]" />
                            ) : (
                              <MapPin className="h-3.5 w-3.5 text-[#63d2ba]" />
                            )
                          ) : (
                            <Lock className="h-3.5 w-3.5 text-[#9c9488]" />
                          )}
                          <span>{zone.name}</span>
                        </span>
                        <span className="font-mono-tabular text-[10px] text-[#b5ada0]">
                          Cofres/Muebles: {openedHere}/{zone.containers.length}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] leading-snug text-[#a8a095]">
                        {zone.description}
                      </p>
                    </div>

                    <div className="mt-2 flex items-center justify-between">
                      <span className="text-[10px] font-mono-tabular text-[#80d4ff]">
                        {isHere
                          ? 'Ubicación Actual'
                          : unlocked
                            ? isLab
                              ? 'Laboratorio Disponible'
                              : 'Zona Descubierta'
                            : 'Encuentra la llave o mecanismo'}
                      </span>
                      {unlocked && !isHere && (
                        <button
                          type="button"
                          onClick={() => {
                            onTravelZone(zid);
                            onClose();
                          }}
                          className={`rounded border px-2.5 py-1 text-[11px] font-semibold ${
                            isLab
                              ? 'border-[#a78bfa]/80 bg-[#2b1d4a] text-[#ede9fe] hover:bg-[#3a2863]'
                              : 'border-[#63d2ba]/60 bg-[#152d2a] text-[#bdfaf0] hover:bg-[#1e403c]'
                          }`}
                        >
                          {isLab ? 'Ir al Lab Frankenstein' : 'Viajar Aquí'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Quests */}
          <div className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#f5cf87]">
              Registro de Misiones y Secretos
            </div>
            <div className="space-y-2">
              {questProgress.map(({ quest, current, completed }) => (
                <div
                  key={quest.id}
                  className={`flex items-start justify-between gap-3 rounded border p-3 ${
                    completed
                      ? 'border-[#63d2ba]/55 bg-[#112220]'
                      : 'border-white/12 bg-[#151822]'
                  }`}
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#f5efe6]">
                      {completed && <CheckCircle2 className="h-4 w-4 text-[#63f2cf]" />}
                      <span>{quest.title}</span>
                    </div>
                    <p className="text-[11px] leading-snug text-[#b5ada0]">{quest.description}</p>
                    <div className="text-[10px] font-mono-tabular text-[#ffd166]">
                      Recompensa: +{quest.rewardXp} XP · +{quest.rewardGold} Oro
                    </div>
                  </div>
                  <div className="shrink-0 text-right font-mono-tabular">
                    <span
                      className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                        completed
                          ? 'bg-[#1a3d36] text-[#8ef0dc]'
                          : 'bg-[#222634] text-[#d6cfc4]'
                      }`}
                    >
                      {completed ? 'Completa' : `${current}/${quest.target}`}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end border-t border-white/10 px-6 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-white/15 bg-[#191c26] px-5 py-2 text-xs font-medium text-[#e6dfd5] hover:bg-[#232734]"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};
