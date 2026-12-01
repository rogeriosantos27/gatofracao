/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Som } from '../sound';
import {
  DialogueChoice,
  DialogueLine,
  LuckyExpression,
  NPC,
  SideQuestState,
  TeamId,
  TextSpeedMode,
  VillagerDefinition,
} from '../types';
import { TEAM_METADATA, TeamStanding } from '../teamLeadersAndCamps';
import { PixelPortrait } from './PixelPortrait';
import { FractionDisplay } from './FractionMathText';
import {
  getBiomeFrameTheme,
  normalizePortraitExpression,
} from '../portraitSpriteRenderer';
import {
  getVoiceProfile,
  isSpokenAlphanumeric,
  playVoiceBlip,
} from '../dialogueVoiceSynth';
import {
  TrophyChaliceIcon,
  PlayArrowIcon,
  GoldenSparkleIcon,
  CloseCrossIcon,
  CheckSealIcon,
} from './GameIcons';

export interface DialogueBoxOverlayProps {
  npc: NPC;
  onComplete: () => void;
  onClose: () => void;
  selectedTeam?: TeamId | null;
  onSelectTeam?: (team: TeamId) => void;
  leaderboardStandings?: TeamStanding[];
  villagerDef?: VillagerDefinition;
  villagerQuestState?: SideQuestState;
  pendingDeliveriesForTarget?: VillagerDefinition[];
  onAcceptDelivery?: (villagerId: string) => void;
  onCompleteDelivery?: (giverVillagerId: string) => void;
  onSolveVillagerFraction?: (villagerId: string, correct: boolean) => void;
  onOpenVillagerChallenge?: (villagerDef: VillagerDefinition) => void;
  freeRoamUnlocked?: boolean;
  onOpenShrineCeremony?: () => void;
  onOpenTimeAttack?: () => void;
  isTouch?: boolean;
  textSpeed?: TextSpeedMode;
  highContrast?: boolean;
  reducedMotion?: boolean;
}

export type DialogOverlayProps = DialogueBoxOverlayProps;

export type DialogueToken =
  | { type: 'text'; value: string }
  | { type: 'hl'; value: string }
  | { type: 'shake'; value: string }
  | {
      type: 'frac';
      raw: string;
      whole?: string;
      numerator: string;
      denominator: string;
    };

export interface DialogueHistoryEntry {
  id: string;
  lineIndex: number;
  speaker: 'LUCKY' | 'NPC';
  speakerName: string;
  text: string;
}

interface NormalizedLine {
  speaker: 'LUCKY' | 'NPC';
  expression: LuckyExpression;
  speakerName: string;
  text: string;
  choices?: DialogueChoice[];
}

function normalizeDialogueLine(
  line: DialogueLine | undefined,
  defaultNpcName: string
): NormalizedLine {
  if (!line) {
    return {
      speaker: 'NPC',
      expression: 'neutral',
      speakerName: defaultNpcName,
      text: '',
    };
  }
  if (typeof line === 'string') {
    return {
      speaker: 'NPC',
      expression: 'neutral',
      speakerName: defaultNpcName,
      text: line,
    };
  }
  return {
    speaker: line.speaker,
    expression: line.expression ?? 'neutral',
    speakerName: line.speaker === 'LUCKY' ? 'Lucky' : line.speakerName ?? defaultNpcName,
    text: line.text,
    choices: line.choices,
  };
}

function getExpressionBadge(
  speaker: 'LUCKY' | 'NPC',
  expr: LuckyExpression,
  npcBadgeText: string
): string {
  const normalized = normalizePortraitExpression(expr);
  if (speaker === 'LUCKY') {
    switch (normalized) {
      case 'thinking':
        return 'PENSATIVA ?';
      case 'determined':
        return 'DETERMINADA';
      case 'happy':
        return 'ANIMADA ★';
      case 'surprised':
        return 'SURPRESA !';
      case 'neutral':
      default:
        return 'EXPLORADORA';
    }
  }
  switch (normalized) {
    case 'thinking':
      return `${npcBadgeText} • ?`;
    case 'surprised':
      return `${npcBadgeText} • !`;
    case 'happy':
      return `${npcBadgeText} ★`;
    default:
      return npcBadgeText;
  }
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const STATIC_HIGHLIGHT_KEYWORDS = [
  'Praça Central',
  'Praça Torii',
  'Floresta de Bambu',
  'Montanha Nevada',
  'Lago de Lótus',
  'Cidade Tanooki',
  'Praia Tropical',
  'Palácio Subaquático',
  'Campo de Lava',
  'Equipa Azul',
  'Equipa Vermelha',
  'Equipa Amarela',
  'Equipa Verde',
  'Irmãos Oni',
  'Aka-Oni',
  'Ao-Oni',
  'Totem Guia',
  'Numerador',
  'Denominador',
  'Denominador Comum',
  'Simplificação',
  'Simplificar',
  'Pergaminhos',
  'Pergaminho',
  'Frações',
  'Fração',
  'Troféus',
  'Troféu',
  'Noroeste',
  'Nordeste',
  'Sudoeste',
  'Sudeste',
  'Norte',
  'Sul',
  'Leste',
  'Oeste',
  'Lucky',
  'Tengu',
  'Fukuro',
  'Yoichi',
  'Otohime',
  'Tanuki',
  'Kijimuna',
  'Ushi',
  'Karasu',
  'Inari',
  'Kappa',
];

const INLINE_TAG_REGEX = /\[(frac|hl|shake):([^\]]+)\]/g;

/**
 * Parses safe inline dialogue markup (`[frac:3/4]`, `[hl:term]`, `[shake:alert]`)
 * without using HTML injection.
 */
export function parseDialogueMarkup(raw: string): DialogueToken[] {
  if (!raw) return [];
  const tokens: DialogueToken[] = [];
  let lastIndex = 0;

  INLINE_TAG_REGEX.lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = INLINE_TAG_REGEX.exec(raw)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: 'text', value: raw.slice(lastIndex, match.index) });
    }

    const tag = match[1];
    const body = match[2];

    if (tag === 'frac') {
      const mixedMatch = body.trim().match(/^(\d+)\s+(\d+)\/(\d+)$/);
      const simpleMatch = body.trim().match(/^(\d+)\/(\d+)$/);
      if (mixedMatch) {
        tokens.push({
          type: 'frac',
          raw: body.trim(),
          whole: mixedMatch[1],
          numerator: mixedMatch[2],
          denominator: mixedMatch[3],
        });
      } else if (simpleMatch) {
        tokens.push({
          type: 'frac',
          raw: body.trim(),
          numerator: simpleMatch[1],
          denominator: simpleMatch[2],
        });
      } else {
        tokens.push({ type: 'hl', value: body });
      }
    } else if (tag === 'hl') {
      tokens.push({ type: 'hl', value: body });
    } else if (tag === 'shake') {
      tokens.push({ type: 'shake', value: body });
    }

    lastIndex = INLINE_TAG_REGEX.lastIndex;
  }

  if (lastIndex < raw.length) {
    tokens.push({ type: 'text', value: raw.slice(lastIndex) });
  }

  return tokens;
}

export function getDialogueVisibleLength(tokens: DialogueToken[]): number {
  let count = 0;
  for (const token of tokens) {
    if (token.type === 'frac') {
      count += 1;
    } else {
      count += Array.from(token.value).length;
    }
  }
  return count;
}

/**
 * Slices parsed tokens by visible character units so raw markup tags (`[frac:...`)
 * never leak mid-typewriter.
 */
export function sliceDialogueTokens(
  tokens: DialogueToken[],
  visibleCount: number
): { slicedTokens: DialogueToken[]; lastRevealedChar: string } {
  if (visibleCount <= 0) {
    return { slicedTokens: [], lastRevealedChar: '' };
  }

  const slicedTokens: DialogueToken[] = [];
  let remaining = visibleCount;
  let lastRevealedChar = '';

  for (const token of tokens) {
    if (remaining <= 0) break;

    if (token.type === 'frac') {
      slicedTokens.push(token);
      remaining -= 1;
      lastRevealedChar = token.denominator.slice(-1) || '1';
      continue;
    }

    const chars = Array.from(token.value);
    if (remaining >= chars.length) {
      slicedTokens.push(token);
      remaining -= chars.length;
      lastRevealedChar = chars[chars.length - 1] ?? lastRevealedChar;
    } else {
      const partial = chars.slice(0, remaining).join('');
      slicedTokens.push({ ...token, value: partial });
      lastRevealedChar = chars[remaining - 1] ?? lastRevealedChar;
      remaining = 0;
    }
  }

  return { slicedTokens, lastRevealedChar };
}

export function getBaseCharDelayMs(speed: TextSpeedMode): number {
  switch (speed) {
    case 'instant':
      return 0;
    case 'fast':
      return 11;
    case 'normal':
    default:
      return 26;
  }
}

export function getPunctuationPauseMs(ch: string, speed: TextSpeedMode): number {
  if (speed === 'instant') return 0;
  if (ch === ',') return 90;
  if (ch === '.' || ch === '!' || ch === '?') return 180;
  return 0;
}

export function extractReadableLineText(tokens: DialogueToken[]): string {
  return tokens
    .map((t) => (t.type === 'frac' ? t.raw : t.value))
    .join('');
}

export const DialogueBoxOverlay: React.FC<DialogueBoxOverlayProps> = ({
  npc,
  onComplete,
  onClose,
  selectedTeam = null,
  onSelectTeam,
  leaderboardStandings = [],
  villagerDef,
  villagerQuestState = 'NOT_STARTED',
  pendingDeliveriesForTarget = [],
  onAcceptDelivery,
  onCompleteDelivery,
  onOpenVillagerChallenge,
  freeRoamUnlocked = false,
  onOpenShrineCeremony,
  onOpenTimeAttack,
  isTouch = false,
  textSpeed = 'normal',
  highContrast = false,
  reducedMotion = false,
}) => {
  const [currentLineIdx, setCurrentLineIdx] = useState(0);
  const [visibleCount, setVisibleCount] = useState(0);
  const [isTyping, setIsTyping] = useState(false);
  const [speakingFrame, setSpeakingFrame] = useState(0);
  const [justAcceptedDelivery, setJustAcceptedDelivery] = useState(false);
  const [deliveredSenderIds, setDeliveredSenderIds] = useState<string[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [spokenHistory, setSpokenHistory] = useState<DialogueHistoryEntry[]>([]);
  const [selectedChoiceIdx, setSelectedChoiceIdx] = useState(0);
  const [announcedFinalText, setAnnouncedFinalText] = useState('');

  const timeoutRef = useRef<number | null>(null);
  const readyForKeysRef = useRef(false);
  const spokenAlnumCountRef = useRef(0);
  const choiceRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const boxRef = useRef<HTMLDivElement | null>(null);

  const lines = npc.dialogue;
  const currentLine = useMemo(
    () => normalizeDialogueLine(lines[currentLineIdx], npc.nome),
    [lines, currentLineIdx, npc.nome]
  );

  const parsedTokens = useMemo(
    () => parseDialogueMarkup(currentLine.text),
    [currentLine.text]
  );

  const totalVisibleUnits = useMemo(
    () => getDialogueVisibleLength(parsedTokens),
    [parsedTokens]
  );

  const { slicedTokens } = useMemo(
    () => sliceDialogueTokens(parsedTokens, visibleCount),
    [parsedTokens, visibleCount]
  );

  const readableCurrentText = useMemo(
    () => extractReadableLineText(parsedTokens),
    [parsedTokens]
  );

  const isLuckySpeaking = currentLine.speaker === 'LUCKY';
  const portraitTheme = useMemo(
    () => getBiomeFrameTheme(npc.biome, npc.mask, isLuckySpeaking),
    [npc.biome, npc.mask, isLuckySpeaking]
  );

  const voiceProfile = useMemo(
    () =>
      getVoiceProfile(
        currentLine.speaker,
        npc.mask,
        npc.villagerVariantColor ?? npc.color
      ),
    [currentLine.speaker, npc.mask, npc.villagerVariantColor, npc.color]
  );

  // Evita que a mesma tecla ESPAÇO/E que abriu o diálogo pule imediatamente a primeira fala
  useEffect(() => {
    readyForKeysRef.current = false;
    const readyTimer = window.setTimeout(() => {
      readyForKeysRef.current = true;
    }, 80);
    return () => window.clearTimeout(readyTimer);
  }, [npc]);

  // Reset conversa ao trocar de NPC
  useEffect(() => {
    setCurrentLineIdx(0);
    setSpokenHistory([]);
    setShowHistory(false);
    setSelectedChoiceIdx(0);
  }, [npc]);

  // Regista até às últimas 10 falas faladas na conversa atual
  useEffect(() => {
    if (!currentLine.text) return;
    setSpokenHistory((prev) => {
      const entryId = `${currentLineIdx}:${currentLine.speakerName}:${currentLine.text}`;
      if (prev.some((item) => item.id === entryId)) {
        return prev;
      }
      const next: DialogueHistoryEntry[] = [
        ...prev,
        {
          id: entryId,
          lineIndex: currentLineIdx,
          speaker: currentLine.speaker,
          speakerName: currentLine.speakerName,
          text: currentLine.text,
        },
      ];
      return next.slice(-10);
    });
  }, [currentLineIdx, currentLine.speaker, currentLine.speakerName, currentLine.text]);

  // Regex dinâmica de destaque amarelo em texto simples
  const highlightRegex = useMemo(() => {
    const extraNames = [
      npc.nome,
      villagerDef?.name,
      villagerDef?.deliverySpec?.targetVillagerName,
      villagerDef?.deliverySpec?.itemName,
    ]
      .filter((n): n is string => Boolean(n && n.trim().length > 1))
      .map(escapeRegExp);

    const allWords = Array.from(
      new Set([...extraNames, ...STATIC_HIGHLIGHT_KEYWORDS.map(escapeRegExp)])
    ).sort((a, b) => b.length - a.length);

    return new RegExp(
      `(\\b\\d+\\/\\d+\\b|\\b\\d+°|\\b(?:${allWords.join('|')})\\b)`,
      'gi'
    );
  }, [npc.nome, villagerDef]);

  const renderPlainWithStaticHighlights = useCallback(
    (text: string, keyPrefix: string) => {
      if (!text) return null;
      const parts = text.split(highlightRegex);
      return parts.map((part, idx) => {
        if (!part) return null;
        const isMatch = idx % 2 === 1;
        if (isMatch) {
          return (
            <span
              key={`${keyPrefix}-${idx}`}
              className={
                highContrast
                  ? 'text-yellow-300 font-bold underline decoration-yellow-300/60 underline-offset-4'
                  : 'text-yellow-300 font-bold'
              }
            >
              {part}
            </span>
          );
        }
        return <React.Fragment key={`${keyPrefix}-${idx}`}>{part}</React.Fragment>;
      });
    },
    [highlightRegex, highContrast]
  );

  const renderTokens = useCallback(
    (tokens: DialogueToken[], keyPrefix: string) => {
      return tokens.map((token, idx) => {
        const key = `${keyPrefix}-${idx}`;
        if (token.type === 'frac') {
          return (
            <span
              key={key}
              className={`inline-flex items-center align-middle mx-1 px-1.5 py-0.5 rounded-[2px] border ${
                highContrast
                  ? 'bg-black border-yellow-300 text-yellow-200'
                  : 'bg-slate-900/90 border-amber-400/70 text-amber-200'
              }`}
            >
              {token.whole && (
                <span className="font-display text-sm sm:text-base font-black mr-0.5 leading-none">
                  {token.whole}
                </span>
              )}
              <FractionDisplay
                numerator={token.numerator}
                denominator={token.denominator}
                size="sm"
                variant="inline"
                className="mx-0 text-inherit"
                barClassName={highContrast ? 'bg-yellow-300' : 'bg-amber-300'}
              />
            </span>
          );
        }
        if (token.type === 'hl') {
          return (
            <span
              key={key}
              className={
                highContrast
                  ? 'bg-yellow-300 text-slate-950 font-bold px-1 rounded-[2px]'
                  : 'text-amber-300 font-bold underline decoration-amber-400/70 underline-offset-4'
              }
            >
              {token.value}
            </span>
          );
        }
        if (token.type === 'shake') {
          return (
            <span
              key={key}
              className={`${reducedMotion ? '' : 'dialogue-shake-token'} font-bold ${
                highContrast ? 'text-rose-300 underline' : 'text-rose-300'
              }`}
            >
              {token.value}
            </span>
          );
        }
        return (
          <React.Fragment key={key}>
            {renderPlainWithStaticHighlights(token.value, key)}
          </React.Fragment>
        );
      });
    },
    [highContrast, reducedMotion, renderPlainWithStaticHighlights]
  );

  // Typewriter inteligente com pausas de pontuação, velocidade configurável e vozes 16-bits
  useEffect(() => {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }

    spokenAlnumCountRef.current = 0;
    setSelectedChoiceIdx(0);

    const activeTextSpeed: TextSpeedMode =
      textSpeed === 'fast' || textSpeed === 'instant' ? textSpeed : 'normal';

    if (totalVisibleUnits === 0 || activeTextSpeed === 'instant') {
      setVisibleCount(totalVisibleUnits);
      setIsTyping(false);
      setSpeakingFrame(0);
      setAnnouncedFinalText(`${currentLine.speakerName}: ${readableCurrentText}`);
      if (totalVisibleUnits > 0) {
        playVoiceBlip(voiceProfile, 0);
      }
      return;
    }

    setVisibleCount(0);
    setIsTyping(true);
    setSpeakingFrame(0);

    let cursor = 0;
    const baseDelay = getBaseCharDelayMs(activeTextSpeed);

    const step = () => {
      cursor += 1;
      setVisibleCount(cursor);

      const { lastRevealedChar } = sliceDialogueTokens(parsedTokens, cursor);

      if (isSpokenAlphanumeric(lastRevealedChar)) {
        spokenAlnumCountRef.current += 1;
        if (spokenAlnumCountRef.current % 2 === 1) {
          setSpeakingFrame((prev) => (prev + 1) % 2);
          playVoiceBlip(voiceProfile, spokenAlnumCountRef.current);
        }
      }

      if (cursor >= totalVisibleUnits) {
        setIsTyping(false);
        setSpeakingFrame(0);
        setAnnouncedFinalText(`${currentLine.speakerName}: ${readableCurrentText}`);
        timeoutRef.current = null;
        return;
      }

      const pauseMs = getPunctuationPauseMs(lastRevealedChar, activeTextSpeed);
      timeoutRef.current = window.setTimeout(step, baseDelay + pauseMs);
    };

    timeoutRef.current = window.setTimeout(step, baseDelay);

    return () => {
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
    };
  }, [
    currentLineIdx,
    currentLine.speakerName,
    parsedTokens,
    totalVisibleUnits,
    textSpeed,
    voiceProfile,
    readableCurrentText,
  ]);

  const handleSelectChoice = useCallback(
    (choice: DialogueChoice) => {
      Som.click();
      if (choice.closeDialogue) {
        onClose();
        return;
      }
      if (typeof choice.nextLineIndex === 'number') {
        const clamped = Math.max(0, Math.min(lines.length - 1, choice.nextLineIndex));
        setCurrentLineIdx(clamped);
        return;
      }
      if (choice.triggerComplete) {
        onComplete();
        return;
      }
      if (currentLineIdx < lines.length - 1) {
        setCurrentLineIdx((prev) => prev + 1);
      } else {
        onComplete();
      }
    },
    [currentLineIdx, lines.length, onClose, onComplete]
  );

  const handleAdvance = useCallback(() => {
    if (showHistory) {
      setShowHistory(false);
      Som.click();
      return;
    }

    if (isTyping) {
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
      setVisibleCount(totalVisibleUnits);
      setIsTyping(false);
      setSpeakingFrame(0);
      setAnnouncedFinalText(`${currentLine.speakerName}: ${readableCurrentText}`);
      Som.playTone(460, 'triangle', 0.025, 0.03);
      return;
    }

    const choices = currentLine.choices;
    if (choices && choices.length > 0) {
      const chosen = choices[selectedChoiceIdx] ?? choices[0];
      if (chosen) {
        handleSelectChoice(chosen);
        return;
      }
    }

    Som.click();
    if (currentLineIdx < lines.length - 1) {
      setCurrentLineIdx((prev) => prev + 1);
    } else {
      onComplete();
    }
  }, [
    showHistory,
    isTyping,
    totalVisibleUnits,
    currentLine.speakerName,
    currentLine.choices,
    readableCurrentText,
    selectedChoiceIdx,
    handleSelectChoice,
    currentLineIdx,
    lines.length,
    onComplete,
  ]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();

      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        if (showHistory) {
          setShowHistory(false);
        } else {
          onClose();
        }
        return;
      }

      if (k === 'l') {
        e.preventDefault();
        e.stopPropagation();
        Som.click();
        setShowHistory((prev) => !prev);
        return;
      }

      // Navegação por setas nas opções de resposta (quando visíveis e fala concluída)
      const choices = currentLine.choices;
      if (!isTyping && !showHistory && choices && choices.length > 0) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
          e.preventDefault();
          e.stopPropagation();
          const nextIdx = (selectedChoiceIdx + 1) % choices.length;
          setSelectedChoiceIdx(nextIdx);
          choiceRefs.current[nextIdx]?.focus();
          return;
        }
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
          e.preventDefault();
          e.stopPropagation();
          const prevIdx = (selectedChoiceIdx - 1 + choices.length) % choices.length;
          setSelectedChoiceIdx(prevIdx);
          choiceRefs.current[prevIdx]?.focus();
          return;
        }
      }

      if (e.key === ' ' || e.code === 'Space' || k === 'e' || e.key === 'Enter') {
        if (!readyForKeysRef.current || e.repeat) {
          e.preventDefault();
          return;
        }
        // Se um botão específico dentro do diálogo estiver focado por Tab (ex.: Rever, Fechar, Abrir Desafio), deixa Enter ativá-lo naturalmente
        const activeEl = document.activeElement as HTMLElement | null;
        if (
          e.key === 'Enter' &&
          activeEl &&
          activeEl.tagName === 'BUTTON' &&
          boxRef.current?.contains(activeEl) &&
          activeEl.dataset.dialogueAdvance !== 'true'
        ) {
          return;
        }

        e.preventDefault();
        e.stopPropagation();
        handleAdvance();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    showHistory,
    isTyping,
    currentLine.choices,
    selectedChoiceIdx,
    handleAdvance,
    onClose,
  ]);

  const getCharacterMeta = () => {
    if (villagerDef) {
      const isCompleted = villagerQuestState === 'COMPLETED';
      const isInProgress = villagerQuestState === 'IN_PROGRESS' || justAcceptedDelivery;
      return {
        title: villagerDef.title,
        sub: `${villagerDef.biomeLabel} • ${villagerDef.questType === 'DELIVERY' ? 'Entrega da Ilha' : 'Enigma de Fração'}`,
        accentColor: villagerDef.variantColor,
        badgeText: isCompleted ? 'TROFÉU ★' : isInProgress ? 'EM CURSO' : 'MISSÃO !',
        badgeBg: isCompleted
          ? 'bg-emerald-500 text-emerald-950'
          : isInProgress
          ? 'bg-sky-400 text-sky-950'
          : 'bg-amber-400 text-amber-950',
      };
    }

    switch (npc.mask) {
      case 'tengu':
        return {
          title: 'Mestre do Ping Pong',
          sub: 'Floresta de Bambu (Noroeste)',
          accentColor: '#15803d',
          badgeText: 'CAMPEÃO',
          badgeBg: 'bg-emerald-500 text-emerald-950',
        };
      case 'fukuro':
        return {
          title: 'Mestre da Escalada',
          sub: 'Montanha Nevada (Norte)',
          accentColor: '#0284c7',
          badgeText: 'SÁBIO',
          badgeBg: 'bg-sky-400 text-sky-950',
        };
      case 'raposa':
        return {
          title: 'Mestre da Arquearia',
          sub: 'Lago de Lótus (Oeste)',
          accentColor: '#0d9488',
          badgeText: 'ARQUEIRO',
          badgeBg: 'bg-teal-400 text-teal-950',
        };
      case 'peixe':
        return {
          title: 'Rainha do Nado',
          sub: 'Palácio Subaquático (Sudeste)',
          accentColor: '#3b82f6',
          badgeText: 'RAINHA',
          badgeBg: 'bg-cyan-400 text-cyan-950',
        };
      case 'tanuki':
        return {
          title: 'Mestre do Skate',
          sub: 'Cidade Tanooki (Leste)',
          accentColor: '#7c3aed',
          badgeText: 'CAMPEÃO',
          badgeBg: 'bg-purple-400 text-purple-950',
        };
      case 'passaro':
        return {
          title: 'Mestre da Corrida',
          sub: 'Praia Tropical (Sul)',
          accentColor: '#ca8a04',
          badgeText: 'VELOCISTA',
          badgeBg: 'bg-amber-400 text-amber-950',
        };
      case 'oni':
        return {
          title: 'Guardião da Lava',
          sub: 'Campo de Lava (Nordeste)',
          accentColor: '#b91c1c',
          badgeText: 'SUPREMO',
          badgeBg: 'bg-rose-500 text-rose-950',
        };
      case 'ushi':
        return {
          title: 'Capitão da Equipa Azul',
          sub: 'Acampamento Noroeste',
          accentColor: '#1d4ed8',
          badgeText: 'AZUL',
          badgeBg: 'bg-blue-400 text-blue-950',
        };
      case 'karasu':
        return {
          title: 'Líder da Equipa Vermelha',
          sub: 'Acampamento Nordeste',
          accentColor: '#b91c1c',
          badgeText: 'VERMELHA',
          badgeBg: 'bg-red-400 text-red-950',
        };
      case 'inari':
        return {
          title: 'Guardiã da Equipa Amarela',
          sub: 'Acampamento Sudoeste',
          accentColor: '#d97706',
          badgeText: 'AMARELA',
          badgeBg: 'bg-amber-300 text-amber-950',
        };
      case 'kappa':
        return {
          title: 'Líder da Equipa Verde',
          sub: 'Acampamento Sudeste',
          accentColor: '#15803d',
          badgeText: 'VERDE',
          badgeBg: 'bg-emerald-400 text-emerald-950',
        };
      case 'leaderboard':
        return {
          title: 'Classificação Oficial da Ilha',
          sub: 'Pontuação das 4 Equipas',
          accentColor: '#d97706',
          badgeText: 'PLACAR',
          badgeBg: 'bg-amber-400 text-amber-950',
        };
      case 'signpost':
        return {
          title: 'Placa Informativa',
          sub: 'Orientação da Ilha',
          accentColor: '#d97706',
          badgeText: 'PLACA',
          badgeBg: 'bg-amber-300 text-amber-950',
        };
      case 'shrine_guardian':
      case 'shrine_altar':
        return {
          title: 'Guardião do Santuário',
          sub: 'Altar dos 7 Pergaminhos',
          accentColor: '#facc15',
          badgeText: 'SANTUÁRIO',
          badgeBg: 'bg-amber-300 text-amber-950',
        };
      case 'time_keeper':
        return {
          title: 'Guardião do Cronómetro',
          sub: 'Praça Central · Contrarrelógio',
          accentColor: '#1d4ed8',
          badgeText: 'ARCADE',
          badgeBg: 'bg-amber-400 text-amber-950',
        };
      default:
        return {
          title: 'Guia da Ilha',
          sub: 'Totem de Sabedoria',
          accentColor: '#eab308',
          badgeText: 'GUIA',
          badgeBg: 'bg-amber-400 text-amber-950',
        };
    }
  };

  const meta = getCharacterMeta();
  const speakerBadgeText = getExpressionBadge(
    currentLine.speaker,
    currentLine.expression,
    meta.badgeText
  );

  const frameBorderColor = highContrast ? '#fde047' : portraitTheme.borderColor;
  const cornerGemColor = highContrast ? '#fde047' : portraitTheme.cornerGemColor;

  return (
    <div
      className="absolute inset-x-2 sm:inset-x-6 bottom-2 sm:bottom-4 flex justify-center z-50 select-none pointer-events-auto"
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
      style={{
        paddingLeft: 'env(safe-area-inset-left, 0px)',
        paddingRight: 'env(safe-area-inset-right, 0px)',
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
      }}
    >
      <motion.div
        ref={boxRef}
        role="dialog"
        aria-modal="false"
        aria-label={`Diálogo com ${currentLine.speakerName}`}
        initial={reducedMotion ? { opacity: 0 } : { y: 24, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={reducedMotion ? { opacity: 0 } : { y: 18, opacity: 0 }}
        transition={{ duration: reducedMotion ? 0.01 : 0.16, ease: 'easeOut' }}
        onClick={handleAdvance}
        className={`w-full max-w-[790px] max-h-[80vh] overflow-y-auto border-4 rounded-[2px] p-2.5 sm:p-3.5 flex flex-col justify-between cursor-pointer relative ${
          highContrast
            ? 'bg-black shadow-[0_0_0_2px_#000000,0_14px_40px_rgba(0,0,0,0.98)]'
            : 'bg-gray-900/95 shadow-[inset_0_0_0_2px_#1e293b,0_14px_40px_rgba(0,0,0,0.92)] backdrop-blur-[2px]'
        }`}
        style={{
          borderColor: frameBorderColor,
          touchAction: 'manipulation',
        }}
      >
        {/* Cantos pixelados adaptados ao bioma / prestígio */}
        <div
          className="absolute top-0.5 left-0.5 w-2 h-2 pointer-events-none"
          style={{ backgroundColor: cornerGemColor }}
        />
        <div
          className="absolute top-0.5 right-0.5 w-2 h-2 pointer-events-none"
          style={{ backgroundColor: cornerGemColor }}
        />
        <div
          className="absolute bottom-0.5 left-0.5 w-2 h-2 pointer-events-none"
          style={{ backgroundColor: cornerGemColor }}
        />
        <div
          className="absolute bottom-0.5 right-0.5 w-2 h-2 pointer-events-none"
          style={{ backgroundColor: cornerGemColor }}
        />

        {/* Barra superior compacta: Locutor + Papel + Rever [L] + Progresso + Fechar */}
        <div className="flex items-center justify-between gap-2 pb-1.5 mb-2 border-b-2 border-slate-700/90">
          <div className="flex items-center gap-2 min-w-0 flex-wrap">
            <span
              className={`font-pixel text-[8px] sm:text-[9px] px-1.5 py-0.5 border uppercase tracking-wider ${
                isLuckySpeaking
                  ? 'bg-yellow-400 text-slate-950 border-white'
                  : portraitTheme.isPrestige
                  ? 'bg-amber-400 text-stone-950 border-amber-100'
                  : `${meta.badgeBg} border-white/70`
              }`}
            >
              {speakerBadgeText}
            </span>
            <span
              className={`font-pixel text-[10px] sm:text-xs truncate ${
                highContrast ? 'text-yellow-300' : portraitTheme.badgeTextClass
              }`}
            >
              {currentLine.speakerName}
            </span>
            {!isLuckySpeaking && (
              <span className="hidden sm:inline font-retro text-base sm:text-lg text-slate-300 leading-none truncate">
                • {meta.title} ({meta.sub})
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <span className="font-pixel text-[8px] sm:text-[9px] text-slate-300 tabular-nums px-1">
              {currentLineIdx + 1}/{lines.length}
            </span>

            {/* Botão discreto "Rever" (Atalho L) com alvo mínimo de 44×44px */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                Som.click();
                setShowHistory((prev) => !prev);
              }}
              onTouchStart={(e) => e.stopPropagation()}
              aria-expanded={showHistory}
              aria-label="Rever histórico das últimas falas (tecla L)"
              title="Rever falas anteriores (L)"
              className={`min-w-[44px] min-h-[44px] px-2.5 border-2 font-pixel text-[8px] sm:text-[9px] cursor-pointer flex items-center justify-center gap-1 rounded-[2px] transition-colors ${
                showHistory
                  ? 'bg-amber-400 text-slate-950 border-white'
                  : 'bg-slate-800 hover:bg-slate-700 text-amber-200 border-amber-400/70'
              }`}
            >
              <span>REVER</span>
              <span className="hidden sm:inline a11y-control-hint opacity-80">[L]</span>
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onClose();
              }}
              onTouchStart={(e) => e.stopPropagation()}
              aria-label="Fechar diálogo (ESC)"
              title="Fechar diálogo (ESC)"
              className="min-w-[44px] min-h-[44px] px-2.5 bg-slate-800 hover:bg-rose-900/85 border-2 border-white/85 text-white font-pixel text-[8px] sm:text-[9px] cursor-pointer flex items-center justify-center gap-1 rounded-[2px]"
            >
              <CloseCrossIcon size={11} className="text-white" />
              <span className="hidden sm:inline a11y-control-hint">ESC</span>
            </button>
          </div>
        </div>

        {/* Painel Histórico "Rever" (últimas 10 falas desta conversa) */}
        {showHistory && (
          <div
            onClick={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            role="region"
            aria-label="Histórico recente desta conversa"
            className={`mb-2.5 p-2.5 border-2 rounded-[2px] max-h-44 overflow-y-auto space-y-1.5 cursor-default ${
              highContrast
                ? 'bg-black border-yellow-300'
                : 'bg-slate-950/95 border-amber-400/80'
            }`}
          >
            <div className="flex items-center justify-between border-b border-slate-700 pb-1">
              <span className="font-pixel text-[8.5px] text-amber-300 uppercase">
                Histórico da Cena (Últimas {spokenHistory.length}/10 falas)
              </span>
              <button
                type="button"
                onClick={() => {
                  Som.click();
                  setShowHistory(false);
                }}
                className="min-h-[32px] px-2 font-pixel text-[8px] text-slate-200 bg-slate-800 border border-slate-500 hover:border-amber-300"
              >
                FECHAR [L]
              </button>
            </div>
            {spokenHistory.length === 0 ? (
              <p className="font-retro text-lg text-slate-400">
                Ainda não há falas registadas nesta conversa.
              </p>
            ) : (
              spokenHistory.map((item) => (
                <div
                  key={item.id}
                  className="px-2 py-1.5 bg-slate-900/85 border border-slate-700/80 rounded-[2px]"
                >
                  <div className="flex items-center gap-1.5 mb-0.5">
                    <span
                      className={`font-pixel text-[7.5px] px-1 py-0.5 ${
                        item.speaker === 'LUCKY'
                          ? 'bg-yellow-400 text-slate-950'
                          : 'bg-slate-700 text-amber-200'
                      }`}
                    >
                      {item.speakerName}
                    </span>
                    <span className="font-pixel text-[7px] text-slate-400">
                      #{item.lineIndex + 1}
                    </span>
                  </div>
                  <div className="font-retro text-lg text-slate-100 leading-snug">
                    {renderTokens(parseDialogueMarkup(item.text), `hist-${item.lineIndex}`)}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Painel principal de diálogo com retratos 48×48 escalados 2x (Lucky à esquerda / NPC à direita) */}
        <div
          className={`flex items-start gap-3 sm:gap-4 min-h-[104px] ${
            isLuckySpeaking ? 'flex-row' : 'flex-row-reverse'
          }`}
        >
          {/* Retrato pixel-art 48×48 escalado por múltiplo inteiro (96×96) */}
          <div className="shrink-0">
            {isLuckySpeaking ? (
              <PixelPortrait
                speaker="LUCKY"
                expression={currentLine.expression}
                biome={npc.biome}
                isTyping={isTyping}
                speakingFrame={speakingFrame}
                accentColor={highContrast ? '#fde047' : '#facc15'}
                highContrast={highContrast}
                reducedMotion={reducedMotion}
              />
            ) : (
              <PixelPortrait
                speaker="NPC"
                expression={currentLine.expression}
                npcMask={npc.mask}
                variantColor={npc.villagerVariantColor}
                biome={npc.biome}
                isTyping={isTyping}
                speakingFrame={speakingFrame}
                accentColor={meta.accentColor}
                highContrast={highContrast}
                reducedMotion={reducedMotion}
              />
            )}
          </div>

          {/* Área de texto pixel-art com suporte seguro a [frac:...], [hl:...], [shake:...] */}
          <div
            className={`a11y-dialogue-box flex-1 min-w-0 flex flex-col justify-between min-h-[100px] border-2 rounded-[2px] px-3 py-2 relative ${
              highContrast
                ? 'bg-black border-yellow-300'
                : 'bg-slate-950/80 border-slate-600/90'
            }`}
          >
            <p className="a11y-dialogue-text text-white font-retro text-xl sm:text-2xl md:text-[26px] leading-[1.28] tracking-wide break-words pr-5">
              {renderTokens(slicedTokens, `line-${currentLineIdx}`)}
              {isTyping && (
                <span className="inline-block w-2 h-4 bg-yellow-300 ml-1 align-middle animate-pulse" />
              )}
            </p>

            {/* Região acessível aria-live="polite" anunciando apenas o texto finalizado */}
            <span className="sr-only" aria-live="polite">
              {announcedFinalText}
            </span>

            {!isTyping && (
              <motion.span
                animate={reducedMotion ? undefined : { y: [0, 3, 0] }}
                transition={{ repeat: Infinity, duration: 0.75, ease: 'easeInOut' }}
                className="self-end font-pixel text-[10px] text-yellow-300 mt-1"
                aria-hidden="true"
              >
                ▼
              </motion.span>
            )}
          </div>
        </div>

        {/* Opções de Resposta Scriptadas (navegação por Setas e Tab, >=44px touch target) */}
        {!isTyping && currentLine.choices && currentLine.choices.length > 0 && (
          <div
            onClick={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            role="group"
            aria-label="Opções de resposta"
            className="mt-2.5 flex flex-wrap gap-2 justify-end"
          >
            {currentLine.choices.map((choice, idx) => {
              const isSelected = idx === selectedChoiceIdx;
              return (
                <button
                  key={choice.id}
                  ref={(el) => {
                    choiceRefs.current[idx] = el;
                  }}
                  type="button"
                  onFocus={() => setSelectedChoiceIdx(idx)}
                  onClick={() => handleSelectChoice(choice)}
                  className={`min-h-[44px] min-w-[44px] px-3.5 py-2 font-pixel text-[8.5px] sm:text-[9.5px] border-2 rounded-[2px] cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-yellow-400 text-slate-950 border-white shadow-[0_0_12px_rgba(250,204,21,0.45)]'
                      : 'bg-slate-800 hover:bg-slate-700 text-amber-100 border-amber-400/75'
                  }`}
                >
                  {isSelected ? '▶ ' : ''}
                  {choice.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Quadro de Classificação Geral (quando interagindo com o Quadro Sul) */}
        {npc.isLeaderboard && leaderboardStandings.length > 0 && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="mt-2.5 bg-slate-950/90 border-2 border-yellow-300/80 p-2.5 space-y-1.5 cursor-default rounded-[2px]"
          >
            <div className="flex items-center justify-between font-pixel text-[8px] sm:text-[9px] text-yellow-300 pb-1 border-b border-slate-700">
              <span>CLASSIFICAÇÃO DAS 4 EQUIPAS</span>
              <span className="text-slate-300">PONTOS • PERGAMINHOS • TROFÉUS</span>
            </div>
            <div className="space-y-1.5">
              {leaderboardStandings.map((team, idx) => (
                <div
                  key={team.id}
                  className={`flex items-center gap-2 sm:gap-3 px-2 py-1.5 border ${
                    team.isPlayerTeam
                      ? 'bg-amber-950/70 border-yellow-300'
                      : 'bg-slate-900/80 border-slate-700'
                  }`}
                >
                  <span className="w-6 text-center font-pixel text-[10px] text-yellow-300 tabular-nums">
                    #{idx + 1}
                  </span>
                  <div
                    className="w-3 h-3 border border-white shrink-0"
                    style={{ backgroundColor: team.primaryColor }}
                  />
                  <div className="min-w-[115px] sm:min-w-[145px]">
                    <div className="flex items-center gap-1.5">
                      <span className="font-retro text-lg sm:text-xl text-white leading-none">
                        {team.teamName}
                      </span>
                      {team.isPlayerTeam && (
                        <span className="font-pixel text-[7px] px-1 py-0.5 bg-yellow-300 text-slate-950">
                          SUA
                        </span>
                      )}
                    </div>
                    <div className="font-retro text-sm text-slate-400 leading-none">
                      Líder: {team.leaderName}
                    </div>
                  </div>
                  <div className="flex-1 h-2.5 bg-slate-950 border border-slate-600 overflow-hidden">
                    <div
                      className="h-full transition-all duration-300"
                      style={{
                        width: `${Math.round(team.progressRatio * 100)}%`,
                        backgroundColor: team.primaryColor,
                      }}
                    />
                  </div>
                  <div className="text-right font-pixel tabular-nums min-w-[82px] sm:min-w-[110px]">
                    <div className="text-[9px] sm:text-[10px] text-yellow-300">
                      {team.points} PTS
                    </div>
                    <div className="text-[7px] text-slate-300 mt-0.5">
                      {team.trophies}/7 • {team.sideTrophies}/23★
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Entregas Pendentes para este Habitante */}
        {pendingDeliveriesForTarget.some((g) => !deliveredSenderIds.includes(g.id)) && (
          <div
            onClick={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            className="mt-2.5 bg-sky-950/90 border-2 border-sky-300 p-2.5 space-y-2 cursor-default rounded-[2px]"
          >
            <div className="font-pixel text-[8px] sm:text-[9px] text-sky-200 uppercase">
              Entregas Pendentes para {npc.nome}
            </div>
            {pendingDeliveriesForTarget
              .filter((giver) => !deliveredSenderIds.includes(giver.id))
              .map((giver) => (
                <div
                  key={giver.id}
                  className="flex flex-wrap items-center justify-between gap-2 bg-slate-950/85 px-3 py-2 border border-sky-400/60"
                >
                  <div className="font-retro text-lg sm:text-xl text-white">
                    <span className="text-yellow-300 font-bold">{giver.deliverySpec?.itemName}</span>
                    <span className="text-slate-300"> · de {giver.name}</span>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setDeliveredSenderIds((prev) => [...prev, giver.id]);
                      onCompleteDelivery?.(giver.id);
                    }}
                    className="min-h-[44px] px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-pixel text-[8.5px] sm:text-[9px] border-2 border-white cursor-pointer transition-colors whitespace-nowrap"
                  >
                    ENTREGAR (+50 PTS)
                  </button>
                </div>
              ))}
          </div>
        )}

        {deliveredSenderIds.length > 0 && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="mt-2 bg-emerald-950/90 border-2 border-emerald-300 px-3 py-2 flex items-center gap-2 font-retro text-lg text-emerald-100"
          >
            <CheckSealIcon size={15} className="text-emerald-300 shrink-0" />
            <span>Entrega concluída! Troféu secundário conquistado (+50 pts).</span>
          </div>
        )}

        {/* Carta de Mini-Missão do Habitante (Enigma de Fração ou Encomenda) */}
        {villagerDef && (
          <div
            onClick={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            className="mt-2.5 bg-slate-950/90 border-2 border-yellow-300/80 p-2.5 cursor-default rounded-[2px]"
          >
            {villagerQuestState === 'COMPLETED' ? (
              <div className="flex flex-wrap items-center justify-between gap-2 font-retro text-lg sm:text-xl text-emerald-200">
                <div className="flex items-center gap-2">
                  <CheckSealIcon size={16} className="text-emerald-400 shrink-0" />
                  <span>
                    Troféu conquistado:{' '}
                    <strong className="text-yellow-300">{villagerDef.trophyName}</strong>
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-pixel text-[9px] text-emerald-300 tabular-nums">
                    +50 PTS ★
                  </span>
                  {freeRoamUnlocked &&
                    villagerDef.questType === 'FRACTION_QUIZ' &&
                    villagerDef.fractionChallenge && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          Som.click();
                          if (onOpenVillagerChallenge) {
                            onOpenVillagerChallenge(villagerDef);
                          } else {
                            onComplete();
                          }
                        }}
                        onTouchStart={(e) => e.stopPropagation()}
                        className="min-h-[44px] px-3 py-1.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-pixel text-[8px] border-2 border-white cursor-pointer transition-colors whitespace-nowrap"
                      >
                        REPETIR ENIGMA
                      </button>
                    )}
                </div>
              </div>
            ) : villagerDef.questType === 'FRACTION_QUIZ' && villagerDef.fractionChallenge ? (
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="min-w-0 flex-1">
                  <div className="font-pixel text-[8.5px] sm:text-[9px] text-yellow-300 uppercase">
                    Enigma de Fração · Prémio: {villagerDef.trophyName}
                  </div>
                  <div className="font-retro text-lg sm:text-xl text-white leading-tight mt-0.5">
                    Resolva o desafio visual para conquistar este troféu (+50 pts)!
                  </div>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    Som.click();
                    if (onOpenVillagerChallenge) {
                      onOpenVillagerChallenge(villagerDef);
                    } else {
                      onComplete();
                    }
                  }}
                  onTouchStart={(e) => e.stopPropagation()}
                  className="min-h-[44px] px-3.5 py-2 bg-yellow-400 hover:bg-yellow-300 text-slate-950 font-pixel text-[9px] sm:text-[10px] border-2 border-white cursor-pointer transition-colors whitespace-nowrap flex items-center gap-1.5"
                >
                  <TrophyChaliceIcon size={13} className="text-slate-950" />
                  <span>ABRIR DESAFIO</span>
                </button>
              </div>
            ) : villagerDef.questType === 'DELIVERY' && villagerDef.deliverySpec ? (
              villagerQuestState === 'NOT_STARTED' && !justAcceptedDelivery ? (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-retro text-lg sm:text-xl text-white">
                    <span className="text-yellow-300 font-bold">
                      {villagerDef.deliverySpec.itemName}
                    </span>
                    <span className="text-slate-300">
                      {' '}
                      · Levar até {villagerDef.deliverySpec.targetVillagerName} (
                      {villagerDef.deliverySpec.targetBiomeLabel})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setJustAcceptedDelivery(true);
                      onAcceptDelivery?.(villagerDef.id);
                    }}
                    className="min-h-[44px] px-3.5 py-2 bg-yellow-400 hover:bg-yellow-300 text-slate-950 font-pixel text-[8.5px] sm:text-[9px] border-2 border-white cursor-pointer transition-colors whitespace-nowrap"
                  >
                    ACEITAR ENCOMENDA
                  </button>
                </div>
              ) : (
                <div className="font-retro text-lg sm:text-xl text-sky-200 leading-tight">
                  Encomenda no inventário: entregue{' '}
                  <strong className="text-yellow-300">{villagerDef.deliverySpec.itemName}</strong> a{' '}
                  <strong className="text-sky-300">
                    {villagerDef.deliverySpec.targetVillagerName}
                  </strong>{' '}
                  ({villagerDef.deliverySpec.targetBiomeLabel}).
                </div>
              )
            ) : null}
          </div>
        )}

        {/* Rodapé com dica de controle retro e botões de ação (>=44px touch target) */}
        <div className="flex flex-wrap justify-between items-center gap-2 mt-2.5 pt-2 border-t-2 border-slate-700/90">
          <span className="a11y-control-hint font-pixel text-[8px] sm:text-[9px] text-slate-300 flex items-center gap-1.5">
            <span className="px-1.5 py-0.5 bg-slate-800 border border-white text-yellow-300">
              {isTouch ? 'A' : 'ESPAÇO / E'}
            </span>
            <span className="hidden xs:inline">
              {isTyping ? 'COMPLETAR FALA' : 'AVANÇAR'}
            </span>
          </span>

          <div className="flex items-center gap-2 ml-auto flex-wrap justify-end">
            {npc.teamId &&
              onSelectTeam &&
              (() => {
                const teamMeta = TEAM_METADATA[npc.teamId];
                const isCurrentTeam = selectedTeam === npc.teamId;
                return (
                  <button
                    type="button"
                    disabled={isCurrentTeam}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectTeam(npc.teamId!);
                    }}
                    onTouchStart={(e) => e.stopPropagation()}
                    className={`min-h-[44px] px-3 py-2 font-pixel text-[8.5px] sm:text-[9px] border-2 flex items-center gap-1.5 transition-all ${
                      isCurrentTeam
                        ? 'bg-amber-950/70 border-yellow-300 text-yellow-300 cursor-default'
                        : 'text-white border-white hover:brightness-110 active:scale-95 cursor-pointer'
                    }`}
                    style={!isCurrentTeam ? { backgroundColor: teamMeta.primaryColor } : undefined}
                  >
                    <GoldenSparkleIcon size={11} className="text-yellow-300" />
                    <span>
                      {isCurrentTeam
                        ? '★ SUA EQUIPA ATUAL'
                        : selectedTeam
                        ? `TROCAR PARA ${teamMeta.shortName}`
                        : 'JUNTAR-SE À EQUIPA'}
                    </span>
                  </button>
                );
              })()}

            <button
              type="button"
              data-dialogue-advance="true"
              onClick={(e) => {
                e.stopPropagation();
                handleAdvance();
              }}
              onTouchStart={(e) => e.stopPropagation()}
              className={`min-h-[44px] min-w-[44px] px-3.5 py-2 font-pixel text-[9px] sm:text-[10px] border-2 border-white flex items-center gap-1.5 cursor-pointer transition-colors ${
                currentLineIdx < lines.length - 1
                  ? 'bg-red-700 hover:bg-red-600 text-white'
                  : 'bg-yellow-400 hover:bg-yellow-300 text-slate-950'
              }`}
            >
              {currentLineIdx < lines.length - 1 ? (
                <>
                  <span>{isTyping ? 'COMPLETAR' : 'CONTINUAR'}</span>
                  <PlayArrowIcon size={11} className="fill-white" />
                </>
              ) : (
                <>
                  <TrophyChaliceIcon
                    size={13}
                    className={
                      npc.isLeaderboard || villagerDef || npc.teamId || npc.biome === 'VILA'
                        ? 'text-slate-950'
                        : 'text-red-900'
                    }
                  />
                  <span>
                    {isTyping
                      ? 'COMPLETAR'
                      : npc.isLeaderboard
                      ? 'FECHAR PLACAR'
                      : npc.isSignpost
                      ? 'FECHAR PLACA'
                      : npc.isTimeAttackHost && onOpenTimeAttack
                      ? 'INICIAR CONTRARRELÓGIO'
                      : (npc.isShrineAltar || npc.isShrineGuardian) && onOpenShrineCeremony
                      ? 'INICIAR CERIMÓNIA'
                      : villagerDef
                      ? villagerDef.questType === 'FRACTION_QUIZ' && villagerQuestState !== 'COMPLETED'
                        ? 'ABRIR DESAFIO'
                        : 'VOLTAR À ILHA'
                      : npc.teamId || npc.biome === 'VILA'
                      ? 'VOLTAR À PRAÇA'
                      : 'DISPUTAR DESAFIO'}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
