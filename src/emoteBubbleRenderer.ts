/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { audioEngine } from './audioEngine';

export type EmoteKind = '!' | '?' | '♥' | '★' | '♪' | '...' | '💧' | '👑';

export const EMOTE_BUBBLE_GRID_SIZE = 16;
export const EMOTE_BUBBLE_DEFAULT_SCALE = 2; // 32x32 px na grelha do ecrã
export const EMOTE_POP_COOLDOWN_MS = 350;

export const MANUAL_LUCKY_EMOTE_CYCLE: readonly EmoteKind[] = ['♥', '★', '?', '♪'];

const OUTLINE = '#1a1412';
const FILL_CREAM = '#fffdf7';
const FILL_SHADE = '#f2e8d5';
const BORDER_HIGHLIGHT = '#ffffff';

type SpriteBuffer = HTMLCanvasElement | OffscreenCanvas;

const spriteCache = new Map<EmoteKind, SpriteBuffer>();

let lastGlobalEmotePopMs = -Infinity;

export function canPlayEmotePopSfx(
  nowMs: number,
  previousMs: number = lastGlobalEmotePopMs
): boolean {
  return nowMs - previousMs >= EMOTE_POP_COOLDOWN_MS;
}

export function resetEmotePopCooldownForTest(): void {
  lastGlobalEmotePopMs = -Infinity;
}

/**
 * Sintetiza um "pop" agudo 16-bits suave ao surgir um balão de emote,
 * encaminhado para audioEngine.getSfxBus() com cooldown global estrito de 350ms.
 */
export function playEmotePopSfx(emote?: EmoteKind, nowMs: number = performance.now()): boolean {
  if (!canPlayEmotePopSfx(nowMs, lastGlobalEmotePopMs) || audioEngine.isMuted()) {
    return false;
  }

  const ctx = audioEngine.ensureContext();
  const sfxBus = audioEngine.getSfxBus();
  if (!ctx || !sfxBus || ctx.state !== 'running') {
    return false;
  }

  lastGlobalEmotePopMs = nowMs;

  try {
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    let baseFreq = 760;
    let peakFreq = 1140;
    let wave: OscillatorType = 'triangle';

    if (emote === '♥' || emote === '♪') {
      baseFreq = 840;
      peakFreq = 1280;
    } else if (emote === '★' || emote === '👑') {
      baseFreq = 920;
      peakFreq = 1480;
    } else if (emote === '💧') {
      baseFreq = 580;
      peakFreq = 410;
      wave = 'sine';
    } else if (emote === '?') {
      baseFreq = 660;
      peakFreq = 980;
    }

    osc.type = wave;
    osc.frequency.setValueAtTime(baseFreq, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(120, peakFreq), t + 0.048);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.075, t + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.068);

    osc.connect(gain);
    gain.connect(sfxBus);
    osc.start(t);
    osc.stop(t + 0.075);
    return true;
  } catch {
    return false;
  }
}

function createBuffer(): {
  canvas: SpriteBuffer;
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
} {
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = EMOTE_BUBBLE_GRID_SIZE;
    canvas.height = EMOTE_BUBBLE_GRID_SIZE;
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    return { canvas, ctx };
  }
  const canvas = new OffscreenCanvas(EMOTE_BUBBLE_GRID_SIZE, EMOTE_BUBBLE_GRID_SIZE);
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return { canvas, ctx };
}

function px(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
): void {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

/**
 * Desenha a moldura 16x16 pixel-art padrão com contorno #1a1412,
 * fundo claro de alto contraste e ponteiro inferior centralizado.
 */
function paintBubbleFrame(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D
): void {
  // Contorno externo #1a1412 (cantos chanfrados 1px)
  px(ctx, 2, 0, 12, 13, OUTLINE);
  px(ctx, 1, 1, 14, 11, OUTLINE);
  px(ctx, 0, 2, 16, 9, OUTLINE);

  // Interior claro de alto contraste (14x11 com cantos arredondados)
  px(ctx, 2, 1, 12, 11, FILL_CREAM);
  px(ctx, 1, 2, 14, 9, FILL_CREAM);

  // Realce superior 1px e sombreado sutil na base
  px(ctx, 2, 1, 12, 1, BORDER_HIGHLIGHT);
  px(ctx, 2, 11, 12, 1, FILL_SHADE);

  // Ponteiro inferior centralizado (x: 6..9, y: 12..15)
  px(ctx, 5, 12, 6, 1, FILL_SHADE);
  px(ctx, 5, 13, 6, 1, OUTLINE);
  px(ctx, 6, 13, 4, 1, FILL_CREAM);
  px(ctx, 6, 14, 4, 1, OUTLINE);
  px(ctx, 7, 14, 2, 1, FILL_SHADE);
  px(ctx, 7, 15, 2, 1, OUTLINE);
}

function paintEmoteGlyph(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  emote: EmoteKind
): void {
  switch (emote) {
    case '!': {
      // Exclamação Dourada com contorno de contraste
      px(ctx, 6, 2, 4, 6, '#92400e');
      px(ctx, 7, 2, 2, 5, '#f59e0b');
      px(ctx, 7, 2, 1, 4, '#fde047');
      px(ctx, 6, 8, 4, 3, '#92400e');
      px(ctx, 7, 9, 2, 2, '#f59e0b');
      px(ctx, 7, 9, 1, 1, '#fef08a');
      break;
    }

    case '?': {
      // Interrogação Ciano vibrante
      px(ctx, 5, 2, 6, 2, '#0284c7');
      px(ctx, 6, 2, 4, 1, '#38bdf8');
      px(ctx, 4, 3, 2, 2, '#0284c7');
      px(ctx, 9, 3, 2, 3, '#0284c7');
      px(ctx, 9, 3, 1, 2, '#38bdf8');
      px(ctx, 7, 5, 3, 2, '#0284c7');
      px(ctx, 7, 6, 2, 2, '#0ea5e9');
      px(ctx, 7, 9, 2, 2, '#0369a1');
      px(ctx, 7, 9, 1, 1, '#38bdf8');
      break;
    }

    case '♥': {
      // Coração Coral expressivo 9x8
      px(ctx, 4, 3, 3, 2, '#e11d48');
      px(ctx, 9, 3, 3, 2, '#e11d48');
      px(ctx, 3, 4, 10, 3, '#f43f5e');
      px(ctx, 4, 7, 8, 1, '#f43f5e');
      px(ctx, 5, 8, 6, 1, '#e11d48');
      px(ctx, 6, 9, 4, 1, '#e11d48');
      px(ctx, 7, 10, 2, 1, '#be123c');
      // Brilho coral claro
      px(ctx, 4, 4, 2, 1, '#fda4af');
      px(ctx, 4, 5, 1, 1, '#ffe4e6');
      break;
    }

    case '★': {
      // Estrela Dourada 9x8
      px(ctx, 7, 2, 2, 9, '#d97706');
      px(ctx, 6, 4, 4, 4, '#f59e0b');
      px(ctx, 3, 5, 10, 2, '#f59e0b');
      px(ctx, 5, 7, 6, 2, '#f59e0b');
      px(ctx, 4, 9, 2, 2, '#d97706');
      px(ctx, 10, 9, 2, 2, '#d97706');
      // Núcleo brilhante
      px(ctx, 7, 3, 2, 4, '#fde047');
      px(ctx, 5, 5, 6, 1, '#fde047');
      px(ctx, 7, 5, 1, 1, '#ffffff');
      break;
    }

    case '♪': {
      // Nota Musical (colcheia dupla coral/violeta)
      px(ctx, 5, 3, 6, 2, '#7c3aed');
      px(ctx, 6, 3, 5, 1, '#a78bfa');
      px(ctx, 5, 4, 2, 5, '#6d28d9');
      px(ctx, 9, 4, 2, 5, '#6d28d9');
      px(ctx, 3, 8, 3, 2, '#5b21b6');
      px(ctx, 4, 8, 2, 1, '#c4b5fd');
      px(ctx, 7, 8, 3, 2, '#5b21b6');
      px(ctx, 8, 8, 2, 1, '#c4b5fd');
      break;
    }

    case '...': {
      // Três reticências horizontais de diálogo/reflexão
      px(ctx, 3, 6, 2, 2, '#334155');
      px(ctx, 7, 6, 2, 2, '#334155');
      px(ctx, 11, 6, 2, 2, '#334155');
      px(ctx, 3, 6, 1, 1, '#64748b');
      px(ctx, 7, 6, 1, 1, '#64748b');
      px(ctx, 11, 6, 1, 1, '#64748b');
      break;
    }

    case '💧': {
      // Gota Azul de apuro/erro
      px(ctx, 7, 2, 2, 2, '#0284c7');
      px(ctx, 6, 4, 4, 2, '#0ea5e9');
      px(ctx, 5, 6, 6, 3, '#0284c7');
      px(ctx, 6, 9, 4, 2, '#0369a1');
      // Reflexo cristalino
      px(ctx, 6, 6, 1, 2, '#bae6fd');
      px(ctx, 7, 5, 1, 1, '#ffffff');
      break;
    }

    case '👑': {
      // Coroa Imperial (Saudação 7/7 Pergaminhos)
      px(ctx, 3, 4, 2, 5, '#d97706');
      px(ctx, 7, 3, 2, 6, '#d97706');
      px(ctx, 11, 4, 2, 5, '#d97706');
      px(ctx, 3, 6, 10, 4, '#f59e0b');
      px(ctx, 4, 7, 8, 2, '#fde047');
      // Base da coroa + rubis/safiras
      px(ctx, 3, 9, 10, 1, '#92400e');
      px(ctx, 4, 7, 1, 1, '#ef4444');
      px(ctx, 7, 7, 2, 1, '#0ea5e9');
      px(ctx, 11, 7, 1, 1, '#ef4444');
      // Pontas douradas
      px(ctx, 3, 4, 1, 1, '#fef08a');
      px(ctx, 7, 3, 2, 1, '#fef08a');
      px(ctx, 12, 4, 1, 1, '#fef08a');
      break;
    }
  }
}

export function getEmoteBubbleSprite(emote: EmoteKind): SpriteBuffer {
  const existing = spriteCache.get(emote);
  if (existing) return existing;

  const { canvas, ctx } = createBuffer();
  paintBubbleFrame(ctx);
  paintEmoteGlyph(ctx, emote);
  spriteCache.set(emote, canvas);
  return canvas;
}

/**
 * Renderiza o balão 16×16 escalado por múltiplos inteiros sobre (anchorScreenX, anchorScreenY),
 * sendo anchorScreenY a borda inferior do ponteiro do balão acima da cabeça da personagem.
 */
export function drawEmoteBubble(
  ctx: CanvasRenderingContext2D,
  anchorScreenX: number,
  anchorScreenY: number,
  emote: EmoteKind,
  ageMs: number,
  timeMs: number,
  reducedMotion: boolean,
  scale: number = EMOTE_BUBBLE_DEFAULT_SCALE,
  bobPhase: number = 0
): void {
  const sprite = getEmoteBubbleSprite(emote);
  const intScale = Math.max(1, Math.round(scale));
  const drawW = EMOTE_BUBBLE_GRID_SIZE * intScale;
  const drawH = EMOTE_BUBBLE_GRID_SIZE * intScale;

  let popOffsetY = 0;
  let floatOffsetY = 0;

  if (!reducedMotion) {
    // Pop-in vertical suave de 2px nos primeiros 120ms
    if (ageMs < 120) {
      const t = Math.max(0, ageMs / 120);
      popOffsetY = Math.round((1 - t) * 2);
    }
    // Flutuação gentil contínua (+/- 2px)
    floatOffsetY = Math.round(Math.sin(timeMs * 0.0052 + bobPhase) * 2);
  }

  const drawX = Math.round(anchorScreenX - drawW * 0.5);
  const drawY = Math.round(anchorScreenY - drawH + popOffsetY + floatOffsetY);

  const prevSmooth = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sprite, drawX, drawY, drawW, drawH);
  ctx.imageSmoothingEnabled = prevSmooth;
}
