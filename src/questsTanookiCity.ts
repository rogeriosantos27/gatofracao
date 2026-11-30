/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { VillagerDefinition } from './types';
import type { FractionChallenge } from './minigameManager';

export const TANOOKI_RAMEN_CHEF_QUEST_ID = 'q_tanooki_ramen_chef';
export const TANOOKI_SKATER_PONTA_QUEST_ID = 'q_tanooki_skater_apprentice';
export const TANOOKI_NEON_ARTISAN_QUEST_ID = 'q_tanooki_neon_artisan';

export const TANOOKI_RAMEN_SHOP_STEAM_ANCHOR = {
  x: 81 * 48 + 2,
  sortY: 49 * 48 + 32,
};

export const TANOOKI_PONTA_RAMP_POS = {
  x: 94 * 48 + 4,
  y: 59 * 48 - 18,
  sortY: 59 * 48 + 34,
};

/**
 * Missão 4/23: O Chef de Ramen Ichirō (Frações Impróprias e Números Mistos)
 */
export const TANOOKI_RAMEN_CHEF_VILLAGER: VillagerDefinition = {
  id: 'ichiro_cidade',
  name: 'Chef Ichirō',
  title: 'Mestre do Ramen da Rua Neon',
  archetype: 'TANUKI_APRENDIZ',
  variantKey: 'tanuki_ramen_chef',
  variantColor: '#f8fafc',
  biome: 'CIDADE_SKATE',
  biomeLabel: 'Cidade Tanooki',
  tileX: 84,
  tileY: 52,
  defaultFacing: 'DOWN',
  questId: TANOOKI_RAMEN_CHEF_QUEST_ID,
  trophyId: 'trophy_tanooki_ramen_chef',
  trophyName: 'Troféu da Tigela de Ramen Dourada',
  trophyColor: '#ffb703',
  questType: 'FRACTION_QUIZ',
  fractionChallenge: {
    question:
      'Ajude o Chef Ichirō a agrupar fatias soltas de ovos marinados e porções de ramen entre frações impróprias e números mistos!',
    alternatives: ['1 1/4', '1 2/4', '2 1/4'],
    correctIndex: 0,
    explanation:
      'Cada conjunto completo de partes iguais forma 1 inteiro, e o que sobra forma a parte fracionária do número misto!',
  },
  hint: 'Encontre o Chef Ichirō em frente à loja de Ramen iluminada por lanternas na rua principal da Cidade Tanooki (x: 84, y: 52).',
  dialoguePool: {
    notStarted: [
      'Irasshaimase, Lucky! A hora de ponta noturna começou e os pedidos de ramen gigante estão a sair sem parar!',
      'Ajude-me a agrupar quartos de ovos marinados (ajitsuke tamago) e porções de massa em números mistos para servir cada cliente VIP!',
    ],
    inProgress: [
      'Lembre-se: quando o numerador é maior que o denominador, formamos porções inteiras e anotamos o que sobrou!',
    ],
    completed: [
      'Kanpai! O letreiro néon da loja brilha no máximo e o vapor quente do ramen perfuma toda a Cidade Tanooki!',
    ],
  },
};

export const TANOOKI_RAMEN_CHEF_CHALLENGE: FractionChallenge = {
  id: TANOOKI_RAMEN_CHEF_QUEST_ID,
  villagerId: TANOOKI_RAMEN_CHEF_VILLAGER.id,
  villagerName: TANOOKI_RAMEN_CHEF_VILLAGER.name,
  biome: 'CIDADE_SKATE',
  biomeLabel: 'Cidade Tanooki',
  trophyId: TANOOKI_RAMEN_CHEF_VILLAGER.trophyId,
  trophyName: TANOOKI_RAMEN_CHEF_VILLAGER.trophyName,
  kind: 'CHALLENGE',
  title: 'Missão 4/23: O Chef de Ramen Ichirō',
  question:
    'Temos 5/4 de ovo marinado (4 quartos completam 1 ovo inteiro e sobra 1/4). Qual número misto representa essa porção?',
  visualType: 'set',
  theme: 'ramen_bowls',
  numerator: 5,
  denominator: 4,
  answerMode: 'options',
  options: [
    { label: '1 1/4', value: 1.25, isCorrect: true },
    { label: '1 2/4', value: 1.5, isCorrect: false },
    { label: '2 1/4', value: 2.25, isCorrect: false },
    { label: '5/1', value: 5, isCorrect: false },
  ],
  hint: 'Quatro quartos (4/4) fecham 1 ovo dourado inteiro. Quanto sobra além desse inteiro?',
  explanation: '5/4 = 4/4 + 1/4 = 1 inteiro e 1/4 (1 1/4)!',
  steps: [
    {
      stepTitle: 'Etapa 1 · Visualizar Acima de 1 Inteiro',
      question:
        'A fila pediu 5/4 de ovo marinado (ajitsuke tamago). Como 4 quartos formam 1 ovo inteiro, qual número misto equivale a 5/4?',
      visualType: 'set',
      theme: 'ramen_bowls',
      numerator: 5,
      denominator: 4,
      answerMode: 'options',
      options: [
        { label: '1 1/4', value: 1.25, isCorrect: true },
        { label: '1 2/4', value: 1.5, isCorrect: false },
        { label: '2 1/4', value: 2.25, isCorrect: false },
        { label: '5/1', value: 5, isCorrect: false },
      ],
      hint: 'Observe os ovos dourados: 4/4 fecham 1 ovo inteiro e resta exatamente 1/4 no segundo prato!',
      explanation: 'Muito bem! 5/4 agrupam-se em 1 ovo inteiro e 1/4 de sobra: 1 1/4!',
    },
    {
      stepTitle: 'Etapa 2 · Múltiplos Inteiros',
      question:
        'Agora saíram 7/3 de porções de massa fresca! Quantas tigelas inteiras e terços extras formam o número misto equivalente?',
      visualType: 'set',
      theme: 'ramen_bowls',
      numerator: 7,
      denominator: 3,
      answerMode: 'options',
      options: [
        { label: '1 2/3', value: 5 / 3, isCorrect: false },
        { label: '2 1/3', value: 7 / 3, isCorrect: true },
        { label: '2 2/3', value: 8 / 3, isCorrect: false },
        { label: '3 1/3', value: 10 / 3, isCorrect: false },
      ],
      hint: 'Cada tigela cheia leva 3/3. Com 7 terços, fechamos 2 tigelas inteiras (6/3) e sobra 1/3!',
      explanation: 'Excelente! 7/3 = 3/3 + 3/3 + 1/3 = 2 1/3 porções de massa fresca!',
    },
    {
      stepTitle: 'Etapa 3 · Conversão Inversa para Pedido VIP',
      question:
        'Um cliente VIP pediu 2 3/5 tigelas de caldo especial. Quantos quintos de caldo o Chef Ichirō precisa de servir ao todo?',
      visualType: 'set',
      theme: 'ramen_bowls',
      numerator: 13,
      denominator: 5,
      answerMode: 'options',
      options: [
        { label: '11/5', value: 11 / 5, isCorrect: false, numerator: 11, denominator: 5 },
        { label: '13/5', value: 13 / 5, isCorrect: true, numerator: 13, denominator: 5 },
        { label: '8/5', value: 8 / 5, isCorrect: false, numerator: 8, denominator: 5 },
        { label: '23/5', value: 23 / 5, isCorrect: false, numerator: 23, denominator: 5 },
      ],
      hint: 'Cada tigela inteira vale 5/5. Em 2 inteiros temos 2 × 5 = 10 quintos, mais os 3/5 da tigela parcial: 10 + 3 = 13 quintos!',
      explanation: 'Pedido VIP servido! 2 3/5 = (2 × 5 + 3)/5 = 13/5 de caldo especial quentinho!',
    },
  ],
};

/**
 * Missão 5/23: O Skater Aprendiz Ponta (Frações na Reta Numérica)
 */
export const TANOOKI_SKATER_PONTA_VILLAGER: VillagerDefinition = {
  id: 'ponta_cidade',
  name: 'Skater Ponta',
  title: 'Aprendiz do Corrimão',
  archetype: 'TANUKI_APRENDIZ',
  variantKey: 'tanuki_ponta_skater',
  variantColor: '#8b5cf6',
  biome: 'CIDADE_SKATE',
  biomeLabel: 'Cidade Tanooki',
  tileX: 90,
  tileY: 56,
  defaultFacing: 'LEFT',
  questId: TANOOKI_SKATER_PONTA_QUEST_ID,
  trophyId: 'trophy_tanooki_skater_apprentice',
  trophyName: 'Troféu do Skate de Ouro',
  trophyColor: '#00f5d4',
  questType: 'FRACTION_QUIZ',
  fractionChallenge: {
    question:
      'Ajude Ponta a posicionar o skate nos pontos exatos das frações e números mistos ao longo do corrimão da pista!',
    alternatives: ['3/4', '2/5', '1 2/3'],
    correctIndex: 0,
    explanation:
      'Na reta numérica, o denominador indica em quantas partes iguais dividimos cada unidade entre os inteiros 0, 1 e 2!',
  },
  hint: 'Encontre Ponta perto da entrada oeste da Pista de Skate na Cidade Tanooki (x: 90, y: 56).',
  dialoguePool: {
    notStarted: [
      'Yo, Lucky! Quero mandar um grind perfeito na pista do Mestre Tanuki, mas preciso marcar as frações certas no corrimão!',
      'Clique nos marcadores da barra metálica para deslizar o meu skate até o ponto exato e depois confirme a manobra!',
    ],
    inProgress: [
      'Conte quantas divisões iguais existem entre 0 e 1 (ou entre 1 e 2) para achar a marca certinha no corrimão!',
    ],
    completed: [
      'IRADO! Olha só o meu kickflip na rampa lateral da pista! Valeu por acertar todas as marcas da reta numérica, Lucky!',
    ],
  },
};

export const TANOOKI_SKATER_PONTA_CHALLENGE: FractionChallenge = {
  id: TANOOKI_SKATER_PONTA_QUEST_ID,
  villagerId: TANOOKI_SKATER_PONTA_VILLAGER.id,
  villagerName: TANOOKI_SKATER_PONTA_VILLAGER.name,
  biome: 'CIDADE_SKATE',
  biomeLabel: 'Cidade Tanooki',
  trophyId: TANOOKI_SKATER_PONTA_VILLAGER.trophyId,
  trophyName: TANOOKI_SKATER_PONTA_VILLAGER.trophyName,
  kind: 'CHALLENGE',
  title: 'Missão 5/23: O Skater Aprendiz Ponta',
  question:
    'Posiciona o skate em 3/4 no corrimão dividido em 4 intervalos iguais entre 0 e 1.',
  visualType: 'number_line',
  theme: 'skate_rail',
  numerator: 3,
  denominator: 4,
  answerMode: 'number_line',
  numberLineSpec: {
    maxWhole: 1,
    denominator: 4,
    targetNumerator: 3,
    targetLabel: '3/4',
    theme: 'skate_rail',
  },
  options: [{ label: '3/4', value: 0.75, isCorrect: true, numerator: 3, denominator: 4 }],
  hint: 'Comece no pilar 0 e conte 3 dos 4 intervalos iguais até o pilar 1!',
  explanation: 'Grind certeiro em 3/4! O skate deslizou com faíscas até o terceiro quarto!',
  steps: [
    {
      stepTitle: 'Etapa 1 · De 0 a 1 (Quartos)',
      question:
        'Posiciona o skate em 3/4 no corrimão dividido em 4 intervalos iguais entre os pilares 0 e 1.',
      visualType: 'number_line',
      theme: 'skate_rail',
      numerator: 3,
      denominator: 4,
      answerMode: 'number_line',
      numberLineSpec: {
        maxWhole: 1,
        denominator: 4,
        targetNumerator: 3,
        targetLabel: '3/4',
        theme: 'skate_rail',
      },
      options: [],
      hint: 'O corrimão entre 0 e 1 tem 4 espaços iguais (quartos). Clique no 3º marcador após o 0 e confirme!',
      explanation: 'Manobra limpa! A terceira marca entre 0 e 1 representa exatamente 3/4!',
    },
    {
      stepTitle: 'Etapa 2 · De 0 a 1 em Quintos',
      question:
        'Agora o corrimão tem 5 intervalos iguais entre 0 e 1. Posiciona o skate na marca exata de 2/5!',
      visualType: 'number_line',
      theme: 'skate_rail',
      numerator: 2,
      denominator: 5,
      answerMode: 'number_line',
      numberLineSpec: {
        maxWhole: 1,
        denominator: 5,
        targetNumerator: 2,
        targetLabel: '2/5',
        theme: 'skate_rail',
      },
      options: [],
      hint: 'Conte 2 passos de tamanho 1/5 a partir do 0 (2/5 fica antes da metade do corrimão)!',
      explanation: 'Mandou bem! 2/5 é o segundo marcador entre os cinco intervalos de 0 até 1!',
    },
    {
      stepTitle: 'Etapa 3 · Rampa Estendida de 0 a 2',
      question:
        'Rampa dupla até o pilar 2! Posiciona o skate em 1 2/3 (ou 5/3) avançando além do inteiro 1.',
      visualType: 'number_line',
      theme: 'skate_rail',
      numerator: 5,
      denominator: 3,
      answerMode: 'number_line',
      numberLineSpec: {
        maxWhole: 2,
        denominator: 3,
        targetNumerator: 5,
        targetLabel: '1 2/3',
        theme: 'skate_rail',
      },
      options: [],
      hint: 'Passe pelo pilar 1 (que já vale 3/3) e avance mais 2 marcações de 1/3 na direção do pilar 2 (total de 5/3)!',
      explanation: 'KICKFLIP LENDÁRIO! 1 2/3 fica exatamente dois terços após o 1 (5/3 na reta numérica)!',
    },
  ],
};

export const TANOOKI_NEON_ARTISAN_VILLAGER: VillagerDefinition = {
  id: 'akari_cidade',
  name: 'Artesã Akari',
  title: 'Mestra das Lanternas Néon',
  archetype: 'TANUKI_APRENDIZ',
  variantKey: 'tanuki_neon_artisan',
  variantColor: '#ff007f',
  biome: 'CIDADE_SKATE',
  biomeLabel: 'Cidade Tanooki',
  tileX: 96,
  tileY: 49,
  defaultFacing: 'DOWN',
  questId: TANOOKI_NEON_ARTISAN_QUEST_ID,
  trophyId: 'trophy_tanooki_neon_lantern',
  trophyName: 'Troféu da Lanterna Néon Irredutível',
  trophyColor: '#ff007f',
  questType: 'FRACTION_QUIZ',
  fractionChallenge: {
    question:
      'Ajude a Artesã Akari a simplificar as lanternas Chōchin da Cidade Tanooki até às suas frações irredutíveis!',
    alternatives: ['2/3', '1/2', '3/5'],
    correctIndex: 0,
    explanation:
      'Simplificar uma fração divide o numerador e o denominador pelo mesmo número até que não possam ser reduzidos ainda mais — mantendo exatamente a mesma área acesa!',
  },
  hint: 'Encontre a Artesã Akari na praça iluminada de lanternas no norte da Cidade Tanooki (x: 96, y: 49).',
  dialoguePool: {
    notStarted: [
      'Olá, Lucky! As nossas lanternas gigantes do festival (Chōchin) estão sobrecarregadas porque usam divisões minúsculas demais!',
      'Preciso de simplificar cada fração até à sua fração irredutível — o menor número possível de painéis luminosos mantendo exatamente a mesma área acesa!',
    ],
    inProgress: [
      'Divida o numerador e o denominador pelo maior divisor comum para fundir os anéis da lanterna até à forma mais simples!',
    ],
    completed: [
      'MAGNÍFICO! Veja todos os cordões de lanternas néon da avenida acenderem no brilho máximo! Pista secreta: o Campeão Tanuki no Skatepark adora manobras aéreas de 90°, 180° e 270°!',
    ],
  },
};

export const TANOOKI_NEON_ARTISAN_CHALLENGE: FractionChallenge = {
  id: TANOOKI_NEON_ARTISAN_QUEST_ID,
  villagerId: TANOOKI_NEON_ARTISAN_VILLAGER.id,
  villagerName: TANOOKI_NEON_ARTISAN_VILLAGER.name,
  biome: 'CIDADE_SKATE',
  biomeLabel: 'Cidade Tanooki',
  trophyId: TANOOKI_NEON_ARTISAN_VILLAGER.trophyId,
  trophyName: TANOOKI_NEON_ARTISAN_VILLAGER.trophyName,
  kind: 'CHALLENGE',
  title: 'Missão 6/23: A Artesã de Lanternas Néon',
  question:
    'Esta lanterna Chōchin está dividida em 6 gomos e tem 4/6 acesos em néon rosa. Qual é a sua fração simplificada equivalente?',
  visualType: 'bar',
  theme: 'neon_lantern',
  numerator: 4,
  denominator: 6,
  simplifiedNumerator: 2,
  simplifiedDenominator: 3,
  answerMode: 'options',
  options: [
    { label: '1/3', value: 1 / 3, isCorrect: false, numerator: 1, denominator: 3 },
    { label: '2/3', value: 2 / 3, isCorrect: true, numerator: 2, denominator: 3 },
    { label: '3/4', value: 3 / 4, isCorrect: false, numerator: 3, denominator: 4 },
    { label: '2/4', value: 2 / 4, isCorrect: false, numerator: 2, denominator: 4 },
  ],
  hint: 'Divida tanto os 4 gomos acesos quanto os 6 gomos totais por 2: (4 ÷ 2) / (6 ÷ 2) = 2/3!',
  explanation: 'Perfeito! Os pares de anéis fundiram-se: 4/6 ocupa exatamente a mesma luz que 2/3!',
  steps: [
    {
      stepTitle: 'Etapa 1 · Redução Visual Direta',
      question:
        'A primeira lanterna tem 6 gomos com 4/6 acesos em néon rosa. Escolha a fração simplificada equivalente usando painéis maiores!',
      visualType: 'bar',
      theme: 'neon_lantern',
      numerator: 4,
      denominator: 6,
      simplifiedNumerator: 2,
      simplifiedDenominator: 3,
      answerMode: 'options',
      options: [
        { label: '1/3', value: 1 / 3, isCorrect: false, numerator: 1, denominator: 3 },
        { label: '2/3', value: 2 / 3, isCorrect: true, numerator: 2, denominator: 3 },
        { label: '3/4', value: 3 / 4, isCorrect: false, numerator: 3, denominator: 4 },
        { label: '2/4', value: 2 / 4, isCorrect: false, numerator: 2, denominator: 4 },
      ],
      hint: 'Agrupe cada 2 gomos em 1 painel grande: 4 e 6 dividem por 2, formando 2/3 com a mesma luz!',
      explanation: 'Brilhante! 4/6 simplificado por 2 reduz-se exatamente para 2/3!',
    },
    {
      stepTitle: 'Etapa 2 · Conceito de Fração Irredutível',
      question:
        'Esta lanterna tem 6/12 gomos acesos! Qual opção mostra a sua forma mais simples possível (fração irredutível)?',
      visualType: 'bar',
      theme: 'neon_lantern',
      numerator: 6,
      denominator: 12,
      simplifiedNumerator: 1,
      simplifiedDenominator: 2,
      answerMode: 'options',
      options: [
        { label: '3/6', value: 3 / 6, isCorrect: false, numerator: 3, denominator: 6 },
        { label: '2/4', value: 2 / 4, isCorrect: false, numerator: 2, denominator: 4 },
        { label: '1/2', value: 1 / 2, isCorrect: true, numerator: 1, denominator: 2 },
        { label: '1/3', value: 1 / 3, isCorrect: false, numerator: 1, denominator: 3 },
      ],
      hint: 'Embora 3/6 e 2/4 sejam equivalentes a 6/12, queremos a fração IRREDUTÍVEL com o menor número de divisões: divida 6 e 12 por 6!',
      explanation: 'Isso mesmo! 3/6 e 2/4 também valem metade, mas 1/2 é a fração irredutível com apenas 2 painéis!',
    },
    {
      stepTitle: 'Etapa 3 · Simplificação com Denominador Maior',
      question:
        'Última lanterna do festival: 9/15 gomos estão acesos! Qual é a fração irredutível equivalente para acender a avenida inteira?',
      visualType: 'bar',
      theme: 'neon_lantern',
      numerator: 9,
      denominator: 15,
      simplifiedNumerator: 3,
      simplifiedDenominator: 5,
      answerMode: 'options',
      options: [
        { label: '3/5', value: 3 / 5, isCorrect: true, numerator: 3, denominator: 5 },
        { label: '2/5', value: 2 / 5, isCorrect: false, numerator: 2, denominator: 5 },
        { label: '4/5', value: 4 / 5, isCorrect: false, numerator: 4, denominator: 5 },
        { label: '3/10', value: 3 / 10, isCorrect: false, numerator: 3, denominator: 10 },
      ],
      hint: 'Procure um número que divide 9 e 15 ao mesmo tempo: 9 ÷ 3 = 3 e 15 ÷ 3 = 5!',
      explanation: 'FESTIVAL ILUMINADO! 9/15 = 3/5! Todas as lanternas néon da Cidade Tanooki brilham no máximo!',
    },
  ],
};

export const TANOOKI_CITY_QUEST_CHALLENGES: FractionChallenge[] = [
  TANOOKI_RAMEN_CHEF_CHALLENGE,
  TANOOKI_SKATER_PONTA_CHALLENGE,
  TANOOKI_NEON_ARTISAN_CHALLENGE,
];
