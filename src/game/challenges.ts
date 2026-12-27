export type ChallengeKind = 'lockpick' | 'coils' | 'demeter' | 'brides';

export type ChallengeMode = 'solo' | 'coop' | 'versus';

export interface ChallengeMeta {
  kind: ChallengeKind;
  title: string;
  shortLabel: string;
  genreLabel: string;
  subtitle: string;
  character: string;
  controlHint: string;
  coopTip: string;
  rewardXp: number;
  rewardGold: number;
  perfectGoldBonus: number;
}

export const CHALLENGE_META: Record<ChallengeKind, ChallengeMeta> = {
  lockpick: {
    kind: 'lockpick',
    title: 'Caza de Ataúdes de Van Helsing',
    shortLabel: 'Ataúdes',
    genreLabel: 'Reflejos y estaca',
    subtitle:
      'Cuando se abra un ataúd, tócalo (o pulsa su número 1–9) para clavarle la estaca. ¡Sin trampa ni prisa! Logra 10 impactos antes de que acabe el tiempo.',
    character: 'Abraham Van Helsing · Drácula',
    controlHint: 'Clic o teclas 1–9 · Rojo = +1 · Dorado = +2 · Reloj = +4 seg',
    coopTip: 'En 2P ambos cazan en la misma cripta: gana quien logre los 10 impactos primero.',
    rewardXp: 95,
    rewardGold: 60,
    perfectGoldBonus: 40,
  },
  coils: {
    kind: 'coils',
    title: 'Triqui de Frankenstein',
    shortLabel: 'Triqui',
    genreLabel: 'Tres en raya',
    subtitle:
      '¡El clásico tres en raya! Toca una casilla para poner tu rayo (⚡) y haz 3 en línea horizontal, vertical o diagonal antes que Igor (💀).',
    character: 'Víctor Frankenstein · Igor',
    controlHint: 'Solo clic o toque · Haz 3 rayos en línea para ganar',
    coopTip: 'En 2P ambos juegan su propia partida contra Igor: gana quien logre 3 en línea primero.',
    rewardXp: 115,
    rewardGold: 75,
    perfectGoldBonus: 45,
  },
  demeter: {
    kind: 'demeter',
    title: 'Carga del Barco Demeter',
    shortLabel: 'Demeter',
    genreLabel: 'Radar y deducción',
    subtitle:
      'Entre las 16 cajas del barco se esconden 3 Reliquias de Plata y 3 Murciélagos. Cada caja vacía te dice la distancia exacta a la reliquia más cercana.',
    character: 'Barco Demeter · Varna → Whitby',
    controlHint: '¡Al lado! = 1 casilla · Tibio = 2 · Frío = lejos · 3 vidas',
    coopTip: 'En 2P ambos exploran la misma cubierta: gana quien rescate las 3 reliquias antes.',
    rewardXp: 120,
    rewardGold: 80,
    perfectGoldBonus: 45,
  },
  brides: {
    kind: 'brides',
    title: 'Tarot de las Tres Novias',
    shortLabel: 'Tarot',
    genreLabel: 'Memoria de parejas',
    subtitle:
      'Voltea las cartas de 2 en 2 para emparejar los 6 símbolos góticos. Al empezar tendrás un vistazo breve de todas las cartas.',
    character: 'Las Novias · Hombre Lobo',
    controlHint: '6 parejas · 8 fallos permitidos · ¡Memoriza los pares!',
    coopTip: 'En 2P ambos juegan con el mismo mazo mezclado: gana quien encuentre las 6 parejas primero.',
    rewardXp: 110,
    rewardGold: 70,
    perfectGoldBonus: 40,
  },
};

export const CHALLENGE_ORDER: readonly ChallengeKind[] = [
  'lockpick',
  'coils',
  'demeter',
  'brides',
];

/**
 * Deterministic PRNG so 2-player online challenges share identical puzzles on both screens.
 */
export function createSeededRng(seed: number): () => number {
  let state = (Math.floor(seed * 1000003) >>> 0) || 123456789;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------------------
// 1. COFFIN HUNT ('lockpick') — Easy, Interactive 3×3 Whack-a-Vampire!
// ---------------------------------------------------------------------------

export type CoffinOccupantKind = 'vampire' | 'golden' | 'clock';

export interface CoffinSpawn {
  slot: number; // 0..8
  kind: CoffinOccupantKind;
  durationMs: number;
  spawnedAt: number;
  expiresAt: number;
}

export const COFFIN_COUNT = 9;
export const COFFIN_GOAL_HITS = 10;
export const COFFIN_TIME_SEC = 35;

export function pickNextCoffinSpawn(
  occupiedSlots: number[],
  nowMs: number,
  rng: () => number = Math.random,
): CoffinSpawn | null {
  const free: number[] = [];
  for (let i = 0; i < COFFIN_COUNT; i++) {
    if (!occupiedSlots.includes(i)) free.push(i);
  }
  if (free.length === 0) return null;

  const slot = free[Math.floor(rng() * free.length)];
  const roll = rng();
  const kind: CoffinOccupantKind = roll < 0.22 ? 'golden' : roll < 0.34 ? 'clock' : 'vampire';
  const durationMs = kind === 'golden' ? 2400 : kind === 'clock' ? 2700 : 2800;

  return {
    slot,
    kind,
    durationMs,
    spawnedAt: nowMs,
    expiresAt: nowMs + durationMs,
  };
}

export function coffinHitReward(kind: CoffinOccupantKind): {
  hits: number;
  bonusSec: number;
  points: number;
  label: string;
} {
  switch (kind) {
    case 'golden':
      return { hits: 2, bonusSec: 0, points: 140, label: '¡DORADO +2!' };
    case 'clock':
      return { hits: 1, bonusSec: 4, points: 90, label: '¡+4 SEG!' };
    case 'vampire':
    default:
      return { hits: 1, bonusSec: 0, points: 70, label: '¡ZAS! +1' };
  }
}

// ---------------------------------------------------------------------------
// 2. FRANKENSTEIN TRIQUI ('coils') — Classic 3-in-a-row vs friendly Igor!
// ---------------------------------------------------------------------------

export type TriquiCell = 'X' | 'O' | null;

export const TRIQUI_WIN_LINES: readonly (readonly [number, number, number])[] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

export const TRIQUI_MAX_LOSSES = 3;

export function checkTriquiWinner(board: readonly TriquiCell[]): {
  winner: 'X' | 'O' | 'draw' | null;
  line: readonly [number, number, number] | null;
} {
  for (const line of TRIQUI_WIN_LINES) {
    const [a, b, c] = line;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], line };
    }
  }
  if (board.every((cell) => cell !== null)) {
    return { winner: 'draw', line: null };
  }
  return { winner: null, line: null };
}

function findImmediateTriquiMove(
  board: readonly TriquiCell[],
  mark: 'X' | 'O',
): number | null {
  for (const [a, b, c] of TRIQUI_WIN_LINES) {
    const vals = [board[a], board[b], board[c]];
    const markCount = vals.filter((v) => v === mark).length;
    const emptyIdx = vals.indexOf(null);
    if (markCount === 2 && emptyIdx !== -1) {
      return emptyIdx === 0 ? a : emptyIdx === 1 ? b : c;
    }
  }
  return null;
}

/**
 * Friendly Igor AI: plays fair and makes playful mistakes so the player genuinely enjoys winning.
 */
export function pickIgorTriquiMove(
  board: readonly TriquiCell[],
  rng: () => number = Math.random,
): number {
  const empty: number[] = [];
  for (let i = 0; i < board.length; i++) {
    if (board[i] === null) empty.push(i);
  }
  if (empty.length === 0) return -1;

  // Sometimes takes a winning move (45%)
  const winMove = findImmediateTriquiMove(board, 'O');
  if (winMove !== null && rng() < 0.45) return winMove;

  // Sometimes blocks the player (30%) so matches feel alive but very winnable
  const blockMove = findImmediateTriquiMove(board, 'X');
  if (blockMove !== null && rng() < 0.3) return blockMove;

  return empty[Math.floor(rng() * empty.length)];
}

// ---------------------------------------------------------------------------
// 3. DEMETER CARGO RADAR — 4×4 Crates of Varna (Find 3 Relics, avoid 3 Bats)
// ---------------------------------------------------------------------------

export type CrateContent = 'relic' | 'bat' | 'empty';

export interface DemeterCrate {
  index: number;
  row: number;
  col: number;
  content: CrateContent;
  revealed: boolean;
  nearestRelicDist: number;
  hintLabel: string;
}

export const DEMETER_GRID_SIZE = 4;
export const DEMETER_RELIC_COUNT = 3;
export const DEMETER_BAT_COUNT = 3;

export function generateDemeterCargo(seed = 0.57): DemeterCrate[] {
  const rng = createSeededRng(seed);
  const total = DEMETER_GRID_SIZE * DEMETER_GRID_SIZE;
  const indices = Array.from({ length: total }, (_, i) => i);
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }

  const relicSet = new Set(indices.slice(0, DEMETER_RELIC_COUNT));
  const batSet = new Set(
    indices.slice(DEMETER_RELIC_COUNT, DEMETER_RELIC_COUNT + DEMETER_BAT_COUNT),
  );

  const crates: DemeterCrate[] = [];
  for (let idx = 0; idx < total; idx++) {
    const row = Math.floor(idx / DEMETER_GRID_SIZE);
    const col = idx % DEMETER_GRID_SIZE;
    const content: CrateContent = relicSet.has(idx)
      ? 'relic'
      : batSet.has(idx)
        ? 'bat'
        : 'empty';
    crates.push({
      index: idx,
      row,
      col,
      content,
      revealed: false,
      nearestRelicDist: 99,
      hintLabel: '',
    });
  }

  return recalculateCrateHints(crates);
}

export function recalculateCrateHints(crates: DemeterCrate[]): DemeterCrate[] {
  const activeRelics = crates.filter((c) => c.content === 'relic' && !c.revealed);
  return crates.map((crate) => {
    if (crate.content !== 'empty') return crate;
    if (activeRelics.length === 0) {
      return { ...crate, nearestRelicDist: 0, hintLabel: 'Limpio' };
    }
    let minDist = 99;
    for (const rel of activeRelics) {
      const d = Math.abs(crate.row - rel.row) + Math.abs(crate.col - rel.col);
      if (d < minDist) minDist = d;
    }
    const hintLabel =
      minDist === 1 ? '¡AL LADO!' : minDist === 2 ? 'TIBIO (2)' : `FRÍO (${minDist})`;
    return { ...crate, nearestRelicDist: minDist, hintLabel };
  });
}

// ---------------------------------------------------------------------------
// 4. BRIDES TAROT — 4×3 Gothic Memory Match (6 iconic pairs)
// ---------------------------------------------------------------------------

export type TarotSymbolId = 'rose' | 'chalice' | 'bat' | 'moon' | 'stake' | 'crown';

export interface TarotCard {
  id: number;
  symbol: TarotSymbolId;
  label: string;
  matched: boolean;
  flipped: boolean;
}

const TAROT_PAIRS: Array<{ symbol: TarotSymbolId; label: string }> = [
  { symbol: 'rose', label: 'Rosa' },
  { symbol: 'chalice', label: 'Cáliz' },
  { symbol: 'bat', label: 'Fuego' },
  { symbol: 'moon', label: 'Luna' },
  { symbol: 'stake', label: 'Estaca' },
  { symbol: 'crown', label: 'Corona' },
];

export const TAROT_MAX_MISSES = 8;

export function generateTarotDeck(seed = 0.71): TarotCard[] {
  const rng = createSeededRng(seed);
  const deck: TarotCard[] = [];
  let id = 0;
  for (const pair of TAROT_PAIRS) {
    deck.push({ id: id++, symbol: pair.symbol, label: pair.label, matched: false, flipped: false });
    deck.push({ id: id++, symbol: pair.symbol, label: pair.label, matched: false, flipped: false });
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

// ---------------------------------------------------------------------------
// STORY MAPPINGS
// ---------------------------------------------------------------------------

export function pickChallengeForProp(propId: string): ChallengeKind | null {
  switch (propId) {
    case 'castle_van_helsing_note':
      return 'lockpick';
    case 'lab_igor_ledger':
      return 'coils';
    case 'cat_demeter_log':
      return 'demeter';
    case 'castle_mirror':
      return 'brides';
    default:
      return null;
  }
}

export function pickChallengeForChapter(chapterIndex: number): ChallengeKind {
  const order: ChallengeKind[] = ['lockpick', 'coils', 'demeter', 'brides'];
  return order[((chapterIndex % order.length) + order.length) % order.length];
}
