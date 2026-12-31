# 越南赛马棋 3D · Cờ cá ngựa · Horse Race Ludo

> 社区创作：[@shinbukaiyu](https://github.com/shinbukaiyu) ｜ MIT ｜ KuroSkill API v3 ｜ `KCS-CO-CA-NGUA` ｜ 2–4 猫联机 + 电脑补位

「Cờ cá ngựa」是越南家喻户晓的赛马棋，玩法接近飞行棋。

## 玩法

- 掷出 **1 或 6** 才能让马出厩；绕场一圈后进入同色通道，**点数正好**才能到终点。
- 正好走到对手马所在的格子，就把它踢回马厩；不能越过其他马。
- **快速局**：第一匹马到终点即胜。**经典局**：四匹马全部到终点。
- 可选 6 种道具：重掷、疾风靴、跨栏、护盾、闪电、换位。
- 单人可对战 1–3 个电脑。

## 联机

- 支持 2–4 猫，空位可由电脑补上（`createLobbyRoom({ capacity: 4 })`、`joinRoomCode`、`invite`）。
- 房主计算规则，其他人只发送操作请求；房主会校验发送者 `fromUid`，不能替别人走棋。
- 每回合 45 秒，超时由电脑代走；掉线后电脑接管，回来后继续原座位。房主离开则本局结束。
- 每位玩家可各自选择越南语、英语或中文。

## 权限与隐私

| 权限 | 用途 |
|---|---|
| `visit.coop` | 传输骰子、走棋、颜色、就绪状态。只有数字与短 ASCII 代码，**不发送昵称或自由文本** |
| `pet.meta` | 显示玩家名字和头像 |
| `pet.react` | 获胜时让自己的猫欢呼 |
| `storage.local` | 音量、语言、开局偏好 |

不直接访问网络，不读取按键内容、窗口标题或磁盘。

## 合规声明

绿色休闲游戏，完全免费。不涉及赌博、押注、充值、提现、筹码或任何付费道具。游戏内规则页也有相同说明。

## 文件

- `skill.js`：游戏代码，由 `src/` 编译（JSX 转普通 JS），**未压缩、未混淆**
- `src/`：原始源码（规则 `engine.js`、联机 `ban.js`、3D 棋盘 `Ludo3D.jsx`、三语文案 `i18n.js`）
- `vendor.js`：未压缩的 React、ReactDOM、three.js（均为 MIT）
- `images.js`、`fonts.css`：内嵌图片、马模型和字体（Baloo 2、Paytone One，SIL OFL 1.1）
- 音效与背景音乐由 WebAudio 实时合成，没有音频文件

## English

Vietnamese ludo-style horse race in 3D for 2–4 cats, with bots for empty seats and solo play. Host-authoritative, 45 s turns, bot takeover on disconnect. Only numbers and short ASCII codes are sent. Free, no betting, no purchases.
