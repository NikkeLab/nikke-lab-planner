# NIKKE LAB Planner

**支持国服 NIKKE《胜利女神：新的希望》和国际服《胜利女神：妮姬》。**

[国服伤害计算](https://nikke-lab.com/#cn) · [国际服伤害计算](https://nikke-lab.com/#global) · [国服五队示例](./cn-five.mjs) · [突击狂潮示例](./rush-example.mjs) · [更新记录](./CHANGELOG.md) · [English](#english)

**v0.4.0 支持从表格粘贴突击狂潮成绩**。同一 Boss 下按成员 ID 合并重打记录，再计算前 15 名总分和第 15 名分数。原有单列成绩和个人五属性计分继续可用。

**12 月 31 日网站更新**：[国际服模拟](https://nikke-lab.com/#global)可对照桃乐丝：女神的两种羽毛次数假设。下方示例说明如何分别比较两套五队计划。游戏内复制队伍后请核对备战阵容，避免成绩未计入，详见[官方已知问题](https://nikke.hotcool.tw/News_detail-257)。

给出每支五人队的评分，Planner 会从同一目标下选出 1～5 支角色不重复的队伍。可以先按服务器、已用角色、爆裂阶段和属性圈筛选，再比较不同站位和爆裂顺序的得分。

这个仓库收录 [NIKKE LAB](https://nikke-lab.com/) 的选队、组合与计分算法。示例使用虚构数据，运行时不联网，不需要登录。完整角色库、伤害模拟器、游戏素材和网站后台均留在网站项目中。

## 本地运行

使用 Node.js 22.18+ 或 24+，无需安装依赖。

```sh
node cn-five.mjs
node five-teams.mjs
node rush-example.mjs
node --test planner.test.mjs raid.test.mjs rush.test.mjs
```

国服示例的第一队缺少风压角色。程序尝试用风压替补换下两名爆裂 III 角色中的一名，再分别比较先后手。示例最终得到 **5 队、25 名不同角色、合计 490 分**。分数仅用于演示。

## 突击狂潮怎么计分

规则参考国际服[开发者笔记](https://nikke.hotcool.tw/News_detail-248)。按账号、服务器和活动分开计算。输入为以亿为单位的十进制字符串，整数部分最多 6 位，小数最多 8 位。内部使用整数伤害点，输出可用 `formatRushScore` 转回亿。

```js
import { personalRush, unionRush, formatRushScore } from './raid-rush.ts';

const solo = personalRush([
  { season: 33, code: 'fire', raw: '90' },
  { season: 34, code: 'fire', raw: '95.25' },
  { season: 35, code: 'iron', raw: '100' }
]);
console.log(solo.best.get('fire').season, formatRushScore(solo.total)); // 34 195.25
console.log(formatRushScore(unionRush('10\n20\n30').total)); // 60
```

- **个人**用 `personalRush`。按 Boss 自身属性取最高分，历史成绩和重打成绩可一起传入。同分保留先输入的记录。未填满五种属性时显示已有小计，`best.size` 是已计分的属性数。这里的 `code` 与选队时要求的破圈属性 `requiredElement` 含义不同。
- **联盟单列**用 `unionRush`，同一 Boss 每位成员只填一行最高分。同分的不同成员各计一次。人数不足 15 时仍可看小计，`cutoff` 为 `null`。
- **联盟双列**从表格复制「成员 ID、分数」，用制表符分隔且不含表头。例如 `unionRush('A\t10\nB\t20\nA\t15')` 取 A 的 15 亿和 B 的 20 亿。ID 区分大小写并忽略首尾空格，单次输入请勿混用单列和双列。包含多个 Boss 的记录请用 `unionRushByMember(boss, rows)`。
- **空白与错误**。空白跳过，零分保留。全空或有非法分数时 `total` 为 `null`，显示为「—」。`invalid` 记录个人赛季号或联盟原始行号（从 1 开始）。成员 ID 请用同一联盟内唯一的代号。

[完整示例](./rush-example.mjs)中，个人五属性合计 **480.00000001 亿**。联盟 16 人原分为 1～16 亿，首人重打到 20 亿后，前 15 名合计 **153 亿**，第 15 名为 **3 亿**。

## 如何比较两种模拟条件

同一个 Boss 下，羽毛总计 5 段和 50 段是两种试算假设。分别在网站上评分，其他输入保持一致，再把每组候选阵容单独交给选队器。下面的 `rows` 是自行准备的评分记录，`hits` 是额外标记。两组都要带上不受羽毛次数影响的候选队。

```js
import { chooseTeams } from './planner.ts';

function comparePlans(rows) {
  return [5, 50].map(hits => {
    const pool = rows.filter(r => r.hits === hits || r.hits === undefined);
    const [plan] = chooseTeams(pool, 5);
    return { hits, plan: plan ?? null };
  });
}
```

只把两种条件下分数相同的队伍标为 `hits === undefined`。如果没有找到五队，示例会返回 `null`。两种总分都需要实战验证。游戏内元素优越的额外加成和队员的实际属性要分开处理，`requiredElement` 仍按队员属性筛选。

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

### Raid Rush scoring

Run `node rush-example.mjs` for synthetic individual and union results. Pass scores as strings in units of 100 million points, with up to six whole and eight fractional digits. Use `formatRushScore` to display integer point totals in the same units.

- `personalRush([{ season, code, raw }])` takes the best record per boss element, including prior scores and retries. The code is the boss's own element. Equal scores keep the first record.
- `unionRush(text)` accepts one best score per member per line or two tab-separated columns (member ID and score) for a single boss. Omit headers. In two-column mode, each ID contributes only its best score. IDs are trimmed and case-sensitive. For multiple bosses, `unionRushByMember(boss, [{ boss, member, raw }])` selects one boss and merges retries. The cutoff is null below 15 members.
- Blank entries are skipped. Zero counts. Missing or invalid totals are null. Check `invalid` for season numbers or one-based union row numbers. Supply one event and server per call.

### Low-level API

Compare alternative hit-count assumptions in separate calls to `chooseTeams`. Include unchanged teams in both pools. A plan should never mix scores from incompatible assumptions. Damage advantage against an extra enemy type does not change the roster element used by `requiredElement`.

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
