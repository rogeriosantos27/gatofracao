/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BiomeType } from './types';
import {
  BAMBOO_WOODCUTTER_CHALLENGE,
  BAMBOO_KODAMA_CHALLENGE,
  BAMBOO_TEA_MASTER_CHALLENGE,
} from './questsBambooForest';
import {
  TANOOKI_RAMEN_CHEF_CHALLENGE,
  TANOOKI_SKATER_PONTA_CHALLENGE,
  TANOOKI_NEON_ARTISAN_CHALLENGE,
} from './questsTanookiCity';
import {
  MOUNTAIN_CLIMBER_CHALLENGE,
  MOUNTAIN_YUKIONNA_CHALLENGE,
  MOUNTAIN_ONSEN_CHALLENGE,
} from './questsSnowyMountain';
import {
  LAVA_BLACKSMITH_CHALLENGE,
  LAVA_RUGBY_COACH_CHALLENGE,
  LAVA_ALCHEMIST_CHALLENGE,
} from './questsLavaField';
import {
  LOTUS_KAPPA_FISHER_CHALLENGE,
  LOTUS_PRIESTESS_CHALLENGE,
} from './questsLotusLake';
import {
  BEACH_SAMURAI_ARCHER_CHALLENGE,
  BEACH_BOAT_BUILDER_CHALLENGE,
  BEACH_PEARL_DIVER_CHALLENGE,
} from './questsArcherBeach';
import {
  TROPICAL_KIJIMUNA_RUNNER_CHALLENGE,
  TROPICAL_BANYAN_BOTANIST_CHALLENGE,
  TROPICAL_TAIKO_DRUMMER_CHALLENGE,
  TROPICAL_LIGHTHOUSE_KEEPER_CHALLENGE,
} from './questsTropicalCoast';

export type FractionVisualType =
  | 'circle'
  | 'bar'
  | 'set'
  | 'number_line'
  | 'area_grid'
  | 'division_measure'
  | 'hundredths_grid'
  | 'ratio_bars'
  | 'ship_blueprint'
  | 'probability_basket'
  | 'expression_steps'
  | 'bar_model';
export type FractionAnswerMode = 'options' | 'interactive_bar' | 'comparison' | 'number_line';
export type MissionChallengeKind = 'CHALLENGE' | 'DELIVERY';
export type FractionOptionVisualMode = 'text' | 'bamboo_bar';
export type ComparisonOperator = '>' | '=' | '<';

export interface NumberLineStepSpec {
  maxWhole: number;
  denominator: number;
  targetNumerator: number;
  targetLabel?: string;
  theme?: string;
}

export interface FractionChallengeOption {
  label: string;
  value: number;
  isCorrect: boolean;
  numerator?: number;
  denominator?: number;
}

export interface SecondaryBarSpec {
  numerator: number;
  denominator: number;
  label?: string;
  mysteryNumerator?: boolean;
}

export interface ComparisonFractionSide {
  numerator: number;
  denominator: number;
  label?: string;
  visualType?: FractionVisualType;
  theme?: string;
}

export interface ComparisonStepSpec {
  left: ComparisonFractionSide;
  right: ComparisonFractionSide;
  layout: 'side_by_side' | 'stacked_bars';
  correctOperator: ComparisonOperator;
}

export interface FractionOperationSide {
  numerator: number;
  denominator: number;
  label?: string;
}

export interface FractionOperationSpec {
  operator: '+' | '-';
  left: FractionOperationSide;
  right: FractionOperationSide;
  commonDenominator: number;
}

export type MultiplicationStepSpec =
  | {
      kind: 'repeated_addition';
      multiplier: number;
      unitNumerator: number;
      unitDenominator: number;
      totalNumerator: number;
      totalDenominator: number;
      itemLabel: string;
    }
  | {
      kind: 'area_grid';
      firstNumerator: number;
      firstDenominator: number;
      secondNumerator: number;
      secondDenominator: number;
      widthLabel: string;
      depthLabel: string;
    };

export interface DivisionMeasureStepSpec {
  dividendNumerator: number;
  dividendDenominator: number;
  divisorNumerator: number;
  divisorDenominator: number;
  expectedDoses: number;
  containerLabel: string;
  doseLabel: string;
}

export interface DecimalGridStepSpec {
  numerator: number;
  denominator: number;
  splitTenths?: number;
  splitHundredths?: number;
  hideDecimalUntilSolved?: boolean;
  hidePercentUntilSolved?: boolean;
}

export interface RatioBarsStepSpec {
  mode: 'scale_up' | 'simplify';
  unitKind: 'arrows' | 'resin';
  leftLabel: string;
  rightLabel: string;
  leftColor: string;
  rightColor: string;
  baseLeft: number;
  baseRight: number;
  scaleMultiplier: number;
  simplifiedLeft?: number;
  simplifiedRight?: number;
  revealRightUnitText: string;
}

export interface ShipBlueprintStepSpec {
  mode: 'scale_up' | 'scale_down';
  partKind: 'hull' | 'sail' | 'oar';
  scaleLabel: string;
  scaleNumerator: number;
  scaleDenominator: number;
  modelUnits: number;
  unitValue: number;
  realValue: number;
  scaledValue: number;
  unitSuffix: string;
  modelCaption: string;
  realCaption: string;
  solvedCaption: string;
}

export type PearlColorKind = 'pink' | 'gold' | 'white' | 'ocean' | 'black';

export interface ProbabilityPearlGroup {
  color: PearlColorKind;
  label: string;
  count: number;
  favorable: boolean;
}

export interface ProbabilityBasketStepSpec {
  containerKind: 'tarai_basket' | 'giant_shell' | 'ceremonial_chest';
  containerTitle: string;
  favorableTitle: string;
  totalCount: number;
  favorableCount: number;
  simplifiedNumerator?: number;
  simplifiedDenominator?: number;
  groups: ProbabilityPearlGroup[];
}

export interface ExpressionCoconutTerm {
  label: string;
  numerator: number;
  denominator: number;
  liquidColor: 'cyan' | 'mango';
  caption?: string;
}

export interface ExpressionStepsSpec {
  priorityPosition: 'left' | 'right';
  outerOperator: '+' | '-';
  leftTerm: ExpressionCoconutTerm;
  rightTerm: ExpressionCoconutTerm;
  priorityGroup: {
    expressionText: string;
    innerOperator: '+' | '-' | '×';
    firstTerm: ExpressionCoconutTerm;
    secondTerm: ExpressionCoconutTerm;
    step1ResultLabel: string;
    step1ResultNumerator: number;
    step1ResultDenominator: number;
  };
  step2ExpressionLabel: string;
  finalResultLabel: string;
  finalNumerator: number;
  finalDenominator: number;
}

export interface BarModelStepSpec {
  mode: 'remainder_whole' | 'fraction_of_remainder' | 'two_parts_difference';
  totalValue: number;
  unitLabel: string;
  barTitle: string;
  step1FractionLabel: string;
  step1Numerator: number;
  step1Denominator: number;
  step1UsedValue: number;
  step1Note: string;
  secondaryPartFractionLabel?: string;
  secondaryPartUsedValue?: number;
  secondaryPartNote?: string;
  remainderValue: number;
  step2SubdivideDenominator?: number;
  step2SubdivideNumerator?: number;
  step2Label?: string;
  targetValue: number;
  targetAnswerLabel: string;
}

export interface TaikoDrumBeatSlice {
  label: string;
  numerator: number;
  denominator: number;
  color: 'coral' | 'amber' | 'cyan';
}

export interface TaikoDrumStepSpec {
  mode: 'complete_measure' | 'cadence_sum' | 'compound_beats';
  totalDenominator: number;
  filledNumerator: number;
  missingNumerator: number;
  beatSlices: TaikoDrumBeatSlice[];
  equationText: string;
  hintConversionText: string;
  solvedEquationText: string;
}

export interface LighthouseBeamStepSpec {
  mode: 'fuel_tank' | 'signal_ratio' | 'final_stretch';
  totalValue: number;
  unitLabel: string;
  titleLabel: string;
  tankDenominator: number;
  firstPartNumerator: number;
  firstPartValue: number;
  firstPartLabel: string;
  secondPartNumerator: number;
  secondPartValue: number;
  secondPartLabel: string;
  remainingValue: number;
  targetAnswerLabel: string;
  signalCycleTotal?: number;
  signalCycleFavorable?: number;
  signalLots?: number;
}

export interface FractionChallengeStep {
  stepTitle?: string;
  question: string;
  visualType: FractionVisualType;
  theme: string;
  numerator: number;
  denominator: number;
  simplifiedNumerator?: number;
  simplifiedDenominator?: number;
  answerMode?: FractionAnswerMode;
  optionVisualMode?: FractionOptionVisualMode;
  secondaryVisual?: SecondaryBarSpec;
  comparisonSpec?: ComparisonStepSpec;
  numberLineSpec?: NumberLineStepSpec;
  operationSpec?: FractionOperationSpec;
  multiplicationSpec?: MultiplicationStepSpec;
  divisionSpec?: DivisionMeasureStepSpec;
  decimalGridSpec?: DecimalGridStepSpec;
  ratioSpec?: RatioBarsStepSpec;
  blueprintScaleSpec?: ShipBlueprintStepSpec;
  probabilitySpec?: ProbabilityBasketStepSpec;
  expressionSpec?: ExpressionStepsSpec;
  barModelSpec?: BarModelStepSpec;
  taikoSpec?: TaikoDrumStepSpec;
  lighthouseSpec?: LighthouseBeamStepSpec;
  setTotalItems?: number;
  setItemVariant?: 'stone' | 'crystal' | 'yuzu';
  options: FractionChallengeOption[];
  hint?: string;
  explanation?: string;
}

export interface FractionChallenge {
  id: string;
  villagerId: string;
  villagerName: string;
  biome: BiomeType;
  biomeLabel: string;
  trophyId: string;
  trophyName: string;
  kind: MissionChallengeKind;
  title: string;
  question: string;
  visualType: FractionVisualType;
  theme: string;
  numerator: number;
  denominator: number;
  simplifiedNumerator?: number;
  simplifiedDenominator?: number;
  answerMode: FractionAnswerMode;
  options: FractionChallengeOption[];
  hint?: string;
  explanation?: string;
  comparisonSpec?: ComparisonStepSpec;
  numberLineSpec?: NumberLineStepSpec;
  operationSpec?: FractionOperationSpec;
  multiplicationSpec?: MultiplicationStepSpec;
  divisionSpec?: DivisionMeasureStepSpec;
  decimalGridSpec?: DecimalGridStepSpec;
  ratioSpec?: RatioBarsStepSpec;
  blueprintScaleSpec?: ShipBlueprintStepSpec;
  probabilitySpec?: ProbabilityBasketStepSpec;
  expressionSpec?: ExpressionStepsSpec;
  barModelSpec?: BarModelStepSpec;
  taikoSpec?: TaikoDrumStepSpec;
  lighthouseSpec?: LighthouseBeamStepSpec;
  setTotalItems?: number;
  setItemVariant?: 'stone' | 'crystal' | 'yuzu';
  steps?: FractionChallengeStep[];
}

/**
 * Catálogo Data-Driven em JSON das 29 missões secundárias da ilha:
 * - 19 Desafios Visuais de Frações (abrem no FractionChallengeOverlay)
 * - 10 Missões de Entrega entre Biomas (preservadas no fluxo de encomendas do mapa)
 */
export const FRACTION_CHALLENGES_DATA: FractionChallenge[] = [
  // ======================== 19 ENIGMAS DE FRAÇÕES (CHALLENGE) ========================
  {
    id: 'sq_daiki_cha',
    villagerId: 'daiki_vila',
    villagerName: 'Monge Daiki',
    biome: 'VILA',
    biomeLabel: 'Praça Central',
    trophyId: 'trophy_jade_teapot',
    trophyName: 'Troféu do Bule de Jade',
    kind: 'CHALLENGE',
    title: 'O Chá do Monge Daiki',
    question: 'Preparei um bule inteiro de chá verde (4/4) e já servi 1/4 aos viajantes. Que fração do chá ainda resta no bule?',
    visualType: 'circle',
    theme: 'tea_tart',
    numerator: 3,
    denominator: 4,
    answerMode: 'options',
    options: [
      { label: '3/4', value: 0.75, isCorrect: true, numerator: 3, denominator: 4 },
      { label: '2/3', value: 2 / 3, isCorrect: false, numerator: 2, denominator: 3 },
      { label: '1/2', value: 0.5, isCorrect: false, numerator: 1, denominator: 2 },
      { label: '1/4', value: 0.25, isCorrect: false, numerator: 1, denominator: 4 },
    ],
    hint: 'Um bule completo equivale a 4/4. Ao retirar 1 fatia das 4, quantas fatias restam cheias?',
    explanation: 'Um bule inteiro vale 4/4. Tirando 1/4 servido, restam exatamente 3/4 de chá quentinho!',
  },
  BAMBOO_KODAMA_CHALLENGE,
  BAMBOO_WOODCUTTER_CHALLENGE,
  BAMBOO_TEA_MASTER_CHALLENGE,
  MOUNTAIN_CLIMBER_CHALLENGE,
  MOUNTAIN_YUKIONNA_CHALLENGE,
  MOUNTAIN_ONSEN_CHALLENGE,
  LAVA_BLACKSMITH_CHALLENGE,
  LAVA_RUGBY_COACH_CHALLENGE,
  LAVA_ALCHEMIST_CHALLENGE,
  TANOOKI_RAMEN_CHEF_CHALLENGE,
  TANOOKI_SKATER_PONTA_CHALLENGE,
  TANOOKI_NEON_ARTISAN_CHALLENGE,
  LOTUS_KAPPA_FISHER_CHALLENGE,
  LOTUS_PRIESTESS_CHALLENGE,
  BEACH_SAMURAI_ARCHER_CHALLENGE,
  BEACH_BOAT_BUILDER_CHALLENGE,
  BEACH_PEARL_DIVER_CHALLENGE,
  TROPICAL_KIJIMUNA_RUNNER_CHALLENGE,
  TROPICAL_BANYAN_BOTANIST_CHALLENGE,
  TROPICAL_TAIKO_DRUMMER_CHALLENGE,
  TROPICAL_LIGHTHOUSE_KEEPER_CHALLENGE,
  {
    id: 'sq_kawazu_carpas',
    villagerId: 'kawazu_lago',
    villagerName: 'Pescador Kawazu',
    biome: 'LAGO_LOTUS',
    biomeLabel: 'Lago de Lótus',
    trophyId: 'trophy_golden_koi',
    trophyName: 'Troféu da Carpa Dourada',
    kind: 'CHALLENGE',
    title: 'As Carpas do Pescador Kawazu',
    question: 'De 12 peixes, 3/4 são carpas e apenas 1/3 dessas carpas têm manchas douradas. Qual fração simplificada equivale a 1/3 de 3/4?',
    visualType: 'set',
    theme: 'koi_pond',
    numerator: 3,
    denominator: 12,
    answerMode: 'options',
    options: [
      { label: '1/4', value: 0.25, isCorrect: true, numerator: 1, denominator: 4 },
      { label: '3/7', value: 3 / 7, isCorrect: false, numerator: 3, denominator: 7 },
      { label: '2/3', value: 2 / 3, isCorrect: false, numerator: 2, denominator: 3 },
      { label: '1/3', value: 1 / 3, isCorrect: false, numerator: 1, denominator: 3 },
    ],
    hint: 'Conte quantas carpas douradas há no total de 12 peixes (3/12) e simplifique dividindo em cima e embaixo por 3!',
    explanation: 'Multiplicando (1/3) × (3/4) = 3/12, que simplificando por 3 dá exatamente 1/4!',
  },
  {
    id: 'sq_kani_conchas',
    villagerId: 'kani_praia',
    villagerName: 'Caranguejo Kani',
    biome: 'DESERTO',
    biomeLabel: 'Praia Tropical',
    trophyId: 'trophy_coral_shell',
    trophyName: 'Troféu da Concha Espiral',
    kind: 'CHALLENGE',
    title: 'Os Caranguejos do Kani',
    question: 'Na praia há 7 caranguejos: 2/7 apareceram de manhã e 3/7 chegaram à tarde. Que fração dos caranguejos já está reunida?',
    visualType: 'set',
    theme: 'crab_group',
    numerator: 5,
    denominator: 7,
    answerMode: 'options',
    options: [
      { label: '5/7', value: 5 / 7, isCorrect: true, numerator: 5, denominator: 7 },
      { label: '5/14', value: 5 / 14, isCorrect: false, numerator: 5, denominator: 14 },
      { label: '6/7', value: 6 / 7, isCorrect: false, numerator: 6, denominator: 7 },
      { label: '3/7', value: 3 / 7, isCorrect: false, numerator: 3, denominator: 7 },
    ],
    hint: 'Nunca some os denominadores! Mantenha o total de 7 embaixo e some apenas 2 + 3 em cima.',
    explanation: 'Com o mesmo denominador (7), basta somar os numeradores: 2 + 3 = 5, resultando em 5/7!',
  },

  // ======================== 10 MISSÕES DE ENTREGA (CATALOGADAS EM JSON) ========================
  {
    id: 'sq_hana_sakura',
    villagerId: 'hana_vila',
    villagerName: 'Hana das Sakuras',
    biome: 'VILA',
    biomeLabel: 'Praça Central',
    trophyId: 'trophy_sakura_pressed',
    trophyName: 'Selo da Flor de Cerejeira',
    kind: 'DELIVERY',
    title: 'Entrega de Sakura Prensada',
    question: 'Entregue o Ramo de Sakura Prensado ao Kodama Sora no círculo de pedras antigas da Floresta de Bambu.',
    visualType: 'set',
    theme: 'kodama_stones',
    numerator: 1,
    denominator: 1,
    answerMode: 'options',
    options: [{ label: '1/1', value: 1, isCorrect: true, numerator: 1, denominator: 1 }],
    hint: 'Siga para noroeste rumo à Floresta de Bambu para entregar a encomenda a Sora.',
  },
  {
    id: 'sq_koko_bussola',
    villagerId: 'koko_vila',
    villagerName: 'Koko',
    biome: 'VILA',
    biomeLabel: 'Praça Central',
    trophyId: 'trophy_brass_compass',
    trophyName: 'Troféu da Bússola Dourada',
    kind: 'DELIVERY',
    title: 'A Bússola do Alpinista',
    question: 'Leve a Bússola de Latão Antiga ao Alpinista Nori na Montanha Nevada.',
    visualType: 'circle',
    theme: 'compass_dial',
    numerator: 1,
    denominator: 1,
    answerMode: 'options',
    options: [{ label: '1/1', value: 1, isCorrect: true, numerator: 1, denominator: 1 }],
    hint: 'Suba pela estrada norte passando pelo Portal Torii até o acampamento de Nori.',
  },
  {
    id: 'sq_nori_magnesio',
    villagerId: 'nori_neve',
    villagerName: 'Alpinista Nori',
    biome: 'NEVE',
    biomeLabel: 'Montanha Nevada',
    trophyId: 'trophy_carabiner_gold',
    trophyName: 'Troféu do Mosquetão Alpino',
    kind: 'DELIVERY',
    title: 'Magnésio para o Skatepark',
    question: 'Leve o Saco de Magnésio Extra ao Skater Ponta na Cidade Tanooki.',
    visualType: 'bar',
    theme: 'ice_bar',
    numerator: 1,
    denominator: 1,
    answerMode: 'options',
    options: [{ label: '1/1', value: 1, isCorrect: true, numerator: 1, denominator: 1 }],
    hint: 'Siga para leste até a avenida iluminada da Cidade Tanooki.',
  },
  {
    id: 'sq_kazan_pedra',
    villagerId: 'kazan_lava',
    villagerName: 'Brasinha Kazan',
    biome: 'LAVA',
    biomeLabel: 'Campo de Lava',
    trophyId: 'trophy_glowing_pumice',
    trophyName: 'Troféu da Brasa Eterna',
    kind: 'DELIVERY',
    title: 'Pedra-Pomes para a Casa de Chá',
    question: 'Leve a Pedra-Pomes Luminosa ao Monge Daiki na Praça Central.',
    visualType: 'bar',
    theme: 'lava_ingot',
    numerator: 1,
    denominator: 1,
    answerMode: 'options',
    options: [{ label: '1/1', value: 1, isCorrect: true, numerator: 1, denominator: 1 }],
    hint: 'Volte ao lado oeste da Praça Central onde fica o Monge Daiki.',
  },
  {
    id: 'sq_shizuku_lotus',
    villagerId: 'shizuku_lago',
    villagerName: 'Kappinha Shizuku',
    biome: 'LAGO_LOTUS',
    biomeLabel: 'Lago de Lótus',
    trophyId: 'trophy_lotus_lantern',
    trophyName: 'Troféu da Lótus Cintilante',
    kind: 'DELIVERY',
    title: 'Flor de Lótus para o Cais',
    question: 'Entregue a Flor de Lótus Dourada ao Mensageiro Urashima no Palácio Subaquático.',
    visualType: 'set',
    theme: 'koi_pond',
    numerator: 1,
    denominator: 1,
    answerMode: 'options',
    options: [{ label: '1/1', value: 1, isCorrect: true, numerator: 1, denominator: 1 }],
    hint: 'Vá para sudeste até o Cais de Coral do Palácio Subaquático.',
  },
  {
    id: 'sq_gen_corda',
    villagerId: 'gen_lago',
    villagerName: 'Pescador Gen',
    biome: 'LAGO_LOTUS',
    biomeLabel: 'Lago de Lótus',
    trophyId: 'trophy_silk_bobber',
    trophyName: 'Troféu da Linha de Seda',
    kind: 'DELIVERY',
    title: 'Corda de Seda para a Monja Aoi',
    question: 'Leve a Corda de Seda Encerada ao Lenhador Kenta na Floresta de Bambu.',
    visualType: 'bar',
    theme: 'bamboo',
    numerator: 1,
    denominator: 1,
    answerMode: 'options',
    options: [{ label: '1/1', value: 1, isCorrect: true, numerator: 1, denominator: 1 }],
    hint: 'Suba ao norte até a entrada da ponte da Floresta de Bambu para entregar a corda ao Lenhador Kenta.',
  },
  {
    id: 'sq_kame_mapa',
    villagerId: 'kame_praia',
    villagerName: 'Tartaruga Kame',
    biome: 'DESERTO',
    biomeLabel: 'Praia Tropical',
    trophyId: 'trophy_tide_chart',
    trophyName: 'Troféu da Carta Náutica',
    kind: 'DELIVERY',
    title: 'Mapa de Marés para Kawazu',
    question: 'Entregue o Mapa de Marés Antigo ao Pescador Kawazu no Lago de Lótus.',
    visualType: 'circle',
    theme: 'compass_dial',
    numerator: 1,
    denominator: 1,
    answerMode: 'options',
    options: [{ label: '1/1', value: 1, isCorrect: true, numerator: 1, denominator: 1 }],
    hint: 'Siga para oeste rumo à trilha nordeste do Lago de Lótus.',
  },
  {
    id: 'sq_urashima_perola',
    villagerId: 'urashima_palacio',
    villagerName: 'Mensageiro Urashima',
    biome: 'PALACIO_AGUA',
    biomeLabel: 'Palácio Subaquático',
    trophyId: 'trophy_azure_pearl',
    trophyName: 'Troféu da Pérola Azul',
    kind: 'DELIVERY',
    title: 'Pérola Mensageira para Hana',
    question: 'Entregue a Pérola Mensageira à Hana das Sakuras na Praça Central.',
    visualType: 'set',
    theme: 'crab_group',
    numerator: 1,
    denominator: 1,
    answerMode: 'options',
    options: [{ label: '1/1', value: 1, isCorrect: true, numerator: 1, denominator: 1 }],
    hint: 'Retorne ao centro da ilha e fale com Hana ao sul do medalhão central.',
  },
  {
    id: 'sq_sango_coral',
    villagerId: 'sango_palacio',
    villagerName: 'Eremita Sango',
    biome: 'PALACIO_AGUA',
    biomeLabel: 'Palácio Subaquático',
    trophyId: 'trophy_singing_coral',
    trophyName: 'Troféu do Coral Cantante',
    kind: 'DELIVERY',
    title: 'Coral Cantante para a Forja',
    question: 'Leve o Coral Cantante ao Ferreiro Homura no Campo de Lava.',
    visualType: 'set',
    theme: 'crab_group',
    numerator: 1,
    denominator: 1,
    answerMode: 'options',
    options: [{ label: '1/1', value: 1, isCorrect: true, numerator: 1, denominator: 1 }],
    hint: 'Suba para o nordeste até a estrada sudoeste do Campo de Lava.',
  },
];

const CHALLENGE_BY_QUEST_ID = new Map<string, FractionChallenge>(
  FRACTION_CHALLENGES_DATA.map((c) => [c.id, c])
);

const CHALLENGE_BY_VILLAGER_ID = new Map<string, FractionChallenge>(
  FRACTION_CHALLENGES_DATA.map((c) => [c.villagerId, c])
);

export function getAllChallenges(): readonly FractionChallenge[] {
  return FRACTION_CHALLENGES_DATA;
}

export function getChallengeByQuestId(questId: string): FractionChallenge | undefined {
  return CHALLENGE_BY_QUEST_ID.get(questId);
}

export function getChallengeByVillagerId(villagerId: string): FractionChallenge | undefined {
  return CHALLENGE_BY_VILLAGER_ID.get(villagerId);
}

export function validateChallengeOption(
  challenge: FractionChallenge,
  optionIndex: number,
  stepIndex: number = 0
): boolean {
  const activeOptions = challenge.steps?.[stepIndex]?.options ?? challenge.options;
  const opt = activeOptions[optionIndex];
  return Boolean(opt?.isCorrect);
}

export function validateInteractiveBar(
  challenge: FractionChallenge,
  filledSegments: number,
  stepIndex: number = 0
): boolean {
  const step = challenge.steps?.[stepIndex];
  const denom = step ? step.denominator : challenge.denominator;
  const num = step ? step.numerator : challenge.numerator;
  if (denom <= 0) return false;
  return filledSegments === num;
}

export function validateComparisonAnswer(
  challenge: FractionChallenge,
  operator: ComparisonOperator,
  stepIndex: number = 0
): boolean {
  const spec = challenge.steps?.[stepIndex]?.comparisonSpec ?? challenge.comparisonSpec;
  if (!spec) return false;
  return spec.correctOperator === operator;
}

export function validateNumberLineAnswer(
  challenge: FractionChallenge,
  selectedTick: number | null,
  stepIndex: number = 0
): boolean {
  if (selectedTick === null) return false;
  const spec = challenge.steps?.[stepIndex]?.numberLineSpec ?? challenge.numberLineSpec;
  if (!spec) return false;
  return selectedTick === spec.targetNumerator;
}
