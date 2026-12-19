import { createRaidPlanner } from './planner.ts';

// 国服示例使用虚构角色和分数。这里假设每支队伍都需要一名风压角色。
const teams = Array.from({ length: 5 }, (_, i) =>
  ['1', '2', '3', '3', '2'].map((burst, slot) => ({
    id: 'cn-demo-' + (i + 1) + '-' + (slot + 1),
    burst,
    element: i > 0 && slot === 2 ? 'wind' : 'iron',
  }))
);
const reserve = { id: 'cn-demo-reserve', burst: '3', element: 'wind' };
const planner = createRaidPlanner({
  server: 'cn',
  roster: [...teams.flat(), reserve],
  requiredElement: 'wind',
});

// 第一队缺风压，可以用替补换下任意一名爆裂 III 角色。换人后分别评分。
const target = 'demo-180s';
const rows = teams.flatMap((members, index) => {
  const team = members.map(unit => unit.id);
  return planner.variants(team).map(({ team, burstOrder }) => {
    const mean = index === 0
      ? (burstOrder[0] === reserve.id ? 100 : 95)
      : 100 - index;
    return { team, burstOrder, target, mean };
  });
});
const [best] = planner.choose(rows, 5);
if (!best) throw new Error('未找到可用五队');
console.log('国服 NIKKE · 五队示例总分', best.mean);
best.rows.forEach((row, i) => {
  console.log('第' + (i + 1) + '队', row.team.join(' / '));
  console.log('爆裂 III 顺序', row.burstOrder.join(' → '), '得分', row.mean);
});
