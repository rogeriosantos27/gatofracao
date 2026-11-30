/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BiomeType } from '../types';
import { CHAMPION_SCROLLS, useGameState } from '../useGameState';
import { ISLAND_VILLAGERS } from '../islandVillagers';
import { Som } from '../sound';
import {
  CheckSealIcon,
  CloseCrossIcon,
  CompassRoseIcon,
  GoldenSparkleIcon,
  PlayArrowIcon,
  SportScrollIcon,
  ToriiGateIcon,
  TrophyChaliceIcon,
} from './GameIcons';

export interface ShrineCeremonyOverlayProps {
  onClose: () => void;
  onFastTravel?: (biome: BiomeType) => void;
  skipAnimationInitially?: boolean;
}

const FAST_TRAVEL_DESTINATIONS: { biome: BiomeType; label: string; color: string }[] = [
  { biome: 'VILA', label: 'Praça Central', color: '#facc15' },
  { biome: 'BAMBU', label: 'Floresta de Bambu', color: '#10b981' },
  { biome: 'CIDADE_SKATE', label: 'Cidade Tanooki', color: '#a855f7' },
  { biome: 'NEVE', label: 'Montanha Nevada', color: '#38bdf8' },
  { biome: 'LAVA', label: 'Campo de Lava', color: '#ef4444' },
  { biome: 'PALACIO_AGUA', label: 'Palácio Subaquático', color: '#3b82f6' },
  { biome: 'LAGO_LOTUS', label: 'Praia / Lago Lótus', color: '#14b8a6' },
  { biome: 'DESERTO', label: 'Costa Tropical', color: '#f59e0b' },
];

/** Medalha / Coroa 16-bits Pixel-Art "Mestre das Frações da Ilha" */
const GrandMasterCrownPixelArt: React.FC<{ active: boolean }> = ({ active }) => (
  <svg
    viewBox="0 0 32 28"
    className={`w-20 h-[70px] sm:w-24 sm:h-[84px] transition-all duration-500 ${
      active ? 'scale-100 opacity-100' : 'scale-90 opacity-40'
    }`}
    shapeRendering="crispEdges"
    aria-hidden="true"
  >
    {/* Aura pixelada */}
    {active && (
      <>
        <rect x="15" y="0" width="2" height="2" fill="#fef08a" />
        <rect x="4" y="3" width="2" height="2" fill="#fde047" />
        <rect x="26" y="3" width="2" height="2" fill="#fde047" />
        <rect x="1" y="13" width="2" height="2" fill="#fef08a" />
        <rect x="29" y="13" width="2" height="2" fill="#fef08a" />
      </>
    )}
    {/* Contorno da Coroa Imperial */}
    <rect x="4" y="9" width="24" height="12" fill="#1a1618" />
    <rect x="5" y="7" width="4" height="4" fill="#1a1618" />
    <rect x="14" y="4" width="4" height="6" fill="#1a1618" />
    <rect x="23" y="7" width="4" height="4" fill="#1a1618" />

    {/* Corpo dourado 16-bits */}
    <rect x="6" y="8" width="2" height="4" fill="#facc15" />
    <rect x="15" y="5" width="2" height="6" fill="#fef08a" />
    <rect x="24" y="8" width="2" height="4" fill="#facc15" />
    <rect x="5" y="11" width="22" height="8" fill="#eab308" />
    <rect x="5" y="11" width="22" height="2" fill="#fef08a" />
    <rect x="5" y="17" width="22" height="2" fill="#b45309" />

    {/* Fita vermelha cerimonial */}
    <rect x="5" y="19" width="22" height="3" fill="#b91c1c" />
    <rect x="6" y="19" width="20" height="1" fill="#ef4444" />

    {/* 7 Gemas coloridas dos 7 Campeões na coroa */}
    <rect x="6" y="14" width="2" height="2" fill="#10b981" />
    <rect x="9" y="14" width="2" height="2" fill="#a855f7" />
    <rect x="12" y="14" width="2" height="2" fill="#38bdf8" />
    <rect x="15" y="13" width="2" height="3" fill="#ef4444" />
    <rect x="18" y="14" width="2" height="2" fill="#3b82f6" />
    <rect x="21" y="14" width="2" height="2" fill="#14b8a6" />
    <rect x="24" y="14" width="2" height="2" fill="#f59e0b" />

    {/* Medalhão pendente */}
    <rect x="12" y="22" width="8" height="5" fill="#1a1618" />
    <rect x="13" y="22" width="6" height="4" fill="#facc15" />
    <rect x="14" y="23" width="4" height="2" fill="#ffffff" />
  </svg>
);

export const ShrineCeremonyOverlay: React.FC<ShrineCeremonyOverlayProps> = ({
  onClose,
  onFastTravel,
  skipAnimationInitially = false,
}) => {
  const {
    unlockedScrolls,
    completedQuests,
    accuracyPercentage,
    session,
    freeRoamUnlocked,
    unlockFreeRoam,
    replayChampionChallenge,
  } = useGameState();

  const [litCount, setLitCount] = useState<number>(skipAnimationInitially ? 7 : 0);
  const [ceremonyStage, setCeremonyStage] = useState<'IGNITING' | 'REVEALED'>(
    skipAnimationInitially ? 'REVEALED' : 'IGNITING'
  );
  const [activeSubPanel, setActiveSubPanel] = useState<'SUMMARY' | 'REPLAY' | 'TRAVEL'>('SUMMARY');
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  const runCeremonySequence = () => {
    clearTimers();
    setCeremonyStage('IGNITING');
    setLitCount(0);

    for (let i = 0; i < CHAMPION_SCROLLS.length; i++) {
      const id = window.setTimeout(() => {
        setLitCount(i + 1);
        Som.shrinePedestalIgnite(i);
      }, 240 + i * 320);
      timersRef.current.push(id);
    }

    const revealId = window.setTimeout(() => {
      setCeremonyStage('REVEALED');
      Som.shrineCeremonyChord();
      unlockFreeRoam();
    }, 240 + CHAMPION_SCROLLS.length * 320 + 260);
    timersRef.current.push(revealId);
  };

  useEffect(() => {
    if (skipAnimationInitially) {
      unlockFreeRoam();
      Som.shrineCeremonyChord();
      return;
    }
    runCeremonySequence();
    return clearTimers;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        Som.click();
        unlockFreeRoam();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, unlockFreeRoam]);

  const handleSkipAnimation = () => {
    clearTimers();
    setLitCount(7);
    setCeremonyStage('REVEALED');
    unlockFreeRoam();
    Som.shrineCeremonyChord();
  };

  const handleContinueFreeRoam = () => {
    Som.click();
    unlockFreeRoam();
    onClose();
  };

  const totalVillagerQuests = ISLAND_VILLAGERS.length;

  const arcPositions = useMemo(
    () =>
      CHAMPION_SCROLLS.map((scroll, idx) => {
        const t = idx / (CHAMPION_SCROLLS.length - 1);
        const angle = (-165 + 150 * t) * (Math.PI / 180);
        const xPct = 50 + Math.cos(angle) * 40;
        const yPct = 76 + Math.sin(angle) * 56;
        return { scroll, idx, xPct, yPct };
      }),
    []
  );

  return (
    <div
      className="fixed inset-0 z-[75] bg-slate-950/90 backdrop-blur-[3px] flex items-center justify-center p-2 sm:p-4 select-none"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shrine-ceremony-title"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="relative w-full max-w-3xl max-h-[93vh] overflow-y-auto bg-[#17110d] border-4 border-[#facc15] shadow-[0_0_0_3px_#451a03,0_24px_60px_rgba(0,0,0,0.95)] p-3 sm:p-5 text-amber-100">
        {/* Cabeçalho 16-bits */}
        <div className="flex items-start justify-between gap-2 pb-3 border-b-2 border-amber-700/70">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 bg-amber-900/80 border-2 border-amber-300 flex items-center justify-center shrink-0">
              <ToriiGateIcon size={18} className="text-amber-300" />
            </div>
            <div className="min-w-0">
              <div className="font-pixel text-[8px] sm:text-[9px] text-amber-300 tracking-widest uppercase">
                Praça Central · Altar Sagrado
              </div>
              <h2
                id="shrine-ceremony-title"
                className="font-display text-sm sm:text-lg text-white tracking-wide truncate"
              >
                Cerimónia da Grande Conquista
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {ceremonyStage === 'IGNITING' ? (
              <button
                type="button"
                onClick={handleSkipAnimation}
                className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-amber-200 border-2 border-amber-500/70 font-pixel text-[8px] cursor-pointer whitespace-nowrap"
              >
                PULAR ANIMAÇÃO
              </button>
            ) : (
              <button
                type="button"
                onClick={runCeremonySequence}
                className="px-2.5 py-1.5 bg-amber-950/90 hover:bg-amber-900 text-amber-200 border-2 border-amber-500/70 font-pixel text-[8px] cursor-pointer whitespace-nowrap"
              >
                REVER CERIMÓNIA
              </button>
            )}
            <button
              type="button"
              onClick={handleContinueFreeRoam}
              className="w-8 h-8 bg-stone-900 hover:bg-stone-800 border-2 border-amber-400/70 flex items-center justify-center cursor-pointer"
              title="Fechar e Continuar Explorando (Esc)"
              aria-label="Fechar Cerimónia"
            >
              <CloseCrossIcon size={13} className="text-amber-200" />
            </button>
          </div>
        </div>

        {/* Palco Visual do Arco dos 7 Emblemas + Coroa Mestre das Frações */}
        <div className="relative mt-3 h-48 sm:h-52 bg-gradient-to-b from-[#0b132b] via-[#1c1917] to-[#291b10] border-2 border-amber-600/70 overflow-hidden">
          {/* Coluna de Luz Dourada central quando revelado */}
          <div
            className={`absolute left-1/2 -translate-x-1/2 top-0 bottom-0 w-24 pointer-events-none transition-opacity duration-700 ${
              ceremonyStage === 'REVEALED' ? 'opacity-100' : 'opacity-0'
            }`}
            style={{
              background:
                'linear-gradient(180deg, rgba(254,249,195,0.08) 0%, rgba(250,204,21,0.36) 55%, rgba(250,204,21,0.52) 100%)',
            }}
          />

          {/* 7 Pedestais em Arco */}
          {arcPositions.map(({ scroll, idx, xPct, yPct }) => {
            const isOwned = unlockedScrolls.includes(scroll.id);
            const isLit = idx < litCount && isOwned;
            return (
              <div
                key={scroll.id}
                className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center transition-all duration-300"
                style={{ left: `${xPct}%`, top: `${yPct}%` }}
              >
                <div
                  className={`w-9 h-9 sm:w-10 sm:h-10 border-2 flex items-center justify-center transition-all duration-300 ${
                    isLit ? 'scale-110' : 'opacity-40 grayscale scale-95'
                  }`}
                  style={{
                    backgroundColor: isLit ? '#1c140d' : '#0f172a',
                    borderColor: isLit ? scroll.accentColor : '#475569',
                    boxShadow: isLit ? `0 0 14px ${scroll.accentColor}` : 'none',
                  }}
                >
                  <SportScrollIcon biome={scroll.biome} size={18} accentColor={scroll.accentColor} />
                </div>
                <span
                  className="mt-1 font-pixel text-[7px] px-1 bg-slate-950/90 border whitespace-nowrap"
                  style={{
                    borderColor: isLit ? scroll.accentColor : '#334155',
                    color: isLit ? '#fef9c3' : '#64748b',
                  }}
                >
                  {scroll.championName}
                </span>
              </div>
            );
          })}

          {/* Medalha Central: Mestre das Frações da Ilha */}
          <div className="absolute left-1/2 bottom-2 -translate-x-1/2 flex flex-col items-center text-center">
            <GrandMasterCrownPixelArt active={ceremonyStage === 'REVEALED'} />
            <div
              className={`mt-1 px-3 py-1 bg-[#140d08]/95 border-2 transition-all duration-500 ${
                ceremonyStage === 'REVEALED'
                  ? 'border-amber-300 opacity-100 translate-y-0'
                  : 'border-stone-700 opacity-60 translate-y-1'
              }`}
            >
              <div className="font-pixel text-[8px] sm:text-[9px] text-yellow-300 tracking-wider uppercase whitespace-nowrap">
                {ceremonyStage === 'REVEALED'
                  ? 'Mestre das Frações da Ilha'
                  : `Acendendo Selos (${litCount}/7)...`}
              </div>
            </div>
          </div>
        </div>

        {/* Estatísticas Reais do Jogador */}
        <div className="grid grid-cols-3 gap-2 mt-3">
          <div className="bg-stone-900/90 border-2 border-amber-600/60 p-2 sm:p-2.5 text-center">
            <div className="font-pixel text-[7.5px] sm:text-[8px] text-amber-300 uppercase">
              Pergaminhos
            </div>
            <div className="font-mono font-black text-base sm:text-xl text-white tabular-nums mt-0.5">
              {unlockedScrolls.length}/7
            </div>
          </div>
          <div className="bg-stone-900/90 border-2 border-amber-600/60 p-2 sm:p-2.5 text-center">
            <div className="font-pixel text-[7.5px] sm:text-[8px] text-amber-300 uppercase">
              Troféus de Missões
            </div>
            <div className="font-mono font-black text-base sm:text-xl text-emerald-300 tabular-nums mt-0.5">
              {completedQuests.length}/{totalVillagerQuests}
            </div>
          </div>
          <div className="bg-stone-900/90 border-2 border-amber-600/60 p-2 sm:p-2.5 text-center">
            <div className="font-pixel text-[7.5px] sm:text-[8px] text-amber-300 uppercase">
              Precisão Geral
            </div>
            <div className="font-mono font-black text-base sm:text-xl text-sky-300 tabular-nums mt-0.5">
              {accuracyPercentage}%
            </div>
            <div className="font-retro text-xs text-slate-300 tabular-nums">
              {session.correctAnswersCount}/{session.totalAttemptsCount} acertos
            </div>
          </div>
        </div>

        {/* Botões Principais de Escolha */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-3">
          <button
            type="button"
            onClick={handleContinueFreeRoam}
            className="min-h-[46px] px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white border-2 border-white font-pixel text-[9px] sm:text-[10px] flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <CompassRoseIcon size={15} className="text-yellow-300 shrink-0" />
            <span>CONTINUAR EXPLORANDO A ILHA</span>
          </button>

          <button
            type="button"
            onClick={() => {
              Som.click();
              setActiveSubPanel((prev) => (prev === 'REPLAY' ? 'SUMMARY' : 'REPLAY'));
            }}
            className={`min-h-[46px] px-4 py-2.5 border-2 font-pixel text-[9px] sm:text-[10px] flex items-center justify-center gap-2 cursor-pointer transition-colors ${
              activeSubPanel === 'REPLAY'
                ? 'bg-amber-400 text-slate-950 border-white'
                : 'bg-amber-900/90 hover:bg-amber-800 text-amber-100 border-amber-300'
            }`}
          >
            <TrophyChaliceIcon
              size={15}
              className={activeSubPanel === 'REPLAY' ? 'text-slate-950' : 'text-yellow-300'}
            />
            <span>REJOGAR DESAFIOS</span>
          </button>
        </div>

        {/* Subpainel de Viagem Rápida (Exploração Livre) */}
        {onFastTravel && (
          <div className="mt-3 bg-stone-900/80 border-2 border-amber-700/60 p-2.5">
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-1.5 font-pixel text-[8px] sm:text-[9px] text-amber-300 uppercase">
                <GoldenSparkleIcon size={12} className="text-yellow-300" />
                <span>
                  Viagem Rápida pelo Arquipélago {freeRoamUnlocked ? '· Modo Livre Ativo' : ''}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  Som.click();
                  setActiveSubPanel((prev) => (prev === 'TRAVEL' ? 'SUMMARY' : 'TRAVEL'));
                }}
                className="font-pixel text-[7.5px] text-sky-300 hover:text-sky-200 underline cursor-pointer"
              >
                {activeSubPanel === 'TRAVEL' ? 'Ocultar Destinos' : 'Mostrar Destinos'}
              </button>
            </div>

            {activeSubPanel === 'TRAVEL' && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {FAST_TRAVEL_DESTINATIONS.map((dest) => (
                  <button
                    key={dest.biome}
                    type="button"
                    onClick={() => {
                      Som.click();
                      unlockFreeRoam();
                      onFastTravel(dest.biome);
                      onClose();
                    }}
                    className="px-2 py-2 bg-slate-900 hover:bg-slate-800 border border-amber-500/50 hover:border-amber-300 text-left cursor-pointer transition-colors flex items-center gap-1.5"
                  >
                    <span
                      className="w-2.5 h-2.5 shrink-0 border border-white/60"
                      style={{ backgroundColor: dest.color }}
                    />
                    <span className="font-retro text-base text-amber-100 truncate leading-none">
                      {dest.label}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Subpainel de Rejogar Desafios dos 7 Campeões */}
        {activeSubPanel === 'REPLAY' && (
          <div className="mt-3 bg-slate-950/90 border-2 border-amber-500/80 p-2.5 space-y-2">
            <div className="font-pixel text-[8px] sm:text-[9px] text-yellow-300 uppercase">
              Escolha um Campeão para Rejogar e Bater Recordes
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {CHAMPION_SCROLLS.map((champ) => {
                const conquered = unlockedScrolls.includes(champ.id);
                return (
                  <div
                    key={champ.id}
                    className="flex items-center justify-between gap-2 p-2 bg-stone-900/90 border border-amber-700/60"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div
                        className="w-8 h-8 border flex items-center justify-center shrink-0"
                        style={{
                          borderColor: champ.accentColor,
                          backgroundColor: `${champ.accentColor}22`,
                        }}
                      >
                        <SportScrollIcon
                          biome={champ.biome}
                          size={16}
                          accentColor={champ.accentColor}
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="font-display text-xs text-white truncate flex items-center gap-1">
                          <span>{champ.championName}</span>
                          {conquered && <CheckSealIcon size={11} color="#4ade80" />}
                        </div>
                        <div className="font-retro text-sm text-amber-200/80 truncate leading-none">
                          {champ.sport} · {champ.biomeLabel}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        Som.click();
                        unlockFreeRoam();
                        replayChampionChallenge(champ.id);
                        onClose();
                      }}
                      className="px-2.5 py-1.5 bg-yellow-400 hover:bg-yellow-300 text-slate-950 border-2 border-white font-pixel text-[8px] flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap"
                    >
                      <PlayArrowIcon size={10} className="fill-slate-950" />
                      <span>REJOGAR</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
