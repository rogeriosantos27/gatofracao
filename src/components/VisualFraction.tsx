/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  BarModelStepSpec,
  DecimalGridStepSpec,
  DivisionMeasureStepSpec,
  ExpressionCoconutTerm,
  ExpressionStepsSpec,
  FractionOperationSpec,
  FractionVisualType,
  LighthouseBeamStepSpec,
  MultiplicationStepSpec,
  NumberLineStepSpec,
  PearlColorKind,
  ProbabilityBasketStepSpec,
  RatioBarsStepSpec,
  SecondaryBarSpec,
  ShipBlueprintStepSpec,
  TaikoDrumStepSpec,
} from '../minigameManager';
import { Som } from '../sound';

export interface VisualFractionProps {
  type: FractionVisualType;
  numerator: number;
  denominator: number;
  theme?: string;
  interactive?: boolean;
  selectedCount?: number;
  onChangeSelected?: (nextCount: number) => void;
  disabled?: boolean;
  shakeActive?: boolean;
  compact?: boolean;
  labelOverride?: string;
  secondaryBar?: SecondaryBarSpec;
  numberLineSpec?: NumberLineStepSpec;
  simplifiedNumerator?: number;
  simplifiedDenominator?: number;
  showSimplified?: boolean;
  operationSpec?: FractionOperationSpec;
  alignCommonDenominator?: boolean;
  operationSolved?: boolean;
  multiplicationSpec?: MultiplicationStepSpec;
  divisionSpec?: DivisionMeasureStepSpec;
  showDivisionSlices?: boolean;
  decimalGridSpec?: DecimalGridStepSpec;
  ratioSpec?: RatioBarsStepSpec;
  blueprintScaleSpec?: ShipBlueprintStepSpec;
  probabilitySpec?: ProbabilityBasketStepSpec;
  showProbabilityHint?: boolean;
  expressionSpec?: ExpressionStepsSpec;
  showExpressionHint?: boolean;
  barModelSpec?: BarModelStepSpec;
  showBarModelHint?: boolean;
  taikoSpec?: TaikoDrumStepSpec;
  showTaikoHint?: boolean;
  lighthouseSpec?: LighthouseBeamStepSpec;
  showLighthouseHint?: boolean;
  setTotalItems?: number;
  setItemVariant?: 'stone' | 'crystal' | 'yuzu';
  showSetGroupFrames?: boolean;
  allowImproperUnits?: boolean;
  hideReadout?: boolean;
}

interface ThemeStyle {
  filled: string;
  filledHighlight: string;
  empty: string;
  border: string;
  rim: string;
  label: string;
}

function getThemeStyle(theme?: string): ThemeStyle {
  switch (theme) {
    case 'bamboo':
    case 'bamboo_cane':
      return {
        filled: '#2ecc71',
        filledHighlight: '#86efac',
        empty: '#d4a373',
        border: '#14532d',
        rim: '#3f2305',
        label: 'Cana de Bambu',
      };
    case 'kodama_stones':
      return {
        filled: '#00f5d4',
        filledHighlight: '#a5f3fc',
        empty: '#52b788',
        border: '#1b4332',
        rim: '#2d6a4f',
        label: 'Pedras Rúnicas',
      };
    case 'matcha_bowl':
      return {
        filled: '#70e000',
        filledHighlight: '#ccff33',
        empty: '#f5ebe0',
        border: '#3f2e21',
        rim: '#6c584c',
        label: 'Tigela Chawan',
      };
    case 'bamboo_sprout':
      return {
        filled: '#16a34a',
        filledHighlight: '#4ade80',
        empty: '#ecfccb',
        border: '#14532d',
        rim: '#15803d',
        label: 'Bambu Sagrado',
      };
    case 'tea_tart':
      return {
        filled: '#dc2626',
        filledHighlight: '#f87171',
        empty: '#fde68a',
        border: '#451a03',
        rim: '#b45309',
        label: 'Tarte de Chá',
      };
    case 'compass_dial':
      return {
        filled: '#0284c7',
        filledHighlight: '#38bdf8',
        empty: '#e2e8f0',
        border: '#1e293b',
        rim: '#475569',
        label: 'Mostrador 360°',
      };
    case 'shield_crest':
      return {
        filled: '#7c3aed',
        filledHighlight: '#a78bfa',
        empty: '#e2e8f0',
        border: '#1e293b',
        rim: '#334155',
        label: 'Roda de Giro',
      };
    case 'ice_bar':
      return {
        filled: '#0284c7',
        filledHighlight: '#7dd3fc',
        empty: '#e0f2fe',
        border: '#0c4a6e',
        rim: '#0369a1',
        label: 'Barra de Gelo',
      };
    case 'lava_ingot':
      return {
        filled: '#ff5400',
        filledHighlight: '#ffbd00',
        empty: '#2b2d42',
        border: '#1e1b2e',
        rim: '#2b2d42',
        label: 'Molde de Lingote Vulcânico',
      };
    case 'tactical_field':
      return {
        filled: '#ff5400',
        filledHighlight: '#ffbd00',
        empty: '#3d3138',
        border: '#f8fafc',
        rim: '#2b2d42',
        label: 'Prancheta Tática de Rugby',
      };
    case 'alchemy_flask':
      return {
        filled: '#ff4d00',
        filledHighlight: '#ffbd00',
        empty: '#1f1b24',
        border: '#1e293b',
        rim: '#00f5d4',
        label: 'Elixir Alquímico',
      };
    case 'wood_plank':
      return {
        filled: '#d97706',
        filledHighlight: '#fbbf24',
        empty: '#fef3c7',
        border: '#451a03',
        rim: '#78350f',
        label: 'Escudo de Forja',
      };
    case 'koi_pond':
      return {
        filled: '#f59e0b',
        filledHighlight: '#fde047',
        empty: '#cbd5e1',
        border: '#1e293b',
        rim: '#0f766e',
        label: 'Lago de Carpas',
      };
    case 'lotus_water_grid':
      return {
        filled: '#52b788',
        filledHighlight: '#95d5b2',
        empty: '#00b4d8',
        border: '#0c4a6e',
        rim: '#48cae4',
        label: 'Grelha de Água 10×10',
      };
    case 'lotus_blossom':
      return {
        filled: '#ff8fab',
        filledHighlight: '#ffc2d1',
        empty: '#475569',
        border: '#0c4a6e',
        rim: '#52b788',
        label: 'Flor de Lótus',
      };
    case 'ramen_bowls':
      return {
        filled: '#ffb703',
        filledHighlight: '#fde047',
        empty: '#fef3c7',
        border: '#451a03',
        rim: '#991b1b',
        label: 'Tigelas & Ovos de Ramen',
      };
    case 'skate_rail':
      return {
        filled: '#00f5d4',
        filledHighlight: '#a5f3fc',
        empty: '#bdc3c7',
        border: '#1e293b',
        rim: '#475569',
        label: 'Corrimão Metálico',
      };
    case 'neon_lantern':
      return {
        filled: '#ff007f',
        filledHighlight: '#ff70b8',
        empty: '#27293d',
        border: '#0f172a',
        rim: '#00f5d4',
        label: 'Lanterna Chōchin Néon',
      };
    case 'pinecone_crate':
      return {
        filled: '#b45309',
        filledHighlight: '#f59e0b',
        empty: '#e7e5e4',
        border: '#292524',
        rim: '#78350f',
        label: 'Cestos da Serra',
      };
    case 'climbing_rope':
      return {
        filled: '#e09f3e',
        filledHighlight: '#fbbf24',
        empty: '#e7d7c1',
        border: '#292524',
        rim: '#9e2a2b',
        label: 'Corda de Escalada',
      };
    case 'glacial_ice':
      return {
        filled: '#00b4d8',
        filledHighlight: '#90e0ef',
        empty: '#e0f2fe',
        border: '#0c4a6e',
        rim: '#0284c7',
        label: 'Bloco de Gelo Glacial',
      };
    case 'thermal_stones':
      return {
        filled: '#f77f00',
        filledHighlight: '#fcbf49',
        empty: '#64748b',
        border: '#431407',
        rim: '#9a3412',
        label: 'Pedras & Cristais Termais',
      };
    case 'onsen_yuzu':
      return {
        filled: '#fcbf49',
        filledHighlight: '#fef08a',
        empty: '#fde68a',
        border: '#78350f',
        rim: '#f77f00',
        label: 'Tangerinas Yuzu',
      };
    case 'samurai_arrows':
      return {
        filled: '#e63946',
        filledHighlight: '#f1faee',
        empty: '#1e3a8a',
        border: '#0f172a',
        rim: '#facc15',
        label: 'Barras de Razão Samurai',
      };
    case 'ship_blueprint':
      return {
        filled: '#f59e0b',
        filledHighlight: '#fde047',
        empty: '#023e8a',
        border: '#03045e',
        rim: '#90e0ef',
        label: 'Planta Náutica Wasen',
      };
    case 'ama_pearls':
      return {
        filled: '#ff8fab',
        filledHighlight: '#ffb703',
        empty: '#bc6c25',
        border: '#0077b6',
        rim: '#00f5d4',
        label: 'Tina Tarai de Pérolas',
      };
    case 'tropical_elixir':
      return {
        filled: '#00f5d4',
        filledHighlight: '#ff9f1c',
        empty: '#5c3a21',
        border: '#1b4332',
        rim: '#f59e0b',
        label: 'Elixir de Coco Tropical',
      };
    case 'banyan_bar_model':
      return {
        filled: '#5c3a21',
        filledHighlight: '#2ecc71',
        empty: '#d4a373',
        border: '#3f2305',
        rim: '#7f5539',
        label: 'Barra de Bambu Gajumaru',
      };
    case 'taiko_drum':
      return {
        filled: '#e63946',
        filledHighlight: '#ff758f',
        empty: '#f4e285',
        border: '#5c3a21',
        rim: '#5c3a21',
        label: 'Tambor Taiko Rítmico',
      };
    case 'lighthouse_beam':
      return {
        filled: '#facc15',
        filledHighlight: '#fef08a',
        empty: '#1e293b',
        border: '#0f172a',
        rim: '#dc2626',
        label: 'Farol das Marés',
      };
    case 'crab_group':
    default:
      return {
        filled: '#dc2626',
        filledHighlight: '#fb7185',
        empty: '#cbd5e1',
        border: '#1e293b',
        rim: '#9f1239',
        label: 'Grupo da Ilha',
      };
  }
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeSlice(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number
): string {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return [
    'M',
    cx,
    cy,
    'L',
    start.x.toFixed(2),
    start.y.toFixed(2),
    'A',
    r,
    r,
    0,
    largeArc,
    0,
    end.x.toFixed(2),
    end.y.toFixed(2),
    'Z',
  ].join(' ');
}

const PixelSetItem: React.FC<{
  theme?: string;
  active: boolean;
  palette: ThemeStyle;
  variant?: 'stone' | 'crystal' | 'yuzu';
  compact?: boolean;
}> = ({ theme, active, palette, variant, compact = false }) => {
  const fill = active ? palette.filled : palette.empty;
  const hi = active ? palette.filledHighlight : '#f1f5f9';
  const stroke = active ? palette.border : '#64748b';
  const sizeClass = compact ? 'w-7 h-7 sm:w-8 sm:h-8' : 'w-9 h-9 sm:w-10 sm:h-10';

  if (theme === 'crab_group') {
    return (
      <svg
        viewBox="0 0 24 24"
        className="w-10 h-10 sm:w-11 sm:h-11"
        shapeRendering="crispEdges"
        aria-hidden="true"
      >
        <rect x="2" y="4" width="4" height="4" fill={fill} stroke={stroke} strokeWidth="1" />
        <rect x="18" y="4" width="4" height="4" fill={fill} stroke={stroke} strokeWidth="1" />
        <rect x="4" y="8" width="3" height="2" fill={stroke} />
        <rect x="17" y="8" width="3" height="2" fill={stroke} />
        <rect x="5" y="8" width="14" height="9" fill={fill} stroke={stroke} strokeWidth="1.5" />
        <rect x="7" y="10" width="6" height="2" fill={hi} />
        <rect x="8" y="6" width="2" height="3" fill="#ffffff" stroke={stroke} strokeWidth="1" />
        <rect x="14" y="6" width="2" height="3" fill="#ffffff" stroke={stroke} strokeWidth="1" />
        <rect x="9" y="7" width="1" height="1" fill="#0f172a" />
        <rect x="15" y="7" width="1" height="1" fill="#0f172a" />
        <rect x="3" y="13" width="2" height="2" fill={stroke} />
        <rect x="19" y="13" width="2" height="2" fill={stroke} />
        <rect x="5" y="17" width="2" height="3" fill={stroke} />
        <rect x="10" y="17" width="2" height="3" fill={stroke} />
        <rect x="17" y="17" width="2" height="3" fill={stroke} />
      </svg>
    );
  }

  if (theme === 'bamboo_sprout') {
    return (
      <svg
        viewBox="0 0 24 24"
        className="w-9 h-9 sm:w-10 sm:h-10"
        shapeRendering="crispEdges"
        aria-hidden="true"
      >
        <rect x="4" y="6" width="5" height="3" fill={fill} stroke={stroke} strokeWidth="1.2" />
        <rect x="15" y="8" width="5" height="3" fill={fill} stroke={stroke} strokeWidth="1.2" />
        <rect x="9" y="4" width="6" height="16" fill={fill} stroke={stroke} strokeWidth="1.5" />
        <rect x="10" y="5" width="2" height="14" fill={hi} />
        <rect x="8" y="10" width="8" height="2" fill={stroke} />
        <rect x="8" y="16" width="8" height="2" fill={stroke} />
      </svg>
    );
  }

  if (theme === 'koi_pond') {
    return (
      <svg
        viewBox="0 0 24 24"
        className="w-9 h-9 sm:w-10 sm:h-10"
        shapeRendering="crispEdges"
        aria-hidden="true"
      >
        <rect x="2" y="8" width="4" height="8" fill={fill} stroke={stroke} strokeWidth="1.2" />
        <rect x="6" y="7" width="13" height="10" fill={fill} stroke={stroke} strokeWidth="1.5" />
        <rect x="8" y="9" width="7" height="3" fill={hi} />
        <rect x="15" y="10" width="2" height="2" fill="#0f172a" />
        <rect x="10" y="5" width="4" height="2" fill={fill} stroke={stroke} strokeWidth="1" />
      </svg>
    );
  }

  if (theme === 'kodama_stones') {
    const stoneBody = active ? '#1e3a3a' : '#475569';
    const stoneShade = active ? '#134e4a' : '#334155';
    const runeCol = active ? '#00f5d4' : '#1b4332';
    const runeCore = active ? '#ccfbf1' : '#2d6a4f';
    return (
      <svg
        viewBox="0 0 24 24"
        className="w-9 h-9 sm:w-10 sm:h-10"
        shapeRendering="crispEdges"
        aria-hidden="true"
      >
        {/* Sombra no chão */}
        <rect x="4" y="20" width="16" height="2" fill="#0f172a" opacity="0.32" />
        {/* Corpo da pedra rúnica */}
        <rect x="5" y="4" width="14" height="16" fill={stoneBody} stroke="#1b4332" strokeWidth="1.5" />
        <rect x="7" y="3" width="10" height="2" fill={stoneBody} stroke="#1b4332" strokeWidth="1.2" />
        <rect x="6" y="16" width="12" height="3" fill={stoneShade} />
        {/* Musgo verde #52b788 no topo e canto */}
        <rect x="5" y="4" width="7" height="3" fill="#52b788" />
        <rect x="13" y="5" width="5" height="2" fill="#40916c" />
        <rect x="5" y="15" width="3" height="3" fill="#52b788" />
        {/* Runa mística central (#00f5d4 quando ativa) */}
        <rect x="11" y="8" width="2" height="8" fill={runeCol} />
        <rect x="8" y="10" width="8" height="2" fill={runeCol} />
        <rect x="9" y="13" width="6" height="2" fill={runeCol} />
        {active && <rect x="11" y="10" width="2" height="2" fill={runeCore} />}
      </svg>
    );
  }

  if (theme === 'thermal_stones') {
    if (variant === 'crystal') {
      const body = active ? '#f77f00' : '#475569';
      const inner = active ? '#fcbf49' : '#64748b';
      const core = active ? '#fef9c3' : '#94a3b8';
      const outline = active ? '#7c2d12' : '#334155';
      return (
        <svg viewBox="0 0 24 24" className={sizeClass} shapeRendering="crispEdges" aria-hidden="true">
          <rect x="4" y="20" width="16" height="2" fill="#0f172a" opacity="0.24" />
          <rect x="10" y="2" width="4" height="3" fill={body} stroke={outline} strokeWidth="1" />
          <rect x="8" y="5" width="8" height="4" fill={body} stroke={outline} strokeWidth="1.2" />
          <rect x="6" y="9" width="12" height="8" fill={body} stroke={outline} strokeWidth="1.4" />
          <rect x="8" y="17" width="8" height="3" fill={body} stroke={outline} strokeWidth="1.2" />
          <rect x="9" y="6" width="5" height="10" fill={inner} />
          <rect x="10" y="9" width="3" height="5" fill={core} />
        </svg>
      );
    }

    const rock = active ? '#44403c' : '#64748b';
    const shade = active ? '#292524' : '#475569';
    const crack = active ? '#fcbf49' : '#94a3b8';
    const ember = active ? '#f77f00' : '#cbd5e1';
    return (
      <svg viewBox="0 0 24 24" className={sizeClass} shapeRendering="crispEdges" aria-hidden="true">
        <rect x="4" y="19" width="16" height="2" fill="#0f172a" opacity="0.28" />
        <rect x="5" y="7" width="14" height="12" fill={rock} stroke="#1c1917" strokeWidth="1.5" />
        <rect x="7" y="5" width="10" height="3" fill={rock} stroke="#1c1917" strokeWidth="1.2" />
        <rect x="6" y="15" width="12" height="3" fill={shade} />
        <rect x="11" y="7" width="2" height="9" fill={ember} />
        <rect x="8" y="11" width="8" height="2" fill={crack} />
        <rect x="10" y="10" width="4" height="3" fill={crack} />
        {active && <rect x="11" y="10" width="2" height="2" fill="#fef9c3" />}
      </svg>
    );
  }

  if (theme === 'onsen_yuzu') {
    const rind = active ? '#f77f00' : '#d6d3d1';
    const body = active ? '#fcbf49' : '#e7e5e4';
    const glint = active ? '#fef9c3' : '#f5f5f4';
    const leaf = active ? '#16a34a' : '#94a3b8';
    return (
      <svg viewBox="0 0 24 24" className={sizeClass} shapeRendering="crispEdges" aria-hidden="true">
        <rect x="5" y="20" width="14" height="2" fill="#0f172a" opacity="0.22" />
        <rect x="11" y="3" width="2" height="3" fill="#78350f" />
        <rect x="13" y="4" width="5" height="3" fill={leaf} stroke="#14532d" strokeWidth="1" />
        <rect x="6" y="6" width="12" height="13" fill={rind} stroke="#78350f" strokeWidth="1.5" />
        <rect x="5" y="8" width="14" height="9" fill={body} stroke="#78350f" strokeWidth="1.3" />
        <rect x="7" y="8" width="9" height="7" fill={body} />
        <rect x="7" y="9" width="3" height="3" fill={glint} />
        <rect x="6" y="16" width="12" height="2" fill={rind} />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 24 24"
      className="w-9 h-9 sm:w-10 sm:h-10"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <rect x="10" y="3" width="3" height="4" fill="#15803d" stroke={stroke} strokeWidth="1" />
      <rect x="5" y="7" width="14" height="13" fill={fill} stroke={stroke} strokeWidth="1.5" />
      <rect x="7" y="9" width="5" height="4" fill={hi} />
      <rect x="6" y="17" width="12" height="2" fill={stroke} opacity="0.28" />
    </svg>
  );
};

/**
 * Renderiza uma cana de bambu pixel-art em SVG com nós escuros nas divisões,
 * preenchimento verde #2ecc71 e madeira seca #d4a373 nos segmentos vazios.
 */
const BambooCaneBar: React.FC<{
  numerator: number;
  denominator: number;
  compact?: boolean;
  mysteryNumerator?: boolean;
  label?: string;
}> = ({ numerator, denominator, compact = false, mysteryNumerator = false, label }) => {
  const safeDenom = Math.max(1, denominator);
  const safeNum = Math.max(0, Math.min(safeDenom, numerator));
  const vbW = 320;
  const vbH = compact ? 36 : 44;
  const caneX = 8;
  const caneY = compact ? 5 : 6;
  const caneW = vbW - 16;
  const caneH = vbH - caneY * 2;
  const segW = caneW / safeDenom;

  return (
    <div className="w-full flex flex-col items-center gap-1">
      {label && !compact && (
        <div className="w-full max-w-md flex items-center justify-between px-1">
          <span className="font-pixel text-[8px] text-[#78350f] uppercase">{label}</span>
          <span className="font-pixel text-[9px] text-[#14532d] bg-[#fdfbf7] border-2 border-[#3f2305] px-1.5 py-0.5 tabular-nums">
            {mysteryNumerator ? `?/${safeDenom}` : `${safeNum}/${safeDenom}`}
          </span>
        </div>
      )}
      <svg
        viewBox={`0 0 ${vbW} ${vbH}`}
        className={`w-full ${compact ? 'h-7 sm:h-8' : 'max-w-md h-12 sm:h-14'}`}
        shapeRendering="crispEdges"
        role="img"
        aria-label={
          mysteryNumerator
            ? `Cana de bambu dividida em ${safeDenom} partes com numerador desconhecido`
            : `Cana de bambu com ${safeNum} de ${safeDenom} partes preenchidas`
        }
      >
        {/* Sombra dura pixelada da cana */}
        <rect x={caneX + 2} y={caneY + 3} width={caneW} height={caneH} fill="#1c1917" opacity="0.35" />

        {/* Segmentos individuais da cana de bambu */}
        {Array.from({ length: safeDenom }).map((_, i) => {
          const sx = caneX + i * segW;
          const isFilled = !mysteryNumerator && i < safeNum;
          const baseColor = isFilled ? '#2ecc71' : '#d4a373';
          const topHighlight = isFilled ? '#86efac' : '#ebd0b0';
          const botShade = isFilled ? '#15803d' : '#b07d4f';
          const outlineColor = isFilled ? '#14532d' : '#4a2c10';

          return (
            <g key={i}>
              {/* Corpo do gomo de bambu */}
              <rect
                x={sx}
                y={caneY}
                width={segW}
                height={caneH}
                fill={baseColor}
                stroke={outlineColor}
                strokeWidth="2"
              />
              {/* Brilho longitudinal superior pixel-art */}
              <rect
                x={sx + 2}
                y={caneY + 3}
                width={Math.max(2, segW - 4)}
                height={compact ? 4 : 5}
                fill={topHighlight}
                opacity="0.88"
              />
              {/* Sombra inferior do cilindro de bambu */}
              <rect
                x={sx + 2}
                y={caneY + caneH - (compact ? 6 : 8)}
                width={Math.max(2, segW - 4)}
                height={compact ? 4 : 5}
                fill={botShade}
                opacity="0.85"
              />
              {mysteryNumerator && (
                <text
                  x={sx + segW / 2}
                  y={caneY + caneH / 2 + 3.5}
                  textAnchor="middle"
                  fill="#451a03"
                  fontSize={compact ? '9' : '11'}
                  fontFamily="Press Start 2P, monospace"
                >
                  ?
                </text>
              )}
            </g>
          );
        })}

        {/* Nós escuros realistas nas divisões e extremidades do bambu */}
        {Array.from({ length: safeDenom + 1 }).map((_, idx) => {
          const nx = caneX + idx * segW;
          return (
            <g key={`node-${idx}`}>
              {/* Anel saliente do nó */}
              <rect
                x={nx - 3}
                y={caneY - 3}
                width={6}
                height={caneH + 6}
                fill="#14532d"
              />
              <rect
                x={nx - 1.5}
                y={caneY - 2}
                width={3}
                height={caneH + 4}
                fill="#3f2305"
              />
              <rect
                x={nx - 1}
                y={caneY + 1}
                width={2}
                height={4}
                fill="#a3e635"
                opacity="0.7"
              />
            </g>
          );
        })}
      </svg>
    </div>
  );
};

/**
 * Tigela de cerâmica (Chawan) vista em corte lateral com marcas de graduação
 * e líquido verde-matcha vibrante (#70e000) com espuma clara no topo.
 */
const MatchaChawanBowl: React.FC<{
  numerator: number;
  denominator: number;
  interactive: boolean;
  disabled: boolean;
  onChangeSelected?: (nextCount: number) => void;
  shakeActive?: boolean;
}> = ({
  numerator,
  denominator,
  interactive,
  disabled,
  onChangeSelected,
  shakeActive = false,
}) => {
  const [dragging, setDragging] = useState(false);
  const safeDenom = Math.max(1, denominator);
  const activeCount = Math.max(0, Math.min(safeDenom, numerator));

  const vbW = 292;
  const vbH = 192;
  const wellLeft = 72;
  const wellRight = 216;
  const wellWidth = wellRight - wellLeft; // 144px
  const wellTop = 28;
  const wellBottom = 148;
  const wellHeight = wellBottom - wellTop; // 120px
  const layerH = wellHeight / safeDenom;

  const handleLayerSelect = (levelFromBottom: number, allowToggleToZero: boolean) => {
    if (!interactive || disabled || !onChangeSelected) return;
    const next =
      allowToggleToZero && levelFromBottom === activeCount
        ? levelFromBottom - 1
        : levelFromBottom;
    if (next !== activeCount) {
      Som.click();
      onChangeSelected(next);
    }
  };

  return (
    <div
      className={`flex flex-col items-center justify-center gap-2.5 w-full ${
        shakeActive ? 'anim-challenge-shake' : ''
      }`}
      onPointerUp={() => setDragging(false)}
      onPointerLeave={() => setDragging(false)}
    >
      <div className="flex items-center justify-between w-full max-w-md px-1">
        <span className="font-pixel text-[9px] text-[#3f2e21] uppercase tracking-wider">
          Tigela Chawan · {safeDenom} medidas iguais
        </span>
        <span className="font-pixel text-[9.5px] text-[#14532d] bg-[#fdfbf7] border-2 border-[#3f2e21] px-2 py-0.5 tabular-nums">
          {activeCount === safeDenom
            ? `${activeCount}/${safeDenom} (1 inteiro)`
            : `${activeCount}/${safeDenom}`}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${vbW} ${vbH}`}
        className="w-full max-w-[360px] h-44 sm:h-48 drop-shadow-[0_4px_0_rgba(63,46,33,0.35)]"
        shapeRendering="crispEdges"
        role={interactive ? 'group' : 'img'}
        aria-label={`Tigela de matcha graduada com ${activeCount} de ${safeDenom} medidas preenchidas`}
      >
        {/* Bandeja de cedro tradicional */}
        <rect x="34" y="164" width="224" height="12" fill="#5c3a21" stroke="#29170a" strokeWidth="2.5" />
        <rect x="38" y="166" width="216" height="3" fill="#8d5b34" />

        {/* Pé da tigela (Kōdai) */}
        <rect x="96" y="152" width="96" height="12" fill="#44403c" stroke="#1c1917" strokeWidth="2.5" />
        <rect x="102" y="154" width="84" height="4" fill="#78716c" />

        {/* Paredes laterais de cerâmica esmaltada */}
        <rect x="52" y="20" width="184" height="134" fill="#57534e" stroke="#1c1917" strokeWidth="3" />
        <rect x="56" y="24" width="16" height="126" fill="#78716c" />
        <rect x="216" y="24" width="16" height="126" fill="#78716c" />
        {/* Borda esmaltada superior da tigela */}
        <rect x="46" y="16" width="26" height="10" fill="#a8a29e" stroke="#1c1917" strokeWidth="2.5" />
        <rect x="216" y="16" width="26" height="10" fill="#a8a29e" stroke="#1c1917" strokeWidth="2.5" />
        <rect x="48" y="18" width="22" height="3" fill="#e7e5e4" />
        <rect x="218" y="18" width="22" height="3" fill="#e7e5e4" />

        {/* Interior recortado da tigela (fundo cerâmica clara) */}
        <rect
          x={wellLeft}
          y={wellTop}
          width={wellWidth}
          height={wellHeight}
          fill="#f5ebe0"
          stroke="#292524"
          strokeWidth="2.5"
        />

        {/* Camadas graduadas de baixo (1) para cima (safeDenom) */}
        {Array.from({ length: safeDenom }).map((_, idxFromBottom) => {
          const level = idxFromBottom + 1;
          const yTop = wellBottom - level * layerH;
          const isFilled = level <= activeCount;
          const isSurfaceLayer = isFilled && level === activeCount;
          const liquidFill =
            isFilled && level <= Math.ceil(safeDenom / 3) ? '#4bb500' : '#70e000';

          return (
            <g
              key={level}
              onPointerDown={() => {
                if (!interactive || disabled) return;
                setDragging(true);
                handleLayerSelect(level, true);
              }}
              onPointerEnter={() => {
                if (dragging) handleLayerSelect(level, false);
              }}
              style={{ cursor: interactive && !disabled ? 'pointer' : 'default' }}
            >
              {/* Retângulo da camada */}
              <rect
                x={wellLeft + 1}
                y={yTop}
                width={wellWidth - 2}
                height={layerH}
                fill={isFilled ? liquidFill : idxFromBottom % 2 === 0 ? '#f5ebe0' : '#ede0d4'}
              />

              {/* Espuma verde-matcha vibrante na superfície do líquido */}
              {isSurfaceLayer && (
                <>
                  <rect
                    x={wellLeft + 2}
                    y={yTop}
                    width={wellWidth - 4}
                    height={Math.min(7, Math.max(4, layerH * 0.34))}
                    fill="#ccff33"
                  />
                  <rect x={wellLeft + 14} y={yTop + 1} width="12" height="2" fill="#f7fee7" />
                  <rect x={wellLeft + 54} y={yTop + 2} width="18" height="2" fill="#f7fee7" />
                  <rect x={wellLeft + 98} y={yTop + 1} width="14" height="2" fill="#f7fee7" />
                </>
              )}

              {/* Linha tracejada de graduação entre medidas */}
              <line
                x1={wellLeft + 2}
                y1={yTop}
                x2={wellRight - 2}
                y2={yTop}
                stroke={isFilled ? '#14532d' : '#a8a29e'}
                strokeWidth="1.2"
                strokeDasharray="4 3"
                opacity={level === safeDenom ? 0.35 : 0.78}
              />

              {/* Marca de graduação e número na escala lateral direita */}
              <line
                x1={wellRight + 2}
                y1={yTop}
                x2={wellRight + 10}
                y2={yTop}
                stroke="#1c1917"
                strokeWidth="2"
              />
              <text
                x="248"
                y={yTop + layerH * 0.5 + 3}
                fill={isFilled ? '#15803d' : '#57534e'}
                fontSize="8"
                fontFamily="Press Start 2P, monospace"
                fontWeight="bold"
              >
                {level}/{safeDenom}
              </text>
            </g>
          );
        })}

        {/* Brilho sutil de vidro/cerâmica no canto esquerdo do corte */}
        <rect x={wellLeft + 6} y={wellTop + 4} width="5" height={wellHeight - 8} fill="#ffffff" opacity="0.22" />
      </svg>

      {interactive && (
        <div className="font-dialogue font-semibold text-xs sm:text-sm text-[#3f2e21] text-center">
          Clique ou arraste na tigela graduada (ou use - / +) para medir o nível exato!
        </div>
      )}
    </div>
  );
};

/**
 * Agrupamento visual para frações impróprias e números mistos (Chef Ichirō):
 * Completa automaticamente ovos marinados (#ffb703) ou tigelas de ramen/caldo por inteiro
 * e exibe as fatias restantes ao lado sem truncar numerador > denominador.
 */
const RamenBowlsVisual: React.FC<{
  numerator: number;
  denominator: number;
  labelOverride?: string;
}> = ({ numerator, denominator, labelOverride }) => {
  const safeDenom = Math.max(1, denominator);
  const safeNum = Math.max(0, numerator);
  const wholeCount = Math.floor(safeNum / safeDenom);
  const remainder = safeNum % safeDenom;
  const totalUnits = Math.max(1, wholeCount + (remainder > 0 ? 1 : 0));
  const isEggMode = safeDenom === 4;
  const isInverseVip = safeNum === 13 && safeDenom === 5;

  const badgeText = isInverseVip
    ? `${wholeCount} inteiros + ${remainder}/${safeDenom}`
    : `${safeNum}/${safeDenom} em ${isEggMode ? 'ovos' : 'tigelas'}`;

  return (
    <div className="flex flex-col items-center justify-center gap-3 w-full">
      <div className="flex items-center justify-between w-full max-w-lg px-1">
        <span className="font-pixel text-[9px] text-[#7c2d12] uppercase tracking-wider">
          {labelOverride ??
            (isEggMode
              ? 'Ovos Marinados (4/4 = 1 ovo inteiro)'
              : safeDenom === 3
              ? 'Porções de Massa (3/3 = 1 tigela inteira)'
              : 'Caldo Especial VIP (5/5 = 1 tigela inteira)')}
        </span>
        <span className="font-pixel text-[9.5px] text-[#7c2d12] bg-[#fdfbf7] border-2 border-[#451a03] px-2 py-0.5 tabular-nums">
          {badgeText}
        </span>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 w-full">
        {Array.from({ length: totalUnits }).map((_, unitIdx) => {
          const isFullUnit = unitIdx < wholeCount;
          const activeSlices = isFullUnit ? safeDenom : remainder;
          const cx = 56;
          const cy = 56;
          const r = 40;

          return (
            <div
              key={unitIdx}
              className={`flex flex-col items-center gap-1.5 p-2.5 border-3 transition-transform ${
                isFullUnit
                  ? 'bg-[#fffbeb] border-[#b45309] shadow-[3px_3px_0_#78350f]'
                  : 'bg-[#fdfbf7] border-[#44403c] shadow-[3px_3px_0_#1e293b]'
              }`}
            >
              <svg
                viewBox="0 0 112 112"
                className="w-24 h-24 sm:w-28 sm:h-28 drop-shadow-[0_2px_0_rgba(69,26,3,0.28)]"
                role="img"
                aria-label={`${isEggMode ? 'Ovo marinado' : 'Tigela de ramen'} ${unitIdx + 1}: ${activeSlices} de ${safeDenom}`}
              >
                {/* Borda esmaltada de cerâmica / prato de ramen */}
                <circle
                  cx={cx}
                  cy={cy}
                  r={r + 11}
                  fill={isEggMode ? '#f8fafc' : '#991b1b'}
                  stroke="#1c1917"
                  strokeWidth="3.5"
                />
                <circle
                  cx={cx}
                  cy={cy}
                  r={r + 5}
                  fill={isEggMode ? '#e2e8f0' : '#dc2626'}
                  stroke="#451a03"
                  strokeWidth="2"
                />

                {/* Fatias / setores da fração */}
                {Array.from({ length: safeDenom }).map((__, sIdx) => {
                  const startAngle = (sIdx * 360) / safeDenom;
                  const endAngle = ((sIdx + 1) * 360) / safeDenom;
                  const isFilled = sIdx < activeSlices;
                  const fillColor = isFilled
                    ? isFullUnit
                      ? '#ffb703'
                      : '#fb8500'
                    : '#fef3c7';

                  return (
                    <path
                      key={sIdx}
                      d={describeSlice(cx, cy, r, startAngle, endAngle)}
                      fill={fillColor}
                      stroke="#451a03"
                      strokeWidth="2.5"
                      strokeLinejoin="round"
                    />
                  );
                })}

                {/* Centro de gema dourada ou narutomaki pixel-art quando inteiro completo */}
                {isEggMode ? (
                  <circle
                    cx={cx}
                    cy={cy}
                    r={13}
                    fill={isFullUnit ? '#f59e0b' : '#fde68a'}
                    stroke="#78350f"
                    strokeWidth="2"
                  />
                ) : (
                  <g>
                    <circle
                      cx={cx}
                      cy={cy}
                      r={10}
                      fill="#fdfbf7"
                      stroke="#991b1b"
                      strokeWidth="2"
                    />
                    <circle cx={cx} cy={cy} r={4} fill="#fb7185" />
                  </g>
                )}

                {/* Estrela de inteiro completo */}
                {isFullUnit && (
                  <g>
                    <rect
                      x="80"
                      y="6"
                      width="24"
                      height="16"
                      rx="2"
                      fill="#15803d"
                      stroke="#052e16"
                      strokeWidth="2"
                    />
                    <text
                      x="92"
                      y="17"
                      textAnchor="middle"
                      fill="#fde047"
                      fontSize="9"
                      fontFamily="Press Start 2P, monospace"
                    >
                      1
                    </text>
                  </g>
                )}
              </svg>

              <span
                className={`font-pixel text-[8px] px-2 py-0.5 border tabular-nums ${
                  isFullUnit
                    ? 'bg-[#15803d] text-[#fde047] border-[#052e16]'
                    : 'bg-[#fef3c7] text-[#7c2d12] border-[#b45309]'
                }`}
              >
                {isFullUnit ? `1 INTEIRO (${safeDenom}/${safeDenom})` : `${activeSlices}/${safeDenom}`}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/**
 * Reta numérica interativa em formato de corrimão metálico de skate (#bdc3c7)
 * com pilares numerados (0, 1, 2), marcas clicáveis, skate que desliza com faíscas
 * e leitura instantânea da posição selecionada.
 */
const SkateRailNumberLine: React.FC<{
  spec: NumberLineStepSpec;
  selectedTick: number | null;
  onSelectTick?: (tick: number) => void;
  disabled?: boolean;
  shakeActive?: boolean;
  compact?: boolean;
}> = ({
  spec,
  selectedTick,
  onSelectTick,
  disabled = false,
  shakeActive = false,
  compact = false,
}) => {
  const [sparkBurstKey, setSparkBurstKey] = useState(0);
  const safeDenom = Math.max(1, spec.denominator);
  const safeMaxWhole = Math.max(1, spec.maxWhole);
  const totalTicks = safeMaxWhole * safeDenom;
  const hasSelection = selectedTick !== null && selectedTick >= 0 && selectedTick <= totalTicks;
  const activeTick = hasSelection ? selectedTick! : 0;
  const activePct = (activeTick / totalTicks) * 100;

  useEffect(() => {
    if (hasSelection) {
      setSparkBurstKey((k) => k + 1);
    }
  }, [selectedTick, hasSelection]);

  const handleTickClick = (tickIdx: number) => {
    if (disabled || !onSelectTick) return;
    Som.click();
    setSparkBurstKey((k) => k + 1);
    onSelectTick(tickIdx);
  };

  return (
    <div
      className={`w-full flex flex-col items-center gap-3 ${
        shakeActive ? 'anim-challenge-shake' : ''
      }`}
    >
      <div className="flex items-center justify-between w-full max-w-xl px-1">
        <span className="font-pixel text-[8.5px] sm:text-[9px] text-[#1e293b] uppercase tracking-wider">
          Corrimão de 0 a {safeMaxWhole} · {safeDenom} partes por unidade
        </span>
        <span className="font-pixel text-[9px] sm:text-[9.5px] text-[#0f172a] bg-[#fdfbf7] border-2 border-[#1e293b] px-2 py-0.5 tabular-nums">
          {hasSelection ? `Skate em: ${activeTick}/${safeDenom}` : 'Selecione um ponto'}
        </span>
      </div>

      {/* Palco noturno da pista de skate em pixel-art */}
      <div className="relative w-full max-w-xl bg-gradient-to-b from-[#0f172a] via-[#1e293b] to-[#334155] border-4 border-[#0f172a] shadow-[4px_4px_0_#0f172a] px-6 sm:px-9 pt-14 pb-10 overflow-hidden">
        {/* Linhas sutis do asfalto da pista ao fundo */}
        <div
          className="absolute inset-x-0 bottom-0 h-8 bg-[#334155] border-t-2 border-[#475569]"
          aria-hidden="true"
        />

        {/* Área interna da reta numérica (de 0% a 100%) */}
        <div className="relative w-full h-14 flex items-center">
          {/* Pilares de suporte de aço nos inteiros (0, 1, 2) */}
          {Array.from({ length: safeMaxWhole + 1 }).map((_, wholeIdx) => {
            const leftPct = (wholeIdx / safeMaxWhole) * 100;
            return (
              <div
                key={`pillar-${wholeIdx}`}
                className="absolute top-6 bottom-[-24px] -translate-x-1/2 flex flex-col items-center pointer-events-none"
                style={{ left: `${leftPct}%` }}
              >
                <div className="w-3 h-7 bg-[#64748b] border-2 border-[#0f172a]" />
                <div className="w-6 h-2 bg-[#475569] border border-[#0f172a]" />
              </div>
            );
          })}

          {/* Corrimão Metálico (#bdc3c7) */}
          <div className="relative w-full h-3.5 bg-[#bdc3c7] border-2 border-[#0f172a] shadow-[0_3px_0_#475569]">
            <div className="absolute inset-x-0 top-0 h-1 bg-[#f8fafc] opacity-90" />
            <div className="absolute inset-x-0 bottom-0 h-1 bg-[#64748b] opacity-60" />
          </div>

          {/* Skate Pixel-Art deslizante com transição suave + faíscas */}
          <div
            className={`absolute -top-9 -translate-x-1/2 pointer-events-none transition-all duration-300 ease-out z-20 ${
              hasSelection ? 'opacity-100 scale-100' : 'opacity-40 scale-90'
            }`}
            style={{ left: `${activePct}%` }}
          >
            {/* Faíscas ciano/douradas ao clicar no marcador */}
            {hasSelection && (
              <div
                key={sparkBurstKey}
                className="absolute left-1/2 bottom-0 -translate-x-1/2 pointer-events-none"
                aria-hidden="true"
              >
                <span className="absolute -left-5 -top-1 w-1.5 h-1.5 bg-[#fde047] animate-ping" />
                <span className="absolute left-4 -top-2 w-1.5 h-1.5 bg-[#00f5d4] animate-ping" />
                <span className="absolute -left-2 -top-4 w-1 h-1 bg-white animate-bounce" />
              </div>
            )}

            {/* Sprite SVG pixel-art do Skate */}
            <svg
              viewBox="0 0 36 20"
              className="w-12 h-7 drop-shadow-[0_2px_0_#0f172a]"
              shapeRendering="crispEdges"
              aria-hidden="true"
            >
              {/* Nose & Tail levantados e Shape maple (#d4a373) */}
              <rect x="2" y="7" width="4" height="3" fill="#1e293b" />
              <rect x="30" y="7" width="4" height="3" fill="#1e293b" />
              <rect x="5" y="9" width="26" height="4" fill="#1e293b" />
              <rect x="6" y="10" width="24" height="2" fill="#d4a373" />
              {/* Faixa neon no shape */}
              <rect x="13" y="10" width="10" height="2" fill="#8b5cf6" />
              {/* Trucks metálicos */}
              <rect x="9" y="13" width="4" height="2" fill="#94a3b8" />
              <rect x="23" y="13" width="4" height="2" fill="#94a3b8" />
              {/* Rodinhas Neon Ciano (#00f5d4) */}
              <rect x="8" y="14" width="4" height="4" fill="#0f172a" />
              <rect x="9" y="15" width="2" height="2" fill="#00f5d4" />
              <rect x="24" y="14" width="4" height="4" fill="#0f172a" />
              <rect x="25" y="15" width="2" height="2" fill="#00f5d4" />
            </svg>
          </div>

          {/* Marcadores Clicáveis ao longo do Corrimão */}
          {Array.from({ length: totalTicks + 1 }).map((_, tickIdx) => {
            const leftPct = (tickIdx / totalTicks) * 100;
            const isWhole = tickIdx % safeDenom === 0;
            const wholeNum = tickIdx / safeDenom;
            const isSelected = hasSelection && selectedTick === tickIdx;

            return (
              <button
                key={`tick-${tickIdx}`}
                type="button"
                disabled={disabled}
                onClick={() => handleTickClick(tickIdx)}
                aria-label={`Posicionar skate na marca ${tickIdx}/${safeDenom}${
                  isWhole ? ` (inteiro ${wholeNum})` : ''
                }`}
                aria-pressed={isSelected}
                style={{ left: `${leftPct}%` }}
                className={`group absolute top-1/2 -translate-x-1/2 -translate-y-1/2 min-w-[36px] min-h-[56px] flex flex-col items-center justify-center focus:outline-none z-10 ${
                  disabled ? 'cursor-not-allowed' : 'cursor-pointer'
                }`}
              >
                {/* Traço vertical do marcador sobre o corrimão */}
                <span
                  className={`block transition-all border border-[#0f172a] ${
                    isSelected
                      ? 'w-3 h-7 bg-[#00f5d4] ring-2 ring-[#fde047] scale-110'
                      : isWhole
                      ? 'w-2.5 h-6 bg-[#fde047] group-hover:scale-110'
                      : 'w-2 h-4.5 bg-[#e2e8f0] group-hover:bg-[#7dd3fc] group-hover:scale-110'
                  }`}
                />

                {/* Rótulo numérico inferior (pilares inteiros sempre visíveis + bolinha selecionada) */}
                <span
                  className={`mt-2 font-pixel leading-none tabular-nums ${
                    isWhole
                      ? 'text-[10px] sm:text-xs text-[#fde047] bg-[#0f172a] px-1.5 py-0.5 border border-[#f59e0b]'
                      : isSelected
                      ? 'text-[8px] text-[#0f172a] bg-[#00f5d4] px-1 py-0.5 border border-[#0f172a]'
                      : 'text-[7px] text-[#94a3b8] opacity-75 group-hover:opacity-100'
                  }`}
                >
                  {isWhole ? wholeNum : '•'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {!compact && (
        <div className="font-dialogue font-semibold text-xs sm:text-sm text-[#1e293b] text-center">
          Clique em um marcador no corrimão metálico para posicionar o skate e depois clique em Confirmar!
        </div>
      )}
    </div>
  );
};

/**
 * Lanterna Japonesa Chōchin em pixel-art 16-bits com tampas de madeira escura,
 * anéis horizontais divisórios e painéis acesos em néon rosa (#ff007f) + ciano (#00f5d4).
 * Quando showSimplified é verdadeiro, dissolve os anéis intermediários fundindo os gomos
 * nos painéis maiores da fração irredutível equivalente.
 */
const NeonChochinLantern: React.FC<{
  numerator: number;
  denominator: number;
  simplifiedNumerator?: number;
  simplifiedDenominator?: number;
  showSimplified?: boolean;
  labelOverride?: string;
}> = ({
  numerator,
  denominator,
  simplifiedNumerator,
  simplifiedDenominator,
  showSimplified = false,
  labelOverride,
}) => {
  const safeDenom = Math.max(1, denominator);
  const activeCount = Math.max(0, Math.min(safeDenom, numerator));
  const hasSimplification =
    Boolean(simplifiedDenominator) &&
    simplifiedDenominator! > 0 &&
    safeDenom % simplifiedDenominator! === 0;
  const mergeFactor = hasSimplification ? Math.round(safeDenom / simplifiedDenominator!) : 1;
  const isMerged = showSimplified && hasSimplification && mergeFactor > 1;
  const displaySimpNum = simplifiedNumerator ?? activeCount;
  const displaySimpDenom = simplifiedDenominator ?? safeDenom;

  const vbW = 280;
  const vbH = 236;
  const bodyX = 84;
  const bodyW = 112;
  const bodyY = 34;
  const bodyH = 156;
  const segH = bodyH / safeDenom;

  return (
    <div className="flex flex-col items-center justify-center gap-2.5 w-full">
      <div className="flex flex-wrap items-center justify-between gap-2 w-full max-w-lg px-1">
        <span className="font-pixel text-[8.5px] sm:text-[9px] text-[#1e293b] uppercase tracking-wider">
          {labelOverride ??
            (isMerged
              ? `Anéis Fundidos · ${displaySimpDenom} painéis`
              : `Lanterna Chōchin · ${safeDenom} gomos iguais`)}
        </span>
        <span
          className={`font-pixel text-[9px] sm:text-[9.5px] px-2 py-0.5 border-2 tabular-nums transition-colors duration-300 ${
            isMerged
              ? 'bg-[#0f172a] text-[#00f5d4] border-[#ff007f] shadow-[2px_2px_0_#ff007f]'
              : 'bg-[#0f172a] text-[#ff70b8] border-[#1e293b]'
          }`}
        >
          {isMerged
            ? `${activeCount}/${safeDenom} = ${displaySimpNum}/${displaySimpDenom} (IRREDUTÍVEL)`
            : `${activeCount}/${safeDenom} acesos`}
        </span>
      </div>

      {/* Palco noturno contrastante para o brilho néon rosa & ciano */}
      <div className="relative w-full max-w-lg bg-gradient-to-b from-[#090d16] via-[#0f172a] to-[#1e1b4b] border-4 border-[#0f172a] shadow-[4px_4px_0_#0f172a] py-3 px-4 flex flex-col items-center justify-center overflow-hidden">
        {/* Halo néon ambiente atrás da lanterna */}
        <div
          className={`pointer-events-none absolute w-56 h-56 rounded-full blur-2xl transition-opacity duration-500 ${
            isMerged ? 'opacity-55' : 'opacity-35'
          }`}
          style={{
            background:
              'radial-gradient(circle, rgba(255,0,127,0.72) 0%, rgba(0,245,212,0.34) 52%, transparent 75%)',
          }}
          aria-hidden="true"
        />

        <svg
          viewBox={`0 0 ${vbW} ${vbH}`}
          className="relative z-10 w-56 h-48 sm:w-64 sm:h-52 drop-shadow-[0_6px_12px_rgba(0,0,0,0.65)]"
          shapeRendering="crispEdges"
          role="img"
          aria-label={
            isMerged
              ? `Lanterna Chōchin simplificada de ${activeCount}/${safeDenom} para ${displaySimpNum}/${displaySimpDenom}`
              : `Lanterna Chōchin com ${activeCount} de ${safeDenom} gomos acesos`
          }
        >
          {/* Cordão de seda superior e argola dourada */}
          <rect x="138" y="0" width="4" height="14" fill="#cbd5e1" />
          <rect x="133" y="10" width="14" height="8" fill="#facc15" stroke="#1c1917" strokeWidth="2" />
          <rect x="137" y="12" width="6" height="4" fill="#0f172a" />

          {/* Tampa superior em madeira escura laqueada (#292524) + friso ciano/dourado */}
          <rect x="96" y="18" width="88" height="16" fill="#292524" stroke="#090d16" strokeWidth="3" />
          <rect x="102" y="21" width="76" height="4" fill="#57534e" />
          <rect x="92" y="29" width="96" height="5" fill="#451a03" stroke="#090d16" strokeWidth="2" />
          <rect x="100" y="30" width="80" height="2" fill="#facc15" />

          {/* Contorno externo da lanterna e barras laterais em néon ciano */}
          <rect
            x={bodyX - 4}
            y={bodyY}
            width={bodyW + 8}
            height={bodyH}
            fill="#090d16"
            stroke={isMerged ? '#00f5d4' : '#334155'}
            strokeWidth={isMerged ? '3' : '2.5'}
          />
          <rect x={bodyX - 3} y={bodyY + 2} width="3" height={bodyH - 4} fill="#00f5d4" opacity={isMerged ? 0.95 : 0.45} />
          <rect x={bodyX + bodyW} y={bodyY + 2} width="3" height={bodyH - 4} fill="#00f5d4" opacity={isMerged ? 0.95 : 0.45} />

          {/* Segmentos (gomos horizontais) da lanterna */}
          {Array.from({ length: safeDenom }).map((_, idx) => {
            const sy = bodyY + idx * segH;
            const isLit = idx < activeCount;

            return (
              <g key={`seg-${idx}`}>
                <rect
                  x={bodyX}
                  y={sy}
                  width={bodyW}
                  height={segH + 0.4}
                  fill={isLit ? '#ff007f' : '#27293d'}
                />
                {/* Brilho vertical interno estilo papel de arroz luminoso */}
                <rect
                  x={bodyX + 10}
                  y={sy}
                  width="18"
                  height={segH + 0.4}
                  fill={isLit ? '#ff70b8' : '#383b56'}
                  opacity={isLit ? 0.72 : 0.55}
                />
                <rect
                  x={bodyX + 34}
                  y={sy}
                  width="44"
                  height={segH + 0.4}
                  fill={isLit ? '#ff4da6' : '#2e3148'}
                  opacity={isLit ? 0.55 : 0.45}
                />
                {/* Sombra direita do cilindro */}
                <rect
                  x={bodyX + bodyW - 14}
                  y={sy}
                  width="14"
                  height={segH + 0.4}
                  fill={isLit ? '#be185d' : '#1b1d2e'}
                  opacity="0.7"
                />
                {/* Detalhe ciano sutil nos painéis acesos */}
                {isLit && (
                  <rect
                    x={bodyX + 3}
                    y={sy + Math.max(1, segH * 0.25)}
                    width="3"
                    height={Math.max(2, segH * 0.5)}
                    fill="#00f5d4"
                    opacity="0.88"
                  />
                )}
              </g>
            );
          })}

          {/* Anéis divisórios horizontais (os intermediários desaparecem suavemente ao simplificar) */}
          {Array.from({ length: safeDenom - 1 }).map((_, idx) => {
            const ringIdx = idx + 1;
            const ry = bodyY + ringIdx * segH;
            const isKeptBoundary = hasSimplification && ringIdx % mergeFactor === 0;
            const dissolve = isMerged && !isKeptBoundary;

            return (
              <g
                key={`ring-${ringIdx}`}
                style={{
                  opacity: dissolve ? 0 : 1,
                  transform: dissolve ? 'scaleY(0.1)' : 'scaleY(1)',
                  transformOrigin: `${bodyX + bodyW / 2}px ${ry}px`,
                  transition: 'opacity 480ms ease-out, transform 480ms ease-out',
                }}
              >
                {/* Aro escuro da armação Chōchin */}
                <rect
                  x={bodyX - 5}
                  y={ry - (isMerged && isKeptBoundary ? 2.5 : 1.5)}
                  width={bodyW + 10}
                  height={isMerged && isKeptBoundary ? 5 : 3}
                  fill={isMerged && isKeptBoundary ? '#00f5d4' : '#0f172a'}
                />
                <rect
                  x={bodyX - 2}
                  y={ry - 1}
                  width={bodyW + 4}
                  height={isMerged && isKeptBoundary ? 2 : 1.5}
                  fill={isMerged && isKeptBoundary ? '#ecfeff' : '#64748b'}
                />
              </g>
            );
          })}

          {/* Indicadores visuais laterais dos painéis unificados quando simplificado */}
          {isMerged &&
            Array.from({ length: displaySimpDenom }).map((_, groupIdx) => {
              const groupH = bodyH / displaySimpDenom;
              const gy = bodyY + groupIdx * groupH;
              const isGroupLit = groupIdx < displaySimpNum;
              return (
                <g key={`bracket-${groupIdx}`}>
                  <rect
                    x={bodyX + bodyW + 12}
                    y={gy + 2}
                    width="4"
                    height={Math.max(4, groupH - 4)}
                    fill={isGroupLit ? '#00f5d4' : '#475569'}
                  />
                  <text
                    x={bodyX + bodyW + 24}
                    y={gy + groupH / 2 + 4}
                    fill={isGroupLit ? '#fde047' : '#94a3b8'}
                    fontSize="10"
                    fontFamily="Press Start 2P, monospace"
                    fontWeight="bold"
                  >
                    {groupIdx + 1}
                  </text>
                </g>
              );
            })}

          {/* Tampa inferior de madeira escura + pingente festivo */}
          <rect x="92" y={bodyY + bodyH} width="96" height="5" fill="#451a03" stroke="#090d16" strokeWidth="2" />
          <rect x="96" y={bodyY + bodyH + 5} width="88" height="13" fill="#292524" stroke="#090d16" strokeWidth="3" />
          <rect x="104" y={bodyY + bodyH + 7} width="72" height="3" fill="#57534e" />
          <rect x="134" y={bodyY + bodyH + 18} width="12" height="6" fill="#facc15" stroke="#090d16" strokeWidth="2" />
          {/* Fios do pingente néon rosa + ciano */}
          <rect x="135" y={bodyY + bodyH + 24} width="4" height="18" fill="#ff007f" />
          <rect x="141" y={bodyY + bodyH + 24} width="4" height="18" fill="#00f5d4" />
        </svg>
      </div>
    </div>
  );
};

/**
 * Renderiza uma corda trançada de montanhismo em pixel art 16-bits (#e09f3e e #9e2a2b)
 * com mosquetões metálicos nas divisões e linhas tracejadas opcionais de denominador comum.
 */
const ClimbingRopeBar: React.FC<{
  numerator: number;
  denominator: number;
  commonDenominator?: number;
  alignCommonDenominator?: boolean;
  label?: string;
  compact?: boolean;
  joinedSuccess?: boolean;
}> = ({
  numerator,
  denominator,
  commonDenominator,
  alignCommonDenominator = false,
  label,
  compact = false,
  joinedSuccess = false,
}) => {
  const safeDenom = Math.max(1, denominator);
  const safeNum = Math.max(0, Math.min(safeDenom, numerator));
  const commonDenom =
    commonDenominator && commonDenominator >= safeDenom ? commonDenominator : safeDenom;
  const multiplier = Math.max(1, Math.round(commonDenom / safeDenom));
  const convertedNum = safeNum * multiplier;
  const showSubdivisions = alignCommonDenominator && commonDenom > safeDenom;

  const vbW = 340;
  const vbH = 46;
  const ropeX = 18;
  const ropeW = vbW - 36;
  const ropeY = 15;
  const ropeH = 16;
  const segW = ropeW / safeDenom;
  const commonSegW = ropeW / commonDenom;

  return (
    <div className="w-full flex flex-col items-center gap-1">
      <div className="w-full max-w-md flex items-center justify-between px-1">
        <span className="font-pixel text-[8px] text-[#78350f] uppercase tracking-wide">
          {label ?? 'Corda de Escalada'}
        </span>
        <span className="font-pixel text-[9px] bg-[#fdfbf7] border-2 border-[#292524] px-2 py-0.5 tabular-nums text-[#292524]">
          {showSubdivisions ? (
            <>
              <span>{safeNum}/{safeDenom}</span>
              <span className="text-[#9e2a2b] mx-1">=</span>
              <span className="text-[#0369a1] font-black">{convertedNum}/{commonDenom}</span>
            </>
          ) : (
            <span>{safeNum}/{safeDenom}</span>
          )}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${vbW} ${vbH}`}
        className={`w-full ${compact ? 'h-9' : 'max-w-md h-12 sm:h-13'}`}
        shapeRendering="crispEdges"
        role="img"
        aria-label={`Corda de escalada mostrando ${safeNum} de ${safeDenom}${
          showSubdivisions ? ` equivalente a ${convertedNum} de ${commonDenom}` : ''
        }`}
      >
        {/* Sombra dura da corda */}
        <rect x={ropeX + 2} y={ropeY + 4} width={ropeW} height={ropeH} fill="#1c1917" opacity="0.28" />

        {/* Segmentos de corda dentro de 1 inteiro */}
        {Array.from({ length: safeDenom }).map((_, i) => {
          const sx = ropeX + i * segW;
          const isFilled = i < safeNum;
          const strandDots = Math.max(2, Math.floor(segW / 12));
          const dotStep = segW / strandDots;

          return (
            <g key={i}>
              {/* Corpo base do segmento */}
              <rect
                x={sx}
                y={ropeY}
                width={segW}
                height={ropeH}
                fill={isFilled ? '#e09f3e' : '#e7d7c1'}
                stroke={isFilled ? '#292524' : '#94a3b8'}
                strokeWidth="2"
                strokeDasharray={isFilled ? undefined : '4 3'}
              />
              {isFilled && (
                <>
                  {/* Trança superior dourada e padrão carmesim #9e2a2b */}
                  <rect x={sx + 2} y={ropeY + 2} width={Math.max(2, segW - 4)} height="3" fill="#fde68a" />
                  <rect x={sx + 2} y={ropeY + ropeH - 5} width={Math.max(2, segW - 4)} height="3" fill="#b45309" />
                  {Array.from({ length: strandDots }).map((__, d) => (
                    <g key={d}>
                      <rect
                        x={sx + d * dotStep + 3}
                        y={ropeY + 5}
                        width={Math.max(4, dotStep * 0.45)}
                        height="6"
                        fill="#9e2a2b"
                      />
                      <rect
                        x={sx + d * dotStep + 4}
                        y={ropeY + 6}
                        width={Math.max(2, dotStep * 0.25)}
                        height="2"
                        fill="#ef4444"
                      />
                    </g>
                  ))}
                </>
              )}
            </g>
          );
        })}

        {/* Linhas tracejadas de subdivisão comum (MMC) */}
        {showSubdivisions &&
          Array.from({ length: commonDenom - 1 }).map((_, k) => {
            const tx = ropeX + (k + 1) * commonSegW;
            const isAlreadyDiv = ((k + 1) * safeDenom) % commonDenom === 0;
            if (isAlreadyDiv) return null;
            return (
              <g key={`sub-${k}`}>
                <line
                  x1={tx}
                  y1={4}
                  x2={tx}
                  y2={vbH - 4}
                  stroke="#0284c7"
                  strokeWidth="2"
                  strokeDasharray="4 3"
                />
                <rect x={tx - 2} y={5} width="4" height="4" fill="#38bdf8" stroke="#0f172a" strokeWidth="1" />
              </g>
            );
          })}

        {/* Mosquetões metálicos nos pontos de divisão originais */}
        {Array.from({ length: safeDenom + 1 }).map((_, i) => {
          const cx = ropeX + i * segW;
          const isActiveNode = i <= safeNum;
          return (
            <g key={`carabiner-${i}`}>
              {/* Argola oval pixel-art de aço */}
              <rect
                x={cx - 4}
                y={ropeY - 4}
                width="8"
                height={ropeH + 8}
                fill={isActiveNode ? (joinedSuccess ? '#fde047' : '#94a3b8') : '#cbd5e1'}
                stroke="#0f172a"
                strokeWidth="2"
              />
              <rect
                x={cx - 2}
                y={ropeY - 1}
                width="4"
                height={ropeH + 2}
                fill={isActiveNode ? '#e2e8f0' : '#f1f5f9'}
              />
              {/* Trava lateral do mosquetão */}
              <rect
                x={cx - 3}
                y={ropeY + 4}
                width="6"
                height="4"
                fill={isActiveNode ? '#dc2626' : '#64748b'}
              />
            </g>
          );
        })}
      </svg>
    </div>
  );
};

/**
 * Renderiza blocos de gelo glacial translúcido (#90e0ef, #00b4d8) com neve no topo
 * e estilhaçamento de cristais quando uma fração é subtraída corretamente.
 */
const GlacialIceBar: React.FC<{
  numerator: number;
  denominator: number;
  commonDenominator?: number;
  alignCommonDenominator?: boolean;
  label?: string;
  compact?: boolean;
  isSubtrahend?: boolean;
  shatterActive?: boolean;
}> = ({
  numerator,
  denominator,
  commonDenominator,
  alignCommonDenominator = false,
  label,
  compact = false,
  isSubtrahend = false,
  shatterActive = false,
}) => {
  const safeDenom = Math.max(1, denominator);
  const safeNum = Math.max(0, Math.min(safeDenom, numerator));
  const commonDenom =
    commonDenominator && commonDenominator >= safeDenom ? commonDenominator : safeDenom;
  const multiplier = Math.max(1, Math.round(commonDenom / safeDenom));
  const convertedNum = safeNum * multiplier;
  const showSubdivisions = alignCommonDenominator && commonDenom > safeDenom;

  const vbW = 340;
  const vbH = 50;
  const iceX = 18;
  const iceW = vbW - 36;
  const iceY = 12;
  const iceH = 26;
  const segW = iceW / safeDenom;
  const commonSegW = iceW / commonDenom;

  return (
    <div className="w-full flex flex-col items-center gap-1 relative">
      <div className="w-full max-w-md flex items-center justify-between px-1">
        <span className="font-pixel text-[8px] text-[#0c4a6e] uppercase tracking-wide">
          {label ?? 'Bloco de Gelo Glacial'}
        </span>
        <span className="font-pixel text-[9px] bg-[#fdfbf7] border-2 border-[#0c4a6e] px-2 py-0.5 tabular-nums text-[#0c4a6e]">
          {showSubdivisions ? (
            <>
              <span>{safeNum}/{safeDenom}</span>
              <span className="text-[#0284c7] mx-1">=</span>
              <span className="text-[#b91c1c] font-black">{convertedNum}/{commonDenom}</span>
            </>
          ) : (
            <span>{safeNum}/{safeDenom}</span>
          )}
        </span>
      </div>

      <div className="relative w-full max-w-md">
        <svg
          viewBox={`0 0 ${vbW} ${vbH}`}
          className={`w-full ${compact ? 'h-10' : 'h-13 sm:h-14'}`}
          shapeRendering="crispEdges"
          role="img"
          aria-label={`Bloco de gelo glacial mostrando ${safeNum} de ${safeDenom}${
            showSubdivisions ? ` equivalente a ${convertedNum} de ${commonDenom}` : ''
          }`}
        >
          {/* Sombra fria do bloco */}
          <rect x={iceX + 2} y={iceY + 4} width={iceW} height={iceH} fill="#0c4a6e" opacity="0.22" />

          {Array.from({ length: safeDenom }).map((_, i) => {
            const sx = iceX + i * segW;
            const isFilled = i < safeNum;
            const isCarved = isSubtrahend && isFilled;

            return (
              <g key={i} opacity={shatterActive && isCarved ? 0.28 : 1}>
                <rect
                  x={sx}
                  y={iceY}
                  width={segW}
                  height={iceH}
                  fill={
                    isCarved
                      ? '#bae6fd'
                      : isFilled
                      ? '#00b4d8'
                      : '#f0f9ff'
                  }
                  stroke={isCarved ? '#b91c1c' : isFilled ? '#0c4a6e' : '#94a3b8'}
                  strokeWidth="2"
                  strokeDasharray={!isFilled || isCarved ? '4 3' : undefined}
                />
                {isFilled && (
                  <>
                    {/* Camada interna azul-gelo translúcido (#90e0ef) */}
                    <rect
                      x={sx + 2}
                      y={iceY + 5}
                      width={Math.max(2, segW - 4)}
                      height={iceH - 9}
                      fill={isCarved ? '#e0f2fe' : '#90e0ef'}
                      opacity={isCarved ? 0.65 : 0.88}
                    />
                    {/* Camada de neve fofa no topo do bloco */}
                    <rect
                      x={sx + 1}
                      y={iceY - 2}
                      width={Math.max(2, segW - 2)}
                      height="6"
                      fill="#ffffff"
                      stroke="#0c4a6e"
                      strokeWidth="1.5"
                    />
                    <rect
                      x={sx + 3}
                      y={iceY + 2}
                      width={Math.max(2, segW - 6)}
                      height="2"
                      fill="#bae6fd"
                    />
                    {/* Reflexo diagonal cristalino */}
                    <rect
                      x={sx + 5}
                      y={iceY + 8}
                      width={Math.max(3, Math.min(10, segW * 0.28))}
                      height="3"
                      fill="#ffffff"
                      opacity="0.85"
                    />
                    {isCarved && (
                      <line
                        x1={sx + 4}
                        y1={iceY + 6}
                        x2={sx + segW - 4}
                        y2={iceY + iceH - 4}
                        stroke="#dc2626"
                        strokeWidth="2"
                        strokeDasharray="3 2"
                      />
                    )}
                  </>
                )}
              </g>
            );
          })}

          {/* Linhas tracejadas de subdivisão comum */}
          {showSubdivisions &&
            Array.from({ length: commonDenom - 1 }).map((_, k) => {
              const tx = iceX + (k + 1) * commonSegW;
              const isAlreadyDiv = ((k + 1) * safeDenom) % commonDenom === 0;
              if (isAlreadyDiv) return null;
              return (
                <g key={`ice-sub-${k}`}>
                  <line
                    x1={tx}
                    y1={3}
                    x2={tx}
                    y2={vbH - 3}
                    stroke="#f59e0b"
                    strokeWidth="2"
                    strokeDasharray="4 3"
                  />
                  <rect x={tx - 2} y={3} width="4" height="4" fill="#fde047" stroke="#0c4a6e" strokeWidth="1" />
                </g>
              );
            })}
        </svg>

        {/* Partículas de cristais de gelo estilhaçando na subtração */}
        {shatterActive && isSubtrahend && (
          <div className="absolute inset-0 pointer-events-none overflow-visible" aria-hidden="true">
            {[
              { left: '14%', top: '34%', dx: '-18px', dy: '-24px', col: '#90e0ef' },
              { left: '24%', top: '42%', dx: '12px', dy: '-28px', col: '#ffffff' },
              { left: '34%', top: '38%', dx: '-8px', dy: '22px', col: '#00b4d8' },
              { left: '44%', top: '30%', dx: '22px', dy: '-18px', col: '#bae6fd' },
              { left: '29%', top: '52%', dx: '18px', dy: '24px', col: '#90e0ef' },
            ].map((shard, idx) => (
              <span
                key={idx}
                className="absolute w-2.5 h-2.5 border border-[#0c4a6e] anim-ice-shatter"
                style={
                  {
                    left: shard.left,
                    top: shard.top,
                    backgroundColor: shard.col,
                    '--shard-dx': shard.dx,
                    '--shard-dy': shard.dy,
                  } as React.CSSProperties
                }
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

/**
 * Palco visual para operações (+ ou -) com denominadores diferentes, alinhamento vertical de 1 inteiro
 * e sobreposição de subdivisão comum.
 */
const FractionOperationVisual: React.FC<{
  spec: FractionOperationSpec;
  theme?: string;
  alignCommonDenominator: boolean;
  operationSolved: boolean;
  resultNumerator: number;
  resultDenominator: number;
  simplifiedNumerator?: number;
  simplifiedDenominator?: number;
}> = ({
  spec,
  theme,
  alignCommonDenominator,
  operationSolved,
  resultNumerator,
  resultDenominator,
  simplifiedNumerator,
  simplifiedDenominator,
}) => {
  const isIce = theme === 'glacial_ice';
  const leftMult = Math.max(1, Math.round(spec.commonDenominator / spec.left.denominator));
  const rightMult = Math.max(1, Math.round(spec.commonDenominator / spec.right.denominator));
  const leftConv = spec.left.numerator * leftMult;
  const rightConv = spec.right.numerator * rightMult;

  return (
    <div className="w-full max-w-lg flex flex-col items-center gap-2.5">
      <div className="w-full bg-[#fdfbf7]/90 border-2 border-[#44403c] px-3 py-2.5 shadow-[2px_2px_0_#1e293b]">
        {isIce ? (
          <GlacialIceBar
            numerator={spec.left.numerator}
            denominator={spec.left.denominator}
            commonDenominator={spec.commonDenominator}
            alignCommonDenominator={alignCommonDenominator}
            label={spec.left.label}
          />
        ) : (
          <ClimbingRopeBar
            numerator={spec.left.numerator}
            denominator={spec.left.denominator}
            commonDenominator={spec.commonDenominator}
            alignCommonDenominator={alignCommonDenominator}
            label={spec.left.label}
            joinedSuccess={operationSolved}
          />
        )}
      </div>

      {/* Placa do Operador (+ ou -) e Equivalência em Denominador Comum */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        <div className="px-3 py-1 bg-[#1e293b] border-2 border-[#facc15] text-[#fde047] font-pixel text-xs shadow-[2px_2px_0_#0f172a] tabular-nums">
          {spec.operator === '+' ? '+ UNIR' : '- ESCULPIR'}
        </div>
        {alignCommonDenominator && (
          <div className="px-3 py-1 bg-[#0c4a6e] border-2 border-[#7dd3fc] text-[#f0f9ff] font-pixel text-[9px] sm:text-[10px] shadow-[2px_2px_0_#0f172a] tabular-nums">
            {leftConv}/{spec.commonDenominator} {spec.operator} {rightConv}/{spec.commonDenominator} ={' '}
            {operationSolved ? `${resultNumerator}/${resultDenominator}` : '?'}
          </div>
        )}
      </div>

      <div
        className={`w-full bg-[#fdfbf7]/90 border-2 border-[#44403c] px-3 py-2.5 shadow-[2px_2px_0_#1e293b] ${
          !isIce && operationSolved ? 'anim-rope-join' : ''
        }`}
      >
        {isIce ? (
          <GlacialIceBar
            numerator={spec.right.numerator}
            denominator={spec.right.denominator}
            commonDenominator={spec.commonDenominator}
            alignCommonDenominator={alignCommonDenominator}
            label={spec.right.label}
            isSubtrahend={spec.operator === '-'}
            shatterActive={operationSolved}
          />
        ) : (
          <ClimbingRopeBar
            numerator={spec.right.numerator}
            denominator={spec.right.denominator}
            commonDenominator={spec.commonDenominator}
            alignCommonDenominator={alignCommonDenominator}
            label={spec.right.label}
            joinedSuccess={operationSolved}
          />
        )}
      </div>

      {/* Resultado Visual Unido / Restante após acertar */}
      {operationSolved && (
        <div className="w-full bg-[#ecfdf5] border-2 border-[#059669] px-3 py-2 shadow-[2px_2px_0_#064e3b]">
          {isIce ? (
            <GlacialIceBar
              numerator={resultNumerator}
              denominator={resultDenominator}
              label={
                simplifiedNumerator && simplifiedDenominator
                  ? `Gelo Restante: ${resultNumerator}/${resultDenominator} (= ${simplifiedNumerator}/${simplifiedDenominator})`
                  : `Gelo Restante: ${resultNumerator}/${resultDenominator}`
              }
              compact
            />
          ) : (
            <ClimbingRopeBar
              numerator={resultNumerator}
              denominator={resultDenominator}
              label={
                simplifiedNumerator && simplifiedDenominator
                  ? `Corda Unida: ${resultNumerator}/${resultDenominator} (= ${simplifiedNumerator}/${simplifiedDenominator})`
                  : `Corda Unida: ${resultNumerator}/${resultDenominator}`
              }
              compact
              joinedSuccess
            />
          )}
        </div>
      )}
    </div>
  );
};

/**
 * Moldes de pedra obsidiana (#2b2d42) preenchidos com metal incandescente (#ff5400 -> #ffbd00)
 * que se fundem automaticamente em lingotes completos quando o total ultrapassa 1 inteiro.
 */
const RepeatedAdditionLavaIngots: React.FC<{
  spec: Extract<MultiplicationStepSpec, { kind: 'repeated_addition' }>;
  solved?: boolean;
  simplifiedNumerator?: number;
  simplifiedDenominator?: number;
}> = ({ spec, solved = false, simplifiedNumerator, simplifiedDenominator }) => {
  const { multiplier, unitNumerator, unitDenominator, totalNumerator, totalDenominator, itemLabel } = spec;
  const wholeIngots = Math.floor(totalNumerator / totalDenominator);
  const remainder = totalNumerator % totalDenominator;
  const fusedBarsCount = Math.max(1, wholeIngots + (remainder > 0 ? 1 : 0));

  return (
    <div className="flex flex-col items-center justify-center gap-3 w-full max-w-xl">
      {/* Cabeçalho da soma repetida */}
      <div className="w-full flex flex-wrap items-center justify-between gap-2 px-1">
        <span className="font-pixel text-[9px] text-[#78350f] uppercase tracking-wider">
          Forja · {multiplier} moldes de {unitNumerator}/{unitDenominator} ({itemLabel})
        </span>
        <span className="font-pixel text-[9px] text-[#ffbd00] bg-[#2b2d42] border-2 border-[#0f172a] px-2 py-0.5 tabular-nums">
          {multiplier} × {unitNumerator}/{unitDenominator} = {solved ? `${totalNumerator}/${totalDenominator}` : '?'}
        </span>
      </div>

      {/* Linha dos K moldes de obsidiana individuais */}
      <div className="w-full flex flex-wrap items-center justify-center gap-2 bg-[#1c1926] border-3 border-[#2b2d42] p-3 shadow-[3px_3px_0_#0f172a]">
        {Array.from({ length: multiplier }).map((_, moldIdx) => (
          <React.Fragment key={moldIdx}>
            <div className="flex flex-col items-center gap-1">
              <div
                className="grid gap-1 bg-[#2b2d42] p-1.5 border-2 border-[#4a4e69] shadow-[inset_0_2px_4px_rgba(0,0,0,0.65)]"
                style={{
                  gridTemplateColumns: `repeat(${unitDenominator}, minmax(0, 1fr))`,
                  minWidth: unitDenominator >= 8 ? '114px' : '92px',
                }}
              >
                {Array.from({ length: unitDenominator }).map((__, cellIdx) => {
                  const isMolten = cellIdx < unitNumerator;
                  return (
                    <div
                      key={cellIdx}
                      className="h-7 sm:h-8 border border-[#141521]"
                      style={{
                        background: isMolten
                          ? 'linear-gradient(180deg, #ffbd00 0%, #ff5400 72%, #c2410c 100%)'
                          : '#181a28',
                        boxShadow: isMolten
                          ? 'inset 0 2px 0 rgba(255,255,255,0.45), 0 0 6px rgba(255,84,0,0.65)'
                          : 'inset 0 2px 3px rgba(0,0,0,0.8)',
                      }}
                    />
                  );
                })}
              </div>
              <span className="font-pixel text-[7.5px] text-[#fde68a] tabular-nums">
                {itemLabel} #{moldIdx + 1} ({unitNumerator}/{unitDenominator})
              </span>
            </div>
            {moldIdx < multiplier - 1 && (
              <span className="font-pixel text-sm text-[#ffbd00] px-0.5 self-center" aria-hidden="true">
                +
              </span>
            )}
          </React.Fragment>
        ))}
      </div>

      {/* Área de Fusão Automática em Lingotes Completos */}
      <div className="w-full bg-[#2b2d42] border-3 border-[#0f172a] p-3 shadow-[3px_3px_0_#0f172a] flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-pixel text-[8.5px] text-[#ffbd00] uppercase tracking-wider">
            Fusão na Bigorna ({totalNumerator} partes de {totalDenominator} por lingote)
          </span>
          <span className="font-dialogue font-bold text-xs text-[#fed7aa] tabular-nums">
            {wholeIngots > 0
              ? `${wholeIngots} lingote${wholeIngots > 1 ? 's' : ''} inteiro${wholeIngots > 1 ? 's' : ''}${
                  remainder > 0 ? ` + ${remainder}/${totalDenominator}` : ''
                }`
              : `${totalNumerator}/${totalDenominator} de 1 lingote`}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {Array.from({ length: fusedBarsCount }).map((_, ingotIdx) => {
            const filledInThisIngot = Math.max(
              0,
              Math.min(totalDenominator, totalNumerator - ingotIdx * totalDenominator)
            );
            const isFullIngot = filledInThisIngot === totalDenominator;

            return (
              <div
                key={ingotIdx}
                className={`p-2 border-2 ${
                  isFullIngot
                    ? 'bg-[#1a1824] border-[#ffbd00] shadow-[0_0_12px_rgba(255,189,0,0.4)]'
                    : 'bg-[#181a28] border-[#64748b]'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-pixel text-[7.5px] text-[#fef3c7]">
                    LINGOTE #{ingotIdx + 1}
                  </span>
                  <span
                    className={`font-pixel text-[7.5px] px-1.5 py-0.5 tabular-nums ${
                      isFullIngot
                        ? 'bg-[#ffbd00] text-[#1c1917]'
                        : 'bg-[#334155] text-[#fde68a]'
                    }`}
                  >
                    {isFullIngot ? '1 INTEIRO' : `${filledInThisIngot}/${totalDenominator}`}
                  </span>
                </div>
                <div
                  className="grid gap-1"
                  style={{
                    gridTemplateColumns: `repeat(${totalDenominator}, minmax(0, 1fr))`,
                  }}
                >
                  {Array.from({ length: totalDenominator }).map((__, segIdx) => {
                    const isFilled = segIdx < filledInThisIngot;
                    return (
                      <div
                        key={segIdx}
                        className="h-6 border border-[#0f172a]"
                        style={{
                          background: isFilled
                            ? 'linear-gradient(180deg, #ffbd00 0%, #ff5400 85%)'
                            : '#0f172a',
                          boxShadow: isFilled
                            ? 'inset 0 2px 0 rgba(255,255,255,0.4)'
                            : 'inset 0 2px 3px rgba(0,0,0,0.75)',
                        }}
                      />
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {solved && simplifiedNumerator && simplifiedDenominator && (
          <div className="text-center font-pixel text-[9px] text-[#6ee7b7] pt-1 tabular-nums">
            SIMPLIFICADO: {totalNumerator}/{totalDenominator} = {simplifiedNumerator}/{simplifiedDenominator} ({wholeIngots} {remainder > 0 ? `1/${simplifiedDenominator}` : ''})
          </div>
        )}
      </div>
    </div>
  );
};

/**
 * Modelo de Área em Grelha Sobreposta (Prancheta Tática de Rugby em Pixel Art):
 * - Colunas verticais da 1ª fração pintadas em vermelho-lava
 * - Linhas horizontais da 2ª fração pintadas em amarelo-brasa
 * - Interseção sobreposta em laranja brilhante pulsante revelando o produto
 */
const TacticalFieldAreaGrid: React.FC<{
  spec: Extract<MultiplicationStepSpec, { kind: 'area_grid' }>;
  solved?: boolean;
  simplifiedNumerator?: number;
  simplifiedDenominator?: number;
}> = ({ spec, solved = false, simplifiedNumerator, simplifiedDenominator }) => {
  const {
    firstNumerator,
    firstDenominator,
    secondNumerator,
    secondDenominator,
    widthLabel,
    depthLabel,
  } = spec;

  const totalCells = firstDenominator * secondDenominator;
  const overlapCells = firstNumerator * secondNumerator;

  return (
    <div className="flex flex-col items-center justify-center gap-2.5 w-full max-w-xl">
      {/* Cabeçalho da Prancheta Tática */}
      <div className="w-full flex flex-wrap items-center justify-between gap-2 px-1">
        <span className="font-pixel text-[9px] text-[#78350f] uppercase tracking-wider">
          Prancheta Tática · Modelo de Área ({firstDenominator} × {secondDenominator})
        </span>
        <span className="font-pixel text-[9px] text-[#fef08a] bg-[#2b2d42] border-2 border-[#0f172a] px-2 py-0.5 tabular-nums">
          {firstNumerator}/{firstDenominator} × {secondNumerator}/{secondDenominator} ={' '}
          {solved
            ? simplifiedNumerator && simplifiedDenominator
              ? `${overlapCells}/${totalCells} (${simplifiedNumerator}/${simplifiedDenominator})`
              : `${overlapCells}/${totalCells}`
            : '?'}
        </span>
      </div>

      {/* Prancheta Pixel Art com Clipe Dourado & Linhas de Giz Branco */}
      <div className="relative w-full bg-[#3d3138] border-4 border-[#1e293b] shadow-[4px_4px_0_#0f172a] p-3 sm:p-4">
        {/* Clipe metálico dourado no topo da prancheta */}
        <div className="mx-auto -mt-5 mb-2 w-24 h-3.5 bg-[#ffbd00] border-2 border-[#1e293b] shadow-[0_2px_0_#0f172a] flex items-center justify-center">
          <span className="w-10 h-1 bg-[#78350f]" />
        </div>

        {/* Rótulo do Eixo Horizontal (1ª Fração — Colunas Vermelho-Lava) */}
        <div className="flex items-center justify-between mb-1.5 px-1">
          <span className="font-pixel text-[8px] text-[#fca5a5] uppercase">
            ▼ {widthLabel}: {firstNumerator} de {firstDenominator} colunas
          </span>
          <span className="font-pixel text-[8px] text-[#fde047] uppercase">
            ▶ {depthLabel}: {secondNumerator} de {secondDenominator} linhas
          </span>
        </div>

        {/* Grelha do Campo de Rugby com Linhas de Giz Branco */}
        <div className="border-2 border-[#f8fafc] bg-[#2d2329] p-1.5">
          <div
            className="grid gap-1"
            style={{
              gridTemplateColumns: `repeat(${firstDenominator}, minmax(0, 1fr))`,
            }}
            role="img"
            aria-label={`Grelha tática ${firstDenominator} por ${secondDenominator} com ${overlapCells} de ${totalCells} células na interseção`}
          >
            {Array.from({ length: secondDenominator }).map((_, rowIdx) =>
              Array.from({ length: firstDenominator }).map((__, colIdx) => {
                const inFirst = colIdx < firstNumerator;
                const inSecond = rowIdx < secondNumerator;
                const isIntersection = inFirst && inSecond;

                return (
                  <div
                    key={`${rowIdx}-${colIdx}`}
                    className={`relative h-10 sm:h-12 border border-[#f8fafc]/75 flex items-center justify-center transition-all ${
                      isIntersection ? 'anim-tactical-intersection z-10' : ''
                    }`}
                    style={{
                      background: isIntersection
                        ? 'linear-gradient(135deg, #ffbd00 0%, #ff5400 70%, #ea580c 100%)'
                        : inFirst
                        ? 'rgba(220, 38, 38, 0.58)'
                        : inSecond
                        ? 'rgba(250, 204, 21, 0.52)'
                        : 'rgba(61, 49, 56, 0.85)',
                    }}
                  >
                    {/* Marcação tática de giz nas células */}
                    {isIntersection ? (
                      <span className="font-pixel text-[10px] text-white drop-shadow-[0_1px_0_#0f172a]">
                        ★
                      </span>
                    ) : inFirst ? (
                      <span className="w-1.5 h-4 bg-[#fecaca]/65" />
                    ) : inSecond ? (
                      <span className="w-4 h-1.5 bg-[#fef9c3]/70" />
                    ) : (
                      <span className="w-1 h-1 bg-[#f8fafc]/25" />
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Legenda Clara Semântica (Cor + Símbolo + Contagem) */}
        <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2 sm:gap-3 text-[11px] font-dialogue font-bold text-[#f8fafc]">
          <span className="inline-flex items-center gap-1.5 bg-[#1e293b] border border-[#ef4444] px-2 py-0.5">
            <span className="w-2.5 h-2.5 bg-[#dc2626] border border-white inline-block" />
            <span>{firstNumerator}/{firstDenominator} Vermelho-Lava</span>
          </span>
          <span className="inline-flex items-center gap-1.5 bg-[#1e293b] border border-[#facc15] px-2 py-0.5">
            <span className="w-2.5 h-2.5 bg-[#facc15] border border-white inline-block" />
            <span>{secondNumerator}/{secondDenominator} Amarelo-Brasa</span>
          </span>
          <span className="inline-flex items-center gap-1.5 bg-[#1e293b] border border-[#ffbd00] px-2 py-0.5 text-[#fde047]">
            <span className="w-2.5 h-2.5 bg-[#ff5400] border border-white inline-block" />
            <span>★ Interseção: {overlapCells} de {totalCells}</span>
          </span>
        </div>
      </div>
    </div>
  );
};

const AlchemyFlaskDivisionMeasure: React.FC<{
  spec: DivisionMeasureStepSpec;
  showSlices?: boolean;
  solved?: boolean;
}> = ({ spec, showSlices = false, solved = false }) => {
  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
  const isWholeDividend = spec.dividendDenominator === 1;
  const commonDenom =
    (spec.dividendDenominator * spec.divisorDenominator) /
    gcd(spec.dividendDenominator, spec.divisorDenominator);
  const filledUnits = spec.dividendNumerator * (commonDenom / spec.dividendDenominator);
  const divisorUnits = Math.max(
    1,
    spec.divisorNumerator * (commonDenom / spec.divisorDenominator)
  );
  const slicesPerWhole = Math.max(
    1,
    Math.round(spec.divisorDenominator / spec.divisorNumerator)
  );

  return (
    <div className="flex flex-col items-center justify-center gap-3 w-full">
      {/* Cabeçalho do Reservatório Principal */}
      <div className="flex flex-wrap items-center justify-between gap-2 w-full max-w-xl px-1">
        <span className="font-pixel text-[9px] text-[#78350f] uppercase tracking-wider">
          {spec.containerLabel}
        </span>
        <span className="font-pixel text-[9px] text-[#0f172a] bg-[#fdfbf7] border-2 border-[#44403c] px-2 py-0.5 tabular-nums">
          {isWholeDividend
            ? `${spec.dividendNumerator} L ÷ ${spec.divisorNumerator}/${spec.divisorDenominator} L`
            : `${spec.dividendNumerator}/${spec.dividendDenominator} L ÷ ${spec.divisorNumerator}/${spec.divisorDenominator} L`}
        </span>
      </div>

      {/* Bancada Alquímica: Reservatório Superior + Frasco Divisor Inferior */}
      <div
        className="w-full max-w-xl bg-[#141118] border-3 border-[#44403c] p-3 sm:p-4 shadow-[3px_3px_0_#1e293b] flex flex-col items-center gap-3"
        role="img"
        aria-label={`Reservatório com ${
          isWholeDividend
            ? `${spec.dividendNumerator} litros`
            : `${spec.dividendNumerator}/${spec.dividendDenominator} de litro`
        } medido em frascos de ${spec.divisorNumerator}/${spec.divisorDenominator} de litro`}
      >
        {/* 1. Reservatório Principal */}
        {isWholeDividend ? (
          <div className="flex flex-wrap items-end justify-center gap-4 sm:gap-6 w-full py-1">
            {Array.from({ length: spec.dividendNumerator }).map((_, cylIdx) => (
              <div key={cylIdx} className="flex flex-col items-center gap-1.5">
                {/* Bocal metálico superior do cilindro */}
                <div className="w-20 sm:w-24 h-2.5 bg-[#475569] border-2 border-[#0f172a]" />
                {/* Corpo do cilindro (preenchido de baixo para cima) */}
                <div className="w-24 sm:w-28 h-40 sm:h-44 border-3 border-[#00f5d4]/80 bg-[#1f1b24] flex flex-col-reverse relative overflow-hidden shadow-[inset_0_0_10px_rgba(0,0,0,0.65)]">
                  {Array.from({ length: slicesPerWhole }).map((__, sliceIdx) => {
                    const doseNum = cylIdx * slicesPerWhole + sliceIdx + 1;
                    const isTopSlice = sliceIdx === slicesPerWhole - 1;
                    return (
                      <div
                        key={sliceIdx}
                        className={`flex-1 w-full flex items-center justify-center relative anim-magma-pulse ${
                          showSlices && !isTopSlice
                            ? 'border-t-2 border-dashed border-[#00f5d4]'
                            : ''
                        }`}
                        style={{
                          background: isTopSlice
                            ? 'linear-gradient(180deg, #ffbd00 0%, #ff4d00 28%, #e63900 100%)'
                            : 'linear-gradient(180deg, #ff4d00 0%, #c2410c 100%)',
                        }}
                      >
                        {showSlices ? (
                          <span className="font-pixel text-[8px] px-1.5 py-0.5 bg-[#0f172a]/90 border border-[#00f5d4] text-[#00f5d4] tabular-nums shadow-[1px_1px_0_#020617]">
                            #{doseNum}
                          </span>
                        ) : (
                          <span className="absolute left-1 bottom-0.5 w-2 h-0.5 bg-[#fef08a]/40" />
                        )}
                      </div>
                    );
                  })}
                </div>
                <span className="font-pixel text-[8px] text-[#cbd5e1] tabular-nums">
                  Cilindro {cylIdx + 1} (1 L)
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex items-center justify-center gap-3 w-full py-1">
            {/* Escala Graduada Lateral */}
            <div className="h-44 flex flex-col-reverse justify-between py-0.5 text-right">
              {Array.from({ length: spec.dividendDenominator + 1 }).map((_, tickIdx) => (
                <span
                  key={tickIdx}
                  className={`font-pixel text-[8px] tabular-nums ${
                    tickIdx === spec.dividendNumerator
                      ? 'text-[#ffbd00]'
                      : 'text-[#94a3b8]'
                  }`}
                >
                  {tickIdx === 0
                    ? '0'
                    : tickIdx === spec.dividendDenominator
                    ? '1 L'
                    : `${tickIdx}/${spec.dividendDenominator}`}
                </span>
              ))}
            </div>

            {/* Proveta / Caldeirão Graduado no Denominador Comum */}
            <div className="flex flex-col items-center gap-1.5">
              <div className="w-40 sm:w-48 h-2.5 bg-[#475569] border-2 border-[#0f172a]" />
              <div
                className="w-44 sm:w-52 h-44 border-3 border-[#00f5d4]/80 bg-[#1f1b24] flex flex-col-reverse relative overflow-hidden shadow-[inset_0_0_12px_rgba(0,0,0,0.7)]"
              >
                {Array.from({ length: commonDenom }).map((_, unitIdx) => {
                  const isFilled = unitIdx < filledUnits;
                  const isLiquidSurface = unitIdx === filledUnits - 1;
                  const isSliceStart = unitIdx % divisorUnits === 0;
                  const isSliceTop = (unitIdx + 1) % divisorUnits === 0;
                  const doseNum = Math.floor(unitIdx / divisorUnits) + 1;

                  return (
                    <div
                      key={unitIdx}
                      className={`flex-1 w-full relative flex items-center justify-center ${
                        isFilled ? 'anim-magma-pulse' : ''
                      } ${
                        showSlices && isFilled && isSliceTop && !isLiquidSurface
                          ? 'border-t-2 border-dashed border-[#00f5d4]'
                          : !isFilled
                          ? 'border-t border-[#334155]/60'
                          : 'border-t border-[#9a3412]/35'
                      }`}
                      style={
                        isFilled
                          ? {
                              background: isLiquidSurface
                                ? 'linear-gradient(180deg, #ffbd00 0%, #ff4d00 40%, #ea580c 100%)'
                                : 'linear-gradient(180deg, #ff4d00 0%, #c2410c 100%)',
                            }
                          : undefined
                      }
                    >
                      {showSlices && isFilled && isSliceStart && (
                        <span
                          className="font-pixel text-[8px] px-1.5 py-0.5 bg-[#0f172a]/90 border border-[#00f5d4] text-[#00f5d4] tabular-nums z-10 shadow-[1px_1px_0_#020617]"
                          style={
                            divisorUnits > 1
                              ? { transform: 'translateY(-35%)' }
                              : undefined
                          }
                        >
                          #{doseNum} ({spec.divisorNumerator}/{spec.divisorDenominator})
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* 2. Frasco Divisor Inferior */}
        <div className="w-full border-t-2 border-[#2f2936] pt-3 flex flex-wrap items-center justify-center gap-3">
          <span className="font-pixel text-sm px-2.5 py-1 bg-[#1e293b] border-2 border-[#00f5d4] text-[#00f5d4]">
            ÷
          </span>

          {/* Ícone de Frasco Medidor Graduado */}
          <div className="flex items-center gap-2.5 bg-[#1f1b24] border-2 border-[#475569] px-3 py-2">
            <div className="flex flex-col items-center">
              <div className="w-5 h-1.5 bg-[#64748b] border border-[#0f172a]" />
              <div className="w-9 h-12 border-2 border-[#00f5d4] bg-[#0f172a] flex flex-col-reverse overflow-hidden">
                {Array.from({ length: spec.divisorDenominator }).map((_, dIdx) => {
                  const filled = dIdx < spec.divisorNumerator;
                  return (
                    <div
                      key={dIdx}
                      className={`flex-1 w-full ${
                        dIdx > 0 ? 'border-t border-[#334155]/70' : ''
                      }`}
                      style={
                        filled
                          ? {
                              background:
                                dIdx === spec.divisorNumerator - 1 ? '#ffbd00' : '#ff4d00',
                            }
                          : undefined
                      }
                    />
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <span className="font-pixel text-[9px] text-[#f8fafc] tabular-nums">
                Frasco divisor: {spec.divisorNumerator}/{spec.divisorDenominator} L
              </span>
              <span
                className={`font-dialogue font-bold text-xs ${
                  showSlices || solved ? 'text-[#00f5d4]' : 'text-[#fde68a]'
                }`}
              >
                {showSlices || solved
                  ? `Cabem ${spec.expectedDoses} ${spec.doseLabel}${
                      spec.expectedDoses === 1 ? '' : 's'
                    } no reservatório!`
                  : `Quantas doses de ${spec.divisorNumerator}/${spec.divisorDenominator} L cabem acima?`}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

function formatPtDecimalFromPercent(pct: number): string {
  if (pct === 100) return '1,0';
  if (pct === 0) return '0,0';
  const padded = String(pct).padStart(2, '0');
  const trimmed = padded.endsWith('0') ? padded.slice(0, 1) : padded;
  return `0,${trimmed}`;
}

const LotusTripleReadout: React.FC<{
  numerator: number;
  denominator: number;
  hideDecimal: boolean;
  hidePercent: boolean;
  solved: boolean;
}> = ({ numerator, denominator, hideDecimal, hidePercent, solved }) => {
  const safeDenom = Math.max(1, denominator);
  const pct = Math.max(0, Math.min(100, Math.round((numerator / safeDenom) * 100)));
  const decimalStr = formatPtDecimalFromPercent(pct);
  const showDecimal = solved || !hideDecimal;
  const showPercent = solved || !hidePercent;

  return (
    <div
      className="w-full grid grid-cols-3 gap-1.5 sm:gap-2 bg-[#082f49] border-2 border-[#0c4a6e] p-1.5 shadow-[inset_0_2px_4px_rgba(0,0,0,0.35)]"
      aria-label="Equivalência dinâmica entre fração, decimal e percentagem"
    >
      <div className="bg-[#0e7490] border border-[#48cae4] px-2 py-1 flex flex-col items-center justify-center">
        <span className="font-pixel text-[7px] text-[#bae6fd] uppercase">Fração</span>
        <span className="font-pixel text-[11px] sm:text-xs text-[#ffffff] tabular-nums mt-0.5">
          {numerator}/{safeDenom}
        </span>
      </div>

      <div
        className={`border px-2 py-1 flex flex-col items-center justify-center transition-colors ${
          showDecimal
            ? 'bg-[#065f46] border-[#52b788]'
            : 'bg-[#1e293b] border-dashed border-[#fbbf24]'
        }`}
      >
        <span className="font-pixel text-[7px] text-[#bae6fd] uppercase">Decimal</span>
        <span
          className={`font-pixel text-[11px] sm:text-xs tabular-nums mt-0.5 ${
            showDecimal ? 'text-[#fde047]' : 'text-[#fbbf24]'
          }`}
        >
          {showDecimal ? decimalStr : '?'}
        </span>
      </div>

      <div
        className={`border px-2 py-1 flex flex-col items-center justify-center transition-colors ${
          showPercent
            ? 'bg-[#831843] border-[#ff8fab]'
            : 'bg-[#1e293b] border-dashed border-[#ff8fab]'
        }`}
      >
        <span className="font-pixel text-[7px] text-[#fbcfe8] uppercase">Percentagem</span>
        <span
          className={`font-pixel text-[11px] sm:text-xs tabular-nums mt-0.5 ${
            showPercent ? 'text-[#fef08a]' : 'text-[#ff8fab]'
          }`}
        >
          {showPercent ? `${pct}%` : '?%'}
        </span>
      </div>
    </div>
  );
};

const LotusHundredthsGrid: React.FC<{
  numerator: number;
  denominator: number;
  spec?: DecimalGridStepSpec;
  solved: boolean;
  compact?: boolean;
}> = ({ numerator, denominator, spec, solved, compact = false }) => {
  const safeDenom = Math.max(1, denominator);
  const filledHundredths = Math.max(
    0,
    Math.min(100, Math.round((numerator / safeDenom) * 100))
  );
  const tenthsCells =
    typeof spec?.splitTenths === 'number' ? spec.splitTenths * 10 : filledHundredths;

  return (
    <div className="w-full max-w-md flex flex-col items-center gap-2.5">
      <div className="w-full flex flex-wrap items-center justify-between gap-2 px-1">
        <span className="font-pixel text-[8.5px] sm:text-[9px] text-[#0c4a6e] uppercase tracking-wider">
          Grelha Aquática 10×10 · Décimos & Centésimos
        </span>
        <span className="font-pixel text-[9px] text-[#082f49] bg-[#e0f2fe] border-2 border-[#0284c7] px-2 py-0.5 tabular-nums">
          {filledHundredths}/100 ({numerator}/{safeDenom})
        </span>
      </div>

      <div className="w-full bg-gradient-to-b from-[#0284c7] via-[#0096c7] to-[#0077b6] border-3 border-[#0c4a6e] p-2.5 sm:p-3 shadow-[3px_3px_0_#082f49] flex flex-col items-center gap-2">
        {/* Legenda rápida de escala */}
        <div className="w-full flex flex-wrap items-center justify-between gap-1.5 text-[7.5px] font-pixel">
          <span className="bg-[#082f49]/85 text-[#95d5b2] border border-[#52b788] px-2 py-0.5 tabular-nums">
            1 Coluna = 1/10 (0,1)
          </span>
          <span className="bg-[#082f49]/85 text-[#bae6fd] border border-[#48cae4] px-2 py-0.5 tabular-nums">
            1 Célula = 1/100 (0,01)
          </span>
        </div>

        {/* Matriz 10x10 preenchida coluna a coluna */}
        <div
          className={`w-full ${
            compact ? 'max-w-[210px]' : 'max-w-[260px] sm:max-w-[280px]'
          } aspect-square bg-[#00b4d8] border-2 border-[#082f49] p-1 grid grid-cols-10 gap-[2px] shadow-[inset_0_2px_6px_rgba(8,47,73,0.45)]`}
          role="img"
          aria-label={`Grelha 10 por 10 com ${filledHundredths} de 100 quadrados preenchidos com nenúfares verdes`}
        >
          {Array.from({ length: 10 }).map((_, rowIdx) =>
            Array.from({ length: 10 }).map((__, colIdx) => {
              const colMajorIdx = colIdx * 10 + rowIdx;
              const isFilled = colMajorIdx < filledHundredths;
              const isExtraHundredth =
                typeof spec?.splitTenths === 'number' &&
                isFilled &&
                colMajorIdx >= tenthsCells;

              return (
                <div
                  key={`${rowIdx}-${colIdx}`}
                  className={`relative border flex items-center justify-center transition-colors ${
                    isExtraHundredth
                      ? 'bg-[#0e7490] border-[#fde047]'
                      : isFilled
                      ? 'bg-[#1b4332]/30 border-[#48cae4]'
                      : 'bg-[#48cae4]/35 border-[#0077b6]/60'
                  }`}
                >
                  {isFilled ? (
                    <span
                      className={`w-[78%] h-[78%] rounded-full border block relative ${
                        isExtraHundredth
                          ? 'bg-[#84cc16] border-[#3f6212]'
                          : 'bg-[#52b788] border-[#1b4332]'
                      }`}
                    >
                      <span
                        className={`absolute top-[15%] left-[15%] w-[36%] h-[36%] rounded-full ${
                          isExtraHundredth ? 'bg-[#fef08a]' : 'bg-[#b7e4c7]'
                        }`}
                      />
                    </span>
                  ) : (
                    rowIdx % 3 === 0 &&
                    colIdx % 2 === 0 && (
                      <span className="w-[45%] h-[18%] bg-[#e0f2fe]/45 block" />
                    )
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Marcadores das 10 colunas de décimos */}
        <div
          className={`w-full ${
            compact ? 'max-w-[210px]' : 'max-w-[260px] sm:max-w-[280px]'
          } grid grid-cols-10 gap-[2px] px-1`}
        >
          {Array.from({ length: 10 }).map((_, colIdx) => {
            const fullCol = (colIdx + 1) * 10 <= filledHundredths;
            const partialCol =
              !fullCol && colIdx * 10 < filledHundredths;
            return (
              <div
                key={colIdx}
                className={`text-center font-pixel text-[6.5px] py-0.5 border ${
                  fullCol
                    ? 'bg-[#52b788] border-[#1b4332] text-[#052e16] font-bold'
                    : partialCol
                    ? 'bg-[#fde047] border-[#a16207] text-[#451a03] font-bold'
                    : 'bg-[#082f49]/70 border-[#0c4a6e] text-[#7dd3fc]'
                }`}
              >
                {colIdx + 1}
              </div>
            );
          })}
        </div>

        <LotusTripleReadout
          numerator={numerator}
          denominator={safeDenom}
          hideDecimal={spec?.hideDecimalUntilSolved ?? false}
          hidePercent={spec?.hidePercentUntilSolved ?? false}
          solved={solved}
        />
      </div>
    </div>
  );
};

const LotusBlossomVisual: React.FC<{
  numerator: number;
  denominator: number;
  spec?: DecimalGridStepSpec;
  solved: boolean;
  compact?: boolean;
}> = ({ numerator, denominator, spec, solved, compact = false }) => {
  const safeDenom = Math.max(2, denominator);
  const activeCount = Math.max(0, Math.min(safeDenom, numerator));
  const cx = 100;
  const cy = 100;
  const padR = 78;

  return (
    <div className="w-full max-w-lg flex flex-col items-center gap-2.5">
      <div className="w-full flex flex-wrap items-center justify-between gap-2 px-1">
        <span className="font-pixel text-[8.5px] sm:text-[9px] text-[#831843] uppercase tracking-wider">
          Lótus das Águas Espelhadas · {activeCount} de {safeDenom} Setores Floridos
        </span>
        <span className="font-pixel text-[9px] text-[#082f49] bg-[#fdf2f8] border-2 border-[#db2777] px-2 py-0.5 tabular-nums">
          {activeCount}/{safeDenom}
        </span>
      </div>

      <div className="w-full bg-gradient-to-b from-[#0284c7] via-[#0096c7] to-[#0077b6] border-3 border-[#0c4a6e] p-3 shadow-[3px_3px_0_#082f49] flex flex-col items-center gap-3">
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 w-full">
          <svg
            viewBox="0 0 200 200"
            className={`${
              compact ? 'w-36 h-36' : 'w-44 h-44 sm:w-48 sm:h-48'
            } shrink-0 drop-shadow-[0_4px_0_rgba(8,47,73,0.55)]`}
            role="img"
            aria-label={`Flor de lótus dividida em ${safeDenom} partes com ${activeCount} pétalas abertas em rosa-pérola`}
          >
            {/* Ondulações concêntricas de água turquesa */}
            <circle cx={cx} cy={cy} r={94} fill="none" stroke="#90e0ef" strokeWidth="2" strokeDasharray="8 6" opacity="0.7" />
            <circle cx={cx} cy={cy} r={86} fill="#00b4d8" stroke="#48cae4" strokeWidth="2.5" />

            {/* Vitória-régia verde recortada sob a flor */}
            <circle cx={cx} cy={cy} r={padR} fill="#2d6a4f" stroke="#1b4332" strokeWidth="3.5" />
            <circle cx={cx} cy={cy} r={padR - 5} fill="#52b788" />
            <path d={`M ${cx} ${cy} L ${cx + padR - 4} ${cy - 10} L ${cx + padR - 4} ${cy + 10} Z`} fill="#00b4d8" />

            {/* Setores / Pétalas da Flor de Lótus */}
            {Array.from({ length: safeDenom }).map((_, idx) => {
              const startAngle = (idx * 360) / safeDenom;
              const endAngle = ((idx + 1) * 360) / safeDenom;
              const midAngle = (startAngle + endAngle) / 2;
              const isOpen = idx < activeCount;

              const outerTip = polarToCartesian(cx, cy, isOpen ? 68 : 48, midAngle);
              const leftBase = polarToCartesian(cx, cy, 42, startAngle + 8);
              const rightBase = polarToCartesian(cx, cy, 42, endAngle - 8);
              const innerTip = polarToCartesian(cx, cy, isOpen ? 50 : 32, midAngle);
              const innerLeft = polarToCartesian(cx, cy, 28, startAngle + 14);
              const innerRight = polarToCartesian(cx, cy, 28, endAngle - 14);

              return (
                <g key={idx}>
                  {/* Fundo do setor para marcar geometricamente a fração */}
                  <path
                    d={describeSlice(cx, cy, 68, startAngle, endAngle)}
                    fill={isOpen ? 'rgba(255, 143, 171, 0.28)' : 'rgba(15, 23, 42, 0.28)'}
                    stroke="#0c4a6e"
                    strokeWidth="2.5"
                  />
                  {/* Pétala exterior */}
                  <polygon
                    points={`${cx},${cy} ${leftBase.x.toFixed(1)},${leftBase.y.toFixed(1)} ${outerTip.x.toFixed(1)},${outerTip.y.toFixed(1)} ${rightBase.x.toFixed(1)},${rightBase.y.toFixed(1)}`}
                    fill={isOpen ? '#ff8fab' : '#475569'}
                    stroke={isOpen ? '#9d174d' : '#1e293b'}
                    strokeWidth="2.5"
                    strokeLinejoin="round"
                  />
                  {/* Camada interior da pétala */}
                  <polygon
                    points={`${cx},${cy} ${innerLeft.x.toFixed(1)},${innerLeft.y.toFixed(1)} ${innerTip.x.toFixed(1)},${innerTip.y.toFixed(1)} ${innerRight.x.toFixed(1)},${innerRight.y.toFixed(1)}`}
                    fill={isOpen ? '#ffc2d1' : '#64748b'}
                    stroke={isOpen ? '#db2777' : '#334155'}
                    strokeWidth="1.8"
                    strokeLinejoin="round"
                  />
                  {isOpen && (
                    <circle
                      cx={innerTip.x}
                      cy={innerTip.y}
                      r={2.8}
                      fill="#fff1f2"
                    />
                  )}
                </g>
              );
            })}

            {/* Miolo dourado sagrado da Lótus */}
            <circle cx={cx} cy={cy} r={16} fill="#f59e0b" stroke="#78350f" strokeWidth="3" />
            <circle cx={cx} cy={cy} r={10} fill="#fde047" />
            <circle cx={cx - 4} cy={cy - 3} r={2} fill="#78350f" />
            <circle cx={cx + 4} cy={cy - 3} r={2} fill="#78350f" />
            <circle cx={cx} cy={cy + 4} r={2} fill="#78350f" />
          </svg>

          <div className="flex flex-col items-center sm:items-start text-center sm:text-left gap-2 max-w-[230px]">
            <div className="bg-[#082f49]/90 border-2 border-[#48cae4] px-3 py-2 text-[#e0f2fe]">
              <div className="font-pixel text-[8px] text-[#ff8fab] uppercase">
                Pétalas Desabrochadas
              </div>
              <div className="font-pixel text-base sm:text-lg text-white tabular-nums mt-1">
                {activeCount}/{safeDenom} da Lótus
              </div>
              <p className="font-dialogue text-xs text-[#bae6fd] mt-1 leading-snug">
                {solved
                  ? `Equivalência confirmada: ${activeCount}/${safeDenom} = ${formatPtDecimalFromPercent(
                      Math.round((activeCount / safeDenom) * 100)
                    )} = ${Math.round((activeCount / safeDenom) * 100)}%`
                  : 'O círculo completo equivale a 100% (1,0). Observe quantas pétalas rosa-pérola abriram!'}
              </p>
            </div>
          </div>
        </div>

        <LotusTripleReadout
          numerator={activeCount}
          denominator={safeDenom}
          hideDecimal={spec?.hideDecimalUntilSolved ?? false}
          hidePercent={spec?.hidePercentUntilSolved ?? false}
          solved={solved}
        />
      </div>
    </div>
  );
};

const PixelRatioItem: React.FC<{
  kind: 'arrows' | 'resin';
  color: string;
  compact?: boolean;
}> = ({ kind, color, compact = false }) => {
  if (kind === 'resin') {
    return (
      <svg
        viewBox="0 0 20 20"
        className={compact ? 'w-5 h-5' : 'w-6 h-6'}
        shapeRendering="crispEdges"
        aria-hidden="true"
      >
        <rect x="7" y="2" width="6" height="3" fill="#0f172a" />
        <rect x="8" y="3" width="4" height="2" fill="#d4a373" />
        <rect x="4" y="6" width="12" height="12" fill="#0f172a" />
        <rect x="5" y="7" width="10" height="10" fill={color} />
        <rect x="6" y="8" width="3" height="5" fill="#ffffff" opacity="0.5" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 36 14"
      className={compact ? 'w-8 h-3.5' : 'w-10 h-4'}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {/* Penas da cauda */}
      <rect x="1" y="2" width="7" height="10" fill="#0f172a" />
      <rect x="2" y="3" width="5" height="3" fill={color} />
      <rect x="2" y="8" width="5" height="3" fill={color} />
      {/* Haste de cedro */}
      <rect x="6" y="5" width="22" height="4" fill="#0f172a" />
      <rect x="7" y="6" width="20" height="2" fill="#b07d4f" />
      {/* Ponta de aço */}
      <rect x="27" y="3" width="5" height="8" fill="#0f172a" />
      <rect x="28" y="4" width="4" height="6" fill="#cbd5e1" />
      <rect x="32" y="5" width="3" height="4" fill="#f8fafc" />
    </svg>
  );
};

const RatioBarsVisual: React.FC<{
  spec: RatioBarsStepSpec;
  solved: boolean;
  compact?: boolean;
}> = ({ spec, solved, compact = false }) => {
  const isSimplify = spec.mode === 'simplify';
  const mult = Math.max(1, spec.scaleMultiplier);

  if (isSimplify) {
    const unitL = spec.simplifiedLeft ?? Math.round(spec.baseLeft / mult);
    const unitR = spec.simplifiedRight ?? Math.round(spec.baseRight / mult);
    return (
      <div className="w-full max-w-xl flex flex-col items-center gap-2.5">
        <div className="w-full flex flex-wrap items-center justify-between gap-2 px-1">
          <span className="font-pixel text-[8.5px] sm:text-[9px] text-[#1e3a8a] uppercase tracking-wider">
            Barras de Razão · Simplificar em {mult} Grupos Iguais
          </span>
          <span className="font-pixel text-[9px] text-[#0f172a] bg-[#fdfbf7] border-2 border-[#1e3a8a] px-2 py-0.5 tabular-nums">
            {spec.baseLeft} : {spec.baseRight}
          </span>
        </div>

        <div className="w-full bg-[#1e293b] border-3 border-[#0f172a] p-3 shadow-[3px_3px_0_#0f172a] flex flex-col gap-3">
          {/* Barra superior: Aljava completa dividida em 3 conjuntos */}
          <div>
            <div className="font-pixel text-[7.5px] text-[#bae6fd] uppercase mb-1.5">
              Aljava Grande ({spec.baseLeft} {spec.leftLabel} : {spec.baseRight} {spec.rightLabel})
            </div>
            <div
              className="grid gap-2"
              style={{ gridTemplateColumns: `repeat(${mult}, minmax(0, 1fr))` }}
            >
              {Array.from({ length: mult }).map((_, grpIdx) => (
                <div
                  key={grpIdx}
                  className={`border-2 p-2 flex flex-col gap-1.5 ${
                    grpIdx === 0 || solved
                      ? 'bg-[#0f172a] border-[#facc15]'
                      : 'bg-[#0f172a]/75 border-[#475569]'
                  }`}
                >
                  <div className="font-pixel text-[7px] text-[#fde047] text-center">
                    Conjunto {grpIdx + 1}
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-1">
                    {Array.from({ length: unitL }).map((__, i) => (
                      <PixelRatioItem
                        key={`l-${i}`}
                        kind={spec.unitKind}
                        color={spec.leftColor}
                        compact
                      />
                    ))}
                  </div>
                  <div className="border-t border-dashed border-[#475569]" />
                  <div className="flex flex-wrap items-center justify-center gap-1">
                    {Array.from({ length: unitR }).map((__, i) => (
                      <PixelRatioItem
                        key={`r-${i}`}
                        kind={spec.unitKind}
                        color={spec.rightColor}
                        compact
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Colchete de simplificação */}
          <div className="flex items-center justify-center gap-2">
            <span className="h-[2px] flex-1 bg-[#475569]" />
            <span className="font-pixel text-[8px] px-2.5 py-1 bg-[#0f172a] border-2 border-[#facc15] text-[#fde047] tabular-nums">
              ÷ {mult} POR CONJUNTO
            </span>
            <span className="h-[2px] flex-1 bg-[#475569]" />
          </div>

          {/* Barra inferior: Razão Unitária */}
          <div
            className={`border-2 px-3 py-2 flex flex-wrap items-center justify-between gap-2 ${
              solved
                ? 'bg-[#065f46] border-[#facc15] text-white'
                : 'bg-[#0f172a] border-[#64748b] text-[#e2e8f0]'
            }`}
          >
            <span className="font-pixel text-[8px] uppercase text-[#fde047]">
              Razão Mais Simples (1 Conjunto):
            </span>
            <span className="font-pixel text-xs sm:text-sm tabular-nums">
              {solved ? `${unitL} : ${unitR}` : '? : ?'}
            </span>
          </div>
        </div>
      </div>
    );
  }

  const totalLeft = spec.baseLeft * mult;
  const totalRight = spec.baseRight * mult;

  return (
    <div className="w-full max-w-xl flex flex-col items-center gap-2.5">
      <div className="w-full flex flex-wrap items-center justify-between gap-2 px-1">
        <span className="font-pixel text-[8.5px] sm:text-[9px] text-[#1e3a8a] uppercase tracking-wider">
          Barras de Razão · Proporção Equivalente
        </span>
        <span className="font-pixel text-[9px] text-[#0f172a] bg-[#fdfbf7] border-2 border-[#1e3a8a] px-2 py-0.5 tabular-nums">
          Base {spec.baseLeft} : {spec.baseRight}
        </span>
      </div>

      <div className="w-full bg-[#1e293b] border-3 border-[#0f172a] p-3 shadow-[3px_3px_0_#0f172a] flex flex-col gap-2.5">
        {/* Linha 1: Conjunto Unitário Base (1×) */}
        <div className="bg-[#0f172a] border-2 border-[#334155] p-2.5 flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <span className="font-pixel text-[7.5px] text-[#93c5fd] uppercase">
              Conjunto Base (1×)
            </span>
            <span className="font-pixel text-[8.5px] text-[#fde047] tabular-nums">
              {spec.baseLeft} {spec.leftLabel} : {spec.baseRight} {spec.rightLabel}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-2">
            <div className="bg-[#1e293b] border border-[#475569] px-2 py-1.5 flex items-center justify-center gap-1.5 flex-wrap">
              {Array.from({ length: spec.baseLeft }).map((_, idx) => (
                <PixelRatioItem
                  key={`b-l-${idx}`}
                  kind={spec.unitKind}
                  color={spec.leftColor}
                  compact={compact}
                />
              ))}
            </div>
            <span className="font-pixel text-xs text-[#fde047] text-center">:</span>
            <div className="bg-[#1e293b] border border-[#475569] px-2 py-1.5 flex items-center justify-center gap-1.5 flex-wrap">
              {Array.from({ length: spec.baseRight }).map((_, idx) => (
                <PixelRatioItem
                  key={`b-r-${idx}`}
                  kind={spec.unitKind}
                  color={spec.rightColor}
                  compact={compact}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Colchete de Escala (×2 ou ×3) */}
        <div className="flex items-center justify-center gap-2">
          <span className="h-[2px] flex-1 bg-[#475569]" />
          <span className="font-pixel text-[8.5px] px-2.5 py-1 bg-[#0f172a] border-2 border-[#facc15] text-[#fde047] tabular-nums">
            ESCALA ×{mult} (REPETE {mult} CONJUNTOS)
          </span>
          <span className="h-[2px] flex-1 bg-[#475569]" />
        </div>

        {/* Linha 2: Conjuntos Escalados lado a lado */}
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-stretch gap-2">
          {/* Lado Esquerdo: multiplicado e visível */}
          <div className="bg-[#0f172a] border-2 border-[#60a5fa] p-2 flex flex-col justify-between gap-1.5">
            <div className="flex items-center justify-between font-pixel text-[7.5px]">
              <span className="text-[#bae6fd] uppercase">{spec.leftLabel}</span>
              <span className="text-[#fde047] tabular-nums">{totalLeft}</span>
            </div>
            <div className="flex flex-col gap-1">
              {Array.from({ length: mult }).map((_, gIdx) => (
                <div
                  key={`sl-${gIdx}`}
                  className="bg-[#1e293b] border border-[#334155] px-1.5 py-1 flex items-center justify-center gap-1 flex-wrap"
                >
                  {Array.from({ length: spec.baseLeft }).map((__, i) => (
                    <PixelRatioItem
                      key={i}
                      kind={spec.unitKind}
                      color={spec.leftColor}
                      compact
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-center font-pixel text-sm text-[#fde047]">
            :
          </div>

          {/* Lado Direito: grupos repetidos com incógnita até acertar */}
          <div
            className={`border-2 p-2 flex flex-col justify-between gap-1.5 transition-colors ${
              solved
                ? 'bg-[#065f46] border-[#facc15]'
                : 'bg-[#0f172a] border-dashed border-[#facc15]'
            }`}
          >
            <div className="flex items-center justify-between font-pixel text-[7.5px]">
              <span className="text-[#bae6fd] uppercase">{spec.rightLabel}</span>
              <span className="text-[#fde047] tabular-nums">
                {solved ? `${totalRight}` : `? (${mult}×${spec.baseRight})`}
              </span>
            </div>
            <div className="flex flex-col gap-1">
              {Array.from({ length: mult }).map((_, gIdx) => (
                <div
                  key={`sr-${gIdx}`}
                  className={`border px-1.5 py-1 flex items-center justify-center gap-1 flex-wrap ${
                    solved
                      ? 'bg-[#047857] border-[#a7f3d0]'
                      : 'bg-[#1e293b]/85 border-dashed border-[#64748b]'
                  }`}
                >
                  {solved ? (
                    Array.from({ length: spec.baseRight }).map((__, i) => (
                      <PixelRatioItem
                        key={i}
                        kind={spec.unitKind}
                        color={spec.rightColor}
                        compact
                      />
                    ))
                  ) : (
                    <span className="font-pixel text-[7.5px] text-[#fde047] py-0.5">
                      +{spec.baseRight} {spec.rightLabel.toLowerCase()}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const ShipBlueprintVisual: React.FC<{
  spec: ShipBlueprintStepSpec;
  solved: boolean;
}> = ({ spec, solved }) => {
  const isScaleUp = spec.mode === 'scale_up';
  const totalDivisions = isScaleUp ? spec.modelUnits : spec.scaleDenominator;
  const activeDivisions = isScaleUp ? spec.modelUnits : spec.scaleNumerator;

  return (
    <div className="w-full max-w-xl flex flex-col items-center gap-2.5">
      <div className="w-full flex flex-wrap items-center justify-between gap-2 px-1">
        <span className="font-pixel text-[8.5px] sm:text-[9px] text-[#03045e] uppercase tracking-wider">
          Planta Náutica · Escala {spec.scaleLabel}
        </span>
        <span className="font-pixel text-[9px] text-[#ffffff] bg-[#023e8a] border-2 border-[#03045e] px-2 py-0.5 tabular-nums">
          ESCALA {spec.scaleLabel}
        </span>
      </div>

      {/* Prancha cianótipo azul (#023e8a) com grelha branca técnica */}
      <div
        className="w-full border-3 border-[#03045e] p-3 shadow-[3px_3px_0_#03045e] flex flex-col gap-3 text-white relative"
        style={{
          backgroundColor: '#023e8a',
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.12) 1px, transparent 1px)',
          backgroundSize: '20px 20px',
        }}
      >
        {/* Comparação ilustrativa Miniatura vs Barco Real */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-center">
          {/* Bloco Real / Referência */}
          <div className="bg-[#03045e]/60 border border-[#90e0ef]/60 p-2.5 flex flex-col items-center gap-1.5">
            <span className="font-pixel text-[7.5px] text-[#90e0ef] uppercase">
              {isScaleUp ? 'Barco Real (3× maior)' : 'Medida Real (Inteiro 1/1)'}
            </span>
            <svg viewBox="0 0 120 52" className="w-28 h-12" shapeRendering="crispEdges" aria-hidden="true">
              {spec.partKind === 'hull' && (
                <g>
                  <rect x="10" y="26" width="100" height="12" fill="none" stroke="#fde047" strokeWidth="2" strokeDasharray="4 2" />
                  <rect x="6" y="22" width="14" height="8" fill="none" stroke="#fde047" strokeWidth="2" />
                  <rect x="58" y="8" width="3" height="20" fill="#90e0ef" />
                  <rect x="44" y="10" width="28" height="14" fill="none" stroke="#ffffff" strokeWidth="1.5" strokeDasharray="3 2" />
                </g>
              )}
              {spec.partKind === 'sail' && (
                <g>
                  <rect x="57" y="4" width="4" height="44" fill="#fde047" />
                  <rect x="34" y="8" width="50" height="32" fill="#0077b6" stroke="#ffffff" strokeWidth="2" />
                  <rect x="53" y="18" width="12" height="10" fill="#e63946" />
                </g>
              )}
              {spec.partKind === 'oar' && (
                <g>
                  <rect x="8" y="22" width="76" height="6" fill="#fde047" stroke="#ffffff" strokeWidth="1.5" />
                  <rect x="84" y="18" width="28" height="14" fill="#f59e0b" stroke="#ffffff" strokeWidth="1.5" />
                </g>
              )}
            </svg>
            <span className="font-pixel text-[8px] text-[#fde047] tabular-nums">
              {solved && isScaleUp ? spec.solvedCaption : spec.realCaption}
            </span>
          </div>

          {/* Bloco Miniatura / Peça Escalada */}
          <div className="bg-[#03045e]/60 border border-[#90e0ef]/60 p-2.5 flex flex-col items-center gap-1.5">
            <span className="font-pixel text-[7.5px] text-[#90e0ef] uppercase">
              {isScaleUp ? `Miniatura na Planta (${spec.scaleLabel})` : `Peça na Escala (${spec.scaleLabel})`}
            </span>
            <svg viewBox="0 0 120 52" className="w-28 h-12" shapeRendering="crispEdges" aria-hidden="true">
              {spec.partKind === 'hull' && (
                <g>
                  <rect x="36" y="28" width="48" height="9" fill="#0077b6" stroke="#ffffff" strokeWidth="2" />
                  <rect x="32" y="24" width="8" height="6" fill="#90e0ef" stroke="#ffffff" strokeWidth="1.5" />
                  <rect x="58" y="15" width="3" height="14" fill="#ffffff" />
                  <rect x="49" y="16" width="20" height="9" fill="#90e0ef" stroke="#ffffff" strokeWidth="1.5" />
                </g>
              )}
              {spec.partKind === 'sail' && (
                <g>
                  <rect x="57" y="18" width="4" height="28" fill="#90e0ef" />
                  <rect x="44" y="20" width="30" height="18" fill="none" stroke="#fde047" strokeWidth="2" strokeDasharray="3 2" />
                </g>
              )}
              {spec.partKind === 'oar' && (
                <g>
                  <rect x="20" y="23" width="54" height="5" fill="#0077b6" stroke="#fde047" strokeWidth="1.5" strokeDasharray="3 2" />
                  <rect x="74" y="20" width="22" height="11" fill="#0077b6" stroke="#fde047" strokeWidth="1.5" strokeDasharray="3 2" />
                </g>
              )}
            </svg>
            <span className="font-pixel text-[8px] text-white tabular-nums">
              {solved && !isScaleUp ? spec.solvedCaption : spec.modelCaption}
            </span>
          </div>
        </div>

        {/* Régua Dinâmica de Escala Fracionária */}
        <div className="bg-[#03045e]/80 border-2 border-[#90e0ef] p-2.5 flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2 font-pixel text-[7.5px]">
            <span className="text-[#caf0f8] uppercase">
              {isScaleUp
                ? `Régua da Planta: 1 unidade = ${spec.unitValue} ${spec.unitSuffix}`
                : `Régua Fracionária (${spec.scaleLabel} de ${spec.realValue} ${spec.unitSuffix})`}
            </span>
            <span className="text-[#fde047] tabular-nums">
              {solved
                ? isScaleUp
                  ? `${spec.modelUnits} × ${spec.unitValue} = ${spec.realValue} ${spec.unitSuffix}`
                  : `${spec.scaleLabel} × ${spec.realValue} = ${spec.scaledValue} ${spec.unitSuffix}`
                : 'Meça os blocos abaixo'}
            </span>
          </div>

          <div
            className="grid gap-1.5"
            style={{ gridTemplateColumns: `repeat(${totalDivisions}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: totalDivisions }).map((_, idx) => {
              const isHighlighted = idx < activeDivisions;
              return (
                <div
                  key={idx}
                  className={`py-2 px-1 border-2 text-center font-pixel text-[7.5px] sm:text-[8px] tabular-nums transition-colors ${
                    isHighlighted
                      ? solved
                        ? 'bg-[#047857] border-[#facc15] text-[#fef08a]'
                        : 'bg-[#0077b6] border-[#ffffff] text-white'
                      : 'bg-[#03045e]/70 border-dashed border-[#90e0ef]/60 text-[#90e0ef]'
                  }`}
                >
                  {isScaleUp ? (
                    <div>
                      <div>Unid. {idx + 1}</div>
                      <div className="text-[#fde047] mt-0.5">
                        {spec.unitValue} {spec.unitSuffix === 'metros' ? 'm' : spec.unitSuffix}
                      </div>
                    </div>
                  ) : (
                    <div>
                      <div>1/{spec.scaleDenominator}</div>
                      <div className="text-[#fde047] mt-0.5">
                        {solved
                          ? `${spec.unitValue} ${spec.unitSuffix === 'metros' ? 'm' : 'p.'}`
                          : '?'}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

const PEARL_PALETTE: Record<
  PearlColorKind,
  { main: string; shade: string; shine: string; border: string; badgeBg: string; badgeText: string }
> = {
  pink: {
    main: '#ff8fab',
    shade: '#fb6f92',
    shine: '#ffe5ec',
    border: '#831843',
    badgeBg: '#ff8fab',
    badgeText: '#4c0519',
  },
  gold: {
    main: '#ffb703',
    shade: '#d97706',
    shine: '#fef08a',
    border: '#451a03',
    badgeBg: '#ffb703',
    badgeText: '#451a03',
  },
  white: {
    main: '#f8f9fa',
    shade: '#cbd5e1',
    shine: '#ffffff',
    border: '#334155',
    badgeBg: '#f8f9fa',
    badgeText: '#0f172a',
  },
  ocean: {
    main: '#0077b6',
    shade: '#023e8a',
    shine: '#90e0ef',
    border: '#03045e',
    badgeBg: '#0077b6',
    badgeText: '#ffffff',
  },
  black: {
    main: '#334155',
    shade: '#0f172a',
    shine: '#94a3b8',
    border: '#020617',
    badgeBg: '#334155',
    badgeText: '#f8fafc',
  },
};

const PixelPearlIcon: React.FC<{
  color: PearlColorKind;
  highlighted?: boolean;
  sizePx?: number;
}> = ({ color, highlighted = false, sizePx = 30 }) => {
  const pal = PEARL_PALETTE[color];
  return (
    <div
      className={`relative inline-flex items-center justify-center transition-transform ${
        highlighted ? 'scale-105' : ''
      }`}
      style={{ width: sizePx, height: sizePx }}
    >
      {highlighted && (
        <span
          className="absolute -inset-1 border-2 border-[#00f5d4] bg-[#00f5d4]/20 shadow-[0_0_8px_rgba(0,245,212,0.85)] pointer-events-none"
          aria-hidden="true"
        />
      )}
      <svg
        viewBox="0 0 12 12"
        width={sizePx}
        height={sizePx}
        shapeRendering="crispEdges"
        className="relative z-10"
        aria-hidden="true"
      >
        {/* Contorno exterior pixelado da pérola */}
        <rect x="3" y="1" width="6" height="10" fill={pal.border} />
        <rect x="1" y="3" width="10" height="6" fill={pal.border} />
        <rect x="2" y="2" width="8" height="8" fill={pal.border} />
        {/* Corpo principal da pérola */}
        <rect x="3" y="2" width="6" height="8" fill={pal.main} />
        <rect x="2" y="3" width="8" height="6" fill={pal.main} />
        {/* Sombra inferior direita */}
        <rect x="4" y="8" width="4" height="2" fill={pal.shade} />
        <rect x="8" y="4" width="2" height="4" fill={pal.shade} />
        {/* Brilho especular */}
        <rect x="3" y="3" width="2" height="2" fill={pal.shine} />
        <rect x="5" y="3" width="1" height="1" fill={pal.shine} />
      </svg>
    </div>
  );
};

const ProbabilityBasketVisual: React.FC<{
  spec: ProbabilityBasketStepSpec;
  showHint: boolean;
  solved: boolean;
  compact?: boolean;
}> = ({ spec, showHint, solved, compact = false }) => {
  const highlightActive = showHint || solved;

  const flatPearls = spec.groups.flatMap((grp, gIdx) =>
    Array.from({ length: grp.count }).map((_, i) => ({
      id: `${gIdx}-${grp.color}-${i}`,
      color: grp.color,
      label: grp.label,
      favorable: grp.favorable,
    }))
  );

  const containerBadge =
    spec.containerKind === 'giant_shell'
      ? 'CONCHA GIGANTE'
      : spec.containerKind === 'ceremonial_chest'
      ? 'COFRE CEREMONIAL'
      : 'TINA TARAI';

  return (
    <div className="w-full max-w-xl flex flex-col items-center gap-2.5">
      {/* Cabeçalho didático */}
      <div className="w-full flex flex-wrap items-center justify-between gap-2 px-1">
        <span className="font-pixel text-[8.5px] sm:text-[9px] text-[#03045e] uppercase tracking-wider">
          Probabilidade Fracionária · {containerBadge}
        </span>
        <span className="font-pixel text-[8.5px] sm:text-[9px] text-[#451a03] bg-[#fdfbf7] border-2 border-[#bc6c25] px-2 py-0.5 tabular-nums">
          {spec.containerTitle}
        </span>
      </div>

      {/* Cenário Marinho 16-bits com Ondas + Tina Flutuante Tarai */}
      <div className="w-full relative overflow-hidden border-3 border-[#03045e] bg-[#0077b6] p-3 shadow-[3px_3px_0_#03045e] flex flex-col items-center gap-2.5">
        {/* Ondas pixeladas ao fundo */}
        <div
          className="w-full h-3 flex items-center justify-between gap-1 opacity-85"
          aria-hidden="true"
        >
          {Array.from({ length: 12 }).map((_, i) => (
            <span
              key={i}
              className={`h-1.5 flex-1 ${
                i % 2 === 0 ? 'bg-[#48cae4]' : 'bg-[#90e0ef] translate-y-1'
              }`}
            />
          ))}
        </div>

        {/* Tina Flutuante de Madeira (Tarai #bc6c25) */}
        <div
          className="w-full max-w-lg bg-[#bc6c25] border-4 border-[#5c3a21] p-2.5 shadow-[0_4px_0_#023e8a,inset_0_2px_0_#dda15e]"
          role="img"
          aria-label={`${spec.containerTitle}: ${spec.groups
            .map((g) => `${g.count} ${g.label}`)
            .join(', ')}`}
        >
          {/* Aro interno de madeira com ripas */}
          <div className="bg-[#451a03]/85 border-2 border-[#dda15e] px-3 py-3 flex flex-col items-center gap-2.5">
            {/* Pérolas organizadas por cor dentro da tina */}
            <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
              {flatPearls.map((pearl) => (
                <div
                  key={pearl.id}
                  title={`${pearl.label}${
                    highlightActive && pearl.favorable ? ' (Caso Favorável)' : ''
                  }`}
                  className="flex flex-col items-center"
                >
                  <PixelPearlIcon
                    color={pearl.color}
                    highlighted={highlightActive && pearl.favorable}
                    sizePx={compact ? 24 : 30}
                  />
                </div>
              ))}
            </div>

            {/* Legenda de cores & contagens dentro da tina */}
            <div className="w-full pt-2 border-t border-[#bc6c25]/70 flex flex-wrap items-center justify-center gap-2">
              {spec.groups.map((grp, idx) => {
                const pal = PEARL_PALETTE[grp.color];
                const isFavActive = highlightActive && grp.favorable;
                return (
                  <div
                    key={idx}
                    className={`inline-flex items-center gap-1.5 px-2 py-1 border-2 font-pixel text-[7.5px] sm:text-[8px] tabular-nums transition-colors ${
                      isFavActive
                        ? 'bg-[#042f2e] border-[#00f5d4] text-[#99f6e4]'
                        : 'bg-[#1e293b] border-[#475569] text-[#f8fafc]'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 border border-[#0f172a] shrink-0"
                      style={{ backgroundColor: pal.main }}
                      aria-hidden="true"
                    />
                    <span>
                      {grp.count} {grp.label}
                    </span>
                    {isFavActive && (
                      <span className="text-[#00f5d4] font-bold">★</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Ondas pixeladas abaixo da tina */}
        <div
          className="w-full h-3 flex items-center justify-between gap-1 opacity-85"
          aria-hidden="true"
        >
          {Array.from({ length: 12 }).map((_, i) => (
            <span
              key={i}
              className={`h-1.5 flex-1 ${
                i % 2 === 1 ? 'bg-[#caf0f8]' : 'bg-[#48cae4] -translate-y-0.5'
              }`}
            />
          ))}
        </div>

        {/* Destaque didático quando a Dica está ativa ou etapa resolvida */}
        {highlightActive ? (
          <div className="w-full bg-[#042f2e] border-2 border-[#00f5d4] px-3 py-2 flex flex-wrap items-center justify-between gap-2 shadow-[2px_2px_0_#022c22]">
            <div className="flex flex-col gap-0.5">
              <span className="font-pixel text-[8px] sm:text-[8.5px] text-[#00f5d4] uppercase">
                Casos Favoráveis / Total de Pérolas
              </span>
              <span className="font-dialogue text-xs sm:text-sm text-[#ccfbf1]">
                {spec.favorableTitle}: {spec.favorableCount} de {spec.totalCount} pérolas
              </span>
            </div>
            <div className="font-pixel text-xs sm:text-sm text-[#fde047] bg-[#0f172a] border-2 border-[#00f5d4] px-2.5 py-1 tabular-nums">
              {spec.favorableCount}/{spec.totalCount}
              {solved && spec.simplifiedNumerator && spec.simplifiedDenominator
                ? ` = ${spec.simplifiedNumerator}/${spec.simplifiedDenominator}`
                : ''}
            </div>
          </div>
        ) : (
          <div className="w-full bg-[#023e8a]/85 border border-[#48cae4] px-3 py-1.5 flex flex-wrap items-center justify-between gap-2">
            <span className="font-pixel text-[7.5px] sm:text-[8px] text-[#caf0f8] uppercase">
              Casos Favoráveis / Total de Pérolas
            </span>
            <span className="font-pixel text-[8px] text-[#fde047] tabular-nums">
              Total na tina: {spec.totalCount} pérolas
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

/**
 * Coco aberto em Pixel-Art 16-bits com canudo de bambu e líquido energético luminoso
 * (#00f5d4 água de coco ou #ff9f1c sumo de manga) preenchido proporcionalmente à fração.
 */
const PixelCoconutElixir: React.FC<{
  term: ExpressionCoconutTerm;
  compact?: boolean;
}> = ({ term, compact = false }) => {
  const ratio = Math.max(0, Math.min(1, term.numerator / Math.max(1, term.denominator)));
  const isWholeInteger = term.denominator === 1 && term.label === '2';
  const liquidMain = term.liquidColor === 'cyan' ? '#00f5d4' : '#ff9f1c';
  const liquidShade = term.liquidColor === 'cyan' ? '#0ea5e9' : '#f97316';
  const liquidLight = term.liquidColor === 'cyan' ? '#a5f3fc' : '#fde047';

  // Área útil da cavidade líquida (x: 11..25, y: 15..27 -> altura 12px)
  const fillPx = Math.round(ratio * 12);
  const fillY = 27 - fillPx;

  return (
    <div className="flex flex-col items-center gap-1">
      {isWholeInteger ? (
        <div className="flex items-center justify-center bg-[#042f2e] border-2 border-[#f59e0b] px-2.5 py-1.5 shadow-[2px_2px_0_#022c22]">
          <span className="font-pixel text-sm sm:text-base text-[#fde047] tabular-nums">
            {term.label}×
          </span>
        </div>
      ) : (
        <svg
          viewBox="0 0 36 34"
          className={compact ? 'w-12 h-11' : 'w-14 h-13 sm:w-16 sm:h-15'}
          shapeRendering="crispEdges"
          role="img"
          aria-label={`Coco com ${term.label} de elixir`}
        >
          {/* Canudo de bambu diagonal à direita */}
          <rect x="23" y="2" width="3" height="12" fill="#3f6212" />
          <rect x="24" y="3" width="2" height="10" fill="#a3e635" />
          <rect x="25" y="2" width="3" height="2" fill="#bef264" />
          {/* Nó do bambu no canudo */}
          <rect x="23" y="7" width="3" height="1" fill="#4d7c0f" />

          {/* Casca externa do coco (#3f2305 / #5c3a21 / #7f5539) */}
          <rect x="6" y="12" width="24" height="18" fill="#2d1906" />
          <rect x="4" y="15" width="28" height="12" fill="#2d1906" />
          <rect x="6" y="13" width="24" height="15" fill="#5c3a21" />
          <rect x="8" y="14" width="20" height="14" fill="#7f5539" />

          {/* Polpa branca da borda aberta do coco */}
          <rect x="8" y="12" width="20" height="3" fill="#f8fafc" />
          <rect x="9" y="13" width="18" height="14" fill="#e2e8f0" />

          {/* Cavidade interna escura */}
          <rect x="11" y="15" width="14" height="12" fill="#1e293b" />

          {/* Líquido energético proporcional */}
          {fillPx > 0 && (
            <>
              <rect x="11" y={fillY} width="14" height={fillPx} fill={liquidShade} />
              <rect x="12" y={fillY} width="12" height={Math.max(1, fillPx - 1)} fill={liquidMain} />
              <rect x="12" y={fillY} width="10" height="2" fill={liquidLight} />
              {/* Brilho pixelado */}
              <rect x="13" y={fillY + 1} width="2" height="1" fill="#ffffff" />
            </>
          )}

          {/* Marcas de graduação na parede do coco */}
          {term.denominator > 1 &&
            term.denominator <= 6 &&
            Array.from({ length: term.denominator - 1 }).map((_, idx) => {
              const markY = Math.round(15 + ((idx + 1) * 12) / term.denominator);
              return (
                <rect
                  key={idx}
                  x="11"
                  y={markY}
                  width="3"
                  height="1"
                  fill="rgba(255,255,255,0.65)"
                />
              );
            })}

          {/* Florzinha de hibisco colada na casca */}
          <rect x="7" y="21" width="3" height="3" fill="#ff4d6d" />
          <rect x="8" y="22" width="1" height="1" fill="#fde047" />
        </svg>
      )}
      <span className="font-pixel text-[9px] sm:text-[10px] text-[#fef3c7] bg-[#1e293b] border border-[#475569] px-1.5 py-0.5 tabular-nums">
        {term.label}
      </span>
      {term.caption && (
        <span className="font-dialogue font-semibold text-[11px] text-[#d1fae5] leading-none">
          {term.caption}
        </span>
      )}
    </div>
  );
};

/**
 * Modo Visual: Expressão Numérica Passo a Passo (Missão 19 · Corredor Kaito)
 * Destaca em moldura luminosa âmbar a operação prioritária (1º Passo) antes do 2º Passo.
 */
const TropicalElixirExpressionVisual: React.FC<{
  spec: ExpressionStepsSpec;
  showHint: boolean;
  solved: boolean;
  compact?: boolean;
}> = ({ spec, showHint, solved, compact = false }) => {
  const highlightActive = showHint || solved;
  const { priorityGroup } = spec;

  const renderPriorityBlock = () => (
    <div
      className={`relative px-2.5 py-2 border-2 transition-all flex items-center gap-1.5 sm:gap-2 ${
        highlightActive
          ? 'bg-[#451a03]/85 border-[#f59e0b] shadow-[0_0_0_2px_#fde047,0_0_16px_rgba(245,158,11,0.55)]'
          : 'bg-[#064e3b]/70 border-[#34d399]/60'
      }`}
    >
      {highlightActive && (
        <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-[#f59e0b] border border-[#451a03] text-[#1c1917] font-pixel text-[7.5px] px-1.5 py-0.5 whitespace-nowrap shadow-[1px_1px_0_#451a03]">
          1º PASSO
        </span>
      )}
      {spec.priorityPosition === 'left' && (
        <span className="font-pixel text-sm sm:text-base text-[#fde047]">(</span>
      )}
      <PixelCoconutElixir term={priorityGroup.firstTerm} compact={compact} />
      <span className="font-pixel text-sm sm:text-base text-[#fde047] px-0.5">
        {priorityGroup.innerOperator}
      </span>
      <PixelCoconutElixir term={priorityGroup.secondTerm} compact={compact} />
      {spec.priorityPosition === 'left' && (
        <span className="font-pixel text-sm sm:text-base text-[#fde047]">)</span>
      )}
    </div>
  );

  const singleOuterTerm =
    spec.priorityPosition === 'left' ? spec.rightTerm : spec.leftTerm;

  return (
    <div className="w-full max-w-xl flex flex-col items-center gap-2.5">
      <div className="w-full flex flex-wrap items-center justify-between gap-2 px-1">
        <span className="font-pixel text-[8.5px] sm:text-[9px] text-[#064e3b] uppercase tracking-wider">
          Receita de Elixir · Ordem das Operações
        </span>
        <span className="font-pixel text-[8px] text-[#78350f] bg-[#fdfbf7] border-2 border-[#7f5539] px-2 py-0.5">
          {highlightActive ? '1º Prioridade → 2º Restante' : 'Parênteses e × primeiro!'}
        </span>
      </div>

      {/* Palco Tropical Noturno/Crepúsculo com Cocos Iluminados */}
      <div className="w-full border-3 border-[#14532d] bg-[#065f46] p-3 sm:p-4 shadow-[3px_3px_0_#052e16] flex flex-col items-center gap-3">
        <div className="w-full flex flex-wrap items-center justify-center gap-2 sm:gap-3 pt-1">
          {spec.priorityPosition === 'left' ? (
            <>
              {renderPriorityBlock()}
              <span className="font-pixel text-base sm:text-lg text-[#fef08a] px-1">
                {spec.outerOperator}
              </span>
              <div className="px-2 py-1.5 bg-[#064e3b]/70 border-2 border-[#34d399]/50">
                <PixelCoconutElixir term={singleOuterTerm} compact={compact} />
              </div>
            </>
          ) : (
            <>
              <div className="px-2 py-1.5 bg-[#064e3b]/70 border-2 border-[#34d399]/50">
                <PixelCoconutElixir term={singleOuterTerm} compact={compact} />
              </div>
              <span className="font-pixel text-base sm:text-lg text-[#fef08a] px-1">
                {spec.outerOperator}
              </span>
              {renderPriorityBlock()}
            </>
          )}
        </div>

        {/* Barra de Etapas: 1º Passo (Âmbar) -> 2º Passo (Resultado Final) */}
        {highlightActive ? (
          <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className="bg-[#451a03] border-2 border-[#f59e0b] px-3 py-2 flex items-center justify-between gap-2 shadow-[2px_2px_0_#1c1917]">
              <span className="font-pixel text-[8px] text-[#fde047] uppercase">
                1º Passo
              </span>
              <span className="font-pixel text-[10px] sm:text-[11px] text-white tabular-nums">
                {priorityGroup.expressionText} = {priorityGroup.step1ResultLabel}
              </span>
            </div>
            <div
              className={`border-2 px-3 py-2 flex items-center justify-between gap-2 shadow-[2px_2px_0_#1c1917] ${
                solved
                  ? 'bg-[#042f2e] border-[#00f5d4] text-[#99f6e4]'
                  : 'bg-[#1e293b] border-[#64748b] text-[#e2e8f0]'
              }`}
            >
              <span className="font-pixel text-[8px] text-[#38bdf8] uppercase">
                2º Passo
              </span>
              <span className="font-pixel text-[10px] sm:text-[11px] text-[#fde047] tabular-nums">
                {spec.step2ExpressionLabel} = {solved ? spec.finalResultLabel : '?'}
              </span>
            </div>
          </div>
        ) : (
          <div className="w-full bg-[#042f2e]/80 border border-[#34d399]/60 px-3 py-1.5 flex items-center justify-between gap-2">
            <span className="font-pixel text-[7.5px] sm:text-[8px] text-[#a7f3d0]">
              Dica: Resolva primeiro {priorityGroup.expressionText}
            </span>
            <span className="font-pixel text-[8px] text-[#fde047]">
              Depois use {spec.outerOperator}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

/**
 * Modo Visual: Diagrama de Barras de Bambu Multi-Etapas (Missão 20 · Botânica Hana)
 * Usa madeira de bambu segmentada: fração inicial em castanho escuro (#5c3a21),
 * e subdivide o restante ao ativar a Dica ou resolver.
 */
const BanyanBarModelVisual: React.FC<{
  spec: BarModelStepSpec;
  showHint: boolean;
  solved: boolean;
}> = ({ spec, showHint, solved }) => {
  const revealSubdivision = showHint || solved;

  return (
    <div className="w-full max-w-xl flex flex-col items-center gap-2.5">
      <div className="w-full flex flex-wrap items-center justify-between gap-2 px-1">
        <span className="font-pixel text-[8.5px] sm:text-[9px] text-[#14532d] uppercase tracking-wider">
          Diagrama de Barras · Baniana Gajumaru
        </span>
        <span className="font-pixel text-[8.5px] sm:text-[9px] text-[#451a03] bg-[#fdfbf7] border-2 border-[#7f5539] px-2 py-0.5 tabular-nums">
          Total: {spec.totalValue} {spec.unitLabel}
        </span>
      </div>

      {/* Painel em Madeira de Bambu */}
      <div className="w-full border-3 border-[#3f2305] bg-[#ecfccb] p-3 shadow-[3px_3px_0_#3f2305] flex flex-col gap-3">
        <div className="flex items-center justify-between text-[11px] font-dialogue font-bold text-[#3f2305]">
          <span>{spec.barTitle}</span>
          <span className="font-pixel text-[8px] text-[#15803d] tabular-nums">
            100% = {spec.totalValue} {spec.unitLabel}
          </span>
        </div>

        {/* Etapa 1: Barra principal de bambu */}
        {spec.mode === 'two_parts_difference' ? (
          <div className="w-full bg-[#7f5539] border-2 border-[#3f2305] p-1.5 shadow-[2px_2px_0_#3f2305]">
            <div className="grid grid-cols-12 gap-0.5">
              {Array.from({ length: spec.totalValue }).map((_, idx) => {
                const rainEnd = spec.step1UsedValue; // 4
                const hanaEnd = rainEnd + (spec.secondaryPartUsedValue ?? 0); // 4 + 3 = 7
                const isRain = idx < rainEnd;
                const isHana = idx >= rainEnd && idx < hanaEnd;
                return (
                  <div
                    key={idx}
                    className={`h-10 sm:h-11 border flex items-center justify-center font-pixel text-[7.5px] tabular-nums ${
                      isRain
                        ? 'bg-[#5c3a21] border-[#2d1906] text-[#fde68a]'
                        : isHana
                        ? 'bg-[#92400e] border-[#451a03] text-[#fef3c7]'
                        : revealSubdivision
                        ? 'bg-[#2ecc71] border-[#14532d] text-[#052e16] font-bold'
                        : 'bg-[#d4a373] border-[#7f5539] text-[#3f2305]'
                    }`}
                  >
                    {revealSubdivision ? '1L' : ''}
                  </div>
                );
              })}
            </div>
            {/* Legenda proporcional abaixo dos 12 blocos */}
            <div className="mt-1.5 grid grid-cols-12 gap-0.5 text-center font-pixel text-[7px] sm:text-[7.5px]">
              <div className="col-span-4 bg-[#2d1906] text-[#fde047] py-0.5 px-1 border border-[#5c3a21]">
                {spec.step1FractionLabel} {revealSubdivision ? `(${spec.step1UsedValue}L)` : ''}
              </div>
              <div className="col-span-3 bg-[#451a03] text-[#fef3c7] py-0.5 px-1 border border-[#92400e]">
                {spec.secondaryPartFractionLabel}{' '}
                {revealSubdivision ? `(${spec.secondaryPartUsedValue}L)` : ''}
              </div>
              <div className="col-span-5 bg-[#14532d] text-[#fde047] py-0.5 px-1 border border-[#2ecc71]">
                {solved ? `Faltam ${spec.targetAnswerLabel}` : 'Faltam ?'}
              </div>
            </div>
          </div>
        ) : (
          <div className="w-full bg-[#7f5539] border-2 border-[#3f2305] p-1.5 shadow-[2px_2px_0_#3f2305]">
            <div
              className="grid gap-1"
              style={{
                gridTemplateColumns: `repeat(${spec.step1Denominator}, minmax(0, 1fr))`,
              }}
            >
              {Array.from({ length: spec.step1Denominator }).map((_, idx) => {
                const isUsed = idx < spec.step1Numerator;
                const unitChunk = spec.totalValue / spec.step1Denominator;
                return (
                  <div
                    key={idx}
                    className={`min-h-[48px] border-2 flex flex-col items-center justify-center px-1 transition-colors ${
                      isUsed
                        ? 'bg-[#5c3a21] border-[#2d1906] text-[#fde68a]'
                        : 'bg-[#d4a373] border-[#7f5539] text-[#3f2305]'
                    }`}
                  >
                    <span className="font-pixel text-[7.5px] sm:text-[8px] tabular-nums">
                      1/{spec.step1Denominator}
                    </span>
                    <span className="font-dialogue font-bold text-[11px] sm:text-xs tabular-nums">
                      {revealSubdivision ? `${unitChunk} ${spec.unitLabel}` : '?'}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Rótulos de 1º Passo (castanho escuro) vs Restante */}
            <div className="mt-1.5 flex items-center justify-between gap-2 font-pixel text-[7.5px] sm:text-[8px]">
              <span className="bg-[#5c3a21] text-[#fde047] px-2 py-0.5 border border-[#2d1906]">
                {spec.step1FractionLabel}
                {revealSubdivision ? ` = ${spec.step1UsedValue} ${spec.unitLabel}` : ''}
              </span>
              <span className="bg-[#15803d] text-white px-2 py-0.5 border border-[#052e16] tabular-nums">
                Restante: {revealSubdivision ? `${spec.remainderValue} ${spec.unitLabel}` : '?'}
              </span>
            </div>
          </div>
        )}

        {/* Subdivisão do Restante para Etapa 2 (quando mode === 'fraction_of_remainder') */}
        {spec.mode === 'fraction_of_remainder' && spec.step2SubdivideDenominator && (
          <div
            className={`w-full border-2 p-2 transition-all ${
              revealSubdivision
                ? 'bg-[#fef3c7] border-[#f59e0b] shadow-[2px_2px_0_#b45309]'
                : 'bg-[#f5ebe0] border-[#a68a64]'
            }`}
          >
            <div className="flex items-center justify-between mb-1.5">
              <span className="font-pixel text-[7.5px] sm:text-[8px] text-[#78350f] uppercase">
                2º Passo · Subdividir o Restante ({revealSubdivision ? `${spec.remainderValue} ${spec.unitLabel}` : '?'})
              </span>
              <span className="font-pixel text-[7.5px] text-[#15803d] tabular-nums">
                {spec.step2SubdivideNumerator}/{spec.step2SubdivideDenominator} à tarde
              </span>
            </div>
            <div
              className="grid gap-1.5"
              style={{
                gridTemplateColumns: `repeat(${spec.step2SubdivideDenominator}, minmax(0, 1fr))`,
              }}
            >
              {Array.from({ length: spec.step2SubdivideDenominator }).map((_, idx) => {
                const isTarget = idx < (spec.step2SubdivideNumerator ?? 1);
                return (
                  <div
                    key={idx}
                    className={`min-h-[38px] border-2 flex items-center justify-center font-pixel text-[8.5px] sm:text-[9px] tabular-nums ${
                      isTarget
                        ? revealSubdivision
                          ? 'bg-[#2ecc71] border-[#14532d] text-[#052e16] font-bold'
                          : 'bg-[#86efac]/60 border-[#15803d] text-[#14532d]'
                        : 'bg-[#e7e5e4] border-[#78716c] text-[#57534e]'
                    }`}
                  >
                    {isTarget
                      ? solved
                        ? `${spec.targetAnswerLabel} ★`
                        : `1/${spec.step2SubdivideDenominator} do restante = ?`
                      : `Outra 1/${spec.step2SubdivideDenominator}`}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Faixa Resumo Didático ao ativar Dica ou Resolver */}
        {revealSubdivision && (
          <div className="bg-[#064e3b] border-2 border-[#2ecc71] px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[#ecfdf5]">
            <div className="flex flex-col text-xs font-dialogue">
              <span>1º: {spec.step1Note}</span>
              {spec.secondaryPartNote && <span>+ {spec.secondaryPartNote}</span>}
            </div>
            <div className="font-pixel text-[9px] sm:text-[10px] text-[#fde047] bg-[#022c22] border border-[#2ecc71] px-2.5 py-1 tabular-nums">
              {solved ? `Resposta: ${spec.targetAnswerLabel}` : spec.step2Label ?? 'Calcule o final!'}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

/**
 * Tema Visual: Tambor Taiko Circular 16-bits (Missão 21 · Tamborileiro Ren)
 * Membrana de couro (#f4e285), armação de madeira escura (#5c3a21) com tachas douradas,
 * e setores rítmicos iluminados em vermelho-coral (#e63946) e âmbar (#ff9f1c).
 */
const TaikoDrumVisual: React.FC<{
  numerator: number;
  denominator: number;
  spec?: TaikoDrumStepSpec;
  showHint: boolean;
  solved: boolean;
  compact?: boolean;
}> = ({ numerator, denominator, spec, showHint, solved, compact = false }) => {
  const totalDenom = Math.max(1, spec?.totalDenominator ?? denominator);
  const revealDetails = showHint || solved;

  const sectorColors: Array<{ fill: string; stroke: string; label?: string }> = [];
  if (spec) {
    for (const slice of spec.beatSlices) {
      const count = Math.round((slice.numerator / Math.max(1, slice.denominator)) * totalDenom);
      const isPendingThirdBeat = slice.color === 'cyan' && !solved;
      const sliceColor =
        slice.color === 'coral'
          ? '#e63946'
          : slice.color === 'amber'
          ? '#ff9f1c'
          : solved
          ? '#00f5d4'
          : showHint
          ? '#fbbf24'
          : '#f4e285';
      for (let i = 0; i < count; i++) {
        sectorColors.push({
          fill: isPendingThirdBeat && !showHint ? '#f4e285' : sliceColor,
          stroke: '#5c3a21',
          label: slice.label,
        });
      }
    }
    while (sectorColors.length < totalDenom) {
      sectorColors.push({
        fill: solved ? '#00f5d4' : '#f4e285',
        stroke: '#5c3a21',
      });
    }
  } else {
    for (let i = 0; i < totalDenom; i++) {
      sectorColors.push({
        fill: i < numerator ? '#e63946' : '#f4e285',
        stroke: '#5c3a21',
      });
    }
  }

  const cx = 100;
  const cy = 100;
  const r = 70;

  return (
    <div className="w-full max-w-xl flex flex-col items-center gap-2.5">
      <div className="w-full flex flex-wrap items-center justify-between gap-2 px-1">
        <span className="font-pixel text-[8.5px] sm:text-[9px] text-[#5c3a21] uppercase tracking-wider">
          Tambor Taiko · Compasso em {totalDenom} tempos
        </span>
        <span className="font-pixel text-[8.5px] sm:text-[9px] text-[#fff8e7] bg-[#5c3a21] border-2 border-[#2d1906] px-2 py-0.5 tabular-nums">
          {spec ? (solved ? spec.solvedEquationText : spec.equationText) : `${numerator}/${totalDenom}`}
        </span>
      </div>

      <div className="w-full bg-[#1e1b2e] border-3 border-[#5c3a21] p-3 sm:p-4 shadow-[3px_3px_0_#2d1906] flex flex-col sm:flex-row items-center justify-center gap-4">
        <svg
          viewBox="0 0 200 200"
          className={`${
            compact ? 'w-36 h-36' : 'w-44 h-44 sm:w-48 sm:h-48'
          } shrink-0 drop-shadow-[0_4px_0_#0f172a]`}
          role="img"
          aria-label={`Tambor taiko dividido em ${totalDenom} setores rítmicos`}
        >
          {/* Ondas sonoras douradas quando resolvido */}
          {solved && (
            <>
              <circle
                cx={cx}
                cy={cy}
                r={r + 22}
                fill="none"
                stroke="#facc15"
                strokeWidth="3"
                strokeDasharray="6 4"
              />
              <circle
                cx={cx}
                cy={cy}
                r={r + 16}
                fill="none"
                stroke="#e63946"
                strokeWidth="2.5"
                strokeDasharray="8 4"
              />
            </>
          )}

          {/* Suporte de madeira escura inferior (base do Taiko) */}
          <rect x="44" y="168" width="112" height="14" fill="#3f2305" stroke="#1c1917" strokeWidth="2.5" />
          <rect x="58" y="156" width="14" height="18" fill="#5c3a21" stroke="#1c1917" strokeWidth="2" />
          <rect x="128" y="156" width="14" height="18" fill="#5c3a21" stroke="#1c1917" strokeWidth="2" />

          {/* Armação externa de madeira escura (#5c3a21) */}
          <circle cx={cx} cy={cy} r={r + 13} fill="#3f2305" stroke="#1c1917" strokeWidth="3.5" />
          <circle cx={cx} cy={cy} r={r + 9} fill="#5c3a21" stroke="#2d1906" strokeWidth="2" />

          {/* Tachas metálicas douradas ao redor do aro (Byō) */}
          {Array.from({ length: 12 }).map((_, idx) => {
            const angle = (idx * 30 * Math.PI) / 180;
            const rx = cx + Math.cos(angle) * (r + 5);
            const ry = cy + Math.sin(angle) * (r + 5);
            return (
              <circle
                key={`rivet-${idx}`}
                cx={rx}
                cy={ry}
                r="2.6"
                fill="#facc15"
                stroke="#2d1906"
                strokeWidth="1"
              />
            );
          })}

          {/* Membrana de couro (#f4e285) */}
          <circle cx={cx} cy={cy} r={r} fill="#f4e285" stroke="#5c3a21" strokeWidth="3" />

          {/* Setores rítmicos iluminados */}
          {Array.from({ length: totalDenom }).map((_, i) => {
            const startAngle = (i * 360) / totalDenom;
            const endAngle = ((i + 1) * 360) / totalDenom;
            const sec = sectorColors[i] ?? { fill: '#f4e285', stroke: '#5c3a21' };
            const isMissingHighlight =
              spec?.mode === 'complete_measure' && i >= spec.filledNumerator && !solved;

            return (
              <path
                key={`taiko-sec-${i}`}
                d={describeSlice(cx, cy, r - 2, startAngle, endAngle)}
                fill={sec.fill}
                stroke="#5c3a21"
                strokeWidth="3"
                strokeLinejoin="round"
                opacity={isMissingHighlight ? 0.92 : 1}
              />
            );
          })}

          {/* Marcação central tradicional do couro + ponto de batida */}
          <circle
            cx={cx}
            cy={cy}
            r="16"
            fill={solved ? '#fef08a' : '#f4e285'}
            stroke="#5c3a21"
            strokeWidth="3"
          />
          <text
            x={cx}
            y={cy + 5}
            textAnchor="middle"
            fill="#5c3a21"
            fontSize="12"
            fontFamily="Press Start 2P, monospace"
            fontWeight="bold"
          >
            {solved ? '1' : '?'}
          </text>

          {/* Baquetas de madeira (Bachi) cruzadas na base */}
          <rect
            x="24"
            y="186"
            width="64"
            height="6"
            fill="#f4e285"
            stroke="#3f2305"
            strokeWidth="2"
            transform="rotate(-12 56 189)"
          />
          <rect
            x="112"
            y="186"
            width="64"
            height="6"
            fill="#f4e285"
            stroke="#3f2305"
            strokeWidth="2"
            transform="rotate(12 144 189)"
          />
        </svg>

        {/* Legenda Rítmica e Pista de Compasso */}
        <div className="flex-1 w-full flex flex-col gap-2">
          <div className="bg-[#2b2740] border-2 border-[#f4e285]/50 p-2.5 flex flex-col gap-2">
            <span className="font-pixel text-[8px] text-[#f4e285] uppercase">
              Partitura do Compasso
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {(spec?.beatSlices ?? []).map((slice, idx) => {
                const bg =
                  slice.color === 'coral'
                    ? 'bg-[#e63946] text-white border-[#fecdd3]'
                    : slice.color === 'amber'
                    ? 'bg-[#ff9f1c] text-[#1c1917] border-[#fef08a]'
                    : 'bg-[#0891b2] text-white border-[#67e8f9]';
                return (
                  <span
                    key={idx}
                    className={`font-pixel text-[8.5px] sm:text-[9px] px-2 py-1 border tabular-nums ${bg}`}
                  >
                    {slice.label}
                  </span>
                );
              })}
              {spec?.mode === 'complete_measure' && (
                <span className="font-pixel text-[8.5px] sm:text-[9px] px-2 py-1 border border-dashed border-[#f4e285] bg-[#5c3a21] text-[#f4e285] tabular-nums">
                  {solved ? '+ 1/4' : '+ ?'}
                </span>
              )}
            </div>
          </div>

          <div
            className={`border-2 px-3 py-2 text-xs font-dialogue font-semibold ${
              solved
                ? 'bg-[#065f46] border-[#facc15] text-[#fef08a]'
                : revealDetails
                ? 'bg-[#451a03] border-[#f59e0b] text-[#fde68a]'
                : 'bg-[#0f172a] border-[#475569] text-[#e2e8f0]'
            }`}
          >
            {solved
              ? spec?.solvedEquationText ?? 'Compasso completo!'
              : revealDetails
              ? spec?.hintConversionText ?? 'Iguale os denominadores dos setores!'
              : 'Cada setor do tambor representa uma fração do compasso completo (1 inteiro).'}
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * Tema Visual: Torre de Farol com Tanque Fracionário e Feixe de Luz Graduado
 * (Missão 22 · Faroleiro Sora)
 */
const LighthouseBeamVisual: React.FC<{
  spec: LighthouseBeamStepSpec;
  showHint: boolean;
  solved: boolean;
}> = ({ spec, showHint, solved }) => {
  const revealDetails = showHint || solved;
  const segments = Math.max(1, spec.tankDenominator);

  return (
    <div className="w-full max-w-xl flex flex-col items-center gap-2.5">
      <div className="w-full flex flex-wrap items-center justify-between gap-2 px-1">
        <span className="font-pixel text-[8.5px] sm:text-[9px] text-[#0f172a] uppercase tracking-wider">
          {spec.titleLabel}
        </span>
        <span className="font-pixel text-[8.5px] text-[#fef08a] bg-[#0f172a] border-2 border-[#facc15] px-2 py-0.5 tabular-nums">
          Total: {spec.totalValue} {spec.unitLabel}
        </span>
      </div>

      {/* Palco Noturno Costeiro com Torre do Farol + Feixe Graduado */}
      <div className="w-full bg-gradient-to-b from-[#090d16] via-[#0f172a] to-[#1e293b] border-3 border-[#0f172a] p-3 sm:p-4 shadow-[3px_3px_0_#0f172a] flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row items-center gap-4">
          {/* Torre do Farol em Pixel-Art 16-bits com Tanque Fracionário na Base */}
          <svg
            viewBox="0 0 110 144"
            className="w-28 h-36 sm:w-32 sm:h-40 shrink-0 drop-shadow-[0_3px_0_#020617]"
            shapeRendering="crispEdges"
            role="img"
            aria-label="Torre do farol com indicador fracionário na base"
          >
            {/* Feixe luminoso saindo da lanterna para a direita */}
            <polygon
              points="66,22 110,8 110,44 66,34"
              fill={solved ? '#fef08a' : '#facc15'}
              opacity={solved ? '0.42' : '0.24'}
            />

            {/* Cúpula e lanterna do farol */}
            <rect x="44" y="6" width="22" height="6" fill="#dc2626" stroke="#090d16" strokeWidth="2" />
            <rect x="52" y="1" width="6" height="6" fill="#facc15" />
            <rect x="42" y="12" width="26" height="6" fill="#334155" stroke="#090d16" strokeWidth="2" />
            <rect x="44" y="18" width="22" height="18" fill={solved ? '#fef08a' : '#fde047'} stroke="#090d16" strokeWidth="2" />
            <rect x="48" y="21" width="14" height="12" fill="#ffffff" opacity="0.7" />
            <rect x="38" y="36" width="34" height="5" fill="#475569" stroke="#090d16" strokeWidth="2" />

            {/* Corpo listrado branco e vermelho da torre */}
            <rect x="40" y="41" width="30" height="15" fill="#f8fafc" stroke="#090d16" strokeWidth="2" />
            <rect x="38" y="56" width="34" height="15" fill="#dc2626" stroke="#090d16" strokeWidth="2" />
            <rect x="36" y="71" width="38" height="12" fill="#f8fafc" stroke="#090d16" strokeWidth="2" />

            {/* Base de pedra com Indicador Fracionário Integrado */}
            <rect x="28" y="83" width="54" height="50" fill="#475569" stroke="#090d16" strokeWidth="2.5" />
            <rect x="32" y="87" width="46" height="42" fill="#0f172a" stroke="#94a3b8" strokeWidth="1.5" />

            {/* Níveis fracionários dentro do indicador da base */}
            {Array.from({ length: Math.min(12, segments) }).map((_, idx) => {
              const segCount = Math.min(12, segments);
              const segH = 38 / segCount;
              const sy = 127 - (idx + 1) * segH;
              const p1Count =
                spec.mode === 'signal_ratio'
                  ? Math.round((spec.firstPartValue / spec.totalValue) * segCount)
                  : Math.round((spec.firstPartNumerator / segments) * segCount);
              const p2Count =
                spec.mode === 'signal_ratio'
                  ? Math.round((spec.secondPartValue / spec.totalValue) * segCount)
                  : Math.round((spec.secondPartNumerator / segments) * segCount);

              let fill = '#facc15';
              if (idx < p1Count) {
                fill = spec.mode === 'signal_ratio' ? '#2ecc71' : '#e63946';
              } else if (idx < p1Count + p2Count) {
                fill = '#ff9f1c';
              } else {
                fill = solved ? '#00f5d4' : '#38bdf8';
              }

              return (
                <rect
                  key={`lvl-${idx}`}
                  x="34"
                  y={sy}
                  width="42"
                  height={Math.max(1.5, segH - 1)}
                  fill={fill}
                />
              );
            })}

            {/* Rocha costeira e ondas na base */}
            <rect x="12" y="133" width="86" height="9" fill="#334155" stroke="#090d16" strokeWidth="2" />
            <rect x="4" y="138" width="102" height="6" fill="#0284c7" />
          </svg>

          {/* Painel Direito: Feixe de Luz Graduado conforme a etapa */}
          <div className="flex-1 w-full flex flex-col gap-2.5">
            <div className="font-pixel text-[8px] text-[#fef08a] uppercase tracking-wide">
              Feixe de Luz Graduado ({spec.totalValue} {spec.unitLabel})
            </div>

            {spec.mode === 'signal_ratio' ? (
              <div className="flex flex-col gap-2">
                {Array.from({ length: spec.signalLots ?? 3 }).map((_, lotIdx) => (
                  <div
                    key={`lot-${lotIdx}`}
                    className="bg-[#1e293b] border border-[#475569] px-2.5 py-1.5 flex items-center justify-between gap-2"
                  >
                    <span className="font-pixel text-[7.5px] text-[#cbd5e1] shrink-0">
                      Ciclo {lotIdx + 1} (5)
                    </span>
                    <div className="flex items-center gap-1.5">
                      {Array.from({ length: spec.signalCycleTotal ?? 5 }).map((__, sigIdx) => {
                        const isGreen = sigIdx < (spec.signalCycleFavorable ?? 2);
                        return (
                          <span
                            key={sigIdx}
                            className={`w-4 h-4 sm:w-5 sm:h-5 border-2 flex items-center justify-center font-pixel text-[7px] ${
                              isGreen
                                ? 'bg-[#2ecc71] border-[#052e16] text-[#052e16] shadow-[0_0_6px_rgba(46,204,113,0.65)]'
                                : 'bg-[#ff9f1c] border-[#451a03] text-[#451a03]'
                            }`}
                            title={isGreen ? 'Sinal Verde' : 'Sinal Âmbar'}
                          >
                            {isGreen ? 'V' : 'A'}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-[#1e293b] border-2 border-[#facc15]/60 p-2 flex flex-col gap-2">
                <div
                  className="grid gap-1"
                  style={{
                    gridTemplateColumns: `repeat(${segments}, minmax(0, 1fr))`,
                  }}
                >
                  {Array.from({ length: segments }).map((_, idx) => {
                    const isFirst = idx < spec.firstPartNumerator;
                    const isSecond =
                      idx >= spec.firstPartNumerator &&
                      idx < spec.firstPartNumerator + spec.secondPartNumerator;
                    const unitVal = spec.totalValue / segments;

                    return (
                      <div
                        key={`beam-${idx}`}
                        className={`min-h-[42px] border flex flex-col items-center justify-center font-pixel text-[7px] tabular-nums ${
                          isFirst
                            ? 'bg-[#e63946] border-[#7f1d1d] text-white'
                            : isSecond
                            ? 'bg-[#ff9f1c] border-[#78350f] text-[#1c1917]'
                            : solved
                            ? 'bg-[#00f5d4] border-[#064e3b] text-[#022c22] font-bold'
                            : 'bg-[#facc15]/25 border-[#fde047] text-[#fef08a]'
                        }`}
                      >
                        <span>
                          {revealDetails ? `${unitVal}` : isFirst || isSecond ? '•' : '?'}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Legenda proporcional das secções do feixe */}
                <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10px] font-dialogue font-bold">
                  <span className="px-2 py-0.5 bg-[#e63946] text-white border border-[#7f1d1d]">
                    {spec.firstPartLabel}
                    {revealDetails ? ` = ${spec.firstPartValue} ${spec.unitLabel}` : ''}
                  </span>
                  <span className="px-2 py-0.5 bg-[#ff9f1c] text-[#1c1917] border border-[#78350f]">
                    {spec.secondPartLabel}
                    {revealDetails ? ` = ${spec.secondPartValue} ${spec.unitLabel}` : ''}
                  </span>
                  <span className="px-2 py-0.5 bg-[#022c22] text-[#00f5d4] border border-[#00f5d4]">
                    Resta: {solved ? spec.targetAnswerLabel : '?'}
                  </span>
                </div>
              </div>
            )}

            {/* Barra de Dica / Síntese */}
            <div
              className={`border-2 px-3 py-1.5 text-xs font-dialogue font-semibold ${
                solved
                  ? 'bg-[#065f46] border-[#facc15] text-[#fef08a]'
                  : revealDetails
                  ? 'bg-[#451a03] border-[#f59e0b] text-[#fde68a]'
                  : 'bg-[#090d16] border-[#334155] text-[#cbd5e1]'
              }`}
            >
              {solved
                ? `Facho aceso! Resultado exato: ${spec.targetAnswerLabel}!`
                : revealDetails
                ? spec.mode === 'signal_ratio'
                  ? `3 lotes × 2 sinais verdes = ${spec.remainingValue} sinais verdes!`
                  : `${spec.firstPartValue} ${spec.unitLabel} + ${spec.secondPartValue} ${spec.unitLabel} = ${
                      spec.firstPartValue + spec.secondPartValue
                    } ${spec.unitLabel}. Falta calcular o restante de ${spec.totalValue} ${spec.unitLabel}!`
                : 'Use o indicador da base do farol e o feixe graduado para calcular passo a passo.'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const VisualFraction: React.FC<VisualFractionProps> = ({
  type,
  numerator,
  denominator,
  theme,
  interactive = false,
  selectedCount = 0,
  onChangeSelected,
  disabled = false,
  shakeActive = false,
  compact = false,
  labelOverride,
  secondaryBar,
  numberLineSpec,
  simplifiedNumerator,
  simplifiedDenominator,
  showSimplified = false,
  operationSpec,
  alignCommonDenominator = false,
  operationSolved = false,
  multiplicationSpec,
  divisionSpec,
  showDivisionSlices = false,
  decimalGridSpec,
  ratioSpec,
  blueprintScaleSpec,
  probabilitySpec,
  showProbabilityHint = false,
  expressionSpec,
  showExpressionHint = false,
  barModelSpec,
  showBarModelHint = false,
  taikoSpec,
  showTaikoHint = false,
  lighthouseSpec,
  showLighthouseHint = false,
  setTotalItems,
  setItemVariant,
  showSetGroupFrames = false,
  allowImproperUnits = false,
  hideReadout = false,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const palette = getThemeStyle(theme);
  const safeDenom = Math.max(1, denominator);
  const allowsImproper =
    allowImproperUnits || theme === 'ramen_bowls' || type === 'number_line';
  const activeCount = interactive
    ? allowsImproper
      ? selectedCount
      : Math.max(0, Math.min(safeDenom, selectedCount))
    : allowsImproper
    ? Math.max(0, numerator)
    : Math.max(0, Math.min(safeDenom, numerator));

  if (multiplicationSpec?.kind === 'repeated_addition') {
    return (
      <RepeatedAdditionLavaIngots
        spec={multiplicationSpec}
        solved={operationSolved}
        simplifiedNumerator={simplifiedNumerator}
        simplifiedDenominator={simplifiedDenominator}
      />
    );
  }

  if (type === 'area_grid' && multiplicationSpec?.kind === 'area_grid') {
    return (
      <TacticalFieldAreaGrid
        spec={multiplicationSpec}
        solved={operationSolved}
        simplifiedNumerator={simplifiedNumerator}
        simplifiedDenominator={simplifiedDenominator}
      />
    );
  }

  if (type === 'division_measure' && divisionSpec) {
    return (
      <AlchemyFlaskDivisionMeasure
        spec={divisionSpec}
        showSlices={Boolean(showDivisionSlices || operationSolved)}
        solved={operationSolved}
      />
    );
  }

  if (type === 'hundredths_grid') {
    return (
      <LotusHundredthsGrid
        numerator={numerator}
        denominator={safeDenom}
        spec={decimalGridSpec}
        solved={operationSolved}
        compact={compact}
      />
    );
  }

  if (type === 'ratio_bars' && ratioSpec) {
    return (
      <RatioBarsVisual
        spec={ratioSpec}
        solved={operationSolved}
        compact={compact}
      />
    );
  }

  if ((type === 'ship_blueprint' || theme === 'ship_blueprint') && blueprintScaleSpec) {
    return (
      <ShipBlueprintVisual
        spec={blueprintScaleSpec}
        solved={operationSolved}
      />
    );
  }

  if ((type === 'probability_basket' || theme === 'ama_pearls') && probabilitySpec) {
    return (
      <ProbabilityBasketVisual
        spec={probabilitySpec}
        showHint={showProbabilityHint}
        solved={operationSolved}
        compact={compact}
      />
    );
  }

  if ((type === 'expression_steps' || theme === 'tropical_elixir') && expressionSpec) {
    return (
      <TropicalElixirExpressionVisual
        spec={expressionSpec}
        showHint={showExpressionHint}
        solved={operationSolved}
        compact={compact}
      />
    );
  }

  if ((type === 'bar_model' || theme === 'banyan_bar_model') && barModelSpec) {
    return (
      <BanyanBarModelVisual
        spec={barModelSpec}
        showHint={showBarModelHint}
        solved={operationSolved}
      />
    );
  }

  if (theme === 'taiko_drum') {
    return (
      <TaikoDrumVisual
        numerator={activeCount}
        denominator={safeDenom}
        spec={taikoSpec}
        showHint={showTaikoHint}
        solved={operationSolved}
        compact={compact}
      />
    );
  }

  if (theme === 'lighthouse_beam' && lighthouseSpec) {
    return (
      <LighthouseBeamVisual
        spec={lighthouseSpec}
        showHint={showLighthouseHint}
        solved={operationSolved}
      />
    );
  }

  if (type === 'circle' && theme === 'lotus_blossom') {
    return (
      <LotusBlossomVisual
        numerator={activeCount}
        denominator={safeDenom}
        spec={decimalGridSpec}
        solved={operationSolved}
        compact={compact}
      />
    );
  }

  if (operationSpec) {
    return (
      <FractionOperationVisual
        spec={operationSpec}
        theme={theme}
        alignCommonDenominator={alignCommonDenominator}
        operationSolved={operationSolved}
        resultNumerator={activeCount}
        resultDenominator={safeDenom}
        simplifiedNumerator={simplifiedNumerator}
        simplifiedDenominator={simplifiedDenominator}
      />
    );
  }

  if (type === 'number_line' && numberLineSpec) {
    return (
      <SkateRailNumberLine
        spec={numberLineSpec}
        selectedTick={selectedCount >= 0 ? selectedCount : activeCount}
        onSelectTick={onChangeSelected}
        disabled={disabled}
        shakeActive={shakeActive}
        compact={compact}
      />
    );
  }

  if (theme === 'ramen_bowls') {
    return (
      <RamenBowlsVisual
        numerator={activeCount}
        denominator={safeDenom}
        labelOverride={labelOverride}
      />
    );
  }

  if (theme === 'neon_lantern') {
    return (
      <NeonChochinLantern
        numerator={activeCount}
        denominator={safeDenom}
        simplifiedNumerator={simplifiedNumerator}
        simplifiedDenominator={simplifiedDenominator}
        showSimplified={showSimplified}
        labelOverride={labelOverride}
      />
    );
  }

  if (theme === 'climbing_rope' && !interactive) {
    return (
      <ClimbingRopeBar
        numerator={activeCount}
        denominator={safeDenom}
        label={labelOverride}
        compact={compact}
      />
    );
  }

  if (theme === 'glacial_ice' && !interactive) {
    return (
      <GlacialIceBar
        numerator={activeCount}
        denominator={safeDenom}
        label={labelOverride}
        compact={compact}
      />
    );
  }

  if (type === 'circle') {
    const cx = 100;
    const cy = 100;
    const r = 74;
    const isAngleDial = theme === 'compass_dial' || theme === 'shield_crest';
    const unitCount = allowImproperUnits
      ? Math.max(1, Math.ceil(activeCount / safeDenom))
      : 1;

    return (
      <div
        className={`flex ${
          compact ? 'flex-col gap-2' : 'flex-col sm:flex-row gap-4'
        } items-center justify-center w-full`}
      >
        <div className="flex flex-wrap items-center justify-center gap-2.5 shrink-0">
          {Array.from({ length: unitCount }).map((_, unitIdx) => {
            const unitFilled = Math.max(
              0,
              Math.min(safeDenom, activeCount - unitIdx * safeDenom)
            );
            const discSizeClass =
              unitCount > 1
                ? compact
                  ? 'w-24 h-24 sm:w-28 sm:h-28'
                  : 'w-28 h-28 sm:w-32 sm:h-32'
                : compact
                ? 'w-32 h-32 sm:w-36 sm:h-36'
                : 'w-40 h-40 sm:w-44 sm:h-44';

            return (
              <svg
                key={unitIdx}
                viewBox="0 0 200 200"
                className={`${discSizeClass} shrink-0 drop-shadow-[0_4px_0_rgba(30,41,59,0.45)]`}
                role="img"
                aria-label={`Disco ${unitIdx + 1}: ${unitFilled} de ${safeDenom} partes`}
              >
                <circle
                  cx={cx}
                  cy={cy}
                  r={r + 10}
                  fill={palette.rim}
                  stroke={palette.border}
                  strokeWidth="4"
                />
                <circle
                  cx={cx}
                  cy={cy}
                  r={r + 3}
                  fill="#fdfbf7"
                  stroke={palette.border}
                  strokeWidth="2"
                />

                {safeDenom === 1 ? (
                  <circle
                    cx={cx}
                    cy={cy}
                    r={r}
                    fill={unitFilled >= 1 ? palette.filled : palette.empty}
                    stroke={palette.border}
                    strokeWidth="3"
                  />
                ) : (
                  Array.from({ length: safeDenom }).map((__, i) => {
                    const startAngle = (i * 360) / safeDenom;
                    const endAngle = ((i + 1) * 360) / safeDenom;
                    const isFilled = i < unitFilled;
                    return (
                      <path
                        key={i}
                        d={describeSlice(cx, cy, r, startAngle, endAngle)}
                        fill={isFilled ? palette.filled : palette.empty}
                        stroke={palette.border}
                        strokeWidth="3"
                        strokeLinejoin="round"
                      />
                    );
                  })
                )}

                <circle
                  cx={cx}
                  cy={cy}
                  r={6}
                  fill="#fef3c7"
                  stroke={palette.border}
                  strokeWidth="2.5"
                />

                {isAngleDial && (
                  <g
                    className="font-pixel text-[9px]"
                    fill="#1c1917"
                    textAnchor="middle"
                    fontWeight="bold"
                  >
                    <text x="100" y="13">0°</text>
                    <text x="188" y="103">90°</text>
                    <text x="100" y="196">180°</text>
                    <text x="13" y="103">270°</text>
                  </g>
                )}
              </svg>
            );
          })}
        </div>

        {!hideReadout && (
          <div
            className={`flex flex-col ${
              compact ? 'items-center text-center' : 'items-center sm:items-start text-center sm:text-left'
            } gap-1.5`}
          >
            <span className="font-pixel text-[9px] text-[#78350f] uppercase tracking-wider">
              {labelOverride ?? palette.label}
            </span>
            <div className="bg-[#fdfbf7] border-2 border-[#44403c] px-3 py-1.5 text-[#1c1917] shadow-[2px_2px_0_#1e293b]">
              <div className="font-dialogue font-bold text-sm sm:text-base tabular-nums">
                {activeCount} de {safeDenom} {theme === 'kodama_stones' ? 'setores rúnicos' : 'fatias destacadas'}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (type === 'bar') {
    if (theme === 'matcha_bowl') {
      return (
        <MatchaChawanBowl
          numerator={activeCount}
          denominator={safeDenom}
          interactive={interactive}
          disabled={disabled}
          onChangeSelected={onChangeSelected}
          shakeActive={shakeActive}
        />
      );
    }

    const isBambooTheme = theme === 'bamboo' || theme === 'bamboo_cane';

    if (isBambooTheme && !interactive) {
      return (
        <div
          className={`flex flex-col items-center justify-center gap-2.5 w-full ${
            shakeActive ? 'anim-challenge-shake' : ''
          }`}
        >
          {!compact && !hideReadout && (
            <div className="flex items-center justify-between w-full max-w-md px-1">
              <span className="font-pixel text-[9px] text-[#14532d] uppercase tracking-wider">
                {labelOverride ?? `${palette.label} · ${safeDenom} gomos iguais`}
              </span>
              <span className="font-pixel text-[10px] text-[#14532d] bg-[#fdfbf7] border-2 border-[#14532d] px-2 py-0.5 tabular-nums">
                {activeCount}/{safeDenom}
              </span>
            </div>
          )}

          <BambooCaneBar
            numerator={activeCount}
            denominator={safeDenom}
            compact={compact}
          />

          {secondaryBar && !compact && (
            <div className="w-full pt-1 border-t border-dashed border-[#78350f]/35">
              <BambooCaneBar
                numerator={secondaryBar.numerator}
                denominator={secondaryBar.denominator}
                label={secondaryBar.label}
                mysteryNumerator={secondaryBar.mysteryNumerator}
              />
            </div>
          )}
        </div>
      );
    }

    const handleSegmentClick = (idx: number) => {
      if (!interactive || disabled || !onChangeSelected) return;
      Som.click();
      const next = idx + 1 === activeCount ? idx : idx + 1;
      onChangeSelected(next);
    };

    const handleSegmentDrag = (idx: number) => {
      if (!interactive || disabled || !onChangeSelected || !isDragging) return;
      if (idx + 1 !== activeCount) {
        onChangeSelected(idx + 1);
      }
    };

    const unitCount = allowImproperUnits
      ? Math.max(1, Math.ceil(activeCount / safeDenom))
      : 1;

    return (
      <div
        className={`flex flex-col items-center justify-center gap-3 w-full ${
          shakeActive ? 'anim-challenge-shake' : ''
        }`}
        onPointerUp={() => setIsDragging(false)}
        onPointerLeave={() => setIsDragging(false)}
      >
        {(!compact || labelOverride) && !hideReadout && (
          <div className="flex items-center justify-between w-full max-w-md px-1">
            <span className="font-pixel text-[9px] text-[#78350f] uppercase tracking-wider">
              {labelOverride ?? `${palette.label} · ${safeDenom} partes iguais`}
            </span>
            <span className="font-pixel text-[10px] text-[#1c1917] bg-[#fdfbf7] border-2 border-[#44403c] px-2 py-0.5 tabular-nums">
              {activeCount}/{safeDenom}
            </span>
          </div>
        )}

        <div className="flex flex-col gap-2 w-full max-w-md">
          {Array.from({ length: unitCount }).map((_, unitIdx) => {
            const unitOffset = unitIdx * safeDenom;
            return (
              <div
                key={unitIdx}
                className={`w-full bg-[#292524] p-2 border-4 border-[#1e293b] shadow-[4px_4px_0_#0f172a] ${
                  interactive ? 'cursor-pointer' : ''
                }`}
                role={interactive ? 'group' : 'img'}
                aria-label={`Barra ${unitIdx + 1} fracionária de ${safeDenom} segmentos`}
              >
                <div
                  className="grid gap-1.5"
                  style={{
                    gridTemplateColumns: `repeat(${safeDenom}, minmax(0, 1fr))`,
                  }}
                >
                  {Array.from({ length: safeDenom }).map((__, idx) => {
                    const globalIdx = unitOffset + idx;
                    const isFilled = globalIdx < activeCount;
                    const segStyle: React.CSSProperties = {
                      backgroundColor: isFilled ? palette.filled : palette.empty,
                      borderColor: palette.border,
                      boxShadow: isFilled
                        ? `inset 0 4px 0 ${palette.filledHighlight}, inset 0 -3px 0 rgba(0,0,0,0.28)`
                        : 'inset 0 2px 0 rgba(255,255,255,0.65)',
                    };

                    if (interactive) {
                      return (
                        <button
                          key={globalIdx}
                          type="button"
                          disabled={disabled}
                          onPointerDown={() => {
                            setIsDragging(true);
                            handleSegmentClick(globalIdx);
                          }}
                          onPointerEnter={() => handleSegmentDrag(globalIdx)}
                          aria-label={`Segmento ${globalIdx + 1} de ${safeDenom}${
                            isFilled ? ', preenchido' : ', vazio'
                          }`}
                          aria-pressed={isFilled}
                          style={segStyle}
                          className={`min-h-[54px] sm:min-h-[60px] border-2 transition-transform relative flex items-center justify-center ${
                            disabled
                              ? 'cursor-not-allowed opacity-80'
                              : 'hover:brightness-110 active:scale-95'
                          }`}
                        >
                          <span
                            className={`font-pixel text-[8px] tabular-nums ${
                              isFilled
                                ? 'text-white drop-shadow-[0_1px_0_rgba(0,0,0,0.85)]'
                                : 'text-[#57534e]'
                            }`}
                          >
                            {globalIdx + 1}
                          </span>
                        </button>
                      );
                    }

                    return (
                      <div
                        key={globalIdx}
                        style={segStyle}
                        className={`${
                          compact ? 'min-h-[34px] sm:min-h-[38px]' : 'min-h-[46px] sm:min-h-[52px]'
                        } border-2 flex items-center justify-center`}
                      >
                        <span
                          className={`font-pixel text-[8px] tabular-nums ${
                            isFilled
                              ? theme === 'kodama_stones'
                                ? 'text-[#064e3b] font-black'
                                : 'text-white drop-shadow-[0_1px_0_rgba(0,0,0,0.85)]'
                              : 'text-[#1b4332]'
                          }`}
                        >
                          {globalIdx + 1}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // type === 'set'
  // Quando setTotalItems está definido (ex: 9, 12 ou 20 itens), agrupa automaticamente
  // em `denominator` colunas iguais e destaca `numerator` colunas com brilho #fcbf49/#f77f00.
  if (typeof setTotalItems === 'number' && setTotalItems > 0) {
    const columnsCount = Math.max(1, safeDenom);
    const groupSize = Math.ceil(setTotalItems / columnsCount);
    const isDenseGrid = setTotalItems >= 16 || columnsCount >= 5;
    const itemLabel =
      setItemVariant === 'yuzu'
        ? 'Tangerinas Yuzu'
        : setItemVariant === 'crystal'
        ? 'Cristais Termais'
        : 'Pedras Vulcânicas';

    return (
      <div className="flex flex-col items-center justify-center gap-2.5 w-full">
        {!hideReadout && (
          <div className="flex flex-wrap items-center justify-between gap-2 w-full max-w-xl px-1">
            <span className="font-pixel text-[9px] text-[#78350f] uppercase tracking-wider">
              {labelOverride ?? `${itemLabel} · ${setTotalItems} em ${columnsCount} grupos iguais`}
            </span>
            <span className="font-pixel text-[9px] text-[#1c1917] bg-[#fdfbf7] border-2 border-[#44403c] px-2 py-0.5 tabular-nums">
              {activeCount}/{columnsCount} de {setTotalItems}
            </span>
          </div>
        )}

        <div
          className={`w-full max-w-xl grid gap-2 sm:gap-2.5 ${
            compact ? 'p-2' : 'p-3'
          } bg-[#fdfbf7] border-3 border-[#44403c] shadow-[3px_3px_0_#1e293b]`}
          style={{
            gridTemplateColumns: `repeat(${columnsCount}, minmax(0, 1fr))`,
          }}
          role="img"
          aria-label={`Conjunto de ${setTotalItems} itens organizados em ${columnsCount} colunas iguais, com ${activeCount} colunas destacadas`}
        >
          {Array.from({ length: columnsCount }).map((_, colIdx) => {
            const isHighlightedCol = colIdx < activeCount;
            const remaining = Math.max(0, setTotalItems - colIdx * groupSize);
            const itemsInCol = Math.min(groupSize, remaining);

            return (
              <div
                key={colIdx}
                className={`flex flex-col items-center justify-between gap-1.5 rounded-sm transition-all ${
                  isDenseGrid ? 'p-1.5' : 'p-2'
                } ${
                  showSetGroupFrames
                    ? isHighlightedCol
                      ? 'border-2 border-dashed border-[#f77f00] bg-[#fff7ed] anim-onsen-col-glow'
                      : 'border-2 border-dashed border-[#94a3b8] bg-[#f8fafc]/80 opacity-65'
                    : isHighlightedCol
                    ? 'border-2 border-[#f77f00] bg-gradient-to-b from-[#fef3c7] to-[#fde68a] anim-onsen-col-glow'
                    : 'border-2 border-[#cbd5e1] bg-[#f1f5f9]/70 opacity-55'
                }`}
              >
                {showSetGroupFrames && (
                  <span
                    className={`font-pixel text-[7.5px] px-1.5 py-0.5 border tabular-nums ${
                      isHighlightedCol
                        ? 'bg-[#f77f00] border-[#7c2d12] text-white'
                        : 'bg-[#e2e8f0] border-[#64748b] text-[#334155]'
                    }`}
                  >
                    1/{columnsCount} ({itemsInCol})
                  </span>
                )}

                <div className="flex flex-col items-center gap-1.5 w-full">
                  {Array.from({ length: itemsInCol }).map((__, rowIdx) => (
                    <div
                      key={rowIdx}
                      className={`w-full flex items-center justify-center border ${
                        isDenseGrid ? 'py-0.5 px-1' : 'py-1 px-1.5'
                      } ${
                        isHighlightedCol
                          ? 'bg-[#fffbeb]/90 border-[#fcbf49]'
                          : 'bg-white/60 border-[#cbd5e1]'
                      }`}
                    >
                      <PixelSetItem
                        theme={theme}
                        active={isHighlightedCol}
                        palette={palette}
                        variant={setItemVariant}
                        compact={isDenseGrid || compact}
                      />
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  const colsClass =
    safeDenom <= 4
      ? 'grid-cols-4'
      : safeDenom <= 6
      ? 'grid-cols-3'
      : safeDenom <= 8
      ? 'grid-cols-4'
      : safeDenom <= 9
      ? 'grid-cols-3'
      : 'grid-cols-4 sm:grid-cols-6';

  return (
    <div className="flex flex-col items-center justify-center gap-2 w-full">
      {!hideReadout && (
        <div className="flex items-center justify-between w-full max-w-md px-1">
          <span className="font-pixel text-[9px] text-[#78350f] uppercase tracking-wider">
            {labelOverride ?? `${palette.label} · Conjunto de ${safeDenom}`}
          </span>
          <span className="font-pixel text-[9px] text-[#1c1917] bg-[#fdfbf7] border-2 border-[#44403c] px-2 py-0.5 tabular-nums">
            {activeCount}/{safeDenom}
          </span>
        </div>
      )}

      <div
        className={`grid ${colsClass} ${
          compact ? 'gap-1.5 p-2' : 'gap-2 sm:gap-2.5 p-3'
        } bg-[#fdfbf7] border-3 border-[#44403c] shadow-[3px_3px_0_#1e293b]`}
        role="img"
        aria-label={`Conjunto com ${activeCount} de ${safeDenom} elementos destacados`}
      >
        {Array.from({ length: safeDenom }).map((_, idx) => {
          const isActive = idx < activeCount;
          return (
            <div
              key={idx}
              className={`${compact ? 'p-1' : 'p-1.5'} border-2 flex items-center justify-center transition-colors ${
                isActive
                  ? theme === 'kodama_stones'
                    ? 'bg-[#ccfbf1] border-[#00b4d8]'
                    : 'bg-[#fef3c7] border-[#d97706]'
                  : theme === 'kodama_stones'
                  ? 'bg-[#e2f5ea] border-[#52b788] opacity-85'
                  : 'bg-[#f1f5f9] border-[#cbd5e1] opacity-60'
              }`}
            >
              <PixelSetItem theme={theme} active={isActive} palette={palette} />
            </div>
          );
        })}
      </div>
    </div>
  );
};
