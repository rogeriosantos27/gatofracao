/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { SacredScrollIcon } from './components/GameIcons';
import { MapManager } from './map';
import { Som } from './sound';
import { GameHUD } from './components/GameHUD';
import { DialogueBox } from './components/DialogueBox';
import { MinijogoScreen } from './components/MinijogoScreen';
import { GameCanvas } from './components/GameCanvas';
import { TouchControls } from './components/TouchControls';
import { TitleScreen } from './components/TitleScreen';
import { VictoryScreen } from './components/VictoryScreen';
import { PauseModal } from './components/PauseModal';
import { HelpModal } from './components/HelpModal';
import { OrientationBanner } from './components/OrientationBanner';
import { SceneTransition, TransitionBannerInfo } from './components/SceneTransition';
import { GameState, Player, NPC, Chest, Particle, BiomeType } from './types';
import { INITIAL_NPCS, INITIAL_CHESTS } from './data';

export default function App() {
  // Game States
  const [gameState, setGameState] = useState<GameState>('MENU');
  const [soundMuted, setSoundMuted] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [showPause, setShowPause] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);
  const notificationTimerRef = useRef<NodeJS.Timeout | null>(null);
  const [isPortrait, setIsPortrait] = useState(false);
  const [isTouch, setIsTouch] = useState(false);
  const [virtualDir, setVirtualDir] = useState<{ x: number; y: number } | null>(null);
  const [isFullscreenFill, setIsFullscreenFill] = useState(false);
  const [nearInteraction, setNearInteraction] = useState<{ active: boolean; label: string }>({ active: false, label: 'FALAR' });

  // Cinematic Japanese Screen Transition State (Byōbu sliding screens)
  const [transitionState, setTransitionState] = useState<{
    phase: 'idle' | 'in' | 'swap' | 'out';
    bannerInfo?: TransitionBannerInfo | null;
  }>({ phase: 'idle' });
  const transitionTimerRef = useRef<NodeJS.Timeout | null>(null);

  const transitionTo = useCallback((
    targetState: GameState,
    onSwap?: () => void,
    bannerInfo?: TransitionBannerInfo | null
  ) => {
    if (transitionTimerRef.current) clearTimeout(transitionTimerRef.current);

    // 1. Phase IN: Byōbu screens slide closed in 320ms
    setTransitionState({ phase: 'in', bannerInfo });

    transitionTimerRef.current = setTimeout(() => {
      // 2. Phase SWAP: Occurs in blind spot behind closed Byōbu
      setTransitionState({ phase: 'swap', bannerInfo });
      if (onSwap) onSwap();
      setGameState(targetState);

      // 3. Phase OUT: Byōbu screens slide open in 320ms
      transitionTimerRef.current = setTimeout(() => {
        setTransitionState({ phase: 'out', bannerInfo });

        transitionTimerRef.current = setTimeout(() => {
          setTransitionState({ phase: 'idle', bannerInfo: null });
        }, 320);
      }, 80);
    }, 320);
  }, []);

  // Global prevention of context menus, text selection, and long-press page config triggers
  useEffect(() => {
    const handleContext = (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener('contextmenu', handleContext, { capture: true, passive: false });
    window.addEventListener('selectstart', handleContext, { capture: true, passive: false });
    window.addEventListener('gesturestart', handleContext, { capture: true, passive: false });
    window.addEventListener('gesturechange', handleContext, { capture: true, passive: false });
    window.addEventListener('gestureend', handleContext, { capture: true, passive: false });

    return () => {
      window.removeEventListener('contextmenu', handleContext, { capture: true });
      window.removeEventListener('selectstart', handleContext, { capture: true });
      window.removeEventListener('gesturestart', handleContext, { capture: true });
      window.removeEventListener('gesturechange', handleContext, { capture: true });
      window.removeEventListener('gestureend', handleContext, { capture: true });
    };
  }, []);

  // Detect orientation and touch capabilities (including tablets and iPads)
  useEffect(() => {
    const handleResize = () => {
      setIsPortrait(window.innerHeight > window.innerWidth);
      const hasTouch =
        'ontouchstart' in window ||
        navigator.maxTouchPoints > 0 ||
        (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
      setIsTouch(hasTouch);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', handleResize);
      window.visualViewport.addEventListener('scroll', handleResize);
    }
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
      if (window.visualViewport) {
        window.visualViewport.removeEventListener('resize', handleResize);
        window.visualViewport.removeEventListener('scroll', handleResize);
      }
    };
  }, []);

  const isMobile = isPortrait;

  // Auto-detect horizontal orientation on tablets and touch devices
  useEffect(() => {
    if (!isPortrait && isTouch) {
      // In landscape on tablet/touch, default to full screen fill so it is never cut off
      setIsFullscreenFill(true);
    }
  }, [isPortrait, isTouch]);

  const toggleFillScreen = async () => {
    Som.click();
    const nextState = !isFullscreenFill;
    setIsFullscreenFill(nextState);

    if (nextState) {
      setNotification('Modo Tela Cheia: Toda a tela preenchida sem cortes!');
    } else {
      setNotification('Modo Ajuste: Moldura clássica ativada!');
    }

    try {
      const doc = document as any;
      const el = document.documentElement as any;
      const isCurrentlyFullscreen =
        !!(doc.fullscreenElement || doc.webkitFullscreenElement || doc.mozFullScreenElement || doc.msFullscreenElement);

      if (nextState && !isCurrentlyFullscreen) {
        if (el.requestFullscreen) {
          await el.requestFullscreen();
        } else if (el.webkitRequestFullscreen) {
          await el.webkitRequestFullscreen();
        } else if (el.msRequestFullscreen) {
          await el.msRequestFullscreen();
        }
      } else if (!nextState && isCurrentlyFullscreen) {
        if (doc.exitFullscreen) {
          await doc.exitFullscreen();
        } else if (doc.webkitExitFullscreen) {
          await doc.webkitExitFullscreen();
        } else if (doc.msExitFullscreen) {
          await doc.msExitFullscreen();
        }
      }
    } catch {
      // Graceful fallback if browser restricts native requestFullscreen
    }
  };

  // Keyboard Event Simulation for Mobile controls
  const simulateKeyDown = (key: string, code: string) => {
    const event = new KeyboardEvent('keydown', {
      key,
      code,
      bubbles: true,
      cancelable: true,
    });
    window.dispatchEvent(event);
  };

  const simulateKeyUp = (key: string, code: string) => {
    const event = new KeyboardEvent('keyup', {
      key,
      code,
      bubbles: true,
      cancelable: true,
    });
    window.dispatchEvent(event);
  };

  // Core entities
  const [player, setPlayer] = useState<Player>({
    x: 30 * 48,
    y: 18 * 48,
    width: 32,
    height: 32,
    speed: 240,
    hp: 100,
    maxHp: 100,
    level: 1,
    cristais: 0,
    andando: false,
    direcao: 'down',
    timerPasso: 0,
    timerAnimacao: 0,
  });

  const [npcs] = useState<NPC[]>(INITIAL_NPCS);
  const [chests, setChests] = useState<Chest[]>(INITIAL_CHESTS);
  const [activeNpc, setActiveNpc] = useState<NPC | null>(null);
  const [particles, setParticles] = useState<Particle[]>([]);
  const [shakeState, setShakeState] = useState<{ duration: number; force: number }>({
    duration: 0,
    force: 0,
  });

  // Keep map instances stable
  const mapManager = useMemo(() => new MapManager(), []);

  // Show a beautifully animated slide-in notification
  const showNotificationMessage = (msg: string) => {
    if (notificationTimerRef.current) {
      clearTimeout(notificationTimerRef.current);
    }
    setNotification(msg);
    notificationTimerRef.current = setTimeout(() => {
      setNotification(null);
      notificationTimerRef.current = null;
    }, 4200);
  };

  // Sound control
  const handleToggleSound = () => {
    setSoundMuted((prev) => {
      const next = !prev;
      if (next) {
        // Mute hack (sound manager will play tones on very low volume, or we can guard inside playTone)
        // We'll simulate muting by keeping state. Let's make sure playTone respects muting.
      } else {
        Som.garantirContexto();
        Som.click();
      }
      return next;
    });
  };

  // Custom monkey-patched audio player respecting mute
  useEffect(() => {
    const originalPlayTone = Som.playTone.bind(Som);
    Som.playTone = (freq, type, dur, vol, glide) => {
      if (soundMuted) return;
      originalPlayTone(freq, type, dur, vol, glide);
    };
  }, [soundMuted]);

  // Handle using potions
  const handleUsePotion = () => {
    // Collect potions count dynamically from chests state remaining
    const totalChestsFound = chests.filter((c) => c.aberto).length;
    // Initial 2 potions + collected potions - used potions (stored as state)
    // To make it super robust, let's keep a direct counter for player's potions in a state
  };

  // We can track a direct player inventory of potions
  const [defeatedChampions, setDefeatedChampions] = useState<BiomeType[]>([]);
  const [potionsCount, setPotionsCount] = useState(2);

  const triggerUsePotion = () => {
    if (potionsCount > 0) {
      if (player.hp >= player.maxHp) {
        showNotificationMessage('Sua energia vital já está completamente cheia!');
        return;
      }
      setPotionsCount((prev) => prev - 1);
      setPlayer((p) => ({ ...p, hp: Math.min(p.maxHp, p.hp + 35) }));
      Som.coleta();
      showNotificationMessage('Você usou uma Poção de Cura! Recuperou +35 de Energia!');

      // green healing sparks
      const sparks: Particle[] = [];
      for (let i = 0; i < 15; i++) {
        const angle = Math.random() * Math.PI * 2;
        const spd = 30 + Math.random() * 60;
        sparks.push({
          x: player.x + 16,
          y: player.y + 16,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd,
          cor: '#22c55e',
          tamanho: 2.5 + Math.random() * 3,
          vidaMax: 0.5 + Math.random() * 0.3,
          vida: 0,
          tipo: 'explosao',
        });
      }
      setParticles((prev) => [...prev, ...sparks]);
    } else {
      showNotificationMessage('Nenhuma poção restante no inventário! Procure pelos baús na ilha.');
    }
  };

  // Check if "P" key or "Escape" key is pressed
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (showPause) {
          setShowPause(false);
        } else if (showHelp) {
          setShowHelp(false);
        } else if (gameState === 'DIALOGO') {
          setGameState('EXPLORACAO');
          setActiveNpc(null);
        } else if (gameState === 'MINIJOGO') {
          setGameState('EXPLORACAO');
          setActiveNpc(null);
        } else if (gameState === 'EXPLORACAO') {
          setShowPause((prev) => !prev);
        }
      } else if (e.key.toLowerCase() === 'p' && gameState === 'EXPLORACAO') {
        triggerUsePotion();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showPause, showHelp, gameState, potionsCount, player]);

  // Handle interacting with an NPC
  const handleInteractNPC = (npc: NPC) => {
    Som.click();
    setActiveNpc(npc);
    setGameState('DIALOGO');
  };

  const handleStartCombat = () => {
    if (!activeNpc) return;

    if (activeNpc.biome === 'VILA') {
      transitionTo('EXPLORACAO', () => setActiveNpc(null));
      return;
    }

    // Guard final boss entry
    if (activeNpc.biome === 'LAVA' && defeatedChampions.filter((b) => b !== 'LAVA').length < 6) {
      transitionTo('EXPLORACAO', () => {
        showNotificationMessage('A barreira vulcânica exige os outros 6 Pergaminhos de Campeão!');
        Som.danoSofrido();
      });
      return;
    }

    const sportName =
      activeNpc.biome === 'BAMBU' ? 'Tênis de Mesa'
      : activeNpc.biome === 'NEVE' ? 'Escalada da Fenda'
      : activeNpc.biome === 'DESERTO' ? 'Arco e Flecha'
      : activeNpc.biome === 'PALACIO_AGUA' ? 'Natação Artística'
      : activeNpc.biome === 'CIDADE_SKATE' ? 'Skate Street'
      : activeNpc.biome === 'LAGO_LOTUS' ? 'Corrida de Velocidade'
      : activeNpc.biome === 'LAVA' ? 'Rugby Vulcânico' : 'Desafio Esportivo';

    transitionTo(
      'MINIJOGO',
      undefined,
      {
        title: `ARENA: ${sportName.toUpperCase()}`,
        subtitle: `${activeNpc.nome} aguarda na quadra sagrada`,
        badge: `PROVÍNCIA ${activeNpc.biome}`,
      }
    );
  };

  const handleVictory = () => {
    if (!activeNpc) return;

    Som.vitoria();
    const isFinalBoss = activeNpc.biome === 'LAVA';

    // Add champion to defeated list if not already there
    let nextDefeated = [...defeatedChampions];
    if (!nextDefeated.includes(activeNpc.biome)) {
      nextDefeated.push(activeNpc.biome);
      setDefeatedChampions(nextDefeated);
    }

    if (isFinalBoss) {
      setPlayer((prev) => ({ ...prev, cristais: 7 }));
      transitionTo('WIN_GAME', () => setActiveNpc(null));
    } else {
      setPlayer((prev) => ({
        ...prev,
        cristais: nextDefeated.length,
        level: prev.level + 1,
      }));
      transitionTo('EXPLORACAO', () => {
        if (nextDefeated.length === 6 && !nextDefeated.includes('LAVA')) {
          showNotificationMessage('PORTAL ABERTO: Você reuniu os 6 Pergaminhos! O desafio do Oni Supremo aguarda no vulcão!');
        } else {
          showNotificationMessage(`Vitória espetacular contra ${activeNpc.nome}! Conquistou o Pergaminho Sagrado de ${activeNpc.biome}!`);
        }
        setActiveNpc(null);
      });
    }
  };

  const handleDefeat = (damageTaken: number) => {
    const nextHp = player.hp - damageTaken;
    if (nextHp <= 0) {
      // Full respawn at village center with Byōbu transition
      transitionTo('EXPLORACAO', () => {
        setPlayer((prev) => ({
          ...prev,
          hp: 100,
          x: 30 * 48,
          y: 18 * 48,
        }));
        setPotionsCount(2); // replenishment
        showNotificationMessage('Sua energia esgotou! Você descansou na Vila Central e recuperou todas as forças.');
        Som.danoSofrido();
        setActiveNpc(null);
      });
    } else {
      setPlayer((prev) => ({ ...prev, hp: nextHp }));
    }
  };

  const handleRestartGame = () => {
    Som.click();
    transitionTo('MENU', () => {
      setPlayer({
        x: 30 * 48,
        y: 18 * 48,
        width: 32,
        height: 32,
        speed: 220,
        hp: 100,
        maxHp: 100,
        level: 1,
        cristais: 0,
        andando: false,
        direcao: 'down',
        timerPasso: 0,
        timerAnimacao: 0,
      });
      setChests(INITIAL_CHESTS);
      setPotionsCount(2);
      setDefeatedChampions([]);
      setActiveNpc(null);
    });
  };

  // Support spacebar to skip menu screen
  useEffect(() => {
    const handleMenuSkip = (e: KeyboardEvent) => {
      if (gameState === 'MENU' && (e.key === ' ' || e.key === 'Enter') && transitionState.phase === 'idle') {
        Som.garantirContexto();
        Som.click();
        transitionTo('EXPLORACAO', () => {
          showNotificationMessage('Explore a ilha, abra baús e dispute os ralis com os Campeões dos Esportes!');
        });
      }
    };
    window.addEventListener('keydown', handleMenuSkip);
    return () => window.removeEventListener('keydown', handleMenuSkip);
  }, [gameState, transitionState.phase, transitionTo]);

  return (
    <div
      className={`relative w-screen min-h-[100dvh] max-h-[100dvh] h-[100dvh] bg-slate-950 flex flex-col items-center justify-center overflow-hidden font-mono select-none ${
        isFullscreenFill ? 'p-0' : 'p-0 sm:p-2'
      }`}
    >
      {/* Background visual graphics */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-slate-900 via-slate-950 to-black pointer-events-none" />

      {/* Discrete Shinto Orientation Advice for Portrait Touch Phones */}
      <OrientationBanner isPortrait={isPortrait} isTouch={isTouch} />

      {/* Main Screen container with authentic Japanese Arcade Cabinet styling */}
      <div
        className={`relative w-full h-full ${
          isFullscreenFill
            ? 'max-w-none max-h-none border-0 rounded-none ring-0 shadow-none'
            : 'aspect-[16/9] game-frame-wood border-4 sm:border-6 border-amber-800/90 rounded-2xl shadow-[0_24px_70px_rgba(0,0,0,0.95)] ring-1 ring-amber-500/40'
        } bg-black overflow-hidden flex flex-col justify-between`}
        style={
          isFullscreenFill
            ? { width: '100vw', height: '100dvh', maxWidth: '100vw', maxHeight: '100dvh' }
            : {
                width: '100%',
                maxWidth: 'min(100%, min(177.78vh, 1200px))',
                maxHeight: 'min(100%, min(100dvh, 675px))',
              }
        }
      >
        {/* Japanese Brass Corner Motifs on Cabinet Frame (when not full bleed) */}
        {!isFullscreenFill && (
          <>
            <div className="absolute top-1.5 left-1.5 w-6 h-6 border-t-2 border-l-2 border-amber-300 pointer-events-none z-50 opacity-90" />
            <div className="absolute top-1.5 right-1.5 w-6 h-6 border-t-2 border-r-2 border-amber-300 pointer-events-none z-50 opacity-90" />
            <div className="absolute bottom-1.5 left-1.5 w-6 h-6 border-b-2 border-l-2 border-amber-300 pointer-events-none z-50 opacity-90" />
            <div className="absolute bottom-1.5 right-1.5 w-6 h-6 border-b-2 border-r-2 border-amber-300 pointer-events-none z-50 opacity-90" />
          </>
        )}
        
        {/* Title / Opening Screen */}
        {gameState === 'MENU' && (
          <TitleScreen
            onStart={() => {
              Som.garantirContexto();
              Som.click();
              transitionTo('EXPLORACAO', () => {
                showNotificationMessage('Bem-vindo à Ilha! Encontre os 7 Campeões Sagrados!');
              });
            }}
            onOpenHelp={() => setShowHelp(true)}
            onToggleFullscreen={toggleFillScreen}
            isFullscreen={isFullscreenFill}
            onToggleSound={handleToggleSound}
            soundMuted={soundMuted}
            isTouch={isTouch}
          />
        )}

        {/* WIN_GAME Screen (Cerimônia no Grande Santuário da Ilha) */}
        {gameState === 'WIN_GAME' && (
          <VictoryScreen
            player={player}
            defeatedChampions={defeatedChampions}
            potionsCount={potionsCount}
            onRestart={handleRestartGame}
          />
        )}

        {/* Dialog / Chat Box overlay */}
        <AnimatePresence>
          {gameState === 'DIALOGO' && activeNpc && (
            <DialogueBox
              key={activeNpc.id}
              npc={activeNpc}
              onComplete={handleStartCombat}
              onClose={() => {
                setGameState('EXPLORACAO');
                setActiveNpc(null);
              }}
            />
          )}
        </AnimatePresence>

        {/* Fraction Battle Arena */}
        {gameState === 'MINIJOGO' && activeNpc && (
          <MinijogoScreen
            npc={activeNpc}
            biome={activeNpc.biome}
            playerLevel={player.level}
            onVictory={handleVictory}
            onDefeat={handleDefeat}
            onClose={() => {
              transitionTo('EXPLORACAO', () => {
                setActiveNpc(null);
              });
            }}
            onCreateExplosion={(x, y, color) => {
              const explosionSparks: Particle[] = [];
              for (let i = 0; i < 20; i++) {
                const angle = Math.random() * Math.PI * 2;
                const spd = 60 + Math.random() * 120;
                explosionSparks.push({
                  x,
                  y,
                  vx: Math.cos(angle) * spd,
                  vy: Math.sin(angle) * spd,
                  cor: color,
                  tamanho: 2 + Math.random() * 4,
                  vidaMax: 0.4 + Math.random() * 0.4,
                  vida: 0,
                  tipo: 'explosao',
                });
              }
              setParticles((prev) => [...prev, ...explosionSparks]);
            }}
            onShakeScreen={(dur, force) => setShakeState({ duration: dur, force })}
          />
        )}

        {/* Floating imperial announcement banner (centered to never collide with MiniMap or Vitality meter) */}
        <AnimatePresence>
          {notification && (
            <motion.div
              initial={{ y: -25, opacity: 0, scale: 0.95 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: -20, opacity: 0, scale: 0.95 }}
              className="absolute top-14 sm:top-16 left-1/2 -translate-x-1/2 game-hud-plaque border-2 border-amber-400 text-amber-100 px-4 py-2 rounded-2xl text-[10px] sm:text-[11.5px] font-dialogue font-semibold tracking-wide shadow-[0_12px_36px_rgba(0,0,0,0.95)] z-50 flex items-center gap-2 max-w-[280px] xs:max-w-xs sm:max-w-md pointer-events-none text-center"
            >
              <SacredScrollIcon size={16} className="text-amber-300 shrink-0" />
              <span className="leading-snug">{notification}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Global HUD Layout */}
        {(gameState === 'EXPLORACAO' || gameState === 'DIALOGO') && (
          <GameHUD
            playerHp={player.hp}
            playerMaxHp={player.maxHp}
            playerLevel={player.level}
            playerCristais={player.cristais}
            pocoes={potionsCount}
            defeatedChampions={defeatedChampions}
            onUsePotion={triggerUsePotion}
            onOpenHelp={() => setShowHelp(true)}
            onOpenPause={() => setShowPause(true)}
            soundMuted={soundMuted}
            onToggleSound={handleToggleSound}
            onToggleFullscreen={toggleFillScreen}
            isFullscreen={isFullscreenFill}
          />
        )}

        {/* The World Game Canvas */}
        <GameCanvas
          player={player}
          setPlayer={setPlayer}
          npcs={npcs}
          chests={chests}
          setChests={setChests}
          gameState={gameState}
          onInteractNPC={handleInteractNPC}
          mapManager={mapManager}
          particles={particles}
          setParticles={setParticles}
          shakeState={shakeState}
          setShakeState={setShakeState}
          onShowNotification={showNotificationMessage}
          virtualDirection={virtualDir}
          fillScreen={isFullscreenFill}
          onAddPotions={(q) => {
            setPotionsCount((prev) => prev + q);
            showNotificationMessage(`Encontrou +${q} Poção(ões) no Baú! Energia restaurada!`);
          }}
          defeatedChampions={defeatedChampions}
          onInteractionAvailabilityChange={(active, label) => setNearInteraction({ active, label })}
        />

        {/* Touch Controls (D-Pad + ESC + Action Buttons A & B) */}
        {(gameState === 'EXPLORACAO' || gameState === 'DIALOGO') && (isTouch || isMobile) && (
          <TouchControls
            onDirectionChange={(dir) => setVirtualDir(dir)}
            onActionPress={() => simulateKeyDown(' ', 'Space')}
            onActionRelease={() => simulateKeyUp(' ', 'Space')}
            onPotionPress={triggerUsePotion}
            onPausePress={() => setShowPause(true)}
            potionsCount={potionsCount}
            playerHp={player.hp}
            playerMaxHp={player.maxHp}
            disabled={gameState === 'DIALOGO'}
            isNearInteraction={nearInteraction.active}
            interactionLabel={nearInteraction.label}
          />
        )}

        {/* Pause Modal (Menu de Pausa e Configurações em Madeira Nobre e Washi) */}
        <PauseModal
          isOpen={showPause}
          onClose={() => setShowPause(false)}
          onResume={() => {
            Som.click();
            setShowPause(false);
          }}
          onToggleFullscreen={toggleFillScreen}
          isFullscreen={isFullscreenFill}
          onOpenHelp={() => {
            Som.click();
            setShowPause(false);
            setShowHelp(true);
          }}
          onToggleSound={handleToggleSound}
          soundMuted={soundMuted}
          onRestartGame={() => {
            setShowPause(false);
            handleRestartGame();
          }}
          player={player}
          potionsCount={potionsCount}
          defeatedChampions={defeatedChampions}
        />

        {/* Instructions / Guia do Campeão Modal */}
        <HelpModal
          isOpen={showHelp}
          onClose={() => {
            Som.click();
            setShowHelp(false);
          }}
        />

        {/* Cinematic Japanese Byōbu Sliding Scene Transition Curtain */}
        <SceneTransition phase={transitionState.phase} bannerInfo={transitionState.bannerInfo} />

      </div>
    </div>
  );
}
