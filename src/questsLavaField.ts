/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { VillagerDefinition } from './types';
import type { FractionChallenge } from './minigameManager';

export const LAVA_BLACKSMITH_QUEST_ID = 'q_lava_kitsune_blacksmith';
export const LAVA_RUGBY_COACH_QUEST_ID = 'q_lava_rugby_coach';
export const LAVA_ALCHEMIST_QUEST_ID = 'q_lava_obsidian_alchemist';

/**
 * Missão 10/23: O Ferreiro Kitsune Homura (Multiplicação de Fração por Número Inteiro)
 */
export const LAVA_BLACKSMITH_VILLAGER: VillagerDefinition = {
  id: 'homura_lava',
  name: 'Ferreiro Homura',
  title: 'Mestre da Forja Vulcânica',
  archetype: 'KITSUNE_FERREIRO',
  variantKey: 'smith_orange',
  variantColor: '#f97316',
  biome: 'LAVA',
  biomeLabel: 'Campo de Lava',
  tileX: 84,
  tileY: 28,
  defaultFacing: 'DOWN',
  questId: LAVA_BLACKSMITH_QUEST_ID,
  trophyId: 'trophy_ember_anvil',
  trophyName: 'Troféu da Bigorna Incandescente',
  trophyColor: '#fb923c',
  questType: 'FRACTION_QUIZ',
  fractionChallenge: {
    question:
      'Ajude o Ferreiro Homura a calcular o total de metal derretido para múltiplos moldes iguais de armadura!',
    alternatives: ['3/4', '3/12', '1/4'],
    correctIndex: 0,
    explanation:
      'Multiplicar uma fração por um número inteiro é somar parcelas iguais: repetimos o numerador mantendo o denominador!',
  },
  hint: 'Visite o Ferreiro Homura na forja da entrada oeste do Campo de Lava (x: 84, y: 28).',
  dialoguePool: {
    notStarted: [
      '*CLANG! CLANG!* Cuidado com as faíscas, Lucky! Preciso de forjar lingotes de ferro vulcânico para reparar o estádio de Rugby dos Oni.',
      'Cada molde leva apenas uma fração de lingote! Ajuda-me a calcular quanto metal derretido precisamos para encher vários moldes iguais!',
    ],
    inProgress: [
      'Pensa na multiplicação como soma repetida: junta a mesma fração de metal molde por molde!',
    ],
    completed: [
      '*CLANG! ZZZZT!* A fornalha arde em ouro vivo e a bigorna canta! Que força incrível tens na ponta do martelo, Lucky!',
    ],
  },
};

export const LAVA_BLACKSMITH_CHALLENGE: FractionChallenge = {
  id: LAVA_BLACKSMITH_QUEST_ID,
  villagerId: LAVA_BLACKSMITH_VILLAGER.id,
  villagerName: LAVA_BLACKSMITH_VILLAGER.name,
  biome: 'LAVA',
  biomeLabel: 'Campo de Lava',
  trophyId: LAVA_BLACKSMITH_VILLAGER.trophyId,
  trophyName: LAVA_BLACKSMITH_VILLAGER.trophyName,
  kind: 'CHALLENGE',
  title: 'Missão 10/23: O Ferreiro Kitsune Homura',
  question:
    'Cada escudo usa 1/4 de lingote de lava. Quanto metal é necessário para forjar 3 escudos?',
  visualType: 'bar',
  theme: 'lava_ingot',
  numerator: 3,
  denominator: 4,
  answerMode: 'options',
  multiplicationSpec: {
    kind: 'repeated_addition',
    multiplier: 3,
    unitNumerator: 1,
    unitDenominator: 4,
    totalNumerator: 3,
    totalDenominator: 4,
    itemLabel: 'escudo',
  },
  options: [
    { label: '3/4', value: 0.75, isCorrect: true, numerator: 3, denominator: 4 },
    { label: '3/12', value: 0.25, isCorrect: false, numerator: 3, denominator: 12 },
    { label: '1/4', value: 0.25, isCorrect: false, numerator: 1, denominator: 4 },
    { label: '4/4', value: 1, isCorrect: false, numerator: 4, denominator: 4 },
  ],
  hint: 'Soma repetida: 1/4 + 1/4 + 1/4 mantém o denominador 4 e soma 3 × 1 = 3 quartos!',
  explanation: '3 × 1/4 = 3/4 de lingote vulcânico derretido nos três moldes de escudo!',
  steps: [
    {
      stepTitle: 'Etapa 1 · Soma Repetida Visual',
      question:
        'Cada escudo usa 1/4 de lingote de lava. Quanto metal é necessário para forjar 3 escudos?',
      visualType: 'bar',
      theme: 'lava_ingot',
      numerator: 3,
      denominator: 4,
      answerMode: 'options',
      multiplicationSpec: {
        kind: 'repeated_addition',
        multiplier: 3,
        unitNumerator: 1,
        unitDenominator: 4,
        totalNumerator: 3,
        totalDenominator: 4,
        itemLabel: 'escudo',
      },
      options: [
        { label: '3/4', value: 0.75, isCorrect: true, numerator: 3, denominator: 4 },
        { label: '3/12', value: 0.25, isCorrect: false, numerator: 3, denominator: 12 },
        { label: '1/4', value: 0.25, isCorrect: false, numerator: 1, denominator: 4 },
        { label: '4/4', value: 1, isCorrect: false, numerator: 4, denominator: 4 },
      ],
      hint: 'Cada molde tem 1 de 4 cavidades cheias. Juntando os 3 moldes iguais, quantos quartos temos?',
      explanation: 'Metal vertido! 3 × 1/4 = 1/4 + 1/4 + 1/4 = 3/4 de lingote!',
    },
    {
      stepTitle: 'Etapa 2 · Resultado Acima de 1 Inteiro',
      question:
        'Cada capacete consome 2/5 de lingote. Quanto metal precisas para forjar 3 capacetes?',
      visualType: 'bar',
      theme: 'lava_ingot',
      numerator: 6,
      denominator: 5,
      answerMode: 'options',
      multiplicationSpec: {
        kind: 'repeated_addition',
        multiplier: 3,
        unitNumerator: 2,
        unitDenominator: 5,
        totalNumerator: 6,
        totalDenominator: 5,
        itemLabel: 'capacete',
      },
      options: [
        { label: '1 1/5 (6/5)', value: 1.2, isCorrect: true, numerator: 6, denominator: 5 },
        { label: '6/15', value: 0.4, isCorrect: false, numerator: 6, denominator: 15 },
        { label: '5/5', value: 1, isCorrect: false, numerator: 5, denominator: 5 },
        { label: '3/5', value: 0.6, isCorrect: false, numerator: 3, denominator: 5 },
      ],
      hint: '3 × 2/5 = 6/5! Cinco quintos fundem-se em 1 lingote inteiro (5/5) e ainda sobra 1/5!',
      explanation: 'Fusão completa! 3 × 2/5 = 6/5, que forma 1 lingote inteiro + 1/5 (1 1/5)!',
    },
    {
      stepTitle: 'Etapa 3 · Multiplicação com Simplificação',
      question:
        'Cada lâmina cerimonial usa 3/8 de barra. Qual o total de metal para forjar 4 lâminas?',
      visualType: 'bar',
      theme: 'lava_ingot',
      numerator: 12,
      denominator: 8,
      simplifiedNumerator: 3,
      simplifiedDenominator: 2,
      answerMode: 'options',
      multiplicationSpec: {
        kind: 'repeated_addition',
        multiplier: 4,
        unitNumerator: 3,
        unitDenominator: 8,
        totalNumerator: 12,
        totalDenominator: 8,
        itemLabel: 'lâmina',
      },
      options: [
        { label: '1 1/2 (3/2)', value: 1.5, isCorrect: true, numerator: 3, denominator: 2 },
        { label: '12/32', value: 12 / 32, isCorrect: false, numerator: 12, denominator: 32 },
        { label: '7/8', value: 7 / 8, isCorrect: false, numerator: 7, denominator: 8 },
        { label: '1 1/4', value: 1.25, isCorrect: false, numerator: 5, denominator: 4 },
      ],
      hint: '4 × 3/8 = 12/8. Simplificando por 4 obtemos 3/2 — ou seja, 1 lingote inteiro e mais 1/2!',
      explanation: 'Forja magistral! 4 × 3/8 = 12/8 = 3/2 = 1 1/2 barras de ferro vulcânico!',
    },
  ],
};

/**
 * Missão 11/23: O Treinador de Rugby Oni Goro (Multiplicação de Fração por Fração — Modelo de Área)
 */
export const LAVA_RUGBY_COACH_VILLAGER: VillagerDefinition = {
  id: 'goro_lava',
  name: 'Treinador Goro',
  title: 'Estrategista do Rugby de Cinzas',
  archetype: 'KITSUNE_FERREIRO',
  variantKey: 'coach_ember',
  variantColor: '#ff5400',
  biome: 'LAVA',
  biomeLabel: 'Campo de Lava',
  tileX: 95,
  tileY: 25,
  defaultFacing: 'DOWN',
  questId: LAVA_RUGBY_COACH_QUEST_ID,
  trophyId: 'trophy_obsidian_hammer',
  trophyName: 'Troféu da Prancheta Tática Oni',
  trophyColor: '#ffbd00',
  questType: 'FRACTION_QUIZ',
  fractionChallenge: {
    question:
      'Ajude o Treinador Goro a calcular áreas táticas multiplicando frações na grelha do relvado de cinzas!',
    alternatives: ['1/6', '2/5', '1/5'],
    correctIndex: 0,
    explanation:
      'Na grelha sobreposta, o denominador total é o número de quadrados da malha e o numerador é a área onde as duas cores se cruzam!',
  },
  hint: 'Encontre o Treinador Goro junto ao campo de treino a sul da Arena de Rugby (x: 95, y: 25).',
  dialoguePool: {
    notStarted: [
      '*PRIII!* Atenção ao quadro tático, Lucky! Estou a desenhar as zonas de ataque sobre o relvado de cinzas para o treino dos Oni.',
      'Quando só uma fração de uma zona já fracionada está livre de defensores, precisamos de cruzar largura e avanço na grelha! Vens calcular comigo?',
    ],
    inProgress: [
      'Olha para o cruzamento laranja brilhante na prancheta: ele mostra exatamente a fração do campo total!',
    ],
    completed: [
      '*PRIII!* Jogada ensaiada perfeita! Os pequenos espíritos de brasa já treinam passes na zona exata de ensaio!',
    ],
  },
};

export const LAVA_RUGBY_COACH_CHALLENGE: FractionChallenge = {
  id: LAVA_RUGBY_COACH_QUEST_ID,
  villagerId: LAVA_RUGBY_COACH_VILLAGER.id,
  villagerName: LAVA_RUGBY_COACH_VILLAGER.name,
  biome: 'LAVA',
  biomeLabel: 'Campo de Lava',
  trophyId: LAVA_RUGBY_COACH_VILLAGER.trophyId,
  trophyName: LAVA_RUGBY_COACH_VILLAGER.trophyName,
  kind: 'CHALLENGE',
  title: 'Missão 11/23: O Treinador de Rugby Goro',
  question:
    'A equipa controla 1/2 do campo e o corredor livre ocupa 1/3 dessa metade. Que fração do campo total está livre?',
  visualType: 'area_grid',
  theme: 'tactical_field',
  numerator: 1,
  denominator: 6,
  answerMode: 'options',
  multiplicationSpec: {
    kind: 'area_grid',
    firstNumerator: 1,
    firstDenominator: 2,
    secondNumerator: 1,
    secondDenominator: 3,
    widthLabel: 'Posse (1/2)',
    depthLabel: 'Corredor (1/3)',
  },
  options: [
    { label: '1/6', value: 1 / 6, isCorrect: true, numerator: 1, denominator: 6 },
    { label: '2/5', value: 0.4, isCorrect: false, numerator: 2, denominator: 5 },
    { label: '1/5', value: 0.2, isCorrect: false, numerator: 1, denominator: 5 },
    { label: '1/3', value: 1 / 3, isCorrect: false, numerator: 1, denominator: 3 },
  ],
  hint: 'A grelha tem 2 colunas × 3 linhas = 6 retângulos. Apenas 1 deles tem interseção laranja!',
  explanation: '1/2 × 1/3 = 1/6 do campo total livre para o arranque!',
  steps: [
    {
      stepTitle: 'Etapa 1 · Frações Unitárias na Prancheta',
      question:
        'A equipa controla 1/2 do campo e o corredor livre ocupa 1/3 dessa metade. Que fração do campo total está livre? (1/2 × 1/3)',
      visualType: 'area_grid',
      theme: 'tactical_field',
      numerator: 1,
      denominator: 6,
      answerMode: 'options',
      multiplicationSpec: {
        kind: 'area_grid',
        firstNumerator: 1,
        firstDenominator: 2,
        secondNumerator: 1,
        secondDenominator: 3,
        widthLabel: 'Posse (1/2)',
        depthLabel: 'Corredor (1/3)',
      },
      options: [
        { label: '1/6', value: 1 / 6, isCorrect: true, numerator: 1, denominator: 6 },
        { label: '2/5', value: 0.4, isCorrect: false, numerator: 2, denominator: 5 },
        { label: '1/5', value: 0.2, isCorrect: false, numerator: 1, denominator: 5 },
        { label: '1/3', value: 1 / 3, isCorrect: false, numerator: 1, denominator: 3 },
      ],
      hint: 'Conta os quadrados na interseção laranja (1) sobre os 6 quadrados totais da prancheta!',
      explanation: 'Abertura perfeita! 1/2 × 1/3 = 1/6 do campo de cinzas!',
    },
    {
      stepTitle: 'Etapa 2 · Numeradores Maiores que 1',
      question:
        'Os avançados cobrem 2/3 da largura e avançam 3/4 desse setor. Qual a área conquistada? (2/3 × 3/4)',
      visualType: 'area_grid',
      theme: 'tactical_field',
      numerator: 6,
      denominator: 12,
      simplifiedNumerator: 1,
      simplifiedDenominator: 2,
      answerMode: 'options',
      multiplicationSpec: {
        kind: 'area_grid',
        firstNumerator: 2,
        firstDenominator: 3,
        secondNumerator: 3,
        secondDenominator: 4,
        widthLabel: 'Largura (2/3)',
        depthLabel: 'Avanço (3/4)',
      },
      options: [
        { label: '1/2 (6/12)', value: 0.5, isCorrect: true, numerator: 1, denominator: 2 },
        { label: '5/7', value: 5 / 7, isCorrect: false, numerator: 5, denominator: 7 },
        { label: '3/8', value: 0.375, isCorrect: false, numerator: 3, denominator: 8 },
        { label: '5/12', value: 5 / 12, isCorrect: false, numerator: 5, denominator: 12 },
      ],
      hint: '2 colunas × 3 linhas formam 6 blocos laranja em 12 totais (6/12), que é exatamente metade (1/2)!',
      explanation: 'Grande avanço! 2/3 × 3/4 = 6/12, que simplifica exatamente para 1/2 do campo!',
    },
    {
      stepTitle: 'Etapa 3 · Aplicação Tática de Ensaio',
      question:
        'Calcula a zona de ensaio final de 3/5 de 2/3 do terreno. (3/5 × 2/3)',
      visualType: 'area_grid',
      theme: 'tactical_field',
      numerator: 6,
      denominator: 15,
      simplifiedNumerator: 2,
      simplifiedDenominator: 5,
      answerMode: 'options',
      multiplicationSpec: {
        kind: 'area_grid',
        firstNumerator: 3,
        firstDenominator: 5,
        secondNumerator: 2,
        secondDenominator: 3,
        widthLabel: 'Setor (3/5)',
        depthLabel: 'Ensaio (2/3)',
      },
      options: [
        { label: '2/5 (6/15)', value: 0.4, isCorrect: true, numerator: 2, denominator: 5 },
        { label: '5/8', value: 5 / 8, isCorrect: false, numerator: 5, denominator: 8 },
        { label: '3/15', value: 0.2, isCorrect: false, numerator: 3, denominator: 15 },
        { label: '4/5', value: 0.8, isCorrect: false, numerator: 4, denominator: 5 },
      ],
      hint: 'Na grelha 5×3 = 15, a interseção tem 3×2 = 6 células (6/15). Dividindo em cima e embaixo por 3 dá 2/5!',
      explanation: 'ENSAIO ONI! 3/5 × 2/3 = 6/15 = 2/5 do terreno tático!',
    },
  ],
};

/**
 * Missão 12/24: A Alquimista de Obsidiana Kagura (Divisão de Frações — Quantas Partes Cabem no Todo?)
 */
export const LAVA_ALCHEMIST_VILLAGER: VillagerDefinition = {
  id: 'kagura_lava',
  name: 'Alquimista Kagura',
  title: 'Mestra dos Elixires de Obsidiana',
  archetype: 'KITSUNE_FERREIRO',
  variantKey: 'alchemist_kagura',
  variantColor: '#00f5d4',
  biome: 'LAVA',
  biomeLabel: 'Campo de Lava',
  tileX: 110,
  tileY: 23,
  defaultFacing: 'DOWN',
  questId: LAVA_ALCHEMIST_QUEST_ID,
  trophyId: 'trophy_cyan_alembic',
  trophyName: 'Troféu do Alambique Ciano-Magma',
  trophyColor: '#00f5d4',
  questType: 'FRACTION_QUIZ',
  fractionChallenge: {
    question:
      'Ajude a Alquimista Kagura a calcular quantas doses exatas cabem nos frascos de Elixir de Resistência ao Calor!',
    alternatives: ['8 frascos', '4 frascos', '6 frascos'],
    correctIndex: 0,
    explanation:
      'Dividir por uma fração é medir quantas vezes o frasco pequeno cabe no reservatório principal!',
  },
  hint: 'Visite a Alquimista Kagura junto ao géiser sudeste a leste da Arena de Rugby (x: 110, y: 23).',
  dialoguePool: {
    notStarted: [
      '*BLUB-BLUB!* Cuidado com os vapores, Lucky! Estou a destilar Elixir de Resistência ao Calor para os atletas da ilha suportarem a arena vulcânica.',
      'Mas os meus frascos pequenos têm capacidades fracionárias diferentes! Podes ajudar-me a calcular quantas doses exatas consigo encher a partir destes reservatórios de lava purificada?',
    ],
    inProgress: [
      'Compara o volume do reservatório magmático em cima com o tamanho do frasco divisor em baixo! Se precisares de visualizar cada corte, ativa o botão Dica!',
    ],
    completed: [
      '*SHIIIING!* Os frascos da bancada brilham em ciano-magma e os três caldeirões estão a ferver na medida certa, Lucky!',
      'Escuta esta dica tática para a Arena de Rugby: os Irmãos Oni avançam juntos como um muro duplo, mas demoram a mudar de faixa — finta para a faixa oposta logo após o primeiro impulso deles!',
    ],
  },
};

export const LAVA_ALCHEMIST_CHALLENGE: FractionChallenge = {
  id: LAVA_ALCHEMIST_QUEST_ID,
  villagerId: LAVA_ALCHEMIST_VILLAGER.id,
  villagerName: LAVA_ALCHEMIST_VILLAGER.name,
  biome: 'LAVA',
  biomeLabel: 'Campo de Lava',
  trophyId: LAVA_ALCHEMIST_VILLAGER.trophyId,
  trophyName: LAVA_ALCHEMIST_VILLAGER.trophyName,
  kind: 'CHALLENGE',
  title: 'Missão 12/24: A Alquimista de Obsidiana',
  question:
    'Tens 2 litros inteiros de elixir e cada frasco pequeno leva 1/4 de litro. Quantos frascos consegues encher?',
  visualType: 'division_measure',
  theme: 'alchemy_flask',
  numerator: 8,
  denominator: 1,
  answerMode: 'options',
  divisionSpec: {
    dividendNumerator: 2,
    dividendDenominator: 1,
    divisorNumerator: 1,
    divisorDenominator: 4,
    expectedDoses: 8,
    containerLabel: '2 litros inteiros nos cilindros',
    doseLabel: 'frasco',
  },
  options: [
    { label: '8 frascos', value: 8, isCorrect: true, numerator: 8, denominator: 1 },
    { label: '4 frascos', value: 4, isCorrect: false, numerator: 4, denominator: 1 },
    { label: '6 frascos', value: 6, isCorrect: false, numerator: 6, denominator: 1 },
    { label: '2 frascos', value: 2, isCorrect: false, numerator: 2, denominator: 1 },
  ],
  hint: 'Cada cilindro de 1 litro divide-se em 4 quartos (1/4). Em 2 cilindros cabem 2 × 4 = 8 frascos!',
  explanation: '2 ÷ 1/4 = 8 frascos cheios! Como 1/4 é menor que 1, cabem 4 doses em cada litro.',
  steps: [
    {
      stepTitle: 'Etapa 1 · Inteiro Dividido por Fração Unitária',
      question:
        'Tens 2 litros inteiros de elixir e cada frasco pequeno leva 1/4 de litro. Quantos frascos consegues encher?',
      visualType: 'division_measure',
      theme: 'alchemy_flask',
      numerator: 8,
      denominator: 1,
      answerMode: 'options',
      divisionSpec: {
        dividendNumerator: 2,
        dividendDenominator: 1,
        divisorNumerator: 1,
        divisorDenominator: 4,
        expectedDoses: 8,
        containerLabel: '2 litros inteiros (2 cilindros)',
        doseLabel: 'frasco',
      },
      options: [
        { label: '8 frascos', value: 8, isCorrect: true, numerator: 8, denominator: 1 },
        { label: '4 frascos', value: 4, isCorrect: false, numerator: 4, denominator: 1 },
        { label: '6 frascos', value: 6, isCorrect: false, numerator: 6, denominator: 1 },
        { label: '2 frascos', value: 2, isCorrect: false, numerator: 2, denominator: 1 },
      ],
      hint: 'Cada cilindro de 1 litro tem 4 partes de 1/4. Conta as fatias numeradas de #1 a #8 nos 2 cilindros!',
      explanation: 'Destilação exata! 2 ÷ 1/4 = 8 frascos de resistência ao calor!',
    },
    {
      stepTitle: 'Etapa 2 · Fração Dividida por Fração Unitária',
      question:
        'Tens 3/4 de litro numa proveta e queres dividir em doses de 1/8 de litro. Quantas doses obténs?',
      visualType: 'division_measure',
      theme: 'alchemy_flask',
      numerator: 6,
      denominator: 1,
      answerMode: 'options',
      divisionSpec: {
        dividendNumerator: 3,
        dividendDenominator: 4,
        divisorNumerator: 1,
        divisorDenominator: 8,
        expectedDoses: 6,
        containerLabel: '3/4 de litro na proveta',
        doseLabel: 'dose',
      },
      options: [
        { label: '6 doses', value: 6, isCorrect: true, numerator: 6, denominator: 1 },
        { label: '3 doses', value: 3, isCorrect: false, numerator: 3, denominator: 1 },
        { label: '4 doses', value: 4, isCorrect: false, numerator: 4, denominator: 1 },
        { label: '8 doses', value: 8, isCorrect: false, numerator: 8, denominator: 1 },
      ],
      hint: 'Como 3/4 equivale a 6/8 na mesma escala, cabem exatamente 6 doses de 1/8 lá dentro!',
      explanation: 'Equilíbrio perfeito! 3/4 = 6/8, logo 3/4 ÷ 1/8 = 6 doses completas!',
    },
    {
      stepTitle: 'Etapa 3 · Fração Dividida por Fração Não-Unitária',
      question:
        'Um caldeirão contém 2/3 de litro de essência ígnea e cada ampola cerimonial exige 2/9 de litro. Quantas ampolas completas ficam cheias?',
      visualType: 'division_measure',
      theme: 'alchemy_flask',
      numerator: 3,
      denominator: 1,
      answerMode: 'options',
      divisionSpec: {
        dividendNumerator: 2,
        dividendDenominator: 3,
        divisorNumerator: 2,
        divisorDenominator: 9,
        expectedDoses: 3,
        containerLabel: '2/3 de litro no caldeirão',
        doseLabel: 'ampola',
      },
      options: [
        { label: '3 ampolas', value: 3, isCorrect: true, numerator: 3, denominator: 1 },
        { label: '4 ampolas', value: 4, isCorrect: false, numerator: 4, denominator: 1 },
        { label: '6 ampolas', value: 6, isCorrect: false, numerator: 6, denominator: 1 },
        { label: '2 ampolas', value: 2, isCorrect: false, numerator: 2, denominator: 1 },
      ],
      hint: 'Converte 2/3 para nonos: 2/3 = 6/9. Quantos blocos de 2/9 cabem dentro de 6/9?',
      explanation: 'Alquimia suprema! 2/3 = 6/9, e 6/9 ÷ 2/9 = 3 ampolas cerimoniais cheias!',
    },
  ],
};
