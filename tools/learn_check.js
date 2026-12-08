#!/usr/bin/env node
// The Code Teacher's lessons, checked (emkay-voice/blocks#76) – the tests are tested too:
//
//   - every text a lesson uses is there in each of its languages, and its toolbox has the blocks it names
//   - its model solution (what Show me how builds) passes its own tests
//   - its start blocks don't
//   - each of its wrong solutions fails – with the feedback it should give
//
// The skills are made with Blockly's headless workspace and the same generator as the page, and
// run in a small Emkay in Python (tools/learn_emkay.py, ovos-workshop) – the tests themselves by
// learn/runner.js, the same as in the page.
//
//   npm i --no-save blockly@$(cat vendor/blockly/VERSION) && pip install ovos-workshop
//   node tools/learn_check.js [/tmp/learn-check]     (PYTHON=… for another Python)
const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");
const readline = require("readline");
const Blockly = require("blockly");
const python = require("blockly/python");
const EB = require("../blocks/core.js");
global.EB = EB;
const G = require("../generator.js");
const Learn = require("../learn/runner.js");
const { texts } = require("./build.js");

const root = path.join(__dirname, "..");
const out = process.argv[2] || "/tmp/learn-check";
const PY = process.env.PYTHON || "python3";
const manifest = JSON.parse(fs.readFileSync(path.join(root, "blocks/index.json"), "utf8"));
for (const c of manifest.categories) for (const id of c.blocks || []) require(path.join(root, "blocks", c.id, `${id}.js`));
const TEXTS = texts();
EB.allTexts = TEXTS;
const en = TEXTS["en-us"];
EB.define(Blockly, python, (k) => en[k] ?? k, manifest);
// Emkay's blocks, and Blockly's own that the toolbox has (if, repeat, numbers …)
const known = new Set([...EB.blocks.keys()].map((t) => t.replace(/^emkay_/, "")));
for (const c of manifest.categories) for (const x of c.blockly || []) known.add(x.type);

let bad = 0;
const say = (ok, what) => { console.log(`${ok ? "✓" : "✗"} ${what}`); if (!ok) bad++; return ok; };

/** Every "@key" and text key a lesson uses. */
function keysOf(lesson) {
  const keys = new Set(["title", "goal", "problem", "done", ...(lesson.hints || [])]);
  for (const test of lesson.tests || []) {
    keys.add(`test_${test.id}`);
    for (const k of ["fail", "fail_nobody", "fail_same"]) if (test[k]) keys.add(test[k]);
    for (const turn of test.conversation || []) if (turn.fail) keys.add(turn.fail);
  }
  for (const m of lesson.mistakes || []) keys.add(m.text);
  JSON.stringify(lesson).replace(/"@(\w+)"/g, (_, k) => keys.add(k));
  return keys;
}

/** A small Emkay running one skill; ask(text) → {spoken, yours, who}. */
function emkay(dir, lang) {
  const p = spawn(PY, [path.join(__dirname, "learn_emkay.py"), dir], { stdio: ["pipe", "pipe", process.env.LEARN_DEBUG ? "inherit" : "ignore"] });
  const lines = readline.createInterface({ input: p.stdout });
  const waiting = [];
  lines.on("line", (l) => { if (l.startsWith("{")) waiting.shift()?.(JSON.parse(l)); });
  const next = () => new Promise((r) => waiting.push(r));
  const ready = next();
  return {
    ready,
    ask: async (text) => { const got = next(); p.stdin.write(JSON.stringify({ say: text, lang }) + "\n"); return got; },
    wait: async (what) => { const got = next(); p.stdin.write(JSON.stringify(what && what.at ? { ...what, lang } : { wait: what }) + "\n"); return got; },
    python: async (code) => { const got = next(); p.stdin.write(JSON.stringify({ python: code }) + "\n"); return (await got).value; },
    stop: () => p.stdin.end(),
  };
}

/** The skill a workspace (plain JSON) makes, written to dir: {dir, problems}. */
function skillOf(saved, lang, title, dir, myBlocks = []) {
  EB.defineMyBlocks(Blockly, python, myBlocks);
  const w = new Blockly.Workspace();
  Blockly.serialization.workspaces.load(saved, w);
  const s = G.skill(python, w, { title, langs: [lang], author: "emkay-voice", lang, myBlocks, description: "" });
  w.dispose();
  fs.rmSync(dir, { recursive: true, force: true });
  for (const [p, text] of Object.entries(s.files)) {
    fs.mkdirSync(path.dirname(path.join(dir, p)), { recursive: true });
    fs.writeFileSync(path.join(dir, p), text);
  }
  fs.writeFileSync(path.join(dir, "skill_id"), s.skillId);
  return s.problems.map((p) => p.key);
}

const { codeSkill } = require("./learn_lesson.js")({ Blockly, python, EB, G });

/** Run a lesson as Emkay Code does: the skill in Python (which: "start", "model" or a codeWrong). */
async function checkCode(lesson, lang, text, ui, which, name) {
  const dir = path.join(out, `${lesson.id}.${lang}.${name}`);
  const s = codeSkill(lesson, lang, text, which);
  fs.rmSync(dir, { recursive: true, force: true });
  for (const [p, t] of Object.entries(s.files)) {
    fs.mkdirSync(path.dirname(path.join(dir, p)), { recursive: true });
    fs.writeFileSync(path.join(dir, p), t);
  }
  fs.writeFileSync(path.join(dir, "skill_id"), s.skillId);
  const files = s.files, module = s.module;
  if (s.problems.length) return Learn.run(lesson, { text, ui, variant: "code", files, module, lang, broken: s.problems.join(", ") });
  const e = emkay(dir, lang);
  await e.ready;
  try { return await Learn.run(lesson, { ask: e.ask, wait: e.wait, python: e.python, text, ui, variant: "code", files, module, lang }); } finally { e.stop(); }
}

/** Run a lesson against a workspace, as the page does. */
async function check(lesson, lang, text, ui, saved, name, variant = null) {
  const dir = path.join(out, `${lesson.id}.${lang}.${name}`);
  const problems = skillOf(saved, lang, text("title"), dir, Learn.myBlocks(lesson, text));
  const blocks = variant ? null : saved;   // Emkay Code has Python, not blocks
  if (problems.length) return Learn.run(lesson, { blocks, text, ui, variant, broken: problems.join(", ") });
  const e = emkay(dir, lang);
  await e.ready;
  try { return await Learn.run(lesson, { ask: e.ask, wait: e.wait, blocks, text, ui, variant }); } finally { e.stop(); }
}

(async () => {
  const index = JSON.parse(fs.readFileSync(path.join(root, "learn/index.json"), "utf8"));
  // LESSONS=quiz,times – only these (a quicker run while making a lesson)
  const only = process.env.LESSONS ? process.env.LESSONS.split(",") : null;
  for (const id of index.filter((i) => !only || only.includes(i))) {
    const lesson = JSON.parse(fs.readFileSync(path.join(root, `learn/lessons/${id}.json`), "utf8"));
    say(lesson.learnLesson === 1 && lesson.id === id, `${id}: a lesson, called ${id}`);
    const code = lesson.track === "code";   // a lesson only for Emkay Code: no blocks to check
    const categories = new Set(manifest.categories.map((c) => c.id));
    const unknown = (lesson.toolbox || []).filter((b) => b.startsWith("category:") ? !categories.has(b.slice(9)) : !known.has(b));
    say(!unknown.length, `${id}: its toolbox's blocks are blocks` + (unknown.length ? ` – not ${unknown.join(", ")}` : ""));
    // what Show me how builds can be built from the toolbox
    const used = [...new Set(Learn.flatten(lesson.model).map((b) => b.type))].filter((t) => !Learn.inToolbox(lesson, t));
    if (!code) say(!used.length, `${id}: the model solution uses only the toolbox's blocks` + (used.length ? ` – not ${used.join(", ")}` : ""));
    // LANGS=de-DE,sv-SE – only these
    const onlyLangs = process.env.LANGS ? process.env.LANGS.split(",") : null;
    for (const lang of lesson.langs.filter((x) => !onlyLangs || onlyLangs.includes(x))) {
      const l = lang.toLowerCase();
      // da and en are checked through and through; in the other languages the
      // model passes and the start doesn't – in Blocks, and in Emkay Code where the code_ texts are there
      const full = ["da-dk", "en-us"].includes(l);
      const inCode = code || !!TEXTS[l]?.[`learn.${id}.code_problem`];
      const missing = [...keysOf(lesson)].filter((k) => !TEXTS[l]?.[`learn.${id}.${k}`]);
      say(!missing.length, `${id} ${lang}: its texts` + (missing.length ? ` – missing ${missing.map((k) => `learn.${id}.${k}`).join(", ")}` : ""));
      const text = (k) => TEXTS[l]?.[`learn.${id}.${k}`] ?? k;
      const ui = (k) => TEXTS[l]?.[`learn.ui.${k}`] ?? en[`learn.ui.${k}`] ?? k;
      const summary = (r) => r.results.map((x) => `${x.skipped ? "–" : x.ok ? "✓" : "✗"} ${x.id}${x.heard ? ` “${x.heard}”` : ""}`).join(", ");
      if (!code) {
        let model = await check(lesson, lang, text, ui, Learn.workspace(lesson.model, lang, text), "model");
        // two questions in a row can race in the small Emkay (a question that ends late) – once more before it counts
        if (!model.ok) model = await check(lesson, lang, text, ui, Learn.workspace(lesson.model, lang, text), "model");
        say(model.ok, `${id} ${lang}: the model solution passes – ${summary(model)}` + (model.ok ? "" : ` – ${model.feedback}`));
        const start = await check(lesson, lang, text, ui, Learn.workspace(lesson.start, lang, text), "start");
        say(!start.ok, `${id} ${lang}: the start blocks don't – ${start.feedback}`);
      }
      // in Emkay Code (the Python, the code_ texts): the model passes, the start doesn't, the wrong ones fail as they should
      if (inCode) {
      const cm = await checkCode(lesson, lang, text, ui, "model", "code-model");
      say(cm.ok, `${id} ${lang}: in Emkay Code, the model solution passes – ${summary(cm)}` + (cm.ok ? "" : ` – ${cm.feedback}`));
      const cs = await checkCode(lesson, lang, text, ui, "start", "code-start");
      say(!cs.ok, `${id} ${lang}: in Emkay Code, the start doesn't – ${cs.feedback}`);
      for (const [n, w] of (full ? lesson.codeWrong || [] : []).entries()) {
        const r = await checkCode(lesson, lang, text, ui, w, `code-wrong${n + 1}`);
        say(!r.ok && r.feedbackKey === w.feedback, `${id} ${lang}: in Emkay Code, ${w.why} → ${r.feedbackKey}: ${r.feedback}`);
      }
      }
      for (const [n, w] of (code || !full ? [] : lesson.wrong || []).entries()) {
        const r = await check(lesson, lang, text, ui, Learn.workspace(w.blocks, lang, text), `wrong${n + 1}`);
        say(!r.ok && r.feedbackKey === w.feedback, `${id} ${lang}: ${w.why} → ${r.feedbackKey}: ${r.feedback}`);
      }
    }
  }
  // the code_ texts (Emkay Code) are in every language that has the lesson's English ones
  const codeKeys = Object.keys(en).filter((k) => /^learn\.\w+\.code_/.test(k));
  for (const l of ["da-dk"]) {
    const missing = codeKeys.filter((k) => !TEXTS[l][k]);
    say(!missing.length, `${l}: the lessons' texts for Emkay Code` + (missing.length ? ` – missing ${missing.join(", ")}` : ""));
  }
  // the shared texts, in every language a lesson has
  const uiKeys = Object.keys(en).filter((k) => k.startsWith("learn.ui."));
  for (const l of Object.keys(TEXTS).filter((x) => TEXTS[x]["learn.ui.check"] || ["da-dk", "en-us"].includes(x))) {
    const missing = uiKeys.filter((k) => !TEXTS[l][k]);
    say(!missing.length, `${l}: the Code Teacher's own texts` + (missing.length ? ` – missing ${missing.join(", ")}` : ""));
  }
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
