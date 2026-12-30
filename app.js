/** The published version (index.html's emkay-v): asked for with every file, so the browser never mixes versions. */
const V = document.querySelector('meta[name="emkay-v"]')?.content || "dev";
const vurl = (u) => V === "dev" ? u : u + (u.includes("?") ? "&" : "?") + "v=" + V;
// Emkay Blocks – the page: Blockly with the Emkay blocks, the skill's
// languages, Emkay next to the blocks, and the code the blocks make.
"use strict";

const EB = EmkayBlocks, G = EmkayGenerator;
const $ = (id) => document.getElementById(id);
const STORE = "emkay-blocks-project";

// ------------------------------------------------------- the page's language
// The texts: texts.json, built from locale/<lang>/<key>.dialog (tools/build.js).
// Which language: ?lang=, then the one picked before (shared with emkay.ai and
// dev.emkay.ai), then the browser's; English for any text a language lacks.
let TEXTS = {}, PAGE_LANGS = [], pageLang = "en-us";

/** "da", "pt-BR", "en-GB" -> one of our languages ("da-dk", "pt-br", "en-us"), or null */
function matchLang(want) {
  if (!want) return null;
  const w = want.toLowerCase().replace("_", "-"), base = w.split("-")[0];
  return PAGE_LANGS.find((l) => l === w) || PAGE_LANGS.find((l) => l === `${base}-${base}`) ||
    PAGE_LANGS.find((l) => l.split("-")[0] === base) || null;
}
function pickLang() {
  const q = new URLSearchParams(location.search).get("lang") || linkHash().get("lang");
  let saved = null;
  try { saved = localStorage.getItem("emkay-site-lang"); } catch {}
  for (const want of [q, saved, ...(navigator.languages || [navigator.language])]) {
    const hit = matchLang(want);
    if (hit) return hit;
  }
  return "en-us";
}
/** "da-dk" -> "da", "pt-br" -> "pt-br", "pt-pt" -> "pt": emkay.ai's codes, and Blockly's */
const shortCode = (tag) => (tag === "pt-br" ? "pt-br" : tag.split("-")[0]);
/** "da-dk" -> "da-DK": a skill's locale folder, as OpenVoiceOS skills name it */
const skillTag = (tag) => { const [a, b] = tag.split("-"); return b ? `${a}-${b.toUpperCase()}` : a; };

const t = (key) => TEXTS[pageLang]?.[key] ?? TEXTS["en-us"]?.[key] ?? key;
const fmt = (key, vars = {}) => t(key).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
/** "da-DK" -> "Dansk" */
const langName = (tag) => TEXTS[tag.toLowerCase()]?.["ui.lang_name"] || tag;
const sameLang = (a, b) => !!a && !!b && a.toLowerCase() === b.toLowerCase();
/** "en-US" -> "engelsk" on a Danish page: a language's name inside a sentence (the browser's names) */
function langWord(tag) {
  try {
    const code = /^pt-/i.test(tag) ? tag : tag.split("-")[0];
    return new Intl.DisplayNames([skillTag(pageLang)], { type: "language" }).of(code) || langName(tag);
  } catch { return langName(tag); }
}

// ------------------------------------------------------------- the project
/** {title, author, description, langs: ["da-DK", …], lang: the one being edited} */
let project = { title: "", author: "", description: "", langs: ["en-US"], lang: "en-US", myBlocks: [], profile: "" };
let MANIFEST = null;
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
  if (window.Teacher?.busy || window.Talk?.busy) return;   // a lesson, or a skill being talked into being, is part of a skill
  try { localStorage.setItem(STORE, JSON.stringify(projectFile())); } catch {}
}
/** What Save writes and Open reads: blocks.json in a downloaded skill too. */
function projectFile(withMedia = true) {
  const media = (project.media || []).map((m) => (withMedia ? m : { name: m.name }));
  return { emkayBlocks: 1, title: project.title, author: project.author, description: project.description,
           langs: project.langs, myBlocks: project.myBlocks,
           ...(media.length ? { media } : {}),
           ...(project.about && Object.keys(project.about).length ? { about: project.about } : {}),
           ...(String(project.readme || "").trim() ? { readme: project.readme } : {}),
           ...(project.icon?.symbol ? { icon: project.icon } : {}),
           ...(project.extraFiles && Object.keys(project.extraFiles).length ? { extraFiles: project.extraFiles } : {}),
           ...(project.skillId ? { skillId: project.skillId } : {}),
           ...(project.profile ? { profile: project.profile } : {}),
           workspace: Blockly.serialization.workspaces.save(ws) };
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
    text_category: { colour: "#5ba58c" }, list_category: { colour: "#745ba5" }, variable_category: { colour: "#a55b80" },
  },
});

/** The toolbox, from blocks/index.json. */
// your own picture and sound blocks show under + Picture… / + Sound…, one for each file (mediaToolbox)
const OWN_MEDIA = new Set(["own_picture", "own_sound"]);
function toolbox() {
  // a Code Teacher lesson (learn.js): only the blocks of its step, so it isn't overwhelming
  const only = window.Learn?.toolbox;
  if (only) return { kind: "categoryToolbox", contents: MANIFEST.categories.map((c) => {
    if (c.sep) return null;
    // a whole category the step offers: the variables, or your own blocks
    const whole = only.has(`category:${c.id}`);
    if (c.custom) return whole ? { kind: "category", name: t(`ui.category.${c.id}`), custom: c.custom, ...(c.style ? { categorystyle: c.style } : {}) } : null;
    if (c.mine) return whole ? { kind: "category", name: t(`ui.category.${c.id}`), contents: myToolbox(), ...(c.colour ? { colour: c.colour } : {}) } : null;
    const blocks = (c.blocks || []).filter((id) => only.has(id)).map((id) => {
      const tb = EB.blocks.get(`emkay_${id}`)?.toolbox;
      return { kind: "block", type: `emkay_${id}`, ...((typeof tb === "function" ? tb((k) => t(`blocks.${id}.${k}`)) : tb) || {}) };
    });
    const own = (c.blockly || []).filter((x) => only.has(x.type));
    const contents = [...blocks, ...own];
    if (!contents.length) return null;
    return { kind: "category", name: t(`ui.category.${c.id}`), contents, ...(c.colour ? { colour: c.colour } : {}), ...(c.style ? { categorystyle: c.style } : {}) };
  }).filter(Boolean) };
  const contents = MANIFEST.categories.map((c) => {
    if (c.sep) return { kind: "sep" };
    const cat = { kind: "category", name: t(`ui.category.${c.id}`) };
    if (c.colour) cat.colour = c.colour;
    if (c.style) cat.categorystyle = c.style;
    if (c.mine) cat.contents = myToolbox();
    else if (c.custom) cat.custom = c.custom;
    else if (c.blockly) cat.contents = c.blockly;
    else cat.contents = c.blocks.filter((id) => !OWN_MEDIA.has(id))
      .map((id) => {
        // a block's toolbox entry may be made in the page's language: toolbox(t) – its texts blocks.<id>.*
        const tb = EB.blocks.get(`emkay_${id}`)?.toolbox;
        return { kind: "block", type: `emkay_${id}`, ...((typeof tb === "function" ? tb((k) => t(`blocks.${id}.${k}`)) : tb) || {}) };
      });
    // Show and Play: + Picture… / + Sound…, and a block for each of yours (#2, #3)
    if (c.media) cat.contents = [...cat.contents, ...mediaToolbox(c.media)];
    // The home: blocks ready for the rooms, devices and scenes of your Emkay Home
    if (c.house) cat.contents = [...cat.contents, ...houseToolbox()];
    return cat;
  });
  return { kind: "categoryToolbox", contents };
}

/**
 * What the Emkay Home that Emkay is connected to has: {rooms, devices, scenes}
 * (its /api/home, through Emkay – emkay-voice/blocks#51), null when Emkay
 * isn't connected to one. Asked when Emkay is ready and from the button.
 */
let house = null;
async function fetchHouse() {
  let got = null;
  // from the house: straight from it, with the house page's login – no need to wait for Emkay
  if (EmkayBridge.fromHouse) {
    try {
      const r = await fetch("/api/home", { cache: "no-store" });
      if (r.ok) got = await r.json();
    } catch { got = null; }
  }
  if (!got) {
    try { got = EmkayBridge.ready ? await EmkayBridge.home() : null; } catch { got = null; }
  }
  const changed = JSON.stringify(got) !== JSON.stringify(house);
  house = got;
  // the names to pick from in the home blocks' name fields
  EB.setHomeNames(got);
  if (changed && ws) {
    ws.updateToolbox(toolbox());
    for (const b of ws.getAllBlocks(false)) b.getField("NAME")?.forceRerender?.();
  }
}

/** Under The home's blocks: whether the house's names are there to pick from, in the blocks' name fields. */
function houseToolbox() {
  const out = [{ kind: "sep", gap: 24 }];
  if (!house) return [...out, { kind: "label", text: t(EmkayBridge.fromHouse ? "ui.house.unpaired" : "ui.house.none") },
    { kind: "button", text: t("ui.house.fetch"), callbackKey: "house-fetch" }];
  const n = (house.devices || []).length;
  out.push({ kind: "label", text: n || house.scenes?.length
    ? fmt("ui.house.names", { devices: n, rooms: (house.rooms || []).length, scenes: (house.scenes || []).length })
    : t("ui.house.empty") },
  ...(EmkayBridge.fromHouse ? [{ kind: "label", text: t("ui.house.try") }] : []),
  { kind: "button", text: t("ui.house.fetch"), callbackKey: "house-fetch" });
  return out;
}

function inject() {
  EB.define(Blockly, python, t, MANIFEST);
  ws = Blockly.inject($("blockly"), {
    toolbox: toolbox(), theme, renderer: "zelos", trashcan: true, sounds: false,
    zoom: { controls: true, wheel: true, startScale: 0.85, maxScale: 2, minScale: 0.4 },
    grid: { spacing: 28, length: 2, colour: "#151c25", snap: false },
    // the wheel scrolls, Ctrl + wheel zooms
    move: { scrollbars: true, drag: true, wheel: true },
  });
  ws.addChangeListener(onChange);
  window.FacePreview?.attach(ws);   // the face you build, as you build it (facepreview.js)
  ws.registerButtonCallback("house-fetch", () => fetchHouse());
  // from the house, its names are there at once – before Emkay has started
  if (EmkayBridge.fromHouse) fetchHouse();
}

// a block's TEXT is in the language being edited: keep its data in step
function onChange(e) {
  if (e.isUiEvent) return;
  if (e.type === Blockly.Events.BLOCK_CHANGE && e.element === "field" && e.name === "TEXT") {
    const b = ws.getBlockById(e.blockId);
    if (b && EB.isText(b.type)) EB.setText(b, project.lang, e.newValue);
  } else if (e.type === Blockly.Events.BLOCK_CREATE) {
    for (const id of e.ids || []) {
      const b = ws.getBlockById(id);
      if (b && EB.isText(b.type) && !b.data) EB.setText(b, project.lang, b.getFieldValue("TEXT"));
    }
  }
  if (e.type === Blockly.Events.BLOCK_CHANGE || e.type === Blockly.Events.BLOCK_CREATE ||
      e.type === Blockly.Events.BLOCK_DELETE || e.type === Blockly.Events.BLOCK_MOVE || e.type === Blockly.Events.VAR_RENAME) {
    soon();
  }
}

/** Show every text block's text in a language, and mark the ones that have none there. */
function showLang(lang) {
  const changed = project.lang !== lang;
  project.lang = lang;
  if (changed && EmkayBridge.ready) setTimeout(checkLang);
  Blockly.Events.disable();
  try {
    for (const b of ws.getAllBlocks(false)) {
      if (!EB.isText(b.type)) continue;
      b.setFieldValue(EB.texts(b)[lang] || "", "TEXT");
    }
  } finally { Blockly.Events.enable(); }
  marks();
  renderLangs();
  update();
}

function marks() {
  for (const b of ws.getAllBlocks(false)) {
    if (!EB.isText(b.type)) continue;
    b.setWarningText(EB.texts(b)[project.lang] ? null : t("ui.missing_here"));
  }
}

/** The top blocks in columns, as many as fit the view, each block in the shortest column (masonry). */
function arrange() {
  const blocks = ws.getTopBlocks(true);
  if (!blocks.length) return;
  const gap = 40;
  const size = blocks.map((b) => b.getHeightWidth());
  // about as many columns as rows: an overview, not one long list
  const n = Math.max(1, Math.min(4, Math.ceil(Math.sqrt(blocks.length))));
  const cols = Array.from({ length: n }, () => ({ height: 0, width: 0, blocks: [] }));
  blocks.forEach((b, i) => {
    const col = cols.reduce((a, c) => (c.height < a.height ? c : a));
    col.blocks.push([b, col.height]);
    col.height += size[i].height + gap;
    col.width = Math.max(col.width, size[i].width);
  });
  let x = 20;
  for (const col of cols) {
    for (const [b, y] of col.blocks) {
      const at = b.getRelativeToSurfaceXY();
      b.moveBy(x - at.x, 20 + y - at.y);
    }
    x += col.width + gap;
  }
  // all of it in view when it can be read like that, else from the top left
  ws.zoomToFit();
  if (ws.scale < 0.6) {
    ws.setScale(0.6);
    ws.scroll(0, 0);
  }
}

// Right-click the workspace: Arrange the blocks – side by side and under each other
Blockly.ContextMenuRegistry.registry.register({
  id: "emkay_arrange",
  scopeType: Blockly.ContextMenuRegistry.ScopeType.WORKSPACE,
  displayText: () => t("ui.arrange"),
  preconditionFn: (scope) => (scope.workspace === ws && ws.getTopBlocks(false).length > 1 ? "enabled" : "hidden"),
  callback: () => arrange(),
  weight: 5,
});

function load(p) {
  project = {
    title: p.title || "", author: p.author || project.author || "", description: p.description || "",
    langs: p.langs && p.langs.length ? p.langs : [skillTag(pageLang)],
    myBlocks: Array.isArray(p.myBlocks) ? p.myBlocks : [],
    // your own pictures and sounds (#2, #3): {name, data: base64}; in the skill as media/<name>.b64
    media: Array.isArray(p.media) ? p.media.filter((m) => m && m.name) : [],
    extraFiles: p.extraFiles && typeof p.extraFiles === "object" ? p.extraFiles : {},
    about: p.about && typeof p.about === "object" ? p.about : {},
    readme: typeof p.readme === "string" ? p.readme : "",
    // the skill's icon (#70): {symbol, colour} chosen under About the skill – none: a stand-in
    icon: p.icon && typeof p.icon === "object" && p.icon.symbol ? { symbol: String(p.icon.symbol), colour: String(p.icon.colour || "") } : null,
    ...(p.skillId ? { skillId: p.skillId } : {}),
    // the Emkay it is tried in: one of emkay.ai's profiles, by name (emkay-voice/code#35)
    profile: typeof p.profile === "string" && /^[a-z0-9-]{1,41}$/.test(p.profile) ? p.profile : "",
  };
  // your own blocks first: the workspace may hold them
  EB.defineMyBlocks(Blockly, python, project.myBlocks);
  ws.updateToolbox(toolbox());
  registerMyButtons();
  // edit in the page's language when the skill has it, else in English
  project.lang = project.langs.find((l) => sameLang(l, skillTag(pageLang))) ||
    project.langs.find((l) => sameLang(l, "en-US")) || project.langs[0];
  Blockly.Events.disable();
  try {
    ws.clear();
    Blockly.serialization.workspaces.load(p.workspace || emptyWorkspace(), ws);
  } finally { Blockly.Events.enable(); }
  $("title").value = project.title;
  $("author").value = project.author;
  showLang(project.lang);
  // an example, or a skill opened as blocks: side by side and under each other, to fill the view
  if (p.tidy) {
    Blockly.Events.disable();
    try { arrange(); } finally { Blockly.Events.enable(); }
  } else ws.scrollCenter();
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
    const missing = gen && gen.problems.some((p) => p.key === "ui.problem.missing_lang" && p.lang === lang);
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
  add.append(new Option(t("ui.add_lang"), ""));
  for (const tag of PAGE_LANGS.map(skillTag)) if (!project.langs.some((l) => sameLang(l, tag))) add.append(new Option(langName(tag), tag));
  add.hidden = add.options.length < 2;
  const tr = $("translate");
  tr.hidden = sameLang(project.lang, "en-US") || !project.langs.some((l) => sameLang(l, "en-US"));
}

// Which Emkay the skill is tried in (emkay-voice/code#35): Emkay as it is, or
// one of emkay.ai's profiles – a child of 8 for the teachers, Emkay Light, a
// demo. Kept with the project; changing it starts Emkay again with it.
let profiles = [];
fetch(EmkayBridge.profiles, { cache: "no-cache" }).then((r) => (r.ok ? r.json() : {}))
  .then((d) => { profiles = (d.setups || []).filter((p) => p.group !== "kiosk"); showProfiles(); }).catch(() => {});
function showProfiles() {
  const sel = $("profile");
  sel.innerHTML = "";
  sel.append(new Option(t("ui.profile_none"), ""));
  for (const p of profiles) sel.append(new Option(`${p.icon || ""} ${p.name}`.trim(), p.id));
  if (project.profile && !profiles.some((p) => p.id === project.profile)) sel.append(new Option(project.profile, project.profile));
  sel.value = project.profile || "";
  sel.title = t("ui.profile_hint");
  $("profile-row").hidden = !profiles.length;
}
$("profile").onchange = () => {
  project.profile = $("profile").value;
  if (EmkayBridge.started) startEmkay();
};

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
  const todo = ws.getAllBlocks(false).filter((b) => EB.isText(b.type) && EB.texts(b)[en] && !EB.texts(b)[lang]);
  if (!todo.length) return status(t("ui.translated"), "ok");
  if (!EmkayBridge.started) startEmkay();
  const files = {};
  todo.forEach((b, i) => { files[`b${i}.${b.type === "emkay_sentence" ? "intent" : "dialog"}`] = EB.texts(b)[en] + "\n"; });
  $("translate").disabled = true;
  status(t("ui.translating"));
  try {
    const r = await EmkayBridge.translate(lang, files);
    if (!r || !r.ok) throw new Error((r && r.error) || "");
    todo.forEach((b, i) => {
      const text = (r.files[`b${i}.${b.type === "emkay_sentence" ? "intent" : "dialog"}`] || "").split("\n")[0].trim();
      if (text) EB.setText(b, lang, text);
    });
    showLang(lang);
    status(t("ui.translated"), "ok");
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

/** The skill from the blocks; reload = put it in Emkay again when it changed (live after the first try). */
function update(reload = true) {
  project.title = $("title").value.trim();
  project.author = $("author").value.trim();
  current = G.skill(python, ws, project);
  const shown = current.problems.filter((p) => !p.lang || p.lang === project.lang);
  $("problems").innerHTML = shown.map((p) => fmt(p.key, { lang: p.lang ? langWord(p.lang) : "" })).join(" · ");
  renderLangs();
  renderCode();
  if (!$("pane-about").hidden) renderAbout();
  marks();
  autosave();
  if (live && reload && !window.Teacher?.busy && !window.Talk?.busy) { clearTimeout(liveTimer); liveTimer = setTimeout(() => tryIt(true), 1200); }
}
let liveTimer = null, loaded = null;   // loaded: the skill as it is in Emkay now
/** The skill ids this page has put in the dev Emkay (kept: the dev Emkay keeps them too). */
function loadedIds(set) {
  try {
    if (set) localStorage.setItem("emkay-blocks-loaded", JSON.stringify(set));
    return JSON.parse(localStorage.getItem("emkay-blocks-loaded") || "[]");
  } catch { return []; }
}

/**
 * The skill's files as the tree they are in the repository: the package
 * folder open, with its Python first; locale/ (a folder per language), test/
 * and the rest folded away – open what you want to see. What is open stays
 * open as the blocks change.
 */
function renderCode() {
  const box = $("files");
  const open = new Set([...box.querySelectorAll("details[open]")].map((d) => d.dataset.path));
  // another skill (a new one, an example, one opened): its package and its Python open
  if (box.dataset.seen !== current.module) {
    open.add(current.module);
    open.add(`${current.module}/__init__.py`);
  }
  open.add(`${current.module}/my_blocks.py`);   // your own Python, always in view
  // {name: {dirs, files}} from "a/b/c.txt"
  const root = { dirs: {}, files: [] };
  for (const path of Object.keys(current.files)) {
    const parts = path.split("/");
    let node = root;
    for (const p of parts.slice(0, -1)) node = node.dirs[p] ||= { dirs: {}, files: [] };
    node.files.push(path);
  }
  // Python first, then folders, then the other files; dotfiles last
  const rank = (name, dir) => (name.startsWith(".") ? 3 : name.endsWith(".py") ? 0 : dir ? 1 : 2);
  const count = (n) => n.files.length + Object.values(n.dirs).reduce((a, d) => a + count(d), 0);
  function fill(el, node, base) {
    const items = [
      ...Object.keys(node.dirs).map((name) => ({ name, dir: true })),
      ...node.files.map((path) => ({ name: path.split("/").pop(), path })),
    ].sort((a, b) => rank(a.name, a.dir) - rank(b.name, b.dir) || a.name.localeCompare(b.name));
    for (const it of items) {
      const d = document.createElement("details");
      if (it.dir) {
        const path = base ? `${base}/${it.name}` : it.name;
        d.className = "dir";
        d.dataset.path = path;
        d.open = open.has(path);
        d.innerHTML = "<summary></summary><div class='in'></div>";
        d.querySelector("summary").textContent = `${it.name}/  (${count(node.dirs[it.name])})`;
        fill(d.querySelector(".in"), node.dirs[it.name], path);
      } else {
        const text = current.files[it.path];
        d.className = "file";
        d.dataset.path = it.path;
        d.open = open.has(it.path);
        d.innerHTML = "<summary></summary><pre></pre>";
        d.querySelector("summary").textContent = it.name;
        d.querySelector("summary").title = it.path;
        const pre = d.querySelector("pre");
        if (it.path.endsWith(".py")) pre.innerHTML = highlight(text); else pre.textContent = text;
      }
      el.append(d);
    }
  }
  box.innerHTML = "";
  fill(box, root, "");
  box.dataset.seen = current.module;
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

// Emkay speaks the language of the tab being edited (?dev&lang=, emkay-voice/emkay#135)
function startEmkay() {
  $("startcard")?.remove();
  live = false;
  if (EmkayBridge.started) EmkayBridge.restart($("emkay-box"), project.lang, project.profile);
  else EmkayBridge.start($("emkay-box"), project.lang, project.profile);
  status(t("ui.starting"));
}
$("start").onclick = startEmkay;

EmkayBridge.on("ready", (m) => {
  loaded = null;   // a new Emkay has none of it
  status("");
  checkLang();
  tryIt();
  fetchHouse();
});

/**
 * Whether Emkay speaks the language being edited. If not: offer to start it
 * again in that language – or say it can't, when it was asked and didn't.
 */
function checkLang() {
  const lang = EmkayBridge.lang;
  if (!lang || sameLang(lang, project.lang)) return true;
  if (sameLang(EmkayBridge.asked, project.lang)) {
    status(fmt("ui.emkay_cant", { lang: langWord(project.lang), emkay: langWord(lang) }), "bad");
    return project.langs.some((l) => sameLang(l, lang));
  }
  $("status").innerHTML = "";
  const b = document.createElement("button");
  b.className = "btn";
  b.textContent = fmt("ui.emkay_switch", { lang: langWord(project.lang) });
  b.onclick = startEmkay;
  const s = document.createElement("span");
  s.textContent = fmt("ui.emkay_other", { emkay: langWord(lang), lang: langWord(project.lang) }) + " ";
  $("status").append(s, b);
  return project.langs.some((l) => sameLang(l, lang));
}

/**
 * Put the skill in Emkay; true when it is there (the Code Teacher checks it then – learn.js).
 * One at a time: two loads of the same skill at once (Emkay just ready, and a check) left two
 * copies of it running, each with its own variables.
 */
let trying = Promise.resolve();
function tryIt(quiet = false) {
  const mine = trying.then(() => tryItNow(quiet));
  trying = mine.catch(() => {});
  return mine;
}
async function tryItNow(quiet) {
  if (window.Teacher?.busy || window.Talk?.busy) return false;   // the whole skill goes in when the lesson (or the talk) is over
  if (!EmkayBridge.started) { startEmkay(); return false; }
  if (!EmkayBridge.ready) return false;
  update(false);
  const what = JSON.stringify([current.skillId, current.package, current.requirements, EmkayBridge.lang]);
  if (quiet && what === loaded) return true;   // nothing new for Emkay
  if (!quiet) status(t("ui.trying"));
  try {
    // the dev Emkay keeps what it was given, also after a reload of this page: a
    // skill loaded before under another id (another title, another skill) stops
    for (const old of loadedIds()) {
      if (old !== current.skillId) await EmkayBridge.unload(old).catch(() => {});
    }
    loadedIds([current.skillId]);
    const r = await EmkayBridge.load(current.skillId, current.package, current.requirements);
    if (r.ok) {
      live = true;
      loaded = what;
      // Emkay speaking another language than the tab: checkLang says so (and offers to switch)
      if (!checkLang() || !sameLang(EmkayBridge.lang, project.lang)) return true;
      const lang = project.langs.find((l) => sameLang(l, EmkayBridge.lang)) || project.lang;
      const say = current.intents.map((i) => i.lines[lang]?.[0]).filter(Boolean);
      const e = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
      // each sentence is a button: into the line, ready to send
      $("status").innerHTML = `<span class="ok">${t("ui.tried")}</span> ` +
        say.map((s) => `<button type="button" class="say" title="${e(t("ui.try_put"))}" data-say="${e(s)}">“${e(s)}”</button>`).join(" · ");
      for (const b of $("status").querySelectorAll("button.say")) {
        b.onclick = () => { $("said").value = b.dataset.say; $("said").focus(); };
      }
      if (say[0]) $("said").placeholder = say[0];
      return true;
    }
    status(`${t("ui.try_failed")} ${(r.problems || []).join(" · ")}`, "bad");
  } catch (err) {
    status(`${t("ui.try_failed")} ${err.message || err}`, "bad");
  }
  return false;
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

// What happened? (#49): when a question is done, Emkay says how it went
// (happened: answered, nobody understood it, something went wrong; who
// answered and how long it took) – your skill stands out, so it's clear at
// once whether it got the sentence, and if not, who did. A tap unfolds what
// happened on the way (activity: heard, understood with intent and pipeline
// stage, answered), the same Emkay's own What happened? shows.
let turn = [];   // the activity since the last question
EmkayBridge.on("activity", (ev) => {
  if (ev.type === "recognizer_loop:utterance") turn = [];
  turn.push(ev);
});
const skillName = (id) => String(id || "").replace(/\.[^.]+$/, "");
function step(ev) {
  const d = ev.data || {};
  switch (ev.type) {
    case "recognizer_loop:utterance": return `💬 “${(d.utterances || [""])[0]}”`;
    case "ovos.intent.matched": {
      const intent = String(d.intent_name || "").split(":").pop().replace(/\.intent$/, "");
      return `🎯 ${skillName(d.skill_id)}: ${intent}` + (d.pipeline_id ? `  (${d.pipeline_id})` : "");
    }
    case "question:query.response": return d.answer && !d.searching ? `📥 ${skillName(d.skill_id)}` : "";
    case "question:action": return `🏆 ${skillName(d.skill_id)}`;
    case "complete_intent_failure": case "ovos.intent.unmatched": return "✗ —";
    case "mycroft.skill.handler.error": return `✗ ${ev.skill_id || d.name || ""}: ${d.exception || d.error || ""}`;
    case "speak": case "ovos.utterance.speak": return `🗣 “${d.utterance || ""}”`;
    default:
      if (/^ovos\.skills\.fallback\..*\.start$/.test(ev.type)) return `↪ ${ev.type.slice(21, -6)}`;
      return "";
  }
}
EmkayBridge.on("happened", (q) => {
  const yours = !!current && skillName(q.by?.skill) === skillName(current.skillId);
  const mark = { answered: "✓", unmatched: "?", error: "✗" }[q.outcome] || "·";
  const who = q.outcome !== "answered" ? t(`ui.happened.${q.outcome}`)
    : yours ? t("ui.happened.yours") : `${q.by_text || ""}${current ? ` – ${t("ui.happened.other")}` : ""}`;
  const box = document.createElement("details");
  box.className = `happened ${q.outcome} ${yours ? "yours" : ""}`;
  const sum = document.createElement("summary");
  sum.textContent = `${mark} ${who}${q.seconds != null ? ` · ${(+q.seconds).toFixed(1)} s` : ""}`;
  const pre = document.createElement("pre");
  pre.textContent = turn.map(step).filter(Boolean).join("\n");
  box.append(sum, pre);
  $("chat").prepend(box);
  while ($("chat").children.length > 40) $("chat").lastChild.remove();
});

$("type").onsubmit = (e) => {
  e.preventDefault();
  const text = $("said").value.trim() || ($("said").placeholder !== t("ui.type_placeholder") ? $("said").placeholder : "");
  if (!text) return;
  $("said").value = "";
  if (!EmkayBridge.started) startEmkay();
  EmkayBridge.say(text);
};

// the side's tabs: Emkay | the code | about the skill
const SIDE_TABS = [["st-emkay", "pane-emkay"], ["st-code", "pane-code"], ["st-about", "pane-about"]];
for (const [btn, pane] of SIDE_TABS) {
  $(btn).onclick = () => {
    for (const [b, p] of SIDE_TABS) {
      $(b).classList.toggle("on", b === btn);
      $(p).hidden = p !== pane;
    }
    if (pane === "pane-about") renderAbout();
  };
}
// ------------------------------------------------- About the skill
// What the store, the control panel and GitHub show: per language a name, a
// description and example sentences (locale/<lang>/skill.json), and the
// README. Empty: made from the blocks, as before.
function aboutOf(lang) {
  project.about ||= {};
  return (project.about[lang] ||= { name: "", description: "", examples: "" });
}
function renderAbout() {
  if (!current) return;
  const lang = project.lang;
  const a = aboutOf(lang);
  $("ab-lead").textContent = fmt("ui.about.lead", { lang: langName(lang) });
  const made = JSON.parse(current.package[`locale/${lang}/skill.json`] || "{}");
  const keep = (id, v) => { if (document.activeElement !== $(id)) $(id).value = v; };
  keep("ab-name", a.name);
  $("ab-name").placeholder = project.title || "";
  keep("ab-desc", a.description);
  keep("ab-examples", a.examples);
  $("ab-examples").placeholder = a.examples ? "" : (made.examples || []).join("\n");
  const own = !!String(project.readme || "").trim();
  keep("ab-readme", own ? project.readme : current.readme);
  $("ab-readme-reset").hidden = !own;
  $("ab-readme-help").textContent = t(own ? "ui.about.readme_own" : "ui.about.readme_made");
  renderIcon();
}
for (const [id, key] of [["ab-name", "name"], ["ab-desc", "description"], ["ab-examples", "examples"]]) {
  $(id).oninput = () => { aboutOf(project.lang)[key] = $(id).value; soon(); };
}
$("ab-readme").oninput = () => {
  // the same as the one made from the blocks: not your own (it keeps following the blocks)
  project.readme = $("ab-readme").value.trim() === (current?.readme || "").trim() ? "" : $("ab-readme").value;
  $("ab-readme-reset").hidden = !project.readme;
  $("ab-readme-help").textContent = t(project.readme ? "ui.about.readme_own" : "ui.about.readme_made");
  soon();
};
$("ab-readme-reset").onclick = () => { project.readme = ""; update(false); renderAbout(); };

// The skill's icon (#70): a symbol on a colour, or the stand-in (its first
// letter in a dashed frame). It is icon.svg in the skill, and the store shows it.
function renderIcon() {
  const icon = project.icon;
  const svg = (current?.files?.["icon.svg"]) || "";
  $("ab-icon-now").src = svg ? "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg) : "";
  $("ab-icon-help").textContent = t(icon?.symbol ? "ui.about.icon_chosen" : "ui.about.icon_help");
  const pick = (patch) => {
    project.icon = patch ? { symbol: patch.symbol ?? icon?.symbol ?? G.ICON_SYMBOLS[0], colour: patch.colour ?? icon?.colour ?? G.ICON_COLOURS[0] } : null;
    update(false);
    renderAbout();
  };
  const none = document.createElement("button");
  none.type = "button";
  none.className = "none" + (icon?.symbol ? "" : " on");
  none.textContent = t("ui.about.icon_none");
  none.onclick = () => pick(null);
  $("ab-symbols").replaceChildren(none, ...G.ICON_SYMBOLS.map((sym) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = sym;
    b.className = icon?.symbol === sym ? "on" : "";
    b.onclick = () => pick({ symbol: sym });
    return b;
  }));
  $("ab-colours").replaceChildren(...G.ICON_COLOURS.map((c) => {
    const b = document.createElement("button");
    b.type = "button";
    b.style.background = c;
    b.title = c;
    b.className = icon?.symbol && (icon.colour || G.ICON_COLOURS[0]) === c ? "on" : "";
    b.onclick = () => pick({ colour: c });
    return b;
  }));
  $("ab-colours").hidden = !icon?.symbol;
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
  if (!confirm(t("ui.confirm_new"))) return;
  load({ title: "", workspace: emptyWorkspace(), langs: [skillTag(pageLang)] });
};
$("save").onclick = () => {
  update();
  download(`${current.name}.emkay-blocks.json`, new Blob([JSON.stringify(projectFile(), null, 1)], { type: "application/json" }));
};
// Open: a file of yours (.emkay-blocks.json, or a zip), or a skill on GitHub – as blocks (#8)
$("open").onclick = () => { $("od-status").textContent = ""; $("od-status").className = "help"; $("opendlg").showModal(); };
$("od-cancel").onclick = () => $("opendlg").close();
$("od-file").onclick = () => $("file").click();
const odStatus = (text, bad = false) => { $("od-status").textContent = text; $("od-status").className = bad ? "help bad" : "help"; };
async function openFiles(files, name, owner = null, media = {}) {
  const report = await Importer.open(files, name, odStatus, owner, media);
  $("opendlg").close();
  showImported(report);
}
$("file").onchange = async () => {
  const f = $("file").files[0];
  $("file").value = "";
  if (!f) return;
  try {
    if (/\.zip$/i.test(f.name)) {
      $("opendlg").open || $("opendlg").showModal();
      const media = {};
      const files = await readZip(new Uint8Array(await f.arrayBuffer()), media);
      // its sounds and pictures, as big as Blocks takes them (#24)
      const tooBig = [];
      let total = 0;
      for (const [p, b64] of Object.entries(media)) {
        const size = b64.length * 3 / 4;
        if (size > MEDIA_MAX || total + size > Importer.MEDIA_TOTAL || !Importer.wantedMedia(p)) { delete media[p]; if (Importer.wantedMedia(p)) tooBig.push(p); }
        else total += size;
      }
      await openFiles(files, f.name.replace(/\.zip$/i, ""), null, { media, tooBig });
      return;
    }
    const p = JSON.parse(await f.text());
    if (p.emkayBlocks !== 1) throw new Error();
    load(p);
    $("opendlg").close();
  } catch (e) { odStatus(t(/^ui\./.test(e?.message) ? e.message : "ui.open_failed"), true); }
};
$("opendlg-form").onsubmit = async (e) => {
  e.preventDefault();
  const repo = $("od-repo").value.trim();
  if (!repo) return;
  $("od-go").disabled = true;
  try {
    const { files, name, owner, media } = await Importer.fromGitHub(repo, odStatus);
    await openFiles(files, name, owner, media);
  } catch (err) {
    odStatus(t(/^ui\./.test(err?.message) ? err.message : "ui.import.failed"), true);
    console.error(err);
  } finally { $("od-go").disabled = false; }
};

/** What became blocks, and what is still Python. */
function showImported(r) {
  const box = $("im-report");
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  let html = "";
  if (r.roundTrip) {
    html += `<p>${t("ui.import.roundtrip")}</p>`;
    if (r.updated) html += `<p>${fmt("ui.import.mine_updated", { n: r.updated })}</p>`;
    if (r.initChanged) html += `<p>${t("ui.import.init_changed")}</p>`;
  } else {
    if (r.handlers || r.mine || !r.kinds || !(r.kinds.asked || r.kinds.nobody || r.kinds.play)) {
      html += `<p>${fmt("ui.import.done_blocks", { when: r.handlers, mine: r.mine })}</p>`;
    }
    // the other kinds (#1): what became their blocks, and what is still its own Python
    for (const k of ["asked", "nobody", "play"]) if (r.kinds?.[k]) html += `<p>${fmt(`ui.import.made_${k}`, { n: r.kinds[k] })}</p>`;
    // its own answers (@common_query, #29) are in "when someone asks something"
    if (r.kinds?.askedAny) html += `<p>${t("ui.import.made_asked_any")}</p>`;
    if (r.kinds?.playAny) html += `<p>${t("ui.import.made_play_any")}</p>`;
    if (r.kinds?.nobodyAny) html += `<p>${t("ui.import.made_nobody_any")}</p>`;
    if (r.kinds?.converseAny) html += `<p>${t("ui.import.made_converse")}</p>`;
    if ((r.kindsSeen || []).some((k) => !r.kinds?.[k] && !r.kinds?.[`${k}Any`])) html += `<p>${t("ui.import.kind_own")}</p>`;
    if (r.skipped.length) {
      html += `<p>${t("ui.import.python")}</p><ul>` + r.skipped.map((s) =>
        `<li><code>${esc(s.name)}</code> – ${esc(s.what === "adapt" ? t("ui.import.kind_adapt") : s.what === "lifecycle" ? t("ui.import.kind_lifecycle") : "@" + s.what)}</li>`).join("") + "</ul>";
    }
    if (r.files) html += `<p>${fmt("ui.import.files", { n: r.files })}</p>`;
    // its own sounds and pictures (#24): under Play and Show; those too big stay behind
    if (r.media) html += `<p>${fmt("ui.import.media", { n: r.media })}</p>`;
    // Adapt intents made into sentences (#30): worth a look, and the words that couldn't come along
    for (const n of r.adapt || []) {
      html += `<p>${fmt("ui.import.adapt", { name: esc(n.name) })}` +
        (n.optional.length ? ` ${fmt("ui.import.adapt_optional", { words: n.optional.map((w) => `<code>${esc(w)}</code>`).join(", ") })}` : "") + "</p>";
    }
    if (r.tooBig?.length) html += `<p>${t("ui.import.media_big")}</p><ul>` + r.tooBig.map((p) => `<li><code>${esc(p)}</code></li>`).join("") + "</ul>";
  }
  html += `<p>${t("ui.import.try")}</p>`;
  box.innerHTML = html;
  $("imported").showModal();
}
/** The whole repository: the skill's files and its blocks. */
function repoFiles() {
  update(false);
  // the pictures and sounds are files of their own in the skill (media/): blocks.json names them
  return { ...current.files, "blocks.json": JSON.stringify(projectFile(false), null, 1) + "\n" };
}
function downloadZip() {
  const zipped = Object.fromEntries(Object.entries(repoFiles()).map(([p, text]) => [`${current.name}/${p}`, text]));
  download(`${current.name}.zip`, makeZip(zipped));
}
$("download").onclick = downloadZip;

// Continue in Emkay Code (#9): the skill on the clipboard, where Emkay Code
// (emkay-voice/code) picks it up in an empty folder
async function toDev() {
  const skill = { emkayBlocksSkill: 1, name: current?.name || "", files: repoFiles() };
  let copied = false;
  try { await navigator.clipboard.writeText(JSON.stringify(skill)); copied = true; } catch {}
  if (!copied) downloadZip();
  $("dg-lead").textContent = t(copied ? "ui.dev.copied" : "ui.dev.not_copied");
  $("devgo").showModal();
}
$("todev").onclick = toDev;

// Send to the house (Blocks served from an Emkay Home): the skill's files, as
// Download gives them, to the house – which keeps them, installs the skill in
// its OVOS, and lists it on its page with Edit and Remove. The house page's
// login (its cookie, on the same address) says it's you.
async function toHouse() {
  if (!current?.name) return;
  const btn = $("in-house-go");
  btn.disabled = true;
  try {
    const r = await fetch("/api/skills", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: current.name, files: repoFiles() }) });
    if (r.status === 401 || r.status === 403) {
      if (confirm(t("ui.house.login"))) open("/", "_blank", "noopener");
      return;
    }
    if (!r.ok) throw new Error(r.statusText || String(r.status));
    alert(fmt("ui.house.sent", { title: project.title || current.name }));
  } catch (e) {
    alert(fmt("ui.house.send_failed", { error: e.message }));
  } finally { btn.disabled = false; }
}

// Install on… (#67): the house (Blocks from the house, above), or one of my
// Emkays. My Emkay knows them, so the choosing happens there: my.emkay.ai in
// the sheet – the same site as blocks.emkay.ai, so it is logged in already –
// gets the skill as a wheel (wheel.js), and each Emkay ticked there installs
// it the next time it syncs. Next to each, where the skill fits (#66).
const MY = new URLSearchParams(location.search).get("my") || "https://my.emkay.ai/";
let myReady = false, myWheel = null;
function openInstall() {
  if (!current?.name) return;
  update(false);
  const advice = (to) => G.advice(current.place || {}, to).map(t).join(" ");
  $("in-title").textContent = fmt("ui.install.title", { title: project.title || current.name });
  $("in-house-advice").textContent = advice("house");
  $("in-house-advice").hidden = !EmkayBridge.fromHouse || !advice("house");
  $("in-house-help").textContent = t(EmkayBridge.fromHouse ? "ui.house.send_title" : "ui.install.house_elsewhere");
  $("in-house-go").hidden = !EmkayBridge.fromHouse;
  $("in-my-advice").textContent = advice("emkay");
  $("in-my-advice").hidden = !advice("emkay");
  // a fresh page each time: it asks for the skill when it is ready
  myReady = false;
  myWheel = null;
  const frame = $("in-my");
  frame.src = new URL("#install&embed", MY).href;
  $("installdlg").showModal();
}
window.addEventListener("message", async (e) => {
  const d = e.data;
  if (!d || d.myEmkay !== 1 || e.origin !== new URL(MY).origin || e.source !== $("in-my").contentWindow) return;
  if (d.op === "ready" && !myReady) {
    myReady = true;
    myWheel ??= await makeWheel(current, project);
    const msg = { myEmkay: 1, op: "install", skill: current.name, title: project.title || current.name, wheel: myWheel };
    e.source.postMessage(msg, e.origin);
  } else if (d.op === "cancel") {
    $("installdlg").close();
  }
});
$("install").onclick = openInstall;
$("in-house-go").onclick = toHouse;
$("installdlg").addEventListener("close", () => { $("in-my").src = "about:blank"; });
/** One of the house's own skills, for Edit on the house page (?house=<package>). */
async function fromHouse(name) {
  try {
    const r = await fetch(`/api/skills/${encodeURIComponent(name)}`, { cache: "no-store" });
    if (!r.ok) throw new Error(String(r.status));
    const { files, media, github } = await r.json();
    $("opendlg").open || $("opendlg").showModal();
    // added on the house as a link to GitHub: opened from there
    if (github) { $("od-repo").value = github; $("opendlg-form").requestSubmit(); return; }
    // uploaded as a zip: its pictures and sounds come along, as from a zip
    await openFiles(files, name, null, { media: media || {} });
  } catch { alert(t("ui.house.open_failed")); }
}
document.querySelector("#pane-code .todev").onclick = toDev;
$("dg-zip").onclick = downloadZip;
$("title").oninput = soon;
$("author").oninput = soon;

// examples
let examples = [];
fetch(vurl("examples/index.json")).then((r) => r.json()).then((x) => { examples = x; renderExamples(); }).catch(() => {});
function renderExamples() {
  const box = $("examples");
  box.innerHTML = "";
  for (const ex of examples) {
    const row = document.createElement("div");
    row.className = "ex";
    const b = document.createElement("button");
    b.textContent = `${ex.icon || "🧩"}  ${ex.name[shortCode(pageLang)] ?? ex.name.en}`;
    const open = async (teach) => {
      box.hidden = true;
      const json = await (await fetch(vurl(`examples/${ex.id}.json`))).json();
      load({ ...G.example(json, shortCode(pageLang)), author: project.author });
      if (teach) Teacher.start();
    };
    b.onclick = () => open(false);
    // the teacher (emkay-voice/blocks#12): Emkay puts it together and explains it
    const tb = document.createElement("button");
    tb.className = "teach";
    tb.innerHTML = '<img src="icon.svg" alt="">';   // Emkay shows it
    tb.title = t("ui.teach.btn_title");
    tb.onclick = () => open(true);
    row.append(b, tb);
    box.append(row);
  }
}
$("examples-btn").onclick = (e) => { e.stopPropagation(); $("skillmenu").hidden = true; $("examples").hidden = !$("examples").hidden; };
$("skill-btn").onclick = (e) => { e.stopPropagation(); $("examples").hidden = true; $("skillmenu").hidden = !$("skillmenu").hidden; };
document.addEventListener("click", () => { $("examples").hidden = true; $("skillmenu").hidden = true; });

// the side (Emkay, the code, about the skill) as wide as you drag it – kept for next time
const SIDE = "emkay-blocks-side";
function sideWidth(px) {
  const w = Math.round(Math.max(300, Math.min(px, innerWidth * 0.7)));
  document.documentElement.style.setProperty("--side", `${w}px`);
  if (ws) Blockly.svgResize(ws);
  return w;
}
try { const w = Number(localStorage.getItem(SIDE)); if (w) sideWidth(w); } catch {}
$("split").onpointerdown = (e) => {
  e.preventDefault();
  $("split").setPointerCapture(e.pointerId);
  $("split").classList.add("on");
  const move = (ev) => sideWidth(innerWidth - ev.clientX);
  const up = () => {
    $("split").classList.remove("on");
    $("split").removeEventListener("pointermove", move);
    try { localStorage.setItem(SIDE, String(parseInt(getComputedStyle(document.querySelector("aside")).width, 10))); } catch {}
  };
  $("split").addEventListener("pointermove", move);
  $("split").addEventListener("pointerup", up, { once: true });
};
$("split").ondblclick = () => { try { localStorage.removeItem(SIDE); } catch {} document.documentElement.style.removeProperty("--side"); if (ws) Blockly.svgResize(ws); };

// ------------------------------------------------------------ the page's language
function renderTexts() {
  document.documentElement.lang = skillTag(pageLang);
  document.title = t("ui.title");
  document.querySelector('meta[name="description"]').content = t("ui.description");
  document.querySelectorAll("[data-t]").forEach((el) => { el.innerHTML = t(el.dataset.t); });
  document.querySelectorAll("[data-t-ph]").forEach((el) => { el.placeholder = t(el.dataset.tPh); });
  document.querySelectorAll("[data-t-title]").forEach((el) => { el.title = t(el.dataset.tTitle); });
  renderExamples();
  showProfiles();   // the profiles may have come before the texts
}

/** Blockly's own texts (if, repeat, …) for a language: vendor/blockly/msg/<lang>.js */
function blocklyMsg(lang) {
  return new Promise((resolve) => {
    const s = document.createElement("script");
    s.src = vurl(`vendor/blockly/msg/${shortCode(lang)}.js`);
    s.onload = s.onerror = resolve;
    document.head.append(s);
  });
}

$("pagelang").onchange = async () => {
  const keep = projectFile();
  pageLang = $("pagelang").value;
  try { localStorage.setItem("emkay-site-lang", shortCode(pageLang)); } catch {}
  await blocklyMsg(pageLang);
  renderTexts();
  EB.define(Blockly, python, t, MANIFEST);
  ws.updateToolbox(toolbox());
  load(keep);
};

// ------------------------------------------------------------------- start
/** A script; with async off, scripts added together download side by side and still run in order
 *  (the blocks register themselves with EmkayBlocks, and a category's first file may hold its helpers). */
const script = (src) => new Promise((resolve, reject) => {
  const el = document.createElement("script");
  el.src = vurl(src);
  el.async = false;
  el.onload = resolve;
  el.onerror = () => reject(new Error(`${src} did not load`));
  document.head.append(el);
});

/** The splash (index.html) while the page loads: a step, how far (0–1), and away when done. */
function splash(text, part) {
  const box = $("splash");
  if (!box) return;
  if (part >= 1) {
    box.style.opacity = "0";
    setTimeout(() => box.remove(), 350);
    return;
  }
  if (text) $("splash-text").textContent = text;
  $("splash-bar").style.width = `${Math.max(4, Math.round(part * 100))}%`;
}

(async () => {
  splash(null, .1);
  [TEXTS, MANIFEST] = await Promise.all([fetch(vurl("texts.json")).then((r) => r.json()), fetch(vurl("blocks/index.json")).then((r) => r.json())]);
  PAGE_LANGS = Object.keys(TEXTS);
  EB.allTexts = TEXTS;   // the lines a skill gets from Blocks, in all its languages (generator.js)
  pageLang = pickLang();
  splash(t("ui.loading.blocks"), .3);
  // every block file at once – they still run in the manifest's order
  const files = MANIFEST.categories.flatMap((c) => (c.blocks || []).map((id) => `blocks/${c.id}/${id}.js`));
  let done = 0;
  await Promise.all(files.map((f) => script(f).then(() => splash(null, .3 + .5 * (++done / files.length)))));
  const picker = $("pagelang");
  for (const l of PAGE_LANGS) picker.append(new Option(TEXTS[l]["ui.lang_name"], l));
  picker.value = pageLang;
  if (shortCode(pageLang) !== "en") await blocklyMsg(pageLang);
  renderTexts();
  splash(t("ui.loading.skill"), .85);
  inject();
  const p = saved();
  if (p && p.emkayBlocks === 1) load(p);
  else {
    const json = await (await fetch(vurl("examples/christmas.json"))).json();
    load(G.example(json, shortCode(pageLang)));
  }
  splash(null, 1);
  // a Code Teacher lesson that was going on when the page closed: on again (learn.js)
  window.Learn?.resume();
  // what a link asks for: ?… when it opened this page, #… when it came to this page as it was
  await fromLink(new URLSearchParams(location.search), false);
  await fromLink(linkHash(), false);
  history.replaceState(null, "", location.pathname);
})().catch((e) => {
  // the splash says what went wrong, rather than spinning on
  console.error(e);
  if ($("splash-text")) $("splash-text").textContent = `⚠ ${e.message || e}`;
});

// ------------------------------------------------------------- from a link
// The store, the gallery and dev.emkay.ai link here with a tab name of their
// own (target="emkay-blocks") and #open=…, #example=…, #block=…: the second
// time the link finds this tab, and as only the part after # changes, the
// page isn't loaded again – the skill opens here, next to the Emkay already
// running. ?open=… (a link from elsewhere, or a new tab) does the same.
window.name = "emkay-blocks";
function linkHash() { return new URLSearchParams(location.hash.replace(/^#/, "")); }

/** Open what a link asks for. here: in this page as it was – ask before what's on it goes. */
async function fromLink(q, here) {
  const ex = q.get("example"), shared = q.get("block"), open = q.get("open");
  const house = EmkayBridge.fromHouse && q.get("house"), fresh = EmkayBridge.fromHouse && q.has("new");
  if (!ex && !shared && !open && !house && !fresh) return;
  // what's on the page goes: ask first (on a fresh start, the one starting block doesn't count)
  const busy = ws.getAllBlocks(false).length > (here ? 0 : 1);
  if (((here && (ex || open)) || house || fresh) && busy && !confirm(t("ui.confirm_new"))) return;
  // the house page: Edit one of its skills, or a new one
  if (house && /^[a-z0-9_-]+$/.test(house)) await fromHouse(house);
  if (fresh) load({ title: "", workspace: emptyWorkspace(), langs: [skillTag(pageLang)], author: project.author });
  // an example (dev.emkay.ai/blocks/) – and with teach, Emkay shows how it's made (emkay-voice/blocks#12)
  if (ex && /^[\w-]+$/.test(ex)) {
    try {
      const json = await (await fetch(vurl(`examples/${ex}.json`))).json();
      load({ ...G.example(json, shortCode(pageLang)), author: project.author });
      if (q.has("teach")) setTimeout(() => Teacher.start());
    } catch {}
  }
  // a block from the blocks gallery (dev.emkay.ai/gallery/#blocks): its Python first, then Use it
  if (shared) offerBlockFrom(shared).catch(() => alert(t("ui.my.bad_file")));
  // a skill on GitHub – the store's "Open in Emkay Blocks" (emkay-voice/dev#4)
  if (open) {
    $("od-repo").value = open;
    $("opendlg").showModal();
    $("opendlg-form").requestSubmit();
  }
}
addEventListener("hashchange", () => {
  const q = linkHash();
  history.replaceState(null, "", location.pathname);   // the same link again is a change again
  fromLink(q, true);
});
