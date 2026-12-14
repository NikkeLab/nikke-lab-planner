# NIKKE LAB Planner

Choose up to five non-overlapping teams from scored five-member lineups. This
standalone TypeScript module is extracted from the team search in
[NIKKE LAB](https://nikke-lab.com/). It includes the candidate selection and
team packing algorithms. The simulator, website backend, game data, player
profiles and artwork are outside this repository. All examples use synthetic data.

## Run locally

Use Node.js 22.18+ or 24+. No dependencies or account are required.

```sh
node --test planner.test.mjs
node five-teams.mjs
```

The example has one team worth 160 points that consumes a member from each
of five other teams. Picking it first blocks every complete plan. The planner
finds a 490-point combination with 25 distinct members.

## API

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
  target IDs for different encounter conditions. Filter for eligibility,
  burst coverage and element requirements before passing rows in.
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

## 中文说明

这是从 NIKKE LAB 提取的组队算法。先按角色复用次数筛选候选阵容，再从同一
Boss 条件下选出一至五队，确保各队角色互不重复。调用方负责提供可比的
平均伤害并预先筛除不满足属性圈或爆裂要求的阵容。搜索宽度有限，不能保证
全局最优。示例和测试均使用虚构数据，运行时不联网。

## Contributing

For a reproducible issue, include synthetic lineups, the chosen team count,
beam width and expected score. Keep private account files out of public issues.

[MIT license](LICENSE)
