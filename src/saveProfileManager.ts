/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  AccessibilitySettings,
  AchievementTier,
  AtmosphereMode,
  AudioSettings,
  BiomeId,
  BiomeType,
  BiomeZone,
  ChampionScrollId,
  ConceptCategoryId,
  ConceptMistakeRecord,
  ConceptStatsMap,
  ControlsSettings,
  GameSettings,
  PerformanceMode,
  ProfileSlotId,
  ProfileSlotSummary,
  TeamId,
  TextSpeedMode,
  TimeAttackStats,
  TouchControlsMode,
  UnlockedAchievementsMap,
} from './types';
import { getAchievementById } from './achievementsSystem';
import { INITIAL_CHESTS } from './data';
import { ISLAND_VILLAGERS } from './islandVillagers';

export const SAVE_STORAGE_KEY = 'fraction_champions_save';
export const PROFILES_STORAGE_KEY = 'gato_fracao_profiles_v1';
export const EXPORT_FORMAT_TAG = 'GATO_FRACAO_SAVE_V1';

export const PROFILE_SLOT_IDS: readonly ProfileSlotId[] = ['slot_1', 'slot_2', 'slot_3'];

export const DEFAULT_SLOT_NAMES: Record<ProfileSlotId, string> = {
  slot_1: 'Perfil 1',
  slot_2: 'Perfil 2',
  slot_3: 'Perfil 3',
};

export interface PlayerSafePos {
  x: number;
  y: number;
  biome: string;
}

export interface GameState {
  selectedTeam: 'BLUE' | 'RED' | 'YELLOW' | 'GREEN' | null;
  scrolls: string[];
  trophies: string[];
  playerPos: PlayerSafePos;
  freeRoamUnlocked: boolean;
  conceptStats: ConceptStatsMap;
  visitedBiomes: BiomeId[];
  unlockedAchievements: UnlockedAchievementsMap;
  settings: GameSettings;
  tutorialCompleted: boolean;
  tutorialStep: number;
  labExperimentsCount: number;
  timeAttackStats: TimeAttackStats;
}

export interface PersistedAdventureSession {
  inProgressQuests: string[];
  openedChestIds: number[];
  potionsCount: number;
  solvedFractionsCount: number;
  correctAnswersCount: number;
  totalAttemptsCount: number;
  playerHp: number;
  playerLevel: number;
  masteryXp: number;
  challengeStreak: number;
  fastAnswerStreak: number;
  performanceMode: PerformanceMode;
}

export interface StoredSavePayload extends GameState {
  session?: Partial<PersistedAdventureSession>;
  version?: number;
  updatedAt?: string;
}

export interface ProfileSlotRecord {
  slotId: ProfileSlotId;
  playerName: string;
  payload: StoredSavePayload;
  updatedAt: string | null;
}

export interface MultiProfileStore {
  version: 1;
  activeSlotId: ProfileSlotId;
  slots: Record<ProfileSlotId, ProfileSlotRecord>;
}

export interface ExportedSaveEnvelope {
  format: typeof EXPORT_FORMAT_TAG;
  version: 1;
  exportedAt: string;
  slotId: ProfileSlotId;
  playerName: string;
  payload: StoredSavePayload;
}

export interface ChampionScrollSpec {
  id: ChampionScrollId;
  biome: BiomeType;
  championName: string;
  sport: string;
  title: string;
  biomeLabel: string;
  accentColor: string;
  glowColor: string;
  hint: string;
}

export const CHAMPION_SCROLLS: readonly ChampionScrollSpec[] = [
  {
    id: 'tengu',
    biome: 'BAMBU',
    championName: 'Tengu',
    sport: 'Tênis de Mesa',
    title: 'Pergaminho do Vento',
    biomeLabel: 'Floresta de Bambu',
    accentColor: '#10b981',
    glowColor: 'rgba(16, 185, 129, 0.55)',
    hint: 'Vença Tengu na Floresta de Bambu (Noroeste) simplificando frações.',
  },
  {
    id: 'tanuki',
    biome: 'CIDADE_SKATE',
    championName: 'Tanuki',
    sport: 'Skate Street',
    title: 'Pergaminho do Giro 360°',
    biomeLabel: 'Cidade Tanooki',
    accentColor: '#a855f7',
    glowColor: 'rgba(168, 85, 247, 0.55)',
    hint: 'Vença Tanuki na Cidade Tanooki (Leste) convertendo ângulos em frações.',
  },
  {
    id: 'fukuro',
    biome: 'NEVE',
    championName: 'Fukuro',
    sport: 'Escalada',
    title: 'Pergaminho da Montanha',
    biomeLabel: 'Montanha Nevada',
    accentColor: '#38bdf8',
    glowColor: 'rgba(56, 189, 248, 0.55)',
    hint: 'Vença Fukuro na Montanha Nevada (Norte) calculando frações restantes.',
  },
  {
    id: 'oni',
    biome: 'LAVA',
    championName: 'Irmãos Oni',
    sport: 'Rugby Vulcânico',
    title: 'Pergaminho do Magma',
    biomeLabel: 'Campo de Lava',
    accentColor: '#ef4444',
    glowColor: 'rgba(239, 68, 68, 0.6)',
    hint: 'Vença os Irmãos Oni no Campo de Lava (Nordeste) com multiplicação e divisão.',
  },
  {
    id: 'otohime',
    biome: 'PALACIO_AGUA',
    championName: 'Otohime',
    sport: 'Nado Artístico',
    title: 'Pergaminho da Maré Real',
    biomeLabel: 'Palácio Subaquático',
    accentColor: '#3b82f6',
    glowColor: 'rgba(59, 130, 246, 0.55)',
    hint: 'Vença Otohime no Palácio Subaquático (Sudeste) com frações decimais, % e ritmo aquático.',
  },
  {
    id: 'yoichi',
    biome: 'LAGO_LOTUS',
    championName: 'Yoichi',
    sport: 'Arquearia',
    title: 'Pergaminho da Mira Certeira',
    biomeLabel: 'Lago de Lótus',
    accentColor: '#14b8a6',
    glowColor: 'rgba(20, 184, 166, 0.55)',
    hint: 'Vença Yoichi na Praia do Arqueiro / Lago de Lótus (Oeste) acertando razões, escalas e probabilidade no Leque Dourado.',
  },
  {
    id: 'kijimuna',
    biome: 'DESERTO',
    championName: 'Kijimuna',
    sport: 'Maratona Final',
    title: 'Pergaminho da Resistência',
    biomeLabel: 'Costa Tropical',
    accentColor: '#f59e0b',
    glowColor: 'rgba(245, 158, 11, 0.55)',
    hint: 'Vença a Maratona Final dos Kijimuna na Costa Tropical (Sul) com expressões, problemas multi-etapas e sprint!',
  },
] as const;

export interface ConceptCategorySpec {
  id: ConceptCategoryId;
  title: string;
  shortTitle: string;
  biome: BiomeType;
  biomeLabel: string;
  accentColor: string;
  description: string;
}

export const CONCEPT_CATEGORY_SPECS: readonly ConceptCategorySpec[] = [
  {
    id: 'part_whole_equiv',
    title: 'Representação, Equivalência e Comparação',
    shortTitle: 'Equivalência & Comparação',
    biome: 'BAMBU',
    biomeLabel: 'Floresta de Bambu',
    accentColor: '#10b981',
    description: 'Partes do todo, barras proporcionais, equivalência e comparação (>, =, <).',
  },
  {
    id: 'improper_simplification',
    title: 'Frações Impróprias, Números Mistos e Simplificação',
    shortTitle: 'Impróprias & Simplificação',
    biome: 'CIDADE_SKATE',
    biomeLabel: 'Cidade Tanooki',
    accentColor: '#a855f7',
    description: 'Conversão entre frações impróprias, números mistos, reta numérica e simplificação.',
  },
  {
    id: 'add_sub_diff_denom',
    title: 'Adição e Subtração com Denominadores Diferentes',
    shortTitle: 'Adição & Subtração',
    biome: 'NEVE',
    biomeLabel: 'Montanha Nevada',
    accentColor: '#38bdf8',
    description: 'MMC, frações equivalentes e operações de adição/subtração com bases diferentes.',
  },
  {
    id: 'mul_div_fractions',
    title: 'Multiplicação e Divisão de Frações',
    shortTitle: 'Multiplicação & Divisão',
    biome: 'LAVA',
    biomeLabel: 'Campo de Lava',
    accentColor: '#ef4444',
    description: 'Modelos de área, adições repetidas e medição por divisão de frações.',
  },
  {
    id: 'decimals_percentages',
    title: 'Frações Decimais, Percentagens e Ordenação',
    shortTitle: 'Decimais & Percentagens',
    biome: 'PALACIO_AGUA',
    biomeLabel: 'Lago de Lótus',
    accentColor: '#3b82f6',
    description: 'Décimos, centésimos na grelha 10×10, notação decimal, percentagens e ordenação.',
  },
  {
    id: 'ratios_probability',
    title: 'Razões, Escalas e Probabilidade',
    shortTitle: 'Razões & Probabilidade',
    biome: 'LAGO_LOTUS',
    biomeLabel: 'Praia do Arqueiro',
    accentColor: '#14b8a6',
    description: 'Razões proporcionais, escalas náuticas e probabilidade fracionária.',
  },
  {
    id: 'expressions_word_problems',
    title: 'Expressões Numéricas e Problemas Multi-Etapas',
    shortTitle: 'Expressões & Problemas',
    biome: 'DESERTO',
    biomeLabel: 'Costa Tropical',
    accentColor: '#f59e0b',
    description: 'Ordem das operações, modelos de barra (Bar Model), compassos e problemas mistos.',
  },
] as const;

export const CONCEPT_CATEGORY_IDS: readonly ConceptCategoryId[] = CONCEPT_CATEGORY_SPECS.map(
  (c) => c.id
);

export interface WorldBiomeSpec {
  id: BiomeId;
  name: string;
  compass: string;
  biomeType: BiomeType;
  spawnTile: { x: number; y: number };
  mathTheme: string;
  scrollId: ChampionScrollId | null;
  accentColor: string;
  mapPos: { x: number; y: number };
  description: string;
}

export const WORLD_BIOME_SPECS: readonly WorldBiomeSpec[] = [
  {
    id: 'PRACA_CENTRAL',
    name: 'Praça Central',
    compass: 'Centro',
    biomeType: 'VILA',
    spawnTile: { x: 60, y: 45 },
    mathTheme: 'Santuário dos 7 Pergaminhos e Fundamentos',
    scrollId: null,
    accentColor: '#facc15',
    mapPos: { x: 0.5, y: 0.5 },
    description: 'Coração da ilha onde ficam as 4 equipas e o Santuário dos 7 Pergaminhos.',
  },
  {
    id: 'FLORESTA_DE_BAMBU',
    name: 'Floresta de Bambu',
    compass: 'Noroeste',
    biomeType: 'BAMBU',
    spawnTile: { x: 22, y: 24 },
    mathTheme: 'Representação, Equivalência e Comparação',
    scrollId: 'tengu',
    accentColor: '#10b981',
    mapPos: { x: 0.23, y: 0.25 },
    description: 'Dojo verde-esmeralda onde Tengu domina a simplificação no Ping Pong.',
  },
  {
    id: 'CIDADE_TANOOKI',
    name: 'Cidade Tanooki',
    compass: 'Norte / Leste',
    biomeType: 'CIDADE_SKATE',
    spawnTile: { x: 95, y: 58 },
    mathTheme: 'Frações Impróprias, Números Mistos e Simplificação',
    scrollId: 'tanuki',
    accentColor: '#a855f7',
    mapPos: { x: 0.53, y: 0.19 },
    description: 'Distrito de telhados tradicionais, lanternas e rampas de skate do Tanuki.',
  },
  {
    id: 'MONTANHA_NEVADA',
    name: 'Montanha Nevada',
    compass: 'Nordeste',
    biomeType: 'NEVE',
    spawnTile: { x: 60, y: 18 },
    mathTheme: 'Adição e Subtração com Denominadores Diferentes',
    scrollId: 'fukuro',
    accentColor: '#38bdf8',
    mapPos: { x: 0.77, y: 0.25 },
    description: 'Pico branco e azul-gelo onde Fukuro lidera os desafios de escalada.',
  },
  {
    id: 'LAGO_DE_LOTUS',
    name: 'Lago de Lótus',
    compass: 'Leste',
    biomeType: 'LAGO_LOTUS',
    spawnTile: { x: 24, y: 65 },
    mathTheme: 'Frações Decimais, Percentagens e Ordenação',
    scrollId: 'otohime',
    accentColor: '#06b6d4',
    mapPos: { x: 0.81, y: 0.52 },
    description: 'Águas turquesa, nenúfares e pontes ligadas às correntes da Princesa Otohime.',
  },
  {
    id: 'COSTA_TROPICAL',
    name: 'Costa Tropical',
    compass: 'Sul',
    biomeType: 'DESERTO',
    spawnTile: { x: 62, y: 81 },
    mathTheme: 'Expressões Numéricas e Problemas Multi-Etapas',
    scrollId: 'kijimuna',
    accentColor: '#f59e0b',
    mapPos: { x: 0.53, y: 0.81 },
    description: 'Trilha da Maratona de 42 km com a Baniana Sagrada e o Farol Costeiro.',
  },
  {
    id: 'CAMPO_DE_LAVA',
    name: 'Campo de Lava',
    compass: 'Sudoeste',
    biomeType: 'LAVA',
    spawnTile: { x: 95, y: 20 },
    mathTheme: 'Multiplicação e Divisão de Frações',
    scrollId: 'oni',
    accentColor: '#ef4444',
    mapPos: { x: 0.25, y: 0.77 },
    description: 'Cratera vulcânica e obsidiana onde os Irmãos Oni disputam Rugby.',
  },
  {
    id: 'PRAIA_DO_ARQUEIRO',
    name: 'Praia do Arqueiro',
    compass: 'Oeste',
    biomeType: 'LAGO_LOTUS',
    spawnTile: { x: 18, y: 46 },
    mathTheme: 'Razões, Escalas e Probabilidade',
    scrollId: 'yoichi',
    accentColor: '#14b8a6',
    mapPos: { x: 0.18, y: 0.51 },
    description: 'Areia dourada, estaleiro de barcos wasen e o torneio de arco do Yoichi.',
  },
] as const;

export const WORLD_BIOME_IDS: readonly BiomeId[] = WORLD_BIOME_SPECS.map((b) => b.id);
export const VALID_BIOME_IDS = new Set<string>(WORLD_BIOME_IDS);

export function getWorldBiomeSpec(biomeId: BiomeId): WorldBiomeSpec {
  return WORLD_BIOME_SPECS.find((b) => b.id === biomeId) ?? WORLD_BIOME_SPECS[0];
}

export const DEFAULT_SAFE_PLAYER_POS: PlayerSafePos = {
  x: 60 * 48,
  y: 45 * 48,
  biome: 'VILA',
};

export const DEFAULT_AUDIO_SETTINGS: AudioSettings = {
  muted: false,
  masterVolume: 85,
  sfxVolume: 90,
  musicVolume: 70,
};

export const DEFAULT_ACCESSIBILITY_SETTINGS: AccessibilitySettings = {
  reducedMotion: false,
  highContrastUI: false,
  largeText: false,
  showControlHints: true,
  atmosphereMode: 'DYNAMIC',
  textSpeed: 'normal',
};

export const DEFAULT_CONTROLS_SETTINGS: ControlsSettings = {
  touchControlsMode: 'auto',
};

export function createDefaultGameSettings(): GameSettings {
  return {
    audio: { ...DEFAULT_AUDIO_SETTINGS },
    accessibility: { ...DEFAULT_ACCESSIBILITY_SETTINGS },
    controls: { ...DEFAULT_CONTROLS_SETTINGS },
  };
}

const VALID_TEAM_IDS = new Set<TeamId>(['BLUE', 'RED', 'YELLOW', 'GREEN']);
const VALID_SCROLL_IDS = new Set<string>(CHAMPION_SCROLLS.map((s) => s.id));
const VALID_TROPHY_QUEST_IDS = new Set<string>(ISLAND_VILLAGERS.map((v) => v.questId));
const VALID_CHEST_IDS = new Set<number>(INITIAL_CHESTS.map((c) => c.id));
const VALID_BIOMES = new Set<string>([
  'VILA',
  'NEVE',
  'BAMBU',
  'DESERTO',
  'LAVA',
  'LAGO_LOTUS',
  'PALACIO_AGUA',
  'CIDADE_SKATE',
]);

export function resolveScrollId(idOrBiome: string): ChampionScrollId | null {
  const normalized = idOrBiome.trim();
  const byId = CHAMPION_SCROLLS.find((s) => s.id === normalized.toLowerCase());
  if (byId) return byId.id;
  const byBiome = CHAMPION_SCROLLS.find((s) => s.biome === normalized.toUpperCase());
  if (byBiome) return byBiome.id;
  return null;
}

export function resolveBiomeIdFromZoneAndCoords(
  zone?: BiomeZone,
  tileX?: number,
  tileY?: number
): BiomeId {
  if (
    typeof tileX === 'number' &&
    typeof tileY === 'number' &&
    tileX <= 28 &&
    tileY >= 41 &&
    tileY <= 60
  ) {
    return 'PRAIA_DO_ARQUEIRO';
  }
  switch (zone) {
    case BiomeZone.FLORESTA_BAMBU:
      return 'FLORESTA_DE_BAMBU';
    case BiomeZone.CIDADE_TANOOKI:
      return 'CIDADE_TANOOKI';
    case BiomeZone.MONTANHA_NEVADA:
      return 'MONTANHA_NEVADA';
    case BiomeZone.CAMPO_LAVA:
      return 'CAMPO_DE_LAVA';
    case BiomeZone.PALACIO_SUBAQUATICO:
    case BiomeZone.LAGO_LOTUS:
      return 'LAGO_DE_LOTUS';
    case BiomeZone.BEACH_SUL:
      return 'COSTA_TROPICAL';
    case BiomeZone.HUB_CENTRAL:
    default:
      return 'PRACA_CENTRAL';
  }
}

export function resolveBiomeIdFromLegacyBiome(
  biome?: string,
  tileX?: number,
  tileY?: number
): BiomeId {
  if (
    typeof tileX === 'number' &&
    typeof tileY === 'number' &&
    tileX <= 28 &&
    tileY >= 41 &&
    tileY <= 60
  ) {
    return 'PRAIA_DO_ARQUEIRO';
  }
  switch (biome) {
    case 'BAMBU':
      return 'FLORESTA_DE_BAMBU';
    case 'CIDADE_SKATE':
      return 'CIDADE_TANOOKI';
    case 'NEVE':
      return 'MONTANHA_NEVADA';
    case 'LAVA':
      return 'CAMPO_DE_LAVA';
    case 'PALACIO_AGUA':
    case 'LAGO_LOTUS':
      return 'LAGO_DE_LOTUS';
    case 'DESERTO':
      return 'COSTA_TROPICAL';
    case 'VILA':
    default:
      return 'PRACA_CENTRAL';
  }
}

export function createEmptyConceptStats(): ConceptStatsMap {
  return {
    part_whole_equiv: { attempts: 0, correct: 0, avgTimeMs: 0, lastMistakes: [] },
    improper_simplification: { attempts: 0, correct: 0, avgTimeMs: 0, lastMistakes: [] },
    add_sub_diff_denom: { attempts: 0, correct: 0, avgTimeMs: 0, lastMistakes: [] },
    mul_div_fractions: { attempts: 0, correct: 0, avgTimeMs: 0, lastMistakes: [] },
    decimals_percentages: { attempts: 0, correct: 0, avgTimeMs: 0, lastMistakes: [] },
    ratios_probability: { attempts: 0, correct: 0, avgTimeMs: 0, lastMistakes: [] },
    expressions_word_problems: { attempts: 0, correct: 0, avgTimeMs: 0, lastMistakes: [] },
  };
}

export function createEmptyTimeAttackStats(): TimeAttackStats {
  return {
    bestScore: 0,
    bestCombo: 0,
    totalRuns: 0,
    dailyChallengeLastCompletedDate: null,
    dailyChallengeBestTimeMs: null,
  };
}

export function sanitizeTimeAttackStats(raw: unknown): TimeAttackStats {
  const base = createEmptyTimeAttackStats();
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Record<string, unknown>;
  const bestScore =
    typeof obj.bestScore === 'number' && Number.isFinite(obj.bestScore)
      ? Math.max(0, Math.min(9_999_999, Math.floor(obj.bestScore)))
      : 0;
  const bestCombo =
    typeof obj.bestCombo === 'number' && Number.isFinite(obj.bestCombo)
      ? Math.max(0, Math.min(99_999, Math.floor(obj.bestCombo)))
      : 0;
  const totalRuns =
    typeof obj.totalRuns === 'number' && Number.isFinite(obj.totalRuns)
      ? Math.max(0, Math.min(999_999, Math.floor(obj.totalRuns)))
      : 0;
  const dateRaw = obj.dailyChallengeLastCompletedDate;
  const dailyChallengeLastCompletedDate =
    typeof dateRaw === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateRaw.trim())
      ? dateRaw.trim()
      : null;
  const bestTimeRaw = obj.dailyChallengeBestTimeMs;
  const dailyChallengeBestTimeMs =
    typeof bestTimeRaw === 'number' && Number.isFinite(bestTimeRaw) && bestTimeRaw > 0
      ? Math.max(100, Math.min(3_600_000, Math.round(bestTimeRaw)))
      : null;
  return {
    bestScore,
    bestCombo,
    totalRuns,
    dailyChallengeLastCompletedDate,
    dailyChallengeBestTimeMs,
  };
}

export function createEmptyGameState(settings?: GameSettings): GameState {
  return {
    selectedTeam: null,
    scrolls: [],
    trophies: [],
    playerPos: { ...DEFAULT_SAFE_PLAYER_POS },
    freeRoamUnlocked: false,
    conceptStats: createEmptyConceptStats(),
    visitedBiomes: ['PRACA_CENTRAL'],
    unlockedAchievements: {},
    settings: settings ? sanitizeGameSettings(settings) : createDefaultGameSettings(),
    tutorialCompleted: false,
    tutorialStep: 0,
    labExperimentsCount: 0,
    timeAttackStats: createEmptyTimeAttackStats(),
  };
}

export function createDefaultSession(): PersistedAdventureSession {
  return {
    inProgressQuests: [],
    openedChestIds: [],
    potionsCount: 2,
    solvedFractionsCount: 0,
    correctAnswersCount: 0,
    totalAttemptsCount: 0,
    playerHp: 100,
    playerLevel: 1,
    masteryXp: 0,
    challengeStreak: 0,
    fastAnswerStreak: 0,
    performanceMode: 'BALANCED',
  };
}

export function sanitizeVolumePercent(raw: unknown, fallback: number): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return fallback;
  return Math.max(0, Math.min(100, Math.round(raw)));
}

export function sanitizeAudioSettings(raw: unknown): AudioSettings {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_AUDIO_SETTINGS };
  }
  const obj = raw as Record<string, unknown>;
  return {
    muted: typeof obj.muted === 'boolean' ? obj.muted : DEFAULT_AUDIO_SETTINGS.muted,
    masterVolume: sanitizeVolumePercent(obj.masterVolume, DEFAULT_AUDIO_SETTINGS.masterVolume),
    sfxVolume: sanitizeVolumePercent(obj.sfxVolume, DEFAULT_AUDIO_SETTINGS.sfxVolume),
    musicVolume: sanitizeVolumePercent(obj.musicVolume, DEFAULT_AUDIO_SETTINGS.musicVolume),
  };
}

export function sanitizeAtmosphereMode(raw: unknown): AtmosphereMode {
  if (raw === 'DYNAMIC' || raw === 'DAY' || raw === 'DUSK' || raw === 'NIGHT') {
    return raw;
  }
  return DEFAULT_ACCESSIBILITY_SETTINGS.atmosphereMode;
}

export function sanitizeTextSpeed(raw: unknown): TextSpeedMode {
  if (raw === 'normal' || raw === 'fast' || raw === 'instant') {
    return raw;
  }
  return DEFAULT_ACCESSIBILITY_SETTINGS.textSpeed;
}

export function sanitizeAccessibilitySettings(raw: unknown): AccessibilitySettings {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_ACCESSIBILITY_SETTINGS };
  }
  const obj = raw as Record<string, unknown>;
  return {
    reducedMotion:
      typeof obj.reducedMotion === 'boolean'
        ? obj.reducedMotion
        : DEFAULT_ACCESSIBILITY_SETTINGS.reducedMotion,
    highContrastUI:
      typeof obj.highContrastUI === 'boolean'
        ? obj.highContrastUI
        : DEFAULT_ACCESSIBILITY_SETTINGS.highContrastUI,
    largeText:
      typeof obj.largeText === 'boolean'
        ? obj.largeText
        : DEFAULT_ACCESSIBILITY_SETTINGS.largeText,
    showControlHints:
      typeof obj.showControlHints === 'boolean'
        ? obj.showControlHints
        : DEFAULT_ACCESSIBILITY_SETTINGS.showControlHints,
    atmosphereMode: sanitizeAtmosphereMode(obj.atmosphereMode),
    textSpeed: sanitizeTextSpeed(obj.textSpeed),
  };
}

export function sanitizeControlsSettings(raw: unknown): ControlsSettings {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_CONTROLS_SETTINGS };
  }
  const obj = raw as Record<string, unknown>;
  const mode = obj.touchControlsMode;
  const validMode: TouchControlsMode =
    mode === 'auto' || mode === 'always' || mode === 'hidden'
      ? mode
      : DEFAULT_CONTROLS_SETTINGS.touchControlsMode;
  return {
    touchControlsMode: validMode,
  };
}

export function sanitizeGameSettings(raw: unknown): GameSettings {
  if (!raw || typeof raw !== 'object') {
    return createDefaultGameSettings();
  }
  const obj = raw as Record<string, unknown>;
  return {
    audio: sanitizeAudioSettings(obj.audio),
    accessibility: sanitizeAccessibilitySettings(obj.accessibility),
    controls: sanitizeControlsSettings(obj.controls),
  };
}

export function resolveTrophyQuestId(id: string): string | null {
  if (id === 'sq_aoi_degraus' || id === 'trophy_zen_stone') {
    return 'q_bamboo_woodcutter';
  }
  if (id === 'sq_kiri_brotos' || id === 'trophy_bamboo_spirit') {
    return 'q_bamboo_kodama';
  }
  if (id === 'sq_renji_partitura' || id === 'trophy_bamboo_flute') {
    return 'q_bamboo_tea_master';
  }
  if (id === 'sq_mitsu_giro' || id === 'trophy_matcha_cup') {
    return 'q_tanooki_ramen_chef';
  }
  if (id === 'sq_ren_270' || id === 'trophy_neon_deck') {
    return 'q_tanooki_skater_apprentice';
  }
  if (id === 'sq_pon_adesivo' || id === 'trophy_tanooki_sticker' || id === 'pon_cidade') {
    return 'q_tanooki_neon_artisan';
  }
  if (id === 'sq_yuki_nevasca' || id === 'trophy_frost_crystal' || id === 'yuki_neve') {
    return 'q_mountain_yukionna';
  }
  if (id === 'sq_siku_provisao' || id === 'trophy_ainu_emblem' || id === 'siku_neve') {
    return 'q_mountain_ainu_climber';
  }
  if (VALID_TROPHY_QUEST_IDS.has(id)) return id;
  const byTrophyId = ISLAND_VILLAGERS.find((v) => v.trophyId === id);
  if (byTrophyId) return byTrophyId.questId;
  const byVillagerId = ISLAND_VILLAGERS.find((v) => v.id === id);
  if (byVillagerId) return byVillagerId.questId;
  return null;
}

export function sanitizeSafePlayerPos(raw: unknown): PlayerSafePos {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_SAFE_PLAYER_POS };
  }
  const obj = raw as Record<string, unknown>;
  const x = typeof obj.x === 'number' && Number.isFinite(obj.x) ? obj.x : DEFAULT_SAFE_PLAYER_POS.x;
  const y = typeof obj.y === 'number' && Number.isFinite(obj.y) ? obj.y : DEFAULT_SAFE_PLAYER_POS.y;
  const biome =
    typeof obj.biome === 'string' && VALID_BIOMES.has(obj.biome)
      ? obj.biome
      : DEFAULT_SAFE_PLAYER_POS.biome;

  const clampedX = Math.max(48, Math.min(118 * 48, x));
  const clampedY = Math.max(48, Math.min(88 * 48, y));
  return { x: clampedX, y: clampedY, biome };
}

function sanitizeMistakeRecord(raw: unknown, idx: number): ConceptMistakeRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const question = typeof obj.question === 'string' ? obj.question.trim() : '';
  const chosenAnswer = typeof obj.chosenAnswer === 'string' ? obj.chosenAnswer.trim() : '';
  const correctAnswer = typeof obj.correctAnswer === 'string' ? obj.correctAnswer.trim() : '';
  if (!question || !chosenAnswer || !correctAnswer) return null;

  return {
    id:
      typeof obj.id === 'string' && obj.id.length > 0
        ? obj.id
        : `migrated_err_${idx}_${question.slice(0, 12)}`,
    challengeId: typeof obj.challengeId === 'string' ? obj.challengeId : 'legacy_challenge',
    challengeTitle:
      typeof obj.challengeTitle === 'string' && obj.challengeTitle.trim().length > 0
        ? obj.challengeTitle
        : 'Desafio de Frações',
    biomeLabel:
      typeof obj.biomeLabel === 'string' && obj.biomeLabel.trim().length > 0
        ? obj.biomeLabel
        : 'Ilha das Frações',
    question,
    chosenAnswer,
    correctAnswer,
    explanation:
      typeof obj.explanation === 'string' && obj.explanation.trim().length > 0
        ? obj.explanation
        : 'Compare o numerador (partes consideradas) com o denominador (partes do todo).',
    timestamp:
      typeof obj.timestamp === 'number' && Number.isFinite(obj.timestamp)
        ? obj.timestamp
        : Date.now(),
  };
}

function sanitizeConceptStats(raw: unknown): ConceptStatsMap {
  const base = createEmptyConceptStats();
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Record<string, unknown>;

  for (const id of CONCEPT_CATEGORY_IDS) {
    const entryRaw = obj[id];
    if (!entryRaw || typeof entryRaw !== 'object') continue;
    const entryObj = entryRaw as Record<string, unknown>;
    const attempts =
      typeof entryObj.attempts === 'number' && Number.isFinite(entryObj.attempts)
        ? Math.max(0, Math.floor(entryObj.attempts))
        : 0;
    const correctRaw =
      typeof entryObj.correct === 'number' && Number.isFinite(entryObj.correct)
        ? Math.max(0, Math.floor(entryObj.correct))
        : 0;
    const correct = Math.min(attempts, correctRaw);
    const avgTimeMs =
      typeof entryObj.avgTimeMs === 'number' && Number.isFinite(entryObj.avgTimeMs)
        ? Math.max(0, Math.min(600_000, Math.round(entryObj.avgTimeMs)))
        : 0;

    const lastMistakes: ConceptMistakeRecord[] = [];
    if (Array.isArray(entryObj.lastMistakes)) {
      for (let i = 0; i < entryObj.lastMistakes.length && lastMistakes.length < 5; i++) {
        const sanitized = sanitizeMistakeRecord(entryObj.lastMistakes[i], i);
        if (sanitized) lastMistakes.push(sanitized);
      }
    }

    base[id] = { attempts, correct, avgTimeMs, lastMistakes };
  }

  return base;
}

function sanitizeUnlockedAchievements(raw: unknown): UnlockedAchievementsMap {
  const result: UnlockedAchievementsMap = {};
  if (!raw || typeof raw !== 'object') return result;
  const obj = raw as Record<string, unknown>;

  for (const [id, entryRaw] of Object.entries(obj)) {
    const def = getAchievementById(id);
    if (!def || !entryRaw || typeof entryRaw !== 'object') continue;
    const entryObj = entryRaw as Record<string, unknown>;
    const unlockedAt =
      typeof entryObj.unlockedAt === 'string' && entryObj.unlockedAt.trim().length > 0
        ? entryObj.unlockedAt
        : new Date().toISOString();
    const rawTier = entryObj.tier;
    const tier: AchievementTier =
      rawTier === 'bronze' || rawTier === 'silver' || rawTier === 'gold' ? rawTier : def.tier;
    result[id] = { unlockedAt, tier };
  }

  return result;
}

export function hydrateSavePayload(raw: unknown): {
  gameState: GameState;
  session: PersistedAdventureSession;
  hasExistingSave: boolean;
  updatedAt: string | null;
} {
  if (!raw || typeof raw !== 'object') {
    return {
      gameState: createEmptyGameState(),
      session: createDefaultSession(),
      hasExistingSave: false,
      updatedAt: null,
    };
  }

  const parsed = raw as Partial<StoredSavePayload>;

  const selectedTeam =
    typeof parsed.selectedTeam === 'string' && VALID_TEAM_IDS.has(parsed.selectedTeam as TeamId)
      ? (parsed.selectedTeam as TeamId)
      : null;

  const scrolls: string[] = [];
  if (Array.isArray(parsed.scrolls)) {
    for (const entry of parsed.scrolls) {
      if (typeof entry !== 'string') continue;
      const canonical = resolveScrollId(entry);
      if (canonical && VALID_SCROLL_IDS.has(canonical) && !scrolls.includes(canonical)) {
        scrolls.push(canonical);
        if (scrolls.length >= 7) break;
      }
    }
  }

  const trophies: string[] = [];
  if (Array.isArray(parsed.trophies)) {
    for (const entry of parsed.trophies) {
      if (typeof entry !== 'string') continue;
      const canonical = resolveTrophyQuestId(entry);
      if (canonical && !trophies.includes(canonical)) {
        trophies.push(canonical);
        if (trophies.length >= ISLAND_VILLAGERS.length) break;
      }
    }
  }

  const playerPos = sanitizeSafePlayerPos(parsed.playerPos);
  const rawSession = parsed.session && typeof parsed.session === 'object' ? parsed.session : {};

  const inProgressQuests = Array.isArray(rawSession.inProgressQuests)
    ? Array.from(
        new Set(
          rawSession.inProgressQuests
            .filter((q): q is string => typeof q === 'string')
            .map((q) => resolveTrophyQuestId(q))
            .filter((q): q is string => Boolean(q && !trophies.includes(q)))
        )
      )
    : [];

  const openedChestIds = Array.isArray(rawSession.openedChestIds)
    ? Array.from(
        new Set(
          rawSession.openedChestIds.filter(
            (id): id is number => typeof id === 'number' && VALID_CHEST_IDS.has(id)
          )
        )
      )
    : [];

  const potionsCount =
    typeof rawSession.potionsCount === 'number' && Number.isFinite(rawSession.potionsCount)
      ? Math.max(0, Math.min(99, Math.floor(rawSession.potionsCount)))
      : 2;

  const solvedFractionsCount =
    typeof rawSession.solvedFractionsCount === 'number' &&
    Number.isFinite(rawSession.solvedFractionsCount)
      ? Math.max(0, Math.floor(rawSession.solvedFractionsCount))
      : trophies.length;

  const correctAnswersCount =
    typeof rawSession.correctAnswersCount === 'number' &&
    Number.isFinite(rawSession.correctAnswersCount)
      ? Math.max(0, Math.floor(rawSession.correctAnswersCount))
      : solvedFractionsCount;

  const totalAttemptsCount =
    typeof rawSession.totalAttemptsCount === 'number' &&
    Number.isFinite(rawSession.totalAttemptsCount)
      ? Math.max(correctAnswersCount, Math.floor(rawSession.totalAttemptsCount))
      : correctAnswersCount;

  const playerHp =
    typeof rawSession.playerHp === 'number' && Number.isFinite(rawSession.playerHp)
      ? Math.max(10, Math.min(100, Math.floor(rawSession.playerHp)))
      : 100;

  const playerLevel =
    typeof rawSession.playerLevel === 'number' && Number.isFinite(rawSession.playerLevel)
      ? Math.max(1, Math.min(20, Math.floor(rawSession.playerLevel)))
      : 1 + scrolls.length;

  const masteryXp =
    typeof rawSession.masteryXp === 'number' && Number.isFinite(rawSession.masteryXp)
      ? Math.max(0, Math.min(999_999, Math.floor(rawSession.masteryXp)))
      : 0;

  const challengeStreak =
    typeof rawSession.challengeStreak === 'number' && Number.isFinite(rawSession.challengeStreak)
      ? Math.max(0, Math.min(999, Math.floor(rawSession.challengeStreak)))
      : 0;

  const fastAnswerStreak =
    typeof rawSession.fastAnswerStreak === 'number' && Number.isFinite(rawSession.fastAnswerStreak)
      ? Math.max(0, Math.min(999, Math.floor(rawSession.fastAnswerStreak)))
      : 0;

  const performanceMode: PerformanceMode =
    rawSession.performanceMode === 'PERFORMANCE' ||
    rawSession.performanceMode === 'HIGH' ||
    rawSession.performanceMode === 'BALANCED'
      ? rawSession.performanceMode
      : 'BALANCED';

  const freeRoamUnlocked = Boolean(parsed.freeRoamUnlocked) || scrolls.length >= 7;
  const conceptStats = sanitizeConceptStats(parsed.conceptStats);
  const unlockedAchievements = sanitizeUnlockedAchievements(parsed.unlockedAchievements);
  const settings = sanitizeGameSettings(parsed.settings);
  const hasConceptTelemetry = CONCEPT_CATEGORY_IDS.some((id) => conceptStats[id].attempts > 0);
  const hasAchievements = Object.keys(unlockedAchievements).length > 0;

  const visitedBiomesSet = new Set<BiomeId>(['PRACA_CENTRAL']);
  if (Array.isArray(parsed.visitedBiomes)) {
    for (const entry of parsed.visitedBiomes) {
      if (typeof entry === 'string' && VALID_BIOME_IDS.has(entry)) {
        visitedBiomesSet.add(entry as BiomeId);
      }
    }
  } else {
    const currentTileX = Math.floor(playerPos.x / 48);
    const currentTileY = Math.floor(playerPos.y / 48);
    visitedBiomesSet.add(resolveBiomeIdFromLegacyBiome(playerPos.biome, currentTileX, currentTileY));
    for (const scrollId of scrolls) {
      const spec = WORLD_BIOME_SPECS.find((b) => b.scrollId === scrollId);
      if (spec) visitedBiomesSet.add(spec.id);
    }
  }
  const visitedBiomes = Array.from(visitedBiomesSet);

  const movedFromSpawn =
    Math.hypot(playerPos.x - DEFAULT_SAFE_PLAYER_POS.x, playerPos.y - DEFAULT_SAFE_PLAYER_POS.y) > 48;

  const labExperimentsCount =
    typeof parsed.labExperimentsCount === 'number' && Number.isFinite(parsed.labExperimentsCount)
      ? Math.max(0, Math.min(999_999, Math.floor(parsed.labExperimentsCount)))
      : 0;

  const timeAttackStats = sanitizeTimeAttackStats(parsed.timeAttackStats);
  const hasTimeAttackProgress =
    timeAttackStats.totalRuns > 0 ||
    timeAttackStats.bestScore > 0 ||
    timeAttackStats.bestCombo > 0 ||
    timeAttackStats.dailyChallengeLastCompletedDate !== null;

  const hasMeaningfulProgress =
    selectedTeam !== null ||
    scrolls.length > 0 ||
    trophies.length > 0 ||
    inProgressQuests.length > 0 ||
    openedChestIds.length > 0 ||
    freeRoamUnlocked ||
    hasConceptTelemetry ||
    hasAchievements ||
    masteryXp > 0 ||
    labExperimentsCount > 0 ||
    hasTimeAttackProgress ||
    visitedBiomes.length > 1 ||
    movedFromSpawn;

  // Compatibilidade retroativa: saves antigos sem campo tutorialCompleted já com progresso não devem ser interrompidos
  const tutorialCompleted =
    typeof parsed.tutorialCompleted === 'boolean'
      ? parsed.tutorialCompleted
      : hasMeaningfulProgress;
  const rawTutorialStep =
    typeof parsed.tutorialStep === 'number' && Number.isFinite(parsed.tutorialStep)
      ? Math.max(0, Math.min(5, Math.floor(parsed.tutorialStep)))
      : tutorialCompleted
      ? 5
      : 0;
  const tutorialStep = tutorialCompleted ? 5 : rawTutorialStep;

  const updatedAt =
    typeof parsed.updatedAt === 'string' && parsed.updatedAt.trim().length > 0
      ? parsed.updatedAt
      : null;

  return {
    gameState: {
      selectedTeam,
      scrolls,
      trophies,
      playerPos,
      freeRoamUnlocked,
      conceptStats,
      visitedBiomes,
      unlockedAchievements,
      settings,
      tutorialCompleted,
      tutorialStep,
      labExperimentsCount,
      timeAttackStats,
    },
    session: {
      inProgressQuests,
      openedChestIds,
      potionsCount,
      solvedFractionsCount,
      correctAnswersCount,
      totalAttemptsCount,
      playerHp,
      playerLevel,
      masteryXp,
      challengeStreak,
      fastAnswerStreak,
      performanceMode,
    },
    hasExistingSave: hasMeaningfulProgress,
    updatedAt,
  };
}

export function sanitizePlayerName(rawName: unknown, fallback: string): string {
  if (typeof rawName !== 'string') return fallback;
  const trimmed = rawName.replace(/\s+/g, ' ').trim();
  if (!trimmed) return fallback;
  return trimmed.slice(0, 28);
}

export function buildStoredPayloadFromParts(
  gameState: GameState,
  session: PersistedAdventureSession,
  updatedAt?: string
): StoredSavePayload {
  const safeStep =
    typeof gameState.tutorialStep === 'number' && Number.isFinite(gameState.tutorialStep)
      ? Math.max(0, Math.min(5, Math.floor(gameState.tutorialStep)))
      : 0;
  const tutorialCompleted = Boolean(gameState.tutorialCompleted);
  return {
    selectedTeam: gameState.selectedTeam,
    scrolls: [...gameState.scrolls],
    trophies: [...gameState.trophies],
    playerPos: { ...gameState.playerPos },
    freeRoamUnlocked: gameState.freeRoamUnlocked,
    conceptStats: gameState.conceptStats,
    visitedBiomes: [...gameState.visitedBiomes],
    unlockedAchievements: gameState.unlockedAchievements,
    settings: sanitizeGameSettings(gameState.settings),
    tutorialCompleted,
    tutorialStep: tutorialCompleted ? 5 : safeStep,
    labExperimentsCount:
      typeof gameState.labExperimentsCount === 'number' &&
      Number.isFinite(gameState.labExperimentsCount)
        ? Math.max(0, Math.min(999_999, Math.floor(gameState.labExperimentsCount)))
        : 0,
    timeAttackStats: sanitizeTimeAttackStats(gameState.timeAttackStats),
    session: { ...session },
    version: 5,
    updatedAt: updatedAt ?? new Date().toISOString(),
  };
}

function createEmptyProfileRecord(slotId: ProfileSlotId, settings?: GameSettings): ProfileSlotRecord {
  const emptyState = createEmptyGameState(settings);
  const emptySession = createDefaultSession();
  return {
    slotId,
    playerName: DEFAULT_SLOT_NAMES[slotId],
    payload: {
      ...emptyState,
      session: emptySession,
      version: 4,
    },
    updatedAt: null,
  };
}

export function createDefaultMultiProfileStore(): MultiProfileStore {
  return {
    version: 1,
    activeSlotId: 'slot_1',
    slots: {
      slot_1: createEmptyProfileRecord('slot_1'),
      slot_2: createEmptyProfileRecord('slot_2'),
      slot_3: createEmptyProfileRecord('slot_3'),
    },
  };
}

function getStorageSafe(): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage ?? null;
  } catch {
    return null;
  }
}

export function loadOrInitializeProfileStore(storageOverride?: Storage | null): MultiProfileStore {
  const storage = storageOverride !== undefined ? storageOverride : getStorageSafe();
  const defaults = createDefaultMultiProfileStore();
  if (!storage) return defaults;

  try {
    const rawProfiles = storage.getItem(PROFILES_STORAGE_KEY);
    if (rawProfiles) {
      const parsed = JSON.parse(rawProfiles) as Partial<MultiProfileStore> | null;
      if (parsed && typeof parsed === 'object' && parsed.slots && typeof parsed.slots === 'object') {
        const activeSlotId: ProfileSlotId =
          parsed.activeSlotId && PROFILE_SLOT_IDS.includes(parsed.activeSlotId)
            ? parsed.activeSlotId
            : 'slot_1';

        const hydratedSlots = {} as Record<ProfileSlotId, ProfileSlotRecord>;
        for (const slotId of PROFILE_SLOT_IDS) {
          const rawSlot = (parsed.slots as Record<string, unknown>)[slotId] as
            | Partial<ProfileSlotRecord>
            | undefined;
          const hydrated = hydrateSavePayload(rawSlot?.payload);
          const payload = buildStoredPayloadFromParts(
            hydrated.gameState,
            hydrated.session,
            rawSlot?.updatedAt ?? hydrated.updatedAt ?? undefined
          );
          hydratedSlots[slotId] = {
            slotId,
            playerName: sanitizePlayerName(rawSlot?.playerName, DEFAULT_SLOT_NAMES[slotId]),
            payload,
            updatedAt:
              typeof rawSlot?.updatedAt === 'string' && rawSlot.updatedAt.trim().length > 0
                ? rawSlot.updatedAt
                : hydrated.hasExistingSave
                ? payload.updatedAt ?? null
                : null,
          };
        }

        return {
          version: 1,
          activeSlotId,
          slots: hydratedSlots,
        };
      }
    }

    // Migração automática do save legado único ('fraction_champions_save') para o Perfil 1
    const rawLegacy = storage.getItem(SAVE_STORAGE_KEY);
    if (rawLegacy) {
      const parsedLegacy = JSON.parse(rawLegacy);
      const hydrated = hydrateSavePayload(parsedLegacy);
      const nowIso = hydrated.updatedAt ?? (hydrated.hasExistingSave ? new Date().toISOString() : null);
      defaults.slots.slot_1 = {
        slotId: 'slot_1',
        playerName: DEFAULT_SLOT_NAMES.slot_1,
        payload: buildStoredPayloadFromParts(
          hydrated.gameState,
          hydrated.session,
          nowIso ?? undefined
        ),
        updatedAt: nowIso,
      };
      if (hydrated.hasExistingSave) {
        storage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(defaults));
      }
    }
  } catch {
    return defaults;
  }

  return defaults;
}

export function saveProfileStore(store: MultiProfileStore, storageOverride?: Storage | null): void {
  const storage = storageOverride !== undefined ? storageOverride : getStorageSafe();
  if (!storage) return;
  try {
    storage.setItem(PROFILES_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Falha silenciosa se storage estiver cheio ou bloqueado
  }
}

export function syncLegacyStorageMirror(
  record: ProfileSlotRecord,
  hasMeaningfulProgress: boolean,
  storageOverride?: Storage | null
): void {
  const storage = storageOverride !== undefined ? storageOverride : getStorageSafe();
  if (!storage) return;
  try {
    if (hasMeaningfulProgress || record.updatedAt !== null) {
      storage.setItem(SAVE_STORAGE_KEY, JSON.stringify(record.payload));
    } else {
      storage.removeItem(SAVE_STORAGE_KEY);
    }
  } catch {
    // Ignora erros de quota
  }
}

export function summarizeProfileSlot(record: ProfileSlotRecord): ProfileSlotSummary {
  const hydrated = hydrateSavePayload(record.payload);
  return {
    slotId: record.slotId,
    slotLabel: DEFAULT_SLOT_NAMES[record.slotId],
    playerName: sanitizePlayerName(record.playerName, DEFAULT_SLOT_NAMES[record.slotId]),
    scrollsCount: hydrated.gameState.scrolls.length,
    missionsCount: hydrated.gameState.trophies.length,
    selectedTeam: hydrated.gameState.selectedTeam,
    updatedAt: record.updatedAt,
    hasProgress: hydrated.hasExistingSave,
  };
}

export function listProfileSummaries(store: MultiProfileStore): ProfileSlotSummary[] {
  return PROFILE_SLOT_IDS.map((slotId) => summarizeProfileSlot(store.slots[slotId]));
}

export function persistActiveSlotData(
  store: MultiProfileStore,
  slotId: ProfileSlotId,
  gameState: GameState,
  session: PersistedAdventureSession,
  hasProgressOrSettingsChange: boolean,
  storageOverride?: Storage | null
): MultiProfileStore {
  const existing = store.slots[slotId] ?? createEmptyProfileRecord(slotId);
  const hydratedCheck = hydrateSavePayload({ ...gameState, session });
  const nowIso =
    hydratedCheck.hasExistingSave || hasProgressOrSettingsChange
      ? new Date().toISOString()
      : existing.updatedAt;

  const updatedRecord: ProfileSlotRecord = {
    slotId,
    playerName: existing.playerName,
    payload: buildStoredPayloadFromParts(gameState, session, nowIso ?? undefined),
    updatedAt: nowIso,
  };

  const nextStore: MultiProfileStore = {
    ...store,
    activeSlotId: slotId,
    slots: {
      ...store.slots,
      [slotId]: updatedRecord,
    },
  };

  saveProfileStore(nextStore, storageOverride);
  syncLegacyStorageMirror(updatedRecord, hydratedCheck.hasExistingSave, storageOverride);
  return nextStore;
}

export function renameProfileInStore(
  store: MultiProfileStore,
  slotId: ProfileSlotId,
  newName: string,
  storageOverride?: Storage | null
): MultiProfileStore {
  const existing = store.slots[slotId] ?? createEmptyProfileRecord(slotId);
  const sanitized = sanitizePlayerName(newName, DEFAULT_SLOT_NAMES[slotId]);
  const nextRecord: ProfileSlotRecord = {
    ...existing,
    playerName: sanitized,
    updatedAt: existing.updatedAt ?? new Date().toISOString(),
  };
  const nextStore: MultiProfileStore = {
    ...store,
    slots: {
      ...store.slots,
      [slotId]: nextRecord,
    },
  };
  saveProfileStore(nextStore, storageOverride);
  return nextStore;
}

export function resetProfileInStore(
  store: MultiProfileStore,
  slotId: ProfileSlotId,
  preserveSettings: boolean = true,
  storageOverride?: Storage | null
): MultiProfileStore {
  const existing = store.slots[slotId] ?? createEmptyProfileRecord(slotId);
  const preservedSettings = preserveSettings
    ? sanitizeGameSettings(existing.payload.settings)
    : createDefaultGameSettings();
  const emptyRecord = createEmptyProfileRecord(slotId, preservedSettings);
  emptyRecord.playerName = DEFAULT_SLOT_NAMES[slotId];

  const nextStore: MultiProfileStore = {
    ...store,
    slots: {
      ...store.slots,
      [slotId]: emptyRecord,
    },
  };
  saveProfileStore(nextStore, storageOverride);
  if (store.activeSlotId === slotId) {
    syncLegacyStorageMirror(emptyRecord, false, storageOverride);
  }
  return nextStore;
}

export function exportProfileToJsonString(
  record: ProfileSlotRecord,
  overrideGameState?: GameState,
  overrideSession?: PersistedAdventureSession
): string {
  const payload =
    overrideGameState && overrideSession
      ? buildStoredPayloadFromParts(overrideGameState, overrideSession)
      : record.payload;

  const envelope: ExportedSaveEnvelope = {
    format: EXPORT_FORMAT_TAG,
    version: 1,
    exportedAt: new Date().toISOString(),
    slotId: record.slotId,
    playerName: sanitizePlayerName(record.playerName, DEFAULT_SLOT_NAMES[record.slotId]),
    payload,
  };
  return JSON.stringify(envelope, null, 2);
}

export function triggerProfileJsonDownload(jsonContent: string, playerName: string): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const safeSlug = playerName
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  const datePart = new Date().toISOString().slice(0, 10);
  const fileName = `gato_fracao_${safeSlug || 'perfil'}_${datePart}.json`;

  const blob = new Blob([jsonContent], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export interface ValidatedImportPayload {
  ok: true;
  payload: StoredSavePayload;
  playerName?: string;
}

export interface RejectedImportPayload {
  ok: false;
  error: string;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Validação rigorosa de esquema antes de aplicar qualquer ficheiro importado.
 * Garante que JSON corrompido, arbitrário ou incompatível seja rejeitado sem alterar o estado atual.
 */
export function validateImportedSaveJson(
  rawText: string
): ValidatedImportPayload | RejectedImportPayload {
  if (typeof rawText !== 'string' || rawText.trim().length === 0) {
    return { ok: false, error: 'O ficheiro está vazio.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return {
      ok: false,
      error: 'Formato JSON inválido ou corrompido. Nenhum dado foi alterado.',
    };
  }

  if (!isPlainObject(parsed)) {
    return {
      ok: false,
      error: 'Estrutura de ficheiro inválida (esperado um objeto JSON de progresso).',
    };
  }

  let candidatePayload: unknown = parsed;
  let importedPlayerName: string | undefined;

  if ('format' in parsed || 'payload' in parsed) {
    if (parsed.format !== EXPORT_FORMAT_TAG) {
      return {
        ok: false,
        error: 'Este ficheiro não pertence ao Gato Fração (assinatura incompatível).',
      };
    }
    if (!isPlainObject(parsed.payload)) {
      return {
        ok: false,
        error: 'Ficheiro de backup incompleto: bloco "payload" em falta ou inválido.',
      };
    }
    candidatePayload = parsed.payload;
    if (typeof parsed.playerName === 'string' && parsed.playerName.trim().length > 0) {
      importedPlayerName = sanitizePlayerName(parsed.playerName, 'Perfil');
    }
  }

  if (!isPlainObject(candidatePayload)) {
    return {
      ok: false,
      error: 'Dados de progresso ausentes ou inválidos.',
    };
  }

  // Valida campos essenciais do esquema Gato Fração
  if (!Array.isArray(candidatePayload.scrolls) || !Array.isArray(candidatePayload.trophies)) {
    return {
      ok: false,
      error: 'Esquema incompatível: listas "scrolls" e "trophies" são obrigatórias.',
    };
  }

  if (
    !candidatePayload.scrolls.every((s) => typeof s === 'string') ||
    !candidatePayload.trophies.every((t) => typeof t === 'string')
  ) {
    return {
      ok: false,
      error: 'Esquema inválido: os pergaminhos e troféus devem ser identificadores de texto.',
    };
  }

  if (!isPlainObject(candidatePayload.playerPos)) {
    return {
      ok: false,
      error: 'Esquema incompatível: posição "playerPos" ausente ou inválida.',
    };
  }

  if (
    typeof candidatePayload.playerPos.x !== 'number' ||
    !Number.isFinite(candidatePayload.playerPos.x) ||
    typeof candidatePayload.playerPos.y !== 'number' ||
    !Number.isFinite(candidatePayload.playerPos.y) ||
    typeof candidatePayload.playerPos.biome !== 'string'
  ) {
    return {
      ok: false,
      error: 'Coordenadas de posição inválidas no ficheiro importado.',
    };
  }

  if (
    candidatePayload.selectedTeam !== undefined &&
    candidatePayload.selectedTeam !== null &&
    (typeof candidatePayload.selectedTeam !== 'string' ||
      !VALID_TEAM_IDS.has(candidatePayload.selectedTeam as TeamId))
  ) {
    return {
      ok: false,
      error: 'Equipa selecionada inválida no ficheiro importado.',
    };
  }

  if (
    candidatePayload.conceptStats !== undefined &&
    !isPlainObject(candidatePayload.conceptStats)
  ) {
    return {
      ok: false,
      error: 'Telemetria de conceitos ("conceptStats") corrompida.',
    };
  }

  if (
    candidatePayload.unlockedAchievements !== undefined &&
    !isPlainObject(candidatePayload.unlockedAchievements)
  ) {
    return {
      ok: false,
      error: 'Registo de conquistas ("unlockedAchievements") corrompido.',
    };
  }

  if (candidatePayload.settings !== undefined && !isPlainObject(candidatePayload.settings)) {
    return {
      ok: false,
      error: 'Configurações de áudio/acessibilidade inválidas.',
    };
  }

  if (candidatePayload.session !== undefined && !isPlainObject(candidatePayload.session)) {
    return {
      ok: false,
      error: 'Dados de sessão corrompidos.',
    };
  }

  if (
    candidatePayload.tutorialCompleted !== undefined &&
    typeof candidatePayload.tutorialCompleted !== 'boolean'
  ) {
    return {
      ok: false,
      error: 'Estado de tutorial inválido no ficheiro importado.',
    };
  }

  if (
    candidatePayload.tutorialStep !== undefined &&
    (typeof candidatePayload.tutorialStep !== 'number' ||
      !Number.isFinite(candidatePayload.tutorialStep))
  ) {
    return {
      ok: false,
      error: 'Passo de tutorial inválido no ficheiro importado.',
    };
  }

  if (
    candidatePayload.labExperimentsCount !== undefined &&
    (typeof candidatePayload.labExperimentsCount !== 'number' ||
      !Number.isFinite(candidatePayload.labExperimentsCount) ||
      candidatePayload.labExperimentsCount < 0)
  ) {
    return {
      ok: false,
      error: 'Contagem de experiências do laboratório inválida no ficheiro importado.',
    };
  }

  if (
    candidatePayload.timeAttackStats !== undefined &&
    !isPlainObject(candidatePayload.timeAttackStats)
  ) {
    return {
      ok: false,
      error: 'Estatísticas do Modo Contrarrelógio ("timeAttackStats") inválidas no ficheiro importado.',
    };
  }

  const hydrated = hydrateSavePayload(candidatePayload);
  const sanitizedPayload = buildStoredPayloadFromParts(
    hydrated.gameState,
    hydrated.session,
    new Date().toISOString()
  );

  return {
    ok: true,
    payload: sanitizedPayload,
    playerName: importedPlayerName,
  };
}
