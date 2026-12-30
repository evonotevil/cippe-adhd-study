# 按 BoK v1.3.3 权重重排复习（分支说明，未发布）

考试日期未定：不设倒数、不设每日提醒，只按权重重排。

## 权重（IAPP CIPP/E Body of Knowledge v1.3.3，2025-09-01 生效）

IAPP 公布的是计分题量区间而非固定百分比；占比为区间中点归一化，仅用于排优先级。

| Domain | 题量区间 | 约占比 | 优先级 |
| --- | --- | --- | --- |
| II European Data Protection Law and Regulation | 18–28 | 31% | 1 |
| III European Data Processing | 13–21 | 23% | 2 |
| IV Scope and Accountability | 8–18 | 17% | 3 |
| V Compliance | 8–16 | 16% | 4 |
| I Introduction | 7–13 | 13% | 5 |

## 改了什么

- 新增 `src/data/domainWeights.ts`：权重表、30 天课程的主题级 domain 映射
  （题库无逐题 domain 标签，按每课主题归类，个别备选题可能属相邻 domain）、
  `buildWeightedNewCardOrder`（平滑加权轮转，II/III 新卡优先且占比最高，
  不整块堆叠）、`RECOMMENDED_REVIEW_DAY_ORDER`（复习轮次的课程顺序，
  模考日 28–30 最后）。
- `src/domain/recall.ts`：`getSprintBatch` 新增可选 `newCardOrder` 参数；
  不传时行为与旧版完全一致（现有测试不变）。到期复习的优先级不变。
- `src/components/RecallView.tsx`：背题冲刺的新卡改用加权顺序。
- 新增 `scripts/test-domain-weights.ts` 验证上述不变量。

## 没改什么（进度保护）

- 学习进度存在浏览器 localStorage，闪卡记录按原题号、课程完成按天数编号；
  本次不改题号、不重编号课程天数、不改任何 storage key。
- 新卡顺序只跳过已背过的卡，已有记录数量与内容不变。
- 课程本身的教学顺序（前置关系）不打乱；权重顺序只用于复习轮次参考。

## 发布

本分支不自动部署（推送 main 才会发布 GitHub Pages）。确认效果后再合并。
