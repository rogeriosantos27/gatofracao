/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { TileType } from './types';

type PixelCanvas = OffscreenCanvas | HTMLCanvasElement;
type PixelCtx = OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D;

const INTERNAL_RES = 16;
const FRAME_DURATION_MS = 350;
const ANIM_FRAMES = 4;
const STATIC_VARIANTS = 4;

type EdgeKey = 'n' | 's' | 'w' | 'e' | 'nw_in' | 'ne_in' | 'sw_in' | 'se_in' | 'nw_out' | 'ne_out' | 'sw_out' | 'se_out';

/**
 * TileRenderer 16-bits (Estilo SNES / GBA / Google Doodle Champion Island Games)
 *
 * - Pré-renderiza todas as variações em resolução nativa 16x16 dentro de OffscreenCanvas
 * - Escala para 48x48 com imageSmoothingEnabled = false (pixel-perfect)
 * - Usa hash determinístico por coordenada (gridX, gridY) para zero flickering
 * - Anima água profunda, água rasa, lava e espuma costeira em 4 quadros a cada 350ms
 */
export class TileRenderer {
  private readonly tileSize: number;
  private tileLookup: ((gridX: number, gridY: number) => TileType | null) | null = null;

  private staticCache = new Map<TileType, PixelCanvas[]>();
  private bridgeVerticalCache: PixelCanvas[] = [];
  private bridgeHorizontalCache: PixelCanvas[] = [];
  private animCache = new Map<TileType, PixelCanvas[]>();
  private foamCache: Record<EdgeKey, PixelCanvas[]> | null = null;

  constructor(tileSize: number = 48) {
    this.tileSize = tileSize;
    this.buildAllCaches();
  }

  /**
   * Regista a consulta de vizinhança na grelha para auto-tiling de espuma costeira e orientação de pontes.
   */
  public setTileLookup(lookup: (gridX: number, gridY: number) => TileType | null): void {
    this.tileLookup = lookup;
  }

  /**
   * Hash determinístico puro por coordenada (gridX, gridY).
   * Garante variação fixa no mundo sem oscilar a cada frame.
   */
  private hashCoord(gridX: number, gridY: number, salt: number = 0): number {
    let h =
      Math.imul(gridX ^ 0x9e3779b9, 0x85ebca6b) ^
      Math.imul(gridY ^ 0xc2b2ae35, 0x27d4eb2f) ^
      Math.imul(salt + 1, 0x165667b1);
    h ^= h >>> 15;
    h = Math.imul(h, 0x2c1b3c6d);
    h ^= h >>> 12;
    h = Math.imul(h, 0x297a2d39);
    h ^= h >>> 15;
    return h >>> 0;
  }

  private createPixelCanvas(): { canvas: PixelCanvas; ctx: PixelCtx } {
    if (typeof OffscreenCanvas !== 'undefined') {
      const canvas = new OffscreenCanvas(INTERNAL_RES, INTERNAL_RES);
      const ctx = canvas.getContext('2d')!;
      ctx.imageSmoothingEnabled = false;
      return { canvas, ctx };
    }
    const canvas = document.createElement('canvas');
    canvas.width = INTERNAL_RES;
    canvas.height = INTERNAL_RES;
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    return { canvas, ctx };
  }

  private px(ctx: PixelCtx, x: number, y: number, color: string, w: number = 1, h: number = 1): void {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }

  private fillBase(ctx: PixelCtx, color: string): void {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, INTERNAL_RES, INTERNAL_RES);
  }

  private buildAllCaches(): void {
    // Solos estáticos (4 variações cada)
    this.staticCache.set(TileType.GRASS, this.buildGrassVariants());
    this.staticCache.set(TileType.BAMBOO_FLOOR, this.buildBambooFloorVariants());
    this.staticCache.set(TileType.FROST_GRASS, this.buildFrostGrassVariants());
    this.staticCache.set(TileType.SNOW, this.buildSnowVariants());
    this.staticCache.set(TileType.DIRT_DARK, this.buildDirtDarkVariants());
    this.staticCache.set(TileType.VOLCANIC_ROCK, this.buildVolcanicRockVariants());
    this.staticCache.set(TileType.COBBLESTONE, this.buildCobblestoneVariants());
    this.staticCache.set(TileType.STONE_PATH, this.buildStonePathVariants());
    this.staticCache.set(TileType.DIRT_PATH, this.buildDirtPathVariants());
    this.staticCache.set(TileType.BEACH_SAND, this.buildBeachSandVariants());

    // Pontes em duas orientações
    this.bridgeVerticalCache = this.buildBridgeVariants('vertical');
    this.bridgeHorizontalCache = this.buildBridgeVariants('horizontal');
    this.staticCache.set(TileType.WOOD_BRIDGE, this.bridgeVerticalCache);

    // Terrenos animados (4 frames cada, 350ms)
    this.animCache.set(TileType.DEEP_WATER, this.buildDeepWaterFrames());
    this.animCache.set(TileType.SHALLOW_WATER, this.buildShallowWaterFrames());
    this.animCache.set(TileType.LAVA, this.buildLavaFrames());

    // Cache de auto-tiling para espuma costeira (4 frames x lados/cantos)
    this.foamCache = this.buildCoastFoamCache();
  }

  // =========================================================================
  // 1. GRASS (#48a842 base, #68c852 tufos claros, #328232 sombras)
  // =========================================================================
  private buildGrassVariants(): PixelCanvas[] {
    const out: PixelCanvas[] = [];
    const tufts: Array<Array<[number, number]>> = [
      [[3, 4], [11, 2], [7, 11], [13, 13]],
      [[2, 10], [8, 3], [13, 7], [5, 14]],
      [[4, 2], [12, 10], [1, 13], [9, 7]],
      [[6, 5], [13, 3], [3, 12], [10, 14]],
    ];
    const speckles: Array<Array<[number, number]>> = [
      [[1, 2], [9, 6], [14, 10], [4, 14]],
      [[5, 1], [11, 8], [2, 14], [14, 4]],
      [[7, 9], [14, 1], [3, 7], [11, 13]],
      [[2, 5], [10, 2], [13, 12], [6, 11]],
    ];

    for (let v = 0; v < STATIC_VARIANTS; v++) {
      const { canvas, ctx } = this.createPixelCanvas();
      this.fillBase(ctx, '#48a842');

      // Micro-manchas de sombra de relva para quebrar planura
      for (const [sx, sy] of speckles[v]) {
        this.px(ctx, sx, sy, '#328232', 2, 1);
      }

      // Tufos 16-bit de 3 píxeis com sombra na raiz
      for (const [tx, ty] of tufts[v]) {
        this.px(ctx, tx, ty + 1, '#328232', 3, 1);
        this.px(ctx, tx, ty, '#68c852', 1, 1);
        this.px(ctx, tx + 2, ty, '#68c852', 1, 1);
        this.px(ctx, tx + 1, ty - 1, '#68c852', 1, 1);
      }

      // Variação sutil de trevo/florzinha campestre na variante 3
      if (v === 3) {
        this.px(ctx, 11, 6, '#328232', 2, 1);
        this.px(ctx, 11, 5, '#fef08a', 1, 1);
      }

      out.push(canvas);
    }
    return out;
  }

  // =========================================================================
  // 2. BAMBOO_FLOOR (#3b8c44 musgo profundo, #9ec45a folhas secas caídas)
  // =========================================================================
  private buildBambooFloorVariants(): PixelCanvas[] {
    const out: PixelCanvas[] = [];
    const leafCoords: Array<Array<[number, number, number]>> = [
      [[2, 3, 1], [10, 5, -1], [5, 11, 1], [12, 13, -1]],
      [[4, 2, -1], [12, 4, 1], [2, 9, 1], [9, 13, -1]],
      [[1, 5, 1], [8, 3, -1], [11, 10, 1], [4, 14, -1]],
      [[6, 4, 1], [13, 7, -1], [3, 12, -1], [10, 14, 1]],
    ];

    for (let v = 0; v < STATIC_VARIANTS; v++) {
      const { canvas, ctx } = this.createPixelCanvas();
      this.fillBase(ctx, '#3b8c44');

      // Textura de musgo sombreado no chão da mata
      for (let i = 0; i < 6; i++) {
        const mx = (v * 5 + i * 3) % 14;
        const my = (v * 3 + i * 5) % 15;
        this.px(ctx, mx, my, '#2d7035', 2, 1);
        this.px(ctx, (mx + 2) % 15, (my + 7) % 15, '#469e50', 1, 1);
      }

      // Folhas secas de bambu caídas (#9ec45a) com sombra de contato
      for (const [lx, ly, dir] of leafCoords[v]) {
        this.px(ctx, lx, ly + 1, '#265c2c', 2, 1);
        this.px(ctx, lx, ly, '#9ec45a', 1, 1);
        this.px(ctx, lx + 1, ly + (dir > 0 ? 1 : -1), '#9ec45a', 1, 1);
        this.px(ctx, lx + 2, ly + (dir > 0 ? 1 : -1), '#b7da74', 1, 1);
      }

      out.push(canvas);
    }
    return out;
  }

  // =========================================================================
  // 3. FROST_GRASS (Relva gelada azulada com manchas de neve - transição Norte)
  // =========================================================================
  private buildFrostGrassVariants(): PixelCanvas[] {
    const out: PixelCanvas[] = [];
    const snowPatches: Array<Array<[number, number, number, number]>> = [
      [[1, 2, 4, 2], [9, 9, 5, 3], [2, 12, 3, 2]],
      [[6, 1, 5, 2], [1, 7, 4, 3], [10, 12, 4, 2]],
      [[2, 3, 3, 2], [10, 2, 4, 3], [5, 10, 5, 2]],
      [[0, 1, 4, 2], [8, 6, 4, 2], [3, 12, 5, 3]],
    ];

    for (let v = 0; v < STATIC_VARIANTS; v++) {
      const { canvas, ctx } = this.createPixelCanvas();
      // Relva fria azul-esverdeada
      this.fillBase(ctx, '#4f8f86');

      // Tufos de relva geada
      for (let i = 0; i < 5; i++) {
        const gx = (v * 3 + i * 5) % 14;
        const gy = (v * 7 + i * 3) % 14;
        this.px(ctx, gx, gy + 1, '#366862', 2, 1);
        this.px(ctx, gx, gy, '#75bdb2', 1, 1);
        this.px(ctx, gx + 1, gy - 1 < 0 ? 0 : gy - 1, '#75bdb2', 1, 1);
      }

      // Manchas de neve salpicada (#f5fbff com borda azul-gelo #b8d8ee)
      for (const [sx, sy, sw, sh] of snowPatches[v]) {
        this.px(ctx, sx, sy + sh - 1, '#b8d8ee', sw, 1);
        this.px(ctx, sx, sy, '#f5fbff', sw, Math.max(1, sh - 1));
        this.px(ctx, sx + 1, sy, '#ffffff', Math.max(1, sw - 2), 1);
      }

      out.push(canvas);
    }
    return out;
  }

  // =========================================================================
  // 4. SNOW (#f5fbff branco neve, #b8d8ee sombras azul-gelo e cristais)
  // =========================================================================
  private buildSnowVariants(): PixelCanvas[] {
    const out: PixelCanvas[] = [];
    const drifts: Array<Array<[number, number, number]>> = [
      [[2, 4, 4], [10, 11, 5], [4, 14, 3]],
      [[8, 3, 5], [1, 9, 4], [9, 14, 4]],
      [[1, 5, 3], [7, 8, 5], [11, 13, 3]],
      [[4, 2, 4], [10, 7, 4], [2, 12, 5]],
    ];
    const crystals: Array<[number, number]> = [
      [12, 3],
      [4, 12],
      [11, 5],
      [6, 7],
    ];

    for (let v = 0; v < STATIC_VARIANTS; v++) {
      const { canvas, ctx } = this.createPixelCanvas();
      this.fillBase(ctx, '#f5fbff');

      // Ondulações sutis de neve em sombra azul-gelo
      for (const [dx, dy, dw] of drifts[v]) {
        this.px(ctx, dx, dy, '#b8d8ee', dw, 1);
        this.px(ctx, dx + 1, dy - 1, '#dceef9', Math.max(1, dw - 2), 1);
      }

      // Cristal de gelo cintilante
      const [cx, cy] = crystals[v];
      this.px(ctx, cx, cy, '#7dd3fc', 1, 1);
      this.px(ctx, cx - 1, cy, '#ffffff', 1, 1);
      this.px(ctx, cx + 1, cy, '#ffffff', 1, 1);
      this.px(ctx, cx, cy - 1, '#ffffff', 1, 1);
      this.px(ctx, cx, cy + 1, '#b8d8ee', 1, 1);

      out.push(canvas);
    }
    return out;
  }

  // =========================================================================
  // 5. DIRT_DARK (Faixa de transição árida entre relva e rocha vulcânica)
  // =========================================================================
  private buildDirtDarkVariants(): PixelCanvas[] {
    const out: PixelCanvas[] = [];
    for (let v = 0; v < STATIC_VARIANTS; v++) {
      const { canvas, ctx } = this.createPixelCanvas();
      this.fillBase(ctx, '#56423a');

      for (let i = 0; i < 6; i++) {
        const px = (v * 5 + i * 3) % 14;
        const py = (v * 3 + i * 7) % 14;
        this.px(ctx, px, py, '#3d3640', 2, 1);
        this.px(ctx, (px + 4) % 14, (py + 5) % 15, '#6b5349', 2, 1);
      }

      // Pedrinhas escuras de basalto na transição
      this.px(ctx, (3 + v * 3) % 13, (4 + v * 2) % 13, '#2b262d', 2, 2);
      this.px(ctx, (10 + v * 2) % 13, (11 + v * 3) % 13, '#755c50', 2, 1);
      out.push(canvas);
    }
    return out;
  }

  // =========================================================================
  // 6. VOLCANIC_ROCK (#2b262d, #3d3640 rocha basáltica escura)
  // =========================================================================
  private buildVolcanicRockVariants(): PixelCanvas[] {
    const out: PixelCanvas[] = [];
    for (let v = 0; v < STATIC_VARIANTS; v++) {
      const { canvas, ctx } = this.createPixelCanvas();
      this.fillBase(ctx, '#2b262d');

      // Placas de basalto elevadas (#3d3640)
      const plates: Array<[number, number, number, number]> = [
        [1 + (v % 2), 2, 6, 4],
        [9, 1 + v, 5, 5],
        [2, 9, 5, 5],
        [9 - (v % 2), 10, 6, 4],
      ];
      for (const [rx, ry, rw, rh] of plates) {
        this.px(ctx, rx, ry, '#3d3640', rw, rh);
        this.px(ctx, rx, ry, '#4e4552', rw - 1, 1);
        this.px(ctx, rx + 1, ry + rh, '#1b171d', rw - 1, 1);
      }

      // Rachadura vulcânica fina
      this.px(ctx, 7, 4 + v, '#18141a', 1, 4);
      this.px(ctx, 8, 7 + v, '#18141a', 2, 1);
      if (v === 2) {
        // Sutil brasa aprisionada na fenda
        this.px(ctx, 7, 6, '#7c2d12', 1, 1);
      }

      out.push(canvas);
    }
    return out;
  }

  // =========================================================================
  // 7. LAVA (#e63900 base com veios animados #ff8800 e #ffdd44 - 4 frames)
  // =========================================================================
  private buildLavaFrames(): PixelCanvas[] {
    const out: PixelCanvas[] = [];
    for (let f = 0; f < ANIM_FRAMES; f++) {
      const { canvas, ctx } = this.createPixelCanvas();
      this.fillBase(ctx, '#e63900');

      const shift = f * 4;
      // Crosta escura de magma resfriando
      for (let i = 0; i < 4; i++) {
        const cx = (i * 5 + shift) % 16;
        const cy = (i * 4 + (f % 2) * 2) % 16;
        this.px(ctx, cx, cy, '#b32400', 3, 2);
        if (cx + 3 > 16) this.px(ctx, 0, cy, '#b32400', (cx + 3) - 16, 2);
      }

      // Veios laranja incandescentes contínuos (#ff8800)
      for (let x = 0; x < 16; x++) {
        const y1 = (Math.floor(Math.sin(((x + shift) / 16) * Math.PI * 2) * 2.2) + 4 + 16) % 16;
        const y2 = (Math.floor(Math.cos(((x + shift + 6) / 16) * Math.PI * 2) * 2.2) + 12 + 16) % 16;
        this.px(ctx, x, y1, '#ff8800', 1, 2);
        this.px(ctx, x, y2, '#ff8800', 1, 2);

        // Núcleo amarelo vivo (#ffdd44) nos trechos mais quentes
        if ((x + f) % 3 === 0) {
          this.px(ctx, x, y1, '#ffdd44', 1, 1);
        }
        if ((x + f + 1) % 4 === 0) {
          this.px(ctx, x, y2, '#ffdd44', 1, 1);
        }
      }

      out.push(canvas);
    }
    return out;
  }

  // =========================================================================
  // 8. COBBLESTONE (#dfd0b8, #c4b092 pedras, #7a6a58 juntas)
  // =========================================================================
  private buildCobblestoneVariants(): PixelCanvas[] {
    const out: PixelCanvas[] = [];
    for (let v = 0; v < STATIC_VARIANTS; v++) {
      const { canvas, ctx } = this.createPixelCanvas();
      // Juntas escuras
      this.fillBase(ctx, '#7a6a58');

      // Pedras de calçada japonesas em arranjo irregular orgânico
      const stones: Array<[number, number, number, number, string]> = [
        [0, 0, 7, 5, v % 2 === 0 ? '#dfd0b8' : '#c4b092'],
        [8, 0, 8, 4, v % 2 === 0 ? '#c4b092' : '#dfd0b8'],
        [0, 6, 5, 5, '#c4b092'],
        [6, 5, 6, 6, '#dfd0b8'],
        [13, 5, 3, 5, '#c4b092'],
        [0, 12, 8, 4, '#dfd0b8'],
        [9, 11, 7, 5, v === 1 || v === 3 ? '#dfd0b8' : '#c4b092'],
      ];

      for (const [sx, sy, sw, sh, col] of stones) {
        const ox = (sx + v * 2) % 16;
        const drawStone = (x: number, w: number) => {
          this.px(ctx, x, sy, col, w, sh);
          // Borda superior iluminada 16-bit
          this.px(ctx, x, sy, '#ede2cf', Math.max(1, w - 1), 1);
          // Chanfro inferior sutil
          this.px(ctx, x + 1, sy + sh - 1, '#b29d80', Math.max(1, w - 1), 1);
        };
        if (ox + sw <= 16) {
          drawStone(ox, sw);
        } else {
          drawStone(ox, 16 - ox);
          drawStone(0, ox + sw - 16);
        }
      }

      out.push(canvas);
    }
    return out;
  }

  // =========================================================================
  // 9. STONE_PATH (#dfd0b8, #c4b092 lajes japonesas, #7a6a58 juntas)
  // =========================================================================
  private buildStonePathVariants(): PixelCanvas[] {
    const out: PixelCanvas[] = [];
    for (let v = 0; v < STATIC_VARIANTS; v++) {
      const { canvas, ctx } = this.createPixelCanvas();
      this.fillBase(ctx, '#7a6a58');

      const rowOffset = v % 2 === 0 ? 0 : 4;
      // 2 fiadas regulares de lajes cortadas de praça Torii
      const slabs: Array<[number, number, number, number, string]> = [
        [0 + rowOffset, 1, 7, 6, '#dfd0b8'],
        [8 + rowOffset, 1, 7, 6, '#c4b092'],
        [4 - rowOffset, 9, 7, 6, v > 1 ? '#c4b092' : '#dfd0b8'],
        [12 - rowOffset, 9, 7, 6, v > 1 ? '#dfd0b8' : '#c4b092'],
      ];

      for (const [rx, ry, rw, rh, col] of slabs) {
        const x = ((rx % 16) + 16) % 16;
        const paint = (pxStart: number, pw: number) => {
          this.px(ctx, pxStart, ry, col, pw, rh);
          this.px(ctx, pxStart, ry, '#efe5d4', pw, 1);
          this.px(ctx, pxStart, ry + rh - 1, '#ab9678', pw, 1);
        };
        if (x + rw <= 16) {
          paint(x, rw);
        } else {
          paint(x, 16 - x);
          paint(0, x + rw - 16);
        }
      }

      // Micro-fenda / musgo ocasional numa junta
      if (v === 2) {
        this.px(ctx, 7, 7, '#5a6e42', 2, 1);
      }

      out.push(canvas);
    }
    return out;
  }

  // =========================================================================
  // 10. DIRT_PATH (#c99e67 terra batida ocre, #9e7647 pedras e bordas suaves)
  // =========================================================================
  private buildDirtPathVariants(): PixelCanvas[] {
    const out: PixelCanvas[] = [];
    const pebbles: Array<Array<[number, number, number]>> = [
      [[3, 4, 2], [11, 6, 1], [6, 12, 2], [13, 13, 1]],
      [[2, 9, 1], [9, 3, 2], [13, 9, 2], [5, 14, 1]],
      [[4, 2, 2], [12, 11, 2], [2, 13, 1], [8, 8, 1]],
      [[6, 5, 1], [13, 4, 2], [3, 11, 2], [10, 14, 1]],
    ];

    for (let v = 0; v < STATIC_VARIANTS; v++) {
      const { canvas, ctx } = this.createPixelCanvas();
      this.fillBase(ctx, '#c99e67');

      // Trilha desgastada suavizada no centro
      this.px(ctx, 2, 2 + (v % 2), '#d4aa74', 12, 11);
      this.px(ctx, 0, 0, '#b58a55', 16, 1);
      this.px(ctx, 0, 15, '#b58a55', 16, 1);

      // Pequenas pedras e textura terrosa (#9e7647)
      for (const [sx, sy, sz] of pebbles[v]) {
        this.px(ctx, sx, sy, '#9e7647', sz, 1);
        if (sz > 1) {
          this.px(ctx, sx, sy + 1, '#856036', sz, 1);
        }
      }

      out.push(canvas);
    }
    return out;
  }

  // =========================================================================
  // 11. BEACH_SAND (#f4d993 areia dourada com pontilhado #dfc073)
  // =========================================================================
  private buildBeachSandVariants(): PixelCanvas[] {
    const out: PixelCanvas[] = [];
    const dots: Array<Array<[number, number]>> = [
      [[2, 3], [6, 8], [12, 4], [10, 13], [4, 14]],
      [[4, 2], [13, 6], [3, 10], [8, 12], [14, 14]],
      [[1, 6], [9, 3], [12, 9], [5, 13], [11, 15]],
      [[5, 4], [11, 2], [2, 11], [9, 9], [13, 13]],
    ];

    for (let v = 0; v < STATIC_VARIANTS; v++) {
      const { canvas, ctx } = this.createPixelCanvas();
      this.fillBase(ctx, '#f4d993');

      // Pontilhado sutil de dunas e grãos
      for (const [dx, dy] of dots[v]) {
        this.px(ctx, dx, dy, '#dfc073', 2, 1);
        this.px(ctx, (dx + 2) % 15, (dy + 4) % 15, '#fae6ad', 1, 1);
      }

      // Pequena concha rosa pálido na variante 3
      if (v === 3) {
        this.px(ctx, 7, 6, '#f9a8d4', 2, 1);
        this.px(ctx, 7, 7, '#dfc073', 2, 1);
      }

      out.push(canvas);
    }
    return out;
  }

  // =========================================================================
  // 12. WOOD_BRIDGE (#9c6234, #7a4822 tábuas, pregos, corrimão e sombra)
  // =========================================================================
  private buildBridgeVariants(orientation: 'vertical' | 'horizontal'): PixelCanvas[] {
    const out: PixelCanvas[] = [];

    for (let v = 0; v < STATIC_VARIANTS; v++) {
      const { canvas, ctx } = this.createPixelCanvas();

      if (orientation === 'vertical') {
        // Sombra nas beiradas sobre a água (esquerda e direita)
        this.fillBase(ctx, '#15447a');
        this.px(ctx, 1, 0, '#9c6234', 14, 16);

        // Tábuas horizontais alternadas com frestas e pregos
        for (let y = 0; y < 16; y += 4) {
          const plankCol = ((y / 4 + v) % 2 === 0) ? '#9c6234' : '#7a4822';
          this.px(ctx, 2, y, plankCol, 12, 3);
          this.px(ctx, 2, y + 3, '#4a2a12', 12, 1); // Fresta entre tábuas
          // Realce sutil no topo da tábua
          this.px(ctx, 3, y, '#b07342', 10, 1);
          // Pregos metálicos nas pontas
          this.px(ctx, 3, y + 1, '#373540', 1, 1);
          this.px(ctx, 12, y + 1, '#373540', 1, 1);
        }

        // Corrimão lateral esquerdo e direito
        this.px(ctx, 0, 0, '#5e3516', 2, 16);
        this.px(ctx, 1, 0, '#b5743f', 1, 16);
        this.px(ctx, 14, 0, '#5e3516', 2, 16);
        this.px(ctx, 14, 0, '#b5743f', 1, 16);

        // Pilares do corrimão
        for (let py = 1; py < 16; py += 8) {
          this.px(ctx, 0, py, '#4a260c', 2, 2);
          this.px(ctx, 0, py, '#d99052', 1, 1);
          this.px(ctx, 14, py, '#4a260c', 2, 2);
          this.px(ctx, 15, py, '#d99052', 1, 1);
        }
      } else {
        // Ponte horizontal (atravessando rio vertical) com sombra projetada embaixo
        this.fillBase(ctx, '#133d6e');
        this.px(ctx, 0, 1, '#9c6234', 16, 13);

        // Tábuas verticais com pregos
        for (let x = 0; x < 16; x += 4) {
          const plankCol = ((x / 4 + v) % 2 === 0) ? '#9c6234' : '#7a4822';
          this.px(ctx, x, 2, plankCol, 3, 11);
          this.px(ctx, x + 3, 2, '#4a2a12', 1, 11);
          this.px(ctx, x, 2, '#b07342', 1, 11);
          // Pregos
          this.px(ctx, x + 1, 3, '#373540', 1, 1);
          this.px(ctx, x + 1, 11, '#373540', 1, 1);
        }

        // Corrimão superior e inferior
        this.px(ctx, 0, 0, '#5e3516', 16, 2);
        this.px(ctx, 0, 1, '#b5743f', 16, 1);
        this.px(ctx, 0, 13, '#5e3516', 16, 2);
        this.px(ctx, 0, 13, '#b5743f', 16, 1);

        // Sombra projetada na água abaixo do tabuleiro
        this.px(ctx, 0, 15, '#103460', 16, 1);

        for (let pxPos = 1; pxPos < 16; pxPos += 8) {
          this.px(ctx, pxPos, 0, '#d99052', 2, 1);
          this.px(ctx, pxPos, 13, '#d99052', 2, 1);
        }
      }

      out.push(canvas);
    }
    return out;
  }

  // =========================================================================
  // 13. DEEP_WATER (#1d63b8) & SHALLOW_WATER (#3898db) - 4 Frames (350ms)
  // =========================================================================
  private buildDeepWaterFrames(): PixelCanvas[] {
    const out: PixelCanvas[] = [];
    for (let f = 0; f < ANIM_FRAMES; f++) {
      const { canvas, ctx } = this.createPixelCanvas();
      this.fillBase(ctx, '#1d63b8');

      const sx = f * 4;
      // Faixas sutis de profundidade
      this.px(ctx, 0, 3, '#17539c', 16, 1);
      this.px(ctx, 0, 11, '#17539c', 16, 1);

      // Ondas horizontais em pixel art (tiling contínuo)
      const waves: Array<[number, number, number]> = [
        [(2 + sx) % 16, 4, 4],
        [(10 + sx) % 16, 7, 3],
        [(5 + sx) % 16, 12, 4],
        [(13 + sx) % 16, 15, 3],
      ];

      for (const [wx, wy, ww] of waves) {
        const paintWave = (x: number, w: number) => {
          this.px(ctx, x, wy, '#2d7ad4', w, 1);
          if (w >= 2) this.px(ctx, x + 1, wy, '#529ce8', 1, 1);
        };
        if (wx + ww <= 16) {
          paintWave(wx, ww);
        } else {
          paintWave(wx, 16 - wx);
          paintWave(0, wx + ww - 16);
        }
      }

      out.push(canvas);
    }
    return out;
  }

  private buildShallowWaterFrames(): PixelCanvas[] {
    const out: PixelCanvas[] = [];
    for (let f = 0; f < ANIM_FRAMES; f++) {
      const { canvas, ctx } = this.createPixelCanvas();
      this.fillBase(ctx, '#3898db');

      const sx = f * 4;
      // Cáusticas turquesa suaves
      this.px(ctx, 0, 5, '#2e86c4', 16, 1);
      this.px(ctx, 0, 13, '#2e86c4', 16, 1);

      const waves: Array<[number, number, number]> = [
        [(1 + sx) % 16, 2, 4],
        [(9 + sx) % 16, 6, 3],
        [(4 + sx) % 16, 10, 4],
        [(12 + sx) % 16, 14, 3],
      ];

      for (const [wx, wy, ww] of waves) {
        const paintWave = (x: number, w: number) => {
          this.px(ctx, x, wy, '#64b8f0', w, 1);
          if (w >= 3) this.px(ctx, x + 1, wy, '#9cd7fa', 1, 1);
        };
        if (wx + ww <= 16) {
          paintWave(wx, ww);
        } else {
          paintWave(wx, 16 - wx);
          paintWave(0, wx + ww - 16);
        }
      }

      out.push(canvas);
    }
    return out;
  }

  // =========================================================================
  // 14. AUTO-TILING DE ESPUMA COSTEIRA (4 frames nas bordas e cantos)
  // =========================================================================
  private buildCoastFoamCache(): Record<EdgeKey, PixelCanvas[]> {
    const keys: EdgeKey[] = [
      'n',
      's',
      'w',
      'e',
      'nw_in',
      'ne_in',
      'sw_in',
      'se_in',
      'nw_out',
      'ne_out',
      'sw_out',
      'se_out',
    ];
    const cache = {} as Record<EdgeKey, PixelCanvas[]>;
    for (const k of keys) cache[k] = [];

    for (let f = 0; f < ANIM_FRAMES; f++) {
      // Espuma pulsante em 4 quadros (1px a 2px + halo #bce6ff)
      const crest = f === 0 || f === 1 ? 2 : 1;
      const offset = f === 1 || f === 2 ? 1 : 0;

      // Borda Norte (terra acima)
      {
        const { canvas, ctx } = this.createPixelCanvas();
        this.px(ctx, 0, 0, '#bce6ff', 16, crest + 1);
        this.px(ctx, 0, 0, '#ffffff', 16, crest);
        for (let x = (f % 2); x < 16; x += 4) {
          this.px(ctx, x, crest + offset, '#ffffff', 2, 1);
        }
        cache.n.push(canvas);
      }

      // Borda Sul (terra abaixo)
      {
        const { canvas, ctx } = this.createPixelCanvas();
        this.px(ctx, 0, 16 - (crest + 1), '#bce6ff', 16, crest + 1);
        this.px(ctx, 0, 16 - crest, '#ffffff', 16, crest);
        for (let x = ((f + 1) % 2); x < 16; x += 4) {
          this.px(ctx, x, 16 - crest - 1 - offset, '#ffffff', 2, 1);
        }
        cache.s.push(canvas);
      }

      // Borda Oeste (terra à esquerda)
      {
        const { canvas, ctx } = this.createPixelCanvas();
        this.px(ctx, 0, 0, '#bce6ff', crest + 1, 16);
        this.px(ctx, 0, 0, '#ffffff', crest, 16);
        for (let y = (f % 2); y < 16; y += 4) {
          this.px(ctx, crest + offset, y, '#ffffff', 1, 2);
        }
        cache.w.push(canvas);
      }

      // Borda Este (terra à direita)
      {
        const { canvas, ctx } = this.createPixelCanvas();
        this.px(ctx, 16 - (crest + 1), 0, '#bce6ff', crest + 1, 16);
        this.px(ctx, 16 - crest, 0, '#ffffff', crest, 16);
        for (let y = ((f + 1) % 2); y < 16; y += 4) {
          this.px(ctx, 16 - crest - 1 - offset, y, '#ffffff', 1, 2);
        }
        cache.e.push(canvas);
      }

      // Cantos internos côncavos (enseada: 2 lados cardinais tocam terra)
      const paintInnerCorner = (key: EdgeKey, cx: number, cy: number, sx: number, sy: number) => {
        const { canvas, ctx } = this.createPixelCanvas();
        this.px(ctx, cx, cy, '#ffffff', 3, 3);
        this.px(ctx, cx + sx * (2 + offset), cy + sy, '#bce6ff', 2, 2);
        this.px(ctx, cx + sx, cy + sy * (2 + offset), '#bce6ff', 2, 2);
        cache[key].push(canvas);
      };
      paintInnerCorner('nw_in', 0, 0, 1, 1);
      paintInnerCorner('ne_in', 13, 0, -1, 1);
      paintInnerCorner('sw_in', 0, 13, 1, -1);
      paintInnerCorner('se_in', 13, 13, -1, -1);

      // Cantos externos convexos (ponta de praia/terra na diagonal)
      const paintOuterCorner = (key: EdgeKey, x: number, y: number) => {
        const { canvas, ctx } = this.createPixelCanvas();
        this.px(ctx, x, y, '#bce6ff', 3, 3);
        this.px(ctx, x === 0 ? 0 : 14, y === 0 ? 0 : 14, '#ffffff', 2, 2);
        if (offset > 0) {
          this.px(ctx, x === 0 ? 2 : 13, y === 0 ? 1 : 14, '#ffffff', 1, 1);
        }
        cache[key].push(canvas);
      };
      paintOuterCorner('nw_out', 0, 0);
      paintOuterCorner('ne_out', 13, 0);
      paintOuterCorner('sw_out', 0, 13);
      paintOuterCorner('se_out', 13, 13);
    }

    return cache;
  }

  private isWaterTile(tile: TileType | null): boolean {
    return tile === TileType.DEEP_WATER || tile === TileType.SHALLOW_WATER;
  }

  private isTerrestrialContact(tile: TileType | null): boolean {
    return tile !== null && !this.isWaterTile(tile);
  }

  /**
   * Desenha um tile pixel-perfect 16x16 escalado para 48x48 com imageSmoothingEnabled = false.
   */
  public drawTile(
    ctx: CanvasRenderingContext2D,
    tileType: TileType,
    gridX: number,
    gridY: number,
    screenX: number,
    screenY: number,
    timeMs: number
  ): void {
    const sz = this.tileSize;
    ctx.imageSmoothingEnabled = false;

    const animFrame = Math.floor(Math.max(0, timeMs) / FRAME_DURATION_MS) % ANIM_FRAMES;

    // 1. Terrenos Animados (Água Profunda, Água Rasa, Lava)
    if (tileType === TileType.DEEP_WATER || tileType === TileType.SHALLOW_WATER || tileType === TileType.LAVA) {
      const frames = this.animCache.get(tileType);
      if (frames && frames.length > 0) {
        ctx.drawImage(frames[animFrame], 0, 0, INTERNAL_RES, INTERNAL_RES, screenX, screenY, sz, sz);
      }

      // Auto-tiling de espuma costeira animada em SHALLOW_WATER (ou DEEP_WATER em margens de rio interior)
      if ((tileType === TileType.SHALLOW_WATER || tileType === TileType.DEEP_WATER) && this.tileLookup && this.foamCache) {
        const n = this.isTerrestrialContact(this.tileLookup(gridX, gridY - 1));
        const s = this.isTerrestrialContact(this.tileLookup(gridX, gridY + 1));
        const w = this.isTerrestrialContact(this.tileLookup(gridX - 1, gridY));
        const e = this.isTerrestrialContact(this.tileLookup(gridX + 1, gridY));

        if (n) ctx.drawImage(this.foamCache.n[animFrame], 0, 0, INTERNAL_RES, INTERNAL_RES, screenX, screenY, sz, sz);
        if (s) ctx.drawImage(this.foamCache.s[animFrame], 0, 0, INTERNAL_RES, INTERNAL_RES, screenX, screenY, sz, sz);
        if (w) ctx.drawImage(this.foamCache.w[animFrame], 0, 0, INTERNAL_RES, INTERNAL_RES, screenX, screenY, sz, sz);
        if (e) ctx.drawImage(this.foamCache.e[animFrame], 0, 0, INTERNAL_RES, INTERNAL_RES, screenX, screenY, sz, sz);

        // Cantos côncavos (enseadas)
        if (n && w) ctx.drawImage(this.foamCache.nw_in[animFrame], 0, 0, INTERNAL_RES, INTERNAL_RES, screenX, screenY, sz, sz);
        if (n && e) ctx.drawImage(this.foamCache.ne_in[animFrame], 0, 0, INTERNAL_RES, INTERNAL_RES, screenX, screenY, sz, sz);
        if (s && w) ctx.drawImage(this.foamCache.sw_in[animFrame], 0, 0, INTERNAL_RES, INTERNAL_RES, screenX, screenY, sz, sz);
        if (s && e) ctx.drawImage(this.foamCache.se_in[animFrame], 0, 0, INTERNAL_RES, INTERNAL_RES, screenX, screenY, sz, sz);

        // Cantos convexos (pontas diagonais de praia ou margem)
        if (!n && !w && this.isTerrestrialContact(this.tileLookup(gridX - 1, gridY - 1))) {
          ctx.drawImage(this.foamCache.nw_out[animFrame], 0, 0, INTERNAL_RES, INTERNAL_RES, screenX, screenY, sz, sz);
        }
        if (!n && !e && this.isTerrestrialContact(this.tileLookup(gridX + 1, gridY - 1))) {
          ctx.drawImage(this.foamCache.ne_out[animFrame], 0, 0, INTERNAL_RES, INTERNAL_RES, screenX, screenY, sz, sz);
        }
        if (!s && !w && this.isTerrestrialContact(this.tileLookup(gridX - 1, gridY + 1))) {
          ctx.drawImage(this.foamCache.sw_out[animFrame], 0, 0, INTERNAL_RES, INTERNAL_RES, screenX, screenY, sz, sz);
        }
        if (!s && !e && this.isTerrestrialContact(this.tileLookup(gridX + 1, gridY + 1))) {
          ctx.drawImage(this.foamCache.se_out[animFrame], 0, 0, INTERNAL_RES, INTERNAL_RES, screenX, screenY, sz, sz);
        }
      }
      return;
    }

    // Hash determinístico por coordenada para selecionar a variação estática (0..3)
    const variantIdx = this.hashCoord(gridX, gridY) % STATIC_VARIANTS;

    // 2. Ponte de Madeira com orientação automática (N-S ou E-O)
    if (tileType === TileType.WOOD_BRIDGE) {
      let useHorizontal = false;
      if (this.tileLookup) {
        const wWater = this.isWaterTile(this.tileLookup(gridX - 1, gridY));
        const eWater = this.isWaterTile(this.tileLookup(gridX + 1, gridY));
        const nWater = this.isWaterTile(this.tileLookup(gridX, gridY - 1));
        const sWater = this.isWaterTile(this.tileLookup(gridX, gridY + 1));
        // Se há água a Norte ou Sul (e menos água nas laterais), a ponte cruza horizontalmente (E-O)
        if ((nWater || sWater) && !(wWater && eWater)) {
          useHorizontal = true;
        }
      }
      const sprites = useHorizontal ? this.bridgeHorizontalCache : this.bridgeVerticalCache;
      ctx.drawImage(sprites[variantIdx], 0, 0, INTERNAL_RES, INTERNAL_RES, screenX, screenY, sz, sz);
      return;
    }

    // 3. Terrenos Estáticos (fallback seguro para GRASS se não mapeado)
    const variants = this.staticCache.get(tileType) ?? this.staticCache.get(TileType.GRASS)!;
    ctx.drawImage(variants[variantIdx], 0, 0, INTERNAL_RES, INTERNAL_RES, screenX, screenY, sz, sz);
  }
}
