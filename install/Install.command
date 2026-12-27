#!/bin/bash
set -eu
cd "$(dirname "$0")"
pkg=dsh-fairy-workspace-1.1.0.tgz
printf '%s  %s\n' 39f99104e9c0845c6990a7f934fbff341e819ca7c48d9f037fd246315a3fec64 "$pkg" | shasum -a 256 -c -
cli=$(command -v dsh || true)
if [ -z "$cli" ]; then cli='/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin/dsh'; fi
if [ ! -x "$cli" ]; then echo '请先安装 DeepSeek Harness 并启用 dsh 命令行。'; exit 1; fi
"$cli" plugin --profile desktop add "./$pkg" --ignore-scripts
echo 'Fairy 已安装。请停用其他主题，保存工作并重启 DSH。'
