# 打字热力战绩（`KCS-TYPING-HEATMAP`）

面向 **KuroCat v5.2.7+（Skills API v3.1）** 开发的纯本地零外网打字热力图与效率战绩插件（MIT 开源协议）。

## 功能亮点
- **104 键全尺寸打字热力图（日 / 周 / 月）**：融合宿主 `activity.daily_stats` 全天精确键鼠总数与 `pet.events`（`keyPulse`）左右手 8 分区脉冲权重，呈现 6 阶热力渐变键盘与右下角鼠标点击胶囊；支持 `✔ 显示数字` 开关、单键悬停精确次数与占比气泡，以及最热键与左右手比例统计。
- **双榜合一「排行榜」**：同屏展示当前日/周/月周期的 **🔥 高频键位 Top 12**（带占比进度条）与 **📅 近 90 天巅峰日榜**（点击任意日期直接跳转回看）。
- **「猫咪战绩」与高清分享海报**：支持桌面猫咪三姿势实拍（当前 / 累瘫 / 开心）、24 小时键鼠效率曲线、手动下班打卡、4 套配色主题（清新翠绿 / 薰衣草紫 / 奶油暖琥珀 / 暗夜极客），以及一键复制或保存 `1440×1080` 高清键盘热力战绩海报。

## 权限用途与安全隐私声明

本技能严格运行在 `connect-src 'none'` 离线沙箱中，无任何网络请求与第三方外部依赖：

| 权限 | 用途说明 |
| :--- | :--- |
| `pet.events` | 订阅脱敏的左右手 8 分区敲键脉冲（`keyPulse`，无原始键码与字符）及密码框隐私保护状态（`privacyChanged`），聚焦密码框时自动暂停。 |
| `storage.local` | 本地持久化近 90 天 8 分区敲键权重与主题/周期/显示数字偏好（总占用远低于 512 KB 上限）。 |
| `activity.daily_stats` | 读取宿主 Rust 内核聚合的每日/近 90 天每小时键鼠总次数与下班打卡状态。 |
| `pet.snapshot` / `pet.meta` | 实拍当前桌面猫咪形象并监听换猫事件，用于战绩展示与高清分享海报合成。 |
| `image.export` | 将本地 Canvas 绘制的 `1440×1080` 高清热力战绩海报复制到剪贴板或保存为 PNG。 |

## 本地开发与自测

```bash
# 1. 网页沙盒预览
npm run dev -- typing-heatmap

# 2. KuroCat 桌面端目录侧载实测
KuroCat.exe --dev-skill /path/to/KuroCat-Skills/skills/typing-heatmap

# 3. 静态安全审计与打包校验
node scripts/build-skills.mjs --check --only=typing-heatmap
npm run build
```
