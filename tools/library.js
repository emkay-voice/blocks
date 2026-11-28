#!/usr/bin/env node
// library.json: Blocks' function blocks (blocks/core.js, fn) as the blocks
// you make yourself are – a name, inputs, a small Python function, its
// packages and what it does, in every language. For anything else that wants
// them: Emkay Code's "Emkay: Insert a block…" puts one into my_blocks.py.
//
//   node tools/library.js [out.json]      (CI writes it next to the page)
const fs = require("fs");
const path = require("path");
const EB = require("../blocks/core.js");
const { texts } = require("./build.js");

const root = path.join(__dirname, "..");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "blocks/index.json"), "utf8"));
for (const c of manifest.categories) for (const id of c.blocks || []) require(path.join(root, "blocks", c.id, `${id}.js`));
const TEXTS = texts();
const langs = Object.keys(TEXTS);
/** a text in every language that has it (English when one doesn't) */
const all = (key) => Object.fromEntries(langs.map((l) => [l, TEXTS[l][key] ?? TEXTS["en-us"][key]]).filter(([, v]) => v));

const blocks = [];
for (const c of manifest.categories) {
  for (const id of c.blocks || []) {
    const b = EB.blocks.get(`emkay_${id}`);
    if (!b?.fn) continue;
    const doc = b.fn.code.match(/^"""([^\n]*)"""\n/);
    blocks.push({
      id, category: c.id, kind: b.fn.kind,
      name: all(`blocks.${id}.label`), description: all(`blocks.${id}.tip`),
      inputs: b.fn.inputs.map((i) => ({ key: i.key, type: i.type, ...(i.default !== undefined ? { default: i.default } : {}),
                                        name: all(`blocks.${id}.${i.key}`) })),
      code: doc ? b.fn.code.slice(doc[0].length) : b.fn.code,
      doc: doc ? doc[1] : "",
      packages: b.fn.packages || [],
    });
  }
}
const out = process.argv[2] || path.join(root, "library.json");
fs.writeFileSync(out, JSON.stringify({ emkayBlocksLibrary: 1, langs, blocks }, null, 1) + "\n");
console.log(`${blocks.length} blocks → ${out}`);
