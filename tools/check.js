#!/usr/bin/env node
// Make a skill from every example, with the blocks in every language of
// locale/, in Node with Blockly's headless workspace – the same
// blocks/, generator.js and texts as the page – and write the skills to
// <out>/<example>.<lang>/ so tools/load_check.py can load and run them.
//
//   npm i --no-save blockly@$(cat vendor/blockly/VERSION) && node tools/check.js /tmp/check
const fs = require("fs");
const path = require("path");
const Blockly = require("blockly");
const python = require("blockly/python");
const EB = require("../blocks/core.js");
global.EB = EB;   // as on the page: some blocks (a block of your own's parts) make their Python with EB.
const G = require("../generator.js");
const EmkayPlan = require("../plan.js");
const { texts } = require("./build.js");

const out = process.argv[2] || "/tmp/emkay-blocks-check";
const root = path.join(__dirname, "..");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "blocks/index.json"), "utf8"));
let bad = 0;

// every block in the manifest has its file, and every file is in the manifest
const listed = new Set(manifest.categories.flatMap((c) => (c.blocks || []).map((id) => `${c.id}/${id}.js`)));
for (const f of listed) require(path.join(root, "blocks", f));
for (const c of fs.readdirSync(path.join(root, "blocks"))) {
  if (!fs.statSync(path.join(root, "blocks", c)).isDirectory()) continue;
  for (const f of fs.readdirSync(path.join(root, "blocks", c))) {
    if (!listed.has(`${c}/${f}`)) { console.log(`✗ blocks/${c}/${f} is not in blocks/index.json`); bad++; }
  }
}

// every text a block or the page uses is in English, the fallback
const TEXTS = texts();
const en = TEXTS["en-us"];
EB.allTexts = TEXTS;   // as on the page: the lines a skill gets from Blocks (generator.js)
// a skill says them in its own language, so every language must have them
for (const [name, key] of EB.skillDialogs) {
  for (const lang of Object.keys(TEXTS)) if (!TEXTS[lang][key]) { console.log(`✗ ${name}: no ${key} in ${lang}`); bad++; }
}
for (const b of EB.blocks.values()) {
  const short = b.type.replace(/^emkay_/, "");
  b.json((part) => {
    if (!(`blocks.${short}.${part}` in en)) { console.log(`✗ no English text blocks.${short}.${part}`); bad++; }
    return "";
  });
  if (!(`blocks.${short}.tip` in en)) { console.log(`✗ no English text blocks.${short}.tip`); bad++; }
  // what Emkay says about it in "Show me how it's made" (teacher.js, emkay-voice/blocks#12)
  const teach = short === "sentence" ? ["teach_heard", "teach_said", "teach_or", "teach_or_said"] : ["teach"];
  for (const k of teach) if (!(`blocks.${short}.${k}` in en)) { console.log(`✗ no English text blocks.${short}.${k}`); bad++; }
}

const examples = JSON.parse(fs.readFileSync(path.join(root, "examples/index.json"), "utf8"));
/** A saved workspace without the blocks' own ids – random each time – so an example's repository only changes when it does. */
function withoutBlockIds(o) {
  if (Array.isArray(o)) return o.map(withoutBlockIds);
  if (!o || typeof o !== "object") return o;
  return Object.fromEntries(Object.entries(o).filter(([k]) => !(k === "id" && typeof o.type === "string")).map(([k, v]) => [k, withoutBlockIds(v)]));
}
/**
 * An example's own icon instead of the stand-in every skill starts with (generator.js standInIcon):
 * icon.svg (and icon.png) from examples/icons/, drawn by emkay-voice/design's tools/make_icons.py
 * (the example family), and pyproject's Icon. README and skill.json already point at icon.svg.
 * Changes `files` in place; returns the icon files to copy.
 */
function exampleIcon(name, files) {
  const base = path.join(root, "examples/icons", name.replace(/^ovos-skill-/, ""));
  if (!fs.existsSync(base + ".svg")) return [];
  delete files["icon.svg"];
  files["pyproject.toml"] = files["pyproject.toml"].replace(/\n# how OpenVoiceOS finds the skill/,
    `\n[project.urls]\nIcon = "https://raw.githubusercontent.com/emkay-voice/${name}/main/icon.svg"\n\n# how OpenVoiceOS finds the skill`);
  return [["icon.svg", base + ".svg"], ["icon.png", base + ".png"]];
}
for (const lang of Object.keys(TEXTS)) {
  const t = (k) => TEXTS[lang][k] ?? en[k] ?? k;
  EB.define(Blockly, python, t, manifest);
  // the blocks build in this language (their JSON is valid)
  const ws = new Blockly.Workspace();
  for (const type of EB.blocks.keys()) ws.newBlock(type);
  ws.dispose();
  // the examples become skills – once, with the page in English and in Danish
  if (!["en-us", "da-dk"].includes(lang)) { console.log(`✓ ${lang}: the blocks build`); continue; }
  const short = lang.split("-")[0];
  for (const { id } of examples) {
    const ex = JSON.parse(fs.readFileSync(path.join(root, `examples/${id}.json`), "utf8"));
    const project = G.example(ex, short);
    EB.defineMyBlocks(Blockly, python, project.myBlocks);
    const w = new Blockly.Workspace();
    Blockly.serialization.workspaces.load(project.workspace, w);
    const s = G.skill(python, w, { ...project, author: "emkay-voice", lang: project.langs[0] });
    const dir = path.join(out, `${id}.${short}`);
    fs.rmSync(dir, { recursive: true, force: true });
    for (const [p, text] of Object.entries(s.files)) {
      fs.mkdirSync(path.dirname(path.join(dir, p)), { recursive: true });
      fs.writeFileSync(path.join(dir, p), text);
    }
    fs.writeFileSync(path.join(dir, "skill_id"), s.skillId);
    fs.writeFileSync(path.join(dir, "requirements.txt"), s.requirements.map((r) => r + "\n").join(""));
    const problems = s.problems.map((p) => p.key + (p.lang ? ` ${p.lang}` : ""));
    console.log(`${problems.length ? "✗" : "✓"} ${lang}: ${id} → ${s.skillId}, ${Object.keys(s.files).length} files` +
      (problems.length ? ` – ${problems.join(", ")}` : ""));
    if (problems.length) bad++;
    // an example with a repository of its own (emkay-voice/<name>): the skill as it goes there, with
    // its blocks.json, so it opens as blocks again (CI keeps the repositories in step)
    if (short === "en" && ex.skillId) {
      const repo = path.join(out + "-repos", ex.skillId.split(".")[0]);
      fs.rmSync(repo, { recursive: true, force: true });
      const blocksJson = { emkayBlocks: 1, title: project.title, author: "emkay-voice", description: project.description,
                           langs: project.langs, myBlocks: project.myBlocks, skillId: ex.skillId,
                           workspace: withoutBlockIds(Blockly.serialization.workspaces.save(w)) };
      const readme = s.files["README.md"].replace(/<you>/g, "emkay-voice").replace(/\n## License\n/,
        `\nOne of Emkay Blocks' examples – [open it as blocks](https://blocks.emkay.ai/?example=${id}), or start your own from it in\n` +
        "Emkay Code (*Emkay: New skill…*). This repository is made from the example by Emkay Blocks' CI\n" +
        `([emkay-voice/blocks](https://github.com/emkay-voice/blocks/blob/main/examples/${id}.json)): change it there.\n\n## License\n`);
      const files = { ...s.files, "README.md": readme, "blocks.json": JSON.stringify(blocksJson, null, 1) + "\n",
                      LICENSE: fs.readFileSync(path.join(root, "LICENSE"), "utf8") };
      const icons = exampleIcon(path.basename(repo), files);
      for (const [p, text] of Object.entries(files)) {
        fs.mkdirSync(path.dirname(path.join(repo, p)), { recursive: true });
        fs.writeFileSync(path.join(repo, p), text);
      }
      for (const [p, from] of icons) fs.copyFileSync(from, path.join(repo, p));
    }
    w.dispose();
  }
  // a plan – what "make it by talking" fills in (plan.js, #12) – makes blocks that make a skill
  if (lang !== "en-us") continue;
  const plan = EmkayPlan.toWorkspace({ title: "Good night", lang: "en-US", when: [
    { said: ["good night", "we are going to bed"], do: [
      { say: "Sleep well!" }, { ask: "What's your name?", into: "name" }, { say: "Sweet dreams, {name}." },
      { house: "turn off the lights in the living room" }, { say_one_of: ["See you tomorrow.", "Good night."] },
      { show: "Zzz" }, { wait: 1 }] },
    { asked: ["what is the best pizza"], answer: "Margherita, of course." }] });
  const pw = new Blockly.Workspace();
  Blockly.serialization.workspaces.load(plan.workspace, pw);
  const ps = G.skill(python, pw, { ...plan, author: "emkay-voice", lang: "en-US" });
  const pdir = path.join(out, "plan.en");
  fs.rmSync(pdir, { recursive: true, force: true });
  for (const [p, text] of Object.entries(ps.files)) {
    fs.mkdirSync(path.dirname(path.join(pdir, p)), { recursive: true });
    fs.writeFileSync(path.join(pdir, p), text);
  }
  fs.writeFileSync(path.join(pdir, "skill_id"), ps.skillId);
  fs.writeFileSync(path.join(pdir, "requirements.txt"), ps.requirements.map((r) => r + "\n").join(""));
  const pp = ps.problems.map((p) => p.key + (p.lang ? ` ${p.lang}` : ""));
  console.log(`${pp.length ? "✗" : "✓"} ${lang}: a plan → ${ps.skillId}, ${pw.getAllBlocks(false).length} blocks` + (pp.length ? ` – ${pp.join(", ")}` : ""));
  if (pp.length) bad++;
  pw.dispose();
  // a plan with the home (#12): when the front door opens, say hello and turn on the living room
  const hp = EmkayPlan.toWorkspace({ title: "Welcome home", lang: "en-US", when: [
    { home: "contact.opened", name: "Front door", do: [{ say: "Welcome home!" }, { turn: "on", name: "Living room" }, { scene: "Evening" }] }] });
  const hw = new Blockly.Workspace();
  Blockly.serialization.workspaces.load(hp.workspace, hw);
  const hs = G.skill(python, hw, { ...hp, author: "emkay-voice", lang: "en-US" });
  const hpp = hs.problems.map((p) => p.key);
  const hasAll = ["emkay_when_home", "emkay_home_turn", "emkay_home_scene"].every((t) => hw.getAllBlocks(false).some((b) => b.type === t));
  console.log(`${hpp.length || !hasAll ? "✗" : "✓"} ${lang}: a plan with the home → ${hw.getAllBlocks(false).length} blocks` + (hpp.length ? ` – ${hpp.join(", ")}` : ""));
  if (hpp.length || !hasAll) bad++;
  // where it should run (#66): starts by itself → the house; it says something → quiet there; the room needs a name
  const hplace = G.advice(hs.place, "emkay").join() === "ui.place.auto_on_emkay" &&
    G.advice(hs.place, "house").join() === "ui.place.quiet_in_house" && /home_unreachable/.test(Object.keys(hs.package).join());
  hw.getAllBlocks(false).find((b) => b.type === "emkay_home_turn").setFieldValue("", "NAME");
  const here = G.skill(python, hw, { ...hp, author: "emkay-voice", lang: "en-US" }).problems.some((p) => p.key === "ui.problem.home_here");
  console.log(`${hplace && here ? "✓" : "✗"} ${lang}: where the home plan fits, and "this room" in a skill that starts by itself`);
  if (!hplace || !here) bad++;
  hw.dispose();
  // what OpenVoiceOS runs (#23): when Emkay starts, when someone says stop (with an "if"), when the skill closes
  const say = (text) => ({ block: { type: "emkay_say", data: JSON.stringify({ "en-US": text }), fields: { TEXT: text } } });
  const lw = new Blockly.Workspace();
  Blockly.serialization.workspaces.load({ blocks: { languageVersion: 0, blocks: [
    { type: "emkay_on_start", x: 0, y: 0, inputs: { DO: say("Hello.") } },
    { type: "emkay_on_stop", x: 0, y: 100, inputs: { IF: { block: { type: "logic_boolean", fields: { BOOL: "TRUE" } } }, DO: say("Stopped.") } },
    { type: "emkay_on_close", x: 0, y: 200, inputs: { DO: say("Bye.") } }] } }, lw);
  const ls = G.skill(python, lw, { title: "Lifecycle", langs: ["en-US"], author: "emkay-voice", lang: "en-US", myBlocks: [] });
  const ldir = path.join(out, "lifecycle.en");
  fs.rmSync(ldir, { recursive: true, force: true });
  for (const [p, text] of Object.entries(ls.files)) {
    fs.mkdirSync(path.dirname(path.join(ldir, p)), { recursive: true });
    fs.writeFileSync(path.join(ldir, p), text);
  }
  fs.writeFileSync(path.join(ldir, "skill_id"), ls.skillId);
  fs.writeFileSync(path.join(ldir, "requirements.txt"), ls.requirements.map((r) => r + "\n").join(""));
  const lp = ls.problems.map((p) => p.key + (p.lang ? ` ${p.lang}` : ""));
  const lok = !lp.length && /def can_stop\(self, message=None\):\n.*\n\s+return bool\(True\)/.test(ls.files[`${ls.module}/__init__.py`]) &&
    /def shutdown\(self[^)]*\):/.test(ls.files[`${ls.module}/__init__.py`]);
  console.log(`${lok ? "✓" : "✗"} ${lang}: when Emkay starts, someone says stop, the skill closes → ${ls.skillId}` + (lp.length ? ` – ${lp.join(", ")}` : ""));
  if (!lok) bad++;
  lw.dispose();
  // when someone asks something (#29): the answer worked out from what was asked – next to a fixed one
  const aw = new Blockly.Workspace();
  const backwards = { id: "backwards", name: "backwards", kind: "value", inputs: [{ name: "question", type: "text" }], packages: [],
    code: 'import re\nm = re.match(r"what is (\\w+) backwards", question or "")\nreturn m.group(1)[::-1] if m else None' };
  EB.defineMyBlocks(Blockly, python, [backwards]);
  Blockly.serialization.workspaces.load({ blocks: { languageVersion: 0, blocks: [
    { type: "emkay_when_asked", x: 0, y: 0, data: JSON.stringify({ "en-US": "In the hall." }), fields: { TEXT: "In the hall." },
      inputs: { SENTENCES: { block: { type: "emkay_sentence", data: JSON.stringify({ "en-US": "where are my keys" }) } } } },
    { type: "emkay_when_asked_any", x: 0, y: 150, inputs: { ANSWER: { block: { type: "emkay_my_backwards", inputs: { IN_0: { block: { type: "emkay_asked" } } } } } } }] } }, aw);
  const as = G.skill(python, aw, { title: "Backwards", langs: ["en-US"], author: "emkay-voice", lang: "en-US", myBlocks: [backwards] });
  const adir = path.join(out, "backwards.en");
  fs.rmSync(adir, { recursive: true, force: true });
  for (const [p, text] of Object.entries(as.files)) {
    fs.mkdirSync(path.dirname(path.join(adir, p)), { recursive: true });
    fs.writeFileSync(path.join(adir, p), text);
  }
  fs.writeFileSync(path.join(adir, "skill_id"), as.skillId);
  fs.writeFileSync(path.join(adir, "requirements.txt"), as.requirements.map((r) => r + "\n").join(""));
  const ap = as.problems.map((p) => p.key + (p.lang ? ` ${p.lang}` : ""));
  const aok = !ap.length && (as.files[`${as.module}/__init__.py`].match(/@common_query\(\)/g) || []).length === 1;
  console.log(`${aok ? "✓" : "✗"} ${lang}: when someone asks, and when someone asks something → ${as.skillId}` + (ap.length ? ` – ${ap.join(", ")}` : ""));
  if (!aok) bad++;
  aw.dispose();
  // a random number both in the skill and in a block of your own: my_blocks.py needs the import too
  const rw = new Blockly.Workspace();
  const roll = { id: "roll", name: "roll", kind: "do", inputs: [], packages: [], code: "pass", blocks: true };
  const random = () => ({ VALUE: { block: { type: "math_random_int", inputs: { FROM: { block: { type: "math_number", fields: { NUM: 1 } } },
    TO: { block: { type: "math_number", fields: { NUM: 6 } } } } } } });
  EB.defineMyBlocks(Blockly, python, [roll]);
  Blockly.serialization.workspaces.load({ variables: [{ name: "number", id: "n" }], blocks: { languageVersion: 0, blocks: [
    { type: "emkay_when_said", x: 0, y: 0, inputs: { SENTENCES: { block: { type: "emkay_sentence", data: JSON.stringify({ "en-US": "roll twice" }) } },
      DO: { block: { type: "variables_set", fields: { VAR: { id: "n" } }, inputs: random(), next: { block: { type: "emkay_my_roll", next: say("Rolled.") } } } } } },
    { type: "emkay_define", x: 0, y: 200, data: JSON.stringify({ id: "roll" }), fields: { NAME: "roll" },
      inputs: { DO: { block: { type: "variables_set", fields: { VAR: { id: "n" } }, inputs: random() } } } }] } }, rw);
  const rs = G.skill(python, rw, { title: "Roll Twice", langs: ["en-US"], author: "emkay-voice", lang: "en-US", myBlocks: [roll] });
  const rok = !rs.problems.length && /import random/.test(rs.package["__init__.py"]) && /import random/.test(rs.package["my_blocks.py"]);
  console.log(`${rok ? "✓" : "✗"} ${lang}: what a block of your own needs imported, when the skill needs it too`);
  if (!rok) bad++;
  rw.dispose();
  // something to play found by the skill itself, what the media player shows, and a fallback that decides itself (#36)
  const mw = new Blockly.Workspace();
  const item = (title) => ({ block: { type: "emkay_media_item", fields: { KIND: "RADIO" }, inputs: {
    TITLE: { block: { type: "text", fields: { TEXT: title } } }, URL: { block: { type: "text", fields: { TEXT: "https://example.org/stream" } } },
    SURE: { block: { type: "math_number", fields: { NUM: 90 } } } } } });
  Blockly.serialization.workspaces.load({ blocks: { languageVersion: 0, blocks: [
    { type: "emkay_station", x: 0, y: 0, fields: { NAME: "Fixed FM", WORDS: "", URL: "https://example.org/fixed", IMAGE: "" } },
    { type: "emkay_when_play", x: 0, y: 200, inputs: { FOUND: item("Found FM") } },
    { type: "emkay_featured", x: 0, y: 400, inputs: { FOUND: item("Found FM") } },
    { type: "emkay_when_not_understood_any", x: 0, y: 600, inputs: { TRY: { block: { type: "logic_compare", fields: { OP: "EQ" },
      inputs: { A: { block: { type: "emkay_said" } }, B: { block: { type: "text", fields: { TEXT: "zzz" } } } } } } } }] } }, mw);
  const ms = G.skill(python, mw, { title: "Found Media", langs: ["en-US"], author: "emkay-voice", lang: "en-US", myBlocks: [] });
  const mdir = path.join(out, "found_media.en");
  fs.rmSync(mdir, { recursive: true, force: true });
  for (const [p, text] of Object.entries(ms.files)) {
    fs.mkdirSync(path.dirname(path.join(mdir, p)), { recursive: true });
    fs.writeFileSync(path.join(mdir, p), text);
  }
  fs.writeFileSync(path.join(mdir, "skill_id"), ms.skillId);
  fs.writeFileSync(path.join(mdir, "requirements.txt"), ms.requirements.map((r) => r + "\n").join(""));
  const mp = ms.problems.map((p) => p.key + (p.lang ? ` ${p.lang}` : ""));
  const mpy = ms.files[`${ms.module}/__init__.py`];
  const mok = !mp.length && (mpy.match(/def __init__\(/g) || []).length === 1 && (mpy.match(/def _media_list\(/g) || []).length === 1;
  console.log(`${mok ? "✓" : "✗"} ${lang}: something to play it finds itself, what the media player shows, a fallback that decides → ${ms.skillId}` + (mp.length ? ` – ${mp.join(", ")}` : ""));
  if (!mok) bad++;
  mw.dispose();
  // what happens around the skill, the log, and a setting changed in the control panel (#38)
  const ew = new Blockly.Workspace();
  const saying = (text, next) => ({ block: { type: "emkay_say", fields: { TEXT: text }, ...(next ? { next } : {}) } });
  Blockly.serialization.workspaces.load({ blocks: { languageVersion: 0, blocks: [
    { type: "emkay_setting", x: 0, y: 0, fields: { KEY: "name", KIND: "text", DEFAULT: "Emkay", TEXT: "Name" } },
    { type: "emkay_when_emkay", x: 0, y: 200, fields: { EVENT: "wakeword" }, inputs: { DO: { block: { type: "emkay_log", fields: { LEVEL: "info" },
      inputs: { TEXT: { block: { type: "text", fields: { TEXT: "woken" } } } }, next: saying("I'm awake") } } } },
    { type: "emkay_when_emkay", x: 0, y: 400, fields: { EVENT: "heard" }, inputs: { DO: saying("You said something") } },
    { type: "emkay_when_setting_changed", x: 0, y: 600, inputs: { DO: saying("Something changed") } }] } }, ew);
  const es = G.skill(python, ew, { title: "Around Me", langs: ["en-US"], author: "emkay-voice", lang: "en-US", myBlocks: [] });
  const edir = path.join(out, "around_me.en");
  fs.rmSync(edir, { recursive: true, force: true });
  for (const [p, text] of Object.entries(es.files)) {
    fs.mkdirSync(path.dirname(path.join(edir, p)), { recursive: true });
    fs.writeFileSync(path.join(edir, p), text);
  }
  fs.writeFileSync(path.join(edir, "skill_id"), es.skillId);
  fs.writeFileSync(path.join(edir, "requirements.txt"), es.requirements.map((r) => r + "\n").join(""));
  const ep = es.problems.map((p) => p.key + (p.lang ? ` ${p.lang}` : ""));
  const epy = es.files[`${es.module}/__init__.py`];
  const eok = !ep.length && epy.includes('"recognizer_loop:wakeword"') && epy.includes('"recognizer_loop:utterance"') &&
    /self\.settings_change_callback = self\./.test(epy) && /self\.log\.info\(str\(['"]woken['"]\)\)/.test(epy) && Object.keys(es.files).some((f) => f.endsWith("settingsmeta.json"));
  console.log(`${eok ? "✓" : "✗"} ${lang}: when Emkay hears the wake word, the log, when a setting is changed → ${es.skillId}` + (ep.length ? ` – ${ep.join(", ")}` : ""));
  if (!eok) bad++;
  ew.dispose();
  // a conversation (#42): a sentence starts it, what is said next comes to "when we're talking" first
  const cw = new Blockly.Workspace();
  Blockly.serialization.workspaces.load({ blocks: { languageVersion: 0, blocks: [
    { type: "emkay_when_said", x: 0, y: 0, inputs: { SENTENCES: { block: { type: "emkay_sentence", data: JSON.stringify({ "en-US": "let's talk" }) } },
      DO: { block: { type: "emkay_keep_talking", next: { block: { type: "emkay_say", fields: { TEXT: "Sure, go on" } } } } } } },
    { type: "emkay_when_talking", x: 0, y: 300, inputs: { IF: { block: { type: "logic_compare", fields: { OP: "EQ" },
      inputs: { A: { block: { type: "emkay_said" } }, B: { block: { type: "text", fields: { TEXT: "and tomorrow" } } } } } },
      DO: { block: { type: "emkay_say", fields: { TEXT: "Tomorrow too" }, next: { block: { type: "emkay_end_talking" } } } } } }] } }, cw);
  const cs = G.skill(python, cw, { title: "Talk More", langs: ["en-US"], author: "emkay-voice", lang: "en-US", myBlocks: [] });
  const cdir = path.join(out, "talk_more.en");
  fs.rmSync(cdir, { recursive: true, force: true });
  for (const [p, text] of Object.entries(cs.files)) {
    fs.mkdirSync(path.dirname(path.join(cdir, p)), { recursive: true });
    fs.writeFileSync(path.join(cdir, p), text);
  }
  fs.writeFileSync(path.join(cdir, "skill_id"), cs.skillId);
  fs.writeFileSync(path.join(cdir, "requirements.txt"), cs.requirements.map((r) => r + "\n").join(""));
  const cp = cs.problems.map((p) => p.key + (p.lang ? ` ${p.lang}` : ""));
  const cpy = cs.files[`${cs.module}/__init__.py`];
  const cok = !cp.length && /def converse\(self, message=None\)/.test(cpy) && /\(ConversationalSkill\)/.test(cpy) && cpy.includes("self.activate()") && cpy.includes("self.deactivate()");
  console.log(`${cok ? "✓" : "✗"} ${lang}: when we're talking, keep the conversation going → ${cs.skillId}` + (cp.length ? ` – ${cp.join(", ")}` : ""));
  if (!cok) bad++;
  cw.dispose();
  // the screen (#44): a title and a text, a table, it worked, busy – a sentence each, in one skill
  const sw = new Blockly.Workspace();
  const txt = (v) => ({ block: { type: "text", fields: { TEXT: v } } });
  const list = (...xs) => ({ block: { type: "lists_create_with", extraState: { itemCount: xs.length }, inputs: Object.fromEntries(xs.map((x, i) => [`ADD${i}`, x])) } });
  const when = (y, said, block) => ({ type: "emkay_when_said", x: 0, y, inputs: {
    SENTENCES: { block: { type: "emkay_sentence", data: JSON.stringify({ "en-US": said }) } },
    DO: { block: { ...block, next: { block: { type: "emkay_say", fields: { TEXT: "There" } } } } } } });
  Blockly.serialization.workspaces.load({ blocks: { languageVersion: 0, blocks: [
    when(0, "show the recipe", { type: "emkay_show_titled", inputs: { TITLE: txt("Pancakes"), TEXT: txt("Eggs, milk and flour") } }),
    when(200, "show the scores", { type: "emkay_show_table", inputs: { TITLE: txt("Scores"), COLUMNS: list(txt("Name"), txt("Points")),
      ROWS: list(list(txt("Ann"), txt("3")), txt("Bo")) } }),
    when(400, "did it work", { type: "emkay_show_done", fields: { HOW: "True" }, inputs: { TEXT: txt("The lights are on") } }),
    when(600, "are you busy", { type: "emkay_show_busy", inputs: { TEXT: txt("Fetching the news") } }),
    when(800, "count down for the eggs", { type: "emkay_show_countdown", fields: { UNIT: "60" },
      inputs: { AMOUNT: { block: { type: "math_number", fields: { NUM: 3 } } }, LABEL: txt("Eggs") } }),
    when(1000, "show me the clock", { type: "emkay_show_clock" })] } }, sw);
  const ss = G.skill(python, sw, { title: "On Screen", langs: ["en-US"], author: "emkay-voice", lang: "en-US", myBlocks: [] });
  const sdir = path.join(out, "on_screen.en");
  fs.rmSync(sdir, { recursive: true, force: true });
  for (const [p, text] of Object.entries(ss.files)) {
    fs.mkdirSync(path.dirname(path.join(sdir, p)), { recursive: true });
    fs.writeFileSync(path.join(sdir, p), text);
  }
  fs.writeFileSync(path.join(sdir, "skill_id"), ss.skillId);
  fs.writeFileSync(path.join(sdir, "requirements.txt"), ss.requirements.map((r) => r + "\n").join(""));
  const sp = ss.problems.map((p) => p.key + (p.lang ? ` ${p.lang}` : ""));
  const spy = ss.files[`${ss.module}/__init__.py`];
  const sok = !sp.length && ["show_text(str(text), title=", 'show_page("SYSTEM_table")', "show_status_animation(", "show_loading_animation(", 'show_page("SYSTEM_timer"', 'show_page("SYSTEM_clock")'].every((x) => spy.includes(x));
  console.log(`${sok ? "✓" : "✗"} ${lang}: a title and a text, a table, it worked, busy, a countdown, the clock → ${ss.skillId}` + (sp.length ? ` – ${sp.join(", ")}` : ""));
  if (!sok) bad++;
  sw.dispose();
  // a block of your own made of blocks, with Blocks' function blocks inside (show, wait, days until):
  // their functions come along into my_blocks.py (#44)
  const dmine = [{ id: "d1", name: "show it", kind: "do", inputs: [], code: "pass", blocks: true }];
  EB.defineMyBlocks(Blockly, python, dmine);
  const dw = new Blockly.Workspace();
  Blockly.serialization.workspaces.load({ blocks: { languageVersion: 0, blocks: [
    { type: "emkay_on_start", x: 0, y: 0, inputs: { DO: { block: { type: "emkay_my_d1", next: { block: { type: "emkay_say", fields: { TEXT: "Shown" } } } } } } },
    { type: "emkay_define", x: 0, y: 300, data: JSON.stringify({ id: "d1" }), fields: { NAME: "show it" }, inputs: { DO: { block: {
      type: "emkay_show_titled", inputs: { TITLE: txt("Pancakes"), TEXT: txt("Eggs") }, next: { block: { type: "emkay_wait",
        next: { block: { type: "emkay_local_set", fields: { NAME: "d" }, inputs: { VALUE: { block: { type: "emkay_days_until" } } } } } } } } } } }] } }, dw);
  const ds = G.skill(python, dw, { title: "Made Of Blocks", langs: ["en-US"], author: "emkay-voice", lang: "en-US", myBlocks: dmine });
  const ddir = path.join(out, "made_of_blocks.en");
  fs.rmSync(ddir, { recursive: true, force: true });
  for (const [p, text] of Object.entries(ds.files)) {
    fs.mkdirSync(path.dirname(path.join(ddir, p)), { recursive: true });
    fs.writeFileSync(path.join(ddir, p), text);
  }
  fs.writeFileSync(path.join(ddir, "skill_id"), ds.skillId);
  fs.writeFileSync(path.join(ddir, "requirements.txt"), ds.requirements.map((r) => r + "\n").join(""));
  const dmb = ds.files[`${ds.module}/my_blocks.py`] || "";
  const dok = !ds.problems.length && ["def _show_titled(", "def _wait(", "def _days_until("].every((x) => dmb.includes(x));
  console.log(`${dok ? "✓" : "✗"} ${lang}: a block made of blocks has the functions of the blocks inside → ${ds.skillId}`);
  if (!dok) bad++;
  dw.dispose();
  // … and in two languages – what describing it to a model gives, translated on the device (model.js)
  const two = EmkayPlan.toWorkspace({ title: { "en-US": "Hello", "da-DK": "Hej" }, lang: "da-DK", when: [
    { said: [{ "en-US": "hello emkay", "da-DK": "hej emkay" }], do: [{ say: { "en-US": "Hello there!", "da-DK": "Hej med dig!" } }] }] });
  const tw = new Blockly.Workspace();
  Blockly.serialization.workspaces.load(two.workspace, tw);
  const ts = G.skill(python, tw, { ...two, author: "emkay-voice", lang: "da-DK" });
  const tp = ts.problems.map((p) => p.key + (p.lang ? ` ${p.lang}` : ""));
  const ok2 = !tp.length && two.langs.length === 2 && ts.files[`${ts.module}/locale/da-DK/say_1.dialog`]?.includes("Hej med dig");
  console.log(`${ok2 ? "✓" : "✗"} ${lang}: a plan in two languages → ${two.langs.join(", ")}` + (tp.length ? ` – ${tp.join(", ")}` : ""));
  if (!ok2) bad++;
  tw.dispose();
}
// a skill downloaded as a zip opens again with its own pictures and sounds (media/<name>.b64)
const { makeZip, readZip } = require("vm").runInThisContext(
  `(() => { ${fs.readFileSync(path.join(root, "zip.js"), "utf8")}\nreturn { makeZip, readZip }; })()`);
(async () => {
  const sound = "my-skill/my_skill/media/boing.mp3.b64";
  const back = await readZip(new Uint8Array(await makeZip({ "my-skill/blocks.json": "{}", [sound]: "Ym9pbmc=" }).arrayBuffer()), {});
  const zok = back["my_skill/media/boing.mp3.b64"] === "Ym9pbmc=";
  console.log(`${zok ? "✓" : "✗"} a zip keeps the skill's own pictures and sounds`);
  process.exit(bad || !zok ? 1 : 0);
})();
