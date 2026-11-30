/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  BiomeId,
  BiomeType,
  Camera,
  FacingDirection,
  NPC,
  SideQuestState,
  TeamId,
} from './types';
import {
  EmoteKind,
  MANUAL_LUCKY_EMOTE_CYCLE,
  drawEmoteBubble,
  playEmotePopSfx,
} from './emoteBubbleRenderer';
import { ISLAND_VILLAGERS } from './islandVillagers';
import { TEAM_CAMP_COORDS } from './teamLeadersAndCamps';

export const PROXIMITY_REACTION_RADIUS_PX = 120; // 2.5 tiles (2.5 * 48px)
export const CHAIN_REACTION_RADIUS_PX = 168; // 3.5 tiles (3.5 * 48px)
export const MAX_EMOTE_SLOTS = 64;
export const MAX_TRACKED_ACTORS = 64;

export type CelebrationRegionId =
  | 'PRACA_CENTRAL'
  | 'FLORESTA_BAMBU'
  | 'MONTANHA_NEVADA'
  | 'CAMPO_LAVA'
  | 'CIDADE_TANOOKI'
  | 'LAGO_LOTUS'
  | 'PRAIA_DO_ARQUEIRO'
  | 'COSTA_TROPICAL'
  | 'PALACIO_SUBAQUATICO';

export interface CelebratedBiomesState {
  PRACA_CENTRAL: boolean;
  FLORESTA_BAMBU: boolean;
  MONTANHA_NEVADA: boolean;
  CAMPO_LAVA: boolean;
  CIDADE_TANOOKI: boolean;
  LAGO_LOTUS: boolean;
  PRAIA_DO_ARQUEIRO: boolean;
  COSTA_TROPICAL: boolean;
  PALACIO_SUBAQUATICO: boolean;
}

const ALL_CELEBRATION_REGIONS: readonly CelebrationRegionId[] = [
  'PRACA_CENTRAL',
  'FLORESTA_BAMBU',
  'MONTANHA_NEVADA',
  'CAMPO_LAVA',
  'CIDADE_TANOOKI',
  'LAGO_LOTUS',
  'PRAIA_DO_ARQUEIRO',
  'COSTA_TROPICAL',
  'PALACIO_SUBAQUATICO',
];

const TEAM_IDS: readonly TeamId[] = ['BLUE', 'RED', 'YELLOW', 'GREEN'];

export function resolveVillagerCelebrationRegion(
  biome: BiomeType,
  biomeLabel: string
): CelebrationRegionId {
  if (biomeLabel === 'Praia do Arqueiro') return 'PRAIA_DO_ARQUEIRO';
  switch (biome) {
    case 'VILA':
      return 'PRACA_CENTRAL';
    case 'BAMBU':
      return 'FLORESTA_BAMBU';
    case 'NEVE':
      return 'MONTANHA_NEVADA';
    case 'LAVA':
      return 'CAMPO_LAVA';
    case 'CIDADE_SKATE':
      return 'CIDADE_TANOOKI';
    case 'LAGO_LOTUS':
      return 'LAGO_LOTUS';
    case 'DESERTO':
      return 'COSTA_TROPICAL';
    case 'PALACIO_AGUA':
      return 'PALACIO_SUBAQUATICO';
  }
}

export function championBiomeToCelebrationRegions(
  biome: BiomeType
): readonly CelebrationRegionId[] {
  switch (biome) {
    case 'BAMBU':
      return ['FLORESTA_BAMBU'];
    case 'NEVE':
      return ['MONTANHA_NEVADA'];
    case 'LAVA':
      return ['CAMPO_LAVA'];
    case 'CIDADE_SKATE':
      return ['CIDADE_TANOOKI'];
    case 'LAGO_LOTUS':
      return ['LAGO_LOTUS', 'PRAIA_DO_ARQUEIRO'];
    case 'DESERTO':
      return ['COSTA_TROPICAL'];
    case 'PALACIO_AGUA':
      return ['PALACIO_SUBAQUATICO'];
    default:
      return ['PRACA_CENTRAL'];
  }
}

export function biomeIdToCelebrationRegion(biomeId: BiomeId): CelebrationRegionId {
  switch (biomeId) {
    case 'FLORESTA_DE_BAMBU':
      return 'FLORESTA_BAMBU';
    case 'MONTANHA_NEVADA':
      return 'MONTANHA_NEVADA';
    case 'CAMPO_DE_LAVA':
      return 'CAMPO_LAVA';
    case 'CIDADE_TANOOKI':
      return 'CIDADE_TANOOKI';
    case 'LAGO_DE_LOTUS':
      return 'LAGO_LOTUS';
    case 'PRAIA_DO_ARQUEIRO':
      return 'PRAIA_DO_ARQUEIRO';
    case 'COSTA_TROPICAL':
      return 'COSTA_TROPICAL';
    case 'PRACA_CENTRAL':
    default:
      return 'PRACA_CENTRAL';
  }
}

export function getRegionCelebrationBurstAnchor(
  region: CelebrationRegionId
): { worldX: number; worldY: number; colors: readonly string[] } {
  switch (region) {
    case 'FLORESTA_BAMBU':
      return { worldX: 22 * 48, worldY: 22 * 48, colors: ['#22c55e', '#fde047', '#ffffff'] };
    case 'MONTANHA_NEVADA':
      return { worldX: 60 * 48, worldY: 16 * 48, colors: ['#38bdf8', '#fde047', '#ffffff'] };
    case 'CAMPO_LAVA':
      return { worldX: 98 * 48, worldY: 18 * 48, colors: ['#f97316', '#fde047', '#ef4444'] };
    case 'CIDADE_TANOOKI':
      return { worldX: 95 * 48, worldY: 56 * 48, colors: ['#ff007f', '#00f5d4', '#fde047'] };
    case 'LAGO_LOTUS':
      return { worldX: 24 * 48, worldY: 67 * 48, colors: ['#2dd4bf', '#f472b6', '#fde047'] };
    case 'PRAIA_DO_ARQUEIRO':
      return { worldX: 18 * 48, worldY: 48 * 48, colors: ['#ef4444', '#facc15', '#38bdf8'] };
    case 'COSTA_TROPICAL':
      return { worldX: 78 * 48, worldY: 80 * 48, colors: ['#facc15', '#ff4d6d', '#38bdf8'] };
    case 'PALACIO_SUBAQUATICO':
      return { worldX: 98 * 48, worldY: 80 * 48, colors: ['#06b6d4', '#f472b6', '#fde047'] };
    case 'PRACA_CENTRAL':
    default:
      return { worldX: 60 * 48 + 24, worldY: 44 * 48, colors: ['#facc15', '#ef4444', '#38bdf8'] };
  }
}

/**
 * Calcula quais biomas/regiões estão em estado festivo permanente:
 * - Campeão correspondente derrotado (Pergaminho conquistado), OU
 * - 100% das missões dos habitantes daquela região concluídas.
 */
export function computeCelebratedBiomes(
  defeatedChampions: readonly BiomeType[],
  villagerQuestStates: Readonly<Record<string, SideQuestState>>
): CelebratedBiomesState {
  const result: CelebratedBiomesState = {
    PRACA_CENTRAL: defeatedChampions.length >= 7,
    FLORESTA_BAMBU: defeatedChampions.includes('BAMBU'),
    MONTANHA_NEVADA: defeatedChampions.includes('NEVE'),
    CAMPO_LAVA: defeatedChampions.includes('LAVA'),
    CIDADE_TANOOKI: defeatedChampions.includes('CIDADE_SKATE'),
    LAGO_LOTUS: defeatedChampions.includes('LAGO_LOTUS'),
    PRAIA_DO_ARQUEIRO: defeatedChampions.includes('LAGO_LOTUS'),
    COSTA_TROPICAL: defeatedChampions.includes('DESERTO'),
    PALACIO_SUBAQUATICO: defeatedChampions.includes('PALACIO_AGUA'),
  };

  for (let r = 0; r < ALL_CELEBRATION_REGIONS.length; r++) {
    const region = ALL_CELEBRATION_REGIONS[r];
    if (result[region]) continue;

    let total = 0;
    let completed = 0;
    for (let i = 0; i < ISLAND_VILLAGERS.length; i++) {
      const v = ISLAND_VILLAGERS[i];
      if (resolveVillagerCelebrationRegion(v.biome, v.biomeLabel) === region) {
        total++;
        if (villagerQuestStates[v.questId] === 'COMPLETED') {
          completed++;
        }
      }
    }
    if (total > 0 && completed === total) {
      result[region] = true;
    }
  }

  return result;
}

type ActorKind = 'LUCKY' | 'CHAMPION' | 'GUIDE' | 'VILLAGER' | 'TEAM_LEADER';

interface TrackedActorSlot {
  active: boolean;
  id: string;
  kind: ActorKind;
  region: CelebrationRegionId;
  worldCenterX: number;
  worldCenterY: number;
  anchorTopYOffset: number;
  baseStateEmote: EmoteKind | null;
  proximityEmote: EmoteKind | null;
  wasNear: boolean;
  isNear: boolean;
  lastEmotePopMs: number;
  lastProximityStateKey: string;
  facing: FacingDirection;
  hopUntilMs: number;
  hopPhase: number;
  bobPhase: number;
  suppressBaseWhenInteractive: boolean;
}

interface EmoteBubbleSlot {
  active: boolean;
  actorId: string;
  emote: EmoteKind;
  priority: number; // 1 = ambient/proximity, 2 = chain/celebration, 3 = manual/achievement/mistake
  startAtMs: number;
  endAtMs: number;
  sfxPlayed: boolean;
  bobPhase: number;
}

export interface NpcReactionUpdateParams {
  nowMs: number;
  playerX: number;
  playerY: number;
  npcs: readonly NPC[];
  defeatedChampions: readonly BiomeType[];
  selectedTeam: TeamId | null;
  villagerQuestStates: Readonly<Record<string, SideQuestState>>;
  pendingDeliveryTargets: ReadonlySet<string>;
  reducedMotion: boolean;
  /** Permite suprimir som de entrada no primeiro frame após boot/teletransporte */
  suppressSfxThisFrame?: boolean;
}

function getVillagerResolvedCenterX(
  vId: string,
  tileX: number,
  questStates: Readonly<Record<string, SideQuestState>>
): number {
  if (vId === 'ponta_cidade' && questStates['q_tanooki_skater_apprentice'] === 'COMPLETED') {
    return 93 * 48 + 20;
  }
  return tileX * 48 + 24;
}

function getVillagerResolvedCenterY(
  vId: string,
  tileY: number,
  questStates: Readonly<Record<string, SideQuestState>>
): number {
  if (vId === 'ponta_cidade' && questStates['q_tanooki_skater_apprentice'] === 'COMPLETED') {
    return 56 * 48 + 24;
  }
  return tileY * 48 + 24;
}

function computeFacingToward(
  fromX: number,
  fromY: number,
  toX: number,
  toY: number
): FacingDirection {
  const dx = toX - fromX;
  const dy = toY - fromY;
  if (Math.abs(dx) > Math.abs(dy)) {
    return dx >= 0 ? 'RIGHT' : 'LEFT';
  }
  return dy >= 0 ? 'DOWN' : 'UP';
}

/**
 * Sistema unificado de reações contextuais dos NPCs, emotes manuais da Lucky
 * e coreografias festivas dos biomas em buffer pré-alocado (zero alocações no rAF).
 */
export class NpcReactionSystem {
  private readonly actorPool: TrackedActorSlot[];
  private readonly bubblePool: EmoteBubbleSlot[];
  private readonly facingOverrides = new Map<string, FacingDirection>();
  private readonly jumpOffsetOverrides = new Map<string, number>();

  private activeActorCount = 0;
  private manualEmoteIndex = 0;
  private firstSyncDone = false;

  constructor() {
    this.actorPool = new Array<TrackedActorSlot>(MAX_TRACKED_ACTORS);
    for (let i = 0; i < MAX_TRACKED_ACTORS; i++) {
      this.actorPool[i] = {
        active: false,
        id: '',
        kind: 'VILLAGER',
        region: 'PRACA_CENTRAL',
        worldCenterX: 0,
        worldCenterY: 0,
        anchorTopYOffset: -36,
        baseStateEmote: null,
        proximityEmote: null,
        wasNear: false,
        isNear: false,
        lastEmotePopMs: -10000,
        lastProximityStateKey: '',
        facing: 'DOWN',
        hopUntilMs: 0,
        hopPhase: i * 0.7,
        bobPhase: i * 0.85,
        suppressBaseWhenInteractive: true,
      };
    }

    this.bubblePool = new Array<EmoteBubbleSlot>(MAX_EMOTE_SLOTS);
    for (let i = 0; i < MAX_EMOTE_SLOTS; i++) {
      this.bubblePool[i] = {
        active: false,
        actorId: '',
        emote: '!',
        priority: 1,
        startAtMs: 0,
        endAtMs: 0,
        sfxPlayed: true,
        bobPhase: i * 0.65,
      };
    }
  }

  public getActorPoolCapacity(): number {
    return this.actorPool.length;
  }

  public getBubblePoolCapacity(): number {
    return this.bubblePool.length;
  }

  private findOrAllocateActor(id: string): TrackedActorSlot | null {
    for (let i = 0; i < this.activeActorCount; i++) {
      if (this.actorPool[i].id === id) {
        return this.actorPool[i];
      }
    }
    if (this.activeActorCount >= MAX_TRACKED_ACTORS) {
      return null;
    }
    const slot = this.actorPool[this.activeActorCount++];
    slot.active = true;
    slot.id = id;
    slot.wasNear = false;
    slot.isNear = false;
    slot.lastEmotePopMs = -10000;
    slot.lastProximityStateKey = '';
    slot.hopUntilMs = 0;
    return slot;
  }

  private spawnBubble(
    actorId: string,
    emote: EmoteKind,
    priority: number,
    startAtMs: number,
    durationMs: number,
    playSfx: boolean,
    bobPhase: number
  ): void {
    // Atualiza slot já existente para esse actor se tiver prioridade menor ou igual
    let emptyIdx = -1;
    let oldestIdx = 0;
    let oldestEnd = Infinity;

    for (let i = 0; i < this.bubblePool.length; i++) {
      const b = this.bubblePool[i];
      if (!b.active) {
        if (emptyIdx === -1) emptyIdx = i;
        continue;
      }
      if (b.actorId === actorId) {
        if (priority >= b.priority) {
          b.emote = emote;
          b.priority = priority;
          b.startAtMs = startAtMs;
          b.endAtMs = startAtMs + durationMs;
          b.sfxPlayed = !playSfx;
          b.bobPhase = bobPhase;
        }
        return;
      }
      if (b.endAtMs < oldestEnd) {
        oldestEnd = b.endAtMs;
        oldestIdx = i;
      }
    }

    const idx = emptyIdx !== -1 ? emptyIdx : oldestIdx;
    const slot = this.bubblePool[idx];
    slot.active = true;
    slot.actorId = actorId;
    slot.emote = emote;
    slot.priority = priority;
    slot.startAtMs = startAtMs;
    slot.endAtMs = startAtMs + durationMs;
    slot.sfxPlayed = !playSfx;
    slot.bobPhase = bobPhase;
  }

  /**
   * Atualiza o estado de proximidade, direcionamento de olhar, saltitos e timers dos balões
   * inteiramente in-place (zero alocações).
   */
  public update(params: NpcReactionUpdateParams): void {
    const {
      nowMs,
      playerX,
      playerY,
      npcs,
      defeatedChampions,
      selectedTeam,
      villagerQuestStates,
      pendingDeliveryTargets,
      reducedMotion,
      suppressSfxThisFrame = false,
    } = params;

    const px = playerX + 16;
    const py = playerY + 16;
    const allSevenConquered = defeatedChampions.length >= 7;
    const allowPopSfx = this.firstSyncDone && !suppressSfxThisFrame;

    // 1. Atualiza âncora da Lucky
    const luckySlot = this.findOrAllocateActor('player_lucky');
    if (luckySlot) {
      luckySlot.active = true;
      luckySlot.kind = 'LUCKY';
      luckySlot.region = 'PRACA_CENTRAL';
      luckySlot.worldCenterX = px;
      luckySlot.worldCenterY = py;
      luckySlot.anchorTopYOffset = -28;
      luckySlot.baseStateEmote = null;
      luckySlot.proximityEmote = null;
      luckySlot.isNear = false;
      luckySlot.suppressBaseWhenInteractive = false;
    }

    // 2. Atualiza Campeões & Totem Guia
    for (let i = 0; i < npcs.length; i++) {
      const npc = npcs[i];
      const isGuide = npc.nome === 'Totem Guia';
      const actorId = `npc_${npc.nome}`;
      const slot = this.findOrAllocateActor(actorId);
      if (!slot) continue;

      slot.active = true;
      slot.kind = isGuide ? 'GUIDE' : 'CHAMPION';
      slot.region = isGuide
        ? 'PRACA_CENTRAL'
        : championBiomeToCelebrationRegions(npc.biome)[0];
      slot.worldCenterX = npc.x + 16;
      slot.worldCenterY = npc.y + 16;
      slot.anchorTopYOffset = isGuide ? -24 : -52;
      slot.suppressBaseWhenInteractive = true;

      if (isGuide) {
        slot.baseStateEmote = allSevenConquered ? '👑' : '?';
        slot.proximityEmote = allSevenConquered ? '👑' : '?';
      } else {
        const defeated = defeatedChampions.includes(npc.biome);
        if (allSevenConquered) {
          slot.baseStateEmote = '★';
          slot.proximityEmote = i % 2 === 0 ? '👑' : '★';
        } else if (defeated) {
          slot.baseStateEmote = '★';
          slot.proximityEmote = '♥';
        } else {
          slot.baseStateEmote = '!';
          slot.proximityEmote = '!';
        }
      }
    }

    // 3. Atualiza os 4 Líderes das Equipas
    for (let i = 0; i < TEAM_IDS.length; i++) {
      const teamId = TEAM_IDS[i];
      const coords = TEAM_CAMP_COORDS[teamId];
      const actorId = `team_leader_${teamId}`;
      const slot = this.findOrAllocateActor(actorId);
      if (!slot) continue;

      slot.active = true;
      slot.kind = 'TEAM_LEADER';
      slot.region = 'PRACA_CENTRAL';
      slot.worldCenterX = coords.leaderX + 16;
      slot.worldCenterY = coords.leaderY + 16;
      slot.anchorTopYOffset = -34;
      slot.suppressBaseWhenInteractive = true;

      if (allSevenConquered) {
        slot.baseStateEmote = '👑';
        slot.proximityEmote = selectedTeam === teamId ? '👑' : '★';
      } else if (selectedTeam === teamId) {
        slot.baseStateEmote = '★';
        slot.proximityEmote = '♥';
      } else if (selectedTeam === null) {
        slot.baseStateEmote = '!';
        slot.proximityEmote = '!';
      } else {
        slot.baseStateEmote = '?';
        slot.proximityEmote = '?';
      }
    }

    // 4. Atualiza todos os Habitantes da Ilha
    for (let i = 0; i < ISLAND_VILLAGERS.length; i++) {
      const v = ISLAND_VILLAGERS[i];
      const actorId = `villager_${v.id}`;
      const slot = this.findOrAllocateActor(actorId);
      if (!slot) continue;

      const cx = getVillagerResolvedCenterX(v.id, v.tileX, villagerQuestStates);
      const cy = getVillagerResolvedCenterY(v.id, v.tileY, villagerQuestStates);
      const qState = villagerQuestStates[v.questId] ?? 'NOT_STARTED';
      const isPendingDelivery = pendingDeliveryTargets.has(v.id);

      slot.active = true;
      slot.kind = 'VILLAGER';
      slot.region = resolveVillagerCelebrationRegion(v.biome, v.biomeLabel);
      slot.worldCenterX = cx;
      slot.worldCenterY = cy;
      slot.anchorTopYOffset = -32;
      slot.suppressBaseWhenInteractive = true;

      if (allSevenConquered) {
        slot.baseStateEmote = i % 2 === 0 ? '👑' : '★';
        slot.proximityEmote = i % 2 === 0 ? '👑' : '★';
      } else if (isPendingDelivery || qState === 'IN_PROGRESS') {
        // Distante: '...' | Ao aproximar: '?'
        slot.baseStateEmote = '...';
        slot.proximityEmote = '?';
      } else if (qState === 'COMPLETED') {
        // Concluída: '★' à distância | '♥' ou '♪' ao passar perto
        slot.baseStateEmote = '★';
        slot.proximityEmote = i % 2 === 0 ? '♥' : '♪';
      } else {
        // Não iniciada
        slot.baseStateEmote = '!';
        slot.proximityEmote = '!';
      }
    }

    // 5. Avalia proximidade (< 120px = 2.5 tiles), virar rosto para Lucky e saltitos
    for (let i = 0; i < this.activeActorCount; i++) {
      const slot = this.actorPool[i];
      if (!slot.active || slot.kind === 'LUCKY') continue;

      const dx = px - slot.worldCenterX;
      const dy = py - slot.worldCenterY;
      const dist = Math.hypot(dx, dy);
      const isNear = dist < PROXIMITY_REACTION_RADIUS_PX;

      slot.wasNear = slot.isNear;
      slot.isNear = isNear;

      if (isNear) {
        const nextFacing = computeFacingToward(slot.worldCenterX, slot.worldCenterY, px, py);
        slot.facing = nextFacing;
        this.facingOverrides.set(slot.id, nextFacing);

        const stateKey = `${slot.proximityEmote ?? ''}_${allSevenConquered ? '7' : 'n'}`;
        const enteredProximity = !slot.wasNear || slot.lastProximityStateKey !== stateKey;
        if (enteredProximity) {
          slot.lastProximityStateKey = stateKey;

          // Saltito alegre quando 7/7 pergaminhos ou ao rever com carinho
          if (!reducedMotion && (allSevenConquered || slot.proximityEmote === '♥' || slot.proximityEmote === '♪')) {
            slot.hopUntilMs = Math.max(slot.hopUntilMs, nowMs + 850);
          }

          if (slot.proximityEmote) {
            const canPop = allowPopSfx && nowMs - slot.lastEmotePopMs >= 1600;
            if (canPop) {
              slot.lastEmotePopMs = nowMs;
            }
            this.spawnBubble(
              slot.id,
              slot.proximityEmote,
              1,
              nowMs,
              2100,
              canPop,
              slot.bobPhase
            );
          }
        }
      } else {
        slot.lastProximityStateKey = '';
      }

      // Saltito suave em execução (7/7 ou celebração ou resposta manual)
      if (!reducedMotion && slot.hopUntilMs > nowMs) {
        const remaining = slot.hopUntilMs - nowMs;
        const hopProgress = ((remaining % 420) / 420) * Math.PI;
        const offset = -Math.round(Math.sin(hopProgress) * 6);
        this.jumpOffsetOverrides.set(slot.id, offset);
      } else {
        this.jumpOffsetOverrides.set(slot.id, 0);
      }
    }

    // 6. Atualiza ciclo de vida dos balões temporizados e dispara pops agendados
    for (let i = 0; i < this.bubblePool.length; i++) {
      const b = this.bubblePool[i];
      if (!b.active) continue;

      if (nowMs >= b.endAtMs) {
        b.active = false;
        continue;
      }

      if (!b.sfxPlayed && nowMs >= b.startAtMs) {
        b.sfxPlayed = true;
        if (allowPopSfx) {
          playEmotePopSfx(b.emote, nowMs);
        }
      }
    }

    this.firstSyncDone = true;
  }

  /**
   * Dispara emote manual da Lucky (ciclo ♥ → ★ → ? → ♪) e gera reação em cadeia
   * escalonada nos NPCs num raio de 3.5 tiles (168px).
   */
  public triggerLuckyManualEmote(
    nowMs: number = performance.now(),
    reducedMotion: boolean = false
  ): EmoteKind {
    const emote = MANUAL_LUCKY_EMOTE_CYCLE[this.manualEmoteIndex % MANUAL_LUCKY_EMOTE_CYCLE.length];
    this.manualEmoteIndex = (this.manualEmoteIndex + 1) % MANUAL_LUCKY_EMOTE_CYCLE.length;

    const luckySlot = this.findOrAllocateActor('player_lucky');
    const lx = luckySlot ? luckySlot.worldCenterX : 0;
    const ly = luckySlot ? luckySlot.worldCenterY : 0;

    this.spawnBubble('player_lucky', emote, 3, nowMs, 1650, true, 0);
    playEmotePopSfx(emote, nowMs);

    // Reação em cadeia escalonada nos NPCs próximos (~168px)
    let chainOrder = 0;
    for (let i = 0; i < this.activeActorCount; i++) {
      const actor = this.actorPool[i];
      if (!actor.active || actor.kind === 'LUCKY') continue;

      const dist = Math.hypot(lx - actor.worldCenterX, ly - actor.worldCenterY);
      if (dist <= CHAIN_REACTION_RADIUS_PX) {
        const delayMs = 140 + chainOrder * 150;
        const replyEmote: EmoteKind =
          emote === '♥'
            ? '♥'
            : emote === '★'
            ? '★'
            : emote === '?'
            ? chainOrder % 2 === 0
              ? '!'
              : '♪'
            : '♪';

        this.spawnBubble(
          actor.id,
          replyEmote,
          2,
          nowMs + delayMs,
          1550,
          true,
          actor.bobPhase
        );

        if (!reducedMotion) {
          actor.hopUntilMs = Math.max(actor.hopUntilMs, nowMs + delayMs + 700);
        }
        chainOrder++;
        if (chainOrder >= 5) break;
      }
    }

    return emote;
  }

  /**
   * Emote de apuro/erro ('💧') acima da Lucky quando erra um desafio de frações.
   */
  public triggerLuckyMistakeEmote(nowMs: number = performance.now()): void {
    this.spawnBubble('player_lucky', '💧', 3, nowMs, 1950, true, 0.2);
    playEmotePopSfx('💧', nowMs);
  }

  /**
   * Emote de estrela ('★') acima da Lucky ao desbloquear uma conquista ou vitória.
   */
  public triggerAchievementStarEmote(nowMs: number = performance.now()): void {
    this.spawnBubble('player_lucky', '★', 3, nowMs, 2100, true, 0.4);
    playEmotePopSfx('★', nowMs);
  }

  /**
   * Coreografia festiva regional: habitantes e campeão do bioma dão pequenos saltos sincronizados
   * exibindo balões '♪' e '★'.
   */
  public triggerBiomeCelebration(
    region: CelebrationRegionId,
    nowMs: number = performance.now(),
    reducedMotion: boolean = false
  ): void {
    this.spawnBubble('player_lucky', '★', 3, nowMs, 2400, true, 0);

    let seq = 0;
    for (let i = 0; i < this.activeActorCount; i++) {
      const actor = this.actorPool[i];
      if (!actor.active || actor.kind === 'LUCKY') continue;
      if (actor.region !== region && region !== 'PRACA_CENTRAL') continue;

      const delayMs = seq * 110;
      const celebrateEmote: EmoteKind = seq % 2 === 0 ? '♪' : '★';
      this.spawnBubble(
        actor.id,
        celebrateEmote,
        2,
        nowMs + delayMs,
        2500,
        seq === 0,
        actor.bobPhase
      );
      if (!reducedMotion) {
        actor.hopUntilMs = Math.max(actor.hopUntilMs, nowMs + delayMs + 2400);
      }
      seq++;
    }
  }

  public getEntityJumpOffsetY(entityId: string): number {
    return this.jumpOffsetOverrides.get(entityId) ?? 0;
  }

  public getEntityFacingOverride(entityId: string): FacingDirection | undefined {
    return this.facingOverrides.get(entityId);
  }

  /**
   * Camada 4: Renderiza todos os balões 16×16 (escalados 2× -> 32×32) para Lucky e NPCs.
   * Quando há um prompt interativo React [ESPAÇO] ativo sobre um alvo próximo, omite apenas o
   * indicador passivo base desse mesmo alvo para evitar sobreposição visual — preservando
   * sempre reações ativas/manuais/celebrações e o balão da Lucky.
   */
  public renderLayer4Emotes(
    ctx: CanvasRenderingContext2D,
    camera: Camera,
    nowMs: number,
    nearbyInteractiveActorId: string | null,
    reducedMotion: boolean
  ): void {
    for (let i = 0; i < this.activeActorCount; i++) {
      const actor = this.actorPool[i];
      if (!actor.active) continue;

      const jumpOffsetY = this.jumpOffsetOverrides.get(actor.id) ?? 0;
      const sx = Math.round(actor.worldCenterX - camera.x);
      const sy = Math.round(actor.worldCenterY + actor.anchorTopYOffset + jumpOffsetY - camera.y);

      if (sx < -48 || sx > 848 || sy < -48 || sy > 512) continue;

      // Verifica se há um balão ativo no pool para este actor
      let activeBubble: EmoteBubbleSlot | null = null;
      for (let b = 0; b < this.bubblePool.length; b++) {
        const slot = this.bubblePool[b];
        if (slot.active && slot.actorId === actor.id && nowMs >= slot.startAtMs && nowMs < slot.endAtMs) {
          activeBubble = slot;
          break;
        }
      }

      if (activeBubble) {
        // Se for apenas prioridade 1 (proximidade passiva) e o banner React [ESPAÇO] estiver aberto no mesmo alvo,
        // esconde apenas em non-7/7 se prioridade 1, ou eleva levemente quando há banner
        if (
          nearbyInteractiveActorId === actor.id &&
          activeBubble.priority === 1 &&
          actor.kind !== 'LUCKY'
        ) {
          continue;
        }
        drawEmoteBubble(
          ctx,
          sx,
          sy,
          activeBubble.emote,
          nowMs - activeBubble.startAtMs,
          nowMs,
          reducedMotion,
          2,
          activeBubble.bobPhase
        );
        continue;
      }

      // Caso não haja balão temporizado, renderiza o indicador contextual persistente do NPC
      if (actor.kind === 'LUCKY') continue;
      if (nearbyInteractiveActorId === actor.id && actor.suppressBaseWhenInteractive) continue;

      const fallbackEmote = actor.isNear ? actor.proximityEmote : actor.baseStateEmote;
      if (!fallbackEmote) continue;

      drawEmoteBubble(
        ctx,
        sx,
        sy,
        fallbackEmote,
        400,
        nowMs,
        reducedMotion,
        2,
        actor.bobPhase
      );
    }
  }
}
