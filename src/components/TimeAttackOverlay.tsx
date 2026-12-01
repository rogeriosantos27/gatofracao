/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CLASSIC_DURATION_SEC,
  COMBO_TIME_BONUS_SEC,
  DAILY_QUESTION_COUNT,
  FEEDBACK_PAUSE_MS,
  TIME_ATTACK_TYPE_LABELS,
  TimeAttackAttemptRecord,
  TimeAttackMode,
  TimeAttackQuestion,
  TimeAttackRunSummary,
  computeQuestionPoints,
  generateDailyTimeAttackSequence,
  generateNextTimeAttackQuestion,
  getComboMultiplier,
  getLocalDateKey,
  isTimeBonusCombo,
  summarizeTimeAttackRun,
} from '../timeAttackEngine';
import { Som } from '../sound';
import { useGameState } from '../useGameState';
import {
  AudioSoundIcon,
  CheckSealIcon,
  ChronometerIcon,
  CloseCrossIcon,
  GoldenSparkleIcon,
  PlayArrowIcon,
  TrophyChaliceIcon,
} from './GameIcons';
import { VisualFraction } from './VisualFraction';

interface TimeAttackOverlayProps {
  onClose: () => void;
}

type OverlayPhase = 'LOBBY' | 'PLAYING' | 'RESULTS';

interface FeedbackBannerState {
  isCorrect: boolean;
  chosenIndex: number;
  correctIndex: number;
  explanation: string;
  pointsDelta: number;
}

function formatDurationMs(ms: number): string {
  const safeMs = Math.max(0, Math.round(ms));
  const totalTenths = Math.floor(safeMs / 100);
  const tenths = totalTenths % 10;
  const totalSec = Math.floor(totalTenths / 10);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}

export const TimeAttackOverlay: React.FC<TimeAttackOverlayProps> = ({ onClose }) => {
  const { settings, timeAttackStats, recordTimeAttackRun, toggleMute } = useGameState();
  const { reducedMotion, highContrastUI, largeText } = settings.accessibility;
  const soundMuted = settings.audio.muted;

  const todayKey = useMemo(() => getLocalDateKey(), []);
  const isDailyDoneToday = timeAttackStats.dailyChallengeLastCompletedDate === todayKey;

  const [phase, setPhase] = useState<OverlayPhase>('LOBBY');
  const [selectedMode, setSelectedMode] = useState<TimeAttackMode>('CLASSIC_60S');
  const [isCalmMode, setIsCalmMode] = useState(false);

  // Gameplay state
  const [currentQuestion, setCurrentQuestion] = useState<TimeAttackQuestion | null>(null);
  const [dailySequence, setDailySequence] = useState<TimeAttackQuestion[]>([]);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [attempts, setAttempts] = useState<TimeAttackAttemptRecord[]>([]);
  const [timeLeftMs, setTimeLeftMs] = useState(CLASSIC_DURATION_SEC * 1000);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [feedback, setFeedback] = useState<FeedbackBannerState | null>(null);
  const [bonusPulseId, setBonusPulseId] = useState<number>(0);
  const [showTimeBonusBadge, setShowTimeBonusBadge] = useState(false);

  // Results state
  const [runSummary, setRunSummary] = useState<TimeAttackRunSummary | null>(null);
  const [recordFlags, setRecordFlags] = useState<{
    isNewBestScore: boolean;
    isNewDailyBest: boolean;
  }>({ isNewBestScore: false, isNewDailyBest: false });

  // Refs for accurate timer & cleanup
  const phaseRef = useRef<OverlayPhase>(phase);
  phaseRef.current = phase;
  const recentKeysRef = useRef<string[]>([]);
  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bonusBadgeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastTickSecRef = useRef<number | null>(null);
  const runFinishedRef = useRef<boolean>(false);

  // Mutable live refs for timer completion
  const liveScoreRef = useRef(0);
  const liveComboRef = useRef(0);
  const liveMaxComboRef = useRef(0);
  const liveAttemptsRef = useRef<TimeAttackAttemptRecord[]>([]);
  const liveElapsedRef = useRef(0);
  const liveQuestionIdxRef = useRef(0);

  const clearTimers = useCallback(() => {
    if (feedbackTimerRef.current) {
      clearTimeout(feedbackTimerRef.current);
      feedbackTimerRef.current = null;
    }
    if (bonusBadgeTimerRef.current) {
      clearTimeout(bonusBadgeTimerRef.current);
      bonusBadgeTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearTimers();
    };
  }, [clearTimers]);

  const finishRun = useCallback(
    (completed: boolean) => {
      if (runFinishedRef.current) return;
      runFinishedRef.current = true;
      clearTimers();

      const finalScore = liveScoreRef.current;
      const finalMaxCombo = liveMaxComboRef.current;
      const finalElapsed = liveElapsedRef.current;
      const finalAttempts = liveAttemptsRef.current;

      const summary = summarizeTimeAttackRun({
        score: finalScore,
        maxCombo: finalMaxCombo,
        elapsedMs: finalElapsed,
        attempts: finalAttempts,
      });

      const flags =
        finalAttempts.length > 0
          ? recordTimeAttackRun({
              mode: selectedMode,
              score: summary.score,
              maxCombo: summary.maxCombo,
              elapsedMs: summary.elapsedMs,
              completed,
              dateKey: todayKey,
              isCalmMode,
            })
          : { isNewBestScore: false, isNewDailyBest: false };

      if (flags.isNewBestScore || flags.isNewDailyBest) {
        Som.timeAttackNewRecordFanfare();
      } else if (finalAttempts.length > 0) {
        Som.drillSeriesComplete();
      }

      setRunSummary(summary);
      setRecordFlags(flags);
      setFeedback(null);
      setPhase('RESULTS');
    },
    [clearTimers, isCalmMode, recordTimeAttackRun, selectedMode, todayKey]
  );

  const startRun = useCallback(
    (modeToStart: TimeAttackMode = selectedMode) => {
      clearTimers();
      runFinishedRef.current = false;
      recentKeysRef.current = [];
      lastTickSecRef.current = null;

      liveScoreRef.current = 0;
      liveComboRef.current = 0;
      liveMaxComboRef.current = 0;
      liveAttemptsRef.current = [];
      liveElapsedRef.current = 0;
      liveQuestionIdxRef.current = 0;

      setScore(0);
      setCombo(0);
      setMaxCombo(0);
      setAttempts([]);
      setElapsedMs(0);
      setTimeLeftMs(CLASSIC_DURATION_SEC * 1000);
      setFeedback(null);
      setShowTimeBonusBadge(false);
      setRunSummary(null);
      setRecordFlags({ isNewBestScore: false, isNewDailyBest: false });

      if (modeToStart === 'DAILY_15') {
        const seq = generateDailyTimeAttackSequence(todayKey);
        setDailySequence(seq);
        setQuestionIndex(0);
        setCurrentQuestion(seq[0] ?? null);
      } else {
        setDailySequence([]);
        const firstQ = generateNextTimeAttackQuestion({
          streak: 0,
          questionIndex: 0,
          recentKeys: [],
        });
        recentKeysRef.current = [firstQ.dedupeKey];
        setQuestionIndex(0);
        setCurrentQuestion(firstQ);
      }

      Som.click();
      setPhase('PLAYING');
    },
    [clearTimers, selectedMode, todayKey]
  );

  // Timer loop (250ms UI cadence to keep controls responsive without React churn)
  useEffect(() => {
    if (phase !== 'PLAYING') return;

    let lastTimestamp = performance.now();
    const interval = window.setInterval(() => {
      if (runFinishedRef.current) return;
      const now = performance.now();
      const delta = Math.max(0, Math.min(500, now - lastTimestamp));
      lastTimestamp = now;

      liveElapsedRef.current += delta;
      if (selectedMode === 'DAILY_15' && !isCalmMode) {
        setElapsedMs(liveElapsedRef.current);
      }

      if (selectedMode === 'CLASSIC_60S' && !isCalmMode) {
        setTimeLeftMs((prev) => {
          const next = Math.max(0, prev - delta);
          const secLeft = Math.ceil(next / 1000);
          if (secLeft >= 1 && secLeft <= 5 && secLeft !== lastTickSecRef.current) {
            lastTickSecRef.current = secLeft;
            Som.timeAttackCountdownTick(secLeft);
          }
          if (next <= 0) {
            window.setTimeout(() => finishRun(true), 0);
          }
          return next;
        });
      }
    }, 250);

    return () => window.clearInterval(interval);
  }, [finishRun, isCalmMode, phase, selectedMode]);

  const advanceToNextQuestion = useCallback(
    (nextStreak: number, nextIdx: number) => {
      if (runFinishedRef.current) return;
      if (selectedMode === 'DAILY_15') {
        if (nextIdx >= dailySequence.length) {
          finishRun(true);
          return;
        }
        liveQuestionIdxRef.current = nextIdx;
        setQuestionIndex(nextIdx);
        setCurrentQuestion(dailySequence[nextIdx]);
      } else {
        const nextQ = generateNextTimeAttackQuestion({
          streak: nextStreak,
          questionIndex: nextIdx,
          recentKeys: recentKeysRef.current,
        });
        recentKeysRef.current = [...recentKeysRef.current.slice(-5), nextQ.dedupeKey];
        liveQuestionIdxRef.current = nextIdx;
        setQuestionIndex(nextIdx);
        setCurrentQuestion(nextQ);
      }
      setFeedback(null);
    },
    [dailySequence, finishRun, selectedMode]
  );

  const handleSelectOption = useCallback(
    (chosenIndex: number) => {
      if (phase !== 'PLAYING' || !currentQuestion || feedback !== null || runFinishedRef.current) {
        return;
      }
      if (chosenIndex < 0 || chosenIndex >= currentQuestion.options.length) {
        return;
      }

      const isCorrect = chosenIndex === currentQuestion.correctIndex;
      const nextAttempts: TimeAttackAttemptRecord[] = [
        ...liveAttemptsRef.current,
        { questionType: currentQuestion.type, isCorrect },
      ];
      liveAttemptsRef.current = nextAttempts;
      setAttempts(nextAttempts);

      const nextIdx = liveQuestionIdxRef.current + 1;

      if (isCorrect) {
        const nextCombo = liveComboRef.current + 1;
        const nextMaxCombo = Math.max(liveMaxComboRef.current, nextCombo);
        const pts = computeQuestionPoints(currentQuestion.basePoints, nextCombo);
        const nextScore = liveScoreRef.current + pts;

        liveComboRef.current = nextCombo;
        liveMaxComboRef.current = nextMaxCombo;
        liveScoreRef.current = nextScore;

        setCombo(nextCombo);
        setMaxCombo(nextMaxCombo);
        setScore(nextScore);

        Som.timeAttackComboNote(nextCombo);

        if (selectedMode === 'CLASSIC_60S' && !isCalmMode && isTimeBonusCombo(nextCombo)) {
          setTimeLeftMs((prev) =>
            Math.min(CLASSIC_DURATION_SEC * 1000, prev + COMBO_TIME_BONUS_SEC * 1000)
          );
          lastTickSecRef.current = null;
          setBonusPulseId((n) => n + 1);
          setShowTimeBonusBadge(true);
          Som.timeAttackTimeBonus();
          if (bonusBadgeTimerRef.current) clearTimeout(bonusBadgeTimerRef.current);
          bonusBadgeTimerRef.current = setTimeout(() => {
            setShowTimeBonusBadge(false);
          }, 1250);
        }

        if (selectedMode === 'DAILY_15' && nextIdx >= dailySequence.length) {
          finishRun(true);
          return;
        }

        advanceToNextQuestion(nextCombo, nextIdx);
      } else {
        liveComboRef.current = 0;
        setCombo(0);
        Som.timeAttackSoftError();

        setFeedback({
          isCorrect: false,
          chosenIndex,
          correctIndex: currentQuestion.correctIndex,
          explanation: currentQuestion.explanation,
          pointsDelta: 0,
        });

        feedbackTimerRef.current = setTimeout(() => {
          advanceToNextQuestion(0, nextIdx);
        }, FEEDBACK_PAUSE_MS);
      }
    },
    [
      advanceToNextQuestion,
      currentQuestion,
      dailySequence.length,
      feedback,
      finishRun,
      isCalmMode,
      phase,
      selectedMode,
    ]
  );

  // Keyboard shortcuts during gameplay (1-4, A-D, <, =, >)
  useEffect(() => {
    if (phase !== 'PLAYING' || !currentQuestion) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const key = e.key.toLowerCase();

      if (currentQuestion.inputKind === 'COMPARE_3') {
        if (key === '<' || key === ',' || key === 'arrowleft' || key === '1' || key === 'a') {
          e.preventDefault();
          handleSelectOption(0);
        } else if (key === '=' || key === '2' || key === 'b' || key === 'arrowdown') {
          e.preventDefault();
          handleSelectOption(1);
        } else if (key === '>' || key === '.' || key === 'arrowright' || key === '3' || key === 'c') {
          e.preventDefault();
          handleSelectOption(2);
        }
        return;
      }

      if (key === '1' || key === 'a') {
        e.preventDefault();
        handleSelectOption(0);
      } else if (key === '2' || key === 'b') {
        e.preventDefault();
        handleSelectOption(1);
      } else if (key === '3' || key === 'c') {
        e.preventDefault();
        handleSelectOption(2);
      } else if (key === '4' || key === 'd') {
        e.preventDefault();
        handleSelectOption(3);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentQuestion, handleSelectOption, phase]);

  const multiplier = getComboMultiplier(combo);
  const timeLeftSec = Math.ceil(timeLeftMs / 1000);
  const timerPct = Math.max(0, Math.min(100, (timeLeftMs / (CLASSIC_DURATION_SEC * 1000)) * 100));
  const timerUrgent = selectedMode === 'CLASSIC_60S' && !isCalmMode && timeLeftSec <= 5;
  const timerWarn =
    selectedMode === 'CLASSIC_60S' && !isCalmMode && timeLeftSec > 5 && timeLeftSec <= 15;

  const frameClass = highContrastUI
    ? 'bg-neutral-950 border-4 border-white text-white'
    : 'game-frame-wood text-[#1c140d]';
  const paperClass = highContrastUI
    ? 'bg-neutral-900 border-2 border-white text-white'
    : 'bg-[#fdfbf7] border-3 border-[#451a03] text-[#1c140d]';
  const subPaperClass = highContrastUI
    ? 'bg-black border-2 border-neutral-500 text-white'
    : 'bg-[#f5ebd6] border-2 border-[#d6c29d] text-[#1c140d]';

  return (
    <div
      className="fixed inset-0 z-[55] flex items-center justify-center bg-slate-950/90 p-1.5 sm:p-4 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Modo Contrarrelógio de Frações"
      data-testid="time-attack-overlay"
      data-phase={phase.toLowerCase()}
    >
      <div
        className={`w-full max-w-4xl max-h-[96vh] ${frameClass} shadow-[0_24px_60px_rgba(0,0,0,0.92)] flex flex-col overflow-hidden`}
      >
        {/* Cabeçalho 16-bits */}
        <header
          className={`px-3 sm:px-5 py-2.5 flex items-center justify-between gap-2 border-b-4 shrink-0 ${
            highContrastUI
              ? 'bg-black border-white text-white'
              : 'bg-[#1e1b18] border-[#78350f] text-amber-100'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 bg-amber-500/20 border-2 border-amber-400 flex items-center justify-center shrink-0">
              <ChronometerIcon size={20} className="text-amber-300" />
            </div>
            <div className="min-w-0">
              <h2 className="font-pixel text-[11px] sm:text-xs text-amber-300 uppercase tracking-wider truncate">
                Modo Contrarrelógio
              </h2>
              <p className="font-dialogue text-xs text-amber-100/80 truncate">
                {phase === 'LOBBY'
                  ? 'Fluência rápida de frações, combos e recordes pessoais'
                  : phase === 'RESULTS'
                  ? 'Resumo da partida e estatísticas por categoria'
                  : selectedMode === 'DAILY_15'
                  ? `Desafio Diário (${todayKey}) · ${questionIndex + 1}/${DAILY_QUESTION_COUNT}`
                  : isCalmMode
                  ? 'Modo Calmo · Treino sem cronómetro'
                  : 'Corrida 60s · Resposta rápida e combos'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                Som.click();
                toggleMute();
              }}
              aria-label={soundMuted ? 'Ativar áudio' : 'Silenciar áudio'}
              className="min-w-[44px] min-h-[44px] px-2.5 border-2 border-amber-500/70 bg-slate-900/90 hover:bg-slate-800 text-amber-200 flex items-center justify-center cursor-pointer"
            >
              <AudioSoundIcon
                muted={soundMuted}
                size={16}
                className={soundMuted ? 'text-rose-300' : 'text-amber-300'}
              />
            </button>

            <button
              type="button"
              onClick={() => {
                Som.click();
                clearTimers();
                onClose();
              }}
              aria-label="Voltar à Ilha"
              className="min-w-[44px] min-h-[44px] px-3 border-2 border-amber-400 bg-rose-900/90 hover:bg-rose-800 text-white font-pixel text-[9px] uppercase flex items-center gap-1.5 cursor-pointer"
            >
              <CloseCrossIcon size={13} />
              <span className="hidden sm:inline">Voltar à Ilha</span>
            </button>
          </div>
        </header>

        {/* Corpo rolável interno */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-5 bg-[#efe2c4] dark:bg-transparent" style={highContrastUI ? { backgroundColor: '#09090b' } : undefined}>
          {/* ================= FASE 1: LOBBY ================= */}
          {phase === 'LOBBY' && (
            <div className="flex flex-col gap-4">
              {/* Seleção de formato */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    Som.click();
                    setSelectedMode('CLASSIC_60S');
                  }}
                  aria-pressed={selectedMode === 'CLASSIC_60S'}
                  className={`min-h-[112px] p-4 text-left border-3 transition-transform active:translate-y-0.5 cursor-pointer flex flex-col justify-between gap-2 shadow-[4px_4px_0_#1c140d] ${
                    selectedMode === 'CLASSIC_60S'
                      ? highContrastUI
                        ? 'bg-emerald-950 border-yellow-300 text-white'
                        : 'bg-[#ecfdf5] border-[#047857] text-[#064e3b]'
                      : paperClass
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 w-full">
                    <span className="font-dialogue font-extrabold text-base sm:text-lg">
                      Corrida 60s (Clássico)
                    </span>
                    <span
                      className={`font-pixel text-[8px] px-2 py-0.5 border ${
                        selectedMode === 'CLASSIC_60S'
                          ? 'bg-[#10b981] text-white border-[#064e3b]'
                          : 'bg-amber-100 text-amber-950 border-amber-700'
                      }`}
                    >
                      {selectedMode === 'CLASSIC_60S' ? 'SELECIONADO' : 'ARCADE'}
                    </span>
                  </div>
                  <p className={`font-dialogue ${largeText ? 'text-base' : 'text-sm'} opacity-90`}>
                    Responda o máximo de frações em 60 segundos. Cada 5 acertos seguidos concede{' '}
                    <strong>+3s de bónus</strong>!
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    Som.click();
                    setSelectedMode('DAILY_15');
                  }}
                  aria-pressed={selectedMode === 'DAILY_15'}
                  className={`min-h-[112px] p-4 text-left border-3 transition-transform active:translate-y-0.5 cursor-pointer flex flex-col justify-between gap-2 shadow-[4px_4px_0_#1c140d] ${
                    selectedMode === 'DAILY_15'
                      ? highContrastUI
                        ? 'bg-amber-950 border-yellow-300 text-white'
                        : 'bg-[#fffbeb] border-[#b45309] text-[#451a03]'
                      : paperClass
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 w-full">
                    <span className="font-dialogue font-extrabold text-base sm:text-lg">
                      Desafio Diário (15)
                    </span>
                    <span
                      className={`font-pixel text-[8px] px-2 py-0.5 border inline-flex items-center gap-1 ${
                        isDailyDoneToday
                          ? 'bg-emerald-600 text-white border-emerald-900'
                          : selectedMode === 'DAILY_15'
                          ? 'bg-[#f59e0b] text-[#1c140d] border-[#451a03]'
                          : 'bg-amber-100 text-amber-950 border-amber-700'
                      }`}
                    >
                      {isDailyDoneToday && <CheckSealIcon size={10} />}
                      {isDailyDoneToday ? 'CONCLUÍDO HOJE' : todayKey}
                    </span>
                  </div>
                  <p className={`font-dialogue ${largeText ? 'text-base' : 'text-sm'} opacity-90`}>
                    Sequência fixa de 15 questões para o dia {todayKey}. Complete todas no menor tempo possível!
                  </p>
                </button>
              </div>

              {/* Opção Modo Calmo + Recordes Pessoais */}
              <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.4fr] gap-3 items-stretch">
                <div className={`${paperClass} p-3.5 shadow-[4px_4px_0_#1c140d] flex flex-col justify-between gap-3`}>
                  <div>
                    <h3 className="font-dialogue font-extrabold text-sm sm:text-base mb-1">
                      Acessibilidade de Ritmo
                    </h3>
                    <p className={`font-dialogue ${largeText ? 'text-sm' : 'text-xs'} opacity-85`}>
                      Prefere praticar combinações e combos sem contagem regressiva? Ative o modo sem cronómetro.
                    </p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={isCalmMode}
                    onClick={() => {
                      Som.click();
                      setIsCalmMode((prev) => !prev);
                    }}
                    className={`min-h-[48px] w-full px-3 py-2 border-2 font-dialogue font-bold text-sm flex items-center justify-between gap-2 cursor-pointer ${
                      isCalmMode
                        ? highContrastUI
                          ? 'bg-teal-400 text-black border-white'
                          : 'bg-[#0f766e] text-white border-[#134e4a]'
                        : highContrastUI
                        ? 'bg-black text-white border-white'
                        : 'bg-[#f5ebd6] text-[#451a03] border-[#78350f]'
                    }`}
                  >
                    <span>Modo Calmo (Sem Cronómetro)</span>
                    <span className="font-pixel text-[8.5px] px-2 py-0.5 bg-black/20 border border-current tabular-nums">
                      {isCalmMode ? 'ATIVADO' : 'DESATIVADO'}
                    </span>
                  </button>
                </div>

                <div className={`${paperClass} p-3.5 shadow-[4px_4px_0_#1c140d] flex flex-col justify-between gap-2.5`}>
                  <div className="flex items-center justify-between">
                    <h3 className="font-pixel text-[10px] uppercase tracking-wider flex items-center gap-1.5">
                      <TrophyChaliceIcon size={14} className="text-amber-500" />
                      <span>Recordes Pessoais</span>
                    </h3>
                    <span className="font-pixel text-[8px] opacity-75">
                      {isCalmMode ? 'Modo Calmo não altera recordes de tempo' : 'Válido para recorde'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 tabular-nums">
                    <div className={`${subPaperClass} p-2 text-center`}>
                      <div className="font-pixel text-[8px] opacity-75 uppercase">Melhor Pontuação</div>
                      <div className="font-pixel text-sm mt-1" data-testid="ta-best-score">
                        {timeAttackStats.bestScore}
                      </div>
                    </div>
                    <div className={`${subPaperClass} p-2 text-center`}>
                      <div className="font-pixel text-[8px] opacity-75 uppercase">Maior Combo</div>
                      <div className="font-pixel text-sm mt-1" data-testid="ta-best-combo">
                        {timeAttackStats.bestCombo}
                      </div>
                    </div>
                    <div className={`${subPaperClass} p-2 text-center`}>
                      <div className="font-pixel text-[8px] opacity-75 uppercase">Partidas</div>
                      <div className="font-pixel text-sm mt-1" data-testid="ta-total-runs">
                        {timeAttackStats.totalRuns}
                      </div>
                    </div>
                    <div className={`${subPaperClass} p-2 text-center`}>
                      <div className="font-pixel text-[8px] opacity-75 uppercase">Melhor Diário</div>
                      <div className="font-pixel text-sm mt-1" data-testid="ta-daily-best-time">
                        {timeAttackStats.dailyChallengeBestTimeMs !== null
                          ? formatDurationMs(timeAttackStats.dailyChallengeBestTimeMs)
                          : '--:--'}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Dicas rápidas de multiplicador + CTA */}
              <div className={`${subPaperClass} p-3 flex flex-col sm:flex-row items-center justify-between gap-3`}>
                <div className={`font-dialogue ${largeText ? 'text-sm' : 'text-xs'} space-y-0.5`}>
                  <div>
                    <strong>Multiplicadores de Combo:</strong> 3 acertos = <strong>1.5×</strong> · 6 acertos ={' '}
                    <strong>2×</strong> · 10 acertos = <strong>3×</strong>
                  </div>
                  <div>
                    <strong>Controlos:</strong> Clique/toque nos botões ou use as teclas{' '}
                    <strong>1–4</strong>, <strong>A–D</strong> ou <strong>&lt; = &gt;</strong>.
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => startRun(selectedMode)}
                  className={`min-h-[52px] min-w-[210px] w-full sm:w-auto px-6 py-3 border-3 font-pixel text-xs uppercase flex items-center justify-center gap-2 cursor-pointer shadow-[4px_4px_0_#1c140d] active:translate-y-0.5 ${
                    highContrastUI
                      ? 'bg-yellow-300 text-black border-white hover:bg-yellow-200'
                      : 'bg-[#10b981] hover:bg-[#059669] text-white border-[#064e3b]'
                  }`}
                >
                  <PlayArrowIcon size={14} className="fill-current" />
                  <span>Começar Agora</span>
                </button>
              </div>
            </div>
          )}

          {/* ================= FASE 2: PARTIDA EM CURSO ================= */}
          {phase === 'PLAYING' && currentQuestion && (
            <div className="flex flex-col gap-3">
              {/* HUD da partida: Pontuação, Combo/Multiplicador e Barra de Tempo */}
              <div className={`${paperClass} p-3 shadow-[4px_4px_0_#1c140d] flex flex-col gap-2.5`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
                    <div className="px-2.5 py-1 bg-[#1e1b18] text-amber-300 border-2 border-[#78350f] font-pixel text-[10px] sm:text-xs tabular-nums">
                      PONTOS: <span data-testid="ta-live-score">{score}</span>
                    </div>

                    <div
                      className={`px-2.5 py-1 border-2 font-pixel text-[10px] sm:text-xs tabular-nums flex items-center gap-1.5 ${
                        combo >= 6
                          ? 'bg-amber-400 text-[#1c140d] border-[#78350f]'
                          : combo >= 3
                          ? 'bg-emerald-600 text-white border-[#064e3b]'
                          : highContrastUI
                          ? 'bg-black text-white border-white'
                          : 'bg-[#f5ebd6] text-[#451a03] border-[#78350f]'
                      }`}
                    >
                      <span>
                        COMBO <span data-testid="ta-live-combo">{combo}</span>
                      </span>
                      <span className="px-1.5 py-0.5 bg-black/20 border border-current text-[9px]" data-testid="ta-live-multiplier">
                        {multiplier}×
                      </span>
                    </div>

                    {showTimeBonusBadge && (
                      <div
                        key={bonusPulseId}
                        data-testid="ta-time-bonus-pill"
                        className={`px-2.5 py-1 bg-emerald-500 text-white border-2 border-[#064e3b] font-pixel text-[10px] ${
                          !reducedMotion ? 'animate-bounce' : ''
                        }`}
                      >
                        +{COMBO_TIME_BONUS_SEC}s!
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {selectedMode === 'CLASSIC_60S' && isCalmMode ? (
                      <button
                        type="button"
                        onClick={() => finishRun(true)}
                        className="min-h-[44px] px-3 border-2 border-[#78350f] bg-amber-300 hover:bg-amber-200 text-[#1c140d] font-pixel text-[9px] uppercase cursor-pointer"
                      >
                        Concluir Treino
                      </button>
                    ) : selectedMode === 'CLASSIC_60S' ? (
                      <div
                        data-testid="ta-timer-readout"
                        className={`px-3 py-1 border-2 font-pixel text-xs sm:text-sm tabular-nums ${
                          timerUrgent
                            ? 'bg-rose-600 text-white border-rose-950'
                            : timerWarn
                            ? 'bg-amber-400 text-[#1c140d] border-[#78350f]'
                            : 'bg-emerald-600 text-white border-[#064e3b]'
                        }`}
                      >
                        {timeLeftSec}s
                      </div>
                    ) : (
                      <div
                        data-testid="ta-daily-progress"
                        className="px-3 py-1 border-2 border-[#78350f] bg-[#f5ebd6] text-[#1c140d] font-pixel text-[10px] sm:text-xs tabular-nums"
                      >
                        {questionIndex + 1}/{DAILY_QUESTION_COUNT} · {formatDurationMs(elapsedMs)}
                      </div>
                    )}
                  </div>
                </div>

                {/* Barra de tempo / progresso */}
                {selectedMode === 'CLASSIC_60S' && !isCalmMode ? (
                  <div
                    className="w-full h-3.5 bg-[#292524] border-2 border-[#1c140d] overflow-hidden"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={CLASSIC_DURATION_SEC}
                    aria-valuenow={timeLeftSec}
                    aria-label="Tempo restante"
                  >
                    <div
                      data-testid="ta-timer-bar"
                      data-urgency={timerUrgent ? 'critical' : timerWarn ? 'warning' : 'normal'}
                      className={`h-full transition-[width,background-color] duration-100 ${
                        timerUrgent
                          ? `bg-rose-500 ${!reducedMotion ? 'animate-pulse' : ''}`
                          : timerWarn
                          ? 'bg-amber-400'
                          : 'bg-emerald-500'
                      }`}
                      style={{ width: `${timerPct}%` }}
                    />
                  </div>
                ) : selectedMode === 'DAILY_15' ? (
                  <div className="w-full h-3 bg-[#292524] border-2 border-[#1c140d] overflow-hidden">
                    <div
                      className="h-full bg-amber-400 transition-all duration-200"
                      style={{
                        width: `${Math.round(((questionIndex + 1) / DAILY_QUESTION_COUNT) * 100)}%`,
                      }}
                    />
                  </div>
                ) : (
                  <div className="w-full px-3 py-1 bg-teal-900/15 border border-teal-700/40 font-pixel text-[8.5px] text-teal-900 uppercase text-center">
                    Modo Calmo ativo · Questão #{questionIndex + 1} · Sem pressão de tempo
                  </div>
                )}
              </div>

              {/* Cartão Visual do Desafio */}
              <div className={`${paperClass} p-3.5 sm:p-5 shadow-[4px_4px_0_#1c140d] flex flex-col gap-3`}>
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span
                    data-testid="ta-question-type"
                    className="font-pixel text-[8.5px] uppercase tracking-wider px-2 py-0.5 bg-[#78350f] text-amber-100"
                  >
                    {TIME_ATTACK_TYPE_LABELS[currentQuestion.type]}
                  </span>
                  <span className="font-pixel text-[8.5px] opacity-75 tabular-nums">
                    Base: {currentQuestion.basePoints} pts × {multiplier}
                  </span>
                </div>

                <h3
                  className={`font-dialogue font-bold ${
                    largeText ? 'text-xl sm:text-2xl' : 'text-lg sm:text-xl'
                  } text-center leading-snug`}
                >
                  {currentQuestion.prompt}
                </h3>

                {/* Área Visual */}
                <div
                  className={`${subPaperClass} p-3 sm:p-4 min-h-[150px] flex items-center justify-center`}
                  data-testid="ta-visual-stage"
                >
                  {currentQuestion.visual.kind === 'fraction' && (
                    <VisualFraction
                      type={currentQuestion.visual.model}
                      numerator={currentQuestion.visual.num}
                      denominator={currentQuestion.visual.den}
                      theme={
                        currentQuestion.visual.model === 'circle' ? 'sun_dial' : 'bamboo_sprout'
                      }
                      compact
                      hideReadout
                    />
                  )}

                  {currentQuestion.visual.kind === 'equivalence_target' && (
                    <div className="flex flex-col sm:flex-row items-center justify-center gap-4 w-full max-w-xl">
                      <div className="px-5 py-3 bg-[#fdfbf7] border-3 border-[#451a03] text-[#1c140d] shadow-[3px_3px_0_#1c140d] text-center shrink-0">
                        <div className="font-pixel text-[8px] uppercase text-[#78350f] mb-1">
                          Alvo
                        </div>
                        <div className="font-pixel text-2xl sm:text-3xl tabular-nums">
                          {currentQuestion.visual.num}/{currentQuestion.visual.den}
                        </div>
                      </div>
                      <div className="flex-1 w-full max-w-sm">
                        <VisualFraction
                          type="bar"
                          numerator={currentQuestion.visual.num}
                          denominator={currentQuestion.visual.den}
                          theme="bamboo_sprout"
                          compact
                          hideReadout
                        />
                      </div>
                    </div>
                  )}

                  {currentQuestion.visual.kind === 'comparison_pair' && (
                    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-4 w-full max-w-xl">
                      <div className="bg-[#fdfbf7] border-2 border-[#451a03] p-2.5 sm:p-3 text-center text-[#1c140d]">
                        <div className="font-pixel text-lg sm:text-2xl tabular-nums mb-2">
                          {currentQuestion.visual.leftNum}/{currentQuestion.visual.leftDen}
                        </div>
                        <VisualFraction
                          type="bar"
                          numerator={currentQuestion.visual.leftNum}
                          denominator={currentQuestion.visual.leftDen}
                          theme="bamboo_sprout"
                          compact
                          hideReadout
                        />
                      </div>

                      <div className="w-12 h-12 sm:w-14 sm:h-14 border-3 border-[#451a03] bg-amber-300 text-[#1c140d] flex items-center justify-center font-pixel text-xl sm:text-2xl">
                        {feedback ? currentQuestion.options[currentQuestion.correctIndex] : '?'}
                      </div>

                      <div className="bg-[#fdfbf7] border-2 border-[#451a03] p-2.5 sm:p-3 text-center text-[#1c140d]">
                        <div className="font-pixel text-lg sm:text-2xl tabular-nums mb-2">
                          {currentQuestion.visual.rightNum}/{currentQuestion.visual.rightDen}
                        </div>
                        <VisualFraction
                          type="bar"
                          numerator={currentQuestion.visual.rightNum}
                          denominator={currentQuestion.visual.rightDen}
                          theme="wood_plank"
                          compact
                          hideReadout
                        />
                      </div>
                    </div>
                  )}

                  {currentQuestion.visual.kind === 'operation_bar' && (() => {
                    const { numA, numB, den, op } = currentQuestion.visual;
                    return (
                      <div className="flex flex-col items-center gap-3 w-full max-w-md">
                        <div className="font-pixel text-lg sm:text-2xl tabular-nums bg-[#fdfbf7] border-2 border-[#451a03] text-[#1c140d] px-4 py-2">
                          {numA}/{den} {op} {numB}/{den} = ?
                        </div>
                        <div
                          className="w-full bg-[#292524] p-2 border-3 border-[#1c140d] grid gap-1.5"
                          style={{ gridTemplateColumns: `repeat(${den}, minmax(0, 1fr))` }}
                          role="img"
                          aria-label={`Barra com ${den} partes para a operação ${numA}/${den} ${op} ${numB}/${den}`}
                        >
                          {Array.from({ length: den }).map((_, i) => {
                            let bg = '#e7e5e4';
                            if (op === '+') {
                              if (i < numA) bg = '#10b981';
                              else if (i < numA + numB) bg = '#f59e0b';
                            } else {
                              if (i < numA - numB) bg = '#10b981';
                              else if (i < numA) bg = '#fb7185';
                            }
                            return (
                              <div
                                key={i}
                                className="h-9 border-2 border-[#1c140d] flex items-center justify-center font-pixel text-[8px] text-[#1c140d]"
                                style={{ backgroundColor: bg }}
                              >
                                {op === '-' && i >= numA - numB && i < numA ? '−' : i + 1}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })()}

                  {currentQuestion.visual.kind === 'quantity_set' && (
                    <div className="w-full max-w-xl flex flex-col items-center gap-2">
                      <VisualFraction
                        type="set"
                        numerator={currentQuestion.visual.num}
                        denominator={currentQuestion.visual.den}
                        setTotalItems={currentQuestion.visual.totalItems}
                        setItemVariant="yuzu"
                        compact
                        hideReadout
                      />
                    </div>
                  )}
                </div>

                {/* Feedback educativo breve em caso de erro (900ms) */}
                {feedback && (
                  <div
                    role="status"
                    data-testid="ta-error-feedback"
                    className="p-2.5 bg-rose-950/90 border-2 border-rose-400 text-rose-100 font-dialogue text-sm text-center"
                  >
                    <strong>Quase!</strong> {feedback.explanation}
                  </div>
                )}

                {/* Alternativas (>= 48x48px) */}
                <div
                  className={
                    currentQuestion.inputKind === 'COMPARE_3'
                      ? 'grid grid-cols-3 gap-3 max-w-md mx-auto w-full'
                      : 'grid grid-cols-2 sm:grid-cols-4 gap-2.5 w-full'
                  }
                >
                  {currentQuestion.options.map((opt, idx) => {
                    const isChosenWrong =
                      feedback !== null &&
                      feedback.chosenIndex === idx &&
                      idx !== feedback.correctIndex;
                    const isRevealedCorrect =
                      feedback !== null && idx === feedback.correctIndex;
                    const keyLabel =
                      currentQuestion.inputKind === 'COMPARE_3'
                        ? String(idx + 1)
                        : `${idx + 1}`;

                    return (
                      <button
                        key={`${currentQuestion.id}-opt-${idx}`}
                        type="button"
                        disabled={feedback !== null}
                        data-testid={`ta-option-${idx}`}
                        onClick={() => handleSelectOption(idx)}
                        className={`min-h-[56px] min-w-[56px] px-3 py-2.5 border-3 font-pixel text-base sm:text-lg tabular-nums flex items-center justify-center gap-2 transition-transform active:translate-y-0.5 cursor-pointer shadow-[3px_3px_0_#1c140d] ${
                          isRevealedCorrect
                            ? 'bg-emerald-600 text-white border-emerald-950'
                            : isChosenWrong
                            ? 'bg-rose-600 text-white border-rose-950'
                            : highContrastUI
                            ? 'bg-neutral-900 hover:bg-neutral-800 text-yellow-300 border-white'
                            : 'bg-[#fdfbf7] hover:bg-[#fef3c7] text-[#1c140d] border-[#451a03]'
                        } ${feedback !== null ? 'cursor-default' : ''}`}
                      >
                        <span className="text-[9px] px-1.5 py-0.5 bg-black/15 border border-current/40 shrink-0">
                          {keyLabel}
                        </span>
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ================= FASE 3: RESULTADOS ================= */}
          {phase === 'RESULTS' && runSummary && (
            <div className="flex flex-col gap-4" data-testid="ta-results-panel">
              <div className={`${paperClass} p-4 sm:p-5 shadow-[4px_4px_0_#1c140d] flex flex-col gap-4`}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-pixel text-sm sm:text-base uppercase">
                      Partida Concluída!
                    </h3>
                    <p className={`font-dialogue ${largeText ? 'text-base' : 'text-sm'} opacity-85`}>
                      {selectedMode === 'DAILY_15'
                        ? `Desafio Diário (${todayKey})`
                        : isCalmMode
                        ? 'Modo Calmo (Sem Cronómetro)'
                        : 'Corrida 60s (Clássico)'}
                    </p>
                  </div>

                  {(recordFlags.isNewBestScore || recordFlags.isNewDailyBest) && (
                    <div
                      data-testid="ta-new-record-badge"
                      className={`px-3.5 py-2 bg-amber-400 text-[#1c140d] border-3 border-[#78350f] font-pixel text-[10px] sm:text-xs uppercase flex items-center gap-1.5 shadow-[3px_3px_0_#1c140d] ${
                        !reducedMotion ? 'animate-bounce' : ''
                      }`}
                    >
                      <GoldenSparkleIcon size={14} className="text-[#78350f]" />
                      <span>Novo Recorde!</span>
                    </div>
                  )}
                </div>

                {/* Métricas principais */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 tabular-nums">
                  <div className={`${subPaperClass} p-3 text-center`}>
                    <div className="font-pixel text-[8px] opacity-75 uppercase">Pontuação</div>
                    <div className="font-pixel text-base sm:text-lg mt-1" data-testid="ta-final-score">
                      {runSummary.score}
                    </div>
                  </div>
                  <div className={`${subPaperClass} p-3 text-center`}>
                    <div className="font-pixel text-[8px] opacity-75 uppercase">Acertos</div>
                    <div className="font-pixel text-base sm:text-lg mt-1" data-testid="ta-final-hits">
                      {runSummary.totalHits}/{runSummary.totalAnswered}
                    </div>
                  </div>
                  <div className={`${subPaperClass} p-3 text-center`}>
                    <div className="font-pixel text-[8px] opacity-75 uppercase">Precisão</div>
                    <div className="font-pixel text-base sm:text-lg mt-1" data-testid="ta-final-accuracy">
                      {runSummary.accuracyPct}%
                    </div>
                  </div>
                  <div className={`${subPaperClass} p-3 text-center`}>
                    <div className="font-pixel text-[8px] opacity-75 uppercase">Maior Combo</div>
                    <div className="font-pixel text-base sm:text-lg mt-1" data-testid="ta-final-combo">
                      {runSummary.maxCombo}
                    </div>
                  </div>
                  <div className={`${subPaperClass} p-3 text-center col-span-2 sm:col-span-1`}>
                    <div className="font-pixel text-[8px] opacity-75 uppercase">Tempo</div>
                    <div className="font-pixel text-base sm:text-lg mt-1">
                      {formatDurationMs(runSummary.elapsedMs)}
                    </div>
                  </div>
                </div>

                {/* Distribuição rápida por tipo de questão */}
                <div className="flex flex-col gap-2">
                  <h4 className="font-pixel text-[9.5px] uppercase tracking-wider">
                    Agilidade por Tipo de Questão
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {runSummary.breakdown.map((item) => (
                      <div
                        key={item.type}
                        className={`${subPaperClass} p-2.5 flex flex-col gap-1.5`}
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-dialogue font-bold">{item.label}</span>
                          <span className="font-pixel text-[9px] tabular-nums">
                            {item.attempts > 0
                              ? `${item.hits}/${item.attempts} (${item.accuracyPct}%)`
                              : 'Sem tentativas'}
                          </span>
                        </div>
                        <div className="w-full h-2.5 bg-[#292524]/25 border border-[#451a03]/40 overflow-hidden">
                          <div
                            className={`h-full ${
                              item.attempts === 0
                                ? 'bg-stone-400'
                                : item.accuracyPct >= 75
                                ? 'bg-emerald-500'
                                : 'bg-amber-500'
                            }`}
                            style={{ width: `${item.attempts > 0 ? item.accuracyPct : 0}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Ações diretas */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => startRun(selectedMode)}
                    className={`min-h-[52px] px-5 py-3 border-3 font-pixel text-[10px] sm:text-xs uppercase cursor-pointer shadow-[3px_3px_0_#1c140d] ${
                      highContrastUI
                        ? 'bg-yellow-300 text-black border-white hover:bg-yellow-200'
                        : 'bg-[#10b981] hover:bg-[#059669] text-white border-[#064e3b]'
                    }`}
                  >
                    Jogar Novamente
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      Som.click();
                      onClose();
                    }}
                    className={`min-h-[52px] px-5 py-3 border-3 font-pixel text-[10px] sm:text-xs uppercase cursor-pointer shadow-[3px_3px_0_#1c140d] ${
                      highContrastUI
                        ? 'bg-black text-white border-white hover:bg-neutral-800'
                        : 'bg-[#fdfbf7] hover:bg-[#f5ebd6] text-[#1c140d] border-[#451a03]'
                    }`}
                  >
                    Voltar à Ilha
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
