/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BiomeType, Camera, NPC, TeamId } from './types';
import { EntityHitbox, YSortableEntity } from './renderPipeline';

type SpriteBuffer = OffscreenCanvas | HTMLCanvasElement;

export interface TeamMetadata {
  id: TeamId;
  leaderName: string;
  teamName: string;
  shortName: string;
  quadrantLabel: string;
  mask: 'ushi' | 'karasu' | 'inari' | 'kappa';
  primaryColor: string;
  darkColor: string;
  lightColor: string;
  accentColor: string;
  motto: string;
  recruitmentLines: string[];
  captainLines: string[];
}

export interface TeamStanding {
  id: TeamId;
  teamName: string;
  leaderName: string;
  primaryColor: string;
  lightColor: string;
  accentColor: string;
  points: number;
  trophies: number;
  sideTrophies: number;
  fractionsSolved: number;
  isPlayerTeam: boolean;
  progressRatio: number;
}

export interface CampColliderBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface CampPlacement {
  teamId: TeamId;
  tentX: number;
  tentSortY: number;
  leaderX: number;
  leaderY: number;
  lanternPhase: number;
}

const OUTLINE = '#1a1618';

export const TEAM_METADATA: Record<TeamId, TeamMetadata> = {
  BLUE: {
    id: 'BLUE',
    leaderName: 'Ushi',
    teamName: 'Equipa Azul',
    shortName: 'AZUL',
    quadrantLabel: 'Noroeste da Praça',
    mask: 'ushi',
    primaryColor: '#1d4ed8',
    darkColor: '#1e3a8a',
    lightColor: '#60a5fa',
    accentColor: '#fbbf24',
    motto: 'Força firme e foco imbatível!',
    recruitmentLines: [
      'Saudações, Lucky! Eu sou Ushi, capitão da Equipa Azul! Treinamos com disciplina e coração de touro.',
      'Cada pergaminho conquistado e cada fração resolvida soma pontos preciosos para a nossa tenda no placar sul!',
      'Junte-se à Equipa Azul e vamos erguer os chifres dourados da vitória por toda a ilha!',
    ],
    captainLines: [
      'Ei, capitã Lucky! A Equipa Azul vibra com cada pergaminho seu — força e precisão nos ralis!',
      'Continue resolvendo frações nos desafios e baús da ilha para manter o Azul no topo do Quadro de Classificação!',
    ],
  },
  RED: {
    id: 'RED',
    leaderName: 'Karasu',
    teamName: 'Equipa Vermelha',
    shortName: 'VERMELHA',
    quadrantLabel: 'Nordeste da Praça',
    mask: 'karasu',
    primaryColor: '#b91c1c',
    darkColor: '#7f1d1d',
    lightColor: '#f87171',
    accentColor: '#facc15',
    motto: 'Velocidade no voo, precisão na mente!',
    recruitmentLines: [
      'Há! Chegou na hora certa, Lucky! Sou Karasu, líder da Equipa Vermelha — ágil como o vento nas asas!',
      'Se você gosta de ritmo rápido e reflexos afiados no Dash, a nossa tenda carmesim é o seu lugar!',
      'Aceite o desafio e represente a Equipa Vermelha na corrida pelos 7 Pergaminhos Sagrados!',
    ],
    captainLines: [
      'Voando alto, Lucky! A Equipa Vermelha inteira está torcendo pelas suas manobras e cálculos velozes!',
      'Mostre aos campeões que ninguém segura a nossa velocidade — rumo ao topo do placar!',
    ],
  },
  YELLOW: {
    id: 'YELLOW',
    leaderName: 'Inari',
    teamName: 'Equipa Amarela',
    shortName: 'AMARELA',
    quadrantLabel: 'Sudoeste da Praça',
    mask: 'inari',
    primaryColor: '#d97706',
    darkColor: '#92400e',
    lightColor: '#fbbf24',
    accentColor: '#fffbeb',
    motto: 'Sabedoria serena ilumina cada fração!',
    recruitmentLines: [
      'Que alegria receber você no nosso pavilhão, Lucky! Eu sou Inari, guardiã da Equipa Amarela.',
      'Aqui valorizamos a clareza de pensamento, a calma nos cálculos e o brilho gentil das lanternas.',
      'Venha para a Equipa Amarela e deixe as duas caudas douradas guiarem seus passos pela ilha!',
    ],
    captainLines: [
      'Sua sabedoria brilha como ouro, Lucky! As lanternas da Equipa Amarela reluzem ainda mais com você conosco.',
      'Respire fundo antes de cada fração — juntos levaremos o Amarelo ao primeiro lugar no placar!',
    ],
  },
  GREEN: {
    id: 'GREEN',
    leaderName: 'Kappa',
    teamName: 'Equipa Verde',
    shortName: 'VERDE',
    quadrantLabel: 'Sudeste da Praça',
    mask: 'kappa',
    primaryColor: '#15803d',
    darkColor: '#14532d',
    lightColor: '#4ade80',
    accentColor: '#fde047',
    motto: 'Equilíbrio na cabeça, energia nos pés!',
    recruitmentLines: [
      'Tchibum! Bem-vinda ao acampamento mais refrescante da praça, Lucky! Eu sou Kappa, líder da Equipa Verde!',
      'Se conseguir equilibrar o pensamento como eu equilibro a água na cabeça, nenhuma fração vai derrubar você!',
      'Mergulhe de cabeça na Equipa Verde e venha pular rumo à liderança do placar!',
    ],
    captainLines: [
      'Isso aí, parceira Lucky! O prato de água até brilha de empolgação vendo a Equipa Verde subir no placar!',
      'Siga explorando os mares, bambuzais e montanhas — cada fração resolvida refresca a nossa pontuação!',
    ],
  },
};

const SPORT_TIPS: { biome: BiomeType; tip: string }[] = [
  {
    biome: 'BAMBU',
    tip: 'Dica da ilha: na Floresta de Bambu a noroeste, divida numerador e denominador pelo mesmo número para simplificar os ralis do Tengu!',
  },
  {
    biome: 'NEVE',
    tip: 'Dica da ilha: na Montanha Nevada ao norte, subtraia os metros escalados do total para achar a fração que falta até o topo com Fukuro!',
  },
  {
    biome: 'LAGO_LOTUS',
    tip: 'Dica da ilha: no Lago de Lótus a oeste, calcular uma fração de outra fração com Yoichi é só multiplicar em cima e embaixo!',
  },
  {
    biome: 'PALACIO_AGUA',
    tip: 'Dica da ilha: no Palácio Subaquático a sudeste, converta décimos, centésimos e percentagens no ritmo do koto para brilhar com a Princesa Otohime!',
  },
  {
    biome: 'CIDADE_SKATE',
    tip: 'Dica da ilha: na Cidade Tanooki a leste, lembre que uma volta inteira tem 360° — 180° vale 1/2 e 90° vale 1/4!',
  },
  {
    biome: 'DESERTO',
    tip: 'Dica da ilha: na Praia Tropical ao sul, quando os denominadores são iguais, some apenas os numeradores para vencer a corrida com Kijimuna!',
  },
  {
    biome: 'LAVA',
    tip: 'Dica da ilha: no Campo de Lava a nordeste, vença os Irmãos Oni no Rugby dominando multiplicação e divisão de frações!',
  },
];

const RIVAL_BASE_OFFSETS: Record<TeamId, number> = {
  BLUE: 240,
  RED: 265,
  YELLOW: 225,
  GREEN: 250,
};

export function computeTeamStandings(
  selectedTeam: TeamId | null,
  defeatedChampions: BiomeType[],
  solvedFractionsCount: number,
  chestsOpened: number,
  sideQuestTrophiesCount: number = 0
): TeamStanding[] {
  const trophies = defeatedChampions.length;
  const playerContribution =
    trophies * 150 +
    solvedFractionsCount * 25 +
    chestsOpened * 15 +
    sideQuestTrophiesCount * 50;
  const worldPace =
    trophies * 95 +
    solvedFractionsCount * 10 +
    sideQuestTrophiesCount * 22;

  const order: TeamId[] = ['BLUE', 'RED', 'YELLOW', 'GREEN'];
  const raw = order.map((id) => {
    const meta = TEAM_METADATA[id];
    const isPlayerTeam = selectedTeam === id;
    const base = RIVAL_BASE_OFFSETS[id];
    const points = isPlayerTeam
      ? base + playerContribution
      : base + Math.round(worldPace * (id === 'RED' ? 0.92 : id === 'BLUE' ? 0.88 : id === 'GREEN' ? 0.84 : 0.8));

    return {
      id,
      teamName: meta.teamName,
      leaderName: meta.leaderName,
      primaryColor: meta.primaryColor,
      lightColor: meta.lightColor,
      accentColor: meta.accentColor,
      points,
      trophies: isPlayerTeam ? trophies : Math.max(0, Math.min(6, Math.floor(worldPace / 170))),
      sideTrophies: isPlayerTeam
        ? sideQuestTrophiesCount
        : Math.max(0, Math.min(22, Math.floor(sideQuestTrophiesCount * 0.6))),
      fractionsSolved: isPlayerTeam ? solvedFractionsCount : Math.floor(solvedFractionsCount * 0.65),
      isPlayerTeam,
      progressRatio: 0,
    };
  });

  const maxPoints = Math.max(450, ...raw.map((r) => r.points));
  return raw
    .map((r) => ({
      ...r,
      progressRatio: Math.max(0.14, Math.min(1, r.points / maxPoints)),
    }))
    .sort((a, b) => b.points - a.points);
}

function createOffscreenBuffer(w: number, h: number): {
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
 * Gerencia os 4 Acampamentos Tradicionais (Jinmaku), os 4 Líderes das Equipas
 * (Ushi, Karasu, Inari e Kappa em 26x30 -> 52x60) e o Quadro de Classificação
 * de Madeira no lado sul da Praça Central (HUB_CENTRAL).
 */
export const TEAM_CAMP_COORDS: Record<
  TeamId,
  { tentX: number; tentSortY: number; leaderX: number; leaderY: number; lanternPhase: number }
> = {
  BLUE: {
    tentX: 2618,
    tentSortY: 1956,
    leaderX: 2718,
    leaderY: 1972,
    lanternPhase: 0.3,
  },
  RED: {
    tentX: 3098,
    tentSortY: 1956,
    leaderX: 3042,
    leaderY: 1972,
    lanternPhase: 1.8,
  },
  YELLOW: {
    tentX: 2618,
    tentSortY: 2324,
    leaderX: 2720,
    leaderY: 2304,
    lanternPhase: 3.1,
  },
  GREEN: {
    tentX: 3098,
    tentSortY: 2324,
    leaderX: 3040,
    leaderY: 2304,
    lanternPhase: 4.4,
  },
};

export class TeamLeadersAndCampsManager {
  public static readonly LEADER_GRID_W = 26;
  public static readonly LEADER_GRID_H = 30;
  public static readonly LEADER_RENDER_W = 52;
  public static readonly LEADER_RENDER_H = 60;

  public static readonly TENT_GRID_W = 46;
  public static readonly TENT_GRID_H = 36;
  public static readonly TENT_RENDER_W = 92;
  public static readonly TENT_RENDER_H = 72;

  public static readonly BOARD_GRID_W = 52;
  public static readonly BOARD_GRID_H = 42;
  public static readonly BOARD_RENDER_W = 104;
  public static readonly BOARD_RENDER_H = 84;

  // Quatro quadrantes da Praça Central junto às 4 bandeiras Nobori
  private readonly camps: CampPlacement[] = [
    { teamId: 'BLUE', ...TEAM_CAMP_COORDS.BLUE },
    { teamId: 'RED', ...TEAM_CAMP_COORDS.RED },
    { teamId: 'YELLOW', ...TEAM_CAMP_COORDS.YELLOW },
    { teamId: 'GREEN', ...TEAM_CAMP_COORDS.GREEN },
  ];

  // Quadro de Classificação no lado sul da Praça Central (deixa faixas livres dos dois lados e rumo ao sul)
  private readonly leaderboardPos = {
    x: 2852,
    sortY: 2368,
  };

  private readonly leaderAtlas: Map<string, SpriteBuffer> = new Map();
  private readonly tentBaseAtlas: Map<TeamId, SpriteBuffer> = new Map();
  private readonly tentOverhangAtlas: Map<TeamId, SpriteBuffer> = new Map();
  private leaderboardBaseSprite: SpriteBuffer | null = null;
  private readonly hitboxes: CampColliderBox[] = [];

  constructor() {
    if (typeof document !== 'undefined' || typeof OffscreenCanvas !== 'undefined') {
      this.buildAllSprites();
    }
    this.buildHitboxes();
  }

  private buildHitboxes(): void {
    this.hitboxes.length = 0;

    for (const camp of this.camps) {
      // Base/postes da tenda Jinmaku (permite contorno suave nas quinas)
      this.hitboxes.push({
        x: camp.tentX + 8,
        y: camp.tentSortY - 22,
        width: TeamLeadersAndCampsManager.TENT_RENDER_W - 16,
        height: 20,
      });

      // Pés do líder da equipa
      this.hitboxes.push({
        x: camp.leaderX + 2,
        y: camp.leaderY + 18,
        width: 28,
        height: 14,
      });
    }

    // Base dos dois postes do Quadro de Classificação sul
    this.hitboxes.push({
      x: this.leaderboardPos.x + 8,
      y: this.leaderboardPos.sortY - 18,
      width: TeamLeadersAndCampsManager.BOARD_RENDER_W - 16,
      height: 16,
    });
  }

  public getCollisionHitboxes(): CampColliderBox[] {
    return this.hitboxes;
  }

  private buildAllSprites(): void {
    const teams: TeamId[] = ['BLUE', 'RED', 'YELLOW', 'GREEN'];
    for (const teamId of teams) {
      for (let f = 0; f < 3; f++) {
        const idleBuf = createOffscreenBuffer(
          TeamLeadersAndCampsManager.LEADER_GRID_W,
          TeamLeadersAndCampsManager.LEADER_GRID_H
        );
        this.paintLeaderFrame(idleBuf.ctx, teamId, 'IDLE', f);
        this.leaderAtlas.set(`${teamId}_IDLE_${f}`, idleBuf.canvas);
      }
      for (let f = 0; f < 2; f++) {
        const celBuf = createOffscreenBuffer(
          TeamLeadersAndCampsManager.LEADER_GRID_W,
          TeamLeadersAndCampsManager.LEADER_GRID_H
        );
        this.paintLeaderFrame(celBuf.ctx, teamId, 'CELEBRATE', f);
        this.leaderAtlas.set(`${teamId}_CELEBRATE_${f}`, celBuf.canvas);
      }

      const baseBuf = createOffscreenBuffer(
        TeamLeadersAndCampsManager.TENT_GRID_W,
        TeamLeadersAndCampsManager.TENT_GRID_H
      );
      this.paintTentBase(baseBuf.ctx, teamId);
      this.tentBaseAtlas.set(teamId, baseBuf.canvas);

      const overBuf = createOffscreenBuffer(
        TeamLeadersAndCampsManager.TENT_GRID_W,
        18
      );
      this.paintTentOverhang(overBuf.ctx, teamId);
      this.tentOverhangAtlas.set(teamId, overBuf.canvas);
    }

    const boardBuf = createOffscreenBuffer(
      TeamLeadersAndCampsManager.BOARD_GRID_W,
      TeamLeadersAndCampsManager.BOARD_GRID_H
    );
    this.paintLeaderboardFrame(boardBuf.ctx);
    this.leaderboardBaseSprite = boardBuf.canvas;
  }

  /**
   * Camada 1: Tapetes cerimoniais sob os acampamentos e anel de brilho sob o líder escolhido.
   */
  public renderLayer1CampGround(
    ctx: CanvasRenderingContext2D,
    camera: Camera,
    timeMs: number,
    selectedTeam: TeamId | null,
    playerPos: { x: number; y: number }
  ): void {
    ctx.save();
    for (const camp of this.camps) {
      const meta = TEAM_METADATA[camp.teamId];
      const tx = Math.round(camp.tentX - camera.x);
      const ty = Math.round(camp.tentSortY - 22 - camera.y);
      if (tx < -140 || tx > 940 || ty < -120 || ty > 560) continue;

      // Esteira tatami colorida diante da tenda
      ctx.fillStyle = 'rgba(28, 25, 23, 0.35)';
      ctx.fillRect(tx + 12, ty + 14, 68, 20);
      ctx.fillStyle = meta.darkColor;
      ctx.globalAlpha = 0.45;
      ctx.fillRect(tx + 14, ty + 15, 64, 16);
      ctx.strokeStyle = meta.accentColor;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 1;
      ctx.strokeRect(tx + 15.5, ty + 16.5, 61, 13);

      // Halo cerimonial sob os pés do líder
      const lx = Math.round(camp.leaderX + 16 - camera.x);
      const ly = Math.round(camp.leaderY + 30 - camera.y);
      const isChosen = selectedTeam === camp.teamId;
      const dist = Math.hypot(playerPos.x - camp.leaderX, playerPos.y - camp.leaderY);
      const pulse = (Math.sin(timeMs * 0.004 + camp.lanternPhase) + 1) * 0.5;

      ctx.globalAlpha = isChosen ? 0.58 + pulse * 0.25 : dist < 72 ? 0.45 : 0.26;
      ctx.strokeStyle = isChosen ? '#fbbf24' : meta.lightColor;
      ctx.lineWidth = isChosen ? 2 : 1.3;
      ctx.beginPath();
      ctx.ellipse(lx, ly, isChosen ? 22 : 18, isChosen ? 9.5 : 8, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Base pavimentada sob o Quadro de Classificação sul
    const bx = Math.round(this.leaderboardPos.x - camera.x);
    const by = Math.round(this.leaderboardPos.sortY - 14 - camera.y);
    if (bx > -140 && bx < 940 && by > -100 && by < 550) {
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = '#451a03';
      ctx.fillRect(bx + 6, by + 2, 92, 16);
      ctx.globalAlpha = 0.6;
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 1;
      ctx.strokeRect(bx + 6.5, by + 2.5, 91, 15);
    }

    ctx.restore();
  }

  /**
   * Camada 2: Tendas base/postes, os 4 Líderes (52x60) e o Quadro de Classificação de Madeira.
   */
  public getYSortableEntities(
    camera: Camera,
    selectedTeam: TeamId | null,
    playerPos: { x: number; y: number },
    defeatedChampions: BiomeType[],
    solvedFractionsCount: number,
    chestsOpened: number,
    sideQuestTrophiesCount: number = 0,
    getLeaderReaction?: (teamId: TeamId) => { jumpOffsetY: number; facing?: 'UP' | 'DOWN' | 'LEFT' | 'RIGHT' }
  ): YSortableEntity[] {
    const entities: YSortableEntity[] = [];
    const standings = computeTeamStandings(
      selectedTeam,
      defeatedChampions,
      solvedFractionsCount,
      chestsOpened,
      sideQuestTrophiesCount
    );

    for (const camp of this.camps) {
      const meta = TEAM_METADATA[camp.teamId];
      const tentDrawX = camp.tentX;
      const tentDrawY = camp.tentSortY - TeamLeadersAndCampsManager.TENT_RENDER_H;

      // 1. Base e pilares da tenda Jinmaku (Camada 2)
      entities.push({
        id: `camp_tent_base_${camp.teamId}`,
        x: tentDrawX,
        y: tentDrawY,
        width: TeamLeadersAndCampsManager.TENT_RENDER_W,
        height: TeamLeadersAndCampsManager.TENT_RENDER_H,
        sortY: camp.tentSortY,
        occludable: true,
        hitbox: {
          offsetX: 8,
          offsetY: TeamLeadersAndCampsManager.TENT_RENDER_H - 22,
          width: TeamLeadersAndCampsManager.TENT_RENDER_W - 16,
          height: 20,
        },
        shadowRadiusX: 36,
        render: (ctx) => {
          const buf = this.tentBaseAtlas.get(camp.teamId);
          if (!buf) return;
          const prev = ctx.imageSmoothingEnabled;
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(
            buf,
            Math.round(tentDrawX - camera.x),
            Math.round(tentDrawY - camera.y),
            TeamLeadersAndCampsManager.TENT_RENDER_W,
            TeamLeadersAndCampsManager.TENT_RENDER_H
          );
          ctx.imageSmoothingEnabled = prev;
        },
      });

      // 2. Líder da Equipa (26x30 -> 52x60) ancorado em leaderX/leaderY
      const leaderDrawX = camp.leaderX - 10; // centra 52px sobre leaderX + 16
      const leaderDrawY = camp.leaderY - 28; // pés em leaderY + 32
      const distToPlayer = Math.hypot(playerPos.x - camp.leaderX, playerPos.y - camp.leaderY);
      const isCelebrating = selectedTeam === camp.teamId && distToPlayer < 88;
      const reaction = getLeaderReaction?.(camp.teamId);

      entities.push({
        id: `team_leader_${camp.teamId}`,
        x: leaderDrawX,
        y: leaderDrawY,
        width: TeamLeadersAndCampsManager.LEADER_RENDER_W,
        height: TeamLeadersAndCampsManager.LEADER_RENDER_H,
        sortY: camp.leaderY + 32,
        hitbox: {
          offsetX: 12,
          offsetY: 44,
          width: 28,
          height: 14,
        },
        shadowRadiusX: 18,
        render: (ctx, timeMs) => {
          const state = isCelebrating ? 'CELEBRATE' : 'IDLE';
          const frameCount = isCelebrating ? 2 : 3;
          const stepMs = isCelebrating ? 200 : 280;
          const frame = Math.floor(timeMs / stepMs) % frameCount;
          const buf = this.leaderAtlas.get(`${camp.teamId}_${state}_${frame}`);
          if (!buf) return;

          const rx = Math.round(leaderDrawX - camera.x);
          const ry = Math.round(leaderDrawY - camera.y + (reaction?.jumpOffsetY ?? 0));
          const prev = ctx.imageSmoothingEnabled;
          ctx.imageSmoothingEnabled = false;
          if (reaction?.facing === 'LEFT') {
            ctx.save();
            ctx.translate(rx + TeamLeadersAndCampsManager.LEADER_RENDER_W, ry);
            ctx.scale(-1, 1);
            ctx.drawImage(
              buf,
              0,
              0,
              TeamLeadersAndCampsManager.LEADER_RENDER_W,
              TeamLeadersAndCampsManager.LEADER_RENDER_H
            );
            ctx.restore();
          } else {
            ctx.drawImage(
              buf,
              rx,
              ry,
              TeamLeadersAndCampsManager.LEADER_RENDER_W,
              TeamLeadersAndCampsManager.LEADER_RENDER_H
            );
          }
          ctx.imageSmoothingEnabled = prev;

          // Selo lateral compacto do líder escolhido
          if (selectedTeam === camp.teamId) {
            const glint = Math.sin(timeMs * 0.006) > 0;
            ctx.fillStyle = OUTLINE;
            ctx.fillRect(rx + 42, ry + 4, 8, 8);
            ctx.fillStyle = glint ? '#fef08a' : meta.accentColor;
            ctx.fillRect(rx + 43, ry + 5, 6, 6);
            ctx.fillStyle = meta.primaryColor;
            ctx.fillRect(rx + 45, ry + 7, 2, 2);
          }
        },
      });
    }

    // 3. Quadro de Classificação de Madeira (Leaderboard Stand no sul da Praça Central)
    const boardDrawX = this.leaderboardPos.x;
    const boardDrawY = this.leaderboardPos.sortY - TeamLeadersAndCampsManager.BOARD_RENDER_H;
    entities.push({
      id: 'hub_team_leaderboard_stand',
      x: boardDrawX,
      y: boardDrawY,
      width: TeamLeadersAndCampsManager.BOARD_RENDER_W,
      height: TeamLeadersAndCampsManager.BOARD_RENDER_H,
      sortY: this.leaderboardPos.sortY,
      occludable: true,
      hitbox: {
        offsetX: 8,
        offsetY: TeamLeadersAndCampsManager.BOARD_RENDER_H - 18,
        width: TeamLeadersAndCampsManager.BOARD_RENDER_W - 16,
        height: 16,
      },
      shadowRadiusX: 44,
      render: (ctx, timeMs) => {
        this.renderLeaderboardStand(
          ctx,
          Math.round(boardDrawX - camera.x),
          Math.round(boardDrawY - camera.y),
          timeMs,
          standings
        );
      },
    });

    return entities;
  }

  /**
   * Camada 3: Coberturas de lona superiores das 4 tendas Jinmaku (Overhang com transparência 0.72).
   */
  public renderTentOverhangs(
    ctx: CanvasRenderingContext2D,
    camera: Camera,
    playerPos: { x: number; y: number },
    timeMs: number
  ): void {
    for (const camp of this.camps) {
      const overhangBuf = this.tentOverhangAtlas.get(camp.teamId);
      if (!overhangBuf) continue;

      const ox = Math.round(camp.tentX - camera.x);
      const oy = Math.round(camp.tentSortY - TeamLeadersAndCampsManager.TENT_RENDER_H - camera.y);
      if (ox < -120 || ox > 920 || oy < -80 || oy > 520) continue;

      const isBehindRoof =
        playerPos.x + 28 > camp.tentX &&
        playerPos.x < camp.tentX + TeamLeadersAndCampsManager.TENT_RENDER_W &&
        playerPos.y + 32 < camp.tentSortY &&
        playerPos.y + 32 > camp.tentSortY - TeamLeadersAndCampsManager.TENT_RENDER_H - 10;

      ctx.save();
      if (isBehindRoof) {
        ctx.globalAlpha = 0.72;
      }
      const prev = ctx.imageSmoothingEnabled;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(
        overhangBuf,
        ox,
        oy,
        TeamLeadersAndCampsManager.TENT_RENDER_W,
        36
      );
      ctx.imageSmoothingEnabled = prev;

      // Oscilação sutil na lanterna pendente da tenda
      const meta = TEAM_METADATA[camp.teamId];
      const glow = (Math.sin(timeMs * 0.004 + camp.lanternPhase) + 1) * 0.5;
      ctx.fillStyle = meta.accentColor;
      ctx.globalAlpha = (isBehindRoof ? 0.72 : 1) * (0.45 + glow * 0.35);
      ctx.fillRect(ox + 10, oy + 32, 6, 4);
      ctx.fillRect(ox + TeamLeadersAndCampsManager.TENT_RENDER_W - 16, oy + 32, 6, 4);

      ctx.restore();
    }
  }

  /**
   * Camada 4: Balões pixel-art de recrutamento (!), estrela dourada de capitão (★) ou dica (?).
   */
  public renderLayer4Indicators(
    ctx: CanvasRenderingContext2D,
    camera: Camera,
    timeMs: number,
    selectedTeam: TeamId | null,
    nearbyTargetKey: string | null
  ): void {
    for (const camp of this.camps) {
      const targetKey = `LEADER_${camp.teamId}`;
      if (nearbyTargetKey === targetKey) continue; // Substituído pelo banner [E] quando Lucky está bem perto

      const sx = Math.round(camp.leaderX + 16 - camera.x);
      const sy = Math.round(camp.leaderY - 40 - camera.y);
      if (sx < -40 || sx > 840 || sy < -40 || sy > 490) continue;

      const bob = Math.round(Math.sin(timeMs * 0.005 + camp.lanternPhase) * 2.5);
      const bx = sx;
      const by = sy + bob;
      const meta = TEAM_METADATA[camp.teamId];

      ctx.save();
      if (selectedTeam === camp.teamId) {
        // Estrela dourada de capitão pixel-art sobre o líder da equipa escolhida
        ctx.fillStyle = 'rgba(250, 204, 21, 0.28)';
        ctx.beginPath();
        ctx.arc(bx, by - 2, 13, 0, Math.PI * 2);
        ctx.fill();

        const star = [
          '00011000',
          '00011000',
          '11111111',
          '01111110',
          '00111100',
          '01100110',
          '11000011',
        ];
        const pxSize = 2;
        const ox = bx - 8;
        const oy = by - 9;
        // Contorno escuro
        ctx.fillStyle = OUTLINE;
        ctx.fillRect(ox - 1, oy - 1, 18, 16);
        for (let r = 0; r < star.length; r++) {
          for (let c = 0; c < star[r].length; c++) {
            if (star[r][c] === '1') {
              ctx.fillStyle = (r + c) % 2 === 0 ? '#fde047' : '#f59e0b';
              ctx.fillRect(ox + c * pxSize, oy + r * pxSize, pxSize, pxSize);
            }
          }
        }
      } else {
        // Balão pixel-art animado: ! (recrutamento enquanto selectedTeam === null) ou ? (dica de ilha)
        const isRecruit = selectedTeam === null;
        const badgeColor = isRecruit ? meta.primaryColor : '#0f766e';
        const symbol = isRecruit ? '!' : '?';

        ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.fillRect(bx - 11, by - 10, 22, 18);

        ctx.fillStyle = '#1c1917';
        ctx.fillRect(bx - 11, by - 12, 22, 18);
        ctx.strokeStyle = isRecruit ? meta.lightColor : '#fbbf24';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(bx - 11, by - 12, 22, 18);

        // Ponteiro pixel-art
        ctx.fillStyle = '#1c1917';
        ctx.fillRect(bx - 3, by + 6, 6, 3);
        ctx.fillStyle = isRecruit ? meta.lightColor : '#fbbf24';
        ctx.fillRect(bx - 1, by + 9, 2, 2);

        // Fundo interior creme + símbolo ! ou ?
        ctx.fillStyle = '#fef3c7';
        ctx.fillRect(bx - 8, by - 9, 16, 12);
        ctx.fillStyle = badgeColor;
        ctx.font = '900 10px "Fredoka", "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(symbol, bx, by - 2.5);
      }
      ctx.restore();
    }
  }

  /**
   * Detecta se Lucky está próximo de um dos 4 Líderes ou do Quadro de Classificação.
   */
  public findNearbyInteractiveTarget(
    playerX: number,
    playerY: number,
    selectedTeam: TeamId | null,
    defeatedChampions: BiomeType[],
    solvedFractionsCount: number,
    chestsOpened: number,
    sideQuestTrophiesCount: number = 0
  ): { key: string; npc: NPC; bannerX: number; bannerY: number; actionLabel: string } | null {
    for (const camp of this.camps) {
      const dist = Math.hypot(playerX - camp.leaderX, playerY - camp.leaderY);
      if (dist < 72) {
        const meta = TEAM_METADATA[camp.teamId];
        const npc = this.buildLeaderNpc(
          camp,
          meta,
          selectedTeam,
          defeatedChampions
        );
        return {
          key: `LEADER_${camp.teamId}`,
          npc,
          bannerX: camp.leaderX + 16,
          bannerY: camp.leaderY - 46,
          actionLabel: 'FALAR',
        };
      }
    }

    const boardCenterX = this.leaderboardPos.x + TeamLeadersAndCampsManager.BOARD_RENDER_W / 2;
    const boardCenterY = this.leaderboardPos.sortY - 12;
    const boardDist = Math.hypot(playerX + 16 - boardCenterX, playerY + 16 - boardCenterY);
    if (boardDist < 84) {
      const npc = this.buildLeaderboardNpc(
        selectedTeam,
        defeatedChampions,
        solvedFractionsCount,
        chestsOpened,
        sideQuestTrophiesCount
      );
      return {
        key: 'HUB_LEADERBOARD',
        npc,
        bannerX: boardCenterX,
        bannerY: this.leaderboardPos.sortY - TeamLeadersAndCampsManager.BOARD_RENDER_H - 12,
        actionLabel: 'PLACAR',
      };
    }

    return null;
  }

  /**
   * Suporte a clique/toque direto sobre um Líder ou sobre o Quadro de Classificação.
   */
  public findClickedTarget(worldX: number, worldY: number): { x: number; y: number } | null {
    for (const camp of this.camps) {
      if (Math.hypot(worldX - (camp.leaderX + 16), worldY - camp.leaderY) < 52) {
        return { x: camp.leaderX, y: camp.leaderY + 24 };
      }
    }
    const boardCenterX = this.leaderboardPos.x + TeamLeadersAndCampsManager.BOARD_RENDER_W / 2;
    const boardCenterY = this.leaderboardPos.sortY - 38;
    if (
      Math.abs(worldX - boardCenterX) < 56 &&
      Math.abs(worldY - boardCenterY) < 44
    ) {
      return { x: boardCenterX - 16, y: this.leaderboardPos.sortY + 10 };
    }
    return null;
  }

  private buildLeaderNpc(
    camp: CampPlacement,
    meta: TeamMetadata,
    selectedTeam: TeamId | null,
    defeatedChampions: BiomeType[]
  ): NPC {
    let dialogue: NPC['dialogue'];
    if (selectedTeam === null) {
      dialogue = [
        { speaker: 'NPC', text: meta.recruitmentLines[0] },
        {
          speaker: 'LUCKY',
          expression: 'confused',
          text: `Cada tenda da Praça Central parece tão animada! O que a ${meta.teamName} faz para somar pontos no placar?`,
        },
        { speaker: 'NPC', text: meta.recruitmentLines[1] },
        { speaker: 'NPC', text: meta.recruitmentLines[2] },
        {
          speaker: 'LUCKY',
          expression: 'determined',
          text: `Se eu escolher a ${meta.teamName}, posso começar a pontuar imediatamente para ${meta.leaderName}!`,
        },
      ];
    } else if (selectedTeam === camp.teamId) {
      const nextChallenge = SPORT_TIPS.find((s) => !defeatedChampions.includes(s.biome));
      dialogue = [
        { speaker: 'NPC', text: meta.captainLines[0] },
        {
          speaker: 'LUCKY',
          expression: 'happy',
          text: `Pode deixar, ${meta.leaderName}! Vou continuar conquistando Pergaminhos e troféus pela ${meta.teamName}!`,
        },
        {
          speaker: 'NPC',
          text: nextChallenge
            ? nextChallenge.tip
            : 'Incrível, Lucky! Todos os 7 Pergaminhos Sagrados já pertencem à ilha e à nossa equipa!',
        },
      ];
    } else {
      const nextChallenge = SPORT_TIPS.find((s) => !defeatedChampions.includes(s.biome));
      const tipText = nextChallenge
        ? nextChallenge.tip
        : 'Você já dominou todos os desafios da ilha! Parabéns pela campanha histórica!';
      const playerTeamName = TEAM_METADATA[selectedTeam].teamName;
      dialogue = [
        {
          speaker: 'NPC',
          text: `Olá, Lucky! Mesmo defendendo a ${playerTeamName}, você é sempre bem-vinda no acampamento da ${meta.teamName}!`,
        },
        { speaker: 'NPC', text: tipText },
        {
          speaker: 'LUCKY',
          expression: 'neutral',
          text: `Obrigado pela dica, ${meta.leaderName}! É bom saber que posso trocar de equipa livremente quando quiser.`,
        },
        {
          speaker: 'NPC',
          text: `Se quiser vestir as cores da ${meta.teamName} (${meta.motto}), basta clicar em "Trocar" aqui embaixo!`,
        },
      ];
    }

    return {
      nome: `${meta.leaderName} (${meta.teamName})`,
      x: camp.leaderX,
      y: camp.leaderY,
      color: meta.primaryColor,
      mask: meta.mask,
      biome: 'VILA',
      teamId: camp.teamId,
      dialogue,
    };
  }

  private buildLeaderboardNpc(
    selectedTeam: TeamId | null,
    defeatedChampions: BiomeType[],
    solvedFractionsCount: number,
    chestsOpened: number,
    sideQuestTrophiesCount: number = 0
  ): NPC {
    const standings = computeTeamStandings(
      selectedTeam,
      defeatedChampions,
      solvedFractionsCount,
      chestsOpened,
      sideQuestTrophiesCount
    );
    const leader = standings[0];
    const teamText = selectedTeam
      ? `Sua equipa atual é a ${TEAM_METADATA[selectedTeam].teamName}. Pergaminhos (+150 pts), troféus de habitantes (+50 pts), frações (+25 pts) e baús (+15 pts) impulsionam o placar!`
      : 'Você ainda não escolheu uma equipa! Visite Ushi, Karasu, Inari ou Kappa nos 4 cantos da Praça Central para somar seus pontos a uma bandeira.';

    return {
      nome: 'Quadro Oficial das Equipas',
      x: this.leaderboardPos.x + 36,
      y: this.leaderboardPos.sortY - 24,
      color: '#d97706',
      mask: 'leaderboard',
      biome: 'VILA',
      isLeaderboard: true,
      dialogue: [
        {
          speaker: 'NPC',
          text: `Liderança atual: ${leader.teamName} com ${leader.points} pontos!`,
        },
        {
          speaker: 'LUCKY',
          expression: selectedTeam ? 'determined' : 'confused',
          text: selectedTeam
            ? 'Cada Pergaminho, enigma dos habitantes e baú aberto faz a nossa pontuação disparar no placar!'
            : 'Preciso falar com Ushi, Karasu, Inari ou Kappa em uma das tendas da praça para defender uma equipa!',
        },
        { speaker: 'NPC', text: teamText },
      ],
    };
  }

  // ============================================================================
  // PIXEL-ART DO QUADRO DE CLASSIFICAÇÃO DE MADEIRA (52x42 -> 104x84)
  // ============================================================================
  private paintLeaderboardFrame(
    ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D
  ): void {
    // Postes de sustentação
    p(ctx, 7, 26, 5, 15, OUTLINE);
    p(ctx, 8, 27, 3, 13, '#78350f');
    p(ctx, 40, 26, 5, 15, OUTLINE);
    p(ctx, 41, 27, 3, 13, '#78350f');

    // Painel principal em madeira japonesa lacada
    p(ctx, 3, 5, 46, 26, OUTLINE);
    p(ctx, 4, 6, 44, 24, '#78350f');
    p(ctx, 5, 7, 42, 22, '#f5e6c8'); // fundo pergaminho claro para leitura nítida das barras

    // Telhadinho superior em telha escura e cume dourado
    p(ctx, 1, 2, 50, 5, OUTLINE);
    p(ctx, 2, 3, 48, 3, '#334155');
    p(ctx, 20, 1, 12, 3, OUTLINE);
    p(ctx, 21, 2, 10, 1, '#fbbf24');

    // Cantoneiras de latão
    p(ctx, 4, 6, 2, 2, '#fbbf24');
    p(ctx, 46, 6, 2, 2, '#fbbf24');
    p(ctx, 4, 28, 2, 2, '#fbbf24');
    p(ctx, 46, 28, 2, 2, '#fbbf24');
  }

  private renderLeaderboardStand(
    ctx: CanvasRenderingContext2D,
    rx: number,
    ry: number,
    timeMs: number,
    standings: TeamStanding[]
  ): void {
    if (this.leaderboardBaseSprite) {
      const prev = ctx.imageSmoothingEnabled;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(
        this.leaderboardBaseSprite,
        rx,
        ry,
        TeamLeadersAndCampsManager.BOARD_RENDER_W,
        TeamLeadersAndCampsManager.BOARD_RENDER_H
      );
      ctx.imageSmoothingEnabled = prev;
    }

    // 4 barras horizontais em pixel art ao vivo (escala 2x do painel interno: x + 12..92, y + 18..54)
    const barStartX = rx + 24;
    const barMaxW = 62;
    const rowYStart = ry + 18;

    for (let i = 0; i < standings.length; i++) {
      const team = standings[i];
      const rowY = rowYStart + i * 9;

      // Insígnia quadrada colorida da equipa
      ctx.fillStyle = OUTLINE;
      ctx.fillRect(rx + 12, rowY, 8, 7);
      ctx.fillStyle = team.primaryColor;
      ctx.fillRect(rx + 13, rowY + 1, 6, 5);
      if (team.isPlayerTeam) {
        ctx.fillStyle = '#fde047';
        ctx.fillRect(rx + 15, rowY + 2, 2, 3);
      }

      // Trilho da barra
      ctx.fillStyle = '#d6c3a3';
      ctx.fillRect(barStartX, rowY + 1, barMaxW, 5);

      // Preenchimento proporcional
      const fillW = Math.max(6, Math.round(barMaxW * team.progressRatio));
      ctx.fillStyle = team.primaryColor;
      ctx.fillRect(barStartX, rowY + 1, fillW, 5);
      ctx.fillStyle = team.lightColor;
      ctx.fillRect(barStartX, rowY + 1, fillW, 2);

      // Coroa dourada pulsante na líder (#1)
      if (i === 0) {
        const sparkle = Math.sin(timeMs * 0.006) > 0;
        ctx.fillStyle = sparkle ? '#fef08a' : '#f59e0b';
        ctx.fillRect(barStartX + fillW - 3, rowY - 1, 4, 3);
      }
    }
  }

  // ============================================================================
  // PIXEL-ART DAS 4 TENDAS JINMAKU (BASE CAMADA 2 + COBERTURA CAMADA 3)
  // ============================================================================
  private paintTentBase(
    ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D,
    teamId: TeamId
  ): void {
    const meta = TEAM_METADATA[teamId];

    // Sombra interior e fundo do pavilhão
    p(ctx, 4, 14, 38, 20, OUTLINE);
    p(ctx, 5, 15, 36, 18, '#292524');

    // Cortina Jinmaku listrada (branco creme + cor da equipa)
    p(ctx, 5, 15, 11, 17, '#fffdf9');
    p(ctx, 5, 15, 5, 17, meta.primaryColor);
    p(ctx, 30, 15, 11, 17, '#fffdf9');
    p(ctx, 36, 15, 5, 17, meta.primaryColor);

    // Faixa superior bordada do Jinmaku
    p(ctx, 5, 15, 36, 3, meta.darkColor);
    p(ctx, 5, 17, 36, 1, meta.accentColor);

    // Postes frontais e traseiros de madeira
    p(ctx, 3, 14, 3, 21, OUTLINE);
    p(ctx, 4, 15, 1, 19, '#b45309');
    p(ctx, 40, 14, 3, 21, OUTLINE);
    p(ctx, 41, 15, 1, 19, '#b45309');

    // Mesa/estandarte interno com emblema temático
    p(ctx, 17, 23, 12, 9, OUTLINE);
    p(ctx, 18, 24, 10, 7, '#78350f');
    p(ctx, 19, 25, 8, 2, meta.lightColor);
    if (teamId === 'BLUE') {
      // Chifres dourados
      p(ctx, 20, 27, 2, 2, '#fbbf24');
      p(ctx, 24, 27, 2, 2, '#fbbf24');
      p(ctx, 22, 28, 2, 2, '#fbbf24');
    } else if (teamId === 'RED') {
      // Asa de corvo
      p(ctx, 20, 27, 6, 3, '#0f172a');
      p(ctx, 25, 28, 2, 1, '#facc15');
    } else if (teamId === 'YELLOW') {
      // Cauda dupla dourada
      p(ctx, 20, 27, 2, 3, '#fbbf24');
      p(ctx, 24, 27, 2, 3, '#fbbf24');
    } else {
      // Carapaça verde
      p(ctx, 20, 27, 6, 3, '#22c55e');
      p(ctx, 21, 28, 4, 1, '#fde047');
    }
  }

  private paintTentOverhang(
    ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D,
    teamId: TeamId
  ): void {
    const meta = TEAM_METADATA[teamId];

    // Telhado de lona tradicional japonês inclinado (Camada 3 Overhang)
    p(ctx, 6, 2, 34, 4, OUTLINE);
    p(ctx, 3, 5, 40, 6, OUTLINE);
    p(ctx, 1, 10, 44, 6, OUTLINE);

    p(ctx, 7, 3, 32, 3, meta.darkColor);
    p(ctx, 4, 6, 38, 4, meta.primaryColor);
    p(ctx, 2, 11, 42, 4, meta.lightColor);

    // Listras verticais brancas tradicionais na lona
    for (let sx = 9; sx <= 37; sx += 7) {
      p(ctx, sx, 6, 2, 9, '#fffdf9');
    }

    // Brasão central no frontão do telhado
    p(ctx, 19, 5, 8, 7, OUTLINE);
    p(ctx, 20, 6, 6, 5, '#fffdf9');
    if (teamId === 'BLUE') {
      p(ctx, 20, 6, 2, 2, '#f59e0b');
      p(ctx, 24, 6, 2, 2, '#f59e0b');
      p(ctx, 21, 8, 4, 2, meta.primaryColor);
    } else if (teamId === 'RED') {
      p(ctx, 21, 7, 4, 3, '#0f172a');
      p(ctx, 24, 8, 2, 1, '#facc15');
    } else if (teamId === 'YELLOW') {
      p(ctx, 21, 7, 2, 3, '#f59e0b');
      p(ctx, 23, 7, 2, 3, '#d97706');
    } else {
      p(ctx, 21, 7, 4, 3, '#16a34a');
      p(ctx, 22, 6, 2, 1, '#7dd3fc');
    }

    // Lanternas pendentes nos cantos frontais
    p(ctx, 4, 14, 4, 4, OUTLINE);
    p(ctx, 5, 15, 2, 2, meta.accentColor);
    p(ctx, 38, 14, 4, 4, OUTLINE);
    p(ctx, 39, 15, 2, 2, meta.accentColor);
  }

  // ============================================================================
  // PIXEL-ART DOS 4 LÍDERES DAS EQUIPAS (26x30 INTERNO -> 52x60 MUNDO)
  // ============================================================================
  private paintLeaderFrame(
    ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D,
    teamId: TeamId,
    state: 'IDLE' | 'CELEBRATE',
    frame: number
  ): void {
    switch (teamId) {
      case 'BLUE':
        this.paintUshi(ctx, state, frame);
        break;
      case 'RED':
        this.paintKarasu(ctx, state, frame);
        break;
      case 'YELLOW':
        this.paintInari(ctx, state, frame);
        break;
      case 'GREEN':
        this.paintKappa(ctx, state, frame);
        break;
    }
  }

  // 1. USHI (Líder da Equipa Azul — Touro antropomórfico treinador)
  private paintUshi(
    ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D,
    state: 'IDLE' | 'CELEBRATE',
    frame: number
  ): void {
    const isCel = state === 'CELEBRATE';
    const tap = !isCel && frame === 1 ? -1 : 0;
    const bob = isCel ? (frame === 1 ? -2 : 0) : frame === 2 ? -1 : 0;

    // Cascos firmes (frame 1 bate o casco direito levemente)
    p(ctx, 7, 24, 5, 5, OUTLINE);
    p(ctx, 8, 25, 3, 3, '#292524');
    p(ctx, 14, 24 + tap, 5, 5, OUTLINE);
    p(ctx, 15, 25 + tap, 3, 3, '#292524');

    // Calças e torso musculoso castanho-escuro com faixa azul-real de treinador
    p(ctx, 6, 13 + bob, 14, 12, OUTLINE);
    p(ctx, 7, 14 + bob, 12, 10, '#5c3a21'); // pelagem castanho-escura
    p(ctx, 7, 15 + bob, 12, 4, '#1d4ed8'); // faixa/camisa azul-real
    p(ctx, 10, 17 + bob, 6, 2, '#fbbf24'); // emblema dourado no peito

    if (isCel) {
      // Braços erguidos comemorando
      p(ctx, 3, 8 + bob, 4, 8, OUTLINE);
      p(ctx, 4, 9 + bob, 2, 6, '#5c3a21');
      p(ctx, 19, 8 + bob, 4, 8, OUTLINE);
      p(ctx, 20, 9 + bob, 2, 6, '#5c3a21');
    } else {
      // Braços cruzados com confiança
      p(ctx, 5, 16 + bob, 16, 4, OUTLINE);
      p(ctx, 6, 17 + bob, 14, 2, '#7c4a2d');
      p(ctx, 11, 17 + bob, 4, 2, '#1e40af');
    }

    // Cabeça de touro + chifres curvos brancos + argola dourada
    p(ctx, 6, 4 + bob, 14, 10, OUTLINE);
    p(ctx, 7, 5 + bob, 12, 8, '#5c3a21');
    // Chifres curvos brancos
    p(ctx, 2, 2 + bob, 5, 4, OUTLINE);
    p(ctx, 3, 3 + bob, 3, 2, '#fffdf9');
    p(ctx, 19, 2 + bob, 5, 4, OUTLINE);
    p(ctx, 20, 3 + bob, 3, 2, '#fffdf9');
    // Focinho & argola dourada
    p(ctx, 9, 9 + bob, 8, 4, '#d6b394');
    p(ctx, 12, 11 + bob, 2, 2, '#fbbf24');
    // Olhos confiantes
    p(ctx, 9, 7 + bob, 2, 2, '#fffdf9');
    p(ctx, 10, 7 + bob, 1, 2, OUTLINE);
    p(ctx, 15, 7 + bob, 2, 2, '#fffdf9');
    p(ctx, 15, 7 + bob, 1, 2, OUTLINE);
  }

  // 2. KARASU (Líder da Equipa Vermelha — Corvo tengu-crow ágil)
  private paintKarasu(
    ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D,
    state: 'IDLE' | 'CELEBRATE',
    frame: number
  ): void {
    const isCel = state === 'CELEBRATE';
    const headBob = isCel ? (frame === 1 ? -2 : 0) : frame === 1 ? 1 : 0;
    const wingLift = isCel ? -3 : frame === 2 ? -1 : 0;

    // Garras amarelas
    p(ctx, 9, 24, 3, 5, OUTLINE);
    p(ctx, 10, 25, 1, 3, '#facc15');
    p(ctx, 14, 24, 3, 5, OUTLINE);
    p(ctx, 15, 25, 1, 3, '#facc15');

    // Asas negras azuladas nas costas
    p(ctx, 3, 14 + wingLift, 4, 10, OUTLINE);
    p(ctx, 4, 15 + wingLift, 2, 8, '#1e293b');
    p(ctx, 19, 14 + wingLift, 4, 10, OUTLINE);
    p(ctx, 20, 15 + wingLift, 2, 8, '#1e293b');

    // Corpo plumagem preta azulada + colete carmesim
    p(ctx, 7, 13, 12, 12, OUTLINE);
    p(ctx, 8, 14, 10, 10, '#0f172a');
    p(ctx, 9, 15, 8, 7, '#b91c1c');

    // Cachecol vermelho esvoaçante
    const scarfX = frame === 1 ? 20 : 19;
    p(ctx, 7, 11 + headBob, 12, 4, OUTLINE);
    p(ctx, 8, 12 + headBob, 10, 2, '#ef4444');
    p(ctx, scarfX, 12 + headBob, 4, 4, OUTLINE);
    p(ctx, scarfX + 1, 13 + headBob, 2, 2, '#dc2626');

    // Cabeça corvo com topete & bico amarelo afiado
    p(ctx, 8, 3 + headBob, 10, 9, OUTLINE);
    p(ctx, 9, 4 + headBob, 8, 7, '#1e293b');
    p(ctx, 11, 1 + headBob, 4, 3, OUTLINE);
    p(ctx, 12, 2 + headBob, 2, 2, '#0f172a');
    // Olhos espertos
    p(ctx, 10, 6 + headBob, 2, 2, '#fffdf9');
    p(ctx, 14, 6 + headBob, 2, 2, '#fffdf9');
    // Bico amarelo afiado
    p(ctx, 11, 8 + headBob, 5, 3, OUTLINE);
    p(ctx, 12, 9 + headBob, 3, 1, '#facc15');
  }

  // 3. INARI (Líder da Equipa Amarela — Raposa branca kitsune sacerdotisa)
  private paintInari(
    ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D,
    state: 'IDLE' | 'CELEBRATE',
    frame: number
  ): void {
    const isCel = state === 'CELEBRATE';
    const tailSway = frame === 1 ? -1 : frame === 2 ? 1 : 0;
    const hop = isCel && frame === 1 ? -2 : 0;

    // Duas caudas fofas brancas com pontas laranja-dourado (#f59e0b)
    p(ctx, 2, 14 + tailSway + hop, 6, 11, OUTLINE);
    p(ctx, 3, 15 + tailSway + hop, 4, 9, '#fffdf9');
    p(ctx, 3, 15 + tailSway + hop, 4, 3, '#f59e0b');

    p(ctx, 18, 14 - tailSway + hop, 6, 11, OUTLINE);
    p(ctx, 19, 15 - tailSway + hop, 4, 9, '#fffdf9');
    p(ctx, 19, 15 - tailSway + hop, 4, 3, '#f59e0b');

    // Sandálias
    p(ctx, 9, 25, 3, 4, OUTLINE);
    p(ctx, 10, 26, 1, 2, '#d97706');
    p(ctx, 14, 25, 3, 4, OUTLINE);
    p(ctx, 15, 26, 1, 2, '#d97706');

    // Vestes de sacerdotisa amarelas
    p(ctx, 7, 14 + hop, 12, 12, OUTLINE);
    p(ctx, 8, 15 + hop, 10, 10, '#f59e0b');
    p(ctx, 9, 15 + hop, 8, 4, '#fffbeb');
    p(ctx, 9, 19 + hop, 8, 2, '#b45309');

    // Aceno gentil com a pata (ou ambas erguidas na celebração)
    const pawLift = isCel ? -4 : frame === 1 ? -2 : 0;
    p(ctx, 4, 16 + hop, 3, 5, OUTLINE);
    p(ctx, 5, 17 + hop, 1, 3, '#fffdf9');
    p(ctx, 19, 14 + pawLift + hop, 3, 5, OUTLINE);
    p(ctx, 20, 15 + pawLift + hop, 1, 3, '#fffdf9');

    // Cabeça branca de kitsune + orelhas com pontas douradas
    p(ctx, 8, 5 + hop, 10, 9, OUTLINE);
    p(ctx, 9, 6 + hop, 8, 7, '#fffdf9');
    p(ctx, 7, 1 + hop, 4, 5, OUTLINE);
    p(ctx, 8, 2 + hop, 2, 3, '#f59e0b'); // ponta orelha esquerda
    p(ctx, 15, 1 + hop, 4, 5, OUTLINE);
    p(ctx, 16, 2 + hop, 2, 3, '#f59e0b'); // ponta orelha direita
    // Olhos gentis e marca frontal
    p(ctx, 12, 7 + hop, 2, 1, '#d97706');
    p(ctx, 10, 9 + hop, 2, 2, '#92400e');
    p(ctx, 14, 9 + hop, 2, 2, '#92400e');
    p(ctx, 12, 11 + hop, 2, 1, OUTLINE);
  }

  // 4. KAPPA (Líder da Equipa Verde — Espírito aquático saltitante)
  private paintKappa(
    ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D,
    state: 'IDLE' | 'CELEBRATE',
    frame: number
  ): void {
    const isCel = state === 'CELEBRATE';
    const jump = isCel ? (frame === 1 ? -3 : 0) : frame === 1 ? -2 : 0;

    // Pés palmados
    p(ctx, 8, 24, 4, 5, OUTLINE);
    p(ctx, 9, 25, 2, 3, '#4ade80');
    p(ctx, 14, 24, 4, 5, OUTLINE);
    p(ctx, 15, 25, 2, 3, '#4ade80');

    // Carapaça verde escura aparecendo atrás dos ombros + tronco verde-claro
    p(ctx, 5, 14 + jump, 16, 11, OUTLINE);
    p(ctx, 6, 15 + jump, 14, 9, '#15803d'); // casco
    p(ctx, 8, 15 + jump, 10, 9, '#4ade80'); // barriga verde-clara
    p(ctx, 9, 17 + jump, 8, 5, '#fef08a'); // placa frontal amarelada

    // Braços curtos animados
    const armY = isCel || frame === 1 ? 12 : 16;
    p(ctx, 3, armY + jump, 3, 5, OUTLINE);
    p(ctx, 4, armY + 1 + jump, 1, 3, '#4ade80');
    p(ctx, 20, armY + jump, 3, 5, OUTLINE);
    p(ctx, 21, armY + 1 + jump, 1, 3, '#4ade80');

    // Cabeça verde-clara + bico amarelo + prato de água brilhante no topo
    p(ctx, 7, 5 + jump, 12, 10, OUTLINE);
    p(ctx, 8, 6 + jump, 10, 8, '#4ade80');
    // Prato de água brilhante no topo da cabeça
    p(ctx, 9, 3 + jump, 8, 3, OUTLINE);
    p(ctx, 10, 4 + jump, 6, 2, '#38bdf8');
    p(ctx, frame === 2 ? 12 : 11, 4 + jump, 2, 1, '#ffffff'); // reflexo brilhante na água

    // Olhos grandes simpáticos + bico amarelo
    p(ctx, 9, 8 + jump, 2, 2, '#fffdf9');
    p(ctx, 10, 8 + jump, 1, 2, OUTLINE);
    p(ctx, 15, 8 + jump, 2, 2, '#fffdf9');
    p(ctx, 15, 8 + jump, 1, 2, OUTLINE);
    p(ctx, 11, 10 + jump, 4, 3, OUTLINE);
    p(ctx, 12, 11 + jump, 2, 1, '#facc15');
  }
}
