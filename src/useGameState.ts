/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AccessibilitySettings,
  AchievementEvaluationContext,
  AudioSettings,
  BiomeId,
  BiomeType,
  ChampionScrollId,
  ConceptCategoryId,
  ConceptMistakeRecord,
  ConceptStatsMap,
  ControlsSettings,
  GameSettings,
  ImportProfileResult,
  ProfileSlotId,
  ProfileSlotSummary,
  SideQuestState,
  TeamId,
  TimeAttackStats,
  UnlockedAchievementsMap,
} from './types';
import {
  AchievementDefinition,
  evaluateAchievements,
  getAchievementById,
} from './achievementsSystem';
import { ISLAND_VILLAGERS, getVillagerById } from './islandVillagers';
import {
  PedagogicalReport,
  generateAllLocalSlotReports,
  generatePedagogicalReport,
} from './pedagogicalReportGenerator';
import { Som } from './sound';
import {
  CHAMPION_SCROLLS,
  CONCEPT_CATEGORY_IDS,
  CONCEPT_CATEGORY_SPECS,
  DEFAULT_ACCESSIBILITY_SETTINGS,
  DEFAULT_AUDIO_SETTINGS,
  DEFAULT_CONTROLS_SETTINGS,
  DEFAULT_SAFE_PLAYER_POS,
  DEFAULT_SLOT_NAMES,
  GameState,
  MultiProfileStore,
  PersistedAdventureSession,
  PlayerSafePos,
  PROFILE_SLOT_IDS,
  SAVE_STORAGE_KEY,
  StoredSavePayload,
  VALID_BIOME_IDS,
  WORLD_BIOME_IDS,
  WORLD_BIOME_SPECS,
  buildStoredPayloadFromParts,
  createDefaultGameSettings,
  createDefaultSession,
  createEmptyConceptStats,
  createEmptyGameState,
  createEmptyTimeAttackStats,
  exportProfileToJsonString,
  getWorldBiomeSpec,
  hydrateSavePayload,
  listProfileSummaries,
  loadOrInitializeProfileStore,
  persistActiveSlotData,
  renameProfileInStore,
  resetProfileInStore,
  resolveBiomeIdFromLegacyBiome,
  resolveBiomeIdFromZoneAndCoords,
  resolveScrollId,
  resolveTrophyQuestId,
  sanitizeAccessibilitySettings,
  sanitizeAudioSettings,
  sanitizeControlsSettings,
  sanitizeSafePlayerPos,
  saveProfileStore,
  syncLegacyStorageMirror,
  triggerProfileJsonDownload,
  validateImportedSaveJson,
} from './saveProfileManager';

export {
  CHAMPION_SCROLLS,
  CONCEPT_CATEGORY_IDS,
  CONCEPT_CATEGORY_SPECS,
  DEFAULT_ACCESSIBILITY_SETTINGS,
  DEFAULT_AUDIO_SETTINGS,
  DEFAULT_CONTROLS_SETTINGS,
  DEFAULT_SAFE_PLAYER_POS,
  PROFILE_SLOT_IDS,
  SAVE_STORAGE_KEY,
  WORLD_BIOME_IDS,
  WORLD_BIOME_SPECS,
  createDefaultGameSettings,
  createDefaultSession,
  createEmptyConceptStats,
  createEmptyGameState,
  getWorldBiomeSpec,
  resolveBiomeIdFromLegacyBiome,
  resolveBiomeIdFromZoneAndCoords,
  resolveScrollId,
};

export type {
  ChampionScrollSpec,
  ConceptCategorySpec,
  GameState,
  PersistedAdventureSession,
  PlayerSafePos,
  WorldBiomeSpec,
} from './saveProfileManager';

const CHALLENGE_TO_CONCEPT_MAP: Record<string, ConceptCategoryId> = {
  sq_daiki_cha: 'part_whole_equiv',
  q_bamboo_woodcutter: 'part_whole_equiv',
  q_bamboo_kodama: 'part_whole_equiv',
  q_bamboo_tea_master: 'part_whole_equiv',
  q_tanooki_ramen_chef: 'improper_simplification',
  q_tanooki_skater_apprentice: 'improper_simplification',
  q_tanooki_neon_artisan: 'improper_simplification',
  q_mountain_ainu_climber: 'add_sub_diff_denom',
  q_mountain_yukionna: 'add_sub_diff_denom',
  q_mountain_onsen_guardian: 'add_sub_diff_denom',
  sq_kani_conchas: 'add_sub_diff_denom',
  q_lava_kitsune_blacksmith: 'mul_div_fractions',
  q_lava_rugby_coach: 'mul_div_fractions',
  q_lava_obsidian_alchemist: 'mul_div_fractions',
  sq_kawazu_carpas: 'mul_div_fractions',
  q_lotus_kappa_fisher: 'decimals_percentages',
  q_lotus_priestess: 'decimals_percentages',
  q_beach_samurai_archer: 'ratios_probability',
  q_beach_boat_builder: 'ratios_probability',
  q_beach_pearl_diver: 'ratios_probability',
  q_tropical_kijimuna_runner: 'expressions_word_problems',
  q_tropical_banyan_botanist: 'expressions_word_problems',
  q_tropical_taiko_drummer: 'expressions_word_problems',
  q_tropical_lighthouse_keeper: 'expressions_word_problems',
};

export function resolveConceptForBiome(biome?: BiomeType): ConceptCategoryId {
  switch (biome) {
    case 'BAMBU':
      return 'part_whole_equiv';
    case 'CIDADE_SKATE':
      return 'improper_simplification';
    case 'NEVE':
      return 'add_sub_diff_denom';
    case 'LAVA':
      return 'mul_div_fractions';
    case 'PALACIO_AGUA':
      return 'decimals_percentages';
    case 'LAGO_LOTUS':
      return 'ratios_probability';
    case 'DESERTO':
      return 'expressions_word_problems';
    case 'VILA':
    default:
      return 'part_whole_equiv';
  }
}

export function resolveConceptForChallenge(
  challengeOrQuestId?: string,
  biome?: BiomeType,
  biomeLabel?: string
): ConceptCategoryId {
  if (challengeOrQuestId) {
    const cleanId = challengeOrQuestId.replace(/^train_/, '');
    if (CHALLENGE_TO_CONCEPT_MAP[cleanId]) {
      return CHALLENGE_TO_CONCEPT_MAP[cleanId];
    }
    if (cleanId.startsWith('concept_')) {
      const candidate = cleanId.slice('concept_'.length) as ConceptCategoryId;
      if (CONCEPT_CATEGORY_IDS.includes(candidate)) {
        return candidate;
      }
    }
  }
  if (biomeLabel) {
    const normalized = biomeLabel.toLowerCase();
    if (normalized.includes('praia do arqueiro')) return 'ratios_probability';
    if (normalized.includes('lago de lótus') || normalized.includes('palácio')) {
      return 'decimals_percentages';
    }
    if (normalized.includes('costa tropical') || normalized.includes('praia tropical')) {
      return 'expressions_word_problems';
    }
  }
  return resolveConceptForBiome(biome);
}

export function biomeToScrollId(biome: BiomeType): ChampionScrollId | null {
  return resolveScrollId(biome);
}

export function scrollIdToBiome(idOrBiome: string): BiomeType | null {
  const scrollId = resolveScrollId(idOrBiome);
  if (!scrollId) return null;
  const spec = CHAMPION_SCROLLS.find((s) => s.id === scrollId);
  return spec ? spec.biome : null;
}

export function scrollIdsToBiomes(scrolls: readonly string[]): BiomeType[] {
  const result: BiomeType[] = [];
  for (const id of scrolls) {
    const biome = scrollIdToBiome(id);
    if (biome && !result.includes(biome)) {
      result.push(biome);
    }
  }
  return result;
}

export function getBiomeDisplayName(biome: string): string {
  switch (biome) {
    case 'BAMBU':
      return 'Floresta de Bambu';
    case 'NEVE':
      return 'Montanha Nevada';
    case 'LAGO_LOTUS':
      return 'Lago de Lótus';
    case 'PALACIO_AGUA':
      return 'Palácio Subaquático';
    case 'CIDADE_SKATE':
      return 'Cidade Tanooki';
    case 'DESERTO':
      return 'Praia Tropical';
    case 'LAVA':
      return 'Campo de Lava';
    case 'VILA':
    default:
      return 'Praça Central';
  }
}

export interface RecordConceptAttemptInput {
  conceptId: ConceptCategoryId;
  isCorrect: boolean;
  responseTimeMs?: number;
  mistake?: Omit<ConceptMistakeRecord, 'id' | 'timestamp'>;
}

export interface GameStateContextValue {
  gameState: GameState;
  session: PersistedAdventureSession;
  settings: GameSettings;
  hasExistingSave: boolean;
  activeSlotId: ProfileSlotId;
  activeProfileName: string;
  profileSummaries: ProfileSlotSummary[];
  profileGeneration: number;
  defeatedChampions: BiomeType[];
  unlockedScrolls: string[];
  completedQuests: string[];
  freeRoamUnlocked: boolean;
  conceptStats: ConceptStatsMap;
  visitedBiomes: BiomeId[];
  unlockedAchievements: UnlockedAchievementsMap;
  challengeStreak: number;
  fastAnswerStreak: number;
  pendingAchievementToasts: AchievementDefinition[];
  dismissAchievementToast: (id?: string) => void;
  triggerAchievementCheck: (context?: AchievementEvaluationContext) => string[];
  accuracyPercentage: number;
  pendingChampionReplay: ChampionScrollId | null;
  villagerQuestStates: Record<string, SideQuestState>;
  activeDeliveries: string[];
  tutorialCompleted: boolean;
  tutorialStep: number;
  isTutorialActive: boolean;
  labExperimentsCount: number;
  incrementLabExperiments: () => void;
  timeAttackStats: TimeAttackStats;
  recordTimeAttackRun: (input: {
    mode: 'CLASSIC_60S' | 'DAILY_15';
    score: number;
    maxCombo: number;
    elapsedMs: number;
    completed: boolean;
    dateKey: string;
    isCalmMode?: boolean;
  }) => { isNewBestScore: boolean; isNewDailyBest: boolean };
  setTutorialStep: (step: number) => void;
  completeTutorial: () => boolean;
  skipTutorial: () => void;
  restartTutorial: () => void;
  setTeam: (team: TeamId | null) => void;
  unlockScroll: (idOrBiome: string) => void;
  isChampionDefeated: (idOrBiome: string) => boolean;
  unlockTrophy: (questId: string) => void;
  markQuestInProgress: (questId: string) => void;
  markBiomeVisited: (biomeId: BiomeId) => boolean;
  recordAnswerAttempt: (isCorrect: boolean) => void;
  recordConceptAttempt: (input: RecordConceptAttemptInput) => void;
  awardMasteryXp: (amount: number) => void;
  clearMistakeHistory: () => void;
  unlockFreeRoam: () => void;
  replayChampionChallenge: (championId: string) => void;
  clearPendingChampionReplay: () => void;
  updatePlayerPos: (pos: PlayerSafePos, immediate?: boolean) => void;
  updateSession: (
    updater:
      | Partial<PersistedAdventureSession>
      | ((prev: PersistedAdventureSession) => PersistedAdventureSession)
  ) => void;
  updateAudioSettings: (patch: Partial<AudioSettings>) => void;
  toggleMute: () => boolean;
  updateAccessibilitySettings: (patch: Partial<AccessibilitySettings>) => void;
  updateControlsSettings: (patch: Partial<ControlsSettings>) => void;
  switchProfileSlot: (slotId: ProfileSlotId) => void;
  renameProfileSlot: (slotId: ProfileSlotId, newName: string) => void;
  resetProfileSlot: (slotId: ProfileSlotId) => void;
  exportCurrentProfileJson: (slotId?: ProfileSlotId) => string;
  downloadProfileBackup: (slotId?: ProfileSlotId) => void;
  importProfileJsonToSlot: (rawJson: string, targetSlotId?: ProfileSlotId) => ImportProfileResult;
  generateActivePedagogicalReport: () => PedagogicalReport;
  generateAllProfilesPedagogicalReports: () => PedagogicalReport[];
  clearSave: () => void;
  startNewAdventure: () => void;
}

const GameStateContext = createContext<GameStateContextValue | null>(null);

export const GameStateProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initialStore = useMemo(() => loadOrInitializeProfileStore(), []);
  const initialActiveRecord = initialStore.slots[initialStore.activeSlotId];
  const initialHydration = useMemo(
    () => hydrateSavePayload(initialActiveRecord?.payload),
    [initialActiveRecord]
  );

  const storeRef = useRef<MultiProfileStore>(initialStore);
  const [activeSlotId, setActiveSlotId] = useState<ProfileSlotId>(initialStore.activeSlotId);
  const [profileSummaries, setProfileSummaries] = useState<ProfileSlotSummary[]>(() =>
    listProfileSummaries(initialStore)
  );
  const [profileGeneration, setProfileGeneration] = useState<number>(0);

  const [gameState, setGameState] = useState<GameState>(initialHydration.gameState);
  const [session, setSession] = useState<PersistedAdventureSession>(initialHydration.session);
  const [hasExistingSave, setHasExistingSave] = useState<boolean>(initialHydration.hasExistingSave);
  const [pendingChampionReplay, setPendingChampionReplay] = useState<ChampionScrollId | null>(null);
  const [tutorialReplayRequested, setTutorialReplayRequested] = useState<boolean>(false);
  const [pendingAchievementToasts, setPendingAchievementToasts] = useState<AchievementDefinition[]>(
    []
  );

  const latestPayloadRef = useRef<StoredSavePayload>(
    buildStoredPayloadFromParts(
      initialHydration.gameState,
      initialHydration.session,
      initialHydration.updatedAt ?? undefined
    )
  );
  const saveEnabledRef = useRef<boolean>(initialHydration.hasExistingSave);
  const settingsChangedRef = useRef<boolean>(false);
  const posFlushTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const visitedBiomesRef = useRef<BiomeId[]>(initialHydration.gameState.visitedBiomes);
  const enqueuedToastIdsRef = useRef<Set<string>>(
    new Set(Object.keys(initialHydration.gameState.unlockedAchievements))
  );

  // Sincroniza configurações de áudio com o sintetizador Web Audio API
  useEffect(() => {
    Som.setAudioSettings(gameState.settings.audio);
  }, [gameState.settings.audio]);

  const enqueueAchievementToasts = useCallback((ids: readonly string[]) => {
    if (ids.length === 0) return;
    const defs: AchievementDefinition[] = [];
    for (const id of ids) {
      if (enqueuedToastIdsRef.current.has(id)) continue;
      const def = getAchievementById(id);
      if (def) {
        enqueuedToastIdsRef.current.add(id);
        defs.push(def);
      }
    }
    if (defs.length === 0) return;
    setPendingAchievementToasts((prev) => {
      const existing = new Set(prev.map((d) => d.id));
      const fresh = defs.filter((d) => !existing.has(d.id));
      return fresh.length > 0 ? [...prev, ...fresh] : prev;
    });
  }, []);

  const dismissAchievementToast = useCallback((id?: string) => {
    setPendingAchievementToasts((prev) => {
      if (prev.length === 0) return prev;
      if (!id) return prev.slice(1);
      return prev.filter((item) => item.id !== id);
    });
  }, []);

  const persistActiveStateNow = useCallback(
    (
      slotId: ProfileSlotId,
      stateToPersist: GameState,
      sessionToPersist: PersistedAdventureSession,
      forceSettingsPersist = false
    ) => {
      const nextStore = persistActiveSlotData(
        storeRef.current,
        slotId,
        stateToPersist,
        sessionToPersist,
        forceSettingsPersist
      );
      storeRef.current = nextStore;
      setProfileSummaries(listProfileSummaries(nextStore));
    },
    []
  );

  // Persiste automaticamente estado e sessão do perfil ativo
  useEffect(() => {
    visitedBiomesRef.current = gameState.visitedBiomes;
    latestPayloadRef.current = buildStoredPayloadFromParts(gameState, session);

    const hasConceptTelemetry = CONCEPT_CATEGORY_IDS.some(
      (id) => gameState.conceptStats[id]?.attempts > 0
    );

    const hasAnyProgress =
      gameState.selectedTeam !== null ||
      gameState.scrolls.length > 0 ||
      gameState.trophies.length > 0 ||
      gameState.freeRoamUnlocked ||
      gameState.tutorialCompleted ||
      gameState.tutorialStep > 0 ||
      gameState.labExperimentsCount > 0 ||
      gameState.timeAttackStats.totalRuns > 0 ||
      gameState.timeAttackStats.bestScore > 0 ||
      hasConceptTelemetry ||
      Object.keys(gameState.unlockedAchievements).length > 0 ||
      gameState.visitedBiomes.length > 1 ||
      session.inProgressQuests.length > 0 ||
      session.openedChestIds.length > 0 ||
      session.masteryXp > 0 ||
      Math.hypot(
        gameState.playerPos.x - DEFAULT_SAFE_PLAYER_POS.x,
        gameState.playerPos.y - DEFAULT_SAFE_PLAYER_POS.y
      ) > 48;

    if (hasAnyProgress) {
      saveEnabledRef.current = true;
      setHasExistingSave(true);
    }

    if (saveEnabledRef.current || settingsChangedRef.current) {
      persistActiveStateNow(activeSlotId, gameState, session, settingsChangedRef.current);
      settingsChangedRef.current = false;
    }
  }, [activeSlotId, gameState, session, persistActiveStateNow]);

  // Avaliador reativo idempotente de conquistas
  useEffect(() => {
    const { nextUnlocked, newlyUnlockedIds } = evaluateAchievements(gameState, {
      challengeStreak: session.challengeStreak,
      fastAnswerStreak: session.fastAnswerStreak,
    });
    if (newlyUnlockedIds.length === 0) return;

    saveEnabledRef.current = true;
    setGameState((prev) => {
      let changed = false;
      const merged = { ...prev.unlockedAchievements };
      for (const id of newlyUnlockedIds) {
        if (!merged[id] && nextUnlocked[id]) {
          merged[id] = nextUnlocked[id];
          changed = true;
        }
      }
      return changed ? { ...prev, unlockedAchievements: merged } : prev;
    });
    enqueueAchievementToasts(newlyUnlockedIds);
  }, [
    gameState,
    session.challengeStreak,
    session.fastAnswerStreak,
    enqueueAchievementToasts,
  ]);

  // Garante persistência ao fechar ou ocultar a página
  useEffect(() => {
    const flushOnHide = () => {
      if (saveEnabledRef.current || settingsChangedRef.current) {
        const currentHydrated = hydrateSavePayload(latestPayloadRef.current);
        persistActiveStateNow(
          activeSlotId,
          currentHydrated.gameState,
          currentHydrated.session,
          settingsChangedRef.current
        );
      }
    };
    window.addEventListener('pagehide', flushOnHide);
    window.addEventListener('beforeunload', flushOnHide);
    return () => {
      window.removeEventListener('pagehide', flushOnHide);
      window.removeEventListener('beforeunload', flushOnHide);
      if (posFlushTimerRef.current) {
        clearTimeout(posFlushTimerRef.current);
      }
    };
  }, [activeSlotId, persistActiveStateNow]);

  const setTeam = useCallback((team: TeamId | null) => {
    saveEnabledRef.current = true;
    setGameState((prev) => {
      if (prev.selectedTeam === team) return prev;
      return { ...prev, selectedTeam: team };
    });
  }, []);

  const unlockScroll = useCallback((idOrBiome: string) => {
    const canonical = resolveScrollId(idOrBiome);
    if (!canonical) return;
    saveEnabledRef.current = true;
    setGameState((prev) => {
      if (prev.scrolls.includes(canonical) || prev.scrolls.length >= 7) {
        return prev;
      }
      const nextScrolls = [...prev.scrolls, canonical];
      return {
        ...prev,
        scrolls: nextScrolls,
        freeRoamUnlocked: prev.freeRoamUnlocked || nextScrolls.length >= 7,
      };
    });
  }, []);

  const unlockTrophy = useCallback((questId: string) => {
    const canonical = resolveTrophyQuestId(questId);
    if (!canonical) return;
    saveEnabledRef.current = true;
    setGameState((prev) => {
      if (prev.trophies.includes(canonical) || prev.trophies.length >= ISLAND_VILLAGERS.length) {
        return prev;
      }
      return {
        ...prev,
        trophies: [...prev.trophies, canonical],
      };
    });
    setSession((prev) => {
      if (!prev.inProgressQuests.includes(canonical)) return prev;
      return {
        ...prev,
        inProgressQuests: prev.inProgressQuests.filter((q) => q !== canonical),
      };
    });
  }, []);

  const markQuestInProgress = useCallback((questId: string) => {
    const canonical = resolveTrophyQuestId(questId);
    if (!canonical) return;
    saveEnabledRef.current = true;
    setSession((prev) => {
      if (prev.inProgressQuests.includes(canonical)) return prev;
      return {
        ...prev,
        inProgressQuests: [...prev.inProgressQuests, canonical],
      };
    });
  }, []);

  const markBiomeVisited = useCallback((biomeId: BiomeId): boolean => {
    if (!VALID_BIOME_IDS.has(biomeId)) return false;
    if (visitedBiomesRef.current.includes(biomeId)) return false;
    visitedBiomesRef.current = [...visitedBiomesRef.current, biomeId];
    saveEnabledRef.current = true;
    setGameState((prev) => {
      if (prev.visitedBiomes.includes(biomeId)) return prev;
      return {
        ...prev,
        visitedBiomes: [...prev.visitedBiomes, biomeId],
      };
    });
    return true;
  }, []);

  const recordAnswerAttempt = useCallback((isCorrect: boolean) => {
    saveEnabledRef.current = true;
    setSession((prev) => ({
      ...prev,
      totalAttemptsCount: prev.totalAttemptsCount + 1,
      correctAnswersCount: prev.correctAnswersCount + (isCorrect ? 1 : 0),
    }));
  }, []);

  const recordConceptAttempt = useCallback((input: RecordConceptAttemptInput) => {
    saveEnabledRef.current = true;
    const elapsedMs =
      typeof input.responseTimeMs === 'number' && Number.isFinite(input.responseTimeMs)
        ? Math.max(200, Math.min(180_000, Math.round(input.responseTimeMs)))
        : 0;

    setGameState((prev) => {
      const currentEntry = prev.conceptStats[input.conceptId] ?? {
        attempts: 0,
        correct: 0,
        avgTimeMs: 0,
        lastMistakes: [],
      };
      const nextAttempts = currentEntry.attempts + 1;
      const nextCorrect = currentEntry.correct + (input.isCorrect ? 1 : 0);
      const nextAvgTimeMs =
        elapsedMs > 0
          ? currentEntry.attempts === 0 || currentEntry.avgTimeMs === 0
            ? elapsedMs
            : Math.round(
                (currentEntry.avgTimeMs * currentEntry.attempts + elapsedMs) / nextAttempts
              )
          : currentEntry.avgTimeMs;

      let nextMistakes = currentEntry.lastMistakes;
      if (!input.isCorrect && input.mistake) {
        const record: ConceptMistakeRecord = {
          id: `err_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          timestamp: Date.now(),
          challengeId: input.mistake.challengeId,
          challengeTitle: input.mistake.challengeTitle,
          biomeLabel: input.mistake.biomeLabel,
          question: input.mistake.question,
          chosenAnswer: input.mistake.chosenAnswer,
          correctAnswer: input.mistake.correctAnswer,
          explanation: input.mistake.explanation,
        };
        nextMistakes = [record, ...currentEntry.lastMistakes].slice(0, 5);
      }

      return {
        ...prev,
        conceptStats: {
          ...prev.conceptStats,
          [input.conceptId]: {
            attempts: nextAttempts,
            correct: nextCorrect,
            avgTimeMs: nextAvgTimeMs,
            lastMistakes: nextMistakes,
          },
        },
      };
    });

    setSession((prev) => {
      const nextChallengeStreak = input.isCorrect ? (prev.challengeStreak ?? 0) + 1 : 0;
      const isFast = input.isCorrect && elapsedMs > 0 && elapsedMs < 4000;
      const nextFastAnswerStreak = isFast ? (prev.fastAnswerStreak ?? 0) + 1 : 0;
      return {
        ...prev,
        totalAttemptsCount: prev.totalAttemptsCount + 1,
        correctAnswersCount: prev.correctAnswersCount + (input.isCorrect ? 1 : 0),
        challengeStreak: nextChallengeStreak,
        fastAnswerStreak: nextFastAnswerStreak,
      };
    });
  }, []);

  const triggerAchievementCheck = useCallback(
    (context?: AchievementEvaluationContext): string[] => {
      const currentSnapshot = latestPayloadRef.current;
      const { nextUnlocked, newlyUnlockedIds } = evaluateAchievements(currentSnapshot, {
        challengeStreak: session.challengeStreak,
        fastAnswerStreak: session.fastAnswerStreak,
        ...context,
      });
      if (newlyUnlockedIds.length === 0) return [];

      saveEnabledRef.current = true;
      setGameState((prev) => {
        let changed = false;
        const merged = { ...prev.unlockedAchievements };
        for (const id of newlyUnlockedIds) {
          if (!merged[id] && nextUnlocked[id]) {
            merged[id] = nextUnlocked[id];
            changed = true;
          }
        }
        return changed ? { ...prev, unlockedAchievements: merged } : prev;
      });
      enqueueAchievementToasts(newlyUnlockedIds);
      return newlyUnlockedIds;
    },
    [session.challengeStreak, session.fastAnswerStreak, enqueueAchievementToasts]
  );

  const awardMasteryXp = useCallback((amount: number) => {
    const safeAdd = Math.max(0, Math.round(amount));
    if (safeAdd <= 0) return;
    saveEnabledRef.current = true;
    setSession((prev) => ({
      ...prev,
      masteryXp: Math.min(999_999, (prev.masteryXp ?? 0) + safeAdd),
    }));
  }, []);

  const clearMistakeHistory = useCallback(() => {
    saveEnabledRef.current = true;
    setGameState((prev) => {
      const nextStats = createEmptyConceptStats();
      for (const id of CONCEPT_CATEGORY_IDS) {
        const cur = prev.conceptStats[id];
        if (cur) {
          nextStats[id] = {
            attempts: cur.attempts,
            correct: cur.correct,
            avgTimeMs: cur.avgTimeMs,
            lastMistakes: [],
          };
        }
      }
      return {
        ...prev,
        conceptStats: nextStats,
      };
    });
  }, []);

  const unlockFreeRoam = useCallback(() => {
    saveEnabledRef.current = true;
    setGameState((prev) => {
      if (prev.freeRoamUnlocked) return prev;
      return { ...prev, freeRoamUnlocked: true };
    });
  }, []);

  const replayChampionChallenge = useCallback((championId: string) => {
    const canonical = resolveScrollId(championId);
    if (!canonical) return;
    setPendingChampionReplay(canonical);
  }, []);

  const clearPendingChampionReplay = useCallback(() => {
    setPendingChampionReplay(null);
  }, []);

  const updatePlayerPos = useCallback(
    (pos: PlayerSafePos, immediate = false) => {
      const sanitized = sanitizeSafePlayerPos(pos);
      latestPayloadRef.current = {
        ...latestPayloadRef.current,
        playerPos: sanitized,
      };

      if (immediate) {
        if (posFlushTimerRef.current) {
          clearTimeout(posFlushTimerRef.current);
          posFlushTimerRef.current = null;
        }
        setGameState((prev) => {
          if (
            Math.abs(prev.playerPos.x - sanitized.x) < 4 &&
            Math.abs(prev.playerPos.y - sanitized.y) < 4 &&
            prev.playerPos.biome === sanitized.biome
          ) {
            return prev;
          }
          return { ...prev, playerPos: sanitized };
        });
        return;
      }

      if (posFlushTimerRef.current) return;
      posFlushTimerRef.current = setTimeout(() => {
        posFlushTimerRef.current = null;
        const latest = latestPayloadRef.current;
        const movedFromSpawn =
          Math.hypot(
            latest.playerPos.x - DEFAULT_SAFE_PLAYER_POS.x,
            latest.playerPos.y - DEFAULT_SAFE_PLAYER_POS.y
          ) > 48;
        if (movedFromSpawn) {
          saveEnabledRef.current = true;
        }
        if (saveEnabledRef.current) {
          const hydrated = hydrateSavePayload(latest);
          persistActiveStateNow(activeSlotId, hydrated.gameState, hydrated.session);
        }
      }, 2000);
    },
    [activeSlotId, persistActiveStateNow]
  );

  const updateSession = useCallback(
    (
      updater:
        | Partial<PersistedAdventureSession>
        | ((prev: PersistedAdventureSession) => PersistedAdventureSession)
    ) => {
      saveEnabledRef.current = true;
      setSession((prev) =>
        typeof updater === 'function' ? updater(prev) : { ...prev, ...updater }
      );
    },
    []
  );

  const updateAudioSettings = useCallback((patch: Partial<AudioSettings>) => {
    settingsChangedRef.current = true;
    setGameState((prev) => {
      const mergedAudio = sanitizeAudioSettings({
        ...prev.settings.audio,
        ...patch,
      });
      Som.setAudioSettings(mergedAudio);
      return {
        ...prev,
        settings: {
          ...prev.settings,
          audio: mergedAudio,
        },
      };
    });
  }, []);

  const toggleMute = useCallback((): boolean => {
    let nextMuted = false;
    settingsChangedRef.current = true;
    setGameState((prev) => {
      nextMuted = !prev.settings.audio.muted;
      const mergedAudio: AudioSettings = {
        ...prev.settings.audio,
        muted: nextMuted,
      };
      Som.setAudioSettings(mergedAudio);
      if (!nextMuted) {
        Som.garantirContexto();
        Som.click();
      }
      return {
        ...prev,
        settings: {
          ...prev.settings,
          audio: mergedAudio,
        },
      };
    });
    return nextMuted;
  }, []);

  const updateAccessibilitySettings = useCallback((patch: Partial<AccessibilitySettings>) => {
    settingsChangedRef.current = true;
    setGameState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        accessibility: sanitizeAccessibilitySettings({
          ...prev.settings.accessibility,
          ...patch,
        }),
      },
    }));
  }, []);

  const updateControlsSettings = useCallback((patch: Partial<ControlsSettings>) => {
    settingsChangedRef.current = true;
    setGameState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        controls: sanitizeControlsSettings({
          ...prev.settings.controls,
          ...patch,
        }),
      },
    }));
  }, []);

  const applyHydratedSlotState = useCallback(
    (slotId: ProfileSlotId, payload: StoredSavePayload) => {
      if (posFlushTimerRef.current) {
        clearTimeout(posFlushTimerRef.current);
        posFlushTimerRef.current = null;
      }
      const hydrated = hydrateSavePayload(payload);
      saveEnabledRef.current = hydrated.hasExistingSave;
      settingsChangedRef.current = false;
      visitedBiomesRef.current = hydrated.gameState.visitedBiomes;
      enqueuedToastIdsRef.current = new Set(Object.keys(hydrated.gameState.unlockedAchievements));
      setPendingAchievementToasts([]);
      setPendingChampionReplay(null);
      setTutorialReplayRequested(false);
      latestPayloadRef.current = buildStoredPayloadFromParts(
        hydrated.gameState,
        hydrated.session,
        hydrated.updatedAt ?? undefined
      );
      setActiveSlotId(slotId);
      setGameState(hydrated.gameState);
      setSession(hydrated.session);
      setHasExistingSave(hydrated.hasExistingSave);
      setProfileGeneration((g) => g + 1);
      Som.setAudioSettings(hydrated.gameState.settings.audio);
      syncLegacyStorageMirror(
        storeRef.current.slots[slotId],
        hydrated.hasExistingSave
      );
    },
    []
  );

  const switchProfileSlot = useCallback(
    (slotId: ProfileSlotId) => {
      if (!PROFILE_SLOT_IDS.includes(slotId)) return;
      // Garante persistência do slot atual antes da troca
      if (saveEnabledRef.current || settingsChangedRef.current) {
        const currentHydrated = hydrateSavePayload(latestPayloadRef.current);
        storeRef.current = persistActiveSlotData(
          storeRef.current,
          activeSlotId,
          currentHydrated.gameState,
          currentHydrated.session,
          settingsChangedRef.current
        );
      }

      const nextStore: MultiProfileStore = {
        ...storeRef.current,
        activeSlotId: slotId,
      };
      storeRef.current = nextStore;
      saveProfileStore(nextStore);
      setProfileSummaries(listProfileSummaries(nextStore));

      const targetRecord = nextStore.slots[slotId];
      applyHydratedSlotState(slotId, targetRecord.payload);
    },
    [activeSlotId, applyHydratedSlotState]
  );

  const renameProfileSlot = useCallback((slotId: ProfileSlotId, newName: string) => {
    const nextStore = renameProfileInStore(storeRef.current, slotId, newName);
    storeRef.current = nextStore;
    setProfileSummaries(listProfileSummaries(nextStore));
  }, []);

  const resetProfileSlot = useCallback(
    (slotId: ProfileSlotId) => {
      const nextStore = resetProfileInStore(storeRef.current, slotId, true);
      storeRef.current = nextStore;
      setProfileSummaries(listProfileSummaries(nextStore));
      if (slotId === activeSlotId) {
        applyHydratedSlotState(slotId, nextStore.slots[slotId].payload);
      }
    },
    [activeSlotId, applyHydratedSlotState]
  );

  const exportCurrentProfileJson = useCallback(
    (slotId?: ProfileSlotId): string => {
      const targetSlot = slotId ?? activeSlotId;
      const record = storeRef.current.slots[targetSlot];
      if (targetSlot === activeSlotId) {
        return exportProfileToJsonString(record, gameState, session);
      }
      return exportProfileToJsonString(record);
    },
    [activeSlotId, gameState, session]
  );

  const downloadProfileBackup = useCallback(
    (slotId?: ProfileSlotId) => {
      const targetSlot = slotId ?? activeSlotId;
      const record = storeRef.current.slots[targetSlot];
      const jsonContent = exportCurrentProfileJson(targetSlot);
      triggerProfileJsonDownload(jsonContent, record?.playerName ?? DEFAULT_SLOT_NAMES[targetSlot]);
    },
    [activeSlotId, exportCurrentProfileJson]
  );

  const importProfileJsonToSlot = useCallback(
    (rawJson: string, targetSlotId?: ProfileSlotId): ImportProfileResult => {
      const validated = validateImportedSaveJson(rawJson);
      if (!validated.ok || 'error' in validated) {
        return {
          ok: false,
          error: 'error' in validated ? validated.error : 'Erro ao validar o ficheiro.',
        };
      }

      const slotId = targetSlotId ?? activeSlotId;
      const existingRecord = storeRef.current.slots[slotId];
      const resolvedName = validated.playerName ?? existingRecord.playerName;
      const updatedRecord = {
        slotId,
        playerName: resolvedName,
        payload: validated.payload,
        updatedAt: validated.payload.updatedAt ?? new Date().toISOString(),
      };

      const nextStore: MultiProfileStore = {
        ...storeRef.current,
        slots: {
          ...storeRef.current.slots,
          [slotId]: updatedRecord,
        },
      };
      storeRef.current = nextStore;
      saveProfileStore(nextStore);
      setProfileSummaries(listProfileSummaries(nextStore));

      if (slotId === activeSlotId) {
        applyHydratedSlotState(slotId, validated.payload);
      }

      return { ok: true, playerName: resolvedName };
    },
    [activeSlotId, applyHydratedSlotState]
  );

  const clearSave = useCallback(() => {
    resetProfileSlot(activeSlotId);
  }, [activeSlotId, resetProfileSlot]);

  const startNewAdventure = useCallback(() => {
    clearSave();
    setTutorialReplayRequested(false);
    saveEnabledRef.current = true;
  }, [clearSave]);

  const setTutorialStep = useCallback((step: number) => {
    const clamped = Math.max(0, Math.min(5, Math.floor(step)));
    saveEnabledRef.current = true;
    setGameState((prev) => {
      if (prev.tutorialCompleted || prev.tutorialStep === clamped) return prev;
      return {
        ...prev,
        tutorialStep: clamped,
      };
    });
  }, []);

  const completeTutorial = useCallback((): boolean => {
    if (gameState.tutorialCompleted) {
      setTutorialReplayRequested(false);
      return false;
    }
    saveEnabledRef.current = true;
    setTutorialReplayRequested(false);
    setGameState((prev) => {
      if (prev.tutorialCompleted) return prev;
      return {
        ...prev,
        tutorialCompleted: true,
        tutorialStep: 5,
      };
    });
    return true;
  }, [gameState.tutorialCompleted]);

  const skipTutorial = useCallback(() => {
    saveEnabledRef.current = true;
    setTutorialReplayRequested(false);
    setGameState((prev) => ({
      ...prev,
      tutorialCompleted: true,
      tutorialStep: 5,
    }));
  }, []);

  const restartTutorial = useCallback(() => {
    saveEnabledRef.current = true;
    settingsChangedRef.current = true;
    setTutorialReplayRequested(true);
    setGameState((prev) => ({
      ...prev,
      tutorialCompleted: false,
      tutorialStep: 0,
    }));
  }, []);

  const incrementLabExperiments = useCallback(() => {
    saveEnabledRef.current = true;
    setGameState((prev) => ({
      ...prev,
      labExperimentsCount: Math.min(999_999, (prev.labExperimentsCount ?? 0) + 1),
    }));
  }, []);

  const recordTimeAttackRun = useCallback(
    (input: {
      mode: 'CLASSIC_60S' | 'DAILY_15';
      score: number;
      maxCombo: number;
      elapsedMs: number;
      completed: boolean;
      dateKey: string;
      isCalmMode?: boolean;
    }): { isNewBestScore: boolean; isNewDailyBest: boolean } => {
      saveEnabledRef.current = true;
      const safeScore = Math.max(0, Math.floor(input.score));
      const safeCombo = Math.max(0, Math.floor(input.maxCombo));
      const safeElapsedMs = Math.max(100, Math.round(input.elapsedMs));
      const isCalm = Boolean(input.isCalmMode);

      const prevStats = gameState.timeAttackStats ?? createEmptyTimeAttackStats();
      const isNewBestScore = !isCalm && safeScore > 0 && safeScore > prevStats.bestScore;
      const isNewDailyBest =
        !isCalm &&
        input.mode === 'DAILY_15' &&
        input.completed &&
        (prevStats.dailyChallengeBestTimeMs === null ||
          safeElapsedMs < prevStats.dailyChallengeBestTimeMs);

      setGameState((prev) => {
        const current = prev.timeAttackStats ?? createEmptyTimeAttackStats();
        const nextBestScore = isCalm ? current.bestScore : Math.max(current.bestScore, safeScore);
        const nextBestCombo = Math.max(current.bestCombo, safeCombo);
        const nextTotalRuns = Math.min(999_999, current.totalRuns + 1);
        const nextDailyDate =
          input.mode === 'DAILY_15' && input.completed
            ? input.dateKey
            : current.dailyChallengeLastCompletedDate;
        const nextDailyBestTimeMs =
          !isCalm && input.mode === 'DAILY_15' && input.completed
            ? current.dailyChallengeBestTimeMs === null
              ? safeElapsedMs
              : Math.min(current.dailyChallengeBestTimeMs, safeElapsedMs)
            : current.dailyChallengeBestTimeMs;

        return {
          ...prev,
          timeAttackStats: {
            bestScore: nextBestScore,
            bestCombo: nextBestCombo,
            totalRuns: nextTotalRuns,
            dailyChallengeLastCompletedDate: nextDailyDate,
            dailyChallengeBestTimeMs: nextDailyBestTimeMs,
          },
        };
      });

      // Concede XP de Maestria proporcional à pontuação (sem duplicar se 0)
      if (safeScore > 0) {
        const xpReward = Math.max(5, Math.min(120, Math.round(safeScore / 25)));
        awardMasteryXp(xpReward);
      }

      return { isNewBestScore, isNewDailyBest };
    },
    [awardMasteryXp, gameState.timeAttackStats]
  );

  const isTutorialActive = useMemo(() => {
    if (gameState.tutorialCompleted) return false;
    const isFreshProfile =
      gameState.trophies.length === 0 && gameState.scrolls.length === 0;
    return isFreshProfile || tutorialReplayRequested;
  }, [
    gameState.tutorialCompleted,
    gameState.trophies.length,
    gameState.scrolls.length,
    tutorialReplayRequested,
  ]);

  const defeatedChampions = useMemo(
    () => scrollIdsToBiomes(gameState.scrolls),
    [gameState.scrolls]
  );

  const isChampionDefeated = useCallback(
    (idOrBiome: string) => {
      const canonical = resolveScrollId(idOrBiome);
      return canonical ? gameState.scrolls.includes(canonical) : false;
    },
    [gameState.scrolls]
  );

  const villagerQuestStates = useMemo(() => {
    const map: Record<string, SideQuestState> = {};
    for (const qId of session.inProgressQuests) {
      map[qId] = 'IN_PROGRESS';
    }
    for (const qId of gameState.trophies) {
      map[qId] = 'COMPLETED';
    }
    return map;
  }, [session.inProgressQuests, gameState.trophies]);

  const activeDeliveries = useMemo(() => {
    const senders: string[] = [];
    for (const v of ISLAND_VILLAGERS) {
      if (
        v.questType === 'DELIVERY' &&
        session.inProgressQuests.includes(v.questId) &&
        !gameState.trophies.includes(v.questId)
      ) {
        const giver = getVillagerById(v.id);
        if (giver) senders.push(giver.id);
      }
    }
    return senders;
  }, [session.inProgressQuests, gameState.trophies]);

  const accuracyPercentage = useMemo(() => {
    if (session.totalAttemptsCount <= 0) return 100;
    return Math.round((session.correctAnswersCount / session.totalAttemptsCount) * 100);
  }, [session.correctAnswersCount, session.totalAttemptsCount]);

  const freeRoamUnlocked = gameState.freeRoamUnlocked || gameState.scrolls.length >= 7;
  const activeProfileName =
    profileSummaries.find((s) => s.slotId === activeSlotId)?.playerName ??
    DEFAULT_SLOT_NAMES[activeSlotId];

  const generateActivePedagogicalReport = useCallback((): PedagogicalReport => {
    const record = storeRef.current.slots[activeSlotId];
    return generatePedagogicalReport({
      slotId: activeSlotId,
      playerName: activeProfileName,
      selectedTeam: gameState.selectedTeam,
      scrolls: gameState.scrolls,
      trophies: gameState.trophies,
      unlockedAchievements: gameState.unlockedAchievements,
      conceptStats: gameState.conceptStats,
      updatedAt: record?.updatedAt ?? latestPayloadRef.current.updatedAt ?? null,
    });
  }, [activeProfileName, activeSlotId, gameState]);

  const generateAllProfilesPedagogicalReports = useCallback((): PedagogicalReport[] => {
    const record = storeRef.current.slots[activeSlotId];
    return generateAllLocalSlotReports({
      slotId: activeSlotId,
      playerName: activeProfileName,
      gameState,
      session,
      updatedAt: record?.updatedAt ?? latestPayloadRef.current.updatedAt ?? null,
    });
  }, [activeProfileName, activeSlotId, gameState, session]);

  const value = useMemo<GameStateContextValue>(
    () => ({
      gameState,
      session,
      settings: gameState.settings,
      hasExistingSave,
      activeSlotId,
      activeProfileName,
      profileSummaries,
      profileGeneration,
      defeatedChampions,
      unlockedScrolls: gameState.scrolls,
      completedQuests: gameState.trophies,
      freeRoamUnlocked,
      conceptStats: gameState.conceptStats,
      visitedBiomes: gameState.visitedBiomes,
      unlockedAchievements: gameState.unlockedAchievements,
      challengeStreak: session.challengeStreak,
      fastAnswerStreak: session.fastAnswerStreak,
      pendingAchievementToasts,
      dismissAchievementToast,
      triggerAchievementCheck,
      accuracyPercentage,
      pendingChampionReplay,
      villagerQuestStates,
      activeDeliveries,
      tutorialCompleted: gameState.tutorialCompleted,
      tutorialStep: gameState.tutorialStep,
      isTutorialActive,
      labExperimentsCount: gameState.labExperimentsCount,
      incrementLabExperiments,
      timeAttackStats: gameState.timeAttackStats,
      recordTimeAttackRun,
      setTutorialStep,
      completeTutorial,
      skipTutorial,
      restartTutorial,
      setTeam,
      unlockScroll,
      isChampionDefeated,
      unlockTrophy,
      markQuestInProgress,
      markBiomeVisited,
      recordAnswerAttempt,
      recordConceptAttempt,
      awardMasteryXp,
      clearMistakeHistory,
      unlockFreeRoam,
      replayChampionChallenge,
      clearPendingChampionReplay,
      updatePlayerPos,
      updateSession,
      updateAudioSettings,
      toggleMute,
      updateAccessibilitySettings,
      updateControlsSettings,
      switchProfileSlot,
      renameProfileSlot,
      resetProfileSlot,
      exportCurrentProfileJson,
      downloadProfileBackup,
      importProfileJsonToSlot,
      generateActivePedagogicalReport,
      generateAllProfilesPedagogicalReports,
      clearSave,
      startNewAdventure,
    }),
    [
      gameState,
      session,
      hasExistingSave,
      activeSlotId,
      activeProfileName,
      profileSummaries,
      profileGeneration,
      defeatedChampions,
      freeRoamUnlocked,
      pendingAchievementToasts,
      dismissAchievementToast,
      triggerAchievementCheck,
      accuracyPercentage,
      pendingChampionReplay,
      villagerQuestStates,
      activeDeliveries,
      isTutorialActive,
      incrementLabExperiments,
      recordTimeAttackRun,
      setTutorialStep,
      completeTutorial,
      skipTutorial,
      restartTutorial,
      setTeam,
      unlockScroll,
      isChampionDefeated,
      unlockTrophy,
      markQuestInProgress,
      markBiomeVisited,
      recordAnswerAttempt,
      recordConceptAttempt,
      awardMasteryXp,
      clearMistakeHistory,
      unlockFreeRoam,
      replayChampionChallenge,
      clearPendingChampionReplay,
      updatePlayerPos,
      updateSession,
      updateAudioSettings,
      toggleMute,
      updateAccessibilitySettings,
      updateControlsSettings,
      switchProfileSlot,
      renameProfileSlot,
      resetProfileSlot,
      exportCurrentProfileJson,
      downloadProfileBackup,
      importProfileJsonToSlot,
      generateActivePedagogicalReport,
      generateAllProfilesPedagogicalReports,
      clearSave,
      startNewAdventure,
    ]
  );

  return React.createElement(GameStateContext.Provider, { value }, children);
};

export function useGameState(): GameStateContextValue {
  const ctx = useContext(GameStateContext);
  if (!ctx) {
    throw new Error('useGameState deve ser usado dentro de GameStateProvider.');
  }
  return ctx;
}
