// Make it by talking (emkay-voice/blocks#12, step 2): Emkay asks, you answer
// – aloud, or typed on the card – and the blocks appear as you go, with Emkay
// saying what each new block does before the next question, like the
// teacher. Your answers fill in a plan (plan.js), and the plan becomes the
// blocks, so what you get is ordinary blocks to change and take further.
//
// No language model: a guided conversation, for the simple skills – what is
// said, what Emkay answers, asks or does in the house. Emkay lends Blocks its
// ears while it runs (the dev bridge's listen op: what is said goes to the
// page, not to the skills); an Emkay without it gets the answers typed.
//
// What Emkay asks and the words it listens for ("done", "ask" …) are texts
// in locale/<lang>/talk.*.dialog, in the skill's language – the one Emkay speaks.
window.Talk = (() => {
  "use strict";

  let s = null;   // {lang, plan, stage, ears, words}

  const said = (key) => { const l = s.lang.toLowerCase(); return TEXTS[l]?.[key] ?? TEXTS["en-us"]?.[key] ?? ""; };
  const norm = (x) => String(x || "").toLowerCase().replace(/[^\p{L}\p{N}' ]+/gu, " ").replace(/\s+/g, " ").trim();
  /** the words of talk.w.<kind>, "done|finished|that's all" */
  const words = (kind) => said(`talk.w.${kind}`).split("|").map(norm).filter(Boolean);
  /** a word or phrase of that kind in what was said, as whole words */
  const has = (text, kind) => words(kind).some((w) => ` ${norm(text)} `.includes(` ${w} `));
  /** what was said is just "done" (or one of its words) – not a sentence that happens to hold it */
  const only = (text, kind) => words(kind).includes(norm(text).replace(/^emkay /, "").replace(/ emkay$/, ""));
  const pause = (ms) => new Promise((r) => setTimeout(r, ms));
  const first = (text) => { const x = String(text).trim(); return x.charAt(0).toUpperCase() + x.slice(1); };

  // ---------------------------------------------------------------- the card
  function card(line) {
    $("ls-text").textContent = line;
    $("ls-code").hidden = $("ls-code-l").hidden = true;
  }
  function heard(text) {
    $("ls-heard").hidden = !text;
    $("ls-heard").textContent = text ? `🗣 ${text}` : "";
  }

  /** Emkay says it – and listens for the answer – or it's on the card to answer by typing. */
  async function ask(line) {
    card(line);
    $("ls-said").focus();
    $("lesson").classList.add("talking");
    try {
      if (EmkayBridge.ready && sameLang(EmkayBridge.lang, s.lang)) await EmkayBridge.speak(aloud(line), s.ears);
    } catch {}
    setTimeout(() => $("lesson").classList.remove("talking"), Math.min(6000, line.split(/\s+/).length * 330));
  }
  const aloud = (x) => x.replace(/\{\s*([^{}\s]+)\s*\}/g, "$1").replace(/\p{Extended_Pictographic}️?/gu, "").trim();

  // -------------------------------------------------------- plan -> blocks
  /** The blocks from the plan as it is now; the newest one lit up – and what Emkay says about it. */
  function rebuild(newest) {
    const built = EmkayPlan.toWorkspace(s.plan);
    project.langs = built.langs;
    project.lang = s.lang;
    Blockly.Events.disable();
    try {
      ws.clear();
      Blockly.serialization.workspaces.load(built.workspace, ws);
      ws.cleanUp();
    } finally { Blockly.Events.enable(); }
    update(false);
    renderLangs();
    const top = ws.getTopBlocks(true).find((b) => b.type === "emkay_when_said");
    const list = top ? EB.chain(top, newest === "sentence" ? "SENTENCES" : "DO") : [];
    const b = list[list.length - 1];
    if (!b) return "";
    ws.highlightBlock(b.id);
    ws.centerOnBlock(b.id);
    return Teacher.explain(b);
  }
  const when = () => s.plan.when[0];
  const then = (explained, key) => ask([explained, said(key)].filter(Boolean).join(" "));

  // ------------------------------------------------------------ the answers
  async function answer(text) {
    if (!s || s.busy) return;
    text = String(text || "").trim();
    if (!text) return;
    s.busy = true;   // one answer at a time
    try { await step(text); } finally { if (s) s.busy = false; }
  }

  async function step(text) {
    heard(text);
    if (only(text, "stop")) return end(false);
    switch (s.stage) {
      case "describe":
        return describe(text);
      case "first":
        when().said.push(text);
        s.stage = "more";
        return then(rebuild("sentence"), "talk.more");
      case "more":
        if (only(text, "done")) { s.stage = "reply"; return ask(said("talk.reply")); }
        when().said.push(text);
        return then(rebuild("sentence"), "talk.more");
      case "reply":
        when().do.push({ say: text });
        s.stage = "next";
        return then(rebuild("do"), "talk.next");
      case "next":
        if (has(text, "ask")) { s.stage = "ask"; return ask(said("talk.ask")); }
        if (has(text, "house")) { s.stage = "house"; return ask(said("talk.house")); }
        if (has(text, "say")) { s.stage = "say"; return ask(said("talk.say")); }
        if (has(text, "done")) return end(true);
        return ask([said("talk.again"), said("talk.next")].join(" "));
      case "say":
        when().do.push({ say: text });
        s.stage = "next";
        return then(rebuild("do"), "talk.next");
      case "house":
        when().do.push({ house: text });
        s.stage = "next";
        return then(rebuild("do"), "talk.next");
      case "ask":
        when().do.push({ ask: text, into: s.answerVar });
        s.stage = "after";
        return then(rebuild("do"), "talk.after");
      case "after": {
        // "nice to meet you, the answer" -> "nice to meet you, {answer}"
        let line = text;
        for (const w of words("answer")) {
          const re = new RegExp(`(^|[^\\p{L}])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?=$|[^\\p{L}])`, "iu");
          if (re.test(line)) { line = line.replace(re, `$1{${s.answerVar}}`); break; }
        }
        when().do.push({ say: line });
        s.stage = "next";
        return then(rebuild("do"), "talk.next");
      }
    }
  }

  // ---------------------------------------------------------- begin and end
  async function start() {
    if (s || window.Teacher?.busy || !ws) return;
    if (!confirm(t("ui.confirm_new"))) return;
    s = { lang: skillTag(pageLang), plan: null, stage: "first", ears: false, busy: false, answerVar: "answer" };
    document.body.classList.add("teaching", "talk-mode");
    $("lesson").hidden = false;
    heard("");
    $("ls-type").hidden = false;
    // Emkay asks – the first start takes a moment; "type instead" goes on without it
    if (!EmkayBridge.started) startEmkay();
    if (!EmkayBridge.ready) {
      card(t("ui.talk.waiting"));
      $("ls-silent").hidden = false;
      const t0 = Date.now();
      while (s && !s.typed && !EmkayBridge.ready && Date.now() - t0 < 90000) await pause(300);
      $("ls-silent").hidden = true;
      if (!s) return;
    }
    // the skill is in the language Emkay speaks – so it can talk it through with you
    if (EmkayBridge.ready && EmkayBridge.lang) {
      s.lang = PAGE_LANGS.map(skillTag).find((l) => sameLang(l, EmkayBridge.lang)) || EmkayBridge.lang;
    }
    s.answerVar = said("talk.var") || "answer";
    s.plan = { title: "", lang: s.lang, when: [{ said: [], do: [] }] };
    load({ title: "", langs: [s.lang], workspace: { blocks: { languageVersion: 0, blocks: [] } } });
    try {
      if (!s.typed && EmkayBridge.ready) { await EmkayBridge.listen(true); s.ears = true; }
    } catch {}
    $("ls-quiet").textContent = t("ui.talk.no_ears");
    $("ls-quiet").hidden = s.ears || s.typed;   // typing was chosen: nothing to explain
    begin();
  }

  /** The first question: a free description when a model is on (model.js), else what someone says. */
  function begin() {
    s.stage = EmkayModel.on() ? "describe" : "first";
    modelPicker();
    ask([said("talk.hello"), said(s.stage === "describe" ? "talk.describe" : "talk.first")].join(" "));
  }

  // ------------------------------------------------ where a model thinks
  /** The choice on the card, before the first answer: off, in this browser, or Emkay Home. */
  function modelPicker() {
    const sel = $("ls-model");
    const m = EmkayModel.settings();
    sel.innerHTML = "";
    for (const [v, key] of [["off", "ui.model.off"], ["browser", "ui.model.browser"], ["home", "ui.model.home"]]) {
      sel.append(new Option(fmt(key, { size: (EmkayModel.MODEL.size / 1e9).toFixed(1).replace(".", t("ui.model.decimal")) }), v));
    }
    sel.value = m.where;
    $("ls-modelrow").hidden = false;
    nextWordButton();
  }
  $("ls-model").onchange = () => {
    const m = EmkayModel.settings();
    m.where = $("ls-model").value;
    if (m.where === "home") {
      const url = prompt(t("ui.model.home_url"), m.home || "http://emkay-home.local:8080");
      if (!url) { m.where = "off"; } else m.home = url.trim();
    }
    EmkayModel.save(m);
    nextWordButton();
    if (s && (s.stage === "first" || s.stage === "describe")) begin();
  };

  // ---------------------------------- what would the model write next?
  // AI Teacher's "a language model guesses the next word", with the real
  // model: its five best guesses and how sure it is of each (model.js
  // nextWords). A guess clicked is added and the model guesses again – the
  // way a language model writes, one piece at a time.
  function nextWordButton() {
    $("ls-nw-open").hidden = !EmkayModel.on();
    if (!EmkayModel.on()) $("ls-nw").hidden = true;
  }
  $("ls-nw-open").onclick = () => {
    $("ls-nw").hidden = !$("ls-nw").hidden;
    if (!$("ls-nw").hidden) $("ls-nw-text").focus();
  };
  $("ls-nw-form").onsubmit = (e) => { e.preventDefault(); guessNext(); };
  let guessing = false;
  async function guessNext() {
    const text = $("ls-nw-text").value;
    if (!text.trim() || guessing) return;
    guessing = true;
    const list = $("ls-nw-list");
    const line = (txt) => { const li = document.createElement("li"); li.className = "ls-note"; li.textContent = txt; list.append(li); return li; };
    list.innerHTML = "";
    const wait = line(t("ui.nextword.thinking"));
    let found = null;
    try {
      found = await EmkayModel.nextWords(text, 5, (p) => { wait.textContent = fmt("ui.model.loading", { pct: Math.round(p * 100) }); });
    } catch (e) { console.warn("[model]", e); }
    finally { guessing = false; }
    list.innerHTML = "";
    if (!found) return line(t("ui.nextword.none"));
    for (const { token, p } of found) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "ls-nw-pick";
      const bar = document.createElement("span");
      bar.className = "bar";
      bar.style.width = `${Math.max(1, Math.round(p * 100))}%`;
      const word = document.createElement("code");
      word.textContent = token.replace(/ /g, "␣").replace(/\n/g, "↵") || "∅";
      const pct = document.createElement("span");
      pct.textContent = fmt("ui.nextword.pct", { pct: (p * 100).toFixed(1).replace(".", t("ui.model.decimal")) });
      b.append(bar, word, pct);
      b.onclick = () => { $("ls-nw-text").value += token; guessNext(); };
      const li = document.createElement("li");
      li.append(b);
      list.append(li);
    }
  }

  /** A free description -> a plan from the model -> the blocks, shown and explained by the teacher. */
  async function describe(text) {
    $("ls-modelrow").hidden = true;
    ask(said("talk.thinking"));
    const t0 = Date.now();
    const tick = setInterval(() => {
      const secs = Math.round((Date.now() - t0) / 1000);
      $("ls-heard").textContent = s?.progress != null && s.progress < 1
        ? fmt("ui.model.loading", { pct: Math.round(s.progress * 100) })
        : fmt("ui.model.thinking", { secs });
    }, 500);
    let plan = null;
    try { plan = await EmkayModel.describe(text, s.lang, (p) => { if (s) s.progress = p; }); }
    catch (e) { console.warn("[model]", e); }
    finally { clearInterval(tick); }
    if (!s) return;
    if (!plan) {
      // nothing usable: the guided way, from the start
      s.stage = "first";
      return ask([said("talk.not_understood"), said("talk.first")].join(" "));
    }
    s.plan = plan;
    s.lang = plan.lang;
    rebuild("do");
    const st = s;
    await end(false);
    // the teacher puts it down again and explains it – then it goes into Emkay to try
    if (st) Teacher.start();
  }

  /** Done (or stopped): the blocks so far stay, Emkay's ears go back to its skills. */
  async function end(done) {
    if (!s) return;
    const st = s;
    s = null;
    EmkayBridge.listen(false).catch(() => {});
    document.body.classList.remove("teaching", "talk-mode");
    $("lesson").hidden = true;
    $("lesson").classList.remove("talking");
    $("ls-type").hidden = true;
    $("ls-modelrow").hidden = true;
    heard("");
    $("ls-quiet").textContent = t("ui.teach.quiet");
    ws.highlightBlock(null);
    const first0 = st.plan?.when[0]?.said?.[0] ?? st.plan?.when[0]?.asked?.[0];
    const sentence = first0 && typeof first0 === "object" ? (first0[st.lang] ?? Object.values(first0)[0]) : first0;
    const named = typeof st.plan?.title === "object" ? (st.plan.title[st.lang] ?? Object.values(st.plan.title)[0]) : st.plan?.title;
    if (named || sentence) {
      project.title = first(named || sentence);
      $("title").value = project.title;
    }
    update(false);
    autosave();
    if (done && sentence) {
      if (EmkayBridge.ready && sameLang(EmkayBridge.lang, st.lang)) {
        const line = (TEXTS[st.lang.toLowerCase()]?.["talk.done"] ?? TEXTS["en-us"]["talk.done"]).replace("{text}", sentence);
        EmkayBridge.speak(aloud(line)).catch(() => {});
      }
      tryIt();
    }
  }

  // what Emkay heard while it lent Blocks its ears (the dev bridge's listen op)
  EmkayBridge.on("bus", (msg) => { if (s && msg.type === "emkay.dev.heard") answer(msg.data?.utterance); });
  $("ls-type").onsubmit = (e) => {
    e.preventDefault();
    const text = $("ls-said").value;
    $("ls-said").value = "";
    answer(text);
  };
  $("ls-stop").addEventListener("click", () => end(false));
  $("ls-silent").addEventListener("click", () => { if (s) s.typed = true; });
  $("talk").onclick = () => start();
  addEventListener("keydown", (e) => { if (s && e.key === "Escape") end(false); });

  return { start, get busy() { return !!s; } };
})();
