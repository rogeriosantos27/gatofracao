/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { BiomeType, TeamId } from '../types';
import { TEAM_METADATA } from '../teamLeadersAndCamps';
import { ISLAND_VILLAGERS, SIDE_QUEST_TROPHY_POINTS } from '../islandVillagers';
import {
  SportScrollIcon,
  VitalityHeartIcon,
  PotionFlaskIcon,
  TrophyChaliceIcon,
  AudioSoundIcon,
  FullscreenIcon,
  PauseSlatIcon,
  CrystalShardIcon,
  SacredScrollIcon,
  CompassRoseIcon,
  SettingsGearIcon,
  FractionLabIcon,
  ChronometerIcon,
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
  onOpenInventory?: (focus?: 'ALL' | 'SCROLLS' | 'TROPHIES') => void;
  soundMuted: boolean;
  onToggleSound: () => void;
  onToggleFullscreen?: () => void;
  isFullscreen?: boolean;
  selectedTeam?: TeamId | null;
  completedSideTrophiesCount?: number;
  freeRoamUnlocked?: boolean;
  onOpenShrineCeremony?: () => void;
  onOpenMasteryJournal?: () => void;
  onOpenAchievements?: () => void;
  unlockedAchievementsCount?: number;
  totalAchievementsCount?: number;
  onOpenWorldMap?: () => void;
  onOpenFractionLab?: () => void;
  onOpenTimeAttack?: () => void;
  onOpenSettings?: () => void;
  onTriggerLuckyEmote?: () => void;
  isNarrowPortrait?: boolean;
}

const CHAMPION_MEDALS: { biome: BiomeType; name: string; sport: string; champion: string; color: string }[] = [
  { biome: 'BAMBU', name: 'Pergaminho do Vento', sport: 'Ping Pong', champion: 'Tengu', color: '#10b981' },
  { biome: 'NEVE', name: 'Pergaminho da Montanha', sport: 'Escalada', champion: 'Fukuro', color: '#38bdf8' },
  { biome: 'LAGO_LOTUS', name: 'Pergaminho da Mira Certeira', sport: 'Arquearia', champion: 'Yoichi', color: '#ec4899' },
  { biome: 'PALACIO_AGUA', name: 'Pergaminho da Maré Real', sport: 'Nado Artístico', champion: 'Otohime', color: '#06b6d4' },
  { biome: 'CIDADE_SKATE', name: 'Pergaminho do Giro 360°', sport: 'Skate Urbano', champion: 'Tanuki', color: '#a855f7' },
  { biome: 'DESERTO', name: 'Pergaminho da Resistência', sport: 'Maratona', champion: 'Kijimuna', color: '#f59e0b' },
  { biome: 'LAVA', name: 'Pergaminho do Magma', sport: 'Rugby Vulcânico', champion: 'Irmãos Oni', color: '#ef4444' },
];

export const GameHUD: React.FC<GameHUDProps> = React.memo(({
  playerHp,
  playerMaxHp,
  playerLevel,
  playerCristais,
  pocoes,
  defeatedChampions = [],
  onUsePotion,
  onOpenHelp,
  onOpenPause,
  onOpenInventory,
  soundMuted,
  onToggleSound,
  onToggleFullscreen,
  isFullscreen = false,
  selectedTeam = null,
  completedSideTrophiesCount = 0,
  freeRoamUnlocked = false,
  onOpenShrineCeremony,
  onOpenMasteryJournal,
  onOpenAchievements,
  unlockedAchievementsCount = 0,
  totalAchievementsCount = 9,
  onOpenWorldMap,
  onOpenFractionLab,
  onOpenTimeAttack,
  onOpenSettings,
  onTriggerLuckyEmote,
  isNarrowPortrait = false,
}) => {
  const hpPercentage = Math.max(0, Math.min(100, (playerHp / playerMaxHp) * 100));
  const isLowHp = hpPercentage <= 25;
  const isMediumHp = hpPercentage > 25 && hpPercentage <= 50;

  const getChampionRank = (level: number, conqueredCount: number): string => {
    if (conqueredCount >= 7) return 'Campeão Supremo';
    if (conqueredCount >= 6) return 'Herói dos 6 Santuários';
    if (level >= 5) return 'Mestre de Frações';
    if (level >= 3) return 'Atleta Veterano';
    if (level >= 2) return 'Desafiante Veloz';
    return 'Gato Aprendiz';
  };

  const championScore =
    playerCristais * 100 +
    Math.max(0, playerLevel - 1) * 50 +
    completedSideTrophiesCount * SIDE_QUEST_TROPHY_POINTS;
  const rankTitle = getChampionRank(playerLevel, defeatedChampions.length);

  const openBook = (focus: 'ALL' | 'SCROLLS' | 'TROPHIES') => {
    if (onOpenInventory) {
      onOpenInventory(focus);
    } else if (onOpenPause) {
      onOpenPause();
    }
  };

  if (isNarrowPortrait) {
    return (
      <header
        className="absolute inset-x-0 top-0 pointer-events-none z-30 flex flex-col gap-1.5 px-2 pt-1.5"
        style={{
          paddingTop: 'calc(0.4rem + env(safe-area-inset-top, 0px))',
          paddingLeft: 'calc(0.5rem + env(safe-area-inset-left, 0px))',
          paddingRight: 'calc(0.5rem + env(safe-area-inset-right, 0px))',
        }}
        aria-label="Interface de Jogo - Modo Retrato"
      >
        {/* Linha 1: Retrato/Vitalidade compacta + Poção, Configurações e Som */}
        <div className="flex items-center justify-between gap-2 w-full">
          <div className="pointer-events-auto flex items-center gap-1.5 min-w-0">
            <button
              type="button"
              onClick={onOpenHelp}
              title="Guia do Aventureiro e Controles"
              aria-label="Abrir Guia do Aventureiro"
              className="relative shrink-0 min-w-[44px] min-h-[44px] rounded-full bg-gradient-to-br from-red-800 via-amber-900 to-red-950 p-[2px] border-2 border-amber-400 shadow-[0_3px_10px_rgba(0,0,0,0.9)] flex items-center justify-center active:scale-95"
            >
              <div className="w-9 h-9 rounded-full bg-[#0b0f19] flex items-center justify-center overflow-hidden border border-amber-600/70">
                <svg viewBox="0 0 32 32" className="w-7 h-7">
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
              <span className="absolute -bottom-1 -right-1 bg-red-700 border border-amber-300 text-amber-100 text-[7px] font-display font-black px-1 rounded-full leading-tight">
                Nv.{playerLevel}
              </span>
            </button>

            <div className="game-hud-plaque px-2.5 py-1 flex flex-col justify-center min-w-[118px] max-w-[150px]">
              <div className="flex justify-between items-center text-[8px] leading-none mb-1">
                <span className="flex items-center gap-1 font-display">
                  <VitalityHeartIcon
                    size={10}
                    className={isLowHp ? 'animate-bounce text-rose-400' : 'text-emerald-400'}
                  />
                  <span className={isLowHp ? 'text-rose-300 font-black' : 'text-emerald-300 font-bold'}>
                    VITAL
                  </span>
                </span>
                <span className="font-mono text-[9px] font-black text-amber-200 tabular-nums">
                  {playerHp}/{playerMaxHp}
                </span>
              </div>
              <div className="w-full h-2 game-hud-meter-channel rounded-full p-[1px] overflow-hidden mb-1">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    isLowHp
                      ? 'bg-gradient-to-r from-rose-700 to-rose-400'
                      : isMediumHp
                      ? 'bg-gradient-to-r from-amber-600 to-yellow-300'
                      : 'bg-gradient-to-r from-emerald-600 to-teal-300'
                  }`}
                  style={{ width: `${hpPercentage}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[8px] font-mono font-bold text-amber-200 tabular-nums">
                <span className="truncate max-w-[74px] font-dialogue text-amber-200/90">
                  {rankTitle}
                </span>
                <span className="inline-flex items-center gap-0.5 text-cyan-200">
                  <CrystalShardIcon size={9} className="text-cyan-300" />
                  {defeatedChampions.length}/7
                </span>
              </div>
            </div>
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onUsePotion}
              disabled={pocoes === 0 || playerHp >= playerMaxHp}
              className={`min-w-[44px] min-h-[44px] px-2 rounded-xl border flex items-center justify-center gap-1 font-mono text-xs font-black tabular-nums ${
                pocoes > 0 && playerHp < playerMaxHp
                  ? 'game-btn-jade border-emerald-400 text-white'
                  : pocoes > 0
                  ? 'game-btn-stone border-amber-700/70 text-amber-100'
                  : 'game-btn-stone opacity-40 border-stone-800 text-stone-400'
              }`}
              title="Beber Cabaça de Cura (+35 HP)"
              aria-label={`Usar Poção (${pocoes})`}
            >
              <PotionFlaskIcon size={14} className={pocoes > 0 ? 'text-emerald-300' : 'text-stone-400'} />
              <span>{pocoes}</span>
            </button>

            {onTriggerLuckyEmote && (
              <button
                type="button"
                onClick={onTriggerLuckyEmote}
                className="game-btn-stone min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-rose-300 border-rose-400/75"
                title="Expressar emote da Lucky [E]"
                aria-label="Expressar emote da Lucky"
              >
                <svg viewBox="0 0 16 16" className="w-4 h-4 shrink-0" shapeRendering="crispEdges" aria-hidden="true">
                  <rect x="3" y="4" width="4" height="3" fill="#fb7185" />
                  <rect x="9" y="4" width="4" height="3" fill="#fb7185" />
                  <rect x="2" y="5" width="12" height="4" fill="#f43f5e" />
                  <rect x="4" y="9" width="8" height="2" fill="#e11d48" />
                  <rect x="6" y="11" width="4" height="2" fill="#be123c" />
                  <rect x="4" y="5" width="2" height="1" fill="#ffe4e6" />
                </svg>
              </button>
            )}

            {onOpenSettings && (
              <button
                type="button"
                onClick={onOpenSettings}
                className="game-btn-stone min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-amber-200 border-amber-500/80"
                title="Configurações e Controlos"
                aria-label="Abrir Configurações"
              >
                <SettingsGearIcon size={16} className="text-amber-300" />
              </button>
            )}

            <button
              type="button"
              onClick={onToggleSound}
              className="game-btn-stone min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-amber-200 border-amber-500/80"
              title={soundMuted ? 'Ativar Áudio' : 'Silenciar Áudio'}
              aria-label={soundMuted ? 'Ativar Áudio' : 'Silenciar Áudio'}
            >
              <AudioSoundIcon muted={soundMuted} size={16} className={soundMuted ? 'text-rose-300' : 'text-amber-300'} />
            </button>
          </div>
        </div>

        {/* Linha 2: Barra compacta fixa no topo para Mapa, Diário, Conquistas, Pergaminhos e Santuário */}
        <nav
          aria-label="Atalhos rápidos da ilha"
          className="pointer-events-auto flex items-center justify-between gap-1.5 overflow-x-auto pb-0.5"
        >
          {onOpenWorldMap && (
            <button
              type="button"
              onClick={onOpenWorldMap}
              className="game-btn-stone flex-1 min-h-[44px] px-2 rounded-xl flex items-center justify-center gap-1 text-[10px] font-display text-amber-100 border-amber-500/80 whitespace-nowrap"
              aria-label="Abrir Mapa-Múndi"
            >
              <CompassRoseIcon size={14} className="text-amber-300 shrink-0" />
              <span>Mapa</span>
            </button>
          )}

          {onOpenMasteryJournal && (
            <button
              type="button"
              onClick={onOpenMasteryJournal}
              className="game-btn-stone flex-1 min-h-[44px] px-2 rounded-xl flex items-center justify-center gap-1 text-[10px] font-display text-amber-100 border-amber-500/80 whitespace-nowrap"
              aria-label="Abrir Diário de Maestria"
            >
              <SacredScrollIcon size={14} className="text-yellow-300 shrink-0" />
              <span>Diário</span>
            </button>
          )}

          {onOpenFractionLab && (
            <button
              type="button"
              onClick={onOpenFractionLab}
              className="game-btn-stone flex-1 min-h-[44px] px-2 rounded-xl flex items-center justify-center gap-1 text-[10px] font-display text-teal-100 border-teal-400/80 whitespace-nowrap"
              aria-label="Abrir Laboratório de Frações"
            >
              <FractionLabIcon size={14} className="text-teal-300 shrink-0" />
              <span>Lab</span>
            </button>
          )}

          {onOpenTimeAttack && (
            <button
              type="button"
              onClick={onOpenTimeAttack}
              className="game-btn-stone flex-1 min-h-[44px] px-2 rounded-xl flex items-center justify-center gap-1 text-[10px] font-display text-orange-100 border-orange-400/80 whitespace-nowrap"
              aria-label="Abrir Modo Contrarrelógio"
            >
              <ChronometerIcon size={14} className="text-orange-300 shrink-0" />
              <span>Relógio</span>
            </button>
          )}

          {onOpenAchievements && (
            <button
              type="button"
              onClick={onOpenAchievements}
              className="game-btn-stone flex-1 min-h-[44px] px-2 rounded-xl flex items-center justify-center gap-1 text-[10px] font-display text-yellow-200 border-yellow-500/75 whitespace-nowrap tabular-nums"
              aria-label={`Conquistas (${unlockedAchievementsCount}/${totalAchievementsCount})`}
            >
              <TrophyChaliceIcon size={13} className="text-yellow-300 shrink-0" />
              <span>{unlockedAchievementsCount}/{totalAchievementsCount}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => openBook('SCROLLS')}
            className="game-btn-stone flex-1 min-h-[44px] px-2 rounded-xl flex items-center justify-center gap-1 text-[10px] font-display text-amber-200 border-amber-600/80 whitespace-nowrap tabular-nums"
            aria-label="Abrir Livro de Pergaminhos e Troféus"
          >
            <PauseSlatIcon size={13} className="text-amber-300 shrink-0" />
            <span>{completedSideTrophiesCount}/{ISLAND_VILLAGERS.length}</span>
          </button>

          {(freeRoamUnlocked || defeatedChampions.length >= 7) && onOpenShrineCeremony && (
            <button
              type="button"
              onClick={onOpenShrineCeremony}
              className="game-btn-stone min-h-[44px] px-2.5 rounded-xl flex items-center justify-center gap-1 text-[10px] font-display text-yellow-200 border-amber-400 whitespace-nowrap shrink-0"
              aria-label="Abrir Santuário"
            >
              <SportScrollIcon biome="VILA" size={14} accentColor="#facc15" />
            </button>
          )}
        </nav>
      </header>
    );
  }

  return (
    <header
      className="absolute inset-x-0 top-0 pointer-events-none z-30 flex items-start justify-between p-1.5 xs:p-2 sm:p-3"
      style={{
        paddingTop: 'calc(0.35rem + env(safe-area-inset-top, 0px))',
        paddingLeft: 'calc(0.5rem + env(safe-area-inset-left, 0px))',
        paddingRight: 'calc(0.5rem + env(safe-area-inset-right, 0px))',
      }}
      aria-label="Interface de Jogo - Gato Fração"
    >
      {/* ================= TOP-LEFT: HERO MEDALLION, VITALITY FLASK & TEAM ================= */}
      <div className="pointer-events-auto flex items-center gap-1 xs:gap-1.5 sm:gap-2.5 shrink-0">
        <div
          className="relative group cursor-pointer"
          onClick={onOpenHelp}
          title="Guia do Aventureiro e Controles [H]"
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') onOpenHelp();
          }}
        >
          <div className="w-9 h-9 xs:w-11 xs:h-11 sm:w-13 sm:h-13 rounded-full bg-gradient-to-br from-red-800 via-amber-900 to-red-950 p-[2px] sm:p-[2.5px] border-1.5 sm:border-2 border-amber-400 shadow-[0_4px_14px_rgba(0,0,0,0.95)] flex items-center justify-center relative overflow-hidden transition-transform group-hover:scale-105 active:scale-95">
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
            <div className="absolute inset-0 rounded-full border border-amber-300/40 pointer-events-none" />
          </div>

          <div className="absolute -bottom-1 -right-1 bg-gradient-to-r from-red-800 via-red-600 to-red-800 border-1.5 border-amber-300 text-amber-200 text-[7.5px] xs:text-[8.5px] sm:text-[9.5px] font-display font-black px-1.5 py-0.2 rounded-full shadow-md leading-none tracking-wider">
            Nv.{playerLevel}
          </div>
        </div>

        {/* Vitality & Sacred Crystals */}
        <div className="game-hud-plaque px-2 sm:px-2.5 py-1 sm:py-1.5 flex flex-col justify-center min-w-[105px] xs:min-w-[130px] sm:min-w-[170px]">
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
            <span
              className={`font-mono text-[8.5px] xs:text-[9.5px] sm:text-[10.5px] drop-shadow tabular-nums font-black ${
                isLowHp ? 'text-rose-300 animate-pulse' : 'text-amber-200'
              }`}
            >
              {playerHp}/{playerMaxHp}
            </span>
          </div>

          <div
            className={`w-full h-2 xs:h-2.5 sm:h-3 game-hud-meter-channel rounded-full p-[1px] sm:p-[1.5px] relative overflow-hidden mb-1 sm:mb-1.5 ${
              isLowHp ? 'ring-1 ring-rose-500/80' : ''
            }`}
          >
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
              <div className="absolute inset-x-0 top-0 h-[1.5px] bg-white/75 rounded-full" />
            </div>
            {isLowHp && (
              <div className="absolute inset-0 pointer-events-none bg-rose-500/20 animate-ping rounded-full" />
            )}
          </div>

          <div className="flex items-center justify-between pt-0.5 border-t border-amber-900/60 text-[7px] xs:text-[8px] sm:text-[9px]">
            <span className="text-amber-200/90 font-dialogue font-semibold truncate max-w-[65px] xs:max-w-[85px] sm:max-w-[105px]">
              {rankTitle}
            </span>

            <div
              className="flex items-center gap-0.5 sm:gap-1 bg-[#120806] px-1 sm:px-1.5 py-0.2 sm:py-0.5 rounded border border-amber-500/50 shadow-xs"
              title={`${playerCristais} Pergaminhos • Pontuação: ${championScore} PTS`}
            >
              <CrystalShardIcon size={10} className="text-cyan-300" />
              <span className="font-mono font-bold text-amber-300 tabular-nums">
                {playerCristais}/7
              </span>
              <span className="hidden sm:inline text-amber-400/90 font-mono text-[8px] tabular-nums">
                ({championScore}pts)
              </span>
            </div>
          </div>
        </div>

        {/* Chosen Team Crest Plaque */}
        {(() => {
          const teamMeta = selectedTeam ? TEAM_METADATA[selectedTeam] : null;
          return (
            <div
              className="game-hud-plaque px-1.5 sm:px-2 py-1 sm:py-1.5 flex items-center gap-1.5 rounded-xl border transition-colors"
              style={{
                borderColor: teamMeta ? teamMeta.lightColor : 'rgba(217, 119, 6, 0.45)',
              }}
              title={
                teamMeta
                  ? `${teamMeta.teamName} (${teamMeta.leaderName}) — ${teamMeta.motto}`
                  : 'Sem equipa ainda — fale com Ushi, Karasu, Inari ou Kappa na Praça Central!'
              }
            >
              <div
                className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg flex items-center justify-center border shrink-0 shadow-inner"
                style={{
                  backgroundColor: teamMeta ? teamMeta.darkColor : '#1c1917',
                  borderColor: teamMeta ? teamMeta.accentColor : '#57534e',
                }}
              >
                {teamMeta?.id === 'BLUE' && (
                  <svg viewBox="0 0 20 20" className="w-4 h-4">
                    <path d="M3 5 Q5 11 9 11 L11 11 Q15 11 17 5 L15 4 Q13 8 10 8 Q7 8 5 4 Z" fill="#fde047" />
                    <circle cx="10" cy="14" r="2.2" fill="#93c5fd" />
                  </svg>
                )}
                {teamMeta?.id === 'RED' && (
                  <svg viewBox="0 0 20 20" className="w-4 h-4">
                    <path d="M4 15 Q7 5 16 4 Q13 10 15 14 Q10 13 4 15 Z" fill="#f87171" />
                    <polygon points="13,7 17,6 14,9" fill="#facc15" />
                  </svg>
                )}
                {teamMeta?.id === 'YELLOW' && (
                  <svg viewBox="0 0 20 20" className="w-4 h-4">
                    <path d="M9 16 Q4 10 7 4 Q10 8 10 14 Z" fill="#fffbeb" />
                    <path d="M11 16 Q16 10 13 4 Q10 8 10 14 Z" fill="#fde047" />
                    <circle cx="7.5" cy="5.5" r="1.4" fill="#f59e0b" />
                    <circle cx="12.5" cy="5.5" r="1.4" fill="#f59e0b" />
                  </svg>
                )}
                {teamMeta?.id === 'GREEN' && (
                  <svg viewBox="0 0 20 20" className="w-4 h-4">
                    <ellipse cx="10" cy="11" rx="6" ry="5" fill="#4ade80" stroke="#14532d" strokeWidth="1" />
                    <ellipse cx="10" cy="7" rx="4" ry="1.6" fill="#38bdf8" />
                    <line x1="7" y1="11" x2="13" y2="11" stroke="#fef08a" strokeWidth="1.2" />
                  </svg>
                )}
                {!teamMeta && (
                  <svg viewBox="0 0 20 20" className="w-4 h-4 opacity-70">
                    <circle cx="10" cy="10" r="6" fill="none" stroke="#a8a29e" strokeWidth="1.4" strokeDasharray="2 2" />
                    <text x="10" y="13" textAnchor="middle" fill="#d6d3d1" fontSize="8" fontWeight="bold">
                      ?
                    </text>
                  </svg>
                )}
              </div>
              <div className="hidden md:flex flex-col leading-tight">
                <span className="text-[7.5px] uppercase tracking-widest text-amber-300/75 font-display">
                  {teamMeta ? 'Equipa' : 'Recruta'}
                </span>
                <span
                  className="text-[9.5px] font-display font-bold tracking-wide"
                  style={{ color: teamMeta ? teamMeta.lightColor : '#d6d3d1' }}
                >
                  {teamMeta ? teamMeta.shortName : 'LIVRE'}
                </span>
              </div>
            </div>
          );
        })()}
      </div>

      {/* ================= TOP-CENTER: 7 SACRED SCROLLS SHINTO SHRINE RACK ================= */}
      <div className="pointer-events-auto mx-1 shrink min-w-0">
        <div
          onClick={() => openBook('SCROLLS')}
          className="game-hud-shrine-rack px-1.5 xs:px-2.5 sm:px-3 py-1 sm:py-1.5 cursor-pointer transition-all hover:border-amber-300 active:scale-95 group flex flex-col items-center gap-0.5 sm:gap-1"
          title="Abrir Livro de Registo — 7 Pergaminhos Sagrados"
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') openBook('SCROLLS');
          }}
        >
          <div className="flex items-center justify-between w-full px-0.5">
            <div className="h-0.5 w-2 sm:w-3 bg-gradient-to-r from-transparent to-amber-400" />
            <div className="flex items-center gap-1 text-[7px] xs:text-[7.5px] sm:text-[8.5px] font-display text-amber-300 tracking-widest uppercase">
              <TrophyChaliceIcon size={11} className="text-amber-400 group-hover:rotate-12 transition-transform shrink-0" />
              <span className="hidden xs:inline">PERGAMINHOS</span>
              <span className="text-amber-100 font-mono font-bold ml-0.5 bg-red-900/90 px-1 rounded border border-amber-500/50 tabular-nums">
                {defeatedChampions.length}/7
              </span>
            </div>
            <div className="h-0.5 w-2 sm:w-3 bg-gradient-to-l from-transparent to-amber-400" />
          </div>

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
                  {isWon && (
                    <div className="absolute -top-0.5 -right-0.5 w-1 xs:w-1.5 h-1 xs:h-1.5 bg-amber-300 rounded-full border border-amber-800 shadow-xs" />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ================= TOP-RIGHT: TROPHY BOOK, POTIONS & SYSTEM ================= */}
      <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-1 sm:gap-1.5 max-w-[68%] sm:max-w-[72%]">
        {/* Botão Santuário (Cerimónia & Exploração Livre — visível após 7/7 ou Free Roam) */}
        {(freeRoamUnlocked || defeatedChampions.length >= 7) && onOpenShrineCeremony && (
          <button
            type="button"
            onClick={onOpenShrineCeremony}
            className="game-btn-stone px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-xl text-[9px] sm:text-[10.5px] font-display tracking-wide cursor-pointer flex items-center gap-1.5 text-yellow-200 border-amber-400 min-h-[40px] sm:min-h-[44px] whitespace-nowrap shrink-0 shadow-[0_0_12px_rgba(250,204,21,0.35)]"
            title="Abrir Cerimónia do Santuário, Rejogar Desafios e Viagem Rápida"
          >
            <SportScrollIcon biome="VILA" size={13} accentColor="#facc15" />
            <span className="hidden xl:inline">Santuário</span>
          </button>
        )}

        {/* Botão Mapa-Múndi e Viagem Rápida [M] */}
        {onOpenWorldMap && (
          <button
            type="button"
            onClick={onOpenWorldMap}
            className="game-btn-stone px-2 py-1 rounded-xl text-[9px] sm:text-[10px] font-display tracking-wide cursor-pointer flex items-center gap-1 text-amber-100 border-amber-500/80 min-h-[40px] sm:min-h-[44px] whitespace-nowrap shrink-0"
            title="Abrir Mapa-Múndi e Viagem Rápida [Atalho: M]"
          >
            <CompassRoseIcon size={13} className="text-amber-300 shrink-0" />
            <span className="hidden xl:inline">Mapa</span>
            <span className="hidden md:inline-flex game-keycap text-[7.5px] px-1 py-0.2">
              M
            </span>
          </button>
        )}

        {/* Botão Diário de Maestria das Frações [J] */}
        {onOpenMasteryJournal && (
          <button
            type="button"
            onClick={onOpenMasteryJournal}
            className="game-btn-stone px-2 py-1 rounded-xl text-[9px] sm:text-[10px] font-display tracking-wide cursor-pointer flex items-center gap-1 text-amber-100 border-amber-500/80 min-h-[40px] sm:min-h-[44px] whitespace-nowrap shrink-0"
            title="Abrir Diário de Maestria das Frações [Atalho: J]"
          >
            <SacredScrollIcon size={13} className="text-yellow-300 shrink-0" />
            <span className="hidden xl:inline">Diário</span>
            <span className="hidden md:inline-flex game-keycap text-[7.5px] px-1 py-0.2">
              J
            </span>
          </button>
        )}

        {/* Botão Laboratório Interativo de Frações [L] */}
        {onOpenFractionLab && (
          <button
            type="button"
            onClick={onOpenFractionLab}
            className="game-btn-stone px-2 py-1 rounded-xl text-[9px] sm:text-[10px] font-display tracking-wide cursor-pointer flex items-center gap-1 text-teal-100 border-teal-400/80 min-h-[40px] sm:min-h-[44px] whitespace-nowrap shrink-0"
            title="Abrir Laboratório Interativo de Frações [Atalho: L]"
            aria-label="Abrir Laboratório Interativo de Frações"
          >
            <FractionLabIcon size={13} className="text-teal-300 shrink-0" />
            <span className="hidden xl:inline">Lab</span>
            <span className="hidden md:inline-flex game-keycap text-[7.5px] px-1 py-0.2">
              L
            </span>
          </button>
        )}

        {/* Botão Modo Contrarrelógio [T] */}
        {onOpenTimeAttack && (
          <button
            type="button"
            onClick={onOpenTimeAttack}
            className="game-btn-stone px-2 py-1 rounded-xl text-[9px] sm:text-[10px] font-display tracking-wide cursor-pointer flex items-center gap-1 text-orange-100 border-orange-400/80 min-h-[40px] sm:min-h-[44px] whitespace-nowrap shrink-0"
            title="Abrir Modo Contrarrelógio de Frações [Atalho: T]"
            aria-label="Abrir Modo Contrarrelógio"
          >
            <ChronometerIcon size={13} className="text-orange-300 shrink-0" />
            <span className="hidden xl:inline">Relógio</span>
            <span className="hidden md:inline-flex game-keycap text-[7.5px] px-1 py-0.2">
              T
            </span>
          </button>
        )}

        {/* Botão Vitrine de Conquistas e Medalhas */}
        {onOpenAchievements && (
          <button
            type="button"
            onClick={onOpenAchievements}
            className="game-btn-stone px-2 py-1 rounded-xl text-[9px] sm:text-[10px] font-display tracking-wide cursor-pointer flex items-center gap-1 text-yellow-200 border-yellow-500/75 min-h-[40px] sm:min-h-[44px] whitespace-nowrap shrink-0"
            title={`Abrir Vitrine de Conquistas e Medalhas (${unlockedAchievementsCount}/${totalAchievementsCount})`}
          >
            <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 shrink-0" shapeRendering="crispEdges" aria-hidden="true">
              <rect x="5" y="1" width="6" height="3" fill="#dc2626" />
              <rect x="4" y="4" width="8" height="8" fill="#facc15" />
              <rect x="5" y="5" width="6" height="6" fill="#fef08a" />
              <rect x="7" y="6" width="2" height="4" fill="#b45309" />
            </svg>
            <span className="hidden 2xl:inline">Conquistas</span>
            <span className="font-mono font-bold text-amber-100 tabular-nums">
              {unlockedAchievementsCount}/{totalAchievementsCount}
            </span>
          </button>
        )}

        {/* Botão Galeria dos Troféus -> Livro de Registo */}
        <button
          type="button"
          onClick={() => openBook('TROPHIES')}
          className="game-btn-stone px-2 py-1 rounded-xl text-[9px] sm:text-[10px] font-display tracking-wide cursor-pointer flex items-center gap-1 text-amber-200 border-amber-500/70 min-h-[40px] sm:min-h-[44px] whitespace-nowrap shrink-0"
          title={`Abrir Livro de Registo — Galeria dos ${ISLAND_VILLAGERS.length} Troféus Secundários`}
        >
          <TrophyChaliceIcon size={13} className="text-amber-300 shrink-0" />
          <span className="hidden 2xl:inline">Troféus</span>
          <span className="font-mono font-bold text-amber-100 tabular-nums">
            {completedSideTrophiesCount}/{ISLAND_VILLAGERS.length}
          </span>
        </button>

        {/* Quick Traveler's Potion Gourd */}
        <button
          type="button"
          onClick={onUsePotion}
          disabled={pocoes === 0 || playerHp >= playerMaxHp}
          className={`flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1 sm:py-1.5 rounded-xl transition-all cursor-pointer font-display min-h-[40px] sm:min-h-[44px] relative border ${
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
            className={`game-btn-stone p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl text-[9px] sm:text-[10px] font-display tracking-wider cursor-pointer flex items-center justify-center gap-1 min-h-[40px] sm:min-h-[44px] min-w-[40px] sm:min-w-0 whitespace-nowrap ${
              isFullscreen ? 'border-amber-400 text-amber-300 shadow-[0_0_10px_rgba(245,158,11,0.5)]' : 'text-amber-200'
            }`}
            title={isFullscreen ? 'Ajustar proporção (Moldura clássica)' : 'Preencher toda a tela (Sem barras pretas)'}
          >
            <FullscreenIcon isMaximized={isFullscreen} size={14} className="text-amber-300" />
            <span className="hidden lg:inline">{isFullscreen ? 'MOLDURA' : 'TELA CHEIA'}</span>
          </button>
        )}

        {/* Livro de Registo / Pausa Button */}
        {(onOpenInventory || onOpenPause) && (
          <button
            type="button"
            onClick={() => openBook('ALL')}
            className="game-btn-stone p-1.5 sm:px-2 sm:py-1.5 rounded-xl text-[9px] sm:text-[10px] font-display tracking-wider cursor-pointer flex items-center justify-center gap-1 text-amber-300 border-amber-600/70 min-h-[40px] sm:min-h-[44px] min-w-[40px] sm:min-w-0 whitespace-nowrap"
            title="Livro de Registo e Inventário"
            aria-label="Abrir Livro de Registo e Inventário"
          >
            <PauseSlatIcon size={14} className="text-amber-300" />
          </button>
        )}

        {/* Emote rápido da Lucky [E] */}
        {onTriggerLuckyEmote && (
          <button
            type="button"
            onClick={onTriggerLuckyEmote}
            className="game-btn-stone p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl text-[9px] sm:text-[10px] font-display tracking-wider cursor-pointer flex items-center justify-center gap-1 text-rose-200 border-rose-400/75 min-h-[44px] min-w-[44px] whitespace-nowrap"
            title="Expressar emote da Lucky e interagir com NPCs próximos [Atalho: E]"
            aria-label="Expressar emote da Lucky"
          >
            <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 shrink-0" shapeRendering="crispEdges" aria-hidden="true">
              <rect x="3" y="4" width="4" height="3" fill="#fb7185" />
              <rect x="9" y="4" width="4" height="3" fill="#fb7185" />
              <rect x="2" y="5" width="12" height="4" fill="#f43f5e" />
              <rect x="4" y="9" width="8" height="2" fill="#e11d48" />
              <rect x="6" y="11" width="4" height="2" fill="#be123c" />
              <rect x="4" y="5" width="2" height="1" fill="#ffe4e6" />
            </svg>
            <span className="hidden md:inline-flex game-keycap text-[7.5px] px-1 py-0.2">
              E
            </span>
          </button>
        )}

        {/* Configurações, Acessibilidade & Perfis [ESC] */}
        {onOpenSettings && (
          <button
            type="button"
            onClick={onOpenSettings}
            className="game-btn-stone p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl text-[9px] sm:text-[10px] font-display tracking-wider cursor-pointer flex items-center justify-center gap-1 text-amber-200 border-amber-500/80 min-h-[40px] sm:min-h-[44px] min-w-[40px] sm:min-w-0 whitespace-nowrap"
            title="Configurações, Áudio, Acessibilidade e Perfis [ESC]"
            aria-label="Abrir Configurações"
          >
            <SettingsGearIcon size={14} className="text-amber-300 shrink-0" />
            <span className="hidden md:inline-flex game-keycap game-keycap-rose text-[7.5px] px-1 py-0.2">
              ESC
            </span>
          </button>
        )}

        {/* Audio Chime Button */}
        <button
          type="button"
          onClick={onToggleSound}
          className="game-btn-stone p-1.5 sm:p-2 rounded-xl text-amber-200 cursor-pointer flex items-center justify-center min-h-[40px] sm:min-h-[44px] min-w-[40px] sm:min-w-[44px]"
          title={
            soundMuted
              ? 'Ativar Música e Efeitos Sonoros [Shift + M]'
              : 'Silenciar Áudio [Shift + M]'
          }
          aria-label={soundMuted ? 'Ativar áudio' : 'Silenciar áudio'}
        >
          <AudioSoundIcon muted={soundMuted} size={15} className={soundMuted ? 'text-rose-300' : 'text-amber-300'} />
        </button>
      </div>
    </header>
  );
});
