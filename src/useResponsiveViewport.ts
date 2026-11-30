/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { CSSProperties, useEffect, useMemo, useState } from 'react';
import { TouchControlsMode } from './types';

export interface DPadDirectionState {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
}

export interface ComputedDPadResult {
  vector: { x: number; y: number } | null;
  active: DPadDirectionState;
}

export interface StageViewportMetrics {
  isPortrait: boolean;
  isNarrowPortrait: boolean;
  isCompactLandscape: boolean;
  isTabletOrCompact: boolean;
  shouldFillStage: boolean;
  stageContainerStyle: CSSProperties;
}

export interface ResponsiveViewportState extends StageViewportMetrics {
  viewportWidth: number;
  viewportHeight: number;
  hasTouchCapability: boolean;
  showTouchControls: boolean;
}

/**
 * Resolve se os controlos táteis virtuais devem aparecer conforme a preferência do jogador.
 */
export function resolveTouchControlsVisible(
  mode: TouchControlsMode,
  hasTouchCapability: boolean
): boolean {
  if (mode === 'always') return true;
  if (mode === 'hidden') return false;
  return hasTouchCapability;
}

/**
 * Converte deslocamento relativo ao centro do D-Pad em vetor normalizado 8-vias + estado visual das setas.
 */
export function computeDPadDirection(
  dx: number,
  dy: number,
  deadzonePx = 10
): ComputedDPadResult {
  const dist = Math.hypot(dx, dy);
  if (dist < deadzonePx || dist === 0) {
    return {
      vector: null,
      active: { up: false, down: false, left: false, right: false },
    };
  }

  const nx = dx / dist;
  const ny = dy / dist;
  const threshold = 0.36;

  const up = ny < -threshold;
  const down = ny > threshold;
  const left = nx < -threshold;
  const right = nx > threshold;

  let vx = 0;
  let vy = 0;
  if (left) vx -= 1;
  if (right) vx += 1;
  if (up) vy -= 1;
  if (down) vy += 1;

  if (vx === 0 && vy === 0) {
    return {
      vector: null,
      active: { up: false, down: false, left: false, right: false },
    };
  }

  const len = Math.hypot(vx, vy);
  return {
    vector: { x: vx / len, y: vy / len },
    active: { up, down, left, right },
  };
}

/**
 * Dispara vibração tátil leve respeitando a definição "Movimento Reduzido".
 */
export function triggerHaptic(durationMs = 12, reducedMotion = false): void {
  if (reducedMotion) return;
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
  try {
    navigator.vibrate(durationMs);
  } catch {
    // Alguns navegadores bloqueiam vibrate antes de interação ou em modo poupança
  }
}

/**
 * Calcula métricas de orientação e estilo pixel-perfect para o contentor principal do palco.
 */
export function computeStageViewportMetrics(
  width: number,
  height: number,
  hasTouch: boolean,
  isFullscreenFill: boolean
): StageViewportMetrics {
  const safeW = Math.max(1, width);
  const safeH = Math.max(1, height);
  const isPortrait = safeH > safeW;
  const isNarrowPortrait = isPortrait && safeW < 640;
  const isCompactLandscape = !isPortrait && safeH <= 540;
  const isTabletOrCompact = safeW < 1024;
  const shouldFillStage = isFullscreenFill || isNarrowPortrait || (hasTouch && safeW <= 1100);

  const stageContainerStyle: CSSProperties = shouldFillStage
    ? {
        width: '100vw',
        height: '100dvh',
        maxWidth: '100vw',
        maxHeight: '100dvh',
        touchAction: 'none',
        userSelect: 'none',
      }
    : {
        width: '100%',
        maxWidth: 'min(100%, min(177.78vh, 1200px))',
        maxHeight: 'min(100%, min(100dvh, 675px))',
        touchAction: 'none',
        userSelect: 'none',
      };

  return {
    isPortrait,
    isNarrowPortrait,
    isCompactLandscape,
    isTabletOrCompact,
    shouldFillStage,
    stageContainerStyle,
  };
}

function readInitialTouchCapability(): boolean {
  if (typeof window === 'undefined') return false;
  const hasCoarse =
    typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  const hasTouchPoints =
    typeof navigator !== 'undefined' && (navigator.maxTouchPoints ?? 0) > 0;
  const hasOntouch = 'ontouchstart' in window;
  return Boolean(hasCoarse || hasTouchPoints || hasOntouch);
}

function readViewportSize(): { width: number; height: number } {
  if (typeof window === 'undefined') {
    return { width: 1280, height: 720 };
  }
  const vv = window.visualViewport;
  if (vv && vv.width > 0 && vv.height > 0) {
    return { width: Math.round(vv.width), height: Math.round(vv.height) };
  }
  return { width: window.innerWidth, height: window.innerHeight };
}

export function useResponsiveViewport(
  touchControlsMode: TouchControlsMode,
  isFullscreenFill: boolean
): ResponsiveViewportState {
  const [size, setSize] = useState<{ width: number; height: number }>(readViewportSize);
  const [hasTouchCapability, setHasTouchCapability] = useState<boolean>(
    readInitialTouchCapability
  );

  useEffect(() => {
    const syncViewport = () => {
      setSize(readViewportSize());
      setHasTouchCapability((prev) => prev || readInitialTouchCapability());
    };

    const handlePointerTouchDetect = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || e.pointerType === 'pen') {
        setHasTouchCapability(true);
      }
    };

    const handleTouchStartDetect = () => {
      setHasTouchCapability(true);
    };

    syncViewport();

    window.addEventListener('resize', syncViewport);
    window.addEventListener('orientationchange', syncViewport);
    window.addEventListener('pointerdown', handlePointerTouchDetect, { passive: true });
    window.addEventListener('touchstart', handleTouchStartDetect, { passive: true });

    const coarseMedia =
      typeof window.matchMedia === 'function' ? window.matchMedia('(pointer: coarse)') : null;
    coarseMedia?.addEventListener?.('change', syncViewport);

    const vv = window.visualViewport;
    if (vv) {
      vv.addEventListener('resize', syncViewport);
      vv.addEventListener('scroll', syncViewport);
    }

    return () => {
      window.removeEventListener('resize', syncViewport);
      window.removeEventListener('orientationchange', syncViewport);
      window.removeEventListener('pointerdown', handlePointerTouchDetect);
      window.removeEventListener('touchstart', handleTouchStartDetect);
      coarseMedia?.removeEventListener?.('change', syncViewport);
      if (vv) {
        vv.removeEventListener('resize', syncViewport);
        vv.removeEventListener('scroll', syncViewport);
      }
    };
  }, []);

  const metrics = useMemo(
    () =>
      computeStageViewportMetrics(
        size.width,
        size.height,
        hasTouchCapability,
        isFullscreenFill
      ),
    [size.width, size.height, hasTouchCapability, isFullscreenFill]
  );

  const showTouchControls = useMemo(
    () => resolveTouchControlsVisible(touchControlsMode, hasTouchCapability),
    [touchControlsMode, hasTouchCapability]
  );

  return {
    viewportWidth: size.width,
    viewportHeight: size.height,
    hasTouchCapability,
    showTouchControls,
    ...metrics,
  };
}
