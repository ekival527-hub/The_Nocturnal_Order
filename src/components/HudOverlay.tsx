import React, { useState } from 'react';
import {
  Backpack,
  BookOpen,
  Camera,
  Coins,
  Compass,
  Crosshair,
  Eye,
  EyeOff,
  FileText,
  Flame,
  FlaskConical,
  Heart,
  HelpCircle,
  KeyRound,
  Music,
  Pause,
  Radio,
  Shield,
  SkipForward,
  Sparkles,
  Sword,
  X,
  Zap,
} from 'lucide-react';
import { ChapterConfig } from '../game/chapters';
import { GameMode, PlayerRole } from '../game/rules';
import {
  ITEM_CATALOG,
  RpgSaveData,
  getItemQuantity,
  xpNeededForLevel,
} from '../game/rpgSystem';
import { WORLD_ZONES, ZoneId } from '../game/worldZones';
import { HudSnapshot, VirtualControlState } from './GameViewport';

export interface DiscoveryBannerData {
  title: string;
  subtitle: string;
  gold?: number;
  xp?: number;
  items?: string[];
  wishMessage?: string;
  isDanger?: boolean;
}

interface HudOverlayProps {
  chapter: ChapterConfig;
  currentZoneId: ZoneId;
  rpgSave: RpgSaveData;
  mode: GameMode;
  localRole: PlayerRole;
  roomCode: string | null;
  partnerConnected: boolean;
  hud: HudSnapshot;
  collectedClues: string[];
  collectedRelics: string[];
  activatedAltars: string[];
  collectedCluesCount: number;
  activatedAltarsCount: number;
  puzzleSolved: boolean;
  toastMessage: string | null;
  discoveryBanner: DiscoveryBannerData | null;
  inspirationMessage: string;
  activeTrackTitle: string;
  virtualInputRef: React.MutableRefObject<VirtualControlState>;
  onDismissDiscovery: () => void;
  onInteract: () => void;
  onSlash: () => void;
  onShoot: () => void;
  onDodge: () => void;
  onPulse: () => void;
  onToggleLantern: () => void;
  onToggleCrouch: () => void;
  onToggleCamera: () => void;
  onToggleInspect: () => void;
  onSendSignal: () => void;
  onEquipWeapon: (itemId: string) => void;
  onUsePotion: (itemId: string) => void;
  onOpenInventory: () => void;
  onOpenQuests: () => void;
  onOpenChallenges: () => void;
  onOpenDiary: () => void;
  onTravelZone: (zoneId: ZoneId) => void;
  onSelectChapter?: (chapterIndex: number) => void;
  onNextTrack: () => void;
  onOpenMusic: () => void;
  onOpenGdd: () => void;
  onPause: () => void;
}

function mapRadarX(wx: number): number {
  return ((wx + 14) / 28) * 100 + 6;
}
function mapRadarY(wz: number): number {
  return ((wz + 19) / 38) * 132 + 6;
}

export const HudOverlay: React.FC<HudOverlayProps> = ({
  chapter,
  currentZoneId,
  rpgSave,
  mode,
  localRole,
  roomCode,
  partnerConnected,
  hud,
  collectedClues,
  collectedRelics,
  activatedAltars,
  collectedCluesCount,
  activatedAltarsCount,
  puzzleSolved,
  toastMessage,
  discoveryBanner,
  inspirationMessage,
  activeTrackTitle,
  virtualInputRef,
  onDismissDiscovery,
  onInteract,
  onSlash,
  onShoot,
  onDodge,
  onPulse,
  onToggleLantern,
  onToggleCrouch,
  onToggleCamera,
  onToggleInspect,
  onSendSignal,
  onEquipWeapon,
  onUsePotion,
  onOpenInventory,
  onOpenQuests,
  onOpenChallenges,
  onOpenDiary,
  onTravelZone,
  onSelectChapter,
  onNextTrack,
  onOpenMusic,
  onOpenGdd,
  onPause,
}) => {
  const [showGuide, setShowGuide] = useState(false);
  const { vitality, lanternOil, sanity, galvanicCharge } = hud.resources;
  const maxVit = Math.max(100, hud.maxVitality || 100);
  const maxGalv = Math.max(100, hud.maxGalvanic || 100);
  const lowSanity = sanity < 30;
  const lowVitality = vitality < maxVit * 0.3;

  const zone = WORLD_ZONES[currentZoneId] || WORLD_ZONES.castle_dracula;
  const xpNeeded = xpNeededForLevel(rpgSave.level);
  const xpPct = Math.min(100, Math.round((rpgSave.xp / Math.max(1, xpNeeded)) * 100));

  const stakesCount = getItemQuantity(rpgSave.inventory, 'weapon_silver_stake');
  const healthPotions = getItemQuantity(rpgSave.inventory, 'potion_health');
  const invisPotions = getItemQuantity(rpgSave.inventory, 'potion_invisibility');
  const strengthPotions = getItemQuantity(rpgSave.inventory, 'potion_strength');
  const equippedWeapon = ITEM_CATALOG[rpgSave.equippedWeaponId];

  const relicsFoundCount = chapter.relics.filter((r) =>
    collectedRelics.includes(r.id),
  ).length;
  const bossDead = !hud.bossInfo || hud.bossInfo.defeated;

  const nextObjectiveLabel =
    currentZoneId !== 'castle_dracula'
      ? `Explora ${zone.name}: usa las puertas del mundo [E], abre cofres y descubre secretos`
      : relicsFoundCount < chapter.relics.length
        ? `Recoge las reliquias turquesa (${relicsFoundCount}/${chapter.relics.length}) o cruza la puerta Este hacia el Laboratorio [E]`
        : activatedAltarsCount < chapter.altars.length
          ? `Activa los sellos laterales (${activatedAltarsCount}/${chapter.altars.length})`
          : !puzzleSolved
            ? 'Acércate al Altar Central al norte y descifra el criptograma [E]'
            : !bossDead
              ? `Abate al Guardián: ${hud.bossInfo?.name} ([Espacio] / [J])`
              : `Portal desbloqueado: cruza la puerta norte [E]`;

  const portalReady =
    activatedAltarsCount >= chapter.altars.length && puzzleSolved && bossDead;

  const showBossBar =
    hud.bossInfo &&
    !hud.bossInfo.defeated &&
    (hud.bossInfo.hp < hud.bossInfo.maxHp || hud.nearEnemyDist < 12);

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-3 sm:p-4">
      {/* Subtle critical peripheral vignette */}
      {(lowSanity || lowVitality) && (
        <div
          className="pointer-events-none fixed inset-0"
          style={{
            boxShadow: lowVitality
              ? 'inset 0 0 90px rgba(155, 28, 36, 0.55)'
              : 'inset 0 0 90px rgba(32, 46, 78, 0.55)',
          }}
        />
      )}

      {/* Center Reticle */}
      <div
        className="pointer-events-none fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
        aria-hidden="true"
      >
        <div
          className={`h-2.5 w-2.5 rounded-full border ${
            hud.prompt
              ? 'scale-150 border-[#e5c17d] bg-[#e5c17d]/70'
              : 'border-white/45 bg-transparent'
          } transition-transform`}
        />
      </div>

      {/* Top Row */}
      <div className="flex items-start justify-between gap-2 sm:gap-4">
        {/* Top-Left Cluster: Zone, RPG Level/Gold, Objective, 4 Meters, Relics */}
        <div className="pointer-events-auto w-[248px] sm:w-[290px] shrink-0 space-y-1.5 rounded border border-[#b08d57]/35 bg-[#0c0e13]/92 px-3 py-2.5 shadow-lg">
          <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] font-mono-tabular text-[#c99e52]">
            <span data-testid="hud-chapter-label">
              NIVEL {chapter.index + 1}/4 · CAP. {chapter.roman}
            </span>
            <span className="flex items-center gap-2 text-[#f5cf87]">
              <span>Nv.{rpgSave.level}</span>
              <span className="inline-flex items-center gap-0.5 text-[#ffd97d]">
                <Coins className="h-3 w-3" />
                {rpgSave.gold}
              </span>
            </span>
          </div>

          {onSelectChapter && (
            <div className="grid grid-cols-4 gap-1" aria-label="Selector de Niveles">
              {([0, 1, 2, 3] as const).map((idx) => {
                const roman = ['I', 'II', 'III', 'IV'][idx];
                const active = chapter.index === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    tabIndex={-1}
                    data-testid={`hud-chapter-btn-${idx}`}
                    title={`Ir al Nivel ${idx + 1}: Capítulo ${roman}`}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      if (!active) onSelectChapter(idx);
                    }}
                    className={`rounded border px-1 py-0.5 text-[9.5px] font-semibold transition-colors ${
                      active
                        ? 'border-[#e5c17d] bg-[#3b1c22] text-[#ffe9be]'
                        : 'border-white/15 bg-[#12151f] text-[#b5ada0] hover:border-[#e5c17d]/60 hover:text-white'
                    }`}
                  >
                    Cap. {roman}
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex items-center justify-between gap-2">
            <div
              data-testid="hud-zone-title"
              className="font-display text-xs sm:text-sm font-semibold text-[#f2ebe0] truncate"
            >
              {zone.name}
            </div>
            {mode === 'coop_online' && roomCode && (
              <span className="text-[10px] font-mono-tabular text-[#63d2ba] shrink-0">
                {roomCode} ({partnerConnected ? '2/2' : '1/2'})
              </span>
            )}
          </div>

          {/* XP micro-bar + Equipped Weapon */}
          <div className="flex items-center gap-2 text-[10px] font-mono-tabular text-[#a8a095]">
            <div className="h-1 flex-1 overflow-hidden rounded-sm bg-[#1a1d26]">
              <div
                className="h-full bg-[#c99e52] transition-all duration-300"
                style={{ width: `${xpPct}%` }}
              />
            </div>
            <span className="truncate max-w-[140px] text-[#d9ccb8]">
              {equippedWeapon ? equippedWeapon.name : 'Espada de Plata'}
            </span>
          </div>

          {/* Clear Next-Step Action Prompt */}
          <div className="rounded bg-[#1a1610] px-2.5 py-1 text-[10.5px] font-medium leading-snug text-[#f2d9a7] border border-[#b08d57]/30">
            {nextObjectiveLabel}
          </div>

          {/* 4 Lives (Vidas) Counter */}
          <div
            data-testid="hud-lives-row"
            className="flex items-center justify-between rounded border border-[#b5333c]/45 bg-[#1b1014]/95 px-2.5 py-1 text-[10.5px] font-mono-tabular"
          >
            <span className="font-semibold text-[#ffd1d6]">
              Vidas: {hud.lives}/{hud.maxLives}
              {hud.lifeShieldLeft > 0 ? ` · Escudo ${hud.lifeShieldLeft}s` : ''}
            </span>
            <span className="inline-flex items-center gap-1" aria-label={`${hud.lives} de ${hud.maxLives} vidas`}>
              {Array.from({ length: hud.maxLives }, (_, i) => (
                <Heart
                  key={i}
                  className={`h-3.5 w-3.5 transition-all ${
                    i < hud.lives
                      ? 'fill-[#ef5d67] text-[#ff9aa4] drop-shadow-[0_0_5px_rgba(239,93,103,0.75)]'
                      : 'text-white/20'
                  }`}
                />
              ))}
            </span>
          </div>

          {/* 4 Resource Meters */}
          <div className="grid grid-cols-2 gap-x-3 gap-y-1 pt-0.5 text-[10px] font-mono-tabular">
            <div>
              <div className="flex items-center justify-between gap-1 text-[#e6dfd5]">
                <span>Vitalidad</span>
                <span>
                  {Math.round(vitality)}/{maxVit}
                </span>
              </div>
              <div className="mt-0.5 h-1.5 w-full overflow-hidden rounded-sm bg-[#241618]">
                <div
                  className="h-full bg-[#b5333c] transition-all duration-150"
                  style={{ width: `${Math.min(100, Math.round((vitality / maxVit) * 100))}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between gap-1 text-[#e6dfd5]">
                <span>Aceite</span>
                <span>{Math.round(lanternOil)}</span>
              </div>
              <div className="mt-0.5 h-1.5 w-full overflow-hidden rounded-sm bg-[#241f14]">
                <div
                  className="h-full bg-[#d99e3b] transition-all duration-150"
                  style={{ width: `${Math.round(lanternOil)}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between gap-1 text-[#e6dfd5]">
                <span>Cordura</span>
                <span>{Math.round(sanity)}</span>
              </div>
              <div className="mt-0.5 h-1.5 w-full overflow-hidden rounded-sm bg-[#161c29]">
                <div
                  className="h-full bg-[#6d8cc9] transition-all duration-150"
                  style={{ width: `${Math.round(sanity)}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between gap-1 text-[#e6dfd5]">
                <span>Volta</span>
                <span>
                  {Math.round(galvanicCharge)}/{maxGalv}
                </span>
              </div>
              <div className="mt-0.5 h-1.5 w-full overflow-hidden rounded-sm bg-[#122421]">
                <div
                  className="h-full bg-[#52ccb4] transition-all duration-150"
                  style={{
                    width: `${Math.min(100, Math.round((galvanicCharge / maxGalv) * 100))}%`,
                  }}
                />
              </div>
            </div>
          </div>

          {/* Active Potion Buffs */}
          {(hud.invisibilityLeft > 0.1 || hud.strengthLeft > 0.1) && (
            <div className="flex flex-wrap gap-1.5 text-[10px] font-mono-tabular">
              {hud.invisibilityLeft > 0.1 && (
                <span className="rounded border border-[#6cc8ff]/50 bg-[#112030] px-1.5 py-0.5 text-[#9ee0ff]">
                  Invisibilidad {Math.ceil(hud.invisibilityLeft)}s
                </span>
              )}
              {hud.strengthLeft > 0.1 && (
                <span className="rounded border border-[#ff7e5f]/50 bg-[#2b1514] px-1.5 py-0.5 text-[#ffb49e]">
                  Fuerza x1.5 {Math.ceil(hud.strengthLeft)}s
                </span>
              )}
            </div>
          )}

          {/* Chapter Relics */}
          <div className="flex flex-wrap items-center gap-1 pt-0.5 border-t border-white/10">
            <span className="inline-flex items-center gap-1 text-[10px] font-mono-tabular text-[#b5ada0]">
              <KeyRound className="h-3 w-3 text-[#d4af72]" />
              Reliquias:
            </span>
            {chapter.relics.map((rel) => {
              const has = collectedRelics.includes(rel.id);
              return (
                <span
                  key={rel.id}
                  title={rel.description}
                  className={`rounded px-1.5 py-0.5 text-[10px] font-medium border ${
                    has
                      ? 'border-[#52ccb4]/60 bg-[#122925] text-[#8ef0dc]'
                      : 'border-white/10 bg-[#14161c] text-[#787268]'
                  }`}
                >
                  {has ? `✓ ${rel.name}` : `? ${rel.name}`}
                </span>
              );
            })}
          </div>

          {hud.stealthExposed && (
            <div className="text-[10px] font-semibold text-[#ff6f61]">
              ¡Enemigo a {hud.nearEnemyDist} m! [Espacio] Golpe · [J] Ballesta · [Shift] Esquiva
            </div>
          )}

          {!hud.stealthExposed && hud.inSafeLight && (
            <div className="text-[10px] font-medium text-[#7fe3b6]">
              Luz sagrada · Recuperando vitalidad y aceite
            </div>
          )}
        </div>

        {/* Center Stack: Uplifting 2027 Ribbon (FULL TEXT), Discovery Banner, Boss Bar, Combo, Toast */}
        <div className="pointer-events-none fixed left-1/2 top-[58px] z-10 hidden w-[min(34rem,calc(100vw-30rem))] -translate-x-1/2 flex-col items-center gap-1.5 md:flex">
          <div
            data-testid="inspiration-banner"
            className="w-full max-w-lg rounded border border-[#5cc4ff]/45 bg-[#0c121e]/92 px-3.5 py-1.5 text-center shadow-lg"
          >
            <div className="text-[9.5px] font-mono-tabular uppercase tracking-wider text-[#72d4ff]">
              Luz 2027 · The Nocturnal Order
            </div>
            <div className="whitespace-normal break-words text-[10.5px] leading-snug text-[#e8f1fa]">
              {inspirationMessage}
            </div>
          </div>

          {discoveryBanner && (
            <div
              data-testid="discovery-banner"
              className={`pointer-events-auto w-96 rounded border px-4 py-2.5 shadow-2xl ${
                discoveryBanner.isDanger
                  ? 'border-[#d9483b]/80 bg-[#241114]/95 text-[#ffd8d4]'
                  : 'border-[#f5cf87]/80 bg-[#16130f]/95 text-[#f7eedc]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-display font-semibold text-[#f5cf87]">
                  <Sparkles className="h-3.5 w-3.5 shrink-0" />
                  <span>{discoveryBanner.title}</span>
                </div>
                <button
                  type="button"
                  aria-label="Cerrar aviso"
                  onClick={onDismissDiscovery}
                  className="rounded p-0.5 text-[#a8a095] hover:bg-white/10 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <p className="mt-1 text-[11px] leading-snug text-[#e2d8c7]">
                {discoveryBanner.subtitle}
              </p>
              {(discoveryBanner.gold ||
                discoveryBanner.xp ||
                (discoveryBanner.items && discoveryBanner.items.length > 0)) && (
                <div className="mt-1.5 flex flex-wrap gap-1.5 text-[10px] font-mono-tabular">
                  {discoveryBanner.gold ? (
                    <span className="rounded border border-[#f5cf87]/50 bg-[#282012] px-1.5 py-0.5 text-[#ffd97d]">
                      +{discoveryBanner.gold} Oro
                    </span>
                  ) : null}
                  {discoveryBanner.xp ? (
                    <span className="rounded border border-[#6cc8ff]/50 bg-[#112030] px-1.5 py-0.5 text-[#9ee0ff]">
                      +{discoveryBanner.xp} XP
                    </span>
                  ) : null}
                  {discoveryBanner.items?.map((itemLabel, idx) => (
                    <span
                      key={idx}
                      className="rounded border border-[#52ccb4]/50 bg-[#122925] px-1.5 py-0.5 text-[#8ef0dc]"
                    >
                      + {itemLabel}
                    </span>
                  ))}
                </div>
              )}
              {discoveryBanner.wishMessage && (
                <div className="mt-2 rounded border border-[#5cc4ff]/40 bg-[#0d1926]/95 px-2.5 py-1.5 text-[10.5px] leading-snug text-[#cfe7ff]">
                  <span className="font-semibold text-[#72d4ff]">Luz 2027: </span>
                  {discoveryBanner.wishMessage}
                </div>
              )}
            </div>
          )}

          {showBossBar && hud.bossInfo && (
            <div className="w-80 rounded border border-[#b08d57]/55 bg-[#0c0e13]/92 px-4 py-2 shadow-xl">
              <div className="flex items-center justify-between text-[11px] font-display text-[#f5cf87]">
                <span>{hud.bossInfo.name}</span>
                <span className="font-mono-tabular">
                  {hud.bossInfo.hp}/{hud.bossInfo.maxHp}
                </span>
              </div>
              <div className="mt-1 h-2 w-full overflow-hidden rounded-sm bg-[#291315]">
                <div
                  className="h-full bg-[#c9343e] transition-all duration-150"
                  style={{
                    width: `${Math.max(0, Math.round((hud.bossInfo.hp / hud.bossInfo.maxHp) * 100))}%`,
                  }}
                />
              </div>
            </div>
          )}

          {hud.comboCount >= 2 && (
            <div className="rounded border border-[#5cc4ff]/60 bg-[#101c2c]/92 px-3 py-1 font-display text-xs font-bold tracking-wider text-[#bfe7ff] shadow-lg">
              RACHA NOCTURNA x{hud.comboCount}
            </div>
          )}

          {toastMessage && (
            <div className="rounded border border-[#d4af72]/60 bg-[#12141a]/95 px-4 py-1.5 text-center text-xs font-medium text-[#f2ebe0] shadow-lg">
              {toastMessage}
            </div>
          )}
        </div>

        {/* Top-Right Compact Utility Buttons */}
        <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-1.5">
          <button
            type="button"
            tabIndex={-1}
            data-testid="hud-inventory-btn"
            title="Inventario, Armas y Habilidades [I]"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenInventory();
            }}
            className="inline-flex h-8 sm:h-9 items-center gap-1.5 rounded border border-[#c99e52]/65 bg-[#1e1710]/95 px-2.5 text-xs font-semibold text-[#ffe8ba] transition-colors hover:bg-[#2d2216]"
          >
            <Backpack className="h-3.5 w-3.5 text-[#f5cf87]" />
            <span>
              Equipo{rpgSave.skillPoints > 0 ? ` (+${rpgSave.skillPoints})` : ''} [I]
            </span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            data-testid="hud-quests-btn"
            title="Misiones y Mapa de 7 Zonas [Q]"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenQuests();
            }}
            className="inline-flex h-8 sm:h-9 items-center gap-1.5 rounded border border-[#52ccb4]/60 bg-[#112420]/95 px-2.5 text-xs font-semibold text-[#a5f5e2] transition-colors hover:bg-[#193530]"
          >
            <Compass className="h-3.5 w-3.5 text-[#63f2cf]" />
            <span>Zonas ({rpgSave.unlockedZones.length}/7) [Q]</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            data-testid="hud-challenges-btn"
            title="Retos Interactivos de Habilidad [H]"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenChallenges();
            }}
            className="inline-flex h-8 sm:h-9 items-center gap-1.5 rounded border border-[#ef5d67]/70 bg-[#2b1216]/95 px-2.5 text-xs font-semibold text-[#ffd1d6] transition-colors hover:bg-[#3d1920]"
          >
            <Zap className="h-3.5 w-3.5 text-[#ff8f99]" />
            <span>Retos [H]</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            data-testid="hud-diary-btn"
            title="Abrir Diario y Pistas [L]"
            aria-label="Diario del Capítulo"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenDiary();
            }}
            className="inline-flex h-8 sm:h-9 items-center gap-1.5 rounded border border-[#d4af72]/60 bg-[#1e1710]/95 px-2.5 text-xs font-semibold text-[#ffe8ba] transition-colors hover:bg-[#2d2216]"
          >
            <FileText className="h-3.5 w-3.5 text-[#f5cf87]" />
            <span className="hidden sm:inline">
              Diario ({collectedCluesCount}/{chapter.clues.length}) [L]
            </span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            title={`Siguiente Tema de The Nocturnal Order [N] · Actual: ${activeTrackTitle}`}
            aria-label="Siguiente Melodía"
            onClick={(e) => {
              e.currentTarget.blur();
              onNextTrack();
            }}
            className="hidden lg:inline-flex h-9 items-center gap-1.5 rounded border border-[#5cc4ff]/45 bg-[#0f1826]/92 px-2.5 text-xs font-medium text-[#bfe7ff] transition-colors hover:bg-[#17253a]"
          >
            <SkipForward className="h-3.5 w-3.5 text-[#6cc8ff]" />
            <span className="max-w-[100px] truncate">{activeTrackTitle}</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            title="Cómo jugar"
            aria-label="Cómo jugar"
            onClick={(e) => {
              e.currentTarget.blur();
              setShowGuide((g) => !g);
            }}
            className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded border border-[#b08d57]/35 bg-[#0c0e13]/92 text-[#e6dfd5] transition-colors hover:border-[#d4af72] hover:bg-[#191d26]"
          >
            <HelpCircle className="h-4 w-4 text-[#d4af72]" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            title="Espejo Musical de The Nocturnal Order [M]"
            aria-label="Música y Audio"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenMusic();
            }}
            className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded border border-[#b08d57]/35 bg-[#0c0e13]/92 text-[#e6dfd5] transition-colors hover:border-[#d4af72] hover:bg-[#191d26]"
          >
            <Music className="h-4 w-4 text-[#d4af72]" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            title="Documento de Diseño GDD [G]"
            aria-label="Documento de Diseño GDD"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenGdd();
            }}
            className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded border border-[#b08d57]/35 bg-[#0c0e13]/92 text-[#e6dfd5] transition-colors hover:border-[#d4af72] hover:bg-[#191d26]"
          >
            <BookOpen className="h-4 w-4 text-[#d4af72]" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            title="Pausa [Esc]"
            aria-label="Pausa"
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded border border-[#b08d57]/35 bg-[#0c0e13]/92 text-[#e6dfd5] transition-colors hover:border-[#d4af72] hover:bg-[#191d26]"
          >
            <Pause className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Mobile Ephemeral Toast */}
      {toastMessage && (
        <div className="pointer-events-none fixed left-1/2 top-16 -translate-x-1/2 rounded border border-[#d4af72]/60 bg-[#12141a]/95 px-4 py-2 text-xs font-medium text-[#f2ebe0] shadow-lg md:hidden">
          {toastMessage}
        </div>
      )}

      {/* Bottom Row */}
      <div className="relative flex flex-col items-center gap-2">
        {/* Bottom-Right Gothic Radar Minimap (Desktop) */}
        <div className="pointer-events-none absolute bottom-0 right-0 hidden sm:flex flex-col items-center rounded border border-[#b08d57]/35 bg-[#0c0e13]/92 p-2 shadow-lg">
          <svg
            viewBox="0 0 112 144"
            className="h-36 w-28"
            aria-label="Mapa de la zona"
          >
            <rect
              x="6"
              y="6"
              width="100"
              height="132"
              fill="#11141c"
              stroke="rgba(176,141,87,0.35)"
              strokeWidth="1.5"
            />
            <rect x="49" y="14" width="14" height="114" fill="rgba(122,32,38,0.35)" />

            {currentZoneId === 'castle_dracula' && (
              <rect
                x="44"
                y="5"
                width="24"
                height="5"
                fill={portalReady ? '#63f2cf' : '#7a2026'}
              />
            )}

            {/* Interactive Zone Doors, Unopened Containers, Secret Props */}
            {(hud.interactables || []).map((item) => {
              const rx = mapRadarX(item.x);
              const ry = mapRadarY(item.z);
              if (item.kind === 'door') {
                return (
                  <rect
                    key={item.id}
                    x={rx - 3.5}
                    y={ry - 3.5}
                    width="7"
                    height="7"
                    rx="1.5"
                    fill={item.locked ? '#b5333c' : '#5cc4ff'}
                    stroke="#ffffff"
                    strokeWidth="0.7"
                  />
                );
              }
              if (item.kind === 'container' && !item.opened) {
                return (
                  <rect
                    key={item.id}
                    x={rx - 2.3}
                    y={ry - 2.3}
                    width="4.6"
                    height="4.6"
                    fill="#d99e3b"
                  />
                );
              }
              if (item.kind === 'prop') {
                return (
                  <circle
                    key={item.id}
                    cx={rx}
                    cy={ry}
                    r="2.4"
                    fill="#b884ff"
                  />
                );
              }
              return null;
            })}

            {/* Chapter Markers when in Castle Dracula */}
            {currentZoneId === 'castle_dracula' &&
              chapter.relics.map((r) =>
                collectedRelics.includes(r.id) ? null : (
                  <polygon
                    key={r.id}
                    points={`${mapRadarX(r.x)},${mapRadarY(r.z) - 4} ${mapRadarX(r.x) + 4},${mapRadarY(r.z)} ${mapRadarX(r.x)},${mapRadarY(r.z) + 4} ${mapRadarX(r.x) - 4},${mapRadarY(r.z)}`}
                    fill="#63f2cf"
                  />
                ),
              )}

            {currentZoneId === 'castle_dracula' &&
              chapter.clues.map((c) =>
                collectedClues.includes(c.id) ? null : (
                  <rect
                    key={c.id}
                    x={mapRadarX(c.x) - 2.5}
                    y={mapRadarY(c.z) - 2.5}
                    width="5"
                    height="5"
                    fill="#f5cf87"
                  />
                ),
              )}

            {currentZoneId === 'castle_dracula' &&
              chapter.altars.map((a) => {
                const done = activatedAltars.includes(a.id);
                return (
                  <circle
                    key={a.id}
                    cx={mapRadarX(a.x)}
                    cy={mapRadarY(a.z)}
                    r="3.5"
                    fill={done ? '#45e3b5' : '#d9483b'}
                  />
                );
              })}

            {currentZoneId === 'castle_dracula' && (
              <circle
                cx={mapRadarX(chapter.puzzle.x)}
                cy={mapRadarY(chapter.puzzle.z)}
                r="4.5"
                fill={puzzleSolved ? '#52e0c4' : '#e5a93c'}
                stroke="#ffffff"
                strokeWidth="0.9"
              />
            )}

            {/* Enemies & Boss */}
            {hud.enemyPositions
              .filter((en) => !en.defeated)
              .map((en) => (
                <circle
                  key={en.id}
                  cx={mapRadarX(en.x)}
                  cy={mapRadarY(en.z)}
                  r={en.isBoss ? '5.2' : en.alerted ? '4.4' : '3.4'}
                  fill={en.stunned ? '#6d8cc9' : en.isBoss ? '#ff9d2e' : '#ff3b30'}
                  stroke={en.isBoss ? '#ffffff' : 'none'}
                  strokeWidth={en.isBoss ? '1' : '0'}
                />
              ))}

            <g
              transform={`translate(${mapRadarX(hud.playerPos.x)}, ${mapRadarY(
                hud.playerPos.z,
              )}) rotate(${(-hud.playerPos.yaw * 180) / Math.PI})`}
            >
              <polygon points="0,-6 4.5,5 0,2.5 -4.5,5" fill="#f7f1e8" />
            </g>
          </svg>
          <div className="mt-1 flex items-center gap-1.5 text-[9px] font-mono-tabular text-[#b5ada0]">
            <span className="text-[#d99e3b]">■ Cofre</span>
            <span className="text-[#5cc4ff]">■ Puerta</span>
            <span className="text-[#ff3b30]">● Criatura</span>
          </div>
        </div>

        {hud.prompt && (
          <button
            type="button"
            data-testid="hud-interact-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onInteract();
            }}
            className={`pointer-events-auto rounded border px-6 py-2 text-xs font-semibold tracking-wide shadow-xl transition-colors ${
              hud.prompt.locked
                ? 'border-[#b5333c]/70 bg-[#261216]/95 text-[#f5b5ba]'
                : 'border-[#e5c17d] bg-[#241b12]/95 text-[#fff1d6] hover:bg-[#36281a]'
            }`}
          >
            [E] {hud.prompt.label}
          </button>
        )}

        {/* Mobile/Touch Virtual D-pad */}
        <div className="flex w-full items-end justify-between md:hidden">
          <div className="pointer-events-auto grid grid-cols-3 gap-1.5">
            <div />
            <button
              type="button"
              aria-label="Avanzar"
              onPointerDown={() => (virtualInputRef.current.moveZ = -1)}
              onPointerUp={() => (virtualInputRef.current.moveZ = 0)}
              onPointerLeave={() => (virtualInputRef.current.moveZ = 0)}
              className="h-11 w-11 rounded border border-white/20 bg-[#0c0e13]/90 text-xs font-bold text-[#e6dfd5]"
            >
              ▲
            </button>
            <div />
            <button
              type="button"
              aria-label="Izquierda"
              onPointerDown={() => (virtualInputRef.current.moveX = -1)}
              onPointerUp={() => (virtualInputRef.current.moveX = 0)}
              onPointerLeave={() => (virtualInputRef.current.moveX = 0)}
              className="h-11 w-11 rounded border border-white/20 bg-[#0c0e13]/90 text-xs font-bold text-[#e6dfd5]"
            >
              ◀
            </button>
            <button
              type="button"
              aria-label="Retroceder"
              onPointerDown={() => (virtualInputRef.current.moveZ = 1)}
              onPointerUp={() => (virtualInputRef.current.moveZ = 0)}
              onPointerLeave={() => (virtualInputRef.current.moveZ = 0)}
              className="h-11 w-11 rounded border border-white/20 bg-[#0c0e13]/90 text-xs font-bold text-[#e6dfd5]"
            >
              ▼
            </button>
            <button
              type="button"
              aria-label="Derecha"
              onPointerDown={() => (virtualInputRef.current.moveX = 1)}
              onPointerUp={() => (virtualInputRef.current.moveX = 0)}
              onPointerLeave={() => (virtualInputRef.current.moveX = 0)}
              className="h-11 w-11 rounded border border-white/20 bg-[#0c0e13]/90 text-xs font-bold text-[#e6dfd5]"
            >
              ▶
            </button>
          </div>
        </div>

        {/* Dismissible Quick Gameplay Guide */}
        {showGuide && !hud.prompt && (
          <div className="pointer-events-auto hidden max-w-3xl items-center justify-between gap-3 rounded border border-[#b08d57]/40 bg-[#0c0e13]/92 px-3.5 py-1 text-[10.5px] leading-snug text-[#e6dfd5] shadow-lg sm:flex">
            <span>
              <strong>[E]</strong> Abrir Cofres / Puertas / Ataúd · <strong>[Espacio]</strong> Ataque · <strong>[1-2]</strong> Espada / Estaca · <strong>[3-5]</strong> Pociones · <strong>[U/Z]</strong> Girar cámara
            </span>
            <button
              type="button"
              aria-label="Ocultar guía rápida"
              onClick={(e) => {
                e.currentTarget.blur();
                setShowGuide(false);
              }}
              className="rounded p-0.5 text-[#a8a095] hover:bg-white/10 hover:text-white shrink-0"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Quick Weapon & Potion Belt + Bottom Action Dock */}
        <div className="pointer-events-auto flex flex-col items-center gap-1.5">
          {/* Quick-Slot RPG Belt */}
          <div className="flex flex-wrap items-center justify-center gap-1.5 rounded border border-[#b08d57]/25 bg-[#0c0e13]/90 px-2 py-1 text-[10.5px] font-mono-tabular shadow">
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onEquipWeapon('weapon_silver_blade');
              }}
              className={`rounded border px-2 py-0.5 transition-colors ${
                rpgSave.equippedWeaponId === 'weapon_silver_blade'
                  ? 'border-[#f5cf87] bg-[#2d2113] text-[#ffeec9]'
                  : 'border-white/10 bg-[#151822] text-[#b5ada0] hover:text-white'
              }`}
            >
              [1] Espada Plata
            </button>

            <button
              type="button"
              tabIndex={-1}
              disabled={stakesCount <= 0}
              onClick={(e) => {
                e.currentTarget.blur();
                onEquipWeapon('weapon_silver_stake');
              }}
              className={`rounded border px-2 py-0.5 transition-colors disabled:opacity-40 ${
                rpgSave.equippedWeaponId === 'weapon_silver_stake'
                  ? 'border-[#63f2cf] bg-[#132c28] text-[#b4fff0]'
                  : 'border-white/10 bg-[#151822] text-[#cfc6b8] hover:text-white'
              }`}
            >
              [2] Estaca Plata ({stakesCount})
            </button>

            <button
              type="button"
              tabIndex={-1}
              disabled={healthPotions <= 0}
              onClick={(e) => {
                e.currentTarget.blur();
                onUsePotion('potion_health');
              }}
              className="inline-flex items-center gap-1 rounded border border-[#b5333c]/45 bg-[#221216] px-2 py-0.5 text-[#f7b5bc] hover:bg-[#33181e] disabled:opacity-40"
            >
              <FlaskConical className="h-3 w-3" />
              <span>[3] Salud ({healthPotions})</span>
            </button>

            <button
              type="button"
              tabIndex={-1}
              disabled={invisPotions <= 0}
              onClick={(e) => {
                e.currentTarget.blur();
                onUsePotion('potion_invisibility');
              }}
              className="inline-flex items-center gap-1 rounded border border-[#5cc4ff]/45 bg-[#101c2b] px-2 py-0.5 text-[#a7ddff] hover:bg-[#182c42] disabled:opacity-40"
            >
              <span>[4] Invis. ({invisPotions})</span>
            </button>

            <button
              type="button"
              tabIndex={-1}
              disabled={strengthPotions <= 0}
              onClick={(e) => {
                e.currentTarget.blur();
                onUsePotion('potion_strength');
              }}
              className="inline-flex items-center gap-1 rounded border border-[#ff8b5c]/45 bg-[#291712] px-2 py-0.5 text-[#ffc0a6] hover:bg-[#3d2119] disabled:opacity-40"
            >
              <span>[5] Fuerza ({strengthPotions})</span>
            </button>
          </div>

          {/* Primary Combat & Controls Dock */}
          <div className="flex flex-wrap items-center justify-center gap-1.5 rounded border border-[#b08d57]/30 bg-[#0c0e13]/92 px-2.5 py-1.5 text-xs shadow-lg">
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onSlash();
              }}
              className="inline-flex items-center gap-1.5 rounded border border-[#d4af72]/60 bg-[#2b1a18] px-2.5 py-1 font-medium text-[#ffe6c2] transition-colors hover:bg-[#3d2320] whitespace-nowrap shrink-0"
            >
              <Sword className="h-3.5 w-3.5" />
              <span>Ataque [Espacio]</span>
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onShoot();
              }}
              className="inline-flex items-center gap-1.5 rounded border border-[#d4af72]/45 bg-[#1e1b16] px-2.5 py-1 font-medium text-[#f5cf87] transition-colors hover:bg-[#2c271f] whitespace-nowrap shrink-0"
            >
              <Crosshair className="h-3.5 w-3.5" />
              <span>Ballesta [J]</span>
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onDodge();
              }}
              className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 font-medium transition-colors whitespace-nowrap shrink-0 ${
                hud.dodging
                  ? 'bg-[#2a384a] text-[#a3d4ff] border border-[#6d8cc9]'
                  : 'bg-[#171920] text-[#cfc6b8] border border-white/15 hover:bg-[#222530]'
              }`}
            >
              <Shield className="h-3.5 w-3.5" />
              <span>Esquiva [Shift]</span>
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onPulse();
              }}
              className="inline-flex items-center gap-1.5 rounded border border-[#52ccb4]/45 bg-[#122623] px-2.5 py-1 font-medium text-[#8ef0dc] transition-colors hover:bg-[#193632] whitespace-nowrap shrink-0"
            >
              <Zap className="h-3.5 w-3.5" />
              <span>Pulso [R]</span>
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleLantern();
              }}
              className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 font-medium transition-colors whitespace-nowrap shrink-0 ${
                hud.lanternOn
                  ? 'bg-[#3d2d14] text-[#f5cf87] border border-[#d99e3b]/50'
                  : 'bg-[#171920] text-[#9e978b] border border-white/10'
              }`}
            >
              <Flame className="h-3.5 w-3.5" />
              <span>Farol [F]</span>
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleCrouch();
              }}
              className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 font-medium transition-colors whitespace-nowrap shrink-0 ${
                hud.crouching
                  ? 'bg-[#1c2836] text-[#9ec4f0] border border-[#6d8cc9]/50'
                  : 'bg-[#171920] text-[#cfc6b8] border border-white/10'
              }`}
            >
              <EyeOff className="h-3.5 w-3.5" />
              <span>Sigilo [C]</span>
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleCamera();
              }}
              className="inline-flex items-center gap-1.5 rounded border border-white/15 bg-[#171920] px-2.5 py-1 font-medium text-[#e6dfd5] transition-colors hover:bg-[#212530] whitespace-nowrap shrink-0"
            >
              <Camera className="h-3.5 w-3.5" />
              <span>{hud.cameraPerspective === 'third' ? '3ª [V]' : '1ª [V]'}</span>
            </button>

            <button
              type="button"
              tabIndex={-1}
              data-testid="hud-inspect-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleInspect();
              }}
              className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 font-medium transition-colors whitespace-nowrap shrink-0 ${
                hud.frontInspect
                  ? 'border border-[#f5cf87] bg-[#2c2115] text-[#ffe9be]'
                  : 'border border-white/15 bg-[#171920] text-[#e6dfd5] hover:bg-[#212530]'
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              <span>Retrato [O]</span>
            </button>

            {mode === 'coop_online' && (
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onSendSignal();
                }}
                className="inline-flex items-center gap-1.5 rounded border border-[#b08d57]/40 bg-[#241b14] px-2.5 py-1 font-medium text-[#f0cf95] transition-colors hover:bg-[#33261c] whitespace-nowrap shrink-0"
              >
                <Radio className="h-3.5 w-3.5" />
                <span>Señal [T]</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
