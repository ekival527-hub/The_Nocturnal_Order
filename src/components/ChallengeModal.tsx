import React, { useEffect, useRef, useState } from 'react';
import {
  Anchor,
  Award,
  Clock,
  Compass,
  Crown,
  Flame,
  Flower2,
  Hammer,
  Heart,
  Moon,
  Play,
  RotateCcw,
  Shield,
  ShieldAlert,
  Skull,
  Sparkles,
  Swords,
  Trophy,
  Users,
  Wine,
  X,
  Zap,
} from 'lucide-react';
import {
  CHALLENGE_META,
  CHALLENGE_ORDER,
  COFFIN_COUNT,
  COFFIN_GOAL_HITS,
  COFFIN_TIME_SEC,
  ChallengeKind,
  ChallengeMode,
  CoffinSpawn,
  DEMETER_BAT_COUNT,
  DEMETER_RELIC_COUNT,
  DemeterCrate,
  TAROT_MAX_MISSES,
  TRIQUI_MAX_LOSSES,
  TarotCard,
  TarotSymbolId,
  TriquiCell,
  checkTriquiWinner,
  coffinHitReward,
  createSeededRng,
  generateDemeterCargo,
  generateTarotDeck,
  pickIgorTriquiMove,
  pickNextCoffinSpawn,
  recalculateCrateHints,
} from '../game/challenges';
import { NetActiveChallenge, RemotePlayerState } from '../net/multiplayerClient';

interface ChallengeModalProps {
  open: boolean;
  kind: ChallengeKind;
  contextTitle?: string;
  allowSwitch?: boolean;
  isOnline?: boolean;
  localPlayerId?: string | null;
  players?: Record<string, RemotePlayerState>;
  activeOnlineChallenge?: NetActiveChallenge | null;
  onSelectKind?: (kind: ChallengeKind) => void;
  onLaunchOnlineChallenge?: (kind: ChallengeKind, mode: 'coop' | 'versus') => void;
  onSendOnlineProgress?: (payload: {
    progress: number;
    score: number;
    finished: boolean;
    perfect: boolean;
  }) => void;
  onClose: () => void;
  onComplete: (result: { kind: ChallengeKind; perfect: boolean; score: number }) => void;
  onFailPenalty?: () => void;
}

let audioCtxRef: AudioContext | null = null;
function playTone(freq: number, duration = 0.14, type: OscillatorType = 'triangle', gainVal = 0.12) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!audioCtxRef) audioCtxRef = new AudioCtx();
    const ctx = audioCtxRef;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    g.gain.setValueAtTime(gainVal, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch {
    // ignore audio errors in headless environments
  }
}

// ---------------------------------------------------------------------------
// 1. COFFIN HUNT ('lockpick') — Easy, Interactive 3×3 Whack-a-Vampire!
// ---------------------------------------------------------------------------
interface CoffinFlash {
  label: string;
  tone: 'crimson' | 'gold' | 'cyan';
  expiresAt: number;
}

const CoffinHuntGame: React.FC<{
  seed: number;
  onProgress: (progress: number, score: number) => void;
  onWin: (perfect: boolean, score: number) => void;
  onLose: () => void;
}> = ({ seed, onProgress, onWin, onLose }) => {
  const rngRef = useRef(createSeededRng(seed));
  const [hits, setHits] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [timeLeft, setTimeLeft] = useState(COFFIN_TIME_SEC);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [spawns, setSpawns] = useState<CoffinSpawn[]>(() => {
    const start = Date.now();
    const first = pickNextCoffinSpawn([], start, rngRef.current);
    const second = first
      ? pickNextCoffinSpawn([first.slot], start + 150, rngRef.current)
      : null;
    return [first, second].filter((s): s is CoffinSpawn => s !== null);
  });
  const [flashes, setFlashes] = useState<Record<number, CoffinFlash>>({});
  const [banner, setBanner] = useState<string>('¡Toca un ataúd abierto o pulsa su número 1–9!');
  const [done, setDone] = useState(false);

  const hitsRef = useRef(0);
  const scoreRef = useRef(0);
  const streakRef = useRef(0);
  const timeLeftRef = useRef(COFFIN_TIME_SEC);
  const doneRef = useRef(false);
  const spawnsRef = useRef<CoffinSpawn[]>(spawns);

  useEffect(() => {
    spawnsRef.current = spawns;
  }, [spawns]);

  // Smooth, low-stress 100ms tick for timers and gentle coffin spawns
  useEffect(() => {
    if (done) return;
    const interval = window.setInterval(() => {
      if (doneRef.current) return;
      const now = Date.now();
      setNowMs(now);

      // Update countdown clock
      const nextTime = Math.max(0, timeLeftRef.current - 0.1);
      timeLeftRef.current = nextTime;
      setTimeLeft(nextTime);
      if (nextTime <= 0) {
        doneRef.current = true;
        setDone(true);
        window.setTimeout(() => onLose(), 280);
        return;
      }

      // Remove expired coffins & gently keep 2–3 coffins open at all times
      const active = spawnsRef.current.filter((s) => s.expiresAt > now);
      let updated = active;
      const desiredCount = nextTime < 14 ? 3 : 2;
      if (updated.length < desiredCount) {
        const added = pickNextCoffinSpawn(
          updated.map((s) => s.slot),
          now,
          rngRef.current,
        );
        if (added) {
          updated = [...updated, added];
        }
      }
      if (
        updated.length !== spawnsRef.current.length ||
        updated.some((u, i) => spawnsRef.current[i]?.slot !== u.slot)
      ) {
        spawnsRef.current = updated;
        setSpawns(updated);
      }

      // Clear expired hit flashes
      setFlashes((prev) => {
        let changed = false;
        const copy: Record<number, CoffinFlash> = {};
        for (const [k, v] of Object.entries(prev)) {
          if (v.expiresAt > now) copy[Number(k)] = v;
          else changed = true;
        }
        return changed ? copy : prev;
      });
    }, 100);

    return () => window.clearInterval(interval);
  }, [done, onLose]);

  const strikeSlot = (slot: number) => {
    if (doneRef.current) return;
    const now = Date.now();
    const spawn = spawnsRef.current.find((s) => s.slot === slot && s.expiresAt > now);

    if (!spawn) {
      // Gentle feedback without punishing progress or losing time!
      streakRef.current = 0;
      setStreak(0);
      setBanner('Ese ataúd está cerrado — ¡espera a que brille!');
      setFlashes((prev) => ({
        ...prev,
        [slot]: { label: 'Cerrado', tone: 'crimson', expiresAt: now + 320 },
      }));
      playTone(185, 0.08, 'sine', 0.06);
      return;
    }

    const reward = coffinHitReward(spawn.kind);
    const nextStreak = streakRef.current + 1;
    streakRef.current = nextStreak;
    setStreak(nextStreak);

    const nextHits = Math.min(COFFIN_GOAL_HITS, hitsRef.current + reward.hits);
    hitsRef.current = nextHits;
    setHits(nextHits);

    const comboBonus = Math.min(60, (nextStreak - 1) * 15);
    const nextScore = scoreRef.current + reward.points + comboBonus;
    scoreRef.current = nextScore;
    setScore(nextScore);

    if (reward.bonusSec > 0) {
      timeLeftRef.current = Math.min(45, timeLeftRef.current + reward.bonusSec);
      setTimeLeft(timeLeftRef.current);
    }

    const tone: CoffinFlash['tone'] =
      spawn.kind === 'golden' ? 'gold' : spawn.kind === 'clock' ? 'cyan' : 'crimson';
    setFlashes((prev) => ({
      ...prev,
      [slot]: {
        label: nextStreak >= 3 ? `${reward.label} ×${nextStreak}` : reward.label,
        tone,
        expiresAt: now + 480,
      },
    }));
    setBanner(
      spawn.kind === 'golden'
        ? '¡Estaca Dorada! +2 impactos'
        : spawn.kind === 'clock'
          ? '¡Reloj de Plata! +4 segundos extra'
          : nextStreak >= 3
            ? `¡Racha ×${nextStreak}! Sigue así`
            : '¡Buen golpe! Sigue clavando estacas',
    );

    playTone(
      spawn.kind === 'golden' ? 880 : spawn.kind === 'clock' ? 740 : 480 + Math.min(260, nextStreak * 45),
      0.13,
      'triangle',
      0.15,
    );

    // Immediately replace hit coffin so the player always has lively targets
    const remaining = spawnsRef.current.filter((s) => s.slot !== slot && s.expiresAt > now);
    const replacement =
      remaining.length < 2
        ? pickNextCoffinSpawn(
            [slot, ...remaining.map((s) => s.slot)],
            now,
            rngRef.current,
          )
        : null;
    const nextSpawns = replacement ? [...remaining, replacement] : remaining;
    spawnsRef.current = nextSpawns;
    setSpawns(nextSpawns);

    onProgress(Math.round((nextHits / COFFIN_GOAL_HITS) * 100), nextScore);

    if (nextHits >= COFFIN_GOAL_HITS) {
      doneRef.current = true;
      setDone(true);
      playTone(988, 0.28, 'sine', 0.16);
      window.setTimeout(
        () => onWin(timeLeftRef.current >= 14, nextScore + Math.round(timeLeftRef.current * 10)),
        320,
      );
    }
  };

  // Optional keyboard play: keys 1–9 strike coffins directly (capture phase avoids hotbar bleed)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (doneRef.current) return;
      if (e.key >= '1' && e.key <= '9') {
        e.preventDefault();
        e.stopPropagation();
        strikeSlot(Number(e.key) - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const progressPct = Math.round((hits / COFFIN_GOAL_HITS) * 100);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between text-xs font-mono-tabular">
        <span className="inline-flex items-center gap-1.5 font-semibold text-[#ff9aa4]">
          <Hammer className="h-3.5 w-3.5" />
          <span>Impactos: {hits}/{COFFIN_GOAL_HITS}</span>
        </span>
        <span className="text-[#f5cf87]">
          {streak >= 2 ? `Racha ×${streak} · ` : ''}Puntos: {score}
        </span>
        <span className={timeLeft < 8 ? 'font-bold text-[#ff6b78]' : 'text-[#72d4ff]'}>
          Tiempo: {Math.ceil(timeLeft)}s
        </span>
      </div>

      {/* Progress bar */}
      <div className="h-2 w-full overflow-hidden rounded bg-black/50">
        <div
          className="h-full bg-gradient-to-r from-[#b83240] via-[#f5cf87] to-[#63f2cf] transition-all duration-150"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className="rounded border border-[#d4af72]/35 bg-[#1b141a] px-3 py-1.5 text-center text-xs font-medium text-[#f7e7cc]">
        {banner}
      </div>

      {/* 3×3 Stationary Gothic Coffins */}
      <div className="grid grid-cols-3 gap-2.5 rounded border-2 border-[#b08d57]/55 bg-[radial-gradient(circle_at_50%_15%,#2b1b29_0%,#110d14_75%)] p-3">
        {Array.from({ length: COFFIN_COUNT }, (_, slot) => {
          const spawn = spawns.find((s) => s.slot === slot);
          const flash = flashes[slot];
          const remainingFrac = spawn
            ? Math.max(0, Math.min(1, (spawn.expiresAt - nowMs) / spawn.durationMs))
            : 0;
          const isGolden = spawn?.kind === 'golden';
          const isClock = spawn?.kind === 'clock';

          return (
            <button
              key={slot}
              type="button"
              data-testid={`coffin-slot-${slot}`}
              data-occupied={spawn ? spawn.kind : 'empty'}
              onPointerDown={(e) => {
                e.preventDefault();
                strikeSlot(slot);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  strikeSlot(slot);
                }
              }}
              className={`relative flex h-24 select-none flex-col items-center justify-center overflow-hidden rounded border-2 transition-all duration-100 active:scale-95 ${
                spawn
                  ? isGolden
                    ? 'scale-[1.03] border-[#ffe28a] bg-[#593c0f] text-[#fff2c2] shadow-[0_0_24px_rgba(255,209,102,0.75)]'
                    : isClock
                      ? 'scale-[1.03] border-[#72d4ff] bg-[#12364a] text-[#dff4ff] shadow-[0_0_20px_rgba(114,212,255,0.6)]'
                      : 'scale-[1.03] border-[#ff707c] bg-[#5a1620] text-[#ffe1e4] shadow-[0_0_22px_rgba(239,93,103,0.65)]'
                  : 'border-[#54402f] bg-[#1d1614] text-[#8c7866] hover:border-[#7d6247]'
              }`}
              aria-label={
                spawn
                  ? `Ataúd ${slot + 1} abierto: ${isGolden ? 'Drácula dorado' : isClock ? 'Reloj extra' : 'Vampiro'}`
                  : `Ataúd ${slot + 1} cerrado`
              }
            >
              <span className="absolute left-1.5 top-1 font-mono-tabular text-[10px] font-bold opacity-75">
                {slot + 1}
              </span>

              {flash ? (
                <span
                  className={`px-1 text-center text-xs font-extrabold ${
                    flash.tone === 'gold'
                      ? 'text-[#ffe28a]'
                      : flash.tone === 'cyan'
                        ? 'text-[#8ce2ff]'
                        : 'text-[#ffd1d6]'
                  }`}
                >
                  {flash.label}
                </span>
              ) : spawn ? (
                <>
                  {isGolden ? (
                    <Crown className="h-8 w-8 animate-pulse text-[#ffe28a]" />
                  ) : isClock ? (
                    <Clock className="h-8 w-8 animate-pulse text-[#8ce2ff]" />
                  ) : (
                    <Flame className="h-8 w-8 text-[#ff8f99]" />
                  )}
                  <span className="mt-1 text-[11px] font-bold tracking-wide">
                    {isGolden ? 'DORADO +2' : isClock ? 'RELOJ +4s' : '¡CLAVA! +1'}
                  </span>
                  <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-black/45">
                    <div
                      className={`h-full transition-all duration-100 ${
                        isGolden ? 'bg-[#ffe28a]' : isClock ? 'bg-[#72d4ff]' : 'bg-[#ff707c]'
                      }`}
                      style={{ width: `${Math.round(remainingFrac * 100)}%` }}
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="h-7 w-4 rounded-t-sm border border-[#6e553e] bg-[#2a1f1a]/80" />
                  <span className="mt-1 text-[10px] uppercase tracking-wider opacity-55">
                    Cerrado
                  </span>
                </>
              )}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-4 text-[11px] text-[#b5ada0]">
        <span className="text-[#ff9aa4]">● Vampiro = +1</span>
        <span className="text-[#ffe28a]">● Dorado = +2</span>
        <span className="text-[#72d4ff]">● Reloj = +4s extra</span>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 2. FRANKENSTEIN TRIQUI ('coils') — Classic 3-in-a-row vs friendly Igor!
// ---------------------------------------------------------------------------
const EMPTY_TRIQUI: TriquiCell[] = [null, null, null, null, null, null, null, null, null];

const FrankensteinTriquiGame: React.FC<{
  seed: number;
  onProgress: (progress: number, score: number) => void;
  onWin: (perfect: boolean, score: number) => void;
  onLose: () => void;
}> = ({ seed, onProgress, onWin, onLose }) => {
  const rngRef = useRef(createSeededRng(seed));
  const [board, setBoard] = useState<TriquiCell[]>([...EMPTY_TRIQUI]);
  const [turn, setTurn] = useState<'player' | 'igor'>('player');
  const [roundEnd, setRoundEnd] = useState<'none' | 'win' | 'draw' | 'loss'>('none');
  const [winLine, setWinLine] = useState<readonly [number, number, number] | null>(null);
  const [losses, setLosses] = useState(0);
  const [draws, setDraws] = useState(0);
  const [statusMsg, setStatusMsg] = useState(
    'Tu turno: toca cualquier casilla vacía para poner tu Rayo (⚡).',
  );
  const doneRef = useRef(false);
  const igorTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (igorTimerRef.current !== null) {
        window.clearTimeout(igorTimerRef.current);
      }
    };
  }, []);

  const resetRound = () => {
    if (doneRef.current) return;
    if (igorTimerRef.current !== null) {
      window.clearTimeout(igorTimerRef.current);
      igorTimerRef.current = null;
    }
    setBoard([...EMPTY_TRIQUI]);
    setTurn('player');
    setRoundEnd('none');
    setWinLine(null);
    setStatusMsg('Nueva ronda: ¡toca una casilla y haz 3 rayos en línea!');
  };

  const handleCellClick = (index: number) => {
    if (doneRef.current || roundEnd !== 'none' || turn !== 'player') return;
    if (board[index] !== null) return;

    const nextBoard = [...board];
    nextBoard[index] = 'X';
    setBoard(nextBoard);
    playTone(580, 0.1, 'triangle', 0.14);

    const playerMarks = nextBoard.filter((c) => c === 'X').length;
    onProgress(Math.min(80, playerMarks * 25), playerMarks * 80);

    const outcome = checkTriquiWinner(nextBoard);
    if (outcome.winner === 'X') {
      doneRef.current = true;
      setWinLine(outcome.line);
      setRoundEnd('win');
      const finalScore = 300 + (TRIQUI_MAX_LOSSES - losses) * 100 - draws * 15;
      setStatusMsg('¡Ganaste! Hiciste 3 rayos en línea.');
      playTone(988, 0.25, 'sine', 0.16);
      onProgress(100, finalScore);
      window.setTimeout(() => onWin(losses === 0, finalScore), 520);
      return;
    }

    if (outcome.winner === 'draw') {
      setDraws((d) => d + 1);
      setRoundEnd('draw');
      setStatusMsg('¡Empate! Ninguno perdió — pulsa "Otra ronda" para ganar.');
      playTone(420, 0.14, 'sine', 0.1);
      return;
    }

    // Friendly Igor responds quickly after 380ms
    setTurn('igor');
    setStatusMsg('Igor está pensando su jugada…');
    igorTimerRef.current = window.setTimeout(() => {
      igorTimerRef.current = null;
      if (doneRef.current) return;
      const igorIdx = pickIgorTriquiMove(nextBoard, rngRef.current);
      if (igorIdx < 0) return;

      const afterIgor = [...nextBoard];
      afterIgor[igorIdx] = 'O';
      setBoard(afterIgor);
      playTone(260, 0.1, 'sine', 0.1);

      const igorOutcome = checkTriquiWinner(afterIgor);
      if (igorOutcome.winner === 'O') {
        const nextLosses = losses + 1;
        setLosses(nextLosses);
        setWinLine(igorOutcome.line);
        setRoundEnd('loss');
        playTone(175, 0.2, 'sawtooth', 0.12);
        if (nextLosses >= TRIQUI_MAX_LOSSES) {
          doneRef.current = true;
          setStatusMsg('Igor ganó las 3 rondas. ¡Pulsa reintentar cuando quieras!');
          window.setTimeout(() => onLose(), 650);
        } else {
          setStatusMsg(
            `Igor ganó esta ronda. Te quedan ${TRIQUI_MAX_LOSSES - nextLosses} oportunidades — ¡tú puedes!`,
          );
        }
        return;
      }

      if (igorOutcome.winner === 'draw') {
        setDraws((d) => d + 1);
        setRoundEnd('draw');
        setStatusMsg('¡Empate! Pulsa "Otra ronda" para intentar ganar.');
        return;
      }

      setTurn('player');
      setStatusMsg('Tu turno: toca una casilla para completar 3 rayos (⚡).');
    }, 380);
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between text-xs font-mono-tabular">
        <span className="inline-flex items-center gap-1.5 font-semibold text-[#63f2cf]">
          <Zap className="h-3.5 w-3.5" />
          <span>Tú (Rayo)</span>
        </span>
        <span className="inline-flex items-center gap-1 text-[#d8b4fe]">
          <Skull className="h-3.5 w-3.5" />
          <span>Igor (Calavera)</span>
        </span>
        <span className="inline-flex items-center gap-0.5 text-[#a78bfa]" title="Oportunidades restantes">
          {Array.from({ length: TRIQUI_MAX_LOSSES }, (_, i) => (
            <Shield
              key={i}
              className={`h-4 w-4 ${i < TRIQUI_MAX_LOSSES - losses ? 'fill-[#8b5cf6] text-[#c4b5fd]' : 'text-white/20'}`}
            />
          ))}
        </span>
      </div>

      <div
        data-testid="triqui-status"
        className="rounded border border-[#8b5cf6]/45 bg-[#120e24] px-3 py-1.5 text-center text-xs font-medium text-[#e4d9ff]"
      >
        {statusMsg}
      </div>

      {/* Classic 3×3 Triqui Board — Big, crystal-clear buttons */}
      <div
        data-testid="triqui-board"
        className="mx-auto grid w-full max-w-[276px] grid-cols-3 gap-2.5 rounded-lg border-2 border-[#a78bfa]/60 bg-[#0b0a18] p-3 shadow-[0_0_26px_rgba(139,92,246,0.22)]"
      >
        {board.map((cell, idx) => {
          const isWinCell = winLine?.includes(idx) ?? false;
          const isPlayable = cell === null && turn === 'player' && roundEnd === 'none';

          return (
            <button
              key={idx}
              type="button"
              data-testid={`triqui-cell-${idx}`}
              disabled={!isPlayable}
              onClick={() => handleCellClick(idx)}
              className={`flex aspect-square items-center justify-center rounded-md border-2 transition-all ${
                isWinCell && cell === 'X'
                  ? 'border-[#63f2cf] bg-[#164b42] shadow-[0_0_18px_rgba(99,242,207,0.7)]'
                  : isWinCell && cell === 'O'
                    ? 'border-[#e879f9] bg-[#4a1c5c] shadow-[0_0_18px_rgba(232,121,249,0.65)]'
                    : cell === 'X'
                      ? 'border-[#63f2cf]/75 bg-[#112e2b]'
                      : cell === 'O'
                        ? 'border-[#c084fc]/70 bg-[#27153d]'
                        : isPlayable
                          ? 'border-white/20 bg-[#17152a] hover:border-[#63f2cf]/70 hover:bg-[#1e273a] active:scale-95 cursor-pointer'
                          : 'border-white/10 bg-[#131222] opacity-80'
              }`}
            >
              {cell === 'X' ? (
                <Zap className="h-10 w-10 fill-[#63f2cf] text-[#cafff2]" />
              ) : cell === 'O' ? (
                <Skull className="h-9 w-9 text-[#e879f9]" />
              ) : (
                <span className="text-[10px] font-mono-tabular text-white/20">{idx + 1}</span>
              )}
            </button>
          );
        })}
      </div>

      {(roundEnd === 'draw' || (roundEnd === 'loss' && losses < TRIQUI_MAX_LOSSES)) && (
        <div className="flex justify-center">
          <button
            type="button"
            data-testid="triqui-rematch-btn"
            onClick={resetRound}
            className="inline-flex items-center gap-1.5 rounded border border-[#63f2cf]/75 bg-[#133833] px-4 py-2 text-xs font-semibold text-[#cafff2] transition-colors hover:bg-[#1c524a]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Otra ronda</span>
          </button>
        </div>
      )}

      <div className="text-center text-[11px] text-[#b5ada0]">
        Haz <strong className="text-[#63f2cf]">3 rayos</strong> en fila, columna o diagonal para ganar.
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 3. DEMETER CARGO RADAR — 4×4 Crates (Find 3 Relics, avoid 3 Bats)
// ---------------------------------------------------------------------------
const DemeterCargoGame: React.FC<{
  seed: number;
  onProgress: (progress: number, score: number) => void;
  onWin: (perfect: boolean, score: number) => void;
  onLose: () => void;
}> = ({ seed, onProgress, onWin, onLose }) => {
  const [crates, setCrates] = useState<DemeterCrate[]>(() => generateDemeterCargo(seed));
  const [relicsFound, setRelicsFound] = useState(0);
  const [hearts, setHearts] = useState(3);
  const [statusMsg, setStatusMsg] = useState('Abre una caja para activar el radar de plata.');
  const [done, setDone] = useState(false);

  const openCrate = (idx: number) => {
    if (done) return;
    const target = crates[idx];
    if (!target || target.revealed) return;

    let updated = crates.map((c, i) => (i === idx ? { ...c, revealed: true } : c));
    if (target.content === 'relic') {
      playTone(720 + relicsFound * 90, 0.2, 'triangle', 0.16);
      updated = recalculateCrateHints(updated);
      setCrates(updated);
      const nextRelics = relicsFound + 1;
      setRelicsFound(nextRelics);
      const score = nextRelics * 140 + hearts * 50;
      onProgress(Math.round((nextRelics / DEMETER_RELIC_COUNT) * 100), score);

      if (nextRelics >= DEMETER_RELIC_COUNT) {
        setDone(true);
        setStatusMsg('¡Rescataste las 3 Reliquias del Demeter!');
        playTone(960, 0.3, 'sine', 0.16);
        window.setTimeout(() => onWin(hearts === 3, score), 420);
      } else {
        setStatusMsg(
          `¡Reliquia encontrada! Faltan ${DEMETER_RELIC_COUNT - nextRelics}. El radar se actualizó.`,
        );
      }
    } else if (target.content === 'bat') {
      playTone(130, 0.28, 'sawtooth', 0.16);
      setCrates(updated);
      const nextHearts = Math.max(0, hearts - 1);
      setHearts(nextHearts);
      if (nextHearts <= 0) {
        setDone(true);
        setStatusMsg('Demasiados murciélagos despertaron en la bodega…');
        window.setTimeout(() => onLose(), 450);
      } else {
        setStatusMsg(`¡Murciélago de Drácula! Pierdes 1 vida (te quedan ${nextHearts}).`);
      }
    } else {
      playTone(360 + Math.max(0, 4 - target.nearestRelicDist) * 70, 0.12, 'sine', 0.12);
      setCrates(updated);
      setStatusMsg(
        target.nearestRelicDist === 1
          ? '¡RADAR AL ROJO VIVO! Hay una reliquia en una caja vecina.'
          : target.nearestRelicDist === 2
            ? 'Radar tibio: la reliquia más cercana está a 2 saltos.'
            : 'Radar frío: busca más lejos en la cubierta.',
      );
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between text-xs font-mono-tabular">
        <span className="inline-flex items-center gap-1.5 text-[#72d4ff]">
          <Anchor className="h-3.5 w-3.5" />
          <span>Reliquias: {relicsFound}/{DEMETER_RELIC_COUNT}</span>
        </span>
        <span className="text-[11px] text-[#b5ada0]">Ocultos: {DEMETER_BAT_COUNT} murciélagos</span>
        <span className="flex items-center gap-0.5">
          {[0, 1, 2].map((i) => (
            <Heart
              key={i}
              className={`h-4 w-4 ${i < hearts ? 'fill-[#ef5d67] text-[#ef5d67]' : 'text-white/20'}`}
            />
          ))}
        </span>
      </div>

      <div className="rounded border border-[#5cc4ff]/35 bg-[#0f1d2e] px-3 py-1.5 text-center text-xs font-medium text-[#d2ecff]">
        {statusMsg}
      </div>

      <div className="grid grid-cols-4 gap-2 rounded border border-[#6e5236]/55 bg-[#120f0c] p-2.5">
        {crates.map((crate) => {
          const isRevealed = crate.revealed;
          const isHot = crate.content === 'empty' && crate.nearestRelicDist === 1;
          const isWarm = crate.content === 'empty' && crate.nearestRelicDist === 2;
          return (
            <button
              key={crate.index}
              type="button"
              data-testid={`demeter-crate-${crate.index}`}
              disabled={isRevealed || done}
              onClick={() => openCrate(crate.index)}
              className={`flex h-16 flex-col items-center justify-center rounded border-2 text-center transition-all ${
                !isRevealed
                  ? 'border-[#8a653f] bg-[#2a1e13] text-[#e6c9a2] hover:border-[#f5cf87] hover:bg-[#382718]'
                  : crate.content === 'relic'
                    ? 'border-[#63f2cf] bg-[#123830] text-[#9ffae4] shadow-[0_0_16px_rgba(99,242,207,0.4)]'
                    : crate.content === 'bat'
                      ? 'border-[#ef5d67] bg-[#3d131a] text-[#ffb4ba]'
                      : isHot
                        ? 'border-[#f5cf87] bg-[#362611] text-[#ffe29e]'
                        : isWarm
                          ? 'border-[#60a5fa]/65 bg-[#132236] text-[#bfdbfe]'
                          : 'border-white/15 bg-[#161922] text-[#98a0b0]'
              }`}
            >
              {!isRevealed ? (
                <>
                  <Compass className="h-4 w-4 text-[#d4af72]" />
                  <span className="mt-0.5 text-[9px] font-mono-tabular uppercase tracking-wide">
                    Caja {crate.index + 1}
                  </span>
                </>
              ) : crate.content === 'relic' ? (
                <>
                  <Sparkles className="h-5 w-5" />
                  <span className="text-[9px] font-bold uppercase">¡Reliquia!</span>
                </>
              ) : crate.content === 'bat' ? (
                <>
                  <Flame className="h-5 w-5" />
                  <span className="text-[9px] font-bold uppercase">Murciélago</span>
                </>
              ) : (
                <span className="px-1 text-[10px] font-bold leading-tight">{crate.hintLabel}</span>
              )}
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-center gap-4 text-[10px] text-[#b5ada0]">
        <span className="text-[#ffe29e]">● ¡Al lado! = 1 casilla</span>
        <span className="text-[#bfdbfe]">● Tibio = 2 casillas</span>
        <span className="text-[#98a0b0]">● Frío = lejos</span>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 4. BRIDES TAROT — 4×3 Gothic Memory Match (6 Pairs, opening peek!)
// ---------------------------------------------------------------------------
function renderTarotIcon(symbol: TarotSymbolId) {
  switch (symbol) {
    case 'rose':
      return <Flower2 className="h-6 w-6 text-[#ff6b81]" />;
    case 'chalice':
      return <Wine className="h-6 w-6 text-[#f5cf87]" />;
    case 'bat':
      return <Flame className="h-6 w-6 text-[#b388ff]" />;
    case 'moon':
      return <Moon className="h-6 w-6 text-[#72d4ff]" />;
    case 'stake':
      return <Swords className="h-6 w-6 text-[#63f2cf]" />;
    case 'crown':
      return <Crown className="h-6 w-6 text-[#ffd166]" />;
  }
}

const BridesTarotGame: React.FC<{
  seed: number;
  onProgress: (progress: number, score: number) => void;
  onWin: (perfect: boolean, score: number) => void;
  onLose: () => void;
}> = ({ seed, onProgress, onWin, onLose }) => {
  const [deck, setDeck] = useState<TarotCard[]>(() => generateTarotDeck(seed));
  const [peeking, setPeeking] = useState(true);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [matchedPairs, setMatchedPairs] = useState(0);
  const [misses, setMisses] = useState(0);
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(() => setPeeking(false), 1800);
    return () => window.clearTimeout(t);
  }, [seed]);

  const flipCard = (cardId: number) => {
    if (peeking || locked) return;
    const card = deck.find((c) => c.id === cardId);
    if (!card || card.matched || selectedIds.includes(cardId)) return;

    playTone(460, 0.08, 'triangle', 0.1);
    const nextSelected = [...selectedIds, cardId];
    setSelectedIds(nextSelected);

    if (nextSelected.length === 2) {
      setLocked(true);
      const first = deck.find((c) => c.id === nextSelected[0])!;
      const second = card;
      if (first.symbol === second.symbol) {
        playTone(720 + matchedPairs * 55, 0.2, 'sine', 0.15);
        window.setTimeout(() => {
          setDeck((prev) =>
            prev.map((c) =>
              c.id === first.id || c.id === second.id ? { ...c, matched: true } : c,
            ),
          );
          setSelectedIds([]);
          setLocked(false);
          const nextPairs = matchedPairs + 1;
          setMatchedPairs(nextPairs);
          const score = Math.max(100, nextPairs * 75 - misses * 18);
          onProgress(Math.round((nextPairs / 6) * 100), score);
          if (nextPairs >= 6) {
            playTone(988, 0.3, 'sine', 0.16);
            window.setTimeout(() => onWin(misses <= 2, score + (TAROT_MAX_MISSES - misses) * 20), 300);
          }
        }, 320);
      } else {
        playTone(170, 0.2, 'sawtooth', 0.12);
        const nextMisses = misses + 1;
        setMisses(nextMisses);
        window.setTimeout(() => {
          setSelectedIds([]);
          setLocked(false);
          if (nextMisses >= TAROT_MAX_MISSES) {
            onLose();
          }
        }, 680);
      }
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between text-xs font-mono-tabular">
        <span className="text-[#f5b5ba]">Parejas: {matchedPairs}/6</span>
        <span className="text-[#f5cf87]">
          {peeking ? '¡Memoriza las cartas!' : 'Elige 2 cartas iguales'}
        </span>
        <span className="text-[#b5ada0]">Fallos: {misses}/{TAROT_MAX_MISSES}</span>
      </div>

      <div className="grid grid-cols-4 gap-2 rounded border border-[#b08d57]/45 bg-[#0e0c14] p-2.5">
        {deck.map((card) => {
          const faceUp = peeking || card.matched || selectedIds.includes(card.id);
          return (
            <button
              key={card.id}
              type="button"
              data-testid={`tarot-card-${card.id}`}
              disabled={peeking || card.matched}
              onClick={() => flipCard(card.id)}
              className={`flex h-20 flex-col items-center justify-center gap-1 rounded border-2 transition-all duration-150 ${
                card.matched
                  ? 'border-[#63f2cf]/75 bg-[#122e28]'
                  : faceUp
                    ? 'border-[#f5cf87] bg-[#221a28]'
                    : 'border-[#6d5434] bg-[#18141f] hover:border-[#f5cf87]/80 hover:bg-[#231d2d]'
              }`}
              aria-label={faceUp ? card.label : 'Voltear carta'}
            >
              {faceUp ? (
                <>
                  {renderTarotIcon(card.symbol)}
                  <span className="text-[10px] font-semibold text-[#f5efe6]">{card.label}</span>
                </>
              ) : (
                <span className="font-display text-lg font-bold text-[#c9a96e]/75">✦</span>
              )}
            </button>
          );
        })}
      </div>

      <div className="text-center text-[11px] text-[#b5ada0]">
        Encuentra las 6 parejas antes de acumular {TAROT_MAX_MISSES} fallos.
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// MAIN MODAL
// ---------------------------------------------------------------------------
export const ChallengeModal: React.FC<ChallengeModalProps> = ({
  open,
  kind,
  contextTitle,
  allowSwitch = false,
  isOnline = false,
  localPlayerId = null,
  players = {},
  activeOnlineChallenge = null,
  onSelectKind,
  onLaunchOnlineChallenge,
  onSendOnlineProgress,
  onClose,
  onComplete,
  onFailPenalty,
}) => {
  const [phase, setPhase] = useState<'intro' | 'active' | 'won' | 'lost'>('intro');
  const [lastPerfect, setLastPerfect] = useState(false);
  const [lastScore, setLastScore] = useState(0);
  const [attemptKey, setAttemptKey] = useState(0);
  const [localSeed, setLocalSeed] = useState(() => Math.random());
  const [onlineModeChoice, setOnlineModeChoice] = useState<ChallengeMode>('versus');

  const isSyncedOnlineRound = Boolean(
    isOnline && activeOnlineChallenge && activeOnlineChallenge.kind === kind,
  );
  const effectiveSeed = isSyncedOnlineRound ? activeOnlineChallenge!.seed : localSeed;

  useEffect(() => {
    if (open) {
      if (isSyncedOnlineRound && activeOnlineChallenge?.status === 'active') {
        setPhase('active');
        setAttemptKey((k) => k + 1);
      } else {
        setPhase('intro');
        setLocalSeed(Math.random());
        setAttemptKey((k) => k + 1);
      }
      setLastPerfect(false);
      setLastScore(0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, kind, activeOnlineChallenge?.startedAt]);

  if (!open) return null;

  const meta = CHALLENGE_META[kind];
  const connectedPartner = Object.values(players).find(
    (p) => p.id !== localPlayerId && p.connected,
  );
  const myOnlineProg =
    isSyncedOnlineRound && localPlayerId
      ? activeOnlineChallenge!.progress[localPlayerId]
      : undefined;
  const partnerOnlineProg =
    isSyncedOnlineRound && connectedPartner
      ? activeOnlineChallenge!.progress[connectedPartner.id]
      : undefined;
  const onlineWinner =
    isSyncedOnlineRound && activeOnlineChallenge?.winnerId
      ? players[activeOnlineChallenge.winnerId]
      : undefined;

  const handleProgress = (progress: number, score: number) => {
    if (isSyncedOnlineRound) {
      onSendOnlineProgress?.({ progress, score, finished: false, perfect: false });
    }
  };

  const handleWin = (perfect: boolean, score: number) => {
    setLastPerfect(perfect);
    setLastScore(score);
    setPhase('won');
    if (isSyncedOnlineRound) {
      onSendOnlineProgress?.({ progress: 100, score, finished: true, perfect });
    }
  };

  const handleLose = () => {
    setPhase('lost');
    onFailPenalty?.();
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/84 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={meta.title}
    >
      <div className="flex w-full max-w-xl flex-col overflow-hidden rounded border border-[#b08d57]/60 bg-[#101219] text-[#e6dfd5] shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/10 px-5 py-3">
          <div>
            <div className="text-[10px] font-mono-tabular uppercase tracking-wider text-[#f5cf87]">
              {contextTitle || `${meta.character} · ${meta.genreLabel}`}
            </div>
            <h2 className="mt-0.5 flex items-center gap-2 font-display text-lg font-semibold text-[#f5efe6]">
              {kind === 'lockpick' && <Hammer className="h-4 w-4 text-[#ff8f99]" />}
              {kind === 'coils' && <Zap className="h-4 w-4 text-[#a78bfa]" />}
              {kind === 'demeter' && <Anchor className="h-4 w-4 text-[#72d4ff]" />}
              {kind === 'brides' && <Flower2 className="h-4 w-4 text-[#ff6b81]" />}
              <span>{meta.title}</span>
            </h2>
          </div>
          <button
            type="button"
            aria-label="Cerrar reto"
            onClick={onClose}
            className="rounded border border-white/15 p-1.5 text-[#b5ada0] hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Quick challenge switcher */}
        {allowSwitch && onSelectKind && (
          <div className="grid grid-cols-2 gap-1.5 border-b border-white/10 bg-[#0c0e14] px-5 py-2 sm:grid-cols-4">
            {CHALLENGE_ORDER.map((k) => {
              const active = k === kind;
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => onSelectKind(k)}
                  className={`rounded border px-2 py-1.5 text-[11px] font-medium transition-colors ${
                    active
                      ? 'border-[#f5cf87] bg-[#2a2014] text-[#fff2d6]'
                      : 'border-white/10 bg-[#141721] text-[#b5ada0] hover:text-white'
                  }`}
                >
                  {CHALLENGE_META[k].shortLabel}
                </button>
              );
            })}
          </div>
        )}

        {/* Live 2-Player Online Scoreboard */}
        {isSyncedOnlineRound && (
          <div className="grid grid-cols-2 gap-3 border-b border-[#63d2ba]/30 bg-[#0c1a1c] px-5 py-2 text-[11px]">
            <div>
              <div className="flex justify-between font-mono-tabular">
                <span className="font-semibold text-[#9ffae4]">Tú</span>
                <span className="text-[#f5cf87]">{myOnlineProg?.score ?? 0} pts</span>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded bg-black/50">
                <div
                  className="h-full bg-[#63f2cf] transition-all"
                  style={{ width: `${myOnlineProg?.progress ?? 0}%` }}
                />
              </div>
            </div>
            <div>
              <div className="flex justify-between font-mono-tabular">
                <span className="font-semibold text-[#ffd1d6]">
                  {connectedPartner?.name || 'Esperando rival…'}
                </span>
                <span className="text-[#f5cf87]">{partnerOnlineProg?.score ?? 0} pts</span>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded bg-black/50">
                <div
                  className="h-full bg-[#ff6b78] transition-all"
                  style={{ width: `${partnerOnlineProg?.progress ?? 0}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Body */}
        <div className="p-4 sm:p-5">
          {phase === 'intro' && (
            <div className="flex flex-col items-center gap-3.5 py-2 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#f5cf87]/60 bg-[#1d1712]">
                {kind === 'lockpick' && <Hammer className="h-6 w-6 text-[#ff8f99]" />}
                {kind === 'coils' && <Zap className="h-6 w-6 text-[#a78bfa]" />}
                {kind === 'demeter' && <Anchor className="h-6 w-6 text-[#72d4ff]" />}
                {kind === 'brides' && <Flower2 className="h-6 w-6 text-[#ff6b81]" />}
              </div>
              <div className="max-w-md space-y-1.5">
                <h3 className="font-display text-lg font-semibold text-[#f7eedc]">
                  ¿Cómo jugar?
                </h3>
                <p className="text-sm leading-relaxed text-[#ddd4c6]">{meta.subtitle}</p>
                <div className="inline-block rounded border border-white/15 bg-[#161924] px-3 py-1 text-xs font-medium text-[#f5cf87]">
                  {meta.controlHint}
                </div>
              </div>

              <div className="w-full rounded border border-[#63d2ba]/30 bg-[#0d191c] px-3.5 py-2 text-left text-[11px] text-[#b9d9d4]">
                <div className="flex items-center gap-1.5 font-semibold text-[#63f2cf]">
                  <Users className="h-3.5 w-3.5" />
                  <span>Cómo se juega en Online (2 personas)</span>
                </div>
                <p className="mt-0.5 leading-snug">{meta.coopTip}</p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  data-testid="challenge-start-btn"
                  onClick={() => {
                    setLocalSeed(Math.random());
                    setAttemptKey((k) => k + 1);
                    setPhase('active');
                  }}
                  className="inline-flex items-center gap-2 rounded border border-[#f5cf87]/80 bg-[#7a2026] px-6 py-2.5 text-sm font-semibold text-[#fff5e6] hover:bg-[#932830]"
                >
                  <Play className="h-4 w-4" />
                  <span>Jugar Solo</span>
                </button>

                {isOnline && onLaunchOnlineChallenge && (
                  <>
                    <select
                      aria-label="Modo online"
                      value={onlineModeChoice}
                      onChange={(e) =>
                        setOnlineModeChoice(e.target.value === 'coop' ? 'coop' : 'versus')
                      }
                      className="rounded border border-[#63d2ba]/45 bg-[#122428] px-2.5 py-2.5 text-xs text-[#e2faf4]"
                    >
                      <option value="versus">Duelo 1v1</option>
                      <option value="coop">Cooperativo</option>
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        onLaunchOnlineChallenge(
                          kind,
                          onlineModeChoice === 'coop' ? 'coop' : 'versus',
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded border border-[#63f2cf]/70 bg-[#153e38] px-5 py-2.5 text-xs font-semibold text-[#d2fff5] hover:bg-[#1e524a]"
                    >
                      <Trophy className="h-4 w-4" />
                      <span>Retar en Online (2P)</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          )}

          {phase === 'active' && (
            <React.Fragment key={attemptKey}>
              {kind === 'lockpick' && (
                <CoffinHuntGame
                  seed={effectiveSeed}
                  onProgress={handleProgress}
                  onWin={handleWin}
                  onLose={handleLose}
                />
              )}
              {kind === 'coils' && (
                <FrankensteinTriquiGame
                  seed={effectiveSeed}
                  onProgress={handleProgress}
                  onWin={handleWin}
                  onLose={handleLose}
                />
              )}
              {kind === 'demeter' && (
                <DemeterCargoGame
                  seed={effectiveSeed}
                  onProgress={handleProgress}
                  onWin={handleWin}
                  onLose={handleLose}
                />
              )}
              {kind === 'brides' && (
                <BridesTarotGame
                  seed={effectiveSeed}
                  onProgress={handleProgress}
                  onWin={handleWin}
                  onLose={handleLose}
                />
              )}
            </React.Fragment>
          )}

          {phase === 'won' && (
            <div className="flex flex-col items-center gap-3 py-5 text-center">
              <Award className="h-12 w-12 text-[#f5cf87]" />
              <h3 className="font-display text-xl font-semibold text-[#f7eedc]">
                {onlineWinner
                  ? onlineWinner.id === localPlayerId
                    ? '¡Ganaste el Duelo Online!'
                    : `Ganó ${onlineWinner.name}`
                  : lastPerfect
                    ? '¡Reto Impecable!'
                    : '¡Reto Superado!'}
              </h3>
              <p className="text-xs text-[#b5ada0]">
                Puntuación: <strong className="text-[#f5cf87]">{lastScore}</strong> · +{meta.rewardXp} XP · +
                {meta.rewardGold + (lastPerfect ? meta.perfectGoldBonus : 0)} Oro
                {lastPerfect ? ' (Bonus perfecto incluido)' : ''}
              </p>
              <button
                type="button"
                data-testid="challenge-claim-btn"
                onClick={() => onComplete({ kind, perfect: lastPerfect, score: lastScore })}
                className="mt-2 inline-flex items-center gap-1.5 rounded border border-[#f5cf87]/80 bg-[#7a2026] px-6 py-2 text-xs font-semibold text-[#f7f1e8] hover:bg-[#932830]"
              >
                <Play className="h-3.5 w-3.5" />
                <span>Reclamar Recompensa</span>
              </button>
            </div>
          )}

          {phase === 'lost' && (
            <div className="flex flex-col items-center gap-3 py-5 text-center">
              <ShieldAlert className="h-12 w-12 text-[#ef5d67]" />
              <h3 className="font-display text-xl font-semibold text-[#ffd8d4]">
                Inténtalo de nuevo
              </h3>
              <p className="text-xs text-[#b5ada0]">
                Pulsa reintentar para volver a probar con una partida nueva.
              </p>
              <div className="mt-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setLocalSeed(Math.random());
                    setPhase('active');
                    setAttemptKey((k) => k + 1);
                  }}
                  className="inline-flex items-center gap-1.5 rounded border border-[#f5cf87]/70 bg-[#2a2014] px-5 py-2 text-xs font-semibold text-[#ffe8ba] hover:bg-[#3a2c1c]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reintentar</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded border border-white/15 px-4 py-2 text-xs text-[#cfc6b8] hover:bg-white/10"
                >
                  Salir
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
