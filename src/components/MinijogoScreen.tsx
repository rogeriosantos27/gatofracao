/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Som } from '../sound';
import { BiomeType, NPC } from '../types';
import { getUniqueQuestion, BankQuestion } from '../questionsBank';
import {
  SportScrollIcon,
  VitalityHeartIcon,
  PotionFlaskIcon,
  TrophyChaliceIcon,
  CompassRoseIcon,
  CloseCrossIcon,
  GoldenSparkleIcon,
  SwordsClashIcon,
  InkanCheckIcon,
  RetryBrushIcon,
  ToriiArrowEastIcon,
  HelpTalismanIcon,
  TargetBullseyeIcon,
  SacredFlameIcon,
  LightningSpeedIcon,
  BookmarkRibbonIcon,
  SacredScrollIcon,
  LanternLightIcon,
  CrystalShardIcon,
  HeroAwardMedalIcon,
} from './GameIcons';
import { SportVisual } from './SportVisual';
import { FractionMathText, AlternativeMathLabel, FractionDisplay } from './FractionMathText';

const BIOME_SCROLL_DATA: Record<BiomeType, {
  name: string;
  sportTitle: string;
  accent: string;
  lorePraise: string;
}> = {
  BAMBU: {
    name: 'Pergaminho Sagrado do Bambu',
    sportTitle: 'Tênis de Mesa das Frações',
    accent: '#10b981',
    lorePraise: 'Sua maestria na simplificação rebateu todos os efeitos do Mestre Tengu! A harmonia do dojo foi restaurada.',
  },
  NEVE: {
    name: 'Pergaminho da Geada Eterna',
    sportTitle: 'Escalada Zen dos Picos',
    accent: '#38bdf8',
    lorePraise: 'Encontrando frações equivalentes com firmeza e precisão, você escalou os picos gelados do Sábio Fukuro!',
  },
  LAGO_LOTUS: {
    name: 'Pergaminho do Lótus Sagrado',
    sportTitle: 'Tiro com Arco de Precisão',
    accent: '#0d9488',
    lorePraise: 'Seu olhar afiado acertou no centro do alvo ao comparar grandezas fracionárias com o Mestre Yoichi!',
  },
  PALACIO_AGUA: {
    name: 'Pergaminho das Marés Profundas',
    sportTitle: 'Nado Artístico das Frações',
    accent: '#3b82f6',
    lorePraise: 'Navegando entre representações visuais perfeitas, você encantou as profundezas do Palácio da Rainha Otohime!',
  },
  CIDADE_SKATE: {
    name: 'Pergaminho do Asfalto Dourado',
    sportTitle: 'Skate Park dos Campeões',
    accent: '#a855f7',
    lorePraise: 'Dominando frações próprias e impróprias em manobras radicais, você conquistou a admiração do lendário Tanuki!',
  },
  DESERTO: {
    name: 'Pergaminho das Areias Solenes',
    sportTitle: 'Maratona das Dunas Douradas',
    accent: '#f59e0b',
    lorePraise: 'Igualando denominadores velozes sob o sol escaldante, você cruzou a linha de chegada ao lado da Kitsune!',
  },
  LAVA: {
    name: 'Pergaminho Supremo do Magma',
    sportTitle: 'Rugby Vulcânico Supremo',
    accent: '#ef4444',
    lorePraise: 'Unindo operações fracionárias com pura bravura, você superou o poder colossal do temível Oni Supremo!',
  },
  VILA: {
    name: 'Pergaminho da Vila Central',
    sportTitle: 'Treinamento do Dojo',
    accent: '#eab308',
    lorePraise: 'O espírito esportivo e o amor pelo conhecimento brilham intensamente no seu coração!',
  },
};

interface MinijogoScreenProps {
  npc: NPC;
  biome: BiomeType;
  playerLevel: number;
  onVictory: (options?: { stayOnIsland?: boolean; flawless?: boolean }) => void;
  onDefeat: (damageTaken: number) => void;
  onClose: () => void;
  onCreateExplosion: (x: number, y: number, color: string) => void;
  onShakeScreen: (duration: number, force: number) => void;
  onFractionSolved?: () => void;
}

interface ExplanationData {
  titulo: string;
  esporte: string;
  conceito: string;
  regra: string;
  dica: string;
  renderVisual: () => React.ReactNode;
}

const getExplanationData = (biome: BiomeType): ExplanationData => {
  switch (biome) {
    case 'BAMBU':
      return {
        titulo: 'Tengu e o Rali da Simplificação',
        esporte: 'Tênis de Mesa / Ping Pong',
        conceito: 'Encolher uma fração (simplificar) significa dividir o numerador e o denominador pelo mesmo número, até chegarem na menor forma irredutível! O valor fracionário continua exatamente igual!',
        regra: 'Divida ambos pelo Maior Divisor Comum (MDC). Exemplo: 12/18 dividindo ambos por 6 vira 2/3.',
        dica: 'Encontre o maior número que divide os dois ao mesmo tempo para vencer o rali em um único passo!',
        renderVisual: () => (
          <div className="flex flex-col items-center justify-center p-3 game-parchment rounded-xl border border-amber-700/60 font-dialogue shadow-inner">
            <div className="text-[11px] text-amber-950 mb-2 font-bold font-dialogue">Rali de Simplificação no Ping Pong:</div>
            <div className="flex items-center gap-4 text-sm font-dialogue">
              <div className="flex flex-col items-center">
                <span className="text-amber-900 font-extrabold text-base font-mono">12</span>
                <div className="w-8 h-[2px] bg-amber-800 my-0.5" />
                <span className="text-amber-900 font-extrabold text-base font-mono">18</span>
              </div>
              <div className="flex flex-col text-[10px] text-red-700 font-bold text-center leading-none font-mono">
                <span>÷ 6</span>
                <ToriiArrowEastIcon size={13} className="text-red-700 my-0.5" />
                <span>÷ 6</span>
              </div>
              <div className="flex flex-col items-center">
                <span className="text-emerald-800 font-extrabold text-base font-mono">2</span>
                <div className="w-8 h-[2px] bg-emerald-700 my-0.5" />
                <span className="text-emerald-800 font-extrabold text-base font-mono">3</span>
              </div>
            </div>
            <div className="text-[10px] text-amber-900/80 mt-2 font-medium font-dialogue">Frações equivalentes: o mesmo rali perfeito na mesa!</div>
          </div>
        )
      };
    case 'NEVE':
      return {
        titulo: 'Fukuro e a Escalada até o Cume',
        esporte: 'Escalada na Neve',
        conceito: 'A fração restante mostra quanto ainda falta para conquistar o topo da montanha! Subtraia a distância escalada da altura total para achar os metros que restam!',
        regra: 'Metros restantes = Total - Subidos. Monte a fração: (Restantes / Total) e simplifique!',
        dica: 'Se a montanha tem 20 metros e você subiu 15m, faltam 5m. Em fração: 5/20 = 1/4 da montanha!',
        renderVisual: () => (
          <div className="flex flex-col items-center justify-center p-3 game-parchment rounded-xl border border-amber-700/60 font-dialogue w-full shadow-inner">
            <div className="text-[11px] text-amber-950 mb-2 font-bold font-dialogue">Paredão de 20 metros (Subiu 15m, Restam 5m):</div>
            <div className="w-full flex gap-1 h-7">
              <div className="flex-[3] bg-emerald-700 border border-emerald-500 rounded flex items-center justify-center text-[10px] text-white font-bold shadow-xs">
                Subiu 15m (3/4)
              </div>
              <div className="flex-[1] bg-red-800 border border-red-600 rounded flex items-center justify-center text-[10px] text-amber-200 font-bold shadow-xs">
                Faltam 5m (1/4)
              </div>
            </div>
            <div className="text-[10px] text-amber-900/90 mt-2 font-medium">
              Fração restante até o cume: <strong className="text-red-800">1/4</strong>
            </div>
          </div>
        )
      };
    case 'LAGO_LOTUS':
      return {
        titulo: 'Yoichi e a Flecha da Fração de Fração',
        esporte: 'Arquearia Sagrada',
        conceito: 'Pegar uma fração de outra fração (como metade de 3/4) é multiplicar frações!',
        regra: 'Multiplique o numerador pelo numerador, e o denominador pelo denominador! Depois simplifique!',
        dica: 'A metade de 3/4 é igual a: (1 × 3) / (2 × 4) = 3/8 do alvo sagrado!',
        renderVisual: () => (
          <div className="flex flex-col items-center justify-center p-3 game-parchment rounded-xl border border-amber-700/60 font-dialogue w-full shadow-inner">
            <div className="text-[11px] text-amber-950 mb-2 font-bold font-dialogue">Cálculo da metade (1/2) de 3/4:</div>
            <div className="flex items-center gap-3 text-sm font-dialogue">
              <div className="flex flex-col items-center font-mono">
                <span>1</span>
                <div className="w-5 h-[1.5px] bg-amber-800 my-0.5" />
                <span>2</span>
              </div>
              <span className="text-red-700 font-bold font-mono">×</span>
              <div className="flex flex-col items-center font-mono">
                <span>3</span>
                <div className="w-5 h-[1.5px] bg-amber-800 my-0.5" />
                <span>4</span>
              </div>
              <span className="text-amber-900 font-bold">=</span>
              <div className="flex flex-col items-center font-bold text-amber-950 font-mono">
                <span>1 × 3</span>
                <div className="w-10 h-[1.5px] bg-amber-800 my-0.5" />
                <span>2 × 4</span>
              </div>
              <span className="text-amber-900 font-bold">=</span>
              <div className="flex flex-col items-center font-extrabold text-emerald-800 text-base font-mono">
                <span>3</span>
                <div className="w-6 h-[2px] bg-emerald-700 my-0.5" />
                <span>8</span>
              </div>
            </div>
          </div>
        )
      };
    case 'PALACIO_AGUA':
      return {
        titulo: 'Otohime e a Coreografia das Barras Fracionárias',
        esporte: 'Nado Artístico Real',
        conceito: 'O Denominador indica em quantas partes iguais a raia foi dividida. O Numerador diz quantas partes devem ser preenchidas para criar a coreografia perfeita!',
        regra: 'Conte as divisões totais da barra e clique nos blocos para pintar a quantidade pedida!',
        dica: 'Para representar 3/5, basta pintar exatamente 3 blocos de um total de 5!',
        renderVisual: () => (
          <div className="flex flex-col items-center justify-center p-3 game-parchment rounded-xl border border-amber-700/60 font-dialogue w-full shadow-inner">
            <div className="text-[11px] text-amber-950 mb-2 font-bold font-dialogue">Representação da Fração 3/5:</div>
            <div className="w-full flex gap-1 h-7 font-mono">
              <div className="flex-1 bg-cyan-600 border border-cyan-400 rounded flex items-center justify-center text-[10px] text-white font-bold">1</div>
              <div className="flex-1 bg-cyan-600 border border-cyan-400 rounded flex items-center justify-center text-[10px] text-white font-bold">2</div>
              <div className="flex-1 bg-cyan-600 border border-cyan-400 rounded flex items-center justify-center text-[10px] text-white font-bold">3</div>
              <div className="flex-1 bg-amber-200/80 border border-amber-400 rounded flex items-center justify-center text-[10px] text-amber-800">4</div>
              <div className="flex-1 bg-amber-200/80 border border-amber-400 rounded flex items-center justify-center text-[10px] text-amber-800">5</div>
            </div>
            <div className="text-[10px] text-amber-900/90 mt-2 font-medium font-dialogue">3 partes dançadas (Numerador) de 5 totais (Denominador)</div>
          </div>
        )
      };
    case 'CIDADE_SKATE':
      return {
        titulo: 'Tanuki e as Rotações de 360° no Skate',
        esporte: 'Skate Urbano',
        conceito: 'Um giro completo no ar com o skate é uma volta inteira de 360 graus (360°)! Qualquer manobra menor é uma fração de 360°!',
        regra: 'Divida o ângulo em graus por 360 e simplifique a fração dividindo em cima e em baixo!',
        dica: '180° = 1/2 volta (meia volta). 90° = 1/4 de volta. 270° = 3/4 de volta!',
        renderVisual: () => (
          <div className="flex flex-col items-center justify-center p-3 game-parchment rounded-xl border border-amber-700/60 font-dialogue w-full shadow-inner">
            <div className="text-[11px] text-amber-950 mb-2 font-bold font-dialogue">Giro de 90° em uma volta de 360°:</div>
            <div className="flex items-center gap-6 font-dialogue">
              <div 
                className="w-12 h-12 rounded-full border-2 border-amber-700 shadow-md"
                style={{ background: 'conic-gradient(#7e22ce 0deg 90deg, #fef3c7 90deg 360deg)' }}
              />
              <div className="flex items-center gap-3 text-sm font-dialogue font-mono">
                <div className="flex flex-col items-center text-purple-900 font-bold">
                  <span>90°</span>
                  <div className="w-8 h-[1.5px] bg-amber-800 my-0.5" />
                  <span>360°</span>
                </div>
                <ToriiArrowEastIcon size={14} className="text-amber-800" />
                <div className="flex flex-col items-center text-emerald-800 font-extrabold text-base">
                  <span>1</span>
                  <div className="w-6 h-[2px] bg-emerald-700 my-0.5" />
                  <span>4</span>
                </div>
              </div>
            </div>
          </div>
        )
      };
    case 'DESERTO':
      return {
        titulo: 'Kijimuna e as Etapas da Maratona',
        esporte: 'Maratona das Dunas',
        conceito: 'Para somar distâncias com o mesmo denominador, basta somar os numeradores e manter o denominador igual!',
        regra: 'Numerador 1 + Numerador 2, dividido pelo mesmo Denominador! Depois simplifique se puder!',
        dica: '2/8 + 4/8 = 6/8 = 3/4 do trajeto da maratona!',
        renderVisual: () => (
          <div className="flex flex-col items-center justify-center p-3 game-parchment rounded-xl border border-amber-700/60 font-dialogue w-full shadow-inner">
            <div className="text-[11px] text-amber-950 mb-2 font-bold font-dialogue">Soma com Denominadores Iguais:</div>
            <div className="flex items-center gap-3 text-sm font-dialogue font-bold text-amber-950 font-mono">
              <div className="flex flex-col items-center">
                <span>2</span>
                <div className="w-5 h-[1.5px] bg-amber-800 my-0.5" />
                <span>8</span>
              </div>
              <span className="text-red-700">+</span>
              <div className="flex flex-col items-center">
                <span>4</span>
                <div className="w-5 h-[1.5px] bg-amber-800 my-0.5" />
                <span>8</span>
              </div>
              <span>=</span>
              <div className="flex flex-col items-center text-emerald-800 font-extrabold text-base">
                <span>6</span>
                <div className="w-6 h-[2px] bg-emerald-700 my-0.5" />
                <span>8</span>
              </div>
              <span>=</span>
              <div className="flex flex-col items-center text-emerald-800 font-extrabold text-base">
                <span>3</span>
                <div className="w-6 h-[2px] bg-emerald-700 my-0.5" />
                <span>4</span>
              </div>
            </div>
          </div>
        )
      };
    case 'LAVA':
      return {
        titulo: 'O Confronto Final com o Rei Oni Supremo',
        esporte: 'Rugby Vulcânico do Magma',
        conceito: 'Para somar ou subtrair frações com denominadores diferentes, encontre frações equivalentes com o mesmo denominador (MMC) antes de calcular!',
        regra: 'Exemplo: 1/2 + 1/4 = 2/4 + 1/4 = 3/4!',
        dica: 'Converta os denominadores para o mesmo valor para quebrar o escudo de magma do Rei Oni!',
        renderVisual: () => (
          <div className="flex flex-col items-center justify-center p-3 game-parchment rounded-xl border border-amber-700/60 font-dialogue w-full shadow-inner">
            <div className="text-[11px] text-amber-950 mb-2 font-bold font-dialogue">Soma de Frações com Denominadores Diferentes:</div>
            <div className="flex items-center gap-2.5 text-sm font-dialogue font-bold text-amber-950 font-mono">
              <FractionDisplay numerator="1" denominator="2" size="sm" />
              <span className="text-red-700 font-bold mx-0.5">+</span>
              <FractionDisplay numerator="1" denominator="4" size="sm" />
              <ToriiArrowEastIcon size={14} className="text-amber-800 mx-1" />
              <FractionDisplay numerator="2" denominator="4" size="sm" />
              <span className="text-red-700 font-bold mx-0.5">+</span>
              <FractionDisplay numerator="1" denominator="4" size="sm" />
              <span className="text-stone-900 font-bold mx-1">=</span>
              <FractionDisplay numerator="3" denominator="4" size="md" className="text-emerald-800 font-extrabold" />
            </div>
          </div>
        )
      };
    default:
      return {
        titulo: 'Torneio Fracionário',
        esporte: 'Duelo de Conhecimento',
        conceito: 'Domine as frações para avançar na ilha!',
        regra: 'Responda com atenção.',
        dica: 'Pense antes de responder.',
        renderVisual: () => null,
      };
  }
};

export const MinijogoScreen: React.FC<MinijogoScreenProps> = ({
  npc,
  biome,
  playerLevel,
  onVictory,
  onDefeat,
  onClose,
  onCreateExplosion,
  onShakeScreen,
  onFractionSolved,
}) => {
  const [showingExplanation, setShowingExplanation] = useState(true);
  const [showMatchVictory, setShowMatchVictory] = useState(false);
  const [bossHp, setBossHp] = useState(100);
  const maxBossHp = 100;
  const [currentRound, setCurrentRound] = useState(1);
  const [combo, setCombo] = useState(0);

  // Floating celebratory sakura petals and gold sparks for the match victory panel (Prompt 40)
  const victoryPetals = useMemo(() => {
    return Array.from({ length: 14 }).map((_, i) => ({
      id: i,
      x: 5 + (i * 92) % 90,
      delay: (i * 0.35) % 2.5,
      duration: 4.5 + ((i * 1.2) % 3.5),
      size: 6 + (i % 3) * 3,
      rotateStart: (i * 45) % 360,
      opacity: 0.45 + (i % 3) * 0.2,
    }));
  }, []);

  const victorySparkles = useMemo(() => {
    return Array.from({ length: 12 }).map((_, i) => ({
      id: i,
      x: 8 + (i * 73) % 84,
      delay: (i * 0.38) % 2.8,
      duration: 2.4 + ((i * 0.9) % 2.2),
      size: 8 + (i % 3) * 4,
      opacity: 0.5 + (i % 3) * 0.25,
    }));
  }, []);

  const [question, setQuestion] = useState<BankQuestion>({
    id: 'placeholder',
    biome,
    question: 'Carregando desafio fracionário...',
    alternatives: ['...', '...', '...'],
    correctAnswerIdx: 0,
    explanation: '',
  });

  const [selectedCells, setSelectedCells] = useState<boolean[]>([]);
  const [selectedChoiceIdx, setSelectedChoiceIdx] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null);
  const usedQuestionIdsRef = useRef<string[]>([]);

  // Hotkey support: 1, 2, 3 for alternatives, Space/Enter to advance or submit
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }

      if (showMatchVictory) {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          Som.click();
          onVictory({ flawless: combo >= 3 });
        }
        return;
      }

      if (showingExplanation) {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          Som.click();
          setShowingExplanation(false);
        }
        return;
      }

      if (feedback !== null) return;

      if (question.alternatives && question.alternatives.length > 0) {
        if (e.key === '1' && question.alternatives.length >= 1) {
          handleMultipleChoice(0);
        } else if (e.key === '2' && question.alternatives.length >= 2) {
          handleMultipleChoice(1);
        } else if (e.key === '3' && question.alternatives.length >= 3) {
          handleMultipleChoice(2);
        } else if (e.key === '4' && question.alternatives.length >= 4) {
          handleMultipleChoice(3);
        }
      } else if (question.partesTotais !== undefined) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handlePintarSubmit();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showingExplanation, showMatchVictory, feedback, question, combo, onClose, onVictory]);

  // Generate question
  const generateQuestion = (): void => {
    setFeedback(null);
    setSelectedChoiceIdx(null);
    if (biome === 'VILA') return;

    try {
      const q = getUniqueQuestion(biome, usedQuestionIdsRef.current);
      usedQuestionIdsRef.current.push(q.id);
      setQuestion(q);

      if (q.partesTotais !== undefined) {
        setSelectedCells(new Array(q.partesTotais).fill(false));
      }
    } catch (err) {
      console.error('Error generating question:', err);
    }
  };

  useEffect(() => {
    setShowingExplanation(true);
    generateQuestion();
  }, [biome]);

  // Handle Answers
  const handleMultipleChoice = (index: number): void => {
    if (feedback) return;
    setSelectedChoiceIdx(index);
    if (index === question.correctAnswerIdx) {
      handleSuccess();
    } else {
      handleFailure();
    }
  };

  const handleCellClick = (index: number): void => {
    if (feedback) return;
    Som.passo();
    setSelectedCells((prev) => {
      const copy = [...prev];
      copy[index] = !copy[index];
      return copy;
    });
  };

  const handlePintarSubmit = (): void => {
    if (feedback) return;
    const markedCount = selectedCells.filter(Boolean).length;
    if (markedCount === question.objetivoPintar) {
      handleSuccess();
    } else {
      handleFailure();
    }
  };

  const handleSuccess = (): void => {
    setFeedback('correct');
    Som.ataqueAcerto();
    onShakeScreen(0.3, 8);
    setCombo((prev) => prev + 1);
    onFractionSolved?.();

    onCreateExplosion(400, 180, '#10b981');
    onCreateExplosion(380, 160, '#facc15');

    const damage = 50; // 2 rounds to win
    const nextHp = Math.max(0, bossHp - damage);
    setBossHp(nextHp);

    if (nextHp <= 0) {
      Som.vitoria();
      onCreateExplosion(400, 140, '#fde047');
      onCreateExplosion(420, 160, '#f59e0b');
      // Show Ceremonial Match Victory Panel before returning to the island map (Prompt 40)
      setTimeout(() => {
        setShowMatchVictory(true);
      }, 700);
    } else {
      setTimeout(() => {
        setCurrentRound((prev) => prev + 1);
        generateQuestion();
      }, 1400);
    }
  };

  const handleFailure = (): void => {
    setFeedback('wrong');
    Som.danoSofrido();
    onShakeScreen(0.18, 4); // Soft, cushioned tactile feedback, non-punishing
    setCombo(0);

    onCreateExplosion(400, 240, '#f59e0b');

    const damage = 25;
    setTimeout(() => {
      onDefeat(damage);
      generateQuestion();
    }, 1400);
  };

  // Helper to render interactive visual model diagram for the question
  const renderQuestionVisual = () => {
    const vm = question.visualModel;
    if (!vm) return null;

    // 1. MARTIAL PIE / SECTOR WHEEL MODEL
    if (vm.type === 'pie' && vm.numerator !== undefined && vm.denominator !== undefined) {
      const total = vm.denominator;
      const filled = vm.numerator;
      const percent = Math.min(100, Math.max(0, (filled / total) * 100));
      const color = vm.accentColor || '#16a34a';

      return (
        <div className="game-diagram-plaque flex items-center justify-center gap-3.5 my-2 p-2 sm:p-2.5 max-w-md mx-auto w-full">
          {/* Dial wheel with bronze rim and radial dividers */}
          <div className="relative w-12 h-12 sm:w-14 sm:h-14 shrink-0 rounded-full border-2 border-amber-900 shadow-md overflow-hidden bg-amber-50 flex items-center justify-center">
            <div 
              className="absolute inset-0 rounded-full"
              style={{ background: `conic-gradient(${color} 0% ${percent}%, #fef3c7 ${percent}% 100%)` }}
            />
            {/* SVG spoke dividers for up to 18 slices */}
            {total <= 18 && (
              <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full pointer-events-none opacity-40">
                {Array.from({ length: total }).map((_, idx) => {
                  const angle = (idx * 360) / total;
                  const rad = (angle * Math.PI) / 180;
                  const x2 = 50 + 50 * Math.sin(rad);
                  const y2 = 50 - 50 * Math.cos(rad);
                  return (
                    <line
                      key={idx}
                      x1="50"
                      y1="50"
                      x2={x2}
                      y2={y2}
                      stroke="#451a03"
                      strokeWidth="1.5"
                    />
                  );
                })}
              </svg>
            )}
            {/* Center brass pin */}
            <div className="w-2.5 h-2.5 rounded-full bg-amber-600 border border-amber-200 z-10 shadow-xs" />
          </div>

          {/* Mathematical Fraction Callout Token */}
          <div className="flex flex-col items-start leading-tight">
            <div className="flex items-center gap-2">
              <div className="bg-amber-100/90 border border-amber-700/50 rounded-lg px-2 py-0.5 shadow-2xs">
                <FractionDisplay numerator={filled} denominator={total} size="sm" className="text-red-950 font-black" />
              </div>
              <span className="text-[11px] sm:text-xs font-dialogue font-bold text-amber-950">
                {filled} de {total} fatias
              </span>
            </div>
            <span className="text-[9.5px] sm:text-[10px] text-amber-800/80 font-sans mt-0.5 font-medium">
              Proporção no disco: {Math.round(percent)}% da rotação
            </span>
          </div>
        </div>
      );
    }

    // 2. BAMBOO MEASURING ROD / SEGMENTED STRIP MODEL
    if (vm.type === 'strip' && vm.numerator !== undefined && vm.denominator !== undefined) {
      const color = vm.accentColor || '#0284c7';
      const filled = vm.numerator;
      const total = vm.denominator;
      const pct = Math.min(100, Math.max(0, (filled / total) * 100));

      return (
        <div className="game-diagram-plaque flex flex-col gap-1.5 my-2 p-2 sm:p-2.5 max-w-md mx-auto w-full">
          {/* Top Label */}
          <div className="flex justify-between items-center text-[10px] sm:text-[11px] font-dialogue font-bold text-amber-950 px-1">
            <span className="flex items-center gap-1.5">
              <span>Régua Sagrada de Medição:</span>
              <span className="bg-amber-100 border border-amber-700/50 rounded px-1.5 py-0.2 shadow-2xs">
                <FractionDisplay numerator={filled} denominator={total} size="xs" className="text-red-950 font-black" />
              </span>
            </span>
            <span className="text-amber-800/90 text-[9px] font-mono font-bold">
              {filled}/{total}
            </span>
          </div>

          {/* Segmented Rod */}
          {total <= 16 ? (
            <div className="w-full h-5 sm:h-6 bg-amber-950/20 border-1.5 border-amber-800 rounded-lg p-0.5 flex gap-0.5 overflow-hidden shadow-inner">
              {Array.from({ length: total }).map((_, i) => {
                const isFilled = i < filled;
                return (
                  <div
                    key={i}
                    className={`flex-1 h-full rounded-xs transition-all flex items-center justify-center text-[8px] font-mono font-bold ${
                      isFilled
                        ? 'shadow-xs border border-white/30 text-white'
                        : 'bg-amber-100/60 border border-amber-600/20 text-amber-900/40'
                    }`}
                    style={{ backgroundColor: isFilled ? color : undefined }}
                  >
                    {i + 1}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="w-full h-4 bg-amber-100 border border-amber-800 rounded-md overflow-hidden relative shadow-inner">
              <div 
                className="h-full transition-all duration-300 shadow-xs"
                style={{ width: `${pct}%`, backgroundColor: color }}
              />
            </div>
          )}

          {/* Subtext info */}
          <div className="flex justify-between text-[9px] font-sans font-semibold text-amber-900/80 px-1">
            <span>{filled} partes conquistadas</span>
            <span>{Math.max(0, total - filled)} partes restantes ({total} total)</span>
          </div>
        </div>
      );
    }

    // 3. KYUDO ARCHERY TARGET MODEL (Kasumi-Mato)
    if (vm.type === 'target') {
      const num = vm.numerator || 3;
      const den = vm.denominator || 8;
      return (
        <div className="game-diagram-plaque flex items-center justify-center gap-3.5 my-2 p-2 sm:p-2.5 max-w-md mx-auto w-full">
          {/* Archery Kasumi-mato target rings */}
          <div className="relative w-12 h-12 sm:w-14 sm:h-14 shrink-0 rounded-full border-2 border-stone-900 shadow-md flex items-center justify-center bg-stone-900 overflow-hidden">
            <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center border border-stone-800">
              <div className="w-7 h-7 rounded-full bg-blue-600 flex items-center justify-center border border-blue-900">
                <div className="w-4 h-4 rounded-full bg-rose-600 flex items-center justify-center border border-rose-900">
                  <div className="w-1.5 h-1.5 rounded-full bg-yellow-300 border border-amber-600 shadow-xs" />
                </div>
              </div>
            </div>
            {/* Kyudo Arrow marker */}
            <div className="absolute top-1.5 right-1.5 text-amber-300 drop-shadow">
              <ToriiArrowEastIcon size={14} className="text-amber-300" />
            </div>
          </div>

          {/* Math details */}
          <div className="flex flex-col items-start leading-tight">
            <div className="flex items-center gap-2">
              <div className="bg-amber-100/90 border border-amber-700/50 rounded-lg px-2 py-0.5 shadow-2xs">
                <FractionDisplay numerator={num} denominator={den} size="sm" className="text-teal-950 font-black" />
              </div>
              <span className="text-[11px] sm:text-xs font-dialogue font-bold text-amber-950">
                Calibragem de Mira & Vento
              </span>
            </div>
            <span className="text-[9.5px] sm:text-[10px] text-amber-900/90 font-dialogue mt-1 font-medium">
              Fração de força da flecha no alvo sagrado
            </span>
          </div>
        </div>
      );
    }

    // 4. ASTROLABE ROTATION / ANGLE COMPASS MODEL (Tanuki Skate)
    if (vm.type === 'angle' && vm.degrees !== undefined) {
      const deg = vm.degrees;
      const num = vm.numerator || Math.round(deg / 45);
      const den = vm.denominator || 8;

      return (
        <div className="game-diagram-plaque flex items-center justify-center gap-3.5 my-2 p-2 sm:p-2.5 max-w-md mx-auto w-full">
          {/* Dial with degree sweep */}
          <div className="relative w-12 h-12 sm:w-14 sm:h-14 shrink-0 rounded-full border-2 border-purple-900 shadow-md flex items-center justify-center overflow-hidden bg-amber-50">
            <div 
              className="absolute inset-0 rounded-full"
              style={{ background: `conic-gradient(#7e22ce 0deg ${deg}deg, #fef3c7 ${deg}deg 360deg)` }}
            />
            {/* Compass axis lines */}
            <div className="absolute w-full h-[1px] bg-purple-950/30" />
            <div className="absolute h-full w-[1px] bg-purple-950/30" />
            {/* Center hub */}
            <div className="w-2 h-2 rounded-full bg-purple-900 border border-purple-300 z-10" />
          </div>

          {/* Degree & fraction display */}
          <div className="flex flex-col items-start leading-tight">
            <div className="flex items-center gap-2">
              <div className="bg-purple-100/90 border border-purple-700/50 rounded-lg px-2 py-0.5 shadow-2xs">
                <FractionDisplay numerator={num} denominator={den} size="sm" className="text-purple-950 font-black" />
              </div>
              <span className="text-[11px] sm:text-xs font-dialogue font-bold text-purple-950">
                Giro no Ar: {deg}°
              </span>
            </div>
            <span className="text-[9.5px] sm:text-[10px] text-purple-900/90 font-dialogue mt-1 font-medium">
              Fração de rotação em relação a 360° (uma volta completa)
            </span>
          </div>
        </div>
      );
    }

    // 5. FRACTION MULTIPLICATION / GRID AREA MODEL
    if (vm.type === 'mult' || vm.type === 'cross') {
      const num1 = vm.numerator || 1;
      const den1 = vm.denominator || 2;
      const num2 = vm.secondaryNumerator || 3;
      const den2 = vm.secondaryDenominator || 4;

      return (
        <div className="game-diagram-plaque flex items-center justify-center gap-3.5 my-2 p-2 sm:p-2.5 max-w-md mx-auto w-full">
          {/* 2D Partitioned grid */}
          <div className="w-12 h-12 shrink-0 border-2 border-amber-900 rounded bg-amber-50 p-0.5 grid grid-cols-2 grid-rows-2 gap-0.5 shadow-md">
            <div className="bg-amber-600 rounded-xs" />
            <div className="bg-amber-300 rounded-xs" />
            <div className="bg-amber-200 rounded-xs" />
            <div className="bg-amber-100 rounded-xs" />
          </div>
          <div className="flex flex-col items-start leading-tight">
            <div className="flex items-center gap-1.5">
              <FractionDisplay numerator={num1} denominator={den1} size="xs" className="text-amber-950 font-black" />
              <span className="font-mono text-xs font-bold text-amber-900">×</span>
              <FractionDisplay numerator={num2} denominator={den2} size="xs" className="text-amber-950 font-black" />
              <span className="font-mono text-xs font-bold text-amber-900">=</span>
              <FractionDisplay numerator={num1 * num2} denominator={den1 * den2} size="xs" className="text-emerald-950 font-black" />
            </div>
            <span className="text-[9.5px] text-amber-900/90 font-dialogue mt-1 font-medium">
              Modelo de área: fração de outra fração multiplicada
            </span>
          </div>
        </div>
      );
    }

    return null;
  };

  // Themed background styling per sport biome
  const getArenaBackgroundStyle = () => {
    switch (biome) {
      case 'BAMBU':
        return 'from-emerald-950/95 via-stone-950/90 to-emerald-950/95';
      case 'NEVE':
        return 'from-sky-950/95 via-stone-950/90 to-slate-950/95';
      case 'LAGO_LOTUS':
        return 'from-teal-950/95 via-stone-950/90 to-cyan-950/95';
      case 'PALACIO_AGUA':
        return 'from-blue-950/95 via-stone-950/90 to-indigo-950/95';
      case 'CIDADE_SKATE':
        return 'from-purple-950/95 via-stone-950/90 to-stone-950/95';
      case 'DESERTO':
        return 'from-amber-950/95 via-stone-950/90 to-yellow-950/95';
      case 'LAVA':
        return 'from-red-950/95 via-stone-950/90 to-rose-950/95';
      default:
        return 'from-stone-950/95 via-slate-950/90 to-stone-950/95';
    }
  };

  // 1. MASTER'S WISDOM / DOJO TOURNAMENT RULES SCREEN
  if (showingExplanation) {
    const exp = getExplanationData(biome);
    return (
      <div 
        className={`absolute inset-0 bg-gradient-to-b ${getArenaBackgroundStyle()} z-40 flex flex-col justify-between p-3 sm:p-5 select-none overflow-y-auto`}
        style={{
          paddingTop: 'calc(0.75rem + env(safe-area-inset-top, 0px))',
          paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom, 0px))',
        }}
      >
        {/* Tournament Arena Pavilion Header */}
        <div className="game-frame-wood rounded-2xl p-2.5 sm:p-3 flex justify-between items-center shadow-2xl border-2 border-amber-500 max-w-xl mx-auto w-full">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl border-2 border-amber-400 flex items-center justify-center font-bold text-white text-sm shadow-md" style={{ backgroundColor: npc.color }}>
              {biome === 'LAVA' ? <SacredFlameIcon size={18} className="text-orange-400 animate-bounce" /> : npc.nome[0]}
            </div>
            <div>
              <div className="text-xs sm:text-sm text-amber-300 font-display tracking-wider uppercase drop-shadow">{npc.nome}</div>
              <div className="text-[9px] sm:text-[10px] text-amber-200/90 font-dialogue font-medium">{exp.esporte}</div>
            </div>
          </div>
          
          <button
            type="button"
            onClick={onClose}
            className="game-btn-stone px-3 py-1.5 rounded-xl text-[9.5px] sm:text-[10.5px] font-display text-amber-200 cursor-pointer flex items-center gap-1.5 border border-stone-600 hover:border-rose-400 hover:text-rose-200"
            style={{ minWidth: '90px' }}
            title="Retornar à exploração da Ilha [ESC]"
          >
            <CloseCrossIcon size={11} className="text-rose-300" />
            <span>Fugir</span>
            <span className="game-keycap game-keycap-rose">ESC</span>
          </button>
        </div>

        {/* Master's Wisdom Scroll Body */}
        <div className="my-auto flex flex-col items-center justify-center max-w-xl mx-auto w-full gap-2 py-1">
          <motion.div 
            initial={{ y: 15, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="game-frame-wood rounded-2xl p-4 sm:p-5 w-full shadow-[0_12px_40px_rgba(0,0,0,0.85)] relative border-2 border-amber-500"
          >
            <div className="flex items-center gap-2 border-b border-amber-900/60 pb-2 mb-2.5">
              <SwordsClashIcon size={18} className="text-amber-400" />
              <h2 className="text-xs sm:text-sm font-display text-amber-300 tracking-wider uppercase">
                {exp.titulo}
              </h2>
            </div>
            
            <p className="text-amber-100 text-[10.5px] sm:text-xs leading-relaxed font-dialogue mb-2.5">
              {exp.conceito}
            </p>
            
            <div className="game-parchment p-2.5 sm:p-3 rounded-xl border border-amber-700/60 mb-2.5 text-[10px] sm:text-[11px] text-amber-950 font-dialogue shadow-inner">
              <strong className="text-red-800 flex items-center gap-1.5 mb-1 font-bold">
                <SacredScrollIcon size={13} className="text-red-800 shrink-0" />
                <span>Princípio do Desafio:</span>
              </strong>
              {exp.regra}
            </div>

            <div className="my-1.5">
              {exp.renderVisual()}
            </div>

            <div className="mt-2.5 bg-amber-500/15 border border-amber-400/40 p-2 sm:p-2.5 rounded-xl text-[9.5px] sm:text-[10.5px] text-amber-200 font-dialogue leading-relaxed flex items-start gap-1.5">
              <LanternLightIcon size={14} className="text-amber-400 shrink-0 mt-0.5" />
              <div>
                <strong className="text-amber-300">Dica de Lucky:</strong> "{exp.dica}"
              </div>
            </div>
          </motion.div>
        </div>

        {/* Navigation Action Podium */}
        <div className="flex gap-3 justify-between items-center max-w-xl mx-auto w-full pt-1">
          <button
            type="button"
            onClick={onClose}
            className="game-btn-stone px-4 py-2 rounded-xl text-rose-300 hover:text-white text-[10px] sm:text-xs font-display tracking-wider cursor-pointer flex items-center gap-1.5"
          >
            <CloseCrossIcon size={11} className="text-rose-300" />
            <span>Voltar à Ilha</span>
            <span className="game-keycap game-keycap-rose">ESC</span>
          </button>
          
          <button
            type="button"
            onClick={() => {
              Som.click();
              setShowingExplanation(false);
            }}
            className="game-btn-torii px-6 py-2.5 text-white font-display text-xs sm:text-sm rounded-2xl cursor-pointer shadow-xl tracking-wider flex items-center gap-2"
          >
            <LightningSpeedIcon size={16} className="text-amber-300" />
            <span>DISPUTAR PARTIDA AGORA!</span>
            <span className="game-keycap">ESPAÇO</span>
          </button>
        </div>
      </div>
    );
  }

  // 2. ACTIVE TOURNAMENT ARENA & SPORT CHALLENGE STAGE
  return (
    <div 
      className={`absolute inset-0 bg-gradient-to-b ${getArenaBackgroundStyle()} z-40 flex flex-col justify-between p-2 sm:p-3 select-none overflow-y-auto`}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
      style={{
        touchAction: 'manipulation',
        paddingTop: 'calc(0.5rem + env(safe-area-inset-top, 0px))',
        paddingBottom: 'calc(0.5rem + env(safe-area-inset-bottom, 0px))',
      }}
    >
      {/* ================= TOURNAMENT ARENA SCOREBOARD (BANZUKE BANNER) ================= */}
      <div className="game-hud-plaque p-2 sm:p-2.5 flex justify-between items-center shadow-[0_8px_24px_rgba(0,0,0,0.85)] border-2 border-amber-600/90 gap-2 max-w-xl mx-auto w-full mb-1">
        {/* Lucky Side */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div className="relative">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-slate-900 border-2 border-amber-400 flex items-center justify-center overflow-hidden shadow-md">
              <svg viewBox="0 0 32 32" className="w-7 h-7 sm:w-8 sm:h-8">
                <polygon points="6,12 3,3 12,7" fill="#b45309" />
                <polygon points="26,12 29,3 20,7" fill="#1e293b" />
                <circle cx="16" cy="18" r="11" fill="#f8fafc" />
                <rect x="5" y="12" width="22" height="4" rx="1" fill="#dc2626" />
                <circle cx="16" cy="14" r="1.5" fill="#facc15" />
                <ellipse cx="12" cy="19" rx="1.5" ry="2" fill="#047857" />
                <ellipse cx="20" cy="19" rx="1.5" ry="2" fill="#047857" />
              </svg>
            </div>
            {/* Level badge */}
            <div className="absolute -bottom-1 -right-1 bg-red-800 border border-amber-300 text-amber-200 text-[7px] font-display px-1 rounded-full leading-none">
              v{playerLevel}
            </div>
          </div>
          <div>
            <div className="text-[10px] sm:text-xs text-amber-200 font-display tracking-wider flex items-center gap-1">
              <span>LUCKY</span>
            </div>
            <div className="mt-0.5">
              {combo > 1 ? (
                <span className="bg-gradient-to-r from-red-800 to-amber-700 text-amber-200 text-[8px] font-mono font-bold px-1.5 py-0.2 rounded-full border border-amber-400/80 shadow-xs flex items-center gap-1 animate-pulse">
                  <GoldenSparkleIcon size={9} className="text-amber-300" />
                  <span>COMBO x{combo}</span>
                </span>
              ) : feedback === 'wrong' ? (
                <span className="text-[8px] sm:text-[8.5px] text-amber-300 font-mono font-bold tracking-tight flex items-center gap-1">
                  <CompassRoseIcon size={11} className="text-amber-400 shrink-0" />
                  <span>FOCADO • TENTAR DE NOVO</span>
                </span>
              ) : (
                <span className="text-[8px] sm:text-[8.5px] text-emerald-300 font-mono font-bold tracking-tight">
                  DESAFIANTE
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Center Round Banner */}
        <div className="flex flex-col items-center px-1">
          <div className="flex items-center gap-1">
            <div className="w-2.5 h-[1px] bg-amber-400/60 hidden xs:block" />
            <span className="text-[8.5px] sm:text-[9.5px] font-display text-amber-300 uppercase tracking-widest text-shadow-hero">
              RODADA {currentRound}
            </span>
            <div className="w-2.5 h-[1px] bg-amber-400/60 hidden xs:block" />
          </div>
          <span className="text-[8px] sm:text-[8.5px] font-dialogue text-amber-200/80 tracking-wide">
            DUELO OFICIAL
          </span>
        </div>

        {/* Boss Guardian Side */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div className="w-20 xs:w-26 sm:w-32 flex flex-col text-right">
            <div className="flex justify-between items-center text-[7.5px] sm:text-[8.5px] font-bold mb-0.5 leading-none">
              <span className="font-mono text-amber-200 tabular-nums">{bossHp}/{maxBossHp}</span>
              <span className="font-display uppercase tracking-wide text-amber-300 truncate max-w-[60px] xs:max-w-[75px]">
                {npc.nome}
              </span>
            </div>
            <div className="w-full h-2 sm:h-2.5 game-hud-meter-channel rounded-full overflow-hidden p-[1px]">
              <div
                className="h-full bg-gradient-to-r from-red-600 via-orange-500 to-amber-400 rounded-full transition-all duration-300 shadow-[0_0_8px_rgba(239,68,68,0.7)]"
                style={{ width: `${(bossHp / maxBossHp) * 100}%` }}
              />
            </div>
          </div>

          <div 
            className="w-8 h-8 rounded-xl border-1.5 border-amber-400 flex items-center justify-center font-bold text-white text-xs shadow-md shrink-0" 
            style={{ backgroundColor: npc.color }}
            title={`Guardião: ${npc.nome}`}
          >
            {biome === 'LAVA' ? <SacredFlameIcon className="text-orange-400 animate-bounce" size={14} /> : npc.nome[0]}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="game-btn-stone px-2 sm:px-2.5 py-1 text-[8px] sm:text-[9px] text-rose-300 hover:text-white rounded-xl font-display cursor-pointer flex items-center gap-1 border border-stone-600 hover:border-rose-400"
            title="Sair do combate e retornar à ilha [ESC]"
          >
            <CloseCrossIcon size={9} className="text-rose-300" />
            <span>Fugir</span>
            <span className="game-keycap game-keycap-rose text-[7.5px] px-1 py-0.2">ESC</span>
          </button>
        </div>
      </div>

      {/* ================= MAIN ARENA STAGE & CHALLENGE SCROLL ================= */}
      <div className="my-auto flex flex-col items-center justify-center max-w-xl mx-auto w-full py-1">
        {/* Dynamic Sport Visual View */}
        <div className="w-full mb-1.5 filter drop-shadow-[0_6px_20px_rgba(0,0,0,0.8)]">
          <SportVisual biome={biome} feedback={feedback} bossHp={bossHp} />
        </div>

        {/* ================= THE SACRED CHAMPION CHALLENGE SCROLL (MAKIMONO) ================= */}
        <div className="w-full relative shadow-[0_12px_32px_rgba(0,0,0,0.75)] rounded-2xl overflow-hidden mb-2 border-2 border-amber-800/90">
          {/* Top Makimono Wooden Roller with Brass End Ferrules */}
          <div className="w-full h-3 sm:h-3.5 bg-gradient-to-r from-stone-900 via-amber-950 to-stone-900 flex items-center justify-between px-2 border-b border-amber-600/70">
            <div className="w-3.5 h-1.5 rounded-xs bg-gradient-to-r from-amber-600 via-yellow-400 to-amber-700 shadow-xs" />
            <div className="h-[1px] w-16 sm:w-28 bg-amber-400/30" />
            <div className="w-3.5 h-1.5 rounded-xs bg-gradient-to-r from-amber-600 via-yellow-400 to-amber-700 shadow-xs" />
          </div>

          {/* Authentic Japanese Washi Parchment Surface */}
          <div className="game-parchment p-3 sm:p-3.5 relative text-stone-950">
            {/* Header Tournament Ribbon */}
            <div className="flex items-center justify-between gap-1.5 mb-2 pb-1.5 border-b border-amber-800/30">
              <div className="flex items-center gap-1.5">
                <span className="stamp-inkan text-[7.5px] sm:text-[8.5px] px-1.5 py-0.5 font-bold tracking-wider font-display shrink-0">
                  印 PROVA DO DOJO
                </span>
                <span className="text-[9px] sm:text-[10.5px] font-display text-amber-950 tracking-wide uppercase truncate">
                  {biome === 'BAMBU' && 'Dojo de Bambu • Ping Pong'}
                  {biome === 'NEVE' && 'Pico Congelado • Escalada'}
                  {biome === 'LAGO_LOTUS' && 'Lago de Lótus • Arquearia'}
                  {biome === 'PALACIO_AGUA' && 'Palácio Submarino • Nado'}
                  {biome === 'CIDADE_SKATE' && 'Praça do Tanuki • Skate'}
                  {biome === 'DESERTO' && 'Dunas de Areia • Maratona'}
                  {biome === 'LAVA' && 'Caldeira do Oni • Rugby'}
                </span>
              </div>

              <div className="bg-amber-950 text-amber-200 text-[8px] sm:text-[9px] font-mono px-2 py-0.5 rounded-full border border-amber-600 shadow-xs shrink-0">
                RODADA {currentRound}
              </div>
            </div>

            {/* Split Question Presentation: Narrative Lore vs Math Action Directive */}
            {(() => {
              const full = question.question.trim();
              const sentences = full.split(/(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÂÊÔÃÕÇ"'])/);
              let narrative = '';
              let directive = full;

              if (sentences.length > 1) {
                directive = sentences[sentences.length - 1];
                narrative = sentences.slice(0, sentences.length - 1).join(' ');
              }

              return (
                <div className="space-y-2 text-left">
                  {/* Narrative Scenario Lore */}
                  {narrative && (
                    <div className="text-stone-800 font-dialogue font-medium text-xs sm:text-[13.5px] leading-relaxed text-shadow-ink px-1">
                      <FractionMathText 
                        text={narrative}
                        size="sm"
                        fractionClassName="text-red-950 font-black"
                      />
                    </div>
                  )}

                  {/* Core Challenge Directive Banner (Golden Rimmed Plaque) */}
                  <div className="bg-gradient-to-r from-amber-100/95 via-amber-50/95 to-amber-100/95 border-2 border-amber-500/80 rounded-xl p-2.5 sm:p-3 shadow-xs relative">
                    <div className="flex items-center gap-1.5 text-[9px] sm:text-[10px] font-display text-amber-900 uppercase tracking-wider mb-1">
                      <BookmarkRibbonIcon size={13} className="text-amber-800 shrink-0" />
                      <span>Desafio da Partida:</span>
                    </div>

                    <div className="text-stone-950 font-dialogue font-extrabold text-xs sm:text-sm md:text-[14.5px] leading-snug">
                      <FractionMathText 
                        text={directive}
                        size="md"
                        fractionClassName="text-red-950 font-black"
                      />
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Visual Educational Model Diagram */}
            {renderQuestionVisual()}
          </div>

          {/* Bottom Makimono Wooden Roller with Brass End Ferrules */}
          <div className="w-full h-3 sm:h-3.5 bg-gradient-to-r from-stone-900 via-amber-950 to-stone-900 flex items-center justify-between px-2 border-t border-amber-600/70">
            <div className="w-3.5 h-1.5 rounded-xs bg-gradient-to-r from-amber-600 via-yellow-400 to-amber-700 shadow-xs" />
            <div className="h-[1px] w-16 sm:w-28 bg-amber-400/30" />
            <div className="w-3.5 h-1.5 rounded-xs bg-gradient-to-r from-amber-600 via-yellow-400 to-amber-700 shadow-xs" />
          </div>
        </div>

        {/* Dynamic Impact Feedback Banner with High Contrast and Respectful Design */}
        <AnimatePresence>
          {feedback && (
            <motion.div
              initial={{ scale: 0.88, opacity: 0, y: -6 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.94, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 380, damping: 24 }}
              className="w-full flex flex-col items-center gap-1.5 mb-2"
            >
              <div
                className={`font-display flex items-center justify-center gap-2.5 tracking-wider uppercase text-xs sm:text-sm px-5 py-2 rounded-2xl border shadow-lg ${
                  feedback === 'correct' 
                    ? 'game-feedback-badge-correct' 
                    : 'game-feedback-badge-review'
                }`}
              >
                {feedback === 'correct' ? (
                  bossHp === 0 ? (
                    <>
                      <TrophyChaliceIcon size={18} className="text-yellow-300 shrink-0" />
                      <span className="text-yellow-200">VITÓRIA SAGRADA! PERGAMINHO CONQUISTADO!</span>
                      <GoldenSparkleIcon size={16} className="text-amber-300 shrink-0" />
                    </>
                  ) : (
                    <>
                      <InkanCheckIcon size={18} className="text-emerald-300 shrink-0" />
                      <span>GOLPE CERTEIRO! PONTO CONQUISTADO!</span>
                      <GoldenSparkleIcon size={15} className="text-amber-300 shrink-0" />
                    </>
                  )
                ) : (
                  <>
                    <CompassRoseIcon size={17} className="text-amber-300 shrink-0" />
                    <span>QUASE LÁ! OBSERVE A DICA DO MESTRE:</span>
                    <HelpTalismanIcon size={16} className="text-amber-400 shrink-0" />
                  </>
                )}
              </div>

              {/* Master's Educational Wisdom Scroll for Reinforcement with Bordeaux Ribbon */}
              {question.explanation && (
                <motion.div
                  initial={{ y: 6, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.08, duration: 0.2 }}
                  className="game-parchment rounded-xl px-3.5 py-3 border-2 border-amber-700/80 border-t-4 border-t-red-800 shadow-lg text-stone-900 text-[10.5px] sm:text-xs font-dialogue font-semibold flex flex-col gap-2 max-w-lg mx-auto w-full relative overflow-hidden"
                >
                  <div className="flex items-start gap-2.5 w-full">
                    <SacredScrollIcon size={18} className="text-red-800 shrink-0 mt-0.5" />
                    <div className="flex-1 text-stone-950 leading-relaxed">
                      <div className="text-red-900 font-display text-[9.5px] sm:text-[10px] uppercase tracking-wider mb-0.5">
                        Sabedoria do Mestre:
                      </div>
                      <FractionMathText text={question.explanation} size="sm" fractionClassName="text-red-950 font-black" />
                    </div>
                  </div>

                  {/* Pacing progress line showing review absorption time before next turn */}
                  <div className="w-full h-1 bg-amber-950/20 rounded-full overflow-hidden mt-1">
                    <motion.div
                      initial={{ width: '0%' }}
                      animate={{ width: '100%' }}
                      transition={{ duration: 1.25, ease: 'linear' }}
                      className="h-full bg-gradient-to-r from-red-800 via-amber-600 to-amber-700 rounded-full"
                    />
                  </div>
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Coloring Grid Bar Mode (Otohime Coral Measuring Tablet) */}
        {question.partesTotais !== undefined && (
          <div className="w-full flex flex-col items-center gap-2">
            {/* Coral Bar Header & Live Ratio Counter */}
            <div className="w-full flex justify-between items-center text-[10px] sm:text-[11px] font-dialogue font-bold text-amber-200 px-1">
              <span className="flex items-center gap-1.5">
                <CompassRoseIcon size={13} className="text-cyan-400" />
                <span>Barra de Energia Aquática:</span>
                <span className="text-amber-400 font-mono">
                  (Pinte {question.objetivoPintar}/{question.partesTotais})
                </span>
              </span>
              <span className={`border rounded-lg px-2 py-0.5 font-mono text-[9.5px] transition-colors ${
                feedback === 'wrong'
                  ? 'bg-amber-950/90 border-amber-500/80 text-amber-200'
                  : 'bg-sky-950/90 border-sky-400/60 text-sky-200'
              }`}>
                {selectedCells.filter(Boolean).length} de {question.partesTotais} selecionadas
              </span>
            </div>

            {/* Sacred Gemstone / Water Coral Flute Cells */}
            <div className="w-full game-frame-wood rounded-2xl p-1.5 overflow-hidden flex gap-1.5 h-12 sm:h-14 border-2 border-amber-600/90 shadow-xl">
              {new Array(question.partesTotais).fill(null).map((_, i) => {
                const isSelected = selectedCells[i];
                return (
                  <button
                    key={i}
                    onClick={() => handleCellClick(i)}
                    disabled={feedback !== null}
                    className={`game-color-cell flex-1 h-full font-mono text-xs sm:text-sm font-bold flex flex-col items-center justify-center gap-0.5 select-none ${
                      isSelected 
                        ? feedback === 'wrong'
                          ? 'game-color-cell-review'
                          : 'game-color-cell-active' 
                        : ''
                    }`}
                  >
                    <span className="leading-none text-[11px] sm:text-xs">
                      {i + 1}/{question.partesTotais}
                    </span>
                    <span className={`w-1.5 h-1.5 rounded-full transition-colors ${
                      isSelected 
                        ? feedback === 'wrong'
                          ? 'bg-amber-300 shadow-[0_0_6px_#f59e0b]'
                          : 'bg-cyan-200 shadow-[0_0_6px_#38bdf8]' 
                        : 'bg-stone-600'
                    }`} />
                  </button>
                );
              })}
            </div>

            <button
              onClick={handlePintarSubmit}
              disabled={feedback !== null}
              className={`game-btn-torii rounded-2xl font-display text-xs sm:text-sm tracking-wider flex items-center justify-center gap-2 py-2.5 px-6 shadow-xl w-full sm:w-auto ${
                feedback !== null ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
              }`}
            >
              <LightningSpeedIcon size={16} className="text-amber-300" />
              <span>LANÇAR RESPOSTA SAGRADA</span>
              <span className="game-keycap">ESPAÇO</span>
            </button>
          </div>
        )}

        {/* Multiple Choice Alternatives Mode with Collectible Japanese Ema Wooden Tablets */}
        {question.alternatives && (
          <div className="w-full grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-2.5">
            {question.alternatives.map((alt, i) => {
              const isSelected = selectedChoiceIdx === i;
              const isCorrectAnswer = i === question.correctAnswerIdx;
              
              let cardClass = 'game-math-card';
              let badgeClass = 'bg-gradient-to-b from-stone-900 via-stone-950 to-stone-900 border-1.5 border-amber-400/80 text-amber-300 font-display font-black shadow-xs';
              let badgeContent: React.ReactNode = `${i + 1}`;
              let helperText: string | null = null;

              if (feedback === 'correct') {
                if (isCorrectAnswer) {
                  cardClass = 'game-math-card game-math-card-correct';
                  badgeClass = 'bg-emerald-500 border-white text-emerald-950 font-black shadow-md';
                  badgeContent = <InkanCheckIcon size={15} color="#052e16" />;
                  helperText = 'Correta!';
                } else {
                  cardClass = 'game-math-card game-math-card-dimmed';
                }
              } else if (feedback === 'wrong') {
                if (isSelected) {
                  // The child's chosen answer - presented gently as a review point
                  cardClass = 'game-math-card game-math-card-wrong';
                  badgeClass = 'bg-amber-700 border-amber-300 text-amber-100 font-bold shadow-md';
                  badgeContent = <RetryBrushIcon size={13} className="text-amber-100" />;
                  helperText = 'Sua tentativa';
                } else if (isCorrectAnswer) {
                  // The actual solution highlighted gently for natural learning
                  cardClass = 'game-math-card game-math-card-solution';
                  badgeClass = 'bg-emerald-500 border-white text-white font-black shadow-md';
                  badgeContent = <InkanCheckIcon size={15} color="#ffffff" />;
                  helperText = 'Solução correta';
                } else {
                  cardClass = 'game-math-card game-math-card-dimmed';
                }
              }

              return (
                <button
                  key={i}
                  onClick={() => handleMultipleChoice(i)}
                  disabled={feedback !== null}
                  className={`w-full py-2.5 sm:py-3 px-3.5 flex flex-col items-center justify-center gap-1.5 relative select-none ${cardClass}`}
                  style={{ minHeight: '54px' }}
                >
                  <div className="flex items-center justify-center gap-2.5 w-full">
                    {/* Dedicated Kuro-Urushi Lacquer Medallion with Gold Leaf Numeral */}
                    <span className={`w-6 h-6 sm:w-6.5 sm:h-6.5 rounded-full border-1.5 text-[10.5px] sm:text-[11.5px] font-black flex items-center justify-center font-display shrink-0 transition-colors ${badgeClass}`}>
                      {badgeContent}
                    </span>
                    
                    {/* Mathematical Expression with Upgraded Fraction Typography */}
                    <div className="font-extrabold text-sm sm:text-base leading-none flex items-center justify-center tracking-normal">
                      <AlternativeMathLabel content={alt} size="md" />
                    </div>
                  </div>

                  {/* Contextual Non-Punishing Educational Label during Feedback */}
                  {helperText && (
                    <span className={`text-[8px] sm:text-[8.5px] font-dialogue font-bold uppercase tracking-wider ${
                      isCorrectAnswer ? 'text-emerald-300' : 'text-amber-200/90'
                    }`}>
                      {helperText}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* ================= PROMPT 40: CEREMONIAL ARENA VICTORY & REWARDS PANEL ================= */}
      <AnimatePresence>
        {showMatchVictory && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-stone-950/85 backdrop-blur-md select-none">
            {/* Ambient Floating Sakura Petals & Golden Sparks */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
              {/* Radial Golden Dawn Bloom */}
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[radial-gradient(circle_at_center,_rgba(245,158,11,0.24)_0%,_transparent_70%)]" />

              {/* Golden Sunburst Rays */}
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[650px] h-[650px] pointer-events-none opacity-20 anim-sunburst-spin">
                <svg viewBox="0 0 500 500" className="w-full h-full fill-amber-300">
                  {Array.from({ length: 16 }).map((_, i) => (
                    <polygon
                      key={i}
                      points="250,250 230,0 270,0"
                      transform={`rotate(${(i * 360) / 16} 250 250)`}
                      opacity="0.4"
                    />
                  ))}
                </svg>
              </div>

              {/* Floating Golden Sparks */}
              {victorySparkles.map((s) => (
                <motion.div
                  key={`match-sparkle-${s.id}`}
                  initial={{ y: '100vh', x: `${s.x}vw`, scale: 0.5, opacity: 0 }}
                  animate={{
                    y: '-10vh',
                    x: [`${s.x}vw`, `${s.x + (s.id % 2 === 0 ? 3 : -3)}vw`, `${s.x}vw`],
                    rotate: [0, 90, 180],
                    opacity: [0, s.opacity, s.opacity, 0],
                    scale: [0.6, 1.2, 0.5],
                  }}
                  transition={{
                    duration: s.duration + 2.5,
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

              {/* Floating Sakura Petals */}
              {victoryPetals.map((p) => (
                <motion.div
                  key={`match-petal-${p.id}`}
                  initial={{ y: -20, x: `${p.x}vw`, rotate: p.rotateStart, opacity: 0 }}
                  animate={{
                    y: '105vh',
                    x: [`${p.x}vw`, `${p.x + (p.id % 2 === 0 ? 3 : -3)}vw`, `${p.x}vw`],
                    rotate: p.rotateStart + 360,
                    opacity: [0, p.opacity, p.opacity, 0],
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

            {/* Main Ceremonial Wooden Plaque */}
            <motion.div
              initial={{ scale: 0.88, opacity: 0, y: 16 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="relative w-full max-w-lg game-frame-wood rounded-2xl p-4 sm:p-5 border-2 border-amber-500 shadow-[0_20px_60px_rgba(0,0,0,0.9)] flex flex-col items-center gap-3.5 z-10 text-center"
            >
              {/* Shinto Brass Corner Brackets */}
              <div className="game-corner-ornament game-corner-tl" />
              <div className="game-corner-ornament game-corner-tr" />
              <div className="game-corner-ornament game-corner-bl" />
              <div className="game-corner-ornament game-corner-br" />

              {/* Inkan Seal Ribbon */}
              <div className="flex items-center gap-2 px-3 py-0.5 rounded-full bg-stone-900 border border-amber-500/70 shadow-sm text-[9px] font-display text-amber-300 tracking-widest uppercase">
                <GoldenSparkleIcon size={12} className="text-amber-400" />
                <span>Rali Sagrado das Frações Concluído</span>
                <GoldenSparkleIcon size={12} className="text-amber-400" />
              </div>

              {/* Illuminated Sacred Scroll Dais */}
              <div className="relative my-0.5 flex items-center justify-center">
                <div 
                  className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl border-2 flex items-center justify-center shadow-lg relative ceremonial-scroll-aura"
                  style={{
                    backgroundColor: `${BIOME_SCROLL_DATA[biome]?.accent || '#f59e0b'}20`,
                    borderColor: BIOME_SCROLL_DATA[biome]?.accent || '#f59e0b',
                  }}
                >
                  <SportScrollIcon biome={biome} size={36} accentColor={BIOME_SCROLL_DATA[biome]?.accent || '#f59e0b'} />
                  {/* Imperial Inkan Stamp on Corner */}
                  <span className="absolute -bottom-1 -right-1 stamp-inkan text-[8px] font-mono font-black px-1.5 py-0.2 bg-red-950/90 text-red-400 border-red-500">
                    勝
                  </span>
                </div>
              </div>

              {/* Title & Victory Directive */}
              <div>
                <h2 className="text-xl sm:text-2xl font-display text-transparent bg-clip-text bg-gradient-to-b from-yellow-200 via-amber-300 to-amber-500 tracking-wide uppercase drop-shadow">
                  {BIOME_SCROLL_DATA[biome]?.name || 'Pergaminho Sagrado'}
                </h2>
                <p className="text-[10px] sm:text-xs font-dialogue font-semibold text-amber-200/90 mt-0.5">
                  Vitória na Arena • Desafio de {npc.nome} superado com mestria!
                </p>
              </div>

              {/* 4 Rewards Conquered Grid */}
              <div className="grid grid-cols-2 gap-2 w-full text-left">
                {/* Reward 1: Sacred Scroll */}
                <div className="game-hud-plaque rounded-xl p-2 border border-amber-500/60 shadow-sm flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-amber-950/80 border border-amber-500/80 flex items-center justify-center shrink-0">
                    <SacredScrollIcon size={15} className="text-amber-300" />
                  </div>
                  <div className="min-w-0 flex-1 leading-tight">
                    <div className="text-[9.5px] font-display text-amber-200 truncate">Pergaminho</div>
                    <div className="text-[8px] font-dialogue text-emerald-300 font-bold">+1 ao Compêndio</div>
                  </div>
                </div>

                {/* Reward 2: Sacred Crystal */}
                <div className="game-hud-plaque rounded-xl p-2 border border-amber-500/60 shadow-sm flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-amber-950/80 border border-amber-500/80 flex items-center justify-center shrink-0">
                    <CrystalShardIcon size={15} className="text-sky-300" />
                  </div>
                  <div className="min-w-0 flex-1 leading-tight">
                    <div className="text-[9.5px] font-display text-amber-200 truncate">Cristal Sagrado</div>
                    <div className="text-[8px] font-dialogue text-sky-300 font-bold">+1 Consagrado</div>
                  </div>
                </div>

                {/* Reward 3: Vitality Restored */}
                <div className="game-hud-plaque rounded-xl p-2 border border-amber-500/60 shadow-sm flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-emerald-950/80 border border-emerald-500/80 flex items-center justify-center shrink-0">
                    <VitalityHeartIcon size={15} filled={true} className="text-rose-400" />
                  </div>
                  <div className="min-w-0 flex-1 leading-tight">
                    <div className="text-[9.5px] font-display text-amber-200 truncate">Energia Vital</div>
                    <div className="text-[8px] font-dialogue text-emerald-300 font-bold">100 HP Restaurada</div>
                  </div>
                </div>

                {/* Reward 4: Hero Rank */}
                <div className="game-hud-plaque rounded-xl p-2 border border-amber-500/60 shadow-sm flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-amber-950/80 border border-amber-500/80 flex items-center justify-center shrink-0">
                    <HeroAwardMedalIcon size={15} className="text-amber-400" />
                  </div>
                  <div className="min-w-0 flex-1 leading-tight">
                    <div className="text-[9.5px] font-display text-amber-200 truncate">Grau do Herói</div>
                    <div className="text-[8px] font-dialogue text-amber-300 font-bold">+1 Nível no Dojo</div>
                  </div>
                </div>
              </div>

              {/* Master's Lore Praise Ribbon */}
              <div className="w-full game-parchment rounded-xl p-2.5 border border-amber-700/60 shadow-xs relative">
                <p className="text-[10px] sm:text-[11px] text-amber-950 font-dialogue font-medium leading-relaxed italic">
                  "{BIOME_SCROLL_DATA[biome]?.lorePraise || 'Sua coragem e conhecimento brilham em toda a ilha!'}"
                </p>
              </div>

              {/* Grand Action Button */}
              <button
                type="button"
                onClick={() => {
                  Som.click();
                  onVictory({ flawless: combo >= 3 });
                }}
                className="w-full game-btn-gold py-3 px-4 rounded-xl text-stone-950 font-display text-xs sm:text-sm cursor-pointer shadow-lg flex items-center justify-center gap-2 tracking-wider sacred-glow active:scale-98 transition-transform"
              >
                <TrophyChaliceIcon size={16} className="shrink-0" />
                <span>RECEBER RECOMPENSAS E RETORNAR À ILHA</span>
                <span className="game-keycap text-[8.5px] px-1.5 py-0.5 ml-1">ESPAÇO</span>
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ================= FOOTER TOURNAMENT STATUS ================= */}
      <div className="flex justify-between items-center text-[9px] sm:text-[10px] text-amber-200/80 border-t border-amber-900/60 pt-1.5 font-dialogue font-medium max-w-xl mx-auto w-full">
        <span className="flex items-center gap-1.5">
          <TrophyChaliceIcon size={13} className="text-amber-400" />
          <span>Torneio Oficial das Frações • Champion Island</span>
        </span>
        <span className="hidden xs:inline-flex items-center gap-1 text-amber-300/80 font-dialogue text-[9px]">
          <span>Atalhos:</span>
          <span className="game-keycap text-[7.5px] px-1 py-0.2">1</span>
          <span className="game-keycap text-[7.5px] px-1 py-0.2">2</span>
          <span className="game-keycap text-[7.5px] px-1 py-0.2">3</span>
          <span>ou</span>
          <span className="game-keycap game-keycap-rose text-[7.5px] px-1 py-0.2">ESC</span>
        </span>
      </div>
    </div>
  );
};
