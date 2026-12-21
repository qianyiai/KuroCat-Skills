# 双猫聊天记录 · Dual-Cat Chat Log (`dual-chat-log` · `KCS-DUAL-CHATLOG`)

> KuroCat Skills API v3.1 双猫联机共玩技能（`category: coop`，适用客户端 `v5.2.7+`，MIT 开源，沙箱内零直连外网）。
> 作者：FgFvl

## 玩法简介 · What it does

给串门好友用的**聊天记录本**：头顶气泡几秒就消失？这个技能把双方说过的话按时间顺序留下来。

- **双方同步记录**：两个人都装了这个技能并在串门房间里时，在面板底部输入文字发送，两边面板会实时出现同一条记录，并按时间顺序保存（最多 160 条，存在本机隔离存储，重启 KuroCat 后仍在）。
- **照旧会弹气泡**：发送时默认同时在双猫头顶弹一条气泡（可在底部勾掉「发送时同时在双猫头顶弹气泡」），喜欢看气泡的不会少。
- **陌生人房合规**：陌生人串门时只显示 6 个官方预设短语按钮（点了只会弹气泡，不写入记录、不发自由文字）；互加好友（`freeChatUnlocked`）后自动解锁自由文字聊天与记录。
- **真实头像与昵称**：顶部展示双方 2D/3D 真实头像（`avatarDataUrl`）与昵称，发消息时全用文本节点渲染。
- **一键邀请**：点击「💌 邀请好友一起记」通过宿主 `visit.invite()` 邀请当前房间的好友；对方没装这个技能时，宿主会自动弹出带校验的一键安装卡。
- **加好友入口**：陌生人房里提供「⭐ 加为好友 / ⭐ 同意好友申请」按钮（`visit.requestFriend()` / `visit.acceptFriend()`）。
- **一键清空**：点两次「🧹 清空」即可清除本机保存的聊天记录（不影响对方）。

> 说明：受 Skills API 沙箱限制，技能无法读取宿主自带的「联机气泡聊天」内容；本技能的记录来自**本技能面板里发送/接收的文字**。

## 权限声明与用途 · Permissions

| 权限 | 用途 |
| --- | --- |
| `visit.coop` | 双人联机：读取当前房间（`getRoom`）、邀请（`invite`）、收发聊天消息（`send` / `on('msg')`）、预设气泡（`getPresets` / `sendBubble`）、好友申请（`requestFriend` / `acceptFriend`） |
| `pet.meta` | 读取双方猫咪头像 `avatarDataUrl` 与昵称（`getMeta` / `pet-changed`） |
| `pet.react` | 收发消息时让桌面小猫做开心反应（`pet.react('happy')`，已做 1.3s 节流） |
| `storage.local` | 在本机隔离存储（512 KB 限额内）保存最近 160 条聊天记录与气泡开关，不写系统其他位置 |

不申请其他权限；不记录任何按键内容，不读写任何文件，不在陌生人房发送自由文本。
沙箱内无直连网络、无外链脚本样式、无本地浏览器存储接口调用；聊天文字仅经 KuroCat 宿主安全中继发往当前串门好友。

## 本地开发与自测 · Local test

```bash
# 1) 浏览器双开联机模拟器（Host + Guest 双窗，含陌生人合规校验、4KB/20Hz 限制、延迟模拟）
npm run dev -- dual-chat-log

# 2) 或桌面端直接加载本地技能目录（加 --dev-skill 热重载）
KuroCat.exe --dev-skill ./skills/dual-chat-log

# 3) 打包前校验（全部技能 0 报错通过）
node scripts/build-skills.mjs --check
npm run build
```

### 自测步骤

1. 进入串门房间（联机 → 好友 → 敲门 / 盲盒匹配；联机模拟器里选 `dual-chat-log` 即可双窗）。
2. **陌生人房**：底部只有预设短语按钮和「⭐ 加为好友」，点预设只能弹气泡、不写记录。
3. 互加好友（或模拟器点 `requestFriend` / `acceptFriend`）后：输入框出现，发一条消息 → 两边记录同步出现并自动滚到底。
4. 关掉面板再打开：记录仍在（`storage.local` 持久化）；点两次「🧹 清空」可清除。

## 文件结构

| 文件 | 说明 |
| --- | --- |
| `manifest.json` | 技能清单（`schemaVersion: 1` / `apiVersion: 3` / `minClientVersion: "5.2.7"` / `window.mode: "panel"`） |
| `icon.svg` | 内联矢量图标（无脚本/无外链） |
| `index.html` | 入口页面（引用 `./style.css` 与 `./skill.js`，打包时自动内联） |
| `style.css` | 暖色手账纸质风格样式 |
| `skill.js` | 逻辑实现（纯原生 JS，无依赖、无压缩混淆） |
| `README.md` | 本说明 |
