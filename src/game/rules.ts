export type GameMode = 'solo' | 'coop_online' | 'coop_local';
export type PlayerRole = 'erudite' | 'promethean';
export type CameraPerspective = 'third' | 'first';

export interface ResourceState {
  vitality: number; // 0-100
  lanternOil: number; // 0-100
  sanity: number; // 0-100
  galvanicCharge: number; // 0-100 (powers Silver Crossbow & Repel Nova)
}

export interface ResourceTickInput {
  dt: number;
  lanternOn: boolean;
  crouching: boolean;
  nearEnemyDist: number;
  inSafeLight: boolean;
  role: PlayerRole;
  mode: GameMode;
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

/**
 * Pure deterministic resource update per simulation step.
 * Respects role asymmetry and Solo vs Co-op difficulty modifiers.
 */
export function updateResources(
  prev: ResourceState,
  input: ResourceTickInput,
): ResourceState {
  const dt = clamp(input.dt, 0, 0.05);
  const modeMultiplier = input.mode === 'solo' ? 0.85 : 1.1;

  // Lantern oil drains when lantern is on, recovers near safe braziers
  const oilEfficiency = input.role === 'erudite' ? 0.8 : 1.0;
  let lanternOil = prev.lanternOil;
  if (input.lanternOn) {
    lanternOil -= dt * 1.15 * oilEfficiency * modeMultiplier;
  } else if (input.inSafeLight) {
    lanternOil += dt * 7.5;
  }
  lanternOil = clamp(lanternOil, 0, 100);

  // Sanity drains in total darkness or when stalked closely, stabilizes in safe light
  let sanity = prev.sanity;
  const effectiveLantern = input.lanternOn && lanternOil > 0;
  if (!effectiveLantern && !input.inSafeLight) {
    sanity -= dt * 2.1 * modeMultiplier;
  }
  if (input.nearEnemyDist < 8.0) {
    const proximity = (8.0 - input.nearEnemyDist) / 8.0;
    sanity -= dt * (3.2 * proximity) * modeMultiplier;
  } else if (input.inSafeLight) {
    sanity += dt * 4.5;
  }
  sanity = clamp(sanity, 0, 100);

  // Galvanic / Silver Voltaic charge regenerates briskly for active Van Helsing combat
  const regenRate = input.role === 'promethean' ? 11.0 : 9.0;
  const galvanicCharge = clamp(prev.galvanicCharge + dt * regenRate, 0, 100);

  // Safe light braziers gently restore vitality as well as oil and sanity
  let vitality = prev.vitality;
  if (input.inSafeLight && input.nearEnemyDist > 3.5) {
    vitality = clamp(vitality + dt * 3.5, 0, 100);
  }

  return {
    vitality,
    lanternOil,
    sanity,
    galvanicCharge,
  };
}

/**
 * Computes stealth exposure radius (meters at which enemies detect the player).
 */
export function computeStealthDetectionRadius(
  lanternOn: boolean,
  crouching: boolean,
  moving: boolean,
  sanity: number,
): number {
  let radius = 4.5;
  if (lanternOn) radius += 2.2;
  if (crouching) radius *= 0.45;
  if (moving && !crouching) radius += 1.0;
  if (sanity < 30) radius += 1.0; // Panic breathing draws attention
  return Number(radius.toFixed(2));
}

/**
 * Computes combo multiplier (Van Helsing style 1.0x up to 2.2x damage).
 */
export function computeComboMultiplier(comboCount: number): number {
  const effective = Math.max(0, comboCount);
  return Number(Math.min(2.2, 1.0 + effective * 0.12).toFixed(2));
}

/**
 * Van Helsing 3-hit Silver Blade Melee Slash check (arc + finisher bonus).
 */
export function computeMeleeSlash(
  comboStep: number,
  comboCount: number,
  role: PlayerRole,
): {
  damage: number;
  range: number;
  cosHalfAngle: number;
  knockback: number;
  isFinisher: boolean;
  nextStep: number;
} {
  const isFinisher = comboStep % 3 === 2;
  const baseDamage = role === 'erudite' ? 28 : 25;
  const mult = computeComboMultiplier(comboCount);
  const finisherMult = isFinisher ? 1.55 : 1.0;
  return {
    damage: Math.round(baseDamage * mult * finisherMult),
    range: isFinisher ? 4.3 : 3.7,
    cosHalfAngle: 0.15, // ~162 degree wide front arc
    knockback: isFinisher ? 4.4 : 2.1,
    isFinisher,
    nextStep: (comboStep + 1) % 3,
  };
}

/**
 * Van Helsing Repeater Silver Crossbow / Pistol Bolt shot.
 */
export function triggerCrossbowBolt(
  resources: ResourceState,
  comboCount: number,
  role: PlayerRole,
): {
  allowed: boolean;
  nextResources: ResourceState;
  damage: number;
  speed: number;
} {
  const cost = role === 'erudite' ? 8 : 10;
  if (resources.galvanicCharge < cost) {
    return { allowed: false, nextResources: resources, damage: 0, speed: 0 };
  }
  const baseDamage = role === 'erudite' ? 26 : 22;
  const mult = computeComboMultiplier(comboCount);
  return {
    allowed: true,
    nextResources: {
      ...resources,
      galvanicCharge: clamp(resources.galvanicCharge - cost, 0, 100),
    },
    damage: Math.round(baseDamage * mult),
    speed: 22,
  };
}

/**
 * Van Helsing Dodge Roll (grants invulnerability frames + burst speed).
 */
export function triggerDodgeRoll(
  cooldownRemaining: number,
  resources: ResourceState,
): {
  allowed: boolean;
  nextResources: ResourceState;
  duration: number;
  iframeDuration: number;
  cooldown: number;
} {
  if (cooldownRemaining > 0) {
    return {
      allowed: false,
      nextResources: resources,
      duration: 0,
      iframeDuration: 0,
      cooldown: cooldownRemaining,
    };
  }
  return {
    allowed: true,
    nextResources: resources,
    duration: 0.34,
    iframeDuration: 0.38,
    cooldown: 0.85,
  };
}

/**
 * Computes damage applied to an enemy or barrier using Galvanic Holy Pulse Nova.
 */
export function triggerRepelPulse(
  resources: ResourceState,
  role: PlayerRole,
): { allowed: boolean; nextResources: ResourceState; pulsePower: number; radius: number } {
  const cost = role === 'promethean' ? 24 : 28;
  if (resources.galvanicCharge < cost) {
    return { allowed: false, nextResources: resources, pulsePower: 0, radius: 0 };
  }
  const pulsePower = role === 'promethean' ? 54 : 42;
  const radius = role === 'erudite' ? 8.2 : 7.5;
  return {
    allowed: true,
    nextResources: {
      ...resources,
      galvanicCharge: clamp(resources.galvanicCharge - cost, 0, 100),
    },
    pulsePower,
    radius,
  };
}

/**
 * Dracula: Resurrection / Last Sanctuary Relic Lock validator.
 */
export function hasRequiredRelic(
  collectedRelics: string[],
  requiredRelicId?: string,
): boolean {
  if (!requiredRelicId) return true;
  return collectedRelics.includes(requiredRelicId);
}

/**
 * Validates chapter puzzle solutions across the 4 chapters.
 */
export function validatePuzzleAnswer(
  chapterIndex: number,
  selectedIndices: number[],
  expectedIndices: number[],
): boolean {
  if (selectedIndices.length !== expectedIndices.length) return false;
  if (chapterIndex === 1) {
    // Chapter II (Galvanic Voltage Balance): order-independent matching of 3 coils
    const a = [...selectedIndices].sort((x, y) => x - y);
    const b = [...expectedIndices].sort((x, y) => x - y);
    return a.every((v, i) => v === b[i]);
  }
  // Sequence-exact matching for Chapters I, III, IV
  return selectedIndices.every((v, i) => v === expectedIndices[i]);
}

/**
 * Checks whether all objectives required to unlock the chapter portal are fulfilled.
 */
export function isChapterPortalUnlocked(params: {
  altarsActivated: number;
  requiredAltars: number;
  puzzleSolved: boolean;
  bossDefeated?: boolean;
}): boolean {
  const bossOk = params.bossDefeated ?? true;
  return params.altarsActivated >= params.requiredAltars && params.puzzleSolved && bossOk;
}

/**
 * Normalizes a multiplayer room code to 4 alphanumeric characters.
 */
export function normalizeRoomCode(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 4);
}

export const MAX_PLAYER_LIVES = 4;

/**
 * Consumes 1 life when player vitality hits 0. Restores vitality if lives remain.
 */
export function consumePlayerLife(
  currentLives: number,
  maxHp: number,
): { livesLeft: number; restoredHp: number; gameOver: boolean } {
  const safeLives = Math.max(0, Math.floor(currentLives));
  const livesLeft = Math.max(0, safeLives - 1);
  if (livesLeft <= 0) {
    return { livesLeft: 0, restoredHp: 0, gameOver: true };
  }
  return {
    livesLeft,
    restoredHp: Math.max(1, Math.round(maxHp)),
    gameOver: false,
  };
}

