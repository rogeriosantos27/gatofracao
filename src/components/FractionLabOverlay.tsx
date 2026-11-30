/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  LabFractionValue,
  LabGoalSpec,
  LabRangeMode,
  LabVisualMode,
  clampLabFraction,
  classifyFraction,
  compareFractions,
  drawRandomLabGoal,
  findNextEquivalentFraction,
  formatFractionDecimalPt,
  formatFractionPercent,
  simplifyFraction,
} from '../fractionLabEngine';
import { Som } from '../sound';
import { useGameState } from '../useGameState';
import { FractionLabIcon, GoldenSparkleIcon } from './GameIcons';
import { VisualFraction } from './VisualFraction';

interface FractionLabOverlayProps {
  onClose: () => void;
}

const QUICK_DENOMINATORS = [2, 3, 4, 5, 6, 8, 10, 12] as const;

interface FractionWorkbenchCardProps {
  side: 'A' | 'B';
  title: string;
  accentTheme: 'bamboo_sprout' | 'wood_plank';
  fraction: LabFractionValue;
  visualMode: LabVisualMode;
  rangeMode: LabRangeMode;
  highContrast: boolean;
  largeText: boolean;
  equivalentHint: string | null;
  onChange: (next: LabFractionValue) => void;
  onFindEquivalent: () => void;
}

const FractionWorkbenchCard: React.FC<FractionWorkbenchCardProps> = ({
  side,
  title,
  accentTheme,
  fraction,
  visualMode,
  rangeMode,
  highContrast,
  largeText,
  equivalentHint,
  onChange,
  onFindEquivalent,
}) => {
  const maxDenominator = 12;
  const maxNumerator =
    rangeMode === 'IMPROPER' ? Math.min(24, fraction.denominator * 2) : fraction.denominator;

  const simplified = useMemo(
    () => simplifyFraction(fraction.numerator, fraction.denominator),
    [fraction.numerator, fraction.denominator]
  );
  const classification = useMemo(
    () => classifyFraction(fraction.numerator, fraction.denominator),
    [fraction.numerator, fraction.denominator]
  );
  const decimalInfo = useMemo(
    () => formatFractionDecimalPt(fraction.numerator, fraction.denominator),
    [fraction.numerator, fraction.denominator]
  );
  const percentInfo = useMemo(
    () => formatFractionPercent(fraction.numerator, fraction.denominator),
    [fraction.numerator, fraction.denominator]
  );

  const isSideA = side === 'A';
  const headerBg = highContrast
    ? 'bg-black text-white border-b-2 border-white'
    : isSideA
    ? 'bg-[#14532d] text-[#ecfdf5] border-b-2 border-[#052e16]'
    : 'bg-[#78350f] text-[#fef3c7] border-b-2 border-[#451a03]';
  const cardBg = highContrast
    ? 'bg-neutral-950 border-white text-white'
    : 'bg-[#fdfbf7] border-[#451a03] text-[#1c140d]';
  const stageBg = highContrast
    ? 'bg-neutral-900 border-neutral-600'
    : 'bg-[#f5ebd6] border-[#d6c29d]';

  const adjustNumerator = (delta: number) => {
    Som.click();
    const nextNum = Math.max(0, Math.min(maxNumerator, fraction.numerator + delta));
    onChange({ numerator: nextNum, denominator: fraction.denominator });
  };

  const adjustDenominator = (delta: number) => {
    Som.click();
    const nextDenom = Math.max(1, Math.min(maxDenominator, fraction.denominator + delta));
    onChange(clampLabFraction({ numerator: fraction.numerator, denominator: nextDenom }, rangeMode));
  };

  const setDenominatorPreset = (d: number) => {
    Som.click();
    onChange(clampLabFraction({ numerator: fraction.numerator, denominator: d }, rangeMode));
  };

  return (
    <section
      aria-label={title}
      className={`border-3 ${cardBg} shadow-[4px_4px_0_#1c140d] flex flex-col justify-between min-w-0`}
    >
      {/* Cabeçalho do cartão */}
      <div className={`px-3 py-2 flex items-center justify-between gap-2 ${headerBg}`}>
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`w-3 h-3 border border-current shrink-0 ${
              isSideA ? 'bg-[#4ade80]' : 'bg-[#fbbf24]'
            }`}
            aria-hidden="true"
          />
          <h3 className="font-pixel text-[10px] sm:text-[11px] uppercase tracking-wider truncate">
            {title}
          </h3>
        </div>
        <span className="font-pixel text-[11px] sm:text-xs tabular-nums shrink-0">
          {fraction.numerator}/{fraction.denominator}
        </span>
      </div>

      <div className="p-3 sm:p-3.5 flex flex-col gap-3 flex-1 justify-between">
        {/* Área de visualização sincronizada com VisualFraction */}
        <div
          className={`border-2 ${stageBg} p-2.5 sm:p-3 min-h-[156px] flex flex-col items-center justify-center`}
        >
          <VisualFraction
            type={visualMode}
            numerator={fraction.numerator}
            denominator={fraction.denominator}
            theme={accentTheme}
            compact
            allowImproperUnits={rangeMode === 'IMPROPER'}
            interactive={
              visualMode === 'number_line' ||
              (visualMode === 'bar' && rangeMode === 'PROPER')
            }
            selectedCount={fraction.numerator}
            onChangeSelected={(nextCount) => {
              onChange(
                clampLabFraction(
                  { numerator: nextCount, denominator: fraction.denominator },
                  rangeMode
                )
              );
            }}
            numberLineSpec={
              visualMode === 'number_line'
                ? {
                    maxWhole: rangeMode === 'IMPROPER' ? 2 : 1,
                    denominator: fraction.denominator,
                    targetNumerator: fraction.numerator,
                  }
                : undefined
            }
            labelOverride={`${title} · ${fraction.numerator}/${fraction.denominator}`}
          />
        </div>

        {/* Leituras simultâneas: Fração, Simplificada, Decimal, Percentagem e Classificação */}
        <div
          className={`grid grid-cols-2 sm:grid-cols-4 gap-1.5 border-2 p-2 ${
            highContrast
              ? 'bg-black border-neutral-500 text-white'
              : 'bg-[#f8f1e1] border-[#bfa67a] text-[#1c140d]'
          }`}
        >
          <div className="flex flex-col">
            <span className="font-pixel text-[7.5px] opacity-75 uppercase">Fração</span>
            <span className="font-pixel text-xs sm:text-sm tabular-nums mt-0.5">
              {fraction.numerator}/{fraction.denominator}
            </span>
          </div>
          <div className="flex flex-col">
            <span className="font-pixel text-[7.5px] opacity-75 uppercase">Simplificada</span>
            <span className="font-pixel text-xs sm:text-sm tabular-nums mt-0.5">
              {simplified.isReducible
                ? `${simplified.numerator}/${simplified.denominator}`
                : 'Irredutível'}
            </span>
          </div>
          <div className="flex flex-col">
            <span className="font-pixel text-[7.5px] opacity-75 uppercase">Decimal</span>
            <span className="font-pixel text-xs sm:text-sm tabular-nums mt-0.5">
              {decimalInfo.text}
            </span>
          </div>
          <div className="flex flex-col">
            <span className="font-pixel text-[7.5px] opacity-75 uppercase">Percentagem</span>
            <span className="font-pixel text-xs sm:text-sm tabular-nums mt-0.5">
              {percentInfo.text}
            </span>
          </div>
        </div>

        {/* Linha de classificação e equivalência */}
        <div
          className={`flex flex-wrap items-center justify-between gap-2 px-1 ${
            largeText ? 'text-sm' : 'text-xs'
          } font-dialogue font-semibold`}
        >
          <span>
            Tipo: <strong>{classification.label}</strong>
            {classification.mixedLabel && classification.kind === 'IMPROPER'
              ? ` · Misto: ${classification.mixedLabel}`
              : ''}
          </span>
          {simplified.isReducible && (
            <span className={highContrast ? 'text-yellow-300' : 'text-[#047857]'}>
              ÷ {simplified.divisor} → {simplified.numerator}/{simplified.denominator}
            </span>
          )}
        </div>

        {/* Controlos táteis 44x44px para Numerador e Denominador */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {/* Numerador */}
          <div
            className={`border-2 p-2 flex items-center justify-between gap-2 ${
              highContrast
                ? 'bg-neutral-900 border-white'
                : 'bg-[#f5ebd6] border-[#78350f]/50'
            }`}
          >
            <div className="flex flex-col min-w-0">
              <span className="font-pixel text-[8px] uppercase opacity-80">Numerador</span>
              <span className="font-pixel text-sm tabular-nums">{fraction.numerator}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => adjustNumerator(-1)}
                disabled={fraction.numerator <= 0}
                aria-label={`Diminuir numerador da ${title}`}
                className={`min-w-[44px] min-h-[44px] border-2 font-pixel text-sm flex items-center justify-center transition-transform active:translate-y-0.5 ${
                  fraction.numerator <= 0
                    ? 'opacity-40 cursor-not-allowed bg-stone-300 border-stone-500 text-stone-700'
                    : highContrast
                    ? 'bg-black border-white text-white hover:bg-neutral-800 cursor-pointer'
                    : 'bg-[#fffbeb] border-[#451a03] text-[#1c140d] hover:bg-[#fef3c7] cursor-pointer shadow-[2px_2px_0_#451a03]'
                }`}
              >
                -
              </button>
              <button
                type="button"
                onClick={() => adjustNumerator(1)}
                disabled={fraction.numerator >= maxNumerator}
                aria-label={`Aumentar numerador da ${title}`}
                className={`min-w-[44px] min-h-[44px] border-2 font-pixel text-sm flex items-center justify-center transition-transform active:translate-y-0.5 ${
                  fraction.numerator >= maxNumerator
                    ? 'opacity-40 cursor-not-allowed bg-stone-300 border-stone-500 text-stone-700'
                    : highContrast
                    ? 'bg-black border-white text-white hover:bg-neutral-800 cursor-pointer'
                    : 'bg-[#fffbeb] border-[#451a03] text-[#1c140d] hover:bg-[#fef3c7] cursor-pointer shadow-[2px_2px_0_#451a03]'
                }`}
              >
                +
              </button>
            </div>
          </div>

          {/* Denominador */}
          <div
            className={`border-2 p-2 flex items-center justify-between gap-2 ${
              highContrast
                ? 'bg-neutral-900 border-white'
                : 'bg-[#f5ebd6] border-[#78350f]/50'
            }`}
          >
            <div className="flex flex-col min-w-0">
              <span className="font-pixel text-[8px] uppercase opacity-80">Denominador</span>
              <span className="font-pixel text-sm tabular-nums">{fraction.denominator}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => adjustDenominator(-1)}
                disabled={fraction.denominator <= 1}
                aria-label={`Diminuir denominador da ${title}`}
                className={`min-w-[44px] min-h-[44px] border-2 font-pixel text-sm flex items-center justify-center transition-transform active:translate-y-0.5 ${
                  fraction.denominator <= 1
                    ? 'opacity-40 cursor-not-allowed bg-stone-300 border-stone-500 text-stone-700'
                    : highContrast
                    ? 'bg-black border-white text-white hover:bg-neutral-800 cursor-pointer'
                    : 'bg-[#fffbeb] border-[#451a03] text-[#1c140d] hover:bg-[#fef3c7] cursor-pointer shadow-[2px_2px_0_#451a03]'
                }`}
              >
                -
              </button>
              <button
                type="button"
                onClick={() => adjustDenominator(1)}
                disabled={fraction.denominator >= maxDenominator}
                aria-label={`Aumentar denominador da ${title}`}
                className={`min-w-[44px] min-h-[44px] border-2 font-pixel text-sm flex items-center justify-center transition-transform active:translate-y-0.5 ${
                  fraction.denominator >= maxDenominator
                    ? 'opacity-40 cursor-not-allowed bg-stone-300 border-stone-500 text-stone-700'
                    : highContrast
                    ? 'bg-black border-white text-white hover:bg-neutral-800 cursor-pointer'
                    : 'bg-[#fffbeb] border-[#451a03] text-[#1c140d] hover:bg-[#fef3c7] cursor-pointer shadow-[2px_2px_0_#451a03]'
                }`}
              >
                +
              </button>
            </div>
          </div>
        </div>

        {/* Atalhos rápidos de denominador + botão Achar Equivalente */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <div className="flex flex-wrap items-center gap-1" role="group" aria-label={`Atalhos de denominador para ${title}`}>
            <span className="font-pixel text-[7.5px] opacity-75 mr-1 uppercase">Bases:</span>
            {QUICK_DENOMINATORS.map((d) => {
              const active = fraction.denominator === d;
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDenominatorPreset(d)}
                  aria-pressed={active}
                  className={`min-w-[32px] min-h-[34px] px-1.5 border font-pixel text-[9px] tabular-nums cursor-pointer transition-colors ${
                    active
                      ? highContrast
                        ? 'bg-yellow-300 text-black border-white'
                        : 'bg-[#1c140d] text-[#fde047] border-[#1c140d]'
                      : highContrast
                      ? 'bg-neutral-900 text-white border-neutral-500 hover:border-white'
                      : 'bg-[#fdfbf7] text-[#451a03] border-[#bfa67a] hover:bg-[#fef3c7]'
                  }`}
                >
                  {d}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onFindEquivalent}
            className={`min-h-[44px] px-3 py-1.5 border-2 font-pixel text-[9px] uppercase tracking-wide cursor-pointer flex items-center gap-1.5 transition-transform active:translate-y-0.5 ${
              highContrast
                ? 'bg-cyan-300 text-black border-white hover:bg-cyan-200'
                : 'bg-[#0f766e] text-white border-[#042f2e] hover:bg-[#0d9488] shadow-[2px_2px_0_#042f2e]'
            }`}
          >
            <GoldenSparkleIcon size={13} className="shrink-0" />
            <span>Achar Equivalente</span>
          </button>
        </div>

        {equivalentHint && (
          <div
            role="status"
            aria-live="polite"
            className={`border-2 px-2.5 py-1.5 font-dialogue font-semibold ${
              largeText ? 'text-sm' : 'text-xs'
            } ${
              highContrast
                ? 'bg-neutral-900 border-cyan-300 text-cyan-200'
                : 'bg-[#ecfdf5] border-[#047857] text-[#064e3b]'
            }`}
          >
            {equivalentHint}
          </div>
        )}
      </div>
    </section>
  );
};

export const FractionLabOverlay: React.FC<FractionLabOverlayProps> = ({ onClose }) => {
  const { settings, labExperimentsCount, incrementLabExperiments } = useGameState();
  const { highContrastUI, largeText, reducedMotion } = settings.accessibility;

  const [visualMode, setVisualMode] = useState<LabVisualMode>('bar');
  const [rangeMode, setRangeMode] = useState<LabRangeMode>('PROPER');
  const [fracA, setFracA] = useState<LabFractionValue>({ numerator: 1, denominator: 2 });
  const [fracB, setFracB] = useState<LabFractionValue>({ numerator: 2, denominator: 4 });
  const [equivCycleA, setEquivCycleA] = useState(0);
  const [equivCycleB, setEquivCycleB] = useState(0);
  const [equivHintA, setEquivHintA] = useState<string | null>(null);
  const [equivHintB, setEquivHintB] = useState<string | null>(null);

  const [activeGoal, setActiveGoal] = useState<LabGoalSpec | null>(null);
  const [goalSolvedFlag, setGoalSolvedFlag] = useState(false);

  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const prevEqualRef = useRef<boolean>(true);
  const rewardedGoalKeyRef = useRef<string | null>(null);
  const goalDrawCountRef = useRef<number>(0);

  useEffect(() => {
    closeButtonRef.current?.focus();
  }, []);

  const comparison = useMemo(() => compareFractions(fracA, fracB), [fracA, fracB]);

  // Chime suave ao descobrir uma igualdade entre Fração A e Fração B (com denominadores diferentes)
  useEffect(() => {
    const isCrossEquivalent =
      comparison.operator === '=' && fracA.denominator !== fracB.denominator;
    if (isCrossEquivalent && !prevEqualRef.current) {
      Som.labEquivalenceChime();
    }
    prevEqualRef.current = isCrossEquivalent;
  }, [comparison.operator, fracA.denominator, fracB.denominator]);

  // Verifica em tempo real se a Meta Rápida sorteada foi atingida
  const goalEvaluation = useMemo(() => {
    if (!activeGoal) return { achieved: false, matchedBy: null as null };
    return activeGoal.evaluate(fracA, fracB);
  }, [activeGoal, fracA, fracB]);

  useEffect(() => {
    if (!activeGoal) {
      setGoalSolvedFlag(false);
      return;
    }
    const drawKey = `${activeGoal.id}#${goalDrawCountRef.current}`;
    if (goalEvaluation.achieved) {
      setGoalSolvedFlag(true);
      if (rewardedGoalKeyRef.current !== drawKey) {
        rewardedGoalKeyRef.current = drawKey;
        Som.labGoalAchievedChime();
        incrementLabExperiments();
      }
    } else {
      setGoalSolvedFlag(false);
    }
  }, [activeGoal, goalEvaluation.achieved, incrementLabExperiments]);

  const handleToggleRangeMode = (nextMode: LabRangeMode) => {
    Som.click();
    setRangeMode(nextMode);
    setFracA((prev) => clampLabFraction(prev, nextMode));
    setFracB((prev) => clampLabFraction(prev, nextMode));
    setEquivHintA(null);
    setEquivHintB(null);
  };

  const handleFindEquivalentForSide = useCallback(
    (side: 'A' | 'B') => {
      if (side === 'A') {
        const suggestion = findNextEquivalentFraction(
          fracA.numerator,
          fracA.denominator,
          12,
          rangeMode,
          equivCycleA
        );
        if (!suggestion) {
          Som.click();
          setEquivHintA(
            `Nenhuma outra equivalente cabe até denominador 12 para ${fracA.numerator}/${fracA.denominator}.`
          );
          return;
        }
        Som.labEquivalenceChime();
        setFracA({ numerator: suggestion.numerator, denominator: suggestion.denominator });
        setEquivCycleA((c) => c + 1);
        setEquivHintA(suggestion.explanation);
      } else {
        const suggestion = findNextEquivalentFraction(
          fracB.numerator,
          fracB.denominator,
          12,
          rangeMode,
          equivCycleB
        );
        if (!suggestion) {
          Som.click();
          setEquivHintB(
            `Nenhuma outra equivalente cabe até denominador 12 para ${fracB.numerator}/${fracB.denominator}.`
          );
          return;
        }
        Som.labEquivalenceChime();
        setFracB({ numerator: suggestion.numerator, denominator: suggestion.denominator });
        setEquivCycleB((c) => c + 1);
        setEquivHintB(suggestion.explanation);
      }
    },
    [fracA, fracB, rangeMode, equivCycleA, equivCycleB]
  );

  const handleDrawGoal = () => {
    Som.click();
    const nextGoal = drawRandomLabGoal(activeGoal?.id, true);
    goalDrawCountRef.current += 1;
    rewardedGoalKeyRef.current = null;
    setActiveGoal(nextGoal);
    setGoalSolvedFlag(false);
  };

  const handleClearGoal = () => {
    Som.click();
    setActiveGoal(null);
    setGoalSolvedFlag(false);
  };

  const handleSwapFractions = () => {
    Som.click();
    setFracA(fracB);
    setFracB(fracA);
    setEquivHintA(null);
    setEquivHintB(null);
  };

  const modalShellClass = highContrastUI
    ? 'bg-black border-4 border-white text-white'
    : 'bg-[#2a1d13] border-4 border-[#140d08] text-[#fef3c7]';
  const parchmentBodyClass = highContrastUI
    ? 'bg-neutral-950 text-white'
    : 'bg-[#f5ebd6] text-[#1c140d]';

  return (
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center bg-black/80 p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="fraction-lab-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          Som.click();
          onClose();
        }
      }}
    >
      <div
        className={`w-full max-w-6xl max-h-[94dvh] flex flex-col shadow-[0_18px_50px_rgba(0,0,0,0.9)] ${modalShellClass}`}
      >
        {/* Cabeçalho 16-bits de Madeira */}
        <header className="px-3 sm:px-5 py-2.5 sm:py-3 border-b-4 border-[#140d08] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`w-9 h-9 border-2 flex items-center justify-center shrink-0 ${
                highContrastUI
                  ? 'bg-neutral-900 border-white text-cyan-300'
                  : 'bg-[#0f766e] border-[#fde047] text-[#fde047]'
              }`}
            >
              <FractionLabIcon size={20} />
            </div>
            <div className="min-w-0">
              <h2
                id="fraction-lab-title"
                className="font-pixel text-xs sm:text-sm uppercase tracking-wider truncate"
              >
                Laboratório Interativo de Frações
              </h2>
              <p
                className={`font-dialogue ${
                  largeText ? 'text-sm' : 'text-xs'
                } opacity-90 truncate`}
              >
                Experimente representações, equivalências, decimais e percentagens sem pressa
                {labExperimentsCount > 0 ? ` · Metas concluídas: ${labExperimentsCount}` : ''}
              </p>
            </div>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={() => {
              Som.click();
              onClose();
            }}
            className={`min-h-[44px] min-w-[44px] px-3 border-2 font-pixel text-[10px] uppercase cursor-pointer flex items-center gap-1.5 ${
              highContrastUI
                ? 'bg-white text-black border-white hover:bg-neutral-200'
                : 'bg-[#7c2d12] text-[#fef3c7] border-[#fbbf24] hover:bg-[#9a3412]'
            }`}
            aria-label="Fechar Laboratório de Frações"
          >
            <span>Fechar</span>
            <span className="hidden sm:inline opacity-80">[ESC]</span>
          </button>
        </header>

        {/* Bancada Interna de Pergaminho */}
        <div className={`flex-1 overflow-y-auto p-3 sm:p-4 flex flex-col gap-3.5 ${parchmentBodyClass}`}>
          {/* Barra de Ferramentas do Sandbox */}
          <div
            className={`border-2 p-2.5 flex flex-wrap items-center justify-between gap-2.5 ${
              highContrastUI
                ? 'bg-neutral-900 border-white'
                : 'bg-[#fdfbf7] border-[#78350f]/60 shadow-[2px_2px_0_#bfa67a]'
            }`}
          >
            {/* Seletor de Visualização */}
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Modo de visualização">
              <span className="font-pixel text-[8.5px] uppercase opacity-80 mr-1">
                Visual:
              </span>
              {(
                [
                  { id: 'bar', label: 'Barra' },
                  { id: 'circle', label: 'Disco' },
                  { id: 'number_line', label: 'Reta Numérica' },
                ] as const
              ).map((opt) => {
                const active = visualMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      Som.click();
                      setVisualMode(opt.id);
                    }}
                    className={`min-h-[44px] px-3 border-2 font-pixel text-[9px] uppercase cursor-pointer transition-colors ${
                      active
                        ? highContrastUI
                          ? 'bg-yellow-300 text-black border-white'
                          : 'bg-[#1c140d] text-[#fde047] border-[#1c140d]'
                        : highContrastUI
                        ? 'bg-black text-white border-neutral-500 hover:border-white'
                        : 'bg-[#f5ebd6] text-[#451a03] border-[#78350f]/50 hover:bg-[#fef3c7]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {/* Alternador Próprias (0-1) vs Impróprias (0-2) */}
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Intervalo das frações">
              <span className="font-pixel text-[8.5px] uppercase opacity-80 mr-1">
                Escala:
              </span>
              <button
                type="button"
                aria-pressed={rangeMode === 'PROPER'}
                onClick={() => handleToggleRangeMode('PROPER')}
                className={`min-h-[44px] px-2.5 border-2 font-pixel text-[9px] uppercase cursor-pointer ${
                  rangeMode === 'PROPER'
                    ? highContrastUI
                      ? 'bg-yellow-300 text-black border-white'
                      : 'bg-[#1c140d] text-[#fde047] border-[#1c140d]'
                    : highContrastUI
                    ? 'bg-black text-white border-neutral-500 hover:border-white'
                    : 'bg-[#f5ebd6] text-[#451a03] border-[#78350f]/50 hover:bg-[#fef3c7]'
                }`}
              >
                Até 1 (0–1)
              </button>
              <button
                type="button"
                aria-pressed={rangeMode === 'IMPROPER'}
                onClick={() => handleToggleRangeMode('IMPROPER')}
                className={`min-h-[44px] px-2.5 border-2 font-pixel text-[9px] uppercase cursor-pointer ${
                  rangeMode === 'IMPROPER'
                    ? highContrastUI
                      ? 'bg-yellow-300 text-black border-white'
                      : 'bg-[#1c140d] text-[#fde047] border-[#1c140d]'
                    : highContrastUI
                    ? 'bg-black text-white border-neutral-500 hover:border-white'
                    : 'bg-[#f5ebd6] text-[#451a03] border-[#78350f]/50 hover:bg-[#fef3c7]'
                }`}
              >
                Impróprias (0–2)
              </button>
            </div>

            {/* Meta Rápida */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleDrawGoal}
                className={`min-h-[44px] px-3 border-2 font-pixel text-[9px] uppercase cursor-pointer flex items-center gap-1.5 ${
                  highContrastUI
                    ? 'bg-amber-300 text-black border-white hover:bg-amber-200'
                    : 'bg-[#d97706] text-white border-[#451a03] hover:bg-[#b45309] shadow-[2px_2px_0_#451a03]'
                }`}
              >
                <GoldenSparkleIcon size={13} />
                <span>{activeGoal ? 'Nova Meta' : 'Sortear Meta'}</span>
              </button>
              {activeGoal && (
                <button
                  type="button"
                  onClick={handleClearGoal}
                  className={`min-h-[44px] px-2.5 border-2 font-pixel text-[9px] uppercase cursor-pointer ${
                    highContrastUI
                      ? 'bg-black text-white border-white hover:bg-neutral-800'
                      : 'bg-[#fdfbf7] text-[#451a03] border-[#78350f]/60 hover:bg-[#fef3c7]'
                  }`}
                >
                  Livre
                </button>
              )}
            </div>
          </div>

          {/* Cartão de Meta Rápida (opcional, sem cronómetro nem penalidade) */}
          {activeGoal && (
            <div
              role="status"
              aria-live="polite"
              className={`border-3 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
                goalSolvedFlag
                  ? highContrastUI
                    ? 'bg-emerald-950 border-emerald-300 text-emerald-100'
                    : 'bg-[#dcfce7] border-[#15803d] text-[#14532d]'
                  : highContrastUI
                  ? 'bg-neutral-900 border-amber-300 text-amber-100'
                  : 'bg-[#fef3c7] border-[#b45309] text-[#451a03]'
              }`}
            >
              <div className="flex flex-col gap-1 min-w-0">
                <div className="flex items-center gap-2 font-pixel text-[9.5px] uppercase">
                  <GoldenSparkleIcon size={14} className="shrink-0" />
                  <span>
                    {goalSolvedFlag
                      ? `META ATINGIDA${
                          goalEvaluation.matchedBy === 'A'
                            ? ' (Fração A)'
                            : goalEvaluation.matchedBy === 'B'
                            ? ' (Fração B)'
                            : goalEvaluation.matchedBy === 'BOTH'
                            ? ' (Ambas!)'
                            : ''
                        }`
                      : 'META RÁPIDA (SEM TEMPO NEM PENALIDADE)'}
                  </span>
                </div>
                <p
                  className={`font-dialogue font-bold ${
                    largeText ? 'text-base' : 'text-sm'
                  } leading-snug`}
                >
                  {activeGoal.title}
                </p>
                <p className={`font-dialogue ${largeText ? 'text-sm' : 'text-xs'} opacity-85`}>
                  {goalSolvedFlag
                    ? 'Excelente experimento! Experimente sortear outra meta ou continuar testando equivalências.'
                    : `Dica: ${activeGoal.hint}`}
                </p>
              </div>

              {activeGoal.requiresImproper && rangeMode !== 'IMPROPER' && !goalSolvedFlag && (
                <button
                  type="button"
                  onClick={() => handleToggleRangeMode('IMPROPER')}
                  className={`min-h-[44px] px-3 border-2 font-pixel text-[9px] uppercase shrink-0 cursor-pointer ${
                    highContrastUI
                      ? 'bg-yellow-300 text-black border-white'
                      : 'bg-[#1c140d] text-[#fde047] border-[#1c140d]'
                  }`}
                >
                  Ativar 0–2
                </button>
              )}
            </div>
          )}

          {/* Mesa de Experimentação: Fração A + Comparador Central + Fração B */}
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_210px_1fr] gap-3 sm:gap-4 items-stretch">
            <FractionWorkbenchCard
              side="A"
              title="Fração A"
              accentTheme="bamboo_sprout"
              fraction={fracA}
              visualMode={visualMode}
              rangeMode={rangeMode}
              highContrast={highContrastUI}
              largeText={largeText}
              equivalentHint={equivHintA}
              onChange={(next) => {
                setFracA(next);
                setEquivHintA(null);
              }}
              onFindEquivalent={() => handleFindEquivalentForSide('A')}
            />

            {/* Comparador Dinâmico Central (<, =, >) */}
            <aside
              aria-label="Comparador em tempo real entre Fração A e Fração B"
              className={`border-3 p-3 flex flex-col items-center justify-center text-center gap-2.5 ${
                comparison.operator === '='
                  ? highContrastUI
                    ? 'bg-emerald-950 border-emerald-300 text-white'
                    : 'bg-[#ecfdf5] border-[#047857] text-[#064e3b]'
                  : highContrastUI
                  ? 'bg-neutral-900 border-white text-white'
                  : 'bg-[#fdfbf7] border-[#451a03] text-[#1c140d]'
              } shadow-[4px_4px_0_#1c140d]`}
            >
              <span className="font-pixel text-[8.5px] uppercase tracking-wider opacity-80">
                Comparação
              </span>

              <div className="flex items-center justify-center gap-2 font-pixel text-sm sm:text-base tabular-nums">
                <span>
                  {fracA.numerator}/{fracA.denominator}
                </span>
                <span
                  aria-label={
                    comparison.operator === '='
                      ? 'é igual a'
                      : comparison.operator === '>'
                      ? 'é maior que'
                      : 'é menor que'
                  }
                  className={`w-12 h-12 border-3 flex items-center justify-center text-xl sm:text-2xl ${
                    comparison.operator === '='
                      ? highContrastUI
                        ? 'bg-emerald-400 text-black border-white'
                        : 'bg-[#10b981] text-white border-[#064e3b]'
                      : highContrastUI
                      ? 'bg-yellow-300 text-black border-white'
                      : 'bg-[#f59e0b] text-[#1c140d] border-[#451a03]'
                  } ${!reducedMotion && comparison.operator === '=' ? 'transition-transform scale-105' : ''}`}
                >
                  {comparison.operator}
                </span>
                <span>
                  {fracB.numerator}/{fracB.denominator}
                </span>
              </div>

              <div className="font-pixel text-[9px] uppercase tracking-wide">
                {comparison.headline}
              </div>

              <p
                className={`font-dialogue ${
                  largeText ? 'text-sm' : 'text-xs'
                } leading-snug opacity-95`}
              >
                {comparison.explanation}
              </p>

              <div
                className={`w-full border-t pt-2 font-pixel text-[8px] tabular-nums opacity-85 ${
                  highContrastUI ? 'border-neutral-600' : 'border-[#78350f]/30'
                }`}
              >
                Base comum ({comparison.commonDenominator}):{' '}
                {comparison.leftCommonNumerator}/{comparison.commonDenominator}{' '}
                {comparison.operator}{' '}
                {comparison.rightCommonNumerator}/{comparison.commonDenominator}
              </div>

              <button
                type="button"
                onClick={handleSwapFractions}
                className={`min-h-[44px] w-full px-2.5 border-2 font-pixel text-[8.5px] uppercase cursor-pointer ${
                  highContrastUI
                    ? 'bg-black text-white border-white hover:bg-neutral-800'
                    : 'bg-[#f5ebd6] text-[#451a03] border-[#78350f]/70 hover:bg-[#fef3c7]'
                }`}
              >
                Inverter A ⇄ B
              </button>
            </aside>

            <FractionWorkbenchCard
              side="B"
              title="Fração B"
              accentTheme="wood_plank"
              fraction={fracB}
              visualMode={visualMode}
              rangeMode={rangeMode}
              highContrast={highContrastUI}
              largeText={largeText}
              equivalentHint={equivHintB}
              onChange={(next) => {
                setFracB(next);
                setEquivHintB(null);
              }}
              onFindEquivalent={() => handleFindEquivalentForSide('B')}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
