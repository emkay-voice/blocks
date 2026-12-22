// Emkay Blocks' teacher (emkay-voice/blocks#12): "Show me how it's made".
//
// The skill's blocks are put down again one at a time, in the order a skill
// is put together – the block that starts it, what is inside it, then what
// comes after – with the block being explained selected, and Emkay saying
// what it does: in its own voice when it speaks the language being edited
// (the bridge's speak op). Its words are in its speech bubble; where that isn't
// to be seen, they are on the card under the blocks (inBubble). The code
// tab follows along, so the Python grows with the blocks. Stop – or the end –
// gives back the blocks exactly as they were.
//
// What a block says: blocks.<block>.teach (one more text per block, next to
// its label and tip), teach.blockly.<type> for Blockly's own blocks, the
// description of a block of your own – else the block's tooltip. In those
// texts {text} is what the block says or hears, {what} the block as text.
window.Teacher = (() => {
  "use strict";

  // small value blocks: shown together with the block they are in, not a step of their own
  const WITH_PARENT = new Set(["math_number", "text", "logic_boolean", "variables_get"]);
  // {full, steps, lines, at, gen, run, sent, ended, waitEnd, paused, talking, quiet: not aloud, silent: chosen so, wake}
  let lesson = null;

  // ------------------------------------------------------------ the steps
  /** The blocks in the order they are put down: [[id, id of a small value in it, …], …] */
  function order(full) {
    const steps = [];
    const visit = (node, step) => {
      let mine;
      if (step && WITH_PARENT.has(node.type)) { step.push(node.id); mine = step; }
      else { mine = [node.id]; steps.push(mine); }
      for (const input of Object.values(node.inputs || {})) if (input.block) visit(input.block, mine);
      if (node.next?.block) visit(node.next.block, null);
    };
    const top = [...(full.blocks?.blocks || [])].sort((a, b) => (a.y || 0) - (b.y || 0) || (a.x || 0) - (b.x || 0));
    for (const b of top) visit(b, null);
    return steps;
  }

  /** The workspace with only the blocks in `shown` (each one's shadows stay with it). */
  function upTo(full, shown) {
    const prune = (node) => {
      const out = { ...node };
      if (node.inputs) {
        out.inputs = {};
        for (const [name, input] of Object.entries(node.inputs)) {
          const o = {};
          if (input.shadow) o.shadow = input.shadow;
          if (input.block && shown.has(input.block.id)) o.block = prune(input.block);
          if (Object.keys(o).length) out.inputs[name] = o;
        }
      }
      delete out.next;
      if (node.next?.block && shown.has(node.next.block.id)) out.next = { block: prune(node.next.block) };
      return out;
    };
    const top = full.blocks?.blocks || [];
    return { ...full, blocks: { ...(full.blocks || {}), blocks: top.filter((b) => shown.has(b.id)).map(prune) } };
  }

  /** Put down the blocks of the steps up to and with `at` (-1: none yet). */
  function show(at) {
    const shown = new Set(lesson.steps.slice(0, at + 1).flat());
    Blockly.Events.disable();
    try {
      ws.clear();
      Blockly.serialization.workspaces.load(upTo(lesson.full, shown), ws);
    } finally { Blockly.Events.enable(); }
    update(false);   // the code tab follows along
    const b = at >= 0 ? ws.getBlockById(lesson.steps[at][0]) : null;
    if (b) {
      ws.highlightBlock(b.id);   // a glow of its own – selection follows the keyboard focus
      ws.centerOnBlock(b.id);
    }
    return b;
  }

  // ------------------------------------------- brought in like by a hand
  // The block isn't just there: its category opens in the toolbox, it lights
  // up in the flyout, a copy of it glides to its place, and what is written
  // in it is typed, letter by letter – while Emkay says what it does. Small
  // values in it (a number, a text) come with it, typed too.

  /** The toolbox item a block comes from: its category in blocks/index.json (null: none to show). */
  function categoryOf(type) {
    const short = type.replace(/^emkay_/, "");
    const i = MANIFEST.categories.findIndex((c) =>
      (c.blocks || []).includes(short) || (c.blockly || []).some((x) => x.type === type) ||
      (c.mine && type.startsWith("emkay_my_")) ||
      (c.custom === "VARIABLE" && /^(variables_|math_change)/.test(type)));
    return i < 0 ? null : ws.getToolbox()?.getToolboxItems?.()[i] || null;
  }

  /** The text fields of a step's blocks, in order (what is typed). */
  function textFields(blocks) {
    const out = [];
    for (const b of blocks) {
      for (const input of b.inputList) {
        for (const f of input.fieldRow) {
          if (f instanceof Blockly.FieldTextInput && String(f.getValue() ?? "").length) out.push(f);
        }
      }
    }
    return out;
  }

  /** Show step at's blocks being brought in; my: the play() it belongs to – a jump ends it at once. */
  async function bringIn(at, my) {
    const ids = lesson.steps[at];
    const blocks = ids.map((id) => ws.getBlockById(id)).filter(Boolean);
    const b = blocks[0];
    if (!b) return;
    const alive = () => lesson && lesson.gen === my;
    const root = b.getSvgRoot();
    const fields = textFields(blocks);
    const values = fields.map((f) => String(f.getValue()));
    // hidden at its place, its texts empty – to be typed
    root.style.opacity = "0";
    Blockly.Events.disable();
    try { fields.forEach((f) => f.setValue("")); } finally { Blockly.Events.enable(); }
    const done = () => {   // as it should be, whatever happened
      root.style.opacity = "";
      Blockly.Events.disable();
      try { fields.forEach((f, i) => { if (f.getValue() !== values[i]) f.setValue(values[i]); }); } finally { Blockly.Events.enable(); }
      $("ls-ghost")?.remove();
      ws.getToolbox()?.clearSelection?.();
    };
    try {
      const to = root.getBoundingClientRect();
      // 1. its category opens, and it lights up there
      const item = categoryOf(b.type);
      let from = null;
      if (item) {
        ws.getToolbox().setSelectedItem(item);
        await pause(250);
        if (!alive()) return;
        const fws = ws.getFlyout?.()?.getWorkspace?.();
        const fb = fws?.getTopBlocks(true).find((x) => x.type === b.type);
        if (fb) {
          fws.highlightBlock?.(fb.id);
          from = fb.getSvgRoot().getBoundingClientRect();
          await pause(450);
          if (!alive()) return;
        }
        ws.getToolbox().clearSelection?.();
      }
      // 2. a copy glides to its place
      if (from && to.width) {
        const ghost = document.createElement("div");
        ghost.id = "ls-ghost";
        ghost.textContent = b.inputList[0]?.fieldRow.map((f) => f.getText()).join(" ").trim().slice(0, 40) || "";
        ghost.style.cssText = `left:${from.left}px;top:${from.top}px;width:${from.width}px;height:${Math.min(from.height, 48)}px;background:${b.getColour()}`;
        document.body.append(ghost);
        const dx = to.left - from.left, dy = to.top - from.top;
        await ghost.animate([
          { transform: "translate(0,0) scale(1)", opacity: 1 },
          { transform: `translate(${dx}px,${dy}px) scale(1.04)`, opacity: 0.9 },
        ], { duration: 650, easing: "cubic-bezier(.3,.7,.3,1)", fill: "forwards" }).finished.catch(() => {});
        ghost.remove();
        if (!alive()) return;
      }
      // 3. there it is – and what's in it is typed
      root.style.opacity = "";
      const total = values.reduce((n, v) => n + v.length, 0);
      const each = total ? Math.max(12, Math.min(45, 1600 / total)) : 0;
      for (let i = 0; i < fields.length; i++) {
        for (let n = 1; n <= values[i].length; n++) {
          if (!alive()) return;
          Blockly.Events.disable();
          try { fields[i].setValue(values[i].slice(0, n)); } finally { Blockly.Events.enable(); }
          await pause(each);
        }
      }
    } finally { done(); }
  }

  // ------------------------------------------------------ what Emkay says
  /** A text in the language being edited – the one Emkay explains in. */
  const said = (key) => { const l = project.lang.toLowerCase(); return TEXTS[l]?.[key] ?? TEXTS["en-us"]?.[key] ?? null; };
  const fill = (text, vars) => text.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));

  /** At most about n characters, cut between words. */
  function short(s, n = 90) {
    s = String(s || "").replace(/\s+/g, " ").trim();
    if (s.length <= n) return s;
    const cut = s.lastIndexOf(" ", n);
    return s.slice(0, cut > n / 2 ? cut : n) + " …";
  }

  const mineOf = (b) => project.myBlocks.find((m) => b.type === `emkay_my_${m.id}`) || null;

  function teachKey(b) {
    if (b.type === "emkay_sentence") {
      const says = b.getSurroundParent()?.type === "emkay_say_one_of";
      if (b.getPreviousBlock()?.type === "emkay_sentence") return says ? "blocks.sentence.teach_or_said" : "blocks.sentence.teach_or";
      return says ? "blocks.sentence.teach_said" : "blocks.sentence.teach_heard";
    }
    return b.type.startsWith("emkay_") ? `blocks.${b.type.slice(6)}.teach` : `teach.blockly.${b.type}`;
  }

  /** What Emkay says about a block. */
  function explain(b, seen = null) {
    const vars = {
      text: short(EB.isText(b.type) ? EB.texts(b)[project.lang] : ""),
      what: short(b.toString(), 70),
      var: b.getField?.("VAR")?.getText?.() || "",          // the variable it uses
      key: String(b.getFieldValue?.("KEY") ?? ""),          // what something is remembered as
    };
    const mine = mineOf(b);
    if (mine) return fill(said("ui.teach.mine"), { ...vars, name: mine.name, what: mine.description || "" }).trim();
    const text = said(teachKey(b));
    // “Right!”. → “Right!” – the quote ends the sentence already
    if (text) return [fill(text, vars).replace(/([.!?…])(\s?[”“»"]?)\s?[.]$/u, "$1$2"), placeholders(b, seen)].filter(Boolean).join(" ");
    const tip = typeof b.tooltip === "function" ? b.tooltip() : b.tooltip;
    return String(tip || b.toString()).split("\n")[0];
  }

  /**
   * What a {name} in a block's text is – "Where it says {bpm}, I say what is
   * in the variable bpm." – so a sentence with one makes sense aloud: a
   * variable, else a word that can be said (what was said for {name}). With
   * `seen` (a lesson), each {name} is explained the first time only.
   */
  function placeholders(b, seen) {
    if (!EB.isText(b.type)) return "";
    const names = [...new Set([...String(EB.texts(b)[project.lang] || "").matchAll(/\{\s*([^{}\s]+)\s*\}/g)].map((m) => m[1]))]
      .filter((name) => !seen || (!seen.has(name) && seen.add(name)));
    const vm = b.workspace.getVariableMap ? b.workspace.getVariableMap() : null;
    return names.map((name) => fill(said(vm?.getVariable(name) ? "teach.ph_var" : "teach.ph_heard"), { ph: `{${name}}`, name })).join(" ");
  }

  /** The Python inside a block, when it is a small function (Blocks' own or yours). */
  function inside(b) {
    if (!b) return "";
    const mine = mineOf(b);
    if (mine) return EB.myBlockPython(mine);
    return EB.blocks.get(b.type)?.fn?.code || "";
  }

  /** How it is said aloud: {name} as just the word, no emoji. */
  const aloud = (s) => s.replace(/\{\s*([^{}\s]+)\s*\}/g, "$1").replace(/\p{Extended_Pictographic}️?/gu, "").replace(/\s+/g, " ").trim();

  const pause = (ms) => new Promise((r) => setTimeout(r, ms));
  /** About how long it takes to read a line. */
  const readTime = (s) => Math.max(2800, s.split(/\s+/).length * 380 + 1200);

  /** Emkay explains in its voice when it is up and speaks the language being edited. */
  const canSpeak = () => !lesson.quiet && EmkayBridge.ready && sameLang(EmkayBridge.lang, project.lang);

  /**
   * The card without the words (and its small face) while they are in Emkay's own speech bubble. Not when it is
   * silent or in another language, with the bubbles off, behind another tab – or paused: the bubble goes a little
   * after Emkay is done, and paused is for reading.
   */
  function inBubble() {
    $("lesson").classList.toggle("in-bubble", !!lesson && canSpeak() && EmkayBridge.inBubble && (lesson.talking || !lesson.paused));
  }
  EmkayBridge.on("screen", inBubble);

  // When a sentence starts playing, the next one is sent already, so Emkay
  // makes its speech while this one plays – not after, with a pause between
  // the blocks. Each carries a tag ("<run>:<step>", the dev bridge's speak
  // op) that comes back with its audio_output_start/_end; a jump (next,
  // again) starts a new run, so what was sent before is let be.
  const STARTED = new Set(["ovos.audio.output.started", "recognizer_loop:audio_output_start"]);
  const ENDED = new Set(["ovos.audio.output.ended", "recognizer_loop:audio_output_end"]);
  const tagOf = (at) => `${lesson.run}:${at}`;

  /** Send step at's line to Emkay (once per run). */
  function send(at) {
    const tag = tagOf(at);
    if (lesson.sent.has(tag)) return;
    lesson.sent.add(tag);
    EmkayBridge.speak(aloud(lesson.lines[at + 1].line), false, tag).catch(() => {
      // an Emkay from before the speak op: read on the card instead
      lesson.quiet = true;
      $("ls-quiet").hidden = false;
      inBubble();
      if (lesson.waitEnd?.tag === tag) lesson.waitEnd.done();
    });
  }

  /** Say step at's line: Emkay speaks it (and it's done when Emkay is), or it's read on the card. */
  function narrate(at) {
    const line = lesson.lines[at + 1].line;
    lesson.talking = true;
    $("lesson").classList.add("talking");
    $("ls-quiet").hidden = canSpeak() || lesson.silent;
    inBubble();
    return new Promise((resolve) => {
      let over = false, timer = null;
      const done = () => {
        if (over) return;
        over = true;
        clearTimeout(timer);
        if (lesson) { lesson.talking = false; lesson.waitEnd = null; }
        inBubble();
        $("lesson").classList.remove("talking");
        resolve();
      };
      lesson.wake = done;
      if (!canSpeak()) { timer = setTimeout(done, readTime(line)); return; }
      const tag = tagOf(at);
      timer = setTimeout(done, readTime(line) * 2 + 6000);   // if Emkay never says it's done
      if (lesson.ended.has(tag)) return done();
      lesson.waitEnd = { tag, done };
      send(at);
    });
  }
  EmkayBridge.on("bus", (msg) => {
    const tag = msg.context?.emkay_dev_tag;
    if (!lesson || !(STARTED.has(msg.type) || ENDED.has(msg.type))) return;
    // an Emkay from before the tag (emkay-voice/emkay#139): the end of whatever was said ends the line
    if (!tag) { if (ENDED.has(msg.type)) lesson.waitEnd?.done(); return; }
    const [run, at] = tag.split(":").map(Number);
    if (run !== lesson.run) return;
    if (STARTED.has(msg.type)) {
      // while it plays, Emkay makes the next one
      if (!lesson.paused && at + 1 <= lesson.steps.length && canSpeak()) send(at + 1);
    } else {
      lesson.ended.add(tag);
      if (lesson.waitEnd?.tag === tag) lesson.waitEnd.done();
    }
  });

  // ------------------------------------------------------------- the lesson
  function card(line, code = "") {
    $("ls-text").textContent = line;
    $("ls-code").hidden = !code;
    $("ls-code-l").hidden = !code;
    $("ls-code").innerHTML = code ? highlight(code) : "";
    const n = lesson.steps.length;
    $("ls-step").textContent = lesson.at >= 0 && lesson.at < n ? fmt("ui.teach.step", { n: lesson.at + 1, all: n }) : "";
    $("ls-pause").textContent = lesson.paused ? "▶" : "⏸";
    $("ls-pause").title = t(lesson.paused ? "ui.teach.play" : "ui.teach.pause");
    $("ls-python").hidden = !(lesson.at >= 0 && lesson.at < n);
  }

  /** Show the step lesson.at and explain it, then go on to the next – unless paused. */
  async function play() {
    if (!lesson || lesson.waiting) return;
    const my = ++lesson.gen;
    lesson.wake?.();   // a line still being waited for: done
    const n = lesson.steps.length;
    show(Math.min(lesson.at, n - 1));
    const { line, code } = lesson.lines[lesson.at + 1];
    card(line, code);
    // brought in from the toolbox while Emkay says what it does
    await Promise.all([narrate(lesson.at), lesson.at >= 0 && lesson.at < n ? bringIn(lesson.at, my) : null]);
    if (!lesson || my !== lesson.gen) return;
    if (lesson.at >= n) return finish(true);
    if (lesson.paused) return;
    await pause(120);
    if (!lesson || my !== lesson.gen || lesson.paused) return;
    lesson.at++;
    play();
  }

  /**
   * Begin: the blocks go away, and come back one at a time.
   * after(complete): instead of trying the skill at the end – the Code Teacher (learn.js) shows a
   * lesson's model solution this way, and then gives the learner's own blocks back.
   */
  async function start({ after = null } = {}) {
    if (lesson || !ws) return;
    update(false);
    // the skill in Emkay first, so it can be tried as soon as the lesson is over
    if (EmkayBridge.ready) await tryIt(true);
    const full = Blockly.serialization.workspaces.save(ws);
    const steps = order(full);
    if (!steps.length) return status(t("ui.teach.empty"), "bad");
    // what Emkay says about each block, worked out from the whole skill: [intro, step 0 …, done]
    const lines = [{ line: said("ui.teach.intro"), code: "" }], seen = new Set();
    for (const step of steps) {
      const b = ws.getBlockById(step[0]);
      lines.push({ line: b ? explain(b, seen) : "", code: inside(b) });
    }
    lines.push({ line: said("ui.teach.done"), code: "" });
    lesson = { full, steps, lines, at: -1, gen: 0, run: 0, sent: new Set(), ended: new Set(), waitEnd: null,
               paused: false, talking: false, quiet: false, silent: false, wake: null, after };
    document.body.classList.add("teaching");
    $("lesson").hidden = false;
    // Emkay explains – the first start takes a moment; it can go on without sound meanwhile
    if (!EmkayBridge.started) startEmkay();
    if (!EmkayBridge.ready) {
      lesson.waiting = true;   // the buttons wait too
      $("ls-text").textContent = t("ui.teach.waiting");
      $("ls-code").hidden = $("ls-code-l").hidden = true;
      $("ls-step").textContent = "";
      $("ls-python").hidden = true;
      $("ls-silent").hidden = false;
      const t0 = Date.now();
      while (lesson && !lesson.quiet && !EmkayBridge.ready && Date.now() - t0 < 90000) await pause(300);
      $("ls-silent").hidden = true;
      if (!lesson) return;
      lesson.waiting = false;
      // still not up: begin on the card – Emkay joins in when it is
    }
    play();
  }

  /** The end, or stopped: the blocks as they were, and the skill in Emkay to try. */
  function finish(complete) {
    if (!lesson) return;
    const { full, after } = lesson;
    lesson.wake?.();
    lesson = null;
    Blockly.Events.disable();
    try {
      ws.clear();
      Blockly.serialization.workspaces.load(full, ws);
    } finally { Blockly.Events.enable(); }
    document.body.classList.remove("teaching");
    $("lesson").hidden = true;
    update(false);
    autosave();
    if (after) after(complete);
    else if (complete && EmkayBridge.ready) tryIt();
  }

  $("teach").onclick = () => start();
  $("ls-pause").onclick = () => {
    if (!lesson || lesson.waiting) return;
    lesson.paused = !lesson.paused;
    $("ls-pause").textContent = lesson.paused ? "▶" : "⏸";
    $("ls-pause").title = t(lesson.paused ? "ui.teach.play" : "ui.teach.pause");
    inBubble();
    // on again, and nothing being said: the next block
    if (!lesson.paused && !lesson.talking) { lesson.at++; play(); }
  };
  $("ls-next").onclick = () => { if (lesson && !lesson.waiting && lesson.at < lesson.steps.length) { lesson.run++; lesson.at++; play(); } };
  $("ls-again").onclick = () => { if (lesson && !lesson.waiting) { lesson.run++; play(); } };
  $("ls-stop").onclick = () => finish(false);
  $("ls-silent").onclick = () => { if (lesson) lesson.quiet = lesson.silent = true; };
  $("ls-python").onclick = () => {
    const b = lesson && ws.getBlockById(lesson.steps[lesson.at]?.[0]);
    if (b) showPython(b);
  };
  addEventListener("keydown", (e) => {
    if (!lesson || e.target.closest?.("input, textarea, dialog")) return;
    if (e.key === "Escape") finish(false);
    else if (e.key === "ArrowRight") $("ls-next").click();
    else if (e.key === " ") { e.preventDefault(); $("ls-pause").click(); }
  });

  // explain: what Emkay says about a block – also while you make a skill by talking (talk.js)
  // busy: part of the skill is on the workspace – not while waiting for Emkay, which then gets the whole skill
  return { start, explain, get busy() { return !!lesson && !lesson.waiting; } };
})();
