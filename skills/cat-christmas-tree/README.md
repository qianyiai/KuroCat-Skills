# 猫咪圣诞树 · Cat Christmas Tree

`KCS-CAT-XMAS-TREE` · KuroCat 互动技能 · MIT · 作者 小白

## 它做什么

把一小片雪夜搬进桌宠旁边的小挂件：飘落的雪花、安静的月亮、一棵 3D 质感的雪压圣诞树，以及你此刻正在养的猫。窗口只有 380×470，刚好比桌宠大一点，看起来更像桌面摆件而不是网页。

- 猫咪来自 `pet.snapshot` 的透明抓拍，名字来自 `pet.meta`，默认站在树左侧
- 圣诞树素材是一张 3D 渲染图，已 base64 内嵌进 `style.css`，**零外链、零网络请求**
- **点底部按钮**或**直接点圣诞树**都能开灯 / 关灯；关灯后整棵树与雪地一起压暗、暖光晕消失
- 灯的状态写进技能隔离存储，下次打开还是你上次的样子
- 开灯 / 关灯时猫头顶冒一句短气泡，桌宠旁的 Skill Dock 同步显示 `ON` / `OFF`

## 权限说明

只声明 3 项最小权限，无网络、无文件、无按键记录：

| 权限 | 用途 | 是否必须 |
| --- | --- | --- |
| `pet.snapshot` | 抓拍你当前正在养的猫咪透明图，摆在树旁边 | 是 |
| `pet.meta` | 读取猫咪名称，显示在猫下方的小胶囊里 | 是 |
| `storage.local` | 记住上次是开灯还是关灯（≤ 64 KB） | 是 |

不申请 `activity.daily_stats`、`image.export`、`pet.reminder`。

## 隐私

- 100% 本地离线运行，`connect-src 'none'`，零网络请求
- 不读取任何按键内容，不统计输入
- 不使用 `localStorage` / `sessionStorage` / cookie，数据只进技能隔离存储
- 无广告、无付费、无外链脚本与样式；圣诞树图片以 data URI 内嵌，雪花与光晕由 CSS 绘制

## 素材说明

圣诞树背景图为 AI 生成（无版权争议、可随技能以 MIT 分发），已去除生成水印并压缩为 620×780 JPEG 后内嵌，base64 后约 58 KB，占打包体积 86 KB（上限 512 KB）。

## 文件结构

```
cat-christmas-tree/
├── manifest.json   技能元信息与权限声明（9 语言名称 / 简介 / 隐私说明）
├── icon.svg        内联图标，无脚本、无 on* 属性
├── index.html      页面骨架，显式引入 ./style.css 与 ./skill.js
├── style.css       雪夜背景图（内嵌 data URI）、雪花动画、关灯滤镜与控件样式
├── skill.js        灯态切换、存储、猫咪抓拍、气泡与 Dock 联动
└── README.md       本文件
```

## 交互细节

- 灯态用 `.lights-off` 类控制：灯灭时背景图整体降亮降饱和、暖光晕淡出，不做 DOM 重建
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
