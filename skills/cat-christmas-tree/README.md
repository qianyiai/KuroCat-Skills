# 猫咪圣诞树 · Cat Christmas Tree

`KCS-CAT-XMAS-TREE` · KuroCat 互动技能 · MIT · 作者 小白

## 它做什么

把一小片雪夜搬进桌宠旁边的小挂件：飘落的雪花、安静的月亮、一棵 3D 质感的雪压圣诞树，以及你此刻正在养的猫。窗口只有 380×470，刚好比桌宠大一点，看起来更像桌面摆件而不是网页。

- 猫咪来自 `pet.snapshot` 的透明抓拍，默认站在树左侧；不读取名字、不显示名字条
- 采用**双素材分层**：雪夜背景是一张 3D 渲染图，圣诞树是单独抠好的透明 PNG（380×556，带 alpha），两者都以 base64 内嵌进 `style.css`，**零外链、零网络请求**
- 彩灯是 46 个独立的 CSS 灯点，按树的锥形分布成 9 行，逐颗错峰闪烁
- **没有多余按钮，直接点圣诞树**即可开灯 / 关灯；**关灯只让彩灯熄灭**（灯点变暗灰色），树、月亮与雪地保持原样
- 灯的状态写进技能隔离存储，下次打开还是你上次的样子
- 开灯 / 关灯时猫头顶冒一句短气泡，桌宠旁的 Skill Dock 同步显示 `ON` / `OFF`
- 背景雪花比上一版更大更明显，雪夜氛围更足

## 权限说明

只声明 2 项最小权限，无网络、无文件、无按键记录：

| 权限 | 用途 | 是否必须 |
| --- | --- | --- |
| `pet.snapshot` | 抓拍你当前正在养的猫咪透明图，摆在树旁边 | 是 |
| `storage.local` | 记住上次是开灯还是关灯（≤ 64 KB） | 是 |

不申请 `pet.meta`、`activity.daily_stats`、`image.export`、`pet.reminder`。

## 隐私

- 100% 本地离线运行，`connect-src 'none'`，零网络请求
- 不读取任何按键内容，不统计输入
- 不使用 `localStorage` / `sessionStorage` / cookie，数据只进技能隔离存储
- 无广告、无付费、无外链脚本与样式；圣诞树图片以 data URI 内嵌，雪花与光晕由 CSS 绘制

## 无边框模式（预留，待客户端支持）

manifest 里已经提前声明 `"frameless": false, "transparent": false`，当前客户端会照旧画系统标题栏，界面上也看不到任何多余元素。

等 KuroCat 客户端支持技能窗口无边框后，把这两个值改成 `true` 就生效，代码不用改：

- 页面自动加上 `body.is-frameless`，顶部出现自绘拖拽条与圆形关闭按钮
- 拖拽调用 `KuroSkill.window.startDrag()`，关闭调用 `KuroSkill.window.close()`
- 两个 API 都做了存在性检测：客户端没提供时关闭按钮自动隐藏，不会出现“点了没反应”的假按钮
- CSS 里同时写了 `-webkit-app-region: drag`，Electron 壳即使不暴露 JS API 也能拖

## 素材说明

两张素材均为 AI 生成（无版权争议、可随技能以 MIT 分发），已去除生成水印：

- 雪夜背景：620×780 JPEG，41.8 KB
- 透明圣诞树：380×556 PNG（带 alpha，洋红幕布抠像 + 边缘去溢色），303.9 KB
- 两者 base64 内嵌后 `style.css` 约 455 KB，整包约 470 KB（上限 2 MB）

## 文件结构

```
cat-christmas-tree/
├── manifest.json   技能元信息与权限声明（9 语言名称 / 简介 / 隐私说明）
├── icon.svg        内联图标，无脚本、无 on* 属性
├── index.html      页面骨架，显式引入 ./style.css 与 ./skill.js
├── style.css       雪夜背景 + 透明树（均内嵌 data URI）、46 个彩灯点位、雪花动画与熄灭样式
├── skill.js        灯态切换、存储、猫咪抓拍、气泡与 Dock 联动
└── README.md       本文件
```

## 交互细节

- 灯态用 `.lights-off` 类控制：灯灭时灯点转为暗灰色并停掉闪烁与光晕，树图和背景图完全不动
- 彩灯点位在 `skill.js` 的 `BULB_ROWS` 里以树图百分比声明，改灯数只改这一个数组
- 整页只有一个可点区域：树所在的那一块（`.tree-hit`），键盘聚焦时显示琥珀色描边
- 窗口 380×470（最小 340×420），内容跟随窗口缩放，猫咪按高度自适应
- 猫咪抓拍失败（未授权 / 宿主不支持）时显示兜底剪影与提示，不会让舞台空着
- 猫咪每分钟补拍一次，跟随它在桌面上换姿势；窗口隐藏时浏览器会自动降频
- `bubble.show` 与 `dock.set` 为 v5.2.4+ 桥接 API，调用前做了可选链判断，低版本静默跳过
- 存储值兼容两种历史格式：直接存布尔值，或存 `{ on: boolean }`

## 本地校验

```bash
node scripts/build-skills.mjs --check --only=cat-christmas-tree
```

## License

MIT
