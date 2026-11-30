/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Camera, TileType } from './types';
import {
  Direction,
  LowerDirection,
  LuckyAnimationState,
  LuckyCharacterRenderer,
} from './luckySprite';

export type VfxTileProvider = {
  getTileAt: (worldX: number, worldY: number) => TileType;
};

type PoolParticleKind =
  | 'footprint'
  | 'ripple'
  | 'splash'
  | 'dust'
  | 'dash_smoke'
  | 'wind_streak';

interface PooledVfxItem {
  active: boolean;
  layer: 1 | 2;
  kind: PoolParticleKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  maxAge: number;
  size: number;
  colorA: string;
  colorB: string;
  dir: Direction;
  gravity: number;
  startRadius: number;
  endRadius: number;
  length: number;
}

interface PooledAfterimage {
  active: boolean;
  x: number;
  y: number;
  age: number;
  maxAge: number;
  dir: Direction;
  state: LuckyAnimationState;
  frame: number;
}

function normalizeDir(dir: Direction | LowerDirection): Direction {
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
 * Gerenciador de Efeitos Visuais (VFX) 16-bits reativos ao terreno e Dash Ninja.
 * Utiliza Object Pooling estrito (limite rígido de 150 elementos ativos simultâneos:
 * 147 slots de partículas/pegadas + 3 silhuetas afterimage de Dash) para 60 FPS constantes.
 */
export class MovementVfxManager {
  public static readonly MAX_TOTAL_POOL = 150;
  public static readonly MAX_AFTERIMAGES = 3;
  public static readonly MAX_PARTICLES =
    MovementVfxManager.MAX_TOTAL_POOL - MovementVfxManager.MAX_AFTERIMAGES; // 147

  private readonly pool: PooledVfxItem[];
  private readonly afterimages: PooledAfterimage[];

  private wasDashing = false;
  private afterimageTimerMs = 0;
  private afterimageCursor = 0;
  private windSpawnTimerMs = 0;
  private stepParity = 0;

  constructor() {
    this.pool = Array.from({ length: MovementVfxManager.MAX_PARTICLES }, () => ({
      active: false,
      layer: 1,
      kind: 'dust',
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      age: 0,
      maxAge: 1,
      size: 2,
      colorA: '#ffffff',
      colorB: '#e2e8f0',
      dir: 'DOWN',
      gravity: 0,
      startRadius: 4,
      endRadius: 14,
      length: 8,
    }));

    this.afterimages = Array.from({ length: MovementVfxManager.MAX_AFTERIMAGES }, () => ({
      active: false,
      x: 0,
      y: 0,
      age: 0,
      maxAge: 0.2,
      dir: 'DOWN',
      state: 'DASH',
      frame: 0,
    }));
  }

  public clear(): void {
    for (let i = 0; i < this.pool.length; i++) {
      this.pool[i].active = false;
    }
    for (let i = 0; i < this.afterimages.length; i++) {
      this.afterimages[i].active = false;
    }
    this.wasDashing = false;
    this.afterimageTimerMs = 0;
    this.windSpawnTimerMs = 0;
  }

  public getActiveCount(): number {
    let total = 0;
    for (let i = 0; i < this.pool.length; i++) {
      if (this.pool[i].active) total++;
    }
    for (let i = 0; i < this.afterimages.length; i++) {
      if (this.afterimages[i].active) total++;
    }
    return total;
  }

  private acquireSlot(): PooledVfxItem {
    let oldestIdx = 0;
    let highestProgress = -1;

    for (let i = 0; i < this.pool.length; i++) {
      const slot = this.pool[i];
      if (!slot.active) {
        return slot;
      }
      const progress = slot.maxAge > 0 ? slot.age / slot.maxAge : 1;
      if (progress > highestProgress) {
        highestProgress = progress;
        oldestIdx = i;
      }
    }

    // Recicla o slot mais antigo quando o limite de 150 é atingido
    return this.pool[oldestIdx];
  }

  /**
   * Atualiza o ciclo de vida das partículas, pegadas, silhuetas de Dash e linhas de vento.
   */
  public update(
    dtSec: number,
    isMoving: boolean,
    isDashing: boolean,
    luckyDrawX: number,
    luckyDrawY: number,
    footX: number,
    footY: number,
    direction: Direction | LowerDirection,
    luckyRenderer: LuckyCharacterRenderer
  ): void {
    const dt = Math.max(0, Math.min(0.1, dtSec));
    const dtMs = dt * 1000;
    const normDir = normalizeDir(direction);

    // 1. Avança idade e cinemática dos itens do pool
    for (let i = 0; i < this.pool.length; i++) {
      const item = this.pool[i];
      if (!item.active) continue;

      item.age += dt;
      if (item.age >= item.maxAge) {
        item.active = false;
        continue;
      }

      if (item.gravity !== 0) {
        item.vy += item.gravity * dt;
      }
      item.x += item.vx * dt;
      item.y += item.vy * dt;
    }

    for (let i = 0; i < this.afterimages.length; i++) {
      const ghost = this.afterimages[i];
      if (!ghost.active) continue;
      ghost.age += dt;
      if (ghost.age >= ghost.maxAge) {
        ghost.active = false;
      }
    }

    // 2. Explosão inicial de fumaça ninja branca ao ativar o Dash
    if (isDashing && !this.wasDashing) {
      this.spawnDashSmokeBurst(footX, footY - 4, normDir);
      this.afterimageTimerMs = 45; // força captura imediata da primeira silhueta
      this.windSpawnTimerMs = 40;
    }

    // 3. Rastro contínuo durante o Dash (até 3 silhuetas #3a86ff + linhas de vento à frente da bandana)
    if (isDashing && isMoving) {
      this.afterimageTimerMs += dtMs;
      if (this.afterimageTimerMs >= 46) {
        this.afterimageTimerMs = 0;
        const desc = luckyRenderer.getCurrentDescriptor();
        const slot = this.afterimages[this.afterimageCursor];
        this.afterimageCursor = (this.afterimageCursor + 1) % MovementVfxManager.MAX_AFTERIMAGES;

        // Desloca ligeiramente para trás na direção oposta ao movimento para leitura nítida
        const backOffX =
          normDir === 'RIGHT' ? -4 : normDir === 'LEFT' ? 4 : 0;
        const backOffY =
          normDir === 'DOWN' ? -4 : normDir === 'UP' ? 4 : 0;

        slot.active = true;
        slot.x = luckyDrawX + backOffX;
        slot.y = luckyDrawY + backOffY;
        slot.age = 0;
        slot.maxAge = 0.18;
        slot.dir = desc.dir;
        slot.state = desc.state;
        slot.frame = desc.frame;
      }

      this.windSpawnTimerMs += dtMs;
      if (this.windSpawnTimerMs >= 42) {
        this.windSpawnTimerMs = 0;
        this.spawnHeadbandWindStreak(luckyDrawX, luckyDrawY, normDir);
      }
    } else {
      this.afterimageTimerMs = 0;
      this.windSpawnTimerMs = 0;
    }

    this.wasDashing = isDashing && isMoving;
  }

  /**
   * Consulta o tile exato sob as patas da Lucky e emite pegadas, ondas aquáticas ou poeira/cinza.
   */
  public emitStep(
    footX: number,
    footY: number,
    direction: Direction | LowerDirection,
    isDashing: boolean,
    mapManager: VfxTileProvider
  ): void {
    const normDir = normalizeDir(direction);
    const tile = mapManager.getTileAt(footX, footY);
    this.stepParity = (this.stepParity + 1) & 1;

    // Alternância esquerda/direita da passada perpendicular à direção
    const lateral = this.stepParity === 0 ? -4 : 4;
    const pawX =
      normDir === 'UP' || normDir === 'DOWN' ? footX + lateral : footX - (normDir === 'RIGHT' ? 4 : -4);
    const pawY =
      normDir === 'LEFT' || normDir === 'RIGHT' ? footY + (this.stepParity === 0 ? -2 : 2) : footY - 1;

    if (tile === TileType.BEACH_SAND || tile === TileType.SNOW) {
      const isSand = tile === TileType.BEACH_SAND;
      const slot = this.acquireSlot();
      slot.active = true;
      slot.layer = 1;
      slot.kind = 'footprint';
      slot.x = Math.round(pawX);
      slot.y = Math.round(pawY);
      slot.vx = 0;
      slot.vy = 0;
      slot.gravity = 0;
      slot.age = 0;
      slot.maxAge = 4.0; // Desvanece suavemente ao longo de 4 segundos
      slot.size = 2;
      slot.colorA = isSand ? '#c9a66b' : '#9ecae1';
      slot.colorB = isSand ? '#a8834b' : '#6baed6';
      slot.dir = normDir;
      return;
    }

    if (tile === TileType.SHALLOW_WATER) {
      // Anéis concêntricos de ondas na água (#ffffff e #bce6ff)
      const ring = this.acquireSlot();
      ring.active = true;
      ring.layer = 1;
      ring.kind = 'ripple';
      ring.x = Math.round(footX);
      ring.y = Math.round(footY);
      ring.vx = 0;
      ring.vy = 0;
      ring.gravity = 0;
      ring.age = 0;
      ring.maxAge = isDashing ? 0.52 : 0.68;
      ring.startRadius = 4;
      ring.endRadius = isDashing ? 20 : 16;
      ring.size = 2;
      ring.colorA = '#ffffff';
      ring.colorB = '#bce6ff';
      ring.dir = normDir;

      // Salpicos de píxeis azuis claros partindo das patas
      const splashCount = isDashing ? 5 : 3;
      for (let i = 0; i < splashCount; i++) {
        const drop = this.acquireSlot();
        const angle = -Math.PI * 0.5 + (Math.random() - 0.5) * 2.1;
        const spd = (isDashing ? 38 : 26) + Math.random() * 24;
        drop.active = true;
        drop.layer = 1;
        drop.kind = 'splash';
        drop.x = footX + (Math.random() - 0.5) * 8;
        drop.y = footY - 1;
        drop.vx = Math.cos(angle) * spd;
        drop.vy = -Math.abs(Math.sin(angle) * spd) - 18;
        drop.gravity = 155;
        drop.age = 0;
        drop.maxAge = 0.34 + Math.random() * 0.1;
        drop.size = Math.random() > 0.45 ? 3 : 2;
        drop.colorA = i % 2 === 0 ? '#bce6ff' : '#90e0ef';
        drop.colorB = '#ffffff';
        drop.dir = normDir;
      }
      return;
    }

    if (
      tile === TileType.GRASS ||
      tile === TileType.DIRT_PATH ||
      tile === TileType.VOLCANIC_ROCK ||
      tile === TileType.FROST_GRASS ||
      tile === TileType.DIRT_DARK ||
      tile === TileType.STONE_PATH ||
      tile === TileType.COBBLESTONE ||
      tile === TileType.BAMBOO_FLOOR ||
      tile === TileType.WOOD_BRIDGE
    ) {
      let colA = '#d8f3dc';
      let colB = '#95d5b2';

      if (tile === TileType.DIRT_PATH || tile === TileType.WOOD_BRIDGE) {
        colA = '#e6ccb2';
        colB = '#c89f72';
      } else if (tile === TileType.VOLCANIC_ROCK || tile === TileType.DIRT_DARK) {
        colA = '#9ca3af';
        colB = '#4b5563';
      } else if (tile === TileType.FROST_GRASS) {
        colA = '#e0f2fe';
        colB = '#93c5fd';
      } else if (tile === TileType.STONE_PATH || tile === TileType.COBBLESTONE) {
        colA = '#e2e8f0';
        colB = '#94a3b8';
      }

      const backVx = normDir === 'RIGHT' ? -18 : normDir === 'LEFT' ? 18 : (Math.random() - 0.5) * 14;
      const backVy = normDir === 'DOWN' ? -14 : normDir === 'UP' ? 10 : -8;
      const count = isDashing ? 3 : 2;

      for (let i = 0; i < count; i++) {
        const puff = this.acquireSlot();
        puff.active = true;
        puff.layer = 1;
        puff.kind = 'dust';
        puff.x = pawX + (Math.random() - 0.5) * 6;
        puff.y = pawY;
        puff.vx = backVx * (isDashing ? 1.45 : 0.85) + (Math.random() - 0.5) * 12;
        puff.vy = backVy - (4 + Math.random() * 8);
        puff.gravity = 10;
        puff.age = 0;
        puff.maxAge = 0.34 + Math.random() * 0.12;
        puff.size = (isDashing ? 4 : 3) - (i % 2);
        puff.colorA = colA;
        puff.colorB = tile === TileType.VOLCANIC_ROCK && i === 0 ? '#f97316' : colB;
        puff.dir = normDir;
      }
    }
  }

  private spawnDashSmokeBurst(originX: number, originY: number, dir: Direction): void {
    const count = 8;
    for (let i = 0; i < count; i++) {
      const slot = this.acquireSlot();
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const speed = 26 + Math.random() * 28;
      slot.active = true;
      slot.layer = 2;
      slot.kind = 'dash_smoke';
      slot.x = originX + (Math.random() - 0.5) * 6;
      slot.y = originY + (Math.random() - 0.5) * 4;
      slot.vx = Math.cos(angle) * speed;
      slot.vy = Math.sin(angle) * speed * 0.6 - 6;
      slot.gravity = -8;
      slot.age = 0;
      slot.maxAge = 0.32 + Math.random() * 0.1;
      slot.size = i % 2 === 0 ? 6 : 4;
      slot.colorA = '#ffffff';
      slot.colorB = '#e2e8f0';
      slot.dir = dir;
    }
  }

  private spawnHeadbandWindStreak(luckyDrawX: number, luckyDrawY: number, dir: Direction): void {
    const slot = this.acquireSlot();
    slot.active = true;
    slot.layer = 2;
    slot.kind = 'wind_streak';
    slot.dir = dir;
    slot.gravity = 0;
    slot.age = 0;
    slot.maxAge = 0.17;
    slot.size = 2;
    slot.length = 10 + Math.floor(Math.random() * 6);
    slot.colorA = '#ffffff';
    slot.colorB = '#bae6fd';

    // Posiciona à frente da bandana (~y + 18 no sprite 48x56) com deslocamento aerodinâmico oposto
    const bandanaCenterX = luckyDrawX + 24;
    const bandanaCenterY = luckyDrawY + 20;

    if (dir === 'RIGHT') {
      slot.x = bandanaCenterX + 14;
      slot.y = bandanaCenterY + (Math.random() - 0.5) * 14;
      slot.vx = -150;
      slot.vy = 0;
    } else if (dir === 'LEFT') {
      slot.x = bandanaCenterX - 14;
      slot.y = bandanaCenterY + (Math.random() - 0.5) * 14;
      slot.vx = 150;
      slot.vy = 0;
    } else if (dir === 'DOWN') {
      slot.x = bandanaCenterX + (Math.random() - 0.5) * 20;
      slot.y = bandanaCenterY + 12;
      slot.vx = 0;
      slot.vy = -140;
    } else {
      slot.x = bandanaCenterX + (Math.random() - 0.5) * 20;
      slot.y = bandanaCenterY - 12;
      slot.vx = 0;
      slot.vy = 140;
    }
  }

  /**
   * Camada 1: Renderiza pegadas, anéis de ondas aquáticas, salpicos e nuvens de poeira no chão.
   */
  public renderLayer1(ctx: CanvasRenderingContext2D, camera: Camera): void {
    ctx.save();
    for (let i = 0; i < this.pool.length; i++) {
      const item = this.pool[i];
      if (!item.active || item.layer !== 1) continue;

      const sx = Math.round(item.x - camera.x);
      const sy = Math.round(item.y - camera.y);
      if (sx < -32 || sx > 832 || sy < -32 || sy > 482) continue;

      const progress = Math.min(1, item.age / item.maxAge);

      if (item.kind === 'footprint') {
        // Desvanece suavemente nos 4 segundos
        const alpha = progress < 0.7 ? 0.72 * (1 - progress * 0.25) : 0.72 * 0.825 * ((1 - progress) / 0.3);
        ctx.globalAlpha = Math.max(0, Math.min(0.75, alpha));
        this.drawPixelPawPrint(ctx, sx, sy, item.dir, item.colorA, item.colorB);
      } else if (item.kind === 'ripple') {
        const radius = item.startRadius + (item.endRadius - item.startRadius) * progress;
        const alpha = (1 - progress) * 0.82;
        ctx.globalAlpha = Math.max(0, alpha);

        // Anel externo branco + anel interno azul-claro (#bce6ff) em proporção top-down 16-bits
        ctx.strokeStyle = item.colorA;
        ctx.lineWidth = progress < 0.5 ? 2 : 1;
        ctx.beginPath();
        ctx.ellipse(sx, sy, Math.round(radius), Math.round(radius * 0.52), 0, 0, Math.PI * 2);
        ctx.stroke();

        if (radius > 6) {
          ctx.globalAlpha = Math.max(0, alpha * 0.75);
          ctx.strokeStyle = item.colorB;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(
            sx,
            sy,
            Math.max(2, Math.round(radius * 0.62)),
            Math.max(1, Math.round(radius * 0.32)),
            0,
            0,
            Math.PI * 2
          );
          ctx.stroke();
        }
      } else if (item.kind === 'splash') {
        const alpha = 1 - progress;
        ctx.globalAlpha = Math.max(0, alpha);
        const sz = Math.max(2, Math.round(item.size));
        ctx.fillStyle = item.colorA;
        ctx.fillRect(sx, sy, sz, sz);
        ctx.fillStyle = item.colorB;
        ctx.fillRect(sx, sy, 1, 1);
      } else if (item.kind === 'dust') {
        const alpha = (1 - progress) * 0.82;
        ctx.globalAlpha = Math.max(0, alpha);
        const expand = progress > 0.35 ? 2 : 0;
        const w = Math.max(2, Math.round(item.size + expand));
        ctx.fillStyle = item.colorB;
        ctx.fillRect(sx - Math.floor(w / 2), sy - Math.floor(w / 2), w, w);
        ctx.fillStyle = item.colorA;
        ctx.fillRect(sx - Math.floor(w / 2), sy - Math.floor(w / 2), Math.max(1, w - 1), Math.max(1, w - 1));
      }
    }
    ctx.restore();
  }

  /**
   * Camada 2 (atrás da Lucky): Desenha até 3 silhuetas fantasma #3a86ff e fumaça branca do impulso.
   */
  public renderLayer2Trail(
    ctx: CanvasRenderingContext2D,
    camera: Camera,
    luckyRenderer: LuckyCharacterRenderer
  ): void {
    // 1. Afterimages translúcidos azul-índigo (#3a86ff) com alpha decrescente
    for (let i = 0; i < this.afterimages.length; i++) {
      const ghost = this.afterimages[i];
      if (!ghost.active) continue;
      const progress = Math.min(1, ghost.age / ghost.maxAge);
      const alpha = (1 - progress) * 0.48;
      if (alpha <= 0.02) continue;

      luckyRenderer.renderDashSilhouette(
        ctx,
        ghost.x - camera.x,
        ghost.y - camera.y,
        alpha,
        ghost.dir,
        ghost.state,
        ghost.frame
      );
    }

    // 2. Explosão inicial de fumaça ninja branca no ponto de partida do Dash
    ctx.save();
    for (let i = 0; i < this.pool.length; i++) {
      const item = this.pool[i];
      if (!item.active || item.layer !== 2 || item.kind !== 'dash_smoke') continue;

      const sx = Math.round(item.x - camera.x);
      const sy = Math.round(item.y - camera.y);
      if (sx < -32 || sx > 832 || sy < -32 || sy > 482) continue;

      const progress = Math.min(1, item.age / item.maxAge);
      const alpha = (1 - progress) * 0.9;
      const sz = Math.max(2, Math.round(item.size * (1 - progress * 0.35)));

      ctx.globalAlpha = Math.max(0, alpha);
      ctx.fillStyle = item.colorB;
      ctx.fillRect(sx - Math.floor(sz / 2) - 1, sy - Math.floor(sz / 2), sz + 2, sz);
      ctx.fillStyle = item.colorA;
      ctx.fillRect(sx - Math.floor(sz / 2), sy - Math.floor(sz / 2) - 1, sz, sz);
    }
    ctx.restore();
  }

  /**
   * Camada 2 (sobre/à frente da bandana da Lucky): Linhas de vento aerodinâmicas do Dash.
   */
  public renderLayer2Wind(ctx: CanvasRenderingContext2D, camera: Camera): void {
    ctx.save();
    for (let i = 0; i < this.pool.length; i++) {
      const item = this.pool[i];
      if (!item.active || item.layer !== 2 || item.kind !== 'wind_streak') continue;

      const sx = Math.round(item.x - camera.x);
      const sy = Math.round(item.y - camera.y);
      if (sx < -40 || sx > 840 || sy < -40 || sy > 490) continue;

      const progress = Math.min(1, item.age / item.maxAge);
      const alpha = (1 - progress) * 0.85;
      ctx.globalAlpha = Math.max(0, alpha);

      const isHorizontal = item.dir === 'LEFT' || item.dir === 'RIGHT';
      if (isHorizontal) {
        ctx.fillStyle = item.colorB;
        ctx.fillRect(sx, sy, item.length, 2);
        ctx.fillStyle = item.colorA;
        ctx.fillRect(sx + 2, sy, Math.max(2, item.length - 4), 1);
      } else {
        ctx.fillStyle = item.colorB;
        ctx.fillRect(sx, sy, 2, item.length);
        ctx.fillStyle = item.colorA;
        ctx.fillRect(sx, sy + 2, 1, Math.max(2, item.length - 4));
      }
    }
    ctx.restore();
  }

  private drawPixelPawPrint(
    ctx: CanvasRenderingContext2D,
    sx: number,
    sy: number,
    dir: Direction,
    mainColor: string,
    padShadow: string
  ): void {
    // Pegada felina 16-bits (almofada central + 3 dedinhos orientados pela direção)
    ctx.fillStyle = mainColor;
    ctx.fillRect(sx - 2, sy - 1, 4, 3);
    ctx.fillStyle = padShadow;
    ctx.fillRect(sx - 1, sy, 2, 1);

    ctx.fillStyle = mainColor;
    if (dir === 'UP') {
      ctx.fillRect(sx - 3, sy - 3, 2, 2);
      ctx.fillRect(sx - 1, sy - 4, 2, 2);
      ctx.fillRect(sx + 1, sy - 3, 2, 2);
    } else if (dir === 'DOWN') {
      ctx.fillRect(sx - 3, sy + 2, 2, 2);
      ctx.fillRect(sx - 1, sy + 3, 2, 2);
      ctx.fillRect(sx + 1, sy + 2, 2, 2);
    } else if (dir === 'RIGHT') {
      ctx.fillRect(sx + 2, sy - 2, 2, 1);
      ctx.fillRect(sx + 3, sy - 1, 2, 2);
      ctx.fillRect(sx + 2, sy + 1, 2, 1);
    } else {
      ctx.fillRect(sx - 4, sy - 2, 2, 1);
      ctx.fillRect(sx - 5, sy - 1, 2, 2);
      ctx.fillRect(sx - 4, sy + 1, 2, 1);
    }
  }
}
