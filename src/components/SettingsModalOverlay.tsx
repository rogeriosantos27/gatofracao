/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AtmosphereMode,
  PerformanceMode,
  ProfileSlotId,
  ProfileSlotSummary,
  TextSpeedMode,
  TouchControlsMode,
} from '../types';
import { useGameState } from '../useGameState';
import { Som } from '../sound';
import {
  AudioSoundIcon,
  CheckSealIcon,
  CloseCrossIcon,
  RestartGongIcon,
  SacredScrollIcon,
  SettingsGearIcon,
  TrophyChaliceIcon,
} from './GameIcons';

export type SettingsTab = 'AUDIO' | 'ACCESSIBILITY' | 'PROFILES';

interface SettingsModalOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: SettingsTab;
  onNotify?: (msg: string) => void;
  onRestartTutorial?: () => void;
}

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function formatLastSession(iso: string | null): string {
  if (!iso) return 'Sem sessão registada';
  try {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return 'Sessão recente';
    return new Intl.DateTimeFormat('pt-PT', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return iso.slice(0, 10);
  }
}

export const SettingsModalOverlay: React.FC<SettingsModalOverlayProps> = ({
  isOpen,
  onClose,
  initialTab = 'AUDIO',
  onNotify,
  onRestartTutorial,
}) => {
  const {
    settings,
    session,
    activeSlotId,
    profileSummaries,
    updateAudioSettings,
    toggleMute,
    updateAccessibilitySettings,
    updateControlsSettings,
    updateSession,
    restartTutorial,
    switchProfileSlot,
    renameProfileSlot,
    resetProfileSlot,
    downloadProfileBackup,
    importProfileJsonToSlot,
  } = useGameState();

  const [activeTab, setActiveTab] = useState<SettingsTab>(initialTab);
  const [editingSlotId, setEditingSlotId] = useState<ProfileSlotId | null>(null);
  const [draftName, setDraftName] = useState('');
  const [testFeedback, setTestFeedback] = useState<string | null>(null);
  const [backupFeedback, setBackupFeedback] = useState<{
    kind: 'success' | 'error';
    message: string;
  } | null>(null);

  // Confirmação em 2 etapas para reiniciar um perfil (exige digitar "REINICIAR")
  const [resetTargetSlot, setResetTargetSlot] = useState<ProfileSlotSummary | null>(null);
  const [resetConfirmText, setResetConfirmText] = useState('');

  const modalRef = useRef<HTMLDivElement>(null);
  const resetDialogRef = useRef<HTMLDivElement>(null);
  const resetInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const importTargetSlotRef = useRef<ProfileSlotId>(activeSlotId);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setBackupFeedback(null);
      setTestFeedback(null);
      setEditingSlotId(null);
      setResetTargetSlot(null);
      setResetConfirmText('');
    }
  }, [isOpen, initialTab]);

  // Gestão de foco ao abrir/fechar + Focus Trap + ESC acessível
  useEffect(() => {
    if (!isOpen) return;

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const focusTimer = window.setTimeout(() => {
      const container = resetTargetSlot ? resetDialogRef.current : modalRef.current;
      if (!container) return;
      if (resetTargetSlot && resetInputRef.current) {
        resetInputRef.current.focus();
        return;
      }
      const focusables = container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
      if (focusables.length > 0) {
        focusables[0].focus();
      } else {
        container.focus();
      }
    }, 15);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        if (resetTargetSlot) {
          Som.click();
          setResetTargetSlot(null);
          setResetConfirmText('');
        } else {
          Som.click();
          onClose();
        }
        return;
      }

      if (e.key === 'Tab') {
        const container = resetTargetSlot ? resetDialogRef.current : modalRef.current;
        if (!container) return;
        const focusables = (
          Array.from(container.querySelectorAll(FOCUSABLE_SELECTOR)) as HTMLElement[]
        ).filter((el) => el.offsetParent !== null || el === document.activeElement);
        if (focusables.length === 0) {
          e.preventDefault();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const current = document.activeElement as HTMLElement | null;

        if (e.shiftKey) {
          if (!current || current === first || !container.contains(current)) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (!current || current === last || !container.contains(current)) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown, { capture: true });
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown, { capture: true });
    };
  }, [isOpen, resetTargetSlot, onClose]);

  // Restaura o foco ao elemento anterior ao fechar o modal
  const wasOpenRef = useRef(false);
  useEffect(() => {
    if (wasOpenRef.current && !isOpen) {
      const prevEl = previousFocusRef.current;
      if (prevEl && typeof prevEl.focus === 'function' && document.contains(prevEl)) {
        window.setTimeout(() => prevEl.focus(), 10);
      }
      previousFocusRef.current = null;
    }
    wasOpenRef.current = isOpen;
  }, [isOpen]);

  const handleTestSound = useCallback(() => {
    if (settings.audio.muted) {
      setTestFeedback('Áudio silenciado. Desative "Silenciar Tudo" para ouvir o teste.');
      return;
    }
    if (settings.audio.masterVolume === 0) {
      setTestFeedback('Volume Geral está em 0%. Aumente o controlo para ouvir o som.');
      return;
    }
    Som.testAudio();
    setTestFeedback('Sinal de áudio reproduzido pelos barramentos SFX e Música!');
  }, [settings.audio.muted, settings.audio.masterVolume]);

  const handleBeginRename = (slot: ProfileSlotSummary) => {
    Som.click();
    setEditingSlotId(slot.slotId);
    setDraftName(slot.playerName);
  };

  const handleCommitRename = (slotId: ProfileSlotId) => {
    renameProfileSlot(slotId, draftName);
    setEditingSlotId(null);
    Som.click();
  };

  const handleTriggerImport = (slotId: ProfileSlotId) => {
    Som.click();
    importTargetSlotRef.current = slotId;
    setBackupFeedback(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const targetSlot = importTargetSlotRef.current;
      const res = importProfileJsonToSlot(text, targetSlot);
      if (res.ok) {
        Som.coleta();
        const msg = `Progresso "${res.playerName ?? 'Perfil'}" importado com sucesso!`;
        setBackupFeedback({ kind: 'success', message: msg });
        onNotify?.(msg);
      } else {
        Som.buzzer();
        setBackupFeedback({
          kind: 'error',
          message: res.error ?? 'Ficheiro JSON inválido ou incompatível.',
        });
      }
    } catch {
      Som.buzzer();
      setBackupFeedback({
        kind: 'error',
        message: 'Não foi possível ler o ficheiro selecionado. Nenhum dado foi alterado.',
      });
    }
  };

  const handleConfirmReset = () => {
    if (!resetTargetSlot) return;
    if (resetConfirmText.trim().toUpperCase() !== 'REINICIAR') return;
    const deletedName = resetTargetSlot.playerName;
    resetProfileSlot(resetTargetSlot.slotId);
    Som.click();
    setResetTargetSlot(null);
    setResetConfirmText('');
    const msg = `${deletedName} foi reiniciado para uma jornada limpa.`;
    setBackupFeedback({ kind: 'success', message: msg });
    onNotify?.(msg);
  };

  if (!isOpen) return null;

  const isResetKeywordMatch = resetConfirmText.trim().toUpperCase() === 'REINICIAR';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !resetTargetSlot) {
          Som.click();
          onClose();
        }
      }}
    >
      <div
        ref={modalRef}
        tabIndex={-1}
        className="relative w-full max-w-2xl max-h-[92dvh] game-modal-frame flex flex-col overflow-hidden text-amber-50"
      >
        {/* Brass Corner Ornaments */}
        <div className="game-corner-ornament game-corner-tl" />
        <div className="game-corner-ornament game-corner-tr" />
        <div className="game-corner-ornament game-corner-bl" />
        <div className="game-corner-ornament game-corner-br" />

        {/* Header */}
        <header className="shrink-0 flex items-center justify-between gap-3 px-4 sm:px-6 py-3 sm:py-4 border-b border-amber-700/60 bg-[#180c07]/90">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-950/90 border border-amber-400/80 flex items-center justify-center shrink-0">
              <SettingsGearIcon size={19} className="text-amber-300" />
            </div>
            <div className="min-w-0">
              <h2
                id="settings-modal-title"
                className="font-display text-base sm:text-lg text-amber-200 tracking-wide truncate"
              >
                Configurações & Perfis
              </h2>
              <p className="font-dialogue text-[11px] sm:text-xs text-amber-200/80 truncate">
                Áudio granular, acessibilidade visual e gestão de 3 perfis locais
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              Som.click();
              onClose();
            }}
            className="game-btn-close shrink-0"
            aria-label="Fechar configurações (ESC)"
            title="Fechar (ESC)"
          >
            <CloseCrossIcon size={14} />
          </button>
        </header>

        {/* Tab Navigation */}
        <nav
          role="tablist"
          aria-label="Secções de configurações"
          className="shrink-0 grid grid-cols-3 gap-1.5 px-4 sm:px-6 py-2.5 bg-[#120804] border-b border-amber-800/50"
        >
          {(
            [
              { id: 'AUDIO' as SettingsTab, label: 'Áudio' },
              { id: 'ACCESSIBILITY' as SettingsTab, label: 'Acessibilidade' },
              { id: 'PROFILES' as SettingsTab, label: 'Perfis e Backup' },
            ] as const
          ).map((tab, idx, arr) => {
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => {
                  Som.click();
                  setActiveTab(tab.id);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowRight') {
                    e.preventDefault();
                    setActiveTab(arr[(idx + 1) % arr.length].id);
                  } else if (e.key === 'ArrowLeft') {
                    e.preventDefault();
                    setActiveTab(arr[(idx - 1 + arr.length) % arr.length].id);
                  }
                }}
                className={`min-h-[44px] px-2.5 py-1.5 rounded-xl font-display text-[11px] sm:text-xs tracking-wide whitespace-nowrap transition-colors border ${
                  selected
                    ? 'bg-amber-600/30 border-amber-300 text-amber-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]'
                    : 'bg-[#1c100a] border-amber-900/60 text-amber-200/75 hover:text-amber-100 hover:border-amber-600'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {/* ================= TAB 1: ÁUDIO ================= */}
          {activeTab === 'AUDIO' && (
            <section role="tabpanel" aria-label="Controlo de Áudio" className="space-y-4">
              {/* Mute Master Switch */}
              <div className="game-panel-inlaid rounded-2xl p-3.5 sm:p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-amber-950/90 border border-amber-500/70 flex items-center justify-center shrink-0">
                    <AudioSoundIcon
                      size={20}
                      muted={settings.audio.muted}
                      className={settings.audio.muted ? 'text-rose-400' : 'text-amber-300'}
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="font-display text-sm text-amber-100 flex items-center gap-2">
                      <span>Silenciar Tudo</span>
                      <span className="game-keycap text-[8px]">SHIFT + M</span>
                    </div>
                    <p className="font-dialogue text-xs text-amber-200/80">
                      Desliga imediatamente música, cliques, passos e efeitos dos campeões.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.audio.muted}
                  onClick={toggleMute}
                  className={`min-h-[44px] min-w-[96px] px-3 rounded-xl font-display text-xs border transition-colors shrink-0 ${
                    settings.audio.muted
                      ? 'bg-rose-900/80 border-rose-400 text-rose-100'
                      : 'bg-emerald-900/70 border-emerald-400 text-emerald-100'
                  }`}
                >
                  {settings.audio.muted ? 'SILENCIADO' : 'ATIVO'}
                </button>
              </div>

              {/* Volume Sliders */}
              <div className="game-panel-inlaid rounded-2xl p-4 space-y-4">
                {[
                  {
                    id: 'vol-master',
                    label: 'Volume Geral (Master)',
                    desc: 'Controla o nível global de saída da Web Audio API.',
                    value: settings.audio.masterVolume,
                    onChange: (v: number) => updateAudioSettings({ masterVolume: v }),
                  },
                  {
                    id: 'vol-sfx',
                    label: 'Efeitos Sonoros (SFX)',
                    desc: 'Cliques, passos, acertos, erros, arremessos e conquistas.',
                    value: settings.audio.sfxVolume,
                    onChange: (v: number) => updateAudioSettings({ sfxVolume: v }),
                  },
                  {
                    id: 'vol-music',
                    label: 'Música (Biomas e Batalhas)',
                    desc: 'Melodias pentatónicas dos biomas, duelos e maratona.',
                    value: settings.audio.musicVolume,
                    onChange: (v: number) => updateAudioSettings({ musicVolume: v }),
                  },
                ].map((slider) => (
                  <div key={slider.id} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor={slider.id}
                        className="font-display text-xs sm:text-sm text-amber-100"
                      >
                        {slider.label}
                      </label>
                      <span className="font-mono text-xs font-bold text-amber-300 tabular-nums px-2 py-0.5 rounded bg-black/50 border border-amber-700/50">
                        {slider.value}%
                      </span>
                    </div>
                    <input
                      id={slider.id}
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={slider.value}
                      onChange={(e) => slider.onChange(Number(e.target.value))}
                      className="w-full accent-amber-400 cursor-pointer h-3 bg-stone-900 rounded-lg"
                    />
                    <p className="font-dialogue text-[11px] text-amber-200/75">{slider.desc}</p>
                  </div>
                ))}
              </div>

              {/* Testar Som Action */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 game-panel-inlaid rounded-2xl p-3.5 sm:p-4">
                <div className="space-y-0.5">
                  <div className="font-display text-xs sm:text-sm text-amber-100">
                    Teste de Calibração
                  </div>
                  <p className="font-dialogue text-xs text-amber-200/80">
                    {testFeedback ??
                      'Reproduz uma sequência curta para verificar o equilíbrio entre SFX e Música.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleTestSound}
                  className="game-btn-gold px-4 py-2 rounded-xl text-xs min-h-[44px] whitespace-nowrap shrink-0"
                >
                  Testar Som
                </button>
              </div>
            </section>
          )}

          {/* ================= TAB 2: ACESSIBILIDADE ================= */}
          {activeTab === 'ACCESSIBILITY' && (
            <section role="tabpanel" aria-label="Acessibilidade e Conforto Visual" className="space-y-3">
              {(
                [
                  {
                    key: 'reducedMotion' as const,
                    title: 'Movimento Reduzido',
                    description:
                      'Desativa tremores de ecrã (screen shake), flashes intensos e transições rápidas.',
                    checked: settings.accessibility.reducedMotion,
                  },
                  {
                    key: 'highContrastUI' as const,
                    title: 'Alto Contraste na Interface',
                    description:
                      'Reforça bordas douradas, fundos sólidos e nitidez em diálogos, botões de frações e HUD.',
                    checked: settings.accessibility.highContrastUI,
                  },
                  {
                    key: 'largeText' as const,
                    title: 'Texto Ampliado',
                    description:
                      'Aumenta a fonte dos enunciados matemáticos, diálogos e explicações passo a passo.',
                    checked: settings.accessibility.largeText,
                  },
                  {
                    key: 'showControlHints' as const,
                    title: 'Mostrar Dicas de Controlo',
                    description:
                      'Exibe ou oculta lembretes de teclas (WASD, Espaço, M, J, P, ESC) na interface.',
                    checked: settings.accessibility.showControlHints,
                  },
                ] as const
              ).map((item) => (
                <div
                  key={item.key}
                  className="game-panel-inlaid rounded-2xl p-3.5 sm:p-4 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="font-display text-xs sm:text-sm text-amber-100">
                      {item.title}
                    </div>
                    <p className="font-dialogue text-xs text-amber-200/80 leading-snug">
                      {item.description}
                    </p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={item.checked}
                    aria-label={item.title}
                    onClick={() => {
                      Som.click();
                      updateAccessibilitySettings({ [item.key]: !item.checked });
                    }}
                    className={`min-h-[44px] min-w-[92px] px-3 rounded-xl font-display text-xs border transition-colors shrink-0 ${
                      item.checked
                        ? 'bg-emerald-700 border-amber-300 text-white'
                        : 'bg-stone-900 border-stone-600 text-stone-300 hover:border-amber-500'
                    }`}
                  >
                    {item.checked ? 'ATIVADO' : 'DESATIVADO'}
                  </button>
                </div>
              ))}

              {/* Velocidade do Texto nos Diálogos */}
              <div className="game-panel-inlaid rounded-2xl p-3.5 sm:p-4 space-y-2.5">
                <div>
                  <div className="font-display text-xs sm:text-sm text-amber-100">
                    Velocidade do Texto nos Diálogos
                  </div>
                  <p className="font-dialogue text-xs text-amber-200/80">
                    Controla o ritmo do efeito máquina de escrever nas falas dos habitantes e Campeões.
                  </p>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { mode: 'normal' as TextSpeedMode, label: 'Normal' },
                      { mode: 'fast' as TextSpeedMode, label: 'Rápido' },
                      { mode: 'instant' as TextSpeedMode, label: 'Instantâneo' },
                    ] as const
                  ).map((opt) => {
                    const active = (settings.accessibility.textSpeed ?? 'normal') === opt.mode;
                    return (
                      <button
                        key={opt.mode}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          Som.click();
                          updateAccessibilitySettings({ textSpeed: opt.mode });
                        }}
                        className={`min-h-[44px] px-2 py-1.5 rounded-xl font-display text-[11px] border whitespace-nowrap transition-colors ${
                          active
                            ? 'bg-amber-600/35 border-amber-300 text-amber-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]'
                            : 'bg-stone-900 border-stone-700 text-stone-300 hover:border-amber-500'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Controlos Táteis (D-Pad Virtual 16-Bits) */}
              <div className="game-panel-inlaid rounded-2xl p-3.5 sm:p-4 space-y-2.5">
                <div>
                  <div className="font-display text-xs sm:text-sm text-amber-100">
                    Controlos Táteis (D-Pad Virtual 16-Bits)
                  </div>
                  <p className="font-dialogue text-xs text-amber-200/80">
                    Exibe o direcional em cruz e os botões A/B para telemóveis, tablets ou treino tátil.
                  </p>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { mode: 'auto' as TouchControlsMode, label: 'Automático' },
                      { mode: 'always' as TouchControlsMode, label: 'Sempre Visível' },
                      { mode: 'hidden' as TouchControlsMode, label: 'Oculto' },
                    ] as const
                  ).map((opt) => {
                    const active = settings.controls.touchControlsMode === opt.mode;
                    return (
                      <button
                        key={opt.mode}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          Som.click();
                          updateControlsSettings({ touchControlsMode: opt.mode });
                        }}
                        className={`min-h-[44px] px-2 py-1.5 rounded-xl font-display text-[11px] border whitespace-nowrap transition-colors ${
                          active
                            ? 'bg-amber-600/35 border-amber-300 text-amber-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]'
                            : 'bg-stone-900 border-stone-700 text-stone-300 hover:border-amber-500'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Qualidade Gráfica do Mundo */}
              <div className="game-panel-inlaid rounded-2xl p-3.5 sm:p-4 space-y-2.5">
                <div>
                  <div className="font-display text-xs sm:text-sm text-amber-100">
                    Desempenho Gráfico do Mapa
                  </div>
                  <p className="font-dialogue text-xs text-amber-200/80">
                    Útil para computadores escolares mais antigos ou dispositivos móveis.
                  </p>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { mode: 'PERFORMANCE' as PerformanceMode, label: 'Leve (Sala)' },
                      { mode: 'BALANCED' as PerformanceMode, label: 'Equilibrado' },
                      { mode: 'HIGH' as PerformanceMode, label: 'Detalhe Máx.' },
                    ] as const
                  ).map((opt) => {
                    const active = session.performanceMode === opt.mode;
                    return (
                      <button
                        key={opt.mode}
                        type="button"
                        onClick={() => {
                          Som.click();
                          updateSession({ performanceMode: opt.mode });
                        }}
                        className={`min-h-[44px] px-2 py-1.5 rounded-xl font-display text-[11px] border whitespace-nowrap ${
                          active
                            ? 'bg-amber-600/35 border-amber-300 text-amber-100'
                            : 'bg-stone-900 border-stone-700 text-stone-300 hover:border-amber-500'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Ciclo Visual Dia / Entardecer / Noite */}
              <div className="game-panel-inlaid rounded-2xl p-3.5 sm:p-4 space-y-2.5">
                <div>
                  <div className="font-display text-xs sm:text-sm text-amber-100">
                    Ciclo Dia / Noite e Iluminação
                  </div>
                  <p className="font-dialogue text-xs text-amber-200/80">
                    {settings.accessibility.reducedMotion
                      ? 'Com Movimento Reduzido ativo, a ilha permanece fixa em Meio-Dia de alto contraste.'
                      : 'Alterna entre o ciclo contínuo da ilha ou fixa a iluminação num horário específico.'}
                  </p>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(
                    [
                      { mode: 'DYNAMIC' as AtmosphereMode, label: 'Ciclo Dinâmico' },
                      { mode: 'DAY' as AtmosphereMode, label: 'Sempre Dia' },
                      { mode: 'DUSK' as AtmosphereMode, label: 'Entardecer' },
                      { mode: 'NIGHT' as AtmosphereMode, label: 'Noite' },
                    ] as const
                  ).map((opt) => {
                    const active = settings.accessibility.atmosphereMode === opt.mode;
                    return (
                      <button
                        key={opt.mode}
                        type="button"
                        aria-pressed={active}
                        disabled={settings.accessibility.reducedMotion}
                        onClick={() => {
                          Som.click();
                          updateAccessibilitySettings({ atmosphereMode: opt.mode });
                        }}
                        className={`min-h-[44px] px-2 py-1.5 rounded-xl font-display text-[11px] border whitespace-nowrap transition-colors ${
                          settings.accessibility.reducedMotion
                            ? 'bg-stone-950 border-stone-800 text-stone-500 cursor-not-allowed'
                            : active
                            ? 'bg-amber-600/35 border-amber-300 text-amber-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]'
                            : 'bg-stone-900 border-stone-700 text-stone-300 hover:border-amber-500'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Guia Inicial Interativo na Praça Central */}
              <div className="game-panel-inlaid rounded-2xl p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="font-display text-xs sm:text-sm text-amber-100">
                    Guia Inicial na Praça Central
                  </div>
                  <p className="font-dialogue text-xs text-amber-200/80 leading-snug">
                    Reativa a sequência interativa de 5 passos para rever movimentação, diálogos, frações e o mapa.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    Som.click();
                    restartTutorial();
                    onRestartTutorial?.();
                    onNotify?.('Guia Inicial reativado! Siga os marcadores na Praça Central.');
                    onClose();
                  }}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 border-2 border-amber-300 text-white font-display text-xs flex items-center gap-2 cursor-pointer transition-colors shrink-0"
                >
                  <RestartGongIcon size={14} className="text-amber-200" />
                  <span>Reiniciar Guia Inicial</span>
                </button>
              </div>
            </section>
          )}

          {/* ================= TAB 3: PERFIS E BACKUP ================= */}
          {activeTab === 'PROFILES' && (
            <section role="tabpanel" aria-label="Gestão de Perfis e Backup" className="space-y-3">
              {/* Hidden file input for safe JSON import */}
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={handleFileChange}
              />

              {backupFeedback && (
                <div
                  role="alert"
                  className={`rounded-xl px-3.5 py-2.5 border text-xs sm:text-sm font-dialogue font-semibold ${
                    backupFeedback.kind === 'success'
                      ? 'bg-emerald-950/90 border-emerald-400 text-emerald-100'
                      : 'bg-rose-950/90 border-rose-400 text-rose-100'
                  }`}
                >
                  {backupFeedback.message}
                </div>
              )}

              <div className="space-y-3">
                {profileSummaries.map((slot) => {
                  const isActive = slot.slotId === activeSlotId;
                  const isEditing = editingSlotId === slot.slotId;
                  return (
                    <div
                      key={slot.slotId}
                      className={`rounded-2xl p-3.5 sm:p-4 border transition-colors ${
                        isActive
                          ? 'bg-[#2a170d] border-amber-300 shadow-[0_0_16px_rgba(250,204,21,0.2)]'
                          : 'game-panel-inlaid border-amber-900/70'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          {isEditing ? (
                            <form
                              onSubmit={(e) => {
                                e.preventDefault();
                                handleCommitRename(slot.slotId);
                              }}
                              className="flex items-center gap-1.5 flex-1 min-w-0"
                            >
                              <input
                                type="text"
                                value={draftName}
                                maxLength={28}
                                autoFocus
                                onChange={(e) => setDraftName(e.target.value)}
                                aria-label={`Novo nome para ${slot.slotLabel}`}
                                className="min-h-[36px] px-2.5 py-1 rounded-lg bg-stone-950 border border-amber-400 text-amber-50 font-dialogue text-sm flex-1 min-w-[120px]"
                              />
                              <button
                                type="submit"
                                className="min-h-[44px] px-3 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white font-display text-[11px] border border-emerald-300"
                              >
                                Guardar
                              </button>
                            </form>
                          ) : (
                            <>
                              <span className="font-display text-sm sm:text-base text-amber-100 truncate">
                                {slot.playerName}
                              </span>
                              {isActive && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-900/90 border border-emerald-400 text-emerald-200 font-pixel text-[8px] shrink-0">
                                  <CheckSealIcon size={10} /> ATIVO
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() => handleBeginRename(slot)}
                                className="min-h-[44px] px-3 py-1 rounded bg-stone-900 hover:bg-stone-800 border border-amber-700/60 text-amber-200 font-dialogue text-xs shrink-0"
                                title={`Renomear ${slot.playerName}`}
                              >
                                Renomear
                              </button>
                            </>
                          )}
                        </div>

                        <span className="font-dialogue text-[11px] text-amber-200/75 tabular-nums">
                          {formatLastSession(slot.updatedAt)}
                        </span>
                      </div>

                      {/* Stats row */}
                      <div className="flex flex-wrap items-center gap-3 text-xs font-dialogue text-amber-100/90 mb-3 tabular-nums">
                        <span className="inline-flex items-center gap-1.5 bg-black/45 px-2.5 py-1 rounded-lg border border-amber-800/60">
                          <SacredScrollIcon size={13} className="text-amber-300" />
                          <span>Pergaminhos: {slot.scrollsCount}/7</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5 bg-black/45 px-2.5 py-1 rounded-lg border border-amber-800/60">
                          <TrophyChaliceIcon size={13} className="text-yellow-300" />
                          <span>Missões: {Math.min(22, slot.missionsCount)}/22</span>
                        </span>
                      </div>

                      {/* Slot actions */}
                      <div className="flex flex-wrap items-center gap-2">
                        {!isActive && (
                          <button
                            type="button"
                            onClick={() => {
                              Som.click();
                              switchProfileSlot(slot.slotId);
                              const msg = `Perfil ativo alterado para "${slot.playerName}".`;
                              setBackupFeedback({ kind: 'success', message: msg });
                              onNotify?.(msg);
                            }}
                            className="game-btn-jade px-3 py-1.5 rounded-xl text-[11px] min-h-[44px] whitespace-nowrap"
                          >
                            Carregar Perfil
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            Som.click();
                            downloadProfileBackup(slot.slotId);
                            setBackupFeedback({
                              kind: 'success',
                              message: `Backup de "${slot.playerName}" exportado em formato .json!`,
                            });
                          }}
                          className="game-btn-stone px-3 py-1.5 rounded-xl text-[11px] min-h-[44px] whitespace-nowrap"
                        >
                          Exportar .json
                        </button>

                        <button
                          type="button"
                          onClick={() => handleTriggerImport(slot.slotId)}
                          className="game-btn-stone px-3 py-1.5 rounded-xl text-[11px] min-h-[44px] whitespace-nowrap"
                        >
                          Importar .json
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            Som.click();
                            setResetTargetSlot(slot);
                            setResetConfirmText('');
                          }}
                          className="min-h-[44px] px-3 py-1.5 rounded-xl bg-rose-950/90 hover:bg-rose-900 border border-rose-500/80 text-rose-200 font-display text-[11px] whitespace-nowrap inline-flex items-center gap-1.5"
                        >
                          <RestartGongIcon size={12} />
                          <span>Reiniciar Perfil</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>

        {/* Footer */}
        <footer className="shrink-0 px-4 sm:px-6 py-3 border-t border-amber-800/50 bg-[#120804] flex items-center justify-between gap-2">
          <span className="font-dialogue text-xs text-amber-200/80 a11y-control-hint">
            Use Tab para navegar, Espaço/Enter para ativar e ESC para fechar.
          </span>
          <button
            type="button"
            onClick={() => {
              Som.click();
              onClose();
            }}
            className="game-btn-gold px-5 py-2 rounded-xl text-xs min-h-[44px] whitespace-nowrap ml-auto"
          >
            Concluir
          </button>
        </footer>

        {/* 2nd-Step Confirmation Dialog for Profile Reset */}
        {resetTargetSlot && (
          <div
            className="absolute inset-0 z-20 bg-black/85 flex items-center justify-center p-4"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="reset-confirm-title"
          >
            <div
              ref={resetDialogRef}
              className="w-full max-w-md game-modal-frame p-5 space-y-4 border-2 border-rose-400"
            >
              <div className="space-y-1.5">
                <h3
                  id="reset-confirm-title"
                  className="font-display text-base text-rose-200"
                >
                  Confirmar Reinício: {resetTargetSlot.playerName}
                </h3>
                <p className="font-dialogue text-xs sm:text-sm text-amber-100/90 leading-relaxed">
                  Esta ação apagará todos os pergaminhos ({resetTargetSlot.scrollsCount}/7), missões ({Math.min(22, resetTargetSlot.missionsCount)}/22) e estatísticas deste perfil.
                </p>
                <p className="font-dialogue text-xs text-amber-300 font-semibold">
                  Para confirmar, escreva <strong className="font-mono text-white">REINICIAR</strong> no campo abaixo:
                </p>
              </div>

              <input
                ref={resetInputRef}
                type="text"
                value={resetConfirmText}
                onChange={(e) => setResetConfirmText(e.target.value)}
                placeholder="Escreva REINICIAR"
                aria-label="Confirmação: escreva REINICIAR"
                className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-stone-950 border-2 border-rose-500/80 text-white font-mono text-sm"
              />

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    Som.click();
                    setResetTargetSlot(null);
                    setResetConfirmText('');
                  }}
                  className="game-btn-stone px-4 py-2 rounded-xl text-xs min-h-[44px]"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={!isResetKeywordMatch}
                  onClick={handleConfirmReset}
                  className={`px-4 py-2 rounded-xl font-display text-xs min-h-[44px] border transition-colors ${
                    isResetKeywordMatch
                      ? 'bg-rose-600 hover:bg-rose-500 border-rose-200 text-white cursor-pointer'
                      : 'bg-stone-800 border-stone-700 text-stone-400 cursor-not-allowed opacity-60'
                  }`}
                >
                  Apagar Progresso
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
