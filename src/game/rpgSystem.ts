import { HeroPersona } from './inspirations';

export type ItemCategory =
  | 'weapon'
  | 'potion'
  | 'key'
  | 'relic'
  | 'document'
  | 'special';

export type ItemRarity = 'common' | 'special' | 'legendary' | 'cursed';

export interface RpgItem {
  id: string;
  name: string;
  category: ItemCategory;
  rarity: ItemRarity;
  description: string;
  effectLabel: string;
  attackBonus?: number;
  vampireMultiplier?: number;
  maxHpBonus?: number;
  defenseBonus?: number;
  energyRegenBonus?: number;
  healAmount?: number;
  energyRestore?: number;
  invisibilityDuration?: number;
  strengthDuration?: number;
  consumable?: boolean;
  iconKey: string;
}

export interface InventoryEntry {
  itemId: string;
  quantity: number;
}

export type SkillUpgradeId = 'vitality' | 'strength' | 'stealth' | 'volta';

export interface SkillLevels {
  vitality: number; // +20 Max HP per rank
  strength: number; // +15% weapon & stake damage per rank
  stealth: number; // -12% detection radius & longer invisibility
  volta: number; // +15 Max Energy & faster regen
}

export interface PersonaRpgBonus {
  title: string;
  maxHpBonus: number;
  maxEnergyBonus: number;
  damageMultiplier: number;
  speedMultiplier: number;
  defenseReduction: number; // 0..0.35
  lifestealOnHit: number;
  stealthFactor: number; // <1 means harder to detect
  xpMultiplier: number;
  perkSummary: string;
}

export const PERSONA_RPG_BONUSES: Record<HeroPersona, PersonaRpgBonus> = {
  crown_dracula: {
    title: 'Soberano Carmesí',
    maxHpBonus: 15,
    maxEnergyBonus: 10,
    damageMultiplier: 1.2,
    speedMultiplier: 1.05,
    defenseReduction: 0.08,
    lifestealOnHit: 4,
    stealthFactor: 0.92,
    xpMultiplier: 1.0,
    perkSummary: '+20% daño cuerpo a cuerpo y roba +4 de Salud por cada golpe certero.',
  },
  anatomy_creature: {
    title: 'Coloso Prometeico',
    maxHpBonus: 40,
    maxEnergyBonus: 15,
    damageMultiplier: 1.15,
    speedMultiplier: 0.96,
    defenseReduction: 0.22,
    lifestealOnHit: 0,
    stealthFactor: 1.05,
    xpMultiplier: 1.0,
    perkSummary: '+40 Salud Máxima y 22% de resistencia física frente a golpes y trampas.',
  },
  nocturnal_winged: {
    title: 'Centinela Alado',
    maxHpBonus: 10,
    maxEnergyBonus: 20,
    damageMultiplier: 1.1,
    speedMultiplier: 1.16,
    defenseReduction: 0.08,
    lifestealOnHit: 1,
    stealthFactor: 0.8,
    xpMultiplier: 1.05,
    perkSummary: '+16% velocidad, mayor agilidad de esquiva y sigilo nocturno natural.',
  },
  arcane_wanderer: {
    title: 'Erudito de lo Oculto',
    maxHpBonus: 10,
    maxEnergyBonus: 35,
    damageMultiplier: 1.05,
    speedMultiplier: 1.04,
    defenseReduction: 0.06,
    lifestealOnHit: 0,
    stealthFactor: 0.88,
    xpMultiplier: 1.28,
    perkSummary: '+35 Energía Voltaica, regeneración veloz y +28% XP al investigar secretos.',
  },
};

export const ITEM_CATALOG: Record<string, RpgItem> = {
  weapon_silver_blade: {
    id: 'weapon_silver_blade',
    name: 'Espada de Plata de la Orden',
    category: 'weapon',
    rarity: 'common',
    description: 'Hoja templada con plata lunar para repeler criaturas nocturnas.',
    effectLabel: '+0 ATQ base · equilibrada',
    attackBonus: 0,
    vampireMultiplier: 1.15,
    iconKey: 'sword',
  },
  weapon_silver_stake: {
    id: 'weapon_silver_stake',
    name: 'Estaca de Plata Consagrada',
    category: 'weapon',
    rarity: 'special',
    description:
      'Estaca tallada en fresno y punta de plata pura. Letal contra vampiros y señores de ataúd.',
    effectLabel: '+14 ATQ · x2.4 contra Vampiros y Drácula',
    attackBonus: 14,
    vampireMultiplier: 2.4,
    iconKey: 'stake',
  },
  weapon_crimson_scythe: {
    id: 'weapon_crimson_scythe',
    name: 'Hoz Carmesí de Valaquia',
    category: 'weapon',
    rarity: 'legendary',
    description: 'Reliquia cortante hallada en las bóvedas antiguas. Amplifica el tajo circular.',
    effectLabel: '+24 ATQ · +1.5x daño crítico',
    attackBonus: 24,
    vampireMultiplier: 1.45,
    iconKey: 'scythe',
  },
  weapon_voltaic_pike: {
    id: 'weapon_voltaic_pike',
    name: 'Lanza Voltaica de Ingolstadt',
    category: 'weapon',
    rarity: 'special',
    description: 'Descarga impulsos eléctricos en cada estocada y recarga energía.',
    effectLabel: '+18 ATQ · descarga voltaica',
    attackBonus: 18,
    vampireMultiplier: 1.3,
    iconKey: 'pike',
  },
  potion_health: {
    id: 'potion_health',
    name: 'Poción de Vitalidad Carmesí',
    category: 'potion',
    rarity: 'common',
    description: 'Elixir alquímico que restaura rápidamente las heridas en combate.',
    effectLabel: 'Restaura +48 Salud y +15 Cordura',
    healAmount: 48,
    consumable: true,
    iconKey: 'potion_red',
  },
  potion_invisibility: {
    id: 'potion_invisibility',
    name: 'Poción de Invisibilidad Espectral',
    category: 'potion',
    rarity: 'special',
    description: 'Vuelve tu silueta translúcida durante 16 segundos para evadir enemigos.',
    effectLabel: '16 s de invisibilidad ante enemigos',
    invisibilityDuration: 16,
    consumable: true,
    iconKey: 'potion_ghost',
  },
  potion_strength: {
    id: 'potion_strength',
    name: 'Poción de Fuerza Prometeica',
    category: 'potion',
    rarity: 'special',
    description: 'Infusión galvánica que multiplica tu potencia de ataque durante 22 segundos.',
    effectLabel: '+60% daño cuerpo a cuerpo y estacas (22 s)',
    strengthDuration: 22,
    consumable: true,
    iconKey: 'potion_gold',
  },
  potion_volta_elixir: {
    id: 'potion_volta_elixir',
    name: 'Ampolla de Éter Eléctrico',
    category: 'potion',
    rarity: 'common',
    description: 'Recarga al instante la energía de la ballesta, pulso y aceite del farol.',
    effectLabel: '+55 Energía/Volta y +30 Aceite',
    energyRestore: 55,
    consumable: true,
    iconKey: 'potion_blue',
  },
  key_library_ancient: {
    id: 'key_library_ancient',
    name: 'Llave Antigua de la Biblioteca',
    category: 'key',
    rarity: 'special',
    description: 'Llave de latón grabada con búhos que abre la Biblioteca Prohibida.',
    effectLabel: 'Desbloquea la Biblioteca Prohibida',
    iconKey: 'key',
  },
  key_lab_voltaic: {
    id: 'key_lab_voltaic',
    name: 'Llave Aislada del Laboratorio',
    category: 'key',
    rarity: 'special',
    description: 'Llave con empuñadura de baquelita para acceder al ala de Frankenstein.',
    effectLabel: 'Desbloquea el Laboratorio de Frankenstein',
    iconKey: 'key',
  },
  key_catacombs_iron: {
    id: 'key_catacombs_iron',
    name: 'Llave Férrea de las Catacumbas',
    category: 'key',
    rarity: 'special',
    description: 'Forjada en hierro negro. Abre la reja hacia las criptas subterráneas.',
    effectLabel: 'Desbloquea las Catacumbas',
    iconKey: 'key',
  },
  key_treasure_royal: {
    id: 'key_treasure_royal',
    name: 'Llave Maestra del Tesoro',
    category: 'key',
    rarity: 'legendary',
    description: 'Llave ornamentada con rubíes que abre la Cámara de Tesoros y cofres reales.',
    effectLabel: 'Desbloquea la Cámara de Tesoros',
    iconKey: 'key',
  },
  relic_guardian_amulet: {
    id: 'relic_guardian_amulet',
    name: 'Amuleto Protector de Van Helsing',
    category: 'relic',
    rarity: 'special',
    description: 'Talismán bendecido que reduce el daño sufrido mientras permanezca en tu equipo.',
    effectLabel: 'Pasivo: +25 Salud Máx y -15% daño recibido',
    maxHpBonus: 25,
    defenseBonus: 0.15,
    iconKey: 'amulet',
  },
  relic_arcane_ring: {
    id: 'relic_arcane_ring',
    name: 'Anillo Mágico del Eclipse',
    category: 'relic',
    rarity: 'legendary',
    description: 'Anillo engarzado en zafiro nocturno que acelera la regeneración de energía.',
    effectLabel: 'Pasivo: +5 ATQ y +6 regeneración Volta/s',
    attackBonus: 5,
    energyRegenBonus: 6,
    iconKey: 'ring',
  },
  relic_cursed_chalice: {
    id: 'relic_cursed_chalice',
    name: 'Reliquia Maldita de Sangre',
    category: 'relic',
    rarity: 'cursed',
    description: 'Artefacto oscuro que potencia el daño pero susurra en tu cordura.',
    effectLabel: 'Pasivo: +15 ATQ · Cordura drena ligeramente más rápido',
    attackBonus: 15,
    iconKey: 'cursed',
  },
  special_secret_map: {
    id: 'special_secret_map',
    name: 'Mapa Secreto de los Pasadizos',
    category: 'special',
    rarity: 'special',
    description:
      'Plano oculto que señala el librero móvil de la Biblioteca y la estatua del Jardín.',
    effectLabel: 'Revela pistas de las Habitaciones Secretas',
    iconKey: 'map',
  },
  doc_lab_notes: {
    id: 'doc_lab_notes',
    name: 'Notas Secretas de Víctor Frankenstein',
    category: 'document',
    rarity: 'special',
    description: 'Manuscrito técnico sobre reanimación eléctrica y bobinas armónicas.',
    effectLabel: 'Documento de misión · Laboratorio',
    iconKey: 'document',
  },
  doc_order_chronicle: {
    id: 'doc_order_chronicle',
    name: 'Crónica Sellada de The Nocturnal Order',
    category: 'document',
    rarity: 'legendary',
    description: 'Registro antiguo que revela el pacto entre Vlad Drácula y Prometeo.',
    effectLabel: 'Documento legendario · Habitación Secreta',
    iconKey: 'document',
  },
  doc_ancient_letter: {
    id: 'doc_ancient_letter',
    name: 'Carta Lacrada de Mina Harker',
    category: 'document',
    rarity: 'common',
    description: 'Misiva oculta sobre estacas de plata y los espejos sin reflejo del Conde.',
    effectLabel: 'Consejo de combate contra Drácula',
    iconKey: 'document',
  },
};

export interface QuestDefinition {
  id: string;
  title: string;
  description: string;
  target: number;
  rewardXp: number;
  rewardGold: number;
}

export const RPG_QUESTS: readonly QuestDefinition[] = [
  {
    id: 'quest_3_keys',
    title: 'Las Tres Llaves Antiguas',
    description: 'Encuentra al menos 3 llaves antiguas en cajones, armarios o cofres.',
    target: 3,
    rewardXp: 140,
    rewardGold: 90,
  },
  {
    id: 'quest_secret_room',
    title: 'Tras los Muros Ocultos',
    description: 'Activa un mecanismo secreto (librero, cuadro, reloj o candelabro) y entra a una Habitación Secreta.',
    target: 1,
    rewardXp: 160,
    rewardGold: 110,
  },
  {
    id: 'quest_coffin_dracula',
    title: 'El Despertar del Ataúd',
    description: 'Presencia la salida de Drácula de su ataúd y golpéalo o derrótalo con una Estaca de Plata.',
    target: 1,
    rewardXp: 200,
    rewardGold: 150,
  },
  {
    id: 'quest_symbol_puzzle',
    title: 'El Enigma de la Orden',
    description: 'Resuelve el acertijo de símbolos antiguos del santuario o cámara.',
    target: 1,
    rewardXp: 150,
    rewardGold: 100,
  },
  {
    id: 'quest_lab_docs',
    title: 'Archivos de Ingolstadt',
    description: 'Recupera las Notas Secretas de Víctor Frankenstein en el Laboratorio.',
    target: 1,
    rewardXp: 120,
    rewardGold: 80,
  },
  {
    id: 'quest_defeat_guardian',
    title: 'Cazador de Guardianes',
    description: 'Derrota a un Guardián de zona o jefe en combate.',
    target: 1,
    rewardXp: 170,
    rewardGold: 120,
  },
  {
    id: 'quest_legendary_chest',
    title: 'La Cámara Legendaria',
    description: 'Desbloquea la Cámara de Tesoros o abre un Cofre Legendario.',
    target: 1,
    rewardXp: 220,
    rewardGold: 180,
  },
  {
    id: 'quest_van_helsing',
    title: 'El Pacto de Van Helsing',
    description: 'Lee la carta de Abraham Van Helsing en el Castillo de Drácula.',
    target: 1,
    rewardXp: 110,
    rewardGold: 75,
  },
  {
    id: 'quest_igor_secret',
    title: 'El Secreto de Igor',
    description: 'Inspecciona la libreta de Igor en el Laboratorio de Frankenstein.',
    target: 1,
    rewardXp: 130,
    rewardGold: 85,
  },
  {
    id: 'quest_demeter_log',
    title: 'La Bitácora del Demeter',
    description: 'Halla el diario del barco fantasma Demeter en las Catacumbas.',
    target: 1,
    rewardXp: 160,
    rewardGold: 110,
  },
  {
    id: 'quest_werewolf_boss',
    title: 'La Bestia de la Luna Llena',
    description: 'Derrota al Hombre Lobo en el Jardín de las Criaturas.',
    target: 1,
    rewardXp: 200,
    rewardGold: 140,
  },
];

export interface RpgSaveData {
  version: number;
  persona: HeroPersona;
  currentZoneId: string;
  chapterIndex: number;
  gold: number;
  xp: number;
  level: number;
  skillPoints: number;
  skills: SkillLevels;
  equippedWeaponId: string;
  equippedRelicIds: string[];
  inventory: InventoryEntry[];
  unlockedZones: string[];
  openedContainers: string[];
  activatedMechanisms: string[];
  inspectedProps: string[];
  completedQuests: string[];
  defeatedZoneBosses: string[];
  draculaEmerged: boolean;
  stakeUsedOnVampire: boolean;
  puzzlesSolvedCount: number;
  collectedClues: string[];
  collectedRelics: string[];
  activatedAltars: string[];
  solvedPuzzles: string[];
  trophyUnlocked?: boolean;
  savedAt: string;
}

export const SAVE_STORAGE_KEY = 'the_nocturnal_order_save_v1';

export function createInitialRpgSave(persona: HeroPersona = 'crown_dracula'): RpgSaveData {
  return {
    version: 1,
    persona,
    currentZoneId: 'castle_dracula',
    chapterIndex: 0,
    gold: 40,
    xp: 0,
    level: 1,
    skillPoints: 1,
    skills: {
      vitality: 0,
      strength: 0,
      stealth: 0,
      volta: 0,
    },
    equippedWeaponId: 'weapon_silver_blade',
    equippedRelicIds: [],
    inventory: [
      { itemId: 'weapon_silver_blade', quantity: 1 },
      { itemId: 'weapon_silver_stake', quantity: 2 },
      { itemId: 'potion_health', quantity: 2 },
    ],
    unlockedZones: [
      'castle_dracula',
      'forbidden_library',
      'frankenstein_lab',
      'catacombs',
      'creature_garden',
      'treasure_chamber',
      'secret_rooms',
    ],
    openedContainers: [],
    activatedMechanisms: [],
    inspectedProps: [],
    completedQuests: [],
    defeatedZoneBosses: [],
    draculaEmerged: false,
    stakeUsedOnVampire: false,
    puzzlesSolvedCount: 0,
    collectedClues: [],
    collectedRelics: [],
    activatedAltars: [],
    solvedPuzzles: [],
    trophyUnlocked: false,
    savedAt: new Date().toISOString(),
  };
}

export function xpNeededForLevel(level: number): number {
  return 100 + Math.max(0, level - 1) * 75;
}

export function grantXpAndGold(
  save: RpgSaveData,
  baseXp: number,
  goldDelta: number,
): { next: RpgSaveData; leveledUp: boolean; newLevel: number } {
  const bonus = PERSONA_RPG_BONUSES[save.persona];
  const gainedXp = Math.round(baseXp * bonus.xpMultiplier);
  let xp = save.xp + gainedXp;
  let level = save.level;
  let skillPoints = save.skillPoints;
  let leveledUp = false;

  while (xp >= xpNeededForLevel(level)) {
    xp -= xpNeededForLevel(level);
    level += 1;
    skillPoints += 1;
    leveledUp = true;
  }

  return {
    next: {
      ...save,
      xp,
      level,
      skillPoints,
      gold: Math.max(0, save.gold + goldDelta),
      savedAt: new Date().toISOString(),
    },
    leveledUp,
    newLevel: level,
  };
}

export function addInventoryItem(
  inventory: InventoryEntry[],
  itemId: string,
  amount = 1,
): InventoryEntry[] {
  if (!ITEM_CATALOG[itemId] || amount <= 0) return inventory;
  const idx = inventory.findIndex((e) => e.itemId === itemId);
  if (idx >= 0) {
    return inventory.map((e, i) =>
      i === idx ? { ...e, quantity: e.quantity + amount } : e,
    );
  }
  return [...inventory, { itemId, quantity: amount }];
}

export function removeInventoryItem(
  inventory: InventoryEntry[],
  itemId: string,
  amount = 1,
): InventoryEntry[] {
  return inventory
    .map((e) => (e.itemId === itemId ? { ...e, quantity: e.quantity - amount } : e))
    .filter((e) => e.quantity > 0);
}

export function hasInventoryItem(inventory: InventoryEntry[], itemId: string): boolean {
  return inventory.some((e) => e.itemId === itemId && e.quantity > 0);
}

export function getItemQuantity(inventory: InventoryEntry[], itemId: string): number {
  return inventory.find((e) => e.itemId === itemId)?.quantity ?? 0;
}

export function upgradeSkill(
  save: RpgSaveData,
  skillId: SkillUpgradeId,
): { ok: boolean; next: RpgSaveData } {
  if (save.skillPoints <= 0) return { ok: false, next: save };
  const currentRank = save.skills[skillId];
  if (currentRank >= 5) return { ok: false, next: save };
  return {
    ok: true,
    next: {
      ...save,
      skillPoints: save.skillPoints - 1,
      skills: {
        ...save.skills,
        [skillId]: currentRank + 1,
      },
      savedAt: new Date().toISOString(),
    },
  };
}

export function computeEffectivePlayerStats(save: RpgSaveData): {
  maxHp: number;
  maxEnergy: number;
  attackBonus: number;
  damageMultiplier: number;
  vampireMultiplier: number;
  defenseReduction: number;
  speedMultiplier: number;
  stealthFactor: number;
  energyRegenBonus: number;
  lifestealOnHit: number;
  hasCursedRelic: boolean;
} {
  const personaBonus = PERSONA_RPG_BONUSES[save.persona];
  const weapon = ITEM_CATALOG[save.equippedWeaponId] || ITEM_CATALOG.weapon_silver_blade;

  let relicMaxHp = 0;
  let relicDefense = 0;
  let relicAttack = 0;
  let relicEnergyRegen = 0;
  let hasCursedRelic = false;

  for (const rid of save.equippedRelicIds) {
    const r = ITEM_CATALOG[rid];
    if (!r) continue;
    relicMaxHp += r.maxHpBonus || 0;
    relicDefense += r.defenseBonus || 0;
    relicAttack += r.attackBonus || 0;
    relicEnergyRegen += r.energyRegenBonus || 0;
    if (r.rarity === 'cursed') hasCursedRelic = true;
  }

  const maxHp = 100 + personaBonus.maxHpBonus + save.skills.vitality * 20 + relicMaxHp;
  const maxEnergy = 100 + personaBonus.maxEnergyBonus + save.skills.volta * 15;
  const skillDamageMult = 1 + save.skills.strength * 0.15;

  return {
    maxHp,
    maxEnergy,
    attackBonus: (weapon.attackBonus || 0) + relicAttack,
    damageMultiplier: Number((personaBonus.damageMultiplier * skillDamageMult).toFixed(2)),
    vampireMultiplier: weapon.vampireMultiplier || 1.0,
    defenseReduction: Math.min(0.6, personaBonus.defenseReduction + relicDefense),
    speedMultiplier: personaBonus.speedMultiplier,
    stealthFactor: Number(
      (personaBonus.stealthFactor * Math.max(0.5, 1 - save.skills.stealth * 0.12)).toFixed(2),
    ),
    energyRegenBonus: relicEnergyRegen + save.skills.volta * 2.5,
    lifestealOnHit: personaBonus.lifestealOnHit,
    hasCursedRelic,
  };
}

export function computeQuestProgress(save: RpgSaveData): Array<{
  quest: QuestDefinition;
  current: number;
  completed: boolean;
}> {
  const keyCount = save.inventory
    .filter((e) => ITEM_CATALOG[e.itemId]?.category === 'key')
    .reduce((acc, e) => acc + e.quantity, 0);

  return RPG_QUESTS.map((quest) => {
    let current = 0;
    if (quest.id === 'quest_3_keys') {
      current = Math.min(quest.target, keyCount);
    } else if (quest.id === 'quest_secret_room') {
      current = save.unlockedZones.includes('secret_rooms') ? 1 : 0;
    } else if (quest.id === 'quest_coffin_dracula') {
      current = save.draculaEmerged && save.stakeUsedOnVampire ? 1 : 0;
    } else if (quest.id === 'quest_symbol_puzzle') {
      current = save.puzzlesSolvedCount >= 1 || save.solvedPuzzles.length >= 1 ? 1 : 0;
    } else if (quest.id === 'quest_lab_docs') {
      current = hasInventoryItem(save.inventory, 'doc_lab_notes') ? 1 : 0;
    } else if (quest.id === 'quest_defeat_guardian') {
      current = save.defeatedZoneBosses.length >= 1 ? 1 : 0;
    } else if (quest.id === 'quest_legendary_chest') {
      const openedLeg = save.openedContainers.some((id) => id.includes('legendary'));
      current = openedLeg || save.unlockedZones.includes('treasure_chamber') ? 1 : 0;
    } else if (quest.id === 'quest_van_helsing') {
      current = save.inspectedProps.includes('castle_van_helsing_note') ? 1 : 0;
    } else if (quest.id === 'quest_igor_secret') {
      current = save.inspectedProps.includes('lab_igor_ledger') ? 1 : 0;
    } else if (quest.id === 'quest_demeter_log') {
      current = save.inspectedProps.includes('cat_demeter_log') ? 1 : 0;
    } else if (quest.id === 'quest_werewolf_boss') {
      current = save.defeatedZoneBosses.includes('creature_garden') ? 1 : 0;
    }
    const completed =
      save.completedQuests.includes(quest.id) || current >= quest.target;
    return { quest, current: completed ? quest.target : current, completed };
  });
}

export function loadRpgSaveFromStorage(): RpgSaveData | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<RpgSaveData>;
    if (!parsed || parsed.version !== 1 || !parsed.persona) return null;
    const base = createInitialRpgSave(parsed.persona);
    return {
      ...base,
      ...parsed,
      skills: { ...base.skills, ...(parsed.skills || {}) },
      inventory: Array.isArray(parsed.inventory) ? parsed.inventory : base.inventory,
      unlockedZones: Array.isArray(parsed.unlockedZones)
        ? Array.from(new Set([...base.unlockedZones, ...parsed.unlockedZones]))
        : base.unlockedZones,
      openedContainers: Array.isArray(parsed.openedContainers) ? parsed.openedContainers : [],
      activatedMechanisms: Array.isArray(parsed.activatedMechanisms)
        ? parsed.activatedMechanisms
        : [],
      inspectedProps: Array.isArray(parsed.inspectedProps) ? parsed.inspectedProps : [],
      completedQuests: Array.isArray(parsed.completedQuests) ? parsed.completedQuests : [],
      defeatedZoneBosses: Array.isArray(parsed.defeatedZoneBosses)
        ? parsed.defeatedZoneBosses
        : [],
      equippedRelicIds: Array.isArray(parsed.equippedRelicIds) ? parsed.equippedRelicIds : [],
      collectedClues: Array.isArray(parsed.collectedClues) ? parsed.collectedClues : [],
      collectedRelics: Array.isArray(parsed.collectedRelics) ? parsed.collectedRelics : [],
      activatedAltars: Array.isArray(parsed.activatedAltars) ? parsed.activatedAltars : [],
      solvedPuzzles: Array.isArray(parsed.solvedPuzzles) ? parsed.solvedPuzzles : [],
    };
  } catch {
    return null;
  }
}

export function writeRpgSaveToStorage(save: RpgSaveData): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(save));
  } catch {
    // ignore storage quota errors
  }
}

export function clearRpgSaveFromStorage(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(SAVE_STORAGE_KEY);
  } catch {
    // ignore
  }
}
