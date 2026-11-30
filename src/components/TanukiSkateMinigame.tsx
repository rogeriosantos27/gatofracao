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
} from './GameIcons';

export interface TanukiSkateMinigameProps {
  npc: NPC;
  isTouch?: boolean;
  onVictory: (options?: { stayOnIsland?: boolean; flawless?: boolean }) => void;
  onFractionSolved?: () => void;
  onClose: () => void;
}

type ChampionshipRound = 1 | 2 | 3;
type MatchOutcome = 'PLAYING' | 'VICTORY' | 'DEFEAT';
type TrickKind = 'Kickflip' | 'Indy Grab' | '360 Ninja Spin';

interface GateOption {
  label: string;
  numerator: number;
  denominator: number;
  isCorrect: boolean;
  x: number;
  y: number;
  accent: string;
}

interface GateChallengeSpec {
  id: string;
  round: 1 | 2;
  prompt: string;
  subHint: string;
  options: {
    label: string;
    numerator: number;
    denominator: number;
    isCorrect: boolean;
  }[];
}

interface RulerChallengeSpec {
  id: string;
  round: 3;
  prompt: string;
  targetLabel: string;
  targetValue: number; // 0..2
  subHint: string;
}

interface SkateParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  kind: 'spark' | 'leaf' | 'neon' | 'confetti';
  rot?: number;
  vRot?: number;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

interface ActiveGate extends GateOption {
  status: 'IDLE' | 'HIT_CORRECT' | 'HIT_WRONG';
  flashTimer: number;
}

const LOGICAL_W = 800;
const LOGICAL_H = 480;

// Half-Pipe Geometry (wood #b07d4f with metallic coping #ced4da)
const RAMP_CENTER_X = 376;
const RAMP_HALF_W = 248; // spans x: 128 .. 624 (leaves x: 644..792 clean for Round 3 vertical ruler)
const RAMP_LEFT_X = RAMP_CENTER_X - RAMP_HALF_W;
const RAMP_RIGHT_X = RAMP_CENTER_X + RAMP_HALF_W;
const RAMP_BOTTOM_Y = 420;
const RAMP_LIP_Y = 278;
const RAMP_DROP_H = RAMP_BOTTOM_Y - RAMP_LIP_Y;

// Vertical Number Line Geometry (Round 3: 0 to 2 whole integers)
const RULER_X = 708;
const RULER_TOP_Y = 74;
const RULER_BOT_Y = RAMP_LIP_Y; // 278 => 0 = lip level, 2 = peak sky level (204px span)
const RULER_SPAN_Y = RULER_BOT_Y - RULER_TOP_Y;

const TARGET_SCORE = 1500;
const MATCH_DURATION_S = 75;
const AIR_GRAVITY = 610;

const ROUND_1_CHALLENGES: GateChallengeSpec[] = [
  {
    id: 'r1_7_4',
    round: 1,
    prompt: 'Passe pelo número misto equivalente a 7/4',
    subHint: '7/4 = 4/4 + 3/4 = 1 3/4',
    options: [
      { label: '1 3/4', numerator: 7, denominator: 4, isCorrect: true },
      { label: '1 2/4', numerator: 6, denominator: 4, isCorrect: false },
      { label: '2 1/4', numerator: 9, denominator: 4, isCorrect: false },
    ],
  },
  {
    id: 'r1_5_3',
    round: 1,
    prompt: 'Passe pelo número misto equivalente a 5/3',
    subHint: '5/3 = 3/3 + 2/3 = 1 2/3',
    options: [
      { label: '1 1/3', numerator: 4, denominator: 3, isCorrect: false },
      { label: '1 2/3', numerator: 5, denominator: 3, isCorrect: true },
      { label: '2 1/3', numerator: 7, denominator: 3, isCorrect: false },
    ],
  },
  {
    id: 'r1_9_4',
    round: 1,
    prompt: 'Passe pelo número misto equivalente a 9/4',
    subHint: '9/4 = 8/4 + 1/4 = 2 1/4',
    options: [
      { label: '1 3/4', numerator: 7, denominator: 4, isCorrect: false },
      { label: '2 3/4', numerator: 11, denominator: 4, isCorrect: false },
      { label: '2 1/4', numerator: 9, denominator: 4, isCorrect: true },
    ],
  },
  {
    id: 'r1_7_3',
    round: 1,
    prompt: 'Passe pelo número misto equivalente a 7/3',
    subHint: '7/3 = 6/3 + 1/3 = 2 1/3',
    options: [
      { label: '2 1/3', numerator: 7, denominator: 3, isCorrect: true },
      { label: '1 2/3', numerator: 5, denominator: 3, isCorrect: false },
      { label: '3 1/3', numerator: 10, denominator: 3, isCorrect: false },
    ],
  },
];

const ROUND_2_CHALLENGES: GateChallengeSpec[] = [
  {
    id: 'r2_8_12',
    round: 2,
    prompt: 'Acerte a forma IRREDUTÍVEL de 8/12!',
    subHint: 'Divida 8 e 12 por 4 -> 2/3 (4/6 ainda simplifica!)',
    options: [
      { label: '4/6', numerator: 4, denominator: 6, isCorrect: false },
      { label: '2/3', numerator: 2, denominator: 3, isCorrect: true },
      { label: '3/4', numerator: 3, denominator: 4, isCorrect: false },
    ],
  },
  {
    id: 'r2_6_9',
    round: 2,
    prompt: 'Acerte a forma IRREDUTÍVEL de 6/9!',
    subHint: 'Divida 6 e 9 por 3 -> 2/3',
    options: [
      { label: '2/3', numerator: 2, denominator: 3, isCorrect: true },
      { label: '1/3', numerator: 1, denominator: 3, isCorrect: false },
      { label: '3/4', numerator: 3, denominator: 4, isCorrect: false },
    ],
  },
  {
    id: 'r2_10_15',
    round: 2,
    prompt: 'Acerte a forma IRREDUTÍVEL de 10/15!',
    subHint: 'Divida 10 e 15 por 5 -> 2/3',
    options: [
      { label: '4/6', numerator: 4, denominator: 6, isCorrect: false },
      { label: '3/5', numerator: 3, denominator: 5, isCorrect: false },
      { label: '2/3', numerator: 2, denominator: 3, isCorrect: true },
    ],
  },
  {
    id: 'r2_6_12',
    round: 2,
    prompt: 'Acerte a forma IRREDUTÍVEL de 6/12!',
    subHint: '3/6 é equivalente, mas a irredutível é 1/2!',
    options: [
      { label: '3/6', numerator: 3, denominator: 6, isCorrect: false },
      { label: '1/2', numerator: 1, denominator: 2, isCorrect: true },
      { label: '2/4', numerator: 2, denominator: 4, isCorrect: false },
    ],
  },
];

const ROUND_3_CHALLENGES: RulerChallengeSpec[] = [
  {
    id: 'r3_1_half',
    round: 3,
    prompt: 'Salto de Precisão: atinja exatamente 1 1/2 na régua!',
    targetLabel: '1 1/2',
    targetValue: 1.5,
    subHint: 'Embale até o indicador na régua apontar para 1 1/2 e aperte Espaço no topo!',
  },
  {
    id: 'r3_5_4',
    round: 3,
    prompt: 'Salto de Precisão: atinja exatamente 5/4 (1 1/4) na régua!',
    targetLabel: '5/4',
    targetValue: 1.25,
    subHint: '5/4 fica 1 quarto acima do 1 inteiro!',
  },
  {
    id: 'r3_7_4',
    round: 3,
    prompt: 'Salto de Precisão: atinja exatamente 1 3/4 (7/4) na régua!',
    targetLabel: '1 3/4',
    targetValue: 1.75,
    subHint: 'Embale com força total para alcançar quase o topo em 1 3/4!',
  },
];

const SPECTATOR_CROWD = [
  { x: 96, y: 244, kind: 'tanuki' as const, color: '#a16207', phase: 0.2 },
  { x: 146, y: 236, kind: 'kitsune' as const, color: '#f97316', phase: 1.1 },
  { x: 204, y: 242, kind: 'tanuki' as const, color: '#78350f', phase: 2.0 },
  { x: 266, y: 235, kind: 'kitsune' as const, color: '#fb7185', phase: 2.7 },
  { x: 332, y: 241, kind: 'tanuki' as const, color: '#b45309', phase: 0.6 },
  { x: 406, y: 237, kind: 'kitsune' as const, color: '#f59e0b', phase: 1.8 },
  { x: 472, y: 243, kind: 'tanuki' as const, color: '#92400e', phase: 2.4 },
  { x: 536, y: 236, kind: 'kitsune' as const, color: '#38bdf8', phase: 3.1 },
  { x: 594, y: 242, kind: 'tanuki' as const, color: '#854d0e', phase: 0.9 },
];

/** Maps normalized curve position s in [-1, 1] to screen coordinates (x, y) & slope angle */
function sampleHalfPipe(s: number): { x: number; y: number; angle: number } {
  const clamped = Math.max(-1, Math.min(1, s));
  const x = RAMP_CENTER_X + clamped * RAMP_HALF_W;
  const absS = Math.abs(clamped);

  if (absS <= 0.24) {
    return { x, y: RAMP_BOTTOM_Y, angle: 0 };
  }

  const u = (absS - 0.24) / 0.76;
  const height = RAMP_DROP_H * Math.pow(u, 2.15);
  const y = RAMP_BOTTOM_Y - height;
  // dy/dx = sign(s) * (-RAMP_DROP_H * 2.15 * u^1.15 / (0.76 * RAMP_HALF_W))
  const dydx =
    -Math.sign(clamped) * ((RAMP_DROP_H * 2.15 * Math.pow(u, 1.15)) / (0.76 * RAMP_HALF_W));
  const angle = Math.atan(dydx);
  return { x, y, angle };
}

function buildGatesFromSpec(spec: GateChallengeSpec): ActiveGate[] {
  const layoutCoords = [
    { x: RAMP_CENTER_X - 168, y: 152, accent: '#00f5d4' },
    { x: RAMP_CENTER_X, y: 112, accent: '#ff007f' },
    { x: RAMP_CENTER_X + 168, y: 152, accent: '#fde047' },
  ];
  return spec.options.map((opt, idx) => ({
    ...opt,
    x: layoutCoords[idx].x,
    y: layoutCoords[idx].y,
    accent: layoutCoords[idx].accent,
    status: 'IDLE',
    flashTimer: 0,
  }));
}

function yToRulerValue(y: number): number {
  const norm = (RULER_BOT_Y - y) / RULER_SPAN_Y;
  return Math.max(0, Math.min(2, norm * 2));
}

function rulerValueToY(val: number): number {
  const clamped = Math.max(0, Math.min(2, val));
  return RULER_BOT_Y - (clamped / 2) * RULER_SPAN_Y;
}

function shufflePool<T>(arr: readonly T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const TanukiSkateMinigame: React.FC<TanukiSkateMinigameProps> = ({
  npc,
  isTouch = false,
  onVictory,
  onFractionSolved,
  onClose,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { isChampionDefeated, unlockScroll, settings } = useGameState();
  const reducedMotionRef = useRef(settings.accessibility.reducedMotion);
  reducedMotionRef.current = settings.accessibility.reducedMotion;
  const alreadyHadTanukiScroll = useMemo(() => isChampionDefeated('tanuki'), [isChampionDefeated]);

  // Reactive HUD State
  const [round, setRound] = useState<ChampionshipRound>(1);
  const [luckyScore, setLuckyScore] = useState<number>(0);
  const [tanukiScore, setTanukiScore] = useState<number>(0);
  const [combo, setCombo] = useState<number>(1);
  const [timeLeft, setTimeLeft] = useState<number>(MATCH_DURATION_S);
  const [outcome, setOutcome] = useState<MatchOutcome>('PLAYING');
  const [panelPrompt, setPanelPrompt] = useState<string>(ROUND_1_CHALLENGES[0].prompt);
  const [panelHint, setPanelHint] = useState<string>(ROUND_1_CHALLENGES[0].subHint);
  const [bannerMsg, setBannerMsg] = useState<string | null>(
    'Ronda 1: Acelere na rampa e salte pelo número misto certo!'
  );
  const [matchStats, setMatchStats] = useState({ tricks: 0, maxCombo: 1, superCombos: 0 });
  const [isAirborneHud, setIsAirborneHud] = useState(false);

  const bannerTimeoutRef = useRef<number | null>(null);

  const showTransientBanner = useCallback((msg: string, durationMs = 2000) => {
    setBannerMsg(msg);
    if (bannerTimeoutRef.current) {
      window.clearTimeout(bannerTimeoutRef.current);
    }
    bannerTimeoutRef.current = window.setTimeout(() => {
      setBannerMsg(null);
    }, durationMs);
  }, []);

  // Mutable 60 FPS Simulation State
  const simRef = useRef({
    outcome: 'PLAYING' as MatchOutcome,
    round: 1 as ChampionshipRound,
    roundProgress: 0, // hits completed in current round (2 per round for R1/R2, 1+ for R3)
    luckyScore: 0,
    tanukiScore: 0,
    tanukiPaceTimer: 0,
    combo: 1,
    maxCombo: 1,
    tricksDone: 0,
    superCombos: 0,
    timeLeft: MATCH_DURATION_S,

    // Player skate physics
    mode: 'RAMP' as 'RAMP' | 'AIR',
    rampS: 0.0,
    rampVelS: 1.08, // gentle initial roll
    airX: RAMP_CENTER_X,
    airY: RAMP_BOTTOM_Y,
    airVx: 0,
    airVy: 0,
    airFacing: 1 as 1 | -1,
    airRotation: 0,
    trickActiveTimer: 0,
    trickLabel: 'Kickflip' as TrickKind,
    trickCycleIdx: 0,
    gateTriggeredThisJump: false,
    pendingSuccessType: null as null | 'GATE' | 'SUPER_RULER',
    pendingWrongThisJump: false,
    stumbleTimer: 0,
    wipeoutShakeTimer: 0,
    crowdCheerTimer: 0,

    // Active round challenges
    r1Pool: shufflePool(ROUND_1_CHALLENGES),
    r2Pool: shufflePool(ROUND_2_CHALLENGES),
    r3Pool: shufflePool(ROUND_3_CHALLENGES),
    r1Idx: 0,
    r2Idx: 0,
    r3Idx: 0,
    activeGates: buildGatesFromSpec(ROUND_1_CHALLENGES[0]),
    activeRulerSpec: ROUND_3_CHALLENGES[0],

    // Input flags
    keys: { left: false, right: false },

    // VFX
    particles: [] as SkateParticle[],
    floatingTexts: [] as FloatingText[],
  });

  const spawnBurst = useCallback(
    (
      x: number,
      y: number,
      count: number,
      colors: string[],
      minSpd: number,
      maxSpd: number,
      kind: SkateParticle['kind']
    ) => {
      const sim = simRef.current;
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = minSpd + Math.random() * (maxSpd - minSpd);
        sim.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - (kind === 'confetti' ? 95 : 25),
          life: 0,
          maxLife: kind === 'confetti' ? 1.8 + Math.random() * 0.9 : 0.35 + Math.random() * 0.35,
          size: kind === 'confetti' ? 6 : kind === 'leaf' ? 7 : 3 + Math.random() * 2.5,
          color: colors[i % colors.length],
          kind,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 9,
        });
      }
    },
    []
  );

  const loadCurrentRoundChallenge = useCallback(
    (nextRound: ChampionshipRound, idx: number) => {
      const sim = simRef.current;
      sim.round = nextRound;
      setRound(nextRound);
      Som.setBossPhase(nextRound);

      if (nextRound === 1) {
        const spec = sim.r1Pool[idx % sim.r1Pool.length];
        sim.activeGates = buildGatesFromSpec(spec);
        setPanelPrompt(spec.prompt);
        setPanelHint(spec.subHint);
      } else if (nextRound === 2) {
        const spec = sim.r2Pool[idx % sim.r2Pool.length];
        sim.activeGates = buildGatesFromSpec(spec);
        setPanelPrompt(spec.prompt);
        setPanelHint(spec.subHint);
      } else {
        const spec = sim.r3Pool[idx % sim.r3Pool.length];
        sim.activeRulerSpec = spec;
        sim.activeGates = [];
        setPanelPrompt(spec.prompt);
        setPanelHint(spec.subHint);
      }
    },
    []
  );

  const completeVictory = useCallback(() => {
    const sim = simRef.current;
    if (sim.outcome !== 'PLAYING') return;
    sim.outcome = 'VICTORY';
    setOutcome('VICTORY');
    Som.stopSkateRollLoop();
    Som.championVictory();
    unlockScroll('tanuki');
    setMatchStats({
      tricks: sim.tricksDone,
      maxCombo: sim.maxCombo,
      superCombos: sim.superCombos,
    });
    spawnBurst(
      LOGICAL_W / 2,
      150,
      54,
      ['#00f5d4', '#ff007f', '#fde047', '#22c55e', '#ffffff'],
      90,
      300,
      'confetti'
    );
  }, [spawnBurst, unlockScroll]);

  const handleRestartMatch = useCallback(() => {
    Som.garantirContexto();
    Som.click();
    const sim = simRef.current;
    const r1 = shufflePool(ROUND_1_CHALLENGES);
    const r2 = shufflePool(ROUND_2_CHALLENGES);
    const r3 = shufflePool(ROUND_3_CHALLENGES);

    sim.outcome = 'PLAYING';
    sim.round = 1;
    sim.roundProgress = 0;
    sim.luckyScore = 0;
    sim.tanukiScore = 0;
    sim.tanukiPaceTimer = 0;
    sim.combo = 1;
    sim.maxCombo = 1;
    sim.tricksDone = 0;
    sim.superCombos = 0;
    sim.timeLeft = MATCH_DURATION_S;
    sim.mode = 'RAMP';
    sim.rampS = 0;
    sim.rampVelS = 1.15;
    sim.airRotation = 0;
    sim.trickActiveTimer = 0;
    sim.gateTriggeredThisJump = false;
    sim.pendingSuccessType = null;
    sim.pendingWrongThisJump = false;
    sim.stumbleTimer = 0;
    sim.wipeoutShakeTimer = 0;
    sim.crowdCheerTimer = 0;
    sim.r1Pool = r1;
    sim.r2Pool = r2;
    sim.r3Pool = r3;
    sim.r1Idx = 0;
    sim.r2Idx = 0;
    sim.r3Idx = 0;
    sim.activeGates = buildGatesFromSpec(r1[0]);
    sim.activeRulerSpec = r3[0];
    sim.particles = [];
    sim.floatingTexts = [];

    setRound(1);
    setLuckyScore(0);
    setTanukiScore(0);
    setCombo(1);
    setTimeLeft(MATCH_DURATION_S);
    setOutcome('PLAYING');
    setIsAirborneHud(false);
    setPanelPrompt(r1[0].prompt);
    setPanelHint(r1[0].subHint);
    setMatchStats({ tricks: 0, maxCombo: 1, superCombos: 0 });
    showTransientBanner('Ronda 1: Acelere na rampa e salte pelo número misto certo!', 2000);
    Som.startSkateRollLoop();
  }, [showTransientBanner]);

  const launchFromRamp = useCallback(
    (sideSign: number, manualBoost: boolean) => {
      const sim = simRef.current;
      const pt = sampleHalfPipe(sim.rampS);
      const speedNorm = Math.min(1.45, Math.abs(sim.rampVelS));

      // Compute clean upward launch velocity:
      // In Round 3, launch height maps noticeably from ramp speed so player can meter 0..2 integers!
      const baseVy =
        sim.round === 3
          ? -(320 + Math.min(1.38, speedNorm) * 195 + (manualBoost ? 18 : 0))
          : -(455 + Math.min(1.25, speedNorm) * 85 + (manualBoost ? 28 : 0));

      const inwardVx = -sideSign * (135 + Math.min(1.2, speedNorm) * 65);

      sim.mode = 'AIR';
      sim.airX = pt.x;
      sim.airY = Math.min(RAMP_LIP_Y - 4, pt.y - 6);
      sim.airVx = inwardVx;
      sim.airVy = baseVy;
      sim.airFacing = inwardVx >= 0 ? 1 : -1;
      sim.airRotation = 0;
      sim.trickActiveTimer = 0;
      sim.gateTriggeredThisJump = false;
      sim.pendingSuccessType = null;
      sim.pendingWrongThisJump = false;

      setIsAirborneHud(true);
      Som.skateOllie();
      spawnBurst(pt.x, pt.y, 12, ['#ced4da', '#fde047', '#00f5d4'], 45, 140, 'spark');
    },
    [spawnBurst]
  );

  const evaluateTrickAction = useCallback(() => {
    const sim = simRef.current;
    if (sim.outcome !== 'PLAYING') return;

    const TRICKS: TrickKind[] = ['Kickflip', 'Indy Grab', '360 Ninja Spin'];

    // If on the ramp upper transition and not stumbling, trigger an early Ollie launch!
    if (sim.mode === 'RAMP') {
      if (sim.stumbleTimer > 0) return;
      if (Math.abs(sim.rampS) >= 0.45) {
        const side = sim.rampS >= 0 ? 1 : -1;
        launchFromRamp(side, true);
        return;
      }
      // Small hop/pump burst in flat bottom
      const pushDir = sim.keys.right ? 1 : sim.keys.left ? -1 : sim.rampVelS >= 0 ? 1 : -1;
      sim.rampVelS += pushDir * 0.45;
      Som.skateOllie();
      spawnBurst(sampleHalfPipe(sim.rampS).x, RAMP_BOTTOM_Y, 6, ['#fde047', '#00f5d4'], 30, 90, 'spark');
      return;
    }

    // In AIR: Perform styled spin trick & check nearby portal or Round 3 ruler mark!
    sim.trickLabel = TRICKS[sim.trickCycleIdx % TRICKS.length];
    sim.trickCycleIdx += 1;
    sim.trickActiveTimer = 0.52;

    if (sim.round === 3) {
      if (sim.gateTriggeredThisJump) return;
      const currentVal = yToRulerValue(sim.airY);
      const targetVal = sim.activeRulerSpec.targetValue;
      const diff = Math.abs(currentVal - targetVal);

      if (diff <= 0.21) {
        sim.gateTriggeredThisJump = true;
        sim.pendingSuccessType = 'SUPER_RULER';
        Som.skateGateChime(4);
        sim.crowdCheerTimer = 1.6;
        spawnBurst(
          sim.airX,
          sim.airY,
          28,
          ['#22c55e', '#fde047', '#00f5d4', '#ff007f'],
          70,
          250,
          'leaf'
        );
        sim.floatingTexts.push({
          x: sim.airX,
          y: sim.airY - 26,
          text: `${sim.trickLabel}! SUPER COMBO FOLHA DE TANUKI!`,
          color: '#4ade80',
          life: 0,
          maxLife: 1.25,
        });
      } else {
        sim.gateTriggeredThisJump = true;
        sim.pendingWrongThisJump = true;
        Som.skateWipeout();
        sim.floatingTexts.push({
          x: sim.airX,
          y: sim.airY - 20,
          text: `Altura ${currentVal.toFixed(2)} (Alvo: ${sim.activeRulerSpec.targetLabel})`,
          color: '#fb7185',
          life: 0,
          maxLife: 1.1,
        });
      }
      return;
    }

    // Rounds 1 & 2: Check closest portal inside trick radius (78px)
    if (sim.gateTriggeredThisJump) return;
    let closestGate: ActiveGate | null = null;
    let closestDist = 9999;
    for (const g of sim.activeGates) {
      const d = Math.hypot(sim.airX - g.x, sim.airY - g.y);
      if (d < 78 && d < closestDist) {
        closestDist = d;
        closestGate = g;
      }
    }

    if (closestGate) {
      sim.gateTriggeredThisJump = true;
      if (closestGate.isCorrect) {
        closestGate.status = 'HIT_CORRECT';
        closestGate.flashTimer = 0.7;
        sim.pendingSuccessType = 'GATE';
        sim.crowdCheerTimer = 1.3;
        Som.skateGateChime(sim.combo);
        spawnBurst(
          closestGate.x,
          closestGate.y,
          24,
          ['#00f5d4', '#fde047', '#ffffff'],
          75,
          230,
          'neon'
        );
        sim.floatingTexts.push({
          x: closestGate.x,
          y: closestGate.y - 26,
          text: `${sim.trickLabel}! PERFEITO!`,
          color: '#00f5d4',
          life: 0,
          maxLife: 1.0,
        });
      } else {
        closestGate.status = 'HIT_WRONG';
        closestGate.flashTimer = 0.7;
        sim.pendingWrongThisJump = true;
        Som.skateWipeout();
        spawnBurst(closestGate.x, closestGate.y, 14, ['#fb7185', '#ef4444'], 50, 150, 'spark');
        sim.floatingTexts.push({
          x: closestGate.x,
          y: closestGate.y - 22,
          text: 'Portal errado! -2s',
          color: '#fb7185',
          life: 0,
          maxLife: 1.0,
        });
      }
    } else {
      // Style trick cleanly in open sky without hitting any gate
      Som.click();
      triggerHaptic(14, reducedMotionRef.current);
      spawnBurst(sim.airX, sim.airY, 8, ['#38bdf8', '#fde047'], 40, 110, 'spark');
      sim.floatingTexts.push({
        x: sim.airX,
        y: sim.airY - 22,
        text: `${sim.trickLabel}!`,
        color: '#e2e8f0',
        life: 0,
        maxLife: 0.7,
      });
    }
  }, [launchFromRamp, spawnBurst]);

  // Unified Pointer Drag/Swipe/Tap on Skate Half-Pipe Canvas
  const canvasGestureRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    dragged: boolean;
    swiped: boolean;
  } | null>(null);

  const handleCanvasPointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (outcome !== 'PLAYING') return;
      Som.garantirContexto();
      canvasGestureRef.current = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        dragged: false,
        swiped: false,
      };
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore synthetic pointer capture failure
      }
    },
    [outcome]
  );

  const handleCanvasPointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const g = canvasGestureRef.current;
      if (!g || g.pointerId !== e.pointerId || outcome !== 'PLAYING') return;
      const dx = e.clientX - g.startX;
      const dy = e.clientY - g.startY;
      if (Math.abs(dx) >= 18) {
        g.dragged = true;
        simRef.current.keys.left = dx < -12;
        simRef.current.keys.right = dx > 12;
      }
      if (!g.swiped && dy <= -34 && Math.abs(dy) > Math.abs(dx)) {
        g.swiped = true;
        triggerHaptic(14, reducedMotionRef.current);
        evaluateTrickAction();
      }
    },
    [evaluateTrickAction, outcome]
  );

  const handleCanvasPointerUp = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const g = canvasGestureRef.current;
      if (!g || g.pointerId !== e.pointerId) return;
      const shouldTapTrick = !g.dragged && !g.swiped;
      canvasGestureRef.current = null;
      simRef.current.keys.left = false;
      simRef.current.keys.right = false;
      if (shouldTapTrick && outcome === 'PLAYING') {
        Som.garantirContexto();
        triggerHaptic(12, reducedMotionRef.current);
        evaluateTrickAction();
      }
    },
    [evaluateTrickAction, outcome]
  );

  const handleCanvasPointerCancel = useCallback(() => {
    canvasGestureRef.current = null;
    simRef.current.keys.left = false;
    simRef.current.keys.right = false;
  }, []);

  // Keyboard Listeners (A/D, Arrows, Space)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') {
        e.preventDefault();
        simRef.current.keys.left = true;
      } else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') {
        e.preventDefault();
        simRef.current.keys.right = true;
      } else if (e.key === ' ') {
        e.preventDefault();
        if (!e.repeat) {
          Som.garantirContexto();
          evaluateTrickAction();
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
  }, [evaluateTrickAction]);

  // Start & cleanup continuous skateboard rolling loop
  useEffect(() => {
    Som.garantirContexto();
    Som.startSkateRollLoop();
    return () => {
      Som.stopSkateRollLoop();
      if (bannerTimeoutRef.current) {
        window.clearTimeout(bannerTimeoutRef.current);
      }
    };
  }, []);

  // Main 60 FPS Simulation & Pixel-Art Half-Pipe Render Loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let hudSyncAccum = 0;

    const advanceAfterSuccess = (wasSuperRuler: boolean) => {
      const sim = simRef.current;
      const earned = wasSuperRuler ? 500 : (sim.round === 1 ? 260 : 310) * sim.combo;

      sim.luckyScore += earned;
      sim.tricksDone += 1;
      const nextCombo = Math.min(4, sim.combo + 1);
      sim.combo = nextCombo;
      sim.maxCombo = Math.max(sim.maxCombo, nextCombo);
      if (wasSuperRuler) sim.superCombos += 1;

      setLuckyScore(sim.luckyScore);
      setCombo(nextCombo);
      onFractionSolved?.();
      Som.skateLandingChord(wasSuperRuler);

      sim.floatingTexts.push({
        x: sampleHalfPipe(sim.rampS).x,
        y: sampleHalfPipe(sim.rampS).y - 34,
        text: wasSuperRuler
          ? `SUPER COMBO FOLHA +${earned} PTS!`
          : `+${earned} PTS (x${nextCombo - 1 > 0 ? sim.combo - 1 : 1})`,
        color: '#fde047',
        life: 0,
        maxLife: 1.25,
      });

      if (sim.round === 1) {
        sim.roundProgress += 1;
        if (sim.roundProgress >= 2) {
          sim.roundProgress = 0;
          sim.r2Idx = 0;
          loadCurrentRoundChallenge(2, 0);
          showTransientBanner(
            'Ronda 2: Simplificação! Só a fração IRREDUTÍVEL vale!',
            2300
          );
        } else {
          sim.r1Idx += 1;
          loadCurrentRoundChallenge(1, sim.r1Idx);
        }
      } else if (sim.round === 2) {
        sim.roundProgress += 1;
        if (sim.roundProgress >= 2) {
          sim.roundProgress = 0;
          sim.r3Idx = 0;
          loadCurrentRoundChallenge(3, 0);
          showTransientBanner(
            'Ronda Final: Régua Vertical 0 a 2! Acerte a altura exata!',
            2400
          );
        } else {
          sim.r2Idx += 1;
          loadCurrentRoundChallenge(2, sim.r2Idx);
        }
      } else {
        // Round 3 cleared! Check if Target Score 1500 is met
        if (sim.luckyScore >= TARGET_SCORE) {
          completeVictory();
        } else {
          sim.r3Idx += 1;
          loadCurrentRoundChallenge(3, sim.r3Idx);
          showTransientBanner(
            `Faltam ${TARGET_SCORE - sim.luckyScore} pts! Mais um salto na régua!`,
            2000
          );
        }
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.04, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const sim = simRef.current;

      if (sim.outcome === 'PLAYING') {
        // Countdown timer
        sim.timeLeft = Math.max(0, sim.timeLeft - dt);
        if (sim.timeLeft <= 0) {
          sim.outcome = 'DEFEAT';
          setTimeLeft(0);
          setOutcome('DEFEAT');
          Som.stopSkateRollLoop();
          Som.buzzer();
        }

        // Rival Tanuki rhythmic background score pace
        sim.tanukiPaceTimer += dt;
        if (sim.tanukiPaceTimer >= 3.2) {
          sim.tanukiPaceTimer -= 3.2;
          sim.tanukiScore = Math.min(1420, sim.tanukiScore + 55 + Math.floor(Math.random() * 25));
        }

        if (sim.stumbleTimer > 0) sim.stumbleTimer = Math.max(0, sim.stumbleTimer - dt);
        if (sim.wipeoutShakeTimer > 0) sim.wipeoutShakeTimer = Math.max(0, sim.wipeoutShakeTimer - dt);
        if (sim.crowdCheerTimer > 0) sim.crowdCheerTimer = Math.max(0, sim.crowdCheerTimer - dt);

        for (const g of sim.activeGates) {
          if (g.flashTimer > 0) g.flashTimer = Math.max(0, g.flashTimer - dt);
        }

        const steerInput = (sim.keys.right ? 1 : 0) - (sim.keys.left ? 1 : 0);

        if (sim.mode === 'RAMP') {
          const sample = sampleHalfPipe(sim.rampS);
          const gravityAccelS = -Math.sin(sample.angle) * 3.1;
          const pumpForce = sim.stumbleTimer > 0 ? 0 : steerInput * 2.55;

          sim.rampVelS += (gravityAccelS + pumpForce) * dt;
          sim.rampVelS *= Math.pow(0.985, dt * 60);

          // Prevent dead stop on center when holding steer
          if (steerInput !== 0 && Math.abs(sim.rampVelS) < 0.25 && sim.stumbleTimer <= 0) {
            sim.rampVelS += steerInput * 1.4 * dt;
          }
          sim.rampVelS = Math.max(-2.15, Math.min(2.15, sim.rampVelS));
          sim.rampS += sim.rampVelS * dt;

          if (Math.abs(sim.rampVelS) > 0.1) {
            sim.airFacing = sim.rampVelS >= 0 ? 1 : -1;
          }

          // Wheel sparks on high speed
          if (Math.abs(sim.rampVelS) > 1.05 && Math.random() < 0.65) {
            const p = sampleHalfPipe(sim.rampS);
            sim.particles.push({
              x: p.x - sim.airFacing * 10,
              y: p.y,
              vx: -sim.airFacing * (60 + Math.random() * 80),
              vy: -20 - Math.random() * 45,
              life: 0,
              maxLife: 0.26,
              size: 3,
              color: Math.random() < 0.5 ? '#fde047' : '#00f5d4',
              kind: 'spark',
            });
          }

          // Check lip launch
          if (sim.rampS >= 0.99 && sim.rampVelS > 0.72) {
            sim.rampS = 0.98;
            launchFromRamp(1, false);
          } else if (sim.rampS <= -0.99 && sim.rampVelS < -0.72) {
            sim.rampS = -0.98;
            launchFromRamp(-1, false);
          } else if (sim.rampS > 1 || sim.rampS < -1) {
            sim.rampS = Math.max(-0.98, Math.min(0.98, sim.rampS));
            sim.rampVelS *= -0.5;
          }

          Som.updateSkateRoll(Math.min(1, Math.abs(sim.rampVelS) / 1.8), true);
        } else {
          // AIR physics
          Som.updateSkateRoll(0, false);

          sim.airVx += steerInput * 760 * dt;
          sim.airVx = Math.max(-340, Math.min(340, sim.airVx));
          if (steerInput !== 0) {
            sim.airFacing = steerInput > 0 ? 1 : -1;
          }
          sim.airVy += AIR_GRAVITY * dt;
          sim.airX += sim.airVx * dt;
          sim.airY += sim.airVy * dt;

          // Keep airborne Lucky cleanly above sky bounds and within Half-Pipe X corridor
          sim.airX = Math.max(RAMP_LEFT_X + 8, Math.min(RAMP_RIGHT_X - 8, sim.airX));
          if (sim.airY < 54) {
            sim.airY = 54;
            if (sim.airVy < 0) sim.airVy *= 0.4;
          }

          if (sim.trickActiveTimer > 0) {
            sim.trickActiveTimer = Math.max(0, sim.trickActiveTimer - dt);
            sim.airRotation += sim.airFacing * dt * Math.PI * 6.2;

            // If user pressed Trick slightly ahead of entering gate, check collision continuously during spin!
            if (sim.round !== 3 && !sim.gateTriggeredThisJump) {
              for (const g of sim.activeGates) {
                if (Math.hypot(sim.airX - g.x, sim.airY - g.y) < 46) {
                  sim.gateTriggeredThisJump = true;
                  if (g.isCorrect) {
                    g.status = 'HIT_CORRECT';
                    g.flashTimer = 0.7;
                    sim.pendingSuccessType = 'GATE';
                    sim.crowdCheerTimer = 1.3;
                    Som.skateGateChime(sim.combo);
                    spawnBurst(g.x, g.y, 24, ['#00f5d4', '#fde047', '#ffffff'], 75, 220, 'neon');
                    sim.floatingTexts.push({
                      x: g.x,
                      y: g.y - 24,
                      text: `${sim.trickLabel}! PERFEITO!`,
                      color: '#00f5d4',
                      life: 0,
                      maxLife: 1.0,
                    });
                  } else {
                    g.status = 'HIT_WRONG';
                    g.flashTimer = 0.7;
                    sim.pendingWrongThisJump = true;
                    Som.skateWipeout();
                    spawnBurst(g.x, g.y, 14, ['#fb7185', '#ef4444'], 50, 140, 'spark');
                    sim.floatingTexts.push({
                      x: g.x,
                      y: g.y - 22,
                      text: 'Portal errado! -2s',
                      color: '#fb7185',
                      life: 0,
                      maxLife: 1.0,
                    });
                  }
                  break;
                }
              }
            }
          } else {
            // Smoothly return board upright as Lucky descends
            sim.airRotation *= Math.pow(0.86, dt * 60);
          }

          // Re-entry check against Half-Pipe curve
          const sNorm = Math.max(-1, Math.min(1, (sim.airX - RAMP_CENTER_X) / RAMP_HALF_W));
          const rampSample = sampleHalfPipe(sNorm);
          if (sim.airVy > 0 && sim.airY >= rampSample.y) {
            sim.mode = 'RAMP';
            sim.rampS = sNorm;
            setIsAirborneHud(false);

            // Convert downward speed into smooth roll along ramp
            const dropDir = sNorm >= 0 ? -1 : 1;
            const landingSpeed = Math.max(0.95, Math.min(1.85, Math.abs(sim.airVy) / 310));
            sim.rampVelS = dropDir * landingSpeed;
            sim.airRotation = 0;

            if (sim.pendingWrongThisJump) {
              // Stumble penalty: reset combo, -2s, mild slowdown (no game over)
              sim.combo = 1;
              setCombo(1);
              sim.timeLeft = Math.max(0, sim.timeLeft - 2);
              sim.stumbleTimer = 0.75;
              sim.wipeoutShakeTimer = 0.35;
              sim.rampVelS *= 0.45;
              Som.skateWipeout();
              spawnBurst(rampSample.x, rampSample.y, 14, ['#fb7185', '#f59e0b'], 40, 130, 'spark');
              showTransientBanner('Desequilibrou na aterragem! Combo x1 · -2s', 1500);
            } else if (sim.pendingSuccessType === 'GATE') {
              advanceAfterSuccess(false);
            } else if (sim.pendingSuccessType === 'SUPER_RULER') {
              advanceAfterSuccess(true);
            } else {
              // Clean pump landing with no gate triggered -> keep momentum!
              Som.playNoise(0.05, 0.08, 'bandpass', 480, 220);
            }

            sim.pendingSuccessType = null;
            sim.pendingWrongThisJump = false;
          }
        }
      } else {
        Som.updateSkateRoll(0, false);
      }

      // Update particles & floating callouts
      for (let i = sim.particles.length - 1; i >= 0; i--) {
        const pt = sim.particles[i];
        pt.life += dt;
        if (pt.life >= pt.maxLife) {
          sim.particles.splice(i, 1);
          continue;
        }
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        if (pt.kind === 'confetti' || pt.kind === 'leaf') {
          pt.vy += 170 * dt;
        }
        if (pt.rot !== undefined && pt.vRot !== undefined) {
          pt.rot += pt.vRot * dt;
        }
      }

      for (let i = sim.floatingTexts.length - 1; i >= 0; i--) {
        const ft = sim.floatingTexts[i];
        ft.life += dt;
        ft.y -= 28 * dt;
        if (ft.life >= ft.maxLife) {
          sim.floatingTexts.splice(i, 1);
        }
      }

      // Sync React HUD at ~10Hz
      hudSyncAccum += dt;
      if (hudSyncAccum >= 0.1) {
        hudSyncAccum = 0;
        setTimeLeft(Math.ceil(sim.timeLeft));
        setTanukiScore(sim.tanukiScore);
      }

      // ==================== RENDER PIXEL-ART 16-BITS ARENA ====================
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (ctx) {
        ctx.imageSmoothingEnabled = false;
        ctx.save();

        if (sim.wipeoutShakeTimer > 0) {
          ctx.translate((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 6);
        }

        // 1. Night Sky of Tanooki City
        const skyGrad = ctx.createLinearGradient(0, 0, 0, LOGICAL_H);
        skyGrad.addColorStop(0, '#070b14');
        skyGrad.addColorStop(0.55, '#111830');
        skyGrad.addColorStop(1, '#1b2240');
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

        // Pixel stars & glowing crescent moon
        for (let i = 0; i < 28; i++) {
          const sx = (i * 97 + 41) % (LOGICAL_W - 20);
          const sy = (i * 53 + 18) % 165;
          const twinkle = Math.sin(now * 0.004 + i) > 0.2 ? 0.9 : 0.35;
          ctx.fillStyle = `rgba(248, 250, 252, ${twinkle})`;
          ctx.fillRect(sx, sy, i % 4 === 0 ? 3 : 2, i % 4 === 0 ? 3 : 2);
        }
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(72, 34, 24, 24);
        ctx.fillStyle = '#0a1020';
        ctx.fillRect(80, 32, 20, 20);

        // Distant Machiya silhouettes + glowing neon signage
        const roofs = [
          { x: 18, w: 112, h: 98, neon: '#ff007f' },
          { x: 146, w: 96, h: 82, neon: '#00f5d4' },
          { x: 540, w: 108, h: 88, neon: '#00f5d4' },
          { x: 668, w: 120, h: 106, neon: '#ff007f' },
        ];
        for (const r of roofs) {
          const ry = 280 - r.h;
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(r.x, ry + 14, r.w, r.h + 40);
          // Eaves roof
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(r.x - 6, ry + 10, r.w + 12, 8);
          ctx.fillRect(r.x + 8, ry, r.w - 16, 10);
          // Neon bar
          ctx.fillStyle = r.neon;
          ctx.fillRect(r.x + 14, ry + 28, r.w - 28, 5);
        }

        // Overhead swaying Chōchin lantern garland across top sky
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(20, 26);
        ctx.quadraticCurveTo(LOGICAL_W / 2, 54, LOGICAL_W - 20, 26);
        ctx.stroke();
        for (let i = 1; i <= 11; i++) {
          const t = i / 12;
          const inv = 1 - t;
          const lx = Math.round(inv * inv * 20 + 2 * inv * t * (LOGICAL_W / 2) + t * t * (LOGICAL_W - 20));
          const ly = Math.round(inv * inv * 26 + 2 * inv * t * 54 + t * t * 26);
          const sway = Math.round(Math.sin(now * 0.003 + i) * 2);
          const pink = i % 2 === 1;
          ctx.fillStyle = pink ? 'rgba(255,0,127,0.22)' : 'rgba(0,245,212,0.22)';
          ctx.beginPath();
          ctx.arc(lx + sway, ly + 8, 16, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(lx + sway - 4, ly, 8, 3);
          ctx.fillStyle = pink ? '#ff007f' : '#00f5d4';
          ctx.fillRect(lx + sway - 5, ly + 3, 10, 9);
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(lx + sway - 2, ly + 5, 4, 5);
        }

        // 2. Background Grandstand & Animated Cheering Tanukis / Kitsunes
        ctx.fillStyle = '#1e1b2e';
        ctx.fillRect(72, 236, 560, 48);
        ctx.fillStyle = '#334155';
        ctx.fillRect(72, 232, 560, 5);
        ctx.fillRect(72, 254, 560, 4);

        const cheerAmp = sim.crowdCheerTimer > 0 ? 7 : 2.5;
        const cheerFreq = sim.crowdCheerTimer > 0 ? 0.014 : 0.005;
        for (const sp of SPECTATOR_CROWD) {
          const hop = Math.round(Math.abs(Math.sin(now * cheerFreq + sp.phase)) * -cheerAmp);
          const sx = sp.x;
          const sy = sp.y + hop;
          // Silhouette outline + torso
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(sx - 9, sy - 10, 18, 20);
          ctx.fillStyle = sp.color;
          ctx.fillRect(sx - 7, sy - 8, 14, 14);
          // Ears
          ctx.fillStyle = sp.kind === 'kitsune' ? '#fb923c' : '#78350f';
          ctx.fillRect(sx - 7, sy - 13, 4, 4);
          ctx.fillRect(sx + 3, sy - 13, 4, 4);
          // Eyes
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(sx - 4, sy - 4, 2, 2);
          ctx.fillRect(sx + 2, sy - 4, 2, 2);
          // Raised cheering pom/flag
          const wave = Math.sin(now * 0.012 + sp.phase) > 0 ? -4 : 0;
          ctx.fillStyle = sp.kind === 'tanuki' ? '#00f5d4' : '#ff007f';
          ctx.fillRect(sx + 8, sy - 12 + wave, 4, 7);
        }

        // 3. Background Parallel Half-Pipe with Champion Tanuki Skating Dynamically!
        const bgS = Math.sin(now * 0.0018);
        const bgSample = sampleHalfPipe(bgS * 0.92);
        const bgAirLift = Math.abs(bgS) > 0.8 ? (Math.abs(bgS) - 0.8) * 320 : 0;
        const tX = Math.round(bgSample.x);
        const tY = Math.round(bgSample.y - 34 - bgAirLift);
        ctx.save();
        ctx.translate(tX, tY);
        ctx.rotate(bgAirLift > 8 ? now * 0.01 : bgSample.angle * 0.7);
        ctx.globalAlpha = 0.88;
        // Tanuki Skateboard
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(-13, 8, 26, 4);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(-11, 9, 22, 2);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(-9, 12, 4, 3);
        ctx.fillRect(5, 12, 4, 3);
        // Tanuki Body & Kasa Hat
        ctx.fillStyle = '#8b5a2b';
        ctx.fillRect(-7, -8, 14, 15);
        ctx.fillStyle = '#f3e5ab';
        ctx.fillRect(-4, -3, 8, 9);
        ctx.fillStyle = '#e63946'; // red scarf
        ctx.fillRect(-7, -9, 14, 3);
        ctx.fillStyle = '#e9c46a'; // giant straw kasa hat
        ctx.fillRect(-13, -15, 26, 5);
        ctx.fillRect(-8, -18, 16, 3);
        ctx.fillStyle = '#22c55e'; // Tanuki leaf!
        ctx.fillRect(4, -20, 5, 3);
        ctx.restore();

        // 4. Giant Varnished Wood Half-Pipe (#b07d4f) & Metallic Coping (#ced4da)
        // Outer wooden support deck under the curve
        ctx.fillStyle = '#3e2210';
        ctx.fillRect(RAMP_LEFT_X - 24, RAMP_LIP_Y, 24, LOGICAL_H - RAMP_LIP_Y);
        ctx.fillRect(RAMP_RIGHT_X, RAMP_LIP_Y, 24, LOGICAL_H - RAMP_LIP_Y);

        // Filled ramp interior body
        ctx.beginPath();
        ctx.moveTo(RAMP_LEFT_X - 24, RAMP_LIP_Y);
        const steps = 48;
        for (let i = 0; i <= steps; i++) {
          const s = -1 + (2 * i) / steps;
          const pt = sampleHalfPipe(s);
          ctx.lineTo(pt.x, pt.y);
        }
        ctx.lineTo(RAMP_RIGHT_X + 24, RAMP_LIP_Y);
        ctx.lineTo(RAMP_RIGHT_X + 24, LOGICAL_H);
        ctx.lineTo(RAMP_LEFT_X - 24, LOGICAL_H);
        ctx.closePath();
        ctx.fillStyle = '#5c3a21';
        ctx.fill();

        // Varnished wood skating surface (#b07d4f)
        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const s = -1 + (2 * i) / steps;
          const pt = sampleHalfPipe(s);
          if (i === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        for (let i = steps; i >= 0; i--) {
          const s = -1 + (2 * i) / steps;
          const pt = sampleHalfPipe(s);
          ctx.lineTo(pt.x, pt.y + 18);
        }
        ctx.closePath();
        ctx.fillStyle = '#b07d4f';
        ctx.fill();

        // Wood plank seams along ramp surface
        ctx.strokeStyle = '#8f5e34';
        ctx.lineWidth = 2;
        for (let i = -8; i <= 8; i++) {
          const pt = sampleHalfPipe(i / 9);
          ctx.beginPath();
          ctx.moveTo(pt.x, pt.y + 1);
          ctx.lineTo(pt.x, pt.y + 17);
          ctx.stroke();
        }

        // Top riding edge stroke
        ctx.strokeStyle = '#d4a373';
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const s = -1 + (2 * i) / steps;
          const pt = sampleHalfPipe(s);
          if (i === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        ctx.stroke();

        // Metallic Coping bars (#ced4da) at left & right lips
        for (const lipX of [RAMP_LEFT_X - 8, RAMP_RIGHT_X - 4]) {
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(lipX, RAMP_LIP_Y - 5, 12, 10);
          ctx.fillStyle = '#ced4da';
          ctx.fillRect(lipX + 1, RAMP_LIP_Y - 4, 10, 7);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(lipX + 2, RAMP_LIP_Y - 3, 8, 2);
        }

        // 5. Round 1 & 2 Aerial Fraction Gates OR Round 3 Vertical Number Line (0..2)
        if (sim.round === 1 || sim.round === 2) {
          for (const g of sim.activeGates) {
            const hoverY = g.y + Math.sin(now * 0.004 + g.x * 0.02) * 4;
            const ringColor =
              g.status === 'HIT_CORRECT'
                ? '#22c55e'
                : g.status === 'HIT_WRONG'
                ? '#ef4444'
                : g.accent;

            // Halo glow around arch
            ctx.save();
            ctx.strokeStyle = ringColor;
            ctx.globalAlpha = g.flashTimer > 0 ? 0.95 : 0.45;
            ctx.lineWidth = 8;
            ctx.beginPath();
            ctx.arc(g.x, hoverY, 44, Math.PI, 0);
            ctx.stroke();
            ctx.restore();

            // Pixel-Art Gate Pillars & Neon Arch
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(g.x - 48, hoverY - 4, 10, 38);
            ctx.fillRect(g.x + 38, hoverY - 4, 10, 38);
            ctx.fillStyle = ringColor;
            ctx.fillRect(g.x - 46, hoverY, 6, 32);
            ctx.fillRect(g.x + 40, hoverY, 6, 32);

            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 8;
            ctx.beginPath();
            ctx.arc(g.x, hoverY, 44, Math.PI, 0);
            ctx.stroke();

            ctx.strokeStyle = ringColor;
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(g.x, hoverY, 44, Math.PI, 0);
            ctx.stroke();

            // Fraction Label Badge inside arch
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(g.x - 36, hoverY - 26, 72, 28);
            ctx.strokeStyle = ringColor;
            ctx.lineWidth = 2;
            ctx.strokeRect(g.x - 36, hoverY - 26, 72, 28);

            ctx.fillStyle = '#f8fafc';
            ctx.font = 'bold 16px "Press Start 2P", monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(g.label, g.x, hoverY - 11);

            // Visual proportion mini-bar inside badge footer
            const ratio = Math.min(1, g.numerator / Math.max(1, g.denominator));
            ctx.fillStyle = '#334155';
            ctx.fillRect(g.x - 28, hoverY + 6, 56, 6);
            ctx.fillStyle = ringColor;
            ctx.fillRect(g.x - 28, hoverY + 6, Math.round(56 * ratio), 6);
          }
        } else {
          // ROUND 3: Luminous Vertical Number Line (0 to 2 whole integers)
          const targetVal = sim.activeRulerSpec.targetValue;
          const targetY = rulerValueToY(targetVal);

          // Backdrop plate
          ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
          ctx.fillRect(RULER_X - 42, RULER_TOP_Y - 22, 118, RULER_SPAN_Y + 46);
          ctx.strokeStyle = '#00f5d4';
          ctx.lineWidth = 2.5;
          ctx.strokeRect(RULER_X - 42, RULER_TOP_Y - 22, 118, RULER_SPAN_Y + 46);

          // Target height laser band across air zone
          ctx.save();
          ctx.strokeStyle = '#4ade80';
          ctx.setLineDash([7, 5]);
          ctx.lineWidth = 2;
          ctx.globalAlpha = 0.72;
          ctx.beginPath();
          ctx.moveTo(RAMP_LEFT_X + 24, targetY);
          ctx.lineTo(RULER_X - 8, targetY);
          ctx.stroke();
          ctx.restore();

          // Luminous target highlight band on ruler
          const bandHalf = (0.18 / 2) * RULER_SPAN_Y;
          ctx.fillStyle = 'rgba(74, 222, 128, 0.34)';
          ctx.fillRect(RULER_X - 18, targetY - bandHalf, 48, bandHalf * 2);
          ctx.fillStyle = '#4ade80';
          ctx.fillRect(RULER_X - 22, targetY - 2, 32, 4);

          // Main vertical neon spine
          ctx.fillStyle = '#cbd5e1';
          ctx.fillRect(RULER_X - 2, RULER_TOP_Y, 4, RULER_SPAN_Y);

          // Sub-ticks every 1/4 (0 to 2 => 8 quarters)
          for (let q = 0; q <= 8; q++) {
            const val = q / 4;
            const ty = rulerValueToY(val);
            const isWhole = q % 4 === 0;
            const isHalf = q % 2 === 0;
            ctx.fillStyle = isWhole ? '#fde047' : isHalf ? '#00f5d4' : '#94a3b8';
            ctx.fillRect(RULER_X - (isWhole ? 14 : 9), Math.round(ty) - 1, isWhole ? 28 : 18, isWhole ? 3 : 2);

            if (isWhole || Math.abs(val - targetVal) < 0.05) {
              ctx.fillStyle = Math.abs(val - targetVal) < 0.05 ? '#4ade80' : '#fde047';
              ctx.font = 'bold 11px monospace';
              ctx.textAlign = 'left';
              ctx.textBaseline = 'middle';
              ctx.fillText(
                Math.abs(val - targetVal) < 0.05 ? sim.activeRulerSpec.targetLabel : `${val}`,
                RULER_X + 18,
                ty
              );
            }
          }

          // Live height tracker needle (from Lucky when in air, or predicted height while rolling!)
          let trackedVal = 0;
          if (sim.mode === 'AIR') {
            trackedVal = yToRulerValue(sim.airY);
          } else {
            const predVy = 320 + Math.min(1.38, Math.abs(sim.rampVelS)) * 195;
            const predApexY = RAMP_LIP_Y - 4 - (predVy * predVy) / (2 * AIR_GRAVITY);
            trackedVal = yToRulerValue(predApexY);
          }
          const needleY = rulerValueToY(trackedVal);
          ctx.fillStyle = sim.mode === 'AIR' ? '#ff007f' : '#38bdf8';
          ctx.beginPath();
          ctx.moveTo(RULER_X - 30, needleY - 6);
          ctx.lineTo(RULER_X - 16, needleY);
          ctx.lineTo(RULER_X - 30, needleY + 6);
          ctx.closePath();
          ctx.fill();
        }

        // 6. Draw Lucky on her Ninja Skateboard
        let lx: number;
        let ly: number;
        let lAngle: number;
        if (sim.mode === 'RAMP') {
          const sample = sampleHalfPipe(sim.rampS);
          lx = sample.x;
          ly = sample.y - 14;
          lAngle = sample.angle;
        } else {
          lx = sim.airX;
          ly = sim.airY - 10;
          lAngle = sim.airRotation;
        }

        ctx.save();
        ctx.translate(Math.round(lx), Math.round(ly));
        ctx.rotate(lAngle);
        if (sim.stumbleTimer > 0 && Math.floor(now / 70) % 2 === 0) {
          ctx.globalAlpha = 0.55;
        }

        // Ninja Skateboard
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-16, 6, 32, 6);
        ctx.fillStyle = '#00f5d4';
        ctx.fillRect(-14, 7, 28, 3);
        ctx.fillStyle = '#ff007f';
        ctx.fillRect(-6, 7, 12, 3);
        // Wheels
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(-12, 11, 5, 4);
        ctx.fillRect(7, 11, 5, 4);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(-11, 12, 3, 2);
        ctx.fillRect(8, 12, 3, 2);

        // Lucky Sprite (White fox/cat ninja in crimson/blue headband)
        const dir = sim.airFacing;
        // Flowing ninja scarf
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(dir > 0 ? -15 : 5, -13, 10, 4);
        // Torso
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(-7, -11, 14, 15);
        ctx.fillStyle = '#0284c7';
        ctx.fillRect(-5, -10, 10, 9);
        // Head & pointed ears
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-7, -23, 14, 12);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(-6, -22, 12, 10);
        // Ears
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(-6, -27, 4, 4);
        ctx.fillRect(2, -27, 4, 4);
        ctx.fillStyle = '#fb7185';
        ctx.fillRect(-5, -26, 2, 2);
        ctx.fillRect(3, -26, 2, 2);
        // Ninja headband + glowing eyes
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-6, -21, 12, 3);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(dir > 0 ? 1 : -4, -17, 2, 2);
        ctx.fillRect(dir > 0 ? 4 : -1, -17, 2, 2);
        ctx.restore();

        // 7. Particles & Floating Callouts
        for (const pt of sim.particles) {
          const alpha = Math.max(0, 1 - pt.life / pt.maxLife);
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.translate(pt.x, pt.y);
          if (pt.rot) ctx.rotate(pt.rot);
          ctx.fillStyle = pt.color;
          ctx.fillRect(-pt.size / 2, -pt.size / 2, pt.size, pt.kind === 'leaf' ? pt.size * 0.65 : pt.size);
          ctx.restore();
        }

        for (const ft of sim.floatingTexts) {
          const alpha = Math.max(0, 1 - ft.life / ft.maxLife);
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.font = 'bold 13px monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#090d16';
          ctx.fillText(ft.text, ft.x + 1.5, ft.y + 1.5);
          ctx.fillStyle = ft.color;
          ctx.fillText(ft.text, ft.x, ft.y);
          ctx.restore();
        }

        ctx.restore();
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [completeVictory, launchFromRamp, loadCurrentRoundChallenge, onFractionSolved, showTransientBanner, spawnBurst]);

  return (
    <div
      className="fixed inset-0 z-[80] bg-[#070b14] text-slate-100 flex flex-col select-none overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label={`Campeonato de Skate contra ${npc.nome}`}
    >
      {/* Top 16-bit Arcade HUD */}
      <div className="shrink-0 bg-[#0f172a] border-b-4 border-[#1e293b] px-3 sm:px-5 py-2 flex flex-wrap items-center justify-between gap-2 shadow-lg">
        {/* Left: Lucky vs Tanuki Score + Combo Multiplier */}
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="bg-[#1e293b] border-2 border-[#00f5d4] rounded-lg px-2.5 py-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">
              Lucky · Meta {TARGET_SCORE}
            </div>
            <div className="font-mono font-black text-base sm:text-lg text-white tabular-nums leading-tight">
              {luckyScore} <span className="text-[10px] text-slate-400">PTS</span>
            </div>
          </div>

          <div className="hidden md:block bg-[#1e293b] border-2 border-[#ff007f]/70 rounded-lg px-2.5 py-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-pink-300">
              Campeão Tanuki
            </div>
            <div className="font-mono font-black text-base text-amber-200 tabular-nums leading-tight">
              {tanukiScore} <span className="text-[10px] text-slate-400">PTS</span>
            </div>
          </div>

          <div
            className={`px-2.5 py-1 rounded-lg border-2 font-black text-xs sm:text-sm tabular-nums ${
              combo >= 3
                ? 'bg-amber-400 text-slate-950 border-white shadow-[0_0_12px_rgba(251,191,36,0.75)]'
                : 'bg-slate-800 text-amber-300 border-amber-500/60'
            }`}
          >
            COMBO x{combo}
          </div>
        </div>

        {/* Center: Neon Trick Panel */}
        <div className="flex-1 min-w-[210px] max-w-md mx-auto bg-gradient-to-b from-[#1e1b4b] to-[#0f172a] border-3 border-[#ff007f] shadow-[0_0_14px_rgba(255,0,127,0.4)] rounded-xl px-3 py-1.5 text-center">
          <div className="flex items-center justify-center gap-2 text-[10px] font-extrabold uppercase tracking-wider text-[#00f5d4]">
            <span>RONDA {round}/3</span>
            <span>·</span>
            <span>
              {round === 1
                ? 'MISTOS'
                : round === 2
                ? 'IRREDUTÍVEL'
                : 'RÉGUA VERTICAL 0..2'}
            </span>
          </div>
          <div className="text-xs sm:text-sm font-extrabold text-white leading-snug mt-0.5">
            <FractionMathText
              text={panelPrompt}
              size="sm"
              fractionClassName="text-[#fde047] font-black"
              highlightFractions={false}
            />
          </div>
        </div>

        {/* Right: 75s Timer & Exit */}
        <div className="flex items-center gap-2 shrink-0">
          <div
            className={`px-2.5 py-1 rounded-lg border-2 font-mono font-black text-sm sm:text-base tabular-nums ${
              timeLeft <= 12
                ? 'bg-rose-900/90 border-rose-400 text-rose-100 animate-pulse'
                : 'bg-slate-800 border-slate-600 text-amber-200'
            }`}
          >
            {timeLeft}s
          </div>

          <button
            type="button"
            onClick={() => {
              Som.stopSkateRollLoop();
              Som.click();
              onClose();
            }}
            className="min-h-[44px] min-w-[44px] px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
          >
            <CloseCrossIcon size={13} />
            <span className="hidden sm:inline">Sair</span>
          </button>
        </div>
      </div>

      {/* Center Skatepark Half-Pipe Canvas Viewport */}
      <div className="relative flex-1 min-h-0 w-full flex items-center justify-center bg-[#070b14] overflow-hidden">
        <canvas
          ref={canvasRef}
          width={LOGICAL_W}
          height={LOGICAL_H}
          onPointerDown={handleCanvasPointerDown}
          onPointerMove={handleCanvasPointerMove}
          onPointerUp={handleCanvasPointerUp}
          onPointerCancel={handleCanvasPointerCancel}
          onLostPointerCapture={handleCanvasPointerCancel}
          className="w-full h-full object-contain cursor-pointer touch-none [image-rendering:pixelated]"
        />

        {/* Transient Round Banner */}
        <AnimatePresence>
          {bannerMsg && outcome === 'PLAYING' && (
            <motion.div
              key={bannerMsg}
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 bg-slate-950/90 border-2 border-[#00f5d4] text-cyan-100 px-4 py-1.5 rounded-xl text-xs sm:text-sm font-bold shadow-xl text-center max-w-md"
            >
              {bannerMsg}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Touch Arcade Controls (Left / Right pump-steer + Trick Action) */}
        {outcome === 'PLAYING' && isTouch && (
          <>
            <div className="absolute bottom-4 left-4 flex items-center gap-2 z-10">
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  Som.garantirContexto();
                  simRef.current.keys.left = true;
                  triggerHaptic(8, reducedMotionRef.current);
                }}
                onPointerUp={() => {
                  simRef.current.keys.left = false;
                }}
                onPointerCancel={() => {
                  simRef.current.keys.left = false;
                }}
                onPointerLeave={() => {
                  simRef.current.keys.left = false;
                }}
                className="min-w-[64px] min-h-[56px] rounded-2xl bg-slate-900/90 border-2 border-cyan-400 text-cyan-200 font-black text-lg shadow-xl active:scale-95 touch-none"
              >
                ◄
              </button>
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  Som.garantirContexto();
                  simRef.current.keys.right = true;
                  triggerHaptic(8, reducedMotionRef.current);
                }}
                onPointerUp={() => {
                  simRef.current.keys.right = false;
                }}
                onPointerCancel={() => {
                  simRef.current.keys.right = false;
                }}
                onPointerLeave={() => {
                  simRef.current.keys.right = false;
                }}
                className="min-w-[64px] min-h-[56px] rounded-2xl bg-slate-900/90 border-2 border-cyan-400 text-cyan-200 font-black text-lg shadow-xl active:scale-95 touch-none"
              >
                ►
              </button>
            </div>

            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                Som.garantirContexto();
                triggerHaptic(14, reducedMotionRef.current);
                evaluateTrickAction();
              }}
              className={`absolute bottom-4 right-4 min-h-[56px] min-w-[132px] px-5 py-3 rounded-2xl border-2 font-black text-sm tracking-wide shadow-xl active:scale-95 z-10 touch-none ${
                isAirborneHud
                  ? 'bg-[#ff007f] border-[#fde047] text-white shadow-[0_0_20px_rgba(255,0,127,0.8)]'
                  : 'bg-[#00f5d4] border-slate-950 text-slate-950'
              }`}
            >
              {isAirborneHud ? 'MANOBRA!' : 'OLLIE / EMBALAR'}
            </button>
          </>
        )}

        {/* Defeat Modal in Skatepark */}
        <AnimatePresence>
          {outcome === 'DEFEAT' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/80 backdrop-blur-[2px] flex items-center justify-center p-4 z-20"
            >
              <motion.div
                initial={{ scale: 0.9, y: 12 }}
                animate={{ scale: 1, y: 0 }}
                className="w-full max-w-md bg-[#f4e1c1] text-[#2b1a10] border-4 border-[#1e293b] rounded-2xl p-6 shadow-2xl text-center"
              >
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-purple-100 border-2 border-purple-500 text-purple-700 mb-3">
                  <SportScrollIcon biome="CIDADE_SKATE" size={26} />
                </div>
                <h3 className="text-xl font-black tracking-tight text-[#1e120a]">
                  Tempo esgotado no Skatepark!
                </h3>
                <p className="text-sm text-[#4a3222] mt-2 leading-relaxed">
                  Você marcou <strong className="tabular-nums">{luckyScore} PTS</strong> de{' '}
                  <strong className="tabular-nums">{TARGET_SCORE} PTS</strong> na Ronda {round}/3.
                  Mantenha o combo aceso atravessando apenas o portal exato!
                </p>
                <div className="mt-3 px-3 py-2 rounded-lg bg-[#ead2aa] border border-[#b48a5a] text-xs font-bold text-[#3d2514]">
                  Dica da ronda: {panelHint}
                </div>
                <div className="mt-5 flex flex-col sm:flex-row items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={handleRestartMatch}
                    className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl bg-purple-700 hover:bg-purple-600 text-white font-extrabold text-sm flex items-center justify-center gap-2 border-2 border-purple-950 shadow-md cursor-pointer"
                  >
                    <RetryBrushIcon size={16} />
                    <span>Tentar Novamente</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      Som.stopSkateRollLoop();
                      Som.click();
                      onClose();
                    }}
                    className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl bg-[#d6be96] hover:bg-[#c8ac80] text-[#2b1a10] font-bold text-sm border-2 border-[#78512a] cursor-pointer"
                  >
                    Sair para a Cidade Tanooki
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Victory & 2nd Sacred Scroll Ceremony */}
        <AnimatePresence>
          {outcome === 'VICTORY' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-4 z-20"
            >
              <motion.div
                initial={{ scale: 0.88, y: 18 }}
                animate={{ scale: 1, y: 0 }}
                className="w-full max-w-md bg-[#f4e1c1] text-[#2b1a10] border-4 border-[#00f5d4] rounded-2xl p-6 shadow-[0_0_45px_rgba(0,245,212,0.45)] text-center"
              >
                <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-purple-900 border-2 border-amber-400 text-amber-300 shadow-lg mb-3">
                  <SacredScrollIcon size={30} />
                </div>
                <div className="text-xs font-extrabold uppercase tracking-wider text-purple-800">
                  {alreadyHadTanukiScroll
                    ? 'Vitória Lendária no Skatepark'
                    : '2º Pergaminho Sagrado Desbloqueado'}
                </div>
                <h3 className="text-2xl font-black text-[#1e120a] mt-1">
                  Pergaminho do Giro 360°!
                </h3>
                <p className="text-sm text-[#4a3222] mt-2 leading-relaxed">
                  O Campeão Tanuki aplaude entusiasmado na rampa! Suas manobras aéreas de frações
                  acenderam o segundo pedestal da Praça Central.
                </p>

                <div className="mt-4 grid grid-cols-2 gap-2 text-xs font-bold">
                  <div className="bg-[#ead2aa] border border-[#b48a5a] rounded-lg py-2 px-3 flex items-center justify-center gap-1.5">
                    <TrophyChaliceIcon size={15} className="text-amber-700" />
                    <span className="tabular-nums">{luckyScore} PTS (vs {tanukiScore})</span>
                  </div>
                  <div className="bg-[#ead2aa] border border-[#b48a5a] rounded-lg py-2 px-3 flex items-center justify-center gap-1.5">
                    <SacredFlameIcon size={15} className="text-purple-700" />
                    <span className="tabular-nums">Combo Máx x{matchStats.maxCombo}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    Som.stopSkateRollLoop();
                    Som.click();
                    onVictory({ flawless: matchStats.maxCombo >= 4 });
                  }}
                  className="mt-5 w-full min-h-[48px] px-6 py-3 rounded-xl bg-purple-700 hover:bg-purple-600 text-white font-black text-sm sm:text-base border-2 border-purple-950 shadow-lg cursor-pointer"
                >
                  {alreadyHadTanukiScroll
                    ? 'Voltar para Cidade Tanooki'
                    : 'Receber Pergaminho & Voltar à Cidade'}
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom Controls Legend */}
      <div className="shrink-0 bg-[#0f172a] border-t border-[#1e293b] px-4 py-1.5 flex items-center justify-between text-[11px] text-cyan-200/85">
        <span>
          {isTouch
            ? '◄ / ► embalar na rampa e guiar no ar · MANOBRA! perto do arco certo'
            : 'Embalar & Guiar no ar: Setas ou A/D · Executar Manobra / Salto: Espaço ou Clique'}
        </span>
        <span className="hidden sm:inline text-amber-300 font-semibold">
          {round === 3 ? 'Acerte a altura na régua para o Super Combo +500' : 'Portal errado: -2s e zera combo'}
        </span>
      </div>
    </div>
  );
};
