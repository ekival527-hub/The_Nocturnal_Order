import React, { useState } from 'react';
import { X } from 'lucide-react';
import { GDD_SECTIONS } from '../game/gddData';

interface GddModalProps {
  open: boolean;
  onClose: () => void;
}

export const GddModal: React.FC<GddModalProps> = ({ open, onClose }) => {
  const [activeId, setActiveId] = useState(GDD_SECTIONS[0].id);

  if (!open) return null;

  const activeSection =
    GDD_SECTIONS.find((s) => s.id === activeId) || GDD_SECTIONS[0];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Documento de Diseño y Especificación Técnica (GDD)"
    >
      <div className="flex h-[90vh] w-full max-w-6xl flex-col overflow-hidden rounded border border-[#b08d57]/45 bg-[#0c0e13] text-[#e6dfd5] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-white/10 px-6 py-4">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-semibold text-[#f2ebe0]">
              Documento de Diseño de Videojuego y Arquitectura 3D
            </h2>
            <p className="text-xs text-[#a8a095]">
              Especificación técnica lista para producción en Unity 6 + Netcode y prototipo web Three.js
            </p>
          </div>
          <button
            type="button"
            aria-label="Cerrar documento de diseño"
            onClick={onClose}
            className="rounded border border-white/15 p-2 text-[#b5ada0] hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body: Sidebar + Content */}
        <div className="flex flex-1 flex-col overflow-hidden md:flex-row">
          <nav
            aria-label="Secciones del documento de diseño"
            className="gothic-scroll flex shrink-0 gap-1 overflow-x-auto border-b border-white/10 bg-[#10131a] p-3 md:w-64 md:flex-col md:overflow-y-auto md:border-b-0 md:border-r"
          >
            {GDD_SECTIONS.map((sec) => {
              const isSelected = sec.id === activeSection.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setActiveId(sec.id)}
                  className={`flex items-center gap-2.5 rounded px-3 py-2 text-left text-xs transition-colors whitespace-nowrap md:whitespace-normal shrink-0 ${
                    isSelected
                      ? 'bg-[#251d17] text-[#f5dfba] border border-[#b08d57]/45 font-semibold'
                      : 'text-[#b5ada0] hover:bg-white/5 hover:text-[#f2ebe0] border border-transparent'
                  }`}
                >
                  <span className="font-mono-tabular text-[11px] text-[#c99e52]">
                    {sec.number}.
                  </span>
                  <span>{sec.title}</span>
                </button>
              );
            })}
          </nav>

          <div className="gothic-scroll flex-1 overflow-y-auto p-6 sm:p-8">
            <div className="max-w-3xl space-y-8">
              <div className="border-b border-white/10 pb-4">
                <div className="font-mono-tabular text-xs text-[#c99e52]">
                  Sección {activeSection.number}
                </div>
                <h3 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-[#f5efe6]">
                  {activeSection.title}
                </h3>
                <p className="mt-1 text-sm text-[#a8a095]">{activeSection.subtitle}</p>
              </div>

              {activeSection.blocks.map((block) => (
                <section key={block.heading} className="space-y-4">
                  <h4 className="font-display text-lg font-semibold text-[#e6c994]">
                    {block.heading}
                  </h4>

                  {block.paragraphs.map((p, idx) => (
                    <p key={idx} className="text-sm leading-relaxed text-[#d9d0c3]">
                      {p}
                    </p>
                  ))}

                  {block.bullets && (
                    <ul className="space-y-2 border-t border-white/10 pt-3 text-sm leading-relaxed text-[#cfc6b8]">
                      {block.bullets.map((b, idx) => (
                        <li key={idx} className="flex gap-2.5">
                          <span className="font-mono-tabular text-[#c99e52]">·</span>
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {block.table && (
                    <div className="overflow-x-auto rounded border border-white/10">
                      <table className="w-full border-collapse text-left text-xs">
                        <thead className="bg-[#161a24] text-[#e6c994]">
                          <tr>
                            {block.table.headers.map((h) => (
                              <th key={h} className="border-b border-white/10 px-3 py-2.5 font-semibold">
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/10 bg-[#10131b] text-[#cfc6b8]">
                          {block.table.rows.map((row, rIdx) => (
                            <tr key={rIdx}>
                              {row.map((cell, cIdx) => (
                                <td key={cIdx} className="px-3 py-2.5 align-top leading-relaxed">
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
