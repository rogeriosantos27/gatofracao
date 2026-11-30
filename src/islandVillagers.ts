/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  Camera,
  FacingDirection,
  NPC,
  SideQuestState,
  VillagerArchetype,
  VillagerDefinition,
} from './types';
import { YSortableEntity } from './renderPipeline';
import {
  BAMBOO_WOODCUTTER_VILLAGER,
  BAMBOO_KODAMA_VILLAGER,
  BAMBOO_TEA_MASTER_VILLAGER,
} from './questsBambooForest';
import {
  TANOOKI_RAMEN_CHEF_VILLAGER,
  TANOOKI_SKATER_PONTA_VILLAGER,
  TANOOKI_NEON_ARTISAN_VILLAGER,
  TANOOKI_SKATER_PONTA_QUEST_ID,
  TANOOKI_PONTA_RAMP_POS,
} from './questsTanookiCity';
import {
  MOUNTAIN_AINU_CLIMBER_VILLAGER,
  MOUNTAIN_YUKIONNA_VILLAGER,
  MOUNTAIN_ONSEN_GUARDIAN_VILLAGER,
} from './questsSnowyMountain';
import {
  LAVA_BLACKSMITH_VILLAGER,
  LAVA_RUGBY_COACH_VILLAGER,
  LAVA_ALCHEMIST_VILLAGER,
} from './questsLavaField';
import {
  LOTUS_KAPPA_FISHER_VILLAGER,
  LOTUS_PRIESTESS_VILLAGER,
} from './questsLotusLake';
import {
  BEACH_SAMURAI_ARCHER_VILLAGER,
  BEACH_BOAT_BUILDER_VILLAGER,
  BEACH_PEARL_DIVER_VILLAGER,
} from './questsArcherBeach';
import {
  TROPICAL_KIJIMUNA_RUNNER_VILLAGER,
  TROPICAL_BANYAN_BOTANIST_VILLAGER,
  TROPICAL_TAIKO_DRUMMER_VILLAGER,
  TROPICAL_LIGHTHOUSE_KEEPER_VILLAGER,
} from './questsTropicalCoast';

type SpriteBuffer = OffscreenCanvas | HTMLCanvasElement;

export const SIDE_QUEST_TROPHY_POINTS = 50;

const OUTLINE = '#1a1618';

export interface VillagerColliderBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export const ISLAND_VILLAGERS: VillagerDefinition[] = [
  // ======================== HUB CENTRAL (VILA — 3) ========================
  {
    id: 'hana_vila',
    name: 'Hana das Sakuras',
    title: 'Florista da Praça',
    archetype: 'ALDEAO_QUIMONO',
    variantKey: 'kimono_blue',
    variantColor: '#2563eb',
    biome: 'VILA',
    biomeLabel: 'Praça Central',
    tileX: 58,
    tileY: 46,
    defaultFacing: 'DOWN',
    questId: 'sq_hana_sakura',
    trophyId: 'trophy_sakura_pressed',
    trophyName: 'Selo da Flor de Cerejeira',
    trophyColor: '#f472b6',
    questType: 'DELIVERY',
    deliverySpec: {
      itemId: 'item_sakura_ramo',
      itemName: 'Ramo de Sakura Prensado',
      targetVillagerId: 'sora_bambu',
      targetVillagerName: 'Kodama Sora',
      targetBiomeLabel: 'Floresta de Bambu',
    },
    hint: 'Aceite o Ramo de Sakura com Hana na Praça Central e entregue ao Kodama Sora no círculo de pedras da Floresta de Bambu (Noroeste).',
    dialoguePool: {
      notStarted: [
        'Bom dia, Lucky! As cerejeiras da praça floresceram tão lindas hoje que preparei um Ramo de Sakura Prensado!',
        'Poderia entregá-lo ao pequeno espírito Kodama Sora lá no círculo de pedras da Floresta de Bambu, a noroeste? Ele adora flores da primavera!',
      ],
      inProgress: [
        'O Kodama Sora fica perto do círculo de pedras antigas da Floresta de Bambu, a noroeste da ilha!',
        'Tenho certeza de que ele e seus irmãos vão sorrir ao receber esse Ramo de Sakura Prensado.',
      ],
      completed: [
        'Muito obrigada, Lucky! O Kodama Sora ficou encantado com as pétalas de cerejeira!',
      ],
    },
  },
  {
    id: 'koko_vila',
    name: 'Koko',
    title: 'Raposinha Exploradora',
    archetype: 'KITSUNE_JOVEM',
    variantKey: 'kitsune_red',
    variantColor: '#ef4444',
    biome: 'VILA',
    biomeLabel: 'Praça Central',
    tileX: 62,
    tileY: 46,
    defaultFacing: 'DOWN',
    questId: 'sq_koko_bussola',
    trophyId: 'trophy_brass_compass',
    trophyName: 'Troféu da Bússola Dourada',
    trophyColor: '#fbbf24',
    questType: 'DELIVERY',
    deliverySpec: {
      itemId: 'item_bussola_latao',
      itemName: 'Bússola de Latão Antiga',
      targetVillagerId: 'nori_neve',
      targetVillagerName: 'Alpinista Nori',
      targetBiomeLabel: 'Montanha Nevada',
    },
    hint: 'Pegue a Bússola de Latão com Koko na Praça Central e leve até o Alpinista Nori na Montanha Nevada (Norte).',
    dialoguePool: {
      notStarted: [
        'Oi, Lucky! Achei esta Bússola de Latão Antiga perto do Grande Torii — é do Alpinista Nori!',
        'Você vai subir para a Montanha Nevada ao norte? Entregue a bússola ao Nori antes que a nevasca feche a trilha!',
      ],
      inProgress: [
        'Siga pela estrada norte passando pelo Portal Torii! O Alpinista Nori acampa logo antes do pico do Fukuro.',
      ],
      completed: [
        'Iupi! Agora o Nori não vai se perder nas nevascas! Aqui na praça todo mundo fala da sua agilidade!',
      ],
    },
  },
  {
    id: 'daiki_vila',
    name: 'Monge Daiki',
    title: 'Guardião da Casa de Chá',
    archetype: 'ALDEAO_QUIMONO',
    variantKey: 'kimono_lilac',
    variantColor: '#7c3aed',
    biome: 'VILA',
    biomeLabel: 'Praça Central',
    tileX: 56,
    tileY: 44,
    defaultFacing: 'RIGHT',
    questId: 'sq_daiki_cha',
    trophyId: 'trophy_jade_teapot',
    trophyName: 'Troféu do Bule de Jade',
    trophyColor: '#a78bfa',
    questType: 'FRACTION_QUIZ',
    fractionChallenge: {
      question: 'Preparei um bule cheio de chá verde e já servi 1/4 dele aos viajantes. Que fração do chá ainda resta no bule?',
      alternatives: ['3/4', '2/3', '1/2'],
      correctIndex: 0,
      explanation: 'Um bule inteiro vale 4/4. Tirando 1/4 servido, restam exatamente 3/4 de chá quentinho!',
    },
    hint: 'Converse com o Monge Daiki no lado oeste da Praça Central e responda ao enigma do chá.',
    dialoguePool: {
      notStarted: [
        'Paz e foco no coração, Lucky! Antes de partir rumo às arenas, que tal um pequeno enigma de frações?',
      ],
      inProgress: [
        'Lembre-se: um bule completo equivale a 4/4!',
      ],
      completed: [
        'Mente serena e raciocínio preciso! Que o Troféu do Bule de Jade acompanhe sua jornada pela ilha!',
      ],
    },
  },

  // ======================== FLORESTA DE BAMBU (BAMBU — 3) ========================
  BAMBOO_KODAMA_VILLAGER,
  BAMBOO_WOODCUTTER_VILLAGER,
  BAMBOO_TEA_MASTER_VILLAGER,

  // ======================== MONTANHA NEVADA (NEVE — 3) ========================
  MOUNTAIN_YUKIONNA_VILLAGER,
  {
    id: 'nori_neve',
    name: 'Alpinista Nori',
    title: 'Guia das Cordas',
    archetype: 'YUKI_EXPLORER',
    variantKey: 'ainu_blue',
    variantColor: '#1e3a8a',
    biome: 'NEVE',
    biomeLabel: 'Montanha Nevada',
    tileX: 61,
    tileY: 20,
    defaultFacing: 'LEFT',
    questId: 'sq_nori_magnesio',
    trophyId: 'trophy_carabiner_gold',
    trophyName: 'Troféu do Mosquetão Alpino',
    trophyColor: '#60a5fa',
    questType: 'DELIVERY',
    deliverySpec: {
      itemId: 'item_saco_magnesio',
      itemName: 'Saco de Magnésio Extra',
      targetVillagerId: 'ponta_cidade',
      targetVillagerName: 'Skater Ponta',
      targetBiomeLabel: 'Cidade Tanooki',
    },
    hint: 'Pegue o Saco de Magnésio com o Alpinista Nori na Montanha Nevada e entregue ao Skater Ponta perto da Pista de Skate na Cidade Tanooki.',
    dialoguePool: {
      notStarted: [
        'Ufa! Subir com luvas grossas dá trabalho, mas vale cada vista! Aliás, o Skater Ponta me pediu pó de magnésio para segurar o shape nas manobras!',
        'Pode levar este Saco de Magnésio Extra para ele lá na Cidade Tanooki, a leste?',
      ],
      inProgress: [
        'O Skater Ponta fica perto da entrada oeste da Pista de Skate na Cidade Tanooki, a leste da Praça Central!',
      ],
      completed: [
        'Valeu demais, Lucky! Entre escaladores e skatistas, a parceria na ilha é sempre forte!',
      ],
    },
  },
  MOUNTAIN_AINU_CLIMBER_VILLAGER,
  MOUNTAIN_ONSEN_GUARDIAN_VILLAGER,

  // ======================== CAMPO DE LAVA (LAVA — 3) ========================
  LAVA_BLACKSMITH_VILLAGER,
  {
    id: 'kazan_lava',
    name: 'Brasinha Kazan',
    title: 'Mensageiro das Cinzas',
    archetype: 'KITSUNE_FERREIRO',
    variantKey: 'smith_crimson',
    variantColor: '#ef4444',
    biome: 'LAVA',
    biomeLabel: 'Campo de Lava',
    tileX: 91,
    tileY: 18,
    defaultFacing: 'RIGHT',
    questId: 'sq_kazan_pedra',
    trophyId: 'trophy_glowing_pumice',
    trophyName: 'Troféu da Brasa Eterna',
    trophyColor: '#f87171',
    questType: 'DELIVERY',
    deliverySpec: {
      itemId: 'item_pedra_pomes',
      itemName: 'Pedra-Pomes Luminosa',
      targetVillagerId: 'daiki_vila',
      targetVillagerName: 'Monge Daiki',
      targetBiomeLabel: 'Praça Central',
    },
    hint: 'Leve a Pedra-Pomes Luminosa de Kazan (entrada oeste do estádio de lava) ao Monge Daiki na Praça Central.',
    dialoguePool: {
      notStarted: [
        'Fiu-fiu! O calor aqui aquece até os bigodes! O Monge Daiki pediu uma Pedra-Pomes Luminosa para manter o fogareiro de chá sempre morno.',
        'Pode levar esta pedrinha mágica até ele lá no lado oeste da Praça Central?',
      ],
      inProgress: [
        'O Monge Daiki fica no lado oeste da Praça Central, perto da Casa Minka!',
      ],
      completed: [
        'Valeu! Agora a casa de chá da Praça Central tem aquecimento vulcânico de primeira!',
      ],
    },
  },
  LAVA_RUGBY_COACH_VILLAGER,
  LAVA_ALCHEMIST_VILLAGER,

  // ======================== CIDADE TANOOKI (CIDADE_SKATE — 3) ========================
  TANOOKI_RAMEN_CHEF_VILLAGER,
  TANOOKI_SKATER_PONTA_VILLAGER,
  TANOOKI_NEON_ARTISAN_VILLAGER,

  // ======================== LAGO DE LÓTUS (LAGO_LOTUS — 5) ========================
  LOTUS_KAPPA_FISHER_VILLAGER,
  LOTUS_PRIESTESS_VILLAGER,
  {
    id: 'kawazu_lago',
    name: 'Pescador Kawazu',
    title: 'Observador das Carpas',
    archetype: 'KAPPA_PESCADOR',
    variantKey: 'kappa_green',
    variantColor: '#4ade80',
    biome: 'LAGO_LOTUS',
    biomeLabel: 'Lago de Lótus',
    tileX: 31,
    tileY: 57,
    defaultFacing: 'LEFT',
    questId: 'sq_kawazu_carpas',
    trophyId: 'trophy_golden_koi',
    trophyName: 'Troféu da Carpa Dourada',
    trophyColor: '#34d399',
    questType: 'FRACTION_QUIZ',
    fractionChallenge: {
      question: 'Vi que 3/4 dos peixes perto da margem são carpas coloridas, e 1/3 delas têm manchas douradas. Quanto dá 1/3 de 3/4?',
      alternatives: ['1/4', '3/7', '2/3'],
      correctIndex: 0,
      explanation: 'Multiplicando (1/3) × (3/4) = 3/12, que simplificando por 3 dá exatamente 1/4!',
    },
    hint: 'Encontre o Pescador Kawazu na estrada nordeste que chega ao Lago de Lótus.',
    dialoguePool: {
      notStarted: [
        '*Tchibum!* Shh, olha só quantas carpas koi nadando sob as flores de lótus hoje, Lucky!',
      ],
      inProgress: [
        'Multiplique em cima e embaixo: (1 × 3) sobre (3 × 4), depois simplifique!',
      ],
      completed: [
        'Pescou a resposta na primeira fisgada! Leve o Troféu da Carpa Dourada com você!',
      ],
    },
  },
  {
    id: 'shizuku_lago',
    name: 'Kappinha Shizuku',
    title: 'Guardadora de Lótus',
    archetype: 'KAPPA_PESCADOR',
    variantKey: 'kappa_teal',
    variantColor: '#2dd4bf',
    biome: 'LAGO_LOTUS',
    biomeLabel: 'Lago de Lótus',
    tileX: 27,
    tileY: 61,
    defaultFacing: 'DOWN',
    questId: 'sq_shizuku_lotus',
    trophyId: 'trophy_lotus_lantern',
    trophyName: 'Troféu da Lótus Cintilante',
    trophyColor: '#f472b6',
    questType: 'DELIVERY',
    deliverySpec: {
      itemId: 'item_flor_lotus',
      itemName: 'Flor de Lótus Dourada',
      targetVillagerId: 'urashima_palacio',
      targetVillagerName: 'Mensageiro Urashima',
      targetBiomeLabel: 'Palácio Subaquático',
    },
    hint: 'Leve a Flor de Lótus Dourada de Shizuku (pontes do Lago de Lótus) para Urashima no Cais de Coral do Palácio Subaquático.',
    dialoguePool: {
      notStarted: [
        'Que brisa gostosa aqui na ponte Yatsuhashi! Colhi uma raríssima Flor de Lótus Dourada para os festejos do oceano.',
        'Poderia entregá-la ao Mensageiro Urashima no início do Cais de Coral do Palácio Subaquático, lá a sudeste?',
      ],
      inProgress: [
        'O Mensageiro Urashima fica bem na entrada do Cais de Coral, a leste da Praia Tropical!',
      ],
      completed: [
        'As águas do lago e do mar estão conectadas pela sua gentileza, Lucky!',
      ],
    },
  },
  {
    id: 'gen_lago',
    name: 'Pescador Gen',
    title: 'Artesão de Cordas',
    archetype: 'KAPPA_PESCADOR',
    variantKey: 'kappa_emerald',
    variantColor: '#22c55e',
    biome: 'LAGO_LOTUS',
    biomeLabel: 'Lago de Lótus',
    tileX: 15,
    tileY: 69,
    defaultFacing: 'RIGHT',
    questId: 'sq_gen_corda',
    trophyId: 'trophy_silk_bobber',
    trophyName: 'Troféu da Linha de Seda',
    trophyColor: '#22c55e',
    questType: 'DELIVERY',
    deliverySpec: {
      itemId: 'item_corda_seda',
      itemName: 'Corda de Seda Encerada',
      targetVillagerId: 'kenta_bambu',
      targetVillagerName: 'Lenhador Kenta',
      targetBiomeLabel: 'Floresta de Bambu',
    },
    hint: 'Pegue a Corda de Seda com o Pescador Gen (oeste do Kyūdōjō no Lago de Lótus) e entregue ao Lenhador Kenta na Floresta de Bambu.',
    dialoguePool: {
      notStarted: [
        'Ah, Lucky! Esta linha de seda encerada serve tanto para minha vara de bambu quanto para amarrar as cercas do Lenhador Kenta.',
        'Quando subir rumo à Floresta de Bambu ao norte, poderia entregar este carretel para o Lenhador Kenta?',
      ],
      inProgress: [
        'O Lenhador Kenta trabalha próximo à ponte de entrada da Floresta de Bambu!',
      ],
      completed: [
        'Que serviço de primeira, Lucky! O Kyūdōjō e o carpinteiro da floresta agradecem!',
      ],
    },
  },

  // ======================== PRAIA DO ARQUEIRO (ENSEADA OESTE — 3) ========================
  BEACH_SAMURAI_ARCHER_VILLAGER,
  BEACH_BOAT_BUILDER_VILLAGER,
  BEACH_PEARL_DIVER_VILLAGER,

  // ======================== PRAIA TROPICAL (DESERTO — 2) ========================
  {
    id: 'kani_praia',
    name: 'Caranguejo Kani',
    title: 'Colecionador de Conchas',
    archetype: 'CRIATURA_COSTEIRA',
    variantKey: 'coastal_crab',
    variantColor: '#fb7185',
    biome: 'DESERTO',
    biomeLabel: 'Praia Tropical',
    tileX: 61,
    tileY: 77,
    defaultFacing: 'DOWN',
    questId: 'sq_kani_conchas',
    trophyId: 'trophy_coral_shell',
    trophyName: 'Troféu da Concha Espiral',
    trophyColor: '#fb7185',
    questType: 'FRACTION_QUIZ',
    fractionChallenge: {
      question: 'De manhã juntei 2/7 de balde de conchinhas e à tarde mais 3/7 de balde. Quanto do balde já preenchi ao todo?',
      alternatives: ['5/7', '5/14', '6/7'],
      correctIndex: 0,
      explanation: 'Com o mesmo denominador (7), basta somar os numeradores: 2 + 3 = 5, resultando em 5/7!',
    },
    hint: 'Converse com o Caranguejo Kani na entrada da Praia Tropical Sul e some 2/7 + 3/7.',
    dialoguePool: {
      notStarted: [
        '*Clac-clac!* Bem-vinda à areia dourada, Lucky! Tô contando minhas conchas antes da próxima maré!',
      ],
      inProgress: [
        'Mantenha o 7 embaixo e some 2 + 3 em cima!',
      ],
      completed: [
        '*Clac-clac!* Balde quase cheio e matemática afiada! Fica com este Troféu da Concha Espiral!',
      ],
    },
  },
  {
    id: 'kame_praia',
    name: 'Tartaruga Kame',
    title: 'Navegadora da Costa',
    archetype: 'CRIATURA_COSTEIRA',
    variantKey: 'coastal_turtle',
    variantColor: '#22c55e',
    biome: 'DESERTO',
    biomeLabel: 'Praia Tropical',
    tileX: 82,
    tileY: 80,
    defaultFacing: 'LEFT',
    questId: 'sq_kame_mapa',
    trophyId: 'trophy_tide_chart',
    trophyName: 'Troféu da Carta Náutica',
    trophyColor: '#eab308',
    questType: 'DELIVERY',
    deliverySpec: {
      itemId: 'item_mapa_mares',
      itemName: 'Mapa de Marés Antigo',
      targetVillagerId: 'kawazu_lago',
      targetVillagerName: 'Pescador Kawazu',
      targetBiomeLabel: 'Lago de Lótus',
    },
    hint: 'Leve o Mapa de Marés da Tartaruga Kame (estrada da Praia Tropical) ao Pescador Kawazu no Lago de Lótus.',
    dialoguePool: {
      notStarted: [
        'Devagar se vai longe, Lucky! Tracei este Mapa de Marés Antigo para ajudar meu amigo Pescador Kawazu a prever quando as águas ficam calmas.',
        'Pode levar esse rolo de pergaminho até ele lá na entrada do Lago de Lótus?',
      ],
      inProgress: [
        'O Pescador Kawazu espera perto da trilha nordeste do Lago de Lótus, a oeste da ilha!',
      ],
      completed: [
        'Obrigada, velocista de patas macias! Até tartarugas e gatos formam uma grande equipe!',
      ],
    },
  },
  TROPICAL_KIJIMUNA_RUNNER_VILLAGER,
  TROPICAL_BANYAN_BOTANIST_VILLAGER,
  TROPICAL_TAIKO_DRUMMER_VILLAGER,
  TROPICAL_LIGHTHOUSE_KEEPER_VILLAGER,

  // ======================== PALÁCIO SUBAQUÁTICO (PALACIO_AGUA — 2) ========================
  {
    id: 'urashima_palacio',
    name: 'Mensageiro Urashima',
    title: 'Arauto do Cais de Coral',
    archetype: 'CRIATURA_COSTEIRA',
    variantKey: 'coastal_turtle_royal',
    variantColor: '#06b6d4',
    biome: 'PALACIO_AGUA',
    biomeLabel: 'Palácio Subaquático',
    tileX: 94,
    tileY: 80,
    defaultFacing: 'LEFT',
    questId: 'sq_urashima_perola',
    trophyId: 'trophy_azure_pearl',
    trophyName: 'Troféu da Pérola Azul',
    trophyColor: '#38bdf8',
    questType: 'DELIVERY',
    deliverySpec: {
      itemId: 'item_perola_mensageira',
      itemName: 'Pérola Mensageira',
      targetVillagerId: 'hana_vila',
      targetVillagerName: 'Hana das Sakuras',
      targetBiomeLabel: 'Praça Central',
    },
    hint: 'Pegue a Pérola Mensageira com Urashima no Cais de Coral e entregue para Hana das Sakuras na Praça Central.',
    dialoguePool: {
      notStarted: [
        'Saudação marinha, Lucky! A Rainha Otohime me confiou esta Pérola Mensageira em agradecimento às flores da Praça Central.',
        'Pode entregá-la em mãos para a Hana das Sakuras lá na Praça Central?',
      ],
      inProgress: [
        'Hana das Sakuras fica logo ao sul do medalhão central da Praça Central!',
      ],
      completed: [
        'O Palácio Ryūgū-jō reverencia sua rapidez em terra e mar!',
      ],
    },
  },
  {
    id: 'sango_palacio',
    name: 'Eremita Sango',
    title: 'Guardião dos Recifes',
    archetype: 'CRIATURA_COSTEIRA',
    variantKey: 'coastal_crab_coral',
    variantColor: '#f472b6',
    biome: 'PALACIO_AGUA',
    biomeLabel: 'Palácio Subaquático',
    tileX: 97,
    tileY: 81,
    defaultFacing: 'UP',
    questId: 'sq_sango_coral',
    trophyId: 'trophy_singing_coral',
    trophyName: 'Troféu do Coral Cantante',
    trophyColor: '#f472b6',
    questType: 'DELIVERY',
    deliverySpec: {
      itemId: 'item_coral_cantante',
      itemName: 'Coral Cantante',
      targetVillagerId: 'homura_lava',
      targetVillagerName: 'Ferreiro Homura',
      targetBiomeLabel: 'Campo de Lava',
    },
    hint: 'Leve o Coral Cantante de Sango (Cais de Coral do Palácio) ao Ferreiro Homura no Campo de Lava.',
    dialoguePool: {
      notStarted: [
        'Ouça só o som das ondas dentro deste Coral Cantante! Dizem que seu pó mineral dá um brilho azul incrível na forja vulcânica.',
        'Se for rumo ao Campo de Lava no nordeste, entregue-o ao Ferreiro Homura!',
      ],
      inProgress: [
        'O Ferreiro Homura trabalha na estrada sudoeste do Campo de Lava, ao nordeste da ilha!',
      ],
      completed: [
        'Água e fogo trabalhando juntos em harmonia — só mesmo uma lenda como você para unir toda a ilha!',
      ],
    },
  },
];

const VILLAGER_BY_ID: Map<string, VillagerDefinition> = new Map(
  ISLAND_VILLAGERS.map((v) => [v.id, v])
);

export function getVillagerById(id: string): VillagerDefinition | undefined {
  return VILLAGER_BY_ID.get(id);
}

function createOffscreenBuffer(w: number, h: number): {
  canvas: SpriteBuffer;
  ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D;
} {
  if (typeof OffscreenCanvas !== 'undefined') {
    const canvas = new OffscreenCanvas(w, h);
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    return { canvas, ctx };
  }
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return { canvas, ctx };
}

function p(
  ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
}

function mirrorHorizontalBuffer(src: SpriteBuffer, w: number, h: number): SpriteBuffer {
  const { canvas, ctx } = createOffscreenBuffer(w, h);
  ctx.save();
  ctx.translate(w, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(src, 0, 0);
  ctx.restore();
  return canvas;
}

/**
 * Gerencia os 22 habitantes folclóricos da ilha em 8 arquétipos pixel-art 16-bits
 * (20x24 interno -> 40x48 no mundo), rotação automática para Lucky (<= 96px),
 * hitboxes compactas de colisão e indicadores animados na Camada 4 (!, ..., ★).
 */
export class VillagerManager {
  public static readonly GRID_W = 20;
  public static readonly GRID_H = 24;
  public static readonly RENDER_W = 40;
  public static readonly RENDER_H = 48;

  public static readonly ICON_GRID_W = 11;
  public static readonly ICON_GRID_H = 12;
  public static readonly ICON_RENDER_W = 22;
  public static readonly ICON_RENDER_H = 24;

  public static readonly AUTO_FACE_RADIUS_PX = 120;

  private readonly spriteCache: Map<string, SpriteBuffer> = new Map();
  private readonly indicatorSprites: Map<SideQuestState, SpriteBuffer> = new Map();
  private readonly currentFacing: Map<string, FacingDirection> = new Map();
  private readonly hitboxes: VillagerColliderBox[] = [];
  private readonly villagerPositions: Map<string, { x: number; y: number; sortY: number }> = new Map();

  constructor() {
    for (const v of ISLAND_VILLAGERS) {
      this.currentFacing.set(v.id, v.defaultFacing);
      const drawX = v.tileX * 48 + 4;
      const drawY = v.tileY * 48 - 10;
      const sortY = v.tileY * 48 + 38;
      this.villagerPositions.set(v.id, { x: drawX, y: drawY, sortY });
      // Hitbox compacta exatamente nos pés (ponta_cidade patina até a rampa após concluir a missão)
      if (v.id !== 'ponta_cidade') {
        this.hitboxes.push({
          x: drawX + 9,
          y: drawY + 34,
          width: 22,
          height: 12,
        });
      }
    }

    if (typeof document !== 'undefined' || typeof OffscreenCanvas !== 'undefined') {
      this.buildAllSpriteCaches();
      this.buildIndicatorSprites();
    }
  }

  public getCollisionHitboxes(): readonly VillagerColliderBox[] {
    return this.hitboxes;
  }

  public isNearAnyVillagerTile(tileX: number, tileY: number, radiusTiles = 1): boolean {
    for (const v of ISLAND_VILLAGERS) {
      if (Math.abs(v.tileX - tileX) <= radiusTiles && Math.abs(v.tileY - tileY) <= radiusTiles) {
        return true;
      }
    }
    return false;
  }

  private getResolvedWorldPos(
    v: VillagerDefinition,
    questStates?: Record<string, SideQuestState>
  ): { x: number; y: number; sortY: number } {
    if (
      v.id === 'ponta_cidade' &&
      questStates?.[TANOOKI_SKATER_PONTA_QUEST_ID] === 'COMPLETED'
    ) {
      return TANOOKI_PONTA_RAMP_POS;
    }
    return this.villagerPositions.get(v.id)!;
  }

  public getVillagerWorldCenter(
    v: VillagerDefinition,
    questStates?: Record<string, SideQuestState>
  ): { x: number; y: number } {
    const pos = this.getResolvedWorldPos(v, questStates);
    return {
      x: pos.x + 20,
      y: pos.y + 34,
    };
  }

  /**
   * Converte um habitante para NPC interativo mantendo os diálogos e estado atual da mini-missão.
   */
  public toInteractiveNpc(
    v: VillagerDefinition,
    questState: SideQuestState,
    hasPendingDeliveryForThisVillager: boolean
  ): NPC {
    const baseLines =
      questState === 'IN_PROGRESS'
        ? v.dialoguePool.inProgress
        : questState === 'COMPLETED'
        ? v.dialoguePool.completed
        : v.dialoguePool.notStarted;

    const dialogue: NPC['dialogue'] = [];

    if (hasPendingDeliveryForThisVillager && questState === 'COMPLETED') {
      dialogue.push({
        speaker: 'NPC',
        text: `Que alegria, Lucky! Você trouxe uma entrega especial para mim!`,
      });
      dialogue.push({
        speaker: 'LUCKY',
        expression: 'happy',
        text: `Sim! Atravessei a ilha rapidinho com a encomenda na mochila!`,
      });
      for (const line of v.dialoguePool.completed) {
        dialogue.push({ speaker: 'NPC', text: line });
      }
    } else {
      baseLines.forEach((line, idx) => {
        dialogue.push({ speaker: 'NPC', text: line });
        if (idx === 0) {
          if (questState === 'COMPLETED') {
            dialogue.push({
              speaker: 'LUCKY',
              expression: 'happy',
              text: `Fico muito feliz em ajudar! Mais um Troféu da Ilha brilhando na nossa coleção!`,
            });
          } else if (v.questType === 'FRACTION_QUIZ') {
            dialogue.push({
              speaker: 'LUCKY',
              expression: questState === 'IN_PROGRESS' ? 'determined' : 'confused',
              text:
                questState === 'IN_PROGRESS'
                  ? 'Vou conferir a dica com calma e acertar esta fração agora!'
                  : `Um enigma de fração em ${v.biomeLabel}! Deixe eu pensar direitinho...`,
            });
          } else if (v.deliverySpec) {
            dialogue.push({
              speaker: 'LUCKY',
              expression: 'determined',
              text:
                questState === 'IN_PROGRESS'
                  ? `Estou a caminho de ${v.deliverySpec.targetBiomeLabel} para entregar a ${v.deliverySpec.targetVillagerName}!`
                  : `Levar ${v.deliverySpec.itemName} até ${v.deliverySpec.targetVillagerName}? Pode deixar comigo!`,
            });
          }
        }
      });
    }

    return {
      nome: v.name,
      x: v.tileX * 48 + 8,
      y: v.tileY * 48 + 6,
      color: v.variantColor,
      mask: `villager_${v.archetype.toLowerCase()}`,
      biome: v.biome,
      dialogue,
      villagerId: v.id,
      questId: v.questId,
      villagerArchetype: v.archetype,
      villagerVariantColor: v.variantColor,
    };
  }

  /**
   * Procura um habitante próximo para interação por tecla [E] ou toque.
   */
  public findNearbyVillager(
    playerX: number,
    playerY: number,
    questStates: Record<string, SideQuestState>,
    pendingDeliveryTargets: Set<string>
  ): { npc: NPC; villager: VillagerDefinition; bannerX: number; bannerY: number } | null {
    const px = playerX + 16;
    const py = playerY + 16;
    let closest: { villager: VillagerDefinition; dist: number } | null = null;

    for (const v of ISLAND_VILLAGERS) {
      const center = this.getVillagerWorldCenter(v, questStates);
      const dist = Math.hypot(px - center.x, py - center.y);
      if (dist < 64 && (!closest || dist < closest.dist)) {
        closest = { villager: v, dist };
      }
    }

    if (!closest) return null;
    const v = closest.villager;
    const state = questStates[v.questId] ?? 'NOT_STARTED';
    const pos = this.getResolvedWorldPos(v, questStates);
    return {
      villager: v,
      npc: this.toInteractiveNpc(v, state, pendingDeliveryTargets.has(v.id)),
      bannerX: pos.x + VillagerManager.RENDER_W / 2,
      bannerY: pos.y - 14,
    };
  }

  /**
   * Detecta clique/toque direto sobre qualquer habitante no canvas.
   */
  public findClickedVillager(
    worldX: number,
    worldY: number,
    questStates: Record<string, SideQuestState>,
    pendingDeliveryTargets: Set<string>
  ): { npc: NPC; x: number; y: number } | null {
    for (const v of ISLAND_VILLAGERS) {
      const center = this.getVillagerWorldCenter(v, questStates);
      if (Math.hypot(worldX - center.x, worldY - (center.y - 6)) < 36) {
        const state = questStates[v.questId] ?? 'NOT_STARTED';
        const pos = this.getResolvedWorldPos(v, questStates);
        return {
          npc: this.toInteractiveNpc(v, state, pendingDeliveryTargets.has(v.id)),
          x: pos.x + 4,
          y: pos.y + 24,
        };
      }
    }
    return null;
  }

  /**
   * Atualiza automaticamente facingDirection de cada habitante quando Lucky entra no raio de 96px.
   */
  public updateProximityFacing(
    playerX: number,
    playerY: number,
    questStates?: Record<string, SideQuestState>
  ): void {
    const px = playerX + 16;
    const py = playerY + 16;

    for (const v of ISLAND_VILLAGERS) {
      const center = this.getVillagerWorldCenter(v, questStates);
      const cx = center.x;
      const cy = center.y;
      const dx = px - cx;
      const dy = py - cy;
      const dist = Math.hypot(dx, dy);

      if (dist <= VillagerManager.AUTO_FACE_RADIUS_PX) {
        let nextFacing: FacingDirection;
        if (Math.abs(dx) > Math.abs(dy)) {
          nextFacing = dx >= 0 ? 'RIGHT' : 'LEFT';
        } else {
          nextFacing = dy >= 0 ? 'DOWN' : 'UP';
        }
        this.currentFacing.set(v.id, nextFacing);
      } else if (dist > 144) {
        this.currentFacing.set(v.id, v.defaultFacing);
      }
    }
  }

  public getFacingDirection(villagerId: string): FacingDirection {
    return this.currentFacing.get(villagerId) ?? 'DOWN';
  }

  /**
   * Camada 2: Retorna entidades YSortableEntity dos 22 habitantes (20x24 -> 40x48).
   */
  public getYSortableEntities(
    camera: Camera,
    questStates?: Record<string, SideQuestState>,
    getVillagerJumpOffsetY?: (villagerId: string) => number
  ): YSortableEntity[] {
    const entities: YSortableEntity[] = [];

    for (let i = 0; i < ISLAND_VILLAGERS.length; i++) {
      const v = ISLAND_VILLAGERS[i];
      const isPontaKickflip =
        v.id === 'ponta_cidade' &&
        questStates?.[TANOOKI_SKATER_PONTA_QUEST_ID] === 'COMPLETED';
      const pos = this.getResolvedWorldPos(v, questStates);
      const phase = i * 0.7;

      entities.push({
        id: `villager_${v.id}`,
        x: pos.x,
        y: pos.y,
        width: VillagerManager.RENDER_W,
        height: VillagerManager.RENDER_H,
        sortY: pos.sortY,
        hitbox: { offsetX: 9, offsetY: 34, width: 22, height: 12 },
        shadowRadiusX: isPontaKickflip ? 16 : 14,
        render: (ctx: CanvasRenderingContext2D, timeMs: number) => {
          const facing = this.currentFacing.get(v.id) ?? v.defaultFacing;
          const frame = Math.floor((timeMs + phase * 350) / 420) % 2;
          const cacheKey = `${v.archetype}_${v.variantKey}_${facing}_${frame}`;
          const sprite = this.spriteCache.get(cacheKey);
          if (!sprite) return;

          const extraHopY = getVillagerJumpOffsetY?.(v.id) ?? 0;
          const baseRx = Math.round(pos.x - camera.x);
          const baseRy = Math.round(pos.y - camera.y + extraHopY);

          if (isPontaKickflip) {
            // Animação periódica de kickflip na rampa lateral (salto parabólico + rotação da prancha + faíscas)
            const cycle = (timeMs * 0.0011) % 1;
            const isAirborne = cycle < 0.62;
            const airT = isAirborne ? cycle / 0.62 : 0;
            const jumpOffsetY = isAirborne ? Math.round(-Math.sin(airT * Math.PI) * 24) : 0;
            const glideX = Math.round(Math.sin(timeMs * 0.0022) * 14);
            const rx = baseRx + glideX;
            const ry = baseRy + jumpOffsetY;

            const prevSmoothing = ctx.imageSmoothingEnabled;
            ctx.imageSmoothingEnabled = false;

            // Prancha de skate sob os pés executando o giro 360° (kickflip) no ar
            const boardCx = rx + 20;
            const boardCy = ry + 45;
            ctx.save();
            ctx.translate(boardCx, boardCy);
            const flipAngle = isAirborne ? airT * Math.PI * 2 : 0;
            const flipScaleY = Math.cos(flipAngle);
            ctx.scale(1, Math.abs(flipScaleY) < 0.2 ? (flipScaleY >= 0 ? 0.2 : -0.2) : flipScaleY);
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(-13, -3, 26, 6);
            ctx.fillStyle = '#d4a373';
            ctx.fillRect(-11, -2, 22, 4);
            ctx.fillStyle = '#00f5d4';
            ctx.fillRect(-8, 2, 4, 2);
            ctx.fillRect(4, 2, 4, 2);
            ctx.restore();

            ctx.drawImage(
              sprite,
              rx,
              ry,
              VillagerManager.RENDER_W,
              VillagerManager.RENDER_H
            );

            // Faíscas ciano/douradas no pouso ou no topo do salto
            if (!isAirborne && cycle < 0.78) {
              ctx.fillStyle = '#fde047';
              ctx.fillRect(rx + 6, baseRy + 44, 3, 3);
              ctx.fillStyle = '#00f5d4';
              ctx.fillRect(rx + 32, baseRy + 43, 3, 3);
            }

            ctx.imageSmoothingEnabled = prevSmoothing;
            return;
          }

          const prevSmoothing = ctx.imageSmoothingEnabled;
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(
            sprite,
            baseRx,
            baseRy,
            VillagerManager.RENDER_W,
            VillagerManager.RENDER_H
          );
          ctx.imageSmoothingEnabled = prevSmoothing;
        },
      });
    }

    return entities;
  }

  /**
   * Camada 4: Indicadores animados flutuantes acima da cabeça de cada habitante:
   * - ! dourado: NOT_STARTED
   * - ... azul: IN_PROGRESS (ou destinatário de entrega ativa)
   * - ★ verde: COMPLETED
   */
  public renderLayer4Indicators(
    ctx: CanvasRenderingContext2D,
    camera: Camera,
    timeMs: number,
    questStates: Record<string, SideQuestState>,
    pendingDeliveryTargets: Set<string>,
    nearbyVillagerId: string | null
  ): void {
    const prevSmoothing = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = false;

    for (let i = 0; i < ISLAND_VILLAGERS.length; i++) {
      const v = ISLAND_VILLAGERS[i];
      if (nearbyVillagerId === v.id) continue;

      const pos = this.getResolvedWorldPos(v, questStates);
      const rx = Math.round(pos.x - camera.x);
      const ry = Math.round(pos.y - camera.y);

      if (rx < -48 || rx > 848 || ry < -48 || ry > 498) continue;

      const ownState = questStates[v.questId] ?? 'NOT_STARTED';
      const displayState: SideQuestState = pendingDeliveryTargets.has(v.id)
        ? 'IN_PROGRESS'
        : ownState;

      const sprite = this.indicatorSprites.get(displayState);
      if (!sprite) continue;

      const bobY = Math.round(Math.sin(timeMs * 0.005 + i * 0.9) * 3);
      const drawX = Math.round(rx + (VillagerManager.RENDER_W - VillagerManager.ICON_RENDER_W) / 2);
      const drawY = Math.round(ry - VillagerManager.ICON_RENDER_H - 2 + bobY);

      ctx.drawImage(
        sprite,
        drawX,
        drawY,
        VillagerManager.ICON_RENDER_W,
        VillagerManager.ICON_RENDER_H
      );
    }

    ctx.imageSmoothingEnabled = prevSmoothing;
  }

  // ============================================================================
  // CACHE DOS INDICADORES PIXEL-ART CAMADA 4 (11x12 -> 22x24)
  // ============================================================================
  private buildIndicatorSprites(): void {
    const states: SideQuestState[] = ['NOT_STARTED', 'IN_PROGRESS', 'COMPLETED'];
    for (const st of states) {
      const { canvas, ctx } = createOffscreenBuffer(
        VillagerManager.ICON_GRID_W,
        VillagerManager.ICON_GRID_H
      );

      // Moldura cápsula pixel-art com ponta inferior
      p(ctx, 1, 0, 9, 9, OUTLINE);
      p(ctx, 0, 1, 11, 7, OUTLINE);
      p(ctx, 4, 9, 3, 2, OUTLINE);
      p(ctx, 5, 11, 1, 1, OUTLINE);

      p(ctx, 1, 1, 9, 7, '#1c1917');
      p(ctx, 4, 9, 3, 1, '#292524');

      if (st === 'NOT_STARTED') {
        // Borda dourada + ponto de exclamação (!) dourado
        p(ctx, 1, 1, 9, 1, '#f59e0b');
        p(ctx, 1, 7, 9, 1, '#b45309');
        p(ctx, 5, 2, 1, 3, '#fde047');
        p(ctx, 4, 2, 1, 2, '#fbbf24');
        p(ctx, 5, 6, 1, 1, '#fef08a');
      } else if (st === 'IN_PROGRESS') {
        // Borda azul + reticências (...) azuis
        p(ctx, 1, 1, 9, 1, '#0ea5e9');
        p(ctx, 1, 7, 9, 1, '#0369a1');
        p(ctx, 2, 4, 2, 2, '#38bdf8');
        p(ctx, 5, 4, 2, 2, '#7dd3fc');
        p(ctx, 8, 4, 2, 2, '#bae6fd');
      } else {
        // Borda verde esmeralda + estrela/troféu (★) verde
        p(ctx, 1, 1, 9, 1, '#10b981');
        p(ctx, 1, 7, 9, 1, '#047857');
        p(ctx, 5, 2, 1, 5, '#4ade80');
        p(ctx, 3, 3, 5, 2, '#22c55e');
        p(ctx, 4, 5, 3, 1, '#86efac');
        p(ctx, 3, 6, 1, 1, '#22c55e');
        p(ctx, 7, 6, 1, 1, '#22c55e');
        p(ctx, 5, 3, 1, 1, '#ffffff');
      }

      this.indicatorSprites.set(st, canvas);
    }
  }

  // ============================================================================
  // CACHE DE SPRITES PIXEL-ART DOS 8 ARQUÉTIPOS (20x24 -> 40x48)
  // ============================================================================
  private buildAllSpriteCaches(): void {
    const builtVariants = new Set<string>();

    for (const v of ISLAND_VILLAGERS) {
      const signature = `${v.archetype}_${v.variantKey}`;
      if (builtVariants.has(signature)) continue;
      builtVariants.add(signature);

      for (let frame = 0; frame < 2; frame++) {
        const downBuf = createOffscreenBuffer(VillagerManager.GRID_W, VillagerManager.GRID_H);
        this.paintArchetype(downBuf.ctx, v.archetype, v.variantKey, v.variantColor, 'DOWN', frame);
        this.spriteCache.set(`${signature}_DOWN_${frame}`, downBuf.canvas);

        const upBuf = createOffscreenBuffer(VillagerManager.GRID_W, VillagerManager.GRID_H);
        this.paintArchetype(upBuf.ctx, v.archetype, v.variantKey, v.variantColor, 'UP', frame);
        this.spriteCache.set(`${signature}_UP_${frame}`, upBuf.canvas);

        const rightBuf = createOffscreenBuffer(VillagerManager.GRID_W, VillagerManager.GRID_H);
        this.paintArchetype(rightBuf.ctx, v.archetype, v.variantKey, v.variantColor, 'RIGHT', frame);
        this.spriteCache.set(`${signature}_RIGHT_${frame}`, rightBuf.canvas);

        const leftCanvas = mirrorHorizontalBuffer(
          rightBuf.canvas,
          VillagerManager.GRID_W,
          VillagerManager.GRID_H
        );
        this.spriteCache.set(`${signature}_LEFT_${frame}`, leftCanvas);
      }
    }
  }

  private paintArchetype(
    ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D,
    archetype: VillagerArchetype,
    variantKey: string,
    variantColor: string,
    facing: 'DOWN' | 'UP' | 'RIGHT',
    frame: number
  ): void {
    switch (archetype) {
      case 'KODAMA':
        this.paintKodama(ctx, facing, frame);
        break;
      case 'KITSUNE_JOVEM':
        this.paintKitsuneJovem(ctx, variantColor, facing, frame);
        break;
      case 'TANUKI_APRENDIZ':
        this.paintTanukiAprendiz(ctx, variantKey, variantColor, facing, frame);
        break;
      case 'ALDEAO_QUIMONO':
        this.paintAldeaoQuimono(ctx, variantKey, variantColor, facing, frame);
        break;
      case 'YUKI_EXPLORER':
        this.paintYukiExplorer(ctx, variantKey, variantColor, facing, frame);
        break;
      case 'KITSUNE_FERREIRO':
        this.paintKitsuneFerreiro(ctx, variantKey, variantColor, facing, frame);
        break;
      case 'KAPPA_PESCADOR':
        this.paintKappaPescador(ctx, variantKey, variantColor, facing, frame);
        break;
      case 'CRIATURA_COSTEIRA':
        this.paintCriaturaCosteira(ctx, variantKey, variantColor, facing, frame);
        break;
      case 'SAMURAI_ARQUEIRO':
        this.paintSamuraiArqueiro(ctx, variantColor, facing, frame);
        break;
      case 'ARTESAO_NAVAL':
        this.paintArtesaoNaval(ctx, variantColor, facing, frame);
        break;
      case 'AMA_MERGULHADORA':
        this.paintAmaMergulhadora(ctx, variantColor, facing, frame);
        break;
      case 'KIJIMUNA_CORREDOR':
        this.paintKijimunaCorredor(ctx, variantColor, facing, frame);
        break;
      case 'BOTANICA_SELVA':
        this.paintBotanicaSelva(ctx, variantColor, facing, frame);
        break;
      case 'KIJIMUNA_TAIKO':
        this.paintKijimunaTaiko(ctx, variantColor, facing, frame);
        break;
      case 'FAROLEIRO':
        this.paintFaroleiro(ctx, variantColor, facing, frame);
        break;
    }
  }

  // 1. KODAMA (Espírito da Árvore — cabeça inclinada abanando suavemente)
  private paintKodama(
    ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D,
    facing: 'DOWN' | 'UP' | 'RIGHT',
    frame: number
  ): void {
    const tiltX = frame === 1 ? 1 : 0;
    const bob = frame === 1 ? -1 : 0;

    // Pés pequeninos translúcidos
    p(ctx, 6, 20, 3, 3, OUTLINE);
    p(ctx, 7, 21, 1, 1, '#dcfce7');
    p(ctx, 11, 20, 3, 3, OUTLINE);
    p(ctx, 12, 21, 1, 1, '#dcfce7');

    // Tronco esguio branco-jade translúcido
    p(ctx, 6, 13, 8, 8, OUTLINE);
    p(ctx, 7, 14, 6, 6, '#f0fdf4');
    p(ctx, 7, 17, 6, 3, '#bbf7d0');

    // Bracinhos curtos
    p(ctx, 4, 14 + bob, 2, 4, OUTLINE);
    p(ctx, 5, 15 + bob, 1, 2, '#dcfce7');
    p(ctx, 14, 14 - bob, 2, 4, OUTLINE);
    p(ctx, 14, 15 - bob, 1, 2, '#dcfce7');

    // Cabeça arredondada assimétrica que inclina suavemente
    p(ctx, 4 + tiltX, 4 + bob, 12, 10, OUTLINE);
    p(ctx, 5 + tiltX, 3 + bob, 10, 11, OUTLINE);
    p(ctx, 5 + tiltX, 4 + bob, 10, 9, '#ffffff');
    p(ctx, 6 + tiltX, 11 + bob, 8, 2, '#dcfce7');

    if (facing === 'DOWN') {
      p(ctx, 7 + tiltX, 7 + bob, 2, 2, OUTLINE);
      p(ctx, 11 + tiltX, 6 + bob, 2, 2, OUTLINE);
      p(ctx, 9 + tiltX, 10 + bob, 2, 2, OUTLINE);
    } else if (facing === 'RIGHT') {
      p(ctx, 10 + tiltX, 7 + bob, 2, 2, OUTLINE);
      p(ctx, 13 + tiltX, 7 + bob, 1, 2, OUTLINE);
      p(ctx, 12 + tiltX, 10 + bob, 2, 1, OUTLINE);
    } else {
      // Sombra sutil nas costas da cabeça
      p(ctx, 7 + tiltX, 5 + bob, 6, 4, '#dcfce7');
    }
  }

  // 2. KITSUNE JOVEM (Raposa de duas caudas + lenço colorido)
  private paintKitsuneJovem(
    ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D,
    scarfColor: string,
    facing: 'DOWN' | 'UP' | 'RIGHT',
    frame: number
  ): void {
    const tailShift = frame === 1 ? -1 : 0;

    // Duas caudas fofas laranjas com ponta creme
    if (facing !== 'RIGHT') {
      p(ctx, 1, 13 + tailShift, 4, 8, OUTLINE);
      p(ctx, 2, 14 + tailShift, 2, 6, '#f97316');
      p(ctx, 2, 14 + tailShift, 2, 2, '#fffbeb');
      p(ctx, 15, 13 - tailShift, 4, 8, OUTLINE);
      p(ctx, 16, 14 - tailShift, 2, 6, '#f97316');
      p(ctx, 16, 14 - tailShift, 2, 2, '#fffbeb');
    } else {
      p(ctx, 1, 12 + tailShift, 5, 8, OUTLINE);
      p(ctx, 2, 13 + tailShift, 3, 6, '#f97316');
      p(ctx, 2, 13 + tailShift, 2, 2, '#fffbeb');
    }

    // Patinhas
    p(ctx, 6, 20, 3, 3, OUTLINE);
    p(ctx, 7, 21, 1, 1, '#fff7ed');
    p(ctx, 11, 20, 3, 3, OUTLINE);
    p(ctx, 12, 21, 1, 1, '#fff7ed');

    // Corpo e túnica de viajante
    p(ctx, 5, 13, 10, 8, OUTLINE);
    p(ctx, 6, 14, 8, 6, '#ea580c');
    p(ctx, 8, 15, 4, 5, '#fffbeb');

    // Lenço colorido ao pescoço
    p(ctx, 5, 12, 10, 3, OUTLINE);
    p(ctx, 6, 13, 8, 1, scarfColor);
    p(ctx, 12 + (frame === 1 ? 1 : 0), 14, 3, 2, scarfColor);

    // Cabeça e orelhas pontudas
    p(ctx, 5, 5, 10, 8, OUTLINE);
    p(ctx, 6, 6, 8, 6, '#fb923c');
    p(ctx, 5, 1, 3, 4, OUTLINE);
    p(ctx, 6, 2, 1, 2, '#fed7aa');
    p(ctx, 12, 1, 3, 4, OUTLINE);
    p(ctx, 13, 2, 1, 2, '#fed7aa');

    if (facing === 'DOWN') {
      p(ctx, 7, 9, 6, 3, '#fffbeb');
      p(ctx, 7, 7, 2, 2, OUTLINE);
      p(ctx, 11, 7, 2, 2, OUTLINE);
      p(ctx, 9, 10, 2, 1, OUTLINE);
    } else if (facing === 'RIGHT') {
      p(ctx, 10, 9, 4, 3, '#fffbeb');
      p(ctx, 11, 7, 2, 2, OUTLINE);
      p(ctx, 14, 9, 1, 1, OUTLINE);
    } else {
      p(ctx, 7, 6, 6, 6, '#ea580c');
    }
  }

  // 3. TANUKI APRENDIZ / SKATER / CHEF DE RAMEN / ARTESÃ DE LANTERNAS NÉON
  private paintTanukiAprendiz(
    ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D,
    variantKey: string,
    accentColor: string,
    facing: 'DOWN' | 'UP' | 'RIGHT',
    frame: number
  ): void {
    const isChef = variantKey === 'tanuki_ramen_chef';
    const isPonta = variantKey === 'tanuki_ponta_skater';
    const isNeonArtisan = variantKey === 'tanuki_neon_artisan';
    const isApron = variantKey === 'tanuki_apron' || isChef || isNeonArtisan;
    const tailWag = frame === 1 ? -1 : 0;

    // Cauda listrada de tanuki
    p(ctx, 2, 16 + tailWag, 4, 6, OUTLINE);
    p(ctx, 3, 17 + tailWag, 2, 4, '#92400e');
    p(ctx, 3, 18 + tailWag, 2, 1, '#451a03');

    // Sapatos / pés
    p(ctx, 6, 20, 3, 3, OUTLINE);
    p(ctx, 7, 21, 1, 1, isApron ? '#78350f' : '#e2e8f0');
    p(ctx, 11, 20, 3, 3, OUTLINE);
    p(ctx, 12, 21, 1, 1, isApron ? '#78350f' : '#e2e8f0');

    // Tronco castanho
    p(ctx, 5, 13, 10, 8, OUTLINE);
    p(ctx, 6, 14, 8, 6, isChef ? '#1e293b' : isNeonArtisan ? '#312e81' : '#a16207');
    if (isChef) {
      // Avental branco nítido de Chef de Ramen + bolso vermelho
      p(ctx, 7, 14, 6, 6, '#f8fafc');
      p(ctx, 8, 13, 4, 1, '#ffffff');
      p(ctx, 8, 17, 4, 2, '#dc2626');
    } else if (isNeonArtisan) {
      // Avental escuro de artesã com faixa néon rosa e detalhe ciano
      p(ctx, 7, 14, 6, 6, '#4a044e');
      p(ctx, 8, 13, 4, 1, '#00f5d4');
      p(ctx, 8, 16, 4, 2, '#ff007f');
      p(ctx, 9, 18, 2, 2, '#fde047');
    } else if (isApron) {
      // Avental tradicional de loja
      p(ctx, 7, 14, 6, 6, accentColor);
      p(ctx, 8, 13, 4, 1, '#fef3c7');
    } else {
      // Moletom urbano de skatista
      p(ctx, 6, 14, 8, 5, accentColor);
      p(ctx, 8, 16, 4, 2, isPonta ? '#00f5d4' : '#fef08a');
    }

    // Skate debaixo do braço de Ponta
    if (isPonta) {
      const bob = frame === 1 ? 1 : 0;
      p(ctx, 14, 10 + bob, 4, 10, OUTLINE);
      p(ctx, 15, 11 + bob, 2, 8, '#d4a373');
      p(ctx, 14, 12 + bob, 1, 2, '#00f5d4');
      p(ctx, 14, 17 + bob, 1, 2, '#00f5d4');
    } else if (isNeonArtisan) {
      // Pincel de caligrafia à esquerda + lanterna Chōchin néon luminosa à direita
      const sway = frame === 1 ? -1 : 0;
      p(ctx, 2, 11 + sway, 2, 6, OUTLINE);
      p(ctx, 2, 12 + sway, 1, 4, '#fde047');
      p(ctx, 2, 10 + sway, 2, 2, '#ff007f');

      // Haste e lanterna Chōchin néon segurada por Akari
      p(ctx, 15, 11, 4, 1, '#78350f');
      p(ctx, 16, 12 + sway, 3, 6, OUTLINE);
      p(ctx, 16, 12 + sway, 3, 1, '#1c1917');
      p(ctx, 16, 17 + sway, 3, 1, '#1c1917');
      p(ctx, 16, 13 + sway, 3, 4, '#ff007f');
      p(ctx, 17, 14 + sway, 1, 2, frame === 1 ? '#00f5d4' : '#fef08a');
    }

    // Cabeça com máscara escura
    p(ctx, 5, 5, 10, 8, OUTLINE);
    p(ctx, 6, 6, 8, 6, '#b45309');
    p(ctx, 5, 3, 3, 2, OUTLINE);
    p(ctx, 6, 4, 1, 1, '#fed7aa');
    p(ctx, 12, 3, 3, 2, OUTLINE);
    p(ctx, 13, 4, 1, 1, '#fed7aa');

    if (facing === 'DOWN') {
      p(ctx, 6, 7, 8, 3, '#451a03');
      p(ctx, 7, 8, 2, 2, '#ffffff');
      p(ctx, 8, 8, 1, 1, OUTLINE);
      p(ctx, 11, 8, 2, 2, '#ffffff');
      p(ctx, 11, 8, 1, 1, OUTLINE);
      p(ctx, 8, 10, 4, 2, '#fef3c7');
    } else if (facing === 'RIGHT') {
      p(ctx, 9, 7, 5, 3, '#451a03');
      p(ctx, 11, 8, 2, 2, '#ffffff');
      p(ctx, 12, 8, 1, 1, OUTLINE);
      p(ctx, 11, 10, 3, 2, '#fef3c7');
    }

    if (isChef) {
      // Bandana branca de Chef de Ramen (hachimaki)
      p(ctx, 5, 5, 10, 2, OUTLINE);
      p(ctx, 6, 5, 8, 2, '#ffffff');
      p(ctx, 9, 5, 2, 1, '#dc2626');
      p(ctx, 15, 5, 2, 2, '#f8fafc');
    } else if (isNeonArtisan) {
      // Fita ciano de artesã com adorno floral néon rosa
      p(ctx, 5, 5, 10, 2, OUTLINE);
      p(ctx, 6, 5, 8, 2, '#00f5d4');
      p(ctx, 11, 4, 2, 2, '#ff007f');
    } else if (!isApron) {
      // Boné virado para trás (aba atrás ou de lado)
      p(ctx, 5, 3, 10, 3, OUTLINE);
      p(ctx, 6, 4, 8, 2, accentColor);
      if (facing === 'RIGHT') {
        p(ctx, 2, 4, 4, 2, OUTLINE);
        p(ctx, 3, 5, 2, 1, '#fde047');
      } else {
        p(ctx, 8, 2, 4, 2, OUTLINE);
        p(ctx, 9, 3, 2, 1, '#fde047');
      }
    }
  }

  // 4. MONGE / ALDEÃO DE QUIMONO & LENHADOR KENTA
  private paintAldeaoQuimono(
    ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D,
    variantKey: string,
    kimonoColor: string,
    facing: 'DOWN' | 'UP' | 'RIGHT',
    frame: number
  ): void {
    const breathe = frame === 1 ? -1 : 0;

    if (variantKey === 'woodcutter_kenta') {
      // Botas de trabalho do lenhador
      p(ctx, 6, 20, 3, 3, OUTLINE);
      p(ctx, 7, 21, 1, 1, '#78350f');
      p(ctx, 11, 20, 3, 3, OUTLINE);
      p(ctx, 12, 21, 1, 1, '#78350f');

      // Colete de lenhador verde floresta sobre túnica castanha
      p(ctx, 5, 13, 10, 8, OUTLINE);
      p(ctx, 6, 14, 8, 6, '#78350f');
      p(ctx, 6, 14, 3, 5, '#15803d');
      p(ctx, 11, 14, 3, 5, '#15803d');
      p(ctx, 6, 18, 8, 2, '#d97706'); // cinto com fivela

      // Braços arregaçados
      p(ctx, 3, 14 + breathe, 2, 4, OUTLINE);
      p(ctx, 4, 15 + breathe, 1, 2, '#fde68a');
      p(ctx, 15, 14 + breathe, 2, 4, OUTLINE);
      p(ctx, 15, 15 + breathe, 1, 2, '#fde68a');

      // Cabeça com faixa branca de carpinteiro
      p(ctx, 6, 6 + breathe, 8, 7, OUTLINE);
      p(ctx, 7, 7 + breathe, 6, 5, '#fde68a');
      p(ctx, 6, 5 + breathe, 8, 2, '#334155'); // cabelo
      p(ctx, 6, 7 + breathe, 8, 1, '#ffffff'); // faixa hachimaki

      if (facing === 'DOWN') {
        p(ctx, 8, 9 + breathe, 1, 2, OUTLINE);
        p(ctx, 11, 9 + breathe, 1, 2, OUTLINE);
        p(ctx, 8, 11 + breathe, 4, 1, '#78350f'); // bigode/barba curta
      } else if (facing === 'RIGHT') {
        p(ctx, 11, 9 + breathe, 1, 2, OUTLINE);
      } else {
        p(ctx, 7, 6 + breathe, 6, 6, '#334155');
        p(ctx, 6, 7 + breathe, 8, 1, '#ffffff');
      }

      // Chapéu de palha nas costas ou na cabeça (quando não de frente)
      p(ctx, 3, 3 + breathe, 14, 3, OUTLINE);
      p(ctx, 4, 4 + breathe, 12, 1, '#eab308');
      p(ctx, 6, 2 + breathe, 8, 2, '#ca8a04');
      return;
    }

    // Sandálias geta
    p(ctx, 6, 20, 3, 3, OUTLINE);
    p(ctx, 7, 21, 1, 1, '#d97706');
    p(ctx, 11, 20, 3, 3, OUTLINE);
    p(ctx, 12, 21, 1, 1, '#d97706');

    // Quimono tradicional + faixa Obi
    p(ctx, 5, 13, 10, 8, OUTLINE);
    p(ctx, 6, 14, 8, 6, kimonoColor);
    p(ctx, 6, 17, 8, 2, '#fef3c7'); // Obi creme
    if (facing === 'DOWN') {
      p(ctx, 8, 14, 4, 2, '#ffffff'); // gola em Y
    }

    // Mangas do quimono
    p(ctx, 3, 14 + breathe, 2, 4, OUTLINE);
    p(ctx, 4, 15 + breathe, 1, 2, kimonoColor);
    p(ctx, 15, 14 + breathe, 2, 4, OUTLINE);
    p(ctx, 15, 15 + breathe, 1, 2, kimonoColor);

    // Cabeça
    p(ctx, 6, 6 + breathe, 8, 7, OUTLINE);
    p(ctx, 7, 7 + breathe, 6, 5, '#fde68a');
    if (facing === 'DOWN') {
      p(ctx, 8, 9 + breathe, 1, 2, OUTLINE);
      p(ctx, 11, 9 + breathe, 1, 2, OUTLINE);
    } else if (facing === 'RIGHT') {
      p(ctx, 11, 9 + breathe, 1, 2, OUTLINE);
    } else {
      p(ctx, 7, 7 + breathe, 6, 5, '#334155'); // cabelo atrás
    }

    // Chapéu de palha cônico tradicional (Kasa), gorro de monge ou Sacerdotisa Hinata com leque cerimonial
    if (variantKey === 'lotus_priestess') {
      // Cabelo longo escuro + adorno floral de lótus rosa-pérola
      p(ctx, 5, 5 + breathe, 10, 3, OUTLINE);
      p(ctx, 6, 5 + breathe, 8, 2, '#1e293b');
      p(ctx, 12, 4 + breathe, 3, 3, '#ff8fab');
      p(ctx, 13, 5 + breathe, 1, 1, '#fde047');
      if (facing === 'UP') {
        p(ctx, 6, 7 + breathe, 8, 6, '#1e293b');
      }
      // Faixa Obi dourado-pálida sobre quimono rosado
      p(ctx, 6, 17, 8, 2, '#fde047');
      // Leque cerimonial aberto na mão direita
      const fanLift = frame === 1 ? -1 : 0;
      p(ctx, 15, 11 + fanLift, 4, 5, OUTLINE);
      p(ctx, 16, 12 + fanLift, 3, 3, '#ff8fab');
      p(ctx, 17, 13 + fanLift, 2, 2, '#fef08a');
    } else if (variantKey === 'tea_master_hoshi') {
      p(ctx, 6, 4 + breathe, 8, 3, '#cbd5e1');
      p(ctx, 5, 5 + breathe, 10, 1, '#94a3b8');
      if (facing === 'DOWN') {
        p(ctx, 8, 11 + breathe, 4, 2, '#f8fafc'); // barba serena
      }
      // Batedor de bambu (Chasen) à direita
      p(ctx, 16, 13 + breathe, 2, 5, OUTLINE);
      p(ctx, 16, 14 + breathe, 1, 3, '#fde047');
    } else {
      p(ctx, 2, 4 + breathe, 16, 4, OUTLINE);
      p(ctx, 5, 2 + breathe, 10, 3, OUTLINE);
      p(ctx, 8, 1 + breathe, 4, 2, OUTLINE);
      p(ctx, 3, 5 + breathe, 14, 2, '#eab308');
      p(ctx, 6, 3 + breathe, 8, 2, '#facc15');
      p(ctx, 9, 2 + breathe, 2, 1, '#fef08a');
    }
  }

  // 5. YUKI-ONNA / EXPLORADOR AINU (Espírito invernal azul-gelo ou alpinista agasalhado)
  private paintYukiExplorer(
    ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D,
    variantKey: string,
    accentColor: string,
    facing: 'DOWN' | 'UP' | 'RIGHT',
    frame: number
  ): void {
    const isSpirit = variantKey === 'yuki_ice';
    const isSaru = variantKey === 'saru_onsen';
    const sway = frame === 1 ? -1 : 0;

    if (isSaru) {
      // Guardião Saru: Macaco-da-neve Nihonzaru sábio com toalha branca dobrada na cabeça
      p(ctx, 6, 20, 3, 3, OUTLINE);
      p(ctx, 7, 21, 1, 1, '#fca5a5');
      p(ctx, 11, 20, 3, 3, OUTLINE);
      p(ctx, 12, 21, 1, 1, '#fca5a5');

      // Pelo espesso bege-cinzento invernal e manto termal laranja-dourado
      p(ctx, 4, 13, 12, 8, OUTLINE);
      p(ctx, 5, 14, 10, 6, '#e2e8f0');
      p(ctx, 7, 15, 6, 5, '#cbd5e1');
      // Faixa termal laranja #f77f00 ao pescoço
      p(ctx, 5, 13, 10, 2, accentColor);
      p(ctx, 12 + (frame === 1 ? 1 : 0), 15, 2, 2, '#fcbf49');

      // Orelhas rosadas de macaco-da-neve
      p(ctx, 3, 7 + sway, 3, 4, OUTLINE);
      p(ctx, 4, 8 + sway, 1, 2, '#fca5a5');
      p(ctx, 14, 7 + sway, 3, 4, OUTLINE);
      p(ctx, 15, 8 + sway, 1, 2, '#fca5a5');

      // Cabeça fofa com rosto rosado típico de Nihonzaru
      p(ctx, 5, 5 + sway, 10, 9, OUTLINE);
      p(ctx, 6, 6 + sway, 8, 7, '#f1f5f9');
      if (facing === 'DOWN') {
        p(ctx, 7, 8 + sway, 6, 4, '#fecaca');
        p(ctx, 8, 9 + sway, 1, 1, OUTLINE);
        p(ctx, 11, 9 + sway, 1, 1, OUTLINE);
        p(ctx, 9, 11 + sway, 2, 1, '#b91c1c');
      } else if (facing === 'RIGHT') {
        p(ctx, 9, 8 + sway, 4, 4, '#fecaca');
        p(ctx, 11, 9 + sway, 1, 1, OUTLINE);
      } else {
        p(ctx, 6, 6 + sway, 8, 7, '#cbd5e1');
      }

      // Toalha branca dobrada (tenugui) no topo da cabeça
      p(ctx, 6, 2 + sway, 8, 4, OUTLINE);
      p(ctx, 7, 3 + sway, 6, 2, '#ffffff');
      p(ctx, 7, 4 + sway, 6, 1, '#cbd5e1');
      return;
    }

    if (isSpirit) {
      // Yuki-onna em manto azul-gelo flutuante
      p(ctx, 5, 13 + sway, 10, 9, OUTLINE);
      p(ctx, 6, 14 + sway, 8, 7, '#bae6fd');
      p(ctx, 7, 15 + sway, 6, 6, '#0284c7');
      p(ctx, 8, 16 + sway, 4, 5, '#e0f2fe');

      // Cabeça e longo cabelo branco-azulado
      p(ctx, 5, 4 + sway, 10, 9, OUTLINE);
      p(ctx, 6, 5 + sway, 8, 8, '#f0f9ff');
      if (facing === 'DOWN') {
        p(ctx, 7, 7 + sway, 6, 5, '#fef9c3');
        p(ctx, 8, 9 + sway, 1, 1, '#0369a1');
        p(ctx, 11, 9 + sway, 1, 1, '#0369a1');
      } else if (facing === 'RIGHT') {
        p(ctx, 9, 7 + sway, 4, 5, '#fef9c3');
        p(ctx, 11, 9 + sway, 1, 1, '#0369a1');
      } else {
        p(ctx, 6, 6 + sway, 8, 7, '#7dd3fc');
      }
    } else {
      // Explorador Ainu agasalhado com capuz de pele, bordado tradicional e piolet de escalada
      const isEzo = variantKey === 'ainu_ezo';
      p(ctx, 6, 20, 3, 3, OUTLINE);
      p(ctx, 7, 21, 1, 1, '#451a03');
      p(ctx, 11, 20, 3, 3, OUTLINE);
      p(ctx, 12, 21, 1, 1, '#451a03');

      p(ctx, 4, 13, 12, 8, OUTLINE);
      p(ctx, 5, 14, 10, 6, isEzo ? '#1e293b' : '#1e3a8a');
      if (isEzo) {
        // Bordado Ainu tradicional em branco/carmesim no peito e barra dourada
        p(ctx, 8, 14, 4, 3, '#9e2a2b');
        p(ctx, 9, 15, 2, 1, '#fef3c7');
      }
      p(ctx, 5, 18, 10, 2, accentColor); // faixa Ainu geométrica
      p(ctx, 7, 18, 2, 1, '#ffffff');
      p(ctx, 11, 18, 2, 1, '#ffffff');

      // Piolet de escalada alpino na mão do Alpinista Ezo
      if (isEzo) {
        const pickY = 10 + sway;
        p(ctx, 16, pickY, 2, 10, OUTLINE);
        p(ctx, 16, pickY + 1, 1, 8, '#a97142');
        p(ctx, 14, pickY - 1, 6, 3, OUTLINE);
        p(ctx, 15, pickY, 4, 1, '#e2e8f0');
        p(ctx, 18, pickY, 1, 2, '#90e0ef');
      }

      // Capuz fofo de pele clara
      p(ctx, 5, 4 + sway, 10, 9, OUTLINE);
      p(ctx, 6, 5 + sway, 8, 7, '#fef3c7');
      if (facing === 'DOWN') {
        p(ctx, 7, 7 + sway, 6, 4, '#fed7aa');
        p(ctx, 8, 8 + sway, 1, 2, OUTLINE);
        p(ctx, 11, 8 + sway, 1, 2, OUTLINE);
      } else if (facing === 'RIGHT') {
        p(ctx, 9, 7 + sway, 4, 4, '#fed7aa');
        p(ctx, 11, 8 + sway, 1, 2, OUTLINE);
      } else {
        p(ctx, 7, 6 + sway, 6, 5, isEzo ? '#334155' : '#1e40af');
      }
    }
  }

  // 6. KITSUNE FERREIRO / TREINADOR ONI DE BRASA (Máscara vermelha + martelo ou prancheta tática + apito)
  private paintKitsuneFerreiro(
    ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D,
    variantKey: string,
    flameColor: string,
    facing: 'DOWN' | 'UP' | 'RIGHT',
    frame: number
  ): void {
    const hammerLift = frame === 1 ? -2 : 0;
    const isCoach = variantKey === 'coach_ember';
    const isAlchemist = variantKey === 'alchemist_kagura';

    if (isAlchemist) {
      // Alquimista Kagura: Espírito Kitsune/Brasa com óculos de proteção dourados e frascos de elixir
      p(ctx, 6, 20, 3, 3, OUTLINE);
      p(ctx, 7, 21, 1, 1, '#334155');
      p(ctx, 11, 20, 3, 3, OUTLINE);
      p(ctx, 12, 21, 1, 1, '#334155');

      // Casaco escuro de alquimista com avental e cinto de frascos ciano-magma
      p(ctx, 5, 13, 10, 8, OUTLINE);
      p(ctx, 6, 14, 8, 6, '#1e293b');
      p(ctx, 7, 15, 6, 4, '#334155');
      // Frascos luminosos presos no cinto (ciano-magma e âmbar)
      p(ctx, 6, 17, 2, 3, '#00f5d4');
      p(ctx, 9, 17, 2, 3, '#ff4d00');
      p(ctx, 12, 17, 2, 3, '#00f5d4');

      // Frasco de poção erguido na mão direita
      p(ctx, 15, 12 + hammerLift, 4, 6, OUTLINE);
      p(ctx, 16, 12 + hammerLift, 2, 1, '#cbd5e1');
      p(ctx, 16, 13 + hammerLift, 2, 4, '#00f5d4');
      p(ctx, 16, 15 + hammerLift, 2, 2, '#ff4d00');

      // Orelhas Kitsune e cabeça de espírito alquimista
      p(ctx, 5, 1, 3, 4, OUTLINE);
      p(ctx, 6, 2, 1, 2, '#f97316');
      p(ctx, 12, 1, 3, 4, OUTLINE);
      p(ctx, 13, 2, 1, 2, '#f97316');

      p(ctx, 5, 4, 10, 9, OUTLINE);
      p(ctx, 6, 5, 8, 7, '#fffbeb');
      // Óculos de proteção dourados na testa / olhos
      p(ctx, 5, 6, 10, 3, '#b45309');
      p(ctx, 6, 6, 3, 3, '#facc15');
      p(ctx, 11, 6, 3, 3, '#facc15');
      p(ctx, 7, 7, 2, 1, '#00f5d4');
      p(ctx, 12, 7, 2, 1, '#00f5d4');

      if (facing === 'DOWN') {
        p(ctx, 7, 10, 2, 1, OUTLINE);
        p(ctx, 11, 10, 2, 1, OUTLINE);
        p(ctx, 9, 11, 2, 1, '#ef4444');
      } else if (facing === 'RIGHT') {
        p(ctx, 10, 10, 3, 1, OUTLINE);
      } else {
        p(ctx, 7, 6, 6, 5, '#475569');
      }
      return;
    }

    if (isCoach) {
      // Treinador Goro: Espírito de Brasa / Oni treinador com apito e prancheta tática
      p(ctx, 6, 20, 3, 3, OUTLINE);
      p(ctx, 7, 21, 1, 1, '#991b1b');
      p(ctx, 11, 20, 3, 3, OUTLINE);
      p(ctx, 12, 21, 1, 1, '#991b1b');

      // Colete tático escuro com faixa de brasa dourada e apito metálico no peito
      p(ctx, 5, 13, 10, 8, OUTLINE);
      p(ctx, 6, 14, 8, 6, '#1e293b');
      p(ctx, 7, 15, 6, 4, '#b91c1c');
      p(ctx, 9, 14, 2, 3, '#cbd5e1'); // apito de treinador
      p(ctx, 10, 15, 1, 1, '#ffbd00');

      // Prancheta tática na mão direita com linhas de giz
      p(ctx, 14, 12 + hammerLift, 5, 6, OUTLINE);
      p(ctx, 15, 13 + hammerLift, 3, 4, '#3d3138');
      p(ctx, 15, 14 + hammerLift, 3, 1, '#f8fafc');
      p(ctx, 16, 15 + hammerLift, 1, 2, '#ffbd00');

      // Cabeça Oni de brasa com dois pequenos chifres dourados e bandana
      p(ctx, 6, 2, 2, 3, OUTLINE);
      p(ctx, 12, 2, 2, 3, OUTLINE);
      p(ctx, 7, 2, 1, 2, '#ffbd00');
      p(ctx, 12, 2, 1, 2, '#ffbd00');

      p(ctx, 5, 4, 10, 9, OUTLINE);
      p(ctx, 6, 5, 8, 7, flameColor);
      p(ctx, 6, 5, 8, 2, '#1e293b'); // bandana tática

      if (facing === 'DOWN') {
        p(ctx, 7, 8, 2, 2, '#fef08a');
        p(ctx, 11, 8, 2, 2, '#fef08a');
        p(ctx, 9, 11, 2, 1, '#f8fafc');
      } else if (facing === 'RIGHT') {
        p(ctx, 10, 8, 3, 2, '#fef08a');
      } else {
        p(ctx, 7, 6, 6, 5, '#991b1b');
      }
      return;
    }

    // Botas de forja
    p(ctx, 6, 20, 3, 3, OUTLINE);
    p(ctx, 7, 21, 1, 1, '#451a03');
    p(ctx, 11, 20, 3, 3, OUTLINE);
    p(ctx, 12, 21, 1, 1, '#451a03');

    // Corpo com avental de couro escuro de ferreiro
    p(ctx, 5, 13, 10, 8, OUTLINE);
    p(ctx, 6, 14, 8, 6, '#292524');
    p(ctx, 7, 15, 6, 4, '#57534e');
    p(ctx, 9, 15, 2, 2, flameColor); // brasa no peito

    // Martelo de ferreiro à direita
    p(ctx, 15, 12 + hammerLift, 2, 7, OUTLINE);
    p(ctx, 15, 13 + hammerLift, 1, 5, '#92400e');
    p(ctx, 14, 9 + hammerLift, 5, 4, OUTLINE);
    p(ctx, 15, 10 + hammerLift, 3, 2, '#94a3b8');

    // Cabeça flamejante com máscara vermelha
    p(ctx, 5, 4, 10, 9, OUTLINE);
    p(ctx, 6, 5, 8, 7, '#dc2626');
    p(ctx, 8, 2, 4, 3, OUTLINE);
    p(ctx, 9, 3, 2, 2, '#facc15'); // chama no topo

    if (facing === 'DOWN') {
      p(ctx, 7, 7, 6, 4, '#ef4444');
      p(ctx, 7, 8, 2, 2, '#fef08a');
      p(ctx, 11, 8, 2, 2, '#fef08a');
    } else if (facing === 'RIGHT') {
      p(ctx, 10, 8, 3, 2, '#fef08a');
    } else {
      p(ctx, 7, 6, 6, 5, '#991b1b');
    }
  }

  // 7. KAPPA PESCADOR (Pequeno kappa com prato d'água / chapéu de palha + cana de pesca de bambu)
  private paintKappaPescador(
    ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D,
    variantKey: string,
    shellColor: string,
    facing: 'DOWN' | 'UP' | 'RIGHT',
    frame: number
  ): void {
    const rodBob = frame === 1 ? -1 : 0;
    const isGenji = variantKey === 'kappa_genji';

    // Pés palmados
    p(ctx, 6, 20, 3, 3, OUTLINE);
    p(ctx, 7, 21, 1, 1, '#4ade80');
    p(ctx, 11, 20, 3, 3, OUTLINE);
    p(ctx, 12, 21, 1, 1, '#4ade80');

    // Corpo e casco atrás
    p(ctx, 5, 13, 10, 8, OUTLINE);
    p(ctx, 6, 14, 8, 6, isGenji ? '#0e7490' : '#15803d');
    if (facing !== 'UP') {
      p(ctx, 7, 14, 6, 6, shellColor);
      p(ctx, 8, 16, 4, 3, isGenji ? '#00b4d8' : '#fef08a');
    } else {
      p(ctx, 7, 15, 6, 4, '#166534');
      p(ctx, 9, 15, 2, 4, '#14532d');
    }

    // Cana de pesca de bambu inclinada
    p(ctx, 15, 7 + rodBob, 2, 10, OUTLINE);
    p(ctx, 15, 8 + rodBob, 1, 8, '#d97706');
    p(ctx, 17, 5 + rodBob, 2, 4, '#ca8a04');
    p(ctx, 18, 9 + rodBob, 1, 6, '#e0f2fe'); // linha da vara

    // Cabeça verde + prato de água brilhante
    p(ctx, 5, 5, 10, 8, OUTLINE);
    p(ctx, 6, 6, 8, 6, '#4ade80');
    p(ctx, 7, 4, 6, 2, OUTLINE);
    p(ctx, 8, 4, 4, 2, '#38bdf8');
    p(ctx, frame === 1 ? 10 : 9, 4, 1, 1, '#ffffff');

    if (facing === 'DOWN') {
      p(ctx, 7, 8, 2, 2, '#ffffff');
      p(ctx, 8, 8, 1, 1, OUTLINE);
      p(ctx, 11, 8, 2, 2, '#ffffff');
      p(ctx, 11, 8, 1, 1, OUTLINE);
      p(ctx, 9, 10, 2, 2, '#facc15');
    } else if (facing === 'RIGHT') {
      p(ctx, 11, 8, 2, 2, '#ffffff');
      p(ctx, 12, 8, 1, 1, OUTLINE);
      p(ctx, 13, 10, 2, 2, '#facc15');
    }

    if (isGenji) {
      // Chapéu de palha cônico tradicional de pescador (Sugegasa) com fita azul-turquesa
      p(ctx, 2, 3, 16, 3, OUTLINE);
      p(ctx, 5, 1, 10, 3, OUTLINE);
      p(ctx, 3, 4, 14, 2, '#eab308');
      p(ctx, 6, 2, 8, 2, '#facc15');
      p(ctx, 6, 4, 8, 1, '#0284c7');
    }
  }

  // 8. CARANGUEJO EREMITA / TARTARUGA MENSAGEIRA (Criaturas costeiras com conchas decoradas)
  private paintCriaturaCosteira(
    ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D,
    variantKey: string,
    accentColor: string,
    facing: 'DOWN' | 'UP' | 'RIGHT',
    frame: number
  ): void {
    const isTurtle = variantKey.includes('turtle');
    const step = frame === 1 ? -1 : 0;

    if (isTurtle) {
      // Tartaruga mensageira com casco decorado e fita
      p(ctx, 5, 19 + step, 3, 4, OUTLINE);
      p(ctx, 6, 20 + step, 1, 2, '#22c55e');
      p(ctx, 12, 19 - step, 3, 4, OUTLINE);
      p(ctx, 13, 20 - step, 1, 2, '#22c55e');

      // Casco decorado
      p(ctx, 4, 11, 12, 9, OUTLINE);
      p(ctx, 5, 12, 10, 7, '#d97706');
      p(ctx, 6, 13, 8, 5, '#f59e0b');
      p(ctx, 7, 14, 6, 3, accentColor);
      p(ctx, 8, 15, 4, 1, '#fef08a');

      // Cabeça amigável de tartaruga
      p(ctx, 6, 5, 8, 7, OUTLINE);
      p(ctx, 7, 6, 6, 5, '#4ade80');
      if (facing === 'DOWN') {
        p(ctx, 8, 8, 1, 2, OUTLINE);
        p(ctx, 11, 8, 1, 2, OUTLINE);
      } else if (facing === 'RIGHT') {
        p(ctx, 11, 8, 1, 2, OUTLINE);
      }
    } else {
      // Caranguejo eremita com concha espiral decorada e garras animadas
      p(ctx, 4, 19 + step, 3, 4, OUTLINE);
      p(ctx, 5, 20 + step, 1, 2, '#fb7185');
      p(ctx, 13, 19 - step, 3, 4, OUTLINE);
      p(ctx, 14, 20 - step, 1, 2, '#fb7185');

      // Concha espiral decorada nas costas
      p(ctx, 4, 5, 12, 10, OUTLINE);
      p(ctx, 6, 3, 8, 4, OUTLINE);
      p(ctx, 5, 6, 10, 8, '#fde047');
      p(ctx, 7, 4, 6, 3, accentColor);
      p(ctx, 6, 9, 8, 2, accentColor);

      // Corpo e garras fofas abaixo da concha
      p(ctx, 5, 14, 10, 6, OUTLINE);
      p(ctx, 6, 15, 8, 4, '#fb7185');
      p(ctx, 2, 14 + step, 3, 4, OUTLINE);
      p(ctx, 3, 15 + step, 1, 2, '#f43f5e');
      p(ctx, 15, 14 - step, 3, 4, OUTLINE);
      p(ctx, 16, 15 - step, 1, 2, '#f43f5e');

      if (facing === 'DOWN') {
        p(ctx, 7, 16, 2, 2, '#ffffff');
        p(ctx, 8, 16, 1, 1, OUTLINE);
        p(ctx, 11, 16, 2, 2, '#ffffff');
        p(ctx, 11, 16, 1, 1, OUTLINE);
      } else if (facing === 'RIGHT') {
        p(ctx, 11, 16, 2, 2, '#ffffff');
        p(ctx, 12, 16, 1, 1, OUTLINE);
      }
    }
  }

  // 9. SAMURAI ARQUEIRO (Armadura leve azul-marinho, arco Yumi e aljava com penas vermelhas/brancas)
  private paintSamuraiArqueiro(
    ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D,
    armorColor: string,
    facing: 'DOWN' | 'UP' | 'RIGHT',
    frame: number
  ): void {
    const bowSway = frame === 1 ? -1 : 0;

    // Botas e grevas azul-marinho
    p(ctx, 6, 20, 3, 3, OUTLINE);
    p(ctx, 7, 21, 1, 1, '#64748b');
    p(ctx, 11, 20, 3, 3, OUTLINE);
    p(ctx, 12, 21, 1, 1, '#64748b');

    // Aljava às costas com penas vermelhas e brancas
    if (facing !== 'RIGHT') {
      p(ctx, 14, 7, 3, 7, OUTLINE);
      p(ctx, 15, 8, 1, 5, '#9c6644');
      p(ctx, 14, 5, 2, 2, '#e63946');
      p(ctx, 16, 6, 1, 2, '#f1faee');
    } else {
      p(ctx, 3, 7, 3, 7, OUTLINE);
      p(ctx, 4, 8, 1, 5, '#9c6644');
      p(ctx, 3, 5, 2, 2, '#e63946');
      p(ctx, 5, 6, 1, 2, '#f1faee');
    }

    // Armadura leve samurai (Dō) azul-marinho com faixa branca e detalhes dourados
    p(ctx, 5, 13, 10, 8, OUTLINE);
    p(ctx, 6, 14, 8, 6, armorColor);
    p(ctx, 7, 15, 6, 2, '#3b82f6');
    p(ctx, 6, 17, 8, 1, '#f1faee');
    p(ctx, 9, 17, 2, 1, '#facc15');
    // Ombreiras leves (Sode)
    p(ctx, 4, 13, 2, 4, OUTLINE);
    p(ctx, 4, 14, 1, 2, '#1d4ed8');
    p(ctx, 14, 13, 2, 4, OUTLINE);
    p(ctx, 15, 14, 1, 2, '#1d4ed8');

    // Arco Yumi curvado em madeira
    const bowX = facing === 'RIGHT' ? 16 : 2;
    p(ctx, bowX, 4 + bowSway, 2, 14, OUTLINE);
    p(ctx, bowX + (facing === 'RIGHT' ? 0 : 1), 5 + bowSway, 1, 12, '#d97706');
    p(ctx, bowX + (facing === 'RIGHT' ? -1 : 2), 6 + bowSway, 1, 10, '#f1faee');

    // Cabeça com faixa samurai frontal e elmo leve
    p(ctx, 5, 4, 10, 9, OUTLINE);
    p(ctx, 6, 5, 8, 7, '#fde68a');
    p(ctx, 5, 4, 10, 3, '#0f172a');
    p(ctx, 6, 6, 8, 1, '#f1faee'); // Faixa branca (hachimaki)
    p(ctx, 9, 3, 2, 2, '#facc15'); // Brasão dourado na testa

    if (facing === 'DOWN') {
      p(ctx, 7, 8, 2, 2, OUTLINE);
      p(ctx, 11, 8, 2, 2, OUTLINE);
      p(ctx, 9, 11, 2, 1, '#b45309');
    } else if (facing === 'RIGHT') {
      p(ctx, 11, 8, 2, 2, OUTLINE);
      p(ctx, 12, 11, 2, 1, '#b45309');
    } else {
      p(ctx, 6, 5, 8, 6, '#1e293b');
    }
  }

  // 10. ARTESÃO NAVAL (Faixa branca na cabeça, avental de carpintaria e serrote manual)
  private paintArtesaoNaval(
    ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D,
    accentColor: string,
    facing: 'DOWN' | 'UP' | 'RIGHT',
    frame: number
  ): void {
    const sawStep = frame === 1 ? -1 : 0;

    // Sandálias de madeira e meias brancas
    p(ctx, 6, 20, 3, 3, OUTLINE);
    p(ctx, 7, 21, 1, 1, '#b45309');
    p(ctx, 11, 20, 3, 3, OUTLINE);
    p(ctx, 12, 21, 1, 1, '#b45309');

    // Avental de carpinteiro naval sobre túnica azul-oceano
    p(ctx, 5, 13, 10, 8, OUTLINE);
    p(ctx, 6, 14, 8, 6, accentColor);
    p(ctx, 7, 14, 6, 6, '#7f5539'); // avental de madeira/couro
    p(ctx, 8, 15, 4, 2, '#d4a373');
    p(ctx, 6, 17, 8, 1, '#f8fafc'); // cinto branco

    // Serrote manual erguido na mão
    const sawX = facing === 'RIGHT' ? 15 : 15;
    p(ctx, sawX, 10 + sawStep, 4, 6, OUTLINE);
    p(ctx, sawX + 1, 11 + sawStep, 2, 4, '#cbd5e1'); // lâmina metálica
    p(ctx, sawX + 1, 15 + sawStep, 2, 2, '#d97706'); // cabo de madeira

    // Cabeça com faixa branca amarrada (hachimaki) e cabelos castanhos
    p(ctx, 5, 4, 10, 9, OUTLINE);
    p(ctx, 6, 5, 8, 7, '#fde68a');
    p(ctx, 6, 4, 8, 2, '#292524'); // cabelo espetado
    p(ctx, 5, 6, 10, 2, '#ffffff'); // faixa branca na testa
    p(ctx, 4, 6, 1, 2, '#e2e8f0'); // pontas da faixa

    if (facing === 'DOWN') {
      p(ctx, 7, 9, 2, 2, OUTLINE);
      p(ctx, 11, 9, 2, 2, OUTLINE);
      p(ctx, 9, 11, 2, 1, '#92400e');
    } else if (facing === 'RIGHT') {
      p(ctx, 11, 9, 2, 2, OUTLINE);
      p(ctx, 12, 11, 2, 1, '#92400e');
    } else {
      p(ctx, 6, 5, 8, 6, '#292524');
      p(ctx, 5, 6, 10, 2, '#ffffff');
    }
  }

  // 11. MERGULHADORA AMA (Traje branco tradicional de mergulho isogi, lenço branco tenugui e tina tarai)
  private paintAmaMergulhadora(
    ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D,
    accentColor: string,
    facing: 'DOWN' | 'UP' | 'RIGHT',
    frame: number
  ): void {
    const bob = frame === 1 ? -1 : 0;

    // Pés descalços na beira da água / sandálias leves
    p(ctx, 6, 20, 3, 3, OUTLINE);
    p(ctx, 7, 21, 1, 1, '#fde68a');
    p(ctx, 11, 20, 3, 3, OUTLINE);
    p(ctx, 12, 21, 1, 1, '#fde68a');

    // Traje branco tradicional Ama (Isogi) com faixa azul-oceano (#0077b6)
    p(ctx, 5, 13, 10, 8, OUTLINE);
    p(ctx, 6, 14, 8, 6, '#f8fafc');
    p(ctx, 7, 14, 6, 3, '#ffffff');
    p(ctx, 6, 17, 8, 2, accentColor);
    p(ctx, 9, 17, 2, 1, '#ff8fab'); // amuleto de pérola rosada no cinto

    // Tina flutuante de madeira tarai segura ao lado
    const tubX = facing === 'RIGHT' ? 14 : 1;
    p(ctx, tubX, 14 + bob, 5, 5, OUTLINE);
    p(ctx, tubX + 1, 15 + bob, 3, 3, '#bc6c25');
    p(ctx, tubX + 1, 15 + bob, 3, 1, '#dda15e');
    p(ctx, tubX + 2, 14 + bob, 2, 1, '#ff8fab'); // pérola cintilante na tina

    // Cabeça com lenço tradicional branco (tenugui) e óculos de mergulho na testa
    p(ctx, 5, 4, 10, 9, OUTLINE);
    p(ctx, 6, 5, 8, 7, '#fde68a');
    p(ctx, 5, 3, 10, 4, '#ffffff'); // lenço branco na cabeça
    p(ctx, 6, 6, 8, 1, '#bae6fd'); // faixa dos óculos/lenço
    p(ctx, 4, 5, 1, 3, '#e2e8f0'); // pontas do lenço ao vento

    if (facing === 'DOWN') {
      p(ctx, 7, 8, 2, 2, OUTLINE);
      p(ctx, 11, 8, 2, 2, OUTLINE);
      p(ctx, 9, 11, 2, 1, '#be123c');
    } else if (facing === 'RIGHT') {
      p(ctx, 11, 8, 2, 2, OUTLINE);
      p(ctx, 12, 11, 2, 1, '#be123c');
    } else {
      p(ctx, 6, 4, 8, 8, '#ffffff'); // lenço visto de costas
      p(ctx, 7, 10, 6, 2, '#bae6fd');
    }
  }

  // 12. KIJIMUNA CORREDOR (Cabelo ruivo espetado, fita de maratonista na testa e colar de hibiscos)
  private paintKijimunaCorredor(
    ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D,
    tunicColor: string,
    facing: 'DOWN' | 'UP' | 'RIGHT',
    frame: number
  ): void {
    const stride = frame === 1 ? -1 : 0;

    // Pés descalços ágeis com tornozeleira de fibra
    p(ctx, 6, 20 + stride, 3, 3, OUTLINE);
    p(ctx, 7, 21 + stride, 1, 1, '#f59e0b');
    p(ctx, 11, 20 - stride, 3, 3, OUTLINE);
    p(ctx, 12, 21 - stride, 1, 1, '#f59e0b');

    // Túnica de maratonista leve + faixa dorsal numérica
    p(ctx, 5, 13, 10, 8, OUTLINE);
    p(ctx, 6, 14, 8, 6, '#14532d');
    p(ctx, 7, 14, 6, 5, '#0ea5e9');
    // Colar de flores de hibisco (#ff4d6d e #facc15) ao redor do pescoço
    p(ctx, 5, 13, 2, 2, '#ff4d6d');
    p(ctx, 8, 14, 4, 2, '#facc15');
    p(ctx, 9, 14, 2, 2, '#ff4d6d');
    p(ctx, 13, 13, 2, 2, '#ff4d6d');

    // Braço segurando coco com canudo energético
    const cupX = facing === 'RIGHT' ? 14 : 15;
    p(ctx, cupX, 13 + stride, 4, 5, OUTLINE);
    p(ctx, cupX + 1, 14 + stride, 2, 3, '#78350f');
    p(ctx, cupX + 2, 12 + stride, 1, 2, '#00f5d4'); // canudo turquesa

    // Cabeleira ruiva espetada de Espírito Kijimuna (#ef4444 / #f97316)
    p(ctx, 4, 2, 12, 5, OUTLINE);
    p(ctx, 5, 1, 2, 3, OUTLINE);
    p(ctx, 9, 0, 2, 3, OUTLINE);
    p(ctx, 13, 1, 2, 3, OUTLINE);
    p(ctx, 5, 2, 10, 4, tunicColor);
    p(ctx, 6, 1, 2, 2, '#f97316');
    p(ctx, 9, 1, 2, 2, '#fb923c');
    p(ctx, 12, 1, 2, 2, '#f97316');

    // Cabeça + Fita branca de maratonista na testa
    p(ctx, 5, 5, 10, 8, OUTLINE);
    p(ctx, 6, 6, 8, 6, '#fed7aa');
    p(ctx, 5, 5, 10, 2, '#ffffff'); // fita hachimaki branca
    p(ctx, 8, 5, 4, 2, '#ff9f1c'); // nó/emblema dourado na fita

    if (facing === 'DOWN') {
      p(ctx, 7, 8, 2, 2, OUTLINE);
      p(ctx, 11, 8, 2, 2, OUTLINE);
      p(ctx, 8, 11, 4, 1, '#b45309');
    } else if (facing === 'RIGHT') {
      p(ctx, 11, 8, 2, 2, OUTLINE);
      p(ctx, 12, 11, 2, 1, '#b45309');
    } else {
      p(ctx, 6, 5, 8, 7, tunicColor);
      p(ctx, 5, 5, 10, 2, '#ffffff');
    }
  }

  // 13. BOTÂNICA DA SELVA (Chapéu de palha trançada, colete verde, caderno de campo e lupa)
  private paintBotanicaSelva(
    ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D,
    vestColor: string,
    facing: 'DOWN' | 'UP' | 'RIGHT',
    frame: number
  ): void {
    const step = frame === 1 ? -1 : 0;

    // Botas de exploração da selva
    p(ctx, 6, 20, 3, 3, OUTLINE);
    p(ctx, 7, 21, 1, 1, '#78350f');
    p(ctx, 11, 20, 3, 3, OUTLINE);
    p(ctx, 12, 21, 1, 1, '#78350f');

    // Colete botânico verde + mochila/alça e caderno de campo aberto
    p(ctx, 5, 13, 10, 8, OUTLINE);
    p(ctx, 6, 14, 8, 6, vestColor);
    p(ctx, 8, 14, 4, 5, '#fef3c7'); // camisa bege por baixo
    p(ctx, 6, 17, 8, 1, '#92400e'); // cinto de exploração

    // Lupa botânica na mão direita & caderno na esquerda
    p(ctx, 15, 11 + step, 4, 4, OUTLINE);
    p(ctx, 16, 12 + step, 2, 2, '#7dd3fc'); // lente azulada
    p(ctx, 16, 15 + step, 2, 3, '#78350f'); // cabo
    p(ctx, 2, 14 - step, 3, 4, OUTLINE);
    p(ctx, 3, 15 - step, 1, 2, '#fde68a'); // caderno de campo

    // Cabeça e chapéu de palha trançada com fita verde e flor de hibisco
    p(ctx, 5, 5, 10, 8, OUTLINE);
    p(ctx, 6, 6, 8, 6, '#fde68a');

    // Aba larga do chapéu de palha (#eab308 / #ca8a04)
    p(ctx, 2, 4, 16, 3, OUTLINE);
    p(ctx, 5, 1, 10, 4, OUTLINE);
    p(ctx, 3, 5, 14, 1, '#fde047');
    p(ctx, 6, 2, 8, 3, '#eab308');
    p(ctx, 5, 4, 10, 1, '#15803d'); // fita verde
    p(ctx, 12, 3, 2, 2, '#ff4d6d'); // florzinha no chapéu

    if (facing === 'DOWN') {
      p(ctx, 7, 8, 2, 2, OUTLINE);
      p(ctx, 11, 8, 2, 2, OUTLINE);
      p(ctx, 9, 11, 2, 1, '#be123c');
    } else if (facing === 'RIGHT') {
      p(ctx, 11, 8, 2, 2, OUTLINE);
      p(ctx, 12, 11, 2, 1, '#be123c');
    } else {
      p(ctx, 6, 6, 8, 6, '#78350f');
    }
  }

  // 14. KIJIMUNA TAIKO (Músico com cabelo ruivo espetado, faixa vermelha e baquetas bachi)
  private paintKijimunaTaiko(
    ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D,
    accentColor: string,
    facing: 'DOWN' | 'UP' | 'RIGHT',
    frame: number
  ): void {
    const beat = frame === 1 ? -1 : 0;

    // Sandálias de madeira e meias brancas
    p(ctx, 6, 20, 3, 3, OUTLINE);
    p(ctx, 7, 21, 1, 1, '#fef3c7');
    p(ctx, 11, 20, 3, 3, OUTLINE);
    p(ctx, 12, 21, 1, 1, '#fef3c7');

    // Casaco festivo Happi de festival azul-índigo com faixa vermelha-coral (#e63946)
    p(ctx, 5, 13, 10, 8, OUTLINE);
    p(ctx, 6, 14, 8, 6, '#1e293b');
    p(ctx, 8, 14, 4, 5, accentColor);
    p(ctx, 6, 17, 8, 1, '#facc15'); // faixa dourada

    // Baquetas de madeira Bachi nas duas mãos alternando batida
    p(ctx, 2, 11 + beat, 3, 5, OUTLINE);
    p(ctx, 3, 12 + beat, 1, 4, '#f4e285');
    p(ctx, 15, 11 - beat, 3, 5, OUTLINE);
    p(ctx, 16, 12 - beat, 1, 4, '#f4e285');

    // Cabeleira ruiva espetada de Espírito Kijimuna
    p(ctx, 4, 2, 12, 5, OUTLINE);
    p(ctx, 5, 1, 2, 3, OUTLINE);
    p(ctx, 9, 0, 2, 3, OUTLINE);
    p(ctx, 13, 1, 2, 3, OUTLINE);
    p(ctx, 5, 2, 10, 4, '#ef4444');
    p(ctx, 6, 1, 2, 2, '#f97316');
    p(ctx, 9, 1, 2, 2, '#fb923c');
    p(ctx, 12, 1, 2, 2, '#f97316');

    // Cabeça + Faixa vermelha na testa (hachimaki vermelha)
    p(ctx, 5, 5, 10, 8, OUTLINE);
    p(ctx, 6, 6, 8, 6, '#fed7aa');
    p(ctx, 5, 5, 10, 2, accentColor);
    p(ctx, 8, 5, 4, 2, '#fef08a'); // nó dourado na faixa

    if (facing === 'DOWN') {
      p(ctx, 7, 8, 2, 2, OUTLINE);
      p(ctx, 11, 8, 2, 2, OUTLINE);
      p(ctx, 8, 11, 4, 1, '#991b1b');
    } else if (facing === 'RIGHT') {
      p(ctx, 11, 8, 2, 2, OUTLINE);
      p(ctx, 12, 11, 2, 1, '#991b1b');
    } else {
      p(ctx, 6, 5, 8, 7, '#ef4444');
      p(ctx, 5, 5, 10, 2, accentColor);
    }
  }

  // 15. FAROLEIRO (Casaco amarelo-mostarda, boné de capitão e lanterna sinalizadora)
  private paintFaroleiro(
    ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D,
    coatColor: string,
    facing: 'DOWN' | 'UP' | 'RIGHT',
    frame: number
  ): void {
    const swing = frame === 1 ? -1 : 0;

    // Botas impermeáveis de marinheiro
    p(ctx, 6, 20, 3, 3, OUTLINE);
    p(ctx, 7, 21, 1, 1, '#1e293b');
    p(ctx, 11, 20, 3, 3, OUTLINE);
    p(ctx, 12, 21, 1, 1, '#1e293b');

    // Casaco impermeável amarelo-mostarda (#eab308 / #ca8a04) + cinto azul-marinho
    p(ctx, 5, 13, 10, 8, OUTLINE);
    p(ctx, 6, 14, 8, 6, coatColor);
    p(ctx, 7, 14, 6, 5, '#facc15');
    p(ctx, 6, 17, 8, 1, '#1e3a8a'); // cinto naval
    p(ctx, 9, 17, 2, 1, '#ffffff');

    // Lanterna sinalizadora dourada segurada na mão direita
    p(ctx, 15, 12 + swing, 4, 6, OUTLINE);
    p(ctx, 16, 13 + swing, 2, 4, frame === 1 ? '#fef08a' : '#fde047');
    p(ctx, 16, 12 + swing, 2, 1, '#334155');
    p(ctx, 16, 17 + swing, 2, 1, '#334155');

    // Cabeça + Barba marinheira + Boné de capitão azul-marinho com âncora dourada
    p(ctx, 5, 5, 10, 8, OUTLINE);
    p(ctx, 6, 6, 8, 6, '#fde68a');

    // Boné de capitão (#0f172a / #1e3a8a + pala preta)
    p(ctx, 4, 3, 12, 3, OUTLINE);
    p(ctx, 5, 2, 10, 3, '#1e3a8a');
    p(ctx, 6, 3, 8, 1, '#3b82f6');
    p(ctx, 9, 2, 2, 1, '#facc15'); // brasão dourado
    p(ctx, 4, 5, 12, 1, '#0f172a'); // aba/pala do boné

    if (facing === 'DOWN') {
      p(ctx, 7, 8, 2, 2, OUTLINE);
      p(ctx, 11, 8, 2, 2, OUTLINE);
      p(ctx, 7, 11, 6, 2, '#f8fafc'); // barba clara de faroleiro
    } else if (facing === 'RIGHT') {
      p(ctx, 11, 8, 2, 2, OUTLINE);
      p(ctx, 10, 11, 4, 2, '#f8fafc');
    } else {
      p(ctx, 6, 6, 8, 6, '#475569');
    }
  }
}
