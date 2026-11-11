/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Player, NPC, Chest, BiomeType } from '../types';
import { MapManager } from '../map';
import { Som } from '../sound';
import {
  CompassRoseIcon,
  CloseCrossIcon,
  ToriiGateIcon,
  SacredScrollIcon,
  SportScrollIcon,
  CheckSealIcon,
  TreasureChestIcon,
  LuckyPawIcon,
  GoldenSparkleIcon,
  FullscreenIcon,
  ToriiArrowEastIcon,
} from './GameIcons';

interface MiniMapProps {
  player: Player;
  npcs: NPC[];
  chests: Chest[];
  mapManager: MapManager;
  defeatedChampions?: BiomeType[];
}

interface ChampionMeta {
  biome: BiomeType;
  title: string;
  name: string;
  sport: string;
  mathSkill: string;
  regionName: string;
  gridX: number;
  gridY: number;
  color: string;
}

const CHAMPION_DETAILS: ChampionMeta[] = [
  {
    biome: 'BAMBU',
    title: 'Mestre do Bambuzal',
    name: 'Tengu',
    sport: 'Tênis de Mesa',
    mathSkill: 'Simplificação de Frações',
    regionName: 'Bosque Sagrado de Bambu',
    gridX: 30,
    gridY: 6,
    color: '#15803d',
  },
  {
    biome: 'NEVE',
    title: 'Mestre da Montanha',
    name: 'Fukuro',
    sport: 'Escalada no Gelo',
    mathSkill: 'Frações Complementares e Medidas',
    regionName: 'Monte de Neve Eterno',
    gridX: 8,
    gridY: 6,
    color: '#0284c7',
  },
  {
    biome: 'LAGO_LOTUS',
    title: 'Arqueiro da Floresta',
    name: 'Yoichi',
    sport: 'Tiro com Arco',
    mathSkill: 'Fração de Fração (Partes da Parte)',
    regionName: 'Lago de Lótus Sereno',
    gridX: 50,
    gridY: 6,
    color: '#0d9488',
  },
  {
    biome: 'PALACIO_AGUA',
    title: 'Rainha das Águas',
    name: 'Otohime',
    sport: 'Nado Sincronizado',
    mathSkill: 'Pintura de Barras e Partes Iguais',
    regionName: 'Palácio de Água Cristalina',
    gridX: 8,
    gridY: 22,
    color: '#3b82f6',
  },
  {
    biome: 'CIDADE_SKATE',
    title: 'Mestre do Asfalto',
    name: 'Tanuki',
    sport: 'Manobras de Skate',
    mathSkill: 'Ângulos e Giros Fracionários',
    regionName: 'Cidade do Skate Neon',
    gridX: 51,
    gridY: 22,
    color: '#7c3aed',
  },
  {
    biome: 'DESERTO',
    title: 'Velocista dos Ventos',
    name: 'Kijimuna',
    sport: 'Maratona e Saltos',
    mathSkill: 'Soma com Denominadores Iguais',
    regionName: 'Deserto das Dunas Douradas',
    gridX: 12,
    gridY: 37,
    color: '#f59e0b',
  },
  {
    biome: 'LAVA',
    title: 'Campeão Supremo',
    name: 'Oni Supremo',
    sport: 'Rugby Vulcânico',
    mathSkill: 'O Grande Desafio Final de Frações',
    regionName: 'Cratera Vulcânica de Magma',
    gridX: 45,
    gridY: 37,
    color: '#b91c1c',
  },
];

export const MiniMap: React.FC<MiniMapProps> = ({
  player,
  npcs,
  chests,
  mapManager,
  defeatedChampions = [],
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const modalCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [viewportWidth, setViewportWidth] = useState(window.innerWidth);
  const [collapsed, setCollapsed] = useState(false);
  const [showFullMap, setShowFullMap] = useState(false);
  const [selectedChampion, setSelectedChampion] = useState<ChampionMeta | null>(null);

  useEffect(() => {
    const handleResize = () => {
      setViewportWidth(window.innerWidth);
      if (window.innerWidth < 640) {
        setCollapsed(true);
      }
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Listen to 'M' key to toggle expanded expedition map
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'm' || e.key === 'M') {
        Som.click();
        setShowFullMap((prev) => !prev);
      } else if (e.key === 'Escape' && showFullMap) {
        setShowFullMap(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showFullMap]);

  const isExtraSmall = viewportWidth < 480;
  const isSmallScreen = viewportWidth < 640;
  const isTablet = viewportWidth >= 640 && viewportWidth < 1024;

  const hudMapWidth = isExtraSmall ? 102 : isSmallScreen ? 116 : isTablet ? 138 : 160;
  const hudMapHeight = isExtraSmall ? 76 : isSmallScreen ? 87 : isTablet ? 104 : 120;

  // Master Island Cartography Drawing Routine
  const drawIslandMap = useCallback(
    (
      ctx: CanvasRenderingContext2D,
      w: number,
      h: number,
      isModal: boolean
    ) => {
      const cols = mapManager.COLS;
      const rows = mapManager.ROWS;
      const cellW = w / cols;
      const cellH = h / rows;
      const time = Date.now() / 1000;

      ctx.clearRect(0, 0, w, h);

      // 1. Weathered Japanese Washi Parchment Base
      const bgGrad = ctx.createRadialGradient(w / 2, h / 2, w * 0.1, w / 2, h / 2, w * 0.75);
      bgGrad.addColorStop(0, '#fef9c3'); // warm sunlit parchment center
      bgGrad.addColorStop(0.7, '#fef08a');
      bgGrad.addColorStop(1, '#fde68a'); // aged sepia perimeter
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // 2. Surrounding Ocean Waters (Turquoise to Deep Azure Sea)
      // Island mask: Cells near edges (r < 2, r > 42, c < 2, c > 57) form outer ocean
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const isEdgeWater = r <= 1 || r >= rows - 2 || c <= 1 || c >= cols - 2;
          if (isEdgeWater) {
            ctx.fillStyle = '#0284c7';
            ctx.fillRect(c * cellW, r * cellH, cellW + 0.4, cellH + 0.4);
          }
        }
      }

      // Outer Shoal / Coral Reef Turquoise Halo
      ctx.fillStyle = 'rgba(45, 212, 191, 0.45)';
      for (let r = 2; r < rows - 2; r++) {
        for (let c = 2; c < cols - 2; c++) {
          if (r === 2 || r === rows - 3 || c === 2 || c === cols - 3) {
            ctx.fillRect(c * cellW, r * cellH, cellW + 0.4, cellH + 0.4);
          }
        }
      }

      // 3. Illustrated Regional Terrains
      for (let r = 2; r < rows - 2; r++) {
        for (let c = 2; c < cols - 2; c++) {
          let color = '#86efac'; // Default Central Village Meadow

          // Winding Rivers & Lotus Lake
          const isVerticalRiver = (c === 18 || c === 19) && r > 2 && r < 40;
          const isHorizontalRiver = (r === 14 || r === 15) && c > 2 && c < 55;
          const isLago = r >= 3 && r <= 10 && c >= 47 && c <= 54;

          if (isLago || isVerticalRiver || isHorizontalRiver) {
            const isBridge =
              (isHorizontalRiver &&
                (c === 6 || c === 14 || c === 22 || c === 30 || c === 38 || c === 46 || c === 52)) ||
              (isVerticalRiver &&
                (r === 6 || r === 12 || r === 18 || r === 24 || r === 30 || r === 36));

            if (isBridge) {
              color = '#b91c1c'; // Japanese vermilion bridge
            } else if (isLago) {
              color = '#0284c7'; // Deep Lotus lagoon
            } else {
              color = '#38bdf8'; // Flowing crystal river
            }
          } else if (r < 14) {
            if (c < 19) {
              color = '#e2e8f0'; // Snowy Mountain Peaks
            } else if (c >= 19 && c <= 41) {
              color = '#15803d'; // Deep Jade Bamboo Grove
            } else {
              color = '#2dd4bf'; // Lotus Lake wetlands
            }
          } else if (r >= 14 && r < 29) {
            if (c < 19) {
              color = '#06b6d4'; // Water Palace Lagoon
            } else if (c >= 19 && c <= 41) {
              color = '#4ade80'; // Central Village Hub
            } else {
              color = '#a855f7'; // Skate City Paved Courts
            }
          } else {
            // r >= 29
            if (c < 19) {
              color = '#f59e0b'; // Golden Terracotta Desert
            } else if (c >= 19 && c <= 41) {
              color = '#22c55e'; // Village South Gardens
            } else {
              color = '#b91c1c'; // Volcanic Magma Caldera
            }
          }

          ctx.fillStyle = color;
          ctx.fillRect(c * cellW, r * cellH, cellW + 0.35, cellH + 0.35);
        }
      }

      // 4. Cartographic Mountain Ridgeline Shading (NW Snowy Peak & SE Volcano)
      // NW Mt. Fuji peak summit
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(8 * cellW, 3 * cellH);
      ctx.lineTo(5 * cellW, 8 * cellH);
      ctx.lineTo(11 * cellW, 8 * cellH);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = isModal ? 1.5 : 0.8;
      ctx.stroke();

      // SE Magma caldera core
      ctx.fillStyle = '#7f1d1d';
      ctx.beginPath();
      ctx.arc(45 * cellW, 37 * cellH, cellW * 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.arc(45 * cellW, 37 * cellH, cellW * 1.8, 0, Math.PI * 2);
      ctx.fill();

      // 5. Draw Stone Paths & Bridges
      ctx.strokeStyle = 'rgba(120, 53, 15, 0.4)';
      ctx.lineWidth = isModal ? 1.8 : 1;
      // Main East-West pathway across the island
      ctx.beginPath();
      ctx.moveTo(8 * cellW, 22 * cellH);
      ctx.lineTo(30 * cellW, 18 * cellH);
      ctx.lineTo(51 * cellW, 22 * cellH);
      ctx.stroke();
      // Main North-South pathway
      ctx.beginPath();
      ctx.moveTo(30 * cellW, 6 * cellH);
      ctx.lineTo(30 * cellW, 34 * cellH);
      ctx.lineTo(45 * cellW, 37 * cellH);
      ctx.stroke();

      // 6. Regional Shinto Torii Gates & Micro-Landmarks
      const drawMicroTorii = (gx: number, gy: number, scale = 1) => {
        const x = gx * cellW;
        const y = gy * cellH;
        const toriiSize = (isModal ? 6 : 3.5) * scale;
        ctx.fillStyle = '#dc2626';
        // Top beam
        ctx.fillRect(x - toriiSize, y - toriiSize, toriiSize * 2, toriiSize * 0.4);
        // Twin pillars
        ctx.fillRect(x - toriiSize * 0.65, y - toriiSize, toriiSize * 0.35, toriiSize * 1.5);
        ctx.fillRect(x + toriiSize * 0.3, y - toriiSize, toriiSize * 0.35, toriiSize * 1.5);
      };

      // Torii gates on North & South bridges
      drawMicroTorii(30, 15, 0.8);
      drawMicroTorii(30, 34, 0.8);

      // 7. Draw Treasure Chests (Baús)
      chests.forEach((chest) => {
        const mc = Math.floor(chest.x / mapManager.TILE_SIZE);
        const mr = Math.floor(chest.y / mapManager.TILE_SIZE);
        const cx = (mc + 0.5) * cellW;
        const cy = (mr + 0.5) * cellH;

        if (chest.aberto) {
          // Opened chest (muted grey)
          ctx.fillStyle = '#64748b';
          ctx.fillRect(cx - 1.5, cy - 1.2, isModal ? 4.5 : 3, isModal ? 3.5 : 2.4);
        } else {
          // Unopened chest (golden glint with sparkle)
          const glint = Math.sin(time * 4 + chest.id) > 0.2;
          ctx.fillStyle = glint ? '#fbbf24' : '#d97706';
          ctx.fillRect(cx - (isModal ? 3 : 2), cy - (isModal ? 2.5 : 1.8), isModal ? 6 : 4, isModal ? 5 : 3.5);
          ctx.strokeStyle = '#78350f';
          ctx.lineWidth = 0.6;
          ctx.strokeRect(cx - (isModal ? 3 : 2), cy - (isModal ? 2.5 : 1.8), isModal ? 6 : 4, isModal ? 5 : 3.5);
        }
      });

      // 8. Draw Champion Shrines & NPCs
      npcs.forEach((npc) => {
        const mc = Math.floor(npc.x / mapManager.TILE_SIZE);
        const mr = Math.floor(npc.y / mapManager.TILE_SIZE);
        const nx = (mc + 0.5) * cellW;
        const ny = (mr + 0.5) * cellH;

        const isConquered = defeatedChampions.includes(npc.biome);
        const isTotem = npc.mask === 'totem';
        const isOni = npc.biome === 'LAVA';
        const isLockedOni = isOni && defeatedChampions.length < 6;

        if (isTotem) {
          // Totem Guia (Central Hub Guide)
          ctx.fillStyle = '#f59e0b';
          ctx.beginPath();
          ctx.arc(nx, ny, isModal ? 4.5 : 3, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1;
          ctx.stroke();
          return;
        }

        if (isConquered) {
          // Conquered Champion: Golden Laurel Inkan Seal
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.arc(nx, ny, isModal ? 5.5 : 3.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#b45309';
          ctx.lineWidth = isModal ? 1.5 : 1;
          ctx.stroke();

          // Green check dot inside seal
          ctx.fillStyle = '#15803d';
          ctx.beginPath();
          ctx.arc(nx, ny, isModal ? 2.2 : 1.5, 0, Math.PI * 2);
          ctx.fill();
        } else if (isLockedOni) {
          // Locked Boss Oni: Dark purple-crimson ward seal
          ctx.fillStyle = '#4c0519';
          ctx.beginPath();
          ctx.arc(nx, ny, isModal ? 5 : 3.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#dc2626';
          ctx.lineWidth = isModal ? 1.4 : 0.9;
          ctx.stroke();

          // Chained cross mark
          ctx.strokeStyle = '#fca5a5';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(nx - 2, ny - 2);
          ctx.lineTo(nx + 2, ny + 2);
          ctx.moveTo(nx + 2, ny - 2);
          ctx.lineTo(nx - 2, ny + 2);
          ctx.stroke();
        } else {
          // Active Champion Shrine Beacon: Pulsing golden ripple
          const pulse = (Math.sin(time * 3.5) + 1) * (isModal ? 2.5 : 1.8);
          ctx.strokeStyle = 'rgba(234, 179, 8, 0.7)';
          ctx.lineWidth = isModal ? 1.5 : 1;
          ctx.beginPath();
          ctx.arc(nx, ny, (isModal ? 4 : 2.8) + pulse, 0, Math.PI * 2);
          ctx.stroke();

          // Dojo shrine body
          ctx.fillStyle = npc.color;
          ctx.beginPath();
          ctx.arc(nx, ny, isModal ? 4.5 : 3.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = isModal ? 1.2 : 0.8;
          ctx.stroke();
        }
      });

      // 9. Draw Player Lucky (Cat with Red Hachimaki Headband & Golden Ping Wave)
      const pCol = Math.floor(player.x / mapManager.TILE_SIZE);
      const pRow = Math.floor(player.y / mapManager.TILE_SIZE);
      const px = (pCol + 0.5) * cellW;
      const py = (pRow + 0.5) * cellH;

      // Golden Sonar Pulse
      const sonarPulse = (time * 18) % (isModal ? 16 : 10);
      ctx.strokeStyle = `rgba(239, 68, 68, ${Math.max(0, 1 - sonarPulse / (isModal ? 16 : 10))})`;
      ctx.lineWidth = isModal ? 2 : 1.2;
      ctx.beginPath();
      ctx.arc(px, py, (isModal ? 4 : 2.5) + sonarPulse, 0, Math.PI * 2);
      ctx.stroke();

      // Lucky Cat Head Badge
      const catRad = isModal ? 5 : 3.5;
      // White cat head
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(px, py, catRad, 0, Math.PI * 2);
      ctx.fill();
      // Black cat ears
      ctx.fillStyle = '#18181b';
      ctx.beginPath();
      ctx.moveTo(px - catRad * 0.8, py - catRad * 0.2);
      ctx.lineTo(px - catRad * 0.9, py - catRad * 1.2);
      ctx.lineTo(px - catRad * 0.2, py - catRad * 0.8);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(px + catRad * 0.8, py - catRad * 0.2);
      ctx.lineTo(px + catRad * 0.9, py - catRad * 1.2);
      ctx.lineTo(px + catRad * 0.2, py - catRad * 0.8);
      ctx.closePath();
      ctx.fill();

      // Red Hachimaki Ribbon
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(px - catRad * 0.9, py - catRad * 0.5, catRad * 1.8, catRad * 0.55);
      // Golden center sun on headband
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(px, py - catRad * 0.25, catRad * 0.25, 0, Math.PI * 2);
      ctx.fill();

      // Outline
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = isModal ? 1.2 : 0.8;
      ctx.stroke();

      // 10. Calligraphy Region Labels (on Expanded Modal only)
      if (isModal) {
        ctx.save();
        ctx.font = 'bold 9px "Cinzel", "Noto Serif JP", serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        const regions = [
          { name: 'MONTE NEVE', x: 8 * cellW, y: 11 * cellH, col: '#1e293b' },
          { name: 'BAMBUZAL', x: 30 * cellW, y: 3.5 * cellH, col: '#14532d' },
          { name: 'LAGO LÓTUS', x: 50 * cellW, y: 11 * cellH, col: '#0f766e' },
          { name: 'PALÁCIO ÁGUA', x: 8 * cellW, y: 26 * cellH, col: '#0369a1' },
          { name: 'VILA CENTRAL', x: 30 * cellW, y: 20 * cellH, col: '#78350f' },
          { name: 'CIDADE SKATE', x: 51 * cellW, y: 26 * cellH, col: '#581c87' },
          { name: 'DESERTO', x: 12 * cellW, y: 41 * cellH, col: '#78350f' },
          { name: 'CRATERA LAVA', x: 45 * cellW, y: 41 * cellH, col: '#7f1d1d' },
        ];

        regions.forEach((r) => {
          // Parchment glow under text for supreme readability
          ctx.fillStyle = 'rgba(254, 243, 199, 0.85)';
          ctx.fillText(r.name, r.x, r.y);
          ctx.fillStyle = r.col;
          ctx.fillText(r.name, r.x, r.y);
        });

        ctx.restore();
      }
    },
    [mapManager, chests, npcs, player, defeatedChampions]
  );

  // Render HUD Minimap
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawIslandMap(ctx, hudMapWidth, hudMapHeight, false);
  }, [drawIslandMap, hudMapWidth, hudMapHeight]);

  // Render Modal Fullscreen Map
  useEffect(() => {
    if (!showFullMap) return;
    const canvas = modalCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawIslandMap(ctx, canvas.width, canvas.height, true);
  }, [showFullMap, drawIslandMap]);

  // Calculate distance in steps from Lucky to selected champion
  const getDistanceText = (champ: ChampionMeta) => {
    const pCol = Math.floor(player.x / mapManager.TILE_SIZE);
    const pRow = Math.floor(player.y / mapManager.TILE_SIZE);
    const dx = champ.gridX - pCol;
    const dy = champ.gridY - pRow;
    const steps = Math.round(Math.hypot(dx, dy));

    let direction = '';
    if (dy < -2) direction += 'Norte';
    else if (dy > 2) direction += 'Sul';

    if (dx < -2) direction += (direction ? ' a ' : '') + 'Oeste';
    else if (dx > 2) direction += (direction ? ' a ' : '') + 'Leste';

    if (!direction) return 'Você está aqui!';
    return `${steps} passos a ${direction}`;
  };

  const scrollsCount = defeatedChampions.length;
  const openedChestsCount = chests.filter((c) => c.aberto).length;

  if (collapsed) {
    return (
      <button
        onClick={() => {
          Som.click();
          setCollapsed(false);
        }}
        className="absolute top-12 xs:top-14 sm:top-16 right-1.5 xs:right-2 sm:right-3 game-btn-stone rounded-2xl px-2.5 xs:px-3 py-1 xs:py-1.5 shadow-2xl flex items-center gap-1.5 select-none pointer-events-auto z-20 text-[8.5px] xs:text-[9px] sm:text-[10px] font-display text-amber-300 cursor-pointer border border-amber-500/80 hover:border-amber-300 tracking-wider transition-transform active:scale-95"
        style={{
          marginTop: 'env(safe-area-inset-top, 0px)',
          marginRight: 'env(safe-area-inset-right, 0px)',
        }}
        title="Abrir o Mapa da Ilha (Tecla M)"
      >
        <CompassRoseIcon size={14} className="text-amber-400" />
        <span>MAPA</span>
      </button>
    );
  }

  return (
    <>
      {/* 1. HUD Floating Minimap */}
      <aside
        className="absolute top-12 xs:top-14 sm:top-16 right-1.5 xs:right-2 sm:right-3 game-frame-wood rounded-xl sm:rounded-2xl p-1 xs:p-1.5 sm:p-2 shadow-2xl flex flex-col items-center gap-1 select-none pointer-events-auto z-20 border-2 border-amber-600/90 drop-shadow-[0_8px_24px_rgba(0,0,0,0.92)] transition-all"
        style={{
          marginTop: 'env(safe-area-inset-top, 0px)',
          marginRight: 'env(safe-area-inset-right, 0px)',
        }}
      >
        {/* Header with Title and Control Buttons */}
        <div className="flex items-center justify-between w-full px-1 gap-1">
          <span className="text-[8px] sm:text-[9.5px] font-display text-amber-300 tracking-wider flex items-center gap-1">
            <CompassRoseIcon size={12} className="text-amber-400" />
            <span>ILHA DAS FRAÇÕES</span>
          </span>
          <div className="flex items-center gap-1">
            <button
              onClick={() => {
                Som.click();
                setShowFullMap(true);
              }}
              className="game-btn-stone w-5 h-5 min-w-[20px] min-h-[20px] rounded-md flex items-center justify-center p-0 text-amber-200 hover:text-amber-100"
              title="Ampliar Carta Expedicionária Completa (Tecla M)"
            >
              <FullscreenIcon size={10} />
            </button>
            <button
              onClick={() => {
                Som.click();
                setCollapsed(true);
              }}
              className="game-btn-close w-5 h-5 min-w-[20px] min-h-[20px] flex items-center justify-center"
              title="Minimizar mapa"
            >
              <CloseCrossIcon size={8} className="text-amber-200" />
            </button>
          </div>
        </div>

        {/* Canvas framed with Japanese parchment border & Click-to-Expand tooltip */}
        <div
          onClick={() => {
            Som.click();
            setShowFullMap(true);
          }}
          className="relative border-2 border-amber-800/80 rounded-xl overflow-hidden shadow-inner bg-amber-100 cursor-pointer group"
          title="Clique para ver o Mapa Completo com detalhes de cada Campeão"
        >
          <canvas
            ref={canvasRef}
            width={hudMapWidth}
            height={hudMapHeight}
            className="block image-render-pixelated transition-transform group-hover:scale-[1.02]"
          />
          <div className="absolute inset-0 bg-amber-900/0 group-hover:bg-amber-900/20 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
            <span className="bg-slate-950/80 text-amber-200 text-[8px] font-display px-1.5 py-0.5 rounded-full border border-amber-500/80 shadow">
              AMPLIAR
            </span>
          </div>
        </div>

        {/* Diegetic Mini Legend */}
        <div className="flex items-center justify-between w-full px-1 text-[7px] sm:text-[8px] font-dialogue text-amber-200/90 font-bold tracking-wide">
          <div className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 bg-red-600 rounded-full inline-block border border-white" /> Lucky
          </div>
          <div className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 bg-yellow-400 rounded-full inline-block" /> Santuário
          </div>
          <div className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 bg-amber-600 rounded-full inline-block" /> Baú
          </div>
        </div>
      </aside>

      {/* 2. Grand Expedition Island Chart Modal (Modal Ampliado) */}
      {showFullMap && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/85 backdrop-blur-md animate-fade-in select-none">
          <div className="relative w-full max-w-4xl max-h-[95vh] flex flex-col game-frame-wood rounded-3xl p-3 sm:p-5 shadow-[0_25px_60px_rgba(0,0,0,0.95)] border-2 sm:border-4 border-amber-600 overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-amber-700/60 shrink-0">
              <div className="flex items-center gap-2">
                <CompassRoseIcon size={24} className="text-amber-400" />
                <div>
                  <h2 className="text-xs sm:text-base md:text-lg font-display text-amber-200 tracking-wider">
                    CARTA EXPEDICIONÁRIA DO ARQUIPÉLAGO
                  </h2>
                  <p className="text-[9px] sm:text-[11px] font-dialogue text-amber-300/80">
                    Explore os 7 Santuários Sagrados das Frações e conquiste os Pergaminhos
                  </p>
                </div>
              </div>

              {/* Exploration Stats Badges */}
              <div className="flex items-center gap-2">
                <div className="hidden xs:flex items-center gap-1.5 bg-amber-950/80 px-2.5 py-1 rounded-xl border border-amber-700/70 text-[9px] sm:text-[11px] text-amber-200 font-dialogue font-bold">
                  <SacredScrollIcon size={14} className="text-amber-400" />
                  <span>{scrollsCount} / 7 Pergaminhos</span>
                </div>
                <div className="hidden xs:flex items-center gap-1.5 bg-amber-950/80 px-2.5 py-1 rounded-xl border border-amber-700/70 text-[9px] sm:text-[11px] text-amber-200 font-dialogue font-bold">
                  <TreasureChestIcon size={14} className="text-amber-400" />
                  <span>{openedChestsCount} / 4 Baús</span>
                </div>
                <button
                  onClick={() => {
                    Som.click();
                    setShowFullMap(false);
                  }}
                  className="game-btn-close w-8 h-8 min-w-[32px] min-h-[32px] rounded-xl flex items-center justify-center cursor-pointer"
                  title="Fechar mapa (Esc)"
                >
                  <CloseCrossIcon size={13} className="text-amber-200" />
                </button>
              </div>
            </div>

            {/* Modal Body: Map Viewport + Champion Guide Rail */}
            <div className="flex-1 min-h-0 flex flex-col md:flex-row gap-3 overflow-y-auto">
              {/* Left/Center: High-Definition Illuminated Canvas */}
              <div className="flex-1 flex flex-col items-center justify-center bg-amber-950/40 rounded-2xl p-2 border border-amber-800/60 shadow-inner">
                <div className="relative border-2 border-amber-700/90 rounded-2xl overflow-hidden shadow-2xl bg-amber-100 max-w-full">
                  <canvas
                    ref={modalCanvasRef}
                    width={560}
                    height={420}
                    className="block w-full h-auto max-h-[50vh] md:max-h-[60vh] object-contain image-render-pixelated cursor-crosshair"
                  />
                  {/* Cardinal Compass Markers on Map Corners */}
                  <div className="absolute top-2 left-2 bg-amber-950/80 text-amber-300 font-display text-[9px] px-2 py-0.5 rounded-md border border-amber-600/70">
                    NORTE ↑
                  </div>
                  <div className="absolute bottom-2 left-2 bg-amber-950/80 text-amber-300 font-display text-[9px] px-2 py-0.5 rounded-md border border-amber-600/70">
                    SUL ↓
                  </div>
                  <div className="absolute top-2 right-2 bg-amber-950/80 text-amber-300 font-display text-[9px] px-2 py-0.5 rounded-md border border-amber-600/70">
                    LESTE →
                  </div>
                  <div className="absolute bottom-2 right-2 bg-amber-950/80 text-amber-300 font-display text-[9px] px-2 py-0.5 rounded-md border border-amber-600/70">
                    ← OESTE
                  </div>
                </div>
                <div className="mt-1.5 text-[8px] sm:text-[9.5px] text-amber-300/80 font-dialogue italic text-center">
                  Dica: Toque ou clique em qualquer campeão na lista ao lado para ver o desafio e a direção!
                </div>
              </div>

              {/* Right: Champion Shrines & Quests Explorer List */}
              <div className="w-full md:w-80 flex flex-col gap-2 shrink-0">
                <div className="flex items-center gap-1.5 px-1">
                  <ToriiGateIcon size={15} className="text-amber-400" />
                  <span className="text-[10px] sm:text-xs font-display text-amber-200 tracking-wider">
                    OS 7 SANTUÁRIOS DOS CAMPEÕES
                  </span>
                </div>

                <div className="flex-1 flex flex-col gap-1.5 overflow-y-auto pr-1 max-h-[35vh] md:max-h-[55vh]">
                  {CHAMPION_DETAILS.map((champ) => {
                    const isConquered = defeatedChampions.includes(champ.biome);
                    const isOni = champ.biome === 'LAVA';
                    const isLocked = isOni && defeatedChampions.length < 6;
                    const isSelected = selectedChampion?.biome === champ.biome;

                    return (
                      <div
                        key={champ.biome}
                        onClick={() => {
                          Som.click();
                          setSelectedChampion(champ);
                        }}
                        className={`p-2 rounded-xl border transition-all cursor-pointer flex flex-col gap-1 ${
                          isSelected
                            ? 'bg-amber-900/90 border-amber-400 shadow-md ring-1 ring-amber-300'
                            : 'bg-amber-950/60 border-amber-800/70 hover:bg-amber-900/50 hover:border-amber-600'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <div className="flex items-center gap-2 min-w-0">
                            <SportScrollIcon biome={champ.biome} size={18} />
                            <div className="min-w-0">
                              <span className="text-[10px] sm:text-xs font-display text-amber-100 truncate block">
                                {champ.name}
                              </span>
                              <span className="text-[8px] sm:text-[9px] font-dialogue text-amber-300/80 truncate block">
                                {champ.sport} • {champ.regionName}
                              </span>
                            </div>
                          </div>

                          {/* Status Badge */}
                          {isConquered ? (
                            <span className="shrink-0 bg-green-950/90 text-green-300 border border-green-500/80 px-2 py-0.5 rounded-full text-[8px] sm:text-[9px] font-display font-bold flex items-center gap-1">
                              <CheckSealIcon size={10} color="#22c55e" />
                              <span>CONQUISTADO</span>
                            </span>
                          ) : isLocked ? (
                            <span className="shrink-0 bg-red-950/90 text-red-300 border border-red-500/80 px-2 py-0.5 rounded-full text-[8px] sm:text-[9px] font-display font-bold">
                              SELADO (6/6)
                            </span>
                          ) : (
                            <span className="shrink-0 bg-amber-900/80 text-amber-300 border border-amber-500/80 px-2 py-0.5 rounded-full text-[8px] sm:text-[9px] font-display font-bold flex items-center gap-1 animate-pulse">
                              <GoldenSparkleIcon size={9} className="text-amber-400" />
                              <span>DISPONÍVEL</span>
                            </span>
                          )}
                        </div>

                        {/* Fractional Principle Knowledge */}
                        <div className="text-[8px] sm:text-[9.5px] font-dialogue text-amber-200/90 flex items-center gap-1 mt-0.5">
                          <span className="text-amber-400 font-bold">Fração:</span>
                          <span className="truncate">{champ.mathSkill}</span>
                        </div>

                        {/* Navigation Distance to Lucky */}
                        <div className="text-[7.5px] sm:text-[8.5px] font-dialogue text-amber-300/70 flex items-center justify-between pt-0.5 border-t border-amber-800/40">
                          <span className="flex items-center gap-1">
                            <LuckyPawIcon size={9} className="text-amber-400" />
                            <span>Distância: {getDistanceText(champ)}</span>
                          </span>
                          <ToriiArrowEastIcon size={10} className="text-amber-400" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-between pt-2 mt-2 border-t border-amber-700/60 shrink-0 text-[8px] sm:text-[10px] text-amber-200/80 font-dialogue">
              <span className="flex items-center gap-1">
                <LuckyPawIcon size={12} className="text-amber-400" />
                <span>Posição do Gato Lucky: Marcador no centro com faixa vermelha</span>
              </span>
              <button
                onClick={() => {
                  Som.click();
                  setShowFullMap(false);
                }}
                className="game-btn-stone px-4 py-1 rounded-xl text-[9px] sm:text-[11px] font-display text-amber-200 hover:text-white"
              >
                VOLTAR AO JOGO
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
