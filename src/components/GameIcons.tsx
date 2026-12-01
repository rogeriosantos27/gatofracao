/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { BiomeType } from '../types';

interface IconProps {
  size?: number | string;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * 1. SPORT SCROLL INSIGNIAS
 * Bespoke, handcrafted vector insignias for each of the 7 sacred sport disciplines.
 * Eliminates all generic emojis and establishes a unified martial adventure aesthetic.
 */
export const SportScrollIcon: React.FC<{
  biome: BiomeType;
  size?: number | string;
  className?: string;
  accentColor?: string;
}> = ({ biome, size = 16, className = '', accentColor }) => {
  const s = typeof size === 'number' ? `${size}px` : size;

  switch (biome) {
    case 'BAMBU':
      // Ping Pong (Tengu): Table Tennis Paddle with rubber face and swift rally motion
      return (
        <svg
          viewBox="0 0 24 24"
          width={s}
          height={s}
          className={`shrink-0 ${className}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {/* Paddle rubber oval */}
          <circle cx="11" cy="10" r="7.5" fill={accentColor || '#ef4444'} stroke="currentColor" />
          {/* Wooden handle with gold wrap */}
          <path d="M16 15 L21 20 A 1.5 1.5 0 0 1 19 22 L14 17 Z" fill="#78350f" stroke="currentColor" />
          {/* Table tennis ball */}
          <circle cx="10" cy="9" r="2.2" fill="#fef08a" stroke="#b45309" strokeWidth="1" />
        </svg>
      );

    case 'NEVE':
      // Mountain Climbing (Fukuro): Sacred Peak & Climbing Carabiner / Pick
      return (
        <svg
          viewBox="0 0 24 24"
          width={s}
          height={s}
          className={`shrink-0 ${className}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {/* Mountain Peak */}
          <polygon points="12,3 2,21 22,21" fill={accentColor || '#0284c7'} stroke="currentColor" />
          {/* Snowcap */}
          <polygon points="12,3 8,11 10,10 12,12 14,10 16,11" fill="#f8fafc" stroke="currentColor" strokeWidth="1.2" />
          {/* Mountaineering ring */}
          <circle cx="12" cy="16" r="2.5" fill="#facc15" stroke="currentColor" strokeWidth="1.2" />
        </svg>
      );

    case 'LAGO_LOTUS':
      // Archery (Yoichi): Yumi Bow & Target Bullseye Arrow
      return (
        <svg
          viewBox="0 0 24 24"
          width={s}
          height={s}
          className={`shrink-0 ${className}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {/* Target rings */}
          <circle cx="12" cy="12" r="8.5" stroke="currentColor" fill={accentColor || '#0d9488'} fillOpacity="0.3" />
          <circle cx="12" cy="12" r="5" stroke="currentColor" fill="#facc15" fillOpacity="0.4" />
          <circle cx="12" cy="12" r="2" fill="#dc2626" />
          {/* Arrow shafts crossing */}
          <line x1="3" y1="21" x2="21" y2="3" stroke="#facc15" strokeWidth="2" />
          <polygon points="21,3 16,4 20,8" fill="#facc15" />
          <line x1="4" y1="20" x2="6" y2="22" stroke="currentColor" />
        </svg>
      );

    case 'PALACIO_AGUA':
      // Synchronized Swimming (Otohime): Oceanic Crest & Sacred Pearl
      return (
        <svg
          viewBox="0 0 24 24"
          width={s}
          height={s}
          className={`shrink-0 ${className}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {/* Ocean Waves */}
          <path
            d="M2 13 Q 5 8, 8 13 Q 11 18, 14 13 Q 17 8, 20 13 Q 22 16, 22 18 L 2 18 Z"
            fill={accentColor || '#06b6d4'}
            stroke="currentColor"
          />
          <path
            d="M3 17 Q 6 13, 9 17 Q 12 21, 15 17 Q 18 13, 21 17"
            stroke="#e0f2fe"
            strokeWidth="1.5"
          />
          {/* Princess Water Pearl */}
          <circle cx="12" cy="7" r="3.5" fill="#fef08a" stroke="currentColor" strokeWidth="1.2" />
          <circle cx="11" cy="6" r="1" fill="#ffffff" />
        </svg>
      );

    case 'CIDADE_SKATE':
      // Skateboarding (Tanuki): Maple Deck with Neon Wheels & Magic Leaf
      return (
        <svg
          viewBox="0 0 24 24"
          width={s}
          height={s}
          className={`shrink-0 ${className}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {/* Curved Skateboard Deck */}
          <path
            d="M3 10 C 3 6, 6 8, 12 8 C 18 8, 21 6, 21 10 C 21 12, 18 10, 12 10 C 6 10, 3 12, 3 10 Z"
            fill={accentColor || '#7c3aed'}
            stroke="currentColor"
          />
          {/* Skate Trucks and Wheels */}
          <circle cx="6" cy="14" r="2.5" fill="#fde047" stroke="currentColor" />
          <circle cx="18" cy="14" r="2.5" fill="#fde047" stroke="currentColor" />
          {/* Magic Tanuki Leaf */}
          <path
            d="M10 6 Q 14 2, 13 8 Q 11 9, 10 6"
            fill="#22c55e"
            stroke="#15803d"
            strokeWidth="1"
          />
        </svg>
      );

    case 'DESERTO':
      // Sprint Marathon (Kijimuna): Winged Lightning Flame
      return (
        <svg
          viewBox="0 0 24 24"
          width={s}
          height={s}
          className={`shrink-0 ${className}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {/* Lightning Bolt of Speed */}
          <polygon
            points="13,2 5,14 12,14 11,22 19,10 12,10"
            fill={accentColor || '#f59e0b'}
            stroke="currentColor"
          />
          {/* Desert Wind Gust lines */}
          <path d="M2 7 Q 4 5, 7 7" stroke="#fbbf24" strokeWidth="1.4" />
          <path d="M1 18 Q 3 16, 6 18" stroke="#fbbf24" strokeWidth="1.4" />
        </svg>
      );

    case 'LAVA':
    default:
      // Volcanic Rugby (Oni Supremo): Magma Rugby Ball & Sacred Flames
      return (
        <svg
          viewBox="0 0 24 24"
          width={s}
          height={s}
          className={`shrink-0 ${className}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {/* Oval Rugby Ball */}
          <ellipse
            cx="12"
            cy="12"
            rx="9"
            ry="6"
            transform="rotate(-35 12 12)"
            fill={accentColor || '#b91c1c'}
            stroke="currentColor"
          />
          {/* Ball Lacing */}
          <line
            x1="6"
            y1="12"
            x2="18"
            y2="12"
            transform="rotate(-35 12 12)"
            stroke="#ffffff"
            strokeWidth="1.5"
          />
          <line x1="10" y1="9" x2="10" y2="15" transform="rotate(-35 12 12)" stroke="#ffffff" strokeWidth="1.2" />
          <line x1="14" y1="9" x2="14" y2="15" transform="rotate(-35 12 12)" stroke="#ffffff" strokeWidth="1.2" />
        </svg>
      );
  }
};

/**
 * 2. VITALITY HEART TALISMAN
 * Handcrafted heart talisman with carved lacquer shading and gold glint.
 */
export const VitalityHeartIcon: React.FC<IconProps & { filled?: boolean }> = ({
  size = 16,
  className = '',
  filled = true,
}) => {
  const s = typeof size === 'number' ? `${size}px` : size;
  return (
    <svg
      viewBox="0 0 24 24"
      width={s}
      height={s}
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path
        d="M12 21.35 L10.55 20.03 C5.4 15.36 2 12.28 2 8.5 C2 5.42 4.42 3 7.5 3 C9.24 3 10.91 3.81 12 5.09 C13.09 3.81 14.76 3 16.5 3 C19.58 3 22 5.42 22 8.5 C22 12.28 18.6 15.36 13.45 20.04 L12 21.35 Z"
        fill={filled ? '#ef4444' : 'none'}
      />
      {filled && (
        <path
          d="M7.5 5 C6 5 4.5 6.5 4.5 8"
          stroke="#fca5a5"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
};

/**
 * 3. POTION GOURD / FLASK (Hyōtan)
 * Traditional travelers' herbal remedy flask with wooden stopper and jade liquid.
 */
export const PotionFlaskIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => {
  const s = typeof size === 'number' ? `${size}px` : size;
  return (
    <svg
      viewBox="0 0 24 24"
      width={s}
      height={s}
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* Wooden Stopper */}
      <rect x="10" y="2" width="4" height="2.5" rx="0.5" fill="#f59e0b" stroke="currentColor" />
      <rect x="9.5" y="4.5" width="5" height="1.5" rx="0.5" fill="#78350f" stroke="currentColor" />
      {/* Gourd upper bulb */}
      <path
        d="M8.5 8.5 C8.5 6.5 10 6 12 6 C14 6 15.5 6.5 15.5 8.5 C15.5 10 14.5 11 13.5 11.5 C15.5 12.5 17 14.5 17 17.5 C17 20.5 15 22 12 22 C9 22 7 20.5 7 17.5 C7 14.5 8.5 12.5 10.5 11.5 C9.5 11 8.5 10 8.5 8.5 Z"
        fill="#10b981"
        stroke="currentColor"
      />
      {/* Glass glint */}
      <path d="M10 15 C9.5 16 9.5 18 10.5 19" stroke="#6ee7b7" strokeWidth="1.3" />
      <circle cx="12" cy="9" r="1" fill="#a7f3d0" />
    </svg>
  );
};

/**
 * 4. SACRED SCROLL (Makimono)
 * Rolled parchment with gold end ferrules and red ribbon.
 */
export const SacredScrollIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => {
  const s = typeof size === 'number' ? `${size}px` : size;
  return (
    <svg
      viewBox="0 0 24 24"
      width={s}
      height={s}
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* Parchment cylinder */}
      <rect x="5" y="6" width="14" height="12" rx="2" fill="#fef3c7" stroke="currentColor" />
      {/* Wooden rollers */}
      <rect x="3" y="4" width="3" height="16" rx="1.5" fill="#78350f" stroke="currentColor" />
      <rect x="18" y="4" width="3" height="16" rx="1.5" fill="#78350f" stroke="currentColor" />
      {/* Gold ferrules */}
      <rect x="3.5" y="4" width="2" height="2" fill="#facc15" />
      <rect x="3.5" y="18" width="2" height="2" fill="#facc15" />
      <rect x="18.5" y="4" width="2" height="2" fill="#facc15" />
      <rect x="18.5" y="18" width="2" height="2" fill="#facc15" />
      {/* Red sealing cord */}
      <rect x="11" y="6" width="2" height="12" fill="#dc2626" />
      <circle cx="12" cy="12" r="2" fill="#fbbf24" stroke="#78350f" strokeWidth="1" />
    </svg>
  );
};

/**
 * 5. SACRED TOURNAMENT CHALICE / TROPHY
 * High-ranking sports champion trophy with fraction torii engraving.
 */
export const TrophyChaliceIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => {
  const s = typeof size === 'number' ? `${size}px` : size;
  return (
    <svg
      viewBox="0 0 24 24"
      width={s}
      height={s}
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* Trophy cup */}
      <path d="M6 3 L18 3 L18 9 C18 13 15 15 12 15 C9 15 6 13 6 9 Z" fill="#facc15" stroke="currentColor" />
      {/* Handles */}
      <path d="M6 5 C3 5 3 10 6 10" stroke="currentColor" />
      <path d="M18 5 C21 5 21 10 18 10" stroke="currentColor" />
      {/* Stem and pedestal */}
      <line x1="12" y1="15" x2="12" y2="19" stroke="currentColor" strokeWidth="2.5" />
      <rect x="7" y="19" width="10" height="3" rx="1" fill="#78350f" stroke="currentColor" />
      {/* Cup gleam star */}
      <circle cx="12" cy="8" r="1.5" fill="#ffffff" />
    </svg>
  );
};

/**
 * 6. ADVENTURE COMPASS ROSE
 * Nautical and explorer brass compass indicating true direction.
 */
export const CompassRoseIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => {
  const s = typeof size === 'number' ? `${size}px` : size;
  return (
    <svg
      viewBox="0 0 24 24"
      width={s}
      height={s}
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="9" stroke="currentColor" fill="#1e1b4b" fillOpacity="0.3" />
      {/* Cardinal needles */}
      <polygon points="12,4 14.5,12 12,10 9.5,12" fill="#ef4444" stroke="currentColor" strokeWidth="0.8" />
      <polygon points="12,20 14.5,12 12,14 9.5,12" fill="#e2e8f0" stroke="currentColor" strokeWidth="0.8" />
      <polygon points="4,12 12,9.5 10,12 12,14.5" fill="#94a3b8" stroke="currentColor" strokeWidth="0.8" />
      <polygon points="20,12 12,9.5 14,12 12,14.5" fill="#94a3b8" stroke="currentColor" strokeWidth="0.8" />
      <circle cx="12" cy="12" r="1.8" fill="#fbbf24" stroke="currentColor" />
    </svg>
  );
};

/**
 * 7. AUDIO SOUND CHIME (Gong / Bell)
 * Replaces generic speaker with an adventure acoustic instrument.
 */
export const AudioSoundIcon: React.FC<IconProps & { muted?: boolean }> = ({
  size = 16,
  className = '',
  muted = false,
}) => {
  const s = typeof size === 'number' ? `${size}px` : size;
  return (
    <svg
      viewBox="0 0 24 24"
      width={s}
      height={s}
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* Resonant Horn / Taiko bell */}
      <polygon points="11,4 6,8 3,8 3,16 6,16 11,20" fill={muted ? '#71717a' : '#f59e0b'} stroke="currentColor" />
      {muted ? (
        <>
          <line x1="16" y1="9" x2="21" y2="15" stroke="#f43f5e" strokeWidth="2" />
          <line x1="21" y1="9" x2="16" y2="15" stroke="#f43f5e" strokeWidth="2" />
        </>
      ) : (
        <>
          <path d="M15.5 8.5 C16.5 9.5 17 10.5 17 12 C17 13.5 16.5 14.5 15.5 15.5" stroke="#facc15" strokeWidth="2" />
          <path d="M18.5 6 C20 7.5 21 9.5 21 12 C21 14.5 20 16.5 18.5 18" stroke="#fde047" strokeWidth="2" />
        </>
      )}
    </svg>
  );
};

/**
 * 8. FULLSCREEN VIEWPORT EXPAND / CONTRACT
 * Traditional clean corner brackets.
 */
export const FullscreenIcon: React.FC<IconProps & { isMaximized?: boolean }> = ({
  size = 16,
  className = '',
  isMaximized = false,
}) => {
  const s = typeof size === 'number' ? `${size}px` : size;
  return (
    <svg
      viewBox="0 0 24 24"
      width={s}
      height={s}
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {isMaximized ? (
        <>
          <path d="M4 14 h6 v6 M10 14 L3 21" />
          <path d="M20 10 h-6 v-6 M14 10 L21 3" />
        </>
      ) : (
        <>
          <path d="M15 3 h6 v6 M21 3 L14 10" />
          <path d="M9 21 h-6 v-6 M3 21 L10 14" />
        </>
      )}
    </svg>
  );
};

/**
 * 9. PAUSE CEDAR SLATS
 * Twin carved wooden slats for clean pausing.
 */
export const PauseSlatIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => {
  const s = typeof size === 'number' ? `${size}px` : size;
  return (
    <svg
      viewBox="0 0 24 24"
      width={s}
      height={s}
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="6" y="4" width="4" height="16" rx="1.5" fill="#f59e0b" stroke="currentColor" />
      <rect x="14" y="4" width="4" height="16" rx="1.5" fill="#f59e0b" stroke="currentColor" />
    </svg>
  );
};

/**
 * 10. PLAY ARROW
 * Lacquered Torii action arrowhead.
 */
export const PlayArrowIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => {
  const s = typeof size === 'number' ? `${size}px` : size;
  return (
    <svg
      viewBox="0 0 24 24"
      width={s}
      height={s}
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polygon points="7,4 20,12 7,20" fill="currentColor" stroke="currentColor" />
    </svg>
  );
};

/**
 * 11. SACRED STONE LANTERN (Tōrō) / GUIDING LIGHT
 * Replaces generic lightbulb emoji with an authentic stone lantern spirit.
 */
export const LanternLightIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => {
  const s = typeof size === 'number' ? `${size}px` : size;
  return (
    <svg
      viewBox="0 0 24 24"
      width={s}
      height={s}
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* Pagoda roof */}
      <path d="M4 6 Q 12 2, 20 6 L 18 8 L 6 8 Z" fill="#78716c" stroke="currentColor" />
      <rect x="11" y="2" width="2" height="3" fill="#f59e0b" />
      {/* Light chamber with glowing flame */}
      <rect x="7" y="8" width="10" height="8" rx="1" fill="#fef08a" stroke="currentColor" />
      <polygon points="12,10 13.5,13 12,15 10.5,13" fill="#ea580c" />
      {/* Base pillar */}
      <path d="M9 16 L 8 21 L 16 21 L 15 16 Z" fill="#57534e" stroke="currentColor" />
    </svg>
  );
};

/**
 * 12. LUCKY'S CAT PAW PRINT
 * Replaces generic emoji 🐾 with clean illustrated cat paw mark.
 */
export const LuckyPawIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => {
  const s = typeof size === 'number' ? `${size}px` : size;
  return (
    <svg
      viewBox="0 0 24 24"
      width={s}
      height={s}
      className={`shrink-0 ${className}`}
      fill="currentColor"
    >
      {/* Main palm pad */}
      <path d="M12 12 C9 12 7 14 7 17 C7 19.5 9.5 21 12 21 C14.5 21 17 19.5 17 17 C17 14 15 12 12 12 Z" />
      {/* 4 toe pads */}
      <ellipse cx="6" cy="11" rx="2" ry="2.8" transform="rotate(-20 6 11)" />
      <ellipse cx="10" cy="7.5" rx="2" ry="3" transform="rotate(-5 10 7.5)" />
      <ellipse cx="14" cy="7.5" rx="2" ry="3" transform="rotate(5 14 7.5)" />
      <ellipse cx="18" cy="11" rx="2" ry="2.8" transform="rotate(20 18 11)" />
    </svg>
  );
};

/**
 * 13. GAME GUIDE / TOURNAMENT SCROLL EMBLEM
 * Replaces generic video game controller emoji 🎮 with adventure compendium crest.
 */
export const AdventureGuideIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => {
  const s = typeof size === 'number' ? `${size}px` : size;
  return (
    <svg
      viewBox="0 0 24 24"
      width={s}
      height={s}
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* Open Grimoire / Map Scroll */}
      <path
        d="M2 5 Q 7 3, 12 6 Q 17 3, 22 5 L 22 19 Q 17 17, 12 20 Q 7 17, 2 19 Z"
        fill="#fef3c7"
        stroke="currentColor"
      />
      <line x1="12" y1="6" x2="12" y2="20" stroke="#78350f" strokeWidth="2" />
      {/* Left page glyph */}
      <line x1="5" y1="9" x2="9" y2="9" stroke="#b45309" strokeWidth="1.5" />
      <line x1="5" y1="13" x2="9" y2="13" stroke="#b45309" strokeWidth="1.5" />
      {/* Right page compass mark */}
      <circle cx="17" cy="11" r="3" stroke="#b45309" strokeWidth="1.2" />
      <polygon points="17,9 18,11 17,13 16,11" fill="#dc2626" />
    </svg>
  );
};

/**
 * 14. INKAN CLOSE CROSS
 * Clean Japanese lacquer cross talisman for modal exits.
 */
export const CloseCrossIcon: React.FC<IconProps> = ({ size = 14, className = '' }) => {
  const s = typeof size === 'number' ? `${size}px` : size;
  return (
    <svg
      viewBox="0 0 16 16"
      width={s}
      height={s}
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
    >
      <line x1="4" y1="4" x2="12" y2="12" />
      <line x1="12" y1="4" x2="4" y2="12" />
    </svg>
  );
};

/**
 * 15. SACRED CRYSTAL SHARD
 * Island magical crystal with glints.
 */
export const CrystalShardIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => {
  const s = typeof size === 'number' ? `${size}px` : size;
  return (
    <svg
      viewBox="0 0 24 24"
      width={s}
      height={s}
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polygon points="12,2 18,8 15,22 9,22 6,8" fill="#38bdf8" stroke="currentColor" />
      <line x1="12" y1="2" x2="12" y2="22" stroke="#bae6fd" strokeWidth="1.2" />
      <line x1="6" y1="8" x2="18" y2="8" stroke="#bae6fd" strokeWidth="1.2" />
      <circle cx="12" cy="7" r="1.2" fill="#ffffff" />
    </svg>
  );
};

/**
 * 16. GOLDEN SPARKLE / MARTIAL STAR GLINT
 * Clean 4-pointed diamond star with subtle center pearl. Replaces generic SaaS sparkles.
 */
export const GoldenSparkleIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => {
  const s = typeof size === 'number' ? `${size}px` : size;
  return (
    <svg
      viewBox="0 0 24 24"
      width={s}
      height={s}
      className={`shrink-0 ${className}`}
      fill="currentColor"
    >
      <path d="M12 2 Q 12 12, 2 12 Q 12 12, 12 22 Q 12 12, 22 12 Q 12 12, 12 2 Z" />
      <circle cx="12" cy="12" r="1.5" fill="#ffffff" />
    </svg>
  );
};

/**
 * 17. CROSSED KATANAS / DUEL SWORDS
 * Handcrafted duel swords with brass tsuba guards and wrapped handles.
 */
export const SwordsClashIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => {
  const s = typeof size === 'number' ? `${size}px` : size;
  return (
    <svg
      viewBox="0 0 24 24"
      width={s}
      height={s}
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* Blade 1 (top-left to bottom-right) */}
      <line x1="19" y1="5" x2="6" y2="18" stroke="#f1f5f9" strokeWidth="2.2" />
      <line x1="19" y1="5" x2="21" y2="3" stroke="#facc15" strokeWidth="2.2" />
      <line x1="4.5" y1="16.5" x2="7.5" y2="19.5" stroke="#f59e0b" strokeWidth="2.5" />
      <line x1="6" y1="18" x2="3" y2="21" stroke="#b91c1c" strokeWidth="2.5" />

      {/* Blade 2 (top-right to bottom-left) */}
      <line x1="5" y1="5" x2="18" y2="18" stroke="#f1f5f9" strokeWidth="2.2" />
      <line x1="5" y1="5" x2="3" y2="3" stroke="#facc15" strokeWidth="2.2" />
      <line x1="16.5" y1="19.5" x2="19.5" y2="16.5" stroke="#f59e0b" strokeWidth="2.5" />
      <line x1="18" y1="18" x2="21" y2="21" stroke="#b91c1c" strokeWidth="2.5" />

      {/* Center clash spark */}
      <circle cx="12" cy="11.5" r="1.8" fill="#facc15" />
    </svg>
  );
};

/**
 * 18. INKAN CHECK SEAL
 * Traditional Japanese circular seal with bold calligraphy checkmark.
 */
export const CheckSealIcon: React.FC<IconProps & { color?: string }> = ({
  size = 16,
  className = '',
  color,
}) => {
  const s = typeof size === 'number' ? `${size}px` : size;
  return (
    <svg
      viewBox="0 0 24 24"
      width={s}
      height={s}
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="9.5" stroke={color || 'currentColor'} strokeWidth="2" fill={color ? `${color}20` : 'transparent'} />
      <path d="M7.5 12.5 L10.5 15.5 L16.5 8.5" stroke={color || 'currentColor'} strokeWidth="2.5" />
    </svg>
  );
};
export const InkanCheckIcon = CheckSealIcon;

/**
 * 19. RETRY BRUSH / RESTART GONG
 * Circular Zen Ensō calligraphy arc with arrow tip. Replaces generic web rotate.
 */
export const RetryBrushIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => {
  const s = typeof size === 'number' ? `${size}px` : size;
  return (
    <svg
      viewBox="0 0 24 24"
      width={s}
      height={s}
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 12 A 8 8 0 1 0 7 6.5 L 3.5 6.5" />
      <polyline points="7.5,3 3.5,6.5 7.5,10" />
    </svg>
  );
};

/**
 * 19b. RESTART GONG
 * Sacred temple gong circular bell icon with calligraphy arc.
 */
export const RestartGongIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => {
  const s = typeof size === 'number' ? `${size}px` : size;
  return (
    <svg
      viewBox="0 0 24 24"
      width={s}
      height={s}
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M 4,12 A 8,8 0 1,0 7,6.2 L 3.5,6.2" />
      <polyline points="7.5,2.8 3.5,6.2 7.5,9.6" />
      <circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none" />
    </svg>
  );
};

/**
 * 20. TORII DIRECTION ARROW EAST
 * Clean martial arrow for dialogue advance and menu progression. Replaces raw ➔ or chevron.
 */
export const ToriiArrowEastIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => {
  const s = typeof size === 'number' ? `${size}px` : size;
  return (
    <svg
      viewBox="0 0 24 24"
      width={s}
      height={s}
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <line x1="5" y1="12" x2="19" y2="12" />
      <polyline points="13,6 19,12 13,18" />
    </svg>
  );
};

/**
 * 21. OMAMORI HELP TALISMAN
 * Japanese fortune amulet paper pouch with guidance mark. Replaces generic question mark bubble.
 */
export const HelpTalismanIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => {
  const s = typeof size === 'number' ? `${size}px` : size;
  return (
    <svg
      viewBox="0 0 24 24"
      width={s}
      height={s}
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* Omamori talisman folded body */}
      <polygon points="8,4 16,4 19,8 19,21 5,21 5,8" fill="#fef3c7" stroke="currentColor" />
      {/* Cord knot */}
      <line x1="12" y1="2" x2="12" y2="7" stroke="#dc2626" strokeWidth="2" />
      <circle cx="12" cy="7" r="1.5" fill="#facc15" />
      {/* Inquiry character */}
      <path d="M10 11 C10 9.5 11 9 12 9 C13 9 14 9.5 14 11 C14 12.5 12 13 12 14.5" stroke="#991b1b" strokeWidth="1.6" />
      <circle cx="12" cy="17" r="1" fill="#991b1b" />
    </svg>
  );
};

/**
 * 22. KASUMI-MATO ARCHERY TARGET
 * Traditional Kyudo concentric roundels.
 */
export const TargetBullseyeIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => {
  const s = typeof size === 'number' ? `${size}px` : size;
  return (
    <svg
      viewBox="0 0 24 24"
      width={s}
      height={s}
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="9" stroke="currentColor" fill="#1e293b" fillOpacity="0.1" />
      <circle cx="12" cy="12" r="6" stroke="#f59e0b" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="2.5" fill="#ef4444" stroke="#dc2626" />
    </svg>
  );
};

/**
 * 23. SACRED ADVENTURE FLAME
 * Stylized spiritual fire for volcano rugby & blazing trials.
 */
export const SacredFlameIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => {
  const s = typeof size === 'number' ? `${size}px` : size;
  return (
    <svg
      viewBox="0 0 24 24"
      width={s}
      height={s}
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path
        d="M12 2 C9 6 6 9 6 13.5 C6 17.5 8.7 21 12 21 C15.3 21 18 17.5 18 13.5 C18 9 15 6 12 2 Z"
        fill="#f97316"
        stroke="currentColor"
      />
      <path
        d="M12 11 C10.5 13 9 15 9 16.5 C9 18.5 10.3 20 12 20 C13.7 20 15 18.5 15 16.5 C15 15 13.5 13 12 11 Z"
        fill="#fde047"
      />
    </svg>
  );
};

/**
 * 24. LIGHTNING SPEED SPARK
 * Ninja lightning bolt for sprint & agile fractions.
 */
export const LightningSpeedIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => {
  const s = typeof size === 'number' ? `${size}px` : size;
  return (
    <svg
      viewBox="0 0 24 24"
      width={s}
      height={s}
      className={`shrink-0 ${className}`}
      fill="currentColor"
      stroke="currentColor"
      strokeWidth="1"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polygon points="13,2 4,13 11,13 9,22 20,10 13,10" fill="#facc15" stroke="#b45309" strokeWidth="1.2" />
    </svg>
  );
};

/**
 * 25. BOOKMARK RIBBON
 * Martial silk bookmark banner for cataloging fractional principles.
 */
export const BookmarkRibbonIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => {
  const s = typeof size === 'number' ? `${size}px` : size;
  return (
    <svg
      viewBox="0 0 24 24"
      width={s}
      height={s}
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M6 3 L18 3 L18 21 L12 17 L6 21 Z" fill="#b91c1c" stroke="currentColor" />
      <line x1="8" y1="7" x2="16" y2="7" stroke="#fde047" strokeWidth="1.4" />
    </svg>
  );
};

/**
 * 26. HERO AWARD MEDAL
 * Golden championship medallion with ribbon clasp.
 */
export const HeroAwardMedalIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => {
  const s = typeof size === 'number' ? `${size}px` : size;
  return (
    <svg
      viewBox="0 0 24 24"
      width={s}
      height={s}
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* Silk V-Ribbon */}
      <polygon points="7,2 12,9 10,2" fill="#dc2626" stroke="#991b1b" strokeWidth="1" />
      <polygon points="17,2 12,9 14,2" fill="#dc2626" stroke="#991b1b" strokeWidth="1" />
      {/* Medal disc */}
      <circle cx="12" cy="15" r="6.5" fill="#facc15" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="12" cy="15" r="4.5" stroke="#b45309" strokeWidth="1" />
      {/* 5-point star */}
      <polygon points="12,12 13,14 15.5,14 13.5,15.5 14.5,18 12,16.5 9.5,18 10.5,15.5 8.5,14 11,14" fill="#ffffff" />
    </svg>
  );
};

export const GameFullscreenIcon = FullscreenIcon;

/**
 * 27. SHINTO TORII GATE SHRINE ICON
 * Sacred entrance arch marking regions and dojo shrines.
 */
export const ToriiGateIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => {
  const s = typeof size === 'number' ? `${size}px` : size;
  return (
    <svg
      viewBox="0 0 24 24"
      width={s}
      height={s}
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* Top curved lintel (Kasagi & Shimaki) */}
      <path d="M2 5 Q 12 3, 22 5" stroke="#dc2626" strokeWidth="2.5" />
      <path d="M2 5 L 4 7 L 20 7 L 22 5" fill="#18181b" />
      {/* Sub-beam (Nuki) */}
      <line x1="4" y1="9" x2="20" y2="9" stroke="#dc2626" strokeWidth="2" />
      {/* Central strut (Gakuzuka) */}
      <rect x="11" y="6" width="2" height="3" fill="#dc2626" />
      {/* Vertical pillars (Hashira) */}
      <line x1="7" y1="7" x2="6.5" y2="21" stroke="#dc2626" strokeWidth="2.5" />
      <line x1="17" y1="7" x2="17.5" y2="21" stroke="#dc2626" strokeWidth="2.5" />
      {/* Foundation plinths (Kamebara) */}
      <rect x="4.5" y="20" width="4" height="2" rx="0.5" fill="#475569" stroke="#1e293b" strokeWidth="1" />
      <rect x="15.5" y="20" width="4" height="2" rx="0.5" fill="#475569" stroke="#1e293b" strokeWidth="1" />
    </svg>
  );
};

/**
 * 28. TREASURE CHEST ICON
 * Antique wooden chest with iron fittings and brass lock.
 */
export const TreasureChestIcon: React.FC<IconProps & { open?: boolean }> = ({
  size = 16,
  className = '',
  open = false,
}) => {
  const s = typeof size === 'number' ? `${size}px` : size;
  return (
    <svg
      viewBox="0 0 24 24"
      width={s}
      height={s}
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* Chest body */}
      <rect x="4" y="11" width="16" height="10" rx="1.5" fill="#78350f" stroke="currentColor" />
      {/* Lid */}
      {open ? (
        <path d="M3 11 L 6 4 L 18 4 L 21 11" fill="#92400e" stroke="currentColor" />
      ) : (
        <path d="M4 11 C4 8 8 7 12 7 C16 7 20 8 20 11 Z" fill="#92400e" stroke="currentColor" />
      )}
      {/* Iron band reinforcement */}
      <line x1="8" y1="11" x2="8" y2="21" stroke="#1c1917" strokeWidth="1.5" />
      <line x1="16" y1="11" x2="16" y2="21" stroke="#1c1917" strokeWidth="1.5" />
      {/* Golden keyhole lock plate */}
      <rect x="10.5" y="11" width="3" height="4" rx="0.5" fill="#facc15" stroke="#78350f" strokeWidth="1" />
      <circle cx="12" cy="13" r="0.8" fill="#78350f" />
    </svg>
  );
};

/**
 * 29. SETTINGS BRASS GEAR ICON
 * Handcrafted mechanical brass gear for audio, accessibility, and profile settings.
 */
export const SettingsGearIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => {
  const s = typeof size === 'number' ? `${size}px` : size;
  return (
    <svg
      viewBox="0 0 24 24"
      width={s}
      height={s}
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path
        d="M12 15.5 A3.5 3.5 0 1 0 12 8.5 A3.5 3.5 0 1 0 12 15.5 Z"
        fill="#fbbf24"
        fillOpacity="0.25"
        stroke="currentColor"
      />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
    </svg>
  );
};

/**
 * 30. FRACTION LAB ALCHEMICAL BEAKER ICON
 * 16-bit glass beaker with graduated fraction scale marks.
 */
export const FractionLabIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => {
  const s = typeof size === 'number' ? `${size}px` : size;
  return (
    <svg
      viewBox="0 0 24 24"
      width={s}
      height={s}
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M9 3h6" stroke="currentColor" />
      <path d="M10 3v5.5L5.2 17.4A2 2 0 0 0 7 20.5h10a2 2 0 0 0 1.8-3.1L14 8.5V3" fill="#0f172a" fillOpacity="0.25" stroke="currentColor" />
      <path d="M7.2 14.5h9.6l1.4 2.7A1.2 1.2 0 0 1 17.1 19H6.9a1.2 1.2 0 0 1-1.1-1.8l1.4-2.7Z" fill="#14b8a6" stroke="none" />
      <line x1="9.5" y1="12" x2="12" y2="12" stroke="#fde047" strokeWidth="1.5" />
      <circle cx="11" cy="16.5" r="1" fill="#fef08a" stroke="none" />
      <circle cx="14" cy="15.5" r="0.8" fill="#fef08a" stroke="none" />
    </svg>
  );
};

/**
 * 31. TIME ATTACK CHRONOMETER ICON
 * 16-bit brass stopwatch for Contrarrelógio mode.
 */
export const ChronometerIcon: React.FC<IconProps> = ({ size = 16, className = '' }) => {
  const s = typeof size === 'number' ? `${size}px` : size;
  return (
    <svg
      viewBox="0 0 24 24"
      width={s}
      height={s}
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M9 2h6" stroke="currentColor" />
      <path d="M12 2v3" stroke="currentColor" />
      <path d="M18.5 6.5l1.5-1.5" stroke="currentColor" />
      <circle cx="12" cy="13.5" r="7.5" fill="#fbbf24" fillOpacity="0.2" stroke="currentColor" />
      <path d="M12 13.5V9.5" stroke="#fde047" strokeWidth="2" />
      <path d="M12 13.5l3 2" stroke="#f97316" strokeWidth="2" />
      <circle cx="12" cy="13.5" r="1.1" fill="currentColor" stroke="none" />
    </svg>
  );
};



