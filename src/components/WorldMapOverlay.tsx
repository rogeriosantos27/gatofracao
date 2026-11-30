/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BiomeId, VillagerDefinition } from '../types';
import {
  CHAMPION_SCROLLS,
  WORLD_BIOME_SPECS,
  WorldBiomeSpec,
  useGameState,
} from '../useGameState';
import { ISLAND_VILLAGERS } from '../islandVillagers';
import { Som } from '../sound';
import { triggerHaptic } from '../useResponsiveViewport';
import {
  CheckSealIcon,
  CloseCrossIcon,
  CompassRoseIcon,
  GoldenSparkleIcon,
  SacredScrollIcon,
  SportScrollIcon,
  TrophyChaliceIcon,
} from './GameIcons';

export interface WorldMapOverlayProps {
  currentBiomeId: BiomeId;
  onClose: () => void;
  onFastTravel: (biomeId: BiomeId) => void;
}

function getVillagersForBiomeId(biomeId: BiomeId): VillagerDefinition[] {
  switch (biomeId) {
    case 'PRACA_CENTRAL':
      return ISLAND_VILLAGERS.filter((v) => v.biome === 'VILA');
    case 'FLORESTA_DE_BAMBU':
      return ISLAND_VILLAGERS.filter((v) => v.biome === 'BAMBU');
    case 'CIDADE_TANOOKI':
      return ISLAND_VILLAGERS.filter((v) => v.biome === 'CIDADE_SKATE');
    case 'MONTANHA_NEVADA':
      return ISLAND_VILLAGERS.filter((v) => v.biome === 'NEVE');
    case 'CAMPO_DE_LAVA':
      return ISLAND_VILLAGERS.filter((v) => v.biome === 'LAVA');
    case 'PRAIA_DO_ARQUEIRO':
      return ISLAND_VILLAGERS.filter(
        (v) => v.biome === 'LAGO_LOTUS' && v.biomeLabel === 'Praia do Arqueiro'
      );
    case 'LAGO_DE_LOTUS':
      return ISLAND_VILLAGERS.filter(
        (v) =>
          (v.biome === 'LAGO_LOTUS' && v.biomeLabel !== 'Praia do Arqueiro') ||
          v.biome === 'PALACIO_AGUA'
      );
    case 'COSTA_TROPICAL':
      return ISLAND_VILLAGERS.filter((v) => v.biome === 'DESERTO');
    default:
      return [];
  }
}

/** Ícones miniatura pixel-art 16-bits característicos de cada uma das 8 regiões */
const BiomePixelIcon: React.FC<{ biomeId: BiomeId; dimmed?: boolean }> = ({
  biomeId,
  dimmed = false,
}) => {
  const cls = `w-7 h-7 sm:w-8 sm:h-8 shrink-0 ${dimmed ? 'opacity-65 grayscale' : ''}`;
  switch (biomeId) {
    case 'PRACA_CENTRAL':
      return (
        <svg viewBox="0 0 16 16" className={cls} shapeRendering="crispEdges" aria-hidden="true">
          <rect x="2" y="3" width="12" height="2" fill="#dc2626" />
          <rect x="3" y="2" width="10" height="1" fill="#facc15" />
          <rect x="4" y="6" width="8" height="1" fill="#b91c1c" />
          <rect x="4" y="5" width="2" height="9" fill="#dc2626" />
          <rect x="10" y="5" width="2" height="9" fill="#dc2626" />
          <rect x="7" y="9" width="2" height="4" fill="#fde047" />
          <rect x="2" y="14" width="12" height="1" fill="#78350f" />
        </svg>
      );
    case 'FLORESTA_DE_BAMBU':
      return (
        <svg viewBox="0 0 16 16" className={cls} shapeRendering="crispEdges" aria-hidden="true">
          <rect x="3" y="3" width="2" height="11" fill="#16a34a" />
          <rect x="7" y="2" width="2" height="12" fill="#22c55e" />
          <rect x="11" y="4" width="2" height="10" fill="#15803d" />
          <rect x="3" y="7" width="2" height="1" fill="#bbf7d0" />
          <rect x="7" y="6" width="2" height="1" fill="#bbf7d0" />
          <rect x="7" y="10" width="2" height="1" fill="#bbf7d0" />
          <rect x="5" y="3" width="2" height="2" fill="#4ade80" />
          <rect x="9" y="5" width="2" height="2" fill="#86efac" />
          <rect x="2" y="14" width="12" height="1" fill="#14532d" />
        </svg>
      );
    case 'CIDADE_TANOOKI':
      return (
        <svg viewBox="0 0 16 16" className={cls} shapeRendering="crispEdges" aria-hidden="true">
          <rect x="2" y="5" width="12" height="2" fill="#7c3aed" />
          <rect x="4" y="3" width="8" height="2" fill="#a855f7" />
          <rect x="7" y="1" width="2" height="2" fill="#facc15" />
          <rect x="4" y="7" width="8" height="7" fill="#4c1d95" />
          <rect x="5" y="8" width="2" height="3" fill="#fde047" />
          <rect x="9" y="8" width="2" height="3" fill="#f97316" />
          <rect x="7" y="11" width="2" height="3" fill="#fb7185" />
          <rect x="2" y="14" width="12" height="1" fill="#1e1b4b" />
        </svg>
      );
    case 'MONTANHA_NEVADA':
      return (
        <svg viewBox="0 0 16 16" className={cls} shapeRendering="crispEdges" aria-hidden="true">
          <rect x="7" y="2" width="2" height="2" fill="#ffffff" />
          <rect x="5" y="4" width="6" height="2" fill="#f1f5f9" />
          <rect x="4" y="6" width="8" height="2" fill="#bae6fd" />
          <rect x="3" y="8" width="10" height="3" fill="#38bdf8" />
          <rect x="2" y="11" width="12" height="3" fill="#0284c7" />
          <rect x="7" y="6" width="2" height="2" fill="#e0f2fe" />
          <rect x="2" y="14" width="12" height="1" fill="#0c4a6e" />
        </svg>
      );
    case 'CAMPO_DE_LAVA':
      return (
        <svg viewBox="0 0 16 16" className={cls} shapeRendering="crispEdges" aria-hidden="true">
          <rect x="5" y="3" width="6" height="2" fill="#f97316" />
          <rect x="6" y="1" width="4" height="2" fill="#fde047" />
          <rect x="4" y="5" width="8" height="3" fill="#451a03" />
          <rect x="3" y="8" width="10" height="6" fill="#292524" />
          <rect x="7" y="5" width="2" height="6" fill="#ef4444" />
          <rect x="6" y="11" width="4" height="3" fill="#fb923c" />
          <rect x="2" y="14" width="12" height="1" fill="#1c1917" />
        </svg>
      );
    case 'LAGO_DE_LOTUS':
      return (
        <svg viewBox="0 0 16 16" className={cls} shapeRendering="crispEdges" aria-hidden="true">
          <rect x="2" y="10" width="12" height="4" fill="#0891b2" />
          <rect x="3" y="11" width="10" height="2" fill="#22d3ee" />
          <rect x="4" y="9" width="8" height="2" fill="#16a34a" />
          <rect x="6" y="4" width="4" height="5" fill="#f472b6" />
          <rect x="5" y="6" width="6" height="3" fill="#fbcfe8" />
          <rect x="7" y="3" width="2" height="2" fill="#fef08a" />
        </svg>
      );
    case 'PRAIA_DO_ARQUEIRO':
      return (
        <svg viewBox="0 0 16 16" className={cls} shapeRendering="crispEdges" aria-hidden="true">
          <rect x="8" y="2" width="1" height="9" fill="#78350f" />
          <rect x="5" y="3" width="3" height="6" fill="#fef9c3" />
          <rect x="9" y="4" width="3" height="5" fill="#fde047" />
          <rect x="3" y="10" width="10" height="2" fill="#b45309" />
          <rect x="2" y="12" width="12" height="2" fill="#0284c7" />
          <rect x="4" y="14" width="8" height="1" fill="#facc15" />
        </svg>
      );
    case 'COSTA_TROPICAL':
    default:
      return (
        <svg viewBox="0 0 16 16" className={cls} shapeRendering="crispEdges" aria-hidden="true">
          <rect x="10" y="2" width="3" height="2" fill="#fef08a" />
          <rect x="10" y="4" width="3" height="8" fill="#f8fafc" />
          <rect x="10" y="6" width="3" height="2" fill="#ef4444" />
          <rect x="3" y="5" width="6" height="4" fill="#16a34a" />
          <rect x="4" y="4" width="4" height="2" fill="#4ade80" />
          <rect x="5" y="9" width="2" height="4" fill="#92400e" />
          <rect x="2" y="13" width="12" height="2" fill="#facc15" />
        </svg>
      );
  }
};

/** Sprite pixel-art animado pulsante de Lucky para indicar posição atual no mapa */
const LuckyMapMarkerSprite: React.FC = () => (
  <svg
    viewBox="0 0 16 16"
    className="w-6 h-6 drop-shadow-[0_2px_3px_rgba(0,0,0,0.95)]"
    shapeRendering="crispEdges"
    aria-hidden="true"
  >
    <rect x="3" y="1" width="3" height="3" fill="#ea580c" />
    <rect x="10" y="1" width="3" height="3" fill="#1e293b" />
    <rect x="2" y="4" width="12" height="9" fill="#ffffff" />
    <rect x="9" y="4" width="4" height="4" fill="#ea580c" />
    <rect x="2" y="6" width="12" height="2" fill="#dc2626" />
    <rect x="7" y="6" width="2" height="2" fill="#facc15" />
    <rect x="5" y="9" width="2" height="2" fill="#047857" />
    <rect x="9" y="9" width="2" height="2" fill="#047857" />
    <rect x="7" y="11" width="2" height="1" fill="#fb7185" />
  </svg>
);

/** Cadeado pixel-art 16-bits para regiões sob névoa */
const PixelLockBadge: React.FC = () => (
  <svg viewBox="0 0 10 10" className="w-3 h-3" shapeRendering="crispEdges" aria-hidden="true">
    <rect x="3" y="1" width="4" height="3" fill="#cbd5e1" />
    <rect x="4" y="2" width="2" height="2" fill="#0f172a" />
    <rect x="2" y="4" width="6" height="5" fill="#94a3b8" />
    <rect x="4" y="6" width="2" height="2" fill="#1e293b" />
  </svg>
);

/** Desenha o mapa-múndi estilizado 16-bits em pergaminho náutico sobre oceano animado */
function renderPixelWorldChart(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  timeSec: number,
  visitedSet: Set<BiomeId>,
  freeRoamUnlocked: boolean
) {
  ctx.imageSmoothingEnabled = false;

  // 1. Oceano 16-bits com ondas animadas
  ctx.fillStyle = '#0c4a6e';
  ctx.fillRect(0, 0, w, h);

  // Faixas sutis de profundidade oceânica
  ctx.fillStyle = '#075985';
  ctx.fillRect(10, 10, w - 20, h - 20);
  ctx.fillStyle = '#0369a1';
  ctx.fillRect(22, 18, w - 44, h - 36);

  // Ondas pixeladas animadas no mar
  const waveOffset = Math.floor(timeSec * 3) % 16;
  for (let wy = 14; wy < h - 12; wy += 18) {
    for (let wx = 12 + ((wy * 7) % 24); wx < w - 18; wx += 36) {
      const animX = wx + ((waveOffset + wy) % 8 > 3 ? 2 : 0);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(animX, wy, 6, 2);
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(animX + 2, wy - 1, 2, 1);
    }
  }

  // Grelha náutica subtil (latitudes / longitudes)
  ctx.fillStyle = 'rgba(254, 240, 138, 0.12)';
  for (let gx = 40; gx < w; gx += 48) {
    ctx.fillRect(gx, 8, 1, h - 16);
  }
  for (let gy = 36; gy < h; gy += 48) {
    ctx.fillRect(8, gy, w - 16, 1);
  }

  // 2. Silhueta pixel-art da Ilha (água rasa turquesa + praia dourada + pergaminho/terreno)
  const cx = Math.floor(w * 0.5);
  const cy = Math.floor(h * 0.5);

  const drawIslandBlob = (
    rx: number,
    ry: number,
    fill: string,
    pixelStep: number
  ) => {
    ctx.fillStyle = fill;
    for (let py = cy - ry - 12; py <= cy + ry + 12; py += pixelStep) {
      for (let px = cx - rx - 16; px <= cx + rx + 16; px += pixelStep) {
        const dx = (px - cx) / rx;
        const dy = (py - cy) / ry;
        const ang = Math.atan2(dy, dx);
        const wobble =
          Math.sin(ang * 3 + 0.4) * 0.08 +
          Math.cos(ang * 5 - 0.7) * 0.05 +
          Math.sin(ang * 7) * 0.03;
        if (Math.hypot(dx, dy) <= 1 + wobble) {
          ctx.fillRect(px, py, pixelStep, pixelStep);
        }
      }
    }
  };

  drawIslandBlob(154, 102, '#0284c7', 4);
  drawIslandBlob(146, 95, '#14b8a6', 4);
  drawIslandBlob(138, 88, '#facc15', 4);
  drawIslandBlob(130, 82, '#e8d5a7', 4);

  // 3. Manchas regionais estilizadas em pixel-art para cada bioma
  // Floresta de Bambu (Noroeste)
  ctx.fillStyle = '#4ade80';
  ctx.fillRect(54, 34, 58, 36);
  ctx.fillStyle = '#16a34a';
  ctx.fillRect(62, 40, 44, 24);
  // Caules de bambu miniatura
  ctx.fillStyle = '#14532d';
  ctx.fillRect(66, 44, 2, 16);
  ctx.fillRect(74, 42, 2, 18);
  ctx.fillRect(92, 46, 2, 14);

  // Cidade Tanooki (Norte/Leste)
  ctx.fillStyle = '#c4b5fd';
  ctx.fillRect(148, 28, 64, 30);
  ctx.fillStyle = '#7c3aed';
  ctx.fillRect(160, 34, 40, 18);
  ctx.fillStyle = '#fde047';
  ctx.fillRect(168, 38, 4, 4);
  ctx.fillRect(188, 38, 4, 4);

  // Montanha Nevada (Nordeste)
  ctx.fillStyle = '#bae6fd';
  ctx.fillRect(236, 34, 62, 38);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(252, 36, 30, 22);
  ctx.fillStyle = '#e0f2fe';
  ctx.fillRect(262, 30, 12, 8);

  // Lago de Lótus (Leste)
  ctx.fillStyle = '#22d3ee';
  ctx.fillRect(250, 96, 56, 42);
  ctx.fillStyle = '#0891b2';
  ctx.fillRect(258, 104, 40, 26);
  ctx.fillStyle = '#16a34a';
  ctx.fillRect(266, 112, 8, 6);
  ctx.fillRect(284, 118, 8, 6);
  ctx.fillStyle = '#f472b6';
  ctx.fillRect(268, 110, 4, 3);

  // Costa Tropical (Sul)
  ctx.fillStyle = '#fde68a';
  ctx.fillRect(146, 166, 76, 34);
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(156, 174, 54, 20);
  ctx.fillStyle = '#15803d';
  ctx.fillRect(162, 176, 14, 10);
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(200, 174, 4, 12);

  // Campo de Lava (Sudoeste)
  ctx.fillStyle = '#78350f';
  ctx.fillRect(60, 152, 62, 40);
  ctx.fillStyle = '#451a03';
  ctx.fillRect(68, 160, 46, 26);
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(84, 168, 12, 10);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(88, 170, 4, 4);

  // Praia do Arqueiro (Oeste)
  ctx.fillStyle = '#fde047';
  ctx.fillRect(42, 96, 52, 40);
  ctx.fillStyle = '#0284c7';
  ctx.fillRect(40, 108, 16, 18);
  ctx.fillStyle = '#b45309';
  ctx.fillRect(60, 112, 14, 6);

  // Praça Central (Centro)
  ctx.fillStyle = '#fef3c7';
  ctx.fillRect(cx - 26, cy - 18, 52, 36);
  ctx.fillStyle = '#d97706';
  ctx.fillRect(cx - 26, cy - 18, 52, 2);
  ctx.fillRect(cx - 26, cy + 16, 52, 2);
  ctx.fillRect(cx - 26, cy - 18, 2, 36);
  ctx.fillRect(cx + 24, cy - 18, 2, 36);

  // 4. Trilhas cartográficas pontilhadas ligando a Praça Central aos 7 biomas
  const centerSpec = WORLD_BIOME_SPECS[0];
  const x0 = centerSpec.mapPos.x * w;
  const y0 = centerSpec.mapPos.y * h;

  for (const spec of WORLD_BIOME_SPECS) {
    if (spec.id === 'PRACA_CENTRAL') continue;
    const x1 = spec.mapPos.x * w;
    const y1 = spec.mapPos.y * h;
    const unlocked = freeRoamUnlocked || visitedSet.has(spec.id);
    const steps = 14;
    for (let s = 2; s < steps - 1; s++) {
      if (s % 2 === 1) continue;
      const px = Math.round(x0 + ((x1 - x0) * s) / steps);
      const py = Math.round(y0 + ((y1 - y0) * s) / steps);
      ctx.fillStyle = unlocked ? '#78350f' : 'rgba(120, 53, 15, 0.35)';
      ctx.fillRect(px - 1, py - 1, 3, 3);
    }
  }

  // 5. Névoa suave pixelada sobre biomas ainda não descobertos
  for (const spec of WORLD_BIOME_SPECS) {
    if (freeRoamUnlocked || visitedSet.has(spec.id)) continue;
    const nx = Math.round(spec.mapPos.x * w);
    const ny = Math.round(spec.mapPos.y * h);
    const drift = Math.round(Math.sin(timeSec * 1.6 + nx) * 2);
    ctx.fillStyle = 'rgba(226, 232, 240, 0.58)';
    ctx.fillRect(nx - 24 + drift, ny - 14, 48, 28);
    ctx.fillStyle = 'rgba(241, 245, 249, 0.72)';
    ctx.fillRect(nx - 18 - drift, ny - 18, 36, 20);
  }

  // 6. Moldura interna náutica em latão/tinta sépia
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 2;
  ctx.strokeRect(5, 5, w - 10, h - 10);
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
  ctx.lineWidth = 1;
  ctx.strokeRect(8, 8, w - 16, h - 16);
}

export const WorldMapOverlay: React.FC<WorldMapOverlayProps> = ({
  currentBiomeId,
  onClose,
  onFastTravel,
}) => {
  const {
    visitedBiomes,
    freeRoamUnlocked,
    unlockedScrolls,
    completedQuests,
    settings,
  } = useGameState();
  const reducedMotion = settings.accessibility.reducedMotion;

  const [selectedBiomeId, setSelectedBiomeId] = useState<BiomeId>(currentBiomeId);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const visitedSet = useMemo(() => new Set<BiomeId>(visitedBiomes), [visitedBiomes]);

  const selectedSpec: WorldBiomeSpec = useMemo(
    () => WORLD_BIOME_SPECS.find((b) => b.id === selectedBiomeId) ?? WORLD_BIOME_SPECS[0],
    [selectedBiomeId]
  );

  const selectNode = useCallback(
    (id: BiomeId) => {
      if (id === selectedBiomeId) return;
      Som.mapNodeBlip();
      triggerHaptic(8, reducedMotion);
      setSelectedBiomeId(id);
    },
    [selectedBiomeId, reducedMotion]
  );

  const canFastTravelTo = useCallback(
    (id: BiomeId) => {
      if (id === currentBiomeId) return false;
      return freeRoamUnlocked || visitedSet.has(id);
    },
    [currentBiomeId, freeRoamUnlocked, visitedSet]
  );

  const triggerTravel = useCallback(
    (id: BiomeId) => {
      if (!canFastTravelTo(id)) {
        Som.buzzer();
        return;
      }
      Som.fastTravelTeleport();
      triggerHaptic(16, reducedMotion);
      onFastTravel(id);
    },
    [canFastTravelTo, onFastTravel, reducedMotion]
  );

  // Renderiza o canvas 16-bits do mapa-múndi com animação leve de mar e névoa
  useEffect(() => {
    const draw = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      renderPixelWorldChart(
        ctx,
        canvas.width,
        canvas.height,
        Date.now() / 1000,
        visitedSet,
        freeRoamUnlocked
      );
    };
    draw();
    const timer = window.setInterval(draw, 180);
    return () => window.clearInterval(timer);
  }, [visitedSet, freeRoamUnlocked]);

  // Navegação por teclado: Setas / WASD entre nós, Enter para viajar, Esc / M para fechar
  useEffect(() => {
    const moveSpatial = (dirX: number, dirY: number) => {
      const cur = selectedSpec.mapPos;
      let bestId: BiomeId | null = null;
      let bestScore = Infinity;

      for (const candidate of WORLD_BIOME_SPECS) {
        if (candidate.id === selectedBiomeId) continue;
        const dx = candidate.mapPos.x - cur.x;
        const dy = candidate.mapPos.y - cur.y;
        const dot = dx * dirX + dy * dirY;
        if (dot <= 0.04) continue;
        const dist = Math.hypot(dx, dy);
        // Penaliza desalinhamento lateral para escolher o nó mais natural na direção da seta
        const perp = Math.abs(dx * dirY - dy * dirX);
        const score = dist + perp * 1.45;
        if (score < bestScore) {
          bestScore = score;
          bestId = candidate.id;
        }
      }

      if (bestId) {
        selectNode(bestId);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (e.key === 'Escape' || k === 'm') {
        e.preventDefault();
        e.stopPropagation();
        Som.click();
        onClose();
        return;
      }
      if (e.key === 'ArrowUp' || k === 'w') {
        e.preventDefault();
        moveSpatial(0, -1);
      } else if (e.key === 'ArrowDown' || k === 's') {
        e.preventDefault();
        moveSpatial(0, 1);
      } else if (e.key === 'ArrowLeft' || k === 'a') {
        e.preventDefault();
        moveSpatial(-1, 0);
      } else if (e.key === 'ArrowRight' || k === 'd') {
        e.preventDefault();
        moveSpatial(1, 0);
      } else if (e.key === 'Enter') {
        const activeTag = document.activeElement?.tagName.toLowerCase();
        // Se foco estiver num botão de viagem ou nó de mapa, Enter confirma viagem rápida
        if (activeTag !== 'button' || document.activeElement?.getAttribute('data-map-node') === 'true') {
          e.preventDefault();
          if (canFastTravelTo(selectedBiomeId)) {
            triggerTravel(selectedBiomeId);
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown, { capture: true });
    return () => window.removeEventListener('keydown', handleKeyDown, { capture: true });
  }, [
    selectedBiomeId,
    selectedSpec,
    selectNode,
    canFastTravelTo,
    triggerTravel,
    onClose,
  ]);

  const selectedVillagers = useMemo(
    () => getVillagersForBiomeId(selectedSpec.id),
    [selectedSpec.id]
  );
  const selectedTrophiesDone = useMemo(
    () => selectedVillagers.filter((v) => completedQuests.includes(v.questId)).length,
    [selectedVillagers, completedQuests]
  );
  const selectedChampion = useMemo(
    () =>
      selectedSpec.scrollId
        ? CHAMPION_SCROLLS.find((s) => s.id === selectedSpec.scrollId) ?? null
        : null,
    [selectedSpec.scrollId]
  );
  const isChampionScrollConquered = Boolean(
    selectedChampion && unlockedScrolls.includes(selectedChampion.id)
  );
  const isSelectedUnlocked = freeRoamUnlocked || visitedSet.has(selectedSpec.id);
  const isCurrentBiome = selectedSpec.id === currentBiomeId;
  const totalVisitedCount = freeRoamUnlocked ? WORLD_BIOME_SPECS.length : visitedSet.size;

  return (
    <div
      className="fixed inset-0 z-[72] bg-slate-950/90 backdrop-blur-[3px] flex items-center justify-center p-2 sm:p-4 select-none"
      role="dialog"
      aria-modal="true"
      aria-labelledby="world-map-title"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Moldura de Pergaminho Náutico & Madeira 16-bits */}
      <div className="relative w-full max-w-5xl max-h-[94vh] flex flex-col bg-[#1b120b] border-4 border-[#d97706] shadow-[0_0_0_3px_#451a03,0_24px_64px_rgba(0,0,0,0.95)] p-3 sm:p-4 text-amber-100 overflow-hidden">
        {/* Cabeçalho */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b-2 border-amber-700/70 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 bg-amber-950 border-2 border-amber-400 flex items-center justify-center shrink-0">
              <CompassRoseIcon size={20} className="text-amber-300" />
            </div>
            <div className="min-w-0">
              <div className="font-pixel text-[8px] sm:text-[9px] text-amber-300 tracking-wider">
                Carta Náutica · Ilha dos Campeões
              </div>
              <h2
                id="world-map-title"
                className="font-display text-sm sm:text-lg text-white tracking-wide truncate"
              >
                Mapa-Múndi &amp; Viagem Rápida
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden sm:flex items-center gap-3 text-xs font-dialogue text-amber-200 tabular-nums">
              <span>
                Regiões: <strong className="text-amber-300">{totalVisitedCount}/8</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Pergaminhos: <strong className="text-emerald-300">{unlockedScrolls.length}/7</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Troféus: <strong className="text-yellow-300">{completedQuests.length}/{ISLAND_VILLAGERS.length}</strong>
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                Som.click();
                onClose();
              }}
              className="min-w-[44px] min-h-[44px] bg-stone-900 hover:bg-stone-800 border-2 border-amber-400/75 flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-yellow-300"
              title="Fechar Mapa (Esc ou M)"
              aria-label="Fechar Mapa"
            >
              <CloseCrossIcon size={15} className="text-amber-200" />
            </button>
          </div>
        </div>

        {/* Corpo: Mapa 16-bits + Cartão Lateral do Bioma */}
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row gap-3 pt-3 overflow-y-auto">
          {/* Mapa Náutico Pixel-Art Interativo */}
          <div className="flex-1 min-w-0 flex flex-col justify-between bg-[#2b1d12] border-2 border-amber-700/80 p-2 sm:p-3">
            <div className="relative w-full aspect-[360/250] bg-[#0c4a6e] border-2 border-[#78350f] overflow-hidden shadow-inner">
              <canvas
                ref={canvasRef}
                width={360}
                height={250}
                className="block w-full h-full object-fill"
                style={{ imageRendering: 'pixelated' }}
              />

              {/* Bússolas / Marcadores Cardeais nos 4 Cantos */}
              <div
                className="absolute top-1.5 left-1.5 px-1.5 py-0.5 bg-[#1b120b]/90 border border-amber-400/70 font-pixel text-[8px] text-amber-200 pointer-events-none flex items-center gap-1"
                aria-hidden="true"
              >
                <CompassRoseIcon size={10} className="text-amber-300" />
                <span>N</span>
              </div>
              <div
                className="absolute top-1.5 right-1.5 px-1.5 py-0.5 bg-[#1b120b]/90 border border-amber-400/70 font-pixel text-[8px] text-amber-200 pointer-events-none"
                aria-hidden="true"
              >
                L
              </div>
              <div
                className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 bg-[#1b120b]/90 border border-amber-400/70 font-pixel text-[8px] text-amber-200 pointer-events-none"
                aria-hidden="true"
              >
                O
              </div>
              <div
                className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 bg-[#1b120b]/90 border border-amber-400/70 font-pixel text-[8px] text-amber-200 pointer-events-none flex items-center gap-1"
                aria-hidden="true"
              >
                <span>S</span>
                <CompassRoseIcon size={10} className="text-amber-300" />
              </div>

              {/* 8 Nós Interativos das Regiões */}
              {WORLD_BIOME_SPECS.map((spec) => {
                const isSelected = spec.id === selectedBiomeId;
                const isHere = spec.id === currentBiomeId;
                const isUnlocked = freeRoamUnlocked || visitedSet.has(spec.id);
                const champ = spec.scrollId
                  ? CHAMPION_SCROLLS.find((s) => s.id === spec.scrollId)
                  : null;
                const isScrollWon = champ ? unlockedScrolls.includes(champ.id) : false;

                return (
                  <button
                    key={spec.id}
                    type="button"
                    data-map-node="true"
                    onMouseEnter={() => selectNode(spec.id)}
                    onFocus={() => selectNode(spec.id)}
                    onClick={() => {
                      if (selectedBiomeId !== spec.id) {
                        selectNode(spec.id);
                      } else if (canFastTravelTo(spec.id)) {
                        triggerTravel(spec.id);
                      }
                    }}
                    style={{
                      left: `${spec.mapPos.x * 100}%`,
                      top: `${spec.mapPos.y * 100}%`,
                      borderColor: isSelected ? '#fde047' : isUnlocked ? spec.accentColor : '#64748b',
                    }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] px-1.5 py-1 flex flex-col items-center justify-center cursor-pointer transition-transform focus-visible:outline-2 focus-visible:outline-yellow-300 ${
                      isSelected ? 'z-20 scale-110' : 'z-10 hover:scale-105'
                    }`}
                    aria-label={`${spec.name} (${spec.compass})${isHere ? ' — Posição atual' : isUnlocked ? ' — Desbloqueado' : ' — Não descoberto'}`}
                  >
                    {/* Indicador pulsante da Lucky sobre o bioma ativo */}
                    {isHere && (
                      <div className="absolute -top-6 left-1/2 -translate-x-1/2 flex flex-col items-center pointer-events-none animate-bounce">
                        <LuckyMapMarkerSprite />
                      </div>
                    )}

                    {/* Moldura do Nó */}
                    <div
                      className={`relative w-10 h-10 sm:w-11 sm:h-11 border-2 flex items-center justify-center shadow-[0_3px_10px_rgba(0,0,0,0.85)] ${
                        isSelected
                          ? 'bg-[#2a1a0e] ring-2 ring-yellow-300/80'
                          : isUnlocked
                          ? 'bg-[#1b120b]/95'
                          : 'bg-slate-900/85'
                      }`}
                      style={{
                        borderColor: isSelected
                          ? '#facc15'
                          : isUnlocked
                          ? spec.accentColor
                          : '#64748b',
                      }}
                    >
                      <BiomePixelIcon biomeId={spec.id} dimmed={!isUnlocked} />

                      {/* Emblema de Pergaminho Conquistado ou Cadeado de Névoa */}
                      {isScrollWon && (
                        <span
                          className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-emerald-600 border border-white flex items-center justify-center"
                          title="Pergaminho Conquistado"
                        >
                          <CheckSealIcon size={10} color="#ffffff" />
                        </span>
                      )}
                      {!isUnlocked && (
                        <span
                          className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-slate-800 border border-slate-400 flex items-center justify-center"
                          title="Explora a pé para desbloquear"
                        >
                          <PixelLockBadge />
                        </span>
                      )}
                    </div>

                    {/* Rótulo legível do nó */}
                    <span
                      className={`mt-0.5 px-1.5 py-0.5 font-pixel text-[7px] sm:text-[7.5px] leading-none whitespace-nowrap border ${
                        isSelected
                          ? 'bg-amber-400 text-stone-950 border-white font-bold'
                          : isUnlocked
                          ? 'bg-[#120b06]/95 text-amber-100 border-amber-700/70'
                          : 'bg-slate-900/90 text-slate-300 border-slate-600'
                      }`}
                    >
                      {spec.name}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Legenda & Ajuda de Teclado */}
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[10px] font-dialogue text-amber-200/85">
              <div className="flex flex-wrap items-center gap-3">
                <span className="flex items-center gap-1">
                  <LuckyMapMarkerSprite />
                  <span>Lucky (Estás aqui)</span>
                </span>
                <span aria-hidden="true">·</span>
                <span className="flex items-center gap-1">
                  <CheckSealIcon size={12} color="#34d399" />
                  <span>Pergaminho Conquistado</span>
                </span>
                <span aria-hidden="true">·</span>
                <span className="flex items-center gap-1">
                  <PixelLockBadge />
                  <span>Bloqueado pela Névoa</span>
                </span>
              </div>
              <span className="text-[10px] text-amber-300/90 font-mono">
                Setas/WASD: Navegar · Enter: Viajar · Esc/M: Fechar
              </span>
            </div>
          </div>

          {/* Cartão Lateral do Bioma */}
          <aside className="w-full lg:w-80 shrink-0 bg-[#f3e4bd] text-stone-900 border-2 border-[#78350f] shadow-inner p-3.5 sm:p-4 flex flex-col justify-between gap-3">
            <div className="flex flex-col gap-3">
              {/* Cabeçalho do Bioma Selecionado */}
              <div className="flex items-start gap-3 pb-3 border-b border-amber-900/25">
                <div
                  className="w-12 h-12 bg-[#1c130b] border-2 flex items-center justify-center shrink-0"
                  style={{ borderColor: selectedSpec.accentColor }}
                >
                  <BiomePixelIcon biomeId={selectedSpec.id} dimmed={!isSelectedUnlocked} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-dialogue font-semibold text-amber-900/80">
                    {selectedSpec.compass} ·{' '}
                    {isCurrentBiome
                      ? 'Posição Atual'
                      : isSelectedUnlocked
                      ? freeRoamUnlocked && !visitedSet.has(selectedSpec.id)
                        ? 'Exploração Livre'
                        : 'Descoberto'
                      : 'Não Descoberto'}
                  </div>
                  <h3 className="font-display text-base sm:text-lg text-stone-950 leading-tight">
                    {selectedSpec.name}
                  </h3>
                </div>
              </div>

              <p className="text-xs font-dialogue text-stone-800 leading-relaxed">
                {selectedSpec.description}
              </p>

              {/* Tema Matemático Principal */}
              <div className="pb-2.5 border-b border-amber-900/20">
                <div className="text-[11px] font-dialogue font-bold text-amber-950 uppercase tracking-wide">
                  Tema Matemático Principal
                </div>
                <div className="mt-0.5 text-sm font-dialogue font-bold text-stone-950">
                  {selectedSpec.mathTheme}
                </div>
              </div>

              {/* Progresso das Mini-Missões da Região */}
              <div className="pb-2.5 border-b border-amber-900/20">
                <div className="flex items-center justify-between text-xs font-dialogue font-bold text-stone-900 mb-1.5">
                  <span className="flex items-center gap-1.5">
                    <TrophyChaliceIcon size={14} className="text-amber-700" />
                    <span>Progresso das Mini-Missões</span>
                  </span>
                  <span className="font-mono tabular-nums text-stone-950">
                    {selectedTrophiesDone}/{selectedVillagers.length} Troféus
                  </span>
                </div>
                <div className="w-full h-3 bg-amber-950/20 border border-amber-900/40 overflow-hidden">
                  <div
                    className="h-full bg-emerald-600 transition-all duration-200"
                    style={{
                      width: `${
                        selectedVillagers.length > 0
                          ? Math.round((selectedTrophiesDone / selectedVillagers.length) * 100)
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>

              {/* Estado do Pergaminho do Campeão */}
              <div>
                <div className="text-[11px] font-dialogue font-bold text-amber-950 uppercase tracking-wide mb-1.5">
                  {selectedChampion ? 'Pergaminho do Campeão' : 'Altar dos 7 Pergaminhos'}
                </div>

                {selectedChampion ? (
                  <div className="flex items-center gap-3 p-2.5 bg-[#e6d09c] border border-amber-900/35">
                    <div
                      className={`w-10 h-10 bg-[#1b120b] border flex items-center justify-center shrink-0 ${
                        isChampionScrollConquered
                          ? 'border-amber-400'
                          : 'border-stone-600'
                      }`}
                    >
                      <div
                        className={
                          isChampionScrollConquered
                            ? ''
                            : 'grayscale brightness-0 invert opacity-30'
                        }
                      >
                        <SportScrollIcon
                          biome={selectedChampion.biome}
                          size={22}
                          accentColor={selectedChampion.accentColor}
                        />
                      </div>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-display font-bold text-stone-950 truncate">
                        {selectedChampion.championName} · {selectedChampion.sport}
                      </div>
                      <div className="text-xs font-dialogue text-stone-800 truncate">
                        {selectedChampion.title}
                      </div>
                      <div
                        className={`text-[11px] font-dialogue font-bold mt-0.5 flex items-center gap-1 ${
                          isChampionScrollConquered ? 'text-emerald-800' : 'text-amber-900'
                        }`}
                      >
                        {isChampionScrollConquered ? (
                          <>
                            <CheckSealIcon size={12} color="#065f46" />
                            <span>Pergaminho Conquistado</span>
                          </>
                        ) : (
                          <>
                            <GoldenSparkleIcon size={12} className="text-amber-700" />
                            <span>Pendente na Arena</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-3 p-2.5 bg-[#e6d09c] border border-amber-900/35">
                    <div className="w-10 h-10 bg-[#1b120b] border border-amber-500 flex items-center justify-center shrink-0">
                      <SacredScrollIcon size={20} className="text-amber-300" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-display font-bold text-stone-950">
                        Santuário Central
                      </div>
                      <div className="text-xs font-dialogue text-stone-800 tabular-nums">
                        {unlockedScrolls.length}/7 Pergaminhos acesos
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Ação de Viagem Rápida */}
            <div className="pt-2 border-t border-amber-900/25 flex flex-col gap-2">
              {!isSelectedUnlocked && (
                <div className="flex items-center gap-2 text-xs font-dialogue font-semibold text-stone-800 bg-slate-200/80 border border-slate-500/50 px-2.5 py-2">
                  <PixelLockBadge />
                  <span>Explora a pé para desbloquear viagem rápida</span>
                </div>
              )}

              {isCurrentBiome ? (
                <div className="w-full min-h-[44px] py-2.5 px-4 bg-amber-900/15 border-2 border-amber-800/50 flex items-center justify-center text-center font-pixel text-[9px] text-amber-950">
                  ESTÁS AQUI
                </div>
              ) : isSelectedUnlocked ? (
                <button
                  type="button"
                  onClick={() => triggerTravel(selectedSpec.id)}
                  className="w-full min-h-[44px] py-2.5 px-4 bg-emerald-700 hover:bg-emerald-600 active:translate-y-[1px] text-white border-2 border-stone-950 shadow-[0_3px_0_#064e3b] font-pixel text-[9.5px] tracking-wide cursor-pointer focus-visible:outline-2 focus-visible:outline-yellow-300"
                >
                  VIAJAR AGORA
                </button>
              ) : (
                <button
                  type="button"
                  disabled
                  className="w-full min-h-[44px] py-2.5 px-4 bg-stone-400/70 text-stone-700 border-2 border-stone-500 font-pixel text-[8.5px] cursor-not-allowed"
                >
                  EXPLORA A PÉ PARA VIAJAR
                </button>
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
