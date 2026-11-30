/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { TeamId } from '../types';
import { TEAM_METADATA } from '../teamLeadersAndCamps';
import { getBiomeDisplayName } from '../useGameState';
import {
  PlayArrowIcon,
  AdventureGuideIcon,
  FullscreenIcon,
  AudioSoundIcon,
  GoldenSparkleIcon,
  RestartGongIcon,
  SettingsGearIcon,
} from './GameIcons';

export interface SavedAdventureSummary {
  selectedTeam: TeamId | null;
  scrollsCount: number;
  trophiesCount: number;
  biome: string;
}

interface TitleScreenProps {
  onStart: () => void;
  hasSavedGame?: boolean;
  savedSummary?: SavedAdventureSummary;
  onContinue?: () => void;
  onNewGame?: () => void;
  onOpenHelp: () => void;
  onToggleFullscreen: () => void;
  isFullscreen: boolean;
  onToggleSound: () => void;
  soundMuted: boolean;
  isTouch: boolean;
  onOpenSettings?: () => void;
  activeProfileName?: string;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  onStart,
  hasSavedGame = false,
  savedSummary,
  onContinue,
  onNewGame,
  onOpenHelp,
  onToggleFullscreen,
  isFullscreen,
  onToggleSound,
  soundMuted,
  isTouch,
  onOpenSettings,
  activeProfileName,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const teamMeta = savedSummary?.selectedTeam ? TEAM_METADATA[savedSummary.selectedTeam] : null;
  const savedHasAchievements =
    (savedSummary?.scrollsCount ?? 0) > 0 ||
    (savedSummary?.trophiesCount ?? 0) > 0 ||
    savedSummary?.selectedTeam !== null;

  return (
    <div className="absolute inset-0 z-50 flex flex-col justify-between overflow-hidden select-none bg-[#090b14]">
      {/* ================= LAYER 1: CINEMATIC JAPANESE DAWN LANDSCAPE ================= */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {/* Sky Gradient: Night Indigo -> Dawn Violet -> Sunburst Rose -> Warm Golden Horizon */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#0b0e1b] via-[#1a183d] via-50% to-[#451028]" />

        {/* Radiant Solar Sunburst on the Sacred Horizon */}
        <div className="absolute top-1/5 left-1/2 -translate-x-1/2 w-[720px] h-[380px] rounded-full bg-[radial-gradient(circle,_rgba(251,191,36,0.42)_0%,_rgba(244,63,94,0.22)_45%,_transparent_75%)] blur-3xl pointer-events-none" />

        {/* Morning Mist Rising from the Valley */}
        <div className="absolute bottom-20 inset-x-0 h-40 bg-gradient-to-t from-[#260e1f]/80 via-[#3b122d]/40 to-transparent blur-md pointer-events-none" />

        {/* Majestic Sacred Landscape SVG: Mt. Fuji, Traditional Dojo, Pines & Sakura */}
        <svg
          viewBox="0 0 1200 480"
          preserveAspectRatio="none"
          className="absolute bottom-12 sm:bottom-16 inset-x-0 w-full h-52 sm:h-64 md:h-72 opacity-95 pointer-events-none"
        >
          <defs>
            <linearGradient id="fujiBase" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#2e1065" />
              <stop offset="60%" stopColor="#1e1035" />
              <stop offset="100%" stopColor="#110722" />
            </linearGradient>
            <linearGradient id="fujiSnow" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="70%" stopColor="#fed7aa" />
              <stop offset="100%" stopColor="#f472b6" />
            </linearGradient>
            <linearGradient id="ridgeFar" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#31144a" />
              <stop offset="100%" stopColor="#130826" />
            </linearGradient>
            <linearGradient id="ridgeMid" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#1e0c2f" />
              <stop offset="100%" stopColor="#0a0314" />
            </linearGradient>
          </defs>

          {/* Layer 1: Distant Misty Mountain Ranges */}
          <path
            d="M 0,480 L 0,310 Q 120,240 240,290 Q 380,220 500,320 L 500,480 Z"
            fill="url(#ridgeFar)"
            opacity="0.65"
          />
          <path
            d="M 700,480 L 700,320 Q 840,220 980,290 Q 1100,240 1200,310 L 1200,480 Z"
            fill="url(#ridgeFar)"
            opacity="0.65"
          />

          {/* Layer 2: Mt. Fuji Sacred Peak in Center Horizon */}
          <g transform="translate(600, 190) scale(1.1) translate(-600, -190)">
            {/* Mountain Base Cone */}
            <polygon points="600,90 470,360 730,360" fill="url(#fujiBase)" />
            {/* Sacred Snowcap with Crevasses */}
            <polygon points="600,90 530,220 555,205 575,228 600,208 625,228 645,205 670,220" fill="url(#fujiSnow)" />
            {/* Shaded snow facet */}
            <polygon points="600,90 575,228 600,208 625,228 600,120" fill="#fbcfe8" opacity="0.6" />
          </g>

          {/* Layer 3: Midground Forest Ridge with Sacred Pines */}
          <path
            d="M 0,480 L 0,350 Q 180,300 360,370 L 360,480 Z"
            fill="url(#ridgeMid)"
            opacity="0.9"
          />
          <path
            d="M 840,480 L 840,370 Q 1020,300 1200,350 L 1200,480 Z"
            fill="url(#ridgeMid)"
            opacity="0.9"
          />

          {/* Distant Torii Silhouette on the water edge */}
          <g transform="translate(390, 318) scale(0.65)" opacity="0.85">
            <rect x="0" y="2" width="56" height="4" fill="#e11d48" rx="1" />
            <rect x="4" y="8" width="48" height="3" fill="#e11d48" />
            <rect x="12" y="10" width="4.5" height="42" fill="#be123c" />
            <rect x="39.5" y="10" width="4.5" height="42" fill="#be123c" />
            <circle cx="28" cy="18" r="3" fill="#fbbf24" />
          </g>

          {/* Distant Grand Pagoda of the Champions */}
          <g transform="translate(860, 270) scale(0.75)" opacity="0.9">
            <rect x="26" y="85" width="28" height="45" fill="#0c0517" />
            {/* Tier 1 */}
            <polygon points="10,85 70,85 40,65" fill="#0c0517" />
            <rect x="28" y="62" width="24" height="24" fill="#180a2c" />
            {/* Tier 2 */}
            <polygon points="16,65 64,65 40,48" fill="#0c0517" />
            <rect x="30" y="45" width="20" height="20" fill="#180a2c" />
            {/* Tier 3 */}
            <polygon points="22,48 58,48 40,34" fill="#0c0517" />
            {/* Spire */}
            <line x1="40" y1="34" x2="40" y2="12" stroke="#fbbf24" strokeWidth="2.5" />
            <circle cx="40" cy="12" r="3" fill="#fef08a" />
          </g>

          {/* Layer 4: Cherry Blossom (Sakura) Tree Silhouettes Framing the Edges */}
          {/* Left Sakura Silhouette */}
          <g transform="translate(-20, 240) scale(0.95)" opacity="0.95">
            {/* Trunk and gnarled branches */}
            <path d="M 60,240 Q 90,160 140,110 Q 180,70 230,50" stroke="#1c0e27" strokeWidth="9" fill="none" strokeLinecap="round" />
            <path d="M 120,130 Q 150,90 190,65" stroke="#1c0e27" strokeWidth="5" fill="none" strokeLinecap="round" />
            <path d="M 100,160 Q 60,110 50,70" stroke="#1c0e27" strokeWidth="5" fill="none" strokeLinecap="round" />
            {/* Pink Blossom Foliage Clusters */}
            <ellipse cx="230" cy="50" rx="36" ry="24" fill="#fda4af" opacity="0.85" />
            <ellipse cx="215" cy="40" rx="28" ry="18" fill="#f43f5e" opacity="0.5" />
            <ellipse cx="180" cy="65" rx="30" ry="20" fill="#fda4af" opacity="0.9" />
            <ellipse cx="140" cy="95" rx="26" ry="18" fill="#f472b6" opacity="0.8" />
            <ellipse cx="60" cy="70" rx="26" ry="20" fill="#fda4af" opacity="0.85" />
          </g>

          {/* Right Sakura Silhouette */}
          <g transform="translate(1010, 230) scale(0.95)" opacity="0.95">
            <path d="M 140,250 Q 110,170 60,110 Q 10,70 -40,50" stroke="#1c0e27" strokeWidth="9" fill="none" strokeLinecap="round" />
            <path d="M 80,140 Q 50,100 0,70" stroke="#1c0e27" strokeWidth="5" fill="none" strokeLinecap="round" />
            <ellipse cx="-40" cy="50" rx="36" ry="24" fill="#fda4af" opacity="0.85" />
            <ellipse cx="-20" cy="40" rx="28" ry="18" fill="#f43f5e" opacity="0.5" />
            <ellipse cx="15" cy="70" rx="32" ry="20" fill="#fda4af" opacity="0.9" />
            <ellipse cx="70" cy="100" rx="26" ry="18" fill="#f472b6" opacity="0.8" />
          </g>
        </svg>

        {/* Ambient Drifting Sakura Petals (Smooth Organic Flow) */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {[
            { top: '12%', left: '8%', delay: 0, dur: 7.5, size: 10 },
            { top: '22%', left: '22%', delay: 1.8, dur: 9.0, size: 8 },
            { top: '8%', left: '68%', delay: 0.9, dur: 6.8, size: 12 },
            { top: '32%', left: '82%', delay: 2.6, dur: 10.0, size: 9 },
            { top: '48%', left: '14%', delay: 3.4, dur: 8.2, size: 11 },
            { top: '18%', left: '46%', delay: 1.2, dur: 8.8, size: 7 },
            { top: '28%', left: '92%', delay: 4.1, dur: 7.2, size: 10 },
            { top: '5%', left: '35%', delay: 2.2, dur: 9.5, size: 8 },
          ].map((p, idx) => (
            <motion.div
              key={idx}
              initial={{ y: -20, x: 0, rotate: 0, opacity: 0 }}
              animate={{
                y: [0, 260],
                x: [0, 45, -35, 30],
                rotate: [0, 180, 360],
                opacity: [0, 0.9, 0.85, 0],
              }}
              transition={{
                repeat: Infinity,
                duration: p.dur,
                delay: p.delay,
                ease: 'easeInOut',
              }}
              className="absolute rounded-full bg-gradient-to-br from-pink-200 to-rose-400 shadow-[0_0_10px_rgba(251,113,133,0.7)]"
              style={{
                top: p.top,
                left: p.left,
                width: `${p.size}px`,
                height: `${p.size * 0.65}px`,
                transform: 'rotate(-20deg)',
              }}
            />
          ))}
        </div>
      </div>

      {/* ================= LAYER 2: SHINTO TORII ARCH & STUDIO BRANDING ================= */}
      <header className="relative z-20 w-full pt-2 sm:pt-3 px-4 flex flex-col items-center">
        {/* Upper Torii Kasagi beam silhouette with curved tips */}
        <div className="w-full max-w-xl flex items-center justify-center opacity-85 mb-1.5">
          <div className="h-1.5 w-12 bg-gradient-to-r from-transparent to-red-800 rounded-l-full" />
          <div className="h-2 flex-1 max-w-lg bg-gradient-to-r from-red-800 via-amber-600 to-red-800 rounded-full shadow-[0_2px_8px_rgba(185,28,28,0.5)]" />
          <div className="h-1.5 w-12 bg-gradient-to-l from-transparent to-red-800 rounded-r-full" />
        </div>

        {/* Studio / Author Badge */}
        <motion.div
          initial={{ y: -14, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.4 }}
          className="inline-flex items-center gap-2 bg-[#180a22]/90 border border-amber-500/50 px-4 py-1 rounded-full text-amber-300 text-[9px] sm:text-[10px] font-display tracking-widest uppercase shadow-lg backdrop-blur-md"
        >
          <GoldenSparkleIcon size={12} className="text-amber-400 shrink-0" />
          <span>ROGERIO SANTOS APRESENTA</span>
          <GoldenSparkleIcon size={12} className="text-amber-400 shrink-0" />
        </motion.div>
      </header>

      {/* ================= LAYER 3: MONUMENTAL TITLE & MASCOT SHOWCASE ================= */}
      <main className="relative z-20 flex-1 flex flex-col items-center justify-center px-4 py-1 sm:py-2 max-w-2xl mx-auto w-full">
        {/* Title Presentation Stage */}
        <div className="text-center space-y-1.5 sm:space-y-2 mb-2 sm:mb-3">
          <motion.div
            initial={{ scale: 0.88, opacity: 0, y: -12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
            className="flex flex-col items-center space-y-1"
          >
            {/* Monumental Videogame Title with Imperial Lacquer & 3D Gold Emboss */}
            <div className="relative inline-flex items-center justify-center">
              <h1 className="text-2xl xs:text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-display tracking-wider uppercase text-transparent bg-clip-text bg-gradient-to-b from-[#fffbeb] via-[#fbbf24] via-60% to-[#b45309] drop-shadow-[0_4px_18px_rgba(0,0,0,0.95)]">
                GATO FRAÇÃO
              </h1>

              {/* Imperial Inkan Seal (Hankō) on the Right of Title */}
              <div
                className="ml-2 xs:ml-3 sm:ml-4 w-6 h-6 xs:w-7 xs:h-7 sm:w-9 sm:h-9 bg-gradient-to-br from-[#b91c1c] via-[#991b1b] to-[#7f1d1d] border border-amber-400/90 rounded-sm shadow-md flex flex-col items-center justify-center text-amber-200 select-none shrink-0"
                title="Selo Imperial dos Campeões"
              >
                <span className="text-[8px] xs:text-[9px] sm:text-[11px] font-display font-black leading-none">分</span>
                <span className="text-[6px] xs:text-[6.5px] sm:text-[8px] tracking-tighter font-mono font-bold leading-none text-amber-300">猫</span>
              </div>
            </div>

            {/* Sub-crest Banner: A ILHA DOS CAMPEÕES */}
            <div className="inline-flex items-center gap-2 bg-gradient-to-r from-red-950 via-red-800 to-red-950 text-amber-200 border-y-1.5 sm:border-y-2 border-amber-400 px-4 xs:px-5 sm:px-8 py-0.5 sm:py-1 rounded-sm shadow-xl">
              <span className="w-1.5 h-1.5 rotate-45 bg-amber-400" />
              <span className="text-[9px] xs:text-[10px] sm:text-sm font-display tracking-widest uppercase font-bold text-shadow-sm">
                A ILHA DOS CAMPEÕES
              </span>
              <span className="w-1.5 h-1.5 rotate-45 bg-amber-400" />
            </div>
          </motion.div>

          <p className="text-[9.5px] xs:text-[10.5px] sm:text-[12.5px] text-amber-100/90 max-w-md mx-auto leading-tight sm:leading-relaxed font-dialogue font-medium drop-shadow px-2">
            Explore as 7 províncias místicas, dispute ralis de ping pong, escaladas e arco contra os Guardiões Lendários e domine as frações sagradas!
          </p>
        </div>

        {/* Hero Character: Lucky on the Sacred Dojo Overlook */}
        <div className="relative flex items-center justify-center my-0 sm:my-1">
          {/* Radiant Halo behind Lucky */}
          <div className="absolute w-32 h-32 sm:w-48 sm:h-48 rounded-full bg-[radial-gradient(circle,_rgba(251,191,36,0.3)_0%,_rgba(220,38,38,0.18)_50%,_transparent_75%)] blur-2xl pointer-events-none" />

          {/* Mascot Illustrated Showcase */}
          <motion.div
            animate={{ y: [0, -4, 0] }}
            transition={{ repeat: Infinity, duration: 3.2, ease: 'easeInOut' }}
            className="relative flex flex-col items-center"
          >
            {/* Stone Platform Base & Lucky Mascot */}
            <div className="relative w-24 h-24 xs:w-28 xs:h-28 sm:w-36 sm:h-36 flex items-center justify-center">
              {/* Stone Lantern (Tōrō) on the Left */}
              <div className="absolute -left-7 bottom-2 w-8 h-16 opacity-95 hidden xs:block">
                <svg viewBox="0 0 28 56" className="w-full h-full drop-shadow-lg">
                  {/* Base pedestal */}
                  <rect x="5" y="50" width="18" height="5" rx="1.5" fill="#334155" stroke="#1e293b" strokeWidth="0.8" />
                  <rect x="8" y="32" width="12" height="18" fill="#475569" stroke="#1e293b" strokeWidth="0.8" />
                  <polygon points="3,32 25,32 21,24 7,24" fill="#334155" />
                  {/* Fire Chamber */}
                  <rect x="6" y="14" width="16" height="10" fill="#0f172a" />
                  {/* Sacred Candle Flame */}
                  <circle cx="14" cy="19" r="3.2" fill="#fbbf24" className="animate-pulse" />
                  <circle cx="14" cy="19" r="1.5" fill="#ffffff" />
                  {/* Pagoda Roof cap */}
                  <polygon points="1,14 27,14 14,3" fill="#334155" stroke="#1e293b" strokeWidth="0.8" />
                  <circle cx="14" cy="3" r="2.2" fill="#94a3b8" />
                </svg>
              </div>

              {/* Stone Lantern (Tōrō) on the Right */}
              <div className="absolute -right-7 bottom-2 w-8 h-16 opacity-95 hidden xs:block">
                <svg viewBox="0 0 28 56" className="w-full h-full drop-shadow-lg">
                  <rect x="5" y="50" width="18" height="5" rx="1.5" fill="#334155" stroke="#1e293b" strokeWidth="0.8" />
                  <rect x="8" y="32" width="12" height="18" fill="#475569" stroke="#1e293b" strokeWidth="0.8" />
                  <polygon points="3,32 25,32 21,24 7,24" fill="#334155" />
                  <rect x="6" y="14" width="16" height="10" fill="#0f172a" />
                  <circle cx="14" cy="19" r="3.2" fill="#fbbf24" className="animate-pulse" />
                  <circle cx="14" cy="19" r="1.5" fill="#ffffff" />
                  <polygon points="1,14 27,14 14,3" fill="#334155" stroke="#1e293b" strokeWidth="0.8" />
                  <circle cx="14" cy="3" r="2.2" fill="#94a3b8" />
                </svg>
              </div>

              {/* Central Mascot: Lucky in Heroic Dojo Stance */}
              <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_10px_24px_rgba(0,0,0,0.85)] overflow-visible">
                {/* Contact Shadow on Stone Dais */}
                <ellipse cx="50" cy="88" rx="34" ry="7" fill="rgba(11, 15, 25, 0.85)" />

                {/* Carved Stone Platform Slab */}
                <path d="M 18,85 Q 50,81 82,85 L 75,93 Q 50,95 25,93 Z" fill="#334155" stroke="#1e293b" strokeWidth="1.2" />
                {/* Gold trim groove on stone */}
                <path d="M 23,86 Q 50,83 77,86" stroke="#fbbf24" strokeWidth="0.8" fill="none" opacity="0.7" />

                {/* Calico Tail with Smooth S-Curve Wave */}
                <motion.path
                  animate={{
                    d: [
                      'M 70,66 Q 86,54 88,38 Q 90,48 78,68 Z',
                      'M 70,66 Q 88,58 92,44 Q 92,54 78,68 Z',
                      'M 70,66 Q 86,54 88,38 Q 90,48 78,68 Z',
                    ],
                  }}
                  transition={{ repeat: Infinity, duration: 2.8, ease: 'easeInOut' }}
                  fill="#1e293b"
                />
                <motion.path
                  animate={{
                    d: [
                      'M 74,62 Q 86,50 86,40 Q 84,48 76,64 Z',
                      'M 74,62 Q 88,54 90,46 Q 86,54 76,64 Z',
                      'M 74,62 Q 86,50 86,40 Q 84,48 76,64 Z',
                    ],
                  }}
                  transition={{ repeat: Infinity, duration: 2.8, ease: 'easeInOut' }}
                  fill="#ea580c"
                />

                {/* Lucky Cat Body (Athletic stance, white fur with volume) */}
                <ellipse cx="50" cy="67" rx="21" ry="19" fill="#ffffff" stroke="#78350f" strokeWidth="1.6" />

                {/* Calico Fur Spot on Shoulder (Warm Amber-Orange) */}
                <path d="M 54,54 Q 68,58 64,74 Q 56,76 52,64 Z" fill="#ea580c" />

                {/* Red Champion Athletic Robe / Dojo Scarf with Gold Border */}
                <path d="M 32,55 Q 50,66 68,55 L 65,62 Q 50,72 35,62 Z" fill="#dc2626" stroke="#991b1b" strokeWidth="1.2" />
                <path d="M 34,57 Q 50,67 66,57" stroke="#fbbf24" strokeWidth="0.8" fill="none" />

                {/* Champion Fraction Gold Medal Pendant */}
                <circle cx="50" cy="64" r="4.2" fill="#fbbf24" stroke="#78350f" strokeWidth="0.9" />
                <text x="50" y="66" textAnchor="middle" fontSize="4.5" fill="#78350f" fontWeight="bold">½</text>

                {/* Paws on the Stone Platform */}
                <ellipse cx="40" cy="82" rx="5.5" ry="4.2" fill="#ffffff" stroke="#78350f" strokeWidth="1.3" />
                <ellipse cx="60" cy="82" rx="5.5" ry="4.2" fill="#ffffff" stroke="#78350f" strokeWidth="1.3" />

                {/* Lucky Cat Head */}
                <circle cx="50" cy="38" r="23" fill="#ffffff" stroke="#78350f" strokeWidth="1.6" />

                {/* Left Ear: Obsidian Black with Rose Inner Ear */}
                <polygon points="33,24 24,5 45,15" fill="#1e293b" />
                <polygon points="33,22 27,10 42,17" fill="#f472b6" />

                {/* Right Ear: Ginger Orange with Rose Inner Ear */}
                <polygon points="67,24 76,5 55,15" fill="#ea580c" />
                <polygon points="67,22 73,10 58,17" fill="#f472b6" />

                {/* Calico Facial Patches */}
                <path d="M 29,33 Q 33,23 42,25 Q 37,36 31,37 Z" fill="#1e293b" />
                <path d="M 61,25 Q 71,29 69,42 Q 62,42 58,33 Z" fill="#ea580c" />

                {/* Red Hachimaki Headband with Gold Sun Medal */}
                <rect x="27" y="23" width="46" height="9.5" rx="3.5" fill="#dc2626" stroke="#991b1b" strokeWidth="1.2" />
                <circle cx="50" cy="27.8" r="4" fill="#fbbf24" stroke="#78350f" strokeWidth="0.9" />
                <circle cx="50" cy="27.8" r="1.8" fill="#ffffff" />

                {/* Fluttering Ribbon Tails of Hachimaki (Dynamic Wind Waves) */}
                <motion.path
                  animate={{
                    d: [
                      'M 27,26 Q 14,20 6,14 Q 15,26 27,30 Z',
                      'M 27,26 Q 12,23 4,18 Q 14,28 27,30 Z',
                      'M 27,26 Q 14,20 6,14 Q 15,26 27,30 Z',
                    ],
                  }}
                  transition={{ repeat: Infinity, duration: 2.2, ease: 'easeInOut' }}
                  fill="#dc2626"
                />
                <motion.path
                  animate={{
                    d: [
                      'M 27,28 Q 12,33 5,39 Q 17,35 27,32 Z',
                      'M 27,28 Q 10,36 3,43 Q 16,38 27,32 Z',
                      'M 27,28 Q 12,33 5,39 Q 17,35 27,32 Z',
                    ],
                  }}
                  transition={{ repeat: Infinity, duration: 2.2, ease: 'easeInOut', delay: 0.15 }}
                  fill="#b91c1c"
                />

                {/* Determined Anime Eyes (Emerald Green with Gloss Highlights) */}
                <ellipse cx="39" cy="39" rx="4.8" ry="5.8" fill="#047857" />
                <ellipse cx="39" cy="38" rx="2.5" ry="3.5" fill="#10b981" />
                <circle cx="37.5" cy="37.2" r="1.9" fill="#ffffff" />
                <circle cx="41" cy="41" r="0.8" fill="#ffffff" opacity="0.8" />

                <ellipse cx="61" cy="39" rx="4.8" ry="5.8" fill="#047857" />
                <ellipse cx="61" cy="38" rx="2.5" ry="3.5" fill="#10b981" />
                <circle cx="59.5" cy="37.2" r="1.9" fill="#ffffff" />
                <circle cx="63" cy="41" r="0.8" fill="#ffffff" opacity="0.8" />

                {/* Pink Nose & Confident Smile */}
                <polygon points="48,45 52,45 50,47" fill="#fb7185" />
                <path d="M 50,47 Q 46,50.5 43,49.5 M 50,47 Q 54,50.5 57,49.5" stroke="#78350f" strokeWidth="1.4" fill="none" strokeLinecap="round" />

                {/* Rosy Cheeks */}
                <ellipse cx="33" cy="44" rx="3.5" ry="2" fill="#fda4af" opacity="0.65" />
                <ellipse cx="67" cy="44" rx="3.5" ry="2" fill="#fda4af" opacity="0.65" />

                {/* Whiskers */}
                <line x1="29" y1="44" x2="17" y2="42" stroke="#94a3b8" strokeWidth="1.3" strokeLinecap="round" />
                <line x1="29" y1="48" x2="17" y2="49" stroke="#94a3b8" strokeWidth="1.3" strokeLinecap="round" />
                <line x1="71" y1="44" x2="83" y2="42" stroke="#94a3b8" strokeWidth="1.3" strokeLinecap="round" />
                <line x1="71" y1="48" x2="83" y2="49" stroke="#94a3b8" strokeWidth="1.3" strokeLinecap="round" />
              </svg>
            </div>

            {/* Lucky Identity Badge */}
            <div className="mt-1 bg-[#180a22]/90 border border-amber-400 text-amber-200 text-[9px] sm:text-[10px] font-display px-3.5 py-0.5 rounded-full uppercase shadow-lg tracking-wider">
              Lucky • Herói das Frações Sagradas
            </div>
          </motion.div>
        </div>

        {/* Primary Call-to-Action Podium */}
        <div className="w-full max-w-md mt-2 sm:mt-3 space-y-2 text-center">
          {hasSavedGame && savedSummary ? (
            <>
              {/* Resumo discreto do save encontrado */}
              <div className="game-hud-plaque px-3 py-1.5 rounded-xl border border-amber-500/60 text-[10px] sm:text-[11px] font-dialogue text-amber-100 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-0.5 tabular-nums shadow-lg">
                {activeProfileName && (
                  <>
                    <span className="text-amber-300 font-bold">{activeProfileName}</span>
                    <span aria-hidden="true">·</span>
                  </>
                )}
                <span>
                  {teamMeta ? (
                    <strong style={{ color: teamMeta.lightColor }}>{teamMeta.teamName}</strong>
                  ) : (
                    <span className="text-amber-300">Aventura Salva</span>
                  )}
                </span>
                <span aria-hidden="true">·</span>
                <span>Pergaminhos: {savedSummary.scrollsCount}/7</span>
                <span aria-hidden="true">·</span>
                <span>Troféus: {savedSummary.trophiesCount}/22</span>
                <span aria-hidden="true">·</span>
                <span className="text-amber-200/80">{getBiomeDisplayName(savedSummary.biome)}</span>
              </div>

              {confirmReset ? (
                <div className="bg-rose-950/90 border border-rose-400/80 rounded-xl p-2.5 space-y-2">
                  <p className="text-[11px] font-dialogue text-rose-100">
                    Iniciar uma nova jornada apagará o progresso salvo atualmente. Continuar?
                  </p>
                  <div className="flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmReset(false);
                        if (onNewGame) {
                          onNewGame();
                        } else {
                          onStart();
                        }
                      }}
                      className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-display text-[11px] font-bold cursor-pointer min-h-[38px] whitespace-nowrap"
                    >
                      Confirmar Novo Jogo
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="px-3.5 py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-amber-100 font-display text-[11px] cursor-pointer min-h-[38px] whitespace-nowrap"
                    >
                      Voltar
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={onContinue ?? onStart}
                    className="flex-1 game-btn-torii py-2.5 sm:py-3 px-4 rounded-xl sm:rounded-2xl font-display text-xs sm:text-sm cursor-pointer inline-flex items-center justify-center gap-2 tracking-wider shadow-2xl relative overflow-hidden group border-2 border-amber-400/80 min-h-[46px] sm:min-h-[50px] whitespace-nowrap"
                  >
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/25 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700 pointer-events-none" />
                    <PlayArrowIcon size={17} className="fill-amber-300 text-amber-300 drop-shadow shrink-0" />
                    <span className="font-black text-amber-100 text-shadow-sm tracking-wider">
                      CONTINUAR AVENTURA
                    </span>
                  </motion.button>

                  <button
                    type="button"
                    onClick={() => {
                      if (savedHasAchievements) {
                        setConfirmReset(true);
                      } else if (onNewGame) {
                        onNewGame();
                      } else {
                        onStart();
                      }
                    }}
                    className="game-btn-stone py-2.5 sm:py-3 px-4 rounded-xl sm:rounded-2xl font-display text-xs cursor-pointer inline-flex items-center justify-center gap-1.5 text-amber-200 border border-amber-500/60 min-h-[46px] sm:min-h-[50px] whitespace-nowrap shrink-0"
                  >
                    <RestartGongIcon size={14} className="text-amber-300 shrink-0" />
                    <span>NOVO JOGO</span>
                  </button>
                </div>
              )}
            </>
          ) : (
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={onStart}
              className="w-full game-btn-torii py-2.5 sm:py-3.5 rounded-xl sm:rounded-2xl font-display text-xs xs:text-sm sm:text-base cursor-pointer inline-flex items-center justify-center gap-2 sm:gap-2.5 tracking-wider shadow-2xl relative overflow-hidden group border-2 border-amber-400/80 min-h-[46px] sm:min-h-[54px]"
            >
              {/* Subtle light shimmer sweep */}
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/25 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700 pointer-events-none" />
              <PlayArrowIcon size={18} className="fill-amber-300 text-amber-300 drop-shadow" />
              <span className="font-black text-amber-100 text-shadow-sm tracking-widest">
                INICIAR AVENTURA
              </span>
            </motion.button>
          )}

          {/* Quick Input Guide */}
          <div className="a11y-control-hint text-[9px] sm:text-[10.5px] text-amber-300 font-dialogue font-semibold animate-pulse tracking-wide flex items-center justify-center gap-1">
            {isTouch ? (
              <span>Toque no botão acima para entrar na Ilha</span>
            ) : (
              <>
                <span>Dica do Dojo: Pressione</span>
                <span className="game-keycap text-[7.5px] px-1 py-0.2">ESPAÇO</span>
                <span>ou clique para {hasSavedGame ? 'continuar' : 'iniciar'}</span>
              </>
            )}
          </div>
        </div>
      </main>

      {/* ================= LAYER 4: BOTTOM WOODEN PODIUM CONTROLS ================= */}
      <footer className="relative z-20 w-full pb-2 sm:pb-3 px-4 flex flex-col items-center">
        {/* Secondary Navigation Bar */}
        <div className="flex flex-wrap justify-center gap-2 sm:gap-2.5 text-[9px] sm:text-[10px] font-display tracking-wider">
          <button
            type="button"
            onClick={onOpenHelp}
            className="game-btn-stone cursor-pointer flex items-center gap-1.5 px-3.5 py-2 rounded-xl"
          >
            <AdventureGuideIcon size={14} className="text-amber-400" /> Como Jogar
          </button>
          {onOpenSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              className="game-btn-stone cursor-pointer flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-amber-200 border-amber-500/70"
            >
              <SettingsGearIcon size={14} className="text-amber-300" /> Configurações
            </button>
          )}
          <button
            type="button"
            onClick={onToggleFullscreen}
            className={`game-btn-stone cursor-pointer flex items-center gap-1.5 px-3.5 py-2 rounded-xl ${
              isFullscreen ? 'border-amber-400 text-amber-300 shadow-[0_0_10px_rgba(245,158,11,0.5)]' : 'text-amber-200'
            }`}
            title="Ajustar modo de tela"
          >
            <FullscreenIcon size={14} isMaximized={isFullscreen} className="text-amber-300" />
            <span>{isFullscreen ? 'Moldura' : 'Tela Cheia'}</span>
          </button>
          <button
            type="button"
            onClick={onToggleSound}
            className="game-btn-stone cursor-pointer flex items-center gap-1.5 px-3.5 py-2 rounded-xl"
          >
            <AudioSoundIcon size={14} muted={soundMuted} className={soundMuted ? 'text-rose-400' : 'text-amber-400'} /> Som
          </button>
        </div>

        {/* Bottom Wood Rim with Brass Accents */}
        <div className="w-full max-w-xl h-1 bg-amber-900 border-t border-amber-600/60 mt-2 rounded-full opacity-60" />
      </footer>
    </div>
  );
};
