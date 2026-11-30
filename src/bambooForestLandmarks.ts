/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BiomeZone, Camera } from './types';
import { EntityHitbox, RenderPipeline, YSortableEntity } from './renderPipeline';
import {
  BAMBOO_REPAIRABLE_FENCE_TILE,
  BAMBOO_KODAMA_CIRCLE_TILE,
  BAMBOO_TEA_TABLE_TILE,
} from './questsBambooForest';

export interface BambooQuestWorldStates {
  isWoodcutterFenceRepaired?: boolean;
  isKodamaBrothersSaved?: boolean;
  isTeaMasterComplete?: boolean;
}

export interface BambooColliderBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface BambooGrovePlacement {
  id: string;
  variant: 0 | 1 | 2; // 0 = 2 tiles (96px), 1 = 2.5 tiles (120px), 2 = 3 tiles (144px)
  x: number;
  sortY: number;
  phase: number;
}

export interface BambooLanternPlacement {
  id: string;
  x: number;
  sortY: number;
  phase: number;
}

export interface BambooSignpostPlacement {
  id: string;
  x: number;
  sortY: number;
  arrowDir: 'nw' | 'left';
}

interface FloatingBambooLeaf {
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
  color: string;
  size: number;
}

const PIXEL_SCALE = 3; // 16px internal pixel grid = 48px world tile size
const renderBambooBeamCache: { map?: Map<string, HTMLCanvasElement> } = {};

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
 * Identidade visual pixel-art 16-bits da Floresta de Bambu (FLORESTA_BAMBU, quadrante Noroeste):
 * - Dojo de Ténis de Mesa do Tengu em (16, 12) com varanda engawa, shoji iluminado (#fff3cd) e telhado kawara (#2c3e50)
 *   dividido entre Camada 2 (base/paredes) e Camada 3 (beiral Overhang com transparência automática 0.72)
 * - Pátio cerimonial e Mesa de Ténis de Mesa (#1e6091) com raquetes e rede
 * - Canaviais altos em 3 alturas (2 a 3 tiles) com Y-Sorting na raiz e balanço suave
 * - Laguinho Zen com fonte Shishi-odoshi animada (enchimento, batida e respingos)
 * - Lanternas de pedra com musgo (#558b2f) e placas rústicas de cruzamento com ícone de raquete
 * - Atmosfera esmeralda, feixes de sol Komorebi (rgba(255, 250, 210, 0.07)) e folhas de bambu na Camada 4
 */
export class BambooForestLandmarksManager {
  private readonly tileSize = 48;

  // Dojo centrado no tile (16, 12) sobre a península noroeste expandida
  public readonly dojoCenterX = 16 * 48 + 24; // 792
  public readonly dojoBaseY = 14 * 48 + 6;    // 678
  private readonly dojoBaseW = 96 * PIXEL_SCALE; // 288px (6 tiles)
  private readonly dojoBaseH = 68 * PIXEL_SCALE; // 204px
  private readonly dojoOverhangW = 108 * PIXEL_SCALE; // 324px
  private readonly dojoOverhangH = 40 * PIXEL_SCALE; // 120px
  private readonly dojoOverhangX: number;
  private readonly dojoOverhangY: number;

  // Pátio Cerimonial e Mesa de Ténis de Mesa em frente ao Dojo (tiles 14-18, y: 14-17)
  private readonly patioX = 13 * 48 + 24;
  private readonly patioY = 14 * 48 + 6;
  private readonly tableX = 15 * 48 + 28;
  private readonly tableSortY = 16 * 48 + 6;

  // Laguinho Zen & Fonte Shishi-odoshi ao lado do Dojo (tiles 19-21, y: 12-14)
  private readonly zenPondX = 19 * 48 + 12;
  private readonly zenPondY = 12 * 48 + 16;
  private readonly shishiX = 19 * 48 + 22;
  private readonly shishiSortY = 13 * 48 + 14;

  // Sprites offscreen 16-bits em cache
  private dojoBaseSprite: HTMLCanvasElement;
  private dojoOverhangSprite: HTMLCanvasElement;
  private patioSprite: HTMLCanvasElement;
  private tableTennisSprite: HTMLCanvasElement;
  private zenPondSprite: HTMLCanvasElement;
  private shishiFrameSprite: HTMLCanvasElement;
  private mossLanternSprite: HTMLCanvasElement;
  private signpostNwSprite: HTMLCanvasElement;
  private signpostLeftSprite: HTMLCanvasElement;
  private woodcutterStumpAxeSprite: HTMLCanvasElement;
  private brokenFenceSprite: HTMLCanvasElement;
  private repairedFenceSprite: HTMLCanvasElement;
  private ancientRuneStoneSprite: HTMLCanvasElement;
  private miniKodamaSprite: HTMLCanvasElement;
  private teaTableSprite: HTMLCanvasElement;
  private bambooSprites: [HTMLCanvasElement, HTMLCanvasElement, HTMLCanvasElement];

  private readonly groves: BambooGrovePlacement[] = [];
  private readonly lanterns: BambooLanternPlacement[] = [];
  private readonly signposts: BambooSignpostPlacement[] = [];
  private readonly hitboxes: BambooColliderBox[] = [];

  // Estado da atmosfera Komorebi na Camada 4
  private atmosphereAlpha = 0;
  private readonly komorebiLeaves: FloatingBambooLeaf[] = [];

  constructor() {
    this.dojoOverhangX = Math.round(this.dojoCenterX - this.dojoOverhangW * 0.5);
    this.dojoOverhangY = Math.round(this.dojoBaseY - this.dojoBaseH - 36);

    this.dojoBaseSprite = this.buildDojoBaseSprite();
    this.dojoOverhangSprite = this.buildDojoOverhangSprite();
    this.patioSprite = this.buildCeremonialPatioSprite();
    this.tableTennisSprite = this.buildTableTennisSprite();
    this.zenPondSprite = this.buildZenPondSprite();
    this.shishiFrameSprite = this.buildShishiBaseSprite();
    this.mossLanternSprite = this.buildMossLanternSprite();
    this.signpostNwSprite = this.buildSignpostSprite('nw');
    this.signpostLeftSprite = this.buildSignpostSprite('left');
    this.woodcutterStumpAxeSprite = this.buildWoodcutterStumpAxeSprite();
    this.brokenFenceSprite = this.buildBambooFenceSprite(false);
    this.repairedFenceSprite = this.buildBambooFenceSprite(true);
    this.ancientRuneStoneSprite = this.buildAncientRuneStoneSprite();
    this.miniKodamaSprite = this.buildMiniKodamaSprite();
    this.teaTableSprite = this.buildTeaTableSprite();
    this.bambooSprites = [
      this.buildBambooGroveSprite(0),
      this.buildBambooGroveSprite(1),
      this.buildBambooGroveSprite(2),
    ];

    this.initKomorebiLeaves();
  }

  /**
   * Popula os agrupamentos densos de bambu, lanternas com musgo e placas de cruzamento
   * respeitando estritamente caminhos, arena do Tengu (22, 22), Dojo (16, 12) e laguinho Zen.
   */
  public populateFromWorld(
    cols: number,
    rows: number,
    isWalkableGroundTile: (gx: number, gy: number) => boolean,
    isRoadTile: (gx: number, gy: number) => boolean
  ): void {
    this.groves.length = 0;
    this.lanterns.length = 0;
    this.signposts.length = 0;

    // 1. Placas rústicas em cruzamentos estratégicos (apontando para o Dojo)
    const candidateSigns: { gx: number; gy: number; dir: 'nw' | 'left' }[] = [
      { gx: 39, gy: 30, dir: 'nw' },   // Entrada leste da Floresta vindo da ponte do Hub
      { gx: 23, gy: 20, dir: 'nw' },   // Encruzilhada ao lado do campeão Tengu (22, 22)
      { gx: 20, gy: 18, dir: 'left' }, // Aproximação da escadaria do Dojo
    ];
    for (let i = 0; i < candidateSigns.length; i++) {
      const s = candidateSigns[i];
      if (isWalkableGroundTile(s.gx, s.gy) && !isRoadTile(s.gx, s.gy)) {
        this.signposts.push({
          id: `bamboo_sign_${i}`,
          x: s.gx * this.tileSize + 3,
          sortY: s.gy * this.tileSize + 44,
          arrowDir: s.dir,
        });
      }
    }

    // 2. Lanternas de pedra com musgo (#558b2f) guiando ao longo da avenida principal até o Dojo
    const candidateLanterns: { gx: number; gy: number }[] = [
      { gx: 42, gy: 32 },
      { gx: 37, gy: 33 },
      { gx: 33, gy: 26 },
      { gx: 28, gy: 27 },
      { gx: 24, gy: 24 },
      { gx: 19, gy: 22 },
      { gx: 18, gy: 18 },
      { gx: 14, gy: 17 },
      { gx: 13, gy: 15 },
      { gx: 19, gy: 15 },
    ];
    for (let i = 0; i < candidateLanterns.length; i++) {
      const l = candidateLanterns[i];
      if (isWalkableGroundTile(l.gx, l.gy) && !isRoadTile(l.gx, l.gy)) {
        this.lanterns.push({
          id: `bamboo_lantern_${i}`,
          x: l.gx * this.tileSize + 6,
          sortY: l.gy * this.tileSize + 44,
          phase: i * 0.95,
        });
      }
    }

    // 3. Agrupamentos densos de canaviais (3 alturas: 2 a 3 tiles) nas margens dos caminhos e bordas
    const occupiedKey = new Set<string>();
    for (const s of this.signposts) {
      occupiedKey.add(`${Math.floor((s.x + 20) / 48)},${Math.floor((s.sortY - 10) / 48)}`);
    }
    for (const l of this.lanterns) {
      occupiedKey.add(`${Math.floor((l.x + 18) / 48)},${Math.floor((l.sortY - 10) / 48)}`);
    }

    const maxR = Math.min(rows - 2, 44);
    const maxC = Math.min(cols - 2, 44);

    for (let r = 6; r <= maxR; r++) {
      for (let c = 6; c <= maxC; c++) {
        // Nunca obstruir o Dojo, pátio frontal, laguinho Zen, Tengu (22, 22), Kenta (24, 26), Sora (10, 18) ou Mestre Hoshi (28, 34)
        if (c >= 12 && c <= 22 && r >= 9 && r <= 17) continue;
        if (Math.abs(c - 22) <= 2 && Math.abs(r - 22) <= 2) continue;
        if (Math.abs(c - 24) <= 2 && Math.abs(r - 26) <= 1) continue;
        if (Math.hypot(c - BAMBOO_KODAMA_CIRCLE_TILE.centerTileX, r - BAMBOO_KODAMA_CIRCLE_TILE.centerTileY) <= 2.4) continue;
        if (Math.abs(c - 28.5) <= 2 && Math.abs(r - 34) <= 1.5) continue;
        if (occupiedKey.has(`${c},${r}`)) continue;
        if (!isWalkableGroundTile(c, r) || isRoadTile(c, r)) continue;

        // Evitar spawn imediato na fronteira superior/inferior se estiver em areia/água ao redor
        let adjacentRoad = false;
        let adjacentWater = false;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (dr === 0 && dc === 0) continue;
            const nc = c + dc;
            const nr = r + dr;
            if (nc < 0 || nr < 0 || nc >= cols || nr >= rows) continue;
            if (isRoadTile(nc, nr)) adjacentRoad = true;
            if (!isWalkableGroundTile(nc, nr)) adjacentWater = true;
          }
        }
        if (adjacentWater) continue;

        const h1 = seededHash(r, c);
        const cluster =
          (Math.sin(r * 0.31 + c * 0.17) + Math.cos(c * 0.27 - r * 0.21)) * 0.25 + 0.5;
        const isBorderBand = c <= 12 || r <= 10 || c >= 40 || r >= 38;

        // Margens de estrada recebem filas naturais sem invadir o leito da via; bordas e bosques ficam densos
        let spawn = false;
        if (adjacentRoad) {
          spawn = h1 < 0.34;
        } else if (isBorderBand) {
          spawn = h1 < 0.46 && cluster > 0.32;
        } else if (cluster >= 0.48) {
          spawn = h1 < 0.42;
        } else if (cluster >= 0.38) {
          spawn = h1 < 0.18;
        }

        if (!spawn) continue;

        const variantSeed = seededHash(c * 3 + 7, r * 5 + 11);
        const variant: 0 | 1 | 2 = variantSeed < 0.34 ? 0 : variantSeed < 0.68 ? 1 : 2;
        const jitterX = Math.round((seededHash(r + 19, c + 3) - 0.5) * 10);
        const jitterY = Math.round((seededHash(c + 23, r + 9) - 0.5) * 6);

        this.groves.push({
          id: `bamboo_grove_${r}_${c}`,
          variant,
          x: c * this.tileSize + jitterX,
          sortY: r * this.tileSize + this.tileSize - 4 + jitterY,
          phase: seededHash(r * 11, c * 13) * Math.PI * 2,
        });
      }
    }

    // Garante emolduramento exuberante atrás e nas laterais do Dojo sem tocar na estrada ou laguinho
    const dojoFrameCoords: { gx: number; gy: number; v: 0 | 1 | 2 }[] = [
      { gx: 12, gy: 11, v: 2 },
      { gx: 12, gy: 13, v: 1 },
      { gx: 12, gy: 15, v: 2 },
      { gx: 13, gy: 9, v: 2 },
      { gx: 15, gy: 9, v: 2 },
      { gx: 17, gy: 9, v: 2 },
      { gx: 19, gy: 9, v: 1 },
      { gx: 22, gy: 12, v: 2 },
      { gx: 22, gy: 14, v: 1 },
    ];
    for (const df of dojoFrameCoords) {
      if (isWalkableGroundTile(df.gx, df.gy) && !isRoadTile(df.gx, df.gy)) {
        this.groves.push({
          id: `bamboo_frame_${df.gx}_${df.gy}`,
          variant: df.v,
          x: df.gx * this.tileSize,
          sortY: df.gy * this.tileSize + this.tileSize - 4,
          phase: (df.gx * 0.7 + df.gy * 1.3) % (Math.PI * 2),
        });
      }
    }

    this.buildHitboxes();
  }

  private buildHitboxes(): void {
    this.hitboxes.length = 0;

    // 1. Base sólida do Dojo do Tengu (deixa escadaria e zona atrás do telhado caminháveis)
    const dojoX = Math.round(this.dojoCenterX - this.dojoBaseW * 0.5);
    const dojoTopY = this.dojoBaseY - this.dojoBaseH;
    this.hitboxes.push({
      x: dojoX + 20,
      y: dojoTopY + this.dojoBaseH - 64,
      width: this.dojoBaseW - 40,
      height: 54,
    });

    // 2. Mesa de Ténis de Mesa no pátio cerimonial
    const tableW = this.tableTennisSprite.width * PIXEL_SCALE;
    const tableH = this.tableTennisSprite.height * PIXEL_SCALE;
    this.hitboxes.push({
      x: this.tableX + 8,
      y: this.tableSortY - 22,
      width: tableW - 16,
      height: 20,
    });

    // 3. Laguinho Zen (impede pisar dentro da água ornamental) + Shishi-odoshi
    this.hitboxes.push({
      x: this.zenPondX + 12,
      y: this.zenPondY + 12,
      width: this.zenPondSprite.width * PIXEL_SCALE - 24,
      height: this.zenPondSprite.height * PIXEL_SCALE - 24,
    });
    this.hitboxes.push({
      x: this.shishiX + 6,
      y: this.shishiSortY - 14,
      width: 30,
      height: 14,
    });

    // 4. Bases das lanternas com musgo e placas rústicas
    for (const l of this.lanterns) {
      this.hitboxes.push({
        x: l.x + 8,
        y: l.sortY - 12,
        width: 20,
        height: 12,
      });
    }
    for (const s of this.signposts) {
      this.hitboxes.push({
        x: s.x + 12,
        y: s.sortY - 10,
        width: 18,
        height: 10,
      });
    }

    // 5. Raízes inferiores dos canaviais (permitindo caminhar livremente por trás das hastes altas)
    for (const g of this.groves) {
      this.hitboxes.push({
        x: g.x + 12,
        y: g.sortY - 12,
        width: 24,
        height: 12,
      });
    }

    // 6. Tronco com machado e cerca reparável ao lado do Lenhador Kenta (tiles 23,26 e 25,26)
    const stumpX = BAMBOO_REPAIRABLE_FENCE_TILE.stumpTileX * this.tileSize + 6;
    const stumpSortY = BAMBOO_REPAIRABLE_FENCE_TILE.stumpTileY * this.tileSize + 40;
    this.hitboxes.push({
      x: stumpX + 6,
      y: stumpSortY - 14,
      width: 26,
      height: 14,
    });
    const fenceX = BAMBOO_REPAIRABLE_FENCE_TILE.fenceTileX * this.tileSize;
    const fenceSortY = BAMBOO_REPAIRABLE_FENCE_TILE.fenceTileY * this.tileSize + 42;
    this.hitboxes.push({
      x: fenceX + 4,
      y: fenceSortY - 14,
      width: 68,
      height: 14,
    });

    // 7. Pedras rúnicas do círculo antigo de Kodama Sora (4 marcos ao redor de 10, 18)
    const circleCx = BAMBOO_KODAMA_CIRCLE_TILE.centerTileX * this.tileSize + 24;
    const circleCy = BAMBOO_KODAMA_CIRCLE_TILE.centerTileY * this.tileSize + 24;
    const stoneOffsets = [
      { dx: -70, dy: -46 },
      { dx: 70, dy: -46 },
      { dx: -74, dy: 44 },
      { dx: 74, dy: 44 },
    ];
    for (const st of stoneOffsets) {
      this.hitboxes.push({
        x: circleCx + st.dx - 12,
        y: circleCy + st.dy - 12,
        width: 24,
        height: 14,
      });
    }

    // 8. Mesa de chá tradicional de Mestre Hoshi (tile 29, 34)
    const teaX = BAMBOO_TEA_TABLE_TILE.tableTileX * this.tileSize;
    const teaSortY = BAMBOO_TEA_TABLE_TILE.tableTileY * this.tileSize + 42;
    this.hitboxes.push({
      x: teaX + 6,
      y: teaSortY - 18,
      width: 48,
      height: 16,
    });
  }

  public getCollisionHitboxes(): readonly BambooColliderBox[] {
    return this.hitboxes;
  }

  /**
   * Camada 1: Desenha no chão o Pátio Cerimonial em frente ao Dojo e o Laguinho Zen com ondas suaves.
   */
  public renderGroundFeatures(
    ctx: CanvasRenderingContext2D,
    camera: Camera,
    timeMs: number
  ): void {
    // 1a. Pátio Cerimonial do Dojo
    const patioW = this.patioSprite.width * PIXEL_SCALE;
    const patioH = this.patioSprite.height * PIXEL_SCALE;
    const pxDraw = Math.round(this.patioX - camera.x);
    const pyDraw = Math.round(this.patioY - camera.y);
    if (pxDraw + patioW >= -48 && pxDraw <= 848 && pyDraw + patioH >= -48 && pyDraw <= 498) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(this.patioSprite, pxDraw, pyDraw, patioW, patioH);
      ctx.restore();
    }

    // 1b. Laguinho Zen ao lado do Dojo
    const pondW = this.zenPondSprite.width * PIXEL_SCALE;
    const pondH = this.zenPondSprite.height * PIXEL_SCALE;
    const zx = Math.round(this.zenPondX - camera.x);
    const zy = Math.round(this.zenPondY - camera.y);
    if (zx + pondW >= -48 && zx <= 848 && zy + pondH >= -48 && zy <= 498) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(this.zenPondSprite, zx, zy, pondW, pondH);

      // Ondulação animada na água gerada pelo gotejar do Shishi-odoshi
      const cycle = ((timeMs * 0.001) % 4.2) / 4.2;
      if (cycle > 0.65 && cycle < 0.96) {
        const rippleP = (cycle - 0.65) / 0.31;
        const rRx = 6 + rippleP * 22;
        const rRy = 3 + rippleP * 9;
        ctx.strokeStyle = `rgba(224, 242, 254, ${(1 - rippleP) * 0.65})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(zx + 36, zy + 46, rRx, rRy, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 1c. Círculo rúnico no chão sob Kodama Sora (tile 10, 18)
    const circleWorldX = BAMBOO_KODAMA_CIRCLE_TILE.centerTileX * this.tileSize + 24;
    const circleWorldY = BAMBOO_KODAMA_CIRCLE_TILE.centerTileY * this.tileSize + 24;
    const cxDraw = Math.round(circleWorldX - camera.x);
    const cyDraw = Math.round(circleWorldY - camera.y);
    if (cxDraw >= -120 && cxDraw <= 920 && cyDraw >= -120 && cyDraw <= 570) {
      const pulse = 0.4 + Math.sin(timeMs * 0.003) * 0.2;
      ctx.save();
      ctx.fillStyle = 'rgba(82, 183, 136, 0.18)';
      ctx.beginPath();
      ctx.ellipse(cxDraw, cyDraw + 8, 72, 46, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = `rgba(0, 245, 212, ${pulse})`;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.ellipse(cxDraw, cyDraw + 8, 56, 35, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  /**
   * Camada 2: Retorna o Dojo (base/paredes), Mesa de Ténis de Mesa, Shishi-odoshi,
   * Lanternas com musgo, Placas indicativas, Tronco+Machado, Cerca Reparada/Quebrada,
   * Círculo de Pedras + 2 Irmãos Kodama, Mesa de Chá + Vapor Esmeralda e Canaviais.
   */
  public getYSortableEntities(
    camera: Camera,
    questStatesOrRepaired: boolean | BambooQuestWorldStates = false
  ): YSortableEntity[] {
    const questStates: BambooQuestWorldStates =
      typeof questStatesOrRepaired === 'boolean'
        ? { isWoodcutterFenceRepaired: questStatesOrRepaired }
        : questStatesOrRepaired;
    const isWoodcutterFenceRepaired = Boolean(questStates.isWoodcutterFenceRepaired);
    const isKodamaBrothersSaved = Boolean(questStates.isKodamaBrothersSaved);
    const isTeaMasterComplete = Boolean(questStates.isTeaMasterComplete);
    const entities: YSortableEntity[] = [];

    // 1. Base e Paredes do Dojo de Ténis de Mesa do Tengu
    const dojoX = Math.round(this.dojoCenterX - this.dojoBaseW * 0.5);
    const dojoTopY = this.dojoBaseY - this.dojoBaseH;
    const dojoHitbox: EntityHitbox = {
      offsetX: 20,
      offsetY: this.dojoBaseH - 64,
      width: this.dojoBaseW - 40,
      height: 54,
    };
    entities.push({
      id: 'bamboo_dojo_base',
      x: dojoX,
      y: dojoTopY,
      width: this.dojoBaseW,
      height: this.dojoBaseH,
      sortY: this.dojoBaseY,
      hitbox: dojoHitbox,
      occludable: true,
      skipContactShadow: true,
      render: (ctx) => {
        const dx = Math.round(dojoX - camera.x);
        const dy = Math.round(dojoTopY - camera.y);
        ctx.save();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.26)';
        ctx.beginPath();
        ctx.ellipse(
          dx + this.dojoBaseW * 0.5,
          dy + this.dojoBaseH - 6,
          this.dojoBaseW * 0.46,
          14,
          0,
          0,
          Math.PI * 2
        );
        ctx.fill();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(this.dojoBaseSprite, dx, dy, this.dojoBaseW, this.dojoBaseH);
        ctx.restore();
      },
    });

    // 2. Mesa de Ténis de Mesa Tradicional no Pátio Cerimonial
    const tableW = this.tableTennisSprite.width * PIXEL_SCALE;
    const tableH = this.tableTennisSprite.height * PIXEL_SCALE;
    const tableTopY = this.tableSortY - tableH;
    entities.push({
      id: 'bamboo_dojo_pingpong_table',
      x: this.tableX,
      y: tableTopY,
      width: tableW,
      height: tableH,
      sortY: this.tableSortY,
      hitbox: {
        offsetX: 8,
        offsetY: tableH - 22,
        width: tableW - 16,
        height: 20,
      },
      shadowRadiusX: 34,
      render: (ctx) => {
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(
          this.tableTennisSprite,
          Math.round(this.tableX - camera.x),
          Math.round(tableTopY - camera.y),
          tableW,
          tableH
        );
        ctx.restore();
      },
    });

    // 3. Fonte de Bambu Shishi-odoshi animada
    const shishiW = this.shishiFrameSprite.width * PIXEL_SCALE;
    const shishiH = this.shishiFrameSprite.height * PIXEL_SCALE;
    const shishiTopY = this.shishiSortY - shishiH;
    entities.push({
      id: 'bamboo_shishi_odoshi',
      x: this.shishiX,
      y: shishiTopY,
      width: shishiW,
      height: shishiH,
      sortY: this.shishiSortY,
      hitbox: {
        offsetX: 6,
        offsetY: shishiH - 14,
        width: 30,
        height: 14,
      },
      shadowRadiusX: 16,
      render: (ctx, timeMs) => {
        const sx = Math.round(this.shishiX - camera.x);
        const sy = Math.round(shishiTopY - camera.y);
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(this.shishiFrameSprite, sx, sy, shishiW, shishiH);
        this.drawShishiAnimatedRocker(ctx, sx, sy, timeMs);
        ctx.restore();
      },
    });

    // 4. Lanternas de pedra com musgo (#558b2f)
    const lanternW = this.mossLanternSprite.width * PIXEL_SCALE;
    const lanternH = this.mossLanternSprite.height * PIXEL_SCALE;
    for (const lantern of this.lanterns) {
      const topY = lantern.sortY - lanternH;
      entities.push({
        id: lantern.id,
        x: lantern.x,
        y: topY,
        width: lanternW,
        height: lanternH,
        sortY: lantern.sortY,
        hitbox: {
          offsetX: 8,
          offsetY: lanternH - 12,
          width: 20,
          height: 12,
        },
        shadowRadiusX: 13,
        render: (ctx, timeMs) => {
          const lx = Math.round(lantern.x - camera.x);
          const ly = Math.round(topY - camera.y);
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(this.mossLanternSprite, lx, ly, lanternW, lanternH);

          // Brilho âmbar quente oscilante na câmara da lanterna
          const pulse = 0.55 + Math.sin(timeMs * 0.006 + lantern.phase) * 0.25;
          ctx.fillStyle = `rgba(255, 195, 77, ${pulse * 0.34})`;
          ctx.beginPath();
          ctx.arc(lx + lanternW * 0.5, ly + 22, 16, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        },
      });
    }

    // 5. Placas rústicas de madeira nos cruzamentos
    for (const sign of this.signposts) {
      const sprite = sign.arrowDir === 'nw' ? this.signpostNwSprite : this.signpostLeftSprite;
      const w = sprite.width * PIXEL_SCALE;
      const h = sprite.height * PIXEL_SCALE;
      const topY = sign.sortY - h;
      entities.push({
        id: sign.id,
        x: sign.x,
        y: topY,
        width: w,
        height: h,
        sortY: sign.sortY,
        hitbox: {
          offsetX: 12,
          offsetY: h - 10,
          width: 18,
          height: 10,
        },
        shadowRadiusX: 13,
        render: (ctx) => {
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(
            sprite,
            Math.round(sign.x - camera.x),
            Math.round(topY - camera.y),
            w,
            h
          );
          ctx.restore();
        },
      });
    }

    // 5b. Tronco cortado com machado cravado ao lado do Lenhador Kenta
    const stumpW = this.woodcutterStumpAxeSprite.width * PIXEL_SCALE;
    const stumpH = this.woodcutterStumpAxeSprite.height * PIXEL_SCALE;
    const stumpX = BAMBOO_REPAIRABLE_FENCE_TILE.stumpTileX * this.tileSize + 6;
    const stumpSortY = BAMBOO_REPAIRABLE_FENCE_TILE.stumpTileY * this.tileSize + 40;
    const stumpTopY = stumpSortY - stumpH;
    entities.push({
      id: 'bamboo_kenta_stump_axe',
      x: stumpX,
      y: stumpTopY,
      width: stumpW,
      height: stumpH,
      sortY: stumpSortY,
      hitbox: {
        offsetX: 6,
        offsetY: stumpH - 14,
        width: 26,
        height: 14,
      },
      shadowRadiusX: 16,
      render: (ctx) => {
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(
          this.woodcutterStumpAxeSprite,
          Math.round(stumpX - camera.x),
          Math.round(stumpTopY - camera.y),
          stumpW,
          stumpH
        );
        ctx.restore();
      },
    });

    // 5c. Cerca do Dojo ao lado de Kenta (altera visualmente para "reparada" quando q_bamboo_woodcutter concluir)
    const fenceSprite = isWoodcutterFenceRepaired
      ? this.repairedFenceSprite
      : this.brokenFenceSprite;
    const fenceW = fenceSprite.width * PIXEL_SCALE;
    const fenceH = fenceSprite.height * PIXEL_SCALE;
    const fenceX = BAMBOO_REPAIRABLE_FENCE_TILE.fenceTileX * this.tileSize;
    const fenceSortY = BAMBOO_REPAIRABLE_FENCE_TILE.fenceTileY * this.tileSize + 42;
    const fenceTopY = fenceSortY - fenceH;
    entities.push({
      id: 'bamboo_dojo_repairable_fence',
      x: fenceX,
      y: fenceTopY,
      width: fenceW,
      height: fenceH,
      sortY: fenceSortY,
      hitbox: {
        offsetX: 4,
        offsetY: fenceH - 14,
        width: 68,
        height: 14,
      },
      skipContactShadow: true,
      render: (ctx) => {
        const fx = Math.round(fenceX - camera.x);
        const fy = Math.round(fenceTopY - camera.y);
        ctx.save();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.2)';
        ctx.fillRect(fx + 4, fy + fenceH - 6, fenceW - 8, 5);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(fenceSprite, fx, fy, fenceW, fenceH);
        ctx.restore();
      },
    });

    // 5d. Círculo de 4 pedras rúnicas antigas ao redor de Kodama Sora (tile 10, 18)
    const circleCx = BAMBOO_KODAMA_CIRCLE_TILE.centerTileX * this.tileSize + 24;
    const circleCy = BAMBOO_KODAMA_CIRCLE_TILE.centerTileY * this.tileSize + 24;
    const runeStoneW = this.ancientRuneStoneSprite.width * PIXEL_SCALE;
    const runeStoneH = this.ancientRuneStoneSprite.height * PIXEL_SCALE;
    const runePositions = [
      { id: 'bamboo_rune_nw', dx: -70, dy: -46, phase: 0 },
      { id: 'bamboo_rune_ne', dx: 70, dy: -46, phase: 1.5 },
      { id: 'bamboo_rune_sw', dx: -74, dy: 44, phase: 3.1 },
      { id: 'bamboo_rune_se', dx: 74, dy: 44, phase: 4.6 },
    ];
    for (const rs of runePositions) {
      const sxWorld = circleCx + rs.dx - runeStoneW * 0.5;
      const sortY = circleCy + rs.dy;
      const topY = sortY - runeStoneH;
      entities.push({
        id: rs.id,
        x: sxWorld,
        y: topY,
        width: runeStoneW,
        height: runeStoneH,
        sortY,
        hitbox: {
          offsetX: 6,
          offsetY: runeStoneH - 12,
          width: 24,
          height: 14,
        },
        shadowRadiusX: 14,
        render: (ctx, timeMs) => {
          const rx = Math.round(sxWorld - camera.x);
          const ry = Math.round(topY - camera.y);
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(this.ancientRuneStoneSprite, rx, ry, runeStoneW, runeStoneH);

          // Brilho ciano místico pulsante na runa (intensifica quando os irmãos Kodama estão reunidos)
          const baseAlpha = isKodamaBrothersSaved ? 0.65 : 0.25;
          const glow = baseAlpha + Math.sin(timeMs * 0.005 + rs.phase) * 0.2;
          ctx.fillStyle = `rgba(0, 245, 212, ${glow})`;
          ctx.fillRect(rx + runeStoneW * 0.5 - 4, ry + runeStoneH * 0.45, 8, 10);
          ctx.restore();
        },
      });
    }

    // 5e. Recompensa da Missão 2/22: 2 pequenos Kodamas irmãos a dançar felizes ao lado de Sora
    if (isKodamaBrothersSaved) {
      const miniW = this.miniKodamaSprite.width * PIXEL_SCALE;
      const miniH = this.miniKodamaSprite.height * PIXEL_SCALE;
      const brothers = [
        { id: 'bamboo_kodama_bro_left', dx: -40, dy: -8, phase: 0 },
        { id: 'bamboo_kodama_bro_right', dx: 40, dy: -6, phase: Math.PI },
      ];
      for (const bro of brothers) {
        const bxWorld = circleCx + bro.dx - miniW * 0.5;
        const sortY = circleCy + bro.dy + 12;
        const topY = sortY - miniH;
        entities.push({
          id: bro.id,
          x: bxWorld,
          y: topY,
          width: miniW,
          height: miniH,
          sortY,
          hitbox: {
            offsetX: 6,
            offsetY: miniH - 12,
            width: miniW - 12,
            height: 12,
          },
          shadowRadiusX: 12,
          render: (ctx, timeMs) => {
            const danceCycle = timeMs * 0.0065 + bro.phase;
            const hopY = Math.round(Math.abs(Math.sin(danceCycle)) * -8);
            const swayX = Math.round(Math.cos(danceCycle * 0.5) * 3);
            const bx = Math.round(bxWorld - camera.x) + swayX;
            const by = Math.round(topY - camera.y) + hopY;
            ctx.save();
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(this.miniKodamaSprite, bx, by, miniW, miniH);
            // Pequenas faíscas ciano-jade de alegria
            const sparkY = by - 6 - Math.round((Math.sin(danceCycle * 1.4) + 1) * 4);
            ctx.fillStyle = '#00f5d4';
            ctx.fillRect(bx + miniW * 0.5 - 2, sparkY, 4, 4);
            ctx.fillStyle = '#fef08a';
            ctx.fillRect(bx + miniW * 0.5 + 8, sparkY + 3, 3, 3);
            ctx.restore();
          },
        });
      }
    }

    // 5f. Mesa de chá tradicional de Mestre Hoshi (tile 29, 34) + partículas de vapor esmeralda ao concluir
    const teaW = this.teaTableSprite.width * PIXEL_SCALE;
    const teaH = this.teaTableSprite.height * PIXEL_SCALE;
    const teaX = BAMBOO_TEA_TABLE_TILE.tableTileX * this.tileSize;
    const teaSortY = BAMBOO_TEA_TABLE_TILE.tableTileY * this.tileSize + 42;
    const teaTopY = teaSortY - teaH;
    entities.push({
      id: 'bamboo_hoshi_tea_table',
      x: teaX,
      y: teaTopY,
      width: teaW,
      height: teaH,
      sortY: teaSortY,
      hitbox: {
        offsetX: 6,
        offsetY: teaH - 18,
        width: 48,
        height: 16,
      },
      skipContactShadow: true,
      render: (ctx, timeMs) => {
        const tx = Math.round(teaX - camera.x);
        const ty = Math.round(teaTopY - camera.y);
        ctx.save();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
        ctx.fillRect(tx + 4, ty + teaH - 6, teaW - 8, 5);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(this.teaTableSprite, tx, ty, teaW, teaH);

        // Recompensa da Missão 3/22: Partículas de vapor verde-esmeralda perfumado subindo do bule
        if (isTeaMasterComplete) {
          const spoutX = tx + Math.round(teaW * 0.45);
          const spoutY = ty + 8;
          for (let i = 0; i < 6; i++) {
            const pCycle = ((timeMs * 0.00085 + i * 0.165) % 1 + 1) % 1;
            const puffX = spoutX + Math.round(Math.sin(pCycle * Math.PI * 3 + i) * 6);
            const puffY = spoutY - Math.round(pCycle * 34);
            const puffSize = pCycle < 0.5 ? 5 : 4;
            const alpha = (1 - pCycle) * 0.85;
            ctx.fillStyle =
              i % 3 === 0
                ? `rgba(112, 224, 0, ${alpha})`
                : i % 3 === 1
                ? `rgba(46, 204, 113, ${alpha})`
                : `rgba(167, 243, 208, ${alpha})`;
            ctx.fillRect(puffX, puffY, puffSize, puffSize);
          }
        }
        ctx.restore();
      },
    });

    // 6. Canaviais de bambu altos (3 variações: 2 a 3 tiles) com balanço suave e colisão na raiz
    for (const grove of this.groves) {
      const sprite = this.bambooSprites[grove.variant];
      const w = sprite.width * PIXEL_SCALE;
      const h = sprite.height * PIXEL_SCALE;
      const topY = grove.sortY - h;
      entities.push({
        id: grove.id,
        x: grove.x,
        y: topY,
        width: w,
        height: h,
        sortY: grove.sortY,
        hitbox: {
          offsetX: 12,
          offsetY: h - 12,
          width: 24,
          height: 12,
        },
        occludable: true,
        shadowRadiusX: 17,
        render: (ctx, timeMs) => {
          const sx = Math.round(grove.x - camera.x);
          const sy = Math.round(topY - camera.y);
          const sway = Math.sin(timeMs * 0.002 + grove.phase) * 0.038;

          ctx.save();
          ctx.imageSmoothingEnabled = false;
          // Pivô na raiz do bambu: a base permanece plantada enquanto a copa balança suavemente
          ctx.translate(sx + w * 0.5, sy + h);
          ctx.transform(1, 0, sway, 1, 0, 0);
          ctx.drawImage(sprite, -w * 0.5, -h, w, h);
          ctx.restore();
        },
      });
    }

    return entities;
  }

  /**
   * Camada 3 (Overhang): Renderiza o telhado curvo kawara (#2c3e50) do Dojo do Tengu
   * com redução automática para 0.72 de opacidade quando Lucky passa por trás.
   */
  public renderDojoOverhang(
    ctx: CanvasRenderingContext2D,
    camera: Camera,
    playerWorldPos: { x: number; y: number }
  ): void {
    const drawX = Math.round(this.dojoOverhangX - camera.x);
    const drawY = Math.round(this.dojoOverhangY - camera.y);

    if (
      drawX + this.dojoOverhangW < -48 ||
      drawX > 848 ||
      drawY + this.dojoOverhangH < -48 ||
      drawY > 498
    ) {
      return;
    }

    const playerBox = {
      x: playerWorldPos.x,
      y: playerWorldPos.y - 6,
      width: 32,
      height: 38,
    };
    const isUnderOrBehind =
      playerWorldPos.y + 32 < this.dojoBaseY &&
      RenderPipeline.boxesOverlap(playerBox, {
        x: this.dojoOverhangX,
        y: this.dojoOverhangY,
        width: this.dojoOverhangW,
        height: this.dojoOverhangH,
      });

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (isUnderOrBehind) {
      ctx.globalAlpha = 0.72;
    }
    ctx.drawImage(
      this.dojoOverhangSprite,
      drawX,
      drawY,
      this.dojoOverhangW,
      this.dojoOverhangH
    );
    ctx.restore();
  }

  /**
   * Camada 4: Quando currentBiome === BiomeZone.FLORESTA_BAMBU, aplica filtro esmeralda sutil,
   * feixes diagonais translúcidos Komorebi (rgba(255, 250, 210, 0.07)) e folhas de bambu pixel-art à deriva.
   */
  public renderLayer4Komorebi(
    ctx: CanvasRenderingContext2D,
    camera: Camera,
    viewportW: number,
    viewportH: number,
    currentBiome: BiomeZone,
    timeMs: number,
    deltaMs: number
  ): void {
    const targetAlpha = currentBiome === BiomeZone.FLORESTA_BAMBU ? 1 : 0;
    const step = Math.min(1, (deltaMs / 1000) * 2.6);
    this.atmosphereAlpha += (targetAlpha - this.atmosphereAlpha) * step;

    if (this.atmosphereAlpha < 0.015) return;

    const dtSec = Math.min(0.05, deltaMs / 1000);
    for (let i = 0; i < this.komorebiLeaves.length; i++) {
      const leaf = this.komorebiLeaves[i];
      leaf.x += (leaf.vx + Math.sin(timeMs * 0.0018 + leaf.phase) * 14) * dtSec;
      leaf.y += leaf.vy * dtSec;
      if (leaf.x > viewportW + 24) leaf.x = -24;
      if (leaf.x < -28) leaf.x = viewportW + 20;
      if (leaf.y > viewportH + 24) {
        leaf.y = -18;
        leaf.x = ((i * 73 + timeMs * 0.02) % (viewportW + 40)) - 20;
      }
    }

    ctx.save();

    // 1. Filtro esmeralda suave de sub-bosque
    ctx.fillStyle = `rgba(16, 125, 72, ${0.095 * this.atmosphereAlpha})`;
    ctx.fillRect(0, 0, viewportW, viewportH);

    // 2. Feixes de sol diagonais translúcidos Komorebi (pré-renderizados em cache)
    const parallaxOffset = ((camera.x * 0.14 + camera.y * 0.06) % 240);
    const beamConfigs = [
      { xTop: 65, widthTop: 84, slant: 175, phase: 0.0 },
      { xTop: 265, widthTop: 112, slant: 190, phase: 1.4 },
      { xTop: 500, widthTop: 76, slant: 165, phase: 2.7 },
      { xTop: 710, widthTop: 96, slant: 185, phase: 4.1 },
    ];
    const cacheMap =
      (renderBambooBeamCache as { map?: Map<string, HTMLCanvasElement> }).map ??
      ((renderBambooBeamCache as { map?: Map<string, HTMLCanvasElement> }).map = new Map());

    for (let i = 0; i < beamConfigs.length; i++) {
      const b = beamConfigs[i];
      const pulse = 0.85 + Math.sin(timeMs * 0.0013 + b.phase) * 0.18;
      const startX = ((b.xTop - parallaxOffset + 960) % 960) - 120;
      const cacheKey = `${b.widthTop}_${b.slant}_${viewportH}`;
      let beamCanvas = cacheMap.get(cacheKey);
      if (!beamCanvas) {
        beamCanvas = document.createElement('canvas');
        beamCanvas.width = Math.ceil(b.widthTop + b.slant + 4);
        beamCanvas.height = Math.ceil(viewportH);
        const bCtx = beamCanvas.getContext('2d');
        if (bCtx) {
          const beamGrad = bCtx.createLinearGradient(0, 0, b.slant, viewportH);
          beamGrad.addColorStop(0, 'rgba(255, 250, 210, 0.07)');
          beamGrad.addColorStop(0.65, 'rgba(255, 250, 210, 0.045)');
          beamGrad.addColorStop(1, 'rgba(255, 250, 210, 0)');
          bCtx.fillStyle = beamGrad;
          bCtx.beginPath();
          bCtx.moveTo(0, 0);
          bCtx.lineTo(b.widthTop, 0);
          bCtx.lineTo(b.widthTop + b.slant, viewportH);
          bCtx.lineTo(b.slant, viewportH);
          bCtx.closePath();
          bCtx.fill();
        }
        cacheMap.set(cacheKey, beamCanvas);
      }

      ctx.globalAlpha = this.atmosphereAlpha * pulse;
      ctx.drawImage(beamCanvas, Math.round(startX), 0);
    }

    // 3. Folhas de bambu em pixel art deslizando pela tela
    ctx.imageSmoothingEnabled = false;
    for (let i = 0; i < this.komorebiLeaves.length; i++) {
      const leaf = this.komorebiLeaves[i];
      const flutter = Math.sin(timeMs * 0.005 + leaf.phase);
      const lx = Math.round(leaf.x);
      const ly = Math.round(leaf.y);
      const s = leaf.size;

      ctx.save();
      ctx.globalAlpha = this.atmosphereAlpha * (0.62 + Math.abs(flutter) * 0.3);
      ctx.translate(lx, ly);
      ctx.rotate(0.45 + flutter * 0.35);
      // Folha alongada de bambu estilo 16-bits
      ctx.fillStyle = '#145a32';
      ctx.fillRect(-s * 2, -1, s * 4, s + 1);
      ctx.fillStyle = leaf.color;
      ctx.fillRect(-s * 2 + 1, 0, s * 4 - 2, s);
      ctx.restore();
    }

    ctx.restore();
  }

  private initKomorebiLeaves(): void {
    const colors = ['#2ecc71', '#27ae60', '#58d68d', '#a3e635'];
    for (let i = 0; i < 18; i++) {
      this.komorebiLeaves.push({
        x: ((i * 53 + 17) % 820) - 10,
        y: ((i * 37 + 11) % 470) - 10,
        vx: 18 + (i % 4) * 6,
        vy: 16 + (i % 3) * 5,
        phase: i * 0.85,
        color: colors[i % colors.length],
        size: i % 3 === 0 ? 3 : 2,
      });
    }
  }

  // =========================================================================
  // CONSTRUÇÃO DE SPRITES PIXEL-ART 16-BITS (ESCALA 16x16 = 48px @ 3x)
  // =========================================================================

  /**
   * Base e paredes do Dojo do Tengu (96x68 px internos -> 288x204 px).
   * Inclui base em pedra, varanda engawa de madeira, portas shoji iluminadas (#fff3cd) e pilares vermelhos.
   */
  private buildDojoBaseSprite(): HTMLCanvasElement {
    const W = 96;
    const H = 68;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Base de pedra esculpida
    px(ctx, 4, 54, 88, 12, '#3d4852');
    px(ctx, 5, 55, 86, 9, '#576574');
    px(ctx, 6, 55, 84, 3, '#8395a7');
    for (let x = 10; x < 86; x += 12) {
      px(ctx, x, 56, 1, 8, '#3d4852');
    }

    // Escadaria central em pedra
    px(ctx, 36, 56, 24, 12, '#64748b');
    px(ctx, 38, 56, 20, 3, '#cbd5e1');
    px(ctx, 38, 60, 20, 3, '#94a3b8');
    px(ctx, 38, 64, 20, 3, '#64748b');

    // Varanda engawa elevada de madeira
    px(ctx, 6, 48, 84, 7, '#5d4037');
    px(ctx, 7, 49, 82, 4, '#8d5524');
    px(ctx, 7, 49, 82, 2, '#c68642');
    for (let x = 12; x < 86; x += 8) {
      px(ctx, x, 49, 1, 5, '#5d4037');
    }

    // Corpo principal das paredes
    px(ctx, 9, 18, 78, 31, '#3e2723');
    px(ctx, 11, 20, 74, 28, '#d7ccc8');

    // Portas deslizantes Shoji iluminadas por dentro (#fff3cd)
    const panels = [
      { x: 14, w: 18 },
      { x: 38, w: 20 },
      { x: 64, w: 18 },
    ];
    for (const p of panels) {
      px(ctx, p.x, 22, p.w, 25, '#5d4037');
      px(ctx, p.x + 1, 23, p.w - 2, 23, '#fff3cd');
      px(ctx, p.x + 2, 24, p.w - 4, 10, '#fef9e7');
      // Treliça de madeira japonesa (kumiko)
      for (let gx = p.x + 5; gx < p.x + p.w - 2; gx += 4) {
        px(ctx, gx, 23, 1, 23, '#8d6e63');
      }
      for (let gy = 27; gy < 45; gy += 5) {
        px(ctx, p.x + 1, gy, p.w - 2, 1, '#8d6e63');
      }
    }

    // Viga superior de madeira sob o telhado
    px(ctx, 7, 16, 82, 6, '#4e342e');
    px(ctx, 8, 17, 80, 3, '#795548');

    // Pilares vermelhos lacados com colares dourados
    const pillarXs = [8, 32, 60, 84];
    for (const pxX of pillarXs) {
      px(ctx, pxX, 17, 4, 34, '#78281f');
      px(ctx, pxX + 1, 17, 2, 34, '#c0392b');
      px(ctx, pxX + 1, 18, 1, 31, '#e74c3c');
      // Base dourada
      px(ctx, pxX, 49, 4, 2, '#f1c40f');
    }

    // Placa dourada central acima da porta principal
    px(ctx, 41, 18, 14, 5, '#1e272e');
    px(ctx, 42, 19, 12, 3, '#c0392b');
    px(ctx, 44, 20, 8, 1, '#f1c40f');

    // Beiral inferior (hisashi) em ardósia sobre a varanda
    px(ctx, 4, 12, 88, 6, '#1a252f');
    px(ctx, 5, 13, 86, 4, '#2c3e50');
    px(ctx, 5, 13, 86, 1, '#5d6d7e');
    for (let x = 8; x < 88; x += 4) {
      px(ctx, x, 14, 1, 3, '#1a252f');
    }

    return canvas;
  }

  /**
   * Beiral superior curvo kawara (#2c3e50) com detalhes dourados e brasão de leque Tengu (Camada 3).
   */
  private buildDojoOverhangSprite(): HTMLCanvasElement {
    const W = 108;
    const H = 40;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Silhueta curva estilo pagode kawara
    for (let row = 0; row < 26; row++) {
      const progress = row / 25;
      const halfSpan = Math.round(18 + progress * 34);
      const cx = 54;
      const y = 9 + row;
      const xStart = cx - halfSpan;
      const width = halfSpan * 2;

      px(ctx, xStart, y, width, 1, '#1a252f');
      px(ctx, xStart + 1, y, Math.max(0, width - 2), 1, row % 3 === 0 ? '#34495e' : '#2c3e50');
    }

    // Nervuras verticais das telhas cerâmicas
    for (let i = -8; i <= 8; i++) {
      const topX = 54 + i * 2;
      const botX = 54 + i * 6;
      const steps = 22;
      for (let s = 0; s < steps; s++) {
        const t = s / steps;
        const rx = Math.round(topX + (botX - topX) * t);
        const ry = 10 + Math.round(t * 24);
        px(ctx, rx, ry, 1, 2, s % 2 === 0 ? '#485e74' : '#1a252f');
      }
    }

    // Beirais inferiores arrebitados com pontas douradas
    px(ctx, 2, 33, 104, 4, '#1a252f');
    px(ctx, 3, 34, 102, 2, '#2c3e50');
    px(ctx, 1, 31, 4, 3, '#f1c40f');
    px(ctx, 103, 31, 4, 3, '#f1c40f');

    // Cumeeira superior ornamental dourada e pontas shachihoko
    px(ctx, 32, 6, 44, 4, '#1a252f');
    px(ctx, 33, 7, 42, 2, '#f1c40f');
    px(ctx, 29, 4, 4, 4, '#d4ac0d');
    px(ctx, 75, 4, 4, 4, '#d4ac0d');

    // Brasão central do Leque Tengu (Uchiwa vermelho e dourado)
    px(ctx, 48, 17, 12, 12, '#1e272e');
    px(ctx, 49, 18, 10, 10, '#f1c40f');
    px(ctx, 50, 19, 8, 8, '#c0392b');
    // Raios brancos do leque
    px(ctx, 51, 21, 6, 1, '#fef9e7');
    px(ctx, 52, 23, 4, 1, '#fef9e7');
    px(ctx, 53, 25, 2, 3, '#f1c40f');

    return canvas;
  }

  /**
   * Pátio cerimonial de pedra e areia zen em frente ao Dojo (76x44 px internos).
   */
  private buildCeremonialPatioSprite(): HTMLCanvasElement {
    const W = 76;
    const H = 44;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Borda com pedras musgosas
    px(ctx, 2, 2, 72, 40, '#3e4c59');
    px(ctx, 3, 3, 70, 38, '#95a5a6');
    px(ctx, 5, 5, 66, 34, '#cbd5e1');

    // Padrão tradicional xadrez de lajes
    for (let y = 7; y < 37; y += 6) {
      for (let x = 7; x < 69; x += 8) {
        const alt = ((x + y) / 2) % 2 === 0;
        px(ctx, x, y, 7, 5, alt ? '#e2e8f0' : '#cbd5e1');
      }
    }

    // Moldura cerimonial verde-esmeralda da quadra de ténis de mesa
    px(ctx, 10, 9, 56, 26, '#145a32');
    px(ctx, 11, 10, 54, 24, '#1e8449');
    px(ctx, 13, 12, 50, 20, '#27ae60');
    // Linhas brancas da área de jogo
    px(ctx, 14, 13, 48, 1, '#ffffff');
    px(ctx, 14, 30, 48, 1, '#ffffff');
    px(ctx, 14, 13, 1, 18, '#ffffff');
    px(ctx, 61, 13, 1, 18, '#ffffff');

    // Toques de musgo nos cantos
    px(ctx, 3, 3, 4, 3, '#558b2f');
    px(ctx, 69, 4, 4, 3, '#558b2f');
    px(ctx, 4, 37, 4, 3, '#558b2f');
    px(ctx, 68, 37, 4, 3, '#558b2f');

    return canvas;
  }

  /**
   * Mesa tradicional de Ténis de Mesa em pixel art (26x18 px internos -> 78x54 px).
   * Tampo azul-esverdeado (#1e6091), rede branca esticada e raquetes apoiadas.
   */
  private buildTableTennisSprite(): HTMLCanvasElement {
    const W = 26;
    const H = 18;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Pernas de madeira escura
    px(ctx, 4, 12, 2, 5, '#4e342e');
    px(ctx, 20, 12, 2, 5, '#4e342e');
    px(ctx, 5, 11, 16, 2, '#6d4c41');

    // Estrutura lateral do tampo
    px(ctx, 2, 4, 22, 8, '#0f3452');
    px(ctx, 3, 4, 20, 6, '#1e6091');
    px(ctx, 4, 5, 18, 4, '#2980b9');

    // Bordas e linha central brancas
    px(ctx, 3, 4, 20, 1, '#ecf0f1');
    px(ctx, 3, 9, 20, 1, '#ecf0f1');
    px(ctx, 3, 4, 1, 6, '#ecf0f1');
    px(ctx, 22, 4, 1, 6, '#ecf0f1');
    px(ctx, 3, 7, 20, 1, '#aed6f1');

    // Rede branca esticada no centro com postes
    px(ctx, 12, 2, 2, 9, '#34495e');
    px(ctx, 12, 3, 2, 7, '#ffffff');
    px(ctx, 12, 5, 2, 1, '#bdc3c7');
    px(ctx, 12, 7, 2, 1, '#bdc3c7');

    // Raquetes apoiadas sobre o tampo (uma vermelha, uma preta)
    px(ctx, 6, 5, 3, 3, '#c0392b');
    px(ctx, 5, 7, 1, 2, '#d35400');
    px(ctx, 17, 6, 3, 3, '#1e272e');
    px(ctx, 19, 8, 1, 2, '#d35400');
    // Bolinha branca de ping-pong
    px(ctx, 15, 5, 2, 2, '#ffffff');

    return canvas;
  }

  /**
   * Laguinho Zen ornamental (44x32 px internos -> 132x96 px).
   */
  private buildZenPondSprite(): HTMLCanvasElement {
    const W = 44;
    const H = 32;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Leito de pedras e musgo ao redor da água
    px(ctx, 3, 5, 38, 22, '#475569');
    px(ctx, 5, 3, 34, 26, '#64748b');
    px(ctx, 6, 5, 32, 22, '#0e7490');
    px(ctx, 8, 7, 28, 18, '#0284c7');
    px(ctx, 10, 9, 22, 13, '#38bdf8');

    // Pedrinhas na borda e toques de musgo (#558b2f)
    const stones = [
      [4, 6], [9, 3], [20, 2], [32, 4], [38, 11],
      [37, 21], [29, 26], [16, 27], [6, 23], [2, 14],
    ];
    for (let i = 0; i < stones.length; i++) {
      const [sx, sy] = stones[i];
      px(ctx, sx, sy, 4, 3, '#475569');
      px(ctx, sx, sy, 3, 2, '#94a3b8');
      if (i % 2 === 0) px(ctx, sx, sy, 2, 1, '#558b2f');
    }

    // Folhas de vitória-régia / lótus no laguinho
    px(ctx, 25, 11, 5, 4, '#145a32');
    px(ctx, 26, 12, 3, 2, '#2ecc71');
    px(ctx, 15, 19, 4, 3, '#145a32');
    px(ctx, 16, 19, 2, 2, '#27ae60');

    return canvas;
  }

  /**
   * Estrutura fixa da fonte de bambu Shishi-odoshi (14x18 px internos).
   */
  private buildShishiBaseSprite(): HTMLCanvasElement {
    const W = 14;
    const H = 18;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Pedra húmida onde o tubo bate
    px(ctx, 1, 13, 5, 4, '#334155');
    px(ctx, 2, 13, 3, 2, '#64748b');
    px(ctx, 2, 12, 2, 1, '#558b2f');

    // Bica de alimentação de bambu traseira
    px(ctx, 9, 2, 4, 15, '#145a32');
    px(ctx, 10, 2, 2, 15, '#27ae60');
    px(ctx, 6, 3, 5, 2, '#2ecc71');

    // Forquilha de suporte central
    px(ctx, 6, 8, 2, 9, '#145a32');
    px(ctx, 6, 9, 2, 7, '#27ae60');

    return canvas;
  }

  /**
   * Desenha o tubo basculante animado do Shishi-odoshi (enchimento -> inclinação -> batida com respingos).
   */
  private drawShishiAnimatedRocker(
    ctx: CanvasRenderingContext2D,
    screenX: number,
    screenY: number,
    timeMs: number
  ): void {
    const cycle = ((timeMs * 0.001) % 4.2) / 4.2;

    // Ângulo do tubo de bambu em radianos
    let angle = -0.34;
    if (cycle < 0.62) {
      // Enchendo suavemente enquanto inclina para a frente
      angle = -0.34 + (cycle / 0.62) * 0.24;
    } else if (cycle < 0.72) {
      // Despeja rápido no laguinho
      const p = (cycle - 0.62) / 0.1;
      angle = -0.1 + p * 0.68;
    } else if (cycle < 0.84) {
      // Volta e bate na pedra com leve rebote
      const p = (cycle - 0.72) / 0.12;
      angle = 0.58 - p * 0.96;
    } else {
      angle = -0.38 + Math.sin(((cycle - 0.84) / 0.16) * Math.PI) * 0.04;
    }

    // Fio de água caindo da bica superior
    ctx.fillStyle = '#7dd3fc';
    ctx.fillRect(screenX + 18, screenY + 14, 3, 12);

    // Tubo basculante verde-bambu
    const pivotX = screenX + 21;
    const pivotY = screenY + 29;
    ctx.save();
    ctx.translate(pivotX, pivotY);
    ctx.rotate(angle);
    ctx.fillStyle = '#145a32';
    ctx.fillRect(-15, -4, 30, 8);
    ctx.fillStyle = '#2ecc71';
    ctx.fillRect(-14, -3, 28, 5);
    ctx.fillStyle = '#a3e635';
    ctx.fillRect(-13, -3, 26, 2);
    // Nó central
    ctx.fillStyle = '#145a32';
    ctx.fillRect(-1, -4, 2, 8);
    ctx.restore();

    // Respingos de água em pixel art ao despejar (0.64..0.82)
    if (cycle >= 0.64 && cycle <= 0.86) {
      const sp = (cycle - 0.64) / 0.22;
      const splashOffsets = [
        [-4, -6], [2, -10], [7, -7], [-8, -3], [10, -4], [0, -13],
      ];
      ctx.fillStyle = sp < 0.5 ? '#e0f2fe' : '#38bdf8';
      for (let i = 0; i < splashOffsets.length; i++) {
        const [ox, oy] = splashOffsets[i];
        const pxDrop = Math.round(screenX + 34 + ox * (0.4 + sp * 1.4));
        const pyDrop = Math.round(screenY + 42 + oy * Math.sin(sp * Math.PI));
        ctx.fillRect(pxDrop, pyDrop, 3, 3);
      }
    }
  }

  /**
   * Lanterna de pedra com musgo (#558b2f) iluminando a trilha (12x20 px internos -> 36x60 px).
   */
  private buildMossLanternSprite(): HTMLCanvasElement {
    const W = 12;
    const H = 20;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Base e coluna de pedra
    px(ctx, 2, 16, 8, 3, '#475569');
    px(ctx, 3, 16, 6, 2, '#64748b');
    px(ctx, 4, 10, 4, 6, '#64748b');
    px(ctx, 5, 10, 2, 6, '#94a3b8');

    // Câmara da chama
    px(ctx, 3, 5, 6, 5, '#475569');
    px(ctx, 4, 6, 4, 3, '#ff9f43');
    px(ctx, 5, 6, 2, 2, '#fef08a');

    // Chapéu com musgo verde (#558b2f)
    px(ctx, 1, 3, 10, 3, '#475569');
    px(ctx, 2, 2, 8, 2, '#94a3b8');
    px(ctx, 5, 0, 2, 2, '#64748b');
    // Musgo vibrante
    px(ctx, 2, 2, 4, 2, '#558b2f');
    px(ctx, 7, 3, 3, 1, '#7cb342');
    px(ctx, 3, 16, 2, 1, '#558b2f');

    return canvas;
  }

  /**
   * Placa de madeira rústica de cruzamento com ícone pixel-art de raquete de ping-pong (14x18 px).
   */
  private buildSignpostSprite(dir: 'nw' | 'left'): HTMLCanvasElement {
    const W = 14;
    const H = 18;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Poste cravado no chão
    px(ctx, 6, 8, 2, 9, '#4e342e');
    px(ctx, 6, 8, 1, 8, '#6d4c41');

    // Tabuleta de madeira com ponta apontando para o Dojo
    px(ctx, 1, 2, 12, 8, '#3e2723');
    px(ctx, 2, 3, 10, 6, '#8d6e63');
    px(ctx, 2, 3, 10, 1, '#a1887f');
    if (dir === 'left' || dir === 'nw') {
      px(ctx, 0, 4, 2, 4, '#3e2723');
      px(ctx, 1, 5, 1, 2, '#8d6e63');
    }

    // Ícone de raquete de ping-pong vermelha + bolinha branca
    px(ctx, 5, 4, 3, 3, '#c0392b');
    px(ctx, 6, 7, 1, 2, '#d7ccc8');
    px(ctx, 9, 5, 2, 2, '#ffffff');
    // Seta amarela discreta
    px(ctx, 3, 5, 1, 2, '#f1c40f');

    return canvas;
  }

  /**
   * Constrói 3 variações de altura (2 a 3 tiles) de canaviais de bambu (#27ae60, #2ecc71, #145a32).
   */
  private buildBambooGroveSprite(variant: 0 | 1 | 2): HTMLCanvasElement {
    const W = 16;
    const H = variant === 0 ? 32 : variant === 1 ? 40 : 48; // 96px, 120px, 144px @ 3x
    const { canvas, ctx } = createPixelBuffer(W, H);

    const drawStalk = (x: number, topY: number, bottomY: number, width: number, bright: boolean) => {
      const shadowCol = '#145a32';
      const midCol = bright ? '#2ecc71' : '#27ae60';
      const hiCol = bright ? '#58d68d' : '#2ecc71';

      px(ctx, x, topY, width, bottomY - topY, shadowCol);
      px(ctx, x, topY, Math.max(1, width - 1), bottomY - topY, midCol);
      if (width >= 2) {
        px(ctx, x, topY, 1, bottomY - topY, hiCol);
      }

      // Nós segmentados escuros ao longo do caule
      for (let ny = bottomY - 5; ny > topY + 2; ny -= 6) {
        px(ctx, x, ny, width, 1, '#145a32');
        px(ctx, x, ny + 1, width, 1, '#a3e635');
      }
    };

    const drawLeafCluster = (cx: number, cy: number, spread: number) => {
      px(ctx, cx - spread, cy, spread * 2 + 1, 3, '#145a32');
      px(ctx, cx - spread + 1, cy - 1, spread * 2 - 1, 2, '#27ae60');
      px(ctx, cx - spread + 1, cy - 2, Math.max(2, spread), 2, '#2ecc71');
      px(ctx, cx, cy - 2, 2, 1, '#a3e635');
    };

    if (variant === 0) {
      // 2 tiles de altura: par compacto
      drawStalk(4, 10, H - 1, 3, false);
      drawStalk(9, 6, H - 1, 3, true);
      drawLeafCluster(5, 11, 4);
      drawLeafCluster(10, 7, 4);
      drawLeafCluster(7, 17, 3);
    } else if (variant === 1) {
      // 2.5 tiles de altura: trio denso
      drawStalk(3, 12, H - 1, 2, false);
      drawStalk(7, 5, H - 1, 3, true);
      drawStalk(11, 10, H - 1, 2, false);
      drawLeafCluster(8, 6, 5);
      drawLeafCluster(4, 13, 3);
      drawLeafCluster(12, 11, 3);
      drawLeafCluster(8, 20, 4);
    } else {
      // 3 tiles de altura: agrupamento majestoso de 4 canas
      drawStalk(2, 14, H - 1, 2, false);
      drawStalk(5, 6, H - 1, 3, true);
      drawStalk(9, 4, H - 1, 3, false);
      drawStalk(12, 12, H - 1, 2, true);
      drawLeafCluster(7, 6, 5);
      drawLeafCluster(10, 5, 5);
      drawLeafCluster(4, 15, 3);
      drawLeafCluster(12, 14, 3);
      drawLeafCluster(8, 24, 4);
    }

    return canvas;
  }

  /**
   * Tronco de árvore cortado com machado apoiado/cravado ao lado de Kenta (14x16 -> 42x48).
   */
  private buildWoodcutterStumpAxeSprite(): HTMLCanvasElement {
    const { canvas, ctx } = createPixelBuffer(14, 16);
    // Raízes e tronco
    px(ctx, 2, 8, 10, 7, '#3f2305');
    px(ctx, 1, 13, 12, 2, '#2b1603');
    px(ctx, 3, 9, 8, 5, '#78350f');
    px(ctx, 4, 10, 2, 4, '#92400e');
    // Topo cortado claro com anéis
    px(ctx, 2, 6, 10, 3, '#451a03');
    px(ctx, 3, 7, 8, 2, '#f5d0a9');
    px(ctx, 5, 7, 4, 1, '#d97706');
    // Lâmina e cabo do machado cravado
    px(ctx, 6, 3, 4, 4, '#1e293b');
    px(ctx, 7, 4, 2, 2, '#cbd5e1');
    px(ctx, 7, 4, 1, 1, '#ffffff');
    px(ctx, 9, 1, 2, 6, '#3f2305');
    px(ctx, 9, 1, 1, 5, '#d97706');
    return canvas;
  }

  /**
   * Cerca de bambu próxima ao Lenhador Kenta:
   * - repaired = false: estacas tortas, canas quebradas e espaço aberto no meio
   * - repaired = true: cerca firme com canas verdes de bambu #2ecc71 e amarrações douradas
   */
  private buildBambooFenceSprite(repaired: boolean): HTMLCanvasElement {
    const { canvas, ctx } = createPixelBuffer(26, 15);
    const dark = '#1c1917';

    if (!repaired) {
      // Poste esquerdo reto
      px(ctx, 2, 3, 3, 11, dark);
      px(ctx, 3, 4, 1, 9, '#a16207');
      // Poste direito inclinado
      px(ctx, 20, 4, 3, 10, dark);
      px(ctx, 21, 5, 1, 8, '#a16207');
      // Cana quebrada caída à esquerda
      px(ctx, 4, 7, 6, 3, dark);
      px(ctx, 5, 8, 4, 1, '#d4a373');
      // Pedaço quebrado no chão no meio
      px(ctx, 10, 12, 6, 2, dark);
      px(ctx, 11, 12, 4, 1, '#b45309');
      // Ponta partida à direita
      px(ctx, 16, 6, 5, 3, dark);
      px(ctx, 17, 7, 3, 1, '#d4a373');
      return canvas;
    }

    // Postes alinhados (3 postes)
    for (const pxX of [2, 11, 21]) {
      px(ctx, pxX, 2, 3, 12, '#14532d');
      px(ctx, pxX + 1, 3, 1, 10, '#27ae60');
      px(ctx, pxX, 2, 3, 1, '#86efac');
    }
    // Duas travessas inteiras de cana de bambu com nós verdes e amarrações
    for (const barY of [5, 10]) {
      px(ctx, 1, barY, 24, 3, '#14532d');
      px(ctx, 2, barY + 1, 22, 1, '#2ecc71');
      // Nós escuros e amarrações de corda
      px(ctx, 8, barY, 1, 3, '#3f2305');
      px(ctx, 16, barY, 1, 3, '#3f2305');
      px(ctx, 2, barY, 3, 3, '#d97706');
      px(ctx, 11, barY, 3, 3, '#d97706');
      px(ctx, 21, barY, 3, 3, '#d97706');
    }
    return canvas;
  }

  /**
   * Pedra rúnica antiga coberta de musgo (#52b788) ao redor do Kodama Sora (12x16 -> 36x48).
   */
  private buildAncientRuneStoneSprite(): HTMLCanvasElement {
    const { canvas, ctx } = createPixelBuffer(12, 16);
    const dark = '#1b4332';
    px(ctx, 2, 3, 8, 12, dark);
    px(ctx, 3, 2, 6, 1, dark);
    px(ctx, 3, 4, 6, 10, '#475569');
    px(ctx, 4, 3, 4, 1, '#64748b');
    // Musgo #52b788 no topo e base
    px(ctx, 3, 3, 5, 2, '#52b788');
    px(ctx, 7, 4, 2, 2, '#40916c');
    px(ctx, 3, 12, 3, 2, '#52b788');
    // Runa entalhada central
    px(ctx, 5, 7, 2, 4, '#0f766e');
    return canvas;
  }

  /**
   * Pequeno irmão Kodama saltitante que reaparece ao vencer a Missão 2/22 (12x16 -> 36x48).
   */
  private buildMiniKodamaSprite(): HTMLCanvasElement {
    const { canvas, ctx } = createPixelBuffer(12, 16);
    const dark = '#1a1618';
    // Pés & corpo translúcido
    px(ctx, 4, 13, 2, 2, dark);
    px(ctx, 7, 13, 2, 2, dark);
    px(ctx, 4, 9, 5, 5, dark);
    px(ctx, 5, 10, 3, 3, '#dcfce7');
    // Cabeça arredondada
    px(ctx, 2, 2, 8, 7, dark);
    px(ctx, 3, 3, 6, 5, '#ffffff');
    px(ctx, 4, 7, 4, 1, '#bbf7d0');
    // Olhinhos e boquinha alegres
    px(ctx, 4, 5, 1, 1, dark);
    px(ctx, 7, 4, 1, 1, dark);
    px(ctx, 5, 6, 2, 1, dark);
    return canvas;
  }

  /**
   * Mesa baixa tradicional de chá com bule de cerâmica e duas tigelas Chawan (20x16 -> 60x48).
   */
  private buildTeaTableSprite(): HTMLCanvasElement {
    const { canvas, ctx } = createPixelBuffer(20, 16);
    const dark = '#29170a';
    // Pernas da mesa de cedro
    px(ctx, 2, 10, 2, 5, dark);
    px(ctx, 16, 10, 2, 5, dark);
    // Tampo de madeira polida
    px(ctx, 1, 6, 18, 5, dark);
    px(ctx, 2, 7, 16, 3, '#8d5b34');
    px(ctx, 2, 7, 16, 1, '#b07d4f');
    // Bule tradicional de chá verde ao centro
    px(ctx, 7, 2, 5, 5, '#14532d');
    px(ctx, 8, 3, 3, 3, '#15803d');
    px(ctx, 6, 4, 1, 2, '#14532d'); // bico
    px(ctx, 12, 3, 2, 3, '#14532d'); // asa
    px(ctx, 9, 1, 1, 1, '#86efac'); // tampa
    // Duas tigelinhas Chawan com matcha #70e000
    px(ctx, 3, 5, 3, 2, '#44403c');
    px(ctx, 4, 5, 1, 1, '#70e000');
    px(ctx, 14, 5, 3, 2, '#44403c');
    px(ctx, 15, 5, 1, 1, '#70e000');
    return canvas;
  }
}
