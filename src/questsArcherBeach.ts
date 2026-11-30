/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { VillagerDefinition } from './types';
import type { FractionChallenge } from './minigameManager';

export const BEACH_SAMURAI_ARCHER_QUEST_ID = 'q_beach_samurai_archer';
export const BEACH_BOAT_BUILDER_QUEST_ID = 'q_beach_boat_builder';
export const BEACH_PEARL_DIVER_QUEST_ID = 'q_beach_pearl_diver';

/**
 * Missão 16/28: O Mestre de Arco Samurai Kenji (Razões e Proporções Simples)
 */
export const BEACH_SAMURAI_ARCHER_VILLAGER: VillagerDefinition = {
  id: 'kenji_praia',
  name: 'Mestre Kenji',
  title: 'Mestre de Arco Samurai',
  archetype: 'SAMURAI_ARQUEIRO',
  variantKey: 'samurai_archer_navy',
  variantColor: '#1e3a8a',
  biome: 'LAGO_LOTUS',
  biomeLabel: 'Praia do Arqueiro',
  tileX: 18,
  tileY: 44,
  defaultFacing: 'RIGHT',
  questId: BEACH_SAMURAI_ARCHER_QUEST_ID,
  trophyId: 'trophy_samurai_quiver',
  trophyName: 'Troféu da Aljava Proporcional',
  trophyColor: '#e63946',
  questType: 'FRACTION_QUIZ',
  fractionChallenge: {
    question:
      'Ajude o Mestre Kenji a escalar e simplificar razões de flechas cerimoniais para o torneio de Yoichi!',
    alternatives: ['6 brancas', '4 brancas', '8 brancas'],
    correctIndex: 0,
    explanation:
      'Manter uma razão equivalente significa multiplicar ou dividir os dois termos pelo mesmo número!',
  },
  hint: 'Encontre o Mestre Kenji junto aos alvos de palha na areia dourada ao norte da Praia do Arqueiro (x: 18, y: 44).',
  dialoguePool: {
    notStarted: [
      'Saudações, Lucky! Estou a preparar as aljavas cerimoniais para o torneio do lendário Yoichi contra a brisa do mar.',
      'Para o voo nunca desviar, cada aljava deve guardar a mesma proporção exata entre penas vermelhas e brancas. Ajudas-me a calcular essas razões?',
    ],
    inProgress: [
      'Observa as caixas de conjuntos: se multiplicares um lado da razão por 2 ou por 3, multiplica o outro lado pelo mesmo fator!',
    ],
    completed: [
      '*THWIP!* Ouve só o zumbido das flechas a cravar no centro dos alvos de palha! A mira de Yoichi já tem aljavas dignas de um campeão!',
    ],
  },
};

export const BEACH_SAMURAI_ARCHER_CHALLENGE: FractionChallenge = {
  id: BEACH_SAMURAI_ARCHER_QUEST_ID,
  villagerId: BEACH_SAMURAI_ARCHER_VILLAGER.id,
  villagerName: BEACH_SAMURAI_ARCHER_VILLAGER.name,
  biome: 'LAGO_LOTUS',
  biomeLabel: 'Praia do Arqueiro',
  trophyId: BEACH_SAMURAI_ARCHER_VILLAGER.trophyId,
  trophyName: BEACH_SAMURAI_ARCHER_VILLAGER.trophyName,
  kind: 'CHALLENGE',
  title: 'Missão 16 · O Mestre de Arco Samurai Kenji',
  question:
    'Cada conjunto equilibrado tem 2 flechas vermelhas para 3 brancas (2 : 3). Se Kenji usar 4 flechas vermelhas, quantas brancas precisa para manter a mesma proporção?',
  visualType: 'ratio_bars',
  theme: 'samurai_arrows',
  numerator: 2,
  denominator: 3,
  answerMode: 'options',
  ratioSpec: {
    mode: 'scale_up',
    unitKind: 'arrows',
    leftLabel: 'Vermelhas',
    rightLabel: 'Brancas',
    leftColor: '#e63946',
    rightColor: '#f1faee',
    baseLeft: 2,
    baseRight: 3,
    scaleMultiplier: 2,
    revealRightUnitText: '6 brancas',
  },
  options: [
    { label: '4 brancas', value: 4, isCorrect: false },
    { label: '5 brancas', value: 5, isCorrect: false },
    { label: '6 brancas', value: 6, isCorrect: true },
    { label: '8 brancas', value: 8, isCorrect: false },
  ],
  hint: '4 flechas vermelhas equivalem a 2 conjuntos de 2 (×2). Duplica também as 3 flechas brancas!',
  explanation: 'Multiplicando os dois lados por 2: (2 × 2) : (3 × 2) = 4 : 6! São necessárias 6 flechas brancas!',
  steps: [
    {
      stepTitle: 'Etapa 1 · Duplicar uma Razão',
      question:
        'Cada conjunto equilibrado tem 2 flechas vermelhas para 3 brancas (2 : 3). Se Kenji usar 4 flechas vermelhas, quantas brancas precisa para manter a mesma proporção?',
      visualType: 'ratio_bars',
      theme: 'samurai_arrows',
      numerator: 2,
      denominator: 3,
      answerMode: 'options',
      ratioSpec: {
        mode: 'scale_up',
        unitKind: 'arrows',
        leftLabel: 'Vermelhas',
        rightLabel: 'Brancas',
        leftColor: '#e63946',
        rightColor: '#f1faee',
        baseLeft: 2,
        baseRight: 3,
        scaleMultiplier: 2,
        revealRightUnitText: '6 brancas',
      },
      options: [
        { label: '4 brancas', value: 4, isCorrect: false },
        { label: '5 brancas', value: 5, isCorrect: false },
        { label: '6 brancas', value: 6, isCorrect: true },
        { label: '8 brancas', value: 8, isCorrect: false },
      ],
      hint: 'Para passar de 2 para 4 flechas vermelhas duplicamos o conjunto (×2). Faz o mesmo às 3 flechas brancas!',
      explanation: 'Proporção perfeita! 2 : 3 = 4 : 6 (2 conjuntos de 3 = 6 flechas brancas)!',
    },
    {
      stepTitle: 'Etapa 2 · Triplicar uma Razão',
      question:
        'A mistura de resina para a corda do arco usa 1 parte de cera para 4 partes de óleo (1 : 4). Com 3 partes de cera, quantas partes de óleo são necessárias?',
      visualType: 'ratio_bars',
      theme: 'samurai_arrows',
      numerator: 1,
      denominator: 4,
      answerMode: 'options',
      ratioSpec: {
        mode: 'scale_up',
        unitKind: 'resin',
        leftLabel: 'Cera',
        rightLabel: 'Óleo',
        leftColor: '#f59e0b',
        rightColor: '#38bdf8',
        baseLeft: 1,
        baseRight: 4,
        scaleMultiplier: 3,
        revealRightUnitText: '12 partes',
      },
      options: [
        { label: '7 partes', value: 7, isCorrect: false },
        { label: '9 partes', value: 9, isCorrect: false },
        { label: '12 partes', value: 12, isCorrect: true },
        { label: '16 partes', value: 16, isCorrect: false },
      ],
      hint: 'Passar de 1 parte de cera para 3 partes multiplica a receita por 3 (×3). Junta 3 grupos de 4 partes de óleo!',
      explanation: 'Receita triplicada (×3): (1 × 3) : (4 × 3) = 3 : 12! São precisas 12 partes de óleo!',
    },
    {
      stepTitle: 'Etapa 3 · Simplificar para a Razão Unitária',
      question:
        'Numa aljava grande há 6 flechas douradas para 9 de bambu (6 : 9). Qual é a razão equivalente mais simples?',
      visualType: 'ratio_bars',
      theme: 'samurai_arrows',
      numerator: 6,
      denominator: 9,
      simplifiedNumerator: 2,
      simplifiedDenominator: 3,
      answerMode: 'options',
      ratioSpec: {
        mode: 'simplify',
        unitKind: 'arrows',
        leftLabel: 'Douradas',
        rightLabel: 'Bambu',
        leftColor: '#facc15',
        rightColor: '#84cc16',
        baseLeft: 6,
        baseRight: 9,
        scaleMultiplier: 3,
        simplifiedLeft: 2,
        simplifiedRight: 3,
        revealRightUnitText: '2 : 3',
      },
      options: [
        { label: '1 : 3', value: 1 / 3, isCorrect: false },
        { label: '2 : 3', value: 2 / 3, isCorrect: true },
        { label: '3 : 4', value: 3 / 4, isCorrect: false },
        { label: '2 : 5', value: 2 / 5, isCorrect: false },
      ],
      hint: 'Tanto 6 como 9 dividem exato por 3! Divide 6 ÷ 3 e 9 ÷ 3 para achar o conjunto unitário.',
      explanation: '6 : 9 dividido por 3 dá 2 : 3! Três conjuntos idênticos de 2 flechas douradas para 3 de bambu!',
    },
  ],
};

/**
 * Missão 17/28: O Construtor de Barcos Takumi (Escalas Fracionárias e Proporção de Velas)
 */
export const BEACH_BOAT_BUILDER_VILLAGER: VillagerDefinition = {
  id: 'takumi_praia',
  name: 'Construtor Takumi',
  title: 'Mestre do Estaleiro Naval',
  archetype: 'ARTESAO_NAVAL',
  variantKey: 'shipwright_headband',
  variantColor: '#0284c7',
  biome: 'LAGO_LOTUS',
  biomeLabel: 'Praia do Arqueiro',
  tileX: 12,
  tileY: 54,
  defaultFacing: 'LEFT',
  questId: BEACH_BOAT_BUILDER_QUEST_ID,
  trophyId: 'trophy_wasen_rudder',
  trophyName: 'Troféu do Leme do Wasen',
  trophyColor: '#0284c7',
  questType: 'FRACTION_QUIZ',
  fractionChallenge: {
    question:
      'Ajude o Construtor Takumi a converter medidas da planta náutica fracionária para construir o barco-alvo de Yoichi!',
    alternatives: ['6 metros', '4 metros', '9 metros'],
    correctIndex: 0,
    explanation:
      'Escalas fracionárias ligam o desenho à peça real: se a miniatura vale 1/3 do barco, multiplicamos por 3 para achar o tamanho real!',
  },
  hint: 'Visite o Construtor Takumi no estaleiro de madeira junto às ondas na enseada oeste da Praia do Arqueiro (x: 12, y: 54).',
  dialoguePool: {
    notStarted: [
      'Bom vento, Lucky! Estou a construir o barco tradicional wasen onde vai flutuar o alvo cerimonial do mestre Yoichi.',
      'Mas a nossa planta náutica azul está desenhada em escala fracionária! Ajudas-me a converter as medidas da miniatura, da vela e do remo?',
    ],
    inProgress: [
      'Confere a régua da planta azul: cada unidade de escala mostra quantas vezes ampliar ou qual fração do tamanho real devemos cortar!',
    ],
    completed: [
      '*SPLASH!* Olha só o barco wasen recém-lançado a baloiçar suavemente nas ondas da enseada! Que obra-prima naval, Lucky!',
    ],
  },
};

export const BEACH_BOAT_BUILDER_CHALLENGE: FractionChallenge = {
  id: BEACH_BOAT_BUILDER_QUEST_ID,
  villagerId: BEACH_BOAT_BUILDER_VILLAGER.id,
  villagerName: BEACH_BOAT_BUILDER_VILLAGER.name,
  biome: 'LAGO_LOTUS',
  biomeLabel: 'Praia do Arqueiro',
  trophyId: BEACH_BOAT_BUILDER_VILLAGER.trophyId,
  trophyName: BEACH_BOAT_BUILDER_VILLAGER.trophyName,
  kind: 'CHALLENGE',
  title: 'Missão 17 · O Construtor de Barcos Takumi',
  question:
    'Na planta náutica à escala 1/3, cada 1 unidade da miniatura vale 3 metros reais. O casco da miniatura mede 2 unidades. Quantos metros terá o barco real?',
  visualType: 'ship_blueprint',
  theme: 'ship_blueprint',
  numerator: 1,
  denominator: 3,
  answerMode: 'options',
  blueprintScaleSpec: {
    mode: 'scale_up',
    partKind: 'hull',
    scaleLabel: '1/3',
    scaleNumerator: 1,
    scaleDenominator: 3,
    modelUnits: 2,
    unitValue: 3,
    realValue: 6,
    scaledValue: 2,
    unitSuffix: 'metros',
    modelCaption: 'Miniatura: 2 unid.',
    realCaption: 'Barco Real: ? m',
    solvedCaption: 'Barco Real: 6 metros',
  },
  options: [
    { label: '4 metros', value: 4, isCorrect: false },
    { label: '5 metros', value: 5, isCorrect: false },
    { label: '6 metros', value: 6, isCorrect: true },
    { label: '9 metros', value: 9, isCorrect: false },
  ],
  hint: 'Se 1 unidade da planta vale 3 metros reais, 2 unidades juntas valem 3 + 3 metros!',
  explanation: 'À escala 1/3, o barco real é 3× maior que a miniatura: 2 unidades × 3 m = 6 metros!',
  steps: [
    {
      stepTitle: 'Etapa 1 · Escala 1/3 do Casco',
      question:
        'Na planta náutica à escala 1/3, cada 1 unidade da miniatura vale 3 metros reais. O casco da miniatura mede 2 unidades. Quantos metros terá o barco real?',
      visualType: 'ship_blueprint',
      theme: 'ship_blueprint',
      numerator: 1,
      denominator: 3,
      answerMode: 'options',
      blueprintScaleSpec: {
        mode: 'scale_up',
        partKind: 'hull',
        scaleLabel: '1/3',
        scaleNumerator: 1,
        scaleDenominator: 3,
        modelUnits: 2,
        unitValue: 3,
        realValue: 6,
        scaledValue: 2,
        unitSuffix: 'metros',
        modelCaption: 'Miniatura: 2 unid.',
        realCaption: 'Barco Real: ? m',
        solvedCaption: 'Barco Real: 6 metros',
      },
      options: [
        { label: '4 metros', value: 4, isCorrect: false },
        { label: '5 metros', value: 5, isCorrect: false },
        { label: '6 metros', value: 6, isCorrect: true },
        { label: '9 metros', value: 9, isCorrect: false },
      ],
      hint: 'Cada bloco na régua da miniatura representa 3 metros na água. Soma 2 blocos de 3 metros!',
      explanation: '2 unidades × 3 metros = 6 metros de quilha de cedro para o barco wasen!',
    },
    {
      stepTitle: 'Etapa 2 · Proporção 1/2 da Vela',
      question:
        'A vela real do barco mede 10 metros de altura. Se Takumi a desenhar na planta à escala de 1/2 (metade), qual será a altura no desenho?',
      visualType: 'ship_blueprint',
      theme: 'ship_blueprint',
      numerator: 1,
      denominator: 2,
      answerMode: 'options',
      blueprintScaleSpec: {
        mode: 'scale_down',
        partKind: 'sail',
        scaleLabel: '1/2',
        scaleNumerator: 1,
        scaleDenominator: 2,
        modelUnits: 1,
        unitValue: 5,
        realValue: 10,
        scaledValue: 5,
        unitSuffix: 'metros',
        modelCaption: 'Planta (1/2): ? m',
        realCaption: 'Vela Real: 10 m',
        solvedCaption: 'Planta: 5 metros',
      },
      options: [
        { label: '2 metros', value: 2, isCorrect: false },
        { label: '4 metros', value: 4, isCorrect: false },
        { label: '5 metros', value: 5, isCorrect: true },
        { label: '8 metros', value: 8, isCorrect: false },
      ],
      hint: 'A escala 1/2 divide a medida real ao meio: quanto é metade de 10 metros?',
      explanation: '1/2 de 10 metros = 10 ÷ 2 = 5 metros! Altura exata na planta náutica!',
    },
    {
      stepTitle: 'Etapa 3 · Remo na Escala 3/4',
      question:
        'O remo principal do barco mede 8 palmos. O remo auxiliar de manobra precisa de ter exatamente 3/4 desse comprimento. Quantos palmos medirá?',
      visualType: 'ship_blueprint',
      theme: 'ship_blueprint',
      numerator: 3,
      denominator: 4,
      answerMode: 'options',
      blueprintScaleSpec: {
        mode: 'scale_down',
        partKind: 'oar',
        scaleLabel: '3/4',
        scaleNumerator: 3,
        scaleDenominator: 4,
        modelUnits: 3,
        unitValue: 2,
        realValue: 8,
        scaledValue: 6,
        unitSuffix: 'palmos',
        modelCaption: 'Auxiliar (3/4): ? palmos',
        realCaption: 'Remo Mestre: 8 palmos',
        solvedCaption: 'Remo Auxiliar: 6 palmos',
      },
      options: [
        { label: '4 palmos', value: 4, isCorrect: false },
        { label: '5 palmos', value: 5, isCorrect: false },
        { label: '6 palmos', value: 6, isCorrect: true },
        { label: '7 palmos', value: 7, isCorrect: false },
      ],
      hint: 'Divide 8 palmos em 4 partes iguais (cada 1/4 vale 2 palmos) e conta 3 dessas partes!',
      explanation: '3/4 de 8 palmos = (8 ÷ 4) × 3 = 2 × 3 = 6 palmos! O wasen está pronto para navegar!',
    },
  ],
};

/**
 * Missão 18/29: A Pescadora de Pérolas Ama Shiori (Probabilidade Fracionária)
 */
export const BEACH_PEARL_DIVER_VILLAGER: VillagerDefinition = {
  id: 'shiori_praia',
  name: 'Mergulhadora Shiori',
  title: 'Pescadora de Pérolas Ama',
  archetype: 'AMA_MERGULHADORA',
  variantKey: 'ama_pearl_diver',
  variantColor: '#0077b6',
  biome: 'LAGO_LOTUS',
  biomeLabel: 'Praia do Arqueiro',
  tileX: 24,
  tileY: 60,
  defaultFacing: 'LEFT',
  questId: BEACH_PEARL_DIVER_QUEST_ID,
  trophyId: 'trophy_pearl_tarai',
  trophyName: 'Troféu da Pérola da Maré',
  trophyColor: '#ff8fab',
  questType: 'FRACTION_QUIZ',
  fractionChallenge: {
    question:
      'Ajude a Mergulhadora Shiori a calcular a probabilidade fracionária de retirar cada cor de pérola ao acaso para o amuleto de Yoichi!',
    alternatives: ['3/8', '3/5', '5/8'],
    correctIndex: 0,
    explanation:
      'A probabilidade simples é sempre Casos Favoráveis sobre Casos Possíveis (Total de pérolas na tina)!',
  },
  hint: 'Encontre a Mergulhadora Shiori junto às rochas costeiras e à tina flutuante tarai a sul da Praia do Arqueiro (x: 24, y: 60).',
  dialoguePool: {
    notStarted: [
      'Acabei de subir das águas fundas com vários cestos de ostras perlíferas! Preciso das pérolas certas para confeccionar o amuleto da sorte do Campeão Yoichi.',
      'Como as pérolas têm cores diferentes dentro das ostras fechadas, podes calcular comigo a probabilidade exata em fração de retirar cada cor ao acaso?',
    ],
    inProgress: [
      'Lembra-te da regra das mergulhadoras Ama: coloca os Casos Favoráveis no numerador e o Total de Pérolas no denominador!',
    ],
    completed: [
      'Toma esta pérola cintilante de boa sorte, Lucky! E guarda um segredo do mar para o torneio do Campeão Yoichi: conta sempre três ondas curtas antes do vento lateral acalmar para acertares nos alvos móveis!',
    ],
  },
};

export const BEACH_PEARL_DIVER_CHALLENGE: FractionChallenge = {
  id: BEACH_PEARL_DIVER_QUEST_ID,
  villagerId: BEACH_PEARL_DIVER_VILLAGER.id,
  villagerName: BEACH_PEARL_DIVER_VILLAGER.name,
  biome: 'LAGO_LOTUS',
  biomeLabel: 'Praia do Arqueiro',
  trophyId: BEACH_PEARL_DIVER_VILLAGER.trophyId,
  trophyName: BEACH_PEARL_DIVER_VILLAGER.trophyName,
  kind: 'CHALLENGE',
  title: 'Missão 18 · A Pescadora de Pérolas Ama',
  question:
    'Num cesto há 8 pérolas: 3 rosadas e 5 brancas. Ao tirar uma sem olhar, qual é a probabilidade de sair uma pérola rosada?',
  visualType: 'probability_basket',
  theme: 'ama_pearls',
  numerator: 3,
  denominator: 8,
  answerMode: 'options',
  probabilitySpec: {
    containerKind: 'tarai_basket',
    containerTitle: 'Tina Flutuante Tarai · 8 Pérolas',
    favorableTitle: 'Pérolas Rosadas',
    totalCount: 8,
    favorableCount: 3,
    groups: [
      { color: 'pink', label: 'Rosadas', count: 3, favorable: true },
      { color: 'white', label: 'Brancas', count: 5, favorable: false },
    ],
  },
  options: [
    { label: '3/5', value: 3 / 5, isCorrect: false, numerator: 3, denominator: 5 },
    { label: '3/8', value: 3 / 8, isCorrect: true, numerator: 3, denominator: 8 },
    { label: '5/8', value: 5 / 8, isCorrect: false, numerator: 5, denominator: 8 },
    { label: '1/3', value: 1 / 3, isCorrect: false, numerator: 1, denominator: 3 },
  ],
  hint: 'Há 3 pérolas rosadas (casos favoráveis) num total de 8 pérolas na tina!',
  explanation: '3 casos favoráveis sobre 8 possíveis formam a probabilidade exata de 3/8!',
  steps: [
    {
      stepTitle: 'Etapa 1 · Probabilidade Direta',
      question:
        'Num cesto há 8 pérolas: 3 rosadas e 5 brancas. Ao tirar uma sem olhar, qual é a probabilidade de sair uma pérola rosada?',
      visualType: 'probability_basket',
      theme: 'ama_pearls',
      numerator: 3,
      denominator: 8,
      answerMode: 'options',
      probabilitySpec: {
        containerKind: 'tarai_basket',
        containerTitle: 'Tina Tarai · 8 Pérolas',
        favorableTitle: 'Pérolas Rosadas',
        totalCount: 8,
        favorableCount: 3,
        groups: [
          { color: 'pink', label: 'Rosadas', count: 3, favorable: true },
          { color: 'white', label: 'Brancas', count: 5, favorable: false },
        ],
      },
      options: [
        { label: '3/5', value: 3 / 5, isCorrect: false, numerator: 3, denominator: 5 },
        { label: '3/8', value: 3 / 8, isCorrect: true, numerator: 3, denominator: 8 },
        { label: '5/8', value: 5 / 8, isCorrect: false, numerator: 5, denominator: 8 },
        { label: '1/3', value: 1 / 3, isCorrect: false, numerator: 1, denominator: 3 },
      ],
      hint: 'Conta as 3 pérolas rosadas (casos favoráveis) sobre o total de 8 pérolas na tina!',
      explanation: '3 pérolas rosadas num total de 8 pérolas dão a probabilidade direta de 3/8!',
    },
    {
      stepTitle: 'Etapa 2 · Probabilidade com Simplificação',
      question:
        'Numa concha gigante há 10 pérolas: 4 douradas, 4 brancas e 2 negras. Qual é a probabilidade simplificada de tirar uma pérola dourada?',
      visualType: 'probability_basket',
      theme: 'ama_pearls',
      numerator: 4,
      denominator: 10,
      simplifiedNumerator: 2,
      simplifiedDenominator: 5,
      answerMode: 'options',
      probabilitySpec: {
        containerKind: 'giant_shell',
        containerTitle: 'Concha Gigante · 10 Pérolas',
        favorableTitle: 'Pérolas Douradas',
        totalCount: 10,
        favorableCount: 4,
        simplifiedNumerator: 2,
        simplifiedDenominator: 5,
        groups: [
          { color: 'gold', label: 'Douradas', count: 4, favorable: true },
          { color: 'white', label: 'Brancas', count: 4, favorable: false },
          { color: 'black', label: 'Negras', count: 2, favorable: false },
        ],
      },
      options: [
        { label: '4/6', value: 4 / 6, isCorrect: false, numerator: 4, denominator: 6 },
        { label: '2/5', value: 2 / 5, isCorrect: true, numerator: 2, denominator: 5 },
        { label: '1/4', value: 1 / 4, isCorrect: false, numerator: 1, denominator: 4 },
        { label: '3/5', value: 3 / 5, isCorrect: false, numerator: 3, denominator: 5 },
      ],
      hint: 'São 4 pérolas douradas em 10 no total (4/10). Divide o numerador e o denominador por 2 para reduzir 4/10 para 2/5!',
      explanation: 'Reduzindo 4/10 por 2 obtemos 2/5 — duas em cada cinco retiradas sairão douradas!',
    },
    {
      stepTitle: 'Etapa 3 · Evento Complementar',
      question:
        'Num cofre ceremonial com 12 pérolas (3 rosadas, 6 brancas e 3 azul-oceano), qual é a probabilidade de retirar uma pérola que não seja branca?',
      visualType: 'probability_basket',
      theme: 'ama_pearls',
      numerator: 6,
      denominator: 12,
      simplifiedNumerator: 1,
      simplifiedDenominator: 2,
      answerMode: 'options',
      probabilitySpec: {
        containerKind: 'ceremonial_chest',
        containerTitle: 'Cofre Ceremonial · 12 Pérolas',
        favorableTitle: 'Não Brancas (Rosadas + Azul)',
        totalCount: 12,
        favorableCount: 6,
        simplifiedNumerator: 1,
        simplifiedDenominator: 2,
        groups: [
          { color: 'pink', label: 'Rosadas', count: 3, favorable: true },
          { color: 'ocean', label: 'Azul-Oceano', count: 3, favorable: true },
          { color: 'white', label: 'Brancas', count: 6, favorable: false },
        ],
      },
      options: [
        { label: '1/4', value: 1 / 4, isCorrect: false, numerator: 1, denominator: 4 },
        { label: '1/3', value: 1 / 3, isCorrect: false, numerator: 1, denominator: 3 },
        { label: '1/2', value: 1 / 2, isCorrect: true, numerator: 1, denominator: 2 },
        { label: '3/4', value: 3 / 4, isCorrect: false, numerator: 3, denominator: 4 },
      ],
      hint: 'Junta os casos favoráveis que NÃO são brancos: 3 rosadas + 3 azul-oceano = 6 em 12 (6/12). Simplifica 6/12!',
      explanation: '6 pérolas não brancas entre 12 possíveis (6/12) simplificam para exatamente 1/2!',
    },
  ],
};

