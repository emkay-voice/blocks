// The Code Teacher in Emkay Blocks (emkay-voice/blocks#76): "Learn to code".
//
// A lesson is a problem to solve with blocks: the learner builds, presses
// Check my solution, and Emkay – next to the blocks – says the lesson's
// sentences to the learner's skill itself and listens for what it answers.
// What failed is said, not the solution; a hint ladder ends in Show me how
// (teacher.js) for exactly this lesson, after which the learner's own blocks
// come back.
//
// The lessons are data (learn/lessons/<id>.json, texts in locale/), and the
// tests are run by learn/runner.js – shared with Emkay Code, so this file is
// only the page's part: the card, the toolbox of the step, and how a sentence
// reaches Emkay (the dev bridge).
window.Learn = (() => {
  "use strict";

  const STATE = "emkay-blocks-learn";          // {active: id, done: {id: true}, hints: {id: n}, tries: {id: n}, log: {id: {at, hints, tries}}}
  const BEFORE = "emkay-blocks-before-learn";  // the learner's own skill, while a lesson is on
  let index = null, lessons = {}, active = null, busy = false;
  // active: {lesson, lang, text(key), hints: how many shown, checked: a check has failed}

  const state = () => { try { return JSON.parse(localStorage.getItem(STATE) || "{}"); } catch { return {}; } };
  const keep = (s) => { try { localStorage.setItem(STATE, JSON.stringify(s)); } catch {} };

  // ------------------------------------------------------------ texts
  /** The language a lesson is done in: the page's, if the lesson has it – else English. */
  const langFor = (lesson) => lesson.langs.find((l) => sameLang(l, skillTag(pageLang))) ||
    lesson.langs.find((l) => sameLang(l, "en-US")) || lesson.langs[0];
  const textOf = (lesson, lang) => (k) => TEXTS[lang.toLowerCase()]?.[`learn.${lesson.id}.${k}`] ?? TEXTS["en-us"]?.[`learn.${lesson.id}.${k}`] ?? k;
  const ui = (k) => t(`learn.ui.${k}`);
  /** *a block's name* in a text → emphasised; the rest as text. */
  const html = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/\*([^*]+)\*/g, "<em>$1</em>");
  const aloud = (s) => String(s ?? "").replace(/\*/g, "");

  /** Emkay says it, when it is up and speaks the lesson's language; always on the card too. */
  function speak(s) {
    if (active && EmkayBridge.ready && sameLang(EmkayBridge.lang, active.lang)) EmkayBridge.speak(aloud(s)).catch(() => {});
  }

  // --------------------------------------------------------- the lessons
  async function lessonsReady() {
    if (index) return;
    const all = await (await fetch(vurl("learn/index.json"))).json();
    await Promise.all(all.map(async (id) => { lessons[id] = await (await fetch(vurl(`learn/lessons/${id}.json`))).json(); }));
    // the Python course's own lessons are for Emkay Code
    index = all.filter((id) => lessons[id].track !== "code");
  }

  function renderList() {
    const box = $("learn-list"), s = state();
    box.innerHTML = "";
    const head = document.createElement("small");
    head.className = "ln-pick";
    head.textContent = ui("pick");
    box.append(head);
    index.forEach((id, i) => {
      const l = lessons[id], text = textOf(l, langFor(l));
      const b = document.createElement("button");
      b.innerHTML = `${s.done?.[id] ? "✅" : l.icon || "🎓"}  ${i + 1}. ${html(text("title"))}<small>${html(text("goal"))}</small>`;
      b.onclick = () => open(id);
      box.append(b);
    });
    const p = document.createElement("button");
    p.className = "ln-progress";
    p.innerHTML = `📊 ${html(ui("progress"))}`;
    p.onclick = progress;
    box.append(p);
  }

  /** The progress page: what was done here, with tries and hints – to print or save as PDF
   *  (for the learner, a parent or a teacher). Kept in this browser only. */
  function progress() {
    const s = state(), when = new Date().toLocaleDateString(pageLang);
    const rows = index.map((id, i) => {
      const l = lessons[id], text = textOf(l, langFor(l)), g = s.log?.[id];
      const how = s.done?.[id] ? fmt("learn.ui.progress_how", { at: g?.at ? new Date(g.at).toLocaleDateString(pageLang) : "",
        tries: g?.tries ?? s.tries?.[id] ?? "–", hints: g?.hints ?? s.hints?.[id] ?? 0 }) :
        s.tries?.[id] ? fmt("learn.ui.progress_trying", { tries: s.tries[id] }) : ui("progress_not_yet");
      return `<tr class="${s.done?.[id] ? "ok" : ""}"><td>${s.done?.[id] ? "✅" : l.icon || ""}</td><td>${i + 1}. ` +
        `<b>${html(text("title"))}</b><br><small>${html(text("goal"))}</small></td><td>${html(how)}</td></tr>`;
    }).join("");
    const done = index.filter((id) => s.done?.[id]).length;
    const page = `<!doctype html><html lang="${pageLang}"><meta charset="utf-8"><title>${html(ui("progress"))}</title>
<style>body{font:15px/1.4 system-ui,sans-serif;margin:2em;color:#111}h1{font-size:1.5em;margin:0}p{color:#444}
table{border-collapse:collapse;width:100%;margin-top:1em}td{border-bottom:1px solid #ddd;padding:.5em;vertical-align:top}
td:first-child{font-size:1.3em;width:2em}td:last-child{width:40%;color:#333}small{color:#666}tr.ok td{background:#f3fbf5}
button{margin-top:1.5em;font:inherit;padding:.5em 1em}@media print{button{display:none}}</style>
<h1>🎓 ${html(ui("progress"))}</h1><p>${html(fmt("learn.ui.progress_intro", { done, all: index.length, date: when }))}</p>
<table>${rows}</table><button onclick="print()">${html(ui("progress_print"))}</button></html>`;
    const w = window.open(URL.createObjectURL(new Blob([page], { type: "text/html" })), "_blank");
    if (!w) location.href = URL.createObjectURL(new Blob([page], { type: "text/html" }));
  }

  // ------------------------------------------------------- in and out
  /** Begin a lesson: the learner's own skill is put aside, the lesson's start blocks come. */
  async function open(id, resume = false) {
    await lessonsReady();
    const lesson = lessons[id];
    if (!lesson || window.Teacher?.busy || window.Talk?.busy) return;
    // the learner's own skill – once, not again when going from one lesson to the next
    if (!active && !resume) { try { localStorage.setItem(BEFORE, JSON.stringify(projectFile())); } catch {} }
    // resumed: in the language its blocks are in
    const lang = (resume && lesson.langs.find((l) => sameLang(l, project.lang))) || langFor(lesson), text = textOf(lesson, lang);
    // the hints shown so far – kept over a reload, from the start when the lesson is begun again
    const hints = resume ? state().hints?.[id] || 0 : 0;
    active = { lesson, lang, text, hints, checked: false };
    keep({ ...state(), active: id, hints: { ...(state().hints || {}), [id]: hints } });
    api.toolbox = new Set(lesson.toolbox);
    document.body.classList.add("learning");
    // a lesson resumed after a reload has its blocks already – the learner's, as they were
    if (resume) ws.updateToolbox(toolbox());
    else load({ title: text("title"), langs: [lang], author: project.author, myBlocks: EmkayLearn.myBlocks(lesson, text),
                workspace: EmkayLearn.workspace(lesson.start, lang, text) });
    render();
    speak(`${text("problem")}`);
  }

  /** Back to the learner's own skill. */
  function close() {
    if (!active) return;
    active = null;
    api.toolbox = null;
    keep({ ...state(), active: null });
    document.body.classList.remove("learning");
    $("learn").hidden = true;
    let before = null;
    try { before = JSON.parse(localStorage.getItem(BEFORE) || "null"); localStorage.removeItem(BEFORE); } catch {}
    if (before && before.emkayBlocks === 1) load(before);
    else ws.updateToolbox(toolbox());
  }

  /** After a reload in the middle of a lesson: the lesson again, on the blocks as they were. */
  function resume() {
    // a link to a lesson (?learn=<id> – from the Code Teacher on Emkay, a QR code, a teacher's page)
    const params = new URLSearchParams(location.search), asked = params.get("learn");
    if (asked) {
      params.delete("learn");
      history.replaceState(null, "", location.pathname + (params.toString() ? `?${params}` : "") + location.hash);
      lessonsReady().then(() => (lessons[asked] && lessons[asked].track !== "code" ? open(asked) : null)).catch(() => {});
      return;
    }
    const id = state().active;
    if (id) open(id, true).catch(() => {});
  }

  // ------------------------------------------------------------ the card
  function render(result = null) {
    const { lesson, text } = active, n = index.indexOf(lesson.id);
    $("learn").hidden = false;
    $("ln-step").textContent = fmt("learn.ui.lesson_n", { n: n + 1, all: index.length });
    $("ln-title").innerHTML = `${lesson.icon || ""} ${html(text("title"))}`;
    $("ln-problem").innerHTML = html(text("problem"));
    $("ln-goal").innerHTML = html(text("goal"));
    // the tests, ✓ or ✗ when checked
    const rows = $("ln-tests");
    rows.innerHTML = "";
    for (const test of lesson.tests.filter((x) => EmkayLearn.forPlace(x, "blocks"))) {
      const r = result?.results.find((x) => x.id === test.id);
      const li = document.createElement("li");
      li.dataset.id = test.id;
      li.className = !r ? "" : r.skipped ? "skipped" : r.ok ? "ok" : "bad";
      li.innerHTML = `<span class="m">${!r ? "○" : r.skipped ? "–" : r.ok ? "✓" : "✗"}</span> ${html(text(`test_${test.id}`))}` +
        (r?.said ? `<small>${html(fmt("learn.ui.heard", { said: r.said, heard: r.heard || "…" }))}</small>` : "");
      rows.append(li);
    }
    // what Emkay found
    const fb = $("ln-feedback");
    fb.hidden = !result;
    if (result) {
      fb.className = result.ok ? "ok" : "bad";
      fb.innerHTML = `<b>${result.ok ? "✓ " + html(ui("passed")) : html(ui("not_yet"))}</b> ` + html(result.ok ? text("done") : result.feedback);
    }
    // the hint ladder: the hints shown so far, the last one Show me how
    const hints = lesson.hints || [];
    $("ln-hint").hidden = !active.hints;
    if (active.hints) {
      const i = Math.min(active.hints, hints.length + 1) - 1;
      $("ln-hint").innerHTML = `<span class="ls-l">${html(fmt("learn.ui.hint_n", { n: i + 1, all: hints.length + 1 }))}</span> ` +
        html(i < hints.length ? text(hints[i]) : ui("hint_show"));
    }
    $("ln-hintbtn").hidden = active.hints > hints.length || !!result?.ok;
    $("ln-hintbtn").classList.toggle("nudge", !!active.checked && !result?.ok);
    $("ln-show").classList.toggle("go", active.hints > hints.length);
    $("ln-check").disabled = busy;
    const last = n === index.length - 1;
    $("ln-next").hidden = !result?.ok;
    $("ln-next").textContent = last ? ui("leave") : ui("next");
    if (result?.ok && last) fb.innerHTML += `<br><small>${html(ui("all_done"))}</small>`;
  }

  function hint() {
    if (!active) return;
    active.hints = Math.min(active.hints + 1, (active.lesson.hints || []).length + 1);
    const s = state();
    keep({ ...s, hints: { ...(s.hints || {}), [active.lesson.id]: active.hints } });
    render(active.last);
    const hints = active.lesson.hints || [];
    speak(active.hints <= hints.length ? active.text(hints[active.hints - 1]) : ui("hint_show"));
  }

  /** Show me how – for this lesson: Emkay builds the model solution, then the learner's own blocks come back. */
  function showHow() {
    if (!active || busy) return;
    const mine = Blockly.serialization.workspaces.save(ws);
    const { lesson, lang, text } = active;
    Blockly.Events.disable();
    try {
      ws.clear();
      Blockly.serialization.workspaces.load(EmkayLearn.workspace(lesson.model, lang, text), ws);
    } finally { Blockly.Events.enable(); }
    Teacher.start({ after: () => {
      Blockly.Events.disable();
      try {
        ws.clear();
        Blockly.serialization.workspaces.load(mine, ws);
      } finally { Blockly.Events.enable(); }
      update(false);
      autosave();
      if (active) {
        $("ln-feedback").hidden = false;
        $("ln-feedback").className = "";
        $("ln-feedback").innerHTML = html(ui("your_turn"));
        speak(ui("your_turn"));
      }
    } });
  }

  // -------------------------------------------------- a sentence to Emkay
  // What comes back for one sentence (or for time passing): the runner's
  // listener, fed with what the dev bridge brings – the same in Emkay Code.
  const turns = EmkayLearn.listener({
    say: (text) => EmkayBridge.say(text),
    mine: (id) => !!current && skillName(id) === skillName(current.skillId),
    // the clock at a moment (every day at, on a date): in Emkay's own Python
    clock: (at) => EmkayBridge.python(EmkayLearn.clockPython({ skillId: current.skillId, at, lang: EmkayBridge.lang })),
  });
  EmkayBridge.on("bus", turns.onBus);
  EmkayBridge.on("happened", turns.onHappened);

  // ------------------------------------------------------------ checking
  async function check() {
    if (!active || busy || window.Teacher?.busy) return;
    busy = true;
    const { lesson, lang, text } = active;
    const say = (s, kind = "") => { $("ln-feedback").hidden = false; $("ln-feedback").className = kind; $("ln-feedback").innerHTML = html(s); };
    render();
    $("ln-check").disabled = true;
    try {
      // the blocks themselves first: a known mistake, or a block in the wrong place, is said at
      // once – no need to wait for Emkay to hear it
      const blocks = Blockly.serialization.workspaces.save(ws);
      const first = await EmkayLearn.run(lesson, { blocks, text, ui });
      if (first.mistake || first.results.some((r) => r.kind === "blocks" && !r.ok)) {
        active.last = first;
        active.checked = true;
        render(first);
        speak(first.feedback);
        return;
      }
      // Emkay must be up – and speak the lesson's language – to try the skill
      if (!EmkayBridge.ready) {
        say(ui("starting"));
        if (!EmkayBridge.started) startEmkay();
        const t0 = Date.now();
        while (!EmkayBridge.ready && Date.now() - t0 < 180000) await new Promise((r) => setTimeout(r, 300));
      }
      update(false);
      const problems = current.problems.filter((p) => !p.lang || sameLang(p.lang, lang)).map((p) => fmt(p.key, { lang: p.lang ? langWord(p.lang) : "" }));
      let broken = problems.length ? problems.join(" · ") : null;
      if (!broken && EmkayBridge.ready) {
        if (!sameLang(EmkayBridge.lang, lang)) {
          checkLang();   // offers to start Emkay in the lesson's language
          broken = fmt("ui.emkay_other", { emkay: langWord(EmkayBridge.lang), lang: langWord(lang) });
        } else if (!(await tryIt(true))) {
          broken = $("status").textContent.trim() || t("ui.try_failed");
        }
      }
      if (!EmkayBridge.ready && !broken) broken = t("ui.starting");
      say(ui("checking"));
      const result = await EmkayLearn.run(lesson, {
        ask: turns.ask, wait: turns.wait, text, ui, broken, blocks,
        onTest: (r, when) => {
          const li = $("ln-tests").querySelector(`li[data-id="${r.id}"]`);
          if (li && when === "start") { li.className = "busy"; li.querySelector(".m").textContent = "⏳"; }
        },
      });
      active.last = result;
      active.checked = !result.ok;
      // how it went, for the progress page (teachers and parents): tries, hints, the day it worked
      const s = state(), tries = (s.tries?.[lesson.id] || 0) + (broken ? 0 : 1);
      const log = result.ok && !s.log?.[lesson.id] ?
        { ...(s.log || {}), [lesson.id]: { at: new Date().toISOString().slice(0, 10), hints: active.hints, tries } } : s.log;
      keep({ ...s, tries: { ...(s.tries || {}), [lesson.id]: tries }, log,
             done: result.ok ? { ...(s.done || {}), [lesson.id]: true } : s.done });
      render(result);
      speak(result.ok ? text("done") : result.feedback);
    } finally {
      busy = false;
      if (active) $("ln-check").disabled = false;
    }
  }

  function next() {
    const i = index.indexOf(active?.lesson.id);
    if (i >= 0 && i < index.length - 1) open(index[i + 1]);
    else close();
  }

  // ------------------------------------------------------------- the page
  $("learn-btn").onclick = async (e) => {
    e.stopPropagation();
    $("examples").hidden = true;
    $("skillmenu").hidden = true;
    const box = $("learn-list");
    if (!box.hidden) { box.hidden = true; return; }
    await lessonsReady();
    renderList();
    box.hidden = false;
  };
  document.addEventListener("click", () => { $("learn-list").hidden = true; });
  $("ln-check").onclick = check;
  $("ln-hintbtn").onclick = hint;
  $("ln-show").onclick = showHow;
  $("ln-next").onclick = next;
  $("ln-close").onclick = close;
  $("ln-fold").onclick = () => {
    const folded = $("learn").classList.toggle("folded");
    $("ln-fold").textContent = folded ? "▾" : "▴";
  };

  // toolbox: a lesson's blocks (app.js toolbox()), null when no lesson is on
  const api = { toolbox: null, open, close, resume, get active() { return active?.lesson.id || null; } };
  return api;
})();
