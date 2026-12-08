#!/usr/bin/env node
// The Code Teacher's lessons for Emkay Code (emkay-voice/code#22): each lesson's start and
// model solution as the skill the blocks make – the Python, its locale/ and the rest – in each
// of its languages, and the Code Teacher's texts. Emkay Code fetches them from
// blocks.emkay.ai/learn/ and runs the same lessons on Python ("let's do the same in code"),
// with the same runner (learn/runner.js).
//
//   learn/skills.json  {lesson: {lang: {start: {skillId, module, files}, model: {…}}}}
//   learn/texts.json   {lang: {key: text}} – learn.* only
//
// The start in code is the lesson's codeStart when it has one (lesson 1 starts from nothing in
// Blocks, but from a skill that says something else in Python), else its start.
//
//   npm i --no-save blockly@$(cat vendor/blockly/VERSION) && node tools/learn_skills.js _site/learn
const fs = require("fs");
const path = require("path");
const Blockly = require("blockly");
const python = require("blockly/python");
const EB = require("../blocks/core.js");
global.EB = EB;
const G = require("../generator.js");
const Learn = require("../learn/runner.js");
const { texts } = require("./build.js");

const root = path.join(__dirname, "..");
const out = process.argv[2] || path.join(root, "learn");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "blocks/index.json"), "utf8"));
for (const c of manifest.categories) for (const id of c.blocks || []) require(path.join(root, "blocks", c.id, `${id}.js`));
const TEXTS = texts();
EB.allTexts = TEXTS;
EB.define(Blockly, python, (k) => TEXTS["en-us"][k] ?? k, manifest);

/** The skill a lesson's workspace makes in one language. */
function skill(saved, lang, text, lesson) {
  const myBlocks = Learn.myBlocks(lesson, text);
  EB.defineMyBlocks(Blockly, python, myBlocks);
  const w = new Blockly.Workspace();
  Blockly.serialization.workspaces.load(Learn.workspace(saved, lang, text), w);
  const s = G.skill(python, w, { title: text("title"), langs: [lang], author: "emkay-voice", lang, myBlocks, description: text("goal") });
  w.dispose();
  return { skillId: s.skillId, module: s.module, files: s.files };
}

const index = JSON.parse(fs.readFileSync(path.join(root, "learn/index.json"), "utf8"));
const skills = {};
for (const id of index) {
  const lesson = JSON.parse(fs.readFileSync(path.join(root, `learn/lessons/${id}.json`), "utf8"));
  skills[id] = {};
  for (const lang of lesson.langs) {
    const text = (k) => TEXTS[lang.toLowerCase()]?.[`learn.${id}.${k}`] ?? k;
    skills[id][lang] = { start: skill(lesson.codeStart || lesson.start, lang, text, lesson), model: skill(lesson.model, lang, text, lesson) };
  }
}
const learnTexts = Object.fromEntries(Object.entries(TEXTS).map(([lang, d]) =>
  [lang, Object.fromEntries(Object.entries(d).filter(([k]) => k.startsWith("learn.")))]));
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, "skills.json"), JSON.stringify(skills) + "\n");
fs.writeFileSync(path.join(out, "texts.json"), JSON.stringify(learnTexts) + "\n");
console.log(`${index.length} lessons → ${path.join(out, "skills.json")} (${fs.statSync(path.join(out, "skills.json")).size} bytes), texts.json`);
