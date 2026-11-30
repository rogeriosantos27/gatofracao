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
  AudioSoundIcon,
  CloseCrossIcon,
  RetryBrushIcon,
  SacredScrollIcon,
  SportScrollIcon,
  TrophyChaliceIcon,
} from './GameIcons';

export interface YoichiArcheryMinigameProps {
  npc: NPC;
  isTouch?: boolean;
  onVictory: (options?: { stayOnIsland?: boolean; flawless?: boolean }) => void;
  onFractionSolved?: () => void;
  onClose: () => void;
}

type ArcheryPhase = 1 | 2 | 3;
type MatchOutcome = 'PLAYING' | 'PHASE_TRANSITION' | 'VICTORY' | 'DEFEAT';

interface BoatOption {
  label: string;
  isCorrect: boolean;
}

interface ArcheryRoundSpec {
  id: string;
  phase: ArcheryPhase;
  prompt: string;
  hint: string;
  options: [BoatOption, BoatOption, BoatOption];
  pearlBadge?: {
    favorableColor: string;
    otherColor: string;
    favorableCount: number;
    totalCount: number;
  };
}

interface BoatTargetEntity {
  id: number;
  lane: 0 | 1 | 2;
  x: number;
  baseY: number;
  y: number;
  vx: number;
  scale: number;
  bobPhase: number;
  label: string;
  isCorrect: boolean;
  hasGoldenFan: boolean;
  pearlBadge?: ArcheryRoundSpec['pearlBadge'];
  hitState: 'ACTIVE' | 'HIT_GOOD' | 'HIT_BAD';
  hitTimer: number;
  stuckArrowRelX: number;
  stuckArrowRelY: number;
  stuckArrowAngle: number;
}

interface ArrowProjectile {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  windAccel: number;
  isSolar: boolean;
  isSignal?: boolean;
  trail: { x: number; y: number }[];
  active: boolean;
}

interface BayParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  kind: 'splash' | 'spark' | 'petal' | 'confetti' | 'smoke';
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
const WATER_TOP_Y = 112;
const SHORE_Y = 382;
const LUCKY_Y = 426;
const LUCKY_MIN_X = 96;
const LUCKY_MAX_X = 636;
const MAX_QUIVER_LIVES = 3;
const TOTAL_TARGETS_TO_WIN = 9;
const GRAVITY = 270;
const MIN_ARROW_SPEED = 380;
const MAX_ARROW_SPEED = 880;
const MAX_CHARGE_SEC = 0.85;

const LANE_SPECS: readonly { baseY: number; scale: number; splashY: number }[] = [
  { baseY: 164, scale: 0.78, splashY: 178 },
  { baseY: 228, scale: 0.92, splashY: 244 },
  { baseY: 302, scale: 1.06, splashY: 320 },
];

const PHASE_1_POOL: ArcheryRoundSpec[] = [
  {
    id: 'p1_ratio_2_3',
    phase: 1,
    prompt: 'Razão 2 : 3 → 4 : ?',
    hint: 'Dobramos 2 para 4 (×2), então dobramos 3 para 6!',
    options: [
      { label: '6', isCorrect: true },
      { label: '4', isCorrect: false },
      { label: '8', isCorrect: false },
    ],
  },
  {
    id: 'p1_ratio_1_4',
    phase: 1,
    prompt: 'Razão 1 : 4 → 3 : ?',
    hint: 'Triplicando 1 para 3 (×3), multiplicamos 4 × 3 = 12!',
    options: [
      { label: '12', isCorrect: true },
      { label: '7', isCorrect: false },
      { label: '9', isCorrect: false },
    ],
  },
  {
    id: 'p1_simple_6_9',
    phase: 1,
    prompt: 'Forma simples de 6 : 9',
    hint: 'Divida 6 e 9 por 3 para achar a razão unitária: 2 : 3!',
    options: [
      { label: '2 : 3', isCorrect: true },
      { label: '1 : 3', isCorrect: false },
      { label: '3 : 4', isCorrect: false },
    ],
  },
  {
    id: 'p1_ratio_3_5',
    phase: 1,
    prompt: 'Razão 3 : 5 → 6 : ?',
    hint: 'De 3 para 6 multiplicamos por 2: 5 × 2 = 10!',
    options: [
      { label: '10', isCorrect: true },
      { label: '8', isCorrect: false },
      { label: '15', isCorrect: false },
    ],
  },
  {
    id: 'p1_simple_8_12',
    phase: 1,
    prompt: 'Forma simples de 8 : 12',
    hint: 'Divida ambos os números por 4: 8÷4 = 2 e 12÷4 = 3!',
    options: [
      { label: '2 : 3', isCorrect: true },
      { label: '4 : 5', isCorrect: false },
      { label: '1 : 2', isCorrect: false },
    ],
  },
];

const PHASE_2_POOL: ArcheryRoundSpec[] = [
  {
    id: 'p2_oar_3_4',
    phase: 2,
    prompt: '3/4 de um remo de 8 palmos',
    hint: '8 ÷ 4 = 2 palmos por parte; 2 × 3 = 6 palmos!',
    options: [
      { label: '6', isCorrect: true },
      { label: '4', isCorrect: false },
      { label: '7', isCorrect: false },
    ],
  },
  {
    id: 'p2_scale_1_2',
    phase: 2,
    prompt: 'Escala 1/2 de 10m',
    hint: 'Metade de 10 metros é exatamente 5m!',
    options: [
      { label: '5m', isCorrect: true },
      { label: '2m', isCorrect: false },
      { label: '8m', isCorrect: false },
    ],
  },
  {
    id: 'p2_scale_2_5',
    phase: 2,
    prompt: '2/5 de 15m',
    hint: '15 ÷ 5 = 3m por quinto; 3 × 2 = 6m!',
    options: [
      { label: '6m', isCorrect: true },
      { label: '5m', isCorrect: false },
      { label: '10m', isCorrect: false },
    ],
  },
  {
    id: 'p2_scale_3_5',
    phase: 2,
    prompt: '3/5 de uma vela de 10m',
    hint: '10 ÷ 5 = 2m; 3 partes dão 6m!',
    options: [
      { label: '6m', isCorrect: true },
      { label: '3m', isCorrect: false },
      { label: '8m', isCorrect: false },
    ],
  },
  {
    id: 'p2_scale_1_4',
    phase: 2,
    prompt: '1/4 de um mastro de 12m',
    hint: 'Divida 12 metros em 4 partes iguais: 12 ÷ 4 = 3m!',
    options: [
      { label: '3m', isCorrect: true },
      { label: '4m', isCorrect: false },
      { label: '6m', isCorrect: false },
    ],
  },
];

const PHASE_3_POOL: ArcheryRoundSpec[] = [
  {
    id: 'p3_pink_3_8',
    phase: 3,
    prompt: '3 rosadas em 8 pérolas',
    hint: '3 casos favoráveis sobre 8 possíveis = 3/8!',
    options: [
      { label: '3/8', isCorrect: true },
      { label: '3/5', isCorrect: false },
      { label: '5/8', isCorrect: false },
    ],
    pearlBadge: {
      favorableColor: '#ff8fab',
      otherColor: '#f8fafc',
      favorableCount: 3,
      totalCount: 8,
    },
  },
  {
    id: 'p3_gold_4_10',
    phase: 3,
    prompt: '4 douradas em 10 pérolas',
    hint: '4/10 simplificado por 2 equivale a 2/5!',
    options: [
      { label: '2/5', isCorrect: true },
      { label: '4/6', isCorrect: false },
      { label: '1/4', isCorrect: false },
    ],
    pearlBadge: {
      favorableColor: '#ffb703',
      otherColor: '#f8fafc',
      favorableCount: 4,
      totalCount: 10,
    },
  },
  {
    id: 'p3_nonwhite_6_12',
    phase: 3,
    prompt: 'Não-brancas: 6 de 12 pérolas',
    hint: '6 em 12 (6/12) simplifica exatamente para 1/2!',
    options: [
      { label: '1/2', isCorrect: true },
      { label: '1/3', isCorrect: false },
      { label: '3/4', isCorrect: false },
    ],
    pearlBadge: {
      favorableColor: '#00b4d8',
      otherColor: '#f8fafc',
      favorableCount: 6,
      totalCount: 12,
    },
  },
  {
    id: 'p3_ocean_2_6',
    phase: 3,
    prompt: '2 azuis em 6 pérolas',
    hint: '2/6 dividido por 2 em cima e embaixo dá 1/3!',
    options: [
      { label: '1/3', isCorrect: true },
      { label: '2/4', isCorrect: false },
      { label: '1/2', isCorrect: false },
    ],
    pearlBadge: {
      favorableColor: '#0077b6',
      otherColor: '#f8fafc',
      favorableCount: 2,
      totalCount: 6,
    },
  },
];

function shuffleArray<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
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

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

/**
 * Sintetizador Web Audio 16-bits exclusivo do duelo de Arquearia do Yoichi:
 * - Tensão contínua da corda do arco proporcional à carga
 * - Disparo seco (twang) + assobio aerodinâmico
 * - Impacto firme na palha/madeira (e brilho especial no Leque Dourado)
 * - Splash de água ao errar / desperdiçar flecha
 * - Fanfarra samurai pentatônica de vitória
 */
class YoichiAudioEngine {
  private drawOsc: OscillatorNode | null = null;
  private drawGain: GainNode | null = null;

  public startDraw(): void {
    if (Som.muted) return;
    const ctx = Som.getAudioContext();
    if (!ctx) return;
    this.stopDraw();

    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(128, ctx.currentTime);
      gain.gain.setValueAtTime(0.001, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.045, ctx.currentTime + 0.06);

      osc.connect(gain);
      gain.connect(Som.getSfxBus() ?? ctx.destination);
      osc.start();

      this.drawOsc = osc;
      this.drawGain = gain;
    } catch {
      // Ignore audio edge cases
    }
  }

  public updateDraw(charge: number): void {
    if (Som.muted) {
      this.stopDraw();
      return;
    }
    const ctx = Som.getAudioContext();
    if (!ctx || !this.drawOsc || !this.drawGain) return;
    try {
      const freq = 128 + clamp(charge, 0, 1) * 230;
      const vol = 0.03 + clamp(charge, 0, 1) * 0.045;
      this.drawOsc.frequency.setTargetAtTime(freq, ctx.currentTime, 0.025);
      this.drawGain.gain.setTargetAtTime(vol, ctx.currentTime, 0.025);
    } catch {
      // Ignore
    }
  }

  public stopDraw(): void {
    if (this.drawOsc) {
      try {
        this.drawOsc.stop();
        this.drawOsc.disconnect();
      } catch {
        // Ignore
      }
      this.drawOsc = null;
    }
    if (this.drawGain) {
      try {
        this.drawGain.disconnect();
      } catch {
        // Ignore
      }
      this.drawGain = null;
    }
  }

  public playRelease(isSolar: boolean): void {
    this.stopDraw();
    if (Som.muted) return;
    // Twang seco da corda yumi + assobio aerodinâmico
    Som.playTone(340, 'triangle', 0.14, 0.16, 105);
    Som.playNoise(0.24, 0.14, 'bandpass', 1750, 540);
    if (isSolar) {
      Som.playTone(880, 'sine', 0.22, 0.12, 1480);
      setTimeout(() => Som.playTone(1318.5, 'triangle', 0.18, 0.1, 1760), 45);
    }
  }

  public playTargetHit(isGoldenFan: boolean, streak: number): void {
    if (Som.muted) return;
    // Impacto seco na palha/madeira do alvo
    Som.playNoise(0.09, 0.18, 'lowpass', 950, 210);
    Som.playTone(210, 'triangle', 0.09, 0.16, 78);

    const mult = 1 + Math.min(4, Math.max(0, streak - 1)) * 0.05;
    setTimeout(() => Som.playTone(587.33 * mult, 'square', 0.09, 0.11), 35);
    setTimeout(() => Som.playTone(880 * mult, 'triangle', 0.14, 0.12), 95);
    if (isGoldenFan) {
      setTimeout(() => Som.playTone(1174.66, 'square', 0.16, 0.13), 155);
      setTimeout(() => Som.playTone(1567.98, 'sine', 0.28, 0.13), 220);
    }
  }

  public playWaterSplash(lostLife: boolean): void {
    if (Som.muted) return;
    // Splash agudo/borbulhante na água da baía
    Som.playNoise(0.32, 0.17, 'bandpass', 1400, 260);
    Som.playTone(320, 'sine', 0.12, 0.08, 120);
    if (lostLife) {
      setTimeout(() => Som.playTone(155, 'sawtooth', 0.19, 0.13, 86), 80);
    }
  }

  public playPhaseCue(): void {
    if (Som.muted) return;
    // Chamada de trompa samurai + taiko
    Som.playTone(110, 'triangle', 0.24, 0.16, 68);
    setTimeout(() => Som.playTone(587.33, 'triangle', 0.14, 0.11), 60);
    setTimeout(() => Som.playTone(783.99, 'square', 0.22, 0.11), 170);
  }

  public playSamuraiVictoryFanfare(): void {
    this.stopDraw();
    if (Som.muted) return;
    // Fanfarra samurai 16-bits (escala Yo pentatônica + taiko)
    const notes = [
      { f: 587.33, d: 0, dur: 0.12, type: 'square' as OscillatorType }, // D5
      { f: 659.25, d: 115, dur: 0.12, type: 'square' as OscillatorType }, // E5
      { f: 783.99, d: 230, dur: 0.14, type: 'square' as OscillatorType }, // G5
      { f: 880.0, d: 350, dur: 0.14, type: 'triangle' as OscillatorType }, // A5
      { f: 1174.66, d: 480, dur: 0.45, type: 'square' as OscillatorType }, // D6
    ];
    Som.playTone(98, 'triangle', 0.3, 0.16, 60);
    for (const n of notes) {
      setTimeout(() => Som.playTone(n.f, n.type, n.dur, 0.13), n.d);
    }
  }
}

export const YoichiArcheryMinigame: React.FC<YoichiArcheryMinigameProps> = ({
  npc,
  isTouch = false,
  onVictory,
  onFractionSolved,
  onClose,
}) => {
  const { isChampionDefeated, unlockScroll, settings, toggleMute: toggleGlobalMute } = useGameState();
  const reducedMotionRef = useRef(settings.accessibility.reducedMotion);
  reducedMotionRef.current = settings.accessibility.reducedMotion;
  const alreadyHadYoichiScroll = useMemo(() => isChampionDefeated('LAGO_LOTUS'), [isChampionDefeated]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<YoichiAudioEngine | null>(null);
  if (!audioRef.current) {
    audioRef.current = new YoichiAudioEngine();
  }

  const onFractionSolvedRef = useRef(onFractionSolved);
  onFractionSolvedRef.current = onFractionSolved;
  const unlockScrollRef = useRef(unlockScroll);
  unlockScrollRef.current = unlockScroll;

  // React HUD state
  const [outcome, setOutcome] = useState<MatchOutcome>('PLAYING');
  const [phase, setPhase] = useState<ArcheryPhase>(1);
  const [hits, setHits] = useState(0);
  const [lives, setLives] = useState(MAX_QUIVER_LIVES);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [shotsFired, setShotsFired] = useState(0);
  const [promptText, setPromptText] = useState('');
  const [hintText, setHintText] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [windSpeed, setWindSpeed] = useState(0); // negative = West (left), positive = East (right)
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);
  const [muted, setMuted] = useState(settings.audio.muted);
  useEffect(() => {
    setMuted(settings.audio.muted);
    if (settings.audio.muted) {
      audioRef.current?.stopDraw();
    }
  }, [settings.audio.muted]);

  const bannerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const roundTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const triggerBanner = useCallback((msg: string, ms: number = 2500) => {
    if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    setBannerMsg(msg);
    bannerTimerRef.current = setTimeout(() => {
      setBannerMsg(null);
    }, ms);
  }, []);

  // Mutable 60fps simulation state
  const simRef = useRef<{
    outcome: MatchOutcome;
    phase: ArcheryPhase;
    hits: number;
    lives: number;
    streak: number;
    bestStreak: number;
    shotsFired: number;
    invulnTimer: number;
    transitionTimer: number;
    nextPhaseTarget: ArcheryPhase;
    roundResolved: boolean;
    roundIndexInPhase: number;
    decks: {
      1: ArcheryRoundSpec[];
      2: ArcheryRoundSpec[];
      3: ArcheryRoundSpec[];
    };
    currentRound: ArcheryRoundSpec | null;
    windAccel: number;
    boats: BoatTargetEntity[];
    arrows: ArrowProjectile[];
    particles: BayParticle[];
    callouts: FloatingCallout[];
    nextEntityId: number;
    // Lucky state
    luckyX: number;
    aimAngle: number; // radians (-Math.PI*0.86 .. -Math.PI*0.14)
    isCharging: boolean;
    charge: number; // 0..1
    chargeDir: 1 | -1;
    recoilTimer: number;
    // Yoichi cliff state
    yoichiPoseTimer: number;
    // Keys held
    keys: {
      left: boolean;
      right: boolean;
      aimUp: boolean;
      aimDown: boolean;
      space: boolean;
    };
    timeSec: number;
    clouds: { x: number; y: number; w: number; speed: number }[];
  }>({
    outcome: 'PLAYING',
    phase: 1,
    hits: 0,
    lives: MAX_QUIVER_LIVES,
    streak: 0,
    bestStreak: 0,
    shotsFired: 0,
    invulnTimer: 0,
    transitionTimer: 0,
    nextPhaseTarget: 2,
    roundResolved: false,
    roundIndexInPhase: 0,
    decks: { 1: [], 2: [], 3: [] },
    currentRound: null,
    windAccel: 0,
    boats: [],
    arrows: [],
    particles: [],
    callouts: [],
    nextEntityId: 1,
    luckyX: 350,
    aimAngle: -Math.PI / 2,
    isCharging: false,
    charge: 0,
    chargeDir: 1,
    recoilTimer: 0,
    yoichiPoseTimer: 0,
    keys: { left: false, right: false, aimUp: false, aimDown: false, space: false },
    timeSec: 0,
    clouds: [
      { x: 90, y: 28, w: 72, speed: 6 },
      { x: 340, y: 46, w: 94, speed: 4.5 },
      { x: 610, y: 24, w: 66, speed: 7.5 },
    ],
  });

  const spawnParticles = useCallback(
    (
      x: number,
      y: number,
      color: string,
      kind: BayParticle['kind'],
      count: number,
      baseVy: number = -60
    ) => {
      const s = simRef.current;
      for (let i = 0; i < count; i++) {
        const ang = -Math.PI + Math.random() * Math.PI * 2;
        const spd =
          kind === 'confetti'
            ? 70 + Math.random() * 140
            : kind === 'splash'
            ? 45 + Math.random() * 95
            : 40 + Math.random() * 110;
        s.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd + baseVy,
          life: 0,
          maxLife: kind === 'confetti' ? 1.5 + Math.random() * 0.8 : 0.48 + Math.random() * 0.4,
          size: kind === 'confetti' ? 5 : kind === 'splash' ? 4 : 3 + Math.random() * 2,
          color,
          kind,
        });
      }
    },
    []
  );

  const spawnRound = useCallback(
    (targetPhase: ArcheryPhase, roundIdx: number, hitNumberOverall: number) => {
      const s = simRef.current;
      s.phase = targetPhase;
      s.roundIndexInPhase = roundIdx;
      s.roundResolved = false;
      setPhase(targetPhase);
      Som.setBossPhase(targetPhase);

      const deck = s.decks[targetPhase];
      const spec = deck[roundIdx % deck.length];
      s.currentRound = spec;
      setPromptText(spec.prompt);
      setHintText(spec.hint);

      // Compute sea breeze for phases 2 & 3
      let wind = 0;
      if (targetPhase === 2) {
        const dir = roundIdx % 2 === 0 ? 1 : -1;
        wind = dir * (82 + (roundIdx % 3) * 14);
      } else if (targetPhase === 3) {
        const dir = roundIdx % 2 === 0 ? -1 : 1;
        wind = dir * (104 + (roundIdx % 3) * 16);
      }
      s.windAccel = wind;
      setWindSpeed(wind);

      // Shuffle 3 options across the 3 parallel sea lanes
      const shuffledOpts = shuffleArray<BoatOption>(spec.options);
      const goRight = (hitNumberOverall + roundIdx) % 2 === 0;
      const baseSpeed = targetPhase === 1 ? 37 : targetPhase === 2 ? 44 : 51;
      const isGoldenClimax =
        targetPhase === 3 && (hitNumberOverall >= TOTAL_TARGETS_TO_WIN - 1 || s.streak >= 2);

      // Stagger x positions smoothly inside or right at entrance so all 3 boats are visible quickly
      const laneOffsets = goRight ? [-30, -92, -155] : [830, 892, 955];

      s.boats = shuffledOpts.map((opt, idx) => {
        const lane = idx as 0 | 1 | 2;
        const laneSpec = LANE_SPECS[lane];
        const speedVariance = idx === 1 ? 2 : idx === 2 ? -2 : 0;
        return {
          id: s.nextEntityId++,
          lane,
          x: laneOffsets[lane],
          baseY: laneSpec.baseY,
          y: laneSpec.baseY,
          vx: (goRight ? 1 : -1) * (baseSpeed + speedVariance),
          scale: laneSpec.scale,
          bobPhase: lane * 1.9 + Math.random() * 0.8,
          label: opt.label,
          isCorrect: opt.isCorrect,
          hasGoldenFan: opt.isCorrect && (targetPhase === 3 || isGoldenClimax),
          pearlBadge: spec.pearlBadge,
          hitState: 'ACTIVE',
          hitTimer: 0,
          stuckArrowRelX: 0,
          stuckArrowRelY: 0,
          stuckArrowAngle: 0,
        };
      });

      // Yoichi fires a golden signal arrow upward from his cliff
      s.yoichiPoseTimer = 0.7;
      s.arrows.push({
        id: s.nextEntityId++,
        x: 726,
        y: 318,
        vx: -26,
        vy: -380,
        angle: -Math.PI / 2,
        windAccel: 0,
        isSolar: true,
        isSignal: true,
        trail: [],
        active: true,
      });
    },
    []
  );

  const resetMatch = useCallback(() => {
    const s = simRef.current;
    if (roundTimerRef.current) {
      clearTimeout(roundTimerRef.current);
      roundTimerRef.current = null;
    }
    audioRef.current?.stopDraw();

    s.outcome = 'PLAYING';
    s.phase = 1;
    s.hits = 0;
    s.lives = MAX_QUIVER_LIVES;
    s.streak = 0;
    s.bestStreak = 0;
    s.shotsFired = 0;
    s.invulnTimer = 0;
    s.transitionTimer = 0;
    s.roundResolved = false;
    s.decks = {
      1: shuffleArray(PHASE_1_POOL),
      2: shuffleArray(PHASE_2_POOL),
      3: shuffleArray(PHASE_3_POOL),
    };
    s.arrows = [];
    s.particles = [];
    s.callouts = [];
    s.luckyX = 350;
    s.aimAngle = -Math.PI / 2;
    s.isCharging = false;
    s.charge = 0;
    s.chargeDir = 1;
    s.recoilTimer = 0;

    setOutcome('PLAYING');
    setPhase(1);
    setHits(0);
    setLives(MAX_QUIVER_LIVES);
    setStreak(0);
    setBestStreak(0);
    setShotsFired(0);
    setShowHint(false);

    spawnRound(1, 0, 0);
    triggerBanner('Fase 1: Mar Calmo! Mire no barco certo e segure para tensionar o arco!', 2800);
    audioRef.current?.playPhaseCue();
  }, [spawnRound, triggerBanner]);

  useEffect(() => {
    resetMatch();
    return () => {
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
      if (roundTimerRef.current) clearTimeout(roundTimerRef.current);
      audioRef.current?.stopDraw();
    };
  }, [resetMatch]);

  const handleRoundFailure = useCallback(
    (reason: 'ALVO ERRADO!' | 'BARCO ESCAPOU!', fxX: number, fxY: number) => {
      const s = simRef.current;
      if (s.outcome !== 'PLAYING' || s.roundResolved) return;

      s.roundResolved = true;
      s.invulnTimer = 0.85;
      s.streak = 0;
      s.lives = Math.max(0, s.lives - 1);
      setStreak(0);
      setLives(s.lives);

      audioRef.current?.playWaterSplash(true);
      spawnParticles(fxX, fxY, '#90e0ef', 'splash', 14, -95);
      spawnParticles(fxX, fxY, '#ffffff', 'splash', 6, -110);

      s.callouts.push({
        x: clamp(fxX, 90, LOGICAL_W - 90),
        y: clamp(fxY - 22, 130, 360),
        text: reason,
        color: '#fda4af',
        life: 0,
        maxLife: 1.1,
      });

      if (s.lives <= 0) {
        s.outcome = 'DEFEAT';
        setOutcome('DEFEAT');
        audioRef.current?.stopDraw();
        return;
      }

      triggerBanner(
        reason === 'ALVO ERRADO!'
          ? 'Flecha errada partiu na água! Perdeu 1 flecha da aljava!'
          : 'O barco alvo escapou da baía! Perdeu 1 flecha da aljava!',
        2000
      );

      if (roundTimerRef.current) clearTimeout(roundTimerRef.current);
      roundTimerRef.current = setTimeout(() => {
        const cur = simRef.current;
        if (cur.outcome === 'PLAYING') {
          spawnRound(cur.phase, cur.roundIndexInPhase + 1, cur.hits);
        }
      }, 780);
    },
    [spawnParticles, spawnRound, triggerBanner]
  );

  const handleCorrectBoatHit = useCallback(
    (boat: BoatTargetEntity, arrow: ArrowProjectile) => {
      const s = simRef.current;
      if (s.outcome !== 'PLAYING' || s.roundResolved) return;

      s.roundResolved = true;
      boat.hitState = 'HIT_GOOD';
      boat.hitTimer = 0;
      boat.stuckArrowRelX = clamp(arrow.x - boat.x, -26, 26);
      boat.stuckArrowRelY = clamp(arrow.y - boat.y, -48, 6);
      boat.stuckArrowAngle = arrow.angle;

      s.hits += 1;
      s.streak += 1;
      s.bestStreak = Math.max(s.bestStreak, s.streak);
      s.yoichiPoseTimer = 0.85;

      setHits(s.hits);
      setStreak(s.streak);
      setBestStreak(s.bestStreak);
      onFractionSolvedRef.current?.();

      const hitGoldenFan = boat.hasGoldenFan && (arrow.isSolar || s.phase === 3);
      audioRef.current?.playTargetHit(hitGoldenFan, s.streak);

      spawnParticles(
        arrow.x,
        arrow.y,
        hitGoldenFan ? '#fde047' : '#ffb703',
        'spark',
        hitGoldenFan ? 22 : 14,
        -80
      );
      if (hitGoldenFan) {
        spawnParticles(arrow.x, arrow.y, '#dc2626', 'petal', 10, -70);
      }

      s.callouts.push({
        x: boat.x,
        y: boat.y - 54 * boat.scale,
        text: hitGoldenFan ? 'LEQUE DOURADO!' : s.streak >= 2 ? 'FLECHA SOLAR!' : 'ACERTOU!',
        color: hitGoldenFan ? '#fde047' : '#86efac',
        life: 0,
        maxLife: 1.15,
      });

      if (s.hits === 2) {
        triggerBanner('2 Acertos seguidos! Flecha Solar Perfurante carregada (ignora o vento)!', 2400);
      }

      if (s.hits >= TOTAL_TARGETS_TO_WIN) {
        s.outcome = 'VICTORY';
        setOutcome('VICTORY');
        unlockScrollRef.current('yoichi');
        audioRef.current?.playSamuraiVictoryFanfare();
        spawnParticles(LOGICAL_W / 2, 180, '#fde047', 'confetti', 36, -120);
        spawnParticles(LOGICAL_W / 2, 180, '#14b8a6', 'confetti', 24, -100);
        return;
      }

      // Check phase transitions at 3 hits and 6 hits
      if (s.hits === 3 && s.phase === 1) {
        s.outcome = 'PHASE_TRANSITION';
        s.transitionTimer = 2.0;
        s.nextPhaseTarget = 2;
        setOutcome('PHASE_TRANSITION');
        triggerBanner('Fase 1 Completa! Brisa marítima chegando para a Fase 2!', 2000);
        audioRef.current?.playPhaseCue();
        return;
      }

      if (s.hits === 6 && s.phase === 2) {
        s.outcome = 'PHASE_TRANSITION';
        s.transitionTimer = 2.1;
        s.nextPhaseTarget = 3;
        setOutcome('PHASE_TRANSITION');
        triggerBanner('Fase 2 Completa! Rumo ao Leque Dourado na Fase 3!', 2100);
        audioRef.current?.playPhaseCue();
        return;
      }

      if (roundTimerRef.current) clearTimeout(roundTimerRef.current);
      roundTimerRef.current = setTimeout(() => {
        const cur = simRef.current;
        if (cur.outcome === 'PLAYING') {
          spawnRound(cur.phase, cur.roundIndexInPhase + 1, cur.hits);
        }
      }, 720);
    },
    [spawnParticles, spawnRound, triggerBanner]
  );

  const fireArrow = useCallback(() => {
    const s = simRef.current;
    if (!s.isCharging) return;
    s.isCharging = false;

    const finalCharge = Math.max(0.18, s.charge);
    s.charge = 0;

    if (s.outcome !== 'PLAYING') {
      audioRef.current?.stopDraw();
      return;
    }

    const isSolar = s.streak >= 2;
    const speed = MIN_ARROW_SPEED + (MAX_ARROW_SPEED - MIN_ARROW_SPEED) * finalCharge;
    const muzzleX = s.luckyX + Math.cos(s.aimAngle) * 20;
    const muzzleY = LUCKY_Y - 22 + Math.sin(s.aimAngle) * 20;

    s.arrows.push({
      id: s.nextEntityId++,
      x: muzzleX,
      y: muzzleY,
      vx: Math.cos(s.aimAngle) * speed,
      vy: Math.sin(s.aimAngle) * speed,
      angle: s.aimAngle,
      windAccel: isSolar ? 0 : s.windAccel,
      isSolar,
      trail: [],
      active: true,
    });

    s.recoilTimer = 0.22;
    s.shotsFired += 1;
    setShotsFired(s.shotsFired);
    audioRef.current?.playRelease(isSolar);
    triggerHaptic(isSolar ? 18 : 12, reducedMotionRef.current);
  }, []);

  const beginCharging = useCallback(() => {
    const s = simRef.current;
    if (s.outcome !== 'PLAYING' || s.isCharging) return;
    s.isCharging = true;
    s.charge = 0.14;
    s.chargeDir = 1;
    audioRef.current?.startDraw();
    triggerHaptic(8, reducedMotionRef.current);
  }, []);

  // Keyboard bindings
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        audioRef.current?.stopDraw();
        onClose();
        return;
      }

      const s = simRef.current;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        s.keys.left = true;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        s.keys.right = true;
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        s.keys.aimUp = true;
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        s.keys.aimDown = true;
      } else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        if (!s.keys.space) {
          s.keys.space = true;
          beginCharging();
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const s = simRef.current;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        s.keys.left = false;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        s.keys.right = false;
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        s.keys.aimUp = false;
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        s.keys.aimDown = false;
      } else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        if (s.keys.space) {
          s.keys.space = false;
          fireArrow();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [beginCharging, fireArrow, onClose]);

  const updateAimFromPointer = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cx = ((clientX - rect.left) / rect.width) * LOGICAL_W;
    const cy = ((clientY - rect.top) / rect.height) * LOGICAL_H;

    const s = simRef.current;
    const bowX = s.luckyX;
    const bowY = LUCKY_Y - 22;
    const dx = cx - bowX;
    const dy = Math.min(-24, cy - bowY);
    s.aimAngle = clamp(Math.atan2(dy, dx), -Math.PI * 0.87, -Math.PI * 0.13);
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (simRef.current.outcome !== 'PLAYING') return;
    updateAimFromPointer(e.clientX, e.clientY);
    beginCharging();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events
    }
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (simRef.current.outcome !== 'PLAYING') return;
    updateAimFromPointer(e.clientX, e.clientY);
  };

  const handleCanvasPointerUp = () => {
    if (simRef.current.isCharging) {
      fireArrow();
    }
  };

  // Main 60 FPS Canvas Animation & Ballistics Loop
  useEffect(() => {
    let rafId = 0;
    let prevTime = performance.now();

    const drawStage = (ctx: CanvasRenderingContext2D) => {
      const s = simRef.current;
      const t = s.timeSec;
      ctx.imageSmoothingEnabled = false;

      // 1. Golden-hour Bay Sky
      const skyGrad = ctx.createLinearGradient(0, 0, 0, WATER_TOP_Y);
      skyGrad.addColorStop(0, '#023e8a');
      skyGrad.addColorStop(0.5, '#0077b6');
      skyGrad.addColorStop(0.85, '#f4a261');
      skyGrad.addColorStop(1, '#ffd166');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, LOGICAL_W, WATER_TOP_Y);

      // Sun & shimmering horizon aura
      px(ctx, 132, 46, 36, 36, '#fde047');
      px(ctx, 138, 52, 24, 24, '#fef9c3');
      px(ctx, 118, 92, 64, 8, 'rgba(253, 224, 71, 0.35)');

      // Drifting pixel clouds
      for (const c of s.clouds) {
        const cx = Math.floor(c.x);
        const cy = Math.floor(c.y);
        px(ctx, cx, cy + 6, c.w, 10, '#fff3e0');
        px(ctx, cx + 10, cy, c.w - 20, 8, '#ffffff');
      }

      // Distant Coastal Headland Silhouettes & Pine Cliffs
      px(ctx, 0, 84, 210, 28, '#1b4332');
      px(ctx, 20, 74, 110, 14, '#2d6a4f');
      px(ctx, 560, 80, 240, 32, '#1b4332');
      px(ctx, 640, 68, 160, 18, '#2d6a4f');
      // Distant Vermilion Torii gate silhouette on left cape
      px(ctx, 56, 62, 26, 3, '#b91c1c');
      px(ctx, 60, 66, 18, 2, '#b91c1c');
      px(ctx, 61, 65, 3, 12, '#b91c1c');
      px(ctx, 74, 65, 3, 12, '#b91c1c');

      // 2. Animated Blue Bay Waters (#0077b6, #00b4d8, #90e0ef)
      px(ctx, 0, WATER_TOP_Y, LOGICAL_W, 88, '#0077b6');
      px(ctx, 0, WATER_TOP_Y + 88, LOGICAL_W, 92, '#0096c7');
      px(ctx, 0, WATER_TOP_Y + 180, LOGICAL_W, 92, '#00b4d8');

      // Sun shimmer column on water
      for (let row = 0; row < 12; row++) {
        const sy = WATER_TOP_Y + 6 + row * 18;
        const wobble = Math.round(Math.sin(t * 3 + row) * 8);
        const w = Math.max(12, 46 - row * 2);
        px(ctx, 150 - w / 2 + wobble, sy, w, 3, 'rgba(254, 240, 138, 0.48)');
      }

      // Animated pixel wave crests across the bay
      const waveHeight = s.phase === 3 ? 5 : s.phase === 2 ? 3 : 2;
      for (let lane = 0; lane < 7; lane++) {
        const wy = WATER_TOP_Y + 18 + lane * 36;
        const speed = (lane % 2 === 0 ? 1 : -1) * (16 + s.phase * 7);
        for (let wx = -40; wx < LOGICAL_W + 40; wx += 48) {
          const shift = ((wx + t * speed) % (LOGICAL_W + 80)) - 40;
          const crestY = wy + Math.round(Math.sin(t * 3.2 + wx * 0.05 + lane) * waveHeight);
          px(ctx, shift, crestY, 22, 3, '#90e0ef');
          px(ctx, shift + 4, crestY - 1, 12, 2, '#caf0f8');
        }
      }

      // 3. Draw Boats Sorted by Lane (Far -> Mid -> Near)
      const sortedBoats = [...s.boats].sort((a, b) => a.lane - b.lane);
      for (const boat of sortedBoats) {
        drawWasenBoatWithTarget(ctx, boat, t, s.phase);
      }

      // 4. Shoreline Sand & Washing Foam (#e9c46a, #f4d35e)
      px(ctx, 0, SHORE_Y - 6, LOGICAL_W, 12, '#90e0ef');
      for (let fx = 0; fx < LOGICAL_W; fx += 24) {
        const foamOffset = Math.round(Math.sin(t * 2.8 + fx * 0.08) * 3);
        px(ctx, fx, SHORE_Y - 2 + foamOffset, 18, 4, '#caf0f8');
      }
      px(ctx, 0, SHORE_Y + 4, LOGICAL_W, LOGICAL_H - SHORE_Y, '#e9c46a');
      px(ctx, 0, SHORE_Y + 4, LOGICAL_W, 12, '#f4d35e');
      px(ctx, 0, SHORE_Y + 40, LOGICAL_W, LOGICAL_H - (SHORE_Y + 40), '#d4a373');
      // Decorative beach pebbles & wooden pier posts on left
      px(ctx, 36, SHORE_Y + 24, 14, 6, '#9c6644');
      px(ctx, 42, SHORE_Y + 8, 6, 20, '#7f5539');
      px(ctx, 210, SHORE_Y + 56, 8, 5, '#a98467');
      px(ctx, 480, SHORE_Y + 62, 10, 5, '#a98467');

      // 5. Coastal Cliff & Champion Yoichi on Right Side
      drawYoichiCliff(ctx, t, s.yoichiPoseTimer, s.windAccel, s.phase);

      // 6. Ballistic Aim Preview & Rainbow Charge Gauge & Lucky with Yumi Bow
      drawLuckyArcher(
        ctx,
        s.luckyX,
        LUCKY_Y,
        s.aimAngle,
        s.isCharging ? s.charge : 0,
        s.isCharging,
        s.recoilTimer,
        s.streak >= 2,
        s.invulnTimer > 0 && Math.floor(t * 16) % 2 === 0,
        t
      );

      // 7. Active Flying Arrows
      for (const arr of s.arrows) {
        drawFlyingArrow(ctx, arr);
      }

      // 8. Wind Petals / Sea Spray Streaks in Phases 2 & 3
      if (Math.abs(s.windAccel) > 1) {
        const dir = s.windAccel > 0 ? 1 : -1;
        for (let i = 0; i < 14; i++) {
          const pxPos =
            (((i * 97 + t * dir * (Math.abs(s.windAccel) * 1.45)) % LOGICAL_W) + LOGICAL_W) %
            LOGICAL_W;
          const pyPos = 105 + ((i * 37 + Math.sin(t * 3 + i) * 14) % 270);
          px(ctx, pxPos, pyPos, 6, 2, i % 3 === 0 ? '#ffc2d1' : '#e0f2fe');
        }
      }

      // 9. Particles (Splashes, Golden Sparks, Confetti)
      for (const p of s.particles) {
        const alpha = clamp(1 - p.life / p.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = alpha;
        px(ctx, p.x - p.size / 2, p.y - p.size / 2, p.size, p.size, p.color);
        ctx.restore();
      }

      // 10. Floating Judgement Callouts
      for (const c of s.callouts) {
        const alpha = clamp(1 - c.life / c.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = 'bold 14px monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#0f172a';
        ctx.fillText(c.text, Math.round(c.x) + 1, Math.round(c.y) + 1);
        ctx.fillStyle = c.color;
        ctx.fillText(c.text, Math.round(c.x), Math.round(c.y));
        ctx.restore();
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - prevTime) / 1000);
      prevTime = now;
      const s = simRef.current;
      s.timeSec += dt;

      // Clouds
      for (const c of s.clouds) {
        c.x += c.speed * dt;
        if (c.x > LOGICAL_W + 40) c.x = -c.w - 30;
      }

      // Timers
      if (s.invulnTimer > 0) s.invulnTimer = Math.max(0, s.invulnTimer - dt);
      if (s.recoilTimer > 0) s.recoilTimer = Math.max(0, s.recoilTimer - dt);
      if (s.yoichiPoseTimer > 0) s.yoichiPoseTimer = Math.max(0, s.yoichiPoseTimer - dt);

      // Update Particles & Callouts
      for (let i = s.particles.length - 1; i >= 0; i--) {
        const p = s.particles[i];
        p.life += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.kind === 'splash' || p.kind === 'confetti') {
          p.vy += 260 * dt;
        }
        if (p.life >= p.maxLife) s.particles.splice(i, 1);
      }

      for (let i = s.callouts.length - 1; i >= 0; i--) {
        const c = s.callouts[i];
        c.life += dt;
        c.y -= 28 * dt;
        if (c.life >= c.maxLife) s.callouts.splice(i, 1);
      }

      if (s.outcome === 'PLAYING') {
        // Lucky movement & keyboard aiming
        const moveSpeed = 240;
        if (s.keys.left) s.luckyX -= moveSpeed * dt;
        if (s.keys.right) s.luckyX += moveSpeed * dt;
        s.luckyX = clamp(s.luckyX, LUCKY_MIN_X, LUCKY_MAX_X);

        const aimRotSpeed = 1.45;
        if (s.keys.aimUp) s.aimAngle -= aimRotSpeed * dt;
        if (s.keys.aimDown) s.aimAngle += aimRotSpeed * dt;
        s.aimAngle = clamp(s.aimAngle, -Math.PI * 0.87, -Math.PI * 0.13);

        // Bowstring tension charging
        if (s.isCharging) {
          s.charge += (s.chargeDir * dt) / MAX_CHARGE_SEC;
          if (s.charge >= 1) {
            s.charge = 1;
            s.chargeDir = -1;
          } else if (s.charge <= 0.25 && s.chargeDir === -1) {
            s.charge = 0.25;
            s.chargeDir = 1;
          }
          audioRef.current?.updateDraw(s.charge);
        }

        // Move Boats & Check Escapes
        const bobAmp = s.phase === 3 ? 8 : s.phase === 2 ? 4 : 2;
        let correctBoatEscaped = false;
        let escapedPos = { x: 400, y: 240 };

        for (const boat of s.boats) {
          if (boat.hitState !== 'ACTIVE') {
            boat.hitTimer += dt;
          }
          boat.x += boat.vx * dt;
          boat.y = boat.baseY + Math.sin(s.timeSec * (2.2 + s.phase * 0.7) + boat.bobPhase) * bobAmp;

          if (!s.roundResolved && boat.isCorrect) {
            if ((boat.vx > 0 && boat.x > LOGICAL_W + 78) || (boat.vx < 0 && boat.x < -78)) {
              correctBoatEscaped = true;
              escapedPos = { x: clamp(boat.x, 80, LOGICAL_W - 80), y: boat.y };
            }
          }
        }

        if (correctBoatEscaped) {
          handleRoundFailure('BARCO ESCAPOU!', escapedPos.x, escapedPos.y);
        }

        // Update Arrows & Collisions
        for (let i = s.arrows.length - 1; i >= 0; i--) {
          const arr = s.arrows[i];
          if (!arr.active) {
            s.arrows.splice(i, 1);
            continue;
          }

          arr.trail.push({ x: arr.x, y: arr.y });
          if (arr.trail.length > 9) arr.trail.shift();

          arr.vx += arr.windAccel * dt;
          arr.vy += GRAVITY * dt;
          arr.x += arr.vx * dt;
          arr.y += arr.vy * dt;
          arr.angle = Math.atan2(arr.vy, arr.vx);

          if (arr.isSignal) {
            if (arr.y < -40 || arr.y > SHORE_Y) {
              arr.active = false;
            }
            continue;
          }

          // Check Boat Target Hits (generous sail + straw target + fan mast zone)
          let hitBoat: BoatTargetEntity | null = null;
          if (!s.roundResolved) {
            for (const boat of s.boats) {
              if (boat.hitState !== 'ACTIVE') continue;
              const hw = 42 * boat.scale;
              const top = boat.y - 68 * boat.scale;
              const bot = boat.y + 12 * boat.scale;
              if (
                arr.x >= boat.x - hw &&
                arr.x <= boat.x + hw &&
                arr.y >= top &&
                arr.y <= bot
              ) {
                hitBoat = boat;
                break;
              }
            }
          }

          if (hitBoat) {
            arr.active = false;
            if (hitBoat.isCorrect) {
              handleCorrectBoatHit(hitBoat, arr);
            } else {
              hitBoat.hitState = 'HIT_BAD';
              handleRoundFailure('ALVO ERRADO!', arr.x, arr.y);
            }
            continue;
          }

          // Missed arrow hits the bay water after peaking or goes offscreen
          if (arr.vy > 0 && arr.y >= SHORE_Y - 20) {
            arr.active = false;
            audioRef.current?.playWaterSplash(false);
            spawnParticles(arr.x, SHORE_Y - 18, '#caf0f8', 'splash', 10, -80);
            s.callouts.push({
              x: clamp(arr.x, 70, LOGICAL_W - 70),
              y: SHORE_Y - 34,
              text: 'SPLASH!',
              color: '#bae6fd',
              life: 0,
              maxLife: 0.75,
            });
          } else if (arr.x < -60 || arr.x > LOGICAL_W + 60 || arr.y < -120 || arr.y > LOGICAL_H + 40) {
            arr.active = false;
          }
        }
      } else if (s.outcome === 'PHASE_TRANSITION') {
        s.transitionTimer -= dt;
        if (s.transitionTimer <= 0) {
          s.outcome = 'PLAYING';
          setOutcome('PLAYING');
          spawnRound(s.nextPhaseTarget, 0, s.hits);
          triggerBanner(
            s.nextPhaseTarget === 2
              ? 'Fase 2: Escalas Fracionárias & Brisa! Observe a Biruta de Vento!'
              : 'Fase 3: Probabilidade & O Leque Dourado de Yoichi!',
            2700
          );
        }
      } else if (s.outcome === 'VICTORY') {
        if (Math.random() < 0.22) {
          spawnParticles(
            120 + Math.random() * 560,
            70 + Math.random() * 140,
            Math.random() < 0.5 ? '#fde047' : '#38bdf8',
            'confetti',
            2,
            -40
          );
        }
      }

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (ctx) {
        drawStage(ctx);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [handleCorrectBoatHit, handleRoundFailure, spawnParticles, spawnRound, triggerBanner]);

  const toggleMute = () => {
    const next = toggleGlobalMute();
    setMuted(next);
    if (next) {
      audioRef.current?.stopDraw();
    }
  };

  const phaseLabel =
    phase === 1
      ? 'Fase 1/3 · Razões e Proporções'
      : phase === 2
      ? 'Fase 2/3 · Escalas & Brisa'
      : 'Fase 3/3 · Probabilidade & Leque';

  const windDirLabel =
    Math.abs(windSpeed) < 2
      ? 'Mar Calmo'
      : windSpeed > 0
      ? `Leste → ${Math.round(Math.abs(windSpeed) / 10)} nós`
      : `← Oeste ${Math.round(Math.abs(windSpeed) / 10)} nós`;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[#031d33] text-white select-none overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label={`Desafio do Campeão ${npc.nome}`}
    >
      {/* Top 16-bit HUD */}
      <div className="shrink-0 bg-[#052742] border-b-2 border-[#facc15]/60 px-3 sm:px-5 py-2 flex flex-wrap items-center justify-between gap-2 shadow-lg">
        {/* Left: Quiver of Precision (3 Arrows) + Hits Counter + Solar Streak */}
        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          <div>
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
              {phaseLabel}
            </div>
            <div className="mt-0.5 flex items-center gap-1.5">
              <div className="w-24 h-2 bg-[#021424] rounded-sm overflow-hidden border border-amber-600/80">
                <div
                  className="h-full bg-gradient-to-r from-[#14b8a6] to-[#fde047] transition-all duration-300"
                  style={{
                    width: `${Math.min(100, Math.round((hits / TOTAL_TARGETS_TO_WIN) * 100))}%`,
                  }}
                />
              </div>
              <span className="text-[11px] font-black text-amber-200 tabular-nums">
                {hits}/{TOTAL_TARGETS_TO_WIN}
              </span>
            </div>
          </div>

          {/* Aljava de Precisão (3 flechas de vida) */}
          <div
            className="flex items-center gap-1.5 bg-[#02182b] border border-cyan-700/80 rounded-lg px-2 py-1"
            aria-label={`Aljava de Precisão: ${lives} de ${MAX_QUIVER_LIVES} flechas restantes`}
          >
            {Array.from({ length: MAX_QUIVER_LIVES }).map((_, idx) => {
              const active = idx < lives;
              return (
                <svg
                  key={idx}
                  viewBox="0 0 10 18"
                  className={`w-3 h-5 transition-opacity ${active ? 'opacity-100' : 'opacity-25'}`}
                  shapeRendering="crispEdges"
                  aria-hidden="true"
                >
                  <rect x="4" y="4" width="2" height="12" fill={active ? '#d4a373' : '#475569'} />
                  <polygon points="5,0 2,5 8,5" fill={active ? '#fde047' : '#64748b'} />
                  <rect x="2" y="14" width="2" height="3" fill={active ? '#ef4444' : '#334155'} />
                  <rect x="6" y="14" width="2" height="3" fill={active ? '#f8fafc' : '#334155'} />
                </svg>
              );
            })}
          </div>

          {/* Streak / Flecha Solar */}
          <div
            className={`rounded-lg px-2 py-1 text-center border ${
              streak >= 2
                ? 'bg-amber-950/90 border-[#fde047] shadow-[0_0_10px_rgba(253,224,71,0.5)]'
                : 'bg-[#02182b] border-amber-500/60'
            }`}
          >
            <div className="text-[9px] uppercase font-bold text-amber-300 leading-none">
              {streak >= 2 ? 'SOLAR!' : 'Combo'}
            </div>
            <div className="text-xs font-black text-white tabular-nums leading-tight">
              x{streak}
            </div>
          </div>
        </div>

        {/* Center: Pergaminho de Alvo Central */}
        <div className="flex-1 min-w-[220px] max-w-lg mx-auto bg-gradient-to-b from-[#0a3c5c] to-[#052338] border-2 border-[#fde047] shadow-[0_0_14px_rgba(253,224,71,0.22)] rounded-xl px-3 py-1.5 text-center">
          <div className="flex items-center justify-center gap-2">
            <div className="text-sm sm:text-base font-black text-white leading-snug">
              <FractionMathText
                text={promptText}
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
              className="min-h-[36px] sm:min-h-[40px] px-2.5 py-1 rounded bg-cyan-900/80 hover:bg-cyan-800 border border-cyan-400/70 text-[10px] font-bold text-cyan-100 cursor-pointer shrink-0"
            >
              {showHint ? 'Ocultar' : 'Dica'}
            </button>
          </div>
          {showHint && (
            <div className="text-[11px] text-amber-100/95 mt-0.5 leading-tight">{hintText}</div>
          )}
        </div>

        {/* Right: Biruta de Vento Marítimo + Audio Mute + Exit */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="bg-[#02182b] border border-cyan-600/80 rounded-lg px-2.5 py-1 flex items-center gap-1.5">
            <span className="text-[10px] font-bold uppercase text-cyan-300">Vento:</span>
            <span
              className={`text-xs font-black tabular-nums ${
                Math.abs(windSpeed) < 2 ? 'text-emerald-300' : 'text-amber-200'
              }`}
            >
              {windDirLabel}
            </span>
          </div>

          <button
            type="button"
            onClick={toggleMute}
            className="min-h-[44px] min-w-[44px] px-2.5 py-1.5 rounded-lg bg-[#083354] hover:bg-[#0d4a75] border border-cyan-600 text-cyan-100 text-xs font-bold flex items-center justify-center cursor-pointer"
            title={muted ? 'Ativar áudio' : 'Silenciar áudio'}
            aria-label={muted ? 'Ativar áudio' : 'Silenciar áudio'}
          >
            <AudioSoundIcon size={15} muted={muted} />
          </button>

          <button
            type="button"
            onClick={() => {
              Som.click();
              audioRef.current?.stopDraw();
              onClose();
            }}
            className="min-h-[44px] min-w-[44px] px-3 py-1.5 rounded-lg bg-[#083354] hover:bg-[#0d4a75] border border-rose-500/70 text-rose-100 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <CloseCrossIcon size={13} />
            <span className="hidden sm:inline">Sair</span>
          </button>
        </div>
      </div>

      {/* Main Coastal Archery Canvas Viewport */}
      <div className="relative flex-1 min-h-0 w-full flex items-center justify-center bg-[#02182b] overflow-hidden">
        <canvas
          ref={canvasRef}
          width={LOGICAL_W}
          height={LOGICAL_H}
          onPointerDown={handleCanvasPointerDown}
          onPointerMove={handleCanvasPointerMove}
          onPointerUp={handleCanvasPointerUp}
          onPointerCancel={handleCanvasPointerUp}
          onLostPointerCapture={handleCanvasPointerUp}
          className="w-full h-full object-contain cursor-crosshair touch-none [image-rendering:pixelated]"
        />

        {/* Transient Phase / Wind / Streak Banner */}
        <AnimatePresence>
          {bannerMsg && (outcome === 'PLAYING' || outcome === 'PHASE_TRANSITION') && (
            <motion.div
              key={bannerMsg}
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 bg-[#052338]/95 border-2 border-[#fde047] text-amber-100 px-4 py-1.5 rounded-xl text-xs sm:text-sm font-bold shadow-xl text-center max-w-lg"
            >
              {bannerMsg}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Mobile / Touch Movement & Bow Controls */}
        {isTouch && outcome === 'PLAYING' && (
          <div className="absolute bottom-3 left-3 right-3 z-10 flex items-center justify-between pointer-events-none">
            <div className="flex items-center gap-2 pointer-events-auto">
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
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
                aria-label="Mover Lucky para a esquerda"
                className="min-h-[48px] min-w-[52px] rounded-xl bg-[#052338]/90 border-2 border-cyan-400 text-white font-black text-base shadow-lg active:scale-95 touch-none"
              >
                ←
              </button>
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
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
                aria-label="Mover Lucky para a direita"
                className="min-h-[48px] min-w-[52px] rounded-xl bg-[#052338]/90 border-2 border-cyan-400 text-white font-black text-base shadow-lg active:scale-95 touch-none"
              >
                →
              </button>
            </div>

            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                beginCharging();
              }}
              onPointerUp={(e) => {
                e.stopPropagation();
                fireArrow();
              }}
              onPointerCancel={handleCanvasPointerUp}
              onPointerLeave={handleCanvasPointerUp}
              className="pointer-events-auto min-h-[48px] px-4 py-2 rounded-2xl bg-gradient-to-b from-[#fde047] to-[#f59e0b] border-2 border-[#422006] text-[#1e1b18] font-black text-sm shadow-xl active:scale-95 touch-none"
            >
              SEGURAR & ATIRAR
            </button>
          </div>
        )}

        {/* Defeat Modal */}
        <AnimatePresence>
          {outcome === 'DEFEAT' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-950/80 backdrop-blur-[2px] flex items-center justify-center p-4 z-20"
            >
              <motion.div
                initial={{ scale: 0.9, y: 12 }}
                animate={{ scale: 1, y: 0 }}
                className="w-full max-w-md bg-[#f4e1c1] text-[#1e293b] border-4 border-[#0284c7] rounded-2xl p-6 shadow-2xl text-center"
              >
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-teal-100 border-2 border-teal-700 text-teal-800 mb-3">
                  <SportScrollIcon biome="LAGO_LOTUS" size={26} />
                </div>
                <h3 className="text-xl font-black tracking-tight text-[#0f172a]">
                  Aljava Vazia!
                </h3>
                <p className="text-sm text-[#334155] mt-2 leading-relaxed">
                  As 3 flechas de precisão partiram na baía durante a Fase {phase}/3.
                  Compense a força do vento na Biruta e dispare antes do barco alvo sair do ecrã!
                </p>
                <div className="mt-3 px-3 py-2 rounded-lg bg-[#ead2aa] border border-[#b48a5a] text-xs font-bold text-[#3d2514]">
                  Dica: {hintText}
                </div>
                <div className="mt-5 flex flex-col sm:flex-row items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      Som.click();
                      resetMatch();
                    }}
                    className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-600 text-white font-extrabold text-sm flex items-center justify-center gap-2 border-2 border-teal-950 shadow-md cursor-pointer"
                  >
                    <RetryBrushIcon size={16} />
                    <span>Tentar Novamente</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      Som.click();
                      audioRef.current?.stopDraw();
                      onClose();
                    }}
                    className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl bg-[#d6be96] hover:bg-[#c8ac80] text-[#2b1a10] font-bold text-sm border-2 border-[#78512a] cursor-pointer"
                  >
                    Sair para a Praia
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Victory & 6th Sacred Scroll Ceremony */}
        <AnimatePresence>
          {outcome === 'VICTORY' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-950/75 backdrop-blur-[2px] flex items-center justify-center p-4 z-20"
            >
              <motion.div
                initial={{ scale: 0.88, y: 18 }}
                animate={{ scale: 1, y: 0 }}
                className="w-full max-w-md bg-[#f4e1c1] text-[#1e293b] border-4 border-[#fde047] rounded-2xl p-6 shadow-[0_0_45px_rgba(253,224,71,0.45)] text-center"
              >
                <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[#0f766e] border-2 border-amber-300 text-amber-200 shadow-lg mb-3">
                  <SacredScrollIcon size={30} />
                </div>
                <div className="text-xs font-extrabold uppercase tracking-wider text-teal-800">
                  {alreadyHadYoichiScroll
                    ? 'Tiro Lendário no Leque Dourado'
                    : '6º Pergaminho Sagrado Desbloqueado'}
                </div>
                <h3 className="text-2xl font-black text-[#0f172a] mt-1">
                  Pergaminho da Mira Certeira!
                </h3>
                <p className="text-sm text-[#334155] mt-2 leading-relaxed">
                  A Flecha Solar de Lucky atravessou a brisa marítima e acertou o Leque Dourado!
                  O Campeão Yoichi ergue o arco Yumi em saudação e o 6º pedestal da Praça Central acendeu!
                </p>

                <div className="mt-4 grid grid-cols-2 gap-2 text-xs font-bold">
                  <div className="bg-[#ead2aa] border border-[#b48a5a] rounded-lg py-2 px-3 flex items-center justify-center gap-1.5 text-[#2b1a10]">
                    <TrophyChaliceIcon size={15} className="text-amber-700" />
                    <span className="tabular-nums">Combo Máx: x{bestStreak}</span>
                  </div>
                  <div className="bg-[#ead2aa] border border-[#b48a5a] rounded-lg py-2 px-3 flex items-center justify-center gap-1.5 text-[#2b1a10]">
                    <SacredScrollIcon size={15} className="text-teal-700" />
                    <span className="tabular-nums">
                      Alvos: {hits}/{TOTAL_TARGETS_TO_WIN} · Tiros: {shotsFired}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    Som.click();
                    audioRef.current?.stopDraw();
                    onVictory({ flawless: lives === MAX_QUIVER_LIVES || bestStreak >= 4 });
                  }}
                  className="mt-5 w-full min-h-[48px] px-6 py-3 rounded-xl bg-teal-700 hover:bg-teal-600 text-white font-black text-sm sm:text-base border-2 border-teal-950 shadow-lg cursor-pointer"
                >
                  {alreadyHadYoichiScroll
                    ? 'Voltar à Praia do Arqueiro'
                    : 'Receber 6º Pergaminho & Voltar'}
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom Controls Legend */}
      <div className="shrink-0 bg-[#052742] border-t border-cyan-700/70 px-4 py-1.5 flex items-center justify-between text-[11px] text-cyan-100/90">
        <span>
          {isTouch
            ? 'Mova nos botões ←/→, toque no barco para mirar e solte para disparar a flecha'
            : 'Mover: A/D · Mirar: Rato ou Setas ↑/↓ · Segurar & Soltar Clique Esquerdo ou Espaço para disparar'}
        </span>
        <span className="hidden sm:inline text-amber-300 font-semibold">
          2 acertos seguidos carregam a Flecha Solar Perfurante (ignora o vento)!
        </span>
      </div>
    </div>
  );
};

// ======================== PIXEL-ART 16-BITS RENDER HELPERS ========================

function drawWasenBoatWithTarget(
  ctx: CanvasRenderingContext2D,
  boat: BoatTargetEntity,
  t: number,
  phase: ArcheryPhase
): void {
  const s = boat.scale;
  const cx = Math.round(boat.x);
  const cy = Math.round(boat.y);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);

  const wobbleRot =
    boat.hitState === 'HIT_BAD'
      ? Math.sin(boat.hitTimer * 28) * 0.14
      : Math.sin(t * 2.5 + boat.bobPhase) * (phase === 3 ? 0.055 : 0.025);
  ctx.rotate(wobbleRot);

  // Waterline wake & foam
  const wakeDir = boat.vx >= 0 ? -1 : 1;
  px(ctx, -32 + wakeDir * 4, 8, 64, 5, 'rgba(202, 240, 248, 0.7)');
  px(ctx, -26, 11, 52, 3, 'rgba(72, 202, 228, 0.55)');

  // Wasen cedar hull
  px(ctx, -30, 0, 60, 10, '#1a1618');
  px(ctx, -28, 1, 56, 8, '#9c6644');
  px(ctx, -24, 2, 48, 3, '#d4a373');
  // Prow & stern curved timber
  px(ctx, -34, -4, 8, 7, '#7f5539');
  px(ctx, 26, -3, 8, 6, '#7f5539');

  // Mast pole
  px(ctx, -2, -58, 4, 60, '#451a03');
  px(ctx, -1, -58, 2, 58, '#9c6644');

  // Ceremonial Sensu Fan atop mast (Golden Fan in Phase 3 or regular painted fan)
  if (boat.hasGoldenFan) {
    // Glowing golden fan aura
    const pulse = 0.5 + 0.5 * Math.sin(t * 8);
    ctx.fillStyle = `rgba(253, 224, 71, ${(0.35 + pulse * 0.35).toFixed(2)})`;
    ctx.fillRect(-13, -76, 26, 18);
    px(ctx, -10, -72, 20, 12, '#1a1618');
    px(ctx, -9, -71, 18, 10, '#fde047');
    px(ctx, -3, -68, 6, 5, '#dc2626'); // Crimson rising sun
  } else {
    px(ctx, -7, -69, 14, 9, '#1a1618');
    px(ctx, -6, -68, 12, 7, '#f8fafc');
    px(ctx, -2, -66, 4, 3, '#e63946');
  }

  // Sail banner displaying the candidate answer with crisp high contrast
  const sailBg =
    boat.hitState === 'HIT_GOOD'
      ? '#d1fae5'
      : boat.hitState === 'HIT_BAD'
      ? '#fee2e2'
      : '#fffdf9';
  const sailBorder =
    boat.hitState === 'HIT_GOOD'
      ? '#059669'
      : boat.hitState === 'HIT_BAD'
      ? '#dc2626'
      : '#1e293b';

  px(ctx, -27, -50, 54, 32, sailBorder);
  px(ctx, -25, -48, 50, 28, sailBg);
  // Indigo decorative sail stripe
  px(ctx, -25, -24, 50, 4, '#1d4ed8');

  ctx.font = 'bold 14px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#0f172a';
  ctx.fillText(boat.label, 0, -35);

  // Straw Mato target mounted on front of deck
  px(ctx, 11, -16, 14, 14, '#1a1618');
  px(ctx, 12, -15, 12, 12, '#eab308');
  px(ctx, 14, -13, 8, 8, '#e63946');
  px(ctx, 16, -11, 4, 4, '#f8fafc');

  // Optional pearl basket badge on deck in Phase 3
  if (boat.pearlBadge) {
    px(ctx, -23, -12, 14, 10, '#78350f');
    px(ctx, -21, -10, 10, 6, '#bc6c25');
    px(ctx, -20, -11, 4, 4, boat.pearlBadge.favorableColor);
    px(ctx, -15, -11, 4, 4, boat.pearlBadge.otherColor);
  }

  // Stuck arrow on hit!
  if (boat.hitState === 'HIT_GOOD') {
    ctx.save();
    ctx.translate(boat.stuckArrowRelX, boat.stuckArrowRelY);
    ctx.rotate(boat.stuckArrowAngle);
    px(ctx, -16, -1, 18, 2, '#fde047');
    px(ctx, -19, -2, 4, 4, '#dc2626');
    ctx.restore();
  }

  ctx.restore();
}

function drawYoichiCliff(
  ctx: CanvasRenderingContext2D,
  t: number,
  poseTimer: number,
  windAccel: number,
  phase: ArcheryPhase
): void {
  // Rocky coastal cliff on the right edge
  px(ctx, 692, 336, 108, 72, '#1e293b');
  px(ctx, 700, 340, 100, 62, '#475569');
  px(ctx, 706, 336, 94, 10, '#2d6a4f'); // Mossy cliff top
  px(ctx, 712, 336, 78, 4, '#52b788');

  // Windsock / pennants on cliff showing sea breeze direction
  px(ctx, 778, 286, 3, 52, '#451a03');
  const windDir = windAccel > 2 ? 1 : windAccel < -2 ? -1 : 0;
  const flutter = Math.round(Math.sin(t * (windDir === 0 ? 2 : 9)) * 2);
  if (windDir === 0) {
    px(ctx, 780, 290, 6, 12, '#94a3b8');
  } else {
    const flagW = phase === 3 ? 22 : 16;
    const fx = windDir > 0 ? 781 : 781 - flagW;
    px(ctx, fx, 288 + flutter, flagW, 8, '#e63946');
    px(ctx, fx + 3, 290 + flutter, flagW - 6, 4, '#fde047');
  }

  // Champion Yoichi sprite on cliff
  const yx = 724;
  const yy = 286 + (poseTimer > 0 ? -3 : Math.round(Math.sin(t * 3) * 1));
  // Hakama & white kimono
  px(ctx, yx + 4, yy + 32, 16, 18, '#1a1618');
  px(ctx, yx + 6, yy + 33, 12, 16, '#1d4ed8');
  px(ctx, yx + 5, yy + 18, 14, 14, '#1a1618');
  px(ctx, yx + 6, yy + 19, 12, 12, '#fffdf9');
  px(ctx, yx + 6, yy + 28, 12, 3, '#1d4ed8');
  // Head + white hachimaki
  px(ctx, yx + 6, yy + 6, 12, 12, '#1a1618');
  px(ctx, yx + 7, yy + 7, 10, 10, '#fde2c4');
  px(ctx, yx + 7, yy + 7, 10, 3, '#1e293b');
  px(ctx, yx + 7, yy + 9, 10, 2, '#fffdf9');
  // Yumi bow raised during signal/cheer pose
  const bowShift = poseTimer > 0 ? -6 : 0;
  px(ctx, yx - 2, yy + 4 + bowShift, 4, 36, '#9c4221');
  px(ctx, yx + 2, yy + 5 + bowShift, 1, 34, '#f8fafc');
  // Golden fan in hand
  px(ctx, yx + 19, yy + 20 + bowShift, 8, 7, '#f1c40f');
  px(ctx, yx + 22, yy + 22 + bowShift, 3, 3, '#dc2626');
}

function drawLuckyArcher(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  aimAngle: number,
  charge: number,
  isCharging: boolean,
  recoilTimer: number,
  isSolarActive: boolean,
  blinkHide: boolean,
  t: number
): void {
  if (blinkHide) return;

  const lx = Math.round(x);
  const ly = Math.round(y);
  const crouch = isCharging ? 2 : 0;

  // Ground shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.32)';
  ctx.fillRect(lx - 14, ly + 14, 28, 6);

  // Lucky pixel-art ninja cat archer facing across the bay
  // Legs & boots
  px(ctx, lx - 9, ly + 4, 7, 11, '#1a1618');
  px(ctx, lx - 8, ly + 5, 5, 9, '#1e293b');
  px(ctx, lx + 2, ly + 4, 7, 11, '#1a1618');
  px(ctx, lx + 3, ly + 5, 5, 9, '#1e293b');
  // Red tunic & sash
  px(ctx, lx - 10, ly - 14 + crouch, 20, 19, '#1a1618');
  px(ctx, lx - 9, ly - 13 + crouch, 18, 17, '#dc2626');
  px(ctx, lx - 9, ly - 2 + crouch, 18, 3, '#facc15');
  // Calico cat head & ears & red hachimaki
  px(ctx, lx - 11, ly - 32 + crouch, 22, 18, '#1a1618');
  px(ctx, lx - 10, ly - 31 + crouch, 20, 16, '#fffdf9');
  px(ctx, lx - 11, ly - 37 + crouch, 6, 6, '#1e293b'); // Left black ear
  px(ctx, lx + 5, ly - 37 + crouch, 6, 6, '#ea580c'); // Right orange ear
  px(ctx, lx - 10, ly - 29 + crouch, 20, 4, '#dc2626'); // Hachimaki
  // Eyes looking toward aim
  const lookShift = Math.round(Math.cos(aimAngle) * 2);
  px(ctx, lx - 5 + lookShift, ly - 23 + crouch, 3, 3, '#064e3b');
  px(ctx, lx + 2 + lookShift, ly - 23 + crouch, 3, 3, '#064e3b');

  // Dynamic Yumi Bow rotated toward aimAngle
  ctx.save();
  ctx.translate(lx, ly - 22 + crouch);

  // Ballistic initial aim dots (5 crisp dots along launch vector)
  const previewSpeed = MIN_ARROW_SPEED + (MAX_ARROW_SPEED - MIN_ARROW_SPEED) * (isCharging ? charge : 0.65);
  for (let i = 1; i <= 5; i++) {
    const dt = i * 0.085;
    const pxOff = Math.cos(aimAngle) * previewSpeed * dt;
    const pyOff = Math.sin(aimAngle) * previewSpeed * dt + 0.5 * GRAVITY * dt * dt;
    ctx.fillStyle = isSolarActive
      ? 'rgba(253, 224, 71, 0.72)'
      : 'rgba(255, 255, 255, 0.58)';
    ctx.fillRect(Math.round(pxOff) - 2, Math.round(pyOff) - 2, 4, 4);
  }

  ctx.rotate(aimAngle);
  const drawPull = isCharging ? Math.round(charge * 10) : recoilTimer > 0 ? -2 : 0;

  // Bow limbs (curved around +X axis)
  ctx.strokeStyle = '#7c2d12';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(4, 0, 22, -1.15, 1.15);
  ctx.stroke();

  // Bowstring pulled back by drawPull
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(13, -20);
  ctx.lineTo(13 - drawPull, 0);
  ctx.lineTo(13, 20);
  ctx.stroke();

  // Loaded arrow (gleaming gold when Solar Piercing is active!)
  const arrowLen = 28;
  const arrowTail = 12 - drawPull;
  px(ctx, arrowTail, -1, arrowLen, 2, isSolarActive ? '#fde047' : '#d4a373');
  px(ctx, arrowTail + arrowLen - 3, -3, 6, 6, isSolarActive ? '#fffbeb' : '#94a3b8');
  px(ctx, arrowTail - 3, -2, 5, 4, isSolarActive ? '#f97316' : '#e63946');
  if (isSolarActive) {
    const aura = 4 + Math.sin(t * 14) * 2;
    ctx.fillStyle = 'rgba(253, 224, 71, 0.45)';
    ctx.fillRect(arrowTail + arrowLen - 4, -aura, 9, aura * 2);
  }

  ctx.restore();

  // Rainbow curved power gauge beside Lucky while charging
  if (isCharging) {
    const gx = lx - 36;
    const gy = ly - 10;
    const r = 24;
    ctx.save();
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.beginPath();
    ctx.arc(gx + 10, gy, r, Math.PI * 0.75, Math.PI * 1.65);
    ctx.stroke();

    const colors = ['#22c55e', '#eab308', '#f97316', '#ef4444', '#fde047'];
    const segCount = Math.max(1, Math.ceil(charge * colors.length));
    const span = (Math.PI * 0.9) / colors.length;
    for (let i = 0; i < segCount; i++) {
      ctx.strokeStyle = colors[i];
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(
        gx + 10,
        gy,
        r,
        Math.PI * 0.75 + i * span,
        Math.PI * 0.75 + (i + 0.92) * span
      );
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawFlyingArrow(ctx: CanvasRenderingContext2D, arr: ArrowProjectile): void {
  // Aerodynamic or solar trail
  for (let i = 0; i < arr.trail.length; i++) {
    const pt = arr.trail[i];
    const alpha = ((i + 1) / (arr.trail.length + 1)) * 0.6;
    ctx.fillStyle = arr.isSolar
      ? `rgba(253, 224, 71, ${alpha.toFixed(2)})`
      : `rgba(224, 242, 254, ${alpha.toFixed(2)})`;
    ctx.fillRect(Math.round(pt.x) - 2, Math.round(pt.y) - 2, 4, 4);
  }

  ctx.save();
  ctx.translate(Math.round(arr.x), Math.round(arr.y));
  ctx.rotate(arr.angle);
  px(ctx, -18, -1, 20, 2, arr.isSolar ? '#fde047' : '#d4a373');
  px(ctx, 1, -2, 6, 4, arr.isSolar ? '#ffffff' : '#cbd5e1');
  px(ctx, -21, -2, 5, 4, arr.isSolar ? '#f97316' : '#e63946');
  if (arr.isSolar) {
    ctx.fillStyle = 'rgba(251, 146, 60, 0.45)';
    ctx.fillRect(-10, -5, 18, 10);
  }
  ctx.restore();
}
