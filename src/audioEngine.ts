/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AudioSettings } from './types';
import {
  BIOME_SOUNDTRACKS,
  BiomeSoundtrackSpec,
  InstrumentVoice,
  noteToFrequency,
  resolveSoundtrackId,
  SoundtrackId,
  TrackMode,
} from './biomeSoundtracks';

const DEFAULT_AUDIO_SETTINGS: AudioSettings = {
  muted: false,
  masterVolume: 85,
  sfxVolume: 90,
  musicVolume: 70,
};

const SCHEDULER_INTERVAL_MS = 25;
const LOOKAHEAD_SEC = 0.1;
const CROSSFADE_SEC = 0.6;
const MIN_GAIN = 0.0001;

interface ChannelCursor {
  eventIdx: number;
  nextNoteTime: number;
}

interface ActiveTrackSession {
  id: number;
  track: BiomeSoundtrackSpec;
  trackGain: GainNode;
  cursors: ChannelCursor[];
}

/**
 * Motor Musical e de Síntese 16-Bits em Web Audio API.
 * Singleton resiliente com desbloqueio preguiçoso no primeiro gesto,
 * 3 barramentos independentes (master, music com compressor, sfx),
 * sequenciador lookahead (25ms / 100ms), crossfade exponencial de 600ms,
 * ducking automático e pausa em segundo plano.
 */
export class ProceduralAudioEngine {
  private ctx: AudioContext | null = null;
  private masterBus: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private musicCompressor: DynamicsCompressorNode | null = null;
  private musicDuckGain: GainNode | null = null;
  private sharedNoiseBuffer: AudioBuffer | null = null;

  private audioSettings: AudioSettings = { ...DEFAULT_AUDIO_SETTINGS };
  private desiredMode: TrackMode = 'NONE';
  private desiredBiome: string = 'PRACA_CENTRAL';
  private bossPhase: 1 | 2 | 3 = 1;

  private activeSession: ActiveTrackSession | null = null;
  private sessionSeq = 0;
  private retiringTimers = new Map<number, number>();
  private schedulerTimer: number | null = null;
  private duckRestoreTimer: number | null = null;

  private gestureListenersBound = false;
  private visibilityListenerBound = false;
  private unlockedByGesture = false;
  private isTabHidden = false;

  constructor() {
    this.bindGlobalLifecycleListeners();
  }

  private bindGlobalLifecycleListeners(): void {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;

    if (!this.gestureListenersBound) {
      this.gestureListenersBound = true;
      const handleFirstGesture = () => {
        this.unlockedByGesture = true;
        this.ensureContext(true);
      };
      window.addEventListener('pointerdown', handleFirstGesture, { passive: true, capture: true });
      window.addEventListener('keydown', handleFirstGesture, { passive: true, capture: true });
    }

    if (!this.visibilityListenerBound) {
      this.visibilityListenerBound = true;
      this.isTabHidden = document.visibilityState === 'hidden';
      document.addEventListener('visibilitychange', () => {
        const hidden = document.visibilityState === 'hidden';
        this.isTabHidden = hidden;
        if (hidden) {
          this.handleVisibilityPause();
        } else {
          this.handleVisibilityResume();
        }
      });
    }
  }

  private handleVisibilityPause(): void {
    this.stopScheduler();
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {
        // Ignore suspend errors on restrictive browsers
      });
    }
  }

  private handleVisibilityResume(): void {
    if (!this.ctx || this.audioSettings.muted || !this.unlockedByGesture) return;
    if (this.ctx.state === 'suspended') {
      this.ctx
        .resume()
        .then(() => {
          this.reanchorActiveCursors();
          this.syncSequencerLifecycle();
        })
        .catch(() => {
          // Will recover on next gesture
        });
    } else {
      this.reanchorActiveCursors();
      this.syncSequencerLifecycle();
    }
  }

  private reanchorActiveCursors(): void {
    if (!this.ctx || !this.activeSession) return;
    const baseTime = this.ctx.currentTime + 0.04;
    for (const cursor of this.activeSession.cursors) {
      cursor.nextNoteTime = baseTime;
    }
  }

  public getAudioSettings(): AudioSettings {
    return { ...this.audioSettings };
  }

  public isMuted(): boolean {
    return this.audioSettings.muted;
  }

  public setAudioSettings(next: AudioSettings): void {
    this.audioSettings = {
      muted: Boolean(next.muted),
      masterVolume: Math.max(0, Math.min(100, Math.round(next.masterVolume))),
      sfxVolume: Math.max(0, Math.min(100, Math.round(next.sfxVolume))),
      musicVolume: Math.max(0, Math.min(100, Math.round(next.musicVolume))),
    };
    this.applyBusGains();
    this.syncSequencerLifecycle();
  }

  public ensureContext(fromUserGesture: boolean = false): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (fromUserGesture) {
      this.unlockedByGesture = true;
    }

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
      this.ensureAudioGraph();
    } else {
      this.ensureAudioGraph();
    }

    if (this.ctx.state === 'suspended' && !this.isTabHidden) {
      this.ctx
        .resume()
        .then(() => {
          this.reanchorActiveCursors();
          this.syncSequencerLifecycle();
        })
        .catch(() => {
          // Autoplay policy will allow resume on next user gesture
        });
    }

    return this.ctx;
  }

  private ensureAudioGraph(): void {
    if (!this.ctx) return;

    if (!this.masterBus) {
      this.masterBus = this.ctx.createGain();
      this.masterBus.connect(this.ctx.destination);
    }

    if (!this.sfxBus) {
      this.sfxBus = this.ctx.createGain();
      this.sfxBus.connect(this.masterBus);
    }

    if (!this.musicBus) {
      this.musicBus = this.ctx.createGain();
      this.musicBus.connect(this.masterBus);
    }

    if (!this.musicDuckGain) {
      this.musicDuckGain = this.ctx.createGain();
      this.musicDuckGain.gain.value = 1;
      this.musicDuckGain.connect(this.musicBus);
    }

    if (!this.musicCompressor) {
      this.musicCompressor = this.ctx.createDynamicsCompressor();
      this.musicCompressor.threshold.value = -16;
      this.musicCompressor.knee.value = 14;
      this.musicCompressor.ratio.value = 3.2;
      this.musicCompressor.attack.value = 0.008;
      this.musicCompressor.release.value = 0.16;
      this.musicCompressor.connect(this.musicDuckGain);
    }

    this.applyBusGains();
  }

  private applyBusGains(): void {
    if (!this.ctx || !this.masterBus || !this.sfxBus || !this.musicBus) return;
    const now = this.ctx.currentTime;
    const master = this.audioSettings.muted ? 0 : this.audioSettings.masterVolume / 100;
    const sfx = this.audioSettings.sfxVolume / 100;
    const music = this.audioSettings.musicVolume / 100;

    try {
      this.masterBus.gain.setTargetAtTime(master, now, 0.02);
      this.sfxBus.gain.setTargetAtTime(sfx, now, 0.02);
      this.musicBus.gain.setTargetAtTime(music, now, 0.02);
    } catch {
      this.masterBus.gain.value = master;
      this.sfxBus.gain.value = sfx;
      this.musicBus.gain.value = music;
    }
  }

  public getSfxBus(): AudioNode | null {
    const ctx = this.ensureContext();
    if (!ctx) return null;
    this.ensureAudioGraph();
    return this.sfxBus ?? ctx.destination;
  }

  public getMusicBus(): AudioNode | null {
    const ctx = this.ensureContext();
    if (!ctx) return null;
    this.ensureAudioGraph();
    return this.musicCompressor ?? this.musicBus ?? ctx.destination;
  }

  private getNoiseBuffer(): AudioBuffer | null {
    if (!this.ctx) return null;
    if (this.sharedNoiseBuffer && this.sharedNoiseBuffer.sampleRate === this.ctx.sampleRate) {
      return this.sharedNoiseBuffer;
    }
    const sampleRate = this.ctx.sampleRate;
    const length = Math.floor(sampleRate * 1.5);
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.sharedNoiseBuffer = buffer;
    return buffer;
  }

  /**
   * Define a faixa musical desejada conforme modo e bioma (com crossfade exponencial de 600ms).
   */
  public setMusicTrack(mode: TrackMode, biome: string = 'PRACA_CENTRAL'): void {
    const unchanged = this.desiredMode === mode && this.desiredBiome === biome;
    this.desiredMode = mode;
    this.desiredBiome = biome;
    if (mode !== 'BOSS') {
      this.bossPhase = 1;
    }

    if (unchanged && this.activeSession) {
      this.syncSequencerLifecycle();
      return;
    }

    const targetTrackId = resolveSoundtrackId(mode, biome);
    this.transitionToTrack(targetTrackId);
  }

  /**
   * Ajusta a fase do chefe em tempo real (na Fase 3, acelera suavemente o andamento).
   */
  public setBossPhase(phase: 1 | 2 | 3): void {
    this.bossPhase = phase;
  }

  /**
   * Audio ducking suave: reduz musicBus para 40% durante `durationMs` (padrão 400ms)
   * em fanfarras de conquistas, acertos importantes e diálogos principais.
   */
  public duckMusic(durationMs: number = 400, level: number = 0.4): void {
    if (this.audioSettings.muted || !this.ctx || !this.musicDuckGain) return;
    if (this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime;
    const clampedLevel = Math.max(0.15, Math.min(1, level));
    const holdSec = Math.max(0.12, durationMs / 1000);

    try {
      const param = this.musicDuckGain.gain;
      param.cancelScheduledValues(now);
      param.setValueAtTime(Math.max(MIN_GAIN, param.value), now);
      param.exponentialRampToValueAtTime(clampedLevel, now + 0.045);
      param.setValueAtTime(clampedLevel, now + holdSec * 0.65);
      param.exponentialRampToValueAtTime(1.0, now + holdSec);

      if (this.duckRestoreTimer !== null) {
        window.clearTimeout(this.duckRestoreTimer);
      }
      this.duckRestoreTimer = window.setTimeout(() => {
        this.duckRestoreTimer = null;
        if (this.ctx && this.musicDuckGain) {
          try {
            this.musicDuckGain.gain.setTargetAtTime(1.0, this.ctx.currentTime, 0.03);
          } catch {
            // Ignore timing issues on teardown
          }
        }
      }, durationMs + 120);
    } catch {
      // Ignore automation conflicts
    }
  }

  private transitionToTrack(targetTrackId: SoundtrackId | null): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.musicCompressor) {
      return;
    }

    const currentTrackId = this.activeSession?.track.id ?? null;
    if (currentTrackId === targetTrackId) {
      this.syncSequencerLifecycle();
      return;
    }

    const now = ctx.currentTime;
    const hadActiveTrack = this.activeSession !== null;

    if (this.activeSession) {
      this.retireTrackSession(this.activeSession, now, CROSSFADE_SEC);
      this.activeSession = null;
    }

    if (targetTrackId) {
      const spec = BIOME_SOUNDTRACKS[targetTrackId];
      const trackGain = ctx.createGain();
      trackGain.connect(this.musicCompressor);

      const fadeInSec = hadActiveTrack ? CROSSFADE_SEC : 0.1;
      trackGain.gain.setValueAtTime(MIN_GAIN, now);
      trackGain.gain.exponentialRampToValueAtTime(1.0, now + fadeInSec);

      const startAt = now + 0.04;
      const session: ActiveTrackSession = {
        id: ++this.sessionSeq,
        track: spec,
        trackGain,
        cursors: spec.channels.map(() => ({
          eventIdx: 0,
          nextNoteTime: startAt,
        })),
      };
      this.activeSession = session;
    }

    this.syncSequencerLifecycle();
  }

  private retireTrackSession(
    session: ActiveTrackSession,
    now: number,
    fadeSec: number
  ): void {
    try {
      const g = session.trackGain.gain;
      g.cancelScheduledValues(now);
      g.setValueAtTime(Math.max(MIN_GAIN, g.value), now);
      g.exponentialRampToValueAtTime(MIN_GAIN, now + fadeSec);
    } catch {
      // Ignore
    }

    const cleanupId = window.setTimeout(() => {
      this.retiringTimers.delete(session.id);
      try {
        session.trackGain.disconnect();
      } catch {
        // Ignore already disconnected
      }
    }, Math.ceil(fadeSec * 1000) + 90);

    this.retiringTimers.set(session.id, cleanupId);
  }

  private syncSequencerLifecycle(): void {
    const targetTrackId = resolveSoundtrackId(this.desiredMode, this.desiredBiome);
    const shouldPlay =
      !this.isTabHidden &&
      !this.audioSettings.muted &&
      this.audioSettings.masterVolume > 0 &&
      this.audioSettings.musicVolume > 0 &&
      targetTrackId !== null;

    if (!shouldPlay) {
      this.stopScheduler();
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx) return;

    if (!this.activeSession && targetTrackId) {
      this.transitionToTrack(targetTrackId);
      return;
    }

    if (ctx.state === 'running' && this.schedulerTimer === null) {
      this.reanchorActiveCursors();
      this.schedulerTimer = window.setInterval(() => {
        this.schedulerTick();
      }, SCHEDULER_INTERVAL_MS);
    }
  }

  private stopScheduler(): void {
    if (this.schedulerTimer !== null) {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
  }

  private schedulerTick(): void {
    if (
      this.isTabHidden ||
      this.audioSettings.muted ||
      this.audioSettings.masterVolume <= 0 ||
      this.audioSettings.musicVolume <= 0
    ) {
      this.stopScheduler();
      return;
    }

    const ctx = this.ctx;
    const session = this.activeSession;
    if (!ctx || !session || ctx.state !== 'running') return;

    const track = session.track;
    const bpm =
      track.id === 'BOSS_BATTLE' && this.bossPhase >= 3 && track.phase3TempoBpm
        ? track.phase3TempoBpm
        : track.tempoBpm;
    const secondsPerBeat = 60 / bpm;
    const horizon = ctx.currentTime + LOOKAHEAD_SEC;

    for (let chIdx = 0; chIdx < track.channels.length; chIdx++) {
      const channel = track.channels[chIdx];
      const cursor = session.cursors[chIdx];
      if (!cursor || channel.events.length === 0) continue;

      if (cursor.nextNoteTime < ctx.currentTime - 0.05) {
        cursor.nextNoteTime = ctx.currentTime + 0.02;
      }

      let safetyGuard = 0;
      while (cursor.nextNoteTime < horizon && safetyGuard < 16) {
        safetyGuard++;
        const ev = channel.events[cursor.eventIdx];
        const durSec = Math.max(0.05, ev.duration * secondsPerBeat);

        if (ev.note !== null && ev.velocity > 0) {
          this.scheduleInstrumentNote(
            channel.instrument,
            ev.note,
            cursor.nextNoteTime,
            durSec,
            ev.velocity,
            session.trackGain
          );
        }

        cursor.nextNoteTime += durSec;
        cursor.eventIdx = (cursor.eventIdx + 1) % channel.events.length;
      }
    }
  }

  private scheduleInstrumentNote(
    instrument: InstrumentVoice,
    noteName: string,
    time: number,
    durSec: number,
    velocity: number,
    target: AudioNode
  ): void {
    if (instrument === 'taiko' || noteName === 'TAIKO_LOW' || noteName === 'TAIKO_RIM') {
      if (noteName === 'CLAVE') {
        this.playClaveVoice(time, velocity, target);
      } else {
        this.playTaikoVoice(time, noteName === 'TAIKO_RIM' ? 'rim' : 'low', velocity, target);
      }
      return;
    }

    if (instrument === 'clave' || noteName === 'CLAVE') {
      this.playClaveVoice(time, velocity, target);
      return;
    }

    const freq = noteToFrequency(noteName);
    if (!freq) return;

    switch (instrument) {
      case 'koto':
        this.playKotoVoice(time, freq, durSec, velocity, target, false);
        break;
      case 'crystalBell':
        this.playKotoVoice(time, freq, durSec * 1.15, velocity, target, true);
        break;
      case 'shakuhachi':
        this.playShakuhachiVoice(time, freq, durSec, velocity, target);
        break;
      case 'bass16':
        this.playBass16Voice(time, freq, durSec, velocity, target);
        break;
    }
  }

  // ==========================================================================
  // PALETA DE INSTRUMENTOS SINTETIZADOS 16-BITS
  // ==========================================================================

  /**
   * Koto / Shamisen (ou Sino de Cristal quando `crystalMode = true`):
   * Onda triangular + pulso harmónico curto com ataque rápido e decaimento percussivo.
   */
  public playKotoVoice(
    time: number,
    freq: number,
    durSec: number,
    velocity: number,
    target: AudioNode,
    crystalMode: boolean = false
  ): void {
    const ctx = this.ctx;
    if (!ctx) return;

    try {
      const oscMain = ctx.createOscillator();
      const oscPluck = ctx.createOscillator();
      const pluckGain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      const env = ctx.createGain();

      oscMain.type = crystalMode ? 'sine' : 'triangle';
      oscMain.frequency.setValueAtTime(freq, time);

      oscPluck.type = crystalMode ? 'triangle' : 'square';
      oscPluck.frequency.setValueAtTime(freq * (crystalMode ? 2 : 1), time);

      const pluckLevel = crystalMode ? 0.28 : 0.22;
      const pluckDecay = crystalMode ? Math.min(0.24, durSec * 0.65) : 0.065;
      pluckGain.gain.setValueAtTime(pluckLevel, time);
      pluckGain.gain.exponentialRampToValueAtTime(0.001, time + pluckDecay);

      filter.type = 'lowpass';
      filter.Q.value = crystalMode ? 2.2 : 1.6;
      filter.frequency.setValueAtTime(crystalMode ? 4800 : 3200, time);
      filter.frequency.exponentialRampToValueAtTime(crystalMode ? 1200 : 560, time + Math.min(0.45, durSec));

      const peak = Math.max(0.01, Math.min(0.18, velocity * (crystalMode ? 0.13 : 0.15)));
      const tailSec = crystalMode ? Math.max(0.28, durSec * 1.15) : Math.max(0.18, durSec * 0.92);
      env.gain.setValueAtTime(MIN_GAIN, time);
      env.gain.linearRampToValueAtTime(peak, time + 0.006);
      env.gain.exponentialRampToValueAtTime(MIN_GAIN, time + tailSec);

      oscMain.connect(filter);
      oscPluck.connect(pluckGain);
      pluckGain.connect(filter);
      filter.connect(env);
      env.connect(target);

      oscMain.start(time);
      oscPluck.start(time);
      oscMain.stop(time + tailSec + 0.03);
      oscPluck.stop(time + Math.max(pluckDecay, 0.08) + 0.02);
    } catch {
      // Ignore WebAudio scheduling edge cases
    }
  }

  /**
   * Flauta Shakuhachi / Bambu:
   * Senoide filtrada com leve vibrato via LFO + sopro curto em ruído branco filtrado.
   */
  public playShakuhachiVoice(
    time: number,
    freq: number,
    durSec: number,
    velocity: number,
    target: AudioNode
  ): void {
    const ctx = this.ctx;
    if (!ctx) return;

    try {
      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      const env = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * 0.985, time);
      osc.frequency.linearRampToValueAtTime(freq, time + Math.min(0.08, durSec * 0.25));

      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(5.2, time);
      lfoGain.gain.setValueAtTime(0, time);
      lfoGain.gain.linearRampToValueAtTime(freq * 0.009, time + Math.min(0.18, durSec * 0.45));
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(Math.min(2800, freq * 3.1), time);
      filter.Q.value = 0.9;

      const peak = Math.max(0.01, Math.min(0.14, velocity * 0.13));
      const releaseAt = Math.max(time + 0.08, time + durSec * 0.88);
      const stopAt = time + durSec + 0.04;

      env.gain.setValueAtTime(MIN_GAIN, time);
      env.gain.linearRampToValueAtTime(peak, time + Math.min(0.065, durSec * 0.22));
      env.gain.setValueAtTime(peak * 0.85, releaseAt);
      env.gain.exponentialRampToValueAtTime(MIN_GAIN, stopAt);

      osc.connect(filter);
      filter.connect(env);
      env.connect(target);

      osc.start(time);
      lfo.start(time);
      osc.stop(stopAt + 0.02);
      lfo.stop(stopAt + 0.02);

      // Sopro sutil de bambu no ataque
      const noiseBuf = this.getNoiseBuffer();
      if (noiseBuf) {
        const breath = ctx.createBufferSource();
        breath.buffer = noiseBuf;
        const breathFilter = ctx.createBiquadFilter();
        breathFilter.type = 'bandpass';
        breathFilter.frequency.setValueAtTime(Math.min(2400, freq * 2.2), time);
        breathFilter.Q.value = 2.6;

        const breathGain = ctx.createGain();
        const breathDur = Math.min(0.14, durSec * 0.4);
        breathGain.gain.setValueAtTime(MIN_GAIN, time);
        breathGain.gain.linearRampToValueAtTime(peak * 0.28, time + 0.025);
        breathGain.gain.exponentialRampToValueAtTime(MIN_GAIN, time + breathDur);

        breath.connect(breathFilter);
        breathFilter.connect(breathGain);
        breathGain.connect(target);

        breath.start(time);
        breath.stop(time + breathDur + 0.02);
      }
    } catch {
      // Ignore
    }
  }

  /**
   * Baixo 16-bits:
   * Onda dente-de-serra (sawtooth) com filtro passa-baixo ressonante (BiquadFilterNode).
   */
  public playBass16Voice(
    time: number,
    freq: number,
    durSec: number,
    velocity: number,
    target: AudioNode
  ): void {
    const ctx = this.ctx;
    if (!ctx) return;

    try {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const env = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, time);

      filter.type = 'lowpass';
      filter.Q.value = 2.4;
      filter.frequency.setValueAtTime(Math.min(1150, freq * 5.2), time);
      filter.frequency.exponentialRampToValueAtTime(
        Math.max(120, freq * 1.8),
        time + Math.min(0.28, durSec * 0.85)
      );

      const peak = Math.max(0.01, Math.min(0.14, velocity * 0.13));
      const stopAt = time + Math.max(0.08, durSec * 0.92);

      env.gain.setValueAtTime(MIN_GAIN, time);
      env.gain.linearRampToValueAtTime(peak, time + 0.008);
      env.gain.exponentialRampToValueAtTime(peak * 0.55, time + durSec * 0.55);
      env.gain.exponentialRampToValueAtTime(MIN_GAIN, stopAt);

      osc.connect(filter);
      filter.connect(env);
      env.connect(target);

      osc.start(time);
      osc.stop(stopAt + 0.02);
    } catch {
      // Ignore
    }
  }

  /**
   * Percussão Taiko:
   * Oscilador senoidal com queda rápida de frequência (pitch sweep) + impacto da pele.
   */
  public playTaikoVoice(
    time: number,
    kind: 'low' | 'rim',
    velocity: number,
    target: AudioNode
  ): void {
    const ctx = this.ctx;
    if (!ctx) return;

    try {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      const startFreq = kind === 'rim' ? 210 : 138;
      const endFreq = kind === 'rim' ? 88 : 44;
      const dur = kind === 'rim' ? 0.095 : 0.19;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(startFreq, time);
      osc.frequency.exponentialRampToValueAtTime(endFreq, time + dur * 0.72);

      const peak = Math.max(0.02, Math.min(0.22, velocity * (kind === 'rim' ? 0.11 : 0.18)));
      env.gain.setValueAtTime(MIN_GAIN, time);
      env.gain.linearRampToValueAtTime(peak, time + 0.005);
      env.gain.exponentialRampToValueAtTime(MIN_GAIN, time + dur);

      osc.connect(env);
      env.connect(target);

      osc.start(time);
      osc.stop(time + dur + 0.02);

      // Ataque percussivo da pele/aro
      const noiseBuf = this.getNoiseBuffer();
      if (noiseBuf) {
        const snap = ctx.createBufferSource();
        snap.buffer = noiseBuf;
        const filter = ctx.createBiquadFilter();
        filter.type = kind === 'rim' ? 'bandpass' : 'lowpass';
        filter.frequency.setValueAtTime(kind === 'rim' ? 1450 : 620, time);
        filter.Q.value = kind === 'rim' ? 2.5 : 1.0;

        const snapGain = ctx.createGain();
        const snapDur = kind === 'rim' ? 0.045 : 0.06;
        snapGain.gain.setValueAtTime(peak * 0.45, time);
        snapGain.gain.exponentialRampToValueAtTime(MIN_GAIN, time + snapDur);

        snap.connect(filter);
        filter.connect(snapGain);
        snapGain.connect(target);

        snap.start(time);
        snap.stop(time + snapDur + 0.02);
      }
    } catch {
      // Ignore
    }
  }

  /**
   * Claves / Baquetas / Chocalho de madeira:
   * Ruído filtrado agudo + clique ressonante curto.
   */
  public playClaveVoice(time: number, velocity: number, target: AudioNode): void {
    const ctx = this.ctx;
    if (!ctx) return;

    try {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1620, time);
      osc.frequency.exponentialRampToValueAtTime(1180, time + 0.035);

      const peak = Math.max(0.01, Math.min(0.09, velocity * 0.075));
      env.gain.setValueAtTime(MIN_GAIN, time);
      env.gain.linearRampToValueAtTime(peak, time + 0.002);
      env.gain.exponentialRampToValueAtTime(MIN_GAIN, time + 0.042);

      osc.connect(env);
      env.connect(target);
      osc.start(time);
      osc.stop(time + 0.055);

      const noiseBuf = this.getNoiseBuffer();
      if (noiseBuf) {
        const hit = ctx.createBufferSource();
        hit.buffer = noiseBuf;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(3200, time);
        filter.Q.value = 3.2;

        const hitGain = ctx.createGain();
        hitGain.gain.setValueAtTime(peak * 0.55, time);
        hitGain.gain.exponentialRampToValueAtTime(MIN_GAIN, time + 0.032);

        hit.connect(filter);
        filter.connect(hitGain);
        hitGain.connect(target);
        hit.start(time);
        hit.stop(time + 0.045);
      }
    } catch {
      // Ignore
    }
  }

  /**
   * Nota ascendente na escala pentatónica conforme o combo cresce no Modo Contrarrelógio.
   */
  public playTimeAttackComboNote(combo: number): void {
    if (this.isMuted()) return;
    const ctx = this.ensureContext(true);
    const target = this.getSfxBus();
    if (!ctx || !target) return;

    const pentatonic = [
      523.25, // C5
      587.33, // D5
      659.25, // E5
      783.99, // G5
      880.0, // A5
      1046.5, // C6
      1174.66, // D6
      1318.51, // E6
      1567.98, // G6
      1760.0, // A6
    ];
    const idx = Math.max(0, Math.min(pentatonic.length - 1, Math.floor(combo) - 1));
    const freq = pentatonic[idx];
    const now = ctx.currentTime;

    try {
      const osc = ctx.createOscillator();
      const harm = ctx.createOscillator();
      const env = ctx.createGain();
      const harmEnv = ctx.createGain();

      osc.type = combo >= 6 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now);

      harm.type = 'sine';
      harm.frequency.setValueAtTime(freq * 1.5, now + 0.03);

      const peak = Math.min(0.16, 0.095 + Math.min(6, combo) * 0.008);
      env.gain.setValueAtTime(MIN_GAIN, now);
      env.gain.linearRampToValueAtTime(peak, now + 0.01);
      env.gain.exponentialRampToValueAtTime(MIN_GAIN, now + 0.18);

      harmEnv.gain.setValueAtTime(MIN_GAIN, now + 0.03);
      harmEnv.gain.linearRampToValueAtTime(peak * 0.35, now + 0.045);
      harmEnv.gain.exponentialRampToValueAtTime(MIN_GAIN, now + 0.21);

      osc.connect(env);
      harm.connect(harmEnv);
      env.connect(target);
      harmEnv.connect(target);

      osc.start(now);
      harm.start(now + 0.03);
      osc.stop(now + 0.2);
      harm.stop(now + 0.23);
    } catch {
      // Ignore WebAudio scheduling errors
    }
  }

  /**
   * Brilho curto ao ganhar +3s de bónus de tempo em múltiplos de 5 acertos.
   */
  public playTimeAttackTimeBonus(): void {
    if (this.isMuted()) return;
    const ctx = this.ensureContext(true);
    const target = this.getSfxBus();
    if (!ctx || !target) return;

    const now = ctx.currentTime;
    const notes = [
      { freq: 783.99, offset: 0, dur: 0.09 }, // G5
      { freq: 1046.5, offset: 0.065, dur: 0.11 }, // C6
      { freq: 1318.51, offset: 0.13, dur: 0.2 }, // E6
    ];
    for (const n of notes) {
      try {
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(n.freq, now + n.offset);
        env.gain.setValueAtTime(MIN_GAIN, now + n.offset);
        env.gain.linearRampToValueAtTime(0.11, now + n.offset + 0.012);
        env.gain.exponentialRampToValueAtTime(MIN_GAIN, now + n.offset + n.dur);
        osc.connect(env);
        env.connect(target);
        osc.start(now + n.offset);
        osc.stop(now + n.offset + n.dur + 0.02);
      } catch {
        // Ignore
      }
    }
  }

  /**
   * Tick suave nos últimos 5 segundos do Contrarrelógio.
   */
  public playTimeAttackCountdownTick(secondsLeft: number): void {
    if (this.isMuted()) return;
    const ctx = this.ensureContext(true);
    const target = this.getSfxBus();
    if (!ctx || !target) return;

    const now = ctx.currentTime;
    const freq = secondsLeft <= 2 ? 987.77 : 783.99;
    try {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.72, now + 0.055);
      env.gain.setValueAtTime(MIN_GAIN, now);
      env.gain.linearRampToValueAtTime(0.065, now + 0.005);
      env.gain.exponentialRampToValueAtTime(MIN_GAIN, now + 0.065);
      osc.connect(env);
      env.connect(target);
      osc.start(now);
      osc.stop(now + 0.08);
    } catch {
      // Ignore
    }
  }

  /**
   * Tom educativo suave e não-punitivo ao errar uma questão no Contrarrelógio.
   */
  public playTimeAttackSoftError(): void {
    if (this.isMuted()) return;
    const ctx = this.ensureContext(true);
    const target = this.getSfxBus();
    if (!ctx || !target) return;

    const now = ctx.currentTime;
    try {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(246.94, now);
      osc.frequency.exponentialRampToValueAtTime(164.81, now + 0.19);
      env.gain.setValueAtTime(MIN_GAIN, now);
      env.gain.linearRampToValueAtTime(0.09, now + 0.012);
      env.gain.exponentialRampToValueAtTime(MIN_GAIN, now + 0.22);
      osc.connect(env);
      env.connect(target);
      osc.start(now);
      osc.stop(now + 0.24);
    } catch {
      // Ignore
    }
  }

  /**
   * Fanfarra 16-bits curta ao superar o recorde pessoal no Modo Contrarrelógio.
   */
  public playTimeAttackNewRecordFanfare(): void {
    if (this.isMuted()) return;
    const ctx = this.ensureContext(true);
    const target = this.getSfxBus();
    if (!ctx || !target) return;

    this.duckMusic(650, 0.35);
    const now = ctx.currentTime;
    const notes = [
      { freq: 523.25, offset: 0, dur: 0.1 }, // C5
      { freq: 659.25, offset: 0.08, dur: 0.1 }, // E5
      { freq: 783.99, offset: 0.16, dur: 0.11 }, // G5
      { freq: 1046.5, offset: 0.25, dur: 0.32 }, // C6
      { freq: 1318.51, offset: 0.34, dur: 0.34 }, // E6
    ];
    for (const n of notes) {
      try {
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(n.freq, now + n.offset);
        env.gain.setValueAtTime(MIN_GAIN, now + n.offset);
        env.gain.linearRampToValueAtTime(0.115, now + n.offset + 0.012);
        env.gain.exponentialRampToValueAtTime(MIN_GAIN, now + n.offset + n.dur);
        osc.connect(env);
        env.connect(target);
        osc.start(now + n.offset);
        osc.stop(now + n.offset + n.dur + 0.02);
      } catch {
        // Ignore
      }
    }
  }
}

export const audioEngine = new ProceduralAudioEngine();
