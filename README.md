# 绝区零——Fairy——DSH皮肤

**v1.3.6 支持 DSH 0.4.0-rc.2。** 如果升级 DSH 后皮肤消失，请下载下方一键安装包，保存工作并完全退出 DSH 后覆盖安装，或复制下方指令给 Agent。无需卸载旧版或清除设置。

自 v1.3.1 起支持皮肤内更新。　v1.3.0 及更早版本请先手动覆盖安装一次，无需卸载或清除设置。以后有新正式版时，左上角助手名称旁会显示「↑ 可更新」。点击后可选择「立即更新」，或点击「复制给 Agent」，粘贴到对话框并发送。[查看更新日志](CHANGELOG.md)

默认每天检查一次 GitHub 公开版本，无需登录。可在「设置 → Fairy → 外观」手动检查或关闭自动检查。[升级与故障处理](docs/SETUP.md)

**旧版本更新失败时，复制下面这行给 Agent 即可。**

```text
请把当前 DSH 配置里的 Fairy 皮肤更新至 v1.3.6。先核对版本，已是此版或更高则停止。从 https://github.com/Toki-8424/dsh-fairy-workspace/releases/tag/v1.3.6 下载 dsh-fairy-workspace-1.3.6.tgz，连接失败时尝试本机已有代理。核对 GitHub 附件 SHA-256，验证成功后用 DSH 插件管理器安装本地包，保留设置并核实版本与启用状态。
```

**订阅更新**　登录 GitHub，在本仓库右上角选择 **Watch → Custom → Releases → Apply**。也可订阅 [版本动态](https://github.com/Toki-8424/dsh-fairy-workspace/releases.atom)。收到通知后，按下方步骤手动升级。皮肤不会自动下载更新。

**安装或升级前**　打开一次 DSH 桌面版，停用其他皮肤，保存工作后完全退出 DSH，再运行安装脚本或命令。

**Toki 改编与维护 · v1.3.6 · [English](README.en.md)**

**[⬇ 下载一键安装包（macOS / Windows）](https://github.com/Toki-8424/dsh-fairy-workspace/releases/download/v1.3.6/Fairy-1.3.6-Install.zip)**　·　[下载 DSH 原包](https://github.com/Toki-8424/dsh-fairy-workspace/releases/download/v1.3.6/dsh-fairy-workspace-1.3.6.tgz)　·　[版本说明及校验值](https://github.com/Toki-8424/dsh-fairy-workspace/releases/tag/v1.3.6)

> 本版由 Toki 在 **[SkyWingDN 的 dsh-fairy-zzz 2.2.9](https://github.com/SkyWingDN/dsh-fairy-zzz)** 基础上二次开发。该项目源自 **[AssassinVIX 的 fairy-zzz-plugin](https://github.com/AssassinVIX/fairy-zzz-plugin)**。眼徽和部分动画来自 **[Chengzhibense 的 Fairy-DSH](https://github.com/Chengzhibense/Fairy-DSH)**。感谢三位作者及上游贡献者。项目保留[完整署名与许可说明](NOTICE-fairy-dsh.md)。

把会话、执行进度和多代理协作放进同一个 DeepSeek Harness 工作区。你可以用曜黑专注阅读，也可以切到星流蓝，在任务网络中跟随每个子任务的进展。助手默认叫 Fairy，名字和对你的称呼都可以改。

![曜黑主题下的任务网络，演示数据](screenshots/01-onyx-network.png)

<details><summary>展开查看星流蓝任务网络、曜黑与星流蓝工作区</summary>

![星流蓝任务网络](screenshots/02-blue-network.png)
![曜黑工作区](screenshots/03-onyx-workspace.png)
![星流蓝工作区](screenshots/04-blue-workspace.png)

</details>

以上四张图为早期版本的合成数据设计示意，具体布局随 DSH 版本和窗口大小变化。

## 独立任务面板

打开对话，点击顶部「全部」旁的「任务管理」。窄窗口里按钮显示为三层图标。待机和主代理独立工作时，右栏只显示居中的眼徽和提示语。子代理运行或等待确认时自动展开任务网络，结束后收起。点击卡片打开对应会话，点击右侧的减号折叠分支。按住 Shift 点击入口可以改用浮窗。

![Fairy 独立任务面板，示例会话](screenshots/06-task-panel.png)

仅安装 Fairy 即可使用。感谢 [Better Sidebar](https://github.com/omdsh-dev/DSH-better-sidebar) 的任务视图设计。Fairy 直接读取 DSH 提供的会话关系和状态，保留对原侧栏的适配，不包含团队任务编辑器、终端或文件管理器。聊天区悬浮眼徽默认关闭，可在「设置 → Fairy → 外观」重新打开，已有手动选择会保留。

## 顶部工作区与任务状态

![新版顶部标签与工作区菜单，使用示例数据渲染](screenshots/05-workspaces.png)

顶部按工作区聚合对话。点击工作区名折叠或展开整组，当前任务和后台任务的标题下方都有青柠与冰蓝色流光。系统开启「减少动态效果」时改用静态提示。

| 打开「全部」 | 可以看到什么 |
| --- | --- |
| 所有工作区 | 纵向排列的工作区，逐个展开查看对话 |
| 当前工作区 | 顶部已打开的所有工作区，默认展开 |
| 正在活跃 | 分组显示正在运行的对话，空时隐藏入口 |
| 等待确认 | 分组显示等待你答复的对话，空时隐藏入口 |

主代理开始任务时，眼徽附近会出现随机工作提示，跟随你设置的助手名称。文案来自本机，切换对话或重绘不会额外请求模型。可在「设置 → Fairy → 外观」调整。

## 开场动画与语音来源

安装即含 [H.D.D 开场视频及音效](assets/media/boot-opt.mp4)、[封面](assets/media/poster.jpg) 和 [25 条预录问候](assets/media/voice)。早晨、中午、下午、晚上、深夜各 5 条。每天首次打开时播放，也可在「设置 → Fairy → 外观」重播。问候可离线播放，朗读任意回复另需自备语音引擎。

- 27 个媒体文件原样取自 [SkyWingDN/dsh-fairy-zzz 2.2.9](https://github.com/SkyWingDN/dsh-fairy-zzz#来源与致谢)。开场视频、原片音效和 5 条基础问候由 [AssassinVIX](https://github.com/AssassinVIX/fairy-zzz-plugin) 整理，另 20 条编号问候来自 SkyWingDN 扩充的语音库。[原项目演示](https://www.bilibili.com/video/BV1d4HK6eE3g)
- 《绝区零》角色、画面与开场素材权利归米哈游 / HoYoverse 等权利人所有。问候包含同人制作或合成语音。仅供个人非商业使用，未获官方背书，代码许可不涵盖游戏素材。详见[来源声明](NOTICE-fairy-dsh.md)。
- 偏好无媒体版本的用户可下载 [v1.0.0](https://github.com/Toki-8424/dsh-fairy-workspace/releases/tag/v1.0.0)。

## 安装

**桌面用户**　先保存工作并停用原 Fairy 皮肤或其他接管侧栏的主题。下载上方安装 ZIP，完整解压后，在 macOS 双击 `Install.command`，在 Windows 双击 `Install.cmd`。成功后重新打开 DSH。脚本只安装到 `desktop` 配置，不会自动关闭 DSH。若系统拦截未签名脚本，请使用下方命令，无需关闭安全保护。Windows 需先启用 `dsh` 命令，尚未在 Windows 实机验证。

**已经启用 DSH 命令行**　复制这一行即可安装，无需先下载附件。

```sh
dsh plugin --profile desktop add https://github.com/Toki-8424/dsh-fairy-workspace/releases/download/v1.3.6/dsh-fairy-workspace-1.3.6.tgz
```

**已有本地安装包**

兼容范围为 `^0.3.0-rc.5 || 0.4.0-rc.1 || 0.4.0-rc.2`。请先停用其他接管相同界面的皮肤。使用发布附件 `dsh-fairy-workspace-1.3.6.tgz`，在附件所在目录运行以下命令。使用其他配置时，替换 `desktop`。

```sh
dsh plugin --profile desktop add ./dsh-fairy-workspace-1.3.6.tgz
```

若未启用 DSH 命令行，也可以解压安装包，在 DSH 的插件管理中以本地目录安装含 `package.json` 的 `package` 目录。链接安装后请保留该目录。确认插件已启用，再按宿主提示刷新。命令行安装的版本如未出现，请重启 DSH。主机和网页端须同时加载。

## 第一次使用

1. 打开 **设置 → Fairy → 外观**，修改名称和称呼后点「保存称呼」。设置入口始终叫 Fairy，方便改回。改名仅影响界面和文字问候，不会更改模型、系统提示词、已有对话或预录音频。
2. 选择曜黑或星流蓝。可关闭眼徽和每日开场，或重播开场。进入工作区，用左栏查看执行中和最近访问，拖动分隔柄调整高度。顶部标签可切换会话，搜索入口可查找其他工作区的会话。
3. 打开任务管理查看协作网络。收起后，当前会话工作时仍有代码流和状态提示。连续成功的同类工具记录可展开查看，运行中和出错的记录单独保留。
4. 推荐搭配 [Magpie](https://usemagpie.ai/) 使用。左下角读取本机近期额度快照，只显示匹配的套餐窗口。跟随当前对话切换模型，按 Magpie 返回的套餐、模型限制及周期显示。缺少有效数据或不能唯一识别账号时，不推算余额，详见 [Magpie 说明](docs/MAGPIE.md)。没有可用数字时可关闭提示，或在外观里关闭整个面板。其余功能无需 Magpie。

## 安全与维护

- [媒体、朗读、数据和回退](docs/SETUP.md) · [开发与测试](docs/DEVELOPMENT.md) · [更新记录](CHANGELOG.md) · [发布指南](docs/PUBLISH.md)
- 仅使用可信的本地语音引擎。安装包不含语音模型、个人设置或账号缓存。插件不会自动安装 Magpie 或从旧维护者的仓库自行更新。
- 本项目为非官方同人作品，供个人非商业使用。与米哈游、HoYoverse、DeepSeek 及 Magpie 无官方隶属关系。《绝区零》、Fairy 名称和相关角色权利归各自权利人所有。
- 本版由 Toki 独立维护，基于有许可的上游代码修改。请阅读 [许可全文](LICENSE) 和 [来源与修改说明](NOTICE-fairy-dsh.md)。包含 MITNC-1.0 下游限制，并非标准 MIT 或 OSI 开源许可。
