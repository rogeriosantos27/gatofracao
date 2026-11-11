/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useState, useCallback, useEffect } from 'react';
import { PauseSlatIcon, LuckyPawIcon, PotionFlaskIcon } from './GameIcons';

interface TouchControlsProps {
  onDirectionChange: (dir: { x: number; y: number } | null) => void;
  onActionPress: () => void;
  onActionRelease: () => void;
  onPotionPress: () => void;
  onPausePress?: () => void;
  potionsCount: number;
  playerHp: number;
  playerMaxHp: number;
  disabled?: boolean;
  isNearInteraction?: boolean;
  interactionLabel?: string;
}

export const TouchControls: React.FC<TouchControlsProps> = ({
  onDirectionChange,
  onActionPress,
  onActionRelease,
  onPotionPress,
  onPausePress,
  potionsCount,
  playerHp,
  playerMaxHp,
  disabled = false,
  isNearInteraction = false,
  interactionLabel = 'FALAR',
}) => {
  const dpadRef = useRef<HTMLDivElement | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const [knobPos, setKnobPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [activeDir, setActiveDir] = useState<{ up: boolean; down: boolean; left: boolean; right: boolean }>({
    up: false,
    down: false,
    left: false,
    right: false,
  });
  const [isAPressed, setIsAPressed] = useState(false);
  const [isBPressed, setIsBPressed] = useState(false);

  // Stop all simulated directions safely
  const stopDpad = useCallback(() => {
    activePointerIdRef.current = null;
    setKnobPos({ x: 0, y: 0 });
    setActiveDir({ up: false, down: false, left: false, right: false });
    onDirectionChange(null);
  }, [onDirectionChange]);

  // Process coordinates relative to D-Pad center
  const processPointerPos = useCallback(
    (clientX: number, clientY: number) => {
      const el = dpadRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;

      let dx = clientX - centerX;
      let dy = clientY - centerY;
      const dist = Math.hypot(dx, dy);
      const maxRadius = rect.width / 2 - 8;

      if (dist < 10) {
        // Deadzone in the exact center
        setKnobPos({ x: 0, y: 0 });
        setActiveDir({ up: false, down: false, left: false, right: false });
        onDirectionChange(null);
        return;
      }

      // Clamp knob movement to visual outer ring
      const clampedDist = Math.min(dist, maxRadius);
      const normalX = dx / dist;
      const normalY = dy / dist;
      const knobX = normalX * clampedDist;
      const knobY = normalY * clampedDist;
      setKnobPos({ x: knobX, y: knobY });

      // Determine directions with generous directional cones (allows smooth 8-way navigation)
      const threshold = 0.35;
      const up = normalY < -threshold;
      const down = normalY > threshold;
      const left = normalX < -threshold;
      const right = normalX > threshold;

      setActiveDir({ up, down, left, right });

      // Normalize movement vector for physics loop
      let vx = 0;
      let vy = 0;
      if (left) vx -= 1;
      if (right) vx += 1;
      if (up) vy -= 1;
      if (down) vy += 1;

      if (vx !== 0 || vy !== 0) {
        const len = Math.hypot(vx, vy);
        onDirectionChange({ x: vx / len, y: vy / len });
      } else {
        onDirectionChange(null);
      }
    },
    [onDirectionChange]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (activePointerIdRef.current !== null) return;
    activePointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if setPointerCapture fails on certain mobile webviews
    }
    processPointerPos(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();
    processPointerPos(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current === e.pointerId) {
      e.preventDefault();
      e.stopPropagation();
      stopDpad();
    }
  };

  const handlePointerCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current === e.pointerId) {
      stopDpad();
    }
  };

  // Clean up if unmounted or disabled
  useEffect(() => {
    if (disabled) {
      stopDpad();
    }
  }, [disabled, stopDpad]);

  return (
    <div
      className={`absolute inset-x-0 bottom-0 pointer-events-none z-40 select-none transition-opacity duration-300 ${
        disabled ? 'opacity-20' : 'opacity-100'
      }`}
      style={{
        paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom, 0px))',
        paddingLeft: 'calc(0.75rem + env(safe-area-inset-left, 0px))',
        paddingRight: 'calc(0.75rem + env(safe-area-inset-right, 0px))',
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      <div className="relative w-full flex items-end justify-between px-1">
        {/* ================= D-PAD / THUMBPAD CONTROLLER ================= */}
        <div
          ref={dpadRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
          onContextMenu={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
          className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-full game-frame-wood pointer-events-auto flex items-center justify-center shadow-[0_12px_30px_rgba(0,0,0,0.85)] touch-none cursor-pointer border-2 border-amber-600/80"
          style={{ touchAction: 'none', WebkitTouchCallout: 'none', userSelect: 'none' }}
        >
          {/* Subtle Directional Cross Guide in Background */}
          <div className="absolute inset-x-6 top-1/2 -translate-y-1/2 h-8 bg-stone-900/80 rounded-md border border-amber-900/30 pointer-events-none" />
          <div className="absolute inset-y-6 left-1/2 -translate-x-1/2 w-8 bg-stone-900/80 rounded-md border border-amber-900/30 pointer-events-none" />

          {/* UP Arrow Indicator */}
          <div
            className={`absolute top-2 left-1/2 -translate-x-1/2 w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs transition-colors pointer-events-none ${
              activeDir.up ? 'bg-amber-400 text-stone-950 scale-110 shadow-lg' : 'text-amber-400/80'
            }`}
          >
            <svg viewBox="0 0 16 16" width="11" height="11" fill="currentColor">
              <path d="M 8,3 L 13.5,10.5 L 2.5,10.5 Z" />
            </svg>
          </div>

          {/* DOWN Arrow Indicator */}
          <div
            className={`absolute bottom-2 left-1/2 -translate-x-1/2 w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs transition-colors pointer-events-none ${
              activeDir.down ? 'bg-amber-400 text-stone-950 scale-110 shadow-lg' : 'text-amber-400/80'
            }`}
          >
            <svg viewBox="0 0 16 16" width="11" height="11" fill="currentColor">
              <path d="M 8,13 L 2.5,5.5 L 13.5,5.5 Z" />
            </svg>
          </div>

          {/* LEFT Arrow Indicator */}
          <div
            className={`absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs transition-colors pointer-events-none ${
              activeDir.left ? 'bg-amber-400 text-stone-950 scale-110 shadow-lg' : 'text-amber-400/80'
            }`}
          >
            <svg viewBox="0 0 16 16" width="11" height="11" fill="currentColor">
              <path d="M 3,8 L 10.5,2.5 L 10.5,13.5 Z" />
            </svg>
          </div>

          {/* RIGHT Arrow Indicator */}
          <div
            className={`absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs transition-colors pointer-events-none ${
              activeDir.right ? 'bg-amber-400 text-stone-950 scale-110 shadow-lg' : 'text-amber-400/80'
            }`}
          >
            <svg viewBox="0 0 16 16" width="11" height="11" fill="currentColor">
              <path d="M 13,8 L 5.5,2.5 L 5.5,13.5 Z" />
            </svg>
          </div>

          {/* Dynamic Joystick Knob / Brass Puck with Lucky Paw */}
          <div
            className="absolute w-12 h-12 rounded-full game-btn-gold border-2 border-amber-200 pointer-events-none flex items-center justify-center transition-transform shadow-md"
            style={{
              transform: `translate(${knobPos.x}px, ${knobPos.y}px)`,
              transition: activePointerIdRef.current ? 'none' : 'transform 0.15s ease-out',
            }}
          >
            <div className="w-6 h-6 rounded-full bg-amber-950/30 border border-amber-300/80 flex items-center justify-center shadow-inner">
              <LuckyPawIcon size={14} className="text-amber-950" />
            </div>
          </div>
        </div>

        {/* ================= ESC / PAUSE QUICK BUTTON ================= */}
        <div className="flex flex-col items-center mb-1 pointer-events-auto">
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (onPausePress) onPausePress();
            }}
            onTouchStart={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (onPausePress) onPausePress();
            }}
            onContextMenu={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            className="px-4 py-1.5 sm:py-2 rounded-full game-btn-stone border border-amber-500/80 text-amber-300 font-display text-[9.5px] sm:text-[10.5px] tracking-wider shadow-lg flex items-center gap-1.5 active:scale-95 transition-transform cursor-pointer touch-none"
            style={{ touchAction: 'none', WebkitTouchCallout: 'none', userSelect: 'none' }}
            title="Pausar jogo / Menu (ESC)"
          >
            <PauseSlatIcon size={14} className="text-amber-300" />
            <span className="game-keycap game-keycap-rose text-[7.5px] px-1 py-0.2">ESC</span>
            <span>PAUSA</span>
          </button>
        </div>

        {/* ================= ACTION BUTTONS A and B ================= */}
        <div
          className="flex items-center gap-3 sm:gap-4 pointer-events-auto"
          onContextMenu={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
        >
          {/* BUTTON B: HEAL / POTION */}
          <div className="flex flex-col items-center">
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsBPressed(true);
                onPotionPress();
              }}
              onTouchStart={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsBPressed(true);
                onPotionPress();
              }}
              onPointerUp={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsBPressed(false);
              }}
              onTouchEnd={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsBPressed(false);
              }}
              onPointerCancel={() => setIsBPressed(false)}
              onTouchCancel={() => setIsBPressed(false)}
              onContextMenu={(e) => {
                e.preventDefault();
                e.stopPropagation();
              }}
              disabled={potionsCount === 0 || playerHp >= playerMaxHp}
              className={`relative w-14 h-14 sm:w-16 sm:h-16 rounded-full flex flex-col items-center justify-center select-none touch-none ${
                potionsCount > 0 && playerHp < playerMaxHp ? 'game-btn-jade' : 'game-btn-stone opacity-50 cursor-not-allowed'
              } ${isBPressed ? 'scale-95 translate-y-1 brightness-125' : ''}`}
              style={{ touchAction: 'none', WebkitTouchCallout: 'none', userSelect: 'none' }}
            >
              {/* Potion remaining badge */}
              {potionsCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-amber-400 text-stone-950 text-[10px] font-mono font-black rounded-full w-5 h-5 flex items-center justify-center border-2 border-amber-950 shadow-md">
                  {potionsCount}
                </span>
              )}
              <span className="text-base sm:text-lg font-display tracking-wider leading-none flex items-center justify-center gap-0.5">
                <PotionFlaskIcon size={12} className="text-emerald-100 shrink-0" />
                <span>B</span>
              </span>
              <span className="text-[8px] font-display tracking-wider uppercase leading-none mt-0.5 text-emerald-100">CURAR</span>
            </button>
          </div>

          {/* BUTTON A: INTERACT / ACTION */}
          <div className="flex flex-col items-center">
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsAPressed(true);
                onActionPress();
              }}
              onTouchStart={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsAPressed(true);
                onActionPress();
              }}
              onPointerUp={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsAPressed(false);
                onActionRelease();
              }}
              onTouchEnd={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsAPressed(false);
                onActionRelease();
              }}
              onPointerCancel={() => {
                setIsAPressed(false);
                onActionRelease();
              }}
              onTouchCancel={() => {
                setIsAPressed(false);
                onActionRelease();
              }}
              onContextMenu={(e) => {
                e.preventDefault();
                e.stopPropagation();
              }}
              className={`relative w-16 h-16 sm:w-20 sm:h-20 rounded-full flex flex-col items-center justify-center select-none touch-none transition-all duration-200 ${
                isNearInteraction
                  ? 'bg-gradient-to-b from-amber-500 via-amber-600 to-amber-700 border-2 border-amber-300 ring-4 ring-amber-400/40 shadow-[0_0_24px_rgba(251,191,36,0.9)] animate-pulse'
                  : 'game-btn-torii'
              } ${isAPressed ? 'scale-95 translate-y-1 brightness-125' : 'hover:scale-105'}`}
              style={{ touchAction: 'none', WebkitTouchCallout: 'none', userSelect: 'none' }}
            >
              {/* Golden corner glint when near interaction */}
              {isNearInteraction && (
                <div className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-yellow-200 shadow-[0_0_6px_#fef08a]" />
              )}
              <span className={`text-xl sm:text-2xl font-display text-shadow-hero tracking-wider leading-none ${isNearInteraction ? 'text-amber-100' : 'text-white'}`}>
                A
              </span>
              <span className={`text-[8.5px] sm:text-[9.5px] font-display font-black tracking-wider uppercase leading-none mt-1 ${isNearInteraction ? 'text-amber-100' : 'text-amber-200'}`}>
                {isNearInteraction ? interactionLabel : 'AÇÃO'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
