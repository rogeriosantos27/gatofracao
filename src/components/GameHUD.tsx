/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { BiomeType } from '../types';
import {
  SportScrollIcon,
  VitalityHeartIcon,
  PotionFlaskIcon,
  TrophyChaliceIcon,
  AudioSoundIcon,
  FullscreenIcon,
  PauseSlatIcon,
  CloseCrossIcon,
  CrystalShardIcon,
  CheckSealIcon,
} from './GameIcons';

interface GameHUDProps {
  playerHp: number;
  playerMaxHp: number;
  playerLevel: number;
  playerCristais: number;
  pocoes: number;
  defeatedChampions?: BiomeType[];
  onUsePotion: () => void;
  onOpenHelp: () => void;
  onOpenPause?: () => void;
  soundMuted: boolean;
  onToggleSound: () => void;
  onToggleFullscreen?: () => void;
  isFullscreen?: boolean;
}

const CHAMPION_MEDALS: { biome: BiomeType; name: string; sport: string; champion: string; desc: string; color: string }[] = [
  { biome: 'BAMBU', name: 'Pergaminho do Vento', sport: 'Ping Pong', champion: 'Tengu', desc: 'Domínio da simplificação e ralis velozes', color: '#10b981' },
  { biome: 'NEVE', name: 'Pergaminho da Montanha', sport: 'Escalada', champion: 'Fukuro', desc: 'Cálculo de frações restantes até o cume', color: '#38bdf8' },
  { biome: 'LAGO_LOTUS', name: 'Pergaminho da Mira Certeira', sport: 'Arquearia', champion: 'Yoichi', desc: 'Multiplicação precisa de frações no alvo', color: '#ec4899' },
  { biome: 'PALACIO_AGUA', name: 'Pergaminho da Maré Real', sport: 'Nado Artístico', champion: 'Otohime', desc: 'Divisão de barras e pintura rítmica de frações', color: '#06b6d4' },
  { biome: 'CIDADE_SKATE', name: 'Pergaminho do Giro 360°', sport: 'Skate Urbano', champion: 'Tanuki', desc: 'Ângulos e rotações completas de 360 graus', color: '#a855f7' },
  { biome: 'DESERTO', name: 'Pergaminho da Resistência', sport: 'Maratona', champion: 'Kijimuna', desc: 'Frações de percurso sob o sol do oásis', color: '#f59e0b' },
  { biome: 'LAVA', name: 'Pergaminho Supremo do Magma', sport: 'Rugby Vulcânico', champion: 'Oni Supremo', desc: 'Desafio final: frações com denominadores diferentes', color: '#ef4444' },
];

export const GameHUD: React.FC<GameHUDProps> = ({
  playerHp,
  playerMaxHp,
  playerLevel,
  playerCristais,
  pocoes,
  defeatedChampions = [],
  onUsePotion,
  onOpenHelp,
  onOpenPause,
  soundMuted,
  onToggleSound,
  onToggleFullscreen,
  isFullscreen = false,
}) => {
  const [showScrollsModal, setShowScrollsModal] = useState(false);

  // Vitality calculation
  const hpPercentage = Math.max(0, Math.min(100, (playerHp / playerMaxHp) * 100));
  const isLowHp = hpPercentage <= 25;
  const isMediumHp = hpPercentage > 25 && hpPercentage <= 50;

  // Rank title from progress
  const getChampionRank = (level: number, conqueredCount: number): string => {
    if (conqueredCount >= 7) return 'Campeão Supremo';
    if (conqueredCount >= 6) return 'Herói dos 6 Santuários';
    if (level >= 5) return 'Mestre de Frações';
    if (level >= 3) return 'Atleta Veterano';
    if (level >= 2) return 'Desafiante Veloz';
    return 'Gato Aprendiz';
  };

  const championScore = playerCristais * 100 + Math.max(0, playerLevel - 1) * 50;
  const rankTitle = getChampionRank(playerLevel, defeatedChampions.length);

  return (
    <>
      {/* Floating Peripheral Videogame HUD:
          Diegetically integrated into the 2D adventure scenery without obstructing the world center.
      */}
      <header 
        className="absolute inset-x-0 top-0 pointer-events-none z-30 flex items-start justify-between p-1.5 xs:p-2 sm:p-3"
        style={{
          paddingTop: 'calc(0.35rem + env(safe-area-inset-top, 0px))',
          paddingLeft: 'calc(0.5rem + env(safe-area-inset-left, 0px))',
          paddingRight: 'calc(0.5rem + env(safe-area-inset-right, 0px))',
        }}
        aria-label="Interface de Jogo - Gato Fração"
      >
        {/* ================= TOP-LEFT: HERO MEDALLION, VITALITY FLASK & SCORE SEAL ================= */}
        <div className="pointer-events-auto flex items-center gap-1 xs:gap-1.5 sm:gap-2.5 filter drop-shadow-[0_8px_20px_rgba(0,0,0,0.9)] shrink-0">
          {/* Circular Lucky Champion Portrait with Lacquered Torii Rim */}
          <div 
            className="relative group cursor-pointer" 
            onClick={onOpenHelp} 
            title="Guia do Aventureiro e Controles [H]"
            role="button"
            tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onOpenHelp(); }}
          >
            {/* Scarlet Lacquer Rim Medallion with Gold Inset */}
            <div className="w-9 h-9 xs:w-11 xs:h-11 sm:w-13 sm:h-13 rounded-full bg-gradient-to-br from-red-800 via-amber-900 to-red-950 p-[2px] sm:p-[2.5px] border-1.5 sm:border-2 border-amber-400 shadow-[0_4px_14px_rgba(0,0,0,0.95)] flex items-center justify-center relative overflow-hidden transition-transform group-hover:scale-105 active:scale-95">
              {/* Inner portrait canvas with Lucky */}
              <div className="w-full h-full rounded-full bg-[#0b0f19] flex items-center justify-center overflow-hidden border border-amber-600/70">
                <svg viewBox="0 0 32 32" className="w-7 h-7 xs:w-9 xs:h-9 sm:w-10 sm:h-10">
                  <polygon points="6,12 3,3 12,7" fill="#ea580c" />
                  <polygon points="26,12 29,3 20,7" fill="#1e293b" />
                  <circle cx="16" cy="18" r="11" fill="#ffffff" />
                  <path d="M 17,9 Q 24,11 23,19 Q 19,21 16,14 Z" fill="#ea580c" />
                  <rect x="5" y="12" width="22" height="4.5" rx="1.5" fill="#dc2626" />
                  <circle cx="16" cy="14.2" r="1.6" fill="#facc15" stroke="#78350f" strokeWidth="0.5" />
                  <ellipse cx="12" cy="19" rx="1.6" ry="2.2" fill="#047857" />
                  <circle cx="11.4" cy="18.2" r="0.6" fill="#ffffff" />
                  <ellipse cx="20" cy="19" rx="1.6" ry="2.2" fill="#047857" />
                  <circle cx="19.4" cy="18.2" r="0.6" fill="#ffffff" />
                  <polygon points="16,21.5 14.8,23 17.2,23" fill="#fb7185" />
                  <path d="M 16,23 Q 14,24.5 13,24 M 16,23 Q 18,24.5 19,24" stroke="#78350f" strokeWidth="0.8" fill="none" />
                </svg>
              </div>

              {/* Gold outer rim glint */}
              <div className="absolute inset-0 rounded-full border border-amber-300/40 pointer-events-none" />
            </div>
            
            {/* Hanging Level Ribbon with Inkan Stamp Styling */}
            <div className="absolute -bottom-1 -right-1 bg-gradient-to-r from-red-800 via-red-600 to-red-800 border-1.5 border-amber-300 text-amber-200 text-[7.5px] xs:text-[8.5px] sm:text-[9.5px] font-display font-black px-1.5 py-0.2 rounded-full shadow-md leading-none tracking-wider">
              Nv.{playerLevel}
            </div>
          </div>

          {/* Combined Hero Stats Tablet: Vitality & Sacred Crystals */}
          <div className="game-hud-plaque px-2 sm:px-2.5 py-1 sm:py-1.5 flex flex-col justify-center min-w-[105px] xs:min-w-[130px] sm:min-w-[170px]">
            {/* Header: Vitality Label & Numeric HP */}
            <div className="flex justify-between items-center text-[7.5px] xs:text-[8.5px] sm:text-[9.5px] mb-0.5 sm:mb-1 leading-none">
              <span className="flex items-center gap-1 font-display tracking-wider">
                <VitalityHeartIcon 
                  size={11} 
                  className={isLowHp ? 'animate-bounce text-rose-400' : 'text-emerald-400'} 
                />
                <span className={isLowHp ? 'text-rose-300 font-black tracking-wide' : 'text-emerald-300 font-bold'}>
                  {isLowHp ? 'ENERGIA' : 'VITAL'}
                </span>
              </span>
              <span className={`font-mono text-[8.5px] xs:text-[9.5px] sm:text-[10.5px] drop-shadow tabular-nums font-black ${
                isLowHp ? 'text-rose-300 animate-pulse' : 'text-amber-200'
              }`}>
                {playerHp}/{playerMaxHp}
              </span>
            </div>
            
            {/* Carved Energy Channel with Jade & Liquid Gold Meter */}
            <div className={`w-full h-2 xs:h-2.5 sm:h-3 game-hud-meter-channel rounded-full p-[1px] sm:p-[1.5px] relative overflow-hidden mb-1 sm:mb-1.5 ${
              isLowHp ? 'ring-1 ring-rose-500/80' : ''
            }`}>
              <div
                className={`h-full rounded-full transition-all duration-300 relative ${
                  isLowHp
                    ? 'bg-gradient-to-r from-rose-700 via-red-500 to-rose-400 shadow-[0_0_14px_rgba(244,63,94,0.95)] animate-pulse'
                    : isMediumHp
                    ? 'bg-gradient-to-r from-amber-600 via-amber-400 to-yellow-300 shadow-[0_0_10px_rgba(245,158,11,0.85)]'
                    : 'bg-gradient-to-r from-emerald-600 via-emerald-400 to-teal-300 shadow-[0_0_12px_rgba(16,185,129,0.9)]'
                }`}
                style={{ width: `${hpPercentage}%` }}
              >
                {/* Surface shine line reflection */}
                <div className="absolute inset-x-0 top-0 h-[1.5px] bg-white/75 rounded-full" />
              </div>

              {/* Subtle Low HP ember sparks */}
              {isLowHp && (
                <div className="absolute inset-0 pointer-events-none bg-rose-500/20 animate-ping rounded-full" />
              )}
            </div>

            {/* Sub-bar: Pontuação & Cristais Sagrados */}
            <div className="flex items-center justify-between pt-0.5 border-t border-amber-900/60 text-[7px] xs:text-[8px] sm:text-[9px]">
              {/* Champion Rank */}
              <span className="text-amber-200/90 font-dialogue font-semibold truncate max-w-[65px] xs:max-w-[85px] sm:max-w-[105px]">
                {rankTitle}
              </span>

              {/* Sacred Crystal Score Badge */}
              <div 
                className="flex items-center gap-0.5 sm:gap-1 bg-[#120806] px-1 sm:px-1.5 py-0.2 sm:py-0.5 rounded border border-amber-500/50 shadow-xs"
                title={`${playerCristais} Cristais Sagrados • Pontuação: ${championScore} PTS`}
              >
                <CrystalShardIcon size={10} className="text-cyan-300" />
                <span className="font-mono font-bold text-amber-300 tabular-nums">
                  {playerCristais}/7
                </span>
                <span className="hidden sm:inline text-amber-400/90 font-mono text-[8px]">
                  ({championScore}pts)
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* ================= TOP-CENTER: 7 SACRED SCROLLS SHINTO SHRINE RACK ================= */}
        <div className="pointer-events-auto filter drop-shadow-[0_8px_22px_rgba(0,0,0,0.92)] mx-1 shrink min-w-0">
          <div 
            onClick={() => setShowScrollsModal(true)}
            className="game-hud-shrine-rack px-1.5 xs:px-2.5 sm:px-3 py-1 sm:py-1.5 cursor-pointer transition-all hover:border-amber-300 active:scale-95 group flex flex-col items-center gap-0.5 sm:gap-1"
            title="Ver o Compêndio dos 7 Pergaminhos Sagrados da Ilha"
            role="button"
            tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setShowScrollsModal(true); }}
          >
            {/* Shinto Miniature Torii Kasagi Ridge */}
            <div className="flex items-center justify-between w-full px-0.5">
              <div className="h-0.5 w-2 sm:w-3 bg-gradient-to-r from-transparent to-amber-400" />
              <div className="flex items-center gap-1 text-[7px] xs:text-[7.5px] sm:text-[8.5px] font-display text-amber-300 tracking-widest uppercase">
                <TrophyChaliceIcon size={11} className="text-amber-400 group-hover:rotate-12 transition-transform shrink-0" />
                <span className="hidden xs:inline">PERGAMINHOS</span>
                <span className="text-amber-100 font-mono font-bold ml-0.5 bg-red-900/90 px-1 rounded border border-amber-500/50">
                  {defeatedChampions.length}/7
                </span>
              </div>
              <div className="h-0.5 w-2 sm:w-3 bg-gradient-to-l from-transparent to-amber-400" />
            </div>

            {/* 7 Sacred Scroll Talisman Sockets with Smooth Responsive Scaling */}
            <div className="flex items-center gap-0.5 xs:gap-1 sm:gap-1.5">
              {CHAMPION_MEDALS.map((m) => {
                const isWon = defeatedChampions.includes(m.biome);
                return (
                  <div
                    key={m.biome}
                    className={`game-hud-scroll-socket w-4 h-4 xs:w-5 xs:h-5 sm:w-6 sm:h-6 rounded-full flex items-center justify-center border relative p-0.5 ${
                      isWon
                        ? 'is-won scale-105 shadow-[0_0_10px_rgba(251,191,36,0.7)]'
                        : 'is-locked opacity-40 grayscale'
                    }`}
                    title={`${m.name} (${m.sport}) - ${isWon ? 'Pergaminho Conquistado!' : 'Guardião: ' + m.champion}`}
                  >
                    <SportScrollIcon biome={m.biome} size={11} accentColor={m.color} />
                    {/* Golden conquer seal dot */}
                    {isWon && (
                      <div className="absolute -top-0.5 -right-0.5 w-1 xs:w-1.5 h-1 xs:h-1.5 bg-amber-300 rounded-full border border-amber-800 shadow-xs" />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* ================= TOP-RIGHT: DIEGETIC ACTION & GOURD CLUSTER ================= */}
        <div className="pointer-events-auto flex items-center gap-1 sm:gap-1.5 filter drop-shadow-[0_8px_20px_rgba(0,0,0,0.9)] shrink-0">
          {/* Quick Traveler's Potion Gourd (Hyōtan) */}
          <button
            type="button"
            onClick={onUsePotion}
            disabled={pocoes === 0 || playerHp >= playerMaxHp}
            className={`flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1 sm:py-1.5 rounded-xl transition-all cursor-pointer font-display min-h-[34px] sm:min-h-[40px] relative border ${
              pocoes > 0 && playerHp < playerMaxHp
                ? 'game-btn-jade animate-pulse shadow-[0_0_14px_rgba(34,197,94,0.75)] border-emerald-400'
                : pocoes > 0
                ? 'game-btn-stone text-amber-200 border-amber-700/60'
                : 'game-btn-stone opacity-40 cursor-not-allowed border-stone-800'
            }`}
            title={
              pocoes > 0
                ? playerHp < playerMaxHp
                  ? 'Beber Cabaça de Cura (+35 HP) [Atalho: P]'
                  : 'Sua energia já está cheia!'
                : 'Você não possui poções restantes! Encontre baús na ilha.'
            }
          >
            {/* Handcrafted Potion Flask Icon */}
            <PotionFlaskIcon size={14} className={pocoes > 0 ? 'text-emerald-300' : 'text-stone-400'} />
            <span className="text-[10px] sm:text-xs font-black font-mono leading-none tabular-nums text-amber-100">
              {pocoes}
            </span>
            <span className="hidden md:inline-flex game-keycap game-keycap-emerald text-[7.5px] px-1 py-0.2">
              P
            </span>
          </button>

          {/* Fullscreen / Aspect Ratio Mode Button */}
          {onToggleFullscreen && (
            <button
              type="button"
              onClick={onToggleFullscreen}
              className={`game-btn-stone p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl text-[9px] sm:text-[10px] font-display tracking-wider cursor-pointer flex items-center justify-center gap-1 min-h-[34px] sm:min-h-[40px] min-w-[34px] sm:min-w-0 ${
                isFullscreen ? 'border-amber-400 text-amber-300 shadow-[0_0_10px_rgba(245,158,11,0.5)]' : 'text-amber-200'
              }`}
              title={isFullscreen ? 'Ajustar proporção (Moldura clássica)' : 'Preencher toda a tela (Sem barras pretas)'}
            >
              <FullscreenIcon isMaximized={isFullscreen} size={14} className="text-amber-300" />
              <span className="hidden lg:inline">{isFullscreen ? 'MOLDURA' : 'TELA CHEIA'}</span>
            </button>
          )}

          {/* Pause / Menu Button */}
          {onOpenPause && (
            <button
              type="button"
              onClick={onOpenPause}
              className="game-btn-stone p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl text-[9px] sm:text-[10px] font-display tracking-wider cursor-pointer flex items-center justify-center gap-1 text-amber-300 border-amber-600/70 min-h-[34px] sm:min-h-[40px] min-w-[34px] sm:min-w-0"
              title="Menu de Pausa e Configurações [ESC]"
            >
              <PauseSlatIcon size={14} className="text-amber-300" />
              <span className="hidden sm:inline game-keycap game-keycap-rose text-[8px] px-1 py-0.2">ESC</span>
            </button>
          )}

          {/* Audio Chime Button */}
          <button
            type="button"
            onClick={onToggleSound}
            className="game-btn-stone p-1.5 sm:p-2 rounded-xl text-amber-200 cursor-pointer flex items-center justify-center min-h-[34px] sm:min-h-[40px] min-w-[34px] sm:min-w-[40px]"
            title={soundMuted ? 'Ativar Música e Efeitos Sonoros' : 'Silenciar Áudio'}
          >
            <AudioSoundIcon muted={soundMuted} size={15} className={soundMuted ? 'text-rose-300' : 'text-amber-300'} />
          </button>
        </div>
      </header>

      {/* ================= MODAL: COMPÊNDIO ILUSTRADO DOS 7 PERGAMINHOS SAGRADOS ================= */}
      <AnimatePresence>
        {showScrollsModal && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-stone-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 z-50 select-none overflow-y-auto"
            onClick={() => setShowScrollsModal(false)}
          >
            <motion.div 
              initial={{ scale: 0.92, y: 16 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.92, y: 16 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              className="w-full max-w-lg game-modal-frame rounded-2xl p-4 sm:p-6 shadow-[0_18px_60px_rgba(0,0,0,0.98)] relative border-2 border-amber-500 max-h-[90vh] overflow-y-auto my-auto"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Traditional Shinto Brass Corner Brackets */}
              <div className="game-corner-ornament game-corner-tl" />
              <div className="game-corner-ornament game-corner-tr" />
              <div className="game-corner-ornament game-corner-bl" />
              <div className="game-corner-ornament game-corner-br" />

              {/* Close button */}
              <button
                type="button"
                onClick={() => setShowScrollsModal(false)}
                className="absolute top-3.5 right-3.5 game-btn-close z-10"
                title="Fechar Compêndio"
              >
                <CloseCrossIcon size={12} className="text-rose-200" />
              </button>

              {/* Modal Title Banner */}
              <div className="text-center pb-3 mb-3.5 border-b border-amber-900/70 relative">
                <div className="inline-flex items-center gap-2 text-amber-300 font-display text-xs sm:text-sm uppercase tracking-widest text-shadow-hero">
                  <TrophyChaliceIcon size={16} className="text-amber-400" />
                  <span>OS 7 PERGAMINHOS SAGRADOS DA ILHA</span>
                  <TrophyChaliceIcon size={16} className="text-amber-400" />
                </div>
                <p className="text-[10px] sm:text-[10.5px] text-amber-200/90 font-dialogue mt-1 leading-relaxed max-w-md mx-auto">
                  Conquiste os 6 primeiros pergaminhos nas províncias esportivas para romper a Barreira de Magma do Oni Supremo!
                </p>
              </div>

              {/* Scrolls List */}
              <div className="space-y-2 mb-4">
                {CHAMPION_MEDALS.map((item) => {
                  const isWon = defeatedChampions.includes(item.biome);
                  return (
                    <div 
                      key={item.biome}
                      className={`flex items-center gap-3 p-2.5 sm:p-3 rounded-xl border transition-all ${
                        isWon
                          ? 'bg-gradient-to-r from-amber-950/80 via-stone-900/90 to-amber-950/70 border-amber-400/90 shadow-[0_2px_14px_rgba(245,158,11,0.25)]'
                          : 'bg-stone-900/60 border-stone-800/80 opacity-65'
                      }`}
                    >
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center shadow-md border shrink-0 ${
                        isWon 
                          ? 'bg-gradient-to-br from-amber-500/30 to-amber-700/20 border-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.5)]' 
                          : 'bg-stone-950 border-stone-800 grayscale'
                      }`}>
                        <SportScrollIcon biome={item.biome} size={22} accentColor={item.color} />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1">
                          <span className={`text-[11px] sm:text-xs font-display tracking-wider uppercase truncate ${
                            isWon ? 'text-amber-200 font-bold' : 'text-stone-400'
                          }`}>
                            {item.name}
                          </span>
                          <span className={isWon ? 'game-badge-conquered' : 'game-badge-pending'}>
                            {isWon && <CheckSealIcon size={10} className="text-emerald-300" />}
                            <span>{isWon ? 'CONQUISTADO' : 'EM DISPUTA'}</span>
                          </span>
                        </div>
                        <div className="text-[10px] sm:text-[10.5px] text-amber-100/90 font-dialogue mt-0.5 leading-snug">
                          <strong className="text-amber-300 font-bold">{item.champion}</strong> ({item.sport}): {item.desc}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setShowScrollsModal(false)}
                className="w-full game-btn-torii py-3 sm:py-3.5 text-white font-display text-xs sm:text-sm tracking-wider rounded-2xl cursor-pointer shadow-lg"
              >
                VOLTAR À EXPLORAÇÃO DA ILHA
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
