/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Camera, BiomeZone, TileType, NPC } from './types';
import { TileRenderer } from './tileRenderer';
import { CameraController, VisibleTileBounds } from './camera';
import { RenderPipeline, YSortableEntity, EntityHitbox } from './renderPipeline';
import { ChampionRenderer } from './championsSprites';
import { HubLandmarksManager } from './hubLandmarks';
import { BambooForestLandmarksManager } from './bambooForestLandmarks';
import { TanookiCityLandmarksManager } from './tanookiCityLandmarks';
import { SnowMountainLandmarksManager } from './snowMountainLandmarks';
import { LavaFieldLandmarksManager } from './lavaFieldLandmarks';
import { LotusLakeLandmarksManager } from './lotusLakeLandmarks';
import { ArcherBeachLandmarksManager } from './archerBeachLandmarks';
import { BeachAndPalaceLandmarksManager } from './beachAndPalaceLandmarks';
import {
  TeamLeadersAndCampsManager,
  TEAM_METADATA,
  computeTeamStandings,
} from './teamLeadersAndCamps';
import type { TeamStanding, TeamMetadata } from './teamLeadersAndCamps';
import {
  VillagerManager,
  ISLAND_VILLAGERS,
  SIDE_QUEST_TROPHY_POINTS,
  getVillagerById,
} from './islandVillagers';
import { InteractionManager } from './interactionManager';
export {
  BiomeZone,
  TileType,
  TileRenderer,
  CameraController,
  RenderPipeline,
  ChampionRenderer,
  HubLandmarksManager,
  BambooForestLandmarksManager,
  TanookiCityLandmarksManager,
  SnowMountainLandmarksManager,
  LavaFieldLandmarksManager,
  LotusLakeLandmarksManager,
  ArcherBeachLandmarksManager,
  BeachAndPalaceLandmarksManager,
  TeamLeadersAndCampsManager,
  TEAM_METADATA,
  computeTeamStandings,
  VillagerManager,
  ISLAND_VILLAGERS,
  SIDE_QUEST_TROPHY_POINTS,
  getVillagerById,
  InteractionManager,
};
export type { VisibleTileBounds, YSortableEntity, EntityHitbox, TeamStanding, TeamMetadata };

export interface ZoneBounds {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
}

export function zoneToLegacyBiome(zone: BiomeZone): string {
  switch (zone) {
    case BiomeZone.HUB_CENTRAL: return 'VILA';
    case BiomeZone.MONTANHA_NEVADA: return 'NEVE';
    case BiomeZone.CAMPO_LAVA: return 'LAVA';
    case BiomeZone.CIDADE_TANOOKI: return 'CIDADE_SKATE';
    case BiomeZone.PALACIO_SUBAQUATICO: return 'PALACIO_AGUA';
    case BiomeZone.BEACH_SUL: return 'DESERTO';
    case BiomeZone.LAGO_LOTUS: return 'LAGO_LOTUS';
    case BiomeZone.FLORESTA_BAMBU: return 'BAMBU';
    default: return 'VILA';
  }
}

export interface SceneryEntity {
  id: string;
  type: string;
  x: number; // world pixel X
  y: number; // world pixel Y
  baseY: number; // ground sorting Y
  sz: number;
  biome: string;
  isDecal?: boolean; // flat on ground (drawn in decals pass)
  extra?: any;
}

export interface KoiFish {
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  angle: number;
  speed: number;
  colorType: 'kohaku' | 'showa' | 'ogon';
  tailPhase: number;
}

export class MapManager {
  public readonly COLS = 120;
  public readonly ROWS = 90;
  public readonly TILE_SIZE = 48;

  public static readonly ZONE_BOUNDS: Record<BiomeZone, ZoneBounds> = {
    [BiomeZone.HUB_CENTRAL]: { xMin: 45, xMax: 75, yMin: 35, yMax: 55 },
    [BiomeZone.MONTANHA_NEVADA]: { xMin: 45, xMax: 75, yMin: 0, yMax: 34 },
    [BiomeZone.CAMPO_LAVA]: { xMin: 76, xMax: 119, yMin: 0, yMax: 40 },
    [BiomeZone.CIDADE_TANOOKI]: { xMin: 76, xMax: 119, yMin: 41, yMax: 75 },
    [BiomeZone.BEACH_SUL]: { xMin: 45, xMax: 88, yMin: 72, yMax: 89 },
    [BiomeZone.PALACIO_SUBAQUATICO]: { xMin: 89, xMax: 119, yMin: 72, yMax: 89 },
    [BiomeZone.LAGO_LOTUS]: { xMin: 0, xMax: 44, yMin: 45, yMax: 89 },
    [BiomeZone.FLORESTA_BAMBU]: { xMin: 0, xMax: 44, yMin: 0, yMax: 44 },
  };

  public mapaMatriz: number[][] = [];
  public cenarioObjetos: SceneryEntity[] = [];
  public koiFish: KoiFish[] = [];
  private sceneryHitboxGrid: Map<string, { x: number; y: number; width: number; height: number }[]> = new Map();
  private readonly hitboxCellSize = 96;

  // Performance caches: O(1) biome lookup, spatial buckets, terrain chunk cache & sprite caches
  private biomeGrid: BiomeZone[] = [];
  private legacyBiomeGrid: string[] = [];
  private readonly spatialBucketSize = 384; // 8 tiles
  private sceneryBuckets: Map<string, SceneryEntity[]> = new Map();
  private decalBuckets: Map<string, SceneryEntity[]> = new Map();
  private overheadBuckets: Map<string, SceneryEntity[]> = new Map();
  private sceneryPatinaCache: WeakMap<SceneryEntity, string> = new WeakMap();

  private readonly terrainChunkTiles = 10; // 480x480px por chunk
  private terrainChunkCache: Map<
    string,
    { canvas: OffscreenCanvas | HTMLCanvasElement; hasAnimatedTiles: boolean; lastFrame: number }
  > = new Map();
  private terrainFrameCounter = 0;

  private scenerySpriteCache: Map<
    string,
    { canvas: OffscreenCanvas | HTMLCanvasElement; anchorX: number; anchorY: number }
  > = new Map();
  private decalSpriteCache: Map<
    string,
    { canvas: OffscreenCanvas | HTMLCanvasElement; anchorX: number; anchorY: number }
  > = new Map();
  private overheadSpriteCache: Map<
    string,
    { canvas: OffscreenCanvas | HTMLCanvasElement; anchorX: number; anchorY: number }
  > = new Map();
  private oceanBgCache: { canvas: OffscreenCanvas | HTMLCanvasElement; w: number; h: number } | null = null;
  private waterfallMistCache: OffscreenCanvas | HTMLCanvasElement | null = null;
  private cornerGlowCache: Map<string, OffscreenCanvas | HTMLCanvasElement> = new Map();
  private isBakingScenerySprite = false;
  
  // Procedural canvas textures
  private texturas: {
    gramaClara: HTMLCanvasElement | null;
    gramaEscura: HTMLCanvasElement | null;
    areia: HTMLCanvasElement | null;
    agua: HTMLCanvasElement | null;
    ponte: HTMLCanvasElement | null;
    neve: HTMLCanvasElement | null;
    lava: HTMLCanvasElement | null;
    terra: HTMLCanvasElement | null;
    pedra: HTMLCanvasElement | null;
    palacioAgua: HTMLCanvasElement | null;
    cidadeSkate: HTMLCanvasElement | null;
    cobblestone: HTMLCanvasElement | null;
    lagoLotus: HTMLCanvasElement | null;
    deckMadeira: HTMLCanvasElement | null;
    frostGrass: HTMLCanvasElement | null;
    dirtDark: HTMLCanvasElement | null;
    volcanicRock: HTMLCanvasElement | null;
    bambooFloor: HTMLCanvasElement | null;
  } = {
    gramaClara: null,
    gramaEscura: null,
    areia: null,
    agua: null,
    ponte: null,
    neve: null,
    lava: null,
    terra: null,
    pedra: null,
    palacioAgua: null,
    cidadeSkate: null,
    cobblestone: null,
    lagoLotus: null,
    deckMadeira: null,
    frostGrass: null,
    dirtDark: null,
    volcanicRock: null,
    bambooFloor: null,
  };

  public readonly tileRenderer: TileRenderer;
  public readonly championRenderer: ChampionRenderer;
  public readonly hubLandmarks: HubLandmarksManager;
  public readonly bambooLandmarks: BambooForestLandmarksManager;
  public readonly tanookiLandmarks: TanookiCityLandmarksManager;
  public readonly snowLandmarks: SnowMountainLandmarksManager;
  public readonly lavaLandmarks: LavaFieldLandmarksManager;
  public readonly lotusLandmarks: LotusLakeLandmarksManager;
  public readonly archerBeachLandmarks: ArcherBeachLandmarksManager;
  public readonly beachLandmarks: BeachAndPalaceLandmarksManager;
  public readonly teamCamps: TeamLeadersAndCampsManager;
  public readonly villagerManager: VillagerManager;
  public readonly interactionManager: InteractionManager;

  constructor() {
    this.championRenderer = new ChampionRenderer();
    this.hubLandmarks = new HubLandmarksManager();
    this.bambooLandmarks = new BambooForestLandmarksManager();
    this.tanookiLandmarks = new TanookiCityLandmarksManager();
    this.snowLandmarks = new SnowMountainLandmarksManager();
    this.lavaLandmarks = new LavaFieldLandmarksManager();
    this.lotusLandmarks = new LotusLakeLandmarksManager();
    this.archerBeachLandmarks = new ArcherBeachLandmarksManager();
    this.beachLandmarks = new BeachAndPalaceLandmarksManager();
    this.teamCamps = new TeamLeadersAndCampsManager();
    this.villagerManager = new VillagerManager();
    this.interactionManager = new InteractionManager();
    this.tileRenderer = new TileRenderer(this.TILE_SIZE);
    this.tileRenderer.setTileLookup((gx, gy) => {
      if (gx < 0 || gx >= this.COLS || gy < 0 || gy >= this.ROWS || !this.mapaMatriz[gy]) {
        return TileType.DEEP_WATER;
      }
      const raw = this.mapaMatriz[gy][gx] as TileType;
      if (raw === TileType.DEEP_WATER && this.getLegacyBiomeAt(gx, gy) === 'LAVA') {
        return TileType.LAVA;
      }
      return raw;
    });
    this.gerarMundo();
  }

  public renderChampionHalos(
    ctx: CanvasRenderingContext2D,
    npcs: NPC[],
    camera: Camera,
    timeMs: number,
    defeatedChampions: string[],
    nearbyNpcName?: string | null
  ): void {
    for (let i = 0; i < npcs.length; i++) {
      const npc = npcs[i];
      if (!this.championRenderer.isChampionNpc(npc)) continue;
      this.championRenderer.renderArenaHalo(
        ctx,
        npc,
        camera,
        timeMs,
        defeatedChampions.includes(npc.biome),
        nearbyNpcName === npc.nome
      );
    }
  }

  /**
   * Identifica a zona radial de bioma de acordo com as especificações da Champion Island:
   * - HUB_CENTRAL: Centro da ilha (x: 45-75, y: 35-55) com a Praça Torii.
   * - MONTANHA_NEVADA: Norte (x: 45-75, y: 0-34).
   * - CAMPO_LAVA: Nordeste (x: 76-119, y: 0-40).
   * - CIDADE_TANOOKI: Este (x: 76-119, y: 41-75).
   * - PALACIO_SUBAQUATICO / BEACH_SUL: Sudeste/Sul (x: 60-119, y: 76-89).
   * - LAGO_LOTUS: Oeste (x: 0-44, y: 45-89).
   * - FLORESTA_BAMBU: Noroeste (x: 0-44, y: 0-44).
   */
  public getBiomeAt(tileX: number, tileY: number): BiomeZone {
    if (
      this.biomeGrid.length === this.COLS * this.ROWS &&
      tileX >= 0 &&
      tileX < this.COLS &&
      tileY >= 0 &&
      tileY < this.ROWS
    ) {
      return this.biomeGrid[tileY * this.COLS + tileX];
    }
    return this.computeBiomeAt(tileX, tileY);
  }

  private computeBiomeAt(tileX: number, tileY: number): BiomeZone {
    // 0. NPC and Champion Absolute Anchors (ensures zero displacement for key characters)
    if (tileX === 60 && tileY === 42) return BiomeZone.HUB_CENTRAL; // Totem Guia
    if (tileX === 22 && tileY === 22) return BiomeZone.FLORESTA_BAMBU; // Tengu
    if (tileX === 60 && tileY === 16) return BiomeZone.MONTANHA_NEVADA; // Fukuro
    if (tileX === 22 && tileY === 67) return BiomeZone.LAGO_LOTUS; // Yoichi
    if (tileX === 100 && tileY === 80) return BiomeZone.PALACIO_SUBAQUATICO; // Otohime
    if (tileX === 97 && tileY === 58) return BiomeZone.CIDADE_TANOOKI; // Tanuki
    if (tileX === 64 && tileY === 81) return BiomeZone.BEACH_SUL; // Kijimuna
    if (tileX === 97 && tileY === 20) return BiomeZone.CAMPO_LAVA; // Oni Supremo

    // Organic wavy trigonometric displacement (eliminates harsh straight box boundaries)
    const wobbleX = Math.sin(tileY * 0.22) * 2.8 + Math.cos(tileY * 0.45) * 1.5;
    const wobbleY = Math.sin(tileX * 0.22) * 2.8 + Math.cos(tileX * 0.45) * 1.5;
    const px = tileX + wobbleX;
    const py = tileY + wobbleY;

    // 1. HUB_CENTRAL: Centro da ilha (x: 45-75, y: 35-55) com a Praça Torii.
    if (px >= 46 && px <= 74 && py >= 36 && py <= 54) {
      return BiomeZone.HUB_CENTRAL;
    }
    // 2. MONTANHA_NEVADA: Norte (x: 45-75, y: 0-34).
    if (px >= 44 && px <= 76 && py < 36) {
      return BiomeZone.MONTANHA_NEVADA;
    }
    // 3. CAMPO_LAVA: Nordeste (x: 76-119, y: 0-40).
    if (px > 74 && py < 41) {
      return BiomeZone.CAMPO_LAVA;
    }
    // 4. CIDADE_TANOOKI: Este (x: 76-119, y: 41-75).
    if (px > 74 && py >= 41 && py <= 75) {
      return BiomeZone.CIDADE_TANOOKI;
    }
    // 5. BEACH_SUL (Praia Tropical x: 45-88) / PALACIO_SUBAQUATICO (Sudeste x: 89-119)
    if (py > 74 && px >= 46) {
      if (px < 88) {
        return BiomeZone.BEACH_SUL;
      }
      return BiomeZone.PALACIO_SUBAQUATICO;
    }
    // 6. LAGO_LOTUS: Oeste (x: 0-44, y: 45-89).
    if (px < 46 && py >= 45) {
      return BiomeZone.LAGO_LOTUS;
    }
    // 7. FLORESTA_BAMBU: Noroeste (x: 0-44, y: 0-44).
    if (px < 46 && py < 45) {
      return BiomeZone.FLORESTA_BAMBU;
    }
    // Fallback radial
    if (py < 36) return BiomeZone.MONTANHA_NEVADA;
    if (py > 74) return px < 88 ? BiomeZone.BEACH_SUL : BiomeZone.PALACIO_SUBAQUATICO;
    if (px < 46) return BiomeZone.FLORESTA_BAMBU;
    return BiomeZone.CIDADE_TANOOKI;
  }

  /**
   * Método de compatibilidade que retorna o identificador de bioma usado nos renderizadores legados
   */
  public getLegacyBiomeAt(tileX: number, tileY: number): string {
    if (
      this.legacyBiomeGrid.length === this.COLS * this.ROWS &&
      tileX >= 0 &&
      tileX < this.COLS &&
      tileY >= 0 &&
      tileY < this.ROWS
    ) {
      return this.legacyBiomeGrid[tileY * this.COLS + tileX];
    }
    return zoneToLegacyBiome(this.getBiomeAt(tileX, tileY));
  }

  public gerarMundo(): void {
    this.gerarTexturasPixelArt();

    this.mapaMatriz = [];
    this.cenarioObjetos = [];

    // Helper: distância perpendicular de um ponto (px, py) ao segmento de reta (x1,y1)->(x2,y2)
    const distToSegment = (px: number, py: number, x1: number, y1: number, x2: number, y2: number): number => {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const lenSq = dx * dx + dy * dy;
      if (lenSq === 0) return Math.hypot(px - x1, py - y1);
      const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
      return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
    };

    for (let r = 0; r < this.ROWS; r++) {
      const linha: number[] = [];
      for (let c = 0; c < this.COLS; c++) {
        const zone = this.getBiomeAt(c, r);

        // 1. Coordenadas Fixas dos NPCs, Campeões e Baús (nunca bloqueadas)
        const isNPCTile =
          (r === 42 && c === 60) || // Totem Guia (Hub Central)
          (r === 22 && c === 22) || // Tengu (Floresta Bambu)
          (r === 16 && c === 60) || // Fukuro (Montanha Nevada)
          (r === 67 && c === 22) || // Yoichi (Lago Lótus)
          (r === 80 && c === 100) || // Otohime (Palácio Subaquático Ryūgū-jō)
          (r === 58 && c === 97) || // Tanuki (Cidade Tanooki)
          (r === 81 && c === 64) || // Kijimuna (Praia Tropical)
          (r === 20 && c === 97);   // Oni Supremo (Campo de Lava)

        const isNearNPC =
          (Math.abs(r - 42) + Math.abs(c - 60) <= 3) ||
          (Math.abs(r - 22) + Math.abs(c - 22) <= 3) ||
          (Math.abs(r - 16) + Math.abs(c - 60) <= 3) ||
          (Math.abs(r - 67) + Math.abs(c - 22) <= 3) ||
          (Math.abs(r - 80) + Math.abs(c - 100) <= 3) ||
          (Math.abs(r - 58) + Math.abs(c - 97) <= 3) ||
          (Math.abs(r - 81) + Math.abs(c - 64) <= 3) ||
          (Math.abs(r - 20) + Math.abs(c - 97) <= 3) ||
          (Math.abs(r - 24) + Math.abs(c - 54) <= 2) ||
          (Math.abs(r - 16) + Math.abs(c - 46) <= 2) ||
          (Math.abs(r - 20) + Math.abs(c - 66) <= 3) ||
          (c >= 17 && c <= 22 && r >= 43 && r <= 46) || // Mestre Kenji + Alvos da Praia do Arqueiro
          (c >= 11 && c <= 14 && r >= 52 && r <= 55) || // Construtor Takumi + Estaleiro Naval
          (c === 24 && r === 60) ||                     // Mergulhadora Shiori (rochas costeiras junto à água)
          (c === 65 && r === 78) ||                     // Corredor Kaito (Pórtico da Maratona)
          (c >= 79 && c <= 81 && r >= 77 && r <= 78) ||  // Baniana Sagrada & Botânica Hana
          (c >= 89 && c <= 90 && r >= 77 && r <= 78) ||  // Tamborileiro Ren & Grande Tambor Taiko
          (c >= 84 && c <= 85 && r >= 83 && r <= 85);    // Faroleiro Sora & Farol Costeiro

        const isNearChest =
          (Math.abs(r - 20) + Math.abs(c - 32) <= 1) ||
          (Math.abs(r - 10) + Math.abs(c - 65) <= 1) ||
          (Math.abs(r - 72) + Math.abs(c - 15) <= 1) ||
          (Math.abs(r - 52) + Math.abs(c - 88) <= 1) ||
          (Math.abs(r - 16) + Math.abs(c - 108) <= 1) ||
          (Math.abs(r - 80) + Math.abs(c - 88) <= 1);

        // 2. Silhueta Orgânica da Ilha e Oceano (Centro 60, 45 + múltiplas frequências)
        const normX = c - 60;
        const normY = (r - 45) * 1.33333333; // Proporção 120:90
        const distCenter = Math.hypot(normX, normY);
        const angle = Math.atan2(normY, normX);

        const coastWobble =
          Math.sin(angle * 3) * 4.5 +
          Math.cos(angle * 5) * 3.0 +
          Math.sin(angle * 7 + 0.9) * 1.8 +
          Math.cos(angle * 2 - 0.4) * 3.6;

        // Expansão suave no quadrante Sul para acomodar o Palácio Subaquático e a ampla Praia Sul
        const southFactor = r > 45 ? Math.sin(((r - 45) / 45) * Math.PI) * 5.4 : 0;
        // Expansão orgânica da península Noroeste para abrigar o Dojo do Tengu em (16, 12) em terra firme
        const nwDist = Math.hypot(c - 16.5, (r - 13.5) * 1.25);
        const nwPeninsulaFactor = Math.exp(-(nwDist * nwDist) / 310) * 31.5;
        // Expansão suave do pico Norte para abrigar o Paredão de Escalada do Fukuro em (60, 6)
        const northDist = Math.hypot(c - 60, (r - 7.5) * 1.1);
        const northPeakFactor = Math.exp(-(northDist * northDist) / 220) * 17.5;
        // Expansão orgânica do promontório vulcânico Nordeste para assentar o Vulcão Ativo em (108, 8)
        const neDist = Math.hypot(c - 107.5, (r - 9.5) * 1.15);
        const neVolcanoFactor = Math.exp(-(neDist * neDist) / 270) * 32.0;
        // Expansão suave do quadrante Sudoeste para abrigar o Kyūdōjō (16, 66), lago interior e baú (15, 72)
        const swDist = Math.hypot(c - 19.5, (r - 67.5) * 1.15);
        const swLakeFactor = Math.exp(-(swDist * swDist) / 290) * 24.0;
        // Expansão ampla da Praia Tropical Sul (abrigando a Pista de Maratona dos Kijimuna em 64, 81 até 78, 81)
        const southBeachDist = Math.hypot(c - 72, (r - 78) * 1.15);
        const southBeachFactor = Math.exp(-(southBeachDist * southBeachDist) / 260) * 18.5;
        // Expansão costeira Sudeste ligando a praia arenosa até o início do Cais de Coral (x ~ 93-95, y ~ 80)
        const seShoreDist = Math.hypot(c - 89, (r - 79) * 1.2);
        const seShoreFactor = Math.exp(-(seShoreDist * seShoreDist) / 95) * 11.5;
        // Expansão costeira da Praia do Arqueiro na enseada oeste (abrigando Kenji 18,44 e estaleiro do Takumi 12,54)
        const archerCoveDist = Math.hypot((c - 15.5) * 0.9, (r - 50.0) * 1.15);
        const archerCoveFactor = Math.exp(-(archerCoveDist * archerCoveDist) / 145) * 17.5;
        const islandRadius = 44.5 + southFactor + nwPeninsulaFactor + northPeakFactor + neVolcanoFactor + swLakeFactor + southBeachFactor + seShoreFactor + archerCoveFactor + coastWobble;

        const isMapRim = r <= 1 || r >= this.ROWS - 2 || c <= 1 || c >= this.COLS - 2;
        const isDeepOcean = isMapRim || distCenter > islandRadius + 2.8;
        // Enseada rasa junto ao estaleiro de Takumi (x: 6..10, y: 51..56) para o lançamento do barco wasen
        const isArcherCoveWater = !isMapRim && c >= 6 && c <= 10 && r >= 51 && r <= 56;
        // Faixa de 2 a 3 tiles de água rasa contornando toda a ilha
        const isShallowWater = isArcherCoveWater || (!isDeepOcean && distCenter > islandRadius + 0.2);
        // Margem de areia da praia contornando toda a ilha, ampla na Praia Tropical Sul e na Praia do Arqueiro (Oeste)
        const isArcherBeachSand =
          (c >= 15 && c <= 22 && r >= 42 && r <= 47) ||
          (c >= 11 && c <= 16 && r >= 48 && r <= 55);
        const beachWidth = r >= 65 && c >= 50 ? 11.5 : (r >= 68 ? 6.0 : 2.8);
        const isBeachSand =
          !isDeepOcean && !isShallowWater && (isArcherBeachSand || distCenter > islandRadius - beachWidth);

        // 3. Rede de Estradas Principais e Praça Central (Hub Radial)
        // Praça circular pavimentada no centro do HUB_CENTRAL (x: 55-65, y: 40-50)
        const distPlaza = Math.hypot(c - 60, r - 45);
        const isCircularPlaza = distPlaza <= 5.6;

        // 7 Avenidas principais com 3 tiles de largura ligando o Hub ao coração de cada bioma:
        const roadHalfWidth = 1.25;
        const isRoadNorth = c >= 59 && c <= 61 && r >= 10 && r <= 40; // Fukuro (Montanha Nevada) até o Acampamento Base (60, 10)
        const isRoadSouth = c >= 59 && c <= 61 && r >= 49 && r <= 81; // Eixo Sul até a entrada da Praia Tropical
        const isRoadSouthShore = r >= 79 && r <= 81 && c >= 60 && c <= 94; // Liga Kijimuna (64,81) -> Baú (88,80) -> Cais de Coral (94,80)
        const isRoadEast = distToSegment(c, r, 65, 45, 97, 58) <= roadHalfWidth; // Tanuki (Cidade Tanooki)
        const isRoadTanookiSouth = c >= 95 && c <= 97 && r >= 61 && r <= 75; // Avenida sul com ponte sobre o canal desviado
        const isRoadNE = distToSegment(c, r, 63, 42, 97, 20) <= roadHalfWidth; // Oni Supremo (Campo de Lava)
        const isRoadLavaArena = c >= 89 && c <= 92 && r >= 15 && r <= 20; // Entrada Oeste do Estádio de Rugby
        const isRoadLavaEastTrail =
          (r >= 19 && r <= 21 && c >= 97 && c <= 108) ||
          (c >= 107 && c <= 109 && r >= 16 && r <= 20); // Trilha leste pela Ponte de Obsidiana até ao baú (108, 16)
        const isRoadNW = distToSegment(c, r, 56, 42, 22, 22) <= roadHalfWidth; // Tengu (Floresta de Bambu)
        const isRoadNWDojo = distToSegment(c, r, 22, 22, 16, 17) <= roadHalfWidth; // Avenida norte até o Pátio do Dojo (16, 12)
        const isRoadSW = distToSegment(c, r, 56, 47, 25, 60) <= roadHalfWidth; // Aproximação ao Lago Lótus (margem NE)
        const isLotusWestBankTrail = c >= 15 && c <= 16 && r >= 65 && r <= 72; // Liga Kyūdōjō (16, 66) ao Baú (15, 72) e ponte sul
        const isArcherBeachTrail =
          distToSegment(c, r, 17, 46, 14, 53) <= 1.05 ||
          (c >= 14 && c <= 16 && r >= 53 && r <= 65); // Liga Praia do Arqueiro (Kenji -> Takumi) ao Kyūdōjō sobre o canal oeste

        const isRoad =
          isCircularPlaza ||
          isRoadNorth ||
          isRoadSouth ||
          isRoadSouthShore ||
          isRoadEast ||
          isRoadTanookiSouth ||
          isRoadNE ||
          isRoadLavaArena ||
          isRoadLavaEastTrail ||
          isRoadNW ||
          isRoadNWDojo ||
          isRoadSW ||
          isLotusWestBankTrail ||
          isArcherBeachTrail;

        // 4. Lago Lótus Cristalino (SHALLOW_WATER), Ilhotas, Cais Kyūdōjō e Pontes Yatsuhashi
        const isYoichiIsland = r >= 66 && r <= 68 && c >= 21 && c <= 23;
        const isKyudojoPlatform = c >= 15 && c <= 17 && r >= 64 && r <= 67;
        const isLotusIslet =
          (r >= 61 && r <= 62 && c >= 24 && c <= 25) ||
          (r >= 70 && r <= 71 && c >= 18 && c <= 19);
        const isYatsuhashiBridge =
          (r >= 61 && r <= 62 && c >= 22 && c <= 29) ||
          (c >= 24 && c <= 25 && r >= 62 && r <= 65) ||
          (r >= 65 && r <= 66 && c >= 22 && c <= 25) ||
          (c >= 21 && c <= 22 && r >= 68 && r <= 71) ||
          (r >= 70 && r <= 71 && c >= 16 && c <= 22);

        const lakeNormX = (c - 23.5) / 6.8;
        const lakeNormY = (r - 66.0) / 7.2;
        const lakeWobble = Math.sin(c * 0.65 + r * 0.45) * 0.08 + Math.cos(r * 0.7 - c * 0.3) * 0.06;
        const isLagoLotusCrystalWater =
          r >= 58 &&
          r <= 74 &&
          c >= 16 &&
          c <= 31 &&
          Math.hypot(lakeNormX, lakeNormY) + lakeWobble <= 1.0 &&
          !isYoichiIsland &&
          !isKyudojoPlatform &&
          !isLotusIslet &&
          !isYatsuhashiBridge &&
          !isRoadSW;

        // Laguna rasa cristalina turquesa ao redor do Cais de Coral e Portal Ryūgū-jō (x: 95..105, y: 76..84)
        const isRyuguCoralLagoon =
          r >= 76 && r <= 84 && c >= 95 && c <= 105 && isDeepOcean && !isMapRim;

        // 5. Rios Interiores Sinuosos separando as regiões (com desvio do canal sul abaixo da praça 96, 56)
        const rNoise = Math.sin(r * 0.28) * 1.6;
        const cNoise = Math.sin(c * 0.28) * 1.6;
        const isRiverWest = Math.abs(c - (44 + rNoise)) < 1.0 && r > 6 && r < 84;
        const isRiverEast = Math.abs(c - (76 + rNoise)) < 1.0 && r > 6 && r < 76;
        const isRiverNorth = Math.abs(r - (35 + cNoise)) < 1.0 && c > 6 && c < 114;
        const isUpperSnowCrevasse = r === 22 && c >= 51 && c <= 69;
        const eastCanalDetour = c > 72 ? Math.min(1, (c - 72) / 10) * 12.5 : 0;
        const isRiverSouth = Math.abs(r - (56 + eastCanalDetour + cNoise)) < 1.0 && c > 6 && c < 114;

        let isRiver =
          isRiverWest || isRiverEast || isRiverNorth || isUpperSnowCrevasse || isRiverSouth;

        // Pontes automáticas de madeira (WOOD_BRIDGE) exceto no Campo de Lava e nas pontes Yatsuhashi do Lago de Lótus
        let isBridge = false;
        const isObsidianCrossing =
          zone === BiomeZone.CAMPO_LAVA ||
          (c >= 75 && c <= 78 && r >= 31 && r <= 36);
        if (isRoad && (isRiver || isShallowWater)) {
          if (!isObsidianCrossing) {
            isBridge = true;
          }
          isRiver = false;
        }

        // 6. Montanhas Naturais & Fissuras Vulcânicas do Campo de Lava
        let isMontanha = false;
        let isLava = false;

        if (zone === BiomeZone.MONTANHA_NEVADA && r < 24 && !isRoad && !isNearNPC) {
          const distPeak = Math.hypot(c - 60, r - 8);
          const noise = Math.sin(r * 0.75) * Math.cos(c * 0.75) * 2.2;
          // Mantém o anfiteatro central (55-65, 4-16) aberto para o Paredão Sagrado (60, 6) e Acampamento Base
          if (distPeak + noise < 11.5 && Math.abs(c - 60) > 6 && r >= 6) {
            isMontanha = true;
          }
        }
        if (zone === BiomeZone.CAMPO_LAVA) {
          // Fissura de magma sul-norte atravessada pela Ponte de Obsidiana em (87, 26)
          const fissureSouthWobble = r >= 24 && r <= 29 ? 0 : Math.sin(r * 0.35) * 0.85;
          const isLavaFissureSouth =
            r >= 22 && r <= 34 && Math.abs(c - (87 + fissureSouthWobble)) < 0.95;

          // Fissura de magma leste atravessada pela Ponte de Obsidiana em (104, 20)
          const fissureEastWobble = r >= 18 && r <= 22 ? 0 : Math.sin(r * 0.4) * 0.75;
          const isLavaFissureEast =
            r >= 13 && r <= 27 && Math.abs(c - (104 + fissureEastWobble)) < 0.95;

          if ((isLavaFissureSouth || isLavaFissureEast) && !isRoad && !isNearNPC && !isNearChest) {
            isLava = true;
          }
        }
        if (c <= 4 && r >= 30 && r <= 60 && !isRoad && !isNearNPC && !isDeepOcean && !isShallowWater) {
          isMontanha = true;
        }

        // Proteção absoluta para NPCs e Baús
        if (isNearNPC || isNearChest) {
          isRiver = false;
          isMontanha = false;
          isLava = false;
        }

        // 7. Transições Naturais de 4 a 6 Tiles entre Biomas (com deslocamento senoide ondulado)
        const wobbleX = Math.sin(r * 0.22) * 2.8 + Math.cos(r * 0.45) * 1.5;
        const wobbleY = Math.sin(c * 0.22) * 2.8 + Math.cos(c * 0.45) * 1.5;
        const px = c + wobbleX;
        const py = r + wobbleY;

        // Solo natural do tile com faixas de transição de 4-6 tiles
        let groundTile: TileType = TileType.GRASS;

        if (zone === BiomeZone.MONTANHA_NEVADA) {
          // Norte: GRASS -> FROST_GRASS (faixa de ~5 tiles) -> SNOW
          const depthNorth = 36 - py;
          if (depthNorth <= 5.5) {
            groundTile = TileType.FROST_GRASS;
          } else {
            groundTile = TileType.SNOW;
          }
        } else if (zone === BiomeZone.CAMPO_LAVA) {
          // Nordeste: GRASS -> DIRT_DARK (faixa de ~5 tiles) -> VOLCANIC_ROCK
          const depthNE = Math.min(px - 74, 41 - py);
          if (depthNE <= 5.5) {
            groundTile = TileType.DIRT_DARK;
          } else {
            groundTile = TileType.VOLCANIC_ROCK;
          }
        } else if (zone === BiomeZone.FLORESTA_BAMBU) {
          // Noroeste: GRASS -> transição orgânica -> BAMBOO_FLOOR
          const depthNW = Math.min(46 - px, 45 - py);
          if (depthNW <= 4.5) {
            groundTile = TileType.GRASS;
          } else {
            groundTile = TileType.BAMBOO_FLOOR;
          }
        } else if (zone === BiomeZone.CIDADE_TANOOKI) {
          // Este: GRASS -> transição ondulada -> COBBLESTONE
          const depthEast = Math.min(px - 74, py - 41, 75 - py);
          if (depthEast <= 4.5) {
            groundTile = TileType.GRASS;
          } else {
            groundTile = TileType.COBBLESTONE;
          }
        } else if (zone === BiomeZone.HUB_CENTRAL) {
          // Bordas do Hub Central próximas ao Norte ou Nordeste recebem um toque sutil de transição
          if (py < 38.5 && px >= 46 && px <= 74) {
            groundTile = TileType.FROST_GRASS;
          } else {
            groundTile = TileType.GRASS;
          }
        }

        // Tipo de pavimento da estrada: STONE_PATH no Hub, Cidade Tanooki e Palácio; DIRT_PATH nos biomas naturais
        const useStoneRoad =
          isCircularPlaza ||
          zone === BiomeZone.HUB_CENTRAL ||
          zone === BiomeZone.CIDADE_TANOOKI ||
          zone === BiomeZone.PALACIO_SUBAQUATICO ||
          isYoichiIsland;

        // Resolução final do TileType na grelha
        if (isDeepOcean && !isRyuguCoralLagoon) {
          linha.push(TileType.DEEP_WATER);
        } else if (isBridge) {
          linha.push(TileType.WOOD_BRIDGE);
        } else if (isShallowWater || isRyuguCoralLagoon || (isLagoLotusCrystalWater && !isNearNPC && !isNearChest)) {
          linha.push(TileType.SHALLOW_WATER);
        } else if (isMontanha) {
          linha.push(TileType.MOUNTAIN_WALL);
        } else if (isYatsuhashiBridge || isKyudojoPlatform || isLotusIslet) {
          linha.push(TileType.GRASS);
        } else if ((isRoad || isYoichiIsland) && !isBeachSand) {
          linha.push(useStoneRoad ? TileType.STONE_PATH : TileType.DIRT_PATH);
        } else if (isRoad && isBeachSand && zone !== BiomeZone.PALACIO_SUBAQUATICO && c < 62) {
          linha.push(TileType.DIRT_PATH);
        } else if (isLava) {
          linha.push(TileType.LAVA);
        } else if (isRiver) {
          linha.push(TileType.DEEP_WATER);
        } else if (isBeachSand) {
          linha.push(TileType.BEACH_SAND);
        } else {
          linha.push(groundTile);
        }
      }
      this.mapaMatriz.push(linha);
    }

    // Populate scenery objects, biome landmarks, and sports installations
    this.bambooLandmarks.populateFromWorld(
      this.COLS,
      this.ROWS,
      (gx, gy) => {
        const t = this.mapaMatriz[gy]?.[gx];
        return t === TileType.BAMBOO_FLOOR || t === TileType.GRASS;
      },
      (gx, gy) => {
        const t = this.mapaMatriz[gy]?.[gx];
        return t === TileType.DIRT_PATH || t === TileType.STONE_PATH || t === TileType.WOOD_BRIDGE;
      }
    );
    this.snowLandmarks.populateFromWorld(
      this.COLS,
      this.ROWS,
      (gx, gy) => {
        const t = this.mapaMatriz[gy]?.[gx];
        return t === TileType.SNOW || t === TileType.FROST_GRASS;
      },
      (gx, gy) => {
        const t = this.mapaMatriz[gy]?.[gx];
        return t === TileType.DIRT_PATH || t === TileType.STONE_PATH || t === TileType.WOOD_BRIDGE;
      }
    );
    this.lavaLandmarks.populateFromWorld(
      this.COLS,
      this.ROWS,
      (gx, gy) => {
        const t = this.mapaMatriz[gy]?.[gx];
        return t === TileType.VOLCANIC_ROCK || t === TileType.DIRT_DARK;
      },
      (gx, gy) => {
        const t = this.mapaMatriz[gy]?.[gx];
        return t === TileType.DIRT_PATH || t === TileType.STONE_PATH || t === TileType.WOOD_BRIDGE;
      }
    );
    this.lotusLandmarks.populateFromWorld(
      this.COLS,
      this.ROWS,
      (gx, gy) =>
        gx >= 16 &&
        gx <= 31 &&
        gy >= 58 &&
        gy <= 74 &&
        this.mapaMatriz[gy]?.[gx] === TileType.SHALLOW_WATER,
      (gx, gy) => this.mapaMatriz[gy]?.[gx] === TileType.GRASS,
      (gx, gy) => {
        const t = this.mapaMatriz[gy]?.[gx];
        return t === TileType.DIRT_PATH || t === TileType.STONE_PATH || t === TileType.WOOD_BRIDGE;
      }
    );
    this.beachLandmarks.populateFromWorld(
      this.COLS,
      this.ROWS,
      (gx, gy) => this.mapaMatriz[gy]?.[gx] === TileType.BEACH_SAND,
      (gx, gy) => {
        const t = this.mapaMatriz[gy]?.[gx];
        return t === TileType.SHALLOW_WATER || t === TileType.DEEP_WATER;
      },
      (gx, gy) => {
        const t = this.mapaMatriz[gy]?.[gx];
        return t === TileType.DIRT_PATH || t === TileType.STONE_PATH || t === TileType.WOOD_BRIDGE;
      }
    );
    this.popularCenarioObjetos();
    this.construirIndiceBiomeLookup();
    this.construirIndiceColisaoCenario();
    this.construirIndicesEspaciaisCenario();
    this.inicializarKoiFish();
  }

  private createScratchCanvas(w: number, h: number): {
    canvas: OffscreenCanvas | HTMLCanvasElement;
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

  private construirIndiceBiomeLookup(): void {
    const total = this.COLS * this.ROWS;
    this.biomeGrid = new Array(total);
    this.legacyBiomeGrid = new Array(total);
    for (let r = 0; r < this.ROWS; r++) {
      for (let c = 0; c < this.COLS; c++) {
        const idx = r * this.COLS + c;
        const zone = this.computeBiomeAt(c, r);
        this.biomeGrid[idx] = zone;
        this.legacyBiomeGrid[idx] = zoneToLegacyBiome(zone);
      }
    }
    this.terrainChunkCache.clear();
  }

  private construirIndicesEspaciaisCenario(): void {
    this.sceneryBuckets.clear();
    this.decalBuckets.clear();
    this.overheadBuckets.clear();
    this.sceneryPatinaCache = new WeakMap();

    const addBucket = (map: Map<string, SceneryEntity[]>, obj: SceneryEntity) => {
      const bc = Math.floor(obj.x / this.spatialBucketSize);
      const br = Math.floor(obj.y / this.spatialBucketSize);
      const key = `${bc},${br}`;
      let arr = map.get(key);
      if (!arr) {
        arr = [];
        map.set(key, arr);
      }
      arr.push(obj);
    };

    for (let i = 0; i < this.cenarioObjetos.length; i++) {
      const obj = this.cenarioObjetos[i];
      if (obj.isDecal) {
        addBucket(this.decalBuckets, obj);
        continue;
      }

      addBucket(this.sceneryBuckets, obj);
      if (obj.type === 'torii' || obj.type === 'cerejeira') {
        addBucket(this.overheadBuckets, obj);
      }

      // Pré-calcula se há transição de bioma próxima (evita 25 buscas/frame por objeto)
      const tileR = Math.floor((obj.y + (obj.sz ? obj.sz * 0.7 : 24)) / 48);
      const tileC = Math.floor((obj.x + (obj.sz ? obj.sz * 0.5 : 24)) / 48);
      if (tileR >= 0 && tileR < this.ROWS && tileC >= 0 && tileC < this.COLS) {
        const currentBiome = this.getLegacyBiomeAt(tileC, tileR);
        let neighborBiome: string | null = null;
        let neighborDist = 999;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            if (dr === 0 && dc === 0) continue;
            const nr = tileR + dr;
            const nc = tileC + dc;
            if (nr < 0 || nr >= this.ROWS || nc < 0 || nc >= this.COLS) continue;
            const nb = this.getLegacyBiomeAt(nc, nr);
            if (nb !== currentBiome) {
              const dist = Math.abs(dr) + Math.abs(dc);
              if (dist < neighborDist) {
                neighborDist = dist;
                neighborBiome = nb;
              }
            }
          }
        }
        this.sceneryPatinaCache.set(obj, neighborBiome ? `${neighborBiome}_${neighborDist === 1 ? '1' : '2'}` : 'NONE');
      } else {
        this.sceneryPatinaCache.set(obj, 'NONE');
      }
    }
  }

  private popularCenarioObjetos(): void {
    const sz = this.TILE_SIZE;

    // 1. Hand-placed iconic Champion tournament installations
    // (Tengu na Floresta de Bambu é atendido pelo bambooForestLandmarks.ts)
    // (Fukuro na Montanha Nevada é atendido integralmente pelo snowMountainLandmarks.ts)
    // (Yoichi no Lago de Lótus é atendido integralmente pelo lotusLakeLandmarks.ts)
    // (Tanuki na Cidade Tanooki é atendido integralmente pelo tanookiCityLandmarks.ts)
    // (Oni Supremo no Campo de Lava é atendido integralmente pelo lavaFieldLandmarks.ts)
    // (Kijimuna e Otohime na Praia Tropical e Ryūgū-jō são atendidos por beachAndPalaceLandmarks.ts)

    // 2. Iconic Shinto Torii Gates marking regional borders
    this.cenarioObjetos.push({
      id: 'torii_norte',
      type: 'torii',
      x: 60 * sz,
      y: 35 * sz,
      baseY: 35 * sz + sz - 4,
      sz,
      biome: 'VILA',
    });
    this.cenarioObjetos.push({
      id: 'torii_sul',
      type: 'torii',
      x: 60 * sz,
      y: 56 * sz,
      baseY: 56 * sz + sz - 4,
      sz,
      biome: 'VILA',
    });
    this.cenarioObjetos.push({
      id: 'torii_leste',
      type: 'torii',
      x: 76 * sz,
      y: 45 * sz,
      baseY: 45 * sz + sz - 4,
      sz,
      biome: 'VILA',
    });
    this.cenarioObjetos.push({
      id: 'torii_oeste',
      type: 'torii',
      x: 44 * sz,
      y: 45 * sz,
      baseY: 45 * sz + sz - 4,
      sz,
      biome: 'VILA',
    });

    // Traditional Japanese Minka Houses framing Central Village Square (outside 55-65 monument zone)
    this.cenarioObjetos.push({
      id: 'casa_minka_vila_nw',
      type: 'casa_minka',
      x: 54 * sz,
      y: 40 * sz,
      baseY: 40 * sz + sz - 4,
      sz,
      biome: 'VILA',
    });
    this.cenarioObjetos.push({
      id: 'casa_minka_vila_ne',
      type: 'casa_minka',
      x: 66 * sz,
      y: 40 * sz,
      baseY: 40 * sz + sz - 4,
      sz,
      biome: 'VILA',
    });
    this.cenarioObjetos.push({
      id: 'casa_minka_vila_sw',
      type: 'casa_minka',
      x: 54 * sz,
      y: 48 * sz,
      baseY: 48 * sz + sz - 4,
      sz,
      biome: 'VILA',
    });
    this.cenarioObjetos.push({
      id: 'casa_minka_vila_se',
      type: 'casa_minka',
      x: 66 * sz,
      y: 48 * sz,
      baseY: 48 * sz + sz - 4,
      sz,
      biome: 'VILA',
    });

    // 3. Procedural world scenery with artistic clustering, visual rhythm, and natural groupings
    for (let r = 0; r < this.ROWS; r++) {
      for (let c = 0; c < this.COLS; c++) {
        const tile = this.mapaMatriz[r][c];
        const biome = this.getLegacyBiomeAt(c, r);

        // 3. Water / Terrestrial ground filtering
        if (tile === TileType.DEEP_WATER || tile === TileType.SHALLOW_WATER) {
          continue;
        }

        // Only place terrestrial scenery objects on walkable natural/urban ground tiles
        const isTerrestrialGround =
          tile === TileType.GRASS ||
          tile === TileType.FROST_GRASS ||
          tile === TileType.SNOW ||
          tile === TileType.DIRT_DARK ||
          tile === TileType.VOLCANIC_ROCK ||
          tile === TileType.BAMBOO_FLOOR ||
          tile === TileType.COBBLESTONE ||
          tile === TileType.BEACH_SAND;

        if (!isTerrestrialGround) continue;

        // Skip proximity to NPCs (3 tiles minimum) to keep interaction zones 100% clean and readable
        const isNearNPC = 
          (Math.abs(r - 42) + Math.abs(c - 60) <= 3) || // Totem Guia
          (Math.abs(r - 22) + Math.abs(c - 22) <= 3) || // Tengu
          (Math.abs(r - 16) + Math.abs(c - 60) <= 3) || // Fukuro
          (Math.abs(r - 67) + Math.abs(c - 22) <= 3) || // Yoichi
          (Math.abs(r - 80) + Math.abs(c - 100) <= 3) || // Otohime
          (Math.abs(r - 58) + Math.abs(c - 97) <= 3) || // Tanuki
          (Math.abs(r - 81) + Math.abs(c - 64) <= 3) || // Kijimuna
          (Math.abs(r - 20) + Math.abs(c - 97) <= 3) || // Oni
          (c >= 80 && c <= 86 && r >= 25 && r <= 30) || // Homura + Forja Vulcânica
          (c >= 93 && c <= 100 && r >= 24 && r <= 29) || // Treinador Goro + Campo Tático de Treino
          (c >= 106 && c <= 111 && r >= 21 && r <= 25) || // Alquimista Kagura + Caldeirões Luminosos
          (c >= 16 && c <= 22 && r >= 42 && r <= 47) || // Mestre Kenji + Campo de Arco (Praia do Arqueiro)
          (c >= 10 && c <= 15 && r >= 51 && r <= 56) || // Construtor Takumi + Estaleiro Naval
          (c >= 23 && c <= 25 && r >= 59 && r <= 60) || // Mergulhadora Shiori + Rochas Costeiras
          (c >= 89 && c <= 90 && r >= 77 && r <= 78) || // Tamborileiro Ren + Grande Tambor Taiko
          (c >= 84 && c <= 85 && r >= 83 && r <= 85);   // Faroleiro Sora + Farol Costeiro

        // Skip proximity to reward chests (1 tile)
        const isNearChest =
          (Math.abs(r - 20) + Math.abs(c - 32) <= 1) ||
          (Math.abs(r - 10) + Math.abs(c - 65) <= 1) ||
          (Math.abs(r - 72) + Math.abs(c - 15) <= 1) ||
          (Math.abs(r - 52) + Math.abs(c - 88) <= 1) ||
          (Math.abs(r - 16) + Math.abs(c - 108) <= 1) ||
          (Math.abs(r - 80) + Math.abs(c - 88) <= 1);

        const isNearSpawn = Math.abs(r - 45) + Math.abs(c - 60) <= 2;
        const isReservedHubPlaza = c >= 55 && c <= 65 && r >= 40 && r <= 50;
        const isNearVillager = this.villagerManager.isNearAnyVillagerTile(c, r, 1);

        if (isNearNPC || isNearChest || isNearSpawn || isReservedHubPlaza || isNearVillager) continue;

        // Skip hand-placed tournament equipment tiles & Village Minka houses
        if ((r === 22 && (c >= 20 && c <= 23)) ||
            (r === 16 && (c === 59 || c === 61)) || (r === 18 && c === 60) ||
            (r === 67 && (c === 21 || c === 23)) ||
            (r === 80 && c === 100) ||
            (r === 58 && (c === 96 || c === 98)) ||
            (r === 81 && c === 64) ||
            (r === 20 && (c === 96 || c === 98)) ||
            (r === 35 && c === 60) || (r === 56 && c === 60) ||
            (r === 45 && c === 76) || (r === 45 && c === 44) ||
            (r === 40 && (c === 54 || c === 66)) || (r === 48 && (c === 54 || c === 66))) {
          continue;
        }

        // Check adjacency to paths (for intentional roadside placement)
        const isPathTile = (t: number) => t === TileType.STONE_PATH || t === TileType.DIRT_PATH;
        const isAdjacentToPath = (
          (r > 0 && isPathTile(this.mapaMatriz[r - 1][c])) ||
          (r < this.ROWS - 1 && isPathTile(this.mapaMatriz[r + 1][c])) ||
          (c > 0 && isPathTile(this.mapaMatriz[r][c - 1])) ||
          (c < this.COLS - 1 && isPathTile(this.mapaMatriz[r][c + 1]))
        );

        // Low-frequency continuous cluster noise determines ecological zones
        const cluster = this.getClusterNoise(r, c);
        const hash = this.getHash(r, c);

        // Grid-break micro-jitter (-6 to +6 px) gives illustrated charm without blocking passages
        const hashX = this.getHash(r * 3.7 + 11, c * 5.3 + 17);
        const hashY = this.getHash(r * 7.1 + 23, c * 2.9 + 31);
        const jX = Math.round((hashX - 0.5) * 12);
        const jY = Math.round((hashY - 0.5) * 8);

        // Clamp positions so objects never bleed outside the world boundary
        const isPerimeterRim = (r === 0 || r === this.ROWS - 1 || c === 0 || c === this.COLS - 1);
        const posX = Math.max(6, Math.min(this.COLS * sz - sz - 6, c * sz + jX));
        const posY = Math.max(6, Math.min(this.ROWS * sz - sz - 6, r * sz + jY));
        const baseY = posY + sz - 4; // Precise depth sorting anchor

        // 1. NEVE (Montanha Nevada do Fukuro — Paredão, Cabanas Chise, Pinheiros, Corujas e Pontes geridos por SnowMountainLandmarksManager)
        if (biome === 'NEVE') {
          // Substituído integralmente pelos marcos 16-bits curados de snowMountainLandmarks.ts

        // 2. BAMBU (Sacred Grove of Tengu — canaviais, Dojo, Shishi-odoshi, lanternas e placas geridos por BambooForestLandmarksManager)
        } else if (biome === 'BAMBU') {
          const insideDojoOrTenguZone =
            (c >= 11 && c <= 24 && r >= 8 && r <= 24) || isAdjacentToPath;
          if (!insideDojoOrTenguZone) {
            if (isPerimeterRim) {
              if (hash < 0.25) {
                this.cenarioObjetos.push({ id: `pedra_zen_${r}_${c}`, type: 'pedra_zen', x: posX, y: posY, baseY, sz, biome });
              }
            } else if (cluster >= 0.44 && hash >= 0.44 && hash < 0.49) {
              this.cenarioObjetos.push({ id: `pedra_zen_${r}_${c}`, type: 'pedra_zen', x: posX, y: posY, baseY, sz, biome });
            } else if (cluster >= 0.44 && hash >= 0.49 && hash < 0.52) {
              this.cenarioObjetos.push({ id: `jizo_${r}_${c}`, type: 'estatua_jizo', x: posX, y: posY, baseY, sz, biome });
            }
          }

        // 3. LAGO_LOTUS (Lago de Lótus do Yoichi — Kyūdōjō, Alvos Mato, Pontes Yatsuhashi, Nenúfares, Salgueiros e Carpas geridos por LotusLakeLandmarksManager)
        } else if (biome === 'LAGO_LOTUS') {
          // Substituído integralmente pelos marcos 16-bits curados de lotusLakeLandmarks.ts

        // 4. PALACIO_AGUA (Palácio Subaquático Ryūgū-jō — Cais de Coral, Portal, Vórtice e Tartaruga geridos por BeachAndPalaceLandmarksManager)
        } else if (biome === 'PALACIO_AGUA') {
          // Substituído integralmente pelos marcos 16-bits curados de beachAndPalaceLandmarks.ts

        // 5. CIDADE_SKATE (Cidade Tanooki — Pista de Skate, Machiyas, Chōchin, néon, estátuas e mobiliário geridos por TanookiCityLandmarksManager)
        } else if (biome === 'CIDADE_SKATE') {
          // Substituído integralmente pelos marcos 16-bits curados de tanookiCityLandmarks.ts

        // 6. DESERTO / BEACH_SUL (Praia Tropical dos Kijimuna — Pista de Maratona, Coqueiros, Guarda-sóis, Barcos e Caranguejos geridos por BeachAndPalaceLandmarksManager)
        } else if (biome === 'DESERTO') {
          // Substituído integralmente pelos marcos 16-bits curados de beachAndPalaceLandmarks.ts

        // 7. LAVA (Campo de Lava dos Oni — Arena de Rugby, Vulcão, Géisers, Totens e Árvores Carbonizadas geridos por LavaFieldLandmarksManager)
        } else if (biome === 'LAVA') {
          // Substituído integralmente pelos marcos 16-bits curados de lavaFieldLandmarks.ts

        // 8. VILA (Central Champion Island Hub & Countryside)
        } else if (biome === 'VILA') {
          if (isPerimeterRim) {
            // Coastal rim: Garden stone markers
            if (hash < 0.30) {
              this.cenarioObjetos.push({ id: `rocha_jardim_${r}_${c}`, type: 'rocha_jardim', x: posX, y: posY, baseY, sz, biome });
            }
          } else if (isAdjacentToPath && cluster >= 0.34) {
            if (hash < 0.12) {
              this.cenarioObjetos.push({ id: `lanterna_${r}_${c}`, type: 'lanterna_vila', x: posX, y: posY, baseY, sz, biome });
            } else if (hash >= 0.12 && hash < 0.18) {
              this.cenarioObjetos.push({ id: `banco_${r}_${c}`, type: 'banco_cha', x: posX, y: posY, baseY, sz, biome });
            } else if (hash >= 0.18 && hash < 0.22) {
              this.cenarioObjetos.push({ id: `placa_${r}_${c}`, type: 'placa_sinal', x: posX, y: posY, baseY, sz, biome });
            }
          } else if (cluster >= 0.50) {
            if (hash < 0.18) {
              this.cenarioObjetos.push({ id: `cerejeira_${r}_${c}`, type: 'cerejeira', x: posX, y: posY, baseY, sz, biome });
              if (hash < 0.08) {
                this.cenarioObjetos.push({ id: `rocha_jardim_${r}_${c}`, type: 'rocha_jardim', x: posX + 14, y: posY + 8, baseY: baseY + 2, sz, biome });
              }
            } else if (hash >= 0.18 && hash < 0.28) {
              this.cenarioObjetos.push({ id: `pinheiro_${r}_${c}`, type: 'pinheiro', x: posX, y: posY, baseY, sz, biome });
            } else if (hash >= 0.28 && hash < 0.34) {
              this.cenarioObjetos.push({ id: `rocha_jardim_${r}_${c}`, type: 'rocha_jardim', x: posX, y: posY, baseY, sz, biome });
            }
          } else if (cluster >= 0.36 && cluster < 0.50) {
            if (hash < 0.035) {
              this.cenarioObjetos.push({ id: `casa_minka_${r}_${c}`, type: 'casa_minka', x: posX, y: posY, baseY, sz, biome });
            } else if (hash >= 0.035 && hash < 0.07) {
              this.cenarioObjetos.push({ id: `poco_${r}_${c}`, type: 'poco', x: posX, y: posY, baseY, sz, biome });
            } else if (hash >= 0.07 && hash < 0.11) {
              this.cenarioObjetos.push({ id: `chochin_${r}_${c}`, type: 'chochin_varal', x: posX, y: posY, baseY, sz, biome });
            } else if (hash >= 0.11 && hash < 0.17) {
              this.cenarioObjetos.push({ id: `rocha_jardim_${r}_${c}`, type: 'rocha_jardim', x: posX, y: posY, baseY, sz, biome });
            }
          }
        }
      }
    }
  }

  private inicializarKoiFish(): void {
    // Carpas do Lago de Lótus e vida marinha da Praia Tropical / Ryūgū-jō são geridas por seus respectivos LandmarkManagers
    this.koiFish = [];
  }

  private gerarTexturasPixelArt(): void {
    if (typeof document === 'undefined') return;
    const sz = 64;

    // Helper for pseudo-random deterministic seeding in textures
    const prng = (seed: number) => {
      const v = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
      return v - Math.floor(v);
    };

    // 1. Grama Clara (Vila Hub & Prado Verde) - Painterly Ghibli-inspired meadow with layered clovers, chamomile, and warm sunlit tufts
    const canvasGC = document.createElement('canvas');
    canvasGC.width = sz; canvasGC.height = sz;
    const ctxGC = canvasGC.getContext('2d')!;
    ctxGC.fillStyle = '#2d4210'; // Rich organic olive loam under-layer
    ctxGC.fillRect(0, 0, sz, sz);
    ctxGC.fillStyle = '#3d6015'; // Deep clover green
    ctxGC.fillRect(0, 0, sz, sz - 2);
    ctxGC.fillStyle = '#527d1e'; // Sun-drenched meadow base
    for (let y = 0; y < sz; y += 8) {
      for (let x = 0; x < sz; x += 8) {
        if ((x + y) % 3 === 0) {
          ctxGC.fillRect(x, y, 7, 7);
          ctxGC.fillStyle = '#6fa02f'; // Warm olive highlight
          ctxGC.fillRect(x + 1, y + 1, 4, 3);
          ctxGC.fillStyle = '#527d1e';
        }
      }
    }

    // Micro-detalhe 1: Micropigmentos e pinceladas suaves para eliminar aspereza e criar textura aveludada
    ctxGC.fillStyle = 'rgba(45, 66, 16, 0.18)'; // Sombra de micro-depressões do solo
    for (let i = 0; i < 36; i++) {
      const px = Math.floor(prng(i * 9.1 + 3) * (sz - 4));
      const py = Math.floor(prng(i * 11.7 + 7) * (sz - 4));
      ctxGC.fillRect(px, py, 2.2, 1.6);
    }
    ctxGC.fillStyle = 'rgba(111, 160, 47, 0.22)'; // Micropigmento de luz solar filtrada
    for (let i = 0; i < 32; i++) {
      const px = Math.floor(prng(i * 15.3 + 11) * (sz - 4));
      const py = Math.floor(prng(i * 17.9 + 13) * (sz - 4));
      ctxGC.fillRect(px, py, 1.8, 1.4);
    }

    // Grass Tufts with directional sunlit highlights (120° light vector)
    for (let i = 0; i < 24; i++) {
      const px = Math.floor(prng(i * 7.1 + 1) * (sz - 10)) + 5;
      const py = Math.floor(prng(i * 13.3 + 3) * (sz - 10)) + 5;
      ctxGC.fillStyle = '#192b07'; // Root occlusion shadow
      ctxGC.fillRect(px - 1, py + 2, 4, 3);
      ctxGC.fillStyle = '#709d27'; // Midtone blade
      ctxGC.fillRect(px, py - 1, 1, 4);
      ctxGC.fillRect(px + 1, py, 1, 3);
      ctxGC.fillStyle = '#8ebf37'; // Sunlit blade face
      ctxGC.fillRect(px, py - 2, 1, 2);
      ctxGC.fillStyle = '#bfe868'; // Specular tip glint
      ctxGC.fillRect(px, py - 2, 1, 1);
    }
    // Clustered 3-leaf clovers with delicate leaf vein notch & root stem
    for (let i = 0; i < 7; i++) {
      const px = Math.floor(prng(i * 19.7 + 9) * (sz - 14)) + 7;
      const py = Math.floor(prng(i * 23.1 + 11) * (sz - 14)) + 7;
      ctxGC.fillStyle = '#14532d'; // Shadow beneath
      ctxGC.fillRect(px - 1, py + 1, 5, 4);
      ctxGC.fillStyle = '#16a34a'; // Vibrant clover leaves
      ctxGC.fillRect(px - 1, py - 1, 2, 2);
      ctxGC.fillRect(px + 2, py - 1, 2, 2);
      ctxGC.fillRect(px, py + 1, 2, 2);
      ctxGC.fillStyle = '#86efac'; // Center leaf vein notch
      ctxGC.fillRect(px, py, 1, 1);
      // Delicate root stem link
      ctxGC.fillStyle = '#14532d';
      ctxGC.fillRect(px + 0.5, py + 2.5, 1, 1.5);
    }
    // Wildflowers (Sakura pink, Chamomile white with golden heart, Buttercup yellow, Lavender bell)
    const flowerPalettes = [
      { petal: '#f472b6', heart: '#fef08a' },
      { petal: '#ffffff', heart: '#f59e0b' },
      { petal: '#fde047', heart: '#d97706' },
      { petal: '#c084fc', heart: '#fef08a' },
      { petal: '#67e8f9', heart: '#ffffff' },
    ];
    for (let i = 0; i < 8; i++) {
      const px = Math.floor(prng(i * 29.3 + 17) * (sz - 10)) + 5;
      const py = Math.floor(prng(i * 31.7 + 23) * (sz - 10)) + 5;
      const pal = flowerPalettes[i % flowerPalettes.length];
      ctxGC.fillStyle = '#14532d'; // Stem anchor
      ctxGC.fillRect(px - 1, py + 2, 3, 2);
      ctxGC.fillStyle = pal.petal;
      ctxGC.fillRect(px - 1, py, 3, 1);
      ctxGC.fillRect(px, py - 1, 1, 3);
      ctxGC.fillStyle = pal.heart;
      ctxGC.fillRect(px, py, 1, 1);
    }
    this.texturas.gramaClara = canvasGC;

    // 2. Grama Escura (Floresta de Bambu) - Deep velvety jade & moss carpet with fallen bamboo needles
    const canvasGE = document.createElement('canvas');
    canvasGE.width = sz; canvasGE.height = sz;
    const ctxGE = canvasGE.getContext('2d')!;
    ctxGE.fillStyle = '#082619'; // Deep forest shaded loam
    ctxGE.fillRect(0, 0, sz, sz);
    ctxGE.fillStyle = '#0e3d2b'; // Velvet emerald moss
    ctxGE.fillRect(0, 0, sz, sz - 2);
    ctxGE.fillStyle = '#15533a';
    for (let i = 0; i < 16; i++) {
      const mx = Math.floor(prng(i * 11.3 + 5) * (sz - 16));
      const my = Math.floor(prng(i * 17.9 + 7) * (sz - 16));
      ctxGE.fillRect(mx, my, 14, 9);
      ctxGE.fillStyle = '#237351';
      ctxGE.fillRect(mx + 2, my + 2, 10, 5);
      ctxGE.fillStyle = '#2e855c';
      ctxGE.fillRect(mx + 4, my + 3, 6, 2);
      ctxGE.fillStyle = '#15533a';
    }

    // Micro-detalhe 2: Micropigmentos de musgo aveludado e humus florestal
    ctxGE.fillStyle = 'rgba(4, 28, 18, 0.28)'; // Depressões úmidas entre raízes
    for (let i = 0; i < 30; i++) {
      const px = Math.floor(prng(i * 13.1 + 7) * (sz - 4));
      const py = Math.floor(prng(i * 19.3 + 11) * (sz - 4));
      ctxGE.fillRect(px, py, 2.4, 1.8);
    }
    ctxGE.fillStyle = 'rgba(35, 115, 81, 0.25)'; // Micropigmentos de musgo aveludado
    for (let i = 0; i < 28; i++) {
      const px = Math.floor(prng(i * 21.7 + 13) * (sz - 4));
      const py = Math.floor(prng(i * 27.1 + 17) * (sz - 4));
      ctxGE.fillRect(px, py, 1.8, 1.5);
    }

    // Damp forest moss hummocks
    for (let i = 0; i < 9; i++) {
      const px = Math.floor(prng(i * 19.1 + 13) * (sz - 10)) + 5;
      const py = Math.floor(prng(i * 23.7 + 17) * (sz - 10)) + 5;
      ctxGE.fillStyle = '#041c12';
      ctxGE.fillRect(px - 1, py + 2, 5, 3);
      ctxGE.fillStyle = '#10b981';
      ctxGE.fillRect(px, py, 3, 2);
      ctxGE.fillStyle = '#6ee7b7';
      ctxGE.fillRect(px + 0.5, py, 1, 1);
    }
    // Fallen slender bamboo lanceolate leaves (Sasaha) with warm bronze accents & fine midrib
    for (let i = 0; i < 16; i++) {
      const lx = Math.floor(prng(i * 31.3 + 29) * (sz - 10)) + 5;
      const ly = Math.floor(prng(i * 37.1 + 31) * (sz - 10)) + 5;
      const isDry = i % 3 === 0;
      ctxGE.fillStyle = '#041c12'; // Shadow beneath leaf
      ctxGE.fillRect(lx, ly + 2, 6, 2);
      ctxGE.fillStyle = isDry ? '#9e6022' : '#15803d';
      ctxGE.fillRect(lx, ly, 7, 1.2);
      ctxGE.fillRect(lx + 1, ly + 1, 5, 1);
      ctxGE.fillStyle = isDry ? '#dfa350' : '#4ade80';
      ctxGE.fillRect(lx + 2, ly, 3, 1);
      // Delicate vein fiber
      ctxGE.fillStyle = isDry ? 'rgba(254, 215, 170, 0.4)' : 'rgba(167, 243, 208, 0.4)';
      ctxGE.fillRect(lx + 2, ly, 2, 0.6);
    }
    this.texturas.gramaEscura = canvasGE;

    // 3. Areia (Deserto dos Ventos) - Warm golden terracotta & apricot dunes with wind-rippled crests
    const canvasAreia = document.createElement('canvas');
    canvasAreia.width = sz; canvasAreia.height = sz;
    const ctxA = canvasAreia.getContext('2d')!;
    ctxA.fillStyle = '#9a5a1e'; // Warm amber under-sand
    ctxA.fillRect(0, 0, sz, sz);
    ctxA.fillStyle = '#ba782e'; // Terracotta dune body
    for (let y = 0; y < sz; y += 4) {
      ctxA.fillRect(0, y, sz, 3);
    }
    ctxA.fillStyle = '#d49444'; // Golden sunlit desert sand
    for (let i = 0; i < 24; i++) {
      const px = Math.floor(prng(i * 13.7) * sz);
      const py = Math.floor(prng(i * 19.3) * sz);
      ctxA.fillRect(px, py, 2, 2);
    }

    // Micro-detalhe 3: Micropigmentos suaves de areia sopradas pelo vento
    ctxA.fillStyle = 'rgba(124, 67, 20, 0.16)'; // Micro-sombras de vales de areia
    for (let i = 0; i < 32; i++) {
      const px = Math.floor(prng(i * 11.1 + 9) * (sz - 4));
      const py = Math.floor(prng(i * 17.3 + 15) * (sz - 4));
      ctxA.fillRect(px, py, 2.5, 1.2);
    }
    ctxA.fillStyle = 'rgba(245, 203, 123, 0.22)'; // Pinceladas de crista solar
    for (let i = 0; i < 30; i++) {
      const px = Math.floor(prng(i * 23.5 + 17) * (sz - 4));
      const py = Math.floor(prng(i * 29.7 + 19) * (sz - 4));
      ctxA.fillRect(px, py, 2.8, 1.0);
    }

    // Wind ripple dune crests with gentle flowing curves
    for (let i = 0; i < 5; i++) {
      const ry = 6 + i * 13;
      ctxA.strokeStyle = '#7c4314'; // Trough shadow
      ctxA.lineWidth = 2.5;
      ctxA.beginPath();
      ctxA.moveTo(0, ry);
      ctxA.quadraticCurveTo(sz * 0.25, ry - 3, sz * 0.5, ry);
      ctxA.quadraticCurveTo(sz * 0.75, ry + 3, sz, ry);
      ctxA.stroke();

      ctxA.strokeStyle = '#f5cb7b'; // Sunlit dune ridge crest
      ctxA.lineWidth = 1.2;
      ctxA.beginPath();
      ctxA.moveTo(0, ry - 1);
      ctxA.quadraticCurveTo(sz * 0.25, ry - 4, sz * 0.5, ry - 1);
      ctxA.quadraticCurveTo(sz * 0.75, ry + 2, sz, ry - 1);
      ctxA.stroke();
    }
    // Glistening quartz sparkles with soft feathered opacity
    for (let i = 0; i < 12; i++) {
      const qx = Math.floor(prng(i * 23.3 + 7) * (sz - 6)) + 3;
      const qy = Math.floor(prng(i * 29.1 + 11) * (sz - 6)) + 3;
      ctxA.fillStyle = 'rgba(255, 251, 235, 0.85)';
      ctxA.fillRect(qx, qy, 1.2, 1.2);
      ctxA.fillStyle = 'rgba(254, 240, 138, 0.35)';
      ctxA.fillRect(qx - 0.5, qy - 0.5, 2.2, 2.2);
    }
    this.texturas.areia = canvasAreia;

    // 4. Terra & Cobblestone (Caminhos) - Natural stepping stones with river pebbles, warm loam, and joint moss
    const canvasTerra = document.createElement('canvas');
    canvasTerra.width = sz; canvasTerra.height = sz;
    const ctxT = canvasTerra.getContext('2d')!;
    ctxT.fillStyle = '#4a2c16'; // Deep warm earth base
    ctxT.fillRect(0, 0, sz, sz);
    ctxT.fillStyle = '#6d421f'; // Warm sienna ground
    ctxT.fillRect(0, 0, sz, sz - 2);
    ctxT.fillStyle = '#8f5b2e'; // Compacted roadbed
    for (let y = 0; y < sz; y += 8) {
      for (let x = 0; x < sz; x += 8) {
        if ((x + y) % 2 === 0) ctxT.fillRect(x, y, 6, 6);
      }
    }
    // Hand-laid natural stepping stones with realistic 3D bevels
    const stoneCol = ['#877e74', '#a49b91', '#c7c1b8', '#665f57'];
    for (let i = 0; i < 14; i++) {
      const px = Math.floor(prng(i * 17.3 + 9) * (sz - 16)) + 8;
      const py = Math.floor(prng(i * 23.9 + 13) * (sz - 16)) + 8;
      // Drop shadow underneath stone
      ctxT.fillStyle = 'rgba(28, 15, 9, 0.42)';
      ctxT.beginPath();
      ctxT.ellipse(px + 4, py + 6, 6, 3.5, 0, 0, Math.PI * 2);
      ctxT.fill();
      // Stone main body
      ctxT.fillStyle = stoneCol[i % stoneCol.length];
      ctxT.beginPath();
      ctxT.ellipse(px + 4, py + 4, 5, 3.2, 0, 0, Math.PI * 2);
      ctxT.fill();
      // Sunlit rim highlight (top-left)
      ctxT.fillStyle = '#f0ece6';
      ctxT.beginPath();
      ctxT.ellipse(px + 3, py + 3, 2.5, 1.2, 0, 0, Math.PI * 2);
      ctxT.fill();
    }
    // Tiny sprigs of path moss
    ctxT.fillStyle = '#65a30d';
    for (let i = 0; i < 7; i++) {
      const mx = Math.floor(prng(i * 31.7 + 19) * (sz - 8)) + 4;
      const my = Math.floor(prng(i * 37.3 + 23) * (sz - 8)) + 4;
      ctxT.fillRect(mx, my, 2, 2);
    }
    this.texturas.terra = canvasTerra;

    // 5. Deck de Madeira de Cedro (Itashiki Decking) - Traditional Japanese Hinoki Cedar Planks with Iron Nails & Moss Patina
    const canvasDeck = document.createElement('canvas');
    canvasDeck.width = sz; canvasDeck.height = sz;
    const ctxDeck = canvasDeck.getContext('2d')!;
    ctxDeck.fillStyle = '#1c0f09'; // Shadow base between joists
    ctxDeck.fillRect(0, 0, sz, sz);
    // 4 broad cedar planks (16px per plank)
    for (let p = 0; p < 4; p++) {
      const py = p * 16;
      ctxDeck.fillStyle = '#78350f'; // Midtone cedar body
      ctxDeck.fillRect(0, py + 1.5, sz, 13.5);
      // Woodgrain striations & longitudinal fibers
      ctxDeck.fillStyle = '#5c2b09';
      ctxDeck.fillRect(0, py + 4, sz * 0.7, 1);
      ctxDeck.fillRect(sz * 0.3, py + 9, sz * 0.7, 1);
      ctxDeck.fillStyle = 'rgba(69, 26, 3, 0.35)';
      ctxDeck.fillRect(sz * 0.15, py + 6.5, sz * 0.6, 0.8);
      ctxDeck.fillRect(0, py + 11.5, sz * 0.45, 0.8);

      // Sunlit top plank edge (120° light vector)
      ctxDeck.fillStyle = '#b45309';
      ctxDeck.fillRect(0, py + 1.5, sz, 1.2);
      ctxDeck.fillStyle = '#d97706';
      ctxDeck.fillRect(0, py + 1.5, sz * 0.5, 0.8);

      // Subtle aged joint moss in plank shadow crevices (patina de tempo)
      ctxDeck.fillStyle = 'rgba(20, 83, 45, 0.55)';
      ctxDeck.fillRect(14, py + 14.2, 5, 1.8);
      ctxDeck.fillRect(sz - 24, py + 14.2, 6, 1.8);
      ctxDeck.fillStyle = 'rgba(74, 222, 128, 0.35)';
      ctxDeck.fillRect(15, py + 14.2, 2.5, 1.0);
      ctxDeck.fillRect(sz - 23, py + 14.2, 3, 1.0);

      // Iron oxidation halos around forged nails
      ctxDeck.fillStyle = 'rgba(45, 18, 5, 0.45)';
      ctxDeck.fillRect(7, py + 3.2, 3.5, 3.2);
      ctxDeck.fillRect(7, py + 9.2, 3.5, 3.2);
      ctxDeck.fillRect(sz - 11, py + 3.2, 3.5, 3.2);
      ctxDeck.fillRect(sz - 11, py + 9.2, 3.5, 3.2);

      // Forged iron nail pairs along joist lines
      ctxDeck.fillStyle = '#0f172a';
      ctxDeck.fillRect(8, py + 4, 1.5, 1.5);
      ctxDeck.fillRect(8, py + 10, 1.5, 1.5);
      ctxDeck.fillRect(sz - 10, py + 4, 1.5, 1.5);
      ctxDeck.fillRect(sz - 10, py + 10, 1.5, 1.5);
      // Nail glint
      ctxDeck.fillStyle = '#cbd5e1';
      ctxDeck.fillRect(8, py + 4, 1, 1);
      ctxDeck.fillRect(sz - 10, py + 4, 1, 1);
    }
    this.texturas.deckMadeira = canvasDeck;

    // 6. Pedra (Montanhas & Penhascos) - Chiseled granite crags with chamfered polygonal facets, quartz veins & lichen
    const canvasPedra = document.createElement('canvas');
    canvasPedra.width = sz; canvasPedra.height = sz;
    const ctxP2 = canvasPedra.getContext('2d')!;

    // Layer 1: Deep shadow bedrock foundation
    ctxP2.fillStyle = '#1e293b'; // Slate cleft shadow
    ctxP2.fillRect(0, 0, sz, sz);

    // Layer 2: Midtone granite body
    ctxP2.fillStyle = '#334155';
    ctxP2.fillRect(1, 1, sz - 2, sz - 3);

    // Layer 3: Chiseled polygonal facets with 120° light orientation
    for (let y = 0; y < sz; y += 16) {
      for (let x = 0; x < sz; x += 16) {
        // Chamfered facet body
        ctxP2.fillStyle = '#475569';
        ctxP2.beginPath();
        ctxP2.moveTo(x + 2, y + 2);
        ctxP2.lineTo(x + 14, y + 3);
        ctxP2.lineTo(x + 13, y + 14);
        ctxP2.lineTo(x + 3, y + 13);
        ctxP2.closePath();
        ctxP2.fill();

        // Sunlit top-left ridge (120° light vector)
        ctxP2.fillStyle = '#64748b';
        ctxP2.beginPath();
        ctxP2.moveTo(x + 2, y + 2);
        ctxP2.lineTo(x + 10, y + 3);
        ctxP2.lineTo(x + 7, y + 8);
        ctxP2.lineTo(x + 3, y + 8);
        ctxP2.closePath();
        ctxP2.fill();

        // Crisp specular highlight on top corner
        ctxP2.fillStyle = '#94a3b8';
        ctxP2.fillRect(x + 2, y + 2, 4, 1.5);
      }
    }

    // Layer 4: Deep geological fissure lines & fracture clefts
    ctxP2.strokeStyle = '#0f172a';
    ctxP2.lineWidth = 1.2;
    ctxP2.beginPath();
    ctxP2.moveTo(4, 18); ctxP2.lineTo(22, 28); ctxP2.lineTo(36, 24); ctxP2.lineTo(48, 38);
    ctxP2.moveTo(32, 6); ctxP2.lineTo(38, 24); ctxP2.lineTo(34, 46);
    ctxP2.moveTo(12, 42); ctxP2.lineTo(26, 52); ctxP2.lineTo(44, 50);
    ctxP2.stroke();

    // Layer 5: Quartz/feldspar mineral crystalline specks
    ctxP2.fillStyle = 'rgba(241, 245, 249, 0.75)';
    const mineralSpecks = [
      { x: 10, y: 8 }, { x: 28, y: 14 }, { x: 44, y: 12 },
      { x: 18, y: 34 }, { x: 50, y: 28 }, { x: 38, y: 48 }, { x: 22, y: 56 }
    ];
    for (const sp of mineralSpecks) {
      ctxP2.fillRect(sp.x, sp.y, 1.5, 1.5);
    }

    // Layer 6: Subtle emerald lichen colonies in sheltered rock indentations
    ctxP2.fillStyle = 'rgba(21, 128, 61, 0.65)';
    ctxP2.fillRect(14, 26, 3, 2);
    ctxP2.fillRect(15, 25, 2, 3);
    ctxP2.fillStyle = 'rgba(134, 239, 172, 0.45)';
    ctxP2.fillRect(14, 26, 1.5, 1.5);

    ctxP2.fillStyle = 'rgba(21, 128, 61, 0.65)';
    ctxP2.fillRect(40, 42, 3, 2);
    ctxP2.fillRect(39, 43, 2, 2);
    ctxP2.fillStyle = 'rgba(134, 239, 172, 0.45)';
    ctxP2.fillRect(40, 42, 1.5, 1.5);

    this.texturas.pedra = canvasPedra;

    // 7. Ponte Vermelha Japonesa (Hashi) - Vermilion lacquer timber planks with polished gold rail caps & joist patina
    const canvasPonte = document.createElement('canvas');
    canvasPonte.width = sz; canvasPonte.height = sz;
    const ctxP = canvasPonte.getContext('2d')!;
    ctxP.fillStyle = '#1c0708';
    ctxP.fillRect(0, 0, sz, sz);
    ctxP.fillStyle = '#7f1d1d'; // Deep red lacquer
    ctxP.fillRect(0, 0, sz, sz - 4);
    ctxP.fillStyle = '#b91c1c'; // Vermilion planks
    for (let y = 0; y < sz; y += 12) {
      // Plank drop shadow
      ctxP.fillStyle = 'rgba(28, 7, 8, 0.6)';
      ctxP.fillRect(0, y, sz, 2);
      // Vermilion plank body
      ctxP.fillStyle = '#b91c1c';
      ctxP.fillRect(0, y + 2, sz, 9);
      // Plank upper edge light
      ctxP.fillStyle = '#ef4444';
      ctxP.fillRect(0, y + 2, sz, 1.5);
      // Woodgrain striation & subtle tone shift
      ctxP.fillStyle = '#991b1b';
      ctxP.fillRect(sz * 0.25, y + 5, sz * 0.45, 1);
      ctxP.fillStyle = 'rgba(127, 29, 29, 0.45)';
      ctxP.fillRect(sz * 0.1, y + 8, sz * 0.8, 0.8);

      // Aged lacquer patina in shaded plank corners near the balustrade
      ctxP.fillStyle = 'rgba(6, 78, 59, 0.55)';
      ctxP.fillRect(8, y + 8, 3, 2);
      ctxP.fillRect(sz - 11, y + 8, 3, 2);
      ctxP.fillStyle = 'rgba(34, 197, 94, 0.3)';
      ctxP.fillRect(8.5, y + 8.5, 1.5, 1);
      ctxP.fillRect(sz - 10.5, y + 8.5, 1.5, 1);
    }
    // Handrail beams with golden caps (Giboshi)
    ctxP.fillStyle = '#78350f';
    ctxP.fillRect(1, 0, 7, sz);
    ctxP.fillRect(sz - 8, 0, 7, sz);
    ctxP.fillStyle = '#b45309';
    ctxP.fillRect(2, 0, 5, sz);
    ctxP.fillRect(sz - 7, 0, 5, sz);
    ctxP.fillStyle = '#f59e0b';
    ctxP.fillRect(3, 0, 3, sz);
    ctxP.fillRect(sz - 6, 0, 3, sz);
    ctxP.fillStyle = '#fef08a';
    ctxP.fillRect(4, 0, 1.5, sz);
    ctxP.fillRect(sz - 5, 0, 1.5, sz);
    // Brass nail ornaments and golden giboshi nodes
    for (let y = 4; y < sz; y += 16) {
      // Giboshi node base
      ctxP.fillStyle = '#78350f';
      ctxP.fillRect(2, y, 5, 4);
      ctxP.fillRect(sz - 7, y, 5, 4);
      ctxP.fillStyle = '#facc15';
      ctxP.fillRect(3, y + 1, 3, 2);
      ctxP.fillRect(sz - 6, y + 1, 3, 2);
      ctxP.fillStyle = '#ffffff';
      ctxP.fillRect(4, y + 1, 1, 1);
      ctxP.fillRect(sz - 5, y + 1, 1, 1);
    }
    this.texturas.ponte = canvasPonte;

    // 8. Água Cristalina & Rios Vivos - Sapphire depths, turquoise shallows, organic caustics & sunlit sparkles
    const canvasAgua = document.createElement('canvas');
    canvasAgua.width = sz; canvasAgua.height = sz;
    const ctxW = canvasAgua.getContext('2d')!;

    // Layer 1: Deep aquatic foundation (Sapphire to cobalt gradient)
    const waterGrad = ctxW.createLinearGradient(0, 0, sz, sz);
    waterGrad.addColorStop(0, '#024269');    // Deep sapphire current
    waterGrad.addColorStop(0.35, '#0369a1'); // Luminous cerulean
    waterGrad.addColorStop(0.7, '#0284c7');  // Azure midtone
    waterGrad.addColorStop(1, '#0891b2');    // Translucent turquoise shallow
    ctxW.fillStyle = waterGrad;
    ctxW.fillRect(0, 0, sz, sz);

    // Layer 2: Riverbed pebbles visible through crystalline water
    const pebColors = ['rgba(15, 23, 42, 0.45)', 'rgba(30, 58, 95, 0.55)', 'rgba(21, 94, 117, 0.5)'];
    const pCoords = [
      { x: 10, y: 14, rx: 4, ry: 2.5, rot: 0.2 },
      { x: 38, y: 22, rx: 3.5, ry: 2, rot: -0.3 },
      { x: 22, y: 36, rx: 5, ry: 3, rot: 0.1 },
      { x: 44, y: 46, rx: 3, ry: 2, rot: 0.4 },
      { x: 12, y: 52, rx: 4.5, ry: 2.8, rot: -0.2 }
    ];
    for (let i = 0; i < pCoords.length; i++) {
      const p = pCoords[i];
      ctxW.fillStyle = pebColors[i % pebColors.length];
      ctxW.beginPath();
      ctxW.ellipse(p.x, p.y, p.rx, p.ry, p.rot, 0, Math.PI * 2);
      ctxW.fill();
      // Subtle top-left sunlit rim on submerged pebble
      ctxW.fillStyle = 'rgba(34, 211, 238, 0.35)';
      ctxW.beginPath();
      ctxW.ellipse(p.x - 1, p.y - 0.8, p.rx * 0.6, p.ry * 0.5, p.rot, 0, Math.PI * 2);
      ctxW.fill();
    }

    // Layer 3: Organic interwoven caustic filaments (solar refraction network)
    ctxW.strokeStyle = 'rgba(103, 232, 249, 0.38)';
    ctxW.lineWidth = 1.6;
    ctxW.lineCap = 'round';

    ctxW.beginPath();
    ctxW.moveTo(0, 18);
    ctxW.bezierCurveTo(14, 12, 26, 24, 38, 16);
    ctxW.bezierCurveTo(46, 10, 54, 20, sz, 14);
    ctxW.stroke();

    ctxW.beginPath();
    ctxW.moveTo(0, 38);
    ctxW.bezierCurveTo(16, 44, 28, 30, 42, 40);
    ctxW.bezierCurveTo(50, 46, 56, 34, sz, 42);
    ctxW.stroke();

    ctxW.strokeStyle = 'rgba(165, 243, 252, 0.45)';
    ctxW.lineWidth = 1.2;
    ctxW.beginPath();
    ctxW.moveTo(8, 0);
    ctxW.bezierCurveTo(18, 16, 12, 34, 24, 48);
    ctxW.bezierCurveTo(28, 54, 32, 58, 38, sz);
    ctxW.stroke();

    ctxW.beginPath();
    ctxW.moveTo(34, 0);
    ctxW.bezierCurveTo(44, 14, 38, 32, 48, 44);
    ctxW.bezierCurveTo(52, 50, 54, 56, 58, sz);
    ctxW.stroke();

    // Layer 4: Floating cyan wavelets and crest foam lines
    ctxW.fillStyle = 'rgba(125, 211, 252, 0.4)';
    for (let wy = 8; wy < sz; wy += 20) {
      for (let wx = 6; wx < sz; wx += 24) {
        ctxW.beginPath();
        ctxW.ellipse(wx, wy, 7, 2, 0, 0, Math.PI * 2);
        ctxW.fill();
        ctxW.fillStyle = 'rgba(255, 255, 255, 0.6)';
        ctxW.fillRect(wx - 3, wy - 0.5, 6, 1);
        ctxW.fillStyle = 'rgba(125, 211, 252, 0.4)';
      }
    }

    // Layer 5: Subtle sun glints & specular diamond sparkles (120° light vector)
    const sparkles = [
      { x: 16, y: 12 }, { x: 42, y: 8 }, { x: 28, y: 26 },
      { x: 50, y: 32 }, { x: 14, y: 44 }, { x: 36, y: 50 }
    ];
    for (const sp of sparkles) {
      ctxW.fillStyle = 'rgba(186, 230, 253, 0.4)';
      ctxW.beginPath();
      ctxW.arc(sp.x, sp.y, 2.5, 0, Math.PI * 2);
      ctxW.fill();
      ctxW.fillStyle = '#ffffff';
      ctxW.fillRect(sp.x - 2, sp.y, 5, 1);
      ctxW.fillRect(sp.x, sp.y - 2, 1, 5);
    }
    this.texturas.agua = canvasAgua;

    // 9. Neve (Montanha Nevada) - Alpine powder snow with periwinkle ambient bounce, micro-drifts and ice diamonds
    const canvasNeve = document.createElement('canvas');
    canvasNeve.width = sz; canvasNeve.height = sz;
    const ctxN = canvasNeve.getContext('2d')!;
    ctxN.fillStyle = '#64748b'; // Cold periwinkle drift shadow
    ctxN.fillRect(0, 0, sz, sz);
    ctxN.fillStyle = '#cbd5e1'; // Soft snow midtone
    ctxN.fillRect(0, 0, sz, sz - 3);
    ctxN.fillStyle = '#f8fafc'; // Pure powder snow surface
    for (let y = 0; y < sz; y += 8) {
      for (let x = 0; x < sz; x += 8) {
        if ((x + y) % 3 !== 0) ctxN.fillRect(x, y, 6, 6);
      }
    }

    // Micro-detalhe 9: Micropigmentos aveludados de neve em pó alpina
    ctxN.fillStyle = 'rgba(255, 255, 255, 0.4)'; // Cristas de pó recém-caído
    for (let i = 0; i < 30; i++) {
      const px = Math.floor(prng(i * 13.9 + 5) * (sz - 4));
      const py = Math.floor(prng(i * 19.7 + 9) * (sz - 4));
      ctxN.fillRect(px, py, 2.5, 1.4);
    }
    ctxN.fillStyle = 'rgba(148, 163, 184, 0.2)'; // Sombra periwinkle em micro-depressões
    for (let i = 0; i < 24; i++) {
      const px = Math.floor(prng(i * 23.3 + 15) * (sz - 4));
      const py = Math.floor(prng(i * 29.1 + 21) * (sz - 4));
      ctxN.fillRect(px, py, 2.0, 1.2);
    }

    ctxN.fillStyle = '#e0f2fe'; // Glacial ice crystal tint
    for (let i = 0; i < 11; i++) {
      const px = Math.floor(prng(i * 17.1 + 3) * (sz - 6)) + 3;
      const py = Math.floor(prng(i * 29.3 + 7) * (sz - 6)) + 3;
      ctxN.fillRect(px - 1, py, 3, 1);
      ctxN.fillRect(px, py - 1, 1, 3);
      ctxN.fillStyle = '#ffffff';
      ctxN.fillRect(px, py, 1, 1);
      ctxN.fillStyle = '#e0f2fe';
    }
    this.texturas.neve = canvasNeve;

    // 10. Lava (Caldera Vulcânica) - Basalt obsidian rock with glowing magma fissures, vesicular crust & white-hot cores
    const canvasLava = document.createElement('canvas');
    canvasLava.width = sz; canvasLava.height = sz;
    const ctxL = canvasLava.getContext('2d')!;
    ctxL.fillStyle = '#0c0a09'; // Charcoal obsidian crust
    ctxL.fillRect(0, 0, sz, sz);
    ctxL.fillStyle = '#7f1d1d'; // Deep ember underglow
    ctxL.fillRect(0, 0, sz, sz - 2);
    ctxL.fillStyle = '#c2410c'; // Radiant molten fissure
    for (let i = 0; i < 6; i++) {
      const lx = Math.floor(prng(i * 19.3 + 5) * (sz - 14)) + 2;
      const ly = Math.floor(prng(i * 23.7 + 9) * (sz - 14)) + 2;
      ctxL.fillRect(lx, ly, 13, 7);
      ctxL.fillStyle = '#f59e0b'; // Bright amber magma core
      ctxL.fillRect(lx + 3, ly + 1, 7, 5);
      ctxL.fillStyle = '#fef08a'; // White-hot heart
      ctxL.fillRect(lx + 4, ly + 2, 4, 3);
      ctxL.fillStyle = '#c2410c';
    }

    // Micro-detalhe 10: Cavidades vesiculares e poros de resfriamento basáltico
    ctxL.fillStyle = 'rgba(12, 10, 9, 0.45)';
    for (let i = 0; i < 20; i++) {
      const px = Math.floor(prng(i * 17.7 + 11) * (sz - 4));
      const py = Math.floor(prng(i * 23.3 + 17) * (sz - 4));
      ctxL.fillRect(px, py, 1.5, 1.5);
    }
    // Hardened obsidian crust platelets with specular edge glints
    ctxL.fillStyle = '#1c1917';
    for (let i = 0; i < 8; i++) {
      const ox = Math.floor(prng(i * 31.1 + 13) * (sz - 16)) + 4;
      const oy = Math.floor(prng(i * 37.9 + 17) * (sz - 16)) + 4;
      ctxL.fillRect(ox, oy, 12, 4);
      ctxL.fillStyle = '#292524';
      ctxL.fillRect(ox, oy, 12, 1);
      ctxL.fillStyle = '#1c1917';
    }
    this.texturas.lava = canvasLava;

    // 11. Palacio de Água - Sunken aquamarine palace mosaic with pearlescent turquoise tiles and abalone inlays
    const canvasPA = document.createElement('canvas');
    canvasPA.width = sz; canvasPA.height = sz;
    const ctxPA = canvasPA.getContext('2d')!;
    ctxPA.fillStyle = '#083344'; // Deep ocean floor bedrock
    ctxPA.fillRect(0, 0, sz, sz);
    ctxPA.fillStyle = '#155e75'; // Teal mosaic stone
    ctxPA.fillRect(0, 0, sz, sz - 3);
    ctxPA.strokeStyle = '#0e7490';
    ctxPA.lineWidth = 1.5;
    for (let y = 0; y < sz; y += 16) {
      for (let x = 0; x < sz; x += 16) {
        ctxPA.strokeRect(x, y, 16, 16);
      }
    }
    ctxPA.fillStyle = '#22d3ee'; // Luminous turquoise inlays
    for (let i = 0; i < 8; i++) {
      const sx = Math.floor(prng(i * 17.7 + 3) * (sz - 10)) + 5;
      const sy = Math.floor(prng(i * 23.3 + 7) * (sz - 10)) + 5;
      ctxPA.fillRect(sx, sy, 3, 3);
      ctxPA.fillStyle = '#cffafe';
      ctxPA.fillRect(sx + 1, sy + 1, 1, 1);
      ctxPA.fillStyle = '#22d3ee';
    }
    // Gold filigree border accents
    ctxPA.fillStyle = '#facc15';
    ctxPA.fillRect(0, 0, 2, sz);
    ctxPA.fillRect(0, 0, sz, 2);
    this.texturas.palacioAgua = canvasPA;

    // 12. Cidade Skate - Urban slate pavement slabs with fine sand joint infills and safety markers
    const canvasCS = document.createElement('canvas');
    canvasCS.width = sz; canvasCS.height = sz;
    const ctxCS = canvasCS.getContext('2d')!;
    ctxCS.fillStyle = '#0f172a'; // Slate night base
    ctxCS.fillRect(0, 0, sz, sz);
    ctxCS.fillStyle = '#1e293b'; // Street asphalt body
    ctxCS.fillRect(0, 0, sz, sz - 3);
    ctxCS.fillStyle = '#334155';
    for (let y = 0; y < sz; y += 16) {
      for (let x = 0; x < sz; x += 16) {
        if ((x + y) % 32 === 0) ctxCS.fillRect(x + 1, y + 1, 14, 14);
      }
    }
    // Sand joints between pavers
    ctxCS.strokeStyle = '#020617';
    ctxCS.lineWidth = 1.5;
    for (let i = 0; i < sz; i += 16) {
      ctxCS.beginPath();
      ctxCS.moveTo(0, i); ctxCS.lineTo(sz, i);
      ctxCS.moveTo(i, 0); ctxCS.lineTo(i, sz);
      ctxCS.stroke();
    }
    // Warm amber street dividing line
    ctxCS.fillStyle = 'rgba(251, 191, 36, 0.45)';
    ctxCS.fillRect(14, 0, 4, sz);
    // Subtle asphalt aggregate flecks
    ctxCS.fillStyle = '#475569';
    for (let i = 0; i < 18; i++) {
      const fx = Math.floor(prng(i * 19.9 + 11) * sz);
      const fy = Math.floor(prng(i * 29.7 + 13) * sz);
      ctxCS.fillRect(fx, fy, 1, 1);
    }
    this.texturas.cidadeSkate = canvasCS;

    // 13. Lago Lotus (Pantanal de Yoichi) - Riparian wetland turf with teal-emerald tones, moisture puddles, and willow foliage sprigs
    const canvasLL = document.createElement('canvas');
    canvasLL.width = sz; canvasLL.height = sz;
    const ctxLL = canvasLL.getContext('2d')!;
    ctxLL.fillStyle = '#064e3b'; // Deep marsh soil base
    ctxLL.fillRect(0, 0, sz, sz);
    ctxLL.fillStyle = '#047857'; // Lush wetland peat
    ctxLL.fillRect(0, 0, sz, sz - 2);
    ctxLL.fillStyle = '#0d9488'; // Moist riparian grass layer
    for (let y = 0; y < sz; y += 8) {
      for (let x = 0; x < sz; x += 8) {
        if ((x + y) % 3 === 0) {
          ctxLL.fillRect(x, y, 7, 7);
          ctxLL.fillStyle = '#14b8a6';
          ctxLL.fillRect(x + 1, y + 1, 4, 3);
          ctxLL.fillStyle = '#0d9488';
        }
      }
    }
    // Marsh sedges & reed tufts with ochre tips
    for (let i = 0; i < 18; i++) {
      const rx = Math.floor(prng(i * 23.1 + 7) * (sz - 10)) + 5;
      const ry = Math.floor(prng(i * 31.9 + 11) * (sz - 10)) + 5;
      ctxLL.fillStyle = '#022c22'; // Occlusion shadow
      ctxLL.fillRect(rx - 1, ry + 2, 4, 3);
      ctxLL.fillStyle = '#2dd4bf'; // Sedge blade
      ctxLL.fillRect(rx, ry - 1, 1, 4);
      ctxLL.fillRect(rx + 1, ry, 1, 3);
      ctxLL.fillStyle = '#fde047'; // Seed head tip
      ctxLL.fillRect(rx, ry - 2, 1, 1);
    }
    // Glistening shallow surface puddles reflecting sky blue (Mizutamari)
    ctxLL.fillStyle = 'rgba(56, 189, 248, 0.45)';
    for (let i = 0; i < 6; i++) {
      const px = Math.floor(prng(i * 37.3 + 17) * (sz - 14)) + 7;
      const py = Math.floor(prng(i * 41.7 + 19) * (sz - 14)) + 7;
      ctxLL.beginPath();
      ctxLL.ellipse(px, py, 6, 2.8, 0.2, 0, Math.PI * 2);
      ctxLL.fill();
      ctxLL.fillStyle = 'rgba(255, 255, 255, 0.75)';
      ctxLL.fillRect(px - 1, py - 1, 2, 1);
      ctxLL.fillStyle = 'rgba(56, 189, 248, 0.45)';
    }
    // Slender willow leaf blades on the grass
    for (let i = 0; i < 9; i++) {
      const wx = Math.floor(prng(i * 43.1 + 23) * (sz - 10)) + 5;
      const wy = Math.floor(prng(i * 47.9 + 29) * (sz - 10)) + 5;
      ctxLL.fillStyle = '#115e59';
      ctxLL.beginPath();
      ctxLL.ellipse(wx, wy, 4, 1.2, Math.PI / 4, 0, Math.PI * 2);
      ctxLL.fill();
    }
    this.texturas.lagoLotus = canvasLL;

    // 14. Relva Gelada (FROST_GRASS) - Transição orgânica Norte entre Hub e Neve
    const canvasFG = document.createElement('canvas');
    canvasFG.width = sz; canvasFG.height = sz;
    const ctxFG = canvasFG.getContext('2d')!;
    ctxFG.fillStyle = '#2d4f4f';
    ctxFG.fillRect(0, 0, sz, sz);
    ctxFG.fillStyle = '#3d6d68';
    ctxFG.fillRect(0, 0, sz, sz - 2);
    ctxFG.fillStyle = '#5c938a';
    for (let y = 0; y < sz; y += 8) {
      for (let x = 0; x < sz; x += 8) {
        if ((x + y) % 3 === 0) {
          ctxFG.fillRect(x, y, 7, 7);
          ctxFG.fillStyle = '#99c7c0';
          ctxFG.fillRect(x + 1, y + 1, 4, 2);
          ctxFG.fillStyle = '#5c938a';
        }
      }
    }
    ctxFG.fillStyle = '#e0f2fe';
    for (let i = 0; i < 16; i++) {
      const fx = Math.floor(prng(i * 17.3 + 5) * (sz - 6)) + 3;
      const fy = Math.floor(prng(i * 23.9 + 11) * (sz - 6)) + 3;
      ctxFG.fillRect(fx, fy, 2, 2);
      ctxFG.fillStyle = '#ffffff';
      ctxFG.fillRect(fx, fy, 1, 1);
      ctxFG.fillStyle = '#e0f2fe';
    }
    this.texturas.frostGrass = canvasFG;

    // 15. Terra Árida Escura (DIRT_DARK) - Transição Nordeste para Campo de Lava
    const canvasDD = document.createElement('canvas');
    canvasDD.width = sz; canvasDD.height = sz;
    const ctxDD = canvasDD.getContext('2d')!;
    ctxDD.fillStyle = '#29211d';
    ctxDD.fillRect(0, 0, sz, sz);
    ctxDD.fillStyle = '#3d302a';
    ctxDD.fillRect(0, 0, sz, sz - 2);
    ctxDD.fillStyle = '#57443b';
    for (let i = 0; i < 20; i++) {
      const dx = Math.floor(prng(i * 19.7 + 7) * (sz - 8)) + 2;
      const dy = Math.floor(prng(i * 29.1 + 13) * (sz - 8)) + 2;
      ctxDD.fillRect(dx, dy, 6, 4);
    }
    ctxDD.fillStyle = '#1c1613';
    for (let i = 0; i < 12; i++) {
      const cx = Math.floor(prng(i * 13.3 + 3) * (sz - 10)) + 4;
      const cy = Math.floor(prng(i * 31.7 + 9) * (sz - 10)) + 4;
      ctxDD.fillRect(cx, cy, 5, 1.2);
    }
    ctxDD.fillStyle = '#a16207';
    for (let i = 0; i < 8; i++) {
      const px = Math.floor(prng(i * 41.1 + 17) * (sz - 6)) + 3;
      const py = Math.floor(prng(i * 47.3 + 21) * (sz - 6)) + 3;
      ctxDD.fillRect(px, py, 2, 1.5);
    }
    this.texturas.dirtDark = canvasDD;

    // 16. Rocha Vulcânica Transitável (VOLCANIC_ROCK) - Basalto escuro do Campo de Lava
    const canvasVR = document.createElement('canvas');
    canvasVR.width = sz; canvasVR.height = sz;
    const ctxVR = canvasVR.getContext('2d')!;
    ctxVR.fillStyle = '#141213';
    ctxVR.fillRect(0, 0, sz, sz);
    ctxVR.fillStyle = '#242022';
    ctxVR.fillRect(0, 0, sz, sz - 2);
    ctxVR.fillStyle = '#363034';
    for (let y = 0; y < sz; y += 16) {
      for (let x = 0; x < sz; x += 16) {
        if ((x + y) % 32 === 0) ctxVR.fillRect(x + 1, y + 1, 13, 13);
      }
    }
    ctxVR.fillStyle = '#7c2d12';
    for (let i = 0; i < 6; i++) {
      const vx = Math.floor(prng(i * 21.7 + 5) * (sz - 12)) + 4;
      const vy = Math.floor(prng(i * 33.1 + 9) * (sz - 12)) + 4;
      ctxVR.fillRect(vx, vy, 7, 1.5);
      ctxVR.fillStyle = '#ea580c';
      ctxVR.fillRect(vx + 2, vy, 3, 1);
      ctxVR.fillStyle = '#7c2d12';
    }
    this.texturas.volcanicRock = canvasVR;

    // 17. Solo de Bambu (BAMBOO_FLOOR) - Musgo úmido e folhas de bambu secas a Noroeste
    const canvasBF = document.createElement('canvas');
    canvasBF.width = sz; canvasBF.height = sz;
    const ctxBF = canvasBF.getContext('2d')!;
    ctxBF.drawImage(canvasGE, 0, 0);
    // Tapete adicional de folhas secas douradas de bambu
    for (let i = 0; i < 14; i++) {
      const bx = Math.floor(prng(i * 27.3 + 5) * (sz - 10)) + 5;
      const by = Math.floor(prng(i * 39.7 + 13) * (sz - 10)) + 5;
      ctxBF.fillStyle = '#052e16';
      ctxBF.fillRect(bx, by + 1.5, 6, 1.5);
      ctxBF.fillStyle = i % 2 === 0 ? '#d97706' : '#84cc16';
      ctxBF.fillRect(bx, by, 6, 1.2);
    }
    this.texturas.bambooFloor = canvasBF;

    // 18. Calçada Urbana (COBBLESTONE) - Cidade Tanooki a Este
    const canvasCobble = document.createElement('canvas');
    canvasCobble.width = sz; canvasCobble.height = sz;
    const ctxCb = canvasCobble.getContext('2d')!;
    ctxCb.fillStyle = '#334155';
    ctxCb.fillRect(0, 0, sz, sz);
    const stonePalette = ['#64748b', '#94a3b8', '#475569', '#78716c'];
    for (let row = 0; row < 4; row++) {
      const offset = (row % 2) * 8;
      for (let col = -1; col < 5; col++) {
        const sx = col * 16 + offset;
        const sy = row * 16;
        ctxCb.fillStyle = stonePalette[(row * 5 + col + 8) % stonePalette.length];
        ctxCb.fillRect(sx + 1, sy + 1, 14, 14);
        ctxCb.fillStyle = 'rgba(255, 255, 255, 0.16)';
        ctxCb.fillRect(sx + 1, sy + 1, 14, 2);
        ctxCb.fillStyle = 'rgba(15, 23, 42, 0.25)';
        ctxCb.fillRect(sx + 1, sy + 13, 14, 2);
      }
    }
    this.texturas.cobblestone = canvasCobble;
  }

  public isWaterAt(x: number, y: number): boolean {
    const c = Math.floor(x / this.TILE_SIZE);
    const r = Math.floor(y / this.TILE_SIZE);
    if (r < 0 || r >= this.ROWS || c < 0 || c >= this.COLS || !this.mapaMatriz[r]) return false;
    const tile = this.mapaMatriz[r][c];
    return tile === TileType.DEEP_WATER || tile === TileType.SHALLOW_WATER;
  }

  /**
   * Retorna o tipo exato de tile em coordenadas de mundo (píxeis).
   */
  public getTileAt(worldX: number, worldY: number): TileType {
    const gx = Math.floor(worldX / this.TILE_SIZE);
    const gy = Math.floor(worldY / this.TILE_SIZE);
    if (gx < 0 || gx >= this.COLS || gy < 0 || gy >= this.ROWS || !this.mapaMatriz[gy]) {
      return TileType.DEEP_WATER;
    }
    const raw = this.mapaMatriz[gy][gx] as TileType;
    if (raw === TileType.DEEP_WATER && this.getLegacyBiomeAt(gx, gy) === 'LAVA') {
      return TileType.LAVA;
    }
    return raw;
  }

  /**
   * Tabela de Colisão (isWalkable):
   * - Transitáveis: GRASS, FROST_GRASS, SNOW, DIRT_DARK, VOLCANIC_ROCK, BAMBOO_FLOOR,
   *                 COBBLESTONE, BEACH_SAND, STONE_PATH, DIRT_PATH, WOOD_BRIDGE, SHALLOW_WATER.
   * - Bloqueados:   DEEP_WATER, LAVA, MOUNTAIN_WALL.
   */
  public isWalkable(tileX: number, tileY: number): boolean {
    if (tileX < 0 || tileX >= this.COLS || tileY < 0 || tileY >= this.ROWS) return false;
    if (this.beachLandmarks.isPierWalkable(tileX, tileY)) return true;
    if (this.snowLandmarks.isIceBridgeWalkable(tileX, tileY)) return true;
    if (!this.mapaMatriz[tileY]) return false;
    const tile = this.mapaMatriz[tileY][tileX];
    return (
      tile === TileType.GRASS ||
      tile === TileType.FROST_GRASS ||
      tile === TileType.SNOW ||
      tile === TileType.DIRT_DARK ||
      tile === TileType.VOLCANIC_ROCK ||
      tile === TileType.BAMBOO_FLOOR ||
      tile === TileType.COBBLESTONE ||
      tile === TileType.BEACH_SAND ||
      tile === TileType.SHALLOW_WATER ||
      tile === TileType.STONE_PATH ||
      tile === TileType.DIRT_PATH ||
      tile === TileType.WOOD_BRIDGE
    );
  }

  /**
   * Calcula dimensões visuais, ponto de ordenação (sortY), hitbox de base e elegibilidade
   * para transparência inteligente (0.72) de cada objeto de cenário.
   */
  public getSceneryMetadata(obj: SceneryEntity): {
    x: number;
    y: number;
    width: number;
    height: number;
    sortY: number;
    hitbox: EntityHitbox;
    occludable: boolean;
    shadowRadiusX: number;
  } {
    const sz = obj.sz || this.TILE_SIZE;
    const sortY = obj.baseY;

    switch (obj.type) {
      case 'cerejeira':
      case 'pinheiro':
      case 'pinheiro_neve':
      case 'salgueiro':
        return {
          x: obj.x - 10,
          y: obj.y - 38,
          width: sz + 20,
          height: sz + 38,
          sortY,
          // Apenas o tronco na base bloqueia os pés; a copa alta permite passar por trás
          hitbox: {
            offsetX: (sz + 20) * 0.5 - 8,
            offsetY: sz + 24,
            width: 16,
            height: 10,
          },
          occludable: true,
          shadowRadiusX: 22,
        };

      case 'bambu':
        return {
          x: obj.x - 4,
          y: obj.y - 38,
          width: sz + 8,
          height: sz + 38,
          sortY,
          hitbox: {
            offsetX: (sz + 8) * 0.5 - 8,
            offsetY: sz + 24,
            width: 16,
            height: 10,
          },
          occludable: true,
          shadowRadiusX: 18,
        };

      case 'casa_minka':
        return {
          x: obj.x - 6,
          y: obj.y - 14,
          width: sz + 12,
          height: sz + 14,
          sortY,
          // Fundação na base; Lucky passa atrás do telhado com transparência 0.72
          hitbox: {
            offsetX: 8,
            offsetY: sz + 2,
            width: sz - 4,
            height: 10,
          },
          occludable: true,
          shadowRadiusX: 28,
        };

      case 'pagoda':
        return {
          x: obj.x - 4,
          y: obj.y - 28,
          width: sz + 8,
          height: sz + 28,
          sortY,
          hitbox: {
            offsetX: 12,
            offsetY: sz + 16,
            width: sz - 16,
            height: 10,
          },
          occludable: true,
          shadowRadiusX: 24,
        };

      case 'torii':
        return {
          x: obj.x - 8,
          y: obj.y - 16,
          width: sz + 16,
          height: sz + 16,
          sortY,
          // Vão livre sob o arco Torii para passagem pelas estradas principais
          hitbox: { offsetX: 0, offsetY: 0, width: 0, height: 0 },
          occludable: true,
          shadowRadiusX: 22,
        };

      case 'poste_cidade':
      case 'coluna_aquatica':
      case 'trave_rugby':
        return {
          x: obj.x,
          y: obj.y - 24,
          width: sz,
          height: sz + 24,
          sortY,
          hitbox: {
            offsetX: sz * 0.5 - 8,
            offsetY: sz + 12,
            width: 16,
            height: 10,
          },
          occludable: true,
          shadowRadiusX: 15,
        };

      case 'chochin_varal':
        return {
          x: obj.x,
          y: obj.y - 18,
          width: sz,
          height: sz + 18,
          sortY,
          hitbox: { offsetX: 0, offsetY: 0, width: 0, height: 0 },
          occludable: true,
          shadowRadiusX: 12,
        };

      case 'cone_skate':
      case 'arbusto_deserto':
        return {
          x: obj.x,
          y: obj.y,
          width: sz,
          height: sz,
          sortY,
          hitbox: { offsetX: 0, offsetY: 0, width: 0, height: 0 },
          occludable: false,
          shadowRadiusX: 11,
        };

      case 'mesa_pingpong':
      case 'parede_escalada':
      case 'rampa_skate':
      case 'poco':
      case 'barco':
      case 'ruina_deserto':
        return {
          x: obj.x,
          y: obj.y - 8,
          width: sz,
          height: sz + 8,
          sortY,
          hitbox: {
            offsetX: 10,
            offsetY: sz - 6,
            width: sz - 20,
            height: 10,
          },
          occludable: false,
          shadowRadiusX: 20,
        };

      default:
        return {
          x: obj.x,
          y: obj.y - 6,
          width: sz,
          height: sz + 6,
          sortY,
          hitbox: {
            offsetX: sz * 0.5 - 9,
            offsetY: sz - 8,
            width: 18,
            height: 9,
          },
          occludable: false,
          shadowRadiusX: 14,
        };
    }
  }

  private construirIndiceColisaoCenario(): void {
    this.sceneryHitboxGrid.clear();
    for (const obj of this.cenarioObjetos) {
      if (obj.isDecal) continue;
      const meta = this.getSceneryMetadata(obj);
      if (meta.hitbox.width <= 0 || meta.hitbox.height <= 0) continue;

      const box = {
        x: meta.x + meta.hitbox.offsetX,
        y: meta.y + meta.hitbox.offsetY,
        width: meta.hitbox.width,
        height: meta.hitbox.height,
      };

      const startCellX = Math.floor(box.x / this.hitboxCellSize);
      const endCellX = Math.floor((box.x + box.width) / this.hitboxCellSize);
      const startCellY = Math.floor(box.y / this.hitboxCellSize);
      const endCellY = Math.floor((box.y + box.height) / this.hitboxCellSize);

      for (let cy = startCellY; cy <= endCellY; cy++) {
        for (let cx = startCellX; cx <= endCellX; cx++) {
          const key = `${cx},${cy}`;
          let bucket = this.sceneryHitboxGrid.get(key);
          if (!bucket) {
            bucket = [];
            this.sceneryHitboxGrid.set(key, bucket);
          }
          bucket.push(box);
        }
      }
    }

    // Registra as bases sólidas dos monumentos dos biomas e das tendas/líderes/placar do Hub
    const landmarkBoxes = [
      ...this.hubLandmarks.getCollisionHitboxes(),
      ...this.bambooLandmarks.getCollisionHitboxes(),
      ...this.tanookiLandmarks.getCollisionHitboxes(),
      ...this.snowLandmarks.getCollisionHitboxes(),
      ...this.lavaLandmarks.getCollisionHitboxes(),
      ...this.lotusLandmarks.getCollisionHitboxes(),
      ...this.archerBeachLandmarks.getCollisionHitboxes(),
      ...this.beachLandmarks.getCollisionHitboxes(),
      ...this.teamCamps.getCollisionHitboxes(),
      ...this.villagerManager.getCollisionHitboxes(),
      ...this.interactionManager.getSignpostCollisionHitboxes(),
    ];
    for (const box of landmarkBoxes) {
      const startCellX = Math.floor(box.x / this.hitboxCellSize);
      const endCellX = Math.floor((box.x + box.width) / this.hitboxCellSize);
      const startCellY = Math.floor(box.y / this.hitboxCellSize);
      const endCellY = Math.floor((box.y + box.height) / this.hitboxCellSize);

      for (let cy = startCellY; cy <= endCellY; cy++) {
        for (let cx = startCellX; cx <= endCellX; cx++) {
          const key = `${cx},${cy}`;
          let bucket = this.sceneryHitboxGrid.get(key);
          if (!bucket) {
            bucket = [];
            this.sceneryHitboxGrid.set(key, bucket);
          }
          bucket.push(box);
        }
      }
    }
  }

  public toYSortableSceneryEntity(obj: SceneryEntity, camera: Camera): YSortableEntity {
    const meta = this.getSceneryMetadata(obj);
    return {
      id: obj.id,
      x: meta.x,
      y: meta.y,
      width: meta.width,
      height: meta.height,
      sortY: meta.sortY,
      hitbox: meta.hitbox,
      occludable: meta.occludable,
      shadowRadiusX: meta.shadowRadiusX,
      render: (ctx: CanvasRenderingContext2D) => {
        this.renderSceneryEntity(ctx, obj, camera);
      },
    };
  }

  public verificarPassabilidade(x: number, y: number, largura: number, altura: number): boolean {
    const mapWidth = this.COLS * this.TILE_SIZE;
    const mapHeight = this.ROWS * this.TILE_SIZE;

    if (x < 0 || y < 0 || x + largura > mapWidth || y + altura > mapHeight) return false;

    const colInicio = Math.floor(x / this.TILE_SIZE);
    const colFim = Math.floor((x + largura) / this.TILE_SIZE);
    const rowInicio = Math.floor(y / this.TILE_SIZE);
    const rowFim = Math.floor((y + altura) / this.TILE_SIZE);

    for (let r = rowInicio; r <= rowFim; r++) {
      for (let c = colInicio; c <= colFim; c++) {
        if (!this.isWalkable(c, r)) {
          return false;
        }
      }
    }

    // Validação de colisão apenas na hitbox de base das árvores, pilares e edifícios
    const startCellX = Math.floor(x / this.hitboxCellSize);
    const endCellX = Math.floor((x + largura) / this.hitboxCellSize);
    const startCellY = Math.floor(y / this.hitboxCellSize);
    const endCellY = Math.floor((y + altura) / this.hitboxCellSize);

    for (let cy = startCellY; cy <= endCellY; cy++) {
      for (let cx = startCellX; cx <= endCellX; cx++) {
        const bucket = this.sceneryHitboxGrid.get(`${cx},${cy}`);
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i++) {
          const b = bucket[i];
          if (
            x < b.x + b.width &&
            x + largura > b.x &&
            y < b.y + b.height &&
            y + altura > b.y
          ) {
            return false;
          }
        }
      }
    }

    return true;
  }

  // 1. Distant Horizon & Ocean Surrounding the Island (Layered Parallax Panorama)
  public renderOceanAndHorizon(ctx: CanvasRenderingContext2D, camera: Camera, w: number = 800, h: number = 450): void {
    const mapPixelW = this.COLS * this.TILE_SIZE;
    const mapPixelH = this.ROWS * this.TILE_SIZE;

    // Check if camera is looking outside or near map borders (with smooth buffer)
    const isNearEdge = camera.x < 320 || camera.y < 320 || (camera.x + w) > (mapPixelW - 320) || (camera.y + h) > (mapPixelH - 320);
    if (!isNearEdge) return;

    ctx.save();
    const time = Date.now() / 1000;

    // Deep ocean background cached in OffscreenCanvas (zero per-frame linearGradient allocation)
    if (!this.oceanBgCache || this.oceanBgCache.w !== w || this.oceanBgCache.h !== h) {
      const { canvas: bgCanvas, ctx: bgCtx } = this.createScratchCanvas(w, h);
      const oceanGrad = bgCtx.createLinearGradient(0, 0, 0, h);
      oceanGrad.addColorStop(0, '#034a7d');
      oceanGrad.addColorStop(0.4, '#0267a3');
      oceanGrad.addColorStop(0.7, '#0889bf');
      oceanGrad.addColorStop(1, '#0e7490');
      bgCtx.fillStyle = oceanGrad;
      bgCtx.fillRect(0, 0, w, h);
      this.oceanBgCache = { canvas: bgCanvas, w, h };
    }
    ctx.drawImage(this.oceanBgCache.canvas as CanvasImageSource, 0, 0);

    // Subtle horizontal ocean swell lines
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    for (let i = 0; i < 6; i++) {
      const lineY = ((time * 8 + i * 75) % (h + 60)) - 30;
      ctx.fillRect(0, lineY, w, 2 + Math.abs(Math.sin(time + i)) * 1.5);
    }

    // Far-distance mountains / Sacred Peak (Mt. Fuji silhouette with atmospheric haze)
    if (camera.y < 400) {
      const mtnX = 400 - (camera.x * 0.12);
      const mtnY = 130 - (camera.y * 0.14);

      // Layer 1: Distant soft morning sky glow
      const skyMist = ctx.createRadialGradient(mtnX, mtnY + 20, 10, mtnX, mtnY + 20, 260);
      skyMist.addColorStop(0, 'rgba(254, 215, 170, 0.25)'); // Warm sunrise apricot
      skyMist.addColorStop(0.6, 'rgba(244, 114, 182, 0.12)'); // Sakura dawn mist
      skyMist.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = skyMist;
      ctx.fillRect(0, 0, w, h);

      // Layer 2: Floating distant cumulus clouds
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      for (let c = 0; c < 4; c++) {
        const cloudX = (((time * 5 + c * 240) - camera.x * 0.08) % (w + 200)) - 100;
        const cloudY = mtnY - 50 + c * 18;
        ctx.beginPath();
        ctx.ellipse(cloudX, cloudY, 48, 14, 0, 0, Math.PI * 2);
        ctx.ellipse(cloudX + 22, cloudY - 5, 34, 16, 0, 0, Math.PI * 2);
        ctx.ellipse(cloudX - 20, cloudY + 2, 28, 12, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Layer 3: Grand Sacred Peak Silhouette (Majestic volcano / Mt. Fuji with aerial perspective)
      const peakGrad = ctx.createLinearGradient(mtnX, mtnY - 65, mtnX, mtnY + 90);
      peakGrad.addColorStop(0, 'rgba(71, 85, 105, 0.36)'); // Soft periwinkle-slate at apex
      peakGrad.addColorStop(0.6, 'rgba(51, 65, 85, 0.44)');
      peakGrad.addColorStop(1, 'rgba(30, 41, 59, 0.52)'); // Grounded base slate
      ctx.fillStyle = peakGrad;
      ctx.beginPath();
      ctx.moveTo(mtnX - 240, mtnY + 90);
      ctx.quadraticCurveTo(mtnX - 120, mtnY + 30, mtnX - 45, mtnY - 55);
      ctx.lineTo(mtnX - 20, mtnY - 65);
      ctx.lineTo(mtnX + 20, mtnY - 65);
      ctx.quadraticCurveTo(mtnX + 120, mtnY + 30, mtnX + 240, mtnY + 90);
      ctx.closePath();
      ctx.fill();

      // Sacred Peak Snowcap with morning light
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.beginPath();
      ctx.moveTo(mtnX - 45, mtnY - 55);
      ctx.lineTo(mtnX - 20, mtnY - 65);
      ctx.lineTo(mtnX + 20, mtnY - 65);
      ctx.lineTo(mtnX + 45, mtnY - 55);
      ctx.lineTo(mtnX + 28, mtnY - 38);
      ctx.lineTo(mtnX + 12, mtnY - 44);
      ctx.lineTo(mtnX, mtnY - 36);
      ctx.lineTo(mtnX - 14, mtnY - 45);
      ctx.lineTo(mtnX - 30, mtnY - 38);
      ctx.closePath();
      ctx.fill();

      // Layer 4: Intermediate rolling mountain ridges with cedar tree silhouettes
      const ridgeGrad = ctx.createLinearGradient(mtnX, mtnY + 25, mtnX, mtnY + 110);
      ridgeGrad.addColorStop(0, 'rgba(30, 41, 59, 0.48)');
      ridgeGrad.addColorStop(1, 'rgba(15, 23, 42, 0.62)');
      ctx.fillStyle = ridgeGrad;
      ctx.beginPath();
      ctx.moveTo(mtnX - 360, mtnY + 110);
      ctx.quadraticCurveTo(mtnX - 180, mtnY + 40, mtnX - 80, mtnY + 60);
      ctx.quadraticCurveTo(mtnX + 20, mtnY + 75, mtnX + 130, mtnY + 50);
      ctx.quadraticCurveTo(mtnX + 260, mtnY + 25, mtnX + 380, mtnY + 110);
      ctx.closePath();
      ctx.fill();

      // Atmospheric mist belt between ridges
      const mistBelt = ctx.createLinearGradient(0, mtnY + 50, 0, mtnY + 90);
      mistBelt.addColorStop(0, 'rgba(255, 255, 255, 0)');
      mistBelt.addColorStop(0.5, 'rgba(241, 245, 249, 0.28)');
      mistBelt.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = mistBelt;
      ctx.fillRect(0, mtnY + 50, w, 40);

      // Rayleigh atmospheric haze softening horizon line
      const horizonMist = ctx.createLinearGradient(0, mtnY + 75, 0, mtnY + 125);
      horizonMist.addColorStop(0, 'rgba(203, 213, 225, 0.22)');
      horizonMist.addColorStop(1, 'rgba(203, 213, 225, 0)');
      ctx.fillStyle = horizonMist;
      ctx.fillRect(0, mtnY + 75, w, 50);
    }

    // 2. Far-distance Volcanic Caldera & Desert Mesas (South horizon vista)
    if (camera.y + h > mapPixelH - 360) {
      const southCamProgress = Math.max(0, Math.min(1, ((camera.y + h) - (mapPixelH - 360)) / 220));
      const sY = h - 60 + (1 - southCamProgress) * 40;
      const sCenter = 400 - (camera.x * 0.08);

      // Warm sunset sky glow across southern sea
      const southGlow = ctx.createLinearGradient(0, sY - 90, 0, h);
      southGlow.addColorStop(0, 'rgba(255, 255, 255, 0)');
      southGlow.addColorStop(0.5, 'rgba(249, 115, 22, 0.18)');
      southGlow.addColorStop(1, 'rgba(185, 28, 28, 0.28)');
      ctx.fillStyle = southGlow;
      ctx.fillRect(0, sY - 90, w, 90 + (h - sY));

      // Distant rolling desert mesa silhouette
      ctx.fillStyle = 'rgba(120, 53, 15, 0.38)';
      ctx.beginPath();
      ctx.moveTo(sCenter - 380, h);
      ctx.lineTo(sCenter - 280, sY + 12);
      ctx.lineTo(sCenter - 140, sY + 12);
      ctx.lineTo(sCenter - 90, sY + 28);
      ctx.lineTo(sCenter + 40, sY + 28);
      ctx.lineTo(sCenter + 90, sY + 45);
      ctx.lineTo(sCenter + 380, h);
      ctx.closePath();
      ctx.fill();

      // Distant Twin Volcanic Caldera Ridge (Mount Oni)
      ctx.fillStyle = 'rgba(28, 25, 23, 0.52)';
      ctx.beginPath();
      ctx.moveTo(sCenter - 340, h);
      ctx.lineTo(sCenter - 180, sY - 24);
      ctx.lineTo(sCenter - 110, sY - 8); // Caldera dip
      ctx.lineTo(sCenter - 30, sY - 32); // Main volcanic peak
      ctx.lineTo(sCenter + 120, sY + 18);
      ctx.lineTo(sCenter + 340, h);
      ctx.closePath();
      ctx.fill();

      // Molten orange glow inside caldera dip
      ctx.fillStyle = 'rgba(249, 115, 22, 0.38)';
      ctx.beginPath();
      ctx.ellipse(sCenter - 110, sY - 8, 20, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Far-distance Tranquil Coral Islets & Sunken Torii (West horizon vista)
    if (camera.x < 360) {
      const westProgress = Math.max(0, Math.min(1, (360 - camera.x) / 220));
      const wX = 110 - (1 - westProgress) * 50;
      const wY = 225 - (camera.y * 0.08);

      // Turquoise ocean mist
      const westMist = ctx.createRadialGradient(wX + 40, wY, 10, wX + 40, wY, 210);
      westMist.addColorStop(0, 'rgba(45, 212, 191, 0.22)');
      westMist.addColorStop(1, 'rgba(45, 212, 191, 0)');
      ctx.fillStyle = westMist;
      ctx.fillRect(0, 0, w, h);

      // Distant coral atoll islet silhouette
      ctx.fillStyle = 'rgba(15, 23, 42, 0.38)';
      ctx.beginPath();
      ctx.ellipse(wX + 40, wY + 28, 75, 12, 0, 0, Math.PI * 2);
      ctx.fill();

      // Distant Torii Gate silhouette in the sea
      ctx.fillStyle = 'rgba(30, 41, 59, 0.5)';
      ctx.fillRect(wX + 30, wY + 6, 2.5, 20);
      ctx.fillRect(wX + 48, wY + 6, 2.5, 20);
      ctx.fillRect(wX + 26, wY + 10, 28, 2);
      ctx.fillRect(wX + 24, wY + 5, 32, 2.5);
    }

    // 4. Far-distance Stadium Pagoda & East Ridge (East horizon vista)
    if (camera.x + w > mapPixelW - 360) {
      const eastProgress = Math.max(0, Math.min(1, ((camera.x + w) - (mapPixelW - 360)) / 220));
      const eX = w - 110 + (1 - eastProgress) * 50;
      const eY = 220 - (camera.y * 0.08);

      // Amber festival dawn glow
      const eastMist = ctx.createRadialGradient(eX, eY, 10, eX, eY, 210);
      eastMist.addColorStop(0, 'rgba(251, 191, 36, 0.22)');
      eastMist.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = eastMist;
      ctx.fillRect(0, 0, w, h);

      // Distant rolling mountain silhouette
      ctx.fillStyle = 'rgba(30, 41, 59, 0.42)';
      ctx.beginPath();
      ctx.moveTo(eX - 120, h);
      ctx.quadraticCurveTo(eX - 50, eY + 30, eX, eY + 45);
      ctx.quadraticCurveTo(eX + 70, eY + 60, eX + 130, h);
      ctx.closePath();
      ctx.fill();

      // Distant Pagoda Tower silhouette
      ctx.fillStyle = 'rgba(15, 23, 42, 0.5)';
      ctx.fillRect(eX - 6, eY + 6, 12, 34);
      // 3 roof eaves
      ctx.beginPath();
      ctx.moveTo(eX - 14, eY + 30); ctx.lineTo(eX, eY + 25); ctx.lineTo(eX + 14, eY + 30);
      ctx.moveTo(eX - 12, eY + 18); ctx.lineTo(eX, eY + 13); ctx.lineTo(eX + 12, eY + 18);
      ctx.moveTo(eX - 9, eY + 6); ctx.lineTo(eX, eY + 2); ctx.lineTo(eX + 9, eY + 6);
      ctx.strokeStyle = 'rgba(28, 20, 14, 0.55)';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    // Ambient ocean swells and deep-water shimmer beyond the island perimeter
    const waveSin = Math.sin(time * 2.5);
    const waveCos = Math.cos(time * 2.1);

    // Deep water ambient ripple lines across visible open water
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 2.0;

    // Distant water shimmer bands near perimeter zones
    if (camera.y < 120) {
      const seaY = Math.max(0, 0 - camera.y);
      ctx.beginPath();
      for (let x = 0; x < w; x += 48) {
        const offY = seaY - 12 + Math.sin(time * 2.2 + x * 0.05) * 3.5;
        ctx.moveTo(x + 4, offY);
        ctx.quadraticCurveTo(x + 24, offY + 3, x + 44, offY);
      }
      ctx.stroke();
    }

    if (camera.y + h > mapPixelH - 120) {
      const seaY = mapPixelH - camera.y;
      ctx.beginPath();
      for (let x = 0; x < w; x += 48) {
        const offY = seaY + 14 + Math.cos(time * 2.2 + x * 0.05) * 3.5;
        ctx.moveTo(x + 4, offY);
        ctx.quadraticCurveTo(x + 24, offY - 3, x + 44, offY);
      }
      ctx.stroke();
    }

    if (camera.x < 120) {
      const seaX = Math.max(0, 0 - camera.x);
      ctx.beginPath();
      for (let y = 0; y < h; y += 48) {
        const offX = seaX - 12 + Math.sin(time * 2.0 + y * 0.05) * 3.5;
        ctx.moveTo(offX, y + 4);
        ctx.quadraticCurveTo(offX + 3, y + 24, offX, y + 44);
      }
      ctx.stroke();
    }

    if (camera.x + w > mapPixelW - 120) {
      const seaX = mapPixelW - camera.x;
      ctx.beginPath();
      for (let y = 0; y < h; y += 48) {
        const offX = seaX + 14 + Math.cos(time * 2.0 + y * 0.05) * 3.5;
        ctx.moveTo(offX, y + 4);
        ctx.quadraticCurveTo(offX - 3, y + 24, offX, y + 44);
      }
      ctx.stroke();
    }

    ctx.restore();
  }

  private buildTerrainChunk(chunkC: number, chunkR: number): {
    canvas: OffscreenCanvas | HTMLCanvasElement;
    hasAnimatedTiles: boolean;
    lastFrame: number;
  } {
    const sz = this.TILE_SIZE;
    const tiles = this.terrainChunkTiles;
    const startCol = chunkC * tiles;
    const startRow = chunkR * tiles;
    const endCol = Math.min(this.COLS, startCol + tiles);
    const endRow = Math.min(this.ROWS, startRow + tiles);
    const chunkW = (endCol - startCol) * sz;
    const chunkH = (endRow - startRow) * sz;

    const { canvas, ctx } = this.createScratchCanvas(chunkW, chunkH);
    const chunkCtx = ctx as CanvasRenderingContext2D;
    let hasAnimatedTiles = false;

    for (let r = startRow; r < endRow; r++) {
      for (let c = startCol; c < endCol; c++) {
        const posX = (c - startCol) * sz;
        const posY = (r - startRow) * sz;
        const tile = this.mapaMatriz[r][c] as TileType;
        const biome = this.getLegacyBiomeAt(c, r);

        if (tile === TileType.DEEP_WATER || tile === TileType.SHALLOW_WATER || tile === TileType.LAVA) {
          hasAnimatedTiles = true;
          continue;
        }

        if (tile === TileType.MOUNTAIN_WALL) {
          this.desenharBlocoMontanha(chunkCtx, posX, posY, sz, biome, r, c);
          continue;
        }

        this.tileRenderer.drawTile(chunkCtx, tile, c, r, posX, posY, 0);

        // Pass 1.5: Sombras direcionais de penhasco pré-assadas no chunk estático
        const hasCliffTop = r > 0 && this.mapaMatriz[r - 1][c] === TileType.MOUNTAIN_WALL;
        const hasCliffLeft = c > 0 && this.mapaMatriz[r][c - 1] === TileType.MOUNTAIN_WALL;
        const hasCliffTopLeft =
          r > 0 &&
          c > 0 &&
          this.mapaMatriz[r - 1][c - 1] === TileType.MOUNTAIN_WALL &&
          !hasCliffTop &&
          !hasCliffLeft;

        if (hasCliffTop || hasCliffLeft || hasCliffTopLeft) {
          chunkCtx.save();
          if (hasCliffTop) {
            chunkCtx.fillStyle = 'rgba(15, 23, 42, 0.52)';
            chunkCtx.fillRect(posX, posY, sz, 3.5);
            const cliffShadow = chunkCtx.createLinearGradient(posX, posY, posX + 8, posY + 18);
            cliffShadow.addColorStop(0, 'rgba(30, 41, 59, 0.38)');
            cliffShadow.addColorStop(0.55, 'rgba(30, 41, 59, 0.16)');
            cliffShadow.addColorStop(1, 'rgba(30, 41, 59, 0)');
            chunkCtx.fillStyle = cliffShadow;
            chunkCtx.beginPath();
            chunkCtx.moveTo(posX, posY);
            chunkCtx.lineTo(posX + sz, posY);
            chunkCtx.lineTo(posX + sz + 8, posY + 18);
            chunkCtx.lineTo(posX + 8, posY + 18);
            chunkCtx.closePath();
            chunkCtx.fill();
          }
          if (hasCliffLeft) {
            chunkCtx.fillStyle = 'rgba(15, 23, 42, 0.45)';
            chunkCtx.fillRect(posX, posY, 3, sz);
            const eastShadow = chunkCtx.createLinearGradient(posX, posY, posX + 14, posY + 6);
            eastShadow.addColorStop(0, 'rgba(30, 41, 59, 0.32)');
            eastShadow.addColorStop(0.7, 'rgba(30, 41, 59, 0.12)');
            eastShadow.addColorStop(1, 'rgba(30, 41, 59, 0)');
            chunkCtx.fillStyle = eastShadow;
            chunkCtx.fillRect(posX, posY, 14, sz);
          }
          if (hasCliffTopLeft) {
            chunkCtx.fillStyle = 'rgba(30, 41, 59, 0.2)';
            chunkCtx.beginPath();
            chunkCtx.ellipse(posX + 4, posY + 4, 8, 8, 0, 0, Math.PI * 2);
            chunkCtx.fill();
          }
          if (biome === 'NEVE') {
            chunkCtx.fillStyle = '#f8fafc';
            chunkCtx.beginPath();
            chunkCtx.moveTo(posX + 4, posY); chunkCtx.lineTo(posX + 12, posY + 3.5); chunkCtx.lineTo(posX + 20, posY);
            chunkCtx.moveTo(posX + 28, posY); chunkCtx.lineTo(posX + 36, posY + 4); chunkCtx.lineTo(posX + 44, posY);
            chunkCtx.fill();
          } else if (biome === 'DESERTO') {
            chunkCtx.fillStyle = 'rgba(245, 158, 11, 0.6)';
            chunkCtx.fillRect(posX + 6, posY, 12, 2.5);
            chunkCtx.fillRect(posX + 26, posY, 14, 2);
          } else if (biome === 'LAVA') {
            chunkCtx.fillStyle = '#1c1917';
            chunkCtx.fillRect(posX + 8, posY, 10, 2);
            chunkCtx.fillRect(posX + 28, posY, 12, 2);
          } else {
            chunkCtx.fillStyle = '#15803d';
            for (let b = 6; b < sz - 6; b += 12) {
              chunkCtx.fillRect(posX + b, posY, 2.5, 3.5);
              chunkCtx.fillRect(posX + b + 2.5, posY, 2, 4.5);
              chunkCtx.fillRect(posX + b + 5, posY, 1.5, 2);
            }
          }
          chunkCtx.restore();
        }
      }
    }

    // Evicção LRU leve para manter memória enxuta (máx 36 chunks em cache)
    if (this.terrainChunkCache.size >= 36) {
      let oldestKey: string | null = null;
      let oldestFrame = Infinity;
      for (const [k, v] of this.terrainChunkCache) {
        if (v.lastFrame < oldestFrame) {
          oldestFrame = v.lastFrame;
          oldestKey = k;
        }
      }
      if (oldestKey) this.terrainChunkCache.delete(oldestKey);
    }

    const entry = { canvas, hasAnimatedTiles, lastFrame: this.terrainFrameCounter };
    this.terrainChunkCache.set(`${chunkC},${chunkR}`, entry);
    return entry;
  }

  // 2. Ground & Water Terrain via Chunk Cache + Animated Water/Lava Tiles
  public renderGround(
    ctx: CanvasRenderingContext2D,
    camera: Camera,
    timeMs: number = performance.now(),
    visibleBounds?: VisibleTileBounds,
    viewW: number = 800,
    viewH: number = 450
  ): void {
    if (!this.mapaMatriz.length) {
      this.gerarMundo();
    }

    this.terrainFrameCounter++;
    const sz = this.TILE_SIZE;
    ctx.save();
    ctx.imageSmoothingEnabled = false;

    const camX = Math.round(camera.x);
    const camY = Math.round(camera.y);

    const colInicio = visibleBounds ? visibleBounds.startCol : Math.max(0, Math.floor(camX / sz) - 2);
    const colFim = visibleBounds ? visibleBounds.endCol : Math.min(this.COLS, Math.ceil((camX + viewW) / sz) + 2);
    const rowInicio = visibleBounds ? visibleBounds.startRow : Math.max(0, Math.floor(camY / sz) - 2);
    const rowFim = visibleBounds ? visibleBounds.endRow : Math.min(this.ROWS, Math.ceil((camY + viewH) / sz) + 2);

    const tilesPerChunk = this.terrainChunkTiles;
    const chunkColStart = Math.max(0, Math.floor(colInicio / tilesPerChunk));
    const chunkColEnd = Math.min(Math.ceil(this.COLS / tilesPerChunk) - 1, Math.floor(Math.max(0, colFim - 1) / tilesPerChunk));
    const chunkRowStart = Math.max(0, Math.floor(rowInicio / tilesPerChunk));
    const chunkRowEnd = Math.min(Math.ceil(this.ROWS / tilesPerChunk) - 1, Math.floor(Math.max(0, rowFim - 1) / tilesPerChunk));

    let anyAnimatedChunkVisible = false;

    for (let cr = chunkRowStart; cr <= chunkRowEnd; cr++) {
      for (let cc = chunkColStart; cc <= chunkColEnd; cc++) {
        const key = `${cc},${cr}`;
        let chunk = this.terrainChunkCache.get(key);
        if (!chunk) {
          chunk = this.buildTerrainChunk(cc, cr);
        } else {
          chunk.lastFrame = this.terrainFrameCounter;
        }
        if (chunk.hasAnimatedTiles) anyAnimatedChunkVisible = true;
        const worldX = cc * tilesPerChunk * sz - camX;
        const worldY = cr * tilesPerChunk * sz - camY;
        ctx.drawImage(chunk.canvas as CanvasImageSource, worldX, worldY);
      }
    }

    // Pass 2: Desenha apenas tiles animados (água/lava/cachoeira) nos chunks visíveis que contêm água/lava
    if (anyAnimatedChunkVisible) {
      for (let r = rowInicio; r < rowFim; r++) {
        const row = this.mapaMatriz[r];
        if (!row) continue;
        for (let c = colInicio; c < colFim; c++) {
          const tile = row[c] as TileType;
          if (tile !== TileType.DEEP_WATER && tile !== TileType.SHALLOW_WATER && tile !== TileType.LAVA) {
            continue;
          }
          const posX = c * sz - camX;
          const posY = r * sz - camY;
          const biome = this.getLegacyBiomeAt(c, r);

          if (tile === TileType.DEEP_WATER && r > 0 && this.mapaMatriz[r - 1][c] === TileType.MOUNTAIN_WALL && biome !== 'LAVA') {
            this.desenharCachoeira(ctx, posX, posY, sz);
          } else {
            const effectiveTile: TileType =
              tile === TileType.DEEP_WATER && biome === 'LAVA' ? TileType.LAVA : tile;
            this.tileRenderer.drawTile(ctx, effectiveTile, c, r, posX, posY, timeMs);
          }
        }
      }
    }

    ctx.restore();
  }

  // Trilha de terra batida compactada (flancos das avenidas e caminhos rústicos)
  private desenharSuperficieTrilhaTerra(ctx: CanvasRenderingContext2D, r: number, c: number, x: number, y: number, sz: number, biome: string): void {
    ctx.save();
    // Cor base terrosa harmonizada com o bioma
    ctx.fillStyle = biome === 'NEVE' ? '#94a3b8' : (biome === 'LAVA' ? '#451a03' : '#b45309');
    ctx.fillRect(x, y, sz, sz);

    // Corpo de terra com nuances orgânicas
    ctx.fillStyle = biome === 'NEVE' ? '#cbd5e1' : (biome === 'LAVA' ? '#78350f' : '#d97706');
    for (let py = 0; py < sz; py += 6) {
      ctx.fillRect(x, y + py, sz, 4.5);
    }

    // Micropigmentos e seixos de cascalho batido
    const prng = (seed: number) => {
      const v = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
      return v - Math.floor(v);
    };
    ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
    for (let i = 0; i < 6; i++) {
      const px = Math.floor(prng(r * 31.1 + c * 17.3 + i * 5.2) * (sz - 6)) + 3;
      const py = Math.floor(prng(c * 23.7 + r * 19.1 + i * 7.4) * (sz - 6)) + 3;
      ctx.fillRect(x + px, y + py, 2.5, 1.8);
    }
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    for (let i = 0; i < 4; i++) {
      const px = Math.floor(prng(r * 41.3 + c * 13.9 + i * 9.1) * (sz - 6)) + 3;
      const py = Math.floor(prng(c * 19.9 + r * 29.3 + i * 11.2) * (sz - 6)) + 3;
      ctx.fillRect(x + px, y + py, 2, 1.2);
    }
    ctx.restore();
  }

  // Água rasa costeira turquesa com recifes e caústicas solares suaves
  private desenharAguaRasa(ctx: CanvasRenderingContext2D, r: number, c: number, x: number, y: number, sz: number): void {
    ctx.save();
    const time = Date.now() / 950;
    const wave = Math.sin(time * 2.0 + r * 0.45 + c * 0.35) * 1.5;

    // Fundo turquesa de maré baixa
    ctx.fillStyle = '#06b6d4';
    ctx.fillRect(x, y, sz, sz);

    // Prateleira rasa com reflexo ciano solar
    ctx.fillStyle = '#22d3ee';
    for (let py = 0; py < sz; py += 8) {
      ctx.fillRect(x, y + py, sz, 4.8);
    }

    // Ondulação suave de espuma translúcida
    ctx.fillStyle = 'rgba(207, 250, 254, 0.45)';
    ctx.beginPath();
    ctx.arc(x + sz * 0.5 + wave, y + sz * 0.5, sz * 0.32, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // Areia dourada da praia costeira com micro-conchas e brilho suave
  private desenharAreiaPraia(ctx: CanvasRenderingContext2D, r: number, c: number, x: number, y: number, sz: number): void {
    if (this.texturas.areia) {
      ctx.drawImage(this.texturas.areia, x, y, sz, sz);
    } else {
      ctx.fillStyle = '#fde047';
      ctx.fillRect(x, y, sz, sz);
    }
  }

  // Authentic Japanese garden stepping stone paths (Tobi-ishi), Hinoki cedar decking & biome-tailored surfaces
  private desenharSuperficieCaminho(ctx: CanvasRenderingContext2D, r: number, c: number, x: number, y: number, sz: number, biome: string): void {
    const isPathOrBridge = (row: number, col: number) => {
      if (row < 0 || row >= this.ROWS || col < 0 || col >= this.COLS) return false;
      const t = this.mapaMatriz[row][col];
      return t === TileType.STONE_PATH || t === TileType.DIRT_PATH || t === TileType.WOOD_BRIDGE;
    };

    const topConn = isPathOrBridge(r - 1, c);
    const bottomConn = isPathOrBridge(r + 1, c);
    const leftConn = isPathOrBridge(r, c - 1);
    const rightConn = isPathOrBridge(r, c + 1);

    ctx.save();

    // 1. JAPANESE CEDAR & HINOKI WOODEN DECK (Yoichi's Island in Lago Lotus)
    if (biome === 'LAGO_LOTUS') {
      if (this.texturas.deckMadeira) {
        ctx.drawImage(this.texturas.deckMadeira, x, y, sz, sz);
      } else {
        // Procedural fall-back: Hinoki cedar planks with woodgrain & wrought nails
        ctx.fillStyle = '#6e3c17';
        ctx.fillRect(x, y, sz, sz);
        const plankH = 16;
        for (let py = 0; py < sz; py += plankH) {
          ctx.fillStyle = (py / plankH) % 2 === 0 ? '#8c4e20' : '#81461c';
          ctx.fillRect(x, y + py, sz, plankH - 1.5);
          ctx.fillStyle = 'rgba(255, 237, 213, 0.18)';
          ctx.fillRect(x, y + py, sz, 1);
          ctx.fillStyle = '#2a1405';
          ctx.fillRect(x, y + py + plankH - 1.5, sz, 1.5);
        }
      }

      // Perimeter framing fascia boards & mooring bollards when bordering water
      const isWater = (row: number, col: number) => {
        if (row < 0 || row >= this.ROWS || col < 0 || col >= this.COLS) return false;
        const t = this.mapaMatriz[row][col];
        return t === TileType.DEEP_WATER || t === TileType.SHALLOW_WATER;
      };

      const topWater = isWater(r - 1, c);
      const bottomWater = isWater(r + 1, c);
      const leftWater = isWater(r, c - 1);
      const rightWater = isWater(r, c + 1);

      // Cedar fascia edge boards
      if (topWater) {
        ctx.fillStyle = '#4a250e';
        ctx.fillRect(x, y, sz, 3);
        ctx.fillStyle = 'rgba(254, 215, 170, 0.35)';
        ctx.fillRect(x, y, sz, 1);
      }
      if (bottomWater) {
        // Drop shadow onto lake water beneath dock
        ctx.fillStyle = 'rgba(2, 44, 34, 0.6)';
        ctx.fillRect(x, y + sz, sz, 4);
        ctx.fillStyle = '#2c1405';
        ctx.fillRect(x, y + sz - 3, sz, 3);
        ctx.fillStyle = 'rgba(254, 215, 170, 0.2)';
        ctx.fillRect(x, y + sz - 3, sz, 1);
      }
      if (leftWater) {
        ctx.fillStyle = '#3d1e0a';
        ctx.fillRect(x, y, 3, sz);
        ctx.fillStyle = 'rgba(254, 215, 170, 0.25)';
        ctx.fillRect(x, y, 1, sz);
      }
      if (rightWater) {
        ctx.fillStyle = '#2c1405';
        ctx.fillRect(x + sz - 3, y, 3, sz);
      }

      // Corner mooring bollards at external dock corners facing lake
      const drawMooringPost = (bx: number, by: number) => {
        // Shadow
        ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
        ctx.beginPath();
        ctx.ellipse(bx + 1.5, by + 2, 4, 3, 0, 0, Math.PI * 2);
        ctx.fill();
        // Post body (carved dark cedar / wrought iron)
        ctx.fillStyle = '#2c1405';
        ctx.beginPath();
        ctx.ellipse(bx, by, 3.8, 3.8, 0, 0, Math.PI * 2);
        ctx.fill();
        // Brass cap
        ctx.fillStyle = '#d97706';
        ctx.beginPath();
        ctx.ellipse(bx, by - 0.5, 2.5, 2.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fde68a';
        ctx.fillRect(bx - 0.8, by - 1.2, 1.6, 1.2);
      };

      if (topWater && leftWater) drawMooringPost(x + 5, y + 5);
      if (topWater && rightWater) drawMooringPost(x + sz - 5, y + 5);
      if (bottomWater && leftWater) drawMooringPost(x + 5, y + sz - 5);
      if (bottomWater && rightWater) drawMooringPost(x + sz - 5, y + sz - 5);

      ctx.restore();
      return;
    }

    // 2. URBAN SLATE PAVEMENT WITH FINE SAND JOINTS (Cidade Skate)
    if (biome === 'CIDADE_SKATE') {
      if (this.texturas.cidadeSkate) {
        ctx.drawImage(this.texturas.cidadeSkate, x, y, sz, sz);
      } else {
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(x, y, sz, sz);
      }

      // Slate pavement slab expansion joints filled with fine aggregate sand
      ctx.strokeStyle = '#18110b';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(x + 1.5, y + 1.5, sz - 3, sz - 3);

      // Mortar cross divider
      ctx.beginPath();
      ctx.moveTo(x + sz / 2, y + 1.5); ctx.lineTo(x + sz / 2, y + sz - 1.5);
      ctx.moveTo(x + 1.5, y + sz / 2); ctx.lineTo(x + sz - 1.5, y + sz / 2);
      ctx.stroke();

      // Fine sand joint speckling
      ctx.fillStyle = 'rgba(148, 163, 184, 0.45)';
      ctx.fillRect(x + sz / 2 - 0.5, y + 8, 1, 3);
      ctx.fillRect(x + sz / 2 - 0.5, y + 26, 1, 4);
      ctx.fillRect(x + 10, y + sz / 2 - 0.5, 4, 1);
      ctx.fillRect(x + 30, y + sz / 2 - 0.5, 3, 1);

      // Golden safety trail centerline marker
      if (topConn && bottomConn) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.4)';
        ctx.fillRect(x + sz / 2 - 2, y + 3, 4, sz - 6);
        ctx.fillStyle = 'rgba(250, 204, 21, 0.85)';
        ctx.fillRect(x + sz / 2 - 1.5, y + 3, 3, sz - 6);
      } else if (leftConn && rightConn) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.4)';
        ctx.fillRect(x + 3, y + sz / 2 - 2, sz - 6, 4);
        ctx.fillStyle = 'rgba(250, 204, 21, 0.85)';
        ctx.fillRect(x + 3, y + sz / 2 - 1.5, sz - 6, 3);
      } else if (topConn || bottomConn || leftConn || rightConn) {
        ctx.fillStyle = 'rgba(250, 204, 21, 0.85)';
        ctx.beginPath();
        ctx.arc(x + sz / 2, y + sz / 2, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
      return;
    }

    // 3. ADVENTURE DIRT & STEPPING STONE PATHS (Vila, Bambu, Deserto, Neve, Lava, Palacio Agua)
    let baseSoil = '#6d4522';    // Warm sandstone loam foundation
    let trackSoil = '#8f5f33';   // Compacted foot-traffic track
    let wornGleam = '#b27f4d';   // Sunlit warm dirt highlight
    let stonePals = ['#877e74', '#a49b91', '#c7c1b8', '#665f57'];
    let specColor = '#f0ece6';
    let mossColor = '#558b18';

    if (biome === 'NEVE') {
      baseSoil = '#1e293b';      // Cold gravel foundation
      trackSoil = '#334155';     // Compacted slate path
      wornGleam = '#475569';
      stonePals = ['#64748b', '#94a3b8', '#cbd5e1'];
      specColor = '#f8fafc';
      mossColor = '#93c5fd';     // Frost crystal
    } else if (biome === 'DESERTO') {
      baseSoil = '#8f5420';      // Baked desert loam
      trackSoil = '#b2702c';     // Sun-baked terracotta path
      wornGleam = '#cf8e42';     // Golden sandy track
      stonePals = ['#b87428', '#d49444', '#ebbc6b', '#8f5420'];
      specColor = '#fae2a5';
      mossColor = '#dfa652';     // Fine sand dust
    } else if (biome === 'LAVA') {
      baseSoil = '#191418';      // Volcanic basalt crumb
      trackSoil = '#282024';
      wornGleam = '#3d3238';
      stonePals = ['#292524', '#44403c', '#1c1917', '#57534e'];
      specColor = '#78716c';
      mossColor = '#ea580c';     // Molten ember speck
    } else if (biome === 'PALACIO_AGUA') {
      baseSoil = '#083344';      // Submerged bedrock
      trackSoil = '#0e7490';
      wornGleam = '#155e75';
      stonePals = ['#155e75', '#0891b2', '#22d3ee', '#67e8f9'];
      specColor = '#cffafe';
      mossColor = '#047857';     // Sea algae
    }

    // A. Natural Soil Base with fine texture
    ctx.fillStyle = baseSoil;
    ctx.fillRect(x, y, sz, sz);

    // Subtle gravel speckling in the bed
    const bedHash = this.getHash(r * 13, c * 17);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
    ctx.fillRect(x + 6 + (bedHash * 10), y + 7, 2, 2);
    ctx.fillRect(x + 24, y + 14 + (bedHash * 8), 1.8, 1.8);
    ctx.fillRect(x + 38 - (bedHash * 8), y + 36, 2, 1.6);

    // B. Compacted Travel Core with rounded terminal aprons
    ctx.fillStyle = trackSoil;
    if (topConn || bottomConn) {
      const topY = topConn ? y : y + 7;
      const hY = (topConn && bottomConn) ? sz : (topConn ? sz - 7 : sz - 7);
      if (!topConn && bottomConn) {
        ctx.beginPath();
        if (ctx.roundRect) {
          ctx.roundRect(x + 5, topY, sz - 10, hY, [8, 8, 0, 0]);
        } else {
          ctx.rect(x + 5, topY, sz - 10, hY);
        }
        ctx.fill();
      } else if (topConn && !bottomConn) {
        ctx.beginPath();
        if (ctx.roundRect) {
          ctx.roundRect(x + 5, y, sz - 10, sz - 7, [0, 0, 8, 8]);
        } else {
          ctx.rect(x + 5, y, sz - 10, sz - 7);
        }
        ctx.fill();
      } else {
        ctx.fillRect(x + 5, y, sz - 10, sz);
      }
    }
    if (leftConn || rightConn) {
      if (!leftConn && rightConn) {
        ctx.beginPath();
        if (ctx.roundRect) {
          ctx.roundRect(x + 7, y + 5, sz - 7, sz - 10, [8, 0, 0, 8]);
        } else {
          ctx.rect(x + 7, y + 5, sz - 7, sz - 10);
        }
        ctx.fill();
      } else if (leftConn && !rightConn) {
        ctx.beginPath();
        if (ctx.roundRect) {
          ctx.roundRect(x, y + 5, sz - 7, sz - 10, [0, 8, 8, 0]);
        } else {
          ctx.rect(x, y + 5, sz - 7, sz - 10);
        }
        ctx.fill();
      } else {
        ctx.fillRect(x, y + 5, sz, sz - 10);
      }
    }
    if (!topConn && !bottomConn && !leftConn && !rightConn) {
      ctx.beginPath();
      ctx.ellipse(x + sz / 2, y + sz / 2, sz * 0.44, sz * 0.44, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // C. Central Foot-traffic Wear Gleam with smooth tapers
    ctx.fillStyle = wornGleam;
    if (topConn && bottomConn) {
      ctx.fillRect(x + 12, y, sz - 24, sz);
    } else if (leftConn && rightConn) {
      ctx.fillRect(x, y + 12, sz, sz - 24);
    } else {
      ctx.beginPath();
      ctx.ellipse(x + sz / 2, y + sz / 2, sz * 0.28, sz * 0.28, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // D. Traditional Japanese Tobi-Ishi Stepping Stones
    const h1 = this.getHash(r * 3, c * 7);
    const h2 = this.getHash(r * 5 + 11, c * 9 + 17);
    const h3 = this.getHash(r * 7 + 23, c * 13 + 31);

    const drawStone = (cx: number, cy: number, rx: number, ry: number, colorIdx: number) => {
      // Drop shadow (120° light offset)
      ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
      ctx.beginPath();
      ctx.ellipse(cx + 1.8, cy + 2.2, rx * 1.05, ry * 1.05, 0, 0, Math.PI * 2);
      ctx.fill();

      // Stone body
      ctx.fillStyle = stonePals[colorIdx % stonePals.length];
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();

      // Chamfered top-left sunlit facet (120° incident angle)
      ctx.fillStyle = specColor;
      ctx.beginPath();
      ctx.ellipse(cx - rx * 0.28, cy - ry * 0.28, rx * 0.52, ry * 0.48, 0, 0, Math.PI * 2);
      ctx.fill();

      // Tonal perimeter contour (Sumi-e ink)
      ctx.strokeStyle = 'rgba(28, 20, 14, 0.45)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Joint moss / frost / sand specks nestled at stone shoulder
      ctx.fillStyle = mossColor;
      ctx.fillRect(cx + rx * 0.4, cy + ry * 0.3, 2.2, 2.2);
      ctx.fillRect(cx - rx * 0.3, cy + ry * 0.4, 1.8, 1.8);
    };

    if (topConn && bottomConn && !leftConn && !rightConn) {
      const ox1 = (h1 - 0.5) * 8;
      const ox2 = (h2 - 0.5) * 8;
      drawStone(x + sz / 2 + ox1, y + 13, 9 + h3 * 3, 6 + h1 * 2, (r + c));
      drawStone(x + sz / 2 - ox2, y + 35, 8.5 + h2 * 3, 5.5 + h3 * 2, (r + c + 1));
      drawStone(x + sz / 2 + (h3 - 0.5) * 16, y + 24, 3, 2.2, (r + c + 2));
    } else if (leftConn && rightConn && !topConn && !bottomConn) {
      const oy1 = (h1 - 0.5) * 8;
      const oy2 = (h2 - 0.5) * 8;
      drawStone(x + 13, y + sz / 2 + oy1, 6 + h1 * 2, 9 + h3 * 3, (r + c));
      drawStone(x + 35, y + sz / 2 - oy2, 5.5 + h3 * 2, 8.5 + h2 * 3, (r + c + 1));
      drawStone(x + 24, y + sz / 2 + (h3 - 0.5) * 16, 2.2, 3, (r + c + 2));
    } else {
      drawStone(x + sz / 2, y + sz / 2, 11 + h1 * 3, 9 + h2 * 2.5, (r + c));
      drawStone(x + sz / 2 - 12 + h3 * 4, y + sz / 2 - 10 + h1 * 4, 4.5, 3.5, (r + c + 1));
      drawStone(x + sz / 2 + 11 - h2 * 4, y + sz / 2 + 10 - h3 * 4, 4, 3.2, (r + c + 2));
    }

    ctx.restore();
  }

  // Organic curve blending where water meets land — Soft turquoise shelves, sinuous foam washes & natural cove rounding
  private desenharBordasAguaOrganicas(ctx: CanvasRenderingContext2D, r: number, c: number, x: number, y: number, sz: number): void {
    const time = Date.now() / 900;
    const wave = Math.sin(time * 2.2 + r * 0.45 + c * 0.55) * 2.4;
    const wave2 = Math.cos(time * 1.8 + r * 0.35 + c * 0.4) * 1.8;

    const isLandTile = (t: number) => t !== TileType.DEEP_WATER && t !== TileType.SHALLOW_WATER;
    const topIsLand = r > 0 && isLandTile(this.mapaMatriz[r - 1][c]);
    const bottomIsLand = r < this.ROWS - 1 && isLandTile(this.mapaMatriz[r + 1][c]);
    const leftIsLand = c > 0 && isLandTile(this.mapaMatriz[r][c - 1]);
    const rightIsLand = c < this.COLS - 1 && isLandTile(this.mapaMatriz[r][c + 1]);
 
    const biome = this.getLegacyBiomeAt(c, r);

    ctx.save();

    // 1. TOP SHORE (Land above water: Riverbank with depth shadow, wet soil seam, turquoise shelf, and undulating foam)
    if (topIsLand) {
      // Ambient occlusion drop shadow beneath land bank
      ctx.fillStyle = 'rgba(2, 44, 34, 0.45)';
      ctx.fillRect(x, y, sz, 5);

      // Wet soil / shoreline transition strip
      ctx.fillStyle = biome === 'NEVE' ? '#94a3b8' : biome === 'DESERTO' ? '#d97706' : '#78350f';
      ctx.fillRect(x, y + 2, sz, 2);

      // Translucent turquoise shallow water shelf
      ctx.fillStyle = 'rgba(6, 182, 212, 0.35)';
      ctx.fillRect(x, y + 4, sz, 6);
      ctx.fillStyle = 'rgba(34, 211, 238, 0.2)';
      ctx.fillRect(x, y + 8, sz, 4);

      // Undulating white foam wash with organic curve
      ctx.fillStyle = 'rgba(207, 250, 254, 0.85)';
      ctx.beginPath();
      ctx.moveTo(x, y + 4);
      ctx.quadraticCurveTo(x + sz * 0.25, y + 3 + wave * 0.5, x + sz * 0.5, y + 5 + wave);
      ctx.quadraticCurveTo(x + sz * 0.75, y + 7 + wave2 * 0.5, x + sz, y + 4);
      ctx.lineTo(x + sz, y + 2);
      ctx.lineTo(x, y + 2);
      ctx.closePath();
      ctx.fill();

      // Sharp white foam crest line
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x, y + 4 + wave * 0.4);
      ctx.quadraticCurveTo(x + sz * 0.3, y + 3 + wave * 0.6, x + sz * 0.6, y + 5 + wave);
      ctx.quadraticCurveTo(x + sz * 0.85, y + 6 + wave2 * 0.4, x + sz, y + 4 + wave * 0.3);
      ctx.stroke();

      // Submerged rounded river pebbles in the shallows
      ctx.fillStyle = 'rgba(51, 65, 85, 0.6)';
      ctx.beginPath();
      ctx.ellipse(x + 14, y + 8, 3.5, 2, 0.15, 0, Math.PI * 2);
      ctx.ellipse(x + 44, y + 7, 2.5, 1.8, -0.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. BOTTOM SHORE (Land below water: Shallow shelf with gentle ripples and beach wash)
    if (bottomIsLand) {
      // Translucent turquoise shallow water shelf extending outward
      ctx.fillStyle = 'rgba(34, 211, 238, 0.25)';
      ctx.fillRect(x, y + sz - 10, sz, 4);
      ctx.fillStyle = 'rgba(6, 182, 212, 0.35)';
      ctx.fillRect(x, y + sz - 6, sz, 6);

      // Shoreline contact strip
      ctx.fillStyle = biome === 'NEVE' ? 'rgba(226, 232, 240, 0.8)' : biome === 'DESERTO' ? 'rgba(245, 158, 11, 0.6)' : 'rgba(217, 119, 6, 0.5)';
      ctx.fillRect(x, y + sz - 3, sz, 3);

      // Undulating foam line
      ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.beginPath();
      ctx.moveTo(x, y + sz - 7 + wave);
      ctx.quadraticCurveTo(x + sz * 0.3, y + sz - 9 + wave * 0.6, x + sz * 0.55, y + sz - 7 + wave2);
      ctx.quadraticCurveTo(x + sz * 0.8, y + sz - 5 + wave * 0.4, x + sz, y + sz - 7 + wave);
      ctx.lineTo(x + sz, y + sz - 4);
      ctx.lineTo(x, y + sz - 4);
      ctx.closePath();
      ctx.fill();

      // Submerged pebbles in shallows
      ctx.fillStyle = 'rgba(71, 85, 105, 0.6)';
      ctx.beginPath();
      ctx.ellipse(x + 28, y + sz - 8, 3.2, 2, 0.1, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. LEFT SHORE (Land to the west: Shadowed bank, turquoise shelf & vertical wave wash)
    if (leftIsLand) {
      // Depth shadow on west
      ctx.fillStyle = 'rgba(2, 44, 34, 0.4)';
      ctx.fillRect(x, y, 4, sz);

      // Translucent turquoise shallow shelf
      ctx.fillStyle = 'rgba(6, 182, 212, 0.3)';
      ctx.fillRect(x + 3, y, 6, sz);
      ctx.fillStyle = 'rgba(34, 211, 238, 0.18)';
      ctx.fillRect(x + 8, y, 4, sz);

      // Sinuous vertical foam wash
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x + 5 + wave * 0.5, y);
      ctx.quadraticCurveTo(x + 4 + wave * 0.8, y + sz * 0.5, x + 6 + wave2 * 0.5, y + sz);
      ctx.stroke();
    }

    // 4. RIGHT SHORE (Land to the east: Gentle sunlit bank & turquoise shelf)
    if (rightIsLand) {
      // Translucent turquoise shallow shelf
      ctx.fillStyle = 'rgba(6, 182, 212, 0.3)';
      ctx.fillRect(x + sz - 9, y, 6, sz);
      ctx.fillStyle = 'rgba(34, 211, 238, 0.18)';
      ctx.fillRect(x + sz - 13, y, 4, sz);

      // Sinuous vertical foam wash
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x + sz - 5 + wave2 * 0.5, y);
      ctx.quadraticCurveTo(x + sz - 6 + wave * 0.7, y + sz * 0.5, x + sz - 4 + wave2 * 0.6, y + sz);
      ctx.stroke();
    }

    // 5. CORNER COVES: Smoothly filleted rounded coves where water meets orthogonal land
    // Top-Left Cove (Land Top + Land Left)
    if (topIsLand && leftIsLand) {
      ctx.fillStyle = biome === 'NEVE' ? '#64748b' : '#78350f';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 12, y);
      ctx.quadraticCurveTo(x + 6, y + 6, x, y + 12);
      ctx.closePath();
      ctx.fill();

      // Rounded turquoise cove shallows
      ctx.fillStyle = 'rgba(6, 182, 212, 0.4)';
      ctx.beginPath();
      ctx.arc(x + 7, y + 7, 6, 0, Math.PI * 2);
      ctx.fill();

      // Foam swirl at corner
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.beginPath();
      ctx.arc(x + 8 + wave * 0.3, y + 8 + wave2 * 0.3, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Top-Right Cove (Land Top + Land Right)
    if (topIsLand && rightIsLand) {
      ctx.fillStyle = biome === 'NEVE' ? '#64748b' : '#78350f';
      ctx.beginPath();
      ctx.moveTo(x + sz, y);
      ctx.lineTo(x + sz - 12, y);
      ctx.quadraticCurveTo(x + sz - 6, y + 6, x + sz, y + 12);
      ctx.closePath();
      ctx.fill();

      // Rounded turquoise cove shallows
      ctx.fillStyle = 'rgba(6, 182, 212, 0.4)';
      ctx.beginPath();
      ctx.arc(x + sz - 7, y + 7, 6, 0, Math.PI * 2);
      ctx.fill();

      // Foam swirl at corner
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.beginPath();
      ctx.arc(x + sz - 8 + wave2 * 0.3, y + 8 + wave * 0.3, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Bottom-Left Cove (Land Bottom + Land Left)
    if (bottomIsLand && leftIsLand) {
      ctx.fillStyle = biome === 'NEVE' ? '#cbd5e1' : 'rgba(217, 119, 6, 0.7)';
      ctx.beginPath();
      ctx.moveTo(x, y + sz);
      ctx.lineTo(x + 12, y + sz);
      ctx.quadraticCurveTo(x + 6, y + sz - 6, x, y + sz - 12);
      ctx.closePath();
      ctx.fill();

      // Rounded turquoise shallows
      ctx.fillStyle = 'rgba(6, 182, 212, 0.35)';
      ctx.beginPath();
      ctx.arc(x + 7, y + sz - 7, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Bottom-Right Cove (Land Bottom + Land Right)
    if (bottomIsLand && rightIsLand) {
      ctx.fillStyle = biome === 'NEVE' ? '#cbd5e1' : 'rgba(217, 119, 6, 0.7)';
      ctx.beginPath();
      ctx.moveTo(x + sz, y + sz);
      ctx.lineTo(x + sz - 12, y + sz);
      ctx.quadraticCurveTo(x + sz - 6, y + sz - 6, x + sz, y + sz - 12);
      ctx.closePath();
      ctx.fill();

      // Rounded turquoise shallows
      ctx.fillStyle = 'rgba(6, 182, 212, 0.35)';
      ctx.beginPath();
      ctx.arc(x + sz - 7, y + sz - 7, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  // Organic path pebble, stepping stone, and biome-specific fringe borders
  private desenharBordasCaminho(ctx: CanvasRenderingContext2D, r: number, c: number, x: number, y: number, sz: number): void {
    const biome = this.getLegacyBiomeAt(c, r);
    // Lago Lotus deck handles its own cedar fascia framing & bollards
    if (biome === 'LAGO_LOTUS') return;

    ctx.save();

    const isPathOrBridge = (row: number, col: number) => {
      if (row < 0 || row >= this.ROWS || col < 0 || col >= this.COLS) return false;
      const t = this.mapaMatriz[row][col];
      return t === TileType.STONE_PATH || t === TileType.DIRT_PATH || t === TileType.WOOD_BRIDGE;
    };

    const topIsGround = r > 0 && !isPathOrBridge(r - 1, c);
    const bottomIsGround = r < this.ROWS - 1 && !isPathOrBridge(r + 1, c);
    const leftIsGround = c > 0 && !isPathOrBridge(r, c - 1);
    const rightIsGround = c < this.COLS - 1 && !isPathOrBridge(r, c + 1);

    // Biome-specific edge vegetation and pebble palettes
    let primaryEdgeColor = '#436a18'; // Rich Ghibli olive-emerald
    let accentEdgeColor = '#6fa02f';  // Sunlit chartreuse tip
    let fringeShadowColor = '#1d3309'; // Root shadow
    let shoulderPebbleColor = '#877e74';

    if (biome === 'NEVE') {
      primaryEdgeColor = '#f8fafc'; // Crisp powder snow
      accentEdgeColor = '#ffffff';
      fringeShadowColor = '#7b8fa6'; // Cold periwinkle shadow
      shoulderPebbleColor = '#64748b';
    } else if (biome === 'DESERTO') {
      primaryEdgeColor = '#c88738'; // Terracotta dune sand
      accentEdgeColor = '#f5cb7b'; // Sunlit quartz
      fringeShadowColor = '#8c4f18';
      shoulderPebbleColor = '#aa6824';
    } else if (biome === 'LAVA') {
      primaryEdgeColor = '#1c1917'; // Basalt ash
      accentEdgeColor = '#ea580c'; // Radiant ember spark
      fringeShadowColor = '#0c0a09';
      shoulderPebbleColor = '#44403c';
    } else if (biome === 'CIDADE_SKATE') {
      primaryEdgeColor = '#64748b'; // Concrete curb
      accentEdgeColor = '#cbd5e1';
      fringeShadowColor = '#334155';
      shoulderPebbleColor = '#475569';
    } else if (biome === 'BAMBU') {
      primaryEdgeColor = '#1b6144'; // Deep emerald moss
      accentEdgeColor = '#2e855c';
      fringeShadowColor = '#062016';
      shoulderPebbleColor = '#57534e';
    }

    // Helper for shoulder river pebbles
    const drawShoulderPebble = (px: number, py: number, pr: number) => {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.4)';
      ctx.beginPath();
      ctx.ellipse(px + 1, py + 1.2, pr, pr * 0.7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = shoulderPebbleColor;
      ctx.beginPath();
      ctx.ellipse(px, py, pr, pr * 0.7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.fillRect(px - pr * 0.3, py - pr * 0.3, 1.2, 1);
    };

    // 1. TOP EDGE (Soil feathering + organic grass scalloping)
    if (topIsGround) {
      // Soft ambient ground shadow at the seam
      ctx.fillStyle = 'rgba(15, 23, 42, 0.3)';
      ctx.fillRect(x, y, sz, 2);

      // Scalloped tufts encroaching into path
      for (let i = 2; i < sz - 2; i += 5.5) {
        const h = 3 + ((i % 4) * 1.5);
        ctx.fillStyle = fringeShadowColor;
        ctx.fillRect(x + i - 0.5, y, 3.2, h + 1);
        ctx.fillStyle = primaryEdgeColor;
        ctx.fillRect(x + i, y, 2.5, h);
        ctx.fillStyle = accentEdgeColor;
        ctx.fillRect(x + i + 0.5, y + h - 1.5, 1.5, 1.5);
      }
      // Scattered shoulder pebbles along the edge
      drawShoulderPebble(x + 10, y + 3, 2.2);
      drawShoulderPebble(x + 32, y + 2.5, 1.8);
    }

    // 2. BOTTOM EDGE
    if (bottomIsGround) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
      ctx.fillRect(x, y + sz - 2, sz, 2);

      for (let i = 3; i < sz - 2; i += 5.5) {
        const h = 3.2 + ((i % 5) * 1.4);
        ctx.fillStyle = fringeShadowColor;
        ctx.fillRect(x + i - 0.5, y + sz - h - 1, 3.2, h + 1);
        ctx.fillStyle = primaryEdgeColor;
        ctx.fillRect(x + i, y + sz - h, 2.5, h);
        ctx.fillStyle = accentEdgeColor;
        ctx.fillRect(x + i + 0.5, y + sz - h, 1.5, 1.5);
      }
      drawShoulderPebble(x + 16, y + sz - 3.5, 2.2);
      drawShoulderPebble(x + 38, y + sz - 3, 1.9);
    }

    // 3. LEFT EDGE
    if (leftIsGround) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
      ctx.fillRect(x, y, 2, sz);

      for (let j = 2; j < sz - 2; j += 5.5) {
        const w = 3 + ((j % 4) * 1.5);
        ctx.fillStyle = fringeShadowColor;
        ctx.fillRect(x, y + j - 0.5, w + 1, 3.2);
        ctx.fillStyle = primaryEdgeColor;
        ctx.fillRect(x, y + j, w, 2.5);
        ctx.fillStyle = accentEdgeColor;
        ctx.fillRect(x + w - 1.5, y + j + 0.5, 1.5, 1.5);
      }
      drawShoulderPebble(x + 3, y + 14, 2);
      drawShoulderPebble(x + 3, y + 36, 1.8);
    }

    // 4. RIGHT EDGE
    if (rightIsGround) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
      ctx.fillRect(x + sz - 2, y, 2, sz);

      for (let j = 3; j < sz - 2; j += 5.5) {
        const w = 3.2 + ((j % 5) * 1.4);
        ctx.fillStyle = fringeShadowColor;
        ctx.fillRect(x + sz - w - 1, y + j - 0.5, w + 1, 3.2);
        ctx.fillStyle = primaryEdgeColor;
        ctx.fillRect(x + sz - w, y + j, w, 2.5);
        ctx.fillStyle = accentEdgeColor;
        ctx.fillRect(x + sz - w, y + j + 0.5, 1.5, 1.5);
      }
      drawShoulderPebble(x + sz - 3.5, y + 18, 2);
      drawShoulderPebble(x + sz - 3, y + 34, 1.8);
    }

    // 5. NATURAL CORNER ROUNDING & FILLETING (Eliminates harsh 90° box angles on paths)
    if (topIsGround && leftIsGround) {
      ctx.fillStyle = fringeShadowColor;
      ctx.beginPath();
      ctx.moveTo(x, y); ctx.lineTo(x + 10, y); ctx.quadraticCurveTo(x + 3, y + 3, x, y + 10);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = primaryEdgeColor;
      ctx.beginPath();
      ctx.moveTo(x, y); ctx.lineTo(x + 8.5, y); ctx.quadraticCurveTo(x + 2.5, y + 2.5, x, y + 8.5);
      ctx.closePath(); ctx.fill();
      drawShoulderPebble(x + 6, y + 6, 1.8);
    }
    if (topIsGround && rightIsGround) {
      ctx.fillStyle = fringeShadowColor;
      ctx.beginPath();
      ctx.moveTo(x + sz, y); ctx.lineTo(x + sz - 10, y); ctx.quadraticCurveTo(x + sz - 3, y + 3, x + sz, y + 10);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = primaryEdgeColor;
      ctx.beginPath();
      ctx.moveTo(x + sz, y); ctx.lineTo(x + sz - 8.5, y); ctx.quadraticCurveTo(x + sz - 2.5, y + 2.5, x + sz, y + 8.5);
      ctx.closePath(); ctx.fill();
      drawShoulderPebble(x + sz - 6, y + 6, 1.8);
    }
    if (bottomIsGround && leftIsGround) {
      ctx.fillStyle = fringeShadowColor;
      ctx.beginPath();
      ctx.moveTo(x, y + sz); ctx.lineTo(x + 10, y + sz); ctx.quadraticCurveTo(x + 3, y + sz - 3, x, y + sz - 10);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = primaryEdgeColor;
      ctx.beginPath();
      ctx.moveTo(x, y + sz); ctx.lineTo(x + 8.5, y + sz); ctx.quadraticCurveTo(x + 2.5, y + sz - 2.5, x, y + sz - 8.5);
      ctx.closePath(); ctx.fill();
      drawShoulderPebble(x + 6, y + sz - 6, 1.8);
    }
    if (bottomIsGround && rightIsGround) {
      ctx.fillStyle = fringeShadowColor;
      ctx.beginPath();
      ctx.moveTo(x + sz, y + sz); ctx.lineTo(x + sz - 10, y + sz); ctx.quadraticCurveTo(x + sz - 3, y + sz - 3, x + sz, y + sz - 10);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = primaryEdgeColor;
      ctx.beginPath();
      ctx.moveTo(x + sz, y + sz); ctx.lineTo(x + sz - 8.5, y + sz); ctx.quadraticCurveTo(x + sz - 2.5, y + sz - 2.5, x + sz, y + sz - 8.5);
      ctx.closePath(); ctx.fill();
      drawShoulderPebble(x + sz - 6, y + sz - 6, 1.8);
    }

    ctx.restore();
  }

  // Pass 1.2: Biome-specific Ground Micro-details & Environmental Accents
  private desenharDetalhesChaoBioma(ctx: CanvasRenderingContext2D, r: number, c: number, x: number, y: number, sz: number, biome: string): void {
    const h1 = this.getHash(r * 11 + 3, c * 17 + 7);
    const h2 = this.getHash(r * 23 + 13, c * 31 + 19);
    const h3 = this.getHash(r * 41 + 29, c * 53 + 37);

    ctx.save();

    if (biome === 'VILA') {
      // 1. VILA: Scattered pink cherry blossom petals & chamomile wildflowers on meadow
      if (h1 < 0.26) {
        const px = x + 8 + h2 * (sz - 18);
        const py = y + 8 + h3 * (sz - 18);
        // Petal 1
        ctx.fillStyle = 'rgba(157, 23, 77, 0.45)'; // Petal shadow
        ctx.beginPath(); ctx.ellipse(px + 1, py + 1.5, 3.2, 1.8, h2 * 2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fbcfe8'; // Soft pink sakura petal
        ctx.beginPath(); ctx.ellipse(px, py, 3, 1.6, h2 * 2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff'; // Sunlit petal highlight
        ctx.beginPath(); ctx.ellipse(px - 0.5, py - 0.5, 1.4, 0.7, h2 * 2, 0, Math.PI * 2); ctx.fill();
        // Companion petal
        const p2x = px + (h3 - 0.5) * 14;
        const p2y = py + (h2 - 0.5) * 12;
        ctx.fillStyle = '#f472b6';
        ctx.beginPath(); ctx.ellipse(p2x, p2y, 2.5, 1.4, h3 * 3, 0, Math.PI * 2); ctx.fill();
      } else if (h1 >= 0.26 && h1 < 0.42) {
        // Delicate chamomile wildflower daisy with 5 white petals & golden pistil, swaying gently in pasture breeze
        const fx = x + 10 + h2 * (sz - 20);
        const fy = y + 10 + h3 * (sz - 20);
        const flowerSway = Math.sin(Date.now() / 950 + fx * 0.08 + fy * 0.04) * 0.75;
        const headX = fx + flowerSway;
        const headY = fy;
        ctx.fillStyle = 'rgba(20, 83, 45, 0.45)'; // Stem shadow
        ctx.fillRect(fx, fy + 2, 2.5, 2.5);
        ctx.fillStyle = '#24400e'; // Green sepal
        ctx.beginPath(); ctx.arc(headX, headY + 1.2, 1.4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff'; // White petals
        for (let p = 0; p < 5; p++) {
          const a = (p * Math.PI * 2) / 5;
          ctx.beginPath();
          ctx.ellipse(headX + Math.cos(a) * 2.2, headY + Math.sin(a) * 2.2, 1.6, 1.0, a, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#facc15'; // Golden heart
        ctx.beginPath(); ctx.arc(headX, headY, 1.3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ea580c';
        ctx.fillRect(headX - 0.4, headY - 0.4, 0.8, 0.8);
      } else if (h1 >= 0.42 && h1 < 0.52) {
        // Smooth garden pebble with 120° light
        const sx = x + 12 + h2 * (sz - 24);
        const sy = y + 12 + h3 * (sz - 24);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.35)'; // Drop shadow
        ctx.beginPath(); ctx.ellipse(sx + 1.2, sy + 1.5, 3.5, 2.2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#78716c'; // Stone body
        ctx.beginPath(); ctx.ellipse(sx, sy, 3, 2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#e7e5e4'; // Sunlit crest
        ctx.beginPath(); ctx.ellipse(sx - 0.8, sy - 0.6, 1.2, 0.8, 0, 0, Math.PI * 2); ctx.fill();
      }
    } else if (biome === 'NEVE') {
      // 2. NEVE: Wind-sculpted sastrugi snowdrift, evergreen pine needles, frost glints
      if (h1 < 0.30) {
        const dx = x + 6 + h2 * (sz - 28);
        const dy = y + 8 + h3 * (sz - 20);
        ctx.strokeStyle = '#94a3b8'; // Cold periwinkle drift shadow
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(dx, dy + 2);
        ctx.quadraticCurveTo(dx + 10, dy - 2, dx + 20, dy + 1);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff'; // Sunlit snow crest
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(dx, dy);
        ctx.quadraticCurveTo(dx + 10, dy - 3.5, dx + 20, dy);
        ctx.stroke();
      } else if (h1 >= 0.30 && h1 < 0.48) {
        // Evergreen fir needle pair lying on the snow
        const nx = x + 10 + h2 * (sz - 22);
        const ny = y + 10 + h3 * (sz - 22);
        ctx.fillStyle = 'rgba(30, 58, 138, 0.35)'; // Shadow on snow
        ctx.fillRect(nx + 0.8, ny + 1.5, 7, 1);
        ctx.strokeStyle = '#0b3829'; // Fir needles shadow
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(nx, ny); ctx.lineTo(nx + 6, ny - 3);
        ctx.moveTo(nx + 1, ny + 1); ctx.lineTo(nx + 7, ny + 3);
        ctx.stroke();
        ctx.strokeStyle = '#2a8c66'; // Sunlit needle tips
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(nx + 2, ny - 1); ctx.lineTo(nx + 6, ny - 3);
        ctx.stroke();
      } else if (h1 >= 0.48 && h1 < 0.62) {
        // Glistening frost crystal diamond
        const fx = x + 12 + h2 * (sz - 24);
        const fy = y + 12 + h3 * (sz - 24);
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(fx - 1, fy, 3, 1);
        ctx.fillRect(fx, fy - 1, 1, 3);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(fx, fy, 1, 1);
      }
    } else if (biome === 'BAMBU') {
      // 3. BAMBU: Slender dry bamboo leaves, young takenoko turf sprout, moss cushion
      if (h1 < 0.32) {
        const lx = x + 8 + h2 * (sz - 22);
        const ly = y + 8 + h3 * (sz - 20);
        ctx.fillStyle = '#022c22'; // Shadow
        ctx.beginPath(); ctx.ellipse(lx + 1, ly + 1.5, 5, 1.8, h2 * 2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#733f10'; // Dry bamboo leaf
        ctx.beginPath(); ctx.ellipse(lx, ly, 4.5, 1.5, h2 * 2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#dfa652'; // Sunlit leaf rib
        ctx.fillRect(lx - 1.5, ly - 0.5, 3, 1);
      } else if (h1 >= 0.32 && h1 < 0.48) {
        // Young takenoko bamboo shoot emerging from humus
        const tx = x + 12 + h2 * (sz - 24);
        const ty = y + 12 + h3 * (sz - 24);
        ctx.fillStyle = '#022c22'; // Root shadow
        ctx.fillRect(tx - 2, ty + 4, 6, 2);
        ctx.fillStyle = '#78350f'; // Shoot sheath
        ctx.beginPath();
        ctx.moveTo(tx - 2.5, ty + 4); ctx.lineTo(tx + 2.5, ty + 4); ctx.lineTo(tx, ty - 2);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#2ea36f'; // Tender jade green tip
        ctx.fillRect(tx - 0.8, ty - 3, 1.6, 2);
      } else if (h1 >= 0.48 && h1 < 0.64) {
        // Velvet jade moss cushion
        const mx = x + 10 + h2 * (sz - 20);
        const my = y + 10 + h3 * (sz - 20);
        ctx.fillStyle = '#022c22'; ctx.beginPath(); ctx.ellipse(mx + 1, my + 1.5, 6, 3.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#065f46'; ctx.beginPath(); ctx.ellipse(mx, my, 5.5, 3, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#2ea36f'; ctx.beginPath(); ctx.ellipse(mx - 1, my - 0.8, 3, 1.5, 0, 0, Math.PI * 2); ctx.fill();
      }
    } else if (biome === 'LAGO_LOTUS') {
      // 4. LAGO_LOTUS: Willow leaf blades, marsh puddle gleam, wetland sedge tufts
      if (h1 < 0.32) {
        const wx = x + 8 + h2 * (sz - 20);
        const wy = y + 8 + h3 * (sz - 20);
        ctx.fillStyle = '#022c22'; // Shadow
        ctx.beginPath(); ctx.ellipse(wx + 1, wy + 1.2, 4.5, 1.4, h3 * 2.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#115e59'; // Willow leaf
        ctx.beginPath(); ctx.ellipse(wx, wy, 4, 1.2, h3 * 2.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#2dd4bf'; // Highlight
        ctx.fillRect(wx - 1, wy - 0.5, 2, 1);
      } else if (h1 >= 0.32 && h1 < 0.48) {
        // Small marsh moisture puddle reflecting sky
        const px = x + 12 + h2 * (sz - 26);
        const py = y + 12 + h3 * (sz - 24);
        ctx.fillStyle = 'rgba(2, 44, 34, 0.4)';
        ctx.beginPath(); ctx.ellipse(px + 1, py + 1.5, 6.5, 3.5, 0.1, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(56, 189, 248, 0.38)'; // Sky reflection
        ctx.beginPath(); ctx.ellipse(px, py, 6, 3, 0.1, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.65)'; // Glint
        ctx.fillRect(px - 1.5, py - 1, 2.5, 1);
      } else if (h1 >= 0.48 && h1 < 0.62) {
        // Sedge sprig with yellow seed head
        const rx = x + 10 + h2 * (sz - 20);
        const ry = y + 10 + h3 * (sz - 20);
        ctx.strokeStyle = '#047857'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(rx, ry + 3); ctx.lineTo(rx - 2, ry - 3); ctx.lineTo(rx + 2, ry - 2); ctx.stroke();
        ctx.fillStyle = '#facc15'; ctx.fillRect(rx - 2.5, ry - 4, 1.5, 2);
      }
    } else if (biome === 'PALACIO_AGUA') {
      // 5. PALACIO_AGUA: Seashell spiral, lapis lazuli mosaic corner, caustic shimmer
      if (h1 < 0.28) {
        const sx = x + 10 + h2 * (sz - 20);
        const sy = y + 10 + h3 * (sz - 20);
        ctx.fillStyle = 'rgba(8, 51, 68, 0.55)'; // Shadow
        ctx.beginPath(); ctx.arc(sx + 1, sy + 1.2, 3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fbcfe8'; // Pink pearl seashell
        ctx.beginPath(); ctx.arc(sx, sy, 2.8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.fillRect(sx - 0.8, sy - 0.8, 1.5, 1.5);
      } else if (h1 >= 0.28 && h1 < 0.46) {
        // Lapis mosaic corner tessera
        const mx = x + (h2 > 0.5 ? sz - 8 : 4);
        const my = y + (h3 > 0.5 ? sz - 8 : 4);
        ctx.fillStyle = '#0891b2';
        ctx.fillRect(mx, my, 4, 4);
        ctx.fillStyle = '#facc15'; // Golden filigree edge
        ctx.fillRect(mx, my, 4, 1);
        ctx.fillRect(mx, my, 1, 4);
      } else if (h1 >= 0.46 && h1 < 0.64) {
        // Submerged caustic ripple light band
        const cx = x + 8 + h2 * (sz - 24);
        const cy = y + 8 + h3 * (sz - 24);
        ctx.strokeStyle = 'rgba(103, 232, 249, 0.35)'; ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cx, cy); ctx.quadraticCurveTo(cx + 8, cy - 3, cx + 16, cy + 2);
        ctx.stroke();
      }
    } else if (biome === 'CIDADE_SKATE') {
      // 6. CIDADE_SKATE: Painted skate chevrons, asphalt joints, cast bronze utility cap
      if (h1 < 0.28) {
        // Painted skate guideline marking
        const ax = x + 10 + h2 * (sz - 24);
        const ay = y + 12 + h3 * (sz - 24);
        ctx.fillStyle = 'rgba(250, 204, 21, 0.7)';
        ctx.beginPath();
        ctx.moveTo(ax, ay + 6); ctx.lineTo(ax + 5, ay); ctx.lineTo(ax + 10, ay + 6); ctx.lineTo(ax + 7, ay + 6);
        ctx.lineTo(ax + 5, ay + 2); ctx.lineTo(ax + 3, ay + 6);
        ctx.closePath();
        ctx.fill();
      } else if (h1 >= 0.28 && h1 < 0.46) {
        // Asphalt expansion joint notch with tiny weed
        const jx = x + 8 + h2 * (sz - 20);
        const jy = y + 8 + h3 * (sz - 20);
        ctx.fillStyle = '#020617'; ctx.fillRect(jx, jy, 12, 1.5);
        ctx.fillStyle = '#334155'; ctx.fillRect(jx, jy - 1, 12, 0.8);
        ctx.fillStyle = '#22c55e'; ctx.fillRect(jx + 4, jy - 2, 1.5, 2);
      } else if (h1 >= 0.46 && h1 < 0.60) {
        // Bronze surveying marker cap on asphalt
        const mx = x + 12 + h2 * (sz - 24);
        const my = y + 12 + h3 * (sz - 24);
        ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(mx + 1, my + 1, 3.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#d97706'; ctx.beginPath(); ctx.arc(mx, my, 3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.arc(mx - 0.8, my - 0.8, 1.2, 0, Math.PI * 2); ctx.fill();
      }
    } else if (biome === 'DESERTO') {
      // 7. DESERTO: Sinuous windblown dune ripple, cracked earth fissure, quartz pebble
      if (h1 < 0.32) {
        const rx = x + 6 + h2 * (sz - 26);
        const ry = y + 8 + h3 * (sz - 20);
        ctx.strokeStyle = '#92400e'; // Trough shadow
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(rx, ry + 2);
        ctx.quadraticCurveTo(rx + 10, ry - 3, rx + 20, ry + 1);
        ctx.stroke();
        ctx.strokeStyle = '#fde68a'; // Sunlit dune crest
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.quadraticCurveTo(rx + 10, ry - 4.5, rx + 20, ry - 1);
        ctx.stroke();
      } else if (h1 >= 0.32 && h1 < 0.48) {
        // Sun-baked cracked earth micro-fissure
        const fx = x + 10 + h2 * (sz - 22);
        const fy = y + 10 + h3 * (sz - 22);
        ctx.strokeStyle = '#78350f'; ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(fx, fy); ctx.lineTo(fx + 5, fy + 4); ctx.lineTo(fx + 10, fy + 2);
        ctx.moveTo(fx + 5, fy + 4); ctx.lineTo(fx + 3, fy + 8);
        ctx.stroke();
      } else if (h1 >= 0.48 && h1 < 0.62) {
        // Polished desert quartz pebble
        const qx = x + 12 + h2 * (sz - 24);
        const qy = y + 12 + h3 * (sz - 24);
        ctx.fillStyle = 'rgba(120, 53, 15, 0.45)';
        ctx.beginPath(); ctx.ellipse(qx + 1, qy + 1.2, 3, 2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fef3c7';
        ctx.beginPath(); ctx.ellipse(qx, qy, 2.5, 1.8, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.fillRect(qx - 0.8, qy - 0.6, 1.2, 1);
      }
    } else if (biome === 'LAVA') {
      // 8. LAVA: Smoldering magma vent, obsidian glass shard, sulfur cinder ring
      if (h1 < 0.30) {
        // Smoldering heat fissure vent
        const vx = x + 10 + h2 * (sz - 20);
        const vy = y + 10 + h3 * (sz - 20);
        ctx.fillStyle = '#0c0a09'; ctx.fillRect(vx - 1, vy - 1, 6, 4);
        ctx.fillStyle = '#c2410c'; ctx.fillRect(vx, vy, 4, 2);
        ctx.fillStyle = '#fef08a'; ctx.fillRect(vx + 1, vy, 2, 1);
      } else if (h1 >= 0.30 && h1 < 0.48) {
        // Obsidian glass facet shard with specular glint
        const ox = x + 12 + h2 * (sz - 24);
        const oy = y + 12 + h3 * (sz - 24);
        ctx.fillStyle = '#090d16';
        ctx.beginPath();
        ctx.moveTo(ox, oy - 3); ctx.lineTo(ox + 4, oy + 2); ctx.lineTo(ox - 3, oy + 3);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffffff'; // Glass specular gleam
        ctx.fillRect(ox - 1, oy - 1, 1.5, 1.5);
      } else if (h1 >= 0.48 && h1 < 0.62) {
        // Volcanic sulfur cinder crust ring
        const rx = x + 10 + h2 * (sz - 20);
        const ry = y + 10 + h3 * (sz - 20);
        ctx.strokeStyle = '#ca8a04'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.ellipse(rx, ry, 4, 2.5, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#1c1917'; ctx.beginPath(); ctx.ellipse(rx, ry, 2.5, 1.5, 0, 0, Math.PI * 2); ctx.fill();
      }
    }

    ctx.restore();
  }

  // Seamless diffuse blending between adjacent biomes with organic multi-lobed projections, seixos & intertwined tufts
  private desenharTransicoesBioma(ctx: CanvasRenderingContext2D, r: number, c: number, x: number, y: number, sz: number, thisBiome: string): void {
    const checkNeighborBiome = (nr: number, nc: number) => {
      if (nr < 0 || nr >= this.ROWS || nc < 0 || nc >= this.COLS) return null;
      const nt = this.mapaMatriz[nr][nc];
      const isGroundTile =
        nt === TileType.GRASS ||
        nt === TileType.BEACH_SAND ||
        nt === TileType.FROST_GRASS ||
        nt === TileType.SNOW ||
        nt === TileType.DIRT_DARK ||
        nt === TileType.VOLCANIC_ROCK ||
        nt === TileType.BAMBOO_FLOOR ||
        nt === TileType.COBBLESTONE;
      if (!isGroundTile) return null; // Only blend walkable ground with ground
      const nb = this.getLegacyBiomeAt(nc, nr);
      return nb !== thisBiome ? nb : null;
    };

    const topNeighbor = checkNeighborBiome(r - 1, c);
    const bottomNeighbor = checkNeighborBiome(r + 1, c);
    const leftNeighbor = checkNeighborBiome(r, c - 1);
    const rightNeighbor = checkNeighborBiome(r, c + 1);

    // Diagonal corner neighbors for complete perimeter blending
    const tlNeighbor = !topNeighbor && !leftNeighbor ? checkNeighborBiome(r - 1, c - 1) : null;
    const trNeighbor = !topNeighbor && !rightNeighbor ? checkNeighborBiome(r - 1, c + 1) : null;
    const blNeighbor = !bottomNeighbor && !leftNeighbor ? checkNeighborBiome(r + 1, c - 1) : null;
    const brNeighbor = !bottomNeighbor && !rightNeighbor ? checkNeighborBiome(r + 1, c + 1) : null;

    if (!topNeighbor && !bottomNeighbor && !leftNeighbor && !rightNeighbor && !tlNeighbor && !trNeighbor && !blNeighbor && !brNeighbor) return;

    ctx.save();

    const h = this.getHash(r * 19 + 7, c * 29 + 11);

    // Helper: Draw a charming weathered border pebble (seixo de fronteira) with 120° directional shadow and catchlight dot
    const drawBorderPebble = (px: number, py: number, rx: number, ry: number, col: string, specCol: string = '#ffffff') => {
      ctx.fillStyle = 'rgba(30, 41, 59, 0.42)'; // 120° cold slate shadow offset southeast
      ctx.beginPath();
      ctx.ellipse(px + 1.2, py + 1.2, rx + 0.5, ry + 0.4, 0.35, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(px, py, rx, ry, 0.25, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = specCol;
      ctx.fillRect(px - rx * 0.4, py - ry * 0.4, 1.2, 1.2);
    };

    const blendEdge = (neighborBiome: string, side: 'top' | 'bottom' | 'left' | 'right') => {
      // 1. NEVE neighbor: Alpine snowbanks, thawing slate pebbles, periwinkle drift shadow & frost needles
      if (neighborBiome === 'NEVE') {
        if (side === 'top') {
          ctx.fillStyle = 'rgba(71, 85, 105, 0.38)'; ctx.fillRect(x, y + 6, sz, 4);
          // Tier 1: Deep snow drifts (reaching 14-16px)
          ctx.fillStyle = '#94a3b8';
          for (let i = 4; i < sz; i += 16) {
            const rh = 12 + ((i % 5) * 1.2);
            ctx.beginPath(); ctx.ellipse(x + i, y, 7.5, rh, 0, 0, Math.PI); ctx.fill();
          }
          // Tier 2: Mid-reach snow bodies
          ctx.fillStyle = '#cbd5e1';
          for (let i = 0; i < sz; i += 7) {
            const rh = 7.5 + ((i % 3) * 2);
            ctx.beginPath(); ctx.ellipse(x + i + 3.5, y, 5.5, rh, 0, 0, Math.PI); ctx.fill();
          }
          // Tier 3: Fresh powder snow crust
          ctx.fillStyle = '#f8fafc';
          for (let i = 0; i < sz; i += 7) {
            const rh = 5.5 + ((i % 3) * 1.8);
            ctx.beginPath(); ctx.ellipse(x + i + 3.5, y, 5, rh, 0, 0, Math.PI); ctx.fill();
          }
          // Border pebbles & frost crystals
          drawBorderPebble(x + 14, y + 12, 3, 2, '#cbd5e1', '#ffffff');
          drawBorderPebble(x + 36, y + 10, 2.5, 1.8, '#94a3b8', '#f8fafc');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(x + 24, y + 7, 2, 2); ctx.fillRect(x + 42, y + 8, 1.5, 2.5);
        } else if (side === 'bottom') {
          ctx.fillStyle = 'rgba(71, 85, 105, 0.38)'; ctx.fillRect(x, y + sz - 10, sz, 4);
          ctx.fillStyle = '#94a3b8';
          for (let i = 6; i < sz; i += 16) {
            const rh = 12 + ((i % 4) * 1.2);
            ctx.beginPath(); ctx.ellipse(x + i, y + sz, 7.5, rh, 0, 0, Math.PI); ctx.fill();
          }
          ctx.fillStyle = '#cbd5e1';
          for (let i = 0; i < sz; i += 7) {
            const rh = 7.5 + ((i % 4) * 1.8);
            ctx.beginPath(); ctx.ellipse(x + i + 3.5, y + sz, 5.5, rh, 0, 0, Math.PI); ctx.fill();
          }
          ctx.fillStyle = '#f8fafc';
          for (let i = 0; i < sz; i += 7) {
            const rh = 5.5 + ((i % 4) * 1.6);
            ctx.beginPath(); ctx.ellipse(x + i + 3.5, y + sz, 5, rh, 0, 0, Math.PI); ctx.fill();
          }
          drawBorderPebble(x + 20, y + sz - 11, 3, 2, '#cbd5e1', '#ffffff');
          drawBorderPebble(x + 40, y + sz - 9, 2.2, 1.8, '#94a3b8', '#f8fafc');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(x + 10, y + sz - 8, 2, 2); ctx.fillRect(x + 30, y + sz - 7, 1.5, 2);
        } else if (side === 'left') {
          ctx.fillStyle = 'rgba(71, 85, 105, 0.38)'; ctx.fillRect(x + 6, y, 4, sz);
          ctx.fillStyle = '#94a3b8';
          for (let j = 4; j < sz; j += 16) {
            const rw = 12 + ((j % 5) * 1.2);
            ctx.beginPath(); ctx.ellipse(x, y + j, rw, 7.5, 0, 0, Math.PI * 2); ctx.fill();
          }
          ctx.fillStyle = '#cbd5e1';
          for (let j = 0; j < sz; j += 7) {
            const rw = 7.5 + ((j % 3) * 1.8);
            ctx.beginPath(); ctx.ellipse(x, y + j + 3.5, rw, 5.5, 0, 0, Math.PI * 2); ctx.fill();
          }
          ctx.fillStyle = '#f8fafc';
          for (let j = 0; j < sz; j += 7) {
            const rw = 5.5 + ((j % 3) * 1.6);
            ctx.beginPath(); ctx.ellipse(x, y + j + 3.5, rw, 5, 0, 0, Math.PI * 2); ctx.fill();
          }
          drawBorderPebble(x + 12, y + 16, 2.2, 2.8, '#cbd5e1', '#ffffff');
          drawBorderPebble(x + 9, y + 36, 1.8, 2.4, '#94a3b8', '#f8fafc');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(x + 8, y + 26, 2, 2);
        } else if (side === 'right') {
          ctx.fillStyle = 'rgba(71, 85, 105, 0.38)'; ctx.fillRect(x + sz - 10, y, 4, sz);
          ctx.fillStyle = '#94a3b8';
          for (let j = 6; j < sz; j += 16) {
            const rw = 12 + ((j % 4) * 1.2);
            ctx.beginPath(); ctx.ellipse(x + sz, y + j, rw, 7.5, 0, 0, Math.PI * 2); ctx.fill();
          }
          ctx.fillStyle = '#cbd5e1';
          for (let j = 0; j < sz; j += 7) {
            const rw = 7.5 + ((j % 4) * 1.8);
            ctx.beginPath(); ctx.ellipse(x + sz, y + j + 3.5, rw, 5.5, 0, 0, Math.PI * 2); ctx.fill();
          }
          ctx.fillStyle = '#f8fafc';
          for (let j = 0; j < sz; j += 7) {
            const rw = 5.5 + ((j % 4) * 1.6);
            ctx.beginPath(); ctx.ellipse(x + sz, y + j + 3.5, rw, 5, 0, 0, Math.PI * 2); ctx.fill();
          }
          drawBorderPebble(x + sz - 11, y + 22, 2.2, 2.8, '#cbd5e1', '#ffffff');
          drawBorderPebble(x + sz - 9, y + 38, 1.8, 2.2, '#94a3b8', '#f8fafc');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(x + sz - 7, y + 12, 2, 2);
        }
      }

      // 2. DESERTO neighbor: Golden sand aprons, quartz border pebbles, dune tongues & fine terracotta gravel
      else if (neighborBiome === 'DESERTO') {
        const sandPenumbra = 'rgba(120, 53, 15, 0.35)';
        const sandDeep = 'rgba(180, 83, 9, 0.55)';
        const sandBody = 'rgba(217, 119, 6, 0.65)';
        const sandGleam = '#f5cb7b';

        if (side === 'top') {
          ctx.fillStyle = sandPenumbra; ctx.fillRect(x, y + 6, sz, 4);
          // Tier 1: Deep sand tongues
          ctx.fillStyle = sandDeep;
          for (let i = 5; i < sz; i += 16) {
            const rh = 13 + ((i % 5) * 1.3);
            ctx.beginPath(); ctx.ellipse(x + i, y, 8, rh, 0, 0, Math.PI); ctx.fill();
          }
          // Tier 2: Mid dune waves
          ctx.fillStyle = sandBody;
          for (let i = 0; i < sz; i += 8) {
            const rh = 7.5 + ((i % 3) * 2);
            ctx.beginPath(); ctx.ellipse(x + i + 4, y, 6, rh, 0, 0, Math.PI); ctx.fill();
          }
          ctx.fillStyle = sandGleam;
          for (let i = 0; i < sz; i += 10) {
            ctx.fillRect(x + i + 2, y + 4, 3.5, 2);
          }
          // Border pebbles: Polished quartz & sandstone
          drawBorderPebble(x + 12, y + 11, 3.2, 2.2, '#d97706', '#fef3c7');
          drawBorderPebble(x + 34, y + 9, 2.4, 1.8, '#f59e0b', '#ffffff');
          // Terracotta gravel flecks
          ctx.fillStyle = '#b45309'; ctx.fillRect(x + 22, y + 10, 1.5, 1.5); ctx.fillRect(x + 42, y + 8, 1.2, 1.2);
        } else if (side === 'bottom') {
          ctx.fillStyle = sandPenumbra; ctx.fillRect(x, y + sz - 10, sz, 4);
          ctx.fillStyle = sandDeep;
          for (let i = 6; i < sz; i += 16) {
            const rh = 13 + ((i % 4) * 1.3);
            ctx.beginPath(); ctx.ellipse(x + i, y + sz, 8, rh, 0, 0, Math.PI); ctx.fill();
          }
          ctx.fillStyle = sandBody;
          for (let i = 0; i < sz; i += 8) {
            const rh = 7.5 + ((i % 4) * 1.8);
            ctx.beginPath(); ctx.ellipse(x + i + 4, y + sz, 6, rh, 0, 0, Math.PI); ctx.fill();
          }
          ctx.fillStyle = sandGleam;
          for (let i = 0; i < sz; i += 10) {
            ctx.fillRect(x + i + 2, y + sz - 6, 3.5, 2);
          }
          drawBorderPebble(x + 18, y + sz - 10, 3, 2.2, '#d97706', '#fef3c7');
          drawBorderPebble(x + 38, y + sz - 8, 2.2, 1.8, '#f59e0b', '#ffffff');
          ctx.fillStyle = '#b45309'; ctx.fillRect(x + 28, y + sz - 9, 1.5, 1.5);
        } else if (side === 'left') {
          ctx.fillStyle = sandPenumbra; ctx.fillRect(x + 6, y, 4, sz);
          ctx.fillStyle = sandDeep;
          for (let j = 5; j < sz; j += 16) {
            const rw = 13 + ((j % 5) * 1.3);
            ctx.beginPath(); ctx.ellipse(x, y + j, rw, 8, 0, 0, Math.PI * 2); ctx.fill();
          }
          ctx.fillStyle = sandBody;
          for (let j = 0; j < sz; j += 8) {
            const rw = 7.5 + ((j % 3) * 2);
            ctx.beginPath(); ctx.ellipse(x, y + j + 4, rw, 6, 0, 0, Math.PI * 2); ctx.fill();
          }
          ctx.fillStyle = sandGleam;
          for (let j = 0; j < sz; j += 10) {
            ctx.fillRect(x + 4, y + j + 2, 2, 3.5);
          }
          drawBorderPebble(x + 11, y + 16, 2.2, 3, '#d97706', '#fef3c7');
          drawBorderPebble(x + 9, y + 36, 1.8, 2.4, '#f59e0b', '#ffffff');
        } else if (side === 'right') {
          ctx.fillStyle = sandPenumbra; ctx.fillRect(x + sz - 10, y, 4, sz);
          ctx.fillStyle = sandDeep;
          for (let j = 6; j < sz; j += 16) {
            const rw = 13 + ((j % 4) * 1.3);
            ctx.beginPath(); ctx.ellipse(x + sz, y + j, rw, 8, 0, 0, Math.PI * 2); ctx.fill();
          }
          ctx.fillStyle = sandBody;
          for (let j = 0; j < sz; j += 8) {
            const rw = 7.5 + ((j % 4) * 1.8);
            ctx.beginPath(); ctx.ellipse(x + sz, y + j + 4, rw, 6, 0, 0, Math.PI * 2); ctx.fill();
          }
          ctx.fillStyle = sandGleam;
          for (let j = 0; j < sz; j += 10) {
            ctx.fillRect(x + sz - 6, y + j + 2, 2, 3.5);
          }
          drawBorderPebble(x + sz - 11, y + 20, 2.2, 3, '#d97706', '#fef3c7');
          drawBorderPebble(x + sz - 9, y + 38, 1.8, 2.4, '#f59e0b', '#ffffff');
        }
      }

      // 3. LAVA neighbor: Charred basalt slag lobes, porous clinker pebbles, heat scorch fringe & cinder sparks
      else if (neighborBiome === 'LAVA') {
        const basaltShadow = 'rgba(12, 10, 9, 0.7)';
        const basaltBody = '#1c1917';
        const basaltRim = '#292524';
        const heatGlow = 'rgba(234, 88, 12, 0.42)';

        if (side === 'top') {
          ctx.fillStyle = heatGlow; ctx.fillRect(x, y + 6, sz, 5);
          // Tier 1: Deep basalt clinker slag (13-16px)
          ctx.fillStyle = basaltShadow;
          for (let i = 4; i < sz; i += 16) {
            const rh = 13 + ((i % 5) * 1.2);
            ctx.beginPath(); ctx.ellipse(x + i, y, 7.5, rh, 0, 0, Math.PI); ctx.fill();
          }
          // Tier 2: Mid body
          ctx.fillStyle = basaltBody;
          for (let i = 0; i < sz; i += 7) {
            const rh = 7 + ((i % 3) * 2);
            ctx.beginPath(); ctx.ellipse(x + i + 3.5, y, 5.5, rh, 0, 0, Math.PI); ctx.fill();
          }
          // Tier 3: Edge highlight
          ctx.fillStyle = basaltRim;
          for (let i = 0; i < sz; i += 7) {
            ctx.fillRect(x + i + 1, y + 3, 3, 2);
          }
          // Porous basalt border pebbles with glowing micro-ember catchlight
          drawBorderPebble(x + 14, y + 11, 3.2, 2.2, '#1c1917', '#ea580c');
          drawBorderPebble(x + 36, y + 9, 2.4, 1.8, '#292524', '#fde047');
          ctx.fillStyle = '#fbbf24'; ctx.fillRect(x + 26, y + 8, 1.5, 1.5);
        } else if (side === 'bottom') {
          ctx.fillStyle = heatGlow; ctx.fillRect(x, y + sz - 11, sz, 5);
          ctx.fillStyle = basaltShadow;
          for (let i = 6; i < sz; i += 16) {
            const rh = 13 + ((i % 4) * 1.2);
            ctx.beginPath(); ctx.ellipse(x + i, y + sz, 7.5, rh, 0, 0, Math.PI); ctx.fill();
          }
          ctx.fillStyle = basaltBody;
          for (let i = 0; i < sz; i += 7) {
            const rh = 7 + ((i % 4) * 1.8);
            ctx.beginPath(); ctx.ellipse(x + i + 3.5, y + sz, 5.5, rh, 0, 0, Math.PI); ctx.fill();
          }
          ctx.fillStyle = basaltRim;
          for (let i = 0; i < sz; i += 7) {
            ctx.fillRect(x + i + 1, y + sz - 5, 3, 2);
          }
          drawBorderPebble(x + 18, y + sz - 10, 3, 2.2, '#1c1917', '#ea580c');
          drawBorderPebble(x + 38, y + sz - 9, 2.2, 1.8, '#292524', '#fde047');
          ctx.fillStyle = '#fbbf24'; ctx.fillRect(x + 30, y + sz - 8, 1.5, 1.5);
        } else if (side === 'left') {
          ctx.fillStyle = heatGlow; ctx.fillRect(x + 6, y, 5, sz);
          ctx.fillStyle = basaltShadow;
          for (let j = 4; j < sz; j += 16) {
            const rw = 13 + ((j % 5) * 1.2);
            ctx.beginPath(); ctx.ellipse(x, y + j, rw, 7.5, 0, 0, Math.PI * 2); ctx.fill();
          }
          ctx.fillStyle = basaltBody;
          for (let j = 0; j < sz; j += 7) {
            const rw = 7 + ((j % 3) * 2);
            ctx.beginPath(); ctx.ellipse(x, y + j + 3.5, rw, 5.5, 0, 0, Math.PI * 2); ctx.fill();
          }
          drawBorderPebble(x + 11, y + 16, 2.2, 3, '#1c1917', '#ea580c');
          drawBorderPebble(x + 9, y + 36, 1.8, 2.4, '#292524', '#fde047');
        } else if (side === 'right') {
          ctx.fillStyle = heatGlow; ctx.fillRect(x + sz - 11, y, 5, sz);
          ctx.fillStyle = basaltShadow;
          for (let j = 6; j < sz; j += 16) {
            const rw = 13 + ((j % 4) * 1.2);
            ctx.beginPath(); ctx.ellipse(x + sz, y + j, rw, 7.5, 0, 0, Math.PI * 2); ctx.fill();
          }
          ctx.fillStyle = basaltBody;
          for (let j = 0; j < sz; j += 7) {
            const rw = 7 + ((j % 4) * 1.8);
            ctx.beginPath(); ctx.ellipse(x + sz, y + j + 3.5, rw, 5.5, 0, 0, Math.PI * 2); ctx.fill();
          }
          drawBorderPebble(x + sz - 11, y + 20, 2.2, 3, '#1c1917', '#ea580c');
          drawBorderPebble(x + sz - 9, y + 38, 1.8, 2.4, '#292524', '#fde047');
        }
      }

      // 4. BAMBU neighbor: Deep velvet jade moss lobes, fallen bamboo needles, mossy river pebbles & forest humus
      else if (neighborBiome === 'BAMBU') {
        const mossShadow = 'rgba(6, 32, 22, 0.52)';
        const mossDeep = '#14532d';
        const mossBody = '#1b6144';
        const mossHighlight = '#22c55e';

        if (side === 'top') {
          ctx.fillStyle = mossShadow; ctx.fillRect(x, y + 6, sz, 4);
          ctx.fillStyle = mossDeep;
          for (let i = 5; i < sz; i += 16) {
            const rh = 13 + ((i % 5) * 1.2);
            ctx.beginPath(); ctx.ellipse(x + i, y, 8, rh, 0, 0, Math.PI); ctx.fill();
          }
          ctx.fillStyle = mossBody;
          for (let i = 0; i < sz; i += 8) {
            const rh = 7.5 + ((i % 3) * 2);
            ctx.beginPath(); ctx.ellipse(x + i + 4, y, 6, rh, 0, 0, Math.PI); ctx.fill();
          }
          ctx.fillStyle = mossHighlight;
          for (let i = 0; i < sz; i += 8) {
            ctx.fillRect(x + i + 2.5, y + 3, 3, 2);
          }
          // Mossy river pebble
          drawBorderPebble(x + 14, y + 11, 3, 2.2, '#1e293b', '#86efac');
          drawBorderPebble(x + 36, y + 9, 2.4, 1.8, '#334155', '#4ade80');
          // Fallen bamboo needle pair (sasaha)
          ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 1.3;
          ctx.beginPath(); ctx.moveTo(x + 22, y + 8); ctx.lineTo(x + 28, y + 10); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(x + 24, y + 11); ctx.lineTo(x + 29, y + 11.5); ctx.stroke();
        } else if (side === 'bottom') {
          ctx.fillStyle = mossShadow; ctx.fillRect(x, y + sz - 10, sz, 4);
          ctx.fillStyle = mossDeep;
          for (let i = 6; i < sz; i += 16) {
            const rh = 13 + ((i % 4) * 1.2);
            ctx.beginPath(); ctx.ellipse(x + i, y + sz, 8, rh, 0, 0, Math.PI); ctx.fill();
          }
          ctx.fillStyle = mossBody;
          for (let i = 0; i < sz; i += 8) {
            const rh = 7.5 + ((i % 4) * 1.8);
            ctx.beginPath(); ctx.ellipse(x + i + 4, y + sz, 6, rh, 0, 0, Math.PI); ctx.fill();
          }
          ctx.fillStyle = mossHighlight;
          for (let i = 0; i < sz; i += 8) {
            ctx.fillRect(x + i + 2.5, y + sz - 5, 3, 2);
          }
          drawBorderPebble(x + 18, y + sz - 10, 3, 2.2, '#1e293b', '#86efac');
          drawBorderPebble(x + 38, y + sz - 8, 2.4, 1.8, '#334155', '#4ade80');
          ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 1.3;
          ctx.beginPath(); ctx.moveTo(x + 26, y + sz - 8); ctx.lineTo(x + 32, y + sz - 10); ctx.stroke();
        } else if (side === 'left') {
          ctx.fillStyle = mossShadow; ctx.fillRect(x + 6, y, 4, sz);
          ctx.fillStyle = mossDeep;
          for (let j = 5; j < sz; j += 16) {
            const rw = 13 + ((j % 5) * 1.2);
            ctx.beginPath(); ctx.ellipse(x, y + j, rw, 8, 0, 0, Math.PI * 2); ctx.fill();
          }
          ctx.fillStyle = mossBody;
          for (let j = 0; j < sz; j += 8) {
            const rw = 7.5 + ((j % 3) * 2);
            ctx.beginPath(); ctx.ellipse(x, y + j + 4, rw, 6, 0, 0, Math.PI * 2); ctx.fill();
          }
          drawBorderPebble(x + 11, y + 16, 2.2, 3, '#1e293b', '#86efac');
          drawBorderPebble(x + 9, y + 36, 1.8, 2.4, '#334155', '#4ade80');
        } else if (side === 'right') {
          ctx.fillStyle = mossShadow; ctx.fillRect(x + sz - 10, y, 4, sz);
          ctx.fillStyle = mossDeep;
          for (let j = 6; j < sz; j += 16) {
            const rw = 13 + ((j % 4) * 1.2);
            ctx.beginPath(); ctx.ellipse(x + sz, y + j, rw, 8, 0, 0, Math.PI * 2); ctx.fill();
          }
          ctx.fillStyle = mossBody;
          for (let j = 0; j < sz; j += 8) {
            const rw = 7.5 + ((j % 4) * 1.8);
            ctx.beginPath(); ctx.ellipse(x + sz, y + j + 4, rw, 6, 0, 0, Math.PI * 2); ctx.fill();
          }
          drawBorderPebble(x + sz - 11, y + 20, 2.2, 3, '#1e293b', '#86efac');
          drawBorderPebble(x + sz - 9, y + 38, 1.8, 2.4, '#334155', '#4ade80');
        }
      }

      // 5. LAGO_LOTUS neighbor: Moist wetland shore lobes, rounded river stones, sedge blades & water glints
      else if (neighborBiome === 'LAGO_LOTUS') {
        const peatShadow = 'rgba(4, 47, 46, 0.48)';
        const peatDeep = 'rgba(15, 118, 110, 0.55)';
        const peatBody = 'rgba(13, 148, 136, 0.65)';
        const sedgeColor = '#2dd4bf';

        if (side === 'top') {
          ctx.fillStyle = peatShadow; ctx.fillRect(x, y + 6, sz, 4);
          ctx.fillStyle = peatDeep;
          for (let i = 4; i < sz; i += 16) {
            const rh = 12 + ((i % 5) * 1.2);
            ctx.beginPath(); ctx.ellipse(x + i, y, 7.5, rh, 0, 0, Math.PI); ctx.fill();
          }
          ctx.fillStyle = peatBody;
          for (let i = 0; i < sz; i += 8) {
            ctx.beginPath(); ctx.ellipse(x + i + 4, y, 6, 7, 0, 0, Math.PI); ctx.fill();
          }
          drawBorderPebble(x + 14, y + 10, 3, 2.2, '#64748b', '#cffafe');
          drawBorderPebble(x + 36, y + 9, 2.4, 1.8, '#475569', '#ffffff');
          // Sedge blades & pink lotus petal fleck
          ctx.fillStyle = sedgeColor; ctx.fillRect(x + 8, y + 6, 2, 3); ctx.fillRect(x + 28, y + 6.5, 2, 2.5);
          ctx.fillStyle = '#f472b6'; ctx.fillRect(x + 22, y + 8, 2, 2);
        } else if (side === 'bottom') {
          ctx.fillStyle = peatShadow; ctx.fillRect(x, y + sz - 10, sz, 4);
          ctx.fillStyle = peatDeep;
          for (let i = 6; i < sz; i += 16) {
            const rh = 12 + ((i % 4) * 1.2);
            ctx.beginPath(); ctx.ellipse(x + i, y + sz, 7.5, rh, 0, 0, Math.PI); ctx.fill();
          }
          ctx.fillStyle = peatBody;
          for (let i = 0; i < sz; i += 8) {
            ctx.beginPath(); ctx.ellipse(x + i + 4, y + sz, 6, 7, 0, 0, Math.PI); ctx.fill();
          }
          drawBorderPebble(x + 18, y + sz - 10, 3, 2.2, '#64748b', '#cffafe');
          drawBorderPebble(x + 38, y + sz - 8, 2.4, 1.8, '#475569', '#ffffff');
          ctx.fillStyle = sedgeColor; ctx.fillRect(x + 12, y + sz - 8, 2, 3);
          ctx.fillStyle = '#f472b6'; ctx.fillRect(x + 26, y + sz - 7, 2, 2);
        } else if (side === 'left') {
          ctx.fillStyle = peatShadow; ctx.fillRect(x + 6, y, 4, sz);
          ctx.fillStyle = peatDeep;
          for (let j = 4; j < sz; j += 16) {
            const rw = 12 + ((j % 5) * 1.2);
            ctx.beginPath(); ctx.ellipse(x, y + j, rw, 7.5, 0, 0, Math.PI * 2); ctx.fill();
          }
          ctx.fillStyle = peatBody;
          for (let j = 0; j < sz; j += 8) {
            ctx.beginPath(); ctx.ellipse(x, y + j + 4, 7, 6, 0, 0, Math.PI * 2); ctx.fill();
          }
          drawBorderPebble(x + 11, y + 16, 2.2, 3, '#64748b', '#cffafe');
          drawBorderPebble(x + 9, y + 36, 1.8, 2.4, '#475569', '#ffffff');
        } else if (side === 'right') {
          ctx.fillStyle = peatShadow; ctx.fillRect(x + sz - 10, y, 4, sz);
          ctx.fillStyle = peatDeep;
          for (let j = 6; j < sz; j += 16) {
            const rw = 12 + ((j % 4) * 1.2);
            ctx.beginPath(); ctx.ellipse(x + sz, y + j, rw, 7.5, 0, 0, Math.PI * 2); ctx.fill();
          }
          ctx.fillStyle = peatBody;
          for (let j = 0; j < sz; j += 8) {
            ctx.beginPath(); ctx.ellipse(x + sz, y + j + 4, 7, 6, 0, 0, Math.PI * 2); ctx.fill();
          }
          drawBorderPebble(x + sz - 11, y + 20, 2.2, 3, '#64748b', '#cffafe');
          drawBorderPebble(x + sz - 9, y + 38, 1.8, 2.4, '#475569', '#ffffff');
        }
      }

      // 6. PALACIO_AGUA neighbor: Crystalline teal sand lobes, sea-glass aqua pebbles & mother-of-pearl flecks
      else if (neighborBiome === 'PALACIO_AGUA') {
        const aquaShadow = 'rgba(8, 51, 68, 0.48)';
        const aquaDeep = 'rgba(14, 116, 144, 0.58)';
        const aquaBody = 'rgba(8, 145, 178, 0.65)';
        const pearlGlint = '#cffafe';

        if (side === 'top') {
          ctx.fillStyle = aquaShadow; ctx.fillRect(x, y + 6, sz, 4);
          ctx.fillStyle = aquaDeep;
          for (let i = 4; i < sz; i += 16) {
            const rh = 12 + ((i % 5) * 1.2);
            ctx.beginPath(); ctx.ellipse(x + i, y, 7.5, rh, 0, 0, Math.PI); ctx.fill();
          }
          ctx.fillStyle = aquaBody;
          for (let i = 0; i < sz; i += 8) {
            ctx.beginPath(); ctx.ellipse(x + i + 4, y, 6, 7, 0, 0, Math.PI); ctx.fill();
          }
          drawBorderPebble(x + 14, y + 10, 3, 2.2, '#38bdf8', '#ffffff');
          drawBorderPebble(x + 36, y + 9, 2.4, 1.8, '#0284c7', '#cffafe');
          ctx.fillStyle = pearlGlint; ctx.fillRect(x + 10, y + 5, 2.5, 2); ctx.fillRect(x + 30, y + 6, 3, 1.8);
          ctx.fillStyle = '#facc15'; ctx.fillRect(x + 22, y + 8, 1.8, 1.8);
        } else if (side === 'bottom') {
          ctx.fillStyle = aquaShadow; ctx.fillRect(x, y + sz - 10, sz, 4);
          ctx.fillStyle = aquaDeep;
          for (let i = 6; i < sz; i += 16) {
            const rh = 12 + ((i % 4) * 1.2);
            ctx.beginPath(); ctx.ellipse(x + i, y + sz, 7.5, rh, 0, 0, Math.PI); ctx.fill();
          }
          ctx.fillStyle = aquaBody;
          for (let i = 0; i < sz; i += 8) {
            ctx.beginPath(); ctx.ellipse(x + i + 4, y + sz, 6, 7, 0, 0, Math.PI); ctx.fill();
          }
          drawBorderPebble(x + 18, y + sz - 10, 3, 2.2, '#38bdf8', '#ffffff');
          drawBorderPebble(x + 38, y + sz - 8, 2.4, 1.8, '#0284c7', '#cffafe');
          ctx.fillStyle = pearlGlint; ctx.fillRect(x + 14, y + sz - 7, 2.5, 2);
        } else if (side === 'left') {
          ctx.fillStyle = aquaShadow; ctx.fillRect(x + 6, y, 4, sz);
          ctx.fillStyle = aquaDeep;
          for (let j = 4; j < sz; j += 16) {
            const rw = 12 + ((j % 5) * 1.2);
            ctx.beginPath(); ctx.ellipse(x, y + j, rw, 7.5, 0, 0, Math.PI * 2); ctx.fill();
          }
          ctx.fillStyle = aquaBody;
          for (let j = 0; j < sz; j += 8) {
            ctx.beginPath(); ctx.ellipse(x, y + j + 4, 7, 6, 0, 0, Math.PI * 2); ctx.fill();
          }
          drawBorderPebble(x + 11, y + 16, 2.2, 3, '#38bdf8', '#ffffff');
          drawBorderPebble(x + 9, y + 36, 1.8, 2.4, '#0284c7', '#cffafe');
        } else if (side === 'right') {
          ctx.fillStyle = aquaShadow; ctx.fillRect(x + sz - 10, y, 4, sz);
          ctx.fillStyle = aquaDeep;
          for (let j = 6; j < sz; j += 16) {
            const rw = 12 + ((j % 4) * 1.2);
            ctx.beginPath(); ctx.ellipse(x + sz, y + j, rw, 7.5, 0, 0, Math.PI * 2); ctx.fill();
          }
          ctx.fillStyle = aquaBody;
          for (let j = 0; j < sz; j += 8) {
            ctx.beginPath(); ctx.ellipse(x + sz, y + j + 4, 7, 6, 0, 0, Math.PI * 2); ctx.fill();
          }
          drawBorderPebble(x + sz - 11, y + 20, 2.2, 3, '#38bdf8', '#ffffff');
          drawBorderPebble(x + sz - 9, y + 38, 1.8, 2.4, '#0284c7', '#cffafe');
        }
      }

      // 7. CIDADE_SKATE neighbor: Slate pavement curb tabs, sand joint infill & aggregate border chips
      else if (neighborBiome === 'CIDADE_SKATE') {
        const curbShadow = 'rgba(15, 23, 42, 0.48)';
        const curbDeep = 'rgba(15, 23, 42, 0.65)';
        const curbBody = 'rgba(30, 41, 59, 0.72)';
        const curbBevel = '#64748b';

        if (side === 'top') {
          ctx.fillStyle = curbShadow; ctx.fillRect(x, y + 6, sz, 4);
          ctx.fillStyle = curbDeep;
          for (let i = 4; i < sz; i += 16) {
            const rh = 12 + ((i % 5) * 1.1);
            ctx.fillRect(x + i - 3, y, 7, rh);
          }
          ctx.fillStyle = curbBody;
          for (let i = 0; i < sz; i += 8) {
            ctx.beginPath(); ctx.ellipse(x + i + 4, y, 6, 6.5, 0, 0, Math.PI); ctx.fill();
          }
          ctx.fillStyle = curbBevel; ctx.fillRect(x, y + 5, sz, 1.5);
          drawBorderPebble(x + 14, y + 10, 3, 2, '#475569', '#94a3b8');
          drawBorderPebble(x + 36, y + 8, 2.2, 1.8, '#334155', '#cbd5e1');
        } else if (side === 'bottom') {
          ctx.fillStyle = curbShadow; ctx.fillRect(x, y + sz - 10, sz, 4);
          ctx.fillStyle = curbDeep;
          for (let i = 6; i < sz; i += 16) {
            const rh = 12 + ((i % 4) * 1.1);
            ctx.fillRect(x + i - 3, y + sz - rh, 7, rh);
          }
          ctx.fillStyle = curbBody;
          for (let i = 0; i < sz; i += 8) {
            ctx.beginPath(); ctx.ellipse(x + i + 4, y + sz, 6, 6.5, 0, 0, Math.PI); ctx.fill();
          }
          ctx.fillStyle = curbBevel; ctx.fillRect(x, y + sz - 6.5, sz, 1.5);
          drawBorderPebble(x + 18, y + sz - 10, 3, 2, '#475569', '#94a3b8');
          drawBorderPebble(x + 38, y + sz - 8, 2.2, 1.8, '#334155', '#cbd5e1');
        } else if (side === 'left') {
          ctx.fillStyle = curbShadow; ctx.fillRect(x + 6, y, 4, sz);
          ctx.fillStyle = curbDeep;
          for (let j = 4; j < sz; j += 16) {
            const rw = 12 + ((j % 5) * 1.1);
            ctx.fillRect(x, y + j - 3, rw, 7);
          }
          ctx.fillStyle = curbBody;
          for (let j = 0; j < sz; j += 8) {
            ctx.beginPath(); ctx.ellipse(x, y + j + 4, 6.5, 6, 0, 0, Math.PI * 2); ctx.fill();
          }
          ctx.fillStyle = curbBevel; ctx.fillRect(x + 5, y, 1.5, sz);
          drawBorderPebble(x + 11, y + 16, 2, 3, '#475569', '#94a3b8');
          drawBorderPebble(x + 9, y + 36, 1.8, 2.2, '#334155', '#cbd5e1');
        } else if (side === 'right') {
          ctx.fillStyle = curbShadow; ctx.fillRect(x + sz - 10, y, 4, sz);
          ctx.fillStyle = curbDeep;
          for (let j = 6; j < sz; j += 16) {
            const rw = 12 + ((j % 4) * 1.1);
            ctx.fillRect(x + sz - rw, y + j - 3, rw, 7);
          }
          ctx.fillStyle = curbBody;
          for (let j = 0; j < sz; j += 8) {
            ctx.beginPath(); ctx.ellipse(x + sz, y + j + 4, 6.5, 6, 0, 0, Math.PI * 2); ctx.fill();
          }
          ctx.fillStyle = curbBevel; ctx.fillRect(x + sz - 6.5, y, 1.5, sz);
          drawBorderPebble(x + sz - 11, y + 20, 2, 3, '#475569', '#94a3b8');
          drawBorderPebble(x + sz - 9, y + 38, 1.8, 2.2, '#334155', '#cbd5e1');
        }
      }

      // 8. VILA neighbor: Lush meadow clover lawn tongues, field stones & chamomile daisy specks
      else if (neighborBiome === 'VILA') {
        const vilaShadow = 'rgba(29, 51, 9, 0.45)';
        const vilaDeep = 'rgba(47, 79, 16, 0.65)';
        const vilaBody = 'rgba(67, 106, 24, 0.72)';
        const cloverTip = '#6fa02f';

        if (side === 'top') {
          ctx.fillStyle = vilaShadow; ctx.fillRect(x, y + 6, sz, 4);
          ctx.fillStyle = vilaDeep;
          for (let i = 4; i < sz; i += 16) {
            const rh = 13 + ((i % 5) * 1.2);
            ctx.beginPath(); ctx.ellipse(x + i, y, 8, rh, 0, 0, Math.PI); ctx.fill();
          }
          ctx.fillStyle = vilaBody;
          for (let i = 0; i < sz; i += 7) {
            const rh = 6.5 + ((i % 3) * 2.2);
            ctx.beginPath(); ctx.ellipse(x + i + 3.5, y, 5.5, rh, 0, 0, Math.PI); ctx.fill();
          }
          ctx.fillStyle = cloverTip;
          for (let i = 0; i < sz; i += 9) {
            ctx.fillRect(x + i + 2, y + 4, 2.5, 2);
          }
          drawBorderPebble(x + 14, y + 11, 2.8, 2, '#475569', '#86efac');
          drawBorderPebble(x + 36, y + 9, 2.2, 1.6, '#334155', '#fef08a');
          // Chamomile daisy specks
          ctx.fillStyle = '#ffffff'; ctx.fillRect(x + 24, y + 7, 2, 2);
          ctx.fillStyle = '#facc15'; ctx.fillRect(x + 24.5, y + 7.5, 1, 1);
        } else if (side === 'bottom') {
          ctx.fillStyle = vilaShadow; ctx.fillRect(x, y + sz - 10, sz, 4);
          ctx.fillStyle = vilaDeep;
          for (let i = 6; i < sz; i += 16) {
            const rh = 13 + ((i % 4) * 1.2);
            ctx.beginPath(); ctx.ellipse(x + i, y + sz, 8, rh, 0, 0, Math.PI); ctx.fill();
          }
          ctx.fillStyle = vilaBody;
          for (let i = 0; i < sz; i += 7) {
            const rh = 6.5 + ((i % 4) * 2);
            ctx.beginPath(); ctx.ellipse(x + i + 3.5, y + sz, 5.5, rh, 0, 0, Math.PI); ctx.fill();
          }
          ctx.fillStyle = cloverTip;
          for (let i = 0; i < sz; i += 9) {
            ctx.fillRect(x + i + 2, y + sz - 6, 2.5, 2);
          }
          drawBorderPebble(x + 18, y + sz - 10, 2.8, 2, '#475569', '#86efac');
          drawBorderPebble(x + 38, y + sz - 8, 2.2, 1.6, '#334155', '#fef08a');
          ctx.fillStyle = '#ffffff'; ctx.fillRect(x + 28, y + sz - 8, 2, 2);
          ctx.fillStyle = '#facc15'; ctx.fillRect(x + 28.5, y + sz - 7.5, 1, 1);
        } else if (side === 'left') {
          ctx.fillStyle = vilaShadow; ctx.fillRect(x + 6, y, 4, sz);
          ctx.fillStyle = vilaDeep;
          for (let j = 4; j < sz; j += 16) {
            const rw = 13 + ((j % 5) * 1.2);
            ctx.beginPath(); ctx.ellipse(x, y + j, rw, 8, 0, 0, Math.PI * 2); ctx.fill();
          }
          ctx.fillStyle = vilaBody;
          for (let j = 0; j < sz; j += 7) {
            const rw = 6.5 + ((j % 3) * 2.2);
            ctx.beginPath(); ctx.ellipse(x, y + j + 3.5, rw, 5.5, 0, 0, Math.PI * 2); ctx.fill();
          }
          drawBorderPebble(x + 11, y + 16, 2, 2.8, '#475569', '#86efac');
          drawBorderPebble(x + 9, y + 36, 1.8, 2.2, '#334155', '#fef08a');
        } else if (side === 'right') {
          ctx.fillStyle = vilaShadow; ctx.fillRect(x + sz - 10, y, 4, sz);
          ctx.fillStyle = vilaDeep;
          for (let j = 6; j < sz; j += 16) {
            const rw = 13 + ((j % 4) * 1.2);
            ctx.beginPath(); ctx.ellipse(x + sz, y + j, rw, 8, 0, 0, Math.PI * 2); ctx.fill();
          }
          ctx.fillStyle = vilaBody;
          for (let j = 0; j < sz; j += 7) {
            const rw = 6.5 + ((j % 4) * 2);
            ctx.beginPath(); ctx.ellipse(x + sz, y + j + 3.5, rw, 5.5, 0, 0, Math.PI * 2); ctx.fill();
          }
          drawBorderPebble(x + sz - 11, y + 20, 2, 2.8, '#475569', '#86efac');
          drawBorderPebble(x + sz - 9, y + 38, 1.8, 2.2, '#334155', '#fef08a');
        }
      }
    };

    if (topNeighbor) blendEdge(topNeighbor, 'top');
    if (bottomNeighbor) blendEdge(bottomNeighbor, 'bottom');
    if (leftNeighbor) blendEdge(leftNeighbor, 'left');
    if (rightNeighbor) blendEdge(rightNeighbor, 'right');

    // Helper for multi-tiered diagonal corner blend lobes with corner border pebble
    const blendCornerLobe = (neighborBiome: string, cx: number, cy: number) => {
      const cornerDeep = neighborBiome === 'NEVE'
        ? '#cbd5e1'
        : neighborBiome === 'DESERTO'
        ? 'rgba(180, 83, 9, 0.65)'
        : neighborBiome === 'LAVA'
        ? '#0c0a09'
        : neighborBiome === 'BAMBU'
        ? '#14532d'
        : neighborBiome === 'LAGO_LOTUS'
        ? 'rgba(15, 118, 110, 0.65)'
        : neighborBiome === 'PALACIO_AGUA'
        ? 'rgba(14, 116, 144, 0.65)'
        : neighborBiome === 'CIDADE_SKATE'
        ? 'rgba(15, 23, 42, 0.65)'
        : 'rgba(47, 79, 16, 0.65)';

      const cornerBody = neighborBiome === 'NEVE'
        ? '#f8fafc'
        : neighborBiome === 'DESERTO'
        ? '#f59e0b'
        : neighborBiome === 'LAVA'
        ? '#1c1917'
        : neighborBiome === 'BAMBU'
        ? '#1b6144'
        : neighborBiome === 'LAGO_LOTUS'
        ? '#0d9488'
        : neighborBiome === 'PALACIO_AGUA'
        ? '#0891b2'
        : neighborBiome === 'CIDADE_SKATE'
        ? '#1e293b'
        : '#436a18';

      // Tier 1: Outer shadow/deep base
      ctx.fillStyle = 'rgba(30, 41, 59, 0.35)';
      ctx.beginPath();
      ctx.arc(cx, cy, 11, 0, Math.PI * 2);
      ctx.fill();

      // Tier 2: Mid-reach lobe
      ctx.fillStyle = cornerDeep;
      ctx.beginPath();
      ctx.arc(cx, cy, 8.5, 0, Math.PI * 2);
      ctx.fill();

      // Tier 3: Core lobe
      ctx.fillStyle = cornerBody;
      ctx.beginPath();
      ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
      ctx.fill();

      // Corner border pebble
      drawBorderPebble(cx, cy, 2.2, 1.8, cornerDeep, '#ffffff');
    };

    if (tlNeighbor) blendCornerLobe(tlNeighbor, x, y);
    if (trNeighbor) blendCornerLobe(trNeighbor, x + sz, y);
    if (blNeighbor) blendCornerLobe(blNeighbor, x, y + sz);
    if (brNeighbor) blendCornerLobe(brNeighbor, x + sz, y + sz);

    ctx.restore();
  }

  // Pass 5: Hand-crafted Island Coastlines & World Boundaries (eliminating raw sliced tile boxes at the world rim)
  private desenharCostasELimitesDaIlha(ctx: CanvasRenderingContext2D, r: number, c: number, x: number, y: number, sz: number, biome: string, tile: number): void {
    const time = Date.now() / 800;
    const wave = Math.sin(time * 2.6 + (r * 0.3) + (c * 0.35)) * 3.2;
    const waveCos = Math.cos(time * 2.2 + (r * 0.35) + (c * 0.25)) * 2.8;

    ctx.save();

    // -------------------------------------------------------------
    // NORTH COASTLINE (r === 0) — World Northern Sea Boundary
    // -------------------------------------------------------------
    if (r === 0) {
      if (biome === 'NEVE') {
        // Alpine Sea-Cliffs (Kaigan-dan): Craggy granite brow with snow overhangs & icicles
        // 1. Deep abyss drop-shadow above the cliff
        ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
        ctx.fillRect(x, y, sz, 4);

        // 2. Chiseled granite rock facet
        ctx.fillStyle = '#334155';
        ctx.fillRect(x, y + 2, sz, 6);

        // West-facing sunlit faceted ridges (120° light vector)
        ctx.fillStyle = '#64748b';
        ctx.beginPath();
        ctx.moveTo(x + 4, y + 2); ctx.lineTo(x + 14, y + 8); ctx.lineTo(x + 10, y + 8); ctx.lineTo(x + 2, y + 2);
        ctx.moveTo(x + 24, y + 2); ctx.lineTo(x + 36, y + 8); ctx.lineTo(x + 32, y + 8); ctx.lineTo(x + 22, y + 2);
        ctx.fill();

        // 3. Frosted snow cornice (Kanzashi) scalloping down over the cliff face
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.moveTo(x, y + 3);
        for (let i = 0; i < sz; i += 12) {
          ctx.quadraticCurveTo(x + i + 6, y + 7.5 + ((i % 8) ? 1.5 : 0), x + i + 12, y + 3);
        }
        ctx.lineTo(x + sz, y);
        ctx.lineTo(x, y);
        ctx.closePath();
        ctx.fill();

        // 4. Glacial icicles hanging over the northern sea
        ctx.fillStyle = 'rgba(224, 242, 254, 0.85)';
        ctx.beginPath();
        ctx.moveTo(x + 8, y + 6); ctx.lineTo(x + 10, y + 11); ctx.lineTo(x + 12, y + 6);
        ctx.moveTo(x + 26, y + 6); ctx.lineTo(x + 28, y + 12); ctx.lineTo(x + 30, y + 6);
        ctx.moveTo(x + 38, y + 6); ctx.lineTo(x + 40, y + 10); ctx.lineTo(x + 42, y + 6);
        ctx.fill();

        // 5. Breaking arctic sea foam wash
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(x, y + 1.5 + wave);
        ctx.quadraticCurveTo(x + sz * 0.5, y + 3.5 + waveCos, x + sz, y + 1.5 + wave);
        ctx.stroke();
      } else {
        // Temperate Emerald Coastline (BAMBU / VILA): Sod overhang with cedar retaining pilings (Kui)
        // 1. Cedar retaining pilings (Kui) driven into the shorebed
        ctx.fillStyle = '#451a03';
        for (let p = 6; p < sz; p += 16) {
          ctx.fillRect(x + p, y, 5, 8);
          // Highlight on piling side
          ctx.fillStyle = '#78350f';
          ctx.fillRect(x + p + 1, y, 1.8, 8);
          ctx.fillStyle = '#451a03';
        }

        // 2. Earth foundation shelf
        ctx.fillStyle = '#78350f';
        ctx.fillRect(x, y + 2, sz, 4);

        // 3. Overhanging grass turf scalloping
        ctx.fillStyle = '#15803d';
        ctx.beginPath();
        ctx.moveTo(x, y + 3);
        for (let i = 0; i < sz; i += 10) {
          ctx.quadraticCurveTo(x + i + 5, y + 6.5, x + i + 10, y + 3);
        }
        ctx.lineTo(x + sz, y);
        ctx.lineTo(x, y);
        ctx.closePath();
        ctx.fill();

        // 4. Foaming green-tinted sea wash along pilings
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(x, y + 2 + wave);
        ctx.quadraticCurveTo(x + sz * 0.5, y + 4.5 + waveCos, x + sz, y + 2 + wave);
        ctx.stroke();
      }
    }

    // -------------------------------------------------------------
    // SOUTH COASTLINE (r === this.ROWS - 1) — World Southern Sea Boundary
    // -------------------------------------------------------------
    if (r === this.ROWS - 1) {
      if (biome === 'DESERTO') {
        // Golden Dunes & Sun-Baked Coral Coastline
        // 1. Shallow turquoise coral reef shoal shelf extending into sea
        ctx.fillStyle = 'rgba(45, 212, 191, 0.35)';
        ctx.fillRect(x, y + sz - 10, sz, 10);

        // 2. Wind-rippled sand dune berm
        ctx.fillStyle = '#c88738';
        ctx.beginPath();
        ctx.moveTo(x, y + sz - 8);
        ctx.quadraticCurveTo(x + sz * 0.3, y + sz - 12, x + sz * 0.65, y + sz - 7);
        ctx.quadraticCurveTo(x + sz * 0.85, y + sz - 5, x + sz, y + sz - 8);
        ctx.lineTo(x + sz, y + sz);
        ctx.lineTo(x, y + sz);
        ctx.closePath();
        ctx.fill();

        // 3. Fine quartz highlight along dune crest
        ctx.fillStyle = '#f5cb7b';
        ctx.beginPath();
        ctx.moveTo(x + 4, y + sz - 9);
        ctx.quadraticCurveTo(x + sz * 0.3, y + sz - 13, x + sz * 0.65, y + sz - 8);
        ctx.strokeStyle = '#f5cb7b';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // 4. Breaking ocean surf foam wash
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(x, y + sz - 6 + wave);
        ctx.quadraticCurveTo(x + sz * 0.5, y + sz - 8 + waveCos, x + sz, y + sz - 6 + wave);
        ctx.stroke();
      } else if (biome === 'LAVA') {
        // Volcanic Columnar Basalt & Sea-Steam Coastline
        // 1. Columnar dark basalt sea-ledges
        ctx.fillStyle = '#1c1917';
        ctx.fillRect(x, y + sz - 10, sz, 10);

        // Column dividers
        ctx.strokeStyle = '#0c0a09';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + 12, y + sz - 10); ctx.lineTo(x + 12, y + sz);
        ctx.moveTo(x + 26, y + sz - 10); ctx.lineTo(x + 26, y + sz);
        ctx.moveTo(x + 38, y + sz - 10); ctx.lineTo(x + 38, y + sz);
        ctx.stroke();

        // Glowing fissure veins near sea level
        ctx.fillStyle = 'rgba(249, 115, 22, 0.7)';
        ctx.fillRect(x + 13, y + sz - 5, 4, 2);
        ctx.fillRect(x + 27, y + sz - 7, 3, 2);

        // Hot sea-steam puffs
        ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.beginPath();
        ctx.arc(x + 18, y + sz - 11 + wave * 0.5, 5.5, 0, Math.PI * 2);
        ctx.arc(x + 34, y + sz - 9 + waveCos * 0.5, 4.5, 0, Math.PI * 2);
        ctx.fill();

        // Breaking surf on hot basalt
        ctx.strokeStyle = 'rgba(254, 215, 170, 0.7)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(x, y + sz - 7 + wave);
        ctx.quadraticCurveTo(x + sz * 0.5, y + sz - 9 + waveCos, x + sz, y + sz - 7 + wave);
        ctx.stroke();
      } else {
        // Stone Harbor Seawall Quay (VILA)
        // Ashlar granite quay blocks
        ctx.fillStyle = '#334155';
        ctx.fillRect(x, y + sz - 8, sz, 8);
        ctx.fillStyle = '#64748b';
        ctx.fillRect(x, y + sz - 8, sz, 2.5); // Coping rim

        // Stone joint vertical lines
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x + 16, y + sz - 8); ctx.lineTo(x + 16, y + sz);
        ctx.moveTo(x + 36, y + sz - 8); ctx.lineTo(x + 36, y + sz);
        ctx.stroke();

        // Dock mooring piling
        ctx.fillStyle = '#451a03';
        ctx.fillRect(x + 8, y + sz - 11, 6, 6);
        ctx.fillStyle = '#78350f';
        ctx.fillRect(x + 9, y + sz - 11, 2, 6);

        // Breaking wave wash against the stone quay
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(x, y + sz - 5 + wave);
        ctx.quadraticCurveTo(x + sz * 0.5, y + sz - 7 + waveCos, x + sz, y + sz - 5 + wave);
        ctx.stroke();
      }
    }

    // -------------------------------------------------------------
    // WEST COASTLINE (c === 0) — World Western Sea Boundary
    // -------------------------------------------------------------
    if (c === 0) {
      if (biome === 'PALACIO_AGUA') {
        // Sunken Water Palace Submerged Mosaic Steps & Coral Lagoon
        ctx.fillStyle = 'rgba(14, 116, 144, 0.45)';
        ctx.fillRect(x, y, 10, sz);

        // Submerged lapis lazuli mosaic tiles
        ctx.fillStyle = '#0891b2';
        ctx.fillRect(x + 2, y + 4, 3, 3);
        ctx.fillRect(x + 2, y + 16, 3, 3);
        ctx.fillRect(x + 2, y + 28, 3, 3);
        ctx.fillRect(x + 2, y + 40, 3, 3);

        // White lapis border trim
        ctx.fillStyle = 'rgba(207, 250, 254, 0.75)';
        ctx.fillRect(x + 6, y, 2, sz);

        // Gentle lagoon surf
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + 5 + waveCos, y);
        ctx.quadraticCurveTo(x + 7 + wave, y + sz * 0.5, x + 5 + waveCos, y + sz);
        ctx.stroke();
      } else {
        // Natural Sandstone Bluff & Pebble Shore
        ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
        ctx.fillRect(x, y, 6, sz);
        ctx.fillStyle = '#78350f';
        ctx.fillRect(x + 2, y, 3, sz);

        // Overhang turf rim
        ctx.fillStyle = (biome === 'NEVE') ? '#f8fafc' : (biome === 'DESERTO' ? '#d97706' : '#15803d');
        ctx.beginPath();
        ctx.moveTo(x + 3, y);
        for (let j = 0; j < sz; j += 10) {
          ctx.quadraticCurveTo(x + 6.5, y + j + 5, x + 3, y + j + 10);
        }
        ctx.lineTo(x, y + sz);
        ctx.lineTo(x, y);
        ctx.closePath();
        ctx.fill();

        // Wave wash
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(x + 3 + wave, y);
        ctx.quadraticCurveTo(x + 5 + waveCos, y + sz * 0.5, x + 3 + wave, y + sz);
        ctx.stroke();
      }
    }

    // -------------------------------------------------------------
    // EAST COASTLINE (c === this.COLS - 1) — World Eastern Sea Boundary
    // -------------------------------------------------------------
    if (c === this.COLS - 1) {
      if (biome === 'CIDADE_SKATE') {
        // Skate City Promenade Municipal Seawall
        // 1. Granite seawall foundation
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(x + sz - 9, y, 9, sz);

        // 2. Dressed coping stone slab
        ctx.fillStyle = '#475569';
        ctx.fillRect(x + sz - 7, y, 4, sz);

        // 3. Highlight bevel
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(x + sz - 8, y, 1.5, sz);

        // Expansion joint groove every 16px
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(x + sz - 9, y + 16, 9, 1.5);
        ctx.fillRect(x + sz - 9, y + 34, 9, 1.5);

        // Marine mooring bollard
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(x + sz - 11, y + 20, 5, 8);
        ctx.fillStyle = '#f59e0b'; // Brass bollard cap
        ctx.fillRect(x + sz - 12, y + 19, 7, 2.5);

        // Ocean splash breaking against seawall
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(x + sz - 5 + waveCos, y);
        ctx.quadraticCurveTo(x + sz - 7 + wave, y + sz * 0.5, x + sz - 5 + waveCos, y + sz);
        ctx.stroke();
      } else {
        // Coastal rock shelf
        ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
        ctx.fillRect(x + sz - 6, y, 6, sz);
        ctx.fillStyle = (biome === 'LAVA') ? '#1c1917' : '#57534e';
        ctx.fillRect(x + sz - 5, y, 3, sz);

        // Edge wash
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(x + sz - 3 + wave, y);
        ctx.quadraticCurveTo(x + sz - 5 + waveCos, y + sz * 0.5, x + sz - 3 + wave, y + sz);
        ctx.stroke();
      }
    }

    // -------------------------------------------------------------
    // 4 CORNER CAPES (Promontory Headlands bridging orthogonal coasts)
    // -------------------------------------------------------------
    // Northwest Cape (r === 0, c === 0)
    if (r === 0 && c === 0) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.6)';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 14, y);
      ctx.quadraticCurveTo(x + 8, y + 8, x, y + 14);
      ctx.closePath();
      ctx.fill();

      // Rounded headland rock
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.arc(x + 7, y + 7, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Northeast Cape (r === 0, c === this.COLS - 1)
    if (r === 0 && c === this.COLS - 1) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.6)';
      ctx.beginPath();
      ctx.moveTo(x + sz, y);
      ctx.lineTo(x + sz - 14, y);
      ctx.quadraticCurveTo(x + sz - 8, y + 8, x + sz, y + 14);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.arc(x + sz - 7, y + 7, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Southwest Cape (r === this.ROWS - 1, c === 0)
    if (r === this.ROWS - 1 && c === 0) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.6)';
      ctx.beginPath();
      ctx.moveTo(x, y + sz);
      ctx.lineTo(x + 14, y + sz);
      ctx.quadraticCurveTo(x + 8, y + sz - 8, x, y + sz - 14);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#b45309';
      ctx.beginPath();
      ctx.arc(x + 7, y + sz - 7, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Southeast Cape (r === this.ROWS - 1, c === this.COLS - 1)
    if (r === this.ROWS - 1 && c === this.COLS - 1) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.6)';
      ctx.beginPath();
      ctx.moveTo(x + sz, y + sz);
      ctx.lineTo(x + sz - 14, y + sz);
      ctx.quadraticCurveTo(x + sz - 8, y + sz - 8, x + sz, y + sz - 14);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#292524';
      ctx.beginPath();
      ctx.arc(x + sz - 7, y + sz - 7, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }


  // 3. Ground Decals: Swimming Koi Fish, Water Lilies, Tatami, Footprints
  public renderDecals(ctx: CanvasRenderingContext2D, camera: Camera, w: number = 800, h: number = 450): void {
    const time = Date.now() / 1000;

    // Render Swimming Koi Fish in rivers & Lotus Lake
    for (let i = 0; i < this.koiFish.length; i++) {
      const fish = this.koiFish[i];
      const dx = fish.targetX - fish.x;
      const dy = fish.targetY - fish.y;
      const dist = Math.hypot(dx, dy);

      if (dist < 15) {
        fish.targetX = fish.x + (Math.random() - 0.5) * 160;
        fish.targetY = fish.y + (Math.random() - 0.5) * 120;
      } else {
        fish.angle = Math.atan2(dy, dx);
        fish.x += Math.cos(fish.angle) * fish.speed * 0.016;
        fish.y += Math.sin(fish.angle) * fish.speed * 0.016;
      }

      const fx = fish.x - camera.x;
      const fy = fish.y - camera.y;

      if (fx > -30 && fx < w + 30 && fy > -30 && fy < h + 30) {
        this.desenharKoiFish(ctx, fx, fy, fish.angle, fish.colorType, time + fish.tailPhase);
      }
    }

    // Spatial bucket query for ground decals
    const bSize = this.spatialBucketSize;
    const startBC = Math.floor((camera.x - 64) / bSize);
    const endBC = Math.floor((camera.x + w + 64) / bSize);
    const startBR = Math.floor((camera.y - 64) / bSize);
    const endBR = Math.floor((camera.y + h + 64) / bSize);

    for (let br = startBR; br <= endBR; br++) {
      for (let bc = startBC; bc <= endBC; bc++) {
        const bucket = this.decalBuckets.get(`${bc},${br}`);
        if (!bucket) continue;

        for (let i = 0; i < bucket.length; i++) {
          const obj = bucket[i];
          const ox = obj.x - camera.x;
          const oy = obj.y - camera.y;
          if (ox < -64 || ox > w + 64 || oy < -64 || oy > h + 64) continue;

          const variant = obj.type === 'lotus' ? (obj.x + obj.y) % 10 : 0;
          const cacheKey = `${obj.type}_${obj.sz}_${variant}`;
          let cached = this.decalSpriteCache.get(cacheKey);

          if (!cached) {
            const anchorX = 16;
            const anchorY = 16;
            const { canvas, ctx: dCtx } = this.createScratchCanvas(80, 80);
            const sCtx = dCtx as CanvasRenderingContext2D;
            if (obj.type === 'tatami_spectator') {
              this.desenharTatamiSpectator(sCtx, anchorX, anchorY, obj.sz);
            } else if (obj.type === 'raias_nado') {
              this.desenharRaiasNado(sCtx, anchorX, anchorY, obj.sz);
            } else if (obj.type === 'estrela_do_mar') {
              this.desenharEstrelaDoMar(sCtx, anchorX, anchorY, obj.sz);
            } else if (obj.type === 'fossil') {
              this.desenharFossil(sCtx, anchorX, anchorY, obj.sz);
            } else if (obj.type === 'lotus') {
              this.desenharLotus(sCtx, anchorX, anchorY, variant);
            }
            cached = { canvas, anchorX, anchorY };
            this.decalSpriteCache.set(cacheKey, cached);
          }

          ctx.drawImage(
            cached.canvas as CanvasImageSource,
            Math.round(ox - cached.anchorX),
            Math.round(oy - cached.anchorY)
          );
        }
      }
    }
  }

  // Graceful Japanese Koi Fish animation
  private desenharKoiFish(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, type: 'kohaku' | 'showa' | 'ogon', phase: number): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    const tailWiggle = Math.sin(phase * 6) * 3;

    // Soft water shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.beginPath();
    ctx.ellipse(0, 3, 11, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Body
    let bodyColor = '#ffffff';
    let spotColor = '#ef4444';
    if (type === 'ogon') {
      bodyColor = '#facc15';
      spotColor = '#f59e0b';
    } else if (type === 'showa') {
      bodyColor = '#0f172a';
      spotColor = '#ef4444';
    }

    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.ellipse(0, 0, 10, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Spots (Calico / Kohaku red patches)
    ctx.fillStyle = spotColor;
    ctx.beginPath();
    ctx.ellipse(-2, -1, 4, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(4, 1, 3, 2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Translucent Pectoral Fins
    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.beginPath();
    ctx.ellipse(2, -5, 4, 2, Math.PI / 4, 0, Math.PI * 2);
    ctx.ellipse(2, 5, 4, 2, -Math.PI / 4, 0, Math.PI * 2);
    ctx.fill();

    // Swishing Tail Fin
    ctx.beginPath();
    ctx.moveTo(-9, 0);
    ctx.lineTo(-16, tailWiggle - 4);
    ctx.lineTo(-13, tailWiggle);
    ctx.lineTo(-16, tailWiggle + 4);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  // 4. Retrieve visible vertical scenery entities for Y-Sorting (Spatial Bucket Culling)
  public getVisibleScenery(camera: Camera, width: number, height: number, margin: number = 160): SceneryEntity[] {
    const list: SceneryEntity[] = [];
    const bSize = this.spatialBucketSize;
    const startBC = Math.floor((camera.x - margin) / bSize);
    const endBC = Math.floor((camera.x + width + margin) / bSize);
    const startBR = Math.floor((camera.y - margin) / bSize);
    const endBR = Math.floor((camera.y + height + margin) / bSize);

    for (let br = startBR; br <= endBR; br++) {
      for (let bc = startBC; bc <= endBC; bc++) {
        const bucket = this.sceneryBuckets.get(`${bc},${br}`);
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i++) {
          const obj = bucket[i];
          const ox = obj.x - camera.x;
          const oy = obj.y - camera.y;
          if (ox > -margin && ox < width + margin && oy > -margin && oy < height + margin) {
            list.push(obj);
          }
        }
      }
    }
    return list;
  }

  private drawSceneryEntityRaw(ctx: CanvasRenderingContext2D, ox: number, oy: number, obj: SceneryEntity, seed: number): void {
    switch (obj.type) {
      case 'cerejeira':
        this.desenharCerejeira(ctx, ox, oy, obj.sz, seed);
        break;
      case 'pinheiro':
        this.desenharPinheiro(ctx, ox, oy, obj.sz, false, seed);
        break;
      case 'pinheiro_neve':
        this.desenharPinheiro(ctx, ox, oy, obj.sz, true, seed);
        break;
      case 'bambu':
        this.desenharBambu(ctx, ox, oy, obj.sz, seed);
        break;
      case 'torii':
        this.desenharTorii(ctx, ox, oy, obj.sz);
        break;
      case 'pagoda':
        this.desenharPagoda(ctx, ox, oy, obj.sz);
        break;
      case 'estatua_jizo':
        this.desenharJizo(ctx, ox, oy, obj.sz);
        break;
      case 'lanterna_vila':
        this.desenharLanternaVila(ctx, ox, oy, obj.sz, seed);
        break;
      case 'poco':
        this.desenharPoco(ctx, ox, oy, obj.sz);
        break;
      case 'casa_minka':
        this.desenharCasaMinka(ctx, ox, oy, obj.sz, seed);
        break;
      case 'placa_sinal':
        this.desenharPlacaSinal(ctx, ox, oy, obj.sz, seed);
        break;
      case 'fogueira':
        this.desenharFogueira(ctx, ox, oy, obj.sz);
        break;
      case 'boneco_neve':
        this.desenharBonecoNeve(ctx, ox, oy, obj.sz, seed);
        break;
      case 'cacto':
        this.desenharCacto(ctx, ox, oy, obj.sz, seed);
        break;
      case 'ruina_deserto':
        this.desenharRuinaDeserto(ctx, ox, oy, obj.sz, seed);
        break;
      case 'cristal_lava':
        this.desenharCristalLava(ctx, ox, oy, obj.sz, seed);
        break;
      case 'coral':
        this.desenharCoral(ctx, ox, oy, obj.sz, seed);
        break;
      case 'barco':
        this.desenharBarco(ctx, ox, oy, obj.sz);
        break;
      case 'alvo_arquearia':
        this.desenharAlvoArquearia(ctx, ox, oy, obj.sz, seed);
        break;
      case 'suporte_bows':
        this.desenharSuporteBows(ctx, ox, oy, obj.sz, seed);
        break;
      case 'mesa_pingpong':
        this.desenharMesaPingPong(ctx, ox, oy, obj.sz, seed);
        break;
      case 'parede_escalada':
        this.desenharParedeEscalada(ctx, ox, oy, obj.sz, seed);
        break;
      case 'swim_block':
        this.desenharSwimBlock(ctx, ox, oy, obj.sz, seed);
        break;
      case 'rampa_skate':
        this.desenharRampaSkate(ctx, ox, oy, obj.sz, seed);
        break;
      case 'obstaculo_skate':
        this.desenharObstaculoSkate(ctx, ox, oy, obj.sz, seed);
        break;
      case 'hurdle_corrida':
        this.desenharHurdleCorrida(ctx, ox, oy, obj.sz, seed);
        break;
      case 'trave_rugby':
        this.desenharTraveRugby(ctx, ox, oy, obj.sz);
        break;
      case 'lava_rugby_ball':
        this.desenharLavaRugbyBall(ctx, ox, oy, obj.sz);
        break;
      case 'nobori_banner':
        this.desenharNoboriBanner(ctx, ox, oy, obj.sz, obj.extra?.color || '#dc2626', obj.extra?.emblem || 'paw');
        break;
      case 'banco_cha':
        this.desenharBancoCha(ctx, ox, oy, obj.sz);
        break;
      case 'shishi_odoshi':
        this.desenharShishiOdoshi(ctx, ox, oy, obj.sz);
        break;
      case 'chochin_varal':
        this.desenharChochinVaral(ctx, ox, oy, obj.sz);
        break;
      case 'salgueiro':
        this.desenharSalgueiro(ctx, ox, oy, obj.sz, seed);
        break;
      case 'rocha_alpina':
        this.desenharRochaAlpina(ctx, ox, oy, obj.sz, seed);
        break;
      case 'pedra_zen':
      case 'rocha_jardim':
        this.desenharPedraZen(ctx, ox, oy, obj.sz, obj.type === 'rocha_jardim', seed);
        break;
      case 'coluna_aquatica':
        this.desenharColunaAquatica(ctx, ox, oy, obj.sz);
        break;
      case 'poste_cidade':
        this.desenharPosteCidade(ctx, ox, oy, obj.sz);
        break;
      case 'cone_skate':
        this.desenharConeSkate(ctx, ox, oy, obj.sz);
        break;
      case 'arbusto_deserto':
        this.desenharArbustoDeserto(ctx, ox, oy, obj.sz, seed);
        break;
      case 'rocha_basalto':
        this.desenharRochaBasalto(ctx, ox, oy, obj.sz, seed);
        break;
    }
  }

  // 5. Draw a Scenery Entity with Sprite Cache (static & tree variants) + Dynamic Fallbacks
  public renderSceneryEntity(ctx: CanvasRenderingContext2D, obj: SceneryEntity, camera: Camera): void {
    const ox = obj.x - camera.x;
    const oy = obj.y - camera.y;
    const seed = Math.abs(Math.floor((obj.x * 37 + obj.y * 19 + (obj.id ? obj.id.charCodeAt(0) * 11 : 0)) / 8));
    const patinaKey = this.sceneryPatinaCache.get(obj) || 'NONE';

    if (
      obj.type === 'lanterna_vila' ||
      obj.type === 'fogueira' ||
      obj.type === 'cristal_lava' ||
      obj.type === 'shishi_odoshi' ||
      obj.type === 'chochin_varal' ||
      obj.type === 'poste_cidade' ||
      obj.type === 'nobori_banner'
    ) {
      this.drawSceneryEntityRaw(ctx, ox, oy, obj, seed);
      this.renderTransitionalSceneryPatina(ctx, ox, oy, obj, patinaKey);
      return;
    }

    const variantKey = obj.type === 'cacto' ? seed % 21 : seed % 12;
    const cacheKey = `${obj.type}_${variantKey}_${obj.sz}_${patinaKey}`;
    let cached = this.scenerySpriteCache.get(cacheKey);

    if (!cached) {
      const anchorX = 56;
      const anchorY = 92;
      const { canvas, ctx: sCtx } = this.createScratchCanvas(160, 160);
      this.isBakingScenerySprite = true;
      try {
        this.drawSceneryEntityRaw(sCtx as CanvasRenderingContext2D, anchorX, anchorY, obj, seed);
        this.renderTransitionalSceneryPatina(sCtx as CanvasRenderingContext2D, anchorX, anchorY, obj, patinaKey);
      } finally {
        this.isBakingScenerySprite = false;
      }
      cached = { canvas, anchorX, anchorY };
      this.scenerySpriteCache.set(cacheKey, cached);
    }

    const sz = obj.sz || 48;
    const isSwayTree =
      obj.type === 'cerejeira' ||
      obj.type === 'pinheiro' ||
      obj.type === 'pinheiro_neve' ||
      obj.type === 'bambu' ||
      obj.type === 'salgueiro';

    if (isSwayTree) {
      const time = Date.now() / (obj.type === 'bambu' ? 1300 : 1500);
      const sway = Math.sin(time * 0.85 + ox * 0.03 + oy * 0.015 + seed * 1.3) * 0.022;
      const pivotX = ox + sz / 2;
      const pivotY = oy + sz - 4;
      ctx.save();
      ctx.translate(pivotX, pivotY);
      ctx.rotate(sway);
      ctx.drawImage(
        cached.canvas as CanvasImageSource,
        -(sz / 2 + cached.anchorX),
        -(sz - 4 + cached.anchorY)
      );
      ctx.restore();
    } else {
      ctx.drawImage(
        cached.canvas as CanvasImageSource,
        Math.round(ox - cached.anchorX),
        Math.round(oy - cached.anchorY)
      );
    }
  }

  // 5b. Subtle Transitional Scenery Patina (Precomputed neighbor lookup via sceneryPatinaCache)
  private renderTransitionalSceneryPatina(
    ctx: CanvasRenderingContext2D,
    ox: number,
    oy: number,
    obj: SceneryEntity,
    cachedPatina?: string
  ): void {
    const rawPatina = cachedPatina ?? this.sceneryPatinaCache.get(obj) ?? 'NONE';
    if (!rawPatina || rawPatina === 'NONE') return;

    const sepIdx = rawPatina.lastIndexOf('_');
    const neighborBiome = sepIdx > 0 ? rawPatina.slice(0, sepIdx) : rawPatina;
    const intensity = rawPatina.endsWith('_1') ? 1.0 : 0.55;

    const sz = obj.sz || 48;
    const baseW = sz * 0.75;
    const baseCenterX = ox + sz * 0.5;
    const baseCenterY = oy + sz * 0.88;

    ctx.save();

    // 1. NEVE proximity: Soft alpine frost glaze on upper horizontal surfaces & base melt moisture
    if (neighborBiome === 'NEVE') {
      ctx.fillStyle = `rgba(241, 245, 249, ${0.45 * intensity})`;
      ctx.beginPath();
      ctx.ellipse(baseCenterX - 2, oy + sz * 0.35, sz * 0.32, 2.5, -0.1, 0, Math.PI * 2);
      ctx.fill();

      // Crystalline frost flecks
      ctx.fillStyle = `rgba(255, 255, 255, ${0.65 * intensity})`;
      ctx.fillRect(baseCenterX - 6, oy + sz * 0.34, 1.8, 1.8);
      ctx.fillRect(baseCenterX + 8, oy + sz * 0.38, 1.5, 1.5);

      // Damp thawing soil ring around base
      ctx.fillStyle = `rgba(30, 41, 59, ${0.28 * intensity})`;
      ctx.beginPath();
      ctx.ellipse(baseCenterX + 1, baseCenterY + 2, baseW * 0.45, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // 2. DESERTO proximity: Warm terracotta dust wash on windward side & fine sand grains at foot
    else if (neighborBiome === 'DESERTO') {
      ctx.fillStyle = `rgba(217, 119, 6, ${0.22 * intensity})`;
      ctx.beginPath();
      ctx.ellipse(baseCenterX - 3, baseCenterY - 1, baseW * 0.42, 3.5, 0.1, 0, Math.PI * 2);
      ctx.fill();

      // Golden desert sand apron at foot
      ctx.fillStyle = `rgba(245, 158, 11, ${0.35 * intensity})`;
      ctx.fillRect(baseCenterX - baseW * 0.35, baseCenterY, 3.5, 1.8);
      ctx.fillRect(baseCenterX + baseW * 0.2, baseCenterY + 1, 3, 1.8);
      ctx.fillStyle = `rgba(254, 243, 199, ${0.6 * intensity})`;
      ctx.fillRect(baseCenterX - 2, baseCenterY + 2, 1.5, 1.5);
    }
    // 3. LAVA proximity: Volcanic soot shade on contact base & faint thermal ember warmth
    else if (neighborBiome === 'LAVA') {
      ctx.fillStyle = `rgba(28, 25, 23, ${0.35 * intensity})`;
      ctx.beginPath();
      ctx.ellipse(baseCenterX + 2, baseCenterY + 1, baseW * 0.46, 3.5, 0.1, 0, Math.PI * 2);
      ctx.fill();

      // Tiny warm cinder fleck on ground near base
      ctx.fillStyle = `rgba(234, 88, 12, ${0.55 * intensity})`;
      ctx.fillRect(baseCenterX + 6, baseCenterY + 2, 1.8, 1.8);
      ctx.fillStyle = `rgba(251, 191, 36, ${0.7 * intensity})`;
      ctx.fillRect(baseCenterX + 6.5, baseCenterY + 2.5, 0.9, 0.9);
    }
    // 4. BAMBU proximity: Velvety jade moss patina & 1-2 fallen bamboo needles
    else if (neighborBiome === 'BAMBU') {
      ctx.fillStyle = `rgba(22, 101, 52, ${0.32 * intensity})`;
      ctx.beginPath();
      ctx.ellipse(baseCenterX - 2, baseCenterY + 1, baseW * 0.4, 3, 0, 0, Math.PI * 2);
      ctx.fill();

      // Fallen slender bamboo needle
      ctx.strokeStyle = `rgba(74, 222, 128, ${0.65 * intensity})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(baseCenterX - 8, baseCenterY + 2);
      ctx.lineTo(baseCenterX - 2, baseCenterY + 4);
      ctx.stroke();
    }
    // 5. LAGO_LOTUS or PALACIO_AGUA proximity: Serene moisture darkening on base & tiny water-smoothed river grain
    else if (neighborBiome === 'LAGO_LOTUS' || neighborBiome === 'PALACIO_AGUA') {
      ctx.fillStyle = `rgba(13, 148, 136, ${0.28 * intensity})`;
      ctx.beginPath();
      ctx.ellipse(baseCenterX, baseCenterY + 1.5, baseW * 0.44, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();

      // Smooth moisture shine speck
      ctx.fillStyle = `rgba(207, 250, 254, ${0.55 * intensity})`;
      ctx.fillRect(baseCenterX + 5, baseCenterY + 1, 1.8, 1.5);
    }
    // 6. CIDADE_SKATE proximity: Fine slate/asphalt dust patina at ground contact
    else if (neighborBiome === 'CIDADE_SKATE') {
      ctx.fillStyle = `rgba(30, 41, 59, ${0.32 * intensity})`;
      ctx.beginPath();
      ctx.ellipse(baseCenterX, baseCenterY + 1.5, baseW * 0.45, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // 7. VILA proximity: Rich loam and emerald clover tuft at foot
    else if (neighborBiome === 'VILA') {
      ctx.fillStyle = `rgba(67, 106, 24, ${0.32 * intensity})`;
      ctx.beginPath();
      ctx.ellipse(baseCenterX, baseCenterY + 1.5, baseW * 0.42, 3, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `rgba(132, 204, 22, ${0.6 * intensity})`;
      ctx.fillRect(baseCenterX + 3, baseCenterY, 2, 2.5);
    }

    ctx.restore();
  }

  // 6. Overhead Architecture & High Canopies (Spatial Bucket + OffscreenCanvas Cache)
  public renderOverhead(
    ctx: CanvasRenderingContext2D,
    camera: Camera,
    playerPos?: { x: number; y: number },
    w: number = 800,
    h: number = 450
  ): void {
    const sz = this.TILE_SIZE;
    const time = Date.now() / 1000;
    const bSize = this.spatialBucketSize;
    const startBC = Math.floor((camera.x - 100) / bSize);
    const endBC = Math.floor((camera.x + w + 100) / bSize);
    const startBR = Math.floor((camera.y - 100) / bSize);
    const endBR = Math.floor((camera.y + h + 100) / bSize);

    for (let br = startBR; br <= endBR; br++) {
      for (let bc = startBC; bc <= endBC; bc++) {
        const bucket = this.overheadBuckets.get(`${bc},${br}`);
        if (!bucket) continue;

        for (let i = 0; i < bucket.length; i++) {
          const obj = bucket[i];
          const ox = obj.x - camera.x;
          const oy = obj.y - camera.y;
          if (ox < -80 || ox > w + 80 || oy < -100 || oy > h + 80) continue;

          let isPlayerUnder = false;
          if (playerPos) {
            const dx = (obj.x + sz / 2) - (playerPos.x + 16);
            const dy = (obj.y + sz / 2) - (playerPos.y + 16);
            if (Math.abs(dx) < 36 && Math.abs(dy) < 48) {
              isPlayerUnder = true;
            }
          }

          if (obj.type === 'torii') {
            const cacheKey = `oh_torii_${sz}`;
            let cached = this.overheadSpriteCache.get(cacheKey);
            if (!cached) {
              const anchorX = 48;
              const anchorY = 64;
              const { canvas, ctx: oCtxRaw } = this.createScratchCanvas(144, 128);
              const oCtx = oCtxRaw as CanvasRenderingContext2D;
              const px = anchorX;
              const py = anchorY;

              oCtx.fillStyle = '#7f1d1d';
              oCtx.fillRect(px + 4, py + 4, sz - 8, 5);
              oCtx.fillStyle = '#b91c1c';
              oCtx.fillRect(px + 4, py + 5, sz - 8, 3);
              oCtx.fillStyle = '#ef4444';
              oCtx.fillRect(px + 4, py + 5, sz - 8, 1);

              oCtx.strokeStyle = '#450a0a';
              oCtx.lineWidth = 1.0;
              oCtx.strokeRect(px + 4, py + 4, sz - 8, 5);

              oCtx.fillStyle = '#0f172a';
              oCtx.fillRect(px + 10, py, 5, 4);
              oCtx.fillRect(px + sz - 15, py, 5, 4);

              oCtx.fillStyle = '#0f172a';
              oCtx.beginPath();
              oCtx.moveTo(px - 8, py - 10);
              oCtx.quadraticCurveTo(px + sz / 2, py - 6, px + sz + 8, py - 10);
              oCtx.lineTo(px + sz + 6, py - 3);
              oCtx.quadraticCurveTo(px + sz / 2, py - 1, px - 6, py - 3);
              oCtx.closePath();
              oCtx.fill();

              oCtx.strokeStyle = '#facc15';
              oCtx.lineWidth = 1.2;
              oCtx.beginPath();
              oCtx.moveTo(px - 8, py - 10);
              oCtx.quadraticCurveTo(px + sz / 2, py - 6.5, px + sz + 8, py - 10);
              oCtx.stroke();

              oCtx.strokeStyle = '#020617';
              oCtx.lineWidth = 1.0;
              oCtx.beginPath();
              oCtx.moveTo(px - 8, py - 10);
              oCtx.quadraticCurveTo(px + sz / 2, py - 6, px + sz + 8, py - 10);
              oCtx.lineTo(px + sz + 6, py - 3);
              oCtx.quadraticCurveTo(px + sz / 2, py - 1, px - 6, py - 3);
              oCtx.closePath();
              oCtx.stroke();

              oCtx.fillStyle = '#b45309';
              oCtx.fillRect(px + sz / 2 - 5, py - 3, 10, 9);
              oCtx.fillStyle = '#facc15';
              oCtx.fillRect(px + sz / 2 - 4, py - 2, 8, 7);
              oCtx.fillStyle = '#78350f';
              oCtx.fillRect(px + sz / 2 - 2, py, 4, 3);
              oCtx.strokeStyle = '#451a03';
              oCtx.lineWidth = 0.9;
              oCtx.strokeRect(px + sz / 2 - 5, py - 3, 10, 9);

              cached = { canvas, anchorX, anchorY };
              this.overheadSpriteCache.set(cacheKey, cached);
            }

            if (isPlayerUnder) {
              ctx.save();
              ctx.globalAlpha = 0.52;
              ctx.drawImage(
                cached.canvas as CanvasImageSource,
                Math.round(ox - cached.anchorX),
                Math.round(oy - cached.anchorY)
              );
              ctx.restore();
            } else {
              ctx.drawImage(
                cached.canvas as CanvasImageSource,
                Math.round(ox - cached.anchorX),
                Math.round(oy - cached.anchorY)
              );
            }
          } else if (obj.type === 'cerejeira') {
            const seed = Math.abs(Math.floor((obj.x * 37 + obj.y * 19 + (obj.id ? obj.id.charCodeAt(0) * 11 : 0)) / 8));
            const variant = seed % 3;
            const cacheKey = `oh_cerejeira_${variant}_${sz}`;
            let cached = this.overheadSpriteCache.get(cacheKey);

            if (!cached) {
              const anchorX = 56;
              const anchorY = 88;
              const { canvas, ctx: oCtxRaw } = this.createScratchCanvas(160, 144);
              const oCtx = oCtxRaw as CanvasRenderingContext2D;
              const px = anchorX;
              const py = anchorY;

              const drawOverheadBunch = (bx: number, by: number, r: number) => {
                oCtx.fillStyle = '#831843';
                oCtx.beginPath();
                oCtx.ellipse(bx - r * 0.3 + 1.5, by - r * 0.12 + 1.8, r * 0.5, r * 0.45, -0.15, 0, Math.PI * 2);
                oCtx.ellipse(bx + r * 0.3 + 1.5, by - r * 0.1 + 1.8, r * 0.48, r * 0.42, 0.15, 0, Math.PI * 2);
                oCtx.ellipse(bx + 1.5, by - r * 0.25 + 1.8, r * 0.54, r * 0.48, 0, 0, Math.PI * 2);
                oCtx.fill();

                oCtx.fillStyle = '#f472b6';
                oCtx.beginPath();
                oCtx.ellipse(bx - r * 0.3, by - r * 0.12, r * 0.5, r * 0.45, -0.15, 0, Math.PI * 2);
                oCtx.ellipse(bx + r * 0.3, by - r * 0.1, r * 0.48, r * 0.42, 0.15, 0, Math.PI * 2);
                oCtx.ellipse(bx, by - r * 0.25, r * 0.54, r * 0.48, 0, 0, Math.PI * 2);
                oCtx.fill();

                oCtx.fillStyle = '#fce7f3';
                oCtx.beginPath();
                oCtx.ellipse(bx - r * 0.25, by - r * 0.25, r * 0.38, r * 0.32, -0.15, 0, Math.PI * 2);
                oCtx.ellipse(bx - r * 0.05, by - r * 0.35, r * 0.4, r * 0.3, 0, 0, Math.PI * 2);
                oCtx.fill();

                oCtx.fillStyle = '#ffffff';
                oCtx.beginPath();
                oCtx.ellipse(bx - r * 0.18, by - r * 0.38, r * 0.2, r * 0.16, 0, 0, Math.PI * 2);
                oCtx.fill();

                oCtx.strokeStyle = '#9d174d';
                oCtx.lineWidth = 1.0;
                oCtx.beginPath();
                oCtx.ellipse(bx - r * 0.3, by - r * 0.12, r * 0.5, r * 0.45, -0.15, 0, Math.PI * 2);
                oCtx.stroke();
                oCtx.beginPath();
                oCtx.ellipse(bx + r * 0.3, by - r * 0.1, r * 0.48, r * 0.42, 0.15, 0, Math.PI * 2);
                oCtx.stroke();
                oCtx.beginPath();
                oCtx.ellipse(bx, by - r * 0.25, r * 0.54, r * 0.48, 0, 0, Math.PI * 2);
                oCtx.stroke();

                oCtx.fillStyle = '#ffffff';
                for (let fp = 0; fp < 5; fp++) {
                  const fa = (fp * Math.PI * 2) / 5;
                  oCtx.beginPath();
                  oCtx.ellipse(bx + Math.cos(fa) * 2.2, by + Math.sin(fa) * 2.2, 1.6, 1.0, fa, 0, Math.PI * 2);
                  oCtx.fill();
                }
                oCtx.fillStyle = '#db2777';
                oCtx.beginPath();
                oCtx.arc(bx, by, 1.1, 0, Math.PI * 2);
                oCtx.fill();
                oCtx.fillStyle = '#fef08a';
                oCtx.fillRect(bx - 0.4, by - 0.4, 0.8, 0.8);
              };

              if (variant === 1) {
                drawOverheadBunch(px + sz / 2 - 18, py + sz - 50, 11);
                drawOverheadBunch(px + sz / 2 - 4, py + sz - 61, 13);
                drawOverheadBunch(px + sz / 2 + 12, py + sz - 51, 10);
              } else if (variant === 2) {
                drawOverheadBunch(px + sz / 2 - 14, py + sz - 56, 12);
                drawOverheadBunch(px + sz / 2 + 14, py + sz - 55, 12);
                drawOverheadBunch(px + sz / 2, py + sz - 62, 13);
              } else {
                drawOverheadBunch(px + sz / 2 - 12, py + sz - 54, 11);
                drawOverheadBunch(px + sz / 2 + 14, py + sz - 50, 10);
                drawOverheadBunch(px + sz / 2, py + sz - 60, 13);
              }

              cached = { canvas, anchorX, anchorY };
              this.overheadSpriteCache.set(cacheKey, cached);
            }

            const sway = Math.sin(time * 0.8 + ox * 0.05 + variant) * 2;
            if (isPlayerUnder) {
              ctx.save();
              ctx.globalAlpha = 0.52;
              ctx.drawImage(
                cached.canvas as CanvasImageSource,
                Math.round(ox - cached.anchorX + sway),
                Math.round(oy - cached.anchorY)
              );
              ctx.restore();
            } else {
              ctx.drawImage(
                cached.canvas as CanvasImageSource,
                Math.round(ox - cached.anchorX + sway),
                Math.round(oy - cached.anchorY)
              );
            }
          }
        }
      }
    }
  }

  // 7. Living Atmosphere: Harmonically Synchronized Breeze, Sparse Regional Particles & Cloud Shadows
  public renderLivingAtmosphere(ctx: CanvasRenderingContext2D, camera: Camera): void {
    const transformA = ctx.getTransform ? ctx.getTransform().a : 1;
    const transformD = ctx.getTransform ? ctx.getTransform().d : 1;
    const w = transformA > 0 ? ctx.canvas.width / transformA : 800;
    const h = transformD > 0 ? ctx.canvas.height / transformD : 450;
    const time = Date.now() / 1000;

    // Harmonically synchronized tree breeze: matches the exact frequency of tree swaying (Date.now() / 1500 * 0.85)
    const breezeHarmonic = Math.sin((time * 1000 / 1500) * 0.85);
    const breezeGust = Math.sin((time * 1000 / 1500) * 1.7) * 0.35;
    const windForce = breezeHarmonic + breezeGust;

    // Viewport central biome determination
    const camCenterR = Math.max(0, Math.min(this.ROWS - 1, Math.floor((camera.y + h * 0.5) / this.TILE_SIZE)));
    const camCenterC = Math.max(0, Math.min(this.COLS - 1, Math.floor((camera.x + w * 0.5) / this.TILE_SIZE)));
    const currentBiome = this.getLegacyBiomeAt(camCenterC, camCenterR);

    ctx.save();

    // 1. Drifting Soft Cloud Shadows across the landscape (Parallax atmospheric depth)
    ctx.fillStyle = 'rgba(15, 23, 42, 0.065)';
    for (let c = 0; c < 3; c++) {
      const cx = (((time * 14 + c * 320) - camera.x * 0.3) % (w + 400)) - 200;
      const cy = (((time * 6 + c * 190) - camera.y * 0.3) % (h + 300)) - 100;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 140, 70, 0.22, 0, Math.PI * 2);
      ctx.ellipse(cx + 55, cy - 18, 95, 50, 0.18, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. VILA: Subtle, sparse Sakura cherry blossom petals floating with harmonic wind
    if (currentBiome === 'VILA') {
      // Small background petals (delicate, low opacity)
      ctx.fillStyle = 'rgba(244, 143, 177, 0.4)';
      for (let i = 0; i < 6; i++) {
        const px = ((camera.x * 0.03 + i * 140 + windForce * 18 + Math.sin(time * 0.7 + i) * 12) % (w + 60)) - 30;
        const py = ((camera.y * 0.03 + i * 90 + time * 18) % (h + 60)) - 30;
        ctx.beginPath();
        ctx.ellipse(px, py, 2.4, 1.2, time * 0.15 + i, 0, Math.PI * 2);
        ctx.fill();
      }

      // Midground tumbling petals with 3D aerodynamic rotation
      ctx.fillStyle = 'rgba(244, 114, 182, 0.75)';
      for (let i = 0; i < 5; i++) {
        const px = ((camera.x * 0.07 + i * 175 + windForce * 28 + Math.sin(time * 1.1 + i) * 20) % (w + 80)) - 40;
        const py = ((camera.y * 0.07 + i * 105 + time * 32) % (h + 80)) - 40;
        const tumble = Math.abs(Math.cos(time * 1.2 + i));
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(time * 0.35 + i * 1.5 + windForce * 0.2);
        ctx.beginPath();
        ctx.ellipse(0, 0, 4.2, 2.0 * Math.max(0.25, tumble), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // 3. BAMBU: Atmosfera esmeralda, feixes Komorebi e folhas pixel-art são renderizados na Camada 4 por BambooForestLandmarksManager

    // 4. LAVA: Brasas incandescentes, cinzas pixel-art e tonalidade alaranjada são renderizados na Camada 4 por LavaFieldLandmarksManager

    // 5. LAGO_LOTUS: Pétalas de lótus cor-de-rosa, reflexos aquáticos e halos Tōrō nagashi são renderizados na Camada 4 por LotusLakeLandmarksManager

    // 6. NEVE: Nevasca pixel-art e atmosfera azul-celeste fria são renderizadas na Camada 4 por SnowMountainLandmarksManager

    // 7. DESERTO (BEACH_SUL) & 8. PALACIO_AGUA (PALACIO_SUBAQUATICO):
    // Brilhos solares na água, pétalas de hibisco e bolhas iridescentes são renderizados na Camada 4 por BeachAndPalaceLandmarksManager

    // 9. CIDADE_SKATE: Urban Asphalt Dust Wisps
    if (currentBiome === 'CIDADE_SKATE') {
      for (let i = 0; i < 4; i++) {
        const ux = ((camera.x * 0.06 + i * 190 + time * 18 + windForce * 15) % (w + 50)) - 25;
        const uy = ((camera.y * 0.06 + i * 110 + Math.sin(time * 1.2 + i) * 8) % (h + 50)) - 25;
        ctx.fillStyle = 'rgba(203, 213, 225, 0.25)';
        ctx.beginPath();
        ctx.ellipse(ux, uy, 2.5, 1.2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  private getCornerGlowCanvas(
    key: string,
    size: number,
    cx: number,
    cy: number,
    stops: [number, string][]
  ): OffscreenCanvas | HTMLCanvasElement {
    let cached = this.cornerGlowCache.get(key);
    if (!cached) {
      const { canvas, ctx } = this.createScratchCanvas(size, size);
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, size);
      for (const [offset, color] of stops) {
        grad.addColorStop(offset, color);
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
      cached = canvas;
      this.cornerGlowCache.set(key, cached);
    }
    return cached;
  }

  // 8. Foreground Cinematic Composition Framing (Ultra-subtle edge vignette framing to create depth)
  // Strict rule: ONLY touches extreme screen borders (outer 25-36px); center 85% is 100% crystal clear.
  public renderForegroundFraming(ctx: CanvasRenderingContext2D, camera: Camera, w: number = 800, h: number = 450): void {
    const centerR = Math.max(0, Math.min(this.ROWS - 1, Math.floor((camera.y + h / 2) / this.TILE_SIZE)));
    const centerC = Math.max(0, Math.min(this.COLS - 1, Math.floor((camera.x + w / 2) / this.TILE_SIZE)));
    const biome = this.getLegacyBiomeAt(centerC, centerR);

    ctx.save();

    if (biome === 'BAMBU') {
      ctx.fillStyle = 'rgba(6, 36, 25, 0.42)';
      ctx.beginPath();
      ctx.moveTo(-10, 0);
      ctx.quadraticCurveTo(14, h * 0.45, 8, h);
      ctx.lineTo(-10, h);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(18, 90, 14, 3.5, 0.28, 0, Math.PI * 2);
      ctx.ellipse(19, 240, 13, 3.0, -0.22, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(w + 10, 0);
      ctx.quadraticCurveTo(w - 12, h * 0.55, w - 8, h);
      ctx.lineTo(w + 10, h);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(w - 16, 150, 14, 3.5, -0.28, 0, Math.PI * 2);
      ctx.ellipse(w - 18, 310, 13, 3.0, 0.22, 0, Math.PI * 2);
      ctx.fill();
    } else if (biome === 'VILA' || biome === 'LAGO_LOTUS') {
      ctx.strokeStyle = 'rgba(41, 24, 17, 0.6)';
      ctx.lineWidth = 2.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-5, -5);
      ctx.quadraticCurveTo(18, 9, 44, 4);
      ctx.stroke();

      ctx.fillStyle = 'rgba(244, 114, 182, 0.65)';
      ctx.beginPath();
      ctx.arc(14, 11, 5.5, 0, Math.PI * 2);
      ctx.arc(28, 9, 5.0, 0, Math.PI * 2);
      ctx.arc(40, 6, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(252, 231, 243, 0.8)';
      ctx.beginPath();
      ctx.arc(13, 10, 2.8, 0, Math.PI * 2);
      ctx.arc(27, 8, 2.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (biome === 'NEVE') {
      const frostL = this.getCornerGlowCanvas('fg_neve_l', 55, 0, 0, [
        [0, 'rgba(224, 242, 254, 0.25)'],
        [0.7, 'rgba(255, 255, 255, 0.06)'],
        [1, 'rgba(255, 255, 255, 0)'],
      ]);
      const frostR = this.getCornerGlowCanvas('fg_neve_r', 55, 55, 0, [
        [0, 'rgba(224, 242, 254, 0.25)'],
        [0.7, 'rgba(255, 255, 255, 0.06)'],
        [1, 'rgba(255, 255, 255, 0)'],
      ]);
      ctx.drawImage(frostL as CanvasImageSource, 0, 0);
      ctx.drawImage(frostR as CanvasImageSource, w - 55, 0);
    } else if (biome === 'CIDADE_SKATE') {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
      ctx.fillRect(0, 0, 8, h);
      ctx.fillStyle = 'rgba(251, 191, 36, 0.18)';
      ctx.fillRect(6, 0, 2, h);
    } else if (biome === 'DESERTO') {
      const desertCorner = this.getCornerGlowCanvas('fg_deserto', 65, 65, 65, [
        [0, 'rgba(255, 214, 102, 0.12)'],
        [1, 'rgba(255, 214, 102, 0)'],
      ]);
      ctx.drawImage(desertCorner as CanvasImageSource, w - 65, h - 65);
    } else if (biome === 'LAVA') {
      const lavaCorner = this.getCornerGlowCanvas('fg_lava', 50, 0, 0, [
        [0, 'rgba(69, 10, 10, 0.25)'],
        [1, 'rgba(69, 10, 10, 0)'],
      ]);
      ctx.drawImage(lavaCorner as CanvasImageSource, 0, 0);
    } else if (biome === 'PALACIO_AGUA') {
      const seaCorner = this.getCornerGlowCanvas('fg_palacio', 55, 0, 0, [
        [0, 'rgba(0, 180, 216, 0.14)'],
        [1, 'rgba(0, 180, 216, 0)'],
      ]);
      ctx.drawImage(seaCorner as CanvasImageSource, 0, 0);
    }

    ctx.restore();
  }

  // Combined fallback renderer for compatibility
  public render(ctx: CanvasRenderingContext2D, camera: Camera): void {
    this.renderOceanAndHorizon(ctx, camera);
    this.renderGround(ctx, camera);
    this.renderDecals(ctx, camera);
    
    // Draw scenery objects
    const transformA = ctx.getTransform ? ctx.getTransform().a : 1;
    const transformD = ctx.getTransform ? ctx.getTransform().d : 1;
    const w = transformA > 0 ? ctx.canvas.width / transformA : 800;
    const h = transformD > 0 ? ctx.canvas.height / transformD : 450;
    const visible = this.getVisibleScenery(camera, w, h);
    visible.sort((a, b) => a.baseY - b.baseY);
    for (const obj of visible) {
      this.renderSceneryEntity(ctx, obj, camera);
    }
    
    this.renderOverhead(ctx, camera);
    this.renderLivingAtmosphere(ctx, camera);
    this.renderForegroundFraming(ctx, camera);
  }

  // Deterministic noise generator
  private getHash(r: number, c: number): number {
    const x = Math.sin(r * 12.9898 + c * 78.233) * 43758.5453123;
    return x - Math.floor(x);
  }

  // Continuous 2D cluster noise for organic groves, thickets, and clearings
  private getClusterNoise(r: number, c: number): number {
    const n1 = Math.sin(r * 0.28 + c * 0.19) * 0.5 + 0.5;
    const n2 = Math.cos(r * 0.14 - c * 0.23 + 1.2) * 0.5 + 0.5;
    const n3 = Math.sin(r * 0.55 + c * 0.42 + 2.4) * 0.5 + 0.5;
    return n1 * 0.5 + n2 * 0.35 + n3 * 0.15;
  }

  // ================= SCENERY ART ASSETS ================= //

  // Hand-Crafted Mountain Formations & Cliffs (Tile 3) — Chiseled Polygonal Facets, 120° Light Cristas & Biome Geologies
  private desenharBlocoMontanha(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number, bioma: string, r: number = 0, c: number = 0): void {
    ctx.save();
    const isDistantMountain = r < 5 || (r > 38 && c < 18) || (r > 0 && r < this.ROWS - 1 && this.mapaMatriz[r + 1]?.[c] === TileType.MOUNTAIN_WALL);

    const hasLeft = c > 0 && this.mapaMatriz[r][c - 1] === TileType.MOUNTAIN_WALL;
    const hasRight = c < this.COLS - 1 && this.mapaMatriz[r][c + 1] === TileType.MOUNTAIN_WALL;
    const hasTop = r > 0 && this.mapaMatriz[r - 1][c] === TileType.MOUNTAIN_WALL;
    const hasBottom = r < this.ROWS - 1 && this.mapaMatriz[r + 1][c] === TileType.MOUNTAIN_WALL;

    const h1 = this.getHash(r * 7 + 13, c * 11 + 17);
    const h2 = this.getHash(r * 13 + 29, c * 17 + 31);

    // 1. Soft grounded contact shadow beneath the mountain base (120° light vector)
    if (!hasBottom) {
      ctx.fillStyle = isDistantMountain ? 'rgba(15, 23, 42, 0.22)' : 'rgba(15, 23, 42, 0.46)';
      ctx.beginPath();
      ctx.ellipse(x + sz / 2 + 1.5, y + sz - 2, sz * 0.5, 7, 0.05, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Geologic palette determination by biome
    let deepShadow = '#1e293b';
    let midTone = '#334155';
    let frontFacet = '#475569';
    let sunlitRidge = '#64748b';
    let specularPeak = '#cbd5e1';
    let outlineColor = '#0f172a';

    if (bioma === 'NEVE') {
      // Alpine Granite & Slate Horn
      deepShadow = '#1e293b';
      midTone = '#334155';
      frontFacet = '#475569';
      sunlitRidge = '#94a3b8';
      specularPeak = '#e2e8f0';
      outlineColor = '#0f172a';
    } else if (bioma === 'DESERTO') {
      // Horizontal Layered Sandstone Strata (Canyon Mesa)
      deepShadow = '#78350f';
      midTone = '#92400e';
      frontFacet = '#b45309';
      sunlitRidge = '#d97706';
      specularPeak = '#fbbf24';
      outlineColor = '#451a03';
    } else if (bioma === 'LAVA') {
      // Hexagonal Columnar Basalt & Scorched Obsidian
      deepShadow = '#1c0708';
      midTone = '#1c1917';
      frontFacet = '#292524';
      sunlitRidge = '#44403c';
      specularPeak = '#78716c';
      outlineColor = '#0a0304';
    } else if (bioma === 'PALACIO_AGUA') {
      // Marine Calcarenite & Turquoise Reef Stone
      deepShadow = '#083344';
      midTone = '#0e7490';
      frontFacet = '#155e75';
      sunlitRidge = '#06b6d4';
      specularPeak = '#a5f3fc';
      outlineColor = '#021e29';
    } else if (bioma === 'CIDADE_SKATE') {
      // Urban Ashlar Masonry & Chiseled Retaining Slate
      deepShadow = '#0f172a';
      midTone = '#1e293b';
      frontFacet = '#334155';
      sunlitRidge = '#64748b';
      specularPeak = '#cbd5e1';
      outlineColor = '#020617';
    } else {
      // Riparian Granite & Mossy Karst (VILA / BAMBU / LAGO_LOTUS)
      deepShadow = '#142e05';
      midTone = '#24400e';
      frontFacet = '#3f6212';
      sunlitRidge = '#65a30d';
      specularPeak = '#86efac';
      outlineColor = '#0b1b03';
    }

    // Dynamic crest coordinates based on connectivity and deterministic hash
    const startX = hasLeft ? x : x + 3 + h1 * 2;
    const endX = hasRight ? x + sz : x + sz - 3 - h2 * 2;
    const baseY = y + sz - 2;

    const peak1X = x + sz * (hasLeft ? 0.32 : 0.38) + (h1 - 0.5) * 6;
    const peak1Y = hasTop ? y : y + (isDistantMountain ? 6 : 4) + h2 * 4;

    const peak2X = x + sz * (hasRight ? 0.68 : 0.62) + (h2 - 0.5) * 6;
    const peak2Y = hasTop ? y : y + (isDistantMountain ? 8 : 7) + h1 * 3;

    // -------------------------------------------------------------
    // PASS 1: DEEP OCCLUSION & RIGHT SHADOW FLANK (3D VOLUME)
    // -------------------------------------------------------------
    ctx.fillStyle = deepShadow;
    ctx.beginPath();
    ctx.moveTo(startX, baseY);
    ctx.lineTo(x + (hasLeft ? 0 : 5), y + sz * 0.62);
    ctx.lineTo(peak1X, peak1Y);
    ctx.lineTo(peak2X, peak2Y);
    ctx.lineTo(endX, y + sz * (hasRight ? 0.5 : 0.58));
    ctx.lineTo(endX, baseY);
    ctx.closePath();
    ctx.fill();

    // -------------------------------------------------------------
    // PASS 2: CENTRAL MIDTONE FACET (CHISELED FRONT ROCK)
    // -------------------------------------------------------------
    ctx.fillStyle = midTone;
    ctx.beginPath();
    ctx.moveTo(startX + (hasLeft ? 0 : 3), baseY);
    ctx.lineTo(x + (hasLeft ? 0 : 6), y + sz * 0.55);
    ctx.lineTo(peak1X, peak1Y);
    ctx.lineTo(peak2X, peak2Y);
    ctx.lineTo(x + sz * 0.58, y + sz * 0.5);
    ctx.lineTo(x + sz * 0.54, baseY);
    ctx.closePath();
    ctx.fill();

    // -------------------------------------------------------------
    // PASS 3: FRONT VOLUMETRIC LEDGE BENCH
    // -------------------------------------------------------------
    ctx.fillStyle = frontFacet;
    ctx.beginPath();
    ctx.moveTo(startX + (hasLeft ? 0 : 4), baseY);
    ctx.lineTo(x + (hasLeft ? 0 : 8), y + sz * 0.52);
    ctx.lineTo(peak1X - 2, peak1Y + 3);
    ctx.lineTo(x + sz * 0.48, y + sz * 0.46);
    ctx.lineTo(x + sz * 0.44, baseY);
    ctx.closePath();
    ctx.fill();

    // -------------------------------------------------------------
    // PASS 4: SUNLIT LEFT ROCK FACE (120° INCIDENT SOLAR ANGLE)
    // -------------------------------------------------------------
    ctx.fillStyle = sunlitRidge;
    ctx.beginPath();
    ctx.moveTo(startX + (hasLeft ? 0 : 2), baseY);
    ctx.lineTo(x + (hasLeft ? 0 : 5), y + sz * 0.62);
    ctx.lineTo(x + (hasLeft ? 0 : 8), y + sz * 0.42);
    ctx.lineTo(peak1X, peak1Y);
    ctx.lineTo(peak1X + 4, peak1Y + 4);
    ctx.lineTo(x + sz * 0.32, y + sz * 0.52);
    ctx.lineTo(startX + (hasLeft ? 0 : 12), baseY);
    ctx.closePath();
    ctx.fill();

    // -------------------------------------------------------------
    // PASS 5: CRISP SPECULAR CREST ON TOP-LEFT RIDGE (120°)
    // -------------------------------------------------------------
    ctx.strokeStyle = specularPeak;
    ctx.lineWidth = 1.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + (hasLeft ? 0 : 8), y + sz * 0.45);
    ctx.lineTo(peak1X, peak1Y);
    ctx.lineTo(peak2X, peak2Y);
    ctx.stroke();

    // -------------------------------------------------------------
    // PASS 6: TONAL SILHOUETTE OUTLINE & GEOLOGICAL FRACTURE CLEFTS
    // -------------------------------------------------------------
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = 1.2;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(startX, baseY);
    ctx.lineTo(x + (hasLeft ? 0 : 5), y + sz * 0.62);
    ctx.lineTo(peak1X, peak1Y);
    ctx.lineTo(peak2X, peak2Y);
    ctx.lineTo(endX, y + sz * (hasRight ? 0.5 : 0.58));
    ctx.lineTo(endX, baseY);
    ctx.stroke();

    // Deep vertical fissure cleft dividing primary monolithic slabs
    const fissureX = (peak1X + peak2X) / 2;
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(fissureX, (peak1Y + peak2Y) / 2);
    ctx.lineTo(fissureX - 3, y + sz * 0.45);
    ctx.lineTo(fissureX + 2, y + sz * 0.7);
    ctx.lineTo(fissureX - 1, baseY - 4);
    ctx.stroke();

    // Secondary branching fissure
    ctx.strokeStyle = deepShadow;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(fissureX - 3, y + sz * 0.45);
    ctx.lineTo(fissureX - 11, y + sz * 0.58);
    ctx.stroke();

    // -------------------------------------------------------------
    // PASS 7: BIOME-SPECIFIC GEOLOGICAL SPECIALIZATIONS
    // -------------------------------------------------------------
    if (bioma === 'NEVE') {
      // Crisp powder snow mantle resting on horizontal rock shelves
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(peak1X - 8, peak1Y + 3);
      ctx.quadraticCurveTo(peak1X, peak1Y - 2, peak2X + 6, peak2Y + 2);
      ctx.lineTo(peak2X + 4, peak2Y + 9);
      ctx.lineTo(peak2X - 2, peak2Y + 5);
      ctx.lineTo(peak1X + 4, peak1Y + 12); // Primary icicle
      ctx.lineTo(peak1X, peak1Y + 6);
      ctx.lineTo(peak1X - 5, peak1Y + 10); // Secondary icicle
      ctx.closePath();
      ctx.fill();

      // Frost blue shadow line under snow shelf
      ctx.strokeStyle = '#93c5fd';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(peak2X + 4, peak2Y + 9);
      ctx.lineTo(peak2X - 2, peak2Y + 5);
      ctx.lineTo(peak1X + 4, peak1Y + 12);
      ctx.lineTo(peak1X, peak1Y + 6);
      ctx.lineTo(peak1X - 5, peak1Y + 10);
      ctx.stroke();

      // Translucent icicles
      ctx.fillStyle = 'rgba(224, 242, 254, 0.85)';
      ctx.beginPath();
      ctx.moveTo(peak1X + 3, peak1Y + 6);
      ctx.lineTo(peak1X + 4.5, peak1Y + 14);
      ctx.lineTo(peak1X + 6, peak1Y + 6);
      ctx.closePath();
      ctx.fill();

    } else if (bioma === 'DESERTO') {
      // Horizontal layered sandstone strata (Canyon Mesa bands)
      const strataY1 = y + 18 + h1 * 3;
      const strataY2 = y + 30 + h2 * 3;
      const strataY3 = y + 42 + h1 * 2;

      // Dark undercut shadow grooves
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(x + 8, strataY1); ctx.lineTo(x + sz - 10, strataY1);
      ctx.moveTo(x + 12, strataY2); ctx.lineTo(x + sz - 14, strataY2);
      ctx.moveTo(x + 10, strataY3); ctx.lineTo(x + sz - 8, strataY3);
      ctx.stroke();

      // Sunlit amber quartz band highlights
      ctx.fillStyle = 'rgba(254, 240, 138, 0.55)';
      ctx.fillRect(x + 9, strataY1 - 1.5, sz - 20, 1.2);
      ctx.fillRect(x + 13, strataY2 - 1.5, sz - 28, 1.2);

    } else if (bioma === 'LAVA') {
      // Hexagonal columnar basalt prism caps & pulsing magma fracture
      const time = Date.now() / 250;
      const pulse = Math.sin(time + r * 0.4 + c * 0.3) * 0.25 + 0.75;

      // Vertical column divider lines
      ctx.strokeStyle = '#0a0304';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(peak1X - 4, peak1Y + 4); ctx.lineTo(peak1X - 4, baseY - 3);
      ctx.moveTo(peak2X - 2, peak2Y + 4); ctx.lineTo(peak2X - 2, baseY - 3);
      ctx.stroke();

      // Glowing molten vein in the basalt
      ctx.strokeStyle = `rgba(249, 115, 22, ${pulse})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(fissureX, y + 14);
      ctx.lineTo(fissureX - 4, y + 26);
      ctx.lineTo(fissureX + 3, y + 38);
      ctx.stroke();

      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(fissureX, y + 16);
      ctx.lineTo(fissureX - 3.5, y + 26);
      ctx.stroke();

    } else if (bioma === 'PALACIO_AGUA') {
      // Marine calcarenite terrace with turquoise crystalline veining
      ctx.strokeStyle = 'rgba(165, 243, 252, 0.75)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(peak1X - 6, peak1Y + 8);
      ctx.lineTo(peak1X + 8, peak1Y + 14);
      ctx.lineTo(peak2X - 4, peak2Y + 18);
      ctx.stroke();

      // Pearlescent mineral glint
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(peak1X + 2, peak1Y + 10, 2, 2);

    } else {
      // Lush overhanging moss & chamfered woodland crest (VILA / BAMBU / LAGO_LOTUS)
      ctx.fillStyle = '#4d7c0f';
      ctx.beginPath();
      ctx.ellipse(peak1X + 4, peak1Y + 5, 12, 4.5, 0.05, 0, Math.PI * 2);
      ctx.fill();

      // Top sunlit moss edge
      ctx.fillStyle = '#84cc16';
      ctx.beginPath();
      ctx.ellipse(peak1X + 3, peak1Y + 3.8, 9, 2.8, 0.05, 0, Math.PI * 2);
      ctx.fill();

      // Chamomile wildflower dot
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(peak1X + 2, peak1Y + 4.5, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.fillRect(peak1X + 1.5, peak1Y + 4, 1, 1);
    }

    // -------------------------------------------------------------
    // PASS 8: GROUND CONTACT TRANSITION SKIRT (SEAMLESS TERRAIN FIT)
    // -------------------------------------------------------------
    if (!hasBottom) {
      // Ambient occlusion contact seam
      ctx.fillStyle = 'rgba(15, 23, 42, 0.5)';
      ctx.fillRect(x + 4, baseY - 1.5, sz - 8, 1.5);

      if (bioma === 'NEVE') {
        // Drifted snowbank with frost powder
        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath();
        ctx.ellipse(x + sz * 0.5, baseY, sz * 0.46, 3.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(x + sz * 0.48, baseY - 0.8, sz * 0.42, 2.4, 0, 0, Math.PI * 2);
        ctx.fill();

      } else if (bioma === 'DESERTO') {
        // Windblown sand apron with quartz scree pebbles
        ctx.fillStyle = '#c88738';
        ctx.beginPath();
        ctx.ellipse(x + sz * 0.5, baseY, sz * 0.46, 3.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#dfa652';
        ctx.beginPath();
        ctx.ellipse(x + sz * 0.48, baseY - 0.8, sz * 0.4, 2.2, 0, 0, Math.PI * 2);
        ctx.fill();

        // Quartz scree pebbles
        ctx.fillStyle = '#fde68a';
        ctx.beginPath();
        ctx.ellipse(x + 12, baseY + 0.5, 2.2, 1.4, 0.2, 0, Math.PI * 2);
        ctx.ellipse(x + sz - 14, baseY + 0.8, 2.5, 1.5, -0.3, 0, Math.PI * 2);
        ctx.fill();

      } else if (bioma === 'LAVA') {
        // Scorched ash and basalt scree
        ctx.fillStyle = '#0c0a09';
        ctx.beginPath();
        ctx.ellipse(x + sz * 0.5, baseY, sz * 0.46, 3.0, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(239, 68, 68, 0.2)';
        ctx.fillRect(x + 6, baseY - 2.5, sz - 12, 1.8);

      } else if (bioma === 'CIDADE_SKATE') {
        // Slate aggregate pavement border
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(x + 4, baseY - 1, sz - 8, 2);
        ctx.fillStyle = '#475569';
        ctx.fillRect(x + 6, baseY, sz - 12, 1);

      } else {
        // Riparian meadow tufts & creeping moss in shaded reentrances
        ctx.fillStyle = '#14532d';
        ctx.beginPath();
        ctx.ellipse(x + sz * 0.5, baseY, sz * 0.44, 2.6, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#16a34a';
        for (let gx = x + 7; gx <= x + sz - 9; gx += 6) {
          ctx.beginPath();
          ctx.moveTo(gx - 1.5, baseY + 1);
          ctx.lineTo(gx, baseY - 3.5);
          ctx.lineTo(gx + 1.5, baseY + 1);
          ctx.closePath();
          ctx.fill();
        }

        ctx.fillStyle = '#22c55e';
        for (let gx = x + 10; gx <= x + sz - 12; gx += 8) {
          ctx.beginPath();
          ctx.moveTo(gx - 1, baseY + 1);
          ctx.lineTo(gx, baseY - 4.2);
          ctx.lineTo(gx + 1, baseY + 1);
          ctx.closePath();
          ctx.fill();
        }
      }
    }

    // -------------------------------------------------------------
    // PASS 9: ATMOSPHERIC PERSPECTIVE FOR DISTANT PEAKS (Cool Slate Aerial Gradient)
    // -------------------------------------------------------------
    if (isDistantMountain) {
      const mtnAerial = ctx.createLinearGradient(0, y, 0, y + sz);
      if (bioma === 'NEVE') {
        mtnAerial.addColorStop(0, 'rgba(224, 242, 254, 0.30)');
        mtnAerial.addColorStop(1, 'rgba(148, 163, 184, 0.12)');
      } else if (bioma === 'DESERTO') {
        mtnAerial.addColorStop(0, 'rgba(254, 243, 199, 0.22)');
        mtnAerial.addColorStop(1, 'rgba(180, 83, 9, 0.08)');
      } else if (bioma === 'LAVA') {
        mtnAerial.addColorStop(0, 'rgba(41, 37, 36, 0.32)');
        mtnAerial.addColorStop(1, 'rgba(15, 23, 42, 0.14)');
      } else {
        mtnAerial.addColorStop(0, 'rgba(203, 213, 225, 0.26)'); // Cool slate-blue aerial haze
        mtnAerial.addColorStop(1, 'rgba(71, 85, 105, 0.09)');
      }
      ctx.fillStyle = mtnAerial;
      ctx.beginPath();
      ctx.moveTo(startX, baseY);
      ctx.lineTo(x + (hasLeft ? 0 : 5), y + sz * 0.62);
      ctx.lineTo(peak1X, peak1Y);
      ctx.lineTo(peak2X, peak2Y);
      ctx.lineTo(endX, y + sz * (hasRight ? 0.5 : 0.58));
      ctx.lineTo(endX, baseY);
      ctx.closePath();
      ctx.fill();

      // Soft aerial ridge mist highlight
      ctx.strokeStyle = 'rgba(241, 245, 249, 0.22)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(peak1X, peak1Y);
      ctx.lineTo(peak2X, peak2Y);
      ctx.stroke();
    }

    ctx.restore();
  }

  // Japanese Matsu Pine with Cloud-Pruned Tiers (O-tama style) & 3 Distinct Morphological Variants
  private desenharPinheiro(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number, comNeve = false, seed = 0): void {
    ctx.save();
    const variant = seed % 3;
    const time = this.isBakingScenerySprite ? 0 : Date.now() / 1500;
    if (!this.isBakingScenerySprite) {
      const breezeBase = Math.sin(time * 0.8 + x * 0.03 + y * 0.015 + seed * 1.4) * 0.022;
      const breezeGust = Math.sin(time * 1.6 + x * 0.06 + seed * 0.6) * 0.007;
      const sway = breezeBase + breezeGust;

      ctx.translate(x + sz / 2, y + sz - 4);
      ctx.rotate(sway);
      ctx.translate(-(x + sz / 2), -(y + sz - 4));
    }

    // Ground contact shadow (Directional 120° cast penumbra + core ambient occlusion)
    ctx.fillStyle = comNeve ? 'rgba(30, 41, 59, 0.22)' : 'rgba(15, 23, 42, 0.22)';
    ctx.beginPath();
    ctx.ellipse(x + sz / 2 + (variant === 1 ? 5 : 3.5), y + sz - 3, variant === 1 ? 22 : 19, 5.5, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = comNeve ? 'rgba(30, 41, 59, 0.42)' : 'rgba(15, 23, 42, 0.42)';
    ctx.beginPath();
    ctx.ellipse(x + sz / 2, y + sz - 4, 8, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Trunk rendering based on morphological variant
    if (variant === 1) {
      // Variant 1: Fukinagashi (Windswept pine) - Leaning sinuous trunk with sweeping low branch
      ctx.fillStyle = '#1c0f09'; // Shaded right bark
      ctx.beginPath();
      ctx.moveTo(x + sz / 2 - 10, y + sz - 3); // Wide root base
      ctx.quadraticCurveTo(x + sz / 2 - 3, y + sz - 14, x + sz / 2 + 1, y + sz - 24);
      ctx.lineTo(x + sz / 2 + 5, y + sz - 40);
      ctx.lineTo(x + sz / 2 + 10, y + sz - 40);
      ctx.quadraticCurveTo(x + sz / 2 + 7, y + sz - 24, x + sz / 2 + 8, y + sz - 12);
      ctx.lineTo(x + sz / 2 + 11, y + sz - 3);
      ctx.closePath();
      ctx.fill();

      // Sunlit facet (120°)
      ctx.fillStyle = '#78350f';
      ctx.beginPath();
      ctx.moveTo(x + sz / 2 - 8, y + sz - 3);
      ctx.quadraticCurveTo(x + sz / 2 - 2, y + sz - 14, x + sz / 2 + 2, y + sz - 39);
      ctx.lineTo(x + sz / 2 + 5, y + sz - 39);
      ctx.quadraticCurveTo(x + sz / 2 + 3, y + sz - 14, x + sz / 2 + 5, y + sz - 3);
      ctx.closePath();
      ctx.fill();

      // Exposed weathered Jin (deadwood spike apex on top)
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.moveTo(x + sz / 2 + 4, y + sz - 40);
      ctx.lineTo(x + sz / 2 + 6, y + sz - 49);
      ctx.lineTo(x + sz / 2 + 8, y + sz - 40);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 0.8;
      ctx.stroke();

    } else if (variant === 2) {
      // Variant 2: Goyo-matsu (Twin-Fork Gnarled Pine) - Forked branching boughs
      ctx.fillStyle = '#1c0f09';
      ctx.beginPath();
      ctx.moveTo(x + sz / 2 - 9, y + sz - 3);
      ctx.quadraticCurveTo(x + sz / 2 - 5, y + sz - 14, x + sz / 2 - 7, y + sz - 24);
      ctx.lineTo(x + sz / 2 - 12, y + sz - 32);
      ctx.lineTo(x + sz / 2 - 7, y + sz - 34);
      ctx.quadraticCurveTo(x + sz / 2 - 2, y + sz - 26, x + sz / 2 + 3, y + sz - 24);
      ctx.lineTo(x + sz / 2 + 9, y + sz - 33);
      ctx.lineTo(x + sz / 2 + 13, y + sz - 31);
      ctx.quadraticCurveTo(x + sz / 2 + 6, y + sz - 20, x + sz / 2 + 7, y + sz - 12);
      ctx.lineTo(x + sz / 2 + 9, y + sz - 3);
      ctx.closePath();
      ctx.fill();

      // Sunlit trunk facet
      ctx.fillStyle = '#78350f';
      ctx.beginPath();
      ctx.moveTo(x + sz / 2 - 7, y + sz - 3);
      ctx.quadraticCurveTo(x + sz / 2 - 3, y + sz - 14, x + sz / 2 - 5, y + sz - 23);
      ctx.lineTo(x + sz / 2 - 9, y + sz - 31);
      ctx.lineTo(x + sz / 2 - 7, y + sz - 32);
      ctx.quadraticCurveTo(x + sz / 2 - 1, y + sz - 23, x + sz / 2 + 1, y + sz - 3);
      ctx.closePath();
      ctx.fill();

      // Hanging woody pinecones under bough
      const drawPinecone = (pcx: number, pcy: number) => {
        ctx.fillStyle = '#451a03';
        ctx.beginPath();
        ctx.ellipse(pcx, pcy, 2.5, 3.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#78350f';
        ctx.beginPath();
        ctx.ellipse(pcx - 0.5, pcy - 0.5, 1.8, 3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#b45309';
        ctx.fillRect(pcx - 1, pcy - 2, 1, 1);
        ctx.fillRect(pcx - 0.5, pcy, 1, 1);
        ctx.strokeStyle = '#291811';
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        ctx.ellipse(pcx, pcy, 2.5, 3.8, 0, 0, Math.PI * 2);
        ctx.stroke();
      };
      drawPinecone(x + sz / 2 + 9, y + sz - 21);
      drawPinecone(x + sz / 2 + 13, y + sz - 23);

    } else {
      // Variant 0: San-dan-zukuri (Classic 3-Tier Cloud Pine)
      ctx.fillStyle = '#1c0f09';
      ctx.beginPath();
      ctx.moveTo(x + sz / 2 - 8, y + sz - 3);
      ctx.quadraticCurveTo(x + sz / 2 - 4, y + sz - 10, x + sz / 2 - 3, y + sz - 20);
      ctx.lineTo(x + sz / 2 - 5, y + sz - 34);
      ctx.lineTo(x + sz / 2 + 4, y + sz - 34);
      ctx.quadraticCurveTo(x + sz / 2 + 3, y + sz - 20, x + sz / 2 + 5, y + sz - 10);
      ctx.lineTo(x + sz / 2 + 8, y + sz - 3);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#78350f';
      ctx.beginPath();
      ctx.moveTo(x + sz / 2 - 7, y + sz - 3);
      ctx.quadraticCurveTo(x + sz / 2 - 3, y + sz - 12, x + sz / 2 - 2, y + sz - 33);
      ctx.lineTo(x + sz / 2 + 1, y + sz - 33);
      ctx.quadraticCurveTo(x + sz / 2 + 1, y + sz - 12, x + sz / 2 + 3, y + sz - 3);
      ctx.closePath();
      ctx.fill();

      // Bark knot with annual ring
      ctx.fillStyle = '#140a05';
      ctx.beginPath();
      ctx.ellipse(x + sz / 2 + 1, y + sz - 16, 2, 1.4, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }

    // Bark growth striation lines
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(x + sz / 2 - 4, y + sz - 6);
    ctx.quadraticCurveTo(x + sz / 2 - 1.5, y + sz - 18, x + sz / 2 - 1, y + sz - 28);
    ctx.stroke();

    // Trunk silhouette tonal contour
    ctx.strokeStyle = '#0f0805';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(x + sz / 2 - 8, y + sz - 3);
    ctx.quadraticCurveTo(x + sz / 2 - 4, y + sz - 10, x + sz / 2 - 3, y + sz - 20);
    ctx.lineTo(x + sz / 2 - 5, y + sz - 34);
    ctx.moveTo(x + sz / 2 + 4, y + sz - 34);
    ctx.quadraticCurveTo(x + sz / 2 + 3, y + sz - 20, x + sz / 2 + 5, y + sz - 10);
    ctx.lineTo(x + sz / 2 + 8, y + sz - 3);
    ctx.stroke();

    // Ground root integration & snowbank / grass bedding
    if (comNeve) {
      ctx.fillStyle = 'rgba(30, 41, 59, 0.35)';
      ctx.beginPath();
      ctx.ellipse(x + sz / 2, y + sz - 2.5, 11, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.ellipse(x + sz / 2, y + sz - 2.8, 10, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(x + sz / 2 - 1, y + sz - 3.2, 8.5, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(20, 10, 5, 0.55)';
      ctx.beginPath();
      ctx.ellipse(x + sz / 2, y + sz - 2.8, 9, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#78350f';
      ctx.fillRect(x + sz / 2 - 11, y + sz - 3, 4, 1);
      ctx.fillRect(x + sz / 2 + 8, y + sz - 3.5, 5, 1);
      ctx.fillStyle = '#15803d';
      ctx.beginPath();
      ctx.moveTo(x + sz / 2 - 9, y + sz - 2); ctx.lineTo(x + sz / 2 - 8, y + sz - 6); ctx.lineTo(x + sz / 2 - 7, y + sz - 2);
      ctx.moveTo(x + sz / 2 - 6, y + sz - 2); ctx.lineTo(x + sz / 2 - 5, y + sz - 7); ctx.lineTo(x + sz / 2 - 4, y + sz - 2);
      ctx.moveTo(x + sz / 2 + 6, y + sz - 2); ctx.lineTo(x + sz / 2 + 7, y + sz - 6); ctx.lineTo(x + sz / 2 + 8, y + sz - 2);
      ctx.fill();
      ctx.fillStyle = '#2a8c66';
      ctx.beginPath();
      ctx.moveTo(x + sz / 2 - 8.5, y + sz - 2); ctx.lineTo(x + sz / 2 - 7.5, y + sz - 5); ctx.lineTo(x + sz / 2 - 6.5, y + sz - 2);
      ctx.moveTo(x + sz / 2 + 6.5, y + sz - 2); ctx.lineTo(x + sz / 2 + 7.5, y + sz - 5); ctx.lineTo(x + sz / 2 + 8.5, y + sz - 2);
      ctx.fill();
    }

    // Foliage Tiers: Authentic Multi-Lobed Japanese Matsu Cloud Pads (O-tama style)
    const drawTier = (cx: number, cy: number, radiusX: number, radiusY: number, hasSnow: boolean) => {
      const tierPhase = this.isBakingScenerySprite ? 0 : time * 1.5 + cx * 0.09 + cy * 0.07 + seed * 0.8;
      const padSwayX = this.isBakingScenerySprite ? 0 : Math.sin(tierPhase) * 0.9;
      const padSwayY = this.isBakingScenerySprite ? 0 : Math.cos(tierPhase * 0.85) * 0.45;
      const tcx = cx + padSwayX;
      const tcy = cy + padSwayY;

      const shadowCol = comNeve ? '#1e293b' : '#0b3829';
      const bodyCol = comNeve ? '#334155' : '#155e42';
      const lightCol = comNeve ? '#64748b' : '#2a8c66';
      const specularCol = comNeve ? '#94a3b8' : '#3aa773';
      const outlineCol = comNeve ? '#0f172a' : '#072b1f';

      // 1. Multi-Lobed Under-Shadow (offset down-right towards 120° light vector)
      ctx.fillStyle = shadowCol;
      ctx.beginPath();
      ctx.ellipse(tcx - radiusX * 0.42 + 2, tcy + 2.5, radiusX * 0.48, radiusY * 0.78, -0.08, 0, Math.PI * 2);
      ctx.ellipse(tcx + 2, tcy + 2.2, radiusX * 0.58, radiusY * 0.92, 0, 0, Math.PI * 2);
      ctx.ellipse(tcx + radiusX * 0.42 + 2, tcy + 2.8, radiusX * 0.46, radiusY * 0.75, 0.08, 0, Math.PI * 2);
      ctx.fill();

      // 2. Main Lush Needle Body: 3 sculpted overlapping organic lobes
      ctx.fillStyle = bodyCol;
      ctx.beginPath();
      ctx.ellipse(tcx - radiusX * 0.42, tcy - 0.5, radiusX * 0.48, radiusY * 0.78, -0.08, 0, Math.PI * 2);
      ctx.ellipse(tcx, tcy - 1, radiusX * 0.58, radiusY * 0.92, 0, 0, Math.PI * 2);
      ctx.ellipse(tcx + radiusX * 0.42, tcy, radiusX * 0.46, radiusY * 0.75, 0.08, 0, Math.PI * 2);
      ctx.fill();

      // 3. Serrated pine needle fan clusters along bottom scalloped margins
      ctx.fillStyle = shadowCol;
      for (let n = -radiusX * 0.82; n <= radiusX * 0.82; n += 5) {
        const needleLen = radiusY * (0.65 + Math.cos(n * 0.15) * 0.25);
        ctx.beginPath();
        ctx.moveTo(tcx + n - 2.5, tcy + radiusY * 0.2);
        ctx.lineTo(tcx + n, tcy + needleLen);
        ctx.lineTo(tcx + n + 2.5, tcy + radiusY * 0.2);
        ctx.closePath();
        ctx.fill();
      }

      // 4. Directional Sunlit Needle Crests on each lobe (120° light vector)
      ctx.fillStyle = lightCol;
      // Central lobe sunlit crest
      ctx.beginPath();
      ctx.ellipse(tcx - radiusX * 0.1, tcy - radiusY * 0.35, radiusX * 0.42, radiusY * 0.45, -0.05, 0, Math.PI * 2);
      ctx.fill();
      // Left lobe sunlit facet
      ctx.beginPath();
      ctx.ellipse(tcx - radiusX * 0.46, tcy - radiusY * 0.25, radiusX * 0.32, radiusY * 0.40, -0.1, 0, Math.PI * 2);
      ctx.fill();
      // Right lobe smaller top highlight
      ctx.beginPath();
      ctx.ellipse(tcx + radiusX * 0.38, tcy - radiusY * 0.2, radiusX * 0.26, radiusY * 0.35, 0.08, 0, Math.PI * 2);
      ctx.fill();

      // Specular glint on highest top-left convex edge
      ctx.fillStyle = specularCol;
      ctx.beginPath();
      ctx.ellipse(tcx - radiusX * 0.22, tcy - radiusY * 0.5, radiusX * 0.22, radiusY * 0.22, -0.08, 0, Math.PI * 2);
      ctx.fill();

      // 5. Tonal contour defining the organic cloud lobes
      ctx.strokeStyle = outlineCol;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(tcx - radiusX * 0.42, tcy - 0.5, radiusX * 0.48, radiusY * 0.78, -0.08, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(tcx, tcy - 1, radiusX * 0.58, radiusY * 0.92, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(tcx + radiusX * 0.42, tcy, radiusX * 0.46, radiusY * 0.75, 0.08, 0, Math.PI * 2);
      ctx.stroke();

      // 6. Sculpted snow pillow caps following the multi-lobed contour if snowy
      if (hasSnow) {
        // Snow under-shadow cushion
        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath();
        ctx.ellipse(tcx - radiusX * 0.35 + 0.8, tcy - radiusY * 0.35, radiusX * 0.4, radiusY * 0.42, -0.06, 0, Math.PI * 2);
        ctx.ellipse(tcx + 0.8, tcy - radiusY * 0.42, radiusX * 0.5, radiusY * 0.48, 0, 0, Math.PI * 2);
        ctx.ellipse(tcx + radiusX * 0.35 + 0.8, tcy - radiusY * 0.3, radiusX * 0.38, radiusY * 0.4, 0.06, 0, Math.PI * 2);
        ctx.fill();

        // Snow sunlit powder crest (120°)
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(tcx - radiusX * 0.35 - 1.2, tcy - radiusY * 0.45, radiusX * 0.38, radiusY * 0.38, -0.06, 0, Math.PI * 2);
        ctx.ellipse(tcx - 1.2, tcy - radiusY * 0.52, radiusX * 0.48, radiusY * 0.42, 0, 0, Math.PI * 2);
        ctx.ellipse(tcx + radiusX * 0.35 - 1.2, tcy - radiusY * 0.4, radiusX * 0.35, radiusY * 0.35, 0.06, 0, Math.PI * 2);
        ctx.fill();

        // Delicate periwinkle contour
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.ellipse(tcx, tcy - radiusY * 0.48, radiusX * 0.65, radiusY * 0.4, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Translucent hanging icicle pendants
        ctx.fillStyle = '#e0f2fe';
        ctx.beginPath();
        ctx.moveTo(tcx - radiusX * 0.42, tcy); ctx.lineTo(tcx - radiusX * 0.38, tcy + 4.5); ctx.lineTo(tcx - radiusX * 0.34, tcy);
        ctx.moveTo(tcx + radiusX * 0.22, tcy); ctx.lineTo(tcx + radiusX * 0.26, tcy + 5); ctx.lineTo(tcx + radiusX * 0.3, tcy);
        ctx.fill();
      }
    };

    if (variant === 1) {
      // Windswept pads shifted right with sweeping lower left bough
      drawTier(x + sz / 2 - 8, y + sz - 20, 24, 9, comNeve);
      drawTier(x + sz / 2 + 8, y + sz - 32, 18, 8, comNeve);
      drawTier(x + sz / 2 + 5, y + sz - 43, 13, 6.5, comNeve);
    } else if (variant === 2) {
      // Twin-fork cloud pads
      drawTier(x + sz / 2 - 12, y + sz - 28, 16, 8.5, comNeve);
      drawTier(x + sz / 2 + 14, y + sz - 26, 17, 8.5, comNeve);
      drawTier(x + sz / 2, y + sz - 44, 15, 7.5, comNeve);
    } else {
      // Classical 3-tier
      drawTier(x + sz / 2, y + sz - 20, 22, 9, comNeve);
      drawTier(x + sz / 2, y + sz - 34, 17, 8, comNeve);
      drawTier(x + sz / 2, y + sz - 46, 12, 6.5, comNeve);
    }

    ctx.restore();
  }

  // Majestic Sakura Cherry Blossom with Gnarled Trunk, Cloud Blossom Bunches & 3 Distinct Variants
  private desenharCerejeira(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number, seed = 0): void {
    ctx.save();
    const variant = seed % 3;
    const time = this.isBakingScenerySprite ? 0 : Date.now() / 1500;
    if (!this.isBakingScenerySprite) {
      const breezeBase = Math.sin(time * 0.85 + x * 0.025 + y * 0.015 + seed * 1.3) * 0.024;
      const breezeGust = Math.sin(time * 1.7 + x * 0.06 + seed * 0.7) * 0.008;
      const sway = breezeBase + breezeGust;

      ctx.translate(x + sz / 2, y + sz - 4);
      ctx.rotate(sway);
      ctx.translate(-(x + sz / 2), -(y + sz - 4));
    }

    // Ground contact shadow (Directional 120° cast penumbra + core ambient occlusion)
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.beginPath();
    ctx.ellipse(x + sz / 2 + 4, y + sz - 3, 23, 7.5, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
    ctx.beginPath();
    ctx.ellipse(x + sz / 2, y + sz - 4, 10, 3.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Fallen pink petal scatter with soft ground shadows (variable count per variant)
    const petalCount = variant === 2 ? 16 : (variant === 1 ? 12 : 8);
    ctx.fillStyle = 'rgba(244, 114, 182, 0.75)';
    for (let p = 0; p < petalCount; p++) {
      const a = (p * Math.PI * 2) / petalCount + 0.2;
      const dist = 11 + ((p * 7 + variant * 3) % 10);
      const px = x + sz / 2 + Math.cos(a) * dist;
      const py = y + sz - 5 + Math.sin(a) * (dist * 0.35);
      ctx.beginPath();
      ctx.ellipse(px, py, 2.2, 1.2, a, 0, Math.PI * 2);
      ctx.fill();
    }

    // Gnarled weathered trunk based on tree personality variant
    ctx.fillStyle = '#1c0f09'; // Shadow bark
    ctx.beginPath();
    ctx.moveTo(x + sz / 2 - 8, y + sz - 4);
    ctx.quadraticCurveTo(x + sz / 2 - 6, y + sz - 16, x + sz / 2 - 6, y + sz - 22);
    ctx.lineTo(x + sz / 2 - 16, y + sz - 31);
    ctx.lineTo(x + sz / 2 - 12, y + sz - 34);
    ctx.quadraticCurveTo(x + sz / 2 - 4, y + sz - 26, x + sz / 2 - 2, y + sz - 24);
    ctx.lineTo(x + sz / 2 + 12, y + sz - 34);
    ctx.lineTo(x + sz / 2 + 15, y + sz - 31);
    ctx.quadraticCurveTo(x + sz / 2 + 6, y + sz - 24, x + sz / 2 + 5, y + sz - 20);
    ctx.quadraticCurveTo(x + sz / 2 + 6, y + sz - 12, x + sz / 2 + 9, y + sz - 4);
    ctx.closePath();
    ctx.fill();

    // Trunk sunlit facet curved organically (120° light)
    ctx.fillStyle = '#5c3317';
    ctx.beginPath();
    ctx.moveTo(x + sz / 2 - 6.5, y + sz - 4);
    ctx.quadraticCurveTo(x + sz / 2 - 4, y + sz - 14, x + sz / 2 - 4, y + sz - 22);
    ctx.lineTo(x + sz / 2 - 12, y + sz - 31);
    ctx.lineTo(x + sz / 2 - 9, y + sz - 33);
    ctx.quadraticCurveTo(x + sz / 2 - 2, y + sz - 25, x + sz / 2 + 1, y + sz - 23);
    ctx.quadraticCurveTo(x + sz / 2 + 1, y + sz - 12, x + sz / 2 + 2, y + sz - 4);
    ctx.closePath();
    ctx.fill();

    // Fine woodgrain striation lines
    ctx.strokeStyle = '#854d0e';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(x + sz / 2 - 4, y + sz - 6);
    ctx.quadraticCurveTo(x + sz / 2 - 2.5, y + sz - 15, x + sz / 2 - 2, y + sz - 21);
    ctx.stroke();

    // Variant-specific trunk ornaments:
    if (variant === 1) {
      // Variant 1: Ancient tree hollow (shiro-ana) + Reishi shelf bracket fungus on shaded flank
      ctx.fillStyle = '#0f0805'; // Hollow cavity
      ctx.beginPath();
      ctx.ellipse(x + sz / 2 + 3, y + sz - 16, 2.2, 3.5, 0.1, 0, Math.PI * 2);
      ctx.fill();

      // Bracket shelf fungus (Reishi) on left bark
      ctx.fillStyle = '#78350f';
      ctx.beginPath();
      ctx.ellipse(x + sz / 2 - 7, y + sz - 12, 4, 2, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ea580c';
      ctx.beginPath();
      ctx.ellipse(x + sz / 2 - 7.5, y + sz - 12.5, 3.2, 1.5, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffedd5'; // Cream rim
      ctx.fillRect(x + sz / 2 - 9.5, y + sz - 13, 1.5, 1);
    } else if (variant === 2) {
      // Variant 2: Velvet green moss creeping up trunk crotch
      ctx.fillStyle = '#4d7c0f';
      ctx.beginPath();
      ctx.arc(x + sz / 2 - 2, y + sz - 21, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#84cc16';
      ctx.beginPath();
      ctx.arc(x + sz / 2 - 2.5, y + sz - 21.5, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Variant 0: Bark knot with concentric annual rings
      ctx.fillStyle = '#140a05';
      ctx.beginPath();
      ctx.ellipse(x + sz / 2 - 1, y + sz - 14, 2, 1.5, 0.1, 0, Math.PI * 2);
      ctx.fill();
    }

    // Trunk tonal outline
    ctx.strokeStyle = '#0f0805';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(x + sz / 2 - 8, y + sz - 4);
    ctx.quadraticCurveTo(x + sz / 2 - 6, y + sz - 16, x + sz / 2 - 6, y + sz - 22);
    ctx.lineTo(x + sz / 2 - 16, y + sz - 31);
    ctx.moveTo(x + sz / 2 + 15, y + sz - 31);
    ctx.quadraticCurveTo(x + sz / 2 + 6, y + sz - 24, x + sz / 2 + 5, y + sz - 20);
    ctx.quadraticCurveTo(x + sz / 2 + 6, y + sz - 12, x + sz / 2 + 9, y + sz - 4);
    ctx.stroke();

    // Root flare ground anchor & soil integration
    ctx.fillStyle = 'rgba(20, 10, 5, 0.52)';
    ctx.beginPath();
    ctx.ellipse(x + sz / 2, y + sz - 3.5, 10.5, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Moss cushions tucked into root flare crotches
    ctx.fillStyle = '#4d7c0f';
    ctx.beginPath();
    ctx.ellipse(x + sz / 2 - 7, y + sz - 4, 3, 1.8, -0.2, 0, Math.PI * 2);
    ctx.ellipse(x + sz / 2 + 7, y + sz - 4, 3, 1.8, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#84cc16';
    ctx.beginPath();
    ctx.ellipse(x + sz / 2 - 7.5, y + sz - 4.5, 2, 1.2, -0.2, 0, Math.PI * 2);
    ctx.ellipse(x + sz / 2 + 6.5, y + sz - 4.5, 2, 1.2, 0.2, 0, Math.PI * 2);
    ctx.fill();

    // Surrounding grass tufts softly blending trunk into turf
    ctx.fillStyle = '#15803d';
    ctx.beginPath();
    ctx.moveTo(x + sz / 2 - 10, y + sz - 3); ctx.lineTo(x + sz / 2 - 9, y + sz - 7); ctx.lineTo(x + sz / 2 - 8, y + sz - 3);
    ctx.moveTo(x + sz / 2 - 5, y + sz - 3); ctx.lineTo(x + sz / 2 - 4, y + sz - 8); ctx.lineTo(x + sz / 2 - 3, y + sz - 3);
    ctx.moveTo(x + sz / 2 + 8, y + sz - 3); ctx.lineTo(x + sz / 2 + 9, y + sz - 7); ctx.lineTo(x + sz / 2 + 10, y + sz - 3);
    ctx.fill();
    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.moveTo(x + sz / 2 - 9.5, y + sz - 3); ctx.lineTo(x + sz / 2 - 8.5, y + sz - 6); ctx.lineTo(x + sz / 2 - 7.5, y + sz - 3);
    ctx.moveTo(x + sz / 2 + 8.5, y + sz - 3); ctx.lineTo(x + sz / 2 + 9.5, y + sz - 6); ctx.lineTo(x + sz / 2 + 10.5, y + sz - 3);
    ctx.fill();

    // Volumetric Multi-Lobed Sakura Blossom Cloud Clusters (Hanagasane style)
    const drawBlossomBunch = (bx: number, by: number, r: number) => {
      const distFromTrunk = Math.abs(bx - (x + sz / 2));
      const bPhase = this.isBakingScenerySprite ? 0 : time * 2.2 + bx * 0.12 + by * 0.08 + seed * 0.9;
      const bFlutterX = this.isBakingScenerySprite ? 0 : Math.sin(bPhase) * (0.8 + distFromTrunk * 0.05);
      const bFlutterY = this.isBakingScenerySprite ? 0 : Math.cos(bPhase * 0.85) * 0.5;
      const curBx = bx + bFlutterX;
      const curBy = by + bFlutterY;

      // 1. Under-shadow carmine lobes (offset down-right towards 120° light vector)
      ctx.fillStyle = '#831843';
      ctx.beginPath();
      ctx.ellipse(curBx - r * 0.35 + 2, curBy - r * 0.15 + 2.5, r * 0.52, r * 0.48, -0.2, 0, Math.PI * 2);
      ctx.ellipse(curBx + r * 0.35 + 2, curBy - r * 0.1 + 2.5, r * 0.50, r * 0.46, 0.2, 0, Math.PI * 2);
      ctx.ellipse(curBx - r * 0.18 + 2, curBy + r * 0.32 + 2.8, r * 0.48, r * 0.44, 0.1, 0, Math.PI * 2);
      ctx.ellipse(curBx + r * 0.22 + 2, curBy + r * 0.3 + 2.8, r * 0.46, r * 0.42, -0.1, 0, Math.PI * 2);
      ctx.ellipse(curBx + 2, curBy - r * 0.28 + 2.2, r * 0.56, r * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();

      // 2. Main Sakura Pink Midtone: 5 sculpted overlapping petal lobes
      ctx.fillStyle = '#f472b6';
      ctx.beginPath();
      ctx.ellipse(curBx - r * 0.35, curBy - r * 0.15, r * 0.52, r * 0.48, -0.2, 0, Math.PI * 2);
      ctx.ellipse(curBx + r * 0.35, curBy - r * 0.1, r * 0.50, r * 0.46, 0.2, 0, Math.PI * 2);
      ctx.ellipse(curBx - r * 0.18, curBy + r * 0.32, r * 0.48, r * 0.44, 0.1, 0, Math.PI * 2);
      ctx.ellipse(curBx + r * 0.22, curBy + r * 0.3, r * 0.46, r * 0.42, -0.1, 0, Math.PI * 2);
      ctx.ellipse(curBx, curBy - r * 0.28, r * 0.56, r * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();

      // 3. Highlight Petal Crests on top-left facing lobes (120° light vector)
      ctx.fillStyle = '#fce7f3';
      ctx.beginPath();
      ctx.ellipse(curBx - r * 0.38, curBy - r * 0.22, r * 0.36, r * 0.32, -0.2, 0, Math.PI * 2);
      ctx.ellipse(curBx - r * 0.08, curBy - r * 0.38, r * 0.42, r * 0.35, -0.1, 0, Math.PI * 2);
      ctx.ellipse(curBx + r * 0.25, curBy - r * 0.18, r * 0.28, r * 0.26, 0.1, 0, Math.PI * 2);
      ctx.fill();

      // Pure white specular glint on highest top-left convex edge
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(curBx - r * 0.2, curBy - r * 0.42, r * 0.22, r * 0.18, -0.1, 0, Math.PI * 2);
      ctx.fill();

      // 4. Delicate floral scalloped outline in deep raspberry
      ctx.strokeStyle = '#9d174d';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.ellipse(curBx - r * 0.35, curBy - r * 0.15, r * 0.52, r * 0.48, -0.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(curBx + r * 0.35, curBy - r * 0.1, r * 0.50, r * 0.46, 0.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(curBx - r * 0.18, curBy + r * 0.32, r * 0.48, r * 0.44, 0.1, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(curBx + r * 0.22, curBy + r * 0.3, r * 0.46, r * 0.42, -0.1, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(curBx, curBy - r * 0.28, r * 0.56, r * 0.52, 0, 0, Math.PI * 2);
      ctx.stroke();

      // 5. Individual 5-petaled sakura florets with crimson pistil center
      const floret = (fx: number, fy: number) => {
        ctx.fillStyle = '#ffffff';
        for (let pet = 0; pet < 5; pet++) {
          const pa = (pet * Math.PI * 2) / 5;
          ctx.beginPath();
          ctx.ellipse(fx + Math.cos(pa) * 2.2, fy + Math.sin(pa) * 2.2, 1.8, 1.1, pa, 0, Math.PI * 2);
          ctx.fill();
        }
        // Crimson pistil center with golden pollen dot
        ctx.fillStyle = '#db2777';
        ctx.beginPath();
        ctx.arc(fx, fy, 1.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(fx - 0.4, fy - 0.4, 0.8, 0.8);
      };

      floret(curBx - r * 0.28, curBy - r * 0.25);
      floret(curBx + r * 0.22, curBy + r * 0.15);
    };

    if (variant === 1) {
      // Variant 1: Ancient Sakura with extra cascading lower left bough
      drawBlossomBunch(x + sz / 2 - 20, y + sz - 28, 12);
      drawBlossomBunch(x + sz / 2 - 14, y + sz - 38, 15);
      drawBlossomBunch(x + sz / 2 + 13, y + sz - 32, 14);
      drawBlossomBunch(x + sz / 2 - 2, y + sz - 48, 19);
      drawBlossomBunch(x + sz / 2 + 10, y + sz - 43, 14);
    } else if (variant === 2) {
      // Variant 2: Graceful Twin-Fork Sakura with wider crown
      drawBlossomBunch(x + sz / 2 - 18, y + sz - 35, 14);
      drawBlossomBunch(x + sz / 2 + 18, y + sz - 35, 15);
      drawBlossomBunch(x + sz / 2 - 6, y + sz - 49, 16);
      drawBlossomBunch(x + sz / 2 + 8, y + sz - 47, 16);
    } else {
      // Variant 0: Classic 4-cluster Sakura
      drawBlossomBunch(x + sz / 2 - 15, y + sz - 34, 15);
      drawBlossomBunch(x + sz / 2 + 15, y + sz - 32, 14);
      drawBlossomBunch(x + sz / 2 - 3, y + sz - 47, 18);
      drawBlossomBunch(x + sz / 2 + 9, y + sz - 44, 14);
    }

    ctx.restore();
  }

  // Authentic Bamboo Thicket with Culm Nodes, Sheath Rings, Swaying Leaves & 3 Ecological Variants
  private desenharBambu(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number, seed = 0): void {
    ctx.save();
    const variant = seed % 3;
    const time = this.isBakingScenerySprite ? 0 : Date.now() / 1300;
    if (!this.isBakingScenerySprite) {
      const breezeBase = Math.sin(time * 0.9 + x * 0.035 + y * 0.02 + seed * 1.5) * 0.034;
      const breezeGust = Math.sin(time * 2.1 + x * 0.07 + seed * 0.6) * 0.01;
      const sway = breezeBase + breezeGust;

      ctx.translate(x + sz / 2, y + sz - 2);
      ctx.rotate(sway);
      ctx.translate(-(x + sz / 2), -(y + sz - 2));
    }

    // Ground contact shadow (Directional 120° cast penumbra + core ambient occlusion)
    ctx.fillStyle = 'rgba(6, 78, 59, 0.22)';
    ctx.beginPath();
    ctx.ellipse(x + sz / 2 + 3, y + sz - 1.5, 18, 5.5, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(6, 78, 59, 0.45)';
    ctx.beginPath();
    ctx.ellipse(x + sz / 2, y + sz - 2, 8, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Humus earth mound and rhizome root bedding
    ctx.fillStyle = 'rgba(6, 44, 34, 0.45)';
    ctx.beginPath();
    ctx.ellipse(x + sz / 2, y + sz - 1.5, 12, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Fallen golden-brown bamboo leaf accents at base
    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.ellipse(x + sz / 2 - 7, y + sz - 3, 4, 1.2, -0.3, 0, Math.PI * 2);
    ctx.ellipse(x + sz / 2 + 7, y + sz - 3.5, 5, 1.3, 0.4, 0, Math.PI * 2);
    ctx.fill();

    // Sprouting young bamboo turf blades (sasa grass)
    ctx.fillStyle = '#15803d';
    ctx.beginPath();
    ctx.moveTo(x + sz / 2 - 11, y + sz - 1); ctx.lineTo(x + sz / 2 - 10, y + sz - 6); ctx.lineTo(x + sz / 2 - 9, y + sz - 1);
    ctx.moveTo(x + sz / 2 + 10, y + sz - 1); ctx.lineTo(x + sz / 2 + 11, y + sz - 6); ctx.lineTo(x + sz / 2 + 12, y + sz - 1);
    ctx.fill();
    ctx.fillStyle = '#86efac';
    ctx.beginPath();
    ctx.moveTo(x + sz / 2 - 10.5, y + sz - 1); ctx.lineTo(x + sz / 2 - 9.8, y + sz - 5); ctx.lineTo(x + sz / 2 - 9, y + sz - 1);
    ctx.fill();

    // Stalk rendering helper with node swellings and tonal outlines
    const drawStalk = (sx: number, width: number, height: number, colorBase: string, colorLight: string, leanAngle = 0) => {
      ctx.save();
      if (leanAngle !== 0) {
        ctx.translate(sx + width / 2, y + sz);
        ctx.rotate(leanAngle);
        ctx.translate(-(sx + width / 2), -(y + sz));
      }
      // Cylindrical stalk body (rich mature Japanese bamboo)
      ctx.fillStyle = '#073322'; // Shadow right edge
      ctx.fillRect(sx, y + sz - height, width, height);
      ctx.fillStyle = colorBase; // Midtone body
      ctx.fillRect(sx, y + sz - height, width - 1.5, height);
      ctx.fillStyle = colorLight; // Sunlit left rim (120°)
      ctx.fillRect(sx, y + sz - height, 1.8, height);

      // Fine tonal stalk outline
      ctx.strokeStyle = '#032417';
      ctx.lineWidth = 1.0;
      ctx.strokeRect(sx, y + sz - height, width, height);

      // Bamboo joint nodes with swollen lip, golden culm sheath and joint ring
      for (let j = 12; j < height; j += 14) {
        ctx.fillStyle = '#032417'; // Dark joint ring shadow
        ctx.fillRect(sx - 1, y + sz - j, width + 2, 2.5);
        ctx.fillStyle = '#fef08a'; // Golden dried culm sheath
        ctx.fillRect(sx - 0.5, y + sz - j, width + 1, 1.2);
        ctx.fillStyle = '#6ee7b7'; // Joint highlight line (120°)
        ctx.fillRect(sx - 0.5, y + sz - j + 1.2, width + 1, 0.8);
      }
      ctx.restore();
    };

    if (variant === 1) {
      // Variant 1: Graceful Arched Grove - Outer culms bowing slightly outwards
      drawStalk(x + sz / 2 - 4, 8, sz + 8, '#1e8256', '#3aa773', 0);
      drawStalk(x + sz / 2 + 8, 5, sz - 2, '#156d47', '#2ea36f', 0.05);
      drawStalk(x + sz / 2 - 12, 4.5, sz - 6, '#156d47', '#2ea36f', -0.06);
    } else if (variant === 2) {
      // Variant 2: Mature Grove with Takegaki (Low Lashed Bamboo Fence Rail) at Base
      drawStalk(x + sz / 2 - 5, 8.5, sz + 6, '#1e8256', '#3aa773');
      drawStalk(x + sz / 2 + 6, 6, sz - 3, '#156d47', '#2ea36f');

      // Takegaki (Japanese woven bamboo garden rail tied with black cord)
      ctx.fillStyle = '#073322';
      ctx.fillRect(x + sz / 2 - 14, y + sz - 10, 28, 4);
      ctx.fillStyle = '#156d47';
      ctx.fillRect(x + sz / 2 - 14, y + sz - 10, 28, 2.8);
      ctx.fillStyle = '#2ea36f';
      ctx.fillRect(x + sz / 2 - 14, y + sz - 10, 28, 1);
      ctx.strokeStyle = '#032417';
      ctx.lineWidth = 0.9;
      ctx.strokeRect(x + sz / 2 - 14, y + sz - 10, 28, 4);

      // Black hemp cord cross lashings (Shuro-nawa X ties)
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.2;
      for (const lx of [x + sz / 2 - 10, x + sz / 2, x + sz / 2 + 10]) {
        ctx.beginPath();
        ctx.moveTo(lx - 2, y + sz - 11);
        ctx.lineTo(lx + 2, y + sz - 5);
        ctx.moveTo(lx + 2, y + sz - 11);
        ctx.lineTo(lx - 2, y + sz - 5);
        ctx.stroke();
      }
    } else {
      // Variant 0: Tri-Culm Thicket with Young Bamboo Shoot (Takenoko)
      drawStalk(x + sz / 2 - 4, 8, sz + 6, '#1e8256', '#3aa773');
      drawStalk(x + sz / 2 + 7, 5, sz - 4, '#156d47', '#2ea36f');
      drawStalk(x + sz / 2 - 11, 4, sz - 10, '#156d47', '#2ea36f');

      // Takenoko (Young Spring Bamboo Shoot) sprouting at base
      const tkX = x + sz / 2 + 12;
      const tkY = y + sz - 2;
      ctx.fillStyle = '#451a03'; // Brown husk shadow
      ctx.beginPath();
      ctx.moveTo(tkX - 4, tkY);
      ctx.quadraticCurveTo(tkX, tkY - 11, tkX + 1, tkY - 12);
      ctx.quadraticCurveTo(tkX + 2, tkY - 11, tkX + 5, tkY);
      ctx.closePath();
      ctx.fill();

      // Golden woven sheath scales
      ctx.fillStyle = '#b45309';
      ctx.beginPath();
      ctx.moveTo(tkX - 3, tkY);
      ctx.quadraticCurveTo(tkX, tkY - 9, tkX + 1, tkY - 11);
      ctx.lineTo(tkX + 3.5, tkY);
      ctx.closePath();
      ctx.fill();

      // Jade shoot tip
      ctx.fillStyle = '#34d399';
      ctx.fillRect(tkX, tkY - 13, 2, 2.5);

      ctx.strokeStyle = '#291811';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(tkX - 4, tkY);
      ctx.quadraticCurveTo(tkX, tkY - 11, tkX + 1, tkY - 12);
      ctx.quadraticCurveTo(tkX + 2, tkY - 11, tkX + 5, tkY);
      ctx.stroke();
    }

    // Authentic Fan-like Japanese Bamboo Leaf Sprigs (Sasaha: 3 radiating lanceolate leaves per node)
    const drawLeafCluster = (lx: number, ly: number, baseAngle: number, scale = 1.0) => {
      ctx.save();
      const leafFlutter = this.isBakingScenerySprite ? 0 : Math.sin(time * 2.6 + lx * 0.14 + ly * 0.1 + baseAngle) * 0.08;
      ctx.translate(lx, ly);
      ctx.rotate(baseAngle + leafFlutter);
      ctx.scale(scale, scale);

      // Delicate woody nodal branchlet twig
      ctx.strokeStyle = '#073322';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-2, 0);
      ctx.lineTo(4, 0);
      ctx.stroke();

      const drawSingleLeaf = (length: number, width: number, rot: number) => {
        ctx.save();
        ctx.rotate(rot);

        // 1. Under-shadow leaf facet
        ctx.fillStyle = '#073322';
        ctx.beginPath();
        ctx.moveTo(2, 0);
        ctx.quadraticCurveTo(length * 0.45, width * 1.3, length, 0);
        ctx.quadraticCurveTo(length * 0.45, -width * 1.3, 2, 0);
        ctx.closePath();
        ctx.fill();

        // 2. Midtone jade body
        ctx.fillStyle = '#156d47';
        ctx.beginPath();
        ctx.moveTo(2, 0);
        ctx.quadraticCurveTo(length * 0.45, width * 0.95, length - 1, 0);
        ctx.quadraticCurveTo(length * 0.45, -width * 0.95, 2, 0);
        ctx.closePath();
        ctx.fill();

        // 3. Sunlit upper facet (120° light vector)
        ctx.fillStyle = '#2ea36f';
        ctx.beginPath();
        ctx.moveTo(2, 0);
        ctx.quadraticCurveTo(length * 0.45, -width * 0.7, length - 1, 0);
        ctx.quadraticCurveTo(length * 0.45, -0.2, 2, 0);
        ctx.closePath();
        ctx.fill();

        // 4. Delicate central midrib vein
        ctx.strokeStyle = '#6ee7b7';
        ctx.lineWidth = 0.75;
        ctx.beginPath();
        ctx.moveTo(2, 0);
        ctx.lineTo(length * 0.88, 0);
        ctx.stroke();

        // 5. Fine tonal outline
        ctx.strokeStyle = '#032417';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(2, 0);
        ctx.quadraticCurveTo(length * 0.45, width * 1.3, length, 0);
        ctx.quadraticCurveTo(length * 0.45, -width * 1.3, 2, 0);
        ctx.closePath();
        ctx.stroke();

        ctx.restore();
      };

      // 3 radiating lanceolate leaves in authentic fan formation
      drawSingleLeaf(16, 2.8, -0.35); // Upper flanking leaf
      drawSingleLeaf(20, 3.2, 0.0);   // Long central leading leaf
      drawSingleLeaf(14, 2.6, 0.38);  // Lower flanking leaf

      ctx.restore();
    };

    // Staggered node foliage sprigs distributed naturally across culms
    drawLeafCluster(x + sz / 2 + 6, y + 12, Math.PI * 0.18, 1.05);
    drawLeafCluster(x + sz / 2 - 7, y + 20, -Math.PI * 0.22, 1.0);
    drawLeafCluster(x + sz / 2 + 5, y + 30, Math.PI * 0.14, 0.95);
    drawLeafCluster(x + sz / 2 - 6, y + 40, -Math.PI * 0.18, 0.9);
    drawLeafCluster(x + sz / 2 + 7, y + sz - 18, Math.PI * 0.25, 0.85);

    ctx.restore();
  }

  // Authentic Shinto Torii Shrine Gate with Shimenawa Rope & Shide Pendants
  private desenharTorii(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number): void {
    ctx.save();
    // Double pillar ground drop shadows offset down-right towards 120° light vector
    ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
    ctx.beginPath();
    ctx.ellipse(x + 15, y + sz - 2, 12, 5, 0.1, 0, Math.PI * 2);
    ctx.ellipse(x + sz - 11, y + sz - 2, 12, 5, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.beginPath();
    ctx.ellipse(x + 13, y + sz - 3, 6, 2.5, 0, 0, Math.PI * 2);
    ctx.ellipse(x + sz - 13, y + sz - 3, 6, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Granite foundation pedestals (Kamebara / Soseki stone shoes) with chiseled masonry lines & copper fittings
    ctx.fillStyle = '#0f172a'; // Shadow side
    ctx.fillRect(x + 6, y + sz - 9, 13, 9);
    ctx.fillRect(x + sz - 19, y + sz - 9, 13, 9);
    ctx.fillStyle = '#334155'; // Midtone face
    ctx.fillRect(x + 7, y + sz - 8.5, 10, 8);
    ctx.fillRect(x + sz - 18, y + sz - 8.5, 10, 8);
    ctx.fillStyle = '#64748b'; // Specular granite rim (120°)
    ctx.fillRect(x + 7, y + sz - 8.5, 3, 8);
    ctx.fillRect(x + sz - 18, y + sz - 8.5, 3, 8);
    ctx.fillStyle = '#94a3b8'; // Top bevel highlight
    ctx.fillRect(x + 6, y + sz - 9, 12, 1.4);
    ctx.fillRect(x + sz - 19, y + sz - 9, 12, 1.4);

    // Tonal stone outlines
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 1.0;
    ctx.strokeRect(x + 6, y + sz - 9, 13, 9);
    ctx.strokeRect(x + sz - 19, y + sz - 9, 13, 9);

    // Ground contact bedding: River pebbles, creeping moss and grass blade anchors around soseki stone shoes
    ctx.fillStyle = '#475569';
    ctx.fillRect(x + 4, y + sz - 3.5, 3.5, 2.2);
    ctx.fillRect(x + 19, y + sz - 3, 3, 2);
    ctx.fillRect(x + sz - 22, y + sz - 3.5, 3.5, 2.2);
    ctx.fillRect(x + sz - 6, y + sz - 3, 3, 2);

    ctx.fillStyle = '#3f6212';
    ctx.fillRect(x + 6, y + sz - 2.5, 4.5, 1.8);
    ctx.fillRect(x + sz - 15, y + sz - 2.5, 4.5, 1.8);

    ctx.fillStyle = '#166534';
    ctx.beginPath();
    ctx.moveTo(x + 3, y + sz - 1); ctx.lineTo(x + 4.5, y + sz - 6); ctx.lineTo(x + 6, y + sz - 1);
    ctx.moveTo(x + 18, y + sz - 1); ctx.lineTo(x + 19.5, y + sz - 6.5); ctx.lineTo(x + 21, y + sz - 1);
    ctx.moveTo(x + sz - 23, y + sz - 1); ctx.lineTo(x + sz - 21.5, y + sz - 6); ctx.lineTo(x + sz - 20, y + sz - 1);
    ctx.moveTo(x + sz - 7, y + sz - 1); ctx.lineTo(x + sz - 5.5, y + sz - 6.5); ctx.lineTo(x + sz - 4, y + sz - 1);
    ctx.fill();
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(x + 4.5, y + sz - 6, 1, 1.2);
    ctx.fillRect(x + sz - 5.5, y + sz - 6.5, 1, 1.2);

    // Thick Vermilion Pillars (Hashira) with cylindrical 120° lighting, ceremonial height & black kanagu collars at base
    ctx.fillStyle = '#7f1d1d'; // Shadow facet on right
    ctx.fillRect(x + 9, y - 6, 8, sz - 2);
    ctx.fillRect(x + sz - 17, y - 6, 8, sz - 2);

    ctx.fillStyle = '#dc2626'; // Vibrant vermilion red body
    ctx.fillRect(x + 9, y - 6, 6.5, sz - 2);
    ctx.fillRect(x + sz - 17, y - 6, 6.5, sz - 2);

    ctx.fillStyle = '#f87171'; // Sunlit cylinder highlight (120° light source)
    ctx.fillRect(x + 9.5, y - 6, 2, sz - 2);
    ctx.fillRect(x + sz - 16.5, y - 6, 2, sz - 2);

    // Black lacquered copper protective sleeves (Nemaki / Kanagu) at pillar bases
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x + 8.5, y + sz - 14, 9, 6);
    ctx.fillRect(x + sz - 17.5, y + sz - 14, 9, 6);
    ctx.fillStyle = '#334155';
    ctx.fillRect(x + 9, y + sz - 14, 2, 6);
    ctx.fillRect(x + sz - 17, y + sz - 14, 2, 6);
    ctx.fillStyle = '#facc15'; // Gold ring band on Nemaki collar
    ctx.fillRect(x + 8.5, y + sz - 14, 9, 1);
    ctx.fillRect(x + sz - 17.5, y + sz - 14, 9, 1);
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 0.8;
    ctx.strokeRect(x + 8.5, y + sz - 14, 9, 6);
    ctx.strokeRect(x + sz - 17.5, y + sz - 14, 9, 6);

    // Tonal contours on Hashira pillars
    ctx.strokeStyle = '#450a0a';
    ctx.lineWidth = 1.1;
    ctx.strokeRect(x + 9, y - 6, 8, sz - 2);
    ctx.strokeRect(x + sz - 17, y - 6, 8, sz - 2);

    // 1. Kasagi & Shimaki (Top Curved Lintel Beams with upturned flared tips)
    // Black lacquered cap (Kasagi roof ridge)
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(x - 5, y - 11);
    ctx.quadraticCurveTo(x + sz / 2, y - 7.5, x + sz + 5, y - 11);
    ctx.lineTo(x + sz + 6, y - 7.5);
    ctx.quadraticCurveTo(x + sz / 2, y - 5, x - 6, y - 7.5);
    ctx.closePath();
    ctx.fill();

    // Main Vermilion Kasagi Beam
    ctx.fillStyle = '#7f1d1d'; // Kasagi under-shadow
    ctx.beginPath();
    ctx.moveTo(x - 4, y - 7.5);
    ctx.quadraticCurveTo(x + sz / 2, y - 5, x + sz + 4, y - 7.5);
    ctx.lineTo(x + sz + 2, y - 2);
    ctx.quadraticCurveTo(x + sz / 2, y, x - 2, y - 2);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#dc2626'; // Vermilion body
    ctx.beginPath();
    ctx.moveTo(x - 4, y - 7.5);
    ctx.quadraticCurveTo(x + sz / 2, y - 5, x + sz + 4, y - 7.5);
    ctx.lineTo(x + sz + 1, y - 3);
    ctx.quadraticCurveTo(x + sz / 2, y - 1, x - 1, y - 3);
    ctx.closePath();
    ctx.fill();

    // Sunlit top edge highlight (120° light vector)
    ctx.fillStyle = '#f87171';
    ctx.beginPath();
    ctx.moveTo(x - 3, y - 7);
    ctx.quadraticCurveTo(x + sz / 2, y - 4.5, x + sz + 3, y - 7);
    ctx.lineTo(x + sz + 1, y - 5.8);
    ctx.quadraticCurveTo(x + sz / 2, y - 3.5, x - 1, y - 5.8);
    ctx.closePath();
    ctx.fill();

    // Tonal outline for Kasagi
    ctx.strokeStyle = '#450a0a';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(x - 4, y - 7.5);
    ctx.quadraticCurveTo(x + sz / 2, y - 5, x + sz + 4, y - 7.5);
    ctx.lineTo(x + sz + 2, y - 2);
    ctx.quadraticCurveTo(x + sz / 2, y, x - 2, y - 2);
    ctx.closePath();
    ctx.stroke();

    // Secondary lower lintel beam (Nuki) with under-beam shadow
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(x + 4, y + 4, sz - 8, 5);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(x + 4, y + 4, sz - 8, 3.5);
    ctx.fillStyle = '#f87171';
    ctx.fillRect(x + 4, y + 4, sz - 8, 1.2);
    ctx.strokeStyle = '#450a0a';
    ctx.lineWidth = 1.0;
    ctx.strokeRect(x + 4, y + 4, sz - 8, 5);

    // Central plaque (Gakuzuka / Shrine Tablet) with golden Kanji symbol
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x + sz / 2 - 3, y - 4, 6, 8);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(x + sz / 2 - 2, y - 3, 4, 6);
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 0.8;
    ctx.strokeRect(x + sz / 2 - 3, y - 4, 6, 8);

    // Lintel cast shadow falling down onto pillars below
    ctx.fillStyle = 'rgba(15, 23, 42, 0.4)';
    ctx.fillRect(x + 9, y + 9, 8, 3.5);
    ctx.fillRect(x + sz - 17, y + 9, 8, 3.5);

    // Sacred Shimenawa Twisted Straw Rope between pillars with spiral coils
    ctx.fillStyle = '#78350f'; // Straw under-shadow
    ctx.beginPath();
    ctx.moveTo(x + 16, y + 10);
    ctx.quadraticCurveTo(x + sz / 2, y + 14.5, x + sz - 16, y + 10);
    ctx.quadraticCurveTo(x + sz / 2, y + 12.5, x + 16, y + 10);
    ctx.fill();
    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.moveTo(x + 16, y + 10);
    ctx.quadraticCurveTo(x + sz / 2, y + 14, x + sz - 16, y + 10);
    ctx.quadraticCurveTo(x + sz / 2, y + 12, x + 16, y + 10);
    ctx.fill();
    ctx.strokeStyle = '#fde68a'; // Straw twist highlight
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(x + 18, y + 10.5);
    ctx.quadraticCurveTo(x + sz / 2, y + 13.5, x + sz - 18, y + 10.5);
    ctx.stroke();

    // Zig-zag White Paper Shide Pendants with fine fold shadow creases
    const time = Date.now() / 600;
    ctx.fillStyle = '#ffffff';
    for (let s = 0; s < 3; s++) {
      const flutter = Math.sin(time + s * 1.5) * 1.5;
      const shX = x + 20 + s * 11 + flutter * 0.4;
      const shY = y + 12 + (s === 1 ? 1 : 0);
      ctx.beginPath();
      ctx.moveTo(shX, shY);
      ctx.lineTo(shX + 3 + flutter, shY + 3);
      ctx.lineTo(shX + flutter * 0.5, shY + 6);
      ctx.lineTo(shX + 3 + flutter, shY + 9);
      ctx.lineTo(shX + 1 + flutter, shY + 9);
      ctx.lineTo(shX - 2 + flutter * 0.5, shY + 6);
      ctx.lineTo(shX + 1, shY + 3);
      ctx.closePath();
      ctx.fill();
      // Shide fold crease shadow
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }

    ctx.restore();
  }

  // 3-Tier Miniature Japanese Temple Pagoda Shrine with Flared Kawara Eaves, Taruki Rafters, Koran Railings & Sorin Spire
  private desenharPagoda(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number): void {
    ctx.save();
    // Foundation drop shadow offset down-right towards 120° light vector
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.beginPath();
    ctx.ellipse(x + sz / 2 + 3, y + sz - 2, sz * 0.48, 6.5, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.beginPath();
    ctx.ellipse(x + sz / 2, y + sz - 3, sz * 0.38, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Soseki Foundation: Dressed ashlar granite foundation platform with corner stones
    ctx.fillStyle = '#0f172a'; // Shadow side
    ctx.fillRect(x + 5, y + sz - 9, sz - 10, 9);
    ctx.fillStyle = '#334155'; // Front midtone
    ctx.fillRect(x + 6, y + sz - 8.5, sz - 12, 8.5);
    ctx.fillStyle = '#64748b'; // Sunlit left rim (120°)
    ctx.fillRect(x + 6, y + sz - 8.5, 3.5, 8.5);
    ctx.fillStyle = '#94a3b8'; // Top bevel highlight
    ctx.fillRect(x + 5, y + sz - 9, sz - 10, 1.4);

    // Stone block division lines on platform
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(x + sz / 2, y + sz - 8.5); ctx.lineTo(x + sz / 2, y + sz);
    ctx.moveTo(x + 14, y + sz - 8.5); ctx.lineTo(x + 14, y + sz);
    ctx.moveTo(x + sz - 14, y + sz - 8.5); ctx.lineTo(x + sz - 14, y + sz);
    ctx.stroke();

    // Masonry outline
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 1.0;
    ctx.strokeRect(x + 5, y + sz - 9, sz - 10, 9);

    // Foundation ground transition: Soseki river pebbles, velvet moss and grass tufts
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.ellipse(x + 4, y + sz - 3, 3, 1.8, 0, 0, Math.PI * 2);
    ctx.ellipse(x + sz - 5, y + sz - 3, 3, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#3f6212';
    ctx.fillRect(x + 5, y + sz - 3, 4, 2);
    ctx.fillRect(x + sz - 9, y + sz - 3, 4, 2);

    ctx.fillStyle = '#166534';
    ctx.beginPath();
    ctx.moveTo(x + 2, y + sz - 1); ctx.lineTo(x + 3.5, y + sz - 5.5); ctx.lineTo(x + 5, y + sz - 1);
    ctx.moveTo(x + sz - 4, y + sz - 1); ctx.lineTo(x + sz - 2.5, y + sz - 5.5); ctx.lineTo(x + sz - 1, y + sz - 1);
    ctx.fill();
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(x + 3.5, y + sz - 5.5, 1, 1.2);
    ctx.fillRect(x + sz - 2.5, y + sz - 5.5, 1, 1.2);

    // 1. First Tier Ground Sanctum: Vermilion timber columns & Shikkui white plaster walls
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(x + 11, y + sz - 25, 4.5, 16);
    ctx.fillRect(x + sz - 15.5, y + sz - 25, 4.5, 16);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(x + 11.5, y + sz - 25, 2.8, 16);
    ctx.fillRect(x + sz - 15, y + sz - 25, 2.8, 16);
    ctx.fillStyle = '#f87171'; // Column highlight
    ctx.fillRect(x + 11.5, y + sz - 25, 1, 16);
    ctx.fillRect(x + sz - 15, y + sz - 25, 1, 16);
    ctx.strokeStyle = '#450a0a';
    ctx.lineWidth = 1.0;
    ctx.strokeRect(x + 11, y + sz - 25, 4.5, 16);
    ctx.strokeRect(x + sz - 15.5, y + sz - 25, 4.5, 16);

    // Latticed Shoji Window with warm inner sanctuary glow and Kumiko wood grid
    ctx.fillStyle = '#451a03';
    ctx.fillRect(x + 16, y + sz - 23, sz - 32, 14);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(x + 17, y + sz - 22, sz - 34, 12);
    ctx.fillStyle = '#78350f'; // Shoji wood grid (Kumiko lattice)
    ctx.fillRect(x + sz / 2 - 0.5, y + sz - 22, 1, 12);
    ctx.fillRect(x + 17, y + sz - 16, sz - 34, 1);
    ctx.fillRect(x + 17, y + sz - 19, sz - 34, 0.8);
    ctx.strokeStyle = '#291811';
    ctx.lineWidth = 1.0;
    ctx.strokeRect(x + 16, y + sz - 23, sz - 32, 14);

    // Helper: Architectural Kawara Tile Roof with Taruki Rafters & Flared Warabite Eaves
    const drawKawaraRoof = (ry: number, halfW: number) => {
      // Under-eave ambient occlusion shadow falling onto columns below
      ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
      ctx.fillRect(x + sz / 2 - halfW + 4, ry + 11, (halfW - 4) * 2, 4.5);

      // Under-eave double-layered Taruki rafter teeth (authentic Japanese Buddhist shrine carpentry)
      ctx.fillStyle = '#451a03';
      for (let rx = x + sz / 2 - halfW + 4; rx <= x + sz / 2 + halfW - 4; rx += 3.5) {
        ctx.fillRect(rx, ry + 10, 1.8, 2.5);
      }
      ctx.fillStyle = '#b45309'; // Sunlit rafter tips (120°)
      for (let rx = x + sz / 2 - halfW + 4; rx <= x + sz / 2 + halfW - 4; rx += 3.5) {
        ctx.fillRect(rx, ry + 12, 1.8, 0.8);
      }

      // Slate-grey Kawara tile roof body with authentic flared upward curve
      ctx.fillStyle = '#0f172a'; // Deep tile shadow
      ctx.beginPath();
      ctx.moveTo(x + sz / 2 - halfW - 5, ry + 7);
      ctx.quadraticCurveTo(x + sz / 2, ry + 1.2, x + sz / 2 + halfW + 5, ry + 7);
      ctx.lineTo(x + sz / 2 + halfW, ry + 12.5);
      ctx.quadraticCurveTo(x + sz / 2, ry + 6.8, x + sz / 2 - halfW, ry + 12.5);
      ctx.closePath();
      ctx.fill();

      // Sunlit left slope sheen (120° light vector)
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.moveTo(x + sz / 2 - halfW - 5, ry + 7);
      ctx.quadraticCurveTo(x + sz / 2 - halfW * 0.4, ry + 2.5, x + sz / 2, ry + 2);
      ctx.lineTo(x + sz / 2, ry + 7.5);
      ctx.quadraticCurveTo(x + sz / 2 - halfW * 0.4, ry + 8, x + sz / 2 - halfW, ry + 12.5);
      ctx.closePath();
      ctx.fill();

      // Kawara ridges: vertical rounded tile channels
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.6)';
      ctx.lineWidth = 0.8;
      for (let tx = x + sz / 2 - halfW + 2; tx <= x + sz / 2 + halfW - 2; tx += 4) {
        ctx.beginPath();
        ctx.moveTo(tx, ry + 4);
        ctx.lineTo(tx, ry + 11);
        ctx.stroke();
      }

      // Golden brass roof edge trim & upturned ridge tips (Warabite) with Oni-gawara crest
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(x + sz / 2 - halfW - 5, ry + 7);
      ctx.quadraticCurveTo(x + sz / 2, ry + 1.2, x + sz / 2 + halfW + 5, ry + 7);
      ctx.stroke();

      // Oni-gawara decorative end tiles at roof corners
      ctx.fillStyle = '#facc15';
      ctx.fillRect(x + sz / 2 - halfW - 5.5, ry + 5.5, 2, 2.5);
      ctx.fillRect(x + sz / 2 + halfW + 3.5, ry + 5.5, 2, 2.5);

      // Swaying Futaku bronze temple wind chimes at flared corners
      const time = Date.now() / 600;
      const bellSwayL = Math.sin(time + ry * 0.1) * 1.2;
      const bellSwayR = Math.sin(time + ry * 0.1 + 1.5) * 1.2;
      // Left bell
      ctx.strokeStyle = '#b45309'; ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(x + sz / 2 - halfW - 4.5, ry + 8);
      ctx.lineTo(x + sz / 2 - halfW - 4.5 + bellSwayL, ry + 12);
      ctx.stroke();
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(x + sz / 2 - halfW - 4.5 + bellSwayL, ry + 13, 1.3, 0, Math.PI * 2);
      ctx.fill();
      // Right bell
      ctx.beginPath();
      ctx.moveTo(x + sz / 2 + halfW + 4.5, ry + 8);
      ctx.lineTo(x + sz / 2 + halfW + 4.5 + bellSwayR, ry + 12);
      ctx.stroke();
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(x + sz / 2 + halfW + 4.5 + bellSwayR, ry + 13, 1.3, 0, Math.PI * 2);
      ctx.fill();

      // Tonal roof contour
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(x + sz / 2 - halfW - 5, ry + 7);
      ctx.quadraticCurveTo(x + sz / 2, ry + 1.2, x + sz / 2 + halfW + 5, ry + 7);
      ctx.lineTo(x + sz / 2 + halfW, ry + 12.5);
      ctx.quadraticCurveTo(x + sz / 2, ry + 6.8, x + sz / 2 - halfW, ry + 12.5);
      ctx.closePath();
      ctx.stroke();
    };

    // Roof 1 (Lowest, widest tier)
    drawKawaraRoof(y + sz - 35, 21);

    // Sacred bronze Koro incense burner resting on foundation platform
    ctx.fillStyle = '#1c1917';
    ctx.beginPath();
    ctx.ellipse(x + sz / 2, y + sz - 8.5, 4.5, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d97706'; // Incense ash / bronze rim
    ctx.fillRect(x + sz / 2 - 3.5, y + sz - 10, 7, 1.5);
    ctx.fillStyle = '#ea580c'; // Glowing incense embers
    ctx.fillRect(x + sz / 2 - 1, y + sz - 11, 2, 1.5);
    // Rising incense smoke curl (soft animated trail)
    const smokeTime = Date.now() / 800;
    const smokeDrift = Math.sin(smokeTime + x * 0.05) * 2;
    ctx.strokeStyle = 'rgba(241, 245, 249, 0.45)';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(x + sz / 2, y + sz - 11);
    ctx.quadraticCurveTo(x + sz / 2 + smokeDrift, y + sz - 18, x + sz / 2 + smokeDrift * 1.5, y + sz - 24);
    ctx.stroke();

    // 2. Second Tier Story: Elevated intermediate shrine chamber with Koran balcony railing
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(x + 13, y + sz - 46, 3.5, 12);
    ctx.fillRect(x + sz - 16.5, y + sz - 46, 3.5, 12);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(x + 16.5, y + sz - 45, sz - 33, 10);
    ctx.fillStyle = '#fef08a'; // Golden shrine symbol on tier 2
    ctx.fillRect(x + sz / 2 - 2, y + sz - 41, 4, 3);

    // Koran wooden balcony railing
    ctx.fillStyle = '#450a0a';
    ctx.fillRect(x + 12, y + sz - 38, sz - 24, 1.5);
    ctx.strokeStyle = '#facc15'; // Gold giboshi balusters
    ctx.lineWidth = 0.8;
    for (let bx = x + 15; bx <= x + sz - 15; bx += 4) {
      ctx.beginPath();
      ctx.moveTo(bx, y + sz - 38);
      ctx.lineTo(bx, y + sz - 35);
      ctx.stroke();
    }

    ctx.strokeStyle = '#450a0a';
    ctx.lineWidth = 0.9;
    ctx.strokeRect(x + 13, y + sz - 46, sz - 26, 12);

    // Roof 2 (Intermediate tier)
    drawKawaraRoof(y + sz - 47, 16);

    // 3. Third Tier Story: Highest sanctum tower
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(x + 15, y + sz - 58, 3, 12);
    ctx.fillRect(x + sz - 18, y + sz - 58, 3, 12);
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(x + 18, y + sz - 57, sz - 36, 10);
    ctx.strokeStyle = '#450a0a';
    ctx.lineWidth = 0.8;
    ctx.strokeRect(x + 15, y + sz - 58, sz - 30, 12);

    // Roof 3 (Uppermost tier)
    drawKawaraRoof(y + sz - 59, 12);

    // Golden Bronze Sorin Spire Finial on pinnacle with Kurin sacred rings and Hoju jewel
    // Luminous divine aura on Hoju sacred pearl
    const jewelGlow = ctx.createRadialGradient(x + sz / 2, y + sz - 79, 1, x + sz / 2, y + sz - 79, 12);
    jewelGlow.addColorStop(0, 'rgba(254, 240, 138, 0.55)');
    jewelGlow.addColorStop(0.5, 'rgba(245, 158, 11, 0.2)');
    jewelGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = jewelGlow;
    ctx.beginPath();
    ctx.arc(x + sz / 2, y + sz - 79, 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#b45309';
    ctx.fillRect(x + sz / 2 - 1.5, y + sz - 79, 3, 21);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(x + sz / 2 - 1.5, y + sz - 79, 2, 21);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(x + sz / 2 - 1.2, y + sz - 79, 0.8, 21);

    // Kurin sacred rings along the spire
    ctx.fillStyle = '#facc15';
    ctx.fillRect(x + sz / 2 - 3.5, y + sz - 65, 7, 1.2);
    ctx.fillRect(x + sz / 2 - 3, y + sz - 68, 6, 1.2);
    ctx.fillRect(x + sz / 2 - 2.5, y + sz - 71, 5, 1.2);
    ctx.fillRect(x + sz / 2 - 2, y + sz - 74, 4, 1.2);

    // Hoju Sacred Pearl Jewel on pinnacle
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(x + sz / 2, y + sz - 79, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(x + sz / 2 - 1, y + sz - 80, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 0.8;
    ctx.stroke();

    ctx.restore();
  }

  // Moss-Covered Stone Jizo Bodhisattva Guardian with Red Silk Bib
  private desenharJizo(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number): void {
    ctx.save();
    const cx = x + sz / 2;
    const cy = y + sz - 16;

    // Contact shadow with 120° directional offset (cast down-right)
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.beginPath();
    ctx.ellipse(cx + 2.5, y + sz - 2.5, 13, 5, 0.1, 0, Math.PI * 2);
    ctx.fill();
    // Inner core ambient occlusion
    ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
    ctx.beginPath();
    ctx.ellipse(cx, y + sz - 3, 7, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tiny river pebble offerings at base
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(cx - 7, y + sz - 4, 3, 2);
    ctx.fillRect(cx + 4, y + sz - 5, 3.5, 2);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 0.8;
    ctx.strokeRect(cx - 7, y + sz - 4, 3, 2);

    // Garden moss cushion & clover bedding anchoring statue into earth
    ctx.fillStyle = '#4d7c0f';
    ctx.beginPath();
    ctx.ellipse(cx, y + sz - 2.5, 9, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#84cc16';
    ctx.beginPath();
    ctx.ellipse(cx - 2, y + sz - 3, 6, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Grass blades framing the river pebble offerings
    ctx.fillStyle = '#15803d';
    ctx.beginPath();
    ctx.moveTo(cx - 9, y + sz - 1); ctx.lineTo(cx - 8, y + sz - 5); ctx.lineTo(cx - 7, y + sz - 1);
    ctx.moveTo(cx + 7, y + sz - 1); ctx.lineTo(cx + 8, y + sz - 5); ctx.lineTo(cx + 9, y + sz - 1);
    ctx.fill();

    // Stone robe body with cylindrical gradient facets and draped robe folds
    ctx.fillStyle = '#1e293b'; // Shadow right
    ctx.beginPath();
    ctx.roundRect(cx - 7, cy - 3, 14, 15, 4);
    ctx.fill();
    ctx.fillStyle = '#334155'; // Midtone body
    ctx.beginPath();
    ctx.roundRect(cx - 6.5, cy - 3, 10, 15, 4);
    ctx.fill();
    ctx.fillStyle = '#64748b'; // Sunlit left rim (120°)
    ctx.fillRect(cx - 6, cy - 2, 2.5, 13);

    // Draped robe fold lines
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(cx - 5, cy + 6);
    ctx.quadraticCurveTo(cx, cy + 8, cx + 5, cy + 5);
    ctx.stroke();

    // Hands folded in prayer (Gassho / Anjali Mudra)
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 5, 3, 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.ellipse(cx - 0.5, cy + 4.8, 1.8, 1.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 0.8;
    ctx.stroke();

    // Tonal robe outline
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.roundRect(cx - 7, cy - 3, 14, 15, 4);
    ctx.stroke();

    // Round head sphere with 3-tone volumetric shading
    ctx.fillStyle = '#1e293b'; // Base shadow
    ctx.beginPath();
    ctx.arc(cx, cy - 6, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#475569'; // Midtone sphere
    ctx.beginPath();
    ctx.arc(cx - 0.8, cy - 6.8, 6.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#94a3b8'; // Sunlit top-left highlight (120°)
    ctx.beginPath();
    ctx.arc(cx - 2.2, cy - 8.2, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f1f5f9'; // Specular glint
    ctx.beginPath();
    ctx.arc(cx - 3, cy - 9, 1.2, 0, Math.PI * 2);
    ctx.fill();

    // Tonal head contour
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(cx, cy - 6, 7.5, 0, Math.PI * 2);
    ctx.stroke();

    // Soft velvet moss patch on head
    ctx.fillStyle = '#4d7c0f'; // Moss shadow
    ctx.beginPath();
    ctx.arc(cx - 2.8, cy - 11, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#84cc16'; // Sunlit moss
    ctx.beginPath();
    ctx.arc(cx - 3.2, cy - 11.5, 2.6, 0, Math.PI * 2);
    ctx.fill();

    // Red bib drop shadow onto robe
    ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.beginPath();
    ctx.moveTo(cx - 6, cy - 1);
    ctx.quadraticCurveTo(cx + 1, cy + 8.5, cx + 7, cy - 1);
    ctx.closePath();
    ctx.fill();

    // Vibrant Red Silk Bib (Yodarekake) with tied ribbon bow & hem stitch detail
    ctx.fillStyle = '#991b1b'; // Bib under-shadow
    ctx.beginPath();
    ctx.moveTo(cx - 6, cy - 2);
    ctx.quadraticCurveTo(cx, cy + 6.5, cx + 6, cy - 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#dc2626'; // Bib midtone
    ctx.beginPath();
    ctx.moveTo(cx - 5.5, cy - 2);
    ctx.quadraticCurveTo(cx - 1, cy + 5.5, cx + 4, cy - 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f87171'; // Sunlit fold highlight
    ctx.beginPath();
    ctx.moveTo(cx - 5, cy - 2);
    ctx.quadraticCurveTo(cx - 2, cy + 3.5, cx + 1, cy - 2);
    ctx.closePath();
    ctx.fill();

    // Tonal bib contour in dark crimson (#7f1d1d)
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(cx - 6, cy - 2);
    ctx.quadraticCurveTo(cx, cy + 6.5, cx + 6, cy - 2);
    ctx.stroke();

    // Tied neck ribbon knot and dangling cords
    ctx.fillStyle = '#f87171';
    ctx.beginPath();
    ctx.arc(cx - 4.5, cy - 2.5, 1.2, 0, Math.PI * 2);
    ctx.arc(cx + 4.5, cy - 2.5, 1.2, 0, Math.PI * 2);
    ctx.fill();

    // Serene closed eyes & peaceful smile with fine linework
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx - 3, cy - 6, 1.4, 0.1, Math.PI - 0.1);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 3, cy - 6, 1.4, 0.1, Math.PI - 0.1);
    ctx.stroke();
    // Gentle compassionate smile
    ctx.beginPath();
    ctx.arc(cx, cy - 3.8, 1.5, 0.2, Math.PI - 0.2);
    ctx.stroke();

    ctx.restore();
  }

  // Authentic Japanese Stone Lanterns (Tōrō) with 3 Distinct Morphological Variants:
  // Variant 0: Kasuga-dōrō (Classical tall standing temple lantern with hexagonal plinth & lotus Hōju)
  // Variant 1: Yukimi-dōrō (Snow-viewing low lantern with broad umbrella Kasa & arched tripod stone legs)
  // Variant 2: Oribe-dōrō (Rustic square tea-garden lantern with Sun/Crescent fire apertures & mossy cap)
  private desenharLanternaVila(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number, seed = 0): void {
    ctx.save();
    const cx = x + sz / 2;
    const variant = seed % 3;
    const time = Date.now() / 140;
    const flicker = Math.sin(time + seed) * 0.12 + 1.0;

    if (variant === 1) {
      // -------------------------------------------------------------
      // VARIANT 1: YUKIMI-DŌRŌ (Snow-viewing Low Tripod Lantern)
      // -------------------------------------------------------------
      // Broad contact drop shadow beneath arched legs (120° light vector)
      ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
      ctx.beginPath();
      ctx.ellipse(cx + 3, y + sz - 2, 21, 6, 0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
      ctx.beginPath();
      ctx.ellipse(cx, y + sz - 2.5, 12, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Arched tripod stone legs (Mitsu-ashi)
      // Left leg
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.moveTo(cx - 10, y + sz - 2);
      ctx.quadraticCurveTo(cx - 9, y + sz - 8, cx - 6, y + sz - 13);
      ctx.lineTo(cx - 3, y + sz - 13);
      ctx.quadraticCurveTo(cx - 6, y + sz - 7, cx - 7, y + sz - 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#64748b'; // Sunlit left rim (120°)
      ctx.fillRect(cx - 10, y + sz - 6, 2, 4);

      // Right leg
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.moveTo(cx + 10, y + sz - 2);
      ctx.quadraticCurveTo(cx + 9, y + sz - 8, cx + 6, y + sz - 13);
      ctx.lineTo(cx + 3, y + sz - 13);
      ctx.quadraticCurveTo(cx + 6, y + sz - 7, cx + 7, y + sz - 2);
      ctx.closePath();
      ctx.fill();

      // Center back leg
      ctx.fillStyle = '#334155';
      ctx.fillRect(cx - 1.5, y + sz - 13, 3, 9);
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 0.9;
      ctx.strokeRect(cx - 1.5, y + sz - 13, 3, 9);

      // Ground contact stone footers and grass blades under tripod feet
      ctx.fillStyle = '#64748b';
      ctx.fillRect(cx - 10, y + sz - 2.5, 3.5, 1.8);
      ctx.fillRect(cx + 6.5, y + sz - 2.5, 3.5, 1.8);
      ctx.fillRect(cx - 2, y + sz - 3, 4, 1.5);
      ctx.fillStyle = '#15803d';
      ctx.beginPath();
      ctx.moveTo(cx - 12, y + sz - 1); ctx.lineTo(cx - 11, y + sz - 5); ctx.lineTo(cx - 10, y + sz - 1);
      ctx.moveTo(cx + 10, y + sz - 1); ctx.lineTo(cx + 11, y + sz - 5); ctx.lineTo(cx + 12, y + sz - 1);
      ctx.fill();

      // Low middle platform (Chūdai)
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(cx - 9, y + sz - 16, 18, 3.5);
      ctx.fillStyle = '#475569';
      ctx.fillRect(cx - 8.5, y + sz - 16, 17, 2.5);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(cx - 8.5, y + sz - 16, 17, 1);
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 1.0;
      ctx.strokeRect(cx - 9, y + sz - 16, 18, 3.5);

      // Radial warm candlelight pool on ground
      const lightY = y + sz - 20;
      const groundGlow = ctx.createRadialGradient(cx, y + sz - 3, 2, cx, y + sz - 3, 22);
      groundGlow.addColorStop(0, 'rgba(254, 240, 138, 0.25)');
      groundGlow.addColorStop(0.5, 'rgba(245, 158, 11, 0.08)');
      groundGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = groundGlow;
      ctx.beginPath();
      ctx.ellipse(cx, y + sz - 3, 22, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Fire chamber glow
      const glow = ctx.createRadialGradient(cx, lightY, 1, cx, lightY, 18 * flicker);
      glow.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
      glow.addColorStop(0.35, 'rgba(245, 158, 11, 0.45)');
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, lightY, 18 * flicker, 0, Math.PI * 2);
      ctx.fill();

      // Low cylindrical Fire Chamber (Hibukuro)
      ctx.fillStyle = '#fffbeb';
      ctx.fillRect(cx - 6, y + sz - 22, 12, 6);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(cx - 6, y + sz - 22, 2, 6);
      ctx.fillRect(cx + 4, y + sz - 22, 2, 6);
      ctx.fillRect(cx - 1, y + sz - 22, 2, 6);
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 1.0;
      ctx.strokeRect(cx - 6, y + sz - 22, 12, 6);

      // Wide umbrella-like Kasa roof (hallmark of Yukimi snow-viewing lantern)
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.moveTo(cx - 17, y + sz - 22);
      ctx.quadraticCurveTo(cx, y + sz - 25, cx + 17, y + sz - 22);
      ctx.lineTo(cx + 7, y + sz - 28);
      ctx.lineTo(cx - 7, y + sz - 28);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.moveTo(cx - 17, y + sz - 22);
      ctx.quadraticCurveTo(cx - 8, y + sz - 24, cx, y + sz - 22);
      ctx.lineTo(cx, y + sz - 28);
      ctx.lineTo(cx - 7, y + sz - 28);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(cx - 16, y + sz - 22);
      ctx.lineTo(cx - 6, y + sz - 27.5);
      ctx.stroke();

      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(cx - 17, y + sz - 22);
      ctx.quadraticCurveTo(cx, y + sz - 25, cx + 17, y + sz - 22);
      ctx.lineTo(cx + 7, y + sz - 28);
      ctx.lineTo(cx - 7, y + sz - 28);
      ctx.closePath();
      ctx.stroke();

      // Rounded dome finial (Hōju)
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.arc(cx, y + sz - 30, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.arc(cx - 0.8, y + sz - 30.6, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 0.8;
      ctx.stroke();

    } else if (variant === 2) {
      // -------------------------------------------------------------
      // VARIANT 2: ORIBE-DŌRŌ (Square Tea-Garden Buried-Post Lantern)
      // -------------------------------------------------------------
      // Ground contact shadow
      ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
      ctx.beginPath();
      ctx.ellipse(cx + 2.5, y + sz - 2, 14, 5, 0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
      ctx.beginPath();
      ctx.ellipse(cx, y + sz - 2.5, 8, 3, 0, 0, Math.PI * 2);
      ctx.fill();

      // Rustic square post planted directly into the soil (Ikekomi-dōrō)
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(cx - 4, y + sz - 18, 8, 16);
      ctx.fillStyle = '#475569';
      ctx.fillRect(cx - 4, y + sz - 18, 5.5, 16);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(cx - 3.8, y + sz - 18, 1.6, 16);
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 1.0;
      ctx.strokeRect(cx - 4, y + sz - 18, 8, 16);

      // Buried post soil collar & moss accumulation
      ctx.fillStyle = 'rgba(20, 10, 5, 0.55)';
      ctx.beginPath();
      ctx.ellipse(cx, y + sz - 2, 7, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4d7c0f';
      ctx.fillRect(cx - 4.5, y + sz - 4, 9, 2);
      ctx.fillStyle = '#15803d';
      ctx.beginPath();
      ctx.moveTo(cx - 6, y + sz - 1); ctx.lineTo(cx - 5, y + sz - 5); ctx.lineTo(cx - 4, y + sz - 1);
      ctx.moveTo(cx + 4, y + sz - 1); ctx.lineTo(cx + 5, y + sz - 5); ctx.lineTo(cx + 6, y + sz - 1);
      ctx.fill();

      // Carved Jizo / Saint relief silhouette on the lower post (historical Oribe hallmark)
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.arc(cx, y + sz - 9, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(cx - 1.5, y + sz - 7, 3, 4);

      // Square fire chamber (Hibukuro) with Sun aperture (circle) & Crescent moon aperture
      const lightY = y + sz - 23;
      const groundGlow = ctx.createRadialGradient(cx, y + sz - 3, 2, cx, y + sz - 3, 19);
      groundGlow.addColorStop(0, 'rgba(254, 240, 138, 0.22)');
      groundGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = groundGlow;
      ctx.beginPath();
      ctx.ellipse(cx, y + sz - 3, 19, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();

      const glow = ctx.createRadialGradient(cx, lightY, 1, cx, lightY, 15 * flicker);
      glow.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
      glow.addColorStop(0.4, 'rgba(245, 158, 11, 0.4)');
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, lightY, 15 * flicker, 0, Math.PI * 2);
      ctx.fill();

      // Stone chamber frame
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(cx - 6, y + sz - 27, 12, 9);
      ctx.fillStyle = '#334155';
      ctx.fillRect(cx - 5.5, y + sz - 26.5, 11, 8);

      // Glowing circular Sun aperture
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(cx - 1.5, y + sz - 22.5, 2.5, 0, Math.PI * 2);
      ctx.fill();

      // Glowing crescent moon cutout on right flank
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(cx + 3, y + sz - 22.5, 2.2, 0.5, Math.PI * 1.5);
      ctx.fill();

      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 1.0;
      ctx.strokeRect(cx - 6, y + sz - 27, 12, 9);

      // Square hip roof (Kasa) with curved corners
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.moveTo(cx - 11, y + sz - 27);
      ctx.lineTo(cx + 11, y + sz - 27);
      ctx.lineTo(cx + 5, y + sz - 33);
      ctx.lineTo(cx - 5, y + sz - 33);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.moveTo(cx - 11, y + sz - 27);
      ctx.lineTo(cx, y + sz - 27);
      ctx.lineTo(cx, y + sz - 33);
      ctx.lineTo(cx - 5, y + sz - 33);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(cx - 10, y + sz - 27);
      ctx.lineTo(cx - 4.5, y + sz - 32.5);
      ctx.stroke();

      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(cx - 11, y + sz - 27);
      ctx.lineTo(cx + 11, y + sz - 27);
      ctx.lineTo(cx + 5, y + sz - 33);
      ctx.lineTo(cx - 5, y + sz - 33);
      ctx.closePath();
      ctx.stroke();

      // Velvet moss patch on roof
      ctx.fillStyle = '#84cc16';
      ctx.beginPath();
      ctx.arc(cx - 2.5, y + sz - 30, 2.5, 0, Math.PI * 2);
      ctx.fill();

      // Square pyramid finial
      ctx.fillStyle = '#334155';
      ctx.fillRect(cx - 2, y + sz - 35, 4, 2.5);
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 0.8;
      ctx.strokeRect(cx - 2, y + sz - 35, 4, 2.5);

    } else {
      // -------------------------------------------------------------
      // VARIANT 0: KASUGA-DŌRŌ (Classical Tall Temple Lantern)
      // -------------------------------------------------------------
      // Contact drop shadow offset towards bottom-right (120° light vector)
      ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
      ctx.beginPath();
      ctx.ellipse(cx + 3, y + sz - 2, 17, 5.5, 0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
      ctx.beginPath();
      ctx.ellipse(cx, y + sz - 3, 9, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();

      // Hexagonal stone base (Kiso) with carved lotus relief and tonal contours
      ctx.fillStyle = '#0f172a'; // Shaded right facet
      ctx.fillRect(cx - 9, y + sz - 9, 18, 7);
      ctx.fillStyle = '#334155'; // Front midtone
      ctx.fillRect(cx - 7, y + sz - 9, 12, 7);
      ctx.fillStyle = '#64748b'; // Sunlit left facet (120°)
      ctx.fillRect(cx - 9, y + sz - 8.5, 5, 6);
      ctx.fillStyle = '#94a3b8'; // Top bevel highlight
      ctx.fillRect(cx - 8, y + sz - 9, 15, 1.2);
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 1.0;
      ctx.strokeRect(cx - 9, y + sz - 9, 18, 7);

      // Base ground contact: pebble bed & grass fringe
      ctx.fillStyle = '#475569';
      ctx.fillRect(cx - 11, y + sz - 3, 3, 2);
      ctx.fillRect(cx + 8, y + sz - 3, 3, 2);
      ctx.fillStyle = '#15803d';
      ctx.beginPath();
      ctx.moveTo(cx - 11, y + sz - 1); ctx.lineTo(cx - 10, y + sz - 5); ctx.lineTo(cx - 9, y + sz - 1);
      ctx.moveTo(cx + 9, y + sz - 1); ctx.lineTo(cx + 10, y + sz - 5); ctx.lineTo(cx + 11, y + sz - 1);
      ctx.fill();

      // Carved stone pillar (Sao) with central carved band (chūtai)
      ctx.fillStyle = '#1e293b'; // Shaded right
      ctx.fillRect(cx - 3.5, y + sz - 21, 7, 12);
      ctx.fillStyle = '#475569'; // Midtone
      ctx.fillRect(cx - 3.5, y + sz - 21, 4.5, 12);
      ctx.fillStyle = '#94a3b8'; // Sunlit left edge (120°)
      ctx.fillRect(cx - 3.5, y + sz - 21, 1.5, 12);
      // Central ring relief on pillar
      ctx.fillStyle = '#64748b';
      ctx.fillRect(cx - 4, y + sz - 16, 8, 2);
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 1.0;
      ctx.strokeRect(cx - 3.5, y + sz - 21, 7, 12);

      // Middle platform (Chūdai) with under-ledge shadow
      ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
      ctx.fillRect(cx - 7, y + sz - 20, 14, 2);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(cx - 9, y + sz - 23, 18, 3);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(cx - 8, y + sz - 23, 16, 1);
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 1.0;
      ctx.strokeRect(cx - 9, y + sz - 23, 18, 3);

      // Warm radial candlelight bloom with soft ground wash
      const lightY = y + sz - 27;

      // Ground light pool
      const groundGlow = ctx.createRadialGradient(cx, y + sz - 3, 2, cx, y + sz - 3, 20);
      groundGlow.addColorStop(0, 'rgba(254, 240, 138, 0.22)');
      groundGlow.addColorStop(0.5, 'rgba(245, 158, 11, 0.08)');
      groundGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = groundGlow;
      ctx.beginPath();
      ctx.ellipse(cx, y + sz - 3, 20, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      // Fire chamber light bloom
      const glow = ctx.createRadialGradient(cx, lightY, 1, cx, lightY, 17 * flicker);
      glow.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
      glow.addColorStop(0.35, 'rgba(245, 158, 11, 0.45)');
      glow.addColorStop(0.7, 'rgba(217, 119, 6, 0.12)');
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, lightY, 17 * flicker, 0, Math.PI * 2);
      ctx.fill();

      // Fire chamber (Hibukuro) with carved lattice and washi paper backlight
      ctx.fillStyle = '#fffbeb';
      ctx.fillRect(cx - 5, y + sz - 30, 10, 7);
      // Dark timber lattice bars (Kumiko)
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(cx - 5, y + sz - 30, 2, 7);
      ctx.fillRect(cx + 3, y + sz - 30, 2, 7);
      ctx.fillRect(cx - 1, y + sz - 30, 2, 7);
      ctx.fillRect(cx - 5, y + sz - 27, 10, 1.2);
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 1.0;
      ctx.strokeRect(cx - 5, y + sz - 30, 10, 7);

      // Flared stone roof (Kasa) with upturned corner ridges (Warabite)
      ctx.fillStyle = 'rgba(15, 23, 42, 0.45)'; // Under-roof shadow
      ctx.fillRect(cx - 7, y + sz - 30, 14, 2);

      ctx.fillStyle = '#0f172a'; // Shaded roof body
      ctx.beginPath();
      ctx.moveTo(cx - 13, y + sz - 30);
      ctx.quadraticCurveTo(cx, y + sz - 32, cx + 13, y + sz - 30);
      ctx.lineTo(cx + 8, y + sz - 36);
      ctx.lineTo(cx - 8, y + sz - 36);
      ctx.closePath();
      ctx.fill();

      // Sunlit left roof slope (120°)
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.moveTo(cx - 13, y + sz - 30);
      ctx.quadraticCurveTo(cx - 6, y + sz - 31, cx, y + sz - 30);
      ctx.lineTo(cx, y + sz - 36);
      ctx.lineTo(cx - 8, y + sz - 36);
      ctx.closePath();
      ctx.fill();

      // Specular ridge edge
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(cx - 12, y + sz - 30);
      ctx.lineTo(cx - 7, y + sz - 35);
      ctx.stroke();

      // Tonal outline for the roof
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(cx - 13, y + sz - 30);
      ctx.quadraticCurveTo(cx, y + sz - 32, cx + 13, y + sz - 30);
      ctx.lineTo(cx + 8, y + sz - 36);
      ctx.lineTo(cx - 8, y + sz - 36);
      ctx.closePath();
      ctx.stroke();

      // Roof moss patch
      ctx.fillStyle = '#84cc16';
      ctx.beginPath();
      ctx.ellipse(cx - 2, y + sz - 34, 3, 1.2, 0, 0, Math.PI * 2);
      ctx.fill();

      // Jewel finial (Hōju / Sacred Pearl) with sharp specular glint
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(cx, y + sz - 38, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.arc(cx - 0.8, y + sz - 38.8, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#cbd5e1'; // Specular glint
      ctx.beginPath();
      ctx.arc(cx - 1.2, y + sz - 39.2, 1.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }

    ctx.restore();
  }

  // Authentic Japanese Village Well (Ido) with Kirizuma Kawara Roof & Cyclopean Soseki Masonry
  private desenharPoco(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number): void {
    ctx.save();
    const cx = x + sz / 2;

    // 1. Broad ground contact shadow offset down-right towards 120° light vector
    ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
    ctx.beginPath();
    ctx.ellipse(cx + 4, y + sz - 2, 22, 7, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.48)';
    ctx.beginPath();
    ctx.ellipse(cx + 1, y + sz - 3, 15, 4.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Soseki foundation stones & river pebble apron anchoring well into turf
    ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
    ctx.beginPath();
    ctx.ellipse(cx, y + sz - 2, sz * 0.44, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Soseki footing stones under upright posts
    ctx.fillStyle = '#334155';
    ctx.fillRect(x + 7, y + sz - 5, 8, 4);
    ctx.fillRect(x + sz - 15, y + sz - 5, 8, 4);
    ctx.fillStyle = '#64748b'; // Top bevel highlight (120°)
    ctx.fillRect(x + 7, y + sz - 5, 8, 1.2);
    ctx.fillRect(x + sz - 15, y + sz - 5, 8, 1.2);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 0.8;
    ctx.strokeRect(x + 7, y + sz - 5, 8, 4);
    ctx.strokeRect(x + sz - 15, y + sz - 5, 8, 4);

    // River pebbles & grass blade tufts
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.ellipse(x + 5, y + sz - 2, 3, 1.8, 0.2, 0, Math.PI * 2);
    ctx.ellipse(x + sz - 5, y + sz - 2.5, 3.2, 1.9, -0.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#15803d';
    ctx.beginPath();
    ctx.moveTo(x + 4, y + sz - 1); ctx.lineTo(x + 5, y + sz - 5.5); ctx.lineTo(x + 6.5, y + sz - 1);
    ctx.moveTo(x + sz - 7, y + sz - 1); ctx.lineTo(x + sz - 5.5, y + sz - 6); ctx.lineTo(x + sz - 4, y + sz - 1);
    ctx.fill();

    // 2. Cyclopean Dressed Riverstone Well Curb (Ido-gawara)
    ctx.fillStyle = '#0f172a'; // Deep base shadow
    ctx.fillRect(x + 10, y + sz - 16, sz - 20, 15);
    ctx.fillStyle = '#334155'; // Midtone stone
    ctx.fillRect(x + 10.5, y + sz - 15.5, sz - 21, 14);

    // Masonry courses with chiseled facets & mortar
    const drawWellStone = (sx: number, sy: number, sw: number, sh: number, isLit: boolean) => {
      ctx.fillStyle = isLit ? '#64748b' : '#475569';
      ctx.fillRect(sx, sy, sw, sh);
      ctx.fillStyle = '#94a3b8'; // Sunlit top-left corner
      ctx.fillRect(sx, sy, sw * 0.45, 1.2);
      ctx.fillRect(sx, sy, 1.2, sh * 0.5);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 0.8;
      ctx.strokeRect(sx, sy, sw, sh);
    };

    // Row 1 (top course)
    drawWellStone(x + 11, y + sz - 15, 8, 4.5, true);
    drawWellStone(x + 19, y + sz - 15, 10, 4.5, true);
    drawWellStone(x + 29, y + sz - 15, 8, 4.5, false);

    // Row 2 (middle course)
    drawWellStone(x + 11, y + sz - 10.5, 11, 4.5, true);
    drawWellStone(x + 22, y + sz - 10.5, 9, 4.5, false);
    drawWellStone(x + 31, y + sz - 10.5, 6, 4.5, false);

    // Row 3 (bottom course)
    drawWellStone(x + 11, y + sz - 6, 7, 4.5, true);
    drawWellStone(x + 18, y + sz - 6, 12, 4.5, false);
    drawWellStone(x + 30, y + sz - 6, 7, 4.5, false);

    // Creeping moss in mortar joints
    ctx.fillStyle = '#4d7c0f';
    ctx.fillRect(x + 11, y + sz - 7, 4, 1.8);
    ctx.fillRect(x + 28, y + sz - 11, 3.5, 1.6);
    ctx.fillRect(x + 18, y + sz - 15, 3, 1.2);

    // Well opening rim & deep water reflection with dynamic water shimmer & ripples
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x + 12, y + sz - 16, sz - 24, 2);
    ctx.fillStyle = '#0369a1'; // Deep azure water reservoir
    ctx.fillRect(x + 14, y + sz - 15.5, sz - 28, 1.6);
    
    // Animated water shimmer ripples
    const wellTime = Date.now() / 700;
    const ripplePulse = (Math.sin(wellTime * 2.2) + 1) * 0.5;
    ctx.fillStyle = 'rgba(56, 189, 248, 0.75)'; // Water shimmer glint
    ctx.fillRect(x + 15 + ripplePulse * 3, y + sz - 15.3, 3.5, 1.1);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)'; // Specular water highlight
    ctx.fillRect(x + 22 - ripplePulse * 2, y + sz - 15.1, 2, 0.8);

    // Tonal well curb contour
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 1.1;
    ctx.strokeRect(x + 10, y + sz - 16, sz - 20, 15);

    // Resting Cedar Bucket (Oke) & Bamboo Water Ladle (Hishaku) on well curb (right side)
    ctx.fillStyle = '#1c0f09'; // Bucket contact shadow
    ctx.fillRect(x + sz - 18, y + sz - 21, 6.5, 5.5);
    ctx.fillStyle = '#78350f'; // Cedar body
    ctx.fillRect(x + sz - 17.5, y + sz - 20.5, 5.5, 5);
    ctx.fillStyle = '#b45309'; // Sunlit left edge (120°)
    ctx.fillRect(x + sz - 17.5, y + sz - 20.5, 1.5, 5);
    // Polished copper hoops around bucket
    ctx.fillStyle = '#d97706';
    ctx.fillRect(x + sz - 17.5, y + sz - 19.5, 5.5, 0.9);
    ctx.fillRect(x + sz - 17.5, y + sz - 16.5, 5.5, 0.9);
    // Water surface inside resting bucket
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(x + sz - 17, y + sz - 20.5, 4.5, 1.0);
    // Bamboo Ladle (Hishaku) resting diagonally
    ctx.strokeStyle = '#ca8a04'; // Long bamboo handle
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(x + sz - 21, y + sz - 22);
    ctx.lineTo(x + sz - 13, y + sz - 18);
    ctx.stroke();
    // Ladle cup
    ctx.fillStyle = '#a16207';
    ctx.beginPath();
    ctx.arc(x + sz - 13.5, y + sz - 18.5, 1.4, 0, Math.PI * 2);
    ctx.fill();

    // 3. Heavy Hinoki Upright Timber Posts with Mortise Joints & Black Kanagu Iron Collars
    ctx.fillStyle = '#1c0f09'; // Shadow side right
    ctx.fillRect(x + 9, y + sz - 46, 4.5, 42);
    ctx.fillRect(x + sz - 13.5, y + sz - 46, 4.5, 42);
    ctx.fillStyle = '#78350f'; // Midtone cedar
    ctx.fillRect(x + 9, y + sz - 46, 3, 42);
    ctx.fillRect(x + sz - 13.5, y + sz - 46, 3, 42);
    ctx.fillStyle = '#b45309'; // Sunlit left edge (120°)
    ctx.fillRect(x + 9, y + sz - 46, 1.2, 42);
    ctx.fillRect(x + sz - 13.5, y + sz - 46, 1.2, 42);

    // Creeping Ivy Vines climbing up left timber post
    ctx.fillStyle = '#15803d'; // Deep ivy green
    ctx.beginPath();
    ctx.ellipse(x + 8.5, y + sz - 14, 2.2, 1.4, 0.4, 0, Math.PI * 2);
    ctx.ellipse(x + 11.5, y + sz - 19, 2.0, 1.3, -0.3, 0, Math.PI * 2);
    ctx.ellipse(x + 8.8, y + sz - 24, 2.3, 1.5, 0.5, 0, Math.PI * 2);
    ctx.ellipse(x + 12, y + sz - 29, 1.9, 1.2, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4ade80'; // Sunlit ivy leaf highlights
    ctx.beginPath();
    ctx.ellipse(x + 8.2, y + sz - 14.5, 1.2, 0.8, 0.4, 0, Math.PI * 2);
    ctx.ellipse(x + 11.2, y + sz - 19.5, 1.0, 0.7, -0.3, 0, Math.PI * 2);
    ctx.ellipse(x + 8.5, y + sz - 24.5, 1.2, 0.8, 0.5, 0, Math.PI * 2);
    ctx.ellipse(x + 11.8, y + sz - 29.5, 1.0, 0.6, -0.4, 0, Math.PI * 2);
    ctx.fill();

    // Black Kanagu iron protective sleeves at post base
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x + 8.5, y + sz - 9, 5.5, 6);
    ctx.fillRect(x + sz - 14, y + sz - 9, 5.5, 6);
    ctx.fillStyle = '#facc15'; // Brass pin
    ctx.fillRect(x + 10.5, y + sz - 6, 1.5, 1.5);
    ctx.fillRect(x + sz - 12, y + sz - 6, 1.5, 1.5);

    // Tonal post outlines
    ctx.strokeStyle = '#0f0805';
    ctx.lineWidth = 1.0;
    ctx.strokeRect(x + 9, y + sz - 46, 4.5, 42);
    ctx.strokeRect(x + sz - 13.5, y + sz - 46, 4.5, 42);

    // Timber crossbeam connecting posts
    ctx.fillStyle = '#1c0f09';
    ctx.fillRect(x + 9, y + sz - 44, sz - 18, 4);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(x + 9, y + sz - 44, sz - 18, 2.5);
    ctx.fillStyle = '#b45309';
    ctx.fillRect(x + 9, y + sz - 44, sz - 18, 1);
    ctx.strokeStyle = '#0f0805';
    ctx.lineWidth = 0.9;
    ctx.strokeRect(x + 9, y + sz - 44, sz - 18, 4);

    // 4. Hand-Turned Hinoki Windlass Axle, Coiled Hemp Rope & Cedar Well Bucket (Oke)
    ctx.fillStyle = '#92400e';
    ctx.fillRect(cx - 6, y + sz - 38, 12, 4.5);
    // Coiled rope wraps
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 1.0;
    for (let r = cx - 5; r <= cx + 5; r += 2) {
      ctx.beginPath();
      ctx.moveTo(r, y + sz - 38);
      ctx.lineTo(r, y + sz - 33.5);
      ctx.stroke();
    }
    // Windlass turning handle on right
    ctx.fillStyle = '#451a03';
    ctx.fillRect(x + sz - 9, y + sz - 37, 4, 2);
    ctx.fillRect(x + sz - 6, y + sz - 41, 2, 7);
    ctx.fillStyle = '#facc15'; // Brass handle knob
    ctx.beginPath();
    ctx.arc(x + sz - 5, y + sz - 41, 1.5, 0, Math.PI * 2);
    ctx.fill();

    // Suspended hemp rope
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(cx, y + sz - 34);
    ctx.lineTo(cx, y + sz - 26);
    ctx.stroke();

    // Cedar bucket (Oke) with iron hoops & water inside
    ctx.fillStyle = '#451a03'; // Bucket shadow
    ctx.fillRect(cx - 4, y + sz - 26, 8, 7);
    ctx.fillStyle = '#78350f'; // Midtone cedar
    ctx.fillRect(cx - 4, y + sz - 26, 5.5, 7);
    ctx.fillStyle = '#b45309'; // Sunlit left edge (120°)
    ctx.fillRect(cx - 4, y + sz - 26, 1.4, 7);
    // Black iron hoops
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(cx - 4, y + sz - 25, 8, 1.2);
    ctx.fillRect(cx - 4, y + sz - 21, 8, 1.2);
    // Water reflection inside bucket
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(cx - 3, y + sz - 26, 6, 1.5);
    ctx.strokeStyle = '#0f0805';
    ctx.lineWidth = 0.8;
    ctx.strokeRect(cx - 4, y + sz - 26, 8, 7);

    // 5. Authentic Kirizuma Gable Roof in Slate Kawara Tiles
    // Deep under-eave drop shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.48)';
    ctx.fillRect(x + 4, y + sz - 44, sz - 8, 3.5);

    // Under-eave double rafter teeth (Taruki)
    ctx.fillStyle = '#78350f';
    for (let tx = x + 6; tx <= x + sz - 8; tx += 4) {
      ctx.fillRect(tx, y + sz - 44.5, 2, 2.5);
    }

    // Gable triangular roof pediment (Tsuma-kabe)
    ctx.fillStyle = '#1c0f09';
    ctx.beginPath();
    ctx.moveTo(cx, y + sz - 57);
    ctx.lineTo(x + 4, y + sz - 44);
    ctx.lineTo(x + sz - 4, y + sz - 44);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e2e8f0'; // White shikkui plaster triangular infill
    ctx.beginPath();
    ctx.moveTo(cx, y + sz - 55);
    ctx.lineTo(x + 7, y + sz - 44.5);
    ctx.lineTo(x + sz - 7, y + sz - 44.5);
    ctx.closePath();
    ctx.fill();
    // Dark timber cross-truss inside gable
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(cx, y + sz - 55);
    ctx.lineTo(cx, y + sz - 44.5);
    ctx.stroke();

    // Main Slate Kawara Gable Roof Slopes
    // Shaded right roof slope
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.moveTo(cx, y + sz - 57);
    ctx.lineTo(x + sz - 4, y + sz - 44);
    ctx.lineTo(cx, y + sz - 44);
    ctx.closePath();
    ctx.fill();

    // Sunlit left roof slope (120° light vector)
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(cx, y + sz - 57);
    ctx.lineTo(x + 4, y + sz - 44);
    ctx.lineTo(cx, y + sz - 44);
    ctx.closePath();
    ctx.fill();

    // Fluted cylindrical tile corrugations (Hongawara lines)
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(cx - 2, y + sz - 56); ctx.lineTo(x + 8, y + sz - 44);
    ctx.moveTo(cx - 5, y + sz - 54); ctx.lineTo(x + 13, y + sz - 44);
    ctx.moveTo(cx - 8, y + sz - 51); ctx.lineTo(x + 19, y + sz - 44);
    ctx.stroke();

    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(cx + 2, y + sz - 56); ctx.lineTo(x + sz - 8, y + sz - 44);
    ctx.moveTo(cx + 5, y + sz - 54); ctx.lineTo(x + sz - 13, y + sz - 44);
    ctx.moveTo(cx + 8, y + sz - 51); ctx.lineTo(x + sz - 19, y + sz - 44);
    ctx.stroke();

    // Eave fascia board (Hafu) with golden Oni-gawara crests at ends
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(x + 4, y + sz - 44);
    ctx.lineTo(x + sz - 4, y + sz - 44);
    ctx.stroke();

    // Oni-gawara decorative end tiles at gable apex & eave corners
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(cx, y + sz - 57, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(cx - 0.5, y + sz - 57.5, 1.0, 0, Math.PI * 2);
    ctx.fill();

    // Tonal roof contour
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(cx, y + sz - 57);
    ctx.lineTo(x + 4, y + sz - 44);
    ctx.lineTo(x + sz - 4, y + sz - 44);
    ctx.closePath();
    ctx.stroke();

    ctx.restore();
  }

  // Traditional Japanese Minka House (民家) with Irimoya Kawara Roofs, Shikkui Plaster & Soseki Foundation
  // Seed Variants:
  // Variant 0: Minka Residence (Irimoya Roof, Shikkui Plaster, Shin-kabe Framing, Koushi-do Lattice Sliding Door)
  // Variant 1: Tea House / Dojo Annex (Engawa Veranda Deck, Indigo Noren Curtain, Marumado Moon Window & Chochin Lantern)
  // Variant 2: Kura Storehouse / Atelier (Namako-kabe Grid Pattern, Cedar Storm Shutters & Gold Clan Crest Plaque)
  private desenharCasaMinka(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number, seed = 0): void {
    ctx.save();
    const cx = x + sz / 2;
    const variant = seed % 3;
    const time = Date.now() / 1000;

    // Building footprint: width 58px, height 50px
    const hw = 29; // Half-width
    const bx = cx - hw;
    const by = y + sz - 50;

    // 1. Broad Directional Ground Contact Shadow (offset down-right towards 120° light vector)
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.beginPath();
    ctx.ellipse(cx + 4, y + sz - 2, hw + 7, 7.5, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.beginPath();
    ctx.ellipse(cx + 1, y + sz - 3, hw + 2, 4.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // River gravel bed & creeping turf apron anchoring the foundation
    ctx.fillStyle = 'rgba(15, 23, 42, 0.38)';
    ctx.beginPath();
    ctx.ellipse(cx, y + sz - 2, hw + 5, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Ground stones (Soseki) and grass tufts along the foundation base
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.ellipse(bx + 4, y + sz - 2.5, 3.5, 2, 0.2, 0, Math.PI * 2);
    ctx.ellipse(bx + 22, y + sz - 2, 4, 2.2, -0.1, 0, Math.PI * 2);
    ctx.ellipse(bx + 40, y + sz - 2.2, 3.8, 2, 0.15, 0, Math.PI * 2);
    ctx.ellipse(bx + 54, y + sz - 2.5, 3.5, 2, -0.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#15803d';
    ctx.beginPath();
    ctx.moveTo(bx + 2, y + sz - 1); ctx.lineTo(bx + 3.5, y + sz - 6); ctx.lineTo(bx + 5, y + sz - 1);
    ctx.moveTo(bx + 19, y + sz - 1); ctx.lineTo(bx + 20.5, y + sz - 5.5); ctx.lineTo(bx + 22, y + sz - 1);
    ctx.moveTo(bx + 51, y + sz - 1); ctx.lineTo(bx + 52.5, y + sz - 6); ctx.lineTo(bx + 54, y + sz - 1);
    ctx.fill();
    ctx.fillStyle = '#22c55e'; // Highlighted blade tips
    ctx.fillRect(bx + 3.5, y + sz - 6, 1, 1);
    ctx.fillRect(bx + 52.5, y + sz - 6, 1, 1);

    // 2. Continuous Granite Foundation Footing (Dodai / Soseki plinth)
    ctx.fillStyle = '#0f172a'; // Base shadow
    ctx.fillRect(bx + 2, y + sz - 8, hw * 2 - 4, 6);
    ctx.fillStyle = '#334155'; // Midtone granite
    ctx.fillRect(bx + 2.5, y + sz - 7.5, hw * 2 - 5, 5);
    ctx.fillStyle = '#64748b'; // Sunlit top facet (120°)
    ctx.fillRect(bx + 2, y + sz - 8, hw * 2 - 4, 1.4);
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 1.0;
    ctx.strokeRect(bx + 2, y + sz - 8, hw * 2 - 4, 6);

    // Dressed stone joint notches along foundation
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(bx + 16, y + sz - 8, 1, 6);
    ctx.fillRect(bx + 32, y + sz - 8, 1, 6);
    ctx.fillRect(bx + 46, y + sz - 8, 1, 6);

    // 3. Facade Walls & Architectural Elements According to Variant
    const wallTop = by + 18;
    const wallH = (y + sz - 8) - wallTop;

    if (variant === 0) {
      // -------------------------------------------------------------
      // VARIANT 0: CLASSICAL MINKA RESIDENCE
      // -------------------------------------------------------------
      // Shikkui white lime plaster walls with dark cedar Shin-kabe framing
      ctx.fillStyle = '#0f172a'; // Shadow core
      ctx.fillRect(bx + 4, wallTop, hw * 2 - 8, wallH);
      ctx.fillStyle = '#f8fafc'; // Shikkui pure white plaster
      ctx.fillRect(bx + 5, wallTop + 0.5, hw * 2 - 10, wallH - 0.5);

      // Dark Hinoki Cedar Shin-kabe exposed framing timbers with mortise joinery & moss patina
      const drawTimber = (tx: number, ty: number, tw: number, th: number) => {
        ctx.fillStyle = '#1c0f09'; // Shadow
        ctx.fillRect(tx, ty, tw, th);
        ctx.fillStyle = '#78350f'; // Midtone
        ctx.fillRect(tx, ty, tw * 0.7, th);
        ctx.fillStyle = '#b45309'; // Left sunlit highlight
        ctx.fillRect(tx, ty, Math.min(tw, 1.2), th);

        // Fine longitudinal woodgrain fiber
        if (th > 8) {
          ctx.fillStyle = 'rgba(45, 18, 5, 0.4)';
          ctx.fillRect(tx + 1, ty + 2, 0.8, th - 4);
          // Subtle mortise joint moss patina where vertical timber meets the stone foundation
          ctx.fillStyle = 'rgba(20, 83, 45, 0.65)';
          ctx.fillRect(tx - 0.5, ty + th - 2.5, tw + 1, 2.5);
          ctx.fillStyle = 'rgba(74, 222, 128, 0.35)';
          ctx.fillRect(tx, ty + th - 2.5, tw * 0.5, 1);
        }

        ctx.strokeStyle = '#0f0805';
        ctx.lineWidth = 0.8;
        ctx.strokeRect(tx, ty, tw, th);
      };

      // Corner posts and lintels
      drawTimber(bx + 4, wallTop, 3.5, wallH);
      drawTimber(bx + hw * 2 - 7.5, wallTop, 3.5, wallH);
      drawTimber(bx + 4, wallTop, hw * 2 - 8, 3.5); // Upper horizontal lintel
      drawTimber(bx + 4, y + sz - 10, hw * 2 - 8, 2.5); // Sill timber

      // Intermediate posts
      drawTimber(bx + 20, wallTop, 3, wallH);
      drawTimber(bx + 38, wallTop, 3, wallH);

      // Left Bay: Traditional Renji-mado Lattice Window with warm interior paper glow
      ctx.fillStyle = 'rgba(254, 240, 138, 0.45)';
      ctx.fillRect(bx + 8, wallTop + 5, 11, 12);
      ctx.fillStyle = '#fef08a'; // Inner shoji glow
      ctx.fillRect(bx + 9, wallTop + 6, 9, 10);
      // Window frame & fine lattice bars
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 1.0;
      ctx.strokeRect(bx + 8, wallTop + 5, 11, 12);
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(bx + 11.5, wallTop + 5); ctx.lineTo(bx + 11.5, wallTop + 17);
      ctx.moveTo(bx + 15.5, wallTop + 5); ctx.lineTo(bx + 15.5, wallTop + 17);
      ctx.moveTo(bx + 8, wallTop + 11); ctx.lineTo(bx + 19, wallTop + 11);
      ctx.stroke();

      // Center Bay: Koushi-do Sliding Wood Lattice Entry Door
      ctx.fillStyle = '#291811';
      ctx.fillRect(bx + 24, wallTop + 4, 13, wallH - 4);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(bx + 24.5, wallTop + 4.5, 12, wallH - 5);
      // Slats on sliding door
      ctx.fillStyle = '#451a03';
      for (let sl = bx + 26; sl <= bx + 35; sl += 2.2) {
        ctx.fillRect(sl, wallTop + 5, 1.2, wallH - 6);
      }
      // Black iron sliding pull latch
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(bx + 33, wallTop + 12, 1.8, 3);
      ctx.strokeStyle = '#0f0805';
      ctx.lineWidth = 0.9;
      ctx.strokeRect(bx + 24, wallTop + 4, 13, wallH - 4);

      // Right Bay: Cedar Rain Shutters (Amado) in storage case (Tobukuro)
      ctx.fillStyle = '#451a03';
      ctx.fillRect(bx + 42, wallTop + 4, 12, wallH - 4);
      ctx.fillStyle = '#92400e';
      ctx.fillRect(bx + 42.5, wallTop + 4.5, 11, wallH - 5);
      ctx.strokeStyle = '#291811';
      ctx.lineWidth = 0.7;
      for (let py = wallTop + 7; py < y + sz - 11; py += 3.5) {
        ctx.beginPath();
        ctx.moveTo(bx + 43, py);
        ctx.lineTo(bx + 53, py);
        ctx.stroke();
      }

    } else if (variant === 1) {
      // -------------------------------------------------------------
      // VARIANT 1: TEA HOUSE / DOJO ANNEX (Engawa Veranda, Noren, Moon Window)
      // -------------------------------------------------------------
      // Warm cedar planking on upper facade
      ctx.fillStyle = '#1c0f09';
      ctx.fillRect(bx + 4, wallTop, hw * 2 - 8, wallH);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(bx + 5, wallTop + 0.5, hw * 2 - 10, wallH - 0.5);

      // Exposed structural timber posts with sunlit edge & joint moss patina
      ctx.fillStyle = '#451a03';
      ctx.fillRect(bx + 4, wallTop, 3.5, wallH);
      ctx.fillRect(bx + hw * 2 - 7.5, wallTop, 3.5, wallH);
      ctx.fillRect(bx + 4, wallTop, hw * 2 - 8, 3);
      ctx.fillRect(bx + 22, wallTop, 3, wallH);
      // Sunlit cedar edge
      ctx.fillStyle = '#b45309';
      ctx.fillRect(bx + 4, wallTop, 1, wallH);
      ctx.fillRect(bx + 22, wallTop, 1, wallH);
      // Joint moss patina at base
      ctx.fillStyle = 'rgba(20, 83, 45, 0.65)';
      ctx.fillRect(bx + 3.5, wallTop + wallH - 2.5, 4.5, 2.5);
      ctx.fillRect(bx + hw * 2 - 8, wallTop + wallH - 2.5, 4.5, 2.5);
      ctx.fillRect(bx + 21.5, wallTop + wallH - 2.5, 4, 2.5);
      ctx.fillStyle = 'rgba(74, 222, 128, 0.35)';
      ctx.fillRect(bx + 4, wallTop + wallH - 2.5, 2, 1);
      ctx.fillRect(bx + 22, wallTop + wallH - 2.5, 1.8, 1);

      // Circular Marumado Moon Window on left wall with bamboo cross-grille
      const mwx = bx + 13;
      const mwy = wallTop + 10;
      ctx.fillStyle = 'rgba(254, 240, 138, 0.45)';
      ctx.beginPath();
      ctx.arc(mwx, mwy, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(mwx, mwy, 5.5, 0, Math.PI * 2);
      ctx.fill();
      // Round timber frame
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(mwx, mwy, 6.5, 0, Math.PI * 2);
      ctx.stroke();
      // Bamboo crossbars
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(mwx - 5.5, mwy); ctx.lineTo(mwx + 5.5, mwy);
      ctx.moveTo(mwx, mwy - 5.5); ctx.lineTo(mwx, mwy + 5.5);
      ctx.stroke();

      // Center/Right Bay: Open Entrance with Indigo Dyed Split Noren Curtain
      ctx.fillStyle = '#0f172a'; // Deep interior shadow
      ctx.fillRect(bx + 26, wallTop + 3, 26, wallH - 3);

      // Indigo blue Noren split curtains hanging in doorway
      const drawNorenPanel = (nx: number, nw: number, crest: string) => {
        ctx.fillStyle = '#1e3a8a'; // Deep indigo
        ctx.fillRect(nx, wallTop + 3, nw, 11);
        ctx.fillStyle = '#2563eb'; // Sunlit fold
        ctx.fillRect(nx, wallTop + 3, nw * 0.4, 11);
        ctx.strokeStyle = '#172554';
        ctx.lineWidth = 0.7;
        ctx.strokeRect(nx, wallTop + 3, nw, 11);
        // White family crest (Mon) circle on curtain
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(nx + nw / 2, wallTop + 8, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1e3a8a';
        ctx.fillRect(nx + nw / 2 - 0.7, wallTop + 7.3, 1.4, 1.4);
      };
      drawNorenPanel(bx + 27, 8, 'circle');
      drawNorenPanel(bx + 36, 8, 'circle');
      drawNorenPanel(bx + 45, 6.5, 'circle');

      // Raised Engawa Veranda Deck Planks at the bottom
      ctx.fillStyle = '#451a03';
      ctx.fillRect(bx + 4, y + sz - 12, hw * 2 - 8, 4);
      ctx.fillStyle = '#92400e';
      ctx.fillRect(bx + 4, y + sz - 12, hw * 2 - 8, 1.5);
      // Floor plank joints
      ctx.strokeStyle = '#291811';
      ctx.lineWidth = 0.7;
      for (let px = bx + 9; px < bx + hw * 2 - 8; px += 5) {
        ctx.beginPath();
        ctx.moveTo(px, y + sz - 12);
        ctx.lineTo(px, y + sz - 8);
        ctx.stroke();
      }

      // Kutsunugi-ishi (Entrance Shoe Removal Stone) & pair of wooden Geta clogs
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.ellipse(bx + 35, y + sz - 5, 6, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(bx + 32, y + sz - 6, 5, 0.8);
      // Pair of tiny cedar Geta clogs with red thongs
      ctx.fillStyle = '#b45309';
      ctx.fillRect(bx + 33, y + sz - 6, 1.6, 2.8);
      ctx.fillRect(bx + 36, y + sz - 6, 1.6, 2.8);
      ctx.fillStyle = '#dc2626'; // Red hanao cords
      ctx.fillRect(bx + 33.2, y + sz - 5.5, 1.2, 0.8);
      ctx.fillRect(bx + 36.2, y + sz - 5.5, 1.2, 0.8);

      // Swaying hanging Chochin lantern at right eave corner
      const sway = Math.sin(time * 2.2 + cx * 0.1) * 1.5;
      const lx = bx + hw * 2 - 5 + sway;
      const ly = wallTop + 6;
      // Cord
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(bx + hw * 2 - 5, wallTop);
      ctx.lineTo(lx, ly);
      ctx.stroke();
      // Glow aura
      const chGlow = ctx.createRadialGradient(lx, ly + 4, 1, lx, ly + 4, 12);
      chGlow.addColorStop(0, 'rgba(254, 240, 138, 0.65)');
      chGlow.addColorStop(0.5, 'rgba(245, 158, 11, 0.25)');
      chGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = chGlow;
      ctx.beginPath();
      ctx.arc(lx, ly + 4, 12, 0, Math.PI * 2);
      ctx.fill();
      // Lantern body
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.ellipse(lx, ly + 4, 3.5, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a'; // Center candle glow
      ctx.beginPath();
      ctx.ellipse(lx - 0.5, ly + 4, 1.8, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a'; // Black caps
      ctx.fillRect(lx - 2.5, ly - 0.5, 5, 1.2);
      ctx.fillRect(lx - 2.5, ly + 7.5, 5, 1.2);

    } else {
      // -------------------------------------------------------------
      // VARIANT 2: KURA STOREHOUSE / ARTISAN ATELIER (Namako-kabe & Crest)
      // -------------------------------------------------------------
      // Upper half: Pristine white fireproof plaster
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(bx + 4, wallTop, hw * 2 - 8, wallH * 0.45);
      // Lower half: Black-and-white diagonal grid Namako-kabe tiles
      const namakoTop = wallTop + wallH * 0.45;
      const namakoH = wallH * 0.55;
      ctx.fillStyle = '#0f172a'; // Black base tiles
      ctx.fillRect(bx + 4, namakoTop, hw * 2 - 8, namakoH);

      // Raised white diagonal mortar seams (Namako-kabe hallmark)
      ctx.strokeStyle = '#f1f5f9';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      for (let d = -20; d <= hw * 2 + 20; d += 6) {
        ctx.moveTo(bx + 4 + d, namakoTop);
        ctx.lineTo(bx + 4 + d + namakoH, namakoTop + namakoH);
        ctx.moveTo(bx + 4 + d, namakoTop + namakoH);
        ctx.lineTo(bx + 4 + d + namakoH, namakoTop);
      }
      ctx.stroke();

      // Protective wooden corner armor strips
      ctx.fillStyle = '#451a03';
      ctx.fillRect(bx + 4, wallTop, 3.5, wallH);
      ctx.fillRect(bx + hw * 2 - 7.5, wallTop, 3.5, wallH);
      ctx.fillRect(bx + 4, wallTop, hw * 2 - 8, 2.5);
      ctx.fillRect(bx + 4, namakoTop - 1, hw * 2 - 8, 2); // Mid-waist stringcourse

      // Heavy sliding Kura storm door with black iron strap hinges & studs
      ctx.fillStyle = '#1c0f09';
      ctx.fillRect(cx - 7, wallTop + 3, 14, wallH - 3);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(cx - 6.5, wallTop + 3.5, 13, wallH - 4);
      // Black iron strap hinges
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(cx - 6.5, wallTop + 6, 13, 2);
      ctx.fillRect(cx - 6.5, wallTop + 14, 13, 2);
      // Gold studs on hinges
      ctx.fillStyle = '#facc15';
      ctx.fillRect(cx - 4, wallTop + 6.5, 1, 1);
      ctx.fillRect(cx + 3, wallTop + 6.5, 1, 1);
      ctx.fillRect(cx - 4, wallTop + 14.5, 1, 1);
      ctx.fillRect(cx + 3, wallTop + 14.5, 1, 1);
      ctx.strokeStyle = '#0f0805';
      ctx.lineWidth = 0.9;
      ctx.strokeRect(cx - 7, wallTop + 3, 14, wallH - 3);

      // Gold Kamon (Clan Crest) Medallion beneath roof peak
      ctx.fillStyle = '#b45309';
      ctx.beginPath();
      ctx.arc(cx, wallTop - 2, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(cx, wallTop - 2, 3.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#78350f';
      ctx.beginPath();
      ctx.arc(cx, wallTop - 2, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Overhanging Double Eaves & Shaded Taruki Rafter Teeth
    // Deep cast shadow beneath the main eave
    ctx.fillStyle = 'rgba(15, 23, 42, 0.48)';
    ctx.fillRect(bx + 2, wallTop, hw * 2 - 4, 4);

    // Exposed Taruki rafter teeth under the eave
    ctx.fillStyle = '#78350f';
    for (let rx = bx + 4; rx <= bx + hw * 2 - 6; rx += 3.8) {
      ctx.fillRect(rx, wallTop - 1, 1.8, 3.5);
    }

    // 5. Authentic Irimoya / Kirizuma Kawara Slate Roof
    // Roof apex at (cx, by), eave overhang spans from (cx - hw - 6) to (cx + hw + 6)
    const eaveW = hw + 6;
    const eaveY = wallTop;
    const apexY = by + 2;

    // Triangular Pediment Infill (Gable tympanum / Tsuma-kabe)
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(cx, apexY);
    ctx.lineTo(cx - eaveW + 4, eaveY);
    ctx.lineTo(cx + eaveW - 4, eaveY);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f8fafc'; // Shikkui white plaster inside gable
    ctx.beginPath();
    ctx.moveTo(cx, apexY + 2);
    ctx.lineTo(cx - eaveW + 8, eaveY - 0.5);
    ctx.lineTo(cx + eaveW - 8, eaveY - 0.5);
    ctx.closePath();
    ctx.fill();
    // Decorative Hinoki King-post truss in gable
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(cx, apexY + 2);
    ctx.lineTo(cx, eaveY - 0.5);
    ctx.stroke();

    // Main Roof Slope Shading (120° Light Vector: Sun from top-left, shadow on bottom-right)
    // Shaded right slope
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.moveTo(cx, apexY);
    ctx.quadraticCurveTo(cx + eaveW * 0.5, eaveY - 2, cx + eaveW, eaveY);
    ctx.lineTo(cx, eaveY);
    ctx.closePath();
    ctx.fill();

    // Sunlit left slope (120° light vector)
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(cx, apexY);
    ctx.quadraticCurveTo(cx - eaveW * 0.5, eaveY - 2, cx - eaveW, eaveY);
    ctx.lineTo(cx, eaveY);
    ctx.closePath();
    ctx.fill();

    // Kawara Tile Corrugations (Hongawara curved grooves)
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    for (let r = 0.15; r < 0.95; r += 0.16) {
      const sx = cx - 2;
      const sy = apexY + 1;
      const ex = cx - eaveW * r;
      const ey = eaveY;
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(ex * 0.6 + sx * 0.4, (ey + sy) / 2 - 1, ex, ey);
    }
    ctx.stroke();

    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    for (let r = 0.15; r < 0.95; r += 0.16) {
      const sx = cx + 2;
      const sy = apexY + 1;
      const ex = cx + eaveW * r;
      const ey = eaveY;
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(ex * 0.6 + sx * 0.4, (ey + sy) / 2 - 1, ex, ey);
    }
    ctx.stroke();

    // Specular tile crest ridge highlights (120°)
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(cx - eaveW, eaveY);
    ctx.quadraticCurveTo(cx - eaveW * 0.5, eaveY - 2, cx, apexY);
    ctx.stroke();

    // Upturned Warabite Eave Horns & Eave Trim
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx - eaveW - 1, eaveY - 2);
    ctx.lineTo(cx - eaveW, eaveY);
    ctx.quadraticCurveTo(cx, eaveY + 1.5, cx + eaveW, eaveY);
    ctx.lineTo(cx + eaveW + 1, eaveY - 2);
    ctx.stroke();

    // 6. Ornamental Ridge Beam (Mune-gawara) & Oni-gawara Corner Finials
    // Main ridge cap
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(cx - 10, apexY - 2, 20, 3.5);
    ctx.fillStyle = '#334155';
    ctx.fillRect(cx - 10, apexY - 2, 20, 1.4);
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 0.8;
    ctx.strokeRect(cx - 10, apexY - 2, 20, 3.5);

    // Golden Oni-gawara / Cloud ornaments at ridge ends and apex
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(cx - 10, apexY - 0.5, 2.2, 0, Math.PI * 2);
    ctx.arc(cx + 10, apexY - 0.5, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(cx - 10.5, apexY - 1, 1.0, 0, Math.PI * 2);
    ctx.arc(cx + 9.5, apexY - 1, 1.0, 0, Math.PI * 2);
    ctx.fill();

    // Weathered green moss patch on north-facing slope
    ctx.fillStyle = '#4d7c0f';
    ctx.beginPath();
    ctx.ellipse(cx - 12, eaveY - 5, 4, 1.6, -0.2, 0, Math.PI * 2);
    ctx.fill();

    // Tonal Master Outline for crisp illustrated readability
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(cx - eaveW - 1, eaveY - 2);
    ctx.lineTo(cx - eaveW, eaveY);
    ctx.quadraticCurveTo(cx - eaveW * 0.5, eaveY - 2, cx, apexY);
    ctx.quadraticCurveTo(cx + eaveW * 0.5, eaveY - 2, cx + eaveW, eaveY);
    ctx.lineTo(cx + eaveW + 1, eaveY - 2);
    ctx.stroke();

    ctx.restore();
  }

  // Cozy Campfire with Riverstones, Charred Logs & Dynamic Flickering Flame
  private desenharFogueira(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number): void {
    ctx.save();
    const cx = x + sz / 2;
    const cy = y + sz - 7;
    const time = Date.now() / 110;
    const flicker = Math.sin(time) * 3;

    // Contact drop shadow offset down-right
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.beginPath();
    ctx.ellipse(cx + 2.5, cy + 3, 18, 6, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 2, 10, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Charred firepit earth bed blending stones with terrain
    ctx.fillStyle = 'rgba(28, 15, 9, 0.65)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 1, 14, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Circle of riverstones with warm firelight inner rim, cool outer shadow and tonal outlines
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 3.5) {
      const sx = cx + Math.cos(a) * 11;
      const sy = cy + Math.sin(a) * 4;
      // Stone base shadow
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.ellipse(sx, sy, 4, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      // Inner firelight warmth
      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.ellipse(sx - Math.cos(a) * 1.2, sy - Math.sin(a) * 0.8, 2.8, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(sx - Math.cos(a) * 1.5, sy - Math.sin(a) * 1, 1, 0, Math.PI * 2);
      ctx.fill();
      // Stone contour
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.ellipse(sx, sy, 4, 3, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Charred crossed logs with end growth rings and glowing ember veins
    ctx.fillStyle = '#1c0f09';
    ctx.fillRect(cx - 9, cy - 2, 18, 3.5);
    ctx.strokeStyle = '#0f0805';
    ctx.lineWidth = 0.8;
    ctx.strokeRect(cx - 9, cy - 2, 18, 3.5);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#1c0f09';
    ctx.fillRect(-9, -1.8, 18, 3.5);
    ctx.strokeStyle = '#0f0805';
    ctx.strokeRect(-9, -1.8, 18, 3.5);
    // Log cut end growth rings
    ctx.fillStyle = '#78350f';
    ctx.beginPath();
    ctx.ellipse(9, 0, 1.5, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Warm radial firelight glow
    const fireGlow = ctx.createRadialGradient(cx, cy - 6, 2, cx, cy - 6, 22 + flicker);
    fireGlow.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
    fireGlow.addColorStop(0.35, 'rgba(249, 115, 22, 0.55)');
    fireGlow.addColorStop(0.75, 'rgba(220, 38, 38, 0.18)');
    fireGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = fireGlow;
    ctx.beginPath();
    ctx.arc(cx, cy - 6, 22 + flicker, 0, Math.PI * 2);
    ctx.fill();

    // Volumetric Flame with artistic fire silhouette and rising sparks
    ctx.fillStyle = '#dc2626'; // Outer crimson flame
    ctx.beginPath();
    ctx.moveTo(cx, cy - 23 + flicker);
    ctx.quadraticCurveTo(cx + 8, cy - 10, cx + 7, cy);
    ctx.quadraticCurveTo(cx, cy + 1, cx - 7, cy);
    ctx.quadraticCurveTo(cx - 8, cy - 10, cx, cy - 23 + flicker);
    ctx.fill();

    ctx.fillStyle = '#f59e0b'; // Inner amber flame
    ctx.beginPath();
    ctx.moveTo(cx, cy - 16 + flicker * 0.7);
    ctx.quadraticCurveTo(cx + 5, cy - 7, cx + 4, cy);
    ctx.quadraticCurveTo(cx, cy + 1, cx - 4, cy);
    ctx.quadraticCurveTo(cx - 5, cy - 7, cx, cy - 16 + flicker * 0.7);
    ctx.fill();

    ctx.fillStyle = '#fef08a'; // White-hot core
    ctx.beginPath();
    ctx.arc(cx, cy - 3, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Rising floating ember sparks (Hinoko)
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(cx - 3 + Math.sin(time * 2) * 4, cy - 26, 1.2, 1.2);
    ctx.fillRect(cx + 4 + Math.cos(time * 2) * 3, cy - 29, 1.2, 1.2);

    ctx.restore();
  }

  // Traditional Japanese Snow Sculptures with 3 Distinct Regional Variants:
  // Variant 0: Yuki-Daruma (Classic round snowman with red knit scarf, twig arms & carrot nose)
  // Variant 1: Temple Daruma (Woven bamboo sugegasa cone hat, holly leaf ears & pine needle whiskers)
  // Variant 2: Yuki-Usagi (Traditional snow rabbit with bamboo leaf ears & crimson camellia eyes)
  private desenharBonecoNeve(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number, seed = 0): void {
    ctx.save();
    const cx = x + sz / 2;
    const variant = seed % 3;

    if (variant === 1) {
      // -------------------------------------------------------------
      // VARIANT 1: TEMPLE DARUMA (Woven Bamboo Sugegasa Hat & Holly)
      // -------------------------------------------------------------
      // Drop shadow offset to bottom-right (120° light on snow)
      ctx.fillStyle = 'rgba(30, 41, 59, 0.22)';
      ctx.beginPath();
      ctx.ellipse(cx + 3, y + sz - 2.5, 16, 5.5, 0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(30, 41, 59, 0.38)';
      ctx.beginPath();
      ctx.ellipse(cx, y + sz - 3, 9, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();

      // Lower body snowball
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.arc(cx + 1, y + sz - 13, 12.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.arc(cx, y + sz - 14, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(cx - 1.8, y + sz - 16, 10.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx - 3.5, y + sz - 18, 5.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.arc(cx, y + sz - 13, 12.5, 0, Math.PI * 2);
      ctx.stroke();

      // Drifted snowbank skirt embedding snowball into snow ground
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.ellipse(cx, y + sz - 2, 11, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.ellipse(cx - 0.5, y + sz - 2.4, 9.5, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();

      // Upper head sphere
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.arc(cx + 0.8, y + sz - 27, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.arc(cx, y + sz - 27.5, 8.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx - 1.5, y + sz - 29, 7.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.arc(cx, y + sz - 27.5, 8.2, 0, Math.PI * 2);
      ctx.stroke();

      // Woven Bamboo Sugegasa (Straw Conical Hat) on head
      ctx.fillStyle = 'rgba(15, 23, 42, 0.35)'; // Hat cast shadow onto face
      ctx.fillRect(cx - 8, y + sz - 32, 16, 2.5);

      ctx.fillStyle = '#78350f'; // Hat under-shadow
      ctx.beginPath();
      ctx.moveTo(cx - 12, y + sz - 32);
      ctx.lineTo(cx + 12, y + sz - 32);
      ctx.lineTo(cx, y + sz - 43);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#d97706'; // Straw midtone
      ctx.beginPath();
      ctx.moveTo(cx - 11, y + sz - 32.5);
      ctx.lineTo(cx + 11, y + sz - 32.5);
      ctx.lineTo(cx, y + sz - 42.5);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#fde68a'; // Sunlit left hat slope (120°)
      ctx.beginPath();
      ctx.moveTo(cx - 11, y + sz - 32.5);
      ctx.lineTo(cx, y + sz - 32.5);
      ctx.lineTo(cx, y + sz - 42.5);
      ctx.closePath();
      ctx.fill();

      // Woven straw ridge lines
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(cx - 7, y + sz - 32);
      ctx.lineTo(cx, y + sz - 42);
      ctx.moveTo(cx + 6, y + sz - 32);
      ctx.lineTo(cx, y + sz - 42);
      ctx.stroke();

      // Tonal hat outline
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(cx - 12, y + sz - 32);
      ctx.lineTo(cx + 12, y + sz - 32);
      ctx.lineTo(cx, y + sz - 43);
      ctx.closePath();
      ctx.stroke();

      // Holly leaf eyebrows & charcoal eyes
      ctx.fillStyle = '#064e3b'; // Dark holly green
      ctx.beginPath();
      ctx.ellipse(cx - 3.5, y + sz - 31, 2.5, 1.2, -0.2, 0, Math.PI * 2);
      ctx.ellipse(cx + 3.5, y + sz - 31, 2.5, 1.2, 0.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(cx - 3, y + sz - 28, 1.4, 0, Math.PI * 2);
      ctx.arc(cx + 3, y + sz - 28, 1.4, 0, Math.PI * 2);
      ctx.fill();

      // Pine needle whiskers
      ctx.strokeStyle = '#15803d';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(cx - 2, y + sz - 25); ctx.lineTo(cx - 7, y + sz - 24);
      ctx.moveTo(cx - 2, y + sz - 24); ctx.lineTo(cx - 7, y + sz - 22);
      ctx.moveTo(cx + 2, y + sz - 25); ctx.lineTo(cx + 7, y + sz - 24);
      ctx.moveTo(cx + 2, y + sz - 24); ctx.lineTo(cx + 7, y + sz - 22);
      ctx.stroke();

    } else if (variant === 2) {
      // -------------------------------------------------------------
      // VARIANT 2: YUKI-USAGI (Snow-Bunny on Carved Cedar Block)
      // -------------------------------------------------------------
      // Shadow under block
      ctx.fillStyle = 'rgba(30, 41, 59, 0.25)';
      ctx.beginPath();
      ctx.ellipse(cx + 2.5, y + sz - 2.5, 15, 5, 0.08, 0, Math.PI * 2);
      ctx.fill();

      // Weathered cedar block pedestal
      ctx.fillStyle = '#1c0f09';
      ctx.fillRect(cx - 11, y + sz - 9, 22, 7);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(cx - 10.5, y + sz - 8.5, 21, 5);
      ctx.fillStyle = '#b45309';
      ctx.fillRect(cx - 10.5, y + sz - 8.5, 21, 1.2);
      ctx.strokeStyle = '#0f0805';
      ctx.lineWidth = 1.0;
      ctx.strokeRect(cx - 11, y + sz - 9, 22, 7);

      // Drifted snowbank pillow wrapping cedar block base
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.ellipse(cx, y + sz - 2, 12, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(cx - 1, y + sz - 2.4, 10, 2, 0, 0, Math.PI * 2);
      ctx.fill();

      // Yuki-Usagi sculptured body (streamlined crouching rabbit silhouette)
      ctx.fillStyle = '#94a3b8'; // Shadow underside
      ctx.beginPath();
      ctx.ellipse(cx, y + sz - 15, 9, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#cbd5e1'; // Midtone
      ctx.beginPath();
      ctx.ellipse(cx - 0.5, y + sz - 16, 8.5, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff'; // Sunlit snow (120°)
      ctx.beginPath();
      ctx.ellipse(cx - 1.8, y + sz - 17.5, 6.5, 5.2, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.ellipse(cx, y + sz - 15, 9, 7.5, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Bamboo leaf ears (Nanten / Sasa leaves) pinned to back
      ctx.fillStyle = '#064e3b';
      ctx.beginPath();
      ctx.moveTo(cx - 4, y + sz - 20);
      ctx.quadraticCurveTo(cx - 9, y + sz - 28, cx - 11, y + sz - 32);
      ctx.quadraticCurveTo(cx - 6, y + sz - 26, cx - 2, y + sz - 20);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(cx + 2, y + sz - 20);
      ctx.quadraticCurveTo(cx + 7, y + sz - 28, cx + 9, y + sz - 32);
      ctx.quadraticCurveTo(cx + 5, y + sz - 26, cx + 4, y + sz - 20);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#34d399'; // Sunlit leaf facet
      ctx.beginPath();
      ctx.moveTo(cx - 3.5, y + sz - 20);
      ctx.quadraticCurveTo(cx - 8, y + sz - 27, cx - 10, y + sz - 31);
      ctx.quadraticCurveTo(cx - 6.5, y + sz - 26, cx - 2.5, y + sz - 20);
      ctx.closePath();
      ctx.fill();

      // Crimson camellia berries for eyes (Nanten berries)
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(cx - 4.5, y + sz - 16, 1.8, 0, Math.PI * 2);
      ctx.arc(cx + 4.5, y + sz - 16, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a'; // Specular glint
      ctx.fillRect(cx - 5.2, y + sz - 16.8, 0.8, 0.8);
      ctx.fillRect(cx + 3.8, y + sz - 16.8, 0.8, 0.8);
      ctx.strokeStyle = '#991b1b';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.arc(cx - 4.5, y + sz - 16, 1.8, 0, Math.PI * 2);
      ctx.arc(cx + 4.5, y + sz - 16, 1.8, 0, Math.PI * 2);
      ctx.stroke();

      // Tiny round cotton-ball tail
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx, y + sz - 10.5, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 0.8;
      ctx.stroke();

    } else {
      // -------------------------------------------------------------
      // VARIANT 0: CLASSICAL YUKI-DARUMA (Snowman with Knit Scarf)
      // -------------------------------------------------------------
      // Drop shadow offset to bottom-right (120° light on snow)
      ctx.fillStyle = 'rgba(30, 41, 59, 0.22)';
      ctx.beginPath();
      ctx.ellipse(cx + 3, y + sz - 2.5, 15, 5, 0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(30, 41, 59, 0.38)';
      ctx.beginPath();
      ctx.ellipse(cx, y + sz - 3, 8, 3, 0, 0, Math.PI * 2);
      ctx.fill();

      // Bottom round snowball with spherical 3-tone lighting
      ctx.fillStyle = '#94a3b8'; // Cold periwinkle under-shadow
      ctx.beginPath();
      ctx.arc(cx + 1, y + sz - 13, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#cbd5e1'; // Midtone
      ctx.beginPath();
      ctx.arc(cx, y + sz - 14, 11.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f8fafc'; // Crisp body
      ctx.beginPath();
      ctx.arc(cx - 1.8, y + sz - 16, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff'; // Sunlit top-left highlight (120°)
      ctx.beginPath();
      ctx.arc(cx - 3.5, y + sz - 18, 5.5, 0, Math.PI * 2);
      ctx.fill();
      // Tonal frost contour
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.arc(cx, y + sz - 13, 12, 0, Math.PI * 2);
      ctx.stroke();

      // Drifted snowbank skirt embedding snowball into snow ground
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.ellipse(cx, y + sz - 2, 11, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.ellipse(cx - 0.5, y + sz - 2.4, 9.5, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();

      // Organic twig arms with branching fingers
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 1.4;
      ctx.lineCap = 'round';
      // Left branch arm
      ctx.beginPath();
      ctx.moveTo(cx - 10, y + sz - 17);
      ctx.lineTo(cx - 19, y + sz - 22);
      ctx.lineTo(cx - 24, y + sz - 21);
      ctx.moveTo(cx - 19, y + sz - 22);
      ctx.lineTo(cx - 22, y + sz - 26);
      ctx.stroke();
      // Right branch arm
      ctx.beginPath();
      ctx.moveTo(cx + 10, y + sz - 17);
      ctx.lineTo(cx + 18, y + sz - 23);
      ctx.lineTo(cx + 23, y + sz - 22);
      ctx.moveTo(cx + 18, y + sz - 23);
      ctx.lineTo(cx + 21, y + sz - 27);
      ctx.stroke();

      // Head snowball with spherical 3-tone lighting
      ctx.fillStyle = '#94a3b8'; // Head shadow
      ctx.beginPath();
      ctx.arc(cx + 0.8, y + sz - 27.5, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#cbd5e1'; // Midtone
      ctx.beginPath();
      ctx.arc(cx, y + sz - 28, 7.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff'; // Sunlit head
      ctx.beginPath();
      ctx.arc(cx - 1.5, y + sz - 29.5, 6.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.arc(cx, y + sz - 28, 7.8, 0, Math.PI * 2);
      ctx.stroke();

      // Scarf drop shadow falling onto chest snowball
      ctx.fillStyle = 'rgba(30, 41, 59, 0.35)';
      ctx.beginPath();
      ctx.ellipse(cx + 1, y + sz - 20, 9, 3, 0, 0, Math.PI * 2);
      ctx.fill();

      // Red winter scarf with woven knit ribbing and fringed fluttering tail
      ctx.fillStyle = '#991b1b'; // Scarf shadow
      ctx.beginPath();
      ctx.ellipse(cx, y + sz - 22, 9, 3.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#dc2626'; // Scarf midtone
      ctx.beginPath();
      ctx.ellipse(cx - 0.5, y + sz - 22.5, 8.5, 2.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f87171'; // Scarf sunlit top fold
      ctx.beginPath();
      ctx.ellipse(cx - 1.5, y + sz - 23, 6, 1.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#7f1d1d';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.ellipse(cx, y + sz - 22, 9, 3.4, 0, 0, Math.PI * 2);
      ctx.stroke();

      const flutter = Math.sin(Date.now() / 200) * 2;
      ctx.fillStyle = '#991b1b';
      ctx.fillRect(cx + 3, y + sz - 22, 4, 9 + flutter);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(cx + 3, y + sz - 22, 3, 8.5 + flutter);
      // Fringes on scarf tail
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 0.8;
      for (let f = 0; f < 3; f++) {
        ctx.beginPath();
        ctx.moveTo(cx + 3.5 + f * 1.2, y + sz - 13.5 + flutter);
        ctx.lineTo(cx + 3.5 + f * 1.2, y + sz - 11.5 + flutter);
        ctx.stroke();
      }

      // Faceted charcoal lump pebble eyes and smile
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(cx - 3, y + sz - 30, 1.4, 0, Math.PI * 2);
      ctx.arc(cx + 3, y + sz - 30, 1.4, 0, Math.PI * 2);
      ctx.arc(cx - 2, y + sz - 26, 0.9, 0, Math.PI * 2);
      ctx.arc(cx, y + sz - 25.5, 0.9, 0, Math.PI * 2);
      ctx.arc(cx + 2, y + sz - 26, 0.9, 0, Math.PI * 2);
      ctx.fill();
      // Specular shine on charcoal eyes
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(cx - 3.4, y + sz - 30.5, 0.8, 0.8);
      ctx.fillRect(cx + 2.6, y + sz - 30.5, 0.8, 0.8);

      // Carrot nose with directional light and rings
      ctx.fillStyle = '#ea580c';
      ctx.beginPath();
      ctx.moveTo(cx, y + sz - 29);
      ctx.lineTo(cx + 6, y + sz - 28);
      ctx.lineTo(cx, y + sz - 27);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fb923c';
      ctx.fillRect(cx, y + sz - 29, 3.5, 1);
      ctx.strokeStyle = '#c2410c';
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }

    ctx.restore();
  }

  // Desert Cacti with 3 Distinct Botanical Variants:
  // Variant 0: Classic Dual-Armed Asymmetrical Saguaro with Crown Magenta Flowers
  // Variant 1: Solitary Giant Pillar Cactus with Round Golden Barrel Cacti Cluster (Echinocactus)
  // Variant 2: Multi-Branched Candelabra Saguaro (3 staggered arms, orange desert blooms)
  private desenharCacto(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number, seed = 0): void {
    ctx.save();
    const cx = x + sz / 2;
    const variant = seed % 3;

    // Contact drop shadow in warm amber desert tone (120° light vector)
    ctx.fillStyle = 'rgba(120, 53, 15, 0.22)';
    ctx.beginPath();
    ctx.ellipse(cx + 3, y + sz - 3, 17, 5, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(120, 53, 15, 0.45)';
    ctx.beginPath();
    ctx.ellipse(cx, y + sz - 4, 8, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Windward sand accumulation drift and desert gravel at base
    ctx.fillStyle = '#c88738';
    ctx.beginPath();
    ctx.ellipse(cx - 2, y + sz - 3.5, 9, 2.8, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#dfa652';
    ctx.beginPath();
    ctx.ellipse(cx - 3, y + sz - 4, 7.5, 2.2, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f5cb7b';
    ctx.fillRect(cx - 6, y + sz - 4.5, 2.5, 1);
    ctx.fillStyle = '#8c4f18';
    ctx.fillRect(cx + 6, y + sz - 4, 2, 1.5);
    ctx.fillRect(cx - 8, y + sz - 3.5, 2.5, 1.5);

    if (variant === 1) {
      // -------------------------------------------------------------
      // VARIANT 1: SOLITARY GIANT PILLAR + GOLDEN BARREL CACTUS CLUSTER
      // -------------------------------------------------------------
      // Tall central pillar column (elevated to majestic desert sentinel height)
      ctx.fillStyle = '#0e3a1f';
      ctx.beginPath();
      ctx.roundRect(cx - 5, y - 12, 10, sz + 6, 5);
      ctx.fill();
      ctx.fillStyle = '#1b6138';
      ctx.fillRect(cx - 4, y - 10, 7, sz + 2);
      ctx.fillStyle = '#389b5c';
      ctx.fillRect(cx - 4, y - 10, 2.5, sz + 2);
      ctx.strokeStyle = '#062b16';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.roundRect(cx - 5, y - 12, 10, sz + 6, 5);
      ctx.stroke();

      // Golden spine areoles on pillar
      ctx.fillStyle = '#fef08a';
      for (let sy = -6; sy < sz - 8; sy += 7) {
        ctx.fillRect(cx - 3.5, y + sy, 1.2, 1.2);
        ctx.fillRect(cx + 2.5, y + sy, 1.2, 1.2);
      }

      // Golden Barrel Cactus (Echinocactus grusonii) cluster at base
      const drawBarrel = (bx: number, by: number, r: number) => {
        ctx.fillStyle = '#0e3a1f';
        ctx.beginPath();
        ctx.arc(bx + 1, by + 1, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1b6138';
        ctx.beginPath();
        ctx.arc(bx, by, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#389b5c';
        ctx.beginPath();
        ctx.arc(bx - r * 0.3, by - r * 0.3, r * 0.6, 0, Math.PI * 2);
        ctx.fill();
        // Golden radial spine crown
        ctx.fillStyle = '#fef08a';
        for (let sp = 0; sp < 6; sp++) {
          const sa = (sp * Math.PI * 2) / 6;
          ctx.fillRect(bx + Math.cos(sa) * (r * 0.6) - 0.5, by + Math.sin(sa) * (r * 0.6) - 0.5, 1.2, 1.2);
        }
        ctx.strokeStyle = '#062b16';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.arc(bx, by, r, 0, Math.PI * 2);
        ctx.stroke();
      };

      drawBarrel(cx + 10, y + sz - 8, 5.5);
      drawBarrel(cx - 9, y + sz - 6, 4.2);

      // Yellow top flower
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(cx, y - 13, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ea580c';
      ctx.fillRect(cx - 0.5, y - 13.5, 1.2, 1.2);

    } else if (variant === 2) {
      // -------------------------------------------------------------
      // VARIANT 2: MULTI-BRANCHED CANDELABRA SAGUARO (3 Arms)
      // -------------------------------------------------------------
      // Main central column (elevated vertical stature)
      ctx.fillStyle = '#0e3a1f';
      ctx.beginPath();
      ctx.roundRect(cx - 6, y - 10, 12, sz + 4, 5);
      ctx.fill();
      ctx.fillStyle = '#1b6138';
      ctx.fillRect(cx - 5, y - 8, 8, sz);
      ctx.fillStyle = '#389b5c';
      ctx.fillRect(cx - 5, y - 8, 2.8, sz);
      ctx.strokeStyle = '#062b16';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.roundRect(cx - 6, y - 10, 12, sz + 4, 5);
      ctx.stroke();

      // Arm 1 (Low left arm)
      ctx.fillStyle = '#0e3a1f';
      ctx.beginPath();
      ctx.roundRect(cx - 16, y + 14, 11, 5.5, 3);
      ctx.roundRect(cx - 16, y + 6, 5.5, 13, 3);
      ctx.fill();
      ctx.fillStyle = '#1b6138';
      ctx.fillRect(cx - 14.5, y + 7, 3, 10);
      ctx.fillStyle = '#389b5c';
      ctx.fillRect(cx - 15, y + 6.5, 1.5, 10);
      ctx.strokeStyle = '#062b16';
      ctx.lineWidth = 1.0;
      ctx.stroke();

      // Arm 2 (High right arm)
      ctx.fillStyle = '#0e3a1f';
      ctx.beginPath();
      ctx.roundRect(cx + 5, y + 4, 11, 5.5, 3);
      ctx.roundRect(cx + 10, y - 4, 5.5, 13, 3);
      ctx.fill();
      ctx.fillStyle = '#1b6138';
      ctx.fillRect(cx + 11, y - 2, 3, 10);
      ctx.fillStyle = '#389b5c';
      ctx.fillRect(cx + 10.5, y - 3, 1.5, 10);
      ctx.strokeStyle = '#062b16';
      ctx.lineWidth = 1.0;
      ctx.stroke();

      // Arm 3 (Upper left mini branch)
      ctx.fillStyle = '#0e3a1f';
      ctx.beginPath();
      ctx.roundRect(cx - 12, y + 2, 8, 4.5, 2.5);
      ctx.roundRect(cx - 12, y - 4, 4.5, 9, 2.5);
      ctx.fill();
      ctx.fillStyle = '#1b6138';
      ctx.fillRect(cx - 11, y - 3, 2.5, 7);
      ctx.strokeStyle = '#062b16';
      ctx.lineWidth = 0.9;
      ctx.stroke();

      // Sunset orange flowers on tips
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.arc(cx, y - 11, 3.5, 0, Math.PI * 2);
      ctx.arc(cx + 13, y - 5, 2.5, 0, Math.PI * 2);
      ctx.arc(cx - 10, y - 5, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(cx - 0.5, y - 11.5, 1.2, 1.2);

    } else {
      // -------------------------------------------------------------
      // VARIANT 0: CLASSICAL DUAL-ARMED ASYMMETRICAL SAGUARO
      // -------------------------------------------------------------
      // Main column with 120° cylindrical rib shading and tonal contour
      ctx.fillStyle = '#0e3a1f'; // Shadow right flank
      ctx.beginPath();
      ctx.roundRect(cx - 6, y - 10, 12, sz + 4, 5);
      ctx.fill();

      ctx.fillStyle = '#1b6138'; // Midtone green center
      ctx.fillRect(cx - 5, y - 8, 8, sz);

      ctx.fillStyle = '#389b5c'; // Sunlit left rib highlight (120°)
      ctx.fillRect(cx - 5, y - 8, 2.8, sz);
      ctx.fillStyle = '#68c48a'; // Specular ridge rim
      ctx.fillRect(cx - 4.5, y - 7, 1, sz - 2);

      // Tonal outline on main trunk
      ctx.strokeStyle = '#062b16';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.roundRect(cx - 6, y - 10, 12, sz + 4, 5);
      ctx.stroke();

      // Left arm (elevated branch)
      ctx.fillStyle = '#0e3a1f';
      ctx.beginPath();
      ctx.roundRect(cx - 15, y + 6, 11, 6, 3);
      ctx.roundRect(cx - 15, y - 2, 6, 14, 3);
      ctx.fill();
      ctx.fillStyle = '#1b6138';
      ctx.fillRect(cx - 13.5, y, 3.5, 10);
      ctx.fillStyle = '#389b5c';
      ctx.fillRect(cx - 14, y - 1, 1.5, 11);
      ctx.strokeStyle = '#062b16';
      ctx.lineWidth = 1.0;
      ctx.stroke();

      // Left arm cast shadow onto main trunk
      ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
      ctx.fillRect(cx - 5, y + 10, 3, 5);

      // Right arm (asymmetric placement)
      ctx.fillStyle = '#0e3a1f';
      ctx.beginPath();
      ctx.roundRect(cx + 4, y + 14, 11, 6, 3);
      ctx.roundRect(cx + 9, y + 6, 6, 14, 3);
      ctx.fill();
      ctx.fillStyle = '#1b6138';
      ctx.fillRect(cx + 10, y + 8, 3, 10);
      ctx.fillStyle = '#389b5c';
      ctx.fillRect(cx + 9.5, y + 7, 1.5, 11);
      ctx.strokeStyle = '#062b16';
      ctx.lineWidth = 1.0;
      ctx.stroke();

      // Star-burst Golden spine clusters (Areoles) along the column ribs
      ctx.fillStyle = '#fef08a';
      for (let sy = -4; sy < sz - 10; sy += 8) {
        ctx.fillRect(cx - 4.5, y + sy, 1.2, 1.2);
        ctx.fillRect(cx + 3.5, y + sy, 1.2, 1.2);
      }

      // Blooming desert magenta flowers with sunlit highlights and gold stamen
      ctx.fillStyle = '#ec4899';
      ctx.beginPath();
      ctx.arc(cx, y - 12, 3.5, 0, Math.PI * 2);
      ctx.arc(cx - 12, y - 3, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fbcfe8';
      ctx.beginPath();
      ctx.arc(cx - 1, y - 13, 1.8, 0, Math.PI * 2);
      ctx.arc(cx - 12.5, y - 3.8, 1.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a'; // Golden stamen center
      ctx.fillRect(cx - 0.5, y - 12.5, 1.2, 1.2);
      ctx.strokeStyle = '#be185d';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.arc(cx, y - 12, 3.5, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  // Ancient Weathered Desert Temple Ruins with 3 Architectural Variants:
  // Variant 0: Fluted Column Drum with Hieroglyphs & Fractured Capital Block
  // Variant 1: Sunken Temple Architrave Lintel Slab with Dentil Cornice Moulding
  // Variant 2: Weathered Pyramidal Obelisk Stele with Carved Fraction Solar Disc
  private desenharRuinaDeserto(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number, seed = 0): void {
    ctx.save();
    const cx = x + sz / 2;
    const variant = seed % 3;

    // Dune shadow in warm amber sand (120° light vector)
    ctx.fillStyle = 'rgba(120, 53, 15, 0.24)';
    ctx.beginPath();
    ctx.ellipse(cx + 3.5, y + sz - 3, 21, 6.5, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(120, 53, 15, 0.45)';
    ctx.beginPath();
    ctx.ellipse(cx, y + sz - 4, 12, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    const solarTime = Date.now() / 900;
    const solarGlow = 0.55 + Math.sin(solarTime + cx * 0.1) * 0.35;

    if (variant === 1) {
      // -------------------------------------------------------------
      // VARIANT 1: SUNKEN TEMPLE ARCHITRAVE LINTEL SLAB WITH DENTIL CORNICE
      // -------------------------------------------------------------
      // Diagonally half-submerged massive temple beam
      ctx.save();
      ctx.translate(cx, y + sz - 14);
      ctx.rotate(-0.12);

      // Shaded underside
      ctx.fillStyle = '#8c4f18';
      ctx.fillRect(-17, -10, 34, 18);
      ctx.fillStyle = '#c88738';
      ctx.fillRect(-16, -9, 32, 16);
      ctx.fillStyle = '#f5cb7b';
      ctx.fillRect(-16, -9, 32, 2.5);

      // Dentil cornice moulding (classical architectural relief teeth)
      ctx.fillStyle = '#8c4f18';
      for (let dx = -14; dx <= 12; dx += 4.5) {
        ctx.fillRect(dx, -5, 2.5, 3);
      }

      // Glowing solar fraction cartouche carved into beam face
      ctx.fillStyle = `rgba(253, 224, 71, ${solarGlow * 0.85})`;
      ctx.fillRect(-8, 0, 16, 1.4);
      ctx.fillRect(-2, -4, 4, 2.2);
      ctx.fillRect(-2, 3, 4, 2.2);

      // Tonal architrave outline
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 1.1;
      ctx.strokeRect(-17, -10, 34, 18);
      ctx.restore();

      // Tumbled sandstone scree pebbles around sunken beam
      ctx.fillStyle = '#8c4f18';
      ctx.fillRect(cx - 14, y + sz - 5, 2.5, 1.8);
      ctx.fillRect(cx - 9, y + sz - 3.5, 3.2, 2.0);
      ctx.fillStyle = '#f5cb7b';
      ctx.fillRect(cx - 14, y + sz - 5, 1.0, 1.0);
      ctx.fillRect(cx - 9, y + sz - 3.5, 1.2, 1.0);

      // Sand drift wrapping around the sunken end
      ctx.fillStyle = '#c88738';
      ctx.beginPath();
      ctx.ellipse(cx + 8, y + sz - 4.5, 13, 4.5, 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#dfa652';
      ctx.beginPath();
      ctx.ellipse(cx + 8, y + sz - 5, 11, 3.8, 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f5cb7b';
      ctx.fillRect(cx + 5, y + sz - 6, 5, 1.2);

    } else if (variant === 2) {
      // -------------------------------------------------------------
      // VARIANT 2: WEATHERED PYRAMIDAL OBELISK STELE (Solar Disc & Glyph)
      // -------------------------------------------------------------
      // Tapered stele body
      ctx.fillStyle = '#8c4f18'; // Shadow right
      ctx.beginPath();
      ctx.moveTo(cx - 8, y + sz - 6);
      ctx.lineTo(cx - 5, y + 10);
      ctx.lineTo(cx, y + 4); // Pyramidion tip
      ctx.lineTo(cx + 5, y + 10);
      ctx.lineTo(cx + 8, y + sz - 6);
      ctx.closePath();
      ctx.fill();

      // Sunlit front facet
      ctx.fillStyle = '#c88738';
      ctx.beginPath();
      ctx.moveTo(cx - 7, y + sz - 6);
      ctx.lineTo(cx - 4.5, y + 10);
      ctx.lineTo(cx, y + 4);
      ctx.lineTo(cx + 1, y + sz - 6);
      ctx.closePath();
      ctx.fill();

      // Top-left highlight facet (120°)
      ctx.fillStyle = '#f5cb7b';
      ctx.beginPath();
      ctx.moveTo(cx - 7, y + sz - 6);
      ctx.lineTo(cx - 4.5, y + 10);
      ctx.lineTo(cx, y + 4);
      ctx.lineTo(cx - 3, y + sz - 6);
      ctx.closePath();
      ctx.fill();

      // Tonal obelisk outline
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(cx - 8, y + sz - 6);
      ctx.lineTo(cx - 5, y + 10);
      ctx.lineTo(cx, y + 4);
      ctx.lineTo(cx + 5, y + 10);
      ctx.lineTo(cx + 8, y + sz - 6);
      ctx.closePath();
      ctx.stroke();

      // Carved Solar Disc & fraction bar relief with glowing gold veins
      ctx.fillStyle = '#8c4f18';
      ctx.beginPath();
      ctx.arc(cx - 1, y + 16, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(cx - 3, y + 21, 5, 1.2);
      ctx.fillRect(cx - 1, y + 24, 2, 2.5);

      // Glowing solar fraction core
      ctx.fillStyle = `rgba(253, 224, 71, ${solarGlow})`;
      ctx.beginPath();
      ctx.arc(cx - 1, y + 16, 1.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(cx - 2.5, y + 21.2, 4, 0.8);
      ctx.fillRect(cx - 0.7, y + 24.3, 1.4, 2);

      // Sandstone scree debris at foot of obelisk
      ctx.fillStyle = '#8c4f18';
      ctx.fillRect(cx + 5, y + sz - 5, 3.2, 2.2);
      ctx.fillRect(cx - 10, y + sz - 4, 2.8, 1.8);
      ctx.fillStyle = '#f5cb7b';
      ctx.fillRect(cx + 5, y + sz - 5, 1.2, 1.0);
      ctx.fillRect(cx - 10, y + sz - 4, 1.0, 0.9);

      // Windward sand accumulation drift wrapping obelisk base
      ctx.fillStyle = '#c88738';
      ctx.beginPath();
      ctx.ellipse(cx - 2, y + sz - 3.5, 11, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#dfa652';
      ctx.beginPath();
      ctx.ellipse(cx - 2, y + sz - 4, 9.5, 2.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f5cb7b';
      ctx.fillRect(cx - 5, y + sz - 4.8, 4, 1.2);

    } else {
      // -------------------------------------------------------------
      // VARIANT 0: FLUTED COLUMN DRUM WITH GLYPHS & FRACTURED CAPITAL
      // -------------------------------------------------------------
      // Sandstone pillar drum with 3-tone lighting and weather-beveled fractures
      ctx.fillStyle = '#8c4f18'; // Shaded right flank
      ctx.beginPath();
      ctx.roundRect(cx - 12, y + 10, 24, sz - 16, 4);
      ctx.fill();

      ctx.fillStyle = '#c88738'; // Midtone terracotta body
      ctx.fillRect(cx - 11, y + 12, 18, sz - 20);

      ctx.fillStyle = '#f5cb7b'; // Sunlit left facet (120°)
      ctx.fillRect(cx - 11, y + 12, 5.5, sz - 20);
      ctx.fillStyle = '#fae5a8'; // Specular ridge rim
      ctx.fillRect(cx - 10.5, y + 12, 1.8, sz - 20);

      // Classical vertical fluting grooves on column drum
      ctx.strokeStyle = '#8c4f18';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(cx - 5, y + 12);
      ctx.lineTo(cx - 5, y + sz - 8);
      ctx.moveTo(cx, y + 12);
      ctx.lineTo(cx, y + sz - 8);
      ctx.moveTo(cx + 5, y + 12);
      ctx.lineTo(cx + 5, y + sz - 8);
      ctx.stroke();

      // Reflected sand bounce light on bottom-right edge
      ctx.fillStyle = '#aa6824';
      ctx.fillRect(cx + 8, y + sz - 12, 3, 6);

      // Weathered crack fissure with chiseled edges
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx - 11, y + 16);
      ctx.lineTo(cx - 6, y + 21);
      ctx.lineTo(cx - 3, y + 19);
      ctx.stroke();

      // Tonal column outline in dark terracotta (#451a03)
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.roundRect(cx - 12, y + 10, 24, sz - 16, 4);
      ctx.stroke();

      // Carved sacred fraction glyphs on stone with glowing golden vein inlay
      ctx.fillStyle = '#8c4f18';
      ctx.fillRect(cx - 4, y + 23, 8, 1.5);
      ctx.fillRect(cx - 1, y + 19, 2, 3);
      ctx.fillRect(cx - 1, y + 26, 2, 3);

      // Glowing gold hieroglyph inlay
      ctx.fillStyle = `rgba(253, 224, 71, ${solarGlow})`;
      ctx.fillRect(cx - 3.5, y + 23.3, 7, 0.9);
      ctx.fillRect(cx - 0.7, y + 19.3, 1.4, 2.4);
      ctx.fillRect(cx - 0.7, y + 26.3, 1.4, 2.4);

      // Fallen carved capital stone block embedded into the dune
      ctx.fillStyle = '#8c4f18';
      ctx.fillRect(cx + 7, y + sz - 10, 8, 6);
      ctx.fillStyle = '#c88738';
      ctx.fillRect(cx + 7.5, y + sz - 9.5, 6, 4.5);
      ctx.fillStyle = '#f5cb7b';
      ctx.fillRect(cx + 7.5, y + sz - 9.5, 2, 4.5);
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 0.9;
      ctx.strokeRect(cx + 7, y + sz - 10, 8, 6);

      // Scattered sandstone scree pebbles
      ctx.fillStyle = '#8c4f18';
      ctx.fillRect(cx - 14, y + sz - 6, 3, 2);
      ctx.fillStyle = '#f5cb7b';
      ctx.fillRect(cx - 14, y + sz - 6, 1.2, 1);

      // Sand drift wrapping around the column drum base
      ctx.fillStyle = '#c88738';
      ctx.beginPath();
      ctx.ellipse(cx - 3, y + sz - 3.5, 11, 3.2, -0.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#dfa652';
      ctx.beginPath();
      ctx.ellipse(cx - 4, y + sz - 4, 9.5, 2.6, -0.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f5cb7b';
      ctx.fillRect(cx - 7, y + sz - 4.8, 4, 1.2);
    }

    ctx.restore();
  }

  // Volcanic Fire Crystal Formations with 3 Distinct Mineralogical Variants:
  // Variant 0: Prismatic Tri-Crystal Spire with Amber/Garnet Ridge Facets
  // Variant 1: Twin Fire Quartz Column with Molten Magma Seep Droplets
  // Variant 2: Radiating Geode Cluster with Prismatic Spikes & Deep Garnet Core Glow
  private desenharCristalLava(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number, seed = 0): void {
    ctx.save();
    const cx = x + sz / 2;
    const cy = y + sz / 2;
    const variant = seed % 3;
    const time = Date.now() / 240;
    const pulse = Math.sin(time + seed) * 0.15 + 1.0;

    // Soft radiant heat aura on surrounding ground and air
    const halo = ctx.createRadialGradient(cx, cy, 2, cx, cy, 24 * pulse);
    halo.addColorStop(0, 'rgba(254, 240, 138, 0.45)');
    halo.addColorStop(0.35, 'rgba(249, 115, 22, 0.25)');
    halo.addColorStop(0.75, 'rgba(220, 38, 38, 0.08)');
    halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, 24 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // Basalt obsidian crag base with 120° directional shadow
    ctx.fillStyle = 'rgba(20, 10, 8, 0.35)';
    ctx.beginPath();
    ctx.ellipse(cx + 2.5, y + sz - 4, 18, 6, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(20, 10, 8, 0.55)';
    ctx.beginPath();
    ctx.ellipse(cx, y + sz - 5, 12, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Obsidian base rock with chiseled facets
    ctx.fillStyle = '#0c0a09';
    ctx.beginPath();
    ctx.ellipse(cx, y + sz - 6, 14, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#292524'; // Top-left specular rim on obsidian
    ctx.beginPath();
    ctx.ellipse(cx - 3, y + sz - 7, 7, 2.5, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1c1917';
    ctx.lineWidth = 1.0;
    ctx.stroke();

    // Volcanic cinder & ash bedding skirt with magma floor reflection bounce
    ctx.fillStyle = '#1c1917';
    ctx.beginPath();
    ctx.ellipse(cx, y + sz - 4.5, 15, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(239, 68, 68, 0.18)';
    ctx.fillRect(cx - 8, y + sz - 5, 16, 1.5);

    if (variant === 1) {
      // -------------------------------------------------------------
      // VARIANT 1: TWIN FIRE QUARTZ COLUMNS (Tall Vertical + Angled Companion)
      // -------------------------------------------------------------
      const drawShard = (sx: number, sy: number, sw: number, sh: number, angle: number) => {
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(angle);

        // Right shadow facet
        ctx.fillStyle = '#7c2d12';
        ctx.beginPath();
        ctx.moveTo(0, -sh * pulse);
        ctx.lineTo(sw * 0.5, 0);
        ctx.lineTo(0, 4);
        ctx.closePath();
        ctx.fill();

        // Midtone orange face
        ctx.fillStyle = '#ea580c';
        ctx.beginPath();
        ctx.moveTo(0, -sh * pulse);
        ctx.lineTo(0, 4);
        ctx.lineTo(-sw * 0.5, 0);
        ctx.closePath();
        ctx.fill();

        // Sunlit yellow facet
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.moveTo(0, -sh * pulse);
        ctx.lineTo(-sw * 0.4, 0);
        ctx.lineTo(-sw * 0.15, -sh * 0.4);
        ctx.closePath();
        ctx.fill();

        // Outline
        ctx.strokeStyle = '#7c2d12';
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(0, -sh * pulse);
        ctx.lineTo(sw * 0.5, 0);
        ctx.lineTo(0, 4);
        ctx.lineTo(-sw * 0.5, 0);
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
      };

      drawShard(cx - 3, cy + 4, 13, 22, -0.08); // Primary tall quartz
      drawShard(cx + 7, cy + 5, 9, 15, 0.25);  // Angled companion quartz

      // Bubbling molten droplet at base
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(cx - 6, y + sz - 6, 2, 0, Math.PI * 2);
      ctx.fill();

    } else if (variant === 2) {
      // -------------------------------------------------------------
      // VARIANT 2: RADIATING GEODE CLUSTER (Prismatic Spikes & Deep Garnet Glow)
      // -------------------------------------------------------------
      // Garnet core glow
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 2, 8, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      // 4 Radiating crystal spikes
      const angles = [-0.4, -0.15, 0.2, 0.5];
      const lengths = [16, 21, 18, 14];
      for (let k = 0; k < 4; k++) {
        const a = angles[k];
        const len = lengths[k] * pulse;
        ctx.save();
        ctx.translate(cx, cy + 3);
        ctx.rotate(a);
        ctx.fillStyle = '#ea580c';
        ctx.beginPath();
        ctx.moveTo(0, -len);
        ctx.lineTo(3.5, 0);
        ctx.lineTo(-3.5, 0);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.moveTo(0, -len);
        ctx.lineTo(0, 0);
        ctx.lineTo(-3.5, 0);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#7c2d12';
        ctx.lineWidth = 0.9;
        ctx.stroke();
        ctx.restore();
      }

    } else {
      // -------------------------------------------------------------
      // VARIANT 0: PRISMATIC TRI-CRYSTAL SPIRE (Amber/Garnet Ridge Facets)
      // -------------------------------------------------------------
      // Prismatic crystalline shards with 3-tone facet lighting & crisp edge lines
      // Dark right facet (shadow)
      ctx.fillStyle = '#7c2d12';
      ctx.beginPath();
      ctx.moveTo(cx, cy - 18 * pulse);
      ctx.lineTo(cx + 9 * pulse, cy + 4);
      ctx.lineTo(cx, cy + 10);
      ctx.closePath();
      ctx.fill();

      // Glowing orange midtone facet
      ctx.fillStyle = '#ea580c';
      ctx.beginPath();
      ctx.moveTo(cx, cy - 18 * pulse);
      ctx.lineTo(cx, cy + 10);
      ctx.lineTo(cx - 9 * pulse, cy + 4);
      ctx.closePath();
      ctx.fill();

      // Sunlit bright yellow face (120° light vector)
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(cx, cy - 18 * pulse);
      ctx.lineTo(cx - 3, cy - 4);
      ctx.lineTo(cx - 8 * pulse, cy + 4);
      ctx.closePath();
      ctx.fill();

      // White-hot crystal specular core
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.moveTo(cx, cy - 18 * pulse);
      ctx.lineTo(cx - 1.5, cy - 6);
      ctx.lineTo(cx - 5, cy + 1);
      ctx.closePath();
      ctx.fill();

      // Tonal crystal contour lines (amber/garnet #9a3412) defining facet ridges
      ctx.strokeStyle = '#7c2d12';
      ctx.lineWidth = 1.1;
      ctx.lineJoin = 'miter';
      ctx.beginPath();
      ctx.moveTo(cx, cy - 18 * pulse);
      ctx.lineTo(cx + 9 * pulse, cy + 4);
      ctx.lineTo(cx, cy + 10);
      ctx.lineTo(cx - 9 * pulse, cy + 4);
      ctx.closePath();
      ctx.stroke();
      // Central facet ridge line
      ctx.beginPath();
      ctx.moveTo(cx, cy - 18 * pulse);
      ctx.lineTo(cx, cy + 10);
      ctx.stroke();
    }

    ctx.restore();
  }

  // Tropical Marine Coral Formations with 3 Distinct Oceanographic Variants:
  // Variant 0: Staghorn Branching Coral with Bioluminescent Cyan Polyps (Electric Magenta)
  // Variant 1: Layered Acropora Table Shelf Coral with Swimming Neon Damselfish
  // Variant 2: Coral-Orange Pillar/Brain Coral with Pearlescent Scallop Shell at Base
  private desenharCoral(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number, seed = 0): void {
    ctx.save();
    const cx = x + sz / 2;
    const variant = seed % 3;

    // Contact shadow in deep marine teal (120° offset)
    ctx.fillStyle = 'rgba(8, 51, 68, 0.25)';
    ctx.beginPath();
    ctx.ellipse(cx + 2.5, y + sz - 2.5, 17, 5.5, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(8, 51, 68, 0.45)';
    ctx.beginPath();
    ctx.ellipse(cx, y + sz - 3, 9, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Soft aquatic sand bedding & water caustic contact rings around coral base
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.ellipse(cx, y + sz - 3.5, 13, 5, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Base rock anchor
    ctx.fillStyle = '#155e75';
    ctx.beginPath();
    ctx.ellipse(cx, y + sz - 4, 8, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#083344';
    ctx.lineWidth = 0.9;
    ctx.stroke();

    if (variant === 1) {
      // -------------------------------------------------------------
      // VARIANT 1: LAYERED ACROPORA TABLE SHELF CORAL + NEON FISH
      // -------------------------------------------------------------
      // 3 horizontal stepped coral plates
      const drawShelf = (sy: number, sw: number, sh: number, offsetX: number) => {
        // Under-shelf shadow
        ctx.fillStyle = '#0f766e';
        ctx.beginPath();
        ctx.ellipse(cx + offsetX + 1, sy + 1, sw, sh, 0, 0, Math.PI * 2);
        ctx.fill();

        // Turquoise shelf body
        ctx.fillStyle = '#06b6d4';
        ctx.beginPath();
        ctx.ellipse(cx + offsetX, sy, sw, sh, 0, 0, Math.PI * 2);
        ctx.fill();

        // Sunlit rim (120°)
        ctx.strokeStyle = '#67e8f9';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.ellipse(cx + offsetX - 1, sy - 0.5, sw * 0.9, sh * 0.8, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Tonal outline
        ctx.strokeStyle = '#134e4a';
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.ellipse(cx + offsetX, sy, sw, sh, 0, 0, Math.PI * 2);
        ctx.stroke();
      };

      // Central pedestal stalk
      ctx.fillStyle = '#0d9488';
      ctx.fillRect(cx - 3, y + sz - 24, 6, 20);
      ctx.strokeStyle = '#115e59';
      ctx.lineWidth = 1.0;
      ctx.strokeRect(cx - 3, y + sz - 24, 6, 20);

      drawShelf(y + sz - 10, 15, 5, 2);
      drawShelf(y + sz - 18, 12, 4.5, -3);
      drawShelf(y + sz - 25, 9, 3.8, 1);

      // Tiny swimming neon damselfish circling the coral
      const time = Date.now() / 800;
      const fishX = cx + Math.cos(time) * 16;
      const fishY = y + sz - 22 + Math.sin(time * 2) * 4;
      ctx.fillStyle = '#facc15'; // Golden-yellow tail
      ctx.fillRect(fishX - 3, fishY - 1, 2, 2);
      ctx.fillStyle = '#38bdf8'; // Electric blue body
      ctx.beginPath();
      ctx.ellipse(fishX, fishY, 3.2, 1.8, 0, 0, Math.PI * 2);
      ctx.fill();

    } else if (variant === 2) {
      // -------------------------------------------------------------
      // VARIANT 2: CORAL-ORANGE PILLAR / BRAIN CORAL WITH SCALLOP SHELL
      // -------------------------------------------------------------
      // Rounded brain coral dome
      ctx.fillStyle = '#9a3412'; // Shadow underside
      ctx.beginPath();
      ctx.ellipse(cx, y + sz - 14, 13, 11, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ea580c'; // Coral-orange midtone
      ctx.beginPath();
      ctx.ellipse(cx - 0.8, y + sz - 15, 12, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fed7aa'; // Sunlit crest (120°)
      ctx.beginPath();
      ctx.ellipse(cx - 3, y + sz - 18, 7, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Brain coral undulating gyri labyrinth grooves
      ctx.strokeStyle = '#9a3412';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(cx - 8, y + sz - 14);
      ctx.quadraticCurveTo(cx - 4, y + sz - 19, cx, y + sz - 14);
      ctx.quadraticCurveTo(cx + 4, y + sz - 10, cx + 8, y + sz - 14);
      ctx.moveTo(cx - 6, y + sz - 10);
      ctx.quadraticCurveTo(cx - 2, y + sz - 14, cx + 3, y + sz - 10);
      ctx.stroke();

      // Tonal brain coral outline
      ctx.strokeStyle = '#7c2d12';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(cx, y + sz - 14, 13, 11, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Pearlescent scallop shell resting at base
      const shellX = cx + 8;
      const shellY = y + sz - 5;
      ctx.fillStyle = '#fce7f3';
      ctx.beginPath();
      ctx.arc(shellX, shellY, 4, Math.PI, 0);
      ctx.lineTo(shellX, shellY + 2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#db2777';
      ctx.lineWidth = 0.8;
      ctx.stroke();

    } else {
      // -------------------------------------------------------------
      // VARIANT 0: STAGHORN BRANCHING CORAL WITH CYAN POLYPS
      // -------------------------------------------------------------
      // Electric magenta branching coral with organic curved bifurcations
      ctx.strokeStyle = '#831843'; // Under-side branch shadow
      ctx.lineWidth = 4.8;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(cx + 1, y + sz - 5);
      ctx.quadraticCurveTo(cx + 1, y + sz - 14, cx + 1, y + sz - 17);
      ctx.quadraticCurveTo(cx - 4, y + sz - 21, cx - 9, y + sz - 25);
      ctx.moveTo(cx + 1, y + sz - 17);
      ctx.quadraticCurveTo(cx + 6, y + sz - 20, cx + 11, y + sz - 23);
      ctx.stroke();

      ctx.strokeStyle = '#db2777'; // Main vibrant magenta
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.moveTo(cx, y + sz - 5);
      ctx.quadraticCurveTo(cx, y + sz - 14, cx, y + sz - 18);
      ctx.quadraticCurveTo(cx - 5, y + sz - 22, cx - 10, y + sz - 26);
      ctx.moveTo(cx, y + sz - 18);
      ctx.quadraticCurveTo(cx + 5, y + sz - 21, cx + 10, y + sz - 24);
      ctx.stroke();

      ctx.strokeStyle = '#f472b6'; // Sunlit left rim (120°)
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(cx - 1, y + sz - 5);
      ctx.quadraticCurveTo(cx - 1, y + sz - 14, cx - 1, y + sz - 19);
      ctx.quadraticCurveTo(cx - 6, y + sz - 23, cx - 11, y + sz - 27);
      ctx.stroke();

      // Fine tonal outline for coral structure
      ctx.strokeStyle = '#500724';
      ctx.lineWidth = 0.9;
      ctx.stroke();

      // Branch tips with glowing turquoise polyps with cup ring borders
      const drawPolyp = (px: number, py: number) => {
        ctx.fillStyle = '#0891b2'; // Polyp base cup
        ctx.beginPath();
        ctx.arc(px, py, 3.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#22d3ee'; // Sunlit glowing core
        ctx.beginPath();
        ctx.arc(px - 0.5, py - 0.5, 2.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff'; // Specular pearl sparkle (120°)
        ctx.beginPath();
        ctx.arc(px - 1, py - 1, 0.9, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#0e7490';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.arc(px, py, 3.2, 0, Math.PI * 2);
        ctx.stroke();
      };

      drawPolyp(cx - 10, y + sz - 26);
      drawPolyp(cx + 10, y + sz - 24);
      drawPolyp(cx, y + sz - 22);
    }

    ctx.restore();
  }

  private desenharEstrelaDoMar(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number): void {
    ctx.save();
    const cx = x + sz / 2;
    const cy = y + sz / 2;

    // Contact shadow
    ctx.fillStyle = 'rgba(8, 51, 68, 0.22)';
    ctx.beginPath();
    ctx.ellipse(cx + 1.5, cy + 1.5, 8.5, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // 5-pointed starfish body with organic rounded arm tips and 120° light
    ctx.fillStyle = '#9f1239'; // Deep shadow underside
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const angle = (i * Math.PI * 2) / 5 - Math.PI / 2;
      ctx.lineTo(cx + Math.cos(angle) * 8.5, cy + Math.sin(angle) * 8.5);
      const inner = angle + Math.PI / 5;
      ctx.lineTo(cx + Math.cos(inner) * 3.8, cy + Math.sin(inner) * 3.8);
    }
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#fb7185'; // Sunlit body
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const angle = (i * Math.PI * 2) / 5 - Math.PI / 2;
      ctx.lineTo(cx - 0.5 + Math.cos(angle) * 7.2, cy - 0.5 + Math.sin(angle) * 7.2);
      const inner = angle + Math.PI / 5;
      ctx.lineTo(cx - 0.5 + Math.cos(inner) * 3.2, cy - 0.5 + Math.sin(inner) * 3.2);
    }
    ctx.closePath();
    ctx.fill();

    // Central disc tubercles and fine tonal outline
    ctx.strokeStyle = '#881337';
    ctx.lineWidth = 0.9;
    ctx.stroke();

    ctx.fillStyle = '#ffe4e6';
    ctx.beginPath();
    ctx.arc(cx - 0.5, cy - 0.5, 1.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private desenharFossil(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number): void {
    ctx.save();
    const cx = x + sz / 2;
    const cy = y + sz / 2;

    // Sand shadow
    ctx.fillStyle = 'rgba(120, 53, 15, 0.22)';
    ctx.beginPath();
    ctx.ellipse(cx + 1.5, cy + 1.5, 9.5, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Limestone pebble with 120° bevel and clean stone contour
    ctx.fillStyle = '#78716c'; // Shadow rim
    ctx.beginPath();
    ctx.ellipse(cx, cy, 9, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#d6d3d1'; // Midtone
    ctx.beginPath();
    ctx.ellipse(cx - 0.8, cy - 0.8, 8, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f5f5f4'; // Sunlit crest
    ctx.beginPath();
    ctx.ellipse(cx - 2, cy - 1.5, 4.5, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#57534e';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 9, 7, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Carved ammonite fossil spiral with individual septa chamber ribs
    ctx.strokeStyle = '#44403c';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 1.6);
    ctx.arc(cx + 1, cy, 2.5, 0, Math.PI);
    ctx.stroke();

    // Septa chamber tick marks
    ctx.strokeStyle = '#78716c';
    ctx.lineWidth = 0.8;
    for (let a = 0; a < Math.PI * 1.5; a += Math.PI / 4) {
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 3, cy + Math.sin(a) * 3);
      ctx.lineTo(cx + Math.cos(a) * 5, cy + Math.sin(a) * 5);
      ctx.stroke();
    }

    ctx.restore();
  }

  // Waymarker Signposts with 3 Distinct Architectural Variants:
  // Variant 0: Single Rustic Directional Arrow Signboard with Iron Mounting Rivets
  // Variant 1: Crossroads Double Staggered Signpost with Opposing Direction Arms & Fraction Marks
  // Variant 2: Traditional Stone Michishirube Roadside Trail Marker Pillar with Carved Kanji
  private desenharPlacaSinal(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number, seed = 0): void {
    ctx.save();
    const cx = x + sz / 2;
    const variant = seed % 3;

    // Micro-tilt based on seed for organic hand-placed signpost feel (±1.8 degrees)
    const tilt = ((seed % 7) - 3) * 0.01;
    if (Math.abs(tilt) > 0.001) {
      ctx.translate(cx, y + sz - 3);
      ctx.rotate(tilt);
      ctx.translate(-cx, -(y + sz - 3));
    }

    // Contact shadow offset down-right towards 120° light
    ctx.fillStyle = 'rgba(15, 23, 42, 0.2)';
    ctx.beginPath();
    ctx.ellipse(cx + 2.5, y + sz - 2.5, 11, 4.5, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.4)';
    ctx.beginPath();
    ctx.ellipse(cx, y + sz - 3, 6, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Ground anchoring: Kutsugi-ishi smooth river stones and turf tufts around post base
    ctx.fillStyle = '#334155'; // Stone body shadow
    ctx.beginPath();
    ctx.ellipse(cx - 5, y + sz - 3, 3.5, 1.8, -0.1, 0, Math.PI * 2);
    ctx.ellipse(cx + 5.5, y + sz - 3.2, 3.2, 1.6, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#64748b'; // Stone sunlit top
    ctx.beginPath();
    ctx.ellipse(cx - 5.5, y + sz - 3.6, 2.4, 1.1, -0.1, 0, Math.PI * 2);
    ctx.ellipse(cx + 5, y + sz - 3.8, 2.2, 1.0, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.ellipse(cx - 5, y + sz - 3, 3.5, 1.8, -0.1, 0, Math.PI * 2);
    ctx.ellipse(cx + 5.5, y + sz - 3.2, 3.2, 1.6, 0.08, 0, Math.PI * 2);
    ctx.stroke();

    // Vibrant blade tufts embedding the post into the ground
    ctx.fillStyle = '#166534';
    ctx.beginPath();
    ctx.moveTo(cx - 8, y + sz - 2); ctx.lineTo(cx - 9.5, y + sz - 6); ctx.lineTo(cx - 7, y + sz - 3);
    ctx.moveTo(cx + 7, y + sz - 2); ctx.lineTo(cx + 8.5, y + sz - 6); ctx.lineTo(cx + 6, y + sz - 3);
    ctx.fill();
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(cx - 9.5, y + sz - 6, 1, 1.2);
    ctx.fillRect(cx + 8.5, y + sz - 6, 1, 1.2);

    if (variant === 1) {
      // -------------------------------------------------------------
      // VARIANT 1: CROSSROADS DOUBLE STAGGERED SIGNPOST (Opposing Arms)
      // -------------------------------------------------------------
      // Wood post
      ctx.fillStyle = '#291811';
      ctx.fillRect(cx - 2.5, y + sz - 28, 5, 26);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(cx - 2.5, y + sz - 28, 3.5, 26);
      ctx.fillStyle = '#b45309';
      ctx.fillRect(cx - 2.5, y + sz - 28, 1.2, 26);
      ctx.strokeStyle = '#1c0f09';
      ctx.lineWidth = 1.0;
      ctx.strokeRect(cx - 2.5, y + sz - 28, 5, 26);

      // Upper arm pointing RIGHT
      ctx.fillStyle = '#451a03';
      ctx.beginPath();
      ctx.moveTo(cx - 8, y + sz - 29);
      ctx.lineTo(cx + 9, y + sz - 29);
      ctx.lineTo(cx + 13, y + sz - 26);
      ctx.lineTo(cx + 9, y + sz - 23);
      ctx.lineTo(cx - 8, y + sz - 23);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#92400e';
      ctx.beginPath();
      ctx.moveTo(cx - 7, y + sz - 28.5);
      ctx.lineTo(cx + 8, y + sz - 28.5);
      ctx.lineTo(cx + 12, y + sz - 26);
      ctx.lineTo(cx + 8, y + sz - 23.5);
      ctx.lineTo(cx - 7, y + sz - 23.5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(cx - 5, y + sz - 27, 8, 1.5);
      ctx.strokeStyle = '#1c0f09';
      ctx.lineWidth = 0.9;
      ctx.stroke();

      // Lower arm pointing LEFT
      ctx.fillStyle = '#451a03';
      ctx.beginPath();
      ctx.moveTo(cx + 8, y + sz - 21);
      ctx.lineTo(cx - 9, y + sz - 21);
      ctx.lineTo(cx - 13, y + sz - 18);
      ctx.lineTo(cx - 9, y + sz - 15);
      ctx.lineTo(cx + 8, y + sz - 15);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#92400e';
      ctx.beginPath();
      ctx.moveTo(cx + 7, y + sz - 20.5);
      ctx.lineTo(cx - 8, y + sz - 20.5);
      ctx.lineTo(cx - 12, y + sz - 18);
      ctx.lineTo(cx - 8, y + sz - 15.5);
      ctx.lineTo(cx + 7, y + sz - 15.5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(cx - 3, y + sz - 19, 8, 1.5);
      ctx.strokeStyle = '#1c0f09';
      ctx.lineWidth = 0.9;
      ctx.stroke();

    } else if (variant === 2) {
      // -------------------------------------------------------------
      // VARIANT 2: TRADITIONAL STONE MICHISHIRUBE (Roadside Trail Marker)
      // -------------------------------------------------------------
      // Dressed granite square pillar with bevelled apex
      ctx.fillStyle = '#1e293b'; // Shadow right
      ctx.beginPath();
      ctx.moveTo(cx - 5, y + sz - 3);
      ctx.lineTo(cx - 5, y + sz - 22);
      ctx.lineTo(cx, y + sz - 25);
      ctx.lineTo(cx + 5, y + sz - 22);
      ctx.lineTo(cx + 5, y + sz - 3);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#475569'; // Midtone stone
      ctx.beginPath();
      ctx.moveTo(cx - 4.5, y + sz - 3.5);
      ctx.lineTo(cx - 4.5, y + sz - 21.5);
      ctx.lineTo(cx, y + sz - 24.5);
      ctx.lineTo(cx + 1, y + sz - 3.5);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#94a3b8'; // Sunlit left rim (120°)
      ctx.fillRect(cx - 4.5, y + sz - 21, 1.8, 17);

      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(cx - 5, y + sz - 3);
      ctx.lineTo(cx - 5, y + sz - 22);
      ctx.lineTo(cx, y + sz - 25);
      ctx.lineTo(cx + 5, y + sz - 22);
      ctx.lineTo(cx + 5, y + sz - 3);
      ctx.closePath();
      ctx.stroke();

      // Carved Kanji trail inscription lines (Kanji for Way/Path 道)
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(cx - 2, y + sz - 18, 4, 1.2);
      ctx.fillRect(cx - 0.5, y + sz - 18, 1.2, 7);
      ctx.fillRect(cx - 2.5, y + sz - 14, 5, 1.2);
      ctx.fillRect(cx - 2, y + sz - 11, 4, 1.2);

      // Velvet moss patch at stone base
      ctx.fillStyle = '#84cc16';
      ctx.beginPath();
      ctx.arc(cx - 3, y + sz - 4, 2, 0, Math.PI * 2);
      ctx.fill();

    } else {
      // -------------------------------------------------------------
      // VARIANT 0: SINGLE WOODEN DIRECTIONAL ARROW SIGNBOARD
      // -------------------------------------------------------------
      // Wood post with cylindrical 120° lighting and fine wood contour
      ctx.fillStyle = '#291811'; // Shadow right
      ctx.fillRect(cx - 2.5, y + sz - 22, 5, 20);
      ctx.fillStyle = '#78350f'; // Midtone body
      ctx.fillRect(cx - 2.5, y + sz - 22, 3.5, 20);
      ctx.fillStyle = '#b45309'; // Sunlit left edge (120°)
      ctx.fillRect(cx - 2.5, y + sz - 22, 1.2, 20);
      ctx.strokeStyle = '#1c0f09';
      ctx.lineWidth = 1.0;
      ctx.strokeRect(cx - 2.5, y + sz - 22, 5, 20);

      // Drop shadow cast by signboard onto post
      ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
      ctx.fillRect(cx - 2.5, y + sz - 18, 5, 3);

      // Carved signboard with bevel lighting and pointed arrow tip
      ctx.fillStyle = '#451a03'; // Signboard bottom/right shadow
      ctx.beginPath();
      ctx.moveTo(cx - 14, y + sz - 26);
      ctx.lineTo(cx + 8, y + sz - 26);
      ctx.lineTo(cx + 13, y + sz - 22);
      ctx.lineTo(cx + 8, y + sz - 18);
      ctx.lineTo(cx - 14, y + sz - 18);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#92400e'; // Signboard face
      ctx.beginPath();
      ctx.moveTo(cx - 13, y + sz - 25);
      ctx.lineTo(cx + 7, y + sz - 25);
      ctx.lineTo(cx + 12, y + sz - 22);
      ctx.lineTo(cx + 7, y + sz - 19);
      ctx.lineTo(cx - 13, y + sz - 19);
      ctx.closePath();
      ctx.fill();

      // Sunlit top-left bevel (120°)
      ctx.fillStyle = '#d97706';
      ctx.fillRect(cx - 13, y + sz - 26, 21, 1.2);

      // Tonal signboard outline
      ctx.strokeStyle = '#1c0f09';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(cx - 14, y + sz - 26);
      ctx.lineTo(cx + 8, y + sz - 26);
      ctx.lineTo(cx + 13, y + sz - 22);
      ctx.lineTo(cx + 8, y + sz - 18);
      ctx.lineTo(cx - 14, y + sz - 18);
      ctx.closePath();
      ctx.stroke();

      // Two iron mounting nails/rivets with specular glints
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(cx - 1, y + sz - 23, 1.0, 0, Math.PI * 2);
      ctx.arc(cx - 1, y + sz - 20.5, 1.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(cx - 1.4, y + sz - 23.4, 0.6, 0.6);
      ctx.fillRect(cx - 1.4, y + sz - 20.9, 0.6, 0.6);

      // Carved gold indicator arrow & path line
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.moveTo(cx + 8, y + sz - 22);
      ctx.lineTo(cx + 4, y + sz - 24.5);
      ctx.lineTo(cx + 4, y + sz - 19.5);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(cx - 10, y + sz - 23, 12, 1.8);
    }

    ctx.restore();
  }

  // Multi-Layered Floating Water Lily with Radial Leaf Veins & Petal Contours
  private desenharLotus(ctx: CanvasRenderingContext2D, x: number, y: number, fase: number): void {
    ctx.save();
    const time = Date.now() / 1100;
    const osc = Math.sin(time + fase) * 1.8;
    const tilt = Math.cos(time * 0.85 + fase) * 0.032;
    const cx = x + 24;
    const cy = y + 24 + osc;

    ctx.translate(cx, cy);
    ctx.rotate(tilt);
    ctx.translate(-cx, -cy);

    // Soft water caustics ring and shadow under lily pad
    ctx.strokeStyle = 'rgba(103, 232, 249, 0.28)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 1.5, 16, 9.5, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(8, 51, 68, 0.35)';
    ctx.beginPath();
    ctx.ellipse(cx + 1.5, cy + 2, 14, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sculpted green lily pad with organic V-notch cutout, lobe rims, and 120° light
    ctx.fillStyle = '#064e3b'; // Pad shadow underside
    ctx.beginPath();
    ctx.ellipse(cx, cy, 14, 8.5, 0, 0.12, Math.PI * 1.88);
    ctx.lineTo(cx - 0.5, cy);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#15803d'; // Lush pad body
    ctx.beginPath();
    ctx.ellipse(cx - 0.8, cy - 0.5, 13, 7.8, 0, 0.12, Math.PI * 1.88);
    ctx.lineTo(cx - 0.8, cy - 0.5);
    ctx.closePath();
    ctx.fill();

    // Sunlit left rim (120° light vector)
    ctx.fillStyle = '#2ea36f';
    ctx.beginPath();
    ctx.ellipse(cx - 5.5, cy - 2, 5.5, 3.2, -0.15, 0, Math.PI * 2);
    ctx.fill();

    // Branching radial leaf veins radiating from petiole center
    ctx.strokeStyle = '#166534';
    ctx.lineWidth = 0.85;
    for (let a = 0.25; a < Math.PI * 1.85; a += Math.PI / 4.5) {
      ctx.beginPath();
      ctx.moveTo(cx - 0.8, cy - 0.5);
      const ex = cx - 0.8 + Math.cos(a) * 11.5;
      const ey = cy - 0.5 + Math.sin(a) * 6.8;
      ctx.lineTo(ex, ey);
      // Forked capillary vein
      ctx.lineTo(ex + Math.cos(a + 0.3) * 2, ey + Math.sin(a + 0.3) * 1.2);
      ctx.stroke();
    }

    // Tonal pad contour
    ctx.strokeStyle = '#064e3b';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 14, 8.5, 0, 0.12, Math.PI * 1.88);
    ctx.lineTo(cx, cy);
    ctx.closePath();
    ctx.stroke();

    // Shimmering morning dewdrops on pad with specular gleam
    const drawDewdrop = (dx: number, dy: number, r: number) => {
      ctx.fillStyle = 'rgba(2, 44, 34, 0.4)';
      ctx.beginPath(); ctx.ellipse(dx + 0.5, dy + 0.8, r * 1.2, r * 0.8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.beginPath(); ctx.arc(dx, dy, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(dx - r * 0.4, dy - r * 0.5, r * 0.8, r * 0.8);
    };
    drawDewdrop(cx + 5, cy - 2.5, 1.8);
    drawDewdrop(cx - 3, cy + 3, 1.2);

    // Flower contact drop shadow cast onto pad
    ctx.fillStyle = 'rgba(6, 78, 59, 0.45)';
    ctx.beginPath();
    ctx.ellipse(cx + 1, cy - 1.5, 6.5, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Multi-Layered Sacred Lotus Blossom with pointed petal tips and 120° light
    // 1. Outer deep carmine base petals
    ctx.fillStyle = '#9d174d';
    ctx.beginPath();
    ctx.ellipse(cx - 4, cy - 1.5, 4.2, 3, -0.3, 0, Math.PI * 2);
    ctx.ellipse(cx + 4, cy - 1.5, 4.2, 3, 0.3, 0, Math.PI * 2);
    ctx.ellipse(cx, cy - 3.5, 5.2, 3.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // 2. Midtone pink intermediate petals
    ctx.fillStyle = '#db2777';
    ctx.beginPath();
    ctx.ellipse(cx - 3, cy - 2.8, 3.8, 3.2, -0.2, 0, Math.PI * 2);
    ctx.ellipse(cx + 3, cy - 2.8, 3.8, 3.2, 0.2, 0, Math.PI * 2);
    ctx.ellipse(cx, cy - 5, 4.2, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // 3. Inner sunlit pearl-white and pale-pink upright petals (120°)
    ctx.fillStyle = '#fce7f3';
    ctx.beginPath();
    ctx.ellipse(cx - 2.2, cy - 4.5, 3.2, 3.5, -0.15, 0, Math.PI * 2);
    ctx.ellipse(cx + 1.8, cy - 4.5, 3.2, 3.5, 0.15, 0, Math.PI * 2);
    ctx.ellipse(cx - 0.4, cy - 6.8, 3.2, 3.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pure white petal tips with sharp crests
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(cx - 0.4, cy - 10.5);
    ctx.lineTo(cx - 1.8, cy - 6.5);
    ctx.lineTo(cx + 1.0, cy - 6.5);
    ctx.closePath();
    ctx.fill();

    // Tonal rose petal contour
    ctx.strokeStyle = '#831843';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.ellipse(cx - 2.2, cy - 4.5, 3.2, 3.5, -0.15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx + 1.8, cy - 4.5, 3.2, 3.5, 0.15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx - 0.4, cy - 6.8, 3.2, 3.8, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Golden seed receptacle (torus) nestled in the center
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(cx, cy - 4.5, 2.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#78350f';
    ctx.fillRect(cx - 0.8, cy - 4.8, 1.6, 1.2);

    ctx.restore();
  }

  // Traditional Japanese Wooden Sampan Boat with Cedar Strakes & Bamboo Awning
  private desenharBarco(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number): void {
    ctx.save();
    const time = Date.now() / 1200;
    const sway = Math.sin(time + x * 0.04) * 2.2;
    const roll = Math.cos(time * 0.9 + x * 0.04) * 0.024;
    ctx.translate(x + sz / 2, y + sz / 2 + sway);
    ctx.rotate(roll);

    // Dynamic expanding water ripples around hull
    const ripplePhase = (time * 1.5) % 1;
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.45 * (1 - ripplePhase)})`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(1, 8.5, 18 + ripplePhase * 6, 5 + ripplePhase * 2, 0.05, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.ellipse(1, 8.5, 20, 6, 0.05, 0, Math.PI * 2);
    ctx.stroke();

    // Water contact shadow under boat keel
    ctx.fillStyle = 'rgba(8, 51, 68, 0.35)';
    ctx.beginPath();
    ctx.ellipse(2, 7, 16, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cedar hull with authentic curved bow and stern silhouettes
    ctx.fillStyle = '#291811'; // Keel shadow
    ctx.beginPath();
    ctx.moveTo(-17, 0);
    ctx.quadraticCurveTo(0, 3, 17, 0);
    ctx.lineTo(13, 9);
    ctx.quadraticCurveTo(0, 10, -13, 9);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#451a03'; // Hull face
    ctx.beginPath();
    ctx.moveTo(-16, 0);
    ctx.quadraticCurveTo(0, 2.5, 16, 0);
    ctx.lineTo(12, 7.5);
    ctx.quadraticCurveTo(0, 8.5, -12, 7.5);
    ctx.closePath();
    ctx.fill();

    // Planking strakes along hull with woodgrain lines
    ctx.strokeStyle = '#291811';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(-14, 4);
    ctx.quadraticCurveTo(0, 5.5, 14, 4);
    ctx.stroke();

    ctx.fillStyle = '#78350f'; // Sunlit deck rail (120°)
    ctx.fillRect(-15, 0, 30, 3.5);
    ctx.fillStyle = '#b45309';
    ctx.fillRect(-15, 0, 30, 1.2);

    // Tonal hull contour
    ctx.strokeStyle = '#1c0f09';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-17, 0);
    ctx.quadraticCurveTo(0, 3, 17, 0);
    ctx.lineTo(13, 9);
    ctx.quadraticCurveTo(0, 10, -13, 9);
    ctx.closePath();
    ctx.stroke();

    // Woven bamboo fish / lotus harvest basket on forward deck
    ctx.fillStyle = '#1c0f09'; // Basket shadow
    ctx.fillRect(8, -1, 5, 4);
    ctx.fillStyle = '#d97706'; // Bamboo body
    ctx.fillRect(8.5, -0.5, 4, 3.5);
    // Woven bamboo crosshatch lines
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(8.5, 1); ctx.lineTo(12.5, 1);
    ctx.moveTo(8.5, 2.2); ctx.lineTo(12.5, 2.2);
    ctx.stroke();
    // Freshly gathered pink lotus flower blossom tucked into basket
    ctx.fillStyle = '#f472b6';
    ctx.beginPath();
    ctx.arc(10.5, -1.2, 1.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef08a'; // Lotus center
    ctx.beginPath();
    ctx.arc(10.5, -1.2, 0.6, 0, Math.PI * 2);
    ctx.fill();

    // Bamboo awning canopy with drop shadow onto deck
    ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.fillRect(-5, 0, 11, 3);

    ctx.fillStyle = '#b45309';
    ctx.fillRect(-6, -8, 12, 6);
    ctx.fillStyle = '#d97706';
    ctx.fillRect(-6, -8, 12, 4);
    ctx.fillStyle = '#fde68a'; // Canopy top highlight
    ctx.fillRect(-6, -8, 12, 1.2);

    // Bamboo roof ribs on awning
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 0.8;
    for (let rx = -4; rx <= 4; rx += 2.5) {
      ctx.beginPath();
      ctx.moveTo(rx, -8);
      ctx.lineTo(rx, -2);
      ctx.stroke();
    }
    ctx.strokeStyle = '#291811';
    ctx.lineWidth = 1.0;
    ctx.strokeRect(-6, -8, 12, 6);

    ctx.fillStyle = '#291811'; // Upright awning poles
    ctx.fillRect(-7, -8, 1.5, 9);
    ctx.fillRect(6, -8, 1.5, 9);

    // Steering oar (Ro) resting along stern
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-12, 2);
    ctx.lineTo(-20, 10);
    ctx.stroke();
    ctx.strokeStyle = '#1c0f09';
    ctx.lineWidth = 0.8;
    ctx.stroke();

    // Mooring bollard on wooden post with coiled hemp line
    ctx.fillStyle = '#451a03'; // Mooring post top
    ctx.fillRect(20, 4, 3.5, 7);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(20, 4, 2.5, 7);
    ctx.strokeStyle = '#1c0f09';
    ctx.lineWidth = 0.8;
    ctx.strokeRect(20, 4, 3.5, 7);
    // Coiled hemp rope looping to bow
    ctx.strokeStyle = '#ca8a04';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(16, 2);
    ctx.quadraticCurveTo(18, 5, 21, 6);
    ctx.stroke();

    // Bow paper lantern with pulsating warm glow
    const lanternGlow = 0.7 + Math.sin(time * 3.5) * 0.25;
    const lGlow = ctx.createRadialGradient(15, -2, 1, 15, -2, 8);
    lGlow.addColorStop(0, `rgba(254, 240, 138, ${lanternGlow * 0.8})`);
    lGlow.addColorStop(0.6, `rgba(245, 158, 11, ${lanternGlow * 0.3})`);
    lGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = lGlow;
    ctx.beginPath();
    ctx.arc(15, -2, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(15, -2, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff'; // Hot filament center
    ctx.beginPath();
    ctx.arc(14.5, -2.5, 1.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.arc(15, -2, 2.5, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }

  // Village Teahouse Bench with Red Felt Blanket, Ceramic Matcha Bowl & Dango Skewer
  private desenharBancoCha(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number): void {
    ctx.save();
    const cx = x + sz / 2;

    // Contact drop shadow offset down-right towards 120° light
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.beginPath();
    ctx.ellipse(cx + 3, y + sz - 2.5, 19, 6, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
    ctx.beginPath();
    ctx.ellipse(cx, y + sz - 3, 11, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Dark wood bench legs with directional shading
    ctx.fillStyle = '#1c0f09'; // Shadow side
    ctx.fillRect(cx - 13, y + sz - 10, 4, 8);
    ctx.fillRect(cx + 9, y + sz - 10, 4, 8);
    ctx.fillStyle = '#78350f'; // Sunlit left edge
    ctx.fillRect(cx - 13, y + sz - 10, 1.5, 8);
    ctx.fillRect(cx + 9, y + sz - 10, 1.5, 8);
    ctx.strokeStyle = '#0f0805';
    ctx.lineWidth = 1.0;
    ctx.strokeRect(cx - 13, y + sz - 10, 4, 8);
    ctx.strokeRect(cx + 9, y + sz - 10, 4, 8);

    // Traditional Japanese garden stone footers (Kutsugi-ishi) & grass blades under bench legs
    ctx.fillStyle = '#475569';
    ctx.fillRect(cx - 14, y + sz - 2.5, 6, 2);
    ctx.fillRect(cx + 8, y + sz - 2.5, 6, 2);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(cx - 13.5, y + sz - 2.5, 2, 2);
    ctx.fillRect(cx + 8.5, y + sz - 2.5, 2, 2);
    ctx.fillStyle = '#15803d';
    ctx.beginPath();
    ctx.moveTo(cx - 16, y + sz - 1); ctx.lineTo(cx - 15, y + sz - 5); ctx.lineTo(cx - 14, y + sz - 1);
    ctx.moveTo(cx + 14, y + sz - 1); ctx.lineTo(cx + 15, y + sz - 5); ctx.lineTo(cx + 16, y + sz - 1);
    ctx.fill();

    // Under-seat drop shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.4)';
    ctx.fillRect(cx - 12, y + sz - 9, 24, 3);

    // Vibrant Red Felt Blanket (Mousen) draped on bench with fold volume and edge fringe
    ctx.fillStyle = '#7f1d1d'; // Under-drape shadow
    ctx.fillRect(cx - 15, y + sz - 14, 30, 6);
    ctx.fillStyle = '#dc2626'; // Red blanket body
    ctx.fillRect(cx - 15, y + sz - 15, 30, 4.5);
    ctx.fillStyle = '#f87171'; // Sunlit top fold highlight (120°)
    ctx.fillRect(cx - 15, y + sz - 15, 30, 1.5);
    // Tonal red outline
    ctx.strokeStyle = '#450a0a';
    ctx.lineWidth = 1.0;
    ctx.strokeRect(cx - 15, y + sz - 15, 30, 6);

    // Ceramic Stoneware Matcha Bowl with drop shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.beginPath();
    ctx.ellipse(cx - 5, y + sz - 15, 4, 2, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(cx - 8, y + sz - 19, 6, 4);
    ctx.fillStyle = '#334155';
    ctx.fillRect(cx - 8, y + sz - 19, 2, 4);
    ctx.fillStyle = '#4ade80'; // Frothy matcha green tea
    ctx.fillRect(cx - 7, y + sz - 19, 4, 1.5);
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 0.8;
    ctx.strokeRect(cx - 8, y + sz - 19, 6, 4);

    // Tri-color Hanami Dango Skewer (Pink, White, Green) with tiny shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.3)';
    ctx.fillRect(cx + 4, y + sz - 15, 9, 1.5);

    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx + 3, y + sz - 17);
    ctx.lineTo(cx + 13, y + sz - 17);
    ctx.stroke();

    const drawDango = (dx: number, dy: number, col: string) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(dx, dy, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 0.7;
      ctx.stroke();
      // Glaze highlight
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(dx - 1, dy - 1.2, 0.8, 0.8);
    };

    drawDango(cx + 5, y + sz - 17, '#f472b6'); // Sakura
    drawDango(cx + 8, y + sz - 17, '#ffffff'); // White
    drawDango(cx + 11, y + sz - 17, '#4ade80'); // Matcha

    ctx.restore();
  }

  // Shishi-Odoshi (Bamboo Rocking Fountain) with Stone Basin & Flowing Trickle
  private desenharShishiOdoshi(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number): void {
    ctx.save();
    const cx = x + sz / 2;
    const time = Date.now() / 1500;
    const rock = Math.abs(Math.sin(time)) * 0.35;

    // Contact shadow offset down-right towards 120°
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.beginPath();
    ctx.ellipse(cx - 4, y + sz - 4, 11, 5, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
    ctx.beginPath();
    ctx.ellipse(cx - 6, y + sz - 5, 6, 3, 0, 0, Math.PI * 2);
    // River pebble bedding and velvet moss cushion under Tsukubai basin
    ctx.fillStyle = '#334155';
    ctx.fillRect(cx - 10, y + sz - 3, 3, 2);
    ctx.fillRect(cx - 1, y + sz - 3, 3, 2);
    ctx.fillStyle = '#4d7c0f';
    ctx.beginPath();
    ctx.ellipse(cx - 6, y + sz - 3, 9, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#84cc16';
    ctx.beginPath();
    ctx.ellipse(cx - 7, y + sz - 3.5, 6, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Stone basin (Tsukubai) with rounded 3-tone volume and carved stone rim
    ctx.fillStyle = '#0f172a'; // Shadow rim
    ctx.beginPath();
    ctx.ellipse(cx - 6, y + sz - 5, 8.5, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#334155'; // Midtone stone
    ctx.beginPath();
    ctx.ellipse(cx - 6.5, y + sz - 5.5, 7.8, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#64748b'; // Sunlit left rim (120°)
    ctx.beginPath();
    ctx.ellipse(cx - 8, y + sz - 6, 4, 2.5, -0.15, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.ellipse(cx - 6, y + sz - 5, 8.5, 5, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Water inside basin with sky reflection
    ctx.fillStyle = '#0284c7';
    ctx.beginPath();
    ctx.ellipse(cx - 6, y + sz - 6, 5.5, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.ellipse(cx - 6.5, y + sz - 6.5, 3.5, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Bamboo pivot stand with directional shading and joint ring
    ctx.fillStyle = '#022c22';
    ctx.fillRect(cx + 4, y + sz - 18, 3.5, 14);
    ctx.fillStyle = '#059669';
    ctx.fillRect(cx + 4, y + sz - 18, 2.2, 14);
    ctx.fillStyle = '#34d399';
    ctx.fillRect(cx + 4, y + sz - 18, 0.9, 14);
    ctx.strokeStyle = '#022c22';
    ctx.lineWidth = 0.9;
    ctx.strokeRect(cx + 4, y + sz - 18, 3.5, 14);

    // Pivoting bamboo pipe with diagonal Kadomatsu cut opening
    ctx.save();
    ctx.translate(cx + 5, y + sz - 14);
    ctx.rotate(rock - 0.2);
    ctx.fillStyle = '#064e3b';
    ctx.fillRect(-12, -2, 18, 3.5);
    ctx.fillStyle = '#059669';
    ctx.fillRect(-12, -2, 18, 2.2);
    ctx.fillStyle = '#34d399'; // Sunlit top edge (120°)
    ctx.fillRect(-12, -2, 18, 1);
    ctx.strokeStyle = '#022c22';
    ctx.lineWidth = 0.9;
    ctx.strokeRect(-12, -2, 18, 3.5);

    // Diagonal cut hollow cavity
    ctx.fillStyle = '#022c22';
    ctx.beginPath();
    ctx.ellipse(-12, 0, 1.2, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }

  // Japanese Festival Red Paper Lantern Garlands (Chōchin Varal) with Internal Higo Ribs
  private desenharChochinVaral(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number): void {
    ctx.save();
    const time = Date.now() / 800;
    const wave = Math.sin(time + x * 0.1) * 2;

    // Contact shadows at base of posts
    ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
    ctx.beginPath();
    ctx.ellipse(x + 4.5, y + sz - 2, 4.5, 2, 0, 0, Math.PI * 2);
    ctx.ellipse(x + sz - 2.5, y + sz - 2, 4.5, 2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Two wooden festival posts with 120° light and contours
    ctx.fillStyle = '#291811';
    ctx.fillRect(x + 2, y + 4, 3, sz - 6);
    ctx.fillRect(x + sz - 5, y + 4, 3, sz - 6);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(x + 2, y + 4, 1.5, sz - 6);
    ctx.fillRect(x + sz - 5, y + 4, 1.5, sz - 6);
    ctx.strokeStyle = '#0f0805';
    ctx.lineWidth = 0.9;
    ctx.strokeRect(x + 2, y + 4, 3, sz - 6);
    ctx.strokeRect(x + sz - 5, y + 4, 3, sz - 6);

    // Ground stake wedges and grass blade tufts around festival posts
    ctx.fillStyle = '#451a03';
    ctx.fillRect(x + 1, y + sz - 3, 5, 2);
    ctx.fillRect(x + sz - 6, y + sz - 3, 5, 2);
    ctx.fillStyle = '#15803d';
    ctx.beginPath();
    ctx.moveTo(x, y + sz - 1); ctx.lineTo(x + 1.5, y + sz - 5); ctx.lineTo(x + 3, y + sz - 1);
    ctx.moveTo(x + sz - 4, y + sz - 1); ctx.lineTo(x + sz - 2.5, y + sz - 5); ctx.lineTo(x + sz - 1, y + sz - 1);
    ctx.fill();

    // Catenary rope
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x + 3, y + 8);
    ctx.quadraticCurveTo(x + sz / 2, y + 14 + wave * 0.3, x + sz - 4, y + 8);
    ctx.stroke();

    // Hanging Red Paper Lanterns with physical pendulum swing, warm glow, and horizontal bamboo ribs (Higo)
    for (let i = 0; i < 2; i++) {
      const lx = x + 16 + i * 16;
      const ropeSag = Math.sin(time * 1.4 + x * 0.08) * 1.6;
      const ly = y + 11 + ropeSag * (i === 0 ? 0.65 : 0.55);

      // Desynchronized pendulum physics based on lantern position
      const pendAngle = Math.sin(time * 2.0 + lx * 0.12 + i * 1.7) * 0.085;

      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(pendAngle);

      // Soft radial warm lantern bloom (moves with lantern swing)
      const glow = ctx.createRadialGradient(0, 4, 1, 0, 4, 13);
      glow.addColorStop(0, 'rgba(254, 240, 138, 0.75)');
      glow.addColorStop(0.5, 'rgba(239, 68, 68, 0.28)');
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 4, 13, 0, Math.PI * 2);
      ctx.fill();

      // Red lantern body with spherical 120° shading
      ctx.fillStyle = '#7f1d1d'; // Shadow right
      ctx.beginPath();
      ctx.ellipse(0, 4, 5, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#dc2626'; // Midtone center
      ctx.beginPath();
      ctx.ellipse(-0.5, 4, 4.5, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f87171'; // Sunlit left rim (120°)
      ctx.beginPath();
      ctx.ellipse(-1.8, 3.5, 2.5, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Horizontal bamboo ribs (Higo) on paper lantern body
      ctx.strokeStyle = '#991b1b';
      ctx.lineWidth = 0.8;
      for (let hy = -2; hy <= 8; hy += 2.5) {
        ctx.beginPath();
        ctx.moveTo(-4, hy);
        ctx.lineTo(4, hy);
        ctx.stroke();
      }

      // Tonal outline on lantern
      ctx.strokeStyle = '#450a0a';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.ellipse(0, 4, 5, 6.5, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Black wooden caps & gold tassel (tassel swings with secondary harmonic)
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-3, -2, 6, 1.5);
      ctx.fillRect(-3, 9, 6, 1.5);

      const tasselSway = Math.sin(time * 2.8 + lx * 0.15 + i * 2) * 0.8;
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(-0.5, 10.5);
      ctx.lineTo(0.5, 10.5);
      ctx.lineTo(0.5 + tasselSway, 14.5);
      ctx.lineTo(-0.5 + tasselSway, 14.5);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }

    ctx.restore();
  }

  // Graceful Waterside Weeping Willows with 3 Botanical Variants:
  // Variant 0: Classical Weeping Willow (Cascading dome canopy & twisted trunk)
  // Variant 1: Leaning Riverbank Willow (Sweeping lateral bough over water & fresh spring tendrils)
  // Variant 2: Ancient Twin-Trunk Willow (Grand twin trunks & dense cascading green curtains)
  private desenharSalgueiro(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number, seed = 0): void {
    ctx.save();
    const cx = x + sz / 2;
    const variant = seed % 3;
    const time = this.isBakingScenerySprite ? 0 : Date.now() / 1500;
    if (!this.isBakingScenerySprite) {
      const breezeBase = Math.sin(time * 0.85 + x * 0.03 + y * 0.015 + seed * 1.3) * 0.026;
      const breezeGust = Math.sin(time * 1.8 + x * 0.06 + seed * 0.5) * 0.008;
      const sway = breezeBase + breezeGust;

      ctx.translate(cx, y + sz - 4);
      ctx.rotate(sway);
      ctx.translate(-cx, -(y + sz - 4));
    }

    // Ground contact shadow offset down-right towards 120° light
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.beginPath();
    ctx.ellipse(cx + 3.5, y + sz - 3, 21, 7, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
    ctx.beginPath();
    ctx.ellipse(cx, y + sz - 4, 9, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Waterside moist loam collar & riparian grass bedding
    ctx.fillStyle = 'rgba(20, 10, 5, 0.48)';
    ctx.beginPath();
    ctx.ellipse(cx, y + sz - 3.2, 11, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Riparian sedge grass tufts anchoring roots into shoreline
    ctx.fillStyle = '#15803d';
    ctx.beginPath();
    ctx.moveTo(cx - 10, y + sz - 2); ctx.lineTo(cx - 9, y + sz - 7); ctx.lineTo(cx - 8, y + sz - 2);
    ctx.moveTo(cx + 8, y + sz - 2); ctx.lineTo(cx + 9, y + sz - 7); ctx.lineTo(cx + 10, y + sz - 2);
    ctx.fill();
    ctx.fillStyle = '#2ea36f';
    ctx.beginPath();
    ctx.moveTo(cx - 9.5, y + sz - 2); ctx.lineTo(cx - 8.5, y + sz - 6); ctx.lineTo(cx - 7.5, y + sz - 2);
    ctx.moveTo(cx + 8.5, y + sz - 2); ctx.lineTo(cx + 9.5, y + sz - 6); ctx.lineTo(cx + 10.5, y + sz - 2);
    ctx.fill();

    // Helper: Draw organic weeping willow strand with delicate lanceolate leaf nodes
    const drawWillowStrand = (startX: number, startY: number, length: number, swayOffset: number, isForeground = true) => {
      const strandCol = isForeground ? '#15803d' : '#0e4425';
      const leafLightCol = isForeground ? '#2ea36f' : '#14532d';

      // Sinuous curved branch stem
      ctx.strokeStyle = isForeground ? '#156d47' : '#073322';
      ctx.lineWidth = isForeground ? 1.4 : 1.0;
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.quadraticCurveTo(startX + swayOffset * 0.45, startY + length * 0.5, startX + swayOffset, startY + length);
      ctx.stroke();

      // Delicate lanceolate leaves along the swaying strand
      const leafSteps = Math.floor(length / 5);
      for (let s = 1; s <= leafSteps; s++) {
        const t = s / leafSteps;
        // Point along quadratic curve
        const px = (1 - t) * (1 - t) * startX + 2 * (1 - t) * t * (startX + swayOffset * 0.45) + t * t * (startX + swayOffset);
        const py = startY + t * length;
        const side = (s % 2 === 0 ? 1 : -1);

        ctx.fillStyle = strandCol;
        ctx.beginPath();
        ctx.ellipse(px + side * 2.2, py, 2.4, 1.2, side * 0.35, 0, Math.PI * 2);
        ctx.fill();

        if (isForeground) {
          ctx.fillStyle = leafLightCol;
          ctx.fillRect(px + side * 1.5 - 0.5, py - 0.5, 1.5, 0.9);
        }
      }
    };

    if (variant === 1) {
      // -------------------------------------------------------------
      // VARIANT 1: LEANING RIVERBANK WILLOW (Sweeping Lateral Bough)
      // -------------------------------------------------------------
      // Leaning trunk towards left
      ctx.fillStyle = '#1c0f09';
      ctx.beginPath();
      ctx.moveTo(cx - 5, y + sz - 4);
      ctx.quadraticCurveTo(cx - 8, y + sz - 18, cx - 14, y + sz - 33);
      ctx.lineTo(cx - 9, y + sz - 34);
      ctx.quadraticCurveTo(cx - 3, y + sz - 18, cx + 5, y + sz - 4);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#78350f'; // Sunlit facet
      ctx.beginPath();
      ctx.moveTo(cx - 4, y + sz - 4);
      ctx.quadraticCurveTo(cx - 7, y + sz - 18, cx - 13, y + sz - 32);
      ctx.lineTo(cx - 10, y + sz - 33);
      ctx.quadraticCurveTo(cx - 4, y + sz - 18, cx + 2, y + sz - 4);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#0f0805';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(cx - 5, y + sz - 4);
      ctx.quadraticCurveTo(cx - 8, y + sz - 18, cx - 14, y + sz - 33);
      ctx.moveTo(cx - 9, y + sz - 34);
      ctx.quadraticCurveTo(cx - 3, y + sz - 18, cx + 5, y + sz - 4);
      ctx.stroke();

      // Rear shadow tendrils
      for (let i = -22; i <= 6; i += 6) {
        const dropLen = 14 + Math.abs(i + 8) * 0.35;
        const strandSway = Math.sin(time * 1.4 + i * 0.22) * 2.8;
        drawWillowStrand(cx + i, y + sz - 33, dropLen, strandSway, false);
      }

      // Foreground sweeping weeping strands
      for (let i = -24; i <= 8; i += 4.5) {
        const dropLen = 17 + Math.abs(i + 8) * 0.42;
        const strandSway = Math.sin(time * 1.4 + i * 0.2) * 3.2;
        drawWillowStrand(cx + i, y + sz - 33, dropLen, strandSway, true);
      }

      // Multi-lobed canopy dome shifted left with 120° light
      ctx.fillStyle = '#0e4425';
      ctx.beginPath();
      ctx.ellipse(cx - 14 + 1.5, y + sz - 33, 10, 6.5, -0.15, 0, Math.PI * 2);
      ctx.ellipse(cx - 5 + 1.5, y + sz - 34, 14, 8, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 4 + 1.5, y + sz - 32, 9, 6, 0.15, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#15803d';
      ctx.beginPath();
      ctx.ellipse(cx - 14, y + sz - 35, 10, 6.5, -0.15, 0, Math.PI * 2);
      ctx.ellipse(cx - 5, y + sz - 36, 14, 8, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 4, y + sz - 34, 9, 6, 0.15, 0, Math.PI * 2);
      ctx.fill();

      // Sunlit crest highlights (120°)
      ctx.fillStyle = '#2ea36f';
      ctx.beginPath();
      ctx.ellipse(cx - 15, y + sz - 37, 7, 3.8, -0.15, 0, Math.PI * 2);
      ctx.ellipse(cx - 7, y + sz - 39, 9, 4.5, -0.05, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#072b1f';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.ellipse(cx - 14, y + sz - 35, 10, 6.5, -0.15, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(cx - 5, y + sz - 36, 14, 8, 0, 0, Math.PI * 2);
      ctx.stroke();

    } else if (variant === 2) {
      // -------------------------------------------------------------
      // VARIANT 2: ANCIENT TWIN-TRUNK WILLOW (Grand Twin Trunks)
      // -------------------------------------------------------------
      // Left fork trunk
      ctx.fillStyle = '#1c0f09';
      ctx.beginPath();
      ctx.moveTo(cx - 7, y + sz - 4);
      ctx.quadraticCurveTo(cx - 6, y + sz - 18, cx - 11, y + sz - 33);
      ctx.lineTo(cx - 6, y + sz - 34);
      ctx.quadraticCurveTo(cx - 2, y + sz - 18, cx - 1, y + sz - 4);
      ctx.closePath();
      ctx.fill();
      // Right fork trunk
      ctx.beginPath();
      ctx.moveTo(cx, y + sz - 4);
      ctx.quadraticCurveTo(cx + 2, y + sz - 18, cx + 10, y + sz - 33);
      ctx.lineTo(cx + 15, y + sz - 32);
      ctx.quadraticCurveTo(cx + 6, y + sz - 18, cx + 7, y + sz - 4);
      ctx.closePath();
      ctx.fill();

      // Rear shadow tendrils
      for (let i = -18; i <= 18; i += 5.5) {
        const dropLen = 15 + Math.sin(i * 0.4) * 3;
        const strandSway = Math.sin(time * 1.4 + i * 0.2) * 2.8;
        drawWillowStrand(cx + i, y + sz - 32, dropLen, strandSway, false);
      }

      // Wide curtain of drooping foreground tendrils
      for (let i = -20; i <= 20; i += 4.5) {
        const dropLen = 18 + Math.sin(i * 0.4) * 4;
        const strandSway = Math.sin(time * 1.4 + i * 0.2) * 3.4;
        drawWillowStrand(cx + i, y + sz - 33, dropLen, strandSway, true);
      }

      // Broad twin canopy multi-lobed dome
      ctx.fillStyle = '#0e4425';
      ctx.beginPath();
      ctx.ellipse(cx - 10 + 1.5, y + sz - 34, 13, 8, -0.1, 0, Math.PI * 2);
      ctx.ellipse(cx + 10 + 1.5, y + sz - 34, 13, 8, 0.1, 0, Math.PI * 2);
      ctx.ellipse(cx + 1.5, y + sz - 37, 12, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#15803d';
      ctx.beginPath();
      ctx.ellipse(cx - 10, y + sz - 36, 13, 8, -0.1, 0, Math.PI * 2);
      ctx.ellipse(cx + 10, y + sz - 36, 13, 8, 0.1, 0, Math.PI * 2);
      ctx.ellipse(cx, y + sz - 39, 12, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#2ea36f'; // Sunlit crests
      ctx.beginPath();
      ctx.ellipse(cx - 12, y + sz - 38, 8, 4.5, -0.1, 0, Math.PI * 2);
      ctx.ellipse(cx - 2, y + sz - 41, 7, 3.8, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#072b1f';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.ellipse(cx - 10, y + sz - 36, 13, 8, -0.1, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(cx + 10, y + sz - 36, 13, 8, 0.1, 0, Math.PI * 2);
      ctx.stroke();

    } else {
      // -------------------------------------------------------------
      // VARIANT 0: CLASSICAL WEEPING WILLOW (Cascading Dome Canopy)
      // -------------------------------------------------------------
      // Curved twisted trunk with bark ridges and root flares
      ctx.fillStyle = '#1c0f09'; // Shadow bark
      ctx.beginPath();
      ctx.moveTo(cx - 7, y + sz - 4);
      ctx.quadraticCurveTo(cx - 1, y + sz - 20, cx, y + sz - 34);
      ctx.lineTo(cx + 5, y + sz - 34);
      ctx.quadraticCurveTo(cx + 2, y + sz - 20, cx + 7, y + sz - 4);
      ctx.closePath();
      ctx.fill();

      // Trunk sunlit facet (120°)
      ctx.fillStyle = '#78350f';
      ctx.beginPath();
      ctx.moveTo(cx - 6, y + sz - 4);
      ctx.quadraticCurveTo(cx - 1, y + sz - 20, cx - 0.5, y + sz - 33);
      ctx.lineTo(cx + 2, y + sz - 33);
      ctx.quadraticCurveTo(cx + 1, y + sz - 20, cx + 3, y + sz - 4);
      ctx.closePath();
      ctx.fill();

      // Spiraling bark grain lines
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(cx - 4, y + sz - 6);
      ctx.quadraticCurveTo(cx - 1, y + sz - 18, cx + 1, y + sz - 30);
      ctx.stroke();

      // Tonal trunk outline
      ctx.strokeStyle = '#0f0805';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(cx - 7, y + sz - 4);
      ctx.quadraticCurveTo(cx - 1, y + sz - 20, cx, y + sz - 34);
      ctx.moveTo(cx + 5, y + sz - 34);
      ctx.quadraticCurveTo(cx + 2, y + sz - 20, cx + 7, y + sz - 4);
      ctx.stroke();

      // Rear shadow leaf tendrils
      for (let i = -14; i <= 14; i += 5.5) {
        const dropLen = 15 + Math.abs(i) * 0.35;
        const strandSway = Math.sin(time * 1.4 + i * 0.2) * 2.6;
        drawWillowStrand(cx + i, y + sz - 33, dropLen, strandSway, false);
      }

      // Drooping foreground willow leaf tendrils with delicate leaf tips
      for (let i = -16; i <= 16; i += 4.5) {
        const dropLen = 19 + Math.abs(i) * 0.38;
        const strandSway = Math.sin(time * 1.4 + i * 0.2) * 3.2;
        drawWillowStrand(cx + i, y + sz - 34, dropLen, strandSway, true);
      }

      // Top canopy dome with volumetric multi-lobed 120° shading & tonal outline
      ctx.fillStyle = '#0e4425'; // Shadow underside lobes
      ctx.beginPath();
      ctx.ellipse(cx - 8 + 1.5, y + sz - 34, 11, 7, -0.1, 0, Math.PI * 2);
      ctx.ellipse(cx + 8 + 1.5, y + sz - 34, 11, 7, 0.1, 0, Math.PI * 2);
      ctx.ellipse(cx + 1.5, y + sz - 37, 13, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#15803d'; // Midtone green
      ctx.beginPath();
      ctx.ellipse(cx - 8, y + sz - 36, 11, 7, -0.1, 0, Math.PI * 2);
      ctx.ellipse(cx + 8, y + sz - 36, 11, 7, 0.1, 0, Math.PI * 2);
      ctx.ellipse(cx, y + sz - 39, 13, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#2ea36f'; // Sunlit crest (120°)
      ctx.beginPath();
      ctx.ellipse(cx - 9, y + sz - 38, 7, 4, -0.1, 0, Math.PI * 2);
      ctx.ellipse(cx - 2, y + sz - 41, 8, 4.2, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#072b1f';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.ellipse(cx - 8, y + sz - 36, 11, 7, -0.1, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(cx + 8, y + sz - 36, 11, 7, 0.1, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(cx, y + sz - 39, 13, 8, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  // Alpine Craggy Boulders with 3 Geological Variants:
  // Variant 0: Pyramidal Alpine Horn with Chiseled Cleavage Planes & Snowcap Pillow
  // Variant 1: Stepped Rock Shelf with Hanging Icicles & Blooming Edelweiss Flower
  // Variant 2: Split Frost-Wedged Crag with Gleaming White Quartz Vein Inclusion
  private desenharRochaAlpina(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number, seed = 0): void {
    ctx.save();
    const cx = x + sz / 2;
    const cy = y + sz - 10;
    const variant = seed % 3;

    // 1. Soft drop shadow offset down-right towards 120° light vector
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.beginPath();
    ctx.ellipse(cx + 3, y + sz - 2.5, 17, 5.5, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.beginPath();
    ctx.ellipse(cx + 1, y + sz - 3, 11, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // 2. Drifted powder snow skirt embedding rock base into snowpack
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.ellipse(cx, y + sz - 2, 14, 4.0, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(cx - 1, y + sz - 2.5, 12, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Small slate scree fragments around base
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.ellipse(cx - 13, y + sz - 2, 2.5, 1.4, -0.2, 0, Math.PI * 2);
    ctx.ellipse(cx + 12, y + sz - 1.8, 2.8, 1.5, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(cx - 13.5, y + sz - 2.5, 1.5, 1);

    if (variant === 1) {
      // -------------------------------------------------------------
      // VARIANT 1: STEPPED ROCK SHELF WITH ICICLES & EDELWEISS FLOWER
      // -------------------------------------------------------------
      // Stepped horizontal granite block (Lower Tier)
      ctx.fillStyle = '#1e293b'; // Shadow flank
      ctx.fillRect(cx - 13, cy - 8, 26, 15);
      ctx.fillStyle = '#334155'; // Midtone body
      ctx.fillRect(cx - 12, cy - 7, 24, 13);
      ctx.fillStyle = '#64748b'; // Front facet
      ctx.fillRect(cx - 12, cy - 7, 16, 13);
      ctx.fillStyle = '#94a3b8'; // Sunlit left rim (120°)
      ctx.fillRect(cx - 12, cy - 7, 5, 13);

      // Upper tier ledge with chamfered polygonal edges
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(cx - 8, cy - 15, 16, 8);
      ctx.fillStyle = '#475569';
      ctx.fillRect(cx - 7.5, cy - 14.5, 14, 7);
      ctx.fillStyle = '#cbd5e1'; // Sunlit top shelf
      ctx.fillRect(cx - 7.5, cy - 14.5, 6, 7);

      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.1;
      ctx.strokeRect(cx - 13, cy - 8, 26, 15);
      ctx.strokeRect(cx - 8, cy - 15, 16, 8);

      // Subtle lichen micro-dots in the shaded angle
      ctx.fillStyle = 'rgba(21, 128, 61, 0.7)';
      ctx.fillRect(cx + 3, cy - 4, 3, 2);
      ctx.fillStyle = 'rgba(134, 239, 172, 0.5)';
      ctx.fillRect(cx + 3.5, cy - 3.5, 1.5, 1.5);

      // Hanging translucent icicles along lower shelf
      ctx.fillStyle = '#e0f2fe';
      for (const ix of [cx - 10, cx - 5, cx + 1, cx + 7]) {
        ctx.beginPath();
        ctx.moveTo(ix - 1.5, cy + 7);
        ctx.lineTo(ix, cy + 13);
        ctx.lineTo(ix + 1.5, cy + 7);
        ctx.closePath();
        ctx.fill();
        // Crisp white gleam on icicle
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(ix - 0.5, cy + 7, 1, 3.5);
        ctx.fillStyle = '#e0f2fe';
      }

      // Alpine Edelweiss flower blooming in rock crevice
      const flX = cx - 8;
      const flY = cy - 8;
      ctx.fillStyle = '#ffffff';
      for (let ep = 0; ep < 6; ep++) {
        const ea = (ep * Math.PI * 2) / 6;
        ctx.beginPath();
        ctx.ellipse(flX + Math.cos(ea) * 2.4, flY + Math.sin(ea) * 2.4, 1.8, 0.9, ea, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#fef08a'; // Golden center
      ctx.beginPath();
      ctx.arc(flX, flY, 1.1, 0, Math.PI * 2);
      ctx.fill();

    } else if (variant === 2) {
      // -------------------------------------------------------------
      // VARIANT 2: SPLIT FROST-WEDGED CRAG WITH QUARTZ VEIN INCLUSION
      // -------------------------------------------------------------
      // Left monolith with chiseled facets
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.moveTo(cx - 14, cy + 6);
      ctx.lineTo(cx - 10, cy - 12);
      ctx.lineTo(cx - 2, cy - 15);
      ctx.lineTo(cx - 1, cy + 6);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.moveTo(cx - 13, cy + 5);
      ctx.lineTo(cx - 9, cy - 11);
      ctx.lineTo(cx - 3, cy - 14);
      ctx.lineTo(cx - 3, cy + 5);
      ctx.closePath();
      ctx.fill();

      // Sunlit left face
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.moveTo(cx - 13, cy + 5);
      ctx.lineTo(cx - 10, cy - 11);
      ctx.lineTo(cx - 6, cy - 13);
      ctx.lineTo(cx - 8, cy + 4);
      ctx.closePath();
      ctx.fill();

      // Right monolith
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.moveTo(cx + 1, cy + 6);
      ctx.lineTo(cx + 2, cy - 10);
      ctx.lineTo(cx + 13, cy - 7);
      ctx.lineTo(cx + 14, cy + 6);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.moveTo(cx + 2, cy + 5);
      ctx.lineTo(cx + 3, cy - 9);
      ctx.lineTo(cx + 12, cy - 6);
      ctx.lineTo(cx + 12, cy + 5);
      ctx.closePath();
      ctx.fill();

      // Outlines
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(cx - 14, cy + 6); ctx.lineTo(cx - 10, cy - 12); ctx.lineTo(cx - 2, cy - 15); ctx.lineTo(cx - 1, cy + 6);
      ctx.moveTo(cx + 1, cy + 6); ctx.lineTo(cx + 2, cy - 10); ctx.lineTo(cx + 13, cy - 7); ctx.lineTo(cx + 14, cy + 6);
      ctx.stroke();

      // White/crystalline Quartz Vein running diagonally down the fissure
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(cx - 1, cy - 15);
      ctx.lineTo(cx, cy - 4);
      ctx.lineTo(cx + 1, cy + 6);
      ctx.stroke();
      ctx.fillStyle = '#ffffff'; // Quartz sparkle glint
      ctx.fillRect(cx - 0.5, cy - 5, 2, 2);

      // Delicate moss tuft in sheltered crevice
      ctx.fillStyle = '#15803d';
      ctx.fillRect(cx - 2, cy + 2, 2.5, 2.5);
      ctx.fillStyle = '#86efac';
      ctx.fillRect(cx - 1.5, cy + 2, 1, 1);

    } else {
      // -------------------------------------------------------------
      // VARIANT 0: PYRAMIDAL ALPINE HORN WITH CHISELED FACETS & SNOWCAP
      // -------------------------------------------------------------
      // Granite boulder body with chiseled facet lighting & sharp cleavage planes
      ctx.fillStyle = '#1e293b'; // Deep shadow facet on right
      ctx.beginPath();
      ctx.moveTo(cx - 14, cy + 6);
      ctx.lineTo(cx - 9, cy - 9);
      ctx.lineTo(cx + 2, cy - 13);
      ctx.lineTo(cx + 13, cy - 7);
      ctx.lineTo(cx + 15, cy + 6);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#334155'; // Front-right midtone
      ctx.beginPath();
      ctx.moveTo(cx - 12, cy + 5);
      ctx.lineTo(cx - 8, cy - 8);
      ctx.lineTo(cx + 2, cy - 12);
      ctx.lineTo(cx + 7, cy + 5);
      ctx.closePath();
      ctx.fill();

      // Front-left facet
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.moveTo(cx - 12, cy + 5);
      ctx.lineTo(cx - 8, cy - 8);
      ctx.lineTo(cx, cy - 12);
      ctx.lineTo(cx - 2, cy + 4);
      ctx.closePath();
      ctx.fill();

      // Chiseled sunlit crest facet (top-left 120°)
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.moveTo(cx - 13, cy + 5);
      ctx.lineTo(cx - 9, cy - 8);
      ctx.lineTo(cx + 1, cy - 12);
      ctx.lineTo(cx - 4, cy - 2);
      ctx.closePath();
      ctx.fill();

      // Specular ridge line
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(cx - 9, cy - 8);
      ctx.lineTo(cx + 2, cy - 13);
      ctx.stroke();

      // Tonal chiseled boulder outline
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(cx - 14, cy + 6);
      ctx.lineTo(cx - 9, cy - 9);
      ctx.lineTo(cx + 2, cy - 13);
      ctx.lineTo(cx + 13, cy - 7);
      ctx.lineTo(cx + 15, cy + 6);
      ctx.closePath();
      ctx.stroke();

      // Snowcap pillow on top with under-shadow and crisp crest
      ctx.fillStyle = '#cbd5e1'; // Snow under-edge shadow
      ctx.beginPath();
      ctx.moveTo(cx - 10, cy - 7);
      ctx.quadraticCurveTo(cx + 1, cy - 13, cx + 13, cy - 5);
      ctx.quadraticCurveTo(cx + 3, cy - 5, cx - 2, cy - 4);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#ffffff'; // Sunlit snow top (120°)
      ctx.beginPath();
      ctx.moveTo(cx - 10, cy - 8.5);
      ctx.quadraticCurveTo(cx + 1, cy - 15.5, cx + 12, cy - 6.5);
      ctx.quadraticCurveTo(cx + 3, cy - 6.5, cx - 2, cy - 5.5);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 0.9;
      ctx.stroke();
    }

    ctx.restore();
  }

  // Smooth River Zen / Garden Stones with 3 Classical Karesansui Variants:
  // Variant 0: Taido "Soul Stone" (Tall upright river rock paired with reclining companion & velvet moss)
  // Variant 1: Shin-seki Water Boulder with Rainwater Cup Depression & Floating Sakura Petal
  // Variant 2: San-zon Triad (Three harmonious graduated river stones with chamomile blossom)
  private desenharPedraZen(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number, isGarden = false, seed = 0): void {
    ctx.save();
    const cx = x + sz / 2;
    const cy = y + sz - 8;
    const variant = seed % 3;

    // Contact shadow offset down-right towards 120° light vector
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.beginPath();
    ctx.ellipse(cx + 3, cy + 5.5, 16, 5.5, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 5, 9, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Raked zen gravel / mossy soil bed indentation anchoring the stones
    ctx.fillStyle = 'rgba(15, 23, 42, 0.38)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 4.5, 11, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Fine grass blade tufts around the stones
    ctx.fillStyle = '#15803d';
    ctx.beginPath();
    ctx.moveTo(cx - 12, cy + 5); ctx.lineTo(cx - 11, cy + 1); ctx.lineTo(cx - 10, cy + 5);
    ctx.moveTo(cx + 10, cy + 5); ctx.lineTo(cx + 11, cy + 1); ctx.lineTo(cx + 12, cy + 5);
    ctx.fill();

    if (variant === 1) {
      // -------------------------------------------------------------
      // VARIANT 1: SHIN-SEKI WITH RAINWATER CUP DEPRESSION & SAKURA PETAL
      // -------------------------------------------------------------
      // Low, flat river boulder
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 1, 14, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.ellipse(cx - 0.8, cy + 0.2, 13, 6.2, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#94a3b8'; // Highlight rim
      ctx.beginPath();
      ctx.ellipse(cx - 3, cy - 1.5, 9, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 1, 14, 7, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Rainwater cup indentation reflecting sky blue
      ctx.fillStyle = '#0f172a'; // Cup depression shadow rim
      ctx.beginPath();
      ctx.ellipse(cx - 1, cy, 6, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#38bdf8'; // Sky reflection puddle
      ctx.beginPath();
      ctx.ellipse(cx - 1.2, cy - 0.2, 5.2, 2.4, 0, 0, Math.PI * 2);
      ctx.fill();

      // Single floating pink sakura petal in the water cup
      ctx.fillStyle = '#f472b6';
      ctx.beginPath();
      ctx.ellipse(cx - 1.5, cy - 0.2, 1.8, 1.0, 0.3, 0, Math.PI * 2);
      ctx.fill();

    } else if (variant === 2) {
      // -------------------------------------------------------------
      // VARIANT 2: SAN-ZON TRIAD (Three Graduated River Stones)
      // -------------------------------------------------------------
      const drawTriadStone = (sx: number, sy: number, rx: number, ry: number) => {
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.ellipse(sx, sy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#475569';
        ctx.beginPath();
        ctx.ellipse(sx - 0.5, sy - 0.5, rx * 0.9, ry * 0.85, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#94a3b8';
        ctx.beginPath();
        ctx.ellipse(sx - rx * 0.3, sy - ry * 0.3, rx * 0.5, ry * 0.45, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.ellipse(sx, sy, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
      };

      // Stone 1 (Primary tall central stone)
      drawTriadStone(cx - 1, cy - 1, 9, 8);
      // Stone 2 (Left flank companion)
      drawTriadStone(cx - 9, cy + 2, 6, 4.5);
      // Stone 3 (Right low stepping stone)
      drawTriadStone(cx + 8, cy + 3, 5, 3.8);

      // Fine garden moss
      ctx.fillStyle = '#84cc16';
      ctx.beginPath();
      ctx.arc(cx - 3, cy - 4, 2.5, 0, Math.PI * 2);
      ctx.arc(cx + 6, cy + 1, 1.8, 0, Math.PI * 2);
      ctx.fill();

      if (isGarden) {
        // Chamomile blossom on stone
        ctx.fillStyle = '#ffffff';
        for (let cp = 0; cp < 5; cp++) {
          const ca = (cp * Math.PI * 2) / 5;
          ctx.beginPath();
          ctx.arc(cx - 2 + Math.cos(ca) * 1.6, cy - 5 + Math.sin(ca) * 1.6, 1.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(cx - 2, cy - 5, 1.1, 0, Math.PI * 2);
        ctx.fill();
      }

    } else {
      // -------------------------------------------------------------
      // VARIANT 0: CLASSICAL TAIDO SOUL STONE WITH COMPANION
      // -------------------------------------------------------------
      // Main rounded river rock with 3-tone volumetric shading and smooth stone outline
      ctx.fillStyle = '#1e293b'; // Shadow under-rim
      ctx.beginPath();
      ctx.ellipse(cx - 2, cy, 11, 7, -0.15, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#475569'; // Midtone stone body
      ctx.beginPath();
      ctx.ellipse(cx - 2.8, cy - 0.8, 10, 6.2, -0.15, 0, Math.PI * 2);
      ctx.fill();

      // Top-left highlight (120° light vector)
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.ellipse(cx - 4.5, cy - 2.2, 6.5, 3.8, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f1f5f9'; // Glint spec
      ctx.beginPath();
      ctx.arc(cx - 6, cy - 3, 1.2, 0, Math.PI * 2);
      ctx.fill();

      // Tonal stone contour
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.ellipse(cx - 2, cy, 11, 7, -0.15, 0, Math.PI * 2);
      ctx.stroke();

      // Companion smaller stone with matching volume and contour
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.ellipse(cx + 7, cy + 2, 6, 4, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.ellipse(cx + 6.5, cy + 1.5, 5, 3.2, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.ellipse(cx + 5.5, cy + 0.8, 3, 1.8, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.ellipse(cx + 7, cy + 2, 6, 4, 0.2, 0, Math.PI * 2);
      ctx.stroke();

      // Velvet moss patches with highlight and soft organic edge
      ctx.fillStyle = '#4d7c0f'; // Moss shadow
      ctx.beginPath();
      ctx.arc(cx - 5, cy - 3, 3.8, 0, Math.PI * 2);
      ctx.arc(cx + 2, cy - 1, 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#84cc16'; // Sunlit moss
      ctx.beginPath();
      ctx.arc(cx - 5.5, cy - 3.5, 3, 0, Math.PI * 2);
      ctx.arc(cx + 1.5, cy - 1.5, 2.4, 0, Math.PI * 2);
      ctx.fill();

      if (isGarden) {
        // Tiny chamomile blossom with cast shadow and 5 petals
        ctx.fillStyle = '#ffffff';
        for (let cp = 0; cp < 5; cp++) {
          const ca = (cp * Math.PI * 2) / 5;
          ctx.beginPath();
          ctx.arc(cx - 2 + Math.cos(ca) * 1.6, cy - 5 + Math.sin(ca) * 1.6, 1.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(cx - 2, cy - 5, 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  // Submerged Water Palace Ceremonial Pillar with Pearl (Palácio de Água)
  private desenharColunaAquatica(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number): void {
    ctx.save();
    const cx = x + sz / 2;

    // Dual-layer aquatic contact shadow offset down-right towards 120° light vector
    ctx.fillStyle = 'rgba(8, 51, 68, 0.24)';
    ctx.beginPath();
    ctx.ellipse(cx + 3.2, y + sz - 2.5, 15, 5, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(8, 51, 68, 0.48)';
    ctx.beginPath();
    ctx.ellipse(cx, y + sz - 3, 9, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Submerged aquatic caustic ripple ring around marble plinth
    ctx.strokeStyle = 'rgba(165, 243, 252, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(cx, y + sz - 2.5, 12.5, 4.5, 0, 0, Math.PI * 2);
    ctx.stroke();

    // 1. Dressed marble plinth base with bevelled tiers & stone joints
    ctx.fillStyle = '#083344'; // Under-plinth shadow
    ctx.beginPath();
    ctx.roundRect(cx - 9.5, y + sz - 7, 19, 5, 1.2);
    ctx.fill();

    ctx.fillStyle = '#0e7490'; // Midtone lower tier
    ctx.beginPath();
    ctx.roundRect(cx - 8.5, y + sz - 9, 17, 5, 1);
    ctx.fill();

    ctx.fillStyle = '#67e8f9'; // Sunlit top bevel (120°)
    ctx.fillRect(cx - 8, y + sz - 9, 16, 1.3);

    // Tonal plinth outline
    ctx.strokeStyle = '#083344';
    ctx.lineWidth = 1.0;
    ctx.strokeRect(cx - 8.5, y + sz - 9, 17, 6.5);

    // 2. Fluted cyan marble column shaft with 3-tone cylindrical lighting & fine grooves
    // Right shadow flank
    ctx.fillStyle = '#0891b2';
    ctx.fillRect(cx - 5.5, y + sz - 26, 11, 17);
    // Midtone core
    ctx.fillStyle = '#06b6d4';
    ctx.fillRect(cx - 5.5, y + sz - 26, 7.5, 17);
    // Sunlit left highlight facet (120° light vector)
    ctx.fillStyle = '#a5f3fc';
    ctx.fillRect(cx - 5, y + sz - 26, 2.8, 17);

    // Vertical fluting groove lines with depth
    ctx.fillStyle = '#0e7490';
    ctx.fillRect(cx - 2, y + sz - 26, 1, 17);
    ctx.fillRect(cx + 1.5, y + sz - 26, 1, 17);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.fillRect(cx - 2.8, y + sz - 26, 0.7, 17);

    // Tonal column shaft contour
    ctx.strokeStyle = '#083344';
    ctx.lineWidth = 1.0;
    ctx.strokeRect(cx - 5.5, y + sz - 26, 11, 17);

    // Under-capital cast shadow dropped downward onto shaft
    ctx.fillStyle = 'rgba(8, 51, 68, 0.55)';
    ctx.fillRect(cx - 5.5, y + sz - 26, 11, 2.5);

    // 3. Capital & Abacus moulding with classical curved volute corners
    ctx.fillStyle = '#083344'; // Capital shadow underside
    ctx.beginPath();
    ctx.roundRect(cx - 8, y + sz - 29.5, 16, 4, 1.2);
    ctx.fill();
    ctx.fillStyle = '#0e7490'; // Midtone moulding
    ctx.beginPath();
    ctx.roundRect(cx - 7.5, y + sz - 29, 15, 3.2, 1);
    ctx.fill();
    ctx.fillStyle = '#67e8f9'; // Top sunlit edge (120°)
    ctx.fillRect(cx - 7.5, y + sz - 29, 15, 1.1);

    // Tonal capital outline
    ctx.strokeStyle = '#083344';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.roundRect(cx - 8, y + sz - 29.5, 16, 4, 1.2);
    ctx.stroke();

    // Golden Scallop Shell Pearl Cradle (Ryūgū-jō Dragon Palace motif)
    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.arc(cx, y + sz - 30.5, 6, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(cx, y + sz - 31, 5.2, Math.PI, 0);
    ctx.fill();
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 0.8;
    for (let sa = Math.PI + 0.35; sa < Math.PI * 2 - 0.2; sa += 0.55) {
      ctx.beginPath();
      ctx.moveTo(cx, y + sz - 31);
      ctx.lineTo(cx + Math.cos(sa) * 5.2, y + sz - 31 + Math.sin(sa) * 5.2);
      ctx.stroke();
    }

    // 4. Sacred Glowing Pearl with multi-tiered aura and spherical volume
    const time = Date.now() / 400;
    const pulse = Math.sin(time) * 0.15 + 1.0;
    const pearlGlow = ctx.createRadialGradient(cx, y + sz - 35, 1, cx, y + sz - 35, 11 * pulse);
    pearlGlow.addColorStop(0, 'rgba(254, 240, 138, 0.85)');
    pearlGlow.addColorStop(0.5, 'rgba(56, 189, 248, 0.35)');
    pearlGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = pearlGlow;
    ctx.beginPath();
    ctx.arc(cx, y + sz - 35, 11 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // Pearl sphere body: shadow base, luminous core, specular glint
    ctx.fillStyle = '#0891b2'; // Under-rim shadow
    ctx.beginPath();
    ctx.arc(cx, y + sz - 34.8, 4.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#a5f3fc';
    ctx.beginPath();
    ctx.arc(cx, y + sz - 35, 4.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f0fdfa';
    ctx.beginPath();
    ctx.arc(cx - 0.8, y + sz - 35.8, 3.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff'; // Specular glint (120°)
    ctx.beginPath();
    ctx.arc(cx - 1.5, y + sz - 36.5, 1.3, 0, Math.PI * 2);
    ctx.fill();

    // Tonal pearl rim contour
    ctx.strokeStyle = '#0e7490';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.arc(cx, y + sz - 35, 4.2, 0, Math.PI * 2);
    ctx.stroke();

    // 5. Living marine life encrustations on plinth base (Starfish & Purple Coral Sprig)
    // Coral sprig at plinth right
    ctx.fillStyle = '#a855f7';
    ctx.beginPath();
    ctx.arc(cx + 8.5, y + sz - 6, 2, 0, Math.PI * 2);
    ctx.arc(cx + 10, y + sz - 8, 1.5, 0, Math.PI * 2);
    ctx.arc(cx + 7.5, y + sz - 9, 1.3, 0, Math.PI * 2);
    ctx.fill();

    // Orange Starfish clinging to plinth left
    ctx.fillStyle = '#ea580c';
    ctx.beginPath();
    ctx.ellipse(cx - 7.5, y + sz - 5, 2.5, 1.8, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - 8, y + sz - 5.5, 1, 1);

    ctx.restore();
  }

  // Skate City Street Illumination Lantern Post (Cidade Skate)
  private desenharPosteCidade(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number): void {
    ctx.save();
    const cx = x + sz / 2;

    // Directional pavement contact shadow offset down-right towards 120° light vector
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.beginPath();
    ctx.ellipse(cx + 3.5, y + sz - 2.5, 12, 4.5, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.beginPath();
    ctx.ellipse(cx, y + sz - 3, 6, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // 1. Cast iron stepped pedestal base with bolt anchors
    ctx.fillStyle = '#090d16'; // Deep shadow underside
    ctx.fillRect(cx - 5.5, y + sz - 6, 11, 4);
    ctx.fillStyle = '#1e293b'; // Midtone iron
    ctx.fillRect(cx - 5, y + sz - 6, 10, 2);
    ctx.fillStyle = '#475569'; // Sunlit left edge (120°)
    ctx.fillRect(cx - 5, y + sz - 6, 1.8, 4);

    // Tonal base outline
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 1.0;
    ctx.strokeRect(cx - 5.5, y + sz - 6, 11, 4);

    // Asphalt contact occlusion crease & expansion notch
    ctx.fillStyle = '#020617';
    ctx.fillRect(cx - 7, y + sz - 2, 14, 1.2);

    // Anchor bolt studs
    ctx.fillStyle = '#334155';
    ctx.fillRect(cx - 4, y + sz - 3.5, 1.2, 1.2);
    ctx.fillRect(cx + 2.8, y + sz - 3.5, 1.2, 1.2);

    // Curbside stainless steel recycling receptacle at pole base
    ctx.fillStyle = '#0f172a'; // Base contact shadow
    ctx.fillRect(cx + 6, y + sz - 6, 6, 5);
    ctx.fillStyle = '#334155'; // Brushed steel body
    ctx.fillRect(cx + 6.5, y + sz - 5.5, 5, 4.5);
    ctx.fillStyle = '#64748b'; // Sunlit bevel (120°)
    ctx.fillRect(cx + 6.5, y + sz - 5.5, 1.5, 4.5);
    // Green eco recycling stripe
    ctx.fillStyle = '#10b981';
    ctx.fillRect(cx + 6.5, y + sz - 3.5, 5, 1.2);
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 0.8;
    ctx.strokeRect(cx + 6, y + sz - 6, 6, 5);

    // 2. Cylindrical cast iron upright pole with 120° light (elevated streetlamp stature)
    ctx.fillStyle = '#090d16'; // Shadow flank right
    ctx.fillRect(cx - 2, y - 12, 4, sz + 6);
    ctx.fillStyle = '#1e293b'; // Midtone iron
    ctx.fillRect(cx - 2, y - 12, 3, sz + 6);
    ctx.fillStyle = '#64748b'; // Specular highlight pinstripe (120°)
    ctx.fillRect(cx - 1.8, y - 12, 1.2, sz + 6);

    // Reflective safety decal on lower pole
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(cx - 2, y + sz - 15, 3.5, 2.5);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(cx - 2, y + sz - 13.5, 3.5, 1.0);

    // Tonal pole outline
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 1.0;
    ctx.strokeRect(cx - 2, y - 12, 4, sz + 6);

    // Middle decorative collar ring
    ctx.fillStyle = '#334155';
    ctx.fillRect(cx - 3, y + sz / 2 - 4, 6, 3);
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 0.9;
    ctx.strokeRect(cx - 3, y + sz / 2 - 4, 6, 3);

    // 3. Retro Municipal District Banner on horizontal wrought iron bracket (left side)
    const time = Date.now() / 1000;
    const bannerSway = Math.sin(time * 1.8 + cx * 0.08) * 1.6;
    // Crossbar arm
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(cx - 2, y - 4);
    ctx.lineTo(cx - 13, y - 4);
    ctx.stroke();
    ctx.fillStyle = '#facc15'; // Brass bracket finial
    ctx.beginPath();
    ctx.arc(cx - 13.5, y - 4, 1.3, 0, Math.PI * 2);
    ctx.fill();

    // Hanging fabric banner with gentle animated breeze
    ctx.save();
    ctx.translate(cx - 12.5, y - 3);
    ctx.rotate((bannerSway * Math.PI) / 180);
    // Banner shadow side
    ctx.fillStyle = '#831843';
    ctx.fillRect(0, 0, 9, 14);
    // Gradient / vibrant neon magenta body
    ctx.fillStyle = '#db2777';
    ctx.fillRect(0, 0, 8.2, 14);
    // Sunlit edge (120°)
    ctx.fillStyle = '#f472b6';
    ctx.fillRect(0, 0, 2, 14);
    // Swallowtail bottom cut
    ctx.fillStyle = '#0f172a'; // occluding background
    ctx.beginPath();
    ctx.moveTo(0, 14);
    ctx.lineTo(4.5, 11);
    ctx.lineTo(9, 14);
    ctx.closePath();
    ctx.fill();
    // Cyan fraction stencil logo "½"
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(2, 3, 4.5, 1.2);
    ctx.fillRect(3.5, 1.5, 1.5, 2.5);
    ctx.fillRect(3.5, 5, 1.5, 2.5);
    // Banner dark outline
    ctx.strokeStyle = '#500724';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(9, 0);
    ctx.lineTo(9, 14);
    ctx.lineTo(4.5, 11);
    ctx.lineTo(0, 14);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();

    // 4. Forged iron curved bracket arm with decorative scrollwork (right side)
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(cx + 8, y - 6, 8, Math.PI, Math.PI * 1.5);
    ctx.stroke();

    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx + 8, y - 6.5, 7.8, Math.PI, Math.PI * 1.5);
    ctx.stroke();

    // S-curve ornamental scroll under the arm
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(cx, y - 3);
    ctx.quadraticCurveTo(cx + 4, y - 1, cx + 7, y - 4);
    ctx.stroke();

    // 5. Warm radial street lantern light pool softly projected on ground pavement
    const lx = cx + 8;
    const ly = y - 2;
    const groundGlow = ctx.createRadialGradient(lx, y + sz - 3, 2, lx, y + sz - 3, 22);
    groundGlow.addColorStop(0, 'rgba(254, 240, 138, 0.24)');
    groundGlow.addColorStop(0.5, 'rgba(245, 158, 11, 0.09)');
    groundGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = groundGlow;
    ctx.beginPath();
    ctx.ellipse(lx, y + sz - 3, 22, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // 6. Street lantern enclosure with warm amber bloom & glass panes
    const glow = ctx.createRadialGradient(lx, ly, 1, lx, ly, 16);
    glow.addColorStop(0, 'rgba(254, 240, 138, 0.85)');
    glow.addColorStop(0.4, 'rgba(245, 158, 11, 0.42)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lx, ly, 16, 0, Math.PI * 2);
    ctx.fill();

    // Lantern iron frame & glass housing with beveled hood
    ctx.fillStyle = '#090d16';
    ctx.beginPath();
    ctx.moveTo(lx - 5, ly - 5);
    ctx.lineTo(lx, ly - 8);
    ctx.lineTo(lx + 5, ly - 5);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#475569'; // Sunlit roof face (120°)
    ctx.beginPath();
    ctx.moveTo(lx - 5, ly - 5);
    ctx.lineTo(lx, ly - 8);
    ctx.lineTo(lx, ly - 5);
    ctx.closePath();
    ctx.fill();

    // Bottom tray
    ctx.fillStyle = '#090d16';
    ctx.fillRect(lx - 3.5, ly + 4, 7, 1.8);

    // Glowing filament core
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(lx, ly, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff'; // White-hot center
    ctx.beginPath();
    ctx.arc(lx - 0.5, ly - 0.5, 1.2, 0, Math.PI * 2);
    ctx.fill();

    // Fine iron corner struts on lantern housing
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 0.9;
    ctx.strokeRect(lx - 3.5, ly - 5, 7, 9);

    ctx.restore();
  }

  // Street Skate Training Cone (Cidade Skate)
  private desenharConeSkate(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number): void {
    ctx.save();
    const cx = x + sz / 2;
    const cy = y + sz - 6;

    // Directional ground contact shadow offset down-right towards 120° light vector
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.beginPath();
    ctx.ellipse(cx + 2.8, cy + 2.5, 10, 4, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 2, 6, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // 1. Molded square rubber base with rounded corners and bevel lighting
    ctx.fillStyle = '#7c2d12'; // Shadow underside
    ctx.beginPath();
    ctx.roundRect(cx - 6.5, cy - 0.5, 13, 3.5, 1.2);
    ctx.fill();

    ctx.fillStyle = '#ea580c'; // Midtone body
    ctx.beginPath();
    ctx.roundRect(cx - 6, cy - 1.5, 12, 2.5, 1);
    ctx.fill();

    ctx.fillStyle = '#fdba74'; // Sunlit left rim (120°)
    ctx.fillRect(cx - 6, cy - 1.5, 2, 2.5);

    // Tonal base outline
    ctx.strokeStyle = '#7c2d12';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.roundRect(cx - 6.5, cy - 1.5, 13, 4.5, 1.2);
    ctx.stroke();

    // Asphalt contact occlusion line under rubber base
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(cx - 6, cy + 2.8, 12, 1.2);

    // 2. Conical body with 3-tone cylindrical shading & rounded apex
    // Right shadow side
    ctx.fillStyle = '#9a3412';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 15);
    ctx.lineTo(cx + 5, cy - 0.5);
    ctx.lineTo(cx - 5, cy - 0.5);
    ctx.closePath();
    ctx.fill();

    // Midtone orange face
    ctx.fillStyle = '#ea580c';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 15);
    ctx.lineTo(cx + 2, cy - 0.5);
    ctx.lineTo(cx - 5, cy - 0.5);
    ctx.closePath();
    ctx.fill();

    // Sunlit left highlight facet (120° light vector)
    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.moveTo(cx - 0.5, cy - 15);
    ctx.lineTo(cx - 1, cy - 0.5);
    ctx.lineTo(cx - 5, cy - 0.5);
    ctx.closePath();
    ctx.fill();

    // 3. Two authentic retroreflective white stripes with cylindrical shading & under-shadow
    // Lower stripe
    ctx.fillStyle = 'rgba(15, 23, 42, 0.25)'; // Drop shadow under stripe
    ctx.fillRect(cx - 4.2, cy - 4.5, 8.4, 0.8);
    ctx.fillStyle = '#cbd5e1'; // Shaded right side
    ctx.fillRect(cx - 4, cy - 7, 8, 2.8);
    ctx.fillStyle = '#ffffff'; // Sunlit left side (120°)
    ctx.fillRect(cx - 4, cy - 7, 4.5, 2.8);

    // Upper stripe
    ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
    ctx.fillRect(cx - 2.8, cy - 9.5, 5.6, 0.6);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(cx - 2.5, cy - 11.5, 5, 2.2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - 2.5, cy - 11.5, 2.8, 2.2);

    // 4. Tonal cone silhouette outline
    ctx.strokeStyle = '#7c2d12';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(cx - 5, cy - 0.5);
    ctx.lineTo(cx - 0.5, cy - 15);
    ctx.lineTo(cx + 0.5, cy - 15);
    ctx.lineTo(cx + 5, cy - 0.5);
    ctx.stroke();

    ctx.restore();
  }

  // Desert Scrub & Tumbleweed with 3 Arid Botanical Variants:
  // Variant 0: Thorny Tumbleweed Scrub with Golden-Ochre Foliage Tufts & Seed Pods
  // Variant 1: Flowering Creosote Bush with Small Yellow Desert Blossoms & Olive Sprigs
  // Variant 2: Low Sprawling Desert Saltbush with Wind-Blown Flattened Silhouette
  private desenharArbustoDeserto(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number, seed = 0): void {
    ctx.save();
    const cx = x + sz / 2;
    const cy = y + sz - 6;
    const variant = seed % 3;

    // Warm sand contact shadow offset down-right towards 120° light vector
    ctx.fillStyle = 'rgba(120, 53, 15, 0.22)';
    ctx.beginPath();
    ctx.ellipse(cx + 3, cy + 2.5, 14, 5, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(120, 53, 15, 0.45)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 2, 7.5, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Windward sand drift ridge at base with soft contours and desert gravel
    ctx.fillStyle = '#c88738';
    ctx.beginPath();
    ctx.ellipse(cx - 2, cy + 2.5, 9, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#dfa652';
    ctx.beginPath();
    ctx.moveTo(cx - 9, cy + 2);
    ctx.quadraticCurveTo(cx - 3, cy - 1, cx + 4, cy + 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#8c4f18';
    ctx.lineWidth = 0.8;
    ctx.stroke();

    // Tiny desert pebbles anchoring scrub base
    ctx.fillStyle = '#8c4f18';
    ctx.fillRect(cx - 9, cy + 2, 2, 1.2);
    ctx.fillRect(cx + 6, cy + 2.2, 2.5, 1.5);

    if (variant === 1) {
      // -------------------------------------------------------------
      // VARIANT 1: FLOWERING CREOSOTE BUSH (Yellow Blossoms & Resinous Olive Sprigs)
      // -------------------------------------------------------------
      // Upright resinous woody twigs
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(cx, cy); ctx.lineTo(cx - 5, cy - 8); ctx.lineTo(cx - 9, cy - 15);
      ctx.moveTo(cx, cy); ctx.lineTo(cx + 5, cy - 8); ctx.lineTo(cx + 9, cy - 16);
      ctx.moveTo(cx - 1, cy - 6); ctx.lineTo(cx + 1, cy - 14);
      ctx.stroke();

      // Multi-lobed resinous olive leaf clusters
      const drawOliveCluster = (ox: number, oy: number, scale = 1.0) => {
        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(scale, scale);

        // Shadow lobes
        ctx.fillStyle = '#273809';
        ctx.beginPath();
        ctx.ellipse(-2.5, 1, 3.2, 2.2, -0.2, 0, Math.PI * 2);
        ctx.ellipse(2.5, 1, 3.0, 2.0, 0.2, 0, Math.PI * 2);
        ctx.ellipse(0, -1.5, 3.4, 2.4, 0, 0, Math.PI * 2);
        ctx.fill();

        // Midtone olive
        ctx.fillStyle = '#4d7c0f';
        ctx.beginPath();
        ctx.ellipse(-2.5, 0, 3.0, 2.0, -0.2, 0, Math.PI * 2);
        ctx.ellipse(2.5, 0, 2.8, 1.8, 0.2, 0, Math.PI * 2);
        ctx.ellipse(0, -2, 3.2, 2.2, 0, 0, Math.PI * 2);
        ctx.fill();

        // Sunlit upper facet (120°)
        ctx.fillStyle = '#65a30d';
        ctx.beginPath();
        ctx.ellipse(-2.8, -0.8, 2.2, 1.4, -0.2, 0, Math.PI * 2);
        ctx.ellipse(-0.5, -2.6, 2.4, 1.5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Tonal contour
        ctx.strokeStyle = '#1a2e05';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.ellipse(-2.5, 0, 3.0, 2.0, -0.2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(2.5, 0, 2.8, 1.8, 0.2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(0, -2, 3.2, 2.2, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.restore();
      };

      drawOliveCluster(cx - 9, cy - 14, 1.05);
      drawOliveCluster(cx + 9, cy - 15, 1.0);
      drawOliveCluster(cx + 1, cy - 13, 0.95);

      // Delicate 5-petaled yellow creosote desert blooms with golden stamens
      const drawYellowFlower = (fx: number, fy: number) => {
        ctx.fillStyle = '#facc15';
        for (let p = 0; p < 5; p++) {
          const a = (p * Math.PI * 2) / 5;
          ctx.beginPath();
          ctx.arc(fx + Math.cos(a) * 1.8, fy + Math.sin(a) * 1.8, 1.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#ea580c'; // Center stamen
        ctx.beginPath();
        ctx.arc(fx, fy, 0.9, 0, Math.PI * 2);
        ctx.fill();
      };

      drawYellowFlower(cx - 9, cy - 17);
      drawYellowFlower(cx + 9, cy - 18);
      drawYellowFlower(cx + 1, cy - 16);

    } else if (variant === 2) {
      // -------------------------------------------------------------
      // VARIANT 2: LOW SPRAWLING DESERT SALTBUSH (Silvery Sage Foliage)
      // -------------------------------------------------------------
      // Low sand drift mound
      ctx.fillStyle = '#c88738';
      ctx.beginPath();
      ctx.ellipse(cx, cy - 0.5, 12, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#dfa652';
      ctx.beginPath();
      ctx.ellipse(cx - 1, cy - 1, 10, 2.4, 0, 0, Math.PI * 2);
      ctx.fill();

      // Sprawling woody branches
      ctx.strokeStyle = '#5c381c';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(cx - 10, cy - 2);
      ctx.quadraticCurveTo(cx, cy - 6, cx + 11, cy - 2);
      ctx.stroke();

      // Multi-lobed silvery-sage foliage puffs with 3-tone depth
      const drawSagePuff = (px: number, py: number, rx: number, ry: number) => {
        ctx.fillStyle = '#334155'; // Under-shadow
        ctx.beginPath();
        ctx.ellipse(px + 1, py + 1.2, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#64748b'; // Midtone grey-green sage
        ctx.beginPath();
        ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#94a3b8'; // Sunlit crest (120°)
        ctx.beginPath();
        ctx.ellipse(px - rx * 0.28, py - ry * 0.3, rx * 0.65, ry * 0.55, -0.05, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
      };

      drawSagePuff(cx - 6, cy - 4, 6.5, 3.5);
      drawSagePuff(cx + 6, cy - 4, 6.5, 3.5);
      drawSagePuff(cx, cy - 6, 5.5, 3.2);

    } else {
      // -------------------------------------------------------------
      // VARIANT 0: CLASSICAL THORNY TUMBLEWEED SCRUB
      // -------------------------------------------------------------
      // 1. Twisted dry thorny branches with natural bifurcations and tonal outlines
      ctx.strokeStyle = '#451a03'; // Branch shadow underside
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx, cy); ctx.lineTo(cx - 6, cy - 8); ctx.lineTo(cx - 10, cy - 14);
      ctx.moveTo(cx, cy); ctx.lineTo(cx + 5, cy - 7); ctx.lineTo(cx + 9, cy - 13);
      ctx.moveTo(cx - 3, cy - 4); ctx.lineTo(cx, cy - 16);
      ctx.stroke();

      ctx.strokeStyle = '#b45309'; // Sunlit branch upper facet (120°)
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx - 0.5, cy - 1); ctx.lineTo(cx - 6.5, cy - 9); ctx.lineTo(cx - 10.5, cy - 15);
      ctx.moveTo(cx - 0.5, cy - 1); ctx.lineTo(cx + 4.5, cy - 8); ctx.lineTo(cx + 8.5, cy - 14);
      ctx.stroke();

      // 2. Volumetric golden-ochre foliage clusters with organic scalloped tufts
      // Underside shadow puffs
      ctx.fillStyle = '#8c4f18';
      ctx.beginPath();
      ctx.arc(cx - 6.5, cy - 9.5, 4.5, 0, Math.PI * 2);
      ctx.arc(cx + 6.5, cy - 8.5, 5, 0, Math.PI * 2);
      ctx.arc(cx + 0.5, cy - 12.5, 4, 0, Math.PI * 2);
      ctx.fill();

      // Midtone warm amber puffs
      ctx.fillStyle = '#c88738';
      ctx.beginPath();
      ctx.arc(cx - 7, cy - 10.5, 4, 0, Math.PI * 2);
      ctx.arc(cx + 6, cy - 9.5, 4.4, 0, Math.PI * 2);
      ctx.arc(cx, cy - 13.5, 3.5, 0, Math.PI * 2);
      ctx.fill();

      // Sunlit top-left highlights (120° light vector)
      ctx.fillStyle = '#dfa652';
      ctx.beginPath();
      ctx.arc(cx - 8, cy - 11.5, 2.4, 0, Math.PI * 2);
      ctx.arc(cx + 5, cy - 10.5, 2.6, 0, Math.PI * 2);
      ctx.arc(cx - 1, cy - 14.5, 2.2, 0, Math.PI * 2);
      ctx.fill();

      // Tonal foliage tuft contours
      ctx.strokeStyle = '#5c3008';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.arc(cx - 7, cy - 10.5, 4.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + 6, cy - 9.5, 4.6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy - 13.5, 3.6, 0, Math.PI * 2);
      ctx.stroke();

      // Specular glints on dry seed pods
      ctx.fillStyle = '#f5cb7b';
      ctx.fillRect(cx - 8.5, cy - 12.5, 1.2, 1.2);
      ctx.fillRect(cx + 4.5, cy - 11.5, 1.2, 1.2);
    }

    ctx.restore();
  }

  // Volcanic Basalt Rock Formations with 3 Geological Variants:
  // Variant 0: Columnar Basalt Prisms with Pulsating Molten Magma Fissure
  // Variant 1: Stepped Hexagonal Basalt Plateau with Molten Lava Seep Droplets
  // Variant 2: Vesicular Volcanic Bomb Crag with Porous Cavities & Sharp Obsidian Spikes
  private desenharRochaBasalto(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number, seed = 0): void {
    ctx.save();
    const cx = x + sz / 2;
    const cy = y + sz - 8;
    const variant = seed % 3;
    const time = Date.now() / 200;
    const pulse = Math.sin(time + seed) * 0.25 + 0.75;

    // Deep volcanic ground shadow offset down-right towards 120° light vector
    ctx.fillStyle = 'rgba(12, 10, 9, 0.32)';
    ctx.beginPath();
    ctx.ellipse(cx + 3, cy + 3.5, 16, 6, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(12, 10, 9, 0.55)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 3, 9, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Volcanic ash & scorch ground bedding with magma bounce glow
    ctx.fillStyle = '#0c0a09';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 3.2, 12, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(239, 68, 68, ${0.18 * pulse})`;
    ctx.fillRect(cx - 7, cy + 3, 14, 1.5);

    if (variant === 1) {
      // -------------------------------------------------------------
      // VARIANT 1: STEPPED HEXAGONAL BASALT PLATEAU WITH MOLTEN SEEP
      // -------------------------------------------------------------
      // Stepped multi-tiered basalt prisms
      // Tier 1 (Base platform)
      ctx.fillStyle = '#1c1917';
      ctx.fillRect(cx - 13, cy - 6, 26, 12);
      ctx.fillStyle = '#292524';
      ctx.fillRect(cx - 12, cy - 5, 24, 10);
      ctx.fillStyle = '#57534e';
      ctx.fillRect(cx - 12, cy - 5, 6, 10);

      // Tier 2 (Upper stepped prism)
      ctx.fillStyle = '#1c1917';
      ctx.fillRect(cx - 7, cy - 14, 15, 8);
      ctx.fillStyle = '#44403c';
      ctx.fillRect(cx - 6.5, cy - 13.5, 13, 7);
      ctx.fillStyle = '#78716c';
      ctx.fillRect(cx - 6.5, cy - 13.5, 4, 7);

      ctx.strokeStyle = '#0c0a09';
      ctx.lineWidth = 1.0;
      ctx.strokeRect(cx - 13, cy - 6, 26, 12);
      ctx.strokeRect(cx - 7, cy - 14, 15, 8);

      // Molten orange magma seeping over the lower edge
      ctx.fillStyle = `rgba(239, 68, 68, ${pulse})`;
      ctx.fillRect(cx + 4, cy + 3, 6, 3);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(cx + 5, cy + 3.5, 4, 1.5);

    } else if (variant === 2) {
      // -------------------------------------------------------------
      // VARIANT 2: VESICULAR VOLCANIC BOMB CRAG (Porous Obsidian Spikes)
      // -------------------------------------------------------------
      // Rugged rounded crag with porous vesicles
      ctx.fillStyle = '#1c1917';
      ctx.beginPath();
      ctx.ellipse(cx, cy - 3, 13, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#292524';
      ctx.beginPath();
      ctx.ellipse(cx - 1, cy - 4, 11.5, 8.8, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#57534e'; // Sunlit crest (120°)
      ctx.beginPath();
      ctx.ellipse(cx - 3.5, cy - 6, 6.5, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Sharp obsidian glass spike protruding from crag
      ctx.fillStyle = '#0c0a09';
      ctx.beginPath();
      ctx.moveTo(cx - 2, cy - 13);
      ctx.lineTo(cx + 4, cy - 7);
      ctx.lineTo(cx - 4, cy - 7);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#a8a29e'; // Specular glint on spike edge
      ctx.fillRect(cx - 2, cy - 12, 1, 4);

      // Porous vesicular air cavities (vesicles)
      ctx.fillStyle = '#0c0a09';
      ctx.beginPath();
      ctx.arc(cx - 6, cy - 2, 1.8, 0, Math.PI * 2);
      ctx.arc(cx + 3, cy - 5, 1.4, 0, Math.PI * 2);
      ctx.arc(cx + 5, cy - 1, 2.0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#0c0a09';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(cx, cy - 3, 13, 10, 0, 0, Math.PI * 2);
      ctx.stroke();

    } else {
      // -------------------------------------------------------------
      // VARIANT 0: COLUMNAR BASALT PRISMS WITH MAGMA FISSURE
      // -------------------------------------------------------------
      // 1. Columnar Basalt with distinct chiseled geometric facets & polygonal prisms
      // Deep shadow flank on right
      ctx.fillStyle = '#1c1917';
      ctx.beginPath();
      ctx.moveTo(cx - 12, cy + 3);
      ctx.lineTo(cx - 9, cy - 9);
      ctx.lineTo(cx + 3, cy - 13);
      ctx.lineTo(cx + 12, cy - 5);
      ctx.lineTo(cx + 13, cy + 3);
      ctx.closePath();
      ctx.fill();

      // Front vertical facet
      ctx.fillStyle = '#292524';
      ctx.beginPath();
      ctx.moveTo(cx - 11, cy + 2);
      ctx.lineTo(cx - 8, cy - 8);
      ctx.lineTo(cx + 3, cy - 12);
      ctx.lineTo(cx + 4, cy + 2);
      ctx.closePath();
      ctx.fill();

      // Sunlit top-left planar facet (120° light vector)
      ctx.fillStyle = '#57534e';
      ctx.beginPath();
      ctx.moveTo(cx - 11, cy + 2);
      ctx.lineTo(cx - 8, cy - 8);
      ctx.lineTo(cx + 2, cy - 12);
      ctx.lineTo(cx - 1, cy + 1);
      ctx.closePath();
      ctx.fill();

      // Sharp sunlit crest ridge (120°)
      ctx.strokeStyle = '#a8a29e';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(cx - 8, cy - 8);
      ctx.lineTo(cx + 2, cy - 12);
      ctx.stroke();

      // 2. Tonal basalt rock contour (eliminates plain fill or dark blobs)
      ctx.strokeStyle = '#0c0a09';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(cx - 12, cy + 3);
      ctx.lineTo(cx - 9, cy - 9);
      ctx.lineTo(cx + 3, cy - 13);
      ctx.lineTo(cx + 12, cy - 5);
      ctx.lineTo(cx + 13, cy + 3);
      ctx.closePath();
      ctx.stroke();

      // Columnar seam line
      ctx.strokeStyle = '#0c0a09';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(cx + 4, cy + 2);
      ctx.lineTo(cx + 3, cy - 12);
      ctx.stroke();

      // 3. Magma fissure with pulsating fiery glow and bounce light onto rock facets
      // Fiery ambient bounce light on rock walls
      ctx.strokeStyle = `rgba(239, 68, 68, ${0.4 * pulse})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx - 5, cy - 5);
      ctx.lineTo(cx + 1, cy - 2);
      ctx.lineTo(cx + 6, cy + 1);
      ctx.stroke();

      // Hot magma core
      ctx.strokeStyle = `rgba(239, 68, 68, ${pulse})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - 5, cy - 5);
      ctx.lineTo(cx + 1, cy - 2);
      ctx.lineTo(cx + 6, cy + 1);
      ctx.stroke();

      // White-hot filament at fissure center
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx - 4, cy - 5);
      ctx.lineTo(cx, cy - 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  // Artisan Japanese Dojo Table Tennis Table with Cedar Kigumi Frame, Emerald Urushi Lacquer & Stone Footers
  private desenharMesaPingPong(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number, seed = 0): void {
    ctx.save();
    // 1. Directional ground contact shadows under table legs offset to bottom-right
    ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
    ctx.beginPath();
    ctx.ellipse(x + 12, y + sz - 2.5, 9, 3.5, 0.08, 0, Math.PI * 2);
    ctx.ellipse(x + sz - 8, y + sz - 2.5, 9, 3.5, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.beginPath();
    ctx.ellipse(x + 10.5, y + sz - 3, 5, 2.2, 0, 0, Math.PI * 2);
    ctx.ellipse(x + sz - 10.5, y + sz - 3, 5, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Ground integration: Smooth garden stone pedestals (Kutsugi-ishi) & grass tufts anchoring the legs
    ctx.fillStyle = '#334155'; // Stone footer shadow
    ctx.fillRect(x + 7.5, y + sz - 4.5, 6, 2.5);
    ctx.fillRect(x + sz - 13.5, y + sz - 4.5, 6, 2.5);
    ctx.fillStyle = '#64748b'; // Stone footer sunlit face (120°)
    ctx.fillRect(x + 7.5, y + sz - 4.5, 5.5, 1.2);
    ctx.fillRect(x + sz - 13.5, y + sz - 4.5, 5.5, 1.2);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 0.8;
    ctx.strokeRect(x + 7.5, y + sz - 4.5, 6, 2.5);
    ctx.strokeRect(x + sz - 13.5, y + sz - 4.5, 6, 2.5);

    // Natural grass blade tufts around stone footers
    ctx.fillStyle = '#166534';
    ctx.beginPath();
    ctx.moveTo(x + 6, y + sz - 2); ctx.lineTo(x + 5, y + sz - 6); ctx.lineTo(x + 7.5, y + sz - 3);
    ctx.moveTo(x + 14, y + sz - 2); ctx.lineTo(x + 15.5, y + sz - 5.5); ctx.lineTo(x + 16, y + sz - 2.5);
    ctx.moveTo(x + sz - 15, y + sz - 2); ctx.lineTo(x + sz - 16, y + sz - 5.5); ctx.lineTo(x + sz - 14, y + sz - 2.5);
    ctx.moveTo(x + sz - 7, y + sz - 2); ctx.lineTo(x + sz - 6, y + sz - 6); ctx.lineTo(x + sz - 5.5, y + sz - 2.5);
    ctx.fill();
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(x + 5, y + sz - 6, 1, 1.2);
    ctx.fillRect(x + sz - 6, y + sz - 6, 1, 1.2);

    // 2. Solid dark cedar timber legs & kigumi undercarriage
    ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.fillRect(x + 7, y + sz - 16, sz - 14, 4);

    ctx.fillStyle = '#1c0f09'; // Shadow side right
    ctx.fillRect(x + 9, y + sz - 17, 3.5, 14);
    ctx.fillRect(x + sz - 12.5, y + sz - 17, 3.5, 14);
    ctx.fillStyle = '#78350f'; // Midtone cedar
    ctx.fillRect(x + 9, y + sz - 17, 2.2, 14);
    ctx.fillRect(x + sz - 12.5, y + sz - 17, 2.2, 14);
    ctx.fillStyle = '#b45309'; // Sunlit left edge (120°)
    ctx.fillRect(x + 9, y + sz - 17, 1.0, 14);
    ctx.fillRect(x + sz - 12.5, y + sz - 17, 1.0, 14);

    ctx.strokeStyle = '#0f0805';
    ctx.lineWidth = 1.0;
    ctx.strokeRect(x + 9, y + sz - 17, 3.5, 14);
    ctx.strokeRect(x + sz - 12.5, y + sz - 17, 3.5, 14);

    // Traditional cedar stretcher beam with mortise joint wedges
    ctx.fillStyle = '#1c0f09';
    ctx.fillRect(x + 10, y + sz - 8, sz - 20, 2.5);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(x + 10, y + sz - 8, sz - 20, 1.2);
    ctx.strokeStyle = '#0f0805';
    ctx.lineWidth = 0.8;
    ctx.strokeRect(x + 10, y + sz - 8, sz - 20, 2.5);

    // 3. Tabletop chassis: Rich emerald urushi lacquer playing surface with gold trim
    ctx.fillStyle = '#022c22'; // Deep shadow underside
    ctx.beginPath();
    ctx.roundRect(x + 5, y + sz - 23, sz - 10, 7.5, 1.8);
    ctx.fill();

    ctx.fillStyle = '#064e3b'; // Midtone green lacquer apron
    ctx.beginPath();
    ctx.roundRect(x + 5, y + sz - 23, sz - 10, 5.5, 1.5);
    ctx.fill();

    // Imperial emerald playing surface (120° light vector)
    ctx.fillStyle = '#047857';
    ctx.beginPath();
    ctx.roundRect(x + 5, y + sz - 23, sz - 10, 3.8, 1.2);
    ctx.fill();
    ctx.fillStyle = '#10b981'; // Top sheen
    ctx.fillRect(x + 5.5, y + sz - 23, sz - 11, 2.2);

    // Top-left specular edge sheen (120°)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.fillRect(x + 5.5, y + sz - 23, sz - 11, 0.8);
    ctx.fillRect(x + 5.2, y + sz - 23, 0.8, 3.4);

    // Gold corner caps (ferrules)
    ctx.fillStyle = '#facc15';
    ctx.fillRect(x + 5, y + sz - 23, 2, 2.5);
    ctx.fillRect(x + sz - 7, y + sz - 23, 2, 2.5);

    // Tonal tabletop outline
    ctx.strokeStyle = '#022c22';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.roundRect(x + 5, y + sz - 23, sz - 10, 5.5, 1.5);
    ctx.stroke();

    // Crisp white tournament boundary lines with gold-leaf center divider
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 0.9;
    ctx.strokeRect(x + 6, y + sz - 22.5, sz - 12, 3.0);
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(x + 6, y + sz - 21);
    ctx.lineTo(x + sz - 6, y + sz - 21);
    ctx.stroke();

    // 4. Center Net assembly: Turned dark cedar posts with woven silk net & brass top cord
    ctx.fillStyle = '#1c0f09';
    ctx.fillRect(x + sz / 2 - 1.2, y + sz - 27, 2.4, 7.5);
    ctx.fillStyle = '#facc15'; // Brass cap
    ctx.fillRect(x + sz / 2 - 1.5, y + sz - 27.5, 3, 1.2);

    // Fine mesh net with woven pattern
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.fillRect(x + sz / 2 - 0.6, y + sz - 27, 1.2, 5.8);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + sz / 2 - 1, y + sz - 27.5, 2, 1.2);

    // Traditional red table tennis paddle resting on table surface
    ctx.save();
    ctx.translate(x + 12, y + sz - 22);
    ctx.rotate(-0.15);
    // Paddle shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(2, 1.5, 3.2, 2.0, 0, 0, Math.PI * 2);
    ctx.fill();
    // Bamboo handle
    ctx.fillStyle = '#b45309';
    ctx.fillRect(-3, -0.6, 3, 1.2);
    // Red rubber face
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.ellipse(2, 0, 3, 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#991b1b';
    ctx.lineWidth = 0.6;
    ctx.stroke();
    ctx.restore();

    // 5. Animated ball bouncing with dynamic circular drop shadow on table surface
    const ballPhase = Date.now() / 150;
    const bounceHeight = Math.abs(Math.sin(ballPhase)) * 8;
    const ballY = y + sz - 23 - bounceHeight;
    const ballX = x + sz / 2 + Math.cos(ballPhase) * 5;

    // Ball contact shadow on table
    const shadowAlpha = 0.45 - (bounceHeight / 8) * 0.25;
    const shadowSize = 1.2 + (bounceHeight / 8) * 0.8;
    ctx.fillStyle = `rgba(15, 23, 42, ${shadowAlpha})`;
    ctx.beginPath();
    ctx.ellipse(ballX + 1, y + sz - 21.5, shadowSize, shadowSize * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Ball with spherical 120° volume
    ctx.fillStyle = '#cbd5e1'; // Shadow side
    ctx.beginPath();
    ctx.arc(ballX, ballY, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff'; // Sunlit face
    ctx.beginPath();
    ctx.arc(ballX - 0.4, ballY - 0.4, 1.4, 0, Math.PI * 2);
    ctx.fill();

    // Subtle orange tournament crest on ball
    ctx.fillStyle = '#ea580c';
    ctx.beginPath();
    ctx.arc(ballX, ballY, 0.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // Traditional Japanese Spectator Tatami Mat (Vila & Torneio)
  private desenharTatamiSpectator(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number): void {
    ctx.save();
    // Perimeter contact shadow offset down-right towards 120° light vector
    ctx.fillStyle = 'rgba(15, 23, 42, 0.18)';
    ctx.beginPath();
    ctx.roundRect(x + 6, y + 4, sz - 8, sz - 6, 1.5);
    ctx.fill();

    // 1. Natural Igusa rush mat body with volumetric gradient
    ctx.fillStyle = '#65a30d'; // Shadow edge
    ctx.fillRect(x + 4, y + 2, sz - 8, sz - 6);
    ctx.fillStyle = '#bef264'; // Sunlit surface (120°)
    ctx.fillRect(x + 5, y + 3, sz - 10, sz - 8);

    // Woven rush reed grain texture
    ctx.strokeStyle = '#a3e635';
    ctx.lineWidth = 0.8;
    for (let r = y + 5; r < y + sz - 6; r += 2.8) {
      ctx.beginPath();
      ctx.moveTo(x + 6, r);
      ctx.lineTo(x + sz - 6, r);
      ctx.stroke();
    }

    // 2. Brocade fabric borders (Heri) with stitched 120° highlight, shadow & diamond kamon accents
    ctx.fillStyle = '#022c22'; // Shadow underside of border
    ctx.fillRect(x + 4, y + 2, 3.2, sz - 6);
    ctx.fillRect(x + sz - 7.2, y + 2, 3.2, sz - 6);

    ctx.fillStyle = '#14532d'; // Heri midtone dark green
    ctx.fillRect(x + 4, y + 2, 2.5, sz - 6);
    ctx.fillRect(x + sz - 6.5, y + 2, 2.5, sz - 6);

    ctx.fillStyle = '#4ade80'; // Top-left stitched edge highlight (120°)
    ctx.fillRect(x + 4, y + 2, 0.8, sz - 6);
    ctx.fillRect(x + sz - 6.5, y + 2, 0.8, sz - 6);

    // Gold diamond stitching details on Heri brocade
    ctx.fillStyle = '#fef08a';
    for (let hy = y + 6; hy < y + sz - 6; hy += 6) {
      ctx.fillRect(x + 5, hy, 1, 1);
      ctx.fillRect(x + sz - 5.5, hy, 1, 1);
    }

    // Tonal border contour
    ctx.strokeStyle = '#022c22';
    ctx.lineWidth = 1.0;
    ctx.strokeRect(x + 4, y + 2, sz - 8, sz - 6);

    ctx.restore();
  }

  // Competition Bouldering / Climbing Wall (Parede Escalada)
  private desenharParedeEscalada(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number, seed = 0): void {
    ctx.save();
    // Soft ground contact shadow offset down-right towards 120° light vector
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.beginPath();
    ctx.ellipse(x + sz / 2 + 3.5, y + sz - 2, sz * 0.46, 5.5, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
    ctx.beginPath();
    ctx.ellipse(x + sz / 2, y + sz - 2.5, sz * 0.28, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Ground integration: Competition safety crash mat with smooth river pebble border and turf tufts
    // Smooth river pebble border
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.ellipse(x + 4.5, y + sz - 3, 2.5, 1.4, 0, 0, Math.PI * 2);
    ctx.ellipse(x + sz - 4.5, y + sz - 3, 2.5, 1.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.ellipse(x + 4, y + sz - 3.4, 1.8, 0.9, 0, 0, Math.PI * 2);
    ctx.ellipse(x + sz - 5, y + sz - 3.4, 1.8, 0.9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Turf tufts at corners
    ctx.fillStyle = '#166534';
    ctx.beginPath();
    ctx.moveTo(x + 3, y + sz - 2); ctx.lineTo(x + 2, y + sz - 5); ctx.lineTo(x + 4, y + sz - 3);
    ctx.moveTo(x + sz - 4, y + sz - 2); ctx.lineTo(x + sz - 3, y + sz - 5.5); ctx.lineTo(x + sz - 2, y + sz - 2.5);
    ctx.fill();

    // Rubber safety crash mat
    ctx.fillStyle = '#0f172a'; // Base shadow crease under mat
    ctx.fillRect(x + 5, y + sz - 3.5, sz - 10, 2);
    ctx.fillStyle = '#1e293b'; // Rubber safety mat body
    ctx.beginPath();
    ctx.roundRect(x + 5.5, y + sz - 4.8, sz - 11, 3.4, 1);
    ctx.fill();
    ctx.fillStyle = '#334155'; // Top bevel highlight
    ctx.fillRect(x + 6, y + sz - 4.8, sz - 12, 0.8);
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 0.8;
    ctx.strokeRect(x + 5.5, y + sz - 4.8, sz - 11, 3.4);

    // 1. Artisanal Cedar Timber Boulder Wall Frame with dark cedar perimeter and vertical joints
    ctx.fillStyle = '#1c0f09'; // Shadow frame flank
    ctx.beginPath();
    ctx.roundRect(x + 6, y + 4, sz - 12, sz - 9, 2);
    ctx.fill();

    ctx.fillStyle = '#451a03'; // Dark cedar timber body
    ctx.fillRect(x + 7, y + 5, sz - 14, sz - 11);
    ctx.fillStyle = '#78350f'; // Surface cedar face
    ctx.fillRect(x + 8, y + 6, sz - 16, sz - 13);

    // Cedar timber plank seams
    ctx.fillStyle = '#291811';
    ctx.fillRect(x + 8, y + 14, sz - 16, 0.9);
    ctx.fillRect(x + 8, y + 23, sz - 16, 0.9);
    ctx.fillRect(x + 8, y + 31, sz - 16, 0.9);

    // Subtle cedar grain lines
    ctx.strokeStyle = 'rgba(69, 26, 3, 0.45)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(x + 9, y + 10);
    ctx.quadraticCurveTo(x + 18, y + 8, x + sz - 9, y + 11);
    ctx.moveTo(x + 9, y + 19);
    ctx.quadraticCurveTo(x + 22, y + 21, x + sz - 9, y + 18);
    ctx.moveTo(x + 9, y + 27);
    ctx.quadraticCurveTo(x + 16, y + 29, x + sz - 9, y + 26);
    ctx.stroke();

    // Top-left sunlit bevels (120° light vector)
    ctx.fillStyle = '#d97706';
    ctx.fillRect(x + 6, y + 4, sz - 12, 1.8);
    ctx.fillRect(x + 6, y + 4, 1.8, sz - 9);

    // Brass corner braces on the frame
    ctx.fillStyle = '#facc15';
    ctx.fillRect(x + 6, y + 4, 2.5, 2.5);
    ctx.fillRect(x + sz - 8.5, y + 4, 2.5, 2.5);
    ctx.strokeStyle = '#854d0e';
    ctx.lineWidth = 0.6;
    ctx.strokeRect(x + 6, y + 4, 2.5, 2.5);
    ctx.strokeRect(x + sz - 8.5, y + 4, 2.5, 2.5);

    // T-nut socket grid dots
    ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
    for (let gx = x + 11; gx < x + sz - 8; gx += 8) {
      for (let gy = y + 9; gy < y + sz - 9; gy += 7) {
        ctx.fillRect(gx, gy, 1, 1);
      }
    }

    // Tonal wall perimeter outline
    ctx.strokeStyle = '#1c0f09';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.roundRect(x + 6, y + 4, sz - 12, sz - 9, 2);
    ctx.stroke();

    // 2. Realistic sculpted holds: Fusion of Japanese river stones, carved bamboo nodules & competition resin holds
    const holdData = [
      { ox: 12, oy: 10, col: '#ef4444', hl: '#fca5a5', out: '#991b1b', type: 'jug' },
      { ox: 20, oy: 15, col: '#0284c7', hl: '#7dd3fc', out: '#0369a1', type: 'crimp' },
      { ox: 10, oy: 22, col: '#d97706', hl: '#fde68a', out: '#78350f', type: 'bamboo' }, // Carved bamboo nodule
      { ox: 22, oy: 26, col: '#64748b', hl: '#cbd5e1', out: '#334155', type: 'stone' },  // River stone
      { ox: 14, oy: 32, col: '#10b981', hl: '#6ee7b7', out: '#047857', type: 'sloper' },
      { ox: 24, oy: 10, col: '#a855f7', hl: '#e9d5ff', out: '#7e22ce', type: 'crimp' },
      { ox: 18, oy: 20, col: '#f97316', hl: '#fdba74', out: '#c2410c', type: 'sloper' },
    ];

    for (let i = 0; i < holdData.length; i++) {
      const h = holdData[i];
      const hx = x + h.ox;
      const hy = y + h.oy;

      // Drop shadow cast downward onto the wall
      ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
      ctx.beginPath();
      ctx.ellipse(hx + 1.2, hy + 1.8, 3.2, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();

      // Hold body
      ctx.fillStyle = h.col;
      ctx.beginPath();
      if (h.type === 'crimp') {
        ctx.roundRect(hx - 2.8, hy - 1.5, 5.6, 3, 1);
      } else if (h.type === 'sloper' || h.type === 'bamboo') {
        ctx.ellipse(hx, hy, 3.5, 2.5, 0.2, 0, Math.PI * 2);
      } else if (h.type === 'stone') {
        ctx.ellipse(hx, hy, 3.8, 2.4, -0.15, 0, Math.PI * 2);
      } else {
        ctx.arc(hx, hy, 2.8, 0, Math.PI * 2);
      }
      ctx.fill();

      // Top-left 120° specular highlight
      ctx.fillStyle = h.hl;
      ctx.beginPath();
      ctx.arc(hx - 0.9, hy - 0.9, 1.2, 0, Math.PI * 2);
      ctx.fill();

      // Tonal hold outline
      ctx.strokeStyle = h.out;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      if (h.type === 'crimp') {
        ctx.roundRect(hx - 2.8, hy - 1.5, 5.6, 3, 1);
      } else if (h.type === 'sloper' || h.type === 'bamboo') {
        ctx.ellipse(hx, hy, 3.5, 2.5, 0.2, 0, Math.PI * 2);
      } else if (h.type === 'stone') {
        ctx.ellipse(hx, hy, 3.8, 2.4, -0.15, 0, Math.PI * 2);
      } else {
        ctx.arc(hx, hy, 2.8, 0, Math.PI * 2);
      }
      ctx.stroke();

      // Center hex-bolt socket recess
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(hx - 0.6, hy - 0.6, 1.2, 1.2);
    }

    // 3. Alpine Summit Snow Mantle & Crystal Icicles on top beam
    ctx.fillStyle = '#cbd5e1'; // Snow under-shadow
    ctx.fillRect(x + 5, y + 2.5, sz - 10, 3.5);
    ctx.fillStyle = '#f8fafc'; // Pure alpine snow bank
    ctx.beginPath();
    ctx.moveTo(x + 5, y + 5);
    ctx.quadraticCurveTo(x + sz / 2, y + 1.5, x + sz - 5, y + 5);
    ctx.lineTo(x + sz - 5, y + 1.5);
    ctx.quadraticCurveTo(x + sz / 2, y - 0.5, x + 5, y + 1.5);
    ctx.closePath();
    ctx.fill();

    // Small hanging icicles
    ctx.fillStyle = 'rgba(224, 242, 254, 0.85)';
    ctx.beginPath();
    ctx.moveTo(x + 12, y + 5); ctx.lineTo(x + 13, y + 8.5); ctx.lineTo(x + 14, y + 5);
    ctx.moveTo(x + 22, y + 5); ctx.lineTo(x + 23, y + 9.5); ctx.lineTo(x + 24, y + 5);
    ctx.moveTo(x + 34, y + 5); ctx.lineTo(x + 35, y + 8); ctx.lineTo(x + 36, y + 5);
    ctx.fill();

    // 4. Champion Summit Pennant Flag on top corner
    const flagTime = Date.now() / 350;
    const flagWave = Math.sin(flagTime + x * 0.05) * 1.8;
    // Flagpole
    ctx.fillStyle = '#64748b';
    ctx.fillRect(x + 7, y - 7, 1.5, 11);
    ctx.fillStyle = '#facc15'; // Gold finial ball
    ctx.beginPath();
    ctx.arc(x + 7.7, y - 7.5, 1.3, 0, Math.PI * 2);
    ctx.fill();
    // Crimson pennant flag waving
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.moveTo(x + 8.5, y - 7);
    ctx.lineTo(x + 18 + flagWave, y - 4);
    ctx.lineTo(x + 8.5, y - 1);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff'; // White paw dot on flag
    ctx.fillRect(x + 10, y - 5, 1.5, 1.5);

    // 5. Climber's Chalk Bag & White Chalk Smudges on wall
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)'; // White chalk dust smudges near holds
    ctx.beginPath();
    ctx.ellipse(x + 13, y + 16, 3, 2, 0.2, 0, Math.PI * 2);
    ctx.ellipse(x + 23, y + 19, 3.5, 2.2, -0.3, 0, Math.PI * 2);
    ctx.ellipse(x + 16, y + 26, 4, 2.5, 0.1, 0, Math.PI * 2);
    ctx.fill();

    // Chalk bag clipped to anchor
    ctx.fillStyle = '#0891b2'; // Cyan fabric bag
    ctx.beginPath();
    ctx.ellipse(x + sz - 11, y + 22, 2.5, 3.5, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8fafc'; // White chalk rim
    ctx.fillRect(x + sz - 13, y + 18.5, 4, 1.2);
    ctx.strokeStyle = '#0e7490';
    ctx.lineWidth = 0.7;
    ctx.stroke();

    // 6. Seed-driven variation: Hanging knotted hemp climbing rope
    if (seed % 2 === 1) {
      ctx.strokeStyle = '#d97706'; // Hemp core
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x + sz / 2 - 2, y + 4);
      ctx.quadraticCurveTo(x + sz / 2 + 3, y + 16, x + sz / 2 - 1, y + 26);
      ctx.stroke();

      // Rope knots with highlights
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(x + sz / 2 + 1, y + 12, 1.8, 0, Math.PI * 2);
      ctx.arc(x + sz / 2, y + 22, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 0.6;
      ctx.stroke();
    }

    ctx.restore();
  }

  // Authentic Kyudo Archery Target with Woven Straw Boss (Alvo Arquearia)
  private desenharAlvoArquearia(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number, seed = 0): void {
    ctx.save();
    const cx = x + sz / 2;
    const cy = y + sz / 2 - 8;

    // Directional contact shadows under the tripod feet offset to bottom-right
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.beginPath();
    ctx.ellipse(cx - 7, y + sz - 3.5, 7, 3, 0.08, 0, Math.PI * 2);
    ctx.ellipse(cx + 11, y + sz - 3.5, 7, 3, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.beginPath();
    ctx.ellipse(cx - 9, y + sz - 4, 4, 2, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 9, y + sz - 4, 4, 2, 0, 0, Math.PI * 2);
    ctx.fill();

    // 1. Ground anchoring: Kutsugi-ishi smooth river stones under tripod feet
    // Left stone
    ctx.fillStyle = '#334155'; // Stone body shadow
    ctx.beginPath();
    ctx.ellipse(cx - 9, y + sz - 3.5, 4.5, 2.2, -0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#64748b'; // Stone sunlit top
    ctx.beginPath();
    ctx.ellipse(cx - 9.5, y + sz - 4.2, 3.2, 1.4, -0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 0.7;
    ctx.stroke();

    // Right stone
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.ellipse(cx + 9, y + sz - 3.5, 4.2, 2.0, 0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.ellipse(cx + 8.5, y + sz - 4.2, 3.0, 1.3, 0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 0.7;
    ctx.stroke();

    // 2. Wooden A-frame tripod with mortise joints & tonal timber contours
    ctx.strokeStyle = '#291811'; // Shadow flank of legs
    ctx.lineWidth = 3.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx - 9, y + sz - 5);
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + 9, y + sz - 5);
    ctx.stroke();

    ctx.strokeStyle = '#78350f'; // Sunlit timber edge (120°)
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 0.8, cy);
    ctx.lineTo(cx - 9.8, y + sz - 5);
    ctx.moveTo(cx - 0.8, cy);
    ctx.lineTo(cx + 8.2, y + sz - 5);
    ctx.stroke();

    // Ground integration: Wooden anchor pegs & grass blade tufts around tripod feet
    ctx.fillStyle = '#451a03'; // Ground peg shadow
    ctx.fillRect(cx - 10.5, y + sz - 5, 3, 2.5);
    ctx.fillRect(cx + 7.5, y + sz - 5, 3, 2.5);
    ctx.fillStyle = '#92400e'; // Peg sunlit head
    ctx.fillRect(cx - 10.5, y + sz - 5, 2.5, 1);
    ctx.fillRect(cx + 7.5, y + sz - 5, 2.5, 1);

    // Natural grass blade tufts embedding the feet into the turf
    ctx.fillStyle = '#166534';
    ctx.beginPath();
    ctx.moveTo(cx - 13, y + sz - 2); ctx.lineTo(cx - 14.5, y + sz - 6); ctx.lineTo(cx - 12, y + sz - 3);
    ctx.moveTo(cx - 8, y + sz - 2); ctx.lineTo(cx - 7, y + sz - 5.5); ctx.lineTo(cx - 6.5, y + sz - 2.5);
    ctx.moveTo(cx + 6, y + sz - 2); ctx.lineTo(cx + 5, y + sz - 5.5); ctx.lineTo(cx + 7.5, y + sz - 2.5);
    ctx.moveTo(cx + 11, y + sz - 2); ctx.lineTo(cx + 13, y + sz - 6); ctx.lineTo(cx + 12, y + sz - 2.5);
    ctx.fill();
    ctx.fillStyle = '#22c55e'; // Highlighted blade tips
    ctx.fillRect(cx - 14.5, y + sz - 6, 1, 1.2);
    ctx.fillRect(cx + 13, y + sz - 6, 1, 1.2);

    // Timber peg joint at apex with ceremonial silk streamers (Fukinuki)
    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.arc(cx, cy, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#291811';
    ctx.lineWidth = 0.8;
    ctx.stroke();

    // Floating ceremonial silk streamers from apex
    const ribbonTime = Date.now() / 700;
    const waveR1 = Math.sin(ribbonTime + cx * 0.04) * 2.5;
    const waveR2 = Math.cos(ribbonTime * 0.85 + cx * 0.04) * 2;
    // Purple ribbon
    ctx.strokeStyle = '#7e22ce';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.quadraticCurveTo(cx - 6 + waveR1, cy + 8, cx - 10 + waveR1 * 1.4, cy + 18);
    ctx.stroke();
    // White ribbon
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(cx + 0.5, cy);
    ctx.quadraticCurveTo(cx + 4 + waveR2, cy + 9, cx + 7 + waveR2 * 1.3, cy + 19);
    ctx.stroke();

    // Freestanding Yebira Quiver stand on the left flank
    ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.beginPath();
    ctx.ellipse(cx - 16, y + sz - 3.5, 4, 2, 0, 0, Math.PI * 2);
    ctx.fill();
    // Quiver body
    ctx.fillStyle = '#451a03';
    ctx.fillRect(cx - 18, y + sz - 15, 4.5, 12);
    ctx.fillStyle = '#b45309';
    ctx.fillRect(cx - 17.5, y + sz - 14.5, 3.5, 11);
    ctx.fillStyle = '#fde68a'; // Gold brass bands
    ctx.fillRect(cx - 18, y + sz - 14, 4.5, 1);
    ctx.fillRect(cx - 18, y + sz - 7, 4.5, 1);
    // Arrows resting in quiver
    ctx.strokeStyle = '#b45309'; ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(cx - 16, y + sz - 14); ctx.lineTo(cx - 18, y + sz - 24);
    ctx.moveTo(cx - 15.5, y + sz - 14); ctx.lineTo(cx - 15, y + sz - 25);
    ctx.moveTo(cx - 15, y + sz - 14); ctx.lineTo(cx - 12, y + sz - 23);
    ctx.stroke();
    // White fletching feathers
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - 19.5, y + sz - 24, 2, 3);
    ctx.fillRect(cx - 16, y + sz - 25, 2, 3);
    ctx.fillRect(cx - 13, y + sz - 23, 2, 3);

    // 3. Traditional woven straw boss (Mato / Komodaru) behind target
    ctx.fillStyle = '#451a03'; // Under-boss shadow
    ctx.beginPath();
    ctx.arc(cx + 1.2, cy + 1.2, 15.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#78350f'; // Straw shadow rim
    ctx.beginPath();
    ctx.arc(cx, cy, 15, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#b45309'; // Straw body
    ctx.beginPath();
    ctx.arc(cx, cy, 14.5, 0, Math.PI * 2);
    ctx.fill();

    // Bound hemp rope binding around straw perimeter
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.arc(cx, cy, 14.5, 0, Math.PI * 2);
    ctx.stroke();

    // Tonal straw boss outline
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(cx, cy, 15, 0, Math.PI * 2);
    ctx.stroke();

    // 4. Concentric target rings (Official Kyudo Kasumi Mato) with clean contours & 120° curvature volume
    ctx.fillStyle = '#0f172a'; // Black outer ring
    ctx.beginPath();
    ctx.arc(cx, cy, 13.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff'; // White ring
    ctx.beginPath();
    ctx.arc(cx, cy, 10.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0284c7'; // Blue ring
    ctx.beginPath();
    ctx.arc(cx, cy, 7.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#dc2626'; // Bullseye red center
    ctx.beginPath();
    ctx.arc(cx, cy, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#facc15'; // Golden central pin
    ctx.beginPath();
    ctx.arc(cx, cy, 1.5, 0, Math.PI * 2);
    ctx.fill();

    // Clean tonal outlines between rings
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.4)';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.arc(cx, cy, 10.5, 0, Math.PI * 2);
    ctx.arc(cx, cy, 7.2, 0, Math.PI * 2);
    ctx.arc(cx, cy, 3.8, 0, Math.PI * 2);
    ctx.stroke();

    // Subtle 120° top-left specular sheen on target face
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.beginPath();
    ctx.ellipse(cx - 4, cy - 4, 6, 3, -Math.PI / 4, 0, Math.PI * 2);
    ctx.fill();

    // 5. Seed-driven variation: Stuck Kyudo arrows (Ya) with bamboo shaft & feathered fletching
    const arrowVariant = seed % 3;
    if (arrowVariant === 1) {
      // One arrow stuck in outer Kasumi ring
      this.desenharFlechaAlvo(ctx, cx + 5.5, cy - 4.5, -0.42);
    } else if (arrowVariant === 2) {
      // Two arrows: one bullseye gold pin, one in upper-left blue
      this.desenharFlechaAlvo(ctx, cx, cy, -0.15);
      this.desenharFlechaAlvo(ctx, cx - 4.8, cy - 3.2, -0.55);
    }

    ctx.restore();
  }

  // Helper to render an authentic stuck Kyudo arrow (Ya) with bamboo shaft, horn nock, and white feathered fletching
  private desenharFlechaAlvo(ctx: CanvasRenderingContext2D, ax: number, ay: number, ang: number): void {
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(ang);

    // Arrow drop shadow onto target boss
    ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.beginPath();
    ctx.ellipse(4, 2.5, 5, 1, 0, 0, Math.PI * 2);
    ctx.fill();

    // Bamboo shaft
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(12, -2);
    ctx.stroke();

    // White hawk fletching feathers (Yabane) with red thread binding
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(7, -1.2);
    ctx.lineTo(12, -4);
    ctx.lineTo(11, -1.8);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(7, -1.2);
    ctx.lineTo(12, 1);
    ctx.lineTo(11, -1.8);
    ctx.closePath();
    ctx.fill();

    // Scarlet binding thread on fletching
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(7.5, -2, 1.2, 1.2);
    ctx.fillRect(11, -2.5, 1.0, 1.2);

    ctx.restore();
  }

  // Traditional Japanese Bow Rack (Suporte Bows / Yumi-kake)
  private desenharSuporteBows(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number, seed = 0): void {
    ctx.save();
    // Directional ground contact shadows beneath posts offset down-right
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.beginPath();
    ctx.ellipse(x + 13, y + sz - 2.5, 8, 3.5, 0.08, 0, Math.PI * 2);
    ctx.ellipse(x + sz - 8, y + sz - 2.5, 8, 3.5, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.beginPath();
    ctx.ellipse(x + 10.5, y + sz - 3, 5, 2.2, 0, 0, Math.PI * 2);
    ctx.ellipse(x + sz - 10.5, y + sz - 3, 5, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // 1. Ground anchoring: Kutsugi-ishi stone pedestals under both upright timber posts
    // Left stone
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.ellipse(x + 11, y + sz - 3.2, 4.8, 2.2, -0.04, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.ellipse(x + 10.5, y + sz - 3.9, 3.5, 1.4, -0.04, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 0.7;
    ctx.stroke();

    // Right stone
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.ellipse(x + sz - 11, y + sz - 3.2, 4.8, 2.2, 0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.ellipse(x + sz - 11.5, y + sz - 3.9, 3.5, 1.4, 0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 0.7;
    ctx.stroke();

    // 2. Wooden upright posts with dark cedar mortise joints & tonal timber contours
    ctx.fillStyle = '#1c0f09'; // Shadow side right
    ctx.fillRect(x + 9, y + sz - 25, 3.5, 21);
    ctx.fillRect(x + sz - 12.5, y + sz - 25, 3.5, 21);
    ctx.fillStyle = '#78350f'; // Sunlit left edge (120°)
    ctx.fillRect(x + 9, y + sz - 25, 1.5, 21);
    ctx.fillRect(x + sz - 12.5, y + sz - 25, 1.5, 21);

    // Tonal post outlines
    ctx.strokeStyle = '#1c0f09';
    ctx.lineWidth = 1.0;
    ctx.strokeRect(x + 9, y + sz - 25, 3.5, 21);
    ctx.strokeRect(x + sz - 12.5, y + sz - 25, 3.5, 21);

    // Ground integration: Wooden foundation footers & grass blade tufts around post bases
    ctx.fillStyle = '#291811';
    ctx.fillRect(x + 7.5, y + sz - 5.5, 6.5, 2.2);
    ctx.fillRect(x + sz - 14, y + sz - 5.5, 6.5, 2.2);
    ctx.fillStyle = '#78350f'; // Footer sunlit top
    ctx.fillRect(x + 7.5, y + sz - 5.5, 6.5, 0.8);
    ctx.fillRect(x + sz - 14, y + sz - 5.5, 6.5, 0.8);

    // Organic grass tufts anchoring post feet
    ctx.fillStyle = '#166534';
    ctx.beginPath();
    ctx.moveTo(x + 5, y + sz - 3); ctx.lineTo(x + 4, y + sz - 7); ctx.lineTo(x + 6.5, y + sz - 4);
    ctx.moveTo(x + 13, y + sz - 3); ctx.lineTo(x + 14.5, y + sz - 6.5); ctx.lineTo(x + 15, y + sz - 3.5);
    ctx.moveTo(x + sz - 15, y + sz - 3); ctx.lineTo(x + sz - 16, y + sz - 6.5); ctx.lineTo(x + sz - 13.5, y + sz - 4);
    ctx.moveTo(x + sz - 6, y + sz - 3); ctx.lineTo(x + sz - 5, y + sz - 7); ctx.lineTo(x + sz - 4.5, y + sz - 3.5);
    ctx.fill();
    ctx.fillStyle = '#22c55e'; // Highlighted blade tips
    ctx.fillRect(x + 4, y + sz - 7, 1, 1.2);
    ctx.fillRect(x + sz - 5, y + sz - 7, 1, 1.2);

    // 3. Crossbars casting horizontal drop shadows down onto the posts
    ctx.fillStyle = 'rgba(15, 23, 42, 0.38)';
    ctx.fillRect(x + 7, y + sz - 16, sz - 14, 1.5);
    ctx.fillRect(x + 7, y + sz - 8, sz - 14, 1.5);

    ctx.fillStyle = '#291811';
    ctx.fillRect(x + 7, y + sz - 19, sz - 14, 3);
    ctx.fillRect(x + 7, y + sz - 11, sz - 14, 3);
    ctx.fillStyle = '#92400e'; // Sunlit crossbar top (120°)
    ctx.fillRect(x + 7, y + sz - 19, sz - 14, 1);
    ctx.fillRect(x + 7, y + sz - 11, sz - 14, 1);

    // Crossbar tonal outlines
    ctx.strokeStyle = '#1c0f09';
    ctx.lineWidth = 0.9;
    ctx.strokeRect(x + 7, y + sz - 19, sz - 14, 3);
    ctx.strokeRect(x + 7, y + sz - 11, sz - 14, 3);

    // Peg pins on ends
    ctx.fillStyle = '#b45309';
    ctx.fillRect(x + 5.5, y + sz - 18.5, 1.5, 2);
    ctx.fillRect(x + sz - 7, y + sz - 18.5, 1.5, 2);

    // 4. Upper Bow: Authentic Shunkei-nuri Scarlet Lacquer Yumi with gold rattan bindings
    ctx.strokeStyle = '#7f1d1d'; // Crimson shadow under-limb
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(x + sz / 2, y + sz - 21, 10, 0, Math.PI);
    ctx.stroke();

    ctx.strokeStyle = '#ef4444'; // Bright scarlet lacquer sunlit face
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(x + sz / 2 - 0.4, y + sz - 21.4, 9.8, 0, Math.PI);
    ctx.stroke();

    ctx.strokeStyle = '#450a0a'; // Tonal lacquer contour
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.arc(x + sz / 2, y + sz - 21, 10, 0, Math.PI);
    ctx.stroke();

    // Upper bow rattan grip (nigiri) with gold glint
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(x + sz / 2 - 2, y + sz - 12, 4, 2);
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 0.7;
    ctx.strokeRect(x + sz / 2 - 2, y + sz - 12, 4, 2);

    // Upper bowstring (tsuru)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(x + sz / 2 - 10, y + sz - 21);
    ctx.lineTo(x + sz / 2 + 10, y + sz - 21);
    ctx.stroke();

    // 5. Seed-driven variation: Lower Bow or Bamboo Quiver (Yebira)
    const rackVariant = seed % 2;
    if (rackVariant === 1) {
      // Second bow on lower peg: Kuro-urushi (Black lacquer) Yumi with bamboo core
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(x + sz / 2, y + sz - 13, 8.5, 0, Math.PI);
      ctx.stroke();
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.arc(x + sz / 2 - 0.3, y + sz - 13.3, 8.3, 0, Math.PI);
      ctx.stroke();

      // Lower bowstring
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(x + sz / 2 - 8.5, y + sz - 13);
      ctx.lineTo(x + sz / 2 + 8.5, y + sz - 13);
      ctx.stroke();
    } else {
      // Side-hanging woven bamboo arrow quiver (Yebira) on right upright post
      ctx.fillStyle = '#78350f'; // Bamboo body shadow
      ctx.beginPath();
      ctx.roundRect(x + sz - 10, y + sz - 17, 3.5, 11, 1);
      ctx.fill();
      ctx.fillStyle = '#d97706'; // Bamboo body sunlit
      ctx.fillRect(x + sz - 9.8, y + sz - 16.5, 2, 10);
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 0.7;
      ctx.strokeRect(x + sz - 10, y + sz - 17, 3.5, 11);

      // Arrow fletchings protruding from top of quiver
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x + sz - 9.5, y + sz - 20, 1.2, 3);
      ctx.fillRect(x + sz - 8, y + sz - 21, 1.2, 4);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(x + sz - 9.5, y + sz - 18, 1.2, 0.8);
      ctx.fillRect(x + sz - 8, y + sz - 19, 1.2, 0.8);
    }

    ctx.restore();
  }

  // Competition Swimming Lane Dividers with Hydrodynamic Wave-Turbine Buoys (Raias de Nado)
  private desenharRaiasNado(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number): void {
    ctx.save();
    // Tension line cable with water refraction
    ctx.strokeStyle = 'rgba(8, 51, 68, 0.45)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(x, y + sz / 2 + 1);
    ctx.lineTo(x + sz, y + sz / 2 + 1);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x, y + sz / 2);
    ctx.lineTo(x + sz, y + sz / 2);
    ctx.stroke();

    // Alternating competition lane buoys with spherical 120° volume, turbine fin ridges & tonal contours
    for (let i = 4; i < sz; i += 12) {
      const bx = x + i;
      const by = y + sz / 2;
      const isRed = (i / 12) % 2 === 0;

      // Buoy underwater contact shadow
      ctx.fillStyle = 'rgba(8, 51, 68, 0.35)';
      ctx.beginPath();
      ctx.ellipse(bx + 1, by + 2, 3.2, 1.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Spherical buoy body
      ctx.fillStyle = isRed ? '#991b1b' : '#94a3b8'; // Shadow underside
      ctx.beginPath();
      ctx.arc(bx, by, 3.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = isRed ? '#ef4444' : '#f8fafc'; // Midtone
      ctx.beginPath();
      ctx.arc(bx - 0.4, by - 0.4, 2.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = isRed ? '#fca5a5' : '#ffffff'; // Sunlit crest (120°)
      ctx.beginPath();
      ctx.arc(bx - 1, by - 1, 1.2, 0, Math.PI * 2);
      ctx.fill();

      // Hydrodynamic turbine fins / ring groove
      ctx.strokeStyle = isRed ? '#7f1d1d' : '#475569';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.arc(bx, by, 3.2, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Olympic Starting Block Platform with Teakwood Slats & Polished Brass/Steel (Swim Block)
  private desenharSwimBlock(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number, seed = 0): void {
    ctx.save();
    // Water pool contact shadow offset down-right towards 120° light vector
    ctx.fillStyle = 'rgba(14, 116, 144, 0.24)';
    ctx.beginPath();
    ctx.ellipse(x + sz / 2 + 3, y + sz - 3.5, sz * 0.44, 5.5, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(14, 116, 144, 0.48)';
    ctx.beginPath();
    ctx.ellipse(x + sz / 2, y + sz - 4, sz * 0.28, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Ground integration: Smooth poolside slate tiles & water ripples
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.ellipse(x + sz / 2 + 1, y + sz - 3, sz * 0.38, 4, 0, 0, Math.PI * 2);
    ctx.stroke();

    // 1. Granite/FRP Pedestal with 3-dimensional stepped perspective and tonal outline
    ctx.fillStyle = '#334155'; // Right shadow flank
    ctx.fillRect(x + 11, y + sz - 18, sz - 22, 14);
    ctx.fillStyle = '#64748b'; // Front granite face
    ctx.fillRect(x + 11, y + sz - 18, sz - 24, 14);
    ctx.fillStyle = '#94a3b8'; // Sunlit left edge (120°)
    ctx.fillRect(x + 11, y + sz - 18, 1.5, 14);

    // Granite flecks
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(x + 13, y + sz - 14, 1, 1);
    ctx.fillRect(x + sz - 16, y + sz - 9, 1, 1);

    // Lane number plaque in gold leaf (seed-driven)
    const laneNum = (seed % 4) + 1;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x + sz / 2 - 3.5, y + sz - 13, 7, 6);
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 5px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${laneNum}`, x + sz / 2, y + sz - 8);

    // Tonal pedestal contour
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.0;
    ctx.strokeRect(x + 11, y + sz - 18, sz - 22, 14);

    // Drop shadow from start wedge onto base pedestal
    ctx.fillStyle = 'rgba(15, 23, 42, 0.38)';
    ctx.fillRect(x + 9, y + sz - 19, sz - 18, 2);

    // 2. Angled starting platform wedge with teakwood slatted tread & non-slip grooves
    ctx.fillStyle = '#1e3a8a'; // Shadow underside of wedge
    ctx.beginPath();
    ctx.roundRect(x + 9, y + sz - 23, sz - 18, 5, 1.2);
    ctx.fill();

    ctx.fillStyle = '#0284c7'; // Top non-slip tread surface
    ctx.fillRect(x + 9, y + sz - 23, sz - 18, 3.5);

    // Teakwood / high-traction slatted grooves
    ctx.fillStyle = '#0369a1';
    for (let tx = x + 12; tx < x + sz - 11; tx += 3) {
      ctx.fillRect(tx, y + sz - 22, 1.2, 2.5);
    }

    // Sunlit top-left lip highlight (120° light vector)
    ctx.fillStyle = '#bae6fd';
    ctx.fillRect(x + 9, y + sz - 23, sz - 18, 1.2);
    ctx.fillRect(x + 9, y + sz - 23, 1.5, 3.5);

    // Tonal wedge outline
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.roundRect(x + 9, y + sz - 23, sz - 18, 5, 1.2);
    ctx.stroke();

    // 3. Polished Brass / Stainless Steel backstroke grab bar with specular shine
    ctx.strokeStyle = '#78350f'; // Shadow rim
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(x + 13, y + sz - 20);
    ctx.lineTo(x + sz - 13, y + sz - 20);
    ctx.stroke();

    ctx.strokeStyle = '#facc15'; // Brass midtone
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x + 13, y + sz - 20.3);
    ctx.lineTo(x + sz - 13, y + sz - 20.3);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff'; // Specular glint
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(x + 13, y + sz - 20.7);
    ctx.lineTo(x + sz - 13, y + sz - 20.7);
    ctx.stroke();

    ctx.restore();
  }

  // Skateboard Quarter-Pipe Ramp with Cedar Plywood, Seigaiha Graphic & Steel Coping (Rampa Skate)
  private desenharRampaSkate(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number, seed = 0): void {
    ctx.save();
    // Directional pavement contact shadow offset down-right towards 120° light vector
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.beginPath();
    ctx.ellipse(x + sz / 2 + 3.5, y + sz - 2.5, sz * 0.48, 5.5, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
    ctx.beginPath();
    ctx.ellipse(x + sz / 2, y + sz - 3, sz * 0.3, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Ground anchoring: River stones & tufts at outer corners
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.ellipse(x + 4, y + sz - 3, 2.4, 1.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#166534';
    ctx.beginPath();
    ctx.moveTo(x + 2, y + sz - 2); ctx.lineTo(x + 1, y + sz - 5); ctx.lineTo(x + 3.5, y + sz - 3);
    ctx.fill();

    // 1. Cedar timber side apron structure with vertical framing studs
    ctx.fillStyle = '#1c0f09'; // Shadow flank
    ctx.fillRect(x + 5, y + sz - 23, sz - 10, 18);
    ctx.fillStyle = '#451a03'; // Structural dark cedar
    ctx.fillRect(x + 6, y + sz - 22, sz - 12, 16);

    // Stud framing lines & skate street stickers
    ctx.strokeStyle = '#1c0f09';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(x + 14, y + sz - 22);
    ctx.lineTo(x + 14, y + sz - 6);
    ctx.moveTo(x + sz - 14, y + sz - 22);
    ctx.lineTo(x + sz - 14, y + sz - 6);
    ctx.stroke();

    // Stylized Street Skate Graffiti Decal on cedar timber apron
    if (seed % 2 === 0) {
      // Golden yellow fraction spray graffiti tag "¾"
      ctx.fillStyle = '#facc15';
      ctx.fillRect(x + 8, y + sz - 16, 5, 1.2);
      ctx.fillRect(x + 9.5, y + sz - 19, 1.5, 3);
      ctx.fillRect(x + 9.5, y + sz - 14.5, 1.5, 3.2);
      // Spray paint drip
      ctx.fillRect(x + 10, y + sz - 11, 0.9, 2);
    } else {
      // Neon cyan / magenta skate cat-paw & lightning tag
      ctx.fillStyle = '#ec4899';
      ctx.beginPath();
      ctx.arc(x + sz - 10, y + sz - 16, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#06b6d4';
      ctx.beginPath();
      ctx.arc(x + sz - 11.5, y + sz - 18.5, 0.9, 0, Math.PI * 2);
      ctx.arc(x + sz - 8.5, y + sz - 18.5, 0.9, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Curved transition plywood ramp face with smooth natural arc
    ctx.fillStyle = '#92400e'; // Lower transition shadow
    ctx.beginPath();
    ctx.moveTo(x + 5, y + sz - 23);
    ctx.quadraticCurveTo(x + 12, y + sz - 14, x + sz - 5, y + sz - 6);
    ctx.lineTo(x + sz - 5, y + sz - 23);
    ctx.closePath();
    ctx.fill();

    // Sunlit ramp upper curve (120° light vector)
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.moveTo(x + 5, y + sz - 23);
    ctx.quadraticCurveTo(x + 10, y + sz - 18, x + sz - 10, y + sz - 12);
    ctx.lineTo(x + sz - 10, y + sz - 23);
    ctx.closePath();
    ctx.fill();

    // Seigaiha / wave graphic painted on ramp face (seed variation)
    if (seed % 2 === 1) {
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.45)'; // Vermilion Japanese wave crest
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(x + sz / 2 + 2, y + sz - 15, 4, Math.PI, 0);
      ctx.arc(x + sz / 2 + 7, y + sz - 13, 3, Math.PI, 0);
      ctx.stroke();
    }

    // Metal transition toe plate at ground edge with countersunk rivets
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(x + sz - 8, y + sz - 7, 3.5, 1.8);
    ctx.fillStyle = '#334155'; // Rivet head
    ctx.fillRect(x + sz - 7, y + sz - 6.5, 1, 1);

    // 3. Round steel coping pipe at the top edge with cylindrical 3-tone shine & specular glints
    ctx.fillStyle = '#1e293b'; // Coping under-shadow
    ctx.fillRect(x + 4, y + sz - 24, sz - 8, 3.2);
    ctx.fillStyle = '#cbd5e1'; // Steel midtone
    ctx.fillRect(x + 4, y + sz - 24, sz - 8, 2);
    ctx.fillStyle = '#ffffff'; // Sunlit specular glint pinstripe (120°)
    ctx.fillRect(x + 4, y + sz - 24, sz - 8, 1);

    // Specular chrome glints on coping pipe
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x + 11, y + sz - 23.5, 1.2, 0, Math.PI * 2);
    ctx.arc(x + sz - 12, y + sz - 23.5, 1.2, 0, Math.PI * 2);
    ctx.fill();

    // Tonal ramp contour
    ctx.strokeStyle = '#1c0f09';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(x + 5, y + sz - 24);
    ctx.lineTo(x + sz - 5, y + sz - 24);
    ctx.lineTo(x + sz - 5, y + sz - 6);
    ctx.quadraticCurveTo(x + 12, y + sz - 14, x + 5, y + sz - 23);
    ctx.closePath();
    ctx.stroke();

    ctx.restore();
  }

  // Street Skate Manual Pad / Artisanal Granite Grind Ledge (Obstáculo Skate)
  private desenharObstaculoSkate(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number, seed = 0): void {
    ctx.save();
    // Directional ground contact shadow offset down-right towards 120° light vector
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.beginPath();
    ctx.ellipse(x + sz / 2 + 3.5, y + sz - 2.5, sz * 0.48, 5, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.beginPath();
    ctx.ellipse(x + sz / 2, y + sz - 3, sz * 0.3, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Ground integration: Base stones & grass tufts
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.ellipse(x + 2, y + sz - 3, 2.5, 1.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#166534';
    ctx.beginPath();
    ctx.moveTo(x + sz - 2, y + sz - 2); ctx.lineTo(x + sz - 1, y + sz - 5); ctx.lineTo(x + sz - 3, y + sz - 2.5);
    ctx.fill();

    // 1. Chamfered Granite / Concrete manual pad with 3-dimensional block volume
    ctx.fillStyle = '#0f172a'; // Right shadow flank
    ctx.fillRect(x + 3, y + sz - 18, sz - 6, 14);
    ctx.fillStyle = '#334155'; // Front face
    ctx.fillRect(x + 3, y + sz - 18, sz - 8, 14);
    ctx.fillStyle = '#64748b'; // Top deck slab
    ctx.fillRect(x + 3, y + sz - 22, sz - 6, 4.5);

    // Granite specks & texture
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(x + 7, y + sz - 15, 1, 1);
    ctx.fillRect(x + sz - 13, y + sz - 11, 1, 1);
    ctx.fillRect(x + 14, y + sz - 20, 1, 1);

    // Tonal concrete outline
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.0;
    ctx.strokeRect(x + 3, y + sz - 18, sz - 6, 14);

    // 2. Heavy duty steel/brass grind coping with countersunk bolts & 120° specular edge sheen
    const isBrass = seed % 2 === 1;
    ctx.fillStyle = '#1e293b'; // Coping under-lip shadow
    ctx.fillRect(x + 6, y + sz - 24, sz - 12, 4);
    ctx.fillStyle = isBrass ? '#ca8a04' : '#cbd5e1'; // Metal midtone
    ctx.fillRect(x + 6, y + sz - 24, sz - 12, 2.5);
    ctx.fillStyle = isBrass ? '#fef08a' : '#ffffff'; // Top specular glint (120°)
    ctx.fillRect(x + 6, y + sz - 24, sz - 12, 1);

    // Countersunk mounting bolts
    ctx.fillStyle = isBrass ? '#854d0e' : '#334155';
    ctx.fillRect(x + 10, y + sz - 23, 1.2, 1.2);
    ctx.fillRect(x + sz - 12, y + sz - 23, 1.2, 1.2);

    // Tonal coping outline
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 0.9;
    ctx.strokeRect(x + 6, y + sz - 24, sz - 12, 4);

    ctx.restore();
  }

  // Track & Field Hurdle with Turned Cedar Posts & Shunkei-nuri Scarlet Lacquer (Hurdle Corrida)
  private desenharHurdleCorrida(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number, seed = 0): void {
    ctx.save();
    // Ground contact shadows under each hurdle post offset down-right
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.beginPath();
    ctx.ellipse(x + 11, y + sz - 2.5, 7, 3, 0.08, 0, Math.PI * 2);
    ctx.ellipse(x + sz - 7, y + sz - 2.5, 7, 3, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.beginPath();
    ctx.ellipse(x + 9, y + sz - 3, 4.5, 2, 0, 0, Math.PI * 2);
    ctx.ellipse(x + sz - 9, y + sz - 3, 4.5, 2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Ground anchoring: Kutsugi-ishi smooth stones and grass tufts under feet
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.ellipse(x + 9.5, y + sz - 3.2, 3.8, 1.8, 0, 0, Math.PI * 2);
    ctx.ellipse(x + sz - 9.5, y + sz - 3.2, 3.8, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#166534';
    ctx.beginPath();
    ctx.moveTo(x + 6, y + sz - 2); ctx.lineTo(x + 5, y + sz - 6); ctx.lineTo(x + 7.5, y + sz - 3);
    ctx.moveTo(x + sz - 6, y + sz - 2); ctx.lineTo(x + sz - 5, y + sz - 6); ctx.lineTo(x + sz - 4.5, y + sz - 3);
    ctx.fill();

    // 1. Turned cedar timber posts with weighted cast-iron feet & 120° light & shadow
    ctx.fillStyle = '#1c0f09'; // Shadow flank
    ctx.fillRect(x + 8, y + sz - 18, 3, 15);
    ctx.fillRect(x + sz - 10.5, y + sz - 18, 3, 15);
    ctx.fillStyle = '#78350f'; // Sunlit edge (120°)
    ctx.fillRect(x + 8, y + sz - 18, 1.2, 15);
    ctx.fillRect(x + sz - 10.5, y + sz - 18, 1.2, 15);

    // Brass height adjustment pin knobs
    ctx.fillStyle = '#facc15';
    ctx.fillRect(x + 7.2, y + sz - 12, 1.5, 2.5);
    ctx.fillRect(x + sz - 8.8, y + sz - 12, 1.5, 2.5);

    // Tonal post outlines
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 0.9;
    ctx.strokeRect(x + 8, y + sz - 18, 3, 15);
    ctx.strokeRect(x + sz - 10.5, y + sz - 18, 3, 15);

    // 2. Shunkei-nuri Scarlet Lacquer Hurdle Bar with gold leaf hazard chevrons
    ctx.fillStyle = 'rgba(15, 23, 42, 0.35)'; // Under-ledge shadow
    ctx.fillRect(x + 5, y + sz - 17, sz - 10, 1.5);

    ctx.fillStyle = '#7f1d1d'; // Crimson shadow underside of bar
    ctx.beginPath();
    ctx.roundRect(x + 5, y + sz - 23, sz - 10, 6.5, 1.2);
    ctx.fill();

    ctx.fillStyle = '#ef4444'; // Bright scarlet lacquer midtone
    ctx.beginPath();
    ctx.roundRect(x + 5, y + sz - 23, sz - 10, 5, 1);
    ctx.fill();

    // Gold leaf / black hazard stripes
    const stripeColor = seed % 2 === 1 ? '#fde68a' : '#0f172a';
    ctx.fillStyle = stripeColor;
    ctx.fillRect(x + 9, y + sz - 23, 3.5, 5);
    ctx.fillRect(x + 21, y + sz - 23, 3.5, 5);

    // Top sunlit edge highlight (120° light vector)
    ctx.fillStyle = '#fca5a5';
    ctx.fillRect(x + 5, y + sz - 23, sz - 10, 1.3);

    // Tonal hurdle bar outline
    ctx.strokeStyle = '#450a0a';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.roundRect(x + 5, y + sz - 23, sz - 10, 6.5, 1.2);
    ctx.stroke();

    ctx.restore();
  }

  // Volcanic Basalt Rugby Goalposts with Runic Magma Energy (Trave Rugby)
  private desenharTraveRugby(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number): void {
    ctx.save();
    // Volcanic ground contact shadows at base of uprights offset down-right
    ctx.fillStyle = 'rgba(69, 10, 10, 0.3)';
    ctx.beginPath();
    ctx.ellipse(x + 11, y + sz - 1.5, 7, 3, 0.08, 0, Math.PI * 2);
    ctx.ellipse(x + sz - 7, y + sz - 1.5, 7, 3, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(69, 10, 10, 0.55)';
    ctx.beginPath();
    ctx.ellipse(x + 9, y + sz - 2, 4.5, 2, 0, 0, Math.PI * 2);
    ctx.ellipse(x + sz - 9, y + sz - 2, 4.5, 2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Ground integration: Volcanic basalt rubble collar & magma fissure bedding embedding posts into volcanic rock floor
    ctx.fillStyle = '#0f172a'; // Deep scorch fissure line
    ctx.beginPath();
    ctx.moveTo(x + 3, y + sz - 1); ctx.lineTo(x + 15, y + sz - 1);
    ctx.moveTo(x + sz - 15, y + sz - 1); ctx.lineTo(x + sz - 3, y + sz - 1);
    ctx.stroke();

    // Volcanic cinder rubble stones around post roots
    ctx.fillStyle = '#1c1917';
    ctx.beginPath();
    ctx.ellipse(x + 4, y + sz - 1.5, 2.8, 1.6, 0.2, 0, Math.PI * 2);
    ctx.ellipse(x + 14, y + sz - 1.2, 2.4, 1.4, -0.3, 0, Math.PI * 2);
    ctx.ellipse(x + sz - 14.5, y + sz - 1.5, 2.8, 1.5, 0.3, 0, Math.PI * 2);
    ctx.ellipse(x + sz - 4, y + sz - 1.2, 2.5, 1.4, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#44403c'; // Chiseled sunlit top facets of rubble
    ctx.fillRect(x + 3.5, y + sz - 2.5, 2, 0.8);
    ctx.fillRect(x + sz - 14, y + sz - 2.5, 2, 0.8);

    // Subtle magma glow seam beneath the posts
    ctx.fillStyle = 'rgba(239, 68, 68, 0.35)';
    ctx.fillRect(x + 5, y + sz - 1, 8, 1.2);
    ctx.fillRect(x + sz - 13, y + sz - 1, 8, 1.2);

    // 1. Heavy volcanic obsidian posts with 120° light facets & tonal contours (monumental stadium height)
    ctx.fillStyle = '#090d16'; // Shadow flank right
    ctx.fillRect(x + 5, y - 24, 8, sz + 24);
    ctx.fillRect(x + sz - 13, y - 24, 8, sz + 24);
    ctx.fillRect(x + 5, y + 8, sz - 10, 6.5);

    ctx.fillStyle = '#1c1917'; // Midtone basalt
    ctx.fillRect(x + 5, y - 24, 6, sz + 24);
    ctx.fillRect(x + sz - 13, y - 24, 6, sz + 24);
    ctx.fillRect(x + 5, y + 8, sz - 10, 5);

    // Sunlit top-left chiseled crest (120° light vector)
    ctx.fillStyle = '#57534e';
    ctx.fillRect(x + 5, y - 24, 2, sz + 24);
    ctx.fillRect(x + sz - 13, y - 24, 2, sz + 24);
    ctx.fillRect(x + 5, y + 8, sz - 10, 1.2);

    // Crossbar under-shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.fillRect(x + 5, y + 14.5, sz - 10, 2);

    // Tonal post outlines
    ctx.strokeStyle = '#0c0a09';
    ctx.lineWidth = 1.1;
    ctx.strokeRect(x + 5, y - 24, 8, sz + 24);
    ctx.strokeRect(x + sz - 13, y - 24, 8, sz + 24);
    ctx.strokeRect(x + 5, y + 8, sz - 10, 6.5);

    // 2. Magma energy conduits pulsating with heat and bounce light
    const pulse = Math.sin(Date.now() / 150) * 0.15 + 1.0;
    ctx.fillStyle = `rgba(239, 68, 68, ${0.4 * pulse})`;
    ctx.fillRect(x + 7.5, y - 24, 3.5, sz + 24);
    ctx.fillRect(x + sz - 11, y - 24, 3.5, sz + 24);
    ctx.fillRect(x + 13, y + 9.5, sz - 26, 3.5);

    ctx.fillStyle = `rgba(249, 115, 22, ${0.85 * pulse})`;
    ctx.fillRect(x + 8, y - 24, 2.2, sz + 24);
    ctx.fillRect(x + sz - 10.5, y - 24, 2.2, sz + 24);
    ctx.fillRect(x + 13, y + 10, sz - 26, 2.2);

    ctx.fillStyle = '#fef08a'; // White-hot core
    ctx.fillRect(x + 8.5, y - 24, 1, sz + 24);
    ctx.fillRect(x + sz - 10, y - 24, 1, sz + 24);
    ctx.fillRect(x + 13, y + 10.5, sz - 26, 1);

    // 3. Forged Iron Chains & Hanging Fire Braziers (Kagaribi) on crossbar ends
    const fireTime = Date.now() / 120;
    const flameFlickerL = Math.sin(fireTime) * 1.5;
    const flameFlickerR = Math.cos(fireTime * 1.1) * 1.5;

    const drawBrazier = (bx: number, by: number, flicker: number) => {
      // Chain suspension
      ctx.strokeStyle = '#0c0a09';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx - 2, by + 5);
      ctx.lineTo(bx, by + 7);
      ctx.stroke();

      // Iron basket
      ctx.fillStyle = '#1c1917';
      ctx.beginPath();
      ctx.moveTo(bx - 3.5, by + 7);
      ctx.lineTo(bx + 3.5, by + 7);
      ctx.lineTo(bx + 2.5, by + 11);
      ctx.lineTo(bx - 2.5, by + 11);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 0.8;
      ctx.stroke();

      // Living fire glow
      const fGlow = ctx.createRadialGradient(bx, by + 6, 1, bx, by + 6, 9);
      fGlow.addColorStop(0, 'rgba(254, 240, 138, 0.75)');
      fGlow.addColorStop(0.5, 'rgba(239, 68, 68, 0.35)');
      fGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = fGlow;
      ctx.beginPath();
      ctx.arc(bx, by + 6, 9, 0, Math.PI * 2);
      ctx.fill();

      // Core flame
      ctx.fillStyle = '#ea580c';
      ctx.beginPath();
      ctx.moveTo(bx - 2.5, by + 7);
      ctx.quadraticCurveTo(bx + flicker, by + 1, bx + 2.5, by + 7);
      ctx.fill();
      ctx.fillStyle = '#fde047'; // Hot heart
      ctx.beginPath();
      ctx.moveTo(bx - 1.2, by + 7);
      ctx.quadraticCurveTo(bx + flicker * 0.6, by + 3.5, bx + 1.2, by + 7);
      ctx.fill();
    };

    drawBrazier(x + 10, y + 14.5, flameFlickerL);
    drawBrazier(x + sz - 10, y + 14.5, flameFlickerR);

    // Spiked iron collar wraps around post midpoints
    ctx.fillStyle = '#090d16';
    ctx.fillRect(x + 4, y + sz / 2 - 2, 10, 3);
    ctx.fillRect(x + sz - 14, y + sz / 2 - 2, 10, 3);
    ctx.fillStyle = '#44403c';
    ctx.fillRect(x + 4, y + sz / 2 - 2, 10, 1);
    ctx.fillRect(x + sz - 14, y + sz / 2 - 2, 10, 1);

    ctx.restore();
  }

  // Volcanic Tournament Rugby Ball (Lava Rugby Ball)
  private desenharLavaRugbyBall(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number): void {
    ctx.save();
    const cx = x + sz / 2;
    const cy = y + sz / 2 + 2;

    // Contact shadow offset down-right towards 120° light vector
    ctx.fillStyle = 'rgba(69, 10, 10, 0.25)';
    ctx.beginPath();
    ctx.ellipse(cx + 3, cy + 6.5, 10, 4, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(69, 10, 10, 0.5)';
    ctx.beginPath();
    ctx.ellipse(cx + 1, cy + 6, 6, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // 1. Prolate spheroid ball with 3-tone volumetric shading & leather texture
    ctx.fillStyle = '#9a3412'; // Shadow underside
    ctx.beginPath();
    ctx.ellipse(cx, cy, 9.8, 6.8, Math.PI / 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ea580c'; // Midtone leather
    ctx.beginPath();
    ctx.ellipse(cx - 0.8, cy - 0.8, 9, 6, Math.PI / 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fdba74'; // Sunlit crest (120° light vector)
    ctx.beginPath();
    ctx.ellipse(cx - 2, cy - 1.8, 6, 3.5, Math.PI / 6, 0, Math.PI * 2);
    ctx.fill();

    // Tonal ball contour
    ctx.strokeStyle = '#7c2d12';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 9.8, 6.8, Math.PI / 6, 0, Math.PI * 2);
    ctx.stroke();

    // 2. Longitudinal curved leather panel seam grooves
    ctx.strokeStyle = '#7c2d12';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(cx - 8, cy - 4.5);
    ctx.quadraticCurveTo(cx, cy + 3, cx + 8, cy + 4.5);
    ctx.stroke();

    // 3. White leather grip seam laces with under-shadow
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx - 4, cy - 1.2);
    ctx.lineTo(cx + 4, cy + 2.8);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx - 4, cy - 2);
    ctx.lineTo(cx + 4, cy + 2);
    ctx.stroke();

    // Cross lace ties
    for (let li = -3; li <= 3; li += 2) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(cx + li * 0.8 - 1, cy + li * 0.5 + 1.2);
      ctx.lineTo(cx + li * 0.8 + 1, cy + li * 0.5 - 1.2);
      ctx.stroke();
    }

    ctx.restore();
  }

  // Festival Nobori Banner (Japanese vertical tournament flag with waving cloth physics)
  private desenharNoboriBanner(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number, flagColor: string, emblem: string): void {
    ctx.save();
    const time = Date.now() / 900;
    // Traveling wave down the flag body from mast crossbar to free trailing hem
    const waveTop = Math.sin(time * 2.2 + x * 0.08) * 1.6;
    const waveMid = Math.sin(time * 2.2 - 0.7 + x * 0.08) * 2.6;
    const waveBottom = Math.sin(time * 2.2 - 1.4 + x * 0.08) * 3.6;

    // Soft grounded contact shadow at base of pole offset down-right towards 120° light vector
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.beginPath();
    ctx.ellipse(x + 7, y + sz + 12.5, 8.5, 3.5, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.beginPath();
    ctx.ellipse(x + 5, y + sz + 12, 4.5, 2, 0, 0, Math.PI * 2);
    ctx.fill();

    // 1. Hinoki wooden vertical pole & crossbar with 120° light, shadow & tonal outline
    ctx.fillStyle = '#1c0f09'; // Shadow flank
    ctx.fillRect(x + 3, y - 4, 3.5, sz + 16);
    ctx.fillRect(x + 3, y - 4, 18, 3.5);
    ctx.fillStyle = '#78350f'; // Midtone cedar
    ctx.fillRect(x + 3, y - 4, 2.2, sz + 16);
    ctx.fillRect(x + 3, y - 4, 18, 2);
    ctx.fillStyle = '#b45309'; // Sunlit edge (120°)
    ctx.fillRect(x + 3, y - 4, 1, sz + 16);
    ctx.fillRect(x + 3, y - 4, 18, 0.8);

    // Tonal pole outline
    ctx.strokeStyle = '#1c0f09';
    ctx.lineWidth = 1.0;
    ctx.strokeRect(x + 3, y - 4, 3.5, sz + 16);
    ctx.strokeRect(x + 3, y - 4, 18, 3.5);

    // Ground integration: Wooden ground stake wedge and grass blade tufts anchoring pole into turf
    ctx.fillStyle = '#451a03'; // Stake wedge body
    ctx.beginPath();
    ctx.moveTo(x + 1.5, y + sz + 13);
    ctx.lineTo(x + 8, y + sz + 13);
    ctx.lineTo(x + 4.7, y + sz + 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#92400e'; // Sunlit left bevel
    ctx.beginPath();
    ctx.moveTo(x + 1.5, y + sz + 13);
    ctx.lineTo(x + 4.7, y + sz + 13);
    ctx.lineTo(x + 4.7, y + sz + 8);
    ctx.closePath();
    ctx.fill();

    // Grass blade tufts anchoring the stake into the ground
    ctx.fillStyle = '#166534';
    ctx.beginPath();
    ctx.moveTo(x + 0.5, y + sz + 14); ctx.lineTo(x - 1, y + sz + 9); ctx.lineTo(x + 2, y + sz + 12);
    ctx.moveTo(x + 7, y + sz + 14); ctx.lineTo(x + 9.5, y + sz + 9.5); ctx.lineTo(x + 8.5, y + sz + 12.5);
    ctx.fill();
    ctx.fillStyle = '#22c55e'; // Highlight tips
    ctx.fillRect(x - 1, y + sz + 9, 1, 1);
    ctx.fillRect(x + 9.5, y + sz + 9.5, 1, 1);

    // Golden giboshi finial on top of pole
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(x + 4.7, y - 5.5, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 0.8;
    ctx.stroke();

    // 2. Authentic hanging loops (chichi) attaching banner to pole & crossbar
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x + 5, y + 2, 2, 2.2);
    ctx.fillRect(x + 5, y + 14, 2, 2.2);
    ctx.fillRect(x + 5, y + 26, 2, 2.2);
    ctx.fillRect(x + 10, y - 2, 2.2, 2);
    ctx.fillRect(x + 16, y - 2, 2.2, 2);

    // 3. Flowing cloth flag body with natural traveling wave curves
    ctx.fillStyle = flagColor;
    ctx.beginPath();
    ctx.moveTo(x + 6, y - 2);
    ctx.quadraticCurveTo(x + 16 + waveTop, y - 2, x + 20 + waveTop, y - 2);
    ctx.bezierCurveTo(x + 20 + waveMid, y + sz * 0.45, x + 20 + waveBottom, y + sz * 0.85, x + 20 + waveBottom * 1.15, y + sz + 6);
    ctx.quadraticCurveTo(x + 13 + waveBottom * 0.7, y + sz + 7.5, x + 6, y + sz + 6);
    ctx.closePath();
    ctx.fill();

    // Dynamic undulating cloth fold shading (alternating shadow & highlight bands aligned to wind wave)
    const foldWave = Math.sin(time * 2.2 + x * 0.15);
    const grad = ctx.createLinearGradient(x + 6, y, x + 20 + waveMid, y);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.28)'); // Under-pole contact shadow
    grad.addColorStop(0.35, foldWave > 0 ? 'rgba(255, 255, 255, 0.24)' : 'rgba(0, 0, 0, 0.16)');
    grad.addColorStop(0.75, foldWave > 0 ? 'rgba(0, 0, 0, 0.18)' : 'rgba(255, 255, 255, 0.22)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0.2)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x + 6, y - 2);
    ctx.quadraticCurveTo(x + 16 + waveTop, y - 2, x + 20 + waveTop, y - 2);
    ctx.bezierCurveTo(x + 20 + waveMid, y + sz * 0.45, x + 20 + waveBottom, y + sz * 0.85, x + 20 + waveBottom * 1.15, y + sz + 6);
    ctx.quadraticCurveTo(x + 13 + waveBottom * 0.7, y + sz + 7.5, x + 6, y + sz + 6);
    ctx.closePath();
    ctx.fill();

    // Tonal cloth hem contour
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(x + 6, y - 2);
    ctx.quadraticCurveTo(x + 16 + waveTop, y - 2, x + 20 + waveTop, y - 2);
    ctx.bezierCurveTo(x + 20 + waveMid, y + sz * 0.45, x + 20 + waveBottom, y + sz * 0.85, x + 20 + waveBottom * 1.15, y + sz + 6);
    ctx.quadraticCurveTo(x + 13 + waveBottom * 0.7, y + sz + 7.5, x + 6, y + sz + 6);
    ctx.closePath();
    ctx.stroke();

    // 4. Vector Martial Tournament Emblem (undulates with mid-wave)
    const ex = x + 13 + waveMid * 0.65;
    const ey = y + 18;
    ctx.save();
    if (emblem === 'paw') {
      ctx.fillStyle = '#ffffff';
      // Center paw pad
      ctx.beginPath();
      ctx.ellipse(ex, ey + 2, 3, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
      // 3 toe pads
      ctx.beginPath();
      ctx.arc(ex - 2.8, ey - 1.5, 1.2, 0, Math.PI * 2);
      ctx.arc(ex, ey - 3, 1.3, 0, Math.PI * 2);
      ctx.arc(ex + 2.8, ey - 1.5, 1.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (emblem === 'swords') {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - 4, ey - 4);
      ctx.lineTo(ex + 4, ey + 4);
      ctx.moveTo(ex + 4, ey - 4);
      ctx.lineTo(ex - 4, ey + 4);
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.fillRect(ex - 1, ey - 1, 2, 2);
    } else if (emblem === 'pingpong') {
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(ex - 1, ey - 1, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(ex + 1.2, ey + 1.2);
      ctx.lineTo(ex + 4.2, ey + 4.2);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex + 2.2, ey - 2.2, 1.4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Noble Torii / Sun Crest
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex, ey, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.restore();
  }

  // Cascading Waterfall with Silky Ribbons, Fast Filaments, Plunge Ripples & Cached Base Gradient/Mist
  private desenharCachoeira(ctx: CanvasRenderingContext2D, x: number, y: number, sz: number): void {
    ctx.save();
    const time = Date.now() / 240;

    // 1. Rock gorge shadows + water core cached (zero per-frame linearGradient)
    const baseKey = `wf_base_${sz}`;
    let baseCanvas = this.cornerGlowCache.get(baseKey);
    if (!baseCanvas) {
      const { canvas, ctx: bCtx } = this.createScratchCanvas(sz, sz);
      const grad = bCtx.createLinearGradient(0, 0, sz, 0);
      grad.addColorStop(0, '#022c44');
      grad.addColorStop(0.15, '#0369a1');
      grad.addColorStop(0.38, '#7dd3fc');
      grad.addColorStop(0.68, '#0284c7');
      grad.addColorStop(0.9, '#035380');
      grad.addColorStop(1, '#011c2e');
      bCtx.fillStyle = grad;
      bCtx.fillRect(0, 0, sz, sz);
      bCtx.fillStyle = 'rgba(8, 20, 36, 0.55)';
      bCtx.fillRect(0, 0, 4, sz);
      bCtx.fillRect(sz - 4, 0, 4, sz);
      bCtx.fillStyle = 'rgba(56, 189, 248, 0.35)';
      bCtx.fillRect(4, 0, 1.5, sz);
      baseCanvas = canvas;
      this.cornerGlowCache.set(baseKey, baseCanvas);
    }
    ctx.drawImage(baseCanvas as CanvasImageSource, x, y);

    // 2. Silky flowing water ribbons with speed variation
    const ribbons = [
      { offset: 0.18, width: 7, speed: 22, color: 'rgba(255, 255, 255, 0.75)' },
      { offset: 0.36, width: 12, speed: 28, color: 'rgba(224, 242, 254, 0.85)' },
      { offset: 0.62, width: 9, speed: 24, color: 'rgba(186, 230, 253, 0.7)' },
      { offset: 0.82, width: 6, speed: 20, color: 'rgba(125, 211, 252, 0.6)' }
    ];

    for (const rb of ribbons) {
      const rx = x + sz * rb.offset;
      const ry = ((time * rb.speed) % sz);

      ctx.fillStyle = rb.color;
      ctx.beginPath();
      ctx.roundRect(rx - rb.width / 2, y + ry, rb.width, 10, 3);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(rx - rb.width / 2 + 1, y + ry, rb.width - 2, 1.5);
    }

    // 3. Fine vertical falling water filaments (high-speed striated flow)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.lineWidth = 1.0;
    const filamentXs = [6, 11, 16, 21, 27, 33, 38, 43, 48, 54, 58];
    for (let i = 0; i < filamentXs.length; i++) {
      const fx = x + (filamentXs[i] * sz) / 64;
      const phase = Math.sin(time * 3 + i * 1.2);
      ctx.beginPath();
      ctx.moveTo(fx + phase * 0.5, y);
      ctx.lineTo(fx - phase * 0.3, y + sz);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 4; i++) {
      const sfx = x + sz * (0.22 + i * 0.18);
      const sy = ((time * 32 + i * 18) % (sz - 8));
      ctx.beginPath();
      ctx.moveTo(sfx, y + sy);
      ctx.lineTo(sfx, y + sy + 9);
      ctx.stroke();
    }

    // 4. Concentric impact ripples in the plunge pool
    const poolY = y + sz - 3;
    const poolCenterX = x + sz / 2;
    ctx.lineWidth = 1.2;
    for (let r = 0; r < 3; r++) {
      const ripPhase = ((time * 1.5 + r * 0.8) % 2.5);
      const ripRadX = 8 + ripPhase * (sz * 0.36);
      const ripRadY = 3 + ripPhase * 3.5;
      const alpha = Math.max(0, 0.6 - ripPhase * 0.22);
      ctx.strokeStyle = `rgba(207, 250, 254, ${alpha})`;
      ctx.beginPath();
      ctx.ellipse(poolCenterX, poolY, ripRadX, ripRadY, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 5. Soft ambient mist pillows (Cached radial mist sprite)
    if (!this.waterfallMistCache) {
      const mw = Math.max(48, Math.ceil(sz * 1.2));
      const mh = 22;
      const { canvas, ctx: mCtx } = this.createScratchCanvas(mw, mh);
      const mistGrad = mCtx.createRadialGradient(mw / 2, mh / 2, 4, mw / 2, mh / 2, sz * 0.52);
      mistGrad.addColorStop(0, 'rgba(224, 242, 254, 0.45)');
      mistGrad.addColorStop(0.5, 'rgba(186, 230, 253, 0.25)');
      mistGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      mCtx.fillStyle = mistGrad;
      mCtx.beginPath();
      mCtx.ellipse(mw / 2, mh / 2, sz * 0.52, 9, 0, 0, Math.PI * 2);
      mCtx.fill();
      this.waterfallMistCache = canvas;
    }
    ctx.drawImage(
      this.waterfallMistCache as CanvasImageSource,
      Math.round(poolCenterX - this.waterfallMistCache.width / 2),
      Math.round(poolY - this.waterfallMistCache.height / 2)
    );

    // Layer 2: Billowing soft cloudlets
    for (let m = 0; m < 3; m++) {
      const mx = poolCenterX + Math.sin(time * 0.8 + m * 2.1) * (sz * 0.28);
      const my = poolY - 2 + Math.cos(time * 1.1 + m * 1.7) * 2;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.beginPath();
      ctx.arc(mx, my, 6 + m * 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Layer 3: Dynamic dancing water droplets at the plunge impact
    ctx.fillStyle = '#ffffff';
    for (let d = 0; d < 6; d++) {
      const dx = poolCenterX + Math.sin(time * 2.5 + d * 1.3) * (sz * 0.38);
      const dy = poolY - Math.abs(Math.cos(time * 3.2 + d * 0.9)) * 7;
      const dSize = 1.2 + Math.sin(time * 4 + d) * 0.6;
      ctx.beginPath();
      ctx.arc(dx, dy, Math.max(0.8, dSize), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}
