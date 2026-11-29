#!/usr/bin/env node
// snippets.json (#40): every block as the Python it makes – for Emkay Code, which
// offers them as snippets (type "emkay-" in a skill's Python). Made from the
// blocks themselves, with Blockly's headless workspace like tools/check.js, so a
// snippet always is what the block writes; its name and what it does in every
// language.
//
//   npm i --no-save blockly@$(cat vendor/blockly/VERSION) && node tools/snippets.js [out.json]
const fs = require("fs");
const path = require("path");
const Blockly = require("blockly");
const python = require("blockly/python");
const EB = require("../blocks/core.js");
global.EB = EB;   // as on the page: some blocks' Python is made with EB.
const G = require("../generator.js");
const { texts } = require("./build.js");

const root = path.join(__dirname, "..");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "blocks/index.json"), "utf8"));
for (const c of manifest.categories) for (const id of c.blocks || []) require(path.join(root, "blocks", c.id, `${id}.js`));
const TEXTS = texts();
const langs = Object.keys(TEXTS);
const en = TEXTS["en-us"];
const all = (key) => Object.fromEntries(langs.map((l) => [l, TEXTS[l][key] ?? en[key]]).filter(([, v]) => v));
EB.define(Blockly, python, (k) => en[k] ?? k, manifest);
// what only makes sense inside Blocks: a block of your own's parts, and Python as a block
const SKIP = new Set(["define", "input", "local", "local_set", "give_back", "python", "python_value", "for_each"]);

const dedent = (lines) => {
  const n = Math.min(...lines.filter((l) => l.trim()).map((l) => l.match(/^ */)[0].length));
  return lines.map((l) => l.slice(n));
};
/** What a block makes: a starter alone; something to do in "when Emkay starts"; a value given to a variable there. */
function made(id) {
  const type = `emkay_${id}`;
  const b = EB.blocks.get(type);
  const shape = b.json((k) => en[`blocks.${id}.${k}`] ?? k);
  const ws = new Blockly.Workspace();
  let top;
  if (b.hat || b.skill || (!("previousStatement" in shape) && !("output" in shape))) {
    top = { type };
  } else {
    const inner = "output" in shape ? { type: "emkay_local_set", fields: { NAME: "value" }, inputs: { VALUE: { block: { type } } } } : { type };
    top = { type: "emkay_on_start", inputs: { DO: { block: inner } } };
  }
  Blockly.serialization.workspaces.load({ blocks: { languageVersion: 0, blocks: [{ ...top, x: 0, y: 0 }] } }, ws);
  const s = G.skill(python, ws, { title: "Snippet", langs: ["en-US"], author: "emkay-voice", lang: "en-US", myBlocks: [] });
  const tb = ws.getTopBlocks(false)[0];
  let text = s.sections[tb.id] || "";
  const mod = s.files[`${s.module}/__init__.py`] || "";
  ws.dispose();
  if (!text.trim()) return null;
  let lines = text.split("\n");
  if (top.type === "emkay_on_start" && type !== "emkay_on_start") {
    const at = lines.findIndex((l) => /def _on_start\w*\(/.test(l));
    lines = dedent(lines.slice(at + 1).filter((l) => !/^\s*"""/.test(l)));
    if ("output" in shape) lines[0] = lines[0].replace(/^value = /, "");
  } else {
    lines = dedent(lines);
  }
  // the functions at the top of the skill's Python it calls (a function block's, _next_time …) come along
  const text0 = lines.join("\n");
  const helper = [];
  for (const m of mod.matchAll(/^def (\w+)\([^]*?(?=\n\S|$(?![^]))/gm)) {
    if (new RegExp(`\\b${m[1]}\\(`).test(text0) && !new RegExp(`^def ${m[1]}\\(`, "m").test(text0)) helper.push(...(helper.length ? [""] : []), ...m[0].replace(/\s+$/, "").split("\n"));
  }
  const body = lines.filter((l, i, a) => l.trim() || (i > 0 && i < a.length - 1));
  if (body.every((l) => !l.trim() || l.trim() === "pass")) return null;   // only something inside another block
  // what it needs imported – but not what every skill has
  const imports = mod.split("\n").filter((l) => /^(from|import) /.test(l) && !/import OVOSSkill$/.test(l) && !/^from \. import/.test(l));
  return { body, helper: helper.length ? helper : null, imports };
}

const snippets = [];
let skipped = 0;
for (const c of manifest.categories) {
  if (!c.blocks) continue;
  for (const id of c.blocks) {
    if (SKIP.has(id)) continue;
    let m;
    try { m = made(id); } catch (e) { m = null; console.log(`  (${id}: ${e.message})`); }
    if (!m) { skipped++; continue; }
    snippets.push({ id, category: c.id, prefix: `emkay-${id.replace(/_/g, "-")}`,
                    name: all(`blocks.${id}.label`), description: all(`blocks.${id}.tip`), body: m.body,
                    ...(m.helper ? { helper: m.helper } : {}), ...(m.imports.length ? { imports: m.imports } : {}) });
  }
}
const out = process.argv[2] || path.join(root, "snippets.json");
fs.writeFileSync(out, JSON.stringify({ emkayBlocksSnippets: 1, langs, snippets }, null, 1) + "\n");
console.log(`${snippets.length} snippets (${skipped} blocks make nothing on their own) → ${out}`);
