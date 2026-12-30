import test from 'node:test';
import assert from 'node:assert/strict';
import { formatRushScore, parseRushScore, personalRush, unionRush, unionRushByMember } from './raid-rush.ts';

test('two spreadsheet columns merge retries by ID before ranking', () => {
    const rows = Array.from({ length: 16 }, (_, i) => 'p' + (i + 1) + '\t' + (i + 1));
    rows.push(' p1 \t20', 'p2\t1', 'p17\t');
    const total = unionRush(rows.join('\r\n'));
    assert.deepEqual(total, { count: 16, used: 15, total: 153e8, cutoff: 3e8, invalid: [] });
    assert.equal(unionRush('A\t0\rB\t1.00000001\rC\t1').total, 200000001);
});

test('mixed formats, missing IDs and extra columns report original line numbers', () => {
    const r = unionRush('a\t10\n\n5\n\t8\nc\t3\t4\nb\tbad');
    assert.equal(r.total, null);
    assert.equal(r.cutoff, null);
    assert.deepEqual(r.invalid, [3, 4, 5, 6]);
});

test('decimal scores preserve the last point and distinguish zero from missing', () => {
    for (const [raw, points, formatted] of [
        ['  ', null, '—'], ['0', 0, '0'], ['0001.2500', 125000000, '1.25'],
        ['0.00000001', 1, '0.00000001'], ['999999.99999999', 99999999999999, '999999.99999999']
    ]) {
        assert.equal(parseRushScore(raw), points);
        assert.equal(formatRushScore(points), formatted);
    }
    for (const raw of ['NaN', '-1', '1e2', '1,2', '1.2.3', '0.123456789', '1000000', '1.']) {
        assert.throws(() => parseRushScore(raw), RangeError);
    }
    for (const n of [-1, 1.5, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
        assert.throws(() => formatRushScore(n), RangeError);
    }
});

test('personal scores choose one season per boss code including retries and ties', () => {
    const rows = ['fire', 'water', 'wind', 'electric', 'iron'].map((code, i) =>
        ({ season: i + 1, code, raw: String(i + 1) }));
    const { best, total, invalid } = personalRush([
        ...rows, { season: 2, code: 'water', raw: '5.00000001' },
        { season: 6, code: 'water', raw: '5.00000001' }, { season: 7, code: 'iron', raw: '' }
    ]);
    assert.equal(best.size, 5);
    assert.equal(best.get('water').season, 2);
    assert.equal(formatRushScore(total), '18.00000001');
    assert.equal(invalid.size, 0);
});

test('personal invalid scores flag seasons, unknown codes fail and blank scores are skipped', () => {
    const good = { season: 8, code: 'iron', raw: '0' };
    assert.equal(personalRush([]).total, null);
    assert.equal(personalRush([good]).total, 0);
    const result = personalRush([good, { season: 9, code: 'wind', raw: 'typo' }]);
    assert.deepEqual([...result.invalid], [9]);
    assert.equal(result.total, null);
    assert.throws(() => personalRush([{ ...good, code: 'unknown' }]), RangeError);
});

test('union scores handle 32 members and equal scores at the cutoff', () => {
    const scores = Array.from({ length: 32 }, (_, i) => i + 1);
    assert.deepEqual(unionRush(scores.join('\n')), {
        total: 375e8, count: 32, used: 15, cutoff: 18e8, invalid: []
    });
    const tied = unionRush(Array(16).fill('999999.99999999').join('\n'));
    assert.equal(formatRushScore(tied.total), '14999999.99999985');
    assert.equal(tied.cutoff, 99999999999999);
});

test('union blanks, invalid line numbers and partial results', () => {
    assert.equal(unionRush('').total, null);
    assert.equal(unionRush('0').total, 0);
    assert.equal(unionRush('1.25\r\n\r\n2.25').total, 350000000);
    assert.equal(unionRush('1\n2').cutoff, null);
    const invalid = unionRush('1\r\n\r\nwrong\n-1');
    assert.deepEqual(invalid.invalid, [3, 4]);
    assert.equal(invalid.total, null);
    assert.equal(invalid.cutoff, null);
});

test('member retries are merged before ranking and separate bosses stay separate', () => {
    const rows = Object.freeze([
        { boss: 'A', member: 'm1', raw: '9' },
        { boss: 'A', member: 'm1', raw: '10' },
        { boss: 'B', member: 'm1', raw: '99' },
        { boss: 'A', member: 'm2', raw: '10' },
        { boss: 'A', member: 'm1', raw: '1' }
    ]);
    assert.deepEqual(unionRushByMember('A', rows), unionRush('10\n10'));
    assert.deepEqual(unionRushByMember('B', rows), unionRush('99'));
    assert.deepEqual(unionRushByMember('C', rows), unionRush(''));
    assert.throws(() => unionRushByMember('', rows), TypeError);
});

test('member input reports original line numbers and rejects missing member IDs', () => {
    const row = { boss: 'A', member: 'm1', raw: '10' };
    const result = unionRushByMember('A', [row, { ...row, boss: 'B' }, { ...row, raw: 'oops' }]);
    assert.deepEqual(result.invalid, [3]);
    assert.equal(result.total, null);
    assert.throws(() => unionRushByMember('A', [{ ...row, member: ' ' }]), TypeError);
});
