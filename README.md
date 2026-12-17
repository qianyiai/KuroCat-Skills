# KuroCat Skills（官方开源技能库）

> **官方网站**：[https://kurocat.org/skills/](https://kurocat.org/skills/)（谨防仿冒站 `kurocat.net`）
> **客户端主仓库**：[https://github.com/qianyiai/KuroCat](https://github.com/qianyiai/KuroCat) · 国内镜像 [https://cnb.cool/kurocat/KuroCat](https://cnb.cool/kurocat/KuroCat)
> **国内独立技能库（腾讯云 CNB）**：[https://cnb.cool/kurocat/KuroCat-Skills](https://cnb.cool/kurocat/KuroCat-Skills)

这里是 **KuroCat 桌面小黑猫** 的官方开放技能仓库。所有上架技能均 **100% 源码公开、可审计、默认纯离线沙箱运行**。

## 安全与隐私承诺

1. **强沙箱隔离**：技能运行在独立 `<iframe sandbox="allow-scripts">`（无 `allow-same-origin`）中，无法访问主程序上下文、Tauri IPC 或用户磁盘。
2. **默认零外网**：宿主强制注入 `connect-src 'none'` CSP，且 CI 自动扫描拦截 `fetch`、`XMLHttpRequest`、`WebSocket`、`eval`、`new Function` 等危险调用。
3. **零按键内容记录**：统计类技能只能读取 Rust 内核脱敏后的每小时数字聚合，**绝不接触任何按键字符、密码框或窗口标题**。
4. **SHA-256 强校验 + 多源加速**：客户端安装技能码（如 `KCS-DAILY-STATS`）时自动按 `kurocat.org → 腾讯云 CNB 国内镜像 → GitHub Raw` 容灾拉取，并校验 `registry.json` 中的 SHA-256 哈希。

## 已收录技能

| 技能 | 技能码 | 说明 | 支持平台 | 源码 |
| --- | --- | --- | --- | --- |
| 📊 今日打字战绩 (`daily-typing-report`) | `KCS-DAILY-STATS` | 24 小时键鼠效率曲线 + 你的专属猫咪累瘫战绩图，支持个人历史榜、自定义下班时间提醒与手动下班打卡 | Windows / macOS / Linux | [skills/daily-typing-report](skills/daily-typing-report) |
| ☕ 猫猫咖啡厅 (`cat-cafe`) | `KCS-CAT-CAFE` | 无缝切入 3D 透明木质吧台挂机手冲，12 款特调、5 款可放大亲手画招牌拉花、右侧 3 杯点哪杯喝哪杯与离线白噪音 | Windows / macOS / Linux | [skills/cat-cafe](skills/cat-cafe) |
| 💰 今日工资 (`salary-report`) | `KCS-SALARY` | 按秒实时跳动的桌面工资条，支持实时抓拍当前猫咪、日薪/月薪与午休加班倍率、心愿单进度、3 套主题配色、`v5.2.5` 铭牌原生进度条与猫头定时气泡提醒（社区投稿 by [@mizyukuatu](https://github.com/mizyukuatu)） | Windows / macOS / Linux | [skills/salary-report](skills/salary-report) |
| 💧 猫猫催水 (`water-reminder`) | `KCS-WATER-REMIND` | 一张浅色补水卡，把你在养的猫和今天的喝水进度摆在一起：250 ml 一杯、7/30/90 天趋势、12 枚猫猫徽章、周末免断签补记、贴猫 Dock 进度条、头顶催水气泡与关窗后托管定时续催（`v5.2.5` Skill API v2），达标自动静默并可导出高清补水海报（社区投稿 by [@yushuaige](https://github.com/yushuaige)） | Windows / macOS / Linux | [skills/water-reminder](skills/water-reminder) |
| ⏰ 下班倒计时 (`work-countdown`) | `KCS-WORK-COUNTDOWN` | 自设上下班时间，适配 `v5.2.5` 关窗原生秒级下班倒数、工作日发光进度条与到点收工气泡（支持待上班 → 工作中自动衔接），含今日键鼠 24h 活跃柱状图与提前 30 分钟收工（社区投稿 by [@Hxc0815](https://github.com/Hxc0815)） | Windows / macOS / Linux | [skills/work-countdown](skills/work-countdown) |
| 🏅 敲键成就徽章墙 (`key-badges`) | `KCS-KEY-BADGES` | 读取本地今日键鼠汇总与近 90 天历史，解锁 8 枚敲键成就勋章（百键起步 / 万键之王 / 七日连击 / 十万累计等），支持实拍猫咪与徽章墙导出（社区投稿 by 半夏） | Windows / macOS / Linux | [skills/key-badges](skills/key-badges) |
| 🍅 猫咪番茄钟 (`tomato-clock`) | `KCS-TOMATO-CLOCK` | 15 / 25 / 45 分钟三档番茄专注 + 5 分钟休息自动轮转，全面适配 v5.2.5 Skill API v2：关窗照常贴猫原生倒数与发光进度条、快捷暂停/继续、专注/休息桌宠动作与内置音效联动及战绩卡导出（社区投稿 by 半夏） | Windows / macOS / Linux | [skills/tomato-clock](skills/tomato-clock) |
| 🐟 摸鱼倒计时 (`slack-countdown`) | `KCS-SLACK-COUNTDOWN` | 下班秒级倒数 + 日薪按秒累加 + 0–100 摸鱼指数与战报 PNG，适配 `v5.2.5` 关窗原生下班倒数、工时发光进度条、已挣金额徽章与到点收工气泡（社区投稿 by 半夏） | Windows / macOS / Linux | [skills/slack-countdown](skills/slack-countdown) |
| 🥤 喝水久坐提醒 (`hydration-reminder`) | `KCS-HYDRATE` | 内置 20 种饮品图标与自定义容量、按体重估算目标、深浅色主题与分享图导出，适配 `v5.2.5` 底部发光进度条、免开窗 `+1` 记杯与宿主后台喝水 + 连续专注久坐起身双提醒（社区投稿 by YuS.） | Windows / macOS / Linux | [skills/hydration-reminder](skills/hydration-reminder) |
| 🎯 星轨弹珠台 2.0 (`starlight-pinball`) | `KCS-STARLIGHT-PINBALL` | 键鼠活跃实时充能起珠，伴随挂机与手动瞄准双玩法、4 大特色星盘、8 件可升级肉鸽遗物、实拍桌宠同色系主题与星环进化、贴猫 Skill Dock 实时战绩与头顶里程碑气泡及 960×640 战绩卡导出（社区投稿 by [@nix18](https://github.com/nix18)） | Windows / macOS / Linux | [skills/starlight-pinball](skills/starlight-pinball) |
| 🎄 猫咪圣诞树 (`cat-christmas-tree`) | `KCS-CAT-XMAS-TREE` | 380×470 雪夜桌面小挂件：3D 雪压圣诞树站在你正在养的猫右侧（实拍透明图），直接点树开关彩灯，关灯只压暗树与彩灯，灯态本地记忆并联动猫头顶气泡与贴猫 Dock（社区投稿 by 小白） | Windows / macOS / Linux | [skills/cat-christmas-tree](skills/cat-christmas-tree) |

## 如何使用

1. 将 KuroCat 更新至 **`v5.2.3+`**；
2. 打开 [kurocat.org/skills](https://kurocat.org/skills/) 复制任意技能码（例如 `KCS-DAILY-STATS`）；
3. 右键桌面小猫 → 切换到 **「互动」** 标签 → 点击 **`+ 添加技能`** → 粘贴技能码一键安装；
4. 打开技能开关即可持续运行，随时点击查看或生成高清战绩图。

## 技能投稿指南（GitHub / 腾讯云 CNB 均可）

支持通过以下任意一种渠道投稿，审核合入后会双向同步至官网 `kurocat.org/skills/`、腾讯云 CNB 镜像与 GitHub：

- **GitHub 投稿（国际主仓）**：Fork 本仓库，在 `skills/<skill-id>/` 下新增文件并发起 [Pull Request](https://github.com/qianyiai/KuroCat-Skills/pulls)；若只有创意或源码压缩包，也可以直接提 [Issue](https://github.com/qianyiai/KuroCat-Skills/issues)。
- **腾讯云 CNB 投稿（国内直连免梯子）**：Fork 独立技能库 [`cnb.cool/kurocat/KuroCat-Skills`](https://cnb.cool/kurocat/KuroCat-Skills) 并提交 [Pull Request](https://cnb.cool/kurocat/KuroCat-Skills/-/pulls)，或在 [CNB Issues](https://cnb.cool/kurocat/KuroCat-Skills/-/issues) 附上技能源码与说明。

### 投稿须遵循的规则与红线

1. **开源与安全红线（一票否决）**：
   - 采用 MIT 等开源协议，禁止提交混淆、加密或压缩后的不可读代码，须包含清晰的 `README.md` 隐私说明；
   - 严格纯离线零外网沙箱（`connect-src 'none'`），禁止 `fetch`、`XMLHttpRequest`、`WebSocket`、`EventSource`、`sendBeacon`、外链 `<script|link|iframe>`、`eval`、`new Function`、`__TAURI__`、`document.cookie`、`localStorage` / `sessionStorage`；
   - `icon.svg` 禁止包含 `<script>` 或 `on*` 事件属性；严禁记录按键内容、夹带广告或诱导打赏/付费。
2. **目录结构、命名与体积限制**：
   - 目录 `skills/<skill-id>/` 必须与 `manifest.id` 一致（`^[a-z0-9][a-z0-9-]{2,48}$`），包含 `manifest.json`、`icon.svg`、`index.html`、`style.css`、`skill.js`、`README.md`（并支持在 `index.html` 内联同目录额外 `./*.js` 与 `./*.css` 模块）；
   - 技能码 `code` 全局唯一，须符合 `^KCS-[A-Z0-9-]{3,32}$`（如 `KCS-DAILY-STATS`）；
   - `schemaVersion: 1`，`apiVersion: 1` 或 `2`（使用 v2 新增权限须设为 `apiVersion: 2`），标准 SemVer `version` 与 `minClientVersion`；
   - `index.html` 须显式引用 `./style.css` 与 `./skill.js`；单个打包产物上限 **2 MB**，单技能隔离存储上限 **512 KB**，支持 `media-src data: blob:` 离线轻量音效与紧凑迷你窗口（最低 `240×110`）。
3. **最小权限白名单（10 项）与桌面联动桥接 API（`KuroSkill v2`）**：
   - **基础与 v2 权限**：
     - `activity.daily_stats`：每日键鼠统计 + 实时脱敏手速/专注时长 `KuroSkill.activity.getLiveState()`（`keysLast10s / keysLast60s / cpm / activeSessionSecs / idleSecs`，绝不暴露按键内容）；
     - `pet.meta` / `pet.snapshot` / `pet.memory`：读取桌宠信息、实拍猫咪与只读陪伴里程碑 `KuroSkill.pet.getMemory()`；
     - `pet.react`（v2）：逗猫互动 `KuroSkill.pet.react(action, { durationMs? })`（`happy / cheer / wave / curious / doze / yawn / stretch / groom / knead / slow_blink / chin_scratch / tail_pat / purr / wake`）与内置提示音 `KuroSkill.pet.playSfx('chime'|'notice'|'alert'|'sneeze'|'meow'|'purr'|'land'|'click')`（带限流并遵守静音）；
     - `pet.reminder`：宿主托管后台提醒 `KuroSkill.reminder.set / list / remove / clear`（支持 `interval` 间隔、`daily` 每日定时、`focus_streak` 连续专注久坐、`idle` 发呆提醒与免打扰时段，**关闭窗口照常运行**，每技能最多 8 条）；
     - `system.status`（v2）：脱敏系统状态 `KuroSkill.system.getStatus()`（是否打游戏/数位板/手柄、发呆秒数、笔记本电量/充电状态、本地时分与星期）；
     - `storage.local`：512 KB 隔离存储 `KuroSkill.storage.get / set / remove / listKeys`；
     - `image.export`：导出/复制 PNG 图片；
     - `file.local`（v2）：用户亲手选择文件的导入/导出 `KuroSkill.file.pickText / saveText`（系统原生文件框，仅限 `txt/md/json/csv/tsv/yaml/yml/lrc`，上限 2 MB，不暴露磁盘完整路径）。
   - **免额外权限的桌面 HUD 联动 API**：
     - **猫头顶气泡**：`KuroSkill.bubble.show({ title, sub?, icon?, actionLabel?, accent?, ttlMs? })` / `KuroSkill.bubble.dismiss()`；
     - **贴猫 Skill Dock 实时挂件**：`KuroSkill.dock.set({ value, unit?, badge?, tooltip?, accent?, progress?, countdownTo?, quickAction? })` / `KuroSkill.dock.clear()`（支持底部发光进度条 `progress: 0..1` 与一键快捷操作按钮 `quickAction`——绑定 `counter` 托管计数器后**关掉大窗口也能直接在猫旁点一下 +1 并逗猫庆祝**，窗口开启时同步派发 `KuroSkill.on('dock-action', ...)`）。
4. **提交前本地自检**：
   ```bash
   node scripts/build-skills.mjs --check
   npm run build
   ```
   确认零报错后，在 PR / Issue 中附上功能简介、截图及权限说明即可。

## 🤝 社区贡献者 (Contributors)

感谢以下社区开发者为 KuroCat 开放技能生态贡献开源技能与创意！

- **[@mizyukuatu](https://github.com/mizyukuatu)** — 首个社区投稿开源技能 **💰 今日工资 (`KCS-SALARY`)**（[#1](https://github.com/qianyiai/KuroCat-Skills/issues/1) · [#11](https://github.com/qianyiai/KuroCat-Skills/pull/11) · [mizyukuatu/kurocat-salary](https://github.com/mizyukuatu/kurocat-salary)）
- **[@yushuaige](https://github.com/yushuaige)（玉帅）** — 社区投稿开源技能 **💧 猫猫催水 (`KCS-WATER-REMIND`)**（[#2](https://github.com/qianyiai/KuroCat-Skills/pull/2) · [#10](https://github.com/qianyiai/KuroCat-Skills/pull/10) · [#14](https://github.com/qianyiai/KuroCat-Skills/pull/14)）
- **[@Hxc0815](https://github.com/Hxc0815)（老吴）** — 社区投稿开源技能 **⏰ 下班倒计时 (`KCS-WORK-COUNTDOWN`)**（[#3](https://github.com/qianyiai/KuroCat-Skills/pull/3)）
- **[半夏](https://cnb.cool/banxia.abc)** — 社区投稿开源技能 **🏅 敲键成就徽章墙 (`KCS-KEY-BADGES`)**、**🍅 猫咪番茄钟 (`KCS-TOMATO-CLOCK`)**、**🐟 摸鱼倒计时 (`KCS-SLACK-COUNTDOWN`)**、**🧳 猫猫旅行记 (`KCS-TRAVEL-CAT`)**（[CNB PR #1](https://cnb.cool/kurocat/KuroCat-Skills/-/pulls/1)）
- **YuS.** — 社区投稿开源技能 **🥤 喝水久坐提醒 (`KCS-HYDRATE`)**（[CNB Issue #7](https://cnb.cool/kurocat/KuroCat-Skills/-/issues/7)）
- **[@nix18](https://github.com/nix18)（NanamiAshimato / 康宇佳）** — 社区投稿开源技能 **🎯 星轨弹珠台 2.0 (`KCS-STARLIGHT-PINBALL`)**（[#6](https://github.com/qianyiai/KuroCat-Skills/pull/6) · [#9](https://github.com/qianyiai/KuroCat-Skills/pull/9) · [KuroCat#274](https://github.com/qianyiai/KuroCat/pull/274)）
- **小白** — 社区投稿开源技能 **🎄 猫咪圣诞树 (`KCS-CAT-XMAS-TREE`)**
