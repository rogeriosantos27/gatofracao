/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { LanternLightIcon, CloseCrossIcon } from './GameIcons';

interface OrientationBannerProps {
  isPortrait: boolean;
  isTouch: boolean;
}

export const OrientationBanner: React.FC<OrientationBannerProps> = ({
  isPortrait,
  isTouch,
}) => {
  const [dismissed, setDismissed] = useState(false);

  // Show only on touch devices in portrait orientation, if not dismissed by the user
  const shouldShow = isPortrait && isTouch && !dismissed;

  return (
    <AnimatePresence>
      {shouldShow && (
        <motion.aside
          initial={{ y: -60, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -60, opacity: 0 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          className="fixed top-2 inset-x-2 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 max-w-sm z-50 pointer-events-auto select-none"
          role="status"
          aria-live="polite"
        >
          <div className="game-hud-plaque border-2 border-amber-400 p-2.5 sm:p-3 rounded-2xl shadow-[0_12px_36px_rgba(0,0,0,0.92)] flex items-center justify-between gap-2.5 text-amber-100">
            {/* Rotating Phone Animation Icon */}
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-amber-600 to-amber-900 border border-amber-300 flex items-center justify-center shrink-0 shadow-sm">
              <svg viewBox="0 0 24 24" className="w-5 h-5 text-amber-200 animate-spin" style={{ animationDuration: '6s' }} fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="5" y="3" width="14" height="18" rx="2" strokeDasharray="4 2" />
                <path d="M12 18h.01" strokeLinecap="round" strokeWidth="2.5" />
                <path d="M18 10l3 2-3 2" fill="currentColor" strokeLinejoin="round" />
              </svg>
            </div>

            {/* Prompt Text */}
            <div className="flex-1 min-w-0 text-left">
              <div className="text-[9.5px] font-display text-amber-300 font-bold uppercase tracking-wider flex items-center gap-1">
                <LanternLightIcon size={12} className="text-amber-400 shrink-0" />
                <span>Gire seu aparelho</span>
              </div>
              <p className="text-[9px] text-amber-100/90 font-dialogue leading-tight mt-0.5">
                Para a melhor visão da Ilha, jogue com o celular na horizontal!
              </p>
            </div>

            {/* Action to dismiss & play in portrait */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setDismissed(true)}
                className="game-btn-stone min-h-[40px] px-2.5 py-1.5 rounded-lg text-[8.5px] font-display text-amber-300 border border-amber-600/70 hover:border-amber-400 active:scale-95"
                title="Continuar jogando em modo vertical"
              >
                JOGAR EM PÉ
              </button>
              <button
                type="button"
                onClick={() => setDismissed(true)}
                className="min-w-[44px] min-h-[44px] rounded-lg bg-stone-900/80 hover:bg-stone-800 border border-amber-800/80 flex items-center justify-center text-rose-300"
                title="Fechar aviso"
                aria-label="Fechar aviso de orientação"
              >
                <CloseCrossIcon size={11} />
              </button>
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
};
