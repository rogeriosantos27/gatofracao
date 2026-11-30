/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { VillagerDefinition } from './types';
import type { FractionChallenge } from './minigameManager';

export const LOTUS_KAPPA_FISHER_QUEST_ID = 'q_lotus_kappa_fisher';
export const LOTUS_PRIESTESS_QUEST_ID = 'q_lotus_priestess';

/**
 * Missão 13/26: O Pescador Kappa Genji (Frações Decimais: Décimos e Centésimos)
 */
export const LOTUS_KAPPA_FISHER_VILLAGER: VillagerDefinition = {
  id: 'genji_lago',
  name: 'Pescador Genji',
  title: 'Mestre das Escalas do Lago',
  archetype: 'KAPPA_PESCADOR',
  variantKey: 'kappa_genji',
  variantColor: '#4ade80',
  biome: 'LAGO_LOTUS',
  biomeLabel: 'Lago de Lótus',
  tileX: 16,
  tileY: 66,
  defaultFacing: 'RIGHT',
  questId: LOTUS_KAPPA_FISHER_QUEST_ID,
  trophyId: 'trophy_kappa_bamboo_hat',
  trophyName: 'Troféu do Chapéu de Palha Koi',
  trophyColor: '#00b4d8',
  questType: 'FRACTION_QUIZ',
  fractionChallenge: {
    question:
      'Ajude o Pescador Genji a converter medidas de décimos e centésimos do lago em números decimais exatos!',
    alternatives: ['0,3', '0,03', '3,0'],
    correctIndex: 0,
    explanation:
      'Na grelha 10×10, cada coluna completa vale 1/10 (0,1) e cada quadrado isolado vale 1/100 (0,01)!',
  },
  hint: 'Visite o Pescador Genji na ponta do cais de madeira na margem oeste do Lago de Lótus (x: 16, y: 66).',
  dialoguePool: {
    notStarted: [
      '*Tchibum!* Olá, Lucky! Estou a medir a profundidade exata onde nadam as carpas Koi sagradas e a contar os alevinos libertados no lago.',
      'Os meus instrumentos de bambu do cais marcam tudo em décimos e centésimos! Ajuda-me a converter essas frações decimais para números decimais?',
    ],
    inProgress: [
      'Observa bem a grelha de água: cada coluna inteira de 10 quadrados vale 1/10 (0,1) e cada quadradinho isolado vale 1/100 (0,01)!',
    ],
    completed: [
      '*SPLASH!* Olha só as carpas Koi laranjas e brancas a saltar de alegria junto ao cais! Com os teus cálculos, o Lago de Lótus está em perfeito equilíbrio!',
    ],
  },
};

export const LOTUS_KAPPA_FISHER_CHALLENGE: FractionChallenge = {
  id: LOTUS_KAPPA_FISHER_QUEST_ID,
  villagerId: LOTUS_KAPPA_FISHER_VILLAGER.id,
  villagerName: LOTUS_KAPPA_FISHER_VILLAGER.name,
  biome: 'LAGO_LOTUS',
  biomeLabel: 'Lago de Lótus',
  trophyId: LOTUS_KAPPA_FISHER_VILLAGER.trophyId,
  trophyName: LOTUS_KAPPA_FISHER_VILLAGER.trophyName,
  kind: 'CHALLENGE',
  title: 'Missão 13 · O Pescador Kappa Genji',
  question:
    'A linha de pesca desceu 3/10 da profundidade máxima do lago. Que número decimal representa essa medida?',
  visualType: 'hundredths_grid',
  theme: 'lotus_water_grid',
  numerator: 3,
  denominator: 10,
  answerMode: 'options',
  decimalGridSpec: {
    numerator: 3,
    denominator: 10,
    hideDecimalUntilSolved: true,
    hidePercentUntilSolved: true,
  },
  options: [
    { label: '0,03', value: 0.03, isCorrect: false },
    { label: '0,3', value: 0.3, isCorrect: true },
    { label: '3,0', value: 3, isCorrect: false },
    { label: '0,13', value: 0.13, isCorrect: false },
  ],
  hint: '3/10 ilumina 3 colunas inteiras de 10 quadradinhos (3 décimos). Que número coloca o 3 logo na casa dos décimos?',
  explanation: '3 colunas inteiras de 10 equivalem a 3 décimos: 3/10 = 30/100 = 0,3!',
  steps: [
    {
      stepTitle: 'Etapa 1 · Décimos na Grelha',
      question:
        'A linha de pesca desceu 3/10 da profundidade máxima do lago. Que número decimal representa essa medida?',
      visualType: 'hundredths_grid',
      theme: 'lotus_water_grid',
      numerator: 3,
      denominator: 10,
      answerMode: 'options',
      decimalGridSpec: {
        numerator: 3,
        denominator: 10,
        hideDecimalUntilSolved: true,
        hidePercentUntilSolved: true,
      },
      options: [
        { label: '0,03', value: 0.03, isCorrect: false },
        { label: '0,3', value: 0.3, isCorrect: true },
        { label: '3,0', value: 3, isCorrect: false },
        { label: '0,13', value: 0.13, isCorrect: false },
      ],
      hint: '3/10 ilumina 3 colunas completas das 10 da grelha (3 × 0,1). O dígito 3 fica logo após a vírgula!',
      explanation: '3/10 = 0,3 (30% do fundo cristalino do lago)!',
    },
    {
      stepTitle: 'Etapa 2 · Centésimos na Grelha 10×10',
      question:
        'Já foram libertadas 25/100 das carpas Koi douradas. Qual o decimal correspondente?',
      visualType: 'hundredths_grid',
      theme: 'lotus_water_grid',
      numerator: 25,
      denominator: 100,
      answerMode: 'options',
      decimalGridSpec: {
        numerator: 25,
        denominator: 100,
        hideDecimalUntilSolved: true,
        hidePercentUntilSolved: true,
      },
      options: [
        { label: '2,5', value: 2.5, isCorrect: false },
        { label: '0,025', value: 0.025, isCorrect: false },
        { label: '0,25', value: 0.25, isCorrect: true },
        { label: '0,52', value: 0.52, isCorrect: false },
      ],
      hint: '25 quadradinhos em 100 formam 2 colunas cheias (0,2) e 5 quadradinhos soltos (0,05)!',
      explanation: '25/100 = 2 décimos + 5 centésimos = 0,25 (ou 25%)!',
    },
    {
      stepTitle: 'Etapa 3 · Combinação de Décimos e Centésimos',
      question:
        'Soma 4/10 de ração de algas com 5/100 de sementes de lótus (45/100). Qual o valor total em decimal?',
      visualType: 'hundredths_grid',
      theme: 'lotus_water_grid',
      numerator: 45,
      denominator: 100,
      answerMode: 'options',
      decimalGridSpec: {
        numerator: 45,
        denominator: 100,
        splitTenths: 4,
        splitHundredths: 5,
        hideDecimalUntilSolved: true,
        hidePercentUntilSolved: true,
      },
      options: [
        { label: '0,45', value: 0.45, isCorrect: true },
        { label: '0,54', value: 0.54, isCorrect: false },
        { label: '4,5', value: 4.5, isCorrect: false },
        { label: '0,09', value: 0.09, isCorrect: false },
      ],
      hint: '4/10 são 4 colunas inteiras (40/100). Somando mais 5/100 (5 células extras), obtemos 45 centésimos!',
      explanation: '4/10 + 5/100 = 40/100 + 5/100 = 45/100 = 0,45 (45%)! Carpas alimentadas com precisão!',
    },
  ],
};

/**
 * Missão 14/26: A Sacerdotisa de Lótus Hinata (Frações, Decimais e Percentagens)
 */
export const LOTUS_PRIESTESS_VILLAGER: VillagerDefinition = {
  id: 'hinata_lago',
  name: 'Sacerdotisa Hinata',
  title: 'Cerimonialista das Águas Espelhadas',
  archetype: 'ALDEAO_QUIMONO',
  variantKey: 'lotus_priestess',
  variantColor: '#ff8fab',
  biome: 'LAGO_LOTUS',
  biomeLabel: 'Lago de Lótus',
  tileX: 24,
  tileY: 63,
  defaultFacing: 'DOWN',
  questId: LOTUS_PRIESTESS_QUEST_ID,
  trophyId: 'trophy_mirrored_lotus',
  trophyName: 'Troféu das Águas Espelhadas',
  trophyColor: '#ff8fab',
  questType: 'FRACTION_QUIZ',
  fractionChallenge: {
    question:
      'Ajude a Sacerdotisa Hinata a alinhar frações clássicas, decimais e percentagens para o Festival das Águas Espelhadas!',
    alternatives: ['50%', '25%', '75%'],
    correctIndex: 0,
    explanation:
      'Um círculo inteiro equivale a 100% (1,0): 1/2 vale 50%, 1/4 vale 25% e 3/4 valem 75%!',
  },
  hint: 'Encontre a Sacerdotisa Hinata na ponte flutuante central cercada por nenúfares no Lago de Lótus (x: 24, y: 63).',
  dialoguePool: {
    notStarted: [
      'Que a serenidade das águas esteja contigo, Lucky! Estou a preparar o Festival das Águas Espelhadas para ressoar com a música da Princesa Otohime.',
      'As flores de lótus e as lanternas do lago precisam de abrir em sintonia perfeita entre frações, decimais e percentagens! Ajudas-me a acertar as proporções?',
    ],
    inProgress: [
      'Pensa no lago completo como 100%: metade (1/2) é 50%, um quarto (1/4) é 25% e três quartos (3/4) são 75%!',
    ],
    completed: [
      'Contempla o lago, Lucky! Dezenas de flores de lótus luminosas desabrocharam sobre o espelho d’água em tua honra!',
    ],
  },
};

export const LOTUS_PRIESTESS_CHALLENGE: FractionChallenge = {
  id: LOTUS_PRIESTESS_QUEST_ID,
  villagerId: LOTUS_PRIESTESS_VILLAGER.id,
  villagerName: LOTUS_PRIESTESS_VILLAGER.name,
  biome: 'LAGO_LOTUS',
  biomeLabel: 'Lago de Lótus',
  trophyId: LOTUS_PRIESTESS_VILLAGER.trophyId,
  trophyName: LOTUS_PRIESTESS_VILLAGER.trophyName,
  kind: 'CHALLENGE',
  title: 'Missão 14 · A Sacerdotisa de Lótus Hinata',
  question:
    'Ao nascer do sol, 1/2 das flores de lótus do lago já desabrocharam. Que percentagem do lago está florida?',
  visualType: 'circle',
  theme: 'lotus_blossom',
  numerator: 1,
  denominator: 2,
  answerMode: 'options',
  decimalGridSpec: {
    numerator: 1,
    denominator: 2,
    hideDecimalUntilSolved: false,
    hidePercentUntilSolved: true,
  },
  options: [
    { label: '20%', value: 0.2, isCorrect: false },
    { label: '25%', value: 0.25, isCorrect: false },
    { label: '50%', value: 0.5, isCorrect: true },
    { label: '100%', value: 1, isCorrect: false },
  ],
  hint: 'O todo completo vale 100%. Se metade (1/2) da flor de lótus abriu as pétalas, qual é metade de 100%?',
  explanation: '1/2 = 0,5 = 50%! Metade das flores de lótus já ilumina a superfície!',
  steps: [
    {
      stepTitle: 'Etapa 1 · Metade em Flor',
      question:
        'Ao nascer do sol, 1/2 das flores de lótus do lago já desabrocharam. Que percentagem do lago está florida?',
      visualType: 'circle',
      theme: 'lotus_blossom',
      numerator: 1,
      denominator: 2,
      answerMode: 'options',
      decimalGridSpec: {
        numerator: 1,
        denominator: 2,
        hideDecimalUntilSolved: false,
        hidePercentUntilSolved: true,
      },
      options: [
        { label: '20%', value: 0.2, isCorrect: false },
        { label: '25%', value: 0.25, isCorrect: false },
        { label: '50%', value: 0.5, isCorrect: true },
        { label: '100%', value: 1, isCorrect: false },
      ],
      hint: 'Se o círculo completo representa 100% (1,0), metade dele (1/2 = 0,5) corresponde a 50%!',
      explanation: 'Desabrochar perfeito! 1/2 = 0,5 = 50% do lago florido!',
    },
    {
      stepTitle: 'Etapa 2 · Um Quarto das Lanternas',
      question:
        'Apenas 1/4 das lanternas de papel foi aceso antes do crepúsculo. Qual o equivalente em decimal e percentagem?',
      visualType: 'circle',
      theme: 'lotus_blossom',
      numerator: 1,
      denominator: 4,
      answerMode: 'options',
      decimalGridSpec: {
        numerator: 1,
        denominator: 4,
        hideDecimalUntilSolved: true,
        hidePercentUntilSolved: true,
      },
      options: [
        { label: '0,14 / 14%', value: 0.14, isCorrect: false },
        { label: '0,25 / 25%', value: 0.25, isCorrect: true },
        { label: '0,4 / 40%', value: 0.4, isCorrect: false },
        { label: '0,75 / 75%', value: 0.75, isCorrect: false },
      ],
      hint: 'Divide 100% em 4 partes iguais: 100 ÷ 4 = 25%. Em centésimos, 25/100 é 0,25!',
      explanation: 'Equivalência exata! 1/4 = 25/100 = 0,25 = 25%!',
    },
    {
      stepTitle: 'Etapa 3 · Três Quartos Ceremoniais',
      question:
        'Para iniciar a dança aquática da Princesa Otohime, 3/4 do círculo cerimonial devem estar iluminados. Quanto isso representa?',
      visualType: 'circle',
      theme: 'lotus_blossom',
      numerator: 3,
      denominator: 4,
      answerMode: 'options',
      decimalGridSpec: {
        numerator: 3,
        denominator: 4,
        hideDecimalUntilSolved: false,
        hidePercentUntilSolved: true,
      },
      options: [
        { label: '34%', value: 0.34, isCorrect: false },
        { label: '60%', value: 0.6, isCorrect: false },
        { label: '75%', value: 0.75, isCorrect: true },
        { label: '80%', value: 0.8, isCorrect: false },
      ],
      hint: 'Cada 1/4 equivale a 25%. Junta 3 pétalas abertas: 25% + 25% + 25%!',
      explanation: 'Ritual completo! 3/4 = 0,75 = 75% do círculo cerimonial em plena luz!',
    },
  ],
};
