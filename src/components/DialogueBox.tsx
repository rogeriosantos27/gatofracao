/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { Som } from '../sound';
import { NPC } from '../types';
import { FractionMathText } from './FractionMathText';
import {
  TrophyChaliceIcon,
  PlayArrowIcon,
  GoldenSparkleIcon,
  ToriiArrowEastIcon,
  CloseCrossIcon,
} from './GameIcons';

interface DialogueBoxProps {
  npc: NPC;
  onComplete: () => void;
  onClose: () => void;
}

export const DialogueBox: React.FC<DialogueBoxProps> = ({ npc, onComplete, onClose }) => {
  const [currentLineIdx, setCurrentLineIdx] = useState(0);
  const [displayedText, setDisplayedText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [speakingFrame, setSpeakingFrame] = useState(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const lines = npc.dialogue;
  const currentLine = lines[currentLineIdx] || '';

  // Typewriter effect & subtle speaking animation cadence
  useEffect(() => {
    let accumulated = '';
    setDisplayedText('');
    setIsTyping(true);
    const chars = Array.from(currentLine);
    let charIdx = 0;

    // Chime tone on new line
    Som.playTone(520, 'triangle', 0.04, 0.05);

    const timer = setInterval(() => {
      if (charIdx < chars.length) {
        accumulated += chars[charIdx] || '';
        setDisplayedText(accumulated);
        charIdx++;

        // Alternate speaking frame for expressive mouth/posture cadence
        if (charIdx % 3 === 0) {
          setSpeakingFrame((prev) => (prev + 1) % 4);
        }

        if (charIdx % 2 === 0) {
          const randFreq = 340 + Math.random() * 60;
          Som.playTone(randFreq, 'sine', 0.02, 0.02);
        }
      } else {
        setIsTyping(false);
        setSpeakingFrame(0);
        clearInterval(timer);
      }
    }, 20);

    timerRef.current = timer;

    return () => {
      clearInterval(timer);
    };
  }, [currentLineIdx, currentLine]);

  const handleAdvance = () => {
    Som.click();
    if (isTyping) {
      if (timerRef.current) clearInterval(timerRef.current);
      setDisplayedText(currentLine);
      setIsTyping(false);
      setSpeakingFrame(0);
    } else {
      if (currentLineIdx < lines.length - 1) {
        setCurrentLineIdx((prev) => prev + 1);
      } else {
        onComplete();
      }
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        handleAdvance();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isTyping, currentLineIdx]);

  // Character metadata for consistent world-building
  const getCharacterMeta = () => {
    switch (npc.mask) {
      case 'tengu':
        return {
          title: 'Mestre do Ping Pong',
          sub: 'Guardião dos Bambuzais Ágeis',
          accentColor: '#15803d',
          accentBorder: 'border-emerald-500/80',
          badgeText: 'MESTRE',
          badgeBg: 'bg-emerald-600 text-emerald-950',
          sealColor: 'border-emerald-600 text-emerald-400',
        };
      case 'fukuro':
        return {
          title: 'Mestre da Escalada',
          sub: 'Sábio das Montanhas Geladas',
          accentColor: '#0284c7',
          accentBorder: 'border-sky-400/80',
          badgeText: 'SÁBIO',
          badgeBg: 'bg-sky-500 text-sky-950',
          sealColor: 'border-sky-500 text-sky-300',
        };
      case 'raposa':
        return {
          title: 'Mestre da Arquearia',
          sub: 'Arqueiro Místico do Lago de Lótus',
          accentColor: '#0d9488',
          accentBorder: 'border-teal-400/80',
          badgeText: 'ARQUEIRO',
          badgeBg: 'bg-teal-500 text-teal-950',
          sealColor: 'border-teal-500 text-teal-300',
        };
      case 'peixe':
        return {
          title: 'Rainha do Nado',
          sub: 'Soberana do Palácio Submarino',
          accentColor: '#3b82f6',
          accentBorder: 'border-cyan-400/80',
          badgeText: 'RAINHA',
          badgeBg: 'bg-cyan-500 text-cyan-950',
          sealColor: 'border-cyan-500 text-cyan-300',
        };
      case 'tanuki':
        return {
          title: 'Mestre do Skate',
          sub: 'Acrobata da Cidade Moderna',
          accentColor: '#7c3aed',
          accentBorder: 'border-purple-400/80',
          badgeText: 'CAMPEÃO',
          badgeBg: 'bg-purple-500 text-purple-950',
          sealColor: 'border-purple-500 text-purple-300',
        };
      case 'passaro':
        return {
          title: 'Mestre da Corrida',
          sub: 'Velocista das Areias Escaldantes',
          accentColor: '#ca8a04',
          accentBorder: 'border-amber-400/80',
          badgeText: 'VELOCISTA',
          badgeBg: 'bg-amber-500 text-amber-950',
          sealColor: 'border-amber-500 text-amber-300',
        };
      case 'oni':
        return {
          title: 'Guardião da Lava',
          sub: 'Grande Campeão do Rugby Final',
          accentColor: '#b91c1c',
          accentBorder: 'border-rose-500/80',
          badgeText: 'SUPREMO',
          badgeBg: 'bg-rose-600 text-rose-950',
          sealColor: 'border-rose-600 text-rose-300',
        };
      default:
        return {
          title: 'Guia da Ilha',
          sub: 'Totem de Sabedoria Sagrada',
          accentColor: '#eab308',
          accentBorder: 'border-amber-400/80',
          badgeText: 'GUIA',
          badgeBg: 'bg-amber-400 text-amber-950',
          sealColor: 'border-amber-500 text-amber-300',
        };
    }
  };

  const meta = getCharacterMeta();

  // Expressive, hand-crafted vector portraits with subtle speaking variations, rich lighting and provincial crests
  const renderExpressivePortrait = () => {
    const mouthOpen = isTyping && (speakingFrame === 1 || speakingFrame === 2);

    // Decorative corner brackets for the portrait card
    const CornerAccents = () => (
      <>
        <div className="absolute top-1 left-1 w-2.5 h-2.5 border-t border-l border-amber-300/80 pointer-events-none z-10" />
        <div className="absolute top-1 right-1 w-2.5 h-2.5 border-t border-r border-amber-300/80 pointer-events-none z-10" />
        <div className="absolute bottom-1 left-1 w-2.5 h-2.5 border-b border-l border-amber-300/80 pointer-events-none z-10" />
        <div className="absolute bottom-1 right-1 w-2.5 h-2.5 border-b border-r border-amber-300/80 pointer-events-none z-10" />
      </>
    );

    switch (npc.mask) {
      case 'tengu':
        return (
          <div className="relative w-16 h-16 sm:w-20 sm:h-20 flex items-center justify-center bg-gradient-to-b from-stone-950 via-rose-950 to-stone-900 rounded-xl overflow-hidden border-2 border-amber-400/90 shadow-[inset_0_2px_10px_rgba(0,0,0,0.85)]">
            <CornerAccents />
            <svg viewBox="0 0 64 64" className="w-full h-full">
              <defs>
                <radialGradient id="tenguAura" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#ef4444" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#450a0a" stopOpacity="0" />
                </radialGradient>
                <linearGradient id="tenguFace" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#ef4444" />
                  <stop offset="70%" stopColor="#dc2626" />
                  <stop offset="100%" stopColor="#7f1d1d" />
                </linearGradient>
                <linearGradient id="tenguNose" x1="0%" y1="0%" x2="100%" y2="30%">
                  <stop offset="0%" stopColor="#dc2626" />
                  <stop offset="85%" stopColor="#991b1b" />
                  <stop offset="100%" stopColor="#78350f" />
                </linearGradient>
              </defs>

              {/* Background martial aura */}
              <circle cx="32" cy="34" r="28" fill="url(#tenguAura)" />

              {/* Tengu Crimson Face with directional light contour */}
              <circle cx="32" cy="34" r="20" fill="url(#tenguFace)" stroke="#450a0a" strokeWidth="1.2" />
              <path d="M 14,35 A 18,18 0 0,0 50,35 Q 32,54 14,35" fill="#991b1b" opacity="0.65" />

              {/* Black Tokin Headpiece with Gold Ring & Red Cords */}
              <polygon points="26,7 38,7 35,17 29,17" fill="#0f172a" stroke="#020617" strokeWidth="1" />
              <rect x="27.5" y="6.5" width="9" height="3" rx="1.5" fill="#334155" />
              <circle cx="32" cy="12" r="2.4" fill="#fbbf24" stroke="#78350f" strokeWidth="0.8" />
              <path d="M 32,14 Q 28,18 25,23" stroke="#f59e0b" strokeWidth="1.2" fill="none" />
              <path d="M 32,14 Q 36,18 39,23" stroke="#f59e0b" strokeWidth="1.2" fill="none" />

              {/* Fierce Feathered Eyebrows */}
              <path d="M 16,23 Q 25,17 29,25" stroke="#f8fafc" strokeWidth="3" strokeLinecap="round" fill="none" />
              <path d="M 48,23 Q 39,17 35,25" stroke="#f8fafc" strokeWidth="3" strokeLinecap="round" fill="none" />

              {/* Piercing Golden Eyes with Double Highlights */}
              <ellipse cx="24" cy="27.5" rx="3.6" ry="3.2" fill="#facc15" stroke="#78350f" strokeWidth="0.8" />
              <circle cx="24.2" cy="27.5" r="1.9" fill="#09090b" />
              <circle cx="25.2" cy="26.5" r="0.8" fill="#ffffff" />
              <circle cx="23.2" cy="28.5" r="0.4" fill="#fef08a" />

              <ellipse cx="40" cy="27.5" rx="3.6" ry="3.2" fill="#facc15" stroke="#78350f" strokeWidth="0.8" />
              <circle cx="39.8" cy="27.5" r="1.9" fill="#09090b" />
              <circle cx="40.8" cy="26.5" r="0.8" fill="#ffffff" />
              <circle cx="38.8" cy="28.5" r="0.4" fill="#fef08a" />

              {/* Sculpted Red Tengu Beak / Long Nose */}
              <path d="M 30,29 L 55,34 L 30,39 Z" fill="url(#tenguNose)" stroke="#450a0a" strokeWidth="0.8" />
              <line x1="31" y1="30.5" x2="53" y2="34" stroke="#f87171" strokeWidth="1.2" strokeLinecap="round" />
              {/* Golden Ferrule Band on Nose Tip */}
              <circle cx="54" cy="34" r="2.2" fill="#fbbf24" stroke="#78350f" strokeWidth="0.8" />

              {/* Flowing White Moustache and Beard */}
              <path d="M 20,40 Q 32,45 44,40 Q 32,53 20,40" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="0.8" />
              <path d="M 25,44 L 32,56 L 39,44 Z" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="0.6" />

              {/* Speaking Cadence / Articulated Mouth */}
              {mouthOpen ? (
                <ellipse cx="32" cy="43.5" rx="3.8" ry="2.4" fill="#450a0a" stroke="#7f1d1d" strokeWidth="0.8" />
              ) : (
                <line x1="29.5" y1="42.5" x2="34.5" y2="42.5" stroke="#7f1d1d" strokeWidth="1.4" strokeLinecap="round" />
              )}

              {/* Table Tennis Provincial Crest (Bottom Left) */}
              <g transform="translate(4, 46)">
                <circle cx="8" cy="8" r="6.5" fill="#dc2626" stroke="#fbbf24" strokeWidth="1.2" />
                <rect x="7" y="12" width="2" height="4.5" fill="#78350f" rx="0.8" />
                <circle cx="11.5" cy="5" r="2" fill="#ffffff" stroke="#cbd5e1" strokeWidth="0.6" />
              </g>
            </svg>
          </div>
        );

      case 'fukuro':
        return (
          <div className="relative w-16 h-16 sm:w-20 sm:h-20 flex items-center justify-center bg-gradient-to-b from-stone-950 via-sky-950 to-stone-900 rounded-xl overflow-hidden border-2 border-amber-400/90 shadow-[inset_0_2px_10px_rgba(0,0,0,0.85)]">
            <CornerAccents />
            <svg viewBox="0 0 64 64" className="w-full h-full">
              <defs>
                <radialGradient id="fukuroAura" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.4" />
                  <stop offset="100%" stopColor="#082f49" stopOpacity="0" />
                </radialGradient>
                <linearGradient id="fukuroFeathers" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#38bdf8" />
                  <stop offset="60%" stopColor="#0284c7" />
                  <stop offset="100%" stopColor="#0369a1" />
                </linearGradient>
              </defs>

              {/* Snowy Alpine Aura */}
              <circle cx="32" cy="34" r="28" fill="url(#fukuroAura)" />

              {/* Owl Ear Feather Tufts */}
              <polygon points="11,15 22,22 14,31" fill="#0369a1" stroke="#082f49" strokeWidth="0.8" />
              <polygon points="13,18 20,22 15,28" fill="#38bdf8" />
              <polygon points="53,15 42,22 50,31" fill="#0369a1" stroke="#082f49" strokeWidth="0.8" />
              <polygon points="51,18 44,22 49,28" fill="#38bdf8" />

              {/* Plump Owl Head & Downy Chest */}
              <ellipse cx="32" cy="34" rx="22" ry="20" fill="url(#fukuroFeathers)" stroke="#082f49" strokeWidth="1" />
              <ellipse cx="32" cy="42" rx="14" ry="12" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="0.8" />
              {/* Downy Chevron Marks */}
              <path d="M 26,38 Q 32,42 38,38 M 25,43 Q 32,47 39,43" stroke="#94a3b8" strokeWidth="1.4" fill="none" strokeLinecap="round" />

              {/* Mountaineer Golden Spectacles Frame & Strap */}
              <line x1="8" y1="28" x2="14" y2="28" stroke="#78350f" strokeWidth="2.5" />
              <line x1="50" y1="28" x2="56" y2="28" stroke="#78350f" strokeWidth="2.5" />
              <rect x="13" y="21" width="38" height="15" rx="7.5" fill="#0f172a" stroke="#fbbf24" strokeWidth="2.2" />
              <line x1="30" y1="28.5" x2="34" y2="28.5" stroke="#fbbf24" strokeWidth="2.4" />

              {/* Reflective Cyan Goggle Lenses */}
              <circle cx="22.5" cy="28.5" r="5.8" fill="#0284c7" />
              <circle cx="22.5" cy="28.5" r="3.2" fill="#09090b" />
              <circle cx="23.8" cy="27.2" r="1.2" fill="#ffffff" />
              <line x1="18.5" y1="24.5" x2="26.5" y2="32.5" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" opacity="0.85" />

              <circle cx="41.5" cy="28.5" r="5.8" fill="#0284c7" />
              <circle cx="41.5" cy="28.5" r="3.2" fill="#09090b" />
              <circle cx="42.8" cy="27.2" r="1.2" fill="#ffffff" />
              <line x1="37.5" y1="24.5" x2="45.5" y2="32.5" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" opacity="0.85" />

              {/* Articulated Golden Beak */}
              {mouthOpen ? (
                <>
                  <polygon points="30,33.5 34,33.5 32,37.5" fill="#f59e0b" stroke="#b45309" strokeWidth="0.6" />
                  <polygon points="30.5,37.5 33.5,37.5 32,41" fill="#d97706" />
                </>
              ) : (
                <polygon points="30,33.5 34,33.5 32,39.5" fill="#fbbf24" stroke="#b45309" strokeWidth="0.8" />
              )}

              {/* Knitted Alpine Scarf with Stitched Accents */}
              <path d="M 17,49 Q 32,54 47,49 L 45,59 Q 32,64 19,59 Z" fill="#0369a1" stroke="#082f49" strokeWidth="1" />
              <line x1="26" y1="52" x2="38" y2="52" stroke="#facc15" strokeWidth="2" strokeDasharray="2 2" />

              {/* Mountain Carabiner Crest (Bottom Left) */}
              <g transform="translate(4, 46)">
                <ellipse cx="8" cy="8" rx="6" ry="6" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.2" />
                <path d="M 5,6 L 8,3 L 11,6 L 8,13 Z" fill="#f8fafc" />
              </g>
            </svg>
          </div>
        );

      case 'raposa':
        return (
          <div className="relative w-16 h-16 sm:w-20 sm:h-20 flex items-center justify-center bg-gradient-to-b from-stone-950 via-amber-950 to-stone-900 rounded-xl overflow-hidden border-2 border-amber-400/90 shadow-[inset_0_2px_10px_rgba(0,0,0,0.85)]">
            <CornerAccents />
            <svg viewBox="0 0 64 64" className="w-full h-full">
              <defs>
                <radialGradient id="yoichiAura" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#f97316" stopOpacity="0.4" />
                  <stop offset="100%" stopColor="#14532d" stopOpacity="0" />
                </radialGradient>
                <linearGradient id="kitsuneCoat" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#f97316" />
                  <stop offset="60%" stopColor="#ea580c" />
                  <stop offset="100%" stopColor="#c2410c" />
                </linearGradient>
              </defs>

              {/* Forest Archery Aura */}
              <circle cx="32" cy="34" r="28" fill="url(#yoichiAura)" />

              {/* Alert Kitsune Ears with Peach Inner Fluff */}
              <polygon points="15,26 10,5 27,16" fill="#c2410c" stroke="#7c2d12" strokeWidth="0.8" />
              <polygon points="15,22 12,9 24,16" fill="#fed7aa" />
              <polygon points="49,26 54,5 37,16" fill="#c2410c" stroke="#7c2d12" strokeWidth="0.8" />
              <polygon points="49,22 52,9 40,16" fill="#fed7aa" />

              {/* Kitsune Head Base */}
              <polygon points="32,53 13,26 51,26" fill="url(#kitsuneCoat)" stroke="#7c2d12" strokeWidth="1" />
              {/* White Cheek Ruff */}
              <polygon points="32,53 15,34 49,34" fill="#ffffff" />

              {/* Vermilion Shinto Archer Forehead Crest */}
              <polygon points="32,17 29,23 35,23" fill="#dc2626" />
              <circle cx="32" cy="20" r="1.4" fill="#fbbf24" stroke="#78350f" strokeWidth="0.4" />

              {/* Piercing Slanted Archer Eyes */}
              <path d="M 18,28.5 Q 24,26 28,30.5" stroke="#1c1917" strokeWidth="2.6" strokeLinecap="round" fill="none" />
              <circle cx="25" cy="29.8" r="2.2" fill="#f59e0b" />
              <circle cx="25.2" cy="29.8" r="1.1" fill="#09090b" />
              <circle cx="25.8" cy="29.2" r="0.6" fill="#ffffff" />

              <path d="M 46,28.5 Q 40,26 36,30.5" stroke="#1c1917" strokeWidth="2.6" strokeLinecap="round" fill="none" />
              <circle cx="39" cy="29.8" r="2.2" fill="#f59e0b" />
              <circle cx="38.8" cy="29.8" r="1.1" fill="#09090b" />
              <circle cx="39.4" cy="29.2" r="0.6" fill="#ffffff" />

              {/* Sleek Whiskers */}
              <line x1="15" y1="39" x2="9" y2="38" stroke="#9a3412" strokeWidth="1.2" strokeLinecap="round" />
              <line x1="15" y1="42.5" x2="8" y2="43.5" stroke="#9a3412" strokeWidth="1.2" strokeLinecap="round" />
              <line x1="49" y1="39" x2="55" y2="38" stroke="#9a3412" strokeWidth="1.2" strokeLinecap="round" />
              <line x1="49" y1="42.5" x2="56" y2="43.5" stroke="#9a3412" strokeWidth="1.2" strokeLinecap="round" />

              {/* Dark Nose Tip */}
              <circle cx="32" cy="46" r="2.8" fill="#1c1917" />

              {/* Articulated Snout Speaking Cadence */}
              {mouthOpen ? (
                <ellipse cx="32" cy="49" rx="2.8" ry="1.8" fill="#7f1d1d" />
              ) : (
                <path d="M 29.5,48 Q 32,50.5 34.5,48" stroke="#78350f" strokeWidth="1.2" fill="none" strokeLinecap="round" />
              )}

              {/* Jade Archer Cowl Collar */}
              <path d="M 19,53 L 32,60 L 45,53 L 43,63 L 21,63 Z" fill="#0d9488" stroke="#042f2e" strokeWidth="1" />
              <circle cx="32" cy="57" r="1.6" fill="#fbbf24" />

              {/* Archery Target Crest (Bottom Left) */}
              <g transform="translate(4, 46)">
                <circle cx="8" cy="8" r="6.5" fill="#042f2e" stroke="#10b981" strokeWidth="1.2" />
                <circle cx="8" cy="8" r="4.5" fill="#f8fafc" />
                <circle cx="8" cy="8" r="2.5" fill="#ef4444" />
                <line x1="3" y1="8" x2="13" y2="8" stroke="#fbbf24" strokeWidth="0.8" />
              </g>
            </svg>
          </div>
        );

      case 'peixe':
        return (
          <div className="relative w-16 h-16 sm:w-20 sm:h-20 flex items-center justify-center bg-gradient-to-b from-stone-950 via-cyan-950 to-stone-900 rounded-xl overflow-hidden border-2 border-amber-400/90 shadow-[inset_0_2px_10px_rgba(0,0,0,0.85)]">
            <CornerAccents />
            <svg viewBox="0 0 64 64" className="w-full h-full">
              <defs>
                <radialGradient id="otohimeAura" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#0e7490" stopOpacity="0" />
                </radialGradient>
                <linearGradient id="aquaticHair" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#14b8a6" />
                  <stop offset="60%" stopColor="#0d9488" />
                  <stop offset="100%" stopColor="#0f766e" />
                </linearGradient>
              </defs>

              {/* Ocean Shimmer Aura */}
              <circle cx="32" cy="34" r="28" fill="url(#otohimeAura)" />

              {/* Flowing Aquatic Hair Waves */}
              <path d="M 10,24 Q 32,5 54,24 Q 60,46 49,57 Q 32,51 15,57 Q 4,46 10,24" fill="url(#aquaticHair)" stroke="#042f2e" strokeWidth="1" />
              <path d="M 16,24 Q 32,13 48,24 Q 44,48 16,48 Z" fill="#2dd4bf" opacity="0.5" />

              {/* Porcelain Princess Face */}
              <ellipse cx="32" cy="33" rx="14.5" ry="16" fill="#fef3c7" stroke="#d97706" strokeWidth="0.8" />

              {/* Aquatic Hair Bangs */}
              <path d="M 17,23 Q 32,27 47,23 Q 39,17 32,17 Q 25,17 17,23" fill="#0f766e" />

              {/* Golden Coral Princess Tiara with Aquamarine Gem & Pearls */}
              <polygon points="21,17 23,8 27,14 32,6 37,14 41,8 43,17" fill="#fbbf24" stroke="#d97706" strokeWidth="1.2" />
              <circle cx="32" cy="13" r="2.2" fill="#38bdf8" stroke="#0284c7" strokeWidth="0.6" />
              <circle cx="23" cy="15" r="1.3" fill="#ffffff" stroke="#cbd5e1" strokeWidth="0.4" />
              <circle cx="41" cy="15" r="1.3" fill="#ffffff" stroke="#cbd5e1" strokeWidth="0.4" />

              {/* Deep Sea Luminous Sapphire Eyes */}
              <ellipse cx="26" cy="31" rx="3.3" ry="4.2" fill="#042f2e" />
              <ellipse cx="26.8" cy="30.2" rx="1.8" ry="2.2" fill="#0284c7" />
              <circle cx="25.4" cy="29.2" r="0.9" fill="#ffffff" />
              <circle cx="27.2" cy="32" r="0.4" fill="#67e8f9" />

              <ellipse cx="38" cy="31" rx="3.3" ry="4.2" fill="#042f2e" />
              <ellipse cx="38.8" cy="30.2" rx="1.8" ry="2.2" fill="#0284c7" />
              <circle cx="37.4" cy="29.2" r="0.9" fill="#ffffff" />
              <circle cx="39.2" cy="32" r="0.4" fill="#67e8f9" />

              {/* Soft Peach Blushes */}
              <ellipse cx="21.5" cy="36" rx="2.8" ry="1.5" fill="#fda4af" opacity="0.75" />
              <ellipse cx="42.5" cy="36" rx="2.8" ry="1.5" fill="#fda4af" opacity="0.75" />

              {/* Animated Delicate Lips */}
              {mouthOpen ? (
                <ellipse cx="32" cy="39.5" rx="2.6" ry="2" fill="#be123c" />
              ) : (
                <path d="M 29,39.5 Q 32,42.5 35,39.5" stroke="#be123c" strokeWidth="1.6" fill="none" strokeLinecap="round" />
              )}

              {/* Royal Sapphire Silk Kimono with Pink Obi */}
              <path d="M 19,49 L 32,57 L 45,49 L 47,63 L 17,63 Z" fill="#1d4ed8" stroke="#1e3a8a" strokeWidth="1" />
              <path d="M 25,50 L 32,56.5 L 39,50" stroke="#f472b6" strokeWidth="2.2" fill="none" />

              {/* Water Droplet Lotus Crest (Bottom Left) */}
              <g transform="translate(4, 46)">
                <circle cx="8" cy="8" r="6.5" fill="#1e3a8a" stroke="#38bdf8" strokeWidth="1.2" />
                <path d="M 8,4 Q 11,8 8,12 Q 5,8 8,4 Z" fill="#67e8f9" />
              </g>
            </svg>
          </div>
        );

      case 'tanuki':
        return (
          <div className="relative w-16 h-16 sm:w-20 sm:h-20 flex items-center justify-center bg-gradient-to-b from-stone-950 via-purple-950 to-stone-900 rounded-xl overflow-hidden border-2 border-amber-400/90 shadow-[inset_0_2px_10px_rgba(0,0,0,0.85)]">
            <CornerAccents />
            <svg viewBox="0 0 64 64" className="w-full h-full">
              <defs>
                <radialGradient id="tanukiAura" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#c084fc" stopOpacity="0.4" />
                  <stop offset="100%" stopColor="#581c87" stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* Street Skater Aura */}
              <circle cx="32" cy="34" r="28" fill="url(#tanukiAura)" />

              {/* Round Tanuki Ears */}
              <circle cx="15" cy="16" r="7" fill="#78350f" stroke="#451a03" strokeWidth="0.8" />
              <circle cx="15" cy="16" r="4" fill="#fed7aa" />
              <circle cx="49" cy="16" r="7" fill="#78350f" stroke="#451a03" strokeWidth="0.8" />
              <circle cx="49" cy="16" r="4" fill="#fed7aa" />

              {/* Chubby Tanuki Head */}
              <circle cx="32" cy="35" r="20" fill="#a16207" stroke="#78350f" strokeWidth="1" />

              {/* Iconic Espresso Bandit Mask */}
              <path d="M 13,32 Q 32,23 51,32 Q 54,39 43,41 Q 32,36 21,41 Q 10,39 13,32" fill="#3e1a06" stroke="#1c1917" strokeWidth="0.8" />

              {/* Mischievous Sparkling Eyes */}
              <circle cx="23" cy="33" r="3.6" fill="#ffffff" />
              <circle cx="24" cy="33" r="2" fill="#09090b" />
              <circle cx="24.8" cy="32.2" r="0.9" fill="#ffffff" />

              <circle cx="41" cy="33" r="3.6" fill="#ffffff" />
              <circle cx="40" cy="33" r="2" fill="#09090b" />
              <circle cx="40.8" cy="32.2" r="0.9" fill="#ffffff" />

              {/* Buff Cream Snout & Button Nose */}
              <circle cx="32" cy="41" r="6.5" fill="#fef3c7" stroke="#e2e8f0" strokeWidth="0.6" />
              <polygon points="30,38.5 34,38.5 32,41.5" fill="#1c1917" />

              {/* Animated Skater Smirk */}
              {mouthOpen ? (
                <ellipse cx="32" cy="44.5" rx="3" ry="2.2" fill="#5c1d06" />
              ) : (
                <path d="M 28.5,43 Q 32,46.5 35.5,43" stroke="#78350f" strokeWidth="1.6" fill="none" strokeLinecap="round" />
              )}

              {/* Purple Skater Snapback Cap with Green Magic Leaf */}
              <rect x="17" y="14" width="30" height="7" rx="3.5" fill="#6b21a8" stroke="#c084fc" strokeWidth="1.2" />
              <path d="M 32,14 Q 49,9 47,17" stroke="#a855f7" strokeWidth="2.5" fill="none" strokeLinecap="round" />
              {/* Fluttering Green Tanuki Leaf */}
              <path d="M 44,10 Q 55,3 51,13 Q 47,15 44,10" fill="#22c55e" stroke="#15803d" strokeWidth="1" />
              <line x1="45" y1="10" x2="49" y2="9" stroke="#86efac" strokeWidth="0.8" />

              {/* Skateboard Wheel Crest (Bottom Left) */}
              <g transform="translate(4, 46)">
                <rect x="2" y="5" width="12" height="6" rx="2" fill="#78350f" stroke="#fbbf24" strokeWidth="1" />
                <circle cx="5" cy="11" r="2" fill="#facc15" stroke="#78350f" strokeWidth="0.8" />
                <circle cx="11" cy="11" r="2" fill="#facc15" stroke="#78350f" strokeWidth="0.8" />
              </g>
            </svg>
          </div>
        );

      case 'passaro':
        return (
          <div className="relative w-16 h-16 sm:w-20 sm:h-20 flex items-center justify-center bg-gradient-to-b from-stone-950 via-amber-950 to-stone-900 rounded-xl overflow-hidden border-2 border-amber-400/90 shadow-[inset_0_2px_10px_rgba(0,0,0,0.85)]">
            <CornerAccents />
            <svg viewBox="0 0 64 64" className="w-full h-full">
              <defs>
                <radialGradient id="kijimunaAura" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.5" />
                  <stop offset="100%" stopColor="#78350f" stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* Desert Heat Aura */}
              <circle cx="32" cy="34" r="28" fill="url(#kijimunaAura)" />

              {/* Dual-Layer Spiky Flame Hair */}
              <polygon points="11,28 5,9 19,17 28,3 36,16 49,7 45,24 59,19 49,34 15,34" fill="#dc2626" stroke="#991b1b" strokeWidth="0.8" />
              <polygon points="15,26 11,13 21,19 28,9 35,18 43,12 41,23" fill="#f59e0b" />

              {/* Golden Sprinter Face */}
              <circle cx="32" cy="37" r="16.5" fill="#d97706" stroke="#92400e" strokeWidth="1" />

              {/* Athlete Headband with Floating Ribbon */}
              <rect x="15" y="27" width="34" height="6.5" rx="2" fill="#ea580c" stroke="#9a3412" strokeWidth="1" />
              <circle cx="32" cy="30" r="2.4" fill="#facc15" stroke="#78350f" strokeWidth="0.6" />

              {/* High-Energy Runner Eyes */}
              <circle cx="24" cy="35" r="3.8" fill="#fef08a" />
              <circle cx="24" cy="35" r="2.1" fill="#09090b" />
              <circle cx="25.2" cy="34" r="0.9" fill="#ffffff" />

              <circle cx="40" cy="35" r="3.8" fill="#fef08a" />
              <circle cx="40" cy="35" r="2.1" fill="#09090b" />
              <circle cx="41.2" cy="34" r="0.9" fill="#ffffff" />

              {/* Determined Sprinter Mouth */}
              {mouthOpen ? (
                <path d="M 24,43 Q 32,54 40,43 Z" fill="#78350f" stroke="#ea580c" strokeWidth="1.2" />
              ) : (
                <path d="M 24,42 Q 32,49 40,42" stroke="#78350f" strokeWidth="2.5" fill="#fef2f2" strokeLinecap="round" />
              )}

              {/* Flame Runner Crest (Bottom Left) */}
              <g transform="translate(4, 46)">
                <circle cx="8" cy="8" r="6.5" fill="#7c2d12" stroke="#f59e0b" strokeWidth="1.2" />
                <path d="M 8,3 Q 12,7 9,12 Q 7,9 8,3 Z" fill="#facc15" />
              </g>
            </svg>
          </div>
        );

      case 'oni':
        return (
          <div className="relative w-16 h-16 sm:w-20 sm:h-20 flex items-center justify-center bg-gradient-to-b from-stone-950 via-rose-950 to-stone-900 rounded-xl overflow-hidden border-2 border-amber-400/90 shadow-[inset_0_2px_10px_rgba(0,0,0,0.85)]">
            <CornerAccents />
            <svg viewBox="0 0 64 64" className="w-full h-full">
              <defs>
                <radialGradient id="oniAura" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#b91c1c" stopOpacity="0.55" />
                  <stop offset="100%" stopColor="#450a0a" stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* Volcanic Magma Aura */}
              <circle cx="32" cy="34" r="28" fill="url(#oniAura)" />

              {/* Obsidian Shaggy Hair */}
              <path d="M 9,24 Q 32,7 55,24 L 59,38 L 49,32 L 53,49 L 45,36 L 19,36 L 11,49 L 15,32 L 5,38 Z" fill="#0f172a" stroke="#020617" strokeWidth="1" />

              {/* Majestic Dual Ivory & Gold Horns */}
              <polygon points="18,24 10,5 26,18" fill="#fef3c7" stroke="#b45309" strokeWidth="1.2" />
              <line x1="13" y1="12" x2="19" y2="15" stroke="#f59e0b" strokeWidth="2.2" />

              <polygon points="46,24 54,5 38,18" fill="#fef3c7" stroke="#b45309" strokeWidth="1.2" />
              <line x1="51" y1="12" x2="45" y2="15" stroke="#f59e0b" strokeWidth="2.2" />

              {/* Crimson Warlord Face */}
              <rect x="14" y="22" width="36" height="33" rx="9" fill="#b91c1c" stroke="#7f1d1d" strokeWidth="1.2" />

              {/* Burning Molten Gold Eyes */}
              <rect x="19" y="28" width="8" height="7" rx="2" fill="#fef08a" stroke="#78350f" strokeWidth="0.8" />
              <rect x="22" y="30.5" width="3.5" height="4.5" rx="1" fill="#09090b" />
              <circle cx="24.2" cy="29.5" r="0.9" fill="#ffffff" />

              <rect x="37" y="28" width="8" height="7" rx="2" fill="#fef08a" stroke="#78350f" strokeWidth="0.8" />
              <rect x="38.5" y="30.5" width="3.5" height="4.5" rx="1" fill="#09090b" />
              <circle cx="40.7" cy="29.5" r="0.9" fill="#ffffff" />

              {/* Broad Rugged Nose */}
              <ellipse cx="32" cy="37" rx="4" ry="2.2" fill="#7f1d1d" />

              {/* Upturned Ivory Tusks */}
              <polygon points="21,48 23.5,37 27,48" fill="#ffffff" stroke="#78350f" strokeWidth="0.8" />
              <polygon points="37,48 40.5,37 43,48" fill="#ffffff" stroke="#78350f" strokeWidth="0.8" />

              {/* Booming Rugby Warrior Mouth */}
              {mouthOpen ? (
                <rect x="24" y="43" width="16" height="7" rx="2" fill="#450a0a" stroke="#7f1d1d" strokeWidth="0.8" />
              ) : (
                <line x1="23" y1="45.5" x2="41" y2="45.5" stroke="#450a0a" strokeWidth="2.5" strokeLinecap="round" />
              )}

              {/* Rugby Ball Crest (Bottom Left) */}
              <g transform="translate(4, 46)">
                <ellipse cx="8" cy="8" rx="6.5" ry="4.5" transform="rotate(-30 8 8)" fill="#78350f" stroke="#fbbf24" strokeWidth="1.2" />
                <line x1="4" y1="8" x2="12" y2="8" stroke="#ffffff" strokeWidth="1" transform="rotate(-30 8 8)" />
              </g>
            </svg>
          </div>
        );

      default:
        // Totem Guia
        return (
          <div className="relative w-16 h-16 sm:w-20 sm:h-20 flex items-center justify-center bg-gradient-to-b from-stone-950 via-amber-950 to-stone-900 rounded-xl overflow-hidden border-2 border-amber-400/90 shadow-[inset_0_2px_10px_rgba(0,0,0,0.85)]">
            <CornerAccents />
            <svg viewBox="0 0 64 64" className="w-full h-full">
              <defs>
                <radialGradient id="totemAura" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#fef08a" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#78350f" stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* Ancient Stone Sacred Aura */}
              <circle cx="32" cy="34" r="28" fill="url(#totemAura)" />

              {/* Weathered Granite Pillar with Moss */}
              <rect x="17" y="16" width="30" height="44" rx="4" fill="#64748b" stroke="#334155" strokeWidth="1" />
              <rect x="21" y="16" width="4" height="44" fill="#94a3b8" opacity="0.4" />
              {/* Moss Patches */}
              <path d="M 18,22 Q 22,25 24,20" stroke="#15803d" strokeWidth="1.8" fill="none" strokeLinecap="round" />
              <path d="M 40,36 Q 44,40 46,35" stroke="#15803d" strokeWidth="1.8" fill="none" strokeLinecap="round" />

              {/* Braided Shimenawa Straw Rope */}
              <line x1="17" y1="20" x2="47" y2="20" stroke="#fbbf24" strokeWidth="2.8" />
              {/* White Zigzag Paper Pendants (Shide) */}
              <polygon points="23,22 25,27 22,27 24,31 22,31" fill="#ffffff" />
              <polygon points="39,22 41,27 38,27 40,31 38,31" fill="#ffffff" />

              {/* Carved Glowing Fraction Glyphs */}
              <text x="32" y="50" textAnchor="middle" fill="#facc15" fontSize="7" fontFamily="monospace" fontWeight="bold" opacity="0.9">
                1/2
              </text>

              {/* Guiding Light Orb Floating Above with Rays */}
              <circle cx="32" cy="9" r="8" fill="#fef08a" opacity="0.4" className="animate-pulse" />
              <circle cx="32" cy="9" r="5" fill="#fef08a" />
              <circle cx="32" cy="9" r="2.8" fill="#ffffff" />

              <line x1="32" y1="1" x2="32" y2="3.5" stroke="#facc15" strokeWidth="1.5" />
              <line x1="24" y1="4" x2="26" y2="6" stroke="#facc15" strokeWidth="1.5" />
              <line x1="40" y1="4" x2="38" y2="6" stroke="#facc15" strokeWidth="1.5" />

              {/* Friendly Carved Stone Eyes */}
              <circle cx="26" cy="33" r="3" fill="#0f172a" />
              <circle cx="27" cy="32" r="1.1" fill="#fef08a" />
              <circle cx="38" cy="33" r="3" fill="#0f172a" />
              <circle cx="39" cy="32" r="1.1" fill="#fef08a" />

              {/* Animated Glowing Stone Smile */}
              {mouthOpen ? (
                <ellipse cx="32" cy="40.5" rx="3.8" ry="2.2" fill="#0f172a" />
              ) : (
                <path d="M 27.5,39 Q 32,43.5 36.5,39" stroke="#0f172a" strokeWidth="2.4" fill="none" strokeLinecap="round" />
              )}

              {/* Sun Disk Rune Crest (Bottom Left) */}
              <g transform="translate(4, 46)">
                <circle cx="8" cy="8" r="6.5" fill="#334155" stroke="#fbbf24" strokeWidth="1.2" />
                <circle cx="8" cy="8" r="3" fill="#facc15" />
              </g>
            </svg>
          </div>
        );
    }
  };

  return (
    <div 
      className="absolute inset-x-0 bottom-1 sm:bottom-3 flex justify-center px-2 sm:px-4 z-40 select-none"
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
      style={{
        paddingLeft: 'calc(0.5rem + env(safe-area-inset-left, 0px))',
        paddingRight: 'calc(0.5rem + env(safe-area-inset-right, 0px))',
        paddingBottom: 'calc(0.25rem + env(safe-area-inset-bottom, 0px))',
      }}
    >
      <motion.div 
        initial={{ y: 28, opacity: 0, scale: 0.96 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={{ y: 20, opacity: 0, scale: 0.96 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        onClick={handleAdvance}
        className="w-full max-w-[780px] game-frame-wood rounded-2xl p-3 sm:p-4 flex flex-col justify-between cursor-pointer transition-all hover:brightness-105 relative shadow-[0_18px_52px_rgba(0,0,0,0.92)] border-2 border-amber-600/90"
        style={{ touchAction: 'manipulation' }}
      >
        {/* Japanese Brass Corner Brackets */}
        <div className="absolute top-1.5 left-1.5 w-4 h-4 border-t-2 border-l-2 border-amber-300 pointer-events-none" />
        <div className="absolute top-1.5 right-1.5 w-4 h-4 border-t-2 border-r-2 border-amber-300 pointer-events-none" />
        <div className="absolute bottom-1.5 left-1.5 w-4 h-4 border-b-2 border-l-2 border-amber-300 pointer-events-none" />
        <div className="absolute bottom-1.5 right-1.5 w-4 h-4 border-b-2 border-r-2 border-amber-300 pointer-events-none" />

        {/* Dialogue Header */}
        <div className="flex items-center justify-between pb-2 mb-2 border-b border-amber-900/60">
          <div className="flex items-center gap-3">
            {/* Expressive Portrait Frame with Medal Tag */}
            <div className="relative shrink-0">
              {renderExpressivePortrait()}
              
              {/* Authentic Martial Title Seal */}
              <div className={`absolute -bottom-1.5 -right-1.5 ${meta.badgeBg} text-[8px] sm:text-[8.5px] font-display font-black px-1.5 py-0.5 rounded-md border border-amber-200/90 shadow-md tracking-wider uppercase flex items-center gap-0.5`}>
                <GoldenSparkleIcon size={9} className="opacity-80" />
                <span>{meta.badgeText}</span>
              </div>
            </div>

            {/* Character Info & Biome Badge */}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs sm:text-base font-display text-amber-200 tracking-wider uppercase drop-shadow text-shadow-hero truncate">
                  {npc.nome}
                </span>
                <span className={`stamp-inkan text-[8px] sm:text-[9px] px-2 py-0.5 font-bold tracking-widest shadow-xs ${meta.sealColor}`}>
                  {npc.biome}
                </span>
              </div>
              <div className="text-[9px] sm:text-[10.5px] text-amber-300/90 font-dialogue font-semibold mt-0.5 truncate">
                {meta.title} • <span className="text-amber-200/70 font-normal">{meta.sub}</span>
              </div>

              {/* Progress Pearls / Beads */}
              <div className="flex items-center gap-1 mt-1">
                <span className="text-[8.5px] sm:text-[9.5px] text-amber-200/70 font-dialogue font-medium mr-1">
                  Fala {currentLineIdx + 1} de {lines.length}
                </span>
                <div className="flex items-center gap-1">
                  {lines.map((_, idx) => (
                    <div 
                      key={idx}
                      className={`h-1.5 rounded-full transition-all duration-200 ${
                        idx === currentLineIdx 
                          ? 'w-4 bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.8)]'
                          : idx < currentLineIdx
                          ? 'w-1.5 bg-emerald-500'
                          : 'w-1.5 bg-stone-700/80'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Close button */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
            onTouchStart={(e) => e.stopPropagation()}
            className="game-btn-stone px-2.5 py-1 text-[9px] sm:text-[10.5px] text-amber-200 hover:text-white hover:border-rose-400 rounded-xl font-display cursor-pointer flex items-center gap-1.5 ml-2 shrink-0"
            title="Fechar diálogo (ESC)"
          >
            <CloseCrossIcon size={10} className="text-amber-200" />
            <span>Fechar</span>
            <span className="game-keycap game-keycap-rose text-[7.5px] px-1 py-0.2">ESC</span>
          </button>
        </div>

        {/* Dialogue speech scroll body */}
        <div className="game-parchment rounded-xl p-3 sm:p-4 my-1 min-h-[62px] sm:min-h-[76px] flex items-center relative border border-amber-800/70 shadow-inner">
          <div className="text-stone-900 text-xs sm:text-[14px] md:text-[15.5px] font-semibold leading-relaxed tracking-normal font-dialogue w-full pr-6 text-shadow-ink">
            <FractionMathText 
              text={displayedText} 
              size="sm"
              fractionClassName="text-red-950 font-black"
            />
            {/* Animated Calligraphy Nib Cursor */}
            {isTyping && (
              <span className="inline-block w-2 sm:w-2.5 h-3.5 sm:h-4 bg-red-700 ml-1.5 animate-pulse align-middle rounded-xs" />
            )}
          </div>

          {/* Animated Golden Leaf / Next Indicator */}
          {!isTyping && (
            <motion.div 
              animate={{ y: [0, 4, 0] }}
              transition={{ repeat: Infinity, duration: 1.2, ease: 'easeInOut' }}
              className="absolute bottom-2.5 right-2.5 text-amber-900 flex items-center justify-center w-5 h-5 rounded-full bg-amber-400/30 border border-amber-600/50 shadow-xs"
            >
              <ToriiArrowEastIcon size={12} className="text-amber-950 font-bold" />
            </motion.div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex justify-between items-center mt-2 pt-1 text-[9px] sm:text-[10px] text-amber-200/80 font-dialogue font-medium">
          <span className="hidden xs:inline flex items-center gap-1.5">
            <span className="game-keycap">
              ESPAÇO
            </span>
            <span>ou Toque no pergaminho para avançar</span>
          </span>

          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleAdvance();
              }}
              onTouchStart={(e) => e.stopPropagation()}
              className={`${
                currentLineIdx < lines.length - 1
                  ? 'game-btn-torii'
                  : 'game-btn-gold sacred-glow'
              } px-4 py-2 rounded-2xl font-display text-[11px] sm:text-xs tracking-wider flex items-center gap-1.5 cursor-pointer shadow-lg`}
            >
              {currentLineIdx < lines.length - 1 ? (
                <>
                  <span>CONTINUAR</span>
                  <PlayArrowIcon size={12} className="fill-white" />
                </>
              ) : (
                <>
                  <TrophyChaliceIcon size={14} className="text-amber-950" />
                  <span>DISPUTAR DESAFIO</span>
                </>
              )}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
