# KCS-SALARY · 今日工资（纯插件版 v2.5.3）

> 不改动 KuroCat 客户端本体，只作为技能安装：`KCS-SALARY`。
> 全部逻辑跑在技能自己的窗口里，通过官方技能 API（`window.KuroSkill`）读写本机数据。需要 KuroCat **v5.2.5+**（API v2）。

## 功能

- **按秒计薪**：日薪 / 月薪，自定义上下班时间、午休不计薪、加班倍率、发薪日、工作日。
- **工资面板**：实时金额、状态、下班倒计时、上班进度条、时薪、本月累计、距发薪日、今日日薪、心愿进度、轮换毒鸡汤，顶部实时拍下你正在养的猫。
- **猫头气泡**：设置里可选「关闭 / 每 30 分钟 / 每小时 / 每 2 小时」弹一次气泡，显示当前金额 + 状态 / 今日进度 + 下班倒计时；赚到心愿礼物时也会弹气泡（可开关）。
- **铭牌进度条**：调用 `dock.set({ value, unit, progress, accent, tooltip })`，键盘下方铭牌显示「¥金额 + 状态」+ **原生 2px 进度条**（`progress` 取 0..1，每秒推送），切主题即时换色；最小化窗口后仍持续刷新。
- **主题**：lime / sunset / violet 三套配色，点面板里的色点即可切换并持久化。
- **纯离线**：不联网，配置只写在本机技能存储里。

## 安装 / 打开

1. KuroCat 里：右键小猫 → 插件中心 → 技能 → 今日工资（首次可「+ 添加技能」或粘贴技能码 `KCS-SALARY`）。
2. 面板里点「设置」改工资参数，改完立即生效。
3. 铭牌：技能运行过一次后，菜单里会出现「底部铭牌常驻」，打开即可在键盘下方常驻显示。

## 与原版客户端的能力边界

本技能**只使用**官方公开 API：`activity.*`、`pet.getMeta/captureSnapshot`、`storage.*`、`image.copyPng`、`window.openSource`、`dock.set/clear`（含 `progress` / `countdownTo`，5.2.5+）、`bubble.show/dismiss`。

因此：

- ✅ 工资面板、铭牌金额 + 状态 + 原生进度条、气泡提醒、主题、参数设置；
- ❌ **不能**创建独立浮窗 / 自由拖动气泡；
- ❌ **不能**往右键菜单里添加自定义开关；
- ⚠️ 技能窗口关闭后页面销毁，铭牌停止刷新（最小化窗口可以继续刷新）；进度条的高度、位置由宿主样式决定，插件只能控制进度值。

需要以上能力，必须修改 KuroCat 宿主（`src-tauri` + `src/skillHostMain.ts` 等），那就不是“纯插件”了。

## 数据

- 技能存储：`%APPDATA%\kuro-cat-pet\skills\storage\salary-report.json`
- 技能包：`skills/packs/salary-report.kcskill.json`（由 `scripts/build-skill-pack.mjs` 生成）

## 开发

```bash
node scripts/build-skill-pack.mjs      # 把 skills/salary-report 打包成 .kcskill.json
node scripts/deploy-skill.mjs          # 安装到本机 %APPDATA%\kuro-cat-pet\skills
```