/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { NPC } from '../types';
import { Som } from '../sound';
import { useGameState } from '../useGameState';
import { triggerHaptic } from '../useResponsiveViewport';
import { FractionMathText } from './FractionMathText';
import {
  CloseCrossIcon,
  RetryBrushIcon,
  SacredFlameIcon,
  SacredScrollIcon,
  SportScrollIcon,
  TrophyChaliceIcon,
  VitalityHeartIcon,
} from './GameIcons';

export interface TenguTableTennisMinigameProps {
  npc: NPC;
  isTouch?: boolean;
  onVictory: (options?: { stayOnIsland?: boolean; flawless?: boolean }) => void;
  onFractionSolved?: () => void;
  onClose: () => void;
}

type BattlePhase = 1 | 2 | 3;
type MatchOutcome = 'PLAYING' | 'VICTORY' | 'DEFEAT';

interface BallSpec {
  numerator: number;
  denominator: number;
  label: string;
  isCorrect: boolean;
}

interface RoundDefinition {
  id: string;
  phase: BattlePhase;
  instruction: string;
  subHint: string;
  correctLabel: string;
  balls: BallSpec[];
}

interface ActiveBall extends BallSpec {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  windAccel: number;
  state: 'ACTIVE' | 'RETURNING' | 'SUPERSMASH';
  trail: { x: number; y: number }[];
}

interface DojoParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  kind: 'spark' | 'flame' | 'leaf' | 'confetti';
  rot?: number;
  vRot?: number;
}

interface FloatingCallout {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

const LOGICAL_W = 800;
const LOGICAL_H = 480;

const TABLE_TOP_Y = 104;
const TABLE_BOT_Y = 416;
const TABLE_TOP_HALF_W = 172;
const TABLE_BOT_HALF_W = 282;
const NET_Y = 238;
const LUCKY_Y = 420;
const TENGU_HIT_Y = 92;

const MAX_HEARTS = 3;
const MAX_TENGU_HP = 9;
const LUCKY_MIN_X = 148;
const LUCKY_MAX_X = 652;
const STRIKE_MIN_Y = 344;
const STRIKE_MAX_Y = 450;
const STRIKE_RADIUS_X = 62;

const PHASE_1_ROUNDS: RoundDefinition[] = [
  {
    id: 'p1_half',
    phase: 1,
    instruction: 'Rebate a fração equivalente a 1/2',
    subHint: '1/2 = 2/4',
    correctLabel: '2/4',
    balls: [
      { numerator: 2, denominator: 4, label: '2/4', isCorrect: true },
      { numerator: 1, denominator: 3, label: '1/3', isCorrect: false },
    ],
  },
  {
    id: 'p1_third',
    phase: 1,
    instruction: 'Rebate a fração equivalente a 1/3',
    subHint: '1/3 = 2/6',
    correctLabel: '2/6',
    balls: [
      { numerator: 2, denominator: 6, label: '2/6', isCorrect: true },
      { numerator: 3, denominator: 5, label: '3/5', isCorrect: false },
    ],
  },
  {
    id: 'p1_three_quarters',
    phase: 1,
    instruction: 'Rebate a fração equivalente a 3/4',
    subHint: '3/4 = 6/8',
    correctLabel: '6/8',
    balls: [
      { numerator: 6, denominator: 8, label: '6/8', isCorrect: true },
      { numerator: 2, denominator: 5, label: '2/5', isCorrect: false },
    ],
  },
  {
    id: 'p1_two_thirds',
    phase: 1,
    instruction: 'Rebate a fração equivalente a 2/3',
    subHint: '2/3 = 4/6',
    correctLabel: '4/6',
    balls: [
      { numerator: 4, denominator: 6, label: '4/6', isCorrect: true },
      { numerator: 3, denominator: 6, label: '3/6', isCorrect: false },
    ],
  },
  {
    id: 'p1_quarter',
    phase: 1,
    instruction: 'Rebate a fração equivalente a 1/4',
    subHint: '1/4 = 2/8',
    correctLabel: '2/8',
    balls: [
      { numerator: 2, denominator: 8, label: '2/8', isCorrect: true },
      { numerator: 3, denominator: 8, label: '3/8', isCorrect: false },
    ],
  },
  {
    id: 'p1_two_fifths',
    phase: 1,
    instruction: 'Rebate a fração equivalente a 2/5',
    subHint: '2/5 = 4/10',
    correctLabel: '4/10',
    balls: [
      { numerator: 4, denominator: 10, label: '4/10', isCorrect: true },
      { numerator: 3, denominator: 4, label: '3/4', isCorrect: false },
    ],
  },
];

const PHASE_2_ROUNDS: RoundDefinition[] = [
  {
    id: 'p2_23_25_14',
    phase: 2,
    instruction: 'Rebate a MAIOR fração!',
    subHint: '2/3 é maior que 2/5 e 1/4',
    correctLabel: '2/3',
    balls: [
      { numerator: 2, denominator: 3, label: '2/3', isCorrect: true },
      { numerator: 2, denominator: 5, label: '2/5', isCorrect: false },
      { numerator: 1, denominator: 4, label: '1/4', isCorrect: false },
    ],
  },
  {
    id: 'p2_56_34_25',
    phase: 2,
    instruction: 'Com ventania! Rebate a MAIOR fração!',
    subHint: '5/6 está mais perto do inteiro (6/6)',
    correctLabel: '5/6',
    balls: [
      { numerator: 5, denominator: 6, label: '5/6', isCorrect: true },
      { numerator: 3, denominator: 5, label: '3/5', isCorrect: false },
      { numerator: 2, denominator: 5, label: '2/5', isCorrect: false },
    ],
  },
  {
    id: 'p2_45_23_38',
    phase: 2,
    instruction: 'Rebate a MAIOR fração!',
    subHint: '4/5 supera 2/3 e 3/8',
    correctLabel: '4/5',
    balls: [
      { numerator: 4, denominator: 5, label: '4/5', isCorrect: true },
      { numerator: 2, denominator: 3, label: '2/3', isCorrect: false },
      { numerator: 3, denominator: 8, label: '3/8', isCorrect: false },
    ],
  },
  {
    id: 'p2_34_37_13',
    phase: 2,
    instruction: 'Desvie do vento e rebate a MAIOR fração!',
    subHint: '3/4 é maior que 3/7 e 1/3',
    correctLabel: '3/4',
    balls: [
      { numerator: 3, denominator: 4, label: '3/4', isCorrect: true },
      { numerator: 3, denominator: 7, label: '3/7', isCorrect: false },
      { numerator: 1, denominator: 3, label: '1/3', isCorrect: false },
    ],
  },
  {
    id: 'p2_78_35_12',
    phase: 2,
    instruction: 'Rebate a MAIOR fração!',
    subHint: '7/8 quase completa 8/8',
    correctLabel: '7/8',
    balls: [
      { numerator: 7, denominator: 8, label: '7/8', isCorrect: true },
      { numerator: 3, denominator: 5, label: '3/5', isCorrect: false },
      { numerator: 1, denominator: 2, label: '1/2', isCorrect: false },
    ],
  },
];

const PHASE_3_ROUNDS: RoundDefinition[] = [
  {
    id: 'p3_sum_fifths',
    phase: 3,
    instruction: 'Rebate o resultado de 2/5 + 2/5',
    subHint: '2/5 + 2/5 = 4/5',
    correctLabel: '4/5',
    balls: [
      { numerator: 4, denominator: 5, label: '4/5', isCorrect: true },
      { numerator: 3, denominator: 5, label: '3/5', isCorrect: false },
      { numerator: 2, denominator: 5, label: '2/5', isCorrect: false },
    ],
  },
  {
    id: 'p3_sub_sixths',
    phase: 3,
    instruction: 'Rebate o resultado de 5/6 - 2/6',
    subHint: '5/6 - 2/6 = 3/6',
    correctLabel: '3/6',
    balls: [
      { numerator: 3, denominator: 6, label: '3/6', isCorrect: true },
      { numerator: 4, denominator: 6, label: '4/6', isCorrect: false },
      { numerator: 2, denominator: 6, label: '2/6', isCorrect: false },
    ],
  },
  {
    id: 'p3_sum_quarters',
    phase: 3,
    instruction: 'Rebate o resultado de 1/4 + 2/4',
    subHint: '1/4 + 2/4 = 3/4',
    correctLabel: '3/4',
    balls: [
      { numerator: 3, denominator: 4, label: '3/4', isCorrect: true },
      { numerator: 1, denominator: 4, label: '1/4', isCorrect: false },
      { numerator: 2, denominator: 4, label: '2/4', isCorrect: false },
    ],
  },
  {
    id: 'p3_sub_eighths',
    phase: 3,
    instruction: 'Rebate o resultado de 7/8 - 3/8',
    subHint: '7/8 - 3/8 = 4/8',
    correctLabel: '4/8',
    balls: [
      { numerator: 4, denominator: 8, label: '4/8', isCorrect: true },
      { numerator: 5, denominator: 8, label: '5/8', isCorrect: false },
      { numerator: 3, denominator: 8, label: '3/8', isCorrect: false },
    ],
  },
  {
    id: 'p3_sum_sevenths',
    phase: 3,
    instruction: 'Rebate o resultado de 3/7 + 2/7',
    subHint: '3/7 + 2/7 = 5/7',
    correctLabel: '5/7',
    balls: [
      { numerator: 5, denominator: 7, label: '5/7', isCorrect: true },
      { numerator: 4, denominator: 7, label: '4/7', isCorrect: false },
      { numerator: 6, denominator: 7, label: '6/7', isCorrect: false },
    ],
  },
  {
    id: 'p3_sub_ninths',
    phase: 3,
    instruction: 'Rebate o resultado de 5/9 - 2/9',
    subHint: '5/9 - 2/9 = 3/9',
    correctLabel: '3/9',
    balls: [
      { numerator: 3, denominator: 9, label: '3/9', isCorrect: true },
      { numerator: 4, denominator: 9, label: '4/9', isCorrect: false },
      { numerator: 7, denominator: 9, label: '7/9', isCorrect: false },
    ],
  },
];

function getPhaseFromHp(hp: number): BattlePhase {
  if (hp >= 7) return 1;
  if (hp >= 4) return 2;
  return 3;
}

function getPhaseLabel(phase: BattlePhase): string {
  switch (phase) {
    case 1:
      return 'Fase 1/3 · Equivalência';
    case 2:
      return 'Fase 2/3 · Ventania Hauchiwa';
    case 3:
    default:
      return 'Fase 3/3 · Modo Lendário';
  }
}

function tableHalfWidthAt(y: number): number {
  const t = Math.max(0, Math.min(1, (y - TABLE_TOP_Y) / (TABLE_BOT_Y - TABLE_TOP_Y)));
  return TABLE_TOP_HALF_W + (TABLE_BOT_HALF_W - TABLE_TOP_HALF_W) * t;
}

function tableScaleAt(y: number): number {
  const t = Math.max(0, Math.min(1, (y - TABLE_TOP_Y) / (TABLE_BOT_Y - TABLE_TOP_Y)));
  return 0.76 + 0.36 * t;
}

function shuffleCopy<T>(arr: readonly T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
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
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export const TenguTableTennisMinigame: React.FC<TenguTableTennisMinigameProps> = ({
  npc,
  isTouch = false,
  onVictory,
  onFractionSolved,
  onClose,
}) => {
  const { isChampionDefeated, settings } = useGameState();
  const alreadyHadTenguScroll = useMemo(() => isChampionDefeated('tengu'), [isChampionDefeated]);
  const reducedMotionRef = useRef(settings.accessibility.reducedMotion);
  reducedMotionRef.current = settings.accessibility.reducedMotion;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [hearts, setHearts] = useState<number>(MAX_HEARTS);
  const [tenguHp, setTenguHp] = useState<number>(MAX_TENGU_HP);
  const [consecutiveHits, setConsecutiveHits] = useState<number>(0);
  const [outcome, setOutcome] = useState<MatchOutcome>('PLAYING');
  const [currentRound, setCurrentRound] = useState<RoundDefinition>(PHASE_1_ROUNDS[0]);
  useEffect(() => {
    Som.setBossPhase(currentRound.phase);
    return () => Som.setBossPhase(1);
  }, [currentRound.phase]);
  const [windDirection, setWindDirection] = useState<-1 | 0 | 1>(0);
  const [bannerMsg, setBannerMsg] = useState<string | null>(
    'Fase 1 · Aquecimento de Equivalência!'
  );
  const [scoreStats, setScoreStats] = useState({ hits: 0, smashes: 0 });

  // Mutable high-frequency simulation state inside 60 FPS loop
  const simRef = useRef({
    hearts: MAX_HEARTS,
    tenguHp: MAX_TENGU_HP,
    consecutiveHits: 0,
    outcome: 'PLAYING' as MatchOutcome,
    luckyX: LOGICAL_W / 2,
    luckyTargetX: LOGICAL_W / 2,
    luckyPrevX: LOGICAL_W / 2,
    swingTimer: 0,
    swingCooldown: 0,
    swingProcessedCorrect: false,
    invulnTimer: 0,
    tenguX: LOGICAL_W / 2,
    tenguHitFlash: 0,
    tenguRecoil: 0,
    tenguWindupTimer: 0.65,
    roundPauseTimer: 0.65,
    roundResolved: false,
    roundIndexByPhase: { 1: 0, 2: 0, 3: 0 } as Record<BattlePhase, number>,
    activeRound: PHASE_1_ROUNDS[0],
    windDir: 0 as -1 | 0 | 1,
    balls: [] as ActiveBall[],
    particles: [] as DojoParticle[],
    callouts: [] as FloatingCallout[],
    keys: { left: false, right: false },
    pointerActive: false,
    shakeTimer: 0,
    shakeMag: 0,
    nextBallId: 1,
    leafSpawnTimer: 0,
    smashCount: 0,
    hitCount: 0,
  });

  const bannerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showTransientBanner = useCallback((msg: string, ms: number = 2200) => {
    if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    setBannerMsg(msg);
    bannerTimerRef.current = setTimeout(() => {
      setBannerMsg(null);
      bannerTimerRef.current = null;
    }, ms);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      setBannerMsg(null);
    }, 2000);
    return () => {
      clearTimeout(t);
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    };
  }, []);

  const pickNextRound = useCallback((phase: BattlePhase): RoundDefinition => {
    const sim = simRef.current;
    const pool =
      phase === 1 ? PHASE_1_ROUNDS : phase === 2 ? PHASE_2_ROUNDS : PHASE_3_ROUNDS;
    const idx = sim.roundIndexByPhase[phase];
    sim.roundIndexByPhase[phase] = idx + 1;
    if (idx < pool.length) {
      return pool[idx];
    }
    const extraIdx = (idx - pool.length) % pool.length;
    return pool[extraIdx];
  }, []);

  const spawnRoundBalls = useCallback(
    (round: RoundDefinition, phase: BattlePhase, wind: -1 | 0 | 1) => {
      const sim = simRef.current;
      const orderedBalls = shuffleCopy(round.balls);
      const count = orderedBalls.length;

      const laneTargets =
        count === 2
          ? [270 + (Math.random() * 44 - 22), 530 + (Math.random() * 44 - 22)]
          : [
              215 + (Math.random() * 34 - 17),
              400 + (Math.random() * 38 - 19),
              585 + (Math.random() * 34 - 17),
            ];
      const shuffledTargets = shuffleCopy(laneTargets);

      const baseVy = phase === 1 ? 108 : phase === 2 ? 122 : 136;
      const windAccel = wind * (phase === 2 ? 42 : phase === 3 ? 18 : 0);

      sim.balls = orderedBalls.map((spec, idx) => {
        const spawnX =
          sim.tenguX + (idx - (count - 1) / 2) * 32;
        const spawnY = 114;
        const vy = baseVy + (Math.random() * 10 - 5);
        const targetX = Math.max(175, Math.min(625, shuffledTargets[idx]));
        const flightTime = (LUCKY_Y - spawnY) / vy;
        const windDrift = 0.5 * windAccel * flightTime * flightTime;
        const vx = (targetX - spawnX - windDrift) / flightTime;

        return {
          ...spec,
          id: sim.nextBallId++,
          x: spawnX,
          y: spawnY,
          vx,
          vy,
          windAccel,
          state: 'ACTIVE',
          trail: [],
        };
      });

      sim.roundResolved = false;
      Som.pingPongHit(false);
      if (wind !== 0) {
        Som.hauchiwaWind();
      }
    },
    []
  );

  const prepareNextRound = useCallback(
    (hp: number) => {
      const sim = simRef.current;
      const nextPhase = getPhaseFromHp(hp);
      const prevPhase = sim.activeRound.phase;
      const nextRound = pickNextRound(nextPhase);
      const nextWind: -1 | 0 | 1 =
        nextPhase === 2
          ? sim.windDir === 1
            ? -1
            : 1
          : nextPhase === 3 && Math.random() < 0.5
          ? Math.random() < 0.5
            ? -1
            : 1
          : 0;

      sim.activeRound = nextRound;
      sim.windDir = nextWind;
      sim.tenguWindupTimer = 0.48;
      sim.roundResolved = false;

      setCurrentRound(nextRound);
      setWindDirection(nextWind);

      if (nextPhase !== prevPhase) {
        if (nextPhase === 2) {
          showTransientBanner('FASE 2 · Rajadas do Leque Hauchiwa! Atenção ao vento!', 2600);
        } else if (nextPhase === 3) {
          showTransientBanner('FASE 3 · Modo Lendário! 2 acertos = SUPER SMASH!', 2600);
        }
      }
    },
    [pickNextRound, showTransientBanner]
  );

  const spawnParticleBurst = useCallback(
    (
      x: number,
      y: number,
      count: number,
      colors: string[],
      speedMin: number,
      speedMax: number,
      kind: DojoParticle['kind'] = 'spark'
    ) => {
      const sim = simRef.current;
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const spd = speedMin + Math.random() * (speedMax - speedMin);
        sim.particles.push({
          x,
          y,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd,
          life: 0,
          maxLife: 0.35 + Math.random() * 0.4,
          size: kind === 'confetti' ? 5 : 3 + Math.random() * 3,
          color: colors[i % colors.length],
          kind,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 9,
        });
      }
    },
    []
  );

  const applyHeartLoss = useCallback(
    (reasonText: string) => {
      const sim = simRef.current;
      if (sim.outcome !== 'PLAYING') return;

      Som.buzzer();
      sim.consecutiveHits = 0;
      setConsecutiveHits(0);
      sim.invulnTimer = 1.05;
      sim.shakeTimer = 0.25;
      sim.shakeMag = 6;
      sim.roundResolved = true;
      sim.balls = [];

      const nextHearts = Math.max(0, sim.hearts - 1);
      sim.hearts = nextHearts;
      setHearts(nextHearts);

      sim.callouts.push({
        x: sim.luckyX,
        y: LUCKY_Y - 46,
        text: '-1 ♥',
        color: '#fb7185',
        life: 0,
        maxLife: 0.9,
      });

      if (nextHearts <= 0) {
        sim.outcome = 'DEFEAT';
        setOutcome('DEFEAT');
        Som.danoSofrido();
        return;
      }

      showTransientBanner(reasonText, 2200);
      sim.roundPauseTimer = 0.9;
    },
    [showTransientBanner]
  );

  const evaluateSwingStrike = useCallback(() => {
    const sim = simRef.current;
    if (sim.outcome !== 'PLAYING' || sim.roundResolved || sim.swingProcessedCorrect) return;

    const candidates = sim.balls.filter(
      (b) =>
        b.state === 'ACTIVE' &&
        b.y >= STRIKE_MIN_Y &&
        b.y <= STRIKE_MAX_Y &&
        Math.abs(b.x - sim.luckyX) <= STRIKE_RADIUS_X
    );

    if (candidates.length === 0) return;

    candidates.sort((a, b) => {
      const da = Math.hypot(a.x - sim.luckyX, a.y - (LUCKY_Y - 16));
      const db = Math.hypot(b.x - sim.luckyX, b.y - (LUCKY_Y - 16));
      return da - db;
    });

    const hitBall = candidates[0];

    if (hitBall.isCorrect) {
      sim.swingProcessedCorrect = true;
      sim.roundResolved = true;
      const isSuperSmash = sim.consecutiveHits >= 2;

      const dx = sim.tenguX - hitBall.x;
      const dy = TENGU_HIT_Y - hitBall.y;
      const len = Math.max(1, Math.hypot(dx, dy));
      const returnSpeed = isSuperSmash ? 860 : 540;

      hitBall.vx = (dx / len) * returnSpeed;
      hitBall.vy = (dy / len) * returnSpeed;
      hitBall.windAccel = 0;
      hitBall.state = isSuperSmash ? 'SUPERSMASH' : 'RETURNING';

      // Fade out other distractor balls smoothly as harmless dust puffs
      for (const other of sim.balls) {
        if (other.id !== hitBall.id) {
          spawnParticleBurst(other.x, other.y, 7, ['#e2e8f0', '#94a3b8'], 40, 110);
        }
      }
      sim.balls = [hitBall];

      sim.hitCount += 1;
      if (isSuperSmash) {
        sim.smashCount += 1;
        sim.consecutiveHits = 0;
        setConsecutiveHits(0);
        sim.shakeTimer = 0.24;
        sim.shakeMag = 7;
        Som.superSmash();
        spawnParticleBurst(
          hitBall.x,
          hitBall.y,
          20,
          ['#38bdf8', '#60a5fa', '#fef08a', '#ffffff'],
          80,
          240,
          'flame'
        );
        sim.callouts.push({
          x: sim.luckyX,
          y: LUCKY_Y - 52,
          text: 'SUPER SMASH!',
          color: '#38bdf8',
          life: 0,
          maxLife: 0.95,
        });
      } else {
        sim.consecutiveHits += 1;
        setConsecutiveHits(sim.consecutiveHits);
        Som.pingPongHit(true);
        spawnParticleBurst(hitBall.x, hitBall.y, 12, ['#4ade80', '#fef08a', '#ffffff'], 60, 170);
        sim.callouts.push({
          x: sim.luckyX,
          y: LUCKY_Y - 46,
          text: sim.consecutiveHits >= 2 ? 'CHAMA CARREGADA!' : 'BOA REBATIDA!',
          color: sim.consecutiveHits >= 2 ? '#38bdf8' : '#4ade80',
          life: 0,
          maxLife: 0.85,
        });
      }

      setScoreStats({ hits: sim.hitCount, smashes: sim.smashCount });
      onFractionSolved?.();
    } else {
      spawnParticleBurst(hitBall.x, hitBall.y, 14, ['#f43f5e', '#fb923c', '#fde047'], 70, 190);
      applyHeartLoss(
        `Ops! Você rebateu ${hitBall.label}, mas a certa era ${sim.activeRound.correctLabel}!`
      );
    }
  }, [applyHeartLoss, onFractionSolved, spawnParticleBurst]);

  const triggerSwing = useCallback(() => {
    const sim = simRef.current;
    if (sim.outcome !== 'PLAYING') return;
    if (sim.swingCooldown > 0) return;

    Som.garantirContexto();
    sim.swingTimer = 0.22;
    sim.swingCooldown = 0.24;
    sim.swingProcessedCorrect = false;
    triggerHaptic(12, reducedMotionRef.current);
    evaluateSwingStrike();
  }, [evaluateSwingStrike]);

  const handleRestartMatch = useCallback(() => {
    Som.garantirContexto();
    Som.click();
    const sim = simRef.current;
    sim.hearts = MAX_HEARTS;
    sim.tenguHp = MAX_TENGU_HP;
    sim.consecutiveHits = 0;
    sim.outcome = 'PLAYING';
    sim.luckyX = LOGICAL_W / 2;
    sim.luckyTargetX = LOGICAL_W / 2;
    sim.luckyPrevX = LOGICAL_W / 2;
    sim.swingTimer = 0;
    sim.swingCooldown = 0;
    sim.swingProcessedCorrect = false;
    sim.invulnTimer = 0;
    sim.tenguX = LOGICAL_W / 2;
    sim.tenguHitFlash = 0;
    sim.tenguRecoil = 0;
    sim.roundIndexByPhase = { 1: 1, 2: 0, 3: 0 };
    sim.activeRound = PHASE_1_ROUNDS[0];
    sim.windDir = 0;
    sim.balls = [];
    sim.particles = [];
    sim.callouts = [];
    sim.roundPauseTimer = 0.55;
    sim.tenguWindupTimer = 0.45;
    sim.roundResolved = false;
    sim.smashCount = 0;
    sim.hitCount = 0;

    setHearts(MAX_HEARTS);
    setTenguHp(MAX_TENGU_HP);
    setConsecutiveHits(0);
    setOutcome('PLAYING');
    setCurrentRound(PHASE_1_ROUNDS[0]);
    setWindDirection(0);
    setScoreStats({ hits: 0, smashes: 0 });
    showTransientBanner('Fase 1 · Aquecimento de Equivalência!', 1800);
  }, [showTransientBanner]);

  // Keyboard bindings (Arrows / A-D to move, Space to swing/smash)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') {
        e.preventDefault();
        simRef.current.keys.left = true;
        simRef.current.pointerActive = false;
      } else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') {
        e.preventDefault();
        simRef.current.keys.right = true;
        simRef.current.pointerActive = false;
      } else if (e.key === ' ') {
        e.preventDefault();
        if (!e.repeat) {
          triggerSwing();
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') {
        simRef.current.keys.left = false;
      } else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') {
        simRef.current.keys.right = false;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [triggerSwing]);

  // Main 60 FPS Simulation & Pixel-Art Canvas Render Loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const updatePointerAndSim = (now: number) => {
      const dt = Math.min(0.045, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const sim = simRef.current;

      // 1. Update timers
      if (sim.swingTimer > 0) {
        sim.swingTimer = Math.max(0, sim.swingTimer - dt);
        if (sim.swingTimer > 0 && !sim.swingProcessedCorrect) {
          evaluateSwingStrike();
        }
      }
      if (sim.swingCooldown > 0) sim.swingCooldown = Math.max(0, sim.swingCooldown - dt);
      if (sim.invulnTimer > 0) sim.invulnTimer = Math.max(0, sim.invulnTimer - dt);
      if (sim.tenguHitFlash > 0) sim.tenguHitFlash = Math.max(0, sim.tenguHitFlash - dt);
      if (sim.tenguRecoil > 0) sim.tenguRecoil = Math.max(0, sim.tenguRecoil - dt * 28);
      if (sim.shakeTimer > 0) sim.shakeTimer = Math.max(0, sim.shakeTimer - dt);

      // 2. Move Tengu smoothly across top baseline
      const tenguSpeed = sim.tenguHp <= 3 ? 2.4 : sim.tenguHp <= 6 ? 1.9 : 1.35;
      sim.tenguX = LOGICAL_W / 2 + Math.sin(now * 0.001 * tenguSpeed) * 118;

      // 3. Move Lucky horizontally
      sim.luckyPrevX = sim.luckyX;
      const moveDir = (sim.keys.right ? 1 : 0) - (sim.keys.left ? 1 : 0);
      if (moveDir !== 0) {
        sim.luckyTargetX = Math.max(
          LUCKY_MIN_X,
          Math.min(LUCKY_MAX_X, sim.luckyX + moveDir * 450 * dt)
        );
      }
      sim.luckyX += (sim.luckyTargetX - sim.luckyX) * Math.min(1, dt * 18);
      sim.luckyX = Math.max(LUCKY_MIN_X, Math.min(LUCKY_MAX_X, sim.luckyX));

      // 4. Phase 2 / Wind ambient bamboo leaves
      if (sim.outcome === 'PLAYING' && sim.windDir !== 0) {
        sim.leafSpawnTimer -= dt;
        if (sim.leafSpawnTimer <= 0) {
          sim.leafSpawnTimer = 0.14;
          const startX = sim.windDir > 0 ? 110 : LOGICAL_W - 110;
          sim.particles.push({
            x: startX,
            y: 125 + Math.random() * 270,
            vx: sim.windDir * (190 + Math.random() * 110),
            vy: 28 + Math.random() * 44,
            life: 0,
            maxLife: 2.3,
            size: 6,
            color: Math.random() < 0.5 ? '#22c55e' : '#84cc16',
            kind: 'leaf',
            rot: Math.random() * Math.PI * 2,
            vRot: (Math.random() - 0.5) * 6,
          });
        }
      }

      // 5. Blue Ninja Flame ambient particles when Super Smash is charged
      if (sim.outcome === 'PLAYING' && sim.consecutiveHits >= 2 && Math.random() < 0.45) {
        sim.particles.push({
          x: sim.luckyX + 22 + (Math.random() * 16 - 8),
          y: LUCKY_Y - 12 + (Math.random() * 8 - 4),
          vx: (Math.random() - 0.5) * 28,
          vy: -45 - Math.random() * 55,
          life: 0,
          maxLife: 0.32 + Math.random() * 0.18,
          size: 4,
          color: Math.random() < 0.5 ? '#38bdf8' : '#bae6fd',
          kind: 'flame',
        });
      }

      // 6. Active gameplay round pacing & balls
      if (sim.outcome === 'PLAYING') {
        if (sim.balls.length === 0) {
          if (sim.roundPauseTimer > 0) {
            sim.roundPauseTimer = Math.max(0, sim.roundPauseTimer - dt);
          } else if (sim.tenguWindupTimer > 0) {
            sim.tenguWindupTimer = Math.max(0, sim.tenguWindupTimer - dt);
            if (sim.tenguWindupTimer <= 0) {
              spawnRoundBalls(sim.activeRound, getPhaseFromHp(sim.tenguHp), sim.windDir);
            }
          }
        } else {
          let missedCorrect = false;
          const remaining: ActiveBall[] = [];

          for (const ball of sim.balls) {
            if (ball.state === 'RETURNING' || ball.state === 'SUPERSMASH') {
              ball.trail.push({ x: ball.x, y: ball.y });
              if (ball.trail.length > (ball.state === 'SUPERSMASH' ? 12 : 6)) {
                ball.trail.shift();
              }
              ball.x += ball.vx * dt;
              ball.y += ball.vy * dt;

              if (ball.state === 'SUPERSMASH' && Math.random() < 0.75) {
                sim.particles.push({
                  x: ball.x + (Math.random() * 10 - 5),
                  y: ball.y + (Math.random() * 10 - 5),
                  vx: (Math.random() - 0.5) * 60,
                  vy: 50 + Math.random() * 60,
                  life: 0,
                  maxLife: 0.25,
                  size: 4,
                  color: Math.random() < 0.5 ? '#38bdf8' : '#fef08a',
                  kind: 'flame',
                });
              }

              if (ball.y <= TENGU_HIT_Y) {
                // Impact Tengu!
                const wasSmash = ball.state === 'SUPERSMASH';
                const nextHp = Math.max(0, sim.tenguHp - 1);
                sim.tenguHp = nextHp;
                setTenguHp(nextHp);
                sim.tenguHitFlash = 0.26;
                sim.tenguRecoil = 10;

                if (wasSmash) {
                  Som.superSmash();
                  sim.shakeTimer = 0.3;
                  sim.shakeMag = 8;
                  spawnParticleBurst(
                    sim.tenguX,
                    72,
                    28,
                    ['#38bdf8', '#fef08a', '#ffffff', '#22c55e'],
                    90,
                    280,
                    'spark'
                  );
                } else {
                  Som.ataqueAcerto();
                  spawnParticleBurst(
                    sim.tenguX,
                    72,
                    16,
                    ['#fbbf24', '#ef4444', '#ffffff'],
                    60,
                    190,
                    'spark'
                  );
                }

                sim.callouts.push({
                  x: sim.tenguX,
                  y: 44,
                  text: wasSmash ? 'SMASH! -1 HP' : '-1 HP',
                  color: wasSmash ? '#38bdf8' : '#fde047',
                  life: 0,
                  maxLife: 0.95,
                });

                if (nextHp <= 0) {
                  sim.outcome = 'VICTORY';
                  setOutcome('VICTORY');
                  Som.championVictory();
                  spawnParticleBurst(
                    LOGICAL_W / 2,
                    160,
                    48,
                    ['#facc15', '#22c55e', '#38bdf8', '#f43f5e', '#ffffff'],
                    80,
                    280,
                    'confetti'
                  );
                } else {
                  sim.roundPauseTimer = 0.65;
                  prepareNextRound(nextHp);
                }
                continue;
              }
              remaining.push(ball);
            } else {
              // ACTIVE incoming ball
              ball.trail.push({ x: ball.x, y: ball.y });
              if (ball.trail.length > 5) ball.trail.shift();

              ball.vx += ball.windAccel * dt;
              ball.x += ball.vx * dt;
              ball.y += ball.vy * dt;

              // Gentle bounce off side edges of table if extreme wind approaches edge
              const hw = tableHalfWidthAt(ball.y) - 18;
              const minEdge = LOGICAL_W / 2 - hw;
              const maxEdge = LOGICAL_W / 2 + hw;
              if (ball.x < minEdge) {
                ball.x = minEdge;
                ball.vx = Math.abs(ball.vx) * 0.7;
              } else if (ball.x > maxEdge) {
                ball.x = maxEdge;
                ball.vx = -Math.abs(ball.vx) * 0.7;
              }

              if (ball.y > 452) {
                if (ball.isCorrect && !sim.roundResolved) {
                  missedCorrect = true;
                } else {
                  spawnParticleBurst(ball.x, 444, 6, ['#cbd5e1', '#94a3b8'], 25, 80);
                }
                continue;
              }
              remaining.push(ball);
            }
          }

          if (missedCorrect) {
            applyHeartLoss(`A bola correta (${sim.activeRound.correctLabel}) passou pela base!`);
          } else {
            sim.balls = remaining;
          }
        }
      }

      // 7. Update particles & floating callouts
      const nextParticles: DojoParticle[] = [];
      for (const pt of sim.particles) {
        pt.life += dt;
        if (pt.life >= pt.maxLife) continue;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        if (pt.kind === 'confetti') {
          pt.vy += 180 * dt;
        }
        if (pt.rot !== undefined && pt.vRot !== undefined) {
          pt.rot += pt.vRot * dt;
        }
        nextParticles.push(pt);
      }
      sim.particles = nextParticles;

      const nextCallouts: FloatingCallout[] = [];
      for (const c of sim.callouts) {
        c.life += dt;
        if (c.life >= c.maxLife) continue;
        c.y -= 28 * dt;
        nextCallouts.push(c);
      }
      sim.callouts = nextCallouts;

      // 8. Render pixel-perfect 16-bit Dojo Arena on Canvas
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.imageSmoothingEnabled = false;
          renderArena(ctx, now);
        }
      }

      rafId = requestAnimationFrame(updatePointerAndSim);
    };

    const renderArena = (ctx: CanvasRenderingContext2D, now: number) => {
      const sim = simRef.current;
      ctx.save();

      if (sim.shakeTimer > 0 && !reducedMotionRef.current) {
        const sx = (Math.random() - 0.5) * 2 * sim.shakeMag;
        const sy = (Math.random() - 0.5) * 2 * sim.shakeMag;
        ctx.translate(Math.round(sx), Math.round(sy));
      }

      // --- 1. DOJO FLOOR & SHOJI BACKDROP ---
      ctx.fillStyle = '#1b241c';
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      // Wooden wall top trim & shoji screens
      px(ctx, 0, 0, LOGICAL_W, 86, '#261a12');
      px(ctx, 0, 82, LOGICAL_W, 6, '#5c3317');

      // Left & right warm shoji screens
      const shojiRects = [22, 134, LOGICAL_W - 228, LOGICAL_W - 116];
      for (const sx of shojiRects) {
        px(ctx, sx, 10, 94, 66, '#4a2c16');
        px(ctx, sx + 4, 14, 86, 58, '#f4e1c1');
        // Shoji wood lattice
        px(ctx, sx + 32, 14, 2, 58, '#8d5524');
        px(ctx, sx + 60, 14, 2, 58, '#8d5524');
        px(ctx, sx + 4, 33, 86, 2, '#8d5524');
        px(ctx, sx + 4, 52, 86, 2, '#8d5524');
      }

      // Tatami mats on floor
      for (let ty = 88; ty < LOGICAL_H; ty += 56) {
        for (let tx = 0; tx < LOGICAL_W; tx += 100) {
          const alt = ((tx / 100 + ty / 56) % 2) === 0;
          px(ctx, tx, ty, 98, 54, alt ? '#303f2d' : '#2a3827');
          px(ctx, tx, ty + 52, 100, 2, '#1d271b');
          px(ctx, tx + 98, ty, 2, 56, '#1d271b');
        }
      }

      // --- 2. TABLE TENNIS TABLE (PERSPECTIVE TRAPEZOID, #8d5524) ---
      const cx = LOGICAL_W / 2;
      const topL = cx - TABLE_TOP_HALF_W;
      const topR = cx + TABLE_TOP_HALF_W;
      const botL = cx - TABLE_BOT_HALF_W;
      const botR = cx + TABLE_BOT_HALF_W;

      // Floor drop shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.beginPath();
      ctx.moveTo(topL - 10, TABLE_TOP_Y + 12);
      ctx.lineTo(topR + 10, TABLE_TOP_Y + 12);
      ctx.lineTo(botR + 18, TABLE_BOT_Y + 26);
      ctx.lineTo(botL - 18, TABLE_BOT_Y + 26);
      ctx.closePath();
      ctx.fill();

      // Table legs & wooden apron under bottom edge
      px(ctx, botL + 22, TABLE_BOT_Y + 8, 22, 30, '#3e2210');
      px(ctx, botR - 44, TABLE_BOT_Y + 8, 22, 30, '#3e2210');
      px(ctx, botL, TABLE_BOT_Y, botR - botL, 14, '#5c3317');
      px(ctx, botL, TABLE_BOT_Y + 11, botR - botL, 3, '#3b1e0c');

      // Tabletop varnished wood (#8d5524)
      ctx.fillStyle = '#8d5524';
      ctx.beginPath();
      ctx.moveTo(topL, TABLE_TOP_Y);
      ctx.lineTo(topR, TABLE_TOP_Y);
      ctx.lineTo(botR, TABLE_BOT_Y);
      ctx.lineTo(botL, TABLE_BOT_Y);
      ctx.closePath();
      ctx.fill();

      // Subtle varnished wood plank stripes clipped inside trapezoid
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(topL, TABLE_TOP_Y);
      ctx.lineTo(topR, TABLE_TOP_Y);
      ctx.lineTo(botR, TABLE_BOT_Y);
      ctx.lineTo(botL, TABLE_BOT_Y);
      ctx.closePath();
      ctx.clip();

      for (let i = -4; i <= 4; i++) {
        if (i % 2 === 0) continue;
        const tx0 = cx + (i / 4.5) * TABLE_TOP_HALF_W;
        const tx1 = cx + ((i + 0.5) / 4.5) * TABLE_TOP_HALF_W;
        const bx0 = cx + (i / 4.5) * TABLE_BOT_HALF_W;
        const bx1 = cx + ((i + 0.5) / 4.5) * TABLE_BOT_HALF_W;
        ctx.fillStyle = 'rgba(255, 220, 175, 0.06)';
        ctx.beginPath();
        ctx.moveTo(tx0, TABLE_TOP_Y);
        ctx.lineTo(tx1, TABLE_TOP_Y);
        ctx.lineTo(bx1, TABLE_BOT_Y);
        ctx.lineTo(bx0, TABLE_BOT_Y);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Crisp white boundary lines & center stripe
      ctx.strokeStyle = '#fffdf9';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(topL + 4, TABLE_TOP_Y + 2);
      ctx.lineTo(topR - 4, TABLE_TOP_Y + 2);
      ctx.lineTo(botR - 6, TABLE_BOT_Y - 3);
      ctx.lineTo(botL + 6, TABLE_BOT_Y - 3);
      ctx.closePath();
      ctx.stroke();

      // Center white court line
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx, TABLE_TOP_Y + 2);
      ctx.lineTo(cx, TABLE_BOT_Y - 3);
      ctx.stroke();

      // Strike zone subtle guide strip near Lucky's end
      ctx.fillStyle = 'rgba(254, 240, 138, 0.08)';
      ctx.fillRect(botL + 14, 366, botR - botL - 28, 42);

      // Phase 2/3 Lateral wind visual ribbons across table
      if (sim.windDir !== 0) {
        ctx.save();
        ctx.strokeStyle = 'rgba(134, 239, 172, 0.35)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 4; i++) {
          const wy = 155 + i * 58;
          const phaseOffset = ((now * 0.25 * sim.windDir + i * 95) % 440 + 440) % 440;
          const wx = 180 + phaseOffset;
          ctx.beginPath();
          ctx.moveTo(wx, wy);
          ctx.quadraticCurveTo(wx + sim.windDir * 24, wy - 5, wx + sim.windDir * 48, wy + 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // --- 3. CENTER BAMBOO NET ---
      const netHalfW = tableHalfWidthAt(NET_Y) + 10;
      const netLeft = Math.round(cx - netHalfW);
      const netRight = Math.round(cx + netHalfW);
      const netW = netRight - netLeft;

      // Net shadow
      px(ctx, netLeft + 4, NET_Y + 2, netW - 8, 5, 'rgba(0,0,0,0.28)');

      // Net mesh dark green/bamboo grid
      ctx.fillStyle = 'rgba(20, 42, 24, 0.72)';
      ctx.fillRect(netLeft + 6, NET_Y - 14, netW - 12, 14);
      ctx.fillStyle = '#a3be67';
      for (let gx = netLeft + 10; gx < netRight - 8; gx += 12) {
        ctx.fillRect(gx, NET_Y - 13, 1, 12);
      }
      ctx.fillRect(netLeft + 6, NET_Y - 9, netW - 12, 1);
      ctx.fillRect(netLeft + 6, NET_Y - 5, netW - 12, 1);

      // Crisp bamboo top tape
      px(ctx, netLeft + 5, NET_Y - 16, netW - 10, 3, '#e9d8a6');
      px(ctx, netLeft + 5, NET_Y - 17, netW - 10, 1, '#fffdf9');

      // Bamboo posts on left & right of net
      px(ctx, netLeft, NET_Y - 19, 8, 22, '#1a1618');
      px(ctx, netLeft + 1, NET_Y - 18, 6, 20, '#65a30d');
      px(ctx, netLeft + 2, NET_Y - 12, 4, 2, '#bef264');
      px(ctx, netRight - 8, NET_Y - 19, 8, 22, '#1a1618');
      px(ctx, netRight - 7, NET_Y - 18, 6, 20, '#65a30d');
      px(ctx, netRight - 6, NET_Y - 12, 4, 2, '#bef264');

      // --- 4. CAMPEÃO TENGU (TOP OF TABLE) ---
      drawTenguBoss(
        ctx,
        sim.tenguX,
        60 - sim.tenguRecoil,
        now,
        sim.outcome === 'VICTORY',
        sim.tenguHitFlash > 0,
        sim.windDir !== 0,
        sim.tenguWindupTimer > 0 && sim.balls.length === 0
      );

      // --- 5. BALLS IN PLAY (BACK-TO-FRONT SORTED) ---
      const sortedBalls = [...sim.balls].sort((a, b) => a.y - b.y);
      for (const ball of sortedBalls) {
        drawFractionBall(ctx, ball);
      }

      // --- 6. LUCKY (BOTTOM BASELINE) ---
      const invulnBlink = sim.invulnTimer > 0 && Math.floor(sim.invulnTimer * 14) % 2 === 0;
      if (!invulnBlink) {
        drawLuckyPlayer(
          ctx,
          sim.luckyX,
          LUCKY_Y,
          sim.luckyX - sim.luckyPrevX,
          sim.swingTimer,
          sim.consecutiveHits >= 2,
          now
        );
      }

      // --- 7. PARTICLES & CALLOUTS ---
      for (const pt of sim.particles) {
        const alpha = Math.max(0, 1 - pt.life / pt.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        if (pt.kind === 'leaf') {
          ctx.translate(pt.x, pt.y);
          ctx.rotate(pt.rot || 0);
          ctx.fillStyle = pt.color;
          ctx.fillRect(-5, -2, 10, 4);
          ctx.fillStyle = '#14532d';
          ctx.fillRect(-4, 0, 8, 1);
        } else {
          ctx.fillStyle = pt.color;
          ctx.fillRect(
            Math.round(pt.x - pt.size / 2),
            Math.round(pt.y - pt.size / 2),
            Math.round(pt.size),
            Math.round(pt.size)
          );
        }
        ctx.restore();
      }

      for (const c of sim.callouts) {
        const alpha = Math.max(0, 1 - c.life / c.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = 'bold 16px monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#0f172a';
        ctx.fillText(c.text, Math.round(c.x) + 2, Math.round(c.y) + 2);
        ctx.fillStyle = c.color;
        ctx.fillText(c.text, Math.round(c.x), Math.round(c.y));
        ctx.restore();
      }

      // Wind HUD badge directly over net edge during Phase 2/3 gale
      if (sim.windDir !== 0 && sim.outcome === 'PLAYING') {
        ctx.save();
        const badgeX = sim.windDir > 0 ? LOGICAL_W - 142 : 24;
        const badgeY = 128;
        px(ctx, badgeX, badgeY, 118, 26, 'rgba(15, 23, 42, 0.85)');
        ctx.strokeStyle = '#4ade80';
        ctx.lineWidth = 2;
        ctx.strokeRect(badgeX, badgeY, 118, 26);
        ctx.fillStyle = '#86efac';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(
          sim.windDir > 0 ? 'VENTO ▶▶' : '◀◀ VENTO',
          badgeX + 59,
          badgeY + 17
        );
        ctx.restore();
      }

      ctx.restore();
    };

    const drawTenguBoss = (
      ctx: CanvasRenderingContext2D,
      cx: number,
      cy: number,
      now: number,
      isDefeated: boolean,
      hitFlash: boolean,
      hasWind: boolean,
      isServing: boolean
    ) => {
      const hoverY = isDefeated ? 4 : Math.round(Math.sin(now * 0.0055) * 4);
      const wingFlap = isDefeated ? 2 : Math.round(Math.sin(now * (hasWind ? 0.022 : 0.012)) * 4);
      const ox = Math.round(cx - 32);
      const oy = Math.round(cy - 34 + hoverY);

      ctx.save();

      // Shadow on table/floor beneath Tengu
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.ellipse(cx, 102, 24, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      // Black wings flapping
      px(ctx, ox - 4, oy + 18 + wingFlap, 16, 22, '#1a1618');
      px(ctx, ox - 2, oy + 20 + wingFlap, 12, 18, '#1e293b');
      px(ctx, ox + 52, oy + 18 + wingFlap, 16, 22, '#1a1618');
      px(ctx, ox + 54, oy + 20 + wingFlap, 12, 18, '#1e293b');

      // White/indigo Yamabushi robes
      px(ctx, ox + 18, oy + 32, 28, 26, '#1a1618');
      px(ctx, ox + 20, oy + 34, 24, 22, hitFlash ? '#ffffff' : '#fffdf9');
      px(ctx, ox + 20, oy + 42, 24, 4, '#1d3557'); // indigo sash
      px(ctx, ox + 24, oy + 34, 4, 12, '#f59e0b');
      px(ctx, ox + 36, oy + 34, 4, 12, '#f59e0b');

      // White long hair behind head
      px(ctx, ox + 16, oy + 12, 32, 22, '#1a1618');
      px(ctx, ox + 18, oy + 14, 28, 18, hitFlash ? '#ffffff' : '#f8fafc');

      // Red Tengu face & classic nose
      px(ctx, ox + 20, oy + 14, 24, 18, '#1a1618');
      px(ctx, ox + 22, oy + 16, 20, 14, hitFlash ? '#ffffff' : '#d62828');
      // White eyebrows & dark eyes
      px(ctx, ox + 24, oy + 18, 6, 2, '#fffdf9');
      px(ctx, ox + 34, oy + 18, 6, 2, '#fffdf9');
      px(ctx, ox + 26, oy + 20, 2, 3, '#1a1618');
      px(ctx, ox + 36, oy + 20, 2, 3, '#1a1618');
      // Long nose & white mustache
      px(ctx, ox + 30, oy + 21, 6, 6, '#1a1618');
      px(ctx, ox + 31, oy + 22, 4, 4, '#ef4444');
      px(ctx, ox + 24, oy + 26, 16, 3, '#fffdf9');

      // Tokin cap + golden band
      px(ctx, ox + 26, oy + 4, 12, 10, '#1a1618');
      px(ctx, ox + 28, oy + 6, 8, 6, '#111827');
      px(ctx, ox + 22, oy + 12, 20, 4, '#fbbf24');

      if (!isDefeated) {
        // Left hand: Hauchiwa fan (waves fast during Phase 2!)
        const fanSwing = hasWind ? Math.round(Math.sin(now * 0.025) * 6) : Math.round(Math.sin(now * 0.008) * 2);
        px(ctx, ox + 2, oy + 28 + fanSwing, 14, 14, '#1a1618');
        px(ctx, ox + 4, oy + 30 + fanSwing, 10, 10, '#e63946');
        px(ctx, ox + 6, oy + 32 + fanSwing, 6, 6, '#fffdf9');
        px(ctx, ox + 10, oy + 42 + fanSwing, 3, 7, '#78350f');

        // Right hand: Ping Pong paddle
        const paddleReach = isServing ? 6 : 0;
        px(ctx, ox + 48, oy + 30 + paddleReach, 14, 14, '#1a1618');
        px(ctx, ox + 50, oy + 32 + paddleReach, 10, 10, '#dc2626');
        px(ctx, ox + 53, oy + 44 + paddleReach, 4, 6, '#9c4221');
      }

      ctx.restore();
    };

    const drawLuckyPlayer = (
      ctx: CanvasRenderingContext2D,
      cx: number,
      cy: number,
      vxDelta: number,
      swingTimer: number,
      flameCharged: boolean,
      now: number
    ) => {
      const ox = Math.round(cx - 24);
      const oy = Math.round(cy - 28);
      const scarfSway = Math.max(-5, Math.min(5, -Math.round(vxDelta * 0.6)));
      const swinging = swingTimer > 0;
      const swingProg = swinging ? 1 - swingTimer / 0.22 : 0;

      ctx.save();

      // Floor shadow
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 28, 22, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      // Swing arc sweep in front of Lucky
      if (swinging) {
        ctx.save();
        ctx.strokeStyle = flameCharged ? '#38bdf8' : '#fef08a';
        ctx.lineWidth = flameCharged ? 6 : 4;
        ctx.globalAlpha = 0.85 * (1 - swingProg * 0.6);
        ctx.beginPath();
        ctx.arc(cx, cy - 8, 42, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
        ctx.restore();
      }

      // Calico tail swaying
      const tailWag = Math.round(Math.sin(now * 0.008) * 3);
      px(ctx, ox + 6 + tailWag, oy + 34, 8, 12, '#1e1b18');
      px(ctx, ox + 8 + tailWag, oy + 36, 4, 8, '#f39c12');

      // Blue Ninja Tunic & White Sash (back view)
      px(ctx, ox + 12, oy + 24, 24, 24, '#1e1b18');
      px(ctx, ox + 14, oy + 26, 20, 20, '#1d3557');
      px(ctx, ox + 14, oy + 38, 20, 4, '#fffdf9'); // white obi belt

      // Flowing red ninja scarf
      px(ctx, ox + 16, oy + 22, 16, 6, '#e63946');
      px(ctx, ox + 18 + scarfSway, oy + 26, 10, 12, '#b91c2b');
      px(ctx, ox + 19 + scarfSway, oy + 26, 8, 10, '#e63946');

      // Calico head & pointed cat ears
      px(ctx, ox + 10, oy + 4, 8, 8, '#1e1b18'); // left ear
      px(ctx, ox + 12, oy + 6, 4, 4, '#f39c12');
      px(ctx, ox + 30, oy + 4, 8, 8, '#1e1b18'); // right ear
      px(ctx, ox + 32, oy + 6, 4, 4, '#2b211e');

      px(ctx, ox + 11, oy + 8, 26, 16, '#1e1b18');
      px(ctx, ox + 13, oy + 10, 22, 12, '#fffdf9');
      px(ctx, ox + 13, oy + 10, 8, 6, '#f39c12'); // orange patch
      px(ctx, ox + 27, oy + 10, 8, 7, '#2b211e'); // black patch

      // Ping-pong paddle held by Lucky (swings across front when activated)
      const paddleX = swinging
        ? ox + 34 - Math.round(Math.sin(swingProg * Math.PI) * 32)
        : ox + 36;
      const paddleY = swinging
        ? oy + 10 - Math.round(Math.sin(swingProg * Math.PI) * 14)
        : oy + 16;

      if (flameCharged) {
        // Blue ninja flame aura around paddle!
        ctx.fillStyle = 'rgba(56, 189, 248, 0.45)';
        ctx.beginPath();
        ctx.arc(paddleX + 8, paddleY + 8, 15, 0, Math.PI * 2);
        ctx.fill();
      }

      px(ctx, paddleX, paddleY, 16, 16, '#1e1b18');
      px(ctx, paddleX + 2, paddleY + 2, 12, 12, flameCharged ? '#0284c7' : '#dc2626');
      px(ctx, paddleX + 4, paddleY + 4, 4, 4, flameCharged ? '#bae6fd' : '#fca5a5');
      px(ctx, paddleX + 6, paddleY + 16, 4, 7, '#9c4221');

      ctx.restore();
    };

    const drawFractionBall = (ctx: CanvasRenderingContext2D, ball: ActiveBall) => {
      const scale = tableScaleAt(ball.y);
      const bx = Math.round(ball.x);
      const by = Math.round(ball.y);
      const isSmash = ball.state === 'SUPERSMASH';
      const isReturning = ball.state === 'RETURNING' || isSmash;

      ctx.save();

      // Trail
      for (let i = 0; i < ball.trail.length; i++) {
        const tPt = ball.trail[i];
        const frac = (i + 1) / (ball.trail.length + 1);
        ctx.fillStyle = isSmash
          ? `rgba(56, 189, 248, ${frac * 0.55})`
          : isReturning
          ? `rgba(74, 222, 128, ${frac * 0.45})`
          : `rgba(255, 253, 249, ${frac * 0.25})`;
        ctx.beginPath();
        ctx.arc(tPt.x, tPt.y, 7 * scale * frac, 0, Math.PI * 2);
        ctx.fill();
      }

      // Shadow directly on table surface
      ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
      ctx.beginPath();
      ctx.ellipse(bx, by + 12 * scale, 10 * scale, 4.5 * scale, 0, 0, Math.PI * 2);
      ctx.fill();

      // Proportional filled ring around the ball
      const ringRadius = Math.round(16 * scale);
      const ratio = Math.max(0, Math.min(1, ball.numerator / ball.denominator));

      ctx.beginPath();
      ctx.arc(bx, by, ringRadius, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.lineWidth = Math.max(4, Math.round(5.5 * scale));
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(
        bx,
        by,
        ringRadius,
        -Math.PI / 2,
        -Math.PI / 2 + Math.PI * 2 * ratio
      );
      ctx.strokeStyle = isSmash ? '#38bdf8' : isReturning ? '#4ade80' : '#facc15';
      ctx.lineWidth = Math.max(3, Math.round(4 * scale));
      ctx.lineCap = 'butt';
      ctx.stroke();

      // Ping-pong sphere
      const ballRadius = Math.round(8.5 * scale);
      ctx.beginPath();
      ctx.arc(bx, by, ballRadius + 1.5, 0, Math.PI * 2);
      ctx.fillStyle = '#1e293b';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(bx, by, ballRadius, 0, Math.PI * 2);
      ctx.fillStyle = isSmash ? '#bae6fd' : '#fffdf9';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(bx - 2.5 * scale, by - 2.5 * scale, 2.5 * scale, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();

      // Crisp pixel-art fraction plaque directly above ball
      const tagW = Math.round(46 * scale);
      const tagH = Math.round(20 * scale);
      const tagX = Math.round(bx - tagW / 2);
      const tagY = Math.round(by - ringRadius - tagH - 4);

      px(ctx, tagX - 1, tagY - 1, tagW + 2, tagH + 2, '#0f172a');
      px(
        ctx,
        tagX,
        tagY,
        tagW,
        tagH,
        isSmash ? '#0284c7' : isReturning ? '#15803d' : '#1e293b'
      );
      ctx.strokeStyle = isSmash ? '#7dd3fc' : '#fffdf9';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(tagX, tagY, tagW, tagH);

      ctx.fillStyle = '#fffdf9';
      ctx.font = `bold ${Math.round(13 * scale)}px monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ball.label, bx, tagY + tagH / 2 + 1);

      ctx.restore();
    };

    rafId = requestAnimationFrame(updatePointerAndSim);
    return () => cancelAnimationFrame(rafId);
  }, [
    applyHeartLoss,
    evaluateSwingStrike,
    prepareNextRound,
    spawnParticleBurst,
    spawnRoundBalls,
  ]);

  const updatePointerTargetX = (clientX: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0) return;
    const normX = ((clientX - rect.left) / rect.width) * LOGICAL_W;
    simRef.current.pointerActive = true;
    simRef.current.luckyTargetX = Math.max(LUCKY_MIN_X, Math.min(LUCKY_MAX_X, normX));
  };

  const canvasGestureRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    moved: boolean;
    swiped: boolean;
  } | null>(null);

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (outcome !== 'PLAYING') return;
    updatePointerTargetX(e.clientX);
    canvasGestureRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      moved: false,
      swiped: false,
    };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic pointer capture failure
    }
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (outcome !== 'PLAYING') return;
    updatePointerTargetX(e.clientX);
    const g = canvasGestureRef.current;
    if (!g || g.pointerId !== e.pointerId) return;
    const dx = e.clientX - g.startX;
    const dy = e.clientY - g.startY;
    if (Math.hypot(dx, dy) >= 20) {
      g.moved = true;
    }
    if (!g.swiped && dy <= -30 && Math.abs(dy) >= Math.abs(dx)) {
      g.swiped = true;
      triggerSwing();
    }
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const g = canvasGestureRef.current;
    if (!g || g.pointerId !== e.pointerId) return;
    const shouldSwing = !g.moved && !g.swiped;
    canvasGestureRef.current = null;
    if (outcome === 'PLAYING' && shouldSwing) {
      updatePointerTargetX(e.clientX);
      triggerSwing();
    }
  };

  const handleCanvasPointerCancel = () => {
    canvasGestureRef.current = null;
  };

  const currentPhase = getPhaseFromHp(tenguHp);
  const superSmashCharged = consecutiveHits >= 2;

  return (
    <div
      className="absolute inset-0 z-50 flex flex-col bg-[#121613] text-amber-50 select-none overflow-hidden"
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* 16-bit Top HUD Bar */}
      <div className="shrink-0 bg-[#1a1410] border-b-2 border-[#5c3317] px-2.5 sm:px-4 py-2 flex items-center justify-between gap-2 sm:gap-4 shadow-lg z-10">
        {/* Left: Lucky Hearts & Ninja Flame Meter */}
        <div className="flex flex-col gap-1 min-w-[110px] sm:min-w-[155px]">
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] sm:text-xs font-bold text-amber-200 tracking-wide">
              LUCKY
            </span>
            <div className="flex items-center gap-0.5" aria-label={`Vidas: ${hearts} de ${MAX_HEARTS}`}>
              {Array.from({ length: MAX_HEARTS }).map((_, idx) => {
                const filled = idx < hearts;
                return (
                  <VitalityHeartIcon
                    key={idx}
                    size={16}
                    className={
                      filled
                        ? 'text-rose-500 drop-shadow-[0_0_4px_rgba(244,63,94,0.65)]'
                        : 'text-slate-700 opacity-50'
                    }
                  />
                );
              })}
            </div>
            <span className="text-[10px] font-mono tabular-nums text-rose-200">
              {hearts}/{MAX_HEARTS}
            </span>
          </div>

          <div className="flex items-center gap-1.5 text-[10px] font-bold">
            <SacredFlameIcon
              size={13}
              className={
                superSmashCharged
                  ? 'text-sky-400 animate-pulse'
                  : consecutiveHits === 1
                  ? 'text-amber-300'
                  : 'text-slate-500'
              }
            />
            <span
              className={
                superSmashCharged
                  ? 'text-sky-300 tracking-wide'
                  : 'text-slate-300 tabular-nums'
              }
            >
              {superSmashCharged
                ? 'SUPER SMASH PRONTO!'
                : `Chama Ninja: ${consecutiveHits}/2`}
            </span>
          </div>
        </div>

        {/* Center: Central Objective Scroll */}
        <div className="flex-1 max-w-md bg-[#f4e1c1] text-[#2b1a10] border-2 border-[#5c3317] rounded-lg px-3 py-1.5 shadow-[inset_0_0_0_2px_rgba(255,253,249,0.5)] text-center">
          <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 flex items-center justify-center gap-2">
            <span>{getPhaseLabel(currentPhase)}</span>
            {windDirection !== 0 && (
              <span className="text-amber-800">
                {windDirection > 0 ? '· Vento ▶' : '· ◀ Vento'}
              </span>
            )}
          </div>
          <div className="text-xs sm:text-sm md:text-base font-extrabold leading-tight mt-0.5 text-[#1e120a]">
            <FractionMathText text={currentRound.instruction} />
          </div>
        </div>

        {/* Right: Tengu Energy Bar (9 HP) & Exit Button */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <div className="flex flex-col items-end gap-1">
            <div className="flex items-center gap-1.5 text-[10px] sm:text-xs font-bold">
              <span className="text-emerald-300 truncate max-w-[90px]">
                {npc.nome.split(' ')[0]}
              </span>
              <span className="font-mono tabular-nums text-amber-200">
                {tenguHp}/{MAX_TENGU_HP} HP
              </span>
            </div>
            <div className="flex items-center gap-0.5 bg-slate-900/90 p-0.5 rounded border border-slate-700">
              {Array.from({ length: MAX_TENGU_HP }).map((_, idx) => {
                const active = idx < tenguHp;
                const segColor =
                  tenguHp <= 3
                    ? 'bg-rose-500'
                    : tenguHp <= 6
                    ? 'bg-amber-400'
                    : 'bg-emerald-400';
                return (
                  <div
                    key={idx}
                    className={`w-2 sm:w-2.5 h-2.5 rounded-[1px] transition-colors ${
                      active ? segColor : 'bg-slate-800'
                    }`}
                  />
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              Som.click();
              onClose();
            }}
            className="min-h-[44px] min-w-[44px] px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 text-xs font-bold flex items-center justify-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            title="Sair para o Dojo"
          >
            <CloseCrossIcon size={13} />
            <span className="hidden sm:inline">Sair</span>
          </button>
        </div>
      </div>

      {/* Center Dojo Canvas Viewport */}
      <div className="relative flex-1 min-h-0 w-full flex items-center justify-center bg-[#121613] overflow-hidden">
        <canvas
          ref={canvasRef}
          width={LOGICAL_W}
          height={LOGICAL_H}
          onPointerDown={handleCanvasPointerDown}
          onPointerMove={handleCanvasPointerMove}
          onPointerUp={handleCanvasPointerUp}
          onPointerCancel={handleCanvasPointerCancel}
          onLostPointerCapture={handleCanvasPointerCancel}
          className="w-full h-full object-contain cursor-crosshair touch-none [image-rendering:pixelated]"
        />

        {/* Phase / Feedback Transient Banner */}
        <AnimatePresence>
          {bannerMsg && outcome === 'PLAYING' && (
            <motion.div
              key={bannerMsg}
              initial={{ opacity: 0, y: -12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.96 }}
              className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 bg-slate-950/90 border-2 border-amber-400 text-amber-100 px-4 py-1.5 rounded-xl text-xs sm:text-sm font-bold shadow-xl text-center max-w-md"
            >
              {bannerMsg}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Dedicated Touch Action Button (and accessible on compact/touch layouts) */}
        {outcome === 'PLAYING' && isTouch && (
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              triggerSwing();
            }}
            className={`absolute bottom-4 right-4 min-h-[56px] min-w-[132px] px-5 py-3 rounded-2xl border-2 font-extrabold text-sm tracking-wide shadow-[0_8px_24px_rgba(0,0,0,0.65)] active:scale-95 transition-transform whitespace-nowrap touch-none ${
              superSmashCharged
                ? 'bg-sky-500 border-sky-200 text-slate-950 shadow-[0_0_22px_rgba(56,189,248,0.85)]'
                : 'bg-rose-600 border-amber-300 text-white'
            }`}
          >
            {superSmashCharged ? 'SUPER SMASH!' : 'RAQUETADA'}
          </button>
        )}

        {/* Defeat Screen in Dojo */}
        <AnimatePresence>
          {outcome === 'DEFEAT' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-4 z-20"
            >
              <motion.div
                initial={{ scale: 0.9, y: 12 }}
                animate={{ scale: 1, y: 0 }}
                className="w-full max-w-md bg-[#f4e1c1] text-[#2b1a10] border-4 border-[#5c3317] rounded-2xl p-6 shadow-2xl text-center"
              >
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-rose-100 border-2 border-rose-500 text-rose-700 mb-3">
                  <SportScrollIcon biome="BAMBU" size={26} />
                </div>
                <h3 className="text-xl font-black tracking-tight text-[#1e120a]">
                  Tengu venceu este duelo!
                </h3>
                <p className="text-sm text-[#4a3222] mt-2 leading-relaxed">
                  Seus 3 corações se esgotaram no Dojo. Fique de olho no anel visual de cada bola e
                  acerte apenas a fração do pergaminho!
                </p>
                <div className="mt-3 px-3 py-2 rounded-lg bg-[#ead2aa] border border-[#b48a5a] text-xs font-bold text-[#3d2514]">
                  Dica da rodada: {currentRound.subHint}
                </div>
                <div className="mt-5 flex flex-col sm:flex-row items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={handleRestartMatch}
                    className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-extrabold text-sm flex items-center justify-center gap-2 border-2 border-emerald-950 shadow-md cursor-pointer whitespace-nowrap"
                  >
                    <RetryBrushIcon size={16} />
                    <span>Tentar Novamente</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      Som.click();
                      onClose();
                    }}
                    className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl bg-[#d6be96] hover:bg-[#c8ac80] text-[#2b1a10] font-bold text-sm border-2 border-[#78512a] cursor-pointer whitespace-nowrap"
                  >
                    Sair para o Dojo
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Triumphant Victory & 1st Sacred Scroll Ceremony */}
        <AnimatePresence>
          {outcome === 'VICTORY' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-4 z-20"
            >
              <motion.div
                initial={{ scale: 0.88, y: 18 }}
                animate={{ scale: 1, y: 0 }}
                className="w-full max-w-md bg-[#f4e1c1] text-[#2b1a10] border-4 border-amber-500 rounded-2xl p-6 shadow-[0_0_45px_rgba(250,204,21,0.45)] text-center"
              >
                <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-emerald-800 border-2 border-amber-400 text-amber-300 shadow-lg mb-3">
                  <SacredScrollIcon size={30} />
                </div>
                <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-800">
                  {alreadyHadTenguScroll
                    ? 'Vitória Lendária no Dojo'
                    : '1º Pergaminho Sagrado Desbloqueado'}
                </div>
                <h3 className="text-2xl font-black text-[#1e120a] mt-1">
                  Pergaminho do Vento!
                </h3>
                <p className="text-sm text-[#4a3222] mt-2 leading-relaxed">
                  Tengu faz uma reverência respeitosa! Suas rebatidas certeiras e o domínio das
                  frações iluminaram o primeiro pedestal da Praça Central.
                </p>

                <div className="mt-4 grid grid-cols-2 gap-2 text-xs font-bold">
                  <div className="bg-[#ead2aa] border border-[#b48a5a] rounded-lg py-2 px-3 flex items-center justify-center gap-1.5">
                    <TrophyChaliceIcon size={15} className="text-amber-700" />
                    <span className="tabular-nums">{scoreStats.hits} Acertos</span>
                  </div>
                  <div className="bg-[#ead2aa] border border-[#b48a5a] rounded-lg py-2 px-3 flex items-center justify-center gap-1.5">
                    <SacredFlameIcon size={15} className="text-sky-700" />
                    <span className="tabular-nums">{scoreStats.smashes} Super Smash</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    Som.click();
                    onVictory({ flawless: hearts === MAX_HEARTS });
                  }}
                  className="mt-5 w-full min-h-[48px] px-6 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-black text-sm sm:text-base border-2 border-emerald-950 shadow-lg cursor-pointer whitespace-nowrap"
                >
                  {alreadyHadTenguScroll
                    ? 'Voltar ao Dojo'
                    : 'Receber Pergaminho & Voltar ao Dojo'}
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom Controls Legend */}
      <div className="shrink-0 bg-[#1a1410] border-t border-[#3e2210] px-4 py-1.5 flex items-center justify-between text-[11px] text-amber-200/85">
        <span>
          {isTouch
            ? 'Arraste o dedo na mesa para mover · Toque em Raquetada na hora certa'
            : 'Mover: Setas / A-D / Mouse · Rebater ou Super Smash: Espaço ou Clique'}
        </span>
        <span className="hidden sm:inline text-emerald-300/90 font-semibold">
          Anel colorido mostra o tamanho da fração
        </span>
      </div>
    </div>
  );
};
