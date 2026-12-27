import React, { useState } from 'react';
import { Copy, Users, X } from 'lucide-react';
import { PlayerRole, normalizeRoomCode } from '../game/rules';
import { NetRoomState } from '../net/multiplayerClient';

interface OnlineLobbyModalProps {
  open: boolean;
  room: NetRoomState | null;
  connectionStatus: 'disconnected' | 'connecting' | 'connected';
  errorMsg: string | null;
  onClose: () => void;
  onCreateRoom: (name: string, role: PlayerRole) => void;
  onJoinRoom: (code: string, name: string) => void;
  onEnterGame: () => void;
}

export const OnlineLobbyModal: React.FC<OnlineLobbyModalProps> = ({
  open,
  room,
  connectionStatus,
  errorMsg,
  onClose,
  onCreateRoom,
  onJoinRoom,
  onEnterGame,
}) => {
  const [name, setName] = useState('Jonathan');
  const [role, setRole] = useState<PlayerRole>('erudite');
  const [joinCode, setJoinCode] = useState('');
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const playersList = room ? Object.values(room.players) : [];

  function handleCopy() {
    if (!room) return;
    navigator.clipboard?.writeText(room.code).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Expedición Cooperativa Online"
    >
      <div className="w-full max-w-xl rounded border border-[#5ba898]/45 bg-[#0e1316] p-6 text-[#e6dfd5] shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#f2ebe0]">
              Cooperativo Online en Tiempo Real
            </h2>
            <p className="mt-1 text-xs text-[#9cb2ad]">
              Conéctate con un compañero mediante código de sala para compartir pistas, luces de
              farol y mecanismos en los 4 capítulos.
            </p>
          </div>
          <button
            type="button"
            aria-label="Cerrar sala online"
            onClick={onClose}
            className="rounded border border-white/15 p-1.5 text-[#b5ada0] hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {errorMsg && (
          <div className="mt-4 rounded border border-[#b5333c]/60 bg-[#2b1216] px-3.5 py-2 text-xs text-[#f5b5ba]">
            {errorMsg}
          </div>
        )}

        {!room ? (
          <div className="mt-5 space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block text-xs font-medium text-[#cfc6b8]">
                <span>Nombre del Explorador</span>
                <input
                  type="text"
                  maxLength={24}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1.5 w-full rounded border border-white/15 bg-[#151b20] px-3 py-2 text-sm text-[#f2ebe0] focus:border-[#63d2ba] focus:outline-none"
                  placeholder="Ej. Mina Murray"
                />
              </label>

              <div className="text-xs font-medium text-[#cfc6b8]">
                <span>Rol al Crear Sala</span>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setRole('erudite')}
                    className={`rounded border px-3 py-2 text-xs font-semibold transition-colors ${
                      role === 'erudite'
                        ? 'border-[#d4af72] bg-[#361a1e] text-[#f7e7cc]'
                        : 'border-white/15 bg-[#151b20] text-[#a8a095]'
                    }`}
                  >
                    El Erudito
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole('promethean')}
                    className={`rounded border px-3 py-2 text-xs font-semibold transition-colors ${
                      role === 'promethean'
                        ? 'border-[#63d2ba] bg-[#142b29] text-[#d9f7f0]'
                        : 'border-white/15 bg-[#151b20] text-[#a8a095]'
                    }`}
                  >
                    El Prometeo
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 border-t border-white/10 pt-4 sm:grid-cols-2">
              <div className="rounded border border-white/10 bg-[#141a1e] p-4">
                <h3 className="text-sm font-semibold text-[#f2ebe0]">Crear Nueva Sala</h3>
                <p className="mt-1 text-xs text-[#9aa8a4]">
                  Genera un código de 4 caracteres y actúa como anfitrión de la expedición.
                </p>
                <button
                  type="button"
                  disabled={!name.trim() || connectionStatus === 'connecting'}
                  onClick={() => onCreateRoom(name.trim(), role)}
                  className="mt-4 w-full rounded border border-[#63d2ba]/60 bg-[#183834] px-4 py-2.5 text-xs font-semibold text-[#e2faf4] hover:bg-[#214b46] disabled:opacity-50"
                >
                  {connectionStatus === 'connecting' ? 'Conectando...' : 'Crear Sala Online'}
                </button>
              </div>

              <div className="rounded border border-white/10 bg-[#141a1e] p-4">
                <h3 className="text-sm font-semibold text-[#f2ebe0]">Unirse a Sala</h3>
                <p className="mt-1 text-xs text-[#9aa8a4]">
                  Introduce el código compartido por tu compañero (ej. DRAC).
                </p>
                <div className="mt-3 flex gap-2">
                  <input
                    type="text"
                    maxLength={4}
                    value={joinCode}
                    onChange={(e) => setJoinCode(normalizeRoomCode(e.target.value))}
                    placeholder="CÓDIGO"
                    className="w-24 rounded border border-white/15 bg-[#0e1316] px-3 py-2 text-center font-mono-tabular text-sm uppercase tracking-widest text-[#f2ebe0] focus:border-[#63d2ba] focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={joinCode.length < 4 || !name.trim() || connectionStatus === 'connecting'}
                    onClick={() => onJoinRoom(joinCode, name.trim())}
                    className="flex-1 rounded border border-[#d4af72]/60 bg-[#7a2026] px-3 py-2 text-xs font-semibold text-[#f7f1e8] hover:bg-[#932830] disabled:opacity-50"
                  >
                    Unirse
                  </button>
                </div>
              </div>
            </div>

            <div className="rounded border border-[#63d2ba]/35 bg-[#0e1c20] p-3 text-xs text-[#c7e4df]">
              <div className="font-semibold text-[#63f2cf]">
                ¿Cómo se juegan los retos online entre 2 personas?
              </div>
              <ol className="mt-1.5 list-decimal space-y-1 pl-4 text-[11px] leading-snug text-[#b5d2cd]">
                <li>
                  Uno crea la sala y comparte el <strong>código de 4 letras</strong> (el otro abre el mismo enlace y se une).
                </li>
                <li>
                  Dentro del juego pulsa <strong>Retos [H]</strong>, elige un juego (Ataúdes, Triqui, Demeter o Tarot) y pulsa <strong>&ldquo;Retar en Online (2P)&rdquo;</strong>.
                </li>
                <li>
                  El reto se abre <strong>en ambas pantallas a la vez con el mismo tablero</strong> y ves la barra de avance y puntaje de tu compañero en vivo (<strong>Duelo 1v1</strong> o <strong>Cooperativo</strong>).
                </li>
              </ol>
            </div>
          </div>
        ) : (
          <div className="mt-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded border border-[#63d2ba]/45 bg-[#122022] p-4">
              <div>
                <div className="text-xs text-[#9cb2ad]">Código de Expedición</div>
                <div className="mt-0.5 font-mono-tabular text-3xl font-bold tracking-[0.25em] text-[#f2ebe0]">
                  {room.code}
                </div>
              </div>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-2 rounded border border-white/20 bg-[#192c2e] px-3.5 py-2 text-xs font-medium text-[#e2faf4] hover:bg-[#223c3f]"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>{copied ? 'Copiado' : 'Copiar código'}</span>
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-medium text-[#b5c2be]">
                <Users className="h-4 w-4 text-[#63d2ba]" />
                <span>Exploradores conectados ({playersList.filter((p) => p.connected).length}/2)</span>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {playersList.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between rounded border border-white/10 bg-[#151b20] px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-[#f2ebe0]">{p.name}</div>
                      <div className="text-[11px] text-[#9cb2ad]">
                        {p.role === 'erudite' ? 'El Erudito (Jonathan / Mina)' : 'El Prometeo (Víctor / Criatura)'}
                      </div>
                    </div>
                    <span className="font-mono-tabular text-[11px] text-[#63d2ba]">
                      {p.connected ? 'En línea' : 'Reconectando'}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-white/10 pt-4">
              <span className="text-xs text-[#9aa8a4]">
                Puedes entrar ahora; tu compañero podrá unirse en cualquier momento con el código.
              </span>
              <button
                type="button"
                onClick={onEnterGame}
                className="rounded border border-[#d4af72]/70 bg-[#7a2026] px-5 py-2.5 text-xs font-semibold text-[#f7f1e8] hover:bg-[#932830] whitespace-nowrap shrink-0"
              >
                Entrar al Mundo 3D
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
