/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  TUTORIAL_TOTAL_STEPS,
  getTutorialStepSpec,
} from '../tutorialFlowManager';
import { VisualFraction } from './VisualFraction';
import { Som } from '../sound';
import {
  CheckSealIcon,
  CompassRoseIcon,
  PotionFlaskIcon,
  SacredScrollIcon,
} from './GameIcons';

interface OnboardingGuideOverlayProps {
  visible: boolean;
  stepIndex: number;
  isTouch: boolean;
  reducedMotion: boolean;
  highContrast?: boolean;
  isDialogueOpen: boolean;
  isAnyModalOpen: boolean;
  step3ChallengeOpen: boolean;
  onOpenStep3Challenge: () => void;
  onCloseStep3Challenge: () => void;
  onStep3Solved: (responseTimeMs: number) => void;
  onStep3WrongAttempt: () => void;
  onOpenJournal: () => void;
  onOpenWorldMap: () => void;
  onTravelToBambu: () => void;
  onSkipTutorial: () => void;
}

export const OnboardingGuideOverlay: React.FC<OnboardingGuideOverlayProps> = ({
  visible,
  stepIndex,
  isTouch,
  reducedMotion,
  highContrast = false,
  isDialogueOpen,
  isAnyModalOpen,
  step3ChallengeOpen,
  onOpenStep3Challenge,
  onCloseStep3Challenge,
  onStep3Solved,
  onStep3WrongAttempt,
  onOpenJournal,
  onOpenWorldMap,
  onTravelToBambu,
  onSkipTutorial,
}) => {
  const [paintedParts, setPaintedParts] = useState(0);
  const [step3Feedback, setStep3Feedback] = useState<{
    kind: 'hint' | 'success';
    text: string;
  } | null>(null);
  const [step3StartMs, setStep3StartMs] = useState<number>(() => Date.now());
  const [step3Locked, setStep3Locked] = useState(false);

  useEffect(() => {
    if (step3ChallengeOpen) {
      setPaintedParts(0);
      setStep3Feedback(null);
      setStep3Locked(false);
      setStep3StartMs(Date.now());
    }
  }, [step3ChallengeOpen]);

  // Atalhos numéricos 1..4 e Enter no mini-desafio guiado do Passo 3
  useEffect(() => {
    if (!visible || !step3ChallengeOpen || step3Locked) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key >= '1' && e.key <= '4') {
        Som.click();
        setPaintedParts(Number(e.key));
        setStep3Feedback(null);
      } else if (e.key === '0') {
        Som.click();
        setPaintedParts(0);
        setStep3Feedback(null);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        Som.click();
        onCloseStep3Challenge();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [visible, step3ChallengeOpen, step3Locked, onCloseStep3Challenge]);

  if (!visible) return null;

  const spec = getTutorialStepSpec(stepIndex, isTouch);
  const showFloatingCard = !isDialogueOpen && !isAnyModalOpen && !step3ChallengeOpen;

  const handleConfirmStep3 = () => {
    if (step3Locked) return;
    if (paintedParts === 2) {
      setStep3Locked(true);
      setStep3Feedback({
        kind: 'success',
        text: 'Excelente! 2/4 ocupa exatamente metade da barra, igual a 1/2!',
      });
      Som.tutorialStepChime();
      const elapsed = Math.max(800, Date.now() - step3StartMs);
      window.setTimeout(() => {
        onStep3Solved(elapsed);
      }, reducedMotion ? 160 : 650);
    } else {
      Som.buzzer();
      onStep3WrongAttempt();
      setStep3Feedback({
        kind: 'hint',
        text:
          paintedParts === 0
            ? 'Toque ou clique em 2 blocos da barra de quartos para igualar a barra 1/2 acima.'
            : `Você pintou ${paintedParts}/4. Observe a barra-guia 1/2 logo acima: são necessários 2 blocos de 1/4 para ter o mesmo comprimento!`,
      });
    }
  };

  return (
    <>
      {/* Barra-Guia compacta (nunca cobre o centro da ação nem o DialogueBoxOverlay) */}
      <AnimatePresence>
        {showFloatingCard && (
          <motion.aside
            key={`onboarding-step-${spec.stepIndex}`}
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: isTouch ? -10 : 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: isTouch ? -8 : 8 }}
            transition={{ duration: reducedMotion ? 0.05 : 0.2 }}
            aria-label="Guia Inicial de Primeira Jornada"
            className={`pointer-events-auto fixed left-1/2 -translate-x-1/2 z-30 w-[calc(100%-1rem)] max-w-[560px] ${
              isTouch ? 'top-[72px] sm:top-[78px]' : 'bottom-3'
            }`}
          >
            <div
              className={`px-3.5 py-2.5 border-2 shadow-[0_6px_0_rgba(12,10,9,0.9),0_12px_26px_rgba(0,0,0,0.68)] ${
                highContrast
                  ? 'bg-black border-yellow-300 text-white'
                  : 'bg-[#17110d]/95 border-amber-400/90 text-amber-50'
              }`}
              style={{ imageRendering: 'pixelated' }}
            >
              <div className="flex items-start justify-between gap-2.5">
                <div className="min-w-0 flex-1 space-y-1">
                  {/* Cabeçalho tipográfico limpo (sem pílulas para metadados) */}
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10px] sm:text-[11px] font-pixel tracking-wide">
                    <span className="text-emerald-300 tabular-nums">
                      PASSO {spec.stepNumber}/{TUTORIAL_TOTAL_STEPS}
                    </span>
                    <span className="text-amber-500/70" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-amber-300 truncate">{spec.title.replace(/^Passo \d+:\s*/, '')}</span>
                    <span className="text-amber-500/70 hidden sm:inline" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-sky-300 hidden sm:inline font-mono text-[10px]">
                      [{spec.controlBadge}]
                    </span>
                  </div>

                  {/* Instrução clara e direta */}
                  <p className="font-dialogue text-xs sm:text-sm text-amber-50 leading-snug">
                    {spec.instruction}
                  </p>
                </div>

                {/* Botão discreto para Pular Tutorial sempre acessível */}
                <button
                  type="button"
                  onClick={() => {
                    Som.click();
                    onSkipTutorial();
                  }}
                  className="min-h-[44px] px-2.5 py-1.5 shrink-0 border border-stone-600 hover:border-amber-300 bg-stone-900/90 hover:bg-stone-800 text-stone-200 hover:text-amber-100 font-pixel text-[8px] sm:text-[9px] tracking-wide transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
                >
                  Pular Tutorial
                </button>
              </div>

              {/* Barra de progresso segmentada em 5 blocos 16-bits + ação contextual */}
              <div className="mt-2 pt-2 border-t border-amber-900/60 flex flex-wrap items-center justify-between gap-2">
                <div
                  className="flex items-center gap-1.5"
                  aria-label={`Progresso do guia: ${spec.stepNumber} de ${TUTORIAL_TOTAL_STEPS}`}
                >
                  {Array.from({ length: TUTORIAL_TOTAL_STEPS }, (_, idx) => {
                    const done = idx < spec.stepIndex;
                    const current = idx === spec.stepIndex;
                    return (
                      <span
                        key={idx}
                        className={`h-2 w-6 sm:w-7 border transition-colors ${
                          done
                            ? 'bg-emerald-400 border-emerald-200'
                            : current
                            ? 'bg-amber-300 border-white'
                            : 'bg-stone-800 border-stone-600'
                        }`}
                      />
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-1.5 ml-auto">
                  {spec.stepIndex === 2 && (
                    <button
                      type="button"
                      onClick={() => {
                        Som.click();
                        onOpenStep3Challenge();
                      }}
                      className="min-h-[44px] px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 border-2 border-amber-200 text-white font-pixel text-[8.5px] sm:text-[9px] flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <CheckSealIcon size={12} className="text-amber-200" />
                      <span>ABRIR DESAFIO 1/2 = 2/4</span>
                    </button>
                  )}

                  {spec.stepIndex === 3 && (
                    <>
                      <button
                        type="button"
                        onClick={onOpenJournal}
                        className="min-h-[44px] px-2.5 py-1.5 bg-amber-700 hover:bg-amber-600 border-2 border-amber-200 text-white font-pixel text-[8px] sm:text-[8.5px] flex items-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <SacredScrollIcon size={12} className="text-amber-100" />
                        <span>DIÁRIO {isTouch ? '' : '(J)'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={onOpenWorldMap}
                        className="min-h-[44px] px-2.5 py-1.5 bg-sky-700 hover:bg-sky-600 border-2 border-sky-200 text-white font-pixel text-[8px] sm:text-[8.5px] flex items-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <CompassRoseIcon size={12} className="text-sky-100" />
                        <span>MAPA {isTouch ? '' : '(M)'}</span>
                      </button>
                    </>
                  )}

                  {spec.stepIndex === 4 && (
                    <button
                      type="button"
                      onClick={() => {
                        Som.click();
                        onTravelToBambu();
                      }}
                      className="min-h-[44px] px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 border-2 border-amber-200 text-white font-pixel text-[8px] sm:text-[8.5px] flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <PotionFlaskIcon size={12} className="text-emerald-100" />
                      <span>IR PARA FLORESTA DE BAMBU</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Passo 3: Mini-Desafio Guiado de Frações Equivalentes (1/2 = 2/4 com VisualFraction) */}
      {step3ChallengeOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="tutorial-step3-title"
          className="fixed inset-0 z-[75] flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-[2px]"
        >
          <motion.div
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: reducedMotion ? 0.05 : 0.22 }}
            className={`w-full max-w-[540px] border-4 p-4 sm:p-5 shadow-[0_12px_36px_rgba(0,0,0,0.85)] ${
              highContrast
                ? 'bg-black border-yellow-300 text-white'
                : 'bg-[#1a130e] border-amber-400 text-amber-50'
            }`}
          >
            <div className="flex items-start justify-between gap-3 border-b border-amber-900/70 pb-3">
              <div>
                <div className="font-pixel text-[9px] text-emerald-300 tracking-wide">
                  PASSO 3/{TUTORIAL_TOTAL_STEPS} · PRIMEIRA FRAÇÃO EQUIVALENTE
                </div>
                <h2
                  id="tutorial-step3-title"
                  className="font-display text-base sm:text-lg text-amber-100 mt-1"
                >
                  Descubra uma fração equivalente a 1/2
                </h2>
              </div>

              <button
                type="button"
                onClick={() => {
                  Som.click();
                  onCloseStep3Challenge();
                }}
                className="min-h-[44px] min-w-[44px] px-2.5 border border-stone-600 hover:border-amber-300 bg-stone-900 text-stone-200 font-pixel text-[8px] cursor-pointer"
              >
                FECHAR
              </button>
            </div>

            <p className="font-dialogue text-sm text-amber-100/95 mt-3 leading-relaxed">
              O Totem Guia explicou: duas frações são <strong className="text-yellow-300">equivalentes</strong> quando
              representam a mesma quantidade do todo! Pinte os blocos da barra de baixo até igualar{' '}
              <strong className="text-emerald-300">1/2</strong>.
            </p>

            {/* Barra de Referência Visual 1/2 */}
            <div className="mt-3.5 p-3 bg-stone-950/75 border border-amber-900/70 space-y-3">
              <div>
                <div className="flex items-center justify-between text-xs font-dialogue text-amber-200 mb-1">
                  <span>Barra-guia do Totem:</span>
                  <span className="font-pixel text-[10px] text-emerald-300 tabular-nums">1/2</span>
                </div>
                <VisualFraction
                  type="bar"
                  numerator={1}
                  denominator={2}
                  theme="bamboo_sprout"
                  compact
                />
              </div>

              {/* Barra Interativa em Quartos */}
              <div>
                <div className="flex items-center justify-between text-xs font-dialogue text-amber-200 mb-1">
                  <span>Sua barra interativa (quartos):</span>
                  <span className="font-pixel text-[10px] text-amber-300 tabular-nums">
                    {paintedParts}/4
                  </span>
                </div>
                <VisualFraction
                  type="bar"
                  numerator={2}
                  denominator={4}
                  theme="bamboo"
                  interactive
                  selectedCount={paintedParts}
                  onChangeSelected={(count) => {
                    if (step3Locked) return;
                    setPaintedParts(count);
                    setStep3Feedback(null);
                  }}
                  disabled={step3Locked}
                  compact
                />
              </div>
            </div>

            {step3Feedback && (
              <div
                role="status"
                aria-live="polite"
                className={`mt-3 px-3 py-2 border text-xs sm:text-sm font-dialogue ${
                  step3Feedback.kind === 'success'
                    ? 'bg-emerald-950/85 border-emerald-400 text-emerald-100'
                    : 'bg-amber-950/85 border-amber-400 text-amber-100'
                }`}
              >
                {step3Feedback.text}
              </div>
            )}

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  Som.click();
                  onSkipTutorial();
                }}
                className="min-h-[44px] px-3 py-2 border border-stone-600 hover:border-amber-300 bg-stone-900 text-stone-300 font-pixel text-[8px] cursor-pointer"
              >
                Pular Tutorial
              </button>

              <button
                type="button"
                disabled={step3Locked}
                onClick={handleConfirmStep3}
                className="min-h-[44px] px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 border-2 border-amber-200 text-white font-pixel text-[9px] sm:text-[10px] cursor-pointer transition-colors"
              >
                CONFIRMAR ({paintedParts}/4 = 1/2)
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </>
  );
};
