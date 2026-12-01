/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useMemo, useRef, useCallback, Dispatch, SetStateAction } from 'react';
import { motion, AnimatePresence, MotionConfig } from 'motion/react';
import { SacredScrollIcon, TrophyChaliceIcon } from './components/GameIcons';
import { MapManager } from './map';
import { MovementVfxManager } from './movementVfx';
import { Som } from './sound';
import { GameHUD } from './components/GameHUD';
import { DialogueBoxOverlay } from './components/DialogueBoxOverlay';
import { MinijogoScreen } from './components/MinijogoScreen';
import { TenguTableTennisMinigame } from './components/TenguTableTennisMinigame';
import { TanukiSkateMinigame } from './components/TanukiSkateMinigame';
import { FukuroClimbingMinigame } from './components/FukuroClimbingMinigame';
import { OniRugbyMinigame } from './components/OniRugbyMinigame';
import { OtohimeSwimmingMinigame } from './components/OtohimeSwimmingMinigame';
import { YoichiArcheryMinigame } from './components/YoichiArcheryMinigame';
import { KijimunaMarathonMinigame } from './components/KijimunaMarathonMinigame';
import { GameCanvas } from './components/GameCanvas';
import { TouchControlsOverlay } from './components/TouchControlsOverlay';
import { useResponsiveViewport } from './useResponsiveViewport';
import { useWorldAtmosphere } from './useWorldAtmosphere';
import { TitleScreen } from './components/TitleScreen';
import { VictoryScreen } from './components/VictoryScreen';
import { InventoryOverlay } from './components/InventoryOverlay';
import { HelpModal } from './components/HelpModal';
import { OrientationBanner } from './components/OrientationBanner';
import { SceneTransition, TransitionBannerInfo } from './components/SceneTransition';
import { BiomeBanner } from './components/BiomeBanner';
import { ScreenState, Player, NPC, Chest, Particle, BiomeZone, BiomeType, BiomeId, TeamId, VillagerDefinition, ConceptCategoryId } from './types';
import { INITIAL_NPCS, INITIAL_CHESTS } from './data';
import { TEAM_METADATA, computeTeamStandings } from './teamLeadersAndCamps';
import { ISLAND_VILLAGERS, SIDE_QUEST_TROPHY_POINTS, getVillagerById } from './islandVillagers';
import {
  CHAMPION_SCROLLS,
  CONCEPT_CATEGORY_SPECS,
  DEFAULT_SAFE_PLAYER_POS,
  getBiomeDisplayName,
  getWorldBiomeSpec,
  resolveBiomeIdFromZoneAndCoords,
  resolveConceptForBiome,
  resolveConceptForChallenge,
  scrollIdToBiome,
  useGameState,
} from './useGameState';
import { FractionChallenge } from './minigameManager';
import {
  FocusedDrillSummary,
  FractionChallengeOverlay,
  StepAttemptTelemetry,
} from './components/FractionChallengeOverlay';
import { ShrineCeremonyOverlay } from './components/ShrineCeremonyOverlay';
import { JournalTab, MasteryJournalOverlay } from './components/MasteryJournalOverlay';
import { WorldMapOverlay } from './components/WorldMapOverlay';
import { AchievementToastOverlay } from './components/AchievementToastOverlay';
import { ACHIEVEMENTS_CATALOG } from './achievementsSystem';
import { SettingsModalOverlay, SettingsTab } from './components/SettingsModalOverlay';
import { OnboardingGuideOverlay } from './components/OnboardingGuideOverlay';
import { FractionLabOverlay } from './components/FractionLabOverlay';
import { TimeAttackOverlay } from './components/TimeAttackOverlay';
import {
  TUTORIAL_REWARD_MASTERY_XP,
  TUTORIAL_REWARD_POTIONS,
} from './tutorialFlowManager';
import {
  CelebratedBiomesState,
  CelebrationRegionId,
  computeCelebratedBiomes,
} from './npcReactionSystem';

export default function App() {
  const {
    gameState: persistedState,
    session,
    settings,
    hasExistingSave,
    activeProfileName,
    profileGeneration,
    defeatedChampions,
    freeRoamUnlocked,
    unlockedAchievements,
    pendingChampionReplay,
    villagerQuestStates,
    activeDeliveries,
    setTeam,
    unlockScroll,
    unlockTrophy,
    markQuestInProgress,
    recordConceptAttempt,
    markBiomeVisited,
    unlockFreeRoam,
    clearPendingChampionReplay,
    updatePlayerPos,
    updateSession,
    toggleMute,
    awardMasteryXp,
    triggerAchievementCheck,
    tutorialStep,
    isTutorialActive,
    setTutorialStep,
    completeTutorial,
    skipTutorial,
    clearSave,
    startNewAdventure,
  } = useGameState();

  const {
    reducedMotion,
    highContrastUI,
    largeText,
    showControlHints,
    atmosphereMode,
    textSpeed,
  } = settings.accessibility;
  const soundMuted = settings.audio.muted;

  // Screen & Overlay States
  const [screenState, setScreenState] = useState<ScreenState>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        return 'EXPLORACAO';
      }
    }
    return 'MENU';
  });
  const [showSettings, setShowSettings] = useState(false);
  const [settingsInitialTab, setSettingsInitialTab] = useState<SettingsTab>('AUDIO');
  const [showHelp, setShowHelp] = useState(false);
  const [showInventory, setShowInventory] = useState(false);
  const [showShrineCeremony, setShowShrineCeremony] = useState(false);
  const [showMasteryJournal, setShowMasteryJournal] = useState(false);
  const [masteryJournalInitialTab, setMasteryJournalInitialTab] = useState<JournalTab>('OVERVIEW');
  const [showWorldMap, setShowWorldMap] = useState(false);
  const [showFractionLab, setShowFractionLab] = useState(false);
  const [showTimeAttack, setShowTimeAttack] = useState(false);
  const [showTutorialStep3Challenge, setShowTutorialStep3Challenge] = useState(false);
  const [worldMapBiomeId, setWorldMapBiomeId] = useState<BiomeId>('PRACA_CENTRAL');
  const [activeChallengeIsTraining, setActiveChallengeIsTraining] = useState(false);
  const [activeFocusedDrill, setActiveFocusedDrill] = useState<{
    conceptId: ConceptCategoryId;
    count: 5 | 8;
    previousAccuracy: number | null;
  } | null>(null);
  const [lastDrillBonus, setLastDrillBonus] = useState<FocusedDrillSummary | null>(null);
  const [ceremonySkipIntro, setCeremonySkipIntro] = useState(false);
  const [inventoryFocus, setInventoryFocus] = useState<'ALL' | 'SCROLLS' | 'TROPHIES'>('ALL');
  const [notification, setNotification] = useState<string | null>(null);
  const notificationTimerRef = useRef<NodeJS.Timeout | null>(null);
  const [cornerTrophyToast, setCornerTrophyToast] = useState<{
    trophyName: string;
    biomeLabel: string;
    points: number;
  } | null>(null);
  const cornerToastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [virtualDir, setVirtualDir] = useState<{ x: number; y: number } | null>(null);
  const [isFullscreenFill, setIsFullscreenFill] = useState(false);
  const {
    isPortrait,
    isNarrowPortrait,
    hasTouchCapability,
    showTouchControls,
    shouldFillStage,
    stageContainerStyle,
  } = useResponsiveViewport(settings.controls.touchControlsMode, isFullscreenFill);
  const [nearInteraction, setNearInteraction] = useState<{ active: boolean; label: string }>({ active: false, label: 'FALAR' });
  const [biomeBannerZone, setBiomeBannerZone] = useState<BiomeZone | null>(null);
  const biomeBannerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Keep map, movement VFX & unified atmosphere instances stable
  const mapManager = useMemo(() => new MapManager(), []);
  const movementVfx = useMemo(() => new MovementVfxManager(), []);
  const worldAtmosphere = useWorldAtmosphere({
    initialBiome: worldMapBiomeId,
    isTouch: showTouchControls,
    performanceMode: session.performanceMode,
    reducedMotion,
    atmosphereMode,
  });

  const resolveValidatedSafePos = useCallback(
    (rawX: number, rawY: number): { x: number; y: number } => {
      if (mapManager.verificarPassabilidade(rawX + 4, rawY + 16, 24, 16)) {
        return { x: rawX, y: rawY };
      }
      return { x: DEFAULT_SAFE_PLAYER_POS.x, y: DEFAULT_SAFE_PLAYER_POS.y };
    },
    [mapManager]
  );

  const resolvePassableAround = useCallback(
    (baseX: number, baseY: number): { x: number; y: number } => {
      if (mapManager.verificarPassabilidade(baseX + 4, baseY + 16, 24, 16)) {
        return { x: baseX, y: baseY };
      }
      const offsets = [0, 48, -48, 96, -96, 144, -144];
      for (const dy of offsets) {
        for (const dx of offsets) {
          const tx = baseX + dx;
          const ty = baseY + dy;
          if (mapManager.verificarPassabilidade(tx + 4, ty + 16, 24, 16)) {
            return { x: tx, y: ty };
          }
        }
      }
      return { x: DEFAULT_SAFE_PLAYER_POS.x, y: DEFAULT_SAFE_PLAYER_POS.y };
    },
    [mapManager]
  );

  // Cinematic Japanese Screen Transition State (Byōbu sliding screens or 16-bit iris fade)
  const [transitionState, setTransitionState] = useState<{
    phase: 'idle' | 'in' | 'swap' | 'out';
    bannerInfo?: TransitionBannerInfo | null;
    variant?: 'byobu' | 'iris';
  }>({ phase: 'idle', variant: 'byobu' });
  const transitionTimerRef = useRef<NodeJS.Timeout | null>(null);

  const transitionTo = useCallback(
    (
      targetState: ScreenState,
      onSwap?: () => void,
      bannerInfo?: TransitionBannerInfo | null,
      variant: 'byobu' | 'iris' = 'byobu'
    ) => {
      if (transitionTimerRef.current) clearTimeout(transitionTimerRef.current);

      const fadeMs = reducedMotion ? 20 : 320;
      const holdMs = reducedMotion ? 10 : 80;
      setTransitionState({ phase: 'in', bannerInfo, variant });

      transitionTimerRef.current = setTimeout(() => {
        setTransitionState({ phase: 'swap', bannerInfo, variant });
        if (onSwap) onSwap();
        setScreenState(targetState);

        transitionTimerRef.current = setTimeout(() => {
          setTransitionState({ phase: 'out', bannerInfo, variant });

          transitionTimerRef.current = setTimeout(() => {
            setTransitionState({ phase: 'idle', bannerInfo: null, variant: 'byobu' });
          }, fadeMs);
        }, holdMs);
      }, fadeMs);
    },
    [reducedMotion]
  );

  // Global prevention of context menus, text selection, and long-press page config triggers
  useEffect(() => {
    const handleContext = (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener('contextmenu', handleContext, { capture: true, passive: false });
    window.addEventListener('selectstart', handleContext, { capture: true, passive: false });
    window.addEventListener('gesturestart', handleContext, { capture: true, passive: false });
    window.addEventListener('gesturechange', handleContext, { capture: true, passive: false });
    window.addEventListener('gestureend', handleContext, { capture: true, passive: false });

    return () => {
      window.removeEventListener('contextmenu', handleContext, { capture: true });
      window.removeEventListener('selectstart', handleContext, { capture: true });
      window.removeEventListener('gesturestart', handleContext, { capture: true });
      window.removeEventListener('gesturechange', handleContext, { capture: true });
      window.removeEventListener('gestureend', handleContext, { capture: true });
    };
  }, []);

  useEffect(() => {
    if (!isPortrait && hasTouchCapability) {
      setIsFullscreenFill(true);
    }
  }, [isPortrait, hasTouchCapability]);

  const toggleFillScreen = async () => {
    Som.click();
    const nextState = !isFullscreenFill;
    setIsFullscreenFill(nextState);

    if (nextState) {
      setNotification('Modo Tela Cheia: Toda a tela preenchida sem cortes!');
    } else {
      setNotification('Modo Ajuste: Moldura clássica ativada!');
    }

    try {
      const doc = document as any;
      const el = document.documentElement as any;
      const isCurrentlyFullscreen =
        !!(doc.fullscreenElement || doc.webkitFullscreenElement || doc.mozFullScreenElement || doc.msFullscreenElement);

      if (nextState && !isCurrentlyFullscreen) {
        if (el.requestFullscreen) {
          await el.requestFullscreen();
        } else if (el.webkitRequestFullscreen) {
          await el.webkitRequestFullscreen();
        } else if (el.msRequestFullscreen) {
          await el.msRequestFullscreen();
        }
      } else if (!nextState && isCurrentlyFullscreen) {
        if (doc.exitFullscreen) {
          await doc.exitFullscreen();
        } else if (doc.webkitExitFullscreen) {
          await doc.webkitExitFullscreen();
        } else if (doc.msExitFullscreen) {
          await doc.msExitFullscreen();
        }
      }
    } catch {
      // Graceful fallback if browser restricts native requestFullscreen
    }
  };

  // Keyboard Event Simulation for Mobile controls
  const simulateKeyDown = (key: string, code: string) => {
    const event = new KeyboardEvent('keydown', {
      key,
      code,
      bubbles: true,
      cancelable: true,
    });
    window.dispatchEvent(event);
  };

  const simulateKeyUp = (key: string, code: string) => {
    const event = new KeyboardEvent('keyup', {
      key,
      code,
      bubbles: true,
      cancelable: true,
    });
    window.dispatchEvent(event);
  };

  // Core entities (hydrated safely from persisted Global State)
  const [player, setPlayer] = useState<Player>(() => {
    const safeStart = resolveValidatedSafePos(persistedState.playerPos.x, persistedState.playerPos.y);
    return {
      x: safeStart.x,
      y: safeStart.y,
      width: 32,
      height: 32,
      speed: 240,
      hp: session.playerHp,
      maxHp: 100,
      level: session.playerLevel,
      cristais: persistedState.scrolls.length,
      andando: false,
      direcao: 'down',
      timerPasso: 0,
      timerAnimacao: 0,
    };
  });
  const playerPosRef = useRef<{ x: number; y: number; direcao?: Player['direcao'] }>({
    x: player.x,
    y: player.y,
    direcao: player.direcao,
  });

  const [npcs] = useState<NPC[]>(INITIAL_NPCS);
  const [chests, setChests] = useState<Chest[]>(() =>
    INITIAL_CHESTS.map((c) => ({
      ...c,
      aberto: session.openedChestIds.includes(c.id),
    }))
  );
  const [activeNpc, setActiveNpc] = useState<NPC | null>(null);
  const [activeChallenge, setActiveChallenge] = useState<FractionChallenge | null>(null);
  const [particles, setParticles] = useState<Particle[]>([]);
  const [shakeState, setShakeState] = useState<{ duration: number; force: number }>({
    duration: 0,
    force: 0,
  });

  const handleSetChests: Dispatch<SetStateAction<Chest[]>> = useCallback(
    (action) => {
      setChests((prev) => {
        const next = typeof action === 'function' ? action(prev) : action;
        const openedChestIds = next.filter((c) => c.aberto).map((c) => c.id);
        updateSession({ openedChestIds });
        return next;
      });
    },
    [updateSession]
  );

  // Sync player level/hp/crystals into session without thrashing on every coordinate step
  const prevSyncedScrollLenRef = useRef(persistedState.scrolls.length);
  useEffect(() => {
    if (prevSyncedScrollLenRef.current !== persistedState.scrolls.length) {
      prevSyncedScrollLenRef.current = persistedState.scrolls.length;
      setPlayer((prev) => ({
        ...prev,
        cristais: persistedState.scrolls.length,
      }));
    }
  }, [persistedState.scrolls.length]);

  const showNotificationMessage = (msg: string) => {
    if (notificationTimerRef.current) {
      clearTimeout(notificationTimerRef.current);
    }
    setNotification(msg);
    notificationTimerRef.current = setTimeout(() => {
      setNotification(null);
      notificationTimerRef.current = null;
    }, 4200);
  };

  const handleBiomeChange = useCallback((zone: BiomeZone) => {
    if (biomeBannerTimerRef.current) {
      clearTimeout(biomeBannerTimerRef.current);
    }
    setBiomeBannerZone(zone);
    biomeBannerTimerRef.current = setTimeout(() => {
      setBiomeBannerZone(null);
      biomeBannerTimerRef.current = null;
    }, 3000);
  }, []);

  useEffect(() => {
    return () => {
      if (biomeBannerTimerRef.current) {
        clearTimeout(biomeBannerTimerRef.current);
      }
      if (cornerToastTimerRef.current) {
        clearTimeout(cornerToastTimerRef.current);
      }
    };
  }, []);

  const showCornerTrophyToast = (trophyName: string, biomeLabel: string, points: number) => {
    if (cornerToastTimerRef.current) {
      clearTimeout(cornerToastTimerRef.current);
    }
    setCornerTrophyToast({ trophyName, biomeLabel, points });
    cornerToastTimerRef.current = setTimeout(() => {
      setCornerTrophyToast(null);
      cornerToastTimerRef.current = null;
    }, 4500);
  };

  // Sound control & Accessibility / Music / Profile sync
  const handleToggleSound = useCallback(() => {
    const nextMuted = toggleMute();
    showNotificationMessage(nextMuted ? 'Áudio silenciado.' : 'Áudio ativado.');
  }, [toggleMute]);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-reduced-motion', String(reducedMotion));
    root.setAttribute('data-high-contrast', String(highContrastUI));
    root.setAttribute('data-large-text', String(largeText));
    root.setAttribute('data-hide-control-hints', String(!showControlHints));
  }, [reducedMotion, highContrastUI, largeText, showControlHints]);

  useEffect(() => {
    if (showShrineCeremony) {
      Som.setMusicTrack('CEREMONY', 'PRACA_CENTRAL');
    } else if (screenState === 'EXPLORACAO' || screenState === 'DIALOGO') {
      Som.setMusicTrack('EXPLORATION', worldMapBiomeId);
    } else if (screenState === 'MINIJOGO' && activeNpc) {
      const championMode = mapManager.interactionManager.getChampionMinigameMode(activeNpc);
      if (championMode === 'OTOHIME_SWIMMING' || championMode === 'KIJIMUNA_MARATHON') {
        Som.setMusicTrack('NONE');
      } else {
        Som.setMusicTrack('BOSS', activeNpc.biome);
      }
    } else {
      Som.setMusicTrack('NONE');
    }
  }, [screenState, worldMapBiomeId, showShrineCeremony, activeNpc, mapManager]);

  const potionsCount = session.potionsCount;
  const solvedFractionsCount = session.solvedFractionsCount;
  const selectedTeam = persistedState.selectedTeam;

  const [virtualDash, setVirtualDash] = useState(false);
  const [celebrateTrigger, setCelebrateTrigger] = useState(0);
  const [manualEmoteTrigger, setManualEmoteTrigger] = useState(0);
  const [mistakeEmoteTrigger, setMistakeEmoteTrigger] = useState(0);
  const [achievementEmoteTrigger, setAchievementEmoteTrigger] = useState(0);
  const [celebrationEvent, setCelebrationEvent] = useState<{
    id: number;
    region: CelebrationRegionId;
  } | null>(null);

  const prevProfileGenForReactionsRef = useRef<number>(profileGeneration);
  const prevAchievementsCountRef = useRef<number>(Object.keys(unlockedAchievements).length);
  const prevCelebratedBiomesRef = useRef<CelebratedBiomesState>(
    computeCelebratedBiomes(defeatedChampions, villagerQuestStates)
  );

  useEffect(() => {
    const currentCount = Object.keys(unlockedAchievements).length;
    const currentCelebrated = computeCelebratedBiomes(defeatedChampions, villagerQuestStates);

    if (prevProfileGenForReactionsRef.current !== profileGeneration) {
      prevProfileGenForReactionsRef.current = profileGeneration;
      prevAchievementsCountRef.current = currentCount;
      prevCelebratedBiomesRef.current = currentCelebrated;
      return;
    }

    if (currentCount > prevAchievementsCountRef.current) {
      setAchievementEmoteTrigger((n) => n + 1);
    }
    prevAchievementsCountRef.current = currentCount;

    const prevCelebrated = prevCelebratedBiomesRef.current;
    const regionOrder: CelebrationRegionId[] = [
      'FLORESTA_BAMBU',
      'MONTANHA_NEVADA',
      'CAMPO_LAVA',
      'CIDADE_TANOOKI',
      'LAGO_LOTUS',
      'PRAIA_DO_ARQUEIRO',
      'COSTA_TROPICAL',
      'PALACIO_SUBAQUATICO',
      'PRACA_CENTRAL',
    ];
    let newlyCelebratedRegion: CelebrationRegionId | null = null;
    for (const region of regionOrder) {
      if (currentCelebrated[region] && !prevCelebrated[region]) {
        newlyCelebratedRegion = region;
        break;
      }
    }
    prevCelebratedBiomesRef.current = currentCelebrated;

    if (newlyCelebratedRegion) {
      setCelebrationEvent({
        id: Date.now() + Math.random(),
        region: newlyCelebratedRegion,
      });
    }
  }, [profileGeneration, unlockedAchievements, defeatedChampions, villagerQuestStates]);

  const completedSideTrophiesCount = persistedState.trophies.length;

  const pendingDeliveryTargetIds = useMemo(
    () =>
      activeDeliveries
        .map((senderId) => getVillagerById(senderId)?.deliverySpec?.targetVillagerId)
        .filter((id): id is string => Boolean(id)),
    [activeDeliveries]
  );

  const heldDeliveryItems = useMemo(
    () =>
      activeDeliveries
        .map((senderId) => {
          const v = getVillagerById(senderId);
          return v?.deliverySpec
            ? `${v.deliverySpec.itemName} (para ${v.deliverySpec.targetVillagerName})`
            : null;
        })
        .filter((item): item is string => Boolean(item)),
    [activeDeliveries]
  );

  const leaderboardStandings = useMemo(
    () =>
      computeTeamStandings(
        selectedTeam,
        defeatedChampions,
        solvedFractionsCount,
        chests.filter((c) => c.aberto).length,
        completedSideTrophiesCount
      ),
    [selectedTeam, defeatedChampions, solvedFractionsCount, chests, completedSideTrophiesCount]
  );

  const openInventoryOverlay = useCallback((focus: 'ALL' | 'SCROLLS' | 'TROPHIES' = 'ALL') => {
    Som.click();
    setShowWorldMap(false);
    setInventoryFocus(focus);
    setShowInventory(true);
  }, []);

  const getLiveBiomeId = useCallback((): BiomeId => {
    const tileX = Math.floor((playerPosRef.current.x + 16) / mapManager.TILE_SIZE);
    const tileY = Math.floor((playerPosRef.current.y + 16) / mapManager.TILE_SIZE);
    const zone = mapManager.getBiomeAt(tileX, tileY);
    return resolveBiomeIdFromZoneAndCoords(zone, tileX, tileY);
  }, [mapManager]);

  const openWorldMap = useCallback(() => {
    Som.mapUnfold();
    setWorldMapBiomeId(getLiveBiomeId());
    setShowInventory(false);
    setShowHelp(false);
    setShowShrineCeremony(false);
    setShowMasteryJournal(false);
    setShowFractionLab(false);
    setShowTimeAttack(false);
    setShowSettings(false);
    setShowWorldMap(true);
  }, [getLiveBiomeId]);

  const openFractionLab = useCallback(() => {
    Som.journalOpen();
    setShowInventory(false);
    setShowHelp(false);
    setShowShrineCeremony(false);
    setShowMasteryJournal(false);
    setShowWorldMap(false);
    setShowTimeAttack(false);
    setShowSettings(false);
    setShowFractionLab(true);
  }, []);

  const openTimeAttack = useCallback(() => {
    Som.journalOpen();
    setShowInventory(false);
    setShowHelp(false);
    setShowShrineCeremony(false);
    setShowMasteryJournal(false);
    setShowWorldMap(false);
    setShowFractionLab(false);
    setShowSettings(false);
    setShowTimeAttack(true);
  }, []);

  const openSettingsModal = useCallback((tab: SettingsTab = 'AUDIO') => {
    Som.click();
    setShowInventory(false);
    setShowHelp(false);
    setShowShrineCeremony(false);
    setShowMasteryJournal(false);
    setShowWorldMap(false);
    setShowFractionLab(false);
    setShowTimeAttack(false);
    setSettingsInitialTab(tab);
    setShowSettings(true);
  }, []);

  const triggerUsePotion = () => {
    if (potionsCount > 0) {
      if (player.hp >= player.maxHp) {
        showNotificationMessage('Sua energia vital já está completamente cheia!');
        return;
      }
      const nextHp = Math.min(player.maxHp, player.hp + 35);
      updateSession((prev) => ({
        ...prev,
        potionsCount: Math.max(0, prev.potionsCount - 1),
        playerHp: nextHp,
      }));
      setPlayer((p) => ({ ...p, hp: nextHp }));
      Som.coleta();
      showNotificationMessage('Você usou uma Poção de Cura! Recuperou +35 de Energia!');

      const sparks: Particle[] = [];
      for (let i = 0; i < 15; i++) {
        const angle = Math.random() * Math.PI * 2;
        const spd = 30 + Math.random() * 60;
        sparks.push({
          x: playerPosRef.current.x + 16,
          y: playerPosRef.current.y + 16,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd,
          cor: '#22c55e',
          tamanho: 2.5 + Math.random() * 3,
          vidaMax: 0.5 + Math.random() * 0.3,
          vida: 0,
          tipo: 'explosao',
        });
      }
      setParticles((prev) => [...prev, ...sparks]);
    } else {
      showNotificationMessage('Nenhuma poção restante no inventário! Procure pelos baús na ilha.');
    }
  };

  const finishTutorialWithReward = useCallback(() => {
    const newlyCompleted = completeTutorial();
    setShowTutorialStep3Challenge(false);
    if (newlyCompleted) {
      Som.tutorialCompleteChord();
      awardMasteryXp(TUTORIAL_REWARD_MASTERY_XP);
      updateSession((prev) => ({
        ...prev,
        potionsCount: Math.min(99, prev.potionsCount + TUTORIAL_REWARD_POTIONS),
      }));
      setCelebrateTrigger((n) => n + 1);
      showNotificationMessage(
        `Guia Inicial concluído! +${TUTORIAL_REWARD_POTIONS} Poção de Cura e +${TUTORIAL_REWARD_MASTERY_XP} XP de Maestria!`
      );
    }
  }, [completeTutorial, awardMasteryXp, updateSession]);

  const handleTutorialTargetReached = useCallback(
    (reachedStep: number) => {
      if (!isTutorialActive) return;
      if (reachedStep === 0 && tutorialStep === 0) {
        Som.tutorialStepChime();
        setTutorialStep(1);
      } else if (reachedStep === 4 && tutorialStep === 4) {
        finishTutorialWithReward();
      }
    },
    [isTutorialActive, tutorialStep, setTutorialStep, finishTutorialWithReward]
  );

  const handleTutorialTotemDialogueClosed = useCallback(
    (closedNpc: NPC | null) => {
      if (
        isTutorialActive &&
        tutorialStep === 1 &&
        closedNpc &&
        (closedNpc.mask === 'totem' || closedNpc.nome === 'Totem Guia')
      ) {
        Som.tutorialStepChime();
        setTutorialStep(2);
        setShowTutorialStep3Challenge(true);
      }
    },
    [isTutorialActive, tutorialStep, setTutorialStep]
  );

  // Passo 4 -> Passo 5 ao abrir o Diário de Maestria ou o Mapa-Múndi
  useEffect(() => {
    if (isTutorialActive && tutorialStep === 3 && (showWorldMap || showMasteryJournal)) {
      Som.tutorialStepChime();
      setTutorialStep(4);
    }
  }, [isTutorialActive, tutorialStep, showWorldMap, showMasteryJournal, setTutorialStep]);

  // Global keyboard shortcuts: ESC opens/closes Settings or modals, Shift+M mutes, J toggles Mastery Journal, M toggles World Map, P uses potion
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isFormField = Boolean(
        target &&
          (target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.tagName === 'SELECT' ||
            target.isContentEditable)
      );

      if (e.key === 'Escape') {
        e.preventDefault();
        if (showSettings) {
          setShowSettings(false);
        } else if (activeFocusedDrill) {
          setActiveFocusedDrill(null);
        } else if (activeChallenge) {
          setActiveChallenge(null);
          setActiveChallengeIsTraining(false);
        } else if (showTimeAttack) {
          setShowTimeAttack(false);
        } else if (showFractionLab) {
          setShowFractionLab(false);
        } else if (showWorldMap) {
          setShowWorldMap(false);
        } else if (showMasteryJournal) {
          setShowMasteryJournal(false);
          setLastDrillBonus(null);
        } else if (showShrineCeremony) {
          setShowShrineCeremony(false);
        } else if (showHelp) {
          setShowHelp(false);
        } else if (showInventory) {
          setShowInventory(false);
        } else if (screenState === 'DIALOGO') {
          const closingNpc = activeNpc;
          setScreenState('EXPLORACAO');
          setActiveNpc(null);
          handleTutorialTotemDialogueClosed(closingNpc);
        } else if (screenState === 'MINIJOGO') {
          setScreenState('EXPLORACAO');
          setActiveNpc(null);
        } else if (screenState === 'EXPLORACAO') {
          openSettingsModal('AUDIO');
        }
        return;
      }

      if (isFormField) return;

      if (e.shiftKey && e.key.toLowerCase() === 'm') {
        e.preventDefault();
        handleToggleSound();
      } else if (
        e.key.toLowerCase() === 'm' &&
        (screenState === 'EXPLORACAO' || screenState === 'DIALOGO') &&
        !showSettings &&
        !showFractionLab &&
        !showTimeAttack &&
        !activeFocusedDrill &&
        !activeChallenge &&
        !showInventory &&
        !showHelp &&
        !showShrineCeremony &&
        !showMasteryJournal &&
        !showTutorialStep3Challenge
      ) {
        e.preventDefault();
        if (showWorldMap) {
          Som.click();
          setShowWorldMap(false);
        } else {
          openWorldMap();
        }
      } else if (
        e.key.toLowerCase() === 'j' &&
        (screenState === 'EXPLORACAO' || screenState === 'DIALOGO') &&
        !showSettings &&
        !showFractionLab &&
        !showTimeAttack &&
        !activeFocusedDrill &&
        !activeChallenge &&
        !showInventory &&
        !showHelp &&
        !showShrineCeremony &&
        !showWorldMap &&
        !showTutorialStep3Challenge
      ) {
        e.preventDefault();
        setShowMasteryJournal((prev) => {
          const next = !prev;
          if (next) {
            setMasteryJournalInitialTab('OVERVIEW');
            Som.journalOpen();
          } else {
            Som.click();
            setLastDrillBonus(null);
          }
          return next;
        });
      } else if (
        e.key.toLowerCase() === 'l' &&
        screenState === 'EXPLORACAO' &&
        !showSettings &&
        !showTimeAttack &&
        !activeFocusedDrill &&
        !activeChallenge &&
        !showInventory &&
        !showHelp &&
        !showShrineCeremony &&
        !showWorldMap &&
        !showMasteryJournal &&
        !showTutorialStep3Challenge
      ) {
        e.preventDefault();
        setShowFractionLab((prev) => {
          const next = !prev;
          if (next) {
            Som.journalOpen();
          } else {
            Som.click();
          }
          return next;
        });
      } else if (
        e.key.toLowerCase() === 't' &&
        screenState === 'EXPLORACAO' &&
        !showSettings &&
        !showFractionLab &&
        !activeFocusedDrill &&
        !activeChallenge &&
        !showInventory &&
        !showHelp &&
        !showShrineCeremony &&
        !showWorldMap &&
        !showMasteryJournal &&
        !showTutorialStep3Challenge
      ) {
        e.preventDefault();
        setShowTimeAttack((prev) => {
          const next = !prev;
          if (next) {
            Som.journalOpen();
          } else {
            Som.click();
          }
          return next;
        });
      } else if (
        e.key.toLowerCase() === 'p' &&
        screenState === 'EXPLORACAO' &&
        !showSettings &&
        !showFractionLab &&
        !showTimeAttack &&
        !showInventory &&
        !showHelp &&
        !showShrineCeremony &&
        !showMasteryJournal &&
        !showWorldMap &&
        !activeFocusedDrill &&
        !activeChallenge
      ) {
        triggerUsePotion();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    showSettings,
    showFractionLab,
    showTimeAttack,
    activeFocusedDrill,
    activeChallenge,
    showWorldMap,
    showMasteryJournal,
    showShrineCeremony,
    showInventory,
    showHelp,
    showTutorialStep3Challenge,
    screenState,
    activeNpc,
    potionsCount,
    player,
    openWorldMap,
    openSettingsModal,
    handleToggleSound,
    handleTutorialTotemDialogueClosed,
  ]);

  // Handle interacting with an NPC
  const handleInteractNPC = (npc: NPC) => {
    Som.click();
    const isImportantDialogue =
      Boolean(npc.teamId) ||
      Boolean(npc.isShrineGuardian) ||
      Boolean(npc.isShrineAltar) ||
      (!npc.villagerId && !npc.isSignpost && !npc.isLeaderboard);
    if (isImportantDialogue) {
      Som.duckMusic(400, 0.4);
    }
    setActiveNpc(npc);
    setScreenState('DIALOGO');
  };

  const handleSelectTeam = (team: TeamId) => {
    Som.vitoria();
    setTeam(team);
    setCelebrateTrigger((n) => n + 1);
    const meta = TEAM_METADATA[team];
    showNotificationMessage(`Você agora defende a ${meta.teamName} (${meta.leaderName})! ${meta.motto}`);
    setScreenState('EXPLORACAO');
    setActiveNpc(null);
  };

  const handleAcceptDelivery = (villagerId: string) => {
    const giver = getVillagerById(villagerId);
    if (!giver || !giver.deliverySpec) return;
    if (villagerQuestStates[giver.questId] === 'COMPLETED') return;

    Som.coleta();
    markQuestInProgress(giver.questId);
    showNotificationMessage(
      `Encomenda aceita: leve ${giver.deliverySpec.itemName} para ${giver.deliverySpec.targetVillagerName} (${giver.deliverySpec.targetBiomeLabel})!`
    );
  };

  const handleCompleteDelivery = (giverVillagerId: string) => {
    const giver = getVillagerById(giverVillagerId);
    if (!giver) return;

    Som.vitoria();
    setCelebrateTrigger((n) => n + 1);
    unlockTrophy(giver.questId);
    showCornerTrophyToast(giver.trophyName, giver.biomeLabel, SIDE_QUEST_TROPHY_POINTS);
    showNotificationMessage(
      `Troféu conquistado: ${giver.trophyName}! (+${SIDE_QUEST_TROPHY_POINTS} pts para a equipa!)`
    );
  };

  const openShrineCeremony = useCallback((skipIntro = false) => {
    Som.click();
    setShowInventory(false);
    setShowHelp(false);
    setShowMasteryJournal(false);
    setShowWorldMap(false);
    setShowFractionLab(false);
    setActiveFocusedDrill(null);
    setActiveChallenge(null);
    setActiveChallengeIsTraining(false);
    setCeremonySkipIntro(skipIntro);
    setShowShrineCeremony(true);
  }, []);

  const openMasteryJournal = useCallback(() => {
    Som.journalOpen();
    setShowInventory(false);
    setShowHelp(false);
    setShowShrineCeremony(false);
    setShowWorldMap(false);
    setShowFractionLab(false);
    setMasteryJournalInitialTab('OVERVIEW');
    setShowMasteryJournal(true);
  }, []);

  const openAchievementsShowcase = useCallback(() => {
    Som.journalOpen();
    setShowInventory(false);
    setShowHelp(false);
    setShowShrineCeremony(false);
    setShowWorldMap(false);
    setShowFractionLab(false);
    setMasteryJournalInitialTab('ACHIEVEMENTS');
    setShowMasteryJournal(true);
  }, []);

  const handleStartFocusedTraining = useCallback(
    (conceptId: ConceptCategoryId, count: 5 | 8 = 5) => {
      const stat = persistedState.conceptStats[conceptId];
      const previousAccuracy =
        stat && stat.attempts > 0 ? Math.round((stat.correct / stat.attempts) * 100) : null;

      setShowMasteryJournal(false);
      setShowInventory(false);
      setShowHelp(false);
      setShowShrineCeremony(false);
      setShowWorldMap(false);
      setShowFractionLab(false);
      setActiveChallenge(null);
      setActiveChallengeIsTraining(false);
      setLastDrillBonus(null);
      setActiveFocusedDrill({
        conceptId,
        count,
        previousAccuracy,
      });
    },
    [persistedState.conceptStats]
  );

  const handleFocusedDrillComplete = useCallback(
    (summary: FocusedDrillSummary) => {
      awardMasteryXp(summary.xpEarned);
      setLastDrillBonus(summary);
      setCelebrateTrigger((n) => n + 1);
      if (summary.sessionAccuracyPct === 100 && summary.totalCorrect >= summary.totalQuestions) {
        triggerAchievementCheck({ focusedDrillPerfect: true });
      }
      const spec = CONCEPT_CATEGORY_SPECS.find((s) => s.id === summary.conceptId);
      showNotificationMessage(
        `Treino Focado em ${spec?.shortTitle ?? 'Frações'} concluído: ${summary.sessionAccuracyPct}% de precisão (+${summary.xpEarned} XP)!`
      );
    },
    [awardMasteryXp, triggerAchievementCheck]
  );

  const handleReturnFromDrillToJournal = useCallback(() => {
    setActiveFocusedDrill(null);
    Som.journalOpen();
    setMasteryJournalInitialTab('OVERVIEW');
    setShowMasteryJournal(true);
  }, []);

  const handleBiomeIdVisit = useCallback(
    (biomeId: BiomeId) => {
      setWorldMapBiomeId(biomeId);
      const isNew = markBiomeVisited(biomeId);
      if (isTutorialActive && tutorialStep === 4 && biomeId !== 'PRACA_CENTRAL') {
        finishTutorialWithReward();
      }
      if (isNew) {
        const spec = getWorldBiomeSpec(biomeId);
        showNotificationMessage(
          `Novo bioma descoberto: ${spec.name}! Viagem rápida desbloqueada no Mapa [M].`
        );
      }
    },
    [markBiomeVisited, isTutorialActive, tutorialStep, finishTutorialWithReward]
  );

  const handleWorldMapFastTravel = useCallback(
    (biomeId: BiomeId) => {
      const spec = getWorldBiomeSpec(biomeId);
      const safePos = resolvePassableAround(
        spec.spawnTile.x * mapManager.TILE_SIZE,
        spec.spawnTile.y * mapManager.TILE_SIZE
      );
      Som.fastTravelTeleport();
      setShowWorldMap(false);
      transitionTo(
        'EXPLORACAO',
        () => {
          movementVfx.clear();
          setActiveNpc(null);
          setActiveFocusedDrill(null);
          setActiveChallenge(null);
          setShowInventory(false);
          setShowHelp(false);
          setShowShrineCeremony(false);
          setShowMasteryJournal(false);
          setShowFractionLab(false);
          setWorldMapBiomeId(biomeId);
          playerPosRef.current = { x: safePos.x, y: safePos.y, direcao: 'down' };
          setPlayer((prev) => ({
            ...prev,
            x: safePos.x,
            y: safePos.y,
            andando: false,
            direcao: 'down',
          }));
          updatePlayerPos({ x: safePos.x, y: safePos.y, biome: spec.biomeType }, true);
          const tileX = Math.floor((safePos.x + 16) / mapManager.TILE_SIZE);
          const tileY = Math.floor((safePos.y + 16) / mapManager.TILE_SIZE);
          const arrivalZone = mapManager.getBiomeAt(tileX, tileY);
          worldAtmosphere.onFastTravel(biomeId);
          handleBiomeChange(arrivalZone);
          Som.biomeArrivalChime(biomeId);
          showNotificationMessage(`Viagem Rápida: chegou a ${spec.name}!`);
        },
        {
          title: spec.name.toUpperCase(),
          subtitle: `${spec.compass} · Viagem Rápida`,
        },
        'iris'
      );
    },
    [
      handleBiomeChange,
      mapManager,
      movementVfx,
      resolvePassableAround,
      transitionTo,
      updatePlayerPos,
      worldAtmosphere,
    ]
  );

  const handleFastTravel = useCallback(
    (biome: BiomeType) => {
      const targets: Record<BiomeType, { x: number; y: number }> = {
        VILA: { x: 60 * 48, y: 45 * 48 },
        BAMBU: { x: 22 * 48, y: 24 * 48 },
        NEVE: { x: 60 * 48, y: 18 * 48 },
        LAGO_LOTUS: { x: 24 * 48, y: 67 * 48 },
        PALACIO_AGUA: { x: 98 * 48, y: 80 * 48 },
        CIDADE_SKATE: { x: 95 * 48, y: 58 * 48 },
        DESERTO: { x: 62 * 48, y: 81 * 48 },
        LAVA: { x: 95 * 48, y: 20 * 48 },
      };
      const raw = targets[biome] ?? DEFAULT_SAFE_PLAYER_POS;
      const safePos = resolvePassableAround(raw.x, raw.y);
      Som.fastTravelTeleport();
      unlockFreeRoam();
      transitionTo(
        'EXPLORACAO',
        () => {
          movementVfx.clear();
          setActiveNpc(null);
          setActiveFocusedDrill(null);
          setActiveChallenge(null);
          setShowInventory(false);
          setShowHelp(false);
          setShowShrineCeremony(false);
          setShowMasteryJournal(false);
          setShowWorldMap(false);
          setShowFractionLab(false);
          playerPosRef.current = { x: safePos.x, y: safePos.y, direcao: 'down' };
          setPlayer((prev) => ({
            ...prev,
            x: safePos.x,
            y: safePos.y,
            andando: false,
            direcao: 'down',
          }));
          updatePlayerPos({ x: safePos.x, y: safePos.y, biome }, true);
          const tileX = Math.floor((safePos.x + 16) / mapManager.TILE_SIZE);
          const tileY = Math.floor((safePos.y + 16) / mapManager.TILE_SIZE);
          const arrivalZone = mapManager.getBiomeAt(tileX, tileY);
          const arrivalBiomeId = resolveBiomeIdFromZoneAndCoords(arrivalZone, tileX, tileY);
          setWorldMapBiomeId(arrivalBiomeId);
          worldAtmosphere.onFastTravel(arrivalBiomeId);
          showNotificationMessage(`Viagem Rápida: chegou a ${getBiomeDisplayName(biome)}!`);
        },
        {
          title: getBiomeDisplayName(biome).toUpperCase(),
          subtitle: 'Viagem Rápida',
        },
        'iris'
      );
    },
    [mapManager, movementVfx, resolvePassableAround, transitionTo, unlockFreeRoam, updatePlayerPos, worldAtmosphere]
  );

  // Dispara revanche direta de Campeão quando selecionada no Santuário / Modo Exploração Livre
  useEffect(() => {
    if (!pendingChampionReplay) return;
    const targetBiome = scrollIdToBiome(pendingChampionReplay);
    const spec = CHAMPION_SCROLLS.find((s) => s.id === pendingChampionReplay);
    clearPendingChampionReplay();
    if (!targetBiome) return;

    const champNpc = npcs.find(
      (n) =>
        n.biome === targetBiome &&
        !n.villagerId &&
        !n.isSignpost &&
        !n.teamId &&
        !n.isLeaderboard &&
        !n.isShrineAltar &&
        !n.isShrineGuardian
    );
    if (!champNpc) return;

    setShowInventory(false);
    setShowHelp(false);
    setShowShrineCeremony(false);
    setActiveChallenge(null);
    setActiveNpc(champNpc);
    transitionTo('MINIJOGO', undefined, {
      title: `REVANCHE: ${spec?.sport.toUpperCase() ?? 'DESAFIO'}`,
      subtitle: `${champNpc.nome} aguarda na arena sagrada`,
      badge: `PROVÍNCIA ${champNpc.biome}`,
    });
  }, [pendingChampionReplay, clearPendingChampionReplay, npcs, transitionTo]);

  const handleSolveVillagerFraction = (villagerId: string, correct: boolean) => {
    const villager = getVillagerById(villagerId);
    if (!villager) return;

    const conceptId = resolveConceptForChallenge(
      villager.questId,
      villager.biome,
      villager.biomeLabel
    );
    recordConceptAttempt({
      conceptId,
      isCorrect: correct,
      responseTimeMs: 4000,
    });

    if (correct) {
      if (villagerQuestStates[villager.questId] === 'COMPLETED') return;
      Som.vitoria();
      setCelebrateTrigger((n) => n + 1);
      updateSession((prev) => ({
        ...prev,
        solvedFractionsCount: prev.solvedFractionsCount + 1,
      }));
      unlockTrophy(villager.questId);
      showNotificationMessage(
        `Troféu conquistado: ${villager.trophyName}! (+${SIDE_QUEST_TROPHY_POINTS} pts para a equipa!)`
      );
    } else {
      Som.danoSofrido();
      setMistakeEmoteTrigger((n) => n + 1);
      if (villagerQuestStates[villager.questId] !== 'COMPLETED') {
        markQuestInProgress(villager.questId);
      }
    }
  };

  const handleChallengeStepAttempt = useCallback(
    (telemetry: StepAttemptTelemetry) => {
      if (!telemetry.isCorrect) {
        setMistakeEmoteTrigger((n) => n + 1);
      }
      const conceptId = resolveConceptForChallenge(
        telemetry.challenge.id,
        telemetry.challenge.biome,
        telemetry.challenge.biomeLabel
      );
      recordConceptAttempt({
        conceptId,
        isCorrect: telemetry.isCorrect,
        responseTimeMs: telemetry.responseTimeMs,
        mistake: telemetry.isCorrect
          ? undefined
          : {
              challengeId: telemetry.challenge.id,
              challengeTitle: telemetry.challenge.title,
              biomeLabel: telemetry.challenge.biomeLabel,
              question: telemetry.question,
              chosenAnswer: telemetry.chosenAnswer,
              correctAnswer: telemetry.correctAnswer,
              explanation: telemetry.explanation,
            },
      });
    },
    [recordConceptAttempt]
  );

  const handleChallengeSuccess = (challenge: FractionChallenge) => {
    if (activeChallengeIsTraining) {
      const conceptId = resolveConceptForChallenge(
        challenge.id,
        challenge.biome,
        challenge.biomeLabel
      );
      const spec = CONCEPT_CATEGORY_SPECS.find((s) => s.id === conceptId);
      Som.vitoria();
      showNotificationMessage(
        `Treino focado concluído em ${spec?.shortTitle ?? challenge.biomeLabel}!`
      );
      setActiveChallenge(null);
      setActiveChallengeIsTraining(false);
      return;
    }

    if (villagerQuestStates[challenge.id] !== 'COMPLETED') {
      Som.vitoria();
      setCelebrateTrigger((n) => n + 1);
      updateSession((prev) => ({
        ...prev,
        solvedFractionsCount: prev.solvedFractionsCount + 1,
      }));
      unlockTrophy(challenge.id);
      showCornerTrophyToast(challenge.trophyName, challenge.biomeLabel, SIDE_QUEST_TROPHY_POINTS);
      showNotificationMessage(
        challenge.id === 'q_bamboo_woodcutter'
          ? `Cerca do Dojo reparada! Troféu conquistado: ${challenge.trophyName}! (+${SIDE_QUEST_TROPHY_POINTS} pts)`
          : challenge.id === 'q_bamboo_kodama'
          ? `Os irmãos Kodama reencontraram-se! Troféu conquistado: ${challenge.trophyName}! (+${SIDE_QUEST_TROPHY_POINTS} pts)`
          : challenge.id === 'q_bamboo_tea_master'
          ? `O Chá da Concentração perfuma a floresta! Troféu conquistado: ${challenge.trophyName}! (+${SIDE_QUEST_TROPHY_POINTS} pts)`
          : challenge.id === 'q_tanooki_ramen_chef'
          ? `O letreiro de Ramen brilha no máximo! Troféu conquistado: ${challenge.trophyName}! (+${SIDE_QUEST_TROPHY_POINTS} pts)`
          : challenge.id === 'q_tanooki_skater_apprentice'
          ? `Ponta mandou um kickflip na pista! Troféu conquistado: ${challenge.trophyName}! (+${SIDE_QUEST_TROPHY_POINTS} pts)`
          : challenge.id === 'q_mountain_ainu_climber'
          ? `Corda com mosquetões fixada no trilho alpino! Troféu conquistado: ${challenge.trophyName}! (+${SIDE_QUEST_TROPHY_POINTS} pts)`
          : challenge.id === 'q_mountain_yukionna'
          ? `A ponte de gelo azul translúcido brilha sobre a fenda norte! Troféu conquistado: ${challenge.trophyName}! (+${SIDE_QUEST_TROPHY_POINTS} pts)`
          : challenge.id === 'q_mountain_onsen_guardian'
          ? `As termas Onsen borbulham com 3 Nihonzaru felizes! Troféu conquistado: ${challenge.trophyName}! (+${SIDE_QUEST_TROPHY_POINTS} pts)`
          : challenge.id === 'q_lava_kitsune_blacksmith'
          ? `A forja vulcânica de Homura arde com brilho dourado! Troféu conquistado: ${challenge.trophyName}! (+${SIDE_QUEST_TROPHY_POINTS} pts)`
          : challenge.id === 'q_lava_rugby_coach'
          ? `Os espiritinhos de brasa treinam passes no relvado tático! Troféu conquistado: ${challenge.trophyName}! (+${SIDE_QUEST_TROPHY_POINTS} pts)`
          : challenge.id === 'q_lava_obsidian_alchemist'
          ? `Os 3 caldeirões alquímicos da Kagura borbulham em ciano-magma! Troféu conquistado: ${challenge.trophyName}! (+${SIDE_QUEST_TROPHY_POINTS} pts)`
          : challenge.id === 'q_lotus_kappa_fisher'
          ? `As carpas Koi saltam junto ao cais do Genji! Troféu conquistado: ${challenge.trophyName}! (+${SIDE_QUEST_TROPHY_POINTS} pts)`
          : challenge.id === 'q_lotus_priestess'
          ? `As flores de lótus iluminaram a ponte da Hinata! Troféu conquistado: ${challenge.trophyName}! (+${SIDE_QUEST_TROPHY_POINTS} pts)`
          : challenge.id === 'q_beach_samurai_archer'
          ? `As flechas do Mestre Kenji cravaram-se nos alvos de palha! Troféu conquistado: ${challenge.trophyName}! (+${SIDE_QUEST_TROPHY_POINTS} pts)`
          : challenge.id === 'q_beach_boat_builder'
          ? `O barco wasen do Takumi desliza pelas ondas da enseada! Troféu conquistado: ${challenge.trophyName}! (+${SIDE_QUEST_TROPHY_POINTS} pts)`
          : challenge.id === 'q_beach_pearl_diver'
          ? `As 3 tinas de pérolas da Shiori flutuam e cintilam na enseada! Troféu conquistado: ${challenge.trophyName}! (+${SIDE_QUEST_TROPHY_POINTS} pts)`
          : challenge.id === 'q_tropical_kijimuna_runner'
          ? `As tochas de bambu e flâmulas da Trilha da Maratona acenderam! Troféu conquistado: ${challenge.trophyName}! (+${SIDE_QUEST_TROPHY_POINTS} pts)`
          : challenge.id === 'q_tropical_banyan_botanist'
          ? `Hibiscos dourados e pirilampos iluminaram a Baniana Sagrada! Troféu conquistado: ${challenge.trophyName}! (+${SIDE_QUEST_TROPHY_POINTS} pts)`
          : challenge.id === 'q_tropical_taiko_drummer'
          ? `O grande tambor Taiko do Ren ressoa com ondas douradas pela praia! Troféu conquistado: ${challenge.trophyName}! (+${SIDE_QUEST_TROPHY_POINTS} pts)`
          : challenge.id === 'q_tropical_lighthouse_keeper'
          ? `A lanterna do Farol Costeiro acendeu e varre o oceano sul! Troféu conquistado: ${challenge.trophyName}! (+${SIDE_QUEST_TROPHY_POINTS} pts)`
          : `Troféu conquistado: ${challenge.trophyName}! (+${SIDE_QUEST_TROPHY_POINTS} pts para a equipa!)`
      );
    } else if (freeRoamUnlocked) {
      Som.vitoria();
      showNotificationMessage(`Treino concluído! Você revisitou "${challenge.title}" sem perder seus troféus!`);
    }
    setActiveChallenge(null);
    setActiveChallengeIsTraining(false);
  };

  const handleChallengeWrongAttempt = (challenge: FractionChallenge) => {
    if (!activeChallengeIsTraining && villagerQuestStates[challenge.id] !== 'COMPLETED') {
      markQuestInProgress(challenge.id);
    }
  };

  const handleStartCombat = () => {
    if (!activeNpc) return;

    if (activeNpc.isTimeAttackHost) {
      setScreenState('EXPLORACAO');
      setActiveNpc(null);
      openTimeAttack();
      return;
    }

    if (activeNpc.isShrineAltar || activeNpc.isShrineGuardian) {
      if (defeatedChampions.length >= 7) {
        setScreenState('EXPLORACAO');
        setActiveNpc(null);
        openShrineCeremony(false);
      } else {
        transitionTo('EXPLORACAO', () => setActiveNpc(null));
      }
      return;
    }

    if (activeNpc.villagerId) {
      const challengeToLaunch = mapManager.interactionManager.getVillagerChallengeLaunch(
        activeNpc,
        villagerQuestStates,
        freeRoamUnlocked
      );
      setScreenState('EXPLORACAO');
      setActiveNpc(null);
      if (challengeToLaunch) {
        setActiveChallengeIsTraining(false);
        setActiveChallenge(challengeToLaunch);
      }
      return;
    }

    if (activeNpc.biome === 'VILA' || activeNpc.teamId || activeNpc.isLeaderboard || activeNpc.isSignpost) {
      const closingNpc = activeNpc;
      transitionTo('EXPLORACAO', () => {
        setActiveNpc(null);
        handleTutorialTotemDialogueClosed(closingNpc);
      });
      return;
    }

    const sportName =
      activeNpc.biome === 'BAMBU' ? 'Tênis de Mesa'
      : activeNpc.biome === 'NEVE' ? 'Escalada da Fenda'
      : activeNpc.biome === 'DESERTO' ? 'Maratona Final dos Kijimuna'
      : activeNpc.biome === 'PALACIO_AGUA' ? 'Natação Artística'
      : activeNpc.biome === 'CIDADE_SKATE' ? 'Skate Street'
      : activeNpc.biome === 'LAGO_LOTUS' ? 'Arco e Flecha'
      : activeNpc.biome === 'LAVA' ? 'Rugby Vulcânico' : 'Desafio Esportivo';

    transitionTo('MINIJOGO', undefined, {
      title: `ARENA: ${sportName.toUpperCase()}`,
      subtitle: `${activeNpc.nome} aguarda na quadra sagrada`,
      badge: `PROVÍNCIA ${activeNpc.biome}`,
    });
  };

  const handleVictory = (options?: { stayOnIsland?: boolean; flawless?: boolean }) => {
    if (!activeNpc) return;

    Som.vitoria();
    const alreadyHad = defeatedChampions.includes(activeNpc.biome);
    const nextScrollTotal = alreadyHad ? defeatedChampions.length : defeatedChampions.length + 1;
    const isFinalBoss = nextScrollTotal >= 7;
    const stayOnIsland = Boolean(
      options && typeof options === 'object' && 'stayOnIsland' in options && options.stayOnIsland
    );

    unlockScroll(activeNpc.biome);
    if (options?.flawless) {
      triggerAchievementCheck({ flawlessBossVictory: true });
    }

    if (isFinalBoss && !stayOnIsland) {
      updateSession((prev) => ({
        ...prev,
        playerLevel: Math.max(prev.playerLevel, 1 + nextScrollTotal),
      }));
      setPlayer((prev) => ({ ...prev, cristais: 7 }));
      transitionTo('WIN_GAME', () => setActiveNpc(null));
    } else {
      const nextLevel = Math.max(player.level + (alreadyHad ? 0 : 1), 1 + nextScrollTotal);
      updateSession((prev) => ({
        ...prev,
        playerLevel: nextLevel,
      }));
      setPlayer((prev) => ({
        ...prev,
        cristais: nextScrollTotal,
        level: nextLevel,
      }));
      const isKijimunaVictory = activeNpc.biome === 'DESERTO';
      const champName = activeNpc.nome;
      transitionTo('EXPLORACAO', () => {
        setCelebrateTrigger((n) => n + 1);
        showNotificationMessage(
          isKijimunaVictory
            ? 'Vitória épica na Maratona Final dos Kijimuna! O 7º Pergaminho Sagrado acendeu o último pedestal da Praça Central!'
            : `Vitória espetacular contra ${champName}! Conquistou o Pergaminho Sagrado (${nextScrollTotal}/7)!`
        );
        setActiveNpc(null);
      });
    }
  };

  const handleDefeat = (damageTaken: number) => {
    setMistakeEmoteTrigger((n) => n + 1);
    const nextHp = player.hp - damageTaken;
    if (nextHp <= 0) {
      transitionTo('EXPLORACAO', () => {
        movementVfx.clear();
        playerPosRef.current = {
          x: DEFAULT_SAFE_PLAYER_POS.x,
          y: DEFAULT_SAFE_PLAYER_POS.y,
          direcao: 'down',
        };
        setPlayer((prev) => ({
          ...prev,
          hp: 100,
          x: DEFAULT_SAFE_PLAYER_POS.x,
          y: DEFAULT_SAFE_PLAYER_POS.y,
        }));
        updatePlayerPos(DEFAULT_SAFE_PLAYER_POS, true);
        updateSession((prev) => ({ ...prev, potionsCount: 2, playerHp: 100 }));
        showNotificationMessage('Sua energia esgotou! Você descansou na Vila Central e recuperou todas as forças.');
        Som.danoSofrido();
        setActiveNpc(null);
      });
    } else {
      updateSession({ playerHp: nextHp });
      setPlayer((prev) => ({ ...prev, hp: nextHp }));
    }
  };

  const resetLocalRuntimeEntities = useCallback((customPos = DEFAULT_SAFE_PLAYER_POS) => {
    movementVfx.clear();
    const safeStart = resolveValidatedSafePos(customPos.x, customPos.y);
    playerPosRef.current = { x: safeStart.x, y: safeStart.y, direcao: 'down' };
    setPlayer({
      x: safeStart.x,
      y: safeStart.y,
      width: 32,
      height: 32,
      speed: 240,
      hp: 100,
      maxHp: 100,
      level: 1,
      cristais: 0,
      andando: false,
      direcao: 'down',
      timerPasso: 0,
      timerAnimacao: 0,
    });
    setChests(INITIAL_CHESTS);
    setActiveNpc(null);
    setActiveFocusedDrill(null);
    setActiveChallenge(null);
    setShowTutorialStep3Challenge(false);
    if (biomeBannerTimerRef.current) {
      clearTimeout(biomeBannerTimerRef.current);
      biomeBannerTimerRef.current = null;
    }
    setBiomeBannerZone(null);
  }, [movementVfx, resolveValidatedSafePos]);

  // Volta para o Menu Inicial mantendo o save automático intacto
  const handleReturnToTitlePreservingSave = () => {
    Som.click();
    updatePlayerPos(
      {
        x: playerPosRef.current.x,
        y: playerPosRef.current.y,
        biome: persistedState.playerPos.biome,
      },
      true
    );
    transitionTo('MENU', () => {
      setShowInventory(false);
      setShowWorldMap(false);
      setShowFractionLab(false);
      setActiveNpc(null);
    });
  };

  // Limpa completamente o save do localStorage e reinicia no Menu Inicial
  const handleClearSaveAndReset = () => {
    Som.click();
    clearSave();
    transitionTo('MENU', () => {
      setShowInventory(false);
      setShowWorldMap(false);
      setShowFractionLab(false);
      resetLocalRuntimeEntities(DEFAULT_SAFE_PLAYER_POS);
      showNotificationMessage('Save apagado com sucesso. Tudo pronto para uma nova aventura!');
    });
  };

  // Reinicia tudo a partir do zero e entra na ilha (Novo Jogo / Victory Restart)
  const handleStartNewAdventure = useCallback(() => {
    Som.garantirContexto();
    Som.click();
    startNewAdventure();
    transitionTo('EXPLORACAO', () => {
      resetLocalRuntimeEntities(DEFAULT_SAFE_PLAYER_POS);
      showNotificationMessage('Nova aventura iniciada! Encontre os 7 Campeões Sagrados!');
    });
  }, [startNewAdventure, transitionTo, resetLocalRuntimeEntities]);

  const handleContinueSavedAdventure = useCallback(() => {
    Som.garantirContexto();
    Som.click();
    const safePos = resolveValidatedSafePos(persistedState.playerPos.x, persistedState.playerPos.y);
    transitionTo('EXPLORACAO', () => {
      movementVfx.clear();
      playerPosRef.current = { x: safePos.x, y: safePos.y, direcao: 'down' };
      setPlayer((prev) => ({
        ...prev,
        x: safePos.x,
        y: safePos.y,
        hp: session.playerHp,
        level: session.playerLevel,
        cristais: persistedState.scrolls.length,
        andando: false,
      }));
      setChests(
        INITIAL_CHESTS.map((c) => ({
          ...c,
          aberto: session.openedChestIds.includes(c.id),
        }))
      );
      showNotificationMessage(
        `Aventura retomada: ${persistedState.scrolls.length}/7 Pergaminhos · ${persistedState.trophies.length}/${ISLAND_VILLAGERS.length} Troféus!`
      );
    });
  }, [
    persistedState.playerPos.x,
    persistedState.playerPos.y,
    persistedState.scrolls.length,
    persistedState.trophies.length,
    session.playerHp,
    session.playerLevel,
    session.openedChestIds,
    movementVfx,
    resolveValidatedSafePos,
    transitionTo,
  ]);

  // Ressincroniza entidades de runtime quando o jogador troca/importa/reinicia um perfil
  const lastSyncedProfileGenRef = useRef(profileGeneration);
  useEffect(() => {
    if (lastSyncedProfileGenRef.current === profileGeneration) return;
    lastSyncedProfileGenRef.current = profileGeneration;
    const safePos = resolveValidatedSafePos(persistedState.playerPos.x, persistedState.playerPos.y);
    movementVfx.clear();
    playerPosRef.current = { x: safePos.x, y: safePos.y, direcao: 'down' };
    setPlayer((prev) => ({
      ...prev,
      x: safePos.x,
      y: safePos.y,
      hp: session.playerHp,
      level: session.playerLevel,
      cristais: persistedState.scrolls.length,
      andando: false,
      direcao: 'down',
    }));
    setChests(
      INITIAL_CHESTS.map((c) => ({
        ...c,
        aberto: session.openedChestIds.includes(c.id),
      }))
    );
    setActiveNpc(null);
    setActiveFocusedDrill(null);
    setActiveChallenge(null);
  }, [
    profileGeneration,
    persistedState.playerPos.x,
    persistedState.playerPos.y,
    persistedState.scrolls.length,
    session.playerHp,
    session.playerLevel,
    session.openedChestIds,
    movementVfx,
    resolveValidatedSafePos,
  ]);

  // Support spacebar/enter on Menu screen (continues saved game if present, otherwise starts)
  useEffect(() => {
    const handleMenuSkip = (e: KeyboardEvent) => {
      if (
        screenState === 'MENU' &&
        !showSettings &&
        !showHelp &&
        (e.key === ' ' || e.key === 'Enter') &&
        transitionState.phase === 'idle'
      ) {
        const target = e.target as HTMLElement | null;
        if (
          target &&
          (target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.tagName === 'SELECT' ||
            target.tagName === 'BUTTON')
        ) {
          return;
        }
        e.preventDefault();
        if (hasExistingSave) {
          handleContinueSavedAdventure();
        } else {
          Som.garantirContexto();
          Som.click();
          transitionTo('EXPLORACAO', () => {
            showNotificationMessage('Explore a ilha, abra baús e dispute os ralis com os Campeões dos Esportes!');
          });
        }
      }
    };
    window.addEventListener('keydown', handleMenuSkip);
    return () => window.removeEventListener('keydown', handleMenuSkip);
  }, [screenState, showSettings, showHelp, transitionState.phase, transitionTo, hasExistingSave, handleContinueSavedAdventure]);

  return (
    <MotionConfig reducedMotion={reducedMotion ? 'always' : 'user'}>
    <div
      data-reduced-motion={String(reducedMotion)}
      data-high-contrast={String(highContrastUI)}
      data-large-text={String(largeText)}
      data-hide-control-hints={String(!showControlHints)}
      className={`relative w-screen min-h-[100dvh] max-h-[100dvh] h-[100dvh] bg-slate-950 flex flex-col items-center justify-center overflow-hidden font-mono select-none ${
        shouldFillStage ? 'p-0' : 'p-0 sm:p-2'
      }`}
      style={{ touchAction: 'none', userSelect: 'none' }}
    >
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-slate-900 via-slate-950 to-black pointer-events-none" />

      <OrientationBanner isPortrait={isPortrait} isTouch={hasTouchCapability} />

      <div
        className={`relative w-full h-full ${
          shouldFillStage
            ? 'max-w-none max-h-none border-0 rounded-none ring-0 shadow-none'
            : 'aspect-[16/9] game-frame-wood border-4 sm:border-6 border-amber-800/90 rounded-2xl shadow-[0_24px_70px_rgba(0,0,0,0.95)] ring-1 ring-amber-500/40'
        } bg-black overflow-hidden flex flex-col justify-between`}
        style={stageContainerStyle}
      >
        {!shouldFillStage && (
          <>
            <div className="absolute top-1.5 left-1.5 w-6 h-6 border-t-2 border-l-2 border-amber-300 pointer-events-none z-50 opacity-90" />
            <div className="absolute top-1.5 right-1.5 w-6 h-6 border-t-2 border-r-2 border-amber-300 pointer-events-none z-50 opacity-90" />
            <div className="absolute bottom-1.5 left-1.5 w-6 h-6 border-b-2 border-l-2 border-amber-300 pointer-events-none z-50 opacity-90" />
            <div className="absolute bottom-1.5 right-1.5 w-6 h-6 border-b-2 border-r-2 border-amber-300 pointer-events-none z-50 opacity-90" />
          </>
        )}

        {/* Title / Opening Screen */}
        {screenState === 'MENU' && (
          <TitleScreen
            onStart={() => {
              Som.garantirContexto();
              Som.click();
              transitionTo('EXPLORACAO', () => {
                showNotificationMessage('Bem-vindo à Ilha! Encontre os 7 Campeões Sagrados!');
              });
            }}
            hasSavedGame={hasExistingSave}
            savedSummary={{
              selectedTeam: persistedState.selectedTeam,
              scrollsCount: persistedState.scrolls.length,
              trophiesCount: persistedState.trophies.length,
              biome: persistedState.playerPos.biome,
            }}
            onContinue={handleContinueSavedAdventure}
            onNewGame={handleStartNewAdventure}
            onOpenHelp={() => setShowHelp(true)}
            onToggleFullscreen={toggleFillScreen}
            isFullscreen={isFullscreenFill}
            onToggleSound={handleToggleSound}
            soundMuted={soundMuted}
            isTouch={showTouchControls}
            onOpenSettings={() => openSettingsModal('AUDIO')}
            activeProfileName={activeProfileName}
          />
        )}

        {/* WIN_GAME Screen */}
        {screenState === 'WIN_GAME' && (
          <VictoryScreen
            player={player}
            defeatedChampions={defeatedChampions}
            potionsCount={potionsCount}
            onContinueExploring={() => {
              unlockFreeRoam();
              handleFastTravel('VILA');
              window.setTimeout(() => openShrineCeremony(false), 380);
            }}
            onRestart={() => {
              Som.click();
              transitionTo('MENU', () => setActiveNpc(null));
            }}
          />
        )}

        {/* Dialog / Chat Box overlay */}
        <AnimatePresence>
          {screenState === 'DIALOGO' && activeNpc && (() => {
            const activeVillagerDef = activeNpc.villagerId
              ? getVillagerById(activeNpc.villagerId)
              : undefined;
            const pendingDeliveriesForTarget = activeNpc.villagerId
              ? activeDeliveries
                  .map((senderId) => getVillagerById(senderId))
                  .filter((v): v is VillagerDefinition =>
                    Boolean(v && v.deliverySpec?.targetVillagerId === activeNpc.villagerId)
                  )
              : [];
            return (
              <DialogueBoxOverlay
                key={activeNpc.villagerId ?? activeNpc.nome}
                npc={activeNpc}
                selectedTeam={selectedTeam}
                onSelectTeam={handleSelectTeam}
                leaderboardStandings={leaderboardStandings}
                villagerDef={activeVillagerDef}
                villagerQuestState={
                  activeVillagerDef
                    ? villagerQuestStates[activeVillagerDef.questId] ?? 'NOT_STARTED'
                    : undefined
                }
                pendingDeliveriesForTarget={pendingDeliveriesForTarget}
                onAcceptDelivery={handleAcceptDelivery}
                onCompleteDelivery={handleCompleteDelivery}
                onSolveVillagerFraction={handleSolveVillagerFraction}
                freeRoamUnlocked={freeRoamUnlocked}
                onOpenTimeAttack={() => {
                  setScreenState('EXPLORACAO');
                  setActiveNpc(null);
                  openTimeAttack();
                }}
                onOpenShrineCeremony={
                  defeatedChampions.length >= 7
                    ? () => {
                        setScreenState('EXPLORACAO');
                        setActiveNpc(null);
                        openShrineCeremony(false);
                      }
                    : undefined
                }
                onOpenVillagerChallenge={(vDef) => {
                  const challengeToLaunch = mapManager.interactionManager.getVillagerChallengeLaunch(
                    {
                      ...activeNpc,
                      villagerId: vDef.id,
                      questId: vDef.questId,
                    },
                    villagerQuestStates,
                    freeRoamUnlocked
                  );
                  setScreenState('EXPLORACAO');
                  setActiveNpc(null);
                  if (challengeToLaunch) {
                    setActiveChallengeIsTraining(false);
                    setActiveChallenge(challengeToLaunch);
                  }
                }}
                onComplete={handleStartCombat}
                isTouch={showTouchControls}
                textSpeed={textSpeed}
                highContrast={highContrastUI}
                reducedMotion={reducedMotion}
                onClose={() => {
                  const closingNpc = activeNpc;
                  setScreenState('EXPLORACAO');
                  setActiveNpc(null);
                  handleTutorialTotemDialogueClosed(closingNpc);
                }}
              />
            );
          })()}
        </AnimatePresence>

        {/* Modal 16-bits do Motor de Desafios de Frações (Treino Focado Procedural & Habitantes) */}
        {activeFocusedDrill ? (
          <FractionChallengeOverlay
            sessionType="focused_drill"
            conceptId={activeFocusedDrill.conceptId}
            drillCount={activeFocusedDrill.count}
            previousConceptAccuracy={activeFocusedDrill.previousAccuracy}
            onStepAttempt={handleChallengeStepAttempt}
            onDrillComplete={handleFocusedDrillComplete}
            onReturnToJournal={handleReturnFromDrillToJournal}
            onClose={() => setActiveFocusedDrill(null)}
          />
        ) : (
          activeChallenge && (
            <FractionChallengeOverlay
              challenge={activeChallenge}
              onSuccess={handleChallengeSuccess}
              onWrongAttempt={handleChallengeWrongAttempt}
              onStepAttempt={handleChallengeStepAttempt}
              isTrainingMode={activeChallengeIsTraining}
              onClose={() => {
                setActiveChallenge(null);
                setActiveChallengeIsTraining(false);
              }}
            />
          )
        )}

        {/* Fraction Battle Arena */}
        {screenState === 'MINIJOGO' && activeNpc && (() => {
          const championMode = mapManager.interactionManager.getChampionMinigameMode(activeNpc);
          if (championMode === 'TENGU_TABLE_TENNIS') {
            return (
              <TenguTableTennisMinigame
                npc={activeNpc}
                isTouch={showTouchControls}
                onVictory={handleVictory}
                onFractionSolved={() => {
                  recordConceptAttempt({
                    conceptId: resolveConceptForBiome(activeNpc.biome),
                    isCorrect: true,
                    responseTimeMs: 4500,
                  });
                  updateSession((prev) => ({
                    ...prev,
                    solvedFractionsCount: prev.solvedFractionsCount + 1,
                  }));
                }}
                onClose={() => {
                  transitionTo('EXPLORACAO', () => {
                    setActiveNpc(null);
                  });
                }}
              />
            );
          }
          if (championMode === 'TANUKI_SKATE') {
            return (
              <TanukiSkateMinigame
                npc={activeNpc}
                isTouch={showTouchControls}
                onVictory={handleVictory}
                onFractionSolved={() => {
                  recordConceptAttempt({
                    conceptId: resolveConceptForBiome(activeNpc.biome),
                    isCorrect: true,
                    responseTimeMs: 4500,
                  });
                  updateSession((prev) => ({
                    ...prev,
                    solvedFractionsCount: prev.solvedFractionsCount + 1,
                  }));
                }}
                onClose={() => {
                  transitionTo('EXPLORACAO', () => {
                    setActiveNpc(null);
                  });
                }}
              />
            );
          }
          if (championMode === 'FUKURO_CLIMBING') {
            return (
              <FukuroClimbingMinigame
                npc={activeNpc}
                isTouch={showTouchControls}
                onVictory={handleVictory}
                onFractionSolved={() => {
                  recordConceptAttempt({
                    conceptId: resolveConceptForBiome(activeNpc.biome),
                    isCorrect: true,
                    responseTimeMs: 4500,
                  });
                  updateSession((prev) => ({
                    ...prev,
                    solvedFractionsCount: prev.solvedFractionsCount + 1,
                  }));
                }}
                onClose={() => {
                  transitionTo('EXPLORACAO', () => {
                    setActiveNpc(null);
                  });
                }}
              />
            );
          }
          if (championMode === 'ONI_RUGBY') {
            return (
              <OniRugbyMinigame
                npc={activeNpc}
                isTouch={showTouchControls}
                onVictory={handleVictory}
                onFractionSolved={() => {
                  recordConceptAttempt({
                    conceptId: resolveConceptForBiome(activeNpc.biome),
                    isCorrect: true,
                    responseTimeMs: 4500,
                  });
                  updateSession((prev) => ({
                    ...prev,
                    solvedFractionsCount: prev.solvedFractionsCount + 1,
                  }));
                }}
                onClose={() => {
                  transitionTo('EXPLORACAO', () => {
                    setActiveNpc(null);
                  });
                }}
              />
            );
          }
          if (championMode === 'OTOHIME_SWIMMING') {
            return (
              <OtohimeSwimmingMinigame
                npc={activeNpc}
                isTouch={showTouchControls}
                onVictory={handleVictory}
                onFractionSolved={() => {
                  recordConceptAttempt({
                    conceptId: resolveConceptForBiome(activeNpc.biome),
                    isCorrect: true,
                    responseTimeMs: 4500,
                  });
                  updateSession((prev) => ({
                    ...prev,
                    solvedFractionsCount: prev.solvedFractionsCount + 1,
                  }));
                }}
                onClose={() => {
                  transitionTo('EXPLORACAO', () => {
                    setActiveNpc(null);
                  });
                }}
              />
            );
          }
          if (championMode === 'YOICHI_ARCHERY') {
            return (
              <YoichiArcheryMinigame
                npc={activeNpc}
                isTouch={showTouchControls}
                onVictory={handleVictory}
                onFractionSolved={() => {
                  recordConceptAttempt({
                    conceptId: resolveConceptForBiome(activeNpc.biome),
                    isCorrect: true,
                    responseTimeMs: 4500,
                  });
                  updateSession((prev) => ({
                    ...prev,
                    solvedFractionsCount: prev.solvedFractionsCount + 1,
                  }));
                }}
                onClose={() => {
                  transitionTo('EXPLORACAO', () => {
                    setActiveNpc(null);
                  });
                }}
              />
            );
          }
          if (championMode === 'KIJIMUNA_MARATHON') {
            return (
              <KijimunaMarathonMinigame
                npc={activeNpc}
                isTouch={showTouchControls}
                onVictory={(opts) =>
                  handleVictory({ stayOnIsland: true, flawless: opts?.flawless })
                }
                onOpenGrandCeremony={(opts) => {
                  unlockScroll('DESERTO');
                  if (opts?.flawless) {
                    triggerAchievementCheck({ flawlessBossVictory: true });
                  }
                  unlockFreeRoam();
                  updateSession((prev) => ({
                    ...prev,
                    playerLevel: Math.max(prev.playerLevel, 8),
                  }));
                  setPlayer((prev) => ({
                    ...prev,
                    cristais: 7,
                    level: Math.max(prev.level, 8),
                  }));
                  transitionTo('WIN_GAME', () => setActiveNpc(null));
                }}
                onFractionSolved={() => {
                  recordConceptAttempt({
                    conceptId: resolveConceptForBiome(activeNpc.biome),
                    isCorrect: true,
                    responseTimeMs: 4500,
                  });
                  updateSession((prev) => ({
                    ...prev,
                    solvedFractionsCount: prev.solvedFractionsCount + 1,
                  }));
                }}
                onClose={() => {
                  transitionTo('EXPLORACAO', () => {
                    setActiveNpc(null);
                  });
                }}
              />
            );
          }
          return (
            <MinijogoScreen
              npc={activeNpc}
              biome={activeNpc.biome}
              playerLevel={player.level}
              onVictory={handleVictory}
              onDefeat={handleDefeat}
              onFractionSolved={() => {
                recordConceptAttempt({
                  conceptId: resolveConceptForBiome(activeNpc.biome),
                  isCorrect: true,
                  responseTimeMs: 4500,
                });
                updateSession((prev) => ({
                  ...prev,
                  solvedFractionsCount: prev.solvedFractionsCount + 1,
                }));
              }}
              onClose={() => {
                transitionTo('EXPLORACAO', () => {
                  setActiveNpc(null);
                });
              }}
              onCreateExplosion={(x, y, color) => {
                const explosionSparks: Particle[] = [];
                for (let i = 0; i < 20; i++) {
                  const angle = Math.random() * Math.PI * 2;
                  const spd = 60 + Math.random() * 120;
                  explosionSparks.push({
                    x,
                    y,
                    vx: Math.cos(angle) * spd,
                    vy: Math.sin(angle) * spd,
                    cor: color,
                    tamanho: 2 + Math.random() * 4,
                    vidaMax: 0.4 + Math.random() * 0.4,
                    vida: 0,
                    tipo: 'explosao',
                  });
                }
                setParticles((prev) => [...prev, ...explosionSparks]);
              }}
              onShakeScreen={(dur, force) => {
                if (!reducedMotion) {
                  setShakeState({ duration: dur, force });
                }
              }}
            />
          );
        })()}

        {/* Banner Visual de Entrada de Bioma */}
        <BiomeBanner
          zone={
            (screenState === 'EXPLORACAO' || screenState === 'DIALOGO') &&
            !showInventory &&
            !showWorldMap &&
            !showFractionLab &&
            !showTimeAttack
              ? biomeBannerZone
              : null
          }
        />

        {/* Floating imperial announcement banner */}
        <AnimatePresence>
          {notification && (
            <motion.div
              initial={{ y: -25, opacity: 0, scale: 0.95 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: -20, opacity: 0, scale: 0.95 }}
              className={`absolute ${
                biomeBannerZone ? 'top-[122px] sm:top-[136px]' : 'top-14 sm:top-16'
              } left-1/2 -translate-x-1/2 game-hud-plaque border-2 border-amber-400 text-amber-100 px-4 py-2 rounded-2xl text-[10px] sm:text-[11.5px] font-dialogue font-semibold tracking-wide shadow-[0_12px_36px_rgba(0,0,0,0.95)] z-50 flex items-center gap-2 max-w-[280px] xs:max-w-xs sm:max-w-md pointer-events-none text-center transition-[top] duration-200`}
            >
              <SacredScrollIcon size={16} className="text-amber-300 shrink-0" />
              <span className="leading-snug">{notification}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Toast Dourado de Troféu Conquistado no Canto do Ecrã */}
        <AnimatePresence>
          {cornerTrophyToast && (
            <motion.div
              initial={{ x: 40, opacity: 0, scale: 0.92 }}
              animate={{ x: 0, opacity: 1, scale: 1 }}
              exit={{ x: 40, opacity: 0, scale: 0.92 }}
              className="fixed bottom-4 right-4 z-[65] pointer-events-none bg-[#1c140d] border-3 border-[#facc15] px-3.5 py-2.5 shadow-[0_0_0_2px_#451a03,0_10px_28px_rgba(0,0,0,0.88)] flex items-center gap-3 max-w-[300px]"
            >
              <div className="w-10 h-10 bg-[#78350f] border-2 border-[#fde047] flex items-center justify-center shrink-0">
                <TrophyChaliceIcon size={20} className="text-[#facc15]" />
              </div>
              <div className="min-w-0">
                <div className="font-pixel text-[8px] text-[#fde047] uppercase tracking-wider">
                  TROFÉU DESBLOQUEADO!
                </div>
                <div className="font-dialogue font-bold text-sm text-white leading-tight truncate">
                  {cornerTrophyToast.trophyName}
                </div>
                <div className="font-pixel text-[8px] text-[#86efac] mt-0.5 tabular-nums">
                  {cornerTrophyToast.biomeLabel} • +{cornerTrophyToast.points} PTS
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Global HUD Layout */}
        {(screenState === 'EXPLORACAO' || screenState === 'DIALOGO') && (
          <GameHUD
            playerHp={player.hp}
            playerMaxHp={player.maxHp}
            playerLevel={player.level}
            playerCristais={player.cristais}
            pocoes={potionsCount}
            defeatedChampions={defeatedChampions}
            selectedTeam={selectedTeam}
            completedSideTrophiesCount={completedSideTrophiesCount}
            freeRoamUnlocked={freeRoamUnlocked}
            onOpenShrineCeremony={() => openShrineCeremony(true)}
            onOpenMasteryJournal={openMasteryJournal}
            onOpenAchievements={openAchievementsShowcase}
            unlockedAchievementsCount={Object.keys(unlockedAchievements).length}
            totalAchievementsCount={ACHIEVEMENTS_CATALOG.length}
            onOpenWorldMap={openWorldMap}
            onOpenFractionLab={openFractionLab}
            onOpenTimeAttack={openTimeAttack}
            onUsePotion={triggerUsePotion}
            onOpenHelp={() => setShowHelp(true)}
            onOpenPause={() => openInventoryOverlay('ALL')}
            onOpenInventory={openInventoryOverlay}
            soundMuted={soundMuted}
            onToggleSound={handleToggleSound}
            onToggleFullscreen={toggleFillScreen}
            isFullscreen={isFullscreenFill}
            onOpenSettings={() => openSettingsModal('AUDIO')}
            onTriggerLuckyEmote={() => {
              if (screenState === 'EXPLORACAO') {
                setManualEmoteTrigger((n) => n + 1);
              }
            }}
            isNarrowPortrait={isNarrowPortrait}
          />
        )}

        {/* The World Game Canvas */}
        <GameCanvas
          player={player}
          setPlayer={setPlayer}
          npcs={npcs}
          chests={chests}
          setChests={handleSetChests}
          gameState={screenState}
          isPaused={
            showSettings ||
            showInventory ||
            showHelp ||
            showShrineCeremony ||
            showMasteryJournal ||
            showWorldMap ||
            showFractionLab ||
            showTimeAttack ||
            showTutorialStep3Challenge ||
            activeFocusedDrill !== null ||
            activeChallenge !== null
          }
          onInteractNPC={handleInteractNPC}
          mapManager={mapManager}
          movementVfx={movementVfx}
          particles={particles}
          setParticles={setParticles}
          shakeState={shakeState}
          setShakeState={setShakeState}
          onShowNotification={showNotificationMessage}
          virtualDirection={virtualDir}
          virtualDash={virtualDash}
          celebrateTrigger={celebrateTrigger}
          fillScreen={shouldFillStage}
          onAddPotions={(q) => {
            updateSession((prev) => ({
              ...prev,
              potionsCount: prev.potionsCount + q,
            }));
            showNotificationMessage(`Encontrou +${q} Poção(ões) no Baú! Energia restaurada!`);
          }}
          defeatedChampions={defeatedChampions}
          selectedTeam={selectedTeam}
          solvedFractionsCount={solvedFractionsCount}
          villagerQuestStates={villagerQuestStates}
          pendingDeliveryTargets={pendingDeliveryTargetIds}
          sideQuestTrophiesCount={completedSideTrophiesCount}
          freeRoamUnlocked={freeRoamUnlocked}
          onFastTravel={handleFastTravel}
          onOpenWorldMap={openWorldMap}
          onBiomeIdVisit={handleBiomeIdVisit}
          onInteractionAvailabilityChange={(active, label) => setNearInteraction({ active, label })}
          onBiomeChange={handleBiomeChange}
          onSaveSafePosition={updatePlayerPos}
          isTouch={showTouchControls}
          performanceMode={session.performanceMode}
          playerPosRef={playerPosRef}
          reducedMotion={reducedMotion}
          atmosphereMode={atmosphereMode}
          worldAtmosphere={worldAtmosphere}
          manualEmoteTrigger={manualEmoteTrigger}
          mistakeEmoteTrigger={mistakeEmoteTrigger}
          achievementEmoteTrigger={achievementEmoteTrigger}
          celebrationEvent={celebrationEvent}
          tutorialStep={
            isTutorialActive && screenState === 'EXPLORACAO' ? tutorialStep : null
          }
          onTutorialTargetReached={handleTutorialTargetReached}
        />

        {/* Guia Inicial Interativo na Praça Central (5 passos não-intrusivos) */}
        <OnboardingGuideOverlay
          visible={
            isTutorialActive &&
            (screenState === 'EXPLORACAO' || screenState === 'DIALOGO')
          }
          stepIndex={tutorialStep}
          isTouch={showTouchControls}
          reducedMotion={reducedMotion}
          highContrast={highContrastUI}
          isDialogueOpen={screenState === 'DIALOGO'}
          isAnyModalOpen={
            showSettings ||
            showInventory ||
            showHelp ||
            showShrineCeremony ||
            showMasteryJournal ||
            showWorldMap ||
            showFractionLab ||
            showTimeAttack ||
            activeFocusedDrill !== null ||
            activeChallenge !== null
          }
          step3ChallengeOpen={showTutorialStep3Challenge}
          onOpenStep3Challenge={() => setShowTutorialStep3Challenge(true)}
          onCloseStep3Challenge={() => setShowTutorialStep3Challenge(false)}
          onStep3Solved={(responseTimeMs) => {
            recordConceptAttempt({
              conceptId: 'part_whole_equiv',
              isCorrect: true,
              responseTimeMs,
            });
            updateSession((prev) => ({
              ...prev,
              solvedFractionsCount: prev.solvedFractionsCount + 1,
            }));
            setShowTutorialStep3Challenge(false);
            setCelebrateTrigger((n) => n + 1);
            setTutorialStep(3);
            showNotificationMessage('Muito bem! 2/4 = 1/2 concluído! Agora explore o Diário ou o Mapa.');
          }}
          onStep3WrongAttempt={() => {
            recordConceptAttempt({
              conceptId: 'part_whole_equiv',
              isCorrect: false,
              responseTimeMs: 3000,
            });
            setMistakeEmoteTrigger((n) => n + 1);
          }}
          onOpenJournal={openMasteryJournal}
          onOpenWorldMap={openWorldMap}
          onTravelToBambu={() => {
            handleWorldMapFastTravel('FLORESTA_DE_BAMBU');
            finishTutorialWithReward();
          }}
          onSkipTutorial={() => {
            setShowTutorialStep3Challenge(false);
            skipTutorial();
            showNotificationMessage(
              'Tutorial ignorado. Pode reativá-lo a qualquer momento nas Configurações.'
            );
          }}
        />

        {/* Controlos Táteis Virtuais 16-Bits (D-Pad em Cruz + A + B + Correr; oculta D-Pad durante diálogos) */}
        <TouchControlsOverlay
          visible={
            showTouchControls &&
            (screenState === 'EXPLORACAO' || screenState === 'DIALOGO') &&
            !showSettings &&
            !showInventory &&
            !showHelp &&
            !showShrineCeremony &&
            !showMasteryJournal &&
            !showWorldMap &&
            !showFractionLab &&
            !showTimeAttack &&
            !showTutorialStep3Challenge &&
            activeFocusedDrill === null &&
            activeChallenge === null
          }
          dialogueMode={screenState === 'DIALOGO'}
          onDirectionChange={(dir) => setVirtualDir(dir)}
          onActionPress={() => simulateKeyDown(' ', 'Space')}
          onActionRelease={() => simulateKeyUp(' ', 'Space')}
          onCancelPress={() => {
            simulateKeyDown('Escape', 'Escape');
            simulateKeyUp('Escape', 'Escape');
          }}
          onDashChange={(dashing) => setVirtualDash(dashing)}
          isNearInteraction={nearInteraction.active}
          interactionLabel={nearInteraction.label}
          reducedMotion={reducedMotion}
          tutorialStep={
            isTutorialActive && screenState === 'EXPLORACAO' ? tutorialStep : null
          }
        />

        {/* Mapa-Múndi Interativo 16-Bits e Viagem Rápida */}
        {showWorldMap && (
          <WorldMapOverlay
            currentBiomeId={worldMapBiomeId}
            onClose={() => setShowWorldMap(false)}
            onFastTravel={handleWorldMapFastTravel}
          />
        )}

        {/* Laboratório Interativo de Frações (Sandbox Visual) */}
        {showFractionLab && (
          <FractionLabOverlay onClose={() => setShowFractionLab(false)} />
        )}

        {/* Modo Contrarrelógio & Desafios Rápidos */}
        {showTimeAttack && (
          <TimeAttackOverlay onClose={() => setShowTimeAttack(false)} />
        )}

        {/* Diário de Maestria das Frações e Diagnóstico por Conceito */}
        {showMasteryJournal && (
          <MasteryJournalOverlay
            onClose={() => {
              setShowMasteryJournal(false);
              setLastDrillBonus(null);
            }}
            onStartFocusedTraining={handleStartFocusedTraining}
            onFastTravel={freeRoamUnlocked ? handleFastTravel : undefined}
            lastDrillBonus={lastDrillBonus}
            initialTab={masteryJournalInitialTab}
          />
        )}

        {/* Notificações Toast 16-Bits de Conquistas e Medalhas */}
        <AchievementToastOverlay />

        {/* Cerimónia da Grande Conquista no Santuário dos 7 Pergaminhos */}
        {showShrineCeremony && (
          <ShrineCeremonyOverlay
            onClose={() => setShowShrineCeremony(false)}
            onFastTravel={handleFastTravel}
            skipAnimationInitially={ceremonySkipIntro}
          />
        )}

        {/* Livro de Registo: Overlay de Inventário (7 Pergaminhos + 29 Troféus) e Pausa */}
        <InventoryOverlay
          isOpen={showInventory}
          onClose={() => {
            Som.click();
            setShowInventory(false);
          }}
          onToggleFullscreen={toggleFillScreen}
          isFullscreen={isFullscreenFill}
          onOpenHelp={() => {
            Som.click();
            setShowInventory(false);
            setShowHelp(true);
          }}
          onToggleSound={handleToggleSound}
          soundMuted={soundMuted}
          onReturnToTitle={handleReturnToTitlePreservingSave}
          onClearSaveConfirmed={handleClearSaveAndReset}
          player={player}
          potionsCount={potionsCount}
          heldDeliveryItems={heldDeliveryItems}
          initialFocus={inventoryFocus}
          performanceMode={session.performanceMode}
          onChangePerformanceMode={(mode) => {
            Som.click();
            updateSession({ performanceMode: mode });
          }}
        />

        {/* Instructions / Guia do Campeão Modal */}
        <HelpModal
          isOpen={showHelp}
          onClose={() => {
            Som.click();
            setShowHelp(false);
          }}
        />

        {/* Painel de Configurações, Acessibilidade, Áudio e Perfis */}
        <SettingsModalOverlay
          isOpen={showSettings}
          onClose={() => setShowSettings(false)}
          initialTab={settingsInitialTab}
          onNotify={showNotificationMessage}
          onRestartTutorial={() => {
            setShowTutorialStep3Challenge(false);
            if (
              screenState === 'EXPLORACAO' &&
              (getLiveBiomeId() !== 'PRACA_CENTRAL' ||
                Math.hypot(
                  playerPosRef.current.x - DEFAULT_SAFE_PLAYER_POS.x,
                  playerPosRef.current.y - DEFAULT_SAFE_PLAYER_POS.y
                ) > 260)
            ) {
              handleWorldMapFastTravel('PRACA_CENTRAL');
            }
          }}
        />

        {/* Cinematic Japanese Byōbu Sliding Scene Transition Curtain */}
        <SceneTransition
          phase={transitionState.phase}
          bannerInfo={transitionState.bannerInfo}
          variant={transitionState.variant}
          reducedMotion={reducedMotion}
        />
      </div>
    </div>
    </MotionConfig>
  );
}
