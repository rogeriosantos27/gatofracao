/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef } from 'react';
import {
  AtmosphereEngine,
  LightingState,
} from './atmosphereEngine';
import {
  AtmosphereMode,
  BiomeId,
  BiomeType,
  PerformanceMode,
  TileType,
} from './types';

export interface UseWorldAtmosphereOptions {
  initialBiome?: BiomeId;
  isTouch: boolean;
  performanceMode: PerformanceMode;
  reducedMotion: boolean;
  atmosphereMode: AtmosphereMode;
}

export interface WorldAtmosphereController {
  engine: AtmosphereEngine;
  setBiome: (biomeId: BiomeId, immediateFastTravel?: boolean) => void;
  onFastTravel: (biomeId: BiomeId) => void;
  emitFootstep: (
    footX: number,
    footY: number,
    tile: TileType,
    dir: 'up' | 'down' | 'left' | 'right' | 'UP' | 'DOWN' | 'LEFT' | 'RIGHT',
    isDashing: boolean
  ) => void;
  emitGoldenStars: (worldX: number, worldY: number, count?: number, accentColor?: string) => void;
  emitPedestalStars: (championBiome: BiomeType) => void;
  getLightingState: () => LightingState;
}

/**
 * Hook React que encapsula o ciclo ambiental contínuo (Dia / Entardecer / Noite),
 * o Object Pool de partículas por bioma e os micro-efeitos de exploração sem causar
 * re-renderizações React a 60 FPS.
 */
export function useWorldAtmosphere({
  initialBiome = 'PRACA_CENTRAL',
  isTouch,
  performanceMode,
  reducedMotion,
  atmosphereMode,
}: UseWorldAtmosphereOptions): WorldAtmosphereController {
  const engineRef = useRef<AtmosphereEngine | null>(null);
  if (!engineRef.current) {
    engineRef.current = new AtmosphereEngine({
      initialBiome,
      isMobile: isTouch,
      performanceMode,
    });
  }

  useEffect(() => {
    engineRef.current?.configure({
      isMobile: isTouch,
      performanceMode,
      reducedMotion,
      atmosphereMode,
    });
  }, [isTouch, performanceMode, reducedMotion, atmosphereMode]);

  const setBiome = useCallback((biomeId: BiomeId, immediateFastTravel = false) => {
    engineRef.current?.setBiome(biomeId, immediateFastTravel);
  }, []);

  const onFastTravel = useCallback((biomeId: BiomeId) => {
    engineRef.current?.setBiome(biomeId, true);
  }, []);

  const emitFootstep = useCallback(
    (
      footX: number,
      footY: number,
      tile: TileType,
      dir: 'up' | 'down' | 'left' | 'right' | 'UP' | 'DOWN' | 'LEFT' | 'RIGHT',
      isDashing: boolean
    ) => {
      engineRef.current?.emitFootstep(footX, footY, tile, dir, isDashing);
    },
    []
  );

  const emitGoldenStars = useCallback(
    (worldX: number, worldY: number, count?: number, accentColor?: string) => {
      engineRef.current?.emitGoldenStars(worldX, worldY, count, accentColor);
    },
    []
  );

  const emitPedestalStars = useCallback((championBiome: BiomeType) => {
    engineRef.current?.emitPedestalStars(championBiome);
  }, []);

  const getLightingState = useCallback((): LightingState => {
    return engineRef.current!.getLightingState();
  }, []);

  return useMemo(
    () => ({
      engine: engineRef.current!,
      setBiome,
      onFastTravel,
      emitFootstep,
      emitGoldenStars,
      emitPedestalStars,
      getLightingState,
    }),
    [setBiome, onFastTravel, emitFootstep, emitGoldenStars, emitPedestalStars, getLightingState]
  );
}
