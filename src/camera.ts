/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Camera } from './types';

export interface VisibleTileBounds {
  startCol: number;
  endCol: number;
  startRow: number;
  endRow: number;
}

export interface CameraControllerConfig {
  worldWidth: number;
  worldHeight: number;
  viewportWidth: number;
  viewportHeight: number;
  lerpFactor?: number;
}

/**
 * Controlador de Câmara 2D otimizado para RPG 16-bits:
 * - Seguimento suave centrado no jogador via lerp ajustado por deltaTime
 * - Pixel snapping (Math.round) na saída para eliminar fissuras sub-pixel entre tiles
 * - Clamping rigoroso aos limites do mundo (5760px x 4320px)
 * - Viewport culling com margem de segurança de 2 tiles por lado para 60 FPS constantes
 */
export class CameraController {
  private rawX: number = 0;
  private rawY: number = 0;

  public x: number = 0;
  public y: number = 0;

  public worldWidth: number;
  public worldHeight: number;
  public viewportWidth: number;
  public viewportHeight: number;
  public lerpFactor: number;

  constructor(config: CameraControllerConfig) {
    this.worldWidth = config.worldWidth;
    this.worldHeight = config.worldHeight;
    this.viewportWidth = config.viewportWidth;
    this.viewportHeight = config.viewportHeight;
    this.lerpFactor = config.lerpFactor ?? 0.12;
  }

  private clamp(x: number, y: number): { x: number; y: number } {
    const maxX = Math.max(0, this.worldWidth - this.viewportWidth);
    const maxY = Math.max(0, this.worldHeight - this.viewportHeight);
    return {
      x: Math.max(0, Math.min(maxX, x)),
      y: Math.max(0, Math.min(maxY, y)),
    };
  }

  /**
   * Posiciona a câmara instantaneamente centrada no alvo (início de jogo ou teletransporte),
   * sem deslizar a partir de (0, 0).
   */
  public snapToTarget(targetCenterX: number, targetCenterY: number): Camera {
    const idealX = targetCenterX - this.viewportWidth / 2;
    const idealY = targetCenterY - this.viewportHeight / 2;
    const clamped = this.clamp(idealX, idealY);

    this.rawX = clamped.x;
    this.rawY = clamped.y;
    this.x = Math.round(this.rawX);
    this.y = Math.round(this.rawY);

    return { x: this.x, y: this.y };
  }

  /**
   * Atualiza a posição da câmara com interpolação linear suave ajustada por deltaTime,
   * respeitando limites do mundo e arredondando coordenadas para o pixel-grid.
   */
  public followTarget(targetCenterX: number, targetCenterY: number, deltaTime: number): Camera {
    const idealX = targetCenterX - this.viewportWidth / 2;
    const idealY = targetCenterY - this.viewportHeight / 2;
    const clampedTarget = this.clamp(idealX, idealY);

    // Converte o fator base (ex: 0.12 @ 60 FPS) para passo independente de framerate
    const clampedDt = Math.max(0, Math.min(0.1, deltaTime));
    const frameFactor = 1 - Math.pow(1 - this.lerpFactor, clampedDt * 60);

    const dx = clampedTarget.x - this.rawX;
    const dy = clampedTarget.y - this.rawY;

    this.rawX = Math.abs(dx) < 0.05 ? clampedTarget.x : this.rawX + dx * frameFactor;
    this.rawY = Math.abs(dy) < 0.05 ? clampedTarget.y : this.rawY + dy * frameFactor;

    const clamped = this.clamp(this.rawX, this.rawY);
    this.rawX = clamped.x;
    this.rawY = clamped.y;

    this.x = Math.round(this.rawX);
    this.y = Math.round(this.rawY);

    return { x: this.x, y: this.y };
  }

  /**
   * Retorna as coordenadas arredondadas prontas para desenho no Canvas sem costuras sub-pixel.
   */
  public getRenderPosition(): Camera {
    return {
      x: Math.round(this.rawX),
      y: Math.round(this.rawY),
    };
  }

  /**
   * Calcula a janela visível de tiles na grelha com margem de segurança (padrão: 2 tiles por lado).
   */
  public getVisibleTileBounds(
    tileSize: number,
    cols: number,
    rows: number,
    marginTiles: number = 2
  ): VisibleTileBounds {
    const camX = this.x;
    const camY = this.y;

    return {
      startCol: Math.max(0, Math.floor(camX / tileSize) - marginTiles),
      endCol: Math.min(cols, Math.ceil((camX + this.viewportWidth) / tileSize) + marginTiles),
      startRow: Math.max(0, Math.floor(camY / tileSize) - marginTiles),
      endRow: Math.min(rows, Math.ceil((camY + this.viewportHeight) / tileSize) + marginTiles),
    };
  }

  public setWorldSize(worldWidth: number, worldHeight: number): void {
    this.worldWidth = worldWidth;
    this.worldHeight = worldHeight;
    const clamped = this.clamp(this.rawX, this.rawY);
    this.rawX = clamped.x;
    this.rawY = clamped.y;
    this.x = Math.round(this.rawX);
    this.y = Math.round(this.rawY);
  }

  public setViewportSize(viewportWidth: number, viewportHeight: number): void {
    this.viewportWidth = viewportWidth;
    this.viewportHeight = viewportHeight;
    const clamped = this.clamp(this.rawX, this.rawY);
    this.rawX = clamped.x;
    this.rawY = clamped.y;
    this.x = Math.round(this.rawX);
    this.y = Math.round(this.rawY);
  }
}
