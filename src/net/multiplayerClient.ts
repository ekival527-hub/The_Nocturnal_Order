import { PlayerRole } from '../game/rules';

export interface RemotePlayerState {
  id: string;
  name: string;
  role: PlayerRole;
  x: number;
  y: number;
  z: number;
  yaw: number;
  lanternOn: boolean;
  crouching: boolean;
  vitality: number;
  sanity: number;
  connected: boolean;
}

export interface NetChallengeProgress {
  progress: number;
  score: number;
  finished: boolean;
  perfect: boolean;
  finishedAt?: number;
}

export interface NetActiveChallenge {
  kind: 'lockpick' | 'coils' | 'demeter' | 'brides';
  mode: 'coop' | 'versus';
  seed: number;
  startedBy: string;
  startedAt: number;
  status: 'active' | 'done';
  winnerId: string | null;
  progress: Record<string, NetChallengeProgress>;
}

export interface NetRoomState {
  code: string;
  chapterIndex: number;
  players: Record<string, RemotePlayerState>;
  collectedClues: string[];
  solvedPuzzles: string[];
  activatedAltars: string[];
  activeChallenge?: NetActiveChallenge | null;
  hostId: string;
}

export interface NetEnemySync {
  id: string;
  x: number;
  z: number;
  yaw: number;
  alerted: boolean;
  stunned: boolean;
}

export interface NetCallbacks {
  onConnected?: (playerId: string) => void;
  onRoomJoined?: (playerId: string, room: NetRoomState) => void;
  onRoomState?: (room: NetRoomState) => void;
  onRoomError?: (message: string) => void;
  onPlayerMoved?: (player: RemotePlayerState) => void;
  onClueCollected?: (clueId: string, collectedClues: string[]) => void;
  onAltarActivated?: (altarId: string, activatedAltars: string[]) => void;
  onPuzzleSolved?: (puzzleId: string, solvedPuzzles: string[]) => void;
  onChapterChanged?: (chapterIndex: number, room: NetRoomState) => void;
  onSignalPinged?: (signal: { fromPlayerId: string; label: string; x: number; z: number }) => void;
  onChallengeStarted?: (challenge: NetActiveChallenge) => void;
  onChallengeUpdated?: (challenge: NetActiveChallenge) => void;
  onChallengeClosed?: () => void;
  onEnemiesSync?: (enemies: NetEnemySync[]) => void;
  onConnectionStatus?: (status: 'disconnected' | 'connecting' | 'connected') => void;
}

export class MultiplayerClient {
  private ws: WebSocket | null = null;
  private callbacks: NetCallbacks = {};
  private playerId: string | null = null;
  private roomCode: string | null = null;
  private lastJoinName = 'Explorador';
  private reconnectTimer: number | null = null;
  private intentionalClose = false;

  setCallbacks(cb: NetCallbacks) {
    this.callbacks = cb;
  }

  getPlayerId(): string | null {
    return this.playerId;
  }

  getRoomCode(): string | null {
    return this.roomCode;
  }

  connect(): Promise<void> {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      return Promise.resolve();
    }
    this.intentionalClose = false;
    this.callbacks.onConnectionStatus?.('connecting');

    return new Promise((resolve, reject) => {
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${proto}//${window.location.host}/ws`;
      const ws = new WebSocket(url);
      this.ws = ws;

      let settled = false;

      ws.onopen = () => {
        this.callbacks.onConnectionStatus?.('connected');
        if (this.roomCode && this.playerId) {
          this.send({
            type: 'room:join',
            code: this.roomCode,
            name: this.lastJoinName,
            reconnectId: this.playerId,
          });
        }
        if (!settled) {
          settled = true;
          resolve();
        }
      };

      ws.onmessage = (ev) => {
        let msg: Record<string, unknown>;
        try {
          msg = JSON.parse(String(ev.data));
        } catch {
          return;
        }
        const type = String(msg.type || '');
        if (type === 'net:welcome') {
          if (!this.playerId) {
            this.playerId = String(msg.playerId);
          }
          this.callbacks.onConnected?.(this.playerId);
        } else if (type === 'room:joined') {
          this.playerId = String(msg.playerId);
          const room = msg.room as NetRoomState;
          this.roomCode = room.code;
          this.callbacks.onRoomJoined?.(this.playerId, room);
        } else if (type === 'room:state') {
          this.callbacks.onRoomState?.(msg.room as NetRoomState);
        } else if (type === 'room:error') {
          this.callbacks.onRoomError?.(String(msg.message || 'Error de red'));
        } else if (type === 'player:moved') {
          this.callbacks.onPlayerMoved?.(msg.player as RemotePlayerState);
        } else if (type === 'clue:collected') {
          this.callbacks.onClueCollected?.(
            String(msg.clueId),
            msg.collectedClues as string[],
          );
        } else if (type === 'altar:activate' || type === 'altar:activated') {
          this.callbacks.onAltarActivated?.(
            String(msg.altarId),
            msg.activatedAltars as string[],
          );
        } else if (type === 'puzzle:solved') {
          this.callbacks.onPuzzleSolved?.(
            String(msg.puzzleId),
            msg.solvedPuzzles as string[],
          );
        } else if (type === 'chapter:changed') {
          this.callbacks.onChapterChanged?.(
            Number(msg.chapterIndex),
            msg.room as NetRoomState,
          );
        } else if (type === 'signal:pinged') {
          this.callbacks.onSignalPinged?.({
            fromPlayerId: String(msg.fromPlayerId),
            label: String(msg.label),
            x: Number(msg.x),
            z: Number(msg.z),
          });
        } else if (type === 'challenge:started') {
          this.callbacks.onChallengeStarted?.(msg.challenge as NetActiveChallenge);
        } else if (type === 'challenge:updated') {
          this.callbacks.onChallengeUpdated?.(msg.challenge as NetActiveChallenge);
        } else if (type === 'challenge:closed') {
          this.callbacks.onChallengeClosed?.();
        } else if (type === 'enemies:sync') {
          this.callbacks.onEnemiesSync?.(msg.enemies as NetEnemySync[]);
        }
      };

      ws.onerror = () => {
        if (!settled) {
          settled = true;
          reject(new Error('No se pudo conectar al servidor multijugador'));
        }
      };

      ws.onclose = () => {
        this.callbacks.onConnectionStatus?.('disconnected');
        if (!this.intentionalClose && this.roomCode) {
          this.reconnectTimer = window.setTimeout(() => {
            this.connect().catch(() => {});
          }, 1800);
        }
      };
    });
  }

  disconnect() {
    this.intentionalClose = true;
    this.roomCode = null;
    if (this.reconnectTimer !== null) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

  private send(payload: unknown) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  async createRoom(name: string, role: PlayerRole) {
    this.lastJoinName = name;
    await this.connect();
    this.send({ type: 'room:create', name, role });
  }

  async joinRoom(code: string, name: string) {
    this.lastJoinName = name;
    await this.connect();
    this.send({ type: 'room:join', code, name });
  }

  sendMove(state: {
    x: number;
    y: number;
    z: number;
    yaw: number;
    lanternOn: boolean;
    crouching: boolean;
    vitality: number;
    sanity: number;
  }) {
    this.send({ type: 'player:move', ...state });
  }

  sendCollectClue(clueId: string) {
    this.send({ type: 'clue:collect', clueId });
  }

  sendActivateAltar(altarId: string) {
    this.send({ type: 'altar:activate', altarId });
  }

  sendSolvePuzzle(puzzleId: string) {
    this.send({ type: 'puzzle:solve', puzzleId });
  }

  sendAdvanceChapter(chapterIndex: number) {
    this.send({ type: 'chapter:advance', chapterIndex });
  }

  sendSignalPing(label: string, x: number, z: number) {
    this.send({ type: 'signal:ping', label, x, z });
  }

  sendStartChallenge(kind: 'lockpick' | 'coils' | 'demeter' | 'brides', mode: 'coop' | 'versus') {
    this.send({ type: 'challenge:start', kind, mode });
  }

  sendChallengeProgress(payload: {
    progress: number;
    score: number;
    finished: boolean;
    perfect: boolean;
  }) {
    this.send({ type: 'challenge:progress', ...payload });
  }

  sendCloseChallenge() {
    this.send({ type: 'challenge:close' });
  }

  sendHostEnemies(enemies: NetEnemySync[]) {
    this.send({ type: 'host:enemies', enemies });
  }
}

export const multiplayerClient = new MultiplayerClient();
