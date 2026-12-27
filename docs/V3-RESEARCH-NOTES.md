# V3.0 调研记录与边界

核查日期：2026-12-21。以下只用于产品判断与设计借鉴，**没有复制这些项目的代码、图片、素材或题库**；涉及代码复用的许可限制写在每条后。

## 一、UI 参考：不背单词

二手资料（不是其官方设计规范）：

- [沪江英语：7个不会让你失望的背单词APP](https://m.hujiang.com/en_qiuzhixin/p1442879/) 对其描述：“精美简洁的背景图、学习内容详略得当、舒适的圆角和毛玻璃、右滑练拼写左滑看例句、丰富影视原声例句”。
- [小红书使用体验](https://www.xiaohongshu.com/discovery/item/697b17b6000000000e00ce88)：首页只保留“学习和复习”两个直观选择，视觉克制、无打扰。

V3 只借鉴设计原则：**首页一个主任务、有呼吸感的留白、大圆角半透明卡片、图像氛围而不压住内容**。保留了语境岛原版灯塔插画、青绿/暖白、字体与答案区结构；没有复制不背单词的版式、品牌色、图片、图标或交互动效。字号/间距沿用原版基准，只在桌面首页加一张毛玻璃“今日学习”卡和轻微光晕；手机只保留轻玻璃底。

## 二、GitHub 题型研究（均为实际读取仓库文件后的结论）

| 项目 | 许可 | 观察 | 对语境岛的使用 |
|---|---|---|---|
| [kantord/LibreLingo](https://github.com/kantord/LibreLingo) | AGPL-3.0 | `docs/teaching_philosophy.md`：卡片、选择、短输入、听力、词块组句五种；同一目标的挑战按由易到难；一节课随机混排 | 思考了“同词不同面”和混合题型；V3 不引入代码 |
| [at-ishikawa/langner](https://github.com/at-ishikawa/langner) | MIT | Word→Meaning、Meaning→Word、Word→Sentence、Roots；不同方向分别排期；造句 AI 评分可人工改判/撤回 | 提示我们可以区分“认出”与“用出”；V3 先做审题/翻译/词义，不接 AI 评分 |
| [Ironship/WordHunter](https://github.com/Ironship/WordHunter) | AGPL-3.0 | 阅读中保存语境；反向卡片遮住例句里的词头；SRS | 确认“阅读语境优先”，未取用其代码或内容 |
| [zhaoolee/piclex-web](https://github.com/zhaoolee/piclex-web) | MIT | 电影/照片+双语台词+拼写/听力/口语；带轻游戏化 | 作为多感官趣味参考；V3 没有加图片题、音频题或游戏，避免偏题 |
| [o-Sakurajimamai-o/cet-practice](https://github.com/o-Sakurajimamai-o/cet-practice) | 项目整体/真题库没有明确统一开源许可（`LICENSE-NOTICE.md`） | 真实套卷、交卷后中英对照、逐题定位、错题重做、听力逐句循环 | 只参考真实考试复盘流程；**没有复用其题目/内容/代码** |
| [shenquan520/reading-analysis](https://github.com/shenquan520/reading-analysis) | CC BY-NC-SA 4.0（非商业） | 题型地图、方法卡、逐项干扰归因；覆盖词义/指代/推断/态度/主旨 | 参考干扰项归因思路；未复制卡片文本 |
| [xeoriam/witty](https://github.com/xeoriam/witty) | MIT | 基于文章生成 5 道单选，至少 3 种题型，细节≤3；schema、恰好 4 选项、evidence 原文子串、失败不展示半成品 | 参考生成约束；V3 的 15 道题是人工编写/摘录，没有运行时 AI 出题 |

结论：GitHub 上没有可整体照搬的“反选词填空”成熟开源中文考试产品。适合借鉴的是**多回忆方向、语境优先、题型轮换、干扰项归因、AI 输出约束**；真正落地仍要按语境岛的考试目的地做小规模内容编辑。

## 三、情绪反馈研究

- [tinyhumansai/openhuman 的情绪反应层提交](https://github.com/tinyhumansai/openhuman/commit/0cf30c5295866e09d06dabc1df49cf8ec16534e1)：把对话/工具状态映射为表情反应，并在测试中区分相近状态（例如工具成功但子任务失败时应是 concerned 而不是笼统成功）。启发：反馈必须跟真实事件对应、状态可区分、不能随机卖萌。
- [sushmoyr/mellow-ui 设计哲学](https://github.com/sushmoyr/mellow-ui/blob/HEAD/docs/DESIGN_PHILOSOPHY.md)：calm / delightful / playful feedback，强调柔和过渡和克制的愉悦。启发：只在答完与小结点给反馈，不做满屏奖励。

V3 的落地（没有引入伴侣角色或新游戏）：

- 每道题的短反馈由实际 outcome 决定：自己答对 / 看提示 / 答错 / 看解析 / 跳过；连续 3 题自己答对升级。
- 本轮灯塔由**自己答对**数量决定：0 暗、1–2 亮、≥3 更亮；提示后答对、看解析都不增亮。
- 不靠积分、金币、排行榜；未答完/跳过不指责；`prefers-reduced-motion` 下不做呼吸动画。

## 四、V3.0 题库来源明细

### 保留的旧真题

- 796 道：懒笔记四六级选词填空、BrushUP 考研完形、旧双语阅读节选；仍为 98 个原来源页面。四六级旧听力题已在前一版移除，本版没有恢复。

### 新增 15 道（全部标记 `year:2026`、`exam:'all'`、来源可点）

- **熟词辨义 4 道（官方英文报道摘录）**
  - 2026-03-05 政府工作报告摘编，nurture emerging industries / foster emerging pillar industries：<https://english.www.gov.cn/2026special/2026npcandcpcc/202603/05/content_WS69a8eea9c6d00ca5f9a09891.html>
  - 2026-03-12 司法部长谈 AI、低空经济立法研究，guard against potential risks：<https://english.www.gov.cn/news/202603/12/content_WS69b2c8c0c6d00ca5f9a09d73.html>
  - 2026-04-29 银发经济政策观察，backed by the Ministry of Commerce...：<https://english.www.gov.cn/policies/policywatch/202604/29/content_WS69f19a6bc6d00ca5f9a0ab0c.html>
- **写作审题 4 道（语境岛原创模拟题，非真题）**：just / sound / address / novel。主题链接只用作背景参考，不是原题出处。
- **翻译热词 5 道（语境岛原创四选一；官方英文表述核对）**
  - 新质生产力 → new quality productive forces：<https://english.www.gov.cn/policies/latestreleases/202610/09/content_WS6ac8d93ec6d00ca5f9a0d95c.html>（2026-10-09）
  - 银发经济 → silver economy：2026-04-29 链接同上
  - 低空经济 → low-altitude economy：2026-03-05 摘编链接同上
  - “人工智能+”行动 → "AI Plus" initiative：<https://english.www.gov.cn/2026special/2026npcandcpcc/202603/05/content_WS69a92040c6d00ca5f9a09916.html>
  - 智能经济 → smart economy：<https://english.www.gov.cn/2026special/2026npcandcpcc/202603/05/content_WS69a8f220c6d00ca5f9a098b5.html>
- **同义改写 2 道（原创，非真题）**：stop short of / not confined to。

### 尚待补齐（本轮没有做）

- 作文真题原题和翻译真题原题未系统收齐；新增写作题是原创模拟。
- 真正的时文阅读题量只有 4；没有把全部 2025–2026 政策热词都入题。
- 未做 AI 个性化推荐、IRT/真实正确率难度校准、正式教师双审。
- 没有整卷阅读、翻译主观题自动批改、听力音频。

因此交付说明中把 V3.0 定义为**可用的垂直试点**，而不是“全量真题权威题库”。
