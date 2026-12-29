# KuroCat Skills API v4 开发者指南（原生桌宠场景完全平权能力集）

> **适用客户端版本**：**KuroCat `v5.2.8+`**（`apiVersion: 4`，100% 向后兼容 API v1 / v2 / v3 技能）
> **核心模式**：`window.mode: "pet-scene"`（三明治三层桌宠实景舞台）

---

## 1. API v4 核心升级总览

API v4 在保持 `<iframe sandbox="allow-scripts">` 强沙箱隔离与受控宿主桥接联网底线的前提下，把 Skill 权限提升到与原生单机钓鱼 **100% 同等能力**：

| 新增能力 | 权限 / 窗口模式 | 解决的原生痛点 |
| --- | --- | --- |
| **桌面三明治三层舞台** | `window.mode: "pet-scene"`（需 `pet.stage`） | 技能直接挂载在主桌宠 `#pet-stage` 内：**Layer 0 背景画布（活体猫后）** + **Layer 1 真实 3D/2D 活体桌宠** + **Layer 2 透明前景沙箱 iframe（活体猫前）**，实现真正前后景遮挡、零双窗 Z 序闪烁、同窗拖动 |
| **实时桌宠锚点 & 取景控制** | `pet.stage` | `stage.acquire({ hideHindPaws, catOffsetY, camAnchor, orbitAzimuth, orbitElev, renderScaleMul })`、`stage.setSceneFraming()`、`stage.getPetAnchors()` / `stage.subscribeAnchors(true)`、`stage.presentBackdrop(canvas)`（零拷贝 `ImageBitmap` GPU 帧交换）、`stage.startDrag()`、`stage.setVisualBounds()`、`stage.openContextMenu()` |
| **原生鱼缸互通** | 新增权限 `aquarium.sync` | `KuroSkill.aquarium.getState()` / `setEnabled()` / `toggle()` / `reportCatch(ev)` / `on('changed')` —— 钓起活鱼直接弹出原生选择卡并「噗通进缸」 |
| **原生猫条袋与实时喂猫** | 新增权限 `pet.treat` | `KuroSkill.treat.getBag()` / `add({ flavor, count })` / `startFeeding(flavor)` / `on('changed' \| 'finished')` —— 渔获换猫条并直接切入主桌宠喂猫条，喂完自动回到技能并触发 `treat:finished` 返幸运杆 |
| **永久皇冠饰品奖励** | 新增权限 `pet.cosmetics` | `KuroSkill.cosmetics.getState()` / `unlockCrown('gold' \| 'diamond')` / `setCrownVisible(variant, wear)` / `showCrownChoice(...)` —— 解锁并永久佩戴到活体桌宠头顶，跨重启持久化 |
| **音频静音同步 & 专注键鼠计数** | `pet.meta` & `pet.events` | `pet.getMeta()` 新增 `soundMuted`、`soundVolume`、`hasCustomHeadAccessory`；`pet.on('inputTick')` 推送脱敏键鼠计数（键盘+鼠标，自动避开密码框与修饰键）；`pet.on('displaySleep')` 推送息屏通知 |

---

## 2. 新增权限清单（`apiVersion: 4`）

| 权限名 | SDK 命名空间 | 安全边界 |
| --- | --- | --- |
| `aquarium.sync` | `KuroSkill.aquarium.*` | 仅允许上报白名单活鱼物种、`cm ∈ [5, 500]`、`quality ∈ 0..3`；由宿主执行原生鱼缸入缸与重复换猫条逻辑 |
| `pet.treat` | `KuroSkill.treat.*` | `treat.add` 带 600ms 限流与单次 `1..5` 上限；`startFeeding` 自动校验非猫皮肤并安全暂退技能、喂完自动恢复 |
| `pet.cosmetics` | `KuroSkill.cosmetics.*` | 仅操作官方皇冠解锁/佩戴状态与原生 `pet-overlay` 弹窗，不暴露用户衣柜文件或自定义 GLB |

---

## 3. `window.mode: "pet-scene"` 极简范例

```json
{
  "schemaVersion": 1,
  "id": "my-pet-scene",
  "code": "KCS-MY-SCENE",
  "version": "1.0.0",
  "apiVersion": 4,
  "minClientVersion": "5.2.8",
  "permissions": [
    "pet.stage", "pet.pose", "pet.overlay", "pet.events", "pet.react",
    "pet.meta", "storage.local", "aquarium.sync", "pet.treat", "pet.cosmetics"
  ],
  "window": { "mode": "pet-scene", "width": 440, "height": 440, "resizable": false }
}
```

```js
const init = await KuroSkill.ready();
await KuroSkill.stage.acquire({
  restoreOnRelease: true,
  hidePeripherals: true,
  hideHindPaws: true,
  catOffsetY: -44,
  camAnchor: [0.02, 0.72, 0.36],
  renderScaleMul: 0.96,
});
await KuroSkill.stage.subscribeAnchors(true);

// 每帧把背景画布零拷贝送到活体猫背后，前景直接画在透明 iframe 上！
await KuroSkill.stage.presentBackdrop(bgCanvas);
```
