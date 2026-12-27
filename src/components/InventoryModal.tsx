import React, { useState } from 'react';
import {
  Award,
  Coins,
  FileText,
  FlaskConical,
  KeyRound,
  Shield,
  Sparkles,
  Sword,
  X,
  Zap,
} from 'lucide-react';
import {
  ITEM_CATALOG,
  ItemCategory,
  PERSONA_RPG_BONUSES,
  RpgSaveData,
  SkillUpgradeId,
  computeEffectivePlayerStats,
  xpNeededForLevel,
} from '../game/rpgSystem';

interface InventoryModalProps {
  open: boolean;
  save: RpgSaveData;
  onClose: () => void;
  onEquipWeapon: (itemId: string) => void;
  onUsePotion: (itemId: string) => void;
  onToggleRelic: (itemId: string) => void;
  onUpgradeSkill: (skillId: SkillUpgradeId) => void;
}

const CATEGORY_TABS: Array<{ id: 'all' | ItemCategory; label: string }> = [
  { id: 'all', label: 'Todo' },
  { id: 'weapon', label: 'Armas' },
  { id: 'potion', label: 'Pociones' },
  { id: 'key', label: 'Llaves' },
  { id: 'relic', label: 'Reliquias' },
  { id: 'document', label: 'Documentos' },
];

export const InventoryModal: React.FC<InventoryModalProps> = ({
  open,
  save,
  onClose,
  onEquipWeapon,
  onUsePotion,
  onToggleRelic,
  onUpgradeSkill,
}) => {
  const [tab, setTab] = useState<'all' | ItemCategory>('all');

  if (!open) return null;

  const stats = computeEffectivePlayerStats(save);
  const personaBonus = PERSONA_RPG_BONUSES[save.persona];
  const xpReq = xpNeededForLevel(save.level);
  const xpPct = Math.min(100, Math.round((save.xp / xpReq) * 100));

  const filteredEntries = save.inventory.filter((entry) => {
    const item = ITEM_CATALOG[entry.itemId];
    if (!item || entry.quantity <= 0) return false;
    if (tab === 'all') return true;
    if (tab === 'document') return item.category === 'document' || item.category === 'special';
    return item.category === tab;
  });

  const skillsList: Array<{
    id: SkillUpgradeId;
    name: string;
    desc: string;
    rank: number;
  }> = [
    { id: 'vitality', name: 'Vitalidad', desc: '+20 Salud Máx.', rank: save.skills.vitality },
    { id: 'strength', name: 'Fuerza', desc: '+15% Daño cuerpo/estaca', rank: save.skills.strength },
    { id: 'stealth', name: 'Sigilo', desc: '-12% detección', rank: save.skills.stealth },
    { id: 'volta', name: 'Volta / Energía', desc: '+15 Energía y regen', rank: save.skills.volta },
  ];

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/82 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Inventario y Progresión RPG"
    >
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded border border-[#b08d57]/55 bg-[#101218] text-[#e6dfd5] shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/10 px-6 py-4">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-mono-tabular uppercase tracking-wider text-[#f5cf87]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>{personaBonus.title} · Nivel {save.level}</span>
            </div>
            <h2 className="mt-0.5 font-display text-xl font-semibold text-[#f5efe6]">
              Inventario, Equipo y Habilidades [I]
            </h2>
          </div>
          <button
            type="button"
            aria-label="Cerrar inventario"
            onClick={onClose}
            className="rounded border border-white/15 p-1.5 text-[#b5ada0] hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="gothic-scroll flex-1 space-y-4 overflow-y-auto px-6 py-4">
          {/* RPG Summary Cards */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 font-mono-tabular">
            <div className="rounded border border-[#d4af72]/35 bg-[#16151c] p-2.5">
              <div className="flex items-center gap-1.5 text-[10px] text-[#b5ada0]">
                <Coins className="h-3.5 w-3.5 text-[#ffd166]" />
                <span>MONEDAS DE ORO</span>
              </div>
              <div className="mt-1 text-lg font-semibold text-[#ffd166]">{save.gold}</div>
            </div>
            <div className="rounded border border-[#5cc4ff]/35 bg-[#121a26] p-2.5">
              <div className="flex items-center gap-1.5 text-[10px] text-[#b5ada0]">
                <Award className="h-3.5 w-3.5 text-[#72d4ff]" />
                <span>EXPERIENCIA ({xpPct}%)</span>
              </div>
              <div className="mt-1 text-sm font-semibold text-[#e6f3ff]">
                {save.xp} / {xpReq} XP
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-sm bg-[#0b1018]">
                <div className="h-full bg-[#5cc4ff]" style={{ width: `${xpPct}%` }} />
              </div>
            </div>
            <div className="rounded border border-[#b5333c]/40 bg-[#1c1316] p-2.5">
              <div className="flex items-center gap-1.5 text-[10px] text-[#b5ada0]">
                <Shield className="h-3.5 w-3.5 text-[#ff737d]" />
                <span>SALUD MÁX / DEF</span>
              </div>
              <div className="mt-1 text-sm font-semibold text-[#ffd6d9]">
                {stats.maxHp} HP · -{Math.round(stats.defenseReduction * 100)}% daño
              </div>
            </div>
            <div className="rounded border border-[#63d2ba]/40 bg-[#121f1d] p-2.5">
              <div className="flex items-center gap-1.5 text-[10px] text-[#b5ada0]">
                <Zap className="h-3.5 w-3.5 text-[#63f2cf]" />
                <span>PODER / VOLTA</span>
              </div>
              <div className="mt-1 text-sm font-semibold text-[#c7fff1]">
                +{stats.attackBonus} ATQ · {stats.maxEnergy} EN
              </div>
            </div>
          </div>

          {/* Character Perk & Skill Upgrades */}
          <div className="rounded border border-[#b08d57]/35 bg-[#141720] p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs text-[#f2d9a7]">
                <strong>Ventaja del Personaje:</strong> {personaBonus.perkSummary}
              </div>
              <span className="rounded border border-[#ffd166]/60 bg-[#2a2112] px-2.5 py-0.5 text-[11px] font-mono-tabular font-semibold text-[#ffd166]">
                Puntos de Habilidad: {save.skillPoints}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {skillsList.map((sk) => (
                <div
                  key={sk.id}
                  className="flex flex-col justify-between rounded border border-white/10 bg-[#0e1017] p-2.5 text-xs"
                >
                  <div>
                    <div className="flex items-center justify-between font-semibold text-[#f2ebe0]">
                      <span>{sk.name}</span>
                      <span className="font-mono-tabular text-[#72d4ff]">{sk.rank}/5</span>
                    </div>
                    <p className="mt-0.5 text-[10px] text-[#9c9488]">{sk.desc}</p>
                  </div>
                  <button
                    type="button"
                    disabled={save.skillPoints <= 0 || sk.rank >= 5}
                    onClick={() => onUpgradeSkill(sk.id)}
                    className="mt-2 rounded border border-[#d4af72]/50 bg-[#241b12] px-2 py-1 text-[11px] font-semibold text-[#ffe6be] hover:bg-[#362819] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {sk.rank >= 5 ? 'Máximo' : 'Mejorar (+1)'}
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Category Tabs */}
          <div className="flex flex-wrap gap-1.5">
            {CATEGORY_TABS.map((t) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`rounded border px-3 py-1 text-xs font-medium transition-colors ${
                    active
                      ? 'border-[#f5cf87] bg-[#2a1f16] text-[#ffe9be]'
                      : 'border-white/15 bg-[#151822] text-[#a8a095] hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>

          {/* Items Grid */}
          {filteredEntries.length === 0 ? (
            <div className="rounded border border-white/10 bg-[#14161e] p-6 text-center text-xs text-[#9c9488]">
              Aún no has obtenido objetos en esta categoría. Explora cajones, armarios y cofres.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {filteredEntries.map((entry) => {
                const item = ITEM_CATALOG[entry.itemId];
                if (!item) return null;
                const isEquippedWeapon = save.equippedWeaponId === item.id;
                const isEquippedRelic = save.equippedRelicIds.includes(item.id);
                const rarityBorder =
                  item.rarity === 'legendary'
                    ? 'border-[#ffd166]/65 bg-[#1e1810]'
                    : item.rarity === 'cursed'
                      ? 'border-[#d94848]/65 bg-[#221216]'
                      : item.rarity === 'special'
                        ? 'border-[#63d2ba]/50 bg-[#121f21]'
                        : 'border-white/15 bg-[#151821]';

                return (
                  <div
                    key={item.id}
                    className={`flex flex-col justify-between rounded border p-3 ${rarityBorder}`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          {item.category === 'weapon' && (
                            <Sword className="h-4 w-4 shrink-0 text-[#f5cf87]" />
                          )}
                          {item.category === 'potion' && (
                            <FlaskConical className="h-4 w-4 shrink-0 text-[#63f2cf]" />
                          )}
                          {item.category === 'key' && (
                            <KeyRound className="h-4 w-4 shrink-0 text-[#ffd166]" />
                          )}
                          {item.category === 'relic' && (
                            <Sparkles className="h-4 w-4 shrink-0 text-[#9d7bff]" />
                          )}
                          {(item.category === 'document' || item.category === 'special') && (
                            <FileText className="h-4 w-4 shrink-0 text-[#72d4ff]" />
                          )}
                          <span className="text-xs font-semibold text-[#f5efe6]">
                            {item.name}
                          </span>
                        </div>
                        <span className="font-mono-tabular text-[11px] text-[#c99e52]">
                          x{entry.quantity}
                        </span>
                      </div>

                      <div className="mt-1 text-[11px] font-medium text-[#7fe3b6]">
                        {item.effectLabel}
                      </div>
                      <p className="mt-1 text-[11px] leading-snug text-[#b5ada0]">
                        {item.description}
                      </p>
                    </div>

                    <div className="mt-2.5 flex justify-end">
                      {item.category === 'weapon' && (
                        <button
                          type="button"
                          onClick={() => onEquipWeapon(item.id)}
                          className={`rounded border px-3 py-1 text-[11px] font-semibold ${
                            isEquippedWeapon
                              ? 'border-[#63f2cf] bg-[#14332d] text-[#a7fff0]'
                              : 'border-[#d4af72]/60 bg-[#291e14] text-[#ffe5be] hover:bg-[#3b2a1b]'
                          }`}
                        >
                          {isEquippedWeapon ? '✓ Equipada' : 'Equipar Arma'}
                        </button>
                      )}
                      {item.category === 'potion' && (
                        <button
                          type="button"
                          onClick={() => onUsePotion(item.id)}
                          className="rounded border border-[#63d2ba]/60 bg-[#142c29] px-3 py-1 text-[11px] font-semibold text-[#b8fff0] hover:bg-[#1b3d39]"
                        >
                          Beber Poción
                        </button>
                      )}
                      {item.category === 'relic' && (
                        <button
                          type="button"
                          onClick={() => onToggleRelic(item.id)}
                          className={`rounded border px-3 py-1 text-[11px] font-semibold ${
                            isEquippedRelic
                              ? 'border-[#9d7bff] bg-[#221938] text-[#dfd1ff]'
                              : 'border-white/20 bg-[#1b1e29] text-[#dcd5c9] hover:bg-[#272b3b]'
                          }`}
                        >
                          {isEquippedRelic ? '✓ Portando' : 'Equipar Reliquia'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end border-t border-white/10 px-6 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-white/15 bg-[#191c26] px-5 py-2 text-xs font-medium text-[#e6dfd5] hover:bg-[#232734]"
          >
            Volver al Juego
          </button>
        </div>
      </div>
    </div>
  );
};
