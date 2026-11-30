/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BiomeType, ConceptCategoryId } from './types';
import {
  BarModelStepSpec,
  DecimalGridStepSpec,
  DivisionMeasureStepSpec,
  ExpressionStepsSpec,
  FractionChallenge,
  FractionChallengeOption,
  FractionOperationSpec,
  FractionVisualType,
  MultiplicationStepSpec,
  ProbabilityBasketStepSpec,
  RatioBarsStepSpec,
  SecondaryBarSpec,
} from './minigameManager';

export interface ProceduralVisualConfig {
  visualType: FractionVisualType;
  theme: string;
  numerator: number;
  denominator: number;
  simplifiedNumerator?: number;
  simplifiedDenominator?: number;
  secondaryVisual?: SecondaryBarSpec;
  operationSpec?: FractionOperationSpec;
  multiplicationSpec?: MultiplicationStepSpec;
  divisionSpec?: DivisionMeasureStepSpec;
  decimalGridSpec?: DecimalGridStepSpec;
  ratioSpec?: RatioBarsStepSpec;
  probabilitySpec?: ProbabilityBasketStepSpec;
  expressionSpec?: ExpressionStepsSpec;
  barModelSpec?: BarModelStepSpec;
}

export interface GeneratedProceduralQuestion {
  id: string;
  conceptId: ConceptCategoryId;
  prompt: string;
  options: FractionChallengeOption[];
  correctIndex: number;
  explanation: string;
  hint: string;
  visualConfig: ProceduralVisualConfig;
}

interface FractionPair {
  num: number;
  den: number;
}

interface DistractorCandidate {
  label: string;
  value: number;
  numerator?: number;
  denominator?: number;
}

// ============================================================================
// PRNG DETERMINÍSTICO & UTILITÁRIOS MATEMÁTICOS SEGUROS
// ============================================================================

function createRng(seed?: number): () => number {
  let state =
    typeof seed === 'number' && Number.isFinite(seed)
      ? Math.floor(seed) >>> 0
      : ((Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0) || 1;

  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randInt(rng: () => number, min: number, max: number): number {
  const lo = Math.ceil(min);
  const hi = Math.floor(max);
  if (hi <= lo) return lo;
  return lo + Math.floor(rng() * (hi - lo + 1));
}

function pickOne<T>(rng: () => number, items: readonly T[]): T {
  return items[Math.floor(rng() * items.length) % items.length];
}

function shuffleWithRng<T>(items: readonly T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

export function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x || 1;
}

export function lcm(a: number, b: number): number {
  const safeA = Math.max(1, Math.abs(Math.round(a)));
  const safeB = Math.max(1, Math.abs(Math.round(b)));
  return Math.max(1, Math.round((safeA * safeB) / gcd(safeA, safeB)));
}

export function simplifyFraction(num: number, den: number): FractionPair {
  const safeDen = den === 0 ? 1 : Math.abs(Math.round(den));
  const sign = den < 0 ? -1 : 1;
  const safeNum = Math.round(num) * sign;
  if (safeNum === 0) return { num: 0, den: 1 };
  const divisor = gcd(safeNum, safeDen);
  return {
    num: safeNum / divisor,
    den: safeDen / divisor,
  };
}

function formatFraction(num: number, den: number): string {
  const safeDen = Math.max(1, Math.abs(Math.round(den)));
  return `${Math.round(num)}/${safeDen}`;
}

function formatSimplifiedOrWhole(num: number, den: number): string {
  const s = simplifyFraction(num, den);
  if (s.den === 1) return `${s.num}`;
  return `${s.num}/${s.den}`;
}

function formatMixedNumber(num: number, den: number): string {
  const safeDen = Math.max(1, Math.abs(Math.round(den)));
  const safeNum = Math.max(0, Math.round(num));
  const whole = Math.floor(safeNum / safeDen);
  const rem = safeNum % safeDen;
  if (whole === 0) return `${rem}/${safeDen}`;
  if (rem === 0) return `${whole}`;
  return `${whole} ${rem}/${safeDen}`;
}

function formatDecimalPt(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  if (Number.isInteger(rounded)) return `${rounded},0`;
  const fixed = rounded.toFixed(2).replace(/0+$/, '').replace(/\.$/, '');
  return fixed.replace('.', ',');
}

function isValidFractionLabel(label: string): boolean {
  const trimmed = label.trim();
  if (!trimmed) return false;
  // Rejeita denominadores 0 ou negativos explícitos como "/0" ou "/-"
  if (/\/\s*0(?:\D|$)/.test(trimmed)) return false;
  if (/\/\s*-/.test(trimmed)) return false;
  return true;
}

/**
 * Constrói exatamente 4 alternativas únicas e embaralhadas, garantindo:
 * - ausência de duplicatas textuais
 * - ausência de divisão por zero ou denominadores negativos
 * - índice correto sincronizado com a única alternativa isCorrect: true
 */
function buildUniqueOptions(
  correct: DistractorCandidate,
  rawDistractors: DistractorCandidate[],
  fallbackPool: () => DistractorCandidate[],
  rng: () => number
): { options: FractionChallengeOption[]; correctIndex: number } {
  const seenLabels = new Set<string>();
  const normalizedCorrectLabel = correct.label.trim();
  seenLabels.add(normalizedCorrectLabel);

  const validDistractors: FractionChallengeOption[] = [];
  const tryPush = (cand: DistractorCandidate) => {
    if (validDistractors.length >= 3) return;
    const lbl = cand.label.trim();
    if (!isValidFractionLabel(lbl)) return;
    if (seenLabels.has(lbl)) return;
    if (typeof cand.denominator === 'number' && cand.denominator <= 0) return;
    if (!Number.isFinite(cand.value)) return;
    seenLabels.add(lbl);
    validDistractors.push({
      label: lbl,
      value: cand.value,
      isCorrect: false,
      numerator: cand.numerator,
      denominator: cand.denominator,
    });
  };

  for (const d of rawDistractors) {
    tryPush(d);
  }

  if (validDistractors.length < 3) {
    for (const fb of fallbackPool()) {
      tryPush(fb);
      if (validDistractors.length >= 3) break;
    }
  }

  let safetyDen = 2;
  while (validDistractors.length < 3 && safetyDen < 30) {
    const candNum = Math.max(1, safetyDen - 1);
    tryPush({
      label: `${candNum}/${safetyDen}`,
      value: candNum / safetyDen,
      numerator: candNum,
      denominator: safetyDen,
    });
    safetyDen++;
  }

  const combined: FractionChallengeOption[] = [
    {
      label: normalizedCorrectLabel,
      value: correct.value,
      isCorrect: true,
      numerator: correct.numerator,
      denominator: correct.denominator,
    },
    ...validDistractors.slice(0, 3),
  ];

  const shuffled = shuffleWithRng(combined, rng);
  const correctIndex = shuffled.findIndex((o) => o.isCorrect);
  return {
    options: shuffled,
    correctIndex: correctIndex >= 0 ? correctIndex : 0,
  };
}

// ============================================================================
// GERADOR 1: part_whole_equiv (Equivalência, Parte-Todo e Comparação)
// ============================================================================

function generatePartWholeEquiv(rng: () => number, qId: string): GeneratedProceduralQuestion {
  const mode = randInt(rng, 0, 2);

  if (mode === 0) {
    // Equivalência visual com barra secundária misteriosa
    const bases: readonly FractionPair[] = [
      { num: 1, den: 2 },
      { num: 1, den: 3 },
      { num: 2, den: 3 },
      { num: 1, den: 4 },
      { num: 3, den: 4 },
      { num: 2, den: 5 },
      { num: 3, den: 5 },
      { num: 4, den: 5 },
    ];
    const base = pickOne(rng, bases);
    const maxK = base.den <= 3 ? 4 : 2;
    const k = randInt(rng, 2, maxK);
    const targetNum = base.num * k;
    const targetDen = base.den * k;

    const correct: DistractorCandidate = {
      label: formatFraction(targetNum, targetDen),
      value: targetNum / targetDen,
      numerator: targetNum,
      denominator: targetDen,
    };

    const distractors: DistractorCandidate[] = [
      {
        label: formatFraction(Math.min(targetDen - 1, targetNum + 1), targetDen),
        value: Math.min(targetDen - 1, targetNum + 1) / targetDen,
        numerator: Math.min(targetDen - 1, targetNum + 1),
        denominator: targetDen,
      },
      {
        label: formatFraction(Math.max(1, targetNum - 1), targetDen),
        value: Math.max(1, targetNum - 1) / targetDen,
        numerator: Math.max(1, targetNum - 1),
        denominator: targetDen,
      },
      {
        label: formatFraction(base.num, targetDen),
        value: base.num / targetDen,
        numerator: base.num,
        denominator: targetDen,
      },
      {
        label: formatFraction(targetNum, targetDen + base.den),
        value: targetNum / (targetDen + base.den),
        numerator: targetNum,
        denominator: targetDen + base.den,
      },
    ];

    const { options, correctIndex } = buildUniqueOptions(
      correct,
      distractors,
      () => [
        { label: `1/${targetDen}`, value: 1 / targetDen, numerator: 1, denominator: targetDen },
        {
          label: `${targetDen - 1}/${targetDen}`,
          value: (targetDen - 1) / targetDen,
          numerator: targetDen - 1,
          denominator: targetDen,
        },
        {
          label: `${base.num + 1}/${base.den + 1}`,
          value: (base.num + 1) / (base.den + 1),
          numerator: base.num + 1,
          denominator: base.den + 1,
        },
      ],
      rng
    );

    return {
      id: qId,
      conceptId: 'part_whole_equiv',
      prompt: `Qual fração com denominador ${targetDen} representa exatamente a mesma parte da barra de bambu que ${base.num}/${base.den}?`,
      options,
      correctIndex,
      hint: `Para ir de ${base.den} para ${targetDen} partes iguais, multiplicámos por ${k}. Multiplique o numerador ${base.num} também por ${k}!`,
      explanation: `Multiplicando numerador e denominador por ${k}: (${base.num} × ${k}) / (${base.den} × ${k}) = ${targetNum}/${targetDen}.`,
      visualConfig: {
        visualType: 'bar',
        theme: 'bamboo_cane',
        numerator: base.num,
        denominator: base.den,
        secondaryVisual: {
          numerator: targetNum,
          denominator: targetDen,
          label: `Barra Equivalente (?/${targetDen})`,
          mysteryNumerator: true,
        },
      },
    };
  }

  if (mode === 1) {
    // Comparação de frações: encontrar a MAIOR fração
    const comparisonSets: readonly {
      items: readonly FractionPair[];
      winnerIdx: number;
    }[] = [
      { items: [{ num: 1, den: 2 }, { num: 2, den: 3 }, { num: 3, den: 8 }, { num: 2, den: 5 }], winnerIdx: 1 },
      { items: [{ num: 3, den: 4 }, { num: 4, den: 5 }, { num: 5, den: 8 }, { num: 2, den: 3 }], winnerIdx: 1 },
      { items: [{ num: 1, den: 3 }, { num: 3, den: 5 }, { num: 1, den: 2 }, { num: 4, den: 9 }], winnerIdx: 1 },
      { items: [{ num: 5, den: 6 }, { num: 3, den: 4 }, { num: 7, den: 10 }, { num: 2, den: 3 }], winnerIdx: 0 },
      { items: [{ num: 3, den: 4 }, { num: 2, den: 5 }, { num: 1, den: 2 }, { num: 5, den: 8 }], winnerIdx: 0 },
      { items: [{ num: 4, den: 5 }, { num: 7, den: 8 }, { num: 3, den: 4 }, { num: 5, den: 6 }], winnerIdx: 1 },
    ];
    const picked = pickOne(rng, comparisonSets);
    const winner = picked.items[picked.winnerIdx];
    const others = picked.items.filter((_, idx) => idx !== picked.winnerIdx);

    const { options, correctIndex } = buildUniqueOptions(
      {
        label: formatFraction(winner.num, winner.den),
        value: winner.num / winner.den,
        numerator: winner.num,
        denominator: winner.den,
      },
      others.map((o) => ({
        label: formatFraction(o.num, o.den),
        value: o.num / o.den,
        numerator: o.num,
        denominator: o.den,
      })),
      () => [{ label: '1/6', value: 1 / 6, numerator: 1, denominator: 6 }],
      rng
    );

    const common = winner.den * others[0].den;
    return {
      id: qId,
      conceptId: 'part_whole_equiv',
      prompt: `Entre as frações abaixo, qual delas representa a MAIOR porção do inteiro?`,
      options,
      correctIndex,
      hint: `Compare quanto falta a cada fração para completar 1 inteiro (${winner.den}/${winner.den}) ou converta para um denominador comum.`,
      explanation: `${winner.num}/${winner.den} vale aproximadamente ${formatDecimalPt(winner.num / winner.den)} (ex.: comparando em denominador ${common}), sendo maior que todas as outras opções.`,
      visualConfig: {
        visualType: 'bar',
        theme: 'bamboo_cane',
        numerator: winner.num,
        denominator: winner.den,
        secondaryVisual: {
          numerator: others[0].num,
          denominator: others[0].den,
          label: `Referência: ${others[0].num}/${others[0].den}`,
        },
      },
    };
  }

  // Modo 2: Parte restante do todo (complemento ou parte pintada)
  const den = randInt(rng, 4, 10);
  const used = randInt(rng, 1, den - 1);
  const rem = den - used;
  const simp = simplifyFraction(rem, den);
  const askSimplified = gcd(rem, den) > 1;

  const correctLabel = askSimplified
    ? formatFraction(simp.num, simp.den)
    : formatFraction(rem, den);

  const distractors: DistractorCandidate[] = [
    { label: formatFraction(used, den), value: used / den, numerator: used, denominator: den },
    {
      label: formatFraction(Math.max(1, rem - 1), den),
      value: Math.max(1, rem - 1) / den,
      numerator: Math.max(1, rem - 1),
      denominator: den,
    },
    {
      label: formatFraction(Math.min(den, rem + 1), den),
      value: Math.min(den, rem + 1) / den,
      numerator: Math.min(den, rem + 1),
      denominator: den,
    },
    {
      label: formatFraction(rem, den + 2),
      value: rem / (den + 2),
      numerator: rem,
      denominator: den + 2,
    },
  ];

  const { options, correctIndex } = buildUniqueOptions(
    {
      label: correctLabel,
      value: rem / den,
      numerator: askSimplified ? simp.num : rem,
      denominator: askSimplified ? simp.den : den,
    },
    distractors,
    () => [
      { label: `1/${den + 1}`, value: 1 / (den + 1), numerator: 1, denominator: den + 1 },
      { label: `2/${den + 1}`, value: 2 / (den + 1), numerator: 2, denominator: den + 1 },
      { label: `${den - 1}/${den + 1}`, value: (den - 1) / (den + 1), numerator: den - 1, denominator: den + 1 },
    ],
    rng
  );

  return {
    id: qId,
    conceptId: 'part_whole_equiv',
    prompt: askSimplified
      ? `Uma tarte de chá foi dividida em ${den} fatias iguais e ${used} fatias já foram servidas. Que fração simplificada ainda resta?`
      : `Uma tigela matcha tem ${den} medidas iguais e ${used} já foram preenchidas. Que fração falta para completar 1 inteiro?`,
    options,
    correctIndex,
    hint: `O inteiro vale ${den}/${den}. Subtraia as ${used} partes usadas e verifique se dá para simplificar.`,
    explanation: `${den}/${den} - ${used}/${den} = ${rem}/${den}${
      askSimplified ? `, que simplificando por ${gcd(rem, den)} fica ${simp.num}/${simp.den}` : ''
    }.`,
    visualConfig: {
      visualType: 'circle',
      theme: 'tea_tart',
      numerator: used,
      denominator: den,
    },
  };
}

// ============================================================================
// GERADOR 2: improper_simplification (Impróprias, Mistos e Simplificação)
// ============================================================================

function generateImproperSimplification(rng: () => number, qId: string): GeneratedProceduralQuestion {
  const mode = randInt(rng, 0, 2);

  if (mode === 0) {
    // Fração imprópria -> Número Misto
    const den = pickOne(rng, [2, 3, 4, 5, 6] as const);
    const whole = randInt(rng, 1, 3);
    const coprimes: number[] = [];
    for (let r = 1; r < den; r++) {
      if (gcd(r, den) === 1) coprimes.push(r);
    }
    const rem = pickOne(rng, coprimes);
    const improperNum = whole * den + rem;

    const correctLabel = `${whole} ${rem}/${den}`;
    const otherRem = rem === den - rem ? Math.max(1, (rem + 1) % den || 1) : den - rem;

    const distractors: DistractorCandidate[] = [
      { label: `${whole + 1} ${rem}/${den}`, value: whole + 1 + rem / den },
      { label: `${whole} ${otherRem}/${den}`, value: whole + otherRem / den },
      { label: `${rem} ${whole}/${den + 1}`, value: rem + whole / (den + 1) },
      { label: `${Math.max(1, whole - 1)} ${rem}/${den}`, value: Math.max(1, whole - 1) + rem / den },
    ];

    const { options, correctIndex } = buildUniqueOptions(
      { label: correctLabel, value: improperNum / den },
      distractors,
      () => [
        { label: `${whole} 1/${den + 1}`, value: whole + 1 / (den + 1) },
        { label: `${whole + 2} ${rem}/${den}`, value: whole + 2 + rem / den },
        { label: `${whole} ${rem}/${den + 1}`, value: whole + rem / (den + 1) },
      ],
      rng
    );

    return {
      id: qId,
      conceptId: 'improper_simplification',
      prompt: `Converta a fração imprópria ${improperNum}/${den} para o seu número misto equivalente:`,
      options,
      correctIndex,
      hint: `Divida ${improperNum} por ${den}: o quociente é a parte inteira e o resto forma o numerador da fração!`,
      explanation: `${improperNum} ÷ ${den} dá ${whole} inteiro(s) (pois ${whole} × ${den} = ${whole * den}) e sobra resto ${rem}. Logo, ${improperNum}/${den} = ${whole} ${rem}/${den}.`,
      visualConfig: {
        visualType: 'circle',
        theme: 'ramen_bowls',
        numerator: improperNum,
        denominator: den,
      },
    };
  }

  if (mode === 1) {
    // Número Misto -> Fração Imprópria
    const den = pickOne(rng, [2, 3, 4, 5] as const);
    const whole = randInt(rng, 1, 3);
    const coprimes: number[] = [];
    for (let r = 1; r < den; r++) {
      if (gcd(r, den) === 1) coprimes.push(r);
    }
    const rem = pickOne(rng, coprimes);
    const improperNum = whole * den + rem;

    const distractors: DistractorCandidate[] = [
      { label: formatFraction(whole + rem, den), value: (whole + rem) / den, numerator: whole + rem, denominator: den },
      {
        label: formatFraction(whole * den + (den - rem), den),
        value: (whole * den + (den - rem)) / den,
        numerator: whole * den + (den - rem),
        denominator: den,
      },
      {
        label: formatFraction(improperNum + 1, den),
        value: (improperNum + 1) / den,
        numerator: improperNum + 1,
        denominator: den,
      },
      {
        label: formatFraction(whole * rem + den, den),
        value: (whole * rem + den) / den,
        numerator: whole * rem + den,
        denominator: den,
      },
    ];

    const { options, correctIndex } = buildUniqueOptions(
      { label: formatFraction(improperNum, den), value: improperNum / den, numerator: improperNum, denominator: den },
      distractors,
      () => [
        { label: formatFraction(improperNum + 2, den), value: (improperNum + 2) / den, numerator: improperNum + 2, denominator: den },
        { label: formatFraction(improperNum, den + 1), value: improperNum / (den + 1), numerator: improperNum, denominator: den + 1 },
        { label: formatFraction(Math.max(1, improperNum - 2), den), value: Math.max(1, improperNum - 2) / den, numerator: Math.max(1, improperNum - 2), denominator: den },
      ],
      rng
    );

    return {
      id: qId,
      conceptId: 'improper_simplification',
      prompt: `Qual fração imprópria equivale ao número misto ${whole} ${rem}/${den}?`,
      options,
      correctIndex,
      hint: `Cada inteiro vale ${den}/${den}. Multiplique ${whole} × ${den} e depois some o numerador ${rem}!`,
      explanation: `(${whole} × ${den}) + ${rem} = ${whole * den} + ${rem} = ${improperNum}. Mantendo o denominador ${den}, obtemos ${improperNum}/${den}.`,
      visualConfig: {
        visualType: 'circle',
        theme: 'ramen_bowls',
        numerator: improperNum,
        denominator: den,
      },
    };
  }

  // Modo 2: Simplificação ao menor termo
  const reducedPool: readonly FractionPair[] = [
    { num: 1, den: 2 },
    { num: 1, den: 3 },
    { num: 2, den: 3 },
    { num: 1, den: 4 },
    { num: 3, den: 4 },
    { num: 2, den: 5 },
    { num: 3, den: 5 },
    { num: 4, den: 5 },
    { num: 3, den: 8 },
  ];
  const base = pickOne(rng, reducedPool);
  const factor = base.den <= 4 ? randInt(rng, 2, 4) : 2;
  const bigNum = base.num * factor;
  const bigDen = base.den * factor;

  const distractors: DistractorCandidate[] = [
    {
      label: formatFraction(Math.min(base.den - 1, base.num + 1), base.den),
      value: Math.min(base.den - 1, base.num + 1) / base.den,
      numerator: Math.min(base.den - 1, base.num + 1),
      denominator: base.den,
    },
    {
      label: formatFraction(base.num, base.den + 1),
      value: base.num / (base.den + 1),
      numerator: base.num,
      denominator: base.den + 1,
    },
    {
      label: formatFraction(base.num, bigDen),
      value: base.num / bigDen,
      numerator: base.num,
      denominator: bigDen,
    },
    {
      label: formatFraction(Math.max(1, base.num - 1), base.den),
      value: Math.max(1, base.num - 1) / base.den,
      numerator: Math.max(1, base.num - 1),
      denominator: base.den,
    },
  ];

  const { options, correctIndex } = buildUniqueOptions(
    {
      label: formatFraction(base.num, base.den),
      value: base.num / base.den,
      numerator: base.num,
      denominator: base.den,
    },
    distractors,
    () => [
      { label: `1/${base.den + 2}`, value: 1 / (base.den + 2), numerator: 1, denominator: base.den + 2 },
      { label: `2/${base.den + 3}`, value: 2 / (base.den + 3), numerator: 2, denominator: base.den + 3 },
      { label: `${base.num}/${base.den + 2}`, value: base.num / (base.den + 2), numerator: base.num, denominator: base.den + 2 },
    ],
    rng
  );

  return {
    id: qId,
    conceptId: 'improper_simplification',
    prompt: `Simplifique a fração ${bigNum}/${bigDen} até à sua forma irredutível (menor termo):`,
    options,
    correctIndex,
    hint: `Procure o maior número que divide exatamente ${bigNum} e ${bigDen} ao mesmo tempo (MDC = ${factor}).`,
    explanation: `Dividindo numerador e denominador por ${factor}: (${bigNum} ÷ ${factor}) / (${bigDen} ÷ ${factor}) = ${base.num}/${base.den}.`,
    visualConfig: {
      visualType: 'bar',
      theme: 'neon_lantern',
      numerator: bigNum,
      denominator: bigDen,
      simplifiedNumerator: base.num,
      simplifiedDenominator: base.den,
    },
  };
}

// ============================================================================
// GERADOR 3: add_sub_diff_denom (Adição e Subtração com Denominadores Diferentes)
// ============================================================================

function generateAddSubDiffDenom(rng: () => number, qId: string): GeneratedProceduralQuestion {
  const isAdd = randInt(rng, 0, 1) === 0;

  if (isAdd) {
    const addPairs: readonly [FractionPair, FractionPair][] = [
      [{ num: 1, den: 2 }, { num: 1, den: 4 }],
      [{ num: 1, den: 3 }, { num: 1, den: 6 }],
      [{ num: 2, den: 3 }, { num: 1, den: 6 }],
      [{ num: 1, den: 2 }, { num: 1, den: 3 }],
      [{ num: 2, den: 5 }, { num: 1, den: 2 }],
      [{ num: 3, den: 4 }, { num: 1, den: 8 }],
      [{ num: 1, den: 4 }, { num: 2, den: 3 }],
      [{ num: 2, den: 5 }, { num: 3, den: 10 }],
      [{ num: 1, den: 6 }, { num: 3, den: 4 }],
      [{ num: 1, den: 2 }, { num: 3, den: 8 }],
    ];
    const [a, b] = pickOne(rng, addPairs);
    const commonDen = lcm(a.den, b.den);
    const aScaled = a.num * (commonDen / a.den);
    const bScaled = b.num * (commonDen / b.den);
    const rawSum = aScaled + bScaled;
    const ans = simplifyFraction(rawSum, commonDen);

    const naiveAddDen = a.den + b.den;
    const naiveAddNum = a.num + b.num;

    const distractors: DistractorCandidate[] = [
      // Erro clássico: somar numeradores e denominadores diretamente
      {
        label: formatFraction(naiveAddNum, naiveAddDen),
        value: naiveAddNum / naiveAddDen,
        numerator: naiveAddNum,
        denominator: naiveAddDen,
      },
      // Erro de esquecer de converter os numeradores para o MMC
      {
        label: formatFraction(naiveAddNum, commonDen),
        value: naiveAddNum / commonDen,
        numerator: naiveAddNum,
        denominator: commonDen,
      },
      {
        label: formatSimplifiedOrWhole(rawSum + 1, commonDen),
        value: (rawSum + 1) / commonDen,
        numerator: rawSum + 1,
        denominator: commonDen,
      },
      {
        label: formatSimplifiedOrWhole(Math.max(1, rawSum - 1), commonDen),
        value: Math.max(1, rawSum - 1) / commonDen,
        numerator: Math.max(1, rawSum - 1),
        denominator: commonDen,
      },
    ];

    const correctLabel = formatSimplifiedOrWhole(ans.num, ans.den);
    const { options, correctIndex } = buildUniqueOptions(
      { label: correctLabel, value: ans.num / ans.den, numerator: ans.num, denominator: ans.den },
      distractors,
      () => [
        { label: `1/${commonDen}`, value: 1 / commonDen, numerator: 1, denominator: commonDen },
        { label: `${commonDen - 1}/${commonDen}`, value: (commonDen - 1) / commonDen, numerator: commonDen - 1, denominator: commonDen },
        { label: `${ans.num + 1}/${ans.den + 1}`, value: (ans.num + 1) / (ans.den + 1), numerator: ans.num + 1, denominator: ans.den + 1 },
      ],
      rng
    );

    return {
      id: qId,
      conceptId: 'add_sub_diff_denom',
      prompt: `Calcule a soma das frações com denominadores diferentes: ${a.num}/${a.den} + ${b.num}/${b.den}`,
      options,
      correctIndex,
      hint: `Use o botão "ALINHAR DIVISÕES" ou converta ambas para o denominador comum ${commonDen}: ${a.num}/${a.den} = ${aScaled}/${commonDen} e ${b.num}/${b.den} = ${bScaled}/${commonDen}.`,
      explanation: `Convertendo para o denominador comum ${commonDen}: ${aScaled}/${commonDen} + ${bScaled}/${commonDen} = ${rawSum}/${commonDen}${
        ans.den !== commonDen ? ` (simplificado: ${correctLabel})` : ''
      }.`,
      visualConfig: {
        visualType: 'bar',
        theme: 'ice_bar',
        numerator: rawSum,
        denominator: commonDen,
        simplifiedNumerator: ans.num,
        simplifiedDenominator: ans.den,
        operationSpec: {
          operator: '+',
          left: { numerator: a.num, denominator: a.den, label: '1ª Parcela' },
          right: { numerator: b.num, denominator: b.den, label: '2ª Parcela' },
          commonDenominator: commonDen,
        },
      },
    };
  }

  // Subtração com denominadores diferentes (a > b)
  const subPairs: readonly [FractionPair, FractionPair][] = [
    [{ num: 3, den: 4 }, { num: 1, den: 3 }],
    [{ num: 5, den: 6 }, { num: 1, den: 2 }],
    [{ num: 4, den: 5 }, { num: 1, den: 2 }],
    [{ num: 7, den: 8 }, { num: 1, den: 4 }],
    [{ num: 2, den: 3 }, { num: 1, den: 4 }],
    [{ num: 7, den: 10 }, { num: 1, den: 5 }],
    [{ num: 5, den: 8 }, { num: 1, den: 4 }],
    [{ num: 3, den: 4 }, { num: 2, den: 5 }],
    [{ num: 5, den: 6 }, { num: 1, den: 4 }],
  ];
  const [a, b] = pickOne(rng, subPairs);
  const commonDen = lcm(a.den, b.den);
  const aScaled = a.num * (commonDen / a.den);
  const bScaled = b.num * (commonDen / b.den);
  const rawDiff = Math.max(1, aScaled - bScaled);
  const ans = simplifyFraction(rawDiff, commonDen);

  const naiveDiffNum = Math.max(1, Math.abs(a.num - b.num));
  const naiveDiffDen = Math.max(2, Math.abs(a.den - b.den));

  const distractors: DistractorCandidate[] = [
    {
      label: formatFraction(naiveDiffNum, naiveDiffDen),
      value: naiveDiffNum / naiveDiffDen,
      numerator: naiveDiffNum,
      denominator: naiveDiffDen,
    },
    {
      label: formatFraction(naiveDiffNum, commonDen),
      value: naiveDiffNum / commonDen,
      numerator: naiveDiffNum,
      denominator: commonDen,
    },
    {
      label: formatSimplifiedOrWhole(rawDiff + 1, commonDen),
      value: (rawDiff + 1) / commonDen,
      numerator: rawDiff + 1,
      denominator: commonDen,
    },
    {
      label: formatSimplifiedOrWhole(Math.max(1, rawDiff - 1), commonDen),
      value: Math.max(1, rawDiff - 1) / commonDen,
      numerator: Math.max(1, rawDiff - 1),
      denominator: commonDen,
    },
  ];

  const correctLabel = formatSimplifiedOrWhole(ans.num, ans.den);
  const { options, correctIndex } = buildUniqueOptions(
    { label: correctLabel, value: ans.num / ans.den, numerator: ans.num, denominator: ans.den },
    distractors,
    () => [
      { label: `1/${commonDen + 1}`, value: 1 / (commonDen + 1), numerator: 1, denominator: commonDen + 1 },
      { label: `3/${commonDen}`, value: 3 / commonDen, numerator: 3, denominator: commonDen },
      { label: `1/${ans.den + 2}`, value: 1 / (ans.den + 2), numerator: 1, denominator: ans.den + 2 },
    ],
    rng
  );

  return {
    id: qId,
    conceptId: 'add_sub_diff_denom',
    prompt: `Calcule a diferença entre as frações: ${a.num}/${a.den} - ${b.num}/${b.den}`,
    options,
    correctIndex,
    hint: `Alinhe os denominadores para ${commonDen}: ${a.num}/${a.den} = ${aScaled}/${commonDen} e ${b.num}/${b.den} = ${bScaled}/${commonDen}. Depois subtraia apenas os numeradores.`,
    explanation: `Em denominador comum ${commonDen}: ${aScaled}/${commonDen} - ${bScaled}/${commonDen} = ${rawDiff}/${commonDen}${
      ans.den !== commonDen ? ` = ${correctLabel}` : ''
    }.`,
    visualConfig: {
      visualType: 'bar',
      theme: 'ice_bar',
      numerator: rawDiff,
      denominator: commonDen,
      simplifiedNumerator: ans.num,
      simplifiedDenominator: ans.den,
      operationSpec: {
        operator: '-',
        left: { numerator: a.num, denominator: a.den, label: 'Total Inicial' },
        right: { numerator: b.num, denominator: b.den, label: 'Retirado' },
        commonDenominator: commonDen,
      },
    },
  };
}

// ============================================================================
// GERADOR 4: mul_div_fractions (Multiplicação e Divisão de Frações)
// ============================================================================

function generateMulDivFractions(rng: () => number, qId: string): GeneratedProceduralQuestion {
  const mode = randInt(rng, 0, 2);

  if (mode === 0) {
    // Multiplicação de inteiro por fração (adição repetida)
    const combos: readonly { mult: number; num: number; den: number }[] = [
      { mult: 3, num: 1, den: 4 },
      { mult: 2, num: 2, den: 5 },
      { mult: 3, num: 2, den: 7 },
      { mult: 4, num: 1, den: 6 },
      { mult: 3, num: 1, den: 5 },
      { mult: 2, num: 3, den: 8 },
      { mult: 5, num: 1, den: 6 },
      { mult: 3, num: 2, den: 9 },
    ];
    const c = pickOne(rng, combos);
    const totalNum = c.mult * c.num;
    const simp = simplifyFraction(totalNum, c.den);
    const correctLabel = formatSimplifiedOrWhole(simp.num, simp.den);

    const distractors: DistractorCandidate[] = [
      // Erro comum: multiplicar numerador E denominador pelo inteiro
      {
        label: formatFraction(c.mult * c.num, c.mult * c.den),
        value: (c.mult * c.num) / (c.mult * c.den),
        numerator: c.mult * c.num,
        denominator: c.mult * c.den,
      },
      {
        label: formatFraction(c.mult + c.num, c.den),
        value: (c.mult + c.num) / c.den,
        numerator: c.mult + c.num,
        denominator: c.den,
      },
      {
        label: formatSimplifiedOrWhole(totalNum + 1, c.den),
        value: (totalNum + 1) / c.den,
        numerator: totalNum + 1,
        denominator: c.den,
      },
      {
        label: formatSimplifiedOrWhole(Math.max(1, totalNum - 1), c.den),
        value: Math.max(1, totalNum - 1) / c.den,
        numerator: Math.max(1, totalNum - 1),
        denominator: c.den,
      },
    ];

    const { options, correctIndex } = buildUniqueOptions(
      { label: correctLabel, value: simp.num / simp.den, numerator: simp.num, denominator: simp.den },
      distractors,
      () => [
        { label: `1/${c.den}`, value: 1 / c.den, numerator: 1, denominator: c.den },
        { label: `${c.num}/${c.den + 1}`, value: c.num / (c.den + 1), numerator: c.num, denominator: c.den + 1 },
        { label: `${c.mult}/${c.den + 2}`, value: c.mult / (c.den + 2), numerator: c.mult, denominator: c.den + 2 },
      ],
      rng
    );

    return {
      id: qId,
      conceptId: 'mul_div_fractions',
      prompt: `Um ferreiro funde ${c.mult} moldes, cada um com ${c.num}/${c.den} de barra de magma. Qual é o resultado simplificado de ${c.mult} × ${c.num}/${c.den}?`,
      options,
      correctIndex,
      hint: `Multiplicar por ${c.mult} equivale a somar ${c.num}/${c.den} repetidamente ${c.mult} vezes (mantendo o denominador ${c.den}!).`,
      explanation: `${c.mult} × ${c.num}/${c.den} = (${c.mult} × ${c.num})/${c.den} = ${totalNum}/${c.den}${
        simp.den !== c.den ? ` = ${correctLabel}` : ''
      }.`,
      visualConfig: {
        visualType: 'bar',
        theme: 'lava_ingot',
        numerator: simp.num,
        denominator: simp.den,
        simplifiedNumerator: simp.num,
        simplifiedDenominator: simp.den,
        multiplicationSpec: {
          kind: 'repeated_addition',
          multiplier: c.mult,
          unitNumerator: c.num,
          unitDenominator: c.den,
          totalNumerator: totalNum,
          totalDenominator: c.den,
          itemLabel: 'Lingote',
        },
      },
    };
  }

  if (mode === 1) {
    // Multiplicação de fração × fração (modelo de área)
    const pairs: readonly [FractionPair, FractionPair][] = [
      [{ num: 2, den: 3 }, { num: 3, den: 4 }],
      [{ num: 1, den: 2 }, { num: 3, den: 4 }],
      [{ num: 2, den: 3 }, { num: 1, den: 2 }],
      [{ num: 3, den: 5 }, { num: 2, den: 3 }],
      [{ num: 3, den: 4 }, { num: 4, den: 5 }],
      [{ num: 1, den: 3 }, { num: 3, den: 5 }],
      [{ num: 2, den: 5 }, { num: 3, den: 4 }],
    ];
    const [a, b] = pickOne(rng, pairs);
    const rawNum = a.num * b.num;
    const rawDen = a.den * b.den;
    const simp = simplifyFraction(rawNum, rawDen);
    const correctLabel = formatSimplifiedOrWhole(simp.num, simp.den);

    const cross1 = simplifyFraction(a.num * b.den, a.den * b.num);
    const sumMistake = simplifyFraction(a.num + b.num, a.den + b.den);

    const distractors: DistractorCandidate[] = [
      {
        label: formatSimplifiedOrWhole(cross1.num, cross1.den),
        value: cross1.num / cross1.den,
        numerator: cross1.num,
        denominator: cross1.den,
      },
      {
        label: formatSimplifiedOrWhole(sumMistake.num, sumMistake.den),
        value: sumMistake.num / sumMistake.den,
        numerator: sumMistake.num,
        denominator: sumMistake.den,
      },
      {
        label: formatFraction(rawNum + 1, rawDen),
        value: (rawNum + 1) / rawDen,
        numerator: rawNum + 1,
        denominator: rawDen,
      },
      {
        label: formatFraction(Math.max(1, rawNum - 1), rawDen),
        value: Math.max(1, rawNum - 1) / rawDen,
        numerator: Math.max(1, rawNum - 1),
        denominator: rawDen,
      },
    ];

    const { options, correctIndex } = buildUniqueOptions(
      { label: correctLabel, value: simp.num / simp.den, numerator: simp.num, denominator: simp.den },
      distractors,
      () => [
        { label: `1/${rawDen}`, value: 1 / rawDen, numerator: 1, denominator: rawDen },
        { label: `${simp.num}/${simp.den + 2}`, value: simp.num / (simp.den + 2), numerator: simp.num, denominator: simp.den + 2 },
        { label: `${Math.min(simp.den - 1, simp.num + 1)}/${simp.den}`, value: Math.min(simp.den - 1, simp.num + 1) / simp.den },
      ],
      rng
    );

    return {
      id: qId,
      conceptId: 'mul_div_fractions',
      prompt: `Calcule o produto simplificado no modelo de área: ${a.num}/${a.den} × ${b.num}/${b.den}`,
      options,
      correctIndex,
      hint: `Multiplique numerador por numerador (${a.num} × ${b.num}) e denominador por denominador (${a.den} × ${b.den}), simplificando ao final.`,
      explanation: `(${a.num} × ${b.num}) / (${a.den} × ${b.den}) = ${rawNum}/${rawDen}${
        simp.den !== rawDen ? `, que simplificando por ${gcd(rawNum, rawDen)} resulta em ${correctLabel}` : ''
      }.`,
      visualConfig: {
        visualType: 'area_grid',
        theme: 'tactical_field',
        numerator: simp.num,
        denominator: simp.den,
        simplifiedNumerator: simp.num,
        simplifiedDenominator: simp.den,
        multiplicationSpec: {
          kind: 'area_grid',
          firstNumerator: a.num,
          firstDenominator: a.den,
          secondNumerator: b.num,
          secondDenominator: b.den,
          widthLabel: 'Largura',
          depthLabel: 'Profundidade',
        },
      },
    };
  }

  // Modo 2: Divisão simples com quociente exato (inteiro ou fração exata)
  const useExactMeasure = randInt(rng, 0, 1) === 0;
  if (useExactMeasure) {
    const exactCases: readonly {
      dNum: number;
      dDen: number;
      vNum: number;
      vDen: number;
      doses: number;
    }[] = [
      { dNum: 1, dDen: 2, vNum: 1, vDen: 4, doses: 2 },
      { dNum: 3, dDen: 4, vNum: 1, vDen: 4, doses: 3 },
      { dNum: 2, dDen: 3, vNum: 1, vDen: 6, doses: 4 },
      { dNum: 4, dDen: 5, vNum: 2, vDen: 5, doses: 2 },
      { dNum: 3, dDen: 4, vNum: 3, vDen: 8, doses: 2 },
      { dNum: 5, dDen: 6, vNum: 1, vDen: 6, doses: 5 },
      { dNum: 4, dDen: 5, vNum: 1, vDen: 5, doses: 4 },
    ];
    const ex = pickOne(rng, exactCases);
    const distractors: DistractorCandidate[] = [
      { label: `${ex.doses + 1}`, value: ex.doses + 1 },
      { label: `${Math.max(1, ex.doses - 1)}`, value: Math.max(1, ex.doses - 1) },
      { label: `1/${ex.doses}`, value: 1 / ex.doses, numerator: 1, denominator: ex.doses },
      { label: `${ex.doses + 2}`, value: ex.doses + 2 },
    ];

    const { options, correctIndex } = buildUniqueOptions(
      { label: `${ex.doses}`, value: ex.doses },
      distractors,
      () => [
        { label: '6', value: 6 },
        { label: '7', value: 7 },
        { label: '8', value: 8 },
      ],
      rng
    );

    return {
      id: qId,
      conceptId: 'mul_div_fractions',
      prompt: `Quantas doses de ${ex.vNum}/${ex.vDen} L cabem num frasco com ${ex.dNum}/${ex.dDen} L? (${ex.dNum}/${ex.dDen} ÷ ${ex.vNum}/${ex.vDen})`,
      options,
      correctIndex,
      hint: `Para dividir ${ex.dNum}/${ex.dDen} por ${ex.vNum}/${ex.vDen}, multiplique pela fração invertida: (${ex.dNum}/${ex.dDen}) × (${ex.vDen}/${ex.vNum}).`,
      explanation: `(${ex.dNum}/${ex.dDen}) ÷ (${ex.vNum}/${ex.vDen}) = (${ex.dNum}/${ex.dDen}) × (${ex.vDen}/${ex.vNum}) = ${ex.dNum * ex.vDen}/${ex.dDen * ex.vNum} = ${ex.doses} doses exatas!`,
      visualConfig: {
        visualType: 'division_measure',
        theme: 'alchemy_flask',
        numerator: ex.dNum,
        denominator: ex.dDen,
        divisionSpec: {
          dividendNumerator: ex.dNum,
          dividendDenominator: ex.dDen,
          divisorNumerator: ex.vNum,
          divisorDenominator: ex.vDen,
          expectedDoses: ex.doses,
          containerLabel: 'Caldeirão Vulcânico',
          doseLabel: 'dose',
        },
      },
    };
  }

  // Divisão com resultado fracionário exato (ex: 3/4 ÷ 1/2 = 3/2)
  const fracDivCases: readonly { a: FractionPair; b: FractionPair }[] = [
    { a: { num: 3, den: 4 }, b: { num: 1, den: 2 } },
    { a: { num: 2, den: 3 }, b: { num: 1, den: 2 } },
    { a: { num: 1, den: 2 }, b: { num: 1, den: 3 } },
    { a: { num: 3, den: 5 }, b: { num: 1, den: 2 } },
    { a: { num: 2, den: 5 }, b: { num: 1, den: 3 } },
  ];
  const fc = pickOne(rng, fracDivCases);
  const resRawNum = fc.a.num * fc.b.den;
  const resRawDen = fc.a.den * fc.b.num;
  const ans = simplifyFraction(resRawNum, resRawDen);
  const multMistake = simplifyFraction(fc.a.num * fc.b.num, fc.a.den * fc.b.den);
  const invMistake = simplifyFraction(ans.den, ans.num);

  const { options, correctIndex } = buildUniqueOptions(
    { label: formatFraction(ans.num, ans.den), value: ans.num / ans.den, numerator: ans.num, denominator: ans.den },
    [
      { label: formatFraction(multMistake.num, multMistake.den), value: multMistake.num / multMistake.den, numerator: multMistake.num, denominator: multMistake.den },
      { label: formatFraction(invMistake.num, invMistake.den), value: invMistake.num / invMistake.den, numerator: invMistake.num, denominator: invMistake.den },
      { label: formatFraction(ans.num + 1, ans.den), value: (ans.num + 1) / ans.den, numerator: ans.num + 1, denominator: ans.den },
      { label: formatFraction(ans.num, ans.den + 1), value: ans.num / (ans.den + 1), numerator: ans.num, denominator: ans.den + 1 },
    ],
    () => [
      { label: '1/4', value: 0.25, numerator: 1, denominator: 4 },
      { label: '5/4', value: 1.25, numerator: 5, denominator: 4 },
      { label: '7/6', value: 7 / 6, numerator: 7, denominator: 6 },
    ],
    rng
  );

  return {
    id: qId,
    conceptId: 'mul_div_fractions',
    prompt: `Qual é o resultado simplificado da divisão ${fc.a.num}/${fc.a.den} ÷ ${fc.b.num}/${fc.b.den}?`,
    options,
    correctIndex,
    hint: `Mantenha ${fc.a.num}/${fc.a.den} e multiplique pelo inverso de ${fc.b.num}/${fc.b.den} (que é ${fc.b.den}/${fc.b.num}).`,
    explanation: `(${fc.a.num}/${fc.a.den}) ÷ (${fc.b.num}/${fc.b.den}) = (${fc.a.num}/${fc.a.den}) × (${fc.b.den}/${fc.b.num}) = ${resRawNum}/${resRawDen}${
      ans.den !== resRawDen ? ` = ${ans.num}/${ans.den}` : ''
    }.`,
    visualConfig: {
      visualType: 'bar',
      theme: 'alchemy_flask',
      numerator: fc.a.num,
      denominator: fc.a.den,
    },
  };
}

// ============================================================================
// GERADOR 5: decimals_percentages (Frações Decimais, Decimais e Percentagens)
// ============================================================================

function generateDecimalsPercentages(rng: () => number, qId: string): GeneratedProceduralQuestion {
  const pool: readonly { num: number; den: number; pct: number; dec: string }[] = [
    { num: 1, den: 2, pct: 50, dec: '0,5' },
    { num: 1, den: 4, pct: 25, dec: '0,25' },
    { num: 3, den: 4, pct: 75, dec: '0,75' },
    { num: 1, den: 5, pct: 20, dec: '0,2' },
    { num: 2, den: 5, pct: 40, dec: '0,4' },
    { num: 3, den: 5, pct: 60, dec: '0,6' },
    { num: 4, den: 5, pct: 80, dec: '0,8' },
    { num: 1, den: 10, pct: 10, dec: '0,1' },
    { num: 3, den: 10, pct: 30, dec: '0,3' },
    { num: 7, den: 10, pct: 70, dec: '0,7' },
    { num: 9, den: 10, pct: 90, dec: '0,9' },
    { num: 9, den: 20, pct: 45, dec: '0,45' },
    { num: 13, den: 20, pct: 65, dec: '0,65' },
    { num: 7, den: 20, pct: 35, dec: '0,35' },
    { num: 3, den: 20, pct: 15, dec: '0,15' },
  ];

  const picked = pickOne(rng, pool);
  const mode = randInt(rng, 0, 2);

  if (mode === 0) {
    // Fração -> Decimal
    const fakeDec1 = formatDecimalPt(picked.num / (picked.den * 10) || 0.05);
    const fakeDec2 = formatDecimalPt((picked.pct + 10 <= 95 ? picked.pct + 10 : picked.pct - 10) / 100);
    const fakeDec3 = `${picked.num},${picked.den}`;

    const { options, correctIndex } = buildUniqueOptions(
      { label: picked.dec, value: picked.pct / 100 },
      [
        { label: fakeDec1, value: 0.05 },
        { label: fakeDec2, value: (picked.pct + 10) / 100 },
        { label: fakeDec3, value: picked.num + picked.den / 10 },
        { label: formatDecimalPt((100 - picked.pct) / 100), value: (100 - picked.pct) / 100 },
      ],
      () => [
        { label: '0,12', value: 0.12 },
        { label: '0,55', value: 0.55 },
        { label: '0,85', value: 0.85 },
      ],
      rng
    );

    return {
      id: qId,
      conceptId: 'decimals_percentages',
      prompt: `Converta a fração ${picked.num}/${picked.den} para a sua forma decimal equivalente:`,
      options,
      correctIndex,
      hint: `Observe quantos quadradinhos estão preenchidos na grelha 10×10 (${picked.pct}/100), ou divida ${picked.num} por ${picked.den}.`,
      explanation: `${picked.num}/${picked.den} equivale a ${picked.pct}/100 na grelha centesimal, que em decimal se escreve ${picked.dec}.`,
      visualConfig: {
        visualType: 'hundredths_grid',
        theme: 'lotus_water_grid',
        numerator: picked.num,
        denominator: picked.den,
        decimalGridSpec: {
          numerator: picked.num,
          denominator: picked.den,
          hideDecimalUntilSolved: true,
          hidePercentUntilSolved: false,
        },
      },
    };
  }

  if (mode === 1) {
    // Fração ou Decimal -> Percentagem
    const askFromDecimal = randInt(rng, 0, 1) === 0;
    const alt1 = picked.pct >= 20 ? picked.pct - 10 : picked.pct + 15;
    const alt2 = picked.pct <= 85 ? picked.pct + 10 : picked.pct - 15;
    const alt3 = 100 - picked.pct === picked.pct ? 40 : 100 - picked.pct;

    const { options, correctIndex } = buildUniqueOptions(
      { label: `${picked.pct}%`, value: picked.pct / 100 },
      [
        { label: `${alt1}%`, value: alt1 / 100 },
        { label: `${alt2}%`, value: alt2 / 100 },
        { label: `${alt3}%`, value: alt3 / 100 },
        { label: `${picked.num}%`, value: picked.num / 100 },
      ],
      () => [
        { label: '12%', value: 0.12 },
        { label: '33%', value: 0.33 },
        { label: '88%', value: 0.88 },
      ],
      rng
    );

    return {
      id: qId,
      conceptId: 'decimals_percentages',
      prompt: askFromDecimal
        ? `Na grelha 10×10, o valor decimal ${picked.dec} corresponde a qual percentagem?`
        : `A fração ${picked.num}/${picked.den} equivale a que percentagem da superfície do lago?`,
      options,
      correctIndex,
      hint: `Percentagem significa "por 100". Multiplique ${picked.dec} por 100 (ou encontre a fração equivalente sobre 100).`,
      explanation: `${picked.num}/${picked.den} = ${picked.dec} = ${picked.pct}/100 = ${picked.pct}%.`,
      visualConfig: {
        visualType: 'hundredths_grid',
        theme: 'lotus_water_grid',
        numerator: picked.num,
        denominator: picked.den,
        decimalGridSpec: {
          numerator: picked.num,
          denominator: picked.den,
          hideDecimalUntilSolved: askFromDecimal,
          hidePercentUntilSolved: true,
        },
      },
    };
  }

  // Modo 2: Percentagem -> Fração irredutível
  const simp = simplifyFraction(picked.num, picked.den);
  const compSimp = simplifyFraction(picked.den - picked.num, picked.den);
  const { options, correctIndex } = buildUniqueOptions(
    { label: formatFraction(simp.num, simp.den), value: simp.num / simp.den, numerator: simp.num, denominator: simp.den },
    [
      { label: formatFraction(compSimp.num, compSimp.den), value: compSimp.num / compSimp.den, numerator: compSimp.num, denominator: compSimp.den },
      { label: formatFraction(Math.min(simp.den - 1, simp.num + 1), simp.den), value: Math.min(simp.den - 1, simp.num + 1) / simp.den },
      { label: formatFraction(simp.num, simp.den + 2), value: simp.num / (simp.den + 2) },
      { label: formatFraction(1, Math.max(2, Math.round(100 / Math.max(10, picked.pct)) + 1)), value: 0.125 },
    ],
    () => [
      { label: '1/8', value: 0.125, numerator: 1, denominator: 8 },
      { label: '5/6', value: 5 / 6, numerator: 5, denominator: 6 },
      { label: '2/7', value: 2 / 7, numerator: 2, denominator: 7 },
    ],
    rng
  );

  return {
    id: qId,
    conceptId: 'decimals_percentages',
    prompt: `Qual fração irredutível representa exatamente ${picked.pct}% (${picked.pct}/100)?`,
    options,
    correctIndex,
    hint: `Escreva ${picked.pct}/100 e divida em cima e embaixo pelo maior divisor comum (${gcd(picked.pct, 100)}).`,
    explanation: `${picked.pct}% = ${picked.pct}/100. Simplificando por ${gcd(picked.pct, 100)}, obtemos ${simp.num}/${simp.den}.`,
    visualConfig: {
      visualType: 'hundredths_grid',
      theme: 'lotus_water_grid',
      numerator: picked.num,
      denominator: picked.den,
      decimalGridSpec: {
        numerator: picked.num,
        denominator: picked.den,
        hideDecimalUntilSolved: false,
        hidePercentUntilSolved: false,
      },
    },
  };
}

// ============================================================================
// GERADOR 6: ratios_probability (Razões Equivalentes e Probabilidade Simples)
// ============================================================================

function generateRatiosProbability(rng: () => number, qId: string): GeneratedProceduralQuestion {
  const isRatio = randInt(rng, 0, 1) === 0;

  if (isRatio) {
    const baseRatios: readonly [number, number][] = [
      [2, 3],
      [3, 4],
      [1, 3],
      [2, 5],
      [3, 5],
      [4, 5],
      [1, 4],
    ];
    const [baseL, baseR] = pickOne(rng, baseRatios);
    const mult = randInt(rng, 2, 4);
    const scaledL = baseL * mult;
    const scaledR = baseR * mult;

    const { options, correctIndex } = buildUniqueOptions(
      { label: `${scaledR}`, value: scaledR },
      [
        { label: `${baseR + (scaledL - baseL)}`, value: baseR + (scaledL - baseL) },
        { label: `${scaledR + baseR}`, value: scaledR + baseR },
        { label: `${Math.max(1, scaledR - mult)}`, value: Math.max(1, scaledR - mult) },
        { label: `${baseR * (mult - 1)}`, value: baseR * (mult - 1) },
      ],
      () => [
        { label: `${scaledR + 2}`, value: scaledR + 2 },
        { label: `${scaledR + 4}`, value: scaledR + 4 },
        { label: `${Math.max(1, scaledR - 1)}`, value: Math.max(1, scaledR - 1) },
      ],
      rng
    );

    return {
      id: qId,
      conceptId: 'ratios_probability',
      prompt: `Para manter o equilíbrio do arco, a razão entre flechas de bambu e penas é ${baseL} : ${baseR}. Na razão equivalente ${scaledL} : ?, qual é o número que falta?`,
      options,
      correctIndex,
      hint: `Descubra por quanto ${baseL} foi multiplicado para virar ${scaledL} (× ${mult}), e multiplique ${baseR} pelo mesmo fator!`,
      explanation: `Como ${baseL} × ${mult} = ${scaledL}, multiplicamos o segundo termo também por ${mult}: ${baseR} × ${mult} = ${scaledR}. A razão equivalente é ${scaledL} : ${scaledR}.`,
      visualConfig: {
        visualType: 'ratio_bars',
        theme: 'samurai_arrows',
        numerator: baseL,
        denominator: baseR,
        ratioSpec: {
          mode: 'scale_up',
          unitKind: 'arrows',
          leftLabel: 'Flechas',
          rightLabel: 'Penas',
          leftColor: '#16a34a',
          rightColor: '#f59e0b',
          baseLeft: baseL,
          baseRight: baseR,
          scaleMultiplier: mult,
          revealRightUnitText: `${scaledR} Penas`,
        },
      },
    };
  }

  // Probabilidade simples em cesto de pérolas (casos favoráveis / total)
  const probCases: readonly {
    favLabel: string;
    favColor: 'pink' | 'gold' | 'ocean';
    other1Label: string;
    other1Color: 'white' | 'black';
    other2Label: string;
    other2Color: 'white' | 'black' | 'gold';
    favCount: number;
    o1Count: number;
    o2Count: number;
  }[] = [
    { favLabel: 'Rosas', favColor: 'pink', other1Label: 'Brancas', other1Color: 'white', other2Label: 'Negras', other2Color: 'black', favCount: 3, o1Count: 4, o2Count: 2 },
    { favLabel: 'Douradas', favColor: 'gold', other1Label: 'Brancas', other1Color: 'white', other2Label: 'Negras', other2Color: 'black', favCount: 4, o1Count: 5, o2Count: 3 },
    { favLabel: 'Azuis', favColor: 'ocean', other1Label: 'Brancas', other1Color: 'white', other2Label: 'Negras', other2Color: 'black', favCount: 2, o1Count: 5, o2Count: 3 },
    { favLabel: 'Rosas', favColor: 'pink', other1Label: 'Brancas', other1Color: 'white', other2Label: 'Negras', other2Color: 'black', favCount: 6, o1Count: 4, o2Count: 2 },
    { favLabel: 'Douradas', favColor: 'gold', other1Label: 'Brancas', other1Color: 'white', other2Label: 'Negras', other2Color: 'black', favCount: 3, o1Count: 3, o2Count: 2 },
    { favLabel: 'Azuis', favColor: 'ocean', other1Label: 'Brancas', other1Color: 'white', other2Label: 'Negras', other2Color: 'black', favCount: 5, o1Count: 3, o2Count: 2 },
  ];
  const pc = pickOne(rng, probCases);
  const total = pc.favCount + pc.o1Count + pc.o2Count;
  const simp = simplifyFraction(pc.favCount, total);
  const willSimplify = simp.den !== total;
  const correctLabel = formatFraction(simp.num, simp.den);

  const nonFav = total - pc.favCount;
  const nonFavSimp = simplifyFraction(nonFav, total);

  const distractors: DistractorCandidate[] = [
    {
      label: formatFraction(pc.favCount, Math.max(1, nonFav)),
      value: pc.favCount / Math.max(1, nonFav),
      numerator: pc.favCount,
      denominator: Math.max(1, nonFav),
    },
    {
      label: formatFraction(nonFavSimp.num, nonFavSimp.den),
      value: nonFavSimp.num / nonFavSimp.den,
      numerator: nonFavSimp.num,
      denominator: nonFavSimp.den,
    },
    {
      label: formatFraction(1, total),
      value: 1 / total,
      numerator: 1,
      denominator: total,
    },
    {
      label: formatFraction(Math.min(simp.den - 1, simp.num + 1), simp.den),
      value: Math.min(simp.den - 1, simp.num + 1) / simp.den,
    },
  ];

  const { options, correctIndex } = buildUniqueOptions(
    { label: correctLabel, value: simp.num / simp.den, numerator: simp.num, denominator: simp.den },
    distractors,
    () => [
      { label: `1/${simp.den + 1}`, value: 1 / (simp.den + 1), numerator: 1, denominator: simp.den + 1 },
      { label: `2/${total + 1}`, value: 2 / (total + 1), numerator: 2, denominator: total + 1 },
      { label: `${pc.o1Count}/${total}`, value: pc.o1Count / total, numerator: pc.o1Count, denominator: total },
    ],
    rng
  );

  return {
    id: qId,
    conceptId: 'ratios_probability',
    prompt: `Num cesto da mergulhadora Shiori há ${pc.favCount} pérolas ${pc.favLabel.toLowerCase()}, ${pc.o1Count} ${pc.other1Label.toLowerCase()} e ${pc.o2Count} ${pc.other2Label.toLowerCase()}. Qual a probabilidade${
      willSimplify ? ' simplificada' : ''
    } de retirar uma pérola ${pc.favLabel.slice(0, -1).toLowerCase()} ao acaso?`,
    options,
    correctIndex,
    hint: `Probabilidade = (casos favoráveis) / (total de pérolas). Aqui temos ${pc.favCount} favoráveis num total de ${total}.${
      willSimplify ? ' Depois simplifique a fração!' : ''
    }`,
    explanation: `Total de pérolas = ${pc.favCount} + ${pc.o1Count} + ${pc.o2Count} = ${total}. Probabilidade = ${pc.favCount}/${total}${
      willSimplify ? ` = ${correctLabel}` : ''
    }.`,
    visualConfig: {
      visualType: 'probability_basket',
      theme: 'ama_pearls',
      numerator: simp.num,
      denominator: simp.den,
      probabilitySpec: {
        containerKind: 'tarai_basket',
        containerTitle: `Tina Tarai (${total} Pérolas)`,
        favorableTitle: `Pérolas ${pc.favLabel}`,
        totalCount: total,
        favorableCount: pc.favCount,
        simplifiedNumerator: simp.num,
        simplifiedDenominator: simp.den,
        groups: [
          { color: pc.favColor, label: pc.favLabel, count: pc.favCount, favorable: true },
          { color: pc.other1Color, label: pc.other1Label, count: pc.o1Count, favorable: false },
          { color: pc.other2Color, label: pc.other2Label, count: pc.o2Count, favorable: false },
        ],
      },
    },
  };
}

// ============================================================================
// GERADOR 7: expressions_word_problems (Expressões e Problemas Multi-Etapas)
// ============================================================================

function generateExpressionsWordProblems(rng: () => number, qId: string): GeneratedProceduralQuestion {
  const isExpression = randInt(rng, 0, 1) === 0;

  if (isExpression) {
    interface ExprTemplate {
      promptExpr: string;
      spec: ExpressionStepsSpec;
      hint: string;
      explanation: string;
    }

    const templates: readonly ExprTemplate[] = [
      {
        promptExpr: '(1/2 + 1/4) - 1/8',
        spec: {
          priorityPosition: 'left',
          outerOperator: '-',
          leftTerm: { label: '1/2', numerator: 1, denominator: 2, liquidColor: 'cyan' },
          rightTerm: { label: '1/8', numerator: 1, denominator: 8, liquidColor: 'mango' },
          priorityGroup: {
            expressionText: '1/2 + 1/4',
            innerOperator: '+',
            firstTerm: { label: '1/2', numerator: 1, denominator: 2, liquidColor: 'cyan' },
            secondTerm: { label: '1/4', numerator: 1, denominator: 4, liquidColor: 'cyan' },
            step1ResultLabel: '3/4',
            step1ResultNumerator: 3,
            step1ResultDenominator: 4,
          },
          step2ExpressionLabel: '3/4 - 1/8 = 6/8 - 1/8',
          finalResultLabel: '5/8',
          finalNumerator: 5,
          finalDenominator: 8,
        },
        hint: 'Resolva os parênteses primeiro: 1/2 + 1/4 = 2/4 + 1/4 = 3/4. Depois subtraia 1/8!',
        explanation: '1º passo: (1/2 + 1/4) = 3/4 = 6/8. 2º passo: 6/8 - 1/8 = 5/8.',
      },
      {
        promptExpr: '1/2 + 2 × 1/4',
        spec: {
          priorityPosition: 'right',
          outerOperator: '+',
          leftTerm: { label: '1/2', numerator: 1, denominator: 2, liquidColor: 'cyan' },
          rightTerm: { label: '1/4', numerator: 1, denominator: 4, liquidColor: 'mango' },
          priorityGroup: {
            expressionText: '2 × 1/4',
            innerOperator: '×',
            firstTerm: { label: '2', numerator: 2, denominator: 1, liquidColor: 'mango' },
            secondTerm: { label: '1/4', numerator: 1, denominator: 4, liquidColor: 'mango' },
            step1ResultLabel: '1/2',
            step1ResultNumerator: 1,
            step1ResultDenominator: 2,
          },
          step2ExpressionLabel: '1/2 + 1/2',
          finalResultLabel: '1',
          finalNumerator: 1,
          finalDenominator: 1,
        },
        hint: 'A multiplicação tem prioridade sobre a adição! Calcule 2 × 1/4 primeiro.',
        explanation: '1º passo: 2 × 1/4 = 2/4 = 1/2. 2º passo: 1/2 + 1/2 = 2/2 = 1 inteiro.',
      },
      {
        promptExpr: '3/4 - 2 × 1/8',
        spec: {
          priorityPosition: 'right',
          outerOperator: '-',
          leftTerm: { label: '3/4', numerator: 3, denominator: 4, liquidColor: 'cyan' },
          rightTerm: { label: '1/8', numerator: 1, denominator: 8, liquidColor: 'mango' },
          priorityGroup: {
            expressionText: '2 × 1/8',
            innerOperator: '×',
            firstTerm: { label: '2', numerator: 2, denominator: 1, liquidColor: 'mango' },
            secondTerm: { label: '1/8', numerator: 1, denominator: 8, liquidColor: 'mango' },
            step1ResultLabel: '1/4',
            step1ResultNumerator: 1,
            step1ResultDenominator: 4,
          },
          step2ExpressionLabel: '3/4 - 1/4 = 2/4',
          finalResultLabel: '1/2',
          finalNumerator: 1,
          finalDenominator: 2,
        },
        hint: 'Multiplique 2 × 1/8 = 2/8 = 1/4 antes de subtrair de 3/4!',
        explanation: '1º passo: 2 × 1/8 = 2/8 = 1/4. 2º passo: 3/4 - 1/4 = 2/4 = 1/2.',
      },
      {
        promptExpr: '(2/3 + 1/6) - 1/3',
        spec: {
          priorityPosition: 'left',
          outerOperator: '-',
          leftTerm: { label: '2/3', numerator: 2, denominator: 3, liquidColor: 'cyan' },
          rightTerm: { label: '1/3', numerator: 1, denominator: 3, liquidColor: 'mango' },
          priorityGroup: {
            expressionText: '2/3 + 1/6',
            innerOperator: '+',
            firstTerm: { label: '2/3', numerator: 2, denominator: 3, liquidColor: 'cyan' },
            secondTerm: { label: '1/6', numerator: 1, denominator: 6, liquidColor: 'cyan' },
            step1ResultLabel: '5/6',
            step1ResultNumerator: 5,
            step1ResultDenominator: 6,
          },
          step2ExpressionLabel: '5/6 - 2/6 = 3/6',
          finalResultLabel: '1/2',
          finalNumerator: 1,
          finalDenominator: 2,
        },
        hint: 'Nos parênteses: 2/3 = 4/6, então 4/6 + 1/6 = 5/6. Depois subtraia 1/3 (= 2/6).',
        explanation: '1º passo: (2/3 + 1/6) = 4/6 + 1/6 = 5/6. 2º passo: 5/6 - 2/6 = 3/6 = 1/2.',
      },
      {
        promptExpr: '(3/4 - 1/2) + 1/8',
        spec: {
          priorityPosition: 'left',
          outerOperator: '+',
          leftTerm: { label: '3/4', numerator: 3, denominator: 4, liquidColor: 'cyan' },
          rightTerm: { label: '1/8', numerator: 1, denominator: 8, liquidColor: 'mango' },
          priorityGroup: {
            expressionText: '3/4 - 1/2',
            innerOperator: '-',
            firstTerm: { label: '3/4', numerator: 3, denominator: 4, liquidColor: 'cyan' },
            secondTerm: { label: '1/2', numerator: 1, denominator: 2, liquidColor: 'cyan' },
            step1ResultLabel: '1/4',
            step1ResultNumerator: 1,
            step1ResultDenominator: 4,
          },
          step2ExpressionLabel: '1/4 + 1/8 = 2/8 + 1/8',
          finalResultLabel: '3/8',
          finalNumerator: 3,
          finalDenominator: 8,
        },
        hint: 'Primeiro calcule 3/4 - 1/2 = 3/4 - 2/4 = 1/4. Depois converta 1/4 em 2/8 e some 1/8.',
        explanation: '1º passo: (3/4 - 1/2) = 1/4 = 2/8. 2º passo: 2/8 + 1/8 = 3/8.',
      },
      {
        promptExpr: '1/6 + 2 × 1/3',
        spec: {
          priorityPosition: 'right',
          outerOperator: '+',
          leftTerm: { label: '1/6', numerator: 1, denominator: 6, liquidColor: 'cyan' },
          rightTerm: { label: '1/3', numerator: 1, denominator: 3, liquidColor: 'mango' },
          priorityGroup: {
            expressionText: '2 × 1/3',
            innerOperator: '×',
            firstTerm: { label: '2', numerator: 2, denominator: 1, liquidColor: 'mango' },
            secondTerm: { label: '1/3', numerator: 1, denominator: 3, liquidColor: 'mango' },
            step1ResultLabel: '2/3',
            step1ResultNumerator: 2,
            step1ResultDenominator: 3,
          },
          step2ExpressionLabel: '1/6 + 4/6',
          finalResultLabel: '5/6',
          finalNumerator: 5,
          finalDenominator: 6,
        },
        hint: 'Resolva a multiplicação primeiro: 2 × 1/3 = 2/3 = 4/6. Só então some com 1/6!',
        explanation: '1º passo: 2 × 1/3 = 2/3 = 4/6. 2º passo: 1/6 + 4/6 = 5/6.',
      },
    ];

    const tpl = pickOne(rng, templates);
    const ansNum = tpl.spec.finalNumerator;
    const ansDen = tpl.spec.finalDenominator;
    const ansLabel = tpl.spec.finalResultLabel;

    const { options, correctIndex } = buildUniqueOptions(
      { label: ansLabel, value: ansNum / ansDen, numerator: ansNum, denominator: ansDen },
      [
        { label: '1/4', value: 0.25, numerator: 1, denominator: 4 },
        { label: '3/4', value: 0.75, numerator: 3, denominator: 4 },
        { label: '7/8', value: 0.875, numerator: 7, denominator: 8 },
        { label: '1/8', value: 0.125, numerator: 1, denominator: 8 },
        { label: '2/3', value: 2 / 3, numerator: 2, denominator: 3 },
      ],
      () => [
        { label: '1/3', value: 1 / 3, numerator: 1, denominator: 3 },
        { label: '5/12', value: 5 / 12, numerator: 5, denominator: 12 },
        { label: '7/12', value: 7 / 12, numerator: 7, denominator: 12 },
      ],
      rng
    );

    return {
      id: qId,
      conceptId: 'expressions_word_problems',
      prompt: `Respetando a ordem das operações, qual é o valor simplificado da expressão: ${tpl.promptExpr}?`,
      options,
      correctIndex,
      hint: tpl.hint,
      explanation: tpl.explanation,
      visualConfig: {
        visualType: 'expression_steps',
        theme: 'tropical_elixir',
        numerator: ansNum,
        denominator: ansDen,
        expressionSpec: tpl.spec,
      },
    };
  }

  // Problemas de duas etapas (Bar Model) com divisão inteira sem resto
  interface WordProblemCase {
    totalValue: number;
    unitLabel: string;
    contextName: string;
    step1Num: number;
    step1Den: number;
    step2Num: number;
    step2Den: number;
  }

  const problemCases: readonly WordProblemCase[] = [
    { totalValue: 24, unitLabel: 'litros', contextName: 'água de coco', step1Num: 1, step1Den: 3, step2Num: 1, step2Den: 4 }, // 24 - 8 = 16; 1/4 de 16 = 4; sobra 12
    { totalValue: 30, unitLabel: 'km', contextName: 'trilha da maratona', step1Num: 2, step1Den: 5, step2Num: 1, step2Den: 3 }, // 30 - 12 = 18; 1/3 de 18 = 6; sobra 12
    { totalValue: 36, unitLabel: 'cocos', contextName: 'cesto de colheita', step1Num: 1, step1Den: 4, step2Num: 1, step2Den: 3 }, // 36 - 9 = 27; 1/3 de 27 = 9; sobra 18
    { totalValue: 40, unitLabel: 'flores', contextName: 'jardim de hibisco', step1Num: 1, step1Den: 4, step2Num: 2, step2Den: 5 }, // 40 - 10 = 30; 2/5 de 30 = 12; sobra 18
    { totalValue: 45, unitLabel: 'metros', contextName: 'corda de bambu', step1Num: 1, step1Den: 3, step2Num: 2, step2Den: 5 }, // 45 - 15 = 30; 2/5 de 30 = 12; sobra 18
    { totalValue: 20, unitLabel: 'tochas', contextName: 'passeio costeiro', step1Num: 2, step1Den: 5, step2Num: 1, step2Den: 4 }, // 20 - 8 = 12; 1/4 de 12 = 3; sobra 9
  ];

  const wp = pickOne(rng, problemCases);
  const step1Used = Math.round((wp.totalValue * wp.step1Num) / wp.step1Den);
  const remainderAfterStep1 = wp.totalValue - step1Used;
  const step2Used = Math.round((remainderAfterStep1 * wp.step2Num) / wp.step2Den);
  const finalRemaining = remainderAfterStep1 - step2Used;

  const naiveWholeFraction = Math.round((wp.totalValue * wp.step2Num) / wp.step2Den);
  const naiveDirectSub = Math.max(1, wp.totalValue - step1Used - naiveWholeFraction);

  const { options, correctIndex } = buildUniqueOptions(
    { label: `${finalRemaining} ${wp.unitLabel}`, value: finalRemaining },
    [
      { label: `${remainderAfterStep1} ${wp.unitLabel}`, value: remainderAfterStep1 },
      { label: `${step2Used} ${wp.unitLabel}`, value: step2Used },
      { label: `${naiveDirectSub} ${wp.unitLabel}`, value: naiveDirectSub },
      { label: `${finalRemaining + 4} ${wp.unitLabel}`, value: finalRemaining + 4 },
    ],
    () => [
      { label: `${finalRemaining + 2} ${wp.unitLabel}`, value: finalRemaining + 2 },
      { label: `${Math.max(1, finalRemaining - 3)} ${wp.unitLabel}`, value: Math.max(1, finalRemaining - 3) },
      { label: `${finalRemaining + 6} ${wp.unitLabel}`, value: finalRemaining + 6 },
    ],
    rng
  );

  return {
    id: qId,
    conceptId: 'expressions_word_problems',
    prompt: `De um total de ${wp.totalValue} ${wp.unitLabel} (${wp.contextName}), usou-se ${wp.step1Num}/${wp.step1Den} na 1ª etapa e ${wp.step2Num}/${wp.step2Den} DO RESTANTE na 2ª etapa. Quantos ${wp.unitLabel} sobraram no fim?`,
    options,
    correctIndex,
    hint: `1º passo: calcule ${wp.step1Num}/${wp.step1Den} de ${wp.totalValue} (= ${step1Used}) para achar o restante (${remainderAfterStep1}). Depois calcule ${wp.step2Num}/${wp.step2Den} desse restante!`,
    explanation: `1ª etapa: ${wp.step1Num}/${wp.step1Den} de ${wp.totalValue} = ${step1Used}, restando ${remainderAfterStep1}. 2ª etapa: ${wp.step2Num}/${wp.step2Den} de ${remainderAfterStep1} = ${step2Used}. Sobra final: ${remainderAfterStep1} - ${step2Used} = ${finalRemaining} ${wp.unitLabel}.`,
    visualConfig: {
      visualType: 'bar_model',
      theme: 'banyan_bar_model',
      numerator: finalRemaining,
      denominator: wp.totalValue,
      barModelSpec: {
        mode: 'fraction_of_remainder',
        totalValue: wp.totalValue,
        unitLabel: wp.unitLabel,
        barTitle: `Modelo de Barras · Total ${wp.totalValue} ${wp.unitLabel}`,
        step1FractionLabel: `${wp.step1Num}/${wp.step1Den}`,
        step1Numerator: wp.step1Num,
        step1Denominator: wp.step1Den,
        step1UsedValue: step1Used,
        step1Note: `1ª Etapa (${step1Used} ${wp.unitLabel})`,
        remainderValue: remainderAfterStep1,
        step2SubdivideDenominator: wp.step2Den,
        step2SubdivideNumerator: wp.step2Num,
        step2Label: `2ª Etapa: ${wp.step2Num}/${wp.step2Den} do restante (${step2Used})`,
        targetValue: finalRemaining,
        targetAnswerLabel: `${finalRemaining} ${wp.unitLabel}`,
      },
    },
  };
}

// ============================================================================
// API PÚBLICA DO GERADOR PROCEDURAL
// ============================================================================

const CONCEPT_META_FOR_CHALLENGE: Record<
  ConceptCategoryId,
  { biome: BiomeType; biomeLabel: string; title: string; villagerName: string }
> = {
  part_whole_equiv: {
    biome: 'BAMBU',
    biomeLabel: 'Floresta de Bambu',
    title: 'Treino: Equivalência e Comparação',
    villagerName: 'Sora (Treino Focado)',
  },
  improper_simplification: {
    biome: 'CIDADE_SKATE',
    biomeLabel: 'Cidade Tanooki',
    title: 'Treino: Impróprias e Simplificação',
    villagerName: 'Kenta (Treino Focado)',
  },
  add_sub_diff_denom: {
    biome: 'NEVE',
    biomeLabel: 'Montanha Nevada',
    title: 'Treino: Adição e Subtração',
    villagerName: 'Nori (Treino Focado)',
  },
  mul_div_fractions: {
    biome: 'LAVA',
    biomeLabel: 'Campo de Lava',
    title: 'Treino: Multiplicação e Divisão',
    villagerName: 'Homura (Treino Focado)',
  },
  decimals_percentages: {
    biome: 'PALACIO_AGUA',
    biomeLabel: 'Lago de Lótus',
    title: 'Treino: Decimais e Percentagens',
    villagerName: 'Hinata (Treino Focado)',
  },
  ratios_probability: {
    biome: 'LAGO_LOTUS',
    biomeLabel: 'Praia do Arqueiro',
    title: 'Treino: Razões e Probabilidade',
    villagerName: 'Shiori (Treino Focado)',
  },
  expressions_word_problems: {
    biome: 'DESERTO',
    biomeLabel: 'Costa Tropical',
    title: 'Treino: Expressões e Problemas',
    villagerName: 'Kaito (Treino Focado)',
  },
};

export function generateProceduralQuestion(
  conceptId: ConceptCategoryId,
  seed?: number
): GeneratedProceduralQuestion {
  const rng = createRng(seed);
  const qId = `proc_${conceptId}_${typeof seed === 'number' ? Math.floor(seed) : Date.now()}_${Math.floor(rng() * 9999)}`;

  switch (conceptId) {
    case 'part_whole_equiv':
      return generatePartWholeEquiv(rng, qId);
    case 'improper_simplification':
      return generateImproperSimplification(rng, qId);
    case 'add_sub_diff_denom':
      return generateAddSubDiffDenom(rng, qId);
    case 'mul_div_fractions':
      return generateMulDivFractions(rng, qId);
    case 'decimals_percentages':
      return generateDecimalsPercentages(rng, qId);
    case 'ratios_probability':
      return generateRatiosProbability(rng, qId);
    case 'expressions_word_problems':
    default:
      return generateExpressionsWordProblems(rng, qId);
  }
}

export function generateProceduralSeries(
  conceptId: ConceptCategoryId,
  count: number,
  baseSeed?: number
): GeneratedProceduralQuestion[] {
  const safeCount = Math.max(1, Math.min(20, Math.round(count)));
  const seenPrompts = new Set<string>();
  const results: GeneratedProceduralQuestion[] = [];
  const rootSeed =
    typeof baseSeed === 'number' && Number.isFinite(baseSeed)
      ? Math.floor(baseSeed)
      : Date.now();

  for (let i = 0; i < safeCount; i++) {
    let candidate = generateProceduralQuestion(conceptId, rootSeed + i * 7919);
    let salt = 1;
    while (seenPrompts.has(candidate.prompt) && salt <= 12) {
      candidate = generateProceduralQuestion(conceptId, rootSeed + i * 7919 + salt * 104729);
      salt++;
    }
    seenPrompts.add(candidate.prompt);
    results.push(candidate);
  }

  return results;
}

export function proceduralQuestionToChallenge(
  generated: GeneratedProceduralQuestion,
  stepLabel?: string
): FractionChallenge {
  const meta = CONCEPT_META_FOR_CHALLENGE[generated.conceptId];
  const v = generated.visualConfig;

  return {
    id: generated.id,
    villagerId: `drill_${generated.conceptId}`,
    villagerName: meta.villagerName,
    biome: meta.biome,
    biomeLabel: meta.biomeLabel,
    trophyId: `drill_${generated.conceptId}`,
    trophyName: 'Série de Treino Focado',
    kind: 'CHALLENGE',
    title: stepLabel ? `${meta.title} (${stepLabel})` : meta.title,
    question: generated.prompt,
    visualType: v.visualType,
    theme: v.theme,
    numerator: v.numerator,
    denominator: v.denominator,
    simplifiedNumerator: v.simplifiedNumerator,
    simplifiedDenominator: v.simplifiedDenominator,
    answerMode: 'options',
    options: generated.options,
    hint: generated.hint,
    explanation: generated.explanation,
    operationSpec: v.operationSpec,
    multiplicationSpec: v.multiplicationSpec,
    divisionSpec: v.divisionSpec,
    decimalGridSpec: v.decimalGridSpec,
    ratioSpec: v.ratioSpec,
    probabilitySpec: v.probabilitySpec,
    expressionSpec: v.expressionSpec,
    barModelSpec: v.barModelSpec,
    steps: [
      {
        stepTitle: stepLabel,
        question: generated.prompt,
        visualType: v.visualType,
        theme: v.theme,
        numerator: v.numerator,
        denominator: v.denominator,
        simplifiedNumerator: v.simplifiedNumerator,
        simplifiedDenominator: v.simplifiedDenominator,
        answerMode: 'options',
        optionVisualMode: 'text',
        secondaryVisual: v.secondaryVisual,
        operationSpec: v.operationSpec,
        multiplicationSpec: v.multiplicationSpec,
        divisionSpec: v.divisionSpec,
        decimalGridSpec: v.decimalGridSpec,
        ratioSpec: v.ratioSpec,
        probabilitySpec: v.probabilitySpec,
        expressionSpec: v.expressionSpec,
        barModelSpec: v.barModelSpec,
        options: generated.options,
        hint: generated.hint,
        explanation: generated.explanation,
      },
    ],
  };
}
