/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { VillagerDefinition } from './types';
import type { FractionChallenge } from './minigameManager';

export const MOUNTAIN_AINU_CLIMBER_QUEST_ID = 'q_mountain_ainu_climber';
export const MOUNTAIN_YUKIONNA_QUEST_ID = 'q_mountain_yukionna';

/**
 * Missão 7/23: O Alpinista Ainu Ezo (Soma de Frações com Denominadores Diferentes)
 */
export const MOUNTAIN_AINU_CLIMBER_VILLAGER: VillagerDefinition = {
  id: 'ezo_neve',
  name: 'Alpinista Ezo',
  title: 'Explorador Ainu das Cordas',
  archetype: 'YUKI_EXPLORER',
  variantKey: 'ainu_ezo',
  variantColor: '#e09f3e',
  biome: 'NEVE',
  biomeLabel: 'Montanha Nevada',
  tileX: 54,
  tileY: 24,
  defaultFacing: 'RIGHT',
  questId: MOUNTAIN_AINU_CLIMBER_QUEST_ID,
  trophyId: 'trophy_mountain_ainu_climber',
  trophyName: 'Troféu do Piolet e Corda Ainu',
  trophyColor: '#e09f3e',
  questType: 'FRACTION_QUIZ',
  fractionChallenge: {
    question:
      'Ajude o Alpinista Ezo a alinhar divisões e somar segmentos de corda de escalada com denominadores diferentes!',
    alternatives: ['3/4', '2/6', '2/4'],
    correctIndex: 0,
    explanation:
      'Para somar frações com denominadores diferentes, alinhamos as duas cordas em partes de mesmo tamanho (denominador comum) antes de somar!',
  },
  hint: 'Visite o Alpinista Ezo junto às fontes termais (Onsen) do acampamento base na Montanha Nevada (x: 54, y: 24).',
  dialoguePool: {
    notStarted: [
      'Iyairaikere, Lucky! Estou a preparar as cordas de segurança para a subida ao cume onde o Campeão Fukuro aguarda.',
      'Estes rolos vieram com marcações diferentes — metades, terços e quartos! Preciso da sua ajuda para alinhar as divisões e unir cada lance de corda.',
    ],
    inProgress: [
      'Dica alpina: toque no botão "Alinhar Divisões" no painel para subdividir as duas cordas em partes iguais antes de somar!',
    ],
    completed: [
      'Corda dupla presa com mosquetões ao longo do trilho rochoso inicial! Descanse um pouco perto do Onsen e suba rumo ao cume do Fukuro!',
    ],
  },
};

export const MOUNTAIN_CLIMBER_CHALLENGE: FractionChallenge = {
  id: MOUNTAIN_AINU_CLIMBER_QUEST_ID,
  villagerId: MOUNTAIN_AINU_CLIMBER_VILLAGER.id,
  villagerName: MOUNTAIN_AINU_CLIMBER_VILLAGER.name,
  biome: 'NEVE',
  biomeLabel: 'Montanha Nevada',
  trophyId: MOUNTAIN_AINU_CLIMBER_VILLAGER.trophyId,
  trophyName: MOUNTAIN_AINU_CLIMBER_VILLAGER.trophyName,
  kind: 'CHALLENGE',
  title: 'Missão 7/23: O Alpinista Ainu Ezo',
  question:
    'Para o primeiro lance de escalada, Ezo precisa de unir 1/2 de corda com 1/4 de corda extra. Quanto dá 1/2 + 1/4?',
  visualType: 'bar',
  theme: 'climbing_rope',
  numerator: 3,
  denominator: 4,
  answerMode: 'options',
  operationSpec: {
    operator: '+',
    left: { numerator: 1, denominator: 2, label: 'Corda Principal (1/2)' },
    right: { numerator: 1, denominator: 4, label: 'Corda Extra (1/4)' },
    commonDenominator: 4,
  },
  options: [
    { label: '3/4', value: 0.75, isCorrect: true, numerator: 3, denominator: 4 },
    { label: '2/6', value: 2 / 6, isCorrect: false, numerator: 2, denominator: 6 },
    { label: '2/4', value: 0.5, isCorrect: false, numerator: 2, denominator: 4 },
    { label: '1/4', value: 0.25, isCorrect: false, numerator: 1, denominator: 4 },
  ],
  hint: 'Clique em "Alinhar Divisões" para converter 1/2 em 2/4 e somar 2/4 + 1/4!',
  explanation: '1/2 equivale a 2/4. Somando 2/4 + 1/4 obtemos exatamente 3/4 de corda trançada!',
  steps: [
    {
      stepTitle: 'Etapa 1 · Um Denominador Múltiplo do Outro',
      question:
        'Para o primeiro lance no paredão, Ezo une 1/2 de corda com 1/4 de extensão. Alinhe as divisões: quanto dá 1/2 + 1/4?',
      visualType: 'bar',
      theme: 'climbing_rope',
      numerator: 3,
      denominator: 4,
      answerMode: 'options',
      operationSpec: {
        operator: '+',
        left: { numerator: 1, denominator: 2, label: 'Corda 1' },
        right: { numerator: 1, denominator: 4, label: 'Corda 2' },
        commonDenominator: 4,
      },
      options: [
        { label: '3/4', value: 0.75, isCorrect: true, numerator: 3, denominator: 4 },
        { label: '2/6', value: 2 / 6, isCorrect: false, numerator: 2, denominator: 6 },
        { label: '2/4', value: 0.5, isCorrect: false, numerator: 2, denominator: 4 },
        { label: '1/4', value: 0.25, isCorrect: false, numerator: 1, denominator: 4 },
      ],
      hint: 'Use "Alinhar Divisões": 1/2 subdivide-se exatamente em 2/4. Agora some 2/4 + 1/4!',
      explanation: 'Mosquetão travado! 1/2 = 2/4, e 2/4 + 1/4 = 3/4!',
    },
    {
      stepTitle: 'Etapa 2 · Terços e Sextos',
      question:
        'Agora precisamos unir 1/3 de ração térmica com mais 1/6 de reserva. Qual o total de 1/3 + 1/6?',
      visualType: 'bar',
      theme: 'climbing_rope',
      numerator: 3,
      denominator: 6,
      simplifiedNumerator: 1,
      simplifiedDenominator: 2,
      answerMode: 'options',
      operationSpec: {
        operator: '+',
        left: { numerator: 1, denominator: 3, label: 'Ração Base' },
        right: { numerator: 1, denominator: 6, label: 'Ração Extra' },
        commonDenominator: 6,
      },
      options: [
        { label: '3/6', value: 0.5, isCorrect: true, numerator: 3, denominator: 6 },
        { label: '1/2', value: 0.5, isCorrect: true, numerator: 1, denominator: 2 },
        { label: '2/9', value: 2 / 9, isCorrect: false, numerator: 2, denominator: 9 },
        { label: '4/6', value: 4 / 6, isCorrect: false, numerator: 4, denominator: 6 },
      ],
      hint: 'Alinhe em sextos: 1/3 equivale a 2/6. Somando 2/6 + 1/6 temos 3/6 (que também vale 1/2)!',
      explanation: 'Excelente! 1/3 + 1/6 = 2/6 + 1/6 = 3/6, que simplificando equivale a 1/2!',
    },
    {
      stepTitle: 'Etapa 3 · Denominadores Primos entre Si',
      question:
        'Para fixar a corda mestra no trilho rochoso, combine 1/2 com 1/3 de corda de segurança. Quanto resulta 1/2 + 1/3?',
      visualType: 'bar',
      theme: 'climbing_rope',
      numerator: 5,
      denominator: 6,
      answerMode: 'options',
      operationSpec: {
        operator: '+',
        left: { numerator: 1, denominator: 2, label: 'Lance Esquerdo' },
        right: { numerator: 1, denominator: 3, label: 'Lance Direito' },
        commonDenominator: 6,
      },
      options: [
        { label: '5/6', value: 5 / 6, isCorrect: true, numerator: 5, denominator: 6 },
        { label: '2/5', value: 0.4, isCorrect: false, numerator: 2, denominator: 5 },
        { label: '3/6', value: 0.5, isCorrect: false, numerator: 3, denominator: 6 },
        { label: '4/6', value: 4 / 6, isCorrect: false, numerator: 4, denominator: 6 },
      ],
      hint: 'Subdivida ambas as cordas em 6 partes iguais: 1/2 = 3/6 e 1/3 = 2/6. Some 3/6 + 2/6!',
      explanation: 'Corda mestra fixada! 1/2 + 1/3 = 3/6 + 2/6 = 5/6 com mosquetões firmes no trilho!',
    },
  ],
};

/**
 * Missão 8/23: A Espírito Yuki-onna (Subtração de Frações com Denominadores Diferentes)
 */
export const MOUNTAIN_YUKIONNA_VILLAGER: VillagerDefinition = {
  id: 'yukionna_neve',
  name: 'Espírito Yuki-onna',
  title: 'Escultora da Cascata Gelada',
  archetype: 'YUKI_EXPLORER',
  variantKey: 'yuki_ice',
  variantColor: '#38bdf8',
  biome: 'NEVE',
  biomeLabel: 'Montanha Nevada',
  tileX: 46,
  tileY: 16,
  defaultFacing: 'RIGHT',
  questId: MOUNTAIN_YUKIONNA_QUEST_ID,
  trophyId: 'trophy_mountain_yukionna',
  trophyName: 'Troféu da Ponte de Gelo Cristalino',
  trophyColor: '#7dd3fc',
  questType: 'FRACTION_QUIZ',
  fractionChallenge: {
    question:
      'Ajude a Espírito Yuki-onna a esculpir blocos de gelo subtraindo frações com denominadores diferentes para erguer a ponte glacial!',
    alternatives: ['1/4', '2/4', '1/2'],
    correctIndex: 0,
    explanation:
      'Ao alinhar os blocos de gelo para o mesmo denominador, podemos subtrair exatamente a parte que sobra sem rachar o cristal!',
  },
  hint: 'Encontre a Espírito Yuki-onna junto à cascata congelada na encosta oeste da Montanha Nevada (x: 46, y: 16).',
  dialoguePool: {
    notStarted: [
      'Que brisa cristalina sopra desta cascata congelada... Estou a esculpir blocos de gelo para erguer uma ponte sobre a fenda glacial norte.',
      'Mas os blocos vieram grandes demais! Se você me ajudar a talhar as frações exatas antes de encaixá-los, nenhum cristal vai rachar.',
    ],
    inProgress: [
      'Use o botão "Alinhar Divisões" para comparar os blocos de gelo no mesmo denominador antes de subtrair!',
    ],
    completed: [
      'Majestoso como um cristal sem falhas! A ponte de gelo azul translúcido agora brilha sobre a fenda glacial norte — atravesse-a quando quiser!',
    ],
  },
};

export const MOUNTAIN_YUKIONNA_CHALLENGE: FractionChallenge = {
  id: MOUNTAIN_YUKIONNA_QUEST_ID,
  villagerId: MOUNTAIN_YUKIONNA_VILLAGER.id,
  villagerName: MOUNTAIN_YUKIONNA_VILLAGER.name,
  biome: 'NEVE',
  biomeLabel: 'Montanha Nevada',
  trophyId: MOUNTAIN_YUKIONNA_VILLAGER.trophyId,
  trophyName: MOUNTAIN_YUKIONNA_VILLAGER.trophyName,
  kind: 'CHALLENGE',
  title: 'Missão 8/23: A Espírito Yuki-onna',
  question:
    'De um bloco de gelo com 3/4 de espessura, precisamos esculpir 1/2 para o encaixe da ponte. Quanto resta do bloco?',
  visualType: 'bar',
  theme: 'glacial_ice',
  numerator: 1,
  denominator: 4,
  answerMode: 'options',
  operationSpec: {
    operator: '-',
    left: { numerator: 3, denominator: 4, label: 'Bloco Inicial' },
    right: { numerator: 1, denominator: 2, label: 'Parte Esculpida' },
    commonDenominator: 4,
  },
  options: [
    { label: '1/4', value: 0.25, isCorrect: true, numerator: 1, denominator: 4 },
    { label: '2/2', value: 1, isCorrect: false, numerator: 2, denominator: 2 },
    { label: '2/4', value: 0.5, isCorrect: false, numerator: 2, denominator: 4 },
    { label: '1/2', value: 0.5, isCorrect: false, numerator: 1, denominator: 2 },
  ],
  hint: 'Alinhe os blocos em quartos: 1/2 equivale a 2/4. Quanto resta ao subtrair 3/4 - 2/4?',
  explanation: '3/4 - 1/2 = 3/4 - 2/4 = 1/4 de gelo cristalino restante!',
  steps: [
    {
      stepTitle: 'Etapa 1 · Quartos e Metades',
      question:
        'De um bloco de gelo com 3/4 de espessura, esculpimos 1/2 (2/4). Quanto resta do bloco de gelo?',
      visualType: 'bar',
      theme: 'glacial_ice',
      numerator: 1,
      denominator: 4,
      answerMode: 'options',
      operationSpec: {
        operator: '-',
        left: { numerator: 3, denominator: 4, label: 'Bloco Original' },
        right: { numerator: 1, denominator: 2, label: 'Talhe a Remover' },
        commonDenominator: 4,
      },
      options: [
        { label: '1/4', value: 0.25, isCorrect: true, numerator: 1, denominator: 4 },
        { label: '2/2', value: 1, isCorrect: false, numerator: 2, denominator: 2 },
        { label: '2/4', value: 0.5, isCorrect: false, numerator: 2, denominator: 4 },
        { label: '1/2', value: 0.5, isCorrect: false, numerator: 1, denominator: 2 },
      ],
      hint: 'Clique em "Alinhar Divisões": 1/2 vira 2/4. Tirando 2/4 de 3/4, sobra 1/4!',
      explanation: 'Corte limpo! 3/4 - 1/2 = 3/4 - 2/4 = 1/4!',
    },
    {
      stepTitle: 'Etapa 2 · Sextos e Terços',
      question:
        'De uma viga de gelo de 5/6, removemos 1/3 (2/6) que estava irregular. Quanto sobra da viga?',
      visualType: 'bar',
      theme: 'glacial_ice',
      numerator: 3,
      denominator: 6,
      simplifiedNumerator: 1,
      simplifiedDenominator: 2,
      answerMode: 'options',
      operationSpec: {
        operator: '-',
        left: { numerator: 5, denominator: 6, label: 'Viga de Gelo' },
        right: { numerator: 1, denominator: 3, label: 'Excesso (1/3)' },
        commonDenominator: 6,
      },
      options: [
        { label: '3/6', value: 0.5, isCorrect: true, numerator: 3, denominator: 6 },
        { label: '1/2', value: 0.5, isCorrect: true, numerator: 1, denominator: 2 },
        { label: '4/3', value: 4 / 3, isCorrect: false, numerator: 4, denominator: 3 },
        { label: '2/6', value: 2 / 6, isCorrect: false, numerator: 2, denominator: 6 },
      ],
      hint: 'Alinhe em sextos: 1/3 vale 2/6. Subtraindo 5/6 - 2/6 restam 3/6 (ou 1/2)!',
      explanation: 'Brilhante! 5/6 - 1/3 = 5/6 - 2/6 = 3/6, que também equivale a 1/2!',
    },
    {
      stepTitle: 'Etapa 3 · Subdivisão em Doze Avos',
      question:
        'De um cristal central de 3/4, talhe exatamente 1/3 para travar o arco da ponte. Qual a fração restante?',
      visualType: 'bar',
      theme: 'glacial_ice',
      numerator: 5,
      denominator: 12,
      answerMode: 'options',
      operationSpec: {
        operator: '-',
        left: { numerator: 3, denominator: 4, label: 'Cristal Bruto' },
        right: { numerator: 1, denominator: 3, label: 'Parte Talhada' },
        commonDenominator: 12,
      },
      options: [
        { label: '5/12', value: 5 / 12, isCorrect: true, numerator: 5, denominator: 12 },
        { label: '2/1', value: 2, isCorrect: false, numerator: 2, denominator: 1 },
        { label: '4/12', value: 4 / 12, isCorrect: false, numerator: 4, denominator: 12 },
        { label: '7/12', value: 7 / 12, isCorrect: false, numerator: 7, denominator: 12 },
      ],
      hint: 'Ative "Alinhar Divisões": 3/4 = 9/12 e 1/3 = 4/12. Agora subtraia 9/12 - 4/12!',
      explanation: 'Ponte concluída! 3/4 - 1/3 = 9/12 - 4/12 = 5/12 de cristal azul translúcido!',
    },
  ],
};

export const MOUNTAIN_ONSEN_GUARDIAN_QUEST_ID = 'q_mountain_onsen_guardian';

/**
 * Missão 9/23: O Guardião das Termas Onsen (Fração de uma Quantidade / Conjunto Discreto)
 */
export const MOUNTAIN_ONSEN_GUARDIAN_VILLAGER: VillagerDefinition = {
  id: 'saru_neve',
  name: 'Guardião Saru',
  title: 'Sábio das Termas Onsen',
  archetype: 'YUKI_EXPLORER',
  variantKey: 'saru_onsen',
  variantColor: '#f77f00',
  biome: 'NEVE',
  biomeLabel: 'Montanha Nevada',
  tileX: 66,
  tileY: 20,
  defaultFacing: 'RIGHT',
  questId: MOUNTAIN_ONSEN_GUARDIAN_QUEST_ID,
  trophyId: 'trophy_mountain_onsen_guardian',
  trophyName: 'Troféu das Termas Onsen',
  trophyColor: '#fcbf49',
  questType: 'FRACTION_QUIZ',
  fractionChallenge: {
    question:
      'Ajude o Guardião Saru a calcular a fração exata de pedras vulcânicas, yuzu e cristais para reaquecer as termas Onsen!',
    alternatives: ['3 pedras', '2 pedras', '6 pedras'],
    correctIndex: 0,
    explanation:
      'Para encontrar a fração de uma quantidade, dividimos o total em grupos iguais pelo denominador e contamos quantos grupos o numerador indica!',
  },
  hint: 'Encontre o Guardião Saru junto às fontes termais a leste do acampamento base da Montanha Nevada (x: 66, y: 20).',
  dialoguePool: {
    notStarted: [
      '*Uki-ki...* Bem-vinda às termas sagradas, Lucky! Uma nevasca repentina está a arrefecer as águas do nosso Onsen.',
      'Para devolver o calor e o perfume cítrico às piscinas, preciso que distribuas uma fração exata de pedras vulcânicas aquecidas e frutos yuzu!',
    ],
    inProgress: [
      'Olha como os itens estão organizados em colunas iguais! Cada coluna vale 1 parte do denominador — ativa a Dica para ver as molduras de cada grupo!',
    ],
    completed: [
      '*Aaaah...* O vapor quente voltou a borbulhar e os macacos-da-neve já relaxam felizes! Toma cuidado ao enfrentar o Campeão Fukuro lá no cume: observa os ventos cruzados e escolhe sempre a fenda com a razão equivalente exata!',
    ],
  },
};

export const MOUNTAIN_ONSEN_CHALLENGE: FractionChallenge = {
  id: MOUNTAIN_ONSEN_GUARDIAN_QUEST_ID,
  villagerId: MOUNTAIN_ONSEN_GUARDIAN_VILLAGER.id,
  villagerName: MOUNTAIN_ONSEN_GUARDIAN_VILLAGER.name,
  biome: 'NEVE',
  biomeLabel: 'Montanha Nevada',
  trophyId: MOUNTAIN_ONSEN_GUARDIAN_VILLAGER.trophyId,
  trophyName: MOUNTAIN_ONSEN_GUARDIAN_VILLAGER.trophyName,
  kind: 'CHALLENGE',
  title: 'Missão 9/23: O Guardião das Termas Onsen',
  question:
    'Coloca 1/3 das 9 pedras vulcânicas aquecidas na piscina norte. Quantas pedras são necessárias?',
  visualType: 'set',
  theme: 'thermal_stones',
  numerator: 1,
  denominator: 3,
  setTotalItems: 9,
  setItemVariant: 'stone',
  answerMode: 'options',
  options: [
    { label: '2 pedras', value: 2, isCorrect: false },
    { label: '3 pedras', value: 3, isCorrect: true },
    { label: '4 pedras', value: 4, isCorrect: false },
    { label: '6 pedras', value: 6, isCorrect: false },
  ],
  hint: 'As 9 pedras formam 3 colunas iguais de 3 pedras cada. Quanto vale 1 coluna destacada?',
  explanation: '1/3 de 9 = 9 ÷ 3 = 3 pedras vulcânicas incandescentes!',
  steps: [
    {
      stepTitle: 'Etapa 1 · Fração Unitária de uma Quantidade',
      question:
        'Coloca 1/3 das 9 pedras vulcânicas aquecidas na piscina norte. Quantas pedras são necessárias?',
      visualType: 'set',
      theme: 'thermal_stones',
      numerator: 1,
      denominator: 3,
      setTotalItems: 9,
      setItemVariant: 'stone',
      answerMode: 'options',
      options: [
        { label: '2 pedras', value: 2, isCorrect: false },
        { label: '3 pedras', value: 3, isCorrect: true },
        { label: '4 pedras', value: 4, isCorrect: false },
        { label: '6 pedras', value: 6, isCorrect: false },
      ],
      hint: 'Repara nas 3 colunas iguais: dividir 9 pedras em 3 grupos dá 3 pedras em cada coluna!',
      explanation: 'Água a aquecer! 1/3 de 9 pedras são exatamente 3 pedras vulcânicas!',
    },
    {
      stepTitle: 'Etapa 2 · Fração Própria de um Conjunto',
      question:
        'Espalha 3/4 das 12 tangerinas aromáticas yuzu pela água quente. Quantas tangerinas deves usar?',
      visualType: 'set',
      theme: 'onsen_yuzu',
      numerator: 3,
      denominator: 4,
      setTotalItems: 12,
      setItemVariant: 'yuzu',
      answerMode: 'options',
      options: [
        { label: '6 tangerinas', value: 6, isCorrect: false },
        { label: '8 tangerinas', value: 8, isCorrect: false },
        { label: '9 tangerinas', value: 9, isCorrect: true },
        { label: '10 tangerinas', value: 10, isCorrect: false },
      ],
      hint: 'Com 12 tangerinas em 4 colunas, cada coluna tem 3 tangerinas (1/4 = 3). Conta as 3 colunas douradas!',
      explanation: 'Que aroma delicioso! 3/4 de 12 = 3 grupos de 3 = 9 tangerinas yuzu!',
    },
    {
      stepTitle: 'Etapa 3 · Partição em Quintos',
      question:
        'Para selar o calor antes da tempestade, ativa 2/5 dos 20 cristais termais da gruta. Quantos cristais acendem?',
      visualType: 'set',
      theme: 'thermal_stones',
      numerator: 2,
      denominator: 5,
      setTotalItems: 20,
      setItemVariant: 'crystal',
      answerMode: 'options',
      options: [
        { label: '4 cristais', value: 4, isCorrect: false },
        { label: '5 cristais', value: 5, isCorrect: false },
        { label: '8 cristais', value: 8, isCorrect: true },
        { label: '10 cristais', value: 10, isCorrect: false },
      ],
      hint: '20 cristais divididos em 5 colunas iguais dão 4 cristais por coluna (1/5 = 4). Soma 2 colunas!',
      explanation: 'Termas Onsen seladas com calor sagrado! 2/5 de 20 = 2 × 4 = 8 cristais termais!',
    },
  ],
};

