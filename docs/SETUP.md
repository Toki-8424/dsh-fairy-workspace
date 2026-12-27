# 本机设置和常见问题

## 为什么开场没有视频或声音？

默认使用眼徽动画和文字问候。开场按本机日期每天首次打开时播放，可在 **设置 → Fairy → 外观** 重播或关闭。浏览器可能要求先点击页面才能播放声音。

仅放入自己有权使用的媒体。数据目录为 DSH 主机上的 `$DSH_HOME/fairy-workspace`，没有指定根目录时使用 `~/.dsh/fairy-workspace`。媒体目录为其中的 `media`，可用 `FAIRY_WORKSPACE_MEDIA_DIR` 单独设置。视频名为 `boot-opt.mp4`，可选封面为 `poster.jpg`。在 `media/voice` 下按时段命名问候录音，例如 `greet-morning.mp3`、`greet-morning-2.wav` 到 `greet-morning-5.ogg`。时段可选 morning、noon、afternoon、evening、night。每个时段随机挑选一条，缺失时保留文字。不要把其他私密媒体放入此目录。

## 朗读需要什么？

在 **设置 → Fairy → 语音** 指定可信的兼容引擎绝对路径。目录需包含 `fairy_server.py`、`GPT-SoVITS` 及自带解释器。Windows 可用 `python/python.exe` 或 `py311/python.exe`，其他平台可用 `.venv/bin/python`、`python/bin/python3` 或 `venv/bin/python`。插件启动引擎时会执行该目录下的程序。只使用已授权的声音与模型。

引擎默认使用 `127.0.0.1:9800`，支持 `FAIRY_TTS_PORT`、`FAIRY_VOICE_HOME` 和 `FAIRY_TTS_DIR`。引擎路径保存在 `voice-home.txt`。朗读将内容发送给本地引擎，生成的语音保存在 `cache` 或 `FAIRY_CACHE_DIR`。关闭自动朗读可避免自动合成。共享服务器上的其他用户可能访问媒体、引擎控制和额度摘要，建议仅在本人控制的可信环境启用。

## 工作区、额度或任务网络没有出现？

请检查版本、插件启用状态和宿主刷新提示，停用冲突的界面插件。任务网络需要打开任务管理并有可展示的任务，待机时显示问候。手动切换模型后额度可能需要几秒更新，详见 [排查步骤](MAGPIE.md)。

## 迁移和回退

保留旧包、原设置和个人媒体，先禁用旧皮肤。安装新版后重新确认称呼、开场和语音路径。外观偏好、标签、面板高度等存放在当前 DSH 网页来源的本机浏览器存储中，不会打入发布包。切换到新地址可能需要重新设置。皮肤不会改写历史会话。

回退时先停用新版，再启用原皮肤。可用 `dsh plugin --profile desktop remove dsh-fairy-workspace` 卸载新版。卸载不会清除你的个人媒体和配置。确认不再使用后再单独清理专用数据和音频缓存，勿删除整个 DSH 数据目录。
