/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type ScreenState = 'MENU' | 'EXPLORACAO' | 'DIALOGO' | 'MINIJOGO' | 'WIN_GAME' | 'HELP';

export type PerformanceMode = 'BALANCED' | 'PERFORMANCE' | 'HIGH';

export type ChampionScrollId =
  | 'tengu'
  | 'fukuro'
  | 'yoichi'
  | 'otohime'
  | 'tanuki'
  | 'kijimuna'
  | 'oni';

export type BiomeType = 'VILA' | 'NEVE' | 'BAMBU' | 'DESERTO' | 'LAVA' | 'LAGO_LOTUS' | 'PALACIO_AGUA' | 'CIDADE_SKATE';

export type BiomeId =
  | 'PRACA_CENTRAL'
  | 'FLORESTA_DE_BAMBU'
  | 'CIDADE_TANOOKI'
  | 'MONTANHA_NEVADA'
  | 'CAMPO_DE_LAVA'
  | 'LAGO_DE_LOTUS'
  | 'PRAIA_DO_ARQUEIRO'
  | 'COSTA_TROPICAL';

export enum BiomeZone {
  HUB_CENTRAL = 'HUB_CENTRAL',
  MONTANHA_NEVADA = 'MONTANHA_NEVADA',
  CAMPO_LAVA = 'CAMPO_LAVA',
  CIDADE_TANOOKI = 'CIDADE_TANOOKI',
  PALACIO_SUBAQUATICO = 'PALACIO_SUBAQUATICO',
  BEACH_SUL = 'BEACH_SUL',
  LAGO_LOTUS = 'LAGO_LOTUS',
  FLORESTA_BAMBU = 'FLORESTA_BAMBU',
}

export enum TileType {
  GRASS = 0,
  WOOD_BRIDGE = 1,
  DEEP_WATER = 2,
  MOUNTAIN_WALL = 3,
  STONE_PATH = 4,
  DIRT_PATH = 5,
  SHALLOW_WATER = 6,
  BEACH_SAND = 7,
  LAVA = 8,
  FROST_GRASS = 9,
  SNOW = 10,
  DIRT_DARK = 11,
  VOLCANIC_ROCK = 12,
  BAMBOO_FLOOR = 13,
  COBBLESTONE = 14,
}

export interface Player {
  x: number;
  y: number;
  width: number;
  height: number;
  speed: number;
  hp: number;
  maxHp: number;
  level: number;
  cristais: number;
  andando: boolean;
  direcao: 'up' | 'down' | 'left' | 'right';
  timerPasso: number;
  timerAnimacao: number;
}

export type TeamId = 'BLUE' | 'RED' | 'YELLOW' | 'GREEN';

export type VillagerArchetype =
  | 'KODAMA'
  | 'KITSUNE_JOVEM'
  | 'TANUKI_APRENDIZ'
  | 'ALDEAO_QUIMONO'
  | 'YUKI_EXPLORER'
  | 'KITSUNE_FERREIRO'
  | 'KAPPA_PESCADOR'
  | 'CRIATURA_COSTEIRA'
  | 'SAMURAI_ARQUEIRO'
  | 'ARTESAO_NAVAL'
  | 'AMA_MERGULHADORA'
  | 'KIJIMUNA_CORREDOR'
  | 'BOTANICA_SELVA'
  | 'KIJIMUNA_TAIKO'
  | 'FAROLEIRO';

export type FacingDirection = 'DOWN' | 'LEFT' | 'RIGHT' | 'UP';

export type SideQuestState = 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED';

export type VillagerQuestType = 'FRACTION_QUIZ' | 'DELIVERY';

export interface VillagerFractionChallenge {
  question: string;
  alternatives: string[];
  correctIndex: number;
  explanation: string;
}

export interface VillagerDeliverySpec {
  itemId: string;
  itemName: string;
  targetVillagerId: string;
  targetVillagerName: string;
  targetBiomeLabel: string;
}

export interface VillagerDefinition {
  id: string;
  name: string;
  title: string;
  archetype: VillagerArchetype;
  variantKey: string;
  variantColor: string;
  biome: BiomeType;
  biomeLabel: string;
  tileX: number;
  tileY: number;
  defaultFacing: FacingDirection;
  questId: string;
  trophyId: string;
  trophyName: string;
  trophyColor: string;
  questType: VillagerQuestType;
  fractionChallenge?: VillagerFractionChallenge;
  deliverySpec?: VillagerDeliverySpec;
  hint: string;
  dialoguePool: {
    notStarted: string[];
    inProgress: string[];
    completed: string[];
  };
}

export type PortraitExpression =
  | 'neutral'
  | 'happy'
  | 'surprised'
  | 'determined'
  | 'thinking';

export type LuckyExpression = PortraitExpression | 'confused';

export type DialogueSpeaker = 'LUCKY' | 'NPC';

export interface DialogueChoice {
  id: string;
  label: string;
  nextLineIndex?: number;
  closeDialogue?: boolean;
  triggerComplete?: boolean;
}

export interface DialogueLineObject {
  speaker: DialogueSpeaker;
  expression?: LuckyExpression;
  speakerName?: string;
  text: string;
  choices?: DialogueChoice[];
}

export type DialogueLine = string | DialogueLineObject;

export type InteractionEntityKind =
  | 'CHAMPION'
  | 'TOTEM'
  | 'LEADER'
  | 'LEADERBOARD'
  | 'VILLAGER'
  | 'SIGNPOST'
  | 'SHRINE_ALTAR'
  | 'SHRINE_GUARDIAN'
  | 'TIME_ATTACK_HOST';

export interface InteractionTarget {
  id: string;
  kind: InteractionEntityKind;
  npc: NPC;
  worldX: number;
  worldY: number;
  promptYOffset: number;
  radius: number;
  actionLabel: string;
}

export interface InteractionPromptState {
  targetId: string;
  kind: InteractionEntityKind;
  entityName: string;
  actionLabel: string;
  screenX: number;
  screenY: number;
}

export interface TimeAttackStats {
  bestScore: number;
  bestCombo: number;
  totalRuns: number;
  dailyChallengeLastCompletedDate: string | null;
  dailyChallengeBestTimeMs: number | null;
}

export interface NPC {
  nome: string;
  x: number;
  y: number;
  color: string;
  mask: string;
  biome: BiomeType;
  dialogue: DialogueLine[];
  teamId?: TeamId;
  isLeaderboard?: boolean;
  isSignpost?: boolean;
  isShrineAltar?: boolean;
  isShrineGuardian?: boolean;
  isTimeAttackHost?: boolean;
  signpostVariant?: 'north' | 'south' | 'east' | 'west' | 'general';
  villagerId?: string;
  questId?: string;
  villagerArchetype?: VillagerArchetype;
  villagerVariantColor?: string;
}

export interface Chest {
  id: number;
  x: number;
  y: number;
  aberto: boolean;
  tipoConteudo: 'pocao';
  quantidade: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  cor: string;
  tamanho: number;
  vidaMax: number;
  vida: number;
  tipo: 'explosao' | 'clima' | 'poeira' | 'estrela' | 'anel';
  oscilacao?: number;
  rotacao?: number;
  vRotacao?: number;
}

export interface Camera {
  x: number;
  y: number;
}

export interface MinigameQuestion {
  question: string;
  alternatives?: string[];
  correctAnswerIdx?: number;
  partesTotais?: number;
  objetivoPintar?: number;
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

export type ConceptCategoryId =
  | 'part_whole_equiv'
  | 'improper_simplification'
  | 'add_sub_diff_denom'
  | 'mul_div_fractions'
  | 'decimals_percentages'
  | 'ratios_probability'
  | 'expressions_word_problems';

export interface ConceptMistakeRecord {
  id: string;
  challengeId: string;
  challengeTitle: string;
  biomeLabel: string;
  question: string;
  chosenAnswer: string;
  correctAnswer: string;
  explanation: string;
  timestamp: number;
}

export interface ConceptStatEntry {
  attempts: number;
  correct: number;
  avgTimeMs: number;
  lastMistakes: ConceptMistakeRecord[];
}

export type ConceptStatsMap = Record<ConceptCategoryId, ConceptStatEntry>;

export type AchievementTier = 'bronze' | 'silver' | 'gold';

export type AchievementCategory = 'EXPLORATION' | 'ACCURACY' | 'SPEED';

export interface UnlockedAchievementRecord {
  unlockedAt: string;
  tier?: AchievementTier;
}

export type UnlockedAchievementsMap = Record<string, UnlockedAchievementRecord>;

export interface AchievementEvaluationContext {
  challengeStreak?: number;
  fastAnswerStreak?: number;
  focusedDrillPerfect?: boolean;
  flawlessBossVictory?: boolean;
}

export type ProfileSlotId = 'slot_1' | 'slot_2' | 'slot_3';

export interface AudioSettings {
  muted: boolean;
  masterVolume: number;
  sfxVolume: number;
  musicVolume: number;
}

export type AtmosphereMode = 'DYNAMIC' | 'DAY' | 'DUSK' | 'NIGHT';

export type TextSpeedMode = 'normal' | 'fast' | 'instant';

export interface AccessibilitySettings {
  reducedMotion: boolean;
  highContrastUI: boolean;
  largeText: boolean;
  showControlHints: boolean;
  atmosphereMode: AtmosphereMode;
  textSpeed: TextSpeedMode;
}

export type TouchControlsMode = 'auto' | 'always' | 'hidden';

export interface ControlsSettings {
  touchControlsMode: TouchControlsMode;
}

export interface GameSettings {
  audio: AudioSettings;
  accessibility: AccessibilitySettings;
  controls: ControlsSettings;
}

export interface ProfileSlotSummary {
  slotId: ProfileSlotId;
  slotLabel: string;
  playerName: string;
  scrollsCount: number;
  missionsCount: number;
  selectedTeam: TeamId | null;
  updatedAt: string | null;
  hasProgress: boolean;
}

export interface ImportProfileResult {
  ok: boolean;
  error?: string;
  playerName?: string;
}
