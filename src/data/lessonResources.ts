import type sourceBranches from './resourceBranches.json';

type BranchKey = keyof typeof sourceBranches;
type Page = [label: string, page: number];
type Lecture = [label: string, book: number, page: number];

export const overviewTitles = {
  overview: 'GDPR 八章总图',
  principles: 'GDPR 七项原则',
  institutions: '欧洲机构关系图',
  'history-digital': '立法历史、AI Act 与 Data Act',
};

interface Reading {
  lectures: Lecture[];
  law: Page[];
  branches: BranchKey[];
  overview: keyof typeof overviewTitles;
}

export const LESSON_READINGS: Record<number, Reading> = {
  1: { lectures: [['立法时间线与法律形式', 1, 1]], law: [['第 99 条 · 生效与适用', 149]], branches: ['framework'], overview: 'history-digital' },
  2: { lectures: [['欧盟机构与监管机关速查', 12, 1]], law: [['第 68 条 · 欧洲数据保护委员会', 120]], branches: ['institutions'], overview: 'institutions' },
  3: { lectures: [['实体范围与关键定义', 2, 1]], law: [['第 4(1) 条 · 个人数据', 3], ['第 4(5) 条 · 假名化', 5]], branches: [], overview: 'overview' },
  4: { lectures: [['地域范围', 2, 1], ['境外控制者与欧盟处理者', 11, 2]], law: [['第 3 条 · 地域适用', 3]], branches: ['scope'], overview: 'overview' },
  5: { lectures: [['七项原则', 2, 1]], law: [['第 5 条 · 个人数据处理原则', 11]], branches: ['principles'], overview: 'principles' },
  6: { lectures: [['六种合法性基础', 2, 2], ['合法利益三重测试', 11, 5]], law: [['第 6 条 · 处理的合法性', 13]], branches: ['basis'], overview: 'principles' },
  7: { lectures: [['有效同意与儿童', 2, 2]], law: [['第 7 条 · 同意的条件', 16], ['第 8 条 · 儿童同意', 17]], branches: ['consent'], overview: 'principles' },
  8: { lectures: [['特殊类别与刑事数据', 2, 2]], law: [['第 9 条 · 特殊类别数据', 18], ['第 10 条 · 刑事定罪与违法数据', 21]], branches: ['special'], overview: 'overview' },
  9: { lectures: [['直接收集与间接取得', 3, 1], ['分层通知与即时提示', 11, 4]], law: [['第 13 条 · 向本人收集', 25], ['第 14 条 · 从其他来源取得', 27]], branches: ['notice'], overview: 'overview' },
  10: { lectures: [['联合控制者与处理者', 4, 1]], law: [['第 26 条 · 联合控制者', 44], ['第 28 条 · 处理者', 46]], branches: ['joint'], overview: 'overview' },
  11: { lectures: [['WP29 指南 · 画像与自动化决定', 11, 3]], law: [['第 4(4) 条 · 画像的定义', 4]], branches: ['profiling'], overview: 'overview' },
  12: { lectures: [['自动化决定与个人保障', 3, 2], ['WP29 指南 · 画像和自动化决定', 11, 3]], law: [['第 22 条 · 自动化个人决定', 40]], branches: ['decisions'], overview: 'overview' },
  13: { lectures: [['两种反对权', 11, 3]], law: [['第 21 条 · 反对权', 38]], branches: ['object','marketing'], overview: 'overview' },
  14: { lectures: [['个人权利与通用回复规则', 3, 1]], law: [['第 15 条 · 访问', 31], ['第 16、17 条 · 更正与删除', 33], ['第 20 条 · 可携带', 37]], branches: ['rights'], overview: 'overview' },
  15: { lectures: [['核验身份与去链接', 11, 6], ['Google v CNIL · 去链接地域', 9, 9]], law: [['第 12 条 · 处理请求', 22], ['第 18 条 · 限制处理', 35]], branches: ['links'], overview: 'overview' },
  16: { lectures: [['处理者与处理记录', 4, 1]], law: [['第 28 条 · 委托及分包', 46], ['第 30 条 · 活动记录', 51]], branches: ['provider'], overview: 'overview' },
  17: { lectures: [['DPO 的任命与职责', 4, 2]], law: [['第 37 条 · 任命', 62], ['第 38 条 · 地位', 64], ['第 39 条 · 任务', 65]], branches: ['dpo'], overview: 'overview' },
  18: { lectures: [['高风险筛查与合并评估', 11, 3], ['DPIA 与事先咨询', 4, 2]], law: [['第 35 条 · 数据保护影响评估', 57], ['第 36 条 · 事先咨询', 60]], branches: ['dpia'], overview: 'overview' },
  19: { lectures: [['泄露分类、记录与通知', 11, 7]], law: [['第 33 条 · 通报监管机关', 54], ['第 34 条 · 告知个人', 56]], branches: ['breach'], overview: 'overview' },
  20: { lectures: [['跨境传输的三个条件与工具', 5, 1]], law: [['第 44 条 · 转移的一般原则', 76], ['第 45 条 · 充分性认定', 77]], branches: ['transfers'], overview: 'overview' },
  21: { lectures: [['SCC 模块与 BCR', 5, 1], ['第 49 条例外', 11, 8]], law: [['第 46 条 · 适当保障', 80], ['第 47 条 · BCR', 82], ['第 49 条 · 特定情形的例外', 86]], branches: ['cloud-transfer'], overview: 'overview' },
  22: { lectures: [['Schrems II 与补充措施', 5, 2], ['传输工具的持续复核', 11, 8]], law: [['第 46 条 · 适当保障', 80]], branches: ['cloud-transfer'], overview: 'overview' },
  23: { lectures: [['主导监管机构与真实决策地', 11, 2], ['一站式与一致性机制', 6, 1]], law: [['第 56 条 · 牵头权限', 94], ['第 60 条 · 监管合作', 104]], branches: ['authorities'], overview: 'institutions' },
  24: { lectures: [['调查、救济与赔偿', 6, 1], ['罚款档次与考量因素', 6, 1]], law: [['第 58 条 · 监管权力', 100], ['第 77、78 条 · 投诉与救济', 130], ['第 82 条 · 赔偿', 133], ['第 83 条 · 罚款', 135]], branches: [], overview: 'overview' },
  25: { lectures: [['视频监控的告知', 11, 4]], law: [['第 6 条 · 处理依据', 13], ['第 88 条 · 雇佣关系', 141]], branches: ['surveillance','employment','byod'], overview: 'principles' },
  26: { lectures: [['终端存取与营销邮件', 7, 1]], law: [['第 7 条 · 有效同意', 16], ['第 21 条 · 直接营销反对权', 38]], branches: ['email','marketing'], overview: 'history-digital' },
  27: { lectures: [['AI Act · 风险分类与角色', 8, 1], ['Data Act · 联网设备数据', 8, 2], ['LED 与电子通信', 7, 1]], law: [['第 22 条 · 个人数据的自动化决定', 40]], branches: ['devices'], overview: 'history-digital' },
  28: { lectures: [['交卷后复盘 · 数字与清单', 10, 1]], law: [], branches: [], overview: 'overview' },
  29: { lectures: [['错题复盘 · 易混原则与条件', 10, 1]], law: [['第 4(5) 条 · 假名化', 5], ['第 15 条 · 访问权', 31], ['第 45 条 · 充分性', 77]], branches: ['security'], overview: 'principles' },
  30: { lectures: [['考前闭卷速记', 10, 1]], law: [['第 20 条 · 可携带', 37], ['第 26 条 · 联合控制者', 44], ['第 32 条 · 安全保障', 53]], branches: ['joint','rights'], overview: 'overview' },
};
