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

export interface OtohimeSwimmingMinigameProps {
  npc: NPC;
  isTouch?: boolean;
  onVictory: (options?: { stayOnIsland?: boolean; flawless?: boolean }) => void;
  onFractionSolved?: () => void;
  onClose: () => void;
}

type ActNumber = 1 | 2 | 3;
type SlotIndex = 0 | 1 | 2 | 3;
type GamePhase = 'PLAYING' | 'ACT_TRANSITION' | 'FINALE' | 'VICTORY' | 'DEFEAT';
type TimingRating = 'PERFEITO!' | 'BOM!' | 'ERROU!' | 'FORA DO TEMPO!';

interface LotusOption {
  label: string;
  numericValue: number;
  isCorrect: boolean;
}

interface Act12RoundSpec {
  id: string;
  act: 1 | 2;
  prompt: string;
  hint: string;
  options: [LotusOption, LotusOption, LotusOption, LotusOption];
}

interface Act3SequenceSpec {
  id: string;
  prompt: string;
  hint: string;
  options: [
    { label: string; numericValue: number },
    { label: string; numericValue: number },
    { label: string; numericValue: number },
    { label: string; numericValue: number },
  ];
  /** Indices into sorted ascending order — first 3 smallest values are the target steps */
  targetLabels: [string, string, string];
}

interface ActiveFlowerState {
  slot: SlotIndex;
  label: string;
  numericValue: number;
  isCorrect: boolean;
  x: number;
  y: number;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  goldenLocked: boolean;
  pulse: number;
}

interface WaterParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  kind: 'bubble' | 'foam' | 'petal' | 'sparkle' | 'ring';
}

interface FloatingJudgement {
  x: number;
  y: number;
  text: TimingRating | string;
  color: string;
  life: number;
  maxLife: number;
}

interface KoiFish {
  x: number;
  y: number;
  angle: number;
  speed: number;
  phase: number;
  variant: 'orange' | 'white_red';
}

const LOGICAL_W = 800;
const LOGICAL_H = 480;
const MAX_PEARLS = 3;
const ACT1_ROUNDS_COUNT = 4;
const ACT2_ROUNDS_COUNT = 4;
const ACT3_SEQUENCES_COUNT = 2;

// Spatial slots in ergonomic semicircle matching ←, ↑, ↓, →
const SLOT_COORDS: readonly { x: number; y: number; keyLabel: string; shortKey: string }[] = [
  { x: 185, y: 280, keyLabel: '← / A', shortKey: '←' },
  { x: 400, y: 192, keyLabel: '↑ / W', shortKey: '↑' },
  { x: 400, y: 362, keyLabel: '↓ / S', shortKey: '↓' },
  { x: 615, y: 280, keyLabel: '→ / D', shortKey: '→' },
];

const LUCKY_HOME = { x: 400, y: 282 };

// Act 1 Pool: Frações Decimais ↔ Números Decimais
const ACT1_POOL: Act12RoundSpec[] = [
  {
    id: 'a1_3_10',
    act: 1,
    prompt: 'Qual decimal representa 3/10?',
    hint: '3 décimos ocupa a 1ª casa após a vírgula: 0,3.',
    options: [
      { label: '0,3', numericValue: 0.3, isCorrect: true },
      { label: '0,03', numericValue: 0.03, isCorrect: false },
      { label: '3,0', numericValue: 3.0, isCorrect: false },
      { label: '0,13', numericValue: 0.13, isCorrect: false },
    ],
  },
  {
    id: 'a1_25_100',
    act: 1,
    prompt: 'Converta 25/100 para decimal:',
    hint: '25 centésimos tem duas casas decimais: 0,25.',
    options: [
      { label: '0,25', numericValue: 0.25, isCorrect: true },
      { label: '2,5', numericValue: 2.5, isCorrect: false },
      { label: '0,025', numericValue: 0.025, isCorrect: false },
      { label: '0,52', numericValue: 0.52, isCorrect: false },
    ],
  },
  {
    id: 'a1_7_10',
    act: 1,
    prompt: 'Qual decimal vale 7/10?',
    hint: 'Dividir 7 por 10 desloca uma casa decimal: 0,7.',
    options: [
      { label: '0,7', numericValue: 0.7, isCorrect: true },
      { label: '0,07', numericValue: 0.07, isCorrect: false },
      { label: '7,0', numericValue: 7.0, isCorrect: false },
      { label: '0,17', numericValue: 0.17, isCorrect: false },
    ],
  },
  {
    id: 'a1_45_100',
    act: 1,
    prompt: 'Converta 45/100 para decimal:',
    hint: '4 décimos (0,4) + 5 centésimos (0,05) = 0,45.',
    options: [
      { label: '0,45', numericValue: 0.45, isCorrect: true },
      { label: '4,5', numericValue: 4.5, isCorrect: false },
      { label: '0,54', numericValue: 0.54, isCorrect: false },
      { label: '0,09', numericValue: 0.09, isCorrect: false },
    ],
  },
  {
    id: 'a1_8_100',
    act: 1,
    prompt: 'Qual decimal representa 8/100?',
    hint: 'Atenção aos centésimos! 8 de 100 escreve-se 0,08.',
    options: [
      { label: '0,08', numericValue: 0.08, isCorrect: true },
      { label: '0,8', numericValue: 0.8, isCorrect: false },
      { label: '8,0', numericValue: 8.0, isCorrect: false },
      { label: '0,18', numericValue: 0.18, isCorrect: false },
    ],
  },
  {
    id: 'a1_06_rev',
    act: 1,
    prompt: 'Qual fração decimal equivale a 0,6?',
    hint: 'Uma casa após a vírgula significa décimos: 6/10.',
    options: [
      { label: '6/10', numericValue: 0.6, isCorrect: true },
      { label: '6/100', numericValue: 0.06, isCorrect: false },
      { label: '1/6', numericValue: 1 / 6, isCorrect: false },
      { label: '60/10', numericValue: 6, isCorrect: false },
    ],
  },
];

// Act 2 Pool: Equivalência Fração ↔ Percentagem + Onda Espelho
const ACT2_POOL: Act12RoundSpec[] = [
  {
    id: 'a2_1_4',
    act: 2,
    prompt: 'Acompanhe a Onda Espelho! 1/4 equivale a:',
    hint: '1/4 de 100% é 100 ÷ 4 = 25%.',
    options: [
      { label: '25%', numericValue: 0.25, isCorrect: true },
      { label: '40%', numericValue: 0.4, isCorrect: false },
      { label: '14%', numericValue: 0.14, isCorrect: false },
      { label: '75%', numericValue: 0.75, isCorrect: false },
    ],
  },
  {
    id: 'a2_3_5',
    act: 2,
    prompt: 'Rastreie as flores! 3/5 equivale a:',
    hint: 'Cada 1/5 vale 20%, então 3/5 vale 3 × 20% = 60%.',
    options: [
      { label: '60%', numericValue: 0.6, isCorrect: true },
      { label: '35%', numericValue: 0.35, isCorrect: false },
      { label: '50%', numericValue: 0.5, isCorrect: false },
      { label: '65%', numericValue: 0.65, isCorrect: false },
    ],
  },
  {
    id: 'a2_3_4',
    act: 2,
    prompt: 'Onda Espelho ativa! 3/4 equivale a:',
    hint: 'Três quartos são 3 × 25% = 75%.',
    options: [
      { label: '75%', numericValue: 0.75, isCorrect: true },
      { label: '34%', numericValue: 0.34, isCorrect: false },
      { label: '25%', numericValue: 0.25, isCorrect: false },
      { label: '80%', numericValue: 0.8, isCorrect: false },
    ],
  },
  {
    id: 'a2_1_5',
    act: 2,
    prompt: 'Olhos na água! 1/5 equivale a:',
    hint: '100% dividido em 5 partes iguais dá 20%.',
    options: [
      { label: '20%', numericValue: 0.2, isCorrect: true },
      { label: '15%', numericValue: 0.15, isCorrect: false },
      { label: '50%', numericValue: 0.5, isCorrect: false },
      { label: '25%', numericValue: 0.25, isCorrect: false },
    ],
  },
  {
    id: 'a2_1_2',
    act: 2,
    prompt: 'Onda Espelho! Qual % equivale a 1/2?',
    hint: 'Metade do todo corresponde sempre a 50%.',
    options: [
      { label: '50%', numericValue: 0.5, isCorrect: true },
      { label: '20%', numericValue: 0.2, isCorrect: false },
      { label: '12%', numericValue: 0.12, isCorrect: false },
      { label: '75%', numericValue: 0.75, isCorrect: false },
    ],
  },
  {
    id: 'a2_2_5',
    act: 2,
    prompt: 'Rastreie a troca! 2/5 equivale a:',
    hint: '2/5 = 4/10 = 40/100 = 40%.',
    options: [
      { label: '40%', numericValue: 0.4, isCorrect: true },
      { label: '25%', numericValue: 0.25, isCorrect: false },
      { label: '60%', numericValue: 0.6, isCorrect: false },
      { label: '20%', numericValue: 0.2, isCorrect: false },
    ],
  },
];

// Act 3 Pool: Sequência Crescente em 3 batidas (sempre escolher o MENOR valor restante)
const ACT3_POOL: Act3SequenceSpec[] = [
  {
    id: 'a3_seq1',
    prompt: 'Ordem Crescente: toque o MENOR valor restante',
    hint: 'Compare em centésimos: 0,2 = 0,20 · 1/4 = 0,25 · 50% = 0,50 · 0,85.',
    options: [
      { label: '0,2', numericValue: 0.2 },
      { label: '1/4', numericValue: 0.25 },
      { label: '50%', numericValue: 0.5 },
      { label: '0,85', numericValue: 0.85 },
    ],
    targetLabels: ['0,2', '1/4', '50%'],
  },
  {
    id: 'a3_seq2',
    prompt: 'Ordem Crescente: toque o MENOR valor restante',
    hint: 'Compare em %: 35% · 1/2 = 50% · 0,8 = 80% · 95%.',
    options: [
      { label: '35%', numericValue: 0.35 },
      { label: '1/2', numericValue: 0.5 },
      { label: '0,8', numericValue: 0.8 },
      { label: '95%', numericValue: 0.95 },
    ],
    targetLabels: ['35%', '1/2', '0,8'],
  },
  {
    id: 'a3_seq3',
    prompt: 'Ordem Crescente: toque o MENOR valor restante',
    hint: 'Compare em decimais: 0,15 · 2/5 = 0,40 · 75% = 0,75 · 0,9.',
    options: [
      { label: '0,15', numericValue: 0.15 },
      { label: '2/5', numericValue: 0.4 },
      { label: '75%', numericValue: 0.75 },
      { label: '0,9', numericValue: 0.9 },
    ],
    targetLabels: ['0,15', '2/5', '75%'],
  },
];

function shuffleArray<T>(arr: readonly T[]): T[] {
  const copy: T[] = [...arr];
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

// Japanese Yo / Hirajoshi pentatonic frequencies (D4..A5)
const KOTO_MELODY_ACT1 = [587.33, 659.25, 783.99, 880.0, 783.99, 659.25, 587.33, 440.0];
const KOTO_MELODY_ACT2 = [587.33, 783.99, 880.0, 987.77, 1174.66, 987.77, 880.0, 659.25];
const KOTO_MELODY_ACT3 = [659.25, 880.0, 987.77, 1174.66, 1318.51, 1174.66, 987.77, 880.0];

class OtohimeAudioSynth {
  private masterGain: GainNode | null = null;
  private activeNodes: Set<AudioNode> = new Set();
  private noiseBuffer: AudioBuffer | null = null;

  private ensureMaster(): { ctx: AudioContext; master: GainNode } | null {
    if (Som.muted) return null;
    const ctx = Som.getAudioContext();
    if (!ctx) return null;
    if (!this.masterGain) {
      try {
        this.masterGain = ctx.createGain();
        this.masterGain.gain.value = 0.85;
        this.masterGain.connect(Som.getMusicBus() ?? ctx.destination);
      } catch {
        return null;
      }
    }
    return { ctx, master: this.masterGain };
  }

  public stopAll(): void {
    for (const node of this.activeNodes) {
      try {
        if ('stop' in node && typeof (node as OscillatorNode).stop === 'function') {
          (node as OscillatorNode).stop();
        }
        node.disconnect();
      } catch {
        // Ignore already-stopped nodes
      }
    }
    this.activeNodes.clear();
    if (this.masterGain) {
      try {
        this.masterGain.disconnect();
      } catch {
        // Ignore
      }
      this.masterGain = null;
    }
  }

  public playKotoPluck(freq: number, accent: boolean = false): void {
    const bus = this.ensureMaster();
    if (!bus) return;
    const { ctx, master } = bus;
    const now = ctx.currentTime;

    try {
      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.996, now + 0.34);

      overtone.type = 'sine';
      overtone.frequency.setValueAtTime(freq * 2, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(accent ? 3600 : 2500, now);
      filter.frequency.exponentialRampToValueAtTime(420, now + 0.36);

      const peak = accent ? 0.14 : 0.085;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.38);

      const overtoneGain = ctx.createGain();
      overtoneGain.gain.value = accent ? 0.32 : 0.18;

      osc.connect(filter);
      overtone.connect(overtoneGain);
      overtoneGain.connect(filter);
      filter.connect(gain);
      gain.connect(master);

      this.activeNodes.add(osc);
      this.activeNodes.add(overtone);

      osc.onended = () => {
        this.activeNodes.delete(osc);
        this.activeNodes.delete(overtone);
      };

      osc.start(now);
      overtone.start(now);
      osc.stop(now + 0.4);
      overtone.stop(now + 0.4);
    } catch {
      // Ignore audio edge error
    }
  }

  public playShakuhachiPhrase(baseFreq: number, duration: number = 0.65): void {
    const bus = this.ensureMaster();
    if (!bus) return;
    const { ctx, master } = bus;
    const now = ctx.currentTime;

    try {
      const flute = ctx.createOscillator();
      const vibLfo = ctx.createOscillator();
      const vibGain = ctx.createGain();
      const env = ctx.createGain();

      flute.type = 'sine';
      flute.frequency.setValueAtTime(baseFreq * 0.96, now);
      flute.frequency.exponentialRampToValueAtTime(baseFreq, now + 0.12);

      vibLfo.type = 'sine';
      vibLfo.frequency.setValueAtTime(5.2, now);
      vibGain.gain.setValueAtTime(4.5, now);
      vibLfo.connect(vibGain);
      vibGain.connect(flute.frequency);

      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.055, now + 0.14);
      env.gain.setValueAtTime(0.05, now + duration * 0.72);
      env.gain.exponentialRampToValueAtTime(0.0005, now + duration);

      flute.connect(env);
      env.connect(master);

      // Soft bamboo breath layer
      if (!this.noiseBuffer) {
        const len = Math.floor(ctx.sampleRate * 0.8);
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        this.noiseBuffer = buf;
      }
      const breath = ctx.createBufferSource();
      breath.buffer = this.noiseBuffer;
      const bFilter = ctx.createBiquadFilter();
      bFilter.type = 'bandpass';
      bFilter.frequency.setValueAtTime(baseFreq * 1.4, now);
      bFilter.Q.value = 3.2;
      const bGain = ctx.createGain();
      bGain.gain.setValueAtTime(0.0001, now);
      bGain.gain.linearRampToValueAtTime(0.025, now + 0.1);
      bGain.gain.exponentialRampToValueAtTime(0.0005, now + duration);

      breath.connect(bFilter);
      bFilter.connect(bGain);
      bGain.connect(master);

      this.activeNodes.add(flute);
      this.activeNodes.add(vibLfo);
      this.activeNodes.add(breath);
      flute.onended = () => {
        this.activeNodes.delete(flute);
        this.activeNodes.delete(vibLfo);
        this.activeNodes.delete(breath);
      };

      flute.start(now);
      vibLfo.start(now);
      breath.start(now);
      flute.stop(now + duration + 0.02);
      vibLfo.stop(now + duration + 0.02);
      breath.stop(now + duration + 0.02);
    } catch {
      // Ignore
    }
  }

  public playSwimSplash(): void {
    if (Som.muted) return;
    Som.playNoise(0.11, 0.06, 'bandpass', 700, 1550);
    Som.playTone(420, 'sine', 0.08, 0.045, 620);
  }

  public playHitSuccess(isPerfect: boolean, combo: number): void {
    if (Som.muted) return;
    const scaleMult = 1 + Math.min(4, Math.max(0, combo - 1)) * 0.045;
    if (isPerfect) {
      this.playKotoPluck(783.99 * scaleMult, true);
      setTimeout(() => this.playKotoPluck(1046.5 * scaleMult, true), 55);
      setTimeout(() => this.playKotoPluck(1318.51 * scaleMult, true), 115);
      Som.playTone(1567.98 * scaleMult, 'sine', 0.24, 0.08);
    } else {
      this.playKotoPluck(659.25 * scaleMult, true);
      setTimeout(() => this.playKotoPluck(987.77 * scaleMult, false), 65);
    }
    Som.playNoise(0.16, 0.075, 'bandpass', 900, 2100);
  }

  public playMissSplash(): void {
    if (Som.muted) return;
    Som.playNoise(0.24, 0.16, 'lowpass', 880, 160);
    Som.playTone(195, 'sawtooth', 0.18, 0.11, 88);
    setTimeout(() => Som.playTone(146, 'triangle', 0.2, 0.09, 72), 85);
  }

  public playMirrorWaveCue(): void {
    if (Som.muted) return;
    Som.playNoise(0.32, 0.08, 'bandpass', 480, 1680);
    this.playKotoPluck(587.33, true);
    setTimeout(() => this.playKotoPluck(880.0, true), 110);
  }

  public playFinaleCrescendo(): void {
    if (Som.muted) return;
    const notes = [587.33, 659.25, 783.99, 880.0, 1174.66, 1318.51, 1567.98];
    notes.forEach((f, idx) => {
      setTimeout(() => this.playKotoPluck(f, true), idx * 110);
    });
    setTimeout(() => this.playShakuhachiPhrase(880.0, 1.3), 240);
    setTimeout(() => Som.championVictory(), 900);
  }
}

export const OtohimeSwimmingMinigame: React.FC<OtohimeSwimmingMinigameProps> = ({
  npc,
  isTouch = false,
  onVictory,
  onFractionSolved,
  onClose,
}) => {
  const { isChampionDefeated, settings, toggleMute } = useGameState();
  const reducedMotionRef = useRef(settings.accessibility.reducedMotion);
  reducedMotionRef.current = settings.accessibility.reducedMotion;
  const alreadyHadOtohimeScroll = useMemo(
    () => isChampionDefeated('PALACIO_AGUA'),
    [isChampionDefeated]
  );

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<OtohimeAudioSynth | null>(null);
  if (!audioRef.current) {
    audioRef.current = new OtohimeAudioSynth();
  }

  const [phase, setPhase] = useState<GamePhase>('PLAYING');
  const [act, setAct] = useState<ActNumber>(1);
  const [actProgress, setActProgress] = useState<{ current: number; total: number }>({
    current: 0,
    total: ACT1_ROUNDS_COUNT,
  });
  const [pearls, setPearls] = useState<number>(MAX_PEARLS);
  const [combo, setCombo] = useState<number>(0);
  const [bestCombo, setBestCombo] = useState<number>(0);
  const [perfectCount, setPerfectCount] = useState<number>(0);
  const [promptText, setPromptText] = useState<string>('');
  const [hintText, setHintText] = useState<string>('');
  const [showHint, setShowHint] = useState<boolean>(false);
  const [bannerMsg, setBannerMsg] = useState<string | null>(
    'Ato 1: Nade até a flor correta e aperte Espaço quando o anel brilhar!'
  );
  const [mirrorCue, setMirrorCue] = useState<boolean>(false);
  const [sequenceChain, setSequenceChain] = useState<string[]>([]);
  const [muted, setMuted] = useState<boolean>(settings.audio.muted);

  useEffect(() => {
    setMuted(settings.audio.muted);
    if (settings.audio.muted) {
      audioRef.current?.stopAll();
    }
  }, [settings.audio.muted]);

  const onFractionSolvedRef = useRef(onFractionSolved);
  onFractionSolvedRef.current = onFractionSolved;

  // Mutable high-frequency simulation state
  const simRef = useRef<{
    phase: GamePhase;
    act: ActNumber;
    roundIdx: number;
    act1Deck: Act12RoundSpec[];
    act2Deck: Act12RoundSpec[];
    act3Deck: Act3SequenceSpec[];
    act3StepIdx: number;
    act3TargetLabels: [string, string, string];
    flowers: ActiveFlowerState[];
    selectedSlot: SlotIndex;
    luckyX: number;
    luckyY: number;
    luckyTargetX: number;
    luckyTargetY: number;
    luckyAngle: number;
    pirouetteTimer: number;
    invulnTimer: number;
    pearls: number;
    combo: number;
    bestCombo: number;
    perfectCount: number;
    // Timing & Rhythm clock
    roundClock: number;
    preSwapDelay: number;
    swapDuration: number;
    measureDuration: number;
    swapDoneSounded: boolean;
    lastBeatIndex: number;
    measureResolved: boolean;
    beatGraceTimer: number;
    // Transitions / Finale
    transitionTimer: number;
    transitionNextAct: ActNumber;
    finaleTimer: number;
    // Ambient & VFX
    timeSec: number;
    otohimePoseTimer: number;
    crowdCheerTimer: number;
    particles: WaterParticle[];
    judgements: FloatingJudgement[];
    kois: KoiFish[];
  }>({
    phase: 'PLAYING',
    act: 1,
    roundIdx: 0,
    act1Deck: [],
    act2Deck: [],
    act3Deck: [],
    act3StepIdx: 0,
    act3TargetLabels: ['0,2', '1/4', '50%'],
    flowers: [],
    selectedSlot: 1,
    luckyX: LUCKY_HOME.x,
    luckyY: LUCKY_HOME.y,
    luckyTargetX: SLOT_COORDS[1].x,
    luckyTargetY: SLOT_COORDS[1].y,
    luckyAngle: 0,
    pirouetteTimer: 0,
    invulnTimer: 0,
    pearls: MAX_PEARLS,
    combo: 0,
    bestCombo: 0,
    perfectCount: 0,
    roundClock: 0,
    preSwapDelay: 0,
    swapDuration: 0,
    measureDuration: 2.6,
    swapDoneSounded: false,
    lastBeatIndex: -1,
    measureResolved: false,
    beatGraceTimer: 0,
    transitionTimer: 0,
    transitionNextAct: 2,
    finaleTimer: 0,
    timeSec: 0,
    otohimePoseTimer: 0,
    crowdCheerTimer: 0,
    particles: [],
    judgements: [],
    kois: [
      { x: 165, y: 175, angle: 0.3, speed: 34, phase: 0.2, variant: 'orange' },
      { x: 615, y: 395, angle: 2.8, speed: 29, phase: 1.9, variant: 'white_red' },
      { x: 255, y: 405, angle: -0.4, speed: 26, phase: 3.4, variant: 'orange' },
      { x: 560, y: 165, angle: 2.4, speed: 32, phase: 4.8, variant: 'white_red' },
    ],
  });

  const bannerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const roundTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const triggerBanner = useCallback((msg: string, ms: number = 2500) => {
    if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    setBannerMsg(msg);
    bannerTimerRef.current = setTimeout(() => {
      setBannerMsg(null);
    }, ms);
  }, []);

  const spawnBurst = useCallback(
    (x: number, y: number, color: string, kind: WaterParticle['kind'], count: number) => {
      const s = simRef.current;
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
        const spd = kind === 'petal' ? 35 + Math.random() * 95 : 40 + Math.random() * 110;
        s.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - (kind === 'petal' ? 35 : 0),
          life: 0,
          maxLife: 0.55 + Math.random() * 0.45,
          size: kind === 'petal' ? 4 + Math.random() * 3 : 3 + Math.random() * 3,
          color,
          kind,
        });
      }
    },
    []
  );

  const loadRound = useCallback(
    (targetAct: ActNumber, targetRoundIdx: number, keepStepIdx: number = 0) => {
      const s = simRef.current;
      s.act = targetAct;
      s.roundIdx = targetRoundIdx;
      s.roundClock = 0;
      s.lastBeatIndex = -1;
      s.measureResolved = false;
      s.beatGraceTimer = 0;
      s.swapDoneSounded = false;
      setAct(targetAct);
      setMirrorCue(false);

      if (targetAct === 1) {
        const spec = s.act1Deck[targetRoundIdx % s.act1Deck.length];
        const shuffledOpts = shuffleArray<LotusOption>(spec.options);
        s.preSwapDelay = 0;
        s.swapDuration = 0;
        s.measureDuration = 2.65; // ~90.5 BPM * 4 beats
        s.flowers = shuffledOpts.map((opt, idx) => {
          const slot = idx as SlotIndex;
          const pos = SLOT_COORDS[slot];
          return {
            slot,
            label: opt.label,
            numericValue: opt.numericValue,
            isCorrect: opt.isCorrect,
            x: pos.x,
            y: pos.y,
            fromX: pos.x,
            fromY: pos.y,
            toX: pos.x,
            toY: pos.y,
            goldenLocked: false,
            pulse: 0,
          };
        });
        setPromptText(spec.prompt);
        setHintText(spec.hint);
        setSequenceChain([]);
        setActProgress({ current: targetRoundIdx, total: ACT1_ROUNDS_COUNT });
      } else if (targetAct === 2) {
        const spec = s.act2Deck[targetRoundIdx % s.act2Deck.length];
        const shuffledOpts = shuffleArray<LotusOption>(spec.options);
        s.preSwapDelay = 0.65;
        s.swapDuration = 0.78;
        s.measureDuration = 2.5; // ~96 BPM * 4 beats after swap
        // Pick two distinct slots to swap via Mirror Wave
        const swapPairs: [SlotIndex, SlotIndex][] = [
          [0, 3],
          [1, 2],
          [0, 2],
          [1, 3],
        ];
        const [slotA, slotB] = swapPairs[targetRoundIdx % swapPairs.length];

        s.flowers = shuffledOpts.map((opt, idx) => {
          const initialSlot = idx as SlotIndex;
          const finalSlot: SlotIndex =
            initialSlot === slotA ? slotB : initialSlot === slotB ? slotA : initialSlot;
          const fromPos = SLOT_COORDS[initialSlot];
          const toPos = SLOT_COORDS[finalSlot];
          return {
            slot: finalSlot,
            label: opt.label,
            numericValue: opt.numericValue,
            isCorrect: opt.isCorrect,
            x: fromPos.x,
            y: fromPos.y,
            fromX: fromPos.x,
            fromY: fromPos.y,
            toX: toPos.x,
            toY: toPos.y,
            goldenLocked: false,
            pulse: 0,
          };
        });
        setPromptText(spec.prompt);
        setHintText(spec.hint);
        setSequenceChain([]);
        setActProgress({ current: targetRoundIdx, total: ACT2_ROUNDS_COUNT });
      } else {
        // Act 3: 3-beat ascending order chain
        const spec = s.act3Deck[targetRoundIdx % s.act3Deck.length];
        s.act3StepIdx = keepStepIdx;
        s.act3TargetLabels = spec.targetLabels;
        s.preSwapDelay = 0;
        s.swapDuration = 0;
        s.measureDuration = 2.4; // ~100 BPM * 4 beats per step

        if (keepStepIdx === 0) {
          const shuffledOpts = shuffleArray<{ label: string; numericValue: number }>(spec.options);
          const smallestLabel = spec.targetLabels[0];
          s.flowers = shuffledOpts.map((opt, idx) => {
            const slot = idx as SlotIndex;
            const pos = SLOT_COORDS[slot];
            return {
              slot,
              label: opt.label,
              numericValue: opt.numericValue,
              isCorrect: opt.label === smallestLabel,
              x: pos.x,
              y: pos.y,
              fromX: pos.x,
              fromY: pos.y,
              toX: pos.x,
              toY: pos.y,
              goldenLocked: false,
              pulse: 0,
            };
          });
          setSequenceChain([]);
        } else {
          // Keep current flower slots, lock completed ones, mark next ascending target
          const nextTarget = spec.targetLabels[keepStepIdx];
          s.flowers = s.flowers.map((f) => ({
            ...f,
            isCorrect: !f.goldenLocked && f.label === nextTarget,
          }));
        }

        setPromptText(`${spec.prompt} (${keepStepIdx + 1}/3)`);
        setHintText(spec.hint);
        setActProgress({ current: targetRoundIdx, total: ACT3_SEQUENCES_COUNT });
      }
    },
    []
  );

  const resetMatch = useCallback(() => {
    const s = simRef.current;
    if (roundTimerRef.current) {
      clearTimeout(roundTimerRef.current);
      roundTimerRef.current = null;
    }
    audioRef.current?.stopAll();

    s.phase = 'PLAYING';
    s.act1Deck = shuffleArray(ACT1_POOL).slice(0, ACT1_ROUNDS_COUNT);
    s.act2Deck = shuffleArray(ACT2_POOL).slice(0, ACT2_ROUNDS_COUNT);
    s.act3Deck = shuffleArray(ACT3_POOL).slice(0, ACT3_SEQUENCES_COUNT);
    s.selectedSlot = 1;
    s.luckyX = LUCKY_HOME.x;
    s.luckyY = LUCKY_HOME.y;
    s.luckyTargetX = SLOT_COORDS[1].x;
    s.luckyTargetY = SLOT_COORDS[1].y;
    s.luckyAngle = 0;
    s.pirouetteTimer = 0;
    s.invulnTimer = 0;
    s.pearls = MAX_PEARLS;
    s.combo = 0;
    s.bestCombo = 0;
    s.perfectCount = 0;
    s.particles = [];
    s.judgements = [];
    s.crowdCheerTimer = 0;

    setPhase('PLAYING');
    setPearls(MAX_PEARLS);
    setCombo(0);
    setBestCombo(0);
    setPerfectCount(0);
    setShowHint(false);
    setSequenceChain([]);
    loadRound(1, 0);
    triggerBanner('Ato 1: Frações Decimais! Nade até a lótus certa e aperte Espaço no ritmo!', 2800);
    audioRef.current?.playShakuhachiPhrase(587.33, 0.7);
  }, [loadRound, triggerBanner]);

  // Initialize match on mount
  useEffect(() => {
    resetMatch();
    return () => {
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
      if (roundTimerRef.current) clearTimeout(roundTimerRef.current);
      audioRef.current?.stopAll();
    };
  }, [resetMatch]);

  const moveLuckyToSlot = useCallback((slot: SlotIndex) => {
    const s = simRef.current;
    if (s.phase !== 'PLAYING') return;
    if (s.selectedSlot !== slot) {
      s.selectedSlot = slot;
      const targetPos = SLOT_COORDS[slot];
      s.luckyTargetX = targetPos.x;
      s.luckyTargetY = targetPos.y;
      audioRef.current?.playSwimSplash();
      triggerHaptic(10, reducedMotionRef.current);
      spawnBurst(s.luckyX, s.luckyY, '#bae6fd', 'foam', 6);
    }
  }, [spawnBurst]);

  const handleMissBeat = useCallback(
    (reason: 'ERROU!' | 'FORA DO TEMPO!') => {
      const s = simRef.current;
      if (s.phase !== 'PLAYING' || s.invulnTimer > 0) return;

      s.measureResolved = true;
      s.invulnTimer = 0.95;
      s.pearls = Math.max(0, s.pearls - 1);
      s.combo = 0;
      setPearls(s.pearls);
      setCombo(0);

      audioRef.current?.playMissSplash();
      spawnBurst(s.luckyX, s.luckyY, '#fb7185', 'foam', 12);
      s.judgements.push({
        x: s.luckyX,
        y: s.luckyY - 34,
        text: reason,
        color: '#fda4af',
        life: 0,
        maxLife: 1.0,
      });

      if (s.pearls <= 0) {
        s.phase = 'DEFEAT';
        setPhase('DEFEAT');
        audioRef.current?.stopAll();
        return;
      }

      // Replay the current step/round with a fresh beat cycle
      if (roundTimerRef.current) clearTimeout(roundTimerRef.current);
      if (s.act === 3) {
        triggerBanner('Formação abalada! Recomece este passo na batida certa!', 1800);
        roundTimerRef.current = setTimeout(() => {
          if (simRef.current.phase === 'PLAYING') {
            loadRound(3, simRef.current.roundIdx, simRef.current.act3StepIdx);
          }
        }, 620);
      } else {
        triggerBanner(
          reason === 'ERROU!'
            ? 'Flor incorreta! Perdeu 1 Pérola — tente novamente!'
            : 'Fora do compasso! Aperte Espaço quando o anel tocar as pétalas!',
          1900
        );
        roundTimerRef.current = setTimeout(() => {
          if (simRef.current.phase === 'PLAYING') {
            loadRound(simRef.current.act, simRef.current.roundIdx);
          }
        }, 620);
      }
    },
    [loadRound, spawnBurst, triggerBanner]
  );

  const attemptBeatPirouette = useCallback(() => {
    const s = simRef.current;
    if (s.phase !== 'PLAYING' || s.measureResolved) return;

    const actionStart = s.preSwapDelay + s.swapDuration;
    const elapsedInMeasure = s.roundClock - actionStart;
    if (elapsedInMeasure < 0) {
      // Still during Mirror Wave animation
      s.judgements.push({
        x: s.luckyX,
        y: s.luckyY - 30,
        text: 'AGUARDE A ONDA!',
        color: '#67e8f9',
        life: 0,
        maxLife: 0.7,
      });
      return;
    }

    const phaseProgress = elapsedInMeasure / s.measureDuration;
    // Target hit is at phaseProgress = 1.0.
    // Generous rhythmic hit window: 0.64 .. 1.18 (approx -900ms early down to +450ms late? Wait:
    // Let's keep it tight enough to feel rhythmic yet forgiving for students:
    // PERFECT: |1.0 - p| <= 0.14 (~±350ms? Actually 0.14 * 2.5s = 350ms, let's use 0.11 = ±275ms)
    // GOOD: 0.68 <= p <= 1.15
    if (phaseProgress < 0.66) {
      s.judgements.push({
        x: s.luckyX,
        y: s.luckyY - 32,
        text: 'ESPERE O ANEL!',
        color: '#fde047',
        life: 0,
        maxLife: 0.65,
      });
      return;
    }

    const activeFlower = s.flowers.find((f) => f.slot === s.selectedSlot);
    if (!activeFlower || activeFlower.goldenLocked || !activeFlower.isCorrect) {
      handleMissBeat('ERROU!');
      return;
    }

    const delta = Math.abs(1.0 - phaseProgress);
    const isPerfect = delta <= 0.12;
    const rating: TimingRating = isPerfect ? 'PERFEITO!' : 'BOM!';

    s.measureResolved = true;
    s.pirouetteTimer = 0.65;
    s.otohimePoseTimer = 0.9;
    s.crowdCheerTimer = 1.1;
    s.combo += 1;
    s.bestCombo = Math.max(s.bestCombo, s.combo);
    if (isPerfect) s.perfectCount += 1;

    setCombo(s.combo);
    setBestCombo(s.bestCombo);
    setPerfectCount(s.perfectCount);

    activeFlower.pulse = 1;
    audioRef.current?.playHitSuccess(isPerfect, s.combo);
    triggerHaptic(isPerfect ? 18 : 12, reducedMotionRef.current);
    spawnBurst(
      activeFlower.x,
      activeFlower.y,
      isPerfect ? '#fde047' : '#34d399',
      'sparkle',
      isPerfect ? 18 : 11
    );
    spawnBurst(activeFlower.x, activeFlower.y, '#ffc2d1', 'petal', 8);

    s.judgements.push({
      x: activeFlower.x,
      y: activeFlower.y - 42,
      text: rating,
      color: isPerfect ? '#fde047' : '#6ee7b7',
      life: 0,
      maxLife: 1.05,
    });

    onFractionSolvedRef.current?.();

    // Advance progression
    if (roundTimerRef.current) clearTimeout(roundTimerRef.current);
    if (s.act === 1) {
      const nextRound = s.roundIdx + 1;
      setActProgress({ current: nextRound, total: ACT1_ROUNDS_COUNT });
      if (nextRound >= ACT1_ROUNDS_COUNT) {
        s.phase = 'ACT_TRANSITION';
        s.transitionTimer = 2.0;
        s.transitionNextAct = 2;
        setPhase('ACT_TRANSITION');
        triggerBanner('Ato 1 Completo! Prepare-se para a Onda Espelho do Ato 2!', 2000);
        audioRef.current?.playShakuhachiPhrase(659.25, 0.85);
      } else {
        roundTimerRef.current = setTimeout(() => {
          if (simRef.current.phase === 'PLAYING') loadRound(1, nextRound);
        }, 560);
      }
    } else if (s.act === 2) {
      const nextRound = s.roundIdx + 1;
      setActProgress({ current: nextRound, total: ACT2_ROUNDS_COUNT });
      if (nextRound >= ACT2_ROUNDS_COUNT) {
        s.phase = 'ACT_TRANSITION';
        s.transitionTimer = 2.1;
        s.transitionNextAct = 3;
        setPhase('ACT_TRANSITION');
        triggerBanner('Ato 2 Completo! Rumo ao Grande Finale de Ordem Crescente!', 2100);
        audioRef.current?.playShakuhachiPhrase(783.99, 0.9);
      } else {
        roundTimerRef.current = setTimeout(() => {
          if (simRef.current.phase === 'PLAYING') loadRound(2, nextRound);
        }, 560);
      }
    } else {
      // Act 3: Lock current lotus in radiant gold!
      activeFlower.goldenLocked = true;
      const nextStep = s.act3StepIdx + 1;
      setSequenceChain((prev) => [...prev, activeFlower.label]);

      if (nextStep >= 3) {
        const nextSeq = s.roundIdx + 1;
        setActProgress({ current: nextSeq, total: ACT3_SEQUENCES_COUNT });
        if (nextSeq >= ACT3_SEQUENCES_COUNT) {
          // Trigger Grande Finale Lótus Dourada!
          s.phase = 'FINALE';
          s.finaleTimer = 3.0;
          s.crowdCheerTimer = 3.0;
          setPhase('FINALE');
          triggerBanner('GRANDE FINALE: LÓTUS DOURADA!', 3000);
          audioRef.current?.playFinaleCrescendo();
          spawnBurst(400, 260, '#fde047', 'petal', 34);
          spawnBurst(400, 260, '#f472b6', 'petal', 24);
        } else {
          triggerBanner('Sequência Dourada 1/2 concluída! Última sequência!', 1800);
          roundTimerRef.current = setTimeout(() => {
            if (simRef.current.phase === 'PLAYING') loadRound(3, nextSeq, 0);
          }, 720);
        }
      } else {
        roundTimerRef.current = setTimeout(() => {
          if (simRef.current.phase === 'PLAYING') {
            loadRound(3, s.roundIdx, nextStep);
          }
        }, 500);
      }
    }
  }, [handleMissBeat, loadRound, spawnBurst, triggerBanner]);

  // Keyboard bindings
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        audioRef.current?.stopAll();
        onClose();
        return;
      }
      if (simRef.current.phase !== 'PLAYING') return;

      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        moveLuckyToSlot(0);
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        moveLuckyToSlot(1);
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        moveLuckyToSlot(2);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        moveLuckyToSlot(3);
      } else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        attemptBeatPirouette();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [attemptBeatPirouette, moveLuckyToSlot, onClose]);

  const canvasGestureRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    swiped: boolean;
  } | null>(null);

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (simRef.current.phase !== 'PLAYING') return;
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
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const g = canvasGestureRef.current;
    if (!g || g.pointerId !== e.pointerId || g.swiped || simRef.current.phase !== 'PLAYING') {
      return;
    }
    const dx = e.clientX - g.startX;
    const dy = e.clientY - g.startY;
    if (Math.hypot(dx, dy) < 28) return;
    g.swiped = true;
    if (Math.abs(dx) >= Math.abs(dy)) {
      moveLuckyToSlot(dx < 0 ? 0 : 3);
    } else {
      moveLuckyToSlot(dy < 0 ? 1 : 2);
    }
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const g = canvasGestureRef.current;
    if (!g || g.pointerId !== e.pointerId) return;
    const wasSwiped = g.swiped;
    canvasGestureRef.current = null;
    if (wasSwiped) return;

    const canvas = canvasRef.current;
    if (!canvas || simRef.current.phase !== 'PLAYING') return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = LOGICAL_W / rect.width;
    const scaleY = LOGICAL_H / rect.height;
    const cx = (e.clientX - rect.left) * scaleX;
    const cy = (e.clientY - rect.top) * scaleY;

    // Check closest lotus slot within generous radius
    let clickedSlot: SlotIndex | null = null;
    let bestDist = 76;
    for (let i = 0; i < SLOT_COORDS.length; i++) {
      const pos = SLOT_COORDS[i];
      const d = Math.hypot(cx - pos.x, cy - pos.y);
      if (d < bestDist) {
        bestDist = d;
        clickedSlot = i as SlotIndex;
      }
    }

    if (clickedSlot !== null) {
      const s = simRef.current;
      const alreadyThere = s.selectedSlot === clickedSlot;
      moveLuckyToSlot(clickedSlot);

      // If ring is already inside active beat window or player taps the active flower, perform hit!
      const actionStart = s.preSwapDelay + s.swapDuration;
      const phaseProgress = (s.roundClock - actionStart) / s.measureDuration;
      if (alreadyThere || phaseProgress >= 0.66) {
        attemptBeatPirouette();
      }
    } else {
      // Tap anywhere else on pool to trigger beat pirouette
      attemptBeatPirouette();
    }
  };

  const handleCanvasPointerCancel = () => {
    canvasGestureRef.current = null;
  };

  // Main 60 FPS Canvas Animation & Rhythm Loop
  useEffect(() => {
    let rafId = 0;
    let prevTime = performance.now();

    const drawStage = (ctx: CanvasRenderingContext2D) => {
      const s = simRef.current;
      const t = s.timeSec;
      ctx.imageSmoothingEnabled = false;

      // 1. Deep Nocturnal Palace Backdrop & Outer Moat
      px(ctx, 0, 0, LOGICAL_W, LOGICAL_H, '#031d33');
      // Subtle gradient bands in outer lagoon
      px(ctx, 0, 0, LOGICAL_W, 130, '#042a49');
      px(ctx, 0, 390, LOGICAL_W, 90, '#02182b');

      // Animated gallery spectators (Kappas, Priestesses, Aquatic Spirits) around outer decks
      const beatPulse = Math.abs(Math.sin(t * 4.8)) * (s.crowdCheerTimer > 0 ? 5 : 2.2);
      const drawSpectator = (sx: number, sy: number, kind: number, idx: number) => {
        const bob = Math.round(Math.sin(t * 5.2 + idx * 0.9) * (s.crowdCheerTimer > 0 ? 3.5 : 1.5) - beatPulse * 0.4);
        const y = sy + bob;
        if (kind === 0) {
          // Kappa spectator
          px(ctx, sx - 8, y - 6, 16, 16, '#0f172a');
          px(ctx, sx - 6, y - 4, 12, 12, '#22c55e');
          px(ctx, sx - 4, y - 6, 8, 3, '#7dd3fc'); // water plate
          px(ctx, sx - 3, y - 1, 2, 2, '#0f172a');
          px(ctx, sx + 1, y - 1, 2, 2, '#0f172a');
          px(ctx, sx - 2, y + 2, 4, 2, '#facc15'); // beak
        } else if (kind === 1) {
          // Lotus Priestess spectator
          px(ctx, sx - 8, y - 6, 16, 17, '#0f172a');
          px(ctx, sx - 6, y + 2, 12, 9, '#ff8fab');
          px(ctx, sx - 5, y - 4, 10, 7, '#fde68a');
          px(ctx, sx - 5, y - 5, 10, 3, '#1e293b');
          px(ctx, sx - 3, y - 1, 2, 2, '#0f172a');
          px(ctx, sx + 1, y - 1, 2, 2, '#0f172a');
        } else {
          // Aquatic Spirit orb
          px(ctx, sx - 6, y - 5, 12, 12, '#0c4a6e');
          px(ctx, sx - 5, y - 4, 10, 10, '#67e8f9');
          px(ctx, sx - 3, y - 2, 6, 6, '#ecfeff');
        }
      };

      // Top-left & Top-right stands
      for (let i = 0; i < 6; i++) {
        drawSpectator(56 + i * 34, 46, i % 3, i);
        drawSpectator(574 + i * 34, 46, (i + 1) % 3, i + 6);
      }
      // Left & Right side stands
      for (let i = 0; i < 5; i++) {
        drawSpectator(40, 128 + i * 62, (i + 2) % 3, i + 12);
        drawSpectator(760, 128 + i * 62, i % 3, i + 18);
      }

      // 2. Octagonal Jade-Coral Pool Deck
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(145, 76);
      ctx.lineTo(655, 76);
      ctx.lineTo(724, 145);
      ctx.lineTo(724, 395);
      ctx.lineTo(655, 452);
      ctx.lineTo(145, 452);
      ctx.lineTo(76, 395);
      ctx.lineTo(76, 145);
      ctx.closePath();
      ctx.fillStyle = '#0f766e'; // jade deck rim
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#5eead4';
      ctx.stroke();

      // Inner Octagonal Turquoise Pool (#0096c7 / #48cae4)
      ctx.beginPath();
      ctx.moveTo(162, 96);
      ctx.lineTo(638, 96);
      ctx.lineTo(700, 158);
      ctx.lineTo(700, 384);
      ctx.lineTo(638, 434);
      ctx.lineTo(162, 434);
      ctx.lineTo(100, 384);
      ctx.lineTo(100, 158);
      ctx.closePath();
      const poolGrad = ctx.createLinearGradient(0, 96, 0, 434);
      poolGrad.addColorStop(0, '#0077b6');
      poolGrad.addColorStop(0.5, '#0096c7');
      poolGrad.addColorStop(1, '#48cae4');
      ctx.fillStyle = poolGrad;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#fb7185'; // coral inner rim
      ctx.stroke();
      ctx.clip();

      // Shimmering caustic water bands
      ctx.fillStyle = 'rgba(144, 224, 239, 0.22)';
      for (let w = 0; w < 7; w++) {
        const wy = 128 + w * 46;
        const wx = 120 + Math.sin(t * 1.6 + w) * 28;
        ctx.fillRect(Math.round(wx), wy, 180 + (w % 2) * 70, 4);
        ctx.fillRect(Math.round(wx + 290), wy + 10, 140, 3);
      }

      // Swimming Koi carp beneath the water
      for (const koi of s.kois) {
        const kx = Math.round(koi.x);
        const ky = Math.round(koi.y);
        const tailSway = Math.round(Math.sin(t * 7 + koi.phase) * 3);
        ctx.save();
        ctx.translate(kx, ky);
        ctx.rotate(koi.angle);
        ctx.globalAlpha = 0.68;
        px(ctx, -10, -4, 18, 8, koi.variant === 'orange' ? '#f97316' : '#f8fafc');
        px(ctx, -6, -3, 7, 5, koi.variant === 'orange' ? '#fef08a' : '#ef4444');
        px(ctx, -15, -3 + tailSway * 0.5, 6, 6, koi.variant === 'orange' ? '#fb923c' : '#e2e8f0');
        ctx.restore();
      }

      // Decorative Golden Mandala pattern at pool center during Finale
      if (s.phase === 'FINALE') {
        const bloomP = Math.min(1, 1 - s.finaleTimer / 3.0);
        const rad = 40 + bloomP * 140;
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.7)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(400, 272, rad, 0, Math.PI * 2);
        ctx.stroke();

        // Giant blooming golden lotus petals at pool center
        for (let pIdx = 0; pIdx < 8; pIdx++) {
          const ang = (Math.PI * 2 * pIdx) / 8 + t * 0.8;
          const pxCenter = 400 + Math.cos(ang) * (26 + bloomP * 38);
          const pyCenter = 272 + Math.sin(ang) * (20 + bloomP * 28);
          px(ctx, pxCenter - 10, pyCenter - 10, 20, 20, '#fde047');
          px(ctx, pxCenter - 6, pyCenter - 6, 12, 12, '#fef9c3');
        }
      }

      ctx.restore();

      // 3. Corner Giant Glowing Lotus Blossoms & Floating Paper Lanterns (Tōrō)
      const drawCornerLotus = (lx: number, ly: number) => {
        const glow = 0.72 + Math.sin(t * 3 + lx) * 0.18;
        ctx.save();
        ctx.globalAlpha = glow * 0.35;
        ctx.fillStyle = '#ff8fab';
        ctx.beginPath();
        ctx.arc(lx, ly, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        px(ctx, lx - 16, ly - 4, 32, 12, '#10b981'); // pad
        px(ctx, lx - 12, ly - 10, 24, 14, '#ff758f');
        px(ctx, lx - 8, ly - 14, 16, 12, '#ffb3c6');
        px(ctx, lx - 4, ly - 12, 8, 6, '#fde047');
        ctx.restore();
      };
      drawCornerLotus(116, 124);
      drawCornerLotus(684, 124);
      drawCornerLotus(116, 412);
      drawCornerLotus(684, 412);

      const lanterns = [
        { x: 96, y: 245 },
        { x: 704, y: 245 },
        { x: 224, y: 444 },
        { x: 576, y: 444 },
      ];
      for (const lan of lanterns) {
        const bob = Math.round(Math.sin(t * 2.5 + lan.x) * 2.5);
        ctx.save();
        ctx.globalAlpha = 0.3;
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(lan.x, lan.y + bob, 19, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        px(ctx, lan.x - 8, lan.y + 6 + bob, 16, 4, '#78350f');
        px(ctx, lan.x - 6, lan.y - 6 + bob, 12, 12, '#fde68a');
        px(ctx, lan.x - 4, lan.y - 4 + bob, 8, 8, '#f59e0b');
        px(ctx, lan.x - 7, lan.y - 8 + bob, 14, 3, '#991b1b');
        ctx.restore();
      }

      // 4. Princess Otohime on the Top Stage Coral Dais
      const otohimeY = 66 + Math.round(Math.sin(t * 3.2) * 2.5);
      px(ctx, 356, 76, 88, 22, '#0f172a');
      px(ctx, 360, 78, 80, 18, '#be123c');
      px(ctx, 364, 80, 72, 12, '#fb7185');
      px(ctx, 372, 82, 56, 4, '#fde047');

      // Flowing silk ribbon arcs behind Otohime
      const ribWave = Math.sin(t * 4.5) * 8;
      ctx.strokeStyle = '#67e8f9';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(376, otohimeY - 8);
      ctx.quadraticCurveTo(346, otohimeY - 22 + ribWave, 336, otohimeY + 2);
      ctx.moveTo(424, otohimeY - 8);
      ctx.quadraticCurveTo(454, otohimeY - 22 - ribWave, 464, otohimeY + 2);
      ctx.stroke();

      // Otohime Pixel Sprite
      const danceSwing = Math.round(Math.sin(t * 5.2) * (s.otohimePoseTimer > 0 ? 4 : 2));
      px(ctx, 384, otohimeY - 30, 32, 34, '#0f172a');
      px(ctx, 386, otohimeY - 28, 28, 28, '#0f766e'); // turquoise hair
      px(ctx, 388, otohimeY - 12, 24, 18, '#ff758f'); // coral kimono
      px(ctx, 380, otohimeY - 10 + danceSwing, 10, 12, '#2ec4b6'); // left jade sleeve
      px(ctx, 410, otohimeY - 10 - danceSwing, 10, 12, '#2ec4b6'); // right jade sleeve
      px(ctx, 391, otohimeY - 4, 18, 4, '#fff3b0'); // pearl obi
      px(ctx, 391, otohimeY - 26, 18, 14, '#fff1e6'); // face
      px(ctx, 394, otohimeY - 21, 3, 3, '#1d3557');
      px(ctx, 403, otohimeY - 21, 3, 3, '#1d3557');
      px(ctx, 393, otohimeY - 33, 14, 6, '#fde047'); // shell crown
      px(ctx, 398, otohimeY - 32, 4, 4, '#ff4d6d');

      // 5. Mirror Wave Water Trails (during Act 2 swap)
      if (s.act === 2 && s.swapDuration > 0 && s.roundClock >= s.preSwapDelay && s.roundClock <= s.preSwapDelay + s.swapDuration) {
        for (const f of s.flowers) {
          if (f.fromX !== f.toX || f.fromY !== f.toY) {
            ctx.save();
            ctx.strokeStyle = 'rgba(103, 232, 249, 0.72)';
            ctx.lineWidth = 5;
            ctx.setLineDash([8, 6]);
            ctx.beginPath();
            ctx.moveTo(f.fromX, f.fromY);
            ctx.lineTo(f.x, f.y);
            ctx.stroke();
            ctx.restore();
          }
        }
      }

      // 6. Contracting Luminous Rhythm Ring
      const actionStart = s.preSwapDelay + s.swapDuration;
      const elapsedInMeasure = s.roundClock - actionStart;
      const phaseProgress = Math.max(0, elapsedInMeasure / s.measureDuration);

      if (s.phase === 'PLAYING' && elapsedInMeasure >= 0) {
        const inHitWindow = phaseProgress >= 0.66 && phaseProgress <= 1.15;
        const isPerfectZone = Math.abs(1.0 - phaseProgress) <= 0.12;

        // Draw contracting beat ring around all 4 flowers (brightest on Lucky's flower)
        for (const f of s.flowers) {
          if (f.goldenLocked) continue;
          const isSelected = f.slot === s.selectedSlot;
          const ringRadius = Math.max(36, 40 + (1 - Math.min(1.08, phaseProgress)) * 78);

          ctx.save();
          // Target petal ring at r=40
          ctx.strokeStyle = isSelected
            ? isPerfectZone
              ? 'rgba(253, 224, 71, 0.95)'
              : inHitWindow
              ? 'rgba(52, 211, 153, 0.85)'
              : 'rgba(186, 230, 253, 0.45)'
            : 'rgba(255, 255, 255, 0.18)';
          ctx.lineWidth = isSelected ? 3.5 : 1.5;
          ctx.beginPath();
          ctx.arc(f.x, f.y, 40, 0, Math.PI * 2);
          ctx.stroke();

          // Contracting outer beat ring
          ctx.strokeStyle = isPerfectZone
            ? '#fde047'
            : inHitWindow
            ? '#34d399'
            : isSelected
            ? '#67e8f9'
            : 'rgba(103, 232, 249, 0.35)';
          ctx.lineWidth = isSelected ? 4 : 2;
          ctx.beginPath();
          ctx.arc(f.x, f.y, ringRadius, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }

      // 7. Render the 4 Interactive Lotus Flowers
      for (const f of s.flowers) {
        const fx = Math.round(f.x);
        const fy = Math.round(f.y);
        const isSelected = f.slot === s.selectedSlot;
        const scalePulse = f.pulse > 0 ? 1 + f.pulse * 0.2 : isSelected ? 1.06 : 1.0;

        ctx.save();
        ctx.translate(fx, fy);
        ctx.scale(scalePulse, scalePulse);

        // Lily pad base
        ctx.fillStyle = f.goldenLocked ? '#854d0e' : '#065f46';
        ctx.beginPath();
        ctx.arc(0, 4, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = f.goldenLocked ? '#eab308' : '#10b981';
        ctx.beginPath();
        ctx.arc(0, 2, 30, 0.15, Math.PI * 2 - 0.15);
        ctx.lineTo(0, 2);
        ctx.closePath();
        ctx.fill();

        // Selection halo
        if (isSelected) {
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 2, 36, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Pixel Lotus Petals (8 petals)
        const outerPetal = f.goldenLocked ? '#facc15' : '#ff758f';
        const innerPetal = f.goldenLocked ? '#fef08a' : '#ffc2d1';
        const coreColor = f.goldenLocked ? '#ffffff' : '#fde047';

        for (let pIdx = 0; pIdx < 8; pIdx++) {
          const ang = (Math.PI * 2 * pIdx) / 8 + t * (f.goldenLocked ? 0.6 : 0.12);
          const pxOff = Math.cos(ang) * 18;
          const pyOff = Math.sin(ang) * 14;
          px(ctx, pxOff - 8, pyOff - 7, 16, 14, outerPetal);
          px(ctx, pxOff - 5, pyOff - 4, 10, 8, innerPetal);
        }
        px(ctx, -12, -10, 24, 20, coreColor);

        // Math Value Plaque inside Lotus
        ctx.fillStyle = f.goldenLocked ? '#422006' : '#0f172a';
        ctx.fillRect(-30, -14, 60, 28);
        ctx.strokeStyle = f.goldenLocked ? '#fde047' : isSelected ? '#67e8f9' : '#f472b6';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(-30, -14, 60, 28);

        ctx.fillStyle = f.goldenLocked ? '#fef08a' : '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        if (/^\d+\/\d+$/.test(f.label)) {
          const [num, den] = f.label.split('/');
          ctx.font = 'bold 12px monospace';
          ctx.fillText(num, 0, -6.5);
          ctx.fillRect(-11, -0.5, 22, 2);
          ctx.fillText(den, 0, 7.5);
        } else {
          ctx.font = 'bold 16px monospace';
          ctx.fillText(f.label, 0, 1);
        }

        ctx.restore();

        // Spatial Key Badge anchored to each fixed slot
        const slotMeta = SLOT_COORDS[f.slot];
        ctx.save();
        ctx.fillStyle = isSelected ? '#fde047' : '#0c4a6e';
        ctx.strokeStyle = isSelected ? '#78350f' : '#67e8f9';
        ctx.lineWidth = 2;
        ctx.fillRect(slotMeta.x - 24, slotMeta.y + 36, 48, 18);
        ctx.strokeRect(slotMeta.x - 24, slotMeta.y + 36, 48, 18);
        ctx.fillStyle = isSelected ? '#1e1b18' : '#e0f2fe';
        ctx.font = 'bold 11px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(slotMeta.keyLabel, slotMeta.x, slotMeta.y + 45);
        ctx.restore();
      }

      // 8. Lucky Swimming Sprite (with foam ring & 360° pirouette)
      const lx = Math.round(s.luckyX);
      const ly = Math.round(s.luckyY);
      const isInvulnBlink = s.invulnTimer > 0 && Math.floor(s.invulnTimer * 18) % 2 === 0;
      if (!isInvulnBlink) {
        ctx.save();
        ctx.translate(lx, ly);

        // Swim ripples around Lucky
        const rPulse = 18 + Math.sin(t * 7) * 3;
        ctx.strokeStyle = 'rgba(224, 242, 254, 0.8)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, 6, rPulse, rPulse * 0.55, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Rotate during pirouette
        if (s.pirouetteTimer > 0) {
          const pFrac = 1 - s.pirouetteTimer / 0.65;
          ctx.rotate(pFrac * Math.PI * 2);
          ctx.scale(1.18, 1.18);
        }

        // Lucky cat swimmer pixel art
        px(ctx, -12, -14, 24, 24, '#0f172a');
        px(ctx, -10, -12, 20, 18, '#ffffff'); // white cat head
        // Cat ears
        px(ctx, -11, -18, 7, 7, '#0f172a');
        px(ctx, -10, -16, 5, 5, '#1e293b');
        px(ctx, 4, -18, 7, 7, '#0f172a');
        px(ctx, 5, -16, 5, 5, '#1e293b');
        // Ninja bandana
        px(ctx, -10, -10, 20, 4, '#dc2626');
        px(ctx, -2, -10, 4, 4, '#facc15');
        // Eyes
        px(ctx, -6, -4, 3, 3, '#0f172a');
        px(ctx, 3, -4, 3, 3, '#0f172a');
        // Blush & smile
        px(ctx, -8, 0, 2, 2, '#fda4af');
        px(ctx, 6, 0, 2, 2, '#fda4af');
        // Swim cape / collar
        px(ctx, -8, 4, 16, 6, '#38bdf8');
        ctx.restore();
      }

      // 9. Particles (foam, sparkles, petals)
      for (const pt of s.particles) {
        const alpha = Math.max(0, 1 - pt.life / pt.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        px(ctx, pt.x - pt.size * 0.5, pt.y - pt.size * 0.5, pt.size, pt.size, pt.color);
        ctx.restore();
      }

      // 10. Floating Timing Judgements (PERFEITO!, BOM!, ERROU!)
      for (const j of s.judgements) {
        const alpha = Math.max(0, 1 - j.life / j.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = 'bold 18px monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#0f172a';
        ctx.fillText(j.text, j.x + 2, j.y + 2);
        ctx.fillStyle = j.color;
        ctx.fillText(j.text, j.x, j.y);
        ctx.restore();
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - prevTime) / 1000));
      prevTime = now;

      const s = simRef.current;
      s.timeSec += dt;

      if (s.invulnTimer > 0) s.invulnTimer = Math.max(0, s.invulnTimer - dt);
      if (s.pirouetteTimer > 0) s.pirouetteTimer = Math.max(0, s.pirouetteTimer - dt);
      if (s.otohimePoseTimer > 0) s.otohimePoseTimer = Math.max(0, s.otohimePoseTimer - dt);
      if (s.crowdCheerTimer > 0) s.crowdCheerTimer = Math.max(0, s.crowdCheerTimer - dt);

      // Update Koi swimming gently
      for (const koi of s.kois) {
        koi.x += Math.cos(koi.angle) * koi.speed * dt;
        koi.y += Math.sin(koi.angle) * koi.speed * dt;
        koi.angle += Math.sin(s.timeSec * 0.6 + koi.phase) * 0.25 * dt;
        if (koi.x < 130 || koi.x > 670 || koi.y < 115 || koi.y > 415) {
          koi.angle = Math.atan2(270 - koi.y, 400 - koi.x) + (Math.random() - 0.5) * 0.5;
        }
      }

      // Smoothly swim Lucky toward target lotus slot + emit trailing bubbles
      const dx = s.luckyTargetX - s.luckyX;
      const dy = s.luckyTargetY - s.luckyY;
      const dist = Math.hypot(dx, dy);
      if (dist > 1.5) {
        const lerp = 1 - Math.exp(-13 * dt);
        s.luckyX += dx * lerp;
        s.luckyY += dy * lerp;
        if (Math.random() < 0.45) {
          s.particles.push({
            x: s.luckyX + (Math.random() - 0.5) * 14,
            y: s.luckyY + 8,
            vx: (Math.random() - 0.5) * 18,
            vy: -12 - Math.random() * 14,
            life: 0,
            maxLife: 0.45,
            size: 3,
            color: '#e0f2fe',
            kind: 'bubble',
          });
        }
      }

      // Flower pulse decay
      for (const f of s.flowers) {
        if (f.pulse > 0) f.pulse = Math.max(0, f.pulse - dt * 3);
      }

      // Particle updates
      for (let i = s.particles.length - 1; i >= 0; i--) {
        const p = s.particles[i];
        p.life += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.kind === 'petal') {
          p.vx += Math.sin(s.timeSec * 6 + i) * 20 * dt;
        }
        if (p.life >= p.maxLife) s.particles.splice(i, 1);
      }

      // Judgement float updates
      for (let i = s.judgements.length - 1; i >= 0; i--) {
        const j = s.judgements[i];
        j.life += dt;
        j.y -= 26 * dt;
        if (j.life >= j.maxLife) s.judgements.splice(i, 1);
      }

      // Gameplay Phase Logic
      if (s.phase === 'PLAYING') {
        s.roundClock += dt;

        // Act 2 Mirror Wave Interpolation
        if (s.act === 2 && s.swapDuration > 0) {
          if (s.roundClock >= s.preSwapDelay && s.roundClock <= s.preSwapDelay + s.swapDuration) {
            if (!s.swapDoneSounded) {
              s.swapDoneSounded = true;
              setMirrorCue(true);
              audioRef.current?.playMirrorWaveCue();
            }
            const rawT = (s.roundClock - s.preSwapDelay) / s.swapDuration;
            // Smooth cubic ease
            const eased = rawT < 0.5 ? 4 * rawT * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 3) / 2;
            for (const f of s.flowers) {
              f.x = f.fromX + (f.toX - f.fromX) * eased;
              f.y = f.fromY + (f.toY - f.fromY) * eased;
            }
          } else if (s.roundClock > s.preSwapDelay + s.swapDuration) {
            for (const f of s.flowers) {
              f.x = f.toX;
              f.y = f.toY;
            }
            if (s.swapDoneSounded) {
              setMirrorCue(false);
            }
          }
        }

        // Rhythm Beat Audio Sync (4 beats across measureDuration)
        const actionStart = s.preSwapDelay + s.swapDuration;
        const elapsedInMeasure = s.roundClock - actionStart;
        if (elapsedInMeasure >= 0 && !s.measureResolved) {
          const beatIdx = Math.floor((elapsedInMeasure / s.measureDuration) * 4);
          if (beatIdx > s.lastBeatIndex && beatIdx <= 3) {
            s.lastBeatIndex = beatIdx;
            const melody =
              s.act === 1 ? KOTO_MELODY_ACT1 : s.act === 2 ? KOTO_MELODY_ACT2 : KOTO_MELODY_ACT3;
            const note = melody[(s.roundIdx * 4 + beatIdx) % melody.length];
            audioRef.current?.playKotoPluck(note, beatIdx === 3);
          }

          // Check expired beat window (missed timing!)
          const phaseProgress = elapsedInMeasure / s.measureDuration;
          if (phaseProgress > 1.18) {
            handleMissBeat('FORA DO TEMPO!');
          }
        }
      } else if (s.phase === 'ACT_TRANSITION') {
        s.transitionTimer -= dt;
        if (s.transitionTimer <= 0) {
          s.phase = 'PLAYING';
          setPhase('PLAYING');
          loadRound(s.transitionNextAct, 0);
          if (s.transitionNextAct === 2) {
            triggerBanner('Ato 2: Onda Espelho! Rastreie as flores trocadas e acerte a %!', 2600);
          } else {
            triggerBanner('Ato 3: Toque 3 flores em Ordem Crescente (Menor → Maior)!', 2600);
          }
        }
      } else if (s.phase === 'FINALE') {
        s.finaleTimer -= dt;
        if (Math.random() < 0.35) {
          spawnBurst(
            180 + Math.random() * 440,
            120 + Math.random() * 240,
            Math.random() < 0.5 ? '#fde047' : '#ff8fab',
            'petal',
            2
          );
        }
        if (s.finaleTimer <= 0) {
          s.phase = 'VICTORY';
          setPhase('VICTORY');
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
  }, [handleMissBeat, loadRound, spawnBurst, triggerBanner]);

  const toggleAudioMute = () => {
    const nextMuted = toggleMute();
    setMuted(nextMuted);
    if (nextMuted) {
      audioRef.current?.stopAll();
    }
  };

  const actTitle =
    act === 1
      ? 'Ato 1/3 · Frações Decimais'
      : act === 2
      ? 'Ato 2/3 · % & Onda Espelho'
      : 'Ato 3/3 · Ordem Crescente';

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[#031d33] text-white select-none overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label={`Desafio da Campeã ${npc.nome}`}
    >
      {/* Top 16-bit HUD */}
      <div className="shrink-0 bg-[#052742] border-b-2 border-[#38bdf8]/60 px-3 sm:px-5 py-2 flex flex-wrap items-center justify-between gap-2 shadow-lg">
        {/* Left: Sync Meter + 3 Energy Pearls + Combo */}
        <div className="flex items-center gap-3 shrink-0">
          <div>
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-cyan-300">
              {actTitle}
            </div>
            <div className="mt-0.5 flex items-center gap-1.5">
              <div className="w-24 h-2 bg-[#021424] rounded-sm overflow-hidden border border-cyan-700">
                <div
                  className="h-full bg-gradient-to-r from-[#22d3ee] to-[#fde047] transition-all duration-300"
                  style={{
                    width: `${Math.min(
                      100,
                      Math.round((actProgress.current / Math.max(1, actProgress.total)) * 100)
                    )}%`,
                  }}
                />
              </div>
              <span className="text-[11px] font-black text-amber-200 tabular-nums">
                {actProgress.current}/{actProgress.total}
              </span>
            </div>
          </div>

          {/* 3 Pérolas de Energia */}
          <div className="flex items-center gap-1 bg-[#02182b] border border-cyan-700/80 rounded-lg px-2 py-1">
            {Array.from({ length: MAX_PEARLS }).map((_, idx) => {
              const active = idx < pearls;
              return (
                <span
                  key={idx}
                  aria-label={active ? 'Pérola ativa' : 'Pérola quebrada'}
                  className={`inline-block w-3.5 h-3.5 rounded-full border transition-all ${
                    active
                      ? 'bg-gradient-to-br from-[#ffffff] via-[#bae6fd] to-[#f472b6] border-amber-200 shadow-[0_0_8px_rgba(186,230,253,0.85)]'
                      : 'bg-slate-900 border-slate-700 opacity-35'
                  }`}
                />
              );
            })}
          </div>

          {/* Combo Rítmico */}
          <div className="bg-[#02182b] border border-amber-500/60 rounded-lg px-2 py-1 text-center">
            <div className="text-[9px] uppercase font-bold text-amber-300 leading-none">Combo</div>
            <div className="text-xs font-black text-white tabular-nums leading-tight">
              x{combo}
            </div>
          </div>
        </div>

        {/* Center: Pergaminho Aquático Central */}
        <div className="flex-1 min-w-[220px] max-w-lg mx-auto bg-gradient-to-b from-[#0a3c5c] to-[#052338] border-2 border-[#67e8f9] shadow-[0_0_16px_rgba(103,232,249,0.28)] rounded-xl px-3 py-1.5 text-center">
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

          {act === 3 && (
            <div className="mt-0.5 flex items-center justify-center gap-1.5 text-[11px] font-bold text-amber-200 tabular-nums">
              {[0, 1, 2].map((slotIdx) => (
                <React.Fragment key={slotIdx}>
                  <span
                    className={`px-1.5 py-0.2 rounded border ${
                      sequenceChain[slotIdx]
                        ? 'bg-amber-500/25 border-amber-300 text-amber-200'
                        : 'bg-slate-900/60 border-cyan-700/60 text-cyan-300/70'
                    }`}
                  >
                    {sequenceChain[slotIdx] ?? `${slotIdx + 1}º`}
                  </span>
                  {slotIdx < 2 && <span className="text-cyan-400">→</span>}
                </React.Fragment>
              ))}
            </div>
          )}

          {showHint && (
            <div className="text-[11px] text-cyan-100/95 mt-0.5 leading-tight">{hintText}</div>
          )}
        </div>

        {/* Right: Audio Mute & Exit */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleAudioMute}
            className="min-h-[44px] min-w-[44px] px-2.5 py-1.5 rounded-lg bg-[#083354] hover:bg-[#0d4a75] border border-cyan-600 text-cyan-100 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
            title={muted ? 'Ativar áudio' : 'Silenciar áudio'}
            aria-label={muted ? 'Ativar áudio' : 'Silenciar áudio'}
          >
            <AudioSoundIcon size={15} muted={muted} />
          </button>
          <button
            type="button"
            onClick={() => {
              Som.click();
              audioRef.current?.stopAll();
              onClose();
            }}
            className="min-h-[44px] min-w-[44px] px-3 py-1.5 rounded-lg bg-[#083354] hover:bg-[#0d4a75] border border-rose-500/70 text-rose-100 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <CloseCrossIcon size={13} />
            <span className="hidden sm:inline">Sair</span>
          </button>
        </div>
      </div>

      {/* Main Aquatic Canvas Viewport */}
      <div className="relative flex-1 min-h-0 w-full flex items-center justify-center bg-[#02182b] overflow-hidden">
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

        {/* Transient Choreography Banner */}
        <AnimatePresence>
          {bannerMsg && (phase === 'PLAYING' || phase === 'ACT_TRANSITION' || phase === 'FINALE') && (
            <motion.div
              key={bannerMsg}
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 bg-[#052338]/95 border-2 border-[#fde047] text-amber-100 px-4 py-1.5 rounded-xl text-xs sm:text-sm font-bold shadow-xl text-center max-w-md"
            >
              {bannerMsg}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Mirror Wave Warning in Act 2 */}
        <AnimatePresence>
          {mirrorCue && phase === 'PLAYING' && (
            <motion.div
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 bg-cyan-950/95 border-2 border-[#67e8f9] text-cyan-100 px-4 py-1.5 rounded-xl text-xs sm:text-sm font-black shadow-2xl"
            >
              ONDA ESPELHO! Acompanhe a troca das flores!
            </motion.div>
          )}
        </AnimatePresence>

        {/* Tactile Rhythm Action Button (Touch + Mouse Friendly) */}
        {phase === 'PLAYING' && (
          <div className="absolute bottom-3 right-3 z-10 pointer-events-auto">
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                attemptBeatPirouette();
              }}
              className="min-h-[48px] min-w-[132px] px-4 py-2 rounded-2xl bg-gradient-to-b from-[#fde047] to-[#f59e0b] hover:from-[#fef08a] hover:to-[#fbbf24] border-2 border-[#422006] text-[#1e1b18] font-black text-sm tracking-wide shadow-xl active:scale-95 cursor-pointer touch-none"
            >
              PIRUETA! {isTouch ? '' : '[Espaço]'}
            </button>
          </div>
        )}

        {/* Defeat Modal */}
        <AnimatePresence>
          {phase === 'DEFEAT' && (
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
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-cyan-100 border-2 border-cyan-700 text-cyan-800 mb-3">
                  <SportScrollIcon biome="PALACIO_AGUA" size={26} />
                </div>
                <h3 className="text-xl font-black tracking-tight text-[#0f172a]">
                  Formação Desfeita!
                </h3>
                <p className="text-sm text-[#334155] mt-2 leading-relaxed">
                  As 3 Pérolas de Energia de Lucky apagaram no Ato {act}/3.
                  Nade até a lótus correta e execute a pirueta quando o anel luminoso tocar as pétalas!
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
                    className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl bg-cyan-700 hover:bg-cyan-600 text-white font-extrabold text-sm flex items-center justify-center gap-2 border-2 border-cyan-950 shadow-md cursor-pointer"
                  >
                    <RetryBrushIcon size={16} />
                    <span>Tentar Novamente</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      Som.click();
                      audioRef.current?.stopAll();
                      onClose();
                    }}
                    className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl bg-[#d6be96] hover:bg-[#c8ac80] text-[#2b1a10] font-bold text-sm border-2 border-[#78512a] cursor-pointer"
                  >
                    Sair para o Palácio
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Victory & 5th Sacred Scroll Ceremony */}
        <AnimatePresence>
          {phase === 'VICTORY' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-950/75 backdrop-blur-[2px] flex items-center justify-center p-4 z-20"
            >
              <motion.div
                initial={{ scale: 0.88, y: 18 }}
                animate={{ scale: 1, y: 0 }}
                className="w-full max-w-md bg-[#f4e1c1] text-[#1e293b] border-4 border-[#fde047] rounded-2xl p-6 shadow-[0_0_45px_rgba(103,232,249,0.45)] text-center"
              >
                <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[#0369a1] border-2 border-amber-300 text-amber-200 shadow-lg mb-3">
                  <SacredScrollIcon size={30} />
                </div>
                <div className="text-xs font-extrabold uppercase tracking-wider text-cyan-800">
                  {alreadyHadOtohimeScroll
                    ? 'Espetáculo Subaquático Perfeito'
                    : '5º Pergaminho Sagrado Desbloqueado'}
                </div>
                <h3 className="text-2xl font-black text-[#0f172a] mt-1">
                  Pergaminho da Maré Real!
                </h3>
                <p className="text-sm text-[#334155] mt-2 leading-relaxed">
                  A Princesa Otohime aplaude de pé a coreografia radiante de Lucky sob a Lótus Dourada!
                  O 5º pedestal da Praça Central acendeu em luz turquesa.
                </p>

                <div className="mt-4 grid grid-cols-2 gap-2 text-xs font-bold">
                  <div className="bg-[#ead2aa] border border-[#b48a5a] rounded-lg py-2 px-3 flex items-center justify-center gap-1.5 text-[#2b1a10]">
                    <TrophyChaliceIcon size={15} className="text-amber-700" />
                    <span className="tabular-nums">Combo Máx: x{bestCombo}</span>
                  </div>
                  <div className="bg-[#ead2aa] border border-[#b48a5a] rounded-lg py-2 px-3 flex items-center justify-center gap-1.5 text-[#2b1a10]">
                    <SacredScrollIcon size={15} className="text-cyan-700" />
                    <span className="tabular-nums">Perfeitos: {perfectCount} · Pérolas: {pearls}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    Som.click();
                    audioRef.current?.stopAll();
                    onVictory({ flawless: pearls === MAX_PEARLS || bestCombo >= 6 });
                  }}
                  className="mt-5 w-full min-h-[48px] px-6 py-3 rounded-xl bg-cyan-700 hover:bg-cyan-600 text-white font-black text-sm sm:text-base border-2 border-cyan-950 shadow-lg cursor-pointer"
                >
                  {alreadyHadOtohimeScroll
                    ? 'Voltar ao Palácio Subaquático'
                    : 'Receber 5º Pergaminho & Voltar'}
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
            ? 'Toque numa flor de lótus para nadar até ela e toque em PIRUETA! quando o anel alinhar'
            : 'Nadar: W/A/S/D ou Setas · Pirueta no Compasso: Espaço · Ou clique direto na flor'}
        </span>
        <span className="hidden sm:inline text-amber-300 font-semibold">
          Acerte o anel luminoso sobre as pétalas para manter o Combo!
        </span>
      </div>
    </div>
  );
};
