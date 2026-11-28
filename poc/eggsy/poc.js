// Emkay Blocks × Eggsy – proof of concept (emkay-voice/emkay#134).
//
//   Eggsy's blocks (vendor/eggsy/eggsy-lib.js) -> .eggscript
//     -> Emkay compiles it with the eggscript package, in its own Python
//        (the ?dev bridge's "python" op: no second Pyodide on the page)
//     -> Emkay loads the skill ("load"), and you talk to it.
//
// Nothing here changes Emkay or Eggsy; what it needs from them is what goes
// into the proposal.
"use strict";

const $ = (id) => document.getElementById(id);
const L = window.EggsyLib;

// a few words around the blocks, English or Danish (a proof of concept)
const T = {
  en: {
    note: "<b>Proof of concept:</b> Eggsy's blocks inside Emkay Blocks. The blocks become <b>.eggscript</b>, and Emkay itself compiles it into an OVOS skill and runs it. Eggscript has one language per script, so the skill speaks Emkay's language.",
    start_note: "Emkay starts here, next to the blocks. The first time takes a few minutes. Nothing you say leaves this device.",
    starting: "Emkay is starting…",
    compiling: "Emkay compiles the .eggscript…",
    loading: "Putting the skill into Emkay…",
    ok: "✓ Runs in Emkay ({lang}). Try saying:",
    failed: "✗ ",
    type: "Type what you would say",
  },
  da: {
    note: "<b>Proof of concept:</b> Eggsys blokke inde i Emkay Blocks. Blokkene bliver til <b>.eggscript</b>, og Emkay compiler det selv til en OVOS-skill og kører den. Eggscript har ét sprog per script, så skillen taler Emkays sprog.",
    start_note: "Emkay starter her ved siden af blokkene. Første gang tager det et par minutter. Intet af det, du siger, forlader enheden.",
    starting: "Emkay starter…",
    compiling: "Emkay compiler .eggscript…",
    loading: "Lægger skillen ind i Emkay…",
    ok: "✓ Kører i Emkay ({lang}). Prøv at sige:",
    failed: "✗ ",
    type: "Skriv det, du ville sige",
  },
};
const lang = (navigator.language || "en").toLowerCase().startsWith("da") ? "da" : "en";
const t = (k, v = {}) => (T[lang][k] ?? T.en[k]).replace(/\{(\w+)\}/g, (m, n) => v[n] ?? m);
$("note").innerHTML = t("note");
$("start-note").textContent = t("start_note");
$("said").placeholder = t("type");

// ------------------------------------------------------------- the blocks
const blockLocale = lang === "pt" ? "pt" : "en";   // Eggsy speaks English and Portuguese
L.defineBlocks(blockLocale);
const gen = new L.EggscriptGenerator();
const lt = L.translator(blockLocale);

const theme = Blockly.Theme.defineTheme("emkay-eggsy", {
  base: Blockly.Themes.Classic,
  componentStyles: {
    workspaceBackgroundColour: "#05070a", toolboxBackgroundColour: "#0d1116", toolboxForegroundColour: "#c7d0dc",
    flyoutBackgroundColour: "#141b24", flyoutForegroundColour: "#c7d0dc", flyoutOpacity: 0.97,
    scrollbarColour: "#2a3442", insertionMarkerColour: "#ffffff", cursorColour: "#22a7f0",
  },
  fontStyle: { family: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif", weight: "500", size: 12 },
});

// the toolbox as Eggsy's own (visual-editor spec §2: these categories, this order, these hues)
const toolbox = { kind: "categoryToolbox", contents: [
  { kind: "category", name: lt("cat.about"), colour: "290", contents: [{ kind: "block", type: "about_skill" }] },
  { kind: "category", name: lt("cat.when"), colour: "210", contents: [
    { kind: "block", type: "when_utterance", inputs: { UTTERANCES: { block: { type: "utterance_row", fields: { UTTERANCE: "hello" } } } } },
    { kind: "block", type: "utterance_row" },
  ] },
  { kind: "category", name: lt("cat.bot"), colour: "60", contents: [
    { kind: "block", type: "bot_say" }, { kind: "block", type: "bot_say_alternates" },
    { kind: "block", type: "bot_say_order" }, { kind: "block", type: "bot_say_sequence" },
    { kind: "block", type: "random_number" },
  ] },
  { kind: "category", name: lt("cat.variables"), colour: "330", contents: [{ kind: "block", type: "slot_decl" }] },
  { kind: "category", name: lt("cat.layers"), colour: "160", contents: [
    { kind: "block", type: "layer_header" }, { kind: "block", type: "enable_layer" }, { kind: "block", type: "disable_layer" },
  ] },
  { kind: "category", name: lt("cat.code"), colour: "0", contents: [{ kind: "block", type: "code_block" }] },
] };

const ws = Blockly.inject($("blockly"), {
  toolbox, theme, renderer: "zelos", trashcan: true, sounds: false,
  zoom: { controls: true, wheel: true, startScale: 0.9 },
  grid: { spacing: 28, length: 2, colour: "#151c25", snap: false },
});

for (const s of L.STARTERS) $("starter").append(new Option(s.title[blockLocale] ?? s.title.en, s.id));
function loadStarter(id) {
  const s = L.STARTERS.find((x) => x.id === id) || L.STARTERS[0];
  ws.clear();
  Blockly.serialization.workspaces.load(s.state, ws);
  ws.scrollCenter();
  update();
}
$("starter").onchange = () => loadStarter($("starter").value);

// ------------------------------------------------------------- .eggscript
let script = "", live = false, timer = null;
function update() {
  try {
    script = gen.workspaceToEggscript(ws);
    $("src").textContent = script;
  } catch (e) {
    script = "";
    $("src").textContent = `✗ ${e.message}`;
  }
  if (live) { clearTimeout(timer); timer = setTimeout(() => tryIt(true), 1200); }
}
ws.addChangeListener((e) => { if (!e.isUiEvent) { clearTimeout(update.t); update.t = setTimeout(update, 300); } });

// ------------------------------------------------------- Emkay compiles it
let pkg = null;   // vendor/eggscript/eggscript.json: the eggscript package, {path: text}
const pyStr = (s) => JSON.stringify(s);   // a JSON string is a Python string literal too

/** Python run in Emkay: write the eggscript package once, compile, return the skill as JSON. */
function compileCode(source, skillLang, withPackage) {
  return `
import json, os, sys
_root = "/tmp/emkay-blocks/eggscript"
${withPackage ? `for _p, _t in json.loads(${pyStr(JSON.stringify(pkg))}).items():
    _f = os.path.join(_root, _p)
    os.makedirs(os.path.dirname(_f), exist_ok=True)
    with open(_f, "w") as _h:
        _h.write(_t)` : ""}
if _root not in sys.path:
    sys.path.insert(0, _root)
from eggscript.compilers.skills import OVOSSkillCompiler
_c = OVOSSkillCompiler()
_c.skill_author = "blocks"
_c.lang = ${pyStr(skillLang)}
_c.load_eggscript(${pyStr(source)})
_out = _c.compile()
_files = {"__init__.py": _out["__init__.py"]}
for _n, _l in _out["dialogs"].items():
    _files[f"dialog/{_c.lang}/{_n}"] = "\\n".join(_l) + "\\n"
for _n, _l in _out["intents"].items():
    _files[f"vocab/{_c.lang}/{_n}"] = "\\n".join(_l) + "\\n"
json.dumps({"skill_id": _c.skill_id, "lang": _c.lang, "files": _files, "pyproject": _out["pyproject.toml"]})
`;
}

let sentPackage = false, last = null;
async function tryIt(quiet = false) {
  if (!EmkayBridge.started) return startEmkay();
  if (!EmkayBridge.ready || !script) return;
  try {
    if (!pkg) pkg = await (await fetch("../../vendor/eggscript/eggscript.json")).json();
    if (!quiet) status(t("compiling"));
    const skillLang = (EmkayBridge.lang || "en-US").toLowerCase();
    const raw = await EmkayBridge.python(compileCode(script, skillLang, !sentPackage));
    sentPackage = true;
    last = JSON.parse(raw);
    renderFiles();
    if (!quiet) status(t("loading"));
    const r = await EmkayBridge.load(last.skill_id, last.files);
    if (!r.ok) return status(t("failed") + (r.problems || []).join("\n"), "bad");
    live = true;
    const say = Object.entries(last.files).filter(([p]) => p.endsWith(".intent"))
      .map(([, text]) => text.split("\n")[0]).filter(Boolean);
    const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
    $("status").innerHTML = `<span class="ok">${t("ok", { lang: EmkayBridge.lang })}</span> ` +
      say.map((s) => `<span class="say">“${esc(s)}”</span>`).join(" · ");
    if (say[0]) $("said").placeholder = say[0].replace(/\{[^}]+\}/g, "…");
  } catch (e) {
    status(t("failed") + (e.message || e), "bad");
  }
}
$("try").onclick = () => tryIt();

function renderFiles() {
  const box = $("files");
  box.innerHTML = "";
  const files = { ...last.files, "pyproject.toml": last.pyproject };
  for (const [path, text] of Object.entries(files)) {
    const d = document.createElement("details");
    d.className = "file";
    d.open = path === "__init__.py";
    d.innerHTML = "<summary></summary><pre></pre>";
    d.querySelector("summary").textContent = path;
    d.querySelector("pre").textContent = text;
    box.append(d);
  }
}

// ------------------------------------------------------------------ Emkay
function status(text, kind = "") {
  $("status").innerHTML = "";
  const s = document.createElement("span");
  if (kind) s.className = kind;
  s.textContent = text;
  $("status").append(s);
}
function startEmkay() {
  $("startcard")?.remove();
  EmkayBridge.start($("emkay-box"));
  status(t("starting"));
}
$("start").onclick = startEmkay;
EmkayBridge.on("ready", () => tryIt());

function chat(kind, text) {
  const d = document.createElement("div");
  d.className = kind;
  d.textContent = text;
  $("chat").prepend(d);
}
EmkayBridge.on("bus", (msg) => {
  if (msg.type === "speak" || msg.type === "ovos.utterance.speak") chat("emkay", msg.data?.utterance ?? "");
  else if (msg.type === "recognizer_loop:utterance") chat("me", (msg.data?.utterances || []).join(" / "));
  else if (msg.type === "mycroft.skill.handler.error") chat("err", `✗ ${msg.data?.name || ""}: ${msg.data?.exception || msg.data?.error || ""}`);
});
$("type").onsubmit = (e) => {
  e.preventDefault();
  const text = $("said").value.trim();
  if (!text) return;
  $("said").value = "";
  if (!EmkayBridge.started) startEmkay();
  EmkayBridge.say(text);
};

for (const id of ["emkay", "src", "files"]) {
  $(`st-${id}`).onclick = () => {
    for (const x of ["emkay", "src", "files"]) {
      $(`st-${x}`).classList.toggle("on", x === id);
      $(`pane-${x}`).hidden = x !== id;
    }
  };
}

loadStarter("echo-my-name");
