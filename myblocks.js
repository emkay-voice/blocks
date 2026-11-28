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

/** My blocks in the toolbox: + New block, Import a block, your blocks, and Edit … for each. */
function myToolbox() {
  const out = [
    { kind: "button", text: t("ui.my.new"), callbackKey: "my-new" },
    { kind: "button", text: t("ui.my.import"), callbackKey: "my-import" },
  ];
  for (const b of project.myBlocks) out.push({ kind: "block", type: `emkay_my_${b.id}` });
  for (const b of project.myBlocks) out.push({ kind: "button", text: fmt("ui.my.edit", { name: b.name }), callbackKey: `my-edit-${b.id}` });
  return out;
}

/** The toolbox buttons' callbacks (again after the toolbox changes). */
function registerMyButtons() {
  ws.registerButtonCallback("my-new", () => openBlockEditor(null));
  ws.registerButtonCallback("my-import", () => $("blockfile").click());
  for (const b of project.myBlocks) ws.registerButtonCallback(`my-edit-${b.id}`, () => openBlockEditor(b));
}

/**
 * Define the blocks again after one changed, and put the workspace back –
 * the blocks on it get the new definition. A block that lost an input
 * loses what was plugged into it.
 */
function refreshMyBlocks(changed = null) {
  const state = Blockly.serialization.workspaces.save(ws);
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
  }));
}

/** The function's first line, as it will be in my_blocks.py. */
function signature() {
  const params = ["skill", ...editorInputs().map((i) => EB.pyName(i.name))].join(", ");
  $("mb-sig").textContent = `def ${EB.pyName($("mb-name").value)}(${params}):`;
}

function openBlockEditor(b) {
  editing = b;
  $("mb-title").textContent = b ? t("ui.my.title_edit") : t("ui.my.title_new");
  $("mb-name").value = b ? b.name : "";
  for (const r of document.querySelectorAll('input[name="mb-kind"]')) r.checked = r.value === (b ? b.kind : "do");
  $("mb-inputs").innerHTML = "";
  for (const i of b ? b.inputs : []) inputRow(i);
  $("mb-code").value = b ? b.code : 'skill.speak("Hello!")';
  $("mb-packages").value = b ? (b.packages || []).join(", ") : "";
  $("mb-delete").hidden = $("mb-export").hidden = !b;
  $("mb-err").textContent = "";
  signature();
  $("myblock").showModal();
  $("mb-name").focus();
}

$("mb-name").oninput = signature;
$("mb-add").onclick = () => { inputRow(); signature(); };
$("mb-cancel").onclick = () => $("myblock").close();
$("useblock").querySelector("#ub-cancel").onclick = () => $("useblock").close();

// Tab in the Python writes four spaces (Python's indentation), Shift+Tab takes them away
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
  const block = {
    id: editing ? editing.id : Date.now().toString(36),
    name, kind, inputs,
    code: $("mb-code").value.replace(/\s+$/, ""),
    packages: $("mb-packages").value.split(/[,\s]+/).map((x) => x.trim()).filter(Boolean),
  };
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
  const { name, kind, inputs, code, packages } = editing;
  download(`${EB.pyName(name)}.emkay-block.json`,
    new Blob([JSON.stringify({ emkayBlock: 1, name, kind, inputs, code, packages }, null, 1)], { type: "application/json" }));
};

let offered = null;   // a block from a file, waiting for "Use it"
$("blockfile").onchange = async () => {
  const f = $("blockfile").files[0];
  $("blockfile").value = "";
  if (!f) return;
  try {
    const b = JSON.parse(await f.text());
    if (b.emkayBlock !== 1 || typeof b.name !== "string" || typeof b.code !== "string" || !Array.isArray(b.inputs)) throw new Error();
    offered = {
      name: b.name.slice(0, 40), kind: b.kind === "value" ? "value" : "do", code: b.code,
      inputs: b.inputs.map((i) => ({ name: String(i.name || "").slice(0, 30), type: i.type === "number" ? "number" : "text" })),
      packages: (Array.isArray(b.packages) ? b.packages : []).map(String),
    };
  } catch { alert(t("ui.my.bad_file")); return; }
  // what it is, and all of its Python – before anything runs
  $("ub-what").textContent = fmt("ui.my.import_what", { name: offered.name });
  $("ub-code").textContent = EB.myBlockPython(offered) +
    (offered.packages.length ? `\n# ${t("ui.my.packages")}: ${offered.packages.join(", ")}` : "");
  $("useblock").showModal();
};
$("ub-use").onclick = () => {
  let name = offered.name, n = 2;
  while (project.myBlocks.some((x) => EB.pyName(x.name) === EB.pyName(name))) name = `${offered.name} ${n++}`;
  const block = { ...offered, name, id: Date.now().toString(36) };
  project.myBlocks.push(block);
  $("useblock").close();
  refreshMyBlocks(block);
};
