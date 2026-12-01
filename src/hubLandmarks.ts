/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BiomeType, Camera, NPC } from './types';
import { EntityHitbox, YSortableEntity } from './renderPipeline';

export interface PedestalDefinition {
  id: string;
  biome: BiomeType;
  championName: string;
  sportLabel: string;
  accentColor: string;
  x: number;
  sortY: number;
}

export interface TeamBannerDefinition {
  id: string;
  teamName: string;
  emblem: 'ushi' | 'karasu' | 'inari' | 'kappa';
  primaryColor: string;
  trimColor: string;
  x: number;
  sortY: number;
  phase: number;
}

export interface HubColliderBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ShrineInteractiveTarget {
  id: string;
  kind: 'SHRINE_ALTAR' | 'SHRINE_GUARDIAN' | 'TIME_ATTACK_HOST';
  worldX: number;
  worldY: number;
  promptYOffset: number;
  radius: number;
  actionLabel: string;
  npc: NPC;
}

const PIXEL_SCALE = 3; // 16px internal pixel grid = 48px tile world size
let cachedHubGoldHalo: HTMLCanvasElement | null = null;
let cachedHubFlameHalo: HTMLCanvasElement | null = null;
const cachedChampionHalos: Map<string, HTMLCanvasElement> = new Map();

function getChampionHaloCanvas(color: string): HTMLCanvasElement {
  const existing = cachedChampionHalos.get(color);
  if (existing) return existing;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const hCtx = c.getContext('2d');
  if (hCtx) {
    const g = hCtx.createRadialGradient(32, 32, 4, 32, 32, 32);
    g.addColorStop(0, `${color}88`);
    g.addColorStop(0.55, `${color}30`);
    g.addColorStop(1, `${color}00`);
    hCtx.fillStyle = g;
    hCtx.fillRect(0, 0, 64, 64);
  }
  cachedChampionHalos.set(color, c);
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
 * Monumentos icónicos pixel-art 16-bits da Praça Central (HUB_CENTRAL, tiles x: 55-65, y: 40-50):
 * - Grande Portal Torii Vermelho em 3 partes (pilares na Camada 2, travessa na Camada 3)
 * - 4 Bandeiras Nobori animadas das equipas (Ushi, Karasu, Inari, Kappa)
 * - Santuário Circular dos 7 Pergaminhos (Altar Central, Guardião do Santuário, Semicírculo dos 7 Pedestais e Coluna de Luz 7/7)
 * - Medalhão circular em mosaico com bússola de 8 pontas no centro (60, 45)
 * - 4 Lanternas Tōrō (#ff9f43) e 4 Cerejeiras Sakura (#ffb7c5, #ff8fa3)
 */
export class HubLandmarksManager {
  private readonly tileSize = 48;

  // Coordenadas centrais exatas da praça (tile 60, 45)
  public readonly plazaCenterX = 60 * 48 + 24; // 2904
  public readonly plazaCenterY = 45 * 48 + 24; // 2184

  // Altar Sagrado dos 7 Pergaminhos (no foco do semicírculo dos pedestais)
  public readonly shrineAltarPos = {
    x: 60 * 48 + 24 - 27, // 2877 (sprite 54px -> centro exato 2904)
    sortY: 2080,
  };

  // Guardião do Santuário junto ao Altar
  public readonly shrineGuardianPos = {
    x: 2962,
    sortY: 2078,
  };

  // Cronometrista Tokei + Placa de Contrarrelógio na Praça Central (ala leste da praça, livre de NPCs)
  public readonly timeAttackHostPos = {
    x: 3074,
    sortY: 2244,
  };

  // Sprites offscreen 16-bits em cache
  private medallionSprite: HTMLCanvasElement;
  private sanctuaryTerraceSprite: HTMLCanvasElement;
  private shrineAltarSprite: HTMLCanvasElement;
  private shrineGuardianSprite: HTMLCanvasElement;
  private timeAttackHostSprite: HTMLCanvasElement;
  private toriiLeftPillarSprite: HTMLCanvasElement;
  private toriiRightPillarSprite: HTMLCanvasElement;
  private toriiOverheadSprite: HTMLCanvasElement;
  private pedestalLockedSprite: HTMLCanvasElement;
  private pedestalUnlockedSprite: HTMLCanvasElement;
  private scrollOpenSprite: HTMLCanvasElement;
  private toroLanternSprite: HTMLCanvasElement;
  private sakuraTreeSprite: HTMLCanvasElement;
  private bannerSprites: Record<TeamBannerDefinition['emblem'], HTMLCanvasElement>;

  private readonly pedestals: PedestalDefinition[];
  private readonly banners: TeamBannerDefinition[];
  private readonly lanterns: { id: string; x: number; sortY: number; phase: number }[];
  private readonly sakuras: { id: string; x: number; sortY: number }[];
  private readonly toriiPillars: { id: string; x: number; sortY: number; isRight: boolean }[];
  private readonly toriiOverheadBounds = {
    x: 2772,
    y: 1806,
    width: 264,
    height: 66,
  };

  private readonly hitboxes: HubColliderBox[] = [];

  constructor() {
    this.medallionSprite = this.buildMedallionSprite();
    this.sanctuaryTerraceSprite = this.buildSanctuaryTerraceSprite();
    this.shrineAltarSprite = this.buildShrineAltarSprite();
    this.shrineGuardianSprite = this.buildShrineGuardianSprite();
    this.timeAttackHostSprite = this.buildTimeAttackHostSprite();
    this.toriiLeftPillarSprite = this.buildToriiPillarSprite(false);
    this.toriiRightPillarSprite = this.buildToriiPillarSprite(true);
    this.toriiOverheadSprite = this.buildToriiOverheadSprite();
    this.pedestalLockedSprite = this.buildPedestalSprite(false);
    this.pedestalUnlockedSprite = this.buildPedestalSprite(true);
    this.scrollOpenSprite = this.buildOpenScrollSprite();
    this.toroLanternSprite = this.buildToroLanternSprite();
    this.sakuraTreeSprite = this.buildSakuraSprite();

    this.bannerSprites = {
      ushi: this.buildNoboriSprite('#2980b9', '#1b4f72', '#5dade2', 'ushi'),
      karasu: this.buildNoboriSprite('#c0392b', '#78281f', '#e74c3c', 'karasu'),
      inari: this.buildNoboriSprite('#f39c12', '#9a7d0a', '#f7dc6f', 'inari'),
      kappa: this.buildNoboriSprite('#27ae60', '#186a3b', '#58d68d', 'kappa'),
    };

    // 1. Grande Portal Torii na entrada norte da praça (eixo col 60, vão central totalmente livre)
    this.toriiPillars = [
      { id: 'hub_torii_pillar_left', x: 2794, sortY: 1938, isRight: false },
      { id: 'hub_torii_pillar_right', x: 2972, sortY: 1938, isRight: true },
    ];

    // 2. Semicírculo dos 7 Pedestais em arco amplo emoldurando o Totem Guia (60, 42) entre y: 40-43
    const arcSpecs: Omit<PedestalDefinition, 'x' | 'sortY'>[] = [
      { id: 'pedestal_bambu', biome: 'BAMBU', championName: 'Tengu', sportLabel: 'Ping Pong', accentColor: '#22c55e' },
      { id: 'pedestal_skate', biome: 'CIDADE_SKATE', championName: 'Tanuki', sportLabel: 'Skate', accentColor: '#a855f7' },
      { id: 'pedestal_neve', biome: 'NEVE', championName: 'Fukuro', sportLabel: 'Escalada', accentColor: '#38bdf8' },
      { id: 'pedestal_lava', biome: 'LAVA', championName: 'Irmãos Oni', sportLabel: 'Rugby', accentColor: '#ef4444' },
      { id: 'pedestal_agua', biome: 'PALACIO_AGUA', championName: 'Otohime', sportLabel: 'Nado', accentColor: '#3b82f6' },
      { id: 'pedestal_lotus', biome: 'LAGO_LOTUS', championName: 'Yoichi', sportLabel: 'Arquearia', accentColor: '#14b8a6' },
      { id: 'pedestal_deserto', biome: 'DESERTO', championName: 'Kijimuna', sportLabel: 'Maratona', accentColor: '#f59e0b' },
    ];

    const arcCenterX = this.plazaCenterX;
    const arcCenterY = 43.3 * this.tileSize; // 2078.4
    const arcRx = 188;
    const arcRy = 104;
    const startAngle = (-166 * Math.PI) / 180;
    const endAngle = (-14 * Math.PI) / 180;

    this.pedestals = arcSpecs.map((spec, idx) => {
      const t = idx / (arcSpecs.length - 1);
      const angle = startAngle + (endAngle - startAngle) * t;
      const cx = Math.round(arcCenterX + Math.cos(angle) * arcRx);
      const cy = Math.round(arcCenterY + Math.sin(angle) * arcRy);
      return {
        ...spec,
        x: cx - 21, // sprite width = 42
        sortY: cy,
      };
    });

    // 3. As 4 Bandeiras Nobori nos quatro cantos da praça (x: 55-65, y: 40-50)
    this.banners = [
      {
        id: 'hub_banner_nw_ushi',
        teamName: 'Equipa Azul · Ushi',
        emblem: 'ushi',
        primaryColor: '#2980b9',
        trimColor: '#85c1e9',
        x: 56 * 48 - 12,
        sortY: 41 * 48 + 18,
        phase: 0.2,
      },
      {
        id: 'hub_banner_ne_karasu',
        teamName: 'Equipa Vermelha · Karasu',
        emblem: 'karasu',
        primaryColor: '#c0392b',
        trimColor: '#f1948a',
        x: 64 * 48 + 12,
        sortY: 41 * 48 + 18,
        phase: 1.7,
      },
      {
        id: 'hub_banner_sw_inari',
        teamName: 'Equipa Amarela · Inari',
        emblem: 'inari',
        primaryColor: '#f39c12',
        trimColor: '#f9e79f',
        x: 56 * 48 - 12,
        sortY: 48 * 48 + 30,
        phase: 3.1,
      },
      {
        id: 'hub_banner_se_kappa',
        teamName: 'Equipa Verde · Kappa',
        emblem: 'kappa',
        primaryColor: '#27ae60',
        trimColor: '#82e0aa',
        x: 64 * 48 + 12,
        sortY: 48 * 48 + 30,
        phase: 4.5,
      },
    ];

    // 4. Quatro lanternas japonesas Tōrō ao redor da área central da praça
    this.lanterns = [
      { id: 'hub_toro_nw', x: 57 * 48 + 12, sortY: 43 * 48 + 30, phase: 0.4 },
      { id: 'hub_toro_ne', x: 63 * 48, sortY: 43 * 48 + 30, phase: 1.9 },
      { id: 'hub_toro_sw', x: 57 * 48 + 12, sortY: 47 * 48 + 18, phase: 3.3 },
      { id: 'hub_toro_se', x: 63 * 48, sortY: 47 * 48 + 18, phase: 4.8 },
    ];

    // 5. Quatro cerejeiras Sakura a emoldurar os limites da praça
    this.sakuras = [
      { id: 'hub_sakura_nw', x: 55 * 48 - 10, sortY: 42 * 48 + 32 },
      { id: 'hub_sakura_ne', x: 65 * 48 - 22, sortY: 42 * 48 + 32 },
      { id: 'hub_sakura_sw', x: 55 * 48 - 10, sortY: 49 * 48 + 20 },
      { id: 'hub_sakura_se', x: 65 * 48 - 22, sortY: 49 * 48 + 20 },
    ];

    this.buildHitboxes();
  }

  private buildHitboxes(): void {
    this.hitboxes.length = 0;

    // Pilares esquerdo e direito do Grande Torii (apenas as bases bloqueiam; vão central livre)
    for (const p of this.toriiPillars) {
      this.hitboxes.push({
        x: p.x + 6,
        y: p.sortY - 12,
        width: 30,
        height: 12,
      });
    }

    // Bases dos 7 pedestais
    for (const ped of this.pedestals) {
      this.hitboxes.push({
        x: ped.x + 7,
        y: ped.sortY - 11,
        width: 28,
        height: 11,
      });
    }

    // Bases das 4 bandeiras Nobori
    for (const b of this.banners) {
      this.hitboxes.push({
        x: b.x + 12,
        y: b.sortY - 10,
        width: 18,
        height: 10,
      });
    }

    // Bases das 4 lanternas Tōrō
    for (const l of this.lanterns) {
      this.hitboxes.push({
        x: l.x + 8,
        y: l.sortY - 10,
        width: 20,
        height: 10,
      });
    }

    // Troncos das 4 cerejeiras Sakura (copas livres para passar por trás)
    for (const s of this.sakuras) {
      this.hitboxes.push({
        x: s.x + 32,
        y: s.sortY - 12,
        width: 20,
        height: 12,
      });
    }

    // Altar do Santuário dos 7 Pergaminhos
    this.hitboxes.push({
      x: this.shrineAltarPos.x + 9,
      y: this.shrineAltarPos.sortY - 14,
      width: 36,
      height: 14,
    });

    // Guardião do Santuário
    this.hitboxes.push({
      x: this.shrineGuardianPos.x + 12,
      y: this.shrineGuardianPos.sortY - 12,
      width: 24,
      height: 12,
    });

    // Cronometrista Tokei & Placa de Desafios Contrarrelógio
    this.hitboxes.push({
      x: this.timeAttackHostPos.x + 10,
      y: this.timeAttackHostPos.sortY - 12,
      width: 28,
      height: 12,
    });
  }

  public getCollisionHitboxes(): readonly HubColliderBox[] {
    return this.hitboxes;
  }

  /**
   * Camada 1: Terraço circular de pedra do Santuário dos 7 Pergaminhos +
   * Medalhão circular em mosaico de pedra no centro exato (60, 45) com estrela/bússola de 8 pontas.
   */
  public renderGroundMedallion(ctx: CanvasRenderingContext2D, camera: Camera): void {
    // 1. Terraço circular de pedra do Santuário dos 7 Pergaminhos em torno do arco
    const tw = this.sanctuaryTerraceSprite.width * PIXEL_SCALE; // 438px
    const th = this.sanctuaryTerraceSprite.height * PIXEL_SCALE; // 240px
    const tx = Math.round(this.plazaCenterX - tw * 0.5 - camera.x);
    const ty = Math.round(43.15 * this.tileSize - th * 0.52 - camera.y);
    if (tx + tw >= -32 && tx <= 832 && ty + th >= -32 && ty <= 482) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(this.sanctuaryTerraceSprite, tx, ty, tw, th);
      ctx.restore();
    }

    // 2. Medalhão central da praça (60, 45)
    const w = this.medallionSprite.width * PIXEL_SCALE; // 156px
    const h = this.medallionSprite.height * PIXEL_SCALE; // 156px
    const drawX = Math.round(this.plazaCenterX - w * 0.5 - camera.x);
    const drawY = Math.round(this.plazaCenterY - h * 0.5 - camera.y);

    if (drawX + w < -32 || drawX > 832 || drawY + h < -32 || drawY > 482) return;

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.medallionSprite, drawX, drawY, w, h);
    ctx.restore();
  }

  /**
   * Camada 2: Retorna todas as entidades Y-Sortáveis da Praça Central (pilares do Torii,
   * 7 pedestais, 4 bandeiras Nobori animadas, 4 lanternas Tōrō e 4 cerejeiras Sakura).
   */
  public getYSortableEntities(
    camera: Camera,
    defeatedChampions: readonly string[]
  ): YSortableEntity[] {
    const entities: YSortableEntity[] = [];

    // 1. Pilares Esquerdo e Direito do Grande Torii
    for (const pillar of this.toriiPillars) {
      const sprite = pillar.isRight ? this.toriiRightPillarSprite : this.toriiLeftPillarSprite;
      const w = sprite.width * PIXEL_SCALE; // 42
      const h = sprite.height * PIXEL_SCALE; // 126
      const topY = pillar.sortY - h;
      const hitbox: EntityHitbox = {
        offsetX: 6,
        offsetY: h - 12,
        width: 30,
        height: 12,
      };
      entities.push({
        id: pillar.id,
        x: pillar.x,
        y: topY,
        width: w,
        height: h,
        sortY: pillar.sortY,
        hitbox,
        occludable: true,
        shadowRadiusX: 18,
        render: (ctx) => {
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(
            sprite,
            Math.round(pillar.x - camera.x),
            Math.round(topY - camera.y),
            w,
            h
          );
          ctx.restore();
        },
      });
    }

    // 2. Semicírculo dos 7 Pedestais dos Pergaminhos Sagrados
    for (let i = 0; i < this.pedestals.length; i++) {
      const ped = this.pedestals[i];
      const unlocked = defeatedChampions.includes(ped.biome);
      const sprite = unlocked ? this.pedestalUnlockedSprite : this.pedestalLockedSprite;
      const w = sprite.width * PIXEL_SCALE; // 42
      const h = sprite.height * PIXEL_SCALE; // 60
      const topY = ped.sortY - h;

      entities.push({
        id: ped.id,
        x: ped.x,
        y: topY,
        width: w,
        height: h,
        sortY: ped.sortY,
        hitbox: { offsetX: 7, offsetY: h - 11, width: 28, height: 11 },
        occludable: false,
        shadowRadiusX: 18,
        render: (ctx, timeMs) => {
          const sx = Math.round(ped.x - camera.x);
          const sy = Math.round(topY - camera.y);

          ctx.save();
          ctx.imageSmoothingEnabled = false;

          // Brilho próprio do Campeão quando o pergaminho já foi conquistado
          if (unlocked) {
            const champHalo = getChampionHaloCanvas(ped.accentColor);
            const pulse = 0.62 + Math.sin(timeMs * 0.0045 + i) * 0.25;
            ctx.globalAlpha = pulse;
            ctx.drawImage(champHalo, Math.round(sx + w * 0.5 - 32), Math.round(sy + 10 - 32));
            ctx.globalAlpha = 1;
          }

          ctx.drawImage(sprite, sx, sy, w, h);

          // Runa frontal com a cor do Campeão (cinzenta quando bloqueada, acesa quando conquistada)
          ctx.fillStyle = unlocked ? ped.accentColor : '#475569';
          ctx.fillRect(Math.round(sx + 18), Math.round(sy + 30), 6, 12);
          if (unlocked) {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(Math.round(sx + 20), Math.round(sy + 33), 2, 4);
          }

          // Chama pixel-art própria do Campeão + Pergaminho Sagrado flutuante quando desbloqueado
          if (unlocked) {
            const flameX = Math.round(sx + w * 0.5);
            const flameBaseY = Math.round(sy + 8);
            const sway = Math.round(Math.sin(timeMs * 0.011 + i * 1.4) * 2);
            const flameH = 9 + Math.round((Math.sin(timeMs * 0.014 + i) + 1) * 2);

            ctx.fillStyle = ped.accentColor;
            ctx.fillRect(flameX - 6, flameBaseY - flameH, 12, flameH);
            ctx.fillRect(flameX - 3 + sway, flameBaseY - flameH - 4, 6, 5);
            ctx.fillStyle = '#fde047';
            ctx.fillRect(flameX - 3, flameBaseY - Math.max(5, flameH - 3), 6, Math.max(5, flameH - 3));
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(flameX - 1, flameBaseY - 4, 2, 3);

            const sw = this.scrollOpenSprite.width * PIXEL_SCALE; // 36
            const sh = this.scrollOpenSprite.height * PIXEL_SCALE; // 30
            const bobY = Math.round(Math.sin(timeMs * 0.0042 + i * 0.9) * 3);
            const scrollX = Math.round(sx + (w - sw) * 0.5);
            const scrollY = Math.round(sy - 20 + bobY);

            ctx.drawImage(this.scrollOpenSprite, scrollX, scrollY, sw, sh);

            // Partículas pixel-art na cor do Campeão e dourado orbitando o pergaminho
            for (let p = 0; p < 3; p++) {
              const orbitAngle = timeMs * 0.003 + i + (p * Math.PI * 2) / 3;
              const pxPos = Math.round(sx + w * 0.5 + Math.cos(orbitAngle) * 18);
              const pyPos = Math.round(scrollY + sh * 0.45 + Math.sin(orbitAngle * 1.4) * 9);
              ctx.fillStyle = p === 0 ? ped.accentColor : p === 1 ? '#fef08a' : '#ffffff';
              ctx.fillRect(pxPos, pyPos, 3, 3);
            }
          }

          ctx.restore();
        },
      });
    }

    // 2b. Altar Sagrado do Santuário dos 7 Pergaminhos
    {
      const w = this.shrineAltarSprite.width * PIXEL_SCALE; // 54
      const h = this.shrineAltarSprite.height * PIXEL_SCALE; // 72
      const topY = this.shrineAltarPos.sortY - h;
      const allUnlocked = defeatedChampions.length >= 7;

      entities.push({
        id: 'hub_shrine_altar',
        x: this.shrineAltarPos.x,
        y: topY,
        width: w,
        height: h,
        sortY: this.shrineAltarPos.sortY,
        hitbox: { offsetX: 9, offsetY: h - 14, width: 36, height: 14 },
        occludable: false,
        shadowRadiusX: 24,
        render: (ctx, timeMs) => {
          const sx = Math.round(this.shrineAltarPos.x - camera.x);
          const sy = Math.round(topY - camera.y);
          ctx.save();
          ctx.imageSmoothingEnabled = false;

          if (allUnlocked) {
            if (!cachedHubGoldHalo) {
              const c = document.createElement('canvas');
              c.width = 56;
              c.height = 56;
              const hCtx = c.getContext('2d');
              if (hCtx) {
                const g = hCtx.createRadialGradient(28, 28, 3, 28, 28, 28);
                g.addColorStop(0, 'rgba(241, 196, 15, 0.55)');
                g.addColorStop(0.6, 'rgba(255, 215, 0, 0.2)');
                g.addColorStop(1, 'rgba(241, 196, 15, 0)');
                hCtx.fillStyle = g;
                hCtx.fillRect(0, 0, 56, 56);
              }
              cachedHubGoldHalo = c;
            }
            const pulse = 0.65 + Math.sin(timeMs * 0.005) * 0.25;
            ctx.globalAlpha = pulse;
            ctx.drawImage(cachedHubGoldHalo, sx + w * 0.5 - 42, sy + 4, 84, 84);
            ctx.globalAlpha = 1;
          }

          ctx.drawImage(this.shrineAltarSprite, sx, sy, w, h);

          // 7 Gemas Sagradas incrustadas no arco frontal do altar
          for (let i = 0; i < this.pedestals.length; i++) {
            const ped = this.pedestals[i];
            const lit = defeatedChampions.includes(ped.biome);
            const gx = sx + 8 + i * 6;
            const gy = sy + 43 - (i === 3 ? 2 : i === 2 || i === 4 ? 1 : 0);
            ctx.fillStyle = lit ? ped.accentColor : '#334155';
            ctx.fillRect(gx, gy, 4, 4);
            if (lit) {
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(gx + 1, gy + 1, 1, 1);
            }
          }

          // Orbe / Chama dourada no topo do Altar
          const orbBob = Math.round(Math.sin(timeMs * 0.005) * 2);
          if (allUnlocked) {
            ctx.fillStyle = '#facc15';
            ctx.fillRect(sx + 21, sy + 6 + orbBob, 12, 12);
            ctx.fillStyle = '#fef08a';
            ctx.fillRect(sx + 23, sy + 8 + orbBob, 8, 8);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(sx + 25, sy + 10 + orbBob, 4, 4);
          } else {
            ctx.fillStyle = '#94a3b8';
            ctx.fillRect(sx + 23, sy + 10, 8, 8);
            ctx.fillStyle = '#cbd5e1';
            ctx.fillRect(sx + 25, sy + 12, 3, 3);
          }

          ctx.restore();
        },
      });
    }

    // 2c. Guardião do Santuário junto ao Altar
    {
      const w = this.shrineGuardianSprite.width * PIXEL_SCALE; // 48
      const h = this.shrineGuardianSprite.height * PIXEL_SCALE; // 66
      const topY = this.shrineGuardianPos.sortY - h;

      entities.push({
        id: 'hub_shrine_guardian',
        x: this.shrineGuardianPos.x,
        y: topY,
        width: w,
        height: h,
        sortY: this.shrineGuardianPos.sortY,
        hitbox: { offsetX: 12, offsetY: h - 12, width: 24, height: 12 },
        occludable: false,
        shadowRadiusX: 16,
        render: (ctx, timeMs) => {
          const sx = Math.round(this.shrineGuardianPos.x - camera.x);
          const sy = Math.round(topY - camera.y + Math.sin(timeMs * 0.004) * 1.2);
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(this.shrineGuardianSprite, sx, sy, w, h);

          // Brilho do cajado cerimonial quando todos os 7 pergaminhos estão ativos
          if (defeatedChampions.length >= 7) {
            const glow = 0.6 + Math.sin(timeMs * 0.008) * 0.35;
            ctx.globalAlpha = glow;
            ctx.fillStyle = '#fde047';
            ctx.fillRect(sx + 38, sy + 5, 6, 6);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(sx + 40, sy + 7, 2, 2);
          }
          ctx.restore();
        },
      });
    }

    // 3. As 4 Bandeiras Nobori Animadas das Equipas
    for (const banner of this.banners) {
      const sprite = this.bannerSprites[banner.emblem];
      const w = sprite.width * PIXEL_SCALE; // 42
      const h = sprite.height * PIXEL_SCALE; // 90
      const topY = banner.sortY - h;

      entities.push({
        id: banner.id,
        x: banner.x,
        y: topY,
        width: w,
        height: h,
        sortY: banner.sortY,
        hitbox: { offsetX: 12, offsetY: h - 10, width: 18, height: 10 },
        occludable: true,
        shadowRadiusX: 14,
        render: (ctx, timeMs) => {
          this.renderAnimatedNobori(
            ctx,
            sprite,
            Math.round(banner.x - camera.x),
            Math.round(topY - camera.y),
            timeMs,
            banner.phase
          );
        },
      });
    }

    // 4. As 4 Lanternas de Pedra Tōrō
    for (const lantern of this.lanterns) {
      const w = this.toroLanternSprite.width * PIXEL_SCALE; // 36
      const h = this.toroLanternSprite.height * PIXEL_SCALE; // 60
      const topY = lantern.sortY - h;

      entities.push({
        id: lantern.id,
        x: lantern.x,
        y: topY,
        width: w,
        height: h,
        sortY: lantern.sortY,
        hitbox: { offsetX: 8, offsetY: h - 10, width: 20, height: 10 },
        occludable: false,
        shadowRadiusX: 15,
        render: (ctx, timeMs) => {
          const sx = Math.round(lantern.x - camera.x);
          const sy = Math.round(topY - camera.y);
          const flicker = 0.72 + Math.sin(timeMs * 0.012 + lantern.phase) * 0.22;

          ctx.save();
          ctx.imageSmoothingEnabled = false;

          // Halo de luz quente ao redor da câmara da lanterna (estampa em cache)
          const flameCx = sx + w * 0.5;
          const flameCy = sy + 24;
          if (!cachedHubFlameHalo) {
            const c = document.createElement('canvas');
            c.width = 52;
            c.height = 52;
            const hCtx = c.getContext('2d');
            if (hCtx) {
              const g = hCtx.createRadialGradient(26, 26, 2, 26, 26, 26);
              g.addColorStop(0, 'rgba(255, 159, 67, 0.42)');
              g.addColorStop(0.6, 'rgba(255, 190, 118, 0.14)');
              g.addColorStop(1, 'rgba(255, 159, 67, 0)');
              hCtx.fillStyle = g;
              hCtx.fillRect(0, 0, 52, 52);
            }
            cachedHubFlameHalo = c;
          }
          ctx.globalAlpha = flicker;
          ctx.drawImage(cachedHubFlameHalo, Math.round(flameCx - 26), Math.round(flameCy - 26));
          ctx.globalAlpha = 1;

          // Corpo em pedra esculpida da Tōrō
          ctx.drawImage(this.toroLanternSprite, sx, sy, w, h);

          // Chama pixel-art oscilante (#ff9f43) dentro da janela (Hibukuro)
          const swayX = Math.round(Math.sin(timeMs * 0.015 + lantern.phase) * 1.2) * PIXEL_SCALE * 0.5;
          ctx.fillStyle = '#ff9f43';
          ctx.fillRect(Math.round(flameCx - 4 + swayX), Math.round(flameCy - 3), 8, 9);
          ctx.fillStyle = '#ffd32a';
          ctx.fillRect(Math.round(flameCx - 2 + swayX), Math.round(flameCy - 2), 4, 6);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(Math.round(flameCx - 1 + swayX), Math.round(flameCy), 2, 3);

          ctx.restore();
        },
      });
    }

    // 5. As 4 Cerejeiras Sakura a emoldurar os limites da praça
    for (const sakura of this.sakuras) {
      const w = this.sakuraTreeSprite.width * PIXEL_SCALE; // 84
      const h = this.sakuraTreeSprite.height * PIXEL_SCALE; // 102
      const topY = sakura.sortY - h;

      entities.push({
        id: sakura.id,
        x: sakura.x,
        y: topY,
        width: w,
        height: h,
        sortY: sakura.sortY,
        hitbox: { offsetX: 32, offsetY: h - 12, width: 20, height: 12 },
        occludable: true,
        shadowRadiusX: 25,
        render: (ctx) => {
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(
            this.sakuraTreeSprite,
            Math.round(sakura.x - camera.x),
            Math.round(topY - camera.y),
            w,
            h
          );
          ctx.restore();
        },
      });
    }

    // 6. Cronometrista Tokei & Placa de Contrarrelógio na Praça Central
    {
      const w = this.timeAttackHostSprite.width * PIXEL_SCALE; // 48
      const h = this.timeAttackHostSprite.height * PIXEL_SCALE; // 66
      const topY = this.timeAttackHostPos.sortY - h;

      entities.push({
        id: 'hub_time_attack_host',
        x: this.timeAttackHostPos.x,
        y: topY,
        width: w,
        height: h,
        sortY: this.timeAttackHostPos.sortY,
        hitbox: { offsetX: 10, offsetY: h - 12, width: 28, height: 12 },
        occludable: false,
        shadowRadiusX: 16,
        render: (ctx, timeMs) => {
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          const sx = Math.round(this.timeAttackHostPos.x - camera.x);
          const sy = Math.round(topY - camera.y);
          ctx.drawImage(this.timeAttackHostSprite, sx, sy, w, h);

          // Brilho pulsante discreto no cronómetro dourado
          const pulse = 0.55 + Math.sin(timeMs * 0.006) * 0.35;
          ctx.globalAlpha = pulse;
          ctx.fillStyle = '#fde047';
          ctx.fillRect(sx + 38, sy + 14, 4, 4);
          ctx.restore();
        },
      });
    }

    return entities;
  }

  /**
   * Camada 3 (Overhang): Travessa superior e telhado curvo do Grande Portal Torii
   * (#c0392b, #1e272e, #f1c40f) permitindo que Lucky passe por baixo do arco.
   */
  public renderToriiOverhang(
    ctx: CanvasRenderingContext2D,
    camera: Camera,
    playerPos?: { x: number; y: number }
  ): void {
    const sx = Math.round(this.toriiOverheadBounds.x - camera.x);
    const sy = Math.round(this.toriiOverheadBounds.y - camera.y);
    const w = this.toriiOverheadBounds.width;
    const h = this.toriiOverheadBounds.height;

    if (sx + w < -32 || sx > 832 || sy + h < -32 || sy > 482) return;

    let isPlayerUnder = false;
    if (playerPos) {
      const pCx = playerPos.x + 16;
      const pCy = playerPos.y + 16;
      if (
        pCx >= this.toriiOverheadBounds.x + 12 &&
        pCx <= this.toriiOverheadBounds.x + w - 12 &&
        pCy >= this.toriiOverheadBounds.y + 8 &&
        pCy <= this.toriiOverheadBounds.y + h + 68
      ) {
        isPlayerUnder = true;
      }
    }

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (isPlayerUnder) {
      ctx.globalAlpha = 0.68;
    }
    ctx.drawImage(this.toriiOverheadSprite, sx, sy, w, h);
    ctx.restore();
  }

  /**
   * Camada 3 (Prop Festivo Permanente da Praça Central):
   * Cordões de flâmulas triangulares coloridas estendidos pela Praça Central quando celebrada
   * (7/7 Pergaminhos conquistados ou 100% das missões locais da Praça concluídas).
   */
  public renderFestivePennants(
    ctx: CanvasRenderingContext2D,
    camera: Camera,
    timeMs: number,
    isHubCelebrated: boolean,
    reducedMotion: boolean = false
  ): void {
    if (!isHubCelebrated) return;

    const ropes = [
      // Cordão norte entre as duas cerejeiras superiores e o Torii
      { x1: 55 * 48 + 30, y1: 41 * 48 + 14, x2: 65 * 48 + 18, y2: 41 * 48 + 14, count: 14, sag: 24, phase: 0.3 },
      // Cordão central cruzando ao redor do Santuário
      { x1: 56 * 48 + 18, y1: 44 * 48 + 4, x2: 64 * 48 + 26, y2: 44 * 48 + 4, count: 12, sag: 20, phase: 1.8 },
      // Cordão sul da praça
      { x1: 56 * 48 + 12, y1: 48 * 48 - 10, x2: 64 * 48 + 30, y2: 48 * 48 - 10, count: 12, sag: 18, phase: 3.1 },
    ];
    const palette = ['#ef4444', '#facc15', '#38bdf8', '#22c55e', '#f472b6'];

    ctx.save();
    for (let r = 0; r < ropes.length; r++) {
      const rope = ropes[r];
      const sx1 = Math.round(rope.x1 - camera.x);
      const sy1 = Math.round(rope.y1 - camera.y);
      const sx2 = Math.round(rope.x2 - camera.x);
      const sy2 = Math.round(rope.y2 - camera.y);
      if (Math.max(sx1, sx2) < -32 || Math.min(sx1, sx2) > 832 || Math.max(sy1, sy2) + 32 < 0 || Math.min(sy1, sy2) > 482) {
        continue;
      }

      const sway = reducedMotion ? 0 : Math.sin(timeMs * 0.0028 + rope.phase) * 3;
      const midX = (sx1 + sx2) * 0.5 + sway * 0.5;
      const midY = (sy1 + sy2) * 0.5 + rope.sag;

      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx1, sy1);
      ctx.quadraticCurveTo(midX, midY, sx2, sy2);
      ctx.stroke();

      for (let i = 1; i <= rope.count; i++) {
        const t = i / (rope.count + 1);
        const inv = 1 - t;
        const fx = Math.round(inv * inv * sx1 + 2 * inv * t * midX + t * t * sx2);
        const fy = Math.round(inv * inv * sy1 + 2 * inv * t * midY + t * t * sy2);
        const flutter = reducedMotion ? 0 : Math.round(Math.sin(timeMs * 0.006 + rope.phase + i * 0.8) * 1.5);
        const col = palette[(i + r) % palette.length];

        px(ctx, fx - 5, fy, 10, 4, '#1a1412');
        px(ctx, fx - 4, fy + 1, 8, 3, col);
        px(ctx, fx - 3 + flutter, fy + 4, 6, 4, col);
        px(ctx, fx - 1 + flutter, fy + 8, 2, 3, '#fef08a');
      }
    }
    ctx.restore();
  }

  /**
   * Camada 3 (Efeito Celestial 7/7): Coluna vertical animada de luz dourada no Altar do Santuário
   * quando todos os 7 Pergaminhos Sagrados foram conquistados.
   */
  public renderShrineGoldenBeam(
    ctx: CanvasRenderingContext2D,
    camera: Camera,
    defeatedChampions: readonly string[],
    timeMs: number
  ): void {
    if (defeatedChampions.length < 7) return;

    const beamCx = Math.round(this.shrineAltarPos.x + 27 - camera.x);
    const beamBaseY = Math.round(this.shrineAltarPos.sortY - 56 - camera.y);
    if (beamCx < -60 || beamCx > 860 || beamBaseY < -40 || beamBaseY > 700) return;

    ctx.save();
    const shimmer = 0.72 + Math.sin(timeMs * 0.005) * 0.18;
    const outerW = 36 + Math.round(Math.sin(timeMs * 0.007) * 4);
    const innerW = 14;
    const beamTop = Math.max(-20, beamBaseY - 340);
    const beamH = Math.max(0, beamBaseY - beamTop);

    const grad = ctx.createLinearGradient(0, beamBaseY, 0, beamTop);
    grad.addColorStop(0, `rgba(250, 204, 21, ${0.42 * shimmer})`);
    grad.addColorStop(0.45, `rgba(254, 240, 138, ${0.24 * shimmer})`);
    grad.addColorStop(1, 'rgba(254, 249, 195, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(beamCx - outerW / 2, beamTop, outerW, beamH);

    const coreGrad = ctx.createLinearGradient(0, beamBaseY, 0, beamTop);
    coreGrad.addColorStop(0, `rgba(255, 255, 255, ${0.58 * shimmer})`);
    coreGrad.addColorStop(0.5, `rgba(254, 240, 138, ${0.32 * shimmer})`);
    coreGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = coreGrad;
    ctx.fillRect(beamCx - innerW / 2, beamTop, innerW, beamH);

    // Partículas pixel-art douradas ascendendo na coluna de luz
    for (let i = 0; i < 8; i++) {
      const cycle = ((timeMs * 0.08 + i * 38) % 260) / 260;
      const py = Math.round(beamBaseY - cycle * 260);
      const pxPos = Math.round(beamCx + Math.sin(timeMs * 0.006 + i * 1.7) * 14);
      ctx.globalAlpha = Math.max(0, (1 - cycle) * 0.9);
      ctx.fillStyle = i % 2 === 0 ? '#fef08a' : '#ffffff';
      ctx.fillRect(pxPos, py, 3, 3);
    }

    ctx.restore();
  }

  /**
   * Alvos interativos do Santuário dos 7 Pergaminhos (Altar + Guardião do Santuário).
   */
  public getShrineTargets(
    defeatedChampions: readonly string[],
    freeRoamUnlocked: boolean
  ): ShrineInteractiveTarget[] {
    const count = defeatedChampions.length;
    const allUnlocked = count >= 7;

    const altarNpc: NPC = {
      nome: 'Santuário dos 7 Pergaminhos',
      x: this.shrineAltarPos.x + 11,
      y: this.shrineAltarPos.sortY - 32,
      color: '#facc15',
      mask: 'shrine_altar',
      biome: 'VILA',
      isShrineAltar: true,
      dialogue: allUnlocked
        ? [
            {
              speaker: 'NPC',
              speakerName: 'Santuário dos 7 Pergaminhos',
              text: 'Os 7 Pedestais Sagrados ardem em plena harmonia! A Coluna de Luz Dourada uniu todos os selos da ilha.',
            },
            {
              speaker: 'LUCKY',
              expression: 'happy',
              text: 'Conseguimos reunir os 7 Pergaminhos! Vamos celebrar a Cerimónia da Grande Conquista!',
            },
          ]
        : [
            {
              speaker: 'NPC',
              speakerName: 'Santuário dos 7 Pergaminhos',
              text: `O Altar Sagrado guarda ${count} de 7 Selos acesos. Conquiste os pergaminhos dos Campeões nos 7 biomas para despertar a Coluna de Luz Dourada!`,
            },
            {
              speaker: 'LUCKY',
              expression: 'determined',
              text: `Faltam ${7 - count} pergaminho(s) para iluminar o círculo completo!`,
            },
          ],
    };

    const guardianNpc: NPC = {
      nome: 'Guardião do Santuário',
      x: this.shrineGuardianPos.x + 8,
      y: this.shrineGuardianPos.sortY - 32,
      color: '#eab308',
      mask: 'shrine_guardian',
      biome: 'VILA',
      isShrineGuardian: true,
      dialogue: allUnlocked
        ? [
            {
              speaker: 'NPC',
              speakerName: 'Guardião do Santuário',
              text: freeRoamUnlocked
                ? 'Salve, Mestre das Frações da Ilha! O Santuário permanece aberto para rever a cerimónia, viajar pela ilha ou desafiar os Campeões novamente.'
                : 'Incrível, Lucky! Todos os 7 Pergaminhos Sagrados brilham no arco de pedra e a Coluna de Luz Dourada ergueu-se até aos céus!',
            },
            {
              speaker: 'LUCKY',
              expression: 'happy',
              text: 'Foi uma jornada inesquecível por cada bioma! Estou pronta para a Cerimónia do Santuário!',
            },
          ]
        : [
            {
              speaker: 'NPC',
              speakerName: 'Guardião do Santuário',
              text: `Bem-vinda ao Santuário dos 7 Pergaminhos, Lucky! Cada pedestal ao redor deste altar acende com a chama própria do Campeão assim que o derrotares.`,
            },
            {
              speaker: 'NPC',
              speakerName: 'Guardião do Santuário',
              text: `Já acendeste ${count}/7 pedestais. Quando todos os 7 brilharem juntos, iniciaremos aqui a Cerimónia da Grande Conquista!`,
            },
          ],
    };

    return [
      {
        id: 'hub_shrine_altar',
        kind: 'SHRINE_ALTAR',
        worldX: this.shrineAltarPos.x + 27,
        worldY: this.shrineAltarPos.sortY - 14,
        promptYOffset: 68,
        radius: 66,
        actionLabel: allUnlocked ? 'CERIMÓNIA' : 'INSPECIONAR',
        npc: altarNpc,
      },
      {
        id: 'hub_shrine_guardian',
        kind: 'SHRINE_GUARDIAN',
        worldX: this.shrineGuardianPos.x + 24,
        worldY: this.shrineGuardianPos.sortY - 14,
        promptYOffset: 58,
        radius: 62,
        actionLabel: allUnlocked ? 'CERIMÓNIA' : 'FALAR',
        npc: guardianNpc,
      },
    ];
  }

  public findClickedShrineTarget(
    worldX: number,
    worldY: number,
    defeatedChampions: readonly string[],
    freeRoamUnlocked: boolean
  ): { x: number; y: number; npc: NPC } | null {
    const targets = this.getShrineTargets(defeatedChampions, freeRoamUnlocked);
    for (const t of targets) {
      if (Math.hypot(worldX - t.worldX, worldY - (t.worldY - 12)) < 42) {
        return {
          x: t.worldX - 16,
          y: t.worldY + 28,
          npc: t.npc,
        };
      }
    }
    return null;
  }

  public getTimeAttackTarget(): ShrineInteractiveTarget {
    const npc: NPC = {
      nome: 'Cronometrista Tokei',
      x: this.timeAttackHostPos.x + 8,
      y: this.timeAttackHostPos.sortY - 40,
      color: '#1d4ed8',
      mask: 'time_keeper',
      biome: 'VILA',
      isTimeAttackHost: true,
      dialogue: [
        {
          speaker: 'NPC',
          speakerName: 'Cronometrista Tokei',
          text: 'Tic-tac, Lucky! Sou o guardião da Placa Contrarrelógio. Pronto para testar a tua rapidez mental em Corrida 60s ou no Desafio Diário?',
        },
      ],
    };

    return {
      id: 'hub_time_attack_host',
      kind: 'TIME_ATTACK_HOST',
      worldX: this.timeAttackHostPos.x + 24,
      worldY: this.timeAttackHostPos.sortY - 14,
      promptYOffset: 60,
      radius: 62,
      actionLabel: 'DESAFIAR',
      npc,
    };
  }

  public findClickedTimeAttackTarget(
    worldX: number,
    worldY: number
  ): { x: number; y: number; npc: NPC } | null {
    const t = this.getTimeAttackTarget();
    if (Math.hypot(worldX - t.worldX, worldY - (t.worldY - 12)) < 42) {
      return {
        x: t.worldX - 16,
        y: t.worldY + 28,
        npc: t.npc,
      };
    }
    return null;
  }

  /**
   * Camada 4 (UI do Mundo): Tooltip flutuante sobre o pedestal mais próximo de Lucky
   * exibindo o nome do Campeão, desporto e estado do pergaminho.
   */
  public renderPedestalProximityTooltip(
    ctx: CanvasRenderingContext2D,
    camera: Camera,
    playerPos: { x: number; y: number },
    defeatedChampions: readonly string[],
    timeMs: number
  ): void {
    const pCx = playerPos.x + 16;
    const pCy = playerPos.y + 24;

    let closest: PedestalDefinition | null = null;
    let closestDist = 56;

    for (const ped of this.pedestals) {
      const pedCx = ped.x + 21;
      const pedCy = ped.sortY - 12;
      const dist = Math.hypot(pCx - pedCx, pCy - pedCy);
      if (dist < closestDist) {
        closestDist = dist;
        closest = ped;
      }
    }

    if (!closest) return;

    const unlocked = defeatedChampions.includes(closest.biome);
    const cx = Math.round(closest.x + 21 - camera.x);
    const bob = Math.sin(timeMs * 0.005) * 2;
    const cy = Math.round(closest.sortY - (unlocked ? 94 : 74) - camera.y + bob);

    const title = `${closest.championName} · ${closest.sportLabel}`;
    const statusText = unlocked ? 'Pergaminho Conquistado' : 'Pergaminho Bloqueado';

    ctx.save();
    ctx.font = 'bold 9.5px "Plus Jakarta Sans", sans-serif';
    const boxW = Math.max(138, Math.ceil(Math.max(ctx.measureText(title).width, ctx.measureText(statusText).width)) + 24);
    const boxH = 34;

    // Sombra suave da placa
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.beginPath();
    ctx.roundRect(cx - boxW / 2, cy - boxH / 2 + 2, boxW, boxH, 6);
    ctx.fill();

    // Placa em madeira lacada japonesa com borda dourada
    ctx.fillStyle = '#1c1917';
    ctx.beginPath();
    ctx.roundRect(cx - boxW / 2, cy - boxH / 2, boxW, boxH, 6);
    ctx.fill();

    ctx.strokeStyle = unlocked ? '#f1c40f' : '#94a3b8';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Ponteiro inferior
    ctx.fillStyle = '#1c1917';
    ctx.beginPath();
    ctx.moveTo(cx - 5, cy + boxH / 2);
    ctx.lineTo(cx, cy + boxH / 2 + 6);
    ctx.lineTo(cx + 5, cy + boxH / 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = unlocked ? '#f1c40f' : '#94a3b8';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Título (Campeão · Desporto)
    ctx.fillStyle = '#fef9c3';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, cx, cy - 6);

    // Subtítulo de estado
    ctx.font = 'bold 8px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = unlocked ? '#4ade80' : '#cbd5e1';
    ctx.fillText(statusText, cx, cy + 7.5);

    ctx.restore();
  }

  // --- Desenho animado por fatias pixel-art das bandeiras Nobori ---
  private renderAnimatedNobori(
    ctx: CanvasRenderingContext2D,
    sprite: HTMLCanvasElement,
    screenX: number,
    screenY: number,
    timeMs: number,
    phase: number
  ): void {
    const sw = sprite.width; // 14
    const sh = sprite.height; // 30
    const dw = sw * PIXEL_SCALE;
    const dh = sh * PIXEL_SCALE;

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    // Desenha mastro fixo (primeiras 4 linhas superiores e haste completa sem ondulação)
    ctx.drawImage(sprite, 0, 0, sw, 6, screenX, screenY, dw, 6 * PIXEL_SCALE);

    // Onda discreta em píxeis ao vento nas faixas verticais do pano (linhas 6..25)
    for (let row = 6; row < 26; row++) {
      const waveFactor = (row - 6) / 20;
      const offsetPx = Math.round(
        Math.sin(timeMs * 0.006 + phase + row * 0.42) * 1.35 * waveFactor
      ) * PIXEL_SCALE;

      // Mantém a haste lateral esquerda firme e ondula apenas o tecido da bandeira
      ctx.drawImage(sprite, 0, row, 3, 1, screenX, screenY + row * PIXEL_SCALE, 3 * PIXEL_SCALE, PIXEL_SCALE);
      ctx.drawImage(
        sprite,
        3,
        row,
        sw - 3,
        1,
        screenX + 3 * PIXEL_SCALE + offsetPx,
        screenY + row * PIXEL_SCALE,
        (sw - 3) * PIXEL_SCALE,
        PIXEL_SCALE
      );
    }

    // Base da haste e suporte no solo fixos
    ctx.drawImage(
      sprite,
      0,
      26,
      sw,
      sh - 26,
      screenX,
      screenY + 26 * PIXEL_SCALE,
      dw,
      (sh - 26) * PIXEL_SCALE
    );

    ctx.restore();
  }

  // --- Construtores de Sprites Pixel-Art 16-bits Offscreen ---

  private buildMedallionSprite(): HTMLCanvasElement {
    const size = 52; // 52 * 3 = 156px
    const { canvas, ctx } = createPixelBuffer(size, size);
    const c = size / 2; // 26

    // Preenchimento circular em mosaico de pedra pixel-art
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const dx = x + 0.5 - c;
        const dy = y + 0.5 - c;
        const dist = Math.hypot(dx, dy);

        if (dist > 25.2) continue;

        if (dist >= 23.6) {
          // Contorno externo escuro de junta
          px(ctx, x, y, 1, 1, '#34495e');
        } else if (dist >= 20.4) {
          // Anel exterior em pedras de cantaria alternadas
          const angleIdx = Math.floor(((Math.atan2(dy, dx) + Math.PI) / (Math.PI * 2)) * 16);
          const stoneShade = angleIdx % 2 === 0 ? '#95a5a6' : '#7f8c8d';
          const isSeam = Math.abs((((Math.atan2(dy, dx) + Math.PI) / (Math.PI * 2)) * 16) % 1) < 0.14;
          px(ctx, x, y, 1, 1, isSeam ? '#4a5a68' : stoneShade);
        } else if (dist >= 19.2) {
          // Filete dourado ceremonial
          px(ctx, x, y, 1, 1, '#d4ac0d');
        } else if (dist >= 17.8) {
          px(ctx, x, y, 1, 1, '#34495e');
        } else {
          // Disco interno claro em calcário polido
          const checker = (x + y) % 2 === 0;
          px(ctx, x, y, 1, 1, dist < 7.5 ? '#eae2d0' : checker ? '#dfd4be' : '#d2c4a9');
        }
      }
    }

    // Estrela / Bússola de 8 pontas em pixel art nítida
    const drawDiamondArm = (dirX: number, dirY: number, len: number, width: number, light: string, dark: string) => {
      for (let step = 0; step <= len * 2; step++) {
        const t = step / (len * 2);
        const halfW = Math.max(0.4, (1 - t) * width);
        const cx = c + dirX * (t * len);
        const cy = c + dirY * (t * len);
        const perpX = -dirY;
        const perpY = dirX;
        for (let s = -Math.ceil(halfW); s <= Math.ceil(halfW); s += 0.5) {
          const sx = Math.floor(cx + perpX * s);
          const sy = Math.floor(cy + perpY * s);
          px(ctx, sx, sy, 1, 1, s <= 0 ? light : dark);
        }
      }
    };

    // 4 Pontas diagonais secundárias (vermelho terracota & ardósia)
    const diag = 0.7071;
    drawDiamondArm(-diag, -diag, 12.5, 2.2, '#e74c3c', '#922b21');
    drawDiamondArm(diag, -diag, 12.5, 2.2, '#e74c3c', '#922b21');
    drawDiamondArm(-diag, diag, 12.5, 2.2, '#e74c3c', '#922b21');
    drawDiamondArm(diag, diag, 12.5, 2.2, '#e74c3c', '#922b21');

    // 4 Pontas cardeais principais (ouro & marfim)
    drawDiamondArm(0, -1, 16.5, 3.0, '#fef08a', '#d4ac0d');
    drawDiamondArm(1, 0, 16.5, 3.0, '#fef08a', '#d4ac0d');
    drawDiamondArm(0, 1, 16.5, 3.0, '#fef08a', '#d4ac0d');
    drawDiamondArm(-1, 0, 16.5, 3.0, '#fef08a', '#d4ac0d');

    // Núcleo central octogonal
    px(ctx, c - 3, c - 3, 6, 6, '#34495e');
    px(ctx, c - 2, c - 2, 4, 4, '#f1c40f');
    px(ctx, c - 1, c - 1, 2, 2, '#fff9db');

    return canvas;
  }

  private buildToriiPillarSprite(isRight: boolean): HTMLCanvasElement {
    const { canvas, ctx } = createPixelBuffer(14, 42);

    // Base de granito (Soseki) em #1e272e e cinza escuro
    px(ctx, 1, 35, 12, 7, '#1e272e');
    px(ctx, 2, 36, 10, 5, '#3d4a57');
    px(ctx, 2, 36, 3, 5, '#687685');
    px(ctx, 2, 35, 10, 1, '#95a5a6');

    // Corpo do pilar em vermelhão (#c0392b) com iluminação 16-bits 120°
    px(ctx, 3, 2, 8, 34, '#78281f');
    px(ctx, 4, 2, 6, 34, '#c0392b');
    px(ctx, isRight ? 4 : 4, 2, 2, 34, '#e74c3c');
    px(ctx, 9, 2, 1, 34, '#922b21');

    // Colar preto laqueado e anel dourado no topo do fuste
    px(ctx, 3, 7, 8, 3, '#1e272e');
    px(ctx, 4, 8, 6, 1, '#f1c40f');

    // Base metálica dourada acima da pedra
    px(ctx, 3, 33, 8, 2, '#f1c40f');
    px(ctx, 4, 33, 2, 2, '#fef08a');

    return canvas;
  }

  private buildToriiOverheadSprite(): HTMLCanvasElement {
    const w = 88;
    const h = 22;
    const { canvas, ctx } = createPixelBuffer(w, h);

    // Travessa inferior (Nuki) em vermelhão #c0392b
    px(ctx, 8, 12, w - 16, 4, '#78281f');
    px(ctx, 8, 13, w - 16, 2, '#c0392b');
    px(ctx, 8, 13, w - 16, 1, '#e74c3c');
    // Cunhas de madeira escura nas junções com os pilares
    px(ctx, 15, 11, 4, 6, '#1e272e');
    px(ctx, w - 19, 11, 4, 6, '#1e272e');

    // Blocos de apoio sob o Kasagi (Daiwa / Hijiki)
    px(ctx, 15, 7, 6, 5, '#1e272e');
    px(ctx, w - 21, 7, 6, 5, '#1e272e');

    // Travessa média vermelha (Shimaki)
    px(ctx, 4, 5, w - 8, 3, '#c0392b');
    px(ctx, 4, 5, w - 8, 1, '#e74c3c');

    // Telhado curvo superior (Kasagi) em preto #1e272e com pontas erguidas e ouro #f1c40f
    for (let x = 0; x < w; x++) {
      const norm = (x - w / 2) / (w / 2); // -1..1
      const flare = Math.round(norm * norm * 3.2);
      const topY = 4 - flare;
      px(ctx, x, topY, 1, 3, '#1e272e');
      if (x >= 2 && x < w - 2) {
        px(ctx, x, topY, 1, 1, '#f1c40f'); // Friso dourado superior
      }
      if (x === 0 || x === 1 || x === w - 1 || x === w - 2) {
        px(ctx, x, topY, 1, 2, '#f1c40f'); // Pontas de bronze dourado
      }
    }

    // Corda sagrada Shimenawa + papéis Shide brancos sob a travessa
    for (let x = 22; x < w - 22; x++) {
      const sag = Math.round(Math.sin(((x - 22) / (w - 44)) * Math.PI) * 2);
      px(ctx, x, 15 + sag, 1, 2, '#e5d3a1');
    }
    const shidePositions = [28, 38, 50, 60];
    for (const sx of shidePositions) {
      px(ctx, sx, 17, 2, 2, '#ffffff');
      px(ctx, sx + 1, 19, 2, 2, '#e2e8f0');
    }

    // Placa central dourada do Santuário (Gaku)
    px(ctx, w / 2 - 4, 6, 8, 8, '#1e272e');
    px(ctx, w / 2 - 3, 7, 6, 6, '#f1c40f');
    px(ctx, w / 2 - 2, 8, 4, 4, '#c0392b');
    px(ctx, w / 2 - 1, 9, 2, 2, '#fef08a');

    return canvas;
  }

  private buildNoboriSprite(
    primary: string,
    shadow: string,
    highlight: string,
    emblem: TeamBannerDefinition['emblem']
  ): HTMLCanvasElement {
    const { canvas, ctx } = createPixelBuffer(14, 30);

    // Base da haste e mastro de madeira escura
    px(ctx, 1, 1, 2, 28, '#2c1e16');
    px(ctx, 1, 1, 1, 27, '#5c3c28');
    // Ponta dourada do mastro
    px(ctx, 1, 0, 2, 1, '#f1c40f');
    // Suporte de pedra na base
    px(ctx, 0, 27, 4, 3, '#34495e');
    px(ctx, 1, 27, 2, 1, '#95a5a6');

    // Braço horizontal superior + argolas
    px(ctx, 3, 2, 10, 1, '#2c1e16');
    px(ctx, 4, 3, 1, 1, '#f1c40f');
    px(ctx, 8, 3, 1, 1, '#f1c40f');
    px(ctx, 11, 3, 1, 1, '#f1c40f');

    // Pano vertical do estandarte Nobori
    px(ctx, 3, 4, 10, 21, shadow);
    px(ctx, 4, 4, 8, 20, primary);
    px(ctx, 4, 4, 2, 20, highlight);
    // Borda superior/inferior dourada ou creme
    px(ctx, 3, 4, 10, 1, '#f9e79f');
    px(ctx, 3, 24, 10, 1, '#f9e79f');
    // Recorte triangular na ponta inferior
    px(ctx, 4, 25, 3, 1, primary);
    px(ctx, 9, 25, 3, 1, primary);

    // Fundo circular creme para destacar o emblema da equipa
    px(ctx, 5, 10, 6, 8, '#1e272e');
    px(ctx, 5, 11, 6, 6, '#fdf6e3');

    // Emblemas pixel-art exclusivos das 4 equipas
    if (emblem === 'ushi') {
      // Touro (Ushi): chifres brancos e rosto azul-marinho
      px(ctx, 5, 10, 1, 2, '#f8fafc');
      px(ctx, 10, 10, 1, 2, '#f8fafc');
      px(ctx, 6, 12, 4, 3, '#1b4f72');
      px(ctx, 7, 15, 2, 2, '#e2e8f0');
      px(ctx, 6, 13, 1, 1, '#ffffff');
      px(ctx, 9, 13, 1, 1, '#ffffff');
    } else if (emblem === 'karasu') {
      // Corvo (Karasu): asa e silhueta negra com bico dourado
      px(ctx, 7, 11, 2, 5, '#1e272e');
      px(ctx, 5, 12, 2, 2, '#1e272e');
      px(ctx, 9, 12, 2, 2, '#1e272e');
      px(ctx, 8, 12, 2, 1, '#f1c40f');
      px(ctx, 6, 16, 4, 1, '#34495e');
    } else if (emblem === 'inari') {
      // Raposa (Inari): orelhas pontudas laranja e focinho branco
      px(ctx, 5, 10, 2, 2, '#d35400');
      px(ctx, 9, 10, 2, 2, '#d35400');
      px(ctx, 6, 12, 4, 3, '#e67e22');
      px(ctx, 7, 14, 2, 2, '#ffffff');
      px(ctx, 6, 13, 1, 1, '#1e272e');
      px(ctx, 9, 13, 1, 1, '#1e272e');
    } else {
      // Kappa: prato de água claro no topo, rosto verde e bico amarelo
      px(ctx, 6, 11, 4, 1, '#bae6fd');
      px(ctx, 6, 12, 4, 4, '#1e8449');
      px(ctx, 7, 14, 2, 1, '#f1c40f');
      px(ctx, 6, 13, 1, 1, '#ffffff');
      px(ctx, 9, 13, 1, 1, '#ffffff');
    }

    return canvas;
  }

  private buildPedestalSprite(unlocked: boolean): HTMLCanvasElement {
    const { canvas, ctx } = createPixelBuffer(14, 20);

    const outline = unlocked ? '#7d6608' : '#2c3e50';
    const main = unlocked ? '#b8a990' : '#7f8c8d';
    const light = unlocked ? '#fef08a' : '#bdc3c7';
    const dark = unlocked ? '#8d7b60' : '#566573';

    // Plinto de base
    px(ctx, 1, 15, 12, 5, outline);
    px(ctx, 2, 16, 10, 3, main);
    px(ctx, 2, 16, 3, 3, light);
    px(ctx, 9, 16, 3, 3, dark);

    // Coluna central esculpida
    px(ctx, 3, 8, 8, 8, outline);
    px(ctx, 4, 8, 6, 8, main);
    px(ctx, 4, 8, 2, 8, light);
    px(ctx, 8, 8, 2, 8, dark);

    // Entalhe decorativo frontal
    px(ctx, 6, 10, 2, 4, unlocked ? '#f1c40f' : '#4a5a68');

    // Mesa superior do pedestal
    px(ctx, 1, 4, 12, 5, outline);
    px(ctx, 2, 5, 10, 3, main);
    px(ctx, 2, 4, 10, 1, unlocked ? '#f1c40f' : light);

    // Ranhura para o pergaminho no topo
    px(ctx, 4, 5, 6, 2, unlocked ? '#fef08a' : '#2c3e50');
    if (unlocked) {
      // Borda dourada iluminada ao redor da base superior
      px(ctx, 1, 4, 12, 1, '#f1c40f');
      px(ctx, 1, 8, 12, 1, '#f1c40f');
    }

    return canvas;
  }

  private buildOpenScrollSprite(): HTMLCanvasElement {
    const { canvas, ctx } = createPixelBuffer(12, 10);

    // Hastes laterais de madeira dourada do pergaminho aberto
    px(ctx, 0, 1, 2, 8, '#78350f');
    px(ctx, 0, 2, 1, 6, '#f1c40f');
    px(ctx, 10, 1, 2, 8, '#78350f');
    px(ctx, 11, 2, 1, 6, '#f1c40f');

    // Folha Washi dourada iluminada
    px(ctx, 2, 2, 8, 6, '#b45309');
    px(ctx, 2, 2, 8, 5, '#fef9c3');
    px(ctx, 3, 3, 6, 3, '#ffffff');

    // Selo vermelhão + runas de fração
    px(ctx, 4, 4, 4, 1, '#c0392b');
    px(ctx, 5, 3, 2, 1, '#2c3e50');
    px(ctx, 5, 5, 2, 1, '#2c3e50');

    return canvas;
  }

  private buildToroLanternSprite(): HTMLCanvasElement {
    const { canvas, ctx } = createPixelBuffer(12, 20);

    // Base hexagonal em pedra
    px(ctx, 2, 16, 8, 4, '#2c3e50');
    px(ctx, 3, 17, 6, 2, '#7f8c8d');
    px(ctx, 3, 17, 2, 2, '#bdc3c7');

    // Fuste central
    px(ctx, 4, 11, 4, 6, '#2c3e50');
    px(ctx, 5, 11, 2, 6, '#95a5a6');

    // Plataforma intermediária (Chūdai)
    px(ctx, 2, 9, 8, 3, '#2c3e50');
    px(ctx, 3, 10, 6, 1, '#bdc3c7');

    // Câmara da chama (Hibukuro)
    px(ctx, 3, 5, 6, 5, '#2c3e50');
    px(ctx, 4, 6, 4, 3, '#3b2416'); // Fundo escuro onde brilha a chama #ff9f43

    // Telhado pagoda curvo (Kasa) + topo Hōju
    px(ctx, 1, 3, 10, 3, '#2c3e50');
    px(ctx, 2, 3, 8, 2, '#7f8c8d');
    px(ctx, 2, 3, 3, 1, '#d5dbdb');
    px(ctx, 4, 1, 4, 2, '#2c3e50');
    px(ctx, 5, 0, 2, 2, '#f1c40f');

    return canvas;
  }

  private buildSakuraSprite(): HTMLCanvasElement {
    const w = 28;
    const h = 34;
    const { canvas, ctx } = createPixelBuffer(w, h);

    // Tronco nodoso e raízes na base (colisão compacta no pé)
    px(ctx, 11, 20, 6, 14, '#3e2723');
    px(ctx, 12, 20, 4, 13, '#5d4037');
    px(ctx, 12, 20, 1, 13, '#8d6e63');
    px(ctx, 9, 31, 3, 3, '#3e2723');
    px(ctx, 16, 31, 3, 3, '#3e2723');

    // Galhos abrindo para a copa
    px(ctx, 8, 17, 4, 3, '#4e342e');
    px(ctx, 16, 17, 4, 3, '#4e342e');

    // Copa densa de cerejeira em flores (#ffb7c5, #ff8fa3)
    const drawCluster = (cx: number, cy: number, r: number) => {
      for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
        for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
          if (x < 0 || x >= w || y < 0 || y >= h) continue;
          const d = Math.hypot(x - cx, y - cy);
          if (d > r) continue;
          if (d > r - 1.1) {
            px(ctx, x, y, 1, 1, '#b03a5b'); // Contorno framboesa 16-bits
          } else if (y > cy + r * 0.25) {
            px(ctx, x, y, 1, 1, '#ff8fa3'); // Sombra inferior rosa médio
          } else if (x < cx - r * 0.15 && y < cy) {
            px(ctx, x, y, 1, 1, '#ffe4ea'); // Realce solar 120°
          } else {
            px(ctx, x, y, 1, 1, '#ffb7c5'); // Rosa cerejeira clássico
          }
        }
      }
    };

    drawCluster(8, 14, 6.2);
    drawCluster(20, 14, 6.2);
    drawCluster(14, 9, 7.5);
    drawCluster(14, 15, 6.8);

    // Pétalas brancas brilhantes salpicadas na copa
    px(ctx, 9, 10, 1, 1, '#ffffff');
    px(ctx, 13, 6, 1, 1, '#ffffff');
    px(ctx, 17, 11, 1, 1, '#ffffff');
    px(ctx, 7, 15, 1, 1, '#ffffff');
    px(ctx, 21, 13, 1, 1, '#ffffff');

    return canvas;
  }

  private buildSanctuaryTerraceSprite(): HTMLCanvasElement {
    const w = 146; // 146 * 3 = 438px
    const h = 80; // 80 * 3 = 240px
    const { canvas, ctx } = createPixelBuffer(w, h);
    const cx = w / 2;
    const cy = h * 0.56;

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const nx = (x + 0.5 - cx) / 70;
        const ny = (y + 0.5 - cy) / 36;
        const d = Math.hypot(nx, ny);
        if (d > 1.0) continue;
        if (d > 0.94) {
          px(ctx, x, y, 1, 1, '#334155'); // Borda externa de cantaria
        } else if (d > 0.88) {
          px(ctx, x, y, 1, 1, '#ca8a04'); // Anel dourado sagrado do templo
        } else if (d > 0.84) {
          px(ctx, x, y, 1, 1, '#475569');
        } else {
          // Mosaico radial suave em pedra clara
          const checker = ((Math.floor(x / 3) + Math.floor(y / 3)) % 2) === 0;
          px(ctx, x, y, 1, 1, checker ? '#d6cfc2' : '#c9c0b0');
        }
      }
    }

    return canvas;
  }

  private buildShrineAltarSprite(): HTMLCanvasElement {
    const w = 18; // 54px
    const h = 24; // 72px
    const { canvas, ctx } = createPixelBuffer(w, h);

    // Degrau inferior de granito
    px(ctx, 1, 19, 16, 5, '#1e293b');
    px(ctx, 2, 20, 14, 3, '#64748b');
    px(ctx, 2, 20, 4, 3, '#94a3b8');
    px(ctx, 2, 19, 14, 1, '#cbd5e1');

    // Corpo esculpido do altar cerimonial
    px(ctx, 3, 10, 12, 10, '#1e293b');
    px(ctx, 4, 11, 10, 8, '#78716c');
    px(ctx, 4, 11, 3, 8, '#a8a29e');
    px(ctx, 11, 11, 3, 8, '#57534e');

    // Friso dourado com arco para os 7 selos
    px(ctx, 2, 9, 14, 3, '#78350f');
    px(ctx, 3, 9, 12, 2, '#eab308');
    px(ctx, 3, 9, 4, 1, '#fef08a');
    px(ctx, 3, 13, 12, 3, '#334155'); // reentrância escura para as 7 gemas

    // Bacia dourada superior do santuário
    px(ctx, 5, 6, 8, 3, '#78350f');
    px(ctx, 6, 6, 6, 2, '#facc15');
    px(ctx, 7, 5, 4, 1, '#fef08a');

    return canvas;
  }

  private buildShrineGuardianSprite(): HTMLCanvasElement {
    const w = 16; // 48px
    const h = 22; // 66px
    const { canvas, ctx } = createPixelBuffer(w, h);

    // Sombra/contorno base + vestes cerimoniais branco e dourado (Kannushi)
    px(ctx, 4, 10, 8, 11, '#1a1618');
    px(ctx, 5, 11, 6, 9, '#f8fafc');
    px(ctx, 5, 11, 2, 9, '#e2e8f0');
    // Faixa dourada e vermelha do santuário (Hakama dourado-âmbar)
    px(ctx, 5, 16, 6, 4, '#b45309');
    px(ctx, 6, 16, 4, 4, '#d97706');
    px(ctx, 6, 11, 4, 2, '#facc15');

    // Cabeça e barba branca sábia
    px(ctx, 5, 4, 6, 7, '#1a1618');
    px(ctx, 6, 5, 4, 5, '#fde68a');
    px(ctx, 6, 8, 4, 3, '#ffffff'); // barba branca
    px(ctx, 6, 6, 1, 1, '#1e293b'); // olhos serenos
    px(ctx, 9, 6, 1, 1, '#1e293b');

    // Chapéu cerimonial Eboshi preto & ouro
    px(ctx, 6, 1, 4, 4, '#1e293b');
    px(ctx, 7, 1, 2, 3, '#334155');
    px(ctx, 5, 4, 6, 1, '#facc15');

    // Cajado dourado (Shakujō) com argolas sagradas à direita
    px(ctx, 13, 3, 1, 18, '#78350f');
    px(ctx, 12, 2, 3, 3, '#facc15');
    px(ctx, 13, 3, 1, 1, '#fef08a');

    return canvas;
  }

  private buildTimeAttackHostSprite(): HTMLCanvasElement {
    const w = 16; // 48px
    const h = 22; // 66px
    const { canvas, ctx } = createPixelBuffer(w, h);

    // Manto índigo & cinto âmbar do Cronometrista Tokei
    px(ctx, 3, 10, 8, 11, '#0f172a');
    px(ctx, 4, 11, 6, 9, '#1d4ed8');
    px(ctx, 4, 15, 6, 2, '#f59e0b');
    px(ctx, 6, 15, 2, 2, '#fef08a');

    // Cabeça & óculos dourados de cronometrista
    px(ctx, 4, 4, 6, 7, '#0f172a');
    px(ctx, 5, 5, 4, 5, '#fde68a');
    px(ctx, 4, 3, 6, 2, '#1e3a8a');
    px(ctx, 5, 5, 4, 1, '#f59e0b');
    px(ctx, 5, 7, 1, 1, '#1e293b');
    px(ctx, 8, 7, 1, 1, '#1e293b');

    // Placa/Suporte de Cronómetro ao lado direito
    px(ctx, 12, 9, 2, 12, '#78350f');
    px(ctx, 11, 4, 4, 5, '#b45309');
    px(ctx, 12, 5, 2, 3, '#fef3c7');
    px(ctx, 12, 3, 2, 1, '#facc15');

    return canvas;
  }
}
