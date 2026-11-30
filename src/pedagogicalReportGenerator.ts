/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ACHIEVEMENTS_CATALOG } from './achievementsSystem';
import { ISLAND_VILLAGERS } from './islandVillagers';
import {
  CHAMPION_SCROLLS,
  CONCEPT_CATEGORY_SPECS,
  DEFAULT_SLOT_NAMES,
  GameState,
  hydrateSavePayload,
  loadOrInitializeProfileStore,
  PersistedAdventureSession,
  PROFILE_SLOT_IDS,
} from './saveProfileManager';
import {
  ConceptCategoryId,
  ConceptMistakeRecord,
  ConceptStatsMap,
  ProfileSlotId,
  TeamId,
  UnlockedAchievementsMap,
} from './types';

export type MasteryLevelId =
  | 'NAO_INICIADO'
  | 'EM_DESENVOLVIMENTO'
  | 'PROFICIENTE'
  | 'MESTRE';

export interface MasteryLevelMeta {
  id: MasteryLevelId;
  label: string;
  marker: string;
  barColor: string;
  textColor: string;
  bgColor: string;
  borderColor: string;
}

export const MASTERY_LEVEL_META: Record<MasteryLevelId, MasteryLevelMeta> = {
  NAO_INICIADO: {
    id: 'NAO_INICIADO',
    label: 'Não Iniciado',
    marker: '○',
    barColor: '#94a3b8',
    textColor: '#475569',
    bgColor: '#f1f5f9',
    borderColor: '#cbd5e1',
  },
  EM_DESENVOLVIMENTO: {
    id: 'EM_DESENVOLVIMENTO',
    label: 'Em Desenvolvimento',
    marker: '▲',
    barColor: '#d97706',
    textColor: '#b45309',
    bgColor: '#fffbeb',
    borderColor: '#fcd34d',
  },
  PROFICIENTE: {
    id: 'PROFICIENTE',
    label: 'Proficiente',
    marker: '●',
    barColor: '#0284c7',
    textColor: '#0369a1',
    bgColor: '#f0f9ff',
    borderColor: '#7dd3fc',
  },
  MESTRE: {
    id: 'MESTRE',
    label: 'Mestre',
    marker: '★',
    barColor: '#059669',
    textColor: '#047857',
    bgColor: '#ecfdf5',
    borderColor: '#6ee7b7',
  },
};

export interface ConceptReportRow {
  conceptId: ConceptCategoryId;
  title: string;
  shortTitle: string;
  biomeLabel: string;
  accentColor: string;
  attempts: number;
  correct: number;
  accuracyPct: number | null;
  avgTimeSeconds: number | null;
  masteryLevel: MasteryLevelId;
  masteryMeta: MasteryLevelMeta;
  mistakesCount: number;
  lastMistakes: ConceptMistakeRecord[];
}

export interface AttentionPointItem {
  id: string;
  conceptId: ConceptCategoryId;
  conceptShortTitle: string;
  biomeLabel: string;
  challengeTitle: string;
  question: string;
  chosenAnswer: string;
  correctAnswer: string;
  explanation: string;
  timestamp: number;
  formattedTime: string;
}

export interface PedagogicalReport {
  slotId: ProfileSlotId;
  slotLabel: string;
  playerName: string;
  selectedTeam: TeamId | null;
  selectedTeamLabel: string;
  generatedAtIso: string;
  generatedAtFormatted: string;
  lastUpdatedIso: string | null;
  lastUpdatedFormatted: string;
  scrollsUnlocked: number;
  scrollsTotal: number;
  missionsCompleted: number;
  missionsTotal: number;
  achievementsUnlocked: number;
  achievementsTotal: number;
  totalAttempts: number;
  totalCorrect: number;
  overallAccuracyPct: number | null;
  overallAvgTimeSeconds: number | null;
  masteredCount: number;
  proficientCount: number;
  developingCount: number;
  notStartedCount: number;
  concepts: ConceptReportRow[];
  recommendations: string[];
  attentionPoints: AttentionPointItem[];
}

export interface BuildPedagogicalReportInput {
  slotId: ProfileSlotId;
  slotLabel?: string;
  playerName: string;
  selectedTeam: TeamId | null;
  scrolls: readonly string[];
  trophies: readonly string[];
  unlockedAchievements: UnlockedAchievementsMap;
  conceptStats: ConceptStatsMap;
  updatedAt?: string | null;
  generatedAt?: Date;
}

const TEAM_LABELS: Record<TeamId, string> = {
  BLUE: 'Equipa Azul (Kitsune)',
  RED: 'Equipa Vermelha (Tanooki)',
  YELLOW: 'Equipa Amarela (Inari)',
  GREEN: 'Equipa Verde (Kappa)',
};

const SLOT_LABELS: Record<ProfileSlotId, string> = {
  slot_1: 'Slot 1',
  slot_2: 'Slot 2',
  slot_3: 'Slot 3',
};

/**
 * Classifica o domínio de um conceito em 4 níveis pedagógicos com base em tentativas e precisão:
 * - Não Iniciado: 0 tentativas
 * - Em Desenvolvimento: < 65% de precisão OU < 4 tentativas
 * - Mestre: >= 90% de precisão com pelo menos 5 tentativas
 * - Proficiente: >= 65% e (< 90% ou 4 tentativas)
 */
export function classifyConceptMastery(
  attempts: number,
  accuracyPct: number | null
): MasteryLevelId {
  if (attempts <= 0 || accuracyPct === null) {
    return 'NAO_INICIADO';
  }
  if (accuracyPct < 65 || attempts < 4) {
    return 'EM_DESENVOLVIMENTO';
  }
  if (accuracyPct >= 90 && attempts >= 5) {
    return 'MESTRE';
  }
  return 'PROFICIENTE';
}

function formatPortugueseDateTime(input: Date | string | null | undefined): string {
  if (!input) return 'Sem registo de gravação';
  const d = typeof input === 'string' ? new Date(input) : input;
  if (Number.isNaN(d.getTime())) return '—';
  try {
    return d.toLocaleString('pt-PT', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return d.toISOString();
  }
}

function formatMistakeTime(ts: number): string {
  if (!ts || !Number.isFinite(ts)) return '—';
  try {
    return new Date(ts).toLocaleString('pt-PT', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '—';
  }
}

interface DetectedMistakePattern {
  priority: number;
  message: string;
}

function detectMistakePatterns(
  attentionPoints: readonly AttentionPointItem[],
  allMistakes: readonly { conceptId: ConceptCategoryId; mistake: ConceptMistakeRecord }[]
): DetectedMistakePattern[] {
  const candidates: DetectedMistakePattern[] = [];
  const sourceItems =
    allMistakes.length > 0
      ? allMistakes
      : attentionPoints.map((a) => ({
          conceptId: a.conceptId,
          mistake: {
            id: a.id,
            challengeId: '',
            challengeTitle: a.challengeTitle,
            biomeLabel: a.biomeLabel,
            question: a.question,
            chosenAnswer: a.chosenAnswer,
            correctAnswer: a.correctAnswer,
            explanation: a.explanation,
            timestamp: a.timestamp,
          },
        }));

  if (sourceItems.length === 0) return candidates;

  let directDenomAddCount = 0;
  let simplificationOrMixedCount = 0;
  let decimalPercentCount = 0;
  let mulDivCount = 0;
  let equivalenceCount = 0;
  let ratioOrExpressionCount = 0;

  for (const { conceptId, mistake } of sourceItems) {
    const combinedText = `${mistake.question} ${mistake.chosenAnswer} ${mistake.correctAnswer} ${mistake.explanation}`.toLowerCase();

    if (conceptId === 'add_sub_diff_denom') {
      // Deteta padrão clássico de somar/subtrair denominadores diretamente (ex.: 1/2 + 1/3 -> 2/5)
      const exprMatch = mistake.question.match(
        /(\d+)\s*\/\s*(\d+)\s*([+-])\s*(\d+)\s*\/\s*(\d+)/
      );
      const ansMatch = mistake.chosenAnswer.match(/^\s*(\d+)\s*\/\s*(\d+)\s*$/);
      if (exprMatch && ansMatch) {
        const d1 = Number(exprMatch[2]);
        const d2 = Number(exprMatch[5]);
        const chosenD = Number(ansMatch[2]);
        if (chosenD === d1 + d2 || chosenD === Math.abs(d1 - d2)) {
          directDenomAddCount += 2;
        } else {
          directDenomAddCount += 1;
        }
      } else {
        directDenomAddCount += 1;
      }
    } else if (conceptId === 'improper_simplification') {
      simplificationOrMixedCount += 1;
      if (combinedText.includes('simplif') || combinedText.includes('irredut')) {
        simplificationOrMixedCount += 1;
      }
    } else if (conceptId === 'decimals_percentages') {
      decimalPercentCount += 1;
    } else if (conceptId === 'mul_div_fractions') {
      mulDivCount += 1;
    } else if (conceptId === 'part_whole_equiv') {
      equivalenceCount += 1;
    } else if (
      conceptId === 'ratios_probability' ||
      conceptId === 'expressions_word_problems'
    ) {
      ratioOrExpressionCount += 1;
    }
  }

  if (directDenomAddCount > 0) {
    candidates.push({
      priority: directDenomAddCount + 2,
      message:
        'Nos erros de adição e subtração com denominadores diferentes, verifique se o aluno está a somar ou subtrair os denominadores diretamente em vez de igualar as bases pelo MMC.',
    });
  }

  if (simplificationOrMixedCount > 0) {
    candidates.push({
      priority: simplificationOrMixedCount + 1,
      message:
        'Nos registos recentes de simplificação e números mistos, vale reforçar a divisão do numerador e denominador pelo mesmo fator comum (MDC) até à forma irredutível.',
    });
  }

  if (decimalPercentCount > 0) {
    candidates.push({
      priority: decimalPercentCount + 1,
      message:
        'Os desvios em decimais e percentagens indicam oportunidade para praticar a conversão direta para denominadores 10 e 100 antes de ordenar valores.',
    });
  }

  if (mulDivCount > 0) {
    candidates.push({
      priority: mulDivCount + 1,
      message:
        'Em multiplicação e divisão de frações, recomenda-se rever a leitura visual em áreas/grupos e lembrar que dividir por uma fração equivale a multiplicar pelo seu inverso.',
    });
  }

  if (equivalenceCount > 0) {
    candidates.push({
      priority: equivalenceCount,
      message:
        'Para consolidar equivalência e comparação, sugere-se usar tiras fracionárias desenhadas para comparar tamanhos reais antes de olhar apenas para os numeradores.',
    });
  }

  if (ratioOrExpressionCount > 0) {
    candidates.push({
      priority: ratioOrExpressionCount,
      message:
        'Nos problemas multi-etapas e razões, incentive o aluno a anotar cada etapa intermédia e confirmar o total do conjunto antes de calcular a fração final.',
    });
  }

  return candidates.sort((a, b) => b.priority - a.priority);
}

/**
 * Gera de 1 a 3 frases práticas de recomendação pedagógica orientadas ao Modo de Treino Focado
 * e aos padrões de erro detetados na telemetria.
 */
export function generateStudyRecommendations(
  concepts: readonly ConceptReportRow[],
  attentionPoints: readonly AttentionPointItem[]
): string[] {
  const totalAttempts = concepts.reduce((sum, c) => sum + c.attempts, 0);
  const allMistakes = concepts.flatMap((c) =>
    c.lastMistakes.map((mistake) => ({ conceptId: c.conceptId, mistake }))
  );

  if (totalAttempts === 0) {
    return [
      'Este perfil ainda não possui tentativas registadas; recomenda-se iniciar pelo Modo de Treino Focado em "Equivalência & Comparação" (5 questões) para estabelecer uma linha de base diagnóstica.',
    ];
  }

  const recommendations: string[] = [];

  const developingConcepts = concepts
    .filter((c) => c.masteryLevel === 'EM_DESENVOLVIMENTO')
    .sort((a, b) => {
      const accA = a.accuracyPct ?? 0;
      const accB = b.accuracyPct ?? 0;
      if (accA !== accB) return accA - accB;
      if (b.mistakesCount !== a.mistakesCount) return b.mistakesCount - a.mistakesCount;
      return a.attempts - b.attempts;
    });

  const notStartedConcepts = concepts.filter((c) => c.masteryLevel === 'NAO_INICIADO');
  const proficientConcepts = concepts.filter((c) => c.masteryLevel === 'PROFICIENTE');

  if (developingConcepts.length > 0) {
    const primary = developingConcepts[0];
    const secondary = developingConcepts[1];
    if (primary.attempts < 4) {
      recommendations.push(
        `Priorize o Modo de Treino Focado em "${primary.shortTitle}" para ampliar a amostra de prática (atualmente com ${primary.attempts} tentativa${primary.attempts === 1 ? '' : 's'} e ${primary.accuracyPct ?? 0}% de precisão).`
      );
    } else if (secondary) {
      recommendations.push(
        `Recomenda-se uma série de Treino Focado em "${primary.shortTitle}" (${primary.accuracyPct ?? 0}% de precisão), seguida de revisão em "${secondary.shortTitle}" (${secondary.accuracyPct ?? 0}%).`
      );
    } else {
      recommendations.push(
        `Foque a próxima sessão no Modo de Treino Focado em "${primary.shortTitle}" (${primary.accuracyPct ?? 0}% de precisão) até ultrapassar o patamar de 65%.`
      );
    }
  } else if (notStartedConcepts.length > 0) {
    const nextTopic = notStartedConcepts[0];
    recommendations.push(
      `Os conceitos já praticados apresentam bom domínio; sugere-se avançar no Modo de Treino Focado para "${nextTopic.shortTitle}" (${nextTopic.biomeLabel}) para cobrir os tópicos restantes.`
    );
  } else if (proficientConcepts.length > 0) {
    const nextToMaster = [...proficientConcepts].sort(
      (a, b) => (a.accuracyPct ?? 0) - (b.accuracyPct ?? 0)
    )[0];
    recommendations.push(
      `Desempenho consistente em todos os 7 conceitos; uma série curta de Treino Focado em "${nextToMaster.shortTitle}" ajudará a alcançar o nível Mestre (≥ 90%).`
    );
  } else {
    recommendations.push(
      'Excelente domínio global: todos os 7 conceitos atingiram o nível Mestre (≥ 90% de precisão com prática consolidada).'
    );
  }

  const patterns = detectMistakePatterns(attentionPoints, allMistakes);
  if (patterns.length > 0) {
    recommendations.push(patterns[0].message);
  }

  if (recommendations.length < 3) {
    const timed = concepts.filter((c) => c.avgTimeSeconds !== null && c.attempts > 0);
    const slowest = [...timed].sort(
      (a, b) => (b.avgTimeSeconds ?? 0) - (a.avgTimeSeconds ?? 0)
    )[0];
    if (slowest && (slowest.avgTimeSeconds ?? 0) >= 8.5) {
      recommendations.push(
        `Para ganhar fluência mental, pratique rondas de 5 exercícios em "${slowest.shortTitle}" procurando reduzir o tempo médio atual de ${slowest.avgTimeSeconds?.toFixed(1)}s.`
      );
    } else if (notStartedConcepts.length > 0 && developingConcepts.length > 0) {
      recommendations.push(
        `Após estabilizar a precisão em "${developingConcepts[0].shortTitle}", explore "${notStartedConcepts[0].shortTitle}" para manter uma evolução equilibrada pela ilha.`
      );
    }
  }

  return recommendations.slice(0, 3);
}

/**
 * Constrói o relatório pedagógico estruturado a partir dos dados de um perfil.
 */
export function generatePedagogicalReport(
  input: BuildPedagogicalReportInput
): PedagogicalReport {
  const generatedAt = input.generatedAt ?? new Date();
  const conceptRows: ConceptReportRow[] = CONCEPT_CATEGORY_SPECS.map((spec) => {
    const stat = input.conceptStats[spec.id] ?? {
      attempts: 0,
      correct: 0,
      avgTimeMs: 0,
      lastMistakes: [],
    };
    const attempts = Math.max(0, Math.floor(stat.attempts));
    const correct = Math.max(0, Math.min(attempts, Math.floor(stat.correct)));
    const accuracyPct = attempts > 0 ? Math.round((correct / attempts) * 100) : null;
    const avgTimeSeconds =
      attempts > 0 && stat.avgTimeMs > 0 ? Number((stat.avgTimeMs / 1000).toFixed(1)) : null;
    const masteryLevel = classifyConceptMastery(attempts, accuracyPct);

    return {
      conceptId: spec.id,
      title: spec.title,
      shortTitle: spec.shortTitle,
      biomeLabel: spec.biomeLabel,
      accentColor: spec.accentColor,
      attempts,
      correct,
      accuracyPct,
      avgTimeSeconds,
      masteryLevel,
      masteryMeta: MASTERY_LEVEL_META[masteryLevel],
      mistakesCount: stat.lastMistakes.length,
      lastMistakes: [...stat.lastMistakes],
    };
  });

  let totalAttempts = 0;
  let totalCorrect = 0;
  let weightedTimeSumMs = 0;
  let timedAttempts = 0;

  let masteredCount = 0;
  let proficientCount = 0;
  let developingCount = 0;
  let notStartedCount = 0;

  for (const row of conceptRows) {
    totalAttempts += row.attempts;
    totalCorrect += row.correct;
    const rawStat = input.conceptStats[row.conceptId];
    if (row.attempts > 0 && rawStat && rawStat.avgTimeMs > 0) {
      weightedTimeSumMs += rawStat.avgTimeMs * row.attempts;
      timedAttempts += row.attempts;
    }

    if (row.masteryLevel === 'MESTRE') masteredCount += 1;
    else if (row.masteryLevel === 'PROFICIENTE') proficientCount += 1;
    else if (row.masteryLevel === 'EM_DESENVOLVIMENTO') developingCount += 1;
    else notStartedCount += 1;
  }

  const overallAccuracyPct =
    totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : null;
  const overallAvgTimeSeconds =
    timedAttempts > 0 ? Number((weightedTimeSumMs / timedAttempts / 1000).toFixed(1)) : null;

  const attentionCandidates: AttentionPointItem[] = [];
  for (const row of conceptRows) {
    for (const m of row.lastMistakes) {
      attentionCandidates.push({
        id: m.id,
        conceptId: row.conceptId,
        conceptShortTitle: row.shortTitle,
        biomeLabel: m.biomeLabel || row.biomeLabel,
        challengeTitle: m.challengeTitle || row.shortTitle,
        question: m.question,
        chosenAnswer: m.chosenAnswer,
        correctAnswer: m.correctAnswer,
        explanation: m.explanation,
        timestamp: m.timestamp,
        formattedTime: formatMistakeTime(m.timestamp),
      });
    }
  }
  attentionCandidates.sort((a, b) => b.timestamp - a.timestamp);
  const attentionPoints = attentionCandidates.slice(0, 5);

  const recommendations = generateStudyRecommendations(conceptRows, attentionPoints);

  const achievementsUnlocked = ACHIEVEMENTS_CATALOG.filter((a) =>
    Boolean(input.unlockedAchievements[a.id])
  ).length;

  return {
    slotId: input.slotId,
    slotLabel: input.slotLabel ?? SLOT_LABELS[input.slotId],
    playerName: input.playerName.trim() || DEFAULT_SLOT_NAMES[input.slotId],
    selectedTeam: input.selectedTeam,
    selectedTeamLabel: input.selectedTeam
      ? TEAM_LABELS[input.selectedTeam]
      : 'Equipa por escolher',
    generatedAtIso: generatedAt.toISOString(),
    generatedAtFormatted: formatPortugueseDateTime(generatedAt),
    lastUpdatedIso: input.updatedAt ?? null,
    lastUpdatedFormatted: formatPortugueseDateTime(input.updatedAt),
    scrollsUnlocked: input.scrolls.length,
    scrollsTotal: CHAMPION_SCROLLS.length,
    missionsCompleted: input.trophies.length,
    missionsTotal: ISLAND_VILLAGERS.length,
    achievementsUnlocked,
    achievementsTotal: ACHIEVEMENTS_CATALOG.length,
    totalAttempts,
    totalCorrect,
    overallAccuracyPct,
    overallAvgTimeSeconds,
    masteredCount,
    proficientCount,
    developingCount,
    notStartedCount,
    concepts: conceptRows,
    recommendations,
    attentionPoints,
  };
}

export interface ActiveSlotLiveOverride {
  slotId: ProfileSlotId;
  playerName?: string;
  gameState: GameState;
  session?: PersistedAdventureSession;
  updatedAt?: string | null;
}

/**
 * Gera relatórios pedagógicos para todos os 3 slots locais, mantendo os dados vivos
 * do perfil ativo atualizados mesmo antes do próximo ciclo de auto-save.
 */
export function generateAllLocalSlotReports(
  activeOverride?: ActiveSlotLiveOverride
): PedagogicalReport[] {
  const store = loadOrInitializeProfileStore();
  const now = new Date();

  return PROFILE_SLOT_IDS.map((slotId) => {
    const record = store.slots[slotId];
    if (activeOverride && activeOverride.slotId === slotId) {
      return generatePedagogicalReport({
        slotId,
        playerName: activeOverride.playerName ?? record?.playerName ?? DEFAULT_SLOT_NAMES[slotId],
        selectedTeam: activeOverride.gameState.selectedTeam,
        scrolls: activeOverride.gameState.scrolls,
        trophies: activeOverride.gameState.trophies,
        unlockedAchievements: activeOverride.gameState.unlockedAchievements,
        conceptStats: activeOverride.gameState.conceptStats,
        updatedAt: activeOverride.updatedAt ?? record?.updatedAt ?? now.toISOString(),
        generatedAt: now,
      });
    }

    const hydrated = hydrateSavePayload(record?.payload);
    return generatePedagogicalReport({
      slotId,
      playerName: record?.playerName ?? DEFAULT_SLOT_NAMES[slotId],
      selectedTeam: hydrated.gameState.selectedTeam,
      scrolls: hydrated.gameState.scrolls,
      trophies: hydrated.gameState.trophies,
      unlockedAchievements: hydrated.gameState.unlockedAchievements,
      conceptStats: hydrated.gameState.conceptStats,
      updatedAt: hydrated.updatedAt ?? record?.updatedAt ?? null,
      generatedAt: now,
    });
  });
}

/**
 * Sanitiza um valor de célula CSV:
 * - Normaliza quebras de linha (\r\n, \r, \n) para espaço simples;
 * - Neutraliza injeção de fórmulas em Excel/Sheets (=, +, -, @, \t) com apóstrofo inicial;
 * - Escapa aspas duplas (" -> "") e envolve em aspas quando necessário.
 */
export function sanitizeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  let text = String(value).replace(/[\r\n]+/g, ' ');

  if (/^\s*[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }

  const escaped = text.replace(/"/g, '""');
  if (
    escaped.includes(',') ||
    escaped.includes('"') ||
    escaped.includes(';') ||
    text.startsWith("'") ||
    /^\s|\s$/.test(text)
  ) {
    return `"${escaped}"`;
  }
  return escaped;
}

const CSV_HEADERS = [
  'Slot',
  'Perfil',
  'Equipa',
  'Data de Emissão',
  'Pergaminhos',
  'Missões',
  'Medalhas',
  'Precisão Geral (%)',
  'Tempo Médio Geral (s)',
  'Conceito',
  'Bioma',
  'Tentativas',
  'Acertos',
  'Precisão Conceito (%)',
  'Tempo Médio Conceito (s)',
  'Nível de Domínio',
  'Recomendações de Estudo',
  'Pontos de Atenção (Últimos Erros)',
] as const;

/**
 * Serializa um ou vários relatórios pedagógicos em CSV UTF-8 com BOM (\uFEFF)
 * compatível com Microsoft Excel e Google Sheets.
 */
export function buildPedagogicalCsv(reports: readonly PedagogicalReport[]): string {
  const rows: string[] = [CSV_HEADERS.map((h) => sanitizeCsvCell(h)).join(',')];

  for (const report of reports) {
    const recommendationsJoined = report.recommendations.join(' | ');
    const attentionByConcept = new Map<ConceptCategoryId, string[]>();
    for (const item of report.attentionPoints) {
      const list = attentionByConcept.get(item.conceptId) ?? [];
      list.push(`${item.question} [Resp: ${item.chosenAnswer} | Gab: ${item.correctAnswer}]`);
      attentionByConcept.set(item.conceptId, list);
    }

    for (const concept of report.concepts) {
      const conceptMistakesSummary =
        (attentionByConcept.get(concept.conceptId) ?? []).join(' ; ') ||
        (concept.lastMistakes.length > 0
          ? concept.lastMistakes
              .slice(0, 2)
              .map((m) => `${m.question} [Resp: ${m.chosenAnswer} | Gab: ${m.correctAnswer}]`)
              .join(' ; ')
          : 'Sem erros registados');

      const row = [
        report.slotLabel,
        report.playerName,
        report.selectedTeamLabel,
        report.generatedAtFormatted,
        `${report.scrollsUnlocked}/${report.scrollsTotal}`,
        `${report.missionsCompleted}/${report.missionsTotal}`,
        `${report.achievementsUnlocked}/${report.achievementsTotal}`,
        report.overallAccuracyPct !== null ? `${report.overallAccuracyPct}%` : 'Sem dados',
        report.overallAvgTimeSeconds !== null
          ? `${report.overallAvgTimeSeconds.toFixed(1)}s`
          : '—',
        concept.title,
        concept.biomeLabel,
        concept.attempts,
        concept.correct,
        concept.accuracyPct !== null ? `${concept.accuracyPct}%` : 'Sem dados',
        concept.avgTimeSeconds !== null ? `${concept.avgTimeSeconds.toFixed(1)}s` : '—',
        concept.masteryMeta.label,
        recommendationsJoined,
        conceptMistakesSummary,
      ];

      rows.push(row.map((cell) => sanitizeCsvCell(cell)).join(','));
    }
  }

  return `\uFEFF${rows.join('\r\n')}`;
}

function buildCsvFilename(prefix: string): string {
  const safeSlug =
    prefix
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'perfil';
  const datePart = new Date().toISOString().slice(0, 10);
  return `gato-fracao-relatorio-${safeSlug}-${datePart}.csv`;
}

function triggerCsvDownload(csvContent: string, fileName: string): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportReportToCsv(report: PedagogicalReport): string {
  const csv = buildPedagogicalCsv([report]);
  triggerCsvDownload(csv, buildCsvFilename(report.playerName));
  return csv;
}

export function exportAllReportsToCsv(reports: readonly PedagogicalReport[]): string {
  const csv = buildPedagogicalCsv(reports);
  triggerCsvDownload(csv, buildCsvFilename('todos-os-perfis'));
  return csv;
}
