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

  const STATE = "emkay-blocks-learn";          // {active: id, done: {id: true}, hints: {id: n}}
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
    index = await (await fetch(vurl("learn/index.json"))).json();
    await Promise.all(index.map(async (id) => { lessons[id] = await (await fetch(vurl(`learn/lessons/${id}.json`))).json(); }));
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
    for (const test of lesson.tests) {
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
  // What comes back for one sentence: what Emkay said, and whose answer it
  // was – from the bus (speak) and Emkay's own "what happened" (happened).
  // Lines the page has Emkay say itself (the bridge's speak op, tagged) are
  // not the skill's.
  // A turn is over when the sentence is handled and Emkay has said it all out
  // loud. When the skill asks something back (get_response), the turn is over
  // once Emkay really listens for the answer ("<skill>.get_response.waiting") –
  // an answer said before that is taken as a new sentence.
  const ENDED = new Set(["ovos.audio.output.ended", "recognizer_loop:audio_output_end"]);
  // speaking: lines Emkay has been given but not finished saying out loud (they queue up)
  let speaking = 0, listening = null;   // listening: {spoken, yours, who, asking, timer, later(ms)}
  EmkayBridge.on("bus", (msg) => {
    const said = (msg.type === "speak" || msg.type === "ovos.utterance.speak") && !msg.context?.emkay_dev_tag;
    if (said && msg.type === "ovos.utterance.speak") speaking++;
    else if (ENDED.has(msg.type) && !msg.context?.emkay_dev_tag) speaking = Math.max(0, speaking - 1);
    const l = listening;
    if (!l) return;
    if (said) {
      // a line may come as both: once is what was said
      const line = String(msg.data?.utterance ?? "");
      if (l.spoken[l.spoken.length - 1] === line && l.lastType && l.lastType !== msg.type) l.lastType = null;
      else { l.spoken.push(line); l.lastType = msg.type; }
      if (!l.asking) l.later(3000);
    } else if (msg.type === "skill.converse.get_response.enable") {
      l.yours ??= true;   // the skill asks, and waits for the answer: the next sentence is it
      l.asking = true;
      l.later(10000);
    } else if (msg.type.endsWith(".get_response.waiting")) {
      l.later(300);
    } else if (msg.type === "ovos.utterance.handled" && !l.asking && !l.waiting) {
      l.later(500);   // the skill is done – a line still being said is waited for (end)
    }
  });
  EmkayBridge.on("happened", (q) => {
    const l = listening;
    // letting time pass: what happened to the sentence before isn't the end of it
    if (!l || l.waiting) return;
    if (q.outcome === "answered") {
      l.yours = skillName(q.by?.skill) === skillName(current.skillId);
      // another skill: its name as people know it – ovos-skill-randomness.openvoiceos → randomness
      l.who = l.yours ? current.skillId : skillName(q.by?.skill).replace(/^(ovos|neon)-skill-/, "").replace(/[-_]/g, " ");
    } else {
      l.yours = false;
      l.who = null;
    }
    if (!l.asking) l.later(800);   // what it says may come a moment after
  });

  /** Say a sentence to Emkay as if someone said it: {spoken, yours, who}. */
  function ask(text) {
    return new Promise((resolve) => {
      const l = { spoken: [], yours: null, who: null, timer: null };
      const end = (force = false) => {
        if (listening !== l) return;
        if (speaking && !force) return l.later(400);   // still saying it: wait until it's said
        listening = null;
        clearTimeout(l.timer);
        clearTimeout(limit);
        resolve({ spoken: l.spoken, yours: l.yours, who: l.who });
      };
      l.later = (ms) => { clearTimeout(l.timer); l.timer = setTimeout(end, ms); };
      const limit = setTimeout(() => end(true), 40000);
      listening = l;
      // Emkay's "what happened" ends the turn; nothing at all for a long while: nobody answers.
      // A question goes through all of Emkay's answering skills first – that may take seconds.
      l.later(25000);
      EmkayBridge.say(text).catch(() => end(true));
    });
  }

  /** Let time pass: what Emkay says by itself meanwhile (a timer going off), as {spoken, yours, who}. */
  function wait(seconds) {
    return new Promise((resolve) => {
      const l = { spoken: [], yours: null, who: null, timer: null, asking: false, waiting: true };
      const end = () => {
        if (listening !== l) return;
        if (speaking) return l.later(400);
        listening = null;
        clearTimeout(l.timer);
        resolve({ spoken: l.spoken, yours: l.spoken.length ? true : null, who: l.spoken.length ? current.skillId : null });
      };
      // what is said ends the wait a moment after; else the time, and a little more
      l.later = (ms) => { clearTimeout(l.timer); l.timer = setTimeout(end, l.spoken.length ? Math.min(ms, 3000) : ms); };
      listening = l;
      l.later(seconds * 1000 + 8000);
    });
  }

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
        ask, wait, text, ui, broken, blocks,
        onTest: (r, when) => {
          const li = $("ln-tests").querySelector(`li[data-id="${r.id}"]`);
          if (li && when === "start") { li.className = "busy"; li.querySelector(".m").textContent = "⏳"; }
        },
      });
      active.last = result;
      active.checked = !result.ok;
      if (result.ok) {
        const s = state();
        keep({ ...s, done: { ...(s.done || {}), [lesson.id]: true } });
      }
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
