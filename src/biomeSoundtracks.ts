/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type SoundtrackId =
  | 'PRACA_CENTRAL'
  | 'FLORESTA_DE_BAMBU'
  | 'CIDADE_TANOOKI'
  | 'MONTANHA_NEVADA'
  | 'CAMPO_DE_LAVA'
  | 'LAGO_DE_LOTUS'
  | 'PRAIA_DO_ARQUEIRO'
  | 'COSTA_TROPICAL'
  | 'BOSS_BATTLE'
  | 'SHRINE_CEREMONY';

export type InstrumentVoice = 'koto' | 'shakuhachi' | 'bass16' | 'taiko' | 'clave' | 'crystalBell';

export type TrackMode = 'NONE' | 'MENU' | 'EXPLORATION' | 'BOSS' | 'CEREMONY';

export interface TrackNoteEvent {
  /** Nome da nota (ex.: 'C5', 'F#4', 'Bb3'), marcador percussivo ('TAIKO_LOW', 'TAIKO_RIM', 'CLAVE') ou null para pausa */
  note: string | null;
  /** Duração em tempos (semínima = 1) */
  duration: number;
  /** Intensidade normalizada (0..1) */
  velocity: number;
}

export interface TrackChannelPattern {
  instrument: InstrumentVoice;
  events: readonly TrackNoteEvent[];
}

export interface BiomeSoundtrackSpec {
  id: SoundtrackId;
  title: string;
  scaleLabel: string;
  tempoBpm: number;
  phase3TempoBpm?: number;
  timeSignature: [number, number];
  bars: number;
  channels: readonly TrackChannelPattern[];
}

const NOTE_BASE_SEMITONES: Record<string, number> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
};

/**
 * Converte notação musical científica (ex.: 'C4', 'F#5', 'Bb3') em frequência Hz.
 */
export function noteToFrequency(note: string): number | null {
  const match = note.trim().match(/^([A-Ga-g])([#b]?)(-?\d)$/);
  if (!match) return null;
  const letter = match[1].toUpperCase();
  const accidental = match[2];
  const octave = Number(match[3]);
  let semitone = NOTE_BASE_SEMITONES[letter];
  if (semitone === undefined) return null;
  if (accidental === '#') semitone += 1;
  else if (accidental === 'b') semitone -= 1;

  const midi = (octave + 1) * 12 + semitone;
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/** Construtor compacto de eventos de nota para manter as partituras legíveis e verificáveis */
const n = (note: string | null, duration: number, velocity: number = 0.72): TrackNoteEvent => ({
  note,
  duration,
  velocity,
});

const r = (duration: number): TrackNoteEvent => ({
  note: null,
  duration,
  velocity: 0,
});

/** Helper para repetir uma sequência de compassos com variações sutis */
function repeatEvents(
  chunks: readonly (readonly TrackNoteEvent[])[]
): readonly TrackNoteEvent[] {
  const out: TrackNoteEvent[] = [];
  for (const chunk of chunks) {
    for (const ev of chunk) out.push(ev);
  }
  return out;
}

// ============================================================================
// 1. PRAÇA CENTRAL — Pentatónica Maior acolhedora (C Major Pentatonic · 8 compassos 4/4)
// ============================================================================
const PRACA_MELODY_A: readonly TrackNoteEvent[] = [
  n('C5', 1, 0.65),
  n('E5', 0.5, 0.58),
  n('G5', 0.5, 0.66),
  n('A5', 1, 0.72),
  n('G5', 1, 0.62),
  n('E5', 1, 0.64),
  n('D5', 0.5, 0.58),
  n('E5', 0.5, 0.6),
  n('C5', 1.5, 0.68),
  r(0.5),
];

const PRACA_MELODY_B: readonly TrackNoteEvent[] = [
  n('G5', 1, 0.7),
  n('A5', 0.5, 0.65),
  n('C6', 0.5, 0.74),
  n('A5', 1, 0.68),
  n('G5', 1, 0.6),
  n('E5', 0.5, 0.62),
  n('D5', 0.5, 0.58),
  n('C5', 1, 0.66),
  n('D5', 1, 0.6),
  r(1),
];

const PRACA_FLUTE_COUNTER: readonly TrackNoteEvent[] = [
  r(4),
  n('G4', 2, 0.42),
  n('A4', 2, 0.46),
  r(4),
  n('E5', 2, 0.46),
  n('D5', 1.5, 0.42),
  r(0.5),
];

const PRACA_BASS: readonly TrackNoteEvent[] = [
  n('C3', 2, 0.48),
  n('G3', 2, 0.4),
  n('A2', 2, 0.46),
  n('G2', 2, 0.42),
  n('C3', 2, 0.48),
  n('E3', 2, 0.4),
  n('F2', 2, 0.45),
  n('G2', 2, 0.44),
];

// ============================================================================
// 2. FLORESTA DE BAMBU — Tema sereno e arejado (Escala Yo em D · 8 compassos 4/4)
// ============================================================================
const BAMBU_FLUTE_A: readonly TrackNoteEvent[] = [
  n('D5', 1.5, 0.58),
  n('E5', 0.5, 0.5),
  n('G5', 1, 0.62),
  n('A5', 1, 0.66),
  n('B5', 1.5, 0.64),
  n('A5', 0.5, 0.54),
  n('G5', 1.5, 0.58),
  r(0.5),
];

const BAMBU_FLUTE_B: readonly TrackNoteEvent[] = [
  n('A5', 1, 0.62),
  n('B5', 0.5, 0.56),
  n('D6', 1, 0.68),
  n('B5', 0.5, 0.56),
  n('A5', 1, 0.6),
  n('G5', 1, 0.58),
  n('E5', 1, 0.52),
  n('D5', 1.5, 0.6),
  r(0.5),
];

const BAMBU_KOTO_ARP: readonly TrackNoteEvent[] = [
  n('D4', 0.5, 0.36),
  n('A4', 0.5, 0.34),
  n('D5', 0.5, 0.4),
  n('A4', 0.5, 0.34),
  n('G4', 0.5, 0.36),
  n('B4', 0.5, 0.34),
  n('D5', 0.5, 0.4),
  n('B4', 0.5, 0.34),
];

// ============================================================================
// 3. CIDADE TANOOKI — Ritmo festivo e saltitante (Matsuri E Pentatónica · 8 compassos 4/4)
// ============================================================================
const TANOOKI_KOTO_A: readonly TrackNoteEvent[] = [
  n('E5', 0.5, 0.72),
  n('G#5', 0.5, 0.66),
  n('B5', 0.5, 0.76),
  n('E5', 0.5, 0.64),
  n('C#6', 0.5, 0.78),
  n('B5', 0.5, 0.68),
  n('G#5', 1, 0.7),
  n('F#5', 0.5, 0.66),
  n('G#5', 0.5, 0.7),
  n('B5', 1, 0.74),
  n('E5', 1, 0.68),
  n('F#5', 0.5, 0.65),
  r(0.5),
];

const TANOOKI_KOTO_B: readonly TrackNoteEvent[] = [
  n('B5', 0.5, 0.76),
  n('C#6', 0.5, 0.72),
  n('E6', 0.5, 0.8),
  n('C#6', 0.5, 0.7),
  n('B5', 0.5, 0.74),
  n('G#5', 0.5, 0.66),
  n('F#5', 1, 0.68),
  n('E5', 0.5, 0.72),
  n('F#5', 0.5, 0.66),
  n('G#5', 0.5, 0.7),
  n('B5', 0.5, 0.74),
  n('E5', 1.5, 0.76),
  r(0.5),
];

const TANOOKI_BASS_BAR: readonly TrackNoteEvent[] = [
  n('E3', 0.5, 0.56),
  n('E4', 0.5, 0.38),
  n('B2', 0.5, 0.52),
  n('B3', 0.5, 0.38),
  n('C#3', 0.5, 0.54),
  n('B2', 0.5, 0.48),
  n('E3', 1, 0.56),
];

const TANOOKI_PERC_BAR: readonly TrackNoteEvent[] = [
  n('TAIKO_LOW', 0.5, 0.74),
  n('CLAVE', 0.5, 0.52),
  n('TAIKO_RIM', 0.5, 0.56),
  n('CLAVE', 0.5, 0.6),
  n('TAIKO_LOW', 0.5, 0.7),
  n('CLAVE', 0.5, 0.55),
  n('TAIKO_LOW', 0.5, 0.66),
  n('TAIKO_RIM', 0.5, 0.6),
];

// ============================================================================
// 4. MONTANHA NEVADA — Sinos de gelo cristalinos e espaçados (F Crystal · 8 compassos 4/4)
// ============================================================================
const NEVE_BELL_A: readonly TrackNoteEvent[] = [
  n('F6', 1.5, 0.64),
  r(0.5),
  n('C6', 1.5, 0.56),
  r(0.5),
  n('D6', 1, 0.6),
  n('A5', 1.5, 0.52),
  r(1.5),
];

const NEVE_BELL_B: readonly TrackNoteEvent[] = [
  n('G6', 1, 0.62),
  n('F6', 1, 0.58),
  n('D6', 1.5, 0.54),
  r(0.5),
  n('C6', 1, 0.56),
  n('A5', 1, 0.5),
  n('F5', 1.5, 0.54),
  r(0.5),
];

const NEVE_SUB_BAR: readonly TrackNoteEvent[] = [
  n('F3', 4, 0.32),
  n('C3', 4, 0.3),
];

// ============================================================================
// 5. CAMPO DE LAVA — Modo Hirajoshi tenso com Taiko marcado (A Hirajoshi · 8 compassos 4/4)
// ============================================================================
const LAVA_KOTO_A: readonly TrackNoteEvent[] = [
  n('A4', 0.5, 0.72),
  r(0.5),
  n('B4', 0.5, 0.68),
  n('C5', 0.5, 0.74),
  n('E5', 1, 0.78),
  n('F5', 0.5, 0.74),
  n('E5', 0.5, 0.68),
  n('C5', 1, 0.7),
  n('B4', 1, 0.66),
  n('A4', 1.5, 0.76),
  r(0.5),
];

const LAVA_KOTO_B: readonly TrackNoteEvent[] = [
  n('E5', 0.5, 0.76),
  n('F5', 0.5, 0.8),
  n('A5', 1, 0.82),
  n('F5', 0.5, 0.74),
  n('E5', 0.5, 0.7),
  n('C5', 1, 0.72),
  n('B4', 0.5, 0.68),
  n('C5', 0.5, 0.72),
  n('E5', 1, 0.76),
  n('A4', 1.5, 0.78),
  r(0.5),
];

const LAVA_BASS_BAR: readonly TrackNoteEvent[] = [
  n('A2', 0.5, 0.68),
  n('A2', 0.5, 0.5),
  n('E2', 0.5, 0.62),
  n('A2', 0.5, 0.66),
  n('F2', 0.5, 0.64),
  n('E2', 0.5, 0.58),
  n('A2', 1, 0.7),
];

const LAVA_TAIKO_BAR: readonly TrackNoteEvent[] = [
  n('TAIKO_LOW', 1, 0.88),
  n('TAIKO_RIM', 0.5, 0.62),
  n('TAIKO_LOW', 0.5, 0.76),
  n('TAIKO_LOW', 1, 0.85),
  n('TAIKO_RIM', 0.5, 0.65),
  n('CLAVE', 0.5, 0.55),
];

// ============================================================================
// 6. LAGO DE LÓTUS — Compasso fluente em 3/4 com arpejos líquidos (12 compassos 3/4 = 36 tempos)
// ============================================================================
const LOTUS_ARPEGGIO_BAR_1: readonly TrackNoteEvent[] = [
  n('D4', 0.5, 0.48),
  n('A4', 0.5, 0.45),
  n('E5', 0.5, 0.52),
  n('F5', 0.5, 0.56),
  n('A4', 0.5, 0.44),
  n('D5', 0.5, 0.5),
];

const LOTUS_ARPEGGIO_BAR_2: readonly TrackNoteEvent[] = [
  n('Bb3', 0.5, 0.48),
  n('F4', 0.5, 0.45),
  n('D5', 0.5, 0.52),
  n('E5', 0.5, 0.54),
  n('F4', 0.5, 0.44),
  n('A4', 0.5, 0.48),
];

const LOTUS_FLUTE_PHRASE: readonly TrackNoteEvent[] = [
  n('A5', 2, 0.56),
  n('F5', 1, 0.52),
  n('E5', 2, 0.54),
  n('D5', 1, 0.5),
  n('F5', 1.5, 0.56),
  n('A5', 1.5, 0.6),
  n('D6', 2, 0.58),
  r(1),
];

// ============================================================================
// 7. PRAIA DO ARQUEIRO — Ritmo marítimo vibrante e heróico de koto (G Pentatónica · 8 compassos 4/4)
// ============================================================================
const PRAIA_KOTO_A: readonly TrackNoteEvent[] = [
  n('G5', 1, 0.74),
  n('A5', 0.5, 0.68),
  n('B5', 0.5, 0.76),
  n('D6', 1.5, 0.82),
  n('B5', 0.5, 0.72),
  n('A5', 1, 0.7),
  n('G5', 0.5, 0.66),
  n('E5', 0.5, 0.64),
  n('G5', 1.5, 0.76),
  r(0.5),
];

const PRAIA_KOTO_B: readonly TrackNoteEvent[] = [
  n('D6', 1, 0.8),
  n('E6', 0.5, 0.76),
  n('D6', 0.5, 0.72),
  n('B5', 1, 0.74),
  n('A5', 1, 0.7),
  n('B5', 0.5, 0.72),
  n('A5', 0.5, 0.66),
  n('G5', 1, 0.74),
  n('E5', 1, 0.68),
  n('G5', 1, 0.72),
];

const PRAIA_BASS_BAR: readonly TrackNoteEvent[] = [
  n('G3', 1, 0.56),
  n('D3', 1, 0.48),
  n('E3', 1, 0.54),
  n('D3', 1, 0.48),
];

const PRAIA_PERC_BAR: readonly TrackNoteEvent[] = [
  n('TAIKO_LOW', 1, 0.62),
  n('CLAVE', 0.5, 0.52),
  n('CLAVE', 0.5, 0.46),
  n('TAIKO_RIM', 1, 0.56),
  n('CLAVE', 1, 0.5),
];

// ============================================================================
// 8. COSTA TROPICAL — Batida percussiva enérgica de maratona (8 compassos 4/4)
// ============================================================================
const COSTA_KOTO_A: readonly TrackNoteEvent[] = [
  n('D5', 0.5, 0.74),
  n('F5', 0.5, 0.7),
  n('G5', 0.5, 0.76),
  r(0.5),
  n('A5', 0.5, 0.8),
  n('C6', 0.5, 0.76),
  n('D6', 1, 0.82),
  n('C6', 0.5, 0.72),
  n('A5', 0.5, 0.74),
  n('G5', 1, 0.72),
  n('F5', 0.5, 0.68),
  n('D5', 1.5, 0.74),
];

const COSTA_KOTO_B: readonly TrackNoteEvent[] = [
  n('A5', 0.5, 0.76),
  n('C6', 0.5, 0.74),
  n('D6', 1, 0.82),
  n('C6', 0.5, 0.72),
  n('A5', 0.5, 0.74),
  n('G5', 1, 0.74),
  n('F5', 0.5, 0.7),
  n('G5', 0.5, 0.74),
  n('A5', 1, 0.78),
  n('D5', 1.5, 0.74),
  r(0.5),
];

const COSTA_TAIKO_BAR: readonly TrackNoteEvent[] = [
  n('TAIKO_LOW', 0.5, 0.84),
  n('TAIKO_RIM', 0.5, 0.62),
  n('TAIKO_LOW', 0.5, 0.74),
  n('CLAVE', 0.5, 0.66),
  n('TAIKO_LOW', 0.5, 0.82),
  n('CLAVE', 0.5, 0.62),
  n('TAIKO_RIM', 0.5, 0.68),
  n('CLAVE', 0.5, 0.66),
];

const COSTA_BASS_BAR: readonly TrackNoteEvent[] = [
  n('D3', 0.5, 0.6),
  r(0.5),
  n('A2', 0.5, 0.54),
  n('C3', 0.5, 0.58),
  n('D3', 1, 0.62),
  n('C3', 0.5, 0.54),
  n('A2', 0.5, 0.52),
];

// ============================================================================
// 9. BOSS BATTLE DOS CAMPEÕES — Confronto acelerado (com aceleração na Fase 3)
// ============================================================================
const BOSS_KOTO_A: readonly TrackNoteEvent[] = [
  n('A4', 0.5, 0.8),
  n('C5', 0.5, 0.76),
  n('E5', 0.5, 0.82),
  n('A5', 0.5, 0.86),
  n('G5', 0.5, 0.78),
  n('E5', 0.5, 0.76),
  n('D5', 0.5, 0.74),
  n('E5', 0.5, 0.78),
  n('F5', 0.5, 0.82),
  n('E5', 0.5, 0.76),
  n('D5', 0.5, 0.74),
  n('C5', 0.5, 0.72),
  n('B4', 0.5, 0.74),
  n('C5', 0.5, 0.76),
  n('E5', 1, 0.84),
];

const BOSS_KOTO_B: readonly TrackNoteEvent[] = [
  n('A5', 0.5, 0.86),
  n('E5', 0.5, 0.78),
  n('A5', 0.5, 0.86),
  n('C6', 0.5, 0.9),
  n('B5', 0.5, 0.82),
  n('A5', 0.5, 0.8),
  n('G5', 0.5, 0.78),
  n('E5', 0.5, 0.76),
  n('F5', 0.5, 0.82),
  n('G5', 0.5, 0.82),
  n('A5', 1, 0.88),
  n('E5', 0.5, 0.78),
  n('C5', 0.5, 0.74),
  n('A4', 1, 0.82),
];

const BOSS_BASS_BAR: readonly TrackNoteEvent[] = [
  n('A2', 0.5, 0.72),
  n('A3', 0.5, 0.46),
  n('A2', 0.5, 0.68),
  n('G2', 0.5, 0.62),
  n('F2', 0.5, 0.68),
  n('F3', 0.5, 0.44),
  n('E2', 0.5, 0.66),
  n('G2', 0.5, 0.64),
];

const BOSS_PERC_BAR: readonly TrackNoteEvent[] = [
  n('TAIKO_LOW', 0.5, 0.9),
  n('CLAVE', 0.5, 0.62),
  n('TAIKO_RIM', 0.5, 0.72),
  n('CLAVE', 0.5, 0.66),
  n('TAIKO_LOW', 0.5, 0.86),
  n('TAIKO_LOW', 0.5, 0.74),
  n('TAIKO_RIM', 0.5, 0.74),
  n('CLAVE', 0.5, 0.7),
];

// ============================================================================
// 10. CERIMÓNIA DO SANTUÁRIO — Fanfarra solene e harmónica (8 compassos 4/4)
// ============================================================================
const SHRINE_KOTO_A: readonly TrackNoteEvent[] = [
  n('C5', 0.5, 0.74),
  n('D5', 0.5, 0.7),
  n('E5', 0.5, 0.76),
  n('G5', 0.5, 0.8),
  n('A5', 1, 0.82),
  n('C6', 1, 0.84),
  n('G5', 1, 0.74),
  n('E5', 1, 0.7),
  n('D5', 1, 0.68),
  n('C5', 1, 0.74),
];

const SHRINE_FLUTE: readonly TrackNoteEvent[] = [
  n('G5', 2, 0.58),
  n('A5', 2, 0.62),
  n('C6', 2, 0.66),
  n('E6', 1.5, 0.64),
  r(0.5),
];

const SHRINE_BELL: readonly TrackNoteEvent[] = [
  n('C6', 2, 0.58),
  r(2),
  n('G5', 2, 0.52),
  r(2),
];

const SHRINE_BASS_BAR: readonly TrackNoteEvent[] = [
  n('C3', 2, 0.54),
  n('G2', 2, 0.48),
  n('F2', 2, 0.5),
  n('G2', 2, 0.5),
];

export const BIOME_SOUNDTRACKS: Record<SoundtrackId, BiomeSoundtrackSpec> = {
  PRACA_CENTRAL: {
    id: 'PRACA_CENTRAL',
    title: 'Praça Central · Harmonia dos Quatro Clãs',
    scaleLabel: 'Pentatónica Maior em Dó',
    tempoBpm: 96,
    timeSignature: [4, 4],
    bars: 8,
    channels: [
      {
        instrument: 'koto',
        events: repeatEvents([PRACA_MELODY_A, PRACA_MELODY_B, PRACA_MELODY_A, PRACA_MELODY_B]),
      },
      {
        instrument: 'shakuhachi',
        events: repeatEvents([PRACA_FLUTE_COUNTER, PRACA_FLUTE_COUNTER]),
      },
      {
        instrument: 'bass16',
        events: repeatEvents([PRACA_BASS, PRACA_BASS]),
      },
    ],
  },

  FLORESTA_DE_BAMBU: {
    id: 'FLORESTA_DE_BAMBU',
    title: 'Floresta de Bambu · Brisa de Shakuhachi',
    scaleLabel: 'Escala Yo em Ré',
    tempoBpm: 86,
    timeSignature: [4, 4],
    bars: 8,
    channels: [
      {
        instrument: 'shakuhachi',
        events: repeatEvents([BAMBU_FLUTE_A, BAMBU_FLUTE_B, BAMBU_FLUTE_A, BAMBU_FLUTE_B]),
      },
      {
        instrument: 'koto',
        events: repeatEvents([
          BAMBU_KOTO_ARP,
          BAMBU_KOTO_ARP,
          BAMBU_KOTO_ARP,
          BAMBU_KOTO_ARP,
          BAMBU_KOTO_ARP,
          BAMBU_KOTO_ARP,
          BAMBU_KOTO_ARP,
          BAMBU_KOTO_ARP,
        ]),
      },
      {
        instrument: 'clave',
        events: [
          r(2),
          n('CLAVE', 0.5, 0.36),
          r(1.5),
          r(2),
          n('CLAVE', 0.5, 0.34),
          r(1.5),
          r(2),
          n('CLAVE', 0.5, 0.36),
          r(1.5),
          r(2),
          n('CLAVE', 0.5, 0.34),
          r(1.5),
          r(2),
          n('CLAVE', 0.5, 0.36),
          r(1.5),
          r(2),
          n('CLAVE', 0.5, 0.34),
          r(1.5),
          r(2),
          n('CLAVE', 0.5, 0.36),
          r(1.5),
          r(2),
          n('CLAVE', 0.5, 0.34),
          r(1.5),
        ],
      },
    ],
  },

  CIDADE_TANOOKI: {
    id: 'CIDADE_TANOOKI',
    title: 'Cidade Tanooki · Festival Matsuri',
    scaleLabel: 'Pentatónica Festiva em Mi',
    tempoBpm: 124,
    timeSignature: [4, 4],
    bars: 8,
    channels: [
      {
        instrument: 'koto',
        events: repeatEvents([TANOOKI_KOTO_A, TANOOKI_KOTO_B, TANOOKI_KOTO_A, TANOOKI_KOTO_B]),
      },
      {
        instrument: 'bass16',
        events: repeatEvents([
          TANOOKI_BASS_BAR,
          TANOOKI_BASS_BAR,
          TANOOKI_BASS_BAR,
          TANOOKI_BASS_BAR,
          TANOOKI_BASS_BAR,
          TANOOKI_BASS_BAR,
          TANOOKI_BASS_BAR,
          TANOOKI_BASS_BAR,
        ]),
      },
      {
        instrument: 'taiko',
        events: repeatEvents([
          TANOOKI_PERC_BAR,
          TANOOKI_PERC_BAR,
          TANOOKI_PERC_BAR,
          TANOOKI_PERC_BAR,
          TANOOKI_PERC_BAR,
          TANOOKI_PERC_BAR,
          TANOOKI_PERC_BAR,
          TANOOKI_PERC_BAR,
        ]),
      },
    ],
  },

  MONTANHA_NEVADA: {
    id: 'MONTANHA_NEVADA',
    title: 'Montanha Nevada · Sinos de Cristal',
    scaleLabel: 'Pentatónica Cristalina em Fá',
    tempoBpm: 76,
    timeSignature: [4, 4],
    bars: 8,
    channels: [
      {
        instrument: 'crystalBell',
        events: repeatEvents([NEVE_BELL_A, NEVE_BELL_B, NEVE_BELL_A, NEVE_BELL_B]),
      },
      {
        instrument: 'shakuhachi',
        events: [
          r(4),
          n('C5', 3, 0.38),
          r(1),
          r(4),
          n('D5', 3, 0.4),
          r(1),
          r(4),
          n('A5', 3, 0.38),
          r(1),
          r(4),
          n('F5', 3, 0.4),
          r(1),
        ],
      },
      {
        instrument: 'bass16',
        events: repeatEvents([NEVE_SUB_BAR, NEVE_SUB_BAR, NEVE_SUB_BAR, NEVE_SUB_BAR]),
      },
    ],
  },

  CAMPO_DE_LAVA: {
    id: 'CAMPO_DE_LAVA',
    title: 'Campo de Lava · Pulso Hirajoshi',
    scaleLabel: 'Modo Hirajoshi em Lá',
    tempoBpm: 112,
    timeSignature: [4, 4],
    bars: 8,
    channels: [
      {
        instrument: 'koto',
        events: repeatEvents([LAVA_KOTO_A, LAVA_KOTO_B, LAVA_KOTO_A, LAVA_KOTO_B]),
      },
      {
        instrument: 'bass16',
        events: repeatEvents([
          LAVA_BASS_BAR,
          LAVA_BASS_BAR,
          LAVA_BASS_BAR,
          LAVA_BASS_BAR,
          LAVA_BASS_BAR,
          LAVA_BASS_BAR,
          LAVA_BASS_BAR,
          LAVA_BASS_BAR,
        ]),
      },
      {
        instrument: 'taiko',
        events: repeatEvents([
          LAVA_TAIKO_BAR,
          LAVA_TAIKO_BAR,
          LAVA_TAIKO_BAR,
          LAVA_TAIKO_BAR,
          LAVA_TAIKO_BAR,
          LAVA_TAIKO_BAR,
          LAVA_TAIKO_BAR,
          LAVA_TAIKO_BAR,
        ]),
      },
    ],
  },

  LAGO_DE_LOTUS: {
    id: 'LAGO_DE_LOTUS',
    title: 'Lago de Lótus · Valsa das Águas (3/4)',
    scaleLabel: 'Miyako-bushi em 3/4',
    tempoBpm: 92,
    timeSignature: [3, 4],
    bars: 12,
    channels: [
      {
        instrument: 'koto',
        events: repeatEvents([
          LOTUS_ARPEGGIO_BAR_1,
          LOTUS_ARPEGGIO_BAR_2,
          LOTUS_ARPEGGIO_BAR_1,
          LOTUS_ARPEGGIO_BAR_2,
          LOTUS_ARPEGGIO_BAR_1,
          LOTUS_ARPEGGIO_BAR_2,
          LOTUS_ARPEGGIO_BAR_1,
          LOTUS_ARPEGGIO_BAR_2,
          LOTUS_ARPEGGIO_BAR_1,
          LOTUS_ARPEGGIO_BAR_2,
          LOTUS_ARPEGGIO_BAR_1,
          LOTUS_ARPEGGIO_BAR_2,
        ]),
      },
      {
        instrument: 'shakuhachi',
        events: repeatEvents([
          LOTUS_FLUTE_PHRASE,
          LOTUS_FLUTE_PHRASE,
          LOTUS_FLUTE_PHRASE,
        ]),
      },
      {
        instrument: 'crystalBell',
        events: [
          n('D6', 1, 0.35),
          r(5),
          n('A5', 1, 0.35),
          r(5),
          n('F5', 1, 0.35),
          r(5),
          n('D6', 1, 0.38),
          r(5),
          n('A5', 1, 0.35),
          r(5),
          n('D6', 1, 0.38),
          r(5),
        ],
      },
    ],
  },

  PRAIA_DO_ARQUEIRO: {
    id: 'PRAIA_DO_ARQUEIRO',
    title: 'Praia do Arqueiro · Brisa Marítima Heróica',
    scaleLabel: 'Pentatónica Heróica em Sol',
    tempoBpm: 116,
    timeSignature: [4, 4],
    bars: 8,
    channels: [
      {
        instrument: 'koto',
        events: repeatEvents([PRAIA_KOTO_A, PRAIA_KOTO_B, PRAIA_KOTO_A, PRAIA_KOTO_B]),
      },
      {
        instrument: 'bass16',
        events: repeatEvents([
          PRAIA_BASS_BAR,
          PRAIA_BASS_BAR,
          PRAIA_BASS_BAR,
          PRAIA_BASS_BAR,
          PRAIA_BASS_BAR,
          PRAIA_BASS_BAR,
          PRAIA_BASS_BAR,
          PRAIA_BASS_BAR,
        ]),
      },
      {
        instrument: 'taiko',
        events: repeatEvents([
          PRAIA_PERC_BAR,
          PRAIA_PERC_BAR,
          PRAIA_PERC_BAR,
          PRAIA_PERC_BAR,
          PRAIA_PERC_BAR,
          PRAIA_PERC_BAR,
          PRAIA_PERC_BAR,
          PRAIA_PERC_BAR,
        ]),
      },
    ],
  },

  COSTA_TROPICAL: {
    id: 'COSTA_TROPICAL',
    title: 'Costa Tropical · Ritmo de Maratona Taiko',
    scaleLabel: 'Pentatónica Enérgica em Ré',
    tempoBpm: 128,
    timeSignature: [4, 4],
    bars: 8,
    channels: [
      {
        instrument: 'koto',
        events: repeatEvents([COSTA_KOTO_A, COSTA_KOTO_B, COSTA_KOTO_A, COSTA_KOTO_B]),
      },
      {
        instrument: 'taiko',
        events: repeatEvents([
          COSTA_TAIKO_BAR,
          COSTA_TAIKO_BAR,
          COSTA_TAIKO_BAR,
          COSTA_TAIKO_BAR,
          COSTA_TAIKO_BAR,
          COSTA_TAIKO_BAR,
          COSTA_TAIKO_BAR,
          COSTA_TAIKO_BAR,
        ]),
      },
      {
        instrument: 'bass16',
        events: repeatEvents([
          COSTA_BASS_BAR,
          COSTA_BASS_BAR,
          COSTA_BASS_BAR,
          COSTA_BASS_BAR,
          COSTA_BASS_BAR,
          COSTA_BASS_BAR,
          COSTA_BASS_BAR,
          COSTA_BASS_BAR,
        ]),
      },
    ],
  },

  BOSS_BATTLE: {
    id: 'BOSS_BATTLE',
    title: 'Duelo dos Campeões · Confronto 16-Bits',
    scaleLabel: 'Modo Menor Japonês Acelerado',
    tempoBpm: 144,
    phase3TempoBpm: 164,
    timeSignature: [4, 4],
    bars: 8,
    channels: [
      {
        instrument: 'koto',
        events: repeatEvents([BOSS_KOTO_A, BOSS_KOTO_B, BOSS_KOTO_A, BOSS_KOTO_B]),
      },
      {
        instrument: 'bass16',
        events: repeatEvents([
          BOSS_BASS_BAR,
          BOSS_BASS_BAR,
          BOSS_BASS_BAR,
          BOSS_BASS_BAR,
          BOSS_BASS_BAR,
          BOSS_BASS_BAR,
          BOSS_BASS_BAR,
          BOSS_BASS_BAR,
        ]),
      },
      {
        instrument: 'taiko',
        events: repeatEvents([
          BOSS_PERC_BAR,
          BOSS_PERC_BAR,
          BOSS_PERC_BAR,
          BOSS_PERC_BAR,
          BOSS_PERC_BAR,
          BOSS_PERC_BAR,
          BOSS_PERC_BAR,
          BOSS_PERC_BAR,
        ]),
      },
    ],
  },

  SHRINE_CEREMONY: {
    id: 'SHRINE_CEREMONY',
    title: 'Santuário dos 7 Pergaminhos · Fanfarra Solene',
    scaleLabel: 'Cerimonial Pentatónica em Dó',
    tempoBpm: 88,
    timeSignature: [4, 4],
    bars: 8,
    channels: [
      {
        instrument: 'koto',
        events: repeatEvents([SHRINE_KOTO_A, SHRINE_KOTO_A, SHRINE_KOTO_A, SHRINE_KOTO_A]),
      },
      {
        instrument: 'shakuhachi',
        events: repeatEvents([SHRINE_FLUTE, SHRINE_FLUTE, SHRINE_FLUTE, SHRINE_FLUTE]),
      },
      {
        instrument: 'crystalBell',
        events: repeatEvents([SHRINE_BELL, SHRINE_BELL, SHRINE_BELL, SHRINE_BELL]),
      },
      {
        instrument: 'bass16',
        events: repeatEvents([SHRINE_BASS_BAR, SHRINE_BASS_BAR, SHRINE_BASS_BAR, SHRINE_BASS_BAR]),
      },
    ],
  },
};

const BIOME_TO_SOUNDTRACK_MAP: Record<string, SoundtrackId> = {
  // BiomeId (8 regiões do Mapa-Múndi)
  PRACA_CENTRAL: 'PRACA_CENTRAL',
  FLORESTA_DE_BAMBU: 'FLORESTA_DE_BAMBU',
  CIDADE_TANOOKI: 'CIDADE_TANOOKI',
  MONTANHA_NEVADA: 'MONTANHA_NEVADA',
  CAMPO_DE_LAVA: 'CAMPO_DE_LAVA',
  LAGO_DE_LOTUS: 'LAGO_DE_LOTUS',
  PRAIA_DO_ARQUEIRO: 'PRAIA_DO_ARQUEIRO',
  COSTA_TROPICAL: 'COSTA_TROPICAL',

  // BiomeType legado / NPCs
  VILA: 'PRACA_CENTRAL',
  BAMBU: 'FLORESTA_DE_BAMBU',
  CIDADE_SKATE: 'CIDADE_TANOOKI',
  NEVE: 'MONTANHA_NEVADA',
  LAVA: 'CAMPO_DE_LAVA',
  LAGO_LOTUS: 'PRAIA_DO_ARQUEIRO',
  PALACIO_AGUA: 'LAGO_DE_LOTUS',
  DESERTO: 'COSTA_TROPICAL',
};

export function resolveSoundtrackId(
  mode: TrackMode,
  biomeKey: string = 'PRACA_CENTRAL'
): SoundtrackId | null {
  if (mode === 'NONE' || mode === 'MENU') return null;
  if (mode === 'BOSS') return 'BOSS_BATTLE';
  if (mode === 'CEREMONY') return 'SHRINE_CEREMONY';
  return BIOME_TO_SOUNDTRACK_MAP[biomeKey] ?? 'PRACA_CENTRAL';
}
