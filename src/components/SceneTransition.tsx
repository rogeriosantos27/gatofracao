/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { LuckyPawIcon, GoldenSparkleIcon, SwordsClashIcon, ToriiGateIcon, CompassRoseIcon } from './GameIcons';

export interface TransitionBannerInfo {
  title?: string;
  subtitle?: string;
  badge?: string;
  biome?: string;
  sportEmblem?: string;
}

interface SceneTransitionProps {
  phase: 'idle' | 'in' | 'swap' | 'out';
  bannerInfo?: TransitionBannerInfo | null;
  variant?: 'byobu' | 'iris';
  reducedMotion?: boolean;
}

export const SceneTransition: React.FC<SceneTransitionProps> = ({
  phase,
  bannerInfo,
  variant = 'byobu',
  reducedMotion = false,
}) => {
  const isVisible = phase !== 'idle';
  const isClosed = phase === 'in' || phase === 'swap';
  const quickDur = reducedMotion ? 0.01 : 0.24;
  const irisDur = reducedMotion ? 0.01 : 0.28;
  const byobuDur = reducedMotion ? 0.01 : 0.32;

  if (variant === 'iris') {
    return (
      <AnimatePresence>
        {isVisible && (
          <div
            className="fixed inset-0 z-50 pointer-events-none select-none overflow-hidden flex items-center justify-center"
            style={{ touchAction: 'none' }}
          >
            {/* Fade + Íris Radial 16-bits */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: isClosed ? 1 : 0 }}
              transition={{ duration: quickDur, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-0 bg-[#0b0f19]"
            />
            <motion.div
              initial={{ scale: reducedMotion ? 1 : 2.2, opacity: 0 }}
              animate={{
                scale: reducedMotion ? 1 : isClosed ? 1 : 2.4,
                opacity: isClosed ? 1 : 0,
              }}
              transition={{ duration: irisDur, ease: [0.16, 1, 0.3, 1] }}
              className="relative w-[135vmax] h-[135vmax] rounded-full border-[18px] border-amber-500/80 bg-[radial-gradient(circle_at_center,rgba(15,23,42,0.88)_0%,rgba(9,13,22,0.98)_46%,#05070e_72%)] flex items-center justify-center"
            >
              <div className="flex flex-col items-center justify-center gap-2 text-center px-4">
                <div className="w-16 h-16 rounded-full bg-amber-950/90 border-2 border-amber-400 flex items-center justify-center shadow-[0_0_24px_rgba(250,204,21,0.55)]">
                  <CompassRoseIcon size={32} className="text-amber-300" />
                </div>
                {bannerInfo?.title && (
                  <div className="font-pixel text-[10px] sm:text-xs text-amber-200 tracking-widest uppercase">
                    {bannerInfo.title}
                  </div>
                )}
                {bannerInfo?.subtitle && (
                  <div className="font-dialogue text-xs text-amber-300/85">
                    {bannerInfo.subtitle}
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    );
  }

  return (
    <AnimatePresence>
      {isVisible && (
        <div
          className="fixed inset-0 z-50 pointer-events-none select-none overflow-hidden flex items-center justify-center"
          style={{ touchAction: 'none' }}
        >
          {/* LEFT BYŌBU SCREEN (Gold Leaf Washi with Black Lacquer Frame) */}
          <motion.div
            initial={{ x: '-100%' }}
            animate={{ x: isClosed ? '0%' : '-100%' }}
            transition={{
              duration: byobuDur,
              ease: [0.16, 1, 0.3, 1],
            }}
            className="absolute top-0 bottom-0 left-0 w-1/2 bg-gradient-to-br from-amber-500 via-amber-600 to-amber-700 border-r-4 border-stone-950 shadow-[10px_0_30px_rgba(0,0,0,0.85)] overflow-hidden"
          >
            {/* Washi Gold Foil Texture Overlay */}
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(254,240,138,0.35),transparent_60%)]" />
            <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#78350f_1px,transparent_1px)] [background-size:16px_16px]" />

            {/* Traditional Byōbu Folding Screen Panels (Vertical Slats) */}
            <div className="absolute inset-y-0 right-0 w-full flex justify-between px-4 sm:px-8 pointer-events-none opacity-25">
              <div className="w-[1.5px] h-full bg-amber-950" />
              <div className="w-[1.5px] h-full bg-amber-950" />
              <div className="w-[1.5px] h-full bg-amber-950" />
            </div>

            {/* Lacquer Top & Bottom Beams */}
            <div className="absolute top-0 inset-x-0 h-4 bg-stone-950 border-b border-amber-400/80 shadow-md flex items-center justify-between px-3">
              <div className="w-2.5 h-2.5 border border-amber-300 rotate-45 bg-amber-500" />
              <div className="w-2.5 h-2.5 border border-amber-300 rotate-45 bg-amber-500" />
            </div>
            <div className="absolute bottom-0 inset-x-0 h-4 bg-stone-950 border-t border-amber-400/80 shadow-md flex items-center justify-between px-3">
              <div className="w-2.5 h-2.5 border border-amber-300 rotate-45 bg-amber-500" />
              <div className="w-2.5 h-2.5 border border-amber-300 rotate-45 bg-amber-500" />
            </div>
          </motion.div>

          {/* RIGHT BYŌBU SCREEN (Gold Leaf Washi with Black Lacquer Frame) */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: isClosed ? '0%' : '100%' }}
            transition={{
              duration: byobuDur,
              ease: [0.16, 1, 0.3, 1],
            }}
            className="absolute top-0 bottom-0 right-0 w-1/2 bg-gradient-to-bl from-amber-500 via-amber-600 to-amber-700 border-l-4 border-stone-950 shadow-[-10px_0_30px_rgba(0,0,0,0.85)] overflow-hidden"
          >
            {/* Washi Gold Foil Texture Overlay */}
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(254,240,138,0.35),transparent_60%)]" />
            <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#78350f_1px,transparent_1px)] [background-size:16px_16px]" />

            {/* Traditional Byōbu Folding Screen Panels (Vertical Slats) */}
            <div className="absolute inset-y-0 left-0 w-full flex justify-between px-4 sm:px-8 pointer-events-none opacity-25">
              <div className="w-[1.5px] h-full bg-amber-950" />
              <div className="w-[1.5px] h-full bg-amber-950" />
              <div className="w-[1.5px] h-full bg-amber-950" />
            </div>

            {/* Lacquer Top & Bottom Beams */}
            <div className="absolute top-0 inset-x-0 h-4 bg-stone-950 border-b border-amber-400/80 shadow-md flex items-center justify-between px-3">
              <div className="w-2.5 h-2.5 border border-amber-300 rotate-45 bg-amber-500" />
              <div className="w-2.5 h-2.5 border border-amber-300 rotate-45 bg-amber-500" />
            </div>
            <div className="absolute bottom-0 inset-x-0 h-4 bg-stone-950 border-t border-amber-400/80 shadow-md flex items-center justify-between px-3">
              <div className="w-2.5 h-2.5 border border-amber-300 rotate-45 bg-amber-500" />
              <div className="w-2.5 h-2.5 border border-amber-300 rotate-45 bg-amber-500" />
            </div>
          </motion.div>

          {/* CENTRAL IMPERIAL SEAL & CONTEXTUAL CEREMONIAL BANNER */}
          <motion.div
            initial={{ scale: reducedMotion ? 1 : 0.85, opacity: 0 }}
            animate={{
              scale: isClosed ? 1 : reducedMotion ? 1 : 0.85,
              opacity: isClosed ? 1 : 0,
            }}
            transition={{
              duration: quickDur,
              ease: [0.16, 1, 0.3, 1],
            }}
            className="relative z-10 flex flex-col items-center justify-center p-4 max-w-sm sm:max-w-md mx-auto"
          >
            {/* If entering an arena with specific provincial challenge */}
            {bannerInfo ? (
              <div className="game-frame-wood rounded-2xl p-4 sm:p-6 border-2 border-amber-400 shadow-[0_20px_60px_rgba(0,0,0,0.95)] flex flex-col items-center text-center relative overflow-hidden min-w-[280px] sm:min-w-[340px]">
                {/* Brass Corner Brackets */}
                <div className="game-corner-ornament game-corner-tl" />
                <div className="game-corner-ornament game-corner-tr" />
                <div className="game-corner-ornament game-corner-bl" />
                <div className="game-corner-ornament game-corner-br" />

                {/* Shinto Torii Crest */}
                <div className="w-12 h-12 rounded-full bg-gradient-to-b from-rose-700 via-rose-800 to-rose-950 border-2 border-amber-300 flex items-center justify-center shadow-md mb-2">
                  <SwordsClashIcon size={24} className="text-amber-200" />
                </div>

                {/* Badge Tag */}
                {bannerInfo.badge && (
                  <span className="stamp-inkan text-[9px] px-2.5 py-0.5 mb-2 font-bold tracking-widest text-amber-200 border-amber-400/80 bg-amber-950/60 shadow-sm">
                    {bannerInfo.badge}
                  </span>
                )}

                {/* Main Challenge Title */}
                <h3 className="text-base sm:text-xl font-display font-black text-amber-200 text-shadow-hero tracking-wider uppercase">
                  {bannerInfo.title || 'DESAFIO DE FRAÇÕES'}
                </h3>

                {/* Subtitle / Guardian Name */}
                {bannerInfo.subtitle && (
                  <p className="text-[11px] sm:text-xs font-dialogue text-amber-100/90 font-medium mt-1">
                    {bannerInfo.subtitle}
                  </p>
                )}

                {/* Sports Emblem Accent */}
                <div className="flex items-center gap-1.5 mt-3 pt-2 border-t border-amber-800/60 text-[10px] text-amber-300 font-display tracking-widest uppercase">
                  <GoldenSparkleIcon size={12} className="text-amber-400" />
                  <span>PREPARE-SE PARA A PARTIDA</span>
                  <GoldenSparkleIcon size={12} className="text-amber-400" />
                </div>
              </div>
            ) : (
              /* Classical Imperial Seal with Lucky Paw */
              <div className="flex flex-col items-center justify-center">
                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-gradient-to-b from-stone-950 via-rose-950 to-stone-900 border-3 border-amber-400 shadow-[0_16px_50px_rgba(0,0,0,0.95)] flex items-center justify-center relative overflow-hidden">
                  {/* Subtle spinning rays */}
                  <div
                    className={`absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(251,191,36,0.3),transparent_70%)] ${
                      reducedMotion ? '' : 'animate-pulse'
                    }`}
                  />
                  <div className="w-14 h-14 rounded-full border border-amber-300/80 border-dashed flex items-center justify-center">
                    <LuckyPawIcon size={34} className="text-amber-300 drop-shadow-[0_0_12px_rgba(251,191,36,0.8)]" />
                  </div>
                </div>

                <div className="mt-3 flex items-center gap-1.5 px-3 py-1 bg-stone-950/80 rounded-full border border-amber-400/80 shadow-md">
                  <ToriiGateIcon size={13} className="text-amber-300" />
                  <span className="text-[10px] sm:text-[11px] font-display font-bold text-amber-200 tracking-widest uppercase">
                    GATO FRAÇÃO
                  </span>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
