/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type TutorialStepId =
  | 'MOVE'
  | 'INTERACT'
  | 'FIRST_FRACTION'
  | 'JOURNAL_OR_MAP'
  | 'GO_TO_BIOME';

export const TUTORIAL_TOTAL_STEPS = 5;

export const TUTORIAL_REWARD_POTIONS = 1;
export const TUTORIAL_REWARD_MASTERY_XP = 50;

export interface TutorialTargetPoint {
  x: number;
  y: number;
  radiusPx: number;
  color: string;
  accentColor: string;
  label: string;
}

/**
 * Passo 1: Anel brilhante no chão de pedra da Praça Central, logo à frente do ponto inicial da Lucky.
 */
export const TUTORIAL_WALK_TARGET: TutorialTargetPoint = {
  x: 60 * 48 + 16,
  y: 43.6 * 48 + 16,
  radiusPx: 42,
  color: '#34d399',
  accentColor: '#fde047',
  label: 'Andar até aqui',
};

/**
 * Passo 2: Totem Guia na Praça Central (x: 60*48, y: 42*48).
 */
export const TUTORIAL_TOTEM_TARGET: TutorialTargetPoint = {
  x: 60 * 48 + 16,
  y: 42 * 48 + 16,
  radiusPx: 62,
  color: '#fbbf24',
  accentColor: '#fef08a',
  label: 'Totem Guia',
};

/**
 * Passo 5: Saída Noroeste da Praça Central na estrada de pedra rumo à Floresta de Bambu.
 */
export const TUTORIAL_BAMBU_EXIT_TARGET: TutorialTargetPoint = {
  x: 53 * 48 + 16,
  y: 40 * 48 + 16,
  radiusPx: 48,
  color: '#10b981',
  accentColor: '#fef08a',
  label: 'Floresta de Bambu',
};

export interface TutorialStepSpec {
  stepIndex: number;
  stepNumber: number;
  id: TutorialStepId;
  title: string;
  instruction: string;
  controlBadge: string;
  controlHint: string;
}

export interface TutorialActivationCheck {
  tutorialCompleted: boolean;
  completedQuestsCount: number;
  unlockedScrollsCount: number;
}

/**
 * Ativa automaticamente apenas em perfis novos (sem tutorial concluído, sem missões e sem pergaminhos),
 * evitando interromper saves já avançados.
 */
export function shouldAutoActivateTutorial(params: TutorialActivationCheck): boolean {
  return (
    params.tutorialCompleted === false &&
    params.completedQuestsCount === 0 &&
    params.unlockedScrollsCount === 0
  );
}

/**
 * Determina se o guia inicial deve estar ativo (automático para novos perfis ou reativado manualmente via Configurações).
 */
export function resolveTutorialActiveState(
  params: TutorialActivationCheck & { manualReplayActive: boolean }
): boolean {
  if (params.tutorialCompleted) return false;
  return shouldAutoActivateTutorial(params) || params.manualReplayActive;
}

export function clampTutorialStep(step: number): number {
  if (!Number.isFinite(step)) return 0;
  return Math.max(0, Math.min(TUTORIAL_TOTAL_STEPS, Math.floor(step)));
}

export function getTutorialStepSpec(stepIndex: number, isTouch: boolean): TutorialStepSpec {
  const safeStep = Math.max(0, Math.min(TUTORIAL_TOTAL_STEPS - 1, Math.floor(stepIndex)));
  switch (safeStep) {
    case 0:
      return {
        stepIndex: 0,
        stepNumber: 1,
        id: 'MOVE',
        title: 'Passo 1: Primeiros Passos',
        instruction: isTouch
          ? 'Use o D-Pad à esquerda para caminhar até o anel brilhante à sua frente.'
          : 'Use WASD ou as Setas para caminhar até o anel brilhante à sua frente.',
        controlBadge: isTouch ? 'D-Pad' : 'WASD / Setas',
        controlHint: 'Caminhe até o marcador verde-dourado no piso da praça.',
      };
    case 1:
      return {
        stepIndex: 1,
        stepNumber: 2,
        id: 'INTERACT',
        title: 'Passo 2: Falar com o Totem Guia',
        instruction: isTouch
          ? 'Aproxime-se do Totem Guia logo acima e toque no Botão A para conversar.'
          : 'Aproxime-se do Totem Guia logo acima e pressione Espaço ou Enter para conversar.',
        controlBadge: isTouch ? 'Botão A' : 'Espaço / Enter',
        controlHint: 'Ou toque diretamente no Totem Guia para iniciar a conversa.',
      };
    case 2:
      return {
        stepIndex: 2,
        stepNumber: 3,
        id: 'FIRST_FRACTION',
        title: 'Passo 3: Primeiro Desafio de Frações',
        instruction:
          'Pinte a barra interativa para formar uma fração equivalente a 1/2 e descobrir o poder visual das frações.',
        controlBadge: isTouch ? 'Toque na Barra' : 'Clique / 1-4',
        controlHint: 'Compare os blocos coloridos com a barra-guia 1/2.',
      };
    case 3:
      return {
        stepIndex: 3,
        stepNumber: 4,
        id: 'JOURNAL_OR_MAP',
        title: 'Passo 4: Diário e Mapa-Múndi',
        instruction: isTouch
          ? 'Abra o Diário de Maestria ou o Mapa-Múndi no topo do ecrã para explorar a ilha.'
          : 'Pressione J (Diário de Maestria) ou M (Mapa-Múndi) para acompanhar o progresso na ilha.',
        controlBadge: isTouch ? 'Diário / Mapa' : 'J ou M',
        controlHint: 'Também pode usar os botões rápidos abaixo.',
      };
    case 4:
    default:
      return {
        stepIndex: 4,
        stepNumber: 5,
        id: 'GO_TO_BIOME',
        title: 'Passo 5: Rumo à Floresta de Bambu',
        instruction:
          'Siga a seta noroeste até a saída da Praça Central rumo à Floresta de Bambu — ou viaje diretamente pelo atalho!',
        controlBadge: isTouch ? 'D-Pad / Viajar' : 'Noroeste / Viajar',
        controlHint: `Recompensa ao concluir: +${TUTORIAL_REWARD_POTIONS} Poção e +${TUTORIAL_REWARD_MASTERY_XP} XP.`,
      };
  }
}

export function getTutorialCanvasTarget(stepIndex: number | null): TutorialTargetPoint | null {
  if (stepIndex === null) return null;
  if (stepIndex === 0) return TUTORIAL_WALK_TARGET;
  if (stepIndex === 1) return TUTORIAL_TOTEM_TARGET;
  if (stepIndex === 4) return TUTORIAL_BAMBU_EXIT_TARGET;
  return null;
}

export function isWithinTutorialTarget(
  playerX: number,
  playerY: number,
  target: TutorialTargetPoint
): boolean {
  const cx = playerX + 16;
  const cy = playerY + 16;
  return Math.hypot(cx - target.x, cy - target.y) <= target.radiusPx;
}

/**
 * Camada 1: Anel luminoso discreto no piso apontando o ponto de destino do passo atual do tutorial.
 */
export function renderTutorialGroundRing(
  ctx: CanvasRenderingContext2D,
  camPos: { x: number; y: number },
  timeMs: number,
  stepIndex: number | null,
  reducedMotion: boolean
): void {
  const target = getTutorialCanvasTarget(stepIndex);
  if (!target) return;

  const sx = Math.round(target.x - camPos.x);
  const sy = Math.round(target.y - camPos.y + (stepIndex === 1 ? 14 : 6));

  if (sx < -80 || sx > 880 || sy < -80 || sy > 530) return;

  const phase = reducedMotion ? 0.5 : (Math.sin(timeMs * 0.0045) + 1) * 0.5;
  const rx = Math.round((stepIndex === 1 ? 26 : 22) + (reducedMotion ? 0 : phase * 3));
  const ry = Math.round(rx * 0.46);

  ctx.save();
  // Halo suave elíptico no chão
  ctx.globalAlpha = reducedMotion ? 0.24 : 0.18 + phase * 0.14;
  ctx.fillStyle = target.color;
  ctx.beginPath();
  ctx.ellipse(sx, sy, rx + 4, ry + 2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Contorno externo nítido 16-bits
  ctx.globalAlpha = reducedMotion ? 0.9 : 0.72 + phase * 0.24;
  ctx.strokeStyle = target.accentColor;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(sx, sy, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Anel interior contrastado
  ctx.strokeStyle = target.color;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(sx, sy, Math.max(8, rx - 5), Math.max(4, ry - 2.5), 0, 0, Math.PI * 2);
  ctx.stroke();

  // Micro-partículas pixeladas estáticas ou em órbita
  for (let i = 0; i < 4; i++) {
    const angle = (reducedMotion ? 0.4 : timeMs * 0.0022) + (i * Math.PI) / 2;
    const px = Math.round(sx + Math.cos(angle) * rx);
    const py = Math.round(sy + Math.sin(angle) * ry);
    ctx.fillStyle = i % 2 === 0 ? '#fef08a' : '#ffffff';
    ctx.fillRect(px - 1, py - 1, 3, 3);
  }
  ctx.restore();
}

/**
 * Camada 4: Seta pixel-art 16-bits apontando para o destino ativo do tutorial
 * (ou bússola de borda quando o alvo estiver fora do enquadramento da câmara).
 */
export function renderTutorialPointerArrow(
  ctx: CanvasRenderingContext2D,
  camPos: { x: number; y: number },
  viewportW: number,
  viewportH: number,
  timeMs: number,
  stepIndex: number | null,
  reducedMotion: boolean
): void {
  const target = getTutorialCanvasTarget(stepIndex);
  if (!target) return;

  const worldScreenX = target.x - camPos.x;
  const worldScreenY = target.y - camPos.y - (stepIndex === 1 ? 34 : 18);

  const marginX = 48;
  const marginTop = 86;
  const marginBottom = 46;
  const isOnScreen =
    worldScreenX >= marginX &&
    worldScreenX <= viewportW - marginX &&
    worldScreenY >= marginTop &&
    worldScreenY <= viewportH - marginBottom;

  const bob = reducedMotion ? 0 : Math.round(Math.sin(timeMs * 0.006) * 3);

  ctx.save();
  if (isOnScreen) {
    const ax = Math.round(worldScreenX);
    const ay = Math.round(worldScreenY + bob);

    // Seta pixelada apontando para baixo sobre o alvo (16-bits)
    ctx.fillStyle = '#1a1412';
    ctx.fillRect(ax - 7, ay - 15, 14, 7);
    ctx.fillRect(ax - 11, ay - 9, 22, 4);
    ctx.fillRect(ax - 7, ay - 5, 14, 3);
    ctx.fillRect(ax - 3, ay - 2, 6, 3);

    // Preenchimento dourado-esmeralda contrastado
    ctx.fillStyle = target.accentColor;
    ctx.fillRect(ax - 5, ay - 13, 10, 5);
    ctx.fillRect(ax - 9, ay - 8, 18, 3);
    ctx.fillRect(ax - 5, ay - 5, 10, 2);
    ctx.fillRect(ax - 2, ay - 3, 4, 2);

    // Brilho superior 1px
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ax - 4, ay - 12, 8, 1);
  } else {
    // Indicador de direção ancorado na margem quando o objetivo está fora da tela
    const centerX = viewportW / 2;
    const centerY = viewportH / 2;
    const dx = worldScreenX - centerX;
    const dy = worldScreenY - centerY;
    const angle = Math.atan2(dy, dx);

    const clampedX = Math.round(
      Math.max(marginX, Math.min(viewportW - marginX, worldScreenX))
    );
    const clampedY = Math.round(
      Math.max(marginTop, Math.min(viewportH - marginBottom, worldScreenY))
    );

    ctx.translate(clampedX, clampedY);

    // Medalhão pixelado compacto com borda escura
    ctx.fillStyle = '#1a1412';
    ctx.fillRect(-13, -13, 26, 26);
    ctx.fillStyle = target.color;
    ctx.fillRect(-11, -11, 22, 22);
    ctx.fillStyle = '#18181b';
    ctx.fillRect(-9, -9, 18, 18);

    // Seta direcional rodada para o alvo
    ctx.rotate(angle);
    ctx.fillStyle = target.accentColor;
    ctx.fillRect(-5, -2, 7, 4);
    ctx.fillRect(1, -5, 3, 10);
    ctx.fillRect(4, -3, 2, 6);
    ctx.fillRect(6, -1, 2, 2);
  }
  ctx.restore();
}
