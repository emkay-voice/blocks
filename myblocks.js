// Emkay Blocks – the blocks you make yourself (emkay-voice/blocks#6).
//
// A block of your own is a name, a few inputs and a small Python function;
// in the skill it is a function in my_blocks.py (blocks/core.js,
// defineMyBlocks). It travels with the skill (project.myBlocks) and can be
// shared on its own as a .emkay-block.json file – and someone else's block
// shows its Python before it is used: it can do whatever Python can.
//
// Uses app.js' page state (project, ws, t, fmt, $, download); loaded right after
// app.js, whose start waits for its first fetch before it needs these.
"use strict";

/** The Blocks category: + New block, Import a block, and the blocks – your own and those
 *  that came with a skill. Each is edited from its right-click menu, here or on the workspace. */
function myToolbox() {
  const out = [
    { kind: "button", text: t("ui.my.new"), callbackKey: "my-new" },
    { kind: "button", text: t("ui.my.import"), callbackKey: "my-import" },
    { kind: "button", text: t("ui.my.gallery"), callbackKey: "my-gallery" },
  ];
  if (project.myBlocks.length) out.push({ kind: "label", text: t("ui.my.edit_hint") });
  for (const b of project.myBlocks) out.push({ kind: "block", type: `emkay_my_${b.id}` });
  // what an own block made of blocks is built with (its Define, #34)
  const build = (MANIFEST.categories.find((c) => c.mine)?.blocks || []).filter((id) => id !== "define");
  if (build.length) out.push({ kind: "label", text: t("ui.my.made_of_blocks") }, ...build.map((id) => ({ kind: "block", type: `emkay_${id}` })));
  return out;
}

/** The Define blocks of own block `id` (#34). */
function defineOf(id) {
  return ws.getBlocksByType("emkay_define", false).filter((d) => { try { return JSON.parse(d.data || "{}").id === id; } catch { return false; } });
}
/** An own block made of blocks: its Python as its Define makes it now (generator.js), or null. */
function madeOf(b) {
  const d = defineOf(b.id)[0];
  return d && current?.sections?.[d.id] ? current.sections[d.id] : null;
}

/** In Show (picture) and Play (sound): + Picture… / + Sound…, then a block for each of yours (#2, #3). */
function mediaToolbox(kind) {
  const mine = (project.media || []).filter((m) => isSound(m.name) === (kind === "sound"));
  return [
    { kind: "sep", gap: 24 },
    { kind: "button", text: t(kind === "sound" ? "ui.my.media_sound" : "ui.my.media_picture"), callbackKey: `my-media-${kind}` },
    ...mine.map((m) => ({ kind: "block", type: kind === "sound" ? "emkay_own_sound" : "emkay_own_picture", fields: { NAME: m.name } })),
  ];
}
const MEDIA_ACCEPT = {
  picture: "image/png,image/jpeg,image/gif,image/webp,image/svg+xml",
  sound: "audio/mpeg,audio/wav,audio/ogg,audio/x-wav,.mp3,.wav,.ogg",
};

const isSound = (name) => /\.(mp3|wav|ogg|flac)$/i.test(name);
const MEDIA_MAX = 1024 * 1024;   // a picture or a sound goes into the skill itself: keep them small

/** A picture or a sound into the skill: media/<name>.b64, and its block in the toolbox. */
$("mediafile").onchange = async () => {
  const f = $("mediafile").files[0];
  $("mediafile").value = "";
  if (!f) return;
  if (f.size > MEDIA_MAX) return alert(t("ui.my.media_big"));
  const name = f.name.toLowerCase().replace(/[^a-z0-9._-]+/g, "_").replace(/^[._]+/, "") || "media";
  const bytes = new Uint8Array(await f.arrayBuffer());
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  project.media = [...(project.media || []).filter((m) => m.name !== name), { name, data: btoa(bin) }];
  ws.updateToolbox(toolbox());
  registerMyButtons();
  update();
};

Blockly.ContextMenuRegistry.registry.register({
  id: "emkay_remove_media",
  scopeType: Blockly.ContextMenuRegistry.ScopeType.BLOCK,
  displayText: () => t("ui.my.media_remove"),
  preconditionFn: (scope) => (["emkay_own_picture", "emkay_own_sound"].includes(scope.block.type) &&
    (project.media || []).some((m) => m.name === scope.block.getFieldValue("NAME")) ? "enabled" : "hidden"),
  callback: (scope) => {
    const name = scope.block.getFieldValue("NAME");
    if (!confirm(t("ui.my.media_remove_sure").replace("{name}", name))) return;
    project.media = (project.media || []).filter((m) => m.name !== name);
    ws.updateToolbox(toolbox());
    registerMyButtons();
    update();
  },
  weight: 0,
});

/** The toolbox buttons' callbacks (again after the toolbox changes). */
function registerMyButtons() {
  ws.registerButtonCallback("my-new", () => openBlockEditor(null));
  ws.registerButtonCallback("my-import", () => $("blockfile").click());
  for (const kind of ["picture", "sound"]) {
    ws.registerButtonCallback(`my-media-${kind}`, () => { $("mediafile").accept = MEDIA_ACCEPT[kind]; $("mediafile").click(); });
  }
  // the blocks gallery on dev.emkay.ai: blocks others share; Use in Emkay Blocks comes back here (?block=)
  ws.registerButtonCallback("my-gallery", () => open("https://dev.emkay.ai/gallery/#blocks", "_blank", "noopener"));
}

/** The block of the Blocks category behind a block on the workspace or in the toolbox, or null. */
const myBlockOf = (block) => project.myBlocks.find((b) => block?.type === `emkay_my_${b.id}`) || null;

/**
 * Define the blocks again after one changed, and put the workspace back –
 * the blocks on it get the new definition. A block that lost an input
 * loses what was plugged into it.
 */
function refreshMyBlocks(changed = null) {
  const state = Blockly.serialization.workspaces.save(ws);
  // the block that was copied to make this one: now this one, with what was plugged into it
  if (changed && replacing) {
    const swap = (o) => {
      if (!o || typeof o !== "object") return;
      if (o.id === replacing.id) {
        o.type = `emkay_my_${changed.id}`;
        const fields = o.fields || {};
        delete o.fields;
        o.inputs = Object.fromEntries(Object.entries(o.inputs || {}).filter(([k]) => replacing.inputs[k]).map(([k, v]) => [replacing.inputs[k], v]));
        // what was written or chosen in the block: now plugged into the copy's input
        for (const [field, { to, number }] of Object.entries(replacing.fields)) {
          if (field in fields) o.inputs[to] = { shadow: number ? { type: "math_number", fields: { NUM: Number(fields[field]) || 0 } }
                                                                : { type: "text", fields: { TEXT: String(fields[field]) } } };
        }
      }
      Object.values(o).forEach(swap);
    };
    swap(state);
    replacing = null;
  }
  if (changed) {
    const keep = changed.inputs.length;
    const walk = (o) => {
      if (!o || typeof o !== "object") return;
      if (o.type === `emkay_my_${changed.id}` && o.inputs) {
        for (const k of Object.keys(o.inputs)) if (/^IN_\d+$/.test(k) && Number(k.slice(3)) >= keep) delete o.inputs[k];
      }
      Object.values(o).forEach(walk);
    };
    walk(state);
  }
  EB.defineMyBlocks(Blockly, python, project.myBlocks);
  ws.updateToolbox(toolbox());
  registerMyButtons();
  Blockly.Events.disable();
  try {
    ws.clear();
    Blockly.serialization.workspaces.load(state, ws);
  } finally { Blockly.Events.enable(); }
  showLang(project.lang);   // the texts in the language being edited, and the skill again
}

// ------------------------------------------------------------------ the editor
let editing = null;   // the block being edited, or null for a new one

function inputRow(input = { name: "", type: "text" }) {
  const row = document.createElement("div");
  row.className = "row";
  row.innerHTML = `<input type="text" maxlength="30"><select><option value="text"></option><option value="number"></option></select>
    <button type="button" class="x" aria-label="×">×</button>`;
  const [name, type] = [row.querySelector("input"), row.querySelector("select")];
  name.value = input.name;
  if (input.default != null) row.dataset.default = input.default;   // its Python default, kept
  name.placeholder = t("ui.my.input_ph");
  type.options[0].textContent = t("ui.my.type_text");
  type.options[1].textContent = t("ui.my.type_number");
  type.value = input.type === "number" ? "number" : "text";
  name.oninput = signature;
  row.querySelector(".x").onclick = () => { row.remove(); signature(); };
  $("mb-inputs").append(row);
}

function editorInputs() {
  return [...$("mb-inputs").querySelectorAll(".row")].map((r) => ({
    name: r.querySelector("input").value.trim(), type: r.querySelector("select").value,
    ...(r.dataset.default != null ? { default: r.dataset.default } : {}),
  }));
}

/** The function's first line, as it will be in my_blocks.py. */
function signature() {
  const params = ["skill", ...editorInputs().map((i) => EB.pyName(i.name))].join(", ");
  $("mb-sig").textContent = `def ${EB.pyName($("mb-name").value)}(${params}):`;
  PyEditor.setParams(editorInputs().map((i) => EB.pyName(i.name)));
}

/** Why a block can't be shared in the gallery, or "" when it can: a block that uses
 *  the skill's own sentences, what was said, or the skill's own files only works
 *  in its skill (a skill opened as blocks has many such). */
function notShareable(code) {
  return /speak_dialog|get_response\(|ask_yesno\(|ask_selection\(|\bmessage\b|my_blocks\.|^\s*from \.|^\s*import \./m.test(code || "")
    ? t("ui.my.share_no") : "";
}

/** Edit block `b`, or make a new one – from `start` ({name, kind, code}) when given. */
function openBlockEditor(b, start = null) {
  editing = b;
  $("mb-title").textContent = b ? t("ui.my.title_edit") : t("ui.my.title_new");
  $("mb-name").value = b ? b.name : start?.name || "";
  $("mb-desc").value = b ? b.description || "" : start?.description || "";
  for (const r of document.querySelectorAll('input[name="mb-kind"]')) r.checked = r.value === (b ? b.kind : start?.kind || "do");
  $("mb-inputs").innerHTML = "";
  for (const i of b ? b.inputs : start?.inputs || []) inputRow(i);
  PyEditor.setVars(G.variables(python, ws));
  // made of blocks (#34): its Python as the blocks make it now
  const madeCode = b?.blocks ? madeOf(b) : null;
  if (b) b.shownCode = madeCode ?? b.code;
  PyEditor.open(b ? b.shownCode : start?.code || 'skill.speak("Hello!")', (b ? b.inputs : start?.inputs || []).map((i) => EB.pyName(i.name)));
  $("mb-packages").value = (b ? b.packages || [] : start?.packages || []).join(", ");
  // in the gallery: only when its maker says so
  $("mb-share").checked = !!(b ? b.shared : start?.shared);
  $("mb-share-why").textContent = "";
  PyEditor.describe();
  $("mb-delete").hidden = $("mb-export").hidden = !b;
  $("mb-err").textContent = "";
  signature();
  $("myblock").showModal();
  if (!b) $("mb-name").focus();
}

$("mb-name").oninput = signature;
$("mb-add").onclick = () => { inputRow(); signature(); };
$("mb-cancel").onclick = () => $("myblock").close();
$("mb-pkgs").onclick = () => PyEditor.guide();
$("mb-share").onchange = () => {
  const why = $("mb-share").checked ? notShareable(PyEditor.getCode()) : "";
  if (why) $("mb-share").checked = false;
  $("mb-share-why").textContent = why;
};
// Escape in the Python closes the editor's suggestions, not the whole dialog
$("myblock").addEventListener("cancel", (e) => {
  if (document.activeElement?.closest("#mb-monaco, #mb-overflow")) e.preventDefault();
});
$("useblock").querySelector("#ub-cancel").onclick = () => $("useblock").close();

// (the plain text box, until VS Code's editor is here) Tab in the Python writes four spaces (Python's indentation), Shift+Tab takes them away
$("mb-code").onkeydown = (e) => {
  if (e.key !== "Tab") return;
  e.preventDefault();
  const el = e.target, { selectionStart: a, selectionEnd: z, value: v } = el;
  if (e.shiftKey) {
    const line = v.lastIndexOf("\n", a - 1) + 1;
    const cut = v.slice(line, line + 4).match(/^ {1,4}/)?.[0].length || 0;
    el.value = v.slice(0, line) + v.slice(line + cut);
    el.selectionStart = el.selectionEnd = Math.max(line, a - cut);
  } else {
    el.value = v.slice(0, a) + "    " + v.slice(z);
    el.selectionStart = el.selectionEnd = a + 4;
  }
};

$("myblock-form").onsubmit = (e) => {
  e.preventDefault();
  const name = $("mb-name").value.trim();
  const kind = document.querySelector('input[name="mb-kind"]:checked').value;
  const inputs = editorInputs();
  const err = (key) => { $("mb-err").textContent = t(key); };
  if (!name) return err("ui.my.err_name");
  if (project.myBlocks.some((x) => x !== editing && EB.pyName(x.name) === EB.pyName(name))) return err("ui.my.err_taken");
  const params = inputs.map((i) => EB.pyName(i.name));
  if (inputs.some((i) => !i.name) || new Set(params).size !== params.length || params.includes("skill")) return err("ui.my.err_input");
  // a block that changes between "does" and "gives a value" no longer fits where it is
  if (editing && editing.kind !== kind && ws.getBlocksByType(`emkay_my_${editing.id}`, false).length) return err("ui.my.in_use");
  const shared = $("mb-share").checked;
  if (shared && notShareable(PyEditor.getCode())) { $("mb-share").checked = false; return err("ui.my.share_no"); }
  const block = {
    id: editing ? editing.id : Date.now().toString(36),
    name, kind, inputs,
    description: $("mb-desc").value.trim(),
    code: PyEditor.getCode().replace(/\s+$/, ""),
    packages: $("mb-packages").value.split(/[,\s]+/).map((x) => x.trim()).filter(Boolean),
    ...(shared ? { shared: true } : {}),   // in the gallery, when the skill is on GitHub
  };
  // made of blocks (#34): its Python changed, it is Python now and its Define goes; else its Define shows its new name
  if (editing?.blocks) {
    const same = block.code === String(editing.shownCode ?? editing.code ?? "").replace(/\s+$/, "");
    if (same) { block.blocks = true; block.code = editing.code; }
    for (const d of defineOf(editing.id)) {
      if (same) d.setFieldValue(block.name + block.inputs.map((i) => ` (${i.name})`).join(""), "NAME");
      else d.dispose(true);
    }
  }
  if (editing) project.myBlocks[project.myBlocks.indexOf(editing)] = block;
  else project.myBlocks.push(block);
  $("myblock").close();
  refreshMyBlocks(block);
};

$("mb-delete").onclick = () => {
  if (ws.getBlocksByType(`emkay_my_${editing.id}`, false).length) { $("mb-err").textContent = t("ui.my.in_use"); return; }
  project.myBlocks = project.myBlocks.filter((x) => x !== editing);
  $("myblock").close();
  refreshMyBlocks();
};

// -------------------------------------------------------------- share a block
/** A block on its own, to share: <name>.emkay-block.json */
$("mb-export").onclick = () => {
  const { name, kind, inputs, code, packages, description } = editing;
  download(`${EB.pyName(name)}.emkay-block.json`,
    new Blob([JSON.stringify({ emkayBlock: 1, name, description: description || "", kind, inputs, code, packages }, null, 1)], { type: "application/json" }));
};

let offered = null;   // a block someone shared, waiting for "Use it"
/** A shared block ({emkayBlock: 1, …}): shown with all of its Python before anything runs. Throws when it isn't one. */
function offerBlock(b) {
  if (!b || b.emkayBlock !== 1 || typeof b.name !== "string" || typeof b.code !== "string" || !Array.isArray(b.inputs)) throw new Error("not a block");
  offered = {
    name: b.name.slice(0, 40), kind: b.kind === "value" ? "value" : "do", code: b.code,
    description: String(b.description || "").slice(0, 200),
    inputs: b.inputs.map((i) => ({ name: String(i.name || "").slice(0, 30), type: i.type === "number" ? "number" : "text" })),
    packages: (Array.isArray(b.packages) ? b.packages : []).map(String),
  };
  $("ub-what").textContent = fmt("ui.my.import_what", { name: offered.name });
  $("ub-code").textContent = EB.myBlockPython(offered) +
    (offered.packages.length ? `\n# ${t("ui.my.packages")}: ${offered.packages.join(", ")}` : "");
  $("useblock").showModal();
}
$("blockfile").onchange = async () => {
  const f = $("blockfile").files[0];
  $("blockfile").value = "";
  if (!f) return;
  try { offerBlock(JSON.parse(await f.text())); } catch { alert(t("ui.my.bad_file")); }
};
/**
 * A block shared on GitHub (the blocks gallery on dev.emkay.ai, ?block=):
 * "owner/repo/path/x.emkay-block.json", or "owner/repo#id" – a block of a
 * skill made in Blocks (its blocks.json).
 */
async function offerBlockFrom(spec) {
  const m = String(spec).match(/^([\w.-]+)\/([\w.-]+)(?:\/(.+\.emkay-block\.json)|#([\w-]+))$/);
  if (!m) throw new Error("not a block");
  const [, owner, repo, file, id] = m;
  const raw = (path) => fetch(`https://raw.githubusercontent.com/${owner}/${repo}/HEAD/${path}`).then((r) => {
    if (!r.ok) throw new Error(`${r.status}`);
    return r.json();
  });
  if (file) return offerBlock(await raw(file));
  const p = await raw("blocks.json");
  const b = (p.myBlocks || []).find((x) => x.id === id);
  if (!b) throw new Error("no such block");
  offerBlock({ emkayBlock: 1, ...b });
}
$("ub-use").onclick = () => {
  let name = offered.name, n = 2;
  while (project.myBlocks.some((x) => EB.pyName(x.name) === EB.pyName(name))) name = `${offered.name} ${n++}`;
  const block = { ...offered, name, id: Date.now().toString(36) };
  project.myBlocks.push(block);
  $("useblock").close();
  refreshMyBlocks(block);
};

// ------------------------------------------- Blocks' own function blocks: edit one
// A block like "from the web" or "days until" is a small Python function too
// (blocks/core.js, fn). Edit the block makes it one of yours: the same name,
// inputs and Python, to change – and the block you clicked becomes yours,
// with what was plugged into it.
let replacing = null;   // {id: the clicked block, inputs: {its input: IN_n}} while editing a copy
function editFnBlock(block) {
  const short = block.type.replace(/^emkay_/, "");
  const f = EB.blocks.get(block.type).fn;
  // the inputs by their names in the page's language, and the Python with those names;
  // its docstring is the description (the block's tip, in the page's language)
  let code = f.code.replace(/^"""[^\n]*"""\n/, "");
  const inputs = f.inputs.map((i) => {
    const said = t(`blocks.${short}.${i.key}`);
    const name = said && said !== `blocks.${short}.${i.key}` && /^[\p{L}_][\p{L}\p{N}_ ]*$/u.test(said) ? said : i.key;
    const py = EB.pyName(name);
    if (py !== i.key) code = code.replace(new RegExp(`\\b${i.key}\\b`, "g"), py);
    return { name, type: i.type };
  });
  replacing = { id: block.id,
    inputs: Object.fromEntries(f.inputs.map((i, n) => [i.input, `IN_${n}`]).filter(([k]) => k)),
    fields: Object.fromEntries(f.inputs.map((i, n) => [i.field, { to: `IN_${n}`, number: i.type === "number" }]).filter(([k]) => k)) };
  openBlockEditor(null, { name: fmt("ui.my.copy_name", { name: t(`blocks.${short}.label`) }), kind: f.kind,
                          code, inputs, packages: f.packages || [], description: t(`blocks.${short}.tip`) });
}
$("myblock").addEventListener("close", () => setTimeout(() => { replacing = null; }));

// ------------------------------------------- the Python of any block
// Right-click a block (Emkay's, Blockly's, or your own): Show its Python –
// what it becomes in the skill. A block whose Python stands on its own can
// become a block of your own, to change: that's how you learn the real thing.

/** {code, own}: the Python this block makes, and – if it can be one – the body of your own block. */
function pythonOfBlock(block) {
  update();   // the generator has just run over the whole skill (names, dialogs)
  const gen = python.pythonGenerator;
  const keep = gen.definitions_;
  gen.definitions_ = {};
  let out, defs;
  try { out = G.withSkillVars(gen, () => gen.blockToCode(block, true)); } finally {
    defs = Object.entries(gen.definitions_).filter(([k]) => k !== "variables").map(([, v]) => v);
    gen.definitions_ = keep;
  }
  const value = Array.isArray(out);
  const line = value ? out[0] : String(out || "").replace(/\n+$/, "");
  // a block that makes no Python of its own – When someone says, a starter, Something to read …, or a
  // sentence inside one: what its top block becomes in the skill's __init__.py
  if (!line.trim() && !defs.length) {
    const section = current.sections?.[block.getRootBlock().id];
    if (section) return { code: section, value: false, own: null, dialogs: /speak_dialog|get_response\(|ask_yesno\(/.test(section) };
  }
  const code = [...defs, ...(defs.length ? [""] : []), line].join("\n");
  // your own block can't use the skill's dialogs or what was said: those stay blocks
  const ownable = !/speak_dialog|get_response\(|ask_yesno\(|message\.|my_blocks\./.test(code) && line.trim();
  const body = [...defs, ...(defs.length ? [""] : []), value ? `return ${line}` : line].join("\n").replace(/\bself\b/g, "skill");
  return { code, value, own: ownable ? body : null, dialogs: /speak_dialog|get_response\(|ask_yesno\(/.test(code) };
}

let viewing = null;
function showPython(block) {
  const r = pythonOfBlock(block);
  viewing = { block, ...r };
  const name = block.toString().replace(/\s+/g, " ").trim().slice(0, 40);
  $("pv-title").textContent = fmt("ui.my.view_title", { name });
  $("pv-code").innerHTML = highlight(r.code || "# –");
  $("pv-note").textContent = r.dialogs ? t("ui.my.view_dialog_note") : "";
  $("pv-copy").hidden = !r.own;
  $("pyview").showModal();
}
$("pv-close").onclick = () => $("pyview").close();
$("pv-copy").onclick = () => {
  const { block, value, own } = viewing;
  const name = fmt("ui.my.copy_name", { name: block.toString().replace(/\s+/g, " ").trim() }).slice(0, 40);
  $("pyview").close();
  openBlockEditor(null, { name, kind: value ? "value" : "do", code: own });
};

// Right-click one of the Blocks category's blocks – in the toolbox or on the workspace: Edit the block
Blockly.ContextMenuRegistry.registry.register({
  id: "emkay_edit_my_block",
  scopeType: Blockly.ContextMenuRegistry.ScopeType.BLOCK,
  displayText: () => t("ui.my.edit"),
  // yours: edit it; one of Blocks' function blocks on the workspace: edit a copy, which takes its place
  preconditionFn: (scope) => (myBlockOf(scope.block) || (EB.blocks.get(scope.block.type)?.fn && scope.block.workspace === ws) ? "enabled" : "hidden"),
  callback: (scope) => (myBlockOf(scope.block) ? openBlockEditor(myBlockOf(scope.block)) : editFnBlock(scope.block)),
  weight: -2,
});

// Right-click a block of your own that is made of blocks (#38): Go to its Define – on the workspace or in the toolbox
Blockly.ContextMenuRegistry.registry.register({
  id: "emkay_go_to_define",
  scopeType: Blockly.ContextMenuRegistry.ScopeType.BLOCK,
  displayText: () => t("ui.my.go_to_define"),
  preconditionFn: (scope) => (myBlockOf(scope.block) && defineOf(myBlockOf(scope.block).id).length ? "enabled" : "hidden"),
  callback: (scope) => {
    const d = defineOf(myBlockOf(scope.block).id)[0];
    ws.getFlyout?.()?.hide?.();
    ws.getToolbox?.()?.clearSelection?.();
    ws.centerOnBlock(d.id);
    d.select();
  },
  weight: -2,
});

Blockly.ContextMenuRegistry.registry.register({
  id: "emkay_show_python",
  scopeType: Blockly.ContextMenuRegistry.ScopeType.BLOCK,
  displayText: () => t("ui.my.show_python"),
  // on the workspace: the generator names its variables there
  preconditionFn: (scope) => (scope.block.workspace === ws ? "enabled" : "hidden"),
  callback: (scope) => showPython(scope.block),
  weight: -1,
});
