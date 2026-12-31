import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chooseTeams, selectSearchSeeds } from './planner.ts';

const row = (start, mean, target = 'A') => ({
  team: Array.from({ length: 5 }, (_, n) => String(start + n)), mean, target,
});

test('five disjoint teams beat one greedy pick, without mutating the input', () => {
  const rows = [row(0, 160), ...Array.from({ length: 5 }, (_, n) => row(5 * n, 100 - n))];
  rows[0].team = ['0', '5', '10', '15', '20'];
  const original = structuredClone(rows);
  const [plan] = chooseTeams(rows, 5);
  assert.equal(plan.mean, 490);
  assert.equal(new Set(plan.rows.flatMap(r => r.team)).size, 25);
  assert.deepEqual(original, rows);
  assert.deepEqual(chooseTeams(rows, 5, 1, 1), []); // A narrow beam can miss a solution.
});

test('targets never mix; equivalent teams keep the strongest original slot order', () => {
  const a = row(0, 40), b = row(5, 30), c = row(10, 1000, 'B');
  const alt = { ...a, team: [...a.team].reverse(), mean: 50, order: ['3', '2'] };
  const plans = chooseTeams([a, b, c, alt], 2);
  assert.equal(plans.length, 1);
  assert.deepEqual(plans[0].rows, [alt, b]);
  assert.equal(chooseTeams([a, { ...alt, mean: 40 }], 1)[0].rows[0], a);
});

test('IDs with separators and masks beyond 64 bits remain distinct', () => {
  const a = row(0, 3), b = row(0, 2);
  a.team = ['a,b','c','d','e','f'];
  b.team = ['a','b,c','d','e','f'];
  assert.equal(chooseTeams([a,b], 1).length, 2);
  const many = Array.from({ length: 20 }, (_, i) => row(i * 5, 1));
  assert.equal(chooseTeams(many, 2, 200).length, 190);
});

test('seed selection balances reuse, respects priority and resets state', () => {
  const a = row(0, 10), b = row(1, 9), c = row(10, 5);
  const items = [a, b, c];
  const score = x => x.mean;
  assert.deepEqual(selectSearchSeeds(items, score, 2, new Set(), 0), [a, c]);
  assert.deepEqual(selectSearchSeeds(items, score, 2, new Set([b]), 2), [b, c]);
  assert.deepEqual(selectSearchSeeds(items, score, 2, new Set(), 0), [a, c]);
});

test('alternate hit assumptions compete against the same four shared teams', () => {
  const shared = Array.from({length: 4}, (_, n) => row(5 * n, 100));
  const rows = [...shared, row(20, 90),
    {...row(21, 75), hits: 5}, {...row(21, 110), hits: 50}];
  const before = structuredClone(rows);
  for (const [hits, expected] of [[5, 490], [50, 510], [5, 490]]) {
    const pool = rows.filter(r => r.hits === hits || r.hits === undefined);
    const [plan] = chooseTeams(pool, 5);
    assert.equal(plan.mean, expected);
    assert.equal(new Set(plan.rows.flatMap(r => r.team)).size, 25);
    assert(plan.rows.every(r => r.hits === undefined || r.hits === hits));
    assert.equal(plan.rows.some(r => r.hits === hits), hits === 50);
  }
  assert.deepEqual(rows, before);
});

test('reject invalid teams, scores and budgets', () => {
  const bad = row(0, 1);
  bad.team[0] = bad.team[1];
  assert.throws(() => chooseTeams([bad], 1), TypeError);
  assert.throws(() => chooseTeams([row(0, NaN)], 1), RangeError);
  assert.throws(() => chooseTeams([row(0, 1)], 0), RangeError);
  assert.throws(() => chooseTeams([row(0, 1)], 1, 1, -1), RangeError);
  assert.throws(() => selectSearchSeeds([row(0, 3)], () => -1, 1, new Set(), 0), RangeError);
});

test('wide beam matches exhaustive enumeration on 100 small seeded cases', () => {
  let state = 17;
  const draw = n => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) % n);
  for (let trial = 0; trial < 100; trial++) {
    const rows = Array.from({ length: 12 }, () => row(draw(30), 1 + draw(100)));
    let best = 0;
    for (let i = 0; i < rows.length; i++)
      for (let j = 0; j < i; j++)
        for (let k = 0; k < j; k++) {
          const triple = [rows[i], rows[j], rows[k]];
          if (new Set(triple.flatMap(r => r.team)).size === 15)
            best = Math.max(best, triple.reduce((sum, r) => sum + r.mean, 0));
        }
    assert.equal(chooseTeams(rows, 3, 1, 1000)[0]?.mean ?? 0, best);
  }
});
