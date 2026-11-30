/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { PerformanceMode, Player, SideQuestState, TeamId, VillagerDefinition } from '../types';
import { TEAM_METADATA } from '../teamLeadersAndCamps';
import { ISLAND_VILLAGERS, SIDE_QUEST_TROPHY_POINTS } from '../islandVillagers';
import { CHAMPION_SCROLLS, useGameState } from '../useGameState';
import {
  AdventureGuideIcon,
  AudioSoundIcon,
  CheckSealIcon,
  CloseCrossIcon,
  FullscreenIcon,
  PlayArrowIcon,
  RestartGongIcon,
  SportScrollIcon,
} from './GameIcons';

interface InventoryOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  onToggleFullscreen: () => void;
  isFullscreen: boolean;
  onOpenHelp: () => void;
  onToggleSound: () => void;
  soundMuted: boolean;
  onReturnToTitle: () => void;
  onClearSaveConfirmed: () => void;
  player: Player;
  potionsCount: number;
  heldDeliveryItems?: string[];
  initialFocus?: 'ALL' | 'SCROLLS' | 'TROPHIES';
  performanceMode?: PerformanceMode;
  onChangePerformanceMode?: (mode: PerformanceMode) => void;
}

/** Troféu pixel-art 16-bits nítido (16x16 grid, crispEdges) */
const PixelArtTrophyIcon: React.FC<{ unlocked: boolean; accentColor?: string }> = ({
  unlocked,
  accentColor = '#facc15',
}) => {
  const goldLight = unlocked ? '#fef08a' : '#78716c';
  const goldMain = unlocked ? '#facc15' : '#57534e';
  const goldShade = unlocked ? '#d97706' : '#44403c';
  const baseDark = unlocked ? '#78350f' : '#292524';
  const gemColor = unlocked ? accentColor : '#44403c';

  return (
    <svg
      viewBox="0 0 16 16"
      className="w-6 h-6 sm:w-7 sm:h-7 image-render-pixelated"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {/* Alças laterais */}
      <rect x="2" y="3" width="2" height="1" fill={goldShade} />
      <rect x="1" y="4" width="1" height="3" fill={goldShade} />
      <rect x="2" y="7" width="2" height="1" fill={goldShade} />
      <rect x="12" y="3" width="2" height="1" fill={goldShade} />
      <rect x="14" y="4" width="1" height="3" fill={goldShade} />
      <rect x="12" y="7" width="2" height="1" fill={goldShade} />

      {/* Corpo da taça */}
      <rect x="4" y="2" width="8" height="1" fill={goldLight} />
      <rect x="4" y="3" width="8" height="4" fill={goldMain} />
      <rect x="5" y="3" width="2" height="3" fill={goldLight} />
      <rect x="10" y="3" width="2" height="4" fill={goldShade} />
      <rect x="5" y="7" width="6" height="2" fill={goldMain} />
      <rect x="6" y="9" width="4" height="1" fill={goldShade} />

      {/* Gema central */}
      <rect x="7" y="4" width="2" height="2" fill={gemColor} />

      {/* Haste e pedestal */}
      <rect x="7" y="10" width="2" height="2" fill={goldShade} />
      <rect x="5" y="12" width="6" height="1" fill={goldMain} />
      <rect x="4" y="13" width="8" height="2" fill={baseDark} />
      <rect x="5" y="13" width="6" height="1" fill={goldShade} />
    </svg>
  );
};

const TeamEmblemCrest: React.FC<{ team: TeamId | null }> = ({ team }) => {
  const meta = team ? TEAM_METADATA[team] : null;
  return (
    <div
      className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center border-2 shrink-0 shadow-md"
      style={{
        backgroundColor: meta ? meta.darkColor : '#1c1917',
        borderColor: meta ? meta.accentColor : '#78716c',
      }}
    >
      {team === 'BLUE' && (
        <svg viewBox="0 0 20 20" className="w-6 h-6" aria-hidden="true">
          <path d="M3 5 Q5 11 9 11 L11 11 Q15 11 17 5 L15 4 Q13 8 10 8 Q7 8 5 4 Z" fill="#fde047" />
          <circle cx="10" cy="14" r="2.2" fill="#93c5fd" />
        </svg>
      )}
      {team === 'RED' && (
        <svg viewBox="0 0 20 20" className="w-6 h-6" aria-hidden="true">
          <path d="M4 15 Q7 5 16 4 Q13 10 15 14 Q10 13 4 15 Z" fill="#f87171" />
          <polygon points="13,7 17,6 14,9" fill="#facc15" />
        </svg>
      )}
      {team === 'YELLOW' && (
        <svg viewBox="0 0 20 20" className="w-6 h-6" aria-hidden="true">
          <path d="M9 16 Q4 10 7 4 Q10 8 10 14 Z" fill="#fffbeb" />
          <path d="M11 16 Q16 10 13 4 Q10 8 10 14 Z" fill="#fde047" />
          <circle cx="7.5" cy="5.5" r="1.4" fill="#f59e0b" />
          <circle cx="12.5" cy="5.5" r="1.4" fill="#f59e0b" />
        </svg>
      )}
      {team === 'GREEN' && (
        <svg viewBox="0 0 20 20" className="w-6 h-6" aria-hidden="true">
          <ellipse cx="10" cy="11" rx="6" ry="5" fill="#4ade80" stroke="#14532d" strokeWidth="1" />
          <ellipse cx="10" cy="7" rx="4" ry="1.6" fill="#38bdf8" />
          <line x1="7" y1="11" x2="13" y2="11" stroke="#fef08a" strokeWidth="1.2" />
        </svg>
      )}
      {!team && (
        <svg viewBox="0 0 20 20" className="w-6 h-6 opacity-80" aria-hidden="true">
          <circle cx="10" cy="10" r="6" fill="none" stroke="#d6d3d1" strokeWidth="1.5" strokeDasharray="2 2" />
          <text x="10" y="13" textAnchor="middle" fill="#e7e5e4" fontSize="8" fontWeight="bold">
            ?
          </text>
        </svg>
      )}
    </div>
  );
};

export const InventoryOverlay: React.FC<InventoryOverlayProps> = ({
  isOpen,
  onClose,
  onToggleFullscreen,
  isFullscreen,
  onOpenHelp,
  onToggleSound,
  soundMuted,
  onReturnToTitle,
  onClearSaveConfirmed,
  player,
  potionsCount,
  heldDeliveryItems = [],
  initialFocus = 'ALL',
  performanceMode = 'BALANCED',
  onChangePerformanceMode,
}) => {
  const { gameState, villagerQuestStates } = useGameState();
  const [selectedScrollId, setSelectedScrollId] = useState<string>(CHAMPION_SCROLLS[0].id);
  const [selectedVillager, setSelectedVillager] = useState<VillagerDefinition>(ISLAND_VILLAGERS[0]);
  const [trophyFilter, setTrophyFilter] = useState<'ALL' | SideQuestState>('ALL');
  const [confirmClearSave, setConfirmClearSave] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setConfirmClearSave(false);
    } else {
      // Seleciona primeiro troféu concluído ou em curso para contexto útil ao abrir
      const priorityVillager =
        ISLAND_VILLAGERS.find((v) => villagerQuestStates[v.questId] === 'IN_PROGRESS') ??
        ISLAND_VILLAGERS.find((v) => gameState.trophies.includes(v.questId)) ??
        ISLAND_VILLAGERS[0];
      setSelectedVillager(priorityVillager);
    }
  }, [isOpen, gameState.trophies, villagerQuestStates]);

  const teamMeta = gameState.selectedTeam ? TEAM_METADATA[gameState.selectedTeam] : null;
  const scrollsCount = gameState.scrolls.length;
  const trophiesCount = gameState.trophies.length;
  const activeScrollSpec =
    CHAMPION_SCROLLS.find((s) => s.id === selectedScrollId) ?? CHAMPION_SCROLLS[0];
  const isSelectedScrollUnlocked = gameState.scrolls.includes(activeScrollSpec.id);

  const selectedVillagerState: SideQuestState =
    villagerQuestStates[selectedVillager.questId] ?? 'NOT_STARTED';

  const visibleVillagers = ISLAND_VILLAGERS.filter((v) => {
    if (trophyFilter === 'ALL') return true;
    const st: SideQuestState = villagerQuestStates[v.questId] ?? 'NOT_STARTED';
    return st === trophyFilter;
  });

  const remainingScrolls = Math.max(0, 7 - scrollsCount);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-5 z-50 select-none overflow-y-auto"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label="Livro de Registo e Menu de Pausa"
        >
          <motion.div
            initial={{ scale: 0.95, y: 14 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.95, y: 14 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-3xl game-modal-frame rounded-2xl p-3 sm:p-5 relative shadow-[0_24px_70px_rgba(0,0,0,0.98)] border-2 border-amber-500 max-h-[94dvh] flex flex-col my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Cantoneiras em latão Shinto */}
            <div className="game-corner-ornament game-corner-tl" />
            <div className="game-corner-ornament game-corner-tr" />
            <div className="game-corner-ornament game-corner-bl" />
            <div className="game-corner-ornament game-corner-br" />

            {/* Botão Fechar */}
            <button
              type="button"
              onClick={onClose}
              className="absolute top-3 right-3 game-btn-close z-10 min-w-[36px] min-h-[36px]"
              title="Fechar Livro de Registo [ESC]"
              aria-label="Fechar Livro de Registo"
            >
              <CloseCrossIcon size={12} className="text-rose-200" />
            </button>

            {/* ================= CABEÇALHO DO LIVRO DE REGISTO ================= */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-amber-800/70 pr-10">
              <div className="flex items-center gap-2.5 min-w-0">
                <TeamEmblemCrest team={gameState.selectedTeam} />
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-sm sm:text-base font-display tracking-wider uppercase text-amber-200 leading-tight">
                      Livro de Registo
                    </h2>
                    <span className="game-keycap game-keycap-rose text-[8px] px-1.5 py-0.5">
                      ESC
                    </span>
                  </div>
                  <div className="text-[11px] sm:text-xs font-dialogue text-amber-100/85 mt-0.5 truncate">
                    {teamMeta ? (
                      <span>
                        Equipa <strong style={{ color: teamMeta.lightColor }}>{teamMeta.teamName}</strong>
                        <span aria-hidden="true"> · </span>
                        <span>Nível {player.level}</span>
                        <span aria-hidden="true"> · </span>
                        <span>Poções: {potionsCount}</span>
                      </span>
                    ) : (
                      <span>
                        Recruta Livre (escolha equipa na Praça) · Nível {player.level} · Poções: {potionsCount}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Contador Global Limpo em Numerais Tabulares */}
              <div className="text-xs sm:text-sm font-display text-amber-300 tabular-nums tracking-wide">
                Troféus: <span className="text-amber-100 font-bold">{trophiesCount}/{ISLAND_VILLAGERS.length}</span>
                <span className="mx-1.5 text-amber-500/70" aria-hidden="true">|</span>
                Pergaminhos: <span className="text-amber-100 font-bold">{scrollsCount}/7</span>
              </div>
            </div>

            {/* ================= CORPO EM PERGAMINHO WASHI ENVELHECIDO ================= */}
            <div className="flex-1 min-h-0 overflow-y-auto pr-0.5 space-y-3">
              {/* Cilindro superior decorativo de pergaminho */}
              <div className="game-parchment rounded-xl border-2 border-amber-800/70 p-3 sm:p-4 shadow-inner space-y-4">
                {/* ---------- SECÇÃO SUPERIOR: 7 PERGAMINHOS SAGRADOS ---------- */}
                <section
                  aria-label="Pergaminhos Sagrados"
                  className={initialFocus === 'SCROLLS' ? 'ring-2 ring-amber-600/50 rounded-lg p-1.5 -m-1.5' : ''}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <div>
                      <h3 className="text-xs sm:text-sm font-display uppercase tracking-wider text-amber-950 font-black">
                        Pergaminhos Sagrados ({scrollsCount}/7)
                      </h3>
                      <p className="text-[11px] font-dialogue text-amber-900/80">
                        {scrollsCount >= 7
                          ? 'Todos os 7 Campeões da ilha foram consagrados!'
                          : `Faltam ${remainingScrolls} ${remainingScrolls === 1 ? 'pergaminho' : 'pergaminhos'} para consagrar os 7 Campeões da ilha.`}
                      </p>
                    </div>
                  </div>

                  {/* 7 Pedestais */}
                  <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                    {CHAMPION_SCROLLS.map((scroll) => {
                      const unlocked = gameState.scrolls.includes(scroll.id);
                      const isSelected = activeScrollSpec.id === scroll.id;

                      return (
                        <button
                          key={scroll.id}
                          type="button"
                          onClick={() => setSelectedScrollId(scroll.id)}
                          className={`group relative flex flex-col items-center justify-between p-2 rounded-xl border-2 transition-transform cursor-pointer min-h-[78px] ${
                            unlocked
                              ? 'bg-[#1f130c] text-amber-100 border-amber-400 shadow-md hover:-translate-y-0.5'
                              : 'bg-stone-900/80 text-stone-400 border-dashed border-stone-600/80 opacity-70 hover:opacity-95'
                          } ${isSelected ? 'ring-2 ring-amber-600 ring-offset-1 ring-offset-[#f7f1e1]' : ''}`}
                          style={
                            unlocked
                              ? { boxShadow: `0 0 14px ${scroll.glowColor}` }
                              : undefined
                          }
                          title={`${scroll.title} — ${scroll.championName} (${scroll.sport})`}
                        >
                          {/* Pedestal / Ícone */}
                          <div
                            className={`w-10 h-10 rounded-full flex items-center justify-center border relative ${
                              unlocked
                                ? 'bg-amber-950/80 border-amber-300'
                                : 'bg-stone-950/90 border-stone-700 grayscale opacity-55'
                            }`}
                          >
                            <SportScrollIcon
                              biome={scroll.biome}
                              size={20}
                              accentColor={unlocked ? scroll.accentColor : '#64748b'}
                            />
                            {unlocked && (
                              <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-emerald-600 border border-amber-200 flex items-center justify-center">
                                <CheckSealIcon size={8} className="text-white" />
                              </span>
                            )}
                          </div>

                          {/* Legenda curta do Campeão */}
                          <span className="mt-1.5 text-[9.5px] font-display leading-tight text-center truncate w-full">
                            {scroll.championName}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Faixa de inspeção do Pergaminho selecionado */}
                  <div className="mt-2 px-3 py-2 rounded-lg bg-amber-950/10 border border-amber-900/25 flex flex-wrap items-center justify-between gap-2 text-[11px] font-dialogue text-amber-950">
                    <div>
                      <strong className="font-bold">{activeScrollSpec.title}</strong>
                      <span aria-hidden="true"> · </span>
                      <span>
                        {activeScrollSpec.championName} ({activeScrollSpec.sport})
                      </span>
                      <span aria-hidden="true"> · </span>
                      <span>{activeScrollSpec.hint}</span>
                    </div>
                    <span
                      className={`font-display text-[10px] font-bold uppercase ${
                        isSelectedScrollUnlocked ? 'text-emerald-800' : 'text-amber-800'
                      }`}
                    >
                      {isSelectedScrollUnlocked ? 'Conquistado' : 'Bloqueado'}
                    </span>
                  </div>
                </section>

                <div className="border-t border-amber-900/25" />

                {/* ---------- SECÇÃO BASE: GRELHA DOS TROFÉUS DE FRAÇÕES ---------- */}
                <section
                  aria-label="Troféus de Frações"
                  className={initialFocus === 'TROPHIES' ? 'ring-2 ring-amber-600/50 rounded-lg p-1.5 -m-1.5' : ''}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <div>
                      <h3 className="text-xs sm:text-sm font-display uppercase tracking-wider text-amber-950 font-black">
                        Troféus de Frações ({trophiesCount}/{ISLAND_VILLAGERS.length})
                      </h3>
                      <p className="text-[11px] font-dialogue text-amber-900/80 tabular-nums">
                        +{trophiesCount * SIDE_QUEST_TROPHY_POINTS} pontos somados ao Placar das Equipas
                      </p>
                    </div>

                    {/* Filtro compacto */}
                    <div className="flex items-center gap-1 bg-amber-950/10 p-0.5 rounded-lg border border-amber-900/20">
                      {(
                        [
                          { key: 'ALL', label: 'Todos' },
                          { key: 'IN_PROGRESS', label: 'Em Curso' },
                          { key: 'COMPLETED', label: 'Conquistados' },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.key}
                          type="button"
                          onClick={() => setTrophyFilter(tab.key)}
                          className={`px-2 py-1 rounded-md text-[10px] font-display cursor-pointer transition-colors whitespace-nowrap ${
                            trophyFilter === tab.key
                              ? 'bg-amber-800 text-amber-50 font-bold'
                              : 'text-amber-950/75 hover:bg-amber-900/10'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Mochila de Entregas Ativas */}
                  {heldDeliveryItems.length > 0 && (
                    <div className="mb-2.5 px-3 py-1.5 rounded-lg bg-sky-900/15 border border-sky-800/35 text-[11px] font-dialogue text-sky-950">
                      <strong className="font-bold">Entregas na mochila: </strong>
                      <span>{heldDeliveryItems.join(' · ')}</span>
                    </div>
                  )}

                  {/* Grelha de 26 Slots Circulares */}
                  <div className="grid grid-cols-5 xs:grid-cols-6 sm:grid-cols-8 md:grid-cols-11 gap-2 justify-items-center">
                    {visibleVillagers.map((villager) => {
                      const unlocked = gameState.trophies.includes(villager.questId);
                      const qState: SideQuestState =
                        villagerQuestStates[villager.questId] ?? 'NOT_STARTED';
                      const isInProgress = !unlocked && qState === 'IN_PROGRESS';
                      const isSelected = selectedVillager.id === villager.id;

                      return (
                        <button
                          key={villager.id}
                          type="button"
                          onClick={() => setSelectedVillager(villager)}
                          onMouseEnter={() => setSelectedVillager(villager)}
                          className={`relative w-11 h-11 sm:w-12 sm:h-12 rounded-full flex items-center justify-center transition-transform cursor-pointer ${
                            unlocked
                              ? 'bg-gradient-to-br from-[#2a170a] to-[#140a04] border-2 border-amber-400 shadow-[0_0_10px_rgba(245,158,11,0.45)] hover:scale-105'
                              : isInProgress
                              ? 'bg-sky-950/20 border-2 border-dashed border-sky-700 opacity-85 hover:scale-105'
                              : 'bg-amber-950/10 border-2 border-dashed border-amber-900/45 opacity-45 hover:opacity-80'
                          } ${
                            isSelected
                              ? 'ring-2 ring-red-700 ring-offset-2 ring-offset-[#f7f1e1]'
                              : ''
                          }`}
                          title={`${villager.trophyName} — ${villager.name} (${villager.biomeLabel})`}
                          aria-label={`${villager.trophyName} (${
                            unlocked ? 'Conquistado' : isInProgress ? 'Em curso' : 'Disponível'
                          })`}
                        >
                          <PixelArtTrophyIcon
                            unlocked={unlocked}
                            accentColor={villager.trophyColor}
                          />
                          {isInProgress && (
                            <span
                              className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-sky-500 border border-white"
                              title="Entrega em curso"
                            />
                          )}
                        </button>
                      );
                    })}
                    {visibleVillagers.length === 0 && (
                      <div className="col-span-full py-4 text-xs font-dialogue text-amber-900/75">
                        Nenhum troféu encontrado neste filtro.
                      </div>
                    )}
                  </div>

                  {/* Cartão de Detalhe do Troféu Selecionado */}
                  <div className="mt-2.5 px-3 py-2 rounded-lg bg-amber-950/10 border border-amber-900/25 text-amber-950">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="font-display text-xs font-black text-amber-950">
                        {selectedVillager.trophyName}
                      </div>
                      <span
                        className={`font-display text-[10px] font-bold uppercase ${
                          selectedVillagerState === 'COMPLETED'
                            ? 'text-emerald-800'
                            : selectedVillagerState === 'IN_PROGRESS'
                            ? 'text-sky-800'
                            : 'text-amber-800'
                        }`}
                      >
                        {selectedVillagerState === 'COMPLETED'
                          ? 'Conquistado'
                          : selectedVillagerState === 'IN_PROGRESS'
                          ? 'Em curso'
                          : 'Disponível'}
                      </span>
                    </div>
                    <div className="text-[11px] font-dialogue text-amber-900/85 mt-0.5">
                      <span>{selectedVillager.name}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{selectedVillager.biomeLabel}</span>
                      <span aria-hidden="true"> · </span>
                      <span>
                        {selectedVillager.questType === 'DELIVERY'
                          ? 'Entrega pela Ilha'
                          : 'Desafio de Fração'}
                      </span>
                      <span aria-hidden="true"> · </span>
                      <span className="tabular-nums">+{SIDE_QUEST_TROPHY_POINTS} pts</span>
                    </div>
                    <p className="text-[11px] font-dialogue text-amber-950/90 mt-1 leading-snug">
                      {selectedVillager.hint}
                    </p>
                  </div>
                </section>
              </div>
            </div>

            {/* ================= RODAPÉ: OPÇÕES DE SISTEMA INTEGRADAS ================= */}
            <div className="pt-2.5 mt-2.5 border-t border-amber-900/60 space-y-2">
              {confirmClearSave ? (
                <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-rose-950/85 border border-rose-400/70 text-rose-100 text-xs font-dialogue">
                  <span className="font-semibold">
                    Apagar todo o progresso salvo (pergaminhos, troféus e equipa)?
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmClearSave(false);
                        onClearSaveConfirmed();
                      }}
                      className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-display text-[10.5px] font-bold cursor-pointer min-h-[36px] whitespace-nowrap"
                    >
                      Confirmar Limpeza
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClearSave(false)}
                      className="px-3 py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-amber-100 font-display text-[10.5px] cursor-pointer min-h-[36px] whitespace-nowrap"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {/* Ação Principal: Retomar */}
                  <button
                    type="button"
                    onClick={onClose}
                    className="game-btn-torii px-4 py-2 rounded-xl font-display text-xs tracking-wider cursor-pointer flex items-center justify-center gap-2 min-h-[42px] whitespace-nowrap shrink-0"
                  >
                    <PlayArrowIcon size={14} className="fill-amber-300 text-amber-300" />
                    <span className="font-black text-amber-100">Retomar Aventura</span>
                  </button>

                  {/* Botões de Sistema */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={onToggleSound}
                      className="game-btn-stone px-2.5 py-1.5 rounded-xl font-display text-[10px] text-amber-200 cursor-pointer flex items-center gap-1.5 min-h-[40px] whitespace-nowrap shrink-0"
                    >
                      <AudioSoundIcon
                        muted={soundMuted}
                        size={14}
                        className={soundMuted ? 'text-rose-400' : 'text-amber-300'}
                      />
                      <span>Som: {soundMuted ? 'Off' : 'On'}</span>
                    </button>

                    {onChangePerformanceMode && (
                      <button
                        type="button"
                        onClick={() => {
                          const nextMode: PerformanceMode =
                            performanceMode === 'BALANCED'
                              ? 'PERFORMANCE'
                              : performanceMode === 'PERFORMANCE'
                              ? 'HIGH'
                              : 'BALANCED';
                          onChangePerformanceMode(nextMode);
                        }}
                        className="game-btn-stone px-2.5 py-1.5 rounded-xl font-display text-[10px] text-amber-200 cursor-pointer flex items-center gap-1.5 min-h-[40px] whitespace-nowrap shrink-0"
                        title="Alternar qualidade gráfica e escala de resolução do jogo"
                      >
                        <span>
                          Gráficos:{' '}
                          {performanceMode === 'PERFORMANCE'
                            ? 'Máximo FPS'
                            : performanceMode === 'HIGH'
                            ? 'Alto Detalhe'
                            : 'Equilibrado'}
                        </span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={onToggleFullscreen}
                      className="game-btn-stone px-2.5 py-1.5 rounded-xl font-display text-[10px] text-amber-200 cursor-pointer flex items-center gap-1.5 min-h-[40px] whitespace-nowrap shrink-0"
                    >
                      <FullscreenIcon
                        isMaximized={isFullscreen}
                        size={14}
                        className="text-amber-300"
                      />
                      <span>{isFullscreen ? 'Moldura' : 'Tela Cheia'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={onOpenHelp}
                      className="game-btn-stone px-2.5 py-1.5 rounded-xl font-display text-[10px] text-amber-200 cursor-pointer flex items-center gap-1.5 min-h-[40px] whitespace-nowrap shrink-0"
                    >
                      <AdventureGuideIcon size={14} className="text-amber-300" />
                      <span>Guia</span>
                    </button>

                    <button
                      type="button"
                      onClick={onReturnToTitle}
                      className="game-btn-stone px-2.5 py-1.5 rounded-xl font-display text-[10px] text-amber-200 hover:border-amber-400 cursor-pointer flex items-center gap-1.5 min-h-[40px] whitespace-nowrap shrink-0"
                      title="Regressar à Tela Inicial (o save automático é mantido)"
                    >
                      <RestartGongIcon size={14} className="text-amber-300" />
                      <span>Menu Inicial</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setConfirmClearSave(true)}
                      className="game-btn-stone px-2.5 py-1.5 rounded-xl font-display text-[10px] text-rose-200 border-rose-500/50 hover:border-rose-400 cursor-pointer min-h-[40px] whitespace-nowrap shrink-0"
                      title="Apagar progresso salvo em localStorage"
                    >
                      Apagar Save
                    </button>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
