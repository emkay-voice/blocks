#!/usr/bin/env bash
# wllama (MIT) – llama.cpp in WebAssembly – for "describe it freely" (model.js,
# emkay-voice/blocks#12): its ES module and its wasm, as npm has them, into
# vendor/wllama/, so nothing of it is loaded from anyone else.
#
#   tools/vendor_wllama.sh [version]
set -euo pipefail
here="$(cd "$(dirname "$0")/.." && pwd)"
v="${1:-4.0.0}"
tmp="$(mktemp -d)"
cd "$tmp"
npm pack -s "@wllama/wllama@$v" >/dev/null
tar xzf wllama-wllama-*.tgz
mkdir -p "$here/vendor/wllama/wasm"
cp package/esm/index.js "$here/vendor/wllama/index.js"
cp package/esm/wasm/wllama.wasm "$here/vendor/wllama/wasm/wllama.wasm"
cp package/LICENCE "$here/vendor/wllama/LICENSE"
echo "$v" > "$here/vendor/wllama/VERSION"
rm -rf "$tmp"
echo "vendor/wllama: wllama $v"
