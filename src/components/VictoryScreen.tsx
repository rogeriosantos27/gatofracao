/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo } from 'react';
import { motion } from 'motion/react';
import {
  TrophyChaliceIcon,
  RestartGongIcon,
  GoldenSparkleIcon,
  CheckSealIcon,
  InkanCheckIcon,
  HeroAwardMedalIcon,
  SacredScrollIcon,
  PotionFlaskIcon,
  CrystalShardIcon,
} from './GameIcons';
import { Player, BiomeType } from '../types';
import { Som } from '../sound';

interface VictoryScreenProps {
  player: Player;
  defeatedChampions: BiomeType[];
  potionsCount: number;
  onRestart: () => void;
  onContinueExploring?: () => void;
}

interface ChampionMedalInfo {
  biome: BiomeType;
  name: string;
  sport: string;
  champion: string;
  desc: string;
  accentColor: string;
  badgeBg: string;
}

const ALL_CHAMPIONS: ChampionMedalInfo[] = [
  {
    biome: 'BAMBU',
    name: 'Pergaminho do Vento',
    sport: 'Ping Pong',
    champion: 'Tengu',
    desc: 'Simplificação e ralis velozes',
    accentColor: '#10b981',
    badgeBg: 'from-emerald-950 to-stone-900',
  },
  {
    biome: 'NEVE',
    name: 'Pergaminho da Montanha',
    sport: 'Escalada',
    champion: 'Fukuro',
    desc: 'Frações de altitude no cume',
    accentColor: '#38bdf8',
    badgeBg: 'from-sky-950 to-stone-900',
  },
  {
    biome: 'LAGO_LOTUS',
    name: 'Pergaminho da Mira Certeira',
    sport: 'Arquearia',
    champion: 'Yoichi',
    desc: 'Multiplicação precisa no alvo',
    accentColor: '#ec4899',
    badgeBg: 'from-pink-950 to-stone-900',
  },
  {
    biome: 'PALACIO_AGUA',
    name: 'Pergaminho da Maré Real',
    sport: 'Natação Artística',
    champion: 'Otohime',
    desc: 'Decimais, % e ritmo da Lótus Dourada',
    accentColor: '#06b6d4',
    badgeBg: 'from-cyan-950 to-stone-900',
  },
  {
    biome: 'CIDADE_SKATE',
    name: 'Pergaminho do Giro 360°',
    sport: 'Skate 360°',
    champion: 'Tanuki',
    desc: 'Ângulos e rotações completas',
    accentColor: '#a855f7',
    badgeBg: 'from-purple-950 to-stone-900',
  },
  {
    biome: 'LAVA',
    name: 'Pergaminho do Magma',
    sport: 'Rugby Vulcânico',
    champion: 'Irmãos Oni',
    desc: 'Multiplicação e divisão na arena de magma',
    accentColor: '#ef4444',
    badgeBg: 'from-red-950 via-rose-950 to-stone-900',
  },
  {
    biome: 'DESERTO',
    name: 'Pergaminho da Resistência',
    sport: 'Maratona Final dos Kijimuna',
    champion: 'Kijimuna',
    desc: 'Venceu os 42 km da Costa Tropical!',
    accentColor: '#f59e0b',
    badgeBg: 'from-amber-950 to-stone-900',
  },
];

export const VictoryScreen: React.FC<VictoryScreenProps> = ({
  player,
  defeatedChampions,
  potionsCount,
  onRestart,
  onContinueExploring,
}) => {
  // Score formula connected directly to real game progression
  const championScore = player.cristais * 100 + Math.max(0, player.level - 1) * 50;

  // Play celebration audio on mount
  useEffect(() => {
    Som.garantirContexto();
    Som.vitoria();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        if (onContinueExploring) {
          onContinueExploring();
        } else {
          onRestart();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onRestart, onContinueExploring]);

  // Subtle floating celebratory sakura petals
  const petals = useMemo(() => {
    return Array.from({ length: 14 }).map((_, i) => ({
      id: i,
      x: 5 + (i * 92) % 90,
      delay: (i * 0.45) % 3.2,
      duration: 5 + ((i * 1.3) % 4),
      size: 6 + (i % 3) * 3,
      rotateStart: (i * 45) % 360,
      opacity: 0.4 + (i % 3) * 0.2,
    }));
  }, []);

  // Golden celebratory sparks (Prompt 40: Faíscas e raios dourados)
  const sparkles = useMemo(() => {
    return Array.from({ length: 12 }).map((_, i) => ({
      id: i,
      x: 8 + (i * 73) % 84,
      delay: (i * 0.38) % 2.8,
      duration: 2.4 + ((i * 0.9) % 2.2),
      size: 8 + (i % 3) * 4,
      opacity: 0.5 + (i % 3) * 0.25,
    }));
  }, []);

  return (
    <div className="absolute inset-0 z-50 flex flex-col items-center justify-between overflow-y-auto overflow-x-hidden select-none bg-stone-950 text-amber-100">
      {/* ================= ATMOSPHERIC CELEBRATORY SKY & SHRINE BACKGROUND ================= */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        {/* Twilight Festival Gradient Sky */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#0f172a] via-[#1e1b4b] to-[#1c1917]" />

        {/* Warm Golden Dawn Radial Bloom behind Shrine */}
        <div className="absolute -top-10 left-1/2 -translate-x-1/2 w-[850px] h-[550px] bg-[radial-gradient(ellipse_at_center,_rgba(245,158,11,0.28)_0%,_rgba(234,88,12,0.12)_45%,_transparent_75%)]" />

        {/* Golden Dawn Sunburst Rays (Asahi Imperial Rays) */}
        <div className="absolute -top-12 left-1/2 -translate-x-1/2 w-[720px] h-[720px] pointer-events-none opacity-20 anim-sunburst-spin">
          <svg viewBox="0 0 500 500" className="w-full h-full fill-amber-300">
            {Array.from({ length: 16 }).map((_, i) => {
              const angle = (i * 360) / 16;
              return (
                <polygon
                  key={i}
                  points="250,250 225,0 275,0"
                  transform={`rotate(${angle} 250 250)`}
                  opacity="0.35"
                />
              );
            })}
          </svg>
        </div>

        {/* Grand Shinto Torii Silhouette in Background */}
        <div className="absolute top-2 left-1/2 -translate-x-1/2 w-80 sm:w-96 h-40 opacity-30">
          <svg viewBox="0 0 320 160" className="w-full h-full fill-red-800">
            {/* Upper curved Kasagi */}
            <path d="M 10,24 Q 160,8 310,24 L 305,34 Q 160,18 15,34 Z" />
            {/* Sub-beam Shimaki */}
            <rect x="25" y="38" width="270" height="8" rx="1" />
            {/* Supporting Pillars */}
            <rect x="65" y="38" width="16" height="120" />
            <rect x="239" y="38" width="16" height="120" />
            {/* Tie-beam Nuki */}
            <rect x="45" y="66" width="230" height="7" />
            {/* Central Gakuzuka plaque */}
            <rect x="154" y="38" width="12" height="28" fill="#facc15" />
          </svg>
        </div>

        {/* Floating Celebratory Golden Sparks */}
        {sparkles.map((s) => (
          <motion.div
            key={`sparkle-${s.id}`}
            initial={{ y: '100vh', x: `${s.x}vw`, scale: 0.5, opacity: 0 }}
            animate={{
              y: '-10vh',
              x: [`${s.x}vw`, `${s.x + (s.id % 2 === 0 ? 2 : -2)}vw`, `${s.x}vw`],
              rotate: [0, 90, 180],
              opacity: [0, s.opacity, s.opacity, 0],
              scale: [0.6, 1.2, 0.5],
            }}
            transition={{
              duration: s.duration + 4,
              delay: s.delay,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            className="absolute pointer-events-none text-amber-300 drop-shadow-[0_0_8px_rgba(250,204,21,0.8)]"
            style={{ width: s.size, height: s.size }}
          >
            <GoldenSparkleIcon size={s.size} />
          </motion.div>
        ))}

        {/* Floating Gentle Sakura Petals */}
        {petals.map((p) => (
          <motion.div
            key={p.id}
            initial={{ y: -20, x: `${p.x}vw`, rotate: p.rotateStart, opacity: 0 }}
            animate={{ 
              y: '105vh', 
              x: [`${p.x}vw`, `${p.x + (p.id % 2 === 0 ? 3 : -3)}vw`, `${p.x}vw`],
              rotate: p.rotateStart + 360,
              opacity: [0, p.opacity, p.opacity, 0]
            }}
            transition={{
              duration: p.duration,
              delay: p.delay,
              repeat: Infinity,
              ease: 'linear',
            }}
            className="absolute pointer-events-none"
            style={{ width: p.size, height: p.size * 0.7 }}
          >
            <div 
              className="w-full h-full rounded-full bg-gradient-to-br from-pink-300 via-rose-400 to-amber-300 shadow-[0_0_6px_rgba(244,114,182,0.6)]"
              style={{ transform: 'rotate(25deg)' }}
            />
          </motion.div>
        ))}
      </div>

      {/* ================= MAIN SCROLLABLE CONTENT COMPOSITION ================= */}
      <div className="relative z-10 w-full max-w-3xl mx-auto px-3.5 py-4 sm:py-6 flex flex-col items-center gap-3.5 sm:gap-4.5">
        
        {/* 1. TOP CELEBRATORY BANNER & BADGE */}
        <motion.div
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
          className="flex flex-col items-center text-center gap-1"
        >
          {/* Imperial Inkan / Shrine Ribbon */}
          <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-gradient-to-r from-red-950 via-stone-900 to-red-950 border border-amber-500/70 shadow-md text-[9px] sm:text-[10px] font-display text-amber-200 tracking-widest uppercase">
            <GoldenSparkleIcon size={12} className="text-amber-400" />
            <span>Cerimônia do Grande Santuário das Frações</span>
            <GoldenSparkleIcon size={12} className="text-amber-400" />
          </div>

          {/* Majestic Main Title */}
          <h1 className="text-2xl sm:text-4xl md:text-[42px] font-display text-transparent bg-clip-text bg-gradient-to-b from-yellow-200 via-amber-300 to-amber-500 tracking-wide uppercase drop-shadow-[0_4px_16px_rgba(0,0,0,0.95)]">
            GRANDE CAMPEÃO DA ILHA!
          </h1>
          <p className="text-[10px] sm:text-xs font-dialogue text-amber-200/90 font-semibold tracking-wider">
            Torneio Sagrado das Frações • Champion Island
          </p>
        </motion.div>

        {/* 2. PROTAGONIST CENTERPIECE: LUCKY IN TRIUMPHANT VICTORY POSE */}
        <div className="relative flex flex-col items-center my-0.5 sm:my-1">
          {/* Radiant Halo & Divine Rays */}
          <div className="absolute -inset-6 rounded-full bg-[radial-gradient(circle_at_center,_rgba(250,204,21,0.25)_0%,_transparent_70%)] animate-pulse pointer-events-none" />

          {/* Lucky Mascot Vector Illustration */}
          <motion.div
            initial={{ scale: 0.85, opacity: 0, y: 15 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-36 h-36 sm:w-44 sm:h-44 md:w-48 md:h-48 flex items-center justify-center filter drop-shadow-[0_12px_28px_rgba(0,0,0,0.85)]"
          >
            {/* Gentle celebratory floating hop */}
            <motion.div
              animate={{ y: [0, -7, 0] }}
              transition={{ repeat: Infinity, duration: 2.2, ease: 'easeInOut' }}
              className="w-full h-full relative"
            >
              <svg viewBox="0 0 128 128" className="w-full h-full overflow-visible">
                {/* Altar Contact Shadow */}
                <ellipse cx="64" cy="116" rx="38" ry="8" fill="rgba(0, 0, 0, 0.65)" />

                {/* Stone Shrine Dais Pedestal */}
                <path d="M 28,114 Q 64,110 100,114 L 94,124 Q 64,126 34,124 Z" fill="#334155" stroke="#1e293b" strokeWidth="1.5" />
                <rect x="34" y="112" width="60" height="4" fill="#475569" />

                {/* Left Mini Kasuga Lantern */}
                <g transform="translate(14, 82)">
                  <rect x="4" y="24" width="6" height="10" fill="#64748b" />
                  <rect x="2" y="16" width="10" height="8" fill="#1e293b" />
                  <circle cx="7" cy="20" r="2.5" fill="#facc15" />
                  <polygon points="0,16 14,16 7,8" fill="#475569" />
                </g>

                {/* Right Mini Kasuga Lantern */}
                <g transform="translate(100, 82)">
                  <rect x="4" y="24" width="6" height="10" fill="#64748b" />
                  <rect x="2" y="16" width="10" height="8" fill="#1e293b" />
                  <circle cx="7" cy="20" r="2.5" fill="#facc15" />
                  <polygon points="0,16 14,16 7,8" fill="#475569" />
                </g>

                {/* Calico Wagging Tail */}
                <motion.g
                  animate={{ rotate: [-8, 8, -8] }}
                  transition={{ repeat: Infinity, duration: 1.6, ease: 'easeInOut' }}
                  style={{ transformOrigin: '82px 90px' }}
                >
                  <path d="M 84,92 Q 104,80 106,62 Q 108,74 94,96 Z" fill="#1e293b" />
                  <path d="M 90,86 Q 104,74 104,64 Q 100,72 92,90 Z" fill="#ea580c" />
                </motion.g>

                {/* Lucky Body (White Cat in Champion Tunic) */}
                <ellipse cx="64" cy="88" rx="24" ry="20" fill="#ffffff" stroke="#78350f" strokeWidth="1.6" />
                {/* Calico Patch on Back */}
                <path d="M 68,76 Q 84,80 80,96 Q 70,98 66,86 Z" fill="#ea580c" />

                {/* Champion Crimson Haori / Vest */}
                <path d="M 44,74 Q 64,84 84,74 L 80,84 Q 64,96 48,84 Z" fill="#dc2626" stroke="#991b1b" strokeWidth="1.2" />

                {/* Golden Victory Medal on Neck */}
                <circle cx="64" cy="83" r="5" fill="#facc15" stroke="#78350f" strokeWidth="1" />
                <path d="M 64,80 L 65.2,82.5 L 68,82.8 L 66,84.7 L 66.5,87.4 L 64,86 L 61.5,87.4 L 62,84.7 L 60,82.8 L 62.8,82.5 Z" fill="#ffffff" />

                {/* Joyful Sturdy Back Paws */}
                <ellipse cx="50" cy="108" rx="6.5" ry="5" fill="#ffffff" stroke="#78350f" strokeWidth="1.4" />
                <ellipse cx="78" cy="108" rx="6.5" ry="5" fill="#ffffff" stroke="#78350f" strokeWidth="1.4" />

                {/* Head Base */}
                <circle cx="64" cy="54" r="26" fill="#ffffff" stroke="#78350f" strokeWidth="1.8" />

                {/* Left Ear: Obsidian Black */}
                <polygon points="45,36 34,14 60,26" fill="#1e293b" />
                <polygon points="45,34 38,20 56,28" fill="#f472b6" />
                {/* Right Ear: Ginger Orange */}
                <polygon points="83,36 94,14 68,26" fill="#ea580c" />
                <polygon points="83,34 90,20 72,28" fill="#f472b6" />

                {/* Calico Facial Patches */}
                <path d="M 40,48 Q 44,36 54,38 Q 48,50 42,52 Z" fill="#1e293b" />
                <path d="M 76,38 Q 88,44 86,56 Q 80,56 74,48 Z" fill="#ea580c" />

                {/* Red Champion Headband (Hachimaki) with Gold Seal */}
                <rect x="38" y="36" width="52" height="10" rx="3.5" fill="#dc2626" stroke="#991b1b" strokeWidth="1.4" />
                <circle cx="64" cy="41" r="4.5" fill="#facc15" stroke="#78350f" strokeWidth="1" />
                <circle cx="64" cy="41" r="2.2" fill="#ffffff" />

                {/* Left Fluttering Ribbon Tails */}
                <path d="M 38,40 Q 22,32 14,26 Q 24,42 38,44 Z" fill="#dc2626" />
                <path d="M 38,42 Q 20,48 12,56 Q 26,52 38,46 Z" fill="#b91c1c" />

                {/* Joyful Celebratory Anime Closed Eyes: ^ ^ */}
                <path d="M 48,52 Q 53,46 58,52" stroke="#064e3b" strokeWidth="2.8" strokeLinecap="round" fill="none" />
                <path d="M 70,52 Q 75,46 80,52" stroke="#064e3b" strokeWidth="2.8" strokeLinecap="round" fill="none" />
                
                {/* Rosy Cheeks */}
                <ellipse cx="46" cy="58" rx="4" ry="2.5" fill="#f472b6" opacity="0.6" />
                <ellipse cx="82" cy="58" rx="4" ry="2.5" fill="#f472b6" opacity="0.6" />

                {/* Pink Nose & Big Cheerful Smile */}
                <polygon points="61,59 67,59 64,62" fill="#fb7185" />
                <path d="M 64,62 Q 59,66 55,64 M 64,62 Q 69,66 73,64" stroke="#78350f" strokeWidth="1.6" fill="none" />
                {/* Happy open mouth with pink tongue */}
                <path d="M 59,64 Q 64,71 69,64 Z" fill="#dc2626" />
                <path d="M 61,66 Q 64,70 67,66 Z" fill="#f472b6" />

                {/* Whiskers */}
                <line x1="40" y1="58" x2="26" y2="55" stroke="#94a3b8" strokeWidth="1.4" strokeLinecap="round" />
                <line x1="40" y1="62" x2="26" y2="63" stroke="#94a3b8" strokeWidth="1.4" strokeLinecap="round" />
                <line x1="88" y1="58" x2="102" y2="55" stroke="#94a3b8" strokeWidth="1.4" strokeLinecap="round" />
                <line x1="88" y1="62" x2="102" y2="63" stroke="#94a3b8" strokeWidth="1.4" strokeLinecap="round" />

                {/* ================= HELD HIGH IN VICTORY: GRAND GOLDEN SCROLL ================= */}
                {/* Left and Right Paws Raised */}
                <ellipse cx="44" cy="40" rx="6.5" ry="6" fill="#ffffff" stroke="#78350f" strokeWidth="1.4" />
                <ellipse cx="84" cy="40" rx="6.5" ry="6" fill="#ffffff" stroke="#78350f" strokeWidth="1.4" />

                {/* Sacred Fraction Master Scroll */}
                <g transform="translate(18, 14)">
                  {/* Outer glow */}
                  <rect x="0" y="2" width="92" height="18" rx="4" fill="rgba(250, 204, 21, 0.25)" />
                  {/* Scroll Body */}
                  <rect x="4" y="4" width="84" height="14" rx="3" fill="#fef08a" stroke="#b45309" strokeWidth="1.4" />
                  {/* Wooden Roller Rod Ends */}
                  <rect x="0" y="2" width="6" height="18" rx="2" fill="#78350f" stroke="#f59e0b" strokeWidth="1" />
                  <rect x="86" y="2" width="6" height="18" rx="2" fill="#78350f" stroke="#f59e0b" strokeWidth="1" />
                  {/* Golden Finial Caps */}
                  <circle cx="3" cy="2" r="2.5" fill="#facc15" />
                  <circle cx="3" cy="20" r="2.5" fill="#facc15" />
                  <circle cx="89" cy="2" r="2.5" fill="#facc15" />
                  <circle cx="89" cy="20" r="2.5" fill="#facc15" />

                  {/* Red Silk Ribbon Wrap */}
                  <rect x="42" y="3" width="8" height="16" fill="#dc2626" />
                  {/* Mathematical Fraction Rune Seal: 7/7 */}
                  <circle cx="46" cy="11" r="5" fill="#facc15" stroke="#78350f" strokeWidth="0.8" />
                  <text x="46" y="13.5" textAnchor="middle" fontSize="6.5" fontWeight="900" fontFamily="monospace" fill="#78350f">
                    7/7
                  </text>
                  
                  {/* Kanji / Fraction Inscription */}
                  <text x="24" y="14" textAnchor="middle" fontSize="6" fontWeight="bold" fontFamily="sans-serif" fill="#92400e">
                    FRAÇÃO
                  </text>
                  <text x="68" y="14" textAnchor="middle" fontSize="6" fontWeight="bold" fontFamily="sans-serif" fill="#92400e">
                    MESTRE
                  </text>
                </g>
              </svg>
            </motion.div>
          </motion.div>

          {/* Character Title Ribbon */}
          <div className="mt-1 bg-stone-900/95 border-2 border-amber-400 text-amber-200 text-[10px] sm:text-xs font-display px-4 py-1 rounded-full uppercase shadow-xl tracking-wider flex items-center gap-1.5">
            <TrophyChaliceIcon size={14} className="text-amber-400" />
            <span>Lucky • Campeão Supremo da Ilha</span>
          </div>
        </div>

        {/* 3. SACRED STORY NARRATIVE SCROLL (Preserving Exact Existing Text) */}
        <motion.div
          initial={{ y: 15, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.15, duration: 0.4 }}
          className="w-full game-parchment rounded-2xl p-3.5 sm:p-4.5 border-2 border-amber-800/80 shadow-[0_12px_32px_rgba(0,0,0,0.85)] relative"
        >
          {/* Corner Studs */}
          <div className="absolute top-2 left-2 w-2.5 h-2.5 rounded-full bg-amber-700 border border-amber-400/80 shadow-xs" />
          <div className="absolute top-2 right-2 w-2.5 h-2.5 rounded-full bg-amber-700 border border-amber-400/80 shadow-xs" />
          <div className="absolute bottom-2 left-2 w-2.5 h-2.5 rounded-full bg-amber-700 border border-amber-400/80 shadow-xs" />
          <div className="absolute bottom-2 right-2 w-2.5 h-2.5 rounded-full bg-amber-700 border border-amber-400/80 shadow-xs" />

          <p className="text-xs sm:text-[13.5px] text-amber-950 leading-relaxed font-dialogue font-medium text-center px-4">
            "Lucky superou todos os 7 Guardiões Lendários com maestria pura nas frações! A paz, o conhecimento e o espírito esportivo foram restaurados em toda a Champion Island!"
          </p>
        </motion.div>

        {/* 4. REAL PERFORMANCE STATS PLACARDS (Connected to Exact Game Data) */}
        <motion.div
          initial={{ y: 15, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.25, duration: 0.4 }}
          className="w-full grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-2.5"
        >
          {/* Stat 1: Pontuação */}
          <div className="game-hud-plaque rounded-xl p-2.5 flex flex-col items-center text-center justify-center border border-amber-500/60 shadow-md">
            <span className="text-[9px] sm:text-[10px] font-display text-amber-300 tracking-wider uppercase flex items-center gap-1">
              <GoldenSparkleIcon size={12} className="text-yellow-400" />
              <span>Pontuação</span>
            </span>
            <span className="text-base sm:text-lg font-mono font-black text-amber-200 mt-0.5 tabular-nums">
              {championScore} <span className="text-[9px] text-amber-400/80">PTS</span>
            </span>
          </div>

          {/* Stat 2: Cristais Sagrados */}
          <div className="game-hud-plaque rounded-xl p-2.5 flex flex-col items-center text-center justify-center border border-amber-500/60 shadow-md">
            <span className="text-[9px] sm:text-[10px] font-display text-amber-300 tracking-wider uppercase flex items-center gap-1">
              <CrystalShardIcon size={12} className="text-amber-300" />
              <span>Cristais</span>
            </span>
            <span className="text-base sm:text-lg font-mono font-black text-amber-200 mt-0.5 tabular-nums">
              7 / 7 <span className="text-[9px] text-emerald-400 font-bold">100%</span>
            </span>
          </div>

          {/* Stat 3: Nível do Herói */}
          <div className="game-hud-plaque rounded-xl p-2.5 flex flex-col items-center text-center justify-center border border-amber-500/60 shadow-md">
            <span className="text-[9px] sm:text-[10px] font-display text-amber-300 tracking-wider uppercase flex items-center gap-1">
              <HeroAwardMedalIcon size={12} className="text-rose-400" />
              <span>Nível Herói</span>
            </span>
            <span className="text-base sm:text-lg font-mono font-black text-amber-200 mt-0.5 tabular-nums">
              Nv. {player.level}
            </span>
          </div>

          {/* Stat 4: Poções Guardadas */}
          <div className="game-hud-plaque rounded-xl p-2.5 flex flex-col items-center text-center justify-center border border-amber-500/60 shadow-md">
            <span className="text-[9px] sm:text-[10px] font-display text-amber-300 tracking-wider uppercase flex items-center gap-1">
              <PotionFlaskIcon size={12} className="text-emerald-400" />
              <span>Cabaças</span>
            </span>
            <span className="text-base sm:text-lg font-mono font-black text-amber-200 mt-0.5 tabular-nums">
              {potionsCount} <span className="text-[9px] text-amber-400/80">Restantes</span>
            </span>
          </div>
        </motion.div>

        {/* 5. THE 7 CONQUERED CHAMPIONS SHOWCASE — IMPERIAL GOLDEN SCROLL WITH 7 SACRED SEALS */}
        <motion.div
          initial={{ y: 15, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.35, duration: 0.4 }}
          className="w-full relative rounded-2xl p-3.5 sm:p-5 border-2 border-amber-400/90 shadow-[0_16px_40px_rgba(0,0,0,0.9)] flex flex-col gap-2.5 overflow-hidden bg-gradient-to-b from-[#2a1708] via-[#1a0f05] to-[#120a04]"
        >
          {/* Imperial Gold Foil Background Pattern & Radiant Divine Aura */}
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(245,158,11,0.18)_0%,_transparent_75%)] pointer-events-none" />
          <div className="absolute -inset-1 bg-[linear-gradient(45deg,transparent_25%,rgba(251,191,36,0.08)_50%,transparent_75%)] bg-[length:24px_24px] pointer-events-none opacity-40" />

          {/* Shinto Brass Corner Brackets with Golden Highlights */}
          <div className="game-corner-ornament game-corner-tl" />
          <div className="game-corner-ornament game-corner-tr" />
          <div className="game-corner-ornament game-corner-bl" />
          <div className="game-corner-ornament game-corner-br" />

          {/* Header of Imperial Scroll */}
          <div className="relative z-10 flex items-center justify-between border-b border-amber-600/50 pb-2 px-1">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center shadow-md">
                <SacredScrollIcon size={14} className="text-stone-950" />
              </div>
              <span className="text-[11px] sm:text-xs font-display text-amber-200 uppercase tracking-wider">
                Grande Pergaminho Imperial dos 7 Selos Sagrados
              </span>
            </div>
            <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-950/80 border border-emerald-400/70 shadow-sm text-[9px] font-mono font-bold tracking-widest text-emerald-300">
              <InkanCheckIcon size={11} color="#34d399" />
              <span>MESTRIA TOTAL • 7/7</span>
            </div>
          </div>

          {/* Grid of the 7 Sacred Seals with Radiant Halos */}
          <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 gap-2 text-left pt-1">
            {ALL_CHAMPIONS.slice(0, 6).map((c) => (
              <div 
                key={c.biome}
                className="flex items-center gap-2 p-2.5 bg-gradient-to-b from-stone-900/95 via-[#1c140e]/95 to-stone-950/95 rounded-xl border border-amber-500/60 shadow-md relative overflow-hidden group hover:border-amber-300 hover:shadow-[0_0_15px_rgba(245,158,11,0.25)] transition-all"
              >
                {/* Luminous Seal Aura */}
                <div 
                  className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 border-2 shadow-sm transition-transform group-hover:scale-105"
                  style={{ 
                    backgroundColor: `${c.accentColor}28`, 
                    borderColor: c.accentColor,
                    boxShadow: `0 0 12px ${c.accentColor}40`
                  }}
                >
                  <CheckSealIcon size={16} color={c.accentColor} />
                </div>
                
                {/* Champion and Sport Lore */}
                <div className="min-w-0 flex-1">
                  <div className="font-display text-amber-100 text-[10.5px] sm:text-[11.5px] tracking-wide truncate">
                    {c.sport}
                  </div>
                  <div className="text-stone-300 text-[8.5px] sm:text-[9.5px] font-dialogue truncate flex items-center gap-1">
                    <span className="font-semibold text-amber-200/90">{c.champion}</span>
                    <span className="text-amber-500/80">•</span>
                    <span className="text-amber-300/80">{c.name.replace('Pergaminho ', '')}</span>
                  </div>
                </div>
              </div>
            ))}

            {/* 7th Supreme Final Champion Seal: Maratona Final dos Kijimuna */}
            <div className="col-span-2 flex items-center gap-3 p-2.5 bg-gradient-to-r from-amber-950/95 via-[#25180a] to-emerald-950/95 rounded-xl border-2 border-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.3)] relative overflow-hidden group">
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-amber-500 via-yellow-400 to-emerald-400 border-2 border-amber-200 flex items-center justify-center shrink-0 shadow-lg animate-pulse">
                <TrophyChaliceIcon size={20} className="text-amber-950" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-display text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-yellow-200 to-emerald-300 text-xs sm:text-[13px] tracking-wide flex items-center gap-2">
                  <span>Maratona Final dos Kijimuna</span>
                  <span className="px-1.5 py-0.2 rounded-sm text-[8px] font-mono font-bold tracking-wider text-amber-200 border border-amber-400/80 bg-amber-950/70">
                    7º SELO SUPREMO
                  </span>
                </div>
                <div className="text-amber-200/90 text-[9px] sm:text-[10px] font-dialogue truncate">
                  Cruzou os 42 km da Costa Tropical e conquistou o Pergaminho da Resistência!
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* 6. PRIMARY FREE ROAM / CEREMONY & RESTART ACTIONS */}
        <motion.div
          initial={{ y: 15, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.45, duration: 0.4 }}
          className="flex flex-col items-center gap-2.5 mt-1 sm:mt-2 w-full"
        >
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {onContinueExploring && (
              <button
                onClick={onContinueExploring}
                className="game-btn-gold px-6 sm:px-9 py-3.5 text-stone-950 font-display text-xs sm:text-sm md:text-base rounded-2xl cursor-pointer shadow-[0_12px_36px_rgba(245,158,11,0.5)] inline-flex items-center justify-center gap-2 tracking-wider sacred-glow active:scale-98 transition-transform"
              >
                <SacredScrollIcon size={18} className="shrink-0" />
                <span>SANTUÁRIO & EXPLORAÇÃO LIVRE</span>
                <span className="game-keycap text-[9px] px-1.5 py-0.5 ml-1">ESPAÇO</span>
              </button>
            )}

            <button
              onClick={onRestart}
              className={`${
                onContinueExploring
                  ? 'px-5 sm:px-7 py-3.5 bg-stone-900/95 hover:bg-stone-800 text-amber-200 border-2 border-amber-500/80 font-display text-xs sm:text-sm rounded-2xl'
                  : 'game-btn-gold px-8 sm:px-12 py-3.5 text-stone-950 font-display text-xs sm:text-sm md:text-base rounded-2xl shadow-[0_12px_36px_rgba(245,158,11,0.5)] sacred-glow'
              } cursor-pointer inline-flex items-center justify-center gap-2 tracking-wider active:scale-98 transition-transform`}
            >
              <RestartGongIcon size={17} className="shrink-0" />
              <span>{onContinueExploring ? 'VOLTAR AO MENU' : 'JOGAR UMA NOVA AVENTURA'}</span>
              {!onContinueExploring && (
                <span className="game-keycap text-[9px] px-1.5 py-0.5 ml-1">ESPAÇO</span>
              )}
            </button>
          </div>

          <div className="text-[9.5px] sm:text-[10.5px] text-amber-200/70 font-dialogue font-medium">
            Gato Fração • Edição Oficial dos Campeões da Ilha
          </div>
        </motion.div>

      </div>
    </div>
  );
};
