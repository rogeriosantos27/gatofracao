/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion } from 'motion/react';
import {
  SportScrollIcon,
  TargetBullseyeIcon,
  SacredFlameIcon,
  LightningSpeedIcon,
} from './GameIcons';
import { BiomeType } from '../types';

interface SportVisualProps {
  biome: BiomeType;
  feedback: 'correct' | 'wrong' | null;
  bossHp: number;
}

export const SportVisual: React.FC<SportVisualProps> = ({ biome, feedback, bossHp }) => {
  const playerProgress = Math.max(0, Math.min(100, 100 - bossHp));

  // --- BESPOKE ARTISTIC CHARACTER AVATARS (No generic emojis, pure illustrated video game art) ---

  // 1. Lucky the Calico Cat Avatar (Animated with dynamic accessories)
  const renderLuckyAvatar = (sportGear?: React.ReactNode) => (
    <div className="relative flex flex-col items-center">
      <div className="w-10 h-10 sm:w-12 sm:h-12 relative flex items-center justify-center filter drop-shadow-[0_4px_6px_rgba(0,0,0,0.5)]">
        <svg viewBox="0 0 48 48" className="w-full h-full overflow-visible">
          {/* Ears */}
          {/* Left Ear (Obsidian Black Calico) */}
          <polygon points="12,18 7,5 21,12" fill="#1e293b" />
          <polygon points="13,16 9,8 19,13" fill="#f472b6" />
          {/* Right Ear (Ginger Orange Calico) */}
          <polygon points="36,18 41,5 27,12" fill="#ea580c" />
          <polygon points="35,16 39,8 29,13" fill="#f472b6" />

          {/* Cat Head Base (Pure White) */}
          <ellipse cx="24" cy="27" rx="17" ry="14" fill="#ffffff" stroke="#78350f" strokeWidth="1.2" />

          {/* Calico Spot: Orange Right Cheek */}
          <path d="M 32,15 Q 41,20 40,30 Q 34,31 30,24 Z" fill="#ea580c" />
          {/* Calico Spot: Dark Left Brow */}
          <path d="M 8,24 Q 10,16 18,17 Q 15,22 9,26 Z" fill="#1e293b" />

          {/* Red Hachimaki Athlete Headband with gold crest */}
          <rect x="7" y="16" width="34" height="6" rx="2" fill="#dc2626" stroke="#991b1b" strokeWidth="1" />
          <circle cx="24" cy="19" r="2.2" fill="#facc15" />

          {/* Fluttering headband ties on the left */}
          <path d="M 7,18 Q 1,14 0,10 Q 5,16 7,20 Z" fill="#dc2626" />
          <path d="M 7,20 Q 3,24 1,28 Q 6,24 8,22 Z" fill="#b91c1c" />

          {/* Expressive Eyes & Feline Expression based on Feedback State */}
          {feedback === 'wrong' ? (
            <>
              {/* Attentive & Inquisitive Concentrated Brows */}
              <path d="M 14,22 Q 18,24.5 21,23.5" stroke="#78350f" strokeWidth="1.3" strokeLinecap="round" fill="none" />
              <path d="M 34,22 Q 30,24.5 27,23.5" stroke="#78350f" strokeWidth="1.3" strokeLinecap="round" fill="none" />

              {/* Wide Observant Curious Anime Eyes (Attentive study of the puzzle) */}
              <circle cx="18" cy="28" r="4.2" fill="#065f46" />
              <circle cx="18" cy="28" r="3.2" fill="#047857" />
              <circle cx="16.8" cy="26.4" r="1.6" fill="#ffffff" />
              <circle cx="19.2" cy="29.2" r="0.8" fill="#a7f3d0" />

              <circle cx="30" cy="28" r="4.2" fill="#065f46" />
              <circle cx="30" cy="28" r="3.2" fill="#047857" />
              <circle cx="28.8" cy="26.4" r="1.6" fill="#ffffff" />
              <circle cx="31.2" cy="29.2" r="0.8" fill="#a7f3d0" />

              {/* Pink Button Nose */}
              <polygon points="23,32 25,32 24,33.5" fill="#f43f5e" />

              {/* Resolute, Encouraging Feline Mouth Curve ("Vou tentar de novo com atenção!") */}
              <path d="M 24,33.5 Q 21.5,35 19.5,34.5 M 24,33.5 Q 26.5,35 28.5,34.5" stroke="#78350f" strokeWidth="1.3" fill="none" />

              {/* Small golden inspiration / focus spark near headband */}
              <circle cx="37" cy="13" r="2" fill="#facc15" />
              <circle cx="37" cy="13" r="1" fill="#ffffff" />
            </>
          ) : feedback === 'correct' ? (
            <>
              {/* Joyful Happy Anime Closed Eyes: ^ ^ */}
              <path d="M 14,28 Q 18,22 22,28" stroke="#047857" strokeWidth="2.4" strokeLinecap="round" fill="none" />
              <path d="M 26,28 Q 30,22 34,28" stroke="#047857" strokeWidth="2.4" strokeLinecap="round" fill="none" />
              
              {/* Rosy Cheeks */}
              <ellipse cx="13" cy="31" rx="2.5" ry="1.5" fill="#f472b6" opacity="0.65" />
              <ellipse cx="35" cy="31" rx="2.5" ry="1.5" fill="#f472b6" opacity="0.65" />

              {/* Pink Button Nose and Cheerful Smile */}
              <polygon points="23,32 25,32 24,33.5" fill="#f43f5e" />
              <path d="M 24,33.5 Q 21,36 19,35 M 24,33.5 Q 27,36 29,35" stroke="#78350f" strokeWidth="1.2" fill="none" />
            </>
          ) : (
            <>
              {/* Confident Classic Anime Eyes */}
              <ellipse cx="18" cy="28" rx="3.5" ry="4.2" fill="#047857" />
              <circle cx="17.2" cy="26.8" r="1.4" fill="#ffffff" />
              <ellipse cx="30" cy="28" rx="3.5" ry="4.2" fill="#047857" />
              <circle cx="29.2" cy="26.8" r="1.4" fill="#ffffff" />

              {/* Pink Button Nose and Whiskers */}
              <polygon points="23,32 25,32 24,33.5" fill="#f43f5e" />
              <path d="M 24,33.5 Q 22,35.5 20,35 M 24,33.5 Q 26,35.5 28,35" stroke="#78350f" strokeWidth="1" fill="none" />
            </>
          )}
          {/* Whisker lines */}
          <line x1="12" y1="32" x2="6" y2="30" stroke="#94a3b8" strokeWidth="1" />
          <line x1="12" y1="34" x2="6" y2="35" stroke="#94a3b8" strokeWidth="1" />
          <line x1="36" y1="32" x2="42" y2="30" stroke="#94a3b8" strokeWidth="1" />
          <line x1="36" y1="34" x2="42" y2="35" stroke="#94a3b8" strokeWidth="1" />
        </svg>
      </div>
      {/* Ground contact shadow */}
      <div className="w-8 h-1.5 rounded-[100%] bg-black/45 blur-[0.5px] -mt-0.5" />
      {sportGear}
      <span className="text-[8px] sm:text-[9px] font-display text-amber-200 tracking-wider mt-0.5 drop-shadow">
        {feedback === 'wrong' ? 'LUCKY • ATENTO' : feedback === 'correct' ? 'LUCKY • PONTO!' : 'LUCKY'}
      </span>
    </div>
  );

  // 2. Tengu Avatar (Ping Pong Master)
  const renderTenguAvatar = () => (
    <div className="relative flex flex-col items-center">
      <div className="w-10 h-10 sm:w-12 sm:h-12 relative flex items-center justify-center filter drop-shadow-[0_4px_6px_rgba(0,0,0,0.5)]">
        <svg viewBox="0 0 48 48" className="w-full h-full overflow-visible">
          {/* Head Base */}
          <circle cx="24" cy="26" r="16" fill="#b91c1c" stroke="#7f1d1d" strokeWidth="1.2" />
          {/* Black Tokin box cap on crown */}
          <polygon points="20,8 28,8 26,14 22,14" fill="#0f172a" />
          <circle cx="24" cy="11" r="1.5" fill="#f59e0b" />
          {/* Fierce Feathered White Eyebrows */}
          <path d="M 12,20 Q 18,17 21,21" stroke="#f8fafc" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          <path d="M 36,20 Q 30,17 27,21" stroke="#f8fafc" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          {/* Piercing Golden Eyes */}
          <circle cx="18" cy="24" r="3.2" fill="#facc15" />
          <circle cx="18" cy="24" r="1.6" fill="#020617" />
          <circle cx="30" cy="24" r="3.2" fill="#facc15" />
          <circle cx="30" cy="24" r="1.6" fill="#020617" />
          {/* Famous Long Tengu Nose with highlight */}
          <polygon points="22,25 26,25 24,37" fill="#dc2626" />
          <rect x="22" y="25" width="4" height="11" rx="2" fill="#e11d48" stroke="#991b1b" strokeWidth="1" />
          <line x1="23" y1="26" x2="23" y2="34" stroke="#fda4af" strokeWidth="1" strokeLinecap="round" />
          {/* Mustache / Beard */}
          <path d="M 17,37 Q 24,42 31,37" stroke="#f8fafc" strokeWidth="2" fill="none" strokeLinecap="round" />
        </svg>
      </div>
      {/* Ground contact shadow */}
      <div className="w-8 h-1.5 rounded-[100%] bg-black/45 blur-[0.5px] -mt-0.5" />
      <div className="flex items-center gap-1 mt-0.5">
        <div className="w-4 h-3.5 bg-rose-600 rounded-full border border-white flex items-center justify-center shadow-xs">
          <div className="w-1 h-1 bg-amber-400 rounded-full" />
        </div>
        <span className="text-[8px] sm:text-[9px] font-display text-rose-300 tracking-wider">TENGU</span>
      </div>
    </div>
  );

  // 3. Fukuro Avatar (Owl Climbing Master)
  const renderFukuroAvatar = () => (
    <div className="relative flex flex-col items-center">
      <div className="w-10 h-10 sm:w-12 sm:h-12 relative flex items-center justify-center filter drop-shadow-[0_4px_6px_rgba(0,0,0,0.5)]">
        <svg viewBox="0 0 48 48" className="w-full h-full overflow-visible">
          {/* Body & Ear Tufts */}
          <polygon points="12,14 16,6 20,13" fill="#0369a1" />
          <polygon points="36,14 32,6 28,13" fill="#0369a1" />
          <circle cx="24" cy="26" r="16" fill="#0284c7" stroke="#0369a1" strokeWidth="1.2" />
          {/* White Chest Feathers */}
          <ellipse cx="24" cy="32" rx="9" ry="8" fill="#f8fafc" />
          {/* Climbing Snow Goggles Frame */}
          <rect x="9" y="19" width="30" height="12" rx="6" fill="#0f172a" stroke="#f59e0b" strokeWidth="1.5" />
          {/* Reflective Lenses */}
          <circle cx="17" cy="25" r="5" fill="#38bdf8" />
          <line x1="14" y1="22" x2="20" y2="28" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" />
          <circle cx="31" cy="25" r="5" fill="#38bdf8" />
          <line x1="28" y1="22" x2="34" y2="28" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" />
          {/* Golden Beak */}
          <polygon points="22,30 26,30 24,36" fill="#f59e0b" stroke="#b45309" strokeWidth="0.8" />
        </svg>
      </div>
      {/* Ground contact shadow */}
      <div className="w-8 h-1.5 rounded-[100%] bg-black/45 blur-[0.5px] -mt-0.5" />
      <div className="flex items-center gap-1 mt-0.5">
        <SportScrollIcon biome="NEVE" size={11} className="text-sky-300 shrink-0" />
        <span className="text-[8px] sm:text-[9px] font-display text-sky-300 tracking-wider">FUKURO</span>
      </div>
    </div>
  );

  // 4. Yoichi Avatar (Kitsune Fox Archer)
  const renderYoichiAvatar = () => (
    <div className="relative flex flex-col items-center">
      <div className="w-10 h-10 sm:w-12 sm:h-12 relative flex items-center justify-center filter drop-shadow-[0_4px_6px_rgba(0,0,0,0.5)]">
        <svg viewBox="0 0 48 48" className="w-full h-full overflow-visible">
          {/* Kitsune Ears */}
          <polygon points="12,18 8,4 20,12" fill="#ea580c" />
          <polygon points="13,16 10,7 18,13" fill="#ffffff" />
          <polygon points="36,18 40,4 28,12" fill="#ea580c" />
          <polygon points="35,16 38,7 30,13" fill="#ffffff" />
          {/* Fox Head Base */}
          <polygon points="10,24 24,39 38,24 35,16 13,16" fill="#ea580c" stroke="#9a3412" strokeWidth="1.2" />
          {/* White Kitsune Cheeks */}
          <polygon points="10,24 24,39 18,24" fill="#ffffff" />
          <polygon points="38,24 24,39 30,24" fill="#ffffff" />
          {/* Shinto Headband with Feather */}
          <rect x="11" y="16" width="26" height="4" fill="#0f766e" />
          {/* Sharp Slanted Archer Eyes */}
          <polygon points="14,22 21,24 17,26" fill="#042f2e" />
          <polygon points="34,22 27,24 31,26" fill="#042f2e" />
          <circle cx="18" cy="24" r="1.2" fill="#2dd4bf" />
          <circle cx="30" cy="24" r="1.2" fill="#2dd4bf" />
          {/* Fox Nose */}
          <circle cx="24" cy="38" r="1.8" fill="#1c1917" />
        </svg>
      </div>
      {/* Ground contact shadow */}
      <div className="w-8 h-1.5 rounded-[100%] bg-black/45 blur-[0.5px] -mt-0.5" />
      <div className="flex items-center gap-1 mt-0.5">
        <svg viewBox="0 0 16 16" className="w-2.5 h-2.5 text-teal-300 fill-current">
          <circle cx="8" cy="8" r="7" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="8" cy="8" r="4" fill="none" stroke="currentColor" strokeWidth="1.2" />
          <circle cx="8" cy="8" r="1.5" fill="currentColor" />
        </svg>
        <span className="text-[8px] sm:text-[9px] font-display text-teal-300 tracking-wider">YOICHI</span>
      </div>
    </div>
  );

  // 5. Otohime Avatar (Ocean Queen of Swimming)
  const renderOtohimeAvatar = () => (
    <div className="relative flex flex-col items-center">
      <div className="w-10 h-10 sm:w-12 sm:h-12 relative flex items-center justify-center filter drop-shadow-[0_4px_6px_rgba(0,0,0,0.5)]">
        <svg viewBox="0 0 48 48" className="w-full h-full overflow-visible">
          {/* Flowing Teal Mermaid Hair */}
          <ellipse cx="24" cy="25" rx="17" ry="16" fill="#0d9488" />
          <path d="M 8,24 Q 6,38 12,42 Q 10,32 12,24 Z" fill="#0f766e" />
          <path d="M 40,24 Q 42,38 36,42 Q 38,32 36,24 Z" fill="#0f766e" />
          {/* Delicate Porcelain Face */}
          <ellipse cx="24" cy="27" rx="12" ry="12" fill="#fef3c7" />
          {/* Golden Sea-Crown / Tiara */}
          <polygon points="14,14 18,8 24,12 30,8 34,14 24,16" fill="#facc15" stroke="#b45309" strokeWidth="0.8" />
          <circle cx="24" cy="11" r="1.5" fill="#38bdf8" />
          {/* Gentle Eyes */}
          <ellipse cx="19" cy="26" rx="2.5" ry="3" fill="#0e7490" />
          <circle cx="18.5" cy="25.2" r="1" fill="#ffffff" />
          <ellipse cx="29" cy="26" rx="2.5" ry="3" fill="#0e7490" />
          <circle cx="28.5" cy="25.2" r="1" fill="#ffffff" />
          {/* Soft Lips & Blush */}
          <ellipse cx="15" cy="30" rx="2.5" ry="1.2" fill="#fda4af" opacity="0.6" />
          <ellipse cx="33" cy="30" rx="2.5" ry="1.2" fill="#fda4af" opacity="0.6" />
          <path d="M 22,33 Q 24,35 26,33" stroke="#f43f5e" strokeWidth="1" fill="none" strokeLinecap="round" />
        </svg>
      </div>
      {/* Ground contact shadow */}
      <div className="w-8 h-1.5 rounded-[100%] bg-black/45 blur-[0.5px] -mt-0.5" />
      <div className="flex items-center gap-1 mt-0.5">
        <svg viewBox="0 0 16 16" className="w-2.5 h-2.5 text-cyan-300 fill-current">
          <path d="M 2,10 Q 5,6 8,10 Q 11,14 14,10 L 14,13 Q 11,17 8,13 Q 5,9 2,13 Z" />
        </svg>
        <span className="text-[8px] sm:text-[9px] font-display text-cyan-300 tracking-wider">OTOHIME</span>
      </div>
    </div>
  );

  // 6. Tanuki Avatar (Skate Champion Raccoon)
  const renderTanukiAvatar = () => (
    <div className="relative flex flex-col items-center">
      <div className="w-10 h-10 sm:w-12 sm:h-12 relative flex items-center justify-center filter drop-shadow-[0_4px_6px_rgba(0,0,0,0.5)]">
        <svg viewBox="0 0 48 48" className="w-full h-full overflow-visible">
          {/* Round Raccoon Ears */}
          <circle cx="13" cy="14" r="6" fill="#573a2e" stroke="#3c2415" strokeWidth="1" />
          <circle cx="13" cy="14" r="3.5" fill="#fde047" />
          <circle cx="35" cy="14" r="6" fill="#573a2e" stroke="#3c2415" strokeWidth="1" />
          <circle cx="35" cy="14" r="3.5" fill="#fde047" />
          {/* Tanuki Head Base */}
          <circle cx="24" cy="26" r="16" fill="#8d6e63" stroke="#5d4037" strokeWidth="1.2" />
          {/* Iconic Dark Bandit Eye Mask */}
          <ellipse cx="17" cy="25" rx="6" ry="4.5" fill="#2d1e18" transform="rotate(-10 17 25)" />
          <ellipse cx="31" cy="25" rx="6" ry="4.5" fill="#2d1e18" transform="rotate(10 31 25)" />
          {/* White Snout Base */}
          <ellipse cx="24" cy="32" rx="7" ry="5.5" fill="#fdfbf7" />
          {/* Cheeky Street Shades / Goggles on Forehead */}
          <rect x="11" y="14" width="26" height="5" rx="2" fill="#7c3aed" stroke="#c084fc" strokeWidth="1" />
          {/* Eyes */}
          <circle cx="17" cy="25" r="2.2" fill="#ffffff" />
          <circle cx="17" cy="25" r="1.2" fill="#000000" />
          <circle cx="31" cy="25" r="2.2" fill="#ffffff" />
          <circle cx="31" cy="25" r="1.2" fill="#000000" />
          {/* Snout & Smile */}
          <circle cx="24" cy="31" r="2" fill="#1c1917" />
          <path d="M 21,34 Q 24,37 27,34" stroke="#78350f" strokeWidth="1.2" fill="none" strokeLinecap="round" />
        </svg>
      </div>
      {/* Ground contact shadow */}
      <div className="w-8 h-1.5 rounded-[100%] bg-black/45 blur-[0.5px] -mt-0.5" />
      <div className="flex items-center gap-1 mt-0.5">
        <svg viewBox="0 0 16 16" className="w-2.5 h-2.5 text-purple-300 fill-current">
          <circle cx="4" cy="12" r="2" />
          <circle cx="12" cy="12" r="2" />
          <rect x="2" y="7" width="12" height="2" rx="1" />
        </svg>
        <span className="text-[8px] sm:text-[9px] font-display text-purple-300 tracking-wider">TANUKI</span>
      </div>
    </div>
  );

  // 7. Kijimuna Avatar (Desert Sprint Champion)
  const renderKijimunaAvatar = () => (
    <div className="relative flex flex-col items-center">
      <div className="w-10 h-10 sm:w-12 sm:h-12 relative flex items-center justify-center filter drop-shadow-[0_4px_6px_rgba(0,0,0,0.5)]">
        <svg viewBox="0 0 48 48" className="w-full h-full overflow-visible">
          {/* Flame-crested Spiky Feathers */}
          <path d="M 24,2 Q 22,12 16,14 Q 24,10 24,6 Q 25,12 32,14 Z" fill="#ef4444" />
          <polygon points="12,16 6,10 16,15" fill="#f59e0b" />
          <polygon points="36,16 42,10 32,15" fill="#f59e0b" />
          {/* Head Base */}
          <circle cx="24" cy="26" r="15" fill="#d97706" stroke="#92400e" strokeWidth="1.2" />
          {/* Yellow Athlete Sweatband */}
          <rect x="9" y="17" width="30" height="5" rx="2" fill="#facc15" stroke="#b45309" strokeWidth="1" />
          {/* Big Determined Running Eyes */}
          <circle cx="17" cy="25" r="4" fill="#ffffff" />
          <circle cx="18" cy="25" r="2.2" fill="#1e293b" />
          <circle cx="17.5" cy="24.2" r="1" fill="#ffffff" />
          <circle cx="31" cy="25" r="4" fill="#ffffff" />
          <circle cx="30" cy="25" r="2.2" fill="#1e293b" />
          <circle cx="30.5" cy="24.2" r="1" fill="#ffffff" />
          {/* Sharp Aerodynamic Beak */}
          <polygon points="21,29 27,29 24,37" fill="#fbbf24" stroke="#d97706" strokeWidth="1" />
        </svg>
      </div>
      {/* Ground contact shadow */}
      <div className="w-8 h-1.5 rounded-[100%] bg-black/45 blur-[0.5px] -mt-0.5" />
      <div className="flex items-center gap-1 mt-0.5">
        <svg viewBox="0 0 16 16" className="w-2.5 h-2.5 text-amber-300 fill-current">
          <polygon points="9,1 3,9 8,9 7,15 13,7 8,7" />
        </svg>
        <span className="text-[8px] sm:text-[9px] font-display text-amber-300 tracking-wider">KIJIMUNA</span>
      </div>
    </div>
  );

  // 8. Oni Supremo Avatar (Volcanic Rugby Champion)
  const renderOniAvatar = () => (
    <div className="relative flex flex-col items-center">
      <div className="w-11 h-11 sm:w-13 sm:h-13 relative flex items-center justify-center filter drop-shadow-[0_6px_10px_rgba(0,0,0,0.7)]">
        <svg viewBox="0 0 48 48" className="w-full h-full overflow-visible">
          {/* Ivory Horns with Gold Bands */}
          <path d="M 14,14 Q 10,2 6,4 Q 10,12 13,18 Z" fill="#fef3c7" stroke="#92400e" strokeWidth="1" />
          <line x1="9" y1="8" x2="11" y2="10" stroke="#f59e0b" strokeWidth="1.5" />
          <path d="M 34,14 Q 38,2 42,4 Q 38,12 35,18 Z" fill="#fef3c7" stroke="#92400e" strokeWidth="1" />
          <line x1="39" y1="8" x2="37" y2="10" stroke="#f59e0b" strokeWidth="1.5" />
          {/* Broad Rugged Ogre Jaw & Face */}
          <circle cx="24" cy="28" r="16" fill="#991b1b" stroke="#450a0a" strokeWidth="1.5" />
          {/* Spiky Dark Hair */}
          <polygon points="12,18 16,12 20,16 24,10 28,16 32,12 36,18" fill="#1c1917" />
          {/* Burning Yellow Demon Eyes with Orange Glow */}
          <circle cx="17" cy="26" r="3.5" fill="#facc15" />
          <circle cx="17" cy="26" r="1.8" fill="#dc2626" />
          <circle cx="31" cy="26" r="3.5" fill="#facc15" />
          <circle cx="31" cy="26" r="1.8" fill="#dc2626" />
          {/* Broad Nose */}
          <ellipse cx="24" cy="32" rx="3.5" ry="2" fill="#7f1d1d" />
          {/* Upturned Ivory Fangs */}
          <polygon points="16,39 19,39 17.5,33" fill="#ffffff" stroke="#78350f" strokeWidth="0.8" />
          <polygon points="32,39 29,39 30.5,33" fill="#ffffff" stroke="#78350f" strokeWidth="0.8" />
          <line x1="16" y1="39" x2="32" y2="39" stroke="#450a0a" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      </div>
      {/* Ground contact shadow */}
      <div className="w-8 h-1.5 rounded-[100%] bg-black/45 blur-[0.5px] -mt-0.5" />
      <div className="flex items-center gap-1 mt-0.5">
        <svg viewBox="0 0 16 16" className="w-2.5 h-2.5 text-orange-400 fill-current">
          <ellipse cx="8" cy="8" rx="6" ry="4" transform="rotate(-30 8 8)" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <line x1="4" y1="8" x2="12" y2="8" stroke="currentColor" strokeWidth="1" transform="rotate(-30 8 8)" />
        </svg>
        <span className="text-[8px] sm:text-[9px] font-display text-orange-400 tracking-wider">ONI SUPREMO</span>
      </div>
    </div>
  );

  // --- ARENA BACKDROPS & STAGED SPORTS ---

  const renderArena = () => {
    switch (biome) {
      case 'BAMBU': {
        // --- PING PONG (TENGU) ---
        return (
          <div className="relative w-full h-28 sm:h-32 bg-gradient-to-b from-emerald-950 via-emerald-900 to-emerald-950 rounded-xl border-2 border-emerald-500/80 overflow-hidden shadow-[inset_0_1.5px_0_rgba(255,255,255,0.22),0_10px_28px_rgba(0,0,0,0.85)] flex items-center justify-between px-6 sm:px-12 select-none">
            {/* Background tatami grid & ambient lighting */}
            <div className="absolute inset-0 bg-[linear-gradient(to_right,#064e3b_1px,transparent_1px),linear-gradient(to_bottom,#064e3b_1px,transparent_1px)] bg-[size:16px_16px] opacity-25" />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-emerald-400/15 via-transparent to-transparent pointer-events-none" />

            {/* Stadium Torii Banner */}
            <div className="absolute top-1 left-1/2 -translate-x-1/2 text-[8px] sm:text-[9.5px] text-emerald-300 font-display tracking-wider uppercase drop-shadow flex items-center gap-1.5">
              <span>ARENA DE BAMBU • RALI SAGRADO</span>
            </div>

            {/* Table Tennis Surface */}
            <div className="absolute inset-x-10 sm:inset-x-20 bottom-3 top-8 bg-gradient-to-b from-emerald-800 to-emerald-900 rounded border-2 border-white/80 shadow-inner flex items-center justify-center">
              <div className="absolute inset-x-0 top-1/2 h-0.5 bg-white/70" />
              {/* Ping Pong Net */}
              <div className="absolute top-0 bottom-0 left-1/2 w-2 -translate-x-1/2 bg-slate-900/90 border-x border-white/90 flex flex-col justify-between py-0.5">
                <div className="w-full h-0.5 bg-white" />
                <div className="w-full h-0.5 bg-white" />
                <div className="w-full h-0.5 bg-white" />
              </div>
            </div>

            {/* Player: Lucky with paddle */}
            <motion.div
              animate={
                feedback === 'correct'
                  ? { x: [0, 25, 0], scale: [1, 1.25, 1], rotate: [0, -12, 0] }
                  : feedback === 'wrong'
                  ? { x: [0, -12, 6, 0], rotate: [0, 15, -10, 0] }
                  : { y: [0, 4, -4, 0] }
              }
              transition={{ duration: feedback ? 0.5 : 2, repeat: feedback ? 0 : Infinity }}
              className="z-10"
            >
              {renderLuckyAvatar(
                <div className="flex items-center gap-1 -mt-1">
                  <div className="w-4 h-3.5 bg-rose-600 rounded-full border border-white shadow-md flex items-center justify-center">
                    <div className="w-1 h-1 bg-amber-400 rounded-full" />
                  </div>
                  <div className="w-1.5 h-2.5 bg-amber-800 rounded-xs" />
                </div>
              )}
            </motion.div>

            {/* Ball Motion */}
            <motion.div
              animate={
                feedback === 'correct'
                  ? { x: [0, 120, 240], y: [0, -35, 15], scale: [1, 1.4, 0.9] }
                  : feedback === 'wrong'
                  ? { x: [240, 120, -30], y: [0, -40, 25], scale: [1, 1.3, 0.8] }
                  : { x: [-15, 110, -15], y: [0, -18, 0] }
              }
              transition={{ duration: feedback ? 0.7 : 2.2, repeat: feedback ? 0 : Infinity }}
              className="absolute left-[30%] sm:left-[32%] w-3.5 h-3.5 sm:w-4 sm:h-4 bg-yellow-300 rounded-full border border-amber-700 shadow-md z-20 flex items-center justify-center"
            >
              <div className="w-1 h-1 bg-white rounded-full -mt-1 -ml-1 opacity-80" />
            </motion.div>

            {/* Opponent: Tengu Champion */}
            <motion.div
              animate={
                feedback === 'wrong'
                  ? { x: [0, -20, 0], scale: [1, 1.2, 1] }
                  : feedback === 'correct'
                  ? { rotate: [0, 20, -15, 0], opacity: [1, 0.7, 1] }
                  : { y: [0, -4, 4, 0] }
              }
              transition={{ duration: feedback ? 0.5 : 2, repeat: feedback ? 0 : Infinity }}
              className="z-10"
            >
              {renderTenguAvatar()}
            </motion.div>
          </div>
        );
      }

      case 'NEVE': {
        // --- ESCALADA (FUKURO) ---
        return (
          <div className="relative w-full h-28 sm:h-32 bg-gradient-to-b from-sky-950 via-slate-900 to-sky-950 rounded-xl border-2 border-blue-400/80 overflow-hidden shadow-[inset_0_1.5px_0_rgba(255,255,255,0.22),0_10px_28px_rgba(0,0,0,0.85)] flex items-end justify-between px-6 sm:px-12 pb-2 select-none">
            {/* Ice Cliff Face & Crevices with cool blue ambient light */}
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-blue-400/20 via-transparent to-transparent pointer-events-none" />

            {/* Snow climbing holds */}
            <div className="absolute inset-0 flex flex-wrap justify-around items-center px-10 py-3 opacity-60">
              <div className="w-3 h-2 bg-rose-500 rounded-sm shadow-sm" />
              <div className="w-3.5 h-2 bg-amber-400 rounded-sm shadow-sm" />
              <div className="w-2.5 h-2 bg-emerald-400 rounded-sm shadow-sm" />
              <div className="w-3 h-2.5 bg-blue-400 rounded-sm shadow-sm" />
              <div className="w-4 h-2 bg-purple-400 rounded-sm shadow-sm" />
            </div>

            {/* Title / Altitude label */}
            <div className="absolute top-1 left-1/2 -translate-x-1/2 text-[8px] sm:text-[9.5px] text-sky-200 font-display tracking-wider uppercase drop-shadow flex items-center gap-1.5">
              <SportScrollIcon biome="NEVE" size={12} className="text-sky-300" />
              <span>PICO DO VENTO GELADO • ALTITUDE: {playerProgress}%</span>
            </div>

            {/* Altitude Gauge Bar */}
            <div className="absolute left-2.5 top-3 bottom-3 w-2.5 bg-slate-950 border border-sky-500/80 rounded-full overflow-hidden p-0.5 flex flex-col justify-end">
              <div
                className="w-full bg-gradient-to-t from-sky-500 to-emerald-400 rounded-full transition-all duration-500"
                style={{ height: `${playerProgress}%` }}
              />
            </div>

            {/* Lucky Climber */}
            <motion.div
              animate={{ y: -playerProgress * 0.52 }}
              transition={{ type: 'spring', stiffness: 70 }}
              className="z-10 ml-8 relative"
            >
              {/* Climbing rope */}
              <div className="w-0.5 h-36 bg-amber-400/90 absolute -top-36 left-1/2 -translate-x-1/2 -z-10 border-l border-amber-600/50" />
              {renderLuckyAvatar(
                <div className="w-3 h-2.5 bg-rose-600 rounded-full border border-white -mt-1 shadow-xs" title="Saco de Magnésio" />
              )}
            </motion.div>

            {/* Fukuro Master at Peak */}
            <div className="z-10 mr-4">
              <motion.div
                animate={
                  feedback === 'correct'
                    ? { rotate: [0, 15, -15, 0], scale: [1, 0.9, 1] }
                    : { y: [0, -4, 4, 0] }
                }
                transition={{ duration: 2, repeat: Infinity }}
              >
                {renderFukuroAvatar()}
              </motion.div>
            </div>
          </div>
        );
      }

      case 'LAGO_LOTUS': {
        // --- ARQUEARIA (YOICHI) ---
        return (
          <div className="relative w-full h-28 sm:h-32 bg-gradient-to-b from-teal-950 via-teal-900 to-teal-950 rounded-xl border-2 border-teal-400/80 overflow-hidden shadow-[inset_0_1.5px_0_rgba(255,255,255,0.22),0_10px_28px_rgba(0,0,0,0.85)] flex items-center justify-between px-6 sm:px-12 select-none">
            {/* Water ripples and ambient pond glow */}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-teal-400/20 via-transparent to-transparent pointer-events-none" />
            <div className="absolute bottom-2 left-1/3 w-3.5 h-2 rounded-full bg-teal-800/60 border border-teal-500/50" />
            <div className="absolute top-3 left-1/2 w-4 h-2.5 rounded-full bg-emerald-800/50 border border-emerald-400/40" />

            <div className="absolute top-1 left-1/2 -translate-x-1/2 text-[8px] sm:text-[9.5px] text-teal-200 font-display tracking-wider uppercase drop-shadow flex items-center gap-1.5">
              <TargetBullseyeIcon size={12} className="text-teal-300" />
              <span>LAGO DE LÓTUS • TIRO AO ALVO ZEN</span>
            </div>

            {/* Lucky with Bow */}
            <motion.div
              animate={
                feedback === 'correct'
                  ? { x: [0, -8, 4, 0] }
                  : { y: [0, 3, -3, 0] }
              }
              transition={{ duration: 1.5, repeat: Infinity }}
              className="z-10"
            >
              {renderLuckyAvatar(
                <div className="w-5 h-8 border-y-2 border-r-2 border-amber-700 rounded-r-full relative flex items-center justify-center -mt-1">
                  <div className="absolute left-0 top-0 bottom-0 w-[1px] bg-slate-300" />
                </div>
              )}
            </motion.div>

            {/* Flying Arrow */}
            <motion.div
              animate={
                feedback === 'correct'
                  ? { x: [0, 160, 220], y: [0, -4, 0], opacity: [1, 1, 0] }
                  : feedback === 'wrong'
                  ? { x: [0, 120, 150], y: [0, -35, 10], rotate: [0, -25, 45], opacity: [1, 1, 0] }
                  : { x: 0, y: 0, opacity: 0 }
              }
              transition={{ duration: 0.6 }}
              className="absolute left-[30%] sm:left-[35%] w-14 h-0.5 bg-amber-200 z-20 flex items-center justify-end"
            >
              <div className="w-2 h-2 bg-slate-400 rotate-45 transform -mr-1" />
              <div className="w-3 h-1.5 bg-rose-500 rounded-xs absolute left-0" />
            </motion.div>

            {/* Target and Yoichi */}
            <div className="z-10 flex items-center gap-3">
              {/* Kyudo Target */}
              <motion.div
                animate={
                  feedback === 'correct'
                    ? { scale: [1, 1.25, 1], rotate: [0, 6, -6, 0] }
                    : {}
                }
                className="w-13 h-13 sm:w-15 sm:h-15 rounded-full bg-slate-900 border-4 border-amber-800 p-1 shadow-2xl flex items-center justify-center relative"
              >
                <div className="w-full h-full rounded-full bg-white flex items-center justify-center">
                  <div className="w-9 h-9 rounded-full bg-slate-900 flex items-center justify-center">
                    <div className="w-6 h-6 rounded-full bg-blue-600 flex items-center justify-center">
                      <div className="w-3.5 h-3.5 rounded-full bg-rose-600 flex items-center justify-center">
                        <div className="w-1.5 h-1.5 rounded-full bg-yellow-400" />
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* Yoichi Avatar */}
              {renderYoichiAvatar()}
            </div>
          </div>
        );
      }

      case 'PALACIO_AGUA': {
        // --- NADO ARTÍSTICO (OTOHIME) ---
        return (
          <div className="relative w-full h-28 sm:h-32 bg-gradient-to-b from-blue-950 via-blue-900 to-indigo-950 rounded-xl border-2 border-cyan-400/80 overflow-hidden shadow-[inset_0_1.5px_0_rgba(255,255,255,0.22),0_10px_28px_rgba(0,0,0,0.85)] flex items-center justify-around px-6 sm:px-12 select-none">
            {/* Water light refraction waves */}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-cyan-400/20 via-transparent to-transparent animate-pulse pointer-events-none" />

            <div className="absolute inset-x-0 top-1/3 h-0.5 bg-cyan-400/40 border-t border-dashed" />
            <div className="absolute inset-x-0 top-2/3 h-0.5 bg-cyan-400/40 border-t border-dashed" />

            <div className="absolute top-1 left-1/2 -translate-x-1/2 text-[8px] sm:text-[9.5px] text-cyan-200 font-display tracking-wider uppercase drop-shadow flex items-center gap-1.5">
              <SportScrollIcon biome="PALACIO_AGUA" size={13} className="text-cyan-300" />
              <span>PALÁCIO SUBMARINO • NADO SINCRONIZADO</span>
            </div>

            {/* Lucky in Synchronized Dance */}
            <motion.div
              animate={
                feedback === 'correct'
                  ? { rotate: [0, 360], scale: [1, 1.25, 1] }
                  : feedback === 'wrong'
                  ? { y: [0, 15, -15, 0] }
                  : { y: [0, 4, -4, 0] }
              }
              transition={{ duration: feedback === 'correct' ? 0.8 : 1.8, repeat: feedback ? 0 : Infinity }}
              className="z-10"
            >
              {renderLuckyAvatar(
                <div className="w-4 h-2 bg-cyan-400 rounded-full border border-white -mt-1 shadow-xs" title="Óculos de Natação" />
              )}
            </motion.div>

            {/* Sync Wave Ripple */}
            <div className="w-12 h-12 rounded-full border-2 border-cyan-300/40 animate-ping opacity-30 pointer-events-none" />

            {/* Princess Otohime */}
            <motion.div
              animate={
                feedback === 'wrong'
                  ? { rotate: [0, 360] }
                  : { y: [0, -4, 4, 0] }
              }
              transition={{ duration: 1.8, repeat: Infinity }}
              className="z-10"
            >
              {renderOtohimeAvatar()}
            </motion.div>
          </div>
        );
      }

      case 'CIDADE_SKATE': {
        // --- SKATEBOARD (TANUKI) ---
        return (
          <div className="relative w-full h-28 sm:h-32 bg-gradient-to-b from-purple-950 via-violet-900 to-slate-950 rounded-xl border-2 border-purple-400/80 overflow-hidden shadow-[inset_0_1.5px_0_rgba(255,255,255,0.22),0_10px_28px_rgba(0,0,0,0.85)] flex items-end justify-between px-6 sm:px-12 pb-2 select-none">
            {/* Halfpipe curve background */}
            <div className="absolute inset-x-0 bottom-0 h-8 bg-purple-900/40 rounded-t-3xl border-t border-purple-400/50" />
            <div className="absolute top-2 right-6 w-3 h-4 bg-red-700/70 rounded-xs border border-amber-400/60 shadow-xs" />
            <div className="absolute top-2 left-6 w-3 h-4 bg-red-700/70 rounded-xs border border-amber-400/60 shadow-xs" />

            <div className="absolute top-1 left-1/2 -translate-x-1/2 text-[8px] sm:text-[9.5px] text-purple-200 font-display tracking-wider uppercase drop-shadow flex items-center gap-1.5">
              <SportScrollIcon biome="CIDADE_SKATE" size={13} className="text-purple-300" />
              <span>CIDADE DO SKATE • GIROS DE 360°</span>
            </div>

            {/* Lucky doing Skate Tricks */}
            <motion.div
              animate={
                feedback === 'correct'
                  ? { y: [0, -45, 0], rotate: [0, 360, 0], scale: [1, 1.35, 1] }
                  : feedback === 'wrong'
                  ? { x: [0, -15, 0], rotate: [0, -30, 0] }
                  : { y: [0, -6, 0] }
              }
              transition={{ duration: feedback ? 0.8 : 1.2, repeat: feedback ? 0 : Infinity }}
              className="z-10"
            >
              {renderLuckyAvatar(
                <div className="w-8 h-2 bg-gradient-to-r from-amber-400 to-rose-500 rounded-full border border-black relative flex justify-between px-1 -mt-0.5 shadow-md">
                  <div className="w-1.5 h-1.5 bg-slate-200 rounded-full border border-slate-700" />
                  <div className="w-1.5 h-1.5 bg-slate-200 rounded-full border border-slate-700" />
                </div>
              )}
            </motion.div>

            {/* Angle rotation gauge compass in the center */}
            <div className="flex flex-col items-center z-10 opacity-80 mb-2">
              <div className="w-8 h-8 rounded-full border-2 border-dashed border-amber-400/70 flex items-center justify-center">
                <span className="text-[7.5px] text-amber-300 font-bold font-mono">360°</span>
              </div>
            </div>

            {/* Tanuki Master */}
            <motion.div
              animate={{ y: [0, -4, 0] }}
              transition={{ duration: 1.5, repeat: Infinity }}
              className="z-10"
            >
              {renderTanukiAvatar()}
            </motion.div>
          </div>
        );
      }

      case 'DESERTO': {
        // --- MARATONA (KIJIMUNA) ---
        return (
          <div className="relative w-full h-28 sm:h-32 bg-gradient-to-b from-amber-950 via-yellow-950 to-orange-950 rounded-xl border-2 border-amber-500/80 overflow-hidden shadow-[inset_0_1.5px_0_rgba(255,255,255,0.22),0_10px_28px_rgba(0,0,0,0.85)] flex items-center justify-between px-6 sm:px-12 select-none">
            {/* Running track lanes and radiant sun glow */}
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-amber-600/20 via-transparent to-transparent pointer-events-none" />
            <div className="absolute inset-x-0 h-10 border-y border-dashed border-amber-500/40" />

            <div className="absolute top-1 left-1/2 -translate-x-1/2 text-[8px] sm:text-[9.5px] text-amber-200 font-display tracking-wider uppercase drop-shadow flex items-center gap-1.5">
              <LightningSpeedIcon size={12} className="text-amber-300" />
              <span>DESERTO DO OÁSIS • MARATONA DE AREIA</span>
            </div>

            {/* Lucky Runner */}
            <motion.div
              animate={
                feedback === 'correct'
                  ? { x: [0, 80, 0], scale: [1, 1.2, 1] }
                  : feedback === 'wrong'
                  ? { x: [0, -20, 0], opacity: [1, 0.6, 1] }
                  : { x: [0, 10, -5, 0] }
              }
              transition={{ duration: feedback ? 0.7 : 1.4, repeat: feedback ? 0 : Infinity }}
              className="z-10"
            >
              {renderLuckyAvatar(
                <div className="flex gap-1 -mt-0.5">
                  <div className="w-2.5 h-1.5 bg-rose-600 rounded-xs" />
                  <div className="w-2.5 h-1.5 bg-rose-600 rounded-xs" />
                </div>
              )}
            </motion.div>

            {/* Distance Milestone */}
            <div className="z-10 flex flex-col items-center opacity-70">
              <LightningSpeedIcon size={14} className="text-amber-400 shrink-0" />
              <span className="text-[7.5px] text-amber-300 font-mono font-bold">KM 42</span>
            </div>

            {/* Kijimuna Champion Runner */}
            <motion.div
              animate={
                feedback === 'wrong'
                  ? { x: [0, 60, 0] }
                  : { x: [0, -10, 5, 0] }
              }
              transition={{ duration: 1.4, repeat: Infinity }}
              className="z-10"
            >
              {renderKijimunaAvatar()}
            </motion.div>
          </div>
        );
      }

      case 'LAVA': {
        // --- RUGBY (ONI SUPREMO) ---
        return (
          <div className="relative w-full h-28 sm:h-32 bg-gradient-to-b from-red-950 via-orange-950 to-slate-950 rounded-xl border-2 border-rose-500/80 overflow-hidden shadow-[inset_0_1.5px_0_rgba(255,255,255,0.22),0_10px_28px_rgba(0,0,0,0.85)] flex items-center justify-between px-6 sm:px-12 select-none">
            {/* Boiling Magma fissures and glowing sparks */}
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom,_var(--tw-gradient-stops))] from-red-600/30 via-transparent to-transparent pointer-events-none" />
            <div className="absolute bottom-1 inset-x-4 h-1 bg-gradient-to-r from-orange-500 via-yellow-400 to-rose-600 rounded-full animate-pulse opacity-80" />

            <div className="absolute top-1 left-1/2 -translate-x-1/2 text-[8px] sm:text-[9.5px] text-rose-200 font-display tracking-wider uppercase drop-shadow flex items-center gap-1.5">
              <SacredFlameIcon size={12} className="text-rose-400" />
              <span>RUGBY VULCÂNICO • DESAFIO DO ONI SUPREMO</span>
            </div>

            {/* Lucky with Rugby Ball */}
            <motion.div
              animate={
                feedback === 'correct'
                  ? { x: [0, 110, 0], scale: [1, 1.25, 1] }
                  : feedback === 'wrong'
                  ? { rotate: [0, -20, 20, 0], x: [0, -15, 0] }
                  : { x: [0, 4, -4, 0] }
              }
              transition={{ duration: feedback ? 0.7 : 1.5, repeat: feedback ? 0 : Infinity }}
              className="z-10"
            >
              {renderLuckyAvatar(
                <div className="w-5 h-3.5 bg-amber-700 rounded-full border border-yellow-300 flex items-center justify-center shadow-lg -mt-1">
                  <div className="w-3 h-0.5 bg-white" />
                </div>
              )}
            </motion.div>

            {/* Volcanic Goalposts */}
            <div className="z-10 flex flex-col items-center opacity-60">
              <div className="flex justify-between w-8 h-8 border-b-2 border-x-2 border-orange-500/80" />
            </div>

            {/* Oni Supremo Avatar */}
            <motion.div
              animate={
                feedback === 'correct'
                  ? { scale: [1, 0.8, 1], opacity: [1, 0.5, 1] }
                  : { scale: [1, 1.08, 1] }
              }
              transition={{ duration: 1.5, repeat: Infinity }}
              className="z-10"
            >
              {renderOniAvatar()}
            </motion.div>
          </div>
        );
      }

      default:
        return null;
    }
  };

  return (
    <div 
      className={`w-full mb-3 z-20 rounded-xl transition-all duration-300 ${
        feedback === 'correct'
          ? 'ring-2 ring-emerald-400/80 shadow-[0_0_24px_rgba(16,185,129,0.28)]'
          : feedback === 'wrong'
          ? 'ring-2 ring-amber-500/70 shadow-[0_0_20px_rgba(217,119,6,0.22)]'
          : 'ring-0 shadow-none'
      }`}
    >
      {renderArena()}
    </div>
  );
};
