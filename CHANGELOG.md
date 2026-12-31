# 更新记录

## 2026-12-31 · 国际服新年资料与模拟条件对照

- [网站国际服](https://nikke-lab.com/#global)补入桃乐丝：女神的 10 级技能、1～1,400 级基础属性、战力与伤害试算。招募按[国际服公告](https://nikke.hotcool.tw/News_detail-255)的 2027 年 1 月 1 日 00:00（UTC+9）开放。两种羽毛次数均待实战确认。
- 对照[战斗修正](https://nikke.hotcool.tw/News_detail-256)更新鲁德米拉的嘲讽说明和女仆安克的治疗基准。突击狂潮补充[复制队伍可能导致战绩未计入的提醒](https://nikke.hotcool.tw/News_detail-257)。
- 开源项目新增分条件比较五队的例子，测试同一批候选队在两种假设下的结果。选队接口和包版本保持 v0.4.0，测试使用虚构分数。

**English** · The Global simulator now includes Dorothy: Goddess. The planner documentation and tests show how to compare two hit-count assumptions in separate five-team searches.

## 0.4.0 · 联盟成绩支持双列粘贴

- `unionRush` 可直接读取表格复制的两列文本（成员 ID 和分数），保留同一成员的最高分，再计算前 15 名。原有单列模式仍按每人一行计算。
- 空行跳过，空分不计，零分保留。混用格式、缺少成员 ID 或多余列会标出原始行号，避免给出错误合计。新增两项测试。
- [国服更新](https://www.taptap.cn/moment/886647238078498492)涵盖白雪公主：重型武装、索拉和第 5 季珍藏品。网站将 1 月会战、结算和个突分开显示。原有 Boss 预设用于复盘。
- [国际服公告](https://nikke.hotcool.tw/m/News_detail-255)确定突击狂潮从 12 月 31 日维护后持续至 2027 年 1 月 28 日 04:59（UTC+9）。网站同步更新桃乐丝新形态和白雪复刻招募信息。

**English** · Paste two tab-separated columns into `unionRush` to merge retries by member ID on a single boss. One-column input remains supported. Invalid rows keep their original line numbers.

## 0.3.0 · 突击狂潮计分

### 开源模块

- 新增 [raid-rush.ts](./raid-rush.ts)，同步网站的个人五属性最高分和联盟单个 Boss 前 15 名计分。保留原有国服与国际服选队接口。
- 批量记录可用 `unionRushByMember` 筛选 Boss、合并同一成员的重打成绩，并返回实际计分人数与第 15 名分数。
- 以亿为单位输入，保留到 1 点伤害。区分未填、零分和格式错误，错误行不会悄悄算作零分。
- 新增[离线示例](./rush-example.mjs)和 [7 项计分测试](./rush.test.mjs)。运行 `npm test` 可同时检查选队和计分。

### 网站更新摘要 · v258 至 v284

| 范围 | 网站改动 |
| --- | --- |
| 国服 | 吉萝婷：寒冬杀手开放模拟。图鉴增加白雪公主：重型武装和索拉的开发版 Lv.10 技能资料，保留未标单位的加攻原值。 |
| 国际服 | 新增桃乐丝新形态（Dorothy: Goddess）招募信息，以及蒂亚、D、丽塔、尤尔夏四人的珍藏品预告。补充突击狂潮历史成绩、重打和联盟排名规则。 |
| 活动提示 | 国服更新日保留维护提示。国际服按 UTC+9 在活动首日切换到计分入口。新增资料支持简中、繁中、英语和日语。 |
| 稳定性 | 改进多标签页草稿恢复和平板换人按钮显示。发布时先验证新版资源，再切换首页并检查模拟、战力和会战。 |

新角色预览和珍藏品预告仅供查阅。此仓库提供独立计算模块和合成示例，未包含网站后台、角色数据表、用户练度或游戏素材。

**English** · Added offline Raid Rush scoring, per-member retry handling, exact decimal conversion, an example and seven tests. Existing CN and Global team selection APIs are unchanged. The website has separate release numbers and hosts the character previews and simulator.

## 0.2.0 · 国服与国际服选队

本版将 NIKKE LAB 网站 v256～v258 中与选队有关的规则整理为可独立运行的接口。网站和本仓库分别维护版本号。

### 公开模块

- 新增 `createRaidPlanner`。按服务器和调用方提供的名单筛选，支持排除同账号已用角色。
- 支持指定破圈属性，检查每队的爆裂阶段覆盖。可尝试同爆裂阶段换人并比较爆裂 III 先后手。
- 换人后返回未评分阵容，避免沿用旧分数。原有 `chooseTeams` 和 `selectSearchSeeds` 的调用方式保持不变。
- 修复五人数组中缺少一个位置仍能通过验证的问题。
- 增加[国服五队示例](./cn-five.mjs)与[跨服、换人和组队测试](./raid.test.mjs)。

### 对应的网站更新

| 网站版本 | 主要改动 |
| --- | --- |
| v256 | 国服水队与马斯特配队、属性圈检查、排刀存档恢复、练度备份、四语言界面和方案对比。 |
| v257 | 保留上一版启动资源，启动脚本加载失败时有限重试，慢网可手动重载。 |
| v258 | 国服新增爱德：特工兔女郎、米尔克：花漾兔女郎和梅登：冰玫瑰。国服珍藏效果模型扩至 13 名角色。补入国际服 S45～S47 会战五王记录、S47 弱点和思凯头像。 |

v258 将吉萝婷：寒冬杀手列为国服预告。国际服 S47 困难血量和防御由用户填写。网站展示的模拟值仍需实战复核。

仓库只提供选队算法、文档和合成示例。模拟器、角色数值表、账号资料和图片没有随代码发布。

## 0.1.0 · 初始版本

提供候选阵容筛选和不重复组队，附带五队示例及小规模穷举对照测试。
