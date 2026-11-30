/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BiomeType, Camera, FacingDirection, NPC } from './types';
import { YSortableEntity } from './renderPipeline';

type SpriteBuffer = OffscreenCanvas | HTMLCanvasElement;
type ChampionStateKey = 'IDLE' | 'DEFEATED';

interface ChampionPaletteSpec {
  primary: string;
  secondary: string;
  glow: string;
}

const OUTLINE = '#1a1618';

const CHAMPION_BIOMES: ReadonlySet<BiomeType> = new Set<BiomeType>([
  'BAMBU',
  'CIDADE_SKATE',
  'NEVE',
  'LAVA',
  'LAGO_LOTUS',
  'DESERTO',
  'PALACIO_AGUA',
]);

const BIOME_HALO_COLORS: Record<BiomeType, ChampionPaletteSpec> = {
  BAMBU: { primary: '#22c55e', secondary: '#bef264', glow: 'rgba(34, 197, 94, 0.32)' },
  CIDADE_SKATE: { primary: '#8b5cf6', secondary: '#38bdf8', glow: 'rgba(139, 92, 246, 0.34)' },
  NEVE: { primary: '#38bdf8', secondary: '#ffb703', glow: 'rgba(56, 189, 248, 0.32)' },
  LAVA: { primary: '#ef4444', secondary: '#f97316', glow: 'rgba(239, 68, 68, 0.38)' },
  LAGO_LOTUS: { primary: '#14b8a6', secondary: '#ffafcc', glow: 'rgba(20, 184, 166, 0.32)' },
  DESERTO: { primary: '#f59e0b', secondary: '#ff4d6d', glow: 'rgba(245, 158, 11, 0.34)' },
  PALACIO_AGUA: { primary: '#2ec4b6', secondary: '#ff758f', glow: 'rgba(46, 196, 182, 0.35)' },
  VILA: { primary: '#fbbf24', secondary: '#fef08a', glow: 'rgba(251, 191, 36, 0.28)' },
};

function createOffscreenSprite(w: number, h: number): {
  canvas: SpriteBuffer;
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

function p(
  ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D,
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
 * Renderizador pixel-art 16-bits dos 7 Campeões Lendários (32x36 -> 64x72).
 * Atlas pré-renderizado em OffscreenCanvas com 4 frames idle exclusivos e
 * 2 frames de reverência/aplauso pós-vitória para cada campeão, além dos halos
 * cerimoniais de arena na Camada 1.
 */
export class ChampionRenderer {
  public static readonly FRAME_WIDTH = 32;
  public static readonly FRAME_HEIGHT = 36;
  public static readonly SCALE = 2;
  public static readonly RENDER_WIDTH = 64;
  public static readonly RENDER_HEIGHT = 72;

  private readonly atlas: Map<string, SpriteBuffer> = new Map();

  constructor() {
    if (typeof document !== 'undefined' || typeof OffscreenCanvas !== 'undefined') {
      this.buildAtlas();
    }
  }

  public isChampionNpc(npc: NPC): boolean {
    return npc.nome !== 'Totem Guia' && CHAMPION_BIOMES.has(npc.biome);
  }

  private key(biome: BiomeType, state: ChampionStateKey, frame: number): string {
    return `${biome}_${state}_${frame}`;
  }

  private buildAtlas(): void {
    const championBiomes: BiomeType[] = [
      'BAMBU',
      'CIDADE_SKATE',
      'NEVE',
      'LAVA',
      'LAGO_LOTUS',
      'DESERTO',
      'PALACIO_AGUA',
    ];

    for (const biome of championBiomes) {
      for (let f = 0; f < 4; f++) {
        const { canvas, ctx } = createOffscreenSprite(
          ChampionRenderer.FRAME_WIDTH,
          ChampionRenderer.FRAME_HEIGHT
        );
        this.paintChampionFrame(ctx, biome, 'IDLE', f);
        this.atlas.set(this.key(biome, 'IDLE', f), canvas);
      }

      for (let f = 0; f < 2; f++) {
        const { canvas, ctx } = createOffscreenSprite(
          ChampionRenderer.FRAME_WIDTH,
          ChampionRenderer.FRAME_HEIGHT
        );
        this.paintChampionFrame(ctx, biome, 'DEFEATED', f);
        this.atlas.set(this.key(biome, 'DEFEATED', f), canvas);
      }
    }
  }

  /**
   * Camada 1: Círculo cerimonial brilhante sob os pés do campeão + partículas ascendentes sutis.
   */
  public renderArenaHalo(
    ctx: CanvasRenderingContext2D,
    npc: NPC,
    camera: Camera,
    timeMs: number,
    isDefeated: boolean,
    isNearby: boolean = false
  ): void {
    if (!this.isChampionNpc(npc)) return;

    const cx = Math.round(npc.x + 16 - camera.x);
    const cy = Math.round(npc.y + 30 - camera.y);
    if (cx < -64 || cx > 864 || cy < -64 || cy > 514) return;

    const palette = BIOME_HALO_COLORS[npc.biome] || BIOME_HALO_COLORS.VILA;
    const primary = isDefeated ? '#10b981' : palette.primary;
    const secondary = isDefeated ? '#fef08a' : palette.secondary;
    const pulse = (Math.sin(timeMs * 0.0035 + npc.x * 0.01) + 1) * 0.5;

    ctx.save();

    // Brilho radial suave no piso da arena
    const rad = (isNearby ? 32 : 28) + pulse * 4;
    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, rad);
    grad.addColorStop(0, isDefeated ? 'rgba(16, 185, 129, 0.32)' : palette.glow);
    grad.addColorStop(0.65, isDefeated ? 'rgba(250, 204, 21, 0.14)' : 'rgba(255, 255, 255, 0.08)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rad, Math.round(rad * 0.48), 0, 0, Math.PI * 2);
    ctx.fill();

    // Anel cerimonial pixel-art externo + interno
    ctx.strokeStyle = primary;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.68 + pulse * 0.25;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 24, 11, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = secondary;
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.55 + pulse * 0.3;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 18, 8, 0, 0, Math.PI * 2);
    ctx.stroke();

    if (isNearby) {
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 1.5;
      ctx.globalAlpha = 0.65 + pulse * 0.35;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 28 + pulse * 3, 13 + pulse * 1.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 4 marcas rúnicas orbitando suavemente no círculo cerimonial
    const orbit = timeMs * 0.0012;
    for (let i = 0; i < 4; i++) {
      const a = orbit + (i * Math.PI) / 2;
      const rx = Math.round(cx + Math.cos(a) * 24);
      const ry = Math.round(cy + Math.sin(a) * 11);
      ctx.fillStyle = i % 2 === 0 ? secondary : '#ffffff';
      ctx.fillRect(rx - 1, ry - 1, 3, 2);
    }

    // Partículas ascendentes sutis em pixel-art sinalizando o desafio principal
    const sparkCount = isDefeated ? 3 : 5;
    for (let i = 0; i < sparkCount; i++) {
      const cycle = ((timeMs * 0.00055 + i * 0.21 + npc.y * 0.001) % 1);
      const sx = Math.round(cx + Math.sin(i * 2.3 + timeMs * 0.002) * 18);
      const sy = Math.round(cy - cycle * 34);
      const alpha = (1 - cycle) * 0.78;
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.fillStyle = i % 2 === 0 ? secondary : '#ffffff';
      ctx.fillRect(sx, sy, 2, 2);
    }

    ctx.restore();
  }

  /**
   * Empacota um Campeão Lendário numa YSortableEntity 64x72 centrada na âncora atual (npc.x+16, npc.y+32).
   */
  public createYSortableEntity(
    npc: NPC,
    camera: Camera,
    isDefeated: boolean,
    reaction?: { facing?: FacingDirection; jumpOffsetY?: number }
  ): YSortableEntity {
    const drawX = npc.x - 16; // Centra 64px sobre npc.x + 16
    const drawY = npc.y - 40; // Alinha y + 72 na base npc.y + 32

    return {
      id: `npc_${npc.nome}`,
      x: drawX,
      y: drawY,
      width: ChampionRenderer.RENDER_WIDTH,
      height: ChampionRenderer.RENDER_HEIGHT,
      sortY: npc.y + 32,
      hitbox: {
        offsetX: 16,
        offsetY: 50,
        width: 32,
        height: 18,
      },
      shadowRadiusX: 22,
      render: (ctx, timeMs) => {
        this.render(
          ctx,
          npc.biome,
          drawX - camera.x,
          drawY - camera.y,
          timeMs,
          isDefeated,
          reaction?.facing,
          reaction?.jumpOffsetY ?? 0
        );
      },
    };
  }

  /**
   * Renderiza o sprite 64x72 pixel-perfect do Campeão, seus acentos dinâmicos e selo de estado.
   */
  public render(
    ctx: CanvasRenderingContext2D,
    biome: BiomeType,
    x: number,
    y: number,
    timeMs: number,
    isDefeated: boolean,
    facing?: FacingDirection,
    reactionJumpOffsetY: number = 0
  ): void {
    const state: ChampionStateKey = isDefeated ? 'DEFEATED' : 'IDLE';
    const frameCount = isDefeated ? 2 : 4;
    const stepMs = isDefeated ? 320 : biome === 'DESERTO' ? 160 : 250;
    const frame = Math.floor(timeMs / stepMs) % frameCount;

    const buffer = this.atlas.get(this.key(biome, state, frame));
    if (!buffer) return;

    let offsetX = 0;
    let offsetY = reactionJumpOffsetY;

    // Cinemática adicional suave específica de alguns campeões
    if (!isDefeated) {
      if (biome === 'BAMBU') {
        // Tengu: flutuação aérea suave com Math.sin
        offsetY += Math.round(Math.sin(timeMs * 0.0042) * 4) - 4;
      } else if (biome === 'CIDADE_SKATE') {
        // Tanuki: pequenos saltos (ollies) periódicos a cada ~2.4s
        const cycle = (timeMs % 2400) / 2400;
        if (cycle < 0.22) {
          const hop = Math.sin((cycle / 0.22) * Math.PI);
          offsetY -= Math.round(hop * 9);
        }
      }
    }

    const rx = Math.round(x + offsetX);
    const ry = Math.round(y + offsetY);

    const prevSmooth = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = false;
    if (facing === 'LEFT') {
      ctx.save();
      ctx.translate(rx + ChampionRenderer.RENDER_WIDTH, ry);
      ctx.scale(-1, 1);
      ctx.drawImage(
        buffer,
        0,
        0,
        ChampionRenderer.RENDER_WIDTH,
        ChampionRenderer.RENDER_HEIGHT
      );
      ctx.restore();
    } else {
      ctx.drawImage(
        buffer,
        rx,
        ry,
        ChampionRenderer.RENDER_WIDTH,
        ChampionRenderer.RENDER_HEIGHT
      );
    }
    ctx.imageSmoothingEnabled = prevSmooth;

    // Acentos dinâmicos em pixel-art sobrepostos (bolhas da Otohime, brilho da flecha do Yoichi)
    if (!isDefeated && biome === 'PALACIO_AGUA') {
      this.drawIridescentBubbles(ctx, rx, ry, timeMs);
    } else if (!isDefeated && biome === 'LAGO_LOTUS') {
      this.drawArrowGlint(ctx, rx, ry, timeMs);
    }

    // Selo visual de desafio ativo vs. pergaminho dourado conquistado
    this.drawChampionStatusEmblem(ctx, rx, ry, timeMs, isDefeated);
  }

  private drawIridescentBubbles(
    ctx: CanvasRenderingContext2D,
    rx: number,
    ry: number,
    timeMs: number
  ): void {
    const colors = ['#bae6fd', '#ffafcc', '#72efdd'];
    ctx.save();
    for (let i = 0; i < 4; i++) {
      const phase = ((timeMs * 0.0008 + i * 0.27) % 1);
      const bx = rx + 10 + i * 14 + Math.round(Math.sin(timeMs * 0.003 + i) * 3);
      const by = ry + 48 - Math.round(phase * 38);
      ctx.globalAlpha = Math.max(0.15, (1 - phase) * 0.85);
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(bx, by, 4, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(bx, by, 2, 2);
    }
    ctx.restore();
  }

  private drawArrowGlint(
    ctx: CanvasRenderingContext2D,
    rx: number,
    ry: number,
    timeMs: number
  ): void {
    const pulse = (Math.sin(timeMs * 0.007) + 1) * 0.5;
    if (pulse < 0.45) return;
    const gx = rx + 12;
    const gy = ry + 18;
    ctx.save();
    ctx.globalAlpha = (pulse - 0.45) * 1.6;
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(gx - 3, gy, 8, 2);
    ctx.fillRect(gx, gy - 3, 2, 8);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(gx, gy, 2, 2);
    ctx.restore();
  }

  private drawChampionStatusEmblem(
    ctx: CanvasRenderingContext2D,
    rx: number,
    ry: number,
    timeMs: number,
    isDefeated: boolean
  ): void {
    const bob = Math.round(Math.sin(timeMs * 0.005) * 2);
    const ex = rx + ChampionRenderer.RENDER_WIDTH - 14;
    const ey = ry + 8 + bob;

    ctx.save();
    if (isDefeated) {
      // Pequeno emblema dourado de pergaminho conquistado (Makimono)
      ctx.fillStyle = OUTLINE;
      ctx.fillRect(ex - 1, ey - 1, 14, 10);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(ex, ey, 12, 8);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(ex, ey, 2, 8);
      ctx.fillRect(ex + 10, ey, 2, 8);
      // Fita vermelha & selo verde
      ctx.fillStyle = '#e63946';
      ctx.fillRect(ex + 5, ey, 2, 8);
      ctx.fillStyle = '#10b981';
      ctx.fillRect(ex + 5, ey + 3, 2, 2);
    } else {
      // Pequeno ícone de desafio dourado/rubi antes da derrota
      ctx.fillStyle = OUTLINE;
      ctx.fillRect(ex, ey - 1, 10, 12);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(ex + 1, ey, 8, 10);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(ex + 4, ey + 1, 2, 5);
      ctx.fillRect(ex + 4, ey + 7, 2, 2);
    }
    ctx.restore();
  }

  // =========================================================================
  // PINTURA PIXEL-ART 32x36 DE CADA CAMPEÃO (4 IDLE + 2 DEFEATED)
  // =========================================================================

  private paintChampionFrame(
    ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D,
    biome: BiomeType,
    state: ChampionStateKey,
    frame: number
  ): void {
    switch (biome) {
      case 'BAMBU':
        this.paintTengu(ctx, state, frame);
        break;
      case 'CIDADE_SKATE':
        this.paintTanuki(ctx, state, frame);
        break;
      case 'NEVE':
        this.paintFukuro(ctx, state, frame);
        break;
      case 'LAVA':
        this.paintOniDuo(ctx, state, frame);
        break;
      case 'LAGO_LOTUS':
        this.paintYoichi(ctx, state, frame);
        break;
      case 'DESERTO':
        this.paintKijimunaTrio(ctx, state, frame);
        break;
      case 'PALACIO_AGUA':
      default:
        this.paintOtohimeAndTaro(ctx, state, frame);
        break;
    }
  }

  // 1. TENGU (Floresta de Bambu — Dojo)
  private paintTengu(
    ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D,
    state: ChampionStateKey,
    frame: number
  ): void {
    const isDefeated = state === 'DEFEATED';
    const wingY = isDefeated ? 15 : frame === 0 ? 10 : frame === 1 ? 13 : frame === 2 ? 16 : 13;
    const bowOff = isDefeated && frame === 1 ? 1 : 0;

    // Asas negras nas costas
    p(ctx, 2, wingY, 8, 11, OUTLINE);
    p(ctx, 3, wingY + 1, 6, 9, '#1e293b');
    p(ctx, 4, wingY + 2, 3, 6, '#334155');
    p(ctx, 22, wingY, 8, 11, OUTLINE);
    p(ctx, 23, wingY + 1, 6, 9, '#1e293b');
    p(ctx, 25, wingY + 2, 3, 6, '#334155');

    // Geta de um dente (sandália tradicional de Tengu) & pernas
    p(ctx, 12, 29, 8, 5, OUTLINE);
    p(ctx, 13, 30, 6, 2, '#9c4221');
    p(ctx, 15, 32, 2, 2, '#78350f');

    // Vestes de monge Yamabushi (branco e azul-índigo + estola dourada)
    p(ctx, 9, 17 + bowOff, 14, 13, OUTLINE);
    p(ctx, 10, 18 + bowOff, 12, 11, '#fffdf9');
    p(ctx, 10, 25 + bowOff, 12, 4, '#e2e8f0');
    // Faixa & pompons Yamabushi
    p(ctx, 10, 22 + bowOff, 12, 2, '#1d3557');
    p(ctx, 12, 18 + bowOff, 2, 6, '#f59e0b');
    p(ctx, 18, 18 + bowOff, 2, 6, '#f59e0b');
    p(ctx, 12, 20 + bowOff, 2, 2, '#fffdf9');
    p(ctx, 18, 20 + bowOff, 2, 2, '#fffdf9');

    // Cabelos brancos longos atrás
    p(ctx, 8, 6 + bowOff, 16, 12, OUTLINE);
    p(ctx, 9, 7 + bowOff, 14, 10, '#f8fafc');

    // Rosto vermelho (#d62828)
    p(ctx, 10, 7 + bowOff, 12, 10, OUTLINE);
    p(ctx, 11, 8 + bowOff, 10, 8, '#d62828');
    // Nariz comprido clássico de Tengu
    p(ctx, 15, 11 + bowOff, 6, 3, OUTLINE);
    p(ctx, 15, 11 + bowOff, 5, 2, '#ef4444');
    // Olhos & sobrancelhas brancas expressivas
    p(ctx, 12, 9 + bowOff, 3, 1, '#fffdf9');
    p(ctx, 17, 9 + bowOff, 3, 1, '#fffdf9');
    p(ctx, 13, 10 + bowOff, 1, 2, OUTLINE);
    p(ctx, 18, 10 + bowOff, 1, 2, OUTLINE);
    // Bigode branco
    p(ctx, 12, 14 + bowOff, 8, 2, '#fffdf9');

    // Chapéu Tokin preto com faixa dourada na testa
    p(ctx, 13, 2 + bowOff, 6, 5, OUTLINE);
    p(ctx, 14, 3 + bowOff, 4, 3, '#111827');
    p(ctx, 11, 6 + bowOff, 10, 2, '#fbbf24');

    if (isDefeated) {
      // Mãos aplaudindo diante do peito
      const clap = frame === 1 ? 1 : 0;
      p(ctx, 12 + clap, 19 + bowOff, 8, 4, OUTLINE);
      p(ctx, 13 + clap, 20 + bowOff, 6, 2, '#d62828');
    } else {
      // Leque de penas Hauchiwa (esquerda) e Raquete de Ténis de Mesa (direita)
      const toolBob = frame === 1 ? -1 : frame === 3 ? 1 : 0;
      // Hauchiwa
      p(ctx, 2, 16 + toolBob, 7, 7, OUTLINE);
      p(ctx, 3, 17 + toolBob, 5, 5, '#e63946');
      p(ctx, 4, 18 + toolBob, 3, 3, '#fffdf9');
      p(ctx, 6, 22 + toolBob, 2, 4, '#78350f');

      // Raquete de Ping Pong + Bolinha branca
      p(ctx, 23, 16 - toolBob, 7, 7, OUTLINE);
      p(ctx, 24, 17 - toolBob, 5, 5, '#dc2626');
      p(ctx, 25, 23 - toolBob, 2, 3, '#9c4221');
      p(ctx, 27, 12 - toolBob, 3, 3, OUTLINE);
      p(ctx, 28, 13 - toolBob, 1, 1, '#ffffff');
    }
  }

  // 2. TANUKI (Cidade Tanooki — Skatepark)
  private paintTanuki(
    ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D,
    state: ChampionStateKey,
    frame: number
  ): void {
    const isDefeated = state === 'DEFEATED';
    const leanX = isDefeated ? 0 : frame === 1 ? -1 : frame === 3 ? 1 : 0;
    const tipHat = isDefeated && frame === 1 ? 1 : 0;

    // Skate de madeira debaixo das patas
    p(ctx, 5, 29, 22, 4, OUTLINE);
    p(ctx, 6, 30, 20, 2, '#d97706');
    p(ctx, 8, 29, 16, 1, '#1e293b'); // lixa
    // Rodas azuis
    p(ctx, 8, 32, 4, 3, OUTLINE);
    p(ctx, 9, 33, 2, 1, '#38bdf8');
    p(ctx, 20, 32, 4, 3, OUTLINE);
    p(ctx, 21, 33, 2, 1, '#38bdf8');

    // Cauda listrada fofa
    p(ctx, 3 + leanX, 20, 7, 8, OUTLINE);
    p(ctx, 4 + leanX, 21, 5, 6, '#8b5a2b');
    p(ctx, 4 + leanX, 23, 5, 2, '#3e2723');

    // Patas no skate
    p(ctx, 10 + leanX, 26, 4, 4, OUTLINE);
    p(ctx, 11 + leanX, 27, 2, 2, '#3e2723');
    p(ctx, 18 + leanX, 26, 4, 4, OUTLINE);
    p(ctx, 19 + leanX, 27, 2, 2, '#3e2723');

    // Corpo robusto castanho + barriga creme
    p(ctx, 8 + leanX, 16, 16, 11, OUTLINE);
    p(ctx, 9 + leanX, 17, 14, 9, '#8b5a2b');
    p(ctx, 11 + leanX, 19, 10, 7, '#f3e5ab');

    // Lenço ao pescoço
    p(ctx, 9 + leanX, 15, 14, 3, OUTLINE);
    p(ctx, 10 + leanX, 16, 12, 2, '#e63946');
    p(ctx, 20 + leanX, 17, 4, 3, '#b91c2b');

    // Cabeça e máscara escura de guaxinim
    p(ctx, 9 + leanX, 7, 14, 9, OUTLINE);
    p(ctx, 10 + leanX, 8, 12, 7, '#a47148');
    p(ctx, 11 + leanX, 10, 10, 3, '#3e2723');
    p(ctx, 12 + leanX, 11, 2, 2, '#ffffff');
    p(ctx, 18 + leanX, 11, 2, 2, '#ffffff');
    p(ctx, 15 + leanX, 13, 2, 1, OUTLINE);

    // Chapéu de palha gigante (Kasa) + folha verde no topo
    p(ctx, 4 + leanX, 5 + tipHat, 24, 4, OUTLINE);
    p(ctx, 7 + leanX, 3 + tipHat, 18, 3, OUTLINE);
    p(ctx, 5 + leanX, 6 + tipHat, 22, 2, '#e9c46a');
    p(ctx, 8 + leanX, 4 + tipHat, 16, 2, '#f4d35e');
    p(ctx, 12 + leanX, 2 + tipHat, 8, 2, '#d4a373');
    // Folha verde característica do Tanuki
    p(ctx, 19 + leanX, 1 + tipHat, 5, 3, OUTLINE);
    p(ctx, 20 + leanX, 2 + tipHat, 3, 1, '#22c55e');

    // Braços equilibrando (ou aplaudindo se derrotado)
    if (isDefeated) {
      p(ctx, 12, 18 + (frame === 1 ? -1 : 0), 8, 4, OUTLINE);
      p(ctx, 13, 19 + (frame === 1 ? -1 : 0), 6, 2, '#f3e5ab');
    } else {
      const armL = frame === 1 ? -2 : 0;
      const armR = frame === 3 ? -2 : 0;
      p(ctx, 4 + leanX, 17 + armL, 5, 3, OUTLINE);
      p(ctx, 5 + leanX, 18 + armL, 3, 1, '#8b5a2b');
      p(ctx, 23 + leanX, 17 + armR, 5, 3, OUTLINE);
      p(ctx, 24 + leanX, 18 + armR, 3, 1, '#8b5a2b');
    }
  }

  // 3. FUKURO (Montanha Nevada — Penhasco)
  private paintFukuro(
    ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D,
    state: ChampionStateKey,
    frame: number
  ): void {
    const isDefeated = state === 'DEFEATED';
    const headTilt = isDefeated ? 0 : frame === 1 ? -1 : frame === 3 ? 1 : 0;
    const wingSpread = isDefeated ? (frame === 1 ? 2 : 1) : frame === 1 || frame === 3 ? 1 : 0;

    // Garras douradas
    p(ctx, 10, 31, 4, 3, OUTLINE);
    p(ctx, 11, 31, 2, 2, '#ffb703');
    p(ctx, 18, 31, 4, 3, OUTLINE);
    p(ctx, 19, 31, 2, 2, '#ffb703');

    // Asas com padrões geométricos Ainu (#1d3557 + #fffdf9 + #ffb703)
    p(ctx, 4 - wingSpread, 14, 7, 14, OUTLINE);
    p(ctx, 5 - wingSpread, 15, 5, 12, '#1d3557');
    p(ctx, 6 - wingSpread, 17, 3, 2, '#fffdf9');
    p(ctx, 6 - wingSpread, 21, 3, 2, '#ffb703');

    p(ctx, 21 + wingSpread, 14, 7, 14, OUTLINE);
    p(ctx, 22 + wingSpread, 15, 5, 12, '#1d3557');
    p(ctx, 23 + wingSpread, 17, 3, 2, '#fffdf9');
    p(ctx, 23 + wingSpread, 21, 3, 2, '#ffb703');

    // Tronco coruja majestosa
    p(ctx, 8, 13, 16, 19, OUTLINE);
    p(ctx, 9, 14, 14, 17, '#1d3557');
    // Peito branco com motivos Ainu em losango dourado/azul
    p(ctx, 11, 16, 10, 13, '#fffdf9');
    p(ctx, 15, 18, 2, 2, '#1d3557');
    p(ctx, 14, 21, 4, 2, '#ffb703');
    p(ctx, 15, 24, 2, 2, '#1d3557');

    // Cinto de escalada + saco de magnésio + mosquetões metálicos
    p(ctx, 9, 25, 14, 2, '#0f172a');
    p(ctx, 7, 25, 4, 5, OUTLINE); // saco de magnésio
    p(ctx, 8, 26, 2, 3, '#e2e8f0');
    p(ctx, 21, 24, 3, 4, OUTLINE); // mosquetões
    p(ctx, 22, 25, 1, 2, '#cbd5e1');

    // Cabeça sábia com penachos & inclinação sutil
    const hy = isDefeated && frame === 1 ? 4 : 3;
    p(ctx, 7 + headTilt, hy, 5, 5, OUTLINE);
    p(ctx, 8 + headTilt, hy + 1, 3, 3, '#1d3557');
    p(ctx, 20 + headTilt, hy, 5, 5, OUTLINE);
    p(ctx, 21 + headTilt, hy + 1, 3, 3, '#1d3557');

    p(ctx, 9 + headTilt, hy + 2, 14, 10, OUTLINE);
    p(ctx, 10 + headTilt, hy + 3, 12, 8, '#fffdf9');
    // Disco facial azul-marinho & olhos sábios dourados
    p(ctx, 11 + headTilt, hy + 4, 4, 4, '#1d3557');
    p(ctx, 17 + headTilt, hy + 4, 4, 4, '#1d3557');
    p(ctx, 12 + headTilt, hy + 5, 2, 2, '#ffb703');
    p(ctx, 18 + headTilt, hy + 5, 2, 2, '#ffb703');
    // Bico dourado
    p(ctx, 15 + headTilt, hy + 7, 2, 3, '#ffb703');
  }

  // 4. OS ONI — AKA-ONI & AO-ONI (Campo de Lava — Estádio)
  private paintOniDuo(
    ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D,
    state: ChampionStateKey,
    frame: number
  ): void {
    const isDefeated = state === 'DEFEATED';
    const hop = isDefeated ? (frame % 2 === 1 ? -1 : 0) : 0;

    // --- AKA-ONI (Esquerda: Vermelho #c0392b, UM chifre) ---
    p(ctx, 3, 27, 4, 6, OUTLINE);
    p(ctx, 4, 28, 2, 4, '#c0392b');
    p(ctx, 9, 27, 4, 6, OUTLINE);
    p(ctx, 10, 28, 2, 4, '#c0392b');
    p(ctx, 2, 22, 12, 6, OUTLINE);
    p(ctx, 3, 23, 10, 4, '#f59e0b');
    p(ctx, 5, 24, 2, 2, OUTLINE);
    p(ctx, 9, 24, 2, 2, OUTLINE);
    // Tronco musculado & ombreiras de Rugby
    p(ctx, 2, 13, 12, 10, OUTLINE);
    p(ctx, 3, 14, 10, 8, '#c0392b');
    p(ctx, 1, 13, 4, 4, '#1e293b');
    p(ctx, 11, 13, 4, 4, '#1e293b');
    p(ctx, 2, 14, 2, 1, '#f59e0b');
    // Cabeça + UM chifre central
    p(ctx, 6, 3, 4, 4, OUTLINE);
    p(ctx, 7, 4, 2, 2, '#fef3c7');
    p(ctx, 3, 6, 10, 8, OUTLINE);
    p(ctx, 4, 7, 8, 6, '#c0392b');
    p(ctx, 4, 6, 8, 2, '#1e293b');
    p(ctx, 5, 9, 2, 2, '#fef08a');
    p(ctx, 9, 9, 2, 2, '#fef08a');

    // --- AO-ONI (Direita: Azul #2980b9, DOIS chifres) ---
    p(ctx, 19, 27, 4, 6, OUTLINE);
    p(ctx, 20, 28, 2, 4, '#2980b9');
    p(ctx, 25, 27, 4, 6, OUTLINE);
    p(ctx, 26, 28, 2, 4, '#2980b9');
    p(ctx, 18, 22, 12, 6, OUTLINE);
    p(ctx, 19, 23, 10, 4, '#f59e0b');
    p(ctx, 21, 24, 2, 2, OUTLINE);
    p(ctx, 25, 24, 2, 2, OUTLINE);
    // Tronco musculado & ombreiras de Rugby
    p(ctx, 18, 13, 12, 10, OUTLINE);
    p(ctx, 19, 14, 10, 8, '#2980b9');
    p(ctx, 17, 13, 4, 4, '#1e293b');
    p(ctx, 27, 13, 4, 4, '#1e293b');
    p(ctx, 28, 14, 2, 1, '#ef4444');
    // Cabeça + DOIS chifres
    p(ctx, 19, 3, 3, 4, OUTLINE);
    p(ctx, 20, 4, 1, 2, '#fef3c7');
    p(ctx, 26, 3, 3, 4, OUTLINE);
    p(ctx, 27, 4, 1, 2, '#fef3c7');
    p(ctx, 19, 6, 10, 8, OUTLINE);
    p(ctx, 20, 7, 8, 6, '#2980b9');
    p(ctx, 20, 6, 8, 2, '#1e293b');
    p(ctx, 21, 9, 2, 2, '#fef08a');
    p(ctx, 25, 9, 2, 2, '#fef08a');

    if (isDefeated) {
      // Braços internos erguidos segurando Lucky em celebração no estádio!
      p(ctx, 11, 8 + hop, 3, 6, '#c0392b');
      p(ctx, 18, 8 + hop, 3, 6, '#2980b9');
      // Mini Lucky erguida com hachimaki vermelho & bola dourada de rugby
      p(ctx, 12, 1 + hop, 8, 8, OUTLINE);
      p(ctx, 13, 2 + hop, 6, 6, '#fffdf9'); // rosto
      p(ctx, 12, 0 + hop, 2, 2, '#1e293b'); // orelha esq preta
      p(ctx, 18, 0 + hop, 2, 2, '#ea580c'); // orelha dir laranja
      p(ctx, 13, 2 + hop, 6, 2, '#dc2626'); // hachimaki
      p(ctx, 14, 5 + hop, 1, 1, '#064e3b');
      p(ctx, 17, 5 + hop, 1, 1, '#064e3b');
      p(ctx, 13, 8 + hop, 6, 4, '#dc2626'); // túnica
      p(ctx, 14, 11 + hop, 4, 3, '#f59e0b'); // bola / brilho dourado
      return;
    }

    // Bola oval de Rugby animada passando/quicando entre Aka-Oni e Ao-Oni
    let ballX = 14;
    let ballY = 17;
    if (frame === 0) {
      ballX = 9;
      ballY = 18;
    } else if (frame === 1) {
      ballX = 14;
      ballY = 11;
    } else if (frame === 2) {
      ballX = 19;
      ballY = 18;
    } else {
      ballX = 14;
      ballY = 21; // quique
    }
    p(ctx, ballX, ballY, 5, 4, OUTLINE);
    p(ctx, ballX + 1, ballY + 1, 3, 2, '#8b4513');
    p(ctx, ballX + 2, ballY + 1, 1, 1, '#fffdf9');
  }

  // 5. YOICHI (Lago de Lótus — Kyūdōjō)
  private paintYoichi(
    ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D,
    state: ChampionStateKey,
    frame: number
  ): void {
    const isDefeated = state === 'DEFEATED';
    const breath = isDefeated ? (frame === 1 ? 1 : 0) : frame === 1 || frame === 2 ? -1 : 0;

    // Sandálias & hakama tradicional azul (#1d4ed8 / #2563eb)
    p(ctx, 10, 30, 5, 4, OUTLINE);
    p(ctx, 11, 31, 3, 2, '#fffdf9');
    p(ctx, 17, 30, 5, 4, OUTLINE);
    p(ctx, 18, 31, 3, 2, '#fffdf9');

    p(ctx, 9, 19 + breath, 14, 12, OUTLINE);
    p(ctx, 10, 20 + breath, 12, 10, '#1d4ed8');
    p(ctx, 13, 21 + breath, 1, 8, '#1e3a8a'); // pregas da hakama
    p(ctx, 18, 21 + breath, 1, 8, '#1e3a8a');

    // Quimono superior branco + faixa índigo
    p(ctx, 10, 12 + breath, 12, 9, OUTLINE);
    p(ctx, 11, 13 + breath, 10, 7, '#fffdf9');
    p(ctx, 11, 18 + breath, 10, 2, '#1d4ed8');

    // Cabeça samurai serena com coque tradicional e faixa branca
    p(ctx, 11, 4 + breath, 10, 9, OUTLINE);
    p(ctx, 13, 2 + breath, 6, 3, OUTLINE);
    p(ctx, 14, 3 + breath, 4, 2, '#1e293b'); // coque samurai
    p(ctx, 12, 5 + breath, 8, 7, '#fde2c4');
    p(ctx, 12, 5 + breath, 8, 2, '#1e293b');
    p(ctx, 12, 6 + breath, 8, 1, '#fffdf9'); // bandana branca
    p(ctx, 13, 8 + breath, 2, 2, OUTLINE);
    p(ctx, 17, 8 + breath, 2, 2, OUTLINE);

    // Arco longo assimétrico Yumi na mão esquerda (erguido em saudação quando derrotado!)
    if (isDefeated) {
      const lift = frame === 1 ? -1 : 0;
      p(ctx, 3, 0 + lift, 4, 24, OUTLINE);
      p(ctx, 4, 1 + lift, 2, 22, '#9c4221');
      p(ctx, 6, 1 + lift, 1, 22, '#f8fafc'); // corda
      p(ctx, 7, 13 + lift, 4, 3, OUTLINE);
      p(ctx, 8, 14 + lift, 2, 1, '#fde2c4'); // mão erguendo o arco
      p(ctx, 2, 0 + lift, 2, 2, '#fde047'); // brilho de saudação no topo do arco
    } else {
      p(ctx, 4, 3 + breath, 4, 28, OUTLINE);
      p(ctx, 5, 4 + breath, 2, 26, '#9c4221');
      p(ctx, 7, 4 + breath, 1, 26, '#f8fafc'); // corda
      // Flecha posicionada com ponta luminosa
      p(ctx, 6, 13 + breath, 7, 1, '#e2e8f0');
      p(ctx, 5, 12 + breath, 2, 3, '#fef08a');
    }

    // Leque dourado dobrável na mão direita
    const fanY = isDefeated ? 10 + breath : 14 + breath;
    p(ctx, 22, fanY, 7, 6, OUTLINE);
    p(ctx, 23, fanY + 1, 5, 4, '#f1c40f');
    p(ctx, 25, fanY + 2, 2, 2, '#dc2626'); // sol vermelho no leque
  }

  // 6. TRIBO KIJIMUNA (Praia Tropical — Pista de Maratona)
  private paintKijimunaTrio(
    ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D,
    state: ChampionStateKey,
    frame: number
  ): void {
    const isDefeated = state === 'DEFEATED';
    const positions = [
      { x: 1, y: 8, phase: 0 },
      { x: 19, y: 8, phase: 2 },
      { x: 10, y: 12, phase: 1 }, // líder frontal no centro
    ];

    for (const member of positions) {
      const f = (frame + member.phase) % 4;
      const jogHop = isDefeated ? (frame === 1 ? -1 : 0) : f === 0 || f === 2 ? -1 : 0;
      const stretchArm = !isDefeated && f === 3 ? -2 : 0;
      const mx = member.x;
      const my = member.y + jogHop;

      // Pernas correndo sem sair do lugar
      const legOff = !isDefeated && f === 0 ? 1 : !isDefeated && f === 2 ? -1 : 0;
      p(ctx, mx + 2, my + 16 + legOff, 3, 5, OUTLINE);
      p(ctx, mx + 3, my + 17 + legOff, 1, 3, '#b45309');
      p(ctx, mx + 7, my + 16 - legOff, 3, 5, OUTLINE);
      p(ctx, mx + 8, my + 17 - legOff, 1, 3, '#b45309');

      // Tanga de folhas verdes
      p(ctx, mx + 2, my + 12, 8, 5, OUTLINE);
      p(ctx, mx + 3, my + 13, 6, 3, '#16a34a');
      p(ctx, mx + 4, my + 14, 4, 1, '#4ade80');

      // Tronco & braços em alongamento / aplauso
      p(ctx, mx + 2, my + 7, 8, 6, OUTLINE);
      p(ctx, mx + 3, my + 8, 6, 4, '#d97706');
      p(ctx, mx, my + 8 + stretchArm, 3, 4, OUTLINE);
      p(ctx, mx + 1, my + 9 + stretchArm, 1, 2, '#d97706');
      p(ctx, mx + 9, my + 8 - stretchArm, 3, 4, OUTLINE);
      p(ctx, mx + 10, my + 9 - stretchArm, 1, 2, '#d97706');

      // Cabelo vermelho vivo desalinhado + coroa de hibisco
      p(ctx, mx, my - 2, 12, 7, OUTLINE);
      p(ctx, mx + 1, my - 1, 10, 5, '#ef4444');
      p(ctx, mx + 2, my - 3, 3, 2, '#dc2626');
      p(ctx, mx + 7, my - 3, 3, 2, '#dc2626');
      // Flor de hibisco na cabeça
      p(ctx, mx + 7, my, 4, 3, '#ff4d6d');
      p(ctx, mx + 8, my + 1, 2, 1, '#fde047');

      // Rosto alegre
      p(ctx, mx + 2, my + 3, 8, 5, OUTLINE);
      p(ctx, mx + 3, my + 4, 6, 3, '#d97706');
      p(ctx, mx + 4, my + 4, 1, 2, OUTLINE);
      p(ctx, mx + 7, my + 4, 1, 2, OUTLINE);
    }
  }

  // 7. PRINCESA OTOHIME & URASHIMA TARŌ (Palácio Subaquático — Portal)
  private paintOtohimeAndTaro(
    ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D,
    state: ChampionStateKey,
    frame: number
  ): void {
    const isDefeated = state === 'DEFEATED';
    const wave = isDefeated ? (frame === 1 ? 1 : 0) : frame === 1 ? -1 : frame === 3 ? 1 : 0;

    // --- URASHIMA TARŌ (Esquerda) ---
    p(ctx, 3, 25, 4, 6, OUTLINE);
    p(ctx, 4, 26, 2, 4, '#3b82f6');
    p(ctx, 8, 25, 4, 6, OUTLINE);
    p(ctx, 9, 26, 2, 4, '#3b82f6');
    p(ctx, 2, 15 + wave, 10, 11, OUTLINE);
    p(ctx, 3, 16 + wave, 8, 9, '#b07d4f'); // colete de pescador
    p(ctx, 5, 17 + wave, 4, 7, '#1d4ed8');
    p(ctx, 3, 8 + wave, 8, 8, OUTLINE);
    p(ctx, 4, 9 + wave, 6, 6, '#fde2c4');
    p(ctx, 4, 8 + wave, 6, 2, '#1e293b');
    p(ctx, 5, 11 + wave, 1, 2, OUTLINE);
    p(ctx, 8, 11 + wave, 1, 2, OUTLINE);

    // --- PRINCESA OTOHIME (Centro-Direita) ---
    // Cabelo longo turquesa esvoaçante + mangas do quimono coral-rosa e verde-jade
    p(ctx, 13, 6 + wave, 16, 18, OUTLINE);
    p(ctx, 14, 7 + wave, 14, 16, '#0f766e');

    // Quimono esvoaçante (#ff758f coral-rosa e #2ec4b6 verde-jade)
    p(ctx, 14, 15 - wave, 14, 17, OUTLINE);
    p(ctx, 15, 16 - wave, 12, 15, '#ff758f');
    if (isDefeated) {
      // Braços erguidos em aplauso alegre após a vitória da Lucky
      const clap = frame % 2 === 0 ? 1 : 0;
      p(ctx, 13, 16, 4, 6, '#2ec4b6');
      p(ctx, 25, 16, 4, 6, '#2ec4b6');
      p(ctx, 17 + clap, 17, 2, 3, '#fff1e6');
      p(ctx, 22 - clap, 17, 2, 3, '#fff1e6');
    } else {
      p(ctx, 13, 18 - wave, 4, 9, '#2ec4b6'); // manga esquerda jade
      p(ctx, 25, 18 - wave, 4, 9, '#2ec4b6'); // manga direita jade
    }
    p(ctx, 16, 21 - wave, 10, 3, '#fff3b0'); // obi dourado-pérola
    p(ctx, 18, 24 - wave, 6, 7, '#2ec4b6');

    // Rosto delicado & coroa de conchas
    p(ctx, 16, 7 + wave, 10, 9, OUTLINE);
    p(ctx, 17, 8 + wave, 8, 7, '#fff1e6');
    p(ctx, 18, 11 + wave, 2, 2, '#1d3557');
    p(ctx, 22, 11 + wave, 2, 2, '#1d3557');
    p(ctx, 17, 3 + wave, 8, 4, OUTLINE);
    p(ctx, 18, 4 + wave, 6, 2, '#fff3b0'); // coroa de conchas
    p(ctx, 20, 4 + wave, 2, 2, '#ff758f');

    // --- TARTARUGA MARINHA (Base frontal esquerda) ---
    const tBob = frame % 2 === 1 ? -1 : 0;
    p(ctx, 2, 28 + tBob, 11, 7, OUTLINE);
    p(ctx, 3, 29 + tBob, 9, 5, '#2ec4b6'); // casco jade
    p(ctx, 5, 30 + tBob, 5, 3, '#15803d');
    p(ctx, 12, 30 + tBob, 3, 3, OUTLINE);
    p(ctx, 12, 31 + tBob, 2, 1, '#4ade80'); // cabeça
  }
}
