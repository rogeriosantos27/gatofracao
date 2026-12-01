/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type TimeAttackMode = 'CLASSIC_60S' | 'DAILY_15';

export type TimeAttackQuestionType =
  | 'visual_id'
  | 'equivalence'
  | 'comparison'
  | 'add_sub_quantity';

export type TimeAttackVisualSpec =
  | {
      kind: 'fraction';
      model: 'bar' | 'circle';
      num: number;
      den: number;
      accentColor?: string;
    }
  | {
      kind: 'equivalence_target';
      num: number;
      den: number;
    }
  | {
      kind: 'comparison_pair';
      leftNum: number;
      leftDen: number;
      rightNum: number;
      rightDen: number;
    }
  | {
      kind: 'operation_bar';
      numA: number;
      numB: number;
      den: number;
      op: '+' | '-';
    }
  | {
      kind: 'quantity_set';
      num: number;
      den: number;
      totalItems: number;
    };

export interface TimeAttackQuestion {
  id: string;
  dedupeKey: string;
  type: TimeAttackQuestionType;
  prompt: string;
  inputKind: 'CHOICES_4' | 'COMPARE_3';
  options: string[];
  correctIndex: number;
  basePoints: number;
  explanation: string;
  visual: TimeAttackVisualSpec;
}

export interface TimeAttackAttemptRecord {
  questionType: TimeAttackQuestionType;
  isCorrect: boolean;
}

export interface TimeAttackCategoryBreakdown {
  type: TimeAttackQuestionType;
  label: string;
  attempts: number;
  hits: number;
  accuracyPct: number;
}

export interface TimeAttackRunSummary {
  score: number;
  totalHits: number;
  totalAnswered: number;
  accuracyPct: number;
  maxCombo: number;
  elapsedMs: number;
  breakdown: TimeAttackCategoryBreakdown[];
}

export const CLASSIC_DURATION_SEC = 60;
export const DAILY_QUESTION_COUNT = 15;
export const COMBO_TIME_BONUS_INTERVAL = 5;
export const COMBO_TIME_BONUS_SEC = 3;
export const FEEDBACK_PAUSE_MS = 900;

export const TIME_ATTACK_TYPE_LABELS: Record<TimeAttackQuestionType, string> = {
  visual_id: 'Identificação Visual',
  equivalence: 'Equivalência Relâmpago',
  comparison: 'Comparação Direta',
  add_sub_quantity: 'Soma, Subtração & Quantidade',
};

const ALL_TYPES: readonly TimeAttackQuestionType[] = [
  'visual_id',
  'equivalence',
  'comparison',
  'add_sub_quantity',
];

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x === 0 ? 1 : x;
}

function reducedValueKey(num: number, den: number): string {
  const g = gcd(num, den);
  return `${Math.round(num / g)}/${Math.round(den / g)}`;
}

function shuffleWithRng<T>(items: readonly T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function pickRandom<T>(items: readonly T[], rng: () => number): T {
  const idx = Math.min(items.length - 1, Math.max(0, Math.floor(rng() * items.length)));
  return items[idx];
}

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * PRNG determinístico (FNV-1a 32-bit -> Mulberry32) para o Desafio Diário.
 */
export function createSeededRng(seedStr: string): () => number {
  let hash = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    hash ^= seedStr.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  let state = hash >>> 0;
  if (state === 0) state = 0x6d2b79f5;

  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getComboMultiplier(combo: number): number {
  if (combo >= 10) return 3;
  if (combo >= 6) return 2;
  if (combo >= 3) return 1.5;
  return 1;
}

export function isTimeBonusCombo(combo: number): boolean {
  return combo > 0 && combo % COMBO_TIME_BONUS_INTERVAL === 0;
}

export function computeQuestionPoints(basePoints: number, comboAfterHit: number): number {
  return Math.round(basePoints * getComboMultiplier(comboAfterHit));
}

function buildVisualIdQuestion(
  questionIndex: number,
  rng: () => number
): TimeAttackQuestion {
  const pairs: readonly [number, number][] = [
    [1, 2],
    [1, 3],
    [2, 3],
    [1, 4],
    [3, 4],
    [1, 5],
    [2, 5],
    [3, 5],
    [4, 5],
    [1, 6],
    [5, 6],
    [1, 8],
    [3, 8],
    [5, 8],
    [7, 8],
    [2, 4],
    [2, 6],
    [4, 6],
  ];
  const [num, den] = pickRandom(pairs, rng);
  const model: 'bar' | 'circle' = rng() < 0.5 ? 'bar' : 'circle';
  const correctLabel = `${num}/${den}`;
  const correctValueKey = reducedValueKey(num, den);

  const usedLabels = new Set<string>([correctLabel]);
  const usedValues = new Set<string>([correctValueKey]);
  const distractors: string[] = [];

  const candidatePairs: [number, number][] = [
    [Math.max(1, den - num), den],
    [Math.min(den - 1, num + 1), den],
    [Math.max(1, num - 1), den],
    [num, den + 1],
    [num, Math.max(2, den - 1)],
    [den - num === 0 ? 1 : den - num, den + 2],
  ];

  for (const [cn, cd] of candidatePairs) {
    if (distractors.length >= 3) break;
    if (cn < 1 || cd < 2 || cn >= cd) continue;
    const label = `${cn}/${cd}`;
    const vKey = reducedValueKey(cn, cd);
    if (!usedLabels.has(label) && !usedValues.has(vKey)) {
      usedLabels.add(label);
      usedValues.add(vKey);
      distractors.push(label);
    }
  }

  // Garante sempre 3 distratores distintos e não-equivalentes
  for (let d = 2; d <= 9 && distractors.length < 3; d++) {
    for (let n = 1; n < d && distractors.length < 3; n++) {
      const label = `${n}/${d}`;
      const vKey = reducedValueKey(n, d);
      if (!usedLabels.has(label) && !usedValues.has(vKey)) {
        usedLabels.add(label);
        usedValues.add(vKey);
        distractors.push(label);
      }
    }
  }

  const options = shuffleWithRng([correctLabel, ...distractors.slice(0, 3)], rng);
  const correctIndex = options.indexOf(correctLabel);

  return {
    id: `ta_vis_${questionIndex}_${num}_${den}_${model}`,
    dedupeKey: `vis:${num}/${den}:${model}`,
    type: 'visual_id',
    prompt: 'Qual fração está representada na figura?',
    inputKind: 'CHOICES_4',
    options,
    correctIndex,
    basePoints: 100,
    explanation: `Há ${num} ${num === 1 ? 'parte pintada' : 'partes pintadas'} em ${den} partes iguais (${num}/${den}).`,
    visual: {
      kind: 'fraction',
      model,
      num,
      den,
    },
  };
}

function buildEquivalenceQuestion(
  questionIndex: number,
  rng: () => number
): TimeAttackQuestion {
  const bases: readonly [number, number][] = [
    [1, 2],
    [1, 3],
    [2, 3],
    [1, 4],
    [3, 4],
    [1, 5],
    [2, 5],
    [3, 5],
    [4, 5],
    [1, 6],
    [5, 6],
  ];
  const [baseNum, baseDen] = pickRandom(bases, rng);
  const factor = pickRandom(baseDen <= 4 ? [2, 3, 4] : [2, 3], rng);
  const targetEqNum = baseNum * factor;
  const targetEqDen = baseDen * factor;
  const correctLabel = `${targetEqNum}/${targetEqDen}`;
  const correctValueKey = reducedValueKey(baseNum, baseDen);

  const usedLabels = new Set<string>([correctLabel, `${baseNum}/${baseDen}`]);
  const usedValues = new Set<string>([correctValueKey]);
  const distractors: string[] = [];

  const candidatePairs: [number, number][] = [
    [targetEqNum + 1, targetEqDen],
    [Math.max(1, targetEqNum - 1), targetEqDen],
    [targetEqNum, targetEqDen + 1],
    [baseNum * factor + 1, baseDen * factor + 1],
    [baseNum + factor, baseDen + factor],
    [Math.max(1, targetEqNum - 1), targetEqDen + 2],
  ];

  for (const [cn, cd] of candidatePairs) {
    if (distractors.length >= 3) break;
    if (cn < 1 || cd < 2 || cn >= cd) continue;
    const label = `${cn}/${cd}`;
    const vKey = reducedValueKey(cn, cd);
    if (!usedLabels.has(label) && !usedValues.has(vKey)) {
      usedLabels.add(label);
      usedValues.add(vKey);
      distractors.push(label);
    }
  }

  for (let d = 3; d <= 18 && distractors.length < 3; d++) {
    for (let n = 1; n < d && distractors.length < 3; n++) {
      const label = `${n}/${d}`;
      const vKey = reducedValueKey(n, d);
      if (!usedLabels.has(label) && !usedValues.has(vKey)) {
        usedLabels.add(label);
        usedValues.add(vKey);
        distractors.push(label);
      }
    }
  }

  const options = shuffleWithRng([correctLabel, ...distractors.slice(0, 3)], rng);
  const correctIndex = options.indexOf(correctLabel);

  return {
    id: `ta_eq_${questionIndex}_${baseNum}_${baseDen}_${factor}`,
    dedupeKey: `eq:${baseNum}/${baseDen}x${factor}`,
    type: 'equivalence',
    prompt: `Qual fração equivale a ${baseNum}/${baseDen}?`,
    inputKind: 'CHOICES_4',
    options,
    correctIndex,
    basePoints: 110,
    explanation: `Multiplicando numerador e denominador por ${factor}: ${baseNum}/${baseDen} = ${correctLabel}.`,
    visual: {
      kind: 'equivalence_target',
      num: baseNum,
      den: baseDen,
    },
  };
}

function buildComparisonQuestion(
  questionIndex: number,
  rng: () => number
): TimeAttackQuestion {
  const pool: readonly [number, number][] = [
    [1, 2],
    [1, 3],
    [2, 3],
    [1, 4],
    [2, 4],
    [3, 4],
    [2, 5],
    [3, 5],
    [4, 5],
    [2, 6],
    [3, 6],
    [4, 6],
    [5, 6],
    [3, 8],
    [4, 8],
    [5, 8],
    [6, 8],
    [7, 8],
  ];

  let left = pickRandom(pool, rng);
  let right = pickRandom(pool, rng);

  // ~25% de chance de gerar um par equivalente com denominadores diferentes
  if (rng() < 0.25) {
    const eqBases: readonly [number, number][] = [
      [1, 2],
      [1, 3],
      [2, 3],
      [1, 4],
      [3, 4],
    ];
    const [bn, bd] = pickRandom(eqBases, rng);
    const f1 = rng() < 0.5 ? 1 : 2;
    const f2 = f1 === 1 ? (rng() < 0.5 ? 2 : 3) : 3;
    left = rng() < 0.5 ? [bn * f1, bd * f1] : [bn * f2, bd * f2];
    right = left[0] === bn * f1 ? [bn * f2, bd * f2] : [bn * f1, bd * f1];
  } else {
    let guard = 0;
    while (left[0] === right[0] && left[1] === right[1] && guard < 12) {
      right = pickRandom(pool, rng);
      guard++;
    }
    if (left[0] === right[0] && left[1] === right[1]) {
      right = left[0] > 1 ? [left[0] - 1, left[1]] : [left[0] + 1, left[1] + 1];
    }
  }

  const [ln, ld] = left;
  const [rn, rd] = right;
  const crossLeft = ln * rd;
  const crossRight = rn * ld;

  let correctSymbol: '<' | '=' | '>' = '=';
  if (crossLeft < crossRight) correctSymbol = '<';
  else if (crossLeft > crossRight) correctSymbol = '>';

  const options = ['<', '=', '>'];
  const correctIndex = options.indexOf(correctSymbol);

  const explanation =
    correctSymbol === '='
      ? `${ln}/${ld} e ${rn}/${rd} representam exatamente a mesma quantidade!`
      : `${ln}/${ld} ${correctSymbol} ${rn}/${rd} (produto cruzado: ${crossLeft} ${correctSymbol} ${crossRight}).`;

  return {
    id: `ta_cmp_${questionIndex}_${ln}_${ld}_${rn}_${rd}`,
    dedupeKey: `cmp:${ln}/${ld}:${rn}/${rd}`,
    type: 'comparison',
    prompt: `Compare as frações: ${ln}/${ld}  ?  ${rn}/${rd}`,
    inputKind: 'COMPARE_3',
    options,
    correctIndex,
    basePoints: 105,
    explanation,
    visual: {
      kind: 'comparison_pair',
      leftNum: ln,
      leftDen: ld,
      rightNum: rn,
      rightDen: rd,
    },
  };
}

function buildSameDenomOperationQuestion(
  questionIndex: number,
  rng: () => number
): TimeAttackQuestion {
  const den = pickRandom([4, 5, 6, 8], rng);
  const isAdd = rng() < 0.55;

  let numA: number;
  let numB: number;
  let resultNum: number;
  let op: '+' | '-';

  if (isAdd) {
    op = '+';
    numA = 1 + Math.floor(rng() * (den - 1));
    const maxB = Math.max(1, den - numA);
    numB = 1 + Math.floor(rng() * maxB);
    resultNum = numA + numB;
  } else {
    op = '-';
    numA = 2 + Math.floor(rng() * (den - 1));
    numB = 1 + Math.floor(rng() * (numA - 1));
    resultNum = numA - numB;
  }

  const correctLabel = `${resultNum}/${den}`;
  const correctValueKey = reducedValueKey(resultNum, den);
  const usedLabels = new Set<string>([correctLabel]);
  const usedValues = new Set<string>([correctValueKey]);
  const distractors: string[] = [];

  const candidates: [number, number][] = [
    [resultNum + 1, den],
    [Math.max(1, resultNum - 1), den],
    [op === '+' ? numA + numB : Math.max(1, numA - numB + 1), den * 2],
    [Math.max(1, numA + (op === '+' ? 2 : -2)), den],
    [resultNum, den + 1],
    [Math.max(1, resultNum), Math.max(2, den - 1)],
  ];

  for (const [cn, cd] of candidates) {
    if (distractors.length >= 3) break;
    if (cn < 1 || cd < 2 || cn > cd) continue;
    const label = `${cn}/${cd}`;
    const vKey = reducedValueKey(cn, cd);
    if (!usedLabels.has(label) && !usedValues.has(vKey)) {
      usedLabels.add(label);
      usedValues.add(vKey);
      distractors.push(label);
    }
  }

  for (let d = 2; d <= 10 && distractors.length < 3; d++) {
    for (let n = 1; n <= d && distractors.length < 3; n++) {
      const label = `${n}/${d}`;
      const vKey = reducedValueKey(n, d);
      if (!usedLabels.has(label) && !usedValues.has(vKey)) {
        usedLabels.add(label);
        usedValues.add(vKey);
        distractors.push(label);
      }
    }
  }

  const options = shuffleWithRng([correctLabel, ...distractors.slice(0, 3)], rng);
  const correctIndex = options.indexOf(correctLabel);

  return {
    id: `ta_op_${questionIndex}_${numA}_${op}_${numB}_${den}`,
    dedupeKey: `op:${numA}${op}${numB}/${den}`,
    type: 'add_sub_quantity',
    prompt: `Calcule: ${numA}/${den} ${op} ${numB}/${den}`,
    inputKind: 'CHOICES_4',
    options,
    correctIndex,
    basePoints: 130,
    explanation: `Com mesmo denominador (${den}), operamos os numeradores: ${numA} ${op} ${numB} = ${resultNum}, resultando em ${correctLabel}.`,
    visual: {
      kind: 'operation_bar',
      numA,
      numB,
      den,
      op,
    },
  };
}

function buildFractionOfQuantityQuestion(
  questionIndex: number,
  rng: () => number
): TimeAttackQuestion {
  const configs: readonly [number, number, number][] = [
    [1, 2, 12],
    [1, 2, 16],
    [1, 2, 20],
    [1, 3, 12],
    [2, 3, 12],
    [2, 3, 15],
    [2, 3, 18],
    [1, 4, 12],
    [3, 4, 12],
    [3, 4, 16],
    [3, 4, 20],
    [2, 5, 15],
    [3, 5, 20],
    [4, 5, 20],
    [5, 6, 18],
    [3, 8, 16],
    [5, 8, 16],
  ];

  const [num, den, totalItems] = pickRandom(configs, rng);
  const unitValue = totalItems / den;
  const answer = unitValue * num;
  const correctLabel = String(answer);

  const used = new Set<number>([answer]);
  const distractors: string[] = [];

  const offsets = [unitValue, -unitValue, 1, -1, 2, -2, 3, -3, num, den];
  for (const off of offsets) {
    if (distractors.length >= 3) break;
    const candidate = answer + off;
    if (candidate >= 1 && candidate < totalItems && !used.has(candidate)) {
      used.add(candidate);
      distractors.push(String(candidate));
    }
  }

  for (let v = 1; v < totalItems && distractors.length < 3; v++) {
    if (!used.has(v)) {
      used.add(v);
      distractors.push(String(v));
    }
  }

  const options = shuffleWithRng([correctLabel, ...distractors.slice(0, 3)], rng);
  const correctIndex = options.indexOf(correctLabel);

  return {
    id: `ta_qty_${questionIndex}_${num}_${den}_${totalItems}`,
    dedupeKey: `qty:${num}/${den}x${totalItems}`,
    type: 'add_sub_quantity',
    prompt: `Quanto é ${num}/${den} de ${totalItems}?`,
    inputKind: 'CHOICES_4',
    options,
    correctIndex,
    basePoints: 135,
    explanation: `Divida ${totalItems} por ${den} (= ${unitValue}) e multiplique por ${num}: ${answer}.`,
    visual: {
      kind: 'quantity_set',
      num,
      den,
      totalItems,
    },
  };
}

function buildQuestionByType(
  type: TimeAttackQuestionType,
  questionIndex: number,
  rng: () => number
): TimeAttackQuestion {
  switch (type) {
    case 'visual_id':
      return buildVisualIdQuestion(questionIndex, rng);
    case 'equivalence':
      return buildEquivalenceQuestion(questionIndex, rng);
    case 'comparison':
      return buildComparisonQuestion(questionIndex, rng);
    case 'add_sub_quantity':
      return rng() < 0.55
        ? buildSameDenomOperationQuestion(questionIndex, rng)
        : buildFractionOfQuantityQuestion(questionIndex, rng);
  }
}

export interface GenerateNextQuestionOptions {
  streak: number;
  questionIndex: number;
  recentKeys?: readonly string[];
  rng?: () => number;
}

/**
 * Gera a próxima questão de Contrarrelógio com escalonamento progressivo:
 * soma/subtração e fração de quantidade são liberadas após 5 acertos seguidos.
 */
export function generateNextTimeAttackQuestion(
  options: GenerateNextQuestionOptions
): TimeAttackQuestion {
  const rng = options.rng ?? Math.random;
  const recentSet = new Set(options.recentKeys ?? []);
  const allowAdvanced = options.streak >= 5;

  const typePool: TimeAttackQuestionType[] = allowAdvanced
    ? ['visual_id', 'equivalence', 'comparison', 'add_sub_quantity', 'add_sub_quantity']
    : ['visual_id', 'equivalence', 'comparison'];

  for (let attempt = 0; attempt < 32; attempt++) {
    const selectedType =
      attempt === 0 && allowAdvanced && options.streak === 5
        ? 'add_sub_quantity'
        : pickRandom(typePool, rng);
    const candidate = buildQuestionByType(selectedType, options.questionIndex, rng);
    if (!recentSet.has(candidate.dedupeKey)) {
      return candidate;
    }
  }

  // Fallback exaustivo caso o histórico recente contenha muitos itens
  for (const fallbackType of allowAdvanced ? ALL_TYPES : typePool) {
    for (let i = 0; i < 12; i++) {
      const candidate = buildQuestionByType(fallbackType, options.questionIndex + i, rng);
      if (!recentSet.has(candidate.dedupeKey)) {
        return candidate;
      }
    }
  }

  return buildQuestionByType('visual_id', options.questionIndex, rng);
}

/**
 * Gera a sequência determinística de 15 questões para o Desafio Diário (YYYY-MM-DD).
 */
export function generateDailyTimeAttackSequence(
  dateKey: string = getLocalDateKey()
): TimeAttackQuestion[] {
  const rng = createSeededRng(`gato-fracao-daily:${dateKey}`);
  const sequence: TimeAttackQuestion[] = [];
  const recentKeys: string[] = [];

  for (let idx = 0; idx < DAILY_QUESTION_COUNT; idx++) {
    // No Desafio Diário, a dificuldade também escala gradualmente a partir da 6ª questão
    const simulatedStreak = idx >= 5 ? idx : Math.min(4, idx);
    const q = generateNextTimeAttackQuestion({
      streak: simulatedStreak,
      questionIndex: idx,
      recentKeys,
      rng,
    });
    sequence.push(q);
    recentKeys.push(q.dedupeKey);
    if (recentKeys.length > 6) {
      recentKeys.shift();
    }
  }

  return sequence;
}

export function summarizeTimeAttackRun(params: {
  score: number;
  maxCombo: number;
  elapsedMs: number;
  attempts: readonly TimeAttackAttemptRecord[];
}): TimeAttackRunSummary {
  const totalAnswered = params.attempts.length;
  const totalHits = params.attempts.filter((a) => a.isCorrect).length;
  const accuracyPct = totalAnswered > 0 ? Math.round((totalHits / totalAnswered) * 100) : 0;

  const breakdown: TimeAttackCategoryBreakdown[] = ALL_TYPES.map((type) => {
    const subset = params.attempts.filter((a) => a.questionType === type);
    const hits = subset.filter((a) => a.isCorrect).length;
    const attempts = subset.length;
    return {
      type,
      label: TIME_ATTACK_TYPE_LABELS[type],
      attempts,
      hits,
      accuracyPct: attempts > 0 ? Math.round((hits / attempts) * 100) : 0,
    };
  });

  return {
    score: Math.max(0, Math.round(params.score)),
    totalHits,
    totalAnswered,
    accuracyPct,
    maxCombo: Math.max(0, Math.round(params.maxCombo)),
    elapsedMs: Math.max(0, Math.round(params.elapsedMs)),
    breakdown,
  };
}
