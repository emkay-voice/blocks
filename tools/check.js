#!/usr/bin/env node
// Make a skill from every example, in Node with Blockly's headless
// workspace – the same blocks.js and generator.js as the page – and write it
// to <out>/<example>/ so CI can compile and load the Python.
//
//   npm i blockly@13.5.0 && node tools/check.js /tmp/emkay-blocks-check
const fs = require("fs");
const path = require("path");
const Blockly = require("blockly");
const python = require("blockly/python");
const EB = require("../blocks.js");
const G = require("../generator.js");
const { TEXTS } = require("../texts.js");

const out = process.argv[2] || "/tmp/emkay-blocks-check";
const root = path.join(__dirname, "..");
let bad = 0;

for (const pageLang of ["en", "da"]) {
  const t = (k) => TEXTS[pageLang][k] ?? TEXTS.en[k];
  EB.define(Blockly, python, t);
  for (const { id } of JSON.parse(fs.readFileSync(path.join(root, "examples/index.json"), "utf8"))) {
    const ex = JSON.parse(fs.readFileSync(path.join(root, `examples/${id}.json`), "utf8"));
    const project = G.example(ex, pageLang);
    const ws = new Blockly.Workspace();
    Blockly.serialization.workspaces.load(project.workspace, ws);
    const s = G.skill(python, ws, { ...project, author: "emkay-voice", lang: project.langs[0] });
    const dir = path.join(out, `${id}.${pageLang}`);
    fs.rmSync(dir, { recursive: true, force: true });
    for (const [p, text] of Object.entries(s.files)) {
      fs.mkdirSync(path.dirname(path.join(dir, p)), { recursive: true });
      fs.writeFileSync(path.join(dir, p), text);
    }
    fs.writeFileSync(path.join(dir, "skill_id"), s.skillId);
    const problems = s.problems.map((p) => p.key + (p.args ? ` ${p.args.join(" ")}` : ""));
    console.log(`${problems.length ? "✗" : "✓"} ${id} (${pageLang}): ${s.skillId}, ${Object.keys(s.files).length} files` +
      (problems.length ? ` – ${problems.join(", ")}` : ""));
    if (problems.length) bad++;
    ws.dispose();
  }
}
process.exit(bad ? 1 : 0);
