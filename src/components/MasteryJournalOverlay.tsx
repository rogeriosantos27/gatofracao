/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  AchievementCategory,
  BiomeType,
  ConceptCategoryId,
  ConceptMistakeRecord,
} from '../types';
import {
  ACHIEVEMENTS_CATALOG,
  getAchievementProgressText,
} from '../achievementsSystem';
import {
  CHAMPION_SCROLLS,
  CONCEPT_CATEGORY_SPECS,
  ConceptCategorySpec,
  resolveConceptForBiome,
  useGameState,
} from '../useGameState';
import { ISLAND_VILLAGERS } from '../islandVillagers';
import { Som } from '../sound';
import { FractionMathText } from './FractionMathText';
import { FocusedDrillSummary } from './FractionChallengeOverlay';
import { AchievementPixelIcon } from './AchievementToastOverlay';
import { PedagogicalReportModal } from './PedagogicalReportModal';
import {
  AdventureGuideIcon,
  CheckSealIcon,
  CloseCrossIcon,
  CompassRoseIcon,
  GoldenSparkleIcon,
  PlayArrowIcon,
  SacredScrollIcon,
  SportScrollIcon,
  TrophyChaliceIcon,
} from './GameIcons';

export type JournalTab = 'OVERVIEW' | 'MISTAKES' | 'BIOMES' | 'ACHIEVEMENTS';

export interface MasteryJournalOverlayProps {
  onClose: () => void;
  onStartFocusedTraining: (conceptId: ConceptCategoryId, count?: 5 | 8) => void;
  onFastTravel?: (biome: BiomeType) => void;
  lastDrillBonus?: FocusedDrillSummary | null;
  initialTab?: JournalTab;
}

function formatAvgSeconds(ms: number): string {
  if (!ms || ms <= 0) return '—';
  return `${(ms / 1000).toFixed(1)}s`;
}

function formatMistakeTimestamp(ts: number): string {
  try {
    const d = new Date(ts);
    return d.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

function getAccuracyColor(pct: number | null): {
  bar: string;
  badgeBg: string;
  badgeText: string;
  label: string;
} {
  if (pct === null) {
    return {
      bar: 'bg-stone-500',
      badgeBg: 'bg-stone-800 border-stone-600',
      badgeText: 'text-stone-300',
      label: 'SEM DADOS',
    };
  }
  if (pct >= 80) {
    return {
      bar: 'bg-emerald-600',
      badgeBg: 'bg-emerald-950 border-emerald-500',
      badgeText: 'text-emerald-300',
      label: 'DOMINADO',
    };
  }
  if (pct >= 55) {
    return {
      bar: 'bg-amber-500',
      badgeBg: 'bg-amber-950 border-amber-500',
      badgeText: 'text-amber-300',
      label: 'EM EVOLUÇÃO',
    };
  }
  return {
    bar: 'bg-rose-600',
    badgeBg: 'bg-rose-950 border-rose-500',
    badgeText: 'text-rose-300',
    label: 'REFORÇAR',
  };
}

/** Ícone pixel-art de livro/diário 16-bits */
const PixelJournalBookIcon: React.FC = () => (
  <svg
    viewBox="0 0 18 18"
    className="w-6 h-6 shrink-0"
    shapeRendering="crispEdges"
    aria-hidden="true"
  >
    <rect x="2" y="2" width="14" height="14" fill="#1a1618" />
    <rect x="3" y="3" width="12" height="12" fill="#92400e" />
    <rect x="4" y="4" width="10" height="10" fill="#f4e1c1" />
    <rect x="3" y="3" width="2" height="12" fill="#78350f" />
    <rect x="7" y="6" width="5" height="1" fill="#b45309" />
    <rect x="7" y="8" width="5" height="1" fill="#78350f" />
    <rect x="7" y="10" width="4" height="1" fill="#78350f" />
    <rect x="12" y="12" width="2" height="3" fill="#dc2626" />
  </svg>
);

export const MasteryJournalOverlay: React.FC<MasteryJournalOverlayProps> = ({
  onClose,
  onStartFocusedTraining,
  onFastTravel,
  lastDrillBonus = null,
  initialTab = 'OVERVIEW',
}) => {
  const {
    conceptStats,
    unlockedScrolls,
    completedQuests,
    freeRoamUnlocked,
    visitedBiomes,
    unlockedAchievements,
    challengeStreak,
    fastAnswerStreak,
    session,
    clearMistakeHistory,
  } = useGameState();

  const [activeTab, setActiveTab] = useState<JournalTab>(initialTab);
  const [mistakeFilter, setMistakeFilter] = useState<ConceptCategoryId | 'ALL'>('ALL');
  const [achievementFilter, setAchievementFilter] = useState<AchievementCategory | 'ALL'>('ALL');
  const [confirmClearMistakes, setConfirmClearMistakes] = useState(false);
  const [drillLength, setDrillLength] = useState<5 | 8>(5);
  const [showReportModal, setShowReportModal] = useState(false);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const masteryXp = session.masteryXp ?? 0;
  const masteryRankLevel = 1 + Math.floor(masteryXp / 150);
  const masteryProgressPct = Math.round(((masteryXp % 150) / 150) * 100);
  const unlockedAchievementsCount = useMemo(
    () => ACHIEVEMENTS_CATALOG.filter((a) => Boolean(unlockedAchievements[a.id])).length,
    [unlockedAchievements]
  );

  useEffect(() => {
    if (showReportModal) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key.toLowerCase() === 'j') {
        e.preventDefault();
        e.stopPropagation();
        Som.click();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose, showReportModal]);

  const conceptRows = useMemo(() => {
    return CONCEPT_CATEGORY_SPECS.map((spec) => {
      const stat = conceptStats[spec.id] ?? {
        attempts: 0,
        correct: 0,
        avgTimeMs: 0,
        lastMistakes: [],
      };
      const accuracyPct =
        stat.attempts > 0 ? Math.round((stat.correct / stat.attempts) * 100) : null;
      return {
        spec,
        stat,
        accuracyPct,
      };
    });
  }, [conceptStats]);

  // Totais calculados diretamente de conceptStats
  const summary = useMemo(() => {
    let totalAttempts = 0;
    let totalCorrect = 0;
    let weightedTimeSum = 0;
    let timedAttempts = 0;
    let totalMistakes = 0;

    for (const row of conceptRows) {
      totalAttempts += row.stat.attempts;
      totalCorrect += row.stat.correct;
      totalMistakes += row.stat.lastMistakes.length;
      if (row.stat.attempts > 0 && row.stat.avgTimeMs > 0) {
        weightedTimeSum += row.stat.avgTimeMs * row.stat.attempts;
        timedAttempts += row.stat.attempts;
      }
    }

    const globalAccuracy =
      totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : null;
    const globalAvgMs = timedAttempts > 0 ? Math.round(weightedTimeSum / timedAttempts) : 0;

    return {
      totalAttempts,
      totalCorrect,
      globalAccuracy,
      globalAvgMs,
      totalMistakes,
    };
  }, [conceptRows]);

  // Foco Recomendado: conceito praticado com menor precisão (ou menos praticado em caso de empate / sem dados)
  const recommendedFocus = useMemo(() => {
    const practiced = conceptRows.filter((r) => r.stat.attempts > 0);
    if (practiced.length === 0) {
      return conceptRows[0];
    }
    const sorted = [...practiced].sort((a, b) => {
      const accA = a.accuracyPct ?? 100;
      const accB = b.accuracyPct ?? 100;
      if (accA !== accB) return accA - accB;
      if (b.stat.lastMistakes.length !== a.stat.lastMistakes.length) {
        return b.stat.lastMistakes.length - a.stat.lastMistakes.length;
      }
      return a.stat.attempts - b.stat.attempts;
    });
    // Se todos os praticados estiverem em 100% e houver algum não praticado, recomenda continuar avançando ou reforçar
    const lowest = sorted[0];
    if ((lowest.accuracyPct ?? 0) === 100) {
      const unpracticed = conceptRows.find((r) => r.stat.attempts === 0);
      if (unpracticed) return unpracticed;
    }
    return lowest;
  }, [conceptRows]);

  // Lista agregada de erros recentes ordenados do mais recente ao mais antigo
  const allMistakes = useMemo(() => {
    const list: {
      conceptSpec: ConceptCategorySpec;
      mistake: ConceptMistakeRecord;
    }[] = [];

    for (const row of conceptRows) {
      for (const m of row.stat.lastMistakes) {
        list.push({ conceptSpec: row.spec, mistake: m });
      }
    }

    list.sort((a, b) => b.mistake.timestamp - a.mistake.timestamp);
    return list;
  }, [conceptRows]);

  const filteredMistakes = useMemo(() => {
    if (mistakeFilter === 'ALL') return allMistakes;
    return allMistakes.filter((item) => item.conceptSpec.id === mistakeFilter);
  }, [allMistakes, mistakeFilter]);

  // Dados estruturados por bioma (7 regiões principais)
  const biomeRows = useMemo(() => {
    return CHAMPION_SCROLLS.map((champ) => {
      const conceptId = resolveConceptForBiome(champ.biome);
      const conceptSpec =
        CONCEPT_CATEGORY_SPECS.find((c) => c.id === conceptId) ?? CONCEPT_CATEGORY_SPECS[0];
      const stat = conceptStats[conceptId] ?? {
        attempts: 0,
        correct: 0,
        avgTimeMs: 0,
        lastMistakes: [],
      };
      const accuracyPct =
        stat.attempts > 0 ? Math.round((stat.correct / stat.attempts) * 100) : null;

      const villagersInBiome = ISLAND_VILLAGERS.filter((v) => {
        if (champ.biome === 'LAGO_LOTUS') {
          return v.biome === 'LAGO_LOTUS';
        }
        if (champ.biome === 'BAMBU') {
          return v.biome === 'BAMBU' || v.biome === 'VILA';
        }
        return v.biome === champ.biome;
      });

      // Para Praia do Arqueiro vs Lago de Lótus: calcular missões do bioma específico
      const completedInBiome = villagersInBiome.filter((v) =>
        completedQuests.includes(v.questId)
      ).length;

      return {
        champ,
        conceptSpec,
        stat,
        accuracyPct,
        scrollConquered: unlockedScrolls.includes(champ.id),
        completedInBiome,
        totalInBiome: villagersInBiome.length,
      };
    });
  }, [conceptStats, completedQuests, unlockedScrolls]);

  return (
    <div
      className="fixed inset-0 z-[76] bg-slate-950/88 backdrop-blur-[2px] flex items-center justify-center p-2 sm:p-4 select-none"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mastery-journal-title"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Moldura externa 16-bits em madeira escura e pergaminho */}
      <div className="relative w-full max-w-4xl max-h-[93dvh] flex flex-col bg-[#1b120c] border-4 border-[#d97706] shadow-[0_0_0_3px_#0f172a,0_24px_64px_rgba(0,0,0,0.95)] overflow-hidden">
        {/* Cabeçalho em Madeira Lacada */}
        <header className="bg-gradient-to-r from-[#29190e] via-[#3a2212] to-[#29190e] border-b-4 border-[#92400e] px-3.5 sm:px-5 py-3 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 bg-[#17110d] border-2 border-[#facc15] flex items-center justify-center shrink-0">
              <PixelJournalBookIcon />
            </div>
            <div className="min-w-0">
              <div className="font-pixel text-[8px] sm:text-[9px] text-[#fde047] uppercase tracking-widest">
                Telemetria Pedagógica · Ilha das Frações
              </div>
              <h2
                id="mastery-journal-title"
                className="font-display text-base sm:text-xl text-white tracking-wide truncate"
              >
                Diário de Maestria das Frações
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                Som.click();
                setShowReportModal(true);
              }}
              className="min-h-[44px] px-3 py-1.5 bg-[#0f2922] hover:bg-[#134e4a] text-emerald-100 border-2 border-[#34d399] font-pixel text-[8px] sm:text-[9px] uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0"
              title="Gerar Relatório Pedagógico para Impressão/PDF e CSV"
            >
              <SacredScrollIcon size={13} className="text-emerald-300" />
              <span>Relatório Pedagógico</span>
            </button>
            <span className="hidden md:inline-flex items-center gap-1 px-2 py-1 bg-[#120b07] border border-[#b45309] font-pixel text-[8px] text-amber-200 whitespace-nowrap shrink-0">
              <span>ATALHO</span>
              <span className="text-yellow-300">[J]</span>
            </span>
            <button
              type="button"
              onClick={() => {
                Som.click();
                onClose();
              }}
              className="min-w-[44px] min-h-[44px] bg-[#120b07] hover:bg-[#7f1d1d] text-amber-100 border-2 border-[#facc15]/80 flex items-center justify-center cursor-pointer transition-colors shrink-0"
              aria-label="Fechar Diário de Maestria"
              title="Fechar [ESC ou J]"
            >
              <CloseCrossIcon size={15} />
            </button>
          </div>
        </header>

        {/* Faixa de Indicadores Globais */}
        <div className="bg-[#120b07] border-b-2 border-[#78350f] px-3.5 sm:px-5 py-2 grid grid-cols-2 sm:grid-cols-5 gap-2 shrink-0">
          <div className="bg-[#1f150e] border border-[#78350f] px-2.5 py-1.5 flex items-center justify-between">
            <span className="font-pixel text-[7.5px] text-amber-300 uppercase">Precisão</span>
            <span className="font-mono font-black text-sm text-emerald-300 tabular-nums">
              {summary.globalAccuracy !== null ? `${summary.globalAccuracy}%` : '—'}
            </span>
          </div>
          <div className="bg-[#1f150e] border border-[#78350f] px-2.5 py-1.5 flex items-center justify-between">
            <span className="font-pixel text-[7.5px] text-amber-300 uppercase">Respostas</span>
            <span className="font-mono font-black text-sm text-amber-100 tabular-nums">
              {summary.totalCorrect}/{summary.totalAttempts}
            </span>
          </div>
          <div className="bg-[#1f150e] border border-[#78350f] px-2.5 py-1.5 flex items-center justify-between">
            <span className="font-pixel text-[7.5px] text-amber-300 uppercase">Tempo Médio</span>
            <span className="font-mono font-black text-sm text-sky-300 tabular-nums">
              {formatAvgSeconds(summary.globalAvgMs)}
            </span>
          </div>
          <div className="bg-[#1f150e] border border-[#78350f] px-2.5 py-1.5 flex items-center justify-between">
            <span className="font-pixel text-[7.5px] text-amber-300 uppercase">Conquistas</span>
            <span className="font-mono font-black text-sm text-yellow-300 tabular-nums">
              {unlockedScrolls.length}/7 · {completedQuests.length}/{ISLAND_VILLAGERS.length}
            </span>
          </div>
          <div className="col-span-2 sm:col-span-1 bg-[#1f150e] border border-[#f59e0b]/70 px-2.5 py-1.5 flex flex-col justify-center gap-1">
            <div className="flex items-center justify-between">
              <span className="font-pixel text-[7px] text-[#fde047] uppercase">
                Maestria Nv.{masteryRankLevel}
              </span>
              <span className="font-mono font-black text-xs text-amber-200 tabular-nums">
                {masteryXp} XP
              </span>
            </div>
            <div className="h-1.5 bg-[#120b07] border border-[#78350f] overflow-hidden">
              <div
                className="h-full bg-[#facc15] transition-all duration-300"
                style={{ width: `${masteryProgressPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Barra de Abas */}
        <nav
          aria-label="Secções do Diário de Maestria"
          className="bg-[#23170f] border-b-2 border-[#78350f] px-3.5 sm:px-5 pt-2 flex flex-wrap gap-1.5 shrink-0"
        >
          {(
            [
              { id: 'OVERVIEW' as JournalTab, label: 'Visão Geral por Conceito' },
              {
                id: 'MISTAKES' as JournalTab,
                label: `Revisão de Erros (${summary.totalMistakes})`,
              },
              { id: 'BIOMES' as JournalTab, label: 'Desempenho por Bioma' },
              {
                id: 'ACHIEVEMENTS' as JournalTab,
                label: `Conquistas (${unlockedAchievementsCount}/${ACHIEVEMENTS_CATALOG.length})`,
              },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  Som.click();
                  setActiveTab(tab.id);
                }}
                className={`min-h-[44px] px-3 sm:px-4 py-2 font-pixel text-[8px] sm:text-[9px] border-2 border-b-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#f4e1c1] text-[#1c1917] border-[#facc15] translate-y-[2px]'
                    : 'bg-[#17110d] hover:bg-[#2c1d13] text-amber-200 border-[#78350f]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>

        {/* Área Principal em Pergaminho */}
        <div
          className="flex-1 overflow-y-auto p-3.5 sm:p-5 text-[#1c1917] space-y-4"
          style={{
            backgroundImage: 'linear-gradient(180deg, #f4e1c1 0%, #edd5ac 65%, #e3c18c 100%)',
          }}
        >
          {/* ================= ABA 1: VISÃO GERAL POR CONCEITO ================= */}
          {activeTab === 'OVERVIEW' && (
            <div className="space-y-4">
              {/* Banner de Bônus de Maestria ao regressar de uma série concluída */}
              {lastDrillBonus && (() => {
                const bonusSpec = CONCEPT_CATEGORY_SPECS.find(
                  (c) => c.id === lastDrillBonus.conceptId
                );
                const improved =
                  lastDrillBonus.previousAccuracyPct !== null &&
                  lastDrillBonus.sessionAccuracyPct > lastDrillBonus.previousAccuracyPct;
                return (
                  <section
                    aria-label="Resumo do Último Treino Focado"
                    className="bg-gradient-to-r from-[#064e3b] via-[#065f46] to-[#047857] text-emerald-50 border-3 border-[#fde047] px-3.5 py-2.5 shadow-[4px_4px_0_#022c22] flex flex-wrap items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 bg-[#022c22] border-2 border-[#facc15] flex items-center justify-center shrink-0">
                        <GoldenSparkleIcon size={16} className="text-[#fde047]" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-pixel text-[8px] text-[#fde047] uppercase tracking-wider">
                          Série Concluída · {bonusSpec?.shortTitle ?? 'Treino Focado'}
                        </div>
                        <div className="font-dialogue text-xs sm:text-sm text-emerald-50 leading-snug">
                          Precisão na série:{' '}
                          <strong className="text-yellow-300 tabular-nums">
                            {lastDrillBonus.sessionAccuracyPct}%
                          </strong>
                          {lastDrillBonus.previousAccuracyPct !== null && (
                            <>
                              {' '}
                              (antes:{' '}
                              <span className="tabular-nums">
                                {lastDrillBonus.previousAccuracyPct}%
                              </span>
                              {improved ? ' ↑ subiu!' : ''})
                            </>
                          )}{' '}
                          · Melhor sequência:{' '}
                          <strong className="text-yellow-200 tabular-nums">
                            {lastDrillBonus.bestStreak}x
                          </strong>
                        </div>
                      </div>
                    </div>
                    <div className="px-3 py-1.5 bg-[#022c22] border-2 border-[#facc15] font-pixel text-[9px] text-[#fde047] tabular-nums shrink-0">
                      +{lastDrillBonus.xpEarned} XP MAESTRIA
                    </div>
                  </section>
                );
              })()}

              {/* Destaque: Treinar Ponto Fraco + Seletor 5 / 8 Questões */}
              <section
                aria-label="Treinar Ponto Fraco"
                className="bg-[#1e293b] text-[#fef3c7] border-4 border-[#facc15] p-3.5 sm:p-4 shadow-[4px_4px_0_#451a03]"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-[#78350f] border border-[#facc15] font-pixel text-[8px] text-[#fde047] uppercase">
                      <GoldenSparkleIcon size={11} className="text-[#fde047]" />
                      <span>Treinar Ponto Fraco</span>
                    </div>
                    <h3 className="font-display text-base sm:text-lg text-white leading-snug">
                      {recommendedFocus.spec.title}
                    </h3>
                    <p className="font-dialogue text-xs sm:text-sm text-amber-100/90 leading-snug">
                      Bioma: <strong className="text-yellow-300">{recommendedFocus.spec.biomeLabel}</strong> ·{' '}
                      {recommendedFocus.stat.attempts > 0 ? (
                        <>
                          Precisão atual:{' '}
                          <strong className="text-rose-300 tabular-nums">
                            {recommendedFocus.accuracyPct}%
                          </strong>{' '}
                          ({recommendedFocus.stat.correct}/{recommendedFocus.stat.attempts} acertos)
                        </>
                      ) : (
                        <span>Ainda sem tentativas registadas — ótimo ponto de partida!</span>
                      )}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {/* Seletor 5 ou 8 Questões */}
                    <div
                      role="group"
                      aria-label="Tamanho da série de treino"
                      className="inline-flex bg-[#0f172a] border-2 border-[#78350f] p-0.5"
                    >
                      {([5, 8] as const).map((len) => {
                        const selected = drillLength === len;
                        return (
                          <button
                            key={len}
                            type="button"
                            onClick={() => {
                              Som.click();
                              setDrillLength(len);
                            }}
                            className={`min-h-[44px] px-3 py-2 font-pixel text-[8px] cursor-pointer transition-colors ${
                              selected
                                ? 'bg-[#d97706] text-white border border-[#fde047]'
                                : 'text-amber-200/80 hover:text-white'
                            }`}
                          >
                            {len} QUESTÕES
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        Som.click();
                        onStartFocusedTraining(recommendedFocus.spec.id, drillLength);
                      }}
                      className="min-h-[44px] px-4 py-2.5 bg-[#facc15] hover:bg-[#fde047] text-[#1c1917] border-2 border-white font-pixel text-[8.5px] sm:text-[9.5px] flex items-center justify-center gap-2 cursor-pointer shrink-0 shadow-[0_3px_0_#92400e] active:translate-y-0.5"
                    >
                      <PlayArrowIcon size={12} className="fill-[#1c1917]" />
                      <span>TREINAR PONTO FRACO</span>
                    </button>
                  </div>
                </div>
              </section>

              {/* Lista das 7 Categorias de Frações */}
              <div className="grid grid-cols-1 gap-2.5">
                {conceptRows.map(({ spec, stat, accuracyPct }) => {
                  const style = getAccuracyColor(accuracyPct);
                  const isFocus = spec.id === recommendedFocus.spec.id;
                  return (
                    <div
                      key={spec.id}
                      className={`bg-[#fdfbf7] border-2 p-3 shadow-[3px_3px_0_#78350f] transition-colors ${
                        isFocus ? 'border-[#b45309]' : 'border-[#44403c]'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className="w-2.5 h-2.5 border border-[#1c1917] shrink-0"
                              style={{ backgroundColor: spec.accentColor }}
                            />
                            <h4 className="font-display text-sm sm:text-base text-[#1c1917] leading-tight">
                              {spec.title}
                            </h4>
                            <span className="px-1.5 py-0.5 bg-[#e6cca3] border border-[#78350f]/60 font-pixel text-[7px] text-[#451a03] uppercase">
                              {spec.biomeLabel}
                            </span>
                            {isFocus && (
                              <span className="px-1.5 py-0.5 bg-[#fef08a] border border-[#b45309] font-pixel text-[7px] text-[#78350f] uppercase">
                                PRIORIDADE
                              </span>
                            )}
                          </div>
                          <p className="font-dialogue text-xs text-stone-700 mt-1 leading-snug">
                            {spec.description}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <div
                            className={`px-2 py-1 border font-pixel text-[8px] tabular-nums ${style.badgeBg} ${style.badgeText}`}
                          >
                            {accuracyPct !== null ? `${accuracyPct}% · ${style.label}` : style.label}
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              Som.click();
                              onStartFocusedTraining(spec.id, drillLength);
                            }}
                            className="min-h-[44px] px-3.5 py-2 bg-[#1e293b] hover:bg-[#334155] text-[#fef3c7] border-2 border-[#0f172a] font-pixel text-[8px] flex items-center gap-1.5 cursor-pointer"
                          >
                            <PlayArrowIcon size={9} className="fill-[#fde047]" />
                            <span>TREINAR ({drillLength})</span>
                          </button>
                        </div>
                      </div>

                      {/* Barra de Precisão Percentual */}
                      <div className="mt-2.5 flex items-center gap-3">
                        <div className="flex-1 h-3.5 bg-[#d6c29f] border-2 border-[#44403c] overflow-hidden">
                          <div
                            className={`h-full transition-all duration-300 ${style.bar}`}
                            style={{ width: `${accuracyPct ?? 0}%` }}
                          />
                        </div>
                        <div className="flex items-center gap-3 font-mono text-[11px] font-bold text-[#451a03] tabular-nums shrink-0">
                          <span>
                            {stat.correct}/{stat.attempts} acertos
                          </span>
                          <span>⏱ {formatAvgSeconds(stat.avgTimeMs)}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ================= ABA 2: REVISÃO DE ERROS RECENTES ================= */}
          {activeTab === 'MISTAKES' && (
            <div className="space-y-3.5">
              {/* Barra de Ação & Filtro */}
              <div className="bg-[#fdfbf7] border-2 border-[#78350f] p-3 flex flex-wrap items-center justify-between gap-2 shadow-[3px_3px_0_#78350f]">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      Som.click();
                      setMistakeFilter('ALL');
                    }}
                    className={`min-h-[44px] px-3 py-2 border font-pixel text-[7.5px] cursor-pointer ${
                      mistakeFilter === 'ALL'
                        ? 'bg-[#1e293b] text-[#fde047] border-[#0f172a]'
                        : 'bg-[#e6cca3] text-[#451a03] border-[#78350f]/60 hover:bg-[#dec090]'
                    }`}
                  >
                    TODOS ({allMistakes.length})
                  </button>
                  {conceptRows
                    .filter((r) => r.stat.lastMistakes.length > 0)
                    .map((r) => (
                      <button
                        key={r.spec.id}
                        type="button"
                        onClick={() => {
                          Som.click();
                          setMistakeFilter(r.spec.id);
                        }}
                        className={`min-h-[44px] px-3 py-2 border font-pixel text-[7.5px] cursor-pointer ${
                          mistakeFilter === r.spec.id
                            ? 'bg-[#1e293b] text-[#fde047] border-[#0f172a]'
                            : 'bg-[#e6cca3] text-[#451a03] border-[#78350f]/60 hover:bg-[#dec090]'
                        }`}
                      >
                        {r.spec.shortTitle} ({r.stat.lastMistakes.length})
                      </button>
                    ))}
                </div>

                {allMistakes.length > 0 && (
                  <div className="flex items-center gap-1.5">
                    {confirmClearMistakes ? (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            Som.click();
                            clearMistakeHistory();
                            setConfirmClearMistakes(false);
                            setMistakeFilter('ALL');
                          }}
                          className="min-h-[44px] px-3 py-2 bg-[#b91c1c] hover:bg-[#991b1b] text-white border-2 border-[#450a0a] font-pixel text-[7.5px] cursor-pointer"
                        >
                          CONFIRMAR LIMPEZA
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            Som.click();
                            setConfirmClearMistakes(false);
                          }}
                          className="min-h-[44px] px-3 py-2 bg-stone-200 hover:bg-stone-300 text-stone-900 border-2 border-stone-600 font-pixel text-[7.5px] cursor-pointer"
                        >
                          CANCELAR
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          Som.click();
                          setConfirmClearMistakes(true);
                        }}
                        className="min-h-[44px] px-3 py-2 bg-[#fef2f2] hover:bg-[#fee2e2] text-[#991b1b] border-2 border-[#b91c1c] font-pixel text-[7.5px] cursor-pointer"
                      >
                        Limpar Histórico de Erros
                      </button>
                    )}
                  </div>
                )}
              </div>

              {filteredMistakes.length === 0 ? (
                <div className="bg-[#fdfbf7] border-2 border-[#78350f] p-6 text-center shadow-[3px_3px_0_#78350f] space-y-2">
                  <div className="inline-flex items-center justify-center w-12 h-12 bg-emerald-100 border-2 border-emerald-700 mx-auto">
                    <CheckSealIcon size={24} color="#047857" />
                  </div>
                  <h4 className="font-display text-base text-[#1c1917]">
                    Nenhum erro recente registado!
                  </h4>
                  <p className="font-dialogue text-sm text-stone-700 max-w-md mx-auto">
                    Sempre que errar uma resposta nos desafios da ilha ou nos treinos focados, a questão, o gabarito e a explicação passo a passo aparecerão aqui para revisão.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredMistakes.map(({ conceptSpec, mistake }) => (
                    <article
                      key={mistake.id}
                      className="bg-[#fdfbf7] border-2 border-[#44403c] p-3.5 shadow-[3px_3px_0_#78350f] space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d6c29f] pb-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className="px-2 py-0.5 text-white font-pixel text-[7px] uppercase border border-[#1c1917]"
                            style={{ backgroundColor: conceptSpec.accentColor }}
                          >
                            {conceptSpec.shortTitle}
                          </span>
                          <span className="font-pixel text-[8px] text-[#78350f] uppercase">
                            {mistake.biomeLabel}
                          </span>
                          <span className="text-stone-400">•</span>
                          <span className="font-dialogue font-bold text-xs sm:text-sm text-[#1c1917]">
                            {mistake.challengeTitle}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[10px] text-stone-500 tabular-nums">
                            {formatMistakeTimestamp(mistake.timestamp)}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              Som.click();
                              onStartFocusedTraining(conceptSpec.id, drillLength);
                            }}
                            className="min-h-[44px] px-3 py-1.5 bg-[#1e293b] hover:bg-[#334155] text-[#fde047] border border-[#0f172a] font-pixel text-[7.5px] cursor-pointer"
                          >
                            PRATICAR ({drillLength})
                          </button>
                        </div>
                      </div>

                      {/* Enunciado Original */}
                      <div className="bg-[#f8f1e3] border border-[#d6c29f] px-3 py-2 font-dialogue text-sm text-[#1c1917] leading-snug">
                        <FractionMathText
                          text={mistake.question}
                          size="sm"
                          fractionClassName="text-[#991b1b] font-black"
                          highlightFractions={false}
                        />
                      </div>

                      {/* Resposta Marcada vs Gabarito */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div className="bg-[#fee2e2] border-2 border-[#b91c1c] px-3 py-2">
                          <div className="font-pixel text-[7px] text-[#991b1b] uppercase mb-1">
                            Resposta Marcada
                          </div>
                          <div className="font-dialogue font-bold text-sm text-[#7f1d1d]">
                            <FractionMathText
                              text={mistake.chosenAnswer}
                              size="sm"
                              fractionClassName="text-[#7f1d1d] font-black"
                              highlightFractions={false}
                            />
                          </div>
                        </div>

                        <div className="bg-[#dcfce7] border-2 border-[#15803d] px-3 py-2">
                          <div className="font-pixel text-[7px] text-[#166534] uppercase mb-1">
                            Gabarito Correto
                          </div>
                          <div className="font-dialogue font-bold text-sm text-[#14532d]">
                            <FractionMathText
                              text={mistake.correctAnswer}
                              size="sm"
                              fractionClassName="text-[#14532d] font-black"
                              highlightFractions={false}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Explicação Passo a Passo */}
                      <div className="bg-[#fef3c7] border-2 border-[#d97706] px-3 py-2 text-xs sm:text-sm text-[#451a03] font-dialogue leading-snug">
                        <span className="font-pixel text-[7.5px] text-[#92400e] uppercase mr-2">
                          Passo a Passo:
                        </span>
                        <FractionMathText
                          text={mistake.explanation}
                          size="sm"
                          fractionClassName="text-[#92400e] font-black"
                          highlightFractions={false}
                        />
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ================= ABA 3: DESEMPENHO POR BIOMA ================= */}
          {activeTab === 'BIOMES' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {biomeRows.map((row) => {
                const style = getAccuracyColor(row.accuracyPct);
                return (
                  <div
                    key={row.champ.id}
                    className="bg-[#fdfbf7] border-2 border-[#44403c] p-3.5 shadow-[3px_3px_0_#78350f] flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className="w-10 h-10 border-2 flex items-center justify-center shrink-0"
                            style={{
                              borderColor: row.champ.accentColor,
                              backgroundColor: `${row.champ.accentColor}22`,
                            }}
                          >
                            <SportScrollIcon
                              biome={row.champ.biome}
                              size={20}
                              accentColor={row.champ.accentColor}
                            />
                          </div>
                          <div className="min-w-0">
                            <h4 className="font-display text-sm sm:text-base text-[#1c1917] truncate">
                              {row.champ.biomeLabel}
                            </h4>
                            <div className="font-dialogue text-xs text-stone-600 truncate">
                              Campeão: <strong>{row.champ.championName}</strong> ({row.champ.sport})
                            </div>
                          </div>
                        </div>

                        <span
                          className={`px-2 py-0.5 border font-pixel text-[7px] uppercase shrink-0 ${
                            row.scrollConquered
                              ? 'bg-emerald-950 border-emerald-500 text-emerald-300'
                              : 'bg-stone-800 border-stone-600 text-stone-300'
                          }`}
                        >
                          {row.scrollConquered ? 'PERGAMINHO ✓' : 'PENDENTE'}
                        </span>
                      </div>

                      <div className="bg-[#f4e6ce] border border-[#d6c29f] px-2.5 py-2 space-y-1.5">
                        <div className="flex items-center justify-between text-xs font-dialogue">
                          <span className="font-semibold text-[#451a03]">
                            {row.conceptSpec.shortTitle}
                          </span>
                          <span className="font-mono font-bold text-[#1c1917] tabular-nums">
                            {row.accuracyPct !== null ? `${row.accuracyPct}%` : '—'}
                          </span>
                        </div>
                        <div className="h-2.5 bg-[#d6c29f] border border-[#44403c] overflow-hidden">
                          <div
                            className={`h-full ${style.bar}`}
                            style={{ width: `${row.accuracyPct ?? 0}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between font-mono text-[11px] text-stone-700 tabular-nums">
                          <span>
                            Troféus: {row.completedInBiome}/{row.totalInBiome}
                          </span>
                          <span>
                            Acertos: {row.stat.correct}/{row.stat.attempts} · ⏱{' '}
                            {formatAvgSeconds(row.stat.avgTimeMs)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          Som.click();
                          onStartFocusedTraining(row.conceptSpec.id, drillLength);
                        }}
                        className="flex-1 min-h-[44px] px-3 py-2 bg-[#1e293b] hover:bg-[#334155] text-[#fef3c7] border-2 border-[#0f172a] font-pixel text-[8px] flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <AdventureGuideIcon size={12} className="text-[#fde047]" />
                        <span>TREINAR TÓPICO ({drillLength})</span>
                      </button>

                      {freeRoamUnlocked && onFastTravel && (
                        <button
                          type="button"
                          onClick={() => {
                            Som.click();
                            onFastTravel(row.champ.biome);
                            onClose();
                          }}
                          className="min-h-[44px] px-3.5 py-2 bg-[#065f46] hover:bg-[#047857] text-white border-2 border-[#022c22] font-pixel text-[8px] flex items-center justify-center gap-1 cursor-pointer"
                          title={`Viajar para ${row.champ.biomeLabel}`}
                        >
                          <CompassRoseIcon size={12} className="text-yellow-300" />
                          <span>VIAJAR</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* ================= ABA 4: VITRINE DE CONQUISTAS E MEDALHAS ================= */}
          {activeTab === 'ACHIEVEMENTS' && (
            <div className="space-y-4">
              {/* Cabeçalho da Vitrine */}
              <section
                aria-label="Resumo de Medalhas e Conquistas"
                className="bg-[#1e293b] text-[#fef3c7] border-4 border-[#facc15] p-3.5 sm:p-4 shadow-[4px_4px_0_#451a03] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="font-pixel text-[8px] text-[#fde047] uppercase tracking-wider">
                    Vitrine de Medalhas · Velocidade, Precisão e Exploração
                  </div>
                  <h3 className="font-display text-base sm:text-lg text-white">
                    {unlockedAchievementsCount} de {ACHIEVEMENTS_CATALOG.length} Conquistas Desbloqueadas
                  </h3>
                  <div className="h-2.5 w-full sm:w-72 bg-[#0f172a] border border-[#78350f] overflow-hidden">
                    <div
                      className="h-full bg-[#facc15] transition-all duration-300"
                      style={{
                        width: `${Math.round(
                          (unlockedAchievementsCount / ACHIEVEMENTS_CATALOG.length) * 100
                        )}%`,
                      }}
                    />
                  </div>
                </div>

                {/* Filtros por Categoria */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'ALL', label: 'Todas' },
                      { id: 'EXPLORATION', label: 'Exploração' },
                      { id: 'ACCURACY', label: 'Precisão' },
                      { id: 'SPEED', label: 'Velocidade' },
                    ] as const
                  ).map((cat) => {
                    const active = achievementFilter === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          Som.click();
                          setAchievementFilter(cat.id);
                        }}
                        className={`min-h-[44px] px-3 py-2 border font-pixel text-[7.5px] cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#d97706] text-white border-[#fde047]'
                            : 'bg-[#0f172a] text-amber-200/85 border-[#78350f] hover:text-white'
                        }`}
                      >
                        {cat.label}
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Grelha de Conquistas */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {ACHIEVEMENTS_CATALOG.filter(
                  (def) => achievementFilter === 'ALL' || def.category === achievementFilter
                ).map((def) => {
                  const unlockedRecord = unlockedAchievements[def.id];
                  const isUnlocked = Boolean(unlockedRecord);
                  const tierLabel =
                    def.tier === 'gold'
                      ? 'OURO'
                      : def.tier === 'silver'
                      ? 'PRATA'
                      : 'BRONZE';
                  const categoryLabel =
                    def.category === 'EXPLORATION'
                      ? 'Exploração'
                      : def.category === 'ACCURACY'
                      ? 'Precisão'
                      : 'Velocidade';
                  const progressText = getAchievementProgressText(
                    def,
                    {
                      scrolls: unlockedScrolls,
                      trophies: completedQuests,
                      visitedBiomes,
                      conceptStats,
                      unlockedAchievements,
                    },
                    challengeStreak,
                    fastAnswerStreak
                  );

                  let unlockedDateLabel = '';
                  if (unlockedRecord?.unlockedAt) {
                    try {
                      unlockedDateLabel = new Date(unlockedRecord.unlockedAt).toLocaleDateString(
                        'pt-PT',
                        { day: '2-digit', month: '2-digit', year: '2-digit' }
                      );
                    } catch {
                      unlockedDateLabel = '';
                    }
                  }

                  return (
                    <article
                      key={def.id}
                      className={`border-2 p-3.5 shadow-[3px_3px_0_#78350f] flex items-start gap-3 transition-colors ${
                        isUnlocked
                          ? 'bg-[#fdfbf7] border-[#b45309]'
                          : 'bg-[#ead9bc] border-[#78716c] opacity-90'
                      }`}
                    >
                      <div
                        className={`w-12 h-12 border-2 flex items-center justify-center shrink-0 ${
                          isUnlocked
                            ? 'bg-[#1e150e] border-[#facc15]'
                            : 'bg-[#d6c29f] border-[#78716c]'
                        }`}
                      >
                        <AchievementPixelIcon
                          iconType={def.iconType}
                          size={30}
                          locked={!isUnlocked}
                        />
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-1">
                          <span className="font-pixel text-[7px] text-[#78350f] uppercase">
                            {categoryLabel} · {tierLabel}
                          </span>
                          <span
                            className={`font-pixel text-[7px] px-1.5 py-0.5 border uppercase ${
                              isUnlocked
                                ? 'bg-emerald-950 text-emerald-300 border-emerald-600'
                                : 'bg-stone-800 text-stone-300 border-stone-600'
                            }`}
                          >
                            {isUnlocked ? 'DESBLOQUEADA' : 'BLOQUEADA'}
                          </span>
                        </div>

                        <h4 className="font-display text-sm sm:text-base text-[#1c1917] leading-tight">
                          {def.title}
                        </h4>

                        <p className="font-dialogue text-xs text-stone-700 leading-snug">
                          {isUnlocked ? def.description : def.unlockHint}
                        </p>

                        <div className="pt-1 border-t border-[#d6c29f] flex items-center justify-between text-[10px] font-mono font-bold text-[#451a03] tabular-nums">
                          <span>{progressText}</span>
                          {isUnlocked && unlockedDateLabel && (
                            <span className="text-emerald-800">Obtida em {unlockedDateLabel}</span>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Rodapé informativo */}
        <footer className="bg-[#120b07] border-t-2 border-[#78350f] px-4 py-2 flex flex-wrap items-center justify-between gap-2 font-pixel text-[7.5px] sm:text-[8px] text-amber-200/80 shrink-0">
          <span className="inline-flex items-center gap-1.5">
            <SacredScrollIcon size={12} className="text-amber-400" />
            <span>DIAGNÓSTICO GUARDADO AUTOMATICAMENTE NO NAVEGADOR</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <TrophyChaliceIcon size={12} className="text-yellow-400" />
            <span>[ESC / J] FECHAR</span>
          </span>
        </footer>
      </div>

      <PedagogicalReportModal
        isOpen={showReportModal}
        onClose={() => setShowReportModal(false)}
      />
    </div>
  );
};
