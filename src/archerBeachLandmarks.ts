/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BiomeZone, Camera } from './types';
import { EntityHitbox, RenderPipeline, YSortableEntity } from './renderPipeline';

export interface ArcherBeachColliderBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ArcherBeachQuestVisualState {
  isKenjiComplete?: boolean;
  isTakumiComplete?: boolean;
  isShioriComplete?: boolean;
  isBiomeCelebrated?: boolean;
}

interface StrawTargetSpec {
  id: string;
  x: number;
  sortY: number;
  phase: number;
}

const PIXEL_SCALE = 3; // 16px internos = 48px no mundo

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
 * Marcos pixel-art 16-bits da Praia do Arqueiro (Enseada Oeste: x ~ 8..22, y ~ 42..56):
 * - Campo de Treino de Arco Samurai (Mestre Kenji em 18, 44): linha de disparo,
 *   suporte de arcos yumi & aljavas, e 3 alvos de palha que recebem flechas animadas
 *   (penas vermelhas #e63946 e brancas #f1faee) após a conclusão da Missão 16.
 * - Estaleiro Naval do Construtor Takumi em (12, 54): passarela de madeira até a água,
 *   bancada com planta náutica azul e serrote, casco em construção -> barco tradicional wasen
 *   lançado a baloiçar suavemente nas ondas da enseada após a conclusão da Missão 17.
 */
export class ArcherBeachLandmarksManager {
  private readonly tileSize = 48;

  private readonly strawTargets: StrawTargetSpec[] = [
    { id: 'archer_straw_target_n', x: 20 * 48 + 30, sortY: 43 * 48 + 30, phase: 0.0 },
    { id: 'archer_straw_target_m', x: 21 * 48 + 10, sortY: 44 * 48 + 34, phase: 0.9 },
    { id: 'archer_straw_target_s', x: 20 * 48 + 30, sortY: 45 * 48 + 36, phase: 1.85 },
  ];

  private readonly bowRackPos = { x: 17 * 48 + 20, sortY: 43 * 48 + 32 };
  private readonly workbenchPos = { x: 13 * 48 + 26, sortY: 53 * 48 + 24 };
  private readonly dryHullPos = { x: 11 * 48 + 10, sortY: 53 * 48 + 38 };
  private readonly launchedWasenPos = { x: 9 * 48 + 22, sortY: 54 * 48 + 22 };
  private readonly shioriReefRocks = [
    { id: 'shiori_reef_rock_e', x: 24 * 48 + 22, sortY: 59 * 48 + 24 },
    { id: 'shiori_reef_rock_w', x: 23 * 48 + 20, sortY: 59 * 48 + 30 },
  ];
  private readonly shioriRestingTubPos = { x: 23 * 48 + 32, sortY: 60 * 48 + 36 };
  private readonly shioriFloatingTubs = [
    { id: 'shiori_pearl_tarai_1', x: 23 * 48 + 4, sortY: 60 * 48 + 18, phase: 0.0, pearlTint: '#ff8fab' },
    { id: 'shiori_pearl_tarai_2', x: 21 * 48 + 42, sortY: 60 * 48 + 28, phase: 1.4, pearlTint: '#ffb703' },
    { id: 'shiori_pearl_tarai_3', x: 21 * 48 + 6, sortY: 61 * 48 + 14, phase: 2.7, pearlTint: '#90e0ef' },
  ];

  private strawTargetSprite: HTMLCanvasElement;
  private bowRackSprite: HTMLCanvasElement;
  private workbenchSprite: HTMLCanvasElement;
  private hullFrameSprite: HTMLCanvasElement;
  private wasenBoatSprite: HTMLCanvasElement;
  private reefRockSprite: HTMLCanvasElement;
  private taraiPearlTubSprite: HTMLCanvasElement;

  constructor() {
    this.strawTargetSprite = this.buildStrawTargetSprite();
    this.bowRackSprite = this.buildBowRackSprite();
    this.workbenchSprite = this.buildWorkbenchSprite();
    this.hullFrameSprite = this.buildHullFrameSprite();
    this.wasenBoatSprite = this.buildWasenBoatSprite();
    this.reefRockSprite = this.buildReefRockSprite();
    this.taraiPearlTubSprite = this.buildTaraiPearlTubSprite();
  }

  public getCollisionHitboxes(): ArcherBeachColliderBox[] {
    const boxes: ArcherBeachColliderBox[] = [];

    for (const t of this.strawTargets) {
      boxes.push({
        x: t.x - 14,
        y: t.sortY - 14,
        width: 28,
        height: 14,
      });
    }

    boxes.push({
      x: this.bowRackPos.x - 14,
      y: this.bowRackPos.sortY - 12,
      width: 28,
      height: 12,
    });

    boxes.push({
      x: this.workbenchPos.x - 18,
      y: this.workbenchPos.sortY - 14,
      width: 36,
      height: 14,
    });

    // Rochas costeiras atrás da Shiori (mantendo o tile (24,60) totalmente transitável)
    for (const r of this.shioriReefRocks) {
      boxes.push({
        x: r.x - 16,
        y: r.sortY - 12,
        width: 32,
        height: 12,
      });
    }

    return boxes;
  }

  /**
   * Camada 1: Tapete/marcação do campo de tiro de arco (17..21, 43..45)
   * e rampa/estaleiro de madeira de Takumi estendendo-se até a enseada (10.2..14, 52.5..55).
   */
  public renderGroundFeatures(
    ctx: CanvasRenderingContext2D,
    camera: Camera,
    timeMs: number,
    questState?: ArcherBeachQuestVisualState
  ): void {
    const camX = Math.round(camera.x);
    const camY = Math.round(camera.y);
    const sz = this.tileSize;

    // 1. Campo de treino de arco de Kenji (x: 17.5..21.5, y: 43.2..45.8)
    const rangeX = Math.round(17.5 * sz - camX);
    const rangeY = Math.round(43.2 * sz - camY);
    const rangeW = Math.round(4.0 * sz);
    const rangeH = Math.round(2.6 * sz);
    if (
      rangeX + rangeW >= -32 &&
      rangeX <= 832 &&
      rangeY + rangeH >= -32 &&
      rangeY <= 482
    ) {
      // Areia compactada + linhas de disparo brancas e vermelhas
      px(ctx, rangeX, rangeY, rangeW, rangeH, 'rgba(217, 119, 6, 0.16)');
      px(ctx, rangeX + 26, rangeY + 8, 4, rangeH - 16, '#f1faee');
      px(ctx, rangeX + 22, rangeY + 12, 3, rangeH - 24, '#e63946');
      // Esteira de tatame do arqueiro em (18, 44)
      px(ctx, rangeX + 6, rangeY + 40, 20, 44, '#7f5539');
      px(ctx, rangeX + 9, rangeY + 43, 14, 38, '#b07d4f');
    }

    // 2. Estaleiro de madeira do Construtor Takumi (x: 10.3..14.0, y: 52.6..54.9)
    const yardX = Math.round(10.3 * sz - camX);
    const yardY = Math.round(52.6 * sz - camY);
    const yardW = Math.round(3.7 * sz);
    const yardH = Math.round(2.3 * sz);
    if (
      yardX + yardW >= -32 &&
      yardX <= 832 &&
      yardY + yardH >= -32 &&
      yardY <= 482
    ) {
      // Sombra na areia/água sob a rampa de lançamento
      px(ctx, yardX - 4, yardY + 4, yardW + 6, yardH + 4, 'rgba(15, 23, 42, 0.25)');
      // Vigas longitudinais
      px(ctx, yardX, yardY + 14, yardW, 6, '#5c3a21');
      px(ctx, yardX, yardY + yardH - 20, yardW, 6, '#5c3a21');
      // Tábuas do deck do estaleiro
      for (let bx = yardX; bx < yardX + yardW - 6; bx += 12) {
        px(ctx, bx, yardY + 6, 10, yardH - 12, '#9c6644');
        px(ctx, bx + 1, yardY + 8, 8, yardH - 16, '#b07d4f');
        px(ctx, bx + 2, yardY + 10, 6, 4, '#d4a373');
      }
      // Trilhos da rampa inclinando para a água a oeste (c ~ 10..11.5)
      px(ctx, yardX - 18, yardY + 32, 34, 6, '#78350f');
      px(ctx, yardX - 18, yardY + 64, 34, 6, '#78350f');

      // Espuma animada na ponta da rampa na água
      const ripple = Math.round(Math.sin(timeMs * 0.0035) * 2);
      px(ctx, yardX - 24 - ripple, yardY + 26, 12, 52, 'rgba(144, 224, 239, 0.55)');

      // Se o barco ainda estiver em construção, marca o berço no estaleiro
      if (!questState?.isTakumiComplete) {
        px(ctx, yardX + 18, yardY + 34, 36, 34, 'rgba(2, 62, 138, 0.22)');
      }
    }

    // 3. Enseada das Pérolas Ama (Shiori em 24, 60): seixos costeiros e espuma de rebentação
    const coveX = Math.round(21 * sz - camX);
    const coveY = Math.round(59 * sz - camY);
    if (coveX + 240 >= -32 && coveX <= 832 && coveY + 144 >= -32 && coveY <= 482) {
      px(ctx, Math.round(24 * sz + 4 - camX), Math.round(60 * sz + 14 - camY), 28, 12, 'rgba(212, 163, 115, 0.35)');
      const surfShift = Math.round(Math.sin(timeMs * 0.0028) * 3);
      px(ctx, Math.round(23 * sz + 18 - camX) + surfShift, Math.round(60 * sz + 24 - camY), 10, 26, 'rgba(202, 240, 248, 0.45)');
    }
  }

  /**
   * Camada 2: Alvos de palha (+ flechas voadoras quando Missão 16 concluída),
   * suporte de arcos, bancada naval, casco em construção OU barco wasen nas ondas (Missão 17),
   * e rochas costeiras + tinas tarai de pérolas da Shiori (Missão 18).
   */
  public getYSortableEntities(
    camera: Camera,
    questState?: ArcherBeachQuestVisualState
  ): YSortableEntity[] {
    const entities: YSortableEntity[] = [];
    const isKenjiDone = Boolean(questState?.isKenjiComplete);
    const isTakumiDone = Boolean(questState?.isTakumiComplete);
    const isShioriDone = Boolean(questState?.isShioriComplete);

    // 1. Suporte de Arcos Yumi e Aljavas
    {
      const w = this.bowRackSprite.width * PIXEL_SCALE;
      const h = this.bowRackSprite.height * PIXEL_SCALE;
      const rx0 = this.bowRackPos.x - w * 0.5;
      const ry0 = this.bowRackPos.sortY - h;
      entities.push({
        id: 'archer_beach_bow_rack',
        x: rx0,
        y: ry0,
        width: w,
        height: h,
        sortY: this.bowRackPos.sortY,
        hitbox: { offsetX: 4, offsetY: h - 12, width: w - 8, height: 12 },
        occludable: true,
        shadowRadiusX: 16,
        render: (ctx) => {
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(
            this.bowRackSprite,
            Math.round(rx0 - camera.x),
            Math.round(ry0 - camera.y),
            w,
            h
          );
          ctx.restore();
        },
      });
    }

    // 2. 3 Alvos de Palha (com animação de flechas a acertar o centro após Missão 16)
    const targetW = this.strawTargetSprite.width * PIXEL_SCALE;
    const targetH = this.strawTargetSprite.height * PIXEL_SCALE;
    for (const t of this.strawTargets) {
      const tx0 = t.x - targetW * 0.5;
      const ty0 = t.sortY - targetH;

      entities.push({
        id: t.id,
        x: tx0,
        y: ty0,
        width: targetW,
        height: targetH,
        sortY: t.sortY,
        hitbox: { offsetX: 6, offsetY: targetH - 14, width: targetW - 12, height: 14 },
        occludable: true,
        shadowRadiusX: 16,
        render: (ctx, timeMs) => {
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          const sx = Math.round(tx0 - camera.x);
          const sy = Math.round(ty0 - camera.y);

          // Se Kenji concluído, pequeno recuo de impacto no alvo no momento do acerto
          const cycle = (timeMs * 0.0011 + t.phase) % 2.2;
          const impactJitter =
            isKenjiDone && cycle >= 0.85 && cycle < 1.05 ? 2 : 0;

          ctx.drawImage(this.strawTargetSprite, sx + impactJitter, sy, targetW, targetH);

          if (isKenjiDone) {
            const bullseyeX = sx + Math.round(targetW * 0.48) + impactJitter;
            const bullseyeY = sy + Math.round(targetH * 0.44);

            // Flechas já cravadas no centro do alvo (penas vermelhas e brancas 2:3)
            this.drawStuckArrow(ctx, bullseyeX - 2, bullseyeY - 2, '#e63946');
            this.drawStuckArrow(ctx, bullseyeX + 1, bullseyeY + 3, '#f1faee');

            // Flecha em voo que parte da linha de tiro e acerta o centro!
            if (cycle < 0.85) {
              const p = cycle / 0.85;
              const startX = sx - 86;
              const startY = sy + 14;
              const arcY = Math.sin(p * Math.PI) * -14;
              const curX = Math.round(startX + (bullseyeX - startX) * p);
              const curY = Math.round(startY + (bullseyeY - startY) * p + arcY);
              this.drawFlyingArrow(
                ctx,
                curX,
                curY,
                t.phase > 1 ? '#f1faee' : '#e63946'
              );
            } else if (cycle < 1.2) {
              // Faísca dourada no centro do alvo ao cravar
              px(ctx, bullseyeX - 4, bullseyeY - 4, 3, 3, '#fde047');
              px(ctx, bullseyeX + 3, bullseyeY - 3, 2, 2, '#ffffff');
              px(ctx, bullseyeX - 2, bullseyeY + 4, 2, 2, '#facc15');
            }
          }

          ctx.restore();
        },
      });
    }

    // 3. Bancada do Estaleiro do Takumi (planta náutica azul e ferramentas)
    {
      const w = this.workbenchSprite.width * PIXEL_SCALE;
      const h = this.workbenchSprite.height * PIXEL_SCALE;
      const wx0 = this.workbenchPos.x - w * 0.5;
      const wy0 = this.workbenchPos.sortY - h;
      entities.push({
        id: 'archer_beach_workbench',
        x: wx0,
        y: wy0,
        width: w,
        height: h,
        sortY: this.workbenchPos.sortY,
        hitbox: { offsetX: 4, offsetY: h - 14, width: w - 8, height: 14 },
        occludable: true,
        shadowRadiusX: 20,
        render: (ctx) => {
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(
            this.workbenchSprite,
            Math.round(wx0 - camera.x),
            Math.round(wy0 - camera.y),
            w,
            h
          );
          ctx.restore();
        },
      });
    }

    // 4. Casco em construção no estaleiro (antes) OU Barco Wasen a baloiçar nas ondas (após Missão 17)
    if (!isTakumiDone) {
      const w = this.hullFrameSprite.width * PIXEL_SCALE;
      const h = this.hullFrameSprite.height * PIXEL_SCALE;
      const hx0 = this.dryHullPos.x - w * 0.5;
      const hy0 = this.dryHullPos.sortY - h;
      entities.push({
        id: 'takumi_dry_hull_frame',
        x: hx0,
        y: hy0,
        width: w,
        height: h,
        sortY: this.dryHullPos.sortY,
        hitbox: { offsetX: 8, offsetY: h - 14, width: w - 16, height: 14 },
        occludable: true,
        shadowRadiusX: 24,
        render: (ctx) => {
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(
            this.hullFrameSprite,
            Math.round(hx0 - camera.x),
            Math.round(hy0 - camera.y),
            w,
            h
          );
          ctx.restore();
        },
      });
    } else {
      const w = this.wasenBoatSprite.width * PIXEL_SCALE;
      const h = this.wasenBoatSprite.height * PIXEL_SCALE;
      const bx0 = this.launchedWasenPos.x - w * 0.5;
      const by0 = this.launchedWasenPos.sortY - h;
      entities.push({
        id: 'takumi_launched_wasen_boat',
        x: bx0,
        y: by0,
        width: w,
        height: h,
        sortY: this.launchedWasenPos.sortY,
        hitbox: { offsetX: 10, offsetY: h - 12, width: w - 20, height: 12 },
        occludable: true,
        skipContactShadow: true,
        render: (ctx, timeMs) => {
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          const bobY = Math.round(Math.sin(timeMs * 0.0026) * 3);
          const swayX = Math.round(Math.cos(timeMs * 0.0017) * 2);
          const sx = Math.round(bx0 - camera.x) + swayX;
          const sy = Math.round(by0 - camera.y) + bobY;

          // Anéis de espuma branca e reflexo turquesa sob o casco do wasen
          const ripplePulse = Math.round(Math.sin(timeMs * 0.004) * 3);
          ctx.fillStyle = 'rgba(224, 242, 254, 0.65)';
          ctx.fillRect(sx + 6 - ripplePulse, sy + h - 8, w - 12 + ripplePulse * 2, 4);
          ctx.fillStyle = 'rgba(72, 202, 228, 0.42)';
          ctx.fillRect(sx + 2, sy + h - 4, w - 4, 4);

          ctx.drawImage(this.wasenBoatSprite, sx, sy, w, h);
          ctx.restore();
        },
      });
    }

    // 5. Rochas costeiras junto à Mergulhadora Shiori (x: 24, y: 60)
    {
      const rw = this.reefRockSprite.width * PIXEL_SCALE;
      const rh = this.reefRockSprite.height * PIXEL_SCALE;
      for (const rock of this.shioriReefRocks) {
        const rx0 = rock.x - rw * 0.5;
        const ry0 = rock.sortY - rh;
        entities.push({
          id: rock.id,
          x: rx0,
          y: ry0,
          width: rw,
          height: rh,
          sortY: rock.sortY,
          hitbox: { offsetX: 6, offsetY: rh - 12, width: rw - 12, height: 12 },
          occludable: true,
          shadowRadiusX: 18,
          render: (ctx) => {
            ctx.save();
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(
              this.reefRockSprite,
              Math.round(rx0 - camera.x),
              Math.round(ry0 - camera.y),
              rw,
              rh
            );
            ctx.restore();
          },
        });
      }
    }

    // 6. Tinas de madeira Tarai com conchas perlíferas (1 pousada antes, ou 3 a flutuar nas ondas após Missão 18)
    {
      const tw = this.taraiPearlTubSprite.width * PIXEL_SCALE;
      const th = this.taraiPearlTubSprite.height * PIXEL_SCALE;

      if (!isShioriDone) {
        const tx0 = this.shioriRestingTubPos.x - tw * 0.5;
        const ty0 = this.shioriRestingTubPos.sortY - th;
        entities.push({
          id: 'shiori_resting_tarai_tub',
          x: tx0,
          y: ty0,
          width: tw,
          height: th,
          sortY: this.shioriRestingTubPos.sortY,
          hitbox: { offsetX: 4, offsetY: th - 10, width: tw - 8, height: 10 },
          occludable: false,
          skipContactShadow: true,
          render: (ctx, timeMs) => {
            ctx.save();
            ctx.imageSmoothingEnabled = false;
            const bobY = Math.round(Math.sin(timeMs * 0.0022) * 1);
            const sx = Math.round(tx0 - camera.x);
            const sy = Math.round(ty0 - camera.y) + bobY;
            ctx.fillStyle = 'rgba(224, 242, 254, 0.52)';
            ctx.fillRect(sx + 4, sy + th - 6, tw - 8, 3);
            ctx.drawImage(this.taraiPearlTubSprite, sx, sy, tw, th);
            ctx.restore();
          },
        });
      } else {
        for (const tub of this.shioriFloatingTubs) {
          const tx0 = tub.x - tw * 0.5;
          const ty0 = tub.sortY - th;
          entities.push({
            id: tub.id,
            x: tx0,
            y: ty0,
            width: tw,
            height: th,
            sortY: tub.sortY,
            hitbox: { offsetX: 4, offsetY: th - 10, width: tw - 8, height: 10 },
            occludable: false,
            skipContactShadow: true,
            render: (ctx, timeMs) => {
              ctx.save();
              ctx.imageSmoothingEnabled = false;
              const bobY = Math.round(Math.sin(timeMs * 0.0028 + tub.phase) * 2);
              const swayX = Math.round(Math.cos(timeMs * 0.0019 + tub.phase) * 2);
              const sx = Math.round(tx0 - camera.x) + swayX;
              const sy = Math.round(ty0 - camera.y) + bobY;

              const ripple = Math.round(Math.sin(timeMs * 0.004 + tub.phase) * 2);
              ctx.fillStyle = 'rgba(224, 242, 254, 0.65)';
              ctx.fillRect(sx + 2 - ripple, sy + th - 7, tw - 4 + ripple * 2, 3);
              ctx.fillStyle = 'rgba(72, 202, 228, 0.45)';
              ctx.fillRect(sx, sy + th - 4, tw, 3);

              ctx.drawImage(this.taraiPearlTubSprite, sx, sy, tw, th);

              // Brilho cintilante na pérola principal dentro da tina
              if (Math.sin(timeMs * 0.006 + tub.phase) > 0.25) {
                px(ctx, sx + 14, sy + 6, 4, 4, tub.pearlTint);
                px(ctx, sx + 15, sy + 7, 2, 2, '#ffffff');
              }
              ctx.restore();
            },
          });
        }
      }
    }

    // 7. Estandartes coloridos permanentes da Praia do Arqueiro após celebração do bioma
    if (questState?.isBiomeCelebrated) {
      const standards = [
        { id: 'archer_banner_range_n', x: 17 * 48 + 12, sortY: 43 * 48 + 16, primary: '#e63946', accent: '#facc15', phase: 0.2 },
        { id: 'archer_banner_range_s', x: 17 * 48 + 12, sortY: 46 * 48 + 8, primary: '#0ea5e9', accent: '#fde047', phase: 1.4 },
        { id: 'archer_banner_yard', x: 14 * 48 + 18, sortY: 53 * 48 + 14, primary: '#10b981', accent: '#fef08a', phase: 2.3 },
        { id: 'archer_banner_cove', x: 25 * 48 + 6, sortY: 59 * 48 + 38, primary: '#f43f5e', accent: '#bae6fd', phase: 3.1 },
      ];

      for (const st of standards) {
        const bw = 24;
        const bh = 66;
        const bx0 = st.x - 12;
        const by0 = st.sortY - bh;
        entities.push({
          id: st.id,
          x: bx0,
          y: by0,
          width: bw,
          height: bh,
          sortY: st.sortY,
          hitbox: { offsetX: 8, offsetY: bh - 10, width: 8, height: 10 },
          shadowRadiusX: 10,
          render: (ctx, timeMs) => {
            const sx = Math.round(bx0 - camera.x);
            const sy = Math.round(by0 - camera.y);
            if (sx < -32 || sx > 832 || sy < -64 || sy > 482) return;
            const wave = Math.round(Math.sin(timeMs * 0.004 + st.phase) * 2);

            // Mastro de bambu e travessa dourada
            px(ctx, sx + 10, sy + 2, 4, bh - 2, '#78350f');
            px(ctx, sx + 11, sy + 3, 2, bh - 4, '#b45309');
            px(ctx, sx + 9, sy, 6, 4, '#facc15');
            px(ctx, sx + 3, sy + 7, 18, 3, '#92400e');

            // Tecido vibrante do estandarte com flâmula inferior
            px(ctx, sx + 4 + wave, sy + 10, 16, 36, '#1a1412');
            px(ctx, sx + 5 + wave, sy + 11, 14, 33, st.primary);
            px(ctx, sx + 7 + wave, sy + 14, 10, 4, st.accent);
            px(ctx, sx + 9 + wave, sy + 22, 6, 12, st.accent);
            // Pontas em cauda de andorinha
            px(ctx, sx + 5 + wave, sy + 44, 5, 5, st.primary);
            px(ctx, sx + 14 + wave, sy + 44, 5, 5, st.primary);
          },
        });
      }
    }

    return entities;
  }

  public renderLayer4Sparkles(
    ctx: CanvasRenderingContext2D,
    camera: Camera,
    activeBiomeZone: BiomeZone,
    timeMs: number,
    questState?: ArcherBeachQuestVisualState
  ): void {
    if (
      activeBiomeZone !== BiomeZone.LAGO_LOTUS &&
      activeBiomeZone !== BiomeZone.FLORESTA_BAMBU
    ) {
      return;
    }

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    if (questState?.isTakumiComplete) {
      const sx = Math.round(this.launchedWasenPos.x - camera.x);
      const sy = Math.round(this.launchedWasenPos.sortY - 12 - camera.y);
      if (sx >= -64 && sx <= 864 && sy >= -64 && sy <= 514) {
        const glint = 0.45 + 0.35 * Math.sin(timeMs * 0.005);
        ctx.fillStyle = `rgba(255, 255, 255, ${glint.toFixed(2)})`;
        ctx.fillRect(sx - 28, sy + 14, 4, 2);
        ctx.fillRect(sx + 24, sy + 18, 4, 2);
      }
    }

    if (questState?.isShioriComplete) {
      for (const tub of this.shioriFloatingTubs) {
        const tx = Math.round(tub.x - camera.x);
        const ty = Math.round(tub.sortY - 14 - camera.y);
        if (tx < -64 || tx > 864 || ty < -64 || ty > 514) continue;
        const pulse = 0.4 + 0.5 * Math.abs(Math.sin(timeMs * 0.0055 + tub.phase));
        ctx.fillStyle = `rgba(0, 245, 212, ${pulse.toFixed(2)})`;
        ctx.fillRect(tx - 16, ty + 10, 3, 3);
        ctx.fillStyle = `rgba(255, 240, 179, ${pulse.toFixed(2)})`;
        ctx.fillRect(tx + 12, ty + 4, 3, 3);
      }
    }

    ctx.restore();
  }

  private drawFlyingArrow(
    ctx: CanvasRenderingContext2D,
    tipX: number,
    tipY: number,
    featherColor: string
  ): void {
    px(ctx, tipX - 18, tipY - 1, 16, 2, '#5c3a21');
    px(ctx, tipX - 21, tipY - 2, 5, 4, featherColor);
    px(ctx, tipX - 2, tipY - 2, 5, 4, '#cbd5e1');
    px(ctx, tipX + 2, tipY - 1, 2, 2, '#f8fafc');
  }

  private drawStuckArrow(
    ctx: CanvasRenderingContext2D,
    hitX: number,
    hitY: number,
    featherColor: string
  ): void {
    px(ctx, hitX - 12, hitY - 1, 12, 2, '#5c3a21');
    px(ctx, hitX - 15, hitY - 2, 4, 4, featherColor);
    px(ctx, hitX - 1, hitY - 1, 3, 2, '#1a1618');
  }

  private buildStrawTargetSprite(): HTMLCanvasElement {
    const { canvas, ctx } = createPixelBuffer(16, 20);
    // Tripé de madeira atrás
    px(ctx, 3, 12, 2, 8, '#1a1618');
    px(ctx, 11, 12, 2, 8, '#1a1618');
    px(ctx, 7, 13, 2, 6, '#1a1618');
    px(ctx, 4, 13, 1, 6, '#7f5539');
    px(ctx, 11, 13, 1, 6, '#7f5539');

    // Fardo circular de palha dourada (Makiwara)
    px(ctx, 2, 2, 12, 12, '#1a1618');
    px(ctx, 3, 3, 10, 10, '#eab308');
    px(ctx, 4, 4, 8, 8, '#fef08a');
    // Anel alvo vermelho e centro azul/dourado
    px(ctx, 5, 5, 6, 6, '#e63946');
    px(ctx, 6, 6, 4, 4, '#f1faee');
    px(ctx, 7, 7, 2, 2, '#1e3a8a');
    return canvas;
  }

  private buildBowRackSprite(): HTMLCanvasElement {
    const { canvas, ctx } = createPixelBuffer(16, 18);
    // Suporte vertical de madeira
    px(ctx, 2, 14, 12, 3, '#1a1618');
    px(ctx, 3, 15, 10, 1, '#7f5539');
    px(ctx, 4, 4, 2, 11, '#1a1618');
    px(ctx, 10, 4, 2, 11, '#1a1618');
    px(ctx, 4, 4, 8, 2, '#7f5539');
    // Dois arcos Yumi curvados
    px(ctx, 3, 1, 2, 13, '#b45309');
    px(ctx, 2, 3, 1, 9, '#f1faee');
    px(ctx, 7, 1, 2, 13, '#b45309');
    // Aljava com flechas vermelhas e brancas
    px(ctx, 11, 8, 4, 7, '#1a1618');
    px(ctx, 12, 9, 2, 5, '#9c6644');
    px(ctx, 11, 5, 2, 3, '#e63946');
    px(ctx, 13, 5, 2, 3, '#f1faee');
    return canvas;
  }

  private buildWorkbenchSprite(): HTMLCanvasElement {
    const { canvas, ctx } = createPixelBuffer(20, 16);
    // Pernas da bancada
    px(ctx, 2, 9, 3, 7, '#1a1618');
    px(ctx, 15, 9, 3, 7, '#1a1618');
    px(ctx, 3, 10, 1, 5, '#7f5539');
    px(ctx, 16, 10, 1, 5, '#7f5539');
    // Tampo de carpintaria
    px(ctx, 1, 5, 18, 5, '#1a1618');
    px(ctx, 2, 6, 16, 3, '#b07d4f');
    px(ctx, 2, 6, 16, 1, '#d4a373');
    // Planta náutica azul-ciano desenrolada (#023e8a)
    px(ctx, 4, 2, 8, 5, '#023e8a');
    px(ctx, 5, 3, 6, 3, '#0077b6');
    px(ctx, 6, 4, 4, 1, '#f8fafc');
    // Serrote apoiado à direita
    px(ctx, 13, 3, 5, 2, '#cbd5e1');
    px(ctx, 17, 2, 2, 3, '#b45309');
    return canvas;
  }

  private buildHullFrameSprite(): HTMLCanvasElement {
    const { canvas, ctx } = createPixelBuffer(24, 16);
    // Cavaletes de quilha
    px(ctx, 4, 12, 3, 3, '#5c3a21');
    px(ctx, 17, 12, 3, 3, '#5c3a21');
    // Esqueleto de madeira do barco wasen
    px(ctx, 2, 8, 20, 5, '#1a1618');
    px(ctx, 3, 9, 18, 3, '#9c6644');
    // Costelas verticais à vista
    px(ctx, 6, 5, 2, 5, '#d4a373');
    px(ctx, 11, 4, 2, 6, '#d4a373');
    px(ctx, 16, 5, 2, 5, '#d4a373');
    return canvas;
  }

  private buildWasenBoatSprite(): HTMLCanvasElement {
    const { canvas, ctx } = createPixelBuffer(26, 22);
    // Mastro e vela tradicional branca quadrada com faixa azul e sol carmesim
    px(ctx, 12, 1, 2, 14, '#1a1618');
    px(ctx, 12, 2, 1, 12, '#7f5539');
    px(ctx, 6, 3, 13, 10, '#1a1618');
    px(ctx, 7, 4, 11, 8, '#f8fafc');
    px(ctx, 7, 10, 11, 2, '#0284c7');
    px(ctx, 11, 6, 3, 3, '#e63946');
    // Casco de cedro curvado do barco wasen
    px(ctx, 1, 13, 24, 6, '#1a1618');
    px(ctx, 2, 14, 22, 4, '#b07d4f');
    px(ctx, 4, 14, 18, 2, '#d4a373');
    px(ctx, 0, 11, 4, 4, '#9c6644'); // Proa elevada
    px(ctx, 21, 12, 4, 3, '#7f5539'); // Popa
    // Remo lateral encaixado
    px(ctx, 15, 16, 8, 2, '#fde68a');
    return canvas;
  }

  private buildReefRockSprite(): HTMLCanvasElement {
    const { canvas, ctx } = createPixelBuffer(16, 14);
    // Rocha costeira cinzento-ardósia com musgo marinho e espuma na base
    px(ctx, 2, 5, 12, 8, '#1a1618');
    px(ctx, 4, 3, 8, 4, '#1a1618');
    px(ctx, 3, 6, 10, 6, '#475569');
    px(ctx, 5, 4, 6, 4, '#64748b');
    px(ctx, 5, 4, 4, 2, '#94a3b8');
    // Liquen/alga esverdeada no topo
    px(ctx, 7, 5, 3, 2, '#2d6a4f');
    px(ctx, 4, 10, 3, 2, '#40916c');
    // Contorno húmido na base
    px(ctx, 2, 12, 12, 1, '#90e0ef');
    return canvas;
  }

  private buildTaraiPearlTubSprite(): HTMLCanvasElement {
    const { canvas, ctx } = createPixelBuffer(14, 12);
    // Tina circular baixa de madeira (Tarai #bc6c25) com aro de bambu
    px(ctx, 1, 5, 12, 6, '#1a1618');
    px(ctx, 2, 4, 10, 2, '#1a1618');
    px(ctx, 2, 6, 10, 4, '#bc6c25');
    px(ctx, 3, 5, 8, 2, '#dda15e');
    // Interior escuro com conchas abertas e pérolas brilhantes
    px(ctx, 3, 4, 8, 3, '#451a03');
    px(ctx, 4, 3, 3, 2, '#ff8fab');
    px(ctx, 5, 2, 1, 1, '#ffffff');
    px(ctx, 7, 4, 3, 2, '#f8f9fa');
    px(ctx, 8, 3, 1, 1, '#ffb703');
    // Aro de bambu amarrado ao meio da tina
    px(ctx, 2, 8, 10, 1, '#78350f');
    return canvas;
  }
}
