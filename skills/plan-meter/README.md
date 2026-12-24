# 猫咪额度表 · Plan Meter

MIT © hannibal-dragon · KCS-PLAN-METER · KuroCat 5.2.7+ · API 3 · panel

在一个窗口查看 Claude CLI、ZCode 与 Codex 的额度。界面为中文。默认按 GLM、GLM、ChatGPT 排列，这些是预设，不证明实际路由。默认分开显示。明确标记共用同一 GLM 套餐时，Claude CLI 和 ZCode 只显示一份余额。

## 使用

1. 点「填写」，按套餐页面输入**剩余**百分比。可选填本地重置时间。未知窗口留空，两项均留空会移除该卡的额度。
2. 点「导入快照」选择符合下方格式的 JSON。面板不绑定文件，刷新快照后需再次导入。进程标记仅描述采集时刻，CC Switch 的当前选择不等于请求确实经过该代理。
3. 20% 及以下显示橙色。读数超过一小时会注明，重置时间过后显示「待更新」。没有新数据时不会推算余额。连续点击两次「清空记录」可删除本技能的本地记录。

## 快照 v1

可用任意本地工具生成。示例为模拟数据。时间均为 Unix 毫秒，使用时请改成实际读数时间。文件不超过 16,384 个字符。

```json
{
  "version": 1,
  "captured": 1735690200000,
  "provider": "glm",
  "running": {"claude": true, "zcode": false, "codex": true},
  "plans": {
    "claude": {"at":1735690100000,"short":{"left":72,"reset":1735704000000}},
    "codex": {"at":1735690100000,"week":{"left":48}}
  }
}
```

- captured 与 provider 一起提供。running 可省略。plans 可含 claude、zcode、codex，各条 at 是实际读数时间。short 为五小时，week 为每周，left 在 0 到 100 之间，reset 可省略。
- 若确认两款应用使用同一 GLM 账户，可在顶层设置 `"shared": true`，此时 provider 必须为 glm，省略 plans.zcode。合并时会替换独立的 ZCode 记录。
- provider 用于 Claude CLI。glm 使用 short/week，mimo 使用 cycle 表示本期。mimoPay、deepseek、openrouter 使用 balance，例如 `{"at":1735690100000,"balance":{"amount":12.5,"unit":"CNY"}}`，支持 CNY、USD、credits。other 表示未适配，应省略 claude。
- 较早的整份快照会被拒绝。新快照中缺失的 Codex、ZCode 读数保留原始时间。更换供应商或自动查询失败时清除上家自动读数。同类型的手填值仅由更新的读数覆盖。

## 权限及隐私

- file.local 只用于手选 JSON。不要选择凭据、配置、数据库或原始日志。
- storage.local 只保存规范化数值、时间、来源枚举与进程标记，不保存文件内容和路径。

技能无网络请求，无按键监听，无后台进程，无外部依赖。可单独使用，无需安装采集器。任何外部工具均不随技能运行。

