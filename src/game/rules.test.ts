import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_PLAYER_LIVES,
  computeComboMultiplier,
  computeMeleeSlash,
  computeStealthDetectionRadius,
  consumePlayerLife,
  hasRequiredRelic,
  isChapterPortalUnlocked,
  normalizeRoomCode,
  triggerCrossbowBolt,
  triggerDodgeRoll,
  triggerRepelPulse,
  updateResources,
  validatePuzzleAnswer,
} from './rules';
import {
  BAND_DEDICATION,
  GAME_TITLE,
  HERO_PERSONAS,
  MOTIVATIONAL_MESSAGES_2027,
  NOCTURNAL_ORDER_WORKS,
  getCycledTrackIndex,
  getInspirationByEvent,
  getInspirationMessage,
  getNextInspirationIndex,
  getYearWishMessage,
  sanitizeTributeNote,
} from './inspirations';
import { BUILTIN_TRACKS, DEFAULT_NOCTURNAL_TRACK_ID } from '../audio/gothicAudio';
import {
  MIRROR_SCENE_OPTIONS,
  computeAudioTelemetryBands,
  suggestMirrorThemeForTrack,
} from '../audio/mirrorVisualizer';

test('lantern drains oil when active and restores sanity and vitality in safe light', () => {
  const initial = {
    vitality: 80,
    lanternOil: 50,
    sanity: 60,
    galvanicCharge: 40,
  };
  const next = updateResources(initial, {
    dt: 0.05,
    lanternOn: true,
    crouching: false,
    nearEnemyDist: 20,
    inSafeLight: true,
    role: 'erudite',
    mode: 'solo',
  });
  assert.ok(next.lanternOil < initial.lanternOil);
  assert.ok(next.sanity > initial.sanity);
  assert.ok(next.vitality > initial.vitality);
  assert.ok(next.galvanicCharge > initial.galvanicCharge);
});

test('crouching with lantern off shrinks stealth detection radius significantly', () => {
  const exposed = computeStealthDetectionRadius(true, false, true, 90);
  const hidden = computeStealthDetectionRadius(false, true, false, 90);
  assert.ok(hidden < exposed * 0.45);
});

test('van helsing 3-hit melee slash scales with combo and boosts finisher damage', () => {
  assert.equal(computeComboMultiplier(0), 1.0);
  assert.equal(computeComboMultiplier(5), 1.6);

  const hit1 = computeMeleeSlash(0, 0, 'erudite');
  const finisher = computeMeleeSlash(2, 4, 'erudite');
  assert.equal(hit1.isFinisher, false);
  assert.equal(finisher.isFinisher, true);
  assert.ok(finisher.damage > hit1.damage * 1.5);
  assert.ok(finisher.range > hit1.range);
  assert.equal(finisher.nextStep, 0);
});

test('crossbow silver bolt consumes galvanic charge and scales with combo', () => {
  const empty = { vitality: 100, lanternOil: 100, sanity: 100, galvanicCharge: 4 };
  assert.equal(triggerCrossbowBolt(empty, 0, 'erudite').allowed, false);

  const ready = { vitality: 100, lanternOil: 100, sanity: 100, galvanicCharge: 50 };
  const shot = triggerCrossbowBolt(ready, 5, 'erudite');
  assert.equal(shot.allowed, true);
  assert.equal(shot.nextResources.galvanicCharge, 42);
  assert.ok(shot.damage > 30);
  assert.ok(shot.speed >= 20);
});

test('dodge roll enforces cooldown and grants iframes', () => {
  const res = { vitality: 100, lanternOil: 100, sanity: 100, galvanicCharge: 100 };
  assert.equal(triggerDodgeRoll(0.4, res).allowed, false);

  const ok = triggerDodgeRoll(0, res);
  assert.equal(ok.allowed, true);
  assert.ok(ok.iframeDuration >= ok.duration);
});

test('galvanic repel pulse consumes charge and enforces cost', () => {
  const lowCharge = { vitality: 90, lanternOil: 80, sanity: 80, galvanicCharge: 15 };
  const denied = triggerRepelPulse(lowCharge, 'promethean');
  assert.equal(denied.allowed, false);

  const readyCharge = { vitality: 90, lanternOil: 80, sanity: 80, galvanicCharge: 70 };
  const used = triggerRepelPulse(readyCharge, 'promethean');
  assert.equal(used.allowed, true);
  assert.equal(used.nextResources.galvanicCharge, 46);
  assert.ok(used.pulsePower >= 50);
});

test('relic lock checks possession of required artifact', () => {
  assert.equal(hasRequiredRelic([], undefined), true);
  assert.equal(hasRequiredRelic(['dragon_ring'], 'silver_cross'), false);
  assert.equal(hasRequiredRelic(['dragon_ring', 'silver_cross'], 'silver_cross'), true);
});

test('chapter puzzle validation handles both exact sequence and coil set', () => {
  assert.equal(validatePuzzleAnswer(0, [2, 0, 1], [2, 0, 1]), true);
  assert.equal(validatePuzzleAnswer(0, [0, 2, 1], [2, 0, 1]), false);
  assert.equal(validatePuzzleAnswer(1, [3, 1, 2], [1, 2, 3]), true);
});

test('chapter portal unlocks only when altars, puzzle, and boss are completed', () => {
  assert.equal(
    isChapterPortalUnlocked({ altarsActivated: 2, requiredAltars: 2, puzzleSolved: false, bossDefeated: true }),
    false,
  );
  assert.equal(
    isChapterPortalUnlocked({ altarsActivated: 2, requiredAltars: 2, puzzleSolved: true, bossDefeated: false }),
    false,
  );
  assert.equal(
    isChapterPortalUnlocked({ altarsActivated: 2, requiredAltars: 2, puzzleSolved: true, bossDefeated: true }),
    true,
  );
});

test('room code normalization strips invalid chars and uppercases', () => {
  assert.equal(normalizeRoomCode(' d r-a9x '), 'DRA9');
});

test('motivational 2027 wishes cycle cleanly and honor The Nocturnal Order and Dracula title', () => {
  assert.equal(GAME_TITLE, 'Drácula: Soberano de la Noche');
  assert.equal(BAND_DEDICATION.bandName, 'The Nocturnal Order');
  assert.equal(BAND_DEDICATION.roleLabel, 'Banda Original de la Música');
  assert.ok(BAND_DEDICATION.wishBanner.includes('2027'));
  assert.ok(MOTIVATIONAL_MESSAGES_2027.every((m) => m.includes('2027')));

  const len = MOTIVATIONAL_MESSAGES_2027.length;
  assert.equal(getNextInspirationIndex(len - 1), 0);
  assert.equal(getInspirationMessage(-1), MOTIVATIONAL_MESSAGES_2027[len - 1]);
  assert.ok(getInspirationByEvent('relic', 2).includes('2027'));
  assert.ok(getInspirationByEvent('diary', 1).includes('2027'));
  assert.ok(getYearWishMessage('campaign_complete', 3).includes('2027'));
  assert.ok(getYearWishMessage('defeat', 0).includes('2027'));
});

test('all 4 hero personas and 4 The Nocturnal Order MP4 works are properly defined and exclusive', () => {
  assert.equal(HERO_PERSONAS.length, 4);
  const ids = new Set(HERO_PERSONAS.map((p) => p.id));
  assert.equal(ids.size, 4);
  assert.ok(ids.has('crown_dracula'));
  assert.ok(ids.has('anatomy_creature'));
  assert.ok(ids.has('nocturnal_winged'));
  assert.ok(ids.has('arcane_wanderer'));

  assert.equal(NOCTURNAL_ORDER_WORKS.length, 4);
  assert.ok(NOCTURNAL_ORDER_WORKS.every((w) => w.mediaUrl.startsWith('/assets/aistudio/') && w.mediaUrl.endsWith('.mp4')));
  assert.equal(NOCTURNAL_ORDER_WORKS[0].id, 'nocturnal_the_ascent');
  assert.equal(NOCTURNAL_ORDER_WORKS[0].mediaUrl, '/assets/aistudio/The_Nocturnal_Order_The_Ascent_a94e02ee.mp4');
  assert.equal(NOCTURNAL_ORDER_WORKS[1].id, 'nocturnal_anatomy_of_sorrow');
  assert.equal(NOCTURNAL_ORDER_WORKS[2].id, 'nocturnal_sovereign_night');
  assert.equal(NOCTURNAL_ORDER_WORKS[3].id, 'nocturnal_brides_of_dracula');

  assert.equal(BUILTIN_TRACKS.length, 4);
  assert.equal(DEFAULT_NOCTURNAL_TRACK_ID, 'nocturnal_the_ascent');
  assert.ok(BUILTIN_TRACKS.every((t) => t.source === 'media' && t.isVideo === true));

  assert.equal(getCycledTrackIndex(3, 4, 1), 0);
  assert.equal(getCycledTrackIndex(0, 4, -1), 3);
  assert.equal(getCycledTrackIndex(0, 0, 1), 0);

  assert.equal(sanitizeTributeNote('   Gracias   The   Nocturnal Order 2027  '), 'Gracias The Nocturnal Order 2027');
  assert.equal(sanitizeTributeNote('x'.repeat(200)).length, 140);
});

import {
  ITEM_CATALOG,
  PERSONA_RPG_BONUSES,
  RPG_QUESTS,
  addInventoryItem,
  computeEffectivePlayerStats,
  computeQuestProgress,
  createInitialRpgSave,
  getItemQuantity,
  grantXpAndGold,
  removeInventoryItem,
  upgradeSkill,
} from './rpgSystem';
import { WORLD_ZONES, ZONE_ORDER, rollContainerOutcome } from './worldZones';
import { CHAPTERS } from './chapters';

test('RPG system initializes persona perks, levels up, upgrades skills, and scales Silver Stake vs vampires', () => {
  const save = createInitialRpgSave('crown_dracula');
  assert.equal(save.level, 1);
  assert.equal(save.equippedWeaponId, 'weapon_silver_blade');
  assert.ok(getItemQuantity(save.inventory, 'weapon_silver_stake') >= 2);
  assert.equal(ITEM_CATALOG.weapon_silver_stake.vampireMultiplier, 2.4);
  assert.equal(Object.keys(PERSONA_RPG_BONUSES).length, 4);

  const leveled = grantXpAndGold(save, 150, 80);
  assert.equal(leveled.leveledUp, true);
  assert.ok(leveled.next.level >= 2);
  assert.ok(leveled.next.skillPoints >= 2);
  assert.equal(leveled.next.gold, save.gold + 80);

  const upgraded = upgradeSkill(leveled.next, 'vitality');
  assert.equal(upgraded.ok, true);
  assert.equal(upgraded.next.skills.vitality, 1);

  const withStake = { ...upgraded.next, equippedWeaponId: 'weapon_silver_stake' };
  const stats = computeEffectivePlayerStats(withStake);
  assert.equal(stats.vampireMultiplier, 2.4);
  assert.ok(stats.maxHp > 120);

  let inv = addInventoryItem(save.inventory, 'key_catacombs_iron', 1);
  assert.equal(getItemQuantity(inv, 'key_catacombs_iron'), 1);
  inv = removeInventoryItem(inv, 'key_catacombs_iron', 1);
  assert.equal(getItemQuantity(inv, 'key_catacombs_iron'), 0);
});

test('Quest progress tracks keys, Dracula coffin + Silver Stake, lab notes, and all 7 Gothic zones', () => {
  assert.equal(ZONE_ORDER.length, 7);
  for (const zid of ZONE_ORDER) {
    assert.ok(WORLD_ZONES[zid]);
    assert.ok(WORLD_ZONES[zid].doors.length >= 1);
    assert.ok(WORLD_ZONES[zid].containers.length >= 1);
  }

  let save = createInitialRpgSave('anatomy_creature');
  save.inventory = addInventoryItem(save.inventory, 'key_lab_voltaic', 1);
  save.inventory = addInventoryItem(save.inventory, 'key_library_ancient', 1);
  save.inventory = addInventoryItem(save.inventory, 'key_catacombs_iron', 1);
  save.inventory = addInventoryItem(save.inventory, 'doc_lab_notes', 1);
  save.unlockedZones = [...save.unlockedZones, 'secret_rooms', 'treasure_chamber'];
  save.draculaEmerged = true;
  save.stakeUsedOnVampire = true;
  save.puzzlesSolvedCount = 1;
  save.inspectedProps = ['castle_van_helsing_note', 'lab_igor_ledger', 'cat_demeter_log'];
  save.defeatedZoneBosses = ['catacombs', 'creature_garden'];

  const progress = computeQuestProgress(save);
  assert.equal(progress.length, RPG_QUESTS.length);
  assert.ok(progress.every((p) => p.completed), 'All 11 RPG quests should evaluate to completed');

  const ambush = rollContainerOutcome(WORLD_ZONES.castle_dracula.containers[0], 0.05);
  assert.ok(ambush.ambushCreature || ambush.itemIds.length > 0);
  const trap = rollContainerOutcome(WORLD_ZONES.castle_dracula.containers[1], 0.2);
  assert.ok(typeof trap.gold === 'number');
  const leg = rollContainerOutcome(
    WORLD_ZONES.treasure_chamber.containers.find((c) => c.kind === 'chest_legendary')!,
    0.5,
  );
  assert.ok(leg.xp >= 90);
  assert.ok(leg.itemIds.length >= 1);
});

test('Gothic Mirror visualizer matches scene themes and normalizes live vs idle audio bands', () => {
  assert.equal(MIRROR_SCENE_OPTIONS.length, 3);
  assert.equal(suggestMirrorThemeForTrack('nocturnal_anatomy_of_sorrow', 'Anatomy of Sorrow'), 'voltaic_lab');
  assert.equal(suggestMirrorThemeForTrack('nocturnal_brides_of_dracula', 'The Brides of Dracula'), 'crypt_specters');
  assert.equal(suggestMirrorThemeForTrack('nocturnal_the_ascent', 'The Ascent'), 'castle_storm');

  const idle = computeAudioTelemetryBands(null, false, 1.5, 12);
  assert.equal(idle.bars.length, 12);
  assert.ok(idle.energy < 0.2);

  const syntheticLive = computeAudioTelemetryBands(new Uint8Array(64), true, 1.5, 16);
  assert.equal(syntheticLive.bars.length, 16);
  assert.ok(syntheticLive.energy > 0.25);

  const realBins = new Uint8Array(64).fill(210);
  const loud = computeAudioTelemetryBands(realBins, true, 1.5, 16);
  assert.ok(loud.bass >= 0.9);
  assert.ok(loud.energy >= 0.9);
});

test('all chapters define concise shortHint strings and new gothic story props exist', () => {
  assert.equal(CHAPTERS.length, 4);
  for (const ch of CHAPTERS) {
    assert.ok(ch.puzzle.shortHint && ch.puzzle.shortHint.trim().length > 0);
    assert.ok(ch.puzzle.shortHint.length <= 40);
  }

  assert.ok(WORLD_ZONES.castle_dracula.props.some((p) => p.id === 'castle_van_helsing_note'));
  assert.ok(WORLD_ZONES.castle_dracula.creatures.some((c) => c.id === 'castle_bride_marishka' && c.isVampire));
  assert.ok(WORLD_ZONES.frankenstein_lab.props.some((p) => p.id === 'lab_igor_ledger'));
  assert.ok(WORLD_ZONES.catacombs.props.some((p) => p.id === 'cat_demeter_log'));
  assert.ok(WORLD_ZONES.catacombs.creatures.some((c) => c.id === 'cat_bride_verona' && c.isVampire));
  assert.ok(
    WORLD_ZONES.creature_garden.creatures.some((c) => c.id === 'garden_hound_1' && c.isBoss),
  );
});

import {
  CHALLENGE_META,
  CHALLENGE_ORDER,
  DEMETER_BAT_COUNT,
  DEMETER_RELIC_COUNT,
  checkTriquiWinner,
  coffinHitReward,
  createSeededRng,
  generateDemeterCargo,
  generateTarotDeck,
  pickChallengeForChapter,
  pickChallengeForProp,
  pickIgorTriquiMove,
  pickNextCoffinSpawn,
  recalculateCrateHints,
} from './challenges';

test('new skill challenges support coffin hunt, classic Triqui, Demeter radar, and tarot deck', () => {
  assert.equal(CHALLENGE_ORDER.length, 4);
  for (const k of CHALLENGE_ORDER) {
    assert.ok(CHALLENGE_META[k].rewardXp > 0);
    assert.ok(CHALLENGE_META[k].coopTip.length > 10);
  }

  // Coffin hunt deterministic spawn & rewards (avoids occupied slots)
  const rngA = createSeededRng(0.42);
  const rngB = createSeededRng(0.42);
  assert.deepEqual(pickNextCoffinSpawn([0, 1], 1000, rngA), pickNextCoffinSpawn([0, 1], 1000, rngB));
  const picked = pickNextCoffinSpawn([0, 1, 2, 3, 4, 5, 6, 7], 1000, createSeededRng(0.5));
  assert.equal(picked?.slot, 8);
  assert.equal(pickNextCoffinSpawn([0, 1, 2, 3, 4, 5, 6, 7, 8], 1000), null);
  assert.equal(coffinHitReward('golden').hits, 2);
  assert.equal(coffinHitReward('clock').bonusSec, 4);
  assert.equal(coffinHitReward('vampire').hits, 1);

  // Classic Triqui (3-in-a-row) winner detection & friendly Igor move picker
  const rowWin = checkTriquiWinner(['X', 'X', 'X', null, 'O', null, 'O', null, null]);
  assert.equal(rowWin.winner, 'X');
  assert.deepEqual(rowWin.line, [0, 1, 2]);
  const diagWin = checkTriquiWinner(['O', 'X', null, 'X', 'O', null, null, null, 'O']);
  assert.equal(diagWin.winner, 'O');
  assert.deepEqual(diagWin.line, [0, 4, 8]);
  const drawBoard = ['X', 'O', 'X', 'X', 'O', 'O', 'O', 'X', 'X'] as const;
  assert.equal(checkTriquiWinner(drawBoard).winner, 'draw');
  assert.equal(checkTriquiWinner(['X', null, null, null, null, null, null, null, null]).winner, null);
  const igorSample = ['X', null, 'O', null, 'X', null, null, null, null] as const;
  const igorA = pickIgorTriquiMove(igorSample, createSeededRng(0.42));
  const igorB = pickIgorTriquiMove(igorSample, createSeededRng(0.42));
  assert.equal(igorA, igorB);
  assert.equal(igorSample[igorA], null);

  // 4-lives system consumes 1 life at a time until game over
  assert.equal(MAX_PLAYER_LIVES, 4);
  const hit1 = consumePlayerLife(4, 120);
  assert.deepEqual(hit1, { livesLeft: 3, restoredHp: 120, gameOver: false });
  const hitLast = consumePlayerLife(1, 120);
  assert.deepEqual(hitLast, { livesLeft: 0, restoredHp: 0, gameOver: true });

  // Demeter cargo deck counts & radar hint updates
  const cargoA = generateDemeterCargo(0.55);
  const cargoB = generateDemeterCargo(0.55);
  assert.deepEqual(cargoA, cargoB);
  assert.equal(cargoA.filter((c) => c.content === 'relic').length, DEMETER_RELIC_COUNT);
  assert.equal(cargoA.filter((c) => c.content === 'bat').length, DEMETER_BAT_COUNT);
  assert.ok(cargoA.filter((c) => c.content === 'empty').every((c) => c.nearestRelicDist >= 1));
  const afterAllRelics = recalculateCrateHints(
    cargoA.map((c) => (c.content === 'relic' ? { ...c, revealed: true } : c)),
  );
  assert.ok(afterAllRelics.filter((c) => c.content === 'empty').every((c) => c.nearestRelicDist === 0));

  // Brides tarot deck: 12 cards (6 pairs), deterministic per seed
  const deckA = generateTarotDeck(0.88);
  const deckB = generateTarotDeck(0.88);
  assert.deepEqual(deckA, deckB);
  assert.equal(deckA.length, 12);
  const counts = new Map<string, number>();
  for (const card of deckA) counts.set(card.symbol, (counts.get(card.symbol) || 0) + 1);
  assert.equal(counts.size, 6);
  for (const count of counts.values()) assert.equal(count, 2);

  // Starter castle has a visible patrolling Werewolf and all 7 distinct scenarios start unlocked
  const starterSave = createInitialRpgSave('crown_dracula');
  assert.equal(starterSave.unlockedZones.length, 7);
  assert.ok(WORLD_ZONES.castle_dracula.creatures.some((c) => c.id === 'castle_werewolf_patrol' && c.kind === 'hound'));

  assert.equal(pickChallengeForProp('castle_van_helsing_note'), 'lockpick');
  assert.equal(pickChallengeForProp('lab_igor_ledger'), 'coils');
  assert.equal(pickChallengeForProp('cat_demeter_log'), 'demeter');
  assert.equal(pickChallengeForProp('castle_mirror'), 'brides');
  assert.equal(pickChallengeForChapter(0), 'lockpick');
  assert.equal(pickChallengeForChapter(1), 'coils');
  assert.equal(pickChallengeForChapter(2), 'demeter');
  assert.equal(pickChallengeForChapter(3), 'brides');
});

import {
  JIGSAW_TILE_COUNT,
  countJigsawCorrect,
  createShuffledJigsaw,
  isJigsawSolved,
  swapJigsawTiles,
} from './jigsaw';

test('visual 3x3 jigsaw puzzle shuffles deterministically, swaps tiles, and detects completion', () => {
  const solvedBoard = Array.from({ length: JIGSAW_TILE_COUNT }, (_, i) => i);
  assert.equal(isJigsawSolved(solvedBoard), true);
  assert.equal(countJigsawCorrect(solvedBoard), JIGSAW_TILE_COUNT);

  const a = createShuffledJigsaw(17);
  const b = createShuffledJigsaw(17);
  assert.deepEqual(a, b);
  assert.equal(a.length, JIGSAW_TILE_COUNT);
  assert.equal(isJigsawSolved(a), false);
  assert.deepEqual([...a].sort((x, y) => x - y), solvedBoard);

  // Swapping two distinct tiles moves both and is reversible
  const swapped = swapJigsawTiles(a, 0, 1);
  assert.equal(swapped[0], a[1]);
  assert.equal(swapped[1], a[0]);
  assert.deepEqual(swapJigsawTiles(swapped, 0, 1), a);

  // Out-of-bounds or same-index swap returns equivalent copy
  assert.deepEqual(swapJigsawTiles(a, 2, 2), a);
  assert.deepEqual(swapJigsawTiles(a, -1, 2), a);

  // Solving via pairwise swaps from a near-solved board works cleanly
  const oneMoveAway = swapJigsawTiles(solvedBoard, 3, 7);
  assert.equal(isJigsawSolved(oneMoveAway), false);
  assert.equal(countJigsawCorrect(oneMoveAway), JIGSAW_TILE_COUNT - 2);
  const completed = swapJigsawTiles(oneMoveAway, 3, 7);
  assert.equal(isJigsawSolved(completed), true);
});

