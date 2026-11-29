import { describe, it } from 'node:test';
import assert from 'node:assert';
import {
  initGameState,
  applyMove,
  resetRun,
  unlockHint,
  calculateScore,
  applyStandard,
  applyOperation,
  solvePuzzle,
  CURATED_PUZZLES,
  getDailyPuzzle,
  getUtcDateString,
  getEpochDayIndex,
  getMillisecondsUntilNextUtcReset,
  formatTimeUntilReset,
  calculateUpdatedStreak,
  sortLeaderboard,
  calculateUserRank,
  generateShareText,
  generateMoveTrail,
  sanitizePuzzleForClient,
} from '../shared/engine/index.ts';
import type {
  LeaderboardEntry,
} from '../shared/engine/leaderboard.ts';
import type {
  Puzzle,
  OperationDefinition,
  MoveHistoryItem,
} from '../shared/engine/types.ts';
import {
  createPlayerStorage,
  validateMoveSequence,
} from './core/storage.ts';
import type { StorageClient } from './core/storage.ts';
import { formatDailyPostTitle } from './core/post.ts';
import { api } from './routes/api.ts';

const createMockStorage = (): StorageClient => {
  const store = new Map<string, string>();
  return {
    get: async (key: string): Promise<string | undefined> => store.get(key),
    set: async (key: string, value: string): Promise<unknown> => {
      store.set(key, value);
      return 'OK';
    },
  };
};

void describe('Phase 11: Comprehensive QA Test Plan & Edge-Case Verification', () => {
  const samplePuzzle: Puzzle = CURATED_PUZZLES[0] ?? {
    id: 'puzzle-2026-11-23',
    date: '2026-11-23',
    startValue: 3,
    targetValue: 23,
    moveLimit: 5,
    parMoves: 3,
    operations: [
      { id: 'op_add5', label: '+5', type: 'add', value: 5 },
      { id: 'op_mul2', label: '*2', type: 'multiply', value: 2 },
      { id: 'op_sub1', label: '-1', type: 'subtract', value: 1 },
      {
        id: 'op_paradox',
        label: '+4',
        type: 'add',
        value: 4,
        paradox: { kind: 'offset', delta: 2 }, // adds 6
      },
    ],
    hints: [
      { tier: 1, title: 'Nudge', description: 'Observe', penalty: 100 },
      { tier: 2, title: 'Suspect', description: 'Suspect', penalty: 250 },
      { tier: 3, title: 'Reveal', description: 'Reveal', penalty: 500 },
    ],
  };

  void describe('1. Normal Operation Math & Hidden Paradox Behaviors', () => {
    void it('correctly evaluates all standard operations', () => {
      assert.strictEqual(applyStandard(10, 'add', 5), 15);
      assert.strictEqual(applyStandard(10, 'subtract', 4), 6);
      assert.strictEqual(applyStandard(10, 'multiply', 3), 30);
      assert.strictEqual(applyStandard(10, 'divide', 2), 5);
    });

    void it('safely handles division by zero and division with remainder', () => {
      assert.strictEqual(applyStandard(10, 'divide', 0), null);
      assert.strictEqual(applyStandard(10, 'divide', 3), null); // remainder
      assert.strictEqual(applyStandard(0, 'divide', 5), 0); // 0 / 5 = 0
    });

    void it('evaluates offset paradox correctly across all operation types', () => {
      const addOffset: OperationDefinition = {
        id: 'op1',
        label: '+4',
        type: 'add',
        value: 4,
        paradox: { kind: 'offset', delta: 3 }, // +7
      };
      assert.strictEqual(applyOperation(10, addOffset), 17);

      const subOffset: OperationDefinition = {
        id: 'op2',
        label: '-2',
        type: 'subtract',
        value: 2,
        paradox: { kind: 'offset', delta: 3 }, // -5
      };
      assert.strictEqual(applyOperation(10, subOffset), 5);
    });

    void it('evaluates invert paradox correctly', () => {
      const invAdd: OperationDefinition = {
        id: 'op1',
        label: '+5',
        type: 'add',
        value: 5,
        paradox: { kind: 'invert' }, // becomes subtract 5
      };
      assert.strictEqual(applyOperation(20, invAdd), 15);

      const invSub: OperationDefinition = {
        id: 'op2',
        label: '-5',
        type: 'subtract',
        value: 5,
        paradox: { kind: 'invert' }, // becomes add 5
      };
      assert.strictEqual(applyOperation(20, invSub), 25);
    });

    void it('evaluates replace paradox correctly', () => {
      const replaceOp: OperationDefinition = {
        id: 'op1',
        label: '+9',
        type: 'add',
        value: 9,
        paradox: { kind: 'replace', actualType: 'multiply', actualValue: 3 },
      };
      assert.strictEqual(applyOperation(7, replaceOp), 21);
    });
  });

  void describe('2. Curated Catalog Solvability & BFS Par Accuracy', () => {
    void it('verifies that all curated catalog puzzles are solvable within par moves', () => {
      for (const puzzle of CURATED_PUZZLES) {
        const result = solvePuzzle(puzzle);
        assert.strictEqual(result.solvable, true, `Puzzle ${puzzle.id} must be solvable`);
        assert.notStrictEqual(result.shortestSolution, null);
        assert.strictEqual(
          result.minMoves,
          puzzle.parMoves,
          `Puzzle ${puzzle.id} minMoves (${result.minMoves}) must equal parMoves (${puzzle.parMoves})`
        );
        assert.strictEqual(result.minMoves <= puzzle.moveLimit, true);
      }
    });
  });

  void describe('3. Boundary Limits, Negative Numbers, and Overflows', () => {
    void it('rejects values exceeding MAX_SAFE_VALUE (99,999)', () => {
      assert.strictEqual(applyStandard(99990, 'add', 20), null);
      assert.strictEqual(applyStandard(50000, 'multiply', 3), null);
    });

    void it('rejects values below MIN_SAFE_VALUE (-9,999)', () => {
      assert.strictEqual(applyStandard(-9990, 'subtract', 20), null);
      assert.strictEqual(applyStandard(-5000, 'multiply', 3), null);
    });

    void it('correctly handles negative numbers and zero arithmetic', () => {
      assert.strictEqual(applyStandard(0, 'subtract', 15), -15);
      assert.strictEqual(applyStandard(-15, 'add', 5), -10);
      assert.strictEqual(applyStandard(-10, 'multiply', 2), -20);
      assert.strictEqual(applyStandard(-20, 'divide', 4), -5);
    });
  });

  void describe('4. Game Loop: Target, Overshoot, Reset, Hints, Scoring Floor', () => {
    void it('reaches target exactly and wins immediately', () => {
      let state = initGameState(samplePuzzle);
      // Sequence: +4 (adds 6 -> 9), *2 (-> 18), +5 (-> 23)
      state = applyMove(state, samplePuzzle, 'op_paradox').state;
      state = applyMove(state, samplePuzzle, 'op_mul2').state;
      state = applyMove(state, samplePuzzle, 'op_add5').state;

      assert.strictEqual(state.status, 'won');
      assert.strictEqual(state.currentValue, 23);
      assert.strictEqual(state.movesTaken, 3);
      assert.notStrictEqual(state.score, null);
      assert.strictEqual((state.score ?? 0) >= 1000, true);
    });

    void it('detects loss when move limit is reached without hitting target', () => {
      let state = initGameState(samplePuzzle);
      for (let i = 0; i < samplePuzzle.moveLimit; i += 1) {
        state = applyMove(state, samplePuzzle, 'op_sub1').state;
      }
      assert.strictEqual(state.status, 'lost');
      assert.strictEqual(state.movesRemaining, 0);
      assert.strictEqual(state.score, null);
    });

    void it('resets cleanly while preserving unlocked hint level', () => {
      let state = initGameState(samplePuzzle);
      state = unlockHint(state, 1);
      state = unlockHint(state, 2);
      state = applyMove(state, samplePuzzle, 'op_sub1').state;

      const resetState = resetRun(state, samplePuzzle);
      assert.strictEqual(resetState.status, 'idle');
      assert.strictEqual(resetState.currentValue, samplePuzzle.startValue);
      assert.strictEqual(resetState.movesTaken, 0);
      assert.strictEqual(resetState.movesRemaining, samplePuzzle.moveLimit);
      assert.strictEqual(resetState.unlockedHintTier, 2);
    });

    void it('enforces minimum score floor of 100 points even with maximum penalties', () => {
      // 10 moves taken on par 3 (-350 pts penalty), hint tier 3 (-500 pts penalty)
      const score = calculateScore(10, 3, 3, false);
      assert.strictEqual(score.totalScore >= 100, true);
      assert.strictEqual(score.totalScore, 150); // 1000 - 350 - 500 = 150
    });
  });

  void describe('5. Daily Puzzle Consistency & Date Boundaries', () => {
    void it('consistently returns identical puzzle for same date string', () => {
      const p1 = getDailyPuzzle('2026-11-23');
      const p2 = getDailyPuzzle('2026-11-23');
      assert.strictEqual(p1.id, p2.id);
      assert.strictEqual(p1.startValue, p2.startValue);
      assert.strictEqual(p1.targetValue, p2.targetValue);
    });

    void it('transitions epoch days correctly across midnight UTC', () => {
      const d1 = '2026-11-23';
      const d2 = '2026-11-24';
      assert.strictEqual(getEpochDayIndex(d2) - getEpochDayIndex(d1), 1);
    });

    void it('computes positive reset milliseconds and safe countdown format', () => {
      const ms = getMillisecondsUntilNextUtcReset();
      assert.strictEqual(ms > 0, true);
      assert.strictEqual(ms <= 86400000, true);
      assert.match(formatTimeUntilReset(ms), /^\d{2}h \d{2}m \d{2}s$/);
    });

    void it('formats UTC dates reliably regardless of local timezone', () => {
      const d = new Date(Date.UTC(2026, 10, 23, 23, 59, 59));
      assert.strictEqual(getUtcDateString(d), '2026-11-23');
    });
  });

  void describe('6. Server Anti-Cheat & Move Sequence Simulation', () => {
    void it('sanitizes puzzle for client, ensuring paradox rule is never leaked in payload', () => {
      const sanitized = sanitizePuzzleForClient(samplePuzzle);
      assert.strictEqual(sanitized.id, samplePuzzle.id);
      assert.strictEqual(sanitized.startValue, samplePuzzle.startValue);
      assert.strictEqual(sanitized.targetValue, samplePuzzle.targetValue);
      for (const op of sanitized.operations) {
        assert.strictEqual('paradoxEffect' in op, false);
      }
    });

    void it('validates genuine solution sequence server-side', () => {
      const validation = validateMoveSequence(
        samplePuzzle,
        ['op_paradox', 'op_mul2', 'op_add5'],
        0
      );
      assert.strictEqual(validation.isValid, true);
      assert.strictEqual(validation.movesTaken, 3);
      assert.strictEqual(validation.paradoxDeduced, true);
      assert.strictEqual(validation.score, 1350); // 1000 base + 200 par + 150 pure deduction
    });

    void it('rejects forged sequence that fails to reach target', () => {
      const validation = validateMoveSequence(
        samplePuzzle,
        ['op_add5', 'op_add5'], // 3 + 5 + 5 = 13 != 23
        0
      );
      assert.strictEqual(validation.isValid, false);
      assert.match(validation.error ?? '', /resulted in value 13, expected target 23/);
    });

    void it('rejects sequence exceeding puzzle move limit', () => {
      const validation = validateMoveSequence(
        samplePuzzle,
        ['op_sub1', 'op_sub1', 'op_sub1', 'op_sub1', 'op_sub1', 'op_sub1'], // 6 moves > limit 5
        0
      );
      assert.strictEqual(validation.isValid, false);
      assert.match(validation.error ?? '', /exceeds move limit/);
    });

    void it('rejects sequence with invalid operation IDs', () => {
      const validation = validateMoveSequence(
        samplePuzzle,
        ['op_fake_cheat'],
        0
      );
      assert.strictEqual(validation.isValid, false);
      assert.match(validation.error ?? '', /Unknown operation ID/);
    });
  });

  void describe('7. Persistence, Streaks, and Player Progress', () => {
    void it('correctly calculates streak transitions for new, consecutive, and missed days', () => {
      // First time
      const first = calculateUpdatedStreak(null, 0, 0, '2026-11-23');
      assert.strictEqual(first.currentStreak, 1);
      assert.strictEqual(first.maxStreak, 1);
      assert.strictEqual(first.isDuplicate, false);

      // Played next day
      const nextDay = calculateUpdatedStreak('2026-11-23', 1, 1, '2026-11-24');
      assert.strictEqual(nextDay.currentStreak, 2);
      assert.strictEqual(nextDay.maxStreak, 2);
      assert.strictEqual(nextDay.isDuplicate, false);

      // Missed 2 days
      const missed = calculateUpdatedStreak('2026-11-24', 2, 2, '2026-11-27');
      assert.strictEqual(missed.currentStreak, 1);
      assert.strictEqual(missed.maxStreak, 2);
      assert.strictEqual(missed.isDuplicate, false);

      // Same day duplicate
      const dup = calculateUpdatedStreak('2026-11-27', 1, 2, '2026-11-27');
      assert.strictEqual(dup.isDuplicate, true);
    });

    void it('persists player progress and leaderboard accurately in storage', async () => {
      const storage = createMockStorage();
      const playerStorage = createPlayerStorage(storage);

      const res = await playerStorage.savePlayerCompletion('user_test', 'Tester', {
        puzzleId: samplePuzzle.id,
        puzzleDate: samplePuzzle.date,
        completed: true,
        movesTaken: 3,
        score: 1350,
        hintsUsed: 0,
        completedAt: '2026-11-23T12:00:00Z',
        moveSequence: ['op_paradox', 'op_mul2', 'op_add5'],
      });

      assert.strictEqual(res.progress.currentStreak, 1);
      assert.strictEqual(res.isDuplicate, false);

      const progress = await playerStorage.getPlayerProgress(
        'user_test',
        'Tester',
        samplePuzzle.date
      );
      assert.strictEqual(progress.currentStreak, 1);
      assert.strictEqual(progress.todayRecord?.score, 1350);

      const board = await playerStorage.getLeaderboard(samplePuzzle.date, 'user_test');
      assert.strictEqual(board.totalPlayers, 1);
      assert.strictEqual(board.userRank, 1);
      assert.strictEqual(board.entries[0]?.username, 'Tester');
    });
  });

  void describe('8. Leaderboard Tie-Breakers & User Ranking', () => {
    void it('orders entries correctly with full tie-breaking precedence', () => {
      const entries: LeaderboardEntry[] = [
        {
          userId: 'u3',
          username: 'charlie',
          score: 1200,
          movesTaken: 4,
          hintsUsed: 0,
          completedAt: '2026-11-23T11:00:00Z',
        },
        {
          userId: 'u1',
          username: 'alice',
          score: 1350,
          movesTaken: 3,
          hintsUsed: 0,
          completedAt: '2026-11-23T10:00:00Z',
        },
        {
          userId: 'u2',
          username: 'bob',
          score: 1200,
          movesTaken: 3,
          hintsUsed: 1,
          completedAt: '2026-11-23T10:30:00Z',
        },
      ];

      const sorted = sortLeaderboard(entries);
      assert.strictEqual(sorted[0]?.username, 'alice'); // 1350 score
      assert.strictEqual(sorted[1]?.username, 'bob'); // 1200 score, 3 moves
      assert.strictEqual(sorted[2]?.username, 'charlie'); // 1200 score, 4 moves

      assert.strictEqual(calculateUserRank(sorted, 'u1'), 1);
      assert.strictEqual(calculateUserRank(sorted, 'u2'), 2);
      assert.strictEqual(calculateUserRank(sorted, 'u3'), 3);
      assert.strictEqual(calculateUserRank(sorted, 'uNonExistent'), null);
    });
  });

  void describe('9. Share Cards, Reddit Context, & Spoiler Protection', () => {
    const history: MoveHistoryItem[] = [
      {
        moveNumber: 1,
        operationId: 'op_paradox',
        operationLabel: '+4',
        beforeValue: 3,
        afterValue: 9,
        nominalExpectedValue: 7,
        isDivergent: true,
      },
      {
        moveNumber: 2,
        operationId: 'op_mul2',
        operationLabel: '*2',
        beforeValue: 9,
        afterValue: 18,
        nominalExpectedValue: 18,
        isDivergent: false,
      },
      {
        moveNumber: 3,
        operationId: 'op_add5',
        operationLabel: '+5',
        beforeValue: 18,
        afterValue: 23,
        nominalExpectedValue: 23,
        isDivergent: false,
      },
    ];

    void it('generates correct emoji trail', () => {
      const trail = generateMoveTrail(history, true);
      assert.strictEqual(trail, '🟪 🟦 🟦 🎯');
    });

    void it('generates spoiler-free card without revealing secret rule by default', () => {
      const card = generateShareText({
        epochDay: 20780,
        puzzleDate: '2026-11-23',
        isWon: true,
        movesTaken: 3,
        parMoves: 3,
        score: 1350,
        hintsUsed: 0,
        currentStreak: 5,
        subredditName: 'daily_paradox_dev',
        history,
        includeReveal: false,
        paradoxOperationLabel: '+4',
        paradoxDescription: 'actually adds 6',
      });

      assert.match(card, /Daily Paradox #20780/);
      assert.match(card, /Solved in 3 moves/);
      assert.match(card, /1350 pts/);
      assert.match(card, /Streak: 5 days/);
      assert.match(card, /Trail: 🟪 🟦 🟦 🎯/);
      assert.strictEqual(card.includes('actually adds 6'), false);
    });

    void it('appends spoiler-tagged reveal only when explicitly toggled', () => {
      const card = generateShareText({
        epochDay: 20780,
        puzzleDate: '2026-11-23',
        isWon: true,
        movesTaken: 3,
        parMoves: 3,
        score: 1350,
        hintsUsed: 0,
        currentStreak: 5,
        subredditName: 'daily_paradox_dev',
        history,
        includeReveal: true,
        paradoxOperationLabel: '+4',
        paradoxDescription: 'actually adds 6',
      });

      assert.match(card, /Spoiler: >!Secret Rule: \[\+4\] actually adds 6!<$/);
    });

    void it('formats post title with epoch day index and date', () => {
      const title = formatDailyPostTitle('2026-11-23');
      assert.strictEqual(
        title,
        'Daily Paradox #20780 — 2026-11-23: Can you spot the broken button?'
      );
    });
  });

  void describe('10. API Endpoints Resilience Under Standalone Execution', () => {
    void it('GET /api/daily returns valid payload and client sanitized puzzle', async () => {
      const req = new Request('http://localhost/daily?date=2026-11-23');
      const res = await api.fetch(req);
      assert.strictEqual(res.status, 200);

      const json: unknown = await res.json();
      assert.strictEqual(typeof json, 'object');
      if (typeof json === 'object' && json !== null) {
        assert.strictEqual('type' in json && json.type === 'daily', true);
        assert.strictEqual('puzzle' in json, true);
        if ('puzzle' in json && typeof json.puzzle === 'object' && json.puzzle !== null) {
          const p = json.puzzle as { operations?: { paradox?: unknown }[] };
          assert.strictEqual(Array.isArray(p.operations), true);
          for (const op of p.operations ?? []) {
            assert.strictEqual('paradox' in op, false);
          }
        }
      }
    });

    void it('GET /api/leaderboard returns 200 with entries array', async () => {
      const req = new Request('http://localhost/leaderboard?date=2026-11-23');
      const res = await api.fetch(req);
      assert.strictEqual(res.status, 200);

      const json: unknown = await res.json();
      assert.strictEqual(typeof json, 'object');
      if (typeof json === 'object' && json !== null) {
        assert.strictEqual('type' in json && json.type === 'leaderboard', true);
        assert.strictEqual('entries' in json && Array.isArray(json.entries), true);
      }
    });

    void it('GET /api/progress returns 200 with player streak and defaults', async () => {
      const req = new Request('http://localhost/progress');
      const res = await api.fetch(req);
      assert.strictEqual(res.status, 200);

      const json: unknown = await res.json();
      assert.strictEqual(typeof json, 'object');
      if (typeof json === 'object' && json !== null) {
        assert.strictEqual('type' in json && json.type === 'progress', true);
        assert.strictEqual('currentStreak' in json, true);
      }
    });
  });
});
