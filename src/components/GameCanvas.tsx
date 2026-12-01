/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Player,
  NPC,
  Chest,
  Particle,
  BiomeType,
  BiomeZone,
  TileType,
  TeamId,
  SideQuestState,
  InteractionPromptState,
  PerformanceMode,
  BiomeId,
  AtmosphereMode,
} from '../types';
import { MapManager } from '../map';
import { CameraController } from '../camera';
import { RenderPipeline, YSortableEntity } from '../renderPipeline';
import { LuckyCharacterRenderer } from '../luckySprite';
import { MovementVfxManager } from '../movementVfx';
import { AtmosphereEngine } from '../atmosphereEngine';
import { WorldAtmosphereController } from '../useWorldAtmosphere';
import { Som } from '../sound';
import { resolveBiomeIdFromZoneAndCoords } from '../useGameState';
import { MiniMap } from './MiniMap';
import {
  CelebratedBiomesState,
  CelebrationRegionId,
  NpcReactionSystem,
  computeCelebratedBiomes,
  getRegionCelebrationBurstAnchor,
} from '../npcReactionSystem';
import {
  TUTORIAL_BAMBU_EXIT_TARGET,
  TUTORIAL_WALK_TARGET,
  isWithinTutorialTarget,
  renderTutorialGroundRing,
  renderTutorialPointerArrow,
} from '../tutorialFlowManager';

interface GameCanvasProps {
  player: Player;
  setPlayer: React.Dispatch<React.SetStateAction<Player>>;
  npcs: NPC[];
  chests: Chest[];
  setChests: React.Dispatch<React.SetStateAction<Chest[]>>;
  gameState: string;
  onInteractNPC: (npc: NPC) => void;
  mapManager: MapManager;
  movementVfx?: MovementVfxManager;
  particles: Particle[];
  setParticles: React.Dispatch<React.SetStateAction<Particle[]>>;
  shakeState: { duration: number; force: number };
  setShakeState: React.Dispatch<React.SetStateAction<{ duration: number; force: number }>>;
  onAddPotions: (count: number) => void;
  onShowNotification?: (msg: string) => void;
  virtualDirection?: { x: number; y: number } | null;
  virtualDash?: boolean;
  celebrateTrigger?: number;
  fillScreen?: boolean;
  defeatedChampions?: BiomeType[];
  selectedTeam?: TeamId | null;
  solvedFractionsCount?: number;
  villagerQuestStates?: Record<string, SideQuestState>;
  pendingDeliveryTargets?: string[];
  sideQuestTrophiesCount?: number;
  onInteractionAvailabilityChange?: (active: boolean, label: string) => void;
  onBiomeChange?: (zone: BiomeZone) => void;
  onSaveSafePosition?: (x: number, y: number, biome: string, immediate?: boolean) => void;
  isPaused?: boolean;
  isTouch?: boolean;
  performanceMode?: PerformanceMode;
  playerPosRef?: React.MutableRefObject<{ x: number; y: number; direcao?: Player['direcao'] }>;
  freeRoamUnlocked?: boolean;
  onFastTravel?: (biome: BiomeType) => void;
  onOpenWorldMap?: () => void;
  onBiomeIdVisit?: (biomeId: BiomeId) => void;
  reducedMotion?: boolean;
  atmosphereMode?: AtmosphereMode;
  worldAtmosphere?: WorldAtmosphereController;
  manualEmoteTrigger?: number;
  mistakeEmoteTrigger?: number;
  achievementEmoteTrigger?: number;
  celebrationEvent?: { id: number; region: CelebrationRegionId } | null;
  tutorialStep?: number | null;
  onTutorialTargetReached?: (stepIndex: number) => void;
}

export const GameCanvas: React.FC<GameCanvasProps> = ({
  player,
  setPlayer,
  npcs,
  chests,
  setChests,
  gameState,
  onInteractNPC,
  mapManager,
  movementVfx,
  particles,
  setParticles,
  shakeState,
  setShakeState,
  onAddPotions,
  onShowNotification,
  virtualDirection = null,
  virtualDash = false,
  celebrateTrigger = 0,
  fillScreen = false,
  defeatedChampions = [],
  selectedTeam = null,
  solvedFractionsCount = 0,
  villagerQuestStates = {},
  pendingDeliveryTargets = [],
  sideQuestTrophiesCount = 0,
  onInteractionAvailabilityChange,
  onBiomeChange,
  onSaveSafePosition,
  isPaused = false,
  isTouch = false,
  performanceMode = 'BALANCED',
  playerPosRef,
  freeRoamUnlocked = false,
  onFastTravel,
  onOpenWorldMap,
  onBiomeIdVisit,
  reducedMotion = false,
  atmosphereMode = 'DYNAMIC',
  worldAtmosphere,
  manualEmoteTrigger = 0,
  mistakeEmoteTrigger = 0,
  achievementEmoteTrigger = 0,
  celebrationEvent = null,
  tutorialStep = null,
  onTutorialTargetReached,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const keysPressed = useRef<{ [key: string]: boolean }>({});
  const requestRef = useRef<number | null>(null);
  const prevTimeRef = useRef<number | null>(null);
  const lastInteractedSportsRef = useRef<{ [key: string]: number }>({});

  // Synchronize mutable states in stable Refs so the continuous physics loop doesn't tear down on every state update
  const playerRef = useRef<Player>(player);
  const chestsRef = useRef<Chest[]>(chests);
  const particlesRef = useRef<Particle[]>(particles);
  const shakeStateRef = useRef<{ duration: number; force: number }>(shakeState);
  const gameStateRef = useRef<string>(gameState);
  const isPausedRef = useRef<boolean>(isPaused);
  const onSaveSafePositionRef = useRef(onSaveSafePosition);
  const virtualDirectionRef = useRef<{ x: number; y: number } | null>(virtualDirection);
  const virtualDashRef = useRef<boolean>(virtualDash);
  const luckyRendererRef = useRef<LuckyCharacterRenderer>(new LuckyCharacterRenderer());
  const fallbackMovementVfxRef = useRef<MovementVfxManager>(new MovementVfxManager());
  const movementVfxRef = useRef<MovementVfxManager>(movementVfx ?? fallbackMovementVfxRef.current);
  const fallbackAtmosphereRef = useRef<AtmosphereEngine | null>(null);
  if (!worldAtmosphere && !fallbackAtmosphereRef.current) {
    fallbackAtmosphereRef.current = new AtmosphereEngine({
      isMobile: isTouch,
      performanceMode: performanceMode as PerformanceMode,
    });
  }
  const atmosphereEngineRef = useRef<AtmosphereEngine>(
    worldAtmosphere?.engine ?? fallbackAtmosphereRef.current!
  );
  const selectedTeamRef = useRef<TeamId | null>(selectedTeam);
  const defeatedChampionsRef = useRef<BiomeType[]>(defeatedChampions);
  const prevDefeatedChampionsRef = useRef<BiomeType[]>(defeatedChampions);
  const solvedFractionsCountRef = useRef<number>(solvedFractionsCount);
  const villagerQuestStatesRef = useRef<Record<string, SideQuestState>>(villagerQuestStates);
  const pendingDeliveryTargetSetRef = useRef<Set<string>>(new Set(pendingDeliveryTargets));
  const sideQuestTrophiesCountRef = useRef<number>(sideQuestTrophiesCount);
  const freeRoamUnlockedRef = useRef<boolean>(freeRoamUnlocked);
  const npcReactionSystemRef = useRef<NpcReactionSystem>(new NpcReactionSystem());
  const celebratedBiomesRef = useRef<CelebratedBiomesState>(
    computeCelebratedBiomes(defeatedChampions, villagerQuestStates)
  );
  const pendingStarEmoteRef = useRef<boolean>(false);
  const pendingMistakeEmoteRef = useRef<boolean>(false);
  const pendingCelebrationRef = useRef<{ id: number; region: CelebrationRegionId } | null>(null);
  const lastHandledCelebrationIdRef = useRef<number>(-1);
  const nearbyVillagerIdRef = useRef<string | null>(null);
  const nearbyCampBannerRef = useRef<{
    key: string;
    bannerX: number;
    bannerY: number;
    actionLabel: string;
  } | null>(null);

  useEffect(() => {
    movementVfxRef.current = movementVfx ?? fallbackMovementVfxRef.current;
  }, [movementVfx]);

  useEffect(() => {
    if (!worldAtmosphere && !fallbackAtmosphereRef.current) {
      fallbackAtmosphereRef.current = new AtmosphereEngine({
        isMobile: isTouch,
        performanceMode: performanceMode as PerformanceMode,
      });
    }
    const engine = worldAtmosphere?.engine ?? fallbackAtmosphereRef.current!;
    atmosphereEngineRef.current = engine;
    engine.configure({
      isMobile: isTouch,
      performanceMode: performanceMode as PerformanceMode,
      reducedMotion,
      atmosphereMode,
    });
  }, [worldAtmosphere, isTouch, performanceMode, reducedMotion, atmosphereMode]);

  useEffect(() => {
    selectedTeamRef.current = selectedTeam;
  }, [selectedTeam]);

  useEffect(() => {
    defeatedChampionsRef.current = defeatedChampions;
    const prevList = prevDefeatedChampionsRef.current;
    for (const champBiome of defeatedChampions) {
      if (!prevList.includes(champBiome)) {
        atmosphereEngineRef.current.emitPedestalStars(champBiome);
      }
    }
    prevDefeatedChampionsRef.current = defeatedChampions;
  }, [defeatedChampions]);

  useEffect(() => {
    solvedFractionsCountRef.current = solvedFractionsCount;
  }, [solvedFractionsCount]);

  useEffect(() => {
    villagerQuestStatesRef.current = villagerQuestStates;
  }, [villagerQuestStates]);

  useEffect(() => {
    celebratedBiomesRef.current = computeCelebratedBiomes(defeatedChampions, villagerQuestStates);
  }, [defeatedChampions, villagerQuestStates]);

  useEffect(() => {
    pendingDeliveryTargetSetRef.current = new Set(pendingDeliveryTargets);
  }, [pendingDeliveryTargets]);

  useEffect(() => {
    sideQuestTrophiesCountRef.current = sideQuestTrophiesCount;
  }, [sideQuestTrophiesCount]);

  useEffect(() => {
    freeRoamUnlockedRef.current = freeRoamUnlocked;
  }, [freeRoamUnlocked]);

  // Click-to-move / Tap-to-move refs
  const clickTargetRef = useRef<{
    x: number;
    y: number;
    originalX: number;
    originalY: number;
    targetNpc?: NPC | null;
    autoInteractCamp?: boolean;
  } | null>(null);
  const isPointerDraggingOnCanvasRef = useRef(false);
  const stuckTimerRef = useRef(0);
  const floatingToastsRef = useRef<{
    id: number;
    text: string;
    x: number;
    y: number;
    life: number;
    maxLife: number;
    color: string;
  }[]>([]);
  const prevMovingRef = useRef(false);
  const performanceModeRef = useRef<PerformanceMode>(performanceMode);
  const reducedMotionRef = useRef<boolean>(reducedMotion);
  const tutorialStepRef = useRef<number | null>(tutorialStep);
  const onTutorialTargetReachedRef = useRef(onTutorialTargetReached);
  const wasPausedInRafRef = useRef(false);
  const lastReactPlayerCoordsRef = useRef<{ x: number; y: number }>({ x: player.x, y: player.y });
  const prevAppParticlesLenRef = useRef<number>(particles.length);
  const sunlightCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const vignetteCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const goldHaloCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    performanceModeRef.current = performanceMode;
  }, [performanceMode]);

  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
  }, [reducedMotion]);

  useEffect(() => {
    tutorialStepRef.current = tutorialStep;
  }, [tutorialStep]);

  useEffect(() => {
    onTutorialTargetReachedRef.current = onTutorialTargetReached;
  }, [onTutorialTargetReached]);

  useEffect(() => {
    virtualDirectionRef.current = virtualDirection;
  }, [virtualDirection]);

  useEffect(() => {
    virtualDashRef.current = virtualDash;
  }, [virtualDash]);

  useEffect(() => {
    if (celebrateTrigger > 0) {
      luckyRendererRef.current.triggerCelebrate(2400);
      atmosphereEngineRef.current.emitGoldenStars(
        playerRef.current.x + 16,
        playerRef.current.y + 12,
        12
      );
      npcReactionSystemRef.current.triggerAchievementStarEmote(performance.now());
    }
  }, [celebrateTrigger]);

  const dispatchCelebrationEffect = (region: CelebrationRegionId) => {
    const now = performance.now();
    npcReactionSystemRef.current.update({
      nowMs: now,
      playerX: playerRef.current.x,
      playerY: playerRef.current.y,
      npcs,
      defeatedChampions: defeatedChampionsRef.current,
      selectedTeam: selectedTeamRef.current,
      villagerQuestStates: villagerQuestStatesRef.current,
      pendingDeliveryTargets: pendingDeliveryTargetSetRef.current,
      reducedMotion: reducedMotionRef.current,
      suppressSfxThisFrame: true,
    });
    npcReactionSystemRef.current.triggerBiomeCelebration(region, now, reducedMotionRef.current);

    if (!reducedMotionRef.current) {
      const anchor = getRegionCelebrationBurstAnchor(region);
      atmosphereEngineRef.current.emitRegionalCelebrationBurst(
        playerRef.current.x + 16,
        playerRef.current.y + 6,
        anchor.colors
      );
      if (
        Math.hypot(
          anchor.worldX - (playerRef.current.x + 16),
          anchor.worldY - (playerRef.current.y + 16)
        ) > 140
      ) {
        atmosphereEngineRef.current.emitRegionalCelebrationBurst(
          anchor.worldX,
          anchor.worldY,
          anchor.colors
        );
      }
    }
  };

  useEffect(() => {
    if (manualEmoteTrigger > 0 && gameStateRef.current === 'EXPLORACAO' && !isPausedRef.current) {
      npcReactionSystemRef.current.triggerLuckyManualEmote(
        performance.now(),
        reducedMotionRef.current
      );
    }
  }, [manualEmoteTrigger]);

  useEffect(() => {
    if (mistakeEmoteTrigger <= 0) return;
    if (gameStateRef.current === 'EXPLORACAO' && !isPausedRef.current) {
      npcReactionSystemRef.current.triggerLuckyMistakeEmote(performance.now());
    } else {
      pendingMistakeEmoteRef.current = true;
    }
  }, [mistakeEmoteTrigger]);

  useEffect(() => {
    if (achievementEmoteTrigger <= 0) return;
    if (gameStateRef.current === 'EXPLORACAO' && !isPausedRef.current) {
      npcReactionSystemRef.current.triggerAchievementStarEmote(performance.now());
      if (!reducedMotionRef.current) {
        atmosphereEngineRef.current.emitGoldenStars(
          playerRef.current.x + 16,
          playerRef.current.y + 8,
          14
        );
      }
    } else {
      pendingStarEmoteRef.current = true;
    }
  }, [achievementEmoteTrigger]);

  useEffect(() => {
    if (!celebrationEvent || celebrationEvent.id === lastHandledCelebrationIdRef.current) return;
    lastHandledCelebrationIdRef.current = celebrationEvent.id;
    if (gameStateRef.current === 'EXPLORACAO' && !isPausedRef.current) {
      dispatchCelebrationEffect(celebrationEvent.region);
    } else {
      pendingCelebrationRef.current = celebrationEvent;
    }
  }, [celebrationEvent]);

  useEffect(() => {
    if (gameState !== 'EXPLORACAO' || isPaused) return;
    if (pendingCelebrationRef.current) {
      const ev = pendingCelebrationRef.current;
      pendingCelebrationRef.current = null;
      dispatchCelebrationEffect(ev.region);
    }
    if (pendingStarEmoteRef.current) {
      pendingStarEmoteRef.current = false;
      npcReactionSystemRef.current.triggerAchievementStarEmote(performance.now());
      if (!reducedMotionRef.current) {
        atmosphereEngineRef.current.emitGoldenStars(
          playerRef.current.x + 16,
          playerRef.current.y + 8,
          14
        );
      }
    }
    if (pendingMistakeEmoteRef.current) {
      pendingMistakeEmoteRef.current = false;
      npcReactionSystemRef.current.triggerLuckyMistakeEmote(performance.now());
    }
  }, [gameState, isPaused]);

  const onBiomeChangeRef = useRef(onBiomeChange);
  useEffect(() => {
    onBiomeChangeRef.current = onBiomeChange;
  }, [onBiomeChange]);

  const onBiomeIdVisitRef = useRef(onBiomeIdVisit);
  useEffect(() => {
    onBiomeIdVisitRef.current = onBiomeIdVisit;
  }, [onBiomeIdVisit]);

  // CameraController centralizado: lerp suave (0.12 @ 60fps), clamping mundial e snap de píxeis
  const renderPipelineRef = useRef<RenderPipeline>(new RenderPipeline());
  const lastKomorebiRenderMsRef = useRef<number>(performance.now());
  const cameraControllerRef = useRef<CameraController | null>(null);
  if (!cameraControllerRef.current) {
    const controller = new CameraController({
      worldWidth: mapManager.COLS * mapManager.TILE_SIZE,
      worldHeight: mapManager.ROWS * mapManager.TILE_SIZE,
      viewportWidth: 800,
      viewportHeight: 450,
      lerpFactor: 0.12,
    });
    controller.snapToTarget(player.x + player.width / 2, player.y + player.height / 2);
    cameraControllerRef.current = controller;
  }
  const cameraRef = useRef<Camera>(cameraControllerRef.current.getRenderPosition());

  // Estado de detecção contínua de bioma com debounce de 600ms para evitar cintilação em fronteiras
  const initialTileX = Math.floor((player.x + player.width / 2) / mapManager.TILE_SIZE);
  const initialTileY = Math.floor((player.y + player.height / 2) / mapManager.TILE_SIZE);
  const initialZone = mapManager.getBiomeAt(initialTileX, initialTileY);
  const confirmedZoneRef = useRef<BiomeZone>(initialZone);
  const pendingZoneRef = useRef<BiomeZone | null>(null);
  const pendingZoneStartRef = useRef<number>(0);
  const confirmedBiomeIdRef = useRef<BiomeId>(
    resolveBiomeIdFromZoneAndCoords(initialZone, initialTileX, initialTileY)
  );
  const pendingBiomeIdRef = useRef<BiomeId | null>(null);
  const pendingBiomeIdStartRef = useRef<number>(0);
  const prevGameStateRef = useRef<string>(gameState);

  useEffect(() => {
    const coordsChanged =
      player.x !== lastReactPlayerCoordsRef.current.x ||
      player.y !== lastReactPlayerCoordsRef.current.y;

    if (coordsChanged) {
      const prevX = playerRef.current.x;
      const prevY = playerRef.current.y;
      lastReactPlayerCoordsRef.current = { x: player.x, y: player.y };
      playerRef.current = player;
      if (playerPosRef) {
        playerPosRef.current = { x: player.x, y: player.y, direcao: player.direcao };
      }

      // Snap instantâneo caso o jogador seja teletransportado ou reiniciado (deslocamento brusco > 180px)
      if (Math.hypot(player.x - prevX, player.y - prevY) > 180 && cameraControllerRef.current) {
        cameraRef.current = cameraControllerRef.current.snapToTarget(
          player.x + player.width / 2,
          player.y + player.height / 2
        );
        const tileX = Math.floor((player.x + player.width / 2) / mapManager.TILE_SIZE);
        const tileY = Math.floor((player.y + player.height / 2) / mapManager.TILE_SIZE);
        const snapZone = mapManager.getBiomeAt(tileX, tileY);
        confirmedZoneRef.current = snapZone;
        pendingZoneRef.current = null;
        const snappedBiomeId = resolveBiomeIdFromZoneAndCoords(snapZone, tileX, tileY);
        confirmedBiomeIdRef.current = snappedBiomeId;
        pendingBiomeIdRef.current = null;
        atmosphereEngineRef.current.setBiome(snappedBiomeId, true);
      }
    } else {
      // Preserva posição, direção e animação ao vivo no playerRef enquanto sincroniza stats de HUD
      playerRef.current = {
        ...playerRef.current,
        hp: player.hp,
        maxHp: player.maxHp,
        level: player.level,
        cristais: player.cristais,
        speed: player.speed,
      };
    }
  }, [player, mapManager, playerPosRef]);

  useEffect(() => {
    onSaveSafePositionRef.current = onSaveSafePosition;
  }, [onSaveSafePosition]);

  useEffect(() => {
    isPausedRef.current = isPaused;
    mapManager.interactionManager.setTalking(gameStateRef.current !== 'EXPLORACAO' || isPaused);
    if (isPaused) {
      keysPressed.current = {};
      clickTargetRef.current = null;
      isPointerDraggingOnCanvasRef.current = false;
      setFloatingPrompt(null);
      if (onSaveSafePositionRef.current) {
        const p = playerRef.current;
        if (mapManager.verificarPassabilidade(p.x + 4, p.y + 16, 24, 16)) {
          const r = Math.floor((p.y + 16) / 48);
          const c = Math.floor((p.x + 16) / 48);
          onSaveSafePositionRef.current(p.x, p.y, mapManager.getLegacyBiomeAt(c, r), true);
        }
      }
    }
  }, [isPaused, mapManager]);

  useEffect(() => {
    const prevState = prevGameStateRef.current;
    prevGameStateRef.current = gameState;
    gameStateRef.current = gameState;

    const talking = gameState !== 'EXPLORACAO' || isPausedRef.current;
    mapManager.interactionManager.setTalking(talking);
    if (talking) {
      keysPressed.current = {};
      clickTargetRef.current = null;
      setFloatingPrompt(null);
      setNearbyNPC(null);
    }

    // Ao iniciar exploração vindo do Menu ou Vitória, garante snap da câmara e exibe o banner do Hub Central
    if (gameState === 'EXPLORACAO' && (prevState === 'MENU' || prevState === 'WIN_GAME')) {
      const p = playerRef.current;
      if (cameraControllerRef.current) {
        cameraRef.current = cameraControllerRef.current.snapToTarget(
          p.x + p.width / 2,
          p.y + p.height / 2
        );
      }
      const tileX = Math.floor((p.x + p.width / 2) / mapManager.TILE_SIZE);
      const tileY = Math.floor((p.y + p.height / 2) / mapManager.TILE_SIZE);
      const startZone = mapManager.getBiomeAt(tileX, tileY);
      const startBiomeId = resolveBiomeIdFromZoneAndCoords(startZone, tileX, tileY);
      confirmedZoneRef.current = startZone;
      pendingZoneRef.current = null;
      confirmedBiomeIdRef.current = startBiomeId;
      pendingBiomeIdRef.current = null;
      atmosphereEngineRef.current.setBiome(startBiomeId, true);
      onBiomeChangeRef.current?.(startZone);
      onBiomeIdVisitRef.current?.(startBiomeId);
    }
  }, [gameState, mapManager]);

  // Keep chests/particles/shake refs synced (player & gameState handled above)
  useEffect(() => {
    chestsRef.current = chests;
  }, [chests]);

  useEffect(() => {
    const prevLen = prevAppParticlesLenRef.current;
    if (particles.length > prevLen) {
      for (let i = prevLen; i < particles.length; i++) {
        particlesRef.current.push({ ...particles[i] });
      }
    } else if (particles.length === 0 && prevLen > 0) {
      particlesRef.current = [];
    }
    prevAppParticlesLenRef.current = particles.length;
  }, [particles]);

  useEffect(() => {
    shakeStateRef.current = shakeState;
  }, [shakeState]);

  // Floating indicator state (Canvas -> React) emitted by InteractionManager
  const [nearbyNPC, setNearbyNPC] = useState<NPC | null>(null);
  const [floatingPrompt, setFloatingPrompt] = useState<InteractionPromptState | null>(null);

  const triggerActiveInteraction = () => {
    if (gameStateRef.current !== 'EXPLORACAO') return;
    const target = mapManager.interactionManager.getActiveTarget();
    if (!target) return;

    const facing = mapManager.interactionManager.getFacingToward(
      playerRef.current,
      target.worldX,
      target.worldY
    );
    if (playerRef.current.direcao !== facing || playerRef.current.andando) {
      playerRef.current = { ...playerRef.current, direcao: facing, andando: false };
      if (playerPosRef) {
        playerPosRef.current = {
          x: playerRef.current.x,
          y: playerRef.current.y,
          direcao: facing,
        };
      }
    }

    mapManager.interactionManager.setTalking(true);
    keysPressed.current = {};
    clickTargetRef.current = null;
    setFloatingPrompt(null);
    onInteractNPC(target.npc);
  };
  const triggerActiveInteractionRef = useRef(triggerActiveInteraction);
  triggerActiveInteractionRef.current = triggerActiveInteraction;

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      keysPressed.current[k] = true;
      keysPressed.current[e.code.toLowerCase()] = true;

      // Prevent scrolling
      if (['space', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(e.key.toLowerCase()) || e.code.toLowerCase() === 'space') {
        e.preventDefault();
      }

      if (gameStateRef.current === 'EXPLORACAO' && !isPausedRef.current) {
        if (k === 'e' && !e.repeat) {
          // E dispara emote manual da Lucky (ciclo ♥ → ★ → ? → ♪) com reação em cadeia nos NPCs próximos
          npcReactionSystemRef.current.triggerLuckyManualEmote(
            performance.now(),
            reducedMotionRef.current
          );
        } else if ((k === ' ' || e.code === 'Space' || k === 'enter') && !e.repeat) {
          const targetEl = e.target as HTMLElement | null;
          const isInteractiveControl =
            k === 'enter' &&
            Boolean(
              targetEl &&
                ['BUTTON', 'INPUT', 'SELECT', 'TEXTAREA', 'A'].includes(targetEl.tagName)
            );
          if (!isInteractiveControl) {
            if (k === 'enter') e.preventDefault();
            // ESPAÇO / ENTER interage com a entidade alvo para a qual Lucky está virada
            triggerActiveInteractionRef.current();
          }
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      keysPressed.current[k] = false;
      keysPressed.current[e.code.toLowerCase()] = false;
    };

    const handleWindowBlur = () => {
      keysPressed.current = {};
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleWindowBlur);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleWindowBlur);
    };
  }, [onInteractNPC]);

  const findNearbyNPC = (): NPC | null => {
    const active = mapManager.interactionManager.getActiveTarget();
    if (active) return active.npc;

    const chestsOpened = chestsRef.current.filter((c) => c.aberto).length;
    const campTarget = mapManager.teamCamps.findNearbyInteractiveTarget(
      playerRef.current.x,
      playerRef.current.y,
      selectedTeamRef.current,
      defeatedChampionsRef.current,
      solvedFractionsCountRef.current,
      chestsOpened,
      sideQuestTrophiesCountRef.current
    );
    return campTarget?.npc ?? null;
  };

  const lastAvailabilityRef = useRef<{ active: boolean; label: string }>({ active: false, label: '' });

  // Avalia a cada frame distância e direção da Lucky via InteractionManager e sincroniza o prompt flutuante React
  const checkNearbyNPC = () => {
    if (gameStateRef.current === 'EXPLORACAO' && !isPausedRef.current) {
      const chestsOpened = chestsRef.current.filter((c) => c.aberto).length;
      const evalResult = mapManager.interactionManager.evaluate({
        player: playerRef.current,
        camera: cameraRef.current,
        npcs,
        mapManager,
        selectedTeam: selectedTeamRef.current,
        defeatedChampions: defeatedChampionsRef.current,
        solvedFractionsCount: solvedFractionsCountRef.current,
        chestsOpened,
        sideQuestTrophiesCount: sideQuestTrophiesCountRef.current,
        villagerQuestStates: villagerQuestStatesRef.current,
        pendingDeliveryTargets: pendingDeliveryTargetSetRef.current,
        freeRoamUnlocked: freeRoamUnlockedRef.current,
      });

      nearbyVillagerIdRef.current = evalResult.nearbyVillagerId;
      nearbyCampBannerRef.current = evalResult.nearbyCampBannerKey
        ? {
            key: evalResult.nearbyCampBannerKey,
            bannerX: evalResult.target?.worldX ?? 0,
            bannerY: evalResult.target?.worldY ?? 0,
            actionLabel: evalResult.target?.actionLabel ?? 'FALAR',
          }
        : null;

      if (evalResult.promptChanged) {
        setFloatingPrompt(evalResult.prompt);
      }

      const targetNpc = evalResult.target?.npc ?? null;
      setNearbyNPC((prev) => {
        if (
          prev?.nome === targetNpc?.nome &&
          prev?.villagerId === targetNpc?.villagerId &&
          prev?.isSignpost === targetNpc?.isSignpost &&
          prev?.isTimeAttackHost === targetNpc?.isTimeAttackHost
        ) {
          return prev;
        }
        return targetNpc;
      });

      let active = false;
      let label = 'FALAR';

      if (evalResult.target) {
        active = true;
        label = evalResult.target.actionLabel;
      } else {
        // Check unopened chests
        const px = playerRef.current.x + 16;
        const py = playerRef.current.y + 16;
        for (const chest of chestsRef.current) {
          if (!chest.aberto && Math.hypot(px - (chest.x + 24), py - (chest.y + 24)) < 55) {
            active = true;
            label = 'ABRIR';
            break;
          }
        }

        // Check sports equipment
        if (!active) {
          const sportsLocations = [
            { x: 29 * 48 + 24, y: 6 * 48 + 24, r: 40 },
            { x: 7 * 48 + 24, y: 6 * 48 + 24, r: 40 },
            { x: 51 * 48 + 24, y: 6 * 48 + 24, r: 40 },
            { x: 7 * 48 + 24, y: 22 * 48 + 24, r: 40 },
            { x: 50 * 48 + 24, y: 22 * 48 + 24, r: 40 },
            { x: 13 * 48 + 24, y: 37 * 48 + 24, r: 40 },
            { x: 44 * 48 + 24, y: 37 * 48 + 24, r: 40 },
          ];
          for (const s of sportsLocations) {
            if (Math.hypot(px - s.x, py - s.y) < s.r) {
              active = true;
              label = 'TREINAR';
              break;
            }
          }
        }
      }

      if (
        onInteractionAvailabilityChange &&
        (lastAvailabilityRef.current.active !== active || lastAvailabilityRef.current.label !== label)
      ) {
        lastAvailabilityRef.current = { active, label };
        onInteractionAvailabilityChange(active, label);
      }
    } else {
      setNearbyNPC((prev) => (prev ? null : null));
      setFloatingPrompt((prev) => (prev ? null : null));
      if (onInteractionAvailabilityChange && lastAvailabilityRef.current.active) {
        lastAvailabilityRef.current = { active: false, label: '' };
        onInteractionAvailabilityChange(false, 'AÇÃO');
      }
    }
  };

  const updatePhysics = (dt: number) => {
    if (gameStateRef.current !== 'EXPLORACAO' || isPausedRef.current) return;

    // 1. Move Player
    let dx = 0;
    let dy = 0;
    let isMoving = false;
    let dir: 'up' | 'down' | 'left' | 'right' = playerRef.current.direcao;

    const keys = keysPressed.current;
    const hasKeyInput =
      keys['arrowup'] ||
      keys['w'] ||
      keys['arrowdown'] ||
      keys['s'] ||
      keys['arrowleft'] ||
      keys['a'] ||
      keys['arrowright'] ||
      keys['d'];

    const vDir = virtualDirectionRef.current;
    const hasVirtualDir = vDir !== null && (vDir.x !== 0 || vDir.y !== 0);

    if (hasKeyInput || hasVirtualDir) {
      // Manual input cancels click-to-move target
      clickTargetRef.current = null;

      if (hasVirtualDir && vDir) {
        dx = vDir.x;
        dy = vDir.y;
        if (Math.abs(dx) > Math.abs(dy)) {
          dir = dx > 0 ? 'right' : 'left';
        } else {
          dir = dy > 0 ? 'down' : 'up';
        }
      } else {
        if (keys['arrowup'] || keys['w']) {
          dy = -1;
          dir = 'up';
        }
        if (keys['arrowdown'] || keys['s']) {
          dy = 1;
          dir = 'down';
        }
        if (keys['arrowleft'] || keys['a']) {
          dx = -1;
          dir = 'left';
        }
        if (keys['arrowright'] || keys['d']) {
          dx = 1;
          dir = 'right';
        }
      }
    } else if (clickTargetRef.current) {
      // Tap-to-move / Click-to-move autonomous navigation
      const tgt = clickTargetRef.current;
      const toX = tgt.x - playerRef.current.x;
      const toY = tgt.y - playerRef.current.y;
      const dist = Math.hypot(toX, toY);

      if (dist < 8) {
        // Destination reached
        if (tgt.targetNpc) {
          const facing = mapManager.interactionManager.getFacingToward(
            playerRef.current,
            tgt.targetNpc.x + 16,
            tgt.targetNpc.y + 16
          );
          playerRef.current = { ...playerRef.current, direcao: facing, andando: false };
          mapManager.interactionManager.setTalking(true);
          onInteractNPC(tgt.targetNpc);
        } else if (tgt.autoInteractCamp) {
          const nearbyCamp = findNearbyNPC();
          if (nearbyCamp) {
            const facing = mapManager.interactionManager.getFacingToward(
              playerRef.current,
              nearbyCamp.x + 16,
              nearbyCamp.y + 16
            );
            playerRef.current = { ...playerRef.current, direcao: facing, andando: false };
            mapManager.interactionManager.setTalking(true);
            onInteractNPC(nearbyCamp);
          }
        }
        clickTargetRef.current = null;
      } else {
        dx = toX / dist;
        dy = toY / dist;
        if (Math.abs(toX) > Math.abs(toY)) {
          dir = toX > 0 ? 'right' : 'left';
        } else {
          dir = toY > 0 ? 'down' : 'up';
        }

        // Auto-interact if reached within comfortable dialogue range of targeted NPC
        if (tgt.targetNpc) {
          const distToNpc = Math.hypot(
            playerRef.current.x - tgt.targetNpc.x,
            playerRef.current.y - tgt.targetNpc.y
          );
          if (distToNpc < 60) {
            const facing = mapManager.interactionManager.getFacingToward(
              playerRef.current,
              tgt.targetNpc.x + 16,
              tgt.targetNpc.y + 16
            );
            playerRef.current = { ...playerRef.current, direcao: facing, andando: false };
            mapManager.interactionManager.setTalking(true);
            onInteractNPC(tgt.targetNpc);
            clickTargetRef.current = null;
          }
        } else if (tgt.autoInteractCamp) {
          const nearbyCamp = findNearbyNPC();
          if (nearbyCamp) {
            const facing = mapManager.interactionManager.getFacingToward(
              playerRef.current,
              nearbyCamp.x + 16,
              nearbyCamp.y + 16
            );
            playerRef.current = { ...playerRef.current, direcao: facing, andando: false };
            mapManager.interactionManager.setTalking(true);
            onInteractNPC(nearbyCamp);
            clickTargetRef.current = null;
          }
        }
      }
    }

    let nextX = playerRef.current.x;
    let nextY = playerRef.current.y;
    let stepTimer = playerRef.current.timerPasso;
    let animTimer = playerRef.current.timerAnimacao;
    const isDashing =
      Boolean(keys['shift'] || keys['shiftleft'] || keys['shiftright'] || virtualDashRef.current) &&
      (dx !== 0 || dy !== 0);

    if (dx !== 0 || dy !== 0) {
      isMoving = true;
      const len = Math.hypot(dx, dy);
      const baseSpeed = playerRef.current.speed || 240;
      const moveSpeed = isDashing ? baseSpeed * 1.5 : baseSpeed;
      const moveX = (dx / len) * moveSpeed * dt;
      const moveY = (dy / len) * moveSpeed * dt;

      // Hitbox compacta exatamente nos pés (24x16) com Corner Sliding suave (8-12px)
      const feetOffsetX = 4;
      const feetOffsetY = 16;
      const feetW = 24;
      const feetH = 16;
      const maxCornerSlidePx = 12;

      let movedX = false;
      let movedY = false;

      if (Math.abs(moveX) > 0.0001) {
        if (
          mapManager.verificarPassabilidade(
            nextX + moveX + feetOffsetX,
            nextY + feetOffsetY,
            feetW,
            feetH
          )
        ) {
          nextX += moveX;
          movedX = true;
        } else {
          // Deslizamento suave em quinas ao roçar os primeiros 8-12px verticais
          let upClear: number | null = null;
          let downClear: number | null = null;
          for (let offset = 1; offset <= maxCornerSlidePx; offset++) {
            if (
              upClear === null &&
              mapManager.verificarPassabilidade(
                nextX + moveX + feetOffsetX,
                nextY - offset + feetOffsetY,
                feetW,
                feetH
              )
            ) {
              upClear = offset;
            }
            if (
              downClear === null &&
              mapManager.verificarPassabilidade(
                nextX + moveX + feetOffsetX,
                nextY + offset + feetOffsetY,
                feetW,
                feetH
              )
            ) {
              downClear = offset;
            }
            if (upClear !== null || downClear !== null) break;
          }

          let slideDirY = 0;
          let chosenDist = 0;
          if (upClear !== null && downClear === null) {
            slideDirY = -1;
            chosenDist = upClear;
          } else if (downClear !== null && upClear === null) {
            slideDirY = 1;
            chosenDist = downClear;
          } else if (upClear !== null && downClear !== null) {
            slideDirY = upClear <= downClear ? -1 : 1;
            chosenDist = Math.min(upClear, downClear);
          }

          if (slideDirY !== 0) {
            const slideStep = Math.min(Math.abs(moveX) * 0.9, chosenDist);
            if (
              mapManager.verificarPassabilidade(
                nextX + feetOffsetX,
                nextY + slideDirY * slideStep + feetOffsetY,
                feetW,
                feetH
              )
            ) {
              nextY += slideDirY * slideStep;
              movedY = true;
            }
          }
        }
      }

      if (Math.abs(moveY) > 0.0001) {
        if (
          mapManager.verificarPassabilidade(
            nextX + feetOffsetX,
            nextY + moveY + feetOffsetY,
            feetW,
            feetH
          )
        ) {
          nextY += moveY;
          movedY = true;
        } else {
          // Deslizamento suave em quinas ao roçar os primeiros 8-12px horizontais
          let leftClear: number | null = null;
          let rightClear: number | null = null;
          for (let offset = 1; offset <= maxCornerSlidePx; offset++) {
            if (
              leftClear === null &&
              mapManager.verificarPassabilidade(
                nextX - offset + feetOffsetX,
                nextY + moveY + feetOffsetY,
                feetW,
                feetH
              )
            ) {
              leftClear = offset;
            }
            if (
              rightClear === null &&
              mapManager.verificarPassabilidade(
                nextX + offset + feetOffsetX,
                nextY + moveY + feetOffsetY,
                feetW,
                feetH
              )
            ) {
              rightClear = offset;
            }
            if (leftClear !== null || rightClear !== null) break;
          }

          let slideDirX = 0;
          let chosenDist = 0;
          if (leftClear !== null && rightClear === null) {
            slideDirX = -1;
            chosenDist = leftClear;
          } else if (rightClear !== null && leftClear === null) {
            slideDirX = 1;
            chosenDist = rightClear;
          } else if (leftClear !== null && rightClear !== null) {
            slideDirX = leftClear <= rightClear ? -1 : 1;
            chosenDist = Math.min(leftClear, rightClear);
          }

          if (slideDirX !== 0) {
            const slideStep = Math.min(Math.abs(moveY) * 0.9, chosenDist);
            if (
              mapManager.verificarPassabilidade(
                nextX + slideDirX * slideStep + feetOffsetX,
                nextY + feetOffsetY,
                feetW,
                feetH
              )
            ) {
              nextX += slideDirX * slideStep;
              movedX = true;
            }
          }
        }
      }

      // If clickTarget is active and player is blocked by an impassable wall
      if (clickTargetRef.current && !movedX && !movedY) {
        stuckTimerRef.current += dt;
        if (stuckTimerRef.current > 0.35) {
          clickTargetRef.current = null;
          stuckTimerRef.current = 0;
        }
      } else {
        stuckTimerRef.current = 0;
      }

      // Ciclo de passos: som + VFX reativos ao tile sob as patas na Camada 1
      stepTimer += dt;
      const stepInterval = isDashing ? 0.16 : 0.25;
      if (!prevMovingRef.current) {
        movementVfxRef.current.emitStep(nextX + 16, nextY + 30, dir, isDashing, mapManager);
        atmosphereEngineRef.current.emitFootstep(
          nextX + 16,
          nextY + 30,
          mapManager.getTileAt(nextX + 16, nextY + 30),
          dir,
          isDashing
        );
      }
      if (stepTimer >= stepInterval) {
        Som.passo();
        stepTimer = 0;
        movementVfxRef.current.emitStep(nextX + 16, nextY + 30, dir, isDashing, mapManager);
        atmosphereEngineRef.current.emitFootstep(
          nextX + 16,
          nextY + 30,
          mapManager.getTileAt(nextX + 16, nextY + 30),
          dir,
          isDashing
        );
      }
      animTimer += dt * (isDashing ? 20 : 14);
    } else {
      animTimer += dt * 4;
    }

    luckyRendererRef.current.update(dt, isMoving, isDashing, dir);
    movementVfxRef.current.update(
      dt,
      isMoving,
      isDashing,
      nextX - 8,
      nextY - 20,
      nextX + 16,
      nextY + 30,
      dir,
      luckyRendererRef.current
    );
    const wasMovingBefore = prevMovingRef.current;
    prevMovingRef.current = isMoving;

    playerRef.current.x = nextX;
    playerRef.current.y = nextY;
    playerRef.current.andando = isMoving;
    playerRef.current.direcao = dir;
    playerRef.current.timerPasso = stepTimer;
    playerRef.current.timerAnimacao = animTimer;

    if (playerPosRef) {
      playerPosRef.current = { x: nextX, y: nextY, direcao: dir };
    }

    mapManager.villagerManager.updateProximityFacing(
      nextX,
      nextY,
      villagerQuestStatesRef.current
    );

    npcReactionSystemRef.current.update({
      nowMs: performance.now(),
      playerX: nextX,
      playerY: nextY,
      npcs,
      defeatedChampions: defeatedChampionsRef.current,
      selectedTeam: selectedTeamRef.current,
      villagerQuestStates: villagerQuestStatesRef.current,
      pendingDeliveryTargets: pendingDeliveryTargetSetRef.current,
      reducedMotion: reducedMotionRef.current,
    });

    const activeTutorialStep = tutorialStepRef.current;
    if (activeTutorialStep === 0 && isWithinTutorialTarget(nextX, nextY, TUTORIAL_WALK_TARGET)) {
      onTutorialTargetReachedRef.current?.(0);
    } else if (
      activeTutorialStep === 4 &&
      isWithinTutorialTarget(nextX, nextY, TUTORIAL_BAMBU_EXIT_TARGET)
    ) {
      onTutorialTargetReachedRef.current?.(4);
    }

    if (
      onSaveSafePositionRef.current &&
      mapManager.verificarPassabilidade(nextX + 4, nextY + 16, 24, 16)
    ) {
      onSaveSafePositionRef.current(
        nextX,
        nextY,
        getBiomaAt(nextX + 16, nextY + 16),
        !isMoving && wasMovingBefore
      );
    }

    // Proximity checking for interactive sports equipment
    const checkSportsEquipmentCollisions = () => {
      const px = nextX + 16;
      const py = nextY + 16;
      const now = Date.now();

      const sportsItems = [
        { key: 'pingpong', name: 'Mesa de Ping Pong', x: 29 * 48 + 24, y: 6 * 48 + 24, r: 32, msg: 'Você rebateu uma bola de Ping Pong de Bambu!' },
        { key: 'escalada', name: 'Parede de Escalada', x: 7 * 48 + 24, y: 6 * 48 + 24, r: 32, msg: 'Você escalou a corda de Fukuro e treinou seus reflexos!' },
        { key: 'bows', name: 'Suporte de Arcos', x: 51 * 48 + 24, y: 6 * 48 + 24, r: 32, msg: 'Você inspecionou os arcos de precisão de Yoichi!' },
        { key: 'swimblock', name: 'Bloco de Partida', x: 7 * 48 + 24, y: 22 * 48 + 24, r: 32, msg: 'Mergulho olímpico perfeito da plataforma de Otohime!' },
        { key: 'skate', name: 'Rampa de Skate', x: 50 * 48 + 24, y: 22 * 48 + 24, r: 32, msg: 'Manobra com o skate! Você acertou um Kickflip na rampa!' },
        { key: 'hurdle', name: 'Hurdle de Corrida', x: 13 * 48 + 24, y: 37 * 48 + 24, r: 32, msg: 'Aceleração total! Você saltou o obstáculo da corrida!' },
        { key: 'rugbyball', name: 'Bola de Rugby de Lava', x: 44 * 48 + 24, y: 37 * 48 + 24, r: 32, msg: 'Você chutou a bola vulcânica de Rugby para um Drop Goal!' },
      ];

      for (const item of sportsItems) {
        const dist = Math.hypot(px - item.x, py - item.y);
        if (dist < item.r) {
          const lastTime = lastInteractedSportsRef.current[item.key] || 0;
          if (now - lastTime > 2000) { // 2 seconds debounce cooldown
            lastInteractedSportsRef.current[item.key] = now;

            // 1. Play unique synthesizer notes
            if (item.key === 'pingpong') {
              Som.playTone(620, 'triangle', 0.12, 0.08, 900);
            } else if (item.key === 'escalada') {
              Som.playTone(160, 'sawtooth', 0.18, 0.06, 95);
            } else if (item.key === 'bows') {
              Som.playTone(450, 'sine', 0.1, 0.08);
              setTimeout(() => Som.playTone(280, 'triangle', 0.22, 0.12, 60), 80);
            } else if (item.key === 'swimblock') {
              Som.playTone(220, 'sine', 0.35, 0.15, 650);
            } else if (item.key === 'skate') {
              Som.playTone(180, 'sawtooth', 0.38, 0.12, 220);
              if (!reducedMotionRef.current) {
                const skateShake = { duration: 0.25, force: 4.5 };
                shakeStateRef.current = skateShake;
                setShakeState(skateShake);
              }
            } else if (item.key === 'hurdle') {
              Som.playTone(320, 'sine', 0.15, 0.1, 850);
              // SPEED POWER-UP
              setPlayer(prev => ({ ...prev, speed: 340 }));
              playerRef.current.speed = 340;
              setTimeout(() => {
                setPlayer(prev => ({ ...prev, speed: 220 }));
                playerRef.current.speed = 220;
              }, 1200);
            } else if (item.key === 'rugbyball') {
              Som.playTone(110, 'triangle', 0.45, 0.2, 450);
              if (!reducedMotionRef.current) {
                const rugbyShake = { duration: 0.3, force: 7 };
                shakeStateRef.current = rugbyShake;
                setShakeState(rugbyShake);
              }
            }

            // 2. Spawn thematic splash particles
            const sparks: Particle[] = [];
            let particleColor = '#ffffff';
            if (item.key === 'pingpong') particleColor = '#10b981';
            else if (item.key === 'escalada') particleColor = '#e2e8f0';
            else if (item.key === 'bows') particleColor = '#facc15';
            else if (item.key === 'swimblock') particleColor = '#3b82f6';
            else if (item.key === 'skate') particleColor = '#a855f7';
            else if (item.key === 'hurdle') particleColor = '#eab308';
            else if (item.key === 'rugbyball') particleColor = '#f97316';

            for (let i = 0; i < 15; i++) {
              const angle = Math.random() * Math.PI * 2;
              const spd = 35 + Math.random() * 55;
              sparks.push({
                x: item.x,
                y: item.y,
                vx: Math.cos(angle) * spd,
                vy: Math.sin(angle) * spd,
                cor: particleColor,
                tamanho: 2.8 + Math.random() * 2.5,
                vidaMax: 0.5,
                vida: 0,
                tipo: 'estrela',
                rotacao: Math.random() * Math.PI,
                vRotacao: (Math.random() - 0.5) * 8,
              });
            }

            particlesRef.current = [...particlesRef.current, ...sparks].slice(-140);

            // 3. Display HUD Notification
            if (onShowNotification) {
              onShowNotification(item.msg);
            }
          }
        }
      }
    };
    checkSportsEquipmentCollisions();

    // 2. Seguimento suave da câmara via CameraController (lerp 0.12 ajustado por deltaTime, clamping e pixel-snap)
    if (cameraControllerRef.current) {
      cameraRef.current = cameraControllerRef.current.followTarget(
        nextX + playerRef.current.width / 2,
        nextY + playerRef.current.height / 2,
        dt
      );
    }

    // 2.5 Monitorização contínua de entrada de bioma com debounce de 600ms
    const playerTileX = Math.floor((nextX + playerRef.current.width / 2) / mapManager.TILE_SIZE);
    const playerTileY = Math.floor((nextY + playerRef.current.height / 2) / mapManager.TILE_SIZE);
    const detectedZone = mapManager.getBiomeAt(playerTileX, playerTileY);
    const nowZoneMs = performance.now();

    if (detectedZone !== confirmedZoneRef.current) {
      if (pendingZoneRef.current !== detectedZone) {
        pendingZoneRef.current = detectedZone;
        pendingZoneStartRef.current = nowZoneMs;
      } else if (nowZoneMs - pendingZoneStartRef.current >= 600) {
        confirmedZoneRef.current = detectedZone;
        pendingZoneRef.current = null;
        onBiomeChangeRef.current?.(detectedZone);
      }
    } else {
      pendingZoneRef.current = null;
    }

    const detectedBiomeId = resolveBiomeIdFromZoneAndCoords(detectedZone, playerTileX, playerTileY);
    if (detectedBiomeId !== confirmedBiomeIdRef.current) {
      if (pendingBiomeIdRef.current !== detectedBiomeId) {
        pendingBiomeIdRef.current = detectedBiomeId;
        pendingBiomeIdStartRef.current = nowZoneMs;
      } else if (nowZoneMs - pendingBiomeIdStartRef.current >= 350) {
        confirmedBiomeIdRef.current = detectedBiomeId;
        pendingBiomeIdRef.current = null;
        atmosphereEngineRef.current.setBiome(detectedBiomeId, false);
        onBiomeIdVisitRef.current?.(detectedBiomeId);
      }
    } else {
      pendingBiomeIdRef.current = null;
    }

    // 3. Chests check proximity to open
    chestsRef.current.forEach((chest) => {
      if (!chest.aberto) {
        const dist = Math.hypot((nextX + 16) - (chest.x + 24), (nextY + 16) - (chest.y + 24));
        if (dist < 42) {
          // Open Chest
          const updatedChests = chestsRef.current.map((c) => (c.id === chest.id ? { ...c, aberto: true } : c));
          chestsRef.current = updatedChests;
          setChests(updatedChests);
          Som.coleta();

          if (!reducedMotionRef.current) {
            const newShake = { duration: 0.25, force: 6 };
            shakeStateRef.current = newShake;
            setShakeState(newShake);
          }

          // Ground shockwave ring
          particlesRef.current.push({
            x: chest.x + 24,
            y: chest.y + 24,
            vx: 0,
            vy: 0,
            cor: 'rgba(251, 191, 36, 0.85)',
            tamanho: 8,
            vidaMax: 0.45,
            vida: 0,
            tipo: 'anel',
          });

          // Floating reward toast above chest
          floatingToastsRef.current.push({
            id: Math.random(),
            text: `+${chest.quantidade} Poção de Cura`,
            x: chest.x + 24,
            y: chest.y - 12,
            life: 0,
            maxLife: 1.5,
            color: '#34d399',
          });

          // Spawn gentle rising gold sparkles as 4-pointed stars
          const newSparks: Particle[] = [];
          for (let i = 0; i < 16; i++) {
            const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.3;
            const spd = 30 + Math.random() * 55;
            newSparks.push({
              x: chest.x + 24 + (Math.random() - 0.5) * 16,
              y: chest.y + 16,
              vx: Math.cos(angle) * spd,
              vy: Math.sin(angle) * spd,
              cor: Math.random() > 0.35 ? '#fbbf24' : '#fef08a',
              tamanho: 3.2 + Math.random() * 2.2,
              vidaMax: 0.7 + Math.random() * 0.4,
              vida: 0,
              tipo: 'estrela',
              rotacao: Math.random() * Math.PI,
              vRotacao: (Math.random() - 0.5) * 7,
            });
          }
          particlesRef.current = [...particlesRef.current, ...newSparks].slice(-140);

          // Reward player with potions & trigger Lucky celebratory victory pose
          const healedPlayer = { ...playerRef.current, hp: Math.min(playerRef.current.maxHp, playerRef.current.hp + 20) };
          playerRef.current = healedPlayer;
          setPlayer(healedPlayer);
          luckyRendererRef.current.triggerCelebrate(2400);
          onAddPotions(chest.quantidade);
        }
      }
    });

    // 4. Motor Atmosférico Unificado (Object Pool estrito 120 desktop / 60 mobile + Ciclo Dia/Entardecer/Noite)
    const maxParticlesPool =
      performanceModeRef.current === 'PERFORMANCE'
        ? 45
        : performanceModeRef.current === 'HIGH'
        ? 140
        : 95;
    atmosphereEngineRef.current.update(dt, confirmedBiomeIdRef.current, cameraRef.current);

    // 5. Update active particles in-place (zero-GC) and screen shake damping
    if (shakeStateRef.current.duration > 0) {
      const nextDuration = Math.max(0, shakeStateRef.current.duration - dt);
      shakeStateRef.current.duration = nextDuration;
      if (nextDuration === 0) {
        shakeStateRef.current.force = 0;
        setShakeState({ duration: 0, force: 0 });
      }
    }

    const pArr = particlesRef.current;
    const breezeHarmonic = Math.sin((Date.now() / 1500) * 0.85);
    let pWrite = 0;
    const initialLen = pArr.length;

    for (let i = 0; i < initialLen; i++) {
      const p = pArr[i];
      const nextVida = p.vida + dt;
      if (nextVida < p.vidaMax) {
        p.vida = nextVida;
        if (p.tipo === 'clima' && p.oscilacao !== undefined) {
          const osc = p.oscilacao + dt * 2.2;
          p.oscilacao = osc;
          p.x += (p.vx + breezeHarmonic * 16 + Math.sin(osc) * 10) * dt;
          p.y += (p.vy + Math.cos(osc * 1.4) * 4) * dt;
          p.rotacao = (p.rotacao || 0) + (p.vRotacao || 1.2) * dt;
        } else if (p.tipo === 'poeira') {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vx *= 1 - 4 * dt;
          p.vy *= 1 - 4 * dt;
          p.tamanho += 3.2 * dt;
        } else if (p.tipo === 'estrela') {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy += 20 * dt;
          p.rotacao = (p.rotacao || 0) + (p.vRotacao || 3) * dt;
        } else if (p.tipo === 'anel') {
          const growth = p.vx > 0 ? p.vx : 55;
          p.tamanho += growth * dt;
        } else {
          p.x += (p.vx + breezeHarmonic * 8) * dt;
          p.y += p.vy * dt;
        }
        pArr[pWrite++] = p;
      } else if (p.tipo === 'clima' && mapManager.isWaterAt(p.x, p.y) && pWrite < maxParticlesPool) {
        pArr[pWrite++] = {
          x: p.x,
          y: p.y,
          vx: 12,
          vy: 0,
          cor: 'rgba(125, 211, 252, 0.45)',
          tamanho: 1.5,
          vidaMax: 0.65,
          vida: 0,
          tipo: 'anel',
        };
      }
    }

    if (pWrite > maxParticlesPool) {
      const excess = pWrite - maxParticlesPool;
      pArr.copyWithin(0, excess, pWrite);
      pWrite = maxParticlesPool;
    }
    pArr.length = pWrite;

    // 6. Update floating reward toasts in-place
    const tArr = floatingToastsRef.current;
    let tWrite = 0;
    for (let i = 0; i < tArr.length; i++) {
      const t = tArr[i];
      const nextLife = t.life + dt;
      if (nextLife < t.maxLife) {
        t.y -= 18 * dt;
        t.life = nextLife;
        tArr[tWrite++] = t;
      }
    }
    tArr.length = tWrite;

    // 7. Check nearby NPCs to talk
    checkNearbyNPC();
  };

  const getBiomaAt = (x: number, y: number): string => {
    const r = Math.floor(y / 48);
    const c = Math.floor(x / 48);
    return mapManager.getLegacyBiomeAt(c, r);
  };

  const getGoldHaloStamp = (): HTMLCanvasElement => {
    if (goldHaloCanvasRef.current) return goldHaloCanvasRef.current;
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const gCtx = c.getContext('2d');
    if (gCtx) {
      const g = gCtx.createRadialGradient(32, 32, 4, 32, 32, 30);
      g.addColorStop(0, 'rgba(251, 191, 36, 0.92)');
      g.addColorStop(0.55, 'rgba(245, 158, 11, 0.42)');
      g.addColorStop(1, 'rgba(245, 158, 11, 0)');
      gCtx.fillStyle = g;
      gCtx.fillRect(0, 0, 64, 64);
    }
    goldHaloCanvasRef.current = c;
    return c;
  };

  const getSunlightCanvas = (): HTMLCanvasElement => {
    if (sunlightCanvasRef.current) return sunlightCanvasRef.current;
    const c = document.createElement('canvas');
    c.width = 800;
    c.height = 450;
    const sCtx = c.getContext('2d');
    if (sCtx) {
      const sunlightGrad = sCtx.createLinearGradient(0, 0, 800, 460);
      sunlightGrad.addColorStop(0, 'rgba(255, 250, 235, 0.085)');
      sunlightGrad.addColorStop(0.42, 'rgba(255, 255, 255, 0)');
      sunlightGrad.addColorStop(1, 'rgba(30, 41, 59, 0.085)');
      sCtx.fillStyle = sunlightGrad;
      sCtx.fillRect(0, 0, 800, 450);
    }
    sunlightCanvasRef.current = c;
    return c;
  };

  const getVignetteCanvas = (): HTMLCanvasElement => {
    if (vignetteCanvasRef.current) return vignetteCanvasRef.current;
    const c = document.createElement('canvas');
    c.width = 800;
    c.height = 450;
    const vCtx = c.getContext('2d');
    if (vCtx) {
      const vignetteGrad = vCtx.createRadialGradient(400, 225, 280, 400, 225, 480);
      vignetteGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
      vignetteGrad.addColorStop(1, 'rgba(28, 20, 14, 0.18)');
      vCtx.fillStyle = vignetteGrad;
      vCtx.fillRect(0, 0, 800, 450);
    }
    vignetteCanvasRef.current = c;
    return c;
  };

  const renderGame = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const mode = performanceModeRef.current;
    const dprCap = mode === 'PERFORMANCE' ? 1 : mode === 'HIGH' ? 2 : 1.5;
    const dpr = Math.min(dprCap, window.devicePixelRatio || 1);
    const targetW = Math.round(800 * dpr);
    const targetH = Math.round(450 * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.imageSmoothingEnabled = false;

    // SCREEN SHAKE IMPLEMENTATION (isolado em seu próprio save para preservar scale(dpr, dpr))
    ctx.save();
    if (!reducedMotionRef.current && shakeStateRef.current.duration > 0) {
      const dx = (Math.random() - 0.5) * shakeStateRef.current.force;
      const dy = (Math.random() - 0.5) * shakeStateRef.current.force;
      ctx.translate(dx, dy);
    }

    const cam = cameraControllerRef.current
      ? cameraControllerRef.current.getRenderPosition()
      : { x: Math.round(cameraRef.current.x), y: Math.round(cameraRef.current.y) };
    cameraRef.current = cam;

    const visibleBounds = cameraControllerRef.current?.getVisibleTileBounds(
      mapManager.TILE_SIZE,
      mapManager.COLS,
      mapManager.ROWS,
      2
    );

    const drawClickTargetMarker = () => {
      if (!clickTargetRef.current) return;
      const tgt = clickTargetRef.current;
      const tx = tgt.originalX - cam.x;
      const ty = tgt.originalY - cam.y;

      if (tx > -50 && tx < 850 && ty > -50 && ty < 500) {
        const time = performance.now() * 0.005;
        const pulse = Math.sin(time * 3);
        const radius1 = 14 + pulse * 2.5;
        const radius2 = 7 + pulse * 1.5;

        ctx.save();
        // Ground shadow ring
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.beginPath();
        ctx.ellipse(tx, ty + 2, radius1 * 1.1, radius1 * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();

        // Expanding ripple
        const ripplePhase = (time * 1.5) % 1;
        const rippleR = 8 + ripplePhase * 16;
        ctx.strokeStyle = `rgba(251, 191, 36, ${Math.max(0, 1 - ripplePhase)})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(tx, ty, rippleR, rippleR * 0.55, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Glowing outer target ring
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(tx, ty, radius1, radius1 * 0.55, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Inner glowing ring
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(tx, ty, radius2, radius2 * 0.55, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Center cute paw/target dot
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(tx, ty, 3, 0, Math.PI * 2);
        ctx.fill();

        // 3 mini paw toes
        ctx.beginPath();
        ctx.arc(tx - 3.5, ty - 3.5, 1.2, 0, Math.PI * 2);
        ctx.arc(tx, ty - 4.5, 1.2, 0, Math.PI * 2);
        ctx.arc(tx + 3.5, ty - 3.5, 1.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }
    };

    const drawChest = (chest: Chest) => {
      const bx = chest.x - cam.x;
      const by = chest.y - cam.y;

      // Draw only if visible
      if (bx > -48 && bx < 848 && by > -48 && by < 498) {
        if (!chest.aberto) {
          // Sutil pulso de luz dourada na base com anel suave e microfaíscas when Lucky is within reach
          const distToPlayer = Math.hypot((playerRef.current.x + 16) - (chest.x + 24), (playerRef.current.y + 16) - (chest.y + 24));
          if (distToPlayer < 55) {
            const time = performance.now() * 0.004;
            const pulse = (Math.sin(time * 3) + 1) * 0.5;
            const haloAlpha = 0.22 + pulse * 0.18;
            const ringR = 21 + pulse * 4;

            ctx.save();
            ctx.globalAlpha = haloAlpha;
            ctx.drawImage(getGoldHaloStamp(), bx - 4, by + 22, 56, 24);
            ctx.globalAlpha = 1;

            ctx.strokeStyle = `rgba(254, 240, 138, ${haloAlpha * 0.85})`;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.ellipse(bx + 24, by + 34, ringR, ringR * 0.46, 0, 0, Math.PI * 2);
            ctx.stroke();

            // Orbiting gold sparkles
            for (let i = 0; i < 4; i++) {
              const sparkAngle = time * 2.2 + (i * Math.PI) / 2;
              const spX = bx + 24 + Math.cos(sparkAngle) * (ringR * 0.95);
              const spY = by + 34 + Math.sin(sparkAngle) * (ringR * 0.42);
              ctx.fillStyle = i % 2 === 0 ? '#fef08a' : '#f59e0b';
              ctx.beginPath();
              ctx.arc(spX, spY, 1.3, 0, Math.PI * 2);
              ctx.fill();
            }

            ctx.restore();
          }

          // --- CLOSED CHEST ---
          // Wood Body
          ctx.fillStyle = '#78350f'; // Dark shadow wood
          ctx.fillRect(bx + 8, by + 12, 32, 24);
          ctx.fillStyle = '#b45309'; // Main warm oak wood
          ctx.fillRect(bx + 10, by + 14, 28, 20);

          // Wood Planks vertical lines
          ctx.fillStyle = '#78350f';
          ctx.fillRect(bx + 18, by + 14, 2, 20);
          ctx.fillRect(bx + 28, by + 14, 2, 20);

          // Lid Top (Rounded chest look)
          ctx.fillStyle = '#78350f';
          ctx.fillRect(bx + 6, by + 6, 36, 8);
          ctx.fillStyle = '#d97706'; // Lid main
          ctx.fillRect(bx + 8, by + 7, 32, 6);

          // Top specular highlight line on chest lid (120° ambient light)
          ctx.fillStyle = '#fde68a';
          ctx.fillRect(bx + 8, by + 6, 32, 1.5);

          // Iron corner brackets (Golden corners)
          ctx.fillStyle = '#facc15'; // Bright gold
          ctx.fillRect(bx + 6, by + 6, 4, 6);
          ctx.fillRect(bx + 38, by + 6, 4, 6);
          ctx.fillRect(bx + 6, by + 30, 4, 6);
          ctx.fillRect(bx + 38, by + 30, 4, 6);

          // Central Lock plate and keyhole
          ctx.fillStyle = '#f59e0b';
          ctx.fillRect(bx + 20, by + 13, 8, 8);
          ctx.fillStyle = '#1e293b'; // Lock hole
          ctx.fillRect(bx + 23, by + 16, 2, 4);

          // Subtle gleam on lock plate when distant to invite exploration
          if (distToPlayer >= 55) {
            const gleam = Math.sin(Date.now() / 420);
            if (gleam > 0.85) {
              ctx.fillStyle = '#fef08a';
              ctx.fillRect(bx + 21, by + 14, 2, 2);
            }
          }
        } else {
          // --- OPENED CHEST WITH GLOWING REWARDS & SOFT BLOOM ---
          ctx.save();
          ctx.globalAlpha = 0.34;
          ctx.drawImage(getGoldHaloStamp(), bx - 4, by - 10, 56, 56);
          ctx.restore();

          // Rising magic sparkles
          const osc = Math.sin(Date.now() / 200) * 3;
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(bx + 14, by + 2 - osc, 3, 3);
          ctx.fillRect(bx + 30, by - 2 + osc, 2, 2);

          // Chest Open Body
          ctx.fillStyle = '#451a03'; // Dark opened void
          ctx.fillRect(bx + 8, by + 18, 32, 18);

          // Overflowing Gold and Treasures inside
          ctx.fillStyle = '#f59e0b'; // Gold coins pile
          ctx.fillRect(bx + 10, by + 15, 28, 5);
          // Gems sparkles
          ctx.fillStyle = '#60a5fa'; // Blue diamond
          ctx.fillRect(bx + 14, by + 14, 3, 3);
          ctx.fillStyle = '#ec4899'; // Pink ruby
          ctx.fillRect(bx + 28, by + 13, 3, 3);
          ctx.fillStyle = '#34d399'; // Emerald jewel
          ctx.fillRect(bx + 22, by + 12, 3, 3);

          // Open Lid (Thrown backwards at an angle)
          ctx.fillStyle = '#78350f';
          ctx.fillRect(bx + 8, by + 4, 32, 6);
          ctx.fillStyle = '#92400e';
          ctx.fillRect(bx + 10, by + 5, 28, 4);
          ctx.fillStyle = '#facc15'; // Gold brackets
          ctx.fillRect(bx + 8, by + 4, 3, 3);
          ctx.fillRect(bx + 37, by + 4, 3, 3);
        }
      }
    };

    const drawNPC = (npc: NPC) => {
      const nx = npc.x - cam.x;
      const ny = npc.y - cam.y;
      const cx = nx + 16;
      const cy = ny + 16;

      if (nx > -48 && nx < 848 && ny > -48 && ny < 498) {
        // Sutil pulso de luz dourada na base com anel suave when Lucky is within interaction range
        const distToPlayer = Math.hypot((playerRef.current.x + 16) - (npc.x + 16), (playerRef.current.y + 16) - (npc.y + 16));
        if (distToPlayer < 58) {
          const time = performance.now() * 0.004;
          const pulse = (Math.sin(time * 3 + nx * 0.1) + 1) * 0.5;
          const haloAlpha = 0.24 + pulse * 0.18;
          const ringR = 22 + pulse * 4;

          ctx.save();
          ctx.globalAlpha = haloAlpha;
          ctx.drawImage(getGoldHaloStamp(), cx - 29, ny + 19.5, 58, 24);
          ctx.globalAlpha = 1;

          ctx.strokeStyle = `rgba(254, 240, 138, ${haloAlpha * 0.85})`;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.ellipse(cx, ny + 31.5, ringR, ringR * 0.45, 0, 0, Math.PI * 2);
          ctx.stroke();

          // Orbiting golden micro-sparks on active ring
          for (let i = 0; i < 4; i++) {
            const sparkAngle = time * 2.2 + (i * Math.PI) / 2;
            const spX = cx + Math.cos(sparkAngle) * ringR;
            const spY = ny + 31.5 + Math.sin(sparkAngle) * (ringR * 0.45);
            ctx.fillStyle = i % 2 === 0 ? '#fef08a' : '#f59e0b';
            ctx.beginPath();
            ctx.arc(spX, spY, 1.3, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.restore();
        }

        // Staggered bounce idle animation
        // Character-specific organic breathing and subtle idle kinetics
        const now = Date.now();
        const breathPhase = (now / 380) + (nx * 0.15);
        const npcBounce = Math.sin(breathPhase) * 1.4;
        const breathScaleY = 1 + Math.sin(breathPhase) * 0.02;
        const breathScaleX = 1 - Math.sin(breathPhase) * 0.015;

        ctx.save();
        ctx.translate(cx, cy + npcBounce);
        ctx.scale(breathScaleX, breathScaleY);
        ctx.translate(-cx, -cy);

        // Render Totem Guia (monolito de pedra) ou fallback simples; os 7 Campeões usam ChampionRenderer
        const mask = npc.mask;

        if (mask === 'totem') {
          // --- TOTEM GUIA (ANCIENT FRACTION PILLAR) ---
          // Mossy Slate Stone Monolith with weathered beveling
          ctx.fillStyle = '#64748b';
          ctx.beginPath();
          ctx.roundRect(cx - 9.5, cy - 12.5, 19, 28, 3.5);
          ctx.fill();
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 1.4;
          ctx.stroke();
          // Weathered side shading
          ctx.fillStyle = '#475569';
          ctx.fillRect(cx - 9.5, cy + 10.5, 19, 4.5);
          ctx.fillRect(cx - 9.5, cy - 12.5, 3.5, 23);

          // Glowing Inscribed Fraction Glyphs with harmonic pulse
          const glyphPulse = (Math.sin(now / 350) + 1) * 0.5;
          ctx.fillStyle = `rgba(250, 204, 21, ${0.55 + glyphPulse * 0.45})`;
          ctx.fillRect(cx - 7, cy - 6, 14, 2.8);
          ctx.fillRect(cx - 5, cy + 3.5, 10, 2.8);

          // Friendly carved stone eyes & peaceful smile
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(cx - 4.5, cy - 1, 2.4, 2.4);
          ctx.fillRect(cx + 2.1, cy - 1, 2.4, 2.4);
          ctx.fillStyle = '#facc15';
          ctx.fillRect(cx - 4, cy - 0.5, 1, 1);
          ctx.fillRect(cx + 2.6, cy - 0.5, 1, 1);
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(cx - 2.5, cy + 6.5, 5, 1.8);

          // Braided straw rope with paper zigzags (Shimenawa & Shide)
          ctx.fillStyle = '#d97706';
          ctx.fillRect(cx - 10.5, cy - 10.5, 21, 2.6);
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.moveTo(cx - 4.5, cy - 8);
          ctx.lineTo(cx - 2.5, cy - 4.5);
          ctx.lineTo(cx - 3.5, cy - 3.5);
          ctx.moveTo(cx + 2.5, cy - 8);
          ctx.lineTo(cx + 4.5, cy - 4.5);
          ctx.lineTo(cx + 3.5, cy - 3.5);
          ctx.stroke();

          // Levitating Divine Sun-Flame Orb on top with gentle harmonic floating
          const orbY = cy - 20.5 + Math.sin(now / 200) * 2.5;
          ctx.save();
          ctx.globalAlpha = 0.85;
          ctx.drawImage(getGoldHaloStamp(), cx - 11, orbY - 11, 22, 22);
          ctx.restore();

          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(cx, orbY, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(cx, orbY, 2.2, 0, Math.PI * 2);
          ctx.fill();

        } else {
          // --- FALLBACK DETAILED NINJA / KEEPER ---
          ctx.fillStyle = '#475569';
          ctx.beginPath();
          ctx.roundRect(cx - 8, cy - 10, 16, 24, 3);
          ctx.fill();
          ctx.fillStyle = '#cbd5e1';
          ctx.fillRect(cx - 6, cy - 8, 12, 6);
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(cx - 6, cy - 6, 12, 3);
        }

        ctx.restore();
      }
    };

    // Lucky pixel-art 16-bits e seu contorno de oclusão são renderizados por LuckyCharacterRenderer (luckySprite.ts)
    // Balões de emotes 16×16 na Camada 4 são geridos por NpcReactionSystem (npcReactionSystem.ts)

    // Camada 4 Helper: Banner flutuante de baú próximo
    const drawChestFloatingPrompt = (chest: Chest) => {
      if (chest.aberto) return;
      const bx = chest.x - cam.x;
      const by = chest.y - cam.y;
      if (bx <= -48 || bx >= 848 || by <= -48 || by >= 498) return;

      const distToPlayer = Math.hypot((playerRef.current.x + 16) - (chest.x + 24), (playerRef.current.y + 16) - (chest.y + 24));
      if (distToPlayer >= 55) return;

      const cBounce = Math.sin(Date.now() / 200) * 2;
      const cY = by - 14 + cBounce;
      const cX = bx + 24;

      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.beginPath();
      ctx.roundRect(cX - 48, cY - 8, 96, 18, 5);
      ctx.fill();

      ctx.fillStyle = '#451a03';
      ctx.beginPath();
      ctx.roundRect(cX - 46, cY - 9, 92, 18, 4);
      ctx.fill();
      ctx.fillStyle = '#78350f';
      ctx.fillRect(cX - 44, cY - 8, 88, 5);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = '#10b981';
      ctx.beginPath();
      ctx.arc(cX - 35, cY, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cX - 36, cY - 4.5, 2, 2);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 8.5px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Abrir Baú [Tocar]', cX + 5, cY + 3);
      ctx.restore();
    };

    // Montagem da lista unificada de YSortableEntity para Camadas 1 e 2
    const pipelineEntities: YSortableEntity[] = [];

    const visibleScenery = mapManager.getVisibleScenery(cam, 800, 450, 160);
    for (const sc of visibleScenery) {
      pipelineEntities.push(mapManager.toYSortableSceneryEntity(sc, cam));
    }

    // Monumentos dos biomas temáticos, Acampamentos das 4 Equipas, Quadro e os 22 Habitantes
    const chestsOpenedCount = chestsRef.current.filter((c) => c.aberto).length;
    pipelineEntities.push(
      ...mapManager.hubLandmarks.getYSortableEntities(cam, defeatedChampionsRef.current),
      ...mapManager.teamCamps.getYSortableEntities(
        cam,
        selectedTeamRef.current,
        playerRef.current,
        defeatedChampionsRef.current,
        solvedFractionsCountRef.current,
        chestsOpenedCount,
        sideQuestTrophiesCountRef.current,
        (teamId) => ({
          jumpOffsetY: npcReactionSystemRef.current.getEntityJumpOffsetY(`team_leader_${teamId}`),
          facing: npcReactionSystemRef.current.getEntityFacingOverride(`team_leader_${teamId}`),
        })
      ),
      ...mapManager.villagerManager.getYSortableEntities(
        cam,
        villagerQuestStatesRef.current,
        (villagerId) => npcReactionSystemRef.current.getEntityJumpOffsetY(`villager_${villagerId}`)
      ),
      ...mapManager.interactionManager.getSignpostYSortableEntities(cam),
      ...mapManager.bambooLandmarks.getYSortableEntities(cam, {
        isWoodcutterFenceRepaired:
          villagerQuestStatesRef.current['q_bamboo_woodcutter'] === 'COMPLETED',
        isKodamaBrothersSaved:
          villagerQuestStatesRef.current['q_bamboo_kodama'] === 'COMPLETED',
        isTeaMasterComplete:
          villagerQuestStatesRef.current['q_bamboo_tea_master'] === 'COMPLETED',
      }),
      ...mapManager.tanookiLandmarks.getYSortableEntities(cam, {
        isRamenChefComplete:
          villagerQuestStatesRef.current['q_tanooki_ramen_chef'] === 'COMPLETED',
        isSkaterPontaComplete:
          villagerQuestStatesRef.current['q_tanooki_skater_apprentice'] === 'COMPLETED',
        isBiomeCelebrated: celebratedBiomesRef.current.CIDADE_TANOOKI,
      }),
      ...mapManager.snowLandmarks.getYSortableEntities(cam, {
        isAinuClimberComplete:
          villagerQuestStatesRef.current['q_mountain_ainu_climber'] === 'COMPLETED',
        isYukiOnnaComplete:
          villagerQuestStatesRef.current['q_mountain_yukionna'] === 'COMPLETED',
        isOnsenGuardianComplete:
          villagerQuestStatesRef.current['q_mountain_onsen_guardian'] === 'COMPLETED',
      }),
      ...mapManager.lavaLandmarks.getYSortableEntities(cam, {
        isBlacksmithComplete:
          villagerQuestStatesRef.current['q_lava_kitsune_blacksmith'] === 'COMPLETED',
        isRugbyCoachComplete:
          villagerQuestStatesRef.current['q_lava_rugby_coach'] === 'COMPLETED',
        isAlchemistComplete:
          villagerQuestStatesRef.current['q_lava_obsidian_alchemist'] === 'COMPLETED',
      }),
      ...mapManager.lotusLandmarks.getYSortableEntities(cam, {
        isKappaFisherComplete:
          villagerQuestStatesRef.current['q_lotus_kappa_fisher'] === 'COMPLETED',
        isLotusPriestessComplete:
          villagerQuestStatesRef.current['q_lotus_priestess'] === 'COMPLETED',
      }),
      ...mapManager.archerBeachLandmarks.getYSortableEntities(cam, {
        isKenjiComplete:
          villagerQuestStatesRef.current['q_beach_samurai_archer'] === 'COMPLETED',
        isTakumiComplete:
          villagerQuestStatesRef.current['q_beach_boat_builder'] === 'COMPLETED',
        isShioriComplete:
          villagerQuestStatesRef.current['q_beach_pearl_diver'] === 'COMPLETED',
        isBiomeCelebrated: celebratedBiomesRef.current.PRAIA_DO_ARQUEIRO,
      }),
      ...mapManager.beachLandmarks.getYSortableEntities(cam, {
        isKaitoComplete:
          villagerQuestStatesRef.current['q_tropical_kijimuna_runner'] === 'COMPLETED',
        isHanaComplete:
          villagerQuestStatesRef.current['q_tropical_banyan_botanist'] === 'COMPLETED',
        isRenComplete:
          villagerQuestStatesRef.current['q_tropical_taiko_drummer'] === 'COMPLETED',
        isSoraComplete:
          villagerQuestStatesRef.current['q_tropical_lighthouse_keeper'] === 'COMPLETED',
        isBiomeCelebrated: celebratedBiomesRef.current.COSTA_TROPICAL,
      })
    );

    for (const chest of chestsRef.current) {
      pipelineEntities.push({
        id: `chest_${chest.id}`,
        x: chest.x,
        y: chest.y,
        width: 48,
        height: 40,
        sortY: chest.y + 35,
        hitbox: { offsetX: 8, offsetY: 16, width: 32, height: 18 },
        shadowRadiusX: 18,
        render: () => drawChest(chest),
      });
    }

    for (const npc of npcs) {
      if (mapManager.championRenderer.isChampionNpc(npc)) {
        const npcActorId = `npc_${npc.nome}`;
        pipelineEntities.push(
          mapManager.championRenderer.createYSortableEntity(
            npc,
            cam,
            defeatedChampions.includes(npc.biome),
            {
              facing: npcReactionSystemRef.current.getEntityFacingOverride(npcActorId),
              jumpOffsetY: npcReactionSystemRef.current.getEntityJumpOffsetY(npcActorId),
            }
          )
        );
      } else {
        pipelineEntities.push({
          id: `npc_${npc.nome}`,
          x: npc.x,
          y: npc.y - 6,
          width: 32,
          height: 38,
          sortY: npc.y + 32,
          hitbox: { offsetX: 5, offsetY: 20, width: 22, height: 14 },
          shadowRadiusX: 15,
          render: () => drawNPC(npc),
        });
      }
    }

    const pState = playerRef.current;
    const luckyDrawX = pState.x - 8;  // Centra 48px sobre a âncora atual dos pés (x + 16)
    const luckyDrawY = pState.y - 20; // Alinha y + 56 - 4 exatamente na base dos pés (y + 32)
    pipelineEntities.push(
      luckyRendererRef.current.createYSortableEntity(luckyDrawX, luckyDrawY, cam.x, cam.y)
    );

    // Execução estrita do pipeline de 5 camadas com Y-Sorting e viewport culling (128px)
    renderPipelineRef.current.renderFrame(
      ctx,
      cam,
      { width: 800, height: 450 },
      performance.now(),
      {
        // Camada 0: Terreno Base (Horizonte oceânico + TileRenderer pixel-art 16-bits)
        renderLayer0Terrain: (renderCtx, camPos, timeMs) => {
          mapManager.renderOceanAndHorizon(renderCtx, camPos, 800, 450);
          mapManager.renderGround(renderCtx, camPos, timeMs, visibleBounds, 800, 450);
        },

        // Camada 1: Decoração Rasteira + Efeitos reativos de movimento no chão (pegadas, ondas, poeira)
        renderLayer1GroundDecals: (renderCtx, camPos, timeMs) => {
          mapManager.renderDecals(renderCtx, camPos, 800, 450);
          mapManager.hubLandmarks.renderGroundMedallion(renderCtx, camPos);
          mapManager.teamCamps.renderLayer1CampGround(
            renderCtx,
            camPos,
            timeMs,
            selectedTeamRef.current,
            { x: playerRef.current.x, y: playerRef.current.y }
          );
          mapManager.bambooLandmarks.renderGroundFeatures(renderCtx, camPos, timeMs);
          mapManager.tanookiLandmarks.renderGroundArena(renderCtx, camPos);
          mapManager.snowLandmarks.renderGroundFeatures(renderCtx, camPos, timeMs, {
            isAinuClimberComplete:
              villagerQuestStatesRef.current['q_mountain_ainu_climber'] === 'COMPLETED',
            isYukiOnnaComplete:
              villagerQuestStatesRef.current['q_mountain_yukionna'] === 'COMPLETED',
            isOnsenGuardianComplete:
              villagerQuestStatesRef.current['q_mountain_onsen_guardian'] === 'COMPLETED',
          });
          mapManager.lavaLandmarks.renderGroundFeatures(renderCtx, camPos, timeMs, {
            isBlacksmithComplete:
              villagerQuestStatesRef.current['q_lava_kitsune_blacksmith'] === 'COMPLETED',
            isRugbyCoachComplete:
              villagerQuestStatesRef.current['q_lava_rugby_coach'] === 'COMPLETED',
            isAlchemistComplete:
              villagerQuestStatesRef.current['q_lava_obsidian_alchemist'] === 'COMPLETED',
          });
          mapManager.lotusLandmarks.renderGroundFeatures(renderCtx, camPos, timeMs, {
            isKappaFisherComplete:
              villagerQuestStatesRef.current['q_lotus_kappa_fisher'] === 'COMPLETED',
            isLotusPriestessComplete:
              villagerQuestStatesRef.current['q_lotus_priestess'] === 'COMPLETED',
          });
          mapManager.archerBeachLandmarks.renderGroundFeatures(renderCtx, camPos, timeMs, {
            isKenjiComplete:
              villagerQuestStatesRef.current['q_beach_samurai_archer'] === 'COMPLETED',
            isTakumiComplete:
              villagerQuestStatesRef.current['q_beach_boat_builder'] === 'COMPLETED',
            isShioriComplete:
              villagerQuestStatesRef.current['q_beach_pearl_diver'] === 'COMPLETED',
          });
          mapManager.beachLandmarks.renderGroundFeatures(renderCtx, camPos, timeMs, {
            isKaitoComplete:
              villagerQuestStatesRef.current['q_tropical_kijimuna_runner'] === 'COMPLETED',
            isHanaComplete:
              villagerQuestStatesRef.current['q_tropical_banyan_botanist'] === 'COMPLETED',
            isRenComplete:
              villagerQuestStatesRef.current['q_tropical_taiko_drummer'] === 'COMPLETED',
            isSoraComplete:
              villagerQuestStatesRef.current['q_tropical_lighthouse_keeper'] === 'COMPLETED',
            isBiomeCelebrated: celebratedBiomesRef.current.COSTA_TROPICAL,
          });
          renderTutorialGroundRing(
            renderCtx,
            camPos,
            timeMs,
            tutorialStepRef.current,
            reducedMotionRef.current
          );
          drawClickTargetMarker();
        },
        renderLayer1MovementVfx: (renderCtx, camPos) => {
          movementVfxRef.current.renderLayer1(renderCtx, camPos);
        },
        renderLayer1ChampionHalos: (renderCtx, camPos, timeMs) => {
          mapManager.renderChampionHalos(
            renderCtx,
            npcs,
            camPos,
            timeMs,
            defeatedChampions,
            nearbyNPC?.nome ?? null
          );
        },

        // Camada 2: Entidades e Objetos com Y-Sorting + Rastro Dash Ninja + Transparência Inteligente (0.72)
        entities: pipelineEntities,
        player: {
          id: 'player_lucky',
          x: luckyDrawX,
          y: luckyDrawY,
          width: LuckyCharacterRenderer.RENDER_WIDTH,
          height: LuckyCharacterRenderer.RENDER_HEIGHT,
          sortY: luckyDrawY + LuckyCharacterRenderer.RENDER_HEIGHT - 4,
          renderSilhouetteOutline: (renderCtx) =>
            luckyRendererRef.current.renderSilhouetteOutline(
              renderCtx,
              luckyDrawX - cam.x,
              luckyDrawY - cam.y
            ),
        },
        renderLayer2PlayerDashTrail: (renderCtx, camPos) => {
          movementVfxRef.current.renderLayer2Trail(renderCtx, camPos, luckyRendererRef.current);
        },
        renderLayer2PlayerDashWind: (renderCtx, camPos) => {
          movementVfxRef.current.renderLayer2Wind(renderCtx, camPos);
        },

        // Camada 3: Coberturas Altas / Overhang (Torii, Dojo, Tendas Jinmaku, Machiyas, Pórticos, Chōchin e Cabanas Chise)
        renderLayer3Overhang: (renderCtx, camPos, timeMs) => {
          const pPos = {
            x: playerRef.current.x,
            y: playerRef.current.y,
          };
          mapManager.renderOverhead(renderCtx, camPos, pPos, 800, 450);
          mapManager.hubLandmarks.renderToriiOverhang(renderCtx, camPos, pPos);
          mapManager.hubLandmarks.renderShrineGoldenBeam(
            renderCtx,
            camPos,
            defeatedChampionsRef.current,
            timeMs
          );
          mapManager.hubLandmarks.renderFestivePennants(
            renderCtx,
            camPos,
            timeMs,
            celebratedBiomesRef.current.PRACA_CENTRAL,
            reducedMotionRef.current
          );
          mapManager.teamCamps.renderTentOverhangs(renderCtx, camPos, pPos, timeMs);
          mapManager.bambooLandmarks.renderDojoOverhang(renderCtx, camPos, pPos);
          mapManager.tanookiLandmarks.renderOverhangs(renderCtx, camPos, pPos, timeMs, {
            isNeonArtisanComplete:
              villagerQuestStatesRef.current['q_tanooki_neon_artisan'] === 'COMPLETED',
            isBiomeCelebrated: celebratedBiomesRef.current.CIDADE_TANOOKI,
          });
          mapManager.snowLandmarks.renderOverhangs(renderCtx, camPos, pPos);
          mapManager.lavaLandmarks.renderOverhangs(renderCtx, camPos, pPos);
          mapManager.lotusLandmarks.renderOverhangs(renderCtx, camPos, pPos, timeMs);
          mapManager.beachLandmarks.renderOverhangs(renderCtx, camPos, pPos, timeMs, {
            isKaitoComplete:
              villagerQuestStatesRef.current['q_tropical_kijimuna_runner'] === 'COMPLETED',
            isHanaComplete:
              villagerQuestStatesRef.current['q_tropical_banyan_botanist'] === 'COMPLETED',
            isRenComplete:
              villagerQuestStatesRef.current['q_tropical_taiko_drummer'] === 'COMPLETED',
            isSoraComplete:
              villagerQuestStatesRef.current['q_tropical_lighthouse_keeper'] === 'COMPLETED',
          });
        },

        // Camada 4: Atmosfera (partículas, clima) e UI do Mundo (!, ?, [E], tooltips de pedestais)
        renderLayer4AtmosphereAndUI: (renderCtx, camPos, timeMs) => {
          // 4a. Partículas climáticas e efeitos de explosão/poeira
          particlesRef.current.forEach((p) => {
            const rx = p.x - camPos.x;
            const ry = p.y - camPos.y;

            if (rx > -30 && rx < 830 && ry > -30 && ry < 480) {
              if (p.tipo === 'poeira') {
                const alpha = Math.max(0, 1 - p.vida / p.vidaMax) * 0.55;
                renderCtx.save();
                renderCtx.globalAlpha = alpha;
                renderCtx.fillStyle = p.cor;
                renderCtx.beginPath();
                renderCtx.ellipse(rx, ry, p.tamanho, p.tamanho * 0.65, 0, 0, Math.PI * 2);
                renderCtx.fill();
                renderCtx.restore();
              } else if (p.tipo === 'estrela') {
                const alpha = Math.max(0, 1 - p.vida / p.vidaMax);
                const rOut = p.tamanho;
                const rIn = p.tamanho * 0.28;
                renderCtx.save();
                renderCtx.globalAlpha = alpha;
                renderCtx.translate(rx, ry);
                if (p.rotacao) renderCtx.rotate(p.rotacao);
                renderCtx.fillStyle = p.cor;
                renderCtx.beginPath();
                for (let i = 0; i < 4; i++) {
                  const a = (i * Math.PI) / 2;
                  renderCtx.lineTo(Math.cos(a) * rOut, Math.sin(a) * rOut);
                  const aIn = a + Math.PI / 4;
                  renderCtx.lineTo(Math.cos(aIn) * rIn, Math.sin(aIn) * rIn);
                }
                renderCtx.closePath();
                renderCtx.fill();
                renderCtx.fillStyle = '#ffffff';
                renderCtx.beginPath();
                renderCtx.arc(0, 0, rIn * 0.85, 0, Math.PI * 2);
                renderCtx.fill();
                renderCtx.restore();
              } else if (p.tipo === 'anel') {
                const alpha = Math.max(0, 1 - p.vida / p.vidaMax);
                renderCtx.save();
                renderCtx.strokeStyle = p.cor;
                renderCtx.globalAlpha = alpha;
                renderCtx.lineWidth = Math.max(1, 2.4 * alpha);
                renderCtx.beginPath();
                renderCtx.ellipse(rx, ry, p.tamanho, p.tamanho * 0.48, 0, 0, Math.PI * 2);
                renderCtx.stroke();
                renderCtx.restore();
              } else if (p.tipo === 'clima' && p.oscilacao !== undefined) {
                const rot = (p.rotacao || 0) + p.oscilacao * 0.45;
                const flutter3D = Math.max(0.25, Math.abs(Math.cos(p.oscilacao * 0.85)));
                const alpha = Math.min(1, Math.min(p.vida / 0.5, (p.vidaMax - p.vida) / 0.5));
                renderCtx.save();
                renderCtx.translate(rx, ry);
                renderCtx.rotate(rot);
                renderCtx.globalAlpha = Math.max(0.08, alpha);
                renderCtx.fillStyle = p.cor;
                renderCtx.beginPath();
                renderCtx.ellipse(0, 0, p.tamanho, p.tamanho * 0.52 * flutter3D, 0, 0, Math.PI * 2);
                renderCtx.fill();
                renderCtx.restore();
              } else if (p.tipo === 'clima') {
                const alpha = Math.min(1, Math.min(p.vida / 0.4, (p.vidaMax - p.vida) / 0.4));
                renderCtx.save();
                renderCtx.globalAlpha = Math.max(0.08, alpha);
                renderCtx.fillStyle = p.cor;
                renderCtx.beginPath();
                renderCtx.arc(rx, ry, p.tamanho, 0, Math.PI * 2);
                renderCtx.fill();
                renderCtx.restore();
              } else {
                renderCtx.fillStyle = p.cor;
                renderCtx.beginPath();
                renderCtx.arc(rx, ry, p.tamanho, 0, Math.PI * 2);
                renderCtx.fill();
              }
            }
          });

          // 4b. Atmosfera viva, partículas por bioma (Object Pool), iluminação Dia/Noite & luzes aditivas
          const komorebiDeltaMs = reducedMotionRef.current
            ? 0
            : Math.min(50, Math.max(1, timeMs - lastKomorebiRenderMsRef.current));
          lastKomorebiRenderMsRef.current = timeMs;
          const activeBiomeZone = mapManager.getBiomeAt(
            Math.floor((playerRef.current.x + 16) / mapManager.TILE_SIZE),
            Math.floor((playerRef.current.y + 16) / mapManager.TILE_SIZE)
          );
          mapManager.tanookiLandmarks.renderLayer4Glows(
            renderCtx,
            camPos,
            activeBiomeZone,
            timeMs,
            {
              isRamenChefComplete:
                villagerQuestStatesRef.current['q_tanooki_ramen_chef'] === 'COMPLETED',
              isSkaterPontaComplete:
                villagerQuestStatesRef.current['q_tanooki_skater_apprentice'] === 'COMPLETED',
              isNeonArtisanComplete:
                villagerQuestStatesRef.current['q_tanooki_neon_artisan'] === 'COMPLETED',
              isBiomeCelebrated: celebratedBiomesRef.current.CIDADE_TANOOKI,
            }
          );
          if (!reducedMotionRef.current) {
            mapManager.lotusLandmarks.renderLayer4LotusAtmosphere(
              renderCtx,
              camPos,
              800,
              450,
              activeBiomeZone,
              timeMs,
              komorebiDeltaMs,
              {
                isKappaFisherComplete:
                  villagerQuestStatesRef.current['q_lotus_kappa_fisher'] === 'COMPLETED',
                isLotusPriestessComplete:
                  villagerQuestStatesRef.current['q_lotus_priestess'] === 'COMPLETED',
              }
            );
            mapManager.archerBeachLandmarks.renderLayer4Sparkles(
              renderCtx,
              camPos,
              activeBiomeZone,
              timeMs,
              {
                isKenjiComplete:
                  villagerQuestStatesRef.current['q_beach_samurai_archer'] === 'COMPLETED',
                isTakumiComplete:
                  villagerQuestStatesRef.current['q_beach_boat_builder'] === 'COMPLETED',
                isShioriComplete:
                  villagerQuestStatesRef.current['q_beach_pearl_diver'] === 'COMPLETED',
              }
            );
            mapManager.beachLandmarks.renderLayer4CoastalAtmosphere(
              renderCtx,
              camPos,
              800,
              450,
              activeBiomeZone,
              timeMs,
              komorebiDeltaMs,
              (gx, gy) => {
                const t = mapManager.mapaMatriz[gy]?.[gx];
                return t === TileType.SHALLOW_WATER || t === TileType.DEEP_WATER;
              },
              {
                isKaitoComplete:
                  villagerQuestStatesRef.current['q_tropical_kijimuna_runner'] === 'COMPLETED',
                isHanaComplete:
                  villagerQuestStatesRef.current['q_tropical_banyan_botanist'] === 'COMPLETED',
                isRenComplete:
                  villagerQuestStatesRef.current['q_tropical_taiko_drummer'] === 'COMPLETED',
                isSoraComplete:
                  villagerQuestStatesRef.current['q_tropical_lighthouse_keeper'] === 'COMPLETED',
              }
            );
          }

          atmosphereEngineRef.current.renderParticles(renderCtx, camPos, 800, 450);
          atmosphereEngineRef.current.renderLightingAndLights(
            renderCtx,
            camPos,
            800,
            450,
            defeatedChampionsRef.current,
            {
              isRamenChefComplete:
                villagerQuestStatesRef.current['q_tanooki_ramen_chef'] === 'COMPLETED',
              isNeonArtisanComplete:
                villagerQuestStatesRef.current['q_tanooki_neon_artisan'] === 'COMPLETED',
              isBlacksmithComplete:
                villagerQuestStatesRef.current['q_lava_kitsune_blacksmith'] === 'COMPLETED',
              isAlchemistComplete:
                villagerQuestStatesRef.current['q_lava_obsidian_alchemist'] === 'COMPLETED',
              isKaitoComplete:
                villagerQuestStatesRef.current['q_tropical_kijimuna_runner'] === 'COMPLETED',
              isHanaComplete:
                villagerQuestStatesRef.current['q_tropical_banyan_botanist'] === 'COMPLETED',
              isSoraComplete:
                villagerQuestStatesRef.current['q_tropical_lighthouse_keeper'] === 'COMPLETED',
            }
          );
          mapManager.renderForegroundFraming(renderCtx, camPos, 800, 450);

          // 4c. Balões de emotes 16×16 unificados (Lucky, Campeões, Totem Guia, Líderes e 22 Habitantes), baús e pedestais
          const nearbyInteractiveActorId = nearbyVillagerIdRef.current
            ? `villager_${nearbyVillagerIdRef.current}`
            : nearbyCampBannerRef.current?.key.startsWith('LEADER_')
            ? `team_leader_${nearbyCampBannerRef.current.key.replace('LEADER_', '')}`
            : nearbyNPC
            ? `npc_${nearbyNPC.nome}`
            : null;
          npcReactionSystemRef.current.renderLayer4Emotes(
            renderCtx,
            camPos,
            timeMs,
            nearbyInteractiveActorId,
            reducedMotionRef.current
          );
          for (const chest of chestsRef.current) {
            drawChestFloatingPrompt(chest);
          }
          mapManager.hubLandmarks.renderPedestalProximityTooltip(
            renderCtx,
            camPos,
            { x: playerRef.current.x, y: playerRef.current.y },
            defeatedChampions,
            timeMs
          );

          // 4d. Indicador de equipamentos esportivos próximos
          const px = playerRef.current.x + 16;
          const py = playerRef.current.y + 16;
          const sportsEquipments = [
            { name: 'Mesa de Ping Pong', x: 29 * 48 + 24, y: 6 * 48 + 24, r: 42, color: '#10b981', action: 'Treinar Saque' },
            { name: 'Parede de Escalada', x: 7 * 48 + 24, y: 6 * 48 + 24, r: 42, color: '#38bdf8', action: 'Treinar Reflexos' },
            { name: 'Suporte de Arcos', x: 51 * 48 + 24, y: 6 * 48 + 24, r: 42, color: '#f59e0b', action: 'Inspecionar Arcos' },
            { name: 'Bloco de Natação', x: 7 * 48 + 24, y: 22 * 48 + 24, r: 42, color: '#06b6d4', action: 'Mergulho Olímpico' },
            { name: 'Rampa de Skate', x: 50 * 48 + 24, y: 22 * 48 + 24, r: 42, color: '#c084fc', action: 'Praticar Manobra' },
            { name: 'Hurdle de Corrida', x: 13 * 48 + 24, y: 37 * 48 + 24, r: 42, color: '#facc15', action: 'Salto de Velocidade' },
            { name: 'Bola de Rugby de Lava', x: 44 * 48 + 24, y: 37 * 48 + 24, r: 42, color: '#ea580c', action: 'Chutar Drop Goal' },
          ];

          for (const item of sportsEquipments) {
            const dist = Math.hypot(px - item.x, py - item.y);
            if (dist < item.r + 14) {
              const sx = item.x - camPos.x;
              const sy = item.y - camPos.y;
              if (sx > -60 && sx < 860 && sy > -60 && sy < 500) {
                const time = performance.now() * 0.003;
                const pulse = (Math.sin(time * 3) + 1) * 0.5;
                const ringR = 24 + pulse * 4;

                renderCtx.save();
                renderCtx.strokeStyle = item.color;
                renderCtx.lineWidth = 1.6;
                renderCtx.beginPath();
                renderCtx.ellipse(sx, sy + 10, ringR, ringR * 0.45, 0, 0, Math.PI * 2);
                renderCtx.stroke();

                for (let i = 0; i < 3; i++) {
                  const spAngle = time * 2 + (i * Math.PI * 2) / 3;
                  const spX = sx + Math.cos(spAngle) * ringR;
                  const spY = sy + 10 + Math.sin(spAngle) * (ringR * 0.45);
                  renderCtx.fillStyle = '#fde047';
                  renderCtx.beginPath();
                  renderCtx.arc(spX, spY, 1.2, 0, Math.PI * 2);
                  renderCtx.fill();
                }

                const bY = sy - 24 + Math.sin(Date.now() / 200) * 2;
                renderCtx.fillStyle = 'rgba(28, 20, 14, 0.55)';
                renderCtx.beginPath();
                renderCtx.roundRect(sx - 54, bY - 8, 108, 17, 4);
                renderCtx.fill();

                renderCtx.fillStyle = '#1c140d';
                renderCtx.beginPath();
                renderCtx.roundRect(sx - 52, bY - 9, 104, 18, 4);
                renderCtx.fill();
                renderCtx.strokeStyle = item.color;
                renderCtx.lineWidth = 1.2;
                renderCtx.stroke();

                renderCtx.fillStyle = '#fef08a';
                renderCtx.font = 'bold 8.5px "Fredoka", sans-serif';
                renderCtx.textAlign = 'center';
                renderCtx.fillText(`${item.name} · ${item.action}`, sx, bY + 3);
                renderCtx.restore();
              }
            }
          }

          // 4e. O indicador flutuante [ESPAÇO] / [ A ] sobre entidades interativas é renderizado na camada React over-canvas

          // 4f. Toasts diegéticos de recompensa
          for (const t of floatingToastsRef.current) {
            const sx = t.x - camPos.x;
            const sy = t.y - camPos.y;
            if (sx > -70 && sx < 870 && sy > -50 && sy < 500) {
              const progress = t.life / t.maxLife;
              const alpha = progress < 0.15 ? progress / 0.15 : Math.max(0, 1 - (progress - 0.25) / 0.75);
              const scale = progress < 0.15 ? 0.85 + (progress / 0.15) * 0.15 : 1;

              renderCtx.save();
              renderCtx.globalAlpha = Math.max(0, Math.min(1, alpha));
              renderCtx.translate(sx, sy);
              renderCtx.scale(scale, scale);

              renderCtx.fillStyle = 'rgba(0, 0, 0, 0.45)';
              renderCtx.beginPath();
              renderCtx.roundRect(-60, -9, 120, 22, 6);
              renderCtx.fill();

              renderCtx.fillStyle = '#1c1917';
              renderCtx.beginPath();
              renderCtx.roundRect(-58, -11, 116, 22, 5);
              renderCtx.fill();

              renderCtx.strokeStyle = '#f59e0b';
              renderCtx.lineWidth = 1.4;
              renderCtx.stroke();

              renderCtx.strokeStyle = 'rgba(253, 224, 71, 0.35)';
              renderCtx.lineWidth = 0.8;
              renderCtx.beginPath();
              renderCtx.roundRect(-56, -9, 112, 18, 4);
              renderCtx.stroke();

              const vx = -44;
              const vy = 0;
              renderCtx.fillStyle = '#b45309';
              renderCtx.fillRect(vx - 2, vy - 6, 4, 2);
              renderCtx.fillStyle = 'rgba(255, 255, 255, 0.25)';
              renderCtx.beginPath();
              renderCtx.roundRect(vx - 4, vy - 4, 8, 9, 2);
              renderCtx.fill();
              renderCtx.fillStyle = '#34d399';
              renderCtx.beginPath();
              renderCtx.roundRect(vx - 3, vy - 1, 6, 5, 1);
              renderCtx.fill();
              renderCtx.fillStyle = '#ffffff';
              renderCtx.fillRect(vx - 2, vy - 3, 1.5, 3);

              renderCtx.font = 'bold 9.5px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
              renderCtx.fillStyle = '#fef08a';
              renderCtx.textAlign = 'center';
              renderCtx.fillText(t.text, 8, 3.5);
              renderCtx.restore();
            }
          }

          // 4g. Seta pixel-art 16-bits apontando para o destino ativo do tutorial
          renderTutorialPointerArrow(
            renderCtx,
            camPos,
            800,
            450,
            timeMs,
            tutorialStepRef.current,
            reducedMotionRef.current
          );
        },
      }
    );

    ctx.restore(); // restaura screen shake preservando scale(dpr, dpr)

    // 9. Continuous Multi-Point Biome Atmospheric Color Grading & 120° Directional Sunlight Pass
    const currentLighting = atmosphereEngineRef.current.getLightingState();
    ctx.save();
    // A. 120° Global Directional Sunlight Wash (atenuado durante Entardecer/Noite e Movimento Reduzido)
    const sunlightScale = reducedMotionRef.current
      ? 0
      : Math.max(0, 1 - currentLighting.nightGlowFactor);
    if (sunlightScale > 0.02) {
      ctx.save();
      ctx.globalAlpha = sunlightScale;
      ctx.drawImage(getSunlightCanvas(), 0, 0);
      ctx.restore();
    }

    // B. Continuous Camera-Weighted Atmospheric Interpolation across Biome Boundaries
    const camSamples = [
      { x: cam.x + 400, y: cam.y + 225, w: 0.40 }, // Viewport center
      { x: cam.x + 180, y: cam.y + 120, w: 0.15 }, // Top-left quadrant
      { x: cam.x + 620, y: cam.y + 120, w: 0.15 }, // Top-right quadrant
      { x: cam.x + 180, y: cam.y + 330, w: 0.15 }, // Bottom-left quadrant
      { x: cam.x + 620, y: cam.y + 330, w: 0.15 }, // Bottom-right quadrant
    ];

    const biomeWeights: Record<string, number> = {
      BAMBU: 0,
      NEVE: 0,
      LAGO_LOTUS: 0,
      PALACIO_AGUA: 0,
      CIDADE_SKATE: 0,
      DESERTO: 0,
      LAVA: 0,
      VILA: 0,
    };

    for (const s of camSamples) {
      const b = getBiomaAt(s.x, s.y);
      if (biomeWeights[b] !== undefined) {
        biomeWeights[b] += s.w;
      } else {
        biomeWeights['VILA'] += s.w;
      }
    }

    const tintScale = reducedMotionRef.current
      ? 0
      : Math.max(0.25, 1 - currentLighting.nightGlowFactor * 0.75);

    // 5. CIDADE_SKATE: Anime dusk twilight violet/amber atmosphere
    if (tintScale > 0 && biomeWeights.CIDADE_SKATE > 0.01) {
      const wS = biomeWeights.CIDADE_SKATE * tintScale;
      ctx.fillStyle = `rgba(168, 85, 247, ${0.045 * wS})`;
      ctx.fillRect(0, 0, 800, 450);
      ctx.fillStyle = `rgba(251, 146, 60, ${0.035 * wS})`;
      ctx.fillRect(0, 250, 800, 200);
    }

    // 8. VILA: Warm golden-hour welcoming light with nostalgic Ghibli pasture glow
    if (tintScale > 0 && biomeWeights.VILA > 0.01) {
      const wVil = biomeWeights.VILA * tintScale;
      ctx.fillStyle = `rgba(251, 191, 36, ${0.04 * wVil})`;
      ctx.fillRect(0, 0, 800, 450);
    }

    // C. Soft Natural Perimeter Framing (estampa pré-renderizada)
    ctx.drawImage(getVignetteCanvas(), 0, 0);
    ctx.restore(); // restaura color grading
    ctx.restore(); // restaura scale(dpr, dpr) inicial
  };

  // Pointer & Tap to move handlers on the Canvas
  const updateClickTargetFromPointer = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = 800 / rect.width;
    const scaleY = 450 / rect.height;
    const screenX = (clientX - rect.left) * scaleX;
    const screenY = (clientY - rect.top) * scaleY;

    const worldX = screenX + cameraRef.current.x;
    const worldY = screenY + cameraRef.current.y;

    // Toque/clique direto sobre a Lucky dispara emote expressivo sem mover a personagem
    const luckyCenterX = playerRef.current.x + 16;
    const luckyCenterY = playerRef.current.y + 8;
    if (Math.hypot(worldX - luckyCenterX, worldY - luckyCenterY) < 24) {
      npcReactionSystemRef.current.triggerLuckyManualEmote(
        performance.now(),
        reducedMotionRef.current
      );
      isPointerDraggingOnCanvasRef.current = false;
      clickTargetRef.current = null;
      return;
    }

    // Check if clicked near an NPC (interactive target, adjusted for 64x72 champion sprites)
    let foundNpc: NPC | null = null;
    for (const npc of npcs) {
      const isChamp = mapManager.championRenderer.isChampionNpc(npc);
      const targetCenterY = isChamp ? npc.y - 4 : npc.y + 16;
      const hitRadius = isChamp ? 52 : 48;
      if (Math.hypot(worldX - (npc.x + 16), worldY - targetCenterY) < hitRadius) {
        foundNpc = npc;
        break;
      }
    }

    const campClickTarget = !foundNpc ? mapManager.teamCamps.findClickedTarget(worldX, worldY) : null;
    const shrineClickTarget =
      !foundNpc && !campClickTarget
        ? mapManager.hubLandmarks.findClickedShrineTarget(
            worldX,
            worldY,
            defeatedChampionsRef.current,
            freeRoamUnlockedRef.current
          )
        : null;
    const timeAttackClickTarget =
      !foundNpc && !campClickTarget && !shrineClickTarget
        ? mapManager.hubLandmarks.findClickedTimeAttackTarget(worldX, worldY)
        : null;
    const villagerClickTarget =
      !foundNpc && !campClickTarget && !shrineClickTarget && !timeAttackClickTarget
        ? mapManager.villagerManager.findClickedVillager(
            worldX,
            worldY,
            villagerQuestStatesRef.current,
            pendingDeliveryTargetSetRef.current
          )
        : null;
    const signpostClickTarget =
      !foundNpc && !campClickTarget && !shrineClickTarget && !timeAttackClickTarget && !villagerClickTarget
        ? mapManager.interactionManager.findClickedSignpost(worldX, worldY, mapManager)
        : null;

    const destX = campClickTarget
      ? campClickTarget.x
      : shrineClickTarget
      ? shrineClickTarget.x
      : timeAttackClickTarget
      ? timeAttackClickTarget.x
      : villagerClickTarget
      ? villagerClickTarget.x
      : signpostClickTarget
      ? signpostClickTarget.x
      : Math.max(16, Math.min(mapManager.COLS * 48 - 48, worldX - 16));
    const destY = campClickTarget
      ? campClickTarget.y
      : shrineClickTarget
      ? shrineClickTarget.y
      : timeAttackClickTarget
      ? timeAttackClickTarget.y
      : villagerClickTarget
      ? villagerClickTarget.y
      : signpostClickTarget
      ? signpostClickTarget.y
      : Math.max(16, Math.min(mapManager.ROWS * 48 - 48, worldY - 16));

    clickTargetRef.current = {
      x: destX,
      y: destY,
      originalX: worldX,
      originalY: worldY,
      targetNpc:
        foundNpc ??
        shrineClickTarget?.npc ??
        timeAttackClickTarget?.npc ??
        villagerClickTarget?.npc ??
        signpostClickTarget?.npc ??
        null,
      autoInteractCamp: Boolean(campClickTarget),
    };
    stuckTimerRef.current = 0;
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (gameStateRef.current !== 'EXPLORACAO' || isPausedRef.current) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // safe fallback
    }
    isPointerDraggingOnCanvasRef.current = true;
    updateClickTargetFromPointer(e.clientX, e.clientY);
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isPointerDraggingOnCanvasRef.current) return;
    if (gameStateRef.current !== 'EXPLORACAO' || isPausedRef.current) return;
    updateClickTargetFromPointer(e.clientX, e.clientY);
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    isPointerDraggingOnCanvasRef.current = false;
  };

  // Keep latest handlers in refs to avoid any stale closure issues in the continuous requestAnimationFrame loop
  const updatePhysicsRef = useRef(updatePhysics);
  const renderGameRef = useRef(renderGame);

  useEffect(() => {
    updatePhysicsRef.current = updatePhysics;
    renderGameRef.current = renderGame;
  }); // Runs on every render to ensure game loop always executes with latest props and closure variables

  // Main physical physics & render loop
  useEffect(() => {
    const loop = (timestamp: number) => {
      if (
        gameStateRef.current === 'MENU' ||
        gameStateRef.current === 'MINIJOGO' ||
        gameStateRef.current === 'WIN_GAME'
      ) {
        prevTimeRef.current = timestamp;
        wasPausedInRafRef.current = true;
        requestRef.current = requestAnimationFrame(loop);
        return;
      }

      if (isPausedRef.current) {
        prevTimeRef.current = timestamp;
        if (!wasPausedInRafRef.current) {
          wasPausedInRafRef.current = true;
          if (renderGameRef.current) renderGameRef.current();
        }
        requestRef.current = requestAnimationFrame(loop);
        return;
      }
      wasPausedInRafRef.current = false;

      if (!prevTimeRef.current) prevTimeRef.current = timestamp;
      let dt = (timestamp - prevTimeRef.current) / 1000;
      // Clamp delta time to max 50ms (minimum 20fps equivalent) to prevent jumps or physics tunneling
      if (dt > 0.05) dt = 0.05;
      if (dt <= 0) dt = 1 / 60;
      prevTimeRef.current = timestamp;

      if (updatePhysicsRef.current) updatePhysicsRef.current(dt);
      if (renderGameRef.current) renderGameRef.current();

      requestRef.current = requestAnimationFrame(loop);
    };

    requestRef.current = requestAnimationFrame(loop);
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, []); // Fully stable dependencies: loop is initiated once and runs continuously

  return (
    <div 
      className="relative flex-1 w-full h-full min-h-0 min-w-0 flex items-center justify-center select-none bg-slate-950 overflow-hidden [container-type:size]"
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      {/* Scanline Screen Retro Effect Overlay */}
      <div className="absolute inset-0 pointer-events-none z-10 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.06)_50%)] bg-[length:100%_4px]" />

      <div
        className={`relative flex items-center justify-center shadow-2xl overflow-hidden ${
          fillScreen ? 'rounded-none' : 'rounded-lg'
        }`}
        style={{
          width: 'min(100cqw, calc(100cqh * 16 / 9))',
          height: 'min(100cqh, calc(100cqw * 9 / 16))',
          touchAction: 'none',
          userSelect: 'none',
        }}
      >
        <canvas
          ref={canvasRef}
          id="gameCanvas"
          width={800}
          height={450}
          onPointerDown={handleCanvasPointerDown}
          onPointerMove={handleCanvasPointerMove}
          onPointerUp={handleCanvasPointerUp}
          onPointerCancel={handleCanvasPointerUp}
          onContextMenu={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
          className={`block w-full h-full bg-black outline-none cursor-pointer touch-none transition-all ${
            fillScreen ? 'border-0 rounded-none' : 'rounded-lg'
          }`}
          tabIndex={1}
          style={{
            imageRendering: 'pixelated',
            touchAction: 'none',
            WebkitTouchCallout: 'none',
            userSelect: 'none',
          }}
        />

        {/* Indicador Flutuante React 16-bits sobre entidade interativa ([ESPAÇO] teclado / [ A ] mobile) */}
        {gameState === 'EXPLORACAO' && !isPaused && floatingPrompt && (() => {
          const leftPct = Math.max(9, Math.min(91, (floatingPrompt.screenX / 800) * 100));
          const topPct = Math.max(13, Math.min(86, (floatingPrompt.screenY / 450) * 100));
          return (
            <div
              className="absolute z-20 -translate-x-1/2 -translate-y-full pointer-events-auto select-none"
              style={{ left: `${leftPct}%`, top: `${topPct}%` }}
            >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  triggerActiveInteraction();
                }}
                onPointerDown={(e) => e.stopPropagation()}
                className="group flex flex-col items-center cursor-pointer animate-bounce focus:outline-none"
                title={`${floatingPrompt.actionLabel} — ${floatingPrompt.entityName}`}
              >
                {isTouch ? (
                  <div className="flex flex-col items-center gap-1">
                    <div className="w-11 h-11 rounded-full bg-red-700/95 border-2 border-white shadow-[0_4px_14px_rgba(0,0,0,0.9)] flex items-center justify-center group-active:scale-90 transition-transform">
                      <span className="font-pixel text-sm text-yellow-300 leading-none">A</span>
                    </div>
                    <span className="px-2 py-0.5 bg-gray-900/90 border-2 border-white text-white font-pixel text-[8px] whitespace-nowrap shadow-md">
                      {floatingPrompt.actionLabel}
                    </span>
                  </div>
                ) : (
                  <div className="flex flex-col items-center">
                    <div className="flex items-center gap-1.5 px-2.5 py-1 bg-gray-900/90 border-2 border-white shadow-[0_6px_16px_rgba(0,0,0,0.88)] rounded-[2px] group-hover:bg-gray-800 transition-colors">
                      <span className="px-1.5 py-0.5 bg-yellow-300 text-slate-950 font-pixel text-[8px] leading-none border border-slate-900">
                        ESPAÇO
                      </span>
                      <span className="font-pixel text-[8.5px] text-white leading-none whitespace-nowrap">
                        {floatingPrompt.actionLabel}
                      </span>
                    </div>
                    <div className="w-0 h-0 border-l-[6px] border-r-[6px] border-t-[6px] border-l-transparent border-r-transparent border-t-white -mt-[1px]" />
                  </div>
                )}
              </button>
            </div>
          );
        })()}
      </div>

      {/* Floating Minimap Overlay */}
      {gameState === 'EXPLORACAO' && !isPaused && (
        <MiniMap
          player={player}
          playerPosRef={playerPosRef}
          isPaused={isPaused || gameState !== 'EXPLORACAO'}
          npcs={npcs}
          chests={chests}
          mapManager={mapManager}
          defeatedChampions={defeatedChampions}
          freeRoamUnlocked={freeRoamUnlocked}
          onFastTravel={onFastTravel}
          onOpenWorldMap={onOpenWorldMap}
        />
      )}
    </div>
  );
};
