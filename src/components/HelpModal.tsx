/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  AdventureGuideIcon,
  CloseCrossIcon,
  LanternLightIcon,
} from './GameIcons';

interface HelpModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const HelpModal: React.FC<HelpModalProps> = ({ isOpen, onClose }) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-stone-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 z-50 select-none overflow-y-auto"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.94, y: 16 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.94, y: 16 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="w-full max-w-md game-modal-frame rounded-2xl p-4 sm:p-5 relative border-2 border-amber-500 shadow-[0_20px_60px_rgba(0,0,0,0.98)] my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Traditional Shinto Brass Corner Brackets */}
            <div className="game-corner-ornament game-corner-tl" />
            <div className="game-corner-ornament game-corner-tr" />
            <div className="game-corner-ornament game-corner-bl" />
            <div className="game-corner-ornament game-corner-br" />

            {/* Close Button */}
            <button
              type="button"
              onClick={onClose}
              className="absolute top-3.5 right-3.5 game-btn-close z-10"
              title="Fechar Guia"
            >
              <CloseCrossIcon size={12} className="text-rose-200" />
            </button>

            {/* Header Banner */}
            <div className="text-center pb-2.5 mb-3 border-b border-amber-900/70 relative">
              <div className="inline-flex items-center gap-2 text-amber-300 font-display text-xs sm:text-sm uppercase tracking-widest text-shadow-hero">
                <AdventureGuideIcon size={16} className="text-amber-400" />
                <span>GUIA DO CAMPEÃO FRACIONÁRIO</span>
              </div>
            </div>

            {/* Controls and Keyboard Keycaps Guide */}
            <div className="space-y-2 sm:space-y-2.5 text-[10.5px] sm:text-xs text-amber-100 font-dialogue leading-relaxed mb-4">
              <div className="flex items-center justify-between gap-2 bg-[#1c120e] p-2.5 rounded-xl border border-amber-900/60 shadow-inner">
                <span className="text-amber-200">Andar livremente pela ilha e cruzar pontes:</span>
                <span className="game-keycap text-[8px] px-1.5 py-0.5 shrink-0">W, A, S, D / Setas</span>
              </div>

              <div className="flex items-center justify-between gap-2 bg-[#1c120e] p-2.5 rounded-xl border border-amber-900/60 shadow-inner">
                <span className="text-amber-200">Corrida rápida (Dash Ninja) com rastro e impulso:</span>
                <span className="game-keycap text-[8px] px-1.5 py-0.5 shrink-0">SHIFT</span>
              </div>

              <div className="flex items-center justify-between gap-2 bg-[#1c120e] p-2.5 rounded-xl border border-amber-900/60 shadow-inner">
                <span className="text-amber-200">Falar com personagens, ler placas e avançar diálogos:</span>
                <span className="game-keycap text-[8px] px-1.5 py-0.5 shrink-0">ESPAÇO / E / [A]</span>
              </div>

              <div className="flex items-center justify-between gap-2 bg-[#1c120e] p-2.5 rounded-xl border border-amber-900/60 shadow-inner">
                <span className="text-amber-200">Clique ou toque em qualquer lugar da tela:</span>
                <span className="game-keycap text-[8px] px-1.5 py-0.5 shrink-0">TOQUE / CLIQUE</span>
              </div>

              <div className="flex items-center justify-between gap-2 bg-[#1c120e] p-2.5 rounded-xl border border-amber-900/60 shadow-inner">
                <span className="text-amber-200">Beber poção de cura instantânea (+35 HP):</span>
                <span className="game-keycap game-keycap-emerald text-[8px] px-1.5 py-0.5 shrink-0">P / [B]</span>
              </div>

              <div className="flex items-center justify-between gap-2 bg-[#1c120e] p-2.5 rounded-xl border border-amber-900/60 shadow-inner">
                <span className="text-amber-200">Abrir Carta Náutica / Mapa Completo da Ilha:</span>
                <span className="game-keycap text-[8px] px-1.5 py-0.5 shrink-0">M / MAPA</span>
              </div>

              <div className="flex items-center justify-between gap-2 bg-[#1c120e] p-2.5 rounded-xl border border-amber-900/60 shadow-inner">
                <span className="text-amber-200">Pausar a partida ou fechar janelas:</span>
                <span className="game-keycap game-keycap-rose text-[8px] px-1.5 py-0.5 shrink-0">ESC</span>
              </div>

              {/* Secret Tip Box */}
              <div className="border-t border-amber-900/70 pt-2.5 text-[10px] sm:text-[11px] text-amber-300 font-dialogue leading-snug flex items-start gap-1.5">
                <LanternLightIcon size={15} className="text-amber-400 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-amber-200">Segredo da Ilha:</strong> Abra os baús dourados para encontrar mais poções! Desafie os 7 Campeões nas províncias sagradas — incluindo os Irmãos Oni no Campo de Lava!
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-full game-btn-torii py-3 sm:py-3.5 text-white font-display text-xs sm:text-sm rounded-2xl cursor-pointer tracking-wider shadow-lg"
            >
              FECHAR GUIA
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
