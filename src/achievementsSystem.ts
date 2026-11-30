/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  AchievementCategory,
  AchievementEvaluationContext,
  AchievementTier,
  BiomeId,
  ConceptCategoryId,
  ConceptStatsMap,
  UnlockedAchievementsMap,
} from './types';

export type AchievementIconType =
  | 'scroll'
  | 'compass'
  | 'trophy'
  | 'crown'
  | 'eye'
  | 'steel'
  | 'alchemy'
  | 'lightning'
  | 'rhythm';

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  unlockHint: string;
  category: AchievementCategory;
  tier: AchievementTier;
  iconType: AchievementIconType;
  accentColor: string;
}

export interface AchievementEvaluationState {
  scrolls: readonly string[];
  trophies: readonly string[];
  visitedBiomes: readonly BiomeId[];
  conceptStats: ConceptStatsMap;
  unlockedAchievements: UnlockedAchievementsMap;
}

const SEVEN_ISLAND_BIOMES: readonly BiomeId[] = [
  'FLORESTA_DE_BAMBU',
  'CIDADE_TANOOKI',
  'MONTANHA_NEVADA',
  'CAMPO_DE_LAVA',
  'LAGO_DE_LOTUS',
  'PRAIA_DO_ARQUEIRO',
  'COSTA_TROPICAL',
];

const ALL_CONCEPT_IDS: readonly ConceptCategoryId[] = [
  'part_whole_equiv',
  'improper_simplification',
  'add_sub_diff_denom',
  'mul_div_fractions',
  'decimals_percentages',
  'ratios_probability',
  'expressions_word_problems',
];

export const ACHIEVEMENTS_CATALOG: readonly AchievementDefinition[] = [
  // ================= EXPLORAÇÃO E MISSÕES =================
  {
    id: 'first_step_bamboo',
    title: 'Primeiro Passo na Bambuzal',
    description: 'Concluiu a primeira missão de frações com um habitante da ilha.',
    unlockHint: 'Ajude qualquer habitante da ilha e conquiste o seu 1º troféu.',
    category: 'EXPLORATION',
    tier: 'bronze',
    iconType: 'scroll',
    accentColor: '#10b981',
  },
  {
    id: 'seven_lands_traveler',
    title: 'Viajante das Sete Terras',
    description: 'Explorou todos os 7 biomas da Ilha das Frações.',
    unlockHint: 'Visite todos os 7 biomas ao redor da Praça Central.',
    category: 'EXPLORATION',
    tier: 'silver',
    iconType: 'compass',
    accentColor: '#0ea5e9',
  },
  {
    id: 'guardian_22_legends',
    title: 'Guardião das 22 Lendas',
    description: 'Completou 22 missões secundárias pelos biomas da ilha.',
    unlockHint: 'Conclua 22 missões dos habitantes espalhados pela ilha.',
    category: 'EXPLORATION',
    tier: 'gold',
    iconType: 'trophy',
    accentColor: '#f59e0b',
  },
  {
    id: 'lord_seven_scrolls',
    title: 'Senhor dos Sete Pergaminhos',
    description: 'Derrotou todos os 7 Campeões e reuniu os Pergaminhos Sagrados.',
    unlockHint: 'Conquiste todos os 7 Pergaminhos Sagrados derrotando os Campeões.',
    category: 'EXPLORATION',
    tier: 'gold',
    iconType: 'crown',
    accentColor: '#eab308',
  },

  // ================= PRECISÃO MATEMÁTICA =================
  {
    id: 'clinical_eye',
    title: 'Olho Clínico',
    description: 'Acertou 5 desafios de frações consecutivos sem cometer erros.',
    unlockHint: 'Acerte 5 respostas de frações seguidas sem errar nenhuma.',
    category: 'ACCURACY',
    tier: 'bronze',
    iconType: 'eye',
    accentColor: '#38bdf8',
  },
  {
    id: 'iron_mind',
    title: 'Mente de Aço',
    description: 'Alcançou 90% ou mais de precisão em um conceito com ao menos 10 tentativas.',
    unlockHint: 'Atinja ≥ 90% de precisão com 10+ tentativas em qualquer categoria no Diário.',
    category: 'ACCURACY',
    tier: 'silver',
    iconType: 'steel',
    accentColor: '#a855f7',
  },
  {
    id: 'fraction_alchemist',
    title: 'Alquimista das Frações',
    description: 'Concluiu uma série completa de Treino Focado com 100% de acerto.',
    unlockHint: 'Termine uma série de Treino Focado (5 ou 8 questões) sem nenhum erro.',
    category: 'ACCURACY',
    tier: 'gold',
    iconType: 'alchemy',
    accentColor: '#22c55e',
  },

  // ================= VELOCIDADE / FLUÊNCIA =================
  {
    id: 'island_lightning',
    title: 'Relâmpago da Ilha',
    description: 'Respondeu corretamente em menos de 4 segundos por 3 vezes seguidas.',
    unlockHint: 'Acerte 3 desafios consecutivos em menos de 4 segundos cada.',
    category: 'SPEED',
    tier: 'silver',
    iconType: 'lightning',
    accentColor: '#facc15',
  },
  {
    id: 'flawless_rhythm',
    title: 'Ritmo Impecável',
    description: 'Venceu uma batalha contra um Campeão sem perder energia ou com combo máximo.',
    unlockHint: 'Vença qualquer Boss Battle de Campeão intacto ou atingindo o combo máximo.',
    category: 'SPEED',
    tier: 'gold',
    iconType: 'rhythm',
    accentColor: '#f97316',
  },
];

const ACHIEVEMENT_BY_ID: Record<string, AchievementDefinition> = Object.fromEntries(
  ACHIEVEMENTS_CATALOG.map((def) => [def.id, def])
);

export function getAchievementById(id: string): AchievementDefinition | undefined {
  return ACHIEVEMENT_BY_ID[id];
}

function meetsCondition(
  id: string,
  state: AchievementEvaluationState,
  eventContext?: AchievementEvaluationContext
): boolean {
  switch (id) {
    case 'first_step_bamboo':
      return state.trophies.length >= 1;
    case 'seven_lands_traveler':
      return SEVEN_ISLAND_BIOMES.every((biome) => state.visitedBiomes.includes(biome));
    case 'guardian_22_legends':
      return state.trophies.length >= 22;
    case 'lord_seven_scrolls':
      return state.scrolls.length >= 7;
    case 'clinical_eye':
      return (eventContext?.challengeStreak ?? 0) >= 5;
    case 'iron_mind':
      return ALL_CONCEPT_IDS.some((conceptId) => {
        const entry = state.conceptStats[conceptId];
        if (!entry || entry.attempts < 10) return false;
        return entry.correct / entry.attempts >= 0.9;
      });
    case 'fraction_alchemist':
      return Boolean(eventContext?.focusedDrillPerfect);
    case 'island_lightning':
      return (eventContext?.fastAnswerStreak ?? 0) >= 3;
    case 'flawless_rhythm':
      return Boolean(eventContext?.flawlessBossVictory);
    default:
      return false;
  }
}

/**
 * Avaliador puro e idempotente de conquistas.
 * Mantém conquistas já desbloqueadas intactas e retorna apenas os IDs recém-desbloqueados.
 */
export function evaluateAchievements(
  state: AchievementEvaluationState,
  eventContext?: AchievementEvaluationContext,
  nowIso: string = new Date().toISOString()
): {
  nextUnlocked: UnlockedAchievementsMap;
  newlyUnlockedIds: string[];
} {
  const nextUnlocked: UnlockedAchievementsMap = { ...state.unlockedAchievements };
  const newlyUnlockedIds: string[] = [];

  for (const def of ACHIEVEMENTS_CATALOG) {
    if (nextUnlocked[def.id]) continue;
    if (meetsCondition(def.id, state, eventContext)) {
      nextUnlocked[def.id] = {
        unlockedAt: nowIso,
        tier: def.tier,
      };
      newlyUnlockedIds.push(def.id);
    }
  }

  return { nextUnlocked, newlyUnlockedIds };
}

export function getAchievementProgressText(
  def: AchievementDefinition,
  state: AchievementEvaluationState,
  challengeStreak: number,
  fastAnswerStreak: number
): string {
  if (state.unlockedAchievements[def.id]) {
    return 'Conquistada';
  }

  switch (def.id) {
    case 'first_step_bamboo':
      return `${Math.min(1, state.trophies.length)}/1 missão`;
    case 'seven_lands_traveler': {
      const visitedCount = SEVEN_ISLAND_BIOMES.filter((b) =>
        state.visitedBiomes.includes(b)
      ).length;
      return `${visitedCount}/7 biomas`;
    }
    case 'guardian_22_legends':
      return `${Math.min(22, state.trophies.length)}/22 missões`;
    case 'lord_seven_scrolls':
      return `${Math.min(7, state.scrolls.length)}/7 pergaminhos`;
    case 'clinical_eye':
      return `Sequência atual: ${Math.min(5, challengeStreak)}/5`;
    case 'iron_mind': {
      let bestPct = 0;
      let bestAttempts = 0;
      for (const id of ALL_CONCEPT_IDS) {
        const stat = state.conceptStats[id];
        if (!stat || stat.attempts === 0) continue;
        const pct = Math.round((stat.correct / stat.attempts) * 100);
        if (stat.attempts >= 10 && pct > bestPct) {
          bestPct = pct;
          bestAttempts = stat.attempts;
        } else if (bestAttempts < 10 && stat.attempts > bestAttempts) {
          bestAttempts = stat.attempts;
          bestPct = pct;
        }
      }
      if (bestAttempts === 0) return '0/10 tentativas';
      return bestAttempts >= 10
        ? `Melhor: ${bestPct}% (${bestAttempts} tent.)`
        : `${bestAttempts}/10 tent. (${bestPct}%)`;
    }
    case 'fraction_alchemist':
      return 'Complete 1 série com 100%';
    case 'island_lightning':
      return `Velocidade: ${Math.min(3, fastAnswerStreak)}/3 (< 4s)`;
    case 'flawless_rhythm':
      return 'Vença um Campeão impecavelmente';
    default:
      return 'Pendente';
  }
}
