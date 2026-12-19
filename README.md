# NIKKE LAB Planner

**支持国服 NIKKE《胜利女神：新的希望》和国际服《胜利女神：妮姬》。**

[国服伤害计算](https://nikke-lab.com/#cn) · [国际服伤害计算](https://nikke-lab.com/#global) · [国服五队示例](./cn-five.mjs) · [更新记录](./CHANGELOG.md) · [English](#english)

给出每支五人队的评分，Planner 会从同一目标下选出 1～5 支角色不重复的队伍。可以先按服务器、已用角色、爆裂阶段和属性圈筛选，再比较不同站位和爆裂顺序的得分。

这个仓库收录 [NIKKE LAB](https://nikke-lab.com/) 的选队与组合算法。示例使用虚构数据，运行时不联网，不需要登录。完整角色库、伤害模拟器、游戏素材和网站后台均留在网站项目中。

## 本地运行

使用 Node.js 22.18+ 或 24+，无需安装依赖。

```sh
node cn-five.mjs
node five-teams.mjs
node --test planner.test.mjs raid.test.mjs
```

国服示例的第一队缺少风压角色。程序尝试用风压替补换下两名爆裂 III 角色中的一名，再分别比较先后手。示例最终得到 **5 队、25 名不同角色、合计 490 分**。分数仅用于演示。

## 国服怎么用

每个账号、服务器和战斗条件单独创建一个 Planner。传入该账号在本服可用的角色清单，国服 ID 使用 `cn-` 前缀，国际服 ID 不带这个前缀。请根据实际开放情况建立名单，给国际服 ID 加前缀不能验证角色已在国服实装。

```js
import { createRaidPlanner } from './planner.ts';

const roster = [
  { id: 'cn-a', burst: '1', element: 'iron' },
  { id: 'cn-b', burst: '2', element: 'electric' },
  { id: 'cn-c', burst: '3', element: 'fire' },
  { id: 'cn-d', burst: '3', element: 'water' },
  { id: 'cn-e', burst: '2', element: 'iron' },
  { id: 'cn-f', burst: '3', element: 'wind' },
];
const planner = createRaidPlanner({
  server: 'cn',
  roster,
  requiredElement: 'wind',
  used: new Set(),
});
const team = ['cn-a', 'cn-b', 'cn-c', 'cn-d', 'cn-e'];
console.log(planner.eligible(team)); // false
const variants = planner.variants(team, ['cn-c', 'cn-d']);
console.log(variants.length); // 4
const scores = [90, 95, 88, 92]; // 示例分数，实际使用时对每个候选重新评分
const rows = variants.map((v, i) => ({ ...v, target: 'demo-180s', mean: scores[i] }));
const [best] = planner.choose(rows, 1);
console.log(best.mean, best.rows[0].burstOrder); // 95, ['cn-d', 'cn-f']
```

| 参数或方法 | 用法 |
| --- | --- |
| `server` | 国服用 `cn`，国际服用 `global`。同一份名单不能混服。 |
| `requiredElement` | 每队至少带一名指定属性角色，可选 `fire`、`water`、`wind`、`electric`、`iron`。没有属性圈时省略。这里填破圈角色的属性。 |
| `used` | 可选。用角色 ID 集合排除该账号已经出刀的角色。更换账号或更新占用记录后重新创建 Planner。 |
| `eligible(team)` | 检查五人名单、已用角色、爆裂 I／II／III 覆盖和属性要求。全阶段用 `A`。 |
| `variants(team, order?)` | 生成一名或两名爆裂 III 角色的开大顺序。缺属性时只尝试同阶段单人替换，保留站位并同步替换顺序中的 ID。 |
| `choose(rows, count, limit?, width?)` | 过滤不合格的已评分阵容，再组合队伍。保留胜出行的原始站位、顺序及附加信息。 |

**评分边界**　每次换人或换顺序后都要重新评分。只把同一账号、同一目标、相同时长和可比模拟条件的分数放在一起。爆裂阶段齐全并不保证实际充能、冷却或末轮时长达标。有限搜索宽度也无法保证全局最优。

## English

NIKKE LAB Planner supports **both the Chinese mainland (CN) and Global servers**. Supply one account's eligible roster and scores. The module runs offline without dependencies on Node.js 22.18+ or 24+.

Use `createRaidPlanner({ server, roster, requiredElement?, used? })` to isolate a CN or Global roster. Use `cn-` IDs for CN and unprefixed IDs for Global. Each member provides an ID, an element and burst stage `'1'`, `'2'`, `'3'` or `'A'`. The caller determines release eligibility.

- `eligible(team)` checks availability, stage coverage and the required attacking element.
- `variants(team, order?)` produces unscored Burst III orders. If a team lacks the required element, it tries one substitution at a time with the same burst role. Score each variant independently.
- `choose(rows, count, limit?, width?)` filters and packs scored teams. Use one account per planner. Charge, cooldowns and damage are evaluated outside the module.

Run `node cn-five.mjs` for a complete CN example. In `node five-teams.mjs`, taking the highest individual score blocks every complete five-team plan. Both examples use synthetic inputs.

### Low-level API

```ts
import { chooseTeams } from './planner.ts';

const rows = [
  { team: ['A','B','C','D','E'], target: 'boss-180s', mean: 90 },
  { team: ['F','G','H','I','J'], target: 'boss-180s', mean: 80 }
];
const [plan] = chooseTeams(rows, 2);
console.log(plan?.mean); // 170
```

- `chooseTeams(rows, count, limit = 2, width = 700)` returns up to
  `limit` complete plans, sorted by total score. Each row needs five distinct
  string IDs, a nonempty target ID and a finite positive mean. Use different
  target IDs for different encounter conditions. For regional and raid checks, use
  `createRaidPlanner(rules).choose` instead.
- Teams with identical rosters within one target compete for a single slot.
  The highest score wins and ties keep input order. Returned rows preserve
  the winning lineup order and any metadata.
- `selectSearchSeeds(rows, score, limit, prioritySet, priorityCount)` selects
  candidates before an expensive simulation. Use a finite nonnegative score.
  Each selection discounts other teams by their combined member reuse.
  Supply a set of row objects to reserve early picks or use `new Set(), 0`.
  Unused reserved slots return to the general pool.
- Search uses arbitrary-width bit masks for membership and a bounded beam.
  A narrower beam reduces work but can miss the best plan or even every
  feasible plan. An empty result means the search found no complete plan.
  Raising the width can help. The tests compare against exhaustive enumeration
  on small cases.

## Contributing

For a reproducible issue, include synthetic lineups, the chosen team count,
beam width and expected score. Keep private account files out of public issues.

[MIT license](LICENSE)
