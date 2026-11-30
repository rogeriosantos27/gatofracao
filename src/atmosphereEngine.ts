/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AtmosphereMode, BiomeId, BiomeType, Camera, TileType } from './types';

export const ATMOSPHERE_VIEWPORT_W = 800;
export const ATMOSPHERE_VIEWPORT_H = 450;
export const MAX_DESKTOP_PARTICLES = 120;
export const MAX_MOBILE_PARTICLES = 60;
export const CYCLE_REAL_SECONDS = 720; // 12 real minutes = 1 full 24h cycle (1440 game-minutes)
export const GAME_MINUTES_PER_REAL_SECOND = 1440 / CYCLE_REAL_SECONDS; // 2.0 game-min/sec
export const DEFAULT_START_WORLD_MINUTES = 660; // 11:00 (Meio-Dia límpido no arranque)

export type LightingPeriodLabel = 'Manhã' | 'Meio-Dia' | 'Entardecer' | 'Noite';

export interface LightingState {
  period: LightingPeriodLabel;
  overlayR: number;
  overlayG: number;
  overlayB: number;
  overlayAlpha: number;
  overlayColor: string;
  warmGlowAlpha: number;
  nightGlowFactor: number;
  duskFactor: number;
  effectiveMinutes: number;
}

export interface AtmosphereQuestLightFlags {
  isRamenChefComplete?: boolean;
  isNeonArtisanComplete?: boolean;
  isBlacksmithComplete?: boolean;
  isAlchemistComplete?: boolean;
  isKaitoComplete?: boolean;
  isHanaComplete?: boolean;
  isSoraComplete?: boolean;
}

type ParticleKind =
  | 'sakura'
  | 'bamboo_leaf'
  | 'paper_lantern'
  | 'festival_spark'
  | 'snow_far'
  | 'snow_near'
  | 'ember'
  | 'ash'
  | 'mist'
  | 'dragonfly'
  | 'sea_spray'
  | 'seagull'
  | 'pollen'
  | 'hibiscus'
  | 'firefly'
  | 'foot_dust'
  | 'water_splash'
  | 'golden_star'
  | 'confetti';

type ParticleGroup = 'weather' | 'feedback';

interface PooledAtmosParticle {
  active: boolean;
  group: ParticleGroup;
  kind: ParticleKind;
  biome: BiomeId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  maxAge: number;
  size: number;
  phase: number;
  color: string;
  secondaryColor: string;
  alpha: number;
  exiting: boolean;
  exitAge: number;
  exitDuration: number;
  gravity: number;
}

interface PedestalLightSpec {
  biome: BiomeType;
  cx: number;
  flameY: number;
  accentColor: string;
}

interface PointLightSpec {
  x: number;
  y: number;
  color: string;
  radius: number;
  intensity: number;
  phase: number;
}

// Coordenadas exatas alinhadas com hubLandmarks.ts (TILE_SIZE = 48)
const HUB_CENTER_X = 60 * 48 + 24; // 2904
const HUB_ARC_CENTER_Y = 43.3 * 48; // 2078.4
const HUB_ARC_RX = 188;
const HUB_ARC_RY = 104;
const HUB_ARC_START = (-166 * Math.PI) / 180;
const HUB_ARC_END = (-14 * Math.PI) / 180;

const PEDESTAL_LIGHT_SPECS: PedestalLightSpec[] = (() => {
  const raw: { biome: BiomeType; accentColor: string }[] = [
    { biome: 'BAMBU', accentColor: '#22c55e' },
    { biome: 'CIDADE_SKATE', accentColor: '#a855f7' },
    { biome: 'NEVE', accentColor: '#38bdf8' },
    { biome: 'LAVA', accentColor: '#ef4444' },
    { biome: 'PALACIO_AGUA', accentColor: '#3b82f6' },
    { biome: 'LAGO_LOTUS', accentColor: '#14b8a6' },
    { biome: 'DESERTO', accentColor: '#f59e0b' },
  ];
  return raw.map((item, idx) => {
    const t = idx / (raw.length - 1);
    const angle = HUB_ARC_START + (HUB_ARC_END - HUB_ARC_START) * t;
    const cx = Math.round(HUB_CENTER_X + Math.cos(angle) * HUB_ARC_RX);
    const cy = Math.round(HUB_ARC_CENTER_Y + Math.sin(angle) * HUB_ARC_RY);
    return {
      biome: item.biome,
      cx,
      flameY: cy - 52,
      accentColor: item.accentColor,
    };
  });
})();

const STATIC_NIGHT_LIGHTS: PointLightSpec[] = [
  // Praça Central: 4 Lanternas de Pedra Tōrō (hubLandmarks.ts)
  { x: 57 * 48 + 30, y: 43 * 48 - 6, color: '#ff9f43', radius: 46, intensity: 0.72, phase: 0.2 },
  { x: 63 * 48 + 18, y: 43 * 48 - 6, color: '#ff9f43', radius: 46, intensity: 0.72, phase: 1.5 },
  { x: 57 * 48 + 30, y: 47 * 48 - 18, color: '#ff9f43', radius: 46, intensity: 0.72, phase: 2.9 },
  { x: 63 * 48 + 18, y: 47 * 48 - 18, color: '#ff9f43', radius: 46, intensity: 0.72, phase: 4.1 },

  // Cidade Tanooki: 5 Postes de Rua (tanookiCityLandmarks.ts)
  { x: 79 * 48 + 27, y: 49 * 48 - 68, color: '#fde047', radius: 52, intensity: 0.85, phase: 0.4 },
  { x: 84 * 48 + 23, y: 55 * 48 - 66, color: '#fde047', radius: 52, intensity: 0.85, phase: 1.2 },
  { x: 89 * 48 + 27, y: 53 * 48 - 62, color: '#fde047', radius: 52, intensity: 0.85, phase: 2.3 },
  { x: 93 * 48 + 27, y: 62 * 48 - 56, color: '#fde047', radius: 52, intensity: 0.85, phase: 3.1 },
  { x: 99 * 48 + 27, y: 62 * 48 - 56, color: '#fde047', radius: 52, intensity: 0.85, phase: 4.5 },

  // Cidade Tanooki: 4 Cordões de Lanternas Chōchin (pontos representativos)
  { x: 80 * 48 + 12, y: 50 * 48 - 10, color: '#fb7185', radius: 34, intensity: 0.65, phase: 0.7 },
  { x: 82 * 48 + 12, y: 52 * 48 - 14, color: '#fb923c', radius: 34, intensity: 0.65, phase: 1.9 },
  { x: 86 * 48 + 24, y: 52 * 48 - 12, color: '#fb7185', radius: 34, intensity: 0.65, phase: 2.6 },
  { x: 90 * 48 + 12, y: 56 * 48 - 18, color: '#fb923c', radius: 34, intensity: 0.65, phase: 3.8 },
  { x: 94 * 48 + 24, y: 50 * 48 + 12, color: '#fb7185', radius: 36, intensity: 0.68, phase: 4.4 },
  { x: 97 * 48 + 24, y: 50 * 48 + 12, color: '#fb923c', radius: 36, intensity: 0.68, phase: 5.2 },

  // Campo de Lava: 6 Totens Oni, 4 Géiseres de Magma, Vulcão e Forja (lavaFieldLandmarks.ts)
  { x: 89 * 48 + 24, y: 22 * 48 - 52, color: '#ff6b35', radius: 48, intensity: 0.78, phase: 0.3 },
  { x: 90 * 48 + 24, y: 28 * 48 - 56, color: '#ff6b35', radius: 48, intensity: 0.78, phase: 1.4 },
  { x: 94 * 48 + 24, y: 24 * 48 - 58, color: '#ff6b35', radius: 48, intensity: 0.78, phase: 2.2 },
  { x: 100 * 48 + 24, y: 23 * 48 - 58, color: '#ff6b35', radius: 48, intensity: 0.78, phase: 3.4 },
  { x: 91 * 48 + 24, y: 13 * 48 - 58, color: '#ff6b35', radius: 48, intensity: 0.78, phase: 4.1 },
  { x: 101 * 48 + 24, y: 13 * 48 - 58, color: '#ff6b35', radius: 48, intensity: 0.78, phase: 5.0 },
  { x: 83 * 48 + 24, y: 14 * 48 + 24, color: '#f97316', radius: 50, intensity: 0.68, phase: 0.8 },
  { x: 91 * 48 + 24, y: 8 * 48 + 24, color: '#f97316', radius: 50, intensity: 0.68, phase: 2.0 },
  { x: 81 * 48 + 24, y: 22 * 48 + 24, color: '#f97316', radius: 50, intensity: 0.68, phase: 3.2 },
  { x: 112 * 48 + 24, y: 24 * 48 + 24, color: '#f97316', radius: 50, intensity: 0.68, phase: 4.7 },
  { x: 108 * 48 + 24, y: 10 * 48 - 110, color: '#ef4444', radius: 86, intensity: 0.88, phase: 1.1 },
  { x: 82 * 48 + 20, y: 27 * 48, color: '#fbbf24', radius: 60, intensity: 0.82, phase: 2.7 },

  // Costa Tropical: 6 Tochas de Bambu da Maratona (beachAndPalaceLandmarks.ts)
  { x: Math.round(65.5 * 48), y: Math.round(78.48 * 48 - 48), color: '#ff9f43', radius: 44, intensity: 0.78, phase: 0.5 },
  { x: Math.round(67.5 * 48), y: Math.round(78.48 * 48 - 48), color: '#ff9f43', radius: 44, intensity: 0.78, phase: 1.7 },
  { x: Math.round(69.5 * 48), y: Math.round(78.48 * 48 - 48), color: '#ff9f43', radius: 44, intensity: 0.78, phase: 2.8 },
  { x: Math.round(65.5 * 48), y: Math.round(82.65 * 48 - 48), color: '#ff9f43', radius: 44, intensity: 0.78, phase: 3.9 },
  { x: Math.round(67.5 * 48), y: Math.round(82.65 * 48 - 48), color: '#ff9f43', radius: 44, intensity: 0.78, phase: 4.8 },
  { x: Math.round(69.5 * 48), y: Math.round(82.65 * 48 - 48), color: '#ff9f43', radius: 44, intensity: 0.78, phase: 5.5 },
];

const LIGHTHOUSE_DOME_X = 85 * 48 + 24; // 4104
const LIGHTHOUSE_DOME_Y = 84 * 48 + 42 - 118; // 3956

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothStep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function formatRgba(r: number, g: number, b: number, alpha: number): string {
  const rr = Math.round(r);
  const gg = Math.round(g);
  const bb = Math.round(b);
  const aa = Math.round(alpha * 1000) / 1000;
  return `rgba(${rr}, ${gg}, ${bb}, ${aa})`;
}

/**
 * Calcula de forma pura e determinística a paleta de iluminação e o estado do ciclo Dia/Entardecer/Noite.
 * - Redução de Movimento (`reducedMotion = true`) fixa obrigatoriamente em Meio-Dia de alto contraste (`alpha = 0`).
 */
export function computeLightingState(
  worldTimeMinutes: number,
  mode: AtmosphereMode,
  reducedMotion: boolean
): LightingState {
  if (reducedMotion || mode === 'DAY') {
    return {
      period: 'Meio-Dia',
      overlayR: 0,
      overlayG: 0,
      overlayB: 0,
      overlayAlpha: 0,
      overlayColor: 'rgba(0, 0, 0, 0)',
      warmGlowAlpha: 0,
      nightGlowFactor: 0,
      duskFactor: 0,
      effectiveMinutes: 720,
    };
  }

  if (mode === 'DUSK') {
    return {
      period: 'Entardecer',
      overlayR: 255,
      overlayG: 130,
      overlayB: 60,
      overlayAlpha: 0.18,
      overlayColor: 'rgba(255, 130, 60, 0.18)',
      warmGlowAlpha: 0.18,
      nightGlowFactor: 0.5,
      duskFactor: 1,
      effectiveMinutes: 1110,
    };
  }

  if (mode === 'NIGHT') {
    return {
      period: 'Noite',
      overlayR: 15,
      overlayG: 25,
      overlayB: 65,
      overlayAlpha: 0.34,
      overlayColor: 'rgba(15, 25, 65, 0.34)',
      warmGlowAlpha: 0,
      nightGlowFactor: 1,
      duskFactor: 0,
      effectiveMinutes: 1380,
    };
  }

  // Modo DYNAMIC: ciclo contínuo de 1440 minutos com interpolação suave
  const rawMin = ((worldTimeMinutes % 1440) + 1440) % 1440;

  // Paletas-âncora oficiais:
  // Noite:      (15, 25, 65, 0.34)
  // Manhã:      (255, 240, 200, 0.06)
  // Meio-Dia:   (255, 240, 200, 0) -> cores puras do tileset
  // Entardecer: (255, 130, 60, 0.18)

  let r = 0;
  let g = 0;
  let b = 0;
  let a = 0;
  let nightGlowFactor = 0;
  let duskFactor = 0;
  let warmGlowAlpha = 0;
  let period: LightingPeriodLabel = 'Meio-Dia';

  if (rawMin < 300 || rawMin >= 1260) {
    // 21:00 -> 05:00: Noite Estrelada
    r = 15;
    g = 25;
    b = 65;
    a = 0.34;
    nightGlowFactor = 1;
    duskFactor = 0;
    period = 'Noite';
  } else if (rawMin < 390) {
    // 05:00 -> 06:30: Alvorada (Noite -> Manhã)
    const t = smoothStep(300, 390, rawMin);
    r = lerp(15, 255, t);
    g = lerp(25, 240, t);
    b = lerp(65, 200, t);
    a = lerp(0.34, 0.06, t);
    nightGlowFactor = lerp(1, 0, t);
    warmGlowAlpha = lerp(0, 0.06, t);
    period = t < 0.45 ? 'Noite' : 'Manhã';
  } else if (rawMin < 570) {
    // 06:30 -> 09:30: Manhã dourada suave
    r = 255;
    g = 240;
    b = 200;
    a = 0.06;
    nightGlowFactor = 0;
    warmGlowAlpha = 0.06;
    period = 'Manhã';
  } else if (rawMin < 630) {
    // 09:30 -> 10:30: Manhã -> Meio-Dia puro
    const t = smoothStep(570, 630, rawMin);
    r = 255;
    g = 240;
    b = 200;
    a = lerp(0.06, 0, t);
    warmGlowAlpha = a;
    period = t < 0.5 ? 'Manhã' : 'Meio-Dia';
  } else if (rawMin < 990) {
    // 10:30 -> 16:30: Meio-Dia (cores puras)
    r = 0;
    g = 0;
    b = 0;
    a = 0;
    nightGlowFactor = 0;
    period = 'Meio-Dia';
  } else if (rawMin < 1065) {
    // 16:30 -> 17:45: Tarde -> Entardecer (Golden Hour)
    const t = smoothStep(990, 1065, rawMin);
    r = 255;
    g = 130;
    b = 60;
    a = lerp(0, 0.18, t);
    warmGlowAlpha = a;
    duskFactor = t;
    nightGlowFactor = lerp(0, 0.48, t);
    period = t < 0.35 ? 'Meio-Dia' : 'Entardecer';
  } else if (rawMin < 1155) {
    // 17:45 -> 19:15: Entardecer (Golden Hour)
    r = 255;
    g = 130;
    b = 60;
    a = 0.18;
    warmGlowAlpha = 0.18;
    duskFactor = 1;
    nightGlowFactor = 0.48;
    period = 'Entardecer';
  } else {
    // 19:15 -> 21:00: Entardecer -> Noite Estrelada
    const t = smoothStep(1155, 1260, rawMin);
    r = lerp(255, 15, t);
    g = lerp(130, 25, t);
    b = lerp(60, 65, t);
    a = lerp(0.18, 0.34, t);
    warmGlowAlpha = lerp(0.18, 0, t);
    duskFactor = lerp(1, 0, t);
    nightGlowFactor = lerp(0.48, 1, t);
    period = t < 0.55 ? 'Entardecer' : 'Noite';
  }

  return {
    period,
    overlayR: Math.round(r),
    overlayG: Math.round(g),
    overlayB: Math.round(b),
    overlayAlpha: a,
    overlayColor: a > 0.001 ? formatRgba(r, g, b, a) : 'rgba(0, 0, 0, 0)',
    warmGlowAlpha,
    nightGlowFactor,
    duskFactor,
    effectiveMinutes: rawMin,
  };
}

/**
 * Motor unificado de atmosfera ambiental em Canvas 2D:
 * - Object Pool pré-alocado (120 slots desktop / 60 mobile) com zero alocações no loop RAF
 * - Partículas pixel-art únicas por bioma com crossfade suave nas fronteiras e viagem rápida
 * - Ciclo visual Dia/Entardecer/Noite com luzes aditivas pixel-art nos monumentos
 * - Micro-polimento de gameplay (poeira por tipo de tile, salpicos de água e estrelas douradas)
 */
export class AtmosphereEngine {
  private readonly pool: PooledAtmosParticle[];
  private activeBudget: number;
  private currentBiome: BiomeId = 'PRACA_CENTRAL';
  private biomeFadeIn: number = 1;
  private spawnAccumulator: number = 0;
  private komorebiPhase: number = 0;
  private clockSeconds: number = 0;
  private worldTimeMinutes: number = DEFAULT_START_WORLD_MINUTES;
  private atmosphereMode: AtmosphereMode = 'DYNAMIC';
  private reducedMotion: boolean = false;
  private cachedLighting: LightingState;

  constructor(options?: {
    initialBiome?: BiomeId;
    isMobile?: boolean;
    performanceMode?: 'BALANCED' | 'PERFORMANCE' | 'HIGH';
    startMinutes?: number;
  }) {
    this.pool = Array.from({ length: MAX_DESKTOP_PARTICLES }, () => ({
      active: false,
      group: 'weather',
      kind: 'sakura',
      biome: 'PRACA_CENTRAL',
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      age: 0,
      maxAge: 1,
      size: 2,
      phase: 0,
      color: '#ffffff',
      secondaryColor: '#ffffff',
      alpha: 1,
      exiting: false,
      exitAge: 0,
      exitDuration: 0.65,
      gravity: 0,
    }));

    this.currentBiome = options?.initialBiome ?? 'PRACA_CENTRAL';
    this.activeBudget =
      options?.isMobile || options?.performanceMode === 'PERFORMANCE'
        ? MAX_MOBILE_PARTICLES
        : MAX_DESKTOP_PARTICLES;
    if (typeof options?.startMinutes === 'number') {
      this.worldTimeMinutes = ((options.startMinutes % 1440) + 1440) % 1440;
    }
    this.cachedLighting = computeLightingState(
      this.worldTimeMinutes,
      this.atmosphereMode,
      this.reducedMotion
    );
  }

  public configure(opts: {
    isMobile?: boolean;
    performanceMode?: 'BALANCED' | 'PERFORMANCE' | 'HIGH';
    reducedMotion?: boolean;
    atmosphereMode?: AtmosphereMode;
  }): void {
    if (opts.isMobile !== undefined || opts.performanceMode !== undefined) {
      const nextBudget =
        opts.isMobile || opts.performanceMode === 'PERFORMANCE'
          ? MAX_MOBILE_PARTICLES
          : MAX_DESKTOP_PARTICLES;
      if (nextBudget !== this.activeBudget) {
        this.activeBudget = nextBudget;
        this.enforceBudgetCap();
      }
    }
    if (opts.reducedMotion !== undefined) {
      this.reducedMotion = opts.reducedMotion;
    }
    if (opts.atmosphereMode !== undefined) {
      this.atmosphereMode = opts.atmosphereMode;
    }
    this.cachedLighting = computeLightingState(
      this.worldTimeMinutes,
      this.atmosphereMode,
      this.reducedMotion
    );
  }

  public getMaxBudget(): number {
    return this.activeBudget;
  }

  public getActiveCount(): number {
    let count = 0;
    for (let i = 0; i < this.pool.length; i++) {
      if (this.pool[i].active) count++;
    }
    return count;
  }

  public getWorldTimeMinutes(): number {
    return this.worldTimeMinutes;
  }

  public setWorldTimeMinutes(minutes: number): void {
    this.worldTimeMinutes = ((minutes % 1440) + 1440) % 1440;
    this.cachedLighting = computeLightingState(
      this.worldTimeMinutes,
      this.atmosphereMode,
      this.reducedMotion
    );
  }

  public getLightingState(): LightingState {
    return this.cachedLighting;
  }

  public getCurrentBiome(): BiomeId {
    return this.currentBiome;
  }

  public setBiome(biome: BiomeId, immediateFastTravel = false): void {
    if (biome === this.currentBiome && !immediateFastTravel) return;
    this.currentBiome = biome;

    if (immediateFastTravel) {
      for (let i = 0; i < this.pool.length; i++) {
        this.pool[i].active = false;
      }
      this.biomeFadeIn = 0.08;
      return;
    }

    // Crossfade suave nas fronteiras: partículas antigas desvanecem em 0.65s
    for (let i = 0; i < this.pool.length; i++) {
      const p = this.pool[i];
      if (p.active && p.group === 'weather' && p.biome !== biome && !p.exiting) {
        p.exiting = true;
        p.exitAge = 0;
        p.exitDuration = 0.65;
      }
    }
  }

  public clearAll(): void {
    for (let i = 0; i < this.pool.length; i++) {
      this.pool[i].active = false;
    }
  }

  private enforceBudgetCap(): void {
    let activeCount = 0;
    for (let i = 0; i < this.pool.length; i++) {
      if (this.pool[i].active) {
        activeCount++;
        if (activeCount > this.activeBudget) {
          this.pool[i].active = false;
        }
      }
    }
  }

  /**
   * Obtém um slot livre dentro do limite ativo (120 desktop / 60 mobile).
   * Se o pool estiver cheio, recicla primeiro partículas em fade-out ou a partícula climática mais antiga.
   */
  private acquireSlot(priority: ParticleGroup): PooledAtmosParticle | null {
    let firstInactive = -1;
    let activeTotal = 0;
    let oldestWeatherIdx = -1;
    let oldestWeatherScore = -1;
    let oldestAnyIdx = -1;
    let oldestAnyScore = -1;

    for (let i = 0; i < this.pool.length; i++) {
      const p = this.pool[i];
      if (!p.active) {
        if (firstInactive === -1) firstInactive = i;
        continue;
      }
      activeTotal++;
      const progress = p.maxAge > 0 ? p.age / p.maxAge : 1;
      const score = p.exiting ? 2 + progress : progress;
      if (score > oldestAnyScore) {
        oldestAnyScore = score;
        oldestAnyIdx = i;
      }
      if (p.group === 'weather' && score > oldestWeatherScore) {
        oldestWeatherScore = score;
        oldestWeatherIdx = i;
      }
    }

    if (activeTotal < this.activeBudget && firstInactive !== -1) {
      return this.pool[firstInactive];
    }

    if (priority === 'feedback') {
      if (oldestWeatherIdx !== -1) return this.pool[oldestWeatherIdx];
      if (oldestAnyIdx !== -1) return this.pool[oldestAnyIdx];
      return null;
    }

    // Weather não expulsa estrelas de conquista; recicla o clima mais antigo apenas se necessário
    if (oldestWeatherIdx !== -1) {
      return this.pool[oldestWeatherIdx];
    }
    return null;
  }

  public update(dtSec: number, biome: BiomeId, camera: Camera): void {
    const dt = Math.max(0, Math.min(0.1, dtSec));
    if (biome !== this.currentBiome) {
      this.setBiome(biome, false);
    }

    if (!this.reducedMotion) {
      this.clockSeconds += dt;
      this.komorebiPhase += dt * 0.7;
      if (this.atmosphereMode === 'DYNAMIC') {
        this.worldTimeMinutes =
          (this.worldTimeMinutes + dt * GAME_MINUTES_PER_REAL_SECOND) % 1440;
      }
    }

    this.cachedLighting = computeLightingState(
      this.worldTimeMinutes,
      this.atmosphereMode,
      this.reducedMotion
    );

    if (this.biomeFadeIn < 1) {
      this.biomeFadeIn = Math.min(1, this.biomeFadeIn + dt * 1.45);
    }

    // Em Movimento Reduzido, congela a movimentação dinâmica das partículas ambientais
    // e mantém apenas o desvanecimento rápido de feedback já ativo
    if (this.reducedMotion) {
      for (let i = 0; i < this.pool.length; i++) {
        const p = this.pool[i];
        if (!p.active) continue;
        if (p.group === 'weather') {
          // Mantém um punhado estático sutil ou desvanece suavemente para conforto visual
          p.age += dt * 0.15;
          if (p.age >= p.maxAge) p.active = false;
        } else {
          p.age += dt * 1.6;
          if (p.age >= p.maxAge) p.active = false;
        }
      }
      return;
    }

    // 1. Atualiza cinemática de todas as partículas ativas (zero alocações)
    let weatherActiveCount = 0;
    for (let i = 0; i < this.pool.length; i++) {
      const p = this.pool[i];
      if (!p.active) continue;

      p.age += dt;
      if (p.age >= p.maxAge) {
        p.active = false;
        continue;
      }

      if (p.exiting) {
        p.exitAge += dt;
        if (p.exitAge >= p.exitDuration) {
          p.active = false;
          continue;
        }
      }

      if (p.group === 'weather') {
        weatherActiveCount++;
      }

      if (p.gravity !== 0) {
        p.vy += p.gravity * dt;
      }

      if (p.kind === 'sakura' || p.kind === 'bamboo_leaf' || p.kind === 'hibiscus') {
        const sway = Math.sin(this.clockSeconds * 2.2 + p.phase);
        p.x += (p.vx + sway * 14) * dt;
        p.y += (p.vy + Math.cos(this.clockSeconds * 1.8 + p.phase) * 5) * dt;
      } else if (p.kind === 'snow_far' || p.kind === 'snow_near') {
        const gust = Math.sin(this.clockSeconds * 1.4 + p.phase) * (p.kind === 'snow_near' ? 16 : 7);
        p.x += (p.vx + gust) * dt;
        p.y += p.vy * dt;
      } else if (p.kind === 'dragonfly') {
        p.x += (p.vx + Math.sin(this.clockSeconds * 5.2 + p.phase) * 28) * dt;
        p.y += (p.vy + Math.cos(this.clockSeconds * 4.4 + p.phase) * 16) * dt;
      } else if (p.kind === 'firefly') {
        p.x += (p.vx + Math.sin(this.clockSeconds * 2.4 + p.phase) * 14) * dt;
        p.y += (p.vy + Math.cos(this.clockSeconds * 2.1 + p.phase) * 12) * dt;
      } else if (p.kind === 'ember') {
        p.x += (p.vx + Math.sin(this.clockSeconds * 3.1 + p.phase) * 12) * dt;
        p.y += p.vy * dt;
      } else if (p.kind === 'golden_star') {
        p.vx *= 1 - 2.2 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      } else if (p.kind === 'confetti') {
        p.vx *= 1 - 1.35 * dt;
        p.x += (p.vx + Math.sin(this.clockSeconds * 7.5 + p.phase) * 26) * dt;
        p.y += p.vy * dt;
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
    }

    // 2. Gera novas partículas ambientais até a cota do bioma (respeitando o limite do pool)
    const targetWeatherQuota = this.getTargetWeatherQuota(biome);
    const spawnRatePerSec = Math.max(8, targetWeatherQuota * 0.55);
    this.spawnAccumulator += dt * spawnRatePerSec;

    let spawnsThisFrame = 0;
    while (
      this.spawnAccumulator >= 1 &&
      weatherActiveCount < targetWeatherQuota &&
      spawnsThisFrame < 4
    ) {
      this.spawnAccumulator -= 1;
      if (this.spawnBiomeWeatherParticle(biome, camera)) {
        weatherActiveCount++;
      }
      spawnsThisFrame++;
    }
    if (this.spawnAccumulator > 3) {
      this.spawnAccumulator = 0;
    }
  }

  private getTargetWeatherQuota(biome: BiomeId): number {
    const mobileScale = this.activeBudget <= MAX_MOBILE_PARTICLES ? 0.5 : 1;
    let base = 36;
    if (biome === 'MONTANHA_NEVADA') base = 64;
    else if (biome === 'CAMPO_DE_LAVA') base = 44;
    else if (biome === 'COSTA_TROPICAL') {
      base = 34 + Math.round(this.cachedLighting.nightGlowFactor * 26);
    } else if (biome === 'FLORESTA_DE_BAMBU') base = 38;
    else if (biome === 'CIDADE_TANOOKI') base = 34;
    else if (biome === 'LAGO_DE_LOTUS') base = 32;
    else if (biome === 'PRAIA_DO_ARQUEIRO') base = 32;
    else if (biome === 'PRACA_CENTRAL') base = 34;

    return Math.min(this.activeBudget - 12, Math.max(12, Math.round(base * mobileScale)));
  }

  private spawnBiomeWeatherParticle(biome: BiomeId, camera: Camera): boolean {
    const slot = this.acquireSlot('weather');
    if (!slot) return false;

    const camX = camera.x;
    const camY = camera.y;
    const r1 = Math.random();
    const r2 = Math.random();

    slot.active = true;
    slot.group = 'weather';
    slot.biome = biome;
    slot.age = 0;
    slot.exiting = false;
    slot.exitAge = 0;
    slot.exitDuration = 0.65;
    slot.gravity = 0;
    slot.phase = Math.random() * Math.PI * 2;
    slot.alpha = 0.85;

    switch (biome) {
      case 'PRACA_CENTRAL': {
        // Pétalas cor-de-rosa de cerejeira (sakura) a planar suavemente
        slot.kind = 'sakura';
        slot.x = camX + r1 * (ATMOSPHERE_VIEWPORT_W + 90) - 20;
        slot.y = camY - 12 + r2 * 90;
        slot.vx = -18 - Math.random() * 14;
        slot.vy = 20 + Math.random() * 16;
        slot.maxAge = 6.0 + Math.random() * 2.5;
        slot.size = Math.random() > 0.45 ? 3 : 2;
        slot.color = Math.random() > 0.45 ? '#ffb7c5' : '#ff8fa3';
        slot.secondaryColor = '#ffe4e9';
        slot.alpha = 0.88;
        return true;
      }

      case 'FLORESTA_DE_BAMBU': {
        // Folhas verdes de bambu ao vento
        slot.kind = 'bamboo_leaf';
        slot.x = camX + r1 * (ATMOSPHERE_VIEWPORT_W + 100) - 30;
        slot.y = camY - 14 + r2 * 100;
        slot.vx = 18 + Math.random() * 18;
        slot.vy = 18 + Math.random() * 14;
        slot.maxAge = 5.4 + Math.random() * 2.2;
        slot.size = Math.random() > 0.4 ? 3 : 2;
        slot.color = Math.random() > 0.5 ? '#4ade80' : '#22c55e';
        slot.secondaryColor = '#14532d';
        slot.alpha = 0.84;
        return true;
      }

      case 'CIDADE_TANOOKI': {
        // Lanternas de papel flutuantes ao longe + faíscas festivas douradas/ciano
        if (Math.random() < 0.28) {
          slot.kind = 'paper_lantern';
          slot.x = camX + r1 * ATMOSPHERE_VIEWPORT_W;
          slot.y = camY + ATMOSPHERE_VIEWPORT_H + 10 - r2 * 80;
          slot.vx = (Math.random() - 0.5) * 8;
          slot.vy = -12 - Math.random() * 9;
          slot.maxAge = 7.5 + Math.random() * 2.5;
          slot.size = 4;
          slot.color = Math.random() > 0.5 ? '#fb923c' : '#f87171';
          slot.secondaryColor = '#fef08a';
          slot.alpha = 0.72 + this.cachedLighting.nightGlowFactor * 0.22;
        } else {
          slot.kind = 'festival_spark';
          slot.x = camX + r1 * ATMOSPHERE_VIEWPORT_W;
          slot.y = camY + 60 + r2 * (ATMOSPHERE_VIEWPORT_H - 70);
          slot.vx = (Math.random() - 0.5) * 14;
          slot.vy = -14 - Math.random() * 16;
          slot.maxAge = 2.4 + Math.random() * 1.4;
          slot.size = 2;
          slot.color = Math.random() > 0.4 ? '#fde047' : '#38bdf8';
          slot.secondaryColor = '#ffffff';
          slot.alpha = 0.7 + this.cachedLighting.nightGlowFactor * 0.28;
        }
        return true;
      }

      case 'MONTANHA_NEVADA': {
        // Flocos de neve em 2 camadas de paralaxe (2×2 distantes lentos + 3×3/4×4 próximos)
        const isNear = Math.random() < 0.42;
        slot.kind = isNear ? 'snow_near' : 'snow_far';
        slot.x = camX + r1 * (ATMOSPHERE_VIEWPORT_W + 120) - 60;
        slot.y = camY - 12 + r2 * 60;
        slot.vx = isNear ? -30 - Math.random() * 18 : -12 - Math.random() * 10;
        slot.vy = isNear ? 42 + Math.random() * 22 : 20 + Math.random() * 12;
        slot.maxAge = isNear ? 5.2 + Math.random() * 1.5 : 7.0 + Math.random() * 2.0;
        slot.size = isNear ? (Math.random() > 0.45 ? 4 : 3) : 2;
        slot.color = isNear ? '#ffffff' : '#bae6fd';
        slot.secondaryColor = '#e0f2fe';
        slot.alpha = isNear ? 0.92 : 0.65;
        return true;
      }

      case 'CAMPO_DE_LAVA': {
        // Brasas ascendentes (#ff6b35 / #ffd166) e cinzas vulcânicas lentas
        if (Math.random() < 0.62) {
          slot.kind = 'ember';
          slot.x = camX + r1 * ATMOSPHERE_VIEWPORT_W;
          slot.y = camY + ATMOSPHERE_VIEWPORT_H + 8 - r2 * 90;
          slot.vx = (Math.random() - 0.35) * 18;
          slot.vy = -26 - Math.random() * 24;
          slot.maxAge = 3.6 + Math.random() * 2.0;
          slot.size = Math.random() > 0.6 ? 3 : 2;
          slot.color = Math.random() > 0.4 ? '#ff6b35' : '#ffd166';
          slot.secondaryColor = '#ffffff';
          slot.alpha = 0.92;
        } else {
          slot.kind = 'ash';
          slot.x = camX + r1 * (ATMOSPHERE_VIEWPORT_W + 60) - 30;
          slot.y = camY - 10 + r2 * 140;
          slot.vx = -10 + (Math.random() - 0.5) * 14;
          slot.vy = 14 + Math.random() * 12;
          slot.maxAge = 5.5 + Math.random() * 2.0;
          slot.size = Math.random() > 0.5 ? 3 : 2;
          slot.color = Math.random() > 0.5 ? '#9ca3af' : '#6b7280';
          slot.secondaryColor = '#4b5563';
          slot.alpha = 0.58;
        }
        return true;
      }

      case 'LAGO_DE_LOTUS': {
        // Névoa aquática translúcida + libélulas luminosas ocasionais
        if (Math.random() < 0.24) {
          slot.kind = 'dragonfly';
          slot.x = camX + r1 * ATMOSPHERE_VIEWPORT_W;
          slot.y = camY + 60 + r2 * (ATMOSPHERE_VIEWPORT_H - 110);
          slot.vx = (Math.random() > 0.5 ? 1 : -1) * (24 + Math.random() * 18);
          slot.vy = (Math.random() - 0.5) * 10;
          slot.maxAge = 4.5 + Math.random() * 2.0;
          slot.size = 3;
          slot.color = Math.random() > 0.5 ? '#5eead4' : '#38bdf8';
          slot.secondaryColor = '#ffffff';
          slot.alpha = 0.88;
        } else {
          slot.kind = 'mist';
          slot.x = camX + r1 * ATMOSPHERE_VIEWPORT_W;
          slot.y = camY + 90 + r2 * (ATMOSPHERE_VIEWPORT_H - 130);
          slot.vx = 8 + Math.random() * 10;
          slot.vy = -2 + (Math.random() - 0.5) * 3;
          slot.maxAge = 6.0 + Math.random() * 2.5;
          slot.size = 4;
          slot.color = '#e0f2fe';
          slot.secondaryColor = '#bae6fd';
          slot.alpha = 0.32;
        }
        return true;
      }

      case 'PRAIA_DO_ARQUEIRO': {
        // Espuma da brisa marítima + silhuetas de gaivotas pixel-art ao longe
        if (Math.random() < 0.18) {
          slot.kind = 'seagull';
          const fromLeft = Math.random() < 0.5;
          slot.x = fromLeft ? camX - 18 : camX + ATMOSPHERE_VIEWPORT_W + 18;
          slot.y = camY + 28 + r2 * 130;
          slot.vx = (fromLeft ? 1 : -1) * (36 + Math.random() * 20);
          slot.vy = (Math.random() - 0.5) * 8;
          slot.maxAge = 9.0;
          slot.size = 4;
          slot.color = '#f8fafc';
          slot.secondaryColor = '#cbd5e1';
          slot.alpha = 0.78;
        } else {
          slot.kind = 'sea_spray';
          slot.x = camX + r1 * ATMOSPHERE_VIEWPORT_W;
          slot.y = camY + 120 + r2 * (ATMOSPHERE_VIEWPORT_H - 140);
          slot.vx = -22 - Math.random() * 18;
          slot.vy = -6 - Math.random() * 8;
          slot.maxAge = 2.6 + Math.random() * 1.4;
          slot.size = Math.random() > 0.45 ? 3 : 2;
          slot.color = Math.random() > 0.45 ? '#ffffff' : '#bae6fd';
          slot.secondaryColor = '#e0f2fe';
          slot.alpha = 0.75;
        }
        return true;
      }

      case 'COSTA_TROPICAL':
      default: {
        // Pólen dourado, pétalas de hibisco e pirilampos que intensificam ao entardecer/noite
        const nightBoost = this.cachedLighting.nightGlowFactor;
        const fireflyChance = 0.22 + nightBoost * 0.56;
        const roll = Math.random();
        if (roll < fireflyChance) {
          slot.kind = 'firefly';
          slot.x = camX + r1 * ATMOSPHERE_VIEWPORT_W;
          slot.y = camY + 50 + r2 * (ATMOSPHERE_VIEWPORT_H - 90);
          slot.vx = (Math.random() - 0.5) * 14;
          slot.vy = (Math.random() - 0.5) * 10;
          slot.maxAge = 4.6 + Math.random() * 2.4;
          slot.size = nightBoost > 0.35 && Math.random() > 0.5 ? 3 : 2;
          slot.color = Math.random() > 0.4 ? '#bef264' : '#fde047';
          slot.secondaryColor = '#ffffff';
          slot.alpha = 0.6 + nightBoost * 0.38;
        } else if (roll < fireflyChance + 0.35) {
          slot.kind = 'hibiscus';
          slot.x = camX + r1 * (ATMOSPHERE_VIEWPORT_W + 60) - 20;
          slot.y = camY - 10 + r2 * 90;
          slot.vx = -14 - Math.random() * 12;
          slot.vy = 18 + Math.random() * 14;
          slot.maxAge = 5.4 + Math.random() * 2.0;
          slot.size = 3;
          slot.color = Math.random() > 0.5 ? '#fb7185' : '#f43f5e';
          slot.secondaryColor = '#fecdd3';
          slot.alpha = 0.86;
        } else {
          slot.kind = 'pollen';
          slot.x = camX + r1 * ATMOSPHERE_VIEWPORT_W;
          slot.y = camY + 30 + r2 * (ATMOSPHERE_VIEWPORT_H - 60);
          slot.vx = -8 + (Math.random() - 0.5) * 14;
          slot.vy = 8 + Math.random() * 10;
          slot.maxAge = 4.8 + Math.random() * 2.0;
          slot.size = 2;
          slot.color = '#fef08a';
          slot.secondaryColor = '#fde047';
          slot.alpha = 0.72;
        }
        return true;
      }
    }
  }

  /**
   * Micro-polimento: emite poeira pixel-art adaptada ao tile ou salpico na água rasa.
   */
  public emitFootstep(
    footX: number,
    footY: number,
    tile: TileType,
    dir: 'up' | 'down' | 'left' | 'right' | 'UP' | 'DOWN' | 'LEFT' | 'RIGHT',
    isDashing: boolean
  ): void {
    if (this.reducedMotion) return;

    const isWater = tile === TileType.SHALLOW_WATER;
    const count = isWater ? (isDashing ? 3 : 2) : isDashing ? 2 : 1;

    let colA = '#d8f3dc';
    let colB = '#95d5b2';
    if (isWater) {
      colA = '#bce6ff';
      colB = '#ffffff';
    } else if (tile === TileType.BEACH_SAND) {
      colA = '#f3d5a5';
      colB = '#c9a66b';
    } else if (tile === TileType.SNOW || tile === TileType.FROST_GRASS) {
      colA = '#ffffff';
      colB = '#bae6fd';
    } else if (tile === TileType.VOLCANIC_ROCK || tile === TileType.DIRT_DARK) {
      colA = '#9ca3af';
      colB = '#f97316';
    } else if (tile === TileType.DIRT_PATH || tile === TileType.WOOD_BRIDGE) {
      colA = '#e6ccb2';
      colB = '#c89f72';
    } else if (tile === TileType.STONE_PATH || tile === TileType.COBBLESTONE) {
      colA = '#e2e8f0';
      colB = '#94a3b8';
    }

    const d = dir.toUpperCase();
    const backVx = d === 'RIGHT' ? -14 : d === 'LEFT' ? 14 : 0;
    const backVy = d === 'DOWN' ? -10 : d === 'UP' ? 10 : -4;

    for (let i = 0; i < count; i++) {
      const slot = this.acquireSlot('feedback');
      if (!slot) break;
      slot.active = true;
      slot.group = 'feedback';
      slot.kind = isWater ? 'water_splash' : 'foot_dust';
      slot.biome = this.currentBiome;
      slot.x = footX + (Math.random() - 0.5) * 10;
      slot.y = footY - 1;
      slot.vx = backVx + (Math.random() - 0.5) * (isWater ? 34 : 18);
      slot.vy = isWater ? -24 - Math.random() * 20 : backVy - 4 - Math.random() * 8;
      slot.gravity = isWater ? 130 : 0;
      slot.age = 0;
      slot.maxAge = isWater ? 0.34 : 0.32;
      slot.size = isDashing ? 3 : 2;
      slot.color = colA;
      slot.secondaryColor = colB;
      slot.alpha = 0.85;
      slot.exiting = false;
      slot.exitAge = 0;
      slot.exitDuration = 0.2;
      slot.phase = 0;
    }
  }

  /**
   * Micro-polimento: explosão discreta de estrelas pixel-art douradas ao concluir missões ou acender pedestais.
   */
  public emitGoldenStars(
    worldX: number,
    worldY: number,
    count = 12,
    accentColor = '#fde047'
  ): void {
    const safeCount = Math.min(count, this.activeBudget <= MAX_MOBILE_PARTICLES ? 8 : 14);
    for (let i = 0; i < safeCount; i++) {
      const slot = this.acquireSlot('feedback');
      if (!slot) break;
      const angle = (Math.PI * 2 * i) / safeCount + (Math.random() - 0.5) * 0.35;
      const speed = 26 + Math.random() * 34;
      slot.active = true;
      slot.group = 'feedback';
      slot.kind = 'golden_star';
      slot.biome = this.currentBiome;
      slot.x = worldX + (Math.random() - 0.5) * 12;
      slot.y = worldY - 8 + (Math.random() - 0.5) * 10;
      slot.vx = Math.cos(angle) * speed;
      slot.vy = Math.sin(angle) * speed - 18;
      slot.gravity = 24;
      slot.age = 0;
      slot.maxAge = 0.72 + Math.random() * 0.28;
      slot.size = i % 2 === 0 ? 3 : 2;
      slot.color = i % 3 === 0 ? accentColor : '#fde047';
      slot.secondaryColor = '#ffffff';
      slot.alpha = 1;
      slot.exiting = false;
      slot.exitAge = 0;
      slot.exitDuration = 0.2;
      slot.phase = Math.random() * Math.PI * 2;
    }
  }

  /**
   * Emite estrelas douradas e na cor do Campeão diretamente sobre o pedestal correspondente no Santuário.
   */
  public emitPedestalStars(championBiome: BiomeType): void {
    const spec = PEDESTAL_LIGHT_SPECS.find((p) => p.biome === championBiome);
    if (!spec) return;
    this.emitGoldenStars(spec.cx, spec.flameY, 14, spec.accentColor);
  }

  /**
   * Celebração regional de bioma: rajada de confetes pixel-art coloridos e estrelas douradas
   * usando estritamente o object pool pré-alocado (zero alocações).
   */
  public emitRegionalCelebrationBurst(
    worldX: number,
    worldY: number,
    colors: readonly string[] = ['#fde047', '#f43f5e', '#38bdf8', '#4ade80']
  ): void {
    if (this.reducedMotion) {
      this.emitGoldenStars(worldX, worldY, 6, colors[0] ?? '#fde047');
      return;
    }

    this.emitGoldenStars(worldX, worldY - 8, 12, colors[0] ?? '#fde047');

    const confettiCount = this.activeBudget <= MAX_MOBILE_PARTICLES ? 14 : 26;
    const paletteLen = Math.max(1, colors.length);
    for (let i = 0; i < confettiCount; i++) {
      const slot = this.acquireSlot('feedback');
      if (!slot) break;
      const spreadAngle = -Math.PI * 0.5 + (Math.random() - 0.5) * 2.15;
      const speed = 52 + Math.random() * 84;
      slot.active = true;
      slot.group = 'feedback';
      slot.kind = 'confetti';
      slot.biome = this.currentBiome;
      slot.x = worldX + (Math.random() - 0.5) * 24;
      slot.y = worldY - 12 + (Math.random() - 0.5) * 14;
      slot.vx = Math.cos(spreadAngle) * speed;
      slot.vy = Math.sin(spreadAngle) * speed - 20;
      slot.gravity = 92;
      slot.age = 0;
      slot.maxAge = 1.45 + Math.random() * 0.7;
      slot.size = i % 2 === 0 ? 3 : 2;
      slot.color = colors[i % paletteLen] ?? '#fde047';
      slot.secondaryColor = '#ffffff';
      slot.alpha = 0.96;
      slot.exiting = false;
      slot.exitAge = 0;
      slot.exitDuration = 0.25;
      slot.phase = Math.random() * Math.PI * 2;
    }
  }

  /**
   * Camada 4a: Renderiza feixes diagonais de Komorebi (Floresta de Bambu) e partículas pixel-art alinhadas à grelha.
   */
  public renderParticles(
    ctx: CanvasRenderingContext2D,
    camera: Camera,
    viewportW = ATMOSPHERE_VIEWPORT_W,
    viewportH = ATMOSPHERE_VIEWPORT_H
  ): void {
    ctx.save();
    ctx.imageSmoothingEnabled = false;

    // 1. Feixes de sol diagonais (komorebi) na Floresta de Bambu durante o dia/manhã/entardecer
    if (
      this.currentBiome === 'FLORESTA_DE_BAMBU' &&
      !this.reducedMotion &&
      this.cachedLighting.nightGlowFactor < 0.75
    ) {
      const rayStrength =
        (1 - this.cachedLighting.nightGlowFactor * 0.85) * this.biomeFadeIn * 0.065;
      if (rayStrength > 0.008) {
        const shift = ((camera.x * 0.12 + this.komorebiPhase * 10) % 240);
        ctx.fillStyle = `rgba(255, 250, 205, ${rayStrength.toFixed(3)})`;
        for (let r = 0; r < 3; r++) {
          const rx = Math.round(((r * 270 - shift + 960) % 960) - 100);
          ctx.beginPath();
          ctx.moveTo(rx, 0);
          ctx.lineTo(rx + 64, 0);
          ctx.lineTo(rx + 214, viewportH);
          ctx.lineTo(rx + 150, viewportH);
          ctx.closePath();
          ctx.fill();
        }
      }
    }

    // 2. Renderização de todas as partículas ativas (zero alocações, coordenadas arredondadas)
    for (let i = 0; i < this.pool.length; i++) {
      const p = this.pool[i];
      if (!p.active) continue;

      const sx = Math.round(p.x - camera.x);
      const sy = Math.round(p.y - camera.y);
      if (sx < -24 || sx > viewportW + 24 || sy < -24 || sy > viewportH + 24) {
        continue;
      }

      const lifeProg = p.maxAge > 0 ? p.age / p.maxAge : 1;
      let fade = 1;
      if (p.group === 'weather') {
        const fadeIn = Math.min(1, p.age / 0.45) * this.biomeFadeIn;
        const fadeOut = lifeProg > 0.78 ? Math.max(0, (1 - lifeProg) / 0.22) : 1;
        const borderExit = p.exiting ? Math.max(0, 1 - p.exitAge / p.exitDuration) : 1;
        fade = fadeIn * fadeOut * borderExit;
      } else {
        fade = Math.max(0, 1 - lifeProg);
      }

      const alpha = p.alpha * fade;
      if (alpha <= 0.03) continue;

      ctx.globalAlpha = alpha;

      switch (p.kind) {
        case 'sakura':
        case 'hibiscus': {
          // Pétala pixel-art 3×2 / 4×3
          ctx.fillStyle = p.color;
          ctx.fillRect(sx, sy, p.size + 1, p.size);
          ctx.fillStyle = p.secondaryColor;
          ctx.fillRect(sx, sy, 1, 1);
          break;
        }
        case 'bamboo_leaf': {
          // Folha estreita 4×2 com contorno sutil
          ctx.fillStyle = p.secondaryColor;
          ctx.fillRect(sx - 1, sy, p.size + 2, 2);
          ctx.fillStyle = p.color;
          ctx.fillRect(sx, sy, p.size + 1, 2);
          break;
        }
        case 'paper_lantern': {
          // Lanterna chōchin miniatura (3×4 px) + brilho central
          ctx.fillStyle = p.color;
          ctx.fillRect(sx, sy, 3, 4);
          ctx.fillStyle = p.secondaryColor;
          ctx.fillRect(sx + 1, sy + 1, 1, 2);
          break;
        }
        case 'mist': {
          // Névoa pixelada 4×2 suave sobre o lago
          ctx.fillStyle = p.color;
          ctx.fillRect(sx, sy, 4, 2);
          ctx.fillStyle = p.secondaryColor;
          ctx.fillRect(sx + 1, sy - 1, 2, 1);
          break;
        }
        case 'dragonfly': {
          // Libélula luminosa com bater de asas alternado
          const wingUp = Math.sin(this.clockSeconds * 22 + p.phase) > 0;
          ctx.fillStyle = p.color;
          ctx.fillRect(sx, sy, 3, 2);
          ctx.fillStyle = p.secondaryColor;
          ctx.fillRect(sx + 1, wingUp ? sy - 1 : sy + 2, 2, 1);
          break;
        }
        case 'seagull': {
          // Silhueta distante em V (4×2 px) com bater de asas calmo
          const flap = Math.sin(this.clockSeconds * 6.5 + p.phase) > 0;
          ctx.fillStyle = p.color;
          ctx.fillRect(sx + 1, sy + 1, 2, 1);
          ctx.fillRect(sx, flap ? sy : sy + 1, 1, 1);
          ctx.fillRect(sx + 3, flap ? sy : sy + 1, 1, 1);
          break;
        }
        case 'firefly': {
          // Pirilampo com pulso suave
          const pulse = 0.45 + 0.55 * ((Math.sin(this.clockSeconds * 4.5 + p.phase) + 1) * 0.5);
          ctx.globalAlpha = alpha * pulse;
          ctx.fillStyle = p.color;
          ctx.fillRect(sx, sy, p.size, p.size);
          if (p.size >= 2) {
            ctx.fillStyle = p.secondaryColor;
            ctx.fillRect(sx, sy, 1, 1);
          }
          break;
        }
        case 'ember':
        case 'festival_spark': {
          const flicker = 0.65 + 0.35 * Math.sin(this.clockSeconds * 11 + p.phase);
          ctx.globalAlpha = alpha * flicker;
          ctx.fillStyle = p.color;
          ctx.fillRect(sx, sy, p.size, p.size);
          if (p.size >= 3) {
            ctx.fillStyle = p.secondaryColor;
            ctx.fillRect(sx + 1, sy + 1, 1, 1);
          }
          break;
        }
        case 'golden_star': {
          // Estrela cruz pixel-art 16-bits
          ctx.fillStyle = p.color;
          ctx.fillRect(sx - 1, sy, 3, 1);
          ctx.fillRect(sx, sy - 1, 1, 3);
          ctx.fillStyle = p.secondaryColor;
          ctx.fillRect(sx, sy, 1, 1);
          break;
        }
        case 'confetti': {
          // Confete retangular pixel-art com efeito de rotação/folha
          const flip = Math.cos(this.clockSeconds * 11 + p.phase);
          const w = Math.abs(flip) > 0.35 ? p.size + 1 : p.size;
          const h = flip >= 0 ? p.size : Math.max(1, p.size - 1);
          ctx.fillStyle = p.color;
          ctx.fillRect(sx, sy, w, h);
          if (Math.abs(flip) > 0.8) {
            ctx.fillStyle = p.secondaryColor;
            ctx.fillRect(sx, sy, 1, 1);
          }
          break;
        }
        default: {
          // Flocos de neve, cinzas, pólen, espuma, poeira de passos e salpicos (2×2 a 4×4 px)
          ctx.fillStyle = p.color;
          ctx.fillRect(sx, sy, p.size, p.size);
          break;
        }
      }
    }

    ctx.restore();
  }

  /**
   * Camada 4b: Aplica a única camada global de iluminação Dia/Entardecer/Noite e desenha
   * os pontos de luz aditivos (`lighter`) em degraus pixel-art ao entardecer/noite.
   * Deve correr ANTES dos balões de NPC e tooltips de UI para preservar 100% de legibilidade.
   */
  public renderLightingAndLights(
    ctx: CanvasRenderingContext2D,
    camera: Camera,
    viewportW = ATMOSPHERE_VIEWPORT_W,
    viewportH = ATMOSPHERE_VIEWPORT_H,
    defeatedChampions: BiomeType[] = [],
    questFlags: AtmosphereQuestLightFlags = {}
  ): void {
    const light = this.cachedLighting;

    // 1. Única camada de tonalidade global (Manhã / Meio-Dia / Entardecer / Noite)
    if (light.overlayAlpha > 0.002) {
      ctx.save();
      ctx.fillStyle = light.overlayColor;
      ctx.fillRect(0, 0, viewportW, viewportH);
      ctx.restore();
    }

    // 2. Pontos de luz aditivos pixel-art durante o Entardecer e a Noite
    if (light.nightGlowFactor <= 0.04) return;

    const glow = light.nightGlowFactor;
    const pulseTime = this.reducedMotion ? 0 : this.clockSeconds;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.imageSmoothingEnabled = false;

    // A. Luzes fixas das lanternas da Praça, Cidade Tanooki, Campo de Lava e Tochas da Costa
    for (let i = 0; i < STATIC_NIGHT_LIGHTS.length; i++) {
      const src = STATIC_NIGHT_LIGHTS[i];
      const sx = Math.round(src.x - camera.x);
      const sy = Math.round(src.y - camera.y);
      if (
        sx < -src.radius - 20 ||
        sx > viewportW + src.radius + 20 ||
        sy < -src.radius - 20 ||
        sy > viewportH + src.radius + 20
      ) {
        continue;
      }
      const flicker = 0.88 + 0.12 * Math.sin(pulseTime * 5.2 + src.phase);
      this.drawSteppedPixelLight(ctx, sx, sy, src.radius, src.color, src.intensity * glow * flicker);
    }

    // B. Praça Central: Pedestais acesos do Santuário (na cor de cada Campeão derrotado) + Altar 7/7
    for (let i = 0; i < PEDESTAL_LIGHT_SPECS.length; i++) {
      const ped = PEDESTAL_LIGHT_SPECS[i];
      if (!defeatedChampions.includes(ped.biome)) continue;
      const sx = Math.round(ped.cx - camera.x);
      const sy = Math.round(ped.flameY - camera.y);
      if (sx < -80 || sx > viewportW + 80 || sy < -80 || sy > viewportH + 80) continue;
      const flicker = 0.9 + 0.1 * Math.sin(pulseTime * 4.2 + i);
      this.drawSteppedPixelLight(ctx, sx, sy, 48, ped.accentColor, 0.82 * glow * flicker);
    }

    if (defeatedChampions.length >= 7) {
      const ax = Math.round(HUB_CENTER_X - camera.x);
      const ay = Math.round(2020 - camera.y);
      if (ax > -120 && ax < viewportW + 120 && ay > -120 && ay < viewportH + 120) {
        this.drawSteppedPixelLight(ctx, ax, ay, 84, '#facc15', 0.9 * glow);
      }
    }

    // C. Bónus de iluminação noturna nas missões concluídas (Ramen / Neon / Alquimia / Baniana)
    if (questFlags.isRamenChefComplete) {
      const rx = Math.round(88 * 48 + 24 - camera.x);
      const ry = Math.round(52 * 48 - 18 - camera.y);
      if (rx > -90 && rx < viewportW + 90 && ry > -90 && ry < viewportH + 90) {
        this.drawSteppedPixelLight(ctx, rx, ry, 58, '#fb923c', 0.72 * glow);
      }
    }
    if (questFlags.isNeonArtisanComplete) {
      const nx = Math.round(97 * 48 + 24 - camera.x);
      const ny = Math.round(55 * 48 - 22 - camera.y);
      if (nx > -100 && nx < viewportW + 100 && ny > -100 && ny < viewportH + 100) {
        this.drawSteppedPixelLight(ctx, nx, ny, 64, '#38bdf8', 0.75 * glow);
      }
    }
    if (questFlags.isAlchemistComplete) {
      const kx = Math.round(105 * 48 + 24 - camera.x);
      const ky = Math.round(20 * 48 - 16 - camera.y);
      if (kx > -90 && kx < viewportW + 90 && ky > -90 && ky < viewportH + 90) {
        this.drawSteppedPixelLight(ctx, kx, ky, 54, '#22d3ee', 0.72 * glow);
      }
    }

    // D. Farol Costeiro da Costa Tropical + feixe rotativo pixel-art durante Entardecer e Noite
    const lx = Math.round(LIGHTHOUSE_DOME_X - camera.x);
    const ly = Math.round(LIGHTHOUSE_DOME_Y - camera.y);
    if (lx > -280 && lx < viewportW + 280 && ly > -280 && ly < viewportH + 280) {
      const beamStrength = glow * (questFlags.isSoraComplete ? 1.0 : 0.78);
      this.drawSteppedPixelLight(ctx, lx, ly, 76, '#fef08a', 0.92 * beamStrength);

      const angle = pulseTime * 0.65;
      const beamLen = 220;
      const endX = Math.round(lx + Math.cos(angle) * beamLen);
      const endY = Math.round(ly + Math.sin(angle) * (beamLen * 0.65));
      const perpX = Math.round(-Math.sin(angle) * 28);
      const perpY = Math.round(Math.cos(angle) * 22);

      ctx.globalAlpha = 0.14 * beamStrength;
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(endX - perpX, endY - perpY);
      ctx.lineTo(endX + perpX, endY + perpY);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }

  /**
   * Desenha um halo concêntrico em degraus pixel-art (sem desfoque suave genérico).
   */
  private drawSteppedPixelLight(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    radius: number,
    color: string,
    strength: number
  ): void {
    const rOuter = Math.round(radius);
    const rMid = Math.round(radius * 0.6);
    const rCore = Math.max(4, Math.round(radius * 0.25));

    ctx.fillStyle = color;

    ctx.globalAlpha = Math.min(0.45, 0.11 * strength);
    ctx.fillRect(cx - rOuter, cy - Math.round(rOuter * 0.65), rOuter * 2, Math.round(rOuter * 1.3));
    ctx.fillRect(cx - Math.round(rOuter * 0.65), cy - rOuter, Math.round(rOuter * 1.3), rOuter * 2);

    ctx.globalAlpha = Math.min(0.55, 0.17 * strength);
    ctx.fillRect(cx - rMid, cy - Math.round(rMid * 0.7), rMid * 2, Math.round(rMid * 1.4));

    ctx.globalAlpha = Math.min(0.7, 0.28 * strength);
    ctx.fillRect(cx - rCore, cy - rCore, rCore * 2, rCore * 2);
  }
}
