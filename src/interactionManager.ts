/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  BiomeType,
  Camera,
  DialogueLine,
  InteractionPromptState,
  InteractionTarget,
  NPC,
  Player,
  SideQuestState,
  TeamId,
} from './types';
import type { MapManager } from './map';
import { YSortableEntity } from './renderPipeline';
import {
  FractionChallenge,
  getChallengeByQuestId,
  getChallengeByVillagerId,
} from './minigameManager';
import { ISLAND_VILLAGERS } from './islandVillagers';

export interface HubSignpostDefinition {
  id: string;
  nome: string;
  tileX: number;
  tileY: number;
  variant: 'north' | 'south' | 'east' | 'west';
  biome: BiomeType;
  dialogue: DialogueLine[];
}

export interface SignpostColliderBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

const PIXEL_SCALE = 2;
const SIGN_GRID_W = 18;
const SIGN_GRID_H = 22;
const SIGN_RENDER_W = SIGN_GRID_W * PIXEL_SCALE; // 36px
const SIGN_RENDER_H = SIGN_GRID_H * PIXEL_SCALE; // 44px
const OUTLINE = '#1a1618';

/**
 * Placas informativas oficiais nos 4 caminhos que partem da Praça Central (HUB_CENTRAL).
 * Permitem que a Lucky leia orientações geográficas e dicas de frações antes de explorar cada província.
 */
export const HUB_CROSSROADS_SIGNPOSTS: HubSignpostDefinition[] = [
  {
    id: 'sign_hub_north',
    nome: 'Placa da Encruzilhada Norte',
    tileX: 58,
    tileY: 37,
    variant: 'north',
    biome: 'VILA',
    dialogue: [
      {
        speaker: 'NPC',
        speakerName: 'Placa da Encruzilhada Norte',
        text: 'NORTE: Montanha Nevada do sábio Fukuro! Calcule a fração que falta para alcançar o cume gelado.',
      },
      {
        speaker: 'NPC',
        speakerName: 'Placa da Encruzilhada Norte',
        text: 'NORDESTE: Campo de Lava dos Irmãos Oni! Domine multiplicação e divisão de frações no Rugby Vulcânico!',
      },
      {
        speaker: 'LUCKY',
        expression: 'determined',
        text: 'Montanha Nevada ao Norte e Campo de Lava a Nordeste! Vou guardar as poções e partir bem preparada.',
      },
    ],
  },
  {
    id: 'sign_hub_west',
    nome: 'Placa da Encruzilhada Oeste',
    tileX: 47,
    tileY: 43,
    variant: 'west',
    biome: 'VILA',
    dialogue: [
      {
        speaker: 'NPC',
        speakerName: 'Placa da Encruzilhada Oeste',
        text: 'NOROESTE: Floresta de Bambu! O mestre Tengu aguarda para treinar simplificação de frações no Ping Pong.',
      },
      {
        speaker: 'NPC',
        speakerName: 'Placa da Encruzilhada Oeste',
        text: 'OESTE: Lago de Lótus! O arqueiro Yoichi ensina fração de fração sobre as pontes floridas.',
      },
      {
        speaker: 'LUCKY',
        expression: 'happy',
        text: 'Simplificar no Ping Pong e mirar frações de frações no Lago de Lótus — parece um ótimo começo!',
      },
    ],
  },
  {
    id: 'sign_hub_east',
    nome: 'Placa da Encruzilhada Leste',
    tileX: 73,
    tileY: 43,
    variant: 'east',
    biome: 'VILA',
    dialogue: [
      {
        speaker: 'NPC',
        speakerName: 'Placa da Encruzilhada Leste',
        text: 'LESTE: Cidade Tanooki! Transforme giros de 360° do skate em frações de volta perfeitas.',
      },
      {
        speaker: 'LUCKY',
        expression: 'confused',
        text: '360° é a volta inteira... então 180° dá 1/2 e 90° dá 1/4! Melhor treinar o equilíbrio antes da rampa.',
      },
    ],
  },
  {
    id: 'sign_hub_south',
    nome: 'Placa da Encruzilhada Sul',
    tileX: 58,
    tileY: 53,
    variant: 'south',
    biome: 'VILA',
    dialogue: [
      {
        speaker: 'NPC',
        speakerName: 'Placa da Encruzilhada Sul',
        text: 'SUL: Praia Tropical do velocista Kijimuna! Some frações com o mesmo denominador na areia morna.',
      },
      {
        speaker: 'NPC',
        speakerName: 'Placa da Encruzilhada Sul',
        text: 'SUDESTE: Palácio Subaquático da Princesa Otohime! Nade no ritmo do koto com frações decimais, percentagens e ordens crescentes!',
      },
      {
        speaker: 'LUCKY',
        expression: 'determined',
        text: 'Com o mesmo denominador eu conservo a base e somo em cima! Rumo à costa sul!',
      },
    ],
  },
];

function createBuffer(w: number, h: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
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

function facingToVector(dir: Player['direcao']): { vx: number; vy: number } {
  switch (dir) {
    case 'up':
      return { vx: 0, vy: -1 };
    case 'down':
      return { vx: 0, vy: 1 };
    case 'left':
      return { vx: -1, vy: 0 };
    case 'right':
    default:
      return { vx: 1, vy: 0 };
  }
}

function vectorToFacing(dx: number, dy: number): Player['direcao'] {
  if (Math.abs(dx) > Math.abs(dy)) {
    return dx >= 0 ? 'right' : 'left';
  }
  return dy >= 0 ? 'down' : 'up';
}

export interface InteractionEvaluationContext {
  player: Player;
  camera: Camera;
  npcs: NPC[];
  mapManager: MapManager;
  selectedTeam: TeamId | null;
  defeatedChampions: BiomeType[];
  solvedFractionsCount: number;
  chestsOpened: number;
  sideQuestTrophiesCount: number;
  villagerQuestStates: Record<string, SideQuestState>;
  pendingDeliveryTargets: Set<string>;
  freeRoamUnlocked?: boolean;
}

/**
 * Motor de interação RPG retro 16-bits:
 * - Avalia distância (48px-64px padrão) + cone direcional da Lucky a cada frame
 * - Unifica Campeões, Totem Guia, 4 Líderes das Equipas, Quadro Oficial, 22 Habitantes e Placas Informativas
 * - Gerencia trava isTalking para congelar o movimento durante diálogos
 * - Emite estado enxuto do indicador flutuante ([ESPAÇO] / [ A ]) para a camada React
 */
export class InteractionManager {
  private isTalking = false;
  private activeTarget: InteractionTarget | null = null;
  private lastEmittedPrompt: InteractionPromptState | null = null;
  private signpostSprites: Map<string, HTMLCanvasElement> = new Map();
  private readonly signpostHitboxes: SignpostColliderBox[] = [];

  constructor() {
    if (typeof document !== 'undefined') {
      this.buildSignpostSprites();
    }
    this.buildSignpostHitboxes();
  }

  public getIsTalking(): boolean {
    return this.isTalking;
  }

  public setTalking(talking: boolean): void {
    this.isTalking = talking;
  }

  public getActiveTarget(): InteractionTarget | null {
    return this.activeTarget;
  }

  /**
   * Resolve se o NPC em foco deve abrir o modal FractionChallengeOverlay
   * (ou permitir rejogar em Modo de Exploração Livre).
   */
  public getVillagerChallengeLaunch(
    npc: NPC | null,
    villagerQuestStates: Record<string, SideQuestState>,
    allowReplay: boolean = false
  ): FractionChallenge | null {
    if (!npc?.villagerId) return null;
    const challenge =
      (npc.questId ? getChallengeByQuestId(npc.questId) : undefined) ??
      getChallengeByVillagerId(npc.villagerId);
    if (!challenge || challenge.kind !== 'CHALLENGE') return null;
    if (!allowReplay && villagerQuestStates[challenge.id] === 'COMPLETED') return null;
    return challenge;
  }

  /**
   * Resolve qual formato de arena deve abrir ao aceitar o desafio de um Campeão Lendário.
   */
  public getChampionMinigameMode(
    npc: NPC | null
  ):
    | 'TENGU_TABLE_TENNIS'
    | 'TANUKI_SKATE'
    | 'FUKURO_CLIMBING'
    | 'ONI_RUGBY'
    | 'OTOHIME_SWIMMING'
    | 'YOICHI_ARCHERY'
    | 'KIJIMUNA_MARATHON'
    | 'LEGACY_QUIZ'
    | null {
    if (
      !npc ||
      npc.villagerId ||
      npc.teamId ||
      npc.isLeaderboard ||
      npc.isSignpost ||
      npc.isShrineAltar ||
      npc.isShrineGuardian
    ) {
      return null;
    }
    if (npc.biome === 'VILA') return null;
    if (npc.biome === 'BAMBU') return 'TENGU_TABLE_TENNIS';
    if (npc.biome === 'CIDADE_SKATE') return 'TANUKI_SKATE';
    if (npc.biome === 'NEVE') return 'FUKURO_CLIMBING';
    if (npc.biome === 'LAVA') return 'ONI_RUGBY';
    if (npc.biome === 'PALACIO_AGUA') return 'OTOHIME_SWIMMING';
    if (npc.biome === 'LAGO_LOTUS') return 'YOICHI_ARCHERY';
    if (npc.biome === 'DESERTO') return 'KIJIMUNA_MARATHON';
    return 'LEGACY_QUIZ';
  }

  public getSignpostCollisionHitboxes(): readonly SignpostColliderBox[] {
    return this.signpostHitboxes;
  }

  private buildSignpostHitboxes(): void {
    this.signpostHitboxes.length = 0;
    for (const sign of HUB_CROSSROADS_SIGNPOSTS) {
      const worldX = sign.tileX * 48 + 6;
      const sortY = sign.tileY * 48 + 42;
      this.signpostHitboxes.push({
        x: worldX + 10,
        y: sortY - 12,
        width: 16,
        height: 11,
      });
    }
  }

  /**
   * Camada 2: Entidades Y-Sortáveis das 4 placas informativas nos acessos da Praça Central.
   */
  public getSignpostYSortableEntities(camera: Camera): YSortableEntity[] {
    return HUB_CROSSROADS_SIGNPOSTS.map((sign) => {
      const worldX = sign.tileX * 48 + 6;
      const sortY = sign.tileY * 48 + 42;
      const topY = sortY - SIGN_RENDER_H;
      const sprite = this.signpostSprites.get(sign.variant) ?? this.signpostSprites.get('north');

      return {
        id: sign.id,
        x: worldX,
        y: topY,
        width: SIGN_RENDER_W,
        height: SIGN_RENDER_H,
        sortY,
        hitbox: { offsetX: 10, offsetY: SIGN_RENDER_H - 12, width: 16, height: 11 },
        occludable: false,
        shadowRadiusX: 12,
        render: (ctx: CanvasRenderingContext2D) => {
          if (!sprite) return;
          const sx = Math.round(worldX - camera.x);
          const sy = Math.round(topY - camera.y);
          if (sx + SIGN_RENDER_W < -24 || sx > 824 || sy + SIGN_RENDER_H < -24 || sy > 474) {
            return;
          }
          const prev = ctx.imageSmoothingEnabled;
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(sprite, sx, sy, SIGN_RENDER_W, SIGN_RENDER_H);
          ctx.imageSmoothingEnabled = prev;
        },
      };
    });
  }

  /**
   * Permite clicar/tocar diretamente numa placa informativa (Hub ou estrada) no Canvas.
   */
  public findClickedSignpost(
    worldX: number,
    worldY: number,
    mapManager: MapManager
  ): { x: number; y: number; npc: NPC } | null {
    for (const sign of HUB_CROSSROADS_SIGNPOSTS) {
      const cx = sign.tileX * 48 + 24;
      const cy = sign.tileY * 48 + 24;
      if (Math.hypot(worldX - cx, worldY - cy) < 42) {
        return {
          x: sign.tileX * 48 + 8,
          y: sign.tileY * 48 + 44,
          npc: this.buildHubSignpostNpc(sign),
        };
      }
    }

    for (const obj of mapManager.cenarioObjetos) {
      if (obj.type !== 'placa_sinal') continue;
      const cx = obj.x + obj.sz * 0.5;
      const cy = obj.y + obj.sz * 0.5;
      if (Math.hypot(worldX - cx, worldY - cy) < 38) {
        return {
          x: obj.x + 8,
          y: obj.y + obj.sz - 4,
          npc: this.buildRoadSignpostNpc(obj.id, obj.x, obj.y),
        };
      }
    }

    return null;
  }

  /**
   * Calcula direção ideal para Lucky olhar diretamente para o alvo selecionado via clique/toque.
   */
  public getFacingToward(player: Player, targetWorldX: number, targetWorldY: number): Player['direcao'] {
    const pCx = player.x + player.width / 2;
    const pCy = player.y + player.height / 2;
    return vectorToFacing(targetWorldX - pCx, targetWorldY - pCy);
  }

  /**
   * Avalia a cada frame todas as entidades interativas respeitando distância (48-64px)
   * e direção para a qual a Lucky está virada.
   */
  public evaluate(ctx: InteractionEvaluationContext): {
    target: InteractionTarget | null;
    prompt: InteractionPromptState | null;
    promptChanged: boolean;
    nearbyVillagerId: string | null;
    nearbyCampBannerKey: string | null;
  } {
    if (this.isTalking) {
      const changed = this.lastEmittedPrompt !== null;
      this.lastEmittedPrompt = null;
      this.activeTarget = null;
      return {
        target: null,
        prompt: null,
        promptChanged: changed,
        nearbyVillagerId: null,
        nearbyCampBannerKey: null,
      };
    }

    const pCx = ctx.player.x + ctx.player.width / 2;
    const pCy = ctx.player.y + ctx.player.height / 2;
    const faceVec = facingToVector(ctx.player.direcao);

    const candidates: {
      target: InteractionTarget;
      score: number;
      campBannerKey: string | null;
      villagerId: string | null;
    }[] = [];

    // 1. Campeões Lendários & Totem Guia
    for (const npc of ctx.npcs) {
      const isChamp = ctx.mapManager.championRenderer.isChampionNpc(npc);
      const targetCx = npc.x + 16;
      const targetCy = npc.y + 16;
      const maxRange = isChamp ? 64 : 62;
      const evalRes = this.scoreDirectionalTarget(pCx, pCy, faceVec, targetCx, targetCy, maxRange);
      if (!evalRes) continue;

      candidates.push({
        target: {
          id: `npc_${npc.nome}`,
          kind: isChamp ? 'CHAMPION' : 'TOTEM',
          npc,
          worldX: targetCx,
          worldY: targetCy,
          promptYOffset: isChamp ? 66 : 44,
          radius: maxRange,
          actionLabel: isChamp ? 'DESAFIAR' : 'FALAR',
        },
        score: evalRes.score,
        campBannerKey: null,
        villagerId: null,
      });
    }

    // 2. Líderes das Equipas & Quadro Oficial Sul (reutiliza metadados ricos de TeamLeadersAndCampsManager)
    const campTarget = ctx.mapManager.teamCamps.findNearbyInteractiveTarget(
      ctx.player.x,
      ctx.player.y,
      ctx.selectedTeam,
      ctx.defeatedChampions,
      ctx.solvedFractionsCount,
      ctx.chestsOpened,
      ctx.sideQuestTrophiesCount
    );
    if (campTarget) {
      const isBoard = Boolean(campTarget.npc.isLeaderboard);
      const tCx = campTarget.npc.x + (isBoard ? 16 : 16);
      const tCy = campTarget.npc.y + 16;
      const maxRange = isBoard ? 78 : 64;
      const evalRes = this.scoreDirectionalTarget(pCx, pCy, faceVec, tCx, tCy, maxRange, isBoard ? 0.05 : 0.22);
      if (evalRes) {
        candidates.push({
          target: {
            id: campTarget.key,
            kind: isBoard ? 'LEADERBOARD' : 'LEADER',
            npc: campTarget.npc,
            worldX: campTarget.bannerX,
            worldY: tCy,
            promptYOffset: isBoard ? 76 : 56,
            radius: maxRange,
            actionLabel: campTarget.actionLabel,
          },
          score: evalRes.score,
          campBannerKey: campTarget.key,
          villagerId: null,
        });
      }
    }

    // 3. Os 22 Habitantes da Ilha
    const villagerTarget = ctx.mapManager.villagerManager.findNearbyVillager(
      ctx.player.x,
      ctx.player.y,
      ctx.villagerQuestStates,
      ctx.pendingDeliveryTargets
    );
    if (villagerTarget) {
      const vCx = villagerTarget.npc.x + 16;
      const vCy = villagerTarget.npc.y + 16;
      const evalRes = this.scoreDirectionalTarget(pCx, pCy, faceVec, vCx, vCy, 62, 0.22);
      if (evalRes) {
        const isDelivery = ctx.pendingDeliveryTargets.has(villagerTarget.villager.id);
        candidates.push({
          target: {
            id: `VILLAGER_${villagerTarget.villager.id}`,
            kind: 'VILLAGER',
            npc: villagerTarget.npc,
            worldX: villagerTarget.bannerX,
            worldY: vCy,
            promptYOffset: 54,
            radius: 62,
            actionLabel: isDelivery ? 'ENTREGAR' : 'FALAR',
          },
          score: evalRes.score,
          campBannerKey: `VILLAGER_${villagerTarget.villager.id}`,
          villagerId: villagerTarget.villager.id,
        });
      }
    }

    // 4. Santuário dos 7 Pergaminhos (Altar + Guardião do Santuário)
    const shrineTargets = ctx.mapManager.hubLandmarks.getShrineTargets(
      ctx.defeatedChampions,
      Boolean(ctx.freeRoamUnlocked)
    );
    for (const st of shrineTargets) {
      const evalRes = this.scoreDirectionalTarget(pCx, pCy, faceVec, st.worldX, st.worldY, st.radius, 0.15);
      if (!evalRes) continue;
      candidates.push({
        target: {
          id: st.id,
          kind: st.kind,
          npc: st.npc,
          worldX: st.worldX,
          worldY: st.worldY,
          promptYOffset: st.promptYOffset,
          radius: st.radius,
          actionLabel: st.actionLabel,
        },
        score: evalRes.score,
        campBannerKey: null,
        villagerId: null,
      });
    }

    // 4b. Cronometrista Tokei & Placa de Contrarrelógio na Praça Central
    const timeAttackTarget = ctx.mapManager.hubLandmarks.getTimeAttackTarget();
    const taEval = this.scoreDirectionalTarget(
      pCx,
      pCy,
      faceVec,
      timeAttackTarget.worldX,
      timeAttackTarget.worldY,
      timeAttackTarget.radius,
      0.15
    );
    if (taEval) {
      candidates.push({
        target: {
          id: timeAttackTarget.id,
          kind: timeAttackTarget.kind,
          npc: timeAttackTarget.npc,
          worldX: timeAttackTarget.worldX,
          worldY: timeAttackTarget.worldY,
          promptYOffset: timeAttackTarget.promptYOffset,
          radius: timeAttackTarget.radius,
          actionLabel: timeAttackTarget.actionLabel,
        },
        score: taEval.score,
        campBannerKey: null,
        villagerId: null,
      });
    }

    // 5. Placas Informativas das Encruzilhadas do Hub + Placas de Estrada
    for (const sign of HUB_CROSSROADS_SIGNPOSTS) {
      const sCx = sign.tileX * 48 + 24;
      const sCy = sign.tileY * 48 + 24;
      const evalRes = this.scoreDirectionalTarget(pCx, pCy, faceVec, sCx, sCy, 58, 0.25);
      if (!evalRes) continue;
      candidates.push({
        target: {
          id: sign.id,
          kind: 'SIGNPOST',
          npc: this.buildHubSignpostNpc(sign),
          worldX: sCx,
          worldY: sCy,
          promptYOffset: 44,
          radius: 58,
          actionLabel: 'LER PLACA',
        },
        score: evalRes.score,
        campBannerKey: null,
        villagerId: null,
      });
    }

    for (const obj of ctx.mapManager.cenarioObjetos) {
      if (obj.type !== 'placa_sinal') continue;
      const sCx = obj.x + obj.sz * 0.5;
      const sCy = obj.y + obj.sz * 0.5;
      if (Math.abs(pCx - sCx) > 64 || Math.abs(pCy - sCy) > 64) continue;
      const evalRes = this.scoreDirectionalTarget(pCx, pCy, faceVec, sCx, sCy, 56, 0.25);
      if (!evalRes) continue;
      candidates.push({
        target: {
          id: obj.id,
          kind: 'SIGNPOST',
          npc: this.buildRoadSignpostNpc(obj.id, obj.x, obj.y),
          worldX: sCx,
          worldY: sCy,
          promptYOffset: 40,
          radius: 56,
          actionLabel: 'LER PLACA',
        },
        score: evalRes.score,
        campBannerKey: null,
        villagerId: null,
      });
    }

    if (candidates.length === 0) {
      const changed = this.lastEmittedPrompt !== null;
      this.lastEmittedPrompt = null;
      this.activeTarget = null;
      return {
        target: null,
        prompt: null,
        promptChanged: changed,
        nearbyVillagerId: null,
        nearbyCampBannerKey: null,
      };
    }

    candidates.sort((a, b) => a.score - b.score);
    const best = candidates[0];
    this.activeTarget = best.target;

    const screenX = Math.round(best.target.worldX - ctx.camera.x);
    const screenY = Math.round(best.target.worldY - ctx.camera.y - best.target.promptYOffset);

    const nextPrompt: InteractionPromptState = {
      targetId: best.target.id,
      kind: best.target.kind,
      entityName: best.target.npc.nome,
      actionLabel: best.target.actionLabel,
      screenX,
      screenY,
    };

    const prev = this.lastEmittedPrompt;
    const promptChanged =
      !prev ||
      prev.targetId !== nextPrompt.targetId ||
      prev.actionLabel !== nextPrompt.actionLabel ||
      Math.abs(prev.screenX - nextPrompt.screenX) >= 2 ||
      Math.abs(prev.screenY - nextPrompt.screenY) >= 2;

    if (promptChanged) {
      this.lastEmittedPrompt = nextPrompt;
    }

    return {
      target: best.target,
      prompt: nextPrompt,
      promptChanged,
      nearbyVillagerId: best.villagerId,
      nearbyCampBannerKey: best.campBannerKey,
    };
  }

  private scoreDirectionalTarget(
    pCx: number,
    pCy: number,
    faceVec: { vx: number; vy: number },
    tCx: number,
    tCy: number,
    maxRange: number,
    minDot: number = 0.25
  ): { dist: number; dot: number; score: number } | null {
    const dx = tCx - pCx;
    const dy = tCy - pCy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRange) return null;

    if (dist < 14) {
      return { dist, dot: 1, score: dist - 26 };
    }

    const dot = (dx / dist) * faceVec.vx + (dy / dist) * faceVec.vy;
    const effectiveMinDot = dist <= 38 ? -0.15 : minDot;
    if (dot < effectiveMinDot) return null;

    // Quanto menor o score, mais próximo e alinhado na direção em que Lucky olha
    const score = dist - dot * 26;
    return { dist, dot, score };
  }

  private buildHubSignpostNpc(sign: HubSignpostDefinition): NPC {
    return {
      nome: sign.nome,
      x: sign.tileX * 48,
      y: sign.tileY * 48,
      color: '#d97706',
      mask: 'signpost',
      biome: sign.biome,
      isSignpost: true,
      signpostVariant: sign.variant,
      dialogue: sign.dialogue,
    };
  }

  private buildRoadSignpostNpc(id: string, worldX: number, worldY: number): NPC {
    const tileX = Math.floor(worldX / 48);
    const tileY = Math.floor(worldY / 48);
    const hintText =
      tileY < 38
        ? 'Trilha Norte: siga pelo caminho empedrado para encontrar os desafios das montanhas e bambuzais!'
        : tileX < 55
        ? 'Trilha Oeste: o Lago de Lótus e a Floresta de Bambu guardam segredos de simplificação e multiplicação de frações.'
        : tileX > 65
        ? 'Trilha Leste: a Cidade Tanooki e o Palácio Subaquático brilham com ângulos de 360° e frações visuais.'
        : `Estrada da Ilha: observe os marcos de pedra e fale com todos os habitantes para conquistar os ${ISLAND_VILLAGERS.length} troféus!`;

    return {
      nome: 'Placa da Estrada',
      x: worldX,
      y: worldY,
      color: '#b45309',
      mask: 'signpost',
      biome: 'VILA',
      isSignpost: true,
      signpostVariant: 'general',
      dialogue: [
        {
          speaker: 'NPC',
          speakerName: `Placa da Estrada (${id.slice(-5)})`,
          text: hintText,
        },
        {
          speaker: 'LUCKY',
          expression: 'neutral',
          text: 'Boa orientação! Vamos continuar seguindo os caminhos da ilha.',
        },
      ],
    };
  }

  private buildSignpostSprites(): void {
    const variants: ('north' | 'south' | 'east' | 'west')[] = ['north', 'south', 'east', 'west'];
    for (const variant of variants) {
      const { canvas, ctx } = createBuffer(SIGN_GRID_W, SIGN_GRID_H);

      // Poste de cedro enterrado no solo com pedra na base
      px(ctx, 7, 11, 4, 10, OUTLINE);
      px(ctx, 8, 12, 2, 8, '#78350f');
      px(ctx, 8, 12, 1, 8, '#b45309');
      px(ctx, 6, 19, 6, 3, OUTLINE);
      px(ctx, 7, 20, 4, 1, '#94a3b8');

      // Prancha de madeira entalhada
      px(ctx, 2, 4, 14, 9, OUTLINE);
      px(ctx, 3, 5, 12, 7, '#d97706');
      px(ctx, 3, 5, 12, 2, '#f59e0b');
      px(ctx, 4, 7, 10, 4, '#fef3c7'); // chapa clara de escrita

      // Telhadinho Shinto escuro no topo da placa
      px(ctx, 1, 2, 16, 3, OUTLINE);
      px(ctx, 2, 2, 14, 2, '#334155');
      px(ctx, 7, 1, 4, 1, '#facc15');

      // Seta direcional gravada no painel
      if (variant === 'north') {
        px(ctx, 8, 7, 2, 4, '#b91c1c');
        px(ctx, 7, 8, 4, 1, '#b91c1c');
      } else if (variant === 'south') {
        px(ctx, 8, 7, 2, 4, '#0284c7');
        px(ctx, 7, 9, 4, 1, '#0284c7');
      } else if (variant === 'east') {
        px(ctx, 5, 8, 7, 2, '#7c3aed');
        px(ctx, 10, 7, 1, 4, '#7c3aed');
      } else {
        px(ctx, 6, 8, 7, 2, '#15803d');
        px(ctx, 7, 7, 1, 4, '#15803d');
      }

      this.signpostSprites.set(variant, canvas);
    }
  }
}
