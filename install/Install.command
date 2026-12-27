#!/bin/bash
set -eu
cd "$(dirname "$0")"
pkg=dsh-fairy-workspace-1.3.0.tgz
printf '%s  %s\n' e68b5477c161a943654334a11ed6251f583eca24e0275decd80a283fe57a65f4 "$pkg" | shasum -a 256 -c -
cli=$(command -v dsh || true)
if [ -z "$cli" ]; then cli='/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin/dsh'; fi
if [ ! -x "$cli" ]; then echo '请先安装 DeepSeek Harness 并启用 dsh 命令行。'; exit 1; fi
"$cli" plugin --profile desktop add "./$pkg" --ignore-scripts
echo 'Fairy 已安装。请停用其他主题，保存工作并重启 DSH。'
