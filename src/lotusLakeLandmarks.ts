/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BiomeZone, Camera } from './types';
import { EntityHitbox, RenderPipeline, YSortableEntity } from './renderPipeline';

export interface LotusColliderBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface YatsuhashiSegment {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  plankAxis: 'horizontal' | 'vertical';
}

export interface WillowPlacement {
  id: string;
  variant: 0 | 1;
  x: number;
  sortY: number;
  phase: number;
}

export interface LilyPadPlacement {
  id: string;
  variant: 'plain' | 'pink_lotus' | 'white_lotus' | 'cluster';
  x: number;
  y: number;
  phase: number;
}

export interface MatoTargetPlacement {
  id: string;
  x: number;
  sortY: number;
  isBoatTarget: boolean;
  phase: number;
}

export interface ToroLanternPlacement {
  id: string;
  x: number;
  sortY: number;
  phase: number;
}

interface LakeKoiFish {
  centerX: number;
  centerY: number;
  radiusX: number;
  radiusY: number;
  speed: number;
  phase: number;
  variant: 'orange' | 'white';
}

interface DriftingLotusPetal {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: 2 | 3;
  phase: number;
  color: string;
}

interface WaterSparkle {
  x: number;
  y: number;
  phase: number;
}

export interface LotusQuestVisualState {
  isKappaFisherComplete?: boolean;
  isLotusPriestessComplete?: boolean;
}

const PIXEL_SCALE = 3; // 16px internos = 48px no mundo
let cachedLotusToroHalo: HTMLCanvasElement | null = null;
let cachedLotusBloomHalo: HTMLCanvasElement | null = null;

function createPixelBuffer(gridW: number, gridH: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} {
  const canvas = document.createElement('canvas');
  canvas.width = gridW;
  canvas.height = gridH;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return { canvas, ctx };
}

function px(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
}

function seededHash(a: number, b: number): number {
  const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453123;
  return v - Math.floor(v);
}

/**
 * Identidade visual pixel-art 16-bits do Lago de Lótus (LAGO_LOTUS, quadrante Oeste x: 0-44, y: 45-89):
 * - Kyūdōjō (Arena de Tiro com Arco do Yoichi) em (16, 66): cais de madeira polida (#b07d4f)
 *   com marcas de arqueiros, pórtico leste com suportes de arcos Yumi e aljavas emplumadas,
 *   e 5 alvos Mato (#ffffff, #1e272e, #f1c40f) sobre a água, incluindo um barco oscilante com leque
 * - Grande lago interior em SHALLOW_WATER com reflexos turquesa (#48cae4) e pontes em ziguezague
 *   Yatsuhashi (#9c4221, #c05621) sem corrimãos altos e 100% transitáveis
 * - Dezenas de vitórias-régias e flores de lótus (#ffafcc, #ff70a6, #fff8e7), salgueiros-chorões
 *   altos (tronco na Camada 2, ramos #70e000/#38b000 balançando na Camada 3 Overhang)
 * - Carpas Koi animadas (#ff6b35 e branco), lanternas flutuantes Tōrō nagashi com halo dourado
 *   e pétalas de lótus cor-de-rosa + reflexos aquáticos na Camada 4
 */
export class LotusLakeLandmarksManager {
  private readonly tileSize = 48;

  // Kyūdōjō na margem/cais oeste do lago em torno de (16, 66)
  public readonly kyudoDockX = 15 * 48;         // 720
  public readonly kyudoDockY = 64 * 48 + 24;    // 3096
  public readonly kyudoDockW = 48 * PIXEL_SCALE; // 144px (3 tiles)
  public readonly kyudoDockH = 48 * PIXEL_SCALE; // 144px (3 tiles)

  // Pórtico Leste do Kyūdōjō emoldurando a linha de disparo sobre a água
  private readonly porticoNorthX = 17 * 48 + 20;
  private readonly porticoNorthSortY = 64 * 48 + 34;
  private readonly porticoSouthX = 17 * 48 + 20;
  private readonly porticoSouthSortY = 67 * 48 + 14;
  private readonly porticoLintelX = 17 * 48 + 6;
  private readonly porticoLintelY = 63 * 48 + 22;

  // Sprites offscreen em cache
  private kyudoDockSprite: HTMLCanvasElement;
  private porticoPillarSprite: HTMLCanvasElement;
  private porticoLintelSprite: HTMLCanvasElement;
  private yumiRackSprite: HTMLCanvasElement;
  private matoTargetSprite: HTMLCanvasElement;
  private boatFanTargetSprite: HTMLCanvasElement;
  private lilyPlainSprite: HTMLCanvasElement;
  private lilyPinkLotusSprite: HTMLCanvasElement;
  private lilyWhiteLotusSprite: HTMLCanvasElement;
  private lilyClusterSprite: HTMLCanvasElement;
  private willowTrunkSprites: [HTMLCanvasElement, HTMLCanvasElement];
  private willowCanopySprite: HTMLCanvasElement;
  private toroLanternSprite: HTMLCanvasElement;

  private readonly yatsuhashiSegments: YatsuhashiSegment[];
  private readonly matoTargets: MatoTargetPlacement[];
  private readonly toroLanterns: ToroLanternPlacement[];
  private readonly lakeKoi: LakeKoiFish[];
  private readonly waterSparkles: WaterSparkle[];

  private lilyPads: LilyPadPlacement[] = [];
  private bonusBloomingLotuses: LilyPadPlacement[] = [];
  private willows: WillowPlacement[] = [];
  private lakeWaterTiles: Array<{ gx: number; gy: number }> = [];

  private driftingPetals: DriftingLotusPetal[] = [];
  private ambientBlend = 0;

  constructor() {
    this.kyudoDockSprite = this.buildKyudoDockSprite();
    this.porticoPillarSprite = this.buildPorticoPillarSprite();
    this.porticoLintelSprite = this.buildPorticoLintelSprite();
    this.yumiRackSprite = this.buildYumiRackSprite();
    this.matoTargetSprite = this.buildMatoTargetSprite();
    this.boatFanTargetSprite = this.buildBoatFanTargetSprite();
    this.lilyPlainSprite = this.buildLilyPadSprite('plain');
    this.lilyPinkLotusSprite = this.buildLilyPadSprite('pink_lotus');
    this.lilyWhiteLotusSprite = this.buildLilyPadSprite('white_lotus');
    this.lilyClusterSprite = this.buildLilyPadSprite('cluster');
    this.willowTrunkSprites = [
      this.buildWillowTrunkSprite(0),
      this.buildWillowTrunkSprite(1),
    ];
    this.willowCanopySprite = this.buildWillowCanopySprite();
    this.toroLanternSprite = this.buildToroLanternSprite();

    // Pontes em ziguezague (Yatsuhashi) 100% transitáveis sem corrimãos altos
    this.yatsuhashiSegments = [
      // Braço Norte/Leste: Margem Norte/Leste -> Ilhota Norte (24..25, 62) -> Ilha do Yoichi (22, 67)
      { id: 'yatsu_ne_inlet', x: 22 * 48 + 6, y: 61 * 48 + 6, width: 3 * 48 + 36, height: 84, plankAxis: 'vertical' },
      { id: 'yatsu_east_bank', x: 25 * 48 + 6, y: 61 * 48 + 6, width: 4 * 48 + 24, height: 84, plankAxis: 'vertical' },
      { id: 'yatsu_drop_mid', x: 24 * 48 + 6, y: 62 * 48 + 6, width: 84, height: 4 * 48 - 12, plankAxis: 'horizontal' },
      { id: 'yatsu_jog_yoichi', x: 22 * 48 + 6, y: 65 * 48 + 6, width: 3 * 48 - 12, height: 84, plankAxis: 'vertical' },
      // Braço Sul/Oeste: Ilha do Yoichi (22, 67) -> Sul do Lago (21..22, 71) -> Margem Oeste/Baú (15..16) -> Kyūdōjō (16, 66)
      { id: 'yatsu_sw_drop', x: 21 * 48 + 6, y: 68 * 48 - 6, width: 84, height: 3 * 48 + 36, plankAxis: 'horizontal' },
      { id: 'yatsu_sw_span', x: 16 * 48 + 6, y: 70 * 48 + 6, width: 6 * 48 - 12, height: 84, plankAxis: 'vertical' },
    ];

    // 5 Alvos tradicionais japoneses (Mato) sobre a água em frente ao cais (c: 19..20, r: 64..68)
    this.matoTargets = [
      { id: 'mato_target_1', x: 19 * 48 + 8, sortY: 64 * 48 + 18, isBoatTarget: false, phase: 0.0 },
      { id: 'mato_target_2', x: 20 * 48 - 4, sortY: 65 * 48 + 8, isBoatTarget: false, phase: 1.1 },
      { id: 'mato_target_boat_center', x: 19 * 48 + 34, sortY: 66 * 48 + 22, isBoatTarget: true, phase: 2.0 },
      { id: 'mato_target_4', x: 20 * 48 - 4, sortY: 67 * 48 + 36, isBoatTarget: false, phase: 3.1 },
      { id: 'mato_target_5', x: 19 * 48 + 8, sortY: 68 * 48 + 36, isBoatTarget: false, phase: 4.3 },
    ];

    // 8 Lanternas flutuantes Tōrō nagashi sobre a água do lago
    this.toroLanterns = [
      { id: 'toro_lake_1', x: 18 * 48 + 24, sortY: 62 * 48 + 24, phase: 0.2 },
      { id: 'toro_lake_2', x: 20 * 48 + 32, sortY: 63 * 48 + 18, phase: 1.4 },
      { id: 'toro_lake_3', x: 26 * 48 + 20, sortY: 64 * 48 + 28, phase: 2.1 },
      { id: 'toro_lake_4', x: 27 * 48 + 24, sortY: 67 * 48 + 12, phase: 3.3 },
      { id: 'toro_lake_5', x: 25 * 48 + 32, sortY: 69 * 48 + 26, phase: 4.0 },
      { id: 'toro_lake_6', x: 23 * 48 + 24, sortY: 71 * 48 + 24, phase: 4.9 },
      { id: 'toro_lake_7', x: 18 * 48 + 16, sortY: 69 * 48 + 30, phase: 5.5 },
      { id: 'toro_lake_8', x: 27 * 48 + 18, sortY: 60 * 48 + 28, phase: 0.9 },
    ];

    // 10 Carpas Koi laranjas (#ff6b35) e brancas a nadar sob a superfície transparente do lago
    this.lakeKoi = [
      { centerX: 19 * 48 + 20, centerY: 62 * 48 + 20, radiusX: 38, radiusY: 18, speed: 0.75, phase: 0.0, variant: 'orange' },
      { centerX: 20 * 48 + 24, centerY: 63 * 48 + 28, radiusX: 32, radiusY: 16, speed: 0.62, phase: 1.9, variant: 'white' },
      { centerX: 26 * 48 + 24, centerY: 65 * 48 + 12, radiusX: 40, radiusY: 22, speed: 0.68, phase: 0.8, variant: 'orange' },
      { centerX: 27 * 48 + 12, centerY: 66 * 48 + 28, radiusX: 34, radiusY: 24, speed: 0.58, phase: 3.1, variant: 'white' },
      { centerX: 26 * 48 + 16, centerY: 68 * 48 + 32, radiusX: 38, radiusY: 18, speed: 0.72, phase: 4.4, variant: 'orange' },
      { centerX: 24 * 48 + 20, centerY: 70 * 48 + 16, radiusX: 34, radiusY: 16, speed: 0.66, phase: 2.5, variant: 'orange' },
      { centerX: 19 * 48 + 12, centerY: 69 * 48 + 20, radiusX: 30, radiusY: 16, speed: 0.78, phase: 5.1, variant: 'white' },
      { centerX: 20 * 48 + 28, centerY: 61 * 48 + 16, radiusX: 30, radiusY: 14, speed: 0.64, phase: 1.1, variant: 'orange' },
      { centerX: 27 * 48 + 12, centerY: 63 * 48 + 18, radiusX: 28, radiusY: 18, speed: 0.70, phase: 3.9, variant: 'white' },
      { centerX: 23 * 48 + 32, centerY: 69 * 48 + 18, radiusX: 26, radiusY: 14, speed: 0.74, phase: 0.5, variant: 'orange' },
    ];

    this.waterSparkles = [];
    for (let i = 0; i < 24; i++) {
      this.waterSparkles.push({
        x: (18 + seededHash(i, 11) * 11.5) * 48,
        y: (60 + seededHash(i, 29) * 12.5) * 48,
        phase: seededHash(i, 47) * Math.PI * 2,
      });
    }

    this.initDriftingPetals();
  }

  private initDriftingPetals(): void {
    this.driftingPetals = [];
    const colors = ['#ffafcc', '#ff70a6', '#fff8e7'];
    for (let i = 0; i < 28; i++) {
      this.driftingPetals.push({
        x: seededHash(i, 7) * 800,
        y: seededHash(i, 17) * 450,
        vx: -(16 + seededHash(i, 31) * 16),
        vy: 14 + seededHash(i, 43) * 14,
        size: i % 3 === 0 ? 3 : 2,
        phase: seededHash(i, 61) * Math.PI * 2,
        color: colors[i % colors.length],
      });
    }
  }

  /**
   * Popula deterministicamente dezenas de nenúfares e vitórias-régias sobre SHALLOW_WATER
   * e salgueiros-chorões altos ao longo das margens e ilhotas de LAGO_LOTUS (x: 0-44, y: 45-89).
   */
  public populateFromWorld(
    cols: number,
    rows: number,
    isLakeShallowWater: (gx: number, gy: number) => boolean,
    isLandShoreTile: (gx: number, gy: number) => boolean,
    isPathTile: (gx: number, gy: number) => boolean
  ): void {
    this.lilyPads = [];
    this.bonusBloomingLotuses = [];
    this.willows = [];
    this.lakeWaterTiles = [];

    const willowOccupied = new Set<string>();
    const isNearBridgeOrTarget = (wx: number, wy: number): boolean => {
      for (const s of this.yatsuhashiSegments) {
        if (wx >= s.x - 16 && wx <= s.x + s.width + 16 && wy >= s.y - 16 && wy <= s.y + s.height + 16) {
          return true;
        }
      }
      if (wx >= this.kyudoDockX - 18 && wx <= this.kyudoDockX + this.kyudoDockW + 18 &&
          wy >= this.kyudoDockY - 18 && wy <= this.kyudoDockY + this.kyudoDockH + 18) {
        return true;
      }
      for (const m of this.matoTargets) {
        if (Math.hypot(wx - m.x, wy - m.sortY) < 42) return true;
      }
      for (const t of this.toroLanterns) {
        if (Math.hypot(wx - t.x, wy - t.sortY) < 34) return true;
      }
      return false;
    };

    // 1. Varrer bacia do lago para reflexos turquesa + dezenas de nenúfares e flores de lótus
    for (let gy = 58; gy <= 74; gy++) {
      for (let gx = 16; gx <= 31; gx++) {
        if (!isLakeShallowWater(gx, gy)) continue;
        this.lakeWaterTiles.push({ gx, gy });

        // Espalha 1 a 2 nenúfares em tiles livres de pontes/alvos/lanternas (~42-55 nenúfares no lago)
        const h1 = seededHash(gx * 2.3 + 5, gy * 3.1 + 7);
        if (h1 < 0.48) {
          const lx = gx * 48 + 12 + Math.round(seededHash(gx, gy + 1) * 24);
          const ly = gy * 48 + 12 + Math.round(seededHash(gy, gx + 3) * 24);
          if (!isNearBridgeOrTarget(lx, ly)) {
            const vRoll = seededHash(gx * 5.7, gy * 4.1);
            const variant: LilyPadPlacement['variant'] =
              vRoll < 0.36
                ? 'plain'
                : vRoll < 0.64
                  ? 'pink_lotus'
                  : vRoll < 0.84
                    ? 'white_lotus'
                    : 'cluster';
            this.lilyPads.push({
              id: `lily_${gx}_${gy}`,
              variant,
              x: lx,
              y: ly,
              phase: h1 * Math.PI * 2,
            });
          }
        } else if (h1 >= 0.48 && h1 < 0.82) {
          // Lótus luminosas extras que desabrocham após a Missão 14 da Sacerdotisa Hinata
          const bx = gx * 48 + 14 + Math.round(seededHash(gx + 9, gy + 2) * 22);
          const by = gy * 48 + 14 + Math.round(seededHash(gy + 5, gx + 7) * 22);
          if (!isNearBridgeOrTarget(bx, by)) {
            this.bonusBloomingLotuses.push({
              id: `bonus_lotus_${gx}_${gy}`,
              variant: seededHash(gx * 7.1, gy * 3.9) > 0.42 ? 'pink_lotus' : 'white_lotus',
              x: bx,
              y: by,
              phase: h1 * Math.PI * 2,
            });
          }
        }
      }
    }

    // 2. Salgueiros-chorões icônicos nas ilhotas centrais e margens do lago
    const heroWillows: Array<{ gx: number; gy: number; variant: 0 | 1 }> = [
      { gx: 24, gy: 61, variant: 0 }, // Ilhota Norte
      { gx: 18, gy: 70, variant: 1 }, // Ilhota Sudoeste
      { gx: 13, gy: 63, variant: 0 }, // Norte do Kyūdōjō
      { gx: 13, gy: 69, variant: 1 }, // Sul do Kyūdōjō
      { gx: 31, gy: 63, variant: 0 }, // Margem Leste Norte
      { gx: 31, gy: 69, variant: 1 }, // Margem Leste Sul
      { gx: 26, gy: 74, variant: 0 }, // Margem Sul
    ];
    for (const hw of heroWillows) {
      if (isLandShoreTile(hw.gx, hw.gy) && !isPathTile(hw.gx, hw.gy)) {
        willowOccupied.add(`${hw.gx},${hw.gy}`);
        this.willows.push({
          id: `willow_hero_${hw.gx}_${hw.gy}`,
          variant: hw.variant,
          x: hw.gx * 48 + 24,
          sortY: hw.gy * 48 + 38,
          phase: seededHash(hw.gx, hw.gy) * Math.PI * 2,
        });
      }
    }

    // 3. Salgueiros-chorões ao longo da zona verde oeste (x: 4-42, y: 46-86)
    for (let gy = 47; gy <= Math.min(rows - 3, 86); gy++) {
      for (let gx = 4; gx <= Math.min(cols - 3, 42); gx++) {
        if (!isLandShoreTile(gx, gy) || isPathTile(gx, gy)) continue;

        // Protege Yoichi (22, 67), Hinata (24, 63), Baú (15, 72), Genji/Kyūdōjō (16, 66) e estradas
        if (Math.hypot(gx - 22, gy - 67) <= 3.5) continue;
        if (Math.hypot(gx - 24, gy - 63) <= 2.4) continue;
        if (Math.hypot(gx - 15, gy - 72) <= 2.4) continue;
        if (gx >= 13 && gx <= 21 && gy >= 63 && gy <= 69) continue;

        let nearPathOrOccupied = false;
        for (let dy = -2; dy <= 2 && !nearPathOrOccupied; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            if (Math.abs(dx) <= 1 && Math.abs(dy) <= 1 && isPathTile(gx + dx, gy + dy)) {
              nearPathOrOccupied = true;
              break;
            }
            if (willowOccupied.has(`${gx + dx},${gy + dy}`)) {
              nearPathOrOccupied = true;
              break;
            }
          }
        }
        if (nearPathOrOccupied) continue;

        const h = seededHash(gx * 3.3 + 9, gy * 2.1 + 13);
        const cluster = Math.sin(gx * 0.32 + 0.5) * Math.cos(gy * 0.32 - 0.8);
        if (cluster > -0.1 && h < 0.14) {
          willowOccupied.add(`${gx},${gy}`);
          this.willows.push({
            id: `willow_${gx}_${gy}`,
            variant: seededHash(gx + 4, gy + 9) > 0.5 ? 1 : 0,
            x: gx * 48 + 24 + Math.round((seededHash(gx, gy + 5) - 0.5) * 12),
            sortY: gy * 48 + 38 + Math.round((seededHash(gy, gx + 7) - 0.5) * 8),
            phase: h * Math.PI * 2,
          });
        }
      }
    }
  }

  /**
   * Hitboxes de colisão apenas para raízes dos salgueiros, pilares do pórtico, suportes Yumi
   * e objetos sobre a água (alvos e lanternas). Pontes Yatsuhashi e deck do Kyūdōjō 100% livres.
   */
  public getCollisionHitboxes(): LotusColliderBox[] {
    const boxes: LotusColliderBox[] = [];

    // 1. Pilares do Pórtico Leste do Kyūdōjō (vão central aberto para vista dos alvos)
    boxes.push(
      { x: this.porticoNorthX - 10, y: this.porticoNorthSortY - 12, width: 20, height: 12 },
      { x: this.porticoSouthX - 10, y: this.porticoSouthSortY - 12, width: 20, height: 12 }
    );

    // 2. Suportes para arcos Yumi e aljavas no cais (nos cantos Norte e Sul, mantendo centro livre)
    boxes.push(
      { x: 16 * 48 + 6, y: 64 * 48 + 32, width: 32, height: 16 },
      { x: 16 * 48 + 6, y: 67 * 48 + 4, width: 32, height: 16 }
    );

    // 3. Alvos Mato sobre a água
    for (const m of this.matoTargets) {
      boxes.push({
        x: m.x - 14,
        y: m.sortY - 12,
        width: 28,
        height: 12,
      });
    }

    // 4. Lanternas Tōrō nagashi
    for (const t of this.toroLanterns) {
      boxes.push({
        x: t.x - 10,
        y: t.sortY - 10,
        width: 20,
        height: 10,
      });
    }

    // 5. Bases dos troncos dos salgueiros-chorões (copas na Camada 3 livres)
    for (const w of this.willows) {
      boxes.push({
        x: w.x - 10,
        y: w.sortY - 11,
        width: 20,
        height: 12,
      });
    }

    return boxes;
  }

  /**
   * Camada 1: Reflexos turquesa (#48cae4) do lago, Carpas Koi animadas sob a superfície,
   * dezenas de vitórias-régias/flores de lótus, cais Kyūdōjō (#b07d4f) e pontes Yatsuhashi (#9c4221/#c05621).
   */
  public renderGroundFeatures(
    ctx: CanvasRenderingContext2D,
    camera: Camera,
    timeMs: number,
    questState?: LotusQuestVisualState
  ): void {
    ctx.save();
    ctx.imageSmoothingEnabled = false;

    const isPriestessComplete = Boolean(questState?.isLotusPriestessComplete);

    // 1. Reflexos turquesa cristalinos (#48cae4) sobre a bacia SHALLOW_WATER do lago
    const rippleShift = Math.floor(timeMs / 420) % 4;
    for (let i = 0; i < this.lakeWaterTiles.length; i++) {
      const { gx, gy } = this.lakeWaterTiles[i];
      const sx = gx * 48 - camera.x;
      const sy = gy * 48 - camera.y;
      if (sx + 48 < -16 || sx > 816 || sy + 48 < -16 || sy > 466) continue;

      ctx.fillStyle = isPriestessComplete
        ? 'rgba(72, 202, 228, 0.34)'
        : 'rgba(72, 202, 228, 0.24)';
      ctx.fillRect(sx, sy, 48, 48);

      if ((gx + gy) % 2 === 0) {
        const waveX = sx + ((rippleShift * 6 + gx * 9) % 30);
        const waveY = sy + 12 + ((gy * 11) % 22);
        ctx.fillStyle = 'rgba(144, 224, 239, 0.42)';
        ctx.fillRect(waveX, waveY, 15, 3);
      }
    }

    // 2. Silhuetas de Carpas Koi laranjas (#ff6b35) e brancas nadando sob a água
    for (const koi of this.lakeKoi) {
      const t = timeMs * 0.001 * koi.speed + koi.phase;
      const wx = koi.centerX + Math.cos(t) * koi.radiusX;
      const wy = koi.centerY + Math.sin(t * 1.4) * koi.radiusY;
      const vx = -Math.sin(t) * koi.radiusX * koi.speed;
      const vy = 1.4 * Math.cos(t * 1.4) * koi.radiusY * koi.speed;
      const angle = Math.atan2(vy, vx);

      const rx = wx - camera.x;
      const ry = wy - camera.y;
      if (rx < -32 || rx > 832 || ry < -32 || ry > 482) continue;

      this.drawPixelKoi(ctx, rx, ry, angle, koi.variant, timeMs * 0.008 + koi.phase);
    }

    // 3. Dezenas de vitórias-régias e flores de lótus (#ffafcc, #ff70a6, #fff8e7)
    const renderPadList = isPriestessComplete
      ? [...this.lilyPads, ...this.bonusBloomingLotuses]
      : this.lilyPads;
    for (const pad of renderPadList) {
      const effectiveVariant: LilyPadPlacement['variant'] =
        isPriestessComplete && pad.variant === 'plain'
          ? 'pink_lotus'
          : pad.variant;
      const sprite =
        effectiveVariant === 'plain'
          ? this.lilyPlainSprite
          : effectiveVariant === 'pink_lotus'
            ? this.lilyPinkLotusSprite
            : effectiveVariant === 'white_lotus'
              ? this.lilyWhiteLotusSprite
              : this.lilyClusterSprite;
      const w = sprite.width * PIXEL_SCALE;
      const h = sprite.height * PIXEL_SCALE;
      const bob = Math.round(Math.sin(timeMs * 0.002 + pad.phase) * 1.2);
      const sx = Math.round(pad.x - w * 0.5 - camera.x);
      const sy = Math.round(pad.y - h * 0.5 - camera.y + bob);
      if (sx + w < -16 || sx > 816 || sy + h < -16 || sy > 466) continue;

      if (isPriestessComplete && effectiveVariant !== 'plain') {
        const glowPulse = 0.22 + 0.14 * Math.sin(timeMs * 0.004 + pad.phase);
        ctx.fillStyle =
          effectiveVariant === 'white_lotus'
            ? `rgba(255, 248, 231, ${glowPulse.toFixed(2)})`
            : `rgba(255, 143, 171, ${glowPulse.toFixed(2)})`;
        ctx.fillRect(sx - 3, sy - 3, w + 6, h + 6);
      }

      ctx.drawImage(sprite, sx, sy, w, h);
    }

    // 4. Pontes Tradicionais em Ziguezague Yatsuhashi (#9c4221, #c05621) sem corrimãos altos
    for (const seg of this.yatsuhashiSegments) {
      const bx = Math.round(seg.x - camera.x);
      const by = Math.round(seg.y - camera.y);
      if (bx + seg.width < -24 || bx > 824 || by + seg.height < -24 || by > 474) continue;

      this.drawYatsuhashiDeck(ctx, bx, by, seg.width, seg.height, seg.plankAxis);
    }

    // 5. Plataforma de madeira polida (#b07d4f) do Kyūdōjō do Yoichi em (16, 66)
    const dx = Math.round(this.kyudoDockX - camera.x);
    const dy = Math.round(this.kyudoDockY - camera.y);
    if (dx + this.kyudoDockW > -32 && dx < 832 && dy + this.kyudoDockH > -32 && dy < 482) {
      ctx.drawImage(this.kyudoDockSprite, dx, dy, this.kyudoDockW, this.kyudoDockH);
    }

    ctx.restore();
  }

  /**
   * Camada 2: Entidades Y-Sortáveis (5 alvos Mato + barco oscilante com leque, pilares do pórtico,
   * suportes de arcos Yumi + aljavas, lanternas flutuantes Tōrō nagashi, troncos dos salgueiros e Carpas Koi saltando).
   */
  public getYSortableEntities(
    camera: Camera,
    questState?: LotusQuestVisualState
  ): YSortableEntity[] {
    const entities: YSortableEntity[] = [];

    // 1. Pilares do Pórtico Leste do Kyūdōjō
    const pilW = this.porticoPillarSprite.width * PIXEL_SCALE;
    const pilH = this.porticoPillarSprite.height * PIXEL_SCALE;
    for (const spec of [
      { id: 'lotus_portico_n', x: this.porticoNorthX, sortY: this.porticoNorthSortY },
      { id: 'lotus_portico_s', x: this.porticoSouthX, sortY: this.porticoSouthSortY },
    ]) {
      const px0 = spec.x - pilW * 0.5;
      const py0 = spec.sortY - pilH;
      entities.push({
        id: spec.id,
        x: px0,
        y: py0,
        width: pilW,
        height: pilH,
        sortY: spec.sortY,
        hitbox: { offsetX: 6, offsetY: pilH - 12, width: pilW - 12, height: 12 },
        occludable: true,
        shadowRadiusX: 16,
        render: (ctx) => {
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(
            this.porticoPillarSprite,
            Math.round(px0 - camera.x),
            Math.round(py0 - camera.y),
            pilW,
            pilH
          );
          ctx.restore();
        },
      });
    }

    // 2. Suportes para arcos longos (Yumi) e aljavas com flechas emplumadas
    const rackW = this.yumiRackSprite.width * PIXEL_SCALE;
    const rackH = this.yumiRackSprite.height * PIXEL_SCALE;
    for (const spec of [
      { id: 'lotus_yumi_rack_n', x: 16 * 48 + 22, sortY: 64 * 48 + 48 },
      { id: 'lotus_yumi_rack_s', x: 16 * 48 + 22, sortY: 67 * 48 + 20 },
    ]) {
      const rx0 = spec.x - rackW * 0.5;
      const ry0 = spec.sortY - rackH;
      entities.push({
        id: spec.id,
        x: rx0,
        y: ry0,
        width: rackW,
        height: rackH,
        sortY: spec.sortY,
        hitbox: { offsetX: 6, offsetY: rackH - 16, width: rackW - 12, height: 16 },
        occludable: true,
        shadowRadiusX: 18,
        render: (ctx) => {
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(
            this.yumiRackSprite,
            Math.round(rx0 - camera.x),
            Math.round(ry0 - camera.y),
            rackW,
            rackH
          );
          ctx.restore();
        },
      });
    }

    // 3. 5 Alvos Mato sobre a água (incluindo o barco central oscilante com leque vermelho e dourado)
    for (const m of this.matoTargets) {
      const sprite = m.isBoatTarget ? this.boatFanTargetSprite : this.matoTargetSprite;
      const w = sprite.width * PIXEL_SCALE;
      const h = sprite.height * PIXEL_SCALE;
      const mx0 = m.x - w * 0.5;
      const my0 = m.sortY - h;

      entities.push({
        id: m.id,
        x: mx0,
        y: my0,
        width: w,
        height: h,
        sortY: m.sortY,
        hitbox: { offsetX: 6, offsetY: h - 12, width: w - 12, height: 12 },
        occludable: true,
        skipContactShadow: true,
        render: (ctx, timeMs) => {
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          const bobY = m.isBoatTarget ? Math.round(Math.sin(timeMs * 0.0028) * 3) : 0;
          const swayX = m.isBoatTarget ? Math.round(Math.cos(timeMs * 0.0018) * 2) : 0;
          const sx = Math.round(mx0 - camera.x) + swayX;
          const sy = Math.round(my0 - camera.y) + bobY;

          // Anel de ondulação aquática sob o alvo/barco
          ctx.fillStyle = 'rgba(144, 224, 239, 0.45)';
          ctx.fillRect(sx + 4, sy + h - 4, w - 8, 3);
          ctx.drawImage(sprite, sx, sy, w, h);
          ctx.restore();
        },
      });
    }

    // 4. Lanternas Flutuantes de Papel (Tōrō nagashi)
    const toroW = this.toroLanternSprite.width * PIXEL_SCALE;
    const toroH = this.toroLanternSprite.height * PIXEL_SCALE;
    for (const t of this.toroLanterns) {
      const tx0 = t.x - toroW * 0.5;
      const ty0 = t.sortY - toroH;
      entities.push({
        id: t.id,
        x: tx0,
        y: ty0,
        width: toroW,
        height: toroH,
        sortY: t.sortY,
        hitbox: { offsetX: 4, offsetY: toroH - 10, width: toroW - 8, height: 10 },
        occludable: false,
        skipContactShadow: true,
        render: (ctx, timeMs) => {
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          const bob = Math.round(Math.sin(timeMs * 0.0024 + t.phase) * 2);
          const sx = Math.round(tx0 - camera.x);
          const sy = Math.round(ty0 - camera.y) + bob;

          // Reflexo dourado na água sob a lanterna
          ctx.fillStyle = 'rgba(255, 214, 10, 0.25)';
          ctx.fillRect(sx - 3, sy + toroH - 3, toroW + 6, 4);
          ctx.drawImage(this.toroLanternSprite, sx, sy, toroW, toroH);
          ctx.restore();
        },
      });
    }

    // 5. Troncos dos Salgueiros-Chorões (ramos pendentes ficam na Camada 3 Overhang)
    for (const w of this.willows) {
      const sprite = this.willowTrunkSprites[w.variant];
      const sw = sprite.width * PIXEL_SCALE;
      const sh = sprite.height * PIXEL_SCALE;
      const wx0 = w.x - sw * 0.5;
      const wy0 = w.sortY - sh;

      entities.push({
        id: `${w.id}_trunk`,
        x: wx0,
        y: wy0,
        width: sw,
        height: sh,
        sortY: w.sortY,
        hitbox: { offsetX: sw * 0.5 - 10, offsetY: sh - 12, width: 20, height: 12 },
        occludable: true,
        shadowRadiusX: 20,
        render: (ctx) => {
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(
            sprite,
            Math.round(wx0 - camera.x),
            Math.round(wy0 - camera.y),
            sw,
            sh
          );
          ctx.restore();
        },
      });
    }

    // 6. Carpas Koi laranjas e brancas saltando em arco junto ao cais do Pescador Genji (Recompensa Missão 13)
    if (questState?.isKappaFisherComplete) {
      const leapingSpecs: Array<{
        id: string;
        baseX: number;
        baseY: number;
        phase: number;
        variant: 'orange' | 'white';
      }> = [
        { id: 'genji_leap_koi_1', baseX: 18 * 48 + 14, baseY: 65 * 48 + 24, phase: 0.0, variant: 'orange' },
        { id: 'genji_leap_koi_2', baseX: 18 * 48 + 38, baseY: 66 * 48 + 34, phase: 1.5, variant: 'white' },
        { id: 'genji_leap_koi_3', baseX: 19 * 48 + 16, baseY: 67 * 48 + 10, phase: 2.9, variant: 'orange' },
      ];

      for (const lk of leapingSpecs) {
        entities.push({
          id: lk.id,
          x: lk.baseX - 18,
          y: lk.baseY - 36,
          width: 36,
          height: 36,
          sortY: lk.baseY,
          hitbox: { offsetX: 8, offsetY: 24, width: 20, height: 12 },
          occludable: false,
          skipContactShadow: true,
          render: (ctx, timeMs) => {
            const cycle = ((timeMs * 0.00075 + lk.phase) % 2.4);
            const sx = Math.round(lk.baseX - camera.x);
            const sy = Math.round(lk.baseY - camera.y);
            if (sx < -48 || sx > 848 || sy < -48 || sy > 498) return;

            ctx.save();
            ctx.imageSmoothingEnabled = false;
            if (cycle < 1.0) {
              const arcT = cycle;
              const jumpH = Math.sin(arcT * Math.PI) * 26;
              const driftX = (arcT - 0.5) * 20;
              const pitch = Math.atan2(-Math.cos(arcT * Math.PI) * 1.1, 1);

              // Anel de respingo na superfície da água
              ctx.fillStyle = 'rgba(224, 242, 254, 0.7)';
              ctx.fillRect(sx - 10 + Math.round(driftX * 0.5), sy - 2, 20, 4);
              ctx.fillStyle = 'rgba(72, 202, 228, 0.55)';
              ctx.fillRect(sx - 14 + Math.round(driftX * 0.5), sy, 28, 3);

              // Gotículas de água no salto
              if (arcT < 0.35 || arcT > 0.65) {
                ctx.fillStyle = '#e0f2fe';
                ctx.fillRect(sx - 6 + Math.round(driftX), sy - Math.round(jumpH * 0.5) - 6, 3, 3);
                ctx.fillRect(sx + 6 + Math.round(driftX), sy - Math.round(jumpH * 0.5) - 4, 3, 3);
              }

              // Corpo nítido da Carpa Koi saltando no ar
              ctx.translate(Math.round(sx + driftX), Math.round(sy - jumpH));
              ctx.rotate(pitch);
              const bodyCol = lk.variant === 'orange' ? '#ff6b35' : '#fff8e7';
              const spotCol = lk.variant === 'orange' ? '#fff8e7' : '#ff6b35';
              px(ctx, -8, -4, 15, 7, '#1a1618');
              px(ctx, -7, -3, 13, 5, bodyCol);
              px(ctx, -2, -3, 5, 3, spotCol);
              px(ctx, -12, -3, 5, 5, bodyCol);
              px(ctx, 4, -2, 2, 2, '#1a1618');
            } else {
              // Ondulações sutis entre saltos
              const rippleAlpha = Math.max(0, 0.45 - (cycle - 1.0) * 0.3);
              ctx.fillStyle = `rgba(144, 224, 239, ${rippleAlpha.toFixed(2)})`;
              ctx.fillRect(sx - 12, sy - 1, 24, 3);
            }
            ctx.restore();
          },
        });
      }
    }

    return entities;
  }

  /**
   * Camada 3 Overhang: Lintel do pórtico do Kyūdōjō e longos ramos pendentes dos salgueiros-chorões
   * balançando suavemente ao vento (Math.sin sincronizado com timeMs) com transparência automática 0.72.
   */
  public renderOverhangs(
    ctx: CanvasRenderingContext2D,
    camera: Camera,
    playerPos: { x: number; y: number },
    timeMs: number
  ): void {
    const pBox = { x: playerPos.x, y: playerPos.y - 6, width: 32, height: 38 };
    const pSortY = playerPos.y + 32;

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    // 1. Lintel superior do Pórtico do Kyūdōjō
    const linW = this.porticoLintelSprite.width * PIXEL_SCALE;
    const linH = this.porticoLintelSprite.height * PIXEL_SCALE;
    const lScreenX = Math.round(this.porticoLintelX - camera.x);
    const lScreenY = Math.round(this.porticoLintelY - camera.y);
    if (lScreenX + linW > -24 && lScreenX < 824 && lScreenY + linH > -24 && lScreenY < 474) {
      const occludes =
        pSortY < this.porticoSouthSortY + 10 &&
        RenderPipeline.boxesOverlap(pBox, {
          x: this.porticoLintelX,
          y: this.porticoLintelY,
          width: linW,
          height: linH,
        });
      ctx.globalAlpha = occludes ? 0.72 : 1;
      ctx.drawImage(this.porticoLintelSprite, lScreenX, lScreenY, linW, linH);
    }

    // 2. Copas e ramos pendentes verde-claro (#70e000, #38b000) dos Salgueiros-Chorões
    const canW = this.willowCanopySprite.width * PIXEL_SCALE;
    const canH = this.willowCanopySprite.height * PIXEL_SCALE;
    for (const w of this.willows) {
      const sway = Math.round(Math.sin(timeMs * 0.0018 + w.phase) * 3);
      const wx = w.x - canW * 0.5 + sway;
      const wy = w.sortY - 122;
      const sx = Math.round(wx - camera.x);
      const sy = Math.round(wy - camera.y);
      if (sx + canW < -32 || sx > 832 || sy + canH < -32 || sy > 482) continue;

      const occludes =
        pSortY < w.sortY + 6 &&
        RenderPipeline.boxesOverlap(pBox, { x: wx + 8, y: wy, width: canW - 16, height: canH });

      ctx.globalAlpha = occludes ? 0.72 : 1;
      ctx.drawImage(this.willowCanopySprite, sx, sy, canW, canH);
    }

    ctx.restore();
  }

  /**
   * Camada 4: Pétalas de lótus cor-de-rosa flutuando na brisa, reflexos de luz na água
   * e halos de luz quente das lanternas Tōrō nagashi (rgba(255, 214, 10, 0.35)).
   */
  public renderLayer4LotusAtmosphere(
    ctx: CanvasRenderingContext2D,
    camera: Camera,
    viewportW: number,
    viewportH: number,
    activeBiomeZone: BiomeZone,
    timeMs: number,
    deltaMs: number,
    questState?: LotusQuestVisualState
  ): void {
    const isLotus = activeBiomeZone === BiomeZone.LAGO_LOTUS;
    const isPriestessComplete = Boolean(questState?.isLotusPriestessComplete);
    const target = isLotus ? 1 : 0;
    const rate = Math.min(1, deltaMs / 500);
    this.ambientBlend += (target - this.ambientBlend) * rate;

    const dt = Math.min(0.05, Math.max(0.001, deltaMs / 1000));

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    // 1. Halos de luz quente das lanternas Tōrō nagashi (estampa pré-renderizada)
    let toroHalo = cachedLotusToroHalo;
    if (!toroHalo) {
      toroHalo = document.createElement('canvas');
      toroHalo.width = 60;
      toroHalo.height = 60;
      const hCtx = toroHalo.getContext('2d');
      if (hCtx) {
        const grad = hCtx.createRadialGradient(30, 30, 3, 30, 30, 30);
        grad.addColorStop(0, 'rgba(255, 214, 10, 0.35)');
        grad.addColorStop(1, 'rgba(255, 214, 10, 0)');
        hCtx.fillStyle = grad;
        hCtx.fillRect(0, 0, 60, 60);
      }
      cachedLotusToroHalo = toroHalo;
    }
    for (const t of this.toroLanterns) {
      const bob = Math.round(Math.sin(timeMs * 0.0024 + t.phase) * 2);
      const sx = Math.round(t.x - camera.x);
      const sy = Math.round(t.sortY - 18 - camera.y) + bob;
      if (sx < -48 || sx > viewportW + 48 || sy < -48 || sy > viewportH + 48) continue;

      const pulse = 0.85 + Math.sin(timeMs * 0.005 + t.phase) * 0.15;
      ctx.globalAlpha = pulse;
      ctx.drawImage(toroHalo, sx - 30, sy - 30);
    }

    // Halos rosa-pérola das flores de lótus iluminadas quando a Missão 14 da Sacerdotisa Hinata está concluída
    if (isPriestessComplete) {
      let bloomHalo = cachedLotusBloomHalo;
      if (!bloomHalo) {
        bloomHalo = document.createElement('canvas');
        bloomHalo.width = 48;
        bloomHalo.height = 48;
        const bCtx = bloomHalo.getContext('2d');
        if (bCtx) {
          const grad = bCtx.createRadialGradient(24, 24, 2, 24, 24, 24);
          grad.addColorStop(0, 'rgba(255, 143, 171, 0.38)');
          grad.addColorStop(0.55, 'rgba(253, 224, 71, 0.14)');
          grad.addColorStop(1, 'rgba(255, 143, 171, 0)');
          bCtx.fillStyle = grad;
          bCtx.fillRect(0, 0, 48, 48);
        }
        cachedLotusBloomHalo = bloomHalo;
      }

      const bloomList = [...this.lilyPads, ...this.bonusBloomingLotuses];
      for (let i = 0; i < bloomList.length; i++) {
        const pad = bloomList[i];
        const sx = Math.round(pad.x - camera.x);
        const sy = Math.round(pad.y - camera.y);
        if (sx < -36 || sx > viewportW + 36 || sy < -36 || sy > viewportH + 36) continue;
        const pulse = 0.65 + Math.sin(timeMs * 0.0038 + pad.phase) * 0.28;
        ctx.globalAlpha = pulse;
        ctx.drawImage(bloomHalo, sx - 24, sy - 24);
      }
    }
    ctx.globalAlpha = 1;

    if (this.ambientBlend <= 0.01) {
      ctx.restore();
      return;
    }

    // 2. Reflexos de luz cintilantes na superfície da água (#48cae4 & #fff8e7)
    for (let i = 0; i < this.waterSparkles.length; i++) {
      const sp = this.waterSparkles[i];
      const rx = Math.round(sp.x - camera.x);
      const ry = Math.round(sp.y - camera.y);
      if (rx < -16 || rx > viewportW + 16 || ry < -16 || ry > viewportH + 16) continue;

      const twinkle = Math.max(0, Math.sin(timeMs * 0.0032 + sp.phase));
      if (twinkle > 0.35) {
        ctx.globalAlpha = (twinkle - 0.35) * 0.85 * this.ambientBlend;
        ctx.fillStyle = i % 3 === 0 ? '#fff8e7' : '#90e0ef';
        ctx.fillRect(rx, ry, 5, 2);
        ctx.fillRect(rx + 2, ry - 1, 1, 4);
      }
    }

    // 3. Pétalas de lótus cor-de-rosa flutuando suavemente na brisa
    for (let i = 0; i < this.driftingPetals.length; i++) {
      const p = this.driftingPetals[i];
      p.x += (p.vx + Math.sin(timeMs * 0.0018 + p.phase) * 10) * dt;
      p.y += p.vy * dt;

      if (p.x < -12) p.x += viewportW + 24;
      if (p.y > viewportH + 12) {
        p.y = -10;
        p.x = ((p.x % viewportW) + viewportW) % viewportW;
      }

      const rx = Math.round(p.x);
      const ry = Math.round(p.y);
      const flutter = Math.abs(Math.sin(timeMs * 0.004 + p.phase));

      ctx.globalAlpha = (0.45 + flutter * 0.45) * this.ambientBlend;
      ctx.fillStyle = p.color;
      ctx.fillRect(rx, ry, p.size + 1, p.size);
    }

    ctx.restore();
  }

  // =========================================================================
  // ANIMAÇÕES POR QUADRO (Carpas Koi e Tabuleiro Yatsuhashi)
  // =========================================================================

  private drawPixelKoi(
    ctx: CanvasRenderingContext2D,
    rx: number,
    ry: number,
    angle: number,
    variant: 'orange' | 'white',
    swimPhase: number
  ): void {
    ctx.save();
    ctx.translate(Math.round(rx), Math.round(ry));
    ctx.rotate(angle);
    ctx.globalAlpha = 0.78;

    const tail = Math.round(Math.sin(swimPhase) * 2);
    const bodyCol = variant === 'orange' ? '#ff6b35' : '#fff8e7';
    const spotCol = variant === 'orange' ? '#fff8e7' : '#ff6b35';

    // Sombra sob a água
    px(ctx, -9, -1, 16, 6, 'rgba(15, 23, 42, 0.22)');
    // Corpo alongado em blocos pixel-art
    px(ctx, -6, -3, 12, 6, bodyCol);
    px(ctx, 4, -2, 4, 4, bodyCol);
    px(ctx, -2, -2, 4, 3, spotCol);
    // Barbatanas e cauda ondulante
    px(ctx, -10, -2 + tail, 5, 4, bodyCol);
    px(ctx, 0, -5, 3, 2, spotCol);
    px(ctx, 0, 3, 3, 2, spotCol);

    ctx.restore();
  }

  private drawYatsuhashiDeck(
    ctx: CanvasRenderingContext2D,
    bx: number,
    by: number,
    width: number,
    height: number,
    plankAxis: 'horizontal' | 'vertical'
  ): void {
    // Sombra projetada na água sob as tábuas (#5d2e14)
    px(ctx, bx - 2, by + 4, width + 4, height, 'rgba(15, 23, 42, 0.26)');

    // Base e vigas laterais avermelhadas (#9c4221)
    px(ctx, bx, by, width, height, '#7b341e');
    px(ctx, bx + 3, by + 3, width - 6, height - 6, '#9c4221');

    // Tábuas individuais (#c05621) sem corrimãos altos
    if (plankAxis === 'vertical') {
      for (let x = 6; x < width - 8; x += 12) {
        px(ctx, bx + x, by + 4, 9, height - 8, '#c05621');
        px(ctx, bx + x + 1, by + 5, 2, height - 10, '#dd6b20');
      }
      // Postes baixos de amarração nos cantos apenas como marcação visual (sem bloquear)
      for (const py of [by + 2, by + height - 8]) {
        px(ctx, bx + 4, py, 6, 6, '#7b341e');
        px(ctx, bx + width - 10, py, 6, 6, '#7b341e');
      }
    } else {
      for (let y = 6; y < height - 8; y += 12) {
        px(ctx, bx + 4, by + y, width - 8, 9, '#c05621');
        px(ctx, bx + 5, by + y + 1, width - 10, 2, '#dd6b20');
      }
      for (const pxOff of [bx + 2, bx + width - 8]) {
        px(ctx, pxOff, by + 4, 6, 6, '#7b341e');
        px(ctx, pxOff, by + height - 10, 6, 6, '#7b341e');
      }
    }
  }

  // =========================================================================
  // BUILDERS DE SPRITES OFFSCREEN PIXEL-ART 16-BITS (16px = 48px)
  // =========================================================================

  /**
   * Plataforma de madeira polida (#b07d4f) do Kyūdōjō com marcas de arqueiros (48x48 px internos).
   */
  private buildKyudoDockSprite(): HTMLCanvasElement {
    const W = 48;
    const H = 48;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Vigas de apoio escuras na borda sobre a água
    px(ctx, 0, 0, W, H, '#5d4037');
    px(ctx, 2, 2, W - 4, H - 4, '#8d5d35');

    // Pranchas horizontais de madeira polida (#b07d4f)
    for (let y = 3; y < H - 4; y += 5) {
      px(ctx, 3, y, W - 7, 4, '#b07d4f');
      px(ctx, 4, y, W - 9, 1, '#c99765');
    }

    // Beiral estriado na borda Leste (linha de disparo diante dos alvos)
    px(ctx, W - 6, 2, 4, H - 4, '#9c4221');
    px(ctx, W - 5, 3, 2, H - 6, '#c05621');

    // 3 Tapetes e marcas de posição para os arqueiros (Ashibumi)
    for (const my of [10, 21, 32]) {
      px(ctx, W - 15, my, 7, 6, '#7b341e');
      px(ctx, W - 14, my + 1, 5, 4, '#f1c40f');
      px(ctx, W - 12, my + 2, 2, 2, '#ffffff');
    }

    return canvas;
  }

  private buildPorticoPillarSprite(): HTMLCanvasElement {
    const W = 10;
    const H = 22;
    const { canvas, ctx } = createPixelBuffer(W, H);

    px(ctx, 1, H - 5, 8, 5, '#475569');
    px(ctx, 2, H - 4, 6, 3, '#64748b');
    px(ctx, 3, 1, 4, H - 6, '#7b341e');
    px(ctx, 4, 1, 2, H - 6, '#9c4221');
    px(ctx, 2, 3, 6, 2, '#f1c40f');

    return canvas;
  }

  private buildPorticoLintelSprite(): HTMLCanvasElement {
    const W = 14;
    const H = 42;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Telhadinho tradicional do Kyūdōjō cobrindo a entrada Leste
    px(ctx, 2, 1, 10, H - 2, '#2c3e50');
    px(ctx, 4, 2, 6, H - 4, '#34495e');
    px(ctx, 6, 2, 2, H - 4, '#64748b');

    // Detalhe dourado central e flecha cruzada em destaque
    px(ctx, 1, 16, 12, 10, '#7b341e');
    px(ctx, 3, 18, 8, 6, '#f1c40f');
    px(ctx, 5, 20, 4, 2, '#ffffff');

    return canvas;
  }

  /**
   * Suporte para arcos longos (Yumi) e aljavas cheias de flechas emplumadas (16x16 px internos).
   */
  private buildYumiRackSprite(): HTMLCanvasElement {
    const W = 16;
    const H = 16;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Cavalete de madeira escura
    px(ctx, 2, 12, 12, 3, '#5d4037');
    px(ctx, 4, 4, 2, 9, '#7f5539');
    px(ctx, 10, 4, 2, 9, '#7f5539');
    px(ctx, 3, 5, 10, 2, '#b07d4f');

    // Dois arcos longos assimétricos Yumi apoiados
    px(ctx, 4, 1, 2, 11, '#d4a373');
    px(ctx, 7, 1, 2, 11, '#9c4221');
    px(ctx, 6, 2, 1, 9, '#fff8e7'); // corda

    // Aljava lateral cheia de flechas emplumadas
    px(ctx, 11, 6, 4, 8, '#7b341e');
    px(ctx, 11, 7, 4, 2, '#f1c40f');
    px(ctx, 11, 3, 1, 3, '#ff70a6');
    px(ctx, 13, 2, 1, 4, '#ffffff');
    px(ctx, 14, 3, 1, 3, '#48cae4');

    return canvas;
  }

  /**
   * Alvo tradicional japonês Mato (#ffffff, #1e272e, #f1c40f) sobre estaca na água (12x16 px internos).
   */
  private buildMatoTargetSprite(): HTMLCanvasElement {
    const W = 12;
    const H = 16;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Estaca de madeira submersa na água
    px(ctx, 5, 10, 2, 6, '#5d4037');

    // Disco Mato com moldura dourada e círculos concêntricos
    px(ctx, 1, 1, 10, 10, '#f1c40f');
    px(ctx, 2, 2, 8, 8, '#ffffff');
    px(ctx, 3, 3, 6, 6, '#1e272e');
    px(ctx, 4, 4, 4, 4, '#ffffff');
    px(ctx, 5, 5, 2, 2, '#1e272e');

    return canvas;
  }

  /**
   * Pequeno barco de madeira com alvo Mato e leque dobrável vermelho e dourado (18x18 px internos).
   */
  private buildBoatFanTargetSprite(): HTMLCanvasElement {
    const W = 18;
    const H = 18;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Casco de madeira do barco tradicional (Wasen)
    px(ctx, 2, 13, 14, 4, '#5d4037');
    px(ctx, 1, 12, 16, 3, '#8d5524');
    px(ctx, 3, 11, 12, 2, '#b07d4f');

    // Mastro central curto
    px(ctx, 8, 5, 2, 7, '#7f5539');

    // Leque dobrável aberto vermelho e dourado (em homenagem à lenda de Nasu no Yoichi)
    px(ctx, 4, 2, 10, 4, '#c0392b');
    px(ctx, 5, 1, 8, 3, '#e74c3c');
    px(ctx, 6, 4, 6, 2, '#f1c40f');
    // Disco dourado no centro do leque
    px(ctx, 8, 2, 2, 2, '#fef08a');

    // Mini alvo Mato preso na proa
    px(ctx, 12, 8, 5, 5, '#ffffff');
    px(ctx, 13, 9, 3, 3, '#1e272e');
    px(ctx, 14, 10, 1, 1, '#f1c40f');

    return canvas;
  }

  /**
   * Nenúfares, vitórias-régias e flores de lótus (#ffafcc, #ff70a6, #fff8e7) (12x12 px internos).
   */
  private buildLilyPadSprite(variant: LilyPadPlacement['variant']): HTMLCanvasElement {
    const W = 12;
    const H = 12;
    const { canvas, ctx } = createPixelBuffer(W, H);

    const drawPad = (ox: number, oy: number, r: number) => {
      px(ctx, ox - r, oy - r + 1, r * 2, r * 2 - 2, '#1b7a2b');
      px(ctx, ox - r + 1, oy - r, r * 2 - 2, r * 2, '#2d9c3c');
      px(ctx, ox - r + 2, oy - r + 1, r * 2 - 4, r * 2 - 3, '#52b788');
      // Entalhe clássico de folha de vitória-régia
      px(ctx, ox + 1, oy - 1, r, 2, 'rgba(72, 202, 228, 0.7)');
    };

    if (variant === 'cluster') {
      drawPad(4, 7, 3);
      drawPad(8, 4, 3);
      px(ctx, 7, 2, 3, 3, '#ffafcc');
      px(ctx, 8, 3, 1, 1, '#f1c40f');
      return canvas;
    }

    drawPad(6, 6, 5);

    if (variant === 'pink_lotus') {
      px(ctx, 3, 4, 6, 4, '#ff70a6');
      px(ctx, 4, 3, 4, 4, '#ffafcc');
      px(ctx, 5, 4, 2, 2, '#f1c40f');
    } else if (variant === 'white_lotus') {
      px(ctx, 3, 4, 6, 4, '#e2e8f0');
      px(ctx, 4, 3, 4, 4, '#fff8e7');
      px(ctx, 5, 4, 2, 2, '#f1c40f');
    }

    return canvas;
  }

  private buildWillowTrunkSprite(variant: 0 | 1): HTMLCanvasElement {
    const W = 14;
    const H = 26;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Raízes sinuosas nas margens úmidas
    px(ctx, 2, H - 4, 10, 4, '#4e342e');
    px(ctx, 3, H - 5, 8, 3, '#6d4c41');

    // Tronco inclinado característico de salgueiro-chorão
    for (let y = 5; y < H - 3; y++) {
      const shift = Math.round(Math.sin(y * 0.25 + variant) * 1.6);
      px(ctx, 5 + shift, y, 4, 1, '#5d4037');
      px(ctx, 6 + shift, y, 2, 1, '#8d6e63');
    }

    return canvas;
  }

  /**
   * Copa exuberante com ramos pendentes verde-claro (#70e000, #38b000) na Camada 3 Overhang (26x28 px internos).
   */
  private buildWillowCanopySprite(): HTMLCanvasElement {
    const W = 26;
    const H = 28;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Coroa superior arredondada
    px(ctx, 4, 2, 18, 9, '#1b7a2b');
    px(ctx, 2, 4, 22, 8, '#38b000');
    px(ctx, 5, 3, 14, 6, '#70e000');

    // Longos ramos verticais pendentes que balançam na Camada 3
    for (let x = 2; x < W - 2; x += 3) {
      const strandLen = 14 + ((x * 7) % 10);
      px(ctx, x, 9, 2, strandLen, x % 2 === 0 ? '#38b000' : '#70e000');
      px(ctx, x, 9 + Math.floor(strandLen * 0.6), 1, Math.ceil(strandLen * 0.4), '#1b7a2b');
    }

    return canvas;
  }

  /**
   * Lanterna de papel flutuante Tōrō nagashi (10x12 px internos -> 30x36 px).
   */
  private buildToroLanternSprite(): HTMLCanvasElement {
    const W = 10;
    const H = 12;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Base flutuante de madeira
    px(ctx, 1, 9, 8, 2, '#5d4037');
    px(ctx, 2, 8, 6, 2, '#7f4f24');

    // Corpo translúcido em papel washi iluminado
    px(ctx, 2, 3, 6, 5, '#fef08a');
    px(ctx, 3, 4, 4, 4, '#fff8e7');
    px(ctx, 4, 5, 2, 2, '#f59e0b');

    // Pequeno telhado piramidal de madeira no topo
    px(ctx, 1, 2, 8, 2, '#5d4037');
    px(ctx, 3, 1, 4, 1, '#9c4221');

    return canvas;
  }
}
