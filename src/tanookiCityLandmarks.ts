/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BiomeZone, Camera } from './types';
import { EntityHitbox, RenderPipeline, YSortableEntity } from './renderPipeline';
import { TANOOKI_RAMEN_SHOP_STEAM_ANCHOR } from './questsTanookiCity';

export interface TanookiQuestFlags {
  isRamenChefComplete?: boolean;
  isSkaterPontaComplete?: boolean;
  isNeonArtisanComplete?: boolean;
  isBiomeCelebrated?: boolean;
}

export interface TanookiColliderBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface MachiyaBuildingSpec {
  id: string;
  kind: 'ramen' | 'tea' | 'skate' | 'dango' | 'machiya_a' | 'machiya_b';
  x: number;
  sortY: number;
  neonColor?: 'cyan' | 'magenta' | 'yellow';
  neonOffsetX?: number;
  neonPhase?: number;
}

export interface ChochinStringSpec {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  lanternCount: number;
  sag: number;
  phase: number;
}

export interface VendingMachineSpec {
  id: string;
  variant: 'blue' | 'red';
  x: number;
  sortY: number;
  phase: number;
}

export interface UrbanPropSpec {
  id: string;
  kind: 'tanuki_statue' | 'bench' | 'bonsai' | 'streetlamp' | 'skate_sign';
  x: number;
  sortY: number;
  phase: number;
}

const PIXEL_SCALE = 3; // 16px internal grid = 48px world tile size
const tanookiHaloCache = new Map<string, HTMLCanvasElement>();
function getTanookiHaloStamp(radius: number, rgbInner: string, rgbOuter: string): HTMLCanvasElement {
  const key = `${radius}_${rgbInner}_${rgbOuter}`;
  const existing = tanookiHaloCache.get(key);
  if (existing) return existing;
  const size = radius * 2;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const hCtx = c.getContext('2d');
  if (hCtx) {
    const g = hCtx.createRadialGradient(radius, radius, 2, radius, radius, radius);
    g.addColorStop(0, `rgba(${rgbInner}, 1)`);
    g.addColorStop(1, `rgba(${rgbOuter}, 0)`);
    hCtx.fillStyle = g;
    hCtx.fillRect(0, 0, size, size);
  }
  tanookiHaloCache.set(key, c);
  return c;
}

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

/**
 * Identidade visual pixel-art 16-bits da Cidade Tanooki (CIDADE_TANOOKI, quadrante Este x: 76-119, y: 41-75):
 * - Pista de Skate do Tanuki em (96, 56): arena pavimentada na Camada 1 com linhas amarelas/brancas,
 *   quarter-pipes nas bordas, rampa central funbox com corrimão metálico (#bdc3c7) na Camada 2,
 *   e pórtico urbano oeste com bandeiras triangulares coloridas e emblema de skate e folha Tanuki
 * - 6 casas tradicionais Machiya & lojas de rua (madeira #4a3525, treliças, noren #1d3557 / vermelho, toldos)
 *   divididas entre fachada (Camada 2) e telhado kawara Overhang (Camada 3 com transparência 0.72)
 * - Fiadas suspensas de lanternas Chōchin (#e63946 / #ffb703) balançando ao vento (Camada 3)
 * - Letreiros verticais em néon retro (#00f5d4, #ff007f, #fee440) com cintilação e máquinas jidōhanbaiki
 * - Estátuas de cerâmica do Tanuki (chapéu de palha e garrafa de saquê), bancos, bonsais, postes e placas de skate
 */
export class TanookiCityLandmarksManager {
  private readonly tileSize = 48;

  // Arena da Pista de Skate centrada em torno de (96, 56) -> tiles c: 92..102, r: 52..60
  public readonly skateArenaX = 92 * 48; // 4416
  public readonly skateArenaY = 52 * 48; // 2496
  private readonly skateArenaW = 160 * PIXEL_SCALE; // 480px (10 tiles)
  private readonly skateArenaH = 128 * PIXEL_SCALE; // 384px (8 tiles)

  // Rampa central Funbox com corrimão metálico (#bdc3c7) acima de Tanuki (97, 58)
  private readonly funboxX = 95 * 48 + 12; // 4572
  private readonly funboxSortY = 56 * 48 + 4; // 2692

  // Pórtico urbano oeste da Pista de Skate (entrada pela avenida em r: 55..58)
  private readonly porticoLeftX = 91 * 48 + 12;
  private readonly porticoLeftSortY = 55 * 48 + 12;
  private readonly porticoRightX = 91 * 48 + 12;
  private readonly porticoRightSortY = 59 * 48 + 6;
  private readonly porticoOverheadX = 91 * 48 + 4;
  private readonly porticoOverheadY = 54 * 48 - 18;

  // Sprites offscreen em cache
  private skateArenaSprite: HTMLCanvasElement;
  private funboxSprite: HTMLCanvasElement;
  private porticoPillarSprite: HTMLCanvasElement;
  private porticoArchSprite: HTMLCanvasElement;
  private buildingBaseSprites: Record<MachiyaBuildingSpec['kind'], HTMLCanvasElement>;
  private buildingRoofSprite: HTMLCanvasElement;
  private neonSprites: Record<'cyan' | 'magenta' | 'yellow', HTMLCanvasElement>;
  private vendingSprites: Record<'blue' | 'red', HTMLCanvasElement>;
  private tanukiStatueSprite: HTMLCanvasElement;
  private benchSprite: HTMLCanvasElement;
  private bonsaiSprite: HTMLCanvasElement;
  private streetlampSprite: HTMLCanvasElement;
  private skateSignSprite: HTMLCanvasElement;
  private ramenCounterBowlsSprite: HTMLCanvasElement;

  private readonly buildings: MachiyaBuildingSpec[];
  private readonly chochinStrings: ChochinStringSpec[];
  private readonly vendingMachines: VendingMachineSpec[];
  private readonly urbanProps: UrbanPropSpec[];
  private readonly hitboxes: TanookiColliderBox[] = [];

  constructor() {
    this.skateArenaSprite = this.buildSkateArenaSprite();
    this.funboxSprite = this.buildFunboxSprite();
    this.porticoPillarSprite = this.buildPorticoPillarSprite();
    this.porticoArchSprite = this.buildPorticoArchSprite();

    this.buildingBaseSprites = {
      ramen: this.buildMachiyaBaseSprite('ramen'),
      tea: this.buildMachiyaBaseSprite('tea'),
      skate: this.buildMachiyaBaseSprite('skate'),
      dango: this.buildMachiyaBaseSprite('dango'),
      machiya_a: this.buildMachiyaBaseSprite('machiya_a'),
      machiya_b: this.buildMachiyaBaseSprite('machiya_b'),
    };
    this.buildingRoofSprite = this.buildMachiyaRoofSprite();

    this.neonSprites = {
      cyan: this.buildNeonSignSprite('#00f5d4', '#083344', 'ramen'),
      magenta: this.buildNeonSignSprite('#ff007f', '#4a044e', 'skate'),
      yellow: this.buildNeonSignSprite('#fee440', '#422006', 'tea'),
    };
    this.vendingSprites = {
      blue: this.buildVendingMachineSprite('#2563eb', '#60a5fa'),
      red: this.buildVendingMachineSprite('#dc2626', '#f87171'),
    };

    this.tanukiStatueSprite = this.buildTanukiStatueSprite();
    this.benchSprite = this.buildBenchSprite();
    this.bonsaiSprite = this.buildBonsaiSprite();
    this.streetlampSprite = this.buildStreetlampSprite();
    this.skateSignSprite = this.buildSkateSignSprite();
    this.ramenCounterBowlsSprite = this.buildRamenCounterBowlsSprite();

    // 6 Edifícios Machiya & lojas ao longo das ruas de calçada (sem bloquear estrada, baú 88,52 ou pista)
    this.buildings = [
      {
        id: 'tanooki_ramen_shop',
        kind: 'ramen',
        x: 80 * this.tileSize,
        sortY: 49 * this.tileSize + 24,
        neonColor: 'cyan',
        neonOffsetX: 148,
        neonPhase: 0.4,
      },
      {
        id: 'tanooki_tea_house',
        kind: 'tea',
        x: 85 * this.tileSize,
        sortY: 49 * this.tileSize + 24,
        neonColor: 'yellow',
        neonOffsetX: 16,
        neonPhase: 1.7,
      },
      {
        id: 'tanooki_skate_shop',
        kind: 'skate',
        x: 92 * this.tileSize,
        sortY: 50 * this.tileSize + 18,
        neonColor: 'magenta',
        neonOffsetX: 152,
        neonPhase: 2.9,
      },
      {
        id: 'tanooki_machiya_ne',
        kind: 'machiya_a',
        x: 98 * this.tileSize,
        sortY: 50 * this.tileSize + 18,
      },
      {
        id: 'tanooki_dango_shop',
        kind: 'dango',
        x: 80 * this.tileSize,
        sortY: 58 * this.tileSize + 12,
        neonColor: 'cyan',
        neonOffsetX: 16,
        neonPhase: 4.1,
      },
      {
        id: 'tanooki_machiya_sw',
        kind: 'machiya_b',
        x: 86 * this.tileSize,
        sortY: 61 * this.tileSize + 12,
        neonColor: 'magenta',
        neonOffsetX: 150,
        neonPhase: 5.2,
      },
    ];

    // Máquinas jidōhanbaiki iluminadas encostadas às paredes das lojas
    this.vendingMachines = [
      { id: 'vending_ramen', variant: 'red', x: 80 * this.tileSize + 150, sortY: 49 * this.tileSize + 36, phase: 0.3 },
      { id: 'vending_tea', variant: 'blue', x: 85 * this.tileSize + 150, sortY: 49 * this.tileSize + 36, phase: 1.4 },
      { id: 'vending_skate', variant: 'blue', x: 92 * this.tileSize + 6, sortY: 50 * this.tileSize + 30, phase: 2.5 },
      { id: 'vending_dango', variant: 'red', x: 80 * this.tileSize + 148, sortY: 58 * this.tileSize + 24, phase: 3.8 },
    ];

    // Fiadas de lanternas Chōchin (#e63946) atravessando as ruas principais (Camada 3)
    this.chochinStrings = [
      { id: 'chochin_ave_1', x1: 79 * 48, y1: 49 * 48 - 10, x2: 83 * 48 + 24, y2: 53 * 48 - 18, lanternCount: 6, sag: 18, phase: 0.0 },
      { id: 'chochin_ave_2', x1: 84 * 48, y1: 50 * 48 - 12, x2: 89 * 48 + 12, y2: 55 * 48 - 16, lanternCount: 7, sag: 20, phase: 1.3 },
      { id: 'chochin_ave_3', x1: 88 * 48 + 24, y1: 53 * 48 - 16, x2: 91 * 48 + 12, y2: 59 * 48 - 22, lanternCount: 6, sag: 16, phase: 2.6 },
      { id: 'chochin_plaza_n', x1: 92 * 48 + 24, y1: 50 * 48 + 10, x2: 99 * 48 + 24, y2: 50 * 48 + 10, lanternCount: 8, sag: 22, phase: 3.9 },
    ];

    // Estátuas de Tanuki, bancos, bonsais, postes e placas de skate
    this.urbanProps = [
      // Estátuas tradicionais de cerâmica do Tanuki flanqueando pontes e o Skate Park
      { id: 'tanuki_statue_bridge_n', kind: 'tanuki_statue', x: 79 * 48 + 4, sortY: 48 * 48 + 38, phase: 0.0 },
      { id: 'tanuki_statue_bridge_s', kind: 'tanuki_statue', x: 79 * 48 + 4, sortY: 53 * 48 + 18, phase: 0.8 },
      { id: 'tanuki_statue_gate_n', kind: 'tanuki_statue', x: 90 * 48 + 24, sortY: 54 * 48 + 38, phase: 1.6 },
      { id: 'tanuki_statue_gate_s', kind: 'tanuki_statue', x: 90 * 48 + 24, sortY: 59 * 48 + 36, phase: 2.4 },
      { id: 'tanuki_statue_sbridge_w', kind: 'tanuki_statue', x: 94 * 48 + 6, sortY: 66 * 48 + 18, phase: 3.1 },
      { id: 'tanuki_statue_sbridge_e', kind: 'tanuki_statue', x: 98 * 48 + 6, sortY: 66 * 48 + 18, phase: 3.9 },

      // Bancos de madeira urbanos
      { id: 'tanooki_bench_1', kind: 'bench', x: 82 * 48 + 12, sortY: 50 * 48 + 10, phase: 0 },
      { id: 'tanooki_bench_2', kind: 'bench', x: 94 * 48 + 6, sortY: 60 * 48 + 36, phase: 0 },
      { id: 'tanooki_bench_3', kind: 'bench', x: 98 * 48 + 6, sortY: 60 * 48 + 36, phase: 0 },

      // Vasos de bonsai podados
      { id: 'tanooki_bonsai_1', kind: 'bonsai', x: 80 * 48 - 10, sortY: 49 * 48 + 32, phase: 0.5 },
      { id: 'tanooki_bonsai_2', kind: 'bonsai', x: 84 * 48 + 24, sortY: 49 * 48 + 32, phase: 1.1 },
      { id: 'tanooki_bonsai_3', kind: 'bonsai', x: 96 * 48 + 4, sortY: 50 * 48 + 26, phase: 1.9 },
      { id: 'tanooki_bonsai_4', kind: 'bonsai', x: 90 * 48 + 6, sortY: 61 * 48 + 20, phase: 2.7 },

      // Postes de iluminação retro
      { id: 'tanooki_lamp_1', kind: 'streetlamp', x: 79 * 48 + 12, sortY: 49 * 48 + 10, phase: 0.2 },
      { id: 'tanooki_lamp_2', kind: 'streetlamp', x: 84 * 48 + 8, sortY: 55 * 48 + 12, phase: 1.2 },
      { id: 'tanooki_lamp_3', kind: 'streetlamp', x: 89 * 48 + 12, sortY: 53 * 48 + 16, phase: 2.2 },
      { id: 'tanooki_lamp_4', kind: 'streetlamp', x: 93 * 48 + 12, sortY: 62 * 48 + 22, phase: 3.2 },
      { id: 'tanooki_lamp_5', kind: 'streetlamp', x: 99 * 48 + 12, sortY: 62 * 48 + 22, phase: 4.2 },

      // Placas urbanas com ícone pixel-art de skate indicando o caminho para Tanuki
      { id: 'tanooki_sign_entry', kind: 'skate_sign', x: 79 * 48 + 8, sortY: 53 * 48 + 14, phase: 0.4 },
      { id: 'tanooki_sign_cross', kind: 'skate_sign', x: 89 * 48 + 10, sortY: 58 * 48 + 14, phase: 1.5 },
      { id: 'tanooki_sign_south', kind: 'skate_sign', x: 94 * 48 + 12, sortY: 64 * 48 + 14, phase: 2.6 },
    ];

    this.buildHitboxes();
  }

  private buildHitboxes(): void {
    this.hitboxes.length = 0;

    // 1. Paredes elevadas dos quarter-pipes da Pista de Skate (norte e borda leste) + Funbox central
    this.hitboxes.push({
      x: this.skateArenaX + 12,
      y: this.skateArenaY + 4,
      width: this.skateArenaW - 24,
      height: 28,
    });
    this.hitboxes.push({
      x: this.skateArenaX + this.skateArenaW - 32,
      y: this.skateArenaY + 16,
      width: 24,
      height: this.skateArenaH - 32,
    });
    this.hitboxes.push({
      x: this.funboxX + 10,
      y: this.funboxSortY - 34,
      width: this.funboxSprite.width * PIXEL_SCALE - 20,
      height: 30,
    });

    // 2. Pilares do pórtico oeste (vão central livre para entrar na pista)
    this.hitboxes.push({
      x: this.porticoLeftX + 4,
      y: this.porticoLeftSortY - 14,
      width: 22,
      height: 14,
    });
    this.hitboxes.push({
      x: this.porticoRightX + 4,
      y: this.porticoRightSortY - 14,
      width: 22,
      height: 14,
    });

    // 3. Bases sólidas das 6 Machiyas
    const bW = 64 * PIXEL_SCALE;
    const bH = 54 * PIXEL_SCALE;
    for (const b of this.buildings) {
      const topY = b.sortY - bH;
      this.hitboxes.push({
        x: b.x + 12,
        y: topY + bH - 54,
        width: bW - 24,
        height: 50,
      });
    }

    // 4. Máquinas jidōhanbaiki
    const vW = 14 * PIXEL_SCALE;
    for (const v of this.vendingMachines) {
      this.hitboxes.push({
        x: v.x + 4,
        y: v.sortY - 16,
        width: vW - 8,
        height: 16,
      });
    }

    // 5. Estátuas, bancos, bonsais, postes e placas
    for (const prop of this.urbanProps) {
      if (prop.kind === 'bench') {
        this.hitboxes.push({ x: prop.x + 4, y: prop.sortY - 14, width: 46, height: 14 });
      } else if (prop.kind === 'tanuki_statue') {
        this.hitboxes.push({ x: prop.x + 6, y: prop.sortY - 14, width: 30, height: 14 });
      } else if (prop.kind === 'bonsai') {
        this.hitboxes.push({ x: prop.x + 6, y: prop.sortY - 12, width: 24, height: 12 });
      } else if (prop.kind === 'streetlamp') {
        this.hitboxes.push({ x: prop.x + 8, y: prop.sortY - 10, width: 14, height: 10 });
      } else {
        this.hitboxes.push({ x: prop.x + 10, y: prop.sortY - 10, width: 18, height: 10 });
      }
    }
  }

  public getCollisionHitboxes(): readonly TanookiColliderBox[] {
    return this.hitboxes;
  }

  /**
   * Camada 1: Renderiza o piso pavimentado da Pista de Skate do Tanuki em (96, 56)
   * com linhas amarelas/brancas e quarter-pipes sombreados em madeira clara.
   */
  public renderGroundArena(ctx: CanvasRenderingContext2D, camera: Camera): void {
    const drawX = Math.round(this.skateArenaX - camera.x);
    const drawY = Math.round(this.skateArenaY - camera.y);

    if (
      drawX + this.skateArenaW < -48 ||
      drawX > 848 ||
      drawY + this.skateArenaH < -48 ||
      drawY > 498
    ) {
      return;
    }

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.skateArenaSprite, drawX, drawY, this.skateArenaW, this.skateArenaH);
    ctx.restore();
  }

  /**
   * Camada 2: Fachadas das 6 Machiyas, Funbox central (#bdc3c7), Pilares do Pórtico,
   * letreiros néon, jidōhanbaiki, estátuas do Tanuki e mobiliário urbano com Y-Sorting.
   */
  public getYSortableEntities(
    camera: Camera,
    questFlags: TanookiQuestFlags = {}
  ): YSortableEntity[] {
    const { isRamenChefComplete = false } = questFlags;
    const entities: YSortableEntity[] = [];

    // 1. Rampa central Funbox com corrimão metálico brilhante (#bdc3c7)
    const fW = this.funboxSprite.width * PIXEL_SCALE;
    const fH = this.funboxSprite.height * PIXEL_SCALE;
    const fTopY = this.funboxSortY - fH;
    entities.push({
      id: 'tanooki_skate_funbox',
      x: this.funboxX,
      y: fTopY,
      width: fW,
      height: fH,
      sortY: this.funboxSortY,
      hitbox: {
        offsetX: 10,
        offsetY: fH - 34,
        width: fW - 20,
        height: 30,
      },
      shadowRadiusX: 46,
      render: (ctx) => {
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(
          this.funboxSprite,
          Math.round(this.funboxX - camera.x),
          Math.round(fTopY - camera.y),
          fW,
          fH
        );
        ctx.restore();
      },
    });

    // 2. Pilares Norte e Sul do Pórtico Oeste da Pista
    const pW = this.porticoPillarSprite.width * PIXEL_SCALE;
    const pH = this.porticoPillarSprite.height * PIXEL_SCALE;
    for (const pillar of [
      { id: 'tanooki_portico_n', x: this.porticoLeftX, sortY: this.porticoLeftSortY },
      { id: 'tanooki_portico_s', x: this.porticoRightX, sortY: this.porticoRightSortY },
    ]) {
      const topY = pillar.sortY - pH;
      entities.push({
        id: pillar.id,
        x: pillar.x,
        y: topY,
        width: pW,
        height: pH,
        sortY: pillar.sortY,
        hitbox: { offsetX: 4, offsetY: pH - 14, width: 22, height: 14 },
        occludable: true,
        shadowRadiusX: 14,
        render: (ctx) => {
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(
            this.porticoPillarSprite,
            Math.round(pillar.x - camera.x),
            Math.round(topY - camera.y),
            pW,
            pH
          );
          ctx.restore();
        },
      });
    }

    // 3. Fachadas e paredes das 6 casas Machiya e lojas de rua
    const bW = 64 * PIXEL_SCALE;
    const bH = 54 * PIXEL_SCALE;
    for (const b of this.buildings) {
      const sprite = this.buildingBaseSprites[b.kind];
      const topY = b.sortY - bH;
      const hitbox: EntityHitbox = {
        offsetX: 12,
        offsetY: bH - 54,
        width: bW - 24,
        height: 50,
      };
      entities.push({
        id: b.id,
        x: b.x,
        y: topY,
        width: bW,
        height: bH,
        sortY: b.sortY,
        hitbox,
        occludable: true,
        skipContactShadow: true,
        render: (ctx, timeMs) => {
          const bx = Math.round(b.x - camera.x);
          const by = Math.round(topY - camera.y);
          ctx.save();
          ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
          ctx.fillRect(bx + 10, by + bH - 8, bW - 20, 10);
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(sprite, bx, by, bW, bH);

          // Letreiro néon vertical montado na fachada (brilho máximo constante na Loja de Ramen após Missão 4/22)
          if (b.neonColor && b.neonOffsetX !== undefined) {
            const neonSprite = this.neonSprites[b.neonColor];
            const nW = neonSprite.width * PIXEL_SCALE;
            const nH = neonSprite.height * PIXEL_SCALE;
            const isMaxRamen = b.id === 'tanooki_ramen_shop' && isRamenChefComplete;
            if (isMaxRamen) {
              ctx.fillStyle = 'rgba(0, 245, 212, 0.35)';
              ctx.fillRect(bx + b.neonOffsetX - 3, by + 31, nW + 6, nH + 6);
              ctx.globalAlpha = 1;
            } else {
              const phase = b.neonPhase ?? 0;
              const blink = Math.sin(timeMs * 0.011 + phase);
              const microFlicker = Math.sin(timeMs * 0.043 + phase * 2.1) > 0.94 ? 0.45 : 1;
              ctx.globalAlpha = (0.82 + blink * 0.16) * microFlicker;
            }
            ctx.drawImage(neonSprite, bx + b.neonOffsetX, by + 34, nW, nH);
          }
          ctx.restore();
        },
      });
    }

    // 3b. Balcão frontal da Loja de Ramen com tigelas de caldo (emite vapor contínuo após Missão 4/22)
    const rcW = this.ramenCounterBowlsSprite.width * PIXEL_SCALE;
    const rcH = this.ramenCounterBowlsSprite.height * PIXEL_SCALE;
    const rcTopY = TANOOKI_RAMEN_SHOP_STEAM_ANCHOR.sortY - rcH;
    entities.push({
      id: 'tanooki_ramen_counter_bowls',
      x: TANOOKI_RAMEN_SHOP_STEAM_ANCHOR.x,
      y: rcTopY,
      width: rcW,
      height: rcH,
      sortY: TANOOKI_RAMEN_SHOP_STEAM_ANCHOR.sortY,
      hitbox: {
        offsetX: 4,
        offsetY: rcH - 14,
        width: rcW - 8,
        height: 14,
      },
      shadowRadiusX: 18,
      render: (ctx, timeMs) => {
        const rx = Math.round(TANOOKI_RAMEN_SHOP_STEAM_ANCHOR.x - camera.x);
        const ry = Math.round(rcTopY - camera.y);
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(this.ramenCounterBowlsSprite, rx, ry, rcW, rcH);

        if (isRamenChefComplete) {
          for (let s = 0; s < 4; s++) {
            const prog = ((timeMs * 0.001 + s * 0.25) % 1);
            const sx = rx + 10 + (s % 2) * 18 + Math.round(Math.sin(prog * 6 + s) * 3);
            const sy = ry + 6 - Math.round(prog * 22);
            const alpha = Math.max(0, 0.78 - prog * 0.78);
            ctx.fillStyle = `rgba(255, 251, 235, ${alpha})`;
            ctx.fillRect(sx, sy, 4, 4);
            ctx.fillStyle = `rgba(253, 224, 71, ${alpha * 0.6})`;
            ctx.fillRect(sx + 1, sy - 2, 2, 2);
          }
        }
        ctx.restore();
      },
    });

    // 4. Máquinas de venda automática (Jidōhanbaiki) encostadas às fachadas
    const vW = 14 * PIXEL_SCALE;
    const vH = 22 * PIXEL_SCALE;
    for (const v of this.vendingMachines) {
      const sprite = this.vendingSprites[v.variant];
      const topY = v.sortY - vH;
      entities.push({
        id: v.id,
        x: v.x,
        y: topY,
        width: vW,
        height: vH,
        sortY: v.sortY,
        hitbox: { offsetX: 4, offsetY: vH - 16, width: vW - 8, height: 16 },
        shadowRadiusX: 18,
        render: (ctx) => {
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(
            sprite,
            Math.round(v.x - camera.x),
            Math.round(topY - camera.y),
            vW,
            vH
          );
          ctx.restore();
        },
      });
    }

    // 5. Estátuas de Tanuki e mobiliário urbano
    for (const prop of this.urbanProps) {
      const sprite =
        prop.kind === 'tanuki_statue'
          ? this.tanukiStatueSprite
          : prop.kind === 'bench'
          ? this.benchSprite
          : prop.kind === 'bonsai'
          ? this.bonsaiSprite
          : prop.kind === 'streetlamp'
          ? this.streetlampSprite
          : this.skateSignSprite;

      const w = sprite.width * PIXEL_SCALE;
      const h = sprite.height * PIXEL_SCALE;
      const topY = prop.sortY - h;

      const hitbox: EntityHitbox =
        prop.kind === 'bench'
          ? { offsetX: 4, offsetY: h - 14, width: 46, height: 14 }
          : prop.kind === 'tanuki_statue'
          ? { offsetX: 6, offsetY: h - 14, width: 30, height: 14 }
          : prop.kind === 'bonsai'
          ? { offsetX: 6, offsetY: h - 12, width: 24, height: 12 }
          : prop.kind === 'streetlamp'
          ? { offsetX: 8, offsetY: h - 10, width: 14, height: 10 }
          : { offsetX: 10, offsetY: h - 10, width: 18, height: 10 };

      entities.push({
        id: prop.id,
        x: prop.x,
        y: topY,
        width: w,
        height: h,
        sortY: prop.sortY,
        hitbox,
        occludable: prop.kind === 'streetlamp' || prop.kind === 'tanuki_statue',
        shadowRadiusX: prop.kind === 'bench' ? 24 : 15,
        render: (ctx) => {
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(
            sprite,
            Math.round(prop.x - camera.x),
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
   * Camada 3 (Overhang): Telhados curvos kawara das 6 Machiyas (com transparência automática 0.72),
   * arco superior do Pórtico do Skate Park com bandeirinhas e fiadas de lanternas Chōchin balançando ao vento.
   */
  public renderOverhangs(
    ctx: CanvasRenderingContext2D,
    camera: Camera,
    playerWorldPos: { x: number; y: number },
    timeMs: number,
    questFlags: TanookiQuestFlags = {}
  ): void {
    const playerBox = {
      x: playerWorldPos.x,
      y: playerWorldPos.y - 6,
      width: 32,
      height: 38,
    };

    // 1. Telhados curvos kawara das 6 Machiyas
    const roofW = this.buildingRoofSprite.width * PIXEL_SCALE; // 204px
    const roofH = this.buildingRoofSprite.height * PIXEL_SCALE; // 90px
    const baseH = 54 * PIXEL_SCALE;

    for (const b of this.buildings) {
      const roofX = b.x - 6;
      const roofY = b.sortY - baseH - 26;
      const drawX = Math.round(roofX - camera.x);
      const drawY = Math.round(roofY - camera.y);

      if (drawX + roofW < -48 || drawX > 848 || drawY + roofH < -48 || drawY > 498) continue;

      const isBehindRoof =
        playerWorldPos.y + 32 < b.sortY &&
        RenderPipeline.boxesOverlap(playerBox, {
          x: roofX,
          y: roofY,
          width: roofW,
          height: roofH,
        });

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      if (isBehindRoof) {
        ctx.globalAlpha = 0.72;
      }
      ctx.drawImage(this.buildingRoofSprite, drawX, drawY, roofW, roofH);
      ctx.restore();
    }

    // 2. Arco superior do Pórtico Oeste da Pista de Skate
    const archW = this.porticoArchSprite.width * PIXEL_SCALE;
    const archH = this.porticoArchSprite.height * PIXEL_SCALE;
    const archDrawX = Math.round(this.porticoOverheadX - camera.x);
    const archDrawY = Math.round(this.porticoOverheadY - camera.y);

    if (archDrawX + archW >= -48 && archDrawX <= 848 && archDrawY + archH >= -48 && archDrawY <= 498) {
      const isUnderPortico = RenderPipeline.boxesOverlap(playerBox, {
        x: this.porticoOverheadX,
        y: this.porticoOverheadY,
        width: archW,
        height: archH,
      });

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      if (isUnderPortico) {
        ctx.globalAlpha = 0.72;
      }
      ctx.drawImage(this.porticoArchSprite, archDrawX, archDrawY, archW, archH);
      ctx.restore();
    }

    // 3. Fiadas de lanternas Chōchin atravessando as ruas com balanço animado
    // (Quando Missão 6/22 ou bioma festivo concluído, iluminam em brilho máximo néon/dourado)
    const isNeonGarlandsLit = Boolean(questFlags.isNeonArtisanComplete);
    const isCelebrated = Boolean(questFlags.isBiomeCelebrated);
    for (const str of this.chochinStrings) {
      const sx1 = Math.round(str.x1 - camera.x);
      const sy1 = Math.round(str.y1 - camera.y);
      const sx2 = Math.round(str.x2 - camera.x);
      const sy2 = Math.round(str.y2 - camera.y);

      if (
        Math.max(sx1, sx2) < -48 ||
        Math.min(sx1, sx2) > 848 ||
        Math.max(sy1, sy2) + str.sag < -48 ||
        Math.min(sy1, sy2) > 498
      ) {
        continue;
      }

      const windSwing = Math.sin(timeMs * 0.0024 + str.phase) * 4.5;
      const midX = (sx1 + sx2) * 0.5 + windSwing * 0.6;
      const midY = (sy1 + sy2) * 0.5 + str.sag;

      ctx.save();
      ctx.strokeStyle = isNeonGarlandsLit || isCelebrated ? '#475569' : '#292524';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx1, sy1);
      ctx.quadraticCurveTo(midX, midY, sx2, sy2);
      ctx.stroke();

      for (let i = 1; i <= str.lanternCount; i++) {
        const t = i / (str.lanternCount + 1);
        const inv = 1 - t;
        const lx = Math.round(inv * inv * sx1 + 2 * inv * t * midX + t * t * sx2);
        const ly = Math.round(inv * inv * sy1 + 2 * inv * t * midY + t * t * sy2);
        const localSwing = Math.round(Math.sin(timeMs * 0.0032 + str.phase + i * 0.7) * 2.2);

        if (isNeonGarlandsLit) {
          const isPink = i % 2 === 1;
          const shimmer = Math.sin(timeMs * 0.007 + str.phase + i) > 0;
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(lx + localSwing - 4, ly, 8, 3);
          ctx.fillRect(lx + localSwing - 4, ly + 13, 8, 2);
          ctx.fillStyle = '#facc15';
          ctx.fillRect(lx + localSwing - 3, ly + 2, 6, 1);

          ctx.fillStyle = isPink ? '#ff007f' : '#00f5d4';
          ctx.fillRect(lx + localSwing - 6, ly + 2, 12, 11);
          ctx.fillStyle = isPink ? '#ff70b8' : '#67e8f9';
          ctx.fillRect(lx + localSwing - 4, ly + 4, 8, 7);
          ctx.fillStyle = shimmer ? '#ffffff' : isPink ? '#fef08a' : '#ecfeff';
          ctx.fillRect(lx + localSwing - 2, ly + 5, 4, 5);
        } else if (isCelebrated) {
          // Lanternas festivas iluminadas (ouro quente + coral + ciano)
          const shimmer = Math.sin(timeMs * 0.006 + str.phase + i) > 0;
          ctx.fillStyle = '#1e272e';
          ctx.fillRect(lx + localSwing - 4, ly, 8, 3);
          ctx.fillRect(lx + localSwing - 4, ly + 13, 8, 2);
          ctx.fillStyle = '#fde047';
          ctx.fillRect(lx + localSwing - 3, ly + 2, 6, 1);
          ctx.fillStyle = i % 2 === 1 ? '#fb923c' : '#f43f5e';
          ctx.fillRect(lx + localSwing - 6, ly + 2, 12, 11);
          ctx.fillStyle = '#fde047';
          ctx.fillRect(lx + localSwing - 4, ly + 4, 8, 7);
          ctx.fillStyle = shimmer ? '#ffffff' : '#fef9c3';
          ctx.fillRect(lx + localSwing - 2, ly + 5, 4, 5);
        } else {
          ctx.fillStyle = '#1e272e';
          ctx.fillRect(lx + localSwing - 4, ly, 8, 3);
          ctx.fillRect(lx + localSwing - 4, ly + 13, 8, 2);
          ctx.fillStyle = '#e63946';
          ctx.fillRect(lx + localSwing - 6, ly + 2, 12, 11);
          ctx.fillStyle = '#ffb703';
          ctx.fillRect(lx + localSwing - 3, ly + 4, 6, 7);
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(lx + localSwing - 1, ly + 5, 2, 4);
        }
      }

      ctx.restore();
    }
  }

  /**
   * Camada 4: Halos luminosos para letreiros néon, vitrines de jidōhanbaiki, lanternas Chōchin e postes,
   * além dos efeitos vivos de recompensa das Missões 4/22, 5/22 e 6/22.
   */
  public renderLayer4Glows(
    ctx: CanvasRenderingContext2D,
    camera: Camera,
    currentBiome: BiomeZone,
    timeMs: number,
    questFlags: TanookiQuestFlags = {}
  ): void {
    if (currentBiome !== BiomeZone.CIDADE_TANOOKI && camera.x < 70 * 48) return;

    const {
      isRamenChefComplete = false,
      isSkaterPontaComplete = false,
      isNeonArtisanComplete = false,
      isBiomeCelebrated = false,
    } = questFlags;
    ctx.save();

    // 1. Halos das lanternas Chōchin (ampliados em néon rosa & ciano ou brilho dourado festivo)
    const chochinWarmStamp = getTanookiHaloStamp(isBiomeCelebrated ? 26 : 20, '255, 183, 3', '230, 57, 70');
    const chochinPinkStamp = getTanookiHaloStamp(30, '255, 0, 127', '255, 0, 127');
    const chochinCyanStamp = getTanookiHaloStamp(30, '0, 245, 212', '0, 245, 212');

    for (const str of this.chochinStrings) {
      const sx1 = str.x1 - camera.x;
      const sy1 = str.y1 - camera.y;
      const sx2 = str.x2 - camera.x;
      const sy2 = str.y2 - camera.y;
      if (Math.max(sx1, sx2) < -60 || Math.min(sx1, sx2) > 860) continue;

      const windSwing = Math.sin(timeMs * 0.0024 + str.phase) * 4.5;
      const midX = (sx1 + sx2) * 0.5 + windSwing * 0.6;
      const midY = (sy1 + sy2) * 0.5 + str.sag;

      for (let i = 1; i <= str.lanternCount; i++) {
        const t = i / (str.lanternCount + 1);
        const inv = 1 - t;
        const lx = inv * inv * sx1 + 2 * inv * t * midX + t * t * sx2;
        const ly = inv * inv * sy1 + 2 * inv * t * midY + t * t * sy2 + 8;

        if (isNeonArtisanComplete) {
          const pulse = 0.44 + Math.sin(timeMs * 0.007 + str.phase + i) * 0.08;
          ctx.globalAlpha = pulse;
          ctx.drawImage(
            i % 2 === 1 ? chochinPinkStamp : chochinCyanStamp,
            Math.round(lx - 30),
            Math.round(ly - 30)
          );
        } else {
          const radius = isBiomeCelebrated ? 26 : 20;
          ctx.globalAlpha = isBiomeCelebrated ? 0.44 : 0.24;
          ctx.drawImage(chochinWarmStamp, Math.round(lx - radius), Math.round(ly - radius));
        }
      }
    }

    if (isNeonArtisanComplete) {
      const plazaX = 96 * 48 + 24 - camera.x;
      const plazaY = 49 * 48 + 24 - camera.y;
      if (plazaX > -80 && plazaX < 880 && plazaY > -80 && plazaY < 530) {
        const plazaStamp = getTanookiHaloStamp(48, '255, 0, 127', '0, 245, 212');
        ctx.globalAlpha = 0.22 + Math.sin(timeMs * 0.005) * 0.06;
        ctx.drawImage(plazaStamp, Math.round(plazaX - 48), Math.round(plazaY - 48));
      }
    }

    // 2. Halos néon nas lojas + brilho das jidōhanbaiki
    const bH = 54 * PIXEL_SCALE;
    for (const b of this.buildings) {
      if (!b.neonColor || b.neonOffsetX === undefined) continue;
      const nx = b.x - camera.x + b.neonOffsetX + 12;
      const ny = b.sortY - bH - camera.y + 58;
      if (nx < -60 || nx > 860 || ny < -60 || ny > 510) continue;

      const isMaxRamen = b.id === 'tanooki_ramen_shop' && isRamenChefComplete;
      const pulse = 0.72 + Math.sin(timeMs * 0.011 + (b.neonPhase ?? 0)) * 0.22;
      const rgb =
        b.neonColor === 'cyan'
          ? '0, 245, 212'
          : b.neonColor === 'magenta'
          ? '255, 0, 127'
          : '254, 228, 64';
      const radius = isMaxRamen ? 52 : 34;
      const neonStamp = getTanookiHaloStamp(radius, rgb, rgb);
      ctx.globalAlpha = isMaxRamen ? 0.52 : 0.26 * pulse;
      ctx.drawImage(neonStamp, Math.round(nx - radius), Math.round(ny - radius));
    }

    // 2b. Vapor quente subindo na Loja de Ramen após concluir Missão 4/22
    if (isRamenChefComplete) {
      const counterX = TANOOKI_RAMEN_SHOP_STEAM_ANCHOR.x - camera.x + 24;
      const counterY = TANOOKI_RAMEN_SHOP_STEAM_ANCHOR.sortY - camera.y - 12;
      if (counterX > -60 && counterX < 860 && counterY > -60 && counterY < 510) {
        const warmStamp = getTanookiHaloStamp(30, '255, 183, 3', '255, 183, 3');
        ctx.globalAlpha = 0.28;
        ctx.drawImage(warmStamp, Math.round(counterX - 30), Math.round(counterY - 30));

        for (let i = 0; i < 6; i++) {
          const p = ((timeMs * 0.00075 + i * 0.17) % 1);
          const sx = Math.round(counterX - 12 + (i % 3) * 12 + Math.sin(p * 6 + i) * 5);
          const sy = Math.round(counterY - p * 36);
          const alpha = Math.sin(p * Math.PI) * 0.55;
          ctx.globalAlpha = alpha;
          ctx.fillStyle = '#fffbeb';
          ctx.fillRect(sx, sy, 5, 4);
        }
      }
    }

    // 2c. Brilho ciano no coping da rampa lateral enquanto Ponta executa kickflips (Missão 5/22)
    if (isSkaterPontaComplete) {
      const rampGlowX = this.skateArenaX + 39 * PIXEL_SCALE - camera.x;
      const rampGlowY = this.skateArenaY + 116 * PIXEL_SCALE - camera.y;
      if (rampGlowX > -60 && rampGlowX < 860 && rampGlowY > -60 && rampGlowY < 510) {
        const skateStamp = getTanookiHaloStamp(32, '0, 245, 212', '139, 92, 246');
        ctx.globalAlpha = 0.22 + Math.sin(timeMs * 0.006) * 0.08;
        ctx.drawImage(skateStamp, Math.round(rampGlowX - 32), Math.round(rampGlowY - 32));
      }
    }

    const vendingStamp = getTanookiHaloStamp(26, '186, 230, 253', '186, 230, 253');
    ctx.globalAlpha = 0.25;
    for (const v of this.vendingMachines) {
      const vx = v.x - camera.x + 21;
      const vy = v.sortY - 34 - camera.y;
      if (vx < -50 || vx > 850 || vy < -50 || vy > 500) continue;
      ctx.drawImage(vendingStamp, Math.round(vx - 26), Math.round(vy - 26));
    }

    // 3. Postes retro
    const lampStamp = getTanookiHaloStamp(28, '253, 224, 71', '253, 224, 71');
    for (const prop of this.urbanProps) {
      if (prop.kind !== 'streetlamp') continue;
      const lx = prop.x - camera.x + 15;
      const ly = prop.sortY - 78 - camera.y;
      if (lx < -50 || lx > 850 || ly < -50 || ly > 500) continue;
      const pulse = 0.8 + Math.sin(timeMs * 0.005 + prop.phase) * 0.15;
      ctx.globalAlpha = 0.28 * pulse;
      ctx.drawImage(lampStamp, Math.round(lx - 28), Math.round(ly - 28));
    }

    ctx.restore();
  }

  // =========================================================================
  // SPRITES PIXEL-ART 16-BITS (CACHE OFFSCREEN @ 3x)
  // =========================================================================

  /**
   * Arena da Pista de Skate do Tanuki (160x128 px internos -> 480x384 px).
   * Piso pavimentado com linhas amarelas/brancas e quarter-pipes sombreados (#d4a373, #a97142).
   */
  private buildSkateArenaSprite(): HTMLCanvasElement {
    const W = 160;
    const H = 128;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Meio-fio externo da praça de skate
    px(ctx, 2, 2, W - 4, H - 4, '#1e293b');
    px(ctx, 4, 4, W - 8, H - 8, '#475569');
    px(ctx, 6, 6, W - 12, H - 12, '#334155');

    // Juntas sutis de concreto
    for (let x = 22; x < W - 12; x += 22) {
      px(ctx, x, 14, 1, H - 24, '#293548');
    }
    for (let y = 20; y < H - 12; y += 22) {
      px(ctx, 14, y, W - 24, 1, '#293548');
    }

    // Linhas de pista amarelas e brancas
    px(ctx, 12, 16, W - 28, 2, '#facc15');
    px(ctx, 12, H - 12, W - 28, 2, '#facc15');
    px(ctx, W - 16, 16, 2, H - 28, '#facc15');
    // Abertura oeste para o pórtico
    px(ctx, 10, 16, 2, 22, '#ffffff');
    px(ctx, 10, 88, 2, 28, '#ffffff');

    // Setas de direção brancas pintadas no asfalto
    const drawChevron = (cx: number, cy: number) => {
      px(ctx, cx, cy, 4, 2, '#f8fafc');
      px(ctx, cx + 2, cy - 2, 3, 2, '#f8fafc');
      px(ctx, cx + 2, cy + 2, 3, 2, '#f8fafc');
    };
    drawChevron(26, 60);
    drawChevron(46, 60);
    drawChevron(120, 96);

    // Quarter-pipe Norte (madeira clara #d4a373 / #a97142 sombreada em perspetiva top-down)
    px(ctx, 14, 5, W - 26, 3, '#1e272e');
    px(ctx, 15, 6, W - 28, 2, '#bdc3c7'); // coping metálico brilhante
    px(ctx, 15, 8, W - 28, 4, '#a97142');
    px(ctx, 15, 12, W - 28, 5, '#d4a373');
    px(ctx, 15, 17, W - 28, 2, '#e9c496');
    for (let sx = 24; sx < W - 20; sx += 14) {
      px(ctx, sx, 8, 1, 11, '#8c5a32');
    }

    // Quarter-pipe Leste
    px(ctx, W - 10, 14, 3, H - 24, '#1e272e');
    px(ctx, W - 11, 15, 2, H - 26, '#bdc3c7');
    px(ctx, W - 15, 15, 4, H - 26, '#a97142');
    px(ctx, W - 19, 15, 4, H - 26, '#d4a373');
    for (let sy = 22; sy < H - 18; sy += 14) {
      px(ctx, W - 19, sy, 8, 1, '#8c5a32');
    }

    // Quarter-pipe pequeno no canto Sudoeste
    px(ctx, 18, H - 14, 42, 8, '#a97142');
    px(ctx, 18, H - 15, 42, 4, '#d4a373');
    px(ctx, 18, H - 8, 42, 2, '#bdc3c7');

    // Brasão pintado de folha Tanuki no chão perto da zona do Campeão
    px(ctx, 74, 86, 12, 8, '#145a32');
    px(ctx, 76, 87, 8, 6, '#27ae60');
    px(ctx, 79, 88, 2, 6, '#a3e635');

    return canvas;
  }

  /**
   * Rampa central Funbox em madeira clara (#d4a373, #a97142) com corrimão metálico brilhante (#bdc3c7).
   */
  private buildFunboxSprite(): HTMLCanvasElement {
    const W = 44;
    const H = 22;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Rampa esquerda
    px(ctx, 2, 7, 10, 12, '#7f4f24');
    px(ctx, 3, 6, 9, 10, '#a97142');
    px(ctx, 5, 7, 7, 8, '#d4a373');
    // Plataforma plana central
    px(ctx, 12, 4, 20, 15, '#7f4f24');
    px(ctx, 12, 4, 20, 11, '#d4a373');
    px(ctx, 13, 5, 18, 9, '#e9c496');
    // Rampa direita
    px(ctx, 32, 7, 10, 12, '#7f4f24');
    px(ctx, 32, 6, 9, 10, '#a97142');
    px(ctx, 32, 7, 7, 8, '#d4a373');

    // Tábuas e parafusos
    for (let x = 14; x < 31; x += 4) {
      px(ctx, x, 5, 1, 9, '#b07d4f');
    }

    // Corrimão metálico brilhante (#bdc3c7) no topo do Funbox
    px(ctx, 10, 13, 2, 4, '#64748b');
    px(ctx, 32, 13, 2, 4, '#64748b');
    px(ctx, 8, 8, 28, 3, '#475569');
    px(ctx, 8, 8, 28, 2, '#bdc3c7');
    px(ctx, 9, 8, 26, 1, '#f8fafc'); // reflexo metálico

    return canvas;
  }

  private buildPorticoPillarSprite(): HTMLCanvasElement {
    const W = 10;
    const H = 34;
    const { canvas, ctx } = createPixelBuffer(W, H);

    px(ctx, 2, 2, 6, 30, '#1e272e');
    px(ctx, 3, 2, 4, 29, '#c0392b');
    px(ctx, 3, 3, 2, 27, '#e74c3c');
    px(ctx, 1, 29, 8, 4, '#475569');
    px(ctx, 2, 29, 6, 2, '#94a3b8');
    px(ctx, 2, 10, 6, 2, '#f1c40f');

    return canvas;
  }

  /**
   * Arco superior do pórtico oeste da Pista de Skate com bandeiras triangulares coloridas e emblema de skate + folha Tanuki.
   */
  private buildPorticoArchSprite(): HTMLCanvasElement {
    const W = 24;
    const H = 82;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Vigas verticais de ligação e faixa superior
    px(ctx, 7, 4, 10, 74, '#1e272e');
    px(ctx, 8, 5, 8, 72, '#c0392b');
    px(ctx, 9, 6, 3, 70, '#e74c3c');
    px(ctx, 6, 4, 12, 4, '#f1c40f');
    px(ctx, 6, 74, 12, 4, '#f1c40f');

    // Placa central urbana com emblema de skate e folha Tanuki
    px(ctx, 2, 28, 20, 26, '#1e272e');
    px(ctx, 3, 29, 18, 24, '#2c3e50');
    px(ctx, 4, 30, 16, 22, '#34495e');
    // Shape do skate em pixel art
    px(ctx, 5, 36, 14, 4, '#d4a373');
    px(ctx, 7, 40, 2, 2, '#00f5d4');
    px(ctx, 15, 40, 2, 2, '#00f5d4');
    // Folha verde Tanuki acima do skate
    px(ctx, 10, 31, 5, 4, '#2ecc71');
    px(ctx, 11, 32, 3, 2, '#a3e635');

    // Bandeiras triangulares coloridas ao longo do arco
    const flagColors = ['#facc15', '#00f5d4', '#ff007f', '#2ecc71'];
    for (let i = 0; i < 4; i++) {
      const fy = 10 + i * 4;
      px(ctx, 16, fy, 4, 3, flagColors[i % flagColors.length]);
      px(ctx, 16, fy + 44, 4, 3, flagColors[(i + 2) % flagColors.length]);
    }

    return canvas;
  }

  /**
   * Fachadas das casas Machiya e lojas (64x54 px internos -> 192x162 px).
   * Madeira escura (#4a3525), treliças, cortinas noren (#1d3557 / vermelho) e toldos listrados.
   */
  private buildMachiyaBaseSprite(kind: MachiyaBuildingSpec['kind']): HTMLCanvasElement {
    const W = 64;
    const H = 54;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Base em pedra de rua
    px(ctx, 3, 47, 58, 6, '#334155');
    px(ctx, 4, 48, 56, 4, '#64748b');

    // Estrutura de madeira escura (#4a3525) e estuque creme
    px(ctx, 4, 14, 56, 35, '#2c1e14');
    px(ctx, 6, 15, 52, 33, '#4a3525');
    px(ctx, 8, 16, 48, 13, '#e7dccb'); // piso superior reboco

    // Treliças superiores (kōshi)
    for (let wx = 12; wx <= 44; wx += 14) {
      px(ctx, wx, 18, 9, 8, '#3b281a');
      px(ctx, wx + 1, 19, 7, 6, '#fde68a');
      px(ctx, wx + 3, 19, 1, 6, '#4a3525');
      px(ctx, wx + 5, 19, 1, 6, '#4a3525');
    }

    // Pilares de madeira escura
    px(ctx, 6, 15, 3, 34, '#362417');
    px(ctx, 55, 15, 3, 34, '#362417');
    px(ctx, 29, 29, 3, 20, '#362417');

    // Toldo listrado acima da entrada térrea
    const awningColor =
      kind === 'ramen'
        ? '#c0392b'
        : kind === 'tea'
        ? '#1e8449'
        : kind === 'skate'
        ? '#7c3aed'
        : kind === 'dango'
        ? '#d97706'
        : '#334155';
    px(ctx, 5, 27, 54, 5, '#1e272e');
    for (let ax = 6; ax < 58; ax += 4) {
      px(ctx, ax, 28, 3, 4, ((ax - 6) / 4) % 2 === 0 ? awningColor : '#f8fafc');
    }

    // Vitrine iluminada à direita
    px(ctx, 34, 34, 19, 12, '#2c1e14');
    px(ctx, 35, 35, 17, 10, '#fef3c7');
    for (let lx = 38; lx < 50; lx += 3) {
      px(ctx, lx, 35, 1, 10, '#6d4c41');
    }

    // Entrada com cortinas Noren (#1d3557 azul índigo ou #c0392b vermelho com símbolos brancos)
    px(ctx, 11, 33, 16, 16, '#1c1917');
    px(ctx, 12, 39, 14, 10, '#44403c'); // sombra interior
    const norenColor = kind === 'ramen' || kind === 'dango' ? '#c0392b' : '#1d3557';
    for (let nx = 11; nx < 27; nx += 5) {
      px(ctx, nx, 32, 4, 9, norenColor);
      px(ctx, nx + 1, 35, 2, 2, '#ffffff'); // símbolo branco tradicional
    }

    // Detalhe característico por tipo de loja
    if (kind === 'skate') {
      // Skates expostos na vitrine
      px(ctx, 37, 37, 3, 7, '#00f5d4');
      px(ctx, 42, 37, 3, 7, '#ff007f');
      px(ctx, 47, 37, 3, 7, '#fee440');
    } else if (kind === 'ramen') {
      px(ctx, 38, 39, 10, 4, '#ef4444');
    } else if (kind === 'dango') {
      px(ctx, 38, 38, 3, 3, '#f472b6');
      px(ctx, 42, 38, 3, 3, '#fef08a');
      px(ctx, 46, 38, 3, 3, '#4ade80');
    }

    return canvas;
  }

  /**
   * Telhado curvo de telhas kawara para Machiyas (68x30 px internos -> 204x90 px, Camada 3 Overhang).
   */
  private buildMachiyaRoofSprite(): HTMLCanvasElement {
    const W = 68;
    const H = 30;
    const { canvas, ctx } = createPixelBuffer(W, H);

    for (let row = 0; row < 20; row++) {
      const shrink = Math.round((1 - row / 19) * 8);
      const y = 6 + row;
      px(ctx, 2 + shrink, y, W - 4 - shrink * 2, 1, '#1a252f');
      px(ctx, 3 + shrink, y, W - 6 - shrink * 2, 1, row % 3 === 0 ? '#34495e' : '#2c3e50');
    }

    // Filetes verticais das telhas curvas
    for (let x = 8; x < W - 8; x += 5) {
      px(ctx, x, 9, 1, 16, '#485e74');
    }

    // Cumeeira superior e beiral inferior
    px(ctx, 8, 4, W - 16, 4, '#1a252f');
    px(ctx, 9, 5, W - 18, 2, '#64748b');
    px(ctx, 1, 25, W - 2, 3, '#1a252f');
    px(ctx, 2, 25, W - 4, 1, '#5d6d7e');
    // Pontas douradas nas extremidades da cumeeira
    px(ctx, 7, 3, 3, 4, '#f1c40f');
    px(ctx, W - 10, 3, 3, 4, '#f1c40f');

    return canvas;
  }

  private buildNeonSignSprite(
    glowHex: string,
    bgHex: string,
    motif: 'ramen' | 'skate' | 'tea'
  ): HTMLCanvasElement {
    const W = 8;
    const H = 18;
    const { canvas, ctx } = createPixelBuffer(W, H);

    px(ctx, 0, 0, W, H, '#0f172a');
    px(ctx, 1, 1, W - 2, H - 2, bgHex);
    px(ctx, 1, 1, W - 2, 1, glowHex);
    px(ctx, 1, H - 2, W - 2, 1, glowHex);

    // Glifos néon em pixel art
    px(ctx, 2, 4, 4, 1, glowHex);
    px(ctx, 3, 5, 2, 3, glowHex);
    if (motif === 'skate') {
      px(ctx, 2, 10, 4, 2, '#ffffff');
      px(ctx, 2, 13, 1, 2, glowHex);
      px(ctx, 5, 13, 1, 2, glowHex);
    } else {
      px(ctx, 2, 10, 4, 1, glowHex);
      px(ctx, 2, 12, 4, 1, '#ffffff');
      px(ctx, 3, 14, 2, 2, glowHex);
    }

    return canvas;
  }

  private buildVendingMachineSprite(bodyHex: string, hiHex: string): HTMLCanvasElement {
    const W = 14;
    const H = 22;
    const { canvas, ctx } = createPixelBuffer(W, H);

    px(ctx, 1, 1, 12, 20, '#0f172a');
    px(ctx, 2, 2, 10, 18, bodyHex);
    px(ctx, 2, 2, 2, 18, hiHex);

    // Vitrine iluminada com fileiras de latas
    px(ctx, 3, 4, 8, 9, '#e0f2fe');
    px(ctx, 4, 5, 2, 2, '#ef4444');
    px(ctx, 7, 5, 2, 2, '#22c55e');
    px(ctx, 4, 8, 2, 2, '#facc15');
    px(ctx, 7, 8, 2, 2, '#38bdf8');
    px(ctx, 4, 11, 5, 1, '#94a3b8');

    // Painel de moedas + bandeja de retirada
    px(ctx, 9, 14, 2, 3, '#f8fafc');
    px(ctx, 3, 15, 5, 4, '#1e293b');
    px(ctx, 4, 16, 3, 2, '#0f172a');

    return canvas;
  }

  /**
   * Estátua tradicional de cerâmica do Tanuki com chapéu de palha e garrafa de saquê (14x19 px internos).
   */
  private buildTanukiStatueSprite(): HTMLCanvasElement {
    const W = 14;
    const H = 19;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Pedestal de pedra
    px(ctx, 2, 15, 10, 3, '#475569');
    px(ctx, 3, 15, 8, 2, '#94a3b8');

    // Corpo em cerâmica marrom Shigaraki
    px(ctx, 3, 7, 8, 8, '#5d4037');
    px(ctx, 4, 8, 6, 6, '#8d6e63');
    px(ctx, 5, 10, 4, 4, '#fef3c7'); // barriga clara

    // Rosto e olhos expressivos
    px(ctx, 4, 5, 6, 4, '#795548');
    px(ctx, 5, 6, 1, 1, '#ffffff');
    px(ctx, 8, 6, 1, 1, '#ffffff');

    // Chapéu de palha cónico (Kasa)
    px(ctx, 2, 3, 10, 2, '#b45309');
    px(ctx, 4, 1, 6, 2, '#f59e0b');
    px(ctx, 6, 0, 2, 1, '#fde68a');

    // Garrafa de saquê branca na mão direita
    px(ctx, 10, 8, 3, 5, '#e2e8f0');
    px(ctx, 11, 7, 1, 2, '#1e293b');
    px(ctx, 10, 10, 3, 1, '#2563eb');

    return canvas;
  }

  private buildBenchSprite(): HTMLCanvasElement {
    const W = 18;
    const H = 12;
    const { canvas, ctx } = createPixelBuffer(W, H);

    px(ctx, 2, 2, 14, 8, '#3e2723');
    px(ctx, 2, 2, 14, 3, '#8d5524');
    px(ctx, 2, 6, 14, 3, '#a97142');
    px(ctx, 3, 9, 2, 3, '#1e293b');
    px(ctx, 13, 9, 2, 3, '#1e293b');

    return canvas;
  }

  private buildBonsaiSprite(): HTMLCanvasElement {
    const W = 12;
    const H = 14;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Vaso cerâmico
    px(ctx, 3, 9, 6, 4, '#1e3a8a');
    px(ctx, 2, 9, 8, 1, '#3b82f6');
    // Tronco tortuoso
    px(ctx, 5, 5, 2, 4, '#5d4037');
    px(ctx, 6, 4, 2, 2, '#795548');
    // Copas podadas
    px(ctx, 1, 3, 5, 3, '#145a32');
    px(ctx, 2, 2, 3, 2, '#2ecc71');
    px(ctx, 6, 1, 5, 3, '#145a32');
    px(ctx, 7, 1, 3, 2, '#27ae60');

    return canvas;
  }

  private buildStreetlampSprite(): HTMLCanvasElement {
    const W = 10;
    const H = 26;
    const { canvas, ctx } = createPixelBuffer(W, H);

    px(ctx, 3, 22, 4, 3, '#1e293b');
    px(ctx, 4, 5, 2, 18, '#334155');
    px(ctx, 2, 2, 6, 4, '#1e293b');
    px(ctx, 3, 3, 4, 3, '#fde047');

    return canvas;
  }

  private buildSkateSignSprite(): HTMLCanvasElement {
    const W = 14;
    const H = 18;
    const { canvas, ctx } = createPixelBuffer(W, H);

    px(ctx, 6, 9, 2, 8, '#334155');
    px(ctx, 1, 2, 12, 8, '#1e293b');
    px(ctx, 2, 3, 10, 6, '#334155');
    // Ícone de skate + seta
    px(ctx, 3, 5, 7, 2, '#d4a373');
    px(ctx, 4, 7, 1, 1, '#00f5d4');
    px(ctx, 8, 7, 1, 1, '#00f5d4');
    px(ctx, 10, 4, 2, 3, '#facc15');

    return canvas;
  }

  private buildRamenCounterBowlsSprite(): HTMLCanvasElement {
    const W = 16;
    const H = 12;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Mesinha baixa de madeira no balcão da frente
    px(ctx, 1, 6, 14, 5, '#29170a');
    px(ctx, 2, 7, 12, 3, '#8d5524');
    // Tigela esquerda com caldo dourado e ovo
    px(ctx, 2, 3, 5, 4, '#1e293b');
    px(ctx, 3, 4, 3, 2, '#991b1b');
    px(ctx, 3, 3, 3, 1, '#ffb703');
    // Tigela direita com ramen quente
    px(ctx, 9, 3, 5, 4, '#1e293b');
    px(ctx, 10, 4, 3, 2, '#dc2626');
    px(ctx, 10, 3, 3, 1, '#fde047');

    return canvas;
  }
}
