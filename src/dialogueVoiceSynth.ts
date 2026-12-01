/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { audioEngine } from './audioEngine';

export interface VoiceProfile {
  id: string;
  label: string;
  wave: OscillatorType;
  baseFreq: number;
  bandpassFreq: number;
  bandpassQ: number;
  durationSec: number; // 0.025s – 0.045s
  jitterRatio: number; // 0.06 (±6%)
  gainLevel: number;
  harmonicBell?: boolean;
  percussiveClick?: boolean;
}

const ALPHANUMERIC_CHAR_REGEX = /[\p{L}\p{N}]/u;

/**
 * Returns true only for visible spoken letters/digits so spaces, punctuation,
 * and markup brackets do not emit jarring robotic blips.
 */
export function isSpokenAlphanumeric(ch: string): boolean {
  return ALPHANUMERIC_CHAR_REGEX.test(ch);
}

function hashColorOffset(color?: string): number {
  if (!color) return 0;
  let sum = 0;
  for (let i = 0; i < color.length; i++) {
    sum += color.charCodeAt(i);
  }
  return ((sum % 7) - 3) * 14; // -42Hz .. +42Hz
}

/**
 * Maps speaker & character archetype to a distinct 16-bit timbral voice profile.
 */
export function getVoiceProfile(
  speaker: 'LUCKY' | 'NPC',
  npcMask: string = 'totem',
  variantColor?: string
): VoiceProfile {
  if (speaker === 'LUCKY') {
    return {
      id: 'lucky',
      label: 'Lucky (Ágil & Aguda)',
      wave: 'triangle',
      baseFreq: 575,
      bandpassFreq: 1450,
      bandpassQ: 1.7,
      durationSec: 0.028,
      jitterRatio: 0.06,
      gainLevel: 0.055,
    };
  }

  switch (npcMask) {
    // Santuário e Guardiões Cristalinos (timbre tipo sino / cristal)
    case 'shrine_guardian':
    case 'shrine_altar':
    case 'totem':
    case 'time_keeper':
      return {
        id: npcMask === 'time_keeper' ? 'chronometer_bell' : 'sanctuary_bell',
        label: npcMask === 'time_keeper' ? 'Cronometrista (Relógio)' : 'Santuário (Cristalino)',
        wave: npcMask === 'time_keeper' ? 'triangle' : 'sine',
        baseFreq: npcMask === 'time_keeper' ? 690 : 640,
        bandpassFreq: 1850,
        bandpassQ: 2.2,
        durationSec: npcMask === 'time_keeper' ? 0.032 : 0.042,
        jitterRatio: 0.06,
        gainLevel: 0.052,
        harmonicBell: true,
        percussiveClick: npcMask === 'time_keeper',
      };

    case 'peixe':
    case 'inari':
      return {
        id: 'water_bell',
        label: 'Melódico (Sino Suave)',
        wave: 'sine',
        baseFreq: npcMask === 'peixe' ? 545 : 510,
        bandpassFreq: 1620,
        bandpassQ: 2.0,
        durationSec: 0.039,
        jitterRatio: 0.06,
        gainLevel: 0.054,
        harmonicBell: true,
      };

    // Tanuki & Kijimuna (timbre percussivo / estalado)
    case 'tanuki':
    case 'passaro':
    case 'villager_tanuki_aprendiz':
    case 'villager_kijimuna_corredor':
    case 'villager_kijimuna_taiko':
      return {
        id: 'tanuki_kijimuna_percussive',
        label: 'Percussivo (Ágil)',
        wave: 'square',
        baseFreq: npcMask === 'passaro' || npcMask.includes('kijimuna') ? 430 : 385,
        bandpassFreq: 1650,
        bandpassQ: 2.8,
        durationSec: 0.026,
        jitterRatio: 0.06,
        gainLevel: 0.04,
        percussiveClick: true,
      };

    // Campeões Graves e Firmes
    case 'oni':
      return {
        id: 'champion_oni',
        label: 'Oni (Grave & Firme)',
        wave: 'sawtooth',
        baseFreq: 168,
        bandpassFreq: 680,
        bandpassQ: 1.6,
        durationSec: 0.038,
        jitterRatio: 0.06,
        gainLevel: 0.052,
      };

    case 'tengu':
      return {
        id: 'champion_tengu',
        label: 'Tengu (Resonante & Firme)',
        wave: 'sawtooth',
        baseFreq: 215,
        bandpassFreq: 860,
        bandpassQ: 1.8,
        durationSec: 0.034,
        jitterRatio: 0.06,
        gainLevel: 0.048,
      };

    case 'fukuro':
      return {
        id: 'champion_fukuro',
        label: 'Fukuro (Sábio & Grave)',
        wave: 'triangle',
        baseFreq: 255,
        bandpassFreq: 920,
        bandpassQ: 1.5,
        durationSec: 0.038,
        jitterRatio: 0.06,
        gainLevel: 0.058,
      };

    case 'raposa':
      return {
        id: 'champion_yoichi',
        label: 'Yoichi (Focado)',
        wave: 'triangle',
        baseFreq: 335,
        bandpassFreq: 1180,
        bandpassQ: 1.7,
        durationSec: 0.033,
        jitterRatio: 0.06,
        gainLevel: 0.055,
      };

    // Líderes de Equipa e Samurai
    case 'ushi':
    case 'karasu':
    case 'villager_samurai_arqueiro':
      return {
        id: 'captain_firm',
        label: 'Capitão (Firme)',
        wave: 'sawtooth',
        baseFreq: npcMask === 'ushi' ? 205 : 245,
        bandpassFreq: 920,
        bandpassQ: 1.5,
        durationSec: 0.033,
        jitterRatio: 0.06,
        gainLevel: 0.046,
      };

    case 'kappa':
    case 'villager_kappa_pescador':
      return {
        id: 'kappa_warm',
        label: 'Kappa (Aquático)',
        wave: 'triangle',
        baseFreq: 310 + hashColorOffset(variantColor) * 0.4,
        bandpassFreq: 1080,
        bandpassQ: 1.7,
        durationSec: 0.032,
        jitterRatio: 0.06,
        gainLevel: 0.052,
      };

    // Placas & Placar
    case 'signpost':
    case 'leaderboard':
      return {
        id: 'wood_signpost',
        label: 'Placa de Madeira',
        wave: 'square',
        baseFreq: 305,
        bandpassFreq: 1120,
        bandpassQ: 2.3,
        durationSec: 0.025,
        jitterRatio: 0.06,
        gainLevel: 0.034,
      };

    // Kodama da Floresta
    case 'villager_kodama':
      return {
        id: 'kodama_spirit',
        label: 'Kodama (Etéreo)',
        wave: 'sine',
        baseFreq: 530 + hashColorOffset(variantColor) * 0.5,
        bandpassFreq: 1520,
        bandpassQ: 2.0,
        durationSec: 0.036,
        jitterRatio: 0.06,
        gainLevel: 0.05,
        harmonicBell: true,
      };

    // Habitantes da Ilha (variação orgânica por cor/arquétipo)
    default: {
      const brightArchetype =
        npcMask === 'villager_criatura_costeira' ||
        npcMask === 'villager_kitsune_jovem' ||
        npcMask === 'villager_ama_mergulhadora' ||
        npcMask === 'villager_botanica_selva' ||
        npcMask === 'villager_yuki_explorer';
      const base = (brightArchetype ? 430 : 335) + hashColorOffset(variantColor);
      return {
        id: `villager_${npcMask}`,
        label: 'Habitante da Ilha',
        wave: 'triangle',
        baseFreq: Math.max(220, Math.min(540, base)),
        bandpassFreq: brightArchetype ? 1360 : 1140,
        bandpassQ: 1.6,
        durationSec: 0.031,
        jitterRatio: 0.06,
        gainLevel: 0.05,
      };
    }
  }
}

/**
 * Synthesizes a 25ms-45ms vocal blip routed exclusively through audioEngine's SFX bus.
 * Applies a bandpass BiquadFilter and ±6% pitch jitter for organic 16-bit speech cadence.
 */
export function playVoiceBlip(profile: VoiceProfile, spokenCharStep: number = 0): void {
  if (audioEngine.isMuted()) return;

  const ctx = audioEngine.ensureContext();
  const sfxBus = audioEngine.getSfxBus();
  if (!ctx || !sfxBus) return;

  try {
    const now = ctx.currentTime;
    const duration = Math.max(0.025, Math.min(0.045, profile.durationSec));
    const jitter = 1 + (Math.random() * 2 - 1) * profile.jitterRatio; // ±6%
    const inflection = 1 + ((spokenCharStep % 3) - 1) * 0.015;
    const freq = Math.max(95, profile.baseFreq * jitter * inflection);

    const osc = ctx.createOscillator();
    osc.type = profile.wave;
    osc.frequency.setValueAtTime(freq, now);
    if (profile.percussiveClick) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(90, freq * 0.78), now + duration);
    } else if (profile.harmonicBell) {
      osc.frequency.exponentialRampToValueAtTime(freq * 1.03, now + duration);
    }

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(profile.bandpassFreq, now);
    filter.Q.setValueAtTime(profile.bandpassQ, now);

    const env = ctx.createGain();
    const peak = Math.max(0.012, Math.min(0.08, profile.gainLevel));
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(peak, now + 0.003);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    filter.connect(env);
    env.connect(sfxBus);

    osc.onended = () => {
      try {
        osc.disconnect();
        filter.disconnect();
        env.disconnect();
      } catch {
        // Ignore cleanup errors
      }
    };

    osc.start(now);
    osc.stop(now + duration + 0.008);

    // Optional crystalline shimmer overtone for Sanctuary & Kodama
    if (profile.harmonicBell) {
      const overtone = ctx.createOscillator();
      const overtoneGain = ctx.createGain();
      overtone.type = 'sine';
      overtone.frequency.setValueAtTime(freq * 1.5, now);
      overtoneGain.gain.setValueAtTime(0.0001, now);
      overtoneGain.gain.linearRampToValueAtTime(peak * 0.35, now + 0.004);
      overtoneGain.gain.exponentialRampToValueAtTime(0.0001, now + duration * 0.95);
      overtone.connect(filter);
      overtoneGain.connect(sfxBus);
      overtone.disconnect();
      overtone.connect(overtoneGain);
      overtone.onended = () => {
        try {
          overtone.disconnect();
          overtoneGain.disconnect();
        } catch {
          // Ignore
        }
      };
      overtone.start(now);
      overtone.stop(now + duration + 0.008);
    }
  } catch {
    // Web Audio context not yet unlocked or unavailable
  }
}
