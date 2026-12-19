import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRaidPlanner, chooseTeams, selectSearchSeeds } from './planner.ts';

function lineup(tag, element = 'iron', prefix = 'cn-') {
  return ['1','2','3','3','2'].map((burst, i) => ({
    id: prefix + tag + i, burst, element: i === 2 ? element : 'iron',
  }));
}
const ids = roster => roster.map(c => c.id);
const a = lineup('a', 'wind'), b = lineup('b', 'wind');
const config = { server: 'cn', roster: [...a, ...b], requiredElement: 'wind' };
const score = (roster, mean, target = 'challenge') => ({ team: ids(roster), mean, target });

test('CN and Global never mix, including the same character on two servers', () => {
  const global = lineup('a', 'wind', '');
  const cn = createRaidPlanner(config);
  const other = createRaidPlanner({ server: 'global', roster: global, requiredElement: 'wind' });
  const rows = [score(global, 999), score(a, 80), score(b, 70)];
  assert.equal(cn.choose(rows, 2)[0].mean, 150);
  assert.equal(other.choose(rows, 1)[0].mean, 999);
  assert.deepEqual(other.choose(rows, 2), []);
  assert.deepEqual(cn.variants(ids(global)), []);
  assert.equal(cn.eligible([global[0].id, ...ids(a).slice(1)]), false);
  assert.throws(() => createRaidPlanner({ ...config, roster: global }), TypeError);
});

test('circle and stage checks run before packing, with no transfer of old scores', () => {
  const plain = lineup('p'), missing = lineup('m', 'wind').slice(1);
  missing.push({ id: 'cn-x', burst: '3', element: 'fire' });
  const planner = createRaidPlanner({ ...config, roster: [...a, ...plain, ...missing] });
  assert.equal(planner.eligible(ids(plain)), false);
  assert.equal(planner.eligible(ids(missing)), false);
  assert.deepEqual(planner.choose([score(plain, 999), score(missing, 500)], 1), []);
  const [p] = planner.choose([score(plain, 999), score(a, 75)], 1);
  assert.equal(p.mean, 75);
  assert.equal(createRaidPlanner({ server:'cn', roster:plain }).eligible(ids(plain)), true);
});

test('one-slot repairs preserve roles and remap both Burst III orders', () => {
  const plain = lineup('p');
  const extra = [
    { id: 'cn-W', burst: '3', element: 'wind' },
    { id: 'cn-X', burst: 'A', element: 'wind' },
  ];
  const p = createRaidPlanner({ ...config, roster: [...plain, ...extra] });
  const team = Object.freeze(ids(plain)), order = Object.freeze([team[3], team[2]]);
  const options = p.variants(team, order);
  assert.equal(options.length, 4);
  assert.deepEqual(options[0], { team: [team[0],team[1],'cn-W',team[3],team[4]], burstOrder: [team[3],'cn-W'] });
  assert.deepEqual(options[1].burstOrder, ['cn-W',team[3]]);
  for (const v of options) {
    assert(p.eligible(v.team));
    assert(!('mean' in v));
    assert(v.burstOrder.every(id => v.team.includes(id)));
    assert(!v.team.includes('cn-X'));
  }
  assert.throws(() => p.variants(team,[team[1]]), TypeError);
  assert.throws(() => p.variants(team,[team[2],team[2]]), TypeError);
});

test('used members, unknown IDs and a different target cannot fill the last team', () => {
  const used = new Set([a[0].id]);
  const p = createRaidPlanner({ ...config, used });
  used.clear();
  assert(!p.eligible(ids(a)));
  assert.deepEqual(p.variants(ids(a)), []);
  assert(!p.eligible(ids(lineup('unknown', 'wind'))));
  assert.deepEqual(p.choose([score(a,100),score(b,90)], 2), []);
  assert.deepEqual(createRaidPlanner(config).choose([score(a,100),score(b,90,'other')], 2), []);
});

test('flexible bursts, operation metadata, and the one-character order', () => {
  const roster = lineup('g','fire','');
  roster[0].burst = 'A';
  const p = createRaidPlanner({ server:'global', roster, requiredElement:'fire' });
  const team = ids(roster);
  assert.equal(p.variants(team,[team[2]]).length,1);
  const row = { ...score(roster, 120), pairing:'custom', burstOrder:[team[3],team[2]] };
  assert.equal(p.choose([row,score(roster,100)],1)[0].rows[0],row);
  assert.deepEqual(p.variants(team).map(v => v.burstOrder), [[team[0],team[2]],[team[2],team[0]]]);
});

test('reject invalid inputs and sparse five-slot arrays', () => {
  const sparse = ids(a);
  delete sparse[0];
  assert.throws(() => chooseTeams([{ team:sparse, target:'t', mean:1 }],1),TypeError);
  assert.throws(() => selectSearchSeeds([{team:sparse}],()=>1,1,new Set(),0),TypeError);
  assert.throws(() => createRaidPlanner({ ...config, server:'unknown' }),TypeError);
  assert.throws(() => createRaidPlanner({ ...config, requiredElement:'air' }),TypeError);
  assert.throws(() => createRaidPlanner({ ...config, roster:[...a,a[0]] }),TypeError);
  assert.throws(() => createRaidPlanner({ ...config, roster:[{...a[0],burst:'0'}] }),TypeError);
});
