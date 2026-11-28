#!/usr/bin/env bash
# Proof of concept (emkay-voice/emkay#134): Eggsy's engine as a library,
# and the eggscript package for Emkay to compile with.
#
#   vendor/eggsy/eggsy-lib.js        Eggsy's blocks, generator, importer and
#                                    starters, on the page's own Blockly (window.EggsyLib)
#   vendor/eggscript/eggscript.json  the eggscript package as {path: text}, which
#                                    the page writes into Emkay's Python and compiles there
#
#   tools/build_eggsy.sh [eggsy commit] [eggscript commit]
set -euo pipefail
here="$(cd "$(dirname "$0")/.." && pwd)"
tmp="$(mktemp -d)"
git clone -q https://github.com/TigreGotico/eggsy "$tmp/eggsy"
git clone -q https://github.com/TigreGotico/eggscript "$tmp/eggscript"
[ -n "${1:-}" ] && git -C "$tmp/eggsy" checkout -q "$1"
[ -n "${2:-}" ] && git -C "$tmp/eggscript" checkout -q "$2"

cat > "$tmp/blockly-global.cjs" <<'JS'
module.exports = globalThis.Blockly;   // Eggsy's `import * as Blockly from 'blockly'` -> the page's Blockly
JS
cat > "$tmp/entry.ts" <<TS
export { defineBlocks, buildBlockDefs } from '$tmp/eggsy/src/blocks/definitions';
export { EggscriptGenerator, GenerationError, EGGSY_VERSION, EGGSCRIPT_VERSION } from '$tmp/eggsy/src/generator/eggscript';
export { eggscriptToState, ImportError } from '$tmp/eggsy/src/importer/eggscriptToBlocks';
export { LOCALES, translator } from '$tmp/eggsy/src/i18n';
export { STARTERS } from '$tmp/eggsy/src/ui/starters';
TS
(cd "$tmp" && npx -y esbuild@0.24.0 entry.ts --bundle --format=iife --global-name=EggsyLib \
  --alias:blockly=./blockly-global.cjs --target=es2020 --outfile="$here/vendor/eggsy/eggsy-lib.js")
cp "$tmp/eggsy/LICENSE" "$here/vendor/eggsy/LICENSE"
git -C "$tmp/eggsy" rev-parse HEAD > "$here/vendor/eggsy/COMMIT"

python3 - "$tmp/eggscript" "$here/vendor/eggscript/eggscript.json" <<'PY'
import json, pathlib, sys
src, out = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
files = {}
for p in sorted((src / "eggscript").rglob("*.py")):
    files[str(p.relative_to(src))] = p.read_text()
for lic in ("mit.txt", "apache.txt"):   # the compiler lists licenses/ for the LICENSE file
    files[f"eggscript/licenses/{lic}"] = (src / "eggscript/licenses" / lic).read_text()
out.write_text(json.dumps(files, ensure_ascii=False))
PY
git -C "$tmp/eggscript" rev-parse HEAD > "$here/vendor/eggscript/COMMIT"
rm -rf "$tmp"
echo "eggsy $(cat "$here/vendor/eggsy/COMMIT"), eggscript $(cat "$here/vendor/eggscript/COMMIT")"
