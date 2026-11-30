/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AchievementIconType } from '../achievementsSystem';
import { AchievementTier } from '../types';
import { Som } from '../sound';
import { useGameState } from '../useGameState';
import { CloseCrossIcon } from './GameIcons';

export interface AchievementPixelIconProps {
  iconType: AchievementIconType;
  size?: number;
  locked?: boolean;
}

export const AchievementPixelIcon: React.FC<AchievementPixelIconProps> = ({
  iconType,
  size = 28,
  locked = false,
}) => {
  const filterClass = locked ? 'grayscale opacity-50' : '';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={`shrink-0 ${filterClass}`}
      aria-hidden="true"
    >
      {iconType === 'scroll' && (
        <>
          <rect x="3" y="2" width="10" height="2" fill="#d97706" />
          <rect x="2" y="2" width="1" height="2" fill="#fde047" />
          <rect x="13" y="2" width="1" height="2" fill="#fde047" />
          <rect x="4" y="4" width="8" height="8" fill="#fef3c7" />
          <rect x="3" y="12" width="10" height="2" fill="#d97706" />
          <rect x="5" y="6" width="6" height="1" fill="#10b981" />
          <rect x="5" y="8" width="4" height="1" fill="#92400e" />
          <rect x="5" y="10" width="5" height="1" fill="#92400e" />
        </>
      )}

      {iconType === 'compass' && (
        <>
          <rect x="4" y="2" width="8" height="12" fill="#0f172a" />
          <rect x="2" y="4" width="12" height="8" fill="#0f172a" />
          <rect x="4" y="3" width="8" height="10" fill="#0284c7" />
          <rect x="3" y="4" width="10" height="8" fill="#38bdf8" />
          <rect x="5" y="5" width="6" height="6" fill="#e0f2fe" />
          <rect x="7" y="4" width="2" height="4" fill="#ef4444" />
          <rect x="7" y="8" width="2" height="4" fill="#1e293b" />
          <rect x="7" y="7" width="2" height="2" fill="#facc15" />
        </>
      )}

      {iconType === 'trophy' && (
        <>
          <rect x="4" y="2" width="8" height="6" fill="#facc15" />
          <rect x="2" y="3" width="2" height="3" fill="#eab308" />
          <rect x="12" y="3" width="2" height="3" fill="#eab308" />
          <rect x="5" y="3" width="2" height="3" fill="#fef9c3" />
          <rect x="6" y="8" width="4" height="2" fill="#d97706" />
          <rect x="7" y="10" width="2" height="2" fill="#f59e0b" />
          <rect x="4" y="12" width="8" height="2" fill="#92400e" />
          <rect x="5" y="12" width="6" height="1" fill="#fde047" />
        </>
      )}

      {iconType === 'crown' && (
        <>
          <rect x="2" y="5" width="2" height="6" fill="#facc15" />
          <rect x="7" y="3" width="2" height="8" fill="#fde047" />
          <rect x="12" y="5" width="2" height="6" fill="#facc15" />
          <rect x="4" y="7" width="3" height="4" fill="#eab308" />
          <rect x="9" y="7" width="3" height="4" fill="#eab308" />
          <rect x="2" y="11" width="12" height="3" fill="#b45309" />
          <rect x="4" y="12" width="2" height="1" fill="#38bdf8" />
          <rect x="7" y="12" width="2" height="1" fill="#ef4444" />
          <rect x="10" y="12" width="2" height="1" fill="#22c55e" />
        </>
      )}

      {iconType === 'eye' && (
        <>
          <rect x="3" y="5" width="10" height="6" fill="#0f172a" />
          <rect x="2" y="6" width="12" height="4" fill="#e0f2fe" />
          <rect x="4" y="5" width="8" height="6" fill="#f8fafc" />
          <rect x="6" y="5" width="4" height="6" fill="#0284c7" />
          <rect x="7" y="6" width="2" height="4" fill="#0f172a" />
          <rect x="6" y="6" width="1" height="1" fill="#ffffff" />
        </>
      )}

      {iconType === 'steel' && (
        <>
          <rect x="3" y="2" width="10" height="8" fill="#64748b" />
          <rect x="4" y="3" width="8" height="6" fill="#cbd5e1" />
          <rect x="4" y="10" width="8" height="3" fill="#475569" />
          <rect x="6" y="13" width="4" height="1" fill="#334155" />
          <rect x="5" y="4" width="2" height="2" fill="#f8fafc" />
          <rect x="7" y="6" width="2" height="4" fill="#a855f7" />
          <rect x="6" y="7" width="4" height="2" fill="#c084fc" />
        </>
      )}

      {iconType === 'alchemy' && (
        <>
          <rect x="6" y="2" width="4" height="2" fill="#d97706" />
          <rect x="7" y="4" width="2" height="2" fill="#bae6fd" />
          <rect x="5" y="6" width="6" height="2" fill="#38bdf8" />
          <rect x="3" y="8" width="10" height="5" fill="#22c55e" />
          <rect x="4" y="13" width="8" height="1" fill="#15803d" />
          <rect x="5" y="9" width="2" height="2" fill="#bbf7d0" />
          <rect x="9" y="10" width="2" height="2" fill="#fde047" />
        </>
      )}

      {iconType === 'lightning' && (
        <>
          <rect x="7" y="1" width="5" height="2" fill="#fef08a" />
          <rect x="6" y="3" width="5" height="2" fill="#facc15" />
          <rect x="4" y="5" width="5" height="2" fill="#facc15" />
          <rect x="3" y="7" width="9" height="2" fill="#fde047" />
          <rect x="7" y="9" width="4" height="2" fill="#f59e0b" />
          <rect x="6" y="11" width="3" height="2" fill="#f59e0b" />
          <rect x="5" y="13" width="2" height="2" fill="#d97706" />
        </>
      )}

      {iconType === 'rhythm' && (
        <>
          <rect x="7" y="1" width="2" height="2" fill="#fde047" />
          <rect x="6" y="3" width="4" height="2" fill="#facc15" />
          <rect x="2" y="5" width="12" height="3" fill="#f97316" />
          <rect x="4" y="8" width="8" height="3" fill="#ea580c" />
          <rect x="3" y="11" width="4" height="3" fill="#facc15" />
          <rect x="9" y="11" width="4" height="3" fill="#facc15" />
          <rect x="6" y="6" width="4" height="2" fill="#fef9c3" />
        </>
      )}
    </svg>
  );
};

function getTierStyles(tier: AchievementTier): {
  label: string;
  outerBorder: string;
  badgeBg: string;
  badgeText: string;
  iconBg: string;
} {
  if (tier === 'gold') {
    return {
      label: 'OURO',
      outerBorder: 'border-[#facc15]',
      badgeBg: 'bg-[#78350f] border-[#fde047]',
      badgeText: 'text-[#fde047]',
      iconBg: 'bg-[#29170a] border-[#facc15]',
    };
  }
  if (tier === 'silver') {
    return {
      label: 'PRATA',
      outerBorder: 'border-[#cbd5e1]',
      badgeBg: 'bg-[#1e293b] border-[#94a3b8]',
      badgeText: 'text-[#e2e8f0]',
      iconBg: 'bg-[#0f172a] border-[#cbd5e1]',
    };
  }
  return {
    label: 'BRONZE',
    outerBorder: 'border-[#d97706]',
    badgeBg: 'bg-[#451a03] border-[#f59e0b]',
    badgeText: 'text-[#fcd34d]',
    iconBg: 'bg-[#1c1008] border-[#d97706]',
  };
}

const AUTO_DISMISS_MS = 4600;

export const AchievementToastOverlay: React.FC = () => {
  const { pendingAchievementToasts, dismissAchievementToast } = useGameState();
  const activeToast = pendingAchievementToasts[0] ?? null;
  const lastPlayedIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!activeToast) {
      lastPlayedIdRef.current = null;
      return;
    }

    if (lastPlayedIdRef.current !== activeToast.id) {
      lastPlayedIdRef.current = activeToast.id;
      Som.achievementUnlock(activeToast.tier);
    }

    const timer = setTimeout(() => {
      dismissAchievementToast(activeToast.id);
    }, AUTO_DISMISS_MS);

    return () => clearTimeout(timer);
  }, [activeToast, dismissAchievementToast]);

  const remainingCount = Math.max(0, pendingAchievementToasts.length - 1);

  return (
    <div
      className="fixed top-14 sm:top-16 right-2.5 sm:right-4 z-[85] pointer-events-none max-w-[calc(100vw-20px)] w-[300px] sm:w-[332px]"
      aria-live="polite"
      aria-atomic="true"
    >
      <AnimatePresence mode="wait">
        {activeToast && (() => {
          const tierStyle = getTierStyles(activeToast.tier);
          return (
            <motion.div
              key={activeToast.id}
              initial={{ x: 48, opacity: 0, scale: 0.94 }}
              animate={{ x: 0, opacity: 1, scale: 1 }}
              exit={{ x: 48, opacity: 0, scale: 0.94 }}
              transition={{ duration: 0.22 }}
              onClick={() => dismissAchievementToast(activeToast.id)}
              role="status"
              title="Clique para fechar notificação"
              className={`pointer-events-auto cursor-pointer select-none bg-[#17110d] border-4 ${tierStyle.outerBorder} shadow-[0_0_0_2px_#090d16,0_14px_34px_rgba(0,0,0,0.92)] p-2.5 sm:p-3 text-[#fef3c7]`}
            >
              <div className="flex items-start gap-2.5">
                <div
                  className={`w-11 h-11 border-2 ${tierStyle.iconBg} flex items-center justify-center shrink-0 shadow-inner`}
                >
                  <AchievementPixelIcon iconType={activeToast.iconType} size={28} />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="font-pixel text-[7.5px] text-[#fde047] uppercase tracking-wider truncate">
                      CONQUISTA DESBLOQUEADA!
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        dismissAchievementToast(activeToast.id);
                      }}
                      aria-label="Fechar notificação de conquista"
                      className="w-5 h-5 bg-[#29190e] hover:bg-[#7f1d1d] border border-[#92400e] flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <CloseCrossIcon size={10} />
                    </button>
                  </div>

                  <div className="font-display text-sm sm:text-[15px] text-white leading-tight mt-0.5 truncate">
                    {activeToast.title}
                  </div>

                  <p className="font-dialogue text-[11.5px] text-amber-100/90 leading-snug mt-0.5 line-clamp-2">
                    {activeToast.description}
                  </p>

                  <div className="mt-1.5 flex items-center justify-between gap-2 text-[8px] font-pixel uppercase">
                    <span className={`px-1.5 py-0.5 border ${tierStyle.badgeBg} ${tierStyle.badgeText}`}>
                      MEDALHA {tierStyle.label}
                    </span>
                    {remainingCount > 0 && (
                      <span className="text-amber-300 tabular-nums">+{remainingCount} na fila</span>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          );
        })()}
      </AnimatePresence>
    </div>
  );
};
