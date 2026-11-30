/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BiomeZone, Camera } from './types';
import { EntityHitbox, RenderPipeline, YSortableEntity } from './renderPipeline';

export interface LavaColliderBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface LavaLandmarkCompletionState {
  isBlacksmithComplete?: boolean;
  isRugbyCoachComplete?: boolean;
  isAlchemistComplete?: boolean;
}

export interface LavaPropPlacement {
  id: string;
  kind: 'charred_tree' | 'sulfur_crystal' | 'basalt_spire';
  variant: 0 | 1;
  x: number;
  sortY: number;
  phase: number;
}

export interface LavaGeyserPlacement {
  id: string;
  x: number;
  y: number;
  sortY: number;
  radius: number;
  phase: number;
}

export interface OniTotemPlacement {
  id: string;
  variant: 'red' | 'blue';
  x: number;
  sortY: number;
  phase: number;
}

export interface ObsidianBridgeSpec {
  id: string;
  orientation: 'vertical' | 'horizontal';
  x: number;
  y: number;
  width: number;
  height: number;
}

interface EmberParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: 2 | 3;
  kind: 'ember' | 'ash';
  phase: number;
  color: string;
}

const PIXEL_SCALE = 3; // 16px internos = 48px no mundo
let cachedLavaTotemHalo: HTMLCanvasElement | null = null;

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
 * Identidade visual pixel-art 16-bits do Campo de Lava (CAMPO_LAVA, quadrante Nordeste x: 76-119, y: 0-40):
 * - Arena de Rugby Vulcânica dos Oni em (96, 16.5): campo de terra vulcânica compactada (#3d3138),
 *   linhas brancas e douradas (#f1c40f), bola oval central, balizas em "H" de ferro forjado (#1e272e)
 *   com chifres dourados (Camada 2 + Camada 3 Overhang) e pórtico oeste com tambores Taiko e clavas Kanabō
 * - Encosta do Vulcão Ativo em (108, 8): rocha basáltica (#1f1b24, #2f2936) com veios animados
 *   (#e63900, #ff9f1c, #ffea00) e 4 géisers/crateras de magma borbulhantes sincronizadas com timeMs
 * - Pontes de Obsidiana (#2c3e50) com rebordos incandescentes sobre fissuras de lava + Totens dos Oni
 *   Vermelho (#c0392b) e Azul (#2980b9) com braseiros de fogo animado
 * - Árvores carbonizadas (#1a1615) com brasas na casca, cristais de enxofre (#f4d03f), rochas basálticas
 *   e partículas de brasas/cinzas + tonalidade alaranjada na Camada 4
 */
export class LavaFieldLandmarksManager {
  private readonly tileSize = 48;

  // Arena de Rugby Vulcânica centrada em (96, 16.5) deixando Oni Supremo livre em (97, 20)
  public readonly pitchX = 92 * 48 + 24;   // 4440
  public readonly pitchY = 14 * 48 + 12;   // 684
  public readonly pitchW = 128 * PIXEL_SCALE; // 384px (8 tiles)
  public readonly pitchH = 72 * PIXEL_SCALE;  // 216px (4.5 tiles)
  public readonly pitchCenterX = 96 * 48 + 24; // 4632
  public readonly pitchCenterY = 16 * 48 + 24; // 792

  // Balizas em "H" nas extremidades Oeste e Leste da arena
  private readonly westGoalX = 92 * 48 + 44;  // 4460
  private readonly eastGoalX = 100 * 48 - 12; // 4788
  private readonly goalTopPostOffsetY = -44;
  private readonly goalBotPostOffsetY = 44;

  // Pórtico Monumental Oeste, Tambores Taiko e Clavas Kanabō
  private readonly porticoNorthX = 91 * 48 - 4;
  private readonly porticoSouthX = 91 * 48 - 4;
  private readonly porticoNorthSortY = 15 * 48 + 28;
  private readonly porticoSouthSortY = 18 * 48 + 10;
  private readonly porticoLintelX = 90 * 48 + 30;
  private readonly porticoLintelY = 13 * 48 + 34;

  // Encosta do Vulcão Ativo em (108, 8)
  public readonly volcanoCenterX = 108 * 48 + 24; // 5208
  public readonly volcanoSortY = 10 * 48 + 24;    // 504
  private readonly volcanoW = 112 * PIXEL_SCALE;  // 336px
  private readonly volcanoH = 80 * PIXEL_SCALE;   // 240px

  // Forja e Bigorna do Ferreiro Homura junto a (84, 28)
  private readonly forgeCenterX = 82 * 48 + 20;
  private readonly forgeSortY = 27 * 48 + 30;
  private readonly anvilCenterX = 83 * 48 + 14;
  private readonly anvilSortY = 27 * 48 + 38;

  // Campo Tático de Treino de Rugby a sul da Arena junto ao Treinador Goro (95, 25)
  private readonly trainingPitchX = 96 * 48 + 12;
  private readonly trainingPitchY = 26 * 48 + 4;
  private readonly trainingPitchW = 48 * PIXEL_SCALE; // 144px
  private readonly trainingPitchH = 32 * PIXEL_SCALE; // 96px

  // Bancada e 3 Caldeirões Alquímicos da Alquimista Kagura junto a (110, 23)
  private readonly alchemyBenchCenterX = 108 * 48 + 24;
  private readonly alchemyBenchSortY = 23 * 48 + 20;
  private readonly alchemyCauldrons = [
    { id: 'lava_kagura_cauldron_0', x: 107 * 48 + 22, sortY: 22 * 48 + 26, phase: 0.0, tint: '#00f5d4' },
    { id: 'lava_kagura_cauldron_1', x: 108 * 48 + 24, sortY: 22 * 48 + 18, phase: 1.9, tint: '#ff4d00' },
    { id: 'lava_kagura_cauldron_2', x: 109 * 48 + 26, sortY: 22 * 48 + 26, phase: 3.7, tint: '#00f5d4' },
  ];

  // Sprites offscreen em cache
  private pitchSprite: HTMLCanvasElement;
  private goalPostBaseSprite: HTMLCanvasElement;
  private goalCrossbarSprite: HTMLCanvasElement;
  private porticoPillarSprite: HTMLCanvasElement;
  private porticoLintelSprite: HTMLCanvasElement;
  private taikoDrumSprite: HTMLCanvasElement;
  private kanaboClubSprite: HTMLCanvasElement;
  private volcanoSprite: HTMLCanvasElement;
  private redOniTotemSprite: HTMLCanvasElement;
  private blueOniTotemSprite: HTMLCanvasElement;
  private charredTreeSprites: [HTMLCanvasElement, HTMLCanvasElement];
  private sulfurCrystalSprite: HTMLCanvasElement;
  private basaltSpireSprite: HTMLCanvasElement;
  private bridgeVerticalDeckSprite: HTMLCanvasElement;
  private bridgeVerticalRailSprite: HTMLCanvasElement;
  private bridgeHorizontalDeckSprite: HTMLCanvasElement;
  private bridgeHorizontalRailSprite: HTMLCanvasElement;
  private forgeBaseSprite: HTMLCanvasElement;
  private anvilSprite: HTMLCanvasElement;
  private trainingPitchBaseSprite: HTMLCanvasElement;
  private trainingEmberSprite: HTMLCanvasElement;
  private alchemyBenchSprite: HTMLCanvasElement;
  private alchemyCauldronSprite: HTMLCanvasElement;

  private readonly geysers: LavaGeyserPlacement[];
  private readonly totems: OniTotemPlacement[];
  private readonly bridges: ObsidianBridgeSpec[];
  private proceduralProps: LavaPropPlacement[] = [];

  // Atmosfera da Camada 4: brasas incandescentes & cinzas
  private emberParticles: EmberParticle[] = [];
  private ambientBlend = 0;

  constructor() {
    this.pitchSprite = this.buildRugbyPitchSprite();
    this.goalPostBaseSprite = this.buildGoalPostBaseSprite();
    this.goalCrossbarSprite = this.buildGoalCrossbarSprite();
    this.porticoPillarSprite = this.buildPorticoPillarSprite();
    this.porticoLintelSprite = this.buildPorticoLintelSprite();
    this.taikoDrumSprite = this.buildTaikoDrumSprite();
    this.kanaboClubSprite = this.buildKanaboClubSprite();
    this.volcanoSprite = this.buildVolcanoBaseSprite();
    this.redOniTotemSprite = this.buildOniTotemSprite('red');
    this.blueOniTotemSprite = this.buildOniTotemSprite('blue');
    this.charredTreeSprites = [
      this.buildCharredTreeSprite(0),
      this.buildCharredTreeSprite(1),
    ];
    this.sulfurCrystalSprite = this.buildSulfurCrystalSprite();
    this.basaltSpireSprite = this.buildBasaltSpireSprite();
    this.bridgeVerticalDeckSprite = this.buildObsidianVerticalDeckSprite();
    this.bridgeVerticalRailSprite = this.buildObsidianVerticalRailSprite();
    this.bridgeHorizontalDeckSprite = this.buildObsidianHorizontalDeckSprite();
    this.bridgeHorizontalRailSprite = this.buildObsidianHorizontalRailSprite();
    this.forgeBaseSprite = this.buildForgeBaseSprite();
    this.anvilSprite = this.buildAnvilSprite();
    this.trainingPitchBaseSprite = this.buildTrainingPitchSprite();
    this.trainingEmberSprite = this.buildTrainingEmberSprite();
    this.alchemyBenchSprite = this.buildAlchemyBenchSprite();
    this.alchemyCauldronSprite = this.buildAlchemyCauldronSprite();

    // 4 Géisers/Crateras de magma borbulhantes em áreas livres do Campo de Lava
    this.geysers = [
      { id: 'lava_geyser_nw', x: 83 * 48 + 24, y: 14 * 48 + 24, sortY: 14 * 48 + 30, radius: 34, phase: 0.0 },
      { id: 'lava_geyser_n', x: 91 * 48 + 24, y: 8 * 48 + 24, sortY: 8 * 48 + 30, radius: 34, phase: 1.7 },
      { id: 'lava_geyser_sw', x: 81 * 48 + 24, y: 22 * 48 + 24, sortY: 22 * 48 + 30, radius: 34, phase: 3.1 },
      { id: 'lava_geyser_se', x: 112 * 48 + 24, y: 24 * 48 + 24, sortY: 24 * 48 + 30, radius: 34, phase: 4.5 },
    ];

    // Pares de Totens Oni Vermelho e Azul com braseiros animados ao longo da avenida e entrada do estádio
    this.totems = [
      { id: 'totem_oni_red_bridge', variant: 'red', x: 89 * 48 + 24, sortY: 22 * 48 + 24, phase: 0.2 },
      { id: 'totem_oni_blue_bridge', variant: 'blue', x: 90 * 48 + 24, sortY: 28 * 48 + 20, phase: 1.4 },
      { id: 'totem_oni_red_avenue', variant: 'red', x: 94 * 48 + 24, sortY: 24 * 48 + 18, phase: 2.3 },
      { id: 'totem_oni_blue_avenue', variant: 'blue', x: 100 * 48 + 24, sortY: 23 * 48 + 18, phase: 3.5 },
      { id: 'totem_oni_red_arena_n', variant: 'red', x: 91 * 48 + 24, sortY: 13 * 48 + 18, phase: 4.1 },
      { id: 'totem_oni_blue_arena_n', variant: 'blue', x: 101 * 48 + 24, sortY: 13 * 48 + 18, phase: 5.2 },
    ];

    // 3 Pontes de Obsidiana sobre fissuras de lava norte-sul e fronteira do bioma
    this.bridges = [
      {
        id: 'obsidian_bridge_fissure_south',
        orientation: 'horizontal',
        x: 86 * 48,
        y: 24 * 48 + 12,
        width: 3 * 48,
        height: 4 * 48 + 12,
      },
      {
        id: 'obsidian_bridge_fissure_east',
        orientation: 'horizontal',
        x: 103 * 48,
        y: 19 * 48,
        width: 3 * 48,
        height: 3 * 48,
      },
      {
        id: 'obsidian_bridge_border_sw',
        orientation: 'horizontal',
        x: 75 * 48,
        y: 31 * 48 + 18,
        width: 3 * 48,
        height: 4 * 48 + 12,
      },
    ];

    this.initEmberParticles();
  }

  private initEmberParticles(): void {
    this.emberParticles = [];
    for (let i = 0; i < 40; i++) {
      const isEmber = i % 3 !== 0;
      const colors = isEmber
        ? ['#ffea00', '#ff9f1c', '#e63900']
        : ['#475569', '#64748b', '#1f1b24'];
      this.emberParticles.push({
        x: seededHash(i, 7) * 800,
        y: seededHash(i, 19) * 450,
        vx: (seededHash(i, 31) - 0.35) * 20,
        vy: isEmber ? -(24 + seededHash(i, 43) * 26) : -(12 + seededHash(i, 59) * 14),
        size: isEmber && i % 4 === 0 ? 3 : 2,
        kind: isEmber ? 'ember' : 'ash',
        phase: seededHash(i, 71) * Math.PI * 2,
        color: colors[i % colors.length],
      });
    }
  }

  /**
   * Popula deterministicamente árvores carbonizadas, rochas basálticas pontiagudas e cristais de enxofre
   * ao longo dos arredores dos trilhos de CAMPO_LAVA (x: 76-119, y: 0-40).
   */
  public populateFromWorld(
    cols: number,
    rows: number,
    isVolcanicGroundTile: (gx: number, gy: number) => boolean,
    isPathTile: (gx: number, gy: number) => boolean
  ): void {
    this.proceduralProps = [];
    const occupied = new Set<string>();

    const isTooClose = (gx: number, gy: number): boolean => {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (occupied.has(`${gx + dx},${gy + dy}`)) return true;
        }
      }
      return false;
    };

    for (let gy = 2; gy <= Math.min(rows - 2, 40); gy++) {
      for (let gx = 76; gx <= Math.min(cols - 2, 118); gx++) {
        if (!isVolcanicGroundTile(gx, gy) || isPathTile(gx, gy)) continue;

        // 1. Reserva estádio de Rugby (x: 89..103, y: 12..21)
        if (gx >= 89 && gx <= 103 && gy >= 12 && gy <= 21) continue;

        // 2. Reserva encosta do Vulcão Ativo (x: 103..113, y: 3..12)
        if (gx >= 103 && gx <= 113 && gy >= 3 && gy <= 12) continue;

        // 3. Reserva Oni Supremo (97, 20), Baú (108, 16), Forja de Homura (82-84, 27-28), Campo Tático de Goro (95-99, 25-28) e Bancada de Kagura (107-111, 21-25)
        if (Math.hypot(gx - 97, gy - 20) <= 3.5) continue;
        if (Math.hypot(gx - 108, gy - 16) <= 2.4) continue;
        if (gx >= 80 && gx <= 86 && gy >= 25 && gy <= 30) continue;
        if (gx >= 93 && gx <= 100 && gy >= 24 && gy <= 29) continue;
        if (gx >= 106 && gx <= 111 && gy >= 21 && gy <= 25) continue;

        let nearLandmark = false;
        for (const g of this.geysers) {
          if (Math.hypot(gx * 48 + 24 - g.x, gy * 48 + 24 - g.y) < 88) {
            nearLandmark = true;
            break;
          }
        }
        if (!nearLandmark) {
          for (const t of this.totems) {
            if (Math.hypot(gx * 48 + 24 - t.x, gy * 48 + 24 - t.sortY) < 68) {
              nearLandmark = true;
              break;
            }
          }
        }
        if (nearLandmark) continue;

        // 4. Reserva estradas e pontes (folga de 1 tile das bordas das estradas)
        let touchesRoad = false;
        for (let dy = -1; dy <= 1 && !touchesRoad; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (isPathTile(gx + dx, gy + dy)) {
              touchesRoad = true;
              break;
            }
          }
        }
        if (touchesRoad) continue;

        // Não nasce sobre ou colado às 3 pontes
        let onBridge = false;
        for (const b of this.bridges) {
          if (
            gx * 48 + 24 >= b.x - 24 &&
            gx * 48 + 24 <= b.x + b.width + 24 &&
            gy * 48 + 24 >= b.y - 24 &&
            gy * 48 + 24 <= b.y + b.height + 24
          ) {
            onBridge = true;
            break;
          }
        }
        if (onBridge) continue;

        if (isTooClose(gx, gy)) continue;

        const h = seededHash(gx * 1.7 + 9, gy * 2.9 + 5);
        const cluster = Math.sin(gx * 0.35 + 1.1) * Math.cos(gy * 0.35 - 0.6);

        let kind: LavaPropPlacement['kind'] | null = null;
        if (cluster > -0.15 && h < 0.16) {
          kind = 'charred_tree';
        } else if (h >= 0.16 && h < 0.27) {
          kind = 'sulfur_crystal';
        } else if (h >= 0.27 && h < 0.36) {
          kind = 'basalt_spire';
        }
        if (!kind) continue;

        occupied.add(`${gx},${gy}`);
        const jitterX = Math.round((seededHash(gx + 13, gy + 29) - 0.5) * 14);
        const jitterY = Math.round((seededHash(gy + 41, gx + 17) - 0.5) * 10);

        this.proceduralProps.push({
          id: `lava_prop_${kind}_${gx}_${gy}`,
          kind,
          variant: seededHash(gx + 5, gy + 8) > 0.5 ? 1 : 0,
          x: gx * 48 + 24 + jitterX,
          sortY: gy * 48 + 38 + jitterY,
          phase: seededHash(gx, gy) * Math.PI * 2,
        });
      }
    }
  }

  /**
   * Retorna todas as caixas de colisão sólidas dos marcos do Campo de Lava.
   */
  public getCollisionHitboxes(): LavaColliderBox[] {
    const boxes: LavaColliderBox[] = [];

    // 1. Postes das Balizas em "H" (apenas base dos postes, vão central livre)
    for (const gx of [this.westGoalX, this.eastGoalX]) {
      for (const dy of [this.goalTopPostOffsetY, this.goalBotPostOffsetY]) {
        boxes.push({
          x: gx - 7,
          y: this.pitchCenterY + dy - 10,
          width: 14,
          height: 12,
        });
      }
    }

    // 2. Pórtico Monumental Oeste (pilares Norte e Sul, passagem central livre)
    boxes.push({
      x: this.porticoNorthX - 18,
      y: this.porticoNorthSortY - 14,
      width: 36,
      height: 16,
    });
    boxes.push({
      x: this.porticoSouthX - 18,
      y: this.porticoSouthSortY - 14,
      width: 36,
      height: 16,
    });

    // 3. Tambores Taiko e Clavas Kanabō
    boxes.push(
      { x: this.porticoNorthX - 42, y: this.porticoNorthSortY - 58, width: 32, height: 18 },
      { x: this.porticoSouthX - 42, y: this.porticoSouthSortY + 28, width: 32, height: 18 },
      { x: this.porticoNorthX + 18, y: this.porticoNorthSortY - 52, width: 14, height: 12 },
      { x: this.porticoSouthX + 18, y: this.porticoSouthSortY + 26, width: 14, height: 12 }
    );

    // 4. Encosta do Vulcão Ativo em (108, 8) (base rochosa sólida)
    boxes.push({
      x: this.volcanoCenterX - 142,
      y: this.volcanoSortY - 108,
      width: 284,
      height: 112,
    });

    // 5. Totens Oni Vermelho e Azul
    for (const t of this.totems) {
      boxes.push({
        x: t.x - 14,
        y: t.sortY - 14,
        width: 28,
        height: 14,
      });
    }

    // 6. Corrimãos laterais das Pontes de Obsidiana (centro sempre transitável)
    for (const b of this.bridges) {
      if (b.orientation === 'vertical') {
        boxes.push(
          { x: b.x - 4, y: b.y + 4, width: 14, height: b.height - 8 },
          { x: b.x + b.width - 10, y: b.y + 4, width: 14, height: b.height - 8 }
        );
      } else {
        boxes.push(
          { x: b.x + 4, y: b.y - 4, width: b.width - 8, height: 14 },
          { x: b.x + 4, y: b.y + b.height - 10, width: b.width - 8, height: 14 }
        );
      }
    }

    // 7. Géisers (base do núcleo de magma para evitar caminhar dentro do jato)
    for (const g of this.geysers) {
      boxes.push({
        x: g.x - 20,
        y: g.y - 12,
        width: 40,
        height: 24,
      });
    }

    // 8. Forja e Bigorna do Ferreiro Homura junto a (84, 28)
    boxes.push(
      {
        x: this.forgeCenterX - 28,
        y: this.forgeSortY - 24,
        width: 56,
        height: 24,
      },
      {
        x: this.anvilCenterX - 13,
        y: this.anvilSortY - 14,
        width: 26,
        height: 14,
      }
    );

    // 8b. Bancada e 3 Caldeirões Alquímicos da Alquimista Kagura junto a (110, 23)
    boxes.push({
      x: this.alchemyBenchCenterX - 28,
      y: this.alchemyBenchSortY - 22,
      width: 56,
      height: 22,
    });
    for (const c of this.alchemyCauldrons) {
      boxes.push({
        x: c.x - 14,
        y: c.sortY - 16,
        width: 28,
        height: 16,
      });
    }

    // 9. Árvores Carbonizadas, Cristais de Enxofre e Rochas Basálticas
    for (const p of this.proceduralProps) {
      if (p.kind === 'charred_tree') {
        boxes.push({ x: p.x - 9, y: p.sortY - 10, width: 18, height: 11 });
      } else if (p.kind === 'sulfur_crystal') {
        boxes.push({ x: p.x - 12, y: p.sortY - 11, width: 24, height: 12 });
      } else {
        boxes.push({ x: p.x - 13, y: p.sortY - 12, width: 26, height: 13 });
      }
    }

    return boxes;
  }

  /**
   * Camada 1: Arena de Rugby Vulcânica, Campo Tático de Goro, Pontes de Obsidiana e Géisers de Lava animada.
   */
  public renderGroundFeatures(
    ctx: CanvasRenderingContext2D,
    camera: Camera,
    timeMs: number,
    completionState: LavaLandmarkCompletionState = {}
  ): void {
    ctx.save();
    ctx.imageSmoothingEnabled = false;

    // 1. Campo de Rugby Vulcânica dos Oni
    const rx = Math.round(this.pitchX - camera.x);
    const ry = Math.round(this.pitchY - camera.y);
    if (rx + this.pitchW > -48 && rx < 848 && ry + this.pitchH > -48 && ry < 498) {
      ctx.drawImage(this.pitchSprite, rx, ry, this.pitchW, this.pitchH);
    }

    // 1b. Campo Tático de Treino de Cinzas (a sul da Arena, junto ao Treinador Goro)
    const tx = Math.round(this.trainingPitchX - camera.x);
    const ty = Math.round(this.trainingPitchY - camera.y);
    if (
      tx + this.trainingPitchW > -48 &&
      tx < 848 &&
      ty + this.trainingPitchH > -48 &&
      ty < 498
    ) {
      ctx.drawImage(
        this.trainingPitchBaseSprite,
        tx,
        ty,
        this.trainingPitchW,
        this.trainingPitchH
      );

      if (completionState.isRugbyCoachComplete) {
        // Zona tática iluminada em laranja-brasa pulsante (setor de ataque sobreposto)
        const pulse = 0.28 + Math.sin(timeMs * 0.005) * 0.12;
        ctx.save();
        ctx.globalAlpha = pulse;
        px(ctx, tx + 18, ty + 18, 66, 42, '#ff5400');
        ctx.globalAlpha = pulse + 0.18;
        px(ctx, tx + 21, ty + 21, 60, 36, '#ffbd00');
        ctx.restore();
      }
    }

    // 1c. Laje de cinzas e carvão sob a Forja e Bigorna do Homura
    const fx = Math.round(this.forgeCenterX - camera.x);
    const fy = Math.round(this.forgeSortY - camera.y);
    if (fx > -96 && fx < 896 && fy > -96 && fy < 546) {
      px(ctx, fx - 38, fy - 12, 92, 24, '#1b171c');
      px(ctx, fx - 34, fy - 9, 84, 18, '#29222b');
      if (completionState.isBlacksmithComplete) {
        ctx.save();
        ctx.globalAlpha = 0.25 + Math.sin(timeMs * 0.007) * 0.1;
        px(ctx, fx - 12, fy - 4, 24, 10, '#ff5400');
        ctx.restore();
      }
    }

    // 1d. Laje de obsidiana sob a bancada e 3 caldeirões da Alquimista Kagura
    const ax = Math.round(this.alchemyBenchCenterX - camera.x);
    const ay = Math.round(this.alchemyBenchSortY - camera.y);
    if (ax > -120 && ax < 920 && ay > -120 && ay < 570) {
      px(ctx, ax - 76, ay - 62, 156, 74, '#1b171c');
      px(ctx, ax - 72, ay - 58, 148, 66, '#26212c');
      if (completionState.isAlchemistComplete) {
        ctx.save();
        ctx.globalAlpha = 0.22 + Math.sin(timeMs * 0.006) * 0.09;
        px(ctx, ax - 66, ay - 52, 136, 54, '#00f5d4');
        ctx.restore();
      }
    }

    // 2. Tabuleiros das Pontes de Obsidiana
    for (const b of this.bridges) {
      const bx = Math.round(b.x - camera.x);
      const by = Math.round(b.y - camera.y);
      if (bx + b.width < -32 || bx > 832 || by + b.height < -32 || by > 482) continue;

      const deck =
        b.orientation === 'vertical'
          ? this.bridgeVerticalDeckSprite
          : this.bridgeHorizontalDeckSprite;
      ctx.drawImage(deck, bx, by, b.width, b.height);
    }

    // 3. Géisers/Crateras de Magma Animada sincronizadas com timeMs
    for (const g of this.geysers) {
      const gx = Math.round(g.x - camera.x);
      const gy = Math.round(g.y - camera.y);
      if (gx < -64 || gx > 864 || gy < -64 || gy > 514) continue;

      this.drawAnimatedGeyser(ctx, gx, gy, g.phase, timeMs);
    }

    ctx.restore();
  }

  /**
   * Camada 2: Entidades Y-Sortáveis (Vulcão Ativo, Forja & Bigorna de Homura, Espiritinhos de Rugby,
   * Pórtico, Taiko, Kanabō, Bases das Balizas, Totens Oni, Corrimãos das Pontes e Props).
   */
  public getYSortableEntities(
    camera: Camera,
    completionState: LavaLandmarkCompletionState = {}
  ): YSortableEntity[] {
    const entities: YSortableEntity[] = [];

    // 1. Encosta do Vulcão Ativo em (108, 8)
    const volX = this.volcanoCenterX - this.volcanoW * 0.5;
    const volY = this.volcanoSortY - this.volcanoH;
    entities.push({
      id: 'lava_active_volcano',
      x: volX,
      y: volY,
      width: this.volcanoW,
      height: this.volcanoH,
      sortY: this.volcanoSortY,
      hitbox: { offsetX: 26, offsetY: this.volcanoH - 112, width: this.volcanoW - 52, height: 112 },
      occludable: true,
      skipContactShadow: true,
      render: (ctx, timeMs) => {
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        const sx = Math.round(volX - camera.x);
        const sy = Math.round(volY - camera.y);
        ctx.drawImage(this.volcanoSprite, sx, sy, this.volcanoW, this.volcanoH);
        this.drawVolcanoAnimatedLavaVeins(ctx, sx, sy, timeMs);
        ctx.restore();
      },
    });

    // 2. Pilares do Pórtico Monumental Oeste (passagem central livre)
    const pillarW = this.porticoPillarSprite.width * PIXEL_SCALE;
    const pillarH = this.porticoPillarSprite.height * PIXEL_SCALE;
    for (const spec of [
      { id: 'lava_portico_n', x: this.porticoNorthX, sortY: this.porticoNorthSortY },
      { id: 'lava_portico_s', x: this.porticoSouthX, sortY: this.porticoSouthSortY },
    ]) {
      const px0 = spec.x - pillarW * 0.5;
      const py0 = spec.sortY - pillarH;
      entities.push({
        id: spec.id,
        x: px0,
        y: py0,
        width: pillarW,
        height: pillarH,
        sortY: spec.sortY,
        hitbox: { offsetX: 8, offsetY: pillarH - 16, width: pillarW - 16, height: 16 },
        occludable: true,
        shadowRadiusX: 20,
        render: (ctx) => {
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(
            this.porticoPillarSprite,
            Math.round(px0 - camera.x),
            Math.round(py0 - camera.y),
            pillarW,
            pillarH
          );
          ctx.restore();
        },
      });
    }

    // 3. Tambores de Guerra Taiko e Clavas Kanabō
    const taikoW = this.taikoDrumSprite.width * PIXEL_SCALE;
    const taikoH = this.taikoDrumSprite.height * PIXEL_SCALE;
    for (const drum of [
      { id: 'lava_taiko_n', x: this.porticoNorthX - 26, sortY: this.porticoNorthSortY - 40 },
      { id: 'lava_taiko_s', x: this.porticoSouthX - 26, sortY: this.porticoSouthSortY + 46 },
    ]) {
      const dx0 = drum.x - taikoW * 0.5;
      const dy0 = drum.sortY - taikoH;
      entities.push({
        id: drum.id,
        x: dx0,
        y: dy0,
        width: taikoW,
        height: taikoH,
        sortY: drum.sortY,
        hitbox: { offsetX: 4, offsetY: taikoH - 18, width: taikoW - 8, height: 18 },
        occludable: false,
        shadowRadiusX: 18,
        render: (ctx) => {
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(
            this.taikoDrumSprite,
            Math.round(dx0 - camera.x),
            Math.round(dy0 - camera.y),
            taikoW,
            taikoH
          );
          ctx.restore();
        },
      });
    }

    const kanW = this.kanaboClubSprite.width * PIXEL_SCALE;
    const kanH = this.kanaboClubSprite.height * PIXEL_SCALE;
    for (const club of [
      { id: 'lava_kanabo_n', x: this.porticoNorthX + 25, sortY: this.porticoNorthSortY - 40 },
      { id: 'lava_kanabo_s', x: this.porticoSouthX + 25, sortY: this.porticoSouthSortY + 38 },
    ]) {
      const kx0 = club.x - kanW * 0.5;
      const ky0 = club.sortY - kanH;
      entities.push({
        id: club.id,
        x: kx0,
        y: ky0,
        width: kanW,
        height: kanH,
        sortY: club.sortY,
        hitbox: { offsetX: 3, offsetY: kanH - 12, width: kanW - 6, height: 12 },
        occludable: true,
        shadowRadiusX: 10,
        render: (ctx) => {
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(
            this.kanaboClubSprite,
            Math.round(kx0 - camera.x),
            Math.round(ky0 - camera.y),
            kanW,
            kanH
          );
          ctx.restore();
        },
      });
    }

    // 4. Postes Inferiores das Balizas em "H" (travessas vão para Camada 3 Overhang)
    const gpW = this.goalPostBaseSprite.width * PIXEL_SCALE;
    const gpH = this.goalPostBaseSprite.height * PIXEL_SCALE;
    for (const side of [
      { key: 'west', gx: this.westGoalX },
      { key: 'east', gx: this.eastGoalX },
    ]) {
      for (const post of [
        { sub: 'top', dy: this.goalTopPostOffsetY },
        { sub: 'bot', dy: this.goalBotPostOffsetY },
      ]) {
        const pySort = this.pitchCenterY + post.dy + 2;
        const px0 = side.gx - gpW * 0.5;
        const py0 = pySort - gpH;
        entities.push({
          id: `lava_goalpost_${side.key}_${post.sub}`,
          x: px0,
          y: py0,
          width: gpW,
          height: gpH,
          sortY: pySort,
          hitbox: { offsetX: 4, offsetY: gpH - 12, width: gpW - 8, height: 12 },
          occludable: true,
          shadowRadiusX: 10,
          render: (ctx) => {
            ctx.save();
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(
              this.goalPostBaseSprite,
              Math.round(px0 - camera.x),
              Math.round(py0 - camera.y),
              gpW,
              gpH
            );
            ctx.restore();
          },
        });
      }
    }

    // 5. Totens Oni Vermelho e Azul com Braseiros Animados
    const totW = this.redOniTotemSprite.width * PIXEL_SCALE;
    const totH = this.redOniTotemSprite.height * PIXEL_SCALE;
    for (const t of this.totems) {
      const tx0 = t.x - totW * 0.5;
      const ty0 = t.sortY - totH;
      const sprite = t.variant === 'red' ? this.redOniTotemSprite : this.blueOniTotemSprite;
      entities.push({
        id: t.id,
        x: tx0,
        y: ty0,
        width: totW,
        height: totH,
        sortY: t.sortY,
        hitbox: { offsetX: 10, offsetY: totH - 14, width: totW - 20, height: 14 },
        occludable: true,
        shadowRadiusX: 18,
        render: (ctx, timeMs) => {
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          const sx = Math.round(tx0 - camera.x);
          const sy = Math.round(ty0 - camera.y);
          ctx.drawImage(sprite, sx, sy, totW, totH);
          this.drawPixelBrazierFlame(ctx, sx + totW * 0.5, sy + 6, t.phase, timeMs);
          ctx.restore();
        },
      });
    }

    // 6. Corrimãos Laterais das Pontes de Obsidiana
    for (const b of this.bridges) {
      if (b.orientation === 'vertical') {
        const railW = this.bridgeVerticalRailSprite.width * PIXEL_SCALE;
        const railH = b.height;
        for (const side of [
          { sub: 'left', rx: b.x - 4 },
          { sub: 'right', rx: b.x + b.width - railW + 4 },
        ]) {
          entities.push({
            id: `${b.id}_rail_${side.sub}`,
            x: side.rx,
            y: b.y,
            width: railW,
            height: railH,
            sortY: b.y + railH - 6,
            hitbox: { offsetX: 2, offsetY: 4, width: railW - 4, height: railH - 8 },
            occludable: false,
            skipContactShadow: true,
            render: (ctx) => {
              ctx.save();
              ctx.imageSmoothingEnabled = false;
              ctx.drawImage(
                this.bridgeVerticalRailSprite,
                Math.round(side.rx - camera.x),
                Math.round(b.y - camera.y),
                railW,
                railH
              );
              ctx.restore();
            },
          });
        }
      } else {
        const railW = b.width;
        const railH = this.bridgeHorizontalRailSprite.height * PIXEL_SCALE;
        for (const side of [
          { sub: 'top', ry: b.y - 4, sortY: b.y + railH - 4 },
          { sub: 'bot', ry: b.y + b.height - railH + 4, sortY: b.y + b.height + 2 },
        ]) {
          entities.push({
            id: `${b.id}_rail_${side.sub}`,
            x: b.x,
            y: side.ry,
            width: railW,
            height: railH,
            sortY: side.sortY,
            hitbox: { offsetX: 4, offsetY: 2, width: railW - 8, height: railH - 4 },
            occludable: false,
            skipContactShadow: true,
            render: (ctx) => {
              ctx.save();
              ctx.imageSmoothingEnabled = false;
              ctx.drawImage(
                this.bridgeHorizontalRailSprite,
                Math.round(b.x - camera.x),
                Math.round(side.ry - camera.y),
                railW,
                railH
              );
              ctx.restore();
            },
          });
        }
      }
    }

    // 7. Forja e Bigorna do Ferreiro Homura (com brilho laranja-dourado e faíscas animadas após conclusão)
    const forgeW = this.forgeBaseSprite.width * PIXEL_SCALE;
    const forgeH = this.forgeBaseSprite.height * PIXEL_SCALE;
    const forgeX0 = this.forgeCenterX - forgeW * 0.5;
    const forgeY0 = this.forgeSortY - forgeH;
    entities.push({
      id: 'lava_homura_forge',
      x: forgeX0,
      y: forgeY0,
      width: forgeW,
      height: forgeH,
      sortY: this.forgeSortY,
      hitbox: { offsetX: 8, offsetY: forgeH - 24, width: forgeW - 16, height: 24 },
      occludable: true,
      shadowRadiusX: 30,
      render: (ctx, timeMs) => {
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        const sx = Math.round(forgeX0 - camera.x);
        const sy = Math.round(forgeY0 - camera.y);
        ctx.drawImage(this.forgeBaseSprite, sx, sy, forgeW, forgeH);
        this.drawForgeFireAndCrucible(
          ctx,
          sx,
          sy,
          Boolean(completionState.isBlacksmithComplete),
          timeMs
        );
        ctx.restore();
      },
    });

    const anvilW = this.anvilSprite.width * PIXEL_SCALE;
    const anvilH = this.anvilSprite.height * PIXEL_SCALE;
    const anvilX0 = this.anvilCenterX - anvilW * 0.5;
    const anvilY0 = this.anvilSortY - anvilH;
    entities.push({
      id: 'lava_homura_anvil',
      x: anvilX0,
      y: anvilY0,
      width: anvilW,
      height: anvilH,
      sortY: this.anvilSortY,
      hitbox: { offsetX: 5, offsetY: anvilH - 14, width: anvilW - 10, height: 14 },
      occludable: false,
      shadowRadiusX: 16,
      render: (ctx, timeMs) => {
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        const sx = Math.round(anvilX0 - camera.x);
        const sy = Math.round(anvilY0 - camera.y);
        ctx.drawImage(this.anvilSprite, sx, sy, anvilW, anvilH);
        if (completionState.isBlacksmithComplete) {
          this.drawAnvilJumpingSparks(ctx, sx, sy, timeMs);
        }
        ctx.restore();
      },
    });

    // 8. 3 Espiritinhos de Brasa a treinar passes de Rugby (desbloqueado após Treinador Goro)
    if (completionState.isRugbyCoachComplete) {
      const embW = this.trainingEmberSprite.width * PIXEL_SCALE;
      const embH = this.trainingEmberSprite.height * PIXEL_SCALE;
      const players = [
        {
          id: 'lava_ember_rugby_1',
          x: this.trainingPitchX + 28,
          sortY: this.trainingPitchY + 46,
          phase: 0,
        },
        {
          id: 'lava_ember_rugby_2',
          x: this.trainingPitchX + 114,
          sortY: this.trainingPitchY + 34,
          phase: 2.1,
        },
        {
          id: 'lava_ember_rugby_3',
          x: this.trainingPitchX + 86,
          sortY: this.trainingPitchY + 80,
          phase: 4.2,
        },
      ];

      for (const ep of players) {
        const ex0 = ep.x - embW * 0.5;
        const ey0 = ep.sortY - embH;
        entities.push({
          id: ep.id,
          x: ex0,
          y: ey0,
          width: embW,
          height: embH,
          sortY: ep.sortY,
          hitbox: { offsetX: 6, offsetY: embH - 12, width: embW - 12, height: 12 },
          occludable: false,
          shadowRadiusX: 10,
          render: (ctx, timeMs) => {
            const hop = Math.abs(Math.sin(timeMs * 0.007 + ep.phase)) * 4;
            ctx.save();
            ctx.imageSmoothingEnabled = false;
            const sx = Math.round(ex0 - camera.x);
            const sy = Math.round(ey0 - hop - camera.y);
            ctx.drawImage(this.trainingEmberSprite, sx, sy, embW, embH);
            ctx.restore();
          },
        });
      }

      // Bola oval de Rugby animada a voar entre os 3 espiritinhos de brasa
      entities.push({
        id: 'lava_ember_rugby_ball',
        x: this.trainingPitchX + 60,
        y: this.trainingPitchY + 30,
        width: 18,
        height: 12,
        sortY: this.trainingPitchY + 84,
        hitbox: { offsetX: 0, offsetY: 0, width: 18, height: 12 },
        occludable: false,
        skipContactShadow: true,
        render: (ctx, timeMs) => {
          const cycle = (timeMs * 0.0011) % 3;
          const idxA = Math.floor(cycle) % 3;
          const idxB = (idxA + 1) % 3;
          const t = cycle - Math.floor(cycle);
          const from = players[idxA];
          const to = players[idxB];
          const bx = from.x + (to.x - from.x) * t;
          const groundY = from.sortY - 12 + (to.sortY - from.sortY) * t;
          const arcY = Math.sin(t * Math.PI) * 24;

          ctx.save();
          ctx.imageSmoothingEnabled = false;
          const sx = Math.round(bx - camera.x);
          const sy = Math.round(groundY - arcY - camera.y);
          // Sombra no solo
          ctx.globalAlpha = 0.35;
          px(ctx, sx - 5, Math.round(groundY + 8 - camera.y), 10, 4, '#0f172a');
          ctx.globalAlpha = 1;
          // Bola oval pixel-art
          px(ctx, sx - 6, sy - 4, 12, 8, '#451a03');
          px(ctx, sx - 5, sy - 3, 10, 6, '#92400e');
          px(ctx, sx - 3, sy - 2, 6, 3, '#d97706');
          px(ctx, sx - 2, sy - 1, 4, 1, '#fef3c7');
          ctx.restore();
        },
      });
    }

    // 8b. Bancada e 3 Caldeirões Alquímicos da Alquimista Kagura (borbulham em ciano-magma após concluir)
    const benchW = this.alchemyBenchSprite.width * PIXEL_SCALE;
    const benchH = this.alchemyBenchSprite.height * PIXEL_SCALE;
    const benchX0 = this.alchemyBenchCenterX - benchW * 0.5;
    const benchY0 = this.alchemyBenchSortY - benchH;
    entities.push({
      id: 'lava_kagura_workbench',
      x: benchX0,
      y: benchY0,
      width: benchW,
      height: benchH,
      sortY: this.alchemyBenchSortY,
      hitbox: { offsetX: 6, offsetY: benchH - 22, width: benchW - 12, height: 22 },
      occludable: false,
      shadowRadiusX: 28,
      render: (ctx, timeMs) => {
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        const sx = Math.round(benchX0 - camera.x);
        const sy = Math.round(benchY0 - camera.y);
        ctx.drawImage(this.alchemyBenchSprite, sx, sy, benchW, benchH);
        this.drawAlchemyBenchFlaskGlow(
          ctx,
          sx,
          sy,
          Boolean(completionState.isAlchemistComplete),
          timeMs
        );
        ctx.restore();
      },
    });

    const caulW = this.alchemyCauldronSprite.width * PIXEL_SCALE;
    const caulH = this.alchemyCauldronSprite.height * PIXEL_SCALE;
    for (const c of this.alchemyCauldrons) {
      const cx0 = c.x - caulW * 0.5;
      const cy0 = c.sortY - caulH;
      entities.push({
        id: c.id,
        x: cx0,
        y: cy0,
        width: caulW,
        height: caulH,
        sortY: c.sortY,
        hitbox: { offsetX: 4, offsetY: caulH - 16, width: caulW - 8, height: 16 },
        occludable: false,
        shadowRadiusX: 16,
        render: (ctx, timeMs) => {
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          const sx = Math.round(cx0 - camera.x);
          const sy = Math.round(cy0 - camera.y);
          ctx.drawImage(this.alchemyCauldronSprite, sx, sy, caulW, caulH);
          this.drawAlchemyCauldronLiquid(
            ctx,
            sx,
            sy,
            c.tint,
            c.phase,
            Boolean(completionState.isAlchemistComplete),
            timeMs
          );
          ctx.restore();
        },
      });
    }

    // 9. Árvores Carbonizadas, Cristais de Enxofre e Rochas Basálticas Pontiagudas
    for (const p of this.proceduralProps) {
      const sprite =
        p.kind === 'charred_tree'
          ? this.charredTreeSprites[p.variant]
          : p.kind === 'sulfur_crystal'
            ? this.sulfurCrystalSprite
            : this.basaltSpireSprite;
      const w = sprite.width * PIXEL_SCALE;
      const h = sprite.height * PIXEL_SCALE;
      const px0 = p.x - w * 0.5;
      const py0 = p.sortY - h;

      entities.push({
        id: p.id,
        x: px0,
        y: py0,
        width: w,
        height: h,
        sortY: p.sortY,
        hitbox:
          p.kind === 'charred_tree'
            ? { offsetX: w * 0.5 - 9, offsetY: h - 10, width: 18, height: 11 }
            : { offsetX: w * 0.5 - 12, offsetY: h - 12, width: 24, height: 12 },
        occludable: p.kind !== 'sulfur_crystal',
        shadowRadiusX: p.kind === 'charred_tree' ? 18 : 15,
        render: (ctx, timeMs) => {
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          const sx = Math.round(px0 - camera.x);
          const sy = Math.round(py0 - camera.y);
          ctx.drawImage(sprite, sx, sy, w, h);

          // Pequenas brasas pulsantes na casca das árvores carbonizadas
          if (p.kind === 'charred_tree') {
            const pulse = 0.55 + Math.sin(timeMs * 0.005 + p.phase) * 0.45;
            ctx.globalAlpha = pulse;
            px(ctx, sx + w * 0.46, sy + h - 28, 3, 3, '#ff9f1c');
            px(ctx, sx + w * 0.52, sy + h - 42, 3, 3, '#e63900');
          }
          ctx.restore();
        },
      });
    }

    return entities;
  }

  /**
   * Camada 3 Overhang: Travessas superiores das balizas em "H" (com chifres dourados)
   * e lintel monumental do pórtico oeste, com transparência automática 0.72 ao passar atrás.
   */
  public renderOverhangs(
    ctx: CanvasRenderingContext2D,
    camera: Camera,
    playerPos: { x: number; y: number }
  ): void {
    const pBox = { x: playerPos.x, y: playerPos.y - 6, width: 32, height: 38 };
    const pSortY = playerPos.y + 32;

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    // 1. Lintel do Pórtico Monumental Oeste
    const linW = this.porticoLintelSprite.width * PIXEL_SCALE;
    const linH = this.porticoLintelSprite.height * PIXEL_SCALE;
    const linScreenX = Math.round(this.porticoLintelX - camera.x);
    const linScreenY = Math.round(this.porticoLintelY - camera.y);
    if (linScreenX + linW > -32 && linScreenX < 832 && linScreenY + linH > -32 && linScreenY < 482) {
      const occludes =
        pSortY < this.porticoSouthSortY + 12 &&
        RenderPipeline.boxesOverlap(pBox, {
          x: this.porticoLintelX,
          y: this.porticoLintelY,
          width: linW,
          height: linH,
        });
      ctx.globalAlpha = occludes ? 0.72 : 1;
      ctx.drawImage(this.porticoLintelSprite, linScreenX, linScreenY, linW, linH);
    }

    // 2. Travessas Superiores + Chifres Dourados das duas Balizas em "H"
    const cbW = this.goalCrossbarSprite.width * PIXEL_SCALE;
    const cbH = this.goalCrossbarSprite.height * PIXEL_SCALE;
    for (const gx of [this.westGoalX, this.eastGoalX]) {
      const wx = gx - cbW * 0.5;
      const wy = this.pitchCenterY + this.goalTopPostOffsetY - 54;
      const sx = Math.round(wx - camera.x);
      const sy = Math.round(wy - camera.y);
      if (sx + cbW < -32 || sx > 832 || sy + cbH < -32 || sy > 482) continue;

      const occludes =
        pSortY < this.pitchCenterY + this.goalBotPostOffsetY + 6 &&
        RenderPipeline.boxesOverlap(pBox, { x: wx, y: wy, width: cbW, height: cbH });
      ctx.globalAlpha = occludes ? 0.72 : 1;
      ctx.drawImage(this.goalCrossbarSprite, sx, sy, cbW, cbH);
    }

    ctx.restore();
  }

  /**
   * Camada 4: Brasas incandescentes e cinzas pixel-art a subir lentamente + tonalidade quente alaranjada
   * `rgba(230, 81, 0, 0.08)` ativa suavemente quando Lucky está no Campo de Lava.
   */
  public renderLayer4Embers(
    ctx: CanvasRenderingContext2D,
    camera: Camera,
    viewportW: number,
    viewportH: number,
    activeBiomeZone: BiomeZone,
    timeMs: number,
    deltaMs: number,
    completionState: LavaLandmarkCompletionState = {}
  ): void {
    const isLava = activeBiomeZone === BiomeZone.CAMPO_LAVA;
    const target = isLava ? 1 : 0;
    const rate = Math.min(1, deltaMs / 520);
    this.ambientBlend += (target - this.ambientBlend) * rate;

    if (this.ambientBlend <= 0.01) return;

    const dt = Math.min(0.05, Math.max(0.001, deltaMs / 1000));

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    // 1. Tonalidade atmosférica quente alaranjada (rgba(230, 81, 0, 0.08))
    ctx.fillStyle = `rgba(230, 81, 0, ${(0.08 * this.ambientBlend).toFixed(4)})`;
    ctx.fillRect(0, 0, viewportW, viewportH);

    // 2. Halos sutis sobre braseiros dos totens e géisers (estampa pré-renderizada)
    let haloStamp = cachedLavaTotemHalo;
    if (!haloStamp) {
      haloStamp = document.createElement('canvas');
      haloStamp.width = 68;
      haloStamp.height = 68;
      const hCtx = haloStamp.getContext('2d');
      if (hCtx) {
        const grad = hCtx.createRadialGradient(34, 34, 3, 34, 34, 34);
        grad.addColorStop(0, 'rgba(255, 190, 64, 1)');
        grad.addColorStop(1, 'rgba(230, 81, 0, 0)');
        hCtx.fillStyle = grad;
        hCtx.fillRect(0, 0, 68, 68);
      }
      cachedLavaTotemHalo = haloStamp;
    }
    for (const t of this.totems) {
      const tx = Math.round(t.x - camera.x);
      const ty = Math.round(t.sortY - 76 - camera.y);
      if (tx < -48 || tx > viewportW + 48 || ty < -48 || ty > viewportH + 48) continue;
      const flicker = 0.14 + Math.sin(timeMs * 0.008 + t.phase) * 0.04;
      ctx.globalAlpha = flicker * this.ambientBlend;
      ctx.drawImage(haloStamp, tx - 34, ty - 34);
    }

    // Halo laranja-dourado quente sobre a Forja acesa do Homura
    if (completionState.isBlacksmithComplete) {
      const fx = Math.round(this.forgeCenterX - camera.x);
      const fy = Math.round(this.forgeSortY - 20 - camera.y);
      if (fx > -64 && fx < viewportW + 64 && fy > -64 && fy < viewportH + 64) {
        const pulse = 0.34 + Math.sin(timeMs * 0.009) * 0.08;
        ctx.globalAlpha = pulse * this.ambientBlend;
        ctx.drawImage(haloStamp, fx - 54, fy - 54, 108, 108);
      }
    }

    // Halo luminoso sobre os 3 Caldeirões da Alquimista Kagura
    if (completionState.isAlchemistComplete) {
      const kx = Math.round(this.alchemyBenchCenterX - camera.x);
      const ky = Math.round(this.alchemyBenchSortY - 30 - camera.y);
      if (kx > -72 && kx < viewportW + 72 && ky > -72 && ky < viewportH + 72) {
        const pulse = 0.3 + Math.sin(timeMs * 0.008) * 0.08;
        ctx.globalAlpha = pulse * this.ambientBlend;
        ctx.drawImage(haloStamp, kx - 58, ky - 58, 116, 116);
      }
    }
    ctx.globalAlpha = 1;

    // 3. Partículas pixel-art de brasas incandescentes e cinzas a subir lentamente
    for (let i = 0; i < this.emberParticles.length; i++) {
      const p = this.emberParticles[i];
      p.x += (p.vx + Math.sin(timeMs * 0.002 + p.phase) * 9) * dt;
      p.y += p.vy * dt;

      if (p.y < -12) {
        p.y = viewportH + 10;
        p.x = ((p.x % viewportW) + viewportW) % viewportW;
      }
      if (p.x < -12) p.x += viewportW + 24;
      if (p.x > viewportW + 12) p.x -= viewportW + 24;

      const rx = Math.round(p.x);
      const ry = Math.round(p.y);

      if (p.kind === 'ember') {
        const spark = 0.55 + Math.sin(timeMs * 0.009 + p.phase) * 0.4;
        ctx.globalAlpha = Math.max(0.15, spark * this.ambientBlend);
        ctx.fillStyle = p.color;
        ctx.fillRect(rx, ry, p.size, p.size);
        if (p.size === 3) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(rx + 1, ry + 1, 1, 1);
        }
      } else {
        ctx.globalAlpha = 0.45 * this.ambientBlend;
        ctx.fillStyle = p.color;
        ctx.fillRect(rx, ry, 3, 2);
      }
    }

    ctx.restore();
  }

  // =========================================================================
  // ANIMAÇÕES POR QUADRO (Géisers, Veios de Lava no Vulcão e Braseiros)
  // =========================================================================

  private drawAnimatedGeyser(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    phase: number,
    timeMs: number
  ): void {
    const cycle = ((timeMs * 0.0014 + phase) % (Math.PI * 2)) / (Math.PI * 2); // 0..1
    const erupt = cycle > 0.65 ? Math.sin(((cycle - 0.65) / 0.35) * Math.PI) : 0;

    // Borda de rocha basáltica aquecida
    px(ctx, cx - 30, cy - 18, 60, 36, '#1f1b24');
    px(ctx, cx - 27, cy - 15, 54, 30, '#2f2936');
    px(ctx, cx - 24, cy - 12, 48, 24, '#6d1d0c');

    // Poço de lava líquida (#e63900 -> #ff9f1c -> #ffea00)
    px(ctx, cx - 21, cy - 9, 42, 18, '#e63900');
    const pulseW = 24 + Math.round(Math.sin(timeMs * 0.006 + phase) * 4);
    px(ctx, cx - pulseW * 0.5, cy - 6, pulseW, 12, '#ff9f1c');
    px(ctx, cx - 9, cy - 3, 18, 6, '#ffea00');

    // Borbulhas e jato cíclico de géiser
    if (erupt > 0.05) {
      const jetH = Math.round(erupt * 24);
      px(ctx, cx - 6, cy - 6 - jetH, 12, jetH + 6, '#e63900');
      px(ctx, cx - 4, cy - 4 - jetH, 8, jetH + 2, '#ff9f1c');
      px(ctx, cx - 2, cy - 3 - jetH, 4, Math.max(3, jetH - 4), '#ffea00');
      // Gotículas saltando
      px(ctx, cx - 12, cy - 12 - Math.round(erupt * 16), 3, 3, '#ffea00');
      px(ctx, cx + 9, cy - 10 - Math.round(erupt * 18), 3, 3, '#ff9f1c');
    } else {
      const bubbleX = cx + Math.round(Math.sin(cycle * 14) * 10);
      const bubbleY = cy + Math.round(Math.cos(cycle * 9) * 3);
      px(ctx, bubbleX - 3, bubbleY - 3, 6, 6, '#ffea00');
    }
  }

  private drawVolcanoAnimatedLavaVeins(
    ctx: CanvasRenderingContext2D,
    sx: number,
    sy: number,
    timeMs: number
  ): void {
    const flowStep = Math.floor(timeMs / 170) % 6;

    // Boca fervente no cume da cratera (em torno de sx+168, sy+24)
    const rimPulse = 0.75 + Math.sin(timeMs * 0.006) * 0.25;
    ctx.save();
    ctx.globalAlpha = rimPulse;
    px(ctx, sx + 132, sy + 18, 72, 12, '#e63900');
    px(ctx, sx + 144, sy + 20, 48, 8, '#ff9f1c');
    px(ctx, sx + 156, sy + 22, 24, 4, '#ffea00');
    ctx.restore();

    // 3 fluxos verticais incandescentes descendo pelos canais da rocha basáltica
    const veins = [
      { x: 162, yStart: 30, yEnd: 176, drift: -2 },
      { x: 118, yStart: 54, yEnd: 158, drift: -5 },
      { x: 210, yStart: 50, yEnd: 164, drift: 5 },
    ];
    for (const v of veins) {
      for (let step = 0; step < 12; step++) {
        const y = v.yStart + step * 11;
        if (y > v.yEnd) break;
        const x = sx + v.x + Math.round((step / 12) * v.drift * 3) + ((step % 2) * 3 - 1);
        const isHot = (step + flowStep) % 3 === 0;
        px(ctx, x - 3, sy + y, 9, 10, '#e63900');
        px(ctx, x - 1, sy + y + 1, 5, 8, '#ff9f1c');
        if (isHot) {
          px(ctx, x, sy + y + 2, 3, 5, '#ffea00');
        }
      }
    }
  }

  private drawPixelBrazierFlame(
    ctx: CanvasRenderingContext2D,
    cx: number,
    topY: number,
    phase: number,
    timeMs: number
  ): void {
    const f = Math.floor(timeMs / 140 + phase * 3) % 3;
    const hShift = f === 0 ? 0 : f === 1 ? -3 : 3;

    px(ctx, cx - 9, topY - 3, 18, 9, '#e63900');
    px(ctx, cx - 6 + hShift * 0.5, topY - 9, 12, 12, '#ff9f1c');
    px(ctx, cx - 3 + hShift, topY - 14, 6, 9, '#ffea00');
  }

  private drawForgeFireAndCrucible(
    ctx: CanvasRenderingContext2D,
    sx: number,
    sy: number,
    isLit: boolean,
    timeMs: number
  ): void {
    if (!isLit) {
      // Brasas adormecidas antes de completar a missão do Homura
      px(ctx, sx + 21, sy + 42, 30, 12, '#1f1b24');
      px(ctx, sx + 24, sy + 45, 24, 6, '#4c1d1d');
      px(ctx, sx + 30, sy + 46, 12, 4, '#7f1d1d');
      return;
    }

    // Fornalha acesa em brilho laranja-dourado (#ff5400 -> #ffbd00 -> #fffbeb)
    const flicker = Math.sin(timeMs * 0.012);
    px(ctx, sx + 21, sy + 38, 30, 16, '#9a3412');
    px(ctx, sx + 23, sy + 40, 26, 14, '#ff5400');
    px(ctx, sx + 26, sy + 41 - (flicker > 0 ? 2 : 0), 20, 11, '#ffbd00');
    px(ctx, sx + 30, sy + 44, 12, 7, '#fffbeb');

    // Canal de metal derretido na lateral direita da fornalha
    px(ctx, sx + 52, sy + 48, 12, 9, '#ff5400');
    px(ctx, sx + 54, sy + 50, 8, 5, '#ffbd00');

    // Chaminé soltando fagulhas quentes
    for (let i = 0; i < 3; i++) {
      const cycle = ((timeMs * 0.0022 + i * 0.33) % 1);
      const ey = sy + 6 - Math.round(cycle * 22);
      const ex = sx + 34 + Math.round(Math.sin(cycle * 8 + i) * 5);
      ctx.globalAlpha = 1 - cycle * 0.85;
      px(ctx, ex, ey, 3, 3, i % 2 === 0 ? '#ffbd00' : '#ff5400');
    }
    ctx.globalAlpha = 1;
  }

  private drawAnvilJumpingSparks(
    ctx: CanvasRenderingContext2D,
    sx: number,
    sy: number,
    timeMs: number
  ): void {
    // Lingote incandescente pousado sobre a bigorna
    px(ctx, sx + 12, sy + 3, 12, 5, '#ff5400');
    px(ctx, sx + 14, sy + 4, 8, 3, '#ffbd00');

    // Faíscas saltando da bigorna em arco parabólico
    const strikeCycle = (timeMs * 0.0018) % 1;
    for (let i = 0; i < 6; i++) {
      const p = (strikeCycle + i * 0.16) % 1;
      const angle = -Math.PI * 0.85 + i * 0.34;
      const dist = p * 22;
      const spX = sx + 18 + Math.round(Math.cos(angle) * dist);
      const spY = sy + 3 + Math.round(Math.sin(angle) * dist - Math.sin(p * Math.PI) * 8 + p * 10);
      ctx.globalAlpha = Math.max(0.15, 1 - p);
      px(
        ctx,
        spX,
        spY,
        p < 0.4 ? 3 : 2,
        p < 0.4 ? 3 : 2,
        i % 3 === 0 ? '#fffbeb' : i % 3 === 1 ? '#ffbd00' : '#ff5400'
      );
    }
    ctx.globalAlpha = 1;
  }

  private drawAlchemyBenchFlaskGlow(
    ctx: CanvasRenderingContext2D,
    sx: number,
    sy: number,
    isLit: boolean,
    timeMs: number
  ): void {
    const flasks = [
      { ox: 12, oy: 12, color: '#00f5d4' },
      { ox: 30, oy: 10, color: '#ff4d00' },
      { ox: 48, oy: 12, color: '#00f5d4' },
    ];
    for (let i = 0; i < flasks.length; i++) {
      const f = flasks[i];
      if (!isLit) {
        px(ctx, sx + f.ox, sy + f.oy, 6, 8, '#334155');
      } else {
        const pulse = 0.72 + Math.sin(timeMs * 0.007 + i * 1.4) * 0.28;
        ctx.globalAlpha = pulse;
        px(ctx, sx + f.ox, sy + f.oy, 6, 8, f.color);
        px(ctx, sx + f.ox + 1, sy + f.oy + 1, 2, 3, '#fffbeb');
      }
    }
    ctx.globalAlpha = 1;
  }

  private drawAlchemyCauldronLiquid(
    ctx: CanvasRenderingContext2D,
    sx: number,
    sy: number,
    tint: string,
    phase: number,
    isLit: boolean,
    timeMs: number
  ): void {
    if (!isLit) {
      // Líquido escuro adormecido antes da conclusão
      px(ctx, sx + 9, sy + 9, 18, 6, '#334155');
      px(ctx, sx + 12, sy + 27, 12, 4, '#4c1d1d');
      return;
    }

    // Fogo alquímico sob o caldeirão
    px(ctx, sx + 10, sy + 27, 16, 5, '#ff4d00');
    px(ctx, sx + 13, sy + 28, 10, 3, '#ffbd00');

    // Líquido luminoso ciano-magma pulsante no topo do caldeirão
    const pulse = 0.78 + Math.sin(timeMs * 0.008 + phase) * 0.22;
    ctx.globalAlpha = pulse;
    px(ctx, sx + 8, sy + 8, 20, 7, tint);
    px(ctx, sx + 11, sy + 9, 14, 4, tint === '#00f5d4' ? '#a5f3fc' : '#ffbd00');
    ctx.globalAlpha = 1;

    // 3 bolhas subindo do caldeirão luminoso
    for (let i = 0; i < 3; i++) {
      const p = ((timeMs * 0.0019 + phase * 0.25 + i * 0.33) % 1);
      const bx = sx + 11 + i * 6 + Math.round(Math.sin(p * 6 + phase) * 2);
      const by = sy + 9 - Math.round(p * 18);
      ctx.globalAlpha = Math.max(0.15, 1 - p * 0.85);
      px(
        ctx,
        bx,
        by,
        p < 0.5 ? 4 : 3,
        p < 0.5 ? 4 : 3,
        i % 2 === 0 ? tint : '#fffbeb'
      );
    }
    ctx.globalAlpha = 1;
  }

  // =========================================================================
  // BUILDERS DE SPRITES OFFSCREEN PIXEL-ART 16-BITS (16px = 48px)
  // =========================================================================

  /**
   * Campo retangular de Rugby em terra vulcânica compactada (#3d3138) com linhas brancas/douradas (#f1c40f)
   * e bola oval pixel-art no centro (128x72 px internos -> 384x216 px).
   */
  private buildRugbyPitchSprite(): HTMLCanvasElement {
    const W = 128;
    const H = 72;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Moldura externa em pedra vulcânica escura
    px(ctx, 0, 0, W, H, '#1f1b24');
    px(ctx, 2, 2, W - 4, H - 4, '#2f2936');

    // Campo em terra vulcânica compactada (#3d3138) com faixas alternadas
    px(ctx, 4, 4, W - 8, H - 8, '#3d3138');
    for (let x = 16; x < W - 16; x += 16) {
      px(ctx, x, 5, 8, H - 10, '#463840');
    }

    // Zonas de Ensaio (Try Zones) nas extremidades Oeste e Leste com destaque avermelhado
    px(ctx, 5, 5, 13, H - 10, '#4e2729');
    px(ctx, W - 18, 5, 13, H - 10, '#4e2729');
    for (let y = 8; y < H - 10; y += 8) {
      px(ctx, 7, y, 9, 2, '#f1c40f');
      px(ctx, W - 16, y, 9, 2, '#f1c40f');
    }

    // Linhas laterais e de fundo brancas com filete dourado (#f1c40f)
    px(ctx, 4, 4, W - 8, 2, '#f8fafc');
    px(ctx, 4, H - 6, W - 8, 2, '#f8fafc');
    px(ctx, 4, 4, 2, H - 8, '#f8fafc');
    px(ctx, W - 6, 4, 2, H - 8, '#f8fafc');

    px(ctx, 3, 3, W - 6, 1, '#f1c40f');
    px(ctx, 3, H - 4, W - 6, 1, '#f1c40f');

    // Linhas de Try Line (brancas + filete dourado)
    px(ctx, 18, 5, 2, H - 10, '#f8fafc');
    px(ctx, W - 20, 5, 2, H - 10, '#f8fafc');
    px(ctx, 17, 5, 1, H - 10, '#f1c40f');
    px(ctx, W - 18, 5, 1, H - 10, '#f1c40f');

    // Linhas tracejadas de 22m
    for (let y = 7; y < H - 7; y += 6) {
      px(ctx, 38, y, 1, 3, '#cbd5e1');
      px(ctx, W - 39, y, 1, 3, '#cbd5e1');
    }

    // Linha de meio-campo e círculo central dourado Oni
    px(ctx, 63, 5, 2, H - 10, '#f1c40f');
    px(ctx, 56, 30, 16, 12, '#2d2228');
    px(ctx, 57, 29, 14, 1, '#f1c40f');
    px(ctx, 57, 42, 14, 1, '#f1c40f');
    px(ctx, 56, 31, 1, 10, '#f1c40f');
    px(ctx, 71, 31, 1, 10, '#f1c40f');

    // Bola oval de Rugby pixel-art pousada no centro
    px(ctx, 60, 34, 8, 4, '#5d2e14');
    px(ctx, 61, 33, 6, 6, '#8d4925');
    px(ctx, 62, 34, 4, 3, '#c67d3b');
    px(ctx, 63, 34, 2, 1, '#f8fafc'); // costura branca

    return canvas;
  }

  /**
   * Poste vertical inferior de ferro forjado escuro (#1e272e) da baliza de Rugby (6x18 px internos).
   */
  private buildGoalPostBaseSprite(): HTMLCanvasElement {
    const W = 6;
    const H = 18;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Base acolchoada protetora Oni (vermelho + dourado)
    px(ctx, 0, H - 7, 6, 7, '#7f1d1d');
    px(ctx, 1, H - 6, 4, 5, '#c0392b');
    px(ctx, 1, H - 7, 4, 1, '#f1c40f');

    // Poste de ferro forjado escuro (#1e272e)
    px(ctx, 2, 0, 2, H - 7, '#1e272e');
    px(ctx, 2, 0, 1, H - 7, '#475569');

    return canvas;
  }

  /**
   * Travessa superior da baliza em "H" com chifres dourados (8x34 px internos -> Camada 3 Overhang).
   */
  private buildGoalCrossbarSprite(): HTMLCanvasElement {
    const W = 8;
    const H = 34;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Prolongamentos verticais superiores + Chifres dourados nas pontas
    px(ctx, 3, 2, 2, H - 4, '#1e272e');
    px(ctx, 3, 2, 1, H - 4, '#64748b');

    // Chifres Oni dourados no topo e na base visual da travessa
    px(ctx, 1, 0, 6, 3, '#f1c40f');
    px(ctx, 2, 0, 2, 2, '#fef08a');
    px(ctx, 1, H - 3, 6, 3, '#f1c40f');
    px(ctx, 2, H - 3, 2, 2, '#fef08a');

    // Travessa horizontal central de ferro forjado + emblema central dourado
    px(ctx, 2, 15, 4, 4, '#1e272e');
    px(ctx, 3, 16, 2, 2, '#f1c40f');

    return canvas;
  }

  /**
   * Pilar de basalto e ferro do Pórtico Monumental Oeste (12x26 px internos).
   */
  private buildPorticoPillarSprite(): HTMLCanvasElement {
    const W = 12;
    const H = 26;
    const { canvas, ctx } = createPixelBuffer(W, H);

    px(ctx, 1, H - 6, 10, 6, '#1f1b24');
    px(ctx, 2, H - 5, 8, 4, '#2f2936');
    px(ctx, 3, 2, 6, H - 7, '#7f1d1d');
    px(ctx, 4, 2, 4, H - 7, '#c0392b');
    // Anéis metálicos e rebites dourados
    px(ctx, 2, 4, 8, 2, '#1e272e');
    px(ctx, 2, 14, 8, 2, '#1e272e');
    px(ctx, 5, 4, 2, 2, '#f1c40f');
    px(ctx, 5, 14, 2, 2, '#f1c40f');

    return canvas;
  }

  /**
   * Lintel Monumental do Pórtico Oeste decorado com chifres dourados (18x52 px internos -> Overhang).
   */
  private buildPorticoLintelSprite(): HTMLCanvasElement {
    const W = 18;
    const H = 52;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Vigas principais verticais em perspectiva top-down ligando os dois pilares
    px(ctx, 4, 2, 10, H - 4, '#1e272e');
    px(ctx, 6, 4, 6, H - 8, '#991b1b');
    px(ctx, 8, 4, 2, H - 8, '#c0392b');

    // Brasão central com chifres dourados dos Oni
    px(ctx, 2, 20, 14, 12, '#1f1b24');
    px(ctx, 4, 22, 10, 8, '#f1c40f');
    px(ctx, 6, 24, 6, 4, '#c0392b');
    px(ctx, 3, 17, 3, 4, '#fef08a');
    px(ctx, 3, 31, 3, 4, '#fef08a');

    return canvas;
  }

  /**
   * Tambor de guerra Taiko gigante (14x14 px internos -> 42x42 px).
   */
  private buildTaikoDrumSprite(): HTMLCanvasElement {
    const W = 14;
    const H = 14;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Suporte de madeira escura
    px(ctx, 2, 9, 10, 4, '#2d1c15');
    px(ctx, 3, 10, 8, 2, '#5d4037');

    // Corpo bojo do tambor Taiko com tachas douradas
    px(ctx, 1, 4, 12, 7, '#4a2511');
    px(ctx, 2, 3, 10, 7, '#7c3f1c');
    // Pele esticada do tambor
    px(ctx, 3, 1, 8, 6, '#f5e6c8');
    px(ctx, 4, 2, 6, 4, '#fef3c7');
    // Símbolo Mitsudomoe vermelho no centro da pele
    px(ctx, 6, 3, 2, 2, '#c0392b');
    // Tachas douradas
    for (let x = 2; x <= 11; x += 3) {
      px(ctx, x, 7, 1, 1, '#f1c40f');
    }

    return canvas;
  }

  /**
   * Clava de ferro tradicional Kanabō cravada no solo (8x16 px internos -> 24x48 px).
   */
  private buildKanaboClubSprite(): HTMLCanvasElement {
    const W = 8;
    const H = 16;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Pedra/terra revolvida na base
    px(ctx, 1, 13, 6, 3, '#2f2936');
    // Cabo fino embaixo engrossando para o topo metálico
    px(ctx, 3, 9, 2, 5, '#475569');
    px(ctx, 2, 2, 4, 8, '#1e272e');
    px(ctx, 3, 2, 2, 8, '#64748b');
    // Tachões metálicos salientes
    px(ctx, 1, 3, 1, 1, '#e2e8f0');
    px(ctx, 6, 4, 1, 1, '#e2e8f0');
    px(ctx, 1, 6, 1, 1, '#e2e8f0');
    px(ctx, 6, 7, 1, 1, '#e2e8f0');
    px(ctx, 3, 1, 2, 1, '#f1c40f');

    return canvas;
  }

  /**
   * Encosta escalonada do Vulcão Ativo (112x80 px internos -> 336x240 px).
   */
  private buildVolcanoBaseSprite(): HTMLCanvasElement {
    const W = 112;
    const H = 80;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Corpo piramidal escalonado em basalto escuro (#1f1b24, #2f2936)
    for (let y = 8; y < H; y++) {
      const progress = (y - 8) / (H - 8);
      const halfW = Math.round(20 + progress * 34);
      const x = Math.round(W * 0.5 - halfW);
      const w = halfW * 2;
      const isLedge = y === 28 || y === 50 || y === 68;
      px(ctx, x, y, w, 1, isLedge ? '#141118' : '#1f1b24');
      px(ctx, x + 3, y, Math.max(0, w - 8), 1, '#2f2936');
      // Iluminação oblíqua 120° na face oeste da encosta
      px(ctx, x + 3, y, Math.max(0, Math.floor(w * 0.32)), 1, '#3e3647');
    }

    // Dentes de rocha na cratera superior
    for (let x = 36; x <= 74; x += 6) {
      px(ctx, x, 5, 4, 4, '#1f1b24');
      px(ctx, x + 1, 5, 2, 3, '#3e3647');
    }

    // Poça de magma na base onde os fluxos desembocam
    px(ctx, 34, H - 6, 44, 5, '#1f1b24');
    px(ctx, 38, H - 5, 36, 3, '#6d1d0c');

    return canvas;
  }

  /**
   * Pilar Totem esculpido com máscara tradicional do Oni Vermelho (#c0392b) ou Azul (#2980b9)
   * e braseiro no topo (16x28 px internos -> 48x84 px).
   */
  private buildOniTotemSprite(variant: 'red' | 'blue'): HTMLCanvasElement {
    const W = 16;
    const H = 28;
    const { canvas, ctx } = createPixelBuffer(W, H);

    const primary = variant === 'red' ? '#c0392b' : '#2980b9';
    const dark = variant === 'red' ? '#7f1d1d' : '#1b4f72';
    const light = variant === 'red' ? '#e74c3c' : '#5dade2';

    // Pedestal e coluna de basalto escuro
    px(ctx, 2, H - 5, 12, 5, '#1f1b24');
    px(ctx, 3, H - 4, 10, 3, '#2f2936');
    px(ctx, 4, 14, 8, H - 18, '#2f2936');
    px(ctx, 5, 14, 3, H - 18, '#475569');

    // Máscara Tradicional Oni (chifres dourados, sobrancelhas ferozes, presas brancas)
    px(ctx, 2, 6, 12, 10, dark);
    px(ctx, 3, 7, 10, 8, primary);
    px(ctx, 4, 7, 4, 4, light);
    // Chifres
    px(ctx, 3, 4, 2, 3, '#f1c40f');
    px(ctx, 11, 4, 2, 3, '#f1c40f');
    // Olhos dourados brilhantes
    px(ctx, 5, 9, 2, 2, '#fef08a');
    px(ctx, 9, 9, 2, 2, '#fef08a');
    // Presas e boca carrancuda
    px(ctx, 5, 12, 6, 2, '#1e272e');
    px(ctx, 5, 12, 1, 2, '#ffffff');
    px(ctx, 10, 12, 1, 2, '#ffffff');

    // Taça de ferro do braseiro no topo
    px(ctx, 3, 2, 10, 3, '#1e272e');
    px(ctx, 4, 2, 8, 2, '#475569');

    return canvas;
  }

  /**
   * Árvores carbonizadas retorcidas (#1a1615) em 2 variações (16x26 / 18x32 px internos).
   */
  private buildCharredTreeSprite(variant: 0 | 1): HTMLCanvasElement {
    const W = variant === 0 ? 16 : 18;
    const H = variant === 0 ? 26 : 32;
    const { canvas, ctx } = createPixelBuffer(W, H);

    const cx = Math.floor(W * 0.5);

    // Raízes retorcidas no solo
    px(ctx, cx - 5, H - 3, 10, 3, '#1a1615');
    px(ctx, cx - 3, H - 6, 6, 4, '#241e1d');

    // Tronco sinuoso queimado
    for (let y = 7; y < H - 3; y++) {
      const sway = Math.round(Math.sin(y * 0.35 + variant) * 1.4);
      px(ctx, cx - 2 + sway, y, 4, 1, '#1a1615');
      px(ctx, cx - 1 + sway, y, 2, 1, '#2c2524');
    }

    // Galhos secos apontando para o céu
    px(ctx, cx - 6, 8, 5, 2, '#1a1615');
    px(ctx, cx - 7, 5, 2, 4, '#1a1615');
    px(ctx, cx + 2, 10, 5, 2, '#1a1615');
    px(ctx, cx + 5, 6, 2, 5, '#1a1615');
    px(ctx, cx - 1, 2, 2, 6, '#1a1615');

    // Fissuras internas com brasa fraca
    px(ctx, cx, H - 11, 1, 3, '#c0392b');
    px(ctx, cx - 1, 11, 1, 2, '#e63900');

    return canvas;
  }

  /**
   * Aglomerado de cristais de enxofre amarelo vibrante (#f4d03f) sobre rocha escura (14x16 px internos).
   */
  private buildSulfurCrystalSprite(): HTMLCanvasElement {
    const W = 14;
    const H = 16;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Base basáltica
    px(ctx, 2, 12, 10, 4, '#1f1b24');
    px(ctx, 3, 11, 8, 3, '#2f2936');

    // Três pontas hexagonais de enxofre (#b7950b, #f4d03f, #fef9e7)
    // Cristal esquerdo
    px(ctx, 2, 6, 3, 6, '#b7950b');
    px(ctx, 3, 6, 2, 5, '#f4d03f');
    px(ctx, 3, 5, 1, 1, '#fef9e7');
    // Cristal central alto
    px(ctx, 5, 2, 4, 10, '#d4ac0d');
    px(ctx, 6, 2, 2, 9, '#f4d03f');
    px(ctx, 6, 1, 2, 2, '#fef9e7');
    // Cristal direito
    px(ctx, 9, 5, 3, 7, '#b7950b');
    px(ctx, 9, 5, 2, 6, '#f4d03f');
    px(ctx, 10, 4, 1, 1, '#fef9e7');

    return canvas;
  }

  /**
   * Rocha basáltica pontiaguda (14x18 px internos -> 42x54 px).
   */
  private buildBasaltSpireSprite(): HTMLCanvasElement {
    const W = 14;
    const H = 18;
    const { canvas, ctx } = createPixelBuffer(W, H);

    px(ctx, 2, 13, 10, 5, '#1f1b24');
    px(ctx, 3, 7, 8, 9, '#2f2936');
    px(ctx, 5, 2, 4, 12, '#1f1b24');
    px(ctx, 5, 3, 2, 11, '#4a4254');
    px(ctx, 9, 8, 3, 6, '#2f2936');

    return canvas;
  }

  /**
   * Tabuleiro vertical da Ponte de Obsidiana (#2c3e50) com rebordos avermelhados (48x48 px internos).
   */
  private buildObsidianVerticalDeckSprite(): HTMLCanvasElement {
    const W = 48;
    const H = 48;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Rebordos térmicos avermelhados externos
    px(ctx, 2, 0, W - 4, H, '#7f1d1d');
    px(ctx, 3, 0, W - 6, H, '#c0392b');
    // Lajes de pedra vulcânica escura (#2c3e50)
    px(ctx, 5, 0, W - 10, H, '#1a252f');
    for (let y = 0; y < H; y += 6) {
      px(ctx, 6, y + 1, W - 12, 4, '#2c3e50');
      px(ctx, 7, y + 1, W - 14, 1, '#466078');
    }

    return canvas;
  }

  private buildObsidianVerticalRailSprite(): HTMLCanvasElement {
    const W = 6;
    const H = 48;
    const { canvas, ctx } = createPixelBuffer(W, H);

    px(ctx, 1, 0, 4, H, '#1f1b24');
    px(ctx, 2, 1, 2, H - 2, '#34495e');
    // Pilaretes de pedra com brasas nas pontas
    for (const py of [2, 22, H - 8]) {
      px(ctx, 0, py, 6, 6, '#1f1b24');
      px(ctx, 1, py + 1, 4, 4, '#2c3e50');
      px(ctx, 2, py + 2, 2, 2, '#e63900');
    }

    return canvas;
  }

  /**
   * Tabuleiro horizontal da Ponte de Obsidiana (#2c3e50) com rebordos avermelhados (48x48 px internos).
   */
  private buildObsidianHorizontalDeckSprite(): HTMLCanvasElement {
    const W = 48;
    const H = 48;
    const { canvas, ctx } = createPixelBuffer(W, H);

    px(ctx, 0, 2, W, H - 4, '#7f1d1d');
    px(ctx, 0, 3, W, H - 6, '#c0392b');
    px(ctx, 0, 5, W, H - 10, '#1a252f');
    for (let x = 0; x < W; x += 6) {
      px(ctx, x + 1, 6, 4, H - 12, '#2c3e50');
      px(ctx, x + 1, 7, 1, H - 14, '#466078');
    }

    return canvas;
  }

  private buildObsidianHorizontalRailSprite(): HTMLCanvasElement {
    const W = 48;
    const H = 6;
    const { canvas, ctx } = createPixelBuffer(W, H);

    px(ctx, 0, 1, W, 4, '#1f1b24');
    px(ctx, 1, 2, W - 2, 2, '#34495e');
    for (const bx of [2, 22, W - 8]) {
      px(ctx, bx, 0, 6, 6, '#1f1b24');
      px(ctx, bx + 1, 1, 4, 4, '#2c3e50');
      px(ctx, bx + 2, 2, 2, 2, '#e63900');
    }

    return canvas;
  }

  /**
   * Forja vulcânica de pedra escura e ferro para o Ferreiro Homura (24x22 px internos -> 72x66 px).
   */
  private buildForgeBaseSprite(): HTMLCanvasElement {
    const W = 24;
    const H = 22;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Chaminé de basalto
    px(ctx, 7, 1, 10, 8, '#1f1b24');
    px(ctx, 8, 2, 8, 6, '#3e3647');
    px(ctx, 6, 0, 12, 2, '#141118');

    // Corpo da fornalha em pedra obsidiana e tijolos refratários
    px(ctx, 2, 8, 20, 13, '#1f1b24');
    px(ctx, 3, 9, 18, 11, '#2f2936');
    px(ctx, 4, 10, 16, 2, '#475569');

    // Arco da boca da fornalha
    px(ctx, 6, 12, 12, 8, '#141118');
    px(ctx, 7, 11, 10, 2, '#7f1d1d');

    // Fole lateral esquerdo de madeira e couro vermelho
    px(ctx, 0, 13, 3, 6, '#5d2e14');
    px(ctx, 1, 14, 2, 4, '#c0392b');

    // Calha lateral direita para metal derretido
    px(ctx, 17, 15, 5, 5, '#1e272e');
    px(ctx, 18, 16, 3, 3, '#334155');

    return canvas;
  }

  /**
   * Bigorna de ferro forjado sobre cepo de pedra vulcânica (12x10 px internos -> 36x30 px).
   */
  private buildAnvilSprite(): HTMLCanvasElement {
    const W = 12;
    const H = 10;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Cepo de base
    px(ctx, 2, 6, 8, 4, '#3e2723');
    px(ctx, 3, 6, 6, 3, '#5d4037');

    // Corpo metálico da bigorna
    px(ctx, 4, 4, 4, 3, '#1e272e');
    px(ctx, 1, 2, 10, 2, '#334155');
    px(ctx, 2, 1, 8, 2, '#64748b');
    px(ctx, 0, 2, 2, 1, '#94a3b8'); // chifre da bigorna

    return canvas;
  }

  /**
   * Campo Tático de Treino de Rugby em cinza vulcânica com grelha de giz branco (48x32 px internos -> 144x96 px).
   */
  private buildTrainingPitchSprite(): HTMLCanvasElement {
    const W = 48;
    const H = 32;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Moldura de pedra basáltica
    px(ctx, 0, 0, W, H, '#1f1b24');
    px(ctx, 1, 1, W - 2, H - 2, '#2f2936');

    // Relvado de cinzas compactadas
    px(ctx, 2, 2, W - 4, H - 4, '#362e36');
    px(ctx, 3, 3, W - 6, H - 6, '#3f363f');

    // Linhas externas de giz branco
    px(ctx, 3, 3, W - 6, 1, '#f8fafc');
    px(ctx, 3, H - 4, W - 6, 1, '#f8fafc');
    px(ctx, 3, 3, 1, H - 6, '#f8fafc');
    px(ctx, W - 4, 3, 1, H - 6, '#f8fafc');

    // Grelha tática de frações (colunas e linhas tracejadas)
    for (let y = 4; y < H - 4; y += 2) {
      px(ctx, 16, y, 1, 1, '#cbd5e1');
      px(ctx, 31, y, 1, 1, '#cbd5e1');
    }
    for (let x = 4; x < W - 4; x += 2) {
      px(ctx, x, 11, 1, 1, '#cbd5e1');
      px(ctx, x, 20, 1, 1, '#cbd5e1');
    }

    // Marcas táticas X e O em giz
    px(ctx, 9, 7, 1, 1, '#ffbd00');
    px(ctx, 11, 7, 1, 1, '#ffbd00');
    px(ctx, 10, 8, 1, 1, '#ffbd00');
    px(ctx, 37, 24, 3, 3, '#f8fafc');
    px(ctx, 38, 25, 1, 1, '#3f363f');

    return canvas;
  }

  /**
   * Espiritinho de Brasa aprendiz de Rugby (10x12 px internos -> 30x36 px).
   */
  private buildTrainingEmberSprite(): HTMLCanvasElement {
    const W = 10;
    const H = 12;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Chifrezinhos / chama de brasa no topo
    px(ctx, 4, 0, 2, 2, '#ffbd00');
    px(ctx, 3, 1, 4, 2, '#ff5400');

    // Cabeça e bandolete de treino Oni
    px(ctx, 2, 3, 6, 4, '#ea580c');
    px(ctx, 2, 3, 6, 1, '#c0392b');
    // Olhos brilhantes
    px(ctx, 3, 5, 1, 1, '#fffbeb');
    px(ctx, 6, 5, 1, 1, '#fffbeb');

    // Camisola de rugby listrada + perninhas
    px(ctx, 2, 7, 6, 3, '#1e293b');
    px(ctx, 3, 8, 4, 1, '#ffbd00');
    px(ctx, 3, 10, 1, 2, '#431407');
    px(ctx, 6, 10, 1, 2, '#431407');

    return canvas;
  }

  /**
   * Bancada de pedra obsidiana com frascos de alquimia da Kagura (22x14 px internos -> 66x42 px).
   */
  private buildAlchemyBenchSprite(): HTMLCanvasElement {
    const W = 22;
    const H = 14;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Pernas de pedra vulcânica escura
    px(ctx, 2, 7, 3, 7, '#1f1b24');
    px(ctx, 17, 7, 3, 7, '#1f1b24');
    px(ctx, 3, 8, 2, 5, '#2f2936');
    px(ctx, 17, 8, 2, 5, '#2f2936');

    // Tampo de obsidiana com filete ciano
    px(ctx, 1, 5, 20, 4, '#1e293b');
    px(ctx, 2, 6, 18, 2, '#475569');

    // Silhueta dos 3 frascos de vidro sobre a bancada
    px(ctx, 3, 2, 4, 4, '#0f172a');
    px(ctx, 4, 1, 2, 1, '#94a3b8');
    px(ctx, 9, 1, 4, 5, '#0f172a');
    px(ctx, 10, 0, 2, 1, '#94a3b8');
    px(ctx, 15, 2, 4, 4, '#0f172a');
    px(ctx, 16, 1, 2, 1, '#94a3b8');

    return canvas;
  }

  /**
   * Caldeirão alquímico de ferro e obsidiana (12x12 px internos -> 36x36 px).
   */
  private buildAlchemyCauldronSprite(): HTMLCanvasElement {
    const W = 12;
    const H = 12;
    const { canvas, ctx } = createPixelBuffer(W, H);

    // Base com pedras de apoio
    px(ctx, 2, 9, 8, 3, '#1f1b24');
    // Bojo de ferro forjado escuro
    px(ctx, 1, 4, 10, 6, '#1e293b');
    px(ctx, 2, 5, 8, 4, '#334155');
    // Borda superior do caldeirão
    px(ctx, 1, 2, 10, 2, '#0f172a');
    px(ctx, 2, 2, 8, 1, '#64748b');

    return canvas;
  }
}
