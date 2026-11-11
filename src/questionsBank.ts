/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BiomeType, MinigameQuestion } from './types';

export interface BankQuestion {
  id: string;
  question: string;
  alternatives?: string[];
  correctAnswerIdx?: number;
  partesTotais?: number;
  objetivoPintar?: number;
  // Visual metadata for educational diagrams
  visualModel?: {
    type: 'pie' | 'strip' | 'target' | 'angle' | 'cross' | 'mult';
    numerator?: number;
    denominator?: number;
    secondaryNumerator?: number;
    secondaryDenominator?: number;
    degrees?: number;
    targetRings?: number;
    accentColor?: string;
  };
  explanation?: string;
}

// Helper to compute Greatest Common Divisor
export const gcd = (a: number, b: number): number => {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x;
};

// Helper to simplify fraction
export const simplify = (num: number, den: number): [number, number] => {
  const d = gcd(num, den);
  return [num / d, den / d];
};

// Array shuffle helper
export function shuffleArray<T>(array: T[]): T[] {
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// -------------------------------------------------------------
// 1. BAMBU (Tengu - Ping Pong): Simplificação de Frações
// -------------------------------------------------------------
export const HANDCRAFTED_BAMBU: BankQuestion[] = [
  {
    id: 'bambu_h1',
    question: "Tengu executou o 'Saque do Vendaval de Bambu'! A bolinha girou a uma rotação de 12/18. Simplifique essa rotação para achar o ângulo perfeito do contragolpe de raquete:",
    alternatives: ['2/3', '3/4', '1/2'],
    correctAnswerIdx: 0,
    visualModel: { type: 'pie', numerator: 12, denominator: 18, accentColor: '#16a34a' },
    explanation: 'Dividindo 12 e 18 pelo MDC (6), obtemos 2/3!'
  },
  {
    id: 'bambu_h2',
    question: "A plateia no dojo de bambu foi à loucura! De 15/20 torcedores presentes com máscaras de Tengu, qual é a fração simplificada de apoiadores mascarados no ginásio?",
    alternatives: ['3/4', '2/3', '4/5'],
    correctAnswerIdx: 0,
    visualModel: { type: 'strip', numerator: 15, denominator: 20, accentColor: '#16a34a' },
    explanation: 'Dividindo numerador e denominador por 5, chegamos a 3/4!'
  },
  {
    id: 'bambu_h3',
    question: "Durante um rali supersônico, a bola de ping pong cobriu exatamente 18/24 da metade da mesa do Tengu. Qual é a fração irredutível correspondente a essa área?",
    alternatives: ['3/4', '5/6', '2/3'],
    correctAnswerIdx: 0,
    visualModel: { type: 'strip', numerator: 18, denominator: 24, accentColor: '#16a34a' },
    explanation: 'Dividindo 18 e 24 por 6, obtemos a fração irredutível 3/4.'
  },
  {
    id: 'bambu_h4',
    question: "Tengu dispara um corte cruzado que atinge 10/25 da velocidade máxima permitida no torneio. Reduza essa fração para sua forma mais simples:",
    alternatives: ['2/5', '1/5', '3/5'],
    correctAnswerIdx: 0,
    visualModel: { type: 'pie', numerator: 10, denominator: 25, accentColor: '#16a34a' }
  },
  {
    id: 'bambu_h5',
    question: "Para defender com perfeição, Lucky calculou que a bola quicou a 14/21 do canto da mesa. Qual fração simplificada representa esse ponto exato de impacto?",
    alternatives: ['2/3', '1/3', '4/7'],
    correctAnswerIdx: 0,
    visualModel: { type: 'strip', numerator: 14, denominator: 21, accentColor: '#16a34a' }
  },
  {
    id: 'bambu_h6',
    question: "A rede de ping pong de bambu sagrado foi esticada em 8/12 da sua tensão máxima. Qual é a forma irredutível dessa tensão?",
    alternatives: ['2/3', '3/4', '1/2'],
    correctAnswerIdx: 0,
    visualModel: { type: 'strip', numerator: 8, denominator: 12, accentColor: '#16a34a' }
  },
  {
    id: 'bambu_h7',
    question: "O rali decisivo entre Lucky e Tengu durou incríveis 24/30 de um minuto! Simplifique esse tempo recorde para registrar nos anais dos campeões:",
    alternatives: ['4/5', '3/5', '5/6'],
    correctAnswerIdx: 0,
    visualModel: { type: 'pie', numerator: 24, denominator: 30, accentColor: '#16a34a' }
  },
  {
    id: 'bambu_h8',
    question: "Em uma jogada com efeito lateral de folha seca, a bola girou 16/32 de volta no ar. Simplifique essa rotação para encontrar o valor irredutível:",
    alternatives: ['1/2', '1/3', '2/3'],
    correctAnswerIdx: 0,
    visualModel: { type: 'pie', numerator: 16, denominator: 32, accentColor: '#16a34a' }
  },
  {
    id: 'bambu_h9',
    question: "No primeiro set, Tengu marcou 6 pontos de um total de 18 pontos disputados. Qual fração simplificada representa os pontos ganhos por ele?",
    alternatives: ['1/3', '2/9', '1/4'],
    correctAnswerIdx: 0,
    visualModel: { type: 'strip', numerator: 6, denominator: 18, accentColor: '#16a34a' }
  },
  {
    id: 'bambu_h10',
    question: "A borracha vermelha da raquete sagrada do Tengu possui 20/28 de coeficiente de atrito mágico. Reduza essa fração dividindo ambos os termos por 4:",
    alternatives: ['5/7', '4/7', '3/5'],
    correctAnswerIdx: 0,
    visualModel: { type: 'strip', numerator: 20, denominator: 28, accentColor: '#16a34a' }
  },
  {
    id: 'bambu_h11',
    question: "Em uma defesa acrobática, Lucky pulou cobrindo 9/27 do espaço aéreo da quadra. Qual fração irredutível representa esse alcance?",
    alternatives: ['1/3', '1/4', '3/8'],
    correctAnswerIdx: 0,
    visualModel: { type: 'pie', numerator: 9, denominator: 27, accentColor: '#16a34a' }
  },
  {
    id: 'bambu_h12',
    question: "O mestre Tengu preparou uma sequência de 36 saques rápidos e acertou 27 deles na linha branca da mesa. Que fração simplificada representa seu aproveitamento?",
    alternatives: ['3/4', '2/3', '7/9'],
    correctAnswerIdx: 0,
    visualModel: { type: 'strip', numerator: 27, denominator: 36, accentColor: '#16a34a' }
  },
  {
    id: 'bambu_h13',
    question: "Qual das frações abaixo é equivalente à fração 4/6 e representa o mesmo valor fracionário na mesa de ping pong?",
    alternatives: ['2/3', '3/4', '1/2'],
    correctAnswerIdx: 0,
    visualModel: { type: 'pie', numerator: 4, denominator: 6, accentColor: '#16a34a' }
  },
  {
    id: 'bambu_h14',
    question: "A raquete de Lucky rebateu com força equivalente a 21/35 da potência total. Simplifique essa fração dividindo ambos os lados por 7:",
    alternatives: ['3/5', '2/5', '4/7'],
    correctAnswerIdx: 0,
    visualModel: { type: 'strip', numerator: 21, denominator: 35, accentColor: '#16a34a' }
  },
  {
    id: 'bambu_h15',
    question: "Tengu usou seu leque de penas para direcionar 16/20 dos ventos ao redor da mesa. Simplifique essa proporção mística de vento:",
    alternatives: ['4/5', '3/4', '5/6'],
    correctAnswerIdx: 0,
    visualModel: { type: 'pie', numerator: 16, denominator: 20, accentColor: '#16a34a' }
  },
  {
    id: 'bambu_h16',
    question: "Dos 40 espectadores sentados nas arquibancadas de bambu, 24 estão torcendo pelo gato Lucky. Qual fração simplificada representa a torcida de Lucky?",
    alternatives: ['3/5', '2/3', '5/8'],
    correctAnswerIdx: 0,
    visualModel: { type: 'strip', numerator: 24, denominator: 40, accentColor: '#16a34a' }
  },
  {
    id: 'bambu_h17',
    question: "Uma bolinha com efeito triplo tocou a mesa a 25/30 de centímetro da borda do abismo. Simplifique essa fração de medida:",
    alternatives: ['5/6', '4/5', '2/3'],
    correctAnswerIdx: 0,
    visualModel: { type: 'strip', numerator: 25, denominator: 30, accentColor: '#16a34a' }
  },
  {
    id: 'bambu_h18',
    question: "Para vencer o rali, Lucky precisa simplificar a fração 30/45 antes que o Tengu ataque. Qual é o resultado correto dividindo por 15?",
    alternatives: ['2/3', '3/5', '1/2'],
    correctAnswerIdx: 0,
    visualModel: { type: 'pie', numerator: 30, denominator: 45, accentColor: '#16a34a' }
  },
  {
    id: 'bambu_h19',
    question: "O saque com efeito curvo do Tengu desviou 8/16 de metro em pleno voo. Qual é a metade exata representada por essa fração simplificada?",
    alternatives: ['1/2', '1/4', '2/3'],
    correctAnswerIdx: 0,
    visualModel: { type: 'strip', numerator: 8, denominator: 16, accentColor: '#16a34a' }
  },
  {
    id: 'bambu_h20',
    question: "Lucky acertou 14 de 16 lances de treino contra os bonecos de bambu móveis. Reduza 14/16 para a sua forma irredutível:",
    alternatives: ['7/8', '6/7', '3/4'],
    correctAnswerIdx: 0,
    visualModel: { type: 'strip', numerator: 14, denominator: 16, accentColor: '#16a34a' }
  }
];

// -------------------------------------------------------------
// 2. NEVE (Fukuro - Escalada): Fração Complementar / Restante
// -------------------------------------------------------------
export const HANDCRAFTED_NEVE: BankQuestion[] = [
  {
    id: 'neve_h1',
    question: "Você e Fukuro estão escalando o 'Pico do Vento Gelado'. Dos 12 metros totais do paredão congelado, vocês já subiram 8 metros. Qual fração simplificada do paredão ainda falta escalar até o topo?",
    alternatives: ['1/3', '2/3', '1/4'],
    correctAnswerIdx: 0,
    visualModel: { type: 'strip', numerator: 4, denominator: 12, accentColor: '#0284c7' }
  },
  {
    id: 'neve_h2',
    question: "Uma nevasca repentina cobriu o paredão! De uma trilha vertical de 15 metros, vocês venceram 5 metros com as picaretas. Que fração simplificada do caminho ainda resta sob a neve fria?",
    alternatives: ['2/3', '1/3', '1/5'],
    correctAnswerIdx: 0,
    visualModel: { type: 'strip', numerator: 10, denominator: 15, accentColor: '#0284c7' }
  },
  {
    id: 'neve_h3',
    question: "O sábio Fukuro voa marcando o caminho em um penhasco de 18 metros. Você já escalou 6 metros dele. Qual fração simplificada do percurso ainda falta conquistar?",
    alternatives: ['2/3', '1/3', '5/6'],
    correctAnswerIdx: 0,
    visualModel: { type: 'strip', numerator: 12, denominator: 18, accentColor: '#0284c7' }
  },
  {
    id: 'neve_h4',
    question: "A rota de gelo da montanha sagrada tem 20 metros de extensão. Depois de tomar um chá quente na saliência rochosa, você escalou 15 metros. Que fração irredutível ainda resta até o topo?",
    alternatives: ['1/4', '3/4', '1/2'],
    correctAnswerIdx: 0,
    visualModel: { type: 'strip', numerator: 5, denominator: 20, accentColor: '#0284c7' }
  },
  {
    id: 'neve_h5',
    question: "Para alcançar o ninho sagrado de Fukuro, há uma escadaria de gelo de 24 degraus gigantes. Você já subiu 18 degraus. Que fração simplificada de degraus ainda falta subir?",
    alternatives: ['1/4', '3/4', '1/6'],
    correctAnswerIdx: 0,
    visualModel: { type: 'strip', numerator: 6, denominator: 24, accentColor: '#0284c7' }
  },
  {
    id: 'neve_h6',
    question: "Uma geleira brilhante de 10 metros se estende acima de você. Você cravou os grampos nos primeiros 4 metros. Simplifique a fração de geleira que ainda separa você do pico:",
    alternatives: ['3/5', '2/5', '1/2'],
    correctAnswerIdx: 0,
    visualModel: { type: 'strip', numerator: 6, denominator: 10, accentColor: '#0284c7' }
  },
  {
    id: 'neve_h7',
    question: "O grande pilar de neve mede 16 metros. Com a corda de segurança presa, você escalou os primeiros 12 metros com agilidade. Qual fração simples do pilar ainda resta subir?",
    alternatives: ['1/4', '3/4', '1/2'],
    correctAnswerIdx: 0,
    visualModel: { type: 'strip', numerator: 4, denominator: 16, accentColor: '#0284c7' }
  },
  {
    id: 'neve_h8',
    question: "Na subida final da montanha, com 30 metros de altura, você atingiu a marca de 10 metros. Qual fração irredutível do paredão separa você da glória?",
    alternatives: ['2/3', '1/3', '3/5'],
    correctAnswerIdx: 0,
    visualModel: { type: 'strip', numerator: 20, denominator: 30, accentColor: '#0284c7' }
  },
  {
    id: 'neve_h9',
    question: "Se uma corda de escalada mágica já cobriu 3/8 da altura total da fenda de gelo, quanto ainda falta cobrir para a corda alcançar o topo?",
    alternatives: ['5/8', '3/8', '4/8'],
    correctAnswerIdx: 0,
    visualModel: { type: 'strip', numerator: 5, denominator: 8, accentColor: '#0284c7' }
  },
  {
    id: 'neve_h10',
    question: "Fukuro explica: 'Se você já conquistou 7/10 de uma trilha alpina, quanto falta para completar 1 inteiro da montanha?'",
    alternatives: ['3/10', '7/10', '1/5'],
    correctAnswerIdx: 0,
    visualModel: { type: 'strip', numerator: 3, denominator: 10, accentColor: '#0284c7' }
  },
  {
    id: 'neve_h11',
    question: "Um paredão de 25 metros tem presas de gelo azuis. Lucky já subiu 20 metros com suas garras afiadas. Qual fração irredutível ainda falta para o cume?",
    alternatives: ['1/5', '4/5', '2/5'],
    correctAnswerIdx: 0,
    visualModel: { type: 'strip', numerator: 5, denominator: 25, accentColor: '#0284c7' }
  },
  {
    id: 'neve_h12',
    question: "Em um desafio de velocidade vertical de 36 metros, Fukuro e Lucky já venceram 27 metros. Que fração simples de subida ainda resta?",
    alternatives: ['1/4', '3/4', '1/3'],
    correctAnswerIdx: 0,
    visualModel: { type: 'strip', numerator: 9, denominator: 36, accentColor: '#0284c7' }
  },
  {
    id: 'neve_h13',
    question: "Se a energia para escalar a geleira foi gasta em 4/7 do tanque térmico, que fração de energia quentinha ainda resta no cantil?",
    alternatives: ['3/7', '4/7', '2/7'],
    correctAnswerIdx: 0,
    visualModel: { type: 'pie', numerator: 3, denominator: 7, accentColor: '#0284c7' }
  },
  {
    id: 'neve_h14',
    question: "Um enorme bloco de gelo de 40 metros de altura teve 24 metros escalados sem parar. Qual fração simplificada resta para o cume?",
    alternatives: ['2/5', '3/5', '1/4'],
    correctAnswerIdx: 0,
    visualModel: { type: 'strip', numerator: 16, denominator: 40, accentColor: '#0284c7' }
  },
  {
    id: 'neve_h15',
    question: "Lucky olha para cima: dos 50 metros da torre congelada do templo coruja, ele já subiu 35 metros. Simplifique a fração que falta escalar:",
    alternatives: ['3/10', '7/10', '2/5'],
    correctAnswerIdx: 0,
    visualModel: { type: 'strip', numerator: 15, denominator: 50, accentColor: '#0284c7' }
  },
  {
    id: 'neve_h16',
    question: "Se faltam 2/9 para terminar a escalada de um rochedo com Fukuro, qual fração da montanha vocês já conseguiram subir?",
    alternatives: ['7/9', '2/9', '5/9'],
    correctAnswerIdx: 0,
    visualModel: { type: 'strip', numerator: 7, denominator: 9, accentColor: '#0284c7' }
  },
  {
    id: 'neve_h17',
    question: "A subida da chaminé de gelo mede 28 metros. Lucky escalou 21 metros com apoio nas duas paredes. Qual fração reduzida resta?",
    alternatives: ['1/4', '3/4', '1/7'],
    correctAnswerIdx: 0,
    visualModel: { type: 'strip', numerator: 7, denominator: 28, accentColor: '#0284c7' }
  },
  {
    id: 'neve_h18',
    question: "Durante a prova do sino do pico nevado, Lucky completou 5/6 da altitude. Que fração falta para ele tocar o sino de ouro?",
    alternatives: ['1/6', '5/6', '2/6'],
    correctAnswerIdx: 0,
    visualModel: { type: 'strip', numerator: 1, denominator: 6, accentColor: '#0284c7' }
  },
  {
    id: 'neve_h19',
    question: "Uma tirolesa de resgate na neve liga duas montanhas ao longo de 48 metros. Se você percorreu 36 metros nela, que fração simplificada resta até a base?",
    alternatives: ['1/4', '3/4', '1/3'],
    correctAnswerIdx: 0,
    visualModel: { type: 'strip', numerator: 12, denominator: 48, accentColor: '#0284c7' }
  },
  {
    id: 'neve_h20',
    question: "Fukuro diz: 'Para ser um verdadeiro mestre escalador, se você subiu 9/12 da montanha, quanto falta em fração irredutível?'",
    alternatives: ['1/4', '3/4', '1/3'],
    correctAnswerIdx: 0,
    visualModel: { type: 'strip', numerator: 3, denominator: 12, accentColor: '#0284c7' }
  }
];

// -------------------------------------------------------------
// 3. LAGO DE LÓTUS (Yoichi - Arquearia): Fração de Fração (Multiplicação)
// -------------------------------------------------------------
export const HANDCRAFTED_LOTUS: BankQuestion[] = [
  {
    id: 'lotus_h1',
    question: "Mira firme com Yoichi! Para acertar a maçã flutuante no topo do santuário, você precisa disparar um tiro preciso. Quanto vale a metade (1/2) da fração de 3/4 do vento lateral?",
    alternatives: ['3/8', '3/4', '6/4'],
    correctAnswerIdx: 0,
    visualModel: { type: 'target', numerator: 3, denominator: 8, accentColor: '#0d9488' }
  },
  {
    id: 'lotus_h2',
    question: "O arco de Yoichi foi tensionado em 2/3 de sua força máxima. No entanto, para o tiro parabólico sobre a água, você deve usar apenas a metade (1/2) dessa tensão. Quanto vale essa nova fração?",
    alternatives: ['1/3', '1/4', '2/5'],
    correctAnswerIdx: 0,
    visualModel: { type: 'target', numerator: 1, denominator: 3, accentColor: '#0d9488' }
  },
  {
    id: 'lotus_h3',
    question: "Um alvo flutuante de lótus está a 4/5 de um quilômetro de distância. Você decide disparar na terça parte (1/3) dessa distância para aquecer os braços. Qual é essa nova fração?",
    alternatives: ['4/15', '4/5', '12/5'],
    correctAnswerIdx: 0,
    visualModel: { type: 'target', numerator: 4, denominator: 15, accentColor: '#0d9488' }
  },
  {
    id: 'lotus_h4',
    question: "Uma rajada de vento afeta a flecha em 3/5 de segundo. Se você disparar na quarta parte (1/4) desse tempo, evitará o desvio. Qual fração representa esse instante perfeito?",
    alternatives: ['3/20', '3/5', '12/5'],
    correctAnswerIdx: 0,
    visualModel: { type: 'target', numerator: 3, denominator: 20, accentColor: '#0d9488' }
  },
  {
    id: 'lotus_h5',
    question: "A flecha dourada consome 5/8 de energia mágica a cada disparo. Uma flecha de treino consome a metade (1/2) dessa quantidade. Quanto de energia ela consome?",
    alternatives: ['5/16', '5/8', '10/8'],
    correctAnswerIdx: 0,
    visualModel: { type: 'target', numerator: 5, denominator: 16, accentColor: '#0d9488' }
  },
  {
    id: 'lotus_h6',
    question: "O setor dourado do alvo ocupa 1/3 da área total. O centro exato (bullseye) corresponde à terça parte (1/3) desse setor. Qual fração do alvo total o bullseye representa?",
    alternatives: ['1/9', '1/3', '1/6'],
    correctAnswerIdx: 0,
    visualModel: { type: 'target', numerator: 1, denominator: 9, accentColor: '#0d9488' }
  },
  {
    id: 'lotus_h7',
    question: "Para o torneio de arqueiros, a meta é 7/10 de acertos. No primeiro dia de treino, Lucky completou a metade (1/2) dessa meta. Que fração total da aprovação ele conquistou?",
    alternatives: ['7/20', '7/10', '14/10'],
    correctAnswerIdx: 0,
    visualModel: { type: 'target', numerator: 7, denominator: 20, accentColor: '#0d9488' }
  },
  {
    id: 'lotus_h8',
    question: "O lago de lótus cobre 5/6 do santuário. A área de treinamento de tiro rápido ocupa a terça parte (1/3) do lago. Qual fração do santuário essa área ocupa?",
    alternatives: ['5/18', '5/6', '15/6'],
    correctAnswerIdx: 0,
    visualModel: { type: 'target', numerator: 5, denominator: 18, accentColor: '#0d9488' }
  },
  {
    id: 'lotus_h9',
    question: "Calcule a metade (1/2) de 1/2 de uma maçã de madeira usada como alvo pelo mestre Yoichi. Qual fração resulta?",
    alternatives: ['1/4', '1/2', '2/4'],
    correctAnswerIdx: 0,
    visualModel: { type: 'pie', numerator: 1, denominator: 4, accentColor: '#0d9488' }
  },
  {
    id: 'lotus_h10',
    question: "Se a flecha rápida perfurou 3/4 de uma tábua de cedro e a ponta de ferro avançou a terça parte (1/3) desse caminho, quanto da tábua ela penetrou?",
    alternatives: ['1/4', '3/12', '1/2'], // 3/12 simplifies to 1/4
    correctAnswerIdx: 0,
    visualModel: { type: 'strip', numerator: 1, denominator: 4, accentColor: '#0d9488' }
  },
  {
    id: 'lotus_h11',
    question: "Quanto vale 2/3 multiplicado por 3/5? Multiplique em cima e em baixo e simplifique a fração resultante:",
    alternatives: ['2/5', '6/15', '5/8'],
    correctAnswerIdx: 0,
    visualModel: { type: 'mult', numerator: 2, denominator: 5, accentColor: '#0d9488' }
  },
  {
    id: 'lotus_h12',
    question: "Um disparo no alvo de água consome a quinta parte (1/5) de um tubo de flechas que já estava com 5/6 da capacidade. Quanto do tubo foi gasto?",
    alternatives: ['1/6', '5/30', '1/5'],
    correctAnswerIdx: 0,
    visualModel: { type: 'strip', numerator: 1, denominator: 6, accentColor: '#0d9488' }
  },
  {
    id: 'lotus_h13',
    question: "Yoichi atira com o arco longo: a flecha atinge 4/7 da altura das montanhas, e o reflexo no lago reflete a metade (1/2) dessa altura. Qual fração representa o reflexo?",
    alternatives: ['2/7', '4/14', '1/7'],
    correctAnswerIdx: 0,
    visualModel: { type: 'target', numerator: 2, denominator: 7, accentColor: '#0d9488' }
  },
  {
    id: 'lotus_h14',
    question: "Quanto vale a quarta parte (1/4) de 2/3 de um frasco de óleo para polir o arco tradicional de bambu?",
    alternatives: ['1/6', '2/12', '1/8'],
    correctAnswerIdx: 0,
    visualModel: { type: 'mult', numerator: 1, denominator: 6, accentColor: '#0d9488' }
  },
  {
    id: 'lotus_h15',
    question: "Em um disparo duplo simultâneo, Lucky acertou 3/5 da folha de lótus e sua segunda flecha acertou a metade (1/2) do buraco da primeira. Qual fração da folha foi perfurada na segunda etapa?",
    alternatives: ['3/10', '3/5', '6/10'],
    correctAnswerIdx: 0,
    visualModel: { type: 'target', numerator: 3, denominator: 10, accentColor: '#0d9488' }
  },
  {
    id: 'lotus_h16',
    question: "Calcule: 3/4 × 2/5. Multiplique numeradores e denominadores e simplifique o resultado:",
    alternatives: ['3/10', '6/20', '5/9'],
    correctAnswerIdx: 0,
    visualModel: { type: 'mult', numerator: 3, denominator: 10, accentColor: '#0d9488' }
  },
  {
    id: 'lotus_h17',
    question: "Uma corda de seda do arco tem 7/8 de metro de comprimento. Se cortarmos a metade (1/2) dessa corda para fazer um protetor de dedo, qual será seu tamanho em fração?",
    alternatives: ['7/16', '7/8', '14/16'],
    correctAnswerIdx: 0,
    visualModel: { type: 'strip', numerator: 7, denominator: 16, accentColor: '#0d9488' }
  },
  {
    id: 'lotus_h18',
    question: "O centro do alvo aquático equivale a 1/4 do anel vermelho, que por sua vez vale 1/2 do alvo completo. Qual fração do alvo total é o centro exato?",
    alternatives: ['1/8', '1/6', '1/4'],
    correctAnswerIdx: 0,
    visualModel: { type: 'target', numerator: 1, denominator: 8, accentColor: '#0d9488' }
  },
  {
    id: 'lotus_h19',
    question: "Quanto vale a terça parte (1/3) de 6/7 das flores de lótus flutuando no santuário sagrado?",
    alternatives: ['2/7', '6/21', '3/7'],
    correctAnswerIdx: 0,
    visualModel: { type: 'target', numerator: 2, denominator: 7, accentColor: '#0d9488' }
  },
  {
    id: 'lotus_h20',
    question: "Para o tiro místico final, Yoichi pede para calcular (2/3) × (1/4). Qual é a resposta correta e simplificada?",
    alternatives: ['1/6', '2/12', '3/7'],
    correctAnswerIdx: 0,
    visualModel: { type: 'mult', numerator: 1, denominator: 6, accentColor: '#0d9488' }
  }
];

// -------------------------------------------------------------
// 4. PALÁCIO DA ÁGUA (Otohime - Nado): Pintura & Representação
// -------------------------------------------------------------
export const HANDCRAFTED_AGUA: BankQuestion[] = [
  {
    id: 'agua_h1',
    question: "Nado sincronizado com as sereias! Para alinhar as nadadoras em um círculo concêntrico perfeito sob as ondas, pinte exatamente a proporção de 3/5 da barra de coreografia aquática:",
    partesTotais: 5,
    objetivoPintar: 3,
    visualModel: { type: 'strip', numerator: 3, denominator: 5, accentColor: '#3b82f6' }
  },
  {
    id: 'agua_h2',
    question: "A imperatriz Otohime pede sincronia absoluta de toda a corte! Calibre o nível das conchas dançantes marcando a fração exata de 4/7 na barra de pressão d'água:",
    partesTotais: 7,
    objetivoPintar: 4,
    visualModel: { type: 'strip', numerator: 4, denominator: 7, accentColor: '#3b82f6' }
  },
  {
    id: 'agua_h3',
    question: "Para o espetacular salto duplo sincronizado que encanta o palácio, as atletas precisam de exatamente 5/8 de impulso. Pinte essa fração na barra de energia de salto:",
    partesTotais: 8,
    objetivoPintar: 5,
    visualModel: { type: 'strip', numerator: 5, denominator: 8, accentColor: '#3b82f6' }
  },
  {
    id: 'agua_h4',
    question: "O grande espetáculo de golfinhos azuis do palácio começou! Pinte a barra na proporção de 2/6 para sincronizar o mergulho dos animais com a harpa imperial:",
    partesTotais: 6,
    objetivoPintar: 2,
    visualModel: { type: 'strip', numerator: 2, denominator: 6, accentColor: '#3b82f6' }
  },
  {
    id: 'agua_h5',
    question: "O coral místico submarino emite luzes coloridas mágicas! Para ativar a bela iluminação das sereias, preencha exatamente a fração de 6/10 da barra de coral:",
    partesTotais: 10,
    objetivoPintar: 6,
    visualModel: { type: 'strip', numerator: 6, denominator: 10, accentColor: '#3b82f6' }
  },
  {
    id: 'agua_h6',
    question: "Otohime realiza seu giro espiral aquático! Para manter o equilíbrio perfeito na coreografia aquática, regule a barra marcando exatamente 3/4 da capacidade total de fluxo:",
    partesTotais: 4,
    objetivoPintar: 3,
    visualModel: { type: 'strip', numerator: 3, denominator: 4, accentColor: '#3b82f6' }
  },
  {
    id: 'agua_h7',
    question: "O rali de nado sob as ondas azuis exige um fôlego muito controlado. Pinte a proporção de 7/12 na barra de oxigênio para que as nadadoras finalizem a pose artística em perfeita harmonia:",
    partesTotais: 12,
    objetivoPintar: 7,
    visualModel: { type: 'strip', numerator: 7, denominator: 12, accentColor: '#3b82f6' }
  },
  {
    id: 'agua_h8',
    question: "As belas marés do palácio batem ritmicamente. Sintonize as marés flutuantes do palácio preenchendo exatamente a proporção de 5/9 da barra de equilíbrio das águas:",
    partesTotais: 9,
    objetivoPintar: 5,
    visualModel: { type: 'strip', numerator: 5, denominator: 9, accentColor: '#3b82f6' }
  },
  {
    id: 'agua_h9',
    question: "Para formar a estrela-do-mar mágica no fundo da piscina do palácio, as 8 sereias precisam posicionar 6 dançarinas. Pinte exatamente 6/8 da barra:",
    partesTotais: 8,
    objetivoPintar: 6,
    visualModel: { type: 'strip', numerator: 6, denominator: 8, accentColor: '#3b82f6' }
  },
  {
    id: 'agua_h10',
    question: "As fontes de água cristalina do templo dançam ao som da música. Regule a altura das fontes pintando exatamente 2/5 da barra hídrica:",
    partesTotais: 5,
    objetivoPintar: 2,
    visualModel: { type: 'strip', numerator: 2, denominator: 5, accentColor: '#3b82f6' }
  },
  {
    id: 'agua_h11',
    question: "O diadema de pérolas sagrado da rainha Otohime está energizado com 9 de 11 pérolas místicas. Pinte a fração de 9/11 na barra sagrada:",
    partesTotais: 11,
    objetivoPintar: 9,
    visualModel: { type: 'strip', numerator: 9, denominator: 11, accentColor: '#3b82f6' }
  },
  {
    id: 'agua_h12',
    question: "Para o mergulho em parafuso invertido, as nadadoras precisam de 4/6 de ar nos pulmões. Marque 4 de 6 partes na barra de respiração:",
    partesTotais: 6,
    objetivoPintar: 4,
    visualModel: { type: 'strip', numerator: 4, denominator: 6, accentColor: '#3b82f6' }
  },
  {
    id: 'agua_h13',
    question: "As carpas douradas do palácio nadam em formação. Represente a fração de 5/7 preenchendo os quadradinhos da barra aquática:",
    partesTotais: 7,
    objetivoPintar: 5,
    visualModel: { type: 'strip', numerator: 5, denominator: 7, accentColor: '#3b82f6' }
  },
  {
    id: 'agua_h14',
    question: "O grande turbilhão decorativo exige velocidade de rotação calibrada em 3/8 da potência máxima. Pinte 3 partes na barra de 8 divisões:",
    partesTotais: 8,
    objetivoPintar: 3,
    visualModel: { type: 'strip', numerator: 3, denominator: 8, accentColor: '#3b82f6' }
  },
  {
    id: 'agua_h15',
    question: "Coreografia de conchas cintilantes! Pinte exatamente 7/10 da barra para acender os corais iluminados do Palácio Submarino:",
    partesTotais: 10,
    objetivoPintar: 7,
    visualModel: { type: 'strip', numerator: 7, denominator: 10, accentColor: '#3b82f6' }
  },
  {
    id: 'agua_h16',
    question: "As tartarugas marinhas mensageiras do palácio nadam na raia real. Pinte 4/9 da distância na barra de navegação aquática:",
    partesTotais: 9,
    objetivoPintar: 4,
    visualModel: { type: 'strip', numerator: 4, denominator: 9, accentColor: '#3b82f6' }
  },
  {
    id: 'agua_h17',
    question: "Para a grande pirâmide aquática das sereias campeãs, marque 5/12 da capacidade na barra de sustentação:",
    partesTotais: 12,
    objetivoPintar: 5,
    visualModel: { type: 'strip', numerator: 5, denominator: 12, accentColor: '#3b82f6' }
  },
  {
    id: 'agua_h18',
    question: "Otohime faz um giro de cauda elegante sob a água cristalina! Pinte a fração de 2/4 (meia-volta) na barra de piruetas:",
    partesTotais: 4,
    objetivoPintar: 2,
    visualModel: { type: 'strip', numerator: 2, denominator: 4, accentColor: '#3b82f6' }
  },
  {
    id: 'agua_h19',
    question: "As harpas de coral tocam em compasso 4/5. Pinte exatamente 4 pedacinhos na barra mágica do palácio:",
    partesTotais: 5,
    objetivoPintar: 4,
    visualModel: { type: 'strip', numerator: 4, denominator: 5, accentColor: '#3b82f6' }
  },
  {
    id: 'agua_h20',
    question: "O grand finale do espetáculo de nado sincronizado! Pinte 8 de 10 setores para acionar a fonte luminosa imperial de água:",
    partesTotais: 10,
    objetivoPintar: 8,
    visualModel: { type: 'strip', numerator: 8, denominator: 10, accentColor: '#3b82f6' }
  }
];

// -------------------------------------------------------------
// 5. CIDADE DO SKATE (Tanuki - Skate): Ângulos & Frações de 360°
// -------------------------------------------------------------
export const HANDCRAFTED_SKATE: BankQuestion[] = [
  {
    id: 'skate_h1',
    question: "Você executou um giro incrível de 90° (um quarto de volta) sobre o corrimão da Cidade do Skate! Que fração simplificada de uma volta completa de 360° essa manobra representa?",
    alternatives: ['1/4', '1/2', '1/3'],
    correctAnswerIdx: 0,
    visualModel: { type: 'angle', degrees: 90, numerator: 1, denominator: 4, accentColor: '#7c3aed' }
  },
  {
    id: 'skate_h2',
    question: "Tanuki mandou um giro espetacular de 180° no ar, mudando de direção no halfpipe! Que fração reduzida e simplificada de um giro completo de 360° corresponde a essa manobra?",
    alternatives: ['1/2', '1/4', '2/3'],
    correctAnswerIdx: 0,
    visualModel: { type: 'angle', degrees: 180, numerator: 1, denominator: 2, accentColor: '#7c3aed' }
  },
  {
    id: 'skate_h3',
    question: "Para ganhar nota máxima na Cidade do Skate, você executa um salto com rotação de 270°. Qual fração irredutível de uma rotação completa de 360° essa manobra representa?",
    alternatives: ['3/4', '2/3', '5/6'],
    correctAnswerIdx: 0,
    visualModel: { type: 'angle', degrees: 270, numerator: 3, denominator: 4, accentColor: '#7c3aed' }
  },
  {
    id: 'skate_h4',
    question: "Manobra secreta urbana! Você rotacionou o skate em um slide no asfalto girando exatamente 60°. Qual é a fração simplificada desse giro em relação ao círculo de 360°?",
    alternatives: ['1/6', '1/5', '1/8'],
    correctAnswerIdx: 0,
    visualModel: { type: 'angle', degrees: 60, numerator: 1, denominator: 6, accentColor: '#7c3aed' }
  },
  {
    id: 'skate_h5',
    question: "Com muita velocidade na rampa de skate, você realiza uma rotação de 120° com o shape no ar. Simplifique a fração correspondente a esse belo giro parcial de 360°:",
    alternatives: ['1/3', '1/4', '2/5'],
    correctAnswerIdx: 0,
    visualModel: { type: 'angle', degrees: 120, numerator: 1, denominator: 3, accentColor: '#7c3aed' }
  },
  {
    id: 'skate_h6',
    question: "Um ajuste no ângulo das rodinhas em 30° melhora a estabilidade nas descidas. Qual fração simples de uma volta inteira (360°) esse pequeno ângulo representa?",
    alternatives: ['1/12', '1/10', '1/8'],
    correctAnswerIdx: 0,
    visualModel: { type: 'angle', degrees: 30, numerator: 1, denominator: 12, accentColor: '#7c3aed' }
  },
  {
    id: 'skate_h7',
    question: "Giro ousado no topo do corrimão! Você girou 240° antes de pousar com o skate na calçada. Simplifique a proporção dessa rotação em relação aos 360°:",
    alternatives: ['2/3', '3/4', '1/3'],
    correctAnswerIdx: 0,
    visualModel: { type: 'angle', degrees: 240, numerator: 2, denominator: 3, accentColor: '#7c3aed' }
  },
  {
    id: 'skate_h8',
    question: "Tanuki desafia você a executar um 'Tailslide' girando exatamente 45° no ar. Qual fração simples de uma rotação total de 360° você realizou?",
    alternatives: ['1/8', '1/6', '1/4'],
    correctAnswerIdx: 0,
    visualModel: { type: 'angle', degrees: 45, numerator: 1, denominator: 8, accentColor: '#7c3aed' }
  },
  {
    id: 'skate_h9',
    question: "Se uma volta completa no skate tem 360°, quantos graus tem uma manobra em que o skatista gira 1/2 volta no ar?",
    alternatives: ['180°', '90°', '270°'],
    correctAnswerIdx: 0,
    visualModel: { type: 'angle', degrees: 180, numerator: 1, denominator: 2, accentColor: '#7c3aed' }
  },
  {
    id: 'skate_h10',
    question: "Lucky fez uma manobra de 3/4 de volta sobre o funil da pista. Quantos graus o skate dele girou nessa acrobacia?",
    alternatives: ['270°', '180°', '360°'],
    correctAnswerIdx: 0,
    visualModel: { type: 'angle', degrees: 270, numerator: 3, denominator: 4, accentColor: '#7c3aed' }
  },
  {
    id: 'skate_h11',
    question: "Um giro radical de 300° no mega halfpipe da Cidade do Skate! Que fração irredutível de uma volta de 360° essa manobra representa?",
    alternatives: ['5/6', '4/5', '3/4'],
    correctAnswerIdx: 0,
    visualModel: { type: 'angle', degrees: 300, numerator: 5, denominator: 6, accentColor: '#7c3aed' }
  },
  {
    id: 'skate_h12',
    question: "Tanuki mandou uma rotação de 135° ao saltar a escadaria da praça. Simplifique 135/360 dividindo por 45:",
    alternatives: ['3/8', '2/5', '1/4'],
    correctAnswerIdx: 0,
    visualModel: { type: 'angle', degrees: 135, numerator: 3, denominator: 8, accentColor: '#7c3aed' }
  },
  {
    id: 'skate_h13',
    question: "Uma manobra perfeita de 360° completa quantas voltas inteiras com o skate?",
    alternatives: ['1 volta inteira', '2 voltas', 'Meia volta'],
    correctAnswerIdx: 0,
    visualModel: { type: 'angle', degrees: 360, numerator: 1, denominator: 1, accentColor: '#7c3aed' }
  },
  {
    id: 'skate_h14',
    question: "O Tanuki girou 210° ao descer a rampa em espiral. Simplifique 210/360 para descobrir a fração irredutível do giro:",
    alternatives: ['7/12', '5/12', '2/3'],
    correctAnswerIdx: 0,
    visualModel: { type: 'angle', degrees: 210, numerator: 7, denominator: 12, accentColor: '#7c3aed' }
  },
  {
    id: 'skate_h15',
    question: "Para desviar de uma caixa de papelão, Lucky girou seu skate em 1/6 de volta completa. Quantos graus ele mudou de rota?",
    alternatives: ['60°', '45°', '90°'],
    correctAnswerIdx: 0,
    visualModel: { type: 'angle', degrees: 60, numerator: 1, denominator: 6, accentColor: '#7c3aed' }
  },
  {
    id: 'skate_h16',
    question: "Um giro de 150° no ar sobre o banco de madeira da praça. Simplifique essa rotação em relação aos 360° totais:",
    alternatives: ['5/12', '1/3', '7/12'],
    correctAnswerIdx: 0,
    visualModel: { type: 'angle', degrees: 150, numerator: 5, denominator: 12, accentColor: '#7c3aed' }
  },
  {
    id: 'skate_h17',
    question: "Se o Tanuki realizou uma rotação de 315° no topo do bowl, qual fração simples de 360° essa manobra radical representa?",
    alternatives: ['7/8', '5/6', '3/4'],
    correctAnswerIdx: 0,
    visualModel: { type: 'angle', degrees: 315, numerator: 7, denominator: 8, accentColor: '#7c3aed' }
  },
  {
    id: 'skate_h18',
    question: "Um 'Kickflip' de 1/3 de volta completa equivale a girar quantos graus com o skate?",
    alternatives: ['120°', '90°', '180°'],
    correctAnswerIdx: 0,
    visualModel: { type: 'angle', degrees: 120, numerator: 1, denominator: 3, accentColor: '#7c3aed' }
  },
  {
    id: 'skate_h19',
    question: "Lucky deu um giro de 330° contornando uma estátua do Tanuki. Reduza a fração 330/360 para a sua forma irredutível:",
    alternatives: ['11/12', '5/6', '9/10'],
    correctAnswerIdx: 0,
    visualModel: { type: 'angle', degrees: 330, numerator: 11, denominator: 12, accentColor: '#7c3aed' }
  },
  {
    id: 'skate_h20',
    question: "Desafio supremo de Tanuki: 'Se eu girar 540°, fiz 1 volta inteira (360°) mais quantos graus de rotação fracionária?'",
    alternatives: ['180° (meia volta)', '90° (um quarto)', '270° (três quartos)'],
    correctAnswerIdx: 0,
    visualModel: { type: 'angle', degrees: 180, numerator: 1, denominator: 2, accentColor: '#7c3aed' }
  }
];

// -------------------------------------------------------------
// 6. DESERTO (Kijimuna - Corrida): Adição/Subtração denominadores iguais
// -------------------------------------------------------------
export const HANDCRAFTED_DESERTO: BankQuestion[] = [
  {
    id: 'deserto_h1',
    question: "Ajude Kijimuna na Maratona de Areia! Na primeira etapa ele correu 3/10 da pista, e na segunda correu mais 4/10 sob o sol forte. Calcule a soma (3/10 + 4/10) e pinte o total na barra:",
    partesTotais: 10,
    objetivoPintar: 7,
    visualModel: { type: 'strip', numerator: 7, denominator: 10, accentColor: '#ca8a04' }
  },
  {
    id: 'deserto_h2',
    question: "Corrida sob o sol do deserto! Kijimuna tinha 7/8 de água na garrafa e bebeu 3/8 durante o sprint inicial. Calcule a diferença (7/8 - 3/8) e pinte a água restante:",
    partesTotais: 8,
    objetivoPintar: 4,
    visualModel: { type: 'strip', numerator: 4, denominator: 8, accentColor: '#ca8a04' }
  },
  {
    id: 'deserto_h3',
    question: "Um vendaval de areia cobriu as marcas da pista! Kijimuna junta dois mapas que cobrem 2/7 e 3/7 da rota. Calcule a soma (2/7 + 3/7) e marque na barra de areia:",
    partesTotais: 7,
    objetivoPintar: 5,
    visualModel: { type: 'strip', numerator: 5, denominator: 7, accentColor: '#ca8a04' }
  },
  {
    id: 'deserto_h4',
    question: "Obstáculos de cactos bloqueiam o maratonista! Kijimuna planejou saltar 5/6 da pista, mas só conseguiu saltar 2/6. Calcule a diferença (5/6 - 2/6) e pinte o trecho restante:",
    partesTotais: 6,
    objetivoPintar: 3,
    visualModel: { type: 'strip', numerator: 3, denominator: 6, accentColor: '#ca8a04' }
  },
  {
    id: 'deserto_h5',
    question: "Kijimuna avançou 4/9 da distância no primeiro dia e 1/9 no segundo dia. Qual é o progresso total? Some (4/9 + 1/9) e marque na barra:",
    partesTotais: 9,
    objetivoPintar: 5,
    visualModel: { type: 'strip', numerator: 5, denominator: 9, accentColor: '#ca8a04' }
  },
  {
    id: 'deserto_h6',
    question: "Kijimuna subiu 5/5 de uma duna, mas escorregou para trás o equivalente a 2/5 dela. Calcule a diferença (5/5 - 2/5) e marque a duna conquistada na barra:",
    partesTotais: 5,
    objetivoPintar: 3,
    visualModel: { type: 'strip', numerator: 3, denominator: 5, accentColor: '#ca8a04' }
  },
  {
    id: 'deserto_h7',
    question: "Para cruzar o oásis sagrado, Lucky percorreu 1/12 da trilha e seu parceiro cobriu 6/12. Some os percursos (1/12 + 6/12) e pinte o total na barra:",
    partesTotais: 12,
    objetivoPintar: 7,
    visualModel: { type: 'strip', numerator: 7, denominator: 12, accentColor: '#ca8a04' }
  },
  {
    id: 'deserto_h8',
    question: "A barra de resistência estava em 9/11, mas o trecho rochoso consumiu 4/11. Calcule a resistência atual (9/11 - 4/11) e pinte na barra:",
    partesTotais: 11,
    objetivoPintar: 5,
    visualModel: { type: 'strip', numerator: 5, denominator: 11, accentColor: '#ca8a04' }
  },
  {
    id: 'deserto_h9',
    question: "Em um treino de velocidade matinal, Lucky correu 2/8 de volta e à tarde correu mais 3/8. Pinte a soma (2/8 + 3/8) na barra de areia:",
    partesTotais: 8,
    objetivoPintar: 5,
    visualModel: { type: 'strip', numerator: 5, denominator: 8, accentColor: '#ca8a04' }
  },
  {
    id: 'deserto_h10',
    question: "Uma caravana do deserto tinha 8/10 de suprimentos. Após cruzar as dunas, gastaram 5/10. Calcule a diferença (8/10 - 5/10) e pinte na barra:",
    partesTotais: 10,
    objetivoPintar: 3,
    visualModel: { type: 'strip', numerator: 3, denominator: 10, accentColor: '#ca8a04' }
  },
  {
    id: 'deserto_h11',
    question: "Kijimuna correu 3/7 de um circuito de pirâmides e deu uma arrancada de mais 3/7 no trecho plano. Pinte a soma (3/7 + 3/7) na barra:",
    partesTotais: 7,
    objetivoPintar: 6,
    visualModel: { type: 'strip', numerator: 6, denominator: 7, accentColor: '#ca8a04' }
  },
  {
    id: 'deserto_h12',
    question: "Um reservatório de água no oásis estava com 6/6 de capacidade. Os atletas consumiram 4/6 após a maratona. Calcule a água que restou (6/6 - 4/6) e pinte:",
    partesTotais: 6,
    objetivoPintar: 2,
    visualModel: { type: 'strip', numerator: 2, denominator: 6, accentColor: '#ca8a04' }
  },
  {
    id: 'deserto_h13',
    question: "O revezamento de tochas do deserto teve duas etapas: a primeira cobriu 2/11 da pista e a segunda cobriu 6/11. Pinte o trajeto total (2/11 + 6/11) na barra:",
    partesTotais: 11,
    objetivoPintar: 8,
    visualModel: { type: 'strip', numerator: 8, denominator: 11, accentColor: '#ca8a04' }
  },
  {
    id: 'deserto_h14',
    question: "Kijimuna cronometrou o treino: ele percorreu 5/12 na areia fina e mais 4/12 na areia batida. Pinte a soma (5/12 + 4/12) na barra de corrida:",
    partesTotais: 12,
    objetivoPintar: 9,
    visualModel: { type: 'strip', numerator: 9, denominator: 12, accentColor: '#ca8a04' }
  },
  {
    id: 'deserto_h15',
    question: "A esteira de areia sagrada tinha 7/9 de pó dourado. Um vento forte levou 2/9 embora. Calcule quanto pó restou (7/9 - 2/9) e pinte na barra:",
    partesTotais: 9,
    objetivoPintar: 5,
    visualModel: { type: 'strip', numerator: 5, denominator: 9, accentColor: '#ca8a04' }
  },
  {
    id: 'deserto_h16',
    question: "Lucky deu um salto sobre duas fendas: a primeira com 1/5 do comprimento da pista e a segunda com 2/5. Pinte a soma total (1/5 + 2/5):",
    partesTotais: 5,
    objetivoPintar: 3,
    visualModel: { type: 'strip', numerator: 3, denominator: 5, accentColor: '#ca8a04' }
  },
  {
    id: 'deserto_h17',
    question: "Kijimuna preparou 7/8 de litro de suco de cacto refrescante. Lucky bebeu 5/8 do litro. Pinte o suco restante (7/8 - 5/8) na barra:",
    partesTotais: 8,
    objetivoPintar: 2,
    visualModel: { type: 'strip', numerator: 2, denominator: 8, accentColor: '#ca8a04' }
  },
  {
    id: 'deserto_h18',
    question: "A largada da maratona foi dividida em 10 blocos: os corredores avançaram 4/10 pela manhã e mais 4/10 pela tarde. Pinte a soma (4/10 + 4/10):",
    partesTotais: 10,
    objetivoPintar: 8,
    visualModel: { type: 'strip', numerator: 8, denominator: 10, accentColor: '#ca8a04' }
  },
  {
    id: 'deserto_h19',
    question: "Para completar o treino da linha de chegada, Kijimuna tinha 6/7 de distância a percorrer e já concluiu 2/7. Pinte a distância restante (6/7 - 2/7):",
    partesTotais: 7,
    objetivoPintar: 4,
    visualModel: { type: 'strip', numerator: 4, denominator: 7, accentColor: '#ca8a04' }
  },
  {
    id: 'deserto_h20',
    question: "Sprint final da vitória! Kijimuna e Lucky somam seus esforços: 3/12 de arrancada mais 8/12 de aceleração. Pinte o total (3/12 + 8/12) na barra:",
    partesTotais: 12,
    objetivoPintar: 11,
    visualModel: { type: 'strip', numerator: 11, denominator: 12, accentColor: '#ca8a04' }
  }
];

// -------------------------------------------------------------
// 7. LAVA (Oni Supremo - Rugby): Adição/Subtração denominadores diferentes
// -------------------------------------------------------------
export const HANDCRAFTED_LAVA: BankQuestion[] = [
  {
    id: 'lava_h1',
    question: "CONFRONTO DO ONI DE LAVA! Para furar o bloqueio defensivo pesado do rugby vulcânico, calcule a soma das táticas: 1/2 + 1/3. Qual é a fração resultante simplificada?",
    alternatives: ['5/6', '2/5', '1/6'],
    correctAnswerIdx: 0,
    visualModel: { type: 'cross', numerator: 5, denominator: 6, secondaryNumerator: 1, secondaryDenominator: 2, accentColor: '#b91c1c' },
    explanation: 'Multiplicação cruzada: (1×3 + 1×2) / (2×3) = (3 + 2)/6 = 5/6!'
  },
  {
    id: 'lava_h2',
    question: "O Oni Supremo lança uma onda de calor! Para erguer uma barreira de rugby que resista ao magma, some as forças mágicas: 1/4 + 1/3. Qual fração representa esse escudo?",
    alternatives: ['7/12', '2/7', '5/12'],
    correctAnswerIdx: 0,
    visualModel: { type: 'cross', numerator: 7, denominator: 12, accentColor: '#b91c1c' }
  },
  {
    id: 'lava_h3',
    question: "Passe tático rápido de rugby de lava! Um passe longo cobre 2/3 da largura do campo, e o avanço em diagonal cobre mais 1/5. Some esses avanços (2/3 + 1/5):",
    alternatives: ['13/15', '3/8', '11/15'],
    correctAnswerIdx: 0,
    visualModel: { type: 'cross', numerator: 13, denominator: 15, accentColor: '#b91c1c' }
  },
  {
    id: 'lava_h4',
    question: "A armadura mística do Oni Supremo se alimenta de calor vulcânico. Você lança duas runas de gelo que neutralizam 1/2 e 1/5 dessa energia. Some as forças das runas (1/2 + 1/5):",
    alternatives: ['7/10', '2/7', '3/10'],
    correctAnswerIdx: 0,
    visualModel: { type: 'cross', numerator: 7, denominator: 10, accentColor: '#b91c1c' }
  },
  {
    id: 'lava_h5',
    question: "Rugby tático extremo! Para vencer a barreira de magma, os atletas de rugby correm 1/4 do campo na cinza e mais 2/5 na rocha firme. Some essas distâncias (1/4 + 2/5):",
    alternatives: ['13/20', '3/9', '11/20'],
    correctAnswerIdx: 0,
    visualModel: { type: 'cross', numerator: 13, denominator: 20, accentColor: '#b91c1c' }
  },
  {
    id: 'lava_h6',
    question: "O vulcão ruge e lança fumaça e cinzas! O time de rugby divide-se em duas rotas cobrindo 1/6 e 1/2 do campo seguro. Some essas rotas (1/6 + 1/2) na sua forma mais simples:",
    alternatives: ['2/3', '2/8', '5/6'],
    correctAnswerIdx: 0,
    visualModel: { type: 'cross', numerator: 2, denominator: 3, accentColor: '#b91c1c' }
  },
  {
    id: 'lava_h7',
    question: "O Oni tenta um tackle pesado! Você desvia combinando saltos ágeis que duram 3/8 e 1/4 de segundo. Calcule a soma simplificada desses tempos de reação (3/8 + 1/4):",
    alternatives: ['5/8', '4/12', '1/2'],
    correctAnswerIdx: 0,
    visualModel: { type: 'cross', numerator: 5, denominator: 8, accentColor: '#b91c1c' }
  },
  {
    id: 'lava_h8',
    question: "Jogada final na cratera! Passes rápidos duram 1/3 e 1/5 de minuto. Calcule o tempo total somando essas frações (1/3 + 1/5) para derrotar o Oni:",
    alternatives: ['8/15', '2/8', '7/15'],
    correctAnswerIdx: 0,
    visualModel: { type: 'cross', numerator: 8, denominator: 15, accentColor: '#b91c1c' }
  },
  {
    id: 'lava_h9',
    question: "Quanto vale a soma de 1/2 + 1/4? Dica: transforme 1/2 em 2/4 e some com 1/4:",
    alternatives: ['3/4', '2/6', '1/3'],
    correctAnswerIdx: 0,
    visualModel: { type: 'cross', numerator: 3, denominator: 4, accentColor: '#b91c1c' }
  },
  {
    id: 'lava_h10',
    question: "O Oni Azul defende a ala direita cobrindo 1/3 do campo, enquanto o Oni Vermelho cobre 2/5. Qual fração total do campo os dois irmãos Oni protegem (1/3 + 2/5)?",
    alternatives: ['11/15', '3/8', '7/15'],
    correctAnswerIdx: 0,
    visualModel: { type: 'cross', numerator: 11, denominator: 15, accentColor: '#b91c1c' }
  },
  {
    id: 'lava_h11',
    question: "Lucky corre em direção à linha de touchdown! Ele avançou 3/4 do campo, mas sofreu um recuo de 1/2 do campo por causa de uma onda de lava. Calcule a posição (3/4 - 1/2):",
    alternatives: ['1/4', '2/2', '1/2'],
    correctAnswerIdx: 0,
    visualModel: { type: 'cross', numerator: 1, denominator: 4, accentColor: '#b91c1c' }
  },
  {
    id: 'lava_h12',
    question: "A bola de rugby de fogo foi chutada a uma altura de 1/2 de quilômetro e subiu mais 2/7 com o impulso térmico. Some essas alturas (1/2 + 2/7):",
    alternatives: ['11/14', '3/9', '9/14'],
    correctAnswerIdx: 0,
    visualModel: { type: 'cross', numerator: 11, denominator: 14, accentColor: '#b91c1c' }
  },
  {
    id: 'lava_h13',
    question: "Para quebrar o escudo de pedra vulcânica, Lucky precisa desferir golpes somando 1/4 e 3/10 de energia mística. Qual é a soma dessas frações com MMC?",
    alternatives: ['11/20', '4/14', '9/20'],
    correctAnswerIdx: 0,
    visualModel: { type: 'cross', numerator: 11, denominator: 20, accentColor: '#b91c1c' }
  },
  {
    id: 'lava_h14',
    question: "O Oni Supremo salta sobre o poço de magma! A distância total é 1 inteiro. Se a ponte de pedra cobre 2/3 e o calor queima 1/6 dela, quanto sobra de pedra segura (2/3 - 1/6)?",
    alternatives: ['1/2', '1/3', '3/6'], // 3/6 simplifies to 1/2
    correctAnswerIdx: 0,
    visualModel: { type: 'cross', numerator: 1, denominator: 2, accentColor: '#b91c1c' }
  },
  {
    id: 'lava_h15',
    question: "Calcule a soma: 2/5 + 1/2. Multiplique cruzado e encontre a fração resultante:",
    alternatives: ['9/10', '3/7', '7/10'],
    correctAnswerIdx: 0,
    visualModel: { type: 'cross', numerator: 9, denominator: 10, accentColor: '#b91c1c' }
  },
  {
    id: 'lava_h16',
    question: "Um passe cruzado de rugby cobriu 1/3 da linha lateral e outro passe cobriu 1/6. Qual foi o avanço total combinado simplificado (1/3 + 1/6)?",
    alternatives: ['1/2', '2/9', '2/6'],
    correctAnswerIdx: 0,
    visualModel: { type: 'cross', numerator: 1, denominator: 2, accentColor: '#b91c1c' }
  },
  {
    id: 'lava_h17',
    question: "A armadura de lava do Oni perdeu 3/4 de calor com o feitiço de gelo e mais 1/5 com a água benta. Quanto calor no total ela perdeu (3/4 + 1/5)?",
    alternatives: ['19/20', '4/9', '17/20'],
    correctAnswerIdx: 0,
    visualModel: { type: 'cross', numerator: 19, denominator: 20, accentColor: '#b91c1c' }
  },
  {
    id: 'lava_h18',
    question: "Calcule a diferença entre as frações: 5/6 - 1/3. Simplifique a resposta final:",
    alternatives: ['1/2', '4/3', '2/6'],
    correctAnswerIdx: 0,
    visualModel: { type: 'cross', numerator: 1, denominator: 2, accentColor: '#b91c1c' }
  },
  {
    id: 'lava_h19',
    question: "Para o try final no campo de cinzas, Lucky precisa de 1/3 + 3/8 de avanço tático. Qual é o valor dessa soma de frações?",
    alternatives: ['17/24', '4/11', '15/24'],
    correctAnswerIdx: 0,
    visualModel: { type: 'cross', numerator: 17, denominator: 24, accentColor: '#b91c1c' }
  },
  {
    id: 'lava_h20',
    question: "TOUCHDOWN DOS CAMPEÕES! A jogada mestra definitiva combina forças: 2/3 + 1/4. Qual fração representa o touchdown épico sobre o Oni?",
    alternatives: ['11/12', '3/7', '9/12'],
    correctAnswerIdx: 0,
    visualModel: { type: 'cross', numerator: 11, denominator: 12, accentColor: '#b91c1c' }
  }
];

export const QUESTIONS_BANK: Record<Exclude<BiomeType, 'VILA'>, BankQuestion[]> = {
  BAMBU: HANDCRAFTED_BAMBU,
  NEVE: HANDCRAFTED_NEVE,
  LAGO_LOTUS: HANDCRAFTED_LOTUS,
  PALACIO_AGUA: HANDCRAFTED_AGUA,
  CIDADE_SKATE: HANDCRAFTED_SKATE,
  DESERTO: HANDCRAFTED_DESERTO,
  LAVA: HANDCRAFTED_LAVA
};

// -------------------------------------------------------------
// Procedural Dynamic Generators (Infinite varied generation)
// -------------------------------------------------------------

// BAMBU (Tengu - Simplification)
function generateDynamicBambuQuestion(): BankQuestion {
  const baseFractions = [
    { num: 1, den: 2 },
    { num: 1, den: 3 },
    { num: 2, den: 3 },
    { num: 1, den: 4 },
    { num: 3, den: 4 },
    { num: 1, den: 5 },
    { num: 2, den: 5 },
    { num: 3, den: 5 },
    { num: 4, den: 5 },
    { num: 1, den: 6 },
    { num: 5, den: 6 },
    { num: 3, den: 8 },
    { num: 5, den: 8 },
    { num: 7, den: 8 },
    { num: 3, den: 10 },
    { num: 7, den: 10 },
    { num: 9, den: 10 }
  ];

  const base = baseFractions[Math.floor(Math.random() * baseFractions.length)];
  const multipliers = [2, 3, 4, 5, 6, 7, 8, 9, 10];
  const mult = multipliers[Math.floor(Math.random() * multipliers.length)];
  const bigNum = base.num * mult;
  const bigDen = base.den * mult;
  const correctStr = `${base.num}/${base.den}`;

  const wrongSet = new Set<string>();
  // Distractor 1: inverse or unsimplified
  while (wrongSet.size < 2) {
    const rBase = baseFractions[Math.floor(Math.random() * baseFractions.length)];
    const rStr = `${rBase.num}/${rBase.den}`;
    if (rStr !== correctStr) {
      wrongSet.add(rStr);
    }
  }

  const wrongOptions = Array.from(wrongSet);
  const alternatives = shuffleArray([correctStr, wrongOptions[0], wrongOptions[1]]);
  const correctAnswerIdx = alternatives.indexOf(correctStr);

  const stories = [
    `Tengu desferiu o lendário Saque Cortado de Bambu! A bolinha viaja girando na frequência de ${bigNum}/${bigDen}. Simplifique para a fração irredutível para contra-atacar no tempo certo:`,
    `A plateia nas arquibancadas de bambu ruge! De ${bigNum}/${bigDen} torcedores do ginásio, a grande maioria apoia seu espírito esportivo. Simplifique essa proporção:`,
    `Durante um rali eletrizante de 20 rebatidas, a raquete de Tengu cobriu exatamente ${bigNum}/${bigDen} da área da mesa. Qual fração irredutível representa essa área?`,
    `A velocidade do saque cruzado atingiu ${bigNum}/${bigDen} da marca histórica do templo de ping pong. Reduza essa fração para sua forma mais elegante:`,
    `A borracha de alta aderência da raquete sagrada rebateu a bola a ${bigNum}/${bigDen} de precisão no centro da linha. Simplifique essa precisão:`
  ];

  const question = stories[Math.floor(Math.random() * stories.length)];

  return {
    id: `bambu_dyn_${Date.now()}_${Math.floor(Math.random() * 9999)}`,
    question,
    alternatives,
    correctAnswerIdx,
    visualModel: {
      type: 'pie',
      numerator: bigNum,
      denominator: bigDen,
      accentColor: '#16a34a'
    },
    explanation: `Dividindo ${bigNum} e ${bigDen} por ${mult}, chegamos à fração irredutível ${correctStr}!`
  };
}

// NEVE (Fukuro - Climbing Complements)
function generateDynamicNeveQuestion(): BankQuestion {
  const complements = [
    { num: 1, den: 3 },
    { num: 2, den: 3 },
    { num: 1, den: 4 },
    { num: 3, den: 4 },
    { num: 1, den: 2 },
    { num: 1, den: 5 },
    { num: 2, den: 5 },
    { num: 3, den: 5 },
    { num: 4, den: 5 },
    { num: 1, den: 6 },
    { num: 5, den: 6 },
    { num: 3, den: 8 },
    { num: 5, den: 8 }
  ];

  const base = complements[Math.floor(Math.random() * complements.length)];
  const mult = Math.floor(Math.random() * 4) + 2; // 2 to 5
  const total = base.den * mult;
  const remaining = base.num * mult;
  const climbed = total - remaining;
  const correctStr = `${base.num}/${base.den}`;

  const wrongSet = new Set<string>();
  // Distractor: climbed fraction instead of remaining
  const [cNum, cDen] = simplify(climbed, total);
  if (`${cNum}/${cDen}` !== correctStr) {
    wrongSet.add(`${cNum}/${cDen}`);
  }
  while (wrongSet.size < 2) {
    const rBase = complements[Math.floor(Math.random() * complements.length)];
    const rStr = `${rBase.num}/${rBase.den}`;
    if (rStr !== correctStr) {
      wrongSet.add(rStr);
    }
  }

  const wrongOptions = Array.from(wrongSet);
  const alternatives = shuffleArray([correctStr, wrongOptions[0], wrongOptions[1]]);
  const correctAnswerIdx = alternatives.indexOf(correctStr);

  const stories = [
    `Você e o sábio Fukuro estão escalando o 'Pico do Vento Gelado'. Dos ${total} metros da parede de gelo, vocês já subiram ${climbed} metros. Qual fração simplificada ainda falta para o cume?`,
    `Uma nevasca cobriu a encosta rochosa de ${total} metros! Vocês venceram ${climbed} metros com os grampos. Que fração irredutível do paredão ainda resta subir?`,
    `A trilha do pico nevado tem ${total} metros de altitude. Lucky já conquistou ${climbed} metros até o primeiro patamar. Que fração simplificada separa você do topo?`,
    `Para tocar o sino dourado na montanha de Fukuro (${total} metros), você escalou ${climbed} metros. Qual fração reduzida representa o trecho final restante?`
  ];

  return {
    id: `neve_dyn_${Date.now()}_${Math.floor(Math.random() * 9999)}`,
    question: stories[Math.floor(Math.random() * stories.length)],
    alternatives,
    correctAnswerIdx,
    visualModel: {
      type: 'strip',
      numerator: remaining,
      denominator: total,
      accentColor: '#0284c7'
    },
    explanation: `Faltam ${remaining} metros de ${total} metros. Simplificando ${remaining}/${total} chegamos a ${correctStr}!`
  };
}

// LAGO DE LÓTUS (Yoichi - Archery Fractions)
function generateDynamicLotusQuestion(): BankQuestion {
  const fractionPairs = [
    { n1: 1, d1: 2, n2: 3, d2: 4, name: 'a metade (1/2) de 3/4' },
    { n1: 1, d1: 2, n2: 2, d2: 3, name: 'a metade (1/2) de 2/3' },
    { n1: 1, d1: 3, n2: 3, d2: 5, name: 'a terça parte (1/3) de 3/5' },
    { n1: 1, d1: 4, n2: 4, d2: 5, name: 'a quarta parte (1/4) de 4/5' },
    { n1: 1, d1: 2, n2: 5, d2: 8, name: 'a metade (1/2) de 5/8' },
    { n1: 1, d1: 3, n2: 6, d2: 7, name: 'a terça parte (1/3) de 6/7' },
    { n1: 2, d1: 3, n2: 3, d2: 4, name: 'dois terços (2/3) de 3/4' },
    { n1: 1, d1: 2, n2: 7, d2: 10, name: 'a metade (1/2) de 7/10' }
  ];

  const choice = fractionPairs[Math.floor(Math.random() * fractionPairs.length)];
  const [resN, resD] = simplify(choice.n1 * choice.n2, choice.d1 * choice.d2);
  const correctStr = `${resN}/${resD}`;

  const wrongSet = new Set<string>();
  wrongSet.add(`${choice.n2}/${choice.d2}`); // Forgot to multiply
  const [invN, invD] = simplify(choice.n1 + choice.n2, choice.d1 + choice.d2);
  if (`${invN}/${invD}` !== correctStr) {
    wrongSet.add(`${invN}/${invD}`);
  }
  while (wrongSet.size < 2) {
    const randD = [6, 8, 9, 10, 12, 15, 16, 20][Math.floor(Math.random() * 8)];
    const randN = Math.floor(Math.random() * (randD - 1)) + 1;
    const [rn, rd] = simplify(randN, randD);
    if (`${rn}/${rd}` !== correctStr) {
      wrongSet.add(`${rn}/${rd}`);
    }
  }

  const wrongOptions = Array.from(wrongSet);
  const alternatives = shuffleArray([correctStr, wrongOptions[0], wrongOptions[1]]);
  const correctAnswerIdx = alternatives.indexOf(correctStr);

  const stories = [
    `Mira zen com Yoichi! Para acertar a maçã flutuante no lago de lótus, calcule ${choice.name} do vento de bambu. Qual fração simplificada representa o tiro perfeito?`,
    `A flecha de prata foi disparada com força calibrada para cobrir ${choice.name} da distância máxima do santuário. Qual fração de distância ela alcançou?`,
    `O anel dourado central do alvo ocupa ${choice.name} da área total do alvo flutuante. Qual fração do alvo ele representa?`
  ];

  return {
    id: `lotus_dyn_${Date.now()}_${Math.floor(Math.random() * 9999)}`,
    question: stories[Math.floor(Math.random() * stories.length)],
    alternatives,
    correctAnswerIdx,
    visualModel: {
      type: 'target',
      numerator: resN,
      denominator: resD,
      accentColor: '#0d9488'
    },
    explanation: `Multiplicando numeradores e denominadores e simplificando: (${choice.n1}×${choice.n2})/(${choice.d1}×${choice.d2}) = ${correctStr}!`
  };
}

// PALÁCIO DA ÁGUA (Otohime - Swimming painting)
function generateDynamicAguaQuestion(): BankQuestion {
  const parts = Math.floor(Math.random() * 8) + 4; // 4 to 11
  const paint = Math.floor(Math.random() * (parts - 2)) + 2; // 2 to parts-1

  const stories = [
    `Nado sincronizado com as sereias! Para alinhar as nadadoras em um círculo concêntrico perfeito sob as ondas, pinte exatamente ${paint}/${parts} da barra aquática:`,
    `A imperatriz Otohime pede sincronia absoluta de toda a corte! Calibre o nível das conchas dançantes marcando a fração de ${paint}/${parts} na barra:`,
    `Para o espetacular salto triplo sincronizado que encanta o palácio, as atletas precisam de ${paint}/${parts} de impulso. Pinte essa fração na barra de energia:`,
    `O espetáculo de golfinhos mágicos começou! Pinte a barra na proporção de ${paint}/${parts} para sincronizar os saltos com a harpa imperial:`
  ];

  return {
    id: `agua_dyn_${Date.now()}_${Math.floor(Math.random() * 9999)}`,
    question: stories[Math.floor(Math.random() * stories.length)],
    partesTotais: parts,
    objetivoPintar: paint,
    visualModel: {
      type: 'strip',
      numerator: paint,
      denominator: parts,
      accentColor: '#3b82f6'
    }
  };
}

// CIDADE DO SKATE (Tanuki - Skate Angles)
function generateDynamicSkateQuestion(): BankQuestion {
  const angles = [
    { deg: 30, num: 1, den: 12 },
    { deg: 45, num: 1, den: 8 },
    { deg: 60, num: 1, den: 6 },
    { deg: 90, num: 1, den: 4 },
    { deg: 120, num: 1, den: 3 },
    { deg: 135, num: 3, den: 8 },
    { deg: 150, num: 5, den: 12 },
    { deg: 180, num: 1, den: 2 },
    { deg: 210, num: 7, den: 12 },
    { deg: 240, num: 2, den: 3 },
    { deg: 270, num: 3, den: 4 },
    { deg: 300, num: 5, den: 6 },
    { deg: 315, num: 7, den: 8 },
    { deg: 330, num: 11, den: 12 }
  ];

  const choice = angles[Math.floor(Math.random() * angles.length)];
  const correctStr = `${choice.num}/${choice.den}`;

  const wrongSet = new Set<string>();
  while (wrongSet.size < 2) {
    const r = angles[Math.floor(Math.random() * angles.length)];
    const rStr = `${r.num}/${r.den}`;
    if (rStr !== correctStr) {
      wrongSet.add(rStr);
    }
  }

  const wrongOptions = Array.from(wrongSet);
  const alternatives = shuffleArray([correctStr, wrongOptions[0], wrongOptions[1]]);
  const correctAnswerIdx = alternatives.indexOf(correctStr);

  const stories = [
    `Você realizou um giro eletrizante de ${choice.deg}° no corrimão da Cidade do Skate! Que fração simplificada de uma volta completa de 360° essa manobra radical representa?`,
    `Tanuki mandou uma manobra no ar girando exatamente ${choice.deg}° no halfpipe! Que fração reduzida de um giro completo (360°) corresponde a esse feito?`,
    `Para impressionar os jurados do torneio urbano, Lucky girou seu skate em ${choice.deg}° antes de aterrissar. Qual fração irredutível de 360° representa essa rotação?`
  ];

  return {
    id: `skate_dyn_${Date.now()}_${Math.floor(Math.random() * 9999)}`,
    question: stories[Math.floor(Math.random() * stories.length)],
    alternatives,
    correctAnswerIdx,
    visualModel: {
      type: 'angle',
      degrees: choice.deg,
      numerator: choice.num,
      denominator: choice.den,
      accentColor: '#7c3aed'
    },
    explanation: `Dividindo ${choice.deg}° por 360° e simplificando, encontramos exatamente ${correctStr} de uma volta completa!`
  };
}

// DESERTO (Kijimuna - Running additions)
function generateDynamicDesertoQuestion(): BankQuestion {
  const den = Math.floor(Math.random() * 6) + 5; // 5 to 10
  const isAdd = Math.random() > 0.4;

  if (isAdd) {
    const a1 = Math.floor(Math.random() * 3) + 1;
    const a2 = Math.floor(Math.random() * 3) + 1;
    const safeA2 = Math.min(a2, den - a1 - 1);
    const sum = a1 + safeA2;

    const stories = [
      `Ajude Kijimuna na Maratona de Areia! Ele correu ${a1}/${den} da pista no primeiro sprint e ${safeA2}/${den} no segundo sob o sol forte. Calcule a soma (${a1}/${den} + ${safeA2}/${den}) e pinte na barra:`,
      `Vendaval no deserto! Para recuperar a rota da corrida, Kijimuna soma dois trechos do mapa medindo ${a1}/${den} e ${safeA2}/${den}. Calcule a soma (${a1}/${den} + ${safeA2}/${den}) e pinte na barra:`
    ];

    return {
      id: `deserto_dyn_${Date.now()}_${Math.floor(Math.random() * 9999)}`,
      question: stories[Math.floor(Math.random() * stories.length)],
      partesTotais: den,
      objetivoPintar: sum,
      visualModel: {
        type: 'strip',
        numerator: sum,
        denominator: den,
        accentColor: '#ca8a04'
      }
    };
  } else {
    const a1 = Math.floor(Math.random() * 3) + 4; // 4 to 6
    const safeA1 = Math.min(a1, den);
    const a2 = Math.floor(Math.random() * 2) + 1; // 1 to 2
    const diff = safeA1 - a2;

    const stories = [
      `Kijimuna tinha abastecido ${safeA1}/${den} de sua garrafa d'água no deserto e bebeu ${a2}/${den} durante a subida da duna. Calcule a água restante (${safeA1}/${den} - ${a2}/${den}) e pinte na barra:`,
      `Obstáculos de cactos gigantes! Lucky planejou saltar ${safeA1}/${den} do trecho arenoso, mas recuou ${a2}/${den}. Calcule a diferença (${safeA1}/${den} - ${a2}/${den}) e marque na barra:`
    ];

    return {
      id: `deserto_dyn_${Date.now()}_${Math.floor(Math.random() * 9999)}`,
      question: stories[Math.floor(Math.random() * stories.length)],
      partesTotais: den,
      objetivoPintar: diff,
      visualModel: {
        type: 'strip',
        numerator: diff,
        denominator: den,
        accentColor: '#ca8a04'
      }
    };
  }
}

// LAVA (Oni Supremo - Rugby with MMC)
function generateDynamicLavaQuestion(): BankQuestion {
  const options = [
    { n1: 1, d1: 2, n2: 1, d2: 3, sumN: 5, sumD: 6 },
    { n1: 1, d1: 2, n2: 1, d2: 4, sumN: 3, sumD: 4 },
    { n1: 1, d1: 2, n2: 1, d2: 5, sumN: 7, sumD: 10 },
    { n1: 1, d1: 3, n2: 1, d2: 4, sumN: 7, sumD: 12 },
    { n1: 1, d1: 3, n2: 1, d2: 5, sumN: 8, sumD: 15 },
    { n1: 1, d1: 4, n2: 1, d2: 5, sumN: 9, sumD: 20 },
    { n1: 1, d1: 2, n2: 2, d2: 5, sumN: 9, sumD: 10 },
    { n1: 1, d1: 3, n2: 2, d2: 5, sumN: 11, sumD: 15 },
    { n1: 2, d1: 3, n2: 1, d2: 5, sumN: 13, sumD: 15 },
    { n1: 1, d1: 4, n2: 2, d2: 5, sumN: 13, sumD: 20 },
    { n1: 1, d1: 2, n2: 1, d2: 6, sumN: 2, sumD: 3 },
    { n1: 1, d1: 3, n2: 1, d2: 6, sumN: 1, sumD: 2 },
    { n1: 2, d1: 3, n2: 1, d2: 4, sumN: 11, sumD: 12 }
  ];

  const choice = options[Math.floor(Math.random() * options.length)];
  const correctStr = `${choice.sumN}/${choice.sumD}`;

  // Distractor 1: direct sum mistake (n1+n2)/(d1+d2)
  const [mistakeN, mistakeD] = simplify(choice.n1 + choice.n2, choice.d1 + choice.d2);
  const mistakeStr = `${mistakeN}/${mistakeD}`;

  const wrongSet = new Set<string>();
  if (mistakeStr !== correctStr) {
    wrongSet.add(mistakeStr);
  }

  while (wrongSet.size < 2) {
    const r = options[Math.floor(Math.random() * options.length)];
    const rStr = `${r.sumN}/${r.sumD}`;
    if (rStr !== correctStr) {
      wrongSet.add(rStr);
    }
  }

  const wrongOptions = Array.from(wrongSet);
  const alternatives = shuffleArray([correctStr, wrongOptions[0], wrongOptions[1]]);
  const correctAnswerIdx = alternatives.indexOf(correctStr);

  const stories = [
    `CONFRONTO FINAL DO ONI DE LAVA! Para furar o bloqueio defensivo pesado do rugby vulcânico, calcule a soma: ${choice.n1}/${choice.d1} + ${choice.n2}/${choice.d2}. Qual é a fração resultante simplificada?`,
    `O Oni Supremo lança uma barreira de chamas! Some as forças mágicas das runas (${choice.n1}/${choice.d1} + ${choice.n2}/${choice.d2}) para erguer o escudo térmico ideal:`,
    `Passe tático decisivo de rugby na cratera de magma! Um passe longo cobriu ${choice.n1}/${choice.d1} da linha e o avanço seguinte cobriu mais ${choice.n2}/${choice.d2}. Some essas distâncias:`
  ];

  return {
    id: `lava_dyn_${Date.now()}_${Math.floor(Math.random() * 9999)}`,
    question: stories[Math.floor(Math.random() * stories.length)],
    alternatives,
    correctAnswerIdx,
    visualModel: {
      type: 'cross',
      numerator: choice.sumN,
      denominator: choice.sumD,
      secondaryNumerator: choice.n1,
      secondaryDenominator: choice.d1,
      accentColor: '#b91c1c'
    },
    explanation: `Fazendo MMC / multiplicação cruzada: (${choice.n1}×${choice.d2} + ${choice.n2}×${choice.d1}) / (${choice.d1}×${choice.d2}) = ${correctStr}!`
  };
}

// Session history tracking to ensure zero repetitions
const sessionUsedIds = new Set<string>();

/**
 * Intelligent selector: blends handcrafted stories with procedural generation
 * and guarantees that questions do not repeat during the player's session!
 */
export function getUniqueQuestion(
  biome: Exclude<BiomeType, 'VILA'>,
  currentChallengeUsedIds: string[] = []
): BankQuestion {
  const bank = QUESTIONS_BANK[biome] || [];

  // Filter available handcrafted questions not used yet in current challenge or session
  const availableHandcrafted = bank.filter(
    (q) => !currentChallengeUsedIds.includes(q.id) && !sessionUsedIds.has(q.id)
  );

  // If we have available handcrafted questions, 70% chance to pick one, 30% dynamic generator
  if (availableHandcrafted.length > 0 && Math.random() < 0.7) {
    const chosen = availableHandcrafted[Math.floor(Math.random() * availableHandcrafted.length)];
    sessionUsedIds.add(chosen.id);
    return chosen;
  }

  // Otherwise, invoke the dynamic procedural generator
  let dynQuestion: BankQuestion;
  switch (biome) {
    case 'BAMBU':
      dynQuestion = generateDynamicBambuQuestion();
      break;
    case 'NEVE':
      dynQuestion = generateDynamicNeveQuestion();
      break;
    case 'LAGO_LOTUS':
      dynQuestion = generateDynamicLotusQuestion();
      break;
    case 'PALACIO_AGUA':
      dynQuestion = generateDynamicAguaQuestion();
      break;
    case 'CIDADE_SKATE':
      dynQuestion = generateDynamicSkateQuestion();
      break;
    case 'DESERTO':
      dynQuestion = generateDynamicDesertoQuestion();
      break;
    case 'LAVA':
      dynQuestion = generateDynamicLavaQuestion();
      break;
    default:
      dynQuestion = generateDynamicBambuQuestion();
  }

  sessionUsedIds.add(dynQuestion.id);
  return dynQuestion;
}
