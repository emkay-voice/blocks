// A Code Teacher lesson as a skill (tools/learn_check.js, tools/learn_skills.js): the skill its
// blocks make, in one language – and in Emkay Code, with the lesson's own files on top:
//
//   codeFiles   {path: text} over the start (a lesson only for Emkay Code, track "code": they are
//               the whole package – what the blocks made in it goes)
//   codeModel   {path: text} over the start: the model solution in Python
//   codeWrong   [{why, feedback, files}] over the start: Python that must fail
//
// In a path and a text, {module} is the skill's package, {lang} the language, {class} the skill's
// class, {skill_id} its id; in a text that isn't Python, "@key" is the lesson's text. null deletes.
const Learn = require("../learn/runner.js");

module.exports = function lessonSkills({ Blockly, python, EB, G }) {
  /** The skill a workspace makes: {skillId, module, files}. */
  function made(saved, lang, text, lesson) {
    const myBlocks = Learn.myBlocks(lesson, text);
    EB.defineMyBlocks(Blockly, python, myBlocks);
    const w = new Blockly.Workspace();
    Blockly.serialization.workspaces.load(Learn.workspace(saved, lang, text), w);
    const s = G.skill(python, w, { title: text("title"), langs: [lang], author: "emkay-voice", lang, myBlocks, description: text("goal") });
    w.dispose();
    return { skillId: s.skillId, module: s.module, files: { ...s.files }, problems: s.problems.map((p) => p.key) };
  }

  /** Lay {path: text} over a skill's files. */
  function over(skill, layer, lang, text) {
    const cls = (skill.files[`${skill.module}/__init__.py`] || "").match(/class (\w+)\(/)?.[1] || "LearnSkill";
    const sub = (s) => String(s).replace(/\{module\}/g, skill.module).replace(/\{lang\}/g, lang)
      .replace(/\{class\}/g, cls).replace(/\{skill_id\}/g, skill.skillId);
    for (const [p, v] of Object.entries(layer || {})) {
      const path = sub(p);
      if (v === null) { delete skill.files[path]; continue; }
      let t = sub(v);
      if (!path.endsWith(".py")) t = t.replace(/@([a-z]\w*)/g, (m, k) => text(k));
      skill.files[path] = t && !t.endsWith("\n") ? t + "\n" : t;
    }
    return skill;
  }

  /** A lesson's skill in Emkay Code: which = "start" | "model" | a codeWrong entry. */
  function codeSkill(lesson, lang, text, which) {
    const skill = made(lesson.codeStart || lesson.start, lang, text, lesson);
    if (lesson.track === "code") {
      // only the frame (pyproject, README …) from the blocks: the package is the lesson's own
      for (const p of Object.keys(skill.files)) if (p.startsWith(`${skill.module}/`) || p.startsWith("test/")) delete skill.files[p];
      skill.problems = [];
    }
    over(skill, lesson.codeFiles, lang, text);
    if (which === "model") {
      if (lesson.track !== "code" && !lesson.codeModel) return made(lesson.model, lang, text, lesson);
      over(skill, lesson.codeModel, lang, text);
    } else if (which && which.files) over(skill, which.files, lang, text);
    return skill;
  }

  return { made, over, codeSkill };
};
