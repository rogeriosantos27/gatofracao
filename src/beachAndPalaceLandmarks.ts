/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BiomeZone, Camera } from './types';
import { EntityHitbox, RenderPipeline, YSortableEntity } from './renderPipeline';

export interface CoastalColliderBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface TropicalCoastQuestVisualState {
  isKaitoComplete?: boolean;
  isHanaComplete?: boolean;
  isRenComplete?: boolean;
  isSoraComplete?: boolean;
  isBiomeCelebrated?: boolean;
}

export interface PalmTreePlacement {
  id: string;
  variant: 0 | 1 | 2;
  x: number;
  sortY: number;
  phase: number;
}

export interface UmbrellaPlacement {
  id: string;
  x: number;
  sortY: number;
  bandColor: string;
}

export interface MooredBoatPlacement {
  id: string;
  x: number;
  sortY: number;
  phase: number;
  facing: 1 | -1;
}

export interface TidePoolDecal {
  id: string;
  x: number;
  y: number;
  variant: 0 | 1;
}

export interface ShellStarfishDecal {
  id: string;
  kind: 'conch' | 'scallop' | 'star_coral' | 'star_gold' | 'star_violet';
  x: number;
  y: number;
}

export interface AnimatedCrab {
  id: string;
  anchorX: number;
  y: number;
  amplitude: number;
  speed: number;
  phase: number;
}

interface DriftingHibiscusPetal {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: 2 | 3;
  phase: number;
  color: string;
}

interface IridescentBubble {
  x: number;
  y: number;
  vy: number;
  radius: 2 | 3 | 4;
  phase: number;
  tint: string;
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

function seededHash(a: number, b: number): number {
  const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453123;
  return v - Math.floor(v);
}

/**
 * Identidade visual pixel-art 16-bits dos biomas costeiros Sul/Sudeste:
 * - Praia Tropical (BEACH_SUL, ~x: 45-88, y: 72-89): Pista de Maratona dos Kijimuna em (64, 81)
 *   com pórtico de madeira à deriva, flores de hibisco (#ff4d6d), estátuas Shīsā (#d97742),
 *   coqueiros curvos em 3 variantes, guarda-sóis de palha, barcos a remo, conchas e caranguejos.
 * - Palácio Subaquático Ryūgū-jō (PALACIO_SUBAQUATICO, ~x: 89-119, y: 72-89): Cais Cerimonial de Coral
 *   estendendo-se sobre águas turquesa (#00b4d8, #48cae4) até o Portal de Ryūgū-jō em (100, 80)
 *   com pilares de jade (#2ec4b6) e coral rosa (#ff758f), telhado de pérolas (#fff3b0) e concha gigante,
 *   vórtice aquático animado e escultura gigante da tartaruga marinha de Urashima Tarō.
 */
export class BeachAndPalaceLandmarksManager {
  public readonly TILE_SIZE = 48;

  // Âncora da Pista de Maratona dos Kijimuna (Praia Tropical)
  public readonly MARATHON_PORTICO_TILE = { x: 64, y: 81 };
  // Âncora da Baniana Sagrada (Gajumaru) da Botânica Hana (Costa Tropical)
  public readonly BANYAN_TREE_TILE = { x: 80, y: 77 };
  // Âncora do Grande Tambor Taiko do Tamborileiro Ren (Costa Tropical Leste)
  public readonly TAIKO_DRUM_TILE = { x: 90, y: 77 };
  // Âncora do Farol Costeiro das Marés do Faroleiro Sora (Promontório Sul)
  public readonly LIGHTHOUSE_TILE = { x: 85, y: 84 };
  // Âncora do Cais de Coral e Portal Ryūgū-jō (Palácio Subaquático)
  public readonly RYUGU_PORTAL_TILE = { x: 100, y: 80 };

  private palmTrees: PalmTreePlacement[] = [];
  private umbrellas: UmbrellaPlacement[] = [];
  private mooredBoats: MooredBoatPlacement[] = [];
  private tidePools: TidePoolDecal[] = [];
  private shellsAndStars: ShellStarfishDecal[] = [];
  private crabs: AnimatedCrab[] = [];
  private colliders: CoastalColliderBox[] = [];

  // Partículas Camada 4
  private hibiscusPetals: DriftingHibiscusPetal[] = [];
  private bubbles: IridescentBubble[] = [];
  private ambientBlend = 0;

  // Buffers OffscreenCanvas pixel-perfect em cache
  private palmTrunkSprites: HTMLCanvasElement[] = [];
  private palmCrownSprites: HTMLCanvasElement[] = [];
  private driftwoodPillarSprite: HTMLCanvasElement | null = null;
  private marathonArchOverhangSprite: HTMLCanvasElement | null = null;
  private bambooTorchSprite: HTMLCanvasElement | null = null;
  private banyanTrunkSprite: HTMLCanvasElement | null = null;
  private banyanCanopySprite: HTMLCanvasElement | null = null;
  private banyanCanopyBloomedSprite: HTMLCanvasElement | null = null;
  private taikoDrumSprite: HTMLCanvasElement | null = null;
  private lighthouseBaseSprite: HTMLCanvasElement | null = null;
  private lighthouseTopOffSprite: HTMLCanvasElement | null = null;
  private lighthouseTopLitSprite: HTMLCanvasElement | null = null;
  private shisaSprites: HTMLCanvasElement[] = [];
  private ryuguPillarSprite: HTMLCanvasElement | null = null;
  private ryuguRoofOverhangSprite: HTMLCanvasElement | null = null;
  private giantTurtleSprite: HTMLCanvasElement | null = null;
  private umbrellaPoleSprite: HTMLCanvasElement | null = null;
  private umbrellaCanopySprites: Map<string, HTMLCanvasElement> = new Map();
  private mooredBoatSprite: HTMLCanvasElement | null = null;
  private tidePoolSprites: HTMLCanvasElement[] = [];
  private decalSprites: Map<ShellStarfishDecal['kind'], HTMLCanvasElement> = new Map();

  constructor() {
    this.buildAllSpriteCaches();
    this.initLayer4Atmosphere();
  }

  /**
   * Indica se o tile pertence ao Cais Cerimonial de Coral ou à Plataforma do Portal Ryūgū-jō,
   * permitindo caminhar sobre o oceano turquesa nessa estrutura.
   */
  public isPierWalkable(tileX: number, tileY: number): boolean {
    // Passarela do cais saindo da costa arenosa (x=93) até a praça do portal (x=102)
    if (tileY >= 79 && tileY <= 81 && tileX >= 93 && tileX <= 102) {
      return true;
    }
    // Plataforma octogonal cerimonial ao redor de Otohime (100, 80)
    if (tileY >= 78 && tileY <= 82 && tileX >= 98 && tileX <= 102) {
      return true;
    }
    return false;
  }

  /**
   * Popula coqueiros, guarda-sóis, barcos, poças de maré, conchas e caranguejos
   * garantindo passagem livre em estradas, pista, cais, NPCs e Baú #6 (88, 80).
   */
  public populateFromWorld(
    cols: number,
    rows: number,
    isBeachSandTile: (gx: number, gy: number) => boolean,
    isWaterTile: (gx: number, gy: number) => boolean,
    isPathTile: (gx: number, gy: number) => boolean
  ): void {
    this.palmTrees = [];
    this.umbrellas = [];
    this.mooredBoats = [];
    this.tidePools = [];
    this.shellsAndStars = [];
    this.crabs = [];
    this.colliders = [];

    const sz = this.TILE_SIZE;

    // Helper: protege corredor da Pista de Maratona (x: 61..78, y: 78..83),
    // Cais de Coral (x: 92..104, y: 76..84), Baú #6 (88, 80), Kijimuna (64, 81), Kaito (65, 78),
    // Baniana Sagrada (80, 77), Botânica Hana (80, 78) e Otohime (100, 80)
    const isProtectedZone = (gx: number, gy: number): boolean => {
      if (gx >= 62 && gx <= 78 && gy >= 78 && gy <= 83) return true; // Pista de Maratona
      if (gx >= 92 && gx <= 104 && gy >= 76 && gy <= 84) return true; // Cais & Portal Ryūgū-jō
      if (Math.abs(gx - 88) <= 2 && Math.abs(gy - 80) <= 2) return true; // Baú #6
      if (Math.abs(gx - 64) <= 3 && Math.abs(gy - 81) <= 3) return true; // Kijimuna
      if (Math.abs(gx - 65) <= 2 && Math.abs(gy - 78) <= 2) return true; // Corredor Kaito
      if (Math.abs(gx - 80) <= 2 && Math.abs(gy - 77) <= 2) return true; // Baniana Sagrada & Hana (80, 78)
      if (gx >= 89 && gx <= 90 && gy >= 77 && gy <= 78) return true; // Tamborileiro Ren & Tambor Taiko
      if (gx >= 84 && gx <= 85 && gy >= 83 && gy <= 85) return true; // Faroleiro Sora & Farol Costeiro
      if (Math.abs(gx - 100) <= 3 && Math.abs(gy - 80) <= 3) return true; // Otohime
      if (Math.abs(gx - 60) <= 2 && gy >= 70 && gy <= 84) return true; // Avenida Sul
      if (isPathTile(gx, gy)) return true;
      return false;
    };

    const occupied = new Set<string>();
    const markOccupied = (gx: number, gy: number, radius = 1) => {
      for (let dy = -radius; dy <= radius; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
          occupied.add(`${gx + dx},${gy + dy}`);
        }
      }
    };

    // 1. Coqueiros Tropicais Curvos (3 variantes) ao longo das dunas e borda costeira
    const curatedPalms: Array<{ gx: number; gy: number; variant: 0 | 1 | 2 }> = [
      { gx: 56, gy: 76, variant: 0 },
      { gx: 58, gy: 82, variant: 2 },
      { gx: 62, gy: 76, variant: 1 },
      { gx: 67, gy: 76, variant: 2 },
      { gx: 72, gy: 76, variant: 0 },
      { gx: 77, gy: 76, variant: 1 },
      { gx: 83, gy: 77, variant: 2 },
      { gx: 83, gy: 82, variant: 0 },
      { gx: 86, gy: 76, variant: 1 },
      { gx: 91, gy: 76, variant: 2 },
      { gx: 91, gy: 82, variant: 0 },
      { gx: 93, gy: 77, variant: 1 },
    ];

    for (const spot of curatedPalms) {
      if (
        spot.gx >= 2 &&
        spot.gx < cols - 2 &&
        spot.gy >= 70 &&
        spot.gy < rows - 2 &&
        isBeachSandTile(spot.gx, spot.gy) &&
        !isProtectedZone(spot.gx, spot.gy) &&
        !occupied.has(`${spot.gx},${spot.gy}`)
      ) {
        const pxX = spot.gx * sz + 24;
        const sortY = spot.gy * sz + 42;
        this.palmTrees.push({
          id: `palm_${spot.gx}_${spot.gy}`,
          variant: spot.variant,
          x: pxX,
          sortY,
          phase: seededHash(spot.gx, spot.gy) * Math.PI * 2,
        });
        // Hitbox restrita à base do tronco
        this.colliders.push({
          x: pxX - 9,
          y: sortY - 9,
          width: 18,
          height: 10,
        });
        markOccupied(spot.gx, spot.gy, 1);
      }
    }

    // Coqueiros adicionais orgânicos na parte alta/lateral da praia (y: 72-84, x: 48-94)
    for (let gy = 72; gy <= 84; gy += 3) {
      for (let gx = 48; gx <= 94; gx += 4) {
        if (!isBeachSandTile(gx, gy) || isProtectedZone(gx, gy) || occupied.has(`${gx},${gy}`)) continue;
        const h = seededHash(gx * 3.1, gy * 5.7);
        if (h < 0.28) {
          const pxX = gx * sz + 24;
          const sortY = gy * sz + 42;
          const variant = (Math.floor(h * 30) % 3) as 0 | 1 | 2;
          this.palmTrees.push({
            id: `palm_${gx}_${gy}`,
            variant,
            x: pxX,
            sortY,
            phase: h * Math.PI * 2,
          });
          this.colliders.push({
            x: pxX - 9,
            y: sortY - 9,
            width: 18,
            height: 10,
          });
          markOccupied(gx, gy, 1);
        }
      }
    }

    // 2. Guarda-sóis de Palha espalhados pela área de descanso da praia
    const umbrellaSpots: Array<{ gx: number; gy: number; band: string }> = [
      { gx: 59, gy: 77, band: '#ff4d6d' },
      { gx: 69, gy: 83, band: '#00b4d8' },
      { gx: 75, gy: 83, band: '#f1c40f' },
      { gx: 85, gy: 79, band: '#ff4d6d' },
    ];
    for (const u of umbrellaSpots) {
      if (isBeachSandTile(u.gx, u.gy) && !isProtectedZone(u.gx, u.gy)) {
        const ux = u.gx * sz + 24;
        const sortY = u.gy * sz + 40;
        this.umbrellas.push({
          id: `umbrella_${u.gx}_${u.gy}`,
          x: ux,
          sortY,
          bandColor: u.band,
        });
        this.colliders.push({
          x: ux - 6,
          y: sortY - 6,
          width: 12,
          height: 8,
        });
      }
    }

    // 3. Barcos a Remo Atracados na arrebentação rasa próxima à praia e ao cais
    const boatCandidates: Array<{ gx: number; gy: number; facing: 1 | -1 }> = [
      { gx: 67, gy: 85, facing: 1 },
      { gx: 83, gy: 84, facing: -1 },
      { gx: 95, gy: 83, facing: 1 },
    ];
    for (const b of boatCandidates) {
      const bx = b.gx * sz + 24;
      const by = b.gy * sz + 30;
      if (b.gx < cols - 2 && b.gy < rows - 2 && isWaterTile(b.gx, b.gy)) {
        this.mooredBoats.push({
          id: `boat_${b.gx}_${b.gy}`,
          x: bx,
          sortY: by,
          phase: seededHash(b.gx, b.gy) * Math.PI * 2,
          facing: b.facing,
        });
      }
    }

    // 4. Poças de Maré, Conchas e Estrelas-do-Mar Coloridas na areia e beira d'água
    const kinds: ShellStarfishDecal['kind'][] = [
      'conch',
      'scallop',
      'star_coral',
      'star_gold',
      'star_violet',
    ];
    for (let gy = 73; gy <= 86; gy++) {
      for (let gx = 46; gx <= 96; gx++) {
        if (!isBeachSandTile(gx, gy) || isPathTile(gx, gy)) continue;
        // Evita acumular objetos bem no meio das faixas marcadas da pista
        if (gx >= 63 && gx <= 77 && gy >= 79 && gy <= 82) continue;

        const nearSea =
          isWaterTile(gx, gy + 1) ||
          isWaterTile(gx + 1, gy) ||
          isWaterTile(gx - 1, gy);
        const h = seededHash(gx * 7.3, gy * 11.1);

        if (nearSea && h < 0.22) {
          this.tidePools.push({
            id: `tide_${gx}_${gy}`,
            x: gx * sz + 8,
            y: gy * sz + 12,
            variant: h < 0.11 ? 0 : 1,
          });
        } else if (h >= 0.22 && h < (nearSea ? 0.42 : 0.30)) {
          const kind = kinds[Math.floor(seededHash(gx + 3, gy + 9) * kinds.length)];
          this.shellsAndStars.push({
            id: `shell_${gx}_${gy}`,
            kind,
            x: gx * sz + 10 + Math.round(seededHash(gx, gy) * 20),
            y: gy * sz + 10 + Math.round(seededHash(gy, gx) * 20),
          });
        }
      }
    }

    // 5. Caranguejos Vermelhos Animados caminhando de lado pela areia aberta
    const crabCandidates = [
      { gx: 57, gy: 80 },
      { gx: 61, gy: 83 },
      { gx: 71, gy: 83 },
      { gx: 79, gy: 82 },
      { gx: 86, gy: 81 },
      { gx: 91, gy: 80 },
    ];
    for (const c of crabCandidates) {
      if (isBeachSandTile(c.gx, c.gy) && !isPathTile(c.gx, c.gy)) {
        const h = seededHash(c.gx * 2.3, c.gy * 4.1);
        this.crabs.push({
          id: `crab_${c.gx}_${c.gy}`,
          anchorX: c.gx * sz + 24,
          y: c.gy * sz + 28,
          amplitude: 16 + Math.round(h * 14),
          speed: 0.0022 + h * 0.0012,
          phase: h * Math.PI * 2,
        });
      }
    }

    // 6. Hitboxes dos Marcos Principais (Pórtico da Maratona, Shīsā, Portal Ryūgū-jō, Tartaruga)
    // Pilares do pórtico da maratona em (64, 81) deixando corredor central aberto (y: 79.3..81.8)
    const trackX = this.MARATHON_PORTICO_TILE.x * sz;
    const trackY = this.MARATHON_PORTICO_TILE.y * sz;
    this.colliders.push(
      // Pilar Norte + Shīsā Norte (y ~ 78.6)
      { x: trackX - 18, y: trackY - 122, width: 32, height: 22 },
      // Pilar Sul + Shīsā Sul (y ~ 82.8)
      { x: trackX - 18, y: trackY + 74, width: 32, height: 22 }
    );

    // Pilares de Jade/Coral do Portal de Ryūgū-jō (x ~ 101.2, y ~ 78.3 e 81.9)
    const portalCenterX = (this.RYUGU_PORTAL_TILE.x + 1.2) * sz;
    const portalCenterY = this.RYUGU_PORTAL_TILE.y * sz + 24;
    this.colliders.push(
      { x: portalCenterX - 16, y: portalCenterY - 82, width: 30, height: 22 },
      { x: portalCenterX - 16, y: portalCenterY + 56, width: 30, height: 22 }
    );

    // Escultura Gigante de Tartaruga Marinha (c: 98.8, r: 78.1) na borda norte da plataforma do cais
    const turtleX = 98.8 * sz;
    const turtleY = 78.1 * sz + 20;
    this.colliders.push({
      x: turtleX - 30,
      y: turtleY - 22,
      width: 60,
      height: 24,
    });

    // Tronco central da Baniana Sagrada (Gajumaru) em (80, 77), deixando Hana (80, 78) livre à frente
    const banyanX = this.BANYAN_TREE_TILE.x * sz + 24;
    const banyanSortY = this.BANYAN_TREE_TILE.y * sz + 40;
    this.colliders.push({
      x: banyanX - 18,
      y: banyanSortY - 12,
      width: 36,
      height: 14,
    });

    // Suporte do Grande Tambor Taiko em (90, 77), ao lado de Ren (89, 78)
    const taikoX = this.TAIKO_DRUM_TILE.x * sz + 24;
    const taikoSortY = this.TAIKO_DRUM_TILE.y * sz + 40;
    this.colliders.push({
      x: taikoX - 20,
      y: taikoSortY - 14,
      width: 40,
      height: 14,
    });

    // Base de pedra do Farol Costeiro das Marés em (85, 84), ao lado de Sora (84, 84)
    const lighthouseX = this.LIGHTHOUSE_TILE.x * sz + 24;
    const lighthouseSortY = this.LIGHTHOUSE_TILE.y * sz + 42;
    this.colliders.push({
      x: lighthouseX - 22,
      y: lighthouseSortY - 20,
      width: 44,
      height: 20,
    });
  }

  public getCollisionHitboxes(): CoastalColliderBox[] {
    return this.colliders;
  }

  // =========================================================================
  // CAMADA 1: PISTA DE MARATONA, CAIS DE CORAL, VÓRTICE, POÇAS E CONCHAS
  // =========================================================================

  public renderGroundFeatures(
    ctx: CanvasRenderingContext2D,
    camera: Camera,
    timeMs: number,
    questState?: TropicalCoastQuestVisualState
  ): void {
    const camX = Math.round(camera.x);
    const camY = Math.round(camera.y);
    const sz = this.TILE_SIZE;

    // 1. Pista de Maratona dos Kijimuna (x: 62..78, y: 78..83)
    const trackWorldX = 62 * sz;
    const trackWorldY = 78.5 * sz;
    const trackWorldW = 16 * sz; // 768px
    const trackWorldH = 4 * sz;  // 192px

    if (
      trackWorldX + trackWorldW >= camX - 96 &&
      trackWorldX <= camX + 896 &&
      trackWorldY + trackWorldH >= camY - 96 &&
      trackWorldY <= camY + 546
    ) {
      this.drawMarathonTrackGround(
        ctx,
        trackWorldX - camX,
        trackWorldY - camY,
        trackWorldW,
        trackWorldH,
        timeMs,
        Boolean(questState?.isKaitoComplete)
      );
    }

    // 2. Cais Cerimonial de Coral sobre as Águas Turquesa (x: 93..102.5, y: 78..82.5)
    const pierStartX = 93 * sz;
    const pierStartY = 79 * sz;
    if (
      pierStartX + 10 * sz >= camX - 96 &&
      pierStartX <= camX + 896 &&
      pierStartY + 4 * sz >= camY - 96 &&
      pierStartY <= camY + 546
    ) {
      this.drawCoralPierGround(ctx, camX, camY, timeMs);
    }

    // 3. Poças de Maré, Conchas e Estrelas-do-Mar na areia
    for (let i = 0; i < this.tidePools.length; i++) {
      const tp = this.tidePools[i];
      const rx = Math.round(tp.x - camX);
      const ry = Math.round(tp.y - camY);
      if (rx < -48 || rx > 848 || ry < -48 || ry > 498) continue;
      const spr = this.tidePoolSprites[tp.variant];
      if (spr) {
        ctx.drawImage(spr, rx, ry, spr.width * PIXEL_SCALE, spr.height * PIXEL_SCALE);
      }
    }

    for (let i = 0; i < this.shellsAndStars.length; i++) {
      const sh = this.shellsAndStars[i];
      const rx = Math.round(sh.x - camX);
      const ry = Math.round(sh.y - camY);
      if (rx < -32 || rx > 832 || ry < -32 || ry > 482) continue;
      const spr = this.decalSprites.get(sh.kind);
      if (spr) {
        ctx.drawImage(spr, rx, ry, spr.width * PIXEL_SCALE, spr.height * PIXEL_SCALE);
      }
    }

    // 4. Flores douradas desabrochadas permanentemente após conquista da Costa Tropical
    if (questState?.isBiomeCelebrated) {
      const goldenBloomCoords = [
        [63, 77], [66, 77], [70, 77], [74, 77], [78, 77],
        [63, 83], [68, 83], [73, 83], [79, 83], [83, 82],
        [87, 79], [90, 81], [61, 80], [82, 77],
      ];
      const sway = Math.sin(timeMs * 0.0032) > 0 ? 1 : 0;
      for (let i = 0; i < goldenBloomCoords.length; i++) {
        const fx = Math.round(goldenBloomCoords[i][0] * sz + 18 - camX);
        const fy = Math.round(goldenBloomCoords[i][1] * sz + 22 - camY);
        if (fx < -24 || fx > 824 || fy < -24 || fy > 474) continue;
        const bob = i % 2 === 0 ? sway : 1 - sway;
        // Folhinhas verdes base
        px(ctx, fx - 5, fy + 2, 10, 4, '#15803d');
        px(ctx, fx - 3, fy + 1, 6, 4, '#22c55e');
        // Pétalas douradas pixel-art
        px(ctx, fx - 4 + bob, fy - 4, 8, 6, '#eab308');
        px(ctx, fx - 3 + bob, fy - 5, 6, 6, '#facc15');
        px(ctx, fx - 1 + bob, fy - 3, 2, 2, '#fffbeb');
      }
    }
  }

  private drawMarathonTrackGround(
    ctx: CanvasRenderingContext2D,
    rx: number,
    ry: number,
    w: number,
    h: number,
    timeMs: number,
    isKaitoComplete = false
  ): void {
    const x = Math.round(rx);
    const y = Math.round(ry);

    // Contorno suave de areia compactada pisoteada
    px(ctx, x - 6, y - 6, w + 12, h + 12, 'rgba(180, 120, 62, 0.35)');
    px(ctx, x, y, w, h, '#e2b879');
    px(ctx, x + 6, y + 6, w - 12, h - 12, '#d4a373');

    // Curva oval de retorno no extremo Leste (x ~ 78)
    px(ctx, x + w - 18, y + 12, 26, h - 24, '#d4a373');
    px(ctx, x + w - 12, y + 24, 24, h - 48, '#e2b879');

    // Divisórias brancas de 3 raias de corrida ao longo da reta principal
    const laneStep = Math.floor(h / 3);
    for (let lane = 1; lane <= 2; lane++) {
      const ly = y + lane * laneStep;
      for (let dashX = x + 16; dashX < x + w - 24; dashX += 24) {
        px(ctx, dashX, ly, 12, 3, 'rgba(255, 255, 255, 0.85)');
      }
    }

    // Linha de Partida / Chegada quadriculada em (64, 81) -> offset ~96px do início da pista
    const finishX = x + 96;
    for (let cy = y + 8; cy < y + h - 12; cy += 8) {
      const even = Math.floor((cy - y) / 8) % 2 === 0;
      px(ctx, finishX, cy, 8, 8, even ? '#ffffff' : '#1e293b');
      px(ctx, finishX + 8, cy, 8, 8, even ? '#1e293b' : '#ffffff');
    }

    // Cordas brancas e bandeirolas triangulares tropicais na borda superior e inferior da pista
    px(ctx, x + 8, y + 4, w - 16, 3, '#f8fafc');
    px(ctx, x + 8, y + h - 7, w - 16, 3, '#f8fafc');

    const pennantColors = isKaitoComplete
      ? ['#ff4d6d', '#00f5d4', '#f1c40f', '#ff9f1c']
      : ['#ff4d6d', '#00b4d8', '#f1c40f', '#2ec4b6'];
    const flutter = Math.round(Math.sin(timeMs * (isKaitoComplete ? 0.007 : 0.004)) * 2);
    let idx = 0;
    for (let pxOff = x + 12; pxOff < x + w - 16; pxOff += 30) {
      const col = pennantColors[idx % pennantColors.length];
      const inFirstStretch = pxOff < x + w * 0.56;
      const boost = isKaitoComplete && inFirstStretch;
      // Estaca de madeira
      px(ctx, pxOff - 2, y - 3, 4, 9, '#7f5539');
      px(ctx, pxOff - 2, y + h - 10, 4, 9, '#7f5539');
      // Bandeirola triangular pixel-art acima e abaixo (dobrada e mais viva no primeiro trecho quando Kaito completa)
      px(ctx, pxOff + 4, y + 6 + (idx % 2 === 0 ? flutter : -flutter), boost ? 11 : 9, boost ? 6 : 5, col);
      px(ctx, pxOff + 6, y + (boost ? 12 : 11) + (idx % 2 === 0 ? flutter : -flutter), 5, 3, boost ? '#fef08a' : col);

      px(ctx, pxOff + 4, y + h - 4 + (idx % 2 === 0 ? -flutter : flutter), boost ? 11 : 9, boost ? 6 : 5, col);
      px(ctx, pxOff + 6, y + h + 1 + (idx % 2 === 0 ? -flutter : flutter), 5, 3, boost ? '#fef08a' : col);
      idx++;
    }

    // Reflexo dourado das tochas de bambu ao longo do primeiro trecho da pista após Kaito
    if (isKaitoComplete) {
      const pulse = 0.24 + Math.sin(timeMs * 0.008) * 0.07;
      for (const txTile of [65.5, 67.5, 69.5]) {
        const tx = Math.round(txTile * this.TILE_SIZE - (62 * this.TILE_SIZE - x));
        ctx.fillStyle = `rgba(255, 191, 0, ${pulse.toFixed(2)})`;
        ctx.fillRect(tx - 16, y - 8, 32, 16);
        ctx.fillRect(tx - 16, y + h - 8, 32, 16);
      }
    }
  }

  private drawCoralPierGround(
    ctx: CanvasRenderingContext2D,
    camX: number,
    camY: number,
    timeMs: number
  ): void {
    const sz = this.TILE_SIZE;
    // Passarela saindo da areia (x: 93..98.5, y: 79.1..81.9)
    const walkX = Math.round(93 * sz - camX);
    const walkY = Math.round(79.15 * sz - camY);
    const walkW = Math.round(5.6 * sz);
    const walkH = Math.round(2.7 * sz);

    // Plataforma cerimonial octogonal no mar (x: 98.3..102.4, y: 78.0..82.6)
    const deckX = Math.round(98.3 * sz - camX);
    const deckY = Math.round(78.0 * sz - camY);
    const deckW = Math.round(4.1 * sz);
    const deckH = Math.round(4.6 * sz);

    // Reflexos e espuma turquesa sob os pilares submersos do cais
    const ripple = Math.round(Math.sin(timeMs * 0.0035) * 2);
    px(ctx, walkX - 3, walkY + walkH, walkW + 6, 9, 'rgba(0, 180, 216, 0.45)');
    px(ctx, deckX - 4, deckY + deckH, deckW + 8, 12, 'rgba(72, 202, 228, 0.52)');

    for (let pxOff = walkX + 18; pxOff < deckX + deckW - 12; pxOff += 46) {
      px(ctx, pxOff - 3, walkY + walkH - 2, 10, 14, '#1a936f');
      px(ctx, pxOff - 6 - ripple, walkY + walkH + 9, 16 + ripple * 2, 3, '#90e0ef');
    }

    // Base de jade esmeralda (#2ec4b6) + lajes de coral e madrepérola (#fff3b0 / #f8f9fa)
    px(ctx, walkX, walkY, walkW, walkH, '#1a936f');
    px(ctx, walkX + 4, walkY + 4, walkW - 8, walkH - 8, '#2ec4b6');

    for (let x = walkX + 8; x < walkX + walkW - 8; x += 18) {
      px(ctx, x, walkY + 9, 14, walkH - 18, '#e0fbfc');
      px(ctx, x + 2, walkY + 12, 10, walkH - 24, '#ffffff');
      // Borda rosa coral nos encaixes
      px(ctx, x + 4, walkY + 5, 6, 3, '#ff758f');
      px(ctx, x + 4, walkY + walkH - 8, 6, 3, '#ff758f');
    }

    // Plataforma Octogonal do Portal Ryūgū-jō
    px(ctx, deckX + 10, deckY, deckW - 20, deckH, '#1a936f');
    px(ctx, deckX, deckY + 10, deckW, deckH - 20, '#1a936f');
    px(ctx, deckX + 14, deckY + 5, deckW - 28, deckH - 10, '#2ec4b6');
    px(ctx, deckX + 5, deckY + 14, deckW - 10, deckH - 28, '#2ec4b6');
    px(ctx, deckX + 14, deckY + 14, deckW - 28, deckH - 28, '#e0fbfc');

    // Tapete cerimonial coral-rosa guiando até Otohime (100, 80)
    const carpetY = Math.round(80 * sz + 8 - camY);
    px(ctx, walkX + 6, carpetY, walkW + 58, 32, '#ff758f');
    px(ctx, walkX + 6, carpetY + 4, walkW + 58, 24, '#ff4d6d');
    px(ctx, walkX + 6, carpetY + 6, walkW + 58, 3, '#fff3b0');
    px(ctx, walkX + 6, carpetY + 23, walkW + 58, 3, '#fff3b0');

    // Vórtice Aquático Cintilante sobre o mar logo à direita da entrada do Portal (x: 101.6, y: 80.5)
    const vortexScreenX = Math.round(101.7 * sz - camX);
    const vortexScreenY = Math.round(80.5 * sz - camY);
    this.drawAnimatedWaterVortex(ctx, vortexScreenX, vortexScreenY, timeMs);
  }

  private drawAnimatedWaterVortex(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    timeMs: number
  ): void {
    const pulse = Math.sin(timeMs * 0.005);
    const spin = timeMs * 0.004;

    // Borda externa turquesa brilhante (#00b4d8 / #48cae4)
    ctx.save();
    ctx.fillStyle = '#0077b6';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 34, 24, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#00b4d8';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 27 + pulse * 2, 19 + pulse * 1.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#48cae4';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 19 - pulse * 1.5, 13 - pulse, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fff3b0';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 8, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Gotas e raios espiralados girando em pixel art
    for (let i = 0; i < 8; i++) {
      const angle = spin + (i * Math.PI * 2) / 8;
      const rad = 14 + (i % 2) * 9;
      const sx = Math.round(cx + Math.cos(angle) * rad);
      const sy = Math.round(cy + Math.sin(angle) * (rad * 0.68));
      px(ctx, sx - 2, sy - 1, 5, 3, i % 2 === 0 ? '#ffffff' : '#90e0ef');
    }
    ctx.restore();
  }

  // =========================================================================
  // CAMADA 2: ENTIDADES Y-SORTÁVEIS (COQUEIROS, PÓRTICOS, SHĪSĀ, TARTARUGA, BARCOS, CARANGUEJOS)
  // =========================================================================

  public getYSortableEntities(
    camera: Camera,
    questState?: TropicalCoastQuestVisualState
  ): YSortableEntity[] {
    const camX = Math.round(camera.x);
    const camY = Math.round(camera.y);
    const sz = this.TILE_SIZE;
    const entities: YSortableEntity[] = [];

    // 1. Pilares do Pórtico da Maratona + Estátuas Shīsā (64, 81)
    const trackBaseX = this.MARATHON_PORTICO_TILE.x * sz;
    const trackCenterY = this.MARATHON_PORTICO_TILE.y * sz;

    if (this.driftwoodPillarSprite && this.shisaSprites.length === 2) {
      const pSpr = this.driftwoodPillarSprite;
      const pw = pSpr.width * PIXEL_SCALE;
      const ph = pSpr.height * PIXEL_SCALE;

      // Pilar Norte (y ~ 78.6) + Shīsā Esquerda
      const northSortY = trackCenterY - 96;
      entities.push({
        id: 'marathon_pillar_north',
        x: trackBaseX - pw * 0.5,
        y: northSortY - ph,
        width: pw,
        height: ph,
        sortY: northSortY,
        hitbox: { offsetX: 4, offsetY: ph - 20, width: pw - 8, height: 18 },
        shadowRadiusX: 16,
        render: (ctx) => {
          ctx.drawImage(pSpr, Math.round(trackBaseX - pw * 0.5 - camX), Math.round(northSortY - ph - camY), pw, ph);
        },
      });

      const shisaN = this.shisaSprites[0];
      const sw = shisaN.width * PIXEL_SCALE;
      const sh = shisaN.height * PIXEL_SCALE;
      entities.push({
        id: 'shisa_north',
        x: trackBaseX - 38,
        y: northSortY + 12 - sh,
        width: sw,
        height: sh,
        sortY: northSortY + 12,
        hitbox: { offsetX: 2, offsetY: sh - 16, width: sw - 4, height: 14 },
        shadowRadiusX: 14,
        render: (ctx) => {
          ctx.drawImage(shisaN, Math.round(trackBaseX - 38 - camX), Math.round(northSortY + 12 - sh - camY), sw, sh);
        },
      });

      // Pilar Sul (y ~ 82.8) + Shīsā Direita
      const southSortY = trackCenterY + 96;
      entities.push({
        id: 'marathon_pillar_south',
        x: trackBaseX - pw * 0.5,
        y: southSortY - ph,
        width: pw,
        height: ph,
        sortY: southSortY,
        hitbox: { offsetX: 4, offsetY: ph - 20, width: pw - 8, height: 18 },
        shadowRadiusX: 16,
        render: (ctx) => {
          ctx.drawImage(pSpr, Math.round(trackBaseX - pw * 0.5 - camX), Math.round(southSortY - ph - camY), pw, ph);
        },
      });

      const shisaS = this.shisaSprites[1];
      entities.push({
        id: 'shisa_south',
        x: trackBaseX - 38,
        y: southSortY + 8 - sh,
        width: sw,
        height: sh,
        sortY: southSortY + 8,
        hitbox: { offsetX: 2, offsetY: sh - 16, width: sw - 4, height: 14 },
        shadowRadiusX: 14,
        render: (ctx) => {
          ctx.drawImage(shisaS, Math.round(trackBaseX - 38 - camX), Math.round(southSortY + 8 - sh - camY), sw, sh);
        },
      });
    }

    // 2. Pilares Monumentais do Portal Ryūgū-jō (x ~ 101.2, y ~ 78.6 e 82.0)
    if (this.ryuguPillarSprite) {
      const rSpr = this.ryuguPillarSprite;
      const rw = rSpr.width * PIXEL_SCALE;
      const rh = rSpr.height * PIXEL_SCALE;
      const portalX = Math.round((this.RYUGU_PORTAL_TILE.x + 1.2) * sz);
      const portalCenterY = this.RYUGU_PORTAL_TILE.y * sz + 24;

      const topPillarSortY = portalCenterY - 62;
      entities.push({
        id: 'ryugu_pillar_north',
        x: portalX - rw * 0.5,
        y: topPillarSortY - rh,
        width: rw,
        height: rh,
        sortY: topPillarSortY,
        occludable: true,
        hitbox: { offsetX: 6, offsetY: rh - 22, width: rw - 12, height: 20 },
        shadowRadiusX: 18,
        render: (ctx) => {
          ctx.drawImage(rSpr, Math.round(portalX - rw * 0.5 - camX), Math.round(topPillarSortY - rh - camY), rw, rh);
        },
      });

      const botPillarSortY = portalCenterY + 78;
      entities.push({
        id: 'ryugu_pillar_south',
        x: portalX - rw * 0.5,
        y: botPillarSortY - rh,
        width: rw,
        height: rh,
        sortY: botPillarSortY,
        occludable: true,
        hitbox: { offsetX: 6, offsetY: rh - 22, width: rw - 12, height: 20 },
        shadowRadiusX: 18,
        render: (ctx) => {
          ctx.drawImage(rSpr, Math.round(portalX - rw * 0.5 - camX), Math.round(botPillarSortY - rh - camY), rw, rh);
        },
      });
    }

    // 3. Escultura Gigante da Tartaruga Marinha de Urashima Tarō (x: 98.8, y: 78.1)
    if (this.giantTurtleSprite) {
      const tSpr = this.giantTurtleSprite;
      const tw = tSpr.width * PIXEL_SCALE;
      const th = tSpr.height * PIXEL_SCALE;
      const tx = Math.round(98.8 * sz);
      const tSortY = Math.round(78.1 * sz + 22);
      entities.push({
        id: 'urashima_giant_turtle',
        x: tx - tw * 0.5,
        y: tSortY - th,
        width: tw,
        height: th,
        sortY: tSortY,
        occludable: true,
        hitbox: { offsetX: 12, offsetY: th - 26, width: tw - 24, height: 24 },
        shadowRadiusX: 34,
        render: (ctx) => {
          ctx.drawImage(tSpr, Math.round(tx - tw * 0.5 - camX), Math.round(tSortY - th - camY), tw, th);
        },
      });
    }

    // 4. Troncos Segmentados dos Coqueiros (3 variantes; copas estão na Camada 3 Overhang)
    for (let i = 0; i < this.palmTrees.length; i++) {
      const palm = this.palmTrees[i];
      const trunkSpr = this.palmTrunkSprites[palm.variant];
      if (!trunkSpr) continue;
      const pw = trunkSpr.width * PIXEL_SCALE;
      const ph = trunkSpr.height * PIXEL_SCALE;
      entities.push({
        id: palm.id,
        x: palm.x - pw * 0.5,
        y: palm.sortY - ph,
        width: pw,
        height: ph,
        sortY: palm.sortY,
        hitbox: { offsetX: pw * 0.5 - 9, offsetY: ph - 10, width: 18, height: 10 },
        shadowRadiusX: 18,
        render: (ctx) => {
          ctx.drawImage(
            trunkSpr,
            Math.round(palm.x - pw * 0.5 - camX),
            Math.round(palm.sortY - ph - camY),
            pw,
            ph
          );
        },
      });
    }

    // 5. Hastes de Guarda-sóis de Palha
    if (this.umbrellaPoleSprite) {
      const uSpr = this.umbrellaPoleSprite;
      const uw = uSpr.width * PIXEL_SCALE;
      const uh = uSpr.height * PIXEL_SCALE;
      for (let i = 0; i < this.umbrellas.length; i++) {
        const umb = this.umbrellas[i];
        entities.push({
          id: umb.id,
          x: umb.x - uw * 0.5,
          y: umb.sortY - uh,
          width: uw,
          height: uh,
          sortY: umb.sortY,
          hitbox: { offsetX: uw * 0.5 - 6, offsetY: uh - 8, width: 12, height: 8 },
          shadowRadiusX: 20,
          render: (ctx) => {
            ctx.drawImage(
              uSpr,
              Math.round(umb.x - uw * 0.5 - camX),
              Math.round(umb.sortY - uh - camY),
              uw,
              uh
            );
          },
        });
      }
    }

    // 6. Barcos a Remo Atracados oscilando suavemente na maré
    if (this.mooredBoatSprite) {
      const bSpr = this.mooredBoatSprite;
      const bw = bSpr.width * PIXEL_SCALE;
      const bh = bSpr.height * PIXEL_SCALE;
      for (let i = 0; i < this.mooredBoats.length; i++) {
        const boat = this.mooredBoats[i];
        entities.push({
          id: boat.id,
          x: boat.x - bw * 0.5,
          y: boat.sortY - bh,
          width: bw,
          height: bh,
          sortY: boat.sortY,
          skipContactShadow: true,
          hitbox: { offsetX: 8, offsetY: bh - 20, width: bw - 16, height: 18 },
          render: (ctx, timeMs) => {
            const bobY = Math.round(Math.sin(timeMs * 0.0024 + boat.phase) * 2.5);
            const sx = Math.round(boat.x - bw * 0.5 - camX);
            const sy = Math.round(boat.sortY - bh - camY + bobY);

            // Anel de espuma na água ao redor do casco
            ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
            ctx.fillRect(sx + 6, sy + bh - 4, bw - 12, 3);

            ctx.save();
            if (boat.facing === -1) {
              ctx.translate(sx + bw * 0.5, sy);
              ctx.scale(-1, 1);
              ctx.drawImage(bSpr, -bw * 0.5, 0, bw, bh);
            } else {
              ctx.drawImage(bSpr, sx, sy, bw, bh);
            }
            ctx.restore();
          },
        });
      }
    }

    // 7. Caranguejos Vermelhos Animados caminhando de lado pela areia
    for (let i = 0; i < this.crabs.length; i++) {
      const crab = this.crabs[i];
      entities.push({
        id: crab.id,
        x: crab.anchorX - 18,
        y: crab.y - 16,
        width: 36,
        height: 22,
        sortY: crab.y,
        skipContactShadow: true,
        hitbox: { offsetX: 0, offsetY: 0, width: 0, height: 0 },
        render: (ctx, timeMs) => {
          const offsetX = Math.sin(timeMs * crab.speed + crab.phase) * crab.amplitude;
          const step = Math.floor((timeMs * 0.012 + crab.phase) % 2);
          const rx = Math.round(crab.anchorX + offsetX - camX);
          const ry = Math.round(crab.y - 12 - camY);
          this.drawAnimatedCrab(ctx, rx, ry, step);
        },
      });
    }

    // 8. Tochas de Bambu da Trilha da Maratona (acendem com fogo animado após Missão 19 · Kaito)
    if (this.bambooTorchSprite) {
      const tSpr = this.bambooTorchSprite;
      const tw = tSpr.width * PIXEL_SCALE;
      const th = tSpr.height * PIXEL_SCALE;
      const torchPositions: Array<{ id: string; tx: number; ty: number }> = [
        { id: 'torch_n_1', tx: 65.5, ty: 78.48 },
        { id: 'torch_n_2', tx: 67.5, ty: 78.48 },
        { id: 'torch_n_3', tx: 69.5, ty: 78.48 },
        { id: 'torch_s_1', tx: 65.5, ty: 82.65 },
        { id: 'torch_s_2', tx: 67.5, ty: 82.65 },
        { id: 'torch_s_3', tx: 69.5, ty: 82.65 },
      ];
      for (let i = 0; i < torchPositions.length; i++) {
        const tp = torchPositions[i];
        const worldX = Math.round(tp.tx * sz);
        const sortY = Math.round(tp.ty * sz);
        entities.push({
          id: tp.id,
          x: worldX - tw * 0.5,
          y: sortY - th,
          width: tw,
          height: th,
          sortY,
          hitbox: { offsetX: 0, offsetY: 0, width: 0, height: 0 },
          shadowRadiusX: 8,
          render: (ctx, timeMs) => {
            const rx = Math.round(worldX - tw * 0.5 - camX);
            const ry = Math.round(sortY - th - camY);
            ctx.drawImage(tSpr, rx, ry, tw, th);

            if (questState?.isKaitoComplete) {
              const flicker = Math.floor((timeMs * 0.012 + i * 1.7) % 3);
              const fx = rx + Math.floor(tw * 0.5) - 6;
              const fy = ry - 9 + (flicker === 1 ? -2 : 0);
              // Halo âmbar suave
              ctx.fillStyle = 'rgba(255, 159, 28, 0.35)';
              ctx.fillRect(fx - 4, fy - 4, 20, 20);
              // Chama pixel-art 16-bits
              px(ctx, fx + 1, fy + 2, 10, 10, '#ff5400');
              px(ctx, fx + 3, fy, 6, 9, '#ff9f1c');
              px(ctx, fx + 4, fy + 3, 4, 5, '#fef08a');
            }
          },
        });
      }
    }

    // 9. Tronco e Raízes Aéreas da Baniana Sagrada (Gajumaru) em (80, 77)
    if (this.banyanTrunkSprite) {
      const bSpr = this.banyanTrunkSprite;
      const bw = bSpr.width * PIXEL_SCALE;
      const bh = bSpr.height * PIXEL_SCALE;
      const bx = Math.round(this.BANYAN_TREE_TILE.x * sz + 24);
      const bSortY = Math.round(this.BANYAN_TREE_TILE.y * sz + 40);
      entities.push({
        id: 'sacred_banyan_trunk',
        x: bx - bw * 0.5,
        y: bSortY - bh,
        width: bw,
        height: bh,
        sortY: bSortY,
        occludable: true,
        hitbox: { offsetX: bw * 0.5 - 18, offsetY: bh - 12, width: 36, height: 14 },
        shadowRadiusX: 38,
        render: (ctx, timeMs) => {
          const rx = Math.round(bx - bw * 0.5 - camX);
          const ry = Math.round(bSortY - bh - camY);
          ctx.drawImage(bSpr, rx, ry, bw, bh);

          // Flores de hibisco dourado desabrochando nas raízes após Missão 20 (Hana)
          if (questState?.isHanaComplete) {
            const pulse = Math.sin(timeMs * 0.004) > 0 ? 0 : 1;
            const flowerOffsets = [
              { dx: 18, dy: bh - 26 },
              { dx: 48, dy: bh - 34 },
              { dx: 76, dy: bh - 22 },
              { dx: 30, dy: bh - 48 },
            ];
            for (const f of flowerOffsets) {
              px(ctx, rx + f.dx, ry + f.dy + pulse, 8, 8, '#facc15');
              px(ctx, rx + f.dx + 2, ry + f.dy + 2 + pulse, 4, 4, '#ff4d6d');
              px(ctx, rx + f.dx + 3, ry + f.dy + 3 + pulse, 2, 2, '#fef08a');
            }
          }
        },
      });
    }

    // 10. Grande Tambor Taiko sobre suporte na clareira leste (90, 77) — vibra com ondas sonoras após Missão 21 (Ren)
    if (this.taikoDrumSprite) {
      const tSpr = this.taikoDrumSprite;
      const tw = tSpr.width * PIXEL_SCALE;
      const th = tSpr.height * PIXEL_SCALE;
      const tx = Math.round(this.TAIKO_DRUM_TILE.x * sz + 24);
      const tSortY = Math.round(this.TAIKO_DRUM_TILE.y * sz + 40);
      entities.push({
        id: 'tropical_taiko_drum',
        x: tx - tw * 0.5,
        y: tSortY - th,
        width: tw,
        height: th,
        sortY: tSortY,
        hitbox: { offsetX: tw * 0.5 - 20, offsetY: th - 14, width: 40, height: 14 },
        shadowRadiusX: 24,
        render: (ctx, timeMs) => {
          const isRenDone = Boolean(questState?.isRenComplete);
          const beatPhase = (timeMs * 0.004) % 1;
          const vibY = isRenDone && beatPhase < 0.22 ? -2 : 0;
          const vibX = isRenDone && beatPhase < 0.14 ? (Math.floor(timeMs / 45) % 2 === 0 ? -1 : 1) : 0;
          const rx = Math.round(tx - tw * 0.5 - camX + vibX);
          const ry = Math.round(tSortY - th - camY + vibY);

          // Ondas sonoras concêntricas pixel-art irradiando do tambor quando Ren completa a missão
          if (isRenDone) {
            const cx = rx + Math.floor(tw * 0.5);
            const cy = ry + Math.floor(th * 0.36);
            for (let wave = 0; wave < 2; wave++) {
              const p = (beatPhase + wave * 0.5) % 1;
              const radiusX = Math.round(24 + p * 34);
              const radiusY = Math.round(16 + p * 22);
              const alpha = Math.max(0, 1 - p) * 0.72;
              ctx.save();
              ctx.strokeStyle = wave === 0 ? '#facc15' : '#ff4d6d';
              ctx.globalAlpha = alpha;
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.ellipse(cx, cy, radiusX, radiusY, 0, 0, Math.PI * 2);
              ctx.stroke();
              ctx.restore();
            }
          }

          ctx.drawImage(tSpr, rx, ry, tw, th);
        },
      });
    }

    // 11. Base e Torre Inferior do Farol Costeiro das Marés (85, 84)
    if (this.lighthouseBaseSprite) {
      const lSpr = this.lighthouseBaseSprite;
      const lw = lSpr.width * PIXEL_SCALE;
      const lh = lSpr.height * PIXEL_SCALE;
      const lx = Math.round(this.LIGHTHOUSE_TILE.x * sz + 24);
      const lSortY = Math.round(this.LIGHTHOUSE_TILE.y * sz + 42);
      entities.push({
        id: 'coastal_lighthouse_base',
        x: lx - lw * 0.5,
        y: lSortY - lh,
        width: lw,
        height: lh,
        sortY: lSortY,
        occludable: true,
        hitbox: { offsetX: lw * 0.5 - 22, offsetY: lh - 20, width: 44, height: 20 },
        shadowRadiusX: 28,
        render: (ctx) => {
          const rx = Math.round(lx - lw * 0.5 - camX);
          const ry = Math.round(lSortY - lh - camY);
          ctx.drawImage(lSpr, rx, ry, lw, lh);
        },
      });
    }

    return entities;
  }

  private drawAnimatedCrab(
    ctx: CanvasRenderingContext2D,
    rx: number,
    ry: number,
    step: number
  ): void {
    // Sombra sutil na areia
    px(ctx, rx - 7, ry + 7, 14, 4, 'rgba(15, 23, 42, 0.24)');
    // Carapaça vermelha (#e63946)
    px(ctx, rx - 6, ry + 1, 12, 6, '#b91c1c');
    px(ctx, rx - 5, ry, 10, 5, '#e63946');
    px(ctx, rx - 3, ry + 1, 6, 2, '#ff758f');
    // Olhos pretos elevados
    px(ctx, rx - 4, ry - 2, 2, 2, '#1e293b');
    px(ctx, rx + 2, ry - 2, 2, 2, '#1e293b');
    // Garras erguidas
    const clawBounce = step === 0 ? 0 : -1;
    px(ctx, rx - 9, ry - 2 + clawBounce, 3, 4, '#e63946');
    px(ctx, rx + 6, ry - 2 - clawBounce, 3, 4, '#e63946');
    // Patinhas laterais alternando passo
    px(ctx, rx - 8, ry + 5 + (step === 0 ? 1 : 0), 2, 3, '#991b1b');
    px(ctx, rx - 5, ry + 6 + (step === 1 ? 1 : 0), 2, 3, '#991b1b');
    px(ctx, rx + 3, ry + 6 + (step === 0 ? 1 : 0), 2, 3, '#991b1b');
    px(ctx, rx + 6, ry + 5 + (step === 1 ? 1 : 0), 2, 3, '#991b1b');
  }

  // =========================================================================
  // CAMADA 3: OVERHANGS COM OCLUSÃO INTELIGENTE (α = 0.72)
  // =========================================================================

  public renderOverhangs(
    ctx: CanvasRenderingContext2D,
    camera: Camera,
    playerPos: { x: number; y: number },
    timeMs: number,
    questState?: TropicalCoastQuestVisualState
  ): void {
    const camX = Math.round(camera.x);
    const camY = Math.round(camera.y);
    const sz = this.TILE_SIZE;
    const playerBox = { x: playerPos.x, y: playerPos.y - 6, width: 32, height: 38 };
    const playerSortY = playerPos.y + 32;

    const drawWithOcclusion = (
      worldX: number,
      worldY: number,
      width: number,
      height: number,
      sortY: number,
      drawFn: () => void
    ) => {
      const rx = worldX - camX;
      const ry = worldY - camY;
      if (rx + width < -64 || rx > 864 || ry + height < -64 || ry > 514) return;

      const isOccluding =
        playerSortY < sortY &&
        RenderPipeline.boxesOverlap(playerBox, { x: worldX, y: worldY, width, height });

      if (isOccluding) {
        ctx.save();
        ctx.globalAlpha = 0.72;
        drawFn();
        ctx.restore();
      } else {
        drawFn();
      }
    };

    // 1. Travessa florida do Pórtico de Maratona dos Kijimuna (64, 81)
    if (this.marathonArchOverhangSprite) {
      const spr = this.marathonArchOverhangSprite;
      const w = spr.width * PIXEL_SCALE;
      const h = spr.height * PIXEL_SCALE;
      const archX = this.MARATHON_PORTICO_TILE.x * sz - Math.floor(w * 0.5);
      const archY = this.MARATHON_PORTICO_TILE.y * sz - Math.floor(h * 0.5) - 6;
      const archSortY = this.MARATHON_PORTICO_TILE.y * sz + 96;

      drawWithOcclusion(archX, archY, w, h, archSortY, () => {
        ctx.drawImage(spr, Math.round(archX - camX), Math.round(archY - camY), w, h);
      });
    }

    // 2. Telhado Curvo do Portal Subaquático Ryūgū-jō com Pérolas & Concha Gigante (101.2, 80.5)
    if (this.ryuguRoofOverhangSprite) {
      const spr = this.ryuguRoofOverhangSprite;
      const w = spr.width * PIXEL_SCALE;
      const h = spr.height * PIXEL_SCALE;
      const portalX = Math.round((this.RYUGU_PORTAL_TILE.x + 1.2) * sz - w * 0.5);
      const portalY = Math.round((this.RYUGU_PORTAL_TILE.y + 0.5) * sz - h * 0.5 - 20);
      const portalSortY = (this.RYUGU_PORTAL_TILE.y + 0.5) * sz + 82;

      drawWithOcclusion(portalX, portalY, w, h, portalSortY, () => {
        ctx.drawImage(spr, Math.round(portalX - camX), Math.round(portalY - camY), w, h);
      });
    }

    // 3. Copas Frondosas e Cocos dos Coqueiros balançando na brisa do mar
    for (let i = 0; i < this.palmTrees.length; i++) {
      const palm = this.palmTrees[i];
      const crown = this.palmCrownSprites[palm.variant];
      if (!crown) continue;
      const w = crown.width * PIXEL_SCALE;
      const h = crown.height * PIXEL_SCALE;
      const swayX = Math.round(Math.sin(timeMs * 0.0018 + palm.phase) * 2.5);
      const leanOffsetX = palm.variant === 0 ? -12 : palm.variant === 2 ? 12 : 0;
      const crownX = Math.round(palm.x - w * 0.5 + leanOffsetX + swayX);
      const crownY = Math.round(palm.sortY - 114);

      drawWithOcclusion(crownX, crownY, w, h, palm.sortY, () => {
        ctx.drawImage(crown, crownX - camX, crownY - camY, w, h);
      });
    }

    // 4. Coberturas de Palha dos Guarda-sóis
    for (let i = 0; i < this.umbrellas.length; i++) {
      const umb = this.umbrellas[i];
      const spr = this.umbrellaCanopySprites.get(umb.bandColor);
      if (!spr) continue;
      const w = spr.width * PIXEL_SCALE;
      const h = spr.height * PIXEL_SCALE;
      const ux = Math.round(umb.x - w * 0.5);
      const uy = Math.round(umb.sortY - 56);

      drawWithOcclusion(ux, uy, w, h, umb.sortY, () => {
        ctx.drawImage(spr, ux - camX, uy - camY, w, h);
      });
    }

    // 5. Copa Frondosa da Baniana Sagrada (Gajumaru) — floresce em hibiscos dourados após Missão 20 (Hana)
    const banyanCanopy = questState?.isHanaComplete
      ? this.banyanCanopyBloomedSprite ?? this.banyanCanopySprite
      : this.banyanCanopySprite;
    if (banyanCanopy) {
      const w = banyanCanopy.width * PIXEL_SCALE;
      const h = banyanCanopy.height * PIXEL_SCALE;
      const bx = Math.round(this.BANYAN_TREE_TILE.x * sz + 24);
      const bSortY = Math.round(this.BANYAN_TREE_TILE.y * sz + 40);
      const swayX = Math.round(Math.sin(timeMs * 0.0016) * 1.5);
      const cx = Math.round(bx - w * 0.5 + swayX);
      const cy = Math.round(bSortY - 122);

      drawWithOcclusion(cx, cy, w, h, bSortY, () => {
        ctx.drawImage(banyanCanopy, cx - camX, cy - camY, w, h);
      });
    }

    // 6. Cúpula e Lanterna Superior do Farol Costeiro das Marés (85, 84) — acende em ouro vivo após Missão 22 (Sora)
    const lighthouseTop = questState?.isSoraComplete
      ? this.lighthouseTopLitSprite ?? this.lighthouseTopOffSprite
      : this.lighthouseTopOffSprite;
    if (lighthouseTop) {
      const w = lighthouseTop.width * PIXEL_SCALE;
      const h = lighthouseTop.height * PIXEL_SCALE;
      const lx = Math.round(this.LIGHTHOUSE_TILE.x * sz + 24);
      const lSortY = Math.round(this.LIGHTHOUSE_TILE.y * sz + 42);
      const baseTopY = lSortY - 72; // topo da parte inferior (24px * 3)
      const topX = Math.round(lx - w * 0.5);
      const topY = Math.round(baseTopY - h + 6);

      drawWithOcclusion(topX, topY, w, h, lSortY, () => {
        ctx.drawImage(lighthouseTop, topX - camX, topY - camY, w, h);
        if (questState?.isSoraComplete) {
          const lanternPulse = 0.28 + Math.sin(timeMs * 0.008) * 0.1;
          ctx.fillStyle = `rgba(254, 240, 138, ${lanternPulse.toFixed(2)})`;
          ctx.fillRect(topX - camX + Math.floor(w * 0.5) - 15, topY - camY + 12, 30, 24);
        }
      });
    }
  }

  // =========================================================================
  // CAMADA 4: ATMOSFERA TROPICAL (BRILHOS NA ÁGUA, PÉTALAS DE HIBISCO, BOLHAS)
  // =========================================================================

  private initLayer4Atmosphere(): void {
    const petalColors = ['#ff4d6d', '#ff758f', '#ffccd5'];
    for (let i = 0; i < 20; i++) {
      this.hibiscusPetals.push({
        x: seededHash(i * 4.3, 19) * 820,
        y: seededHash(i * 7.1, 29) * 460,
        vx: -18 - seededHash(i, 7) * 16,
        vy: 14 + seededHash(i, 13) * 14,
        size: i % 3 === 0 ? 3 : 2,
        phase: seededHash(i, 3) * Math.PI * 2,
        color: petalColors[i % petalColors.length],
      });
    }

    const bubbleTints = ['#caf0f8', '#90e0ef', '#ffccd5'];
    for (let i = 0; i < 16; i++) {
      this.bubbles.push({
        x: seededHash(i * 9.7, 5) * 800,
        y: seededHash(i * 5.9, 17) * 450,
        vy: -18 - seededHash(i, 11) * 14,
        radius: ((i % 3) + 2) as 2 | 3 | 4,
        phase: seededHash(i, 23) * Math.PI * 2,
        tint: bubbleTints[i % bubbleTints.length],
      });
    }
  }

  public renderLayer4CoastalAtmosphere(
    ctx: CanvasRenderingContext2D,
    camera: Camera,
    viewportW: number,
    viewportH: number,
    activeBiome: BiomeZone,
    timeMs: number,
    deltaMs: number,
    isWaterTile: (gx: number, gy: number) => boolean,
    questState?: TropicalCoastQuestVisualState
  ): void {
    const inCoastal =
      activeBiome === BiomeZone.BEACH_SUL ||
      activeBiome === BiomeZone.PALACIO_SUBAQUATICO;
    const targetBlend = inCoastal ? 1 : 0;
    const lerpSpeed = Math.min(1, deltaMs / 420);
    this.ambientBlend += (targetBlend - this.ambientBlend) * lerpSpeed;

    if (this.ambientBlend <= 0.01) return;

    const dt = Math.min(0.05, Math.max(0.001, deltaMs / 1000));
    const camX = Math.round(camera.x);
    const camY = Math.round(camera.y);
    const sz = this.TILE_SIZE;

    ctx.save();

    // 1. Tonalidade solar tropical suave (ou luz aquática esmeralda perto de Ryūgū-jō)
    ctx.fillStyle =
      activeBiome === BiomeZone.PALACIO_SUBAQUATICO
        ? `rgba(0, 180, 216, ${0.06 * this.ambientBlend})`
        : `rgba(255, 214, 102, ${0.055 * this.ambientBlend})`;
    ctx.fillRect(0, 0, viewportW, viewportH);

    // 2. Brilhos solares cintilantes sobre tiles de água visíveis na câmera
    const startCol = Math.max(0, Math.floor(camX / sz));
    const endCol = Math.ceil((camX + viewportW) / sz);
    const startRow = Math.max(0, Math.floor(camY / sz));
    const endRow = Math.ceil((camY + viewportH) / sz);

    for (let gy = startRow; gy <= endRow; gy++) {
      for (let gx = startCol; gx <= endCol; gx++) {
        if (!isWaterTile(gx, gy)) continue;
        const h = seededHash(gx * 13.7, gy * 19.3);
        if (h > 0.34) continue;

        const twinkle = Math.sin(timeMs * 0.0042 + h * 40);
        if (twinkle <= 0.45) continue;

        const sx = Math.round(gx * sz + 8 + h * 90 - camX);
        const sy = Math.round(gy * sz + 10 + seededHash(gy, gx) * 26 - camY);
        if (sx < -8 || sx > viewportW + 8 || sy < -8 || sy > viewportH + 8) continue;

        ctx.globalAlpha = (twinkle - 0.45) * 1.3 * this.ambientBlend;
        ctx.fillStyle = h < 0.14 ? '#fff3b0' : '#ffffff';
        ctx.fillRect(sx, sy, 5, 2);
        ctx.fillRect(sx + 2, sy - 1, 1, 4);
      }
    }

    // 3. Pétalas de hibisco (#ff4d6d / #ff758f) flutuando na brisa costeira
    for (let i = 0; i < this.hibiscusPetals.length; i++) {
      const p = this.hibiscusPetals[i];
      p.x += (p.vx + Math.sin(timeMs * 0.002 + p.phase) * 12) * dt;
      p.y += p.vy * dt;

      if (p.x < -12) p.x += viewportW + 24;
      if (p.y > viewportH + 12) {
        p.y = -10;
        p.x = ((p.x % viewportW) + viewportW) % viewportW;
      }

      const rx = Math.round(p.x);
      const ry = Math.round(p.y);
      ctx.globalAlpha = (0.55 + Math.abs(Math.sin(timeMs * 0.005 + p.phase)) * 0.35) * this.ambientBlend;
      ctx.fillStyle = p.color;
      ctx.fillRect(rx, ry, p.size + 1, p.size);
    }

    // 4. Bolhas iridescentes subindo suavemente na brisa marinha e em Ryūgū-jō
    for (let i = 0; i < this.bubbles.length; i++) {
      const b = this.bubbles[i];
      b.y += b.vy * dt;
      b.x += Math.sin(timeMs * 0.0028 + b.phase) * 14 * dt;

      if (b.y < -12) {
        b.y = viewportH + 10;
        b.x = ((b.x + 137) % viewportW + viewportW) % viewportW;
      }

      const rx = Math.round(b.x);
      const ry = Math.round(b.y);
      const d = b.radius * 2;
      ctx.globalAlpha = 0.55 * this.ambientBlend;
      ctx.strokeStyle = b.tint;
      ctx.lineWidth = 1;
      ctx.strokeRect(rx, ry, d, d);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(rx + 1, ry + 1, 2, 1);
    }

    // 5. Pirilampos luminosos ao redor da Baniana Sagrada após Missão 20 (Botânica Hana)
    if (questState?.isHanaComplete) {
      const treeCenterX = this.BANYAN_TREE_TILE.x * sz + 24;
      const treeCenterY = this.BANYAN_TREE_TILE.y * sz + 4;
      for (let i = 0; i < 14; i++) {
        const angle = timeMs * 0.0012 * (i % 2 === 0 ? 1 : -0.8) + i * 0.9;
        const radX = 28 + (i % 4) * 18;
        const radY = 18 + (i % 3) * 14;
        const wx = treeCenterX + Math.cos(angle) * radX;
        const wy = treeCenterY + Math.sin(angle * 1.3) * radY;
        const sx = Math.round(wx - camX);
        const sy = Math.round(wy - camY);
        if (sx < -12 || sx > viewportW + 12 || sy < -12 || sy > viewportH + 12) continue;

        const glow = 0.45 + Math.abs(Math.sin(timeMs * 0.005 + i * 1.4)) * 0.55;
        ctx.globalAlpha = glow * this.ambientBlend;
        ctx.fillStyle = i % 2 === 0 ? '#fef08a' : '#bef264';
        ctx.fillRect(sx - 2, sy - 2, 5, 5);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(sx, sy, 2, 2);
      }
    }

    // 6. Notas e centelhas douradas de ritmo ao redor do Grande Tambor Taiko após Missão 21 (Ren)
    if (questState?.isRenComplete) {
      const drumCenterX = this.TAIKO_DRUM_TILE.x * sz + 24;
      const drumCenterY = this.TAIKO_DRUM_TILE.y * sz + 14;
      for (let i = 0; i < 8; i++) {
        const cycle = (timeMs * 0.0011 + i * 0.125) % 1;
        const bx = drumCenterX + Math.sin(cycle * Math.PI * 2 + i) * (20 + i * 3);
        const by = drumCenterY - cycle * 38;
        const sx = Math.round(bx - camX);
        const sy = Math.round(by - camY);
        if (sx < -10 || sx > viewportW + 10 || sy < -10 || sy > viewportH + 10) continue;

        ctx.globalAlpha = (1 - cycle) * 0.85 * this.ambientBlend;
        ctx.fillStyle = i % 2 === 0 ? '#facc15' : '#ff4d6d';
        ctx.fillRect(sx, sy, 4, 4);
        ctx.fillRect(sx + 3, sy - 3, 2, 5);
      }
    }

    // 7. Feixe de luz dourado giratório varrendo a costa sul e o oceano após Missão 22 (Faroleiro Sora)
    if (questState?.isSoraComplete) {
      const lanternWorldX = this.LIGHTHOUSE_TILE.x * sz + 24;
      const lanternWorldY = this.LIGHTHOUSE_TILE.y * sz + 42 - 118;
      const originX = Math.round(lanternWorldX - camX);
      const originY = Math.round(lanternWorldY - camY);

      if (originX > -340 && originX < viewportW + 340 && originY > -340 && originY < viewportH + 340) {
        const beamAngle = Math.sin(timeMs * 0.0011) * 0.85 + Math.PI * 0.5;
        const beamLength = 340;
        const halfSpread = 0.24;

        ctx.save();
        const grad = ctx.createRadialGradient(originX, originY, 8, originX, originY, beamLength);
        grad.addColorStop(0, `rgba(254, 240, 138, ${0.46 * this.ambientBlend})`);
        grad.addColorStop(0.55, `rgba(250, 204, 21, ${0.22 * this.ambientBlend})`);
        grad.addColorStop(1, 'rgba(250, 204, 21, 0)');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(originX, originY);
        ctx.lineTo(
          originX + Math.cos(beamAngle - halfSpread) * beamLength,
          originY + Math.sin(beamAngle - halfSpread) * beamLength
        );
        ctx.lineTo(
          originX + Math.cos(beamAngle + halfSpread) * beamLength,
          originY + Math.sin(beamAngle + halfSpread) * beamLength
        );
        ctx.closePath();
        ctx.fill();

        // Núcleo brilhante da lanterna
        ctx.globalAlpha = 0.9 * this.ambientBlend;
        ctx.fillStyle = '#fef9c3';
        ctx.fillRect(originX - 5, originY - 5, 10, 10);
        ctx.restore();
      }
    }

    ctx.restore();
  }

  // =========================================================================
  // BUILDERS DE SPRITES OFFSCREEN PIXEL-ART 16-BITS
  // =========================================================================

  private buildAllSpriteCaches(): void {
    if (typeof document === 'undefined') return;

    this.palmTrunkSprites = [
      this.buildPalmTrunkSprite(0),
      this.buildPalmTrunkSprite(1),
      this.buildPalmTrunkSprite(2),
    ];
    this.palmCrownSprites = [
      this.buildPalmCrownSprite(0),
      this.buildPalmCrownSprite(1),
      this.buildPalmCrownSprite(2),
    ];

    this.driftwoodPillarSprite = this.buildDriftwoodPillarSprite();
    this.marathonArchOverhangSprite = this.buildMarathonArchOverhangSprite();
    this.bambooTorchSprite = this.buildBambooTorchSprite();
    this.banyanTrunkSprite = this.buildBanyanTrunkSprite();
    this.banyanCanopySprite = this.buildBanyanCanopySprite(false);
    this.banyanCanopyBloomedSprite = this.buildBanyanCanopySprite(true);
    this.taikoDrumSprite = this.buildTaikoDrumSprite();
    this.lighthouseBaseSprite = this.buildLighthouseBaseSprite();
    this.lighthouseTopOffSprite = this.buildLighthouseTopSprite(false);
    this.lighthouseTopLitSprite = this.buildLighthouseTopSprite(true);
    this.shisaSprites = [this.buildShisaSprite(false), this.buildShisaSprite(true)];

    this.ryuguPillarSprite = this.buildRyuguPillarSprite();
    this.ryuguRoofOverhangSprite = this.buildRyuguRoofOverhangSprite();
    this.giantTurtleSprite = this.buildGiantTurtleSprite();

    this.umbrellaPoleSprite = this.buildUmbrellaPoleSprite();
    for (const band of ['#ff4d6d', '#00b4d8', '#f1c40f']) {
      this.umbrellaCanopySprites.set(band, this.buildUmbrellaCanopySprite(band));
    }

    this.mooredBoatSprite = this.buildMooredBoatSprite();
    this.tidePoolSprites = [this.buildTidePoolSprite(0), this.buildTidePoolSprite(1)];

    this.decalSprites.set('conch', this.buildShellSprite('conch'));
    this.decalSprites.set('scallop', this.buildShellSprite('scallop'));
    this.decalSprites.set('star_coral', this.buildStarfishSprite('#ff4d6d', '#ffccd5'));
    this.decalSprites.set('star_gold', this.buildStarfishSprite('#ff9f1c', '#fff3b0'));
    this.decalSprites.set('star_violet', this.buildStarfishSprite('#9d4edd', '#e0aaff'));
  }

  private buildPalmTrunkSprite(variant: 0 | 1 | 2): HTMLCanvasElement {
    const W = 20;
    const H = 36;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Base enraizada na areia
    px(ctx, 6, H - 4, 8, 4, '#5d4037');
    px(ctx, 7, H - 5, 6, 3, '#8d5524');

    const leanDir = variant === 0 ? -1 : variant === 2 ? 1 : 0;
    for (let y = 4; y < H - 3; y++) {
      const t = 1 - y / H;
      const offset = Math.round(leanDir * t * t * 4.5);
      const ring = y % 4 === 0;
      px(ctx, 8 + offset, y, 4, 1, ring ? '#5d4037' : '#8d5524');
      px(ctx, 9 + offset, y, 2, 1, ring ? '#7f5539' : '#b07d4f');
    }

    return canvas;
  }

  private buildPalmCrownSprite(variant: 0 | 1 | 2): HTMLCanvasElement {
    const W = 32;
    const H = 22;
    const { canvas, ctx } = createPixelBuffer(W, H);
    const cx = 16;
    const cy = 9;

    // Cocos agrupados abaixo do núcleo das palmas
    px(ctx, cx - 4, cy + 1, 3, 3, '#4e342e');
    px(ctx, cx + 1, cy + 1, 3, 3, '#5d4037');
    px(ctx, cx - 1, cy + 3, 3, 3, '#6d4c41');
    px(ctx, cx - 3, cy + 1, 1, 1, '#a67c52');

    // Folhas arqueadas em 6 direções tropicais
    const spanMod = variant === 1 ? 1 : 0;
    // Topo esquerda e direita
    px(ctx, 3 - spanMod, 3, 12, 3, '#2d9c3c');
    px(ctx, 5 - spanMod, 2, 9, 2, '#52b788');
    px(ctx, 17, 3, 12 + spanMod, 3, '#2d9c3c');
    px(ctx, 18, 2, 9 + spanMod, 2, '#52b788');

    // Abas médias arqueando para baixo
    px(ctx, 1, 7, 13, 3, '#1b7a2b');
    px(ctx, 3, 6, 10, 2, '#38b000');
    px(ctx, 1, 10, 4, 4, '#1b7a2b');

    px(ctx, 18, 7, 13, 3, '#1b7a2b');
    px(ctx, 19, 6, 10, 2, '#38b000');
    px(ctx, 27, 10, 4, 4, '#1b7a2b');

    // Folhas centrais elevadas
    px(ctx, cx - 6, 1, 12, 4, '#38b000');
    px(ctx, cx - 4, 0, 8, 3, '#70e000');
    px(ctx, cx - 3, cy + 1, 6, 4, '#2d9c3c');

    return canvas;
  }

  private buildDriftwoodPillarSprite(): HTMLCanvasElement {
    const W = 12;
    const H = 22;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Base em pedra coral clara
    px(ctx, 1, H - 5, 10, 5, '#64748b');
    px(ctx, 2, H - 4, 8, 3, '#cbd5e1');

    // Tronco à deriva clareado pelo sol marinho
    px(ctx, 3, 2, 6, H - 6, '#7f5539');
    px(ctx, 4, 2, 4, H - 6, '#a68a64');
    px(ctx, 5, 3, 2, H - 8, '#d4c0a1');

    // Enfeite de hibisco (#ff4d6d) amarrado ao pilar
    px(ctx, 2, 6, 3, 3, '#2d9c3c');
    px(ctx, 6, 5, 4, 4, '#ff4d6d');
    px(ctx, 7, 6, 2, 2, '#fff3b0');

    return canvas;
  }

  /**
   * Travessa superior do pórtico da maratona em madeira à deriva + hibiscos + folhas de palmeira (18x56 px internos).
   */
  private buildMarathonArchOverhangSprite(): HTMLCanvasElement {
    const W = 18;
    const H = 56;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Viga principal em madeira à deriva cruzando os dois pilares
    px(ctx, 5, 2, 8, H - 4, '#7f5539');
    px(ctx, 6, 3, 6, H - 6, '#a68a64');
    px(ctx, 7, 4, 3, H - 8, '#d4c0a1');

    // Folhas de palmeira decorativas nas pontas
    px(ctx, 2, 1, 14, 7, '#1b7a2b');
    px(ctx, 4, 2, 10, 4, '#38b000');
    px(ctx, 2, H - 8, 14, 7, '#1b7a2b');
    px(ctx, 4, H - 6, 10, 4, '#38b000');

    // Guirlandas de flores de hibisco (#ff4d6d) e estames dourados (#f1c40f)
    for (const fy of [12, 24, 34, 42]) {
      px(ctx, 4, fy, 5, 5, '#ff4d6d');
      px(ctx, 5, fy + 1, 3, 3, '#ff758f');
      px(ctx, 6, fy + 2, 1, 1, '#f1c40f');

      px(ctx, 10, fy + 2, 4, 4, '#ff4d6d');
      px(ctx, 11, fy + 3, 2, 2, '#fff3b0');
    }

    // Flâmula central KIJIMUNA
    px(ctx, 3, 20, 12, 16, '#f1c40f');
    px(ctx, 4, 21, 10, 14, '#ff4d6d');
    px(ctx, 6, 24, 6, 8, '#fff3b0');

    return canvas;
  }

  /**
   * Estátua guardiã de Okinawa Shīsā em terracota (#d97742) (12x14 px internos).
   */
  private buildShisaSprite(mirror: boolean): HTMLCanvasElement {
    const W = 12;
    const H = 14;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Pedestal de calcário okinawano
    px(ctx, 1, 10, 10, 4, '#94a3b8');
    px(ctx, 2, 10, 8, 2, '#e2e8f0');

    // Corpo e juba encaracolada de terracota (#d97742)
    px(ctx, 2, 4, 8, 6, '#b85d2e');
    px(ctx, 3, 3, 6, 6, '#d97742');
    px(ctx, 4, 2, 4, 3, '#f39c6b');

    // Orelhas, focinho largo e olhos brilhantes de madrepérola
    const faceX = mirror ? 3 : 4;
    px(ctx, 2, 2, 2, 2, '#b85d2e');
    px(ctx, 8, 2, 2, 2, '#b85d2e');
    px(ctx, faceX, 5, 2, 2, '#fff8e7');
    px(ctx, faceX + 3, 5, 2, 2, '#fff8e7');
    px(ctx, faceX + 1, 8, 3, 2, '#7c2d12'); // boca guardiã

    return canvas;
  }

  /**
   * Pilar monumental de Jade Esmeralda (#2ec4b6) & Coral Rosa (#ff758f) do Portal Ryūgū-jō (14x30 px internos).
   */
  private buildRyuguPillarSprite(): HTMLCanvasElement {
    const W = 14;
    const H = 30;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Plinto de madrepérola e coral
    px(ctx, 1, H - 6, 12, 6, '#0f766e');
    px(ctx, 2, H - 5, 10, 4, '#2ec4b6');
    px(ctx, 3, H - 4, 8, 2, '#fff3b0');

    // Coluna em jade esmeralda (#2ec4b6)
    px(ctx, 4, 2, 6, H - 7, '#0f766e');
    px(ctx, 5, 2, 4, H - 7, '#2ec4b6');
    px(ctx, 6, 3, 2, H - 9, '#90e0ef');

    // Ramos de coral rosa (#ff758f) abraçando a coluna e pérola luminosa (#fff3b0)
    px(ctx, 2, 8, 4, 5, '#ff758f');
    px(ctx, 8, 14, 4, 5, '#ff758f');
    px(ctx, 1, 9, 2, 3, '#ff4d6d');
    px(ctx, 11, 15, 2, 3, '#ff4d6d');
    px(ctx, 5, 5, 4, 3, '#fff3b0');

    return canvas;
  }

  /**
   * Telhado curvo ornamentado de Ryūgū-jō com pérolas (#fff3b0) e concha gigante (24x60 px internos).
   */
  private buildRyuguRoofOverhangSprite(): HTMLCanvasElement {
    const W = 24;
    const H = 60;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Telhado pagode duplo curvado em jade esmeralda (#2ec4b6) e azul marinho profundo
    px(ctx, 4, 3, 16, H - 6, '#0f766e');
    px(ctx, 6, 5, 12, H - 10, '#2ec4b6');
    px(ctx, 9, 7, 6, H - 14, '#48cae4');

    // Pontas arrebitadas estilo Palácio do Dragão nas extremidades Norte e Sul
    px(ctx, 1, 0, 10, 5, '#ff758f');
    px(ctx, 3, 1, 6, 3, '#fff3b0');
    px(ctx, 1, H - 5, 10, 5, '#ff758f');
    px(ctx, 3, H - 4, 6, 3, '#fff3b0');

    // Fileiras verticais de pérolas brilhantes (#fff3b0) e incrustações de coral rosa (#ff758f)
    for (let y = 8; y < H - 8; y += 6) {
      px(ctx, 5, y, 2, 2, '#fff3b0');
      px(ctx, 16, y, 2, 2, '#ff758f');
    }

    // Concha gigante de madrepérola no ápice central do portal
    px(ctx, 3, 21, 16, 18, '#ff758f');
    px(ctx, 5, 22, 12, 16, '#ffccd5');
    px(ctx, 7, 24, 8, 12, '#fff3b0');
    px(ctx, 9, 27, 4, 6, '#ffffff');

    return canvas;
  }

  /**
   * Escultura Gigante da Tartaruga Marinha de Urashima Tarō (28x24 px internos -> 84x72 px).
   */
  private buildGiantTurtleSprite(): HTMLCanvasElement {
    const W = 28;
    const H = 24;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Pedestal de recife coralino e pérolas
    px(ctx, 3, 18, 22, 5, '#0f766e');
    px(ctx, 5, 17, 18, 4, '#ff758f');
    px(ctx, 7, 17, 14, 2, '#fff3b0');

    // Nadadeiras dianteiras e traseiras esculpidas em jade claro
    px(ctx, 2, 13, 6, 4, '#1a936f');
    px(ctx, 19, 13, 7, 4, '#1a936f');
    px(ctx, 3, 14, 4, 2, '#48cae4');
    px(ctx, 20, 14, 5, 2, '#48cae4');

    // Cabeça voltada para o cais com expressão nobre e coroa de pérola
    px(ctx, 20, 8, 7, 6, '#2ec4b6');
    px(ctx, 21, 9, 5, 4, '#48cae4');
    px(ctx, 24, 10, 2, 2, '#1e293b'); // olho
    px(ctx, 22, 7, 3, 2, '#fff3b0'); // joia

    // Grande casco abobadado hexagonal em jade e dourado
    px(ctx, 5, 7, 16, 10, '#0f766e');
    px(ctx, 7, 4, 12, 11, '#2ec4b6');
    px(ctx, 9, 5, 8, 8, '#1a936f');
    // Placas hexagonais ornamentais
    px(ctx, 10, 6, 3, 3, '#fff3b0');
    px(ctx, 14, 6, 3, 3, '#ff758f');
    px(ctx, 11, 10, 5, 3, '#48cae4');

    return canvas;
  }

  private buildUmbrellaPoleSprite(): HTMLCanvasElement {
    const W = 8;
    const H = 20;
    const { canvas, ctx } = createPixelBuffer(W, H);
    // Esteira listrada na base + haste de bambu
    px(ctx, 0, H - 5, 8, 5, '#e0fbfc');
    px(ctx, 1, H - 4, 6, 3, '#48cae4');
    px(ctx, 3, 2, 2, H - 5, '#a68a64');
    return canvas;
  }

  private buildUmbrellaCanopySprite(bandColor: string): HTMLCanvasElement {
    const W = 18;
    const H = 12;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Cobertura cônica de palha trançada (#e9c46a, #d4a373)
    px(ctx, 7, 1, 4, 2, '#a68a64');
    px(ctx, 4, 3, 10, 3, '#e9c46a');
    px(ctx, 2, 6, 14, 3, '#d4a373');
    px(ctx, 1, 9, 16, 2, '#a68a64');
    // Faixa colorida tropical na borda
    px(ctx, 2, 8, 14, 2, bandColor);

    return canvas;
  }

  private buildMooredBoatSprite(): HTMLCanvasElement {
    const W = 22;
    const H = 14;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Casco externo e sombra
    px(ctx, 2, 6, 18, 6, '#5d4037');
    px(ctx, 1, 5, 20, 5, '#8d5524');
    px(ctx, 3, 4, 16, 4, '#b07d4f');
    // Bancos internos e remos
    px(ctx, 6, 5, 2, 4, '#5d4037');
    px(ctx, 13, 5, 2, 4, '#5d4037');
    px(ctx, 5, 2, 11, 2, '#e2b879'); // remo pousado
    // Proa pintada de turquesa/coral
    px(ctx, 18, 5, 3, 3, '#2ec4b6');

    return canvas;
  }

  private buildTidePoolSprite(variant: 0 | 1): HTMLCanvasElement {
    const W = 14;
    const H = 10;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Areia úmida ao redor
    px(ctx, 1, 2, 12, 6, 'rgba(166, 124, 82, 0.55)');
    // Poça cristalina (#00b4d8 / #48cae4)
    px(ctx, 3, 3, 8, 4, '#00b4d8');
    px(ctx, 4, 4, 6, 2, '#48cae4');
    px(ctx, 5, 4, 2, 1, '#fff8e7');
    if (variant === 1) {
      px(ctx, 9, 5, 2, 2, '#ff758f'); // anêmona/estrela pequena dentro da poça
    }

    return canvas;
  }

  private buildShellSprite(kind: 'conch' | 'scallop'): HTMLCanvasElement {
    const W = 6;
    const H = 6;
    const { canvas, ctx } = createPixelBuffer(W, H);

    if (kind === 'conch') {
      px(ctx, 1, 2, 4, 3, '#ffccd5');
      px(ctx, 2, 1, 3, 3, '#fff3b0');
      px(ctx, 3, 2, 2, 2, '#ff758f');
    } else {
      px(ctx, 1, 2, 4, 3, '#e2e8f0');
      px(ctx, 2, 1, 2, 4, '#fff8e7');
      px(ctx, 2, 4, 2, 1, '#f4a261');
    }
    return canvas;
  }

  private buildStarfishSprite(mainColor: string, centerColor: string): HTMLCanvasElement {
    const W = 7;
    const H = 7;
    const { canvas, ctx } = createPixelBuffer(W, H);

    px(ctx, 3, 0, 1, 6, mainColor);
    px(ctx, 0, 2, 7, 1, mainColor);
    px(ctx, 1, 4, 2, 2, mainColor);
    px(ctx, 4, 4, 2, 2, mainColor);
    px(ctx, 2, 2, 3, 2, mainColor);
    px(ctx, 3, 2, 1, 1, centerColor);

    return canvas;
  }

  /**
   * Tocha de bambu para a Trilha da Maratona (8x16 px internos -> 24x48 px).
   */
  private buildBambooTorchSprite(): HTMLCanvasElement {
    const W = 8;
    const H = 16;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Base enterrada na areia
    px(ctx, 2, H - 3, 4, 3, '#5c3a21');
    // Haste de bambu verde-dourado com nós
    px(ctx, 3, 4, 2, H - 6, '#65a30d');
    px(ctx, 3, 8, 2, 1, '#365314');
    px(ctx, 3, 12, 2, 1, '#365314');
    // Cesto superior trançado
    px(ctx, 1, 1, 6, 4, '#451a03');
    px(ctx, 2, 2, 4, 2, '#92400e');
    px(ctx, 2, 1, 4, 1, '#d97706');

    return canvas;
  }

  /**
   * Tronco retorcido com raízes aéreas da Baniana Sagrada (Gajumaru) (36x28 px internos -> 108x84 px).
   */
  private buildBanyanTrunkSprite(): HTMLCanvasElement {
    const W = 36;
    const H = 28;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Raízes espalmadas na terra
    px(ctx, 4, H - 5, 28, 5, '#451a03');
    px(ctx, 6, H - 6, 24, 4, '#78350f');
    px(ctx, 8, H - 4, 6, 3, '#92400e');
    px(ctx, 22, H - 4, 6, 3, '#92400e');

    // Tronco principal largo e antigo
    px(ctx, 12, 4, 12, H - 7, '#5c3a21');
    px(ctx, 14, 5, 8, H - 9, '#7f5539');
    px(ctx, 16, 6, 4, H - 11, '#a68a64');

    // Raízes aéreas penduradas dos lados do Gajumaru
    px(ctx, 7, 6, 3, 19, '#5c3a21');
    px(ctx, 8, 7, 1, 17, '#92400e');
    px(ctx, 26, 6, 3, 19, '#5c3a21');
    px(ctx, 27, 7, 1, 17, '#92400e');
    px(ctx, 10, 10, 2, 14, '#7f5539');
    px(ctx, 24, 10, 2, 14, '#7f5539');

    // Ramos de musgo no tronco
    px(ctx, 13, 12, 4, 3, '#15803d');
    px(ctx, 20, 16, 3, 3, '#22c55e');

    return canvas;
  }

  /**
   * Copa frondosa da Baniana Sagrada (Gajumaru) (48x28 px internos -> 144x84 px).
   * Quando bloomed=true, florescem hibiscos dourados luminosos por toda a folhagem.
   */
  private buildBanyanCanopySprite(bloomed: boolean): HTMLCanvasElement {
    const W = 48;
    const H = 28;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Sombra escura profunda na base da copa
    px(ctx, 4, 10, 40, 14, '#14532d');
    px(ctx, 2, 13, 44, 10, '#14532d');

    // Massa principal de folhas tropicais em camadas
    px(ctx, 6, 5, 36, 16, '#15803d');
    px(ctx, 10, 2, 28, 16, '#16a34a');
    px(ctx, 4, 11, 16, 10, '#16a34a');
    px(ctx, 28, 11, 16, 10, '#16a34a');

    // Destaques iluminados pelo sol
    px(ctx, 12, 3, 10, 6, '#22c55e');
    px(ctx, 24, 4, 12, 6, '#4ade80');
    px(ctx, 7, 11, 10, 5, '#4ade80');
    px(ctx, 31, 10, 10, 5, '#22c55e');
    px(ctx, 17, 8, 14, 6, '#86efac');

    if (bloomed) {
      const blossoms = [
        { x: 10, y: 12 },
        { x: 16, y: 5 },
        { x: 24, y: 9 },
        { x: 31, y: 5 },
        { x: 37, y: 13 },
        { x: 20, y: 15 },
        { x: 29, y: 16 },
      ];
      for (const b of blossoms) {
        px(ctx, b.x, b.y, 4, 4, '#facc15');
        px(ctx, b.x + 1, b.y + 1, 2, 2, '#ff4d6d');
        px(ctx, b.x, b.y, 1, 1, '#fef08a');
      }
    }

    return canvas;
  }

  /**
   * Grande Tambor Taiko sobre cavalete de madeira escura com baquetas bachi (20x20 px internos -> 60x60 px).
   */
  private buildTaikoDrumSprite(): HTMLCanvasElement {
    const W = 20;
    const H = 20;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Suporte cruzado em madeira escura (#451a03 / #5c3a21)
    px(ctx, 3, 14, 3, 6, '#451a03');
    px(ctx, 14, 14, 3, 6, '#451a03');
    px(ctx, 4, 13, 12, 3, '#5c3a21');
    px(ctx, 6, 16, 8, 2, '#78350f');

    // Corpo cilíndrico lacado a vermelho-escuro e ouro
    px(ctx, 3, 4, 14, 10, '#7f1d1d');
    px(ctx, 2, 5, 16, 8, '#b91c1c');
    px(ctx, 3, 3, 14, 2, '#5c3a21');

    // Pele circular esticada do tambor (#f4e285 / #fef3c7) e rebites dourados
    px(ctx, 5, 4, 10, 9, '#d97706');
    px(ctx, 6, 5, 8, 7, '#f4e285');
    px(ctx, 7, 6, 6, 5, '#fef3c7');
    // Símbolo Mitsudomoe estilizado em carmesim no centro
    px(ctx, 9, 7, 2, 2, '#e63946');
    px(ctx, 8, 9, 2, 1, '#e63946');
    px(ctx, 10, 9, 2, 1, '#e63946');

    // Rebites (byo) na borda da pele
    px(ctx, 5, 5, 1, 1, '#fde047');
    px(ctx, 14, 5, 1, 1, '#fde047');
    px(ctx, 5, 11, 1, 1, '#fde047');
    px(ctx, 14, 11, 1, 1, '#fde047');

    // Par de baquetas de madeira (bachi) apoiadas no topo
    px(ctx, 4, 1, 5, 2, '#fde68a');
    px(ctx, 11, 1, 5, 2, '#fde68a');

    return canvas;
  }

  /**
   * Base de pedra costeira e torre inferior listrada do Farol Costeiro das Marés (22x24 px internos -> 66x72 px).
   */
  private buildLighthouseBaseSprite(): HTMLCanvasElement {
    const W = 22;
    const H = 24;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Pedestal rochoso na beira-mar
    px(ctx, 2, H - 5, 18, 5, '#475569');
    px(ctx, 3, H - 6, 16, 4, '#64748b');
    px(ctx, 5, H - 6, 12, 2, '#94a3b8');

    // Corpo inferior da torre em faixas brancas e coral/carmesim
    px(ctx, 5, 11, 12, 8, '#f8fafc');
    px(ctx, 6, 11, 10, 8, '#e2e8f0');
    px(ctx, 5, 13, 12, 4, '#dc2626');
    px(ctx, 6, 13, 10, 4, '#ef4444');

    // Faixa superior branca + entrada com porta de madeira naval
    px(ctx, 6, 0, 10, 11, '#f8fafc');
    px(ctx, 7, 0, 8, 11, '#ffffff');
    px(ctx, 6, 3, 10, 4, '#dc2626');
    px(ctx, 9, H - 10, 4, 5, '#5c3a21');
    px(ctx, 10, H - 9, 2, 4, '#92400e');
    // Janela vigia redonda azul-marinho
    px(ctx, 10, 8, 2, 2, '#0284c7');

    return canvas;
  }

  /**
   * Topo, galeria e lanterna do Farol Costeiro (20x20 px internos -> 60x60 px).
   * Quando lit=true, a lanterna brilha em ouro vivo (#fef08a / #facc15).
   */
  private buildLighthouseTopSprite(lit: boolean): HTMLCanvasElement {
    const W = 20;
    const H = 20;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Trecho superior da torre abaixo da varanda
    px(ctx, 6, 14, 8, 6, '#f8fafc');
    px(ctx, 7, 14, 6, 6, '#e2e8f0');
    px(ctx, 6, 16, 8, 3, '#dc2626');

    // Galeria / varanda de vigia com gradil escuro
    px(ctx, 3, 12, 14, 3, '#1e293b');
    px(ctx, 4, 13, 12, 1, '#64748b');
    px(ctx, 4, 10, 1, 2, '#334155');
    px(ctx, 15, 10, 1, 2, '#334155');

    // Sala da lanterna (vidros)
    px(ctx, 5, 5, 10, 7, '#0f172a');
    px(ctx, 6, 6, 8, 5, lit ? '#fef08a' : '#38bdf8');
    if (lit) {
      px(ctx, 8, 7, 4, 3, '#ffffff');
      px(ctx, 7, 6, 6, 1, '#facc15');
    } else {
      px(ctx, 7, 7, 2, 3, '#7dd3fc');
    }

    // Cúpula cônica vermelha e para-raios dourado
    px(ctx, 4, 4, 12, 2, '#991b1b');
    px(ctx, 6, 2, 8, 2, '#dc2626');
    px(ctx, 8, 1, 4, 1, '#ef4444');
    px(ctx, 9, 0, 2, 1, '#facc15');

    return canvas;
  }
}
