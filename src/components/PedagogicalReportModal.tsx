/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  exportAllReportsToCsv,
  exportReportToCsv,
  MASTERY_LEVEL_META,
  PedagogicalReport,
} from '../pedagogicalReportGenerator';
import { Som } from '../sound';
import { useGameState } from '../useGameState';
import { FractionMathText } from './FractionMathText';
import { CloseCrossIcon } from './GameIcons';

export interface PedagogicalReportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/** Gráfico de barras horizontais vetorial em SVG com leitura acessível por conceito */
const ConceptAccuracySvgChart: React.FC<{ report: PedagogicalReport }> = ({ report }) => {
  const width = 720;
  const rowHeight = 32;
  const topPad = 24;
  const bottomPad = 24;
  const height = topPad + report.concepts.length * rowHeight + bottomPad;

  const labelX = 8;
  const barStartX = 228;
  const barMaxWidth = 326;
  const valueStartX = barStartX + barMaxWidth + 12;

  const ticks = [0, 25, 50, 75, 100];
  const target65X = barStartX + (barMaxWidth * 65) / 100;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full h-auto block"
      role="img"
      aria-label="Gráfico de barras horizontais de precisão por conceito de frações"
    >
      {/* Escala superior e linhas de grelha */}
      {ticks.map((tick) => {
        const x = barStartX + (barMaxWidth * tick) / 100;
        return (
          <g key={tick}>
            <line
              x1={x}
              y1={topPad - 4}
              x2={x}
              y2={height - bottomPad + 4}
              stroke="#e2e8f0"
              strokeWidth="1"
            />
            <text
              x={x}
              y={topPad - 9}
              textAnchor="middle"
              fontSize="10"
              fill="#64748b"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
            >
              {tick}%
            </text>
          </g>
        );
      })}

      {/* Linha de referência de 65% (patamar Proficiente) */}
      <line
        x1={target65X}
        y1={topPad - 4}
        x2={target65X}
        y2={height - bottomPad + 6}
        stroke="#0369a1"
        strokeWidth="1.2"
        strokeDasharray="3 3"
      />
      <text
        x={target65X}
        y={height - 6}
        textAnchor="middle"
        fontSize="9.5"
        fill="#0369a1"
        fontWeight="600"
        fontFamily="ui-sans-serif, system-ui, sans-serif"
      >
        Meta Proficiente (65%)
      </text>

      {/* Linhas por conceito */}
      {report.concepts.map((concept, idx) => {
        const y = topPad + idx * rowHeight;
        const barY = y + 7;
        const barH = 16;
        const pct = concept.accuracyPct ?? 0;
        const fillWidth =
          concept.accuracyPct !== null
            ? Math.max(concept.accuracyPct > 0 ? 4 : 0, (barMaxWidth * pct) / 100)
            : 0;

        return (
          <g key={concept.conceptId}>
            {idx > 0 && (
              <line
                x1={labelX}
                y1={y}
                x2={width - 8}
                y2={y}
                stroke="#f1f5f9"
                strokeWidth="1"
              />
            )}

            {/* Nome do conceito */}
            <text
              x={labelX}
              y={y + 19}
              fontSize="11.5"
              fontWeight="600"
              fill="#0f172a"
              fontFamily="ui-sans-serif, system-ui, sans-serif"
            >
              {concept.shortTitle}
            </text>

            {/* Fundo da barra */}
            <rect
              x={barStartX}
              y={barY}
              width={barMaxWidth}
              height={barH}
              rx="2"
              fill="#f1f5f9"
              stroke="#e2e8f0"
              strokeWidth="1"
            />

            {/* Barra de precisão */}
            {fillWidth > 0 && (
              <rect
                x={barStartX}
                y={barY}
                width={fillWidth}
                height={barH}
                rx="2"
                fill={concept.masteryMeta.barColor}
              />
            )}

            {/* Valor textual e nível de domínio (nunca apenas por cor) */}
            <text
              x={valueStartX}
              y={y + 19}
              fontSize="11"
              fontWeight="700"
              fill={concept.masteryMeta.textColor}
              fontFamily="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
            >
              {concept.accuracyPct !== null ? `${concept.accuracyPct}%` : '—'}
            </text>
            <text
              x={valueStartX + 42}
              y={y + 19}
              fontSize="10.5"
              fontWeight="600"
              fill={concept.masteryMeta.textColor}
              fontFamily="ui-sans-serif, system-ui, sans-serif"
            >
              {concept.masteryMeta.marker} {concept.masteryMeta.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
};

export const PedagogicalReportModal: React.FC<PedagogicalReportModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { generateActivePedagogicalReport, generateAllProfilesPedagogicalReports } =
    useGameState();

  const [exportStatus, setExportStatus] = useState<string | null>(null);

  const report = useMemo(() => {
    if (!isOpen) return null;
    return generateActivePedagogicalReport();
  }, [isOpen, generateActivePedagogicalReport]);

  useEffect(() => {
    if (!isOpen) {
      setExportStatus(null);
      return;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        Som.click();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown, { capture: true });
    return () => window.removeEventListener('keydown', handleKeyDown, { capture: true });
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!exportStatus) return;
    const timer = window.setTimeout(() => setExportStatus(null), 3200);
    return () => window.clearTimeout(timer);
  }, [exportStatus]);

  if (!isOpen || !report || typeof document === 'undefined') {
    return null;
  }

  const handlePrint = () => {
    Som.click();
    window.print();
  };

  const handleExportCurrentCsv = () => {
    Som.click();
    exportReportToCsv(report);
    setExportStatus(`CSV exportado para "${report.playerName}".`);
  };

  const handleExportAllSlotsCsv = () => {
    Som.click();
    const allReports = generateAllProfilesPedagogicalReports();
    exportAllReportsToCsv(allReports);
    setExportStatus('CSV exportado com todos os 3 slots locais.');
  };

  const modalNode = (
    <div id="pedagogical-report-modal-portal">
      <div
        className="pedagogical-report-backdrop fixed inset-0 z-[95] bg-slate-950/85 backdrop-blur-sm flex flex-col overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pedagogical-report-heading"
        onClick={(e) => {
          e.stopPropagation();
          if (e.target === e.currentTarget) {
            Som.click();
            onClose();
          }
        }}
      >
        {/* Barra de ações (oculta na impressão A4) */}
        <div className="pedagogical-report-no-print bg-slate-900 border-b border-slate-700 px-3 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="text-sm font-semibold text-white whitespace-nowrap">
              Pré-visualização A4 · Relatório Pedagógico
            </span>
            {exportStatus && (
              <span
                role="status"
                className="text-xs font-medium text-emerald-300 bg-emerald-950/80 border border-emerald-700 px-2.5 py-1 rounded"
              >
                {exportStatus}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="min-h-[44px] px-3.5 py-2 bg-sky-600 hover:bg-sky-500 text-white text-xs sm:text-sm font-semibold rounded border border-sky-400 cursor-pointer transition-colors whitespace-nowrap shrink-0"
            >
              Imprimir / Guardar PDF
            </button>
            <button
              type="button"
              onClick={handleExportCurrentCsv}
              className="min-h-[44px] px-3.5 py-2 bg-emerald-700 hover:bg-emerald-600 text-white text-xs sm:text-sm font-semibold rounded border border-emerald-500 cursor-pointer transition-colors whitespace-nowrap shrink-0"
            >
              Exportar Perfil Atual (.csv)
            </button>
            <button
              type="button"
              onClick={handleExportAllSlotsCsv}
              className="min-h-[44px] px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs sm:text-sm font-semibold rounded border border-slate-600 cursor-pointer transition-colors whitespace-nowrap shrink-0"
            >
              Exportar Todos os Slots Locais (.csv)
            </button>
            <button
              type="button"
              onClick={() => {
                Som.click();
                onClose();
              }}
              className="min-w-[44px] min-h-[44px] px-3 py-2 bg-slate-800 hover:bg-rose-800 text-slate-100 text-xs sm:text-sm font-semibold rounded border border-slate-600 flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0"
              aria-label="Fechar Relatório Pedagógico"
            >
              <CloseCrossIcon size={13} />
              <span className="hidden sm:inline">Fechar</span>
            </button>
          </div>
        </div>

        {/* Área rolável com folha A4 limpa */}
        <div
          className="flex-1 overflow-y-auto p-3 sm:p-6 md:p-8"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              Som.click();
              onClose();
            }
          }}
        >
          <article className="pedagogical-report-sheet mx-auto w-full max-w-[800px] bg-white text-slate-900 border border-slate-300 shadow-2xl p-6 sm:p-10 space-y-6 font-sans">
            {/* Cabeçalho do documento */}
            <header className="border-b-2 border-slate-900 pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Boletim Formativo de Matemática · Frações
                </p>
                <h1
                  id="pedagogical-report-heading"
                  className="text-2xl font-bold text-slate-950 tracking-tight mt-0.5"
                >
                  Relatório Pedagógico · Gato Fração
                </h1>
              </div>

              <div className="text-xs text-slate-600 sm:text-right space-y-0.5 tabular-nums font-mono">
                <div>
                  <span className="font-sans font-semibold text-slate-700">Emissão: </span>
                  {report.generatedAtFormatted}
                </div>
                <div>
                  <span className="font-sans font-semibold text-slate-700">Última gravação: </span>
                  {report.lastUpdatedFormatted}
                </div>
              </div>
            </header>

            {/* Identificação do perfil e indicadores globais */}
            <section className="pedagogical-report-avoid-break space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 text-sm border-b border-slate-200 pb-3">
                <div>
                  <span className="text-slate-500">Aluno / Perfil: </span>
                  <strong className="text-slate-950 font-semibold">{report.playerName}</strong>
                  <span className="text-slate-400 mx-2">·</span>
                  <span className="text-slate-600">{report.slotLabel}</span>
                </div>
                <div className="text-slate-700">
                  <span className="text-slate-500">Equipa: </span>
                  <span className="font-medium">{report.selectedTeamLabel}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 border border-slate-200 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 bg-slate-50">
                <div className="p-3">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    Pergaminhos
                  </div>
                  <div className="mt-1 text-xl font-bold text-slate-950 font-mono tabular-nums">
                    {report.scrollsUnlocked}/{report.scrollsTotal}
                  </div>
                </div>
                <div className="p-3">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    Missões Concluídas
                  </div>
                  <div className="mt-1 text-xl font-bold text-slate-950 font-mono tabular-nums">
                    {report.missionsCompleted}/{report.missionsTotal}
                  </div>
                </div>
                <div className="p-3">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    Medalhas
                  </div>
                  <div className="mt-1 text-xl font-bold text-slate-950 font-mono tabular-nums">
                    {report.achievementsUnlocked}/{report.achievementsTotal}
                  </div>
                </div>
                <div className="p-3">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    Precisão Geral
                  </div>
                  <div className="mt-1 text-xl font-bold text-slate-950 font-mono tabular-nums">
                    {report.overallAccuracyPct !== null
                      ? `${report.overallAccuracyPct}%`
                      : 'Sem dados'}
                  </div>
                  <div className="text-[11px] text-slate-600 font-mono tabular-nums mt-0.5">
                    {report.totalCorrect}/{report.totalAttempts} acertos
                    {report.overallAvgTimeSeconds !== null
                      ? ` · ${report.overallAvgTimeSeconds.toFixed(1)}s méd.`
                      : ''}
                  </div>
                </div>
              </div>
            </section>

            {/* Gráfico Vetorial SVG de Precisão por Conceito */}
            <section className="pedagogical-report-avoid-break space-y-2">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-base font-bold text-slate-950">
                  Desempenho por Conceito (Precisão %)
                </h2>
                <span className="text-xs text-slate-500 font-mono tabular-nums">
                  Mestre: {report.masteredCount}/7 · Proficiente: {report.proficientCount}/7
                </span>
              </div>
              <div className="border border-slate-200 p-3 bg-white">
                <ConceptAccuracySvgChart report={report} />
              </div>
            </section>

            {/* Tabela Estruturada dos 7 Conceitos */}
            <section className="pedagogical-report-avoid-break space-y-2">
              <h2 className="text-base font-bold text-slate-950">
                Matriz Detalhada por Categoria de Frações
              </h2>
              <div className="overflow-x-auto border border-slate-200">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="bg-slate-100 border-b border-slate-300 text-slate-700 text-[11px] uppercase tracking-wide">
                      <th className="py-2.5 px-3 font-semibold">Conceito & Bioma</th>
                      <th className="py-2.5 px-2.5 font-semibold text-right">Tentativas</th>
                      <th className="py-2.5 px-2.5 font-semibold text-right">Acertos</th>
                      <th className="py-2.5 px-2.5 font-semibold text-right">Precisão</th>
                      <th className="py-2.5 px-2.5 font-semibold text-right">Tempo Médio</th>
                      <th className="py-2.5 px-3 font-semibold">Nível de Domínio</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {report.concepts.map((row) => (
                      <tr key={row.conceptId} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-3 align-top">
                          <div className="font-semibold text-slate-900 leading-snug">
                            {row.title}
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5">{row.biomeLabel}</div>
                        </td>
                        <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-slate-800 align-top">
                          {row.attempts}
                        </td>
                        <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-slate-800 align-top">
                          {row.correct}
                        </td>
                        <td className="py-2.5 px-2.5 text-right font-mono tabular-nums font-semibold text-slate-950 align-top">
                          {row.accuracyPct !== null ? `${row.accuracyPct}%` : '—'}
                        </td>
                        <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-slate-700 align-top">
                          {row.avgTimeSeconds !== null ? `${row.avgTimeSeconds.toFixed(1)}s` : '—'}
                        </td>
                        <td className="py-2.5 px-3 align-top whitespace-nowrap">
                          <span
                            className="inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-semibold border rounded"
                            style={{
                              color: row.masteryMeta.textColor,
                              backgroundColor: row.masteryMeta.bgColor,
                              borderColor: row.masteryMeta.borderColor,
                            }}
                          >
                            <span aria-hidden="true">{row.masteryMeta.marker}</span>
                            <span>{row.masteryMeta.label}</span>
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Legenda objetiva dos critérios de classificação */}
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Critérios de domínio: {MASTERY_LEVEL_META.NAO_INICIADO.marker} Não Iniciado (0
                tentativas) · {MASTERY_LEVEL_META.EM_DESENVOLVIMENTO.marker} Em Desenvolvimento
                (&lt; 65% de precisão ou &lt; 4 tentativas) · {MASTERY_LEVEL_META.PROFICIENTE.marker}{' '}
                Proficiente (65% a 89%) · {MASTERY_LEVEL_META.MESTRE.marker} Mestre (≥ 90% com ≥ 5
                tentativas).
              </p>
            </section>

            {/* Recomendações Automáticas de Estudo */}
            <section className="pedagogical-report-avoid-break space-y-2">
              <h2 className="text-base font-bold text-slate-950">
                Recomendações Automáticas de Estudo
              </h2>
              <div className="border border-slate-200 bg-slate-50 p-4">
                <ol className="list-decimal pl-5 space-y-2 text-sm text-slate-800 leading-relaxed">
                  {report.recommendations.map((rec, index) => (
                    <li key={index}>{rec}</li>
                  ))}
                </ol>
              </div>
            </section>

            {/* Pontos de Atenção (Últimos 5 Erros Registados) */}
            <section className="space-y-2.5">
              <h2 className="text-base font-bold text-slate-950">
                Pontos de Atenção (Erros Recentes)
              </h2>
              {report.attentionPoints.length === 0 ? (
                <div className="border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
                  Nenhum erro recente registado neste perfil até ao momento.
                </div>
              ) : (
                <div className="border border-slate-200 divide-y divide-slate-200">
                  {report.attentionPoints.map((item) => (
                    <div
                      key={item.id}
                      className="pedagogical-report-avoid-break p-3.5 space-y-1.5 text-sm"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                        <span className="font-semibold text-slate-700">
                          {item.conceptShortTitle} · {item.biomeLabel}
                        </span>
                        <span className="font-mono tabular-nums">{item.formattedTime}</span>
                      </div>
                      <div className="font-medium text-slate-950 leading-snug">
                        <FractionMathText text={item.question} />
                      </div>
                      <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs pt-0.5">
                        <span className="text-rose-700 font-medium">
                          Resposta do aluno:{' '}
                          <span className="font-mono font-semibold">
                            <FractionMathText text={item.chosenAnswer} />
                          </span>
                        </span>
                        <span className="text-emerald-800 font-medium">
                          Gabarito:{' '}
                          <span className="font-mono font-semibold">
                            <FractionMathText text={item.correctAnswer} />
                          </span>
                        </span>
                      </div>
                      {item.explanation && (
                        <p className="text-xs text-slate-600 leading-relaxed pt-0.5">
                          {item.explanation}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Nota de privacidade local */}
            <footer className="border-t border-slate-200 pt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
              <span>
                Processamento 100% local neste dispositivo — nenhum dado do aluno é enviado para
                servidores externos.
              </span>
              <span className="font-mono">Gato Fração · Telemetria Pedagógica</span>
            </footer>
          </article>
        </div>
      </div>
    </div>
  );

  return createPortal(modalNode, document.body);
};
