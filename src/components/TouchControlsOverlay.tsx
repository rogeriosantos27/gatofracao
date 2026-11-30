/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  computeDPadDirection,
  DPadDirectionState,
  triggerHaptic,
} from '../useResponsiveViewport';

interface TouchControlsOverlayProps {
  visible: boolean;
  dialogueMode?: boolean;
  onDirectionChange: (dir: { x: number; y: number } | null) => void;
  onActionPress: () => void;
  onActionRelease: () => void;
  onCancelPress: () => void;
  onDashChange?: (dashing: boolean) => void;
  isNearInteraction?: boolean;
  interactionLabel?: string;
  reducedMotion?: boolean;
  tutorialStep?: number | null;
}

const NEUTRAL_DIR: DPadDirectionState = {
  up: false,
  down: false,
  left: false,
  right: false,
};

export const TouchControlsOverlay: React.FC<TouchControlsOverlayProps> = ({
  visible,
  dialogueMode = false,
  onDirectionChange,
  onActionPress,
  onActionRelease,
  onCancelPress,
  onDashChange,
  isNearInteraction = false,
  interactionLabel = 'INTERAGIR',
  reducedMotion = false,
  tutorialStep = null,
}) => {
  const dpadRef = useRef<HTMLDivElement | null>(null);
  const dpadPointerIdRef = useRef<number | null>(null);
  const aPointerIdRef = useRef<number | null>(null);
  const bPointerIdRef = useRef<number | null>(null);
  const dashPointerIdRef = useRef<number | null>(null);
  const lastDirKeyRef = useRef<string>('idle');

  const [activeDir, setActiveDir] = useState<DPadDirectionState>(NEUTRAL_DIR);
  const [isAPressed, setIsAPressed] = useState(false);
  const [isBPressed, setIsBPressed] = useState(false);
  const [isDashPressed, setIsDashPressed] = useState(false);

  const releaseMovementControls = useCallback(() => {
    dpadPointerIdRef.current = null;
    lastDirKeyRef.current = 'idle';
    setActiveDir(NEUTRAL_DIR);
    onDirectionChange(null);

    if (dashPointerIdRef.current !== null) {
      dashPointerIdRef.current = null;
      setIsDashPressed(false);
      onDashChange?.(false);
    }
  }, [onDashChange, onDirectionChange]);

  const releaseAllControls = useCallback(() => {
    releaseMovementControls();

    if (aPointerIdRef.current !== null) {
      aPointerIdRef.current = null;
      setIsAPressed(false);
      onActionRelease();
    }
    if (bPointerIdRef.current !== null) {
      bPointerIdRef.current = null;
      setIsBPressed(false);
    }
  }, [onActionRelease, releaseMovementControls]);

  useEffect(() => {
    if (!visible) {
      releaseAllControls();
    } else if (dialogueMode) {
      releaseMovementControls();
    }
  }, [visible, dialogueMode, releaseAllControls, releaseMovementControls]);

  useEffect(() => {
    return () => {
      onDirectionChange(null);
      onDashChange?.(false);
    };
  }, [onDashChange, onDirectionChange]);

  const updateDpadFromPointer = useCallback(
    (clientX: number, clientY: number) => {
      const el = dpadRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;

      const { vector, active } = computeDPadDirection(
        clientX - centerX,
        clientY - centerY,
        10
      );

      const nextKey = `${Number(active.up)}${Number(active.down)}${Number(active.left)}${Number(active.right)}`;
      if (nextKey !== lastDirKeyRef.current) {
        if (lastDirKeyRef.current === 'idle' && nextKey !== '0000') {
          triggerHaptic(8, reducedMotion);
        }
        lastDirKeyRef.current = nextKey;
        setActiveDir(active);
      }

      onDirectionChange(vector);
    },
    [onDirectionChange, reducedMotion]
  );

  const handleDpadPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (dpadPointerIdRef.current !== null) return;
    dpadPointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Fallback caso o webview não suporte Pointer Capture
    }
    updateDpadFromPointer(e.clientX, e.clientY);
  };

  const handleDpadPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dpadPointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();
    updateDpadFromPointer(e.clientX, e.clientY);
  };

  const handleDpadPointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dpadPointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();
    dpadPointerIdRef.current = null;
    lastDirKeyRef.current = 'idle';
    setActiveDir(NEUTRAL_DIR);
    onDirectionChange(null);
  };

  const handleAPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (aPointerIdRef.current !== null) return;
    aPointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    setIsAPressed(true);
    triggerHaptic(12, reducedMotion);
    onActionPress();
  };

  const handleAPointerEnd = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (aPointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();
    aPointerIdRef.current = null;
    setIsAPressed(false);
    onActionRelease();
  };

  const handleBPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (bPointerIdRef.current !== null) return;
    bPointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    setIsBPressed(true);
    triggerHaptic(10, reducedMotion);
    onCancelPress();
  };

  const handleBPointerEnd = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (bPointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();
    bPointerIdRef.current = null;
    setIsBPressed(false);
  };

  const handleDashPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (dashPointerIdRef.current !== null) return;
    dashPointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    setIsDashPressed(true);
    triggerHaptic(8, reducedMotion);
    onDashChange?.(true);
  };

  const handleDashPointerEnd = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (dashPointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();
    dashPointerIdRef.current = null;
    setIsDashPressed(false);
    onDashChange?.(false);
  };

  if (!visible) return null;

  const actionCaption = dialogueMode
    ? 'AVANÇAR'
    : isNearInteraction
    ? interactionLabel
    : 'AÇÃO';

  return (
    <div
      className={`absolute inset-x-0 pointer-events-none select-none ${
        dialogueMode ? 'top-2 z-[60]' : 'bottom-0 z-40'
      }`}
      style={{
        touchAction: 'none',
        userSelect: 'none',
        paddingBottom: dialogueMode ? '0px' : 'calc(0.75rem + env(safe-area-inset-bottom, 0px))',
        paddingTop: dialogueMode ? 'env(safe-area-inset-top, 0px)' : '0px',
        paddingLeft: 'calc(0.75rem + env(safe-area-inset-left, 0px))',
        paddingRight: 'calc(0.75rem + env(safe-area-inset-right, 0px))',
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      <div
        className={`relative w-full flex items-end gap-3 ${
          dialogueMode ? 'justify-end' : 'justify-between'
        }`}
      >
        {/* ================= ESQUERDA: D-PAD EM CRUZ 16-BITS (oculto durante diálogos) ================= */}
        {!dialogueMode && (
          <div
            ref={dpadRef}
            role="group"
            aria-label="Direcional 16-bits em cruz"
            onPointerDown={handleDpadPointerDown}
            onPointerMove={handleDpadPointerMove}
            onPointerUp={handleDpadPointerEnd}
            onPointerCancel={handleDpadPointerEnd}
            onLostPointerCapture={handleDpadPointerEnd}
            onContextMenu={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            className="relative w-[132px] h-[132px] sm:w-[144px] sm:h-[144px] pointer-events-auto touch-none cursor-pointer flex items-center justify-center opacity-85"
            style={{
              touchAction: 'none',
              WebkitTouchCallout: 'none',
              userSelect: 'none',
            }}
          >
            {/* Base circular translúcida sutil para facilitar deslize diagonal sem tapar o mapa */}
            <div
              className={`absolute inset-1 rounded-full pointer-events-none transition-colors ${
                tutorialStep === 0 && !dialogueMode
                  ? `bg-emerald-950/45 border-2 border-emerald-400 shadow-[0_0_14px_rgba(52,211,153,0.6)] ${
                      reducedMotion ? '' : 'animate-pulse'
                    }`
                  : 'bg-slate-950/35 border border-amber-500/25'
              }`}
            />

            {/* Braço Vertical da Cruz */}
            <div
              className="absolute left-1/2 -translate-x-1/2 top-1 bottom-1 w-[46px] sm:w-[50px] bg-[#1b120c]/88 border-2 border-[#b45309] shadow-[inset_0_2px_0_rgba(254,243,199,0.22),0_4px_12px_rgba(0,0,0,0.65)] pointer-events-none"
              style={{ imageRendering: 'pixelated' }}
            />

            {/* Braço Horizontal da Cruz */}
            <div
              className="absolute top-1/2 -translate-y-1/2 left-1 right-1 h-[46px] sm:h-[50px] bg-[#1b120c]/88 border-2 border-[#b45309] shadow-[inset_0_2px_0_rgba(254,243,199,0.22),0_4px_12px_rgba(0,0,0,0.65)] pointer-events-none"
              style={{ imageRendering: 'pixelated' }}
            />

            {/* Miolo de Cruzamento 16-bits (tampa bordas internas e desenha pivô) */}
            <div className="absolute w-[42px] h-[42px] sm:w-[46px] sm:h-[46px] bg-[#1b120c] flex items-center justify-center pointer-events-none">
              <div className="w-5 h-5 border border-amber-500/50 bg-[#2a1a10] shadow-inner" />
            </div>

            {/* Seta CIMA */}
            <div
              className={`absolute top-2.5 left-1/2 -translate-x-1/2 w-[36px] h-[36px] flex items-center justify-center border pointer-events-none transition-transform duration-75 ${
                activeDir.up
                  ? 'bg-amber-400 border-white text-stone-950 scale-105 shadow-[0_0_12px_rgba(250,204,21,0.85)]'
                  : 'bg-[#281b12]/90 border-amber-700/60 text-amber-300'
              }`}
            >
              <svg viewBox="0 0 12 12" className="w-3.5 h-3.5" shapeRendering="crispEdges" fill="currentColor">
                <rect x="5" y="2" width="2" height="2" />
                <rect x="3" y="4" width="6" height="2" />
                <rect x="1" y="6" width="10" height="3" />
              </svg>
            </div>

            {/* Seta BAIXO */}
            <div
              className={`absolute bottom-2.5 left-1/2 -translate-x-1/2 w-[36px] h-[36px] flex items-center justify-center border pointer-events-none transition-transform duration-75 ${
                activeDir.down
                  ? 'bg-amber-400 border-white text-stone-950 scale-105 shadow-[0_0_12px_rgba(250,204,21,0.85)]'
                  : 'bg-[#281b12]/90 border-amber-700/60 text-amber-300'
              }`}
            >
              <svg viewBox="0 0 12 12" className="w-3.5 h-3.5" shapeRendering="crispEdges" fill="currentColor">
                <rect x="1" y="3" width="10" height="3" />
                <rect x="3" y="6" width="6" height="2" />
                <rect x="5" y="8" width="2" height="2" />
              </svg>
            </div>

            {/* Seta ESQUERDA */}
            <div
              className={`absolute left-2.5 top-1/2 -translate-y-1/2 w-[36px] h-[36px] flex items-center justify-center border pointer-events-none transition-transform duration-75 ${
                activeDir.left
                  ? 'bg-amber-400 border-white text-stone-950 scale-105 shadow-[0_0_12px_rgba(250,204,21,0.85)]'
                  : 'bg-[#281b12]/90 border-amber-700/60 text-amber-300'
              }`}
            >
              <svg viewBox="0 0 12 12" className="w-3.5 h-3.5" shapeRendering="crispEdges" fill="currentColor">
                <rect x="2" y="5" width="2" height="2" />
                <rect x="4" y="3" width="2" height="6" />
                <rect x="6" y="1" width="3" height="10" />
              </svg>
            </div>

            {/* Seta DIREITA */}
            <div
              className={`absolute right-2.5 top-1/2 -translate-y-1/2 w-[36px] h-[36px] flex items-center justify-center border pointer-events-none transition-transform duration-75 ${
                activeDir.right
                  ? 'bg-amber-400 border-white text-stone-950 scale-105 shadow-[0_0_12px_rgba(250,204,21,0.85)]'
                  : 'bg-[#281b12]/90 border-amber-700/60 text-amber-300'
              }`}
            >
              <svg viewBox="0 0 12 12" className="w-3.5 h-3.5" shapeRendering="crispEdges" fill="currentColor">
                <rect x="3" y="1" width="3" height="10" />
                <rect x="6" y="3" width="2" height="6" />
                <rect x="8" y="5" width="2" height="2" />
              </svg>
            </div>
          </div>
        )}

        {/* ================= DIREITA: BOTÕES DE AÇÃO A, B E CORRER ================= */}
        <div
          className="pointer-events-auto flex items-end gap-2.5 sm:gap-3 opacity-90"
          style={{ touchAction: 'none', userSelect: 'none' }}
        >
          {/* Coluna Esquerda: B (Cancelar / Voltar) + Correr */}
          <div className="flex flex-col items-end gap-2 pb-1">
            {onDashChange && !dialogueMode && (
              <button
                type="button"
                onPointerDown={handleDashPointerDown}
                onPointerUp={handleDashPointerEnd}
                onPointerCancel={handleDashPointerEnd}
                onLostPointerCapture={handleDashPointerEnd}
                aria-pressed={isDashPressed}
                aria-label="Correr mais depressa"
                className={`min-w-[48px] min-h-[44px] px-2.5 border-2 font-pixel text-[8px] tracking-wider flex items-center justify-center transition-transform duration-75 ${
                  isDashPressed
                    ? 'bg-amber-500 border-white text-stone-950 translate-y-[2px] shadow-[0_1px_0_#78350f]'
                    : 'bg-[#1b120c]/88 border-amber-500/80 text-amber-200 shadow-[0_3px_0_#0f172a]'
                }`}
              >
                CORRER
              </button>
            )}

            <button
              type="button"
              onPointerDown={handleBPointerDown}
              onPointerUp={handleBPointerEnd}
              onPointerCancel={handleBPointerEnd}
              onLostPointerCapture={handleBPointerEnd}
              aria-label={dialogueMode ? 'Botão B: Fechar diálogo' : 'Botão B: Cancelar ou Voltar'}
              className={`min-w-[54px] min-h-[54px] sm:min-w-[58px] sm:min-h-[58px] rounded-2xl border-2 flex flex-col items-center justify-center transition-transform duration-75 ${
                isBPressed
                  ? 'bg-slate-600 border-amber-200 text-white translate-y-[2px] shadow-[0_1px_0_#0f172a]'
                  : 'bg-[#1e293b]/90 border-amber-400/80 text-amber-100 shadow-[0_4px_0_#0f172a,0_6px_14px_rgba(0,0,0,0.55)]'
              }`}
            >
              <span className="font-pixel text-sm leading-none text-amber-300">B</span>
              <span className="font-pixel text-[6.5px] tracking-wider mt-1 text-amber-100/90">
                {dialogueMode ? 'FECHAR' : 'VOLTAR'}
              </span>
            </button>
          </div>

          {/* Botão Principal A (Interagir / Avançar Diálogo / Confirmar) */}
          <button
            type="button"
            onPointerDown={handleAPointerDown}
            onPointerUp={handleAPointerEnd}
            onPointerCancel={handleAPointerEnd}
            onLostPointerCapture={handleAPointerEnd}
            aria-label={`Botão A: ${actionCaption}`}
            className={`min-w-[66px] min-h-[66px] sm:min-w-[74px] sm:min-h-[74px] rounded-2xl border-3 flex flex-col items-center justify-center transition-transform duration-75 ${
              isAPressed
                ? 'bg-red-700 border-white text-white translate-y-[3px] shadow-[0_1px_0_#450a0a]'
                : isNearInteraction || dialogueMode || tutorialStep === 1
                ? 'bg-gradient-to-b from-emerald-600 to-emerald-800 border-amber-300 text-white shadow-[0_5px_0_#064e3b,0_0_16px_rgba(52,211,153,0.7)]'
                : 'bg-gradient-to-b from-red-600 to-red-800 border-amber-300 text-amber-50 shadow-[0_5px_0_#450a0a,0_8px_16px_rgba(0,0,0,0.65)]'
            }`}
          >
            <span className="font-pixel text-lg leading-none drop-shadow-[0_2px_0_rgba(0,0,0,0.7)]">
              A
            </span>
            <span className="font-pixel text-[6.5px] tracking-wider mt-1 px-1 max-w-[68px] truncate text-amber-100">
              {actionCaption}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
