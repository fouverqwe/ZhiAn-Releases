# 知安 Android · 0.68 Beta 发布源码

[返回使用指南](https://github.com/fouverqwe/ZhiAn-Releases#readme) · [版本与校验值](https://github.com/fouverqwe/ZhiAn-Releases/releases/tag/v0.68-beta) · [本版独立源码包](https://github.com/fouverqwe/ZhiAn-Releases/releases/download/v0.68-beta/ZhiAn-0.68-beta-source.zip)

这里包含知安版本代码 68 的 Java 实现、本地页面、应用资源、构建脚本及回归测试。发布副本替换了两份测试数据中的示例姓名，并移除了空白 Excel 模板的作者和最后编辑者属性。应用逻辑与发布版一致，重新打包的文件哈希会有差异。

## 从哪里读起

| 关注点 | 入口 |
| --- | --- |
| Android 生命周期、页面桥接和权限 | [Main.java](Main.java) · [AndroidManifest.xml](AndroidManifest.xml) |
| 今日、药箱、健康档案 | [app.js](assets/local/app.js) · [storage.js](assets/local/storage.js) · [metrics.js](assets/local/metrics.js) |
| 本地提醒和桌面组件 | [Alarm.java](Alarm.java) · [DoseWidget.java](DoseWidget.java) |
| 自动汇总与历史补算 | [Digests.java](Digests.java) · [archive.js](assets/local/archive.js) |
| 文字识别、云端请求 | [ReportScan.java](ReportScan.java) · [Vision.java](Vision.java) |
| 开关动效和页面切换 | [automation.js](assets/local/automation.js) · [routes.js](assets/local/routes.js) |
| 打包与验证 | [build.py](build.py) · [verify.py](verify.py) · [tests](tests/) |

## 查看页面

在电脑浏览器打开 [assets/local/index.html](assets/local/index.html) 的本地副本，可以预览页面。系统通知、桌面组件、扫描和文件选择等功能需要 Android 宿主。建议仅使用虚构数据测试。

## Windows 构建

**本仓库不包含构建所需的全部二进制依赖。** 构建脚本会从原始 `source.apk` 中提取已编译的 DEX、识别模型、ARM64 原生库及相关资源。需自行准备有权使用的匹配文件，放在 `build.py` 同级目录。原文件的 SHA-256 为 `e8b83814382ff399714a1a52301215a942a7fbdbf86d243f0e68370eec79b38e`。没有该依赖时仍可阅读源码和预览本地页面。

1. 安装 Python 3 和 JDK，将 `java`、`javac`、`keytool`、`jar` 加入 PATH。
2. 配置 `MED_BT` 指向含 `aapt.exe`、`aapt2.exe`、`zipalign.exe` 和 `lib/apksigner.jar` 的 Android 构建工具目录。`MED_JAR` 指向 Android API 34 的 `android.jar`，`MED_R8` 指向 R8 9.5.29 的 JAR 文件。
3. 在 `build.py` 所在目录运行下方命令。

```powershell
python -X utf8 build.py
```

输出为 `MedBook-local.apk`。首次构建会在 `sign/` 创建本地测试密钥和密码，请勿提交或分享。自行签名的版本无法覆盖安装发布者签名的版本，建议在单独的测试设备上运行。

## 运行回归测试

测试需要 Microsoft Edge、Python Playwright、openpyxl 和 `out/json.jar`（org.json 20240303）。部分回归会读取示例工作簿，可在独立测试副本中运行 `python template.py` 生成。此脚本会同时写入模板，请保留干净副本。生成视频预览时另需 PyAV。

```powershell
python -X utf8 verify.py
```

桌面测试覆盖计划计算、数据回退、成员隔离、表单和转场等。系统提醒、相机、后台运行及触感请另做真机测试。

## 发布范围与许可

公开仓库按版本提供源码快照，不包含开发历史、签名材料、用户备份、第三方原始安装包或其源代码。本项目目前未指定开源许可证，公开可读不代表已获得修改或再分发授权。第三方组件和素材适用各自的许可条件。
