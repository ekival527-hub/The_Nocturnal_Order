import { useCallback, useEffect, useRef, useState } from 'react';
import { CHAPTERS, ChapterPuzzle, ChapterRelic, EpistolaryClue } from './game/chapters';
import { GameMode, MAX_PLAYER_LIVES, PlayerRole } from './game/rules';
import {
  HeroPersona,
  getInspirationByEvent,
  getInspirationMessage,
  getNextInspirationIndex,
} from './game/inspirations';
import {
  ITEM_CATALOG,
  RpgSaveData,
  SkillUpgradeId,
  addInventoryItem,
  computeQuestProgress,
  createInitialRpgSave,
  getItemQuantity,
  grantXpAndGold,
  hasInventoryItem,
  loadRpgSaveFromStorage,
  removeInventoryItem,
  upgradeSkill,
  writeRpgSaveToStorage,
} from './game/rpgSystem';
import {
  CreatureBehavior,
  CreatureKind,
  WORLD_ZONES,
  ZoneContainer,
  ZoneDoorLink,
  ZoneId,
  ZoneProp,
  rollContainerOutcome,
} from './game/worldZones';
import { gothicAudio, MusicTrackInfo } from './audio/gothicAudio';
import {
  NetActiveChallenge,
  NetEnemySync,
  NetRoomState,
  RemotePlayerState,
  multiplayerClient,
} from './net/multiplayerClient';
import { GameViewport, HudSnapshot, VirtualControlState } from './components/GameViewport';
import { TitleScreen } from './components/TitleScreen';
import { DiscoveryBannerData, HudOverlay } from './components/HudOverlay';
import { MusicDrawer } from './components/MusicDrawer';
import { OnlineLobbyModal } from './components/OnlineLobbyModal';
import { DiaryModal } from './components/DiaryModal';
import { PuzzleModal } from './components/PuzzleModal';
import { GddModal } from './components/GddModal';
import { StatusModal } from './components/StatusModal';
import { InventoryModal } from './components/InventoryModal';
import { QuestModal } from './components/QuestModal';
import { ChallengeModal } from './components/ChallengeModal';
import {
  CHALLENGE_META,
  ChallengeKind,
  pickChallengeForChapter,
  pickChallengeForProp,
} from './game/challenges';
import { IllustrationInfo } from './game/artwork';

type AppGameState = 'title' | 'playing' | 'paused' | 'gameover';
type StatusOutcome = 'paused' | 'victory' | 'campaign_complete' | 'defeat';

const CHEST_PUZZLE: ChapterPuzzle = {
  id: 'chest_cryptogram',
  title: 'Cofre del Relicario Sellado',
  prompt: 'Coloca los 3 sellos del pacto en orden:',
  shortHint: 'Sangre → Estaca → Ceniza',
  options: ['Sangre Antigua', 'Estaca de Plata', 'Ceniza Consagrada', 'Oro Profano'],
  expectedIndices: [0, 1, 2],
  x: 0,
  z: 0,
};

const INITIAL_HUD: HudSnapshot = {
  resources: { vitality: 115, lanternOil: 100, sanity: 100, galvanicCharge: 110 },
  maxVitality: 115,
  maxGalvanic: 110,
  lives: MAX_PLAYER_LIVES,
  maxLives: MAX_PLAYER_LIVES,
  lifeShieldLeft: 0,
  invisibilityLeft: 0,
  strengthLeft: 0,
  lanternOn: true,
  crouching: false,
  dodging: false,
  cameraPerspective: 'third',
  frontInspect: false,
  stealthExposed: false,
  inSafeLight: false,
  nearEnemyDist: 99,
  enemiesRemaining: 3,
  enemiesTotal: 3,
  comboCount: 0,
  bossInfo: null,
  prompt: null,
  partnerDist: null,
  playerPos: { x: 0, z: 14.5, yaw: 0 },
  enemyPositions: [],
  interactables: [],
};

function resolveQuestRewards(save: RpgSaveData): {
  next: RpgSaveData;
  newlyCompleted: string[];
  leveledUp: boolean;
} {
  let working = save;
  const newlyCompleted: string[] = [];
  let leveledUp = false;

  const progress = computeQuestProgress(working);
  for (const item of progress) {
    if (item.completed && !working.completedQuests.includes(item.quest.id)) {
      newlyCompleted.push(item.quest.title);
      working = {
        ...working,
        completedQuests: [...working.completedQuests, item.quest.id],
      };
      const granted = grantXpAndGold(working, item.quest.rewardXp, item.quest.rewardGold);
      working = granted.next;
      if (granted.leveledUp) leveledUp = true;
    }
  }

  return { next: working, newlyCompleted, leveledUp };
}

export default function App() {
  const [gameState, setGameState] = useState<AppGameState>('title');
  const [statusOutcome, setStatusOutcome] = useState<StatusOutcome>('paused');
  const [chapterIndex, setChapterIndex] = useState(0);
  const [currentZoneId, setCurrentZoneId] = useState<ZoneId>('castle_dracula');
  const [mode, setMode] = useState<GameMode>('solo');
  const [localRole, setLocalRole] = useState<PlayerRole>('erudite');
  const [heroPersona, setHeroPersona] = useState<HeroPersona>(() => {
    if (typeof window === 'undefined') return 'crown_dracula';
    const requested = new URLSearchParams(window.location.search).get('persona');
    if (
      requested === 'crown_dracula' ||
      requested === 'anatomy_creature' ||
      requested === 'nocturnal_winged' ||
      requested === 'arcane_wanderer'
    ) {
      return requested;
    }
    return 'crown_dracula';
  });

  const [savedSnapshot, setSavedSnapshot] = useState<RpgSaveData | null>(() =>
    loadRpgSaveFromStorage(),
  );
  const [rpgSave, setRpgSave] = useState<RpgSaveData>(() =>
    createInitialRpgSave('crown_dracula'),
  );

  const [collectedClues, setCollectedClues] = useState<string[]>([]);
  const [claimedBonusClues, setClaimedBonusClues] = useState<string[]>([]);
  const [collectedRelics, setCollectedRelics] = useState<string[]>([]);
  const [activatedAltars, setActivatedAltars] = useState<string[]>([]);
  const [solvedPuzzles, setSolvedPuzzles] = useState<string[]>([]);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [discoveryBanner, setDiscoveryBanner] = useState<DiscoveryBannerData | null>(null);
  const discoveryTimerRef = useRef<number | null>(null);

  const [inspirationIndex, setInspirationIndex] = useState(0);
  const [inspirationMessage, setInspirationMessage] = useState(() => getInspirationMessage(0));
  const [defeatCause, setDefeatCause] = useState('');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const chapterStartTimeRef = useRef<number>(Date.now());

  // Modals / Drawers
  const [musicOpen, setMusicOpen] = useState(false);
  const [gddOpen, setGddOpen] = useState(false);
  const [onlineOpen, setOnlineOpen] = useState(false);
  const [diaryOpen, setDiaryOpen] = useState(false);
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [questOpen, setQuestOpen] = useState(false);
  const [activeClue, setActiveClue] = useState<EpistolaryClue | null>(null);
  const [puzzleOpen, setPuzzleOpen] = useState(false);
  const [diaryPuzzleArt, setDiaryPuzzleArt] = useState<IllustrationInfo | null>(null);
  const [diaryPuzzleClue, setDiaryPuzzleClue] = useState<EpistolaryClue | null>(null);
  const [pendingPuzzleContainer, setPendingPuzzleContainer] =
    useState<ZoneContainer | null>(null);
  const [challengeOpen, setChallengeOpen] = useState(false);
  const [challengeKind, setChallengeKind] = useState<ChallengeKind>('lockpick');
  const [challengeContextTitle, setChallengeContextTitle] = useState<string | undefined>(undefined);
  const [challengeAllowSwitch, setChallengeAllowSwitch] = useState(false);
  const [pendingChallengeMode, setPendingChallengeMode] = useState<
    'none' | 'container' | 'chapter' | 'prop'
  >('none');
  const [pendingChallengeProp, setPendingChallengeProp] = useState<ZoneProp | null>(null);

  // Band tribute state (localStorage persisted)
  const [applauseCount, setApplauseCount] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem('nocturnal_order_applause') || '24');
      return Number.isFinite(saved) && saved > 0 ? saved : 24;
    } catch {
      return 24;
    }
  });
  const [tributeNotes, setTributeNotes] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('nocturnal_order_tributes');
      const parsed = raw ? JSON.parse(raw) : null;
      return Array.isArray(parsed)
        ? parsed
        : ['Gracias a The Nocturnal Order por esta banda sonora gótica inolvidable.'];
    } catch {
      return ['Gracias a The Nocturnal Order por esta banda sonora gótica inolvidable.'];
    }
  });

  // Audio state mirror
  const [audioTracks, setAudioTracks] = useState<MusicTrackInfo[]>(gothicAudio.getTracks());
  const [activeTrackId, setActiveTrackId] = useState(gothicAudio.getActiveTrackId());
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [awaitingAudioGesture, setAwaitingAudioGesture] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(0.68);

  // Multiplayer state
  const [room, setRoom] = useState<NetRoomState | null>(null);
  const [remotePlayers, setRemotePlayers] = useState<Record<string, RemotePlayerState>>({});
  const [remoteEnemies, setRemoteEnemies] = useState<NetEnemySync[]>([]);
  const [activeOnlineChallenge, setActiveOnlineChallenge] = useState<NetActiveChallenge | null>(
    null,
  );
  const [connectionStatus, setConnectionStatus] = useState<
    'disconnected' | 'connecting' | 'connected'
  >('disconnected');
  const [netError, setNetError] = useState<string | null>(null);

  // Action signals to Three.js loop
  const [resetSignal, setResetSignal] = useState(0);
  const [slashSignal, setSlashSignal] = useState(0);
  const [shootSignal, setShootSignal] = useState(0);
  const [dodgeSignal, setDodgeSignal] = useState(0);
  const [pulseSignal, setPulseSignal] = useState(0);
  const [interactSignal, setInteractSignal] = useState(0);
  const [toggleLanternSignal, setToggleLanternSignal] = useState(0);
  const [toggleCrouchSignal, setToggleCrouchSignal] = useState(0);
  const [toggleCameraSignal, setToggleCameraSignal] = useState(0);
  const [toggleInspectSignal, setToggleInspectSignal] = useState(0);
  const [diaryBoostSignal, setDiaryBoostSignal] = useState(0);
  const [potionEffectSignal, setPotionEffectSignal] = useState<{
    id: string;
    seq: number;
    heal?: number;
    energy?: number;
    invis?: number;
    strength?: number;
  } | null>(null);
  const [pendingAmbushSignal, setPendingAmbushSignal] = useState<{
    seq: number;
    name: string;
    kind: CreatureKind;
    isVampire?: boolean;
  } | null>(null);
  const [zoneSpawnPos, setZoneSpawnPos] = useState<{
    x: number;
    z: number;
    seq: number;
  } | null>(null);
  const virtualInputRef = useRef<VirtualControlState>({ moveX: 0, moveZ: 0, yawDelta: 0 });

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3600);
  }, []);

  useEffect(() => {
    gothicAudio.setOnTrackChange((track) => {
      setAudioTracks([...gothicAudio.getTracks()]);
      setActiveTrackId(track.id);
      setMusicPlaying(gothicAudio.getState().isPlaying);
      showToast(`Siguiente pista: ${track.title}`);
    });
    gothicAudio.setOnStateChange((playing, awaitingGesture, err) => {
      setMusicPlaying(playing);
      setAwaitingAudioGesture(awaitingGesture);
      setAudioError(err);
    });
    return () => {
      gothicAudio.setOnTrackChange(null);
      gothicAudio.setOnStateChange(null);
    };
  }, [showToast]);

  useEffect(() => {
    if (gameState === 'playing') {
      gothicAudio.ensureAutoPlayDuringGame();
    }
  }, [gameState]);

  const showDiscovery = useCallback((banner: DiscoveryBannerData) => {
    setDiscoveryBanner(banner);
    if (discoveryTimerRef.current) {
      window.clearTimeout(discoveryTimerRef.current);
    }
    discoveryTimerRef.current = window.setTimeout(() => {
      setDiscoveryBanner(null);
    }, 7500);
  }, []);

  useEffect(() => {
    document.body.dataset.state = gameState;
  }, [gameState]);

  // Persist RPG state to localStorage during active expedition
  useEffect(() => {
    if (gameState === 'title') return;
    const synced: RpgSaveData = {
      ...rpgSave,
      persona: heroPersona,
      currentZoneId,
      chapterIndex,
      collectedClues,
      collectedRelics,
      activatedAltars,
      solvedPuzzles,
      savedAt: new Date().toISOString(),
    };
    writeRpgSaveToStorage(synced);
    setSavedSnapshot(synced);
  }, [
    gameState,
    rpgSave,
    heroPersona,
    currentZoneId,
    chapterIndex,
    collectedClues,
    collectedRelics,
    activatedAltars,
    solvedPuzzles,
  ]);

  useEffect(() => {
    if (gameState !== 'playing') return;
    const id = window.setInterval(() => {
      setInspirationIndex((prev) => {
        const next = getNextInspirationIndex(prev);
        setInspirationMessage(getInspirationMessage(next));
        return next;
      });
    }, 15000);
    return () => clearInterval(id);
  }, [gameState]);

  const refreshAudioState = useCallback(() => {
    const st = gothicAudio.getState();
    setAudioTracks([...st.tracks]);
    setActiveTrackId(st.activeTrackId);
    setMusicPlaying(st.isPlaying);
    setAwaitingAudioGesture(st.awaitingGesture);
    setAudioError(st.audioError);
    setIsMuted(st.isMuted);
    setVolume(st.volume);
  }, []);

  const applyRpgMutation = useCallback(
    (mutator: (prev: RpgSaveData) => { next: RpgSaveData; leveledUp?: boolean }) => {
      setRpgSave((prev) => {
        const { next, leveledUp } = mutator(prev);
        const questCheck = resolveQuestRewards(next);
        if (leveledUp || questCheck.leveledUp) {
          gothicAudio.playLevelUp();
          showToast(
            `¡Subiste al Nivel ${questCheck.next.level}! (+1 Punto de Habilidad [I])`,
          );
        }
        if (questCheck.newlyCompleted.length > 0) {
          gothicAudio.playAltarActivate();
          showToast(`Misión completada: ${questCheck.newlyCompleted[0]}`);
        }
        return questCheck.next;
      });
    },
    [showToast],
  );

  const startSoloGame = useCallback(() => {
    multiplayerClient.disconnect();
    setRoom(null);
    setMode('solo');
    setLocalRole('erudite');
    setChapterIndex(0);
    setCurrentZoneId('castle_dracula');
    const freshSave = createInitialRpgSave(heroPersona);
    setRpgSave(freshSave);
    writeRpgSaveToStorage(freshSave);
    setSavedSnapshot(freshSave);
    setCollectedClues([]);
    setClaimedBonusClues([]);
    setCollectedRelics([]);
    setActivatedAltars([]);
    setSolvedPuzzles([]);
    setInventoryOpen(false);
    setQuestOpen(false);
    setDiscoveryBanner(null);
    setZoneSpawnPos(null);
    setResetSignal((s) => s + 1);
    chapterStartTimeRef.current = Date.now();
    setGameState('playing');
    gothicAudio.syncChapterTrack(0);
    gothicAudio.startMusic();
    refreshAudioState();
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }, [heroPersona, refreshAudioState]);

  const continueSavedAdventure = useCallback(() => {
    const saved = loadRpgSaveFromStorage();
    if (!saved) {
      startSoloGame();
      return;
    }
    multiplayerClient.disconnect();
    setRoom(null);
    setMode('solo');
    setLocalRole('erudite');
    setHeroPersona(saved.persona);
    setChapterIndex(saved.chapterIndex ?? 0);
    setCurrentZoneId((saved.currentZoneId as ZoneId) || 'castle_dracula');
    setRpgSave(saved);
    setCollectedClues(saved.collectedClues || []);
    setCollectedRelics(saved.collectedRelics || []);
    setActivatedAltars(saved.activatedAltars || []);
    setSolvedPuzzles(saved.solvedPuzzles || []);
    setInventoryOpen(false);
    setQuestOpen(false);
    setDiscoveryBanner(null);
    setZoneSpawnPos(null);
    setResetSignal((s) => s + 1);
    chapterStartTimeRef.current = Date.now();
    setGameState('playing');
    gothicAudio.syncChapterTrack(saved.chapterIndex ?? 0);
    gothicAudio.startMusic();
    refreshAudioState();
    showToast(`Expedición reanudada: Nv.${saved.level} en ${WORLD_ZONES[saved.currentZoneId as ZoneId]?.name || 'Castillo de Drácula'}.`);
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }, [refreshAudioState, showToast, startSoloGame]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const requestedPersona = params.get('persona');
    if (
      requestedPersona === 'crown_dracula' ||
      requestedPersona === 'anatomy_creature' ||
      requestedPersona === 'nocturnal_winged' ||
      requestedPersona === 'arcane_wanderer'
    ) {
      setHeroPersona(requestedPersona);
    }
    if (params.get('autostart') === '1') {
      startSoloGame();
    }
  }, [startSoloGame]);

  const handleNextTrack = useCallback(() => {
    const next = gothicAudio.cycleTrack(1);
    refreshAudioState();
    if (next) {
      showToast(`Melodía: ${next.title}`);
    }
  }, [refreshAudioState, showToast]);

  const handleEquipWeapon = useCallback(
    (itemId: string) => {
      const item = ITEM_CATALOG[itemId];
      if (!item || item.category !== 'weapon') return;
      if (!hasInventoryItem(rpgSave.inventory, itemId)) {
        showToast(`No llevas ${item.name} en tu inventario.`);
        return;
      }
      setRpgSave((prev) => ({
        ...prev,
        equippedWeaponId: itemId,
        savedAt: new Date().toISOString(),
      }));
      showToast(`Arma equipada: ${item.name}`);
    },
    [rpgSave.inventory, showToast],
  );

  const handleUsePotion = useCallback(
    (itemId: string) => {
      const item = ITEM_CATALOG[itemId];
      if (!item || item.category !== 'potion') return;
      if (getItemQuantity(rpgSave.inventory, itemId) <= 0) {
        showToast(`Sin existencias de ${item.name}. Busca en cajones o cofres.`);
        return;
      }
      gothicAudio.playPotionDrink();
      setRpgSave((prev) => ({
        ...prev,
        inventory: removeInventoryItem(prev.inventory, itemId, 1),
        savedAt: new Date().toISOString(),
      }));
      setPotionEffectSignal((prev) => ({
        id: itemId,
        seq: (prev?.seq || 0) + 1,
        heal: item.healAmount,
        energy: item.energyRestore,
        invis: item.invisibilityDuration,
        strength: item.strengthDuration,
      }));
      showToast(`Usaste: ${item.name}`);
    },
    [rpgSave.inventory, showToast],
  );

  const handleToggleRelic = useCallback(
    (itemId: string) => {
      const item = ITEM_CATALOG[itemId];
      if (!item || item.category !== 'relic') return;
      setRpgSave((prev) => {
        const equipped = prev.equippedRelicIds.includes(itemId);
        if (equipped) {
          return {
            ...prev,
            equippedRelicIds: prev.equippedRelicIds.filter((id) => id !== itemId),
          };
        }
        const nextList = [...prev.equippedRelicIds, itemId].slice(-2);
        return {
          ...prev,
          equippedRelicIds: nextList,
        };
      });
    },
    [],
  );

  const handleUpgradeSkill = useCallback(
    (skillId: SkillUpgradeId) => {
      setRpgSave((prev) => {
        const res = upgradeSkill(prev, skillId);
        if (res.ok) {
          gothicAudio.playLevelUp();
          showToast('Habilidad mejorada.');
        }
        return res.next;
      });
    },
    [showToast],
  );

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(
          (document.activeElement?.tagName || '').toUpperCase(),
        )
      ) {
        return;
      }

      if (gameState === 'title' && !onlineOpen && !gddOpen && !musicOpen) {
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          startSoloGame();
        }
        return;
      }

      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (inventoryOpen) {
          setInventoryOpen(false);
          return;
        }
        if (questOpen) {
          setQuestOpen(false);
          return;
        }
        if (diaryOpen || activeClue) {
          setDiaryOpen(false);
          setActiveClue(null);
          return;
        }
        if (challengeOpen) {
          setChallengeOpen(false);
          setPendingChallengeMode('none');
          setPendingChallengeProp(null);
          setPendingPuzzleContainer(null);
          return;
        }
        if (puzzleOpen) {
          setPuzzleOpen(false);
          setDiaryPuzzleArt(null);
          setDiaryPuzzleClue(null);
          setPendingPuzzleContainer(null);
          return;
        }
        if (musicOpen) {
          setMusicOpen(false);
          return;
        }
        if (gddOpen) {
          setGddOpen(false);
          return;
        }
        if (discoveryBanner) {
          setDiscoveryBanner(null);
          return;
        }
        if (gameState === 'playing') {
          setElapsedSeconds((Date.now() - chapterStartTimeRef.current) / 1000);
          setStatusOutcome('paused');
          setGameState('paused');
          document.exitPointerLock?.();
        } else if (gameState === 'paused') {
          setGameState('playing');
        }
      } else if (e.code === 'KeyI' && gameState === 'playing') {
        setQuestOpen(false);
        setChallengeOpen(false);
        setInventoryOpen((o) => !o);
      } else if (e.code === 'KeyQ' && gameState === 'playing') {
        setInventoryOpen(false);
        setChallengeOpen(false);
        setQuestOpen((o) => !o);
      } else if (e.code === 'KeyH' && gameState === 'playing') {
        setInventoryOpen(false);
        setQuestOpen(false);
        setPendingChallengeMode('none');
        setPendingChallengeProp(null);
        setPendingPuzzleContainer(null);
        setChallengeContextTitle(undefined);
        setChallengeAllowSwitch(true);
        setChallengeOpen((o) => !o);
      } else if (e.code === 'KeyL' && gameState === 'playing') {
        setDiaryOpen((o) => !o);
      } else if (e.code === 'KeyN' && gameState === 'playing') {
        handleNextTrack();
      } else if (e.code === 'KeyM' && gameState === 'playing') {
        setMusicOpen((o) => !o);
      } else if (e.code === 'KeyG' && gameState === 'playing') {
        setGddOpen((o) => !o);
      } else if (e.code === 'Digit1' && gameState === 'playing') {
        handleEquipWeapon('weapon_silver_blade');
      } else if (e.code === 'Digit2' && gameState === 'playing') {
        handleEquipWeapon('weapon_silver_stake');
      } else if (e.code === 'Digit3' && gameState === 'playing') {
        handleUsePotion('potion_health');
      } else if (e.code === 'Digit4' && gameState === 'playing') {
        handleUsePotion('potion_invisibility');
      } else if (e.code === 'Digit5' && gameState === 'playing') {
        handleUsePotion('potion_strength');
      } else if (e.code === 'KeyT' && gameState === 'playing' && mode === 'coop_online') {
        multiplayerClient.sendSignalPing('¡Reúnete aquí con tu farol!', 0, 0);
        showToast('Señal enviada a tu compañero.');
      }
    }

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [
    gameState,
    onlineOpen,
    gddOpen,
    musicOpen,
    diaryOpen,
    inventoryOpen,
    questOpen,
    challengeOpen,
    activeClue,
    puzzleOpen,
    discoveryBanner,
    mode,
    startSoloGame,
    handleNextTrack,
    handleEquipWeapon,
    handleUsePotion,
    showToast,
  ]);

  useEffect(() => {
    multiplayerClient.setCallbacks({
      onConnectionStatus: (st) => setConnectionStatus(st),
      onRoomError: (msg) => setNetError(msg),
      onRoomJoined: (pid, r) => {
        setNetError(null);
        setRoom(r);
        setRemotePlayers(r.players);
        setChapterIndex(r.chapterIndex);
        setCollectedClues(r.collectedClues);
        setActivatedAltars(r.activatedAltars);
        setSolvedPuzzles(r.solvedPuzzles);
        setActiveOnlineChallenge(r.activeChallenge || null);
        const me = r.players[pid];
        if (me) setLocalRole(me.role);
      },
      onRoomState: (r) => {
        setRoom(r);
        setRemotePlayers({ ...r.players });
        setCollectedClues([...r.collectedClues]);
        setActivatedAltars([...r.activatedAltars]);
        setSolvedPuzzles([...r.solvedPuzzles]);
        setActiveOnlineChallenge(r.activeChallenge || null);
      },
      onChallengeStarted: (ch) => {
        setActiveOnlineChallenge(ch);
        setPendingChallengeMode('none');
        setPendingChallengeProp(null);
        setPendingPuzzleContainer(null);
        setChallengeKind(ch.kind);
        setChallengeContextTitle(
          ch.mode === 'versus' ? 'Duelo Online 1v1 en Vivo' : 'Reto Cooperativo Online',
        );
        setChallengeAllowSwitch(false);
        setChallengeOpen(true);
        showToast(
          ch.mode === 'versus'
            ? '¡Comenzó un Duelo Online 1v1! Mismo tablero en ambas pantallas.'
            : '¡Comenzó un Reto Cooperativo Online!',
        );
      },
      onChallengeUpdated: (ch) => {
        setActiveOnlineChallenge({ ...ch });
      },
      onChallengeClosed: () => {
        setActiveOnlineChallenge(null);
      },
      onPlayerMoved: (p) => {
        setRemotePlayers((prev) => ({ ...prev, [p.id]: p }));
      },
      onClueCollected: (_id, list) => {
        setCollectedClues([...list]);
        showToast('Tu compañero halló un nuevo diario.');
      },
      onAltarActivated: (_id, list) => {
        setActivatedAltars([...list]);
        gothicAudio.playAltarActivate();
        showToast('Sello del capítulo activado.');
      },
      onPuzzleSolved: (_id, list) => {
        setSolvedPuzzles([...list]);
        gothicAudio.playAltarActivate();
        showToast('Altar principal resuelto. Vence al Guardián para cruzar el portal.');
      },
      onChapterChanged: (nextIdx, r) => {
        setRoom(r);
        setChapterIndex(nextIdx);
        setCurrentZoneId('castle_dracula');
        setResetSignal((s) => s + 1);
        gothicAudio.syncChapterTrack(nextIdx);
        refreshAudioState();
        chapterStartTimeRef.current = Date.now();
        setGameState('playing');
      },
      onSignalPinged: (sig) => {
        showToast(`Compañero: ${sig.label}`);
      },
      onEnemiesSync: (enemies) => {
        setRemoteEnemies(enemies);
      },
    });
  }, [refreshAudioState, showToast]);

  const currentChapter = CHAPTERS[chapterIndex] || CHAPTERS[0];

  const handleOpenClue = useCallback(
    (clue: EpistolaryClue) => {
      setActiveClue(clue);
      setDiaryOpen(true);
      setCollectedClues((prev) => (prev.includes(clue.id) ? prev : [...prev, clue.id]));
      if (mode === 'coop_online') {
        multiplayerClient.sendCollectClue(clue.id);
      }
    },
    [mode],
  );

  const handleClaimDiaryBonus = useCallback(
    (clueId: string) => {
      if (claimedBonusClues.includes(clueId)) return;
      setClaimedBonusClues((prev) => [...prev, clueId]);
      setDiaryBoostSignal((s) => s + 1);
      gothicAudio.playAltarActivate();
      applyRpgMutation((prev) => grantXpAndGold(prev, 20, 10));
      setInspirationIndex((prev) => {
        const next = getNextInspirationIndex(prev);
        setInspirationMessage(getInspirationByEvent('diary', next));
        return next;
      });
      showToast('Pista asimilada: +15 Cordura, +12 Volta y +20 XP.');
    },
    [applyRpgMutation, claimedBonusClues, showToast],
  );

  const handleCollectRelic = useCallback(
    (relic: ChapterRelic) => {
      setCollectedRelics((prev) => (prev.includes(relic.id) ? prev : [...prev, relic.id]));
      applyRpgMutation((prev) => grantXpAndGold(prev, 35, 15));
      setInspirationIndex((prev) => {
        const next = getNextInspirationIndex(prev);
        setInspirationMessage(getInspirationByEvent('relic', next));
        return next;
      });
      showToast(`Reliquia obtenida: ${relic.name} (+35 XP)`);
    },
    [applyRpgMutation, showToast],
  );

  const handleActivateAltar = useCallback(
    (altarId: string) => {
      setActivatedAltars((prev) => (prev.includes(altarId) ? prev : [...prev, altarId]));
      applyRpgMutation((prev) => grantXpAndGold(prev, 40, 20));
      setInspirationIndex((prev) => {
        const next = getNextInspirationIndex(prev);
        setInspirationMessage(getInspirationByEvent('altar', next));
        return next;
      });
      showToast('Sello sagrado activado en el santuario (+40 XP).');
      if (mode === 'coop_online') {
        multiplayerClient.sendActivateAltar(altarId);
      }
    },
    [applyRpgMutation, mode, showToast],
  );

  const awardContainerOutcome = useCallback(
    (container: ZoneContainer) => {
      const outcome = rollContainerOutcome(container);
      const isChest = container.kind.startsWith('chest');
      if (isChest) {
        const tier =
          container.kind === 'chest_legendary'
            ? 'legendary'
            : container.kind === 'chest_special'
              ? 'special'
              : 'common';
        gothicAudio.playChestOpen(tier);
      } else {
        gothicAudio.playDrawerOpen();
      }

      if (outcome.trapDamage && outcome.trapDamage > 0) {
        gothicAudio.playTrapTrigger();
        setPotionEffectSignal((prev) => ({
          id: 'trap_damage',
          seq: (prev?.seq || 0) + 1,
          heal: -(outcome.trapDamage || 16),
        }));
      }

      if (outcome.ambushCreature) {
        setPendingAmbushSignal((prev) => ({
          seq: (prev?.seq || 0) + 1,
          name: outcome.ambushCreature!.name,
          kind: outcome.ambushCreature!.kind,
          isVampire: outcome.ambushCreature!.kind === 'vampire',
        }));
      }

      const itemNames: string[] = [];
      for (const id of outcome.itemIds) {
        if (ITEM_CATALOG[id]) itemNames.push(ITEM_CATALOG[id].name);
      }

      applyRpgMutation((prev) => {
        let nextInv = prev.inventory;
        for (const id of outcome.itemIds) {
          nextInv = addInventoryItem(nextInv, id, 1);
        }
        const withContainer: RpgSaveData = {
          ...prev,
          inventory: nextInv,
          openedContainers: prev.openedContainers.includes(container.id)
            ? prev.openedContainers
            : [...prev.openedContainers, container.id],
        };
        return grantXpAndGold(withContainer, outcome.xp, outcome.gold);
      });

      const wishMsg = getInspirationByEvent('relic', inspirationIndex + container.id.length);
      setInspirationIndex((idx) => getNextInspirationIndex(idx));
      setInspirationMessage(wishMsg);
      showDiscovery({
        title: outcome.trapDamage
          ? `¡Trampa en ${container.label}!`
          : container.label,
        subtitle: outcome.message,
        gold: outcome.gold,
        xp: outcome.xp,
        items: itemNames,
        wishMessage: wishMsg,
        isDanger: Boolean(outcome.trapDamage || outcome.ambushCreature),
      });
    },
    [applyRpgMutation, inspirationIndex, showDiscovery],
  );

  const handleOpenContainer = useCallback(
    (container: ZoneContainer) => {
      if (rpgSave.openedContainers.includes(container.id)) {
        showToast(`${container.label} ya fue saqueado.`);
        return;
      }

      if (
        container.requiresKeyId &&
        !hasInventoryItem(rpgSave.inventory, container.requiresKeyId)
      ) {
        gothicAudio.playTrapTrigger();
        const keyName =
          ITEM_CATALOG[container.requiresKeyId]?.name || container.requiresKeyId;
        showToast(`Cerrado con llave: necesitas «${keyName}».`);
        return;
      }

      if (container.requiresPuzzle) {
        setPendingPuzzleContainer(container);
        setPendingChallengeProp(null);
        setPendingChallengeMode('container');
        setChallengeKind('lockpick');
        setChallengeContextTitle(container.label);
        setChallengeAllowSwitch(false);
        setChallengeOpen(true);
        return;
      }

      awardContainerOutcome(container);
    },
    [awardContainerOutcome, rpgSave.inventory, rpgSave.openedContainers, showToast],
  );

  const finalizePropTrigger = useCallback(
    (prop: ZoneProp) => {
      if (prop.kind === 'piano') {
        gothicAudio.playPianoChime();
      } else if (prop.kind === 'mirror') {
        gothicAudio.playMirrorApparition();
      } else if (prop.kind === 'clock') {
        gothicAudio.playClockChime();
      } else if (prop.kind === 'vial') {
        gothicAudio.playPotionDrink();
      } else if (
        prop.kind === 'bookshelf_secret' ||
        prop.kind === 'painting_switch' ||
        prop.kind === 'candelabra_switch' ||
        prop.kind === 'lever' ||
        prop.kind === 'statue_rotate'
      ) {
        gothicAudio.playSecretDoor();
      } else {
        gothicAudio.playDrawerOpen();
      }

      const firstTime = !rpgSave.inspectedProps.includes(prop.id);
      const grantedItems: string[] = [];
      let xpAward = 0;
      let goldAward = 0;

      if (firstTime) {
        xpAward = prop.rewardItemId ? 35 : 22;
        goldAward = prop.rewardGold || 0;
        if (prop.rewardItemId && ITEM_CATALOG[prop.rewardItemId]) {
          grantedItems.push(ITEM_CATALOG[prop.rewardItemId].name);
        }

        applyRpgMutation((prev) => {
          let nextInv = prev.inventory;
          if (prop.rewardItemId) {
            nextInv = addInventoryItem(nextInv, prop.rewardItemId, 1);
          }
          const nextMechs =
            prop.unlocksMechanismId &&
            !prev.activatedMechanisms.includes(prop.unlocksMechanismId)
              ? [...prev.activatedMechanisms, prop.unlocksMechanismId]
              : prev.activatedMechanisms;
          const nextZones =
            prop.unlocksZoneId && !prev.unlockedZones.includes(prop.unlocksZoneId)
              ? [...prev.unlockedZones, prop.unlocksZoneId]
              : prev.unlockedZones;

          const updated: RpgSaveData = {
            ...prev,
            inventory: nextInv,
            inspectedProps: [...prev.inspectedProps, prop.id],
            activatedMechanisms: nextMechs,
            unlockedZones: nextZones,
          };
          return grantXpAndGold(updated, xpAward, goldAward);
        });
      }

      const wishMsg = getInspirationByEvent(
        prop.kind === 'mirror' || prop.kind === 'book' || prop.kind === 'lore_table'
          ? 'diary'
          : 'altar',
        inspirationIndex + prop.id.length,
      );
      setInspirationIndex((idx) => getNextInspirationIndex(idx));
      setInspirationMessage(wishMsg);
      showDiscovery({
        title: prop.label,
        subtitle: prop.loreText || 'Has examinado un objeto antiguo de la estancia.',
        gold: goldAward,
        xp: xpAward,
        items: grantedItems,
        wishMessage: wishMsg,
      });
    },
    [applyRpgMutation, inspirationIndex, rpgSave.inspectedProps, showDiscovery],
  );

  const handleTriggerProp = useCallback(
    (prop: ZoneProp) => {
      const firstTime = !rpgSave.inspectedProps.includes(prop.id);
      const mappedChallenge = pickChallengeForProp(prop.id);
      if (firstTime && mappedChallenge) {
        setPendingChallengeProp(prop);
        setPendingPuzzleContainer(null);
        setPendingChallengeMode('prop');
        setChallengeKind(mappedChallenge);
        setChallengeContextTitle(prop.label);
        setChallengeAllowSwitch(false);
        setChallengeOpen(true);
        return;
      }
      finalizePropTrigger(prop);
    },
    [finalizePropTrigger, rpgSave.inspectedProps],
  );

  const handleDraculaEmerges = useCallback(
    (_coffinId: string) => {
      gothicAudio.playCoffinCreak();
      applyRpgMutation((prev) =>
        grantXpAndGold(
          {
            ...prev,
            draculaEmerged: true,
          },
          55,
          0,
        ),
      );
      const wishMsg = getInspirationByEvent('boss', inspirationIndex);
      setInspirationIndex((idx) => getNextInspirationIndex(idx));
      setInspirationMessage(wishMsg);
      showDiscovery({
        title: '¡El Conde Drácula Despierta!',
        subtitle:
          'La tapa de roble se desliza entre cenizas. Equipa la Estaca de Plata [2] para infligir 2.4x daño letal al vampiro.',
        xp: 55,
        wishMessage: wishMsg,
        isDanger: true,
      });
    },
    [applyRpgMutation, inspirationIndex, showDiscovery],
  );

  const handleTravelDoor = useCallback(
    (door: ZoneDoorLink) => {
      if (door.requiredKeyId && !hasInventoryItem(rpgSave.inventory, door.requiredKeyId)) {
        gothicAudio.playTrapTrigger();
        const keyName = ITEM_CATALOG[door.requiredKeyId]?.name || door.requiredKeyId;
        const keyLocationHints: Record<string, string> = {
          key_library_ancient:
            'Búscala en el Escritorio del Mayordomo (Castillo de Drácula, Ala Oeste sur).',
          key_lab_voltaic:
            'Búscala en el Cajón de Manuscritos (Biblioteca Prohibida, Ala Este).',
          key_catacombs_iron:
            'Baja la Palanca de Sobrecarga Maestra (Laboratorio de Frankenstein, norte) o ajusta el Reloj del Castillo.',
          key_treasure_royal:
            'Baja la palanca del Laboratorio para obtener la Llave Férrea y abre el Cofre del Osario Profundo en Catacumbas / Demeter (o gira la estatua del Bosque de la Luna Llena).',
        };
        const hint = keyLocationHints[door.requiredKeyId] || '';
        showToast(
          hint
            ? `Puerta cerrada: necesitas «${keyName}». ${hint}`
            : `Puerta cerrada: necesitas «${keyName}».`,
        );
        return;
      }
      if (
        door.requiredMechanismId &&
        !rpgSave.activatedMechanisms.includes(door.requiredMechanismId)
      ) {
        gothicAudio.playTrapTrigger();
        const mechanismHints: Record<string, string> = {
          mech_lab_power:
            'Baja la Palanca de Sobrecarga Maestra justo frente a esta compuerta en el Laboratorio.',
          mech_castle_painting:
            'Gira el Cuadro Antiguo de Transilvania en la pared oeste del Castillo de Drácula.',
          mech_library_bookshelf:
            'Tira del tomo suelto en el Librero Antiguo al norte de la Biblioteca Prohibida.',
          mech_catacombs_candelabra:
            'Activa el candelabro oculto en las Catacumbas / Demeter.',
        };
        const mHint = mechanismHints[door.requiredMechanismId] || '';
        showToast(
          mHint
            ? `Pasadizo sellado: ${mHint}`
            : 'Pasadizo sellado: busca una palanca, estatua o cuadro oculto cercano.',
        );
        return;
      }

      gothicAudio.playSecretDoor();
      const targetZone = WORLD_ZONES[door.targetZoneId];
      applyRpgMutation((prev) => {
        const newlyUnlocked = !prev.unlockedZones.includes(door.targetZoneId);
        const updated: RpgSaveData = {
          ...prev,
          currentZoneId: door.targetZoneId,
          unlockedZones: newlyUnlocked
            ? [...prev.unlockedZones, door.targetZoneId]
            : prev.unlockedZones,
        };
        return newlyUnlocked ? grantXpAndGold(updated, 45, 0) : { next: updated };
      });
      setZoneSpawnPos((prev) => ({
        x: door.spawnX,
        z: door.spawnZ,
        seq: (prev?.seq || 0) + 1,
      }));
      setCurrentZoneId(door.targetZoneId);
      const wishMsg = getInspirationByEvent('chapter', inspirationIndex + door.targetZoneId.length);
      setInspirationIndex((idx) => getNextInspirationIndex(idx));
      setInspirationMessage(wishMsg);
      showDiscovery({
        title: `Zona: ${targetZone.name}`,
        subtitle: targetZone.subtitle,
        wishMessage: wishMsg,
      });
    },
    [
      applyRpgMutation,
      inspirationIndex,
      rpgSave.activatedMechanisms,
      rpgSave.inventory,
      showDiscovery,
      showToast,
    ],
  );

  const handleFastTravelZone = useCallback(
    (zoneId: ZoneId) => {
      if (!rpgSave.unlockedZones.includes(zoneId)) {
        showToast('Zona aún bloqueada: descúbrela primero por sus puertas o pasadizos.');
        return;
      }
      const zone = WORLD_ZONES[zoneId];
      setQuestOpen(false);
      setZoneSpawnPos((prev) => ({
        x: 0,
        z: 14.5,
        seq: (prev?.seq || 0) + 1,
      }));
      setCurrentZoneId(zoneId);
      setRpgSave((prev) => ({ ...prev, currentZoneId: zoneId }));
      gothicAudio.playSecretDoor();
      const wishMsg = getInspirationByEvent('chapter', inspirationIndex + zoneId.length);
      setInspirationIndex((idx) => getNextInspirationIndex(idx));
      setInspirationMessage(wishMsg);
      showDiscovery({
        title: `Mundo: ${zone.name}`,
        subtitle: zone.subtitle,
        wishMessage: wishMsg,
      });
    },
    [inspirationIndex, rpgSave.unlockedZones, showDiscovery, showToast],
  );

  const handleSelectChapter = useCallback(
    (nextIdx: number) => {
      const clamped = Math.max(0, Math.min(CHAPTERS.length - 1, nextIdx));
      const targetChapter = CHAPTERS[clamped];
      setQuestOpen(false);
      setChapterIndex(clamped);
      setCurrentZoneId('castle_dracula');
      setZoneSpawnPos(null);
      setResetSignal((s) => s + 1);
      chapterStartTimeRef.current = Date.now();
      gothicAudio.syncChapterTrack(clamped);
      refreshAudioState();
      const wishMsg = getInspirationByEvent('chapter', clamped * 2 + 1);
      setInspirationMessage(wishMsg);
      showDiscovery({
        title: `Nivel ${clamped + 1}/4 · Capítulo ${targetChapter.roman}`,
        subtitle: `${targetChapter.title} — ${targetChapter.subtitle}`,
        wishMessage: wishMsg,
      });
      if (mode === 'coop_online') {
        multiplayerClient.sendAdvanceChapter(clamped);
      }
    },
    [mode, refreshAudioState, showDiscovery],
  );

  const handlePuzzleSolved = useCallback(() => {
    if (diaryPuzzleArt) {
      setDiaryPuzzleArt(null);
      setDiaryPuzzleClue(null);
      setPuzzleOpen(false);
      gothicAudio.playAltarActivate();
      applyRpgMutation((prev) =>
        grantXpAndGold(
          {
            ...prev,
            puzzlesSolvedCount: prev.puzzlesSolvedCount + 1,
          },
          35,
          20,
        ),
      );
      setInspirationIndex((prev) => {
        const next = getNextInspirationIndex(prev);
        setInspirationMessage(getInspirationByEvent('diary', next));
        return next;
      });
      showToast('¡Rompecabezas del diario completado! (+35 XP · +20 Oro)');
      return;
    }

    if (pendingPuzzleContainer) {
      const targetContainer = pendingPuzzleContainer;
      setPendingPuzzleContainer(null);
      setPuzzleOpen(false);
      applyRpgMutation((prev) => ({
        next: {
          ...prev,
          puzzlesSolvedCount: prev.puzzlesSolvedCount + 1,
        },
      }));
      awardContainerOutcome(targetContainer);
      return;
    }

    const pid = currentChapter.puzzle.id;
    setPuzzleOpen(false);
    gothicAudio.playAltarActivate();
    setSolvedPuzzles((prev) => (prev.includes(pid) ? prev : [...prev, pid]));
    applyRpgMutation((prev) =>
      grantXpAndGold(
        {
          ...prev,
          puzzlesSolvedCount: prev.puzzlesSolvedCount + 1,
        },
        75,
        35,
      ),
    );
    setInspirationIndex((prev) => {
      const next = getNextInspirationIndex(prev);
      setInspirationMessage(getInspirationByEvent('chapter', next));
      return next;
    });
    showToast('Mecanismo desbloqueado (+75 XP). Vence al Guardián y cruza el portal.');
    if (mode === 'coop_online') {
      multiplayerClient.sendSolvePuzzle(pid);
    }
  }, [
    applyRpgMutation,
    awardContainerOutcome,
    currentChapter.puzzle.id,
    diaryPuzzleArt,
    mode,
    pendingPuzzleContainer,
    showToast,
  ]);

  const handleReachPortal = useCallback(() => {
    if (!solvedPuzzles.includes(currentChapter.puzzle.id)) {
      showToast(
        `Primero resuelve el rompecabezas «${currentChapter.puzzle.title}» y activa los sellos.`,
      );
      return;
    }
    setElapsedSeconds((Date.now() - chapterStartTimeRef.current) / 1000);
    if (chapterIndex >= CHAPTERS.length - 1) {
      gothicAudio.playLevelUp();
      applyRpgMutation((prev) => {
        if (prev.trophyUnlocked) return { next: prev };
        const updated: RpgSaveData = {
          ...prev,
          trophyUnlocked: true,
        };
        return grantXpAndGold(updated, 400, 500);
      });
      setStatusOutcome('campaign_complete');
    } else {
      setStatusOutcome('victory');
    }
    setGameState('gameover');
  }, [applyRpgMutation, chapterIndex, currentChapter.puzzle.id, currentChapter.puzzle.title, showToast, solvedPuzzles]);

  const handleNextChapter = useCallback(() => {
    const nextIdx = Math.min(CHAPTERS.length - 1, chapterIndex + 1);
    setChapterIndex(nextIdx);
    setCurrentZoneId('castle_dracula');
    setZoneSpawnPos(null);
    setResetSignal((s) => s + 1);
    chapterStartTimeRef.current = Date.now();
    gothicAudio.syncChapterTrack(nextIdx);
    refreshAudioState();
    setGameState('playing');
    if (mode === 'coop_online') {
      multiplayerClient.sendAdvanceChapter(nextIdx);
    }
  }, [chapterIndex, mode, refreshAudioState]);

  const handleRestartChapter = useCallback(() => {
    if (statusOutcome === 'campaign_complete') {
      setChapterIndex(0);
      setCurrentZoneId('castle_dracula');
      setCollectedClues([]);
      setCollectedRelics([]);
      setActivatedAltars([]);
      setSolvedPuzzles([]);
    }
    setZoneSpawnPos(null);
    setResetSignal((s) => s + 1);
    chapterStartTimeRef.current = Date.now();
    setGameState('playing');
  }, [statusOutcome]);

  const handlePlayerDefeated = useCallback((cause: string) => {
    setElapsedSeconds((Date.now() - chapterStartTimeRef.current) / 1000);
    setDefeatCause(cause);
    setStatusOutcome('defeat');
    setGameState('gameover');
  }, []);

  const isHost = !room || room.hostId === multiplayerClient.getPlayerId();
  const partnerConnected = room
    ? Object.values(room.players).filter((p) => p.connected).length > 1
    : false;

  const cluesFoundInChapter = collectedClues.filter((id) =>
    currentChapter.clues.some((c) => c.id === id),
  ).length;
  const altarsActivatedInChapter = activatedAltars.filter((id) =>
    currentChapter.altars.some((a) => a.id === id),
  ).length;
  const puzzleSolvedInChapter = solvedPuzzles.includes(currentChapter.puzzle.id);

  const effectiveSimState: AppGameState =
    gameState === 'playing' &&
    (diaryOpen ||
      activeClue ||
      puzzleOpen ||
      challengeOpen ||
      gddOpen ||
      inventoryOpen ||
      questOpen ||
      musicOpen) &&
    mode === 'solo'
      ? 'paused'
      : gameState;

  const activeTrackTitle =
    audioTracks.find((t) => t.id === activeTrackId)?.title || 'The Nocturnal Order';

  return (
    <main data-persona={heroPersona} className="relative h-screen w-screen overflow-hidden bg-[#090a0d]">
      <GameViewport
        gameState={effectiveSimState}
        chapterIndex={chapterIndex}
        currentZoneId={currentZoneId}
        rpgSave={rpgSave}
        mode={mode}
        localRole={localRole}
        heroPersona={heroPersona}
        collectedClues={collectedClues}
        collectedRelics={collectedRelics}
        activatedAltars={activatedAltars}
        solvedPuzzles={solvedPuzzles}
        remotePlayers={remotePlayers}
        remoteEnemies={remoteEnemies}
        isHost={isHost}
        resetSignal={resetSignal}
        slashSignal={slashSignal}
        shootSignal={shootSignal}
        dodgeSignal={dodgeSignal}
        pulseSignal={pulseSignal}
        interactSignal={interactSignal}
        toggleLanternSignal={toggleLanternSignal}
        toggleCrouchSignal={toggleCrouchSignal}
        toggleCameraSignal={toggleCameraSignal}
        toggleInspectSignal={toggleInspectSignal}
        diaryBoostSignal={diaryBoostSignal}
        potionEffectSignal={potionEffectSignal}
        pendingAmbushSignal={pendingAmbushSignal}
        zoneSpawnPos={zoneSpawnPos}
        virtualInputRef={virtualInputRef}
        onHudUpdate={setHud}
        onOpenClue={handleOpenClue}
        onCollectRelic={handleCollectRelic}
        onActivateAltar={handleActivateAltar}
        onOpenPuzzle={() => {
          setDiaryPuzzleArt(null);
          setDiaryPuzzleClue(null);
          setPendingPuzzleContainer(null);
          setPendingChallengeProp(null);
          setPuzzleOpen(true);
        }}
        onRelicMissing={(relicName) =>
          showToast(`Cerrado: necesitas encontrar «${relicName}» (haces turquesa).`)
        }
        onReachPortal={handleReachPortal}
        onOpenContainer={handleOpenContainer}
        onTriggerProp={handleTriggerProp}
        onDraculaEmerges={handleDraculaEmerges}
        onTravelDoor={handleTravelDoor}
        onStakeHitVampire={() => {
          gothicAudio.playStakeFinisher();
          applyRpgMutation((prev) => ({
            next: {
              ...prev,
              stakeUsedOnVampire: true,
            },
          }));
        }}
        onEnemyBanished={(enemyName, isBoss, meta) => {
          const xpReward = isBoss ? 120 : meta?.behavior === 'flee' ? 65 : 35;
          const goldReward = isBoss ? 75 : meta?.behavior === 'flee' ? 50 : 12;

          applyRpgMutation((prev) => {
            const nextDefeated =
              isBoss && !prev.defeatedZoneBosses.includes(currentZoneId)
                ? [...prev.defeatedZoneBosses, currentZoneId]
                : prev.defeatedZoneBosses;
            const nextStakeFlag =
              meta?.usedStake && meta?.isVampire ? true : prev.stakeUsedOnVampire;

            return grantXpAndGold(
              {
                ...prev,
                defeatedZoneBosses: nextDefeated,
                stakeUsedOnVampire: nextStakeFlag,
              },
              xpReward,
              goldReward,
            );
          });

          setInspirationIndex((prev) => {
            const next = getNextInspirationIndex(prev);
            setInspirationMessage(getInspirationByEvent('boss', next));
            return next;
          });
          showToast(
            isBoss
              ? `¡Guardián abatido: ${enemyName}! (+${xpReward} XP, +${goldReward} Oro)`
              : `¡${enemyName} desterrado! (+${xpReward} XP, +${goldReward} Oro)`,
          );
        }}
        onBrazierInteract={() => {
          setInspirationIndex((prev) => {
            const next = getNextInspirationIndex(prev);
            setInspirationMessage(getInspirationByEvent('brazier', next));
            return next;
          });
          showToast('Pebetero sagrado: Vitalidad, Aceite y Cordura restaurados.');
        }}
        onLifeLost={(livesLeft) => {
          showToast(
            `¡Perdiste 1 vida! Te quedan ${livesLeft}/${MAX_PLAYER_LIVES} vidas · Escudo breve activado.`,
          );
        }}
        onPlayerDefeated={handlePlayerDefeated}
        onCameraNotice={showToast}
      />

      {gameState === 'title' && (
        <TitleScreen
          heroPersona={heroPersona}
          hasSavedAdventure={Boolean(savedSnapshot)}
          savedLevel={savedSnapshot?.level}
          savedZoneName={
            savedSnapshot?.currentZoneId
              ? WORLD_ZONES[savedSnapshot.currentZoneId as ZoneId]?.name
              : undefined
          }
          onSelectPersona={setHeroPersona}
          onContinueAdventure={continueSavedAdventure}
          onStartSolo={startSoloGame}
          onOpenOnline={() => {
            setNetError(null);
            setOnlineOpen(true);
          }}
          onOpenGdd={() => setGddOpen(true)}
          onOpenMusic={() => {
            if (!musicPlaying) {
              gothicAudio.startMusic(false);
              refreshAudioState();
            }
            setMusicOpen(true);
          }}
          musicPlaying={musicPlaying && !awaitingAudioGesture}
        />
      )}

      {gameState === 'playing' && (
        <HudOverlay
          chapter={currentChapter}
          currentZoneId={currentZoneId}
          rpgSave={rpgSave}
          mode={mode}
          localRole={localRole}
          roomCode={room?.code || null}
          partnerConnected={partnerConnected}
          hud={hud}
          collectedClues={collectedClues}
          collectedRelics={collectedRelics}
          activatedAltars={activatedAltars}
          collectedCluesCount={cluesFoundInChapter}
          activatedAltarsCount={altarsActivatedInChapter}
          puzzleSolved={puzzleSolvedInChapter}
          toastMessage={toastMessage}
          discoveryBanner={discoveryBanner}
          inspirationMessage={inspirationMessage}
          activeTrackTitle={activeTrackTitle}
          virtualInputRef={virtualInputRef}
          onDismissDiscovery={() => setDiscoveryBanner(null)}
          onInteract={() => setInteractSignal((s) => s + 1)}
          onSlash={() => setSlashSignal((s) => s + 1)}
          onShoot={() => setShootSignal((s) => s + 1)}
          onDodge={() => setDodgeSignal((s) => s + 1)}
          onPulse={() => setPulseSignal((s) => s + 1)}
          onToggleLantern={() => setToggleLanternSignal((s) => s + 1)}
          onToggleCrouch={() => setToggleCrouchSignal((s) => s + 1)}
          onToggleCamera={() => setToggleCameraSignal((s) => s + 1)}
          onToggleInspect={() => setToggleInspectSignal((s) => s + 1)}
          onSendSignal={() => {
            multiplayerClient.sendSignalPing('Necesito apoyo con el farol aquí', 0, 0);
            showToast('Señal enviada a tu compañero.');
          }}
          onEquipWeapon={handleEquipWeapon}
          onUsePotion={handleUsePotion}
          onOpenInventory={() => {
            setQuestOpen(false);
            setInventoryOpen(true);
          }}
          onOpenQuests={() => {
            setInventoryOpen(false);
            setChallengeOpen(false);
            setQuestOpen(true);
          }}
          onOpenChallenges={() => {
            setInventoryOpen(false);
            setQuestOpen(false);
            setPendingChallengeMode('none');
            setPendingChallengeProp(null);
            setPendingPuzzleContainer(null);
            setChallengeContextTitle(undefined);
            setChallengeAllowSwitch(true);
            setChallengeOpen(true);
          }}
          onOpenDiary={() => {
            setActiveClue(null);
            setDiaryOpen(true);
          }}
          onTravelZone={handleFastTravelZone}
          onSelectChapter={handleSelectChapter}
          onNextTrack={handleNextTrack}
          onOpenMusic={() => setMusicOpen(true)}
          onOpenGdd={() => setGddOpen(true)}
          onPause={() => {
            setElapsedSeconds((Date.now() - chapterStartTimeRef.current) / 1000);
            setStatusOutcome('paused');
            setGameState('paused');
          }}
        />
      )}

      {(gameState === 'paused' || gameState === 'gameover') && (
        <StatusModal
          mode={statusOutcome}
          chapter={currentChapter}
          cluesFound={cluesFoundInChapter}
          elapsedSeconds={elapsedSeconds}
          defeatCause={defeatCause}
          rpgLevel={rpgSave.level}
          rpgGold={rpgSave.gold}
          zonesUnlockedCount={rpgSave.unlockedZones.length}
          totalIllustrationsFound={rpgSave.collectedClues.length}
          onResume={statusOutcome === 'paused' ? () => setGameState('playing') : undefined}
          onNextChapter={statusOutcome === 'victory' ? handleNextChapter : undefined}
          onRestartChapter={handleRestartChapter}
          onReturnTitle={() => {
            multiplayerClient.disconnect();
            setRoom(null);
            setGameState('title');
          }}
        />
      )}

      <InventoryModal
        open={inventoryOpen}
        save={rpgSave}
        onClose={() => setInventoryOpen(false)}
        onEquipWeapon={handleEquipWeapon}
        onUsePotion={handleUsePotion}
        onToggleRelic={handleToggleRelic}
        onUpgradeSkill={handleUpgradeSkill}
      />

      <QuestModal
        open={questOpen}
        save={rpgSave}
        currentZoneId={currentZoneId}
        currentChapterIndex={chapterIndex}
        solvedPuzzles={solvedPuzzles}
        onClose={() => setQuestOpen(false)}
        onTravelZone={handleFastTravelZone}
        onSelectChapter={handleSelectChapter}
        onOpenChapterPuzzle={(targetChapterIdx) => {
          if (targetChapterIdx !== chapterIndex) {
            setChapterIndex(targetChapterIdx);
          }
          setDiaryPuzzleArt(null);
          setDiaryPuzzleClue(null);
          setPendingPuzzleContainer(null);
          setPendingChallengeProp(null);
          setPuzzleOpen(true);
        }}
        onLaunchChallenge={(kind) => {
          setPendingChallengeMode('none');
          setPendingChallengeProp(null);
          setPendingPuzzleContainer(null);
          setChallengeKind(kind);
          setChallengeContextTitle(undefined);
          setChallengeAllowSwitch(true);
          setChallengeOpen(true);
        }}
      />

      <MusicDrawer
        open={musicOpen}
        tracks={audioTracks}
        activeTrackId={activeTrackId}
        isPlaying={musicPlaying}
        awaitingGesture={awaitingAudioGesture}
        audioError={audioError}
        isMuted={isMuted}
        volume={volume}
        applauseCount={applauseCount}
        tributeNotes={tributeNotes}
        onClose={() => setMusicOpen(false)}
        onTogglePlay={() => {
          gothicAudio.toggleMusic();
          refreshAudioState();
        }}
        onNextTrack={handleNextTrack}
        onToggleMute={() => {
          gothicAudio.toggleMute();
          refreshAudioState();
        }}
        onVolumeChange={(v) => {
          if (v > 0 && isMuted) {
            gothicAudio.setMuted(false);
          }
          gothicAudio.setVolume(v);
          refreshAudioState();
        }}
        onSelectTrack={(id) => {
          gothicAudio.selectTrack(id, true, true);
          refreshAudioState();
        }}
        onAddCustomFiles={(files) => {
          Array.from(files).forEach((f) => gothicAudio.addCustomTrack(f));
          refreshAudioState();
        }}
        onRemoveTrack={(id) => {
          gothicAudio.removeCustomTrack(id);
          refreshAudioState();
        }}
        onApplause={() => {
          setApplauseCount((prev) => {
            const next = prev + 1;
            try {
              localStorage.setItem('nocturnal_order_applause', String(next));
            } catch {
              // ignore storage quota errors
            }
            return next;
          });
          showToast('¡Aplauso enviado a The Nocturnal Order! Gracias por apoyar su música.');
        }}
        onSubmitTribute={(note) => {
          setTributeNotes((prev) => {
            const next = [note, ...prev].slice(0, 6);
            try {
              localStorage.setItem('nocturnal_order_tributes', JSON.stringify(next));
            } catch {
              // ignore storage quota errors
            }
            return next;
          });
          showToast('Tu dedicatoria para The Nocturnal Order ha sido guardada.');
        }}
      />

      <OnlineLobbyModal
        open={onlineOpen}
        room={room}
        connectionStatus={connectionStatus}
        errorMsg={netError}
        onClose={() => setOnlineOpen(false)}
        onCreateRoom={(name, role) => {
          setNetError(null);
          multiplayerClient.createRoom(name, role).catch((err) => {
            setNetError(err instanceof Error ? err.message : 'Error de conexión');
          });
        }}
        onJoinRoom={(code, name) => {
          setNetError(null);
          multiplayerClient.joinRoom(code, name).catch((err) => {
            setNetError(err instanceof Error ? err.message : 'Error de conexión');
          });
        }}
        onEnterGame={() => {
          setOnlineOpen(false);
          setMode('coop_online');
          setCurrentZoneId('castle_dracula');
          setResetSignal((s) => s + 1);
          chapterStartTimeRef.current = Date.now();
          gothicAudio.syncChapterTrack(chapterIndex);
          gothicAudio.startMusic();
          refreshAudioState();
          setGameState('playing');
        }}
      />

      <DiaryModal
        open={diaryOpen || Boolean(activeClue)}
        chapter={currentChapter}
        initialClue={activeClue}
        collectedClues={collectedClues}
        claimedBonusClues={claimedBonusClues}
        onClaimBonus={handleClaimDiaryBonus}
        onOpenJigsaw={(art, clue) => {
          setDiaryOpen(false);
          setActiveClue(null);
          setPendingPuzzleContainer(null);
          setPendingChallengeProp(null);
          setDiaryPuzzleArt(art);
          setDiaryPuzzleClue(clue || null);
          setPuzzleOpen(true);
        }}
        onClose={() => {
          setDiaryOpen(false);
          setActiveClue(null);
        }}
      />

      <PuzzleModal
        open={puzzleOpen}
        chapterIndex={pendingPuzzleContainer ? 0 : chapterIndex}
        puzzle={pendingPuzzleContainer ? CHEST_PUZZLE : currentChapter.puzzle}
        customArtwork={diaryPuzzleArt}
        clue={diaryPuzzleClue || (pendingPuzzleContainer ? null : currentChapter.clues[0] || null)}
        clueDiscovered={
          Boolean(pendingPuzzleContainer) ||
          currentChapter.clues.some((c) => collectedClues.includes(c.id))
        }
        onClose={() => {
          setPuzzleOpen(false);
          setDiaryPuzzleArt(null);
          setDiaryPuzzleClue(null);
          setPendingPuzzleContainer(null);
        }}
        onSolved={handlePuzzleSolved}
      />

      <ChallengeModal
        open={challengeOpen}
        kind={challengeKind}
        contextTitle={challengeContextTitle}
        allowSwitch={challengeAllowSwitch}
        isOnline={mode === 'coop_online' && Boolean(room)}
        localPlayerId={multiplayerClient.getPlayerId()}
        players={remotePlayers}
        activeOnlineChallenge={activeOnlineChallenge}
        onSelectKind={(nextKind) => setChallengeKind(nextKind)}
        onLaunchOnlineChallenge={(targetKind, duelMode) => {
          multiplayerClient.sendStartChallenge(targetKind, duelMode);
          showToast(
            duelMode === 'versus'
              ? 'Duelo Online enviado a tu compañero…'
              : 'Reto Cooperativo enviado a tu compañero…',
          );
        }}
        onSendOnlineProgress={(payload) => {
          multiplayerClient.sendChallengeProgress(payload);
        }}
        onClose={() => {
          setChallengeOpen(false);
          setPendingChallengeMode('none');
          setPendingChallengeProp(null);
          setPendingPuzzleContainer(null);
          if (activeOnlineChallenge) {
            multiplayerClient.sendCloseChallenge();
            setActiveOnlineChallenge(null);
          }
        }}
        onFailPenalty={() => {
          gothicAudio.playTrapTrigger();
          setPotionEffectSignal((prev) => ({
            id: 'challenge_fail',
            seq: (prev?.seq || 0) + 1,
            heal: -8,
          }));
        }}
        onComplete={({ kind, perfect }) => {
          const meta = CHALLENGE_META[kind];
          const goldReward = meta.rewardGold + (perfect ? meta.perfectGoldBonus : 0);
          setChallengeOpen(false);
          gothicAudio.playAltarActivate();

          if (pendingChallengeMode === 'container' && pendingPuzzleContainer) {
            const target = pendingPuzzleContainer;
            setPendingPuzzleContainer(null);
            setPendingChallengeMode('none');
            applyRpgMutation((prev) =>
              grantXpAndGold(
                { ...prev, puzzlesSolvedCount: prev.puzzlesSolvedCount + 1 },
                meta.rewardXp,
                goldReward,
              ),
            );
            awardContainerOutcome(target);
            return;
          }

          if (pendingChallengeMode === 'prop' && pendingChallengeProp) {
            const targetProp = pendingChallengeProp;
            setPendingChallengeProp(null);
            setPendingChallengeMode('none');
            applyRpgMutation((prev) =>
              grantXpAndGold(
                { ...prev, puzzlesSolvedCount: prev.puzzlesSolvedCount + 1 },
                meta.rewardXp,
                goldReward,
              ),
            );
            finalizePropTrigger(targetProp);
            return;
          }

          if (pendingChallengeMode === 'chapter') {
            setPendingChallengeMode('none');
            handlePuzzleSolved();
            return;
          }

          // Practice / direct challenge mode from HUD or Crónica de Leyendas
          setPendingChallengeMode('none');
          applyRpgMutation((prev) =>
            grantXpAndGold(
              { ...prev, puzzlesSolvedCount: prev.puzzlesSolvedCount + 1 },
              meta.rewardXp,
              goldReward,
            ),
          );
          showDiscovery({
            title: perfect ? `¡${meta.title} Impecable!` : `${meta.title} Superado`,
            subtitle: 'Superaste una prueba real de destreza y reflejos de la Orden.',
            xp: meta.rewardXp,
            gold: goldReward,
          });
        }}
      />

      <GddModal open={gddOpen} onClose={() => setGddOpen(false)} />
    </main>
  );
}
