import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  CHAPTERS,
  ChapterConfig,
  ChapterRelic,
  EnemySpawn,
  EpistolaryClue,
} from '../game/chapters';
import {
  CameraPerspective,
  GameMode,
  MAX_PLAYER_LIVES,
  PlayerRole,
  ResourceState,
  clamp,
  computeMeleeSlash,
  computeStealthDetectionRadius,
  consumePlayerLife,
  hasRequiredRelic,
  isChapterPortalUnlocked,
  triggerCrossbowBolt,
  triggerDodgeRoll,
  triggerRepelPulse,
  updateResources,
} from '../game/rules';
import { HeroPersona } from '../game/inspirations';
import {
  ITEM_CATALOG,
  RpgSaveData,
  computeEffectivePlayerStats,
} from '../game/rpgSystem';
import {
  CreatureBehavior,
  CreatureKind,
  WORLD_ZONES,
  ZoneContainer,
  ZoneDoorLink,
  ZoneId,
  ZoneProp,
} from '../game/worldZones';
import { createGothicTextures } from '../three/textures';
import {
  PlayerRig,
  buildAltarRig,
  buildBrazier,
  buildClueLectern,
  buildDeadTree,
  buildGargoylePlinth,
  buildGothicPillar,
  buildPlayerRig,
  buildPortalArch,
  buildRelicPedestal,
  buildSarcophagus,
  buildStainedGlassWindow,
  buildTombstone,
} from '../three/models';
import {
  DraculaCoffinRig,
  InteractiveContainerRig,
  InteractivePropRig,
  ZoneDoorRig,
  buildDraculaCoffinRig,
  buildExtendedCreatureRig,
  buildInteractiveContainerRig,
  buildInteractivePropRig,
  buildZoneDoorRig,
} from '../three/worldProps';
import { gothicAudio } from '../audio/gothicAudio';
import {
  NetEnemySync,
  RemotePlayerState,
  multiplayerClient,
} from '../net/multiplayerClient';

export interface InteractionPrompt {
  type:
    | 'clue'
    | 'relic'
    | 'altar'
    | 'puzzle'
    | 'portal'
    | 'brazier'
    | 'container'
    | 'prop'
    | 'door'
    | 'coffin';
  id: string;
  label: string;
  locked?: boolean;
}

export interface HudSnapshot {
  resources: ResourceState;
  maxVitality: number;
  maxGalvanic: number;
  lives: number;
  maxLives: number;
  lifeShieldLeft: number;
  invisibilityLeft: number;
  strengthLeft: number;
  lanternOn: boolean;
  crouching: boolean;
  dodging: boolean;
  cameraPerspective: CameraPerspective;
  frontInspect: boolean;
  stealthExposed: boolean;
  inSafeLight: boolean;
  nearEnemyDist: number;
  enemiesRemaining: number;
  enemiesTotal: number;
  comboCount: number;
  bossInfo: { name: string; hp: number; maxHp: number; defeated: boolean } | null;
  prompt: InteractionPrompt | null;
  partnerDist: number | null;
  playerPos: { x: number; z: number; yaw: number };
  enemyPositions: Array<{
    id: string;
    x: number;
    z: number;
    alerted: boolean;
    stunned: boolean;
    defeated: boolean;
    isBoss?: boolean;
  }>;
  interactables: Array<{
    id: string;
    x: number;
    z: number;
    kind: 'container' | 'door' | 'prop';
    opened?: boolean;
    locked?: boolean;
  }>;
}

export interface VirtualControlState {
  moveX: number;
  moveZ: number;
  yawDelta: number;
}

interface GameViewportProps {
  gameState: 'title' | 'playing' | 'paused' | 'gameover';
  chapterIndex: number;
  currentZoneId: ZoneId;
  rpgSave: RpgSaveData;
  mode: GameMode;
  localRole: PlayerRole;
  heroPersona: HeroPersona;
  collectedClues: string[];
  collectedRelics: string[];
  activatedAltars: string[];
  solvedPuzzles: string[];
  remotePlayers: Record<string, RemotePlayerState>;
  remoteEnemies: NetEnemySync[];
  isHost: boolean;
  resetSignal: number;
  slashSignal: number;
  shootSignal: number;
  dodgeSignal: number;
  pulseSignal: number;
  interactSignal: number;
  toggleLanternSignal: number;
  toggleCrouchSignal: number;
  toggleCameraSignal: number;
  toggleInspectSignal: number;
  diaryBoostSignal: number;
  potionEffectSignal?: {
    id: string;
    seq: number;
    heal?: number;
    energy?: number;
    invis?: number;
    strength?: number;
  } | null;
  pendingAmbushSignal?: {
    seq: number;
    name: string;
    kind: CreatureKind;
    isVampire?: boolean;
  } | null;
  zoneSpawnPos?: { x: number; z: number; seq: number } | null;
  virtualInputRef: React.MutableRefObject<VirtualControlState>;
  onHudUpdate: (hud: HudSnapshot) => void;
  onOpenClue: (clue: EpistolaryClue) => void;
  onCollectRelic: (relic: ChapterRelic) => void;
  onActivateAltar: (altarId: string) => void;
  onOpenPuzzle: () => void;
  onRelicMissing: (relicName: string) => void;
  onReachPortal: () => void;
  onOpenContainer: (container: ZoneContainer) => void;
  onTriggerProp: (prop: ZoneProp) => void;
  onDraculaEmerges: (coffinId: string) => void;
  onTravelDoor: (door: ZoneDoorLink) => void;
  onEnemyBanished?: (
    enemyName: string,
    isBoss?: boolean,
    meta?: { id: string; isVampire?: boolean; usedStake?: boolean; behavior?: CreatureBehavior },
  ) => void;
  onStakeHitVampire?: () => void;
  onBrazierInteract?: () => void;
  onLifeLost?: (livesLeft: number, cause: string) => void;
  onPlayerDefeated: (cause: string) => void;
  onCameraNotice?: (msg: string) => void;
}

// Pre-allocated scratch math objects (zero GC in render loop)
const _vecA = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _camDesired = new THREE.Vector3();
const _rayDir = new THREE.Vector3();
const _dummy = new THREE.Object3D();

interface ObstacleBox {
  x: number;
  z: number;
  radius: number;
}

interface ActiveEnemy {
  id: string;
  name: string;
  archetype: CreatureKind;
  behavior: CreatureBehavior;
  isBoss: boolean;
  isVampire: boolean;
  homeX: number;
  homeZ: number;
  x: number;
  z: number;
  yaw: number;
  patrolRadius: number;
  speed: number;
  damage: number;
  hp: number;
  maxHp: number;
  defeated: boolean;
  banishTimer: number;
  hitFlashTimer: number;
  phase: number;
  stunTimer: number;
  windupTimer: number;
  cooldownTimer: number;
  rangedCooldown: number;
  rig: ReturnType<typeof buildExtendedCreatureRig>;
}

interface PooledProjectile {
  active: boolean;
  fromEnemy: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  damage: number;
  life: number;
  mesh: THREE.Mesh;
}

export const GameViewport: React.FC<GameViewportProps> = (props) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const vignetteRef = useRef<HTMLDivElement | null>(null);
  const propsRef = useRef(props);
  propsRef.current = props;

  // Live simulation refs accessible from signal watchers
  const simRef = useRef({
    px: 0,
    pz: 14.5,
    pyaw: 0,
    camYaw: 0,
    lanternOn: true,
    crouching: false,
    cameraPerspective: 'third' as CameraPerspective,
    frontInspect: false,
    snapCameraNextFrame: true,
    prevGameState: props.gameState as 'title' | 'playing' | 'paused' | 'gameover',
    resources: {
      vitality: 100,
      lanternOil: 100,
      sanity: 100,
      galvanicCharge: 100,
    } as ResourceState,
    lives: MAX_PLAYER_LIVES,
    lifeShieldTimer: 0,
    trauma: 0,
    hitstop: 0,
    pulseAnim: 0,
    slashAnim: 0,
    slashCooldown: 0,
    shootCooldown: 0,
    comboStep: 0,
    comboCount: 0,
    comboTimer: 0,
    dodgeTimer: 0,
    dodgeIframes: 0,
    dodgeCooldown: 0,
    dodgeDirX: 0,
    dodgeDirZ: -1,
    autoInteractCooldown: 0,
    footstepAccum: 0,
    lastNetSend: 0,
    lastHudSend: 0,
    lastEnemySyncSend: 0,
    invisibilityTimer: 0,
    strengthTimer: 0,
    trapDamageFn: null as ((dmg: number, cause: string) => void) | null,
    activeChapterIdx: -1,
    activeZoneId: '' as string,
    activeRole: props.localRole,
    activePersona: props.heroPersona,
    currentPrompt: null as InteractionPrompt | null,
    enemies: [] as ActiveEnemy[],
    obstacles: [] as ObstacleBox[],
    spawnBoltFn: null as
      | ((fromEnemy: boolean, x: number, y: number, z: number, vx: number, vz: number, dmg: number) => void)
      | null,
    spawnCoffinDraculaFn: null as ((x: number, z: number) => void) | null,
    spawnAmbushFn: null as
      | ((name: string, kind: CreatureKind, isVampire?: boolean) => void)
      | null,
    flashMirrorFn: null as ((propId: string) => void) | null,
  });

  // Trigger handlers from React buttons/mobile controls
  useEffect(() => {
    if (props.slashSignal > 0) triggerMeleeFromSim();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.slashSignal]);

  useEffect(() => {
    if (props.shootSignal > 0) triggerCrossbowFromSim();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.shootSignal]);

  useEffect(() => {
    if (props.dodgeSignal > 0) triggerDodgeFromSim();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.dodgeSignal]);

  useEffect(() => {
    if (props.pulseSignal > 0) triggerRepelFromSim();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.pulseSignal]);

  useEffect(() => {
    if (props.interactSignal > 0) triggerInteractFromSim();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.interactSignal]);

  useEffect(() => {
    if (props.toggleLanternSignal > 0) {
      const sim = simRef.current;
      sim.lanternOn = !sim.lanternOn;
      gothicAudio.playLanternToggle(sim.lanternOn);
    }
  }, [props.toggleLanternSignal]);

  useEffect(() => {
    if (props.toggleCrouchSignal > 0) {
      simRef.current.crouching = !simRef.current.crouching;
    }
  }, [props.toggleCrouchSignal]);

  useEffect(() => {
    if (props.toggleCameraSignal > 0) {
      simRef.current.cameraPerspective =
        simRef.current.cameraPerspective === 'third' ? 'first' : 'third';
      simRef.current.frontInspect = false;
      propsRef.current.onCameraNotice?.(
        simRef.current.cameraPerspective === 'first'
          ? 'Vista 1ª Persona (pulsa [V] para ver tu personaje)'
          : 'Vista 3ª Persona',
      );
    }
  }, [props.toggleCameraSignal]);

  useEffect(() => {
    if (props.toggleInspectSignal > 0) {
      simRef.current.cameraPerspective = 'third';
      simRef.current.frontInspect = !simRef.current.frontInspect;
      simRef.current.snapCameraNextFrame = true;
      propsRef.current.onCameraNotice?.(
        simRef.current.frontInspect
          ? 'Vista Retrato frontal [O]'
          : 'Cámara de exploración [O]',
      );
    }
  }, [props.toggleInspectSignal]);

  useEffect(() => {
    if (props.diaryBoostSignal > 0) {
      const res = simRef.current.resources;
      const stats = computeEffectivePlayerStats(propsRef.current.rpgSave);
      res.sanity = clamp(res.sanity + 15, 0, 100);
      res.galvanicCharge = clamp(res.galvanicCharge + 12, 0, stats.maxEnergy);
    }
  }, [props.diaryBoostSignal]);

  useEffect(() => {
    if (!props.potionEffectSignal) return;
    const sim = simRef.current;
    const stats = computeEffectivePlayerStats(propsRef.current.rpgSave);
    const eff = props.potionEffectSignal;
    if (eff.heal) {
      sim.resources.vitality = clamp(sim.resources.vitality + eff.heal, 0, stats.maxHp);
      sim.resources.sanity = clamp(sim.resources.sanity + 15, 0, 100);
    }
    if (eff.energy) {
      sim.resources.galvanicCharge = clamp(
        sim.resources.galvanicCharge + eff.energy,
        0,
        stats.maxEnergy,
      );
      sim.resources.lanternOil = clamp(sim.resources.lanternOil + 30, 0, 100);
    }
    if (eff.invis) {
      sim.invisibilityTimer = Math.max(sim.invisibilityTimer, eff.invis);
    }
    if (eff.strength) {
      sim.strengthTimer = Math.max(sim.strengthTimer, eff.strength);
    }
  }, [props.potionEffectSignal]);

  useEffect(() => {
    if (props.pendingAmbushSignal && simRef.current.spawnAmbushFn) {
      const amb = props.pendingAmbushSignal;
      simRef.current.spawnAmbushFn(amb.name, amb.kind, amb.isVampire);
    }
  }, [props.pendingAmbushSignal]);

  useEffect(() => {
    if (props.zoneSpawnPos) {
      simRef.current.px = clamp(props.zoneSpawnPos.x, -12.4, 12.4);
      simRef.current.pz = clamp(props.zoneSpawnPos.z, -17.2, 16.2);
      simRef.current.pyaw = 0;
      simRef.current.camYaw = 0;
      simRef.current.cameraPerspective = 'third';
      simRef.current.frontInspect = false;
      simRef.current.snapCameraNextFrame = true;
    }
  }, [props.zoneSpawnPos]);

  useEffect(() => {
    if (props.resetSignal > 0) {
      const sim = simRef.current;
      sim.px =
        propsRef.current.mode === 'coop_online' && propsRef.current.localRole === 'promethean'
          ? 1.5
          : 0;
      sim.pz = 14.5;
      sim.pyaw = 0;
      sim.camYaw = 0;
      sim.lanternOn = true;
      sim.crouching = false;
      sim.cameraPerspective = 'third';
      sim.frontInspect = false;
      sim.snapCameraNextFrame = true;
      const stats = computeEffectivePlayerStats(propsRef.current.rpgSave);
      sim.resources = {
        vitality: stats.maxHp,
        lanternOil: 100,
        sanity: 100,
        galvanicCharge: stats.maxEnergy,
      };
      sim.lives = MAX_PLAYER_LIVES;
      sim.lifeShieldTimer = 0;
      sim.invisibilityTimer = 0;
      sim.strengthTimer = 0;
      sim.trauma = 0;
      sim.hitstop = 0;
      sim.pulseAnim = 0;
      sim.slashAnim = 0;
      sim.slashCooldown = 0;
      sim.shootCooldown = 0;
      sim.comboStep = 0;
      sim.comboCount = 0;
      sim.comboTimer = 0;
      sim.dodgeTimer = 0;
      sim.dodgeIframes = 0;
      sim.dodgeCooldown = 0;
      sim.autoInteractCooldown = 0;
      for (const en of sim.enemies) {
        en.x = en.homeX;
        en.z = en.homeZ;
        en.hp = en.maxHp;
        en.defeated = false;
        en.banishTimer = 0;
        en.hitFlashTimer = 0;
        en.stunTimer = 0;
        en.windupTimer = 0;
        en.cooldownTimer = 0;
        en.rangedCooldown = 1.5;
        en.rig.group.visible = true;
        en.rig.group.scale.setScalar(1);
        en.rig.hpBarGroup.visible = true;
        en.rig.hpFill.scale.x = 1;
        en.rig.hpFill.position.x = 0;
      }
    }
  }, [props.resetSignal]);

  function applyPlayerDamage(rawDmg: number, cause: string, traumaAmount = 0.55) {
    const p = propsRef.current;
    const sim = simRef.current;
    if (sim.dodgeIframes > 0 || sim.lifeShieldTimer > 0) return;

    const stats = computeEffectivePlayerStats(p.rpgSave);
    const reduced = Math.max(3, Math.round(rawDmg * (1 - stats.defenseReduction)));
    sim.resources = {
      ...sim.resources,
      vitality: clamp(sim.resources.vitality - reduced, 0, stats.maxHp),
    };
    sim.trauma = Math.min(1, Math.max(sim.trauma, traumaAmount));
    gothicAudio.playHurt();

    if (sim.resources.vitality <= 0) {
      const outcome = consumePlayerLife(sim.lives, stats.maxHp);
      sim.lives = outcome.livesLeft;
      if (outcome.gameOver) {
        p.onPlayerDefeated(cause);
      } else {
        sim.resources = {
          ...sim.resources,
          vitality: outcome.restoredHp,
        };
        sim.lifeShieldTimer = 2.4;
        sim.trauma = 0.8;
        // Brief knockback & stun so player gets a fair breath after losing a life
        for (const en of sim.enemies) {
          if (en.defeated) continue;
          const dx = en.x - sim.px;
          const dz = en.z - sim.pz;
          const d = Math.hypot(dx, dz) || 1;
          if (d < 4.8) {
            en.x = clamp(en.x + (dx / d) * 3.2, -12.4, 12.4);
            en.z = clamp(en.z + (dz / d) * 3.2, -17, 17);
            en.stunTimer = Math.max(en.stunTimer, 0.9);
            en.windupTimer = 0;
          }
        }
        p.onLifeLost?.(outcome.livesLeft, cause);
      }
    }
  }

  function damageEnemy(
    en: ActiveEnemy,
    dmg: number,
    knockX: number,
    knockZ: number,
    usedStake = false,
  ) {
    const p = propsRef.current;
    const sim = simRef.current;
    const stats = computeEffectivePlayerStats(p.rpgSave);

    en.hp = Math.max(0, en.hp - dmg);
    en.hitFlashTimer = 0.08;
    sim.comboCount++;
    sim.comboTimer = 4.2;

    if (stats.lifestealOnHit > 0) {
      sim.resources.vitality = clamp(
        sim.resources.vitality + stats.lifestealOnHit,
        0,
        stats.maxHp,
      );
    }

    if (usedStake && en.isVampire) {
      gothicAudio.playStakeFinisher();
      p.onStakeHitVampire?.();
    }

    const barW = en.isBoss ? 1.5 : 1.1;
    const hpRatio = Math.max(0.001, en.hp / en.maxHp);
    en.rig.hpFill.scale.x = hpRatio;
    en.rig.hpFill.position.x = -(1 - hpRatio) * (barW * 0.5);

    if (en.hp <= 0) {
      en.defeated = true;
      en.banishTimer = 0.65;
      en.stunTimer = 0;
      en.windupTimer = 0;
      en.rig.detectRing.visible = false;
      en.rig.telegraphRing.visible = false;
      en.rig.hpBarGroup.visible = false;
      sim.hitstop = 0.055;
      sim.trauma = Math.min(1, sim.trauma + 0.45);
      sim.resources = {
        ...sim.resources,
        vitality: clamp(sim.resources.vitality + (en.isBoss ? 25 : 12), 0, stats.maxHp),
        sanity: clamp(sim.resources.sanity + (en.isBoss ? 22 : 14), 0, 100),
        lanternOil: clamp(sim.resources.lanternOil + 12, 0, 100),
      };
      gothicAudio.playAltarActivate();
      p.onEnemyBanished?.(en.name, en.isBoss, {
        id: en.id,
        isVampire: en.isVampire,
        usedStake,
        behavior: en.behavior,
      });
    } else {
      en.stunTimer = en.isBoss ? 0.55 : 0.85;
      en.windupTimer = 0;
      en.x = clamp(en.x + knockX, -12.4, 12.4);
      en.z = clamp(en.z + knockZ, -17, 16);
    }
  }

  function triggerMeleeFromSim() {
    const p = propsRef.current;
    if (p.gameState !== 'playing') return;
    const sim = simRef.current;
    if (sim.slashCooldown > 0) return;

    const stats = computeEffectivePlayerStats(p.rpgSave);
    const equippedWeapon = ITEM_CATALOG[p.rpgSave.equippedWeaponId];
    const isStakeEquipped = p.rpgSave.equippedWeaponId === 'weapon_silver_stake';

    const slash = computeMeleeSlash(sim.comboStep, sim.comboCount, p.localRole);
    const strengthMult = sim.strengthTimer > 0 ? 1.6 : 1.0;
    const baseRpgDmg = (slash.damage + stats.attackBonus) * stats.damageMultiplier * strengthMult;

    sim.comboStep = slash.nextStep;
    sim.slashAnim = 0.24;
    sim.slashCooldown = slash.isFinisher ? 0.44 : 0.28;
    sim.crouching = false;

    const aimYaw = sim.cameraPerspective === 'first' ? sim.camYaw : sim.pyaw;
    sim.pyaw = aimYaw;
    const fwdX = -Math.sin(aimYaw);
    const fwdZ = -Math.cos(aimYaw);

    gothicAudio.playSwordSlash(slash.isFinisher);

    let hitAny = false;
    for (const enemy of sim.enemies) {
      if (enemy.defeated) continue;
      const dx = enemy.x - sim.px;
      const dz = enemy.z - sim.pz;
      const d = Math.hypot(dx, dz);
      if (d <= slash.range) {
        const dot = d > 0.05 ? (dx / d) * fwdX + (dz / d) * fwdZ : 1;
        if (d <= 1.65 || dot >= slash.cosHalfAngle) {
          const nx = d > 0.05 ? dx / d : fwdX;
          const nz = d > 0.05 ? dz / d : fwdZ;
          const vampireMult = enemy.isVampire ? (equippedWeapon?.vampireMultiplier || 1.15) : 1.0;
          const finalDmg = Math.round(baseRpgDmg * vampireMult);
          damageEnemy(
            enemy,
            finalDmg,
            nx * slash.knockback,
            nz * slash.knockback,
            isStakeEquipped,
          );
          hitAny = true;
        }
      }
    }

    if (hitAny) {
      sim.hitstop = slash.isFinisher ? 0.05 : 0.03;
      sim.trauma = Math.min(1, sim.trauma + (slash.isFinisher ? 0.36 : 0.2));
    }
  }

  function triggerCrossbowFromSim() {
    const p = propsRef.current;
    if (p.gameState !== 'playing') return;
    const sim = simRef.current;
    if (sim.shootCooldown > 0 || !sim.spawnBoltFn) return;

    const stats = computeEffectivePlayerStats(p.rpgSave);
    const shot = triggerCrossbowBolt(sim.resources, sim.comboCount, p.localRole);
    if (!shot.allowed) return;
    sim.resources = shot.nextResources;
    sim.shootCooldown = 0.22;

    const aimYaw = sim.cameraPerspective === 'first' ? sim.camYaw : sim.pyaw;
    sim.pyaw = aimYaw;
    const fx = -Math.sin(aimYaw);
    const fz = -Math.cos(aimYaw);
    const rpgBoltDmg = Math.round(
      (shot.damage + Math.round(stats.attackBonus * 0.5)) *
        stats.damageMultiplier *
        (sim.strengthTimer > 0 ? 1.35 : 1.0),
    );
    sim.spawnBoltFn(
      false,
      sim.px + fx * 0.65,
      1.26,
      sim.pz + fz * 0.65,
      fx * shot.speed,
      fz * shot.speed,
      rpgBoltDmg,
    );
    sim.trauma = Math.min(1, sim.trauma + 0.14);
    gothicAudio.playCrossbowShot();
  }

  function triggerDodgeFromSim() {
    const p = propsRef.current;
    if (p.gameState !== 'playing') return;
    const sim = simRef.current;
    const res = triggerDodgeRoll(sim.dodgeCooldown, sim.resources);
    if (!res.allowed) return;
    sim.dodgeTimer = res.duration;
    sim.dodgeIframes = res.iframeDuration;
    sim.dodgeCooldown =
      p.heroPersona === 'nocturnal_winged' ? res.cooldown * 0.72 : res.cooldown;
    sim.crouching = false;

    const aimYaw = sim.cameraPerspective === 'first' ? sim.camYaw : sim.pyaw;
    sim.dodgeDirX = -Math.sin(aimYaw);
    sim.dodgeDirZ = -Math.cos(aimYaw);
    gothicAudio.playDodgeRoll();
  }

  function triggerRepelFromSim() {
    const p = propsRef.current;
    if (p.gameState !== 'playing') return;
    const sim = simRef.current;
    const res = triggerRepelPulse(sim.resources, p.localRole);
    if (!res.allowed) return;
    const stats = computeEffectivePlayerStats(p.rpgSave);
    sim.resources = res.nextResources;
    sim.trauma = Math.min(1, sim.trauma + 0.45);
    sim.pulseAnim = 1.0;
    gothicAudio.playPulse();

    for (const enemy of sim.enemies) {
      if (enemy.defeated) continue;
      const dx = enemy.x - sim.px;
      const dz = enemy.z - sim.pz;
      const d = Math.hypot(dx, dz);
      if (d <= res.radius) {
        const nx = d > 0.01 ? dx / d : 0;
        const nz = d > 0.01 ? dz / d : -1;
        damageEnemy(
          enemy,
          Math.round(res.pulsePower * stats.damageMultiplier),
          nx * 4.2,
          nz * 4.2,
        );
        if (!enemy.defeated) {
          enemy.stunTimer = Math.max(enemy.stunTimer, 2.8);
        }
      }
    }
  }

  function triggerInteractFromSim(overridePrompt?: InteractionPrompt | null) {
    const p = propsRef.current;
    if (p.gameState !== 'playing') return;
    const prompt = overridePrompt || simRef.current.currentPrompt;
    if (!prompt) return;
    const chapter = CHAPTERS[p.chapterIndex];
    const zone = WORLD_ZONES[p.currentZoneId] || WORLD_ZONES.castle_dracula;

    if (prompt.type === 'container') {
      const container = zone.containers.find((c) => c.id === prompt.id);
      if (container) {
        simRef.current.autoInteractCooldown = 1.2;
        p.onOpenContainer(container);
      }
      return;
    }

    if (prompt.type === 'coffin') {
      simRef.current.autoInteractCooldown = 2.0;
      p.onDraculaEmerges(prompt.id);
      return;
    }

    if (prompt.type === 'prop') {
      const prop = zone.props.find((pr) => pr.id === prompt.id);
      if (prop) {
        simRef.current.autoInteractCooldown = 1.4;
        if (prop.kind === 'mirror') simRef.current.flashMirrorFn?.(prop.id);
        p.onTriggerProp(prop);
      }
      return;
    }

    if (prompt.type === 'door') {
      const door = zone.doors.find((dr) => dr.id === prompt.id);
      if (door) {
        simRef.current.autoInteractCooldown = 1.4;
        p.onTravelDoor(door);
      }
      return;
    }

    if (!chapter) return;

    if (prompt.type === 'clue') {
      const clue = chapter.clues.find((c) => c.id === prompt.id);
      if (clue) {
        simRef.current.autoInteractCooldown = 2.8;
        gothicAudio.playClueOpen();
        p.onOpenClue(clue);
      }
    } else if (prompt.type === 'relic') {
      const relic = chapter.relics.find((r) => r.id === prompt.id);
      if (relic) {
        simRef.current.autoInteractCooldown = 1.0;
        gothicAudio.playAltarActivate();
        p.onCollectRelic(relic);
      }
    } else if (prompt.type === 'altar') {
      const altar = chapter.altars.find((a) => a.id === prompt.id);
      if (altar && !hasRequiredRelic(p.collectedRelics, altar.requiredRelicId)) {
        const req = chapter.relics.find((r) => r.id === altar.requiredRelicId);
        simRef.current.autoInteractCooldown = 2.2;
        p.onRelicMissing(req?.name || 'Reliquia Sagrada');
        return;
      }
      simRef.current.autoInteractCooldown = 1.0;
      gothicAudio.playAltarActivate();
      p.onActivateAltar(prompt.id);
    } else if (prompt.type === 'puzzle') {
      if (!hasRequiredRelic(p.collectedRelics, chapter.puzzle.requiredRelicId)) {
        const req = chapter.relics.find((r) => r.id === chapter.puzzle.requiredRelicId);
        simRef.current.autoInteractCooldown = 2.4;
        p.onRelicMissing(req?.name || 'Reliquia del Santuario');
        return;
      }
      simRef.current.autoInteractCooldown = 3.2;
      p.onOpenPuzzle();
    } else if (prompt.type === 'portal') {
      simRef.current.autoInteractCooldown = 2.5;
      p.onReachPortal();
    } else if (prompt.type === 'brazier') {
      const stats = computeEffectivePlayerStats(p.rpgSave);
      simRef.current.resources = {
        ...simRef.current.resources,
        lanternOil: clamp(simRef.current.resources.lanternOil + 25, 0, 100),
        sanity: clamp(simRef.current.resources.sanity + 18, 0, 100),
        vitality: clamp(simRef.current.resources.vitality + 22, 0, stats.maxHp),
      };
      gothicAudio.playLanternToggle(true);
      p.onBrazierInteract?.();
    }
  }

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(
      container.clientWidth || window.innerWidth,
      container.clientHeight || window.innerHeight,
    );

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      65,
      (container.clientWidth || 1280) / (container.clientHeight || 720),
      0.1,
      140,
    );

    const hemiLight = new THREE.HemisphereLight(0x26324d, 0x0d0b0c, 0.46);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xaec6ef, 0.94);
    keyLight.position.set(14, 24, 16);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -22;
    keyLight.shadow.camera.right = 22;
    keyLight.shadow.camera.top = 22;
    keyLight.shadow.camera.bottom = -22;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x9c463c, 0.54);
    rimLight.position.set(-14, 10, -18);
    scene.add(rimLight);

    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    // Pooled Weather Particles
    const particleCount = 72;
    const particleGeo = new THREE.BoxGeometry(0.024, 0.3, 0.024);
    const particleMat = new THREE.MeshBasicMaterial({
      color: 0xc2d4ea,
      transparent: true,
      opacity: 0.48,
    });
    const particleMesh = new THREE.InstancedMesh(particleGeo, particleMat, particleCount);
    particleMesh.frustumCulled = false;
    const pData = Array.from({ length: particleCount }, (_, i) => ({
      x: ((i * 7.3) % 26) - 13,
      y: 0.3 + ((i * 1.37) % 7.5),
      z: ((i * 5.7) % 36) - 18,
      speed: 2.2 + (i % 5) * 0.45,
      phase: i * 0.7,
    }));
    scene.add(particleMesh);

    // Pooled 3D Shockwave Ring for Galvanic Holy Nova
    const pulseWaveGeo = new THREE.RingGeometry(0.75, 1.0, 36);
    pulseWaveGeo.rotateX(-Math.PI / 2);
    const pulseWaveMat = new THREE.MeshBasicMaterial({
      color: 0x63f2cf,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const pulseWaveMesh = new THREE.Mesh(pulseWaveGeo, pulseWaveMat);
    pulseWaveMesh.position.y = 0.08;
    scene.add(pulseWaveMesh);

    // Zero-GC Pooled Projectiles (Player Silver Bolts + Vampire Crimson Blood Orbs)
    const projectileCount = 18;
    const boltGeo = new THREE.SphereGeometry(0.14, 8, 8);
    const playerBoltMat = new THREE.MeshBasicMaterial({ color: 0x6cd4ff });
    const enemyOrbMat = new THREE.MeshBasicMaterial({ color: 0xff3038 });
    const projectiles: PooledProjectile[] = Array.from({ length: projectileCount }, () => {
      const m = new THREE.Mesh(boltGeo, playerBoltMat);
      m.visible = false;
      scene.add(m);
      return {
        active: false,
        fromEnemy: false,
        x: 0,
        y: 1.2,
        z: 0,
        vx: 0,
        vz: 0,
        damage: 0,
        life: 0,
        mesh: m,
      };
    });

    simRef.current.spawnBoltFn = (fromEnemy, x, y, z, vx, vz, dmg) => {
      const slot = projectiles.find((pr) => !pr.active);
      if (!slot) return;
      slot.active = true;
      slot.fromEnemy = fromEnemy;
      slot.x = x;
      slot.y = y;
      slot.z = z;
      slot.vx = vx;
      slot.vz = vz;
      slot.damage = dmg;
      slot.life = fromEnemy ? 2.6 : 1.3;
      slot.mesh.material = fromEnemy ? enemyOrbMat : playerBoltMat;
      slot.mesh.scale.setScalar(fromEnemy ? 1.55 : 0.85);
      slot.mesh.position.set(x, y, z);
      slot.mesh.visible = true;
    };

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    let localRig: PlayerRig | null = null;
    let remoteRig: PlayerRig | null = null;

    let containerNodes: Array<{
      data: ZoneContainer;
      rig: InteractiveContainerRig;
      openProgress: number;
    }> = [];
    let propNodes: Array<{
      data: ZoneProp;
      rig: InteractivePropRig;
      ghostFlash: number;
    }> = [];
    let coffinNodes: Array<{
      data: ZoneProp;
      rig: DraculaCoffinRig;
      emerged: boolean;
      riseProgress: number;
      spawnedBoss: boolean;
    }> = [];
    let doorNodes: Array<{
      data: ZoneDoorLink;
      rig: ZoneDoorRig;
    }> = [];
    let zoneBraziers: Array<{ x: number; z: number }> = [];

    let clueNodes: Array<{
      clue: EpistolaryClue;
      beacon: THREE.Mesh;
      beam: THREE.Mesh;
      group: THREE.Group;
    }> = [];
    let relicNodes: Array<{
      relic: ChapterRelic;
      artifact: THREE.Group;
      beam: THREE.Mesh;
      group: THREE.Group;
    }> = [];
    let altarNodes: Array<{
      id: string;
      label: string;
      requiredRelicId?: string;
      crystal: THREE.Mesh;
      ring: THREE.Mesh;
      beam: THREE.Mesh;
      x: number;
      z: number;
    }> = [];
    let puzzleNode: {
      x: number;
      z: number;
      crystal: THREE.Mesh;
      beam: THREE.Mesh;
    } | null = null;
    let portalNode: ReturnType<typeof buildPortalArch> | null = null;
    let brazierFlames: THREE.Mesh[] = [];
    let mistPatches: Array<{
      mesh: THREE.Mesh;
      baseX: number;
      baseZ: number;
      phase: number;
    }> = [];
    let raycastWalls: THREE.Object3D[] = [];
    let activeTextureRefs: { shadowDiscMap: THREE.Texture } | null = null;
    let dynamicStoneMat: THREE.MeshStandardMaterial | null = null;

    const disposables: Array<{ dispose: () => void }> = [];

    function clearWorld() {
      while (worldGroup.children.length > 0) {
        worldGroup.remove(worldGroup.children[0]);
      }
      for (const d of disposables) {
        d.dispose();
      }
      disposables.length = 0;
      simRef.current.obstacles = [];
      containerNodes = [];
      propNodes = [];
      coffinNodes = [];
      doorNodes = [];
      zoneBraziers = [];
      clueNodes = [];
      relicNodes = [];
      altarNodes = [];
      puzzleNode = null;
      portalNode = null;
      brazierFlames = [];
      mistPatches = [];
      raycastWalls = [];
      simRef.current.enemies = [];
      for (const pr of projectiles) {
        pr.active = false;
        pr.mesh.visible = false;
      }
    }

    function buildChapterWorld(
      chapter: ChapterConfig,
      zoneId: ZoneId,
      role: PlayerRole,
      persona: HeroPersona,
    ) {
      clearWorld();

      const zone = WORLD_ZONES[zoneId] || WORLD_ZONES.castle_dracula;
      const isCampaignFloor = zoneId === 'castle_dracula';
      const effectiveSetting = isCampaignFloor ? chapter.setting : zone.setting;

      scene.background = new THREE.Color(zone.atmosphereColor);
      scene.fog = new THREE.FogExp2(zone.fogColor, zone.fogDensity * 1.05);
      keyLight.color.setHex(zone.keyLightColor);
      hemiLight.color.setHex(zone.hemiSkyColor);
      hemiLight.groundColor.setHex(zone.hemiGroundColor);

      particleMat.color.setHex(
        zoneId === 'creature_garden'
          ? 0xffd166
          : zoneId === 'catacombs'
            ? 0xa8d8ff
            : zoneId === 'frankenstein_lab'
              ? 0xc978ff
              : zoneId === 'castle_dracula'
                ? 0x99ccff
                : effectiveSetting === 'arctic'
                  ? 0xe8f4ff
                  : 0xaec2db,
      );

      const tex = createGothicTextures(effectiveSetting, maxAniso);
      activeTextureRefs = { shadowDiscMap: tex.shadowDiscMap };
      disposables.push(
        tex.floorMap,
        tex.floorBump,
        tex.floorRoughness,
        tex.stoneMap,
        tex.stoneBump,
        tex.carpetMap,
        tex.stainedGlassMap,
        tex.woodPanelMap,
        tex.mistMap,
        tex.moonMap,
        tex.shadowDiscMap,
        tex.grassMap,
        tex.plankDeckMap,
        tex.labTileMap,
      );

      const floorMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map:
          zoneId === 'creature_garden'
            ? tex.grassMap
            : zoneId === 'frankenstein_lab'
              ? tex.labTileMap
              : zoneId === 'catacombs'
                ? tex.plankDeckMap
                : tex.floorMap,
        ...(zoneId === 'castle_dracula' ? { bumpMap: tex.floorBump, bumpScale: 0.05 } : {}),
        roughness: zoneId === 'frankenstein_lab' ? 0.42 : zoneId === 'creature_garden' ? 0.96 : 0.82,
        metalness: zoneId === 'frankenstein_lab' ? 0.42 : 0.06,
      });
      const stoneMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: tex.stoneMap,
        bumpMap: tex.stoneBump,
        bumpScale: 0.06,
        roughness: 0.85,
        metalness: 0.08,
      });
      dynamicStoneMat = stoneMat;
      const trimMat = new THREE.MeshStandardMaterial({
        color:
          effectiveSetting === 'ingolstadt'
            ? 0x2f403d
            : effectiveSetting === 'arctic'
              ? 0x3b5269
              : 0x2c262a,
        roughness: 0.58,
        metalness: 0.25,
      });
      const brassMat = new THREE.MeshStandardMaterial({
        color: zoneId === 'treasure_chamber' ? 0xffd166 : 0xc99c4d,
        roughness: 0.24,
        metalness: 0.9,
      });
      const woodMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: tex.woodPanelMap,
        roughness: 0.82,
        metalness: 0.05,
      });
      const ironMat = new THREE.MeshStandardMaterial({
        color: 0x1a1c21,
        roughness: 0.38,
        metalness: 0.82,
      });
      const barkMat = new THREE.MeshStandardMaterial({
        color: 0x1b1716,
        roughness: 0.94,
        metalness: 0.02,
      });
      disposables.push(floorMat, stoneMat, trimMat, brassMat, woodMat, ironMat, barkMat);

      const isDemeterDeck = zoneId === 'catacombs';
      const isVoltaicLab = zoneId === 'frankenstein_lab';
      const isWolfForest = zoneId === 'creature_garden';

      const outerGroundGeo = new THREE.PlaneGeometry(180, 180);
      outerGroundGeo.rotateX(-Math.PI / 2);
      const outerGround = new THREE.Mesh(
        outerGroundGeo,
        new THREE.MeshStandardMaterial({
          color: isDemeterDeck
            ? 0x0b426b
            : isWolfForest
              ? 0x183822
              : isVoltaicLab
                ? 0x0a2629
                : isCampaignFloor
                  ? chapter.atmosphereColor
                  : zone.atmosphereColor,
          roughness: isDemeterDeck ? 0.2 : 0.94,
          metalness: isDemeterDeck ? 0.55 : 0.05,
        }),
      );
      outerGround.position.y = isDemeterDeck ? -0.55 : -0.04;
      worldGroup.add(outerGround);

      if (isDemeterDeck) {
        // Stormy open-ocean ship deck: warm honey-oak plank deck, raised striped sail, golden dusk horizon!
        const deckMat = new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: tex.plankDeckMap,
          roughness: 0.72,
          metalness: 0.08,
        });
        const hullSideMat = new THREE.MeshStandardMaterial({
          color: 0x422614,
          roughness: 0.85,
        });
        const sailMat = new THREE.MeshStandardMaterial({
          color: 0xf2dfc4,
          side: THREE.DoubleSide,
          roughness: 0.9,
        });
        const crateMat = new THREE.MeshStandardMaterial({
          color: 0xa67443,
          map: tex.plankDeckMap,
          roughness: 0.82,
        });
        const foamMat = new THREE.MeshBasicMaterial({
          color: 0x9ce2ff,
          transparent: true,
          opacity: 0.34,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const horizonGlowMat = new THREE.MeshBasicMaterial({
          color: 0xff8c42,
          transparent: true,
          opacity: 0.28,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          fog: false,
        });
        const horizonCoreMat = new THREE.MeshBasicMaterial({
          color: 0xffd07a,
          transparent: true,
          opacity: 0.34,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          fog: false,
        });
        const reflectionMat = new THREE.MeshBasicMaterial({
          color: 0xffb357,
          transparent: true,
          opacity: 0.26,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        });
        const sailStripeMat = new THREE.MeshBasicMaterial({
          color: 0xa63c2a,
          side: THREE.DoubleSide,
        });
        const bowLanternMat = new THREE.MeshBasicMaterial({ color: 0xffd166 });
        const ropeMat = new THREE.MeshBasicMaterial({
          color: 0xd1b388,
          transparent: true,
          opacity: 0.65,
        });
        disposables.push(
          deckMat,
          hullSideMat,
          sailMat,
          crateMat,
          foamMat,
          horizonGlowMat,
          horizonCoreMat,
          reflectionMat,
          sailStripeMat,
          bowLanternMat,
          ropeMat,
        );

        // Low golden dusk sunset glow hugging the ocean waterline (never hides twilight sky or moon!)
        const sunsetBandOuter = new THREE.Mesh(new THREE.PlaneGeometry(160, 5.2), horizonGlowMat);
        sunsetBandOuter.position.set(0, 1.8, -58);
        worldGroup.add(sunsetBandOuter);
        const sunsetBandCore = new THREE.Mesh(new THREE.PlaneGeometry(120, 2.2), horizonCoreMat);
        sunsetBandCore.position.set(0, 0.7, -57.6);
        worldGroup.add(sunsetBandCore);
        const seaShimmer = new THREE.Mesh(new THREE.PlaneGeometry(18, 34), reflectionMat);
        seaShimmer.rotation.x = -Math.PI / 2;
        seaShimmer.position.set(0, -0.44, -41);
        worldGroup.add(seaShimmer);

        // Wooden ship deck with visible honey-oak planks
        const deck = new THREE.Mesh(new THREE.BoxGeometry(24, 0.55, 38), deckMat);
        deck.position.set(0, -0.27, 0);
        deck.receiveShadow = !isSoftwareGl;
        worldGroup.add(deck);

        // Pointed ship prow pointing north into the sunset ocean
        const prow = new THREE.Mesh(new THREE.ConeGeometry(12.2, 12, 4), hullSideMat);
        prow.rotation.x = -Math.PI / 2;
        prow.rotation.z = Math.PI / 4;
        prow.scale.set(1, 1, 0.14);
        prow.position.set(0, 0.2, -23.5);
        worldGroup.add(prow);

        // Low wooden gunwale railings + warm brass corner lanterns
        const rails: Array<[number, number, number, number, number]> = [
          [-12.2, 0.72, 0, 0.65, 38.5],
          [12.2, 0.72, 0, 0.65, 38.5],
          [0, 0.72, 19.2, 25, 0.65],
          [0, 0.72, -19.2, 25, 0.65],
        ];
        for (const [rx, ry, rz, rw, rd] of rails) {
          const rail = new THREE.Mesh(new THREE.BoxGeometry(rw, 1.35, rd), hullSideMat);
          rail.position.set(rx, ry, rz);
          worldGroup.add(rail);
          raycastWalls.push(rail);
        }

        // Tall Main Mast + Raised Crossyard + Billowing Sail (raised so you see the golden ocean ahead!)
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.62, 17, 10), hullSideMat);
        mast.position.set(0, 8.5, -1.5);
        worldGroup.add(mast);
        simRef.current.obstacles.push({ x: 0, z: -1.5, radius: 0.85 });

        const yard = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 14, 8), hullSideMat);
        yard.rotation.z = Math.PI / 2;
        yard.position.set(0, 12.6, -1.5);
        worldGroup.add(yard);

        const sail = new THREE.Mesh(new THREE.PlaneGeometry(12.2, 4.2), sailMat);
        sail.position.set(0, 10.6, -0.8);
        sail.rotation.x = 0.1;
        worldGroup.add(sail);
        const sailStripe = new THREE.Mesh(new THREE.PlaneGeometry(12.2, 0.85), sailStripeMat);
        sailStripe.position.set(0, 10.6, -0.75);
        sailStripe.rotation.x = 0.1;
        worldGroup.add(sailStripe);

        // Angled rigging stays connecting the masthead to the port & starboard gunwales
        const riggingPairs: Array<[THREE.Vector3, THREE.Vector3]> = [
          [new THREE.Vector3(0, 12.4, -1.5), new THREE.Vector3(-11.4, 1.2, -3.5)],
          [new THREE.Vector3(0, 12.4, -1.5), new THREE.Vector3(11.4, 1.2, -3.5)],
          [new THREE.Vector3(0, 12.4, -1.5), new THREE.Vector3(-11.4, 1.2, 5.5)],
          [new THREE.Vector3(0, 12.4, -1.5), new THREE.Vector3(11.4, 1.2, 5.5)],
          [new THREE.Vector3(0, 13.5, -1.5), new THREE.Vector3(0, 1.4, -19.2)],
        ];
        for (const [a, b] of riggingPairs) {
          const lineGeo = new THREE.BufferGeometry().setFromPoints([a, b]);
          disposables.push(lineGeo);
          worldGroup.add(new THREE.Line(lineGeo, ropeMat));
        }

        // Glowing bow lantern guiding the captain
        const bowLantern = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 10), bowLanternMat);
        bowLantern.position.set(0, 2.8, -18.5);
        worldGroup.add(bowLantern);

        // Cargo crates (Transylvanian earth boxes from Varna!)
        const crateCoords: Array<[number, number, number]> = [
          [-8.8, 9.2, 0.15],
          [-8.8, 7.2, -0.1],
          [8.8, 8.5, 0.2],
          [9.2, -9.5, -0.2],
          [-9.4, -11.5, 0.08],
          [8.8, -1.5, 0.12],
        ];
        for (const [cx, cz, ry] of crateCoords) {
          const crate = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.5, 2.1), crateMat);
          crate.position.set(cx, 0.75, cz);
          crate.rotation.y = ry;
          worldGroup.add(crate);
          simRef.current.obstacles.push({ x: cx, z: cz, radius: 1.15 });
        }

        // Moonlight wave rings on surrounding ocean + sweeping lighthouse glow in the distance
        for (let r = 0; r < 6; r++) {
          const wave = new THREE.Mesh(
            new THREE.RingGeometry(19 + r * 7, 19.6 + r * 7, 36),
            foamMat,
          );
          wave.rotation.x = -Math.PI / 2;
          wave.position.y = -0.46;
          worldGroup.add(wave);
        }
        const beaconMat = new THREE.MeshBasicMaterial({
          color: 0xffdf80,
          transparent: true,
          opacity: 0.18,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        disposables.push(beaconMat);
        const lighthouseBeam = new THREE.Mesh(new THREE.ConeGeometry(8, 38, 12, 1, true), beaconMat);
        lighthouseBeam.position.set(22, 9, -36);
        lighthouseBeam.rotation.z = 1.2;
        lighthouseBeam.rotation.y = 0.35;
        worldGroup.add(lighthouseBeam);
      } else if (isVoltaicLab) {
        // Stormy Industrial Tesla Laboratory: metallic floor, glowing floor circuits, overhead arches & central slab!
        const courtyardGeo = new THREE.PlaneGeometry(28, 40);
        courtyardGeo.rotateX(-Math.PI / 2);
        const courtyard = new THREE.Mesh(courtyardGeo, floorMat);
        courtyard.receiveShadow = !isSoftwareGl;
        worldGroup.add(courtyard);

        const conduitMat = new THREE.MeshBasicMaterial({ color: 0xd14dff });
        const conduitCyanMat = new THREE.MeshBasicMaterial({ color: 0x38f2ff });
        const tankGlassMat = new THREE.MeshStandardMaterial({
          color: 0x38f2ff,
          emissive: 0x1680b8,
          emissiveIntensity: 1.0,
          transparent: true,
          opacity: 0.62,
          roughness: 0.15,
        });
        const tankVioletMat = new THREE.MeshStandardMaterial({
          color: 0xd14dff,
          emissive: 0x7b1fa2,
          emissiveIntensity: 1.05,
          transparent: true,
          opacity: 0.66,
          roughness: 0.15,
        });
        const coilOrbMat = new THREE.MeshBasicMaterial({ color: 0xc299ff });
        const windowStormMat = new THREE.MeshBasicMaterial({
          color: 0x5ca8ff,
          transparent: true,
          opacity: 0.38,
          side: THREE.DoubleSide,
        });
        const boltMat = new THREE.MeshBasicMaterial({ color: 0xeaf6ff });
        disposables.push(
          conduitMat,
          conduitCyanMat,
          tankGlassMat,
          tankVioletMat,
          coilOrbMat,
          windowStormMat,
          boltMat,
        );

        // Dual-tone neon violet & cyan floor circuits (inspired by Anatomy of Sorrow!)
        const mainLine = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.05, 32), conduitCyanMat);
        mainLine.position.set(0, 0.025, -1);
        worldGroup.add(mainLine);
        for (const cz of [7, -5]) {
          const crossLine = new THREE.Mesh(new THREE.BoxGeometry(17.5, 0.05, 0.38), conduitMat);
          crossLine.position.set(0, 0.025, cz);
          worldGroup.add(crossLine);
        }

        // Low metallic laboratory perimeter rails + tall gothic arched lightning window behind north wall!
        const labWalls: Array<[number, number, number, number, number]> = [
          [-14, 1.8, 0, 0.8, 40],
          [14, 1.8, 0, 0.8, 40],
          [0, 1.8, 19.5, 29, 0.8],
          [0, 1.8, -19.5, 29, 0.8],
        ];
        for (const [wx, wy, wz, ww, wd] of labWalls) {
          const w = new THREE.Mesh(new THREE.BoxGeometry(ww, 3.6, wd), trimMat);
          w.position.set(wx, wy, wz);
          worldGroup.add(w);
          raycastWalls.push(w);
        }

        // Iconic gothic arched storm window + crackling lightning bolt on north wall (Anatomy of Sorrow!)
        const archFrame = new THREE.Mesh(new THREE.BoxGeometry(8.5, 11, 0.6), ironMat);
        archFrame.position.set(0, 7.2, -19.6);
        const archGlass = new THREE.Mesh(new THREE.PlaneGeometry(7.0, 9.6), windowStormMat);
        archGlass.position.set(0, 7.2, -19.2);
        const bolt1 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 5.2, 0.1), boltMat);
        bolt1.position.set(-0.6, 8.8, -19.1);
        bolt1.rotation.z = -0.28;
        const bolt2 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 4.4, 0.1), boltMat);
        bolt2.position.set(0.5, 5.6, -19.1);
        bolt2.rotation.z = 0.25;
        worldGroup.add(archFrame, archGlass, bolt1, bolt2);

        // Overhead iron gantry arches framing the industrial ceiling
        for (const az of [10, 0, -10]) {
          const colL = new THREE.Mesh(new THREE.BoxGeometry(0.9, 6.6, 0.9), ironMat);
          colL.position.set(-12.5, 3.3, az);
          const colR = colL.clone();
          colR.position.x = 12.5;
          const beam = new THREE.Mesh(new THREE.BoxGeometry(26, 0.65, 0.8), ironMat);
          beam.position.set(0, 6.6, az);
          worldGroup.add(colL, colR, beam);
        }

        // 4 towering brass & plasma Tesla Coils + dual-tone neon power arcs
        const coilCoords: Array<[number, number]> = [
          [-8.2, 7.0],
          [8.2, 7.0],
          [-8.2, -5.0],
          [8.2, -5.0],
        ];
        for (const [cx, cz] of coilCoords) {
          const coil = new THREE.Group();
          const base = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 0.65, 8), ironMat);
          base.position.y = 0.32;
          const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.44, 4.4, 10), brassMat);
          spire.position.y = 2.5;
          const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.08, 6, 16), brassMat);
          ring1.rotation.x = Math.PI / 2;
          ring1.position.y = 3.3;
          const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.08, 6, 16), brassMat);
          ring2.rotation.x = Math.PI / 2;
          ring2.position.y = 4.05;
          const orb = new THREE.Mesh(
            new THREE.SphereGeometry(0.52, 12, 10),
            cx < 0 ? coilOrbMat : conduitCyanMat,
          );
          orb.position.y = 4.85;
          coil.add(base, spire, ring1, ring2, orb);
          coil.position.set(cx, 0, cz);
          worldGroup.add(coil);
          simRef.current.obstacles.push({ x: cx, z: cz, radius: 1.0 });
        }
        // Overhead glowing violet & cyan power arcs spanning the room
        for (const [idx, az] of [7.0, -5.0].entries()) {
          const arc = new THREE.Mesh(
            new THREE.CylinderGeometry(0.09, 0.09, 16.4, 6),
            idx === 0 ? conduitMat : conduitCyanMat,
          );
          arc.rotation.z = Math.PI / 2;
          arc.position.set(0, 4.85, az);
          worldGroup.add(arc);
        }

        // Bubbling neon violet & electric cyan serum cylinders + glowing arcane wall monitors!
        const tankCoords: Array<[number, number, boolean]> = [
          [-11.8, 1.5, true],
          [11.8, 1.5, false],
          [-11.8, -11.5, false],
          [11.8, -11.5, true],
        ];
        for (const [tx, tz, isViolet] of tankCoords) {
          const capB = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 0.35, 12), ironMat);
          capB.position.set(tx, 0.17, tz);
          const glass = new THREE.Mesh(
            new THREE.CylinderGeometry(0.7, 0.7, 3.2, 12),
            isViolet ? tankVioletMat : tankGlassMat,
          );
          glass.position.set(tx, 1.95, tz);
          const capT = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 0.35, 12), ironMat);
          capT.position.set(tx, 3.6, tz);
          worldGroup.add(capB, glass, capT);
        }
        // Neon laboratory display screens mounted on the walls
        for (const [sx, sz, rot, isViolet] of [
          [-13.4, -5.0, Math.PI / 2, true],
          [13.4, -5.0, -Math.PI / 2, false],
          [-13.4, 6.5, Math.PI / 2, false],
          [13.4, 6.5, -Math.PI / 2, true],
        ] as Array<[number, number, number, boolean]>) {
          const screen = new THREE.Mesh(
            new THREE.PlaneGeometry(3.2, 1.9),
            isViolet ? conduitMat : conduitCyanMat,
          );
          screen.position.set(sx, 2.5, sz);
          screen.rotation.y = rot;
          worldGroup.add(screen);
        }
      } else if (isWolfForest) {
        // Open-Air Moonlit Werewolf Forest Clearing — NO castle walls!
        const courtyardGeo = new THREE.CircleGeometry(21, 32);
        courtyardGeo.rotateX(-Math.PI / 2);
        const courtyard = new THREE.Mesh(courtyardGeo, floorMat);
        courtyard.receiveShadow = !isSoftwareGl;
        worldGroup.add(courtyard);

        const altarGlowMat = new THREE.MeshBasicMaterial({
          color: 0x92f5b8,
          transparent: true,
          opacity: 0.35,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const rockMat = new THREE.MeshStandardMaterial({ color: 0x2c3b36, roughness: 0.94 });
        const fenceMat = new THREE.MeshStandardMaterial({ color: 0x1a2420, metalness: 0.65, roughness: 0.55 });
        disposables.push(altarGlowMat, rockMat, fenceMat);

        // Glowing mossy moon-ritual ring at the heart of the clearing
        const ritualRing = new THREE.Mesh(new THREE.RingGeometry(4.6, 5.2, 36), altarGlowMat);
        ritualRing.rotation.x = -Math.PI / 2;
        ritualRing.position.set(0, 0.04, -3.5);
        worldGroup.add(ritualRing);

        // 16 lush evergreen pine trees & autumn canopies framing the clearing (open south sightline!)
        const pineMat = new THREE.MeshStandardMaterial({ color: 0x1d4a2d, roughness: 0.92 });
        const pineTopMat = new THREE.MeshStandardMaterial({ color: 0x2a663b, roughness: 0.9 });
        const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.95 });
        disposables.push(pineMat, pineTopMat, trunkMat);
        for (let i = 0; i < 18; i++) {
          const angle = (i / 18) * Math.PI * 2;
          const dist = 14.5 + (i % 3) * 2.4;
          const tx = Math.cos(angle) * dist;
          const tz = Math.sin(angle) * dist;
          if (tz > 10.0 && Math.abs(tx) < 9.0) continue;
          const pine = new THREE.Group();
          const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 3.2, 7), trunkMat);
          trunk.position.y = 1.6;
          const tier1 = new THREE.Mesh(new THREE.ConeGeometry(2.3, 3.6, 8), pineMat);
          tier1.position.y = 3.8;
          const tier2 = new THREE.Mesh(new THREE.ConeGeometry(1.75, 3.2, 8), pineTopMat);
          tier2.position.y = 5.9;
          const tier3 = new THREE.Mesh(new THREE.ConeGeometry(1.15, 2.5, 8), pineTopMat);
          tier3.position.y = 7.6;
          pine.add(trunk, tier1, tier2, tier3);
          pine.position.set(tx, 0, tz);
          pine.scale.setScalar(0.9 + (i % 3) * 0.25);
          worldGroup.add(pine);
        }

        // Scattered boulders & cemetery tombstones
        const boulderCoords: Array<[number, number, number]> = [
          [-9.5, 4.5, 1.3],
          [9.5, 5.5, 1.15],
          [-8.8, -8.5, 1.4],
          [9.8, -7.2, 1.2],
          [-4.2, -13.5, 1.1],
          [4.6, -13.2, 1.2],
        ];
        for (const [bx, bz, bs] of boulderCoords) {
          const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95 * bs, 0), rockMat);
          rock.position.set(bx, 0.45 * bs, bz);
          rock.scale.set(1.2, 0.72, 1.0);
          worldGroup.add(rock);
          simRef.current.obstacles.push({ x: bx, z: bz, radius: 0.9 * bs });
        }

        const tombCoords: Array<[number, number, number]> = [
          [-10.5, 1.5, 0.09],
          [10.5, -1.5, -0.07],
          [-6.2, 9.5, 0.06],
          [6.4, 9.8, -0.08],
        ];
        for (const [tx, tz, tilt] of tombCoords) {
          const ts = buildTombstone(stoneMat, tilt);
          ts.position.set(tx, 0, tz);
          ts.rotation.y = tx < 0 ? 0.6 : -0.6;
          worldGroup.add(ts);
          simRef.current.obstacles.push({ x: tx, z: tz, radius: 0.5 });
        }

        // Floating golden-green forest fireflies around the glade
        const flyGeo = new THREE.SphereGeometry(0.11, 6, 6);
        const flyMat = new THREE.MeshBasicMaterial({ color: 0xbef57f });
        disposables.push(flyGeo, flyMat);
        for (let f = 0; f < 14; f++) {
          const fx = Math.cos(f * 1.9) * (4 + (f % 5) * 1.8);
          const fz = Math.sin(f * 2.1) * (4 + (f % 4) * 2.2) - 1;
          const fy = 1.0 + (f % 4) * 0.65;
          const fly = new THREE.Mesh(flyGeo, flyMat);
          fly.position.set(fx, fy, fz);
          worldGroup.add(fly);
        }
      } else {
        // Gothic Cathedral / Library / Treasure Vault / Arctic Secret Sanctum
        const courtyardGeo = new THREE.PlaneGeometry(28, 40);
        courtyardGeo.rotateX(-Math.PI / 2);
        const courtyard = new THREE.Mesh(courtyardGeo, floorMat);
        courtyard.receiveShadow = !isSoftwareGl;
        worldGroup.add(courtyard);

        const runnerGeo = new THREE.PlaneGeometry(4.2, 34);
        runnerGeo.rotateX(-Math.PI / 2);
        const runner = new THREE.Mesh(
          runnerGeo,
          new THREE.MeshStandardMaterial({
            color: zoneId === 'treasure_chamber' ? 0xffe29a : 0xffffff,
            map: zoneId === 'castle_dracula' ? tex.carpetMap : tex.floorMap,
            roughness: 0.85,
          }),
        );
        runner.position.set(0, 0.02, -1);
        runner.receiveShadow = !isSoftwareGl;
        worldGroup.add(runner);

        const wallPositions: Array<[number, number, number, number, number]> = [
          [-14, 2.5, 0, 1.0, 40],
          [14, 2.5, 0, 1.0, 40],
          [0, 2.5, 19.5, 29, 1.0],
          [-7.6, 2.5, -19.5, 13.8, 1.0],
          [7.6, 2.5, -19.5, 13.8, 1.0],
        ];
        for (const [wx, wy, wz, ww, wd] of wallPositions) {
          const w = new THREE.Mesh(new THREE.BoxGeometry(ww, 5.0, wd), stoneMat);
          w.position.set(wx, wy, wz);
          w.receiveShadow = !isSoftwareGl;
          w.castShadow = !isSoftwareGl;
          worldGroup.add(w);
          raycastWalls.push(w);
        }

        const buttressGeo = new THREE.BoxGeometry(1.1, 5.8, 1.1);
        const wallButtressCoords: Array<[number, number]> = [
          [-13.4, -14],
          [-13.4, -5],
          [-13.4, 4],
          [-13.4, 13],
          [13.4, -14],
          [13.4, -5],
          [13.4, 4],
          [13.4, 13],
          [-7, -19],
          [7, -19],
        ];
        for (const [bx, bz] of wallButtressCoords) {
          const bt = new THREE.Mesh(buttressGeo, trimMat);
          bt.position.set(bx, 2.9, bz);
          worldGroup.add(bt);
          raycastWalls.push(bt);
        }

        const sgPositions: Array<[number, number, number]> = [
          [-7.2, -18.8, 0],
          [7.2, -18.8, 0],
          [-13.3, -4.5, Math.PI / 2],
          [13.3, -4.5, -Math.PI / 2],
        ];
        for (const [sx, sz, srot] of sgPositions) {
          const win = buildStainedGlassWindow(stoneMat, tex.stainedGlassMap);
          win.position.set(sx, 0, sz);
          win.rotation.y = srot;
          worldGroup.add(win);
        }

        for (const gx of [-3.6, 3.6]) {
          const garg = buildGargoylePlinth(stoneMat);
          garg.position.set(gx, 0, -12.4);
          worldGroup.add(garg);
          simRef.current.obstacles.push({ x: gx, z: -12.4, radius: 0.75 });
        }

        if (zoneId === 'castle_dracula') {
          const sarcCoords: Array<[number, number]> = [
            [-11.0, 5.5],
            [11.0, 5.5],
            [-11.0, -12.5],
            [11.0, -12.5],
          ];
          for (const [cx, cz] of sarcCoords) {
            const sarc = buildSarcophagus(stoneMat, woodMat, brassMat);
            sarc.position.set(cx, 0, cz);
            worldGroup.add(sarc);
            simRef.current.obstacles.push({ x: cx, z: cz, radius: 1.05 });
          }

          // Sovereign of Night (video-inspired!) — glowing crimson lancet windows, soaring spires, mountains & giant winged bat!
          const crimsonWinMat = new THREE.MeshBasicMaterial({
            color: 0xff3647,
            side: THREE.DoubleSide,
          });
          const crimsonGlowMat = new THREE.MeshBasicMaterial({
            color: 0xff3647,
            transparent: true,
            opacity: 0.24,
            side: THREE.DoubleSide,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          });
          const mtnMat = new THREE.MeshBasicMaterial({ color: 0x0b172b, fog: true });
          const spireMat = new THREE.MeshStandardMaterial({ color: 0x162238, roughness: 0.85 });
          const batWingMat = new THREE.MeshBasicMaterial({ color: 0x090b12, side: THREE.DoubleSide });
          disposables.push(crimsonWinMat, crimsonGlowMat, mtnMat, spireMat, batWingMat);

          // Glowing crimson lancet gothic windows lining the castle walls
          const lancetCoords: Array<[number, number, number]> = [
            [-10.2, -18.9, 0],
            [-4.6, -18.9, 0],
            [4.6, -18.9, 0],
            [10.2, -18.9, 0],
            [-13.4, 9.0, Math.PI / 2],
            [-13.4, 0.0, Math.PI / 2],
            [-13.4, -9.0, Math.PI / 2],
            [13.4, 9.0, -Math.PI / 2],
            [13.4, 0.0, -Math.PI / 2],
            [13.4, -9.0, -Math.PI / 2],
          ];
          for (const [lx, lz, lrot] of lancetCoords) {
            const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 3.2), crimsonWinMat);
            pane.position.set(lx, 2.7, lz);
            pane.rotation.y = lrot;
            const halo = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 4.4), crimsonGlowMat);
            halo.position.set(lx + (lrot === Math.PI / 2 ? 0.05 : lrot === -Math.PI / 2 ? -0.05 : 0), 2.7, lz + (lrot === 0 ? 0.05 : 0));
            halo.rotation.y = lrot;
            worldGroup.add(pane, halo);
          }

          // Towering dark spires rising above the castle walls into the blue moonlight
          for (const [tx, tz, th, tr] of [
            [-14.5, -19.5, 16, 2.8],
            [14.5, -19.5, 16, 2.8],
            [-7.2, -23.5, 21, 3.2],
            [8.5, -24.0, 19, 3.0],
          ] as Array<[number, number, number, number]>) {
            const base = new THREE.Mesh(new THREE.CylinderGeometry(tr * 0.85, tr, th * 0.6, 10), spireMat);
            base.position.set(tx, th * 0.3, tz);
            const roof = new THREE.Mesh(new THREE.ConeGeometry(tr * 1.05, th * 0.52, 10), spireMat);
            roof.position.set(tx, th * 0.84, tz);
            const beacon = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.4), crimsonWinMat);
            beacon.position.set(tx, th * 0.5, tz + tr * 0.92);
            worldGroup.add(base, roof, beacon);
          }

          // Jagged Carpathian mountain silhouettes framing the horizon
          for (const [mx, mz, mh, mw] of [
            [-32, -48, 22, 20],
            [-18, -50, 26, 22],
            [18, -51, 24, 21],
            [34, -47, 20, 22],
          ] as Array<[number, number, number, number]>) {
            const mtn = new THREE.Mesh(new THREE.ConeGeometry(mw, mh, 4), mtnMat);
            mtn.position.set(mx, mh * 0.38, mz);
            mtn.rotation.y = Math.PI / 5;
            worldGroup.add(mtn);
          }

          // Winged vampire bat silhouette gliding near the moon (echoing Sovereign of Night!)
          const giantBat = new THREE.Group();
          const bBody = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.8, 6), batWingMat);
          bBody.rotation.x = Math.PI / 2;
          const bWingL = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 1.5), batWingMat);
          bWingL.position.set(-2.0, 0.2, 0);
          bWingL.rotation.z = 0.24;
          const bWingR = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 1.5), batWingMat);
          bWingR.position.set(2.0, 0.2, 0);
          bWingR.rotation.z = -0.24;
          giantBat.add(bBody, bWingL, bWingR);
          giantBat.position.set(-3.2, 13.5, -36);
          worldGroup.add(giantBat);
        }

        const pillarCoords: Array<[number, number]> = [
          [-5.2, 11],
          [5.2, 11],
          [-5.2, 2],
          [5.2, 2],
          [-5.2, -7],
          [5.2, -7],
        ];
        for (const [px, pz] of pillarCoords) {
          const p = buildGothicPillar(
            zoneId === 'treasure_chamber' ? brassMat : stoneMat,
            trimMat,
            5.4,
          );
          p.position.set(px, 0, pz);
          worldGroup.add(p);
          simRef.current.obstacles.push({ x: px, z: pz, radius: 0.78 });
        }

        const spireCount = 32;
        const spireGeo = new THREE.ConeGeometry(1.5, 11.5, 6);
        const spireMat = new THREE.MeshStandardMaterial({
          color: effectiveSetting === 'arctic' ? 0x2c4257 : 0x111319,
          roughness: 0.92,
        });
        const spireInst = new THREE.InstancedMesh(spireGeo, spireMat, spireCount);
        for (let i = 0; i < spireCount; i++) {
          const angle = (i / spireCount) * Math.PI * 2;
          const dist = 25 + (i % 3) * 6;
          _dummy.position.set(Math.cos(angle) * dist, 5.2, Math.sin(angle) * dist - 2);
          const s = 0.8 + (i % 4) * 0.28;
          _dummy.scale.set(s, s, s);
          _dummy.updateMatrix();
          spireInst.setMatrixAt(i, _dummy.matrix);
        }
        spireInst.computeBoundingSphere();
        worldGroup.add(spireInst);
      }

      // Moon / Sun sky centerpiece: Sovereign Ice-Blue Moon in Castle, Crimson Blood Moon in Wolf Forest, Sunset Sun on Demeter!
      const moonMat = new THREE.MeshBasicMaterial({
        map: tex.moonMap,
        color: isWolfForest
          ? 0xff5a3d
          : isDemeterDeck
            ? 0xffd07a
            : zoneId === 'castle_dracula'
              ? 0xd2ecff
              : 0xffffff,
        transparent: true,
        depthWrite: false,
        fog: false,
      });
      disposables.push(moonMat);
      const moonSize = isWolfForest ? 32 : zoneId === 'castle_dracula' ? 28 : isDemeterDeck ? 22 : 18;
      const moon = new THREE.Mesh(new THREE.PlaneGeometry(moonSize, moonSize), moonMat);
      moon.position.set(
        isWolfForest || isDemeterDeck ? 0 : zoneId === 'castle_dracula' ? -6.5 : -5.5,
        isWolfForest ? 15.0 : zoneId === 'castle_dracula' ? 16.5 : isDemeterDeck ? 11.0 : 17.5,
        -48,
      );
      worldGroup.add(moon);

      // Drifting Ground Mist Layers
      const mistMat = new THREE.MeshBasicMaterial({
        map: tex.mistMap,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      disposables.push(mistMat);
      const mistGeo = new THREE.PlaneGeometry(9.5, 9.5);
      mistGeo.rotateX(-Math.PI / 2);
      disposables.push(mistGeo);
      for (let m = 0; m < 10; m++) {
        const mx = ((m * 5.7) % 20) - 10;
        const mz = ((m * 6.3) % 28) - 14;
        const patch = new THREE.Mesh(mistGeo, mistMat);
        patch.position.set(mx, 0.28 + (m % 3) * 0.16, mz);
        worldGroup.add(patch);
        mistPatches.push({ mesh: patch, baseX: mx, baseZ: mz, phase: m * 1.1 });
      }

      // Safe light Braziers
      const flameColor = effectiveSetting === 'ingolstadt' ? 0x45e3c1 : 0xff8c32;
      zoneBraziers = isCampaignFloor
        ? chapter.braziers
        : [
            { x: -7.5, z: 12.5 },
            { x: 7.5, z: 12.5 },
            { x: -6.5, z: -3.5 },
            { x: 6.5, z: -3.5 },
          ];
      for (const b of zoneBraziers) {
        const rig = buildBrazier(ironMat, isSoftwareGl, flameColor);
        rig.group.position.set(b.x, 0, b.z);
        worldGroup.add(rig.group);
        brazierFlames.push(rig.flameMesh);
        simRef.current.obstacles.push({ x: b.x, z: b.z, radius: 0.65 });
      }

      // ── 7-ZONE RPG INTERACTABLES: Containers, Props, Dracula Coffin, & Doors ──
      if (chapter.index === 0 || zoneId !== 'castle_dracula') {
        for (const cont of zone.containers) {
          const rig = buildInteractiveContainerRig(cont.kind, woodMat, brassMat, ironMat);
          rig.group.position.set(cont.x, 0, cont.z);
          rig.group.rotation.y = cont.rotY;
          worldGroup.add(rig.group);
          const alreadyOpen = propsRef.current.rpgSave.openedContainers.includes(cont.id);
          containerNodes.push({
            data: cont,
            rig,
            openProgress: alreadyOpen ? 1 : 0,
          });
          simRef.current.obstacles.push({ x: cont.x, z: cont.z, radius: 0.72 });
        }

        for (const pr of zone.props) {
          if (pr.kind === 'dracula_coffin') {
            const cRig = buildDraculaCoffinRig(stoneMat, woodMat, brassMat);
            cRig.group.position.set(pr.x, 0, pr.z);
            cRig.group.rotation.y = pr.rotY;
            worldGroup.add(cRig.group);
            const emerged =
              pr.id === 'castle_dracula_coffin' && propsRef.current.rpgSave.draculaEmerged;
            coffinNodes.push({
              data: pr,
              rig: cRig,
              emerged,
              riseProgress: emerged ? 1 : 0,
              spawnedBoss: emerged,
            });
            simRef.current.obstacles.push({ x: pr.x, z: pr.z, radius: 1.1 });
          } else {
            const pRig = buildInteractivePropRig(pr.kind, stoneMat, woodMat, brassMat, ironMat);
            pRig.group.position.set(pr.x, 0, pr.z);
            pRig.group.rotation.y = pr.rotY;
            worldGroup.add(pRig.group);
            propNodes.push({ data: pr, rig: pRig, ghostFlash: 0 });
            simRef.current.obstacles.push({ x: pr.x, z: pr.z, radius: 0.78 });
          }
        }

        for (const dr of zone.doors) {
          const dRig = buildZoneDoorRig(dr, stoneMat, brassMat);
          worldGroup.add(dRig.group);
          doorNodes.push({ data: dr, rig: dRig });
        }
      }

      // Campaign Clues, Relics, Altars, Puzzle & Portal (in Campaign zones)
      if (isCampaignFloor) {
        for (const clue of chapter.clues) {
          const lec = buildClueLectern(woodMat, brassMat);
          lec.group.position.set(clue.x, 0, clue.z);
          worldGroup.add(lec.group);
          clueNodes.push({ clue, beacon: lec.beacon, beam: lec.beam, group: lec.group });
          simRef.current.obstacles.push({ x: clue.x, z: clue.z, radius: 0.55 });
        }

        for (const relic of chapter.relics) {
          const relRig = buildRelicPedestal(ironMat, brassMat);
          relRig.group.position.set(relic.x, 0, relic.z);
          worldGroup.add(relRig.group);
          relicNodes.push({
            relic,
            artifact: relRig.artifact,
            beam: relRig.beam,
            group: relRig.group,
          });
          simRef.current.obstacles.push({ x: relic.x, z: relic.z, radius: 0.52 });
        }

        for (const altar of chapter.altars) {
          const rig = buildAltarRig(stoneMat, brassMat);
          rig.group.position.set(altar.x, 0, altar.z);
          worldGroup.add(rig.group);
          altarNodes.push({
            id: altar.id,
            label: altar.label,
            requiredRelicId: altar.requiredRelicId,
            crystal: rig.crystal,
            ring: rig.ring,
            beam: rig.beam,
            x: altar.x,
            z: altar.z,
          });
          simRef.current.obstacles.push({ x: altar.x, z: altar.z, radius: 0.9 });
        }

        const puz = buildAltarRig(stoneMat, brassMat);
        puz.group.scale.set(1.35, 1.35, 1.35);
        puz.group.position.set(chapter.puzzle.x, 0, chapter.puzzle.z);
        worldGroup.add(puz.group);
        puzzleNode = {
          x: chapter.puzzle.x,
          z: chapter.puzzle.z,
          crystal: puz.crystal,
          beam: puz.beam,
        };
        simRef.current.obstacles.push({ x: chapter.puzzle.x, z: chapter.puzzle.z, radius: 1.25 });

        portalNode = buildPortalArch(stoneMat, brassMat);
        portalNode.group.position.set(chapter.portal.x, 0, chapter.portal.z);
        worldGroup.add(portalNode.group);
      }

      // Local & Remote Player Rigs
      localRig = buildPlayerRig(persona, tex.shadowDiscMap, isSoftwareGl);
      worldGroup.add(localRig.group);

      const partnerPersona: HeroPersona =
        persona === 'crown_dracula'
          ? 'arcane_wanderer'
          : role === 'erudite'
            ? 'arcane_wanderer'
            : 'nocturnal_winged';
      remoteRig = buildPlayerRig(partnerPersona, tex.shadowDiscMap, isSoftwareGl);
      remoteRig.group.visible = false;
      remoteRig.flashlightSpot.intensity = 0;
      remoteRig.lanternLight.intensity = 0;
      remoteRig.lanternBeam.visible = false;
      worldGroup.add(remoteRig.group);

      // Enemies: Campaign enemies (when in campaign zone) + Zone Creatures!
      const chapterEnemies: ActiveEnemy[] = isCampaignFloor
        ? chapter.enemies.map((sp: EnemySpawn, i: number) => {
            const isBoss = Boolean(sp.isBoss);
            const rig = buildExtendedCreatureRig(
              sp.archetype,
              tex.shadowDiscMap,
              isBoss,
              chapter.setting,
              i,
            );
            rig.group.position.set(sp.x, 0, sp.z);
            worldGroup.add(rig.group);
            return {
              id: sp.id,
              name: sp.name,
              archetype: sp.archetype,
              behavior: sp.archetype === 'bride' ? 'kite' : 'chase',
              isBoss,
              isVampire: sp.archetype === 'bride' || (sp.archetype === 'stalker' && chapter.setting !== 'ingolstadt'),
              homeX: sp.x,
              homeZ: sp.z,
              x: sp.x,
              z: sp.z,
              yaw: 0,
              patrolRadius: sp.patrolRadius,
              speed: sp.speed * (propsRef.current.mode === 'solo' ? 1.05 : 1.18),
              damage: Math.round(sp.damage * (isBoss ? 1.45 : 1.35)),
              hp: Math.round(sp.maxHp * (isBoss ? 1.85 : 1.6)),
              maxHp: Math.round(sp.maxHp * (isBoss ? 1.85 : 1.6)),
              defeated: false,
              banishTimer: 0,
              hitFlashTimer: 0,
              phase: i * 1.7,
              stunTimer: 0,
              windupTimer: 0,
              cooldownTimer: 0,
              rangedCooldown: 1.75 + i * 0.55,
              rig,
            };
          })
        : [];

      const zoneSpawns: ActiveEnemy[] =
        chapter.index === 0 || zoneId !== 'castle_dracula'
          ? zone.creatures
              .filter((zc) => !propsRef.current.rpgSave.defeatedZoneBosses.includes(zc.id))
              .map((zc, idx) => {
                const isBoss = Boolean(zc.isBoss);
                const rig = buildExtendedCreatureRig(
                  zc.kind,
                  tex.shadowDiscMap,
                  isBoss,
                  zone.setting,
                  idx,
                );
                rig.group.position.set(zc.x, 0, zc.z);
                worldGroup.add(rig.group);
                return {
                  id: zc.id,
                  name: zc.name,
                  archetype: zc.kind,
                  behavior: zc.behavior,
                  isBoss,
                  isVampire: Boolean(zc.isVampire || zc.kind === 'vampire'),
                  homeX: zc.x,
                  homeZ: zc.z,
                  x: zc.x,
                  z: zc.z,
                  yaw: 0,
                  patrolRadius: zc.patrolRadius,
                  speed: zc.speed * 1.08,
                  damage: Math.round(zc.damage * (isBoss ? 1.45 : 1.35)),
                  hp: Math.round(zc.maxHp * (isBoss ? 1.85 : 1.6)),
                  maxHp: Math.round(zc.maxHp * (isBoss ? 1.85 : 1.6)),
                  defeated: false,
                  banishTimer: 0,
                  hitFlashTimer: 0,
                  phase: idx * 2.1,
                  stunTimer: 0,
                  windupTimer: 0,
                  cooldownTimer: 0,
                  rangedCooldown: 1.8 + idx * 0.5,
                  rig,
                };
              })
          : [];

      simRef.current.enemies = [...chapterEnemies, ...zoneSpawns];

      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }
    }

    simRef.current.flashMirrorFn = (propId: string) => {
      const target = propNodes.find((pn) => pn.data.id === propId);
      if (target) target.ghostFlash = 1.0;
    };

    simRef.current.spawnCoffinDraculaFn = (cx: number, cz: number) => {
      if (!activeTextureRefs) return;
      const existing = simRef.current.enemies.find((e) => e.id === 'coffin_dracula_lord');
      if (existing) return;
      const rig = buildExtendedCreatureRig(
        'vampire',
        activeTextureRefs.shadowDiscMap,
        true,
        'transylvania',
        0,
      );
      const sx = clamp(cx + 1.6, -11.5, 11.5);
      const sz = clamp(cz + 1.2, -15, 15);
      rig.group.position.set(sx, 0, sz);
      worldGroup.add(rig.group);
      simRef.current.enemies.push({
        id: 'coffin_dracula_lord',
        name: 'Conde Drácula — Despertado del Ataúd',
        archetype: 'vampire',
        behavior: 'kite',
        isBoss: true,
        isVampire: true,
        homeX: sx,
        homeZ: sz,
        x: sx,
        z: sz,
        yaw: 0,
        patrolRadius: 7.0,
        speed: 2.85,
        damage: 24,
        hp: 290,
        maxHp: 290,
        defeated: false,
        banishTimer: 0,
        hitFlashTimer: 0,
        phase: 0,
        stunTimer: 0.4,
        windupTimer: 0,
        cooldownTimer: 0.65,
        rangedCooldown: 1.9,
        rig,
      });
    };

    simRef.current.spawnAmbushFn = (name: string, kind: CreatureKind, isVampire = false) => {
      if (!activeTextureRefs) return;
      const sim = simRef.current;
      const sx = clamp(sim.px + 2.2, -11.5, 11.5);
      const sz = clamp(sim.pz - 1.8, -15, 15);
      const rig = buildExtendedCreatureRig(kind, activeTextureRefs.shadowDiscMap, false, 'transylvania', 1);
      rig.group.position.set(sx, 0, sz);
      worldGroup.add(rig.group);
      sim.enemies.push({
        id: `ambush_${Date.now()}`,
        name,
        archetype: kind,
        behavior: 'chase',
        isBoss: false,
        isVampire,
        homeX: sx,
        homeZ: sz,
        x: sx,
        z: sz,
        yaw: 0,
        patrolRadius: 4.5,
        speed: 3.15,
        damage: 16,
        hp: 92,
        maxHp: 92,
        defeated: false,
        banishTimer: 0,
        hitFlashTimer: 0,
        phase: 0,
        stunTimer: 0.3,
        windupTimer: 0,
        cooldownTimer: 0.5,
        rangedCooldown: 1.9,
        rig,
      });
    };

    // Unified Input State
    const keys = new Set<string>();
    let pointerDown = false;
    let pointerDragged = false;
    let pointerDownX = 0;
    let lastPointerX = 0;

    function onKeyDown(e: KeyboardEvent) {
      if (
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(
          (document.activeElement?.tagName || '').toUpperCase(),
        )
      ) {
        return;
      }
      const code = e.code;
      const wasHeld = keys.has(code);
      keys.add(code);

      if (wasHeld) return;
      const p = propsRef.current;
      if (p.gameState !== 'playing') return;

      if (code === 'KeyF') {
        simRef.current.lanternOn = !simRef.current.lanternOn;
        gothicAudio.playLanternToggle(simRef.current.lanternOn);
      } else if (code === 'KeyC') {
        simRef.current.crouching = !simRef.current.crouching;
      } else if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyB') {
        triggerDodgeFromSim();
      } else if (code === 'KeyV') {
        simRef.current.cameraPerspective =
          simRef.current.cameraPerspective === 'third' ? 'first' : 'third';
        simRef.current.frontInspect = false;
        p.onCameraNotice?.(
          simRef.current.cameraPerspective === 'first'
            ? 'Vista 1ª Persona (pulsa [V] para ver tu personaje)'
            : 'Vista 3ª Persona',
        );
      } else if (code === 'KeyO') {
        simRef.current.cameraPerspective = 'third';
        simRef.current.frontInspect = !simRef.current.frontInspect;
        simRef.current.snapCameraNextFrame = true;
        p.onCameraNotice?.(
          simRef.current.frontInspect
            ? 'Vista Retrato frontal [O]'
            : 'Cámara de exploración [O]',
        );
      } else if (code === 'KeyE') {
        triggerInteractFromSim();
      } else if (code === 'Space' || code === 'KeyK') {
        e.preventDefault();
        triggerMeleeFromSim();
      } else if (code === 'KeyJ') {
        triggerCrossbowFromSim();
      } else if (code === 'KeyR') {
        triggerRepelFromSim();
      }
    }

    function onKeyUp(e: KeyboardEvent) {
      keys.delete(e.code);
    }

    function clearInputs() {
      keys.clear();
      pointerDown = false;
      pointerDragged = false;
    }

    function onPointerDown(e: PointerEvent) {
      if (propsRef.current.gameState !== 'playing') return;
      pointerDown = true;
      pointerDragged = false;
      pointerDownX = e.clientX;
      lastPointerX = e.clientX;
    }

    function onPointerMove(e: PointerEvent) {
      if (!pointerDown || propsRef.current.gameState !== 'playing') return;
      const dx = e.clientX - lastPointerX;
      lastPointerX = e.clientX;
      if (Math.abs(e.clientX - pointerDownX) > 6) {
        pointerDragged = true;
      }
      simRef.current.camYaw -= dx * 0.0065;
    }

    function onPointerUp(e: PointerEvent) {
      if (pointerDown && !pointerDragged && e.button === 0 && propsRef.current.gameState === 'playing') {
        triggerCrossbowFromSim();
      }
      pointerDown = false;
      pointerDragged = false;
    }

    function onResize() {
      const w = container?.clientWidth || window.innerWidth;
      const h = container?.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    }

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearInputs);
    document.addEventListener('visibilitychange', clearInputs);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('resize', onResize);

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let elapsed = 0;
    const camRaycaster = new THREE.Raycaster();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function resolveObstacles(x: number, z: number): [number, number] {
      let rx = clamp(x, -12.6, 12.6);
      let rz = clamp(z, -17.6, 17.8);
      for (const obs of simRef.current.obstacles) {
        const dx = rx - obs.x;
        const dz = rz - obs.z;
        const d = Math.hypot(dx, dz);
        const minD = obs.radius + 0.48;
        if (d < minD && d > 0.001) {
          rx = obs.x + (dx / d) * minD;
          rz = obs.z + (dz / d) * minD;
        }
      }
      return [rx, rz];
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const rawDt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const p = propsRef.current;
      const sim = simRef.current;
      const chapter = CHAPTERS[p.chapterIndex] || CHAPTERS[0];

      // Hitstop freezes simulation physics briefly on heavy hits while camera shake & render keep ticking
      if (sim.hitstop > 0) {
        sim.hitstop = Math.max(0, sim.hitstop - rawDt);
      }
      const dt = sim.hitstop > 0 ? 0 : rawDt;
      elapsed += rawDt;

      if (sim.prevGameState !== p.gameState) {
        if (p.gameState === 'playing' && sim.prevGameState === 'title') {
          sim.cameraPerspective = 'third';
          sim.frontInspect = false;
          sim.snapCameraNextFrame = true;
        }
        sim.prevGameState = p.gameState;
      }

      // Rebuild world when chapter, zone, role, or selected character persona changes
      if (
        sim.activeChapterIdx !== p.chapterIndex ||
        sim.activeZoneId !== p.currentZoneId ||
        sim.activeRole !== p.localRole ||
        sim.activePersona !== p.heroPersona
      ) {
        const chapterChanged = sim.activeChapterIdx !== p.chapterIndex;
        const zoneChanged = sim.activeZoneId !== p.currentZoneId;
        sim.activeChapterIdx = p.chapterIndex;
        sim.activeZoneId = p.currentZoneId;
        sim.activeRole = p.localRole;
        sim.activePersona = p.heroPersona;
        buildChapterWorld(chapter, p.currentZoneId, p.localRole, p.heroPersona);
        if (chapterChanged) {
          sim.px = p.mode === 'coop_online' && p.localRole === 'promethean' ? 1.5 : 0;
          sim.pz = 14.5;
          sim.pyaw = 0;
          sim.camYaw = 0;
          sim.cameraPerspective = 'third';
          sim.frontInspect = false;
          sim.snapCameraNextFrame = true;
        } else if (zoneChanged && !p.zoneSpawnPos) {
          sim.px = 0;
          sim.pz = 13.5;
          sim.pyaw = 0;
          sim.camYaw = 0;
          sim.cameraPerspective = 'third';
          sim.frontInspect = false;
          sim.snapCameraNextFrame = true;
        }
        const [safeX, safeZ] = resolveObstacles(sim.px, sim.pz);
        sim.px = safeX;
        sim.pz = safeZ;
      }

      // Animate weather particles + mist + braziers
      const isRising = chapter.setting === 'ingolstadt';
      for (let i = 0; i < particleCount; i++) {
        const pd = pData[i];
        const rawY = isRising
          ? (pd.y + elapsed * pd.speed * 0.35) % 6.0
          : 7.5 - ((pd.y + elapsed * pd.speed) % 7.5);
        _dummy.position.set(
          pd.x + Math.sin(elapsed * 0.7 + pd.phase) * (chapter.setting === 'arctic' ? 0.8 : 0.2),
          rawY,
          pd.z + Math.cos(elapsed * 0.6 + pd.phase) * 0.2,
        );
        if (chapter.setting === 'arctic' || isRising) {
          _dummy.rotation.set(elapsed + pd.phase, elapsed * 0.8, 0);
          _dummy.scale.set(2.2, 0.25, 2.2);
        } else {
          _dummy.rotation.set(0, 0, 0.12);
          _dummy.scale.set(0.85, 1.35, 0.85);
        }
        _dummy.updateMatrix();
        particleMesh.setMatrixAt(i, _dummy.matrix);
      }
      particleMesh.instanceMatrix.needsUpdate = true;

      for (let m = 0; m < mistPatches.length; m++) {
        const mp = mistPatches[m];
        mp.mesh.position.x = mp.baseX + Math.sin(elapsed * 0.18 + mp.phase) * 1.4;
        mp.mesh.position.z = mp.baseZ + Math.cos(elapsed * 0.14 + mp.phase) * 1.2;
      }

      for (let i = 0; i < brazierFlames.length; i++) {
        const f = brazierFlames[i];
        const s = 0.88 + Math.sin(elapsed * 9 + i * 2) * 0.14;
        f.scale.set(s, 1.0 + Math.cos(elapsed * 7 + i) * 0.18, s);
        f.rotation.y += rawDt * 1.4;
      }

      for (const cn of clueNodes) {
        const collected = p.collectedClues.includes(cn.clue.id);
        cn.beacon.visible = !collected;
        cn.beam.visible = !collected;
        if (!collected) {
          cn.beacon.position.y = 1.65 + Math.sin(elapsed * 3.2) * 0.1;
          cn.beacon.rotation.y += rawDt * 1.8;
        }
      }

      for (const rn of relicNodes) {
        const picked = p.collectedRelics.includes(rn.relic.id);
        rn.artifact.visible = !picked;
        rn.beam.visible = !picked;
        if (!picked) {
          rn.artifact.position.y = 1.48 + Math.sin(elapsed * 2.8) * 0.12;
          rn.artifact.rotation.y += rawDt * 2.2;
        }
      }

      for (const an of altarNodes) {
        const active = p.activatedAltars.includes(an.id);
        const locked = !active && !hasRequiredRelic(p.collectedRelics, an.requiredRelicId);
        const mat = an.crystal.material as THREE.MeshStandardMaterial;
        mat.color.setHex(active ? 0x45e3b5 : locked ? 0x6b6078 : 0xa83232);
        mat.emissive.setHex(active ? 0x2ec497 : locked ? 0x292136 : 0x801a1a);
        an.beam.visible = !active;
        an.crystal.rotation.y += rawDt * (active ? 2.5 : 0.8);
        an.ring.rotation.z += rawDt * (active ? 1.5 : 0.2);
      }

      const puzzleSolved = p.solvedPuzzles.includes(chapter.puzzle.id);
      if (puzzleNode) {
        const mat = puzzleNode.crystal.material as THREE.MeshStandardMaterial;
        mat.color.setHex(puzzleSolved ? 0x52e0c4 : 0xd99b38);
        mat.emissive.setHex(puzzleSolved ? 0x2ab89b : 0x8a5812);
        puzzleNode.beam.visible = !puzzleSolved;
        puzzleNode.crystal.rotation.y += rawDt * 1.4;
      }

      // Animate Containers (Chests, Drawers, Wardrobes)
      for (const cn of containerNodes) {
        const opened = p.rpgSave.openedContainers.includes(cn.data.id);
        cn.openProgress = THREE.MathUtils.damp(cn.openProgress, opened ? 1 : 0, 10, rawDt);
        if (cn.rig.isDrawer) {
          cn.rig.lidOrDrawer.position.z = 0.14 + cn.openProgress * 0.42;
        } else if (cn.rig.isWardrobe) {
          cn.rig.lidOrDrawer.rotation.y = -cn.openProgress * 1.45;
        } else {
          cn.rig.lidOrDrawer.rotation.x = -cn.openProgress * 1.35;
        }
        cn.rig.beacon.visible = !opened;
        if (!opened) {
          cn.rig.beacon.rotation.y += rawDt * 2.2;
          cn.rig.beacon.position.y += Math.sin(elapsed * 3.5) * 0.0015;
        }
      }

      // Animate Dracula Coffin & Emergence
      for (const cof of coffinNodes) {
        if (p.gameState === 'playing' && !cof.emerged) {
          const dist = Math.hypot(sim.px - cof.data.x, sim.pz - cof.data.z);
          if (dist < 4.2 && cof.data.id === 'castle_dracula_coffin') {
            cof.emerged = true;
            gothicAudio.playCoffinCreak();
            p.onDraculaEmerges(cof.data.id);
          }
        }
        if (cof.emerged) {
          cof.riseProgress = Math.min(1, cof.riseProgress + rawDt * 0.85);
          cof.rig.lid.position.x = THREE.MathUtils.lerp(0, -1.1, Math.min(1, cof.riseProgress * 1.5));
          cof.rig.lid.rotation.z = THREE.MathUtils.lerp(0, 0.55, Math.min(1, cof.riseProgress * 1.5));
          cof.rig.draculaActor.visible = cof.riseProgress < 0.95;
          cof.rig.draculaActor.rotation.x = THREE.MathUtils.lerp(-Math.PI / 2, 0, cof.riseProgress);
          cof.rig.draculaActor.position.y = THREE.MathUtils.lerp(0.42, 0.85, cof.riseProgress);
          if (cof.riseProgress >= 0.92 && !cof.spawnedBoss) {
            cof.spawnedBoss = true;
            sim.spawnCoffinDraculaFn?.(cof.data.x, cof.data.z);
          }
        }
      }

      // Animate Interactive Props & Secret Mechanisms
      for (const pn of propNodes) {
        const mechActive =
          pn.data.unlocksMechanismId &&
          p.rpgSave.activatedMechanisms.includes(pn.data.unlocksMechanismId);
        const alreadyDone = p.rpgSave.inspectedProps.includes(pn.data.id);

        if (pn.data.kind === 'clock') {
          pn.rig.animPart.rotation.z = Math.sin(elapsed * 2.6) * 0.28;
        } else if (pn.data.kind === 'bookshelf_secret') {
          pn.rig.animPart.position.x = THREE.MathUtils.damp(
            pn.rig.animPart.position.x,
            mechActive ? 2.5 : 0,
            6,
            rawDt,
          );
        } else if (pn.data.kind === 'painting_switch') {
          pn.rig.animPart.rotation.y = THREE.MathUtils.damp(
            pn.rig.animPart.rotation.y,
            mechActive ? 1.15 : 0,
            8,
            rawDt,
          );
        } else if (pn.data.kind === 'lever') {
          pn.rig.animPart.rotation.z = THREE.MathUtils.damp(
            pn.rig.animPart.rotation.z,
            mechActive ? 0.55 : -0.5,
            10,
            rawDt,
          );
        } else if (pn.data.kind === 'statue_rotate') {
          pn.rig.animPart.rotation.y = THREE.MathUtils.damp(
            pn.rig.animPart.rotation.y,
            mechActive ? Math.PI / 2 : 0,
            7,
            rawDt,
          );
        } else if (pn.data.kind === 'vial') {
          pn.rig.animPart.rotation.y += rawDt * 1.8;
          pn.rig.animPart.visible = !alreadyDone;
        }

        if (pn.rig.ghostOverlay) {
          if (pn.ghostFlash > 0) pn.ghostFlash = Math.max(0, pn.ghostFlash - rawDt * 0.45);
          (pn.rig.ghostOverlay.material as THREE.MeshBasicMaterial).opacity = pn.ghostFlash * 0.85;
        }
        pn.rig.beacon.visible = !alreadyDone && !mechActive;
        if (pn.rig.beacon.visible) {
          pn.rig.beacon.rotation.y += rawDt * 2.0;
        }
      }

      // Animate Zone Doors (Locked vs Unlocked — exact match with handleTravelDoor)
      for (const dn of doorNodes) {
        const keyOk =
          !dn.data.requiredKeyId ||
          p.rpgSave.inventory.some((e) => e.itemId === dn.data.requiredKeyId && e.quantity > 0);
        const mechOk =
          !dn.data.requiredMechanismId ||
          p.rpgSave.activatedMechanisms.includes(dn.data.requiredMechanismId);
        const unlocked = keyOk && mechOk;
        const isExitToCastle = dn.data.targetZoneId === 'castle_dracula';
        const mat = dn.rig.veil.material as THREE.MeshStandardMaterial;
        if (unlocked) {
          mat.color.setHex(isExitToCastle ? 0x3ee8a0 : dn.data.isSecret ? 0x63f2cf : 0x5ca8ff);
          mat.emissive.setHex(isExitToCastle ? 0x1eab72 : dn.data.isSecret ? 0x2ec497 : 0x29598f);
          mat.emissiveIntensity = (isExitToCastle ? 1.45 : 1.2) + Math.sin(elapsed * 3.5) * 0.25;
        } else {
          mat.color.setHex(0x8a1e28);
          mat.emissive.setHex(0x520f17);
          mat.emissiveIntensity = 0.85 + Math.sin(elapsed * 2.5) * 0.15;
        }
      }

      const bossList = sim.enemies.filter((e) => e.isBoss);
      const allBossesDefeated = bossList.every((b) => b.defeated);
      const portalUnlocked = isChapterPortalUnlocked({
        altarsActivated: p.activatedAltars.filter((id) =>
          chapter.altars.some((a) => a.id === id),
        ).length,
        requiredAltars: chapter.altars.length,
        puzzleSolved,
        bossDefeated: allBossesDefeated,
      });

      if (portalNode) {
        const veilMat = portalNode.veil.material as THREE.MeshStandardMaterial;
        if (portalUnlocked) {
          veilMat.color.setHex(0x63f2cf);
          veilMat.emissive.setHex(0x36bfa0);
          veilMat.emissiveIntensity = 1.4 + Math.sin(elapsed * 4) * 0.3;
          portalNode.light.color.setHex(0x63f2cf);
          portalNode.light.intensity = 3.2;
        } else {
          veilMat.color.setHex(0x3b1e1e);
          veilMat.emissive.setHex(0x260c0c);
          veilMat.emissiveIntensity = 0.6;
          portalNode.light.color.setHex(0xd4553b);
          portalNode.light.intensity = 1.2;
        }
      }

      if (p.gameState === 'title') {
        // Hero Front-3/4 Showcase on the right half of screen facing South toward Camera, with Gothic Cathedral Nave behind
        const sway = Math.sin(elapsed * 0.55) * 0.16;
        camera.position.set(-1.15 + Math.sin(elapsed * 0.35) * 0.28, 1.56, 8.2);
        camera.lookAt(-0.82, 1.24, 4.5);
        if (localRig) {
          localRig.bodyGroup.visible = true;
          localRig.group.position.set(0.05, 0, 4.5);
          localRig.group.rotation.y = Math.PI - 0.24 + sway;
          localRig.lanternLight.intensity = 3.5;
          localRig.flashlightSpot.intensity = 0;
          for (let r = 0; r < localRig.arcaneRings.length; r++) {
            const ring = localRig.arcaneRings[r];
            ring.rotation.z += rawDt * (r % 2 === 0 ? 1.8 : -1.5);
            ring.rotation.y += rawDt * 0.9;
          }
          for (let a = 0; a < localRig.lightningArcs.length; a++) {
            const arc = localRig.lightningArcs[a];
            arc.rotation.x += rawDt * 3.8;
            arc.rotation.y -= rawDt * 4.4;
          }
          if (localRig.wings) {
            const flap = Math.sin(elapsed * 2.1) * 0.08;
            localRig.wings.left.rotation.y = 0.52 + flap;
            localRig.wings.right.rotation.y = -0.52 - flap;
          }
          if (localRig.handFlame) {
            localRig.handFlame.rotation.y += rawDt * 4.5;
            localRig.handFlame.scale.setScalar(0.9 + Math.sin(elapsed * 8) * 0.18);
          }
        }
      } else if (p.gameState === 'playing') {
        // Cooldowns & Combo decay
        if (sim.slashCooldown > 0) sim.slashCooldown = Math.max(0, sim.slashCooldown - dt);
        if (sim.shootCooldown > 0) sim.shootCooldown = Math.max(0, sim.shootCooldown - dt);
        if (sim.dodgeCooldown > 0) sim.dodgeCooldown = Math.max(0, sim.dodgeCooldown - dt);
        if (sim.dodgeIframes > 0) sim.dodgeIframes = Math.max(0, sim.dodgeIframes - dt);
        if (sim.lifeShieldTimer > 0) sim.lifeShieldTimer = Math.max(0, sim.lifeShieldTimer - dt);
        if (sim.slashAnim > 0) sim.slashAnim = Math.max(0, sim.slashAnim - rawDt);
        if (sim.comboTimer > 0) {
          sim.comboTimer = Math.max(0, sim.comboTimer - dt);
          if (sim.comboTimer === 0) {
            sim.comboCount = 0;
            sim.comboStep = 0;
          }
        }

        if (sim.invisibilityTimer > 0) sim.invisibilityTimer = Math.max(0, sim.invisibilityTimer - dt);
        if (sim.strengthTimer > 0) sim.strengthTimer = Math.max(0, sim.strengthTimer - dt);

        const stats = computeEffectivePlayerStats(p.rpgSave);
        const vInput = p.virtualInputRef.current;
        if (keys.has('KeyU')) sim.camYaw += dt * 2.1;
        if (keys.has('KeyZ')) sim.camYaw -= dt * 2.1;
        if (vInput.yawDelta !== 0) {
          sim.camYaw -= vInput.yawDelta * dt * 2.2;
        }

        if (sim.pulseAnim > 0) {
          sim.pulseAnim = Math.max(0, sim.pulseAnim - rawDt * 2.2);
          const prog = 1 - sim.pulseAnim;
          pulseWaveMesh.position.set(sim.px, 0.1, sim.pz);
          pulseWaveMesh.scale.setScalar(0.8 + prog * 6.8);
          pulseWaveMat.opacity = sim.pulseAnim * 0.85;
        } else {
          pulseWaveMat.opacity = 0;
        }

        // Player Movement OR Dodge Roll Dash
        let isMoving = false;
        if (sim.dodgeTimer > 0) {
          sim.dodgeTimer = Math.max(0, sim.dodgeTimer - dt);
          const dashSpeed = 12.2;
          const [nx, nz] = resolveObstacles(
            sim.px + sim.dodgeDirX * dashSpeed * dt,
            sim.pz + sim.dodgeDirZ * dashSpeed * dt,
          );
          sim.px = nx;
          sim.pz = nz;
          isMoving = true;
        } else {
          let fwd = 0;
          let strafe = 0;
          if (keys.has('KeyW') || keys.has('ArrowUp')) fwd += 1;
          if (keys.has('KeyS') || keys.has('ArrowDown')) fwd -= 1;

          if (sim.cameraPerspective === 'first') {
            if (keys.has('ArrowLeft') || keys.has('KeyA')) sim.camYaw += dt * 2.2;
            if (keys.has('ArrowRight') || keys.has('KeyD')) sim.camYaw -= dt * 2.2;
            sim.pyaw = sim.camYaw;
          } else {
            if (keys.has('KeyA') || keys.has('ArrowLeft')) strafe -= 1;
            if (keys.has('KeyD') || keys.has('ArrowRight')) strafe += 1;
          }

          fwd += -vInput.moveZ;
          strafe += vInput.moveX;

          const mag = Math.hypot(fwd, strafe);
          isMoving = mag > 0.05;
          if (isMoving) {
            const nf = fwd / Math.max(1, mag);
            const ns = strafe / Math.max(1, mag);
            const speed = (sim.crouching ? 2.8 : 5.4) * stats.speedMultiplier;

            const sinC = Math.sin(sim.camYaw);
            const cosC = Math.cos(sim.camYaw);
            const vx = (-sinC * nf + cosC * ns) * speed * dt;
            const vz = (-cosC * nf - sinC * ns) * speed * dt;

            if (
              sim.cameraPerspective === 'third' &&
              (Math.abs(vx) > 0.0001 || Math.abs(vz) > 0.0001)
            ) {
              const targetYaw = Math.atan2(-vx, -vz);
              let diff = targetYaw - sim.pyaw;
              while (diff > Math.PI) diff -= Math.PI * 2;
              while (diff < -Math.PI) diff += Math.PI * 2;
              sim.pyaw += diff * (1 - Math.exp(-12 * dt));
            }

            const [nx, nz] = resolveObstacles(sim.px + vx, sim.pz + vz);
            sim.px = nx;
            sim.pz = nz;

            sim.footstepAccum += speed * dt;
            if (sim.footstepAccum >= 1.85) {
              sim.footstepAccum = 0;
              gothicAudio.playFootstep(sim.crouching);
            }
          }
        }

        // Safe light proximity
        let inSafeLight = false;
        for (const b of zoneBraziers) {
          if (Math.hypot(sim.px - b.x, sim.pz - b.z) < 4.2) {
            inSafeLight = true;
            break;
          }
        }

        // Co-op Partner Sync
        let partnerDist: number | null = null;
        const remoteList = Object.values(p.remotePlayers).filter(
          (rp) => rp.id !== multiplayerClient.getPlayerId() && rp.connected,
        );
        const activeRemote = remoteList[0] || null;
        if (remoteRig) {
          if (activeRemote && p.mode === 'coop_online') {
            remoteRig.group.visible = true;
            const damp = 1 - Math.exp(-12 * dt);
            remoteRig.group.position.x = THREE.MathUtils.lerp(
              remoteRig.group.position.x,
              activeRemote.x,
              damp,
            );
            remoteRig.group.position.z = THREE.MathUtils.lerp(
              remoteRig.group.position.z,
              activeRemote.z,
              damp,
            );
            remoteRig.group.rotation.y = activeRemote.yaw;
            remoteRig.lanternLight.intensity = activeRemote.lanternOn ? 3.2 : 0;
            remoteRig.bodyGroup.scale.y = activeRemote.crouching ? 0.72 : 1.0;
            for (let r = 0; r < remoteRig.arcaneRings.length; r++) {
              const ring = remoteRig.arcaneRings[r];
              ring.rotation.z += rawDt * (r % 2 === 0 ? 2.1 : -1.7);
              ring.rotation.y += rawDt * 1.1;
            }
            if (remoteRig.wings) {
              const flap = Math.sin(elapsed * 2.5) * 0.1;
              remoteRig.wings.left.rotation.y = 0.32 + flap;
              remoteRig.wings.right.rotation.y = -0.32 - flap;
            }
            partnerDist = Math.hypot(sim.px - activeRemote.x, sim.pz - activeRemote.z);
            if (partnerDist < 5 && activeRemote.lanternOn) {
              inSafeLight = true;
            }
          } else {
            remoteRig.group.visible = false;
          }
        }

        // Update Pooled Projectiles (Player Silver Bolts + Enemy Blood Orbs)
        for (const pr of projectiles) {
          if (!pr.active) continue;
          pr.life -= dt;
          pr.x += pr.vx * dt;
          pr.z += pr.vz * dt;
          pr.mesh.position.set(pr.x, pr.y, pr.z);

          if (pr.life <= 0 || Math.abs(pr.x) > 13.5 || Math.abs(pr.z) > 19) {
            pr.active = false;
            pr.mesh.visible = false;
            continue;
          }

          // Check obstacle collision (pillars block blood orbs & bolts!)
          let hitWall = false;
          for (const obs of sim.obstacles) {
            if (Math.hypot(pr.x - obs.x, pr.z - obs.z) < obs.radius) {
              hitWall = true;
              break;
            }
          }
          if (hitWall) {
            pr.active = false;
            pr.mesh.visible = false;
            continue;
          }

          if (!pr.fromEnemy) {
              const isStake = p.rpgSave.equippedWeaponId === 'weapon_silver_stake';
              for (const en of sim.enemies) {
                if (en.defeated) continue;
                const hitR = en.isBoss ? 1.15 : 0.9;
                if (Math.hypot(pr.x - en.x, pr.z - en.z) < hitR) {
                  const norm = Math.hypot(pr.vx, pr.vz) || 1;
                  damageEnemy(en, pr.damage, (pr.vx / norm) * 1.4, (pr.vz / norm) * 1.4, isStake);
                  sim.trauma = Math.min(1, sim.trauma + 0.16);
                  pr.active = false;
                  pr.mesh.visible = false;
                  break;
                }
              }
            } else {
              // Vampire Crimson Orb vs Player (bypassed during Dodge Roll iframes or respawn shield!)
              if (
                sim.dodgeIframes <= 0 &&
                sim.lifeShieldTimer <= 0 &&
                Math.hypot(pr.x - sim.px, pr.z - sim.pz) < 0.78
              ) {
                pr.active = false;
                pr.mesh.visible = false;
                applyPlayerDamage(
                  Math.round(pr.damage * 1.45),
                  `Alcanzado por esfera espectral en ${WORLD_ZONES[p.currentZoneId]?.name || chapter.title}.`,
                  0.52,
                );
              }
            }
          }

        // Update Enemies with Crowd Token Pool, Stealth & Invisibility Potion
        const baseDetect = computeStealthDetectionRadius(
          sim.lanternOn && sim.resources.lanternOil > 0,
          sim.crouching,
          isMoving,
          sim.resources.sanity,
        );
        const invisMult = sim.invisibilityTimer > 0 ? 0.2 : 1.0;
        const detectionRadius = Number((baseDetect * stats.stealthFactor * invisMult).toFixed(2));

        let nearestEnemyDist = 99;
        let enemiesRemaining = 0;
        let activeAttackTokens = sim.enemies.filter(
          (e) => !e.defeated && e.windupTimer > 0,
        ).length;
        const canControlEnemies = p.mode !== 'coop_online' || p.isHost;

        for (let i = 0; i < sim.enemies.length; i++) {
          const en = sim.enemies[i];
          if (en.defeated) {
            if (en.banishTimer > 0) {
              en.banishTimer = Math.max(0, en.banishTimer - rawDt);
              const s = Math.max(0.01, en.banishTimer / 0.65);
              en.rig.group.scale.setScalar(s);
              en.rig.group.rotation.y += rawDt * 10;
              if (en.banishTimer === 0) {
                en.rig.group.visible = false;
              }
            }
            continue;
          }

          enemiesRemaining++;

          // White Emissive Hit Flash
          if (en.hitFlashTimer > 0) {
            en.hitFlashTimer = Math.max(0, en.hitFlashTimer - rawDt);
            for (const hm of en.rig.hitMaterials) {
              hm.emissive.setHex(en.hitFlashTimer > 0 ? 0xffffff : 0x000000);
              hm.emissiveIntensity = en.hitFlashTimer > 0 ? 1.2 : 0;
            }
          }

          if (canControlEnemies) {
            if (en.stunTimer > 0) {
              en.stunTimer = Math.max(0, en.stunTimer - dt);
            } else {
              let targetX = sim.px;
              let targetZ = sim.pz;
              let targetDist = Math.hypot(targetX - en.x, targetZ - en.z);

              if (activeRemote && p.mode === 'coop_online') {
                const rd = Math.hypot(activeRemote.x - en.x, activeRemote.z - en.z);
                if (rd < targetDist) {
                  targetDist = rd;
                  targetX = activeRemote.x;
                  targetZ = activeRemote.z;
                }
              }

              const effectiveDetect = en.isBoss
                ? detectionRadius * 1.28
                : en.archetype === 'stalker'
                  ? detectionRadius * 1.15
                  : detectionRadius;

              if (targetDist < effectiveDetect) {
                const dx = targetX - en.x;
                const dz = targetZ - en.z;
                const angleToTarget = Math.atan2(-dx, -dz);

                if (en.behavior === 'flee') {
                  // Fleeing loot ghost / elusive phantom runs away from player!
                  const awayAngle = Math.atan2(dx, dz);
                  en.x = clamp(
                    en.x - (dx / Math.max(0.1, targetDist)) * en.speed * dt,
                    -12.2,
                    12.2,
                  );
                  en.z = clamp(
                    en.z - (dz / Math.max(0.1, targetDist)) * en.speed * dt,
                    -16.5,
                    16.5,
                  );
                  en.yaw = awayAngle;
                } else if (en.behavior === 'kite' || en.archetype === 'bride' || en.archetype === 'vampire') {
                  const desiredOrbitDist = 5.4;
                  const radialPush = targetDist < desiredOrbitDist ? -0.45 : 0.4;
                  const orbitAngle = angleToTarget + Math.PI / 2.6;
                  en.x = clamp(
                    en.x +
                      (-Math.sin(orbitAngle) + (dx / Math.max(0.1, targetDist)) * radialPush) *
                        en.speed *
                        dt,
                    -12.4,
                    12.4,
                  );
                  en.z = clamp(
                    en.z +
                      (-Math.cos(orbitAngle) + (dz / Math.max(0.1, targetDist)) * radialPush) *
                        en.speed *
                        dt,
                    -17,
                    17,
                  );
                  en.yaw = angleToTarget;

                  en.rangedCooldown -= dt;
                  if (en.rangedCooldown <= 0 && targetDist < 13.5 && sim.spawnBoltFn) {
                    en.rangedCooldown = en.isBoss ? 1.85 : 2.55;
                    const invD = 1 / Math.max(0.1, targetDist);
                    sim.spawnBoltFn(
                      true,
                      en.x,
                      1.35,
                      en.z,
                      dx * invD * 9.0,
                      dz * invD * 9.0,
                      Math.round(en.damage * 0.95),
                    );
                  }
                } else if (en.behavior === 'ambush') {
                  if (targetDist < 6.8) {
                    en.x = clamp(
                      en.x + (dx / Math.max(0.1, targetDist)) * en.speed * 1.28 * dt,
                      -12.4,
                      12.4,
                    );
                    en.z = clamp(
                      en.z + (dz / Math.max(0.1, targetDist)) * en.speed * 1.28 * dt,
                      -17,
                      17,
                    );
                    en.yaw = angleToTarget;
                  }
                } else {
                  const mult = en.windupTimer > 0 ? 0.45 : 1.18;
                  en.x = clamp(
                    en.x + (dx / Math.max(0.1, targetDist)) * en.speed * mult * dt,
                    -12.4,
                    12.4,
                  );
                  en.z = clamp(
                    en.z + (dz / Math.max(0.1, targetDist)) * en.speed * mult * dt,
                    -17,
                    17,
                  );
                  en.yaw = angleToTarget;
                }
              } else {
                en.phase += dt * 0.75;
                const pxGoal = en.homeX + Math.sin(en.phase) * en.patrolRadius * 0.65;
                const pzGoal = en.homeZ + Math.cos(en.phase * 0.7) * en.patrolRadius * 0.55;
                const dx = pxGoal - en.x;
                const dz = pzGoal - en.z;
                const d = Math.hypot(dx, dz);
                if (d > 0.2) {
                  en.x += (dx / d) * en.speed * 0.55 * dt;
                  en.z += (dz / d) * en.speed * 0.55 * dt;
                  en.yaw = Math.atan2(-dx, -dz);
                }
              }
            }
          } else {
            const synced = p.remoteEnemies.find((re) => re.id === en.id);
            if (synced) {
              const damp = 1 - Math.exp(-10 * dt);
              en.x = THREE.MathUtils.lerp(en.x, synced.x, damp);
              en.z = THREE.MathUtils.lerp(en.z, synced.z, damp);
              en.yaw = synced.yaw;
              en.stunTimer = synced.stunned ? 1.0 : 0;
            }
          }

          const localDist = Math.hypot(sim.px - en.x, sim.pz - en.z);
          if (localDist < nearestEnemyDist) nearestEnemyDist = localDist;

          if (en.cooldownTimer > 0) en.cooldownTimer = Math.max(0, en.cooldownTimer - dt);

          const ringMat = en.rig.telegraphRing.material as THREE.MeshBasicMaterial;
          const canWindup = en.windupTimer > 0 || activeAttackTokens < 3;
          if (en.stunTimer <= 0 && localDist < 2.35 && en.cooldownTimer <= 0 && canWindup) {
            if (en.windupTimer === 0) activeAttackTokens++;
            en.windupTimer += dt;
            ringMat.opacity = 0.88;
            const s = 0.72 + (en.windupTimer / 0.42) * 0.75;
            en.rig.telegraphRing.scale.setScalar(s);

            if (en.windupTimer >= 0.42) {
              en.windupTimer = 0;
              en.cooldownTimer = en.isBoss ? 0.95 : 1.15;
              ringMat.opacity = 0;
              applyPlayerDamage(
                Math.round(en.damage * 1.35),
                `${en.isBoss ? `Derrotado por ${en.name}` : 'Herido por las criaturas de la noche'} en ${WORLD_ZONES[p.currentZoneId]?.name || chapter.title}.`,
                0.62,
              );
            }
          } else {
            en.windupTimer = Math.max(0, en.windupTimer - dt * 2);
            ringMat.opacity = en.windupTimer > 0 ? 0.35 : 0;
          }

          en.rig.group.position.set(en.x, 0, en.z);
          en.rig.group.rotation.y = en.yaw;
          en.rig.body.position.y =
            en.archetype === 'bride' || en.archetype === 'ghost' || en.archetype === 'wraith'
              ? 0.16 + Math.sin(elapsed * 3 + i) * 0.08
              : 0;
          en.rig.body.rotation.z = en.stunTimer > 0 ? Math.sin(elapsed * 22) * 0.2 : 0;
          if (en.rig.wings) {
            const wingBeat = Math.sin(elapsed * (en.archetype === 'bride' ? 6.5 : 2.8) + i) * 0.16;
            en.rig.wings.left.rotation.y = 0.32 + wingBeat;
            en.rig.wings.right.rotation.y = -0.32 - wingBeat;
          }
          for (let r = 0; r < en.rig.arcaneRings.length; r++) {
            en.rig.arcaneRings[r].rotation.z += rawDt * (r % 2 === 0 ? 2.2 : -1.8);
            en.rig.arcaneRings[r].rotation.y += rawDt * 1.1;
          }
          for (let a = 0; a < en.rig.lightningArcs.length; a++) {
            en.rig.lightningArcs[a].rotation.x += rawDt * 4.0;
            en.rig.lightningArcs[a].rotation.y -= rawDt * 4.6;
          }
          en.rig.hpBarGroup.lookAt(camera.position);

          const effectiveDetectRing = en.isBoss
            ? detectionRadius * 1.28
            : en.archetype === 'stalker'
              ? detectionRadius * 1.15
              : detectionRadius;
          en.rig.detectRing.scale.setScalar(en.stunTimer > 0 ? 0.01 : effectiveDetectRing);
          const dMat = en.rig.detectRing.material as THREE.MeshBasicMaterial;
          dMat.opacity = localDist < effectiveDetectRing ? 0.42 : 0.2;
        }

        // Update pure resource tick + RPG max HP / Energy / Cursed Relic sanity drain
        const baseTick = updateResources(sim.resources, {
          dt,
          lanternOn: sim.lanternOn && sim.resources.lanternOil > 0,
          crouching: sim.crouching,
          nearEnemyDist: nearestEnemyDist,
          inSafeLight,
          role: p.localRole,
          mode: p.mode,
        });
        const curseDrain = stats.hasCursedRelic ? dt * 0.75 : 0;
        const nextVitality =
          inSafeLight && nearestEnemyDist > 3.5
            ? clamp(sim.resources.vitality + dt * 3.5, 0, stats.maxHp)
            : clamp(sim.resources.vitality, 0, stats.maxHp);
        const nextEnergy = clamp(
          sim.resources.galvanicCharge + dt * (9.5 + stats.energyRegenBonus),
          0,
          stats.maxEnergy,
        );
        sim.resources = {
          vitality: nextVitality,
          lanternOil: baseTick.lanternOil,
          sanity: clamp(baseTick.sanity - curseDrain, 0, 100),
          galvanicCharge: nextEnergy,
        };

        gothicAudio.setTension(clamp(1 - nearestEnemyDist / 11, 0, 1));

        // Update local rig, Silver Blade Swing & Dodge Pose
        if (localRig) {
          localRig.group.position.set(sim.px, 0, sim.pz);
          localRig.group.rotation.y = sim.pyaw;

          const effectiveLantern = sim.lanternOn && sim.resources.lanternOil > 0;
          localRig.lanternLight.intensity = effectiveLantern
            ? 3.1 + Math.sin(elapsed * 11) * 0.25
            : 0;
          localRig.flashlightSpot.intensity = effectiveLantern
            ? 6.8 + Math.sin(elapsed * 14) * 0.35
            : 0;
          localRig.lanternBeam.visible = false;

          const aimYaw = sim.cameraPerspective === 'first' ? sim.camYaw : sim.pyaw;
          const relYaw = aimYaw - sim.pyaw;
          localRig.flashlightSpot.target.position.set(
            -Math.sin(relYaw) * 9,
            0.7,
            -Math.cos(relYaw) * 9,
          );
          localRig.flashlightSpot.target.updateMatrixWorld();

          const glassMat = localRig.lanternGlass.material as THREE.MeshStandardMaterial;
          glassMat.emissiveIntensity = effectiveLantern ? 2.4 : 0.08;

          // Silver Slash Arc Animation
          if (sim.slashAnim > 0) {
            const pRatio = sim.slashAnim / 0.24;
            localRig.slashArc.visible = true;
            localRig.slashArc.rotation.y = -0.8 + (1 - pRatio) * 1.9;
            (localRig.slashArc.material as THREE.MeshBasicMaterial).opacity = pRatio * 0.85;
            localRig.leftArm.rotation.x = -0.7 + (1 - pRatio) * 1.4;
            localRig.leftArm.rotation.y = -0.6 + (1 - pRatio) * 1.5;
          } else {
            localRig.slashArc.visible = false;
            localRig.leftArm.rotation.x = THREE.MathUtils.damp(localRig.leftArm.rotation.x, 0, 12, rawDt);
            localRig.leftArm.rotation.y = THREE.MathUtils.damp(localRig.leftArm.rotation.y, 0, 12, rawDt);
          }

          const targetScaleY = sim.dodgeTimer > 0 ? 0.62 : sim.crouching ? 0.72 : 1.0;
          localRig.bodyGroup.scale.y = THREE.MathUtils.damp(
            localRig.bodyGroup.scale.y,
            targetScaleY,
            14,
            rawDt,
          );
          localRig.bodyGroup.rotation.x = sim.dodgeTimer > 0 ? -0.45 : 0;

          if (isMoving && sim.dodgeTimer <= 0) {
            const stride = Math.sin(elapsed * (sim.crouching ? 7 : 10)) * 0.35;
            localRig.leftLeg.rotation.x = stride;
            localRig.rightLeg.rotation.x = -stride;
          } else {
            localRig.leftLeg.rotation.x = THREE.MathUtils.damp(
              localRig.leftLeg.rotation.x,
              0,
              10,
              rawDt,
            );
            localRig.rightLeg.rotation.x = THREE.MathUtils.damp(
              localRig.rightLeg.rotation.x,
              0,
              10,
              rawDt,
            );
          }

          for (let r = 0; r < localRig.arcaneRings.length; r++) {
            const ring = localRig.arcaneRings[r];
            ring.rotation.z += rawDt * (r % 2 === 0 ? 2.3 : -1.9);
            ring.rotation.y += rawDt * 1.2;
          }
          for (let a = 0; a < localRig.lightningArcs.length; a++) {
            const arc = localRig.lightningArcs[a];
            arc.rotation.x += rawDt * 4.2;
            arc.rotation.y -= rawDt * 4.8;
          }
          if (localRig.wings) {
            const wingBeat = Math.sin(elapsed * (isMoving ? 4.4 : 2.1)) * (isMoving ? 0.14 : 0.07);
            localRig.wings.left.rotation.y = 0.52 + wingBeat;
            localRig.wings.right.rotation.y = -0.52 - wingBeat;
          }
          if (localRig.handFlame) {
            localRig.handFlame.rotation.y += rawDt * 5.2;
            localRig.handFlame.scale.setScalar(0.92 + Math.sin(elapsed * 9) * 0.2);
          }

          localRig.bodyGroup.visible = sim.cameraPerspective === 'third';
        }

        // Dynamic Horror Vignette
        if (vignetteRef.current) {
          const danger = nearestEnemyDist < detectionRadius ? 0.36 : 0;
          const hurt = sim.resources.vitality < 45 ? 0.28 : 0;
          const edgeAlpha = clamp(0.62 + danger * 0.25, 0.55, 0.88);
          const crimson = Math.round((danger + hurt) * 120);
          vignetteRef.current.style.background = `radial-gradient(ellipse at center, transparent 52%, rgba(${crimson}, 4, 8, ${edgeAlpha}) 100%)`;
        }

        // Camera with trauma shake, front portrait inspection [O], & wall pull-in
        sim.trauma = Math.max(0, sim.trauma - rawDt * 1.4);
        const shake = sim.trauma * sim.trauma * 0.14;
        const shakeX = (Math.random() - 0.5) * shake;
        const shakeY = (Math.random() - 0.5) * shake;

        const sinCam = Math.sin(sim.camYaw);
        const cosCam = Math.cos(sim.camYaw);

        if (sim.cameraPerspective === 'first') {
          const headBob =
            isMoving && sim.dodgeTimer <= 0
              ? Math.sin(elapsed * (sim.crouching ? 7 : 11)) * 0.045
              : 0;
          const eyeY = (sim.dodgeTimer > 0 ? 1.0 : sim.crouching ? 1.15 : 1.62) + headBob;
          _camDesired.set(sim.px, eyeY, sim.pz);
          _camTarget.set(sim.px - sinCam * 7, eyeY - 0.12, sim.pz - cosCam * 7);
          camera.position.lerp(_camDesired, 1 - Math.exp(-18 * rawDt));
          camera.lookAt(_camTarget);
        } else if (sim.frontInspect) {
          const portraitYaw = sim.pyaw + 0.28;
          const fx = -Math.sin(portraitYaw);
          const fz = -Math.cos(portraitYaw);
          _vecA.set(sim.px, 1.35, sim.pz);
          _camDesired.set(sim.px + fx * 3.1, 1.62, sim.pz + fz * 3.1);
          _rayDir.subVectors(_camDesired, _vecA);
          const desiredDist = _rayDir.length();
          _rayDir.normalize();
          camRaycaster.set(_vecA, _rayDir);
          camRaycaster.far = desiredDist;
          const hits = camRaycaster.intersectObjects(raycastWalls, true);
          if (hits.length > 0 && hits[0].distance < desiredDist) {
            _camDesired
              .copy(_vecA)
              .addScaledVector(_rayDir, Math.max(1.25, hits[0].distance - 0.3));
          }
          if (sim.snapCameraNextFrame) {
            camera.position.copy(_camDesired);
            sim.snapCameraNextFrame = false;
          } else {
            camera.position.lerp(_camDesired, 1 - Math.exp(-16 * rawDt));
          }
          _camTarget.set(sim.px, 1.18, sim.pz);
          camera.lookAt(_camTarget);
        } else {
          const anchorY = sim.crouching ? 1.05 : 1.32;
          _vecA.set(sim.px, anchorY, sim.pz);
          _camDesired.set(
            sim.px + sinCam * 4.75 + cosCam * 0.56,
            anchorY + 1.48,
            sim.pz + cosCam * 4.75 - sinCam * 0.56,
          );

          _rayDir.subVectors(_camDesired, _vecA);
          const desiredDist = _rayDir.length();
          _rayDir.normalize();
          camRaycaster.set(_vecA, _rayDir);
          camRaycaster.far = desiredDist;
          const hits = camRaycaster.intersectObjects(raycastWalls, true);
          if (hits.length > 0 && hits[0].distance < desiredDist) {
            const safeDist = Math.max(1.85, hits[0].distance - 0.35);
            _camDesired.copy(_vecA).addScaledVector(_rayDir, safeDist);
            if (safeDist < 2.6) {
              _camDesired.y += (2.6 - safeDist) * 0.5;
            }
          }

          if (sim.snapCameraNextFrame) {
            camera.position.copy(_camDesired);
            sim.snapCameraNextFrame = false;
          } else {
            camera.position.lerp(_camDesired, 1 - Math.exp(-12 * rawDt));
          }
          _camTarget.set(sim.px - sinCam * 2.5, anchorY - 0.16, sim.pz - cosCam * 2.5);
          camera.lookAt(_camTarget);
        }
        camera.position.x += shakeX;
        camera.position.y += shakeY;

        // Interaction Detection (Zone Containers -> Props -> Dracula Coffin -> Doors -> Campaign Nodes)
        if (sim.autoInteractCooldown > 0) {
          sim.autoInteractCooldown = Math.max(0, sim.autoInteractCooldown - rawDt);
        }

        let nextPrompt: InteractionPrompt | null = null;
        let autoTriggerPrompt: InteractionPrompt | null = null;

        // 1. Dracula Coffin
        for (const cof of coffinNodes) {
          if (!cof.emerged && Math.hypot(sim.px - cof.data.x, sim.pz - cof.data.z) < 2.9) {
            nextPrompt = {
              type: 'coffin',
              id: cof.data.id,
              label: `Abrir ${cof.data.label}`,
            };
            break;
          }
        }

        // 2. Containers (Drawers, Wardrobes, Desks, Chests)
        if (!nextPrompt) {
          for (const cn of containerNodes) {
            const d = Math.hypot(sim.px - cn.data.x, sim.pz - cn.data.z);
            if (d < 2.5) {
              const opened = p.rpgSave.openedContainers.includes(cn.data.id);
              const needsKey =
                !opened &&
                cn.data.requiresKeyId &&
                !p.rpgSave.inventory.some((e) => e.itemId === cn.data.requiresKeyId && e.quantity > 0);
              nextPrompt = {
                type: 'container',
                id: cn.data.id,
                label: opened
                  ? `${cn.data.label} (Ya registrado)`
                  : needsKey
                    ? `${cn.data.label} · Requiere Llave`
                    : `Abrir ${cn.data.label}`,
                locked: Boolean(needsKey),
              };
              if (!opened && !needsKey && d < 1.75) {
                autoTriggerPrompt = nextPrompt;
              }
              break;
            }
          }
        }

        // 3. Interactive Props & Secret Mechanisms
        if (!nextPrompt) {
          for (const pn of propNodes) {
            const d = Math.hypot(sim.px - pn.data.x, sim.pz - pn.data.z);
            if (d < 2.6) {
              const inspected = p.rpgSave.inspectedProps.includes(pn.data.id);
              nextPrompt = {
                type: 'prop',
                id: pn.data.id,
                label: `Examinar ${pn.data.label}`,
              };
              if (!inspected && d < 1.75) {
                autoTriggerPrompt = nextPrompt;
              }
              break;
            }
          }
        }

        // 4. Zone Doors & Secret Passages
        if (!nextPrompt) {
          for (const dn of doorNodes) {
            const d = Math.hypot(sim.px - dn.data.x, sim.pz - dn.data.z);
            if (d < 3.4) {
              const keyOk =
                !dn.data.requiredKeyId ||
                p.rpgSave.inventory.some((e) => e.itemId === dn.data.requiredKeyId && e.quantity > 0);
              const mechOk =
                !dn.data.requiredMechanismId ||
                p.rpgSave.activatedMechanisms.includes(dn.data.requiredMechanismId);
              const locked = !(keyOk && mechOk);
              nextPrompt = {
                type: 'door',
                id: dn.data.id,
                label: locked
                  ? `${dn.data.label} (Cerrado · activa palanca o busca llave)`
                  : `Entrar: ${dn.data.label}`,
                locked,
              };
              break;
            }
          }
        }

        // 5. Campaign Clues / Relics / Altars / Puzzle / Portal
        if (!nextPrompt && (p.currentZoneId === 'castle_dracula' || p.chapterIndex > 0)) {
          for (const relic of chapter.relics) {
            if (!p.collectedRelics.includes(relic.id)) {
              const d = Math.hypot(sim.px - relic.x, sim.pz - relic.z);
              if (d < 2.8) {
                nextPrompt = {
                  type: 'relic',
                  id: relic.id,
                  label: `Recoger Reliquia: ${relic.name}`,
                };
                if (d < 1.65) autoTriggerPrompt = nextPrompt;
                break;
              }
            }
          }
          if (!nextPrompt) {
            for (const clue of chapter.clues) {
              if (!p.collectedClues.includes(clue.id)) {
                const d = Math.hypot(sim.px - clue.x, sim.pz - clue.z);
                if (d < 2.9) {
                  nextPrompt = { type: 'clue', id: clue.id, label: `Leer ${clue.title}` };
                  if (d < 1.55) autoTriggerPrompt = nextPrompt;
                  break;
                }
              }
            }
          }
          if (!nextPrompt) {
            for (const altar of chapter.altars) {
              if (!p.activatedAltars.includes(altar.id)) {
                const d = Math.hypot(sim.px - altar.x, sim.pz - altar.z);
                if (d < 3.0) {
                  const locked = !hasRequiredRelic(p.collectedRelics, altar.requiredRelicId);
                  nextPrompt = {
                    type: 'altar',
                    id: altar.id,
                    label: `Activar ${altar.label}`,
                    locked,
                  };
                  if (d < 1.75 && !locked) autoTriggerPrompt = nextPrompt;
                  break;
                }
              }
            }
          }
          if (!nextPrompt && !puzzleSolved) {
            const d = Math.hypot(sim.px - chapter.puzzle.x, sim.pz - chapter.puzzle.z);
            if (d < 3.2) {
              const locked = !hasRequiredRelic(p.collectedRelics, chapter.puzzle.requiredRelicId);
              nextPrompt = {
                type: 'puzzle',
                id: chapter.puzzle.id,
                label: locked
                  ? `Bloqueado · Requiere reliquia del capítulo`
                  : `Resolver ${chapter.puzzle.title}`,
                locked,
              };
              if (d < 2.05 && !locked) autoTriggerPrompt = nextPrompt;
            }
          }
          if (!nextPrompt) {
            const d = Math.hypot(sim.px - chapter.portal.x, sim.pz - chapter.portal.z);
            if (d < 3.4) {
              if (portalUnlocked) {
                nextPrompt = {
                  type: 'portal',
                  id: 'portal',
                  label: `Cruzar: ${chapter.portal.label}`,
                };
                if (d < 2.2) autoTriggerPrompt = nextPrompt;
              } else if (!allBossesDefeated) {
                nextPrompt = {
                  type: 'portal',
                  id: 'portal',
                  label: 'Portal sellado: derrota primero al Guardián del Capítulo',
                  locked: true,
                };
              }
            }
          }
        }

        if (
          !nextPrompt &&
          inSafeLight &&
          (sim.resources.vitality < stats.maxHp - 4 ||
            sim.resources.lanternOil < 92 ||
            sim.resources.sanity < 96)
        ) {
          for (const b of zoneBraziers) {
            if (Math.hypot(sim.px - b.x, sim.pz - b.z) < 2.3) {
              nextPrompt = {
                type: 'brazier',
                id: 'brazier',
                label: 'Pebetero Sagrado · Reavivar Farol y Vitalidad',
              };
              break;
            }
          }
        }

        sim.currentPrompt = nextPrompt;
        if (autoTriggerPrompt && sim.autoInteractCooldown <= 0) {
          triggerInteractFromSim(autoTriggerPrompt);
        }

        if (p.mode === 'coop_online' && now - sim.lastNetSend > 55) {
          sim.lastNetSend = now;
          multiplayerClient.sendMove({
            x: Number(sim.px.toFixed(3)),
            y: 0,
            z: Number(sim.pz.toFixed(3)),
            yaw: Number(sim.pyaw.toFixed(3)),
            lanternOn: sim.lanternOn && sim.resources.lanternOil > 0,
            crouching: sim.crouching,
            vitality: Math.round(sim.resources.vitality),
            sanity: Math.round(sim.resources.sanity),
          });
        }
        if (p.mode === 'coop_online' && p.isHost && now - sim.lastEnemySyncSend > 110) {
          sim.lastEnemySyncSend = now;
          multiplayerClient.sendHostEnemies(
            sim.enemies
              .filter((e) => !e.defeated)
              .map((e) => ({
                id: e.id,
                x: Number(e.x.toFixed(2)),
                z: Number(e.z.toFixed(2)),
                yaw: Number(e.yaw.toFixed(2)),
                alerted: e.windupTimer > 0,
                stunned: e.stunTimer > 0,
              })),
          );
        }

        // Throttle React HUD updates to <= 10Hz
        if (now - sim.lastHudSend > 100) {
          sim.lastHudSend = now;
          const activeBoss = bossList.find((b) => !b.defeated) || bossList[0] || null;
          p.onHudUpdate({
            resources: {
              vitality: Math.round(sim.resources.vitality),
              lanternOil: Math.round(sim.resources.lanternOil),
              sanity: Math.round(sim.resources.sanity),
              galvanicCharge: Math.round(sim.resources.galvanicCharge),
            },
            maxVitality: stats.maxHp,
            maxGalvanic: stats.maxEnergy,
            lives: sim.lives,
            maxLives: MAX_PLAYER_LIVES,
            lifeShieldLeft: Math.ceil(sim.lifeShieldTimer),
            invisibilityLeft: Math.ceil(sim.invisibilityTimer),
            strengthLeft: Math.ceil(sim.strengthTimer),
            lanternOn: sim.lanternOn && sim.resources.lanternOil > 0,
            crouching: sim.crouching,
            dodging: sim.dodgeIframes > 0,
            cameraPerspective: sim.cameraPerspective,
            frontInspect: sim.frontInspect,
            stealthExposed: nearestEnemyDist < detectionRadius,
            inSafeLight,
            nearEnemyDist: Math.round(nearestEnemyDist),
            enemiesRemaining,
            enemiesTotal: sim.enemies.length,
            comboCount: sim.comboCount,
            bossInfo: activeBoss
              ? {
                  name: activeBoss.name,
                  hp: Math.round(activeBoss.hp),
                  maxHp: activeBoss.maxHp,
                  defeated: activeBoss.defeated,
                }
              : null,
            prompt: nextPrompt,
            partnerDist: partnerDist !== null ? Math.round(partnerDist) : null,
            playerPos: { x: sim.px, z: sim.pz, yaw: sim.pyaw },
            enemyPositions: sim.enemies.map((e) => ({
              id: e.id,
              x: e.x,
              z: e.z,
              alerted: e.windupTimer > 0,
              stunned: e.stunTimer > 0,
              defeated: e.defeated,
              isBoss: e.isBoss,
            })),
            interactables: [
              ...containerNodes.map((cn) => ({
                id: cn.data.id,
                x: cn.data.x,
                z: cn.data.z,
                kind: 'container' as const,
                opened: p.rpgSave.openedContainers.includes(cn.data.id),
              })),
              ...doorNodes.map((dn) => ({
                id: dn.data.id,
                x: dn.data.x,
                z: dn.data.z,
                kind: 'door' as const,
              })),
            ],
          });
        }
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearInputs);
      document.removeEventListener('visibilitychange', clearInputs);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);
      clearWorld();
      particleGeo.dispose();
      particleMat.dispose();
      pulseWaveGeo.dispose();
      pulseWaveMat.dispose();
      boltGeo.dispose();
      playerBoltMat.dispose();
      enemyOrbMat.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div className="fixed inset-0 w-full h-full select-none">
      <div
        ref={mountRef}
        data-testid="game-canvas-mount"
        className="w-full h-full"
      />
      <div
        ref={vignetteRef}
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(ellipse at center, transparent 54%, rgba(5, 4, 8, 0.65) 100%)',
        }}
      />
    </div>
  );
};
