/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ConceptCategoryId } from '../types';
import {
  ComparisonOperator,
  FractionChallenge,
  FractionChallengeStep,
  validateChallengeOption,
  validateComparisonAnswer,
  validateInteractiveBar,
  validateNumberLineAnswer,
} from '../minigameManager';
import {
  GeneratedProceduralQuestion,
  generateProceduralQuestion,
  generateProceduralSeries,
  proceduralQuestionToChallenge,
} from '../proceduralFractionGenerator';
import { CONCEPT_CATEGORY_SPECS, useGameState } from '../useGameState';
import { Som } from '../sound';
import { triggerHaptic } from '../useResponsiveViewport';
import { FractionMathText } from './FractionMathText';
import { VisualFraction } from './VisualFraction';
import {
  CloseCrossIcon,
  GoldenSparkleIcon,
  PlayArrowIcon,
  TrophyChaliceIcon,
} from './GameIcons';

export interface StepAttemptTelemetry {
  challenge: FractionChallenge;
  stepIndex: number;
  isCorrect: boolean;
  responseTimeMs: number;
  question: string;
  chosenAnswer: string;
  correctAnswer: string;
  explanation: string;
}

export interface FocusedDrillSummary {
  conceptId: ConceptCategoryId;
  totalQuestions: number;
  correctFirstTry: number;
  totalAttempts: number;
  totalCorrect: number;
  sessionAccuracyPct: number;
  previousAccuracyPct: number | null;
  bestStreak: number;
  avgTimeMs: number;
  xpEarned: number;
}

export interface FractionChallengeOverlayProps {
  challenge?: FractionChallenge;
  sessionType?: 'quest' | 'focused_drill';
  conceptId?: ConceptCategoryId;
  drillCount?: 5 | 8;
  previousConceptAccuracy?: number | null;
  onSuccess?: (challenge: FractionChallenge) => void;
  onWrongAttempt?: (challenge: FractionChallenge) => void;
  onStepAttempt?: (telemetry: StepAttemptTelemetry) => void;
  onDrillComplete?: (summary: FocusedDrillSummary) => void;
  onReturnToJournal?: () => void;
  isTrainingMode?: boolean;
  onClose: () => void;
}

interface ConfettiPiece {
  id: number;
  leftPct: number;
  delayMs: number;
  sizePx: number;
  color: string;
  driftPx: number;
}

const CONFETTI_COLORS = ['#facc15', '#2ecc71', '#dc2626', '#0284c7', '#f97316', '#fde047'];

/** Estrela pixel-art 16-bits para o progresso de etapas multi-passos */
const PixelStepStar: React.FC<{ filled: boolean; active?: boolean }> = ({
  filled,
  active = false,
}) => (
  <svg
    viewBox="0 0 16 16"
    className={`w-5 h-5 ${active ? 'scale-110' : ''} transition-transform`}
    shapeRendering="crispEdges"
    aria-hidden="true"
  >
    <polygon
      points="8,1 10,5 15,6 11,9 12,14 8,12 4,14 5,9 1,6 6,5"
      fill={filled ? '#facc15' : active ? '#fde68a' : '#475569'}
      stroke={filled ? '#b45309' : active ? '#f59e0b' : '#1e293b'}
      strokeWidth="1.4"
    />
  </svg>
);

export const FractionChallengeOverlay: React.FC<FractionChallengeOverlayProps> = ({
  challenge: propChallenge,
  sessionType = 'quest',
  conceptId: propConceptId,
  drillCount: propDrillCount = 5,
  previousConceptAccuracy = null,
  onSuccess,
  onWrongAttempt,
  onStepAttempt,
  onDrillComplete,
  onReturnToJournal,
  isTrainingMode = false,
  onClose,
}) => {
  const { settings } = useGameState();
  const reducedMotion = settings.accessibility.reducedMotion;
  const isFocusedDrill = sessionType === 'focused_drill';
  const activeConceptId: ConceptCategoryId = propConceptId ?? 'part_whole_equiv';
  const targetDrillCount: 5 | 8 = propDrillCount === 8 ? 8 : 5;

  const [drillRunId, setDrillRunId] = useState(1);
  const [drillQuestions, setDrillQuestions] = useState<GeneratedProceduralQuestion[]>(() =>
    isFocusedDrill ? generateProceduralSeries(activeConceptId, targetDrillCount) : []
  );
  const [drillIndex, setDrillIndex] = useState(0);
  const [drillStreak, setDrillStreak] = useState(0);
  const [drillBestStreak, setDrillBestStreak] = useState(0);
  const [drillAttemptsCount, setDrillAttemptsCount] = useState(0);
  const [drillCorrectCount, setDrillCorrectCount] = useState(0);
  const [drillFirstTryCount, setDrillFirstTryCount] = useState(0);
  const [drillTotalTimeMs, setDrillTotalTimeMs] = useState(0);
  const [currentQuestionHadError, setCurrentQuestionHadError] = useState(false);
  const [swapCounter, setSwapCounter] = useState(0);
  const [drillSummary, setDrillSummary] = useState<FocusedDrillSummary | null>(null);

  useEffect(() => {
    if (!isFocusedDrill) return;
    setDrillQuestions(generateProceduralSeries(activeConceptId, targetDrillCount));
    setDrillIndex(0);
    setDrillStreak(0);
    setDrillBestStreak(0);
    setDrillAttemptsCount(0);
    setDrillCorrectCount(0);
    setDrillFirstTryCount(0);
    setDrillTotalTimeMs(0);
    setCurrentQuestionHadError(false);
    setDrillSummary(null);
  }, [isFocusedDrill, activeConceptId, targetDrillCount, drillRunId]);

  const challenge = useMemo<FractionChallenge>(() => {
    if (isFocusedDrill) {
      const q =
        drillQuestions[drillIndex] ??
        generateProceduralQuestion(activeConceptId, Date.now() + drillIndex);
      return proceduralQuestionToChallenge(
        q,
        `Questão ${Math.min(drillIndex + 1, targetDrillCount)}/${targetDrillCount}`
      );
    }
    return (
      propChallenge ??
      proceduralQuestionToChallenge(generateProceduralQuestion('part_whole_equiv'))
    );
  }, [isFocusedDrill, drillQuestions, drillIndex, activeConceptId, targetDrillCount, propChallenge]);

  const steps = useMemo<FractionChallengeStep[]>(() => {
    if (challenge.steps && challenge.steps.length > 0) {
      return challenge.steps;
    }
    return [
      {
        question: challenge.question,
        visualType: challenge.visualType,
        theme: challenge.theme,
        numerator: challenge.numerator,
        denominator: challenge.denominator,
        answerMode: challenge.answerMode,
        optionVisualMode: 'text',
        comparisonSpec: challenge.comparisonSpec,
        multiplicationSpec: challenge.multiplicationSpec,
        divisionSpec: challenge.divisionSpec,
        decimalGridSpec: challenge.decimalGridSpec,
        ratioSpec: challenge.ratioSpec,
        blueprintScaleSpec: challenge.blueprintScaleSpec,
        probabilitySpec: challenge.probabilitySpec,
        expressionSpec: challenge.expressionSpec,
        barModelSpec: challenge.barModelSpec,
        taikoSpec: challenge.taikoSpec,
        lighthouseSpec: challenge.lighthouseSpec,
        options: challenge.options,
        hint: challenge.hint,
        explanation: challenge.explanation,
      },
    ];
  }, [challenge]);

  const totalSteps = steps.length;
  const [currentStepIdx, setCurrentStepIdx] = useState(0);
  const [status, setStatus] = useState<'PLAYING' | 'STEP_CLEARED' | 'WON'>('PLAYING');
  const [selectedBarCount, setSelectedBarCount] = useState<number>(0);
  const [selectedNumberLineTick, setSelectedNumberLineTick] = useState<number | null>(null);
  const [lockedOptionIndices, setLockedOptionIndices] = useState<Record<number, boolean>>({});
  const [shakingOptionIdx, setShakingOptionIdx] = useState<number | null>(null);
  const [barLocked, setBarLocked] = useState(false);
  const [barShaking, setBarShaking] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [isDivisionsAligned, setIsDivisionsAligned] = useState(false);
  const [wrongMessage, setWrongMessage] = useState<string | null>(null);

  const timersRef = useRef<number[]>([]);
  const stepStartTimeRef = useRef<number>(Date.now());

  const scheduleTimer = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  };

  // Reinicia estados caso o desafio mude e limpa temporizadores ao desmontar
  useEffect(() => {
    setCurrentStepIdx(0);
    setStatus('PLAYING');
    setSelectedBarCount(0);
    setSelectedNumberLineTick(null);
    setLockedOptionIndices({});
    setShakingOptionIdx(null);
    setBarLocked(false);
    setBarShaking(false);
    setShowHint(false);
    setIsDivisionsAligned(false);
    setWrongMessage(null);
    stepStartTimeRef.current = Date.now();

    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, [challenge.id]);

  useEffect(() => {
    if (status === 'PLAYING') {
      stepStartTimeRef.current = Date.now();
    }
  }, [currentStepIdx, status]);

  // Tecla ESC fecha o modal quando ainda não estiver na vitória final (ou no resumo da série)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        if (status !== 'WON' || isFocusedDrill) {
          Som.click();
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [status, isFocusedDrill, onClose]);

  const confettiPieces = useMemo<ConfettiPiece[]>(() => {
    return Array.from({ length: 24 }).map((_, idx) => ({
      id: idx,
      leftPct: ((idx * 17 + 7) % 94) + 3,
      delayMs: (idx % 6) * 110,
      sizePx: idx % 2 === 0 ? 10 : 7,
      color: CONFETTI_COLORS[idx % CONFETTI_COLORS.length],
      driftPx: ((idx % 5) - 2) * 24,
    }));
  }, [challenge.id]);

  const activeStep = steps[currentStepIdx] ?? steps[0];
  const activeAnswerMode = activeStep.answerMode ?? challenge.answerMode;

  const getStepExpectedAnswer = (): string => {
    if (activeStep.comparisonSpec) {
      const l = `${activeStep.comparisonSpec.left.numerator}/${activeStep.comparisonSpec.left.denominator}`;
      const r = `${activeStep.comparisonSpec.right.numerator}/${activeStep.comparisonSpec.right.denominator}`;
      return `${l} ${activeStep.comparisonSpec.correctOperator} ${r}`;
    }
    if (activeStep.numberLineSpec) {
      return `${activeStep.numberLineSpec.targetNumerator}/${activeStep.numberLineSpec.denominator}`;
    }
    if (activeAnswerMode === 'interactive_bar') {
      return `${activeStep.numerator}/${activeStep.denominator}`;
    }
    const correctOpt = activeStep.options.find((o) => o.isCorrect);
    return correctOpt?.label ?? `${activeStep.numerator}/${activeStep.denominator}`;
  };

  const getStepExplanation = (): string =>
    activeStep.explanation ??
    challenge.explanation ??
    activeStep.hint ??
    challenge.hint ??
    'Observe a representação visual para comparar as partes iguais do inteiro.';

  const emitStepTelemetry = (isCorrect: boolean, chosenAnswer: string): number => {
    const responseTimeMs = Math.max(200, Date.now() - stepStartTimeRef.current);
    onStepAttempt?.({
      challenge,
      stepIndex: currentStepIdx,
      isCorrect,
      responseTimeMs,
      question: activeStep.question,
      chosenAnswer,
      correctAnswer: getStepExpectedAnswer(),
      explanation: getStepExplanation(),
    });
    return responseTimeMs;
  };

  const advanceToNextDrillQuestion = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    setDrillIndex((prev) => Math.min(targetDrillCount - 1, prev + 1));
    setCurrentQuestionHadError(false);
    setStatus('PLAYING');
    setLockedOptionIndices({});
    setShakingOptionIdx(null);
    setShowHint(false);
    setIsDivisionsAligned(false);
    setWrongMessage(null);
  }, [targetDrillCount]);

  const handleSwapProceduralQuestion = () => {
    if (!isFocusedDrill || status !== 'PLAYING') return;
    Som.click();
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    const currentPrompt = drillQuestions[drillIndex]?.prompt ?? '';
    let nextQ = generateProceduralQuestion(
      activeConceptId,
      Date.now() + (swapCounter + 1) * 9973
    );
    let guard = 1;
    while (nextQ.prompt === currentPrompt && guard < 10) {
      nextQ = generateProceduralQuestion(
        activeConceptId,
        Date.now() + (swapCounter + 1) * 9973 + guard * 7919
      );
      guard++;
    }
    setSwapCounter((c) => c + 1);
    setDrillQuestions((prev) =>
      prev.map((item, idx) => (idx === drillIndex ? nextQ : item))
    );
    setCurrentQuestionHadError(false);
    setLockedOptionIndices({});
    setShakingOptionIdx(null);
    setShowHint(false);
    setIsDivisionsAligned(false);
    setWrongMessage(null);
    stepStartTimeRef.current = Date.now();
  };

  const handleRestartDrillSeries = (newCount?: 5 | 8) => {
    Som.click();
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    const chosenCount = newCount ?? targetDrillCount;
    setDrillQuestions(generateProceduralSeries(activeConceptId, chosenCount, Date.now()));
    setDrillIndex(0);
    setDrillStreak(0);
    setDrillBestStreak(0);
    setDrillAttemptsCount(0);
    setDrillCorrectCount(0);
    setDrillFirstTryCount(0);
    setDrillTotalTimeMs(0);
    setCurrentQuestionHadError(false);
    setDrillSummary(null);
    setStatus('PLAYING');
    setDrillRunId((r) => r + 1);
  };

  const triggerStepSuccess = (elapsedMsForQuestion: number = 0) => {
    setWrongMessage(null);

    if (isFocusedDrill) {
      const nextAttempts = drillAttemptsCount + 1;
      const nextCorrect = drillCorrectCount + 1;
      const nextTotalTime = drillTotalTimeMs + elapsedMsForQuestion;
      const nextFirstTry = currentQuestionHadError
        ? drillFirstTryCount
        : drillFirstTryCount + 1;
      const nextStreak = currentQuestionHadError ? 0 : drillStreak + 1;
      const nextBestStreak = Math.max(drillBestStreak, nextStreak);

      setDrillAttemptsCount(nextAttempts);
      setDrillCorrectCount(nextCorrect);
      setDrillTotalTimeMs(nextTotalTime);
      setDrillFirstTryCount(nextFirstTry);
      setDrillStreak(nextStreak);
      setDrillBestStreak(nextBestStreak);

      const isLastDrillQuestion = drillIndex >= targetDrillCount - 1;
      if (!isLastDrillQuestion) {
        setStatus('STEP_CLEARED');
        Som.drillSuccessChord(nextStreak);
        scheduleTimer(() => {
          advanceToNextDrillQuestion();
        }, 1250);
        return;
      }

      const sessionAccuracyPct = Math.round((nextCorrect / Math.max(1, nextAttempts)) * 100);
      const avgTimeMs = Math.round(nextTotalTime / Math.max(1, targetDrillCount));
      const xpEarned =
        nextFirstTry * 20 +
        nextBestStreak * 10 +
        (targetDrillCount === 8 ? 40 : 25);

      const summary: FocusedDrillSummary = {
        conceptId: activeConceptId,
        totalQuestions: targetDrillCount,
        correctFirstTry: nextFirstTry,
        totalAttempts: nextAttempts,
        totalCorrect: nextCorrect,
        sessionAccuracyPct,
        previousAccuracyPct: previousConceptAccuracy,
        bestStreak: nextBestStreak,
        avgTimeMs,
        xpEarned,
      };
      setDrillSummary(summary);
      setStatus('WON');
      triggerHaptic(18, reducedMotion);
      Som.drillSeriesComplete();
      onDrillComplete?.(summary);
      return;
    }

    const isLastStep = currentStepIdx >= totalSteps - 1;

    if (!isLastStep) {
      setStatus('STEP_CLEARED');
      triggerHaptic(12, reducedMotion);
      Som.coleta();
      const stepDelayMs =
        activeStep.theme === 'neon_lantern'
          ? 1650
          : activeStep.theme === 'climbing_rope' ||
            activeStep.theme === 'glacial_ice' ||
            activeStep.theme === 'lava_ingot' ||
            activeStep.theme === 'tactical_field' ||
            activeStep.theme === 'alchemy_flask' ||
            activeStep.theme === 'lotus_water_grid' ||
            activeStep.theme === 'lotus_blossom' ||
            activeStep.theme === 'samurai_arrows' ||
            activeStep.theme === 'ship_blueprint' ||
            activeStep.theme === 'ama_pearls' ||
            activeStep.theme === 'tropical_elixir' ||
            activeStep.theme === 'banyan_bar_model' ||
            activeStep.theme === 'taiko_drum' ||
            activeStep.theme === 'lighthouse_beam'
          ? 1450
          : 950;
      scheduleTimer(() => {
        setCurrentStepIdx((prev) => prev + 1);
        setStatus('PLAYING');
        setSelectedBarCount(0);
        setSelectedNumberLineTick(null);
        setLockedOptionIndices({});
        setShakingOptionIdx(null);
        setBarLocked(false);
        setBarShaking(false);
        setShowHint(false);
        setIsDivisionsAligned(false);
        setWrongMessage(null);
      }, stepDelayMs);
      return;
    }

    setStatus('WON');
    triggerHaptic(18, reducedMotion);
    Som.acertoDesafio();
    scheduleTimer(() => {
      onSuccess?.(challenge);
    }, 2000);
  };

  const handleSelectOption = (optionIndex: number) => {
    if (status !== 'PLAYING' || lockedOptionIndices[optionIndex]) return;

    const chosenLabel = activeStep.options[optionIndex]?.label ?? '';
    const isCorrect = validateChallengeOption(challenge, optionIndex, currentStepIdx);
    const elapsedMs = emitStepTelemetry(isCorrect, chosenLabel);

    if (isCorrect) {
      triggerStepSuccess(elapsedMs);
      return;
    }

    // Erro: som suave no treino focado ou buzzer 16-bits na ilha, tremor CSS, bloqueio de 1s e dica automática
    if (isFocusedDrill) {
      Som.drillSoftError();
      setCurrentQuestionHadError(true);
      setDrillStreak(0);
      setDrillAttemptsCount((a) => a + 1);
    } else {
      Som.buzzer();
    }
    setShowHint(true);
    if (activeStep.operationSpec) {
      setIsDivisionsAligned(true);
    }
    setWrongMessage(
      isFocusedDrill
        ? 'Quase lá! Veja a dica visual abaixo e tente outra alternativa.'
        : 'Ops! Essa fração ainda não fecha a equivalência. Tente outra!'
    );
    if (!reducedMotion) {
      setShakingOptionIdx(optionIndex);
    }
    setLockedOptionIndices((prev) => ({ ...prev, [optionIndex]: true }));
    onWrongAttempt?.(challenge);

    scheduleTimer(() => {
      setShakingOptionIdx((curr) => (curr === optionIndex ? null : curr));
    }, 450);

    scheduleTimer(() => {
      setLockedOptionIndices((prev) => {
        const next = { ...prev };
        delete next[optionIndex];
        return next;
      });
    }, 1000);
  };

  const handleConfirmInteractiveBar = () => {
    if (status !== 'PLAYING' || barLocked) return;

    const chosenLabel = `${selectedBarCount}/${activeStep.denominator}`;
    const isCorrect = validateInteractiveBar(challenge, selectedBarCount, currentStepIdx);
    emitStepTelemetry(isCorrect, chosenLabel);

    if (isCorrect) {
      triggerStepSuccess();
      return;
    }

    Som.buzzer();
    setShowHint(true);
    setWrongMessage(
      `Você marcou ${selectedBarCount}/${activeStep.denominator}. Ajuste os blocos e tente novamente!`
    );
    if (!reducedMotion) {
      setBarShaking(true);
    }
    setBarLocked(true);
    onWrongAttempt?.(challenge);

    scheduleTimer(() => {
      setBarShaking(false);
    }, 450);

    scheduleTimer(() => {
      setBarLocked(false);
    }, 1000);
  };

  const handleSelectComparison = (operator: ComparisonOperator, optionIndex: number) => {
    if (status !== 'PLAYING' || lockedOptionIndices[optionIndex]) return;

    const leftStr = activeStep.comparisonSpec
      ? `${activeStep.comparisonSpec.left.numerator}/${activeStep.comparisonSpec.left.denominator}`
      : '';
    const rightStr = activeStep.comparisonSpec
      ? `${activeStep.comparisonSpec.right.numerator}/${activeStep.comparisonSpec.right.denominator}`
      : '';
    const chosenLabel = leftStr && rightStr ? `${leftStr} ${operator} ${rightStr}` : operator;

    const isCorrect = validateComparisonAnswer(challenge, operator, currentStepIdx);
    emitStepTelemetry(isCorrect, chosenLabel);

    if (isCorrect) {
      triggerStepSuccess();
      return;
    }

    Som.buzzer();
    setShowHint(true);
    setWrongMessage(
      `O sinal "${operator}" não fecha essa comparação espiritual. Observe os tamanhos e tente outra vez!`
    );
    if (!reducedMotion) {
      setShakingOptionIdx(optionIndex);
    }
    setLockedOptionIndices((prev) => ({ ...prev, [optionIndex]: true }));
    onWrongAttempt?.(challenge);

    scheduleTimer(() => {
      setShakingOptionIdx((curr) => (curr === optionIndex ? null : curr));
    }, 450);

    scheduleTimer(() => {
      setLockedOptionIndices((prev) => {
        const next = { ...prev };
        delete next[optionIndex];
        return next;
      });
    }, 1000);
  };

  const handleConfirmNumberLine = () => {
    if (status !== 'PLAYING' || barLocked || selectedNumberLineTick === null) return;

    const nlDenom = activeStep.numberLineSpec?.denominator ?? activeStep.denominator;
    const chosenLabel = `${selectedNumberLineTick}/${nlDenom}`;
    const isCorrect = validateNumberLineAnswer(
      challenge,
      selectedNumberLineTick,
      currentStepIdx
    );
    emitStepTelemetry(isCorrect, chosenLabel);

    if (isCorrect) {
      triggerStepSuccess();
      return;
    }

    Som.buzzer();
    setShowHint(true);
    setWrongMessage(
      `O skate parou em ${selectedNumberLineTick}/${nlDenom}. Clique em outro marcador do corrimão e confirme!`
    );
    if (!reducedMotion) {
      setBarShaking(true);
    }
    setBarLocked(true);
    onWrongAttempt?.(challenge);

    scheduleTimer(() => {
      setBarShaking(false);
    }, 450);

    scheduleTimer(() => {
      setBarLocked(false);
    }, 1000);
  };

  const isComparisonMode = activeAnswerMode === 'comparison' && Boolean(activeStep.comparisonSpec);
  const isNumberLineMode = activeAnswerMode === 'number_line' && Boolean(activeStep.numberLineSpec);
  const isBambooOptionCards = activeStep.optionVisualMode === 'bamboo_bar';
  const optionColsClass = isBambooOptionCards
    ? 'grid-cols-1 sm:grid-cols-2'
    : activeStep.options.length === 4
    ? 'grid-cols-2 sm:grid-cols-4'
    : 'grid-cols-3';

  const activeConceptSpec = useMemo(
    () => CONCEPT_CATEGORY_SPECS.find((s) => s.id === activeConceptId) ?? CONCEPT_CATEGORY_SPECS[0],
    [activeConceptId]
  );

  const isDrillSummaryOpen = isFocusedDrill && status === 'WON' && drillSummary !== null;

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/80 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5 select-none"
      role="dialog"
      aria-modal="true"
      aria-labelledby="fraction-challenge-title"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Painel Central Estilo 16-bits (#f4e1c1 com borda escura de pedra/metal) */}
      <div
        className="relative w-full max-w-2xl bg-[#f4e1c1] text-[#1c1917] border-4 border-[#1e293b] shadow-[0_0_0_3px_#0f172a,0_18px_46px_rgba(0,0,0,0.9)] overflow-hidden flex flex-col max-h-[94dvh]"
        style={{
          backgroundImage:
            'linear-gradient(180deg, #f4e1c1 0%, #edd3a8 65%, #e4c28d 100%)',
        }}
      >
        {/* Parafusos/rebites pixelados nos cantos da moldura */}
        <span className="absolute top-1.5 left-1.5 w-2 h-2 bg-[#475569] border border-[#0f172a] pointer-events-none" />
        <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[#475569] border border-[#0f172a] pointer-events-none" />
        <span className="absolute bottom-1.5 left-1.5 w-2 h-2 bg-[#475569] border border-[#0f172a] pointer-events-none" />
        <span className="absolute bottom-1.5 right-1.5 w-2 h-2 bg-[#475569] border border-[#0f172a] pointer-events-none" />

        {/* Chuva de Confetes Pixel-Art na Vitória Final */}
        {status === 'WON' && !reducedMotion && (
          <div className="absolute inset-0 pointer-events-none z-30 overflow-hidden" aria-hidden="true">
            {confettiPieces.map((piece) => (
              <span
                key={piece.id}
                className="absolute top-0 anim-pixel-confetti border border-[#1c1917]"
                style={
                  {
                    left: `${piece.leftPct}%`,
                    width: `${piece.sizePx}px`,
                    height: `${piece.sizePx}px`,
                    backgroundColor: piece.color,
                    animationDelay: `${piece.delayMs}ms`,
                    '--confetti-drift': `${piece.driftPx}px`,
                  } as React.CSSProperties
                }
              />
            ))}
          </div>
        )}

        {/* 1. CABEÇALHO COM BARRA DE PROGRESSO EM ESTRELAS OU SÉRIE DE TREINO FOCADO */}
        <header className="bg-[#334155] text-[#fef3c7] border-b-4 border-[#1e293b] px-4 py-3 flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-pixel text-[8px] sm:text-[9px] text-[#fde047] uppercase tracking-wider">
                <span className="inline-flex items-center gap-1">
                  <TrophyChaliceIcon size={12} className="text-[#facc15]" />
                  {isFocusedDrill ? 'TREINO FOCADO' : challenge.biomeLabel}
                </span>
                <span className="text-[#94a3b8]">•</span>
                <span className="text-[#e2e8f0]">
                  {isFocusedDrill ? activeConceptSpec.shortTitle : challenge.villagerName}
                </span>
              </div>

              {isFocusedDrill ? (
                <div className="flex flex-wrap items-center gap-2">
                  <div
                    className={`px-2 py-1 border font-pixel text-[8px] tabular-nums flex items-center gap-1 ${
                      drillStreak >= 2
                        ? 'bg-[#78350f] border-[#facc15] text-[#fef08a]'
                        : 'bg-[#1e293b] border-[#64748b] text-[#e2e8f0]'
                    }`}
                    title="Acertos seguidos de primeira tentativa"
                  >
                    <span>SEQUÊNCIA:</span>
                    <span className="text-[#fde047]">{drillStreak}x</span>
                  </div>
                  <div className="bg-[#1e293b] border border-[#64748b] px-2.5 py-1 font-pixel text-[8px] text-[#fde047] tabular-nums">
                    QUESTÃO {Math.min(drillIndex + 1, targetDrillCount)}/{targetDrillCount}
                  </div>
                </div>
              ) : (
                totalSteps > 1 && (
                  <div
                    className="flex items-center gap-2 bg-[#1e293b] border border-[#64748b] px-2.5 py-1"
                    aria-label={`Etapa ${currentStepIdx + 1} de ${totalSteps}`}
                  >
                    <span className="font-pixel text-[8px] text-[#fde047] tabular-nums">
                      ETAPA {currentStepIdx + 1}/{totalSteps}
                    </span>
                    <div className="flex items-center gap-1">
                      {steps.map((_, idx) => {
                        const completed =
                          status === 'WON' ||
                          idx < currentStepIdx ||
                          (status === 'STEP_CLEARED' && idx === currentStepIdx);
                        const isCurrent = idx === currentStepIdx && status === 'PLAYING';
                        return (
                          <PixelStepStar key={idx} filled={completed} active={isCurrent} />
                        );
                      })}
                    </div>
                  </div>
                )
              )}
            </div>

            <h2
              id="fraction-challenge-title"
              className="font-pixel text-xs sm:text-sm text-white mt-1.5 leading-snug drop-shadow-[0_2px_0_#0f172a]"
            >
              {isFocusedDrill ? activeConceptSpec.title : challenge.title}
            </h2>

            {isFocusedDrill ? (
              <div className="mt-2 flex items-center gap-2">
                <div className="flex-1 h-2.5 bg-[#0f172a] border border-[#64748b] grid gap-0.5 p-0.5"
                  style={{ gridTemplateColumns: `repeat(${targetDrillCount}, minmax(0, 1fr))` }}
                >
                  {Array.from({ length: targetDrillCount }).map((_, idx) => {
                    const isDone =
                      status === 'WON' ||
                      idx < drillIndex ||
                      (status === 'STEP_CLEARED' && idx === drillIndex);
                    const isActive = idx === drillIndex && status === 'PLAYING';
                    return (
                      <div
                        key={idx}
                        className={`h-full transition-colors ${
                          isDone
                            ? 'bg-[#22c55e]'
                            : isActive
                            ? 'bg-[#facc15]'
                            : 'bg-[#334155]'
                        }`}
                      />
                    );
                  })}
                </div>
                <span className="font-mono text-[10px] text-[#cbd5e1] tabular-nums shrink-0">
                  {drillCorrectCount}/{Math.max(1, drillAttemptsCount)} acertos
                </span>
              </div>
            ) : (
              activeStep.stepTitle && (
                <div className="font-pixel text-[8.5px] text-[#86efac] mt-1 uppercase tracking-wide">
                  {activeStep.stepTitle}
                </div>
              )
            )}
          </div>

          <button
            type="button"
            disabled={status === 'WON' && !isFocusedDrill}
            onClick={() => {
              Som.click();
              onClose();
            }}
            aria-label="Fechar desafio (ESC)"
            className="min-w-[44px] min-h-[44px] shrink-0 bg-[#1e293b] hover:bg-[#991b1b] text-white border-2 border-[#94a3b8] flex items-center justify-center transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <CloseCrossIcon size={16} />
          </button>
        </header>

        {/* Corpo com rolagem segura em telas compactas */}
        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto">
          {isDrillSummaryOpen && drillSummary ? (
            <div className="space-y-4">
              <div className="bg-[#065f46] border-4 border-[#facc15] p-4 sm:p-5 text-center shadow-[4px_4px_0_#022c22] space-y-3">
                <div className="inline-flex items-center gap-2 font-pixel text-sm sm:text-lg text-[#fde047] drop-shadow-[0_2px_0_#022c22]">
                  <GoldenSparkleIcon size={18} className="text-[#fef08a]" />
                  <span>SÉRIE DE TREINO CONCLUÍDA!</span>
                  <GoldenSparkleIcon size={18} className="text-[#fef08a]" />
                </div>
                <p className="font-dialogue text-sm sm:text-base text-[#ecfdf5]">
                  Completaste {drillSummary.totalQuestions} questões procedurais em{' '}
                  <strong className="text-yellow-300">{activeConceptSpec.shortTitle}</strong>!
                </p>
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-[#78350f] border-2 border-[#fde047] font-pixel text-[10px] text-[#fef08a] shadow-[2px_2px_0_#451a03]">
                  <GoldenSparkleIcon size={13} className="text-[#fde047]" />
                  <span>BÓNUS DE MAESTRIA: +{drillSummary.xpEarned} XP</span>
                </div>
              </div>

              {/* Comparativo de precisão da sessão vs média anterior */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="bg-[#fdfbf7] border-2 border-[#44403c] p-3.5 shadow-[3px_3px_0_#78350f] space-y-1.5">
                  <div className="font-pixel text-[8px] text-[#78350f] uppercase">
                    Precisão desta Série
                  </div>
                  <div className="flex items-baseline justify-between">
                    <span className="font-mono font-black text-2xl text-[#047857] tabular-nums">
                      {drillSummary.sessionAccuracyPct}%
                    </span>
                    <span className="font-mono text-xs font-bold text-stone-700 tabular-nums">
                      {drillSummary.totalCorrect}/{drillSummary.totalAttempts} tentativas
                    </span>
                  </div>
                  <div className="font-dialogue text-xs text-stone-700">
                    De primeira tentativa: <strong>{drillSummary.correctFirstTry}/{drillSummary.totalQuestions}</strong>
                  </div>
                </div>

                <div className="bg-[#fdfbf7] border-2 border-[#44403c] p-3.5 shadow-[3px_3px_0_#78350f] space-y-1.5">
                  <div className="font-pixel text-[8px] text-[#78350f] uppercase">
                    Comparação com a Média Anterior
                  </div>
                  {drillSummary.previousAccuracyPct !== null ? (
                    <>
                      <div className="flex items-baseline justify-between">
                        <span className="font-mono font-black text-2xl text-[#1e293b] tabular-nums">
                          {drillSummary.previousAccuracyPct}%
                        </span>
                        {(() => {
                          const delta =
                            drillSummary.sessionAccuracyPct - drillSummary.previousAccuracyPct;
                          return (
                            <span
                              className={`px-2 py-0.5 border font-pixel text-[8px] tabular-nums ${
                                delta > 0
                                  ? 'bg-[#dcfce7] border-[#15803d] text-[#14532d]'
                                  : delta < 0
                                  ? 'bg-[#fef3c7] border-[#b45309] text-[#78350f]'
                                  : 'bg-[#e0f2fe] border-[#0284c7] text-[#0c4a6e]'
                              }`}
                            >
                              {delta > 0 ? `+${delta}% EVOLUÇÃO` : delta < 0 ? `${delta}%` : 'ESTÁVEL'}
                            </span>
                          );
                        })()}
                      </div>
                      <div className="font-dialogue text-xs text-stone-700">
                        {drillSummary.sessionAccuracyPct >= drillSummary.previousAccuracyPct
                          ? 'Excelente! Superaste ou mantiveste a tua média neste conceito.'
                          : 'Bom esforço! Continua a praticar para superar a média anterior.'}
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="font-mono font-black text-lg text-[#0284c7]">
                        1º Registo Oficial!
                      </div>
                      <div className="font-dialogue text-xs text-stone-700">
                        A tua linha de base foi registada no Diário de Maestria.
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Métricas complementares */}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-[#e6cca3] border-2 border-[#78350f] px-3 py-2 flex items-center justify-between">
                  <span className="font-pixel text-[8px] text-[#451a03] uppercase">
                    Melhor Sequência
                  </span>
                  <span className="font-mono font-black text-base text-[#1c1917] tabular-nums">
                    {drillSummary.bestStreak}x
                  </span>
                </div>
                <div className="bg-[#e6cca3] border-2 border-[#78350f] px-3 py-2 flex items-center justify-between">
                  <span className="font-pixel text-[8px] text-[#451a03] uppercase">
                    Tempo Médio
                  </span>
                  <span className="font-mono font-black text-base text-[#1c1917] tabular-nums">
                    {(drillSummary.avgTimeMs / 1000).toFixed(1)}s
                  </span>
                </div>
              </div>

              {/* Ações finais da série */}
              <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => handleRestartDrillSeries(targetDrillCount)}
                  className="flex-1 min-h-[46px] px-4 py-2 bg-[#1e293b] hover:bg-[#334155] text-[#fde047] border-2 border-[#0f172a] font-pixel text-[9px] flex items-center justify-center gap-2 cursor-pointer shadow-[0_3px_0_#0f172a]"
                >
                  <PlayArrowIcon size={11} className="fill-[#fde047]" />
                  <span>NOVA SÉRIE ({targetDrillCount} QUESTÕES)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    Som.click();
                    if (onReturnToJournal) {
                      onReturnToJournal();
                    } else {
                      onClose();
                    }
                  }}
                  className="flex-1 min-h-[46px] px-4 py-2 bg-[#047857] hover:bg-[#065f46] text-white border-2 border-[#022c22] font-pixel text-[9px] flex items-center justify-center gap-2 cursor-pointer shadow-[0_3px_0_#022c22]"
                >
                  <span>VOLTAR AO DIÁRIO</span>
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Pergunta em Destaque */}
              <div className="a11y-math-card-box bg-[#fdfbf7] border-2 border-[#78350f] px-4 py-3 shadow-[3px_3px_0_#78350f]">
                <div className="a11y-math-prompt font-dialogue font-semibold text-base sm:text-lg text-[#1c1917] leading-relaxed">
                  <FractionMathText
                    text={activeStep.question}
                    size="md"
                    fractionClassName="text-[#b91c1c] font-black"
                    highlightFractions={false}
                  />
                </div>
                {status === 'PLAYING' && ((activeStep.hint || challenge.hint) || isFocusedDrill) && (
                  <div className="mt-2 pt-2 border-t border-[#d6c29f] flex flex-wrap items-center justify-between gap-2">
                    {isFocusedDrill ? (
                      <button
                        type="button"
                        onClick={handleSwapProceduralQuestion}
                        className="min-h-[44px] px-3.5 py-2 bg-[#e0f2fe] hover:bg-[#bae6fd] border-2 border-[#0284c7] text-[#0c4a6e] font-pixel text-[8px] sm:text-[8.5px] transition-colors cursor-pointer"
                        title="Trocar o exercício atual por outro inédito sem penalidade"
                      >
                        NOVA QUESTÃO
                      </button>
                    ) : (
                      <span />
                    )}

                    {(activeStep.hint || challenge.hint) && (
                      <button
                        type="button"
                        onClick={() => {
                          Som.click();
                          setShowHint((prev) => !prev);
                        }}
                        aria-pressed={showHint}
                        className={`min-h-[44px] px-3.5 py-2 border-2 font-pixel text-[8px] sm:text-[8.5px] transition-colors cursor-pointer ${
                          showHint
                            ? 'bg-[#b45309] border-[#451a03] text-[#fef3c7]'
                            : 'bg-[#fef3c7] hover:bg-[#fde68a] border-[#b45309] text-[#78350f]'
                        }`}
                      >
                        {showHint ? 'OCULTAR DICA' : 'VER DICA'}
                      </button>
                    )}
                  </div>
                )}
              </div>

          {/* 2. ÁREA VISUAL DE FRAÇÕES (CENTRO) */}
          <section
            aria-label="Representação visual da fração"
            className="bg-[#e6cca3]/75 border-2 border-[#44403c] px-3 py-4 flex flex-col items-center justify-center shadow-[inset_0_2px_6px_rgba(69,26,3,0.16)]"
          >
            {isComparisonMode && activeStep.comparisonSpec ? (
              activeStep.comparisonSpec.layout === 'stacked_bars' ? (
                <div className="w-full max-w-lg flex flex-col items-center gap-3">
                  <div className="w-full bg-[#fdfbf7]/85 border-2 border-[#44403c] p-2.5 shadow-[2px_2px_0_#1e293b]">
                    <VisualFraction
                      type={activeStep.comparisonSpec.left.visualType ?? activeStep.visualType}
                      numerator={activeStep.comparisonSpec.left.numerator}
                      denominator={activeStep.comparisonSpec.left.denominator}
                      theme={activeStep.comparisonSpec.left.theme ?? activeStep.theme}
                      labelOverride={activeStep.comparisonSpec.left.label}
                      compact
                    />
                  </div>
                  <div className="font-pixel text-[10px] px-3 py-1 bg-[#1e293b] text-[#fde047] border-2 border-[#0f172a]">
                    {status === 'WON' || status === 'STEP_CLEARED'
                      ? `${activeStep.comparisonSpec.left.numerator}/${activeStep.comparisonSpec.left.denominator} ${activeStep.comparisonSpec.correctOperator} ${activeStep.comparisonSpec.right.numerator}/${activeStep.comparisonSpec.right.denominator}`
                      : 'COMPARE O COMPRIMENTO DAS BARRAS'}
                  </div>
                  <div className="w-full bg-[#fdfbf7]/85 border-2 border-[#44403c] p-2.5 shadow-[2px_2px_0_#1e293b]">
                    <VisualFraction
                      type={activeStep.comparisonSpec.right.visualType ?? activeStep.visualType}
                      numerator={activeStep.comparisonSpec.right.numerator}
                      denominator={activeStep.comparisonSpec.right.denominator}
                      theme={activeStep.comparisonSpec.right.theme ?? activeStep.theme}
                      labelOverride={activeStep.comparisonSpec.right.label}
                      compact
                    />
                  </div>
                </div>
              ) : (
                <div className="w-full grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-2.5 sm:gap-3">
                  <div className="bg-[#fdfbf7]/85 border-2 border-[#44403c] p-2.5 shadow-[2px_2px_0_#1e293b] flex items-center justify-center">
                    <VisualFraction
                      type={activeStep.comparisonSpec.left.visualType ?? activeStep.visualType}
                      numerator={activeStep.comparisonSpec.left.numerator}
                      denominator={activeStep.comparisonSpec.left.denominator}
                      theme={activeStep.comparisonSpec.left.theme ?? activeStep.theme}
                      labelOverride={activeStep.comparisonSpec.left.label}
                      compact
                    />
                  </div>
                  <div className="flex items-center justify-center">
                    <div className="w-11 h-11 bg-[#1e293b] border-2 border-[#facc15] text-[#fde047] flex items-center justify-center font-pixel text-base shadow-[2px_2px_0_#0f172a]">
                      {status === 'WON' || status === 'STEP_CLEARED'
                        ? activeStep.comparisonSpec.correctOperator
                        : '?'}
                    </div>
                  </div>
                  <div className="bg-[#fdfbf7]/85 border-2 border-[#44403c] p-2.5 shadow-[2px_2px_0_#1e293b] flex items-center justify-center">
                    <VisualFraction
                      type={activeStep.comparisonSpec.right.visualType ?? activeStep.visualType}
                      numerator={activeStep.comparisonSpec.right.numerator}
                      denominator={activeStep.comparisonSpec.right.denominator}
                      theme={activeStep.comparisonSpec.right.theme ?? activeStep.theme}
                      labelOverride={activeStep.comparisonSpec.right.label}
                      compact
                    />
                  </div>
                </div>
              )
            ) : isNumberLineMode && activeStep.numberLineSpec ? (
              <VisualFraction
                type="number_line"
                numerator={activeStep.numerator}
                denominator={activeStep.denominator}
                theme={activeStep.theme}
                interactive
                selectedCount={selectedNumberLineTick ?? -1}
                onChangeSelected={setSelectedNumberLineTick}
                disabled={status !== 'PLAYING' || barLocked}
                shakeActive={barShaking}
                numberLineSpec={activeStep.numberLineSpec}
              />
            ) : (
              <div className="w-full flex flex-col items-center gap-3">
                {activeStep.operationSpec && (
                  <div className="w-full max-w-lg flex flex-wrap items-center justify-between gap-2 bg-[#fdfbf7]/90 border-2 border-[#44403c] px-3 py-2 shadow-[2px_2px_0_#1e293b]">
                    <span className="font-dialogue font-bold text-xs sm:text-sm text-[#1c1917]">
                      {isDivisionsAligned
                        ? `Divisões alinhadas no denominador comum ${activeStep.operationSpec.commonDenominator}!`
                        : 'Denominadores diferentes! Subdivida em partes iguais para comparar:'}
                    </span>
                    <button
                      type="button"
                      disabled={status !== 'PLAYING'}
                      onClick={() => {
                        Som.click();
                        triggerHaptic(8, reducedMotion);
                        setIsDivisionsAligned((prev) => !prev);
                      }}
                      aria-pressed={isDivisionsAligned}
                      className={`min-h-[44px] px-3.5 py-2 border-2 font-pixel text-[9px] sm:text-[10px] transition-all whitespace-nowrap shrink-0 ${
                        isDivisionsAligned
                          ? 'bg-[#0284c7] border-[#0f172a] text-white shadow-[0_3px_0_#0c4a6e]'
                          : 'bg-[#1e293b] hover:bg-[#334155] border-[#0f172a] text-[#fde047] shadow-[0_3px_0_#0f172a]'
                      } active:translate-y-0.5 disabled:opacity-60`}
                    >
                      {isDivisionsAligned ? 'OCULTAR SUBDIVISÃO' : 'ALINHAR DIVISÕES'}
                    </button>
                  </div>
                )}

                <VisualFraction
                  type={activeStep.visualType}
                  numerator={activeStep.numerator}
                  denominator={activeStep.denominator}
                  theme={activeStep.theme}
                  interactive={activeAnswerMode === 'interactive_bar'}
                  selectedCount={selectedBarCount}
                  onChangeSelected={setSelectedBarCount}
                  disabled={status !== 'PLAYING' || barLocked}
                  shakeActive={barShaking}
                  secondaryBar={activeStep.secondaryVisual}
                  simplifiedNumerator={activeStep.simplifiedNumerator}
                  simplifiedDenominator={activeStep.simplifiedDenominator}
                  showSimplified={status === 'STEP_CLEARED' || status === 'WON'}
                  operationSpec={activeStep.operationSpec}
                  alignCommonDenominator={
                    isDivisionsAligned || status === 'STEP_CLEARED' || status === 'WON'
                  }
                  operationSolved={status === 'STEP_CLEARED' || status === 'WON'}
                  multiplicationSpec={activeStep.multiplicationSpec ?? challenge.multiplicationSpec}
                  divisionSpec={activeStep.divisionSpec ?? challenge.divisionSpec}
                  showDivisionSlices={showHint || status === 'STEP_CLEARED' || status === 'WON'}
                  decimalGridSpec={activeStep.decimalGridSpec ?? challenge.decimalGridSpec}
                  ratioSpec={activeStep.ratioSpec ?? challenge.ratioSpec}
                  blueprintScaleSpec={
                    activeStep.blueprintScaleSpec ?? challenge.blueprintScaleSpec
                  }
                  probabilitySpec={activeStep.probabilitySpec ?? challenge.probabilitySpec}
                  showProbabilityHint={
                    showHint || status === 'STEP_CLEARED' || status === 'WON'
                  }
                  expressionSpec={activeStep.expressionSpec ?? challenge.expressionSpec}
                  showExpressionHint={
                    showHint || status === 'STEP_CLEARED' || status === 'WON'
                  }
                  barModelSpec={activeStep.barModelSpec ?? challenge.barModelSpec}
                  showBarModelHint={
                    showHint || status === 'STEP_CLEARED' || status === 'WON'
                  }
                  taikoSpec={activeStep.taikoSpec ?? challenge.taikoSpec}
                  showTaikoHint={
                    showHint || status === 'STEP_CLEARED' || status === 'WON'
                  }
                  lighthouseSpec={activeStep.lighthouseSpec ?? challenge.lighthouseSpec}
                  showLighthouseHint={
                    showHint || status === 'STEP_CLEARED' || status === 'WON'
                  }
                  setTotalItems={activeStep.setTotalItems ?? challenge.setTotalItems}
                  setItemVariant={activeStep.setItemVariant ?? challenge.setItemVariant}
                  showSetGroupFrames={showHint || status === 'STEP_CLEARED' || status === 'WON'}
                />
              </div>
            )}
          </section>

          {/* Mensagem de Feedback / Dica Automática após Erro */}
          {status === 'WON' ? (
            <div className="bg-[#065f46] border-4 border-[#facc15] px-4 py-3 text-center shadow-[4px_4px_0_#022c22]">
              <div className="font-pixel text-base sm:text-xl text-[#fde047] tracking-widest anim-victory-gold-flash inline-flex items-center gap-2 drop-shadow-[0_2px_0_#022c22]">
                <GoldenSparkleIcon size={18} className="text-[#fef08a]" />
                <span>CORRETO!</span>
                <GoldenSparkleIcon size={18} className="text-[#fef08a]" />
              </div>
              {(activeStep.explanation || challenge.explanation) && (
                <p className="a11y-math-explanation font-dialogue text-sm sm:text-base text-[#ecfdf5] mt-1.5 leading-snug">
                  {activeStep.explanation ?? challenge.explanation}
                </p>
              )}
              <div className="font-pixel text-[8px] sm:text-[9px] text-[#fde047] mt-2 uppercase">
                {isTrainingMode
                  ? 'Treino Focado Concluído! Telemetria atualizada no Diário.'
                  : `Troféu desbloqueado: ${challenge.trophyName} (+50 PTS)`}
              </div>
            </div>
          ) : status === 'STEP_CLEARED' ? (
            <div className="bg-[#065f46] border-2 border-[#facc15] px-4 py-2.5 text-center shadow-[3px_3px_0_#022c22] space-y-1.5">
              <div className="font-pixel text-xs sm:text-sm text-[#fde047] inline-flex items-center gap-2">
                <GoldenSparkleIcon size={14} className="text-[#fef08a]" />
                <span>
                  {isFocusedDrill
                    ? drillStreak >= 2
                      ? `CORRETO! SEQUÊNCIA ${drillStreak}x ★`
                      : 'CORRETO! ★'
                    : `ETAPA ${currentStepIdx + 1} CONCLUÍDA! ★`}
                </span>
              </div>
              {activeStep.explanation && (
                <p className="a11y-math-explanation font-dialogue text-sm text-[#ecfdf5] mt-1">
                  {activeStep.explanation}
                </p>
              )}
              {isFocusedDrill && (
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      Som.click();
                      advanceToNextDrillQuestion();
                    }}
                    className="min-h-[44px] px-4 py-2 bg-[#facc15] hover:bg-[#fde047] text-[#1c1917] border border-[#022c22] font-pixel text-[8.5px] cursor-pointer"
                  >
                    PRÓXIMA QUESTÃO →
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              {wrongMessage && (
                <div
                  role="alert"
                  className="bg-[#fee2e2] border-2 border-[#b91c1c] px-3.5 py-2 text-[#7f1d1d] font-dialogue font-semibold text-sm sm:text-base"
                >
                  {wrongMessage}
                </div>
              )}

              {showHint && (activeStep.hint || challenge.hint) && (
                <div className="bg-[#fef3c7] border-2 border-[#b45309] px-3.5 py-2.5 text-[#451a03] shadow-[2px_2px_0_#b45309]">
                  <span className="font-pixel text-[8.5px] text-[#b45309] uppercase mr-2">
                    Dica da Ilha:
                  </span>
                  <span className="a11y-math-explanation font-dialogue font-medium text-sm sm:text-base leading-snug">
                    <FractionMathText
                      text={activeStep.hint ?? challenge.hint ?? ''}
                      size="sm"
                      fractionClassName="text-[#991b1b] font-bold"
                      highlightFractions={false}
                    />
                  </span>
                </div>
              )}
            </>
          )}

          {/* 3. ÁREA DE RESPOSTA (BASE) */}
          <section aria-label="Área de resposta" className="pt-1">
            {isComparisonMode && activeStep.comparisonSpec ? (
              <div className="grid grid-cols-3 gap-3">
                {(
                  [
                    { op: '>' as ComparisonOperator, caption: 'MAIOR QUE' },
                    { op: '=' as ComparisonOperator, caption: 'IGUAL A' },
                    { op: '<' as ComparisonOperator, caption: 'MENOR QUE' },
                  ] as const
                ).map((item, idx) => {
                  const isLocked = Boolean(lockedOptionIndices[idx]);
                  const isShaking = shakingOptionIdx === idx;
                  const isWinningOp =
                    (status === 'WON' || status === 'STEP_CLEARED') &&
                    item.op === activeStep.comparisonSpec?.correctOperator;

                  let btnClass =
                    'bg-[#1e293b] hover:bg-[#334155] border-[#0f172a] text-[#fef3c7] shadow-[0_4px_0_#0f172a]';
                  if (isWinningOp) {
                    btnClass =
                      'bg-[#047857] border-[#facc15] text-white shadow-[0_4px_0_#022c22] scale-[1.02]';
                  } else if (isLocked) {
                    btnClass =
                      'bg-[#991b1b] border-[#450a0a] text-[#fecaca] cursor-not-allowed shadow-[0_2px_0_#450a0a] translate-y-0.5';
                  } else if (status !== 'PLAYING') {
                    btnClass =
                      'bg-[#475569] border-[#334155] text-[#cbd5e1] opacity-55 cursor-default';
                  }

                  return (
                    <button
                      key={`${currentStepIdx}-cmp-${item.op}`}
                      type="button"
                      disabled={status !== 'PLAYING' || isLocked}
                      onClick={() => handleSelectComparison(item.op, idx)}
                      aria-label={`${item.op} (${item.caption})`}
                      className={`min-h-[64px] px-3 py-2 border-2 flex flex-col items-center justify-center gap-1 transition-all active:translate-y-0.5 ${btnClass} ${
                        isShaking ? 'anim-challenge-shake' : ''
                      }`}
                    >
                      <span className="font-pixel text-lg sm:text-xl text-[#fde047] leading-none">
                        {item.op}
                      </span>
                      <span className="font-pixel text-[7px] sm:text-[7.5px] tracking-wide opacity-90">
                        {item.caption}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : isNumberLineMode && activeStep.numberLineSpec ? (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="min-w-[168px] min-h-[48px] px-3.5 bg-[#fdfbf7] border-2 border-[#44403c] flex items-center justify-center font-pixel text-[10px] sm:text-[11px] text-[#1c1917] tabular-nums text-center">
                  {selectedNumberLineTick !== null
                    ? `MARCA: ${selectedNumberLineTick}/${activeStep.numberLineSpec.denominator}`
                    : 'ESCOLHA NO CORRIMÃO'}
                </div>

                <button
                  type="button"
                  disabled={status !== 'PLAYING' || barLocked || selectedNumberLineTick === null}
                  onClick={handleConfirmNumberLine}
                  className={`w-full sm:w-auto flex-1 min-h-[52px] px-5 border-2 font-pixel text-[10px] sm:text-xs transition-all ${
                    status === 'WON'
                      ? 'bg-[#047857] border-[#facc15] text-[#fde047]'
                      : barLocked
                      ? 'bg-[#7f1d1d] border-[#ef4444] text-[#fecaca] cursor-not-allowed'
                      : selectedNumberLineTick === null
                      ? 'bg-[#475569] border-[#334155] text-[#cbd5e1] cursor-not-allowed'
                      : 'bg-[#15803d] hover:bg-[#166534] border-[#052e16] text-white shadow-[0_4px_0_#052e16] active:translate-y-0.5'
                  } ${barShaking ? 'anim-challenge-shake' : ''}`}
                >
                  {barLocked
                    ? 'AGUARDE 1s...'
                    : status === 'WON'
                    ? 'CONCLUÍDO ★'
                    : 'CONFIRMAR MANOBRA'}
                </button>
              </div>
            ) : activeAnswerMode === 'interactive_bar' ? (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={status !== 'PLAYING' || barLocked || selectedBarCount <= 0}
                    onClick={() => {
                      Som.click();
                      triggerHaptic(8, reducedMotion);
                      setSelectedBarCount((c) => Math.max(0, c - 1));
                    }}
                    aria-label="Diminuir 1 segmento"
                    className="min-w-[48px] min-h-[48px] bg-[#334155] hover:bg-[#1e293b] text-white border-2 border-[#0f172a] font-pixel text-sm shadow-[0_3px_0_#0f172a] active:translate-y-0.5 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    -
                  </button>
                  <div className="min-w-[104px] min-h-[48px] px-3 bg-[#fdfbf7] border-2 border-[#44403c] flex items-center justify-center font-pixel text-[11px] sm:text-xs text-[#1c1917] tabular-nums text-center">
                    {activeStep.theme === 'matcha_bowl' &&
                    selectedBarCount === activeStep.denominator
                      ? `${selectedBarCount}/${activeStep.denominator} (1 int.)`
                      : `${selectedBarCount}/${activeStep.denominator}`}
                  </div>
                  <button
                    type="button"
                    disabled={
                      status !== 'PLAYING' ||
                      barLocked ||
                      selectedBarCount >= activeStep.denominator
                    }
                    onClick={() => {
                      Som.click();
                      triggerHaptic(8, reducedMotion);
                      setSelectedBarCount((c) => Math.min(activeStep.denominator, c + 1));
                    }}
                    aria-label="Adicionar 1 segmento"
                    className="min-w-[48px] min-h-[48px] bg-[#334155] hover:bg-[#1e293b] text-white border-2 border-[#0f172a] font-pixel text-sm shadow-[0_3px_0_#0f172a] active:translate-y-0.5 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  disabled={status !== 'PLAYING' || barLocked}
                  onClick={handleConfirmInteractiveBar}
                  className={`w-full sm:w-auto flex-1 min-h-[52px] px-5 border-2 font-pixel text-[10px] sm:text-xs transition-all ${
                    status === 'WON'
                      ? 'bg-[#047857] border-[#facc15] text-[#fde047]'
                      : barLocked
                      ? 'bg-[#7f1d1d] border-[#ef4444] text-[#fecaca] cursor-not-allowed'
                      : 'bg-[#15803d] hover:bg-[#166534] border-[#052e16] text-white shadow-[0_4px_0_#052e16] active:translate-y-0.5'
                  } ${barShaking ? 'anim-challenge-shake' : ''}`}
                >
                  {barLocked
                    ? 'AGUARDE 1s...'
                    : status === 'WON'
                    ? 'CONCLUÍDO ★'
                    : activeStep.theme === 'matcha_bowl'
                    ? 'CONFIRMAR MISTURA'
                    : 'CONFIRMAR FRAÇÃO'}
                </button>
              </div>
            ) : (
              <div className={`grid ${optionColsClass} gap-2.5 sm:gap-3`}>
                {activeStep.options.map((opt, idx) => {
                  const isLocked = Boolean(lockedOptionIndices[idx]);
                  const isShaking = shakingOptionIdx === idx;
                  const isWinningOpt =
                    (status === 'WON' || status === 'STEP_CLEARED') && opt.isCorrect;

                  let btnClass =
                    'bg-[#1e293b] hover:bg-[#334155] border-[#0f172a] text-[#fef3c7] shadow-[0_4px_0_#0f172a]';
                  if (isWinningOpt) {
                    btnClass =
                      'bg-[#047857] border-[#facc15] text-white shadow-[0_4px_0_#022c22] scale-[1.02]';
                  } else if (isLocked) {
                    btnClass =
                      'bg-[#991b1b] border-[#450a0a] text-[#fecaca] cursor-not-allowed shadow-[0_2px_0_#450a0a] translate-y-0.5';
                  } else if (status !== 'PLAYING') {
                    btnClass =
                      'bg-[#475569] border-[#334155] text-[#cbd5e1] opacity-55 cursor-default';
                  }

                  return (
                    <button
                      key={`${currentStepIdx}-${opt.label}-${idx}`}
                      type="button"
                      disabled={status !== 'PLAYING' || isLocked}
                      onClick={() => handleSelectOption(idx)}
                      className={`${
                        isBambooOptionCards ? 'min-h-[68px] px-3 py-2 gap-2.5' : 'min-h-[56px] px-3 py-2'
                      } border-2 font-pixel text-xs sm:text-sm flex items-center justify-center transition-all active:translate-y-0.5 ${btnClass} ${
                        isShaking ? 'anim-challenge-shake' : ''
                      }`}
                    >
                      {isBambooOptionCards && opt.numerator !== undefined && opt.denominator ? (
                        <div className="w-full flex items-center gap-2.5">
                          <div className="flex-1 min-w-0">
                            <VisualFraction
                              type="bar"
                              theme="bamboo"
                              numerator={opt.numerator}
                              denominator={opt.denominator}
                              compact
                            />
                          </div>
                          <div className="shrink-0 min-w-[44px] flex justify-center">
                            <FractionMathText
                              text={opt.label}
                              size="sm"
                              fractionClassName={
                                isLocked ? 'text-[#fecaca] font-black' : 'text-[#fde047] font-black'
                              }
                              highlightFractions={false}
                            />
                          </div>
                        </div>
                      ) : (
                        <FractionMathText
                          text={opt.label}
                          size="md"
                          fractionClassName={
                            isLocked ? 'text-[#fecaca] font-black' : 'text-[#fde047] font-black'
                          }
                          highlightFractions={false}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </section>
            </>
          )}
        </div>

        {/* Rodapé discreto */}
        <footer className="bg-[#e6cca3] border-t-2 border-[#78350f]/50 px-4 py-2 flex items-center justify-between font-pixel text-[8px] text-[#451a03]">
          <span>
            {isFocusedDrill
              ? `TREINO PROCEDURAL · ${activeConceptSpec.shortTitle.toUpperCase()}`
              : isTrainingMode
              ? 'MODO TREINO FOCADO · DIÁRIO DE MAESTRIA'
              : `PRÉMIO: ${challenge.trophyName}`}
          </span>
          <span>
            {status === 'WON'
              ? isFocusedDrill
                ? 'SÉRIE CONCLUÍDA ★'
                : isTrainingMode
                ? 'REGISTANDO PROGRESSO...'
                : 'SALVANDO TROFÉU...'
              : status === 'STEP_CLEARED'
              ? isFocusedDrill
                ? 'PRÓXIMA QUESTÃO...'
                : 'PRÓXIMA ETAPA...'
              : <span className="a11y-control-hint">[ESC] SAIR</span>}
          </span>
        </footer>
      </div>
    </div>
  );
};
