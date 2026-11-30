/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BiomeZone, Camera } from './types';
import { EntityHitbox, RenderPipeline, YSortableEntity } from './renderPipeline';

export interface SnowColliderBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SnowPinePlacement {
  id: string;
  variant: 0 | 1 | 2; // 0 = 2 tiles (96px), 1 = 2.5 tiles (120px), 2 = 3 tiles (144px)
  x: number;
  sortY: number;
}

export interface AinuChisePlacement {
  id: string;
  x: number;
  sortY: number;
}

export interface CampfirePlacement {
  id: string;
  x: number;
  sortY: number;
  phase: number;
}

export interface SnowPropPlacement {
  id: string;
  kind: 'owl_statue' | 'ice_lantern' | 'climbing_gear';
  x: number;
  sortY: number;
  phase: number;
}

export interface SuspensionBridgeSpec {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

interface PixelSnowflake {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: 2 | 3 | 5;
  phase: number;
  color: string;
}

const PIXEL_SCALE = 3; // 16px internal pixel grid = 48px world tile size
let cachedSnowCampfireHalo: HTMLCanvasElement | null = null;
let cachedSnowSkySheen: HTMLCanvasElement | null = null;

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
 * Identidade visual pixel-art 16-bits da Montanha Nevada (MONTANHA_NEVADA, quadrante Norte x: 45-75, y: 0-34):
 * - Paredão de Escalada Sagrada do Fukuro em (60, 6): rocha azul-ardósia (#34495e, #5d6d7e),
 *   cascatas congeladas (#85c1e9, #ebf5fb), agarras coloridas e bandeiras de cume
 * - Acampamento base com cordas enroladas, picaretas de gelo e pórtico esculpido Cikap-Kamuy
 * - 4 cabanas tradicionais Ainu (Chise) com colmo (#a68a64, #7f5539) e neve (#ffffff, #d6eaf8)
 *   divididas entre Camada 2 (paredes) e Camada 3 Overhang (telhado com transparência 0.72)
 * - Fogueiras animadas (#ff9f43, #ee5253 + fumo subtil), estátuas de coruja e lanternas de gelo
 * - Pinheiros altos nevados (#145a32, #1e8449, #f4f9fd, #aed6f1) em 3 tamanhos com hitbox no tronco
 * - Pontes suspensas de corda sobre riacho norte e fenda gelada + nevasca pixel-art na Camada 4
 */
export class SnowMountainLandmarksManager {
  private readonly tileSize = 48;

  // Paredão de Escalada Sagrada em torno de (60, 6) sobre o pico norte expandido
  public readonly cliffCenterX = 60 * 48 + 24; // 2904
  public readonly cliffSortY = 9 * 48 + 14;    // 446
  private readonly cliffW = 100 * PIXEL_SCALE; // 300px
  private readonly cliffH = 66 * PIXEL_SCALE;  // 198px

  // Pórtico esculpido Cikap-Kamuy na entrada do acampamento base (c: 59..61, r: 11)
  private readonly porticoLeftX = 58 * 48 + 28;
  private readonly porticoRightX = 61 * 48 + 24;
  private readonly porticoSortY = 11 * 48 + 26;
  private readonly porticoArchX = 58 * 48 + 22;
  private readonly porticoArchY = 9 * 48 + 12;

  // Sprites offscreen em cache
  private cliffSprite: HTMLCanvasElement;
  private campFloorSprite: HTMLCanvasElement;
  private stoneStepsSprite: HTMLCanvasElement;
  private porticoPostSprite: HTMLCanvasElement;
  private porticoArchSprite: HTMLCanvasElement;
  private chiseBaseSprite: HTMLCanvasElement;
  private chiseRoofSprite: HTMLCanvasElement;
  private campfireBaseSprite: HTMLCanvasElement;
  private owlStatueSprite: HTMLCanvasElement;
  private iceLanternSprite: HTMLCanvasElement;
  private climbingGearSprite: HTMLCanvasElement;
  private bridgeDeckSprite: HTMLCanvasElement;
  private bridgeRopePostSprite: HTMLCanvasElement;
  private onsenPoolSprite: HTMLCanvasElement;
  private frozenWaterfallSprite: HTMLCanvasElement;
  private iceBridgeDeckSprite: HTMLCanvasElement;
  private iceBridgeRailSprite: HTMLCanvasElement;
  private pineSprites: [HTMLCanvasElement, HTMLCanvasElement, HTMLCanvasElement];

  private readonly chises: AinuChisePlacement[];
  private readonly campfires: CampfirePlacement[];
  private readonly props: SnowPropPlacement[];
  private readonly bridges: SuspensionBridgeSpec[];
  private readonly pines: SnowPinePlacement[] = [];
  private readonly hitboxes: SnowColliderBox[] = [];

  // Marcos de recompensa das missões 7/23 (Ezo), 8/23 (Yuki-onna) e 9/23 (Saru)
  private isAinuClimberComplete = false;
  private isYukiOnnaComplete = false;
  private isOnsenGuardianComplete = false;

  // Coordenadas fixas do Onsen oeste (Ezo 54,24), Onsen leste (Saru 66,20), Cascata Congelada (46,16) e Ponte de Gelo (52..53,22)
  private readonly onsenX = 50 * 48 + 36;
  private readonly onsenSortY = 26 * 48 + 40;
  private readonly eastOnsenX = 67 * 48 + 10;
  private readonly eastOnsenSortY = 21 * 48 + 26;
  private readonly waterfallX = 45 * 48 + 6;
  private readonly waterfallSortY = 15 * 48 + 20;
  private readonly iceBridgeSpec: SuspensionBridgeSpec = {
    id: 'snow_ice_bridge_west',
    x: 52 * 48,
    y: 21 * 48 + 18,
    width: 2 * 48,
    height: 2 * 48 + 12,
  };

  // Estado da nevasca suave na Camada 4
  private snowAlpha = 0;
  private readonly snowflakes: PixelSnowflake[] = [];

  constructor() {
    this.cliffSprite = this.buildSacredCliffSprite();
    this.campFloorSprite = this.buildBaseCampFloorSprite();
    this.stoneStepsSprite = this.buildStoneStepsSprite();
    this.porticoPostSprite = this.buildPorticoPostSprite();
    this.porticoArchSprite = this.buildPorticoArchSprite();
    this.chiseBaseSprite = this.buildChiseBaseSprite();
    this.chiseRoofSprite = this.buildChiseRoofSprite();
    this.campfireBaseSprite = this.buildCampfireBaseSprite();
    this.owlStatueSprite = this.buildOwlStatueSprite();
    this.iceLanternSprite = this.buildIceLanternSprite();
    this.climbingGearSprite = this.buildClimbingGearSprite();
    this.bridgeDeckSprite = this.buildBridgeDeckSprite();
    this.bridgeRopePostSprite = this.buildBridgeSideRailSprite();
    this.onsenPoolSprite = this.buildOnsenPoolSprite();
    this.frozenWaterfallSprite = this.buildFrozenWaterfallSprite();
    this.iceBridgeDeckSprite = this.buildIceBridgeDeckSprite();
    this.iceBridgeRailSprite = this.buildIceBridgeRailSprite();
    this.pineSprites = [
      this.buildSnowPineSprite(0),
      this.buildSnowPineSprite(1),
      this.buildSnowPineSprite(2),
    ];

    // 4 Cabanas tradicionais Ainu (Chise) ao longo do trilho da montanha
    this.chises = [
      { id: 'snow_chise_sw', x: 52 * 48 + 24, sortY: 29 * 48 + 16 },
      { id: 'snow_chise_se', x: 63 * 48 + 12, sortY: 28 * 48 + 16 },
      { id: 'snow_chise_nw', x: 52 * 48 + 24, sortY: 19 * 48 + 16 },
      { id: 'snow_chise_ne', x: 64 * 48 + 12, sortY: 18 * 48 + 16 },
    ];

    // Fogueiras animadas em frente às cabanas + acampamento do Fukuro
    this.campfires = [
      { id: 'snow_fire_sw', x: 55 * 48 + 6, sortY: 30 * 48 + 14, phase: 0.2 },
      { id: 'snow_fire_se', x: 63 * 48 + 4, sortY: 29 * 48 + 14, phase: 1.4 },
      { id: 'snow_fire_nw', x: 55 * 48 + 6, sortY: 20 * 48 + 14, phase: 2.6 },
      { id: 'snow_fire_ne', x: 64 * 48 + 4, sortY: 19 * 48 + 14, phase: 3.8 },
      { id: 'snow_fire_fukuro', x: 58 * 48 + 18, sortY: 15 * 48 + 14, phase: 4.9 },
    ];

    // Totens de coruja com cachecol vermelho, lanternas de gelo e kits de escalada
    this.props = [
      // Estátuas de coruja flanqueando as pontes e o posto de Fukuro
      { id: 'owl_statue_lower_w', kind: 'owl_statue', x: 58 * 48 + 4, sortY: 32 * 48 + 12, phase: 0.0 },
      { id: 'owl_statue_lower_e', kind: 'owl_statue', x: 62 * 48 + 4, sortY: 32 * 48 + 12, phase: 0.9 },
      { id: 'owl_statue_fukuro_w', kind: 'owl_statue', x: 58 * 48 + 4, sortY: 17 * 48 + 12, phase: 1.7 },
      { id: 'owl_statue_fukuro_e', kind: 'owl_statue', x: 62 * 48 + 4, sortY: 17 * 48 + 12, phase: 2.4 },

      // Lanternas de gelo translúcidas iluminando os degraus de subida
      { id: 'ice_lantern_1', kind: 'ice_lantern', x: 58 * 48 + 10, sortY: 29 * 48 + 20, phase: 0.3 },
      { id: 'ice_lantern_2', kind: 'ice_lantern', x: 62 * 48 + 6, sortY: 26 * 48 + 20, phase: 1.1 },
      { id: 'ice_lantern_3', kind: 'ice_lantern', x: 58 * 48 + 10, sortY: 24 * 48 + 12, phase: 2.0 },
      { id: 'ice_lantern_4', kind: 'ice_lantern', x: 62 * 48 + 6, sortY: 20 * 48 + 18, phase: 2.9 },
      { id: 'ice_lantern_5', kind: 'ice_lantern', x: 58 * 48 + 10, sortY: 13 * 48 + 20, phase: 3.7 },
      { id: 'ice_lantern_6', kind: 'ice_lantern', x: 62 * 48 + 6, sortY: 13 * 48 + 20, phase: 4.5 },

      // Kits de escalada (cordas enroladas e picaretas de gelo) na base do penhasco
      { id: 'climbing_gear_left', kind: 'climbing_gear', x: 57 * 48 + 10, sortY: 10 * 48 + 22, phase: 0.0 },
      { id: 'climbing_gear_right', kind: 'climbing_gear', x: 62 * 48 + 12, sortY: 10 * 48 + 22, phase: 1.2 },
    ];

    // 2 Pontes suspensas de corda: riacho norte (60, 33-34) e fenda gelada superior (60, 22)
    this.bridges = [
      {
        id: 'snow_bridge_lower',
        x: 58 * 48 + 24,
        y: 32 * 48 + 12,
        width: 4 * 48,
        height: 3 * 48,
      },
      {
        id: 'snow_bridge_upper',
        x: 58 * 48 + 24,
        y: 21 * 48 + 6,
        width: 4 * 48,
        height: 2 * 48 + 24,
      },
    ];

    this.initSnowflakes();
  }

  /**
   * Popula os pinheiros altos nevados (3 tamanhos) nas encostas e margens dos trilhos,
   * evitando estradas, cabanas Chise, fogueiras, baú (65, 10), Fukuro (60, 16) e Paredão (60, 6).
   */
  public populateFromWorld(
    cols: number,
    rows: number,
    isSnowGroundTile: (gx: number, gy: number) => boolean,
    isRoadOrBridgeTile: (gx: number, gy: number) => boolean
  ): void {
    this.pines.length = 0;

    const minC = 45;
    const maxC = Math.min(cols - 2, 75);
    const minR = 5;
    const maxR = Math.min(rows - 2, 34);

    for (let r = minR; r <= maxR; r++) {
      for (let c = minC; c <= maxC; c++) {
        // Exclusão ao redor do Paredão (60, 6), acampamento base, Fukuro (60, 16), baú (65, 10), cabanas, Onsen/Ezo (54, 24) e Cascata/Yuki-onna (46, 16)
        if (c >= 55 && c <= 65 && r <= 13) continue;
        if (Math.abs(c - 65) <= 2 && Math.abs(r - 10) <= 2) continue;
        if (Math.abs(c - 60) <= 3 && Math.abs(r - 16) <= 2) continue;
        if (c >= 50 && c <= 56 && r >= 20 && r <= 27) continue;
        if (c >= 65 && c <= 70 && r >= 18 && r <= 22) continue;
        if (c >= 45 && c <= 49 && r >= 12 && r <= 18) continue;
        if (c >= 52 && c <= 57 && r >= 17 && r <= 21) continue;
        if (c >= 63 && c <= 68 && r >= 15 && r <= 20) continue;
        if (c >= 52 && c <= 57 && r >= 27 && r <= 31) continue;
        if (c >= 63 && c <= 67 && r >= 26 && r <= 30) continue;
        if (!isSnowGroundTile(c, r) || isRoadOrBridgeTile(c, r)) continue;

        let nearRoad = false;
        let nearWaterOrWall = false;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const nc = c + dc;
            const nr = r + dr;
            if (nc < 0 || nr < 0 || nc >= cols || nr >= rows) continue;
            if (isRoadOrBridgeTile(nc, nr)) nearRoad = true;
            if (!isSnowGroundTile(nc, nr) && !(dr === 0 && dc === 0)) nearWaterOrWall = true;
          }
        }
        if (nearWaterOrWall) continue;

        const h = seededHash(r * 1.7 + 3, c * 2.3 + 5);
        const slopeCluster =
          (Math.sin(r * 0.29 + c * 0.19) + Math.cos(c * 0.24 - r * 0.17)) * 0.25 + 0.5;
        const isFlank = Math.abs(c - 60) >= 6;

        let spawn = false;
        if (nearRoad) {
          spawn = h < 0.26;
        } else if (isFlank) {
          spawn = h < 0.44 && slopeCluster > 0.34;
        } else if (slopeCluster >= 0.46) {
          spawn = h < 0.34;
        }

        if (!spawn) continue;

        const vSeed = seededHash(c * 5 + 9, r * 7 + 13);
        const variant: 0 | 1 | 2 = vSeed < 0.34 ? 0 : vSeed < 0.68 ? 1 : 2;
        const jX = Math.round((seededHash(r + 17, c + 11) - 0.5) * 10);
        const jY = Math.round((seededHash(c + 29, r + 19) - 0.5) * 6);

        this.pines.push({
          id: `snow_pine_${r}_${c}`,
          variant,
          x: c * this.tileSize + jX,
          sortY: r * this.tileSize + this.tileSize - 4 + jY,
        });
      }
    }

    this.buildHitboxes();
  }

  private buildHitboxes(): void {
    this.hitboxes.length = 0;

    // 1. Paredão rochoso do Fukuro (apenas a base do penhasco)
    const cliffX = Math.round(this.cliffCenterX - this.cliffW * 0.5);
    this.hitboxes.push({
      x: cliffX + 16,
      y: this.cliffSortY - 68,
      width: this.cliffW - 32,
      height: 64,
    });

    // 2. Postes do pórtico Cikap-Kamuy (vão central aberto)
    this.hitboxes.push({ x: this.porticoLeftX + 2, y: this.porticoSortY - 12, width: 20, height: 12 });
    this.hitboxes.push({ x: this.porticoRightX + 2, y: this.porticoSortY - 12, width: 20, height: 12 });

    // 3. Cabanas Ainu (Chise)
    const chiseW = this.chiseBaseSprite.width * PIXEL_SCALE;
    for (const c of this.chises) {
      this.hitboxes.push({
        x: c.x + 14,
        y: c.sortY - 46,
        width: chiseW - 28,
        height: 44,
      });
    }

    // 4. Fogueiras
    for (const f of this.campfires) {
      this.hitboxes.push({
        x: f.x + 6,
        y: f.sortY - 14,
        width: 24,
        height: 14,
      });
    }

    // 5. Estátuas de coruja, lanternas de gelo e kits de escalada
    for (const p of this.props) {
      if (p.kind === 'climbing_gear') {
        this.hitboxes.push({ x: p.x + 4, y: p.sortY - 14, width: 32, height: 14 });
      } else {
        this.hitboxes.push({ x: p.x + 6, y: p.sortY - 12, width: 24, height: 12 });
      }
    }

    // 6. Troncos inferiores dos pinheiros (permitindo passar por trás das copas nevadas)
    for (const pine of this.pines) {
      this.hitboxes.push({
        x: pine.x + 18,
        y: pine.sortY - 12,
        width: 24,
        height: 12,
      });
    }

    // 7. Fontes termais (Onsen oeste e Onsen leste do Guardião Saru) e paredão da Cascata Congelada
    const onsenW = this.onsenPoolSprite.width * PIXEL_SCALE;
    this.hitboxes.push({
      x: this.onsenX + 10,
      y: this.onsenSortY - 56,
      width: onsenW - 20,
      height: 52,
    });
    this.hitboxes.push({
      x: this.eastOnsenX + 10,
      y: this.eastOnsenSortY - 56,
      width: onsenW - 20,
      height: 52,
    });
    const wfW = this.frozenWaterfallSprite.width * PIXEL_SCALE;
    this.hitboxes.push({
      x: this.waterfallX + 8,
      y: this.waterfallSortY - 40,
      width: wfW - 16,
      height: 36,
    });
  }

  public setQuestStates(states: {
    isAinuClimberComplete: boolean;
    isYukiOnnaComplete: boolean;
    isOnsenGuardianComplete?: boolean;
  }): void {
    this.isAinuClimberComplete = states.isAinuClimberComplete;
    this.isYukiOnnaComplete = states.isYukiOnnaComplete;
    if (typeof states.isOnsenGuardianComplete === 'boolean') {
      this.isOnsenGuardianComplete = states.isOnsenGuardianComplete;
    }
  }

  public isIceBridgeWalkable(tileX: number, tileY: number): boolean {
    return this.isYukiOnnaComplete && tileY === 22 && (tileX === 52 || tileX === 53);
  }

  public getCollisionHitboxes(): readonly SnowColliderBox[] {
    return this.hitboxes;
  }

  /**
   * Camada 1: Acampamento base na frente do paredão, degraus de pedra na subida,
   * tabuleiros de tábuas das pontes suspensas, corda de escalada com mosquetões (Ezo) e ponte de gelo (Yuki-onna).
   */
  public renderGroundFeatures(
    ctx: CanvasRenderingContext2D,
    camera: Camera,
    timeMs = 0,
    options?: {
      isAinuClimberComplete?: boolean;
      isYukiOnnaComplete?: boolean;
      isOnsenGuardianComplete?: boolean;
    }
  ): void {
    if (options) {
      this.isAinuClimberComplete = Boolean(options.isAinuClimberComplete);
      this.isYukiOnnaComplete = Boolean(options.isYukiOnnaComplete);
      if (typeof options.isOnsenGuardianComplete === 'boolean') {
        this.isOnsenGuardianComplete = options.isOnsenGuardianComplete;
      }
    }

    // 1. Piso do Acampamento Base em frente ao Paredão (r: 9..11)
    const campW = this.campFloorSprite.width * PIXEL_SCALE;
    const campH = this.campFloorSprite.height * PIXEL_SCALE;
    const cx = Math.round(this.cliffCenterX - campW * 0.5 - camera.x);
    const cy = Math.round(9 * 48 + 12 - camera.y);
    if (cx + campW >= -48 && cx <= 848 && cy + campH >= -48 && cy <= 498) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(this.campFloorSprite, cx, cy, campW, campH);
      ctx.restore();
    }

    // 2. Degraus de pedra esculpida subindo a trilha da montanha
    const stepRows = [29, 25, 19, 13];
    const stepW = this.stoneStepsSprite.width * PIXEL_SCALE;
    const stepH = this.stoneStepsSprite.height * PIXEL_SCALE;
    for (const sr of stepRows) {
      const sx = Math.round(59 * 48 - camera.x);
      const sy = Math.round(sr * 48 - camera.y);
      if (sx + stepW < -32 || sx > 832 || sy + stepH < -32 || sy > 482) continue;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(this.stoneStepsSprite, sx, sy, stepW, stepH);
      ctx.restore();
    }

    // 3. Tabuleiros de tábuas de madeira das pontes suspensas
    for (const b of this.bridges) {
      const bx = Math.round(b.x - camera.x);
      const by = Math.round(b.y - camera.y);
      if (bx + b.width < -48 || bx > 848 || by + b.height < -48 || by > 498) continue;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(this.bridgeDeckSprite, bx, by, b.width, b.height);
      ctx.restore();
    }

    // 4. Recompensa Missão 7/22 (Alpinista Ezo): Corda de escalada com mosquetões ao longo do trilho rochoso inicial
    if (this.isAinuClimberComplete) {
      this.renderFixedClimbingRope(ctx, camera, timeMs);
    }

    // 5. Recompensa Missão 8/22 (Espírito Yuki-onna): Ponte de gelo azul translúcido sobre a fenda glacial oeste
    if (this.isYukiOnnaComplete) {
      const ib = this.iceBridgeSpec;
      const ibx = Math.round(ib.x - camera.x);
      const iby = Math.round(ib.y - camera.y);
      if (ibx + ib.width >= -48 && ibx <= 848 && iby + ib.height >= -48 && iby <= 498) {
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.globalAlpha = 0.92;
        ctx.drawImage(this.iceBridgeDeckSprite, ibx, iby, ib.width, ib.height);
        // Reflexo cristalino suave deslizando sobre o gelo
        const shimmerOffset = Math.round(((timeMs * 0.03) % (ib.height - 16)));
        ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.fillRect(ibx + 12, iby + 8 + shimmerOffset, ib.width - 24, 5);
        ctx.restore();
      }
    }
  }

  private renderFixedClimbingRope(
    ctx: CanvasRenderingContext2D,
    camera: Camera,
    timeMs: number
  ): void {
    // Anchors ao longo da margem rochosa do trilho inicial (de 58, 30 até o acampamento do Ezo 55, 24)
    const anchors = [
      { wx: 58 * 48 + 20, wy: 30 * 48 + 12 },
      { wx: 58 * 48 + 14, wy: 28 * 48 + 18 },
      { wx: 58 * 48 + 18, wy: 26 * 48 + 20 },
      { wx: 56 * 48 + 36, wy: 25 * 48 + 8 },
      { wx: 55 * 48 + 18, wy: 24 * 48 + 24 },
    ];

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    for (let i = 0; i < anchors.length - 1; i++) {
      const a = anchors[i];
      const b = anchors[i + 1];
      const ax = a.wx - camera.x;
      const ay = a.wy - camera.y;
      const bx = b.wx - camera.x;
      const by = b.wy - camera.y;
      if (
        Math.max(ax, bx) < -32 ||
        Math.min(ax, bx) > 832 ||
        Math.max(ay, by) < -32 ||
        Math.min(ay, by) > 482
      ) {
        continue;
      }

      // Sombra na neve
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.25)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(ax, ay + 3);
      ctx.lineTo(bx, by + 3);
      ctx.stroke();

      // Corda trançada dourado-âmbar e carmesim (#e09f3e / #9e2a2b)
      ctx.strokeStyle = '#9e2a2b';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();

      ctx.strokeStyle = '#e09f3e';
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Estacas metálicas e mosquetões brilhantes em cada ponto de ancoragem
    for (let i = 0; i < anchors.length; i++) {
      const sx = Math.round(anchors[i].wx - camera.x);
      const sy = Math.round(anchors[i].wy - camera.y);
      if (sx < -24 || sx > 824 || sy < -24 || sy > 474) continue;
      // Pitão cravado na rocha/neve
      ctx.fillStyle = '#334155';
      ctx.fillRect(sx - 5, sy - 6, 10, 12);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(sx - 3, sy - 4, 6, 8);
      // Anel do mosquetão
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(sx - 2, sy - 2, 4, 4);
      // Brilho metálico intermitente
      const glint = Math.sin(timeMs * 0.005 + i * 1.4);
      if (glint > 0.65) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(sx - 1, sy - 5, 2, 2);
      }
    }

    ctx.restore();
  }

  /**
   * Camada 2: Paredão Sagrado do Fukuro, pórtico base, cabanas Chise (paredes/porta),
   * fogueiras animadas, Onsen termal, Cascata Congelada, pinheiros nevados, totens, lanternas e pontes.
   */
  public getYSortableEntities(
    camera: Camera,
    options?: {
      isAinuClimberComplete?: boolean;
      isYukiOnnaComplete?: boolean;
      isOnsenGuardianComplete?: boolean;
    }
  ): YSortableEntity[] {
    if (options) {
      this.isAinuClimberComplete = Boolean(options.isAinuClimberComplete);
      this.isYukiOnnaComplete = Boolean(options.isYukiOnnaComplete);
      if (typeof options.isOnsenGuardianComplete === 'boolean') {
        this.isOnsenGuardianComplete = options.isOnsenGuardianComplete;
      }
    }
    const entities: YSortableEntity[] = [];

    // 1. Paredão Rochoso Gelado do Fukuro (60, 6)
    const cliffX = Math.round(this.cliffCenterX - this.cliffW * 0.5);
    const cliffTopY = this.cliffSortY - this.cliffH;
    entities.push({
      id: 'snow_sacred_cliff',
      x: cliffX,
      y: cliffTopY,
      width: this.cliffW,
      height: this.cliffH,
      sortY: this.cliffSortY,
      hitbox: {
        offsetX: 16,
        offsetY: this.cliffH - 68,
        width: this.cliffW - 32,
        height: 64,
      },
      skipContactShadow: true,
      render: (ctx, timeMs) => {
        const dx = Math.round(cliffX - camera.x);
        const dy = Math.round(cliffTopY - camera.y);
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(this.cliffSprite, dx, dy, this.cliffW, this.cliffH);

        // Bandeiras de chegada no cume tremulando ao vento
        const flutter = Math.round(Math.sin(timeMs * 0.006) * 3);
        const flagPositions = [dx + 96, dx + 148, dx + 200];
        for (let i = 0; i < flagPositions.length; i++) {
          const fx = flagPositions[i];
          const fy = dy + 14;
          ctx.fillStyle = '#3e2723';
          ctx.fillRect(fx, fy, 3, 24);
          ctx.fillStyle = i === 1 ? '#f1c40f' : '#e74c3c';
          ctx.fillRect(fx + 3, fy + 2, 14 + flutter, 9);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(fx + 5, fy + 5, 6, 3);
        }

        // Brilho cintilante nas cascatas congeladas
        const glint = 0.35 + Math.sin(timeMs * 0.004) * 0.25;
        ctx.fillStyle = `rgba(255, 255, 255, ${glint})`;
        ctx.fillRect(dx + 48, dy + 64, 6, 12);
        ctx.fillRect(dx + 244, dy + 82, 6, 14);
        ctx.restore();
      },
    });

    // 2. Postes esquerdo e direito do Pórtico Cikap-Kamuy
    const pW = this.porticoPostSprite.width * PIXEL_SCALE;
    const pH = this.porticoPostSprite.height * PIXEL_SCALE;
    for (const post of [
      { id: 'snow_portico_left', x: this.porticoLeftX },
      { id: 'snow_portico_right', x: this.porticoRightX },
    ]) {
      const topY = this.porticoSortY - pH;
      entities.push({
        id: post.id,
        x: post.x,
        y: topY,
        width: pW,
        height: pH,
        sortY: this.porticoSortY,
        hitbox: { offsetX: 2, offsetY: pH - 12, width: 20, height: 12 },
        occludable: true,
        shadowRadiusX: 13,
        render: (ctx) => {
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(
            this.porticoPostSprite,
            Math.round(post.x - camera.x),
            Math.round(topY - camera.y),
            pW,
            pH
          );
          ctx.restore();
        },
      });
    }

    // 3. Paredes e entradas das 4 Cabanas Tradicionais Ainu (Chise)
    const chiseW = this.chiseBaseSprite.width * PIXEL_SCALE; // 174px
    const chiseH = this.chiseBaseSprite.height * PIXEL_SCALE; // 108px
    for (const chise of this.chises) {
      const topY = chise.sortY - chiseH;
      entities.push({
        id: chise.id,
        x: chise.x,
        y: topY,
        width: chiseW,
        height: chiseH,
        sortY: chise.sortY,
        hitbox: {
          offsetX: 14,
          offsetY: chiseH - 46,
          width: chiseW - 28,
          height: 44,
        },
        occludable: true,
        skipContactShadow: true,
        render: (ctx) => {
          const dx = Math.round(chise.x - camera.x);
          const dy = Math.round(topY - camera.y);
          ctx.save();
          ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
          ctx.beginPath();
          ctx.ellipse(dx + chiseW * 0.5, dy + chiseH - 6, chiseW * 0.44, 11, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(this.chiseBaseSprite, dx, dy, chiseW, chiseH);
          ctx.restore();
        },
      });
    }

    // 4. Fogueiras animadas com troncos, chamas quentes (#ff9f43, #ee5253) e fumo subtil
    const fireW = this.campfireBaseSprite.width * PIXEL_SCALE;
    const fireH = this.campfireBaseSprite.height * PIXEL_SCALE;
    for (const fire of this.campfires) {
      const topY = fire.sortY - fireH;
      entities.push({
        id: fire.id,
        x: fire.x,
        y: topY,
        width: fireW,
        height: fireH,
        sortY: fire.sortY,
        hitbox: { offsetX: 6, offsetY: fireH - 14, width: 24, height: 14 },
        shadowRadiusX: 16,
        render: (ctx, timeMs) => {
          const fx = Math.round(fire.x - camera.x);
          const fy = Math.round(topY - camera.y);
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(this.campfireBaseSprite, fx, fy, fireW, fireH);
          this.drawAnimatedCampfireFlames(ctx, fx, fy, timeMs, fire.phase);
          ctx.restore();
        },
      });
    }

    // 5. Estátuas de coruja com cachecol vermelho, lanternas de gelo e kits de escalada
    for (const prop of this.props) {
      const sprite =
        prop.kind === 'owl_statue'
          ? this.owlStatueSprite
          : prop.kind === 'ice_lantern'
          ? this.iceLanternSprite
          : this.climbingGearSprite;

      const w = sprite.width * PIXEL_SCALE;
      const h = sprite.height * PIXEL_SCALE;
      const topY = prop.sortY - h;
      const hitbox: EntityHitbox =
        prop.kind === 'climbing_gear'
          ? { offsetX: 4, offsetY: h - 14, width: 32, height: 14 }
          : { offsetX: 6, offsetY: h - 12, width: 24, height: 12 };

      entities.push({
        id: prop.id,
        x: prop.x,
        y: topY,
        width: w,
        height: h,
        sortY: prop.sortY,
        hitbox,
        occludable: prop.kind === 'owl_statue',
        shadowRadiusX: 14,
        render: (ctx, timeMs) => {
          const pxDraw = Math.round(prop.x - camera.x);
          const pyDraw = Math.round(topY - camera.y);
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(sprite, pxDraw, pyDraw, w, h);

          if (prop.kind === 'ice_lantern') {
            const pulse = 0.55 + Math.sin(timeMs * 0.005 + prop.phase) * 0.25;
            ctx.fillStyle = `rgba(125, 211, 252, ${pulse * 0.34})`;
            ctx.beginPath();
            ctx.arc(pxDraw + w * 0.5, pyDraw + 24, 18, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        },
      });
    }

    // 6. Cordas laterais e postes nevados das pontes suspensas (mantendo passagem central livre)
    const railW = this.bridgeRopePostSprite.width * PIXEL_SCALE;
    for (const bridge of this.bridges) {
      const railH = bridge.height;
      for (const side of ['left', 'right'] as const) {
        const rx = side === 'left' ? bridge.x - 10 : bridge.x + bridge.width - railW + 10;
        const sortY = bridge.y + bridge.height - 6;
        entities.push({
          id: `${bridge.id}_rail_${side}`,
          x: rx,
          y: bridge.y - 12,
          width: railW,
          height: railH + 12,
          sortY,
          hitbox: { offsetX: 0, offsetY: 0, width: 0, height: 0 },
          skipContactShadow: true,
          render: (ctx) => {
            ctx.save();
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(
              this.bridgeRopePostSprite,
              Math.round(rx - camera.x),
              Math.round(bridge.y - 12 - camera.y),
              railW,
              railH + 12
            );
            ctx.restore();
          },
        });
      }
    }

    // 6b. Fonte Termal (Onsen) do acampamento oeste (perto do Alpinista Ezo em 54, 24)
    const onsenW = this.onsenPoolSprite.width * PIXEL_SCALE;
    const onsenH = this.onsenPoolSprite.height * PIXEL_SCALE;
    const onsenTopY = this.onsenSortY - onsenH;
    entities.push({
      id: 'snow_onsen_pool',
      x: this.onsenX,
      y: onsenTopY,
      width: onsenW,
      height: onsenH,
      sortY: this.onsenSortY,
      hitbox: {
        offsetX: 10,
        offsetY: onsenH - 56,
        width: onsenW - 20,
        height: 52,
      },
      skipContactShadow: true,
      render: (ctx, timeMs) => {
        const ox = Math.round(this.onsenX - camera.x);
        const oy = Math.round(onsenTopY - camera.y);
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(this.onsenPoolSprite, ox, oy, onsenW, onsenH);
        // Ondulações sutis e vapor branco aquecido
        const wave = Math.sin(timeMs * 0.004) * 3;
        ctx.fillStyle = 'rgba(202, 240, 248, 0.5)';
        ctx.fillRect(ox + 34 + Math.round(wave), oy + 36, 26, 3);
        ctx.fillRect(ox + 52 - Math.round(wave), oy + 48, 22, 3);
        for (let s = 0; s < 4; s++) {
          const cycle = (timeMs * 0.00065 + s * 0.25) % 1;
          const sx = ox + 32 + s * 18 + Math.round(Math.sin(cycle * 6 + s) * 4);
          const sy = oy + 26 - Math.round(cycle * 24);
          ctx.globalAlpha = (1 - cycle) * 0.52;
          ctx.fillStyle = '#f0f9ff';
          ctx.fillRect(sx, sy, 8, 5);
        }
        ctx.restore();
      },
    });

    // 6b-2. Piscina Termal Leste (Onsen do Guardião Saru em 66, 20)
    // Ao concluir a Missão 9 (isOnsenGuardianComplete), intensifica o vapor e exibe 3 Nihonzaru felizes na água!
    const eastOnsenTopY = this.eastOnsenSortY - onsenH;
    entities.push({
      id: 'snow_onsen_pool_east',
      x: this.eastOnsenX,
      y: eastOnsenTopY,
      width: onsenW,
      height: onsenH,
      sortY: this.eastOnsenSortY,
      hitbox: {
        offsetX: 10,
        offsetY: onsenH - 56,
        width: onsenW - 20,
        height: 52,
      },
      skipContactShadow: true,
      render: (ctx, timeMs) => {
        const ox = Math.round(this.eastOnsenX - camera.x);
        const oy = Math.round(eastOnsenTopY - camera.y);
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(this.onsenPoolSprite, ox, oy, onsenW, onsenH);

        const wave = Math.sin(timeMs * 0.0045) * 3;
        ctx.fillStyle = this.isOnsenGuardianComplete
          ? 'rgba(254, 243, 199, 0.45)'
          : 'rgba(202, 240, 248, 0.35)';
        ctx.fillRect(ox + 32 + Math.round(wave), oy + 36, 28, 3);
        ctx.fillRect(ox + 54 - Math.round(wave), oy + 49, 24, 3);

        if (this.isOnsenGuardianComplete) {
          // Pedras vulcânicas aquecidas na margem e frutos yuzu dourados a boiar
          ctx.fillStyle = '#9a3412';
          ctx.fillRect(ox + 26, oy + 26, 7, 6);
          ctx.fillRect(ox + 92, oy + 27, 7, 6);
          ctx.fillStyle = '#f77f00';
          ctx.fillRect(ox + 28, oy + 28, 3, 2);
          ctx.fillRect(ox + 94, oy + 29, 3, 2);

          // Tangerinas yuzu aromáticas na água
          const yuzuBob = Math.round(Math.sin(timeMs * 0.005) * 1.5);
          ctx.fillStyle = '#fcbf49';
          ctx.fillRect(ox + 34, oy + 46 + yuzuBob, 5, 5);
          ctx.fillRect(ox + 85, oy + 45 - yuzuBob, 5, 5);
          ctx.fillStyle = '#16a34a';
          ctx.fillRect(ox + 36, oy + 44 + yuzuBob, 2, 2);
          ctx.fillRect(ox + 87, oy + 43 - yuzuBob, 2, 2);

          // 3 pequenos macacos-da-neve (Nihonzaru) a relaxar felizes na água quente
          this.drawNihonzaruBather(ctx, ox + 36, oy + 30, timeMs, 0.0);
          this.drawNihonzaruBather(ctx, ox + 58, oy + 34, timeMs, 1.9);
          this.drawNihonzaruBather(ctx, ox + 80, oy + 31, timeMs, 3.6);

          // Vapor ascendente intenso das águas termais reaquecidas
          for (let s = 0; s < 7; s++) {
            const cycle = (timeMs * 0.00085 + s * 0.145) % 1;
            const sx = ox + 26 + s * 11 + Math.round(Math.sin(cycle * 7 + s) * 5);
            const sy = oy + 28 - Math.round(cycle * 36);
            ctx.globalAlpha = (1 - cycle) * 0.72;
            ctx.fillStyle = s % 2 === 0 ? '#ffffff' : '#fef3c7';
            ctx.fillRect(sx, sy, 10 - Math.floor(cycle * 4), 6 - Math.floor(cycle * 2));
          }
        } else {
          // Vapor fraco antes da conclusão da missão
          for (let s = 0; s < 2; s++) {
            const cycle = (timeMs * 0.00045 + s * 0.5) % 1;
            const sx = ox + 46 + s * 24 + Math.round(Math.sin(cycle * 5 + s) * 3);
            const sy = oy + 28 - Math.round(cycle * 16);
            ctx.globalAlpha = (1 - cycle) * 0.3;
            ctx.fillStyle = '#e0f2fe';
            ctx.fillRect(sx, sy, 6, 4);
          }
        }
        ctx.restore();
      },
    });

    // 6c. Cascata Congelada na encosta oeste (logo acima da Espírito Yuki-onna em 46, 16)
    const wfW = this.frozenWaterfallSprite.width * PIXEL_SCALE;
    const wfH = this.frozenWaterfallSprite.height * PIXEL_SCALE;
    const wfTopY = this.waterfallSortY - wfH;
    entities.push({
      id: 'snow_west_frozen_waterfall',
      x: this.waterfallX,
      y: wfTopY,
      width: wfW,
      height: wfH,
      sortY: this.waterfallSortY,
      hitbox: {
        offsetX: 8,
        offsetY: wfH - 40,
        width: wfW - 16,
        height: 36,
      },
      skipContactShadow: true,
      render: (ctx, timeMs) => {
        const wx = Math.round(this.waterfallX - camera.x);
        const wy = Math.round(wfTopY - camera.y);
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(this.frozenWaterfallSprite, wx, wy, wfW, wfH);
        const sparkle = 0.35 + Math.sin(timeMs * 0.005) * 0.3;
        ctx.fillStyle = `rgba(255, 255, 255, ${sparkle})`;
        ctx.fillRect(wx + 24, wy + 34, 6, 12);
        ctx.fillRect(wx + 60, wy + 56, 6, 14);
        ctx.restore();
      },
    });

    // 6d. Parapeitos cristalinos da Ponte de Gelo Azul Translúcido (Missão 8/22 Yuki-onna)
    if (this.isYukiOnnaComplete) {
      const ib = this.iceBridgeSpec;
      const iceRailW = this.iceBridgeRailSprite.width * PIXEL_SCALE;
      for (const side of ['left', 'right'] as const) {
        const rx = side === 'left' ? ib.x - 6 : ib.x + ib.width - iceRailW + 6;
        entities.push({
          id: `${ib.id}_rail_${side}`,
          x: rx,
          y: ib.y - 10,
          width: iceRailW,
          height: ib.height + 10,
          sortY: ib.y + ib.height - 6,
          hitbox: { offsetX: 0, offsetY: 0, width: 0, height: 0 },
          skipContactShadow: true,
          render: (ctx, timeMs) => {
            ctx.save();
            ctx.imageSmoothingEnabled = false;
            ctx.globalAlpha = 0.86 + Math.sin(timeMs * 0.004) * 0.08;
            ctx.drawImage(
              this.iceBridgeRailSprite,
              Math.round(rx - camera.x),
              Math.round(ib.y - 10 - camera.y),
              iceRailW,
              ib.height + 10
            );
            ctx.restore();
          },
        });
      }
    }

    // 7. Pinheiros altos nevados (3 variações de tamanho) com hitbox apenas no tronco
    for (const pine of this.pines) {
      const sprite = this.pineSprites[pine.variant];
      const w = sprite.width * PIXEL_SCALE;
      const h = sprite.height * PIXEL_SCALE;
      const topY = pine.sortY - h;

      entities.push({
        id: pine.id,
        x: pine.x,
        y: topY,
        width: w,
        height: h,
        sortY: pine.sortY,
        hitbox: {
          offsetX: 18,
          offsetY: h - 12,
          width: 24,
          height: 12,
        },
        occludable: true,
        shadowRadiusX: pine.variant === 2 ? 25 : 21,
        render: (ctx) => {
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(
            sprite,
            Math.round(pine.x - camera.x),
            Math.round(topY - camera.y),
            w,
            h
          );
          ctx.restore();
        },
      });
    }

    return entities;
  }

  /**
   * Camada 3 (Overhang): Telhados altos de palha nevada das 4 Cabanas Chise e travessa do Pórtico Cikap-Kamuy
   * com transparência automática (0.72) quando Lucky passa por trás.
   */
  public renderOverhangs(
    ctx: CanvasRenderingContext2D,
    camera: Camera,
    playerWorldPos: { x: number; y: number }
  ): void {
    const playerBox = {
      x: playerWorldPos.x,
      y: playerWorldPos.y - 6,
      width: 32,
      height: 38,
    };

    // 1. Telhados altos de colmo e neve das cabanas Ainu (Chise)
    const roofW = this.chiseRoofSprite.width * PIXEL_SCALE; // 198px
    const roofH = this.chiseRoofSprite.height * PIXEL_SCALE; // 108px
    const baseH = this.chiseBaseSprite.height * PIXEL_SCALE;

    for (const chise of this.chises) {
      const roofX = chise.x - 12;
      const roofY = chise.sortY - baseH - 42;
      const drawX = Math.round(roofX - camera.x);
      const drawY = Math.round(roofY - camera.y);

      if (drawX + roofW < -48 || drawX > 848 || drawY + roofH < -48 || drawY > 498) continue;

      const isBehind =
        playerWorldPos.y + 32 < chise.sortY &&
        RenderPipeline.boxesOverlap(playerBox, {
          x: roofX,
          y: roofY,
          width: roofW,
          height: roofH,
        });

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      if (isBehind) {
        ctx.globalAlpha = 0.72;
      }
      ctx.drawImage(this.chiseRoofSprite, drawX, drawY, roofW, roofH);
      ctx.restore();
    }

    // 2. Travessa esculpida superior do Pórtico Cikap-Kamuy
    const archW = this.porticoArchSprite.width * PIXEL_SCALE;
    const archH = this.porticoArchSprite.height * PIXEL_SCALE;
    const archDrawX = Math.round(this.porticoArchX - camera.x);
    const archDrawY = Math.round(this.porticoArchY - camera.y);

    if (archDrawX + archW >= -48 && archDrawX <= 848 && archDrawY + archH >= -48 && archDrawY <= 498) {
      const isBehindPortico =
        playerWorldPos.y + 32 < this.porticoSortY &&
        RenderPipeline.boxesOverlap(playerBox, {
          x: this.porticoArchX,
          y: this.porticoArchY,
          width: archW,
          height: archH,
        });

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      if (isBehindPortico) {
        ctx.globalAlpha = 0.72;
      }
      ctx.drawImage(this.porticoArchSprite, archDrawX, archDrawY, archW, archH);
      ctx.restore();
    }
  }

  /**
   * Camada 4: Quando currentBiome === BiomeZone.MONTANHA_NEVADA, renderiza nevasca suave em pixel art
   * (flocos de vários tamanhos a cair diagonalmente) + tonalidade azul-celeste fria e halos das fogueiras.
   */
  public renderLayer4Snowfall(
    ctx: CanvasRenderingContext2D,
    camera: Camera,
    viewportW: number,
    viewportH: number,
    currentBiome: BiomeZone,
    timeMs: number,
    deltaMs: number
  ): void {
    const targetAlpha = currentBiome === BiomeZone.MONTANHA_NEVADA ? 1 : 0;
    const step = Math.min(1, (deltaMs / 1000) * 2.8);
    this.snowAlpha += (targetAlpha - this.snowAlpha) * step;

    // 1. Halos de calor das fogueiras e lanternas de gelo na Camada 4 (estampa em cache)
    if (!cachedSnowCampfireHalo) {
      const c = document.createElement('canvas');
      c.width = 84;
      c.height = 84;
      const gCtx = c.getContext('2d');
      if (gCtx) {
        const g = gCtx.createRadialGradient(42, 42, 4, 42, 42, 42);
        g.addColorStop(0, 'rgba(255, 159, 67, 0.22)');
        g.addColorStop(1, 'rgba(238, 82, 83, 0)');
        gCtx.fillStyle = g;
        gCtx.fillRect(0, 0, 84, 84);
      }
      cachedSnowCampfireHalo = c;
    }
    for (const fire of this.campfires) {
      const fx = fire.x - camera.x + 18;
      const fy = fire.sortY - 18 - camera.y;
      if (fx < -60 || fx > viewportW + 60 || fy < -60 || fy > viewportH + 60) continue;
      const pulse = 0.78 + Math.sin(timeMs * 0.008 + fire.phase) * 0.18;
      ctx.globalAlpha = pulse;
      ctx.drawImage(cachedSnowCampfireHalo, Math.round(fx - 42), Math.round(fy - 42));
    }
    if (this.isOnsenGuardianComplete) {
      const ox = this.eastOnsenX + 63 - camera.x;
      const oy = this.eastOnsenSortY - 40 - camera.y;
      if (ox >= -70 && ox <= viewportW + 70 && oy >= -70 && oy <= viewportH + 70) {
        const onsenPulse = 0.72 + Math.sin(timeMs * 0.004) * 0.18;
        ctx.globalAlpha = onsenPulse;
        ctx.drawImage(cachedSnowCampfireHalo, Math.round(ox - 54), Math.round(oy - 54), 108, 108);
      }
    }
    ctx.globalAlpha = 1;

    if (this.snowAlpha < 0.015) return;

    const dtSec = Math.min(0.05, deltaMs / 1000);
    for (let i = 0; i < this.snowflakes.length; i++) {
      const flake = this.snowflakes[i];
      flake.x += (flake.vx + Math.sin(timeMs * 0.0016 + flake.phase) * 10) * dtSec;
      flake.y += flake.vy * dtSec;
      if (flake.x > viewportW + 18) flake.x = -16;
      if (flake.x < -18) flake.x = viewportW + 16;
      if (flake.y > viewportH + 18) {
        flake.y = -12;
        flake.x = ((i * 61 + timeMs * 0.03) % (viewportW + 30)) - 15;
      }
    }

    ctx.save();

    // 2. Tonalidade azul-celeste fria na atmosfera alpina
    ctx.fillStyle = `rgba(125, 211, 252, ${0.085 * this.snowAlpha})`;
    ctx.fillRect(0, 0, viewportW, viewportH);

    if (!cachedSnowSkySheen || cachedSnowSkySheen.width !== viewportW) {
      const c = document.createElement('canvas');
      c.width = viewportW;
      c.height = 170;
      const sCtx = c.getContext('2d');
      if (sCtx) {
        const skySheen = sCtx.createLinearGradient(0, 0, 0, 170);
        skySheen.addColorStop(0, 'rgba(224, 242, 254, 0.09)');
        skySheen.addColorStop(1, 'rgba(224, 242, 254, 0)');
        sCtx.fillStyle = skySheen;
        sCtx.fillRect(0, 0, viewportW, 170);
      }
      cachedSnowSkySheen = c;
    }
    ctx.globalAlpha = this.snowAlpha;
    ctx.drawImage(cachedSnowSkySheen, 0, 0);
    ctx.globalAlpha = 1;

    // 3. Flocos de neve em pixel art de vários tamanhos (2x2, 3x3 e cruz 5x5)
    ctx.imageSmoothingEnabled = false;
    for (let i = 0; i < this.snowflakes.length; i++) {
      const f = this.snowflakes[i];
      const sx = Math.round(f.x);
      const sy = Math.round(f.y);
      ctx.globalAlpha = this.snowAlpha * (f.size === 5 ? 0.92 : f.size === 3 ? 0.8 : 0.65);
      ctx.fillStyle = f.color;

      if (f.size === 5) {
        // Floco em cruz pixel-art 16-bits
        ctx.fillRect(sx - 2, sy, 5, 1);
        ctx.fillRect(sx, sy - 2, 1, 5);
        ctx.fillRect(sx - 1, sy - 1, 3, 3);
      } else {
        ctx.fillRect(sx, sy, f.size, f.size);
      }
    }

    ctx.restore();
  }

  private drawAnimatedCampfireFlames(
    ctx: CanvasRenderingContext2D,
    screenX: number,
    screenY: number,
    timeMs: number,
    phase: number
  ): void {
    const t = timeMs * 0.008 + phase;
    const flickA = Math.round(Math.sin(t) * 2);
    const flickB = Math.round(Math.cos(t * 1.4) * 2);

    // Chama vermelha externa (#ee5253)
    ctx.fillStyle = '#ee5253';
    ctx.fillRect(screenX + 10, screenY + 12 + flickA, 16, 12);
    ctx.fillRect(screenX + 13, screenY + 7 + flickB, 10, 8);

    // Chama laranja vibrante (#ff9f43)
    ctx.fillStyle = '#ff9f43';
    ctx.fillRect(screenX + 12, screenY + 13 + flickB, 12, 10);
    ctx.fillRect(screenX + 15, screenY + 9 + flickA, 6, 6);

    // Núcleo dourado quente
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(screenX + 15, screenY + 16, 6, 6);

    // Fumo subtil em pixel art a subir
    for (let s = 0; s < 3; s++) {
      const smokeCycle = ((timeMs * 0.0009 + phase * 0.3 + s * 0.33) % 1);
      const smX = Math.round(screenX + 15 + Math.sin(smokeCycle * 6 + s) * 4);
      const smY = Math.round(screenY + 4 - smokeCycle * 28);
      ctx.globalAlpha = (1 - smokeCycle) * 0.42;
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(smX, smY, 6 - Math.floor(smokeCycle * 2), 4);
    }
    ctx.globalAlpha = 1;
  }

  private initSnowflakes(): void {
    const sizes: (2 | 3 | 5)[] = [2, 2, 3, 3, 5];
    const colors = ['#ffffff', '#e0f2fe', '#f4f9fd'];
    for (let i = 0; i < 42; i++) {
      const size = sizes[i % sizes.length];
      this.snowflakes.push({
        x: ((i * 47 + 19) % 820) - 10,
        y: ((i * 29 + 7) % 470) - 10,
        vx: -22 - (i % 4) * 7, // vento suave diagonal da direita para a esquerda
        vy: size === 5 ? 42 : size === 3 ? 34 : 26,
        size,
        phase: i * 0.72,
        color: colors[i % colors.length],
      });
    }
  }

  // =========================================================================
  // SPRITES PIXEL-ART 16-BITS (CACHE OFFSCREEN @ 3x)
  // =========================================================================

  /**
   * Paredão Rochoso Gelado Sagrado do Fukuro (100x66 px internos -> 300x198 px).
   * Rocha azul-ardósia (#34495e, #5d6d7e), cascatas congeladas (#85c1e9, #ebf5fb), agarras coloridas e cume.
   */
  private buildSacredCliffSprite(): HTMLCanvasElement {
    const W = 100;
    const H = 66;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Silhueta principal do paredão em rocha azul-ardósia
    px(ctx, 4, 10, 92, 54, '#2c3e50');
    px(ctx, 6, 8, 88, 54, '#34495e');
    px(ctx, 10, 12, 80, 48, '#5d6d7e');

    // Faces sombreadas e estratos geológicos horizontais
    for (let y = 18; y < 58; y += 9) {
      px(ctx, 8, y, 84, 2, '#34495e');
      px(ctx, 12, y + 2, 76, 1, '#85929e');
    }

    // Neve acumulada no cume e patamares de madeira
    px(ctx, 4, 6, 92, 7, '#d6eaf8');
    px(ctx, 6, 4, 88, 5, '#ffffff');
    px(ctx, 18, 2, 64, 4, '#ffffff');
    // Plataforma de chegada em madeira no topo
    px(ctx, 26, 8, 48, 4, '#6d4c41');
    px(ctx, 27, 8, 46, 2, '#a97142');

    // Cascatas congeladas (#85c1e9, #ebf5fb) nos flancos esquerdo e direito
    const drawFrozenCascade = (cx: number) => {
      px(ctx, cx, 10, 10, 50, '#5dade2');
      px(ctx, cx + 1, 10, 8, 48, '#85c1e9');
      px(ctx, cx + 2, 11, 4, 44, '#ebf5fb');
      // Estalactites de gelo
      px(ctx, cx + 1, 58, 2, 5, '#ebf5fb');
      px(ctx, cx + 5, 57, 3, 6, '#85c1e9');
    };
    drawFrozenCascade(13);
    drawFrozenCascade(77);

    // 3 Rotas de agarras de escalada coloridas cravadas na pedra
    const holds: { x: number; y: number; color: string }[] = [
      // Rota esquerda
      { x: 32, y: 50, color: '#e74c3c' },
      { x: 35, y: 42, color: '#f1c40f' },
      { x: 31, y: 34, color: '#2ecc71' },
      { x: 36, y: 26, color: '#3498db' },
      { x: 33, y: 18, color: '#e74c3c' },
      // Rota central
      { x: 48, y: 52, color: '#f1c40f' },
      { x: 52, y: 44, color: '#e67e22' },
      { x: 47, y: 35, color: '#e74c3c' },
      { x: 51, y: 27, color: '#2ecc71' },
      { x: 49, y: 19, color: '#f1c40f' },
      // Rota direita
      { x: 64, y: 49, color: '#3498db' },
      { x: 67, y: 41, color: '#2ecc71' },
      { x: 63, y: 33, color: '#f1c40f' },
      { x: 66, y: 24, color: '#e74c3c' },
      { x: 64, y: 17, color: '#3498db' },
    ];
    for (const h of holds) {
      px(ctx, h.x, h.y, 4, 3, '#1e272e');
      px(ctx, h.x, h.y, 3, 2, h.color);
    }

    // Montes de neve na base do paredão
    px(ctx, 5, 58, 22, 6, '#d6eaf8');
    px(ctx, 73, 58, 22, 6, '#d6eaf8');
    px(ctx, 7, 57, 16, 3, '#ffffff');
    px(ctx, 76, 57, 16, 3, '#ffffff');

    return canvas;
  }

  private buildBaseCampFloorSprite(): HTMLCanvasElement {
    const W = 72;
    const H = 32;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Pátio de madeira e pedra compactada na base do penhasco
    px(ctx, 4, 2, 64, 28, '#475569');
    px(ctx, 6, 4, 60, 24, '#94a3b8');
    px(ctx, 10, 6, 52, 20, '#cbd5e1');
    // Tapete cerimonial Ainu central
    px(ctx, 24, 10, 24, 16, '#1e3a8a');
    px(ctx, 26, 12, 20, 12, '#3b82f6');
    px(ctx, 28, 14, 16, 8, '#f8fafc');
    px(ctx, 32, 16, 8, 4, '#ef4444');

    return canvas;
  }

  private buildStoneStepsSprite(): HTMLCanvasElement {
    const W = 48;
    const H = 16;
    const { canvas, ctx } = createPixelBuffer(W, H);

    for (let y = 1; y < 14; y += 5) {
      px(ctx, 3, y, 42, 4, '#334155');
      px(ctx, 4, y, 40, 3, '#64748b');
      px(ctx, 5, y, 38, 1, '#cbd5e1');
      // Toque de neve nas laterais dos degraus
      px(ctx, 3, y, 4, 2, '#ffffff');
      px(ctx, 41, y, 4, 2, '#ffffff');
    }

    return canvas;
  }

  private buildPorticoPostSprite(): HTMLCanvasElement {
    const W = 8;
    const H = 30;
    const { canvas, ctx } = createPixelBuffer(W, H);

    px(ctx, 1, 2, 6, 26, '#4e342e');
    px(ctx, 2, 2, 4, 26, '#7f5539');
    px(ctx, 2, 3, 2, 24, '#a68a64');
    // Neve na base do poste
    px(ctx, 0, 26, 8, 3, '#d6eaf8');
    px(ctx, 1, 25, 6, 2, '#ffffff');

    return canvas;
  }

  /**
   * Travessa superior do pórtico com emblema esculpido da coruja Cikap-Kamuy (Camada 3 Overhang).
   */
  private buildPorticoArchSprite(): HTMLCanvasElement {
    const W = 54;
    const H = 22;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Vigas principais esculpidas
    px(ctx, 1, 6, 52, 6, '#3e2723');
    px(ctx, 2, 7, 50, 4, '#7f5539');
    px(ctx, 4, 12, 46, 3, '#a68a64');

    // Camada de neve no topo da viga
    px(ctx, 2, 4, 50, 3, '#d6eaf8');
    px(ctx, 4, 3, 46, 2, '#ffffff');

    // Medalhão central da coruja Cikap-Kamuy (Fukuro)
    px(ctx, 20, 4, 14, 15, '#1e272e');
    px(ctx, 21, 5, 12, 13, '#d97706');
    px(ctx, 22, 6, 10, 11, '#4e342e');
    // Asas e rosto da coruja sagrada
    px(ctx, 23, 8, 3, 2, '#fef08a');
    px(ctx, 28, 8, 3, 2, '#fef08a');
    px(ctx, 26, 10, 2, 2, '#f59e0b');
    px(ctx, 23, 12, 8, 3, '#d7ccc8');

    return canvas;
  }

  /**
   * Paredes e porta da cabana tradicional Ainu Chise (58x36 px internos -> 174x108 px).
   */
  private buildChiseBaseSprite(): HTMLCanvasElement {
    const W = 58;
    const H = 36;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Paredes de colmo/palha espessa (#a68a64, #7f5539)
    px(ctx, 4, 4, 50, 29, '#5d4037');
    px(ctx, 6, 5, 46, 27, '#7f5539');
    px(ctx, 8, 6, 42, 24, '#a68a64');

    // Textura vertical dos feixes de colmo
    for (let x = 9; x < 49; x += 4) {
      px(ctx, x, 7, 1, 22, '#7f5539');
    }

    // Porta em arco de madeira com luz quente de lareira interior
    px(ctx, 22, 13, 14, 20, '#3e2723');
    px(ctx, 24, 15, 10, 18, '#ff9f43');
    px(ctx, 25, 16, 8, 16, '#fef08a');
    // Cortina tradicional parcial
    px(ctx, 24, 15, 10, 5, '#1e3a8a');

    // Janela lateral esquerda com treliça
    px(ctx, 11, 14, 7, 7, '#3e2723');
    px(ctx, 12, 15, 5, 5, '#fde68a');
    px(ctx, 14, 15, 1, 5, '#5d4037');

    // Bancos de neve branca irregular na base (#ffffff, #d6eaf8)
    px(ctx, 2, 29, 18, 5, '#d6eaf8');
    px(ctx, 38, 29, 18, 5, '#d6eaf8');
    px(ctx, 4, 28, 14, 3, '#ffffff');
    px(ctx, 40, 28, 14, 3, '#ffffff');

    return canvas;
  }

  /**
   * Telhado alto escalonado de palha e neve das cabanas Chise (66x36 px internos -> Camada 3 Overhang).
   */
  private buildChiseRoofSprite(): HTMLCanvasElement {
    const W = 66;
    const H = 36;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // 3 Patamares escalonados característicos da arquitetura Chise Ainu
    for (let row = 0; row < 26; row++) {
      const shrink = Math.round((1 - row / 25) * 20);
      const y = 7 + row;
      const w = W - 4 - shrink * 2;
      const x = 2 + shrink;
      const isStep = row === 8 || row === 17;
      px(ctx, x, y, w, 1, isStep ? '#5d4037' : '#7f5539');
      px(ctx, x + 2, y, Math.max(0, w - 4), 1, row % 2 === 0 ? '#a68a64' : '#8d6e63');
    }

    // Camadas irregulares de neve espessa sobre os degraus de palha (#ffffff, #d6eaf8)
    px(ctx, 21, 5, 24, 5, '#d6eaf8');
    px(ctx, 23, 4, 20, 4, '#ffffff');
    px(ctx, 12, 13, 42, 4, '#d6eaf8');
    px(ctx, 15, 12, 34, 3, '#ffffff');
    px(ctx, 5, 22, 56, 5, '#d6eaf8');
    px(ctx, 8, 21, 48, 3, '#ffffff');
    px(ctx, 2, 30, 62, 4, '#d6eaf8');
    px(ctx, 4, 29, 58, 2, '#ffffff');

    // Abertura de chaminé (smoke vent) no cume
    px(ctx, 29, 3, 8, 3, '#1e272e');

    return canvas;
  }

  private buildCampfireBaseSprite(): HTMLCanvasElement {
    const W = 12;
    const H = 12;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Anel de pedras e troncos empilhados
    px(ctx, 1, 7, 10, 4, '#475569');
    px(ctx, 2, 6, 8, 4, '#64748b');
    px(ctx, 2, 7, 8, 2, '#5d4037');
    px(ctx, 3, 6, 6, 2, '#7f5539');

    return canvas;
  }

  /**
   * Estátua de madeira esculpida de coruja com cachecol vermelho (12x18 px internos -> 36x54 px).
   */
  private buildOwlStatueSprite(): HTMLCanvasElement {
    const W = 12;
    const H = 18;
    const { canvas, ctx } = createPixelBuffer(W, H);

    px(ctx, 2, 14, 8, 3, '#475569'); // base pedra
    px(ctx, 3, 4, 6, 11, '#5d4037'); // corpo madeira esculpida
    px(ctx, 4, 5, 4, 9, '#8d6e63');
    // Penachos de orelhas
    px(ctx, 2, 2, 2, 3, '#5d4037');
    px(ctx, 8, 2, 2, 3, '#5d4037');
    // Olhos dourados e bico
    px(ctx, 4, 5, 1, 1, '#fef08a');
    px(ctx, 7, 5, 1, 1, '#fef08a');
    px(ctx, 5, 6, 2, 1, '#f59e0b');
    // Cachecol vermelho vibrante e ponta caída
    px(ctx, 3, 8, 6, 2, '#dc2626');
    px(ctx, 7, 10, 2, 3, '#ef4444');
    // Neve no topo da cabeça
    px(ctx, 4, 3, 4, 1, '#ffffff');

    return canvas;
  }

  /**
   * Lanterna de gelo translúcida (12x18 px internos -> 36x54 px).
   */
  private buildIceLanternSprite(): HTMLCanvasElement {
    const W = 12;
    const H = 18;
    const { canvas, ctx } = createPixelBuffer(W, H);

    px(ctx, 2, 14, 8, 3, '#475569');
    px(ctx, 3, 5, 6, 9, '#5dade2');
    px(ctx, 4, 6, 4, 7, '#bae6fd');
    px(ctx, 5, 7, 2, 4, '#ffffff'); // núcleo brilhante
    px(ctx, 2, 3, 8, 3, '#85c1e9');
    px(ctx, 3, 2, 6, 2, '#ebf5fb');

    return canvas;
  }

  /**
   * Kit de acampamento base com cordas enroladas e picaretas de gelo (14x14 px internos).
   */
  private buildClimbingGearSprite(): HTMLCanvasElement {
    const W = 14;
    const H = 14;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Bobina de corda de escalada
    px(ctx, 2, 7, 6, 5, '#7f5539');
    px(ctx, 3, 8, 4, 3, '#d4a373');
    px(ctx, 4, 9, 2, 1, '#4e342e');

    // Picareta de gelo apoiada
    px(ctx, 9, 3, 2, 9, '#6d4c41');
    px(ctx, 7, 2, 6, 2, '#94a3b8');
    px(ctx, 11, 2, 2, 2, '#e0f2fe');

    return canvas;
  }

  /**
   * Tabuleiro de tábuas de madeira para ponte suspensa (64x48 px internos).
   */
  private buildBridgeDeckSprite(): HTMLCanvasElement {
    const W = 64;
    const H = 48;
    const { canvas, ctx } = createPixelBuffer(W, H);

    px(ctx, 6, 0, W - 12, H, '#4e342e');
    for (let y = 1; y < H - 1; y += 4) {
      px(ctx, 8, y, W - 16, 3, '#8d5524');
      px(ctx, 9, y, W - 18, 1, '#a97142');
      // Gelo fino acumulado nas extremidades das tábuas
      px(ctx, 8, y, 4, 2, '#d6eaf8');
      px(ctx, W - 12, y, 4, 2, '#d6eaf8');
    }

    return canvas;
  }

  /**
   * Postes com gelo acumulado e cordas laterais grossas da ponte suspensa (8x48 px internos).
   */
  private buildBridgeSideRailSprite(): HTMLCanvasElement {
    const W = 8;
    const H = 48;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Corda grossa lateral
    px(ctx, 3, 4, 2, H - 8, '#a97142');
    px(ctx, 3, 4, 1, H - 8, '#d4a373');

    // Postes de madeira nos extremos com capuz de gelo/neve
    for (const py of [1, H - 9]) {
      px(ctx, 1, py, 6, 8, '#4e342e');
      px(ctx, 2, py + 1, 4, 6, '#7f5539');
      px(ctx, 1, py, 6, 2, '#ffffff');
    }

    return canvas;
  }

  /**
   * 3 Variações de altura de pinheiros perenes cobertos de neve (#145a32, #1e8449, #f4f9fd, #aed6f1).
   */
  private buildSnowPineSprite(variant: 0 | 1 | 2): HTMLCanvasElement {
    const W = 20;
    const H = variant === 0 ? 32 : variant === 1 ? 40 : 48; // 96px, 120px, 144px @ 3x
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Tronco inferior marrom
    const trunkTop = H - 8;
    px(ctx, 8, trunkTop, 4, 7, '#4e342e');
    px(ctx, 9, trunkTop, 2, 7, '#7f5539');

    const tiers = variant === 0 ? 3 : variant === 1 ? 4 : 5;
    const tierStep = Math.floor((trunkTop - 4) / tiers);

    for (let t = 0; t < tiers; t++) {
      const progress = t / (tiers - 1 || 1);
      const halfW = Math.round(3 + progress * 6);
      const topY = 3 + t * tierStep;
      const tierH = tierStep + 4;

      for (let row = 0; row < tierH; row++) {
        const rw = Math.max(2, Math.round((row / tierH) * halfW * 2));
        const rx = Math.round(10 - rw * 0.5);
        const ry = topY + row;
        if (ry >= trunkTop + 1) break;

        // Folhagem verde-pinho (#145a32, #1e8449)
        px(ctx, rx, ry, rw, 1, row > tierH - 3 ? '#145a32' : '#1e8449');

        // Copas pesadas de neve branca (#f4f9fd) com sombra azulada (#aed6f1)
        if (row < Math.ceil(tierH * 0.5)) {
          px(ctx, rx, ry, rw, 1, '#aed6f1');
          px(ctx, rx + 1, ry, Math.max(1, rw - 2), 1, '#f4f9fd');
        }
      }
    }

    return canvas;
  }

  /**
   * Fonte Termal (Onsen) rodeada de pedras nevadas e bica de bambu (42x28 px internos -> 126x84 px).
   */
  private buildOnsenPoolSprite(): HTMLCanvasElement {
    const W = 42;
    const H = 28;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Anel externo de rochas vulcânicas/alpinas
    px(ctx, 2, 5, 38, 20, '#334155');
    px(ctx, 4, 4, 34, 20, '#475569');
    px(ctx, 6, 6, 30, 16, '#64748b');

    // Água termal azul-turquesa aquecida
    px(ctx, 8, 8, 26, 12, '#0284c7');
    px(ctx, 9, 9, 24, 10, '#00b4d8');
    px(ctx, 11, 10, 20, 7, '#48cae4');
    px(ctx, 13, 11, 14, 3, '#90e0ef');

    // Bica de bambu com água a escorrer na margem norte
    px(ctx, 18, 2, 6, 4, '#365314');
    px(ctx, 19, 3, 4, 3, '#65a30d');
    px(ctx, 20, 6, 2, 4, '#caf0f8');

    // Capas de neve fofa nas pedras ao redor
    px(ctx, 3, 4, 9, 3, '#d6eaf8');
    px(ctx, 4, 3, 7, 2, '#ffffff');
    px(ctx, 29, 5, 10, 3, '#d6eaf8');
    px(ctx, 30, 4, 8, 2, '#ffffff');
    px(ctx, 6, 21, 12, 3, '#d6eaf8');
    px(ctx, 24, 21, 11, 3, '#ffffff');

    return canvas;
  }

  /**
   * Cascata Congelada da encosta oeste (32x42 px internos -> 96x126 px).
   */
  private buildFrozenWaterfallSprite(): HTMLCanvasElement {
    const W = 32;
    const H = 42;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Parede rochosa azul-ardósia
    px(ctx, 2, 4, 28, 34, '#2c3e50');
    px(ctx, 3, 3, 26, 34, '#34495e');
    px(ctx, 5, 5, 22, 30, '#5d6d7e');

    // Neve no topo do penhasco
    px(ctx, 2, 2, 28, 5, '#d6eaf8');
    px(ctx, 4, 1, 24, 3, '#ffffff');

    // Fluxo principal congelado (#5dade2, #90e0ef, #ebf5fb)
    px(ctx, 8, 6, 16, 31, '#0284c7');
    px(ctx, 9, 6, 14, 30, '#38bdf8');
    px(ctx, 11, 7, 10, 28, '#90e0ef');
    px(ctx, 13, 8, 5, 26, '#ebf5fb');

    // Estalactites de gelo pendentes
    px(ctx, 9, 34, 2, 5, '#ebf5fb');
    px(ctx, 14, 35, 3, 5, '#90e0ef');
    px(ctx, 20, 34, 2, 5, '#ebf5fb');

    // Bacia de gelo e névoa na base
    px(ctx, 4, 36, 24, 5, '#bae6fd');
    px(ctx, 6, 37, 20, 3, '#ffffff');

    return canvas;
  }

  /**
   * Tabuleiro translúcido de gelo azul cristalino para a ponte da Yuki-onna (32x36 px internos).
   */
  private buildIceBridgeDeckSprite(): HTMLCanvasElement {
    const W = 32;
    const H = 36;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Base translúcida de gelo profundo
    px(ctx, 2, 0, W - 4, H, '#0284c7');
    px(ctx, 3, 0, W - 6, H, '#00b4d8');
    px(ctx, 5, 1, W - 10, H - 2, '#48cae4');

    // Blocos cristalinos esculpidos com junções brilhantes
    for (let y = 1; y < H - 1; y += 6) {
      px(ctx, 4, y, W - 8, 4, '#90e0ef');
      px(ctx, 6, y + 1, W - 12, 2, '#caf0f8');
      // Borda nevada nos cantos
      px(ctx, 3, y, 2, 3, '#ffffff');
      px(ctx, W - 5, y, 2, 3, '#ffffff');
    }

    return canvas;
  }

  /**
   * Parapeito cristalino da ponte de gelo azul translúcido (6x36 px internos).
   */
  private buildIceBridgeRailSprite(): HTMLCanvasElement {
    const W = 6;
    const H = 36;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Barra de cristal suspensa
    px(ctx, 2, 2, 2, H - 4, '#00b4d8');
    px(ctx, 2, 2, 1, H - 4, '#caf0f8');

    // Pilares de cristal de gelo nas extremidades e centro
    for (const py of [0, Math.floor(H / 2) - 3, H - 7]) {
      px(ctx, 1, py, 4, 7, '#0284c7');
      px(ctx, 1, py + 1, 3, 5, '#90e0ef');
      px(ctx, 2, py, 2, 2, '#ffffff');
    }

    return canvas;
  }

  /**
   * Pequeno macaco-da-neve (Nihonzaru) com toalhinha branca na cabeça relaxando no Onsen leste.
   */
  private drawNihonzaruBather(
    ctx: CanvasRenderingContext2D,
    centerX: number,
    centerY: number,
    timeMs: number,
    phase: number
  ): void {
    const bob = Math.round(Math.sin(timeMs * 0.004 + phase) * 1.5);
    const x = Math.round(centerX - 8);
    const y = Math.round(centerY - 8 + bob);

    // Anel de ondulação da água ao redor dos ombros
    ctx.fillStyle = '#caf0f8';
    ctx.fillRect(x + 1, y + 12, 14, 2);

    // Ombros fofos submersos
    ctx.fillStyle = '#334155';
    ctx.fillRect(x + 2, y + 9, 12, 4);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(x + 3, y + 10, 10, 3);

    // Orelhinhas rosadas
    ctx.fillStyle = '#fca5a5';
    ctx.fillRect(x + 2, y + 5, 2, 3);
    ctx.fillRect(x + 12, y + 5, 2, 3);

    // Cabeça fofa + rosto rosado relaxado
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x + 4, y + 3, 8, 8);
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(x + 5, y + 4, 6, 6);
    ctx.fillStyle = '#fecaca';
    ctx.fillRect(x + 5, y + 5, 6, 4);
    // Olhos fechados de prazer
    ctx.fillStyle = '#475569';
    ctx.fillRect(x + 6, y + 7, 2, 1);
    ctx.fillRect(x + 9, y + 7, 2, 1);

    // Toalha branca dobrada na cabeça
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(x + 5, y + 1, 6, 3);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + 5, y + 1, 6, 2);
  }
}
