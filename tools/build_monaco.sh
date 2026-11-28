#!/usr/bin/env bash
# VS Code's editor (Monaco, MIT) for the Python of your own blocks – the
# editor and the Python language only, built with esbuild:
#
#   vendor/monaco/monaco.js, monaco.css, codicon.ttf   window.monaco (the editor's features, Python)
#   vendor/monaco/editor.worker.js                     the editor's worker
#
#   tools/build_monaco.sh [version]
set -euo pipefail
here="$(cd "$(dirname "$0")/.." && pwd)"
v="${1:-0.58.0}"
tmp="$(mktemp -d)"
cd "$tmp"
npm init -y >/dev/null
npm i --silent "monaco-editor@$v"
cat > entry.js <<'JS'
import * as monaco from "monaco-editor/editor/editor.api.js";
import "monaco-editor/features/register.all.js";        // the editor's features: suggestions, hovers, find …
import "monaco-editor/languages/definitions/python/register.js";
// the worker sits next to this file
const base = document.currentScript.src;
self.MonacoEnvironment = { getWorker: () => new Worker(new URL("editor.worker.js", base)) };
self.monaco = monaco;
JS
echo 'import "monaco-editor/editor/editor.worker.start.js";' > worker.js
out="$here/vendor/monaco"
npx -y esbuild@0.24.0 entry.js --bundle --minify --format=iife --outfile="$out/monaco.js" --loader:.ttf=file --asset-names=[name] --target=es2020 --log-level=warning
npx -y esbuild@0.24.0 worker.js --bundle --minify --format=iife --outfile="$out/editor.worker.js" --target=es2020 --log-level=warning
cp node_modules/monaco-editor/LICENSE "$out/LICENSE"
echo "$v" > "$out/VERSION"
rm -rf "$tmp"
du -sh "$out"
