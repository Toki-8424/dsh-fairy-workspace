# 绝区零——Fairy——DSH皮肤 · 发布指南

维护者 Toki · DSH 包 `dsh-fairy-workspace` · 目标版本 `1.3.6`

以下为发布准备。DSH 和 Magpie 使用不同的插件入口，两个包分开发布。

## 1. 本地验收

- 确认有权公开再分发源代码、图标、字体、音频和截图。保留适用的上游许可、署名及非商业限制。标明爱好者制作、无官方关联。缺少分发依据的素材先移除或替换，免责声明不能替代许可。
- 以独立项目目录为仓库根，不包含上层工作区、个人配置、缓存、凭据和旧版备份。检查源仓库历史和安装包两个范围。预览及截图使用合成数据。
- 检查包名、版本、`engines.dsh`、`dsh.bundle.patch` 指向的补丁、插件 ID、Host 与 Web 入口、中英文元数据及图标。运行项目测试，检查 `npm pack --dry-run --ignore-scripts` 列表，再对构建好的目录执行 `npm pack --ignore-scripts`。核对压缩包中的运行文件和许可。
- 用独立测试配置验证安装、启用、重启、禁用、卸载及旧版回退。测试两套皮肤、重命名、会话与任务视图、无 Magpie 状态和模拟额度。勿同时启用两套会改写同一侧栏的主题。

## 2. GitHub 版本

皮肤读取 GitHub 的最新正式版。使用 `v主版本.次版本.修订号` 标签，上传与标签版本一致的 `dsh-fairy-workspace-版本号.tgz`，确认 GitHub 附件提供 SHA-256 摘要，再设为 Latest。将用户可读的改动写在「## 安装或升级」之前。草稿和预发布不会触发提醒。

经维护者批准后，建立独立仓库并核对仓库实际地址。按 [GitHub 发布说明](https://docs.github.com/en/repositories/releasing-projects-on-github/managing-releases-in-a-repository)从验收提交创建 `v1.3.6` 草稿，附 `dsh-fairy-workspace-1.3.6.tgz`、SHA-256 校验值、兼容范围、安装方式、功能限制和回退说明。公开后以访客身份复核附件可下载、校验值一致，在测试配置用该附件安装。

```sh
dsh plugin --profile <测试配置名> add https://github.com/Toki-8424/dsh-fairy-workspace/releases/download/v1.3.6/dsh-fairy-workspace-1.3.6.tgz
```

请按实际情况替换测试配置名。此路径无需 npm 发布。仅在 npm 确实存在该版本并验证可安装后，才提供按 npm 包名安装的指引。

## 3. DSH 社区插件市场

[dshmarket 的收录说明](https://github.com/dsh-market/dsh-market/blob/main/README.zh.md)指向 [awesome-dsh-plugin 投稿指南](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/blob/main/contributing.md)。向目录仓库提交 PR，仅新增 `data/plugins/Toki-8424__dsh-fairy-workspace.yml`。不要修改自动生成的 README。公开仓库根目录必须有 `package.json` 和有效的 `dsh.bundle` 声明，仅有 `dsh.client` 不足以安装。

```yaml
url: https://github.com/Toki-8424/dsh-fairy-workspace
name: Toki-8424/dsh-fairy-workspace
category: theme
description:
  en: 'An unofficial Fairy-inspired DSH theme with session tabs, a live agent graph and optional Magpie quota display.'
  zh: '以《绝区零》Fairy 为灵感的非官方双主题皮肤，提供会话标签、任务网络和可选的 Magpie 额度显示。'
tarball: https://github.com/Toki-8424/dsh-fairy-workspace/releases/download/v1.3.6/dsh-fairy-workspace-1.3.6.tgz
```

`description.en` 用单行英文，以句号结尾。`tarball` 适用于需要预构建的插件，若可直接安装源码，可省略。可选 `icon` 只接受 GitHub 托管的 PNG、JPG、JPEG 或 WebP 位图。省略时市场使用仓库所有者头像。提交的 YAML 中不放注释。按目录指南可在目录仓库运行 `npm ci && node scripts/generate-readme.mjs` 预检。合并后实测市场搜索、安装和版本，记录实际条目地址。版本升级时复核固定的附件链接。

## 4. Magpie 配套页面

独立发布 `magpie-fairy-guide`，其作用是在 Magpie 里提供 DSH 皮肤安装、额度和排查指南。先填入真实的 DSH Release 下载地址并验证，再把伴侣的 `package.json`、页面和文档提交到自己的独立公开仓库根目录。用 Magpie 本地测试安装、语言切换和移除。确认后为**伴侣仓库**添加 `magpie-plugin` 话题，检查 **插件 → 发现 → 非官方插件 · GitHub**。勿给只含 DSH 皮肤的仓库加此话题。独立根目录插件可以直接从仓库安装，无需 npm。GitHub 的 fork 与归档仓库不展示。

依据 [Magpie 发布与上架](https://usemagpie.ai/docs/zh/plugins#publish)、[窗口里的页面](https://usemagpie.ai/docs/zh/plugins#pages)和[社区仓库说明](https://github.com/magpie-community/plugins)。社区推荐仓库不接收外部新插件 PR。使用者可单独安装 DSH 包，见 [Magpie 额度说明](MAGPIE.md)。
