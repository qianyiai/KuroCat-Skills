# 双猫你画我猜 · Dual-Cat Paint & Guess (`dual-paint-guess` · `KCS-DUAL-PAINT-GUESS`)

> 适配 **KuroCat Skills API v3.1** 的联机共玩技能（适用客户端 `v5.2.7+`），MIT 开源协议，纯本地零外网沙箱运行。

## 玩法亮点 · Features

- **20 Hz 笔画坐标流实时同步**：画手在画布上落笔，笔画增量为紧凑坐标包（`{t:'pg_s', r, b:[...]}`，单包数十字节），令牌桶节流合并后以 20 Hz 增量推送，对端画布实时复现每一笔。
- **题库编号选词（陌生人房零自由文本）**：内置 48 题编号题库。画手从 3 个候选词中点选 1 个开始作画；猜手只收到 3 个编号选项，点击编号作答。所有联机数据仅含数字、短 ASCII 枚举与 `#RRGGBB` 颜色，陌生人房 100% 合规。
- **猜对双猫同步欢呼**：猜手答对瞬间，两端同时触发 `pet.react('cheer')` + `playSfx('chime')`、猫头像开心弹跳、桌面气泡与真实猫爪图层欢呼动画，并自动交换出题方进行下一局。
- **真实 2D/3D 猫头像与手臂贴图**：通过 `visit.getRoom()` 与 `pet.getMeta()` 读取双方 `avatarDataUrl` 与 `pawDataUrl`，真实头像展示在玩家卡片，真实猫爪用于落笔/欢呼动画。
- **一键邀请与免预装加入**：串门中点击「🎨 邀请好友画猜」调用 `visit.invite()`，好友未安装时由宿主自动弹出 SHA-256 校验的一键安全安装卡片。
- **猫语气泡、加好友与自由聊天**：4 种合规预设气泡（`hi` / `cute` / `coffee` / `bye`）经 `visit.sendBubble({ presetId })` 发送；`visit.requestFriend()` / `visit.acceptFriend()` 解锁好友自由聊天（仅 `freeChatUnlocked === true` 时显示输入框）。
- **单人 AI 陪画兜底**：未进入串门房间或对方离开时，可随时与本地 AI 陪画一起猜词。
- **本地战绩与音效**：胜负与静音偏好仅保存在 `storage.local`；画笔沙沙声与猜对和弦由离线 Web Audio 合成。

## 权限说明 · Permissions

| 权限 | 用途 |
| --- | --- |
| `visit.coop` | 获取串门房间与双方头像/猫爪贴图、邀请好友、同步笔画与猜测、预设气泡、加好友 |
| `pet.meta` | 读取本机猫咪昵称、品种、`avatarDataUrl` 与 `pawDataUrl` |
| `pet.react` | 猜对时触发猫咪开心/欢呼反应与提示音效 |
| `storage.local` | 本地保存累计对错战绩与静音偏好（≤ 512 KB） |

## 本地双开自测 · Local Dev Testing

```bash
# 浏览器双窗口联机模拟器（自动校验 4KB / 20Hz / 陌生人防自由文本规则）
npm run dev -- dual-paint-guess

# 或通过 KuroCat 桌面端直接加载本地技能目录
KuroCat.exe --dev-skill ./skills/dual-paint-guess
```

## 安全与隐私 · Safety

- 沙箱内零直连外网：无 `fetch` / `XMLHttpRequest` / `WebSocket` / `eval` / `localStorage` 与外链资源；
- 零按键内容记录，不读取窗口标题与磁盘路径；
- 陌生人房间严禁自由文本：所有 `visit.send` 与 `visit.invite` 负载仅含数字、短 ASCII 枚举与坐标数组；
- 单包均远小于 4096 B，发送频率 ≤ 20 Hz。

## 协议速查 · Wire Protocol

| 包 | 方向 | 说明 |
| --- | --- | --- |
| `pg_start` | 房主 → 访客 | 开局通告 |
| `pg_d` | 画手 → 猜手 | 选词结果 `{w: 词编号, c: 1 房主/0 访客, g: 三个候选编号}` |
| `pg_s` | 画手 → 猜手 | 笔画增量批次（`b` 为 `{k:'b'/'m'/'e', x, y, z, h}` 数组） |
| `pg_c` | 画手 → 猜手 | 清空/撤销后的全量画板快照 |
| `pg_g` | 猜手 → 画手 | 猜测编号 `{w, t2}` |
| `pg_y` / `pg_n` | 画手 → 猜手 | 猜对 / 猜错反馈 |
| `pg_next` | 任一方 → 对方 | 下一局通告 `{r, t3: 下一位画手是否为本方}` |
| `pg_em` | 双向 | 合规猫语气泡短枚举 |

## 许可 · License

MIT License.
