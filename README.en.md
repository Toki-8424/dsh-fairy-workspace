# Zenless Zone Zero — Fairy for DSH

**Fairy 1.3.6 supports DSH 0.4.0-rc.2.** If the previous theme no longer loads, install the ZIP below over your existing copy to keep your settings.

Open DSH Desktop once, disable other themes, save your work and fully quit DSH before running the installer or CLI.

**Maintained by Toki · 1.3.6 · [中文](README.md)**

In Chinese chats, the running indicator uses the existing Fairy eye and the names saved under Settings → Fairy → Appearance. Disable 工作陪伴语 for a fixed message with the native timer. Other languages retain the original DSH indicator.

Users on 1.3.0 or earlier need one manual upgrade. Fairy checks public GitHub releases daily and shows **↑ 可更新** next to your assistant’s name when a newer stable build is available. Choose **复制给 Agent** to copy an update request and paste it into your DSH chat, or choose **立即更新** to download, verify and install it. Settings → Fairy → Appearance lets you check manually or disable daily checks. No GitHub account is required.

[Download the desktop installer ZIP](https://github.com/Toki-8424/dsh-fairy-workspace/releases/download/v1.3.6/Fairy-1.3.6-Install.zip) · [DSH package](https://github.com/Toki-8424/dsh-fairy-workspace/releases/download/v1.3.6/dsh-fairy-workspace-1.3.6.tgz)

Toki developed this edition on top of [SkyWingDN’s dsh-fairy-zzz 2.2.9](https://github.com/SkyWingDN/dsh-fairy-zzz), derived from [AssassinVIX’s original fairy-zzz-plugin](https://github.com/AssassinVIX/fairy-zzz-plugin). The eye and parts of the motion runtime come from [Chengzhibense’s Fairy-DSH](https://github.com/Chengzhibense/Fairy-DSH). Thank you to the upstream authors and contributors. See [attribution and licensing](NOTICE-fairy-dsh.md).

Switch between Onyx and Star Blue, pin your work to a row of session tabs, search across workspaces and follow agents in a live graph. The right panel can close while the activity indicator keeps following your current session. Expand grouped tool results to inspect the original records.

![Star Blue task network with sample data, design preview](screenshots/02-blue-network.png)

## Built-in task panel

The centered eye stays visible during standby and solo work. The graph expands while a subagent runs or needs confirmation and closes when the last one finishes. Completed sessions stay in DSH.

For future updates, select **Watch → Custom → Releases → Apply** on GitHub or subscribe to the [release feed](https://github.com/Toki-8424/dsh-fairy-workspace/releases.atom). Install the latest package over the existing version to keep your preferences.

Open a conversation and select 任务管理 (the stacked layers icon) next to 全部. Shift-click for the floating view. Click an agent card to open its session or collapse a branch with the minus button. Fairy reads session relationships and status directly from DSH. Better Sidebar is optional. The floating chat eye defaults to off and respects saved preferences.

![Task panel with sample sessions](screenshots/06-task-panel.png)

## Workspace groups

Collapse a group from the tab strip. Open the All menu to browse every workspace or just those with open tabs. Running and pending conversations appear in separate views only when present. A lime and ice-blue line marks running tabs. The task eye shows a locally selected message using your assistant name. Adjust it in Appearance.

## Setup

Extract the full installer ZIP and double-click `Install.command` on macOS or `Install.cmd` on Windows. The scripts verify the bundled archive and install it to the desktop profile. Windows requires the DSH CLI on PATH and has not been tested on a physical Windows system. If the OS blocks an unsigned script, use the CLI below.

Supports DSH `^0.3.0-rc.5 || 0.4.0-rc.1 || 0.4.0-rc.2`. Disable overlapping themes. From the directory containing the downloaded release archive, run the following command, substituting your actual profile name if needed.

```sh
dsh plugin --profile desktop add ./dsh-fairy-workspace-1.3.6.tgz
```

Restart DSH if necessary. Open **Settings → Fairy → 外观**. Choose a palette, change the displayed assistant name and greeting, then press **保存称呼**. The interface is primarily Chinese. The settings section keeps its original name. Personalization does not change model behavior.

[Magpie](https://usemagpie.ai/) is optional. The bottom-left indicator reads a local snapshot up to 15 minutes old for matching Magpie providers, models and quota windows. Uncertain matches are withheld. Disable quota display in Appearance. Users of a shared host may see the same quota summary. The optional Magpie guide has no access to quota data.

Version 1.3.6 includes the H.D.D clip with sound, a poster and 25 offline greeting recordings from SkyWingDN’s 2.2.9 distribution. AssassinVIX collected the clip and five original greetings. SkyWingDN expanded the set with 20 more. See [media credits](NOTICE-fairy-dsh.md). Game media rights remain with miHoYo / HoYoverse and other rights holders. An existing personal media directory overrides the bundled set. Only configure trusted local speech software. Synthesis sends text to the local engine and saves audio on the DSH host. See [setup](docs/SETUP.md). Disable the plugin or run `dsh plugin --profile desktop remove dsh-fairy-workspace` to roll back. Restore the previous theme separately.

Unofficial, non-commercial fan work. No affiliation with miHoYo, HoYoverse, DeepSeek or Magpie. All character and trademark rights belong to their respective owners. This source-available derivative carries MITNC-1.0 restrictions. See [license](LICENSE) and [notices](NOTICE-fairy-dsh.md).
