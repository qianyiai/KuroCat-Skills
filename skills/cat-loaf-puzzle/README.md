# 猫咪叠叠毯 · Cat Loaf Puzzle

`KCS-CAT-LOAF` · KuroCat 官方精选互动技能 · API v2 · MIT

把 22 只来自 **KuroCat 官方与皮肤广场** 的软绵绵猫咪拖拽、拉伸、旋转，严丝合缝地拼进 4 大暖阳主题章节、共 24 关手工设计的异形猫毯里！拼满整张地毯时，全场猫咪会眯眼贴贴并响起 28Hz 治愈呼噜大合唱，你的桌面小猫也会一起开心欢呼。

> A cozy, squishy polyomino cat-packing puzzle starring 22 KuroCat official breeds and Skin Plaza favorites across 4 sunlit chapters and 24 handcrafted shaped rugs. Stretch, rotate, and tuck every cat snugly with zero gaps—complete with 3-formant kawaii meows, a soothing 28Hz purr chorus, and live desktop pet reactions.

---

## 玩法与操作 · Gameplay & Controls

| 操作 · Action | 中文说明 | English |
| --- | --- | --- |
| **拖拽铺猫 · Drag** | 从托盘或地毯上按住猫咪拖动到目标格子，松手自动磁吸落位 | Grab any cat from the tray or rug and drag onto valid rug tiles; release to snap snugly |
| **旋转猫咪 · Rotate** | 点击已放/选中的猫咪、右键点击，或拖拽时按 `R` / `Space` 顺时针旋转 90° | Click/tap to rotate, right-click, or press `R` / `Space` while dragging to rotate 90° CW |
| **收回托盘 · Return** | 将猫咪拖出地毯区域即可弹回托盘，重新规划排布 | Drag a cat back outside the rug to pop it softly back to the side tray |
| **提示与撤回 · Hint / Undo** | 卡关时点击提示查看一只猫咪的推荐落点；支持撤销与一键重开本关 | Use Hint for a sparkling target preview, or Undo / Reset anytime without penalty |
| **三星评价 · 3-Star Par** | 每关均设有标准步数 `parMoves`，在目标步数内严丝合缝铺满即可拿满三星 | Each level has a `parMoves` target—fill the entire rug cleanly within par for 3 stars |

---

## 22 只精选猫咪阵容 · 22 Official & Skin Plaza Cats

本技能精选收录 **22 只各具特色的 KuroCat 官方与皮肤广场人气猫咪**（涵盖经典黄绿眼小黑猫、蓝宝石眼珠光布偶、橘猫、狸花、三花、奶牛、无毛、暹罗及社区高赞人气皮肤），并赋予 16 种经典多联骨牌形态（`I1`–`I4`、`O4`、`L3`、`L4`、`J4`、`T4`、`S4`、`Z4`、`P5`、`U5`、`L5`、`T5`、`N5`）与 5 种动态姿势（`loaf` 揣手团子、`noodle` 弹性长条、`curl` 盘窝卷猫、`stretch` 伸懒腰、`hug` 抱抱贴贴）。部分猫咪还携带小鱼干、毛线球、软靠垫或小星星等治愈道具！

Featuring **22 curated cats from KuroCat's official breeds and Skin Plaza community favorites**—led by KuroCat's signature chartreuse-eyed black cat and sapphire-eyed pearl-cream Ragdoll—spanning 16 polyomino shapes, 5 soft-body pose styles (`loaf`, `noodle`, `curl`, `stretch`, `hug`), and playful props (`fish`, `yarn`, `cushion`, `star`).

---

## 4 大章节 · 24 个手工关卡 · 4 Chapters / 24 Levels

| 章节 · Chapter | 关卡范围 | 地毯配色 · Theme | 特色异形猫毯 · Highlights |
| --- | --- | --- | --- |
| **Ch.1 暖阳地毯 · Sunlit Rug** | Lv. 1–6 | 草莓粉 · Strawberry (`#F6C2CE`) | 轻松热身：3×3 到 5×4 暖阳方毯，认识黑猫与伙伴们 |
| **Ch.2 午后猫窝 · Afternoon Nook** | Lv. 7–12 | 抹茶绿 · Matcha (`#C7DFC0`) | 异形登场：抹茶圆垫、猫耳地毯、梅花肉垫、爱心抱抱毯 |
| **Ch.3 樱花猫咖 · Sakura Cat Cafe** | Lv. 13–18 | 薰衣草 · Lavender (`#D6C5F0`) | 巧思谜题：云朵靠垫、中空樱花小茶几、猫咖长廊与樱花满席 |
| **Ch.4 猫神殿堂 · Cat Shrine Hall** | Lv. 19–24 | 蜜糖金 · Honey (`#F4D99C`) | 大师终章：黄金大爱心、满月金毯、猫神方毯与 7×6 猫神皇冠 |

---

## 卡哇伊纯程序合成音效 · Kawaii Procedural Audio

`sfx.js` 完全基于浏览器内置 WebAudio API 零依赖实时合成，不含任何外部音频文件：

- **5 种猫种专属声线**：`kitten`（奶声小猫）、`sweet`（软甜）、`plush`（绵软呼噜）、`long`（长条弹性）、`fluffy`（绒毛低音），采用 3 共振峰并联带通滤波器与粉红噪声呼吸感实时还原 `m-ee-aa-oo` 软萌喵叫；
- **弹性拉长喵**：拖着猫咪在画布上甩动拉伸时，音高与共振峰会随拉伸速度和形变实时平滑滑音；
- **触感反馈与 28Hz 呼噜大合唱**：落位触发 C 大调五声音阶卡林巴清脆音符，冲突发出撒娇抗议短喵，通关奏响钢片琴琶音与温柔的 **28Hz 多猫呼噜和声**。

Zero external audio assets—`sfx.js` synthesizes every sound procedurally via WebAudio:
- **5 species-distinct vocal profiles** (`kitten`, `sweet`, `plush`, `long`, `fluffy`) driven by a 3-formant parallel filter bank and velvety pink-noise breath;
- **Live stretchy drag meow** modulating pitch and vowel formants continuously as you stretch a cat;
- **Pentatonic kalimba snaps, playful protest meows, fairy hint chimes, celesta victory arpeggios, and a soothing 28Hz purr chorus**.

---

## 权限与隐私 · Permissions & Privacy

本技能仅申请 **3 项最小化白名单权限**，100% 本地离线运行：

| 权限 · Permission | 用途 · Purpose |
| --- | --- |
| `storage.local` | 仅在技能隔离存储中保存本地关卡进度、最佳步数、三星记录与音效开关 |
| `pet.meta` | 读取你当前桌宠名字与界面语言，自动匹配 9 语种界面与亲切文案 |
| `pet.react` | 拼满整张地毯通关时，联动桌面小猫做出开心欢呼互动 |

- **零网络请求**：`offlineOnly: true`，宿主沙盒 `connect-src 'none'`，不联网、不埋点；
- **零输入窥探**：不申请 `activity.daily_stats`，绝不读取任何按键内容、剪贴板或窗口标题；
- **纯内联安全资源**：无外链脚本/样式/字体，不使用 `localStorage`/`cookie`/`eval`，`icon.svg` 纯静态内联矢量无脚本。

---

## 文件结构 · File Structure

```text
cat-loaf-puzzle/
├── manifest.json   技能元信息、权限与 9 语种本地化文案
├── icon.svg        128×128 矢量应用图标（暖阳金底 + 草莓人字纹地毯 + 黑猫与布偶）
├── index.html      页面骨架，显式引入本地样式与脚本
├── style.css       暖阳手绘织物视觉与响应式布局
├── cats.js         22 只官方与皮肤广场猫咪档案与软体绘制引擎
├── levels.js       16 种多联骨牌定义与 4 章节 24 关校验谜题库
├── sfx.js          纯 WebAudio 卡哇伊 3 共振峰喵叫与 28Hz 呼噜音频引擎
├── skill.js        拖拽物理、软体动画、关卡进度存档与桌宠联动主控
└── README.md       双语说明文档（本文件）
```

## 本地校验 · Local Validation

```bash
node scripts/build-skills.mjs --check --only=cat-loaf-puzzle
npm run build
```

## License

MIT © [qianyiai](https://github.com/qianyiai)
