#!/bin/bash
set -eu
cd "$(dirname "$0")"
pkg=dsh-fairy-workspace-1.3.1.tgz
printf '%s  %s\n' 5bc7eac6cc61ebcb11f90b70378d4722d1d6fd96f9b134bf92adc547df2ce79e "$pkg" | shasum -a 256 -c -
cli=$(command -v dsh || true)
if [ -z "$cli" ]; then cli='/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin/dsh'; fi
if [ ! -x "$cli" ]; then echo '请先安装 DeepSeek Harness 并启用 dsh 命令行。'; exit 1; fi
"$cli" plugin --profile desktop add "./$pkg" --ignore-scripts
echo 'Fairy 已安装。请停用其他主题，保存工作并重启 DSH。'
