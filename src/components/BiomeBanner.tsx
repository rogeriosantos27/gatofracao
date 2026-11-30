/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { BiomeZone, BiomeType } from '../types';
import { SportScrollIcon, ToriiGateIcon } from './GameIcons';

interface BiomeBannerMeta {
  name: string;
  subtitle: string;
  accentColor: string;
  sportBiome?: BiomeType;
}

const BIOME_BANNER_META: Record<BiomeZone, BiomeBannerMeta> = {
  [BiomeZone.HUB_CENTRAL]: {
    name: 'Praça Central Torii',
    subtitle: 'Coração da Ilha dos Campeões',
    accentColor: '#dc2626',
  },
  [BiomeZone.FLORESTA_BAMBU]: {
    name: 'Floresta de Bambu',
    subtitle: 'Santuário de Tengu',
    accentColor: '#16a34a',
    sportBiome: 'BAMBU',
  },
  [BiomeZone.MONTANHA_NEVADA]: {
    name: 'Montanha Nevada',
    subtitle: 'Cume de Fukuro',
    accentColor: '#0284c7',
    sportBiome: 'NEVE',
  },
  [BiomeZone.CAMPO_LAVA]: {
    name: 'Campo de Lava',
    subtitle: 'Arena dos Irmãos Oni',
    accentColor: '#dc2626',
    sportBiome: 'LAVA',
  },
  [BiomeZone.CIDADE_TANOOKI]: {
    name: 'Cidade Tanooki',
    subtitle: 'Distrito de Tanuki',
    accentColor: '#7c3aed',
    sportBiome: 'CIDADE_SKATE',
  },
  [BiomeZone.PALACIO_SUBAQUATICO]: {
    name: 'Palácio Subaquático',
    subtitle: 'Reino de Otohime',
    accentColor: '#0891b2',
    sportBiome: 'PALACIO_AGUA',
  },
  [BiomeZone.BEACH_SUL]: {
    name: 'Praia Tropical',
    subtitle: 'Costa Dourada de Kijimuna',
    accentColor: '#d97706',
    sportBiome: 'DESERTO',
  },
  [BiomeZone.LAGO_LOTUS]: {
    name: 'Lago de Lótus',
    subtitle: 'Santuário de Yoichi',
    accentColor: '#0d9488',
    sportBiome: 'LAGO_LOTUS',
  },
};

interface BiomeBannerProps {
  zone: BiomeZone | null;
}

/**
 * Banner Visual de Entrada de Bioma (Madeira Japonesa Lacada + Borda Dourada + Papel Washi)
 */
export const BiomeBanner: React.FC<BiomeBannerProps> = ({ zone }) => {
  const meta = zone ? BIOME_BANNER_META[zone] : null;

  return (
    <AnimatePresence>
      {zone && meta && (
        <motion.aside
          key="biome-entry-banner"
          initial={{ y: -22, opacity: 0, scale: 0.96 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: -18, opacity: 0, scale: 0.96 }}
          transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          className="absolute top-14 sm:top-[68px] left-1/2 -translate-x-1/2 z-40 pointer-events-none select-none"
          aria-live="polite"
        >
          {/* Moldura externa em madeira urushi lacada com filete dourado */}
          <div className="relative game-frame-wood rounded-xl p-[3px] border-2 border-amber-400/90 shadow-[0_14px_34px_rgba(0,0,0,0.88)]">
            {/* Cantoneiras metálicas douradas */}
            <span className="absolute -top-0.5 -left-0.5 w-2.5 h-2.5 border-t-2 border-l-2 border-amber-200 rounded-tl-sm" />
            <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 border-t-2 border-r-2 border-amber-200 rounded-tr-sm" />
            <span className="absolute -bottom-0.5 -left-0.5 w-2.5 h-2.5 border-b-2 border-l-2 border-amber-200 rounded-bl-sm" />
            <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 border-b-2 border-r-2 border-amber-200 rounded-br-sm" />

            {/* Cartela interna em pergaminho Washi com transição suave de conteúdo */}
            <motion.div
              key={zone}
              initial={{ opacity: 0.4, y: 3 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="game-parchment rounded-[9px] border border-amber-700/60 px-3.5 sm:px-5 py-1.5 sm:py-2 flex items-center gap-2.5 sm:gap-3.5 min-w-[210px] sm:min-w-[270px]"
            >
              {/* Medalhão lacado com ícone temático da região */}
              <div
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-gradient-to-br from-[#2b1710] to-[#140905] border border-amber-500 shadow-inner flex items-center justify-center shrink-0"
                style={{ boxShadow: `inset 0 0 8px ${meta.accentColor}40, 0 2px 6px rgba(0,0,0,0.35)` }}
              >
                {meta.sportBiome ? (
                  <SportScrollIcon biome={meta.sportBiome} size={18} accentColor={meta.accentColor} />
                ) : (
                  <ToriiGateIcon size={18} className="text-red-500" />
                )}
              </div>

              {/* Título e subtítulo da região em tinta Sumi-e */}
              <div className="flex flex-col leading-tight pr-1">
                <span className="text-[9px] sm:text-[10px] font-dialogue font-semibold text-amber-900/80 tracking-wide">
                  {meta.subtitle}
                </span>
                <span className="text-xs sm:text-sm font-title text-stone-900 tracking-tight whitespace-nowrap">
                  {meta.name}
                </span>
              </div>
            </motion.div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
};
