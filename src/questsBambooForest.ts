/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { VillagerDefinition } from './types';
import type { FractionChallenge } from './minigameManager';

export const BAMBOO_WOODCUTTER_QUEST_ID = 'q_bamboo_woodcutter';
export const BAMBOO_KODAMA_QUEST_ID = 'q_bamboo_kodama';
export const BAMBOO_TEA_MASTER_QUEST_ID = 'q_bamboo_tea_master';

export const BAMBOO_REPAIRABLE_FENCE_TILE = {
  stumpTileX: 23,
  stumpTileY: 26,
  fenceTileX: 25,
  fenceTileY: 26,
};

export const BAMBOO_KODAMA_CIRCLE_TILE = {
  centerTileX: 10,
  centerTileY: 18,
};

export const BAMBOO_TEA_TABLE_TILE = {
  tableTileX: 29,
  tableTileY: 34,
};

/**
 * Missão 1/23: O Lenhador da Floresta de Bambu
 * Foco pedagógico: Frações Equivalentes com canas de bambu (1/2 = 2/4, 2/3 = 4/6, 3/4 = 6/8)
 */
export const BAMBOO_WOODCUTTER_VILLAGER: VillagerDefinition = {
  id: 'kenta_bambu',
  name: 'Lenhador Kenta',
  title: 'Carpinteiro da Floresta',
  archetype: 'ALDEAO_QUIMONO',
  variantKey: 'woodcutter_kenta',
  variantColor: '#15803d',
  biome: 'BAMBU',
  biomeLabel: 'Floresta de Bambu',
  tileX: 24,
  tileY: 26,
  defaultFacing: 'DOWN',
  questId: BAMBOO_WOODCUTTER_QUEST_ID,
  trophyId: 'trophy_bamboo_woodcutter',
  trophyName: 'Troféu do Lenhador de Bambu',
  trophyColor: '#2ecc71',
  questType: 'FRACTION_QUIZ',
  fractionChallenge: {
    question:
      'Ajude o Lenhador Kenta a encontrar canas de bambu com frações equivalentes para reconstruir a cerca do Dojo!',
    alternatives: ['2/4', '1/4', '3/4'],
    correctIndex: 0,
    explanation:
      'Frações equivalentes representam exatamente o mesmo comprimento total mesmo com cortes diferentes!',
  },
  hint: 'Converse com o Lenhador Kenta próximo à ponte de entrada da Floresta de Bambu e complete as 3 etapas de equivalência.',
  dialoguePool: {
    notStarted: [
      'Olá, Lucky! Preciso consertar esta cerca partida do Dojo, mas as tábuas e canas de bambu aqui têm cortes de tamanhos diferentes!',
      'Tenho uma cana-mestre cortada em 1/2. Ajude-me a escolher as canas equivalentes com exatamente o mesmo comprimento!',
    ],
    inProgress: [
      'Lembre-se: duas frações são equivalentes quando cobrem exatamente o mesmo comprimento na cana de bambu!',
      'Compare o tamanho da parte verde nas canas divididas em quartos, sextos e oitavos.',
    ],
    completed: [
      'Incrível, Lucky! A cerca do Dojo ficou novinha em folha com esses encaixes perfeitos de bambu!',
      'Dica de amigo sobre o Campeão Tengu: na quadra de Tênis de Mesa, ele devolve bolas com frações simplificadas bem rápido — mantenha o olhar nos denominadores!',
    ],
  },
};

export const BAMBOO_WOODCUTTER_CHALLENGE: FractionChallenge = {
  id: BAMBOO_WOODCUTTER_QUEST_ID,
  villagerId: BAMBOO_WOODCUTTER_VILLAGER.id,
  villagerName: BAMBOO_WOODCUTTER_VILLAGER.name,
  biome: 'BAMBU',
  biomeLabel: 'Floresta de Bambu',
  trophyId: BAMBOO_WOODCUTTER_VILLAGER.trophyId,
  trophyName: BAMBOO_WOODCUTTER_VILLAGER.trophyName,
  kind: 'CHALLENGE',
  title: 'Missão 1/23: O Lenhador da Floresta de Bambu',
  question:
    'Encontre a cana de bambu dividida em quartos que tem exatamente o mesmo comprimento de 1/2 da cana-mestre.',
  visualType: 'bar',
  theme: 'bamboo',
  numerator: 1,
  denominator: 2,
  answerMode: 'options',
  options: [
    { label: '1/4', value: 0.25, isCorrect: false, numerator: 1, denominator: 4 },
    { label: '2/4', value: 0.5, isCorrect: true, numerator: 2, denominator: 4 },
    { label: '3/4', value: 0.75, isCorrect: false, numerator: 3, denominator: 4 },
    { label: '4/4', value: 1, isCorrect: false, numerator: 4, denominator: 4 },
  ],
  hint: 'Observe metade da cana-mestre: quantos pedaços de 1/4 juntos formam a mesma metade verde?',
  explanation: '2/4 ocupam exatamente metade da cana, assim como 1/2!',
  steps: [
    {
      stepTitle: 'Etapa 1 · Equivalência Visual Direta',
      question:
        'A cana-mestre tem 1/2 preenchido em verde. Qual cana dividida em quartos tem exatamente o mesmo comprimento?',
      visualType: 'bar',
      theme: 'bamboo',
      numerator: 1,
      denominator: 2,
      optionVisualMode: 'bamboo_bar',
      options: [
        { label: '1/4', value: 0.25, isCorrect: false, numerator: 1, denominator: 4 },
        { label: '2/4', value: 0.5, isCorrect: true, numerator: 2, denominator: 4 },
        { label: '3/4', value: 0.75, isCorrect: false, numerator: 3, denominator: 4 },
        { label: '4/4', value: 1, isCorrect: false, numerator: 4, denominator: 4 },
      ],
      hint: 'Se você partir cada metade em 2 pedaços iguais, 1 parte de 2 vira 2 partes de 4 (2/4)!',
      explanation: 'Muito bem! 1/2 e 2/4 têm exatamente o mesmo comprimento!',
    },
    {
      stepTitle: 'Etapa 2 · Subdivisão Maior',
      question:
        'Agora Kenta precisa substituir uma tábua de 2/3. Selecione a cana equivalente dividida em sextos:',
      visualType: 'bar',
      theme: 'bamboo',
      numerator: 2,
      denominator: 3,
      optionVisualMode: 'bamboo_bar',
      options: [
        { label: '2/6', value: 2 / 6, isCorrect: false, numerator: 2, denominator: 6 },
        { label: '3/6', value: 0.5, isCorrect: false, numerator: 3, denominator: 6 },
        { label: '4/6', value: 4 / 6, isCorrect: true, numerator: 4, denominator: 6 },
        { label: '5/6', value: 5 / 6, isCorrect: false, numerator: 5, denominator: 6 },
      ],
      hint: 'Como 6 é o dobro de 3, multiplique também o numerador 2 por 2 para alinhar os nós!',
      explanation: 'Exato! Cada terço vale 2 sextos, então 2/3 equivalem a 4/6!',
    },
    {
      stepTitle: 'Etapa 3 · Encaixe Numérico na Cerca',
      question:
        'Para o último encaixe perfeito, compare a cana 3/4 com a cana dividida em oitavos (?/8). Qual fração completa o encaixe?',
      visualType: 'bar',
      theme: 'bamboo',
      numerator: 3,
      denominator: 4,
      secondaryVisual: {
        numerator: 0,
        denominator: 8,
        label: 'Cana de Encaixe (?/8)',
        mysteryNumerator: true,
      },
      optionVisualMode: 'text',
      options: [
        { label: '4/8', value: 0.5, isCorrect: false, numerator: 4, denominator: 8 },
        { label: '5/8', value: 0.625, isCorrect: false, numerator: 5, denominator: 8 },
        { label: '6/8', value: 0.75, isCorrect: true, numerator: 6, denominator: 8 },
        { label: '7/8', value: 0.875, isCorrect: false, numerator: 7, denominator: 8 },
      ],
      hint: 'Alinhe o fim da marca verde de 3/4 com os blocos da barra de baixo: cada 1/4 cobre 2 oitavos (3 × 2 = 6)!',
      explanation: 'Encaixe perfeito! 3/4 = 6/8 — a cerca da Floresta de Bambu está restaurada!',
    },
  ],
};

/**
 * Missão 2/23: O Espírito Kodama Perdido
 * Foco pedagógico: Comparação de Frações (mesmo denominador, mesmo numerador e denominadores diferentes)
 */
export const BAMBOO_KODAMA_VILLAGER: VillagerDefinition = {
  id: 'sora_bambu',
  name: 'Kodama Sora',
  title: 'Espírito do Círculo Antigo',
  archetype: 'KODAMA',
  variantKey: 'kodama_sora',
  variantColor: '#a7f3d0',
  biome: 'BAMBU',
  biomeLabel: 'Floresta de Bambu',
  tileX: BAMBOO_KODAMA_CIRCLE_TILE.centerTileX,
  tileY: BAMBOO_KODAMA_CIRCLE_TILE.centerTileY,
  defaultFacing: 'DOWN',
  questId: BAMBOO_KODAMA_QUEST_ID,
  trophyId: 'trophy_bamboo_kodama',
  trophyName: 'Troféu dos Irmãos Kodama',
  trophyColor: '#00f5d4',
  questType: 'FRACTION_QUIZ',
  fractionChallenge: {
    question:
      'Ajude Kodama Sora a comparar a energia espiritual dos altares rúnicos e reencontrar os seus irmãos!',
    alternatives: ['<', '=', '>'],
    correctIndex: 0,
    explanation:
      'Podemos comparar frações olhando o número de partes acesas ou o tamanho real de cada pedaço!',
  },
  hint: 'Visite o círculo de pedras antigas na zona oeste da Floresta de Bambu e ajude Kodama Sora a comparar as frações.',
  dialoguePool: {
    notStarted: [
      '*Clack-clack!* Lucky, ajude-me! Perdi os meus dois irmãos na névoa da Floresta de Bambu perto deste círculo de pedras antigas!',
      'Para reunir a nossa família, preciso seguir sempre os altares com maior energia espiritual. Vamos comparar as frações usando >, = ou <!',
    ],
    inProgress: [
      '*Clack!* Lembre-se: quando o total de partes é igual, ganha quem tiver mais pedras acesas. Quando o numerador é igual, menos divisões dão fatias maiores!',
    ],
    completed: [
      '*Clack-clack-clack!* Os meus irmãos ouviram o brilho das pedras rúnicas e voltaram para dançar ao meu lado! Obrigado, Lucky!',
    ],
  },
};

export const BAMBOO_KODAMA_CHALLENGE: FractionChallenge = {
  id: BAMBOO_KODAMA_QUEST_ID,
  villagerId: BAMBOO_KODAMA_VILLAGER.id,
  villagerName: BAMBOO_KODAMA_VILLAGER.name,
  biome: 'BAMBU',
  biomeLabel: 'Floresta de Bambu',
  trophyId: BAMBOO_KODAMA_VILLAGER.trophyId,
  trophyName: BAMBOO_KODAMA_VILLAGER.trophyName,
  kind: 'CHALLENGE',
  title: 'Missão 2/23: O Espírito Kodama Perdido',
  question: 'Compare as duas frações de energia espiritual e escolha o sinal correto (> , = ou <).',
  visualType: 'set',
  theme: 'kodama_stones',
  numerator: 3,
  denominator: 8,
  answerMode: 'comparison',
  options: [
    { label: '>', value: 1, isCorrect: false },
    { label: '=', value: 0, isCorrect: false },
    { label: '<', value: -1, isCorrect: true },
  ],
  hint: 'Quando os dois altares têm 8 pedras, compare quantas estão acesas em ciano!',
  explanation: '3/8 < 5/8 porque 3 pedras acesas é menor que 5 pedras acesas de um total de 8!',
  steps: [
    {
      stepTitle: 'Etapa 1 · Mesmo Denominador',
      question:
        'Compare a energia espiritual das pedras rúnicas: 3/8 à esquerda e 5/8 à direita. Qual sinal completa a comparação?',
      visualType: 'set',
      theme: 'kodama_stones',
      numerator: 3,
      denominator: 8,
      answerMode: 'comparison',
      comparisonSpec: {
        left: {
          numerator: 3,
          denominator: 8,
          label: 'Altar Oeste (3/8)',
          visualType: 'set',
          theme: 'kodama_stones',
        },
        right: {
          numerator: 5,
          denominator: 8,
          label: 'Altar Leste (5/8)',
          visualType: 'set',
          theme: 'kodama_stones',
        },
        layout: 'side_by_side',
        correctOperator: '<',
      },
      options: [
        { label: '>', value: 1, isCorrect: false },
        { label: '=', value: 0, isCorrect: false },
        { label: '<', value: -1, isCorrect: true },
      ],
      hint: 'Ambos os altares têm 8 pedras rúnicas. Como 3 pedras acesas são menos que 5 pedras acesas, 3/8 é menor que 5/8 (<)!',
      explanation: 'Correto! Com o mesmo denominador 8, basta comparar os numeradores: 3/8 < 5/8.',
    },
    {
      stepTitle: 'Etapa 2 · Mesmo Numerador (Conceito Chave)',
      question:
        'Agora compare os discos espirituais 1/3 e 1/6. Dividir o todo em menos partes faz a fatia ficar maior ou menor?',
      visualType: 'circle',
      theme: 'kodama_stones',
      numerator: 1,
      denominator: 3,
      answerMode: 'comparison',
      comparisonSpec: {
        left: {
          numerator: 1,
          denominator: 3,
          label: 'Disco de Terços (1/3)',
          visualType: 'circle',
          theme: 'kodama_stones',
        },
        right: {
          numerator: 1,
          denominator: 6,
          label: 'Disco de Sextos (1/6)',
          visualType: 'circle',
          theme: 'kodama_stones',
        },
        layout: 'side_by_side',
        correctOperator: '>',
      },
      options: [
        { label: '>', value: 1, isCorrect: true },
        { label: '=', value: 0, isCorrect: false },
        { label: '<', value: -1, isCorrect: false },
      ],
      hint: 'Olhe para o tamanho de 1 fatia: quando repartimos um círculo em apenas 3 partes, cada pedaço (1/3) fica bem maior do que quando partimos em 6 (1/6)!',
      explanation: 'Brilhante! Com o mesmo numerador 1, quanto menor o denominador, maior é cada fatia: 1/3 > 1/6!',
    },
    {
      stepTitle: 'Etapa 3 · Denominadores Diferentes',
      question:
        'Último portal! Compare as barras alinhadas verticalmente de 2/3 e 3/5. Qual delas concentra mais energia?',
      visualType: 'bar',
      theme: 'kodama_stones',
      numerator: 2,
      denominator: 3,
      answerMode: 'comparison',
      comparisonSpec: {
        left: {
          numerator: 2,
          denominator: 3,
          label: 'Barra Superior (2/3)',
          visualType: 'bar',
          theme: 'kodama_stones',
        },
        right: {
          numerator: 3,
          denominator: 5,
          label: 'Barra Inferior (3/5)',
          visualType: 'bar',
          theme: 'kodama_stones',
        },
        layout: 'stacked_bars',
        correctOperator: '>',
      },
      options: [
        { label: '>', value: 1, isCorrect: true },
        { label: '=', value: 0, isCorrect: false },
        { label: '<', value: -1, isCorrect: false },
      ],
      hint: 'Alinhe visualmente o limite ciano das duas barras do mesmo tamanho: 2/3 avançam mais para a direita do que 3/5 (10/15 > 9/15)!',
      explanation: 'Os irmãos Kodama encontraram o caminho! 2/3 > 3/5 e todos voltaram a dançar juntos!',
    },
  ],
};

/**
 * Missão 3/23: O Mestre de Chá da Floresta
 * Foco pedagógico: Soma de Frações com Denominadores Iguais na Tigela Chawan
 */
export const BAMBOO_TEA_MASTER_VILLAGER: VillagerDefinition = {
  id: 'hoshi_bambu',
  name: 'Mestre Hoshi',
  title: 'Mestre da Cerimônia do Chá',
  archetype: 'ALDEAO_QUIMONO',
  variantKey: 'tea_master_hoshi',
  variantColor: '#047857',
  biome: 'BAMBU',
  biomeLabel: 'Floresta de Bambu',
  tileX: 28,
  tileY: 34,
  defaultFacing: 'DOWN',
  questId: BAMBOO_TEA_MASTER_QUEST_ID,
  trophyId: 'trophy_bamboo_tea_master',
  trophyName: 'Troféu do Chawan de Matcha',
  trophyColor: '#70e000',
  questType: 'FRACTION_QUIZ',
  fractionChallenge: {
    question:
      'Ajude Mestre Hoshi a somar os ingredientes na tigela graduada (Chawan) mantendo o mesmo denominador!',
    alternatives: ['3/4', '2/4', '4/4'],
    correctIndex: 0,
    explanation:
      'Para somar frações com o mesmo denominador, mantemos o denominador e somamos apenas os numeradores!',
  },
  hint: 'Encontre Mestre Hoshi junto à mesa de chá tradicional ao sul da Floresta de Bambu (x: 28, y: 34).',
  dialoguePool: {
    notStarted: [
      'Seja bem-vinda, Lucky. Estou preparando o tradicional Chá da Concentração nesta tigela graduada (Chawan).',
      'Quer ajudar a medir e somar as frações de pó de matcha, água quente e infusões para alcançar a harmonia perfeita?',
    ],
    inProgress: [
      'Lembre-se da regra da cerimônia: quando as marcas da tigela têm o mesmo denominador, conservamos a base e somamos apenas as partes de cima!',
    ],
    completed: [
      'Sinta esse vapor esmeralda perfumado subindo do bule! O Chá da Concentração ficou impecável graças às suas somas precisas, Lucky!',
    ],
  },
};

export const BAMBOO_TEA_MASTER_CHALLENGE: FractionChallenge = {
  id: BAMBOO_TEA_MASTER_QUEST_ID,
  villagerId: BAMBOO_TEA_MASTER_VILLAGER.id,
  villagerName: BAMBOO_TEA_MASTER_VILLAGER.name,
  biome: 'BAMBU',
  biomeLabel: 'Floresta de Bambu',
  trophyId: BAMBOO_TEA_MASTER_VILLAGER.trophyId,
  trophyName: BAMBOO_TEA_MASTER_VILLAGER.trophyName,
  kind: 'CHALLENGE',
  title: 'Missão 3/23: O Mestre de Chá da Floresta',
  question:
    'Adiciona 1/4 de matcha e 2/4 de água na tigela graduada. Que fração da tigela ficou cheia?',
  visualType: 'bar',
  theme: 'matcha_bowl',
  numerator: 3,
  denominator: 4,
  answerMode: 'interactive_bar',
  options: [
    { label: '3/4', value: 0.75, isCorrect: true, numerator: 3, denominator: 4 },
    { label: '2/4', value: 0.5, isCorrect: false, numerator: 2, denominator: 4 },
    { label: '4/4', value: 1, isCorrect: false, numerator: 4, denominator: 4 },
  ],
  hint: 'Clique nos níveis da tigela graduada para encher 1 + 2 = 3 partes de 4 (3/4).',
  explanation: '1/4 + 2/4 = 3/4! O matcha começou a espumar suavemente!',
  steps: [
    {
      stepTitle: 'Etapa 1 · Soma Simples na Tigela',
      question:
        'Adiciona 1/4 de matcha e 2/4 de água na tigela graduada. Que fração da tigela ficou cheia?',
      visualType: 'bar',
      theme: 'matcha_bowl',
      numerator: 3,
      denominator: 4,
      answerMode: 'interactive_bar',
      options: [
        { label: '3/4', value: 0.75, isCorrect: true, numerator: 3, denominator: 4 },
      ],
      hint: 'Como os denominadores são iguais (4), somamos apenas em cima: 1 + 2 = 3. Preencha 3/4 na tigela!',
      explanation: 'Excelente mistura! 1/4 + 2/4 = 3/4 na tigela Chawan!',
    },
    {
      stepTitle: 'Etapa 2 · Completar o Inteiro',
      question:
        'Mistura 3/6 de chá verde com 3/6 de infusão de flor de cerejeira. Encha a fração total resultante na tigela:',
      visualType: 'bar',
      theme: 'matcha_bowl',
      numerator: 6,
      denominator: 6,
      answerMode: 'interactive_bar',
      options: [
        { label: '6/6 (1 inteiro)', value: 1, isCorrect: true, numerator: 6, denominator: 6 },
      ],
      hint: 'Somando 3/6 + 3/6 obtemos 6/6, que completa a tigela inteira (1 inteiro)!',
      explanation: 'Equilíbrio pleno! 3/6 + 3/6 = 6/6 (1 inteiro) — tigela completamente cheia!',
    },
    {
      stepTitle: 'Etapa 3 · Três Parcelas de Sabor',
      question:
        'Para finalizar, combina 2/8 de matcha, 3/8 de água e 1/8 de mel silvestre. Marque o nível exato na tigela graduada:',
      visualType: 'bar',
      theme: 'matcha_bowl',
      numerator: 6,
      denominator: 8,
      answerMode: 'interactive_bar',
      options: [
        { label: '6/8', value: 0.75, isCorrect: true, numerator: 6, denominator: 8 },
      ],
      hint: 'Mantenha o denominador 8 e some as três parcelas: 2 + 3 + 1 = 6. Encha até 6/8!',
      explanation: 'Aroma esmeralda perfeito! 2/8 + 3/8 + 1/8 = 6/8 — o Chá da Concentração está pronto!',
    },
  ],
};

export const BAMBOO_FOREST_QUEST_CHALLENGES: FractionChallenge[] = [
  BAMBOO_WOODCUTTER_CHALLENGE,
  BAMBOO_KODAMA_CHALLENGE,
  BAMBOO_TEA_MASTER_CHALLENGE,
];
