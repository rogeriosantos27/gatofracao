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

export interface OniRugbyMinigameProps {
  npc: NPC;
  isTouch?: boolean;
  onVictory: (options?: { stayOnIsland?: boolean; flawless?: boolean }) => void;
  onFractionSolved?: () => void;
  onClose: () => void;
}

type TryPhase = 1 | 2 | 3;
type LaneIndex = 0 | 1 | 2;
type MatchOutcome = 'PLAYING' | 'VICTORY' | 'DEFEAT';
type BlockerRole = 'AKA_ONI' | 'AO_ONI' | 'ONI_GUARD';

interface RugbyOption {
  label: string;
  isCorrect: boolean;
}

interface RugbyChallengeSpec {
  id: string;
  tryPhase: TryPhase;
  prompt: string;
  subHint: string;
  options: [RugbyOption, RugbyOption, RugbyOption];
}

interface ActiveBlocker {
  lane: LaneIndex;
  x: number;
  label: string;
  isCorrect: boolean;
  role: BlockerRole;
  shattered: boolean;
}

interface RugbyParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  kind: 'ember' | 'shard' | 'blue_flame' | 'confetti' | 'spark';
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

const TOTAL_TRIES = 3;
const WAVES_PER_TRY = 3;
const MAX_SHIELDS = 3;

// Pitch Geometry (Pixel-Perfect 800x480)
const STANDS_W = 72;
const MAGMA_W = 48;
const TOUCHLINE_W = 14;
const PITCH_LEFT = STANDS_W + MAGMA_W + TOUCHLINE_W; // 134
const PITCH_RIGHT = LOGICAL_W - PITCH_LEFT; // 666
const PITCH_W = PITCH_RIGHT - PITCH_LEFT; // 532
const LANE_CENTERS: readonly [number, number, number] = [223, 400, 577];
const LUCKY_Y = 394;
const CONTACT_Y = 354;

// Try 1: Multiplicação de Fração por Número Inteiro
const TRY_1_CHALLENGES: RugbyChallengeSpec[] = [
  {
    id: 't1_3x1_4',
    tryPhase: 1,
    prompt: '3 × 1/4 = ?',
    subHint: 'Some 3 vezes 1/4: o denominador 4 mantém-se!',
    options: [
      { label: '3/4', isCorrect: true },
      { label: '4/4', isCorrect: false },
      { label: '3/12', isCorrect: false },
    ],
  },
  {
    id: 't1_4x2_5',
    tryPhase: 1,
    prompt: '4 × 2/5 = ?',
    subHint: '4 grupos de 2/5 dão 8/5 (ou 1 inteiro e 3/5).',
    options: [
      { label: '8/5', isCorrect: true },
      { label: '6/5', isCorrect: false },
      { label: '8/20', isCorrect: false },
    ],
  },
  {
    id: 't1_2x3_8',
    tryPhase: 1,
    prompt: '2 × 3/8 = ?',
    subHint: '2 × 3/8 = 6/8. Simplificando por 2 dá 3/4!',
    options: [
      { label: '3/4', isCorrect: true },
      { label: '5/8', isCorrect: false },
      { label: '3/16', isCorrect: false },
    ],
  },
  {
    id: 't1_3x2_5',
    tryPhase: 1,
    prompt: '3 × 2/5 = ?',
    subHint: 'Multiplique apenas o numerador: 3 × 2 = 6 quintos.',
    options: [
      { label: '6/5', isCorrect: true },
      { label: '5/5', isCorrect: false },
      { label: '6/15', isCorrect: false },
    ],
  },
  {
    id: 't1_4x3_8',
    tryPhase: 1,
    prompt: '4 × 3/8 = ?',
    subHint: '4 × 3/8 = 12/8. Divida cima e baixo por 4: 3/2!',
    options: [
      { label: '3/2', isCorrect: true },
      { label: '7/8', isCorrect: false },
      { label: '12/32', isCorrect: false },
    ],
  },
  {
    id: 't1_5x1_6',
    tryPhase: 1,
    prompt: '5 × 1/6 = ?',
    subHint: 'Cinco partes de 1/6 formam 5/6 do campo.',
    options: [
      { label: '5/6', isCorrect: true },
      { label: '6/6', isCorrect: false },
      { label: '5/30', isCorrect: false },
    ],
  },
];

// Try 2: Multiplicação de Fração por Fração
const TRY_2_CHALLENGES: RugbyChallengeSpec[] = [
  {
    id: 't2_1_2x1_3',
    tryPhase: 2,
    prompt: '1/2 × 1/3 = ?',
    subHint: 'Multiplique cima com cima (1×1) e baixo com baixo (2×3).',
    options: [
      { label: '1/6', isCorrect: true },
      { label: '2/5', isCorrect: false },
      { label: '1/5', isCorrect: false },
    ],
  },
  {
    id: 't2_2_3x3_4',
    tryPhase: 2,
    prompt: '2/3 × 3/4 = ?',
    subHint: '2×3 = 6 e 3×4 = 12 → 6/12 simplificado vale 1/2!',
    options: [
      { label: '1/2', isCorrect: true },
      { label: '5/7', isCorrect: false },
      { label: '2/7', isCorrect: false },
    ],
  },
  {
    id: 't2_3_5x1_2',
    tryPhase: 2,
    prompt: '3/5 × 1/2 = ?',
    subHint: 'Metade de 3/5: 3×1 = 3 e 5×2 = 10 → 3/10.',
    options: [
      { label: '3/10', isCorrect: true },
      { label: '4/7', isCorrect: false },
      { label: '3/7', isCorrect: false },
    ],
  },
  {
    id: 't2_1_3x3_4',
    tryPhase: 2,
    prompt: '1/3 × 3/4 = ?',
    subHint: '1×3 = 3 e 3×4 = 12 → 3/12 simplificado dá 1/4!',
    options: [
      { label: '1/4', isCorrect: true },
      { label: '4/7', isCorrect: false },
      { label: '1/12', isCorrect: false },
    ],
  },
  {
    id: 't2_2_5x1_2',
    tryPhase: 2,
    prompt: '2/5 × 1/2 = ?',
    subHint: '2/10 simplificado por 2 resulta em 1/5!',
    options: [
      { label: '1/5', isCorrect: true },
      { label: '3/7', isCorrect: false },
      { label: '2/7', isCorrect: false },
    ],
  },
];

// Try 3: Divisão de Frações (Quantas partes cabem no todo?)
const TRY_3_CHALLENGES: RugbyChallengeSpec[] = [
  {
    id: 't3_2_div_1_4',
    tryPhase: 3,
    prompt: '2 ÷ 1/4 = ?',
    subHint: 'Quantos quartos (1/4) cabem em 2 inteiros? 2 × 4 = 8!',
    options: [
      { label: '8', isCorrect: true },
      { label: '1/2', isCorrect: false },
      { label: '4', isCorrect: false },
    ],
  },
  {
    id: 't3_3_4_div_1_8',
    tryPhase: 3,
    prompt: '3/4 ÷ 1/8 = ?',
    subHint: '3/4 equivale a 6/8 — logo cabem exatamente 6 oitavos!',
    options: [
      { label: '6', isCorrect: true },
      { label: '3/32', isCorrect: false },
      { label: '3', isCorrect: false },
    ],
  },
  {
    id: 't3_2_3_div_2_9',
    tryPhase: 3,
    prompt: '2/3 ÷ 2/9 = ?',
    subHint: '2/3 = 6/9. Quantas doses de 2/9 cabem em 6/9? 6 ÷ 2 = 3!',
    options: [
      { label: '3', isCorrect: true },
      { label: '4/27', isCorrect: false },
      { label: '6', isCorrect: false },
    ],
  },
  {
    id: 't3_3_div_1_2',
    tryPhase: 3,
    prompt: '3 ÷ 1/2 = ?',
    subHint: 'Cada inteiro tem 2 metades; em 3 inteiros há 6 metades!',
    options: [
      { label: '6', isCorrect: true },
      { label: '3/2', isCorrect: false },
      { label: '1/6', isCorrect: false },
    ],
  },
  {
    id: 't3_2_5_div_1_10',
    tryPhase: 3,
    prompt: '2/5 ÷ 1/10 = ?',
    subHint: '2/5 = 4/10, portanto cabem 4 décimos!',
    options: [
      { label: '4', isCorrect: true },
      { label: '2/50', isCorrect: false },
      { label: '5', isCorrect: false },
    ],
  },
];

function shuffleArray<T>(arr: readonly T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

function buildBlockersFromSpec(spec: RugbyChallengeSpec): ActiveBlocker[] {
  const shuffledOpts = shuffleArray(spec.options);
  const roles: BlockerRole[] = shuffleArray<BlockerRole>(['AKA_ONI', 'AO_ONI', 'ONI_GUARD']);
  return ([0, 1, 2] as LaneIndex[]).map((lane, idx) => ({
    lane,
    x: LANE_CENTERS[lane],
    label: shuffledOpts[idx].label,
    isCorrect: shuffledOpts[idx].isCorrect,
    role: roles[idx],
    shattered: false,
  }));
}

function getTryTitle(t: TryPhase): string {
  if (t === 1) return 'ENSAIO 1/3 · FRAÇÃO × INTEIRO';
  if (t === 2) return 'ENSAIO 2/3 · FRAÇÃO × FRAÇÃO';
  return 'ENSAIO 3/3 · DIVISÃO DE FRAÇÕES';
}

const EnergyShieldIcon: React.FC<{ active: boolean }> = ({ active }) => (
  <svg viewBox="0 0 24 24" className="w-5 h-5 sm:w-6 sm:h-6 shrink-0" aria-hidden="true">
    <path
      d="M12 2L4 5.5v6.2c0 4.9 3.4 9.2 8 10.3 4.6-1.1 8-5.4 8-10.3V5.5L12 2z"
      fill={active ? '#dc2626' : '#27272a'}
      stroke={active ? '#ffb703' : '#52525b'}
      strokeWidth="2"
    />
    {active ? (
      <path d="M12 6l3 4-1.5 1 2 5-3.5-2.5L8.5 16l2-5L9 10l3-4z" fill="#fde047" />
    ) : (
      <path d="M8 8l8 8M16 8l-8 8" stroke="#71717a" strokeWidth="2" strokeLinecap="round" />
    )}
  </svg>
);

export const OniRugbyMinigame: React.FC<OniRugbyMinigameProps> = ({
  npc,
  isTouch = false,
  onVictory,
  onFractionSolved,
  onClose,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { isChampionDefeated, unlockScroll, settings } = useGameState();
  const alreadyHadOniScroll = useMemo(() => isChampionDefeated('oni'), [isChampionDefeated]);
  const reducedMotionRef = useRef(settings.accessibility.reducedMotion);
  reducedMotionRef.current = settings.accessibility.reducedMotion;

  // Reactive HUD State
  const [tries, setTries] = useState<number>(0);
  useEffect(() => {
    Som.setBossPhase(tries >= 2 ? 3 : tries === 1 ? 2 : 1);
    return () => Som.setBossPhase(1);
  }, [tries]);
  const [wave, setWave] = useState<number>(1);
  const [shields, setShields] = useState<number>(MAX_SHIELDS);
  const [turbo, setTurbo] = useState<number>(20);
  const [streak, setStreak] = useState<number>(0);
  const [outcome, setOutcome] = useState<MatchOutcome>('PLAYING');
  const [panelPrompt, setPanelPrompt] = useState<string>(TRY_1_CHALLENGES[0].prompt);
  const [panelHint, setPanelHint] = useState<string>(TRY_1_CHALLENGES[0].subHint);
  const [showHint, setShowHint] = useState<boolean>(false);
  const [bannerMsg, setBannerMsg] = useState<string | null>(
    'Rompa 3 linhas Oni pelo escudo certo para marcar o 1º Try!'
  );
  const [swapWarning, setSwapWarning] = useState<boolean>(false);
  const [matchStats, setMatchStats] = useState({
    feintsLanded: 0,
    passesMade: 0,
    meteorTry: false,
  });

  const bannerTimerRef = useRef<number | null>(null);

  const showTransientBanner = useCallback((msg: string, durationMs = 2200) => {
    setBannerMsg(msg);
    if (bannerTimerRef.current) {
      window.clearTimeout(bannerTimerRef.current);
    }
    bannerTimerRef.current = window.setTimeout(() => {
      setBannerMsg(null);
    }, durationMs);
  }, []);

  const simRef = useRef({
    outcome: 'PLAYING' as MatchOutcome,
    tries: 0,
    wave: 1,
    shields: MAX_SHIELDS,
    turbo: 20,
    streak: 0,
    feintsLanded: 0,
    passesMade: 0,
    meteorTry: false,

    // Phase within PLAYING: running waves vs scoring a Try
    phase: 'RUN' as 'RUN' | 'TRY_CELEBRATION',
    celebrationTimer: 0,
    celebrationDuration: 1.7,
    isMeteorCelebration: false,

    // Player Lane, Quick Pass & Acrobatic Feint
    activeLane: 1 as LaneIndex,
    luckyX: LANE_CENTERS[1],
    ballLane: 1 as LaneIndex,
    passTimer: 0,
    passDuration: 0.22,
    passFromX: LANE_CENTERS[1],
    passToX: LANE_CENTERS[1],
    feintTimer: 0,
    sprintTimer: 0,
    invulnTimer: 0,
    shakeTimer: 0,

    // Scrolling & Footstep Rhythm
    scrollY: 0,
    stepTimer: 0,
    elapsed: 0,

    // Wave / Defensive Line
    waveY: -36,
    activeSpec: TRY_1_CHALLENGES[0],
    blockers: buildBlockersFromSpec(TRY_1_CHALLENGES[0]),
    swapState: 'NONE' as 'NONE' | 'PENDING' | 'WARNING' | 'SWAPPING' | 'DONE',
    swapTimer: 0,
    swapLaneA: 0 as LaneIndex,
    swapLaneB: 2 as LaneIndex,
    swapStartXA: LANE_CENTERS[0],
    swapStartXB: LANE_CENTERS[2],

    // Pools
    t1Pool: shuffleArray(TRY_1_CHALLENGES),
    t2Pool: shuffleArray(TRY_2_CHALLENGES),
    t3Pool: shuffleArray(TRY_3_CHALLENGES),
    t1Idx: 0,
    t2Idx: 0,
    t3Idx: 0,

    // VFX
    particles: [] as RugbyParticle[],
    floatingTexts: [] as FloatingCallout[],
  });

  const spawnBurst = useCallback(
    (
      x: number,
      y: number,
      count: number,
      colors: string[],
      minSpd: number,
      maxSpd: number,
      kind: RugbyParticle['kind']
    ) => {
      const sim = simRef.current;
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = minSpd + Math.random() * (maxSpd - minSpd);
        sim.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - (kind === 'confetti' ? 75 : 10),
          life: 0,
          maxLife:
            kind === 'confetti'
              ? 1.9 + Math.random() * 0.8
              : kind === 'blue_flame'
              ? 0.45 + Math.random() * 0.25
              : 0.35 + Math.random() * 0.28,
          size: kind === 'confetti' ? 6 : kind === 'shard' ? 5 : 3 + Math.random() * 2.5,
          color: colors[i % colors.length],
          kind,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 10,
        });
      }
    },
    []
  );

  const loadWaveChallenge = useCallback((nextTryNum: number, nextWaveNum: number) => {
    const sim = simRef.current;
    const tryPhase = Math.min(3, Math.max(1, nextTryNum)) as TryPhase;
    let spec: RugbyChallengeSpec;

    if (tryPhase === 1) {
      spec = sim.t1Pool[sim.t1Idx % sim.t1Pool.length];
      sim.t1Idx += 1;
    } else if (tryPhase === 2) {
      spec = sim.t2Pool[sim.t2Idx % sim.t2Pool.length];
      sim.t2Idx += 1;
    } else {
      spec = sim.t3Pool[sim.t3Idx % sim.t3Pool.length];
      sim.t3Idx += 1;
    }

    sim.activeSpec = spec;
    sim.blockers = buildBlockersFromSpec(spec);
    sim.waveY = -44;
    sim.wave = nextWaveNum;
    setWave(nextWaveNum);
    setPanelPrompt(spec.prompt);
    setPanelHint(spec.subHint);
    setShowHint(false);

    // Try 2 introduces synchronized Aka-Oni & Ao-Oni lane swap
    if (tryPhase === 2) {
      const aka = sim.blockers.find((b) => b.role === 'AKA_ONI');
      const ao = sim.blockers.find((b) => b.role === 'AO_ONI');
      if (aka && ao && aka.lane !== ao.lane) {
        sim.swapState = 'PENDING';
        sim.swapLaneA = aka.lane;
        sim.swapLaneB = ao.lane;
        sim.swapTimer = 0;
      } else {
        sim.swapState = 'NONE';
      }
    } else {
      sim.swapState = 'NONE';
    }
    setSwapWarning(false);
  }, []);

  const completeVictory = useCallback(() => {
    const sim = simRef.current;
    if (sim.outcome !== 'PLAYING') return;
    sim.outcome = 'VICTORY';
    setOutcome('VICTORY');
    setSwapWarning(false);
    Som.championVictory();
    unlockScroll('oni');
    setMatchStats({
      feintsLanded: sim.feintsLanded,
      passesMade: sim.passesMade,
      meteorTry: sim.meteorTry,
    });
    spawnBurst(
      LOGICAL_W / 2,
      150,
      64,
      ['#ffb703', '#ef4444', '#38bdf8', '#ffffff', '#fde047'],
      95,
      320,
      'confetti'
    );
  }, [spawnBurst, unlockScroll]);

  const triggerDefeat = useCallback(() => {
    const sim = simRef.current;
    if (sim.outcome !== 'PLAYING') return;
    sim.outcome = 'DEFEAT';
    setOutcome('DEFEAT');
    setSwapWarning(false);
    Som.buzzer();
  }, []);

  const handleRestartMatch = useCallback(() => {
    Som.click();
    Som.rugbyWhistle();
    const sim = simRef.current;
    sim.outcome = 'PLAYING';
    sim.tries = 0;
    sim.wave = 1;
    sim.shields = MAX_SHIELDS;
    sim.turbo = 20;
    sim.streak = 0;
    sim.feintsLanded = 0;
    sim.passesMade = 0;
    sim.meteorTry = false;
    sim.phase = 'RUN';
    sim.celebrationTimer = 0;
    sim.isMeteorCelebration = false;
    sim.activeLane = 1;
    sim.luckyX = LANE_CENTERS[1];
    sim.ballLane = 1;
    sim.passTimer = 0;
    sim.feintTimer = 0;
    sim.sprintTimer = 0;
    sim.invulnTimer = 0;
    sim.shakeTimer = 0;
    sim.particles = [];
    sim.floatingTexts = [];
    sim.t1Pool = shuffleArray(TRY_1_CHALLENGES);
    sim.t2Pool = shuffleArray(TRY_2_CHALLENGES);
    sim.t3Pool = shuffleArray(TRY_3_CHALLENGES);
    sim.t1Idx = 0;
    sim.t2Idx = 0;
    sim.t3Idx = 0;

    setTries(0);
    setWave(1);
    setShields(MAX_SHIELDS);
    setTurbo(20);
    setStreak(0);
    setOutcome('PLAYING');
    loadWaveChallenge(1, 1);
    showTransientBanner('Apito inicial! Rompa os escudos certos até ao Try!', 2000);
  }, [loadWaveChallenge, showTransientBanner]);

  // Initialize first match on mount
  useEffect(() => {
    const sim = simRef.current;
    sim.t1Pool = shuffleArray(TRY_1_CHALLENGES);
    sim.t2Pool = shuffleArray(TRY_2_CHALLENGES);
    sim.t3Pool = shuffleArray(TRY_3_CHALLENGES);
    sim.t1Idx = 0;
    sim.t2Idx = 0;
    sim.t3Idx = 0;
    loadWaveChallenge(1, 1);
    Som.rugbyWhistle();

    return () => {
      if (bannerTimerRef.current) {
        window.clearTimeout(bannerTimerRef.current);
      }
    };
  }, [loadWaveChallenge]);

  // Switch lane gradually (A/D or Left/Right)
  const moveLane = useCallback((delta: -1 | 1) => {
    const sim = simRef.current;
    if (sim.outcome !== 'PLAYING' || sim.phase !== 'RUN') return;
    const next = Math.max(0, Math.min(2, sim.activeLane + delta)) as LaneIndex;
    if (next !== sim.activeLane) {
      sim.activeLane = next;
      sim.ballLane = next;
      Som.click();
    }
  }, []);

  // Quick aerial pass to an Ember Spirit ally (Q/E or direct click/tap on lane)
  const passToLane = useCallback(
    (targetLane: LaneIndex) => {
      const sim = simRef.current;
      if (sim.outcome !== 'PLAYING' || sim.phase !== 'RUN') return;
      if (targetLane === sim.activeLane) {
        // Already on this lane: trigger quick forward sprint & feint pulse
        if (sim.feintTimer <= 0) {
          sim.feintTimer = 0.45;
          sim.sprintTimer = 0.35;
          Som.rugbyFeint();
        }
        return;
      }

      sim.passFromX = sim.luckyX;
      sim.passToX = LANE_CENTERS[targetLane];
      sim.passTimer = sim.passDuration;
      sim.activeLane = targetLane;
      sim.ballLane = targetLane;
      sim.passesMade += 1;
      Som.rugbyPass();
      triggerHaptic(10, reducedMotionRef.current);

      spawnBurst(
        sim.passToX,
        LUCKY_Y - 6,
        10,
        ['#ffb703', '#fb923c', '#ffffff'],
        45,
        140,
        'spark'
      );
    },
    [spawnBurst]
  );

  // Acrobatic Feint (Space)
  const triggerFeint = useCallback(() => {
    const sim = simRef.current;
    if (sim.outcome !== 'PLAYING' || sim.phase !== 'RUN') return;
    if (sim.feintTimer <= 0.05) {
      sim.feintTimer = 0.52;
      sim.sprintTimer = 0.42;
      Som.rugbyFeint();
      triggerHaptic(16, reducedMotionRef.current);
      spawnBurst(
        sim.luckyX,
        LUCKY_Y,
        12,
        ['#38bdf8', '#ffb703', '#ffffff'],
        50,
        150,
        'spark'
      );
    }
  }, [spawnBurst]);

  // Keyboard Listeners
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        Som.click();
        onClose();
        return;
      }

      const sim = simRef.current;
      if (sim.outcome !== 'PLAYING') return;

      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        moveLane(-1);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        moveLane(1);
      } else if (e.key === 'q' || e.key === 'Q') {
        e.preventDefault();
        const leftTarget = Math.max(0, sim.activeLane - 1) as LaneIndex;
        passToLane(leftTarget);
      } else if (e.key === 'e' || e.key === 'E') {
        e.preventDefault();
        const rightTarget = Math.min(2, sim.activeLane + 1) as LaneIndex;
        passToLane(rightTarget);
      } else if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        triggerFeint();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [moveLane, onClose, passToLane, triggerFeint]);

  // Direct Canvas Pointer/Tap + Swipe Gestures on Tactical Lane
  const canvasGestureRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    swiped: boolean;
  } | null>(null);

  const handleCanvasPointerDown = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    const sim = simRef.current;
    if (sim.outcome !== 'PLAYING' || sim.phase !== 'RUN') return;
    canvasGestureRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      swiped: false,
    };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic capture failure
    }
  }, []);

  const handleCanvasPointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const g = canvasGestureRef.current;
      if (!g || g.pointerId !== e.pointerId || g.swiped) return;
      const dx = e.clientX - g.startX;
      const dy = e.clientY - g.startY;
      if (Math.abs(dx) >= 28 && Math.abs(dx) >= Math.abs(dy)) {
        g.swiped = true;
        const delta = dx < 0 ? -1 : 1;
        const target = Math.max(0, Math.min(2, simRef.current.activeLane + delta)) as LaneIndex;
        passToLane(target);
      } else if (dy <= -32 && Math.abs(dy) > Math.abs(dx)) {
        g.swiped = true;
        triggerFeint();
      }
    },
    [passToLane, triggerFeint]
  );

  const handleCanvasPointerUp = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const g = canvasGestureRef.current;
      if (!g || g.pointerId !== e.pointerId) return;
      const wasSwiped = g.swiped;
      canvasGestureRef.current = null;
      if (wasSwiped) return;

      const sim = simRef.current;
      if (sim.outcome !== 'PLAYING' || sim.phase !== 'RUN') return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const scale = Math.min(rect.width / LOGICAL_W, rect.height / LOGICAL_H);
      const renderedW = LOGICAL_W * scale;
      const offsetX = (rect.width - renderedW) / 2;
      const lx = (e.clientX - rect.left - offsetX) / scale;

      if (lx < PITCH_LEFT - 20 || lx > PITCH_RIGHT + 20) return;

      let bestLane: LaneIndex = 1;
      let bestDist = Infinity;
      ([0, 1, 2] as LaneIndex[]).forEach((ln) => {
        const d = Math.abs(lx - LANE_CENTERS[ln]);
        if (d < bestDist) {
          bestDist = d;
          bestLane = ln;
        }
      });

      passToLane(bestLane);
    },
    [passToLane]
  );

  const handleCanvasPointerCancel = useCallback(() => {
    canvasGestureRef.current = null;
  }, []);

  // Main 60 FPS Simulation & 16-bit Pixel Renderer
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const sim = simRef.current;
      sim.elapsed += dt;

      // Update Particles
      for (let i = sim.particles.length - 1; i >= 0; i--) {
        const pt = sim.particles[i];
        pt.life += dt;
        if (pt.life >= pt.maxLife) {
          sim.particles.splice(i, 1);
          continue;
        }
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        if (pt.kind === 'confetti' || pt.kind === 'shard') {
          pt.vy += 260 * dt;
        }
        if (pt.rot !== undefined && pt.vRot !== undefined) {
          pt.rot += pt.vRot * dt;
        }
      }

      // Update Floating Texts
      for (let i = sim.floatingTexts.length - 1; i >= 0; i--) {
        const ft = sim.floatingTexts[i];
        ft.life += dt;
        ft.y -= 28 * dt;
        if (ft.life >= ft.maxLife) {
          sim.floatingTexts.splice(i, 1);
        }
      }

      if (sim.shakeTimer > 0) sim.shakeTimer = Math.max(0, sim.shakeTimer - dt);
      if (sim.invulnTimer > 0) sim.invulnTimer = Math.max(0, sim.invulnTimer - dt);
      if (sim.feintTimer > 0) sim.feintTimer = Math.max(0, sim.feintTimer - dt);
      if (sim.sprintTimer > 0) sim.sprintTimer = Math.max(0, sim.sprintTimer - dt);
      if (sim.passTimer > 0) sim.passTimer = Math.max(0, sim.passTimer - dt);

      // Smoothly interpolate Lucky's X position
      const targetX = LANE_CENTERS[sim.activeLane];
      sim.luckyX += (targetX - sim.luckyX) * Math.min(1, dt * 18);

      if (sim.outcome === 'PLAYING') {
        const baseRunSpeed = sim.tries === 0 ? 135 : sim.tries === 1 ? 155 : 172;
        const speedMult =
          sim.phase === 'TRY_CELEBRATION'
            ? 1.95
            : sim.sprintTimer > 0
            ? 1.85
            : 1 + (sim.turbo / 100) * 0.25;

        sim.scrollY += baseRunSpeed * speedMult * dt;

        // Rhythmic footstep crunch on volcanic ash
        sim.stepTimer += dt * speedMult;
        if (sim.stepTimer >= 0.26) {
          sim.stepTimer = 0;
          if (sim.phase === 'RUN') {
            Som.rugbyAshStep();
          }
        }

        if (sim.phase === 'RUN') {
          // Advance defensive wave
          const baseWaveSpeed = sim.tries === 0 ? 64 : sim.tries === 1 ? 72 : 78;
          const waveSpeed =
            sim.swapState === 'SWAPPING'
              ? baseWaveSpeed * 0.45
              : sim.sprintTimer > 0
              ? baseWaveSpeed * 2.25
              : baseWaveSpeed;
          sim.waveY += waveSpeed * dt;

          // Try 2: Aka-Oni & Ao-Oni Double Charge & Lane Swap
          if (sim.swapState === 'PENDING' && sim.waveY >= 104) {
            sim.swapState = 'WARNING';
            sim.swapTimer = 0.85;
            setSwapWarning(true);
            showTransientBanner('CARGA DUPLA DOS IRMÃOS ONI! Fique atento à troca de corredor!', 1800);
          } else if (sim.swapState === 'WARNING') {
            sim.swapTimer -= dt;
            if (sim.swapTimer <= 0) {
              sim.swapState = 'SWAPPING';
              sim.swapTimer = 0.45;
              sim.swapStartXA = LANE_CENTERS[sim.swapLaneA];
              sim.swapStartXB = LANE_CENTERS[sim.swapLaneB];
              setSwapWarning(false);
              Som.rugbyFeint();
            }
          } else if (sim.swapState === 'SWAPPING') {
            sim.swapTimer -= dt;
            const prog = Math.min(1, 1 - sim.swapTimer / 0.45);
            const ease = prog * prog * (3 - 2 * prog);
            const blockerA = sim.blockers.find((b) => b.lane === sim.swapLaneA);
            const blockerB = sim.blockers.find((b) => b.lane === sim.swapLaneB);
            if (blockerA && blockerB) {
              blockerA.x = sim.swapStartXA + (sim.swapStartXB - sim.swapStartXA) * ease;
              blockerB.x = sim.swapStartXB + (sim.swapStartXA - sim.swapStartXB) * ease;
            }
            if (sim.swapTimer <= 0) {
              if (blockerA && blockerB) {
                const tmpLane = blockerA.lane;
                blockerA.lane = blockerB.lane;
                blockerB.lane = tmpLane;
                blockerA.x = LANE_CENTERS[blockerA.lane];
                blockerB.x = LANE_CENTERS[blockerB.lane];
              }
              sim.swapState = 'DONE';
            }
          }

          // Contact check with defensive line
          if (sim.waveY >= CONTACT_Y) {
            const hitBlocker =
              sim.blockers.find((b) => b.lane === sim.activeLane) ?? sim.blockers[1];

            if (hitBlocker.isCorrect) {
              // Breakthrough!
              hitBlocker.shattered = true;
              const didFeint = sim.feintTimer > 0;
              sim.streak += 1;
              setStreak(sim.streak);
              if (didFeint) {
                sim.feintsLanded += 1;
              }
              const turboGain = didFeint ? 35 : 25;
              sim.turbo = Math.min(100, sim.turbo + turboGain);
              setTurbo(sim.turbo);

              Som.rugbyShieldBreak(sim.streak);
              onFractionSolved?.();

              spawnBurst(
                hitBlocker.x,
                CONTACT_Y,
                22,
                ['#ffb703', '#fde047', '#fb923c', '#38bdf8'],
                70,
                220,
                'shard'
              );
              sim.floatingTexts.push({
                x: hitBlocker.x,
                y: CONTACT_Y - 26,
                text: didFeint ? 'FINTA PERFEITA! +TURBO' : 'ESCUDO QUEBRADO!',
                color: didFeint ? '#38bdf8' : '#fde047',
                life: 0,
                maxLife: 1.0,
              });

              if (sim.wave < WAVES_PER_TRY) {
                loadWaveChallenge(sim.tries + 1, sim.wave + 1);
              } else {
                // All 3 lines broken -> Score Try!
                const isMeteor = sim.tries === 2 && sim.streak >= WAVES_PER_TRY;
                sim.phase = 'TRY_CELEBRATION';
                sim.isMeteorCelebration = isMeteor;
                sim.celebrationDuration = isMeteor ? 2.25 : 1.7;
                sim.celebrationTimer = sim.celebrationDuration;
                if (isMeteor) {
                  sim.meteorTry = true;
                  sim.turbo = 100;
                  setTurbo(100);
                }

                sim.tries += 1;
                setTries(sim.tries);
                Som.rugbyTryExplosion(isMeteor);

                if (isMeteor) {
                  showTransientBanner(
                    'SUPER TRY METEORO! Lucky salta em chamas azuis sobre os Irmãos Oni!',
                    2300
                  );
                } else {
                  showTransientBanner(
                    `ENSAIO ${sim.tries}/3 MARCADO! Bola nos postes dourados!`,
                    1800
                  );
                }

                spawnBurst(
                  LOGICAL_W / 2,
                  180,
                  isMeteor ? 48 : 30,
                  isMeteor
                    ? ['#38bdf8', '#7dd3fc', '#ffffff', '#ffb703']
                    : ['#ffb703', '#ef4444', '#fde047', '#ffffff'],
                  80,
                  260,
                  isMeteor ? 'blue_flame' : 'ember'
                );
              }
            } else {
              // Impenetrable Wall Tackle!
              Som.rugbyTackle();
              sim.shields = Math.max(0, sim.shields - 1);
              setShields(sim.shields);
              sim.streak = 0;
              setStreak(0);
              sim.turbo = Math.max(0, sim.turbo - 20);
              setTurbo(sim.turbo);
              sim.shakeTimer = 0.36;
              sim.invulnTimer = 1.1;

              spawnBurst(
                hitBlocker.x,
                CONTACT_Y,
                20,
                ['#ef4444', '#f97316', '#57534e'],
                65,
                200,
                'ember'
              );
              sim.floatingTexts.push({
                x: hitBlocker.x,
                y: CONTACT_Y - 26,
                text: 'PLACAGEM ONI! -1 ESCUDO',
                color: '#f87171',
                life: 0,
                maxLife: 1.1,
              });

              if (sim.shields <= 0) {
                triggerDefeat();
              } else {
                const pushedBackWave = Math.max(1, sim.wave - 1);
                loadWaveChallenge(sim.tries + 1, pushedBackWave);
                showTransientBanner(
                  `Muro Oni impenetrável! Recuou para a linha ${pushedBackWave}/3.`,
                  1800
                );
              }
            }
          }
        } else if (sim.phase === 'TRY_CELEBRATION') {
          sim.celebrationTimer -= dt;
          if (sim.isMeteorCelebration) {
            // Spawn blue flame trail while soaring over Oni Brothers
            spawnBurst(
              sim.luckyX + (Math.random() - 0.5) * 14,
              LUCKY_Y - 60 * Math.sin((1 - sim.celebrationTimer / sim.celebrationDuration) * Math.PI),
              2,
              ['#38bdf8', '#7dd3fc', '#ffffff'],
              20,
              65,
              'blue_flame'
            );
          }

          if (sim.celebrationTimer <= 0) {
            if (sim.tries >= TOTAL_TRIES) {
              completeVictory();
            } else {
              sim.phase = 'RUN';
              sim.streak = 0;
              setStreak(0);
              Som.rugbyWhistle();
              loadWaveChallenge(sim.tries + 1, 1);
              showTransientBanner(
                sim.tries === 1
                  ? 'Ensaio 2/3: Multiplicação de Frações! Atenção à Carga Dupla Oni!'
                  : 'Ensaio Final 3/3: Divisão de Frações! 3 acertos = Super Try Meteoro!',
                2400
              );
            }
          }
        }
      }

      // ================== RENDER 16-BIT PIXEL ART CANVAS ==================
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (ctx) {
        ctx.imageSmoothingEnabled = false;
        ctx.save();

        // Screen shake on heavy tackle
        if (sim.shakeTimer > 0 && !reducedMotionRef.current) {
          const mag = 5.5 * (sim.shakeTimer / 0.36);
          ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
        }

        // 1. Crowded Stadium Stands (Left & Right)
        ctx.fillStyle = '#1b1113';
        ctx.fillRect(0, 0, STANDS_W, LOGICAL_H);
        ctx.fillRect(LOGICAL_W - STANDS_W, 0, STANDS_W, LOGICAL_H);

        // Wooden/Basalt Tiered Bleachers
        for (let row = 0; row < 12; row++) {
          const ry = row * 40;
          ctx.fillStyle = row % 2 === 0 ? '#2b1b1e' : '#241619';
          ctx.fillRect(0, ry, STANDS_W - 4, 38);
          ctx.fillRect(LOGICAL_W - STANDS_W + 4, ry, STANDS_W - 4, 38);

          // Animated Cheering Onis & Kitsunes in Stands
          for (let col = 0; col < 3; col++) {
            const bob = Math.round(Math.sin(sim.elapsed * 5 + row + col * 1.7) * 2);
            const isKitsune = (row + col) % 3 === 0;
            const isBlueOni = (row + col) % 3 === 1;

            const drawSpectator = (sx: number, sy: number) => {
              // Torso
              ctx.fillStyle = isKitsune ? '#ea580c' : isBlueOni ? '#2563eb' : '#b91c1c';
              ctx.fillRect(sx, sy + 6, 12, 10);
              // Head
              ctx.fillStyle = isKitsune ? '#fff7ed' : isBlueOni ? '#3b82f6' : '#ef4444';
              ctx.fillRect(sx + 1, sy, 10, 7);
              // Ears / Horns
              ctx.fillStyle = isKitsune ? '#f97316' : '#fef3c7';
              ctx.fillRect(sx + 1, sy - 3, 3, 3);
              ctx.fillRect(sx + 8, sy - 3, 3, 3);
              // Cheering arm / mini flag
              ctx.fillStyle = '#ffb703';
              ctx.fillRect(sx + 11, sy + 1 - Math.abs(bob), 2, 6);
            };

            drawSpectator(8 + col * 20, ry + 14 + bob);
            drawSpectator(LOGICAL_W - STANDS_W + 10 + col * 20, ry + 14 - bob);
          }
        }

        // 2. Flanking Magma Rivers
        const drawMagmaRiver = (rx: number) => {
          ctx.fillStyle = '#7f1d1d';
          ctx.fillRect(rx, 0, MAGMA_W, LOGICAL_H);
          const flowOffset = (sim.scrollY * 0.45) % 48;
          for (let y = -48; y < LOGICAL_H + 48; y += 24) {
            const yy = Math.floor(y + flowOffset);
            ctx.fillStyle = '#dc2626';
            ctx.fillRect(rx + 4, yy, MAGMA_W - 8, 16);
            ctx.fillStyle = '#f97316';
            ctx.fillRect(rx + 10, yy + 4, MAGMA_W - 20, 8);
            ctx.fillStyle = '#ffb703';
            ctx.fillRect(rx + 16 + ((y / 24) % 2) * 8, yy + 6, 8, 4);
          }
        };
        drawMagmaRiver(STANDS_W);
        drawMagmaRiver(LOGICAL_W - STANDS_W - MAGMA_W);

        // Basalt Touchline Borders
        ctx.fillStyle = '#1f1416';
        ctx.fillRect(PITCH_LEFT - TOUCHLINE_W, 0, TOUCHLINE_W, LOGICAL_H);
        ctx.fillRect(PITCH_RIGHT, 0, TOUCHLINE_W, LOGICAL_H);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(PITCH_LEFT - 4, 0, 4, LOGICAL_H);
        ctx.fillRect(PITCH_RIGHT, 0, 4, LOGICAL_H);

        // 3. Vertically Scrolling Volcanic Ash Rugby Pitch (#3d2c2e and #523a3c)
        const stripeH = 60;
        const offset = Math.floor(sim.scrollY) % (stripeH * 2);
        for (let sy = -stripeH * 2; sy < LOGICAL_H + stripeH * 2; sy += stripeH) {
          const bandIdx = Math.round((sy + stripeH * 2) / stripeH);
          ctx.fillStyle = bandIdx % 2 === 0 ? '#3d2c2e' : '#523a3c';
          ctx.fillRect(PITCH_LEFT, sy + offset, PITCH_W, stripeH);
        }

        // Subtle Tactical Lane Dividers
        ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
        for (let y = (Math.floor(sim.scrollY) % 32) - 32; y < LOGICAL_H; y += 32) {
          ctx.fillRect(311, y, 2, 16);
          ctx.fillRect(488, y, 2, 16);
        }

        // Crisp White Yard Lines + Yard Numbers
        const yardGap = 120;
        const yardOff = Math.floor(sim.scrollY) % yardGap;
        ctx.font = 'bold 11px monospace';
        ctx.textAlign = 'center';
        for (let yy = -yardGap; yy < LOGICAL_H + yardGap; yy += yardGap) {
          const lineY = yy + yardOff;
          ctx.fillStyle = 'rgba(248, 250, 252, 0.72)';
          ctx.fillRect(PITCH_LEFT, lineY, PITCH_W, 3);
          const distMark = ((Math.floor(sim.scrollY / yardGap) + 3 - Math.floor(yy / yardGap)) % 4 + 1) * 10;
          ctx.fillStyle = 'rgba(248, 250, 252, 0.45)';
          ctx.fillText(`${distMark}`, PITCH_LEFT + 22, lineY - 5);
          ctx.fillText(`${distMark}`, PITCH_RIGHT - 22, lineY - 5);
        }

        // 4. Try Zone & Golden H-Posts (approaching or visible during celebration)
        const tryZoneReveal =
          sim.phase === 'TRY_CELEBRATION'
            ? 1
            : sim.wave === WAVES_PER_TRY
            ? Math.max(0, Math.min(1, (sim.waveY + 20) / CONTACT_Y))
            : 0;

        if (tryZoneReveal > 0.02) {
          const goalLineY =
            sim.phase === 'TRY_CELEBRATION' ? 146 : Math.round(-60 + tryZoneReveal * 155);
          // End-zone crimson-ash band
          ctx.fillStyle = 'rgba(185, 28, 28, 0.35)';
          ctx.fillRect(PITCH_LEFT, 0, PITCH_W, Math.max(0, goalLineY));
          // Crisp Try Line
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(PITCH_LEFT, goalLineY, PITCH_W, 5);

          ctx.font = 'bold 14px monospace';
          ctx.fillStyle = '#fde047';
          ctx.fillText('TRY ZONE', LOGICAL_W / 2, Math.max(18, goalLineY - 10));

          // Golden H-Posts (Postes de Ensaio Dourados)
          const postLeftX = 338;
          const postRightX = 462;
          const crossbarY = goalLineY - 46;
          // Shadow
          ctx.fillStyle = 'rgba(0,0,0,0.45)';
          ctx.fillRect(postLeftX - 4, goalLineY - 4, 14, 8);
          ctx.fillRect(postRightX - 4, goalLineY - 4, 14, 8);
          // Posts
          ctx.fillStyle = '#b45309';
          ctx.fillRect(postLeftX - 1, crossbarY - 48, 8, 94);
          ctx.fillRect(postRightX - 1, crossbarY - 48, 8, 94);
          ctx.fillStyle = '#ffb703';
          ctx.fillRect(postLeftX, crossbarY - 46, 6, 90);
          ctx.fillRect(postRightX, crossbarY - 46, 6, 90);
          // Crossbar
          ctx.fillStyle = '#b45309';
          ctx.fillRect(postLeftX, crossbarY - 1, postRightX - postLeftX + 6, 7);
          ctx.fillStyle = '#fde047';
          ctx.fillRect(postLeftX, crossbarY, postRightX - postLeftX + 6, 5);
          // Decorative Oni Horn Caps on H-posts
          ctx.fillStyle = '#fef3c7';
          ctx.fillRect(postLeftX, crossbarY - 52, 6, 6);
          ctx.fillRect(postRightX, crossbarY - 52, 6, 6);
        }

        // 5. Try 2 Turf Arrow Warnings before Oni Swap
        if (sim.phase === 'RUN' && sim.swapState === 'WARNING') {
          const xA = LANE_CENTERS[sim.swapLaneA];
          const xB = LANE_CENTERS[sim.swapLaneB];
          const minX = Math.min(xA, xB);
          const maxX = Math.max(xA, xB);
          const arrowY = Math.max(120, Math.min(280, sim.waveY + 46));
          const pulse = 0.6 + 0.4 * Math.sin(sim.elapsed * 16);

          ctx.save();
          ctx.globalAlpha = pulse;
          ctx.fillStyle = '#ffb703';
          ctx.fillRect(minX + 16, arrowY - 3, maxX - minX - 32, 6);
          // Arrow heads
          ctx.beginPath();
          ctx.moveTo(minX + 4, arrowY);
          ctx.lineTo(minX + 20, arrowY - 10);
          ctx.lineTo(minX + 20, arrowY + 10);
          ctx.closePath();
          ctx.fill();

          ctx.beginPath();
          ctx.moveTo(maxX - 4, arrowY);
          ctx.lineTo(maxX - 20, arrowY - 10);
          ctx.lineTo(maxX - 20, arrowY + 10);
          ctx.closePath();
          ctx.fill();

          ctx.font = 'bold 11px monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#fde047';
          ctx.fillText('TROCA ONI!', (minX + maxX) / 2, arrowY - 14);
          ctx.restore();
        }

        // 6. Draw Oni Blockers & Fraction Shields
        const drawBlocker = (b: ActiveBlocker, yPos: number) => {
          if (b.shattered) return;
          ctx.save();
          ctx.translate(Math.round(b.x), Math.round(yPos));

          const isAka = b.role === 'AKA_ONI';
          const isAo = b.role === 'AO_ONI';
          const skin = isAka ? '#dc2626' : isAo ? '#2563eb' : '#7f1d1d';
          const skinShade = isAka ? '#991b1b' : isAo ? '#1d4ed8' : '#450a0a';

          // Contact Shadow
          ctx.fillStyle = 'rgba(0,0,0,0.48)';
          ctx.fillRect(-26, 20, 52, 8);

          // Legs & Tiger-skin loincloth
          ctx.fillStyle = skinShade;
          ctx.fillRect(-14, 10, 8, 13);
          ctx.fillRect(6, 10, 8, 13);
          ctx.fillStyle = '#f59e0b';
          ctx.fillRect(-15, 4, 30, 8);

          // Muscular Torso + Iron Shoulder Pads
          ctx.fillStyle = skin;
          ctx.fillRect(-18, -18, 36, 24);
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(-26, -20, 12, 12); // Left iron pad
          ctx.fillRect(14, -20, 12, 12); // Right iron pad
          ctx.fillStyle = '#ffb703';
          ctx.fillRect(-24, -18, 4, 4);
          ctx.fillRect(20, -18, 4, 4);

          // Kanabō Club held over shoulder
          ctx.fillStyle = '#334155';
          ctx.fillRect(20, -34, 6, 22);
          ctx.fillStyle = '#cbd5e1';
          ctx.fillRect(19, -31, 2, 3);
          ctx.fillRect(25, -26, 2, 3);

          // Head & Horns (Aka-Oni = 1 central horn, Ao-Oni = 2 horns)
          ctx.fillStyle = skin;
          ctx.fillRect(-12, -36, 24, 18);
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(-12, -38, 24, 5);
          ctx.fillStyle = '#fef3c7';
          if (isAka) {
            ctx.fillRect(-3, -47, 6, 10);
          } else {
            ctx.fillRect(-10, -46, 5, 9);
            ctx.fillRect(5, -46, 5, 9);
          }
          // Glowing yellow eyes
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(-8, -31, 5, 4);
          ctx.fillRect(3, -31, 5, 4);

          // Shield Held in Front (Weakened/Cracked vs Impenetrable)
          const shW = 78;
          const shH = 44;
          const shX = -shW / 2;
          const shY = -12;

          ctx.fillStyle = '#0f172a';
          ctx.fillRect(shX - 2, shY - 2, shW + 4, shH + 4);

          if (b.isCorrect) {
            // Weakened cracked shield with glowing volcanic fissures
            ctx.fillStyle = '#451a03';
            ctx.fillRect(shX, shY, shW, shH);
            ctx.fillStyle = '#78350f';
            ctx.fillRect(shX + 3, shY + 3, shW - 6, shH - 6);

            // Glowing crack lines
            const glowPulse = 0.65 + 0.35 * Math.sin(sim.elapsed * 8);
            ctx.strokeStyle = `rgba(255, 183, 3, ${glowPulse.toFixed(2)})`;
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(shX + 8, shY + 4);
            ctx.lineTo(shX + 20, shY + 18);
            ctx.lineTo(shX + 14, shY + 32);
            ctx.moveTo(shX + shW - 10, shY + 6);
            ctx.lineTo(shX + shW - 22, shY + 22);
            ctx.lineTo(shX + shW - 14, shY + 38);
            ctx.stroke();

            ctx.strokeStyle = '#ffb703';
            ctx.lineWidth = 2;
            ctx.strokeRect(shX, shY, shW, shH);
          } else {
            // Impenetrable solid dark basalt iron shield
            ctx.fillStyle = '#334155';
            ctx.fillRect(shX, shY, shW, shH);
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(shX + 4, shY + 4, shW - 8, shH - 8);
            // Iron rivets
            ctx.fillStyle = '#94a3b8';
            ctx.fillRect(shX + 5, shY + 5, 3, 3);
            ctx.fillRect(shX + shW - 8, shY + 5, 3, 3);
            ctx.fillRect(shX + 5, shY + shH - 8, 3, 3);
            ctx.fillRect(shX + shW - 8, shY + shH - 8, 3, 3);
          }

          // Crisp Fraction Label on Shield
          ctx.font = 'bold 21px monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#090d16';
          ctx.fillText(b.label, 2, shY + shH / 2 + 2);
          ctx.fillStyle = b.isCorrect ? '#fef08a' : '#f8fafc';
          ctx.fillText(b.label, 0, shY + shH / 2);

          ctx.restore();
        };

        if (sim.phase === 'RUN') {
          for (const b of sim.blockers) {
            drawBlocker(b, sim.waveY);
          }
        } else if (sim.phase === 'TRY_CELEBRATION' && sim.isMeteorCelebration) {
          // Draw stunned Aka-Oni & Ao-Oni watching Lucky soar overhead!
          drawBlocker(
            { lane: 0, x: 330, label: 'AKA', isCorrect: false, role: 'AKA_ONI', shattered: true },
            268
          );
          // Manually paint small stunned Oni Brothers below Lucky's leap
          const drawStunnedOni = (ox: number, oy: number, color: string, oneHorn: boolean) => {
            ctx.fillStyle = color;
            ctx.fillRect(ox - 16, oy - 16, 32, 26);
            ctx.fillRect(ox - 11, oy - 32, 22, 16);
            ctx.fillStyle = '#fef3c7';
            if (oneHorn) {
              ctx.fillRect(ox - 2, oy - 40, 4, 8);
            } else {
              ctx.fillRect(ox - 9, oy - 39, 4, 7);
              ctx.fillRect(ox + 5, oy - 39, 4, 7);
            }
            ctx.fillStyle = '#fef08a';
            ctx.fillRect(ox - 7, oy - 27, 4, 4);
            ctx.fillRect(ox + 3, oy - 27, 4, 4);
          };
          drawStunnedOni(356, 260, '#dc2626', true);
          drawStunnedOni(444, 260, '#2563eb', false);
        }

        // 7. Draw 2 Wing Ember Spirit Allies (Espíritos de Brasa nas alas)
        const otherLanes = ([0, 1, 2] as LaneIndex[]).filter((ln) => ln !== sim.activeLane);
        otherLanes.forEach((allyLane, idx) => {
          const ax = LANE_CENTERS[allyLane];
          const ay = LUCKY_Y + 14 + Math.round(Math.sin(sim.elapsed * 12 + idx * 2) * 3);

          // Flame aura
          ctx.fillStyle = 'rgba(249, 115, 22, 0.35)';
          ctx.fillRect(ax - 16, ay - 16, 32, 32);
          // Ember Spirit pixel body
          ctx.fillStyle = '#ea580c';
          ctx.fillRect(ax - 10, ay - 8, 20, 18);
          ctx.fillStyle = '#fb923c';
          ctx.fillRect(ax - 8, ay - 12, 16, 16);
          ctx.fillStyle = '#fde047';
          ctx.fillRect(ax - 5, ay - 18, 10, 8);
          // Cute headband & eyes
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(ax - 8, ay - 6, 16, 3);
          ctx.fillStyle = '#18181b';
          ctx.fillRect(ax - 5, ay - 2, 3, 3);
          ctx.fillRect(ax + 2, ay - 2, 3, 3);
        });

        // 8. Draw Lucky (with Feint Spin / Super Try Meteoro Leap / Rugby Ball)
        const invulnFlash = sim.invulnTimer > 0 && Math.floor(sim.invulnTimer * 18) % 2 === 0;
        if (!invulnFlash) {
          let drawLuckyY = LUCKY_Y;
          let luckyScale = 1;
          let luckyRot = 0;

          if (sim.phase === 'TRY_CELEBRATION') {
            const p = 1 - sim.celebrationTimer / sim.celebrationDuration;
            drawLuckyY = LUCKY_Y - p * 238;
            if (sim.isMeteorCelebration) {
              const arc = Math.sin(p * Math.PI);
              luckyScale = 1 + arc * 0.65;
              luckyRot = p * Math.PI * 2;
            }
          } else if (sim.feintTimer > 0) {
            const fp = 1 - sim.feintTimer / 0.52;
            drawLuckyY -= Math.sin(fp * Math.PI) * 18;
            luckyRot = fp * Math.PI * 2;
          }

          ctx.save();
          ctx.translate(Math.round(sim.luckyX), Math.round(drawLuckyY));
          if (luckyRot !== 0) ctx.rotate(luckyRot);
          ctx.scale(luckyScale, luckyScale);

          // Blue Flame / Golden Aura if Turbo or Meteor Try
          if (sim.isMeteorCelebration || sim.turbo >= 85) {
            ctx.fillStyle = sim.isMeteorCelebration
              ? 'rgba(56, 189, 248, 0.45)'
              : 'rgba(255, 183, 3, 0.35)';
            ctx.beginPath();
            ctx.arc(0, 0, 26, 0, Math.PI * 2);
            ctx.fill();
          }

          // Contact Shadow (when on ground)
          if (sim.phase === 'RUN') {
            ctx.fillStyle = 'rgba(0,0,0,0.45)';
            ctx.fillRect(-15, 18, 30, 6);
          }

          const legSwing = Math.sin(sim.elapsed * 22) * 4;
          // Calico tail
          ctx.fillStyle = '#ea580c';
          ctx.fillRect(8, 6 + Math.round(legSwing * 0.4), 7, 10);
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(10, 12 + Math.round(legSwing * 0.4), 5, 5);

          // Running Paws
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(-10, 10 + Math.round(legSwing), 6, 9);
          ctx.fillRect(4, 10 - Math.round(legSwing), 6, 9);

          // Red Ninja Tunic & Body
          ctx.fillStyle = '#dc2626';
          ctx.fillRect(-12, -8, 24, 20);
          ctx.fillStyle = '#ffb703';
          ctx.fillRect(-12, 4, 24, 3);

          // Calico Head + Ears + Red Hachimaki
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(-11, -24, 22, 18);
          // Calico patches
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(-11, -24, 8, 8);
          ctx.fillStyle = '#ea580c';
          ctx.fillRect(3, -24, 8, 8);
          // Pointed Cat Ears
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(-12, -31, 6, 7);
          ctx.fillStyle = '#ea580c';
          ctx.fillRect(6, -31, 6, 7);
          // Crimson Hachimaki Headband & Fluttering Tails
          ctx.fillStyle = '#dc2626';
          ctx.fillRect(-12, -20, 24, 5);
          ctx.fillRect(-19, -19, 7, 3);
          // Determined Eyes
          ctx.fillStyle = '#064e3b';
          ctx.fillRect(-7, -14, 4, 4);
          ctx.fillRect(3, -14, 4, 4);

          // Rugby Ball tucked under arm (when not mid-pass)
          if (sim.passTimer <= 0) {
            ctx.fillStyle = '#78350f';
            ctx.fillRect(-17, -4, 10, 14);
            ctx.fillStyle = '#b45309';
            ctx.fillRect(-15, -2, 6, 10);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(-13, 1, 2, 4);
          }

          ctx.restore();
        }

        // 9. Animated Aerial Rugby Ball Pass Arc
        if (sim.passTimer > 0) {
          const pp = 1 - sim.passTimer / sim.passDuration;
          const bx = sim.passFromX + (sim.passToX - sim.passFromX) * pp;
          const by = LUCKY_Y - Math.sin(pp * Math.PI) * 48;
          ctx.save();
          ctx.translate(Math.round(bx), Math.round(by));
          ctx.rotate(pp * Math.PI * 3);
          ctx.fillStyle = '#78350f';
          ctx.fillRect(-8, -5, 16, 10);
          ctx.fillStyle = '#d97706';
          ctx.fillRect(-6, -3, 12, 6);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(-3, -1, 6, 2);
          ctx.restore();
        }

        // 10. Particles & Floating Callouts
        for (const pt of sim.particles) {
          const alpha = Math.max(0, 1 - pt.life / pt.maxLife);
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.translate(pt.x, pt.y);
          if (pt.rot) ctx.rotate(pt.rot);
          ctx.fillStyle = pt.color;
          ctx.fillRect(-pt.size / 2, -pt.size / 2, pt.size, pt.size);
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
  }, [completeVictory, loadWaveChallenge, onFractionSolved, showTransientBanner, spawnBurst, triggerDefeat]);

  const activeTryPhase = Math.min(3, tries + 1) as TryPhase;

  return (
    <div
      className="fixed inset-0 z-[80] bg-[#160b0d] text-amber-50 flex flex-col select-none overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label={`Rugby das Frações contra ${npc.nome}`}
    >
      {/* Top 16-bit Volcanic Rugby HUD */}
      <div className="shrink-0 bg-[#231215] border-b-4 border-[#7f1d1d] px-3 sm:px-5 py-2 flex flex-wrap items-center justify-between gap-2 shadow-lg">
        {/* Left: Tries Scoreboard + 3 Energy Shields + Fiery Turbo Gauge */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Placar de Ensaios */}
          <div className="bg-[#3b1c20] border-2 border-[#ffb703] rounded-lg px-2.5 py-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
              Ensaios · Linha {wave}/{WAVES_PER_TRY}
            </div>
            <div className="font-mono font-black text-sm sm:text-base text-white tabular-nums leading-tight flex items-center gap-1.5">
              <span>Tries: {tries}/{TOTAL_TRIES}</span>
              <span className="flex items-center gap-1 ml-1">
                {[0, 1, 2].map((idx) => (
                  <span
                    key={idx}
                    className={`w-2.5 h-2.5 rounded-full border ${
                      idx < tries
                        ? 'bg-[#ffb703] border-amber-200 shadow-[0_0_6px_#ffb703]'
                        : 'bg-[#1f1012] border-amber-800'
                    }`}
                  />
                ))}
              </span>
            </div>
          </div>

          {/* 3 Energy Shields */}
          <div
            className="bg-[#3b1c20] border-2 border-red-800 rounded-lg px-2.5 py-1 flex items-center gap-1.5"
            title={`Escudos de Energia: ${shields}/${MAX_SHIELDS}`}
          >
            <span className="hidden md:inline text-[10px] font-bold uppercase text-red-200 mr-0.5">
              Escudos
            </span>
            {[0, 1, 2].map((idx) => (
              <EnergyShieldIcon key={idx} active={idx < shields} />
            ))}
          </div>

          {/* Fiery Turbo Gauge */}
          <div className="hidden sm:flex flex-col justify-center bg-[#3b1c20] border-2 border-orange-700 rounded-lg px-2.5 py-1 min-w-[116px]">
            <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-orange-200">
              <span>Turbo Ígneo</span>
              <span className="tabular-nums text-amber-300">{turbo}%</span>
            </div>
            <div className="mt-1 h-2 w-full bg-[#1a0c0e] rounded-sm overflow-hidden border border-orange-900">
              <div
                className={`h-full transition-all duration-200 ${
                  turbo >= 85
                    ? 'bg-gradient-to-r from-[#38bdf8] via-[#ffb703] to-[#ffffff]'
                    : 'bg-gradient-to-r from-[#dc2626] via-[#f97316] to-[#ffb703]'
                }`}
                style={{ width: `${turbo}%` }}
              />
            </div>
          </div>
        </div>

        {/* Center: Quadro Tático Central */}
        <div className="flex-1 min-w-[215px] max-w-md mx-auto bg-gradient-to-b from-[#3d1c1e] to-[#210f11] border-2 border-[#ffb703] shadow-[0_0_16px_rgba(255,183,3,0.3)] rounded-xl px-3 py-1.5 text-center">
          <div className="flex items-center justify-center gap-2 text-[10px] font-extrabold uppercase tracking-wider text-[#fde047]">
            <span>{getTryTitle(activeTryPhase)}</span>
          </div>
          <div className="flex items-center justify-center gap-2 mt-0.5">
            <div className="text-base sm:text-lg font-black text-white leading-snug">
              <FractionMathText
                text={panelPrompt}
                size="sm"
                fractionClassName="text-[#fde047] font-black"
                highlightFractions={false}
              />
            </div>
            <button
              type="button"
              onClick={() => {
                Som.click();
                setShowHint((h) => !h);
              }}
              className="min-h-[36px] sm:min-h-[40px] px-2.5 py-1 rounded bg-amber-900/70 hover:bg-amber-800 border border-amber-500/70 text-[10px] font-bold text-amber-200 cursor-pointer"
              title="Mostrar/ocultar dica tática"
            >
              {showHint ? 'Ocultar' : 'Dica'}
            </button>
          </div>
          {showHint && (
            <div className="text-[11px] text-amber-200/95 mt-0.5 leading-tight">{panelHint}</div>
          )}
        </div>

        {/* Right: Exit */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              Som.click();
              onClose();
            }}
            className="min-h-[44px] min-w-[44px] px-3 py-1.5 rounded-lg bg-[#3b1c20] hover:bg-[#52282d] border border-red-800 text-amber-100 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <CloseCrossIcon size={13} />
            <span className="hidden sm:inline">Sair</span>
          </button>
        </div>
      </div>

      {/* Main Pitch Canvas Viewport */}
      <div className="relative flex-1 min-h-0 w-full flex items-center justify-center bg-[#160b0d] overflow-hidden">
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

        {/* Transient Tactical Banner */}
        <AnimatePresence>
          {bannerMsg && outcome === 'PLAYING' && (
            <motion.div
              key={bannerMsg}
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 bg-[#231215]/95 border-2 border-[#ffb703] text-amber-100 px-4 py-1.5 rounded-xl text-xs sm:text-sm font-bold shadow-xl text-center max-w-md"
            >
              {bannerMsg}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Try 2 Oni Double Swap Warning */}
        <AnimatePresence>
          {swapWarning && outcome === 'PLAYING' && (
            <motion.div
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 bg-red-950/95 border-2 border-[#ffb703] text-amber-100 px-4 py-1.5 rounded-xl text-xs sm:text-sm font-black shadow-2xl flex items-center gap-2"
            >
              <span>◄══►</span>
              <span>AKA-ONI & AO-ONI VÃO TROCAR DE CORREDOR!</span>
              <span>◄══►</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Touch & Mobile Action Buttons */}
        {outcome === 'PLAYING' && isTouch && (
          <div className="absolute bottom-3 inset-x-3 flex items-center justify-between gap-2 z-10 pointer-events-none">
            <div className="flex items-center gap-2 pointer-events-auto">
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  passToLane(Math.max(0, simRef.current.activeLane - 1) as LaneIndex);
                }}
                className="min-w-[82px] min-h-[50px] px-3 rounded-2xl bg-[#2b1417]/95 border-2 border-amber-400 text-amber-200 font-black text-xs shadow-xl active:scale-95 touch-none"
              >
                ◄ PASSE
              </button>
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  passToLane(Math.min(2, simRef.current.activeLane + 1) as LaneIndex);
                }}
                className="min-w-[82px] min-h-[50px] px-3 rounded-2xl bg-[#2b1417]/95 border-2 border-amber-400 text-amber-200 font-black text-xs shadow-xl active:scale-95 touch-none"
              >
                PASSE ►
              </button>
            </div>

            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                triggerFeint();
              }}
              className="pointer-events-auto min-h-[50px] min-w-[116px] px-4 py-2.5 rounded-2xl bg-[#ffb703] border-2 border-[#231215] text-[#231215] font-black text-sm tracking-wide shadow-xl active:scale-95 touch-none"
            >
              FINTA!
            </button>
          </div>
        )}

        {/* Defeat Modal on the Volcanic Pitch */}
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
                className="w-full max-w-md bg-[#f4e1c1] text-[#2b1a10] border-4 border-[#991b1b] rounded-2xl p-6 shadow-2xl text-center"
              >
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-red-100 border-2 border-red-700 text-red-800 mb-3">
                  <SportScrollIcon biome="LAVA" size={26} />
                </div>
                <h3 className="text-xl font-black tracking-tight text-[#1e120a]">
                  Os Irmãos Oni fecharam a linha!
                </h3>
                <p className="text-sm text-[#4a3222] mt-2 leading-relaxed">
                  Todos os escudos de energia de Lucky quebraram após {tries} de {TOTAL_TRIES} ensaios.
                  Leia o Quadro Tático e passe para o Espírito de Brasa do corredor certo!
                </p>
                <div className="mt-3 px-3 py-2 rounded-lg bg-[#ead2aa] border border-[#b48a5a] text-xs font-bold text-[#3d2514]">
                  Dica do cálculo: {panelHint}
                </div>
                <div className="mt-5 flex flex-col sm:flex-row items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={handleRestartMatch}
                    className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl bg-red-700 hover:bg-red-600 text-white font-extrabold text-sm flex items-center justify-center gap-2 border-2 border-red-950 shadow-md cursor-pointer"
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
                    className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl bg-[#d6be96] hover:bg-[#c8ac80] text-[#2b1a10] font-bold text-sm border-2 border-[#78512a] cursor-pointer"
                  >
                    Sair para o Campo de Lava
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Victory & 4th Sacred Scroll Ceremony */}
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
                className="w-full max-w-md bg-[#f4e1c1] text-[#2b1a10] border-4 border-[#ffb703] rounded-2xl p-6 shadow-[0_0_45px_rgba(255,183,3,0.45)] text-center"
              >
                <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[#7f1d1d] border-2 border-amber-400 text-amber-300 shadow-lg mb-3">
                  <SacredScrollIcon size={30} />
                </div>
                <div className="text-xs font-extrabold uppercase tracking-wider text-red-900">
                  {alreadyHadOniScroll
                    ? 'Vitória Lendária na Arena Vulcânica'
                    : '4º Pergaminho Sagrado Desbloqueado'}
                </div>
                <h3 className="text-2xl font-black text-[#1e120a] mt-1">
                  Pergaminho do Magma!
                </h3>
                <p className="text-sm text-[#4a3222] mt-2 leading-relaxed">
                  Aka-Oni e Ao-Oni soltam gargalhadas e erguem Lucky em celebração no estádio!
                  O quarto pedestal da Praça Central acendeu em chamas douradas.
                </p>

                <div className="mt-4 grid grid-cols-2 gap-2 text-xs font-bold">
                  <div className="bg-[#ead2aa] border border-[#b48a5a] rounded-lg py-2 px-3 flex items-center justify-center gap-1.5">
                    <TrophyChaliceIcon size={15} className="text-amber-700" />
                    <span className="tabular-nums">Tries: 3/3 · Escudos: {shields}</span>
                  </div>
                  <div className="bg-[#ead2aa] border border-[#b48a5a] rounded-lg py-2 px-3 flex items-center justify-center gap-1.5">
                    <SacredFlameIcon size={15} className="text-sky-700" />
                    <span className="tabular-nums">
                      {matchStats.meteorTry
                        ? 'Super Try Meteoro!'
                        : `Fintas: ${matchStats.feintsLanded}`}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    Som.click();
                    onVictory({ flawless: shields === MAX_SHIELDS });
                  }}
                  className="mt-5 w-full min-h-[48px] px-6 py-3 rounded-xl bg-red-700 hover:bg-red-600 text-white font-black text-sm sm:text-base border-2 border-red-950 shadow-lg cursor-pointer"
                >
                  {alreadyHadOniScroll
                    ? 'Voltar ao Estádio Vulcânico'
                    : 'Receber Pergaminho & Voltar ao Estádio'}
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom Controls Legend */}
      <div className="shrink-0 bg-[#231215] border-t border-[#7f1d1d] px-4 py-1.5 flex items-center justify-between text-[11px] text-amber-200/90">
        <span>
          {isTouch
            ? 'Toque direto no corredor desejado ou use ◄ PASSE / PASSE ► e FINTA!'
            : 'Corredor: A/D ou Setas · Passe Ala: Q/E ou Clique · Finta Acrobática: Espaço'}
        </span>
        <span className="hidden sm:inline text-amber-300 font-semibold">
          Escudo rachado = fração correta · 3 acertos no 3º Try = Super Try Meteoro!
        </span>
      </div>
    </div>
  );
};
