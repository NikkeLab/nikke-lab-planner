import { formatRushScore, personalRush, unionRushByMember } from './raid-rush.ts';

// Synthetic scores in units of 100 million. A retry can improve an existing record.
const personal = personalRush([
    { season: 33, code: 'water', raw: '80' },
    { season: 34, code: 'water', raw: '78' },
    { season: 34, code: 'water', raw: '85.00000001' },
    { season: 35, code: 'fire', raw: '90' },
    { season: 36, code: 'wind', raw: '95' },
    { season: 37, code: 'electric', raw: '100' },
    { season: 38, code: 'iron', raw: '110' }
]);
console.log('个人合计', formatRushScore(personal.total), '亿，水冷取第', personal.best.get('water').season, '期');

// 16 members score 1 to 16. Member 1 improves to 20. Boss B is scored separately.
const attempts = Array.from({ length: 16 }, (_, i) => ({
    boss: 'A', member: 'p' + (i + 1), raw: String(i + 1)
}));
attempts.push({ boss: 'A', member: 'p1', raw: '20' }, { boss: 'B', member: 'p2', raw: '999' });
const union = unionRushByMember('A', attempts);
console.log('联盟合计', formatRushScore(union.total), '亿，第 15 名', formatRushScore(union.cutoff), '亿');
