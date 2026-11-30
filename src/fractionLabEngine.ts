/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface LabFractionValue {
  numerator: number;
  denominator: number;
}

export type LabVisualMode = 'bar' | 'circle' | 'number_line';
export type LabRangeMode = 'PROPER' | 'IMPROPER';
export type ComparisonSign = '<' | '=' | '>';

export interface SimplifiedFractionResult {
  numerator: number;
  denominator: number;
  divisor: number;
  isReducible: boolean;
}

export interface FractionClassification {
  kind: 'ZERO' | 'PROPER' | 'WHOLE' | 'IMPROPER';
  label: string;
  mixedLabel: string | null;
}

export interface FractionDecimalInfo {
  text: string;
  isExact: boolean;
}

export interface FractionComparisonResult {
  operator: ComparisonSign;
  leftCross: number;
  rightCross: number;
  commonDenominator: number;
  leftCommonNumerator: number;
  rightCommonNumerator: number;
  headline: string;
  explanation: string;
}

export interface EquivalentStepSuggestion {
  numerator: number;
  denominator: number;
  factor: number;
  operation: 'DIV' | 'MUL';
  explanation: string;
}

export interface LabGoalSpec {
  id: string;
  title: string;
  hint: string;
  requiresImproper?: boolean;
  evaluate: (a: LabFractionValue, b: LabFractionValue) => {
    achieved: boolean;
    matchedBy: 'A' | 'B' | 'BOTH' | 'PAIR' | null;
  };
}

export function gcd(a: number, b: number): number {
  let x = Math.abs(Math.trunc(a));
  let y = Math.abs(Math.trunc(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x === 0 ? 1 : x;
}

export function lcm(a: number, b: number): number {
  const safeA = Math.max(1, Math.abs(Math.trunc(a)));
  const safeB = Math.max(1, Math.abs(Math.trunc(b)));
  return Math.round((safeA * safeB) / gcd(safeA, safeB));
}

export function clampLabFraction(
  raw: LabFractionValue,
  rangeMode: LabRangeMode,
  maxDenominator: number = 12
): LabFractionValue {
  const denominator = Math.max(1, Math.min(maxDenominator, Math.round(raw.denominator || 1)));
  const maxNumerator =
    rangeMode === 'IMPROPER' ? Math.min(24, denominator * 2) : denominator;
  const numerator = Math.max(0, Math.min(maxNumerator, Math.round(raw.numerator || 0)));
  return { numerator, denominator };
}

export function simplifyFraction(numerator: number, denominator: number): SimplifiedFractionResult {
  const safeDenom = Math.max(1, Math.trunc(denominator));
  const safeNum = Math.max(0, Math.trunc(numerator));
  if (safeNum === 0) {
    return {
      numerator: 0,
      denominator: 1,
      divisor: safeDenom,
      isReducible: safeDenom > 1,
    };
  }
  const divisor = gcd(safeNum, safeDenom);
  return {
    numerator: safeNum / divisor,
    denominator: safeDenom / divisor,
    divisor,
    isReducible: divisor > 1,
  };
}

export function classifyFraction(numerator: number, denominator: number): FractionClassification {
  const safeDenom = Math.max(1, Math.trunc(denominator));
  const safeNum = Math.max(0, Math.trunc(numerator));
  if (safeNum === 0) {
    return {
      kind: 'ZERO',
      label: 'Nula (0)',
      mixedLabel: '0 inteiros',
    };
  }
  if (safeNum < safeDenom) {
    return {
      kind: 'PROPER',
      label: 'Própria',
      mixedLabel: null,
    };
  }
  if (safeNum % safeDenom === 0) {
    const wholes = safeNum / safeDenom;
    return {
      kind: 'WHOLE',
      label: wholes === 1 ? 'Aparente (1 inteiro)' : `Aparente (${wholes} inteiros)`,
      mixedLabel: wholes === 1 ? '1 inteiro' : `${wholes} inteiros`,
    };
  }
  const wholes = Math.floor(safeNum / safeDenom);
  const rem = safeNum % safeDenom;
  return {
    kind: 'IMPROPER',
    label: 'Imprópria',
    mixedLabel: `${wholes} e ${rem}/${safeDenom}`,
  };
}

function isTerminatingDecimalDenominator(reducedDenom: number): boolean {
  let d = Math.max(1, Math.trunc(reducedDenom));
  while (d % 2 === 0) d /= 2;
  while (d % 5 === 0) d /= 5;
  return d === 1;
}

export function formatFractionDecimalPt(
  numerator: number,
  denominator: number
): FractionDecimalInfo {
  const safeDenom = Math.max(1, Math.trunc(denominator));
  const safeNum = Math.max(0, Math.trunc(numerator));
  const simplified = simplifyFraction(safeNum, safeDenom);
  const exact = isTerminatingDecimalDenominator(simplified.denominator);
  const rawVal = safeNum / safeDenom;

  if (exact) {
    const fixed = Number(rawVal.toFixed(6));
    const formatted = fixed.toString().replace('.', ',');
    return { text: formatted, isExact: true };
  }

  const rounded = rawVal.toFixed(2).replace('.', ',');
  return { text: `≈ ${rounded}`, isExact: false };
}

export function formatFractionPercent(
  numerator: number,
  denominator: number
): FractionDecimalInfo {
  const safeDenom = Math.max(1, Math.trunc(denominator));
  const safeNum = Math.max(0, Math.trunc(numerator));
  const simplified = simplifyFraction(safeNum, safeDenom);
  // Percentagem exata até 1 casa decimal quando 1000 * num é divisível por denom
  const pctVal = (safeNum / safeDenom) * 100;
  const isOneDecimalExact = (simplified.numerator * 1000) % simplified.denominator === 0;
  if (isOneDecimalExact) {
    const formatted = Number(pctVal.toFixed(1)).toString().replace('.', ',');
    return { text: `${formatted}%`, isExact: true };
  }
  const rounded = pctVal.toFixed(1).replace('.', ',');
  return { text: `≈ ${rounded}%`, isExact: false };
}

export function compareFractions(
  a: LabFractionValue,
  b: LabFractionValue
): FractionComparisonResult {
  const dA = Math.max(1, Math.trunc(a.denominator));
  const dB = Math.max(1, Math.trunc(b.denominator));
  const nA = Math.max(0, Math.trunc(a.numerator));
  const nB = Math.max(0, Math.trunc(b.numerator));

  const leftCross = nA * dB;
  const rightCross = nB * dA;
  const commonDenominator = lcm(dA, dB);
  const leftCommonNumerator = nA * (commonDenominator / dA);
  const rightCommonNumerator = nB * (commonDenominator / dB);

  const operator: ComparisonSign =
    leftCross === rightCross ? '=' : leftCross > rightCross ? '>' : '<';

  const labelA = `${nA}/${dA}`;
  const labelB = `${nB}/${dB}`;

  if (operator === '=') {
    const simp = simplifyFraction(nA, dA);
    const sameRaw = nA === nB && dA === dB;
    return {
      operator,
      leftCross,
      rightCross,
      commonDenominator,
      leftCommonNumerator,
      rightCommonNumerator,
      headline: sameRaw
        ? `${labelA} é idêntica a ${labelB}`
        : `Frações equivalentes: ${labelA} = ${labelB}`,
      explanation: sameRaw
        ? `As duas bancadas representam exatamente ${labelA} (${formatFractionPercent(nA, dA).text}). Altere um denominador para testar equivalências!`
        : `Mesmo valor proporcional: ${labelA} equivale a ${labelB} porque ambos simplificam para ${simp.numerator}/${simp.denominator} (${formatFractionPercent(nA, dA).text}).`,
    };
  }

  const greaterLabel = operator === '>' ? labelA : labelB;
  const lesserLabel = operator === '>' ? labelB : labelA;

  if (dA === dB) {
    return {
      operator,
      leftCross,
      rightCross,
      commonDenominator,
      leftCommonNumerator,
      rightCommonNumerator,
      headline: `${greaterLabel} é maior que ${lesserLabel}`,
      explanation: `Mesmo denominador (${dA}): partes do mesmo tamanho — ${Math.max(nA, nB)} partes são mais do que ${Math.min(nA, nB)} partes.`,
    };
  }

  if (nA === nB && nA > 0) {
    return {
      operator,
      leftCross,
      rightCross,
      commonDenominator,
      leftCommonNumerator,
      rightCommonNumerator,
      headline: `${greaterLabel} é maior que ${lesserLabel}`,
      explanation: `Mesmo numerador (${nA}): quanto menor o denominador, maior é cada fatia (${Math.min(dA, dB)} fatias por inteiro > ${Math.max(dA, dB)} fatias por inteiro).`,
    };
  }

  if (nA < dA && nB < dB && dA - nA === 1 && dB - nB === 1) {
    return {
      operator,
      leftCross,
      rightCross,
      commonDenominator,
      leftCommonNumerator,
      rightCommonNumerator,
      headline: `${greaterLabel} é maior que ${lesserLabel}`,
      explanation: `Ambas ficam a 1 fatia do inteiro, mas para ${greaterLabel} falta uma fatia menor (1/${operator === '>' ? dA : dB}) — produto cruzado: ${leftCross} ${operator} ${rightCross}.`,
    };
  }

  return {
    operator,
    leftCross,
    rightCross,
    commonDenominator,
    leftCommonNumerator,
    rightCommonNumerator,
    headline: `${greaterLabel} é maior que ${lesserLabel}`,
    explanation: `Na mesma base (${commonDenominator}): ${labelA} = ${leftCommonNumerator}/${commonDenominator} e ${labelB} = ${rightCommonNumerator}/${commonDenominator}.`,
  };
}

export function findNextEquivalentFraction(
  numerator: number,
  denominator: number,
  maxDenominator: number = 12,
  rangeMode: LabRangeMode = 'PROPER',
  cycleStep: number = 0
): EquivalentStepSuggestion | null {
  const safeDenom = Math.max(1, Math.min(maxDenominator, Math.trunc(denominator)));
  const safeNum = Math.max(0, Math.trunc(numerator));
  const maxNumAllowed = rangeMode === 'IMPROPER' ? 24 : maxDenominator;

  if (safeNum === 0) {
    const candidates: number[] = [];
    for (let d = 1; d <= maxDenominator; d++) {
      if (d !== safeDenom) candidates.push(d);
    }
    if (candidates.length === 0) return null;
    const nextD = candidates[cycleStep % candidates.length];
    return {
      numerator: 0,
      denominator: nextD,
      factor: 1,
      operation: nextD > safeDenom ? 'MUL' : 'DIV',
      explanation: `0/${safeDenom} = 0/${nextD}: com numerador zero, qualquer número de partes iguais resulta em 0.`,
    };
  }

  const simplified = simplifyFraction(safeNum, safeDenom);
  const candidates: Array<{ n: number; d: number }> = [];

  for (let k = 1; k * simplified.denominator <= maxDenominator; k++) {
    const candN = simplified.numerator * k;
    const candD = simplified.denominator * k;
    const withinRange =
      rangeMode === 'IMPROPER'
        ? candN <= Math.min(maxNumAllowed, candD * 2)
        : candN <= candD;
    if (!withinRange) continue;
    if (candN === safeNum && candD === safeDenom) continue;
    candidates.push({ n: candN, d: candD });
  }

  if (candidates.length === 0) {
    return null;
  }

  // Prioriza múltiplos simples (×2, ×3) quando existentes ou simplificação quando redutível
  const ordered = [...candidates].sort((x, y) => {
    const xIsDouble = x.n === safeNum * 2 && x.d === safeDenom * 2 ? -2 : 0;
    const yIsDouble = y.n === safeNum * 2 && y.d === safeDenom * 2 ? -2 : 0;
    const xIsSimp = x.n === simplified.numerator && x.d === simplified.denominator ? -1 : 0;
    const yIsSimp = y.n === simplified.numerator && y.d === simplified.denominator ? -1 : 0;
    if (xIsDouble + xIsSimp !== yIsDouble + yIsSimp) {
      return xIsDouble + xIsSimp - (yIsDouble + yIsSimp);
    }
    return x.d - y.d;
  });

  const chosen = ordered[Math.abs(cycleStep) % ordered.length];

  if (chosen.d > safeDenom && chosen.d % safeDenom === 0) {
    const factor = chosen.d / safeDenom;
    return {
      numerator: chosen.n,
      denominator: chosen.d,
      factor,
      operation: 'MUL',
      explanation: `Multiplicando numerador e denominador por ${factor}: ${safeNum}/${safeDenom} × ${factor}/${factor} = ${chosen.n}/${chosen.d}.`,
    };
  }

  if (safeDenom > chosen.d && safeDenom % chosen.d === 0) {
    const factor = safeDenom / chosen.d;
    return {
      numerator: chosen.n,
      denominator: chosen.d,
      factor,
      operation: 'DIV',
      explanation: `Simplificando (÷ ${factor} em cima e embaixo): ${safeNum}/${safeDenom} = ${chosen.n}/${chosen.d}.`,
    };
  }

  return {
    numerator: chosen.n,
    denominator: chosen.d,
    factor: Math.max(1, Math.round(chosen.d / simplified.denominator)),
    operation: chosen.d > safeDenom ? 'MUL' : 'DIV',
    explanation: `Ambas equivalem à forma irredutível ${simplified.numerator}/${simplified.denominator}: ${safeNum}/${safeDenom} = ${chosen.n}/${chosen.d}.`,
  };
}

function isEquivalentTo(f: LabFractionValue, targetN: number, targetD: number): boolean {
  return f.numerator * targetD === targetN * f.denominator;
}

function isBetweenStrict(
  f: LabFractionValue,
  lowN: number,
  lowD: number,
  highN: number,
  highD: number
): boolean {
  return f.numerator * lowD > lowN * f.denominator && f.numerator * highD < highN * f.denominator;
}

function evaluateSingleTarget(
  a: LabFractionValue,
  b: LabFractionValue,
  predicate: (f: LabFractionValue) => boolean
): { achieved: boolean; matchedBy: 'A' | 'B' | 'BOTH' | null } {
  const matchA = predicate(a);
  const matchB = predicate(b);
  if (matchA && matchB) return { achieved: true, matchedBy: 'BOTH' };
  if (matchA) return { achieved: true, matchedBy: 'A' };
  if (matchB) return { achieved: true, matchedBy: 'B' };
  return { achieved: false, matchedBy: null };
}

export const LAB_GOALS_CATALOG: readonly LabGoalSpec[] = [
  {
    id: 'equiv_3_5',
    title: 'Construa uma fração equivalente a 3/5 (com outro denominador)',
    hint: 'Tente multiplicar 3 e 5 por 2 para obter décimos!',
    evaluate: (a, b) =>
      evaluateSingleTarget(
        a,
        b,
        (f) => isEquivalentTo(f, 3, 5) && f.denominator !== 5
      ),
  },
  {
    id: 'equiv_75_pct',
    title: 'Construa uma fração equivalente a 75%',
    hint: '75% é o mesmo que 3/4 — ou experimente 6/8 ou 9/12!',
    evaluate: (a, b) => evaluateSingleTarget(a, b, (f) => isEquivalentTo(f, 3, 4)),
  },
  {
    id: 'between_half_and_three_quarters',
    title: 'Monte uma fração estritamente entre 1/2 e 3/4',
    hint: 'Experimente denominadores como 5, 6, 8 ou 10 (ex.: 3/5 ou 5/8).',
    evaluate: (a, b) =>
      evaluateSingleTarget(a, b, (f) => isBetweenStrict(f, 1, 2, 3, 4)),
  },
  {
    id: 'equiv_2_3_diff',
    title: 'Construa uma fração equivalente a 2/3 usando 6, 9 ou 12 partes',
    hint: 'Multiplique 2/3 por 2/2, 3/3 ou 4/4.',
    evaluate: (a, b) =>
      evaluateSingleTarget(
        a,
        b,
        (f) => isEquivalentTo(f, 2, 3) && f.denominator !== 3
      ),
  },
  {
    id: 'decimal_0_5',
    title: 'Monte uma fração igual a 0,5 com pelo menos 6 partes no todo',
    hint: 'A metade de qualquer denominador par resulta em 0,5 (ex.: 3/6, 4/8, 5/10).',
    evaluate: (a, b) =>
      evaluateSingleTarget(
        a,
        b,
        (f) => isEquivalentTo(f, 1, 2) && f.denominator >= 6
      ),
  },
  {
    id: 'between_third_and_half',
    title: 'Monte uma fração estritamente entre 1/3 e 1/2',
    hint: 'Com denominador 5, 7 ou 12 fica fácil encontrar uma fração no meio (ex.: 5/12).',
    evaluate: (a, b) =>
      evaluateSingleTarget(a, b, (f) => isBetweenStrict(f, 1, 3, 1, 2)),
  },
  {
    id: 'equiv_40_pct',
    title: 'Construa uma fração equivalente a 40% (0,4)',
    hint: '40% equivale a 4/10 ou à sua forma simplificada 2/5!',
    evaluate: (a, b) => evaluateSingleTarget(a, b, (f) => isEquivalentTo(f, 2, 5)),
  },
  {
    id: 'pair_equal_diff_denom',
    title: 'Igualdade na bancada: faça Fração A = Fração B com denominadores diferentes',
    hint: 'Escolha A = 1/3 e B = 2/6, ou qualquer outro par equivalente!',
    evaluate: (a, b) => {
      const ok =
        a.numerator > 0 &&
        a.denominator !== b.denominator &&
        isEquivalentTo(a, b.numerator, b.denominator);
      return { achieved: ok, matchedBy: ok ? 'PAIR' : null };
    },
  },
  {
    id: 'pair_same_num_greater',
    title: 'Faça Fração A > Fração B usando o mesmo numerador (> 0) nas duas',
    hint: 'Com o mesmo numerador, o denominador menor vence (ex.: 3/4 > 3/8).',
    evaluate: (a, b) => {
      const ok =
        a.numerator > 0 &&
        a.numerator === b.numerator &&
        a.numerator * b.denominator > b.numerator * a.denominator;
      return { achieved: ok, matchedBy: ok ? 'PAIR' : null };
    },
  },
  {
    id: 'improper_150_pct',
    title: 'Ative "Impróprias (0–2)" e monte uma fração equivalente a 150% (1,5)',
    hint: '1,5 equivale a 3/2, 6/4 ou 9/6!',
    requiresImproper: true,
    evaluate: (a, b) => evaluateSingleTarget(a, b, (f) => isEquivalentTo(f, 3, 2)),
  },
];

export function drawRandomLabGoal(
  excludeGoalId?: string | null,
  includeImproper: boolean = true
): LabGoalSpec {
  const pool = LAB_GOALS_CATALOG.filter((goal) => {
    if (!includeImproper && goal.requiresImproper) return false;
    if (excludeGoalId && goal.id === excludeGoalId) return false;
    return true;
  });
  const candidates = pool.length > 0 ? pool : LAB_GOALS_CATALOG;
  const idx = Math.floor(Math.random() * candidates.length);
  return candidates[idx];
}
