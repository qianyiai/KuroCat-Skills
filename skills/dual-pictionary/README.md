# 双猫你画我猜 · Dual-Cat Pictionary (`dual-pictionary` · `KCS-DUAL-PICTIONARY`)

> 作者：**堺涟** · 视觉风格：**卡通** · 协议：**MIT**
> 适配 **KuroCat Skills API v3.1**（客户端 `v5.2.7+`，`apiVersion: 3`），`manifest.category = "coop"`，装好即进「联机技能广场」。

一只猫画，一只猫猜。两边都是真的猫：各自宿主提供的 **2D/3D 头像**与**猫爪手臂贴图** 1:1 上桌，画笔就是画画那一方自己的猫爪。

## 功能亮点 · Features

- **20 Hz 笔画坐标流**：所有笔迹先落本地，再以 ≤ 20 Hz（实现上 18 Hz）的整数坐标包 `dp_pts`（0–1000 归一化、单包 ≤ 48 个点）推给对面，双端画布逐段增量绘制，不卡笔、不抖线。
- **题库编号选词，陌生人房零自由文本**：内置 36 词题库（简单 / 进阶 / 脑洞三档）双端一致，出题方只发送**题号哈希**，猜画方只回**题目编号**。全链路只有整数、布尔与短 ASCII 枚举，100% 通过陌生人房防私聊校验。
- **卡通猫爪执笔**：`pawDataUrl` 化作画笔指针跟着落笔点走，猜画方看到的是**对面那只爪子**在画；头像来自 `avatarDataUrl`，换皮肤、换 3D 模型都会跟着变。
- **猜对双猫同步欢呼**：宿主猫咪 `cheer` 动画 + `chime` 音效 + 桌面气泡 + 画布彩纸 + 五声音阶上行；两端各自触发，所以「同步欢呼」。
- **5 轮合作计分 / 90 秒倒计时 / 无死锁角色轮换**：出题权由「回合号 + `room.role`」确定性推导，双端不需要协商，掉包也不会互相等死；`dp_next` 幂等推进。
- **单人「猫猫猜画」陪练**：没在串门房间也能自己画，猫猫按墨水量逐步猜（最多 3 次），本地记录最佳合作轮数。
- **一键邀请 + 对方免预装**：串门中点「🎮 邀请好友共画」，对方未安装本技能也会收到 SHA-256 校验的一键安全安装卡片。

## 最小权限 · Permissions

```json
["visit.coop", "pet.meta", "pet.react", "storage.local"]
```

| 权限 | 用途 |
| --- | --- |
| `visit.coop` | 房间快照、邀请 / 接受 / 拒绝、`send`（≤4 KB / ≤20 Hz）、`sendBubble` 预设猫语、`exit` |
| `pet.meta` | 读取双方真实 `avatarDataUrl` 头像与 `pawDataUrl` 猫爪贴图 |
| `pet.react` | 猜对时 `react('cheer')` + `playSfx('chime')` |
| `storage.local` | 仅存本地战绩（局数 / 累计猜对 / 最佳轮数 / 静音开关），≤ 512 KB |

> 说明：`visit.setPeerPose()` 需要额外声明 `pet.pose`。本技能坚持 4 项最小权限，因此默认不驱动来访 Guest 猫；若你 fork 后把 `pet.pose` 加进 `permissions`，`celebratePeerPose()` 会自动生效（代码里已按权限探测降级）。

## 联机协议（全部走宿主安全中继，零直连外网）

| 类型 | 载荷示例 | 含义 |
| --- | --- | --- |
| `dp_hello` | `{t:'dp_hello', v:1}` | 握手 |
| `dp_pick` | `{t:'dp_pick', r:2, h:48123}` | 出题方选定词卡，只回题号哈希（≤5 位数字） |
| `dp_begin` | `{t:'dp_begin', r:2, n:7, c:1, z:1}` | 一笔开始（颜色 / 粗细索引） |
| `dp_pts` | `{t:'dp_pts', r:2, n:7, p:[412,308,418,311]}` | 笔画坐标（0–1000 整数，最多 48 点 / 包） |
| `dp_end` | `{t:'dp_end', r:2, n:7}` | 一笔结束 |
| `dp_undo` / `dp_clear` | `{t:'dp_undo', r:2, n:7}` | 撤销 / 清空 |
| `dp_guess` | `{t:'dp_guess', r:2, w:15}` | 猜画方提交题目编号 |
| `dp_ok` / `dp_no` | `{t:'dp_ok', r:2, w:15}` | 出题方裁决 |
| `dp_tick` / `dp_time` | `{t:'dp_tick', r:2, s:64}` | 倒计时同步 / 超时揭晓 |
| `dp_next` / `dp_reset` | `{t:'dp_next', r:2, to:3}` | 幂等推进 / 再来一局 |
| `dp_exit` | `{t:'dp_exit', v:1}` | 离开画桌 |

所有字符串值仅为短 ASCII 枚举（`dp_*`、`pictionary`），数字全部 < 6 位，数组长度 ≤ 96，嵌套深度 1。

## 隐私说明 · Privacy

- **不联网**：技能运行在 `iframe sandbox="allow-scripts"` + `connect-src 'none'` 的宿主沙箱内，代码中不存在 `fetch` / `XMLHttpRequest` / `WebSocket` / `EventSource` / `sendBeacon`，不加载任何外链脚本、样式、字体或图片。联机流量只在宿主 `visit.coop` 安全中继里流转。
- **不采集**：不请求 `pet.events` / `pet.rhythm` / `activity.daily_stats`，不读取按键内容、窗口标题、剪贴板与文件。仅通过 `pet.meta` 读取**当前正在养的这只猫**的名称与头像 / 猫爪贴图，用于在画桌上把两只猫画出来。
- **不落盘到外部**：持久化只写宿主隔离存储 `storage.local`（键 `dual_pictionary_v1`），内容仅 `{games, correct, best, muted}` 四个数字/布尔，≤ 512 KB，可随技能卸载清除；不使用 `localStorage` / `sessionStorage` / `document.cookie`。
- **陌生人不泄露信息**：陌生人房内全链路只有整数与短 ASCII 枚举（`dp_*`、`pictionary`），选题只发题号哈希，猜画只发题目编号，气泡只走宿主预设 `sendBubble({ presetId })`，**零自由文本**，无法用于传话或私聊。
- **无广告无打赏**：不含任何推广、外链跳转、诱导付费或统计埋点。

## 安全红线自检

- ✅ 无 `fetch` / `XMLHttpRequest` / `WebSocket` / `EventSource` / `sendBeacon`
- ✅ 无 `eval` / `new Function` / `__TAURI__` / `document.cookie`
- ✅ 无 `localStorage` / `sessionStorage`，持久化只走 `KuroSkill.storage`
- ✅ 无任何外链 `<script>` / `<link>` / `<iframe>`、无外链字体与图片；音效全部 WebAudio 现场合成
- ✅ 不读取任何按键内容与窗口标题；不请求 `pet.events` / `pet.rhythm`
- ✅ 陌生串门房零自由文本：气泡只用 `visit.sendBubble({ presetId })`
- ✅ 单包 ≤ 2 MB（实测约 66 KB），本地存储 ≤ 512 KB

## 本地自测 · Local Dev Testing

```bash
# 双窗口联机模拟器：自动校验 4KB / 20Hz / 陌生人防私聊，并带真实 avatarDataUrl / pawDataUrl
npm run dev -- dual-pictionary

# 桌面端直接加载本地技能目录
KuroCat.exe --dev-skill ./skills/dual-pictionary

# 构建自检（0 报错才算过）
node scripts/build-skills.mjs --check
npm run build
```

浏览器沙盒里可开两个窗口分别当 host / guest，试试：选词 → 画几笔 → 对面按编号猜中 → 两端同时彩纸 + 宿主猫欢呼。

## 目录结构

```
skills/dual-pictionary/
├── manifest.json   # schemaVersion 1 / apiVersion 3 / minClientVersion 5.2.7 / panel
├── icon.svg        # 卡通猫爪握笔（无 script / 无 on* / 无外链）
├── index.html      # 显式引用 ./style.css 与 ./skill.js
├── style.css       # 奶油纸张 + 粗描边 + 贴纸投影的卡通风
├── skill.js        # 联机桥接、20 Hz 坐标流、题库、单人 AI、庆祝特效
└── README.md
```

## 致谢 · Credits

- API v3.1 联机桥接与工程结构参考官方范例 [`skills/dual-gomoku`](https://cnb.cool/kurocat/KuroCat-Skills/-/tree/main/skills/dual-gomoku)。
- 玩法、题库、坐标流协议、单人陪练与卡通视觉由 **堺涟** 设计与实现，以 MIT 协议开源。
- KuroCat 桌面小黑猫 © 谦一 / KuroCat 项目，本项目为其技能生态的第三方作品。
