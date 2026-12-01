import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COMBO_TIME_BONUS_SEC,
  DAILY_QUESTION_COUNT,
  computeQuestionPoints,
  createSeededRng,
  generateDailyTimeAttackSequence,
  generateNextTimeAttackQuestion,
  getComboMultiplier,
  getLocalDateKey,
  isTimeBonusCombo,
  summarizeTimeAttackRun,
} from './timeAttackEngine';
import {
  buildStoredPayloadFromParts,
  createEmptyGameState,
  createDefaultSession,
  hydrateSavePayload,
  validateImportedSaveJson,
  EXPORT_FORMAT_TAG,
} from './saveProfileManager';

test('getComboMultiplier scales cleanly at thresholds 3, 6, and 10', () => {
  assert.equal(getComboMultiplier(0), 1);
  assert.equal(getComboMultiplier(2), 1);
  assert.equal(getComboMultiplier(3), 1.5);
  assert.equal(getComboMultiplier(5), 1.5);
  assert.equal(getComboMultiplier(6), 2);
  assert.equal(getComboMultiplier(9), 2);
  assert.equal(getComboMultiplier(10), 3);
  assert.equal(getComboMultiplier(25), 3);
  assert.equal(computeQuestionPoints(100, 1), 100);
  assert.equal(computeQuestionPoints(100, 3), 150);
  assert.equal(computeQuestionPoints(100, 6), 200);
  assert.equal(computeQuestionPoints(100, 10), 300);
});

test('isTimeBonusCombo triggers on multiples of 5 only when combo > 0', () => {
  assert.equal(isTimeBonusCombo(0), false);
  assert.equal(isTimeBonusCombo(4), false);
  assert.equal(isTimeBonusCombo(5), true);
  assert.equal(isTimeBonusCombo(10), true);
  assert.equal(isTimeBonusCombo(11), false);
  assert.equal(COMBO_TIME_BONUS_SEC, 3);
});

test('generateNextTimeAttackQuestion gates add_sub_quantity until streak >= 5', () => {
  const rngEarly = createSeededRng('early-streak-test');
  for (let i = 0; i < 40; i++) {
    const q = generateNextTimeAttackQuestion({
      streak: i % 5,
      questionIndex: i,
      rng: rngEarly,
    });
    assert.notEqual(q.type, 'add_sub_quantity');
  }

  const rngAdvanced = createSeededRng('advanced-streak-test');
  let sawAdvanced = false;
  for (let i = 0; i < 30; i++) {
    const q = generateNextTimeAttackQuestion({
      streak: 5 + i,
      questionIndex: i,
      rng: rngAdvanced,
    });
    if (q.type === 'add_sub_quantity') {
      sawAdvanced = true;
      break;
    }
  }
  assert.equal(sawAdvanced, true);
});

test('generateNextTimeAttackQuestion avoids consecutive duplicate keys and produces valid unique options', () => {
  const rng = createSeededRng('no-repeat-stream');
  const recentKeys: string[] = [];
  let prevKey = '';

  for (let i = 0; i < 60; i++) {
    const q = generateNextTimeAttackQuestion({
      streak: i,
      questionIndex: i,
      recentKeys,
      rng,
    });
    assert.notEqual(q.dedupeKey, prevKey);
    assert.ok(q.correctIndex >= 0 && q.correctIndex < q.options.length);
    assert.equal(new Set(q.options).size, q.options.length);
    if (q.inputKind === 'COMPARE_3') {
      assert.deepEqual(q.options, ['<', '=', '>']);
    } else {
      assert.equal(q.options.length, 4);
    }
    prevKey = q.dedupeKey;
    recentKeys.push(q.dedupeKey);
    if (recentKeys.length > 5) recentKeys.shift();
  }
});

test('generateDailyTimeAttackSequence is deterministic for a date and yields 15 unique consecutive questions', () => {
  const seqA1 = generateDailyTimeAttackSequence('2026-11-30');
  const seqA2 = generateDailyTimeAttackSequence('2026-11-30');
  const seqB = generateDailyTimeAttackSequence('2026-12-01');

  assert.equal(seqA1.length, DAILY_QUESTION_COUNT);
  assert.deepEqual(seqA1, seqA2);
  assert.notDeepEqual(
    seqA1.map((q) => q.dedupeKey),
    seqB.map((q) => q.dedupeKey)
  );

  let prev = '';
  for (const q of seqA1) {
    assert.notEqual(q.dedupeKey, prev);
    prev = q.dedupeKey;
  }
  assert.ok(seqA1.some((q) => q.type === 'add_sub_quantity'));
  assert.match(getLocalDateKey(new Date(2026, 10, 30)), /^2026-11-30$/);
});

test('summarizeTimeAttackRun computes accuracy and per-category breakdown accurately', () => {
  const summary = summarizeTimeAttackRun({
    score: 1450,
    maxCombo: 6,
    elapsedMs: 42300,
    attempts: [
      { questionType: 'visual_id', isCorrect: true },
      { questionType: 'visual_id', isCorrect: true },
      { questionType: 'equivalence', isCorrect: false },
      { questionType: 'comparison', isCorrect: true },
    ],
  });

  assert.equal(summary.score, 1450);
  assert.equal(summary.totalHits, 3);
  assert.equal(summary.totalAnswered, 4);
  assert.equal(summary.accuracyPct, 75);
  assert.equal(summary.maxCombo, 6);
  assert.equal(summary.breakdown.find((b) => b.type === 'visual_id')?.accuracyPct, 100);
  assert.equal(summary.breakdown.find((b) => b.type === 'equivalence')?.accuracyPct, 0);
});

test('saveProfileManager hydrates, persists, and validates timeAttackStats in JSON backups', () => {
  const state = createEmptyGameState();
  state.timeAttackStats = {
    bestScore: 2450,
    bestCombo: 12,
    totalRuns: 5,
    dailyChallengeLastCompletedDate: '2026-11-30',
    dailyChallengeBestTimeMs: 31200,
  };
  const session = createDefaultSession();
  const payload = buildStoredPayloadFromParts(state, session, '2026-11-30T12:00:00.000Z');

  const hydrated = hydrateSavePayload(payload);
  assert.equal(hydrated.hasExistingSave, true);
  assert.deepEqual(hydrated.gameState.timeAttackStats, state.timeAttackStats);

  const exportedJson = JSON.stringify({
    format: EXPORT_FORMAT_TAG,
    version: 1,
    exportedAt: '2026-11-30T12:00:00.000Z',
    slotId: 'slot_1',
    playerName: 'Jogador Teste',
    payload,
  });

  const validated = validateImportedSaveJson(exportedJson);
  assert.equal(validated.ok, true);
  if (validated.ok) {
    assert.deepEqual(validated.payload.timeAttackStats, state.timeAttackStats);
  }

  // Retrocompatibilidade com saves sem timeAttackStats
  const legacyPayload = { ...payload } as Record<string, unknown>;
  delete legacyPayload.timeAttackStats;
  const hydratedLegacy = hydrateSavePayload(legacyPayload);
  assert.deepEqual(hydratedLegacy.gameState.timeAttackStats, {
    bestScore: 0,
    bestCombo: 0,
    totalRuns: 0,
    dailyChallengeLastCompletedDate: null,
    dailyChallengeBestTimeMs: null,
  });
});
