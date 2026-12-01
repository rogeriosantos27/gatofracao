/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BiomeType, LuckyExpression, PortraitExpression } from './types';

export const PORTRAIT_INTERNAL_SIZE = 48;

export interface PortraitTheme {
  isPrestige: boolean;
  borderColor: string;
  innerBorderColor: string;
  cornerGemColor: string;
  badgeBgClass: string;
  badgeTextClass: string;
  backdropTop: string;
  backdropBottom: string;
  frameLabel: string;
}

export interface PortraitRenderOptions {
  speaker: 'LUCKY' | 'NPC';
  expression?: LuckyExpression;
  npcMask?: string;
  variantColor?: string;
  biome?: BiomeType;
  isBlinking?: boolean;
  mouthOpen?: boolean;
  isTyping?: boolean;
}

const OUTLINE = '#141115';
const OUTLINE_SOFT = '#27202a';

export function normalizePortraitExpression(expr?: LuckyExpression): PortraitExpression {
  if (!expr) return 'neutral';
  if (expr === 'confused') return 'thinking';
  return expr;
}

export function isChampionOrSanctuaryMask(npcMask?: string): boolean {
  return (
    npcMask === 'tengu' ||
    npcMask === 'fukuro' ||
    npcMask === 'raposa' ||
    npcMask === 'peixe' ||
    npcMask === 'tanuki' ||
    npcMask === 'passaro' ||
    npcMask === 'oni' ||
    npcMask === 'shrine_guardian' ||
    npcMask === 'shrine_altar' ||
    npcMask === 'totem'
  );
}

export function getBiomeFrameTheme(
  biome?: BiomeType,
  npcMask?: string,
  isLucky?: boolean
): PortraitTheme {
  const isPrestige = !isLucky && isChampionOrSanctuaryMask(npcMask);

  if (isPrestige) {
    return {
      isPrestige: true,
      borderColor: '#facc15',
      innerBorderColor: '#b45309',
      cornerGemColor: '#fef08a',
      badgeBgClass: 'bg-amber-400 text-stone-950 border-amber-100',
      badgeTextClass: 'text-amber-300',
      backdropTop: '#241409',
      backdropBottom: '#140b06',
      frameLabel:
        npcMask === 'shrine_guardian' || npcMask === 'shrine_altar' || npcMask === 'totem'
          ? 'SANTUÁRIO SAGRADO'
          : 'MESTRE DE BIOMA',
    };
  }

  switch (biome) {
    case 'BAMBU':
      return {
        isPrestige: false,
        borderColor: '#4ade80',
        innerBorderColor: '#166534',
        cornerGemColor: '#bbf7d0',
        badgeBgClass: 'bg-emerald-400 text-emerald-950 border-emerald-100',
        badgeTextClass: 'text-emerald-300',
        backdropTop: '#0d2618',
        backdropBottom: '#07150d',
        frameLabel: 'FLORESTA DE BAMBU',
      };
    case 'NEVE':
      return {
        isPrestige: false,
        borderColor: '#7dd3fc',
        innerBorderColor: '#0369a1',
        cornerGemColor: '#e0f2fe',
        badgeBgClass: 'bg-sky-300 text-sky-950 border-white',
        badgeTextClass: 'text-sky-300',
        backdropTop: '#0d2238',
        backdropBottom: '#071322',
        frameLabel: 'MONTANHA NEVADA',
      };
    case 'LAVA':
      return {
        isPrestige: false,
        borderColor: '#fb7185',
        innerBorderColor: '#991b1b',
        cornerGemColor: '#fed7aa',
        badgeBgClass: 'bg-rose-400 text-rose-950 border-amber-200',
        badgeTextClass: 'text-rose-300',
        backdropTop: '#2a0d12',
        backdropBottom: '#160609',
        frameLabel: 'CAMPO DE LAVA',
      };
    case 'LAGO_LOTUS':
    case 'PALACIO_AGUA':
      return {
        isPrestige: false,
        borderColor: '#2dd4bf',
        innerBorderColor: '#0f766e',
        cornerGemColor: '#ccfbf1',
        badgeBgClass: 'bg-teal-300 text-teal-950 border-cyan-100',
        badgeTextClass: 'text-teal-300',
        backdropTop: '#0b292b',
        backdropBottom: '#06161a',
        frameLabel: biome === 'PALACIO_AGUA' ? 'PALÁCIO SUBAQUÁTICO' : 'LAGO DE LÓTUS',
      };
    case 'CIDADE_SKATE':
      return {
        isPrestige: false,
        borderColor: '#c084fc',
        innerBorderColor: '#6b21a8',
        cornerGemColor: '#f3e8ff',
        badgeBgClass: 'bg-purple-400 text-purple-950 border-purple-100',
        badgeTextClass: 'text-purple-300',
        backdropTop: '#1f1035',
        backdropBottom: '#110820',
        frameLabel: 'CIDADE TANOOKI',
      };
    case 'DESERTO':
      return {
        isPrestige: false,
        borderColor: '#fbbf24',
        innerBorderColor: '#b45309',
        cornerGemColor: '#fef08a',
        badgeBgClass: 'bg-amber-300 text-amber-950 border-amber-100',
        badgeTextClass: 'text-amber-300',
        backdropTop: '#2b1a0c',
        backdropBottom: '#170d06',
        frameLabel: 'COSTA TROPICAL',
      };
    case 'VILA':
    default:
      return {
        isPrestige: false,
        borderColor: isLucky ? '#fde047' : '#e2e8f0',
        innerBorderColor: isLucky ? '#b45309' : '#475569',
        cornerGemColor: '#fde047',
        badgeBgClass: 'bg-yellow-300 text-slate-950 border-white',
        badgeTextClass: 'text-yellow-300',
        backdropTop: '#172033',
        backdropBottom: '#0c111d',
        frameLabel: 'PRAÇA TORII',
      };
  }
}

function px(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
}

function drawBackdrop48(
  ctx: CanvasRenderingContext2D,
  theme: PortraitTheme,
  expr: PortraitExpression
): void {
  px(ctx, 0, 0, 48, 48, theme.backdropBottom);
  px(ctx, 2, 2, 44, 44, theme.backdropTop);
  // Subtle horizontal pixel scanlines for 16-bit depth
  for (let y = 4; y < 44; y += 4) {
    px(ctx, 2, y, 44, 1, 'rgba(255,255,255,0.04)');
  }
  // Inner border bevel
  px(ctx, 1, 1, 46, 1, theme.innerBorderColor);
  px(ctx, 1, 46, 46, 1, theme.innerBorderColor);
  px(ctx, 1, 1, 1, 46, theme.innerBorderColor);
  px(ctx, 46, 1, 1, 46, theme.innerBorderColor);

  // Subtle ambient sparkles for prestige or happy mood
  if (theme.isPrestige || expr === 'happy') {
    px(ctx, 5, 6, 1, 3, 'rgba(253, 224, 71, 0.75)');
    px(ctx, 4, 7, 3, 1, 'rgba(253, 224, 71, 0.75)');
    px(ctx, 41, 9, 1, 3, 'rgba(253, 224, 71, 0.7)');
    px(ctx, 40, 10, 3, 1, 'rgba(253, 224, 71, 0.7)');
  }
}

function drawExpressionBadgeOverlay48(
  ctx: CanvasRenderingContext2D,
  expr: PortraitExpression
): void {
  if (expr === 'thinking') {
    // Crisp 16-bit '?' mark in top-left corner
    px(ctx, 3, 3, 5, 1, '#facc15');
    px(ctx, 7, 4, 1, 2, '#facc15');
    px(ctx, 5, 6, 2, 1, '#facc15');
    px(ctx, 5, 7, 1, 2, '#facc15');
    px(ctx, 5, 10, 1, 1, '#facc15');
  } else if (expr === 'surprised') {
    // Crisp '!' mark in top-right corner
    px(ctx, 41, 3, 2, 5, '#fb7185');
    px(ctx, 41, 9, 2, 2, '#fb7185');
    px(ctx, 38, 4, 2, 1, '#fde047');
    px(ctx, 44, 4, 2, 1, '#fde047');
  } else if (expr === 'determined') {
    // Subtle power aura pips
    px(ctx, 4, 38, 2, 4, 'rgba(251, 191, 36, 0.65)');
    px(ctx, 42, 36, 2, 5, 'rgba(251, 191, 36, 0.65)');
  } else if (expr === 'happy') {
    px(ctx, 39, 4, 1, 5, '#fde047');
    px(ctx, 37, 6, 5, 1, '#fde047');
  }
}

/**
 * Draws standard eyes + brows + mouth for 48x48 faces centered around eyeY & mouthY.
 */
function drawStandardFaceFeatures(
  ctx: CanvasRenderingContext2D,
  opts: {
    leftEyeX: number;
    rightEyeX: number;
    eyeY: number;
    mouthX: number;
    mouthY: number;
    mouthW?: number;
    eyeColor?: string;
    browColor?: string;
    mouthColor?: string;
    mouthInsideColor?: string;
    blushColor?: string;
    expr: PortraitExpression;
    blink: boolean;
    mouthOpen: boolean;
  }
): void {
  const {
    leftEyeX,
    rightEyeX,
    eyeY,
    mouthX,
    mouthY,
    mouthW = 6,
    eyeColor = OUTLINE,
    browColor = OUTLINE,
    mouthColor = OUTLINE,
    mouthInsideColor = '#991b1b',
    blushColor = '#fca5a5',
    expr,
    blink,
    mouthOpen,
  } = opts;

  // Blush cheeks
  px(ctx, leftEyeX - 2, eyeY + 4, 3, 2, blushColor);
  px(ctx, rightEyeX + 3, eyeY + 4, 3, 2, blushColor);

  // Eyes & eyebrows
  if (blink) {
    px(ctx, leftEyeX, eyeY + 2, 4, 1, OUTLINE);
    px(ctx, rightEyeX, eyeY + 2, 4, 1, OUTLINE);
  } else if (expr === 'happy') {
    // Curved (^ ^) happy eyes
    px(ctx, leftEyeX + 1, eyeY, 2, 1, OUTLINE);
    px(ctx, leftEyeX, eyeY + 1, 1, 2, OUTLINE);
    px(ctx, leftEyeX + 3, eyeY + 1, 1, 2, OUTLINE);

    px(ctx, rightEyeX + 1, eyeY, 2, 1, OUTLINE);
    px(ctx, rightEyeX, eyeY + 1, 1, 2, OUTLINE);
    px(ctx, rightEyeX + 3, eyeY + 1, 1, 2, OUTLINE);
  } else if (expr === 'surprised') {
    // High brows + wide round eyes with bright sparkle
    px(ctx, leftEyeX, eyeY - 4, 4, 1, browColor);
    px(ctx, rightEyeX, eyeY - 4, 4, 1, browColor);

    px(ctx, leftEyeX, eyeY - 1, 4, 4, '#ffffff');
    px(ctx, leftEyeX + 1, eyeY, 2, 2, eyeColor);
    px(ctx, leftEyeX + 1, eyeY, 1, 1, '#ffffff');

    px(ctx, rightEyeX, eyeY - 1, 4, 4, '#ffffff');
    px(ctx, rightEyeX + 1, eyeY, 2, 2, eyeColor);
    px(ctx, rightEyeX + 1, eyeY, 1, 1, '#ffffff');
  } else if (expr === 'determined') {
    // Slanted focused eyebrows
    px(ctx, leftEyeX - 1, eyeY - 2, 3, 1, browColor);
    px(ctx, leftEyeX + 2, eyeY - 1, 2, 1, browColor);
    px(ctx, rightEyeX + 2, eyeY - 2, 3, 1, browColor);
    px(ctx, rightEyeX, eyeY - 1, 2, 1, browColor);

    px(ctx, leftEyeX, eyeY, 4, 3, eyeColor);
    px(ctx, leftEyeX + 1, eyeY, 1, 1, '#ffffff');
    px(ctx, rightEyeX, eyeY, 4, 3, eyeColor);
    px(ctx, rightEyeX + 2, eyeY, 1, 1, '#ffffff');
  } else if (expr === 'thinking') {
    // Asymmetric brow + side-glancing pupils
    px(ctx, leftEyeX, eyeY - 2, 4, 1, browColor);
    px(ctx, rightEyeX, eyeY - 4, 4, 1, browColor);

    px(ctx, leftEyeX, eyeY, 4, 3, '#ffffff');
    px(ctx, leftEyeX + 2, eyeY, 2, 2, eyeColor);
    px(ctx, rightEyeX, eyeY, 4, 3, '#ffffff');
    px(ctx, rightEyeX + 2, eyeY, 2, 2, eyeColor);
  } else {
    // Neutral attentive eyes
    px(ctx, leftEyeX, eyeY - 2, 4, 1, browColor);
    px(ctx, rightEyeX, eyeY - 2, 4, 1, browColor);
    px(ctx, leftEyeX, eyeY, 4, 3, eyeColor);
    px(ctx, leftEyeX + 1, eyeY, 1, 1, '#ffffff');
    px(ctx, rightEyeX, eyeY, 4, 3, eyeColor);
    px(ctx, rightEyeX + 2, eyeY, 1, 1, '#ffffff');
  }

  // Mouth (2-frame animation ONLY while typing)
  if (mouthOpen) {
    px(ctx, mouthX + 1, mouthY, Math.max(2, mouthW - 2), 3, mouthInsideColor);
    px(ctx, mouthX + 1, mouthY, Math.max(2, mouthW - 2), 1, '#fb7185');
    px(ctx, mouthX, mouthY, 1, 2, mouthColor);
    px(ctx, mouthX + mouthW - 1, mouthY, 1, 2, mouthColor);
  } else if (expr === 'happy') {
    px(ctx, mouthX, mouthY, mouthW, 1, mouthColor);
    px(ctx, mouthX + 1, mouthY + 1, Math.max(2, mouthW - 2), 2, '#fb7185');
  } else if (expr === 'surprised') {
    px(ctx, mouthX + 1, mouthY, 3, 3, mouthInsideColor);
    px(ctx, mouthX + 2, mouthY + 1, 1, 1, '#fb7185');
  } else if (expr === 'thinking') {
    px(ctx, mouthX, mouthY + 1, 3, 1, mouthColor);
    px(ctx, mouthX + 3, mouthY, 3, 1, mouthColor);
  } else if (expr === 'determined') {
    px(ctx, mouthX, mouthY + 1, mouthW - 1, 1, mouthColor);
    px(ctx, mouthX + mouthW - 2, mouthY, 2, 1, mouthColor);
  } else {
    px(ctx, mouthX + 1, mouthY + 1, Math.max(2, mouthW - 2), 1, mouthColor);
  }
}

function drawLucky48(
  ctx: CanvasRenderingContext2D,
  expr: PortraitExpression,
  blink: boolean,
  mouthOpen: boolean
): void {
  // Ears (left orange/black calico, right dark charcoal)
  px(ctx, 7, 4, 9, 11, OUTLINE);
  px(ctx, 8, 5, 7, 9, '#f39c12');
  px(ctx, 10, 7, 4, 5, '#f4a6b8');

  px(ctx, 32, 4, 9, 11, OUTLINE);
  px(ctx, 33, 5, 7, 9, '#2b211e');
  px(ctx, 34, 7, 4, 5, '#f4a6b8');

  // Tunic & crimson ninja scarf
  px(ctx, 8, 35, 32, 12, OUTLINE);
  px(ctx, 10, 37, 28, 10, '#1d3557');
  px(ctx, 14, 38, 20, 9, '#254a7c');
  px(ctx, 12, 33, 24, 6, OUTLINE);
  px(ctx, 13, 34, 22, 4, '#e63946');
  px(ctx, 15, 35, 18, 2, '#ff6b78');
  // Scarf tail
  px(ctx, 33, 35, 6, 8, OUTLINE);
  px(ctx, 34, 36, 4, 6, '#e63946');

  // Head silhouette & calico markings
  px(ctx, 8, 12, 32, 23, OUTLINE);
  px(ctx, 10, 14, 28, 19, '#fffdf9');
  // Calico patches
  px(ctx, 10, 14, 10, 8, '#f39c12');
  px(ctx, 11, 15, 7, 5, '#fbbf24');
  px(ctx, 28, 14, 10, 9, '#2b211e');
  px(ctx, 30, 15, 6, 6, '#43342f');
  // Chin shadow
  px(ctx, 12, 30, 24, 3, '#e8dfd1');

  // Nose + whiskers
  px(ctx, 22, 25, 4, 2, '#f43f5e');
  px(ctx, 5, 23, 5, 1, '#94a3b8');
  px(ctx, 5, 27, 5, 1, '#94a3b8');
  px(ctx, 38, 23, 5, 1, '#94a3b8');
  px(ctx, 38, 27, 5, 1, '#94a3b8');

  drawStandardFaceFeatures(ctx, {
    leftEyeX: 15,
    rightEyeX: 29,
    eyeY: 22,
    mouthX: 21,
    mouthY: 28,
    mouthW: 6,
    eyeColor: OUTLINE,
    browColor: OUTLINE_SOFT,
    mouthColor: OUTLINE,
    blushColor: '#fca5a5',
    expr,
    blink,
    mouthOpen,
  });
}

function drawNpc48(
  ctx: CanvasRenderingContext2D,
  mask: string,
  variantColor: string | undefined,
  expr: PortraitExpression,
  blink: boolean,
  mouthOpen: boolean
): void {
  switch (mask) {
    case 'tengu': {
      // Shoulders
      px(ctx, 10, 35, 28, 12, OUTLINE);
      px(ctx, 12, 37, 24, 10, '#15803d');
      px(ctx, 17, 37, 14, 10, '#f8fafc');
      // Head
      px(ctx, 12, 11, 24, 25, OUTLINE);
      px(ctx, 14, 13, 20, 21, '#dc2626');
      px(ctx, 15, 14, 18, 4, '#ef4444');
      // Tokin cap
      px(ctx, 18, 3, 12, 9, OUTLINE);
      px(ctx, 20, 4, 8, 7, '#0f172a');
      px(ctx, 22, 6, 4, 4, '#facc15');
      // Thick white brows
      const browLift = expr === 'surprised' ? -2 : 0;
      px(ctx, 14, 16 + browLift, 8, 3, '#f8fafc');
      px(ctx, 26, 16 + browLift, 8, 3, '#f8fafc');
      // Eyes
      if (blink) {
        px(ctx, 16, 21, 4, 1, OUTLINE);
        px(ctx, 28, 21, 4, 1, OUTLINE);
      } else if (expr === 'happy') {
        px(ctx, 16, 20, 4, 2, '#facc15');
        px(ctx, 28, 20, 4, 2, '#facc15');
      } else {
        px(ctx, 16, 20, 4, 3, '#facc15');
        px(ctx, 17, 21, 2, 2, OUTLINE);
        px(ctx, 28, 20, 4, 3, '#facc15');
        px(ctx, 29, 21, 2, 2, OUTLINE);
      }
      // Iconic long nose
      px(ctx, 18, 23, 12, 4, '#ef4444');
      px(ctx, 6, 23, 12, 5, '#b91c1c');
      px(ctx, 4, 23, 3, 4, '#facc15');
      // White beard + expressive mouth
      px(ctx, 14, 28, 20, 9, '#f8fafc');
      if (mouthOpen) {
        px(ctx, 20, 29, 8, 4, '#450a0a');
      } else if (expr === 'surprised') {
        px(ctx, 22, 29, 4, 4, '#7f1d1d');
      } else if (expr === 'happy') {
        px(ctx, 19, 29, 10, 3, '#991b1b');
      } else {
        px(ctx, 20, 30, 8, 2, '#991b1b');
      }
      break;
    }

    case 'raposa': {
      // Shoulders
      px(ctx, 9, 34, 30, 13, OUTLINE);
      px(ctx, 11, 36, 26, 11, '#0d9488');
      px(ctx, 18, 36, 12, 11, '#115e59');
      // Ears
      px(ctx, 10, 4, 8, 12, OUTLINE);
      px(ctx, 12, 6, 4, 8, '#ea580c');
      px(ctx, 30, 4, 8, 12, OUTLINE);
      px(ctx, 32, 6, 4, 8, '#ea580c');
      // Fox face
      px(ctx, 10, 12, 28, 23, OUTLINE);
      px(ctx, 12, 14, 24, 19, '#f97316');
      px(ctx, 14, 23, 20, 10, '#fffdf9');
      px(ctx, 22, 14, 4, 4, '#dc2626'); // Shinto forehead mark
      px(ctx, 22, 26, 4, 2, OUTLINE); // nose
      drawStandardFaceFeatures(ctx, {
        leftEyeX: 15,
        rightEyeX: 29,
        eyeY: 20,
        mouthX: 21,
        mouthY: 29,
        mouthW: 6,
        eyeColor: '#f59e0b',
        browColor: '#9a3412',
        mouthColor: '#9a3412',
        blushColor: '#fdba74',
        expr,
        blink,
        mouthOpen,
      });
      break;
    }

    case 'tanuki': {
      px(ctx, 10, 35, 28, 12, OUTLINE);
      px(ctx, 12, 37, 24, 10, '#7c3aed');
      // Ears
      px(ctx, 10, 8, 6, 8, '#78350f');
      px(ctx, 32, 8, 6, 8, '#78350f');
      // Head
      px(ctx, 10, 13, 28, 22, OUTLINE);
      px(ctx, 12, 15, 24, 18, '#a16207');
      // Purple skate cap + magic leaf
      px(ctx, 12, 9, 24, 7, '#6b21a8');
      px(ctx, 30, 6, 8, 4, '#22c55e');
      // Tanuki eye mask & cream muzzle
      px(ctx, 14, 18, 20, 7, '#3e1a06');
      px(ctx, 18, 25, 12, 8, '#fef3c7');
      px(ctx, 22, 26, 4, 2, OUTLINE);
      drawStandardFaceFeatures(ctx, {
        leftEyeX: 16,
        rightEyeX: 28,
        eyeY: 20,
        mouthX: 21,
        mouthY: 29,
        mouthW: 6,
        eyeColor: '#ffffff',
        browColor: '#fef3c7',
        mouthColor: '#78350f',
        blushColor: '#f59e0b',
        expr,
        blink,
        mouthOpen,
      });
      break;
    }

    case 'fukuro': {
      px(ctx, 10, 35, 28, 12, OUTLINE);
      px(ctx, 12, 37, 24, 10, '#0369a1');
      // Owl tufts
      px(ctx, 8, 8, 8, 8, '#0284c7');
      px(ctx, 32, 8, 8, 8, '#0284c7');
      // Head
      px(ctx, 10, 12, 28, 23, OUTLINE);
      px(ctx, 12, 14, 24, 19, '#38bdf8');
      px(ctx, 16, 25, 16, 8, '#f8fafc');
      // Golden mountain goggles
      px(ctx, 12, 17, 10, 8, '#facc15');
      px(ctx, 26, 17, 10, 8, '#facc15');
      px(ctx, 22, 19, 4, 2, '#facc15');
      px(ctx, 14, 19, 6, 4, '#0c4a6e');
      px(ctx, 28, 19, 6, 4, '#0c4a6e');
      if (blink) {
        px(ctx, 15, 21, 4, 1, '#e0f2fe');
        px(ctx, 29, 21, 4, 1, '#e0f2fe');
      } else if (expr === 'happy') {
        px(ctx, 15, 20, 4, 2, '#38bdf8');
        px(ctx, 29, 20, 4, 2, '#38bdf8');
      } else {
        px(ctx, 15, 19, 4, 3, '#38bdf8');
        px(ctx, 16, 19, 2, 2, '#ffffff');
        px(ctx, 29, 19, 4, 3, '#38bdf8');
        px(ctx, 30, 19, 2, 2, '#ffffff');
      }
      // Beak
      px(ctx, 22, 25, 4, mouthOpen ? 6 : expr === 'surprised' ? 5 : 4, '#f59e0b');
      break;
    }

    case 'peixe': {
      px(ctx, 10, 35, 28, 12, OUTLINE);
      px(ctx, 12, 37, 24, 10, '#1d4ed8');
      px(ctx, 8, 10, 32, 27, '#0d9488');
      // Golden tiara + sea pearl
      px(ctx, 16, 6, 16, 5, '#fbbf24');
      px(ctx, 22, 4, 4, 4, '#38bdf8');
      px(ctx, 12, 14, 24, 20, '#fef3c7');
      px(ctx, 12, 14, 24, 4, '#0f766e');
      drawStandardFaceFeatures(ctx, {
        leftEyeX: 16,
        rightEyeX: 28,
        eyeY: 21,
        mouthX: 21,
        mouthY: 29,
        mouthW: 6,
        eyeColor: '#0284c7',
        browColor: '#0f766e',
        mouthColor: '#be123c',
        blushColor: '#fda4af',
        expr,
        blink,
        mouthOpen,
      });
      break;
    }

    case 'passaro': {
      px(ctx, 10, 35, 28, 12, OUTLINE);
      px(ctx, 12, 37, 24, 10, '#ea580c');
      // Fiery plumage hair
      px(ctx, 8, 4, 32, 14, '#dc2626');
      px(ctx, 14, 6, 20, 8, '#f59e0b');
      px(ctx, 12, 14, 24, 21, OUTLINE);
      px(ctx, 14, 16, 20, 17, '#d97706');
      px(ctx, 14, 14, 20, 4, '#f97316');
      px(ctx, 22, 14, 4, 4, '#facc15');
      drawStandardFaceFeatures(ctx, {
        leftEyeX: 16,
        rightEyeX: 28,
        eyeY: 21,
        mouthX: 20,
        mouthY: 28,
        mouthW: 8,
        eyeColor: '#fef08a',
        browColor: '#7c2d12',
        mouthColor: '#fef2f2',
        mouthInsideColor: '#7f1d1d',
        blushColor: '#fb7185',
        expr,
        blink,
        mouthOpen,
      });
      break;
    }

    case 'oni': {
      // Aka-Oni (Left) & Ao-Oni (Right) duo portrait
      px(ctx, 4, 35, 18, 12, OUTLINE);
      px(ctx, 6, 37, 14, 10, '#991b1b');
      px(ctx, 26, 35, 18, 12, OUTLINE);
      px(ctx, 28, 37, 14, 10, '#1d4ed8');
      // Horns
      px(ctx, 10, 7, 5, 8, '#fef3c7');
      px(ctx, 28, 7, 4, 8, '#fef3c7');
      px(ctx, 38, 7, 4, 8, '#fef3c7');
      // Heads
      px(ctx, 4, 14, 18, 21, OUTLINE);
      px(ctx, 6, 16, 14, 17, '#dc2626');
      px(ctx, 6, 14, 14, 4, '#0f172a');

      px(ctx, 26, 14, 18, 21, OUTLINE);
      px(ctx, 28, 16, 14, 17, '#2563eb');
      px(ctx, 28, 14, 14, 4, '#0f172a');

      // Eyes for duo
      if (blink) {
        px(ctx, 8, 22, 4, 1, OUTLINE);
        px(ctx, 14, 22, 4, 1, OUTLINE);
        px(ctx, 30, 22, 4, 1, OUTLINE);
        px(ctx, 36, 22, 4, 1, OUTLINE);
      } else {
        const eyeY = expr === 'surprised' ? 20 : 21;
        px(ctx, 8, eyeY, 4, 3, '#fef08a');
        px(ctx, 14, eyeY, 4, 3, '#fef08a');
        px(ctx, 30, eyeY, 4, 3, '#fef08a');
        px(ctx, 36, eyeY, 4, 3, '#fef08a');
      }
      // Fangs & duo mouths
      const mH = mouthOpen ? 4 : expr === 'surprised' ? 3 : 2;
      px(ctx, 10, 28, 6, mH, '#ffffff');
      px(ctx, 32, 28, 6, mH, '#ffffff');
      break;
    }

    case 'ushi': {
      px(ctx, 8, 35, 32, 12, OUTLINE);
      px(ctx, 10, 37, 28, 10, '#1d4ed8');
      px(ctx, 6, 6, 8, 8, '#fffdf9');
      px(ctx, 34, 6, 8, 8, '#fffdf9');
      px(ctx, 12, 12, 24, 23, OUTLINE);
      px(ctx, 14, 14, 20, 19, '#5c3a21');
      px(ctx, 16, 24, 16, 9, '#d6b394');
      px(ctx, 22, 30, 4, 3, '#fbbf24');
      drawStandardFaceFeatures(ctx, {
        leftEyeX: 16,
        rightEyeX: 28,
        eyeY: 18,
        mouthX: 21,
        mouthY: 26,
        mouthW: 6,
        eyeColor: OUTLINE,
        browColor: '#29170b',
        mouthColor: '#451a03',
        blushColor: '#d97706',
        expr,
        blink,
        mouthOpen,
      });
      break;
    }

    case 'karasu': {
      px(ctx, 8, 35, 32, 12, OUTLINE);
      px(ctx, 10, 37, 28, 10, '#b91c1c');
      px(ctx, 12, 12, 24, 23, OUTLINE);
      px(ctx, 14, 14, 20, 19, '#1e293b');
      drawStandardFaceFeatures(ctx, {
        leftEyeX: 16,
        rightEyeX: 28,
        eyeY: 19,
        mouthX: 20,
        mouthY: 25,
        mouthW: 8,
        eyeColor: '#ffffff',
        browColor: '#94a3b8',
        mouthColor: '#facc15',
        mouthInsideColor: '#7f1d1d',
        blushColor: '#ef4444',
        expr,
        blink,
        mouthOpen,
      });
      // Golden beak tip
      px(ctx, 21, 24, 6, mouthOpen ? 5 : 4, '#facc15');
      if (mouthOpen) px(ctx, 22, 26, 4, 2, '#7f1d1d');
      break;
    }

    case 'inari': {
      px(ctx, 8, 35, 32, 12, OUTLINE);
      px(ctx, 10, 37, 28, 10, '#d97706');
      px(ctx, 10, 4, 8, 10, '#fffdf9');
      px(ctx, 12, 6, 4, 4, '#f59e0b');
      px(ctx, 30, 4, 8, 10, '#fffdf9');
      px(ctx, 32, 6, 4, 4, '#f59e0b');
      px(ctx, 12, 12, 24, 23, OUTLINE);
      px(ctx, 14, 14, 20, 19, '#fffdf9');
      px(ctx, 22, 14, 4, 4, '#d97706');
      px(ctx, 22, 26, 4, 2, OUTLINE);
      drawStandardFaceFeatures(ctx, {
        leftEyeX: 16,
        rightEyeX: 28,
        eyeY: 21,
        mouthX: 21,
        mouthY: 29,
        mouthW: 6,
        eyeColor: '#78350f',
        browColor: '#b45309',
        mouthColor: '#b45309',
        blushColor: '#fdba74',
        expr,
        blink,
        mouthOpen,
      });
      break;
    }

    case 'kappa': {
      px(ctx, 8, 35, 32, 12, OUTLINE);
      px(ctx, 10, 37, 28, 10, '#15803d');
      px(ctx, 18, 37, 12, 10, '#fef08a');
      px(ctx, 12, 12, 24, 23, OUTLINE);
      px(ctx, 14, 14, 20, 19, '#4ade80');
      px(ctx, 16, 10, 16, 4, '#38bdf8');
      drawStandardFaceFeatures(ctx, {
        leftEyeX: 16,
        rightEyeX: 28,
        eyeY: 19,
        mouthX: 20,
        mouthY: 25,
        mouthW: 8,
        eyeColor: OUTLINE,
        browColor: '#166534',
        mouthColor: '#facc15',
        blushColor: '#86efac',
        expr,
        blink,
        mouthOpen,
      });
      px(ctx, 20, 24, 8, mouthOpen ? 5 : 4, '#facc15');
      if (mouthOpen) px(ctx, 22, 26, 4, 2, '#78350f');
      break;
    }

    case 'leaderboard': {
      px(ctx, 6, 8, 36, 32, OUTLINE);
      px(ctx, 8, 10, 32, 28, '#78350f');
      px(ctx, 10, 12, 28, 24, '#f5e6c8');
      px(ctx, 12, 16, 20, 4, '#1d4ed8');
      px(ctx, 12, 22, 24, 4, '#b91c1c');
      px(ctx, 12, 28, 16, 4, '#d97706');
      px(ctx, 12, 33, 22, 2, '#15803d');
      break;
    }

    case 'signpost': {
      px(ctx, 20, 30, 8, 14, OUTLINE);
      px(ctx, 22, 30, 4, 14, '#78350f');
      px(ctx, 6, 12, 36, 20, OUTLINE);
      px(ctx, 8, 14, 32, 16, '#d97706');
      px(ctx, 10, 18, 28, 8, '#fef3c7');
      px(ctx, 4, 8, 40, 4, '#334155');
      px(ctx, 14, 20, 16, 4, '#b91c1c');
      px(ctx, 26, 18, 4, 8, '#b91c1c');
      break;
    }

    case 'shrine_guardian': {
      px(ctx, 18, 4, 12, 8, '#1e293b'); // eboshi hat
      px(ctx, 14, 10, 20, 2, '#facc15');
      px(ctx, 14, 12, 20, 18, '#fde68a');
      px(ctx, 16, 24, 16, 8, '#f8fafc'); // white beard
      px(ctx, 10, 32, 28, 14, '#f8fafc');
      px(ctx, 16, 34, 16, 12, '#d97706');
      drawStandardFaceFeatures(ctx, {
        leftEyeX: 16,
        rightEyeX: 28,
        eyeY: 18,
        mouthX: 21,
        mouthY: 26,
        mouthW: 6,
        eyeColor: OUTLINE,
        browColor: '#e2e8f0',
        mouthColor: '#b45309',
        blushColor: '#fdba74',
        expr,
        blink,
        mouthOpen,
      });
      break;
    }

    case 'shrine_altar': {
      px(ctx, 20, 6, 8, 10, '#fef08a');
      px(ctx, 22, 8, 4, 6, '#ffffff');
      px(ctx, 12, 16, 24, 6, '#eab308');
      px(ctx, 10, 22, 28, 18, '#78716c');
      px(ctx, 14, 26, 4, 4, '#10b981');
      px(ctx, 20, 26, 4, 4, '#38bdf8');
      px(ctx, 26, 26, 4, 4, '#ef4444');
      px(ctx, 32, 26, 3, 4, '#f59e0b');
      px(ctx, 6, 40, 36, 6, '#475569');
      break;
    }

    default: {
      if (mask.startsWith('villager_')) {
        const col = variantColor || '#fbbf24';
        px(ctx, 10, 35, 28, 12, OUTLINE);
        px(ctx, 12, 37, 24, 10, col);
        px(ctx, 12, 12, 24, 23, OUTLINE);

        if (mask === 'villager_kodama') {
          px(ctx, 14, 14, 20, 19, '#f8fafc');
          if (col === '#a7f3d0') {
            px(ctx, 8, 8, 4, 4, '#00f5d4');
            px(ctx, 36, 10, 4, 4, '#52b788');
          }
          drawStandardFaceFeatures(ctx, {
            leftEyeX: 16,
            rightEyeX: 28,
            eyeY: 20,
            mouthX: 21,
            mouthY: 28,
            mouthW: 6,
            eyeColor: OUTLINE,
            browColor: '#94a3b8',
            mouthColor: OUTLINE,
            blushColor: '#a7f3d0',
            expr,
            blink,
            mouthOpen,
          });
        } else if (mask === 'villager_kappa_pescador') {
          px(ctx, 14, 14, 20, 19, '#4ade80');
          px(ctx, 18, 10, 12, 4, '#38bdf8');
          drawStandardFaceFeatures(ctx, {
            leftEyeX: 16,
            rightEyeX: 28,
            eyeY: 20,
            mouthX: 20,
            mouthY: 27,
            mouthW: 8,
            eyeColor: OUTLINE,
            browColor: '#166534',
            mouthColor: '#facc15',
            blushColor: '#86efac',
            expr,
            blink,
            mouthOpen,
          });
        } else if (mask === 'villager_kitsune_jovem' || mask === 'villager_kitsune_ferreiro') {
          if (mask === 'villager_kitsune_ferreiro' && col === '#ff5400') {
            px(ctx, 14, 6, 4, 6, '#ffbd00');
            px(ctx, 30, 6, 4, 6, '#ffbd00');
            px(ctx, 14, 13, 20, 20, '#ff5400');
            px(ctx, 12, 12, 24, 5, '#1e293b');
            px(ctx, 22, 38, 4, 6, '#cbd5e1');
            drawStandardFaceFeatures(ctx, {
              leftEyeX: 16,
              rightEyeX: 28,
              eyeY: 21,
              mouthX: 20,
              mouthY: 28,
              mouthW: 8,
              eyeColor: '#fef08a',
              browColor: '#7c2d12',
              mouthColor: '#ffffff',
              blushColor: '#fb7185',
              expr,
              blink,
              mouthOpen,
            });
          } else if (mask === 'villager_kitsune_ferreiro' && col === '#00f5d4') {
            px(ctx, 12, 4, 6, 8, '#f97316');
            px(ctx, 30, 4, 6, 8, '#f97316');
            px(ctx, 14, 12, 20, 21, '#fffbeb');
            px(ctx, 12, 12, 24, 6, '#b45309');
            px(ctx, 14, 12, 8, 6, '#facc15');
            px(ctx, 26, 12, 8, 6, '#facc15');
            px(ctx, 16, 14, 4, 2, '#00f5d4');
            px(ctx, 28, 14, 4, 2, '#00f5d4');
            px(ctx, 20, 38, 8, 6, '#00f5d4');
            px(ctx, 22, 40, 4, 4, '#ff4d00');
            drawStandardFaceFeatures(ctx, {
              leftEyeX: 16,
              rightEyeX: 28,
              eyeY: 22,
              mouthX: 21,
              mouthY: 28,
              mouthW: 6,
              eyeColor: OUTLINE,
              browColor: '#9a3412',
              mouthColor: '#ea580c',
              blushColor: '#fda4af',
              expr,
              blink,
              mouthOpen,
            });
          } else {
            const earCol = mask === 'villager_kitsune_ferreiro' ? '#f97316' : '#ea580c';
            px(ctx, 12, 6, 6, 8, earCol);
            px(ctx, 30, 6, 6, 8, earCol);
            px(ctx, 14, 14, 20, 19, mask === 'villager_kitsune_ferreiro' ? '#fffbeb' : '#f97316');
            if (mask === 'villager_kitsune_jovem') px(ctx, 16, 24, 16, 9, '#fffbeb');
            drawStandardFaceFeatures(ctx, {
              leftEyeX: 16,
              rightEyeX: 28,
              eyeY: 20,
              mouthX: 21,
              mouthY: 28,
              mouthW: 6,
              eyeColor: OUTLINE,
              browColor: '#7c2d12',
              mouthColor: '#991b1b',
              blushColor: '#fca5a5',
              expr,
              blink,
              mouthOpen,
            });
          }
        } else if (mask === 'villager_criatura_costeira') {
          px(ctx, 10, 16, 28, 20, col);
          px(ctx, 16, 10, 6, 6, '#fbbf24');
          px(ctx, 26, 10, 6, 6, '#fbbf24');
          drawStandardFaceFeatures(ctx, {
            leftEyeX: 17,
            rightEyeX: 27,
            eyeY: 13,
            mouthX: 20,
            mouthY: 27,
            mouthW: 8,
            eyeColor: OUTLINE,
            browColor: OUTLINE,
            mouthColor: OUTLINE,
            blushColor: '#fda4af',
            expr,
            blink,
            mouthOpen,
          });
        } else if (mask === 'villager_samurai_arqueiro') {
          px(ctx, 10, 8, 28, 10, '#1e3a8a');
          px(ctx, 8, 14, 32, 4, '#1d4ed8');
          px(ctx, 20, 4, 8, 4, '#facc15');
          px(ctx, 14, 16, 20, 17, '#fde68a');
          px(ctx, 10, 36, 28, 11, '#1e3a8a');
          px(ctx, 18, 38, 12, 6, '#e63946');
          drawStandardFaceFeatures(ctx, {
            leftEyeX: 16,
            rightEyeX: 28,
            eyeY: 21,
            mouthX: 21,
            mouthY: 28,
            mouthW: 6,
            eyeColor: OUTLINE,
            browColor: '#1e293b',
            mouthColor: '#78350f',
            blushColor: '#fda4af',
            expr,
            blink,
            mouthOpen,
          });
        } else if (mask === 'villager_artesao_naval') {
          px(ctx, 12, 8, 24, 8, '#292524');
          px(ctx, 14, 14, 20, 19, '#fde68a');
          px(ctx, 12, 12, 24, 4, '#f8fafc');
          px(ctx, 14, 38, 20, 9, '#9a3412');
          px(ctx, 20, 38, 8, 8, '#f8fafc');
          drawStandardFaceFeatures(ctx, {
            leftEyeX: 16,
            rightEyeX: 28,
            eyeY: 20,
            mouthX: 21,
            mouthY: 28,
            mouthW: 6,
            eyeColor: OUTLINE,
            browColor: '#292524',
            mouthColor: '#78350f',
            blushColor: '#fda4af',
            expr,
            blink,
            mouthOpen,
          });
        } else if (mask === 'villager_ama_mergulhadora') {
          px(ctx, 10, 6, 28, 10, '#f8fafc');
          px(ctx, 8, 12, 4, 8, '#e2e8f0');
          px(ctx, 14, 14, 20, 19, '#fde68a');
          px(ctx, 12, 12, 24, 4, '#0077b6');
          px(ctx, 12, 38, 24, 9, '#f8fafc');
          px(ctx, 20, 38, 8, 4, '#ff8fab');
          drawStandardFaceFeatures(ctx, {
            leftEyeX: 16,
            rightEyeX: 28,
            eyeY: 20,
            mouthX: 21,
            mouthY: 28,
            mouthW: 6,
            eyeColor: OUTLINE,
            browColor: '#0f172a',
            mouthColor: '#be123c',
            blushColor: '#fda4af',
            expr,
            blink,
            mouthOpen,
          });
        } else if (
          mask === 'villager_kijimuna_corredor' ||
          mask === 'villager_kijimuna_taiko'
        ) {
          // Kijimuna tropical island spirits with flame-orange hair & headband
          px(ctx, 10, 6, 28, 12, '#ea580c');
          px(ctx, 14, 8, 20, 6, '#facc15');
          px(ctx, 14, 14, 20, 19, '#fdba74');
          px(ctx, 12, 13, 24, 3, mask === 'villager_kijimuna_taiko' ? '#dc2626' : '#0284c7');
          drawStandardFaceFeatures(ctx, {
            leftEyeX: 16,
            rightEyeX: 28,
            eyeY: 20,
            mouthX: 21,
            mouthY: 28,
            mouthW: 6,
            eyeColor: OUTLINE,
            browColor: '#9a3412',
            mouthColor: '#7c2d12',
            blushColor: '#fb7185',
            expr,
            blink,
            mouthOpen,
          });
        } else if (mask === 'villager_botanica_selva' || mask === 'villager_faroleiro') {
          if (mask === 'villager_faroleiro') {
            px(ctx, 10, 7, 28, 7, '#0f172a');
            px(ctx, 18, 8, 12, 3, '#facc15');
            px(ctx, 14, 14, 20, 19, '#fde68a');
            px(ctx, 16, 25, 16, 7, '#cbd5e1');
          } else {
            px(ctx, 10, 7, 28, 7, '#15803d');
            px(ctx, 30, 6, 6, 6, '#f472b6'); // tropical blossom
            px(ctx, 14, 14, 20, 19, '#fde68a');
          }
          drawStandardFaceFeatures(ctx, {
            leftEyeX: 16,
            rightEyeX: 28,
            eyeY: 20,
            mouthX: 21,
            mouthY: 28,
            mouthW: 6,
            eyeColor: OUTLINE,
            browColor: '#1e293b',
            mouthColor: '#78350f',
            blushColor: '#fda4af',
            expr,
            blink,
            mouthOpen,
          });
        } else if (mask === 'time_keeper') {
          // Cronometrista Tokei (capuz índigo & óculos dourados de relojoaria)
          px(ctx, 10, 8, 28, 10, '#1e3a8a');
          px(ctx, 12, 6, 24, 5, '#1d4ed8');
          px(ctx, 14, 15, 20, 18, '#fde68a');
          // Óculos dourados de cronometrista na testa
          px(ctx, 13, 12, 8, 5, '#f59e0b');
          px(ctx, 27, 12, 8, 5, '#f59e0b');
          px(ctx, 15, 13, 4, 3, '#38bdf8');
          px(ctx, 29, 13, 4, 3, '#38bdf8');
          px(ctx, 21, 14, 6, 2, '#facc15');
          // Gola & medalhão cronómetro
          px(ctx, 12, 36, 24, 11, '#0f172a');
          px(ctx, 20, 38, 8, 8, '#f59e0b');
          px(ctx, 22, 40, 4, 4, '#fef3c7');
          drawStandardFaceFeatures(ctx, {
            leftEyeX: 16,
            rightEyeX: 28,
            eyeY: 22,
            mouthX: 21,
            mouthY: 29,
            mouthW: 6,
            eyeColor: OUTLINE,
            browColor: '#1e3a8a',
            mouthColor: '#9a3412',
            blushColor: '#fda4af',
            expr,
            blink,
            mouthOpen,
          });
        } else {
          // Aldeão Quimono / Tanuki Aprendiz / Yuki Explorer
          px(
            ctx,
            14,
            14,
            20,
            19,
            mask === 'villager_tanuki_aprendiz' ? '#a16207' : '#fde68a'
          );
          if (mask === 'villager_aldeao_quimono') {
            if (col === '#15803d') {
              px(ctx, 12, 8, 24, 6, '#ca8a04');
              px(ctx, 12, 14, 24, 3, '#ffffff');
            } else if (col === '#047857') {
              px(ctx, 14, 8, 20, 6, '#cbd5e1');
              px(ctx, 18, 29, 12, 4, '#f8fafc');
            } else {
              px(ctx, 6, 8, 36, 6, '#eab308');
            }
          }
          if (mask === 'villager_tanuki_aprendiz') {
            px(ctx, 12, 10, 24, 6, col);
          }
          if (mask === 'villager_yuki_explorer') {
            if (col === '#38bdf8') {
              px(ctx, 10, 10, 28, 23, '#e0f2fe');
              px(ctx, 12, 12, 24, 19, '#bae6fd');
              px(ctx, 14, 16, 20, 15, '#fef9c3');
              px(ctx, 14, 36, 20, 10, '#0284c7');
            } else if (col === '#f77f00') {
              px(ctx, 12, 12, 24, 21, '#f1f5f9');
              px(ctx, 14, 16, 20, 15, '#fecaca');
              px(ctx, 16, 8, 16, 5, '#ffffff');
            } else {
              px(ctx, 10, 10, 28, 6, col);
            }
          }
          drawStandardFaceFeatures(ctx, {
            leftEyeX: 16,
            rightEyeX: 28,
            eyeY: 20,
            mouthX: 21,
            mouthY: 28,
            mouthW: 6,
            eyeColor: OUTLINE,
            browColor: '#3f2e21',
            mouthColor: '#78350f',
            blushColor: '#fda4af',
            expr,
            blink,
            mouthOpen,
          });
        }
      } else {
        // Totem Guia
        px(ctx, 12, 10, 24, 34, OUTLINE);
        px(ctx, 14, 12, 20, 30, '#64748b');
        px(ctx, 14, 16, 20, 4, '#fbbf24');
        px(ctx, 20, 4, 8, 6, '#fef08a');
        px(ctx, 22, 6, 4, 3, '#ffffff');
        drawStandardFaceFeatures(ctx, {
          leftEyeX: 17,
          rightEyeX: 27,
          eyeY: 22,
          mouthX: 20,
          mouthY: 30,
          mouthW: 8,
          eyeColor: '#facc15',
          browColor: '#fbbf24',
          mouthColor: '#0f172a',
          blushColor: '#94a3b8',
          expr,
          blink,
          mouthOpen,
        });
      }
      break;
    }
  }
}

/**
 * Renders a 48x48 pixel-art character portrait with 5 facial expressions,
 * blink state, and 2-frame mouth animation synchronized only while typing.
 */
export function renderCharacterPortrait48(
  ctx: CanvasRenderingContext2D,
  opts: PortraitRenderOptions
): void {
  const expr = normalizePortraitExpression(opts.expression);
  const theme = getBiomeFrameTheme(opts.biome, opts.npcMask, opts.speaker === 'LUCKY');
  const blink = Boolean(opts.isBlinking) && !opts.isTyping;
  const mouthOpen = Boolean(opts.isTyping) && Boolean(opts.mouthOpen);

  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, PORTRAIT_INTERNAL_SIZE, PORTRAIT_INTERNAL_SIZE);

  drawBackdrop48(ctx, theme, expr);

  if (opts.speaker === 'LUCKY') {
    drawLucky48(ctx, expr, blink, mouthOpen);
  } else {
    drawNpc48(ctx, opts.npcMask ?? 'totem', opts.variantColor, expr, blink, mouthOpen);
  }

  drawExpressionBadgeOverlay48(ctx, expr);
}
