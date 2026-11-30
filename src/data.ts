/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { NPC, Chest } from './types';

export const INITIAL_NPCS: NPC[] = [
  {
    nome: 'Totem Guia',
    x: 60 * 48,
    y: 42 * 48,
    color: '#eab308',
    mask: 'totem',
    biome: 'VILA',
    dialogue: [
      { speaker: 'NPC', expression: 'happy', text: 'Olá, pequeno(a) aventureiro(a)! Bem-vindo(a) à Praça Torii da nossa maravilhosa ilha!' },
      { speaker: 'LUCKY', expression: 'happy', text: 'Miau! Que lugar incrível! Bandeiras, lanternas e todo mundo falando sobre frações e esportes!' },
      { speaker: 'NPC', expression: 'determined', text: 'Eu sou o Totem Guia e vou te ensinar o segredo mágico das Frações para você ser um super campeão!' },
      { speaker: 'NPC', expression: 'thinking', text: 'O que é uma fração? Pense em uma pizza dividida em pedaços iguais! O [hl:Denominador] (embaixo) diz o total de fatias, e o [hl:Numerador] (em cima) diz quantas você pegou!' },
      { speaker: 'LUCKY', expression: 'surprised', text: 'Uau! Então [frac:3/4] são 3 fatias de uma pizza cortada em 4 partes iguais?' },
      { speaker: 'NPC', expression: 'happy', text: 'Exato! A ilha está dividida em 7 grandes regiões esportivas ao redor do nosso Hub Central:' },
      { speaker: 'NPC', text: '• Noroeste (Floresta de Bambu): Encontre o Mestre Tengu para aprender a simplificar frações no Ping Pong!' },
      { speaker: 'NPC', text: '• Norte (Montanha Nevada): Escale com Fukuro para calcular frações de percurso e alturas!' },
      { speaker: 'NPC', text: '• Oeste (Lago de Lótus): Dispare flechas com Yoichi e descubra frações de frações!' },
      { speaker: 'NPC', text: '• Leste (Cidade Tanooki): Faça giros de 360° no Skate com Tanuki convertendo ângulos em frações!' },
      { speaker: 'NPC', text: '• Sul/Sudeste (Praia Tropical & Palácio Subaquático): Corra com Kijimuna na areia e nade com Otohime!' },
      { speaker: 'NPC', expression: 'surprised', text: '• Nordeste (Campo de Lava): [shake:Atenção!] Enfrente os ferozes Irmãos Oni (Aka-Oni e Ao-Oni) no Rugby de Magma com multiplicação e divisão!' },
      { speaker: 'LUCKY', expression: 'determined', text: 'Entendido! Sete Campeões, quatro equipas na praça e um monte de desafios — vou conquistar todos os Pergaminhos!' },
    ]
  },
  {
    nome: 'Tengu (Ping Pong)',
    x: 22 * 48,
    y: 22 * 48,
    color: '#15803d',
    mask: 'tengu',
    biome: 'BAMBU',
    dialogue: [
      { speaker: 'NPC', expression: 'happy', text: 'Ahaha! Oi, gata ninja! Eu sou o Tengu, o mestre do Ping Pong de Bambu!' },
      { speaker: 'LUCKY', expression: 'happy', text: 'Ouvi falar dos seus saques velozes lá na Praça Central! Estou pronta para o rali!' },
      { speaker: 'NPC', expression: 'determined', text: 'Para rebater os meus saques mágicos e super rápidos, vamos brincar de encolher as frações!' },
      { speaker: 'NPC', expression: 'thinking', text: '[hl:Simplificar] uma fração é dividir o Numerador e o Denominador pelo mesmo número — mantendo a mesma quantidade, como transformar [frac:4/8] em [frac:1/2]!' },
      { speaker: 'LUCKY', expression: 'determined', text: 'Cortar em cima e embaixo pelo mesmo divisor! Deixe a raquete comigo, Mestre Tengu!' },
    ]
  },
  {
    nome: 'Fukuro (Escalada)',
    x: 60 * 48,
    y: 16 * 48,
    color: '#0284c7',
    mask: 'fukuro',
    biome: 'NEVE',
    dialogue: [
      { speaker: 'NPC', expression: 'surprised', text: 'Brrr... que friozinho bom no alto da Montanha Nevada! Eu sou o Fukuro, mestre da Escalada!' },
      { speaker: 'LUCKY', expression: 'thinking', text: 'Uau, o paredão de gelo é enorme! Como calculamos quanto ainda falta para o topo?' },
      { speaker: 'NPC', expression: 'determined', text: 'Sabedoria alpina: se o caminho todo tem 5 metros e já subimos 3 metros, faltam exatamente [frac:2/5] para completar o inteiro [frac:5/5]!' },
      { speaker: 'LUCKY', expression: 'determined', text: 'Certo! Subtrair do [hl:denominador comum] para descobrir a fração restante! Vamos escalar até as nuvens!' },
    ]
  },
  {
    nome: 'Yoichi (Arquearia)',
    x: 22 * 48,
    y: 67 * 48,
    color: '#0d9488',
    mask: 'raposa',
    biome: 'LAGO_LOTUS',
    dialogue: [
      { speaker: 'NPC', expression: 'neutral', text: 'Shh... sinta a brisa marítima a soprar da Praia do Arqueiro até ao Lago de Lótus. Eu sou Yoichi, o arqueiro da baía.' },
      { speaker: 'LUCKY', expression: 'surprised', text: 'Os teus barcos tradicionais wasen carregam alvos de palha e o leque dourado! Qual é a prova do torneio?' },
      { speaker: 'NPC', expression: 'determined', text: 'Segure o arco Yumi para tensionar o tiro, observe a Biruta de Vento e acerte 9 barcos em 3 fases: razões, escalas fracionárias e [hl:probabilidade]!' },
      { speaker: 'NPC', expression: 'happy', text: 'E lembra-te: 2 acertos seguidos despertam a Flecha Solar Perfurante, que ignora a brisa para atingir o meu Leque Dourado!' },
      { speaker: 'LUCKY', expression: 'determined', text: 'Arco tensionado, olho na biruta e contas afiadas! Vamos começar o torneio de arquearia!' },
    ]
  },
  {
    nome: 'Otohime (Nado)',
    x: 100 * 48,
    y: 80 * 48,
    color: '#3b82f6',
    mask: 'peixe',
    biome: 'PALACIO_AGUA',
    dialogue: [
      { speaker: 'NPC', expression: 'happy', text: 'Glub, glub! Seja bem-vinda ao Palácio Subaquático, querida! Sou a Princesa Otohime, rainha da Natação Artística!' },
      { speaker: 'LUCKY', expression: 'happy', text: 'As lanternas flutuantes e as carpas Koi deixam a piscina mágica! Como funciona a coreografia?' },
      { speaker: 'NPC', expression: 'thinking', text: 'Nade até à flor de lótus com o [hl:decimal ou percentagem] certa — e dê uma pirueta no instante em que o anel luminoso tocar as pétalas!' },
      { speaker: 'NPC', expression: 'determined', text: 'Prepare-se para 3 Atos musicais: frações decimais, trocas da Onda Espelho e uma sequência crescente rumo à Lótus Dourada!' },
      { speaker: 'LUCKY', expression: 'determined', text: 'Deixe o ritmo do koto guiar as minhas patas! Estou pronta para o Grande Finale!' },
    ]
  },
  {
    nome: 'Tanuki (Skate)',
    x: 97 * 48,
    y: 58 * 48,
    color: '#7c3aed',
    mask: 'tanuki',
    biome: 'CIDADE_SKATE',
    dialogue: [
      { speaker: 'NPC', expression: 'happy', text: 'E aí, Lucky! Beleza? Eu sou Tanuki, o mestre das manobras de Skate da Cidade!' },
      { speaker: 'LUCKY', expression: 'thinking', text: 'Essas rampas são iradas! Mas como você transforma manobras e graus em frações?' },
      { speaker: 'NPC', expression: 'determined', text: 'Fácil demais! Uma volta inteira tem 360°! Meia-volta de 180° equivale a [frac:1/2], e um giro de 90° equivale a [frac:1/4]!' },
      { speaker: 'LUCKY', expression: 'happy', text: '180° é [frac:1/2] e 90° é [frac:1/4]! Subindo no skate agora mesmo para mandar um 360° perfeito!' },
    ]
  },
  {
    nome: 'Kijimuna (Corrida)',
    x: 64 * 48,
    y: 81 * 48,
    color: '#ca8a04',
    mask: 'passaro',
    biome: 'DESERTO',
    dialogue: [
      { speaker: 'NPC', expression: 'happy', text: 'Aloha e bem-vinda à grande linha de largada da Costa Tropical! Sou o Líder Kijimuna, guardião da Maratona Final dos 42 km!' },
      { speaker: 'LUCKY', expression: 'determined', text: 'Os tambores taiko já estão a ecoar e o farol brilha lá longe! Como funciona o desafio da corrida?' },
      { speaker: 'NPC', expression: 'determined', text: 'Desliza pelas 3 pistas atravessando os Portões de Bambu com a resposta certa — expressões numéricas, problemas multi-etapas e síntese final!' },
      { speaker: 'NPC', expression: 'surprised', text: 'Usa ESPAÇO para dar um [hl:Salto Sprint] sobre os portões e acerta 3 seguidas para despertar o Sprint dos Espíritos da Costa!' },
      { speaker: 'LUCKY', expression: 'happy', text: '3 pistas, saltos no ritmo do taiko e contas afiadas até à meta! Vamos conquistar o 7º Pergaminho Sagrado!' },
    ]
  },
  {
    nome: 'Irmãos Oni (Rugby)',
    x: 97 * 48,
    y: 20 * 48,
    color: '#b91c1c',
    mask: 'oni',
    biome: 'LAVA',
    dialogue: [
      { speaker: 'NPC', expression: 'surprised', text: '[shake:MUAHAHA!] Aka-Oni e Ao-Oni dão as boas-vindas ao Estádio Vulcânico de Rugby, pequena guerreira!' },
      { speaker: 'LUCKY', expression: 'determined', text: 'Vim conquistar o Pergaminho do Magma contra a dupla mais forte da ilha!' },
      { speaker: 'NPC', expression: 'determined', text: 'A nossa linha defensiva segura escudos de aço! [shake:Cuidado:] só o escudo da fração correta está rachado!' },
      { speaker: 'NPC', expression: 'determined', text: 'Passe para os teus Espíritos de Brasa nas alas e rompe 3 Ensaios usando [hl:multiplicação e divisão] de frações!' },
      { speaker: 'LUCKY', expression: 'happy', text: 'Passes rápidos, finta acrobática e Super Try Meteoro! Estou pronta para o apito inicial!' },
    ]
  }
];

export const INITIAL_CHESTS: Chest[] = [
  { id: 1, x: 32 * 48, y: 20 * 48, aberto: false, tipoConteudo: 'pocao', quantidade: 1 },
  { id: 2, x: 65 * 48, y: 10 * 48, aberto: false, tipoConteudo: 'pocao', quantidade: 2 },
  { id: 3, x: 15 * 48, y: 72 * 48, aberto: false, tipoConteudo: 'pocao', quantidade: 1 },
  { id: 4, x: 88 * 48, y: 52 * 48, aberto: false, tipoConteudo: 'pocao', quantidade: 2 },
  { id: 5, x: 108 * 48, y: 16 * 48, aberto: false, tipoConteudo: 'pocao', quantidade: 1 },
  { id: 6, x: 88 * 48, y: 80 * 48, aberto: false, tipoConteudo: 'pocao', quantidade: 2 }
];
