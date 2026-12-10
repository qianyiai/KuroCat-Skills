# 猫咪占卜

技能码 `KCS-CAT-DIVINATION`，适配 KuroCat 5.2.3 及以上版本。

先选择占卜类型，再点击下方按钮。每次点击都会重新随机生成结果，切换类型后需要重新占卜。

- **掷筊** · 点击「掷一次」，查看左右两杯的朝向、筊名和含义。两杯各自随机决定朝向，一平一凸为圣筊，双平为笑筊，双凸为阴筊。 [文化部国家文化记忆库](https://tcmb.culture.tw/zh-tw/detail?id=17120007177&indexCode=MOCCOLLECTIONS)
- **抽签** · 点击「抽一签」，随机显示 50 支签中的一支，包含签号、标题和签文。

## 本地预览

在浏览器打开本目录的 [index.html](./index.html)。在 macOS 上，也可以从仓库根目录运行下方命令。

```bash
open skills/cat-divination/index.html
```

## 校验与打包

在仓库根目录运行以下命令。

```bash
npm run verify
npm run build
```

打包文件位于 [dist/packs/cat-divination@1.0.0.kcskill.json](../../dist/packs/cat-divination@1.0.0.kcskill.json)。技能广场收录后可用技能码在 KuroCat 客户端安装。 [KuroCat 技能广场](https://kurocat.org/skills/)

## 权限与隐私

技能在本地离线运行，无权限申请，不访问网络，不读取或保存用户数据。开源协议为 MIT。
