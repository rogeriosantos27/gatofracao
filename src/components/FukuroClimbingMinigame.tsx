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

export interface FukuroClimbingMinigameProps {
  npc: NPC;
  isTouch?: boolean;
  onVictory: (options?: { stayOnIsland?: boolean; flawless?: boolean }) => void;
  onFractionSolved?: () => void;
  onClose: () => void;
}

type ClimbZone = 1 | 2 | 3;
type MatchOutcome = 'PLAYING' | 'VICTORY' | 'DEFEAT';
type LaneIndex = 0 | 1 | 2;

interface CrystalOption {
  label: string;
  isCorrect: boolean;
}

interface ClimbChallengeSpec {
  id: string;
  zone: ClimbZone;
  prompt: string;
  subHint: string;
  options: [CrystalOption, CrystalOption, CrystalOption];
}

interface ActiveCrystalHold {
  lane: LaneIndex;
  x: number;
  label: string;
  isCorrect: boolean;
  status: 'IDLE' | 'SHATTERED' | 'GRABBED';
  flashTimer: number;
}

interface ClimbParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  kind: 'chalk' | 'ice' | 'spark' | 'gold' | 'confetti';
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

interface SnowFlake {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
}

const LOGICAL_W = 800;
const LOGICAL_H = 480;

const SUMMIT_METERS = 300;
const MAX_CARABINERS = 3;
const GAIN_METERS = 20;
const SUPER_BOOST_METERS = 40;
const SLIP_METERS = 15;
const PX_PER_METER = 6.2; // 20m = ~124px vertical scroll distance

// Climbing Wall Geometry
const CLIFF_LEFT_X = 148;
const CLIFF_RIGHT_X = 564;
const CLIFF_WIDTH = CLIFF_RIGHT_X - CLIFF_LEFT_X;
const LANE_CENTERS: readonly [number, number, number] = [222, 356, 490];
const LUCKY_GRIP_Y = 382;
const LEDGE_CRYSTAL_Y = 258; // ~124px above Lucky's grip

// Side Fukuro Track Geometry
const TRACK_LEFT_X = 594;
const TRACK_RIGHT_X = 766;
const TRACK_OWL_X = 688;

const ZONE_1_CHALLENGES: ClimbChallengeSpec[] = [
  {
    id: 'z1_1_2_plus_1_4',
    zone: 1,
    prompt: '1/2 + 1/4 = ?',
    subHint: 'Alinhe os denominadores: 2/4 + 1/4 = 3/4',
    options: [
      { label: '3/4', isCorrect: true },
      { label: '2/6', isCorrect: false },
      { label: '1/3', isCorrect: false },
    ],
  },
  {
    id: 'z1_1_3_plus_1_6',
    zone: 1,
    prompt: '1/3 + 1/6 = ?',
    subHint: 'Converta 1/3 em 2/6: 2/6 + 1/6 = 3/6 = 1/2',
    options: [
      { label: '1/2', isCorrect: true },
      { label: '2/9', isCorrect: false },
      { label: '2/3', isCorrect: false },
    ],
  },
  {
    id: 'z1_2_5_plus_1_10',
    zone: 1,
    prompt: '2/5 + 1/10 = ?',
    subHint: '2/5 = 4/10; somando 1/10 dá 5/10 = 1/2',
    options: [
      { label: '1/2', isCorrect: true },
      { label: '3/15', isCorrect: false },
      { label: '3/10', isCorrect: false },
    ],
  },
  {
    id: 'z1_1_2_plus_1_3',
    zone: 1,
    prompt: '1/2 + 1/3 = ?',
    subHint: 'Subdivida em sextos: 3/6 + 2/6 = 5/6',
    options: [
      { label: '5/6', isCorrect: true },
      { label: '2/5', isCorrect: false },
      { label: '3/5', isCorrect: false },
    ],
  },
  {
    id: 'z1_1_4_plus_1_8',
    zone: 1,
    prompt: '1/4 + 1/8 = ?',
    subHint: '1/4 = 2/8; somando 1/8 dá 3/8',
    options: [
      { label: '3/8', isCorrect: true },
      { label: '2/12', isCorrect: false },
      { label: '1/2', isCorrect: false },
    ],
  },
  {
    id: 'z1_3_4_plus_1_8',
    zone: 1,
    prompt: '3/4 + 1/8 = ?',
    subHint: '3/4 = 6/8; somando 1/8 dá 7/8',
    options: [
      { label: '7/8', isCorrect: true },
      { label: '4/12', isCorrect: false },
      { label: '5/8', isCorrect: false },
    ],
  },
  {
    id: 'z1_2_3_plus_1_6',
    zone: 1,
    prompt: '2/3 + 1/6 = ?',
    subHint: '2/3 = 4/6; 4/6 + 1/6 = 5/6',
    options: [
      { label: '5/6', isCorrect: true },
      { label: '3/9', isCorrect: false },
      { label: '3/6', isCorrect: false },
    ],
  },
];

const ZONE_2_CHALLENGES: ClimbChallengeSpec[] = [
  {
    id: 'z2_3_4_minus_1_2',
    zone: 2,
    prompt: '3/4 - 1/2 = ?',
    subHint: '1/2 = 2/4; logo 3/4 - 2/4 = 1/4',
    options: [
      { label: '1/4', isCorrect: true },
      { label: '2/2', isCorrect: false },
      { label: '1/2', isCorrect: false },
    ],
  },
  {
    id: 'z2_5_6_minus_1_3',
    zone: 2,
    prompt: '5/6 - 1/3 = ?',
    subHint: '1/3 = 2/6; logo 5/6 - 2/6 = 3/6 = 1/2',
    options: [
      { label: '1/2', isCorrect: true },
      { label: '4/3', isCorrect: false },
      { label: '1/6', isCorrect: false },
    ],
  },
  {
    id: 'z2_2_3_minus_1_6',
    zone: 2,
    prompt: '2/3 - 1/6 = ?',
    subHint: '2/3 = 4/6; logo 4/6 - 1/6 = 3/6 = 1/2',
    options: [
      { label: '1/2', isCorrect: true },
      { label: '1/3', isCorrect: false },
      { label: '1/6', isCorrect: false },
    ],
  },
  {
    id: 'z2_7_8_minus_1_4',
    zone: 2,
    prompt: '7/8 - 1/4 = ?',
    subHint: '1/4 = 2/8; logo 7/8 - 2/8 = 5/8',
    options: [
      { label: '5/8', isCorrect: true },
      { label: '6/4', isCorrect: false },
      { label: '3/8', isCorrect: false },
    ],
  },
  {
    id: 'z2_4_5_minus_3_10',
    zone: 2,
    prompt: '4/5 - 3/10 = ?',
    subHint: '4/5 = 8/10; logo 8/10 - 3/10 = 5/10 = 1/2',
    options: [
      { label: '1/2', isCorrect: true },
      { label: '1/5', isCorrect: false },
      { label: '7/10', isCorrect: false },
    ],
  },
  {
    id: 'z2_5_6_minus_1_2',
    zone: 2,
    prompt: '5/6 - 1/2 = ?',
    subHint: '1/2 = 3/6; logo 5/6 - 3/6 = 2/6 = 1/3',
    options: [
      { label: '1/3', isCorrect: true },
      { label: '4/4', isCorrect: false },
      { label: '1/6', isCorrect: false },
    ],
  },
  {
    id: 'z2_3_4_minus_1_3',
    zone: 2,
    prompt: '3/4 - 1/3 = ?',
    subHint: 'Em doze avos: 9/12 - 4/12 = 5/12',
    options: [
      { label: '5/12', isCorrect: true },
      { label: '2/1', isCorrect: false },
      { label: '1/4', isCorrect: false },
    ],
  },
];

const ZONE_3_CHALLENGES: ClimbChallengeSpec[] = [
  {
    id: 'z3_2_3_of_12',
    zone: 3,
    prompt: '2/3 de 12 = ?',
    subHint: '12 ÷ 3 = 4 em cada grupo; 2 grupos = 8',
    options: [
      { label: '8', isCorrect: true },
      { label: '6', isCorrect: false },
      { label: '9', isCorrect: false },
    ],
  },
  {
    id: 'z3_3_4_of_16',
    zone: 3,
    prompt: '3/4 de 16 = ?',
    subHint: '16 ÷ 4 = 4 em cada grupo; 3 grupos = 12',
    options: [
      { label: '12', isCorrect: true },
      { label: '8', isCorrect: false },
      { label: '14', isCorrect: false },
    ],
  },
  {
    id: 'z3_2_5_of_25',
    zone: 3,
    prompt: '2/5 de 25 = ?',
    subHint: '25 ÷ 5 = 5 em cada grupo; 2 grupos = 10',
    options: [
      { label: '10', isCorrect: true },
      { label: '5', isCorrect: false },
      { label: '15', isCorrect: false },
    ],
  },
  {
    id: 'z3_1_3_of_15',
    zone: 3,
    prompt: '1/3 de 15 = ?',
    subHint: 'Divida 15 em 3 partes iguais: 15 ÷ 3 = 5',
    options: [
      { label: '5', isCorrect: true },
      { label: '3', isCorrect: false },
      { label: '10', isCorrect: false },
    ],
  },
  {
    id: 'z3_3_5_of_20',
    zone: 3,
    prompt: '3/5 de 20 = ?',
    subHint: '20 ÷ 5 = 4; 3 grupos de 4 = 12',
    options: [
      { label: '12', isCorrect: true },
      { label: '8', isCorrect: false },
      { label: '15', isCorrect: false },
    ],
  },
  {
    id: 'z3_5_6_of_18',
    zone: 3,
    prompt: '5/6 de 18 = ?',
    subHint: '18 ÷ 6 = 3; 5 grupos de 3 = 15',
    options: [
      { label: '15', isCorrect: true },
      { label: '12', isCorrect: false },
      { label: '9', isCorrect: false },
    ],
  },
  {
    id: 'z3_3_4_of_20',
    zone: 3,
    prompt: '3/4 de 20 = ?',
    subHint: '20 ÷ 4 = 5; 3 grupos de 5 = 15',
    options: [
      { label: '15', isCorrect: true },
      { label: '10', isCorrect: false },
      { label: '16', isCorrect: false },
    ],
  },
];

function shufflePool<T>(arr: readonly T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildHoldsFromSpec(spec: ClimbChallengeSpec): ActiveCrystalHold[] {
  const shuffledOpts = shufflePool(spec.options);
  return ([0, 1, 2] as LaneIndex[]).map((lane) => ({
    lane,
    x: LANE_CENTERS[lane],
    label: shuffledOpts[lane].label,
    isCorrect: shuffledOpts[lane].isCorrect,
    status: 'IDLE',
    flashTimer: 0,
  }));
}

function getZoneForAltitude(meters: number): ClimbZone {
  if (meters < 100) return 1;
  if (meters < 200) return 2;
  return 3;
}

function createInitialSnow(): SnowFlake[] {
  const flakes: SnowFlake[] = [];
  for (let i = 0; i < 42; i++) {
    flakes.push({
      x: Math.random() * LOGICAL_W,
      y: Math.random() * LOGICAL_H,
      vx: -18 - Math.random() * 24,
      vy: 28 + Math.random() * 42,
      size: Math.random() > 0.7 ? 3 : 2,
      alpha: 0.4 + Math.random() * 0.5,
    });
  }
  return flakes;
}

const CarabinerIcon: React.FC<{ active: boolean }> = ({ active }) => (
  <svg
    viewBox="0 0 24 24"
    width="18"
    height="18"
    className={`shrink-0 transition-opacity ${active ? 'opacity-100' : 'opacity-30 grayscale'}`}
    fill="none"
    stroke={active ? '#38bdf8' : '#64748b'}
    strokeWidth="2.4"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M8 4 C5 4, 4 7, 4 12 C4 17, 6 20, 11 20 C16 20, 19 17, 19 12 C19 8, 17 4, 13 4 Z" />
    <line x1="17.5" y1="8.5" x2="17.5" y2="15.5" stroke={active ? '#ffb703' : '#64748b'} strokeWidth="2.4" />
  </svg>
);

export const FukuroClimbingMinigame: React.FC<FukuroClimbingMinigameProps> = ({
  npc,
  isTouch = false,
  onVictory,
  onFractionSolved,
  onClose,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { isChampionDefeated, unlockScroll, settings } = useGameState();
  const alreadyHadFukuroScroll = useMemo(() => isChampionDefeated('fukuro'), [isChampionDefeated]);
  const reducedMotionRef = useRef(settings.accessibility.reducedMotion);
  reducedMotionRef.current = settings.accessibility.reducedMotion;

  // Reactive HUD State
  const [zone, setZone] = useState<ClimbZone>(1);
  useEffect(() => {
    Som.setBossPhase(zone);
    return () => Som.setBossPhase(1);
  }, [zone]);
  const [luckyMeters, setLuckyMeters] = useState<number>(0);
  const [fukuroMeters, setFukuroMeters] = useState<number>(0);
  const [carabiners, setCarabiners] = useState<number>(MAX_CARABINERS);
  const [streak, setStreak] = useState<number>(0);
  const [outcome, setOutcome] = useState<MatchOutcome>('PLAYING');
  const [defeatReason, setDefeatReason] = useState<'CARABINERS' | 'FUKURO_SUMMIT'>('CARABINERS');
  const [panelPrompt, setPanelPrompt] = useState<string>(ZONE_1_CHALLENGES[0].prompt);
  const [panelHint, setPanelHint] = useState<string>(ZONE_1_CHALLENGES[0].subHint);
  const [bannerMsg, setBannerMsg] = useState<string | null>(
    'Zona 1: Escolha a via do cristal certo e salte para escalar!'
  );
  const [windWarningDir, setWindWarningDir] = useState<null | -1 | 1>(null);
  const [matchStats, setMatchStats] = useState({
    clears: 0,
    maxStreak: 0,
    superBoosts: 0,
  });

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

  const simRef = useRef({
    outcome: 'PLAYING' as MatchOutcome,
    zone: 1 as ClimbZone,
    luckyMeters: 0,
    visualLuckyMeters: 0,
    fukuroMeters: 0,
    carabiners: MAX_CARABINERS,
    streak: 0,
    maxStreak: 0,
    clears: 0,
    superBoosts: 0,

    // Lane & Jump Action State
    lane: 1 as LaneIndex,
    visualX: LANE_CENTERS[1],
    actionState: 'CLIMBING' as 'CLIMBING' | 'JUMPING' | 'SLIPPING' | 'SUPER_BOOST',
    actionTimer: 0,
    actionDuration: 0.3,
    pendingHoldLane: 1 as LaneIndex,
    pendingCorrect: false,
    pendingGain: GAIN_METERS,
    shakeTimer: 0,

    // Zone 2 Wing Gust State
    windCooldown: 4.5,
    windPhase: 'IDLE' as 'IDLE' | 'WARNING' | 'PUSH_FLASH',
    windTimer: 0,
    windDir: 1 as -1 | 1,
    fukuroWingTimer: 0,

    // Challenges
    z1Pool: shufflePool(ZONE_1_CHALLENGES),
    z2Pool: shufflePool(ZONE_2_CHALLENGES),
    z3Pool: shufflePool(ZONE_3_CHALLENGES),
    z1Idx: 0,
    z2Idx: 0,
    z3Idx: 0,
    activeHolds: buildHoldsFromSpec(ZONE_1_CHALLENGES[0]),
    activeSpec: ZONE_1_CHALLENGES[0],

    // VFX
    snow: createInitialSnow(),
    particles: [] as ClimbParticle[],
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
      kind: ClimbParticle['kind']
    ) => {
      const sim = simRef.current;
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = minSpd + Math.random() * (maxSpd - minSpd);
        sim.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - (kind === 'confetti' ? 85 : 18),
          life: 0,
          maxLife:
            kind === 'confetti'
              ? 1.9 + Math.random() * 0.8
              : kind === 'gold'
              ? 0.55 + Math.random() * 0.3
              : 0.35 + Math.random() * 0.3,
          size: kind === 'confetti' ? 6 : kind === 'ice' ? 5 : 3 + Math.random() * 2.5,
          color: colors[i % colors.length],
          kind,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 9,
        });
      }
    },
    []
  );

  const loadChallengeForAltitude = useCallback(
    (meters: number) => {
      const sim = simRef.current;
      const nextZone = getZoneForAltitude(meters);
      const zoneChanged = nextZone !== sim.zone;
      sim.zone = nextZone;
      setZone(nextZone);

      let spec: ClimbChallengeSpec;
      if (nextZone === 1) {
        spec = sim.z1Pool[sim.z1Idx % sim.z1Pool.length];
        sim.z1Idx += 1;
      } else if (nextZone === 2) {
        spec = sim.z2Pool[sim.z2Idx % sim.z2Pool.length];
        sim.z2Idx += 1;
      } else {
        spec = sim.z3Pool[sim.z3Idx % sim.z3Pool.length];
        sim.z3Idx += 1;
      }

      sim.activeSpec = spec;
      sim.activeHolds = buildHoldsFromSpec(spec);
      setPanelPrompt(spec.prompt);
      setPanelHint(spec.subHint);

      if (zoneChanged) {
        if (nextZone === 2) {
          sim.windPhase = 'IDLE';
          sim.windCooldown = 2.6;
          showTransientBanner('Zona 2 (100m): Parede de Gelo! Cuidado com as rajadas de asa!', 2600);
        } else if (nextZone === 3) {
          sim.windPhase = 'IDLE';
          setWindWarningDir(null);
          showTransientBanner('Zona 3 (200m): Cume Nevado! 3 acertos = Super Impulso Ainu!', 2600);
        }
      }
    },
    [showTransientBanner]
  );

  const completeVictory = useCallback(() => {
    const sim = simRef.current;
    if (sim.outcome !== 'PLAYING') return;
    sim.outcome = 'VICTORY';
    sim.luckyMeters = SUMMIT_METERS;
    sim.windPhase = 'IDLE';
    setWindWarningDir(null);
    setLuckyMeters(SUMMIT_METERS);
    setOutcome('VICTORY');
    Som.championVictory();
    unlockScroll('fukuro');
    setMatchStats({
      clears: sim.clears,
      maxStreak: sim.maxStreak,
      superBoosts: sim.superBoosts,
    });
    spawnBurst(
      LOGICAL_W / 2,
      150,
      58,
      ['#38bdf8', '#ffb703', '#fde047', '#ffffff', '#10b981'],
      90,
      300,
      'confetti'
    );
  }, [spawnBurst, unlockScroll]);

  const triggerDefeat = useCallback((reason: 'CARABINERS' | 'FUKURO_SUMMIT') => {
    const sim = simRef.current;
    if (sim.outcome !== 'PLAYING') return;
    sim.outcome = 'DEFEAT';
    sim.windPhase = 'IDLE';
    setWindWarningDir(null);
    setDefeatReason(reason);
    setOutcome('DEFEAT');
    Som.buzzer();
  }, []);

  // Initialize first challenge cleanly on mount
  useEffect(() => {
    const sim = simRef.current;
    const z1 = shufflePool(ZONE_1_CHALLENGES);
    const z2 = shufflePool(ZONE_2_CHALLENGES);
    const z3 = shufflePool(ZONE_3_CHALLENGES);
    sim.z1Pool = z1;
    sim.z2Pool = z2;
    sim.z3Pool = z3;
    sim.z1Idx = 1;
    sim.z2Idx = 0;
    sim.z3Idx = 0;
    sim.activeSpec = z1[0];
    sim.activeHolds = buildHoldsFromSpec(z1[0]);
    setPanelPrompt(z1[0].prompt);
    setPanelHint(z1[0].subHint);

    return () => {
      if (bannerTimeoutRef.current) {
        window.clearTimeout(bannerTimeoutRef.current);
      }
    };
  }, []);

  const handleRestartMatch = useCallback(() => {
    Som.garantirContexto();
    Som.click();
    const sim = simRef.current;
    const z1 = shufflePool(ZONE_1_CHALLENGES);
    const z2 = shufflePool(ZONE_2_CHALLENGES);
    const z3 = shufflePool(ZONE_3_CHALLENGES);

    sim.outcome = 'PLAYING';
    sim.zone = 1;
    sim.luckyMeters = 0;
    sim.visualLuckyMeters = 0;
    sim.fukuroMeters = 0;
    sim.carabiners = MAX_CARABINERS;
    sim.streak = 0;
    sim.maxStreak = 0;
    sim.clears = 0;
    sim.superBoosts = 0;
    sim.lane = 1;
    sim.visualX = LANE_CENTERS[1];
    sim.actionState = 'CLIMBING';
    sim.actionTimer = 0;
    sim.shakeTimer = 0;
    sim.windPhase = 'IDLE';
    sim.windCooldown = 4.2;
    sim.windTimer = 0;
    sim.fukuroWingTimer = 0;
    sim.z1Pool = z1;
    sim.z2Pool = z2;
    sim.z3Pool = z3;
    sim.z1Idx = 1;
    sim.z2Idx = 0;
    sim.z3Idx = 0;
    sim.activeSpec = z1[0];
    sim.activeHolds = buildHoldsFromSpec(z1[0]);
    sim.particles = [];
    sim.floatingTexts = [];

    setZone(1);
    setLuckyMeters(0);
    setFukuroMeters(0);
    setCarabiners(MAX_CARABINERS);
    setStreak(0);
    setWindWarningDir(null);
    setOutcome('PLAYING');
    setPanelPrompt(z1[0].prompt);
    setPanelHint(z1[0].subHint);
    showTransientBanner('Nova escalada! Suba mais rápido que o Campeão Fukuro!', 2000);
  }, [showTransientBanner]);

  const moveLane = useCallback((delta: -1 | 1) => {
    const sim = simRef.current;
    if (sim.outcome !== 'PLAYING' || sim.actionState !== 'CLIMBING') return;
    const next = Math.max(0, Math.min(2, sim.lane + delta)) as LaneIndex;
    if (next !== sim.lane) {
      sim.lane = next;
      Som.climbIceAxeHit();
      triggerHaptic(10, reducedMotionRef.current);
    }
  }, []);

  const attemptGrabLane = useCallback(
    (targetLane?: LaneIndex) => {
      const sim = simRef.current;
      if (sim.outcome !== 'PLAYING' || sim.actionState !== 'CLIMBING') return;

      Som.garantirContexto();
      if (typeof targetLane === 'number') {
        sim.lane = targetLane;
      }

      const hold = sim.activeHolds[sim.lane];
      if (!hold) return;

      sim.pendingHoldLane = sim.lane;
      sim.pendingCorrect = hold.isCorrect;

      if (hold.isCorrect) {
        const nextStreak = sim.streak + 1;
        const triggersSuperBoost = nextStreak >= 3;
        const gain = triggersSuperBoost ? SUPER_BOOST_METERS : GAIN_METERS;
        sim.pendingGain = gain;
        sim.actionState = triggersSuperBoost ? 'SUPER_BOOST' : 'JUMPING';
        sim.actionDuration = triggersSuperBoost ? 0.56 : 0.28;
        sim.actionTimer = 0;
        hold.status = 'GRABBED';
        hold.flashTimer = 0.4;

        Som.climbIceAxeHit();
        triggerHaptic(triggersSuperBoost ? 24 : 14, reducedMotionRef.current);
        if (triggersSuperBoost) {
          Som.ainuSuperBoost();
          sim.streak = 0;
          sim.superBoosts += 1;
          sim.maxStreak = Math.max(sim.maxStreak, 3);
          setStreak(0);
          spawnBurst(
            hold.x,
            LEDGE_CRYSTAL_Y,
            34,
            ['#ffb703', '#fde047', '#ffffff', '#38bdf8'],
            80,
            240,
            'gold'
          );
          sim.floatingTexts.push({
            x: hold.x,
            y: LEDGE_CRYSTAL_Y - 22,
            text: 'SUPER IMPULSO AINU +40m!',
            color: '#fde047',
            life: 0,
            maxLife: 1.25,
          });
          showTransientBanner('Super Impulso de Magnésio Ainu! +40 metros!', 1600);
        } else {
          Som.climbCrystalChime(nextStreak);
          sim.streak = nextStreak;
          sim.maxStreak = Math.max(sim.maxStreak, nextStreak);
          setStreak(nextStreak);
          spawnBurst(
            hold.x,
            LEDGE_CRYSTAL_Y,
            18,
            ['#ffffff', '#e2e8f0', '#38bdf8', '#7dd3fc'],
            45,
            150,
            'chalk'
          );
          sim.floatingTexts.push({
            x: hold.x,
            y: LEDGE_CRYSTAL_Y - 18,
            text: `+${GAIN_METERS}m!`,
            color: '#6ee7b7',
            life: 0,
            maxLife: 0.9,
          });
        }

        sim.clears += 1;
        onFractionSolved?.();
      } else {
        // Wrong hold: crystal cracks, slide -15m, lose streak & 1 carabiner
        sim.pendingGain = -SLIP_METERS;
        sim.actionState = 'SLIPPING';
        sim.actionDuration = 0.42;
        sim.actionTimer = 0;
        sim.shakeTimer = 0.35;
        hold.status = 'SHATTERED';
        hold.flashTimer = 0.5;

        Som.climbIceCrack();
        triggerHaptic(22, reducedMotionRef.current);
        sim.streak = 0;
        sim.carabiners = Math.max(0, sim.carabiners - 1);
        setStreak(0);
        setCarabiners(sim.carabiners);

        spawnBurst(
          hold.x,
          LEDGE_CRYSTAL_Y,
          24,
          ['#93c5fd', '#e0f2fe', '#ef4444', '#ffffff'],
          60,
          190,
          'ice'
        );
        sim.floatingTexts.push({
          x: hold.x,
          y: LEDGE_CRYSTAL_Y - 14,
          text: `GELO RACHADO! -${SLIP_METERS}m`,
          color: '#fca5a5',
          life: 0,
          maxLife: 1.0,
        });
      }
    },
    [onFractionSolved, showTransientBanner, spawnBurst]
  );

  // Keyboard Controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (outcome !== 'PLAYING') return;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        moveLane(-1);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        moveLane(1);
      } else if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        attemptGrabLane();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [attemptGrabLane, moveLane, outcome]);

  // Direct Canvas Lane Tap + Swipe Gestures (swipe left/right to move, swipe up to grab)
  const canvasGestureRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    swiped: boolean;
  } | null>(null);

  const handleCanvasPointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (outcome !== 'PLAYING') return;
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
    },
    [outcome]
  );

  const handleCanvasPointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const g = canvasGestureRef.current;
      if (!g || g.pointerId !== e.pointerId || g.swiped || outcome !== 'PLAYING') return;
      const dx = e.clientX - g.startX;
      const dy = e.clientY - g.startY;
      if (Math.abs(dx) >= 28 && Math.abs(dx) >= Math.abs(dy)) {
        g.swiped = true;
        moveLane(dx < 0 ? -1 : 1);
      } else if (dy <= -32 && Math.abs(dy) > Math.abs(dx)) {
        g.swiped = true;
        attemptGrabLane();
      }
    },
    [attemptGrabLane, moveLane, outcome]
  );

  const handleCanvasPointerUp = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const g = canvasGestureRef.current;
      if (!g || g.pointerId !== e.pointerId) return;
      const wasSwiped = g.swiped;
      canvasGestureRef.current = null;
      if (wasSwiped || outcome !== 'PLAYING') return;

      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      // Account for object-contain letterboxing inside canvas container
      const scale = Math.min(rect.width / LOGICAL_W, rect.height / LOGICAL_H);
      const renderedW = LOGICAL_W * scale;
      const offsetX = (rect.width - renderedW) / 2;
      const logicalX = (e.clientX - rect.left - offsetX) / scale;

      if (logicalX < CLIFF_LEFT_X - 24 || logicalX > CLIFF_RIGHT_X + 24) {
        return;
      }

      let pickedLane: LaneIndex = 1;
      if (logicalX < (LANE_CENTERS[0] + LANE_CENTERS[1]) / 2) {
        pickedLane = 0;
      } else if (logicalX > (LANE_CENTERS[1] + LANE_CENTERS[2]) / 2) {
        pickedLane = 2;
      }
      attemptGrabLane(pickedLane);
    },
    [attemptGrabLane, outcome]
  );

  const handleCanvasPointerCancel = useCallback(() => {
    canvasGestureRef.current = null;
  }, []);

  // Main 60 FPS Loop + Pixel-Art Renderer
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let hudSyncAccum = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const sim = simRef.current;

      // 1. Update Simulation
      sim.fukuroWingTimer += dt;
      if (sim.shakeTimer > 0) sim.shakeTimer = Math.max(0, sim.shakeTimer - dt);

      // Snowfall always animates smoothly
      for (const sf of sim.snow) {
        const gustDrift = sim.windPhase === 'WARNING' || sim.windPhase === 'PUSH_FLASH' ? sim.windDir * 110 : 0;
        sf.x += (sf.vx + gustDrift) * dt;
        sf.y += sf.vy * dt + (sim.actionState === 'SUPER_BOOST' ? 220 * dt : 0);
        if (sf.y > LOGICAL_H + 6) {
          sf.y = -6;
          sf.x = Math.random() * LOGICAL_W;
        }
        if (sf.x < -8) sf.x = LOGICAL_W + 6;
        if (sf.x > LOGICAL_W + 8) sf.x = -6;
      }

      if (sim.outcome === 'PLAYING') {
        // Fukuro steady climb pace (~4.45 - 4.9 m/s depending on zone)
        const fukuroSpeed = sim.zone === 1 ? 4.35 : sim.zone === 2 ? 4.65 : 4.95;
        sim.fukuroMeters = Math.min(SUMMIT_METERS, sim.fukuroMeters + fukuroSpeed * dt);

        if (sim.fukuroMeters >= SUMMIT_METERS) {
          setFukuroMeters(SUMMIT_METERS);
          triggerDefeat('FUKURO_SUMMIT');
        }

        // Zone 2 Wing-Gust Mechanic (100m to 200m)
        if (sim.zone === 2 && sim.outcome === 'PLAYING') {
          if (sim.windPhase === 'IDLE') {
            sim.windCooldown -= dt;
            if (sim.windCooldown <= 0) {
              sim.windPhase = 'WARNING';
              sim.windTimer = 1.5;
              // Choose push direction that actually nudges Lucky when possible
              if (sim.lane === 0) sim.windDir = 1;
              else if (sim.lane === 2) sim.windDir = -1;
              else sim.windDir = Math.random() < 0.5 ? -1 : 1;

              setWindWarningDir(sim.windDir);
              Som.alpineWindGust();
            }
          } else if (sim.windPhase === 'WARNING') {
            sim.windTimer -= dt;
            if (sim.windTimer <= 0) {
              // Execute lateral push
              if (sim.actionState === 'CLIMBING') {
                const pushedLane = Math.max(0, Math.min(2, sim.lane + sim.windDir)) as LaneIndex;
                if (pushedLane !== sim.lane) {
                  sim.lane = pushedLane;
                  sim.floatingTexts.push({
                    x: LANE_CENTERS[pushedLane],
                    y: LUCKY_GRIP_Y - 46,
                    text: 'RAJADA DE VENTO!',
                    color: '#7dd3fc',
                    life: 0,
                    maxLife: 0.9,
                  });
                }
              }
              sim.windPhase = 'PUSH_FLASH';
              sim.windTimer = 0.35;
              setWindWarningDir(null);
            }
          } else if (sim.windPhase === 'PUSH_FLASH') {
            sim.windTimer -= dt;
            if (sim.windTimer <= 0) {
              sim.windPhase = 'IDLE';
              sim.windCooldown = 4.6;
            }
          }
        } else if (sim.windPhase !== 'IDLE') {
          sim.windPhase = 'IDLE';
          setWindWarningDir(null);
        }

        // Smooth Lucky lane X interpolation
        const targetX = LANE_CENTERS[sim.lane];
        sim.visualX += (targetX - sim.visualX) * Math.min(1, dt * 18);

        // Action resolution
        if (sim.actionState !== 'CLIMBING') {
          sim.actionTimer += dt;
          if (sim.actionState === 'SUPER_BOOST') {
            // Golden chalk trail while rocketing upward
            if (Math.random() < 0.85) {
              sim.particles.push({
                x: sim.visualX + (Math.random() - 0.5) * 16,
                y: LUCKY_GRIP_Y + 12,
                vx: (Math.random() - 0.5) * 24,
                vy: 130 + Math.random() * 80,
                life: 0,
                maxLife: 0.38,
                size: 4,
                color: Math.random() < 0.6 ? '#fde047' : '#ffffff',
                kind: 'gold',
              });
            }
          }

          if (sim.actionTimer >= sim.actionDuration) {
            if (sim.pendingCorrect) {
              const nextMeters = Math.min(SUMMIT_METERS, sim.luckyMeters + sim.pendingGain);
              sim.luckyMeters = nextMeters;
              setLuckyMeters(nextMeters);
              sim.actionState = 'CLIMBING';
              if (nextMeters >= SUMMIT_METERS) {
                completeVictory();
              } else {
                loadChallengeForAltitude(nextMeters);
              }
            } else {
              const nextMeters = Math.max(0, sim.luckyMeters - SLIP_METERS);
              sim.luckyMeters = nextMeters;
              setLuckyMeters(nextMeters);
              sim.actionState = 'CLIMBING';
              if (sim.carabiners <= 0) {
                triggerDefeat('CARABINERS');
              } else {
                loadChallengeForAltitude(nextMeters);
              }
            }
          }
        }

        // Smooth camera altitude scroll
        sim.visualLuckyMeters += (sim.luckyMeters - sim.visualLuckyMeters) * Math.min(1, dt * 11);

        // Sync Fukuro/Lucky meters to React HUD ~10x/sec
        hudSyncAccum += dt;
        if (hudSyncAccum >= 0.1) {
          hudSyncAccum = 0;
          setFukuroMeters(Math.floor(sim.fukuroMeters));
        }
      }

      // Flash timers & particles
      for (const h of sim.activeHolds) {
        if (h.flashTimer > 0) h.flashTimer = Math.max(0, h.flashTimer - dt);
      }

      for (let i = sim.particles.length - 1; i >= 0; i--) {
        const pt = sim.particles[i];
        pt.life += dt;
        if (pt.life >= pt.maxLife) {
          sim.particles.splice(i, 1);
          continue;
        }
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        if (pt.kind === 'ice' || pt.kind === 'confetti') {
          pt.vy += 290 * dt;
        }
        if (pt.rot !== undefined && pt.vRot !== undefined) {
          pt.rot += pt.vRot * dt;
        }
      }

      for (let i = sim.floatingTexts.length - 1; i >= 0; i--) {
        const ft = sim.floatingTexts[i];
        ft.life += dt;
        ft.y -= 30 * dt;
        if (ft.life >= ft.maxLife) {
          sim.floatingTexts.splice(i, 1);
        }
      }

      // ================================================================
      // 2. RENDER PIXEL-ART 16-BIT VERTICAL ALPINE ARENA
      // ================================================================
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (ctx) {
        ctx.imageSmoothingEnabled = false;
        ctx.save();

        if (sim.shakeTimer > 0 && !reducedMotionRef.current) {
          const mag = (sim.shakeTimer / 0.35) * 6;
          ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
        }

        // A. Alpine Sky Gradient (darkens crisply near summit)
        const altRatio = Math.min(1, sim.visualLuckyMeters / SUMMIT_METERS);
        const skyGrad = ctx.createLinearGradient(0, 0, 0, LOGICAL_H);
        skyGrad.addColorStop(0, '#091124');
        skyGrad.addColorStop(0.55, altRatio > 0.6 ? '#172e4f' : '#1e3a5f');
        skyGrad.addColorStop(1, '#2b4c73');
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

        // Twinkling Stars (brighter higher up)
        const starAlpha = 0.25 + altRatio * 0.55;
        ctx.fillStyle = `rgba(248, 250, 252, ${starAlpha.toFixed(2)})`;
        const stars = [
          [32, 38], [84, 72], [112, 24], [58, 128], [620, 34],
          [735, 58], [662, 112], [776, 94], [24, 210], [108, 286],
        ];
        for (let i = 0; i < stars.length; i++) {
          const [sx, sy] = stars[i];
          const syScroll = (sy + sim.visualLuckyMeters * 0.45) % 300;
          ctx.fillRect(sx, syScroll, i % 3 === 0 ? 3 : 2, i % 3 === 0 ? 3 : 2);
        }

        // Distant Snow Peaks (parallax)
        const peakOffset = (sim.visualLuckyMeters * 0.85) % 240;
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.moveTo(0, LOGICAL_H);
        ctx.lineTo(0, 290 + peakOffset * 0.25);
        ctx.lineTo(66, 198 + peakOffset * 0.25);
        ctx.lineTo(148, 276 + peakOffset * 0.25);
        ctx.lineTo(148, LOGICAL_H);
        ctx.closePath();
        ctx.fill();

        // Snowcaps on left distant mountain
        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath();
        ctx.moveTo(66, 198 + peakOffset * 0.25);
        ctx.lineTo(44, 232 + peakOffset * 0.25);
        ctx.lineTo(62, 224 + peakOffset * 0.25);
        ctx.lineTo(86, 232 + peakOffset * 0.25);
        ctx.closePath();
        ctx.fill();

        // Drifting Alpine Clouds on side horizons
        const cloudOffset = sim.visualLuckyMeters * 1.4;
        const cloudSpecs = [
          { x: 24, y: 120, w: 88 },
          { x: 52, y: 310, w: 96 },
          { x: 642, y: 165, w: 92 },
          { x: 688, y: 380, w: 84 },
        ];
        for (const cl of cloudSpecs) {
          const cy = ((cl.y + cloudOffset) % (LOGICAL_H + 80)) - 40;
          ctx.fillStyle = 'rgba(226, 232, 240, 0.22)';
          ctx.fillRect(cl.x, cy, cl.w, 16);
          ctx.fillRect(cl.x + 12, cy - 8, cl.w - 24, 10);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
          ctx.fillRect(cl.x + 16, cy - 6, cl.w - 32, 4);
        }

        // B. Main Granite Cliff Wall (x: 148..564)
        const scrollPx = sim.visualLuckyMeters * PX_PER_METER;
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(CLIFF_LEFT_X - 8, 0, CLIFF_WIDTH + 16, LOGICAL_H);
        ctx.fillStyle = '#4a5568';
        ctx.fillRect(CLIFF_LEFT_X, 0, CLIFF_WIDTH, LOGICAL_H);

        // Granite rock block tiling (continuous vertical scrolling)
        const blockH = 48;
        const blockW = 52;
        const firstRow = Math.floor(-scrollPx / blockH) - 1;
        const numRows = Math.ceil(LOGICAL_H / blockH) + 3;

        for (let r = firstRow; r < firstRow + numRows; r++) {
          const yScreen = Math.floor(r * blockH + scrollPx);
          const stagger = Math.abs(r) % 2 === 0 ? 0 : 26;
          for (let c = 0; c < 9; c++) {
            const bx = CLIFF_LEFT_X + ((c * blockW + stagger) % CLIFF_WIDTH);
            const bw = Math.min(blockW - 4, CLIFF_RIGHT_X - bx);
            if (bw <= 4) continue;
            const shadeSeed = Math.abs(r * 7 + c * 13) % 5;
            ctx.fillStyle =
              shadeSeed === 0
                ? '#3f4a5c'
                : shadeSeed === 1
                ? '#526075'
                : shadeSeed === 2
                ? '#455063'
                : '#4a5568';
            ctx.fillRect(bx + 2, yScreen + 2, bw, blockH - 4);
            // Granite highlight edge
            ctx.fillStyle = '#64748b';
            ctx.fillRect(bx + 2, yScreen + 2, bw, 3);
            ctx.fillStyle = '#2d3748';
            ctx.fillRect(bx + 2, yScreen + blockH - 5, bw, 3);
          }

          // Snow-covered ledges every 2 rows
          if (Math.abs(r) % 2 === 0) {
            const ledgeOffset = (Math.abs(r) * 73) % (CLIFF_WIDTH - 108);
            const lx = CLIFF_LEFT_X + 14 + ledgeOffset;
            ctx.fillStyle = '#2d3748';
            ctx.fillRect(lx, yScreen + 8, 92, 12);
            ctx.fillStyle = '#edf2f7';
            ctx.fillRect(lx, yScreen + 2, 92, 8);
            ctx.fillStyle = '#cbd5e1';
            ctx.fillRect(lx + 4, yScreen + 8, 84, 3);

            // Hanging translucent icicles under snow ledges
            for (let ic = 0; ic < 5; ic++) {
              const ix = lx + 8 + ic * 18;
              const ih = 8 + ((r + ic) % 3) * 5;
              ctx.fillStyle = '#93c5fd';
              ctx.fillRect(ix, yScreen + 10, 5, ih);
              ctx.fillStyle = '#e0f2fe';
              ctx.fillRect(ix + 1, yScreen + 10, 2, Math.max(3, ih - 3));
            }
          }

          // Traditional Ainu Geometric Flags fluttering on left & right cliff edges every 4 rows
          if (Math.abs(r) % 4 === 1) {
            const wave = Math.sin(sim.fukuroWingTimer * 4 + r) * 3;
            // Left Ainu Banner
            ctx.fillStyle = '#78350f';
            ctx.fillRect(CLIFF_LEFT_X - 4, yScreen + 6, 22, 3);
            ctx.fillStyle = '#1d3557';
            ctx.fillRect(CLIFF_LEFT_X + 2 + wave * 0.4, yScreen + 9, 18, 28);
            ctx.fillStyle = '#fffdf9';
            ctx.fillRect(CLIFF_LEFT_X + 7 + wave * 0.4, yScreen + 15, 8, 8);
            ctx.fillStyle = '#b91c1c';
            ctx.fillRect(CLIFF_LEFT_X + 9 + wave * 0.4, yScreen + 17, 4, 4);
            ctx.fillStyle = '#ffb703';
            ctx.fillRect(CLIFF_LEFT_X + 2 + wave * 0.4, yScreen + 34, 18, 3);

            // Right Ainu Banner
            ctx.fillStyle = '#78350f';
            ctx.fillRect(CLIFF_RIGHT_X - 18, yScreen + 6, 22, 3);
            ctx.fillStyle = '#1d3557';
            ctx.fillRect(CLIFF_RIGHT_X - 20 - wave * 0.4, yScreen + 9, 18, 28);
            ctx.fillStyle = '#fffdf9';
            ctx.fillRect(CLIFF_RIGHT_X - 15 - wave * 0.4, yScreen + 15, 8, 8);
            ctx.fillStyle = '#b91c1c';
            ctx.fillRect(CLIFF_RIGHT_X - 13 - wave * 0.4, yScreen + 17, 4, 4);
            ctx.fillStyle = '#ffb703';
            ctx.fillRect(CLIFF_RIGHT_X - 20 - wave * 0.4, yScreen + 34, 18, 3);
          }
        }

        // Zone tint border trim (shows cliff progression visually)
        const zoneColor =
          sim.zone === 1 ? '#38bdf8' : sim.zone === 2 ? '#93c5fd' : '#ffb703';
        ctx.fillStyle = zoneColor;
        ctx.fillRect(CLIFF_LEFT_X - 4, 0, 4, LOGICAL_H);
        ctx.fillRect(CLIFF_RIGHT_X, 0, 4, LOGICAL_H);

        // 3 Vertical Climbing Lanes & Guide Ropes
        for (let l = 0; l < 3; l++) {
          const lx = LANE_CENTERS[l];
          const isSelectedLane = sim.lane === l;

          // Subtle lane column highlight when selected
          if (isSelectedLane && sim.outcome === 'PLAYING') {
            ctx.fillStyle = 'rgba(56, 189, 248, 0.11)';
            ctx.fillRect(lx - 48, 0, 96, LOGICAL_H);
          }

          // Climbing rope
          ctx.fillStyle = isSelectedLane ? '#7dd3fc' : '#64748b';
          ctx.fillRect(lx - 2, 0, 4, LOGICAL_H);
          // Rope anchor knots scrolling
          ctx.fillStyle = isSelectedLane ? '#ffb703' : '#94a3b8';
          for (let kr = -1; kr < 10; kr++) {
            const ky = Math.floor((kr * 56 + scrollPx) % (LOGICAL_H + 56)) - 28;
            ctx.fillRect(lx - 4, ky, 8, 4);
          }
        }

        // Summit Shrine Torii Crest appearing near 260m..300m
        if (sim.visualLuckyMeters > 235) {
          const summitScreenY =
            LUCKY_GRIP_Y - (SUMMIT_METERS - sim.visualLuckyMeters) * PX_PER_METER;
          if (summitScreenY > -80 && summitScreenY < LOGICAL_H + 60) {
            ctx.fillStyle = '#edf2f7';
            ctx.fillRect(CLIFF_LEFT_X, summitScreenY - 14, CLIFF_WIDTH, 18);
            ctx.fillStyle = '#ffb703';
            ctx.fillRect(CLIFF_LEFT_X, summitScreenY - 18, CLIFF_WIDTH, 5);
            ctx.font = 'bold 12px monospace';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#0f172a';
            ctx.fillText('CUME SAGRADO · 300m', (CLIFF_LEFT_X + CLIFF_RIGHT_X) / 2, summitScreenY - 2);
          }
        }

        // C. Active Crystal Holds on the Next Ledge (y = LEDGE_CRYSTAL_Y)
        const holdLedgeY =
          sim.actionState === 'JUMPING' || sim.actionState === 'SUPER_BOOST'
            ? LEDGE_CRYSTAL_Y + (sim.actionTimer / sim.actionDuration) * 86
            : LEDGE_CRYSTAL_Y;

        // Snow ledge strip behind the 3 crystals
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(CLIFF_LEFT_X + 20, holdLedgeY + 14, CLIFF_WIDTH - 40, 10);
        ctx.fillStyle = '#edf2f7';
        ctx.fillRect(CLIFF_LEFT_X + 20, holdLedgeY + 9, CLIFF_WIDTH - 40, 6);

        for (const hold of sim.activeHolds) {
          const isLaneActive = sim.lane === hold.lane;
          const pulse = 0.78 + Math.sin(sim.fukuroWingTimer * 6 + hold.lane * 1.4) * 0.22;

          ctx.save();
          ctx.translate(hold.x, holdLedgeY);

          if (hold.status === 'SHATTERED') {
            ctx.globalAlpha = 0.35;
          }

          // Crystal Outer Glow when aligned with Lucky's lane
          if (isLaneActive && hold.status === 'IDLE') {
            ctx.fillStyle = `rgba(56, 189, 248, ${(0.28 * pulse).toFixed(2)})`;
            ctx.fillRect(-48, -42, 96, 62);
          }

          // Pixel-art Faceted Ice Crystal
          const mainColor =
            hold.status === 'GRABBED'
              ? '#10b981'
              : hold.status === 'SHATTERED'
              ? '#ef4444'
              : sim.zone === 3
              ? '#f59e0b'
              : '#0284c7';
          const lightColor =
            hold.status === 'GRABBED'
              ? '#6ee7b7'
              : hold.status === 'SHATTERED'
              ? '#fca5a5'
              : sim.zone === 3
              ? '#fde047'
              : '#7dd3fc';

          ctx.fillStyle = '#090d16';
          ctx.fillRect(-20, -34, 40, 42);
          ctx.fillStyle = mainColor;
          ctx.fillRect(-17, -31, 34, 36);
          ctx.fillStyle = lightColor;
          ctx.fillRect(-14, -28, 12, 26);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(-12, -26, 4, 10);

          // High-contrast Label Plaque for the Fraction / Value
          ctx.fillStyle = '#090d16';
          ctx.fillRect(-42, -16, 84, 30);
          ctx.fillStyle = isLaneActive ? '#38bdf8' : '#475569';
          ctx.fillRect(-40, -14, 80, 26);
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(-38, -12, 76, 22);

          ctx.font = 'bold 16px monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = isLaneActive ? '#fde047' : '#f8fafc';
          ctx.fillText(hold.label, 0, -1);

          // Small lane key indicator below hold
          ctx.font = 'bold 10px monospace';
          ctx.fillStyle = isLaneActive ? '#7dd3fc' : '#94a3b8';
          const laneTag = hold.lane === 0 ? 'ESQ' : hold.lane === 1 ? 'CENTRO' : 'DIR';
          ctx.fillText(laneTag, 0, 22);

          ctx.restore();
        }

        // D. Lucky Climber (Ninja Kitsune with Ice Axes & Chalk Bag)
        const jumpProgress =
          sim.actionState === 'JUMPING' || sim.actionState === 'SUPER_BOOST'
            ? Math.sin((sim.actionTimer / sim.actionDuration) * Math.PI)
            : 0;
        const slipOffset =
          sim.actionState === 'SLIPPING'
            ? Math.sin((sim.actionTimer / sim.actionDuration) * Math.PI) * 28
            : 0;
        const luckyY = LUCKY_GRIP_Y - jumpProgress * 58 + slipOffset;
        const axeSwing =
          sim.actionState === 'JUMPING' || sim.actionState === 'SUPER_BOOST'
            ? -8
            : Math.sin(sim.fukuroWingTimer * 4) * 1.5;

        ctx.save();
        ctx.translate(sim.visualX, luckyY);

        // Golden aura during Super Impulso Ainu
        if (sim.actionState === 'SUPER_BOOST') {
          ctx.fillStyle = 'rgba(253, 224, 71, 0.35)';
          ctx.fillRect(-26, -34, 52, 62);
        }

        // Kitsune fluffy tail
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-14, 8, 12, 12);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(-12, 10, 8, 8);
        ctx.fillStyle = '#fb7185';
        ctx.fillRect(-12, 10, 4, 4);

        // Legs & climbing boots
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-9, 10, 7, 13);
        ctx.fillRect(2, 10, 7, 13);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(-8, 11, 5, 10);
        ctx.fillRect(3, 11, 5, 10);

        // Navy climbing tunic + white chalk bag at hip
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-10, -8, 20, 19);
        ctx.fillStyle = '#1e3a8a';
        ctx.fillRect(-8, -6, 16, 15);
        ctx.fillStyle = '#f8fafc'; // chalk bag
        ctx.fillRect(5, 2, 6, 7);
        ctx.fillStyle = '#ffb703'; // belt
        ctx.fillRect(-8, 3, 16, 3);

        // Dual Ice Axes (Piolets) raised into the granite
        ctx.fillStyle = '#78350f';
        ctx.fillRect(-16, -20 + axeSwing, 4, 18);
        ctx.fillRect(12, -20 + axeSwing, 4, 18);
        ctx.fillStyle = '#cbd5e1'; // steel pick head
        ctx.fillRect(-20, -23 + axeSwing, 12, 4);
        ctx.fillRect(8, -23 + axeSwing, 12, 4);

        // Kitsune Head + Red Ninja Headband
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-10, -25, 20, 17);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(-8, -23, 16, 13);
        // Pointed ears
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(-9, -30, 5, 6);
        ctx.fillRect(4, -30, 5, 6);
        ctx.fillStyle = '#fb7185';
        ctx.fillRect(-8, -28, 3, 3);
        ctx.fillRect(5, -28, 3, 3);
        // Red headband + tails
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-8, -21, 16, 4);
        ctx.fillRect(8, -20, 6, 3);
        // Determined eyes
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-5, -16, 3, 3);
        ctx.fillRect(2, -16, 3, 3);

        ctx.restore();

        // E. Zone 2 Wing-Gust Warning Overlay on Cliff
        if (sim.windPhase === 'WARNING' || sim.windPhase === 'PUSH_FLASH') {
          const arrowDir = sim.windDir;
          const pulseAlpha = sim.windPhase === 'PUSH_FLASH' ? 0.42 : 0.16 + Math.sin(sim.fukuroWingTimer * 18) * 0.1;
          ctx.fillStyle = `rgba(125, 211, 252, ${pulseAlpha.toFixed(2)})`;
          ctx.fillRect(CLIFF_LEFT_X, 0, CLIFF_WIDTH, LOGICAL_H);

          // Wind streaks & directional arrows across cliff
          ctx.save();
          ctx.font = 'bold 26px monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#e0f2fe';
          const arrowGlyph = arrowDir > 0 ? '>>> VENTO >>>' : '<<< VENTO <<<';
          for (let row = 0; row < 3; row++) {
            const ay = 130 + row * 120;
            const driftX = ((sim.fukuroWingTimer * 160 * arrowDir) % 80);
            ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
            ctx.fillRect(CLIFF_LEFT_X + 106, ay - 20, 200, 28);
            ctx.fillStyle = '#7dd3fc';
            ctx.fillText(arrowGlyph, (CLIFF_LEFT_X + CLIFF_RIGHT_X) / 2 + driftX * 0.2, ay);
          }
          ctx.restore();
        }

        // F. Right Side Track — Campeão Fukuro (Cikap-Kamuy) & Altimeter Ruler
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(TRACK_LEFT_X, 16, TRACK_RIGHT_X - TRACK_LEFT_X, LOGICAL_H - 32);
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 3;
        ctx.strokeRect(TRACK_LEFT_X, 16, TRACK_RIGHT_X - TRACK_LEFT_X, LOGICAL_H - 32);

        // Vertical 0m -> 300m Altitude Bar on Track Left Edge
        const barX = TRACK_LEFT_X + 20;
        const barTop = 44;
        const barBot = LOGICAL_H - 42;
        const barSpan = barBot - barTop;

        ctx.fillStyle = '#1e293b';
        ctx.fillRect(barX - 4, barTop, 8, barSpan);

        // Zone milestone ticks (100m, 200m, 300m)
        const milestones = [0, 100, 200, 300];
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'left';
        for (const m of milestones) {
          const my = barBot - (m / SUMMIT_METERS) * barSpan;
          ctx.fillStyle = m === 300 ? '#ffb703' : '#64748b';
          ctx.fillRect(barX - 8, my - 1, 18, 2);
          ctx.fillStyle = m === 300 ? '#fde047' : '#cbd5e1';
          ctx.fillText(`${m}m`, barX + 14, my + 3);
        }

        // Lucky & Fukuro Marker Dots on Vertical Progress Bar
        const luckyBarY = barBot - (Math.min(SUMMIT_METERS, sim.visualLuckyMeters) / SUMMIT_METERS) * barSpan;
        const fukuroBarY = barBot - (Math.min(SUMMIT_METERS, sim.fukuroMeters) / SUMMIT_METERS) * barSpan;

        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(barX - 10, luckyBarY - 5, 10, 10);
        ctx.fillStyle = '#ffb703';
        ctx.fillRect(barX, fukuroBarY - 5, 10, 10);

        // Campeão Fukuro Animated Pixel-Art Owl Sprite climbing/soaring alongside!
        const flap = Math.sin(sim.fukuroWingTimer * (sim.windPhase === 'WARNING' ? 22 : 9));
        const wingY = flap > 0 ? -4 : 3;
        const fukuroVisualY = Math.max(76, Math.min(LOGICAL_H - 64, fukuroBarY));

        ctx.save();
        ctx.translate(TRACK_OWL_X, fukuroVisualY);

        // Fukuro Wings with Ainu geometric markings (#1d3557 + #fffdf9 + #ffb703)
        ctx.fillStyle = '#090d16';
        ctx.fillRect(-30, -10 + wingY, 18, 22);
        ctx.fillRect(12, -10 + wingY, 18, 22);
        ctx.fillStyle = '#1d3557';
        ctx.fillRect(-28, -8 + wingY, 14, 18);
        ctx.fillRect(14, -8 + wingY, 14, 18);
        ctx.fillStyle = '#fffdf9';
        ctx.fillRect(-24, -2 + wingY, 8, 4);
        ctx.fillRect(16, -2 + wingY, 8, 4);
        ctx.fillStyle = '#ffb703';
        ctx.fillRect(-24, 4 + wingY, 8, 3);
        ctx.fillRect(16, 4 + wingY, 8, 3);

        // Owl Torso & White Ainu Diamond Breast
        ctx.fillStyle = '#090d16';
        ctx.fillRect(-14, -14, 28, 34);
        ctx.fillStyle = '#1d3557';
        ctx.fillRect(-12, -12, 24, 30);
        ctx.fillStyle = '#fffdf9';
        ctx.fillRect(-8, -4, 16, 18);
        ctx.fillStyle = '#ffb703';
        ctx.fillRect(-3, 2, 6, 5);

        // Wise Owl Head + Ear Tufts + Golden Eyes
        ctx.fillStyle = '#090d16';
        ctx.fillRect(-14, -30, 8, 9);
        ctx.fillRect(6, -30, 8, 9);
        ctx.fillStyle = '#1d3557';
        ctx.fillRect(-12, -28, 5, 6);
        ctx.fillRect(7, -28, 5, 6);

        ctx.fillStyle = '#090d16';
        ctx.fillRect(-12, -24, 24, 18);
        ctx.fillStyle = '#fffdf9';
        ctx.fillRect(-10, -22, 20, 14);
        ctx.fillStyle = '#1d3557';
        ctx.fillRect(-8, -20, 6, 6);
        ctx.fillRect(2, -20, 6, 6);
        ctx.fillStyle = '#ffb703';
        ctx.fillRect(-6, -18, 3, 3);
        ctx.fillRect(3, -18, 3, 3);
        ctx.fillRect(-2, -14, 4, 5); // beak

        // Golden Talons
        ctx.fillStyle = '#ffb703';
        ctx.fillRect(-9, 18, 5, 5);
        ctx.fillRect(4, 18, 5, 5);

        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fde047';
        ctx.fillText(`FUKURO ${Math.floor(sim.fukuroMeters)}m`, 0, 36);
        ctx.restore();

        // G. Snowfall, Particles & Floating Callouts
        for (const sf of sim.snow) {
          ctx.fillStyle = `rgba(248, 250, 252, ${sf.alpha.toFixed(2)})`;
          ctx.fillRect(Math.floor(sf.x), Math.floor(sf.y), sf.size, sf.size);
        }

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
  }, [completeVictory, loadChallengeForAltitude, triggerDefeat]);

  return (
    <div
      className="fixed inset-0 z-[80] bg-[#091124] text-slate-100 flex flex-col select-none overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label={`Escalada Rápida contra ${npc.nome}`}
    >
      {/* Top 16-bit Alpine HUD */}
      <div className="shrink-0 bg-[#0f172a] border-b-4 border-[#1e3a5f] px-3 sm:px-5 py-2 flex flex-wrap items-center justify-between gap-2 shadow-lg">
        {/* Left: Dual Altimeter + 3 Safety Carabiners + Chalk Super-Boost */}
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="bg-[#1e293b] border-2 border-[#38bdf8] rounded-lg px-2.5 py-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
              Altímetro · Meta {SUMMIT_METERS}m
            </div>
            <div className="font-mono font-black text-sm sm:text-base text-white tabular-nums leading-tight flex items-center gap-2">
              <span className="text-sky-300">Lucky: {luckyMeters}m</span>
              <span className="text-slate-500">·</span>
              <span className="text-amber-300">Fukuro: {fukuroMeters}m</span>
            </div>
          </div>

          {/* 3 Safety Carabiners */}
          <div
            className="bg-[#1e293b] border-2 border-slate-600 rounded-lg px-2.5 py-1 flex items-center gap-1.5"
            title={`Mosquetões de segurança: ${carabiners}/${MAX_CARABINERS}`}
          >
            <span className="hidden md:inline text-[10px] font-bold uppercase text-slate-300 mr-0.5">
              Mosquetões
            </span>
            {[0, 1, 2].map((idx) => (
              <CarabinerIcon key={idx} active={idx < carabiners} />
            ))}
          </div>

          {/* Chalk Super-Boost Meter (0/3 -> 3/3) */}
          <div
            className={`hidden sm:flex flex-col justify-center px-2.5 py-1 rounded-lg border-2 ${
              streak >= 2
                ? 'bg-amber-950/80 border-amber-400 text-amber-200'
                : 'bg-[#1e293b] border-slate-600 text-slate-200'
            }`}
          >
            <div className="text-[10px] font-extrabold uppercase tracking-wider">
              {streak >= 2 ? 'Super Impulso Pronto!' : `Magnésio ${streak}/3`}
            </div>
            <div className="mt-1 flex items-center gap-1">
              {[0, 1, 2].map((step) => (
                <span
                  key={step}
                  className={`h-2 w-5 rounded-sm ${
                    step < streak ? 'bg-[#ffb703]' : 'bg-slate-700'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Center: Ainu Geometric Banner with Active Challenge */}
        <div className="flex-1 min-w-[210px] max-w-md mx-auto bg-gradient-to-b from-[#1d3557] to-[#0f172a] border-2 border-[#ffb703] shadow-[0_0_16px_rgba(255,183,3,0.3)] rounded-xl px-3 py-1.5 text-center">
          <div className="flex items-center justify-center gap-2 text-[10px] font-extrabold uppercase tracking-wider text-[#fde047]">
            <span>ZONA {zone}/3</span>
            <span>·</span>
            <span>
              {zone === 1
                ? 'SOMA ALINHADA'
                : zone === 2
                ? 'SUBTRAÇÃO & VENTO'
                : 'FRAÇÃO DE QUANTIDADE'}
            </span>
          </div>
          <div className="text-sm sm:text-base font-black text-white leading-snug mt-0.5">
            <FractionMathText
              text={panelPrompt}
              size="sm"
              fractionClassName="text-[#7dd3fc] font-black"
              highlightFractions={false}
            />
          </div>
        </div>

        {/* Right: Exit */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              Som.click();
              onClose();
            }}
            className="min-h-[44px] min-w-[44px] px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <CloseCrossIcon size={13} />
            <span className="hidden sm:inline">Sair</span>
          </button>
        </div>
      </div>

      {/* Main Cliff Canvas Viewport */}
      <div className="relative flex-1 min-h-0 w-full flex items-center justify-center bg-[#091124] overflow-hidden">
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

        {/* Zone / Super-Boost Transient Banner */}
        <AnimatePresence>
          {bannerMsg && outcome === 'PLAYING' && (
            <motion.div
              key={bannerMsg}
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 bg-slate-950/90 border-2 border-[#38bdf8] text-sky-100 px-4 py-1.5 rounded-xl text-xs sm:text-sm font-bold shadow-xl text-center max-w-md"
            >
              {bannerMsg}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Zone 2 Wind Gust Warning Pill */}
        <AnimatePresence>
          {windWarningDir !== null && outcome === 'PLAYING' && (
            <motion.div
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 bg-sky-950/95 border-2 border-[#7dd3fc] text-white px-4 py-1.5 rounded-xl text-xs sm:text-sm font-black shadow-2xl flex items-center gap-2"
            >
              <span>{windWarningDir > 0 ? '►' : '◄'}</span>
              <span>RAJADA DE ASA DO FUKURO!</span>
              <span>{windWarningDir > 0 ? 'EMPURRA P/ DIREITA ►' : '◄ EMPURRA P/ ESQUERDA'}</span>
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
                  moveLane(-1);
                }}
                className="min-w-[60px] min-h-[52px] rounded-2xl bg-slate-900/90 border-2 border-sky-400 text-sky-200 font-black text-lg shadow-xl active:scale-95 touch-none"
              >
                ◄
              </button>
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  moveLane(1);
                }}
                className="min-w-[60px] min-h-[52px] rounded-2xl bg-slate-900/90 border-2 border-sky-400 text-sky-200 font-black text-lg shadow-xl active:scale-95 touch-none"
              >
                ►
              </button>
            </div>

            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                attemptGrabLane();
              }}
              className="pointer-events-auto min-h-[52px] min-w-[136px] px-5 py-3 rounded-2xl bg-[#ffb703] border-2 border-slate-950 text-slate-950 font-black text-sm tracking-wide shadow-xl active:scale-95 touch-none"
            >
              SALTAR / AGARRAR
            </button>
          </div>
        )}

        {/* Defeat Modal on the Cliff */}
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
                className="w-full max-w-md bg-[#f4e1c1] text-[#2b1a10] border-4 border-[#1e3a5f] rounded-2xl p-6 shadow-2xl text-center"
              >
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-sky-100 border-2 border-sky-600 text-sky-800 mb-3">
                  <SportScrollIcon biome="NEVE" size={26} />
                </div>
                <h3 className="text-xl font-black tracking-tight text-[#1e120a]">
                  {defeatReason === 'CARABINERS'
                    ? 'Todos os mosquetões se partiram!'
                    : 'Fukuro alcançou o cume primeiro!'}
                </h3>
                <p className="text-sm text-[#4a3222] mt-2 leading-relaxed">
                  Lucky atingiu <strong className="tabular-nums">{luckyMeters}m</strong> de{' '}
                  <strong className="tabular-nums">{SUMMIT_METERS}m</strong> na Zona {zone}/3.
                  Fique atento às subdivisões e garanta 3 acertos seguidos para o Super Impulso!
                </p>
                <div className="mt-3 px-3 py-2 rounded-lg bg-[#ead2aa] border border-[#b48a5a] text-xs font-bold text-[#3d2514]">
                  Dica da zona: {panelHint}
                </div>
                <div className="mt-5 flex flex-col sm:flex-row items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={handleRestartMatch}
                    className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl bg-sky-700 hover:bg-sky-600 text-white font-extrabold text-sm flex items-center justify-center gap-2 border-2 border-sky-950 shadow-md cursor-pointer"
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
                    Sair para a Montanha Nevada
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Victory & 3rd Sacred Scroll Ceremony */}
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
                <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[#1d3557] border-2 border-amber-400 text-amber-300 shadow-lg mb-3">
                  <SacredScrollIcon size={30} />
                </div>
                <div className="text-xs font-extrabold uppercase tracking-wider text-sky-900">
                  {alreadyHadFukuroScroll
                    ? 'Vitória Lendária no Penhasco Nevado'
                    : '3º Pergaminho Sagrado Desbloqueado'}
                </div>
                <h3 className="text-2xl font-black text-[#1e120a] mt-1">
                  Pergaminho da Montanha!
                </h3>
                <p className="text-sm text-[#4a3222] mt-2 leading-relaxed">
                  O sábio Fukuro curva as asas com respeito no cume nevado! A sua escalada precisa
                  acendeu o terceiro pedestal da Praça Central.
                </p>

                <div className="mt-4 grid grid-cols-2 gap-2 text-xs font-bold">
                  <div className="bg-[#ead2aa] border border-[#b48a5a] rounded-lg py-2 px-3 flex items-center justify-center gap-1.5">
                    <TrophyChaliceIcon size={15} className="text-amber-700" />
                    <span className="tabular-nums">300m (Fukuro {fukuroMeters}m)</span>
                  </div>
                  <div className="bg-[#ead2aa] border border-[#b48a5a] rounded-lg py-2 px-3 flex items-center justify-center gap-1.5">
                    <SacredFlameIcon size={15} className="text-sky-700" />
                    <span className="tabular-nums">Super Impulsos: {matchStats.superBoosts}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    Som.click();
                    onVictory({ flawless: carabiners === MAX_CARABINERS || matchStats.maxStreak >= 3 });
                  }}
                  className="mt-5 w-full min-h-[48px] px-6 py-3 rounded-xl bg-sky-700 hover:bg-sky-600 text-white font-black text-sm sm:text-base border-2 border-sky-950 shadow-lg cursor-pointer"
                >
                  {alreadyHadFukuroScroll
                    ? 'Voltar ao Cume Nevado'
                    : 'Receber Pergaminho & Voltar ao Cume'}
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom Controls Legend */}
      <div className="shrink-0 bg-[#0f172a] border-t border-[#1e3a5f] px-4 py-1.5 flex items-center justify-between text-[11px] text-sky-200/85">
        <span>
          {isTouch
            ? 'Toque direto no cristal da via desejada ou use ◄ / ► e SALTAR'
            : 'Mover via: A/D ou Setas · Saltar para cristal: W, Seta Cima, Espaço ou Clique direto na via'}
        </span>
        <span className="hidden sm:inline text-amber-300 font-semibold">
          3 acertos seguidos = Super Impulso Ainu (+40m) · Cristal errado: -15m e -1 mosquetão
        </span>
      </div>
    </div>
  );
};
