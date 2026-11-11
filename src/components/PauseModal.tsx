/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Player, BiomeType } from '../types';
import {
  PauseSlatIcon,
  CloseCrossIcon,
  PlayArrowIcon,
  FullscreenIcon,
  AdventureGuideIcon,
  AudioSoundIcon,
  RestartGongIcon,
  LanternLightIcon,
  LuckyPawIcon,
  VitalityHeartIcon,
  PotionFlaskIcon,
  CrystalShardIcon,
  SportScrollIcon,
} from './GameIcons';

interface PauseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onResume: () => void;
  onToggleFullscreen: () => void;
  isFullscreen: boolean;
  onOpenHelp: () => void;
  onToggleSound: () => void;
  soundMuted: boolean;
  onRestartGame: () => void;
  player: Player;
  potionsCount: number;
  defeatedChampions: BiomeType[];
}

const CHAMPION_BIOMES: { biome: BiomeType; color: string; sport: string }[] = [
  { biome: 'BAMBU', color: '#10b981', sport: 'Ping Pong' },
  { biome: 'NEVE', color: '#38bdf8', sport: 'Escalada' },
  { biome: 'LAGO_LOTUS', color: '#ec4899', sport: 'Arquearia' },
  { biome: 'PALACIO_AGUA', color: '#06b6d4', sport: 'Nado' },
  { biome: 'CIDADE_SKATE', color: '#a855f7', sport: 'Skate' },
  { biome: 'DESERTO', color: '#f59e0b', sport: 'Maratona' },
  { biome: 'LAVA', color: '#ef4444', sport: 'Rugby' },
];

export const PauseModal: React.FC<PauseModalProps> = ({
  isOpen,
  onClose,
  onResume,
  onToggleFullscreen,
  isFullscreen,
  onOpenHelp,
  onToggleSound,
  soundMuted,
  onRestartGame,
  player,
  potionsCount,
  defeatedChampions,
}) => {
  const hpPct = Math.max(0, Math.min(100, (player.hp / player.maxHp) * 100));
  const score = player.cristais * 100 + Math.max(0, player.level - 1) * 50;
  const nonLavaCount = defeatedChampions.filter((b) => b !== 'LAVA').length;
  const remainingForOni = Math.max(0, 6 - nonLavaCount);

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
            className="w-full max-w-md game-modal-frame rounded-2xl p-4 sm:p-5 relative shadow-[0_20px_60px_rgba(0,0,0,0.98)] border-2 border-amber-500 my-auto"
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
              title="Fechar menu de pausa (ESC)"
            >
              <CloseCrossIcon size={12} className="text-rose-200" />
            </button>

            {/* Modal Title Banner */}
            <div className="text-center pb-2.5 mb-3 border-b border-amber-900/70 relative">
              <div className="inline-flex items-center gap-2 text-amber-300 font-display text-xs sm:text-sm uppercase tracking-widest text-shadow-hero">
                <PauseSlatIcon size={16} className="text-amber-400" />
                <span>JOGO PAUSADO</span>
                <span className="game-keycap game-keycap-rose text-[8px] px-1.5 py-0.5">ESC</span>
              </div>
            </div>

            {/* Hero Status Parchment Card */}
            <div className="game-parchment rounded-xl p-3 mb-3 border border-amber-700/60 shadow-inner">
              {/* Header: Hero Avatar & Level */}
              <div className="flex items-center gap-2.5 pb-2 border-b border-amber-900/30 mb-2">
                {/* Mini Lucky Portrait in Lacquer Frame */}
                <div className="w-9 h-9 rounded-full bg-[#1c140d] border border-amber-500/80 p-0.5 shadow-sm shrink-0 flex items-center justify-center">
                  <svg viewBox="0 0 32 32" className="w-8 h-8">
                    <polygon points="6,12 3,3 12,7" fill="#ea580c" />
                    <polygon points="26,12 29,3 20,7" fill="#1e293b" />
                    <circle cx="16" cy="18" r="11" fill="#ffffff" />
                    <path d="M 17,9 Q 24,11 23,19 Q 19,21 16,14 Z" fill="#ea580c" />
                    <rect x="5" y="12" width="22" height="4.5" rx="1.5" fill="#dc2626" />
                    <circle cx="16" cy="14.2" r="1.6" fill="#facc15" stroke="#78350f" strokeWidth="0.5" />
                    <ellipse cx="12" cy="19" rx="1.6" ry="2.2" fill="#047857" />
                    <ellipse cx="20" cy="19" rx="1.6" ry="2.2" fill="#047857" />
                    <polygon points="16,21.5 14.8,23 17.2,23" fill="#fb7185" />
                  </svg>
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <div className="font-dialogue font-black text-amber-950 text-xs sm:text-sm flex items-center gap-1 leading-none">
                      <span>LUCKY</span>
                      <LuckyPawIcon size={12} className="text-amber-900" />
                    </div>
                    <span className="bg-red-900 text-amber-200 text-[8.5px] font-display font-bold px-1.5 py-0.2 rounded-full border border-amber-400">
                      Nível {player.level}
                    </span>
                  </div>

                  {/* Energy Bar */}
                  <div className="mt-1 flex items-center gap-1.5">
                    <VitalityHeartIcon size={11} className="text-emerald-700 shrink-0" />
                    <div className="flex-1 h-2 bg-stone-900/40 rounded-full overflow-hidden p-[1px] border border-amber-900/40">
                      <div
                        className="h-full bg-gradient-to-r from-emerald-600 to-green-400 rounded-full transition-all"
                        style={{ width: `${hpPct}%` }}
                      />
                    </div>
                    <span className="font-mono text-[9px] font-bold text-amber-950 tabular-nums">
                      {player.hp}/{player.maxHp}
                    </span>
                  </div>
                </div>
              </div>

              {/* Grid of Key Adventure Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[10px] sm:text-xs">
                {/* Conquered Scrolls */}
                <div className="bg-amber-100/70 p-1.5 rounded-lg border border-amber-800/20">
                  <span className="text-amber-900/80 block text-[8px] font-display tracking-wider">PERGAMINHOS</span>
                  <div className="flex items-center gap-1 mt-0.5">
                    <strong className="text-red-900 font-dialogue font-black text-[11px] sm:text-xs">
                      {defeatedChampions.length}/7
                    </strong>
                    <div className="flex items-center gap-0.5">
                      {CHAMPION_BIOMES.map((cb) => {
                        const isWon = defeatedChampions.includes(cb.biome);
                        return (
                          <div
                            key={cb.biome}
                            className={`w-3 h-3 rounded-full flex items-center justify-center ${
                              isWon ? 'opacity-100 scale-105' : 'opacity-30 grayscale'
                            }`}
                            title={`${cb.sport}: ${isWon ? 'Conquistado' : 'Pendente'}`}
                          >
                            <SportScrollIcon biome={cb.biome} size={9} accentColor={cb.color} />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Crystals and Points */}
                <div className="bg-amber-100/70 p-1.5 rounded-lg border border-amber-800/20">
                  <span className="text-amber-900/80 block text-[8px] font-display tracking-wider">CRISTAIS & PONTOS</span>
                  <div className="flex items-center gap-1 text-amber-950 font-mono font-bold text-[10.5px] sm:text-[11.5px] mt-0.5">
                    <CrystalShardIcon size={12} className="text-cyan-700" />
                    <span>{player.cristais}/7</span>
                    <span className="text-amber-800 text-[8.5px]">({score}pts)</span>
                  </div>
                </div>

                {/* Healing Potions */}
                <div className="bg-amber-100/70 p-1.5 rounded-lg border border-amber-800/20">
                  <span className="text-amber-900/80 block text-[8px] font-display tracking-wider">POÇÕES DE CURA</span>
                  <div className="flex items-center gap-1 text-emerald-900 font-mono font-bold text-[10.5px] sm:text-[11.5px] mt-0.5">
                    <PotionFlaskIcon size={12} className="text-emerald-700" />
                    <span>{potionsCount} {potionsCount === 1 ? 'frasco' : 'frascos'}</span>
                  </div>
                </div>

                {/* Island Progress */}
                <div className="col-span-2 sm:col-span-3 bg-amber-100/70 p-1.5 rounded-lg border border-amber-800/20 flex items-center justify-between">
                  <span className="text-amber-900/80 text-[8.5px] font-display tracking-wider">OBJETIVO SAGRADO:</span>
                  <strong className="text-amber-950 font-dialogue font-bold text-[10px] sm:text-[11px]">
                    {defeatedChampions.length >= 6
                      ? '🌋 Portal Vulcânico do Oni Aberto!'
                      : `Restam ${remainingForOni} ${remainingForOni === 1 ? 'pergaminho' : 'pergaminhos'} para o Oni`}
                  </strong>
                </div>
              </div>
            </div>

            {/* Pause Action Buttons */}
            <div className="space-y-2 mb-3">
              {/* Primary Resume CTA */}
              <button
                type="button"
                onClick={onResume}
                className="w-full game-btn-torii py-3 sm:py-3.5 rounded-2xl font-display text-xs sm:text-sm cursor-pointer shadow-lg flex items-center justify-center gap-2 tracking-wider group relative overflow-hidden"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700 pointer-events-none" />
                <PlayArrowIcon size={16} className="fill-amber-300 text-amber-300" />
                <span className="font-black text-amber-100 tracking-widest">CONTINUAR JOGO</span>
              </button>

              {/* Fullscreen Mode Toggle */}
              <button
                type="button"
                onClick={onToggleFullscreen}
                className={`w-full game-btn-stone py-2.5 rounded-xl font-display text-[9.5px] sm:text-[11px] cursor-pointer flex items-center justify-center gap-2 tracking-wide border ${
                  isFullscreen ? 'border-amber-400 text-amber-300 shadow-[0_0_10px_rgba(245,158,11,0.35)]' : 'text-amber-200 border-amber-700/60'
                }`}
              >
                <FullscreenIcon isMaximized={isFullscreen} size={14} className="text-amber-300" />
                <span>{isFullscreen ? 'AJUSTAR PROPORÇÃO (MOLDURA)' : 'PREENCHER TODA A TELA (HORIZONTAL)'}</span>
              </button>

              {/* Guide / How to Play */}
              <button
                type="button"
                onClick={onOpenHelp}
                className="w-full game-btn-stone py-2.5 rounded-xl font-display text-[9.5px] sm:text-[11px] cursor-pointer flex items-center justify-center gap-2 text-amber-200 tracking-wide border border-amber-700/60"
              >
                <AdventureGuideIcon size={14} className="text-amber-300" />
                <span>COMO JOGAR & GUIA FRACIONÁRIO</span>
              </button>

              {/* Sound Audio Toggle */}
              <button
                type="button"
                onClick={onToggleSound}
                className="w-full game-btn-stone py-2.5 rounded-xl font-display text-[9.5px] sm:text-[11px] cursor-pointer flex items-center justify-center gap-2 text-amber-200 tracking-wide border border-amber-700/60"
              >
                <AudioSoundIcon muted={soundMuted} size={15} className={soundMuted ? 'text-rose-400' : 'text-amber-400'} />
                <span>ÁUDIO: {soundMuted ? 'DESLIGADO' : 'LIGADO'}</span>
              </button>

              {/* Restart / Back to Main Menu */}
              <button
                type="button"
                onClick={onRestartGame}
                className="w-full game-btn-stone hover:border-rose-400 hover:text-rose-200 py-2.5 rounded-xl font-display text-[9.5px] sm:text-[11px] cursor-pointer flex items-center justify-center gap-2 tracking-wide border border-amber-700/60"
              >
                <RestartGongIcon size={14} className="text-amber-200" />
                <span>VOLTAR AO MENU INICIAL</span>
              </button>
            </div>

            {/* Quick Controls Advice for Tablets & Mobile */}
            <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-2.5 text-[9.5px] sm:text-[10.5px] text-amber-200 font-dialogue leading-relaxed">
              <div className="font-display mb-1 text-amber-300 tracking-wide text-[10px] sm:text-[11px] flex items-center gap-1.5">
                <LanternLightIcon size={14} className="text-amber-400" />
                <span>CONTROLES EM TABLETS E CELULARES:</span>
              </div>
              <ul className="space-y-0.5 list-disc list-inside">
                <li><strong>Toque na tela:</strong> Toque onde quiser e o Lucky anda até lá!</li>
                <li><strong>Controles Virtuais:</strong> Joystick na esquerda, [A] para falar e [B] para curar.</li>
                <li><strong>Botão [ESC]:</strong> Toque no botão [ESC] na tela para pausar a qualquer momento!</li>
              </ul>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
