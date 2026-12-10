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
| 💰 今日工资 (`salary-report`) | `KCS-SALARY` | 按秒实时跳动的桌面工资条，支持实时抓拍当前猫咪、日薪/月薪与午休加班倍率、心愿单进度与 3 套主题配色（社区投稿 by [@mizyukuatu](https://github.com/mizyukuatu)） | Windows / macOS / Linux | [skills/salary-report](skills/salary-report) |
| 💧 喝水提醒 (`water-reminder`) | `KCS-WATER-REMIND` | 一张浅色补水卡，把你在养的猫和今天的喝水进度摆在一起：250 ml 一杯、每日目标可调、六组随机催水文案，达标后猫猫自动下班不再催，还能导出带水杯的补水海报（社区投稿 by [@yushuaige](https://github.com/yushuaige)） | Windows / macOS / Linux | [skills/water-reminder](skills/water-reminder) |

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
   - 目录 `skills/<skill-id>/` 必须与 `manifest.id` 一致（`^[a-z0-9][a-z0-9-]{2,48}$`），包含 `manifest.json`、`icon.svg`、`index.html`、`style.css`、`skill.js`、`README.md`；
   - 技能码 `code` 全局唯一，须符合 `^KCS-[A-Z0-9-]{3,32}$`（如 `KCS-DAILY-STATS`）；
   - `schemaVersion: 1`、`apiVersion: 1`，标准 SemVer `version` 与 `minClientVersion`（如 `5.2.3`）；
   - `index.html` 须显式引用 `./style.css` 与 `./skill.js`；单个打包产物上限 **512 KB**，单技能隔离存储上限 **64 KB**。
3. **最小权限白名单**：仅可按需申请 `activity.daily_stats`、`pet.snapshot`、`pet.meta`、`storage.local`、`image.export`、`pet.reminder`（将在客户端详情页公示给用户）。
4. **提交前本地自检**：
   ```bash
   node scripts/build-skills.mjs --check
   npm run build
   ```
   确认零报错后，在 PR / Issue 中附上功能简介、截图及权限说明即可。

## 🤝 社区贡献者 (Contributors)

感谢以下社区开发者为 KuroCat 开放技能生态贡献开源技能与创意！

- **[@mizyukuatu](https://github.com/mizyukuatu)** — 首个社区投稿开源技能 **💰 今日工资 (`KCS-SALARY`)**（[#1](https://github.com/qianyiai/KuroCat-Skills/issues/1) · [mizyukuatu/kurocat-salary](https://github.com/mizyukuatu/kurocat-salary)）
- **[@yushuaige](https://github.com/yushuaige)** — 社区投稿开源技能 **💧 喝水提醒 (`KCS-WATER-REMIND`)**（[yushuaige/KuroCat-Skills](https://github.com/yushuaige/KuroCat-Skills/tree/feat/skill-water-reminder/skills/water-reminder)）
