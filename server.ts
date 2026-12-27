import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export type PlayerRole = 'erudite' | 'promethean';

export interface PlayerNetState {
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

export type NetChallengeKind = 'lockpick' | 'coils' | 'demeter' | 'brides';

export interface ActiveChallengeProgress {
  progress: number;
  score: number;
  finished: boolean;
  perfect: boolean;
  finishedAt?: number;
}

export interface ActiveChallengeState {
  kind: NetChallengeKind;
  mode: 'coop' | 'versus';
  seed: number;
  startedBy: string;
  startedAt: number;
  status: 'active' | 'done';
  winnerId: string | null;
  progress: Record<string, ActiveChallengeProgress>;
}

export interface RoomState {
  code: string;
  chapterIndex: number;
  players: Record<string, PlayerNetState>;
  collectedClues: string[];
  solvedPuzzles: string[];
  activatedAltars: string[];
  activeChallenge: ActiveChallengeState | null;
  hostId: string;
  createdAt: number;
}

interface ClientMeta {
  playerId: string;
  roomCode: string | null;
}

const rooms = new Map<string, RoomState>();
const roomSockets = new Map<string, Map<string, WebSocket>>();
const roomCleanupTimers = new Map<string, NodeJS.Timeout>();

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return rooms.has(code) ? generateRoomCode() : code;
}

function broadcastRoom(roomCode: string, payload: unknown, excludePlayerId?: string) {
  const sockets = roomSockets.get(roomCode);
  if (!sockets) return;
  const msg = JSON.stringify(payload);
  for (const [pid, ws] of sockets.entries()) {
    if (pid === excludePlayerId) continue;
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(msg);
    }
  }
}

function serializeRoom(room: RoomState) {
  return {
    type: 'room:state',
    room,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, activeRooms: rooms.size });
  });

  app.get('/api/rooms/:code', (req, res) => {
    const code = String(req.params.code || '').trim().toUpperCase();
    const room = rooms.get(code);
    if (!room) {
      res.status(404).json({ error: 'Sala no encontrada' });
      return;
    }
    res.json({
      code: room.code,
      chapterIndex: room.chapterIndex,
      playerCount: Object.values(room.players).filter((p) => p.connected).length,
    });
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distPath, {
        maxAge: '1h',
        immutable: false,
        etag: true,
        lastModified: true,
        acceptRanges: true,
        setHeaders: (res) => {
          res.setHeader('Vary', 'Origin');
        },
      }),
    );
    app.get('/{*path}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    const meta: ClientMeta = {
      playerId: `p_${Math.random().toString(36).slice(2, 10)}`,
      roomCode: null,
    };

    ws.send(JSON.stringify({ type: 'net:welcome', playerId: meta.playerId }));

    ws.on('message', (raw) => {
      let data: Record<string, unknown>;
      try {
        data = JSON.parse(String(raw));
      } catch {
        return;
      }

      const type = String(data.type || '');

      if (type === 'room:create') {
        const name = String(data.name || 'Jonathan').slice(0, 24);
        const preferredRole: PlayerRole =
          data.role === 'promethean' ? 'promethean' : 'erudite';
        const code = generateRoomCode();

        const room: RoomState = {
          code,
          chapterIndex: 0,
          players: {
            [meta.playerId]: {
              id: meta.playerId,
              name,
              role: preferredRole,
              x: 0,
              y: 0,
              z: 14,
              yaw: 0,
              lanternOn: true,
              crouching: false,
              vitality: 100,
              sanity: 100,
              connected: true,
            },
          },
          collectedClues: [],
          solvedPuzzles: [],
          activatedAltars: [],
          activeChallenge: null,
          hostId: meta.playerId,
          createdAt: Date.now(),
        };

        rooms.set(code, room);
        roomSockets.set(code, new Map([[meta.playerId, ws]]));
        meta.roomCode = code;

        ws.send(JSON.stringify({ type: 'room:joined', playerId: meta.playerId, room }));
        return;
      }

      if (type === 'room:join') {
        const code = String(data.code || '').trim().toUpperCase();
        const name = String(data.name || 'Víctor').slice(0, 24);
        const requestedPlayerId =
          typeof data.reconnectId === 'string' && data.reconnectId ? data.reconnectId : null;

        const room = rooms.get(code);
        if (!room) {
          ws.send(JSON.stringify({ type: 'room:error', message: 'Código de sala inexistente o expirado.' }));
          return;
        }

        const pendingTimer = roomCleanupTimers.get(code);
        if (pendingTimer) {
          clearTimeout(pendingTimer);
          roomCleanupTimers.delete(code);
        }

        let targetId = meta.playerId;
        if (requestedPlayerId && room.players[requestedPlayerId]) {
          targetId = requestedPlayerId;
          meta.playerId = requestedPlayerId;
        }

        const existingPlayers = Object.values(room.players);
        const connectedCount = existingPlayers.filter((p) => p.connected && p.id !== targetId).length;
        if (connectedCount >= 2 && !room.players[targetId]) {
          ws.send(JSON.stringify({ type: 'room:error', message: 'La expedición ya cuenta con 2 exploradores.' }));
          return;
        }

        if (!room.players[targetId]) {
          const takenRole = existingPlayers[0]?.role;
          const assignedRole: PlayerRole =
            takenRole === 'erudite' ? 'promethean' : 'erudite';

          room.players[targetId] = {
            id: targetId,
            name,
            role: assignedRole,
            x: 2.2,
            y: 0,
            z: 14,
            yaw: 0,
            lanternOn: true,
            crouching: false,
            vitality: 100,
            sanity: 100,
            connected: true,
          };
        } else {
          room.players[targetId].connected = true;
          room.players[targetId].name = name || room.players[targetId].name;
        }

        let sockets = roomSockets.get(code);
        if (!sockets) {
          sockets = new Map();
          roomSockets.set(code, sockets);
        }
        sockets.set(targetId, ws);
        meta.roomCode = code;

        ws.send(JSON.stringify({ type: 'room:joined', playerId: targetId, room }));
        broadcastRoom(code, serializeRoom(room), targetId);
        return;
      }

      if (!meta.roomCode) return;
      const room = rooms.get(meta.roomCode);
      if (!room) return;

      if (type === 'player:move') {
        const p = room.players[meta.playerId];
        if (!p) return;
        p.x = Number(data.x) || 0;
        p.y = Number(data.y) || 0;
        p.z = Number(data.z) || 0;
        p.yaw = Number(data.yaw) || 0;
        p.lanternOn = Boolean(data.lanternOn);
        p.crouching = Boolean(data.crouching);
        if (typeof data.vitality === 'number') p.vitality = data.vitality;
        if (typeof data.sanity === 'number') p.sanity = data.sanity;

        broadcastRoom(
          meta.roomCode,
          { type: 'player:moved', player: p },
          meta.playerId,
        );
        return;
      }

      if (type === 'clue:collect') {
        const clueId = String(data.clueId || '');
        if (!clueId) return;
        if (!room.collectedClues.includes(clueId)) {
          room.collectedClues.push(clueId);
        }
        broadcastRoom(meta.roomCode, {
          type: 'clue:collected',
          clueId,
          byPlayerId: meta.playerId,
          collectedClues: room.collectedClues,
        });
        return;
      }

      if (type === 'altar:activate') {
        const altarId = String(data.altarId || '');
        if (!altarId) return;
        if (!room.activatedAltars.includes(altarId)) {
          room.activatedAltars.push(altarId);
        }
        broadcastRoom(meta.roomCode, {
          type: 'altar:activated',
          altarId,
          byPlayerId: meta.playerId,
          activatedAltars: room.activatedAltars,
        });
        return;
      }

      if (type === 'puzzle:solve') {
        const puzzleId = String(data.puzzleId || '');
        if (!puzzleId) return;
        if (!room.solvedPuzzles.includes(puzzleId)) {
          room.solvedPuzzles.push(puzzleId);
        }
        broadcastRoom(meta.roomCode, {
          type: 'puzzle:solved',
          puzzleId,
          byPlayerId: meta.playerId,
          solvedPuzzles: room.solvedPuzzles,
        });
        return;
      }

      if (type === 'chapter:advance') {
        const nextIndex = Math.max(0, Math.min(3, Number(data.chapterIndex) || 0));
        room.chapterIndex = nextIndex;
        for (const p of Object.values(room.players)) {
          p.x = p.role === 'erudite' ? -1.4 : 1.4;
          p.y = 0;
          p.z = 14;
        }
        broadcastRoom(meta.roomCode, {
          type: 'chapter:changed',
          chapterIndex: nextIndex,
          room,
        });
        return;
      }

      if (type === 'signal:ping') {
        broadcastRoom(
          meta.roomCode,
          {
            type: 'signal:pinged',
            fromPlayerId: meta.playerId,
            label: String(data.label || 'Señal de auxilio').slice(0, 64),
            x: Number(data.x) || 0,
            z: Number(data.z) || 0,
          },
          meta.playerId,
        );
        return;
      }

      if (type === 'challenge:start') {
        const rawKind = String(data.kind || 'coils');
        const kind: NetChallengeKind =
          rawKind === 'lockpick' || rawKind === 'coils' || rawKind === 'demeter' || rawKind === 'brides'
            ? rawKind
            : 'coils';
        const mode: 'coop' | 'versus' = data.mode === 'coop' ? 'coop' : 'versus';
        const progress: Record<string, ActiveChallengeProgress> = {};
        for (const pid of Object.keys(room.players)) {
          progress[pid] = { progress: 0, score: 0, finished: false, perfect: false };
        }
        room.activeChallenge = {
          kind,
          mode,
          seed: Math.random(),
          startedBy: meta.playerId,
          startedAt: Date.now(),
          status: 'active',
          winnerId: null,
          progress,
        };
        broadcastRoom(meta.roomCode, {
          type: 'challenge:started',
          challenge: room.activeChallenge,
        });
        return;
      }

      if (type === 'challenge:progress' && room.activeChallenge) {
        const ch = room.activeChallenge;
        const prev = ch.progress[meta.playerId] || {
          progress: 0,
          score: 0,
          finished: false,
          perfect: false,
        };
        const finished = Boolean(data.finished) || prev.finished;
        ch.progress[meta.playerId] = {
          progress: Math.max(0, Math.min(100, Number(data.progress) || 0)),
          score: Math.max(0, Number(data.score) || 0),
          finished,
          perfect: Boolean(data.perfect) || prev.perfect,
          finishedAt: finished && !prev.finished ? Date.now() : prev.finishedAt,
        };

        if (ch.mode === 'versus' && finished && !ch.winnerId) {
          ch.winnerId = meta.playerId;
          ch.status = 'done';
        } else if (ch.mode === 'coop') {
          const activeIds = Object.values(room.players)
            .filter((p) => p.connected)
            .map((p) => p.id);
          if (activeIds.length > 0 && activeIds.every((id) => ch.progress[id]?.finished)) {
            ch.status = 'done';
          }
        }

        broadcastRoom(meta.roomCode, {
          type: 'challenge:updated',
          challenge: ch,
        });
        return;
      }

      if (type === 'challenge:close') {
        room.activeChallenge = null;
        broadcastRoom(meta.roomCode, {
          type: 'challenge:closed',
        });
        return;
      }

      if (type === 'host:enemies' && meta.playerId === room.hostId) {
        broadcastRoom(
          meta.roomCode,
          {
            type: 'enemies:sync',
            enemies: Array.isArray(data.enemies) ? data.enemies : [],
          },
          meta.playerId,
        );
      }
    });

    ws.on('close', () => {
      const code = meta.roomCode;
      if (!code) return;
      const room = rooms.get(code);
      const sockets = roomSockets.get(code);
      if (sockets) {
        sockets.delete(meta.playerId);
      }
      if (!room) return;

      if (room.players[meta.playerId]) {
        room.players[meta.playerId].connected = false;
      }

      if (room.hostId === meta.playerId) {
        const nextHost = Object.values(room.players).find((p) => p.connected);
        if (nextHost) {
          room.hostId = nextHost.id;
        }
      }

      broadcastRoom(code, serializeRoom(room));

      const anyConnected = Object.values(room.players).some((p) => p.connected);
      if (!anyConnected) {
        const timer = setTimeout(() => {
          rooms.delete(code);
          roomSockets.delete(code);
          roomCleanupTimers.delete(code);
        }, 60000);
        roomCleanupTimers.set(code, timer);
      }
    });
  });

  const PORT = Number(process.env.PORT) || 3000;
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
