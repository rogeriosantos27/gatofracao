/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AudioSettings } from './types';
import { audioEngine } from './audioEngine';
import { TrackMode } from './biomeSoundtracks';

export type MusicTrackMode = TrackMode;

export class SoundManager {
  private skateRollSource: AudioBufferSourceNode | null = null;
  private skateRollFilter: BiquadFilterNode | null = null;
  private skateRollGain: GainNode | null = null;

  public get muted(): boolean {
    return audioEngine.isMuted();
  }

  public set muted(value: boolean) {
    const current = audioEngine.getAudioSettings();
    audioEngine.setAudioSettings({ ...current, muted: Boolean(value) });
  }

  public getAudioSettings(): AudioSettings {
    return audioEngine.getAudioSettings();
  }

  public setAudioSettings(next: AudioSettings): void {
    audioEngine.setAudioSettings(next);
  }

  public garantirContexto(): void {
    audioEngine.ensureContext();
  }

  public getAudioContext(): AudioContext | null {
    return audioEngine.ensureContext();
  }

  public getSfxBus(): AudioNode | null {
    return audioEngine.getSfxBus();
  }

  public getMusicBus(): AudioNode | null {
    return audioEngine.getMusicBus();
  }

  public setMusicTrack(mode: MusicTrackMode, biome: string = 'PRACA_CENTRAL'): void {
    audioEngine.setMusicTrack(mode, biome);
  }

  public setBossPhase(phase: 1 | 2 | 3): void {
    audioEngine.setBossPhase(phase);
  }

  public duckMusic(durationMs: number = 400, level: number = 0.4): void {
    audioEngine.duckMusic(durationMs, level);
  }

  public testAudio(): void {
    this.garantirContexto();
    if (this.muted) return;
    this.duckMusic(400, 0.4);
    this.playTone(523.25, 'triangle', 0.11, 0.12);
    setTimeout(() => this.playTone(659.25, 'triangle', 0.11, 0.12), 85);
    setTimeout(() => this.playTone(783.99, 'square', 0.18, 0.1), 170);
    setTimeout(() => this.playMusicTone(1046.5, 'sine', 0.3, 0.08), 240);
  }

  public playMusicTone(
    frequencia: number,
    tipo: OscillatorType,
    duracao: number,
    volume: number,
    deslizarPara: number = 0
  ): void {
    this.playTone(frequencia, tipo, duracao, volume, deslizarPara, 'music');
  }

  public playTone(
    frequencia: number,
    tipo: OscillatorType,
    duracao: number,
    volume: number,
    deslizarPara: number = 0,
    channel: 'sfx' | 'music' = 'sfx'
  ): void {
    if (this.muted) return;
    const ctx = audioEngine.ensureContext();
    if (!ctx) return;

    const targetBus = channel === 'music' ? audioEngine.getMusicBus() : audioEngine.getSfxBus();
    if (!targetBus) return;

    try {
      const osc = ctx.createOscillator();
      const ganho = ctx.createGain();

      osc.type = tipo;
      osc.frequency.setValueAtTime(frequencia, ctx.currentTime);

      if (deslizarPara > 0) {
        osc.frequency.exponentialRampToValueAtTime(deslizarPara, ctx.currentTime + duracao);
      }

      ganho.gain.setValueAtTime(Math.max(0.001, volume), ctx.currentTime);
      ganho.gain.exponentialRampToValueAtTime(0.004, ctx.currentTime + duracao);

      osc.connect(ganho);
      ganho.connect(targetBus);

      osc.start();
      osc.stop(ctx.currentTime + duracao);
    } catch (e) {
      console.warn('PlayTone failed:', e);
    }
  }

  public playNoise(
    duracao: number,
    volume: number,
    filterType: BiquadFilterType = 'bandpass',
    freqStart: number = 800,
    freqEnd: number = 400,
    channel: 'sfx' | 'music' = 'sfx'
  ): void {
    if (this.muted) return;
    const ctx = audioEngine.ensureContext();
    if (!ctx) return;

    const targetBus = channel === 'music' ? audioEngine.getMusicBus() : audioEngine.getSfxBus();
    if (!targetBus) return;

    try {
      const sampleRate = ctx.sampleRate;
      const frameCount = Math.max(1, Math.floor(sampleRate * duracao));
      const buffer = ctx.createBuffer(1, frameCount, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < frameCount; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.setValueAtTime(freqStart, ctx.currentTime);
      filter.frequency.exponentialRampToValueAtTime(
        Math.max(40, freqEnd),
        ctx.currentTime + duracao
      );
      filter.Q.value = 1.8;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(volume, ctx.currentTime + duracao * 0.18);
      gain.gain.exponentialRampToValueAtTime(0.005, ctx.currentTime + duracao);

      source.connect(filter);
      filter.connect(gain);
      gain.connect(targetBus);

      source.start();
      source.stop(ctx.currentTime + duracao);
    } catch (e) {
      console.warn('PlayNoise failed:', e);
    }
  }

  public passo(): void {
    // Som curto e suave de passo
    this.playTone(80 + Math.random() * 40, 'triangle', 0.08, 0.03);
  }

  public click(): void {
    this.playTone(400, 'sine', 0.05, 0.08);
  }

  public coleta(): void {
    this.garantirContexto();
    // Arpejo ascendente de coleta de item
    this.playTone(523.25, 'square', 0.08, 0.1); // C5
    setTimeout(() => this.playTone(659.25, 'square', 0.08, 0.1), 80); // E5
    setTimeout(() => this.playTone(783.99, 'square', 0.08, 0.1), 160); // G5
    setTimeout(() => this.playTone(1046.5, 'square', 0.2, 0.12), 240); // C6
  }

  public ataqueAcerto(): void {
    this.playTone(300, 'sawtooth', 0.25, 0.1, 1200);
  }

  public danoSofrido(): void {
    this.playTone(180, 'sawtooth', 0.35, 0.15, 40);
  }

  public vitoria(): void {
    this.garantirContexto();
    this.playTone(587.33, 'square', 0.12, 0.12); // D5
    setTimeout(() => this.playTone(659.25, 'square', 0.12, 0.12), 120); // E5
    setTimeout(() => this.playTone(698.46, 'square', 0.12, 0.12), 240); // F5
    setTimeout(() => this.playTone(783.99, 'square', 0.35, 0.15), 360); // G5
  }

  public buzzer(): void {
    this.garantirContexto();
    // Buzzer 16-bits grave de resposta incorreta
    this.playTone(165, 'sawtooth', 0.13, 0.13, 130);
    setTimeout(() => this.playTone(124, 'square', 0.2, 0.11, 92), 115);
  }

  public acertoDesafio(): void {
    this.garantirContexto();
    this.duckMusic(400, 0.4);
    // Jingle retro brilhante de desafio concluído
    this.playTone(523.25, 'square', 0.09, 0.12); // C5
    setTimeout(() => this.playTone(659.25, 'square', 0.09, 0.12), 90); // E5
    setTimeout(() => this.playTone(783.99, 'square', 0.09, 0.12), 180); // G5
    setTimeout(() => this.playTone(1046.5, 'square', 0.12, 0.14), 270); // C6
    setTimeout(() => this.playTone(1318.51, 'square', 0.34, 0.14), 390); // E6
  }

  public pingPongHit(isReturn: boolean = false): void {
    this.garantirContexto();
    if (isReturn) {
      // Batida seca de borracha + madeira subindo o tom no contra-ataque
      this.playTone(720, 'triangle', 0.065, 0.16, 1180);
      this.playTone(280, 'square', 0.045, 0.09, 440);
    } else {
      // Saque seco do Tengu
      this.playTone(540, 'triangle', 0.055, 0.11, 320);
    }
  }

  public hauchiwaWind(): void {
    this.garantirContexto();
    // Rajada de vento filtrada do leque hauchiwa
    this.playNoise(0.55, 0.14, 'bandpass', 420, 1450);
    setTimeout(() => this.playTone(260, 'sine', 0.28, 0.04, 150), 60);
  }

  public superSmash(): void {
    this.garantirContexto();
    // Impacto explosivo com energia azul ninja
    this.playTone(220, 'sawtooth', 0.22, 0.18, 65);
    this.playTone(980, 'square', 0.14, 0.14, 1760);
    this.playNoise(0.2, 0.18, 'lowpass', 2400, 320);
  }

  public startSkateRollLoop(): void {
    if (this.muted || this.skateRollSource) return;
    const ctx = audioEngine.ensureContext();
    if (!ctx) return;
    const sfxBus = audioEngine.getSfxBus() ?? ctx.destination;

    try {
      const sampleRate = ctx.sampleRate;
      const frameCount = Math.floor(sampleRate * 1.5);
      const buffer = ctx.createBuffer(1, frameCount, sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < frameCount; i++) {
        const white = Math.random() * 2 - 1;
        // Ruído filtrado com textura de madeira + rodas de uretano
        lastOut = (lastOut + 0.08 * white) / 1.08;
        data[i] = lastOut * 2.8 + white * 0.22;
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(220, ctx.currentTime);
      filter.Q.setValueAtTime(1.15, ctx.currentTime);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);

      source.connect(filter);
      filter.connect(gain);
      gain.connect(sfxBus);
      source.start();

      this.skateRollSource = source;
      this.skateRollFilter = filter;
      this.skateRollGain = gain;
    } catch (e) {
      console.warn('SkateRollLoop start failed:', e);
    }
  }

  public updateSkateRoll(normalizedSpeed: number, onRamp: boolean): void {
    const ctx = audioEngine.ensureContext();
    if (this.muted || !ctx || !this.skateRollGain || !this.skateRollFilter) return;
    const now = ctx.currentTime;
    const clamped = Math.max(0, Math.min(1, normalizedSpeed));
    const targetGain = onRamp && clamped > 0.06 ? 0.02 + clamped * 0.085 : 0.0001;
    const targetFreq = 180 + clamped * 560;
    try {
      this.skateRollGain.gain.setTargetAtTime(targetGain, now, 0.035);
      this.skateRollFilter.frequency.setTargetAtTime(targetFreq, now, 0.045);
    } catch {
      // Ignore audio timing edge cases
    }
  }

  public stopSkateRollLoop(): void {
    if (this.skateRollSource) {
      try {
        this.skateRollSource.stop();
        this.skateRollSource.disconnect();
      } catch {
        // Ignore already stopped
      }
      this.skateRollSource = null;
    }
    if (this.skateRollFilter) {
      try {
        this.skateRollFilter.disconnect();
      } catch {
        // Ignore
      }
      this.skateRollFilter = null;
    }
    if (this.skateRollGain) {
      try {
        this.skateRollGain.disconnect();
      } catch {
        // Ignore
      }
      this.skateRollGain = null;
    }
  }

  public skateOllie(): void {
    this.garantirContexto();
    // Estalo seco do tail na madeira + impulso ascendente
    this.playNoise(0.09, 0.16, 'highpass', 900, 320);
    this.playTone(210, 'triangle', 0.11, 0.13, 520);
  }

  public skateGateChime(combo: number = 1): void {
    this.garantirContexto();
    const mult = 1 + Math.min(3, Math.max(0, combo - 1)) * 0.09;
    this.playTone(587.33 * mult, 'square', 0.085, 0.11); // D5
    setTimeout(() => this.playTone(880 * mult, 'triangle', 0.1, 0.12), 55); // A5
    setTimeout(() => this.playTone(1174.66 * mult, 'square', 0.18, 0.12), 115); // D6
  }

  public skateLandingChord(isSuperCombo: boolean = false): void {
    this.garantirContexto();
    if (isSuperCombo) {
      // Acorde luminoso Super Combo Folha de Tanuki
      this.playTone(523.25, 'triangle', 0.34, 0.13); // C5
      this.playTone(659.25, 'triangle', 0.34, 0.11); // E5
      this.playTone(783.99, 'square', 0.36, 0.09); // G5
      setTimeout(() => this.playTone(1046.5, 'square', 0.32, 0.13), 70);
      setTimeout(() => this.playTone(1567.98, 'triangle', 0.36, 0.12), 140);
      return;
    }
    this.playNoise(0.07, 0.11, 'bandpass', 520, 220);
    this.playTone(440, 'triangle', 0.22, 0.11);
    this.playTone(554.37, 'triangle', 0.22, 0.1);
    this.playTone(659.25, 'triangle', 0.26, 0.11);
  }

  public skateWipeout(): void {
    this.garantirContexto();
    this.playNoise(0.18, 0.15, 'lowpass', 720, 140);
    this.playTone(210, 'sawtooth', 0.16, 0.12, 85);
    setTimeout(() => this.playTone(135, 'square', 0.18, 0.1, 70), 90);
  }

  public climbIceAxeHit(): void {
    this.garantirContexto();
    // Impacto metálico seco do piolet na rocha granítica
    this.playNoise(0.06, 0.14, 'highpass', 1400, 520);
    this.playTone(960, 'triangle', 0.055, 0.11, 420);
  }

  public climbCrystalChime(streak: number = 1): void {
    this.garantirContexto();
    // Som cristalino ascendente ao agarrar o cristal correto
    const mult = 1 + Math.min(3, Math.max(0, streak - 1)) * 0.08;
    this.playTone(659.25 * mult, 'sine', 0.11, 0.13);
    setTimeout(() => this.playTone(987.77 * mult, 'triangle', 0.12, 0.12), 55);
    setTimeout(() => this.playTone(1318.51 * mult, 'sine', 0.22, 0.12), 115);
  }

  public climbIceCrack(): void {
    this.garantirContexto();
    // Estalido de gelo a rachar e deslizamento no escorregão
    this.playNoise(0.16, 0.18, 'bandpass', 1900, 320);
    this.playTone(320, 'sawtooth', 0.14, 0.12, 110);
    setTimeout(() => this.playTone(165, 'square', 0.18, 0.1, 78), 80);
  }

  public alpineWindGust(): void {
    this.garantirContexto();
    // Assobio agudo e rajada de vento alpino da coruja Fukuro
    this.playNoise(0.85, 0.14, 'bandpass', 360, 1480);
    this.playTone(540, 'sine', 0.55, 0.045, 760);
    setTimeout(() => this.playTone(680, 'sine', 0.45, 0.04, 410), 220);
  }

  public ainuSuperBoost(): void {
    this.garantirContexto();
    // Impulso dourado de magnésio Ainu (rajada + acorde ascendente)
    this.playNoise(0.28, 0.16, 'bandpass', 600, 2600);
    this.playTone(523.25, 'triangle', 0.18, 0.13);
    setTimeout(() => this.playTone(783.99, 'square', 0.18, 0.11), 65);
    setTimeout(() => this.playTone(1046.5, 'triangle', 0.25, 0.13), 130);
    setTimeout(() => this.playTone(1567.98, 'sine', 0.34, 0.13), 195);
  }

  public rugbyAshStep(): void {
    if (this.muted) return;
    this.garantirContexto();
    // Passo seco e ritmado sobre cinza vulcânica
    this.playNoise(0.045, 0.045, 'bandpass', 650 + Math.random() * 220, 260);
    this.playTone(95 + Math.random() * 25, 'triangle', 0.04, 0.035, 62);
  }

  public rugbyWhistle(): void {
    if (this.muted) return;
    this.garantirContexto();
    // Apito agudo de árbitro 16-bits (duplo trinado curto)
    this.playTone(2580, 'square', 0.11, 0.075, 2740);
    setTimeout(() => this.playTone(2720, 'square', 0.22, 0.08, 2520), 125);
  }

  public rugbyPass(): void {
    if (this.muted) return;
    this.garantirContexto();
    // Passe aéreo rápido entre Lucky e os Espíritos de Brasa
    this.playNoise(0.14, 0.12, 'bandpass', 500, 1750);
    this.playTone(340, 'triangle', 0.11, 0.11, 780);
  }

  public rugbyFeint(): void {
    if (this.muted) return;
    this.garantirContexto();
    // Finta acrobática com giro relâmpago
    this.playTone(460, 'sine', 0.09, 0.12, 960);
    setTimeout(() => this.playTone(880, 'triangle', 0.11, 0.1, 1320), 45);
  }

  public rugbyShieldBreak(streak: number = 1): void {
    if (this.muted) return;
    this.garantirContexto();
    // Quebra de escudo vulcânico enfraquecido + acorde ascendente
    const mult = 1 + Math.min(3, Math.max(0, streak - 1)) * 0.08;
    this.playNoise(0.14, 0.15, 'highpass', 1100, 380);
    this.playTone(440 * mult, 'square', 0.09, 0.11);
    setTimeout(() => this.playTone(659.25 * mult, 'triangle', 0.14, 0.12), 50);
    setTimeout(() => this.playTone(880 * mult, 'square', 0.18, 0.11), 100);
  }

  public rugbyTackle(): void {
    if (this.muted) return;
    this.garantirContexto();
    // Impacto pesado de placagem contra muro Oni
    this.playNoise(0.24, 0.22, 'lowpass', 920, 110);
    this.playTone(170, 'sawtooth', 0.22, 0.16, 48);
    setTimeout(() => this.playTone(110, 'square', 0.18, 0.12, 55), 80);
  }

  public rugbyTryExplosion(isMeteor: boolean = false): void {
    if (this.muted) return;
    this.garantirContexto();
    // Explosão ígnea de Ensaio (com rasto de chamas azuis no Super Try Meteoro)
    this.playNoise(isMeteor ? 0.45 : 0.3, 0.2, 'bandpass', 450, isMeteor ? 2800 : 1800);
    this.playTone(392, 'square', 0.12, 0.13); // G4
    setTimeout(() => this.playTone(523.25, 'square', 0.12, 0.13), 80); // C5
    setTimeout(() => this.playTone(659.25, 'triangle', 0.14, 0.14), 160); // E5
    setTimeout(() => this.playTone(783.99, 'square', 0.22, 0.14), 240); // G5
    if (isMeteor) {
      setTimeout(() => this.playTone(1046.5, 'sine', 0.28, 0.15), 320); // C6
      setTimeout(() => this.playTone(1318.51, 'triangle', 0.34, 0.14), 400); // E6
    }
  }

  public championVictory(): void {
    this.garantirContexto();
    this.duckMusic(600, 0.4);
    // Fanfarra 16-bits triunfante ao conquistar um Pergaminho Sagrado
    const notes = [
      { freq: 523.25, delay: 0, dur: 0.11 }, // C5
      { freq: 659.25, delay: 110, dur: 0.11 }, // E5
      { freq: 783.99, delay: 220, dur: 0.11 }, // G5
      { freq: 1046.5, delay: 340, dur: 0.18 }, // C6
      { freq: 987.77, delay: 520, dur: 0.11 }, // B5
      { freq: 1046.5, delay: 640, dur: 0.45 }, // C6 sustentado
    ];
    for (const n of notes) {
      setTimeout(() => this.playTone(n.freq, 'square', n.dur, 0.13), n.delay);
    }
  }

  public shrinePedestalIgnite(index: number): void {
    if (this.muted) return;
    this.garantirContexto();
    // Escala pentatónica japonesa de koto (Do, Re, Mi, Sol, La, Do6, Re6)
    const pentatonic = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];
    const baseFreq = pentatonic[Math.max(0, Math.min(pentatonic.length - 1, index))];
    // Corda dedilhada (triângulo + harmónico oitavado suave)
    this.playTone(baseFreq, 'triangle', 0.34, 0.13);
    this.playTone(baseFreq * 2, 'sine', 0.24, 0.05);
  }

  public shrineCeremonyChord(): void {
    if (this.muted) return;
    this.garantirContexto();
    this.duckMusic(650, 0.4);
    // Arpejo cerimonial ascendente de koto + badalada ressonante de sino do templo (bonshō)
    const kotoArpeggio = [
      { freq: 523.25, delay: 0, dur: 0.42 }, // C5
      { freq: 587.33, delay: 75, dur: 0.42 }, // D5
      { freq: 659.25, delay: 150, dur: 0.45 }, // E5
      { freq: 783.99, delay: 225, dur: 0.48 }, // G5
      { freq: 880.0, delay: 300, dur: 0.52 }, // A5
      { freq: 1046.5, delay: 380, dur: 0.72 }, // C6
      { freq: 1318.51, delay: 465, dur: 0.85 }, // E6
    ];
    for (const n of kotoArpeggio) {
      setTimeout(() => {
        this.playTone(n.freq, 'triangle', n.dur, 0.12);
        this.playTone(n.freq * 2, 'sine', n.dur * 0.75, 0.04);
      }, n.delay);
    }

    // Sinos suaves do santuário (harmónicos cálidos de bronze)
    setTimeout(() => {
      this.playTone(261.63, 'sine', 1.25, 0.12); // C4 fundamental
      this.playTone(392.0, 'sine', 1.1, 0.07); // G4 quinto
      this.playTone(523.25, 'sine', 0.95, 0.06); // C5 brilho
      this.playTone(1046.5, 'sine', 0.7, 0.045); // C6 cintilante
    }, 480);
  }

  public journalOpen(): void {
    if (this.muted) return;
    this.garantirContexto();
    // Som suave de pergaminho a desenrolar + nota cálida de madeira/sino
    this.playNoise(0.15, 0.055, 'bandpass', 1100, 2300);
    this.playTone(587.33, 'sine', 0.18, 0.065); // D5
    setTimeout(() => this.playTone(880.0, 'triangle', 0.24, 0.045), 65); // A5
  }

  public mapUnfold(): void {
    if (this.muted) return;
    this.garantirContexto();
    // Pergaminho náutico a desdobrar + acorde leve de bússola
    this.playNoise(0.18, 0.065, 'bandpass', 900, 2600);
    this.playTone(523.25, 'triangle', 0.14, 0.06); // C5
    setTimeout(() => this.playNoise(0.11, 0.04, 'bandpass', 1500, 2800), 55);
    setTimeout(() => this.playTone(783.99, 'sine', 0.22, 0.055), 85); // G5
  }

  public mapNodeBlip(): void {
    if (this.muted) return;
    this.garantirContexto();
    // Blip leve 16-bits ao alternar entre nós do mapa
    this.playTone(740, 'triangle', 0.045, 0.055, 920);
  }

  public fastTravelTeleport(): void {
    if (this.muted) return;
    this.garantirContexto();
    // Varredura aérea ascendente de teleporte suave entre biomas
    this.playNoise(0.32, 0.075, 'bandpass', 480, 2600);
    const sweepNotes = [
      { freq: 523.25, delay: 0, dur: 0.12 }, // C5
      { freq: 659.25, delay: 55, dur: 0.13 }, // E5
      { freq: 783.99, delay: 110, dur: 0.15 }, // G5
      { freq: 987.77, delay: 165, dur: 0.16 }, // B5
      { freq: 1174.66, delay: 225, dur: 0.28 }, // D6
    ];
    for (const n of sweepNotes) {
      setTimeout(() => {
        this.playTone(n.freq, 'sine', n.dur, 0.085);
        this.playTone(n.freq * 0.5, 'triangle', n.dur * 0.8, 0.04);
      }, n.delay);
    }
  }

  public biomeArrivalChime(biomeId: string): void {
    if (this.muted) return;
    this.garantirContexto();
    switch (biomeId) {
      case 'FLORESTA_DE_BAMBU':
        this.playTone(587.33, 'triangle', 0.16, 0.065);
        setTimeout(() => this.playTone(783.99, 'sine', 0.26, 0.055), 95);
        break;
      case 'CIDADE_TANOOKI':
        this.playTone(659.25, 'square', 0.09, 0.045);
        setTimeout(() => this.playTone(880.0, 'triangle', 0.22, 0.06), 85);
        break;
      case 'MONTANHA_NEVADA':
        this.playTone(1046.5, 'sine', 0.28, 0.055);
        setTimeout(() => this.playTone(1567.98, 'sine', 0.34, 0.045), 90);
        break;
      case 'CAMPO_DE_LAVA':
        this.playTone(293.66, 'triangle', 0.18, 0.075);
        setTimeout(() => this.playTone(440.0, 'triangle', 0.24, 0.065), 95);
        break;
      case 'LAGO_DE_LOTUS':
        this.playTone(783.99, 'sine', 0.22, 0.06);
        setTimeout(() => this.playTone(1174.66, 'sine', 0.3, 0.05), 100);
        break;
      case 'PRAIA_DO_ARQUEIRO':
        this.playTone(659.25, 'triangle', 0.18, 0.065);
        setTimeout(() => this.playTone(987.77, 'sine', 0.26, 0.055), 90);
        break;
      case 'COSTA_TROPICAL':
        this.playTone(523.25, 'triangle', 0.18, 0.065);
        setTimeout(() => this.playTone(659.25, 'sine', 0.24, 0.06), 85);
        setTimeout(() => this.playTone(783.99, 'sine', 0.28, 0.05), 170);
        break;
      case 'PRACA_CENTRAL':
      default:
        this.playTone(440.0, 'triangle', 0.2, 0.065);
        setTimeout(() => this.playTone(659.25, 'sine', 0.28, 0.055), 90);
        break;
    }
  }

  public drillSuccessChord(streak: number = 1): void {
    if (this.muted) return;
    this.garantirContexto();
    this.duckMusic(400, 0.4);
    // Acorde positivo luminoso 16-bits (sobe ligeiramente com a sequência)
    const pitchFactor = 1 + Math.min(4, Math.max(0, streak - 1)) * 0.045;
    this.playTone(523.25 * pitchFactor, 'triangle', 0.22, 0.1); // C5
    this.playTone(659.25 * pitchFactor, 'triangle', 0.24, 0.085); // E5
    setTimeout(() => {
      this.playTone(783.99 * pitchFactor, 'sine', 0.28, 0.09); // G5
    }, 45);
  }

  public drillSoftError(): void {
    if (this.muted) return;
    this.garantirContexto();
    // Som grave suave e não punitivo ao errar uma questão de treino
    this.playTone(196.0, 'triangle', 0.14, 0.09, 155);
    setTimeout(() => this.playTone(146.83, 'sine', 0.2, 0.08, 123), 90);
  }

  public drillSeriesComplete(): void {
    if (this.muted) return;
    this.garantirContexto();
    this.duckMusic(450, 0.4);
    // Jingle curto celebratório ao concluir série de 5 ou 8 questões
    const notes = [
      { freq: 523.25, delay: 0, dur: 0.1 }, // C5
      { freq: 659.25, delay: 85, dur: 0.1 }, // E5
      { freq: 783.99, delay: 170, dur: 0.11 }, // G5
      { freq: 1046.5, delay: 260, dur: 0.34 }, // C6
    ];
    for (const n of notes) {
      setTimeout(() => {
        this.playTone(n.freq, 'triangle', n.dur, 0.11);
        this.playTone(n.freq * 1.5, 'sine', n.dur * 0.7, 0.035);
      }, n.delay);
    }
  }

  public achievementUnlock(tier: 'bronze' | 'silver' | 'gold' = 'gold'): void {
    if (this.muted) return;
    this.garantirContexto();
    this.duckMusic(400, 0.4);
    // Arpeggio curto e brilhante de 4 notas em estilo 16-bits ao desbloquear conquista
    const notes =
      tier === 'gold'
        ? [
            { freq: 587.33, delay: 0, dur: 0.085 }, // D5
            { freq: 739.99, delay: 75, dur: 0.085 }, // F#5
            { freq: 880.0, delay: 150, dur: 0.095 }, // A5
            { freq: 1174.66, delay: 225, dur: 0.28 }, // D6
          ]
        : [
            { freq: 523.25, delay: 0, dur: 0.08 }, // C5
            { freq: 659.25, delay: 75, dur: 0.08 }, // E5
            { freq: 783.99, delay: 150, dur: 0.09 }, // G5
            { freq: 1046.5, delay: 225, dur: 0.25 }, // C6
          ];
    for (const n of notes) {
      setTimeout(() => {
        this.playTone(n.freq, 'square', n.dur, 0.095);
        this.playTone(n.freq * 2, 'triangle', n.dur * 0.65, 0.03);
      }, n.delay);
    }
  }

  public tutorialStepChime(): void {
    if (this.muted) return;
    this.garantirContexto();
    // Breve sineta ascendente de 2 notas em estilo 16-bits ao concluir marco do tutorial
    this.playTone(587.33, 'triangle', 0.09, 0.095); // D5
    setTimeout(() => {
      this.playTone(880.0, 'triangle', 0.16, 0.1); // A5
      this.playTone(1174.66, 'sine', 0.14, 0.035); // D6 harmónico suave
    }, 75);
  }

  public tutorialCompleteChord(): void {
    if (this.muted) return;
    this.garantirContexto();
    this.duckMusic(450, 0.45);
    // Acorde luminoso de conclusão do guia inicial (C5 - E5 - G5 - C6)
    const notes = [
      { freq: 523.25, delay: 0, dur: 0.11 }, // C5
      { freq: 659.25, delay: 75, dur: 0.11 }, // E5
      { freq: 783.99, delay: 150, dur: 0.12 }, // G5
      { freq: 1046.5, delay: 230, dur: 0.36 }, // C6
    ];
    for (const n of notes) {
      setTimeout(() => {
        this.playTone(n.freq, 'triangle', n.dur, 0.105);
        this.playTone(n.freq * 2, 'sine', n.dur * 0.7, 0.03);
      }, n.delay);
    }
  }

  public labEquivalenceChime(): void {
    if (this.muted) return;
    this.garantirContexto();
    // Acorde cristalino suave ao descobrir/aplicar fração equivalente ou igualdade A = B
    this.playTone(587.33, 'sine', 0.14, 0.085); // D5
    setTimeout(() => this.playTone(880.0, 'triangle', 0.22, 0.075), 65); // A5
    setTimeout(() => this.playTone(1174.66, 'sine', 0.26, 0.05), 130); // D6
  }

  public labGoalAchievedChime(): void {
    if (this.muted) return;
    this.garantirContexto();
    this.duckMusic(400, 0.45);
    // Sineta cálida ascendente quando o jogador atinge uma Meta Rápida no Laboratório
    const notes = [
      { freq: 523.25, delay: 0, dur: 0.1 }, // C5
      { freq: 659.25, delay: 75, dur: 0.1 }, // E5
      { freq: 783.99, delay: 150, dur: 0.12 }, // G5
      { freq: 1046.5, delay: 230, dur: 0.3 }, // C6
    ];
    for (const n of notes) {
      setTimeout(() => {
        this.playTone(n.freq, 'triangle', n.dur, 0.095);
        this.playTone(n.freq * 1.5, 'sine', n.dur * 0.6, 0.03);
      }, n.delay);
    }
  }

  public timeAttackComboNote(combo: number): void {
    if (this.muted) return;
    this.garantirContexto();
    audioEngine.playTimeAttackComboNote(combo);
  }

  public timeAttackTimeBonus(): void {
    if (this.muted) return;
    this.garantirContexto();
    audioEngine.playTimeAttackTimeBonus();
  }

  public timeAttackCountdownTick(secondsLeft: number): void {
    if (this.muted) return;
    this.garantirContexto();
    audioEngine.playTimeAttackCountdownTick(secondsLeft);
  }

  public timeAttackSoftError(): void {
    if (this.muted) return;
    this.garantirContexto();
    audioEngine.playTimeAttackSoftError();
  }

  public timeAttackNewRecordFanfare(): void {
    if (this.muted) return;
    this.garantirContexto();
    audioEngine.playTimeAttackNewRecordFanfare();
  }
}

export const Som = new SoundManager();

