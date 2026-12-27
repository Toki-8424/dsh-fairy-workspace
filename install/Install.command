#!/bin/bash
set -eu
cd "$(dirname "$0")"
pkg=dsh-fairy-workspace-1.2.0.tgz
printf '%s  %s\n' b390327b42b8dd5c595be13010bb0a6075e9853aee2cfd14ec1080cc0e14078e "$pkg" | shasum -a 256 -c -
cli=$(command -v dsh || true)
if [ -z "$cli" ]; then cli='/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin/dsh'; fi
if [ ! -x "$cli" ]; then echo '请先安装 DeepSeek Harness 并启用 dsh 命令行。'; exit 1; fi
"$cli" plugin --profile desktop add "./$pkg" --ignore-scripts
echo 'Fairy 已安装。请停用其他主题，保存工作并重启 DSH。'
