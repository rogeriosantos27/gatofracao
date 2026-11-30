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
  GoldenSparkleIcon,
  RetryBrushIcon,
  SacredScrollIcon,
  SportScrollIcon,
  TrophyChaliceIcon,
} from './GameIcons';

export interface KijimunaMarathonMinigameProps {
  npc: NPC;
  isTouch?: boolean;
  onVictory: (options?: { stayOnIsland?: boolean; flawless?: boolean }) => void;
  onOpenGrandCeremony?: (options?: { flawless?: boolean }) => void;
  onFractionSolved?: () => void;
  onClose: () => void;
}

type MarathonStage = 1 | 2 | 3;
type MatchOutcome = 'PLAYING' | 'STAGE_TRANSITION' | 'VICTORY' | 'DEFEAT';
type LaneIndex = 0 | 1 | 2;

interface GateOption {
  label: string;
  isCorrect: boolean;
}

interface MarathonChallengeSpec {
  id: string;
  stage: MarathonStage;
  tag: string;
  prompt: string;
  hint: string;
  options: [GateOption, GateOption, GateOption];
}

interface CheckpointGateWave {
  id: number;
  challenge: MarathonChallengeSpec;
  /** Progress from horizon (0.0) to Lucky's feet (1.0) and beyond (1.25) */
  z: number;
  /** Correct lane index (0 = Left, 1 = Center, 2 = Right) */
  correctLane: LaneIndex;
  lanes: [GateOption, GateOption, GateOption];
  resolved: boolean;
  outcome: 'NONE' | 'GOOD' | 'BAD';
  jumpedAtGate: boolean;
}

interface TrackParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  kind: 'dust' | 'spark' | 'petal' | 'confetti' | 'aura' | 'splinter';
}

interface FloatingBanner {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

const LOGICAL_W = 800;
const LOGICAL_H = 480;
const HORIZON_Y = 128;
const TRACK_BOTTOM_Y = 476;
const LUCKY_SCREEN_Y = 408;
const TOTAL_MARATHON_KM = 42.0;
const STAGE_1_END_KM = 14.0;
const STAGE_2_END_KM = 28.0;
const MAX_CANTEENS = 3;

const STAGE_1_POOL: MarathonChallengeSpec[] = [
  {
    id: 'm1_paren_sub',
    stage: 1,
    tag: 'Expressão · Parênteses',
    prompt: '(3/4 + 1/4) - 2/5',
    hint: '3/4 + 1/4 = 1 inteiro (5/5). Depois 5/5 - 2/5 = 3/5!',
    options: [
      { label: '3/5', isCorrect: true },
      { label: '2/5', isCorrect: false },
      { label: '4/5', isCorrect: false },
    ],
  },
  {
    id: 'm1_mult_first',
    stage: 1,
    tag: 'Ordem das Operações',
    prompt: '1/2 + 2 × 1/4',
    hint: 'Multiplique antes: 2 × 1/4 = 2/4 = 1/2. Depois 1/2 + 1/2 = 1!',
    options: [
      { label: '1', isCorrect: true },
      { label: '3/4', isCorrect: false },
      { label: '5/8', isCorrect: false },
    ],
  },
  {
    id: 'm1_sub_mult',
    stage: 1,
    tag: 'Expressão com Produto',
    prompt: '3/4 - (1/2 × 1/2)',
    hint: 'Dentro dos parênteses: 1/2 × 1/2 = 1/4. Depois 3/4 - 1/4 = 2/4 = 1/2!',
    options: [
      { label: '1/2', isCorrect: true },
      { label: '1/4', isCorrect: false },
      { label: '3/8', isCorrect: false },
    ],
  },
  {
    id: 'm1_sum_mult',
    stage: 1,
    tag: 'Expressão · Parênteses',
    prompt: '(2/3 + 1/3) × 3/4',
    hint: '2/3 + 1/3 = 1 inteiro. Qualquer fração vezes 1 mantém-se 3/4!',
    options: [
      { label: '3/4', isCorrect: true },
      { label: '1/4', isCorrect: false },
      { label: '4/3', isCorrect: false },
    ],
  },
  {
    id: 'm1_sixths',
    stage: 1,
    tag: 'Ordem das Operações',
    prompt: '5/6 - (1/3 + 1/6)',
    hint: '1/3 = 2/6, então 2/6 + 1/6 = 3/6. Fica 5/6 - 3/6 = 2/6 = 1/3!',
    options: [
      { label: '1/3', isCorrect: true },
      { label: '1/2', isCorrect: false },
      { label: '2/3', isCorrect: false },
    ],
  },
  {
    id: 'm1_double_sixth',
    stage: 1,
    tag: 'Ordem das Operações',
    prompt: '1/3 + 2 × 1/6',
    hint: 'Primeiro 2 × 1/6 = 2/6 = 1/3. Somando 1/3 + 1/3 = 2/3!',
    options: [
      { label: '2/3', isCorrect: true },
      { label: '1/2', isCorrect: false },
      { label: '5/6', isCorrect: false },
    ],
  },
];

const STAGE_2_POOL: MarathonChallengeSpec[] = [
  {
    id: 'm2_fruits_rest',
    stage: 2,
    tag: 'Problema Multi-Etapas',
    prompt: '20 frutos: dá 2/5 e guarda o resto',
    hint: '2/5 de 20 = 8 frutos dados. Restam 20 - 8 = 12 frutos!',
    options: [
      { label: '12', isCorrect: true },
      { label: '8', isCorrect: false },
      { label: '15', isCorrect: false },
    ],
  },
  {
    id: 'm2_run_rest',
    stage: 2,
    tag: 'Fração do Restante',
    prompt: '16 km: corre 1/4 de manhã e 1/2 do resto à tarde',
    hint: '1/4 de 16 = 4 km (restam 12 km). À tarde corre metade de 12 = 6 km!',
    options: [
      { label: '6', isCorrect: true },
      { label: '4', isCorrect: false },
      { label: '8', isCorrect: false },
    ],
  },
  {
    id: 'm2_oil_tank',
    stage: 2,
    tag: 'Restante em 2 Etapas',
    prompt: '24 L de óleo: gasta 1/3 e depois 1/4 do total',
    hint: '1/3 de 24 = 8 L e 1/4 de 24 = 6 L. Sobram 24 - 8 - 6 = 10 L!',
    options: [
      { label: '10', isCorrect: true },
      { label: '12', isCorrect: false },
      { label: '8', isCorrect: false },
    ],
  },
  {
    id: 'm2_final_18km',
    stage: 2,
    tag: 'Fração do Restante',
    prompt: '18 km: completa 2/3 e corre 1/3 do resto',
    hint: '2/3 de 18 = 12 km (faltam 6 km). 1/3 de 6 km = 2 km; faltam 4 km!',
    options: [
      { label: '4', isCorrect: true },
      { label: '6', isCorrect: false },
      { label: '2', isCorrect: false },
    ],
  },
  {
    id: 'm2_coconuts_split',
    stage: 2,
    tag: 'Problema Multi-Etapas',
    prompt: '15 cocos: bebe 1/5 e reparte o resto em 2 partes',
    hint: '1/5 de 15 = 3 cocos (restam 12). Metade de 12 são 6 cocos!',
    options: [
      { label: '6', isCorrect: true },
      { label: '5', isCorrect: false },
      { label: '9', isCorrect: false },
    ],
  },
  {
    id: 'm2_water_total',
    stage: 2,
    tag: 'Restante em 2 Etapas',
    prompt: '30 L: usa 1/2 na 1ª volta e 1/5 do total na 2ª',
    hint: '1/2 de 30 = 15 L; 1/5 de 30 = 6 L. Sobram 30 - 15 - 6 = 9 L!',
    options: [
      { label: '9', isCorrect: true },
      { label: '6', isCorrect: false },
      { label: '12', isCorrect: false },
    ],
  },
];

const STAGE_3_POOL: MarathonChallengeSpec[] = [
  {
    id: 'm3_ratio_2_3',
    stage: 3,
    tag: 'Síntese · Razão',
    prompt: 'Razão 2 : 3 → 6 : ?',
    hint: 'De 2 para 6 multiplicamos por 3. Logo 3 × 3 = 9!',
    options: [
      { label: '9', isCorrect: true },
      { label: '8', isCorrect: false },
      { label: '12', isCorrect: false },
    ],
  },
  {
    id: 'm3_cadence_sum',
    stage: 3,
    tag: 'Síntese · Compasso',
    prompt: '1/2 + 1/3 + 1/6',
    hint: 'Em sextos: 3/6 + 2/6 + 1/6 = 6/6 = 1 inteiro!',
    options: [
      { label: '1', isCorrect: true },
      { label: '5/6', isCorrect: false },
      { label: '7/6', isCorrect: false },
    ],
  },
  {
    id: 'm3_eighths_mix',
    stage: 3,
    tag: 'Síntese · Expressão',
    prompt: '2 × 3/8 + 1/4',
    hint: '2 × 3/8 = 6/8 = 3/4. Somando 3/4 + 1/4 = 4/4 = 1!',
    options: [
      { label: '1', isCorrect: true },
      { label: '7/8', isCorrect: false },
      { label: '3/4', isCorrect: false },
    ],
  },
  {
    id: 'm3_ratio_3_4',
    stage: 3,
    tag: 'Síntese · Proporção',
    prompt: 'Razão 3 : 4 → ? : 12',
    hint: 'De 4 para 12 multiplicamos por 3: 3 × 3 = 9!',
    options: [
      { label: '9', isCorrect: true },
      { label: '6', isCorrect: false },
      { label: '8', isCorrect: false },
    ],
  },
  {
    id: 'm3_qty_expr',
    stage: 3,
    tag: 'Síntese · Escala',
    prompt: '(4/5 - 1/5) × 10',
    hint: '4/5 - 1/5 = 3/5. Depois 3/5 de 10 = (10 ÷ 5) × 3 = 6!',
    options: [
      { label: '6', isCorrect: true },
      { label: '5', isCorrect: false },
      { label: '8', isCorrect: false },
    ],
  },
  {
    id: 'm3_sprinters_qty',
    stage: 3,
    tag: 'Síntese · Fração de Total',
    prompt: '12 corredores: 3/4 completam o sprint. Quantos?',
    hint: '12 ÷ 4 = 3 corredores por quarto; 3 × 3 = 9 corredores!',
    options: [
      { label: '9', isCorrect: true },
      { label: '6', isCorrect: false },
      { label: '8', isCorrect: false },
    ],
  },
];

function shuffleOptions(opts: readonly [GateOption, GateOption, GateOption]): [GateOption, GateOption, GateOption] {
  const arr = [...opts];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return [arr[0], arr[1], arr[2]];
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

function trackHalfWidthAtY(y: number): number {
  const t = Math.max(0, Math.min(1, (y - HORIZON_Y) / (TRACK_BOTTOM_Y - HORIZON_Y)));
  return 68 + t * 258; // 136px wide at horizon -> 652px wide at foreground
}

function laneCenterXAtY(lane: number, y: number): number {
  const halfW = trackHalfWidthAtY(y);
  const laneOffset = lane - 1; // -1, 0, +1
  return LOGICAL_W * 0.5 + laneOffset * (halfW * 0.62);
}

/**
 * Motor Web Audio API dedicado para a Maratona Tropical dos Kijimuna:
 * - Batida rítmica de tambor Taiko sincronizada com a corrida
 * - Passos na areia morna
 * - Acorde vibrante de checkpoint, salto sprint, tropeço e fanfarra final
 */
class MarathonAudioEngine {
  public playTaikoBeat(accent: boolean, intensity: number): void {
    if (Som.muted) return;
    const ctx = Som.getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const baseFreq = accent ? 132 + intensity * 12 : 108 + intensity * 8;
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(48, now + 0.14);

      gain.gain.setValueAtTime(accent ? 0.14 : 0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.004, now + 0.17);

      osc.connect(gain);
      gain.connect(Som.getMusicBus() ?? ctx.destination);
      osc.start(now);
      osc.stop(now + 0.18);

      if (accent) {
        // Wooden rim click (ka)
        Som.playNoise(0.04, 0.06, 'highpass', 1800, 950);
      }
    } catch {
      // Ignore audio timing edge cases
    }
  }

  public playSandStep(): void {
    if (Som.muted) return;
    Som.playNoise(0.045, 0.032, 'bandpass', 720 + Math.random() * 240, 280);
  }

  public playLaneSwitch(): void {
    if (Som.muted) return;
    Som.playTone(340, 'triangle', 0.06, 0.06, 520);
  }

  public playJumpSprint(): void {
    if (Som.muted) return;
    Som.garantirContexto();
    Som.playTone(360, 'triangle', 0.12, 0.11, 860);
    Som.playNoise(0.09, 0.09, 'bandpass', 580, 1420);
  }

  public playCorrectGate(multiplier: number, isSpiritSprint: boolean): void {
    if (Som.muted) return;
    Som.garantirContexto();
    const pitchBoost = 1 + (Math.min(4, Math.max(1, multiplier)) - 1) * 0.075;
    Som.playTone(523.25 * pitchBoost, 'triangle', 0.11, 0.12);
    setTimeout(() => Som.playTone(659.25 * pitchBoost, 'square', 0.11, 0.09), 50);
    setTimeout(() => Som.playTone(783.99 * pitchBoost, 'triangle', 0.15, 0.12), 100);
    if (isSpiritSprint || multiplier >= 3) {
      setTimeout(() => Som.playTone(1046.5 * pitchBoost, 'sine', 0.24, 0.13), 150);
    }
  }

  public playStumble(): void {
    if (Som.muted) return;
    Som.garantirContexto();
    Som.playNoise(0.18, 0.16, 'lowpass', 620, 130);
    Som.playTone(185, 'sawtooth', 0.18, 0.13, 78);
    setTimeout(() => Som.playTone(125, 'square', 0.16, 0.1, 72), 90);
  }

  public playSpiritSprintActivate(): void {
    if (Som.muted) return;
    Som.garantirContexto();
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((f, idx) => {
      setTimeout(() => Som.playTone(f, idx % 2 === 0 ? 'triangle' : 'square', 0.18, 0.11), idx * 55);
    });
    Som.playNoise(0.32, 0.12, 'bandpass', 650, 2600);
  }

  public playFinishFanfare(): void {
    if (Som.muted) return;
    Som.garantirContexto();
    const melody = [
      { f: 523.25, d: 0, dur: 0.11 },
      { f: 659.25, d: 100, dur: 0.11 },
      { f: 783.99, d: 200, dur: 0.11 },
      { f: 1046.5, d: 310, dur: 0.18 },
      { f: 880.0, d: 490, dur: 0.11 },
      { f: 1046.5, d: 610, dur: 0.22 },
      { f: 1318.51, d: 830, dur: 0.45 },
    ];
    melody.forEach((n) => {
      setTimeout(() => Som.playTone(n.f, 'square', n.dur, 0.13), n.d);
      setTimeout(() => Som.playTone(n.f * 0.5, 'triangle', n.dur, 0.08), n.d);
    });
  }
}

export const KijimunaMarathonMinigame: React.FC<KijimunaMarathonMinigameProps> = ({
  npc,
  isTouch = false,
  onVictory,
  onOpenGrandCeremony,
  onFractionSolved,
  onClose,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<MarathonAudioEngine | null>(null);
  if (!audioRef.current) {
    audioRef.current = new MarathonAudioEngine();
  }

  const { isChampionDefeated, unlockScroll, settings, toggleMute: toggleGlobalMute } = useGameState();
  const alreadyHadKijimunaScroll = useMemo(
    () => isChampionDefeated('kijimuna'),
    [isChampionDefeated]
  );
  const reducedMotionRef = useRef(settings.accessibility.reducedMotion);
  reducedMotionRef.current = settings.accessibility.reducedMotion;
  const unlockScrollRef = useRef(unlockScroll);
  unlockScrollRef.current = unlockScroll;
  const onFractionSolvedRef = useRef(onFractionSolved);
  onFractionSolvedRef.current = onFractionSolved;

  const [muted, setMuted] = useState(settings.audio.muted);
  useEffect(() => {
    setMuted(settings.audio.muted);
  }, [settings.audio.muted]);
  const [stage, setStage] = useState<MarathonStage>(1);
  const [outcome, setOutcome] = useState<MatchOutcome>('PLAYING');
  const [luckyKm, setLuckyKm] = useState(0);
  const [kijimunaKm, setKijimunaKm] = useState(0);
  const [canteens, setCanteens] = useState(MAX_CANTEENS);
  const [multiplier, setMultiplier] = useState(1);
  const [bestMultiplier, setBestMultiplier] = useState(1);
  const [correctCount, setCorrectCount] = useState(0);
  const [stage3Streak, setStage3Streak] = useState(0);
  const [spiritSprintActive, setSpiritSprintActive] = useState(false);
  const [promptText, setPromptText] = useState(STAGE_1_POOL[0].prompt);
  const [promptTag, setPromptTag] = useState(STAGE_1_POOL[0].tag);
  const [hintText, setHintText] = useState(STAGE_1_POOL[0].hint);
  const [showHint, setShowHint] = useState(false);
  const [bannerMsg, setBannerMsg] = useState<string | null>(
    'Etapa 1/3 · Expressões Numéricas — Troque de pista com A/D ou toque na pista!'
  );

  const simRef = useRef<{
    outcome: MatchOutcome;
    stage: MarathonStage;
    time: number;
    scrollDist: number;
    luckyKm: number;
    kijimunaKm: number;
    lane: LaneIndex;
    visualLane: number;
    jumpHeight: number;
    jumpVel: number;
    sprintBoostTimer: number;
    stumbleTimer: number;
    pitstopTimer: number;
    invulnTimer: number;
    canteens: number;
    multiplier: number;
    bestMultiplier: number;
    correctCount: number;
    stage3Streak: number;
    spiritSprintActive: boolean;
    taikoBeatAccum: number;
    taikoBeatCount: number;
    taikoPulse: number;
    stepAccum: number;
    dustAccum: number;
    bannerTimer: number;
    stage1Cursor: number;
    stage2Cursor: number;
    stage3Cursor: number;
    nextWaveId: number;
    activeWave: CheckpointGateWave | null;
    nextSpawnCooldown: number;
    particles: TrackParticle[];
    floaters: FloatingBanner[];
    finishCelebrated: boolean;
    shakeTimer: number;
  }>({
    outcome: 'PLAYING',
    stage: 1,
    time: 0,
    scrollDist: 0,
    luckyKm: 0,
    kijimunaKm: 0,
    lane: 1,
    visualLane: 1,
    jumpHeight: 0,
    jumpVel: 0,
    sprintBoostTimer: 0,
    stumbleTimer: 0,
    pitstopTimer: 0,
    invulnTimer: 0,
    canteens: MAX_CANTEENS,
    multiplier: 1,
    bestMultiplier: 1,
    correctCount: 0,
    stage3Streak: 0,
    spiritSprintActive: false,
    taikoBeatAccum: 0,
    taikoBeatCount: 0,
    taikoPulse: 0,
    stepAccum: 0,
    dustAccum: 0,
    bannerTimer: 3.4,
    stage1Cursor: 0,
    stage2Cursor: 0,
    stage3Cursor: 0,
    nextWaveId: 1,
    activeWave: null,
    nextSpawnCooldown: 0.75,
    particles: [],
    floaters: [],
    finishCelebrated: false,
    shakeTimer: 0,
  });

  const pickChallengeForStage = useCallback((st: MarathonStage): MarathonChallengeSpec => {
    const s = simRef.current;
    if (st === 1) {
      const item = STAGE_1_POOL[s.stage1Cursor % STAGE_1_POOL.length];
      s.stage1Cursor++;
      return item;
    }
    if (st === 2) {
      const item = STAGE_2_POOL[s.stage2Cursor % STAGE_2_POOL.length];
      s.stage2Cursor++;
      return item;
    }
    const item = STAGE_3_POOL[s.stage3Cursor % STAGE_3_POOL.length];
    s.stage3Cursor++;
    return item;
  }, []);

  const spawnGateWave = useCallback(
    (st: MarathonStage) => {
      const s = simRef.current;
      const challenge = pickChallengeForStage(st);
      const shuffled = shuffleOptions(challenge.options);
      const correctIdx = shuffled.findIndex((o) => o.isCorrect);
      const correctLane = (correctIdx >= 0 ? correctIdx : 0) as LaneIndex;

      s.activeWave = {
        id: s.nextWaveId++,
        challenge,
        z: 0.02,
        correctLane,
        lanes: shuffled,
        resolved: false,
        outcome: 'NONE',
        jumpedAtGate: false,
      };
      setPromptText(challenge.prompt);
      setPromptTag(challenge.tag);
      setHintText(challenge.hint);
      setShowHint(false);
    },
    [pickChallengeForStage]
  );

  const spawnBurst = useCallback(
    (x: number, y: number, color: string, count: number, kind: TrackParticle['kind']) => {
      const s = simRef.current;
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = kind === 'confetti' ? 75 + Math.random() * 190 : 45 + Math.random() * 135;
        s.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - (kind === 'confetti' ? 95 : 40),
          life: 0,
          maxLife: kind === 'confetti' ? 1.5 + Math.random() * 0.9 : 0.45 + Math.random() * 0.35,
          size: kind === 'confetti' ? 4 + Math.random() * 4 : 3 + Math.random() * 3,
          color,
          kind,
        });
      }
    },
    []
  );

  const resetRace = useCallback(() => {
    const s = simRef.current;
    s.outcome = 'PLAYING';
    s.stage = 1;
    s.time = 0;
    s.scrollDist = 0;
    s.luckyKm = 0;
    s.kijimunaKm = 0.2;
    s.lane = 1;
    s.visualLane = 1;
    s.jumpHeight = 0;
    s.jumpVel = 0;
    s.sprintBoostTimer = 0;
    s.stumbleTimer = 0;
    s.pitstopTimer = 0;
    s.invulnTimer = 0;
    s.canteens = MAX_CANTEENS;
    s.multiplier = 1;
    s.bestMultiplier = 1;
    s.correctCount = 0;
    s.stage3Streak = 0;
    s.spiritSprintActive = false;
    s.taikoBeatAccum = 0;
    s.taikoBeatCount = 0;
    s.taikoPulse = 0;
    s.stepAccum = 0;
    s.dustAccum = 0;
    s.bannerTimer = 3.2;
    s.stage1Cursor = 0;
    s.stage2Cursor = 0;
    s.stage3Cursor = 0;
    s.activeWave = null;
    s.nextSpawnCooldown = 0.65;
    s.particles = [];
    s.floaters = [];
    s.finishCelebrated = false;
    s.shakeTimer = 0;

    setOutcome('PLAYING');
    setStage(1);
    setLuckyKm(0);
    setKijimunaKm(0.2);
    setCanteens(MAX_CANTEENS);
    setMultiplier(1);
    setBestMultiplier(1);
    setCorrectCount(0);
    setStage3Streak(0);
    setSpiritSprintActive(false);
    setShowHint(false);
    setBannerMsg('Etapa 1/3 · Expressões Numéricas — Troque de pista e atravesse o portão certo!');
    spawnGateWave(1);
  }, [spawnGateWave]);

  useEffect(() => {
    resetRace();
  }, [resetRace]);

  const moveLane = useCallback((targetLane: LaneIndex) => {
    const s = simRef.current;
    if (s.outcome !== 'PLAYING' && s.outcome !== 'STAGE_TRANSITION') return;
    if (s.lane !== targetLane) {
      s.lane = targetLane;
      audioRef.current?.playLaneSwitch();
      triggerHaptic(10, reducedMotionRef.current);
    }
  }, []);

  const shiftLane = useCallback(
    (delta: -1 | 1) => {
      const s = simRef.current;
      const next = Math.max(0, Math.min(2, s.lane + delta)) as LaneIndex;
      moveLane(next);
    },
    [moveLane]
  );

  const triggerJumpSprint = useCallback(() => {
    const s = simRef.current;
    if (s.outcome !== 'PLAYING' && s.outcome !== 'STAGE_TRANSITION') return;
    if (s.jumpHeight <= 1 && s.pitstopTimer <= 0) {
      s.jumpVel = 365;
      s.jumpHeight = 1.5;
      audioRef.current?.playJumpSprint();
      triggerHaptic(16, reducedMotionRef.current);

      const lx = laneCenterXAtY(s.visualLane, LUCKY_SCREEN_Y);
      spawnBurst(lx, LUCKY_SCREEN_Y + 8, '#fde047', 6, 'spark');

      // Check if jumping right at the checkpoint threshold
      if (s.activeWave && !s.activeWave.resolved && s.activeWave.z >= 0.56 && s.activeWave.z <= 0.96) {
        s.activeWave.jumpedAtGate = true;
        s.sprintBoostTimer = Math.max(s.sprintBoostTimer, 0.85);
      }
    }
  }, [spawnBurst]);

  // Keyboard bindings (A/D, ArrowLeft/ArrowRight, Space, Escape)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        Som.click();
        onClose();
        return;
      }

      if (simRef.current.outcome !== 'PLAYING' && simRef.current.outcome !== 'STAGE_TRANSITION') {
        return;
      }

      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        shiftLane(-1);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        shiftLane(1);
      } else if (e.key === ' ' || e.code === 'Space') {
        e.preventDefault();
        triggerJumpSprint();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, shiftLane, triggerJumpSprint]);

  // Canvas lane tap + swipe gesture support (swipe left/right to switch lane, swipe up to jump)
  const canvasGestureRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    swiped: boolean;
  } | null>(null);

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const s = simRef.current;
    if (s.outcome !== 'PLAYING' && s.outcome !== 'STAGE_TRANSITION') return;
    canvasGestureRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      swiped: false,
    };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic pointer capture failure
    }
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const g = canvasGestureRef.current;
    if (!g || g.pointerId !== e.pointerId || g.swiped) return;
    const dx = e.clientX - g.startX;
    const dy = e.clientY - g.startY;
    if (Math.abs(dx) >= 28 && Math.abs(dx) >= Math.abs(dy)) {
      g.swiped = true;
      shiftLane(dx < 0 ? -1 : 1);
    } else if (dy <= -32 && Math.abs(dy) > Math.abs(dx)) {
      g.swiped = true;
      triggerJumpSprint();
    }
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const g = canvasGestureRef.current;
    if (!g || g.pointerId !== e.pointerId) return;
    const wasSwiped = g.swiped;
    canvasGestureRef.current = null;
    if (wasSwiped) return;

    const s = simRef.current;
    if (s.outcome !== 'PLAYING' && s.outcome !== 'STAGE_TRANSITION') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const normX = (e.clientX - rect.left) / Math.max(1, rect.width);

    const clickedLane: LaneIndex = normX < 0.36 ? 0 : normX > 0.64 ? 2 : 1;
    if (clickedLane === s.lane) {
      triggerJumpSprint();
    } else {
      moveLane(clickedLane);
    }
  };

  const handleCanvasPointerCancel = () => {
    canvasGestureRef.current = null;
  };

  // Main 60fps arcade simulation & 16-bit pixel-art renderer
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      const s = simRef.current;
      s.time += dt;

      if (s.bannerTimer > 0) {
        s.bannerTimer = Math.max(0, s.bannerTimer - dt);
        if (s.bannerTimer === 0) {
          setBannerMsg(null);
        }
      }

      if (s.shakeTimer > 0) {
        s.shakeTimer = Math.max(0, s.shakeTimer - dt);
      }
      if (s.taikoPulse > 0) {
        s.taikoPulse = Math.max(0, s.taikoPulse - dt * 4);
      }

      // Smooth lane interpolation
      s.visualLane += (s.lane - s.visualLane) * Math.min(1, dt * 14);

      // Jump physics
      if (s.jumpHeight > 0 || s.jumpVel !== 0) {
        s.jumpHeight += s.jumpVel * dt;
        s.jumpVel -= 1180 * dt;
        if (s.jumpHeight <= 0) {
          s.jumpHeight = 0;
          s.jumpVel = 0;
        }
      }

      if (s.outcome === 'PLAYING' || s.outcome === 'STAGE_TRANSITION') {
        if (s.sprintBoostTimer > 0) s.sprintBoostTimer = Math.max(0, s.sprintBoostTimer - dt);
        if (s.stumbleTimer > 0) s.stumbleTimer = Math.max(0, s.stumbleTimer - dt);
        if (s.pitstopTimer > 0) {
          s.pitstopTimer = Math.max(0, s.pitstopTimer - dt);
          if (s.pitstopTimer === 0 && s.canteens <= 0) {
            s.canteens = MAX_CANTEENS;
            setCanteens(MAX_CANTEENS);
          }
        }
        if (s.invulnTimer > 0) s.invulnTimer = Math.max(0, s.invulnTimer - dt);

        // Speed model: base increases per stage, boosted by rhythm multiplier & Spirit Sprint
        const stageBaseKmPerSec = s.stage === 1 ? 0.56 : s.stage === 2 ? 0.64 : 0.74;
        const multBonus = 1 + (s.multiplier - 1) * 0.14;
        const sprintBonus = s.spiritSprintActive ? 1.38 : s.sprintBoostTimer > 0 ? 1.24 : 1;
        const penaltyScale = s.pitstopTimer > 0 ? 0.18 : s.stumbleTimer > 0 ? 0.38 : 1;
        const luckySpeedKm = stageBaseKmPerSec * multBonus * sprintBonus * penaltyScale;

        s.luckyKm = Math.min(TOTAL_MARATHON_KM, s.luckyKm + luckySpeedKm * dt);
        s.scrollDist += luckySpeedKm * 360 * dt;

        // Kijimuna adaptive marathon pacing (competitive, tense duel!)
        const kijimunaBase =
          s.stage === 1 ? 0.62 : s.stage === 2 ? 0.76 : 0.88;
        const gap = s.luckyKm - s.kijimunaKm;
        const rubberBand = gap > 2.2 ? 0.14 : gap < -2.4 ? -0.14 : 0;
        // Give player a fair shot near finish when Spirit Sprint or solid streak is active
        const nearFinishGrace =
          s.kijimunaKm >= 41.2 && s.luckyKm >= 38.0 && (s.multiplier >= 2 || s.spiritSprintActive)
            ? -0.22
            : 0;
        const kijimunaSpeed = Math.max(0.32, kijimunaBase + rubberBand + nearFinishGrace);
        s.kijimunaKm = Math.min(TOTAL_MARATHON_KM, s.kijimunaKm + kijimunaSpeed * dt);

        // Sync React HUD distance smoothly
        setLuckyKm(Number(s.luckyKm.toFixed(1)));
        setKijimunaKm(Number(s.kijimunaKm.toFixed(1)));

        // Rhythmic Taiko drum beat & sand footsteps
        const beatInterval = s.spiritSprintActive ? 0.34 : s.stage === 3 ? 0.4 : 0.48;
        s.taikoBeatAccum += dt;
        if (s.taikoBeatAccum >= beatInterval) {
          s.taikoBeatAccum -= beatInterval;
          s.taikoBeatCount++;
          s.taikoPulse = 1;
          audioRef.current?.playTaikoBeat(s.taikoBeatCount % 4 === 0, s.stage);
        }

        if (s.jumpHeight <= 1 && s.pitstopTimer <= 0) {
          s.stepAccum += dt * (1 + (s.multiplier - 1) * 0.15);
          if (s.stepAccum >= 0.22) {
            s.stepAccum = 0;
            audioRef.current?.playSandStep();
          }
          s.dustAccum += dt;
          if (s.dustAccum >= 0.07) {
            s.dustAccum = 0;
            const lx = laneCenterXAtY(s.visualLane, LUCKY_SCREEN_Y);
            s.particles.push({
              x: lx + (Math.random() - 0.5) * 14,
              y: LUCKY_SCREEN_Y + 12,
              vx: (Math.random() - 0.5) * 28,
              vy: 24 + Math.random() * 24,
              life: 0,
              maxLife: 0.34,
              size: s.spiritSprintActive ? 5 : 4,
              color: s.spiritSprintActive
                ? Math.random() > 0.4
                  ? '#fde047'
                  : '#10b981'
                : '#f4d58d',
              kind: s.spiritSprintActive ? 'aura' : 'dust',
            });
          }
        }

        // Stage transitions at 14 km and 28 km
        if (s.stage === 1 && s.luckyKm >= STAGE_1_END_KM && s.luckyKm < TOTAL_MARATHON_KM) {
          s.stage = 2;
          setStage(2);
          s.bannerTimer = 3.4;
          setBannerMsg('Etapa 2/3 (14 km) · Problemas Multi-Etapas & Restantes!');
          audioRef.current?.playSpiritSprintActivate();
        } else if (s.stage === 2 && s.luckyKm >= STAGE_2_END_KM && s.luckyKm < TOTAL_MARATHON_KM) {
          s.stage = 3;
          setStage(3);
          s.stage3Streak = 0;
          setStage3Streak(0);
          s.bannerTimer = 3.5;
          setBannerMsg('Etapa 3/3 (28 km) · Síntese Final! 3 acertos ativam o Sprint Espíritos da Costa!');
          audioRef.current?.playSpiritSprintActivate();
        }

        // Checkpoint Gate Wave progression
        if (s.activeWave) {
          const gateSpeed =
            (s.stage === 1 ? 0.195 : s.stage === 2 ? 0.215 : 0.245) *
            (s.spiritSprintActive ? 1.15 : 1) *
            (s.pitstopTimer > 0 ? 0.35 : 1);
          s.activeWave.z += gateSpeed * dt;

          // Gate crossing threshold around z >= 0.87
          if (!s.activeWave.resolved && s.activeWave.z >= 0.87) {
            s.activeWave.resolved = true;
            const chosenOpt = s.activeWave.lanes[s.lane];
            const gateY = HORIZON_Y + s.activeWave.z * (LUCKY_SCREEN_Y - HORIZON_Y);
            const gateX = laneCenterXAtY(s.lane, gateY);

            if (chosenOpt?.isCorrect) {
              s.activeWave.outcome = 'GOOD';
              s.correctCount++;
              setCorrectCount(s.correctCount);
              onFractionSolvedRef.current?.();

              const nextMult = Math.min(4, s.multiplier + 1);
              s.multiplier = nextMult;
              s.bestMultiplier = Math.max(s.bestMultiplier, nextMult);
              setMultiplier(nextMult);
              setBestMultiplier(s.bestMultiplier);

              // Bonus km advance + speed burst (extra on well-timed Space jump!)
              const jumpBonus = s.activeWave.jumpedAtGate || s.jumpHeight > 6;
              const kmGain = (jumpBonus ? 2.55 : 2.05) + (nextMult - 1) * 0.25;
              s.luckyKm = Math.min(TOTAL_MARATHON_KM, s.luckyKm + kmGain);
              s.sprintBoostTimer = jumpBonus ? 1.45 : 0.95;

              if (s.stage === 3) {
                const nextS3 = s.stage3Streak + 1;
                s.stage3Streak = nextS3;
                setStage3Streak(nextS3);
                if (nextS3 >= 3 && !s.spiritSprintActive) {
                  s.spiritSprintActive = true;
                  setSpiritSprintActive(true);
                  s.bannerTimer = 3.2;
                  setBannerMsg('SPRINT ESPÍRITOS DA COSTA ATIVADO! Rumo à meta!');
                  audioRef.current?.playSpiritSprintActivate();
                  spawnBurst(gateX, gateY - 12, '#10b981', 20, 'spark');
                }
              }

              audioRef.current?.playCorrectGate(nextMult, s.spiritSprintActive);
              spawnBurst(gateX, gateY - 10, '#fde047', jumpBonus ? 20 : 14, 'spark');
              s.floaters.push({
                x: gateX,
                y: gateY - 36,
                text: jumpBonus ? `SALTO SPRINT! x${nextMult}` : `EXATO! x${nextMult}`,
                color: jumpBonus ? '#fef08a' : '#4ade80',
                life: 0,
                maxLife: 1.05,
              });
            } else {
              // Tropeço numa raiz de baniana (sem game over punitivo!)
              s.activeWave.outcome = 'BAD';
              s.multiplier = 1;
              setMultiplier(1);
              s.stage3Streak = 0;
              setStage3Streak(0);
              s.spiritSprintActive = false;
              setSpiritSprintActive(false);
              s.stumbleTimer = 1.35;
              s.shakeTimer = 0.28;
              setShowHint(true);

              const nextCanteens = Math.max(0, s.canteens - 1);
              s.canteens = nextCanteens;
              setCanteens(nextCanteens);
              audioRef.current?.playStumble();
              spawnBurst(gateX, gateY, '#78350f', 12, 'splinter');

              if (nextCanteens <= 0) {
                s.pitstopTimer = 1.9;
                s.bannerTimer = 2.6;
                setBannerMsg('Tropeço! Água de coco revitalizante (+3 Cantis) — continue correndo!');
                s.floaters.push({
                  x: gateX,
                  y: gateY - 38,
                  text: 'ÁGUA DE COCO! +3 CANTIS',
                  color: '#38bdf8',
                  life: 0,
                  maxLife: 1.35,
                });
              } else {
                s.bannerTimer = 2.4;
                setBannerMsg(`Tropeçou numa raiz! Dica: ${s.activeWave.challenge.hint}`);
                s.floaters.push({
                  x: gateX,
                  y: gateY - 36,
                  text: 'TROPEÇO! -1 CANTIL',
                  color: '#fca5a5',
                  life: 0,
                  maxLife: 1.1,
                });
              }
            }
          }

          if (s.activeWave.z >= 1.18) {
            s.activeWave = null;
            s.nextSpawnCooldown = s.stage === 3 ? 0.55 : 0.85;
          }
        } else if (s.luckyKm < TOTAL_MARATHON_KM - 1.8) {
          s.nextSpawnCooldown -= dt;
          if (s.nextSpawnCooldown <= 0) {
            spawnGateWave(s.stage);
          }
        }

        // Check Victory / Defeat at 42.0 km finish line
        if (s.luckyKm >= TOTAL_MARATHON_KM) {
          s.luckyKm = TOTAL_MARATHON_KM;
          s.outcome = 'VICTORY';
          setLuckyKm(TOTAL_MARATHON_KM);
          setOutcome('VICTORY');
          if (!s.finishCelebrated) {
            s.finishCelebrated = true;
            audioRef.current?.playFinishFanfare();
            Som.championVictory();
            unlockScrollRef.current('kijimuna');
            spawnBurst(LOGICAL_W * 0.5, 220, '#fde047', 42, 'confetti');
            spawnBurst(LOGICAL_W * 0.35, 240, '#ff4d6d', 28, 'confetti');
            spawnBurst(LOGICAL_W * 0.65, 240, '#10b981', 28, 'confetti');
          }
        } else if (s.kijimunaKm >= TOTAL_MARATHON_KM && s.luckyKm < TOTAL_MARATHON_KM - 0.5) {
          s.kijimunaKm = TOTAL_MARATHON_KM;
          s.outcome = 'DEFEAT';
          setKijimunaKm(TOTAL_MARATHON_KM);
          setOutcome('DEFEAT');
          audioRef.current?.playStumble();
        }
      }

      // Update particles & floaters
      for (let i = s.particles.length - 1; i >= 0; i--) {
        const p = s.particles[i];
        p.life += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.kind === 'confetti' || p.kind === 'spark') {
          p.vy += 170 * dt;
        }
        if (p.life >= p.maxLife) {
          s.particles.splice(i, 1);
        }
      }
      for (let i = s.floaters.length - 1; i >= 0; i--) {
        const f = s.floaters[i];
        f.life += dt;
        f.y -= 28 * dt;
        if (f.life >= f.maxLife) {
          s.floaters.splice(i, 1);
        }
      }

      // ================= RENDER 16-BIT PIXEL ART SCENE =================
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (ctx) {
        ctx.imageSmoothingEnabled = false;
        ctx.save();
        if (s.shakeTimer > 0 && !reducedMotionRef.current) {
          const sx = Math.round((Math.random() - 0.5) * 6);
          const sy = Math.round((Math.random() - 0.5) * 5);
          ctx.translate(sx, sy);
        }

        drawTropicalHorizonAndOcean(ctx, s.time, s.scrollDist);
        drawPerspectiveMarathonTrack(
          ctx,
          s.scrollDist,
          s.time,
          s.taikoPulse,
          s.lane,
          s.luckyKm,
          s.spiritSprintActive
        );

        // Draw Finish Arch approaching near 40.5..42 km
        if (s.luckyKm >= 38.5) {
          const finishZ = Math.max(0.05, Math.min(1.05, 1 - (TOTAL_MARATHON_KM - s.luckyKm) / 3.5));
          drawFinishLineBanner(ctx, finishZ, s.time);
        }

        // Draw Kijimuna rival relative to Lucky's km!
        const kmDiff = s.kijimunaKm - s.luckyKm;
        drawKijimunaRivalOnTrack(ctx, kmDiff, s.time, s.outcome === 'VICTORY');

        // Draw Bamboo Checkpoint Gates scrolling from horizon
        if (s.activeWave) {
          drawCheckpointGateWave(ctx, s.activeWave, s.lane, s.time);
        }

        // Draw Lucky Runner in active lane
        const luckyX = laneCenterXAtY(s.visualLane, LUCKY_SCREEN_Y);
        drawLuckyRunner(
          ctx,
          luckyX,
          LUCKY_SCREEN_Y,
          s.jumpHeight,
          s.time,
          s.stumbleTimer > 0,
          s.pitstopTimer > 0,
          s.spiritSprintActive,
          s.sprintBoostTimer > 0
        );

        // Draw particles
        for (const p of s.particles) {
          const alpha = Math.max(0, 1 - p.life / p.maxLife);
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.fillStyle = p.color;
          ctx.fillRect(Math.round(p.x - p.size * 0.5), Math.round(p.y - p.size * 0.5), p.size, p.size);
          ctx.restore();
        }

        // Draw floating feedback text
        for (const f of s.floaters) {
          const alpha = Math.max(0, 1 - f.life / f.maxLife);
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.font = 'bold 14px monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#0f172a';
          ctx.fillText(f.text, Math.round(f.x) + 1, Math.round(f.y) + 1);
          ctx.fillStyle = f.color;
          ctx.fillText(f.text, Math.round(f.x), Math.round(f.y));
          ctx.restore();
        }

        ctx.restore();
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(rafId);
  }, [spawnBurst, spawnGateWave]);

  const toggleMute = () => {
    const next = toggleGlobalMute();
    setMuted(next);
  };

  const luckyPct = Math.min(100, (luckyKm / TOTAL_MARATHON_KM) * 100);
  const kijimunaPct = Math.min(100, (kijimunaKm / TOTAL_MARATHON_KM) * 100);
  const stageLabel =
    stage === 1
      ? 'Etapa 1/3 · Expressões'
      : stage === 2
      ? 'Etapa 2/3 · Multi-Etapas'
      : 'Etapa 3/3 · Síntese & Sprint';

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[#1a120b] text-white select-none overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label={`Desafio do Campeão ${npc.nome}`}
    >
      {/* Top 16-bit Tropical Marathon HUD */}
      <div className="shrink-0 bg-[#2b1a0e] border-b-2 border-[#facc15]/70 px-3 sm:px-5 py-2 flex flex-wrap items-center justify-between gap-2.5 shadow-lg">
        {/* Left: Marathon Distance Dual Progress + 3 Energy Canteens + Rhythm Multiplier */}
        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          <div className="min-w-[148px]">
            <div className="flex items-center justify-between gap-2 text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
              <span>{stageLabel}</span>
              <span className="tabular-nums text-white">{luckyKm.toFixed(1)}/42 km</span>
            </div>
            {/* Race Progress Bar: Lucky (Gold/Emerald) vs Kijimuna (Crimson) */}
            <div className="relative mt-1 w-40 sm:w-44 h-3 bg-[#140c06] border border-amber-700/90 overflow-visible">
              <div
                className="h-full bg-gradient-to-r from-[#d97706] via-[#facc15] to-[#10b981] transition-all duration-150"
                style={{ width: `${luckyPct}%` }}
              />
              {/* Kijimuna marker */}
              <div
                className="absolute -top-1 w-2 h-5 bg-[#ef4444] border border-white transition-all duration-150"
                style={{ left: `calc(${kijimunaPct}% - 4px)` }}
                title={`Kijimuna: ${kijimunaKm.toFixed(1)} km`}
              />
              {/* Lucky marker */}
              <div
                className="absolute -top-1 w-2.5 h-5 bg-[#fde047] border border-[#140c06] transition-all duration-150"
                style={{ left: `calc(${luckyPct}% - 5px)` }}
                title={`Lucky: ${luckyKm.toFixed(1)} km`}
              />
            </div>
            <div className="mt-0.5 flex items-center justify-between text-[9px] text-amber-100/80 tabular-nums">
              <span>Lucky {luckyKm.toFixed(1)}km</span>
              <span>·</span>
              <span className="text-rose-300">Kijimuna {kijimunaKm.toFixed(1)}km</span>
            </div>
          </div>

          {/* 3 Cantis de Energia */}
          <div
            className="flex items-center gap-1 bg-[#1b1008] border border-amber-700/80 px-2 py-1"
            aria-label={`Cantis de Energia: ${canteens} de ${MAX_CANTEENS}`}
            title="Cantis de Energia contra tropeços"
          >
            {Array.from({ length: MAX_CANTEENS }).map((_, idx) => {
              const active = idx < canteens;
              return (
                <svg
                  key={idx}
                  viewBox="0 0 12 16"
                  className={`w-3.5 h-4.5 transition-opacity ${active ? 'opacity-100' : 'opacity-25'}`}
                  shapeRendering="crispEdges"
                  aria-hidden="true"
                >
                  <rect x="4" y="1" width="4" height="2" fill={active ? '#fde047' : '#475569'} />
                  <rect x="2" y="3" width="8" height="11" fill={active ? '#0284c7' : '#334155'} />
                  <rect x="3" y="4" width="6" height="9" fill={active ? '#38bdf8' : '#475569'} />
                  <rect x="2" y="7" width="8" height="2" fill={active ? '#f59e0b' : '#1e293b'} />
                </svg>
              );
            })}
          </div>

          {/* Ritmo Multiplier & Stage 3 Sprint Meter */}
          <div
            className={`px-2.5 py-1 text-center border ${
              spiritSprintActive
                ? 'bg-emerald-950 border-[#10b981] shadow-[0_0_12px_rgba(16,185,129,0.55)]'
                : multiplier >= 3
                ? 'bg-amber-950 border-[#fde047]'
                : 'bg-[#1b1008] border-amber-700/70'
            }`}
          >
            <div className="text-[9px] font-bold uppercase text-amber-300 leading-none">
              {spiritSprintActive ? 'ESPÍRITOS!' : 'Ritmo'}
            </div>
            <div className="text-xs font-black text-white tabular-nums leading-tight">
              x{multiplier}
              {stage === 3 && !spiritSprintActive ? ` · ${stage3Streak}/3` : ''}
            </div>
          </div>
        </div>

        {/* Center: Painel de Checkpoint Tropical */}
        <div className="flex-1 min-w-[230px] max-w-xl mx-auto bg-[#3c2313] border-2 border-[#fde047] px-3 py-1.5 text-center shadow-[0_0_14px_rgba(250,204,21,0.2)]">
          <div className="flex items-center justify-center gap-2 flex-wrap">
            <span className="text-[10px] font-bold uppercase tracking-wide text-amber-300">
              {promptTag}
            </span>
            <span className="text-amber-500" aria-hidden="true">
              ·
            </span>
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
              className="min-h-[36px] sm:min-h-[40px] px-2.5 py-1 bg-[#5c361c] hover:bg-[#734525] border border-amber-400/70 text-[10px] font-bold text-amber-100 cursor-pointer shrink-0 whitespace-nowrap"
            >
              {showHint ? 'Ocultar' : 'Dica'}
            </button>
          </div>
          {showHint && (
            <div className="text-[11px] text-amber-100 mt-0.5 leading-tight">{hintText}</div>
          )}
        </div>

        {/* Right: Audio + Exit */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleMute}
            className="min-h-[44px] min-w-[44px] px-2.5 py-1.5 bg-[#3c2313] hover:bg-[#52301b] border border-amber-600 text-amber-100 text-xs font-bold flex items-center justify-center cursor-pointer"
            title={muted ? 'Ativar áudio' : 'Silenciar áudio'}
            aria-label={muted ? 'Ativar áudio' : 'Silenciar áudio'}
          >
            <AudioSoundIcon size={15} muted={muted} />
          </button>

          <button
            type="button"
            onClick={() => {
              Som.click();
              onClose();
            }}
            className="min-h-[44px] min-w-[44px] px-3 py-1.5 bg-[#3c2313] hover:bg-[#52301b] border border-rose-500/70 text-rose-100 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <CloseCrossIcon size={13} />
            <span className="hidden sm:inline">Sair</span>
          </button>
        </div>
      </div>

      {/* Main Tropical Marathon Canvas Viewport */}
      <div className="relative flex-1 min-h-0 w-full flex items-center justify-center bg-[#140c06] overflow-hidden">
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

        {/* Transient Stage / Stumble / Spirit Sprint Banner */}
        <AnimatePresence>
          {bannerMsg && (outcome === 'PLAYING' || outcome === 'STAGE_TRANSITION') && (
            <motion.div
              key={bannerMsg}
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 bg-[#231409]/95 border-2 border-[#fde047] text-amber-100 px-4 py-1.5 text-xs sm:text-sm font-bold shadow-xl text-center max-w-lg"
            >
              {bannerMsg}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Touch Lane & Jump Controls */}
        {isTouch && outcome === 'PLAYING' && (
          <div className="absolute bottom-3 left-3 right-3 z-10 flex items-center justify-between pointer-events-none">
            <div className="flex items-center gap-2 pointer-events-auto">
              <button
                type="button"
                onPointerDown={() => shiftLane(-1)}
                aria-label="Trocar para pista à esquerda"
                className="min-h-[48px] min-w-[54px] bg-[#2b1a0e]/90 border-2 border-amber-400 text-white font-black text-base shadow-lg active:scale-95"
              >
                ←
              </button>
              <button
                type="button"
                onPointerDown={() => shiftLane(1)}
                aria-label="Trocar para pista à direita"
                className="min-h-[48px] min-w-[54px] bg-[#2b1a0e]/90 border-2 border-amber-400 text-white font-black text-base shadow-lg active:scale-95"
              >
                →
              </button>
            </div>

            <button
              type="button"
              onPointerDown={triggerJumpSprint}
              className="pointer-events-auto min-h-[48px] px-4 py-2 bg-gradient-to-b from-[#fde047] to-[#f59e0b] border-2 border-[#422006] text-[#1e1b18] font-black text-sm shadow-xl active:scale-95 whitespace-nowrap"
            >
              SALTAR SPRINT
            </button>
          </div>
        )}

        {/* Defeat Modal (if Kijimuna crosses 42 km first) */}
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
                className="w-full max-w-md bg-[#f4e1c1] text-[#1e293b] border-4 border-[#d97706] p-6 shadow-2xl text-center"
              >
                <div className="inline-flex items-center justify-center w-12 h-12 bg-amber-100 border-2 border-amber-700 text-amber-800 mb-3">
                  <SportScrollIcon biome="DESERTO" size={26} />
                </div>
                <h3 className="text-xl font-black tracking-tight text-[#0f172a]">
                  Kijimuna Cruzou a Meta Primeiro!
                </h3>
                <p className="text-sm text-[#334155] mt-2 leading-relaxed">
                  Lucky chegou aos {luckyKm.toFixed(1)} km na Etapa {stage}/3. Mantenha o ritmo
                  multiplicador nos portões e salte com Espaço no limiar para ultrapassar o líder!
                </p>
                <div className="mt-3 px-3 py-2 bg-[#ead2aa] border border-[#b48a5a] text-xs font-bold text-[#3d2514]">
                  Dica: {hintText}
                </div>
                <div className="mt-5 flex flex-col sm:flex-row items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      Som.click();
                      resetRace();
                    }}
                    className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 bg-amber-700 hover:bg-amber-600 text-white font-extrabold text-sm flex items-center justify-center gap-2 border-2 border-amber-950 shadow-md cursor-pointer whitespace-nowrap"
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
                    className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 bg-[#d6be96] hover:bg-[#c8ac80] text-[#2b1a10] font-bold text-sm border-2 border-[#78512a] cursor-pointer whitespace-nowrap"
                  >
                    Sair para a Costa
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Solemn 7th & Final Sacred Scroll Victory Ceremony */}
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
                className="w-full max-w-md bg-[#f4e1c1] text-[#1e293b] border-4 border-[#fde047] p-6 shadow-[0_0_50px_rgba(253,224,71,0.5)] text-center"
              >
                <div className="inline-flex items-center justify-center w-14 h-14 bg-[#b45309] border-2 border-amber-300 text-amber-100 shadow-lg mb-3">
                  <SacredScrollIcon size={30} />
                </div>
                <div className="text-xs font-extrabold uppercase tracking-wider text-amber-800 inline-flex items-center gap-1.5">
                  <GoldenSparkleIcon size={14} className="text-amber-600" />
                  <span>
                    {alreadyHadKijimunaScroll
                      ? 'Triunfo na Maratona dos Espíritos'
                      : '7º e Último Pergaminho Sagrado Conquistado'}
                  </span>
                  <GoldenSparkleIcon size={14} className="text-amber-600" />
                </div>
                <h3 className="text-2xl font-black text-[#0f172a] mt-1">
                  Pergaminho da Resistência!
                </h3>
                <p className="text-sm text-[#334155] mt-2 leading-relaxed">
                  Lucky superou os 42,0 km da Maratona Final e ultrapassou o Campeão Kijimuna! O 7º
                  pedestal da Praça Central acendeu em festa por toda a Costa Tropical!
                </p>

                <div className="mt-4 grid grid-cols-2 gap-2 text-xs font-bold">
                  <div className="bg-[#ead2aa] border border-[#b48a5a] py-2 px-3 flex items-center justify-center gap-1.5 text-[#2b1a10]">
                    <TrophyChaliceIcon size={15} className="text-amber-700" />
                    <span className="tabular-nums">Ritmo Máx: x{bestMultiplier}</span>
                  </div>
                  <div className="bg-[#ead2aa] border border-[#b48a5a] py-2 px-3 flex items-center justify-center gap-1.5 text-[#2b1a10]">
                    <SacredScrollIcon size={15} className="text-emerald-700" />
                    <span className="tabular-nums">
                      Portões: {correctCount} · 42,0 km
                    </span>
                  </div>
                </div>

                <div className="mt-5 flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      Som.click();
                      onVictory({
                        stayOnIsland: true,
                        flawless: canteens === MAX_CANTEENS || bestMultiplier >= 4,
                      });
                    }}
                    className="w-full min-h-[48px] px-6 py-3 bg-[#15803d] hover:bg-[#166534] text-white font-black text-sm sm:text-base border-2 border-[#052e16] shadow-lg cursor-pointer whitespace-nowrap"
                  >
                    Voltar à Costa Tropical em Festa
                  </button>
                  {onOpenGrandCeremony && (
                    <button
                      type="button"
                      onClick={() => {
                        Som.click();
                        onOpenGrandCeremony({
                          flawless: canteens === MAX_CANTEENS || bestMultiplier >= 4,
                        });
                      }}
                      className="w-full min-h-[42px] px-5 py-2 bg-[#d97706] hover:bg-[#b45309] text-white font-extrabold text-xs sm:text-sm border-2 border-[#451a03] cursor-pointer whitespace-nowrap"
                    >
                      Ver Cerimônia dos 7 Pergaminhos
                    </button>
                  )}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom Controls Legend */}
      <div className="shrink-0 bg-[#2b1a0e] border-t border-amber-700/70 px-4 py-1.5 flex items-center justify-between text-[11px] text-amber-100/90">
        <span>
          {isTouch
            ? 'Toque numa pista ou use ← / → para mudar de faixa · SALTAR SPRINT no portão'
            : 'Pistas: A/D, Setas ←/→ ou Clique na faixa · Espaço no limiar do portão para Salto Sprint'}
        </span>
        <span className="hidden sm:inline text-emerald-300 font-semibold">
          3 acertos seguidos na Etapa 3 ativam o Sprint Espíritos da Costa!
        </span>
      </div>
    </div>
  );
};

// ======================== PIXEL-ART 16-BITS RENDER HELPERS ========================

function drawTropicalHorizonAndOcean(
  ctx: CanvasRenderingContext2D,
  t: number,
  scrollDist: number
): void {
  // Bright tropical coastal sky gradient bands (crisp 16-bit layers)
  px(ctx, 0, 0, LOGICAL_W, 44, '#0284c7');
  px(ctx, 0, 44, LOGICAL_W, 30, '#38bdf8');
  px(ctx, 0, 74, LOGICAL_W, 24, '#7dd3fc');
  px(ctx, 0, 98, LOGICAL_W, 30, '#bae6fd');

  // Warm sun & drifting pixel clouds
  px(ctx, 92, 20, 26, 26, '#fef08a');
  px(ctx, 96, 24, 18, 18, '#fde047');

  const cloudDrift = Math.round((t * 9) % (LOGICAL_W + 140));
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 230 - cloudDrift + LOGICAL_W + 140) % (LOGICAL_W + 140)) - 70;
    const cy = 22 + (i % 2) * 20;
    px(ctx, cx, cy, 52, 12, '#f8fafc');
    px(ctx, cx + 10, cy - 8, 28, 10, '#ffffff');
  }

  // Turquoise coastal ocean band on horizon (y: 96..128)
  px(ctx, 0, 96, LOGICAL_W, 18, '#0077b6');
  px(ctx, 0, 114, LOGICAL_W, 14, '#00b4d8');

  // Animated sparkling sea foam lines
  const waveShift = Math.round(Math.sin(t * 2.8) * 6);
  for (let wx = 12; wx < LOGICAL_W; wx += 48) {
    px(ctx, wx + waveShift, 106, 18, 2, '#90e0ef');
    px(ctx, wx + 22 - waveShift, 119, 14, 2, '#e0f2fe');
  }

  // Distant coastal lighthouse on right headland with sweeping golden beam
  const lhX = 684;
  const lhY = 60;
  const beamSweep = Math.sin(t * 1.4) * 32;
  ctx.save();
  ctx.fillStyle = 'rgba(254, 240, 138, 0.28)';
  ctx.beginPath();
  ctx.moveTo(lhX + 8, lhY + 8);
  ctx.lineTo(lhX - 110 + beamSweep, lhY - 26);
  ctx.lineTo(lhX - 95 + beamSweep, lhY + 26);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  px(ctx, lhX - 8, lhY + 34, 32, 10, '#475569');
  px(ctx, lhX + 2, lhY + 10, 12, 26, '#f8fafc');
  px(ctx, lhX + 2, lhY + 18, 12, 6, '#dc2626');
  px(ctx, lhX + 3, lhY + 4, 10, 6, '#fef08a');
  px(ctx, lhX + 1, lhY + 1, 14, 4, '#b91c1c');

  // Distant green island hills on left horizon
  const parallax = Math.round((scrollDist * 0.02) % 40);
  px(ctx, 0, 86, 175, 16, '#15803d');
  px(ctx, 24 - parallax * 0.1, 76, 86, 12, '#16a34a');
}

function drawPerspectiveMarathonTrack(
  ctx: CanvasRenderingContext2D,
  scrollDist: number,
  t: number,
  taikoPulse: number,
  activeLane: LaneIndex,
  luckyKm: number,
  spiritSprintActive: boolean
): void {
  // Golden sandy outer beach flanking the marathon track
  px(ctx, 0, HORIZON_Y, LOGICAL_W, LOGICAL_H - HORIZON_Y, '#e9c46a');

  // Perspective horizontal strips for scrolling earth/sand bands & dashed lane dividers
  const stripH = 4;
  for (let y = HORIZON_Y; y < TRACK_BOTTOM_Y; y += stripH) {
    const p = (y - HORIZON_Y) / (TRACK_BOTTOM_Y - HORIZON_Y);
    const zDepth = 1 / (0.14 + p * 0.86);
    const worldRow = Math.floor(zDepth * 16 + scrollDist * 0.16);
    const band = worldRow % 2 === 0;

    const halfW = trackHalfWidthAtY(y);
    const leftX = LOGICAL_W * 0.5 - halfW;
    const rightX = LOGICAL_W * 0.5 + halfW;

    // Outer beach grass & warm sand texture bands
    if (band) {
      px(ctx, 0, y, leftX, stripH, '#d4a373');
      px(ctx, rightX, y, LOGICAL_W - rightX, stripH, '#d4a373');
    }

    // Track wooden/rope curb borders
    px(ctx, leftX - 8, y, 10, stripH, band ? '#7f5539' : '#f8fafc');
    px(ctx, rightX - 2, y, 10, stripH, band ? '#7f5539' : '#f8fafc');

    // Main terracotta & golden marathon dirt surface (#bc6c25 / #d4a373)
    const trackColor = band ? '#bc6c25' : '#ca7a32';
    px(ctx, leftX + 2, y, halfW * 2 - 4, stripH, trackColor);

    // Subtle sunlit highlight on active lane
    const laneCenter = laneCenterXAtY(activeLane, y);
    const laneW = halfW * 0.54;
    ctx.fillStyle = spiritSprintActive
      ? 'rgba(16, 185, 129, 0.22)'
      : 'rgba(254, 240, 138, 0.14)';
    ctx.fillRect(Math.round(laneCenter - laneW * 0.5), y, Math.round(laneW), stripH);

    // Dashed chalk lane dividers separating Left / Center / Right lanes
    if (worldRow % 4 < 2) {
      const div1X = LOGICAL_W * 0.5 - halfW * 0.31;
      const div2X = LOGICAL_W * 0.5 + halfW * 0.31;
      const dashW = Math.max(2, Math.round(2 + p * 4));
      px(ctx, div1X - dashW * 0.5, y, dashW, stripH, '#fffbeb');
      px(ctx, div2X - dashW * 0.5, y, dashW, stripH, '#fffbeb');
    }
  }

  // Scrolling roadside Banyan trees, Hibiscus flowers, and Taiko drums
  for (let i = 0; i < 6; i++) {
    const rawZ = ((i / 6 + (scrollDist * 0.0022)) % 1);
    const y = HORIZON_Y + Math.pow(rawZ, 1.55) * (TRACK_BOTTOM_Y - HORIZON_Y);
    const scale = 0.38 + Math.pow(rawZ, 1.2) * 0.95;
    const halfW = trackHalfWidthAtY(y);
    const leftEdge = LOGICAL_W * 0.5 - halfW;
    const rightEdge = LOGICAL_W * 0.5 + halfW;

    // Left roadside: alternating lush Banyan tree & Taiko drum
    if (i % 2 === 0) {
      drawBanyanTreeProps(ctx, leftEdge - 48 * scale, y, scale, t + i);
    } else {
      drawRoadsideTaikoDrum(ctx, leftEdge - 36 * scale, y, scale, taikoPulse);
    }

    // Right roadside: alternating Hibiscus bush & Banyan tree / Taiko drum
    if (i % 2 === 1) {
      drawBanyanTreeProps(ctx, rightEdge + 48 * scale, y, scale, t + i * 1.4);
    } else {
      drawRoadsideTaikoDrum(ctx, rightEdge + 36 * scale, y, scale, taikoPulse);
      drawHibiscusCluster(ctx, rightEdge + 16 * scale, y + 6 * scale, scale);
    }

    // Left hibiscus accents near curb
    if (i % 3 === 0) {
      drawHibiscusCluster(ctx, leftEdge - 16 * scale, y + 4 * scale, scale);
    }
  }

  // Distance kilometer marker board periodically on shoulder
  const nextKmMark = Math.ceil(luckyKm / 7) * 7;
  if (nextKmMark > 0 && nextKmMark <= 42) {
    const distToMark = nextKmMark - luckyKm;
    if (distToMark >= 0 && distToMark < 1.2) {
      const z = 1 - distToMark / 1.2;
      const y = HORIZON_Y + Math.pow(z, 1.35) * (LUCKY_SCREEN_Y - HORIZON_Y);
      const halfW = trackHalfWidthAtY(y);
      const sx = LOGICAL_W * 0.5 + halfW + 24;
      const sc = 0.55 + z * 0.55;
      ctx.save();
      ctx.translate(Math.round(sx), Math.round(y));
      ctx.scale(sc, sc);
      px(ctx, -3, -28, 6, 28, '#5c3a21');
      px(ctx, -20, -44, 40, 18, '#fef3c7');
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 2;
      ctx.strokeRect(-20, -44, 40, 18);
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#78350f';
      ctx.fillText(`${nextKmMark}km`, 0, -32);
      ctx.restore();
    }
  }
}

function drawBanyanTreeProps(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  t: number
): void {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(scale, scale);

  const sway = Math.round(Math.sin(t * 2.1) * 1.5);
  // Trunk & hanging aerial roots
  px(ctx, -10, -46, 20, 46, '#5c3a21');
  px(ctx, -6, -44, 12, 42, '#7f5539');
  px(ctx, -18, -32, 4, 28, '#5c3a21');
  px(ctx, 14, -30, 4, 26, '#5c3a21');

  // Lush Gajumaru green canopy
  px(ctx, -36 + sway, -76, 72, 34, '#14532d');
  px(ctx, -30 + sway, -84, 60, 32, '#15803d');
  px(ctx, -22 + sway, -88, 44, 22, '#22c55e');
  // Red hibiscus blooms in canopy
  px(ctx, -18 + sway, -70, 6, 6, '#ff4d6d');
  px(ctx, 12 + sway, -76, 6, 6, '#ff4d6d');
  px(ctx, -2 + sway, -64, 5, 5, '#facc15');
  ctx.restore();
}

function drawRoadsideTaikoDrum(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  pulse: number
): void {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y - pulse * 3 * scale));
  ctx.scale(scale, scale);

  // Wooden X-stand
  px(ctx, -12, -14, 5, 14, '#451a03');
  px(ctx, 7, -14, 5, 14, '#451a03');
  // Red lacquered barrel + leather drumhead
  px(ctx, -15, -34, 30, 22, '#7f1d1d');
  px(ctx, -13, -32, 26, 18, '#b91c1c');
  px(ctx, -10, -31, 20, 16, '#f4e285');
  px(ctx, -7, -28, 14, 10, '#fef3c7');
  // Crimson Mitsudomoe emblem
  px(ctx, -2, -25, 4, 4, '#e63946');
  // Pulse ring when drum beats
  if (pulse > 0.25) {
    ctx.strokeStyle = `rgba(250, 204, 21, ${(pulse * 0.8).toFixed(2)})`;
    ctx.lineWidth = 2;
    ctx.strokeRect(-18, -37, 36, 28);
  }
  ctx.restore();
}

function drawHibiscusCluster(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number
): void {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(scale, scale);
  px(ctx, -10, -10, 20, 10, '#15803d');
  px(ctx, -7, -12, 6, 6, '#ff4d6d');
  px(ctx, 2, -11, 6, 6, '#ff4d6d');
  px(ctx, -5, -10, 2, 2, '#fde047');
  px(ctx, 4, -9, 2, 2, '#fde047');
  ctx.restore();
}

function drawFinishLineBanner(
  ctx: CanvasRenderingContext2D,
  z: number,
  t: number
): void {
  const y = HORIZON_Y + Math.pow(z, 1.32) * (LUCKY_SCREEN_Y - HORIZON_Y);
  const halfW = trackHalfWidthAtY(y);
  const leftX = LOGICAL_W * 0.5 - halfW;
  const rightX = LOGICAL_W * 0.5 + halfW;
  const scale = 0.42 + z * 0.72;

  // Checkered finish strip on track ground
  const cellW = Math.max(8, Math.round((halfW * 2) / 14));
  const rowH = Math.max(5, Math.round(9 * scale));
  for (let i = 0; i < 14; i++) {
    const cx = leftX + i * cellW;
    px(ctx, cx, y - rowH, cellW, rowH, i % 2 === 0 ? '#ffffff' : '#0f172a');
    px(ctx, cx, y, cellW, rowH, i % 2 === 0 ? '#0f172a' : '#ffffff');
  }

  // Twin bamboo finish pillars + "META 42 KM" festival arch
  const archH = Math.round(108 * scale);
  px(ctx, leftX - 6 * scale, y - archH, 12 * scale, archH, '#15803d');
  px(ctx, rightX - 6 * scale, y - archH, 12 * scale, archH, '#15803d');
  px(ctx, leftX - 10 * scale, y - archH, halfW * 2 + 20 * scale, 26 * scale, '#b91c1c');
  px(ctx, leftX - 6 * scale, y - archH + 3 * scale, halfW * 2 + 12 * scale, 20 * scale, '#fde047');

  const glow = 0.75 + Math.sin(t * 9) * 0.25;
  ctx.save();
  ctx.globalAlpha = glow;
  ctx.font = `bold ${Math.max(10, Math.round(16 * scale))}px monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#7f1d1d';
  ctx.fillText('META · 42,0 KM · GRANDE MARATONA', LOGICAL_W * 0.5, y - archH + 13 * scale);
  ctx.restore();
}

function drawCheckpointGateWave(
  ctx: CanvasRenderingContext2D,
  wave: CheckpointGateWave,
  playerLane: LaneIndex,
  t: number
): void {
  const zClamped = Math.max(0.02, Math.min(1.16, wave.z));
  const y = HORIZON_Y + Math.pow(zClamped, 1.38) * (LUCKY_SCREEN_Y - HORIZON_Y);
  const scale = 0.34 + Math.pow(zClamped, 1.15) * 0.84;

  for (let laneIdx = 0; laneIdx < 3; laneIdx++) {
    const opt = wave.lanes[laneIdx];
    const cx = laneCenterXAtY(laneIdx, y);
    const isTargeted = playerLane === laneIdx;

    ctx.save();
    ctx.translate(Math.round(cx), Math.round(y));
    ctx.scale(scale, scale);

    // Shadow on sandy track
    ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
    ctx.fillRect(-44, -2, 88, 8);

    // Low hurdle crossbar at threshold (incentivizes Space Jump Sprint!)
    px(ctx, -38, -10, 76, 6, '#92400e');
    px(ctx, -36, -9, 72, 2, '#facc15');

    // Left & Right Bamboo Gate Posts
    px(ctx, -44, -84, 8, 84, '#14532d');
    px(ctx, -42, -82, 5, 80, '#22c55e');
    px(ctx, 36, -84, 8, 84, '#14532d');
    px(ctx, 38, -82, 5, 80, '#22c55e');

    // Hibiscus flowers on top corners
    px(ctx, -46, -86, 9, 9, '#ff4d6d');
    px(ctx, 37, -86, 9, 9, '#ff4d6d');
    px(ctx, -43, -83, 3, 3, '#fde047');
    px(ctx, 40, -83, 3, 3, '#fde047');

    // Top Bamboo Crossbar + Answer Parchment Signboard
    const bgColor =
      wave.resolved && isTargeted
        ? wave.outcome === 'GOOD'
          ? '#d1fae5'
          : '#fee2e2'
        : isTargeted
        ? '#fef9c3'
        : '#fffdf9';
    const borderColor =
      wave.resolved && isTargeted
        ? wave.outcome === 'GOOD'
          ? '#059669'
          : '#dc2626'
        : isTargeted
        ? '#f59e0b'
        : '#451a03';

    px(ctx, -40, -82, 80, 42, borderColor);
    px(ctx, -36, -78, 72, 34, bgColor);

    // Subtle jump threshold ring when gate is close
    if (!wave.resolved && zClamped >= 0.56 && zClamped <= 0.94 && isTargeted) {
      const pulse = 0.5 + 0.5 * Math.sin(t * 16);
      ctx.strokeStyle = `rgba(253, 224, 71, ${(0.55 + pulse * 0.4).toFixed(2)})`;
      ctx.lineWidth = 3;
      ctx.strokeRect(-42, -84, 84, 46);
    }

    // Crisp Option Text
    ctx.font = 'bold 20px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#0f172a';
    ctx.fillText(opt.label, 0, -61);

    ctx.restore();
  }
}

function drawKijimunaRivalOnTrack(
  ctx: CanvasRenderingContext2D,
  kmDiff: number,
  t: number,
  luckyWon: boolean
): void {
  // Position Kijimuna along right shoulder / lane depth according to km gap
  const clampedDiff = Math.max(-2.2, Math.min(4.8, kmDiff));
  // If diff == 0 -> side by side near LUCKY_SCREEN_Y - 12; if ahead -> closer to horizon!
  const zFromHorizon = Math.max(0.12, Math.min(0.98, 0.85 - clampedDiff * 0.14));
  const y = HORIZON_Y + Math.pow(zFromHorizon, 1.35) * (LUCKY_SCREEN_Y - HORIZON_Y);
  const halfW = trackHalfWidthAtY(y);
  const x = LOGICAL_W * 0.5 + halfW * 0.84;
  const scale = 0.52 + zFromHorizon * 0.65;

  const stride = luckyWon ? 0 : Math.sin(t * 18);
  const hop = luckyWon ? 0 : Math.abs(Math.sin(t * 9)) * 4;

  ctx.save();
  ctx.translate(Math.round(x), Math.round(y - hop));
  ctx.scale(scale, scale);

  // Shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
  ctx.fillRect(-12, 8 + hop, 24, 6);

  // Running legs
  px(ctx, -7, 1 + stride * 3, 5, 10, '#1a1618');
  px(ctx, -6, 2 + stride * 3, 3, 8, '#b45309');
  px(ctx, 2, 1 - stride * 3, 5, 10, '#1a1618');
  px(ctx, 3, 2 - stride * 3, 3, 8, '#b45309');

  // Green leaf kilt & tan torso with marathon sash
  px(ctx, -9, -8, 18, 10, '#1a1618');
  px(ctx, -8, -7, 16, 8, '#16a34a');
  px(ctx, -8, -20, 16, 13, '#1a1618');
  px(ctx, -7, -19, 14, 11, '#d97706');
  px(ctx, -7, -15, 14, 3, '#fde047'); // golden marathon sash

  // Fiery red Kijimuna hair & hibiscus crown
  px(ctx, -11, -38, 22, 18, '#1a1618');
  px(ctx, -10, -37, 20, 16, '#ef4444');
  px(ctx, -8, -42, 6, 5, '#dc2626');
  px(ctx, 2, -42, 6, 5, '#dc2626');
  px(ctx, -8, -32, 16, 9, '#d97706');
  // Hibiscus flower
  px(ctx, 5, -38, 7, 6, '#ff4d6d');
  px(ctx, 7, -36, 3, 2, '#fde047');

  // Label badge above Kijimuna
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#0f172a';
  ctx.fillText('KIJIMUNA', 1, -49);
  ctx.fillStyle = '#fca5a5';
  ctx.fillText('KIJIMUNA', 0, -50);

  ctx.restore();
}

function drawLuckyRunner(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  jumpHeight: number,
  t: number,
  stumbling: boolean,
  pitstop: boolean,
  spiritSprint: boolean,
  boost: boolean
): void {
  const lx = Math.round(x);
  const ly = Math.round(y - jumpHeight);
  const stride = Math.sin(t * (spiritSprint ? 22 : 16));
  const tilt = stumbling ? Math.sin(t * 32) * 0.22 : 0;

  // Ground shadow stays on sandy track
  ctx.fillStyle = 'rgba(15, 23, 42, 0.36)';
  const shadowShrink = Math.max(0.55, 1 - jumpHeight / 130);
  ctx.fillRect(
    Math.round(lx - 18 * shadowShrink),
    Math.round(y + 10),
    Math.round(36 * shadowShrink),
    7
  );

  // Sprint Espíritos da Costa golden-emerald aura!
  if (spiritSprint || boost) {
    const auraPulse = 4 + Math.sin(t * 18) * 3;
    ctx.save();
    ctx.fillStyle = spiritSprint ? 'rgba(16, 185, 129, 0.38)' : 'rgba(253, 224, 71, 0.32)';
    ctx.fillRect(lx - 24 - auraPulse * 0.5, ly - 48 - auraPulse * 0.5, 48 + auraPulse, 64 + auraPulse);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2;
    ctx.strokeRect(lx - 22, ly - 46, 44, 60);
    ctx.restore();
  }

  ctx.save();
  ctx.translate(lx, ly);
  ctx.rotate(tilt);

  // Running legs alternating dynamically
  const leftLegY = Math.round(stride * 4);
  const rightLegY = Math.round(-stride * 4);
  px(ctx, -10, 0 + leftLegY, 7, 13, '#1a1618');
  px(ctx, -9, 1 + leftLegY, 5, 11, '#334155');
  px(ctx, 3, 0 + rightLegY, 7, 13, '#1a1618');
  px(ctx, 4, 1 + rightLegY, 5, 11, '#334155');

  // Red ninja marathon tunic + golden waist sash + number bib
  px(ctx, -12, -20, 24, 21, '#1a1618');
  px(ctx, -11, -19, 22, 19, '#dc2626');
  px(ctx, -11, -6, 22, 4, '#facc15');
  // White runner number bib on back
  px(ctx, -7, -16, 14, 9, '#ffffff');
  px(ctx, -4, -13, 8, 3, '#1e293b');

  // Pumping arms
  px(ctx, -17, -18 - leftLegY, 6, 11, '#1a1618');
  px(ctx, -16, -17 - leftLegY, 4, 9, '#fffdf9');
  px(ctx, 11, -18 - rightLegY, 6, 11, '#1a1618');
  px(ctx, 12, -17 - rightLegY, 4, 9, '#fffdf9');

  // Calico cat tail wagging behind
  const tailWag = Math.round(Math.sin(t * 14) * 4);
  px(ctx, -3 + tailWag, -4, 6, 10, '#ea580c');
  px(ctx, -2 + tailWag, 3, 4, 4, '#1e293b');

  // Calico head & black/orange ears
  px(ctx, -13, -40, 26, 21, '#1a1618');
  px(ctx, -12, -39, 24, 19, '#fffdf9');
  px(ctx, -13, -46, 7, 7, '#1e293b'); // Left black ear
  px(ctx, 6, -46, 7, 7, '#ea580c');  // Right ginger ear
  px(ctx, -12, -39, 8, 8, '#1e293b'); // Calico patch
  px(ctx, 4, -39, 8, 7, '#ea580c');

  // Marathon headband (hachimaki) + fluttering crimson ribbon tails!
  px(ctx, -12, -36, 24, 5, '#dc2626');
  px(ctx, -2, -36, 4, 4, '#fde047');
  const ribFlutter = Math.round(Math.sin(t * 20) * 3);
  px(ctx, -22, -35 + ribFlutter, 10, 4, '#dc2626');
  px(ctx, -26, -32 - ribFlutter, 8, 3, '#b91c1c');

  // Pitstop coconut drink badge when recovering canteens
  if (pitstop) {
    px(ctx, 12, -32, 10, 10, '#15803d');
    px(ctx, 15, -36, 2, 5, '#fde047');
  }

  ctx.restore();
}
