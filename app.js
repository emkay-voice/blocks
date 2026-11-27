// Emkay Blocks – the page: Blockly with the Emkay blocks, the skill's
// languages, Emkay next to the blocks, and the code the blocks make.
"use strict";

const EB = EmkayBlocks, G = EmkayGenerator;
const $ = (id) => document.getElementById(id);
const STORE = "emkay-blocks-project";

// ------------------------------------------------------- the page's language
// ?lang=, then the one picked before (shared with emkay.ai and dev.emkay.ai),
// then the browser's; English for any text a language lacks.
const PAGE_LANGS = Object.keys(TEXTS);
function pickLang() {
  const q = new URLSearchParams(location.search).get("lang");
  let saved = null;
  try { saved = localStorage.getItem("emkay-site-lang"); } catch {}
  for (const want of [q, saved, ...(navigator.languages || [navigator.language])]) {
    if (!want) continue;
    const w = want.toLowerCase();
    const hit = PAGE_LANGS.find((l) => l === w) || PAGE_LANGS.find((l) => l.split("-")[0] === w.split("-")[0]);
    if (hit) return hit;
  }
  return "en";
}
let pageLang = pickLang();
const t = (key) => TEXTS[pageLang][key] ?? TEXTS.en[key] ?? key;
const fmt = (key, ...args) => t(key).replace(/\{(\d)\}/g, (_, i) => args[i] ?? "");
/** "da-DK" -> "Dansk" */
const langName = (tag) => {
  const page = Object.keys(LOCALES).find((k) => LOCALES[k].toLowerCase() === tag.toLowerCase());
  return (page && TEXTS[page]._name) || tag;
};
const sameLang = (a, b) => !!a && !!b && a.toLowerCase() === b.toLowerCase();

// ------------------------------------------------------------- the project
/** {title, author, description, langs: ["da-DK", …], lang: the one being edited} */
let project = { title: "", author: "", description: "", langs: [LOCALES[pageLang]], lang: LOCALES[pageLang] };
let ws = null;

function emptyWorkspace() {
  return { blocks: { languageVersion: 0, blocks: [{
    type: "emkay_when_said", x: 30, y: 30,
    inputs: { SENTENCES: { block: { type: "emkay_sentence" } } },
  }] } };
}

function saved() {
  try { return JSON.parse(localStorage.getItem(STORE) || "null"); } catch { return null; }
}
function autosave() {
  try { localStorage.setItem(STORE, JSON.stringify(projectFile())); } catch {}
}
/** What Save writes and Open reads: blocks.json in a downloaded skill too. */
function projectFile() {
  return { emkayBlocks: 1, title: project.title, author: project.author, description: project.description,
           langs: project.langs, workspace: Blockly.serialization.workspaces.save(ws) };
}

// ------------------------------------------------------------- Blockly
const theme = Blockly.Theme.defineTheme("emkay", {
  base: Blockly.Themes.Classic,
  componentStyles: {
    workspaceBackgroundColour: "#05070a", toolboxBackgroundColour: "#0d1116", toolboxForegroundColour: "#c7d0dc",
    flyoutBackgroundColour: "#141b24", flyoutForegroundColour: "#c7d0dc", flyoutOpacity: 0.97,
    scrollbarColour: "#2a3442", scrollbarOpacity: 0.8, insertionMarkerColour: "#ffffff", insertionMarkerOpacity: 0.3,
    cursorColour: "#22a7f0", markerColour: "#22a7f0",
  },
  fontStyle: { family: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif", weight: "500", size: 12 },
  categoryStyles: {
    logic_category: { colour: "#5b80a5" }, loop_category: { colour: "#5ba55b" }, math_category: { colour: "#5b67a5" },
    text_category: { colour: "#5ba58c" }, variable_category: { colour: "#a55b80" },
  },
});

function toolbox() {
  const num = (n) => ({ shadow: { type: "math_number", fields: { NUM: n } } });
  const txt = (s) => ({ shadow: { type: "text", fields: { TEXT: s } } });
  const C = EB.COLOUR;
  return { kind: "categoryToolbox", contents: [
    { kind: "category", name: t("c_listen"), colour: C.when, contents: [
      { kind: "block", type: "emkay_when_said", inputs: { SENTENCES: { block: { type: "emkay_sentence" } } } },
      { kind: "block", type: "emkay_sentence" },
      { kind: "block", type: "emkay_heard" },
    ] },
    { kind: "category", name: t("c_speak"), colour: C.speak, contents: [
      { kind: "block", type: "emkay_say" },
      { kind: "block", type: "emkay_say_one_of", inputs: { VARIANTS: { block: { type: "emkay_sentence", next: { block: { type: "emkay_sentence" } } } } } },
      { kind: "block", type: "emkay_ask" },
      { kind: "block", type: "emkay_yes" },
      { kind: "block", type: "emkay_show_text", inputs: { VALUE: txt("") } },
      { kind: "block", type: "emkay_show_picture" },
    ] },
    { kind: "category", name: t("c_time"), colour: C.time, contents: [
      { kind: "block", type: "emkay_wait" },
      { kind: "block", type: "emkay_days_until" },
      { kind: "block", type: "emkay_now" },
    ] },
    { kind: "category", name: t("c_memory"), colour: C.memory, contents: [
      { kind: "block", type: "emkay_remember", inputs: { VALUE: txt("") } },
      { kind: "block", type: "emkay_recall" },
    ] },
    { kind: "sep" },
    { kind: "category", name: t("c_logic"), categorystyle: "logic_category", contents: [
      { kind: "block", type: "controls_if" },
      { kind: "block", type: "controls_if", extraState: { hasElse: true } },
      { kind: "block", type: "logic_compare" },
      { kind: "block", type: "logic_operation" },
      { kind: "block", type: "logic_negate" },
      { kind: "block", type: "logic_boolean" },
    ] },
    { kind: "category", name: t("c_loops"), categorystyle: "loop_category", contents: [
      { kind: "block", type: "controls_repeat_ext", inputs: { TIMES: num(3) } },
      { kind: "block", type: "controls_whileUntil" },
    ] },
    { kind: "category", name: t("c_math"), categorystyle: "math_category", contents: [
      { kind: "block", type: "math_number" },
      { kind: "block", type: "math_arithmetic", inputs: { A: num(1), B: num(1) } },
      { kind: "block", type: "math_random_int", inputs: { FROM: num(1), TO: num(10) } },
      { kind: "block", type: "math_round" },
      { kind: "block", type: "math_modulo", inputs: { DIVIDEND: num(10), DIVISOR: num(3) } },
    ] },
    { kind: "category", name: t("c_text"), categorystyle: "text_category", contents: [
      { kind: "block", type: "text" },
      { kind: "block", type: "text_join" },
      { kind: "block", type: "text_length", inputs: { VALUE: txt("") } },
    ] },
    { kind: "category", name: t("c_vars"), categorystyle: "variable_category", custom: "VARIABLE" },
  ] };
}

function inject() {
  EB.define(Blockly, python, t);
  ws = Blockly.inject($("blockly"), {
    toolbox: toolbox(), theme, renderer: "zelos", trashcan: true, sounds: false,
    zoom: { controls: true, wheel: true, startScale: 0.85, maxScale: 2, minScale: 0.4 },
    grid: { spacing: 28, length: 2, colour: "#151c25", snap: false },
    move: { scrollbars: true, drag: true, wheel: false },
  });
  ws.addChangeListener(onChange);
}

// a block's TEXT is in the language being edited: keep its data in step
function onChange(e) {
  if (e.isUiEvent) return;
  if (e.type === Blockly.Events.BLOCK_CHANGE && e.element === "field" && e.name === "TEXT") {
    const b = ws.getBlockById(e.blockId);
    if (b && EB.TEXT_BLOCKS.includes(b.type)) EB.setText(b, project.lang, e.newValue);
  } else if (e.type === Blockly.Events.BLOCK_CREATE) {
    for (const id of e.ids || []) {
      const b = ws.getBlockById(id);
      if (b && EB.TEXT_BLOCKS.includes(b.type) && !b.data) EB.setText(b, project.lang, b.getFieldValue("TEXT"));
    }
  }
  if (e.type === Blockly.Events.BLOCK_CHANGE || e.type === Blockly.Events.BLOCK_CREATE ||
      e.type === Blockly.Events.BLOCK_DELETE || e.type === Blockly.Events.BLOCK_MOVE || e.type === Blockly.Events.VAR_RENAME) {
    soon();
  }
}

/** Show every text block's text in a language, and mark the ones that have none there. */
function showLang(lang) {
  project.lang = lang;
  Blockly.Events.disable();
  try {
    for (const b of ws.getAllBlocks(false)) {
      if (!EB.TEXT_BLOCKS.includes(b.type)) continue;
      b.setFieldValue(EB.texts(b)[lang] || "", "TEXT");
    }
  } finally { Blockly.Events.enable(); }
  marks();
  renderLangs();
  update();
}

function marks() {
  for (const b of ws.getAllBlocks(false)) {
    if (!EB.TEXT_BLOCKS.includes(b.type)) continue;
    b.setWarningText(EB.texts(b)[project.lang] ? null : t("missing_here"));
  }
}

function load(p) {
  project = {
    title: p.title || "", author: p.author || project.author || "", description: p.description || "",
    langs: p.langs && p.langs.length ? p.langs : [LOCALES[pageLang]],
  };
  // edit in the page's language when the skill has it
  project.lang = project.langs.find((l) => sameLang(l, LOCALES[pageLang])) || project.langs[0];
  Blockly.Events.disable();
  try {
    ws.clear();
    Blockly.serialization.workspaces.load(p.workspace || emptyWorkspace(), ws);
  } finally { Blockly.Events.enable(); }
  $("title").value = project.title;
  $("author").value = project.author;
  showLang(project.lang);
  ws.scrollCenter();
}

// --------------------------------------------------------- the skill's languages
function renderLangs() {
  const box = $("langtabs");
  box.innerHTML = "";
  const gen = current;
  for (const lang of project.langs) {
    const b = document.createElement("button");
    b.className = "tab" + (lang === project.lang ? " on" : "");
    b.title = lang;
    const missing = gen && gen.problems.some((p) => p.key === "p_missing_lang" && p.args[0] === lang);
    b.innerHTML = `<span></span>${missing ? '<i class="dot" title=""></i>' : ""}${project.langs.length > 1 ? '<span class="x" aria-label="×">×</span>' : ""}`;
    b.firstChild.textContent = langName(lang);
    b.onclick = (e) => {
      if (e.target.classList.contains("x")) {
        project.langs = project.langs.filter((l) => l !== lang);
        showLang(project.lang === lang ? project.langs[0] : project.lang);
      } else if (lang !== project.lang) showLang(lang);
    };
    box.append(b);
  }
  const add = $("addlang");
  add.innerHTML = "";
  add.append(new Option(t("add_lang"), ""));
  for (const tag of Object.values(LOCALES)) if (!project.langs.some((l) => sameLang(l, tag))) add.append(new Option(langName(tag), tag));
  add.hidden = add.options.length < 2;
  const tr = $("translate");
  tr.hidden = sameLang(project.lang, "en-US") || !project.langs.some((l) => sameLang(l, "en-US"));
}

$("addlang").onchange = () => {
  const tag = $("addlang").value;
  if (!tag) return;
  project.langs.push(tag);
  showLang(tag);
};

// Translate: every text that has English and not this language, translated
// by Emkay on this device (its translate op, OVOS' ovos-localize way)
$("translate").onclick = async () => {
  const lang = project.lang, en = project.langs.find((l) => sameLang(l, "en-US"));
  const todo = ws.getAllBlocks(false).filter((b) => EB.TEXT_BLOCKS.includes(b.type) && EB.texts(b)[en] && !EB.texts(b)[lang]);
  if (!todo.length) return status(t("translated"), "ok");
  if (!EmkayBridge.started) startEmkay();
  const files = {};
  todo.forEach((b, i) => { files[`b${i}.${b.type === "emkay_sentence" ? "intent" : "dialog"}`] = EB.texts(b)[en] + "\n"; });
  $("translate").disabled = true;
  status(t("translating"));
  try {
    const r = await EmkayBridge.translate(lang, files);
    if (!r || !r.ok) throw new Error((r && r.error) || "");
    todo.forEach((b, i) => {
      const text = (r.files[`b${i}.${b.type === "emkay_sentence" ? "intent" : "dialog"}`] || "").split("\n")[0].trim();
      if (text) EB.setText(b, lang, text);
    });
    showLang(lang);
    status(t("translated"), "ok");
  } catch (e) {
    status(`✗ ${e.message || e}`, "bad");
  } finally { $("translate").disabled = false; }
};

// ------------------------------------------------------- the skill and its code
let current = null, timer = null, live = false;
function soon() {
  clearTimeout(timer);
  timer = setTimeout(update, 300);
}

function update() {
  project.title = $("title").value.trim();
  project.author = $("author").value.trim();
  current = G.skill(python, ws, project);
  const shown = current.problems.filter((p) => p.key !== "p_missing_lang" || p.args[0] === project.lang);
  $("problems").innerHTML = shown.map((p) => fmt(p.key, ...(p.args || []).map(langName))).join(" · ");
  renderLangs();
  renderCode();
  marks();
  autosave();
  if (live) { clearTimeout(liveTimer); liveTimer = setTimeout(() => tryIt(true), 1200); }
}
let liveTimer = null;

function renderCode() {
  const box = $("files");
  const open = new Set([...box.querySelectorAll("details[open]")].map((d) => d.dataset.path));
  if (!box.children.length) open.add(`${current.module}/__init__.py`);
  box.innerHTML = "";
  for (const [path, text] of Object.entries(current.files)) {
    const d = document.createElement("details");
    d.className = "file";
    d.dataset.path = path;
    d.open = open.has(path) || (path.endsWith("__init__.py") && !box.dataset.seen);
    d.innerHTML = "<summary></summary><pre></pre>";
    d.querySelector("summary").textContent = path;
    const pre = d.querySelector("pre");
    if (path.endsWith(".py")) pre.innerHTML = highlight(text); else pre.textContent = text;
    box.append(d);
  }
  box.dataset.seen = "1";
}

/** A little colour in the Python, so it reads like in an editor. */
function highlight(py) {
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  return py.split("\n").map((line) => {
    if (/^\s*#/.test(line)) return `<span class="c">${esc(line)}</span>`;
    return esc(line)
      .replace(/("(?:[^"\\]|\\.)*")/g, '<span class="s">$1</span>')
      .replace(/\b(from|import|class|def|if|else|elif|return|for|while|in|not|and|or|None|True|False|pass)\b(?![^<]*<\/span>)/g, '<span class="k">$1</span>')
      .replace(/(@\w+)/g, '<span class="f">$1</span>');
  }).join("\n");
}

// ------------------------------------------------------------------ Emkay
function status(html, kind = "") {
  $("status").innerHTML = kind ? `<span class="${kind}">${html}</span>` : html;
}

function startEmkay() {
  $("startcard").remove();
  EmkayBridge.start($("emkay-box"));
  status(t("starting"));
}
$("start").onclick = startEmkay;

EmkayBridge.on("ready", (m) => {
  status("");
  checkLang();
  tryIt();
});

function checkLang() {
  const lang = EmkayBridge.lang;
  if (lang && !project.langs.some((l) => sameLang(l, lang))) {
    status(t("emkay_speaks").split("{lang}").join(langName(lang)), "bad");
    return false;
  }
  return true;
}

async function tryIt(quiet = false) {
  if (!EmkayBridge.started) return startEmkay();
  if (!EmkayBridge.ready) return;
  update();
  if (!quiet) status(t("trying"));
  try {
    const r = await EmkayBridge.load(current.skillId, current.package);
    if (r.ok) {
      live = true;
      if (!checkLang()) return;
      const lang = project.langs.find((l) => sameLang(l, EmkayBridge.lang)) || project.lang;
      const say = current.intents.map((i) => i.lines[lang]?.[0]).filter(Boolean);
      const e = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
      $("status").innerHTML = `<span class="ok">${t("tried")}</span> ` + say.map((s) => `<span class="say">“${e(s)}”</span>`).join(" · ");
      if (say[0]) $("said").placeholder = say[0];
    } else {
      status(`${t("try_failed")} ${(r.problems || []).join(" · ")}`, "bad");
    }
  } catch (err) {
    status(`${t("try_failed")} ${err.message || err}`, "bad");
  }
}
$("try").onclick = () => tryIt();

function chat(kind, text) {
  const d = document.createElement("div");
  d.className = kind;
  d.textContent = text;
  $("chat").prepend(d);
  while ($("chat").children.length > 40) $("chat").lastChild.remove();
}
EmkayBridge.on("bus", (msg) => {
  if (msg.type === "speak" || msg.type === "ovos.utterance.speak") chat("emkay", msg.data?.utterance ?? "");
  else if (msg.type === "recognizer_loop:utterance") chat("me", (msg.data?.utterances || []).join(" / "));
  else if (msg.type === "mycroft.skill.handler.error") chat("err", `✗ ${msg.data?.name || ""}: ${msg.data?.exception || msg.data?.error || ""}`);
});

$("type").onsubmit = (e) => {
  e.preventDefault();
  const text = $("said").value.trim() || ($("said").placeholder !== t("type_placeholder") ? $("said").placeholder : "");
  if (!text) return;
  $("said").value = "";
  if (!EmkayBridge.started) startEmkay();
  EmkayBridge.say(text);
};

// the side's tabs: Emkay | the code
for (const [btn, pane] of [["st-emkay", "pane-emkay"], ["st-code", "pane-code"]]) {
  $(btn).onclick = () => {
    for (const [b, p] of [["st-emkay", "pane-emkay"], ["st-code", "pane-code"]]) {
      $(b).classList.toggle("on", b === btn);
      $(p).hidden = p !== pane;
    }
  };
}

// --------------------------------------------------------- new, open, save
function download(name, blob) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

$("new").onclick = () => {
  if (!confirm(t("confirm_new"))) return;
  load({ title: "", workspace: emptyWorkspace(), langs: [LOCALES[pageLang]] });
};
$("save").onclick = () => {
  update();
  download(`${current.name}.emkay-blocks.json`, new Blob([JSON.stringify(projectFile(), null, 1)], { type: "application/json" }));
};
$("open").onclick = () => $("file").click();
$("file").onchange = async () => {
  const f = $("file").files[0];
  $("file").value = "";
  if (!f) return;
  try {
    const p = JSON.parse(await f.text());
    if (p.emkayBlocks !== 1) throw new Error();
    load(p);
  } catch { alert(t("open_failed")); }
};
$("download").onclick = () => {
  update();
  const files = { ...current.files, "blocks.json": JSON.stringify(projectFile(), null, 1) + "\n" };
  const zipped = Object.fromEntries(Object.entries(files).map(([p, text]) => [`${current.name}/${p}`, text]));
  download(`${current.name}.zip`, makeZip(zipped));
};
$("title").oninput = soon;
$("author").oninput = soon;

// examples
let examples = [];
fetch("examples/index.json").then((r) => r.json()).then((x) => { examples = x; renderExamples(); }).catch(() => {});
function renderExamples() {
  const box = $("examples");
  box.innerHTML = "";
  for (const ex of examples) {
    const b = document.createElement("button");
    b.textContent = `${ex.icon || "🧩"}  ${ex.name[pageLang] ?? ex.name[pageLang.split("-")[0]] ?? ex.name.en}`;
    b.onclick = async () => {
      box.hidden = true;
      const json = await (await fetch(`examples/${ex.id}.json`)).json();
      load({ ...G.example(json, pageLang), author: project.author });
    };
    box.append(b);
  }
}
$("examples-btn").onclick = (e) => { e.stopPropagation(); $("examples").hidden = !$("examples").hidden; };
document.addEventListener("click", () => { $("examples").hidden = true; });

// ------------------------------------------------------------ the page's language
function renderTexts() {
  document.documentElement.lang = pageLang;
  document.title = t("title");
  document.querySelector('meta[name="description"]').content = t("description");
  document.querySelectorAll("[data-t]").forEach((el) => { el.innerHTML = t(el.dataset.t); });
  document.querySelectorAll("[data-t-ph]").forEach((el) => { el.placeholder = t(el.dataset.tPh); });
  renderExamples();
}

/** Blockly's own texts (if, repeat, …) for a language: vendor/blockly/msg/<lang>.js */
function blocklyMsg(lang) {
  return new Promise((resolve) => {
    const s = document.createElement("script");
    s.src = `vendor/blockly/msg/${lang}.js`;
    s.onload = s.onerror = resolve;
    document.head.append(s);
  });
}

const picker = $("pagelang");
for (const l of PAGE_LANGS) picker.append(new Option(TEXTS[l]._name, l));
picker.value = pageLang;
picker.onchange = async () => {
  const keep = projectFile();
  pageLang = picker.value;
  try { localStorage.setItem("emkay-site-lang", pageLang); } catch {}
  await blocklyMsg(pageLang);
  renderTexts();
  EB.define(Blockly, python, t);
  ws.updateToolbox(toolbox());
  load(keep);
};

// ------------------------------------------------------------------- start
(async () => {
  if (pageLang !== "en") await blocklyMsg(pageLang);
  renderTexts();
  inject();
  const p = saved();
  if (p && p.emkayBlocks === 1) load(p);
  else {
    const json = await (await fetch("examples/christmas.json")).json();
    load(G.example(json, pageLang));
  }
})();
