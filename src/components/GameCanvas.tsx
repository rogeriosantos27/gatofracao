/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { Camera, Player, NPC, Chest, Particle, BiomeType } from '../types';
import { MapManager, SceneryEntity } from '../map';
import { Som } from '../sound';
import { MiniMap } from './MiniMap';

interface GameCanvasProps {
  player: Player;
  setPlayer: React.Dispatch<React.SetStateAction<Player>>;
  npcs: NPC[];
  chests: Chest[];
  setChests: React.Dispatch<React.SetStateAction<Chest[]>>;
  gameState: string;
  onInteractNPC: (npc: NPC) => void;
  mapManager: MapManager;
  particles: Particle[];
  setParticles: React.Dispatch<React.SetStateAction<Particle[]>>;
  shakeState: { duration: number; force: number };
  setShakeState: React.Dispatch<React.SetStateAction<{ duration: number; force: number }>>;
  onAddPotions: (count: number) => void;
  onShowNotification?: (msg: string) => void;
  virtualDirection?: { x: number; y: number } | null;
  fillScreen?: boolean;
  defeatedChampions?: BiomeType[];
  onInteractionAvailabilityChange?: (active: boolean, label: string) => void;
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
  particles,
  setParticles,
  shakeState,
  setShakeState,
  onAddPotions,
  onShowNotification,
  virtualDirection = null,
  fillScreen = false,
  defeatedChampions = [],
  onInteractionAvailabilityChange,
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
  const virtualDirectionRef = useRef<{ x: number; y: number } | null>(virtualDirection);

  // Click-to-move / Tap-to-move refs
  const clickTargetRef = useRef<{
    x: number;
    y: number;
    originalX: number;
    originalY: number;
    targetNpc?: NPC | null;
  } | null>(null);
  const isPointerDraggingOnCanvasRef = useRef(false);
  const stuckTimerRef = useRef(0);
  const lastPlayerStateSyncRef = useRef(0);
  const floatingToastsRef = useRef<{
    id: number;
    text: string;
    x: number;
    y: number;
    life: number;
    maxLife: number;
    color: string;
  }[]>([]);
  const runBlendRef = useRef(0);
  const lastAnimTimeRef = useRef(performance.now());
  const prevMovingRef = useRef(false);

  useEffect(() => {
    virtualDirectionRef.current = virtualDirection;
  }, [virtualDirection]);

  useEffect(() => {
    playerRef.current = player;
  }, [player]);

  useEffect(() => {
    chestsRef.current = chests;
  }, [chests]);

  useEffect(() => {
    particlesRef.current = particles;
  }, [particles]);

  useEffect(() => {
    shakeStateRef.current = shakeState;
  }, [shakeState]);

  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);

  // Keep camera state in ref for rendering loop to prevent React state stuttering
  const cameraRef = useRef<Camera>({ x: player.x - 400, y: player.y - 225 });

  // Floating indicator state to show "E" to talk
  const [nearbyNPC, setNearbyNPC] = useState<NPC | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      keysPressed.current[k] = true;
      keysPressed.current[e.code.toLowerCase()] = true;

      // Prevent scrolling
      if (['space', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(e.key.toLowerCase()) || e.code.toLowerCase() === 'space') {
        e.preventDefault();
      }

      if (gameStateRef.current === 'EXPLORACAO') {
        if (k === 'e' || e.code.toLowerCase() === 'space') {
          // Check if close to an NPC
          const activeNpc = findNearbyNPC();
          if (activeNpc) {
            onInteractNPC(activeNpc);
          }
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      keysPressed.current[k] = false;
      keysPressed.current[e.code.toLowerCase()] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [onInteractNPC]);

  const findNearbyNPC = (): NPC | null => {
    for (const npc of npcs) {
      const dist = Math.hypot(playerRef.current.x - npc.x, playerRef.current.y - npc.y);
      if (dist < 72) {
        return npc;
      }
    }
    return null;
  };

  const lastAvailabilityRef = useRef<{ active: boolean; label: string }>({ active: false, label: '' });

  // Perform a lightweight check for nearby NPCs and interactive targets without setting state unless the value actually changes
  const checkNearbyNPC = () => {
    if (gameStateRef.current === 'EXPLORACAO') {
      const npc = findNearbyNPC();
      setNearbyNPC((prev) => {
        if (prev?.nome === npc?.nome) return prev;
        return npc;
      });

      let active = false;
      let label = 'FALAR';

      if (npc) {
        active = true;
        label = 'FALAR';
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
      if (onInteractionAvailabilityChange && lastAvailabilityRef.current.active) {
        lastAvailabilityRef.current = { active: false, label: '' };
        onInteractionAvailabilityChange(false, 'AÇÃO');
      }
    }
  };

  const getDustColorsForBiome = (biome: string): { primary: string; secondary: string } => {
    switch (biome) {
      case 'NEVE':
        return { primary: '#f8fafc', secondary: '#cbd5e1' };
      case 'DESERTO':
        return { primary: '#f5d79c', secondary: '#d97706' };
      case 'BAMBU':
      case 'FLORESTA':
        return { primary: '#bbf7d0', secondary: '#86efac' };
      case 'LAVA':
        return { primary: '#78716c', secondary: '#ea580c' };
      case 'CIDADE_SKATE':
        return { primary: '#cbd5e1', secondary: '#94a3b8' };
      case 'PALACIO_AGUA':
        return { primary: '#bae6fd', secondary: '#7dd3fc' };
      case 'VILA':
      case 'TEMPLO_ZEN':
      default:
        return { primary: '#e2d4b7', secondary: '#c4b595' };
    }
  };

  const updatePhysics = (dt: number) => {
    if (gameStateRef.current !== 'EXPLORACAO') return;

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
          onInteractNPC(tgt.targetNpc);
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
          if (distToNpc < 64) {
            onInteractNPC(tgt.targetNpc);
            clickTargetRef.current = null;
          }
        }
      }
    }

    let nextX = playerRef.current.x;
    let nextY = playerRef.current.y;
    let stepTimer = playerRef.current.timerPasso;
    let animTimer = playerRef.current.timerAnimacao;

    if (dx !== 0 || dy !== 0) {
      isMoving = true;
      const len = Math.hypot(dx, dy);
      const moveSpeed = playerRef.current.speed || 240;
      const moveX = (dx / len) * moveSpeed * dt;
      const moveY = (dy / len) * moveSpeed * dt;

      // Realistic feet collision box (allows smooth sliding past doors, bridges, and trees)
      const feetOffsetX = 5;
      const feetOffsetY = 16;
      const feetW = 22;
      const feetH = 15;

      let movedX = false;
      let movedY = false;

      if (
        mapManager.verificarPassabilidade(
          playerRef.current.x + moveX + feetOffsetX,
          playerRef.current.y + feetOffsetY,
          feetW,
          feetH
        )
      ) {
        nextX += moveX;
        movedX = true;
      }
      if (
        mapManager.verificarPassabilidade(
          playerRef.current.x + feetOffsetX,
          playerRef.current.y + moveY + feetOffsetY,
          feetW,
          feetH
        )
      ) {
        nextY += moveY;
        movedY = true;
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

      // Footstep sounds & biome-toned gentle dust puffs
      stepTimer += dt;
      if (stepTimer >= 0.26) {
        Som.passo();
        stepTimer = 0;

        const biome = getBiomaAt(nextX + 16, nextY + 28);
        const dustCol = getDustColorsForBiome(biome);
        const footX = nextX + 16 + (Math.random() - 0.5) * 8;
        const footY = nextY + 30;
        particlesRef.current.push({
          x: footX,
          y: footY,
          vx: -dx * 10 + (Math.random() - 0.5) * 8,
          vy: -dy * 5 - (2 + Math.random() * 3),
          cor: Math.random() > 0.4 ? dustCol.primary : dustCol.secondary,
          tamanho: 2.2 + Math.random() * 1.4,
          vidaMax: 0.32,
          vida: 0,
          tipo: 'poeira',
        });
      }
      animTimer += dt * 14;
    } else {
      animTimer += dt * 4;
    }

    // Skid puff on stopping or sudden halt
    if (prevMovingRef.current && !isMoving) {
      const biome = getBiomaAt(nextX + 16, nextY + 28);
      const dustCol = getDustColorsForBiome(biome);
      for (let i = 0; i < 2; i++) {
        particlesRef.current.push({
          x: nextX + 16 + (Math.random() - 0.5) * 10,
          y: nextY + 30,
          vx: (Math.random() - 0.5) * 12,
          vy: -(2.5 + Math.random() * 3.5),
          cor: dustCol.secondary,
          tamanho: 2.6 + Math.random() * 1.4,
          vidaMax: 0.28,
          vida: 0,
          tipo: 'poeira',
        });
      }
    }
    prevMovingRef.current = isMoving;

    const updatedPlayer = {
      ...playerRef.current,
      x: nextX,
      y: nextY,
      andando: isMoving,
      direcao: dir,
      timerPasso: stepTimer,
      timerAnimacao: animTimer,
    };
    playerRef.current = updatedPlayer;

    // Throttle React state updates to avoid micro-stutters, keeping 60fps canvas buttery smooth
    const nowTimestamp = performance.now();
    if (!isMoving || nowTimestamp - lastPlayerStateSyncRef.current > 120) {
      lastPlayerStateSyncRef.current = nowTimestamp;
      setPlayer(updatedPlayer);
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
              const skateShake = { duration: 0.25, force: 4.5 };
              shakeStateRef.current = skateShake;
              setShakeState(skateShake);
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
              const rugbyShake = { duration: 0.3, force: 7 };
              shakeStateRef.current = rugbyShake;
              setShakeState(rugbyShake);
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

    // 2. Camera tracking player with smooth lerp
    const targetCamX = nextX - 400 + playerRef.current.width / 2;
    const targetCamY = nextY - 225 + playerRef.current.height / 2;
    const maxCamX = Math.max(0, mapManager.COLS * mapManager.TILE_SIZE - 800);
    const maxCamY = Math.max(0, mapManager.ROWS * mapManager.TILE_SIZE - 450);

    const clampedTargetCamX = Math.max(0, Math.min(maxCamX, targetCamX));
    const clampedTargetCamY = Math.max(0, Math.min(maxCamY, targetCamY));

    // Smooth subpixel lerp with framerate-independent exponential damping (calibrated for 60 FPS)
    const camFactor = 1 - Math.exp(-8.0 * dt);
    const diffX = clampedTargetCamX - cameraRef.current.x;
    const diffY = clampedTargetCamY - cameraRef.current.y;

    if (Math.abs(diffX) < 0.02) {
      cameraRef.current.x = clampedTargetCamX;
    } else {
      cameraRef.current.x += diffX * camFactor;
    }

    if (Math.abs(diffY) < 0.02) {
      cameraRef.current.y = clampedTargetCamY;
    } else {
      cameraRef.current.y += diffY * camFactor;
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

          const newShake = { duration: 0.25, force: 6 };
          shakeStateRef.current = newShake;
          setShakeState(newShake);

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

          // Reward player with potions
          const healedPlayer = { ...playerRef.current, hp: Math.min(playerRef.current.maxHp, playerRef.current.hp + 20) };
          playerRef.current = healedPlayer;
          setPlayer(healedPlayer);
          onAddPotions(chest.quantidade);
        }
      }
    });

    // 4. Weather Climate Particles generator (Sutis e esparsas: max 26 partículas simultâneas na tela)
    if (Math.random() < 0.16 && particlesRef.current.filter((p) => p.tipo === 'clima').length < 26) {
      const biome = getBiomaAt(nextX, nextY);
      const margem = 80;
      const spawnX = cameraRef.current.x + Math.random() * (800 + margem * 2) - margem;
      const spawnY = cameraRef.current.y - 20;

      const newWeatherParticle: Particle | null = (() => {
        if (biome === 'NEVE') {
          return {
            x: spawnX,
            y: spawnY,
            vx: -10 + Math.random() * 20,
            vy: 28 + Math.random() * 22,
            cor: 'rgba(255, 255, 255, 0.85)',
            tamanho: 1.4 + Math.random() * 2.0,
            vidaMax: 5.5,
            vida: 0,
            tipo: 'clima',
            oscilacao: Math.random() * 100,
            rotacao: Math.random() * Math.PI,
            vRotacao: (Math.random() - 0.5) * 2,
          };
        } else if (biome === 'BAMBU') {
          return {
            x: spawnX,
            y: spawnY,
            vx: -24 - Math.random() * 24,
            vy: 22 + Math.random() * 16,
            cor: '#10b981',
            tamanho: 1.8 + Math.random() * 2.0,
            vidaMax: 5.5,
            vida: 0,
            tipo: 'clima',
            oscilacao: Math.random() * 100,
            rotacao: Math.random() * Math.PI,
            vRotacao: (Math.random() - 0.5) * 2.2,
          };
        } else if (biome === 'LAGO_LOTUS') {
          // Floating slender willow leaves and misty riparian water droplets
          const isWaterMist = Math.random() > 0.6;
          return {
            x: spawnX,
            y: spawnY,
            vx: -18 - Math.random() * 18,
            vy: 20 + Math.random() * 16,
            cor: isWaterMist ? 'rgba(224, 242, 254, 0.65)' : (Math.random() > 0.5 ? '#14b8a6' : '#2dd4bf'),
            tamanho: isWaterMist ? 1.4 + Math.random() * 1.0 : 2.0 + Math.random() * 1.6,
            vidaMax: 5.2,
            vida: 0,
            tipo: 'clima',
            oscilacao: Math.random() * 100,
            rotacao: Math.random() * Math.PI,
            vRotacao: (Math.random() - 0.5) * 2.5,
          };
        } else if (biome === 'VILA') {
          // Floating pink sakura petals drifting from cherry trees
          return {
            x: spawnX,
            y: spawnY,
            vx: -22 - Math.random() * 22,
            vy: 24 + Math.random() * 18,
            cor: Math.random() > 0.5 ? '#fbcfe8' : '#f472b6',
            tamanho: 2.2 + Math.random() * 1.8,
            vidaMax: 5.8,
            vida: 0,
            tipo: 'clima',
            oscilacao: Math.random() * 100,
            rotacao: Math.random() * Math.PI,
            vRotacao: (Math.random() - 0.5) * 2,
          };
        } else if (biome === 'DESERTO') {
          return {
            x: cameraRef.current.x - 20,
            y: cameraRef.current.y + Math.random() * 450,
            vx: 85 + Math.random() * 55,
            vy: -8 + Math.random() * 16,
            cor: 'rgba(253, 230, 138, 0.75)',
            tamanho: 1.2 + Math.random() * 1.8,
            vidaMax: 3.8,
            vida: 0,
            tipo: 'clima',
          };
        } else if (biome === 'LAVA') {
          return {
            x: cameraRef.current.x + Math.random() * 800,
            y: cameraRef.current.y + 470, // Float up from bottom
            vx: -15 + Math.random() * 30,
            vy: -40 - Math.random() * 35,
            cor: Math.random() > 0.4 ? '#f97316' : '#ef4444',
            tamanho: 1.4 + Math.random() * 2.2,
            vidaMax: 4.0,
            vida: 0,
            tipo: 'clima',
          };
        } else if (biome === 'PALACIO_AGUA') {
          // Underwater blue rising bubbles
          return {
            x: cameraRef.current.x + Math.random() * 800,
            y: cameraRef.current.y + 470,
            vx: -12 + Math.random() * 24,
            vy: -32 - Math.random() * 24,
            cor: 'rgba(128, 222, 234, 0.5)',
            tamanho: 1.8 + Math.random() * 2.8,
            vidaMax: 5.0,
            vida: 0,
            tipo: 'clima',
            oscilacao: Math.random() * 100,
          };
        } else if (biome === 'CIDADE_SKATE') {
          // Grey wind/skate dust
          return {
            x: spawnX,
            y: spawnY,
            vx: -35 - Math.random() * 30,
            vy: 16 + Math.random() * 16,
            cor: 'rgba(203, 213, 225, 0.55)',
            tamanho: 1.4 + Math.random() * 1.6,
            vidaMax: 3.8,
            vida: 0,
            tipo: 'clima',
          };
        }
        return null;
      })();

      if (newWeatherParticle && particlesRef.current.length < 140) {
        particlesRef.current.push(newWeatherParticle);
      }
    }

    // 5. Update active particles and screen shake damping
    if (shakeStateRef.current.duration > 0) {
      const nextDuration = Math.max(0, shakeStateRef.current.duration - dt);
      shakeStateRef.current.duration = nextDuration;
      if (nextDuration === 0) {
        shakeStateRef.current.force = 0;
        setShakeState({ duration: 0, force: 0 });
      }
    }

    const MAX_PARTICLES = 140;
    const nextParticles: Particle[] = [];
    const breezeHarmonic = Math.sin((Date.now() / 1500) * 0.85); // Sincronizado com o balanço das copas de árvores

    for (let i = 0; i < particlesRef.current.length; i++) {
      const p = particlesRef.current[i];
      const nextVida = p.vida + dt;
      if (nextVida < p.vidaMax) {
        let nx = p.x;
        let ny = p.y;
        if (p.tipo === 'clima' && p.oscilacao !== undefined) {
          const osc = p.oscilacao + dt * 2.2;
          nx += (p.vx + breezeHarmonic * 16 + Math.sin(osc) * 10) * dt;
          ny += (p.vy + Math.cos(osc * 1.4) * 4) * dt;
          const nrot = (p.rotacao || 0) + (p.vRotacao || 1.2) * dt;
          nextParticles.push({ ...p, x: nx, y: ny, vida: nextVida, oscilacao: osc, rotacao: nrot });
        } else if (p.tipo === 'poeira') {
          nx += p.vx * dt;
          ny += p.vy * dt;
          const nvx = p.vx * (1 - 4 * dt);
          const nvy = p.vy * (1 - 4 * dt);
          const nsize = p.tamanho + 3.2 * dt;
          nextParticles.push({ ...p, x: nx, y: ny, vx: nvx, vy: nvy, tamanho: nsize, vida: nextVida });
        } else if (p.tipo === 'estrela') {
          nx += p.vx * dt;
          ny += p.vy * dt;
          const nvy = p.vy + 20 * dt;
          const nrot = (p.rotacao || 0) + (p.vRotacao || 3) * dt;
          nextParticles.push({ ...p, x: nx, y: ny, vy: nvy, rotacao: nrot, vida: nextVida });
        } else if (p.tipo === 'anel') {
          // Anéis de água ou expansão de impacto
          const growth = p.vx > 0 ? p.vx : 55;
          const nsize = p.tamanho + growth * dt;
          nextParticles.push({ ...p, tamanho: nsize, vida: nextVida });
        } else {
          nx += (p.vx + breezeHarmonic * 8) * dt;
          ny += p.vy * dt;
          nextParticles.push({ ...p, x: nx, y: ny, vida: nextVida });
        }
      } else if (p.tipo === 'clima' && mapManager.isWaterAt(p.x, p.y) && nextParticles.length < MAX_PARTICLES) {
        // Interação com água: pequena ondulação concêntrica suave (water ringlet)
        nextParticles.push({
          x: p.x,
          y: p.y,
          vx: 12, // taxa suave de expansão radial
          vy: 0,
          cor: 'rgba(125, 211, 252, 0.45)',
          tamanho: 1.5,
          vidaMax: 0.65,
          vida: 0,
          tipo: 'anel',
        });
      }
    }

    // Intelligent particle capping: maintain memory pool under budget
    if (nextParticles.length > MAX_PARTICLES) {
      nextParticles.splice(0, nextParticles.length - MAX_PARTICLES);
    }
    particlesRef.current = nextParticles;

    // 6. Update floating toasts
    const nextToasts: typeof floatingToastsRef.current = [];
    for (const t of floatingToastsRef.current) {
      const nextLife = t.life + dt;
      if (nextLife < t.maxLife) {
        nextToasts.push({
          ...t,
          y: t.y - 18 * dt,
          life: nextLife,
        });
      }
    }
    floatingToastsRef.current = nextToasts;

    // 7. Check nearby NPCs to talk
    checkNearbyNPC();
  };

  const getBiomaAt = (x: number, y: number): string => {
    const r = Math.floor(y / 48);
    const c = Math.floor(x / 48);
    return mapManager.getBiomeAt(r, c);
  };

  const renderGame = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // High-DPI / Retina display buffer scaling (capped at 2x for optimal fillrate & memory balance)
    const dpr = Math.min(2, window.devicePixelRatio || 1);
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
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    // SCREEN SHAKE IMPLEMENTATION
    if (shakeStateRef.current.duration > 0) {
      const dx = (Math.random() - 0.5) * shakeStateRef.current.force;
      const dy = (Math.random() - 0.5) * shakeStateRef.current.force;
      ctx.translate(dx, dy);
    }

    const cam = cameraRef.current;

    // 1. Draw Ocean Horizon (when near edges)
    mapManager.renderOceanAndHorizon(ctx, cam);

    // 2. Draw Ground Terrain (tiles with organic shorelines and path blends)
    mapManager.renderGround(ctx, cam);

    // 3. Draw Ground Decals (swimming koi fish, lotus pads, tatami, footprints, shadows)
    mapManager.renderDecals(ctx, cam);

    // Draw Click-to-Move / Tap-to-Move Target Indicator on the Ground
    if (clickTargetRef.current) {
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
    }

    const drawChest = (chest: Chest) => {
      const bx = chest.x - cam.x;
      const by = chest.y - cam.y;

      // Draw only if visible
      if (bx > -48 && bx < 848 && by > -48 && by < 498) {
        // Multi-stage grounded contact shadow (120° light offset with warm Sumi-e ink)
        ctx.fillStyle = 'rgba(28, 20, 14, 0.28)';
        ctx.beginPath();
        ctx.ellipse(bx + 25, by + 35, 19, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(28, 20, 14, 0.58)';
        ctx.beginPath();
        ctx.ellipse(bx + 24.5, by + 35, 13, 3.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(24, 16, 12, 0.78)';
        ctx.fillRect(bx + 9, by + 34.5, 30, 1.2);

        if (!chest.aberto) {
          // Sutil pulso de luz dourada na base com anel suave e microfaíscas when Lucky is within reach
          const distToPlayer = Math.hypot((playerRef.current.x + 16) - (chest.x + 24), (playerRef.current.y + 16) - (chest.y + 24));
          if (distToPlayer < 55) {
            const time = performance.now() * 0.004;
            const pulse = (Math.sin(time * 3) + 1) * 0.5;
            const haloAlpha = 0.22 + pulse * 0.18;
            const ringR = 21 + pulse * 4;

            ctx.save();
            const grad = ctx.createRadialGradient(bx + 24, by + 34, 4, bx + 24, by + 34, 28);
            grad.addColorStop(0, `rgba(251, 191, 36, ${haloAlpha * 0.95})`);
            grad.addColorStop(0.6, `rgba(245, 158, 11, ${haloAlpha * 0.4})`);
            grad.addColorStop(1, 'rgba(245, 158, 11, 0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.ellipse(bx + 24, by + 34, 28, 12, 0, 0, Math.PI * 2);
            ctx.fill();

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

            // Floating interaction banner above chest
            const cBounce = Math.sin(Date.now() / 200) * 2;
            const cY = by - 14 + cBounce;
            const cX = bx + 24;

            ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
            ctx.beginPath();
            ctx.roundRect(cX - 48, cY - 8, 96, 18, 5);
            ctx.fill();

            const cGrad = ctx.createLinearGradient(cX, cY - 9, cX, cY + 9);
            cGrad.addColorStop(0, '#78350f');
            cGrad.addColorStop(0.5, '#451a03');
            cGrad.addColorStop(1, '#292524');
            ctx.fillStyle = cGrad;
            ctx.beginPath();
            ctx.roundRect(cX - 46, cY - 9, 92, 18, 4);
            ctx.fill();
            ctx.strokeStyle = '#facc15';
            ctx.lineWidth = 1.2;
            ctx.stroke();

            // Mini potion icon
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
          // Soft golden treasure aura (warm, non-blinding)
          const chestGlow = ctx.createRadialGradient(bx + 24, by + 18, 4, bx + 24, by + 18, 28);
          chestGlow.addColorStop(0, 'rgba(250, 204, 21, 0.28)');
          chestGlow.addColorStop(0.6, 'rgba(245, 158, 11, 0.12)');
          chestGlow.addColorStop(1, 'rgba(250, 204, 21, 0)');
          ctx.fillStyle = chestGlow;
          ctx.beginPath();
          ctx.arc(bx + 24, by + 18, 28, 0, Math.PI * 2);
          ctx.fill();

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
        // Biome-aware grounded contact shadow (directional 120° light from top-left)
        const shadowTint = npc.biome === 'NEVE'
          ? 'rgba(30, 58, 138, 0.35)'
          : npc.biome === 'DESERTO'
          ? 'rgba(120, 53, 15, 0.32)'
          : npc.biome === 'LAVA'
          ? 'rgba(69, 10, 10, 0.45)'
          : npc.biome === 'PALACIO_AGUA'
          ? 'rgba(14, 116, 144, 0.35)'
          : npc.biome === 'BAMBU'
          ? 'rgba(6, 78, 59, 0.35)'
          : 'rgba(20, 83, 45, 0.3)';

        // 1. Soft outer ambient spread (tinted by biome)
        ctx.fillStyle = shadowTint;
        ctx.beginPath();
        ctx.ellipse(cx + 1.8, ny + 31.8, 16.5, 5.8, 0.08, 0, Math.PI * 2);
        ctx.fill();

        // 2. Dark tight contact center right beneath feet (warm Sumi-e grounding)
        ctx.fillStyle = 'rgba(28, 20, 14, 0.65)';
        ctx.beginPath();
        ctx.ellipse(cx + 1, ny + 31.5, 10, 3.2, 0.06, 0, Math.PI * 2);
        ctx.fill();

        // 3. Grounding occlusion contact crease line
        ctx.fillStyle = 'rgba(24, 16, 12, 0.78)';
        ctx.fillRect(cx - 5.5, ny + 31.2, 11, 1.2);

        // Sutil pulso de luz dourada na base com anel suave when Lucky is within interaction range
        const distToPlayer = Math.hypot((playerRef.current.x + 16) - (npc.x + 16), (playerRef.current.y + 16) - (npc.y + 16));
        if (distToPlayer < 58) {
          const time = performance.now() * 0.004;
          const pulse = (Math.sin(time * 3 + nx * 0.1) + 1) * 0.5;
          const haloAlpha = 0.24 + pulse * 0.18;
          const ringR = 22 + pulse * 4;

          ctx.save();
          const grad = ctx.createRadialGradient(cx, ny + 31.5, 4, cx, ny + 31.5, 29);
          grad.addColorStop(0, `rgba(251, 191, 36, ${haloAlpha * 0.95})`);
          grad.addColorStop(0.6, `rgba(245, 158, 11, ${haloAlpha * 0.4})`);
          grad.addColorStop(1, 'rgba(245, 158, 11, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.ellipse(cx, ny + 31.5, 29, 12, 0, 0, Math.PI * 2);
          ctx.fill();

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
        } else {
          // Balão Shinto em laca com pergaminho dourado e anel sutil de luz when outside immediate range
          const time = performance.now() * 0.003;
          const floatOffset = Math.sin(time * 2.4 + nx * 0.2) * 2.8;
          const bx = cx;
          const by = ny - 16 + floatOffset;

          ctx.save();
          // Soft ground beacon light
          ctx.fillStyle = 'rgba(251, 191, 36, 0.12)';
          ctx.beginPath();
          ctx.ellipse(cx, ny + 31.5, 14, 5, 0, 0, Math.PI * 2);
          ctx.fill();

          // Drop shadow for floating balloon
          ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
          ctx.beginPath();
          ctx.roundRect(bx - 12, by - 10, 24, 18, 5);
          ctx.fill();

          // Shinto Lacquer capsule
          const balloonGrad = ctx.createLinearGradient(bx, by - 12, bx, by + 8);
          balloonGrad.addColorStop(0, '#292524');
          balloonGrad.addColorStop(0.6, '#1c1917');
          balloonGrad.addColorStop(1, '#0c0a09');
          ctx.fillStyle = balloonGrad;
          ctx.beginPath();
          ctx.roundRect(bx - 12, by - 12, 24, 18, 5);
          ctx.fill();
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 1.2;
          ctx.stroke();

          // Downward pointer
          ctx.fillStyle = '#1c1917';
          ctx.beginPath();
          ctx.moveTo(bx - 3.5, by + 6);
          ctx.lineTo(bx, by + 10);
          ctx.lineTo(bx + 3.5, by + 6);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 1;
          ctx.stroke();

          // Golden Sacred Scroll (Makimono)
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.roundRect(bx - 6.5, by - 6.5, 13, 8.5, 1.5);
          ctx.fill();
          ctx.strokeStyle = '#b45309';
          ctx.lineWidth = 0.8;
          ctx.stroke();

          // Rolled wooden rods on left and right
          ctx.fillStyle = '#78350f';
          ctx.fillRect(bx - 8.5, by - 8, 2, 11.5);
          ctx.fillRect(bx + 6.5, by - 8, 2, 11.5);
          ctx.fillStyle = '#f59e0b';
          ctx.fillRect(bx - 8.5, by - 7.5, 1, 10.5);

          // Sacred vermilion tie ribbon
          ctx.fillStyle = '#dc2626';
          ctx.fillRect(bx - 1, by - 6.5, 2, 8.5);
          ctx.beginPath();
          ctx.arc(bx, by - 2.2, 1.8, 0, Math.PI * 2);
          ctx.fill();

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

        // Render based on character identity with rich artisanal detail and 120° light volume
        const mask = npc.mask;

        if (mask === 'tengu') {
          // --- TENGU (PING PONG MASTER) ---
          // Wing silhouette behind body with layered feather physics
          const wingFlap = Math.sin(now / 260) * 2.6;
          // Primary black flight feathers
          ctx.fillStyle = '#090d16';
          ctx.beginPath();
          ctx.ellipse(cx - 13, cy + 4 + wingFlap, 6.5, 12, -0.32, 0, Math.PI * 2);
          ctx.ellipse(cx + 13, cy + 4 + wingFlap, 6.5, 12, 0.32, 0, Math.PI * 2);
          ctx.fill();
          // Emerald wing coverts
          ctx.fillStyle = '#14532d';
          ctx.beginPath();
          ctx.ellipse(cx - 11, cy + 2 + wingFlap * 0.8, 4.5, 8.5, -0.28, 0, Math.PI * 2);
          ctx.ellipse(cx + 11, cy + 2 + wingFlap * 0.8, 4.5, 8.5, 0.28, 0, Math.PI * 2);
          ctx.fill();
          // Wing feather highlights
          ctx.strokeStyle = '#22c55e';
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(cx - 12, cy + wingFlap);
          ctx.lineTo(cx - 15, cy + 6 + wingFlap);
          ctx.moveTo(cx + 12, cy + wingFlap);
          ctx.lineTo(cx + 15, cy + 6 + wingFlap);
          ctx.stroke();

          // Green elegant yamabushi robes with 120° light volume
          ctx.fillStyle = '#15803d';
          ctx.beginPath();
          ctx.roundRect(cx - 10, cy - 2, 20, 18, [2, 2, 4, 4]);
          ctx.fill();
          ctx.strokeStyle = '#052e16';
          ctx.lineWidth = 1.2;
          ctx.stroke();

          // Shaded lower robe hem & side shadow
          ctx.fillStyle = '#14532d';
          ctx.fillRect(cx - 10, cy + 9, 20, 7);
          ctx.fillStyle = 'rgba(5, 46, 22, 0.35)';
          ctx.fillRect(cx + 6, cy - 2, 4, 18);

          // White silk sash belt & gold prayer beads (Nenju)
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(cx - 10, cy + 4, 20, 2.5);
          ctx.fillStyle = '#fbbf24';
          ctx.beginPath();
          ctx.arc(cx - 5, cy + 2, 1.6, 0, Math.PI * 2);
          ctx.arc(cx - 1, cy + 3.2, 1.6, 0, Math.PI * 2);
          ctx.arc(cx + 3, cy + 2.8, 1.6, 0, Math.PI * 2);
          ctx.arc(cx + 7, cy + 1.8, 1.6, 0, Math.PI * 2);
          ctx.fill();

          // Tengu Crimson Face with sculpted cheek contours
          ctx.fillStyle = '#dc2626';
          ctx.beginPath();
          ctx.roundRect(cx - 8.5, cy - 15, 17, 14, [4, 4, 3, 3]);
          ctx.fill();
          ctx.strokeStyle = '#7f1d1d';
          ctx.lineWidth = 1.2;
          ctx.stroke();
          // Deep crimson jaw shadow
          ctx.fillStyle = '#991b1b';
          ctx.fillRect(cx - 8.5, cy - 5, 17, 4);

          // Black Tokin cap on head with gold bead & cord
          ctx.fillStyle = '#0f172a';
          ctx.beginPath();
          ctx.moveTo(cx - 5.5, cy - 18.5);
          ctx.lineTo(cx + 5.5, cy - 18.5);
          ctx.lineTo(cx + 4.5, cy - 14);
          ctx.lineTo(cx - 4.5, cy - 14);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#020617';
          ctx.lineWidth = 1;
          ctx.stroke();

          // Tokin Golden Jewel
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.arc(cx, cy - 16.5, 1.4, 0, Math.PI * 2);
          ctx.fill();
          // Trailing Tokin Ribbon cord
          const cordSway = Math.sin(now / 320) * 1.2;
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(cx - 3, cy - 15);
          ctx.lineTo(cx - 7 + cordSway, cy - 10);
          ctx.stroke();

          // Fierce feathered white eyebrows
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(cx - 7, cy - 10);
          ctx.lineTo(cx - 2, cy - 9);
          ctx.moveTo(cx + 7, cy - 10);
          ctx.lineTo(cx + 2, cy - 9);
          ctx.stroke();

          // Piercing golden eyes with dark pupils
          ctx.fillStyle = '#facc15';
          ctx.fillRect(cx - 5, cy - 8, 3, 2.2);
          ctx.fillRect(cx + 2, cy - 8, 3, 2.2);
          ctx.fillStyle = '#09090b';
          ctx.fillRect(cx - 4, cy - 8, 1.5, 2.2);
          ctx.fillRect(cx + 3, cy - 8, 1.5, 2.2);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(cx - 4.5, cy - 8, 0.8, 0.8);
          ctx.fillRect(cx + 2.5, cy - 8, 0.8, 0.8);

          // Long Tengu Nose with golden ferrule tip
          ctx.fillStyle = '#b91c1c';
          ctx.beginPath();
          ctx.moveTo(cx - 2, cy - 7);
          ctx.lineTo(cx + 12, cy - 5);
          ctx.lineTo(cx - 2, cy - 2.8);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#7f1d1d';
          ctx.lineWidth = 0.8;
          ctx.stroke();
          // Nose tip gold ferrule
          ctx.fillStyle = '#f59e0b';
          ctx.fillRect(cx + 10, cy - 6, 2.8, 2.8);

          // White mustache & flowing beard
          ctx.fillStyle = '#f8fafc';
          ctx.beginPath();
          ctx.moveTo(cx - 6, cy - 3);
          ctx.quadraticCurveTo(cx, cy - 1, cx + 6, cy - 3);
          ctx.lineTo(cx + 4.5, cy + 1.5);
          ctx.quadraticCurveTo(cx, cy + 4, cx - 4.5, cy + 1.5);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = 0.8;
          ctx.stroke();

          // Ping Pong paddle held in hand with white ball gleam
          const paddleWiggle = Math.sin(now / 200) * 1.6;
          ctx.fillStyle = '#78350f'; // wooden handle
          ctx.fillRect(cx + 8, cy + 4 + paddleWiggle, 3.2, 7);
          ctx.fillStyle = '#dc2626'; // Red rubber face
          ctx.beginPath();
          ctx.arc(cx + 9.5, cy + 3 + paddleWiggle, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 1.2;
          ctx.stroke();
          // Ping pong ball reflection
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(cx + 7.5, cy + 1.5 + paddleWiggle, 1.8, 0, Math.PI * 2);
          ctx.fill();

        } else if (mask === 'fukuro') {
          // --- FUKURO (OWL CLIMBING MASTER) ---
          // Deep sky plumage body & ear tufts
          ctx.fillStyle = '#0369a1';
          const tuftSway = Math.sin(now / 320) * 1.5;
          // Left and right ear tufts
          ctx.beginPath();
          ctx.moveTo(cx - 10, cy - 8);
          ctx.lineTo(cx - 12 + tuftSway, cy - 19);
          ctx.lineTo(cx - 4, cy - 10);
          ctx.moveTo(cx + 10, cy - 8);
          ctx.lineTo(cx + 12 - tuftSway, cy - 19);
          ctx.lineTo(cx + 4, cy - 10);
          ctx.fill();
          ctx.strokeStyle = '#0c4a6e';
          ctx.lineWidth = 1;
          ctx.stroke();

          // Owl Body with round contour
          ctx.fillStyle = '#0284c7';
          ctx.beginPath();
          ctx.ellipse(cx, cy + 1, 12.5, 13.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#075985';
          ctx.lineWidth = 1.2;
          ctx.stroke();

          // Folded Wings at sides
          ctx.fillStyle = '#0369a1';
          ctx.beginPath();
          ctx.ellipse(cx - 11.5, cy + 2, 4.5, 9.5, 0.22, 0, Math.PI * 2);
          ctx.ellipse(cx + 11.5, cy + 2, 4.5, 9.5, -0.22, 0, Math.PI * 2);
          ctx.fill();

          // Downy white chest fluff with chevron feathers
          ctx.fillStyle = '#f8fafc';
          ctx.beginPath();
          ctx.ellipse(cx, cy + 4, 7.5, 8.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(cx - 2.5, cy + 3, 2, 0, Math.PI);
          ctx.arc(cx + 2.5, cy + 3, 2, 0, Math.PI);
          ctx.arc(cx, cy + 6.5, 2.2, 0, Math.PI);
          ctx.stroke();

          // Mountaineer Brass Goggles Frame
          ctx.fillStyle = '#0f172a';
          ctx.beginPath();
          ctx.roundRect(cx - 10.5, cy - 8.5, 21, 9.5, 4.5);
          ctx.fill();
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 1.6;
          ctx.stroke();

          // Reflective Cyan Lenses with specular highlights
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.arc(cx - 5.2, cy - 3.8, 3.8, 0, Math.PI * 2);
          ctx.arc(cx + 5.2, cy - 3.8, 3.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(cx - 6.5, cy - 5.5, 2.2, 2.2);
          ctx.fillRect(cx + 3.8, cy - 5.5, 2.2, 2.2);

          // Golden curved beak
          ctx.fillStyle = '#f59e0b';
          ctx.beginPath();
          ctx.moveTo(cx - 2.5, cy - 0.5);
          ctx.lineTo(cx + 2.5, cy - 0.5);
          ctx.lineTo(cx, cy + 4.5);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#b45309';
          ctx.lineWidth = 0.8;
          ctx.stroke();

          // Mountaineer knitted turquoise scarf with trailing tail
          ctx.fillStyle = '#0d9488';
          ctx.beginPath();
          ctx.roundRect(cx - 8.5, cy + 8, 17, 4.5, 2.5);
          ctx.fill();
          ctx.strokeStyle = '#115e59';
          ctx.lineWidth = 1;
          ctx.stroke();
          // Trailing scarf fringe waving in mountain breeze
          const scarfWave = Math.sin(now / 220) * 2.2;
          ctx.fillStyle = '#facc15';
          ctx.fillRect(cx + 3, cy + 10.5, 4.2, 6.5 + scarfWave);
          ctx.fillStyle = '#0d9488';
          ctx.fillRect(cx + 3, cy + 15 + scarfWave, 4.2, 1.5);

          // Climbing carabiner clip on side
          ctx.strokeStyle = '#e2e8f0';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(cx - 8, cy + 10, 2.5, 0, Math.PI * 2);
          ctx.stroke();

        } else if (mask === 'raposa') {
          // --- YOICHI (KITSUNE FOX ARCHER) ---
          // Bushy fox tail swaying smoothly with physics curve
          const tailAngle = Math.sin(now / 220) * 0.32;
          ctx.save();
          ctx.translate(cx + 7, cy + 6);
          ctx.rotate(tailAngle);
          ctx.fillStyle = '#ea580c';
          ctx.beginPath();
          ctx.ellipse(4.5, -4, 6.5, 13, 0.72, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#9a3412';
          ctx.lineWidth = 1;
          ctx.stroke();
          // Fluffy white tail tip
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.ellipse(8.5, -11, 4, 5.5, 0.72, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          // Kitsune orange body & head
          ctx.fillStyle = '#ea580c';
          ctx.beginPath();
          ctx.roundRect(cx - 8.5, cy - 14, 17, 12.5, 3.5);
          ctx.fill();
          ctx.strokeStyle = '#9a3412';
          ctx.lineWidth = 1.2;
          ctx.stroke();

          // Pointed ears with inner cream fluff & subtle twitch
          const earTwitch = Math.sin(now / 700) * 0.12;
          ctx.fillStyle = '#c2410c';
          ctx.beginPath();
          ctx.moveTo(cx - 8, cy - 14);
          ctx.lineTo(cx - 9.5 + earTwitch * 5, cy - 23);
          ctx.lineTo(cx - 2, cy - 14);
          ctx.moveTo(cx + 8, cy - 14);
          ctx.lineTo(cx + 9.5 - earTwitch * 5, cy - 23);
          ctx.lineTo(cx + 2, cy - 14);
          ctx.fill();
          ctx.fillStyle = '#ffedd5';
          ctx.beginPath();
          ctx.moveTo(cx - 7, cy - 14);
          ctx.lineTo(cx - 8.5 + earTwitch * 4, cy - 20);
          ctx.lineTo(cx - 3, cy - 14);
          ctx.moveTo(cx + 7, cy - 14);
          ctx.lineTo(cx + 8.5 - earTwitch * 4, cy - 20);
          ctx.lineTo(cx + 3, cy - 14);
          ctx.fill();

          // White cheeks and muzzle
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.moveTo(cx - 7.5, cy - 5);
          ctx.lineTo(cx, cy - 1.8);
          ctx.lineTo(cx + 7.5, cy - 5);
          ctx.lineTo(cx + 4.5, cy - 8.5);
          ctx.lineTo(cx - 4.5, cy - 8.5);
          ctx.closePath();
          ctx.fill();
          // Small black nose
          ctx.fillStyle = '#1c1917';
          ctx.beginPath();
          ctx.arc(cx, cy - 2.8, 1.4, 0, Math.PI * 2);
          ctx.fill();

          // Alert slanted amber eyes
          ctx.fillStyle = '#f59e0b';
          ctx.fillRect(cx - 5.5, cy - 9.5, 2.8, 2.2);
          ctx.fillRect(cx + 2.7, cy - 9.5, 2.8, 2.2);
          ctx.fillStyle = '#09090b';
          ctx.fillRect(cx - 4.5, cy - 9.5, 1.4, 2.2);
          ctx.fillRect(cx + 3.2, cy - 9.5, 1.4, 2.2);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(cx - 5, cy - 9.5, 0.7, 0.7);
          ctx.fillRect(cx + 2.7, cy - 9.5, 0.7, 0.7);

          // Deep jade archer kimono & white crossover collar
          ctx.fillStyle = '#0f766e';
          ctx.beginPath();
          ctx.roundRect(cx - 9.5, cy - 2, 19, 17, [2, 2, 3, 3]);
          ctx.fill();
          ctx.strokeStyle = '#042f2e';
          ctx.lineWidth = 1.2;
          ctx.stroke();

          // White collar lapel
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(cx - 3.5, cy - 2);
          ctx.lineTo(cx, cy + 3.5);
          ctx.lineTo(cx + 3.5, cy - 2);
          ctx.stroke();

          // Slung Japanese Yumi Bow on back
          ctx.strokeStyle = '#b45309';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(cx - 10, cy + 2, 11.5, -Math.PI * 0.6, Math.PI * 0.65);
          ctx.stroke();
          // Tight bowstring
          ctx.strokeStyle = '#f8fafc';
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(cx - 10, cy - 8.5);
          ctx.lineTo(cx - 10, cy + 12.5);
          ctx.stroke();

        } else if (mask === 'peixe') {
          // --- OTOHIME (OCEAN QUEEN OF SWIMMING) ---
          // Flowing aquatic turquoise hair with wave physics
          const hairSway = Math.sin(now / 280) * 1.8;
          ctx.fillStyle = '#0d9488';
          ctx.beginPath();
          ctx.ellipse(cx, cy - 5, 11.5, 12.5, 0, 0, Math.PI * 2);
          ctx.fill();
          // Side wavy tendrils
          ctx.fillStyle = '#0f766e';
          ctx.beginPath();
          ctx.ellipse(cx - 9.5 + hairSway, cy + 3, 4.2, 11, 0.18, 0, Math.PI * 2);
          ctx.ellipse(cx + 9.5 - hairSway, cy + 3, 4.2, 11, -0.18, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#115e59';
          ctx.lineWidth = 1;
          ctx.stroke();

          // Delicate porcelain face
          ctx.fillStyle = '#fef3c7';
          ctx.beginPath();
          ctx.ellipse(cx, cy - 4, 7.5, 8.5, 0, 0, Math.PI * 2);
          ctx.fill();

          // Deep ocean eyes and blush
          ctx.fillStyle = '#042f2e';
          ctx.fillRect(cx - 4.2, cy - 6, 2.2, 2.6);
          ctx.fillRect(cx + 2, cy - 6, 2.2, 2.6);
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(cx - 3.8, cy - 5.5, 1.2, 1.2);
          ctx.fillRect(cx + 2.5, cy - 5.5, 1.2, 1.2);
          ctx.fillStyle = '#fda4af';
          ctx.fillRect(cx - 6.2, cy - 3, 2, 1.2);
          ctx.fillRect(cx + 4.2, cy - 3, 2, 1.2);

          // Golden Coral Tiara with Aquamarine Gem
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.moveTo(cx - 6.5, cy - 12);
          ctx.lineTo(cx - 3.5, cy - 16.5);
          ctx.lineTo(cx, cy - 13.2);
          ctx.lineTo(cx + 3.5, cy - 16.5);
          ctx.lineTo(cx + 6.5, cy - 12);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#b45309';
          ctx.lineWidth = 0.8;
          ctx.stroke();

          // Glistening Aquamarine Gem
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.arc(cx, cy - 14.2, 1.6, 0, Math.PI * 2);
          ctx.fill();

          // Royal sapphire gown & pink silk obi
          ctx.fillStyle = '#1d4ed8';
          ctx.beginPath();
          ctx.roundRect(cx - 8.5, cy + 2, 17, 14.5, [2, 2, 4, 4]);
          ctx.fill();
          ctx.strokeStyle = '#1e3a8a';
          ctx.lineWidth = 1.2;
          ctx.stroke();

          // Pink silk obi & gold clasp
          ctx.fillStyle = '#f472b6';
          ctx.fillRect(cx - 8.5, cy + 5, 17, 3.2);
          ctx.fillStyle = '#facc15';
          ctx.fillRect(cx - 1.8, cy + 5, 3.6, 3.2);

          // Floating iridescent water pearl droplet
          const bubbleY = cy - 18 + Math.sin(now / 190) * 2.5;
          ctx.fillStyle = 'rgba(56, 189, 248, 0.75)';
          ctx.beginPath();
          ctx.arc(cx + 10, bubbleY, 2.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(cx + 9.5, bubbleY - 1.2, 1, 1);

        } else if (mask === 'tanuki') {
          // --- TANUKI (SKATE CHAMPION) ---
          // Striped fluffy tanuki tail swaying playfully
          const tailAngle = Math.sin(now / 200) * 0.35;
          ctx.save();
          ctx.translate(cx - 8, cy + 6);
          ctx.rotate(tailAngle);
          ctx.fillStyle = '#78350f';
          ctx.beginPath();
          ctx.ellipse(-4, -2, 5.5, 11, -0.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#451a03';
          ctx.lineWidth = 1;
          ctx.stroke();
          // Dark ring patterns
          ctx.fillStyle = '#451a03';
          ctx.fillRect(-7.5, -4.5, 6.5, 2.8);
          ctx.fillRect(-6.5, 1.5, 5.5, 2.5);
          ctx.restore();

          // Tanuki Head & rounded ears with inner cream
          ctx.fillStyle = '#78350f';
          ctx.beginPath();
          ctx.arc(cx - 7, cy - 13.5, 3.8, 0, Math.PI * 2);
          ctx.arc(cx + 7, cy - 13.5, 3.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fed7aa';
          ctx.beginPath();
          ctx.arc(cx - 7, cy - 13.5, 2.2, 0, Math.PI * 2);
          ctx.arc(cx + 7, cy - 13.5, 2.2, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#a16207';
          ctx.beginPath();
          ctx.roundRect(cx - 9.5, cy - 13.5, 19, 12.5, 4);
          ctx.fill();
          ctx.strokeStyle = '#713f12';
          ctx.lineWidth = 1.2;
          ctx.stroke();

          // Dark Bandit Raccoon Mask
          ctx.fillStyle = '#3e1a06';
          ctx.beginPath();
          ctx.roundRect(cx - 8.5, cy - 9.5, 17, 5.2, 2.2);
          ctx.fill();

          // Sparkling Eyes with gleam
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(cx - 6.2, cy - 8.5, 2.8, 2.8);
          ctx.fillRect(cx + 3.4, cy - 8.5, 2.8, 2.8);
          ctx.fillStyle = '#09090b';
          ctx.fillRect(cx - 5.2, cy - 8, 1.4, 1.8);
          ctx.fillRect(cx + 4, cy - 8, 1.4, 1.8);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(cx - 5.8, cy - 8.5, 0.8, 0.8);
          ctx.fillRect(cx + 3.6, cy - 8.5, 0.8, 0.8);

          // Snout & Shiny Nose
          ctx.fillStyle = '#fef3c7';
          ctx.beginPath();
          ctx.ellipse(cx, cy - 2, 4.2, 3.2, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#1c1917';
          ctx.fillRect(cx - 1.2, cy - 3.6, 2.4, 1.6);

          // Purple Skater Cap & Magic Green Leaf
          ctx.fillStyle = '#6b21a8';
          ctx.beginPath();
          ctx.roundRect(cx - 8.5, cy - 16.5, 17, 4.5, 2.2);
          ctx.fill();
          ctx.strokeStyle = '#581c87';
          ctx.lineWidth = 1;
          ctx.stroke();

          // Magic Green Leaf fluttering
          const leafFlutter = Math.sin(now / 190) * 0.2;
          ctx.save();
          ctx.translate(cx + 7, cy - 17.5);
          ctx.rotate(leafFlutter);
          ctx.fillStyle = '#22c55e';
          ctx.beginPath();
          ctx.ellipse(0, 0, 2.2, 3.8, 0.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          // Purple hoodie body with drawstrings
          ctx.fillStyle = '#7c3aed';
          ctx.beginPath();
          ctx.roundRect(cx - 9.5, cy - 1, 19, 16.5, [2, 2, 3, 3]);
          ctx.fill();
          ctx.strokeStyle = '#581c87';
          ctx.lineWidth = 1.2;
          ctx.stroke();
          // Hoodie strings
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(cx - 3.2, cy + 1, 1.2, 4.5);
          ctx.fillRect(cx + 2, cy + 1, 1.2, 4.5);

          // Authentic Maple Skateboard propped up at right
          ctx.fillStyle = '#d97706'; // maple wood deck
          ctx.beginPath();
          ctx.roundRect(cx + 8.5, cy - 3, 4.2, 19, 2.2);
          ctx.fill();
          ctx.strokeStyle = '#92400e';
          ctx.lineWidth = 0.8;
          ctx.stroke();
          // Black grip tape line
          ctx.fillStyle = '#1c1917';
          ctx.fillRect(cx + 9.5, cy - 1, 2.2, 15);
          // Wheels & axles
          ctx.fillStyle = '#64748b';
          ctx.fillRect(cx + 7.5, cy - 1, 1.8, 3.2);
          ctx.fillRect(cx + 7.5, cy + 11.5, 1.8, 3.2);

        } else if (mask === 'passaro') {
          // --- KIJIMUNA (DESERT RUNNER) ---
          // Wild Spiky Flame Hair with dual-layer flickering
          const flameFlicker = Math.sin(now / 140) * 1.8;
          // Outer red flame spikes
          ctx.fillStyle = '#dc2626';
          ctx.beginPath();
          ctx.moveTo(cx - 9.5, cy - 5);
          ctx.lineTo(cx - 13 + flameFlicker, cy - 19);
          ctx.lineTo(cx - 5.5, cy - 11.5);
          ctx.lineTo(cx, cy - 22 - flameFlicker);
          ctx.lineTo(cx + 5.5, cy - 11.5);
          ctx.lineTo(cx + 13 - flameFlicker, cy - 19);
          ctx.lineTo(cx + 9.5, cy - 5);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#991b1b';
          ctx.lineWidth = 1;
          ctx.stroke();

          // Inner gold flame core
          ctx.fillStyle = '#f59e0b';
          ctx.beginPath();
          ctx.moveTo(cx - 6.5, cy - 8.5);
          ctx.lineTo(cx, cy - 18 - flameFlicker * 0.7);
          ctx.lineTo(cx + 6.5, cy - 8.5);
          ctx.closePath();
          ctx.fill();

          // Sun-bronzed runner face
          ctx.fillStyle = '#d97706';
          ctx.beginPath();
          ctx.ellipse(cx, cy - 5, 8, 8.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#92400e';
          ctx.lineWidth = 1;
          ctx.stroke();

          // Golden athletic headband with long trailing wave ribbon
          ctx.fillStyle = '#ea580c';
          ctx.fillRect(cx - 8.5, cy - 11.5, 17, 3.2);
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.arc(cx, cy - 10, 1.8, 0, Math.PI * 2);
          ctx.fill();
          // Trailing ribbon waving in the desert wind
          const ribbonWave = Math.sin(now / 160) * 2.2;
          ctx.fillStyle = '#ea580c';
          ctx.fillRect(cx + 7.5, cy - 11.5 + ribbonWave, 4.8, 2.4);
          ctx.fillRect(cx + 11.5, cy - 10.5 + ribbonWave * 1.3, 3, 2);

          // Wild determined eyes with white shine
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(cx - 5.5, cy - 7.5, 2.8, 2.8);
          ctx.fillRect(cx + 2.7, cy - 7.5, 2.8, 2.8);
          ctx.fillStyle = '#09090b';
          ctx.fillRect(cx - 4.5, cy - 7, 1.4, 1.8);
          ctx.fillRect(cx + 3.2, cy - 7, 1.4, 1.8);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(cx - 5.2, cy - 7.5, 0.8, 0.8);
          ctx.fillRect(cx + 2.9, cy - 7.5, 0.8, 0.8);

          // Broad cheerful smile with white teeth
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(cx, cy - 2, 3.4, 0.1, Math.PI - 0.1);
          ctx.fill();
          ctx.strokeStyle = '#78350f';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(cx, cy - 2, 3.4, 0.1, Math.PI - 0.1);
          ctx.stroke();

          // Athletic runner outfit & swift belt
          ctx.fillStyle = '#7c2d12';
          ctx.beginPath();
          ctx.roundRect(cx - 8.5, cy + 2, 17, 14.5, [2, 2, 3, 3]);
          ctx.fill();
          ctx.strokeStyle = '#451a03';
          ctx.lineWidth = 1.2;
          ctx.stroke();
          // Gold runner belt
          ctx.fillStyle = '#ca8a04';
          ctx.fillRect(cx - 8.5, cy + 4, 17, 2.8);
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(cx - 1.5, cy + 4, 3, 2.8);

        } else if (mask === 'oni') {
          // --- ONI SUPREMO (VOLCANIC RUGBY GUARDIAN) ---
          // Wild Obsidian Volcanic Hair with sharp peaks
          ctx.fillStyle = '#0f172a';
          ctx.beginPath();
          ctx.moveTo(cx - 13, cy - 6);
          ctx.lineTo(cx - 15, cy - 19);
          ctx.lineTo(cx - 8, cy - 16);
          ctx.lineTo(cx, cy - 22.5);
          ctx.lineTo(cx + 8, cy - 16);
          ctx.lineTo(cx + 15, cy - 19);
          ctx.lineTo(cx + 13, cy - 6);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#020617';
          ctx.lineWidth = 1.2;
          ctx.stroke();

          // Dual Ivory & Gold Horns with engraved rings
          ctx.fillStyle = '#fef3c7';
          ctx.beginPath();
          ctx.moveTo(cx - 8.5, cy - 15);
          ctx.lineTo(cx - 12, cy - 24);
          ctx.lineTo(cx - 4.5, cy - 15);
          ctx.moveTo(cx + 8.5, cy - 15);
          ctx.lineTo(cx + 12, cy - 24);
          ctx.lineTo(cx + 4.5, cy - 15);
          ctx.fill();
          ctx.strokeStyle = '#b45309';
          ctx.lineWidth = 1;
          ctx.stroke();
          // Engraved Gold Rings on Horns
          ctx.fillStyle = '#f59e0b';
          ctx.fillRect(cx - 11, cy - 20, 4.5, 1.8);
          ctx.fillRect(cx + 6.5, cy - 20, 4.5, 1.8);

          // Mighty Crimson Face
          ctx.fillStyle = '#b91c1c';
          ctx.beginPath();
          ctx.roundRect(cx - 10.5, cy - 13, 21, 15.5, [4, 4, 3, 3]);
          ctx.fill();
          ctx.strokeStyle = '#7f1d1d';
          ctx.lineWidth = 1.4;
          ctx.stroke();

          // Molten Gold Eyes with intense gaze
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(cx - 6.5, cy - 8, 3.8, 3.2);
          ctx.fillRect(cx + 2.7, cy - 8, 3.8, 3.2);
          ctx.fillStyle = '#09090b';
          ctx.fillRect(cx - 5.2, cy - 7.5, 1.6, 2.2);
          ctx.fillRect(cx + 3.8, cy - 7.5, 1.6, 2.2);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(cx - 6, cy - 8, 0.9, 0.9);
          ctx.fillRect(cx + 3, cy - 8, 0.9, 0.9);

          // Upturned Ivory Tusks
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.moveTo(cx - 6.5, cy + 2.5);
          ctx.lineTo(cx - 5, cy - 2.5);
          ctx.lineTo(cx - 3.2, cy + 2.5);
          ctx.moveTo(cx + 3.2, cy + 2.5);
          ctx.lineTo(cx + 5, cy - 2.5);
          ctx.lineTo(cx + 6.5, cy + 2.5);
          ctx.fill();
          ctx.strokeStyle = '#78350f';
          ctx.lineWidth = 0.8;
          ctx.stroke();

          // Volcanic Rugby Jersey with bold horizontal stripes
          ctx.fillStyle = '#0f172a';
          ctx.beginPath();
          ctx.roundRect(cx - 11.5, cy + 1, 23, 16.5, [2, 2, 4, 4]);
          ctx.fill();
          ctx.strokeStyle = '#020617';
          ctx.lineWidth = 1.4;
          ctx.stroke();
          // Red magma stripes
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(cx - 11.5, cy + 5, 23, 3.2);
          ctx.fillRect(cx - 11.5, cy + 11.5, 23, 3.2);
          // White collar
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(cx - 4, cy + 1, 8, 2.5);

        } else if (mask === 'totem') {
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
          const orbGlow = ctx.createRadialGradient(cx, orbY, 1, cx, orbY, 11);
          orbGlow.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
          orbGlow.addColorStop(0.5, 'rgba(250, 204, 21, 0.5)');
          orbGlow.addColorStop(1, 'rgba(250, 204, 21, 0)');
          ctx.fillStyle = orbGlow;
          ctx.beginPath();
          ctx.arc(cx, orbY, 11, 0, Math.PI * 2);
          ctx.fill();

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

        // NPC Name Ribbon: Carved dark cedar wood plaque with golden filigree edge
        const plaqueW = Math.max(94, npc.nome.length * 7.5 + 22);
        // Plaque drop shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
        ctx.beginPath();
        ctx.roundRect(cx - plaqueW / 2 + 1, ny - 17, plaqueW, 16, 5);
        ctx.fill();

        // Plaque lacquer body
        ctx.fillStyle = 'rgba(26, 15, 10, 0.94)';
        ctx.beginPath();
        ctx.roundRect(cx - plaqueW / 2, ny - 19, plaqueW, 16, 5);
        ctx.fill();
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        // Golden corner pins
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(cx - plaqueW / 2 + 3, ny - 17, 2, 2);
        ctx.fillRect(cx + plaqueW / 2 - 5, ny - 17, 2, 2);

        // Name text with strong readability
        ctx.fillStyle = '#fef08a';
        ctx.font = 'bold 9px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
      }
    };

    const drawPlayer = () => {
      const px = playerRef.current.x - cam.x;
      const py = playerRef.current.y - cam.y;
      const pCx = px + 16;
      const pCy = py + 16;

      const isMoving = playerRef.current.andando;
      const dir = playerRef.current.direcao;
      const now = Date.now();

      // 1. Kinetic physics blending & delta timing (60 FPS smooth exponential damping)
      const nowPerf = performance.now();
      const deltaAnim = Math.min(0.1, (nowPerf - lastAnimTimeRef.current) / 1000);
      lastAnimTimeRef.current = nowPerf;

      // Fast responsive attack (16/s) and gentle elastic settle release (9.5/s ~220ms)
      const targetBlend = isMoving ? 1.0 : 0.0;
      const blendRate = isMoving ? 16.0 : 9.5;
      runBlendRef.current += (targetBlend - runBlendRef.current) * Math.min(1, deltaAnim * blendRate);
      const runBlend = Math.max(0, Math.min(1, runBlendRef.current));

      // 2. Idle micro-animations & life subtleties
      // Occasional natural blink cycle (every ~3.8 seconds, lasts ~120ms)
      const blinkCycle = now % 3800;
      const isBlinking = blinkCycle > 3400 && blinkCycle < 3520;

      // Soft chest breathing cycle when idle (~0.8Hz rhythm)
      const idleBreath = Math.sin(now / 420) * 0.022 * (1 - runBlend);

      // Settle crouch / weight dip when coming to a halt (dissipating momentum)
      const settleDip = (1 - runBlend) * Math.sin(Math.min(Math.PI, (1 - runBlend) * Math.PI)) * 0.7;

      // Curious ear twitches at irregular feline intervals (~4.6s cycle)
      const twitchCycle = now % 4600;
      let earTwitchL = 0;
      let earTwitchR = 0;
      if (twitchCycle > 3900 && twitchCycle < 4010) {
        earTwitchL = Math.sin(((twitchCycle - 3900) / 110) * Math.PI) * 2.2;
      } else if (twitchCycle > 4050 && twitchCycle < 4160) {
        earTwitchL = Math.sin(((twitchCycle - 4050) / 110) * Math.PI) * 1.5;
      } else if (twitchCycle > 1900 && twitchCycle < 2010) {
        earTwitchR = Math.sin(((twitchCycle - 1900) / 110) * Math.PI) * 1.8;
      }
      earTwitchL *= (1 - runBlend * 0.85);
      earTwitchR *= (1 - runBlend * 0.85);

      // 3. Quadruped diagonal trot kinematics (diagonal gait)
      // Trot cadence: Diagonal Pair A (FL + BR), Diagonal Pair B (FR + BL)
      const walkCycle = isMoving ? (now / 52) : (now / 180);
      const phaseA = walkCycle;
      const phaseB = walkCycle + Math.PI;

      // Smooth paw swing arc: lifts up during swing phase, cushions on contact
      const swingAmp = 4.8 * runBlend;
      const liftAmp = 2.6 * runBlend;

      const swingA = Math.sin(phaseA) * swingAmp;
      const liftA = Math.min(0, -Math.cos(phaseA)) * liftAmp;
      const swingB = Math.sin(phaseB) * swingAmp;
      const liftB = Math.min(0, -Math.cos(phaseB)) * liftAmp;

      const legFL = { x: swingA, y: liftA };
      const legBR = { x: swingA, y: liftA };
      const legFR = { x: swingB, y: liftB };
      const legBL = { x: swingB, y: liftB };

      // Dynamic weight shift: subtle body roll and step bounce
      const trotRoll = Math.sin(walkCycle) * 0.02 * runBlend;
      const trotBob = Math.abs(Math.sin(walkCycle)) * 1.3 * runBlend;
      const headBob = trotBob + Math.sin(now / 420) * 0.5 * (1 - runBlend);

      // Squash and stretch with weight dissipation
      const walkSquash = Math.sin(now / 60) * 0.07 * runBlend;
      const squashX = 1 + walkSquash - idleBreath;
      const squashY = 1 - walkSquash - idleBreath + settleDip * 0.02;

      // 4. Inertial tail & scarf damping
      // Sinuous tail wave with base wave + whip tip
      const baseTailSway = Math.sin(now / 320) * (4.5 * (1 - runBlend)) + Math.sin(walkCycle * 0.7) * (8.5 * runBlend);
      const tailTipWhip = Math.sin(now / 160) * (1.6 * (1 - runBlend)) + Math.sin(walkCycle * 1.4) * (2.8 * runBlend);
      const tailSway = baseTailSway + tailTipWhip;

      // Fluttering champion scarf physics (dynamic drag during run, relaxed drape during idle)
      const scarfFlutter = Math.sin(now / 85) * (4.4 * runBlend) + Math.sin(now / 240) * (1.8 * (1 - runBlend));
      const scarfFlutterAlt = Math.cos(now / 95) * (3.6 * runBlend) + Math.cos(now / 260) * (1.4 * (1 - runBlend));

      ctx.save();
      // Anchor squash/stretch & subtle trot roll centered at paw contact base
      ctx.translate(pCx, py + 32);
      ctx.scale(squashX, squashY);
      ctx.rotate(trotRoll);
      ctx.translate(-pCx, -(py + 32));

      // 5. Biome-Aware Ground Integration & Contrast Halo
      const currentBiome = getBiomaAt(playerRef.current.x + 16, playerRef.current.y + 16);
      const pShadowTint = currentBiome === 'NEVE'
        ? 'rgba(30, 58, 138, 0.38)'
        : currentBiome === 'DESERTO'
        ? 'rgba(120, 53, 15, 0.35)'
        : currentBiome === 'LAVA'
        ? 'rgba(69, 10, 10, 0.48)'
        : currentBiome === 'PALACIO_AGUA'
        ? 'rgba(14, 116, 144, 0.38)'
        : currentBiome === 'BAMBU'
        ? 'rgba(6, 78, 59, 0.36)'
        : 'rgba(20, 83, 45, 0.32)';

      // Soft ambient contrast halo around Lucky to guarantee silhouette readability across all light & dark terrains
      const isDarkGround = currentBiome === 'LAVA' || currentBiome === 'CIDADE_SKATE';
      const isLightGround = currentBiome === 'NEVE' || currentBiome === 'DESERTO';
      const haloGrad = ctx.createRadialGradient(pCx, pCy + 4, 8, pCx, pCy + 4, 25);
      if (isDarkGround) {
        haloGrad.addColorStop(0, 'rgba(255, 255, 255, 0.15)');
        haloGrad.addColorStop(0.6, 'rgba(254, 243, 199, 0.05)');
        haloGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      } else if (isLightGround) {
        haloGrad.addColorStop(0, 'rgba(28, 20, 14, 0.12)');
        haloGrad.addColorStop(0.6, 'rgba(28, 20, 14, 0.04)');
        haloGrad.addColorStop(1, 'rgba(28, 20, 14, 0)');
      } else {
        haloGrad.addColorStop(0, 'rgba(255, 255, 255, 0.1)');
        haloGrad.addColorStop(0.6, 'rgba(255, 255, 255, 0.02)');
        haloGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      }
      ctx.fillStyle = haloGrad;
      ctx.beginPath();
      ctx.ellipse(pCx, pCy + 4, 25, 20, 0, 0, Math.PI * 2);
      ctx.fill();

      // Two-stage ground contact shadow (120° light angle from top-left, offsetting southeast)
      // A. Outer soft ambient spread (tinted cold slate with biome ambient tone)
      ctx.fillStyle = pShadowTint;
      ctx.beginPath();
      ctx.ellipse(pCx + 2.4, py + 32.5, 18, 6.2, 0.12, 0, Math.PI * 2);
      ctx.fill();

      // B. Inner tight paw occlusion core (warm Sumi-e grounding contact directly below pads)
      ctx.fillStyle = 'rgba(28, 20, 14, 0.68)';
      ctx.beginPath();
      ctx.ellipse(pCx + 1.2, py + 32.2, 11.5, 3.6, 0.08, 0, Math.PI * 2);
      ctx.fill();

      // C. Micro contact crease on ground plane directly under grounded paws
      ctx.fillStyle = 'rgba(24, 16, 12, 0.82)';
      ctx.fillRect(pCx - 6.5, py + 32.1, 13, 1.1);

      // Helper to render an articulated feline leg with paw pad & claws highlight
      const drawArticulatedLeg = (
        hipX: number,
        hipY: number,
        pawX: number,
        pawY: number,
        isFront: boolean,
        coatColor: string,
        sockColor: string,
        isLifted: boolean
      ) => {
        ctx.save();
        ctx.strokeStyle = coatColor;
        ctx.lineWidth = 3.6;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        // Organic curved leg stroke with slight knee flexion
        const midX = (hipX + pawX) / 2 + (isFront ? 1 : -1.2);
        const midY = (hipY + pawY) / 2;

        ctx.beginPath();
        ctx.moveTo(hipX, hipY);
        ctx.quadraticCurveTo(midX, midY, pawX, pawY);
        ctx.stroke();

        // White sock / paw tip
        ctx.fillStyle = sockColor;
        ctx.beginPath();
        ctx.ellipse(pawX, pawY + 0.5, 2.8, 2.2, 0, 0, Math.PI * 2);
        ctx.fill();

        // Pink toe pads ("beans") visible when leg lifts
        if (isLifted) {
          ctx.fillStyle = '#f472b6';
          ctx.beginPath();
          ctx.arc(pawX - 1, pawY + 1.2, 0.9, 0, Math.PI * 2);
          ctx.arc(pawX + 1, pawY + 1.2, 0.9, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      };

      // Helper to render champion scarf knot and flutter ends
      const drawChampionScarfKnot = (
        kx: number,
        ky: number,
        flutter1: number,
        flutter2: number,
        facing: 'right' | 'left' | 'down' | 'up'
      ) => {
        ctx.save();
        const redMain = '#dc2626';
        const redShadow = '#991b1b';
        const redHighlight = '#f87171';

        if (facing === 'down') {
          // Front neck collar band
          ctx.fillStyle = redShadow;
          ctx.beginPath();
          ctx.roundRect(kx - 7, ky - 3, 14, 5, 2);
          ctx.fill();

          ctx.fillStyle = redMain;
          ctx.beginPath();
          ctx.roundRect(kx - 6.5, ky - 2.5, 13, 4, 2);
          ctx.fill();

          // 120° light sheen on top collar rim
          ctx.fillStyle = redHighlight;
          ctx.fillRect(kx - 5, ky - 2.5, 10, 1);

          // Central sculpted Champion Knot
          ctx.fillStyle = redShadow;
          ctx.beginPath();
          ctx.arc(kx, ky + 1.5, 2.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = redMain;
          ctx.beginPath();
          ctx.arc(kx - 0.3, ky + 1.2, 2.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fef08a'; // tiny golden championship pin
          ctx.beginPath();
          ctx.arc(kx - 0.3, ky + 1.2, 0.9, 0, Math.PI * 2);
          ctx.fill();

          // Primary fluttering ribbon tail (left-curved)
          ctx.fillStyle = redMain;
          ctx.beginPath();
          ctx.moveTo(kx - 1, ky + 2);
          ctx.quadraticCurveTo(kx - 6 + flutter1 * 0.4, ky + 5 + flutter1 * 0.3, kx - 9 + flutter1, ky + 8 + flutter1 * 0.5);
          ctx.lineTo(kx - 6 + flutter1, ky + 9 + flutter1 * 0.5);
          ctx.quadraticCurveTo(kx - 3 + flutter1 * 0.3, ky + 5 + flutter1 * 0.2, kx + 1, ky + 3);
          ctx.closePath();
          ctx.fill();

          // Secondary trailing ribbon tail (right-curved, shorter)
          ctx.fillStyle = redShadow;
          ctx.beginPath();
          ctx.moveTo(kx + 1, ky + 2);
          ctx.quadraticCurveTo(kx + 4 - flutter2 * 0.3, ky + 4 + flutter2 * 0.2, kx + 6 - flutter2 * 0.8, ky + 7 + flutter2 * 0.4);
          ctx.lineTo(kx + 4 - flutter2 * 0.8, ky + 8 + flutter2 * 0.4);
          ctx.quadraticCurveTo(kx + 2 - flutter2 * 0.2, ky + 4 + flutter2 * 0.1, kx, ky + 2.5);
          ctx.closePath();
          ctx.fill();

        } else if (facing === 'right') {
          ctx.fillStyle = redMain;
          ctx.beginPath();
          ctx.roundRect(kx, ky - 3, 5, 6, [2, 1, 1, 2]);
          ctx.fill();
          ctx.fillStyle = redHighlight;
          ctx.fillRect(kx, ky - 3, 4.5, 1);

          ctx.fillStyle = redShadow;
          ctx.beginPath();
          ctx.arc(kx - 1, ky, 2.3, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = redMain;
          ctx.beginPath();
          ctx.moveTo(kx - 1, ky - 1);
          ctx.quadraticCurveTo(kx - 6, ky - 2 + flutter1, kx - 12, ky - 4 + flutter1 * 1.3);
          ctx.lineTo(kx - 10.5, ky - 1 + flutter1 * 1.3);
          ctx.quadraticCurveTo(kx - 5, ky + 1 + flutter1 * 0.7, kx, ky + 2);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = redShadow;
          ctx.beginPath();
          ctx.moveTo(kx - 1, ky + 1);
          ctx.quadraticCurveTo(kx - 5, ky + 2 + flutter2, kx - 9, ky + 2 + flutter2 * 1.2);
          ctx.lineTo(kx - 8, ky + 4.5 + flutter2 * 1.2);
          ctx.quadraticCurveTo(kx - 4, ky + 3.5 + flutter2 * 0.6, kx + 1, ky + 3);
          ctx.closePath();
          ctx.fill();

        } else if (facing === 'left') {
          ctx.fillStyle = redMain;
          ctx.beginPath();
          ctx.roundRect(kx - 5, ky - 3, 5, 6, [1, 2, 2, 1]);
          ctx.fill();
          ctx.fillStyle = redHighlight;
          ctx.fillRect(kx - 4.5, ky - 3, 4.5, 1);

          ctx.fillStyle = redShadow;
          ctx.beginPath();
          ctx.arc(kx + 1, ky, 2.3, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = redMain;
          ctx.beginPath();
          ctx.moveTo(kx + 1, ky - 1);
          ctx.quadraticCurveTo(kx + 6, ky - 2 + flutter1, kx + 12, ky - 4 + flutter1 * 1.3);
          ctx.lineTo(kx + 10.5, ky - 1 + flutter1 * 1.3);
          ctx.quadraticCurveTo(kx + 5, ky + 1 + flutter1 * 0.7, kx, ky + 2);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = redShadow;
          ctx.beginPath();
          ctx.moveTo(kx + 1, ky + 1);
          ctx.quadraticCurveTo(kx + 5, ky + 2 + flutter2, kx + 9, ky + 2 + flutter2 * 1.2);
          ctx.lineTo(kx + 8, ky + 4.5 + flutter2 * 1.2);
          ctx.quadraticCurveTo(kx + 4, ky + 3.5 + flutter2 * 0.6, kx - 1, ky + 3);
          ctx.closePath();
          ctx.fill();

        } else {
          // Facing UP (back view)
          ctx.fillStyle = redShadow;
          ctx.beginPath();
          ctx.roundRect(kx - 7, ky - 2, 14, 4.5, 2);
          ctx.fill();
          ctx.fillStyle = redMain;
          ctx.beginPath();
          ctx.roundRect(kx - 6.5, ky - 1.5, 13, 3.5, 2);
          ctx.fill();

          ctx.fillStyle = redMain;
          ctx.beginPath();
          ctx.moveTo(kx + 3, ky + 1);
          ctx.quadraticCurveTo(kx + 6 + flutter1 * 0.4, ky + 4 + flutter1 * 0.3, kx + 8 + flutter1 * 0.8, ky + 7 + flutter1 * 0.6);
          ctx.lineTo(kx + 6 + flutter1 * 0.8, ky + 8 + flutter1 * 0.6);
          ctx.quadraticCurveTo(kx + 4 + flutter1 * 0.3, ky + 4, kx + 2, ky + 2);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = redShadow;
          ctx.beginPath();
          ctx.moveTo(kx + 1, ky + 1);
          ctx.quadraticCurveTo(kx + 3 - flutter2 * 0.3, ky + 3, kx + 4 - flutter2 * 0.6, ky + 5.5);
          ctx.lineTo(kx + 2.5 - flutter2 * 0.6, ky + 6);
          ctx.quadraticCurveTo(kx + 1.5, ky + 3, kx, ky + 2);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      };

      // Helper to draw an expressive cat eye with living catchlights & blink
      const drawExpressiveEye = (ex: number, ey: number, facingDir: 'left' | 'right' | 'front') => {
        ctx.save();
        if (isBlinking) {
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 1.6;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(ex, ey + 0.5, 2.2, 0.1, Math.PI - 0.1);
          ctx.stroke();
        } else {
          ctx.fillStyle = '#0f172a';
          ctx.beginPath();
          ctx.ellipse(ex, ey, 2.1, 3.2, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#1e293b';
          ctx.beginPath();
          ctx.ellipse(ex, ey - 0.8, 1.8, 1.4, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(ex - 0.7, ey - 1.1, 0.95, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
          ctx.beginPath();
          ctx.arc(ex + 0.6, ey + 1.1, 0.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      };

      // 6. DIRECTIONAL ANATOMICAL RENDERING
      if (dir === 'right') {
        // --- RIGHT FACING PROFILE ---
        // A. Far (Back) Legs (Paired in diagonal trot)
        drawArticulatedLeg(pCx - 6, pCy + 8, pCx - 6 + legBR.x, py + 31 + legBR.y, false, '#ea580c', '#ffffff', legBR.y < -1.2);
        drawArticulatedLeg(pCx + 5, pCy + 8, pCx + 5 + legFR.x, py + 31 + legFR.y, true, '#ffffff', '#ffffff', legFR.y < -1.2);

        // B. Tail (Sinuous feline tail with base sway + tip whip)
        ctx.save();
        ctx.strokeStyle = '#ea580c';
        ctx.lineWidth = 3.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(pCx - 10, pCy + 4);
        ctx.bezierCurveTo(
          pCx - 15 + tailSway * 0.6, pCy + 1,
          pCx - 17 + tailSway, pCy - 5,
          pCx - 14 + tailSway * 1.3, pCy - 11
        );
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3.6;
        ctx.beginPath();
        ctx.moveTo(pCx - 16 + tailSway * 1.1, pCy - 7);
        ctx.lineTo(pCx - 14 + tailSway * 1.3, pCy - 11);
        ctx.stroke();
        ctx.restore();

        // C. Main Cat Torso & Flank
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath();
        ctx.ellipse(pCx - 2, pCy + 5.5, 11, 7, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(pCx - 2, pCy + 4, 11.2, 7.2, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ea580c';
        ctx.beginPath();
        ctx.ellipse(pCx - 5, pCy + 2, 6.2, 4.8, 0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#451a03';
        ctx.beginPath();
        ctx.ellipse(pCx + 1.5, pCy + 3.2, 4.2, 3.8, -0.1, 0, Math.PI * 2);
        ctx.fill();

        // D. Near (Front) Legs
        drawArticulatedLeg(pCx - 9, pCy + 8, pCx - 9 + legBL.x, py + 31 + legBL.y, false, '#ffffff', '#ffffff', legBL.y < -1.2);
        drawArticulatedLeg(pCx + 2, pCy + 8, pCx + 2 + legFL.x, py + 31 + legFL.y, true, '#451a03', '#ffffff', legFL.y < -1.2);

        // E. Champion Scarf
        drawChampionScarfKnot(pCx + 1, pCy - 1, scarfFlutter, scarfFlutterAlt, 'right');

        // F. Cat Head & Face
        ctx.save();
        ctx.translate(0, headBob);

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(pCx + 7, pCy - 5, 8.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(pCx + 5, pCy - 1);
        ctx.quadraticCurveTo(pCx + 3, pCy + 1.5, pCx + 6, pCy + 1.5);
        ctx.fill();

        ctx.fillStyle = '#ea580c';
        ctx.beginPath();
        ctx.arc(pCx + 9.5, pCy - 6.8, 4.8, 0, Math.PI * 2);
        ctx.fill();

        // Left (Far) Ear
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(pCx + 2, pCy - 10);
        ctx.lineTo(pCx + 1, pCy - 18 + earTwitchL * 0.5);
        ctx.lineTo(pCx + 7, pCy - 12);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fbcfe8';
        ctx.beginPath();
        ctx.moveTo(pCx + 3, pCy - 11);
        ctx.lineTo(pCx + 2, pCy - 16 + earTwitchL * 0.4);
        ctx.lineTo(pCx + 6, pCy - 12);
        ctx.closePath();
        ctx.fill();

        // Right (Near) Ear with reactive ear twitch
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(pCx + 7.5, pCy - 11.5);
        ctx.lineTo(pCx + 10 + earTwitchR, pCy - 19 - Math.abs(earTwitchR) * 0.3);
        ctx.lineTo(pCx + 13.5, pCy - 11);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ea580c';
        ctx.beginPath();
        ctx.moveTo(pCx + 8.5, pCy - 12);
        ctx.lineTo(pCx + 10 + earTwitchR, pCy - 18.5 - Math.abs(earTwitchR) * 0.3);
        ctx.lineTo(pCx + 12.8, pCy - 11.5);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fbcfe8';
        ctx.beginPath();
        ctx.moveTo(pCx + 9, pCy - 12.5);
        ctx.lineTo(pCx + 10 + earTwitchR * 0.8, pCy - 16.5);
        ctx.lineTo(pCx + 12, pCy - 12);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fed7aa';
        ctx.fillRect(pCx + 9.5 + earTwitchR, pCy - 19 - Math.abs(earTwitchR) * 0.3, 1.2, 2.5);

        // Expressive Eye
        drawExpressiveEye(pCx + 10.5, pCy - 7.5, 'right');

        // Rosy cheek glow
        ctx.fillStyle = 'rgba(251, 113, 133, 0.28)';
        ctx.beginPath();
        ctx.ellipse(pCx + 8, pCy - 3.8, 2.5, 1.4, 0, 0, Math.PI * 2);
        ctx.fill();

        // Pink nose button
        ctx.fillStyle = '#f472b6';
        ctx.beginPath();
        ctx.moveTo(pCx + 14.5, pCy - 5.5);
        ctx.lineTo(pCx + 15.5, pCy - 4.5);
        ctx.lineTo(pCx + 13.5, pCy - 4.5);
        ctx.closePath();
        ctx.fill();

        // Feline Whiskers
        ctx.strokeStyle = 'rgba(203, 213, 225, 0.9)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pCx + 12.5, pCy - 4);
        ctx.lineTo(pCx + 18.5, pCy - 4.5);
        ctx.moveTo(pCx + 12, pCy - 3);
        ctx.lineTo(pCx + 18, pCy - 1.5);
        ctx.stroke();

        ctx.restore();

      } else if (dir === 'left') {
        // --- LEFT FACING PROFILE ---
        // A. Far (Back) Legs
        drawArticulatedLeg(pCx + 6, pCy + 8, pCx + 6 + legBR.x, py + 31 + legBR.y, false, '#ea580c', '#ffffff', legBR.y < -1.2);
        drawArticulatedLeg(pCx - 5, pCy + 8, pCx - 5 + legFR.x, py + 31 + legFR.y, true, '#ffffff', '#ffffff', legFR.y < -1.2);

        // B. Tail
        ctx.save();
        ctx.strokeStyle = '#ea580c';
        ctx.lineWidth = 3.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(pCx + 10, pCy + 4);
        ctx.bezierCurveTo(
          pCx + 15 + tailSway * 0.6, pCy + 1,
          pCx + 17 + tailSway, pCy - 5,
          pCx + 14 + tailSway * 1.3, pCy - 11
        );
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3.6;
        ctx.beginPath();
        ctx.moveTo(pCx + 16 + tailSway * 1.1, pCy - 7);
        ctx.lineTo(pCx + 14 + tailSway * 1.3, pCy - 11);
        ctx.stroke();
        ctx.restore();

        // C. Main Cat Torso & Flank
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath();
        ctx.ellipse(pCx + 2, pCy + 5.5, 11, 7, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(pCx + 2, pCy + 4, 11.2, 7.2, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ea580c';
        ctx.beginPath();
        ctx.ellipse(pCx + 5, pCy + 2, 6.2, 4.8, -0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#451a03';
        ctx.beginPath();
        ctx.ellipse(pCx - 1.5, pCy + 3.2, 4.2, 3.8, 0.1, 0, Math.PI * 2);
        ctx.fill();

        // D. Near (Front) Legs
        drawArticulatedLeg(pCx + 9, pCy + 8, pCx + 9 + legBL.x, py + 31 + legBL.y, false, '#ffffff', '#ffffff', legBL.y < -1.2);
        drawArticulatedLeg(pCx - 2, pCy + 8, pCx - 2 + legFL.x, py + 31 + legFL.y, true, '#451a03', '#ffffff', legFL.y < -1.2);

        // E. Champion Scarf
        drawChampionScarfKnot(pCx - 1, pCy - 1, scarfFlutter, scarfFlutterAlt, 'left');

        // F. Cat Head & Face
        ctx.save();
        ctx.translate(0, headBob);

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(pCx - 7, pCy - 5, 8.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(pCx - 5, pCy - 1);
        ctx.quadraticCurveTo(pCx - 3, pCy + 1.5, pCx - 6, pCy + 1.5);
        ctx.fill();

        ctx.fillStyle = '#ea580c';
        ctx.beginPath();
        ctx.arc(pCx - 9.5, pCy - 6.8, 4.8, 0, Math.PI * 2);
        ctx.fill();

        // Ears with ear twitch
        // Right (Far) Ear
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(pCx - 2, pCy - 10);
        ctx.lineTo(pCx - 1, pCy - 18 + earTwitchR * 0.5);
        ctx.lineTo(pCx - 7, pCy - 12);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fbcfe8';
        ctx.beginPath();
        ctx.moveTo(pCx - 3, pCy - 11);
        ctx.lineTo(pCx - 2, pCy - 16 + earTwitchR * 0.4);
        ctx.lineTo(pCx - 6, pCy - 12);
        ctx.closePath();
        ctx.fill();

        // Left (Near) Ear
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(pCx - 7.5, pCy - 11.5);
        ctx.lineTo(pCx - 10 - earTwitchL, pCy - 19 - Math.abs(earTwitchL) * 0.3);
        ctx.lineTo(pCx - 13.5, pCy - 11);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ea580c';
        ctx.beginPath();
        ctx.moveTo(pCx - 8.5, pCy - 12);
        ctx.lineTo(pCx - 10 - earTwitchL, pCy - 18.5 - Math.abs(earTwitchL) * 0.3);
        ctx.lineTo(pCx - 12.8, pCy - 11.5);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fbcfe8';
        ctx.beginPath();
        ctx.moveTo(pCx - 9, pCy - 12.5);
        ctx.lineTo(pCx - 10 - earTwitchL * 0.8, pCy - 16.5);
        ctx.lineTo(pCx - 12, pCy - 12);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fed7aa';
        ctx.fillRect(pCx - 10.7 - earTwitchL, pCy - 19 - Math.abs(earTwitchL) * 0.3, 1.2, 2.5);

        // Expressive Eye
        drawExpressiveEye(pCx - 10.5, pCy - 7.5, 'left');

        // Rosy cheek glow
        ctx.fillStyle = 'rgba(251, 113, 133, 0.28)';
        ctx.beginPath();
        ctx.ellipse(pCx - 8, pCy - 3.8, 2.5, 1.4, 0, 0, Math.PI * 2);
        ctx.fill();

        // Pink nose button
        ctx.fillStyle = '#f472b6';
        ctx.beginPath();
        ctx.moveTo(pCx - 14.5, pCy - 5.5);
        ctx.lineTo(pCx - 15.5, pCy - 4.5);
        ctx.lineTo(pCx - 13.5, pCy - 4.5);
        ctx.closePath();
        ctx.fill();

        // Whiskers
        ctx.strokeStyle = 'rgba(203, 213, 225, 0.9)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pCx - 12.5, pCy - 4);
        ctx.lineTo(pCx - 18.5, pCy - 4.5);
        ctx.moveTo(pCx - 12, pCy - 3);
        ctx.lineTo(pCx - 18, pCy - 1.5);
        ctx.stroke();

        ctx.restore();

      } else if (dir === 'up') {
        // --- UP FACING VIEW (BACK OF CAT) ---
        // A. Hind Legs
        drawArticulatedLeg(pCx - 7, pCy + 8, pCx - 7 + legBL.x, py + 31 + legBL.y, false, '#ffffff', '#ffffff', legBL.y < -1.2);
        drawArticulatedLeg(pCx + 7, pCy + 8, pCx + 7 + legBR.x, py + 31 + legBR.y, false, '#ea580c', '#ffffff', legBR.y < -1.2);

        // B. Tail
        ctx.save();
        ctx.strokeStyle = '#ea580c';
        ctx.lineWidth = 3.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(pCx, pCy + 6);
        ctx.bezierCurveTo(
          pCx + tailSway * 0.5, pCy + 1,
          pCx + tailSway, pCy - 6,
          pCx + tailSway * 1.5, pCy - 12
        );
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3.6;
        ctx.beginPath();
        ctx.moveTo(pCx + tailSway * 1.1, pCy - 8);
        ctx.lineTo(pCx + tailSway * 1.5, pCy - 12);
        ctx.stroke();
        ctx.restore();

        // C. Main Body
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(pCx, pCy + 7, 10.5, 9, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ea580c';
        ctx.beginPath();
        ctx.ellipse(pCx - 3.5, pCy + 5, 5.5, 6.2, 0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#451a03';
        ctx.beginPath();
        ctx.ellipse(pCx + 4.2, pCy + 6.2, 4.4, 4.8, -0.1, 0, Math.PI * 2);
        ctx.fill();

        // D. Forelegs
        drawArticulatedLeg(pCx - 4, pCy + 8, pCx - 4 + legFL.x, py + 31 + legFL.y, true, '#ffffff', '#ffffff', legFL.y < -1.2);
        drawArticulatedLeg(pCx + 4, pCy + 8, pCx + 4 + legFR.x, py + 31 + legFR.y, true, '#451a03', '#ffffff', legFR.y < -1.2);

        // E. Champion Scarf
        drawChampionScarfKnot(pCx, pCy - 1, scarfFlutter, scarfFlutterAlt, 'up');

        // F. Head (Back view)
        ctx.save();
        ctx.translate(0, headBob);

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(pCx, pCy - 5, 8.6, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ea580c';
        ctx.beginPath();
        ctx.roundRect(pCx - 5, pCy - 12, 3, 6, 1.5);
        ctx.fill();
        ctx.fillStyle = '#451a03';
        ctx.beginPath();
        ctx.roundRect(pCx + 1.5, pCy - 11, 3, 5, 1.5);
        ctx.fill();

        // Ears with ear twitch
        // Left Ear
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(pCx - 8, pCy - 10);
        ctx.lineTo(pCx - 11 - earTwitchL, pCy - 18.5);
        ctx.lineTo(pCx - 3, pCy - 12);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ea580c';
        ctx.beginPath();
        ctx.moveTo(pCx - 9.5, pCy - 13);
        ctx.lineTo(pCx - 11 - earTwitchL, pCy - 18.5);
        ctx.lineTo(pCx - 6, pCy - 14);
        ctx.closePath();
        ctx.fill();

        // Right Ear
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(pCx + 8, pCy - 10);
        ctx.lineTo(pCx + 11 + earTwitchR, pCy - 18.5);
        ctx.lineTo(pCx + 3, pCy - 12);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ea580c';
        ctx.beginPath();
        ctx.moveTo(pCx + 9.5, pCy - 13);
        ctx.lineTo(pCx + 11 + earTwitchR, pCy - 18.5);
        ctx.lineTo(pCx + 6, pCy - 14);
        ctx.closePath();
        ctx.fill();

        ctx.restore();

      } else {
        // --- DOWN / FRONT FACING DEFAULT VIEW ---
        // A. Hind Legs
        drawArticulatedLeg(pCx - 7.5, pCy + 8, pCx - 7.5 + legBL.x, py + 31 + legBL.y, false, '#ea580c', '#ffffff', legBL.y < -1.2);
        drawArticulatedLeg(pCx + 7.5, pCy + 8, pCx + 7.5 + legBR.x, py + 31 + legBR.y, false, '#ffffff', '#ffffff', legBR.y < -1.2);

        // B. Tail
        ctx.save();
        ctx.strokeStyle = '#ea580c';
        ctx.lineWidth = 3.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(pCx - 6, pCy + 7);
        ctx.bezierCurveTo(
          pCx - 12 + tailSway * 0.8, pCy + 5,
          pCx - 14 + tailSway, pCy + 1,
          pCx - 11 + tailSway * 1.4, pCy - 4
        );
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3.6;
        ctx.beginPath();
        ctx.moveTo(pCx - 13 + tailSway * 1.2, pCy - 1);
        ctx.lineTo(pCx - 11 + tailSway * 1.4, pCy - 4);
        ctx.stroke();
        ctx.restore();

        // C. Main Torso
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(pCx, pCy + 7, 10.5, 9, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ea580c';
        ctx.beginPath();
        ctx.ellipse(pCx - 4.5, pCy + 6.2, 5, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#451a03';
        ctx.beginPath();
        ctx.ellipse(pCx + 4.5, pCy + 7.2, 3.8, 3.8, 0, 0, Math.PI * 2);
        ctx.fill();

        // D. Forelegs
        drawArticulatedLeg(pCx - 3.8, pCy + 8, pCx - 3.8 + legFL.x, py + 31 + legFL.y, true, '#ffffff', '#ffffff', legFL.y < -1.2);
        drawArticulatedLeg(pCx + 3.8, pCy + 8, pCx + 3.8 + legFR.x, py + 31 + legFR.y, true, '#451a03', '#ffffff', legFR.y < -1.2);

        // E. Champion Scarf & Front Knot
        drawChampionScarfKnot(pCx, pCy - 1, scarfFlutter, scarfFlutterAlt, 'down');

        // F. Head & Face
        ctx.save();
        ctx.translate(0, headBob);

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(pCx, pCy - 5, 8.8, 8.2, 0, 0, Math.PI * 2);
        ctx.fill();

        // Left & right cheek tufts
        ctx.beginPath();
        ctx.moveTo(pCx - 8, pCy - 3);
        ctx.quadraticCurveTo(pCx - 10.5, pCy - 1.5, pCx - 8, pCy);
        ctx.moveTo(pCx + 8, pCy - 3);
        ctx.quadraticCurveTo(pCx + 10.5, pCy - 1.5, pCx + 8, pCy);
        ctx.fill();

        ctx.fillStyle = '#ea580c';
        ctx.beginPath();
        ctx.ellipse(pCx - 4.2, pCy - 7.5, 5, 4.5, -0.2, 0, Math.PI * 2);
        ctx.fill();

        // Ears with 120° specular rim, pink insides & responsive ear twitch
        // Left Ear
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(pCx - 6, pCy - 10);
        ctx.lineTo(pCx - 10.5 + earTwitchL, pCy - 18.5 - Math.abs(earTwitchL) * 0.3);
        ctx.lineTo(pCx - 2, pCy - 12);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fbcfe8';
        ctx.beginPath();
        ctx.moveTo(pCx - 6, pCy - 11);
        ctx.lineTo(pCx - 8.5 + earTwitchL * 0.7, pCy - 15.5);
        ctx.lineTo(pCx - 3.2, pCy - 12);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(pCx - 5, pCy - 11.5, 1.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fed7aa';
        ctx.fillRect(pCx - 10.5 + earTwitchL, pCy - 18.5 - Math.abs(earTwitchL) * 0.3, 1.5, 2);

        // Right Ear
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(pCx + 6, pCy - 10);
        ctx.lineTo(pCx + 10.5 + earTwitchR, pCy - 18.5 - Math.abs(earTwitchR) * 0.3);
        ctx.lineTo(pCx + 2, pCy - 12);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fbcfe8';
        ctx.beginPath();
        ctx.moveTo(pCx + 6, pCy - 11);
        ctx.lineTo(pCx + 8.5 + earTwitchR * 0.7, pCy - 15.5);
        ctx.lineTo(pCx + 3.2, pCy - 12);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(pCx + 5, pCy - 11.5, 1.2, 0, Math.PI * 2);
        ctx.fill();

        // Expressive Living Eyes (Left & Right)
        drawExpressiveEye(pCx - 4.2, pCy - 6.5, 'front');
        drawExpressiveEye(pCx + 4.2, pCy - 6.5, 'front');

        // Rosy cheeks
        ctx.fillStyle = 'rgba(251, 113, 133, 0.26)';
        ctx.beginPath();
        ctx.ellipse(pCx - 5.5, pCy - 3.2, 2.2, 1.2, 0, 0, Math.PI * 2);
        ctx.ellipse(pCx + 5.5, pCy - 3.2, 2.2, 1.2, 0, 0, Math.PI * 2);
        ctx.fill();

        // Pink button nose
        ctx.fillStyle = '#f472b6';
        ctx.beginPath();
        ctx.moveTo(pCx, pCy - 4.8);
        ctx.lineTo(pCx - 1.2, pCy - 3.8);
        ctx.lineTo(pCx + 1.2, pCy - 3.8);
        ctx.closePath();
        ctx.fill();

        // Sweet "W" cat mouth lines
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 0.9;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(pCx - 2.5, pCy - 2.4);
        ctx.quadraticCurveTo(pCx - 1.2, pCy - 1.5, pCx, pCy - 2.4);
        ctx.quadraticCurveTo(pCx + 1.2, pCy - 1.5, pCx + 2.5, pCy - 2.4);
        ctx.stroke();

        // Whiskers (Left & Right)
        ctx.strokeStyle = 'rgba(203, 213, 225, 0.9)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        // Left
        ctx.moveTo(pCx - 6, pCy - 3.5);
        ctx.lineTo(pCx - 12, pCy - 4.5);
        ctx.moveTo(pCx - 6, pCy - 2.5);
        ctx.lineTo(pCx - 12.5, pCy - 2);
        // Right
        ctx.moveTo(pCx + 6, pCy - 3.5);
        ctx.lineTo(pCx + 12, pCy - 4.5);
        ctx.moveTo(pCx + 6, pCy - 2.5);
        ctx.lineTo(pCx + 12.5, pCy - 2);
        ctx.stroke();

        ctx.restore();
      }

      // 6. Micro-realce de silhueta (120° Sunlit rim light on Lucky's feline contour)
      // Delicate highlight along upper-left silhouette to maximize midground separation across any terrain
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.ellipse(pCx - 1, pCy + 2, 13, 10, -0.15, Math.PI * 0.95, Math.PI * 1.55);
      ctx.stroke();

      ctx.restore();
    };

    // 4. Unified Y-Sorted Entities Pass (Chests, NPCs, Player, Scenery Objects)
    type RenderItem = 
      | { type: 'scenery'; depthY: number; data: SceneryEntity }
      | { type: 'chest'; depthY: number; data: Chest }
      | { type: 'npc'; depthY: number; data: NPC }
      | { type: 'player'; depthY: number };

    const items: RenderItem[] = [];

    // Visible Scenery Entities
    const visibleScenery = mapManager.getVisibleScenery(cam, 800, 450);
    for (const sc of visibleScenery) {
      items.push({ type: 'scenery', depthY: sc.baseY, data: sc });
    }

    // Chests
    for (const chest of chestsRef.current) {
      const bx = chest.x - cam.x;
      const by = chest.y - cam.y;
      if (bx > -48 && bx < 848 && by > -48 && by < 498) {
        items.push({ type: 'chest', depthY: chest.y + 34, data: chest });
      }
    }

    // NPCs
    for (const npc of npcs) {
      const nx = npc.x - cam.x;
      const ny = npc.y - cam.y;
      if (nx > -48 && nx < 848 && ny > -48 && ny < 498) {
        items.push({ type: 'npc', depthY: npc.y + 32, data: npc });
      }
    }

    // Player
    items.push({ type: 'player', depthY: playerRef.current.y + 32 });

    // Sort by depth
    items.sort((a, b) => a.depthY - b.depthY);

    for (const it of items) {
      if (it.type === 'scenery') {
        mapManager.renderSceneryEntity(ctx, it.data, cam);
      } else if (it.type === 'chest') {
        drawChest(it.data);
      } else if (it.type === 'npc') {
        drawNPC(it.data);
      } else if (it.type === 'player') {
        drawPlayer();
      }
    }

    // 5. Overhead Architecture & High Canopies (Torii upper kasagi beam, high foliage tips with player clearance)
    mapManager.renderOverhead(ctx, cam, { x: playerRef.current.x, y: playerRef.current.y });

    // 6. Render Climate & Burst Particles
    particlesRef.current.forEach((p) => {
      const rx = p.x - cam.x;
      const ry = p.y - cam.y;

      if (rx > -30 && rx < 830 && ry > -30 && ry < 480) {
        if (p.tipo === 'poeira') {
          const alpha = Math.max(0, 1 - p.vida / p.vidaMax) * 0.55;
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.fillStyle = p.cor;
          ctx.beginPath();
          ctx.ellipse(rx, ry, p.tamanho, p.tamanho * 0.65, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (p.tipo === 'estrela') {
          const alpha = Math.max(0, 1 - p.vida / p.vidaMax);
          const rOut = p.tamanho;
          const rIn = p.tamanho * 0.28;
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.translate(rx, ry);
          if (p.rotacao) ctx.rotate(p.rotacao);
          ctx.fillStyle = p.cor;
          ctx.beginPath();
          for (let i = 0; i < 4; i++) {
            const a = (i * Math.PI) / 2;
            ctx.lineTo(Math.cos(a) * rOut, Math.sin(a) * rOut);
            const aIn = a + Math.PI / 4;
            ctx.lineTo(Math.cos(aIn) * rIn, Math.sin(aIn) * rIn);
          }
          ctx.closePath();
          ctx.fill();
          // Core bright specular highlight
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(0, 0, rIn * 0.85, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (p.tipo === 'anel') {
          const alpha = Math.max(0, 1 - p.vida / p.vidaMax);
          ctx.save();
          ctx.strokeStyle = p.cor;
          ctx.globalAlpha = alpha;
          ctx.lineWidth = Math.max(1, 2.4 * alpha);
          ctx.beginPath();
          ctx.ellipse(rx, ry, p.tamanho, p.tamanho * 0.48, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        } else if (p.tipo === 'clima' && p.oscilacao !== undefined) {
          // Drifting sakura petal / willow leaf with natural aerodynamic angle and 3D fluttering projection
          const rot = (p.rotacao || 0) + p.oscilacao * 0.45;
          const flutter3D = Math.max(0.25, Math.abs(Math.cos(p.oscilacao * 0.85)));
          const alpha = Math.min(1, Math.min(p.vida / 0.5, (p.vidaMax - p.vida) / 0.5));
          ctx.save();
          ctx.translate(rx, ry);
          ctx.rotate(rot);
          ctx.globalAlpha = Math.max(0.08, alpha);
          ctx.fillStyle = p.cor;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.tamanho, p.tamanho * 0.52 * flutter3D, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (p.tipo === 'clima') {
          // Point particle with smooth life fade in/out
          const alpha = Math.min(1, Math.min(p.vida / 0.4, (p.vidaMax - p.vida) / 0.4));
          ctx.save();
          ctx.globalAlpha = Math.max(0.08, alpha);
          ctx.fillStyle = p.cor;
          ctx.beginPath();
          ctx.arc(rx, ry, p.tamanho, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else {
          ctx.fillStyle = p.cor;
          ctx.beginPath();
          ctx.arc(rx, ry, p.tamanho, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    });

    ctx.restore(); // restores screen shake transform

    // 7a. Sports Equipment Proximity Indicator & Floating Banner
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
        const sx = item.x - cam.x;
        const sy = item.y - cam.y;
        if (sx > -60 && sx < 860 && sy > -60 && sy < 500) {
          const time = performance.now() * 0.003;
          const pulse = (Math.sin(time * 3) + 1) * 0.5;
          const ringR = 24 + pulse * 4;

          ctx.save();
          // Ground light ring with provincial color tint
          ctx.strokeStyle = item.color;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.ellipse(sx, sy + 10, ringR, ringR * 0.45, 0, 0, Math.PI * 2);
          ctx.stroke();

          // Orbiting micro-sparks
          for (let i = 0; i < 3; i++) {
            const spAngle = time * 2 + (i * Math.PI * 2) / 3;
            const spX = sx + Math.cos(spAngle) * ringR;
            const spY = sy + 10 + Math.sin(spAngle) * (ringR * 0.45);
            ctx.fillStyle = '#fde047';
            ctx.beginPath();
            ctx.arc(spX, spY, 1.2, 0, Math.PI * 2);
            ctx.fill();
          }

          // Floating mini-banner on top
          const bY = sy - 24 + Math.sin(Date.now() / 200) * 2;
          ctx.fillStyle = 'rgba(28, 20, 14, 0.55)';
          ctx.beginPath();
          ctx.roundRect(sx - 54, bY - 8, 108, 17, 4);
          ctx.fill();

          ctx.fillStyle = '#1c140d';
          ctx.beginPath();
          ctx.roundRect(sx - 52, bY - 9, 104, 18, 4);
          ctx.fill();
          ctx.strokeStyle = item.color;
          ctx.lineWidth = 1.2;
          ctx.stroke();

          ctx.fillStyle = '#fef08a';
          ctx.font = 'bold 8.5px "Fredoka", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(`${item.name} · ${item.action}`, sx, bY + 3);

          ctx.restore();
        }
      }
    }

    // 7b. Draw floating interaction banner near nearby NPCs (Bespoke Torii Ribbon)
    if (nearbyNPC) {
      const nX = nearbyNPC.x - cam.x + 16;
      const bounce = Math.sin(Date.now() / 180) * 2.5;
      const nY = nearbyNPC.y - cam.y - 36 + bounce;

      ctx.save();
      // Drop shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.beginPath();
      ctx.roundRect(nX - 76, nY - 10, 152, 23, 6);
      ctx.fill();

      // Torii Red Ribbon with gradient sheen
      const ribbonGrad = ctx.createLinearGradient(nX, nY - 11, nX, nY + 11);
      ribbonGrad.addColorStop(0, '#dc2626');
      ribbonGrad.addColorStop(0.5, '#b91c1c');
      ribbonGrad.addColorStop(1, '#991b1b');
      ctx.fillStyle = ribbonGrad;
      ctx.beginPath();
      ctx.roundRect(nX - 74, nY - 11, 148, 23, 6);
      ctx.fill();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Top specular highlight sheen
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.fillRect(nX - 70, nY - 10, 140, 1.2);

      // Japanese brass corner accents
      ctx.fillStyle = '#facc15';
      ctx.fillRect(nX - 72, nY - 9, 2.5, 2.5);
      ctx.fillRect(nX + 69.5, nY - 9, 2.5, 2.5);
      ctx.fillRect(nX - 72, nY + 8.5, 2.5, 2.5);
      ctx.fillRect(nX + 69.5, nY + 8.5, 2.5, 2.5);

      // Banner tail chevron
      ctx.fillStyle = '#7f1d1d';
      ctx.beginPath();
      ctx.moveTo(nX - 6, nY + 12);
      ctx.lineTo(nX, nY + 18);
      ctx.lineTo(nX + 6, nY + 12);
      ctx.closePath();
      ctx.fill();

      // Keycap [E] on left
      ctx.fillStyle = '#1c1917';
      ctx.beginPath();
      ctx.roundRect(nX - 66, nY - 6.5, 13, 13, 2.5);
      ctx.fill();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 0.9;
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 7.5px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('E', nX - 59.5, nY + 3);

      // Clear, inviting prompt text with NPC name
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 9.5px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`Falar com ${nearbyNPC.nome}`, nX + 7, nY + 3.5);
      ctx.restore();
    }

    // 7b. Render Diegetic Floating Reward Toasts (Chests / Potions)
    for (const t of floatingToastsRef.current) {
      const sx = t.x - cam.x;
      const sy = t.y - cam.y;
      if (sx > -70 && sx < 870 && sy > -50 && sy < 500) {
        const progress = t.life / t.maxLife;
        // Smooth easing: quick rise, elegant fade out
        const alpha = progress < 0.15 ? progress / 0.15 : Math.max(0, 1 - (progress - 0.25) / 0.75);
        const scale = progress < 0.15 ? 0.85 + (progress / 0.15) * 0.15 : 1;

        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
        ctx.translate(sx, sy);
        ctx.scale(scale, scale);

        // Soft drop shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.beginPath();
        ctx.roundRect(-60, -9, 120, 22, 6);
        ctx.fill();

        // Wooden lacquer tablet background
        const plaqueGrad = ctx.createLinearGradient(0, -10, 0, 12);
        plaqueGrad.addColorStop(0, '#292524');
        plaqueGrad.addColorStop(0.5, '#1c1917');
        plaqueGrad.addColorStop(1, '#0c0a09');
        ctx.fillStyle = plaqueGrad;
        ctx.beginPath();
        ctx.roundRect(-58, -11, 116, 22, 5);
        ctx.fill();

        // Japanese Gold Foil Border
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        // Inner subtle rim
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.35)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.roundRect(-56, -9, 112, 18, 4);
        ctx.stroke();

        // Miniature Potion Vial Icon
        const vx = -44;
        const vy = 0;
        // Cork
        ctx.fillStyle = '#b45309';
        ctx.fillRect(vx - 2, vy - 6, 4, 2);
        // Glass Bottle Body
        ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.beginPath();
        ctx.roundRect(vx - 4, vy - 4, 8, 9, 2);
        ctx.fill();
        // Emerald Elixir Inside
        ctx.fillStyle = '#34d399';
        ctx.beginPath();
        ctx.roundRect(vx - 3, vy - 1, 6, 5, 1);
        ctx.fill();
        // Specular glint
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(vx - 2, vy - 3, 1.5, 3);

        // Toast text with high contrast font
        ctx.font = 'bold 9.5px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
        ctx.fillStyle = '#fef08a';
        ctx.textAlign = 'center';
        ctx.fillText(t.text, 8, 3.5);

        ctx.restore();
      }
    }

    // 8. Living Environmental Atmosphere (multi-depth sakura petals, cloud shadows, fireflies, embers)
    mapManager.renderLivingAtmosphere(ctx, cam);

    // 8b. Subtle Foreground Illustrated Framing (Soft out-of-focus edge silhouettes for authentic camera depth)
    mapManager.renderForegroundFraming(ctx, cam);

    // 9. Continuous Multi-Point Biome Atmospheric Color Grading & 120° Directional Sunlight Pass
    ctx.save();
    const time = Date.now() / 1000;

    // A. 120° Global Directional Sunlight Wash (Incidence from northwest with soft golden warmth and cold slate southeast shadows)
    const sunlightGrad = ctx.createLinearGradient(0, 0, 800, 460);
    sunlightGrad.addColorStop(0, 'rgba(255, 250, 235, 0.085)'); // Soft golden morning sunlight
    sunlightGrad.addColorStop(0.42, 'rgba(255, 255, 255, 0)');  // Transparent, crystal-clear center
    sunlightGrad.addColorStop(1, 'rgba(30, 41, 59, 0.085)');    // Cold slate shadow in southeast quadrant
    ctx.fillStyle = sunlightGrad;
    ctx.fillRect(0, 0, 800, 450);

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

    // 1. BAMBU: Dappled emerald canopy wash & Komorebi diagonal sunbeams
    if (biomeWeights.BAMBU > 0.01) {
      const wB = biomeWeights.BAMBU;
      ctx.fillStyle = `rgba(16, 185, 129, ${0.045 * wB})`;
      ctx.fillRect(0, 0, 800, 450);

      const rayAlpha = (0.032 + Math.sin(time * 0.8) * 0.015) * wB;
      const rayGrad = ctx.createLinearGradient(120, 0, 360, 450);
      rayGrad.addColorStop(0, `rgba(254, 240, 138, ${rayAlpha * 1.6})`);
      rayGrad.addColorStop(0.6, `rgba(250, 204, 21, ${rayAlpha * 0.8})`);
      rayGrad.addColorStop(1, 'rgba(250, 204, 21, 0)');
      ctx.fillStyle = rayGrad;
      ctx.beginPath();
      ctx.moveTo(90, 0); ctx.lineTo(250, 0); ctx.lineTo(430, 450); ctx.lineTo(270, 450);
      ctx.fill();
    }

    // 2. NEVE: Crisp alpine mountain periwinkle atmosphere & crystalline high-sky sheen
    if (biomeWeights.NEVE > 0.01) {
      const wN = biomeWeights.NEVE;
      ctx.fillStyle = `rgba(147, 197, 253, ${0.07 * wN})`;
      ctx.fillRect(0, 0, 800, 450);

      const snowGrad = ctx.createLinearGradient(0, 0, 0, 180);
      snowGrad.addColorStop(0, `rgba(240, 249, 255, ${0.05 * wN})`);
      snowGrad.addColorStop(1, 'rgba(240, 249, 255, 0)');
      ctx.fillStyle = snowGrad;
      ctx.fillRect(0, 0, 800, 180);
    }

    // 3. LAGO_LOTUS: Serene morning lotus pond warmth (soft rose dawn & turquoise reflection)
    if (biomeWeights.LAGO_LOTUS > 0.01) {
      const wL = biomeWeights.LAGO_LOTUS;
      ctx.fillStyle = `rgba(244, 114, 182, ${0.04 * wL})`;
      ctx.fillRect(0, 0, 800, 450);
      ctx.fillStyle = `rgba(45, 212, 191, ${0.035 * wL})`;
      ctx.fillRect(0, 150, 800, 300);
    }

    // 4. PALACIO_AGUA: Submerged turquoise oceanic caustics & crystalline sunbeams
    if (biomeWeights.PALACIO_AGUA > 0.01) {
      const wP = biomeWeights.PALACIO_AGUA;
      ctx.fillStyle = `rgba(6, 182, 212, ${0.07 * wP})`;
      ctx.fillRect(0, 0, 800, 450);

      const causticOsc = Math.sin(time * 1.5) * 15;
      const seaGrad = ctx.createLinearGradient(200 + causticOsc, 0, 450 + causticOsc, 450);
      seaGrad.addColorStop(0, `rgba(103, 232, 249, ${0.04 * wP})`);
      seaGrad.addColorStop(0.5, `rgba(165, 243, 252, ${0.02 * wP})`);
      seaGrad.addColorStop(1, 'rgba(6, 182, 212, 0)');
      ctx.fillStyle = seaGrad;
      ctx.fillRect(0, 0, 800, 450);
    }

    // 5. CIDADE_SKATE: Anime dusk twilight violet/amber atmosphere
    if (biomeWeights.CIDADE_SKATE > 0.01) {
      const wS = biomeWeights.CIDADE_SKATE;
      ctx.fillStyle = `rgba(168, 85, 247, ${0.045 * wS})`;
      ctx.fillRect(0, 0, 800, 450);
      ctx.fillStyle = `rgba(251, 146, 60, ${0.035 * wS})`;
      ctx.fillRect(0, 250, 800, 200);
    }

    // 6. DESERTO: Radiant golden terracotta sun warmth & mirage shimmer
    if (biomeWeights.DESERTO > 0.01) {
      const wD = biomeWeights.DESERTO;
      ctx.fillStyle = `rgba(249, 115, 22, ${0.055 * wD})`;
      ctx.fillRect(0, 0, 800, 450);
      ctx.fillStyle = `rgba(254, 240, 138, ${0.035 * wD})`;
      ctx.fillRect(0, 0, 800, 160);
    }

    // 7. LAVA: Volcanic caldera glowing hearth warmth with gentle heat pulsation
    if (biomeWeights.LAVA > 0.01) {
      const wV = biomeWeights.LAVA;
      const lavaPulse = (0.065 + Math.sin(time * 2.2) * 0.03) * wV;
      ctx.fillStyle = `rgba(239, 68, 68, ${lavaPulse})`;
      ctx.fillRect(0, 0, 800, 450);
      ctx.fillStyle = `rgba(249, 115, 22, ${0.04 * wV})`;
      ctx.fillRect(0, 200, 800, 250);
    }

    // 8. VILA: Warm golden-hour welcoming light with nostalgic Ghibli pasture glow
    if (biomeWeights.VILA > 0.01) {
      const wVil = biomeWeights.VILA;
      ctx.fillStyle = `rgba(251, 191, 36, ${0.04 * wVil})`;
      ctx.fillRect(0, 0, 800, 450);
    }

    // C. Soft Natural Perimeter Framing (Transparent center for ultimate readability & zero visual clutter)
    const vignetteGrad = ctx.createRadialGradient(400, 225, 280, 400, 225, 480);
    vignetteGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vignetteGrad.addColorStop(1, 'rgba(28, 20, 14, 0.18)');
    ctx.fillStyle = vignetteGrad;
    ctx.fillRect(0, 0, 800, 450);
    ctx.restore();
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

    // Check if clicked near an NPC (interactive target)
    let foundNpc: NPC | null = null;
    for (const npc of npcs) {
      if (Math.hypot(worldX - (npc.x + 16), worldY - (npc.y + 16)) < 48) {
        foundNpc = npc;
        break;
      }
    }

    clickTargetRef.current = {
      x: Math.max(16, Math.min(mapManager.COLS * 48 - 48, worldX - 16)),
      y: Math.max(16, Math.min(mapManager.ROWS * 48 - 48, worldY - 16)),
      originalX: worldX,
      originalY: worldY,
      targetNpc: foundNpc,
    };
    stuckTimerRef.current = 0;
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (gameStateRef.current !== 'EXPLORACAO') return;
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
    if (gameStateRef.current !== 'EXPLORACAO') return;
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
      className="relative flex-1 w-full h-full min-h-0 min-w-0 flex items-center justify-center select-none bg-slate-950 overflow-hidden"
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      {/* Scanline Screen Retro Effect Overlay */}
      <div className="absolute inset-0 pointer-events-none z-10 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.06)_50%)] bg-[length:100%_4px]" />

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
        className={`block bg-black outline-none cursor-pointer touch-none shadow-2xl transition-all ${
          fillScreen
            ? 'w-full h-full max-w-full max-h-full border-0 rounded-none'
            : 'max-w-full max-h-full aspect-[16/9] rounded-lg'
        }`}
        tabIndex={1}
        style={{
          width: fillScreen ? '100%' : undefined,
          height: fillScreen ? '100%' : undefined,
          objectFit: fillScreen ? 'fill' : 'contain',
          touchAction: 'none',
          WebkitTouchCallout: 'none',
          userSelect: 'none',
        }}
      />

      {/* Floating Minimap Overlay */}
      {gameState === 'EXPLORACAO' && (
        <MiniMap
          player={player}
          npcs={npcs}
          chests={chests}
          mapManager={mapManager}
          defeatedChampions={defeatedChampions}
        />
      )}
    </div>
  );
};
