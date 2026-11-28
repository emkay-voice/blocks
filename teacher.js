// Emkay Blocks' teacher (emkay-voice/blocks#12): "Show me how it's made".
//
// The skill's blocks are put down again one at a time, in the order a skill
// is put together – the block that starts it, what is inside it, then what
// comes after – with the block being explained selected, and Emkay saying
// what it does: in its own voice when it speaks the language being edited
// (the bridge's speak op), and always on the card under the blocks. The code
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
  // {full, steps, at, gen, paused, talking, quiet: not aloud, silent: chosen so, wake, onSpoken}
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
      if (b.getPreviousBlock()?.type === "emkay_sentence") return "blocks.sentence.teach_or";
      return b.getSurroundParent()?.type === "emkay_say_one_of" ? "blocks.sentence.teach_said" : "blocks.sentence.teach_heard";
    }
    return b.type.startsWith("emkay_") ? `blocks.${b.type.slice(6)}.teach` : `teach.blockly.${b.type}`;
  }

  /** What Emkay says about a block. */
  function explain(b) {
    const vars = {
      text: short(EB.isText(b.type) ? EB.texts(b)[project.lang] : ""),
      what: short(b.toString(), 70),
    };
    const mine = mineOf(b);
    if (mine) return fill(said("ui.teach.mine"), { ...vars, name: mine.name, what: mine.description || "" }).trim();
    const text = said(teachKey(b));
    // “Right!”. → “Right!” – the quote ends the sentence already
    if (text) return fill(text, vars).replace(/([.!?…])(\s?[”“»"]?)\s?[.]$/u, "$1$2");
    const tip = typeof b.tooltip === "function" ? b.tooltip() : b.tooltip;
    return String(tip || b.toString()).split("\n")[0];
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

  /** Say a line: Emkay speaks it (and it's done when Emkay is), or it's read on the card. */
  function narrate(line) {
    lesson.talking = true;
    $("lesson").classList.add("talking");
    $("ls-quiet").hidden = canSpeak() || lesson.silent;
    return new Promise((resolve) => {
      let over = false;
      const done = () => { if (!over) { over = true; clearTimeout(timer); lesson && (lesson.talking = false); $("lesson").classList.remove("talking"); resolve(); } };
      lesson.wake = done;
      let timer = setTimeout(done, readTime(line));
      if (!canSpeak()) return;
      clearTimeout(timer);
      timer = setTimeout(done, readTime(line) * 2 + 4000);   // if Emkay never says it's done
      lesson.onSpoken = done;
      EmkayBridge.speak(aloud(line)).catch(() => {
        // an Emkay from before the speak op: read on the card instead
        lesson.quiet = true;
        clearTimeout(timer);
        timer = setTimeout(done, readTime(line));
        $("ls-quiet").hidden = false;
      });
    });
  }
  EmkayBridge.on("bus", (msg) => {
    if (lesson?.onSpoken && msg.type === "recognizer_loop:audio_output_end") {
      const f = lesson.onSpoken;
      lesson.onSpoken = null;
      setTimeout(f, 300);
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
    let line, code = "";
    if (lesson.at < 0) { show(-1); line = said("ui.teach.intro"); }
    else if (lesson.at >= n) { show(n - 1); line = said("ui.teach.done"); }
    else {
      const b = show(lesson.at);
      line = b ? explain(b) : "";
      code = inside(b);
    }
    card(line, code);
    await narrate(line);
    if (!lesson || my !== lesson.gen) return;
    if (lesson.at >= n) return finish(true);
    if (lesson.paused) return;
    await pause(400);
    if (!lesson || my !== lesson.gen || lesson.paused) return;
    lesson.at++;
    play();
  }

  /** Begin: the blocks go away, and come back one at a time. */
  async function start() {
    if (lesson || !ws) return;
    update(false);
    const full = Blockly.serialization.workspaces.save(ws);
    const steps = order(full);
    if (!steps.length) return status(t("ui.teach.empty"), "bad");
    lesson = { full, steps, at: -1, gen: 0, paused: false, talking: false, quiet: false, silent: false, wake: null, onSpoken: null };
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
    const { full } = lesson;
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
    if (complete && EmkayBridge.ready) tryIt();
  }

  $("teach").onclick = () => start();
  $("ls-pause").onclick = () => {
    if (!lesson || lesson.waiting) return;
    lesson.paused = !lesson.paused;
    $("ls-pause").textContent = lesson.paused ? "▶" : "⏸";
    $("ls-pause").title = t(lesson.paused ? "ui.teach.play" : "ui.teach.pause");
    // on again, and nothing being said: the next block
    if (!lesson.paused && !lesson.talking) { lesson.at++; play(); }
  };
  $("ls-next").onclick = () => { if (lesson && !lesson.waiting && lesson.at < lesson.steps.length) { lesson.at++; play(); } };
  $("ls-again").onclick = () => { if (lesson) play(); };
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
  return { start, explain, get busy() { return !!lesson; } };
})();
