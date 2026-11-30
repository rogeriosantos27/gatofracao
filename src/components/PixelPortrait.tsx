/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { BiomeType, LuckyExpression } from '../types';
import {
  getBiomeFrameTheme,
  PORTRAIT_INTERNAL_SIZE,
  renderCharacterPortrait48,
} from '../portraitSpriteRenderer';

interface PixelPortraitProps {
  speaker: 'LUCKY' | 'NPC';
  luckyExpression?: LuckyExpression;
  expression?: LuckyExpression;
  npcMask?: string;
  variantColor?: string;
  biome?: BiomeType;
  isTyping: boolean;
  speakingFrame: number;
  accentColor?: string;
  highContrast?: boolean;
  reducedMotion?: boolean;
}

/**
 * Retrato 16-bits animado com resolução interna de 48×48px escalada por múltiplos
 * inteiros (1x / 2x = 96×96px) com `image-rendering: pixelated`.
 * Suporta 5 expressões faciais para todas as personagens, piscar periódico em repouso
 * e micro-animação de boca em 2 frames sincronizada apenas enquanto o texto escreve.
 */
export const PixelPortrait: React.FC<PixelPortraitProps> = ({
  speaker,
  luckyExpression,
  expression,
  npcMask = 'totem',
  variantColor,
  biome,
  isTyping,
  speakingFrame,
  accentColor,
  highContrast = false,
  reducedMotion = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isBlinking, setIsBlinking] = useState(false);

  const activeExpression: LuckyExpression = expression ?? luckyExpression ?? 'neutral';
  const theme = getBiomeFrameTheme(biome, npcMask, speaker === 'LUCKY');

  // Piscar automático apenas em repouso (a cada ~3.4s, respeitando reducedMotion)
  useEffect(() => {
    if (reducedMotion || isTyping) {
      setIsBlinking(false);
      return;
    }

    let blinkTimeout: number | undefined;
    const interval = window.setInterval(() => {
      setIsBlinking(true);
      blinkTimeout = window.setTimeout(() => setIsBlinking(false), 140);
    }, 3400);

    return () => {
      window.clearInterval(interval);
      if (blinkTimeout !== undefined) {
        window.clearTimeout(blinkTimeout);
      }
    };
  }, [reducedMotion, isTyping]);

  // Micro-animação de 2 frames sincronizada exclusivamente com isTyping
  const mouthOpen = isTyping && speakingFrame % 2 === 1;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    renderCharacterPortrait48(ctx, {
      speaker,
      expression: activeExpression,
      npcMask,
      variantColor,
      biome,
      isBlinking,
      mouthOpen,
      isTyping,
    });
  }, [speaker, activeExpression, npcMask, variantColor, biome, isBlinking, mouthOpen, isTyping]);

  const borderColor = highContrast
    ? '#fde047'
    : theme.isPrestige
    ? '#facc15'
    : accentColor || theme.borderColor;

  return (
    <div
      className={`relative box-content w-[96px] h-[96px] shrink-0 bg-gray-950 border-4 overflow-hidden ${
        theme.isPrestige && !highContrast ? 'ring-2 ring-amber-300/60' : ''
      }`}
      style={{
        borderColor,
        boxShadow: highContrast
          ? '0 0 0 2px #000000, 0 4px 0 #000000'
          : `inset 0 0 0 2px ${theme.innerBorderColor}, 0 4px 0 #000000${
              theme.isPrestige ? ', 0 0 14px rgba(250, 204, 21, 0.38)' : ''
            }`,
      }}
    >
      <canvas
        ref={canvasRef}
        width={PORTRAIT_INTERNAL_SIZE}
        height={PORTRAIT_INTERNAL_SIZE}
        className="w-[96px] h-[96px] block image-render-pixelated"
        style={{
          imageRendering: 'pixelated',
        }}
      />
      {/* Joias pixeladas nos cantos adaptadas ao bioma/prestígio */}
      <span
        className="absolute top-0 left-0 w-1.5 h-1.5 pointer-events-none"
        style={{ backgroundColor: highContrast ? '#fde047' : theme.cornerGemColor }}
      />
      <span
        className="absolute top-0 right-0 w-1.5 h-1.5 pointer-events-none"
        style={{ backgroundColor: highContrast ? '#fde047' : theme.cornerGemColor }}
      />
      <span
        className="absolute bottom-0 left-0 w-1.5 h-1.5 pointer-events-none"
        style={{ backgroundColor: highContrast ? '#fde047' : theme.cornerGemColor }}
      />
      <span
        className="absolute bottom-0 right-0 w-1.5 h-1.5 pointer-events-none"
        style={{ backgroundColor: highContrast ? '#fde047' : theme.cornerGemColor }}
      />
    </div>
  );
};
