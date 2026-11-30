/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Camera } from './types';

export interface EntityHitbox {
  offsetX: number;
  offsetY: number;
  width: number;
  height: number;
}

export interface YSortableEntity {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  sortY: number;
  hitbox: EntityHitbox;
  /** Estruturas altas (árvores, casas, pagodas, torii) elegíveis para transparência 0.72 quando Lucky passa atrás */
  occludable?: boolean;
  /** Omite a sombra de contacto automática na Camada 1 quando desejado */
  skipContactShadow?: boolean;
  /** Raio horizontal personalizado para a sombra de contacto 16-bits */
  shadowRadiusX?: number;
  render: (ctx: CanvasRenderingContext2D, timeMs: number) => void;
}

export interface RenderViewport {
  width: number;
  height: number;
}

export interface PlayerOcclusionContext {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  sortY: number;
  /** Contorno sutil da silhueta de Lucky desenhado quando encoberto por estruturas 0.72 */
  renderSilhouetteOutline?: (ctx: CanvasRenderingContext2D, timeMs: number) => void;
}

export interface RenderPipelineLayers {
  /** Camada 0: Terreno Base (horizonte, água, areia, relva, neve, rocha, pontes) */
  renderLayer0Terrain: (ctx: CanvasRenderingContext2D, camera: Camera, timeMs: number) => void;
  /** Camada 1: Decoração Rasteira (flores, pedrinhas, tapetes, alvo de clique) antes das sombras de contacto */
  renderLayer1GroundDecals?: (ctx: CanvasRenderingContext2D, camera: Camera, timeMs: number) => void;
  /** Camada 1: Efeitos reativos de movimento no chão (pegadas, ondas em água rasa, poeira/cinza) */
  renderLayer1MovementVfx?: (ctx: CanvasRenderingContext2D, camera: Camera, timeMs: number) => void;
  /** Camada 1: Halos cerimoniais de arena e partículas sob os 7 Campeões Lendários */
  renderLayer1ChampionHalos?: (ctx: CanvasRenderingContext2D, camera: Camera, timeMs: number) => void;
  /** Camada 2: Lista de entidades e objetos Y-Sortáveis (culling 128px + ordenação por sortY) */
  entities: YSortableEntity[];
  /** Contexto visual de Lucky para transparência inteligente (0.72) atrás de estruturas altas */
  player?: PlayerOcclusionContext;
  /** Camada 2 (atrás da Lucky): Silhuetas fantasma (#3a86ff) e fumaça inicial do Dash ninja */
  renderLayer2PlayerDashTrail?: (ctx: CanvasRenderingContext2D, camera: Camera, timeMs: number) => void;
  /** Camada 2 (sobre/à frente da bandana): Linhas de vento aerodinâmicas durante o Dash */
  renderLayer2PlayerDashWind?: (ctx: CanvasRenderingContext2D, camera: Camera, timeMs: number) => void;
  /** Camada 3: Coberturas Altas / Overhang (topos de arcos Torii, folhas suspensas, pontes aéreas) */
  renderLayer3Overhang?: (ctx: CanvasRenderingContext2D, camera: Camera, timeMs: number) => void;
  /** Camada 4: Atmosfera e UI do Mundo (partículas ambientais, névoa, balões !/? e banner [E]) */
  renderLayer4AtmosphereAndUI?: (ctx: CanvasRenderingContext2D, camera: Camera, timeMs: number) => void;
}

export interface WorldBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Pipeline de renderização top-down 2.5D em 5 camadas estritas:
 * - Camada 0: Terreno Base
 * - Camada 1: Decoração Rasteira + Sombras de Contacto 16-bits (rgba(15, 23, 42, 0.28))
 * - Camada 2: Entidades e Objetos ordenados por sortY (viewport culling com margem de 128px)
 *             + transparência inteligente (0.72) e contorno sutil da silhueta de Lucky
 * - Camada 3: Coberturas Altas / Overhang
 * - Camada 4: Atmosfera e UI do Mundo (!, ?, [E])
 */
export class RenderPipeline {
  public readonly viewportMarginPx = 128;
  public readonly occlusionAlpha = 0.72;
  public readonly contactShadowColor = 'rgba(15, 23, 42, 0.28)';

  public static boxesOverlap(a: WorldBox, b: WorldBox): boolean {
    return (
      a.x < b.x + b.width &&
      a.x + a.width > b.x &&
      a.y < b.y + b.height &&
      a.y + a.height > b.y
    );
  }

  public static getWorldHitbox(entity: YSortableEntity): WorldBox {
    return {
      x: entity.x + entity.hitbox.offsetX,
      y: entity.y + entity.hitbox.offsetY,
      width: entity.hitbox.width,
      height: entity.hitbox.height,
    };
  }

  /**
   * Filtra entidades cuja caixa visual intersecta a janela da câmara expandida por marginPx (padrão 128px).
   */
  public filterVisibleEntities(
    entities: YSortableEntity[],
    camera: Camera,
    viewport: RenderViewport,
    marginPx: number = this.viewportMarginPx
  ): YSortableEntity[] {
    const minX = camera.x - marginPx;
    const maxX = camera.x + viewport.width + marginPx;
    const minY = camera.y - marginPx;
    const maxY = camera.y + viewport.height + marginPx;

    const visible: YSortableEntity[] = [];
    for (let i = 0; i < entities.length; i++) {
      const entity = entities[i];
      const right = entity.x + entity.width;
      const bottom = Math.max(entity.y + entity.height, entity.sortY);

      if (right >= minX && entity.x <= maxX && bottom >= minY && entity.y <= maxY) {
        visible.push(entity);
      }
    }
    return visible;
  }

  /**
   * Verifica se Lucky está atrás (player.sortY < entity.sortY) e sobreposto visualmente a uma estrutura alta.
   */
  public isPlayerOccludedByEntity(player: PlayerOcclusionContext, entity: YSortableEntity): boolean {
    if (!entity.occludable || entity.id === player.id) return false;
    if (player.sortY >= entity.sortY) return false;

    return RenderPipeline.boxesOverlap(
      {
        x: player.x,
        y: player.y,
        width: player.width,
        height: player.height,
      },
      {
        x: entity.x,
        y: entity.y,
        width: entity.width,
        height: entity.height,
      }
    );
  }

  /**
   * Camada 1: Desenha ovais de sombra de contacto 16-bits centradas no sortY de cada entidade visível.
   */
  public drawContactShadows(
    ctx: CanvasRenderingContext2D,
    visibleEntities: YSortableEntity[],
    camera: Camera
  ): void {
    ctx.save();
    ctx.fillStyle = this.contactShadowColor;

    for (let i = 0; i < visibleEntities.length; i++) {
      const entity = visibleEntities[i];
      if (entity.skipContactShadow) continue;

      const screenCenterX = entity.x - camera.x + entity.width * 0.5;
      const screenSortY = entity.sortY - camera.y;
      const radiusX = entity.shadowRadiusX ?? Math.max(10, Math.min(28, entity.width * 0.34));
      const radiusY = Math.max(4, Math.min(8.5, radiusX * 0.34));

      ctx.beginPath();
      ctx.ellipse(screenCenterX, screenSortY, radiusX, radiusY, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  /**
   * Executa o ciclo completo de 5 camadas mantendo o pixel snap da câmara e ordem estrita de profundidade.
   */
  public renderFrame(
    ctx: CanvasRenderingContext2D,
    camera: Camera,
    viewport: RenderViewport,
    timeMs: number,
    layers: RenderPipelineLayers
  ): YSortableEntity[] {
    const cam: Camera = {
      x: Math.round(camera.x),
      y: Math.round(camera.y),
    };

    // Camada 0 (Terreno Base)
    layers.renderLayer0Terrain(ctx, cam, timeMs);

    // Camada 1 (Decoração Rasteira, VFX de Movimento no Chão, Halos dos Campeões e Sombras de Contacto)
    layers.renderLayer1GroundDecals?.(ctx, cam, timeMs);
    layers.renderLayer1MovementVfx?.(ctx, cam, timeMs);
    layers.renderLayer1ChampionHalos?.(ctx, cam, timeMs);

    const visibleEntities = this.filterVisibleEntities(
      layers.entities,
      cam,
      viewport,
      this.viewportMarginPx
    );

    this.drawContactShadows(ctx, visibleEntities, cam);

    // Camada 2 (Entidades e Objetos com Y-Sorting)
    visibleEntities.sort((a, b) => a.sortY - b.sortY);

    let playerWasOccluded = false;
    for (let i = 0; i < visibleEntities.length; i++) {
      const entity = visibleEntities[i];
      const isPlayerEntity = Boolean(layers.player && entity.id === layers.player.id);
      const isOccludingPlayer = Boolean(
        layers.player && this.isPlayerOccludedByEntity(layers.player, entity)
      );

      if (isPlayerEntity) {
        layers.renderLayer2PlayerDashTrail?.(ctx, cam, timeMs);
      }

      if (isOccludingPlayer) {
        playerWasOccluded = true;
        ctx.save();
        ctx.globalAlpha = this.occlusionAlpha;
        entity.render(ctx, timeMs);
        ctx.restore();
      } else {
        entity.render(ctx, timeMs);
      }

      if (isPlayerEntity) {
        layers.renderLayer2PlayerDashWind?.(ctx, cam, timeMs);
      }
    }

    // Contorno sutil da silhueta de Lucky quando atrás de edifícios ou copas semitransparentes (0.72)
    if (playerWasOccluded && layers.player?.renderSilhouetteOutline) {
      layers.player.renderSilhouetteOutline(ctx, timeMs);
    }

    // Camada 3 (Coberturas Altas / Overhang)
    layers.renderLayer3Overhang?.(ctx, cam, timeMs);

    // Camada 4 (Atmosfera e UI do Mundo)
    layers.renderLayer4AtmosphereAndUI?.(ctx, cam, timeMs);

    return visibleEntities;
  }
}
