/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { RenderPipeline, YSortableEntity } from './renderPipeline';

export type Direction = 'DOWN' | 'UP' | 'LEFT' | 'RIGHT';
export type LowerDirection = 'down' | 'up' | 'left' | 'right';
export type LuckyAnimationState = 'IDLE' | 'WALK' | 'DASH' | 'CELEBRATE';

type SpriteBuffer = OffscreenCanvas | HTMLCanvasElement;

interface AtlasKey {
  dir: Direction;
  state: LuckyAnimationState;
  frame: number;
}

const DIRECTIONS: Direction[] = ['DOWN', 'UP', 'LEFT', 'RIGHT'];

// Paleta oficial 16-bits fiel à Lucky do Google Doodle Champion Island Games (STUDIO 4°C)
const PAL = {
  OUTLINE: '#1e1b18',
  FUR_WHITE: '#fffdf9',
  FUR_SHADE: '#e8dfd1',
  FUR_ORANGE: '#f39c12',
  FUR_ORANGE_DARK: '#d68910',
  FUR_BLACK: '#2b211e',
  FUR_BLACK_LIGHT: '#42332e',
  EAR_PINK: '#f4a6b8',
  CHEEK: '#fca5a5',
  TUNIC: '#1d3557',
  TUNIC_SHADE: '#11223a',
  TUNIC_LIGHT: '#2b4c7e',
  SASH: '#fffdf9',
  SASH_SHADE: '#d8dee9',
  SCARF: '#e63946',
  SCARF_DARK: '#b91c2b',
  SCARF_LIGHT: '#ff6b78',
  EYE: '#1e1b18',
  EYE_SHINE: '#ffffff',
} as const;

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

function normalizeDirection(dir: Direction | LowerDirection): Direction {
  switch (dir) {
    case 'up':
    case 'UP':
      return 'UP';
    case 'left':
    case 'LEFT':
      return 'LEFT';
    case 'right':
    case 'RIGHT':
      return 'RIGHT';
    case 'down':
    case 'DOWN':
    default:
      return 'DOWN';
  }
}

/**
 * Renderizador pixel-art 16-bits da protagonista Lucky, a Gata Ninja (24x28 -> 48x56).
 * Atlas completo pré-renderizado em OffscreenCanvas para 4 direções (DOWN, UP, LEFT, RIGHT)
 * e 4 estados animados (IDLE, WALK, DASH, CELEBRATE).
 */
export class LuckyCharacterRenderer {
  public static readonly FRAME_WIDTH = 24;
  public static readonly FRAME_HEIGHT = 28;
  public static readonly SCALE = 2;
  public static readonly RENDER_WIDTH = 48;
  public static readonly RENDER_HEIGHT = 56;
  public static readonly HITBOX_WIDTH = 24;
  public static readonly HITBOX_HEIGHT = 16;

  private readonly atlas: Map<string, SpriteBuffer> = new Map();
  private readonly silhouetteBuffers: Map<string, SpriteBuffer> = new Map();
  private readonly dashTintBuffers: Map<string, SpriteBuffer> = new Map();

  private currentState: LuckyAnimationState = 'IDLE';
  private currentDirection: Direction = 'DOWN';
  private idleTimerMs = 0;
  private walkDistanceTimer = 0;
  private dashTimerMs = 0;
  private celebrateRemainingMs = 0;
  private celebrateTimerMs = 0;
  private currentFrameIndex = 0;

  constructor() {
    if (typeof document !== 'undefined' || typeof OffscreenCanvas !== 'undefined') {
      this.buildSpriteAtlas();
    }
  }

  public triggerCelebrate(durationMs = 2400): void {
    this.celebrateRemainingMs = Math.max(this.celebrateRemainingMs, durationMs);
    this.celebrateTimerMs = 0;
    this.currentState = 'CELEBRATE';
    this.currentDirection = 'DOWN';
    this.currentFrameIndex = 0;
  }

  public isCelebrating(): boolean {
    return this.celebrateRemainingMs > 0;
  }

  public getState(): LuckyAnimationState {
    return this.currentState;
  }

  public getDirection(): Direction {
    return this.currentDirection;
  }

  public getCurrentDescriptor(): { dir: Direction; state: LuckyAnimationState; frame: number } {
    return {
      dir: this.currentDirection,
      state: this.currentState,
      frame: this.currentFrameIndex,
    };
  }

  /**
   * Atualiza a máquina de estados e cadência de quadros da animação.
   * @param deltaTime Tempo decorrido em segundos (dt) ou milissegundos (> 1 trata como ms)
   */
  public update(
    deltaTime: number,
    isMoving: boolean,
    isDashing: boolean,
    direction: Direction | LowerDirection
  ): void {
    const dtMs = deltaTime > 1 ? deltaTime : deltaTime * 1000;
    const clampedMs = Math.max(0, Math.min(100, dtMs));
    const normDir = normalizeDirection(direction);

    // Qualquer movimento cancela gentilmente a pose parada de celebração para resposta imediata
    if (isMoving) {
      this.celebrateRemainingMs = 0;
      this.currentDirection = normDir;

      if (isDashing) {
        this.currentState = 'DASH';
        this.dashTimerMs += clampedMs;
        this.currentFrameIndex = Math.floor(this.dashTimerMs / 105) % 2;
      } else {
        this.currentState = 'WALK';
        this.walkDistanceTimer += clampedMs;
        this.currentFrameIndex = Math.floor(this.walkDistanceTimer / 135) % 4;
      }
      return;
    }

    if (this.celebrateRemainingMs > 0) {
      this.celebrateRemainingMs = Math.max(0, this.celebrateRemainingMs - clampedMs);
      this.celebrateTimerMs += clampedMs;
      this.currentState = 'CELEBRATE';
      this.currentDirection = 'DOWN';
      this.currentFrameIndex = Math.floor(this.celebrateTimerMs / 240) % 2;
      if (this.celebrateRemainingMs === 0) {
        this.currentState = 'IDLE';
        this.currentDirection = normDir;
        this.currentFrameIndex = 0;
      }
      return;
    }

    // IDLE: 2 frames alternados a cada 450ms
    this.currentDirection = normDir;
    this.currentState = 'IDLE';
    this.idleTimerMs += clampedMs;
    this.currentFrameIndex = Math.floor(this.idleTimerMs / 450) % 2;
  }

  /**
   * Renderiza o frame atual da Lucky numa escala pixel-perfect 2x (48x56 px) nas coordenadas fornecidas.
   */
  public render(ctx: CanvasRenderingContext2D, x: number, y: number, timeMs: number): void {
    const frame = this.getActiveFrameBuffer(timeMs);
    if (!frame) return;

    const rx = Math.round(x);
    const ry = Math.round(y);
    const prevSmooth = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(
      frame,
      rx,
      ry,
      LuckyCharacterRenderer.RENDER_WIDTH,
      LuckyCharacterRenderer.RENDER_HEIGHT
    );
    ctx.imageSmoothingEnabled = prevSmooth;
  }

  /**
   * Contorno sutil pixel-art da silhueta para manter visibilidade quando Lucky passa atrás de copas/telhados (α = 0.72).
   */
  public renderSilhouetteOutline(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    const key = this.makeKey({
      dir: this.currentDirection,
      state: this.currentState,
      frame: this.currentFrameIndex,
    });
    const sil = this.silhouetteBuffers.get(key);
    if (!sil) return;

    const rx = Math.round(x);
    const ry = Math.round(y);
    const prevSmooth = ctx.imageSmoothingEnabled;
    const prevAlpha = ctx.globalAlpha;
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = 0.72;
    ctx.drawImage(
      sil,
      rx,
      ry,
      LuckyCharacterRenderer.RENDER_WIDTH,
      LuckyCharacterRenderer.RENDER_HEIGHT
    );
    ctx.globalAlpha = prevAlpha;
    ctx.imageSmoothingEnabled = prevSmooth;
  }

  /**
   * Renderiza uma silhueta fantasma azul-índigo (#3a86ff) usada como afterimage durante o Dash.
   */
  public renderDashSilhouette(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    alpha: number,
    dir: Direction,
    state: LuckyAnimationState,
    frame: number
  ): void {
    const key = this.makeKey({ dir, state, frame });
    const tinted = this.dashTintBuffers.get(key);
    if (!tinted) return;

    const rx = Math.round(x);
    const ry = Math.round(y);
    const prevSmooth = ctx.imageSmoothingEnabled;
    const prevAlpha = ctx.globalAlpha;
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.drawImage(
      tinted,
      rx,
      ry,
      LuckyCharacterRenderer.RENDER_WIDTH,
      LuckyCharacterRenderer.RENDER_HEIGHT
    );
    ctx.globalAlpha = prevAlpha;
    ctx.imageSmoothingEnabled = prevSmooth;
  }

  /**
   * Empacota Lucky numa YSortableEntity compatível com o RenderPipeline de 5 camadas,
   * ancorando sortY exatamente na base das patas (y + height - 4) e hitbox compacta 24x16 nos pés.
   */
  public createYSortableEntity(
    drawX: number,
    drawY: number,
    cameraX: number,
    cameraY: number
  ): YSortableEntity {
    const height = LuckyCharacterRenderer.RENDER_HEIGHT;
    const width = LuckyCharacterRenderer.RENDER_WIDTH;
    return {
      id: 'player_lucky',
      x: drawX,
      y: drawY,
      width,
      height,
      sortY: drawY + height - 4,
      hitbox: {
        offsetX: (width - LuckyCharacterRenderer.HITBOX_WIDTH) * 0.5, // 12
        offsetY: height - LuckyCharacterRenderer.HITBOX_HEIGHT - 4, // 36
        width: LuckyCharacterRenderer.HITBOX_WIDTH, // 24
        height: LuckyCharacterRenderer.HITBOX_HEIGHT, // 16
      },
      shadowRadiusX: 16,
      render: (ctx, timeMs) => {
        this.render(ctx, drawX - cameraX, drawY - cameraY, timeMs);
      },
    };
  }

  private getActiveFrameBuffer(timeMs: number): SpriteBuffer | undefined {
    // Suporta fallback temporal determinístico caso render seja chamado diretamente
    let frameIdx = this.currentFrameIndex;
    if (this.currentState === 'IDLE') {
      frameIdx = Math.floor((this.idleTimerMs > 0 ? this.idleTimerMs : timeMs) / 450) % 2;
    }
    const key = this.makeKey({
      dir: this.currentDirection,
      state: this.currentState,
      frame: frameIdx,
    });
    return this.atlas.get(key);
  }

  private makeKey(k: AtlasKey): string {
    return `${k.dir}_${k.state}_${k.frame}`;
  }

  // =========================================================================
  // CONSTRUTOR DO ATLAS PIXEL-ART 24x28 (4 DIREÇÕES × 4 ESTADOS)
  // =========================================================================

  private buildSpriteAtlas(): void {
    const stateFrameCounts: Record<LuckyAnimationState, number> = {
      IDLE: 2,
      WALK: 4,
      DASH: 2,
      CELEBRATE: 2,
    };

    for (const dir of DIRECTIONS) {
      for (const state of Object.keys(stateFrameCounts) as LuckyAnimationState[]) {
        const count = stateFrameCounts[state];
        for (let frame = 0; frame < count; frame++) {
          const { canvas, ctx } = createOffscreenSprite(
            LuckyCharacterRenderer.FRAME_WIDTH,
            LuckyCharacterRenderer.FRAME_HEIGHT
          );
          this.paintLuckyFrame(ctx, dir, state, frame);
          const key = this.makeKey({ dir, state, frame });
          this.atlas.set(key, canvas);
          this.silhouetteBuffers.set(key, this.buildSilhouetteMask(canvas));
          this.dashTintBuffers.set(key, this.buildDashTintMask(canvas));
        }
      }
    }
  }

  /**
   * Gera versão azul-índigo (#3a86ff) pré-processada de cada frame para afterimages de Dash em O(1).
   */
  private buildDashTintMask(source: SpriteBuffer): SpriteBuffer {
    const W = LuckyCharacterRenderer.FRAME_WIDTH;
    const H = LuckyCharacterRenderer.FRAME_HEIGHT;
    const { canvas: out, ctx } = createOffscreenSprite(W, H);
    ctx.drawImage(source, 0, 0);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = '#3a86ff';
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over';
    return out;
  }

  /**
   * Cria contorno dourado/marfim de 1px na grade 24x28 para leitura atrás de árvores e telhados.
   */
  private buildSilhouetteMask(source: SpriteBuffer): SpriteBuffer {
    const W = LuckyCharacterRenderer.FRAME_WIDTH;
    const H = LuckyCharacterRenderer.FRAME_HEIGHT;
    const { canvas: tmp, ctx: tCtx } = createOffscreenSprite(W, H);
    tCtx.drawImage(source, 0, 0);
    const img = tCtx.getImageData(0, 0, W, H);
    const data = img.data;

    const { canvas: out, ctx: oCtx } = createOffscreenSprite(W, H);
    const isOpaque = (x: number, y: number): boolean => {
      if (x < 0 || x >= W || y < 0 || y >= H) return false;
      return data[(y * W + x) * 4 + 3] > 20;
    };

    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        if (isOpaque(x, y)) continue;
        const touchesBody =
          isOpaque(x - 1, y) ||
          isOpaque(x + 1, y) ||
          isOpaque(x, y - 1) ||
          isOpaque(x, y + 1);
        if (touchesBody) {
          p(oCtx, x, y, 1, 1, '#fef08a');
        }
      }
    }
    return out;
  }

  /**
   * Desenha um quadro individual da Lucky na grade interna 24x28 respeitando
   * rigorosamente as cores Calico, traje índigo, faixa branca, bandana vermelha e cauda tricolor.
   */
  private paintLuckyFrame(
    ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D,
    dir: Direction,
    state: LuckyAnimationState,
    frame: number
  ): void {
    // Deslocamentos cinéticos por estado e quadro
    let headYOff = 0;
    let bodyYOff = 0;
    let bodyLeanX = 0;
    let scarfWave = 0;
    let tailPhase = 0;
    let legStep: -1 | 0 | 1 = 0;
    let armSwing: -1 | 0 | 1 = 0;

    if (state === 'IDLE') {
      // Respiração sutil (subida/descida de 1 px) e leve balanço da cauda e lenço
      headYOff = frame === 1 ? 1 : 0;
      bodyYOff = frame === 1 ? 1 : 0;
      scarfWave = frame === 1 ? 1 : 0;
      tailPhase = frame === 1 ? 1 : 0;
    } else if (state === 'WALK') {
      // 4 frames: passo esquerdo (-1), neutro (0), passo direito (+1), neutro (0)
      if (frame === 0) {
        legStep = -1;
        armSwing = 1;
        headYOff = -1;
        bodyYOff = -1;
        scarfWave = 1;
        tailPhase = -1;
      } else if (frame === 2) {
        legStep = 1;
        armSwing = -1;
        headYOff = -1;
        bodyYOff = -1;
        scarfWave = -1;
        tailPhase = 1;
      } else {
        legStep = 0;
        armSwing = 0;
        headYOff = 0;
        bodyYOff = 0;
      }
    } else if (state === 'DASH') {
      // Postura inclinada ninja para a frente + lenço vermelho totalmente esticado para trás
      bodyYOff = frame === 0 ? 1 : 2;
      headYOff = bodyYOff;
      bodyLeanX = dir === 'LEFT' ? -2 : dir === 'RIGHT' ? 2 : 0;
      legStep = frame === 0 ? -1 : 1;
      scarfWave = frame === 0 ? 0 : 1;
      tailPhase = frame === 0 ? -1 : 1;
    } else if (state === 'CELEBRATE') {
      // Salto vitorioso frontal com ambas as patas erguidas
      const hop = frame === 1 ? -2 : 0;
      headYOff = hop;
      bodyYOff = hop;
      scarfWave = frame === 1 ? -1 : 1;
      tailPhase = frame === 1 ? 1 : -1;
    }

    const effectiveDir: Direction = state === 'CELEBRATE' ? 'DOWN' : dir;

    if (effectiveDir === 'DOWN') {
      this.drawFrontView(ctx, state, headYOff, bodyYOff, legStep, armSwing, scarfWave, tailPhase);
    } else if (effectiveDir === 'UP') {
      this.drawBackView(ctx, state, headYOff, bodyYOff, legStep, armSwing, scarfWave, tailPhase);
    } else {
      const facingRight = effectiveDir === 'RIGHT';
      this.drawSideView(
        ctx,
        facingRight,
        state,
        headYOff,
        bodyYOff,
        bodyLeanX,
        legStep,
        armSwing,
        scarfWave,
        tailPhase
      );
    }
  }

  // -------------------------------------------------------------------------
  // VISTA FRONTAL (DOWN & CELEBRATE)
  // -------------------------------------------------------------------------
  private drawFrontView(
    ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D,
    state: LuckyAnimationState,
    headYOff: number,
    bodyYOff: number,
    legStep: -1 | 0 | 1,
    armSwing: -1 | 0 | 1,
    scarfWave: number,
    tailPhase: number
  ): void {
    const by = 14 + bodyYOff;
    const hy = 3 + headYOff;

    // 1. Pontas do lenço vermelho e cauda tricolor visíveis atrás da silhueta
    const tailX = 16 + tailPhase;
    const tailY = by + 4;
    p(ctx, tailX, tailY - 2, 4, 6, PAL.OUTLINE);
    p(ctx, tailX + 1, tailY - 1, 2, 4, PAL.FUR_WHITE);
    p(ctx, tailX + 1, tailY - 2, 2, 2, PAL.FUR_ORANGE);
    p(ctx, tailX + 2, tailY - 3, 2, 1, PAL.FUR_BLACK);

    // Duas pontas soltas do lenço vermelho esvoaçando pelo ombro esquerdo (vista de quem olha)
    const stY = by + scarfWave;
    p(ctx, 3, stY, 4, 5, PAL.OUTLINE);
    p(ctx, 4, stY + 1, 2, 3, PAL.SCARF);
    if (state === 'DASH' || state === 'CELEBRATE') {
      p(ctx, 2, stY - 1, 3, 4, PAL.OUTLINE);
      p(ctx, 3, stY, 2, 2, PAL.SCARF_LIGHT);
    }

    // 2. Pernas e patas brancas (base próxima a y = 26 para alinhar com sortY)
    const leftLegY = by + 9 + (legStep === -1 ? -1 : 0);
    const rightLegY = by + 9 + (legStep === 1 ? -1 : 0);
    // Perna esquerda (x=8..11)
    p(ctx, 7, leftLegY - 1, 5, 5, PAL.OUTLINE);
    p(ctx, 8, leftLegY - 1, 3, 2, PAL.TUNIC_SHADE);
    p(ctx, 8, leftLegY + 1, 3, 2, PAL.FUR_WHITE);
    // Perna direita (x=13..16)
    p(ctx, 12, rightLegY - 1, 5, 5, PAL.OUTLINE);
    p(ctx, 13, rightLegY - 1, 3, 2, PAL.TUNIC_SHADE);
    p(ctx, 13, rightLegY + 1, 3, 2, PAL.FUR_WHITE);

    // 3. Túnica Ninja azul-índigo (#1d3557) e faixa branca na cintura
    p(ctx, 7, by, 10, 10, PAL.OUTLINE);
    p(ctx, 8, by + 1, 8, 8, PAL.TUNIC);
    p(ctx, 8, by + 6, 8, 3, PAL.TUNIC_SHADE);
    // Detalhe em V da gola ninja
    p(ctx, 11, by + 1, 2, 3, PAL.FUR_WHITE);
    // Faixa branca na cintura
    p(ctx, 8, by + 5, 8, 2, PAL.SASH);
    p(ctx, 13, by + 5, 2, 1, PAL.SASH_SHADE);

    // 4. Braços e Patas (normais, inclinados no DASH ou erguidos no CELEBRATE)
    if (state === 'CELEBRATE') {
      // Ambas as patas erguidas com alegria!
      p(ctx, 4, by - 5, 4, 6, PAL.OUTLINE);
      p(ctx, 5, by - 4, 2, 2, PAL.FUR_WHITE);
      p(ctx, 5, by - 2, 2, 2, PAL.TUNIC);

      p(ctx, 16, by - 5, 4, 6, PAL.OUTLINE);
      p(ctx, 17, by - 4, 2, 2, PAL.FUR_WHITE);
      p(ctx, 17, by - 2, 2, 2, PAL.TUNIC);
    } else {
      const armLY = by + 1 + (armSwing === 1 ? -1 : armSwing === -1 ? 1 : 0);
      const armRY = by + 1 + (armSwing === -1 ? -1 : armSwing === 1 ? 1 : 0);
      p(ctx, 5, armLY, 3, 6, PAL.OUTLINE);
      p(ctx, 6, armLY + 1, 2, 3, PAL.TUNIC);
      p(ctx, 6, armLY + 4, 2, 1, PAL.FUR_WHITE);

      p(ctx, 16, armRY, 3, 6, PAL.OUTLINE);
      p(ctx, 16, armRY + 1, 2, 3, PAL.TUNIC);
      p(ctx, 16, armRY + 4, 2, 1, PAL.FUR_WHITE);
    }

    // 5. Lenço/Bandana vermelha no pescoço (#e63946)
    p(ctx, 7, by - 1, 10, 3, PAL.OUTLINE);
    p(ctx, 8, by, 8, 2, PAL.SCARF);
    p(ctx, 9, by, 3, 1, PAL.SCARF_LIGHT);

    // 6. Cabeça Felina Calico (24x28 centrado em x=5..18)
    // Orelhas pontudas (Direita da Lucky = esquerda da tela -> laranja; Esquerda da Lucky = direita -> castanho-escuro)
    p(ctx, 5, hy - 2, 5, 5, PAL.OUTLINE); // Orelha direita (laranja)
    p(ctx, 6, hy - 1, 3, 3, PAL.FUR_ORANGE);
    p(ctx, 7, hy, 1, 2, PAL.EAR_PINK);

    p(ctx, 14, hy - 2, 5, 5, PAL.OUTLINE); // Orelha esquerda (preta/castanha)
    p(ctx, 15, hy - 1, 3, 3, PAL.FUR_BLACK);
    p(ctx, 16, hy, 1, 2, PAL.EAR_PINK);

    // Contorno e rosto branco creme (#fffdf9)
    p(ctx, 5, hy + 2, 14, 10, PAL.OUTLINE);
    p(ctx, 6, hy + 1, 12, 11, PAL.OUTLINE);
    p(ctx, 6, hy + 2, 12, 9, PAL.FUR_WHITE);
    p(ctx, 7, hy + 1, 10, 1, PAL.FUR_WHITE);
    // Sombreamento sutil no queixo
    p(ctx, 7, hy + 10, 10, 1, PAL.FUR_SHADE);

    // Mancha laranja-dourada (#f39c12) sobre orelha e olho direito (x=6..10)
    p(ctx, 6, hy + 2, 4, 5, PAL.FUR_ORANGE);
    p(ctx, 7, hy + 1, 3, 2, PAL.FUR_ORANGE);
    // Mancha escura sutil no topo da orelha esquerda (x=15..17)
    p(ctx, 15, hy + 2, 3, 3, PAL.FUR_BLACK);

    // Expressão facial
    if (state === 'CELEBRATE') {
      // Olhos felizes em arco (^ ^) e sorriso aberto vitorioso
      p(ctx, 8, hy + 6, 2, 1, PAL.EYE);
      p(ctx, 7, hy + 7, 1, 1, PAL.EYE);
      p(ctx, 10, hy + 7, 1, 1, PAL.EYE);

      p(ctx, 14, hy + 6, 2, 1, PAL.EYE);
      p(ctx, 13, hy + 7, 1, 1, PAL.EYE);
      p(ctx, 16, hy + 7, 1, 1, PAL.EYE);

      p(ctx, 7, hy + 8, 1, 1, PAL.CHEEK);
      p(ctx, 16, hy + 8, 1, 1, PAL.CHEEK);
      // Sorriso aberto rosado
      p(ctx, 11, hy + 8, 2, 2, PAL.SCARF);
    } else {
      // Olhos expressivos com brilho branco + focinho delicado
      p(ctx, 8, hy + 5, 2, 3, PAL.EYE);
      p(ctx, 8, hy + 5, 1, 1, PAL.EYE_SHINE);

      p(ctx, 14, hy + 5, 2, 3, PAL.EYE);
      p(ctx, 14, hy + 5, 1, 1, PAL.EYE_SHINE);

      // Narizinho & boca felina
      p(ctx, 11, hy + 8, 2, 1, PAL.CHEEK);
      p(ctx, 10, hy + 9, 1, 1, PAL.OUTLINE);
      p(ctx, 13, hy + 9, 1, 1, PAL.OUTLINE);
    }
  }

  // -------------------------------------------------------------------------
  // VISTA TRASEIRA (UP)
  // -------------------------------------------------------------------------
  private drawBackView(
    ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D,
    state: LuckyAnimationState,
    headYOff: number,
    bodyYOff: number,
    legStep: -1 | 0 | 1,
    armSwing: -1 | 0 | 1,
    scarfWave: number,
    tailPhase: number
  ): void {
    const by = 14 + bodyYOff;
    const hy = 3 + headYOff;

    // 1. Pernas e patas traseiras
    const leftLegY = by + 9 + (legStep === -1 ? -1 : 0);
    const rightLegY = by + 9 + (legStep === 1 ? -1 : 0);
    p(ctx, 7, leftLegY - 1, 5, 5, PAL.OUTLINE);
    p(ctx, 8, leftLegY - 1, 3, 2, PAL.TUNIC_SHADE);
    p(ctx, 8, leftLegY + 1, 3, 2, PAL.FUR_WHITE);

    p(ctx, 12, rightLegY - 1, 5, 5, PAL.OUTLINE);
    p(ctx, 13, rightLegY - 1, 3, 2, PAL.TUNIC_SHADE);
    p(ctx, 13, rightLegY + 1, 3, 2, PAL.FUR_WHITE);

    // 2. Braços alternando durante caminhada/corrida
    const armLY = by + 1 + (armSwing === 1 ? -1 : 0);
    const armRY = by + 1 + (armSwing === -1 ? -1 : 0);
    p(ctx, 5, armLY, 3, 6, PAL.OUTLINE);
    p(ctx, 6, armLY + 1, 2, 3, PAL.TUNIC_SHADE);
    p(ctx, 6, armLY + 4, 2, 1, PAL.FUR_WHITE);

    p(ctx, 16, armRY, 3, 6, PAL.OUTLINE);
    p(ctx, 16, armRY + 1, 2, 3, PAL.TUNIC_SHADE);
    p(ctx, 16, armRY + 4, 2, 1, PAL.FUR_WHITE);

    // 3. Costas da túnica índigo e faixa branca
    p(ctx, 7, by, 10, 10, PAL.OUTLINE);
    p(ctx, 8, by + 1, 8, 8, PAL.TUNIC);
    p(ctx, 8, by + 5, 8, 2, PAL.SASH);
    p(ctx, 11, by + 5, 2, 3, PAL.SASH_SHADE); // nó da faixa nas costas

    // 4. Cabeça vista de costas: Orelha esquerda (#2b211e) à esquerda, Orelha direita (#f39c12) à direita
    p(ctx, 5, hy - 2, 5, 5, PAL.OUTLINE);
    p(ctx, 6, hy - 1, 3, 3, PAL.FUR_BLACK);

    p(ctx, 14, hy - 2, 5, 5, PAL.OUTLINE);
    p(ctx, 15, hy - 1, 3, 3, PAL.FUR_ORANGE);

    p(ctx, 5, hy + 2, 14, 10, PAL.OUTLINE);
    p(ctx, 6, hy + 1, 12, 11, PAL.OUTLINE);
    p(ctx, 6, hy + 2, 12, 9, PAL.FUR_WHITE);
    p(ctx, 7, hy + 1, 10, 1, PAL.FUR_WHITE);
    // Grande mancha castanho-escura/preta nas costas/nuca esquerda + mancha laranja no lado direito
    p(ctx, 6, hy + 2, 6, 7, PAL.FUR_BLACK);
    p(ctx, 7, hy + 1, 4, 2, PAL.FUR_BLACK_LIGHT);
    p(ctx, 14, hy + 2, 4, 5, PAL.FUR_ORANGE);

    // 5. Gola do lenço vermelho e duas longas pontas soltas descendo pelas costas
    p(ctx, 7, by - 1, 10, 3, PAL.OUTLINE);
    p(ctx, 8, by, 8, 2, PAL.SCARF);
    const tailLen = state === 'DASH' ? 7 : 5;
    const sw = scarfWave;
    p(ctx, 8 + sw, by + 1, 3, tailLen, PAL.OUTLINE);
    p(ctx, 9 + sw, by + 1, 1, tailLen - 1, PAL.SCARF);
    p(ctx, 13 - sw, by + 1, 3, tailLen + 1, PAL.OUTLINE);
    p(ctx, 14 - sw, by + 1, 1, tailLen, PAL.SCARF_DARK);

    // 6. Cauda tricolor expressiva balançando na base das costas
    const tx = 11 + tailPhase;
    const ty = by + 6;
    p(ctx, tx - 1, ty, 4, 6, PAL.OUTLINE);
    p(ctx, tx, ty + 1, 2, 2, PAL.FUR_WHITE);
    p(ctx, tx, ty + 3, 2, 1, PAL.FUR_ORANGE);
    p(ctx, tx, ty + 4, 2, 2, PAL.FUR_BLACK);
  }

  // -------------------------------------------------------------------------
  // VISTA LATERAL (LEFT & RIGHT)
  // -------------------------------------------------------------------------
  private drawSideView(
    ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D,
    facingRight: boolean,
    state: LuckyAnimationState,
    headYOff: number,
    bodyYOff: number,
    bodyLeanX: number,
    legStep: -1 | 0 | 1,
    armSwing: -1 | 0 | 1,
    scarfWave: number,
    tailPhase: number
  ): void {
    const W = LuckyCharacterRenderer.FRAME_WIDTH;
    ctx.save();
    if (!facingRight) {
      // Espelha horizontalmente para LEFT e ajusta mancha específica do perfil esquerdo
      ctx.translate(W, 0);
      ctx.scale(-1, 1);
    }

    const bx = 7 + (facingRight ? bodyLeanX : -bodyLeanX);
    const by = 14 + bodyYOff;
    const hx = 6 + (facingRight ? bodyLeanX : -bodyLeanX);
    const hy = 3 + headYOff;

    // 1. Cauda curva tricolor esticada para trás
    const tailY = by + 4 + tailPhase;
    const tailStretch = state === 'DASH' ? 3 : 0;
    p(ctx, bx - 5 - tailStretch, tailY - 2, 6 + tailStretch, 4, PAL.OUTLINE);
    p(ctx, bx - 1, tailY - 1, 2, 2, PAL.FUR_WHITE);
    p(ctx, bx - 3 - Math.floor(tailStretch * 0.5), tailY - 1, 2, 2, PAL.FUR_ORANGE);
    p(ctx, bx - 5 - tailStretch, tailY - 1, 2 + Math.floor(tailStretch * 0.5), 2, PAL.FUR_BLACK);

    // 2. Duas pontas do lenço ninja vermelho esticadas atrás da nuca
    const scarfStretch = state === 'DASH' ? 5 : state === 'WALK' ? 2 : 0;
    const sy = by + scarfWave;
    p(ctx, bx - 4 - scarfStretch, sy - 1, 6 + scarfStretch, 3, PAL.OUTLINE);
    p(ctx, bx - 3 - scarfStretch, sy, 4 + scarfStretch, 1, PAL.SCARF);
    p(ctx, bx - 3 - Math.floor(scarfStretch * 0.8), sy + 2, 5 + scarfStretch, 3, PAL.OUTLINE);
    p(ctx, bx - 2 - Math.floor(scarfStretch * 0.8), sy + 3, 3 + scarfStretch, 1, PAL.SCARF_DARK);

    // 3. Pernas em passo lateral (abertura maior no WALK e DASH)
    const stride = state === 'DASH' ? 3 : state === 'WALK' ? 2 : 0;
    const frontFootX = bx + 5 + legStep * stride;
    const backFootX = bx + 2 - legStep * stride;

    // Perna traseira
    p(ctx, backFootX, by + 8, 4, 5, PAL.OUTLINE);
    p(ctx, backFootX + 1, by + 8, 2, 2, PAL.TUNIC_SHADE);
    p(ctx, backFootX + 1, by + 10, 2, 2, PAL.FUR_SHADE);
    // Perna dianteira
    p(ctx, frontFootX, by + 8, 4, 5, PAL.OUTLINE);
    p(ctx, frontFootX + 1, by + 8, 2, 2, PAL.TUNIC);
    p(ctx, frontFootX + 1, by + 10, 2, 2, PAL.FUR_WHITE);

    // 4. Tronco ninja índigo & faixa branca
    p(ctx, bx, by, 9, 9, PAL.OUTLINE);
    p(ctx, bx + 1, by + 1, 7, 7, PAL.TUNIC);
    p(ctx, bx + 1, by + 5, 7, 2, PAL.SASH);
    // Mancha castanha visível nas costas quando virada para a esquerda
    if (!facingRight) {
      p(ctx, bx + 1, by + 1, 3, 4, PAL.FUR_BLACK);
    }

    // 5. Braço visível (estendido para trás no estilo ninja no DASH, balançando no WALK)
    if (state === 'DASH') {
      p(ctx, bx - 2, by + 2, 6, 3, PAL.OUTLINE);
      p(ctx, bx - 1, by + 3, 4, 1, PAL.TUNIC_LIGHT);
      p(ctx, bx - 2, by + 3, 1, 1, PAL.FUR_WHITE);
    } else {
      const armOffX = armSwing * 2;
      p(ctx, bx + 3 + armOffX, by + 2, 3, 5, PAL.OUTLINE);
      p(ctx, bx + 4 + armOffX, by + 3, 1, 2, PAL.TUNIC_LIGHT);
      p(ctx, bx + 4 + armOffX, by + 5, 1, 1, PAL.FUR_WHITE);
    }

    // 6. Gola vermelha do lenço
    p(ctx, bx, by - 1, 9, 3, PAL.OUTLINE);
    p(ctx, bx + 1, by, 7, 2, PAL.SCARF);

    // 7. Cabeça lateral Calico
    // Orelhas
    p(ctx, hx + 1, hy - 2, 4, 5, PAL.OUTLINE);
    p(ctx, hx + 6, hy - 2, 4, 5, PAL.OUTLINE);
    p(ctx, hx + 2, hy - 1, 2, 3, facingRight ? PAL.FUR_ORANGE : PAL.FUR_BLACK);
    p(ctx, hx + 7, hy - 1, 2, 3, facingRight ? PAL.FUR_ORANGE : PAL.FUR_BLACK);

    // Crânio e focinho branco creme
    p(ctx, hx, hy + 2, 12, 10, PAL.OUTLINE);
    p(ctx, hx + 1, hy + 1, 10, 11, PAL.OUTLINE);
    p(ctx, hx + 1, hy + 2, 10, 9, PAL.FUR_WHITE);
    p(ctx, hx + 12, hy + 6, 1, 4, PAL.OUTLINE); // ponta do focinho

    if (facingRight) {
      // Mancha laranja-dourada (#f39c12) sobre orelha e olho direito
      p(ctx, hx + 4, hy + 2, 5, 5, PAL.FUR_ORANGE);
      p(ctx, hx + 5, hy + 1, 3, 2, PAL.FUR_ORANGE);
    } else {
      // Mancha castanho-escura/preta (#2b211e) na orelha esquerda e dorso da cabeça
      p(ctx, hx + 1, hy + 2, 5, 6, PAL.FUR_BLACK);
      p(ctx, hx + 2, hy + 1, 4, 2, PAL.FUR_BLACK_LIGHT);
    }

    // Olho lateral + focinho
    p(ctx, hx + 8, hy + 5, 2, 3, PAL.EYE);
    p(ctx, hx + 9, hy + 5, 1, 1, PAL.EYE_SHINE);
    p(ctx, hx + 11, hy + 8, 1, 1, PAL.CHEEK);

    ctx.restore();
  }
}

export { RenderPipeline };
