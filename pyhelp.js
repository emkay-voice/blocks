// Emkay Blocks – the Python of your own blocks, written the way it's done
// for real (emkay-voice/blocks#6):
//
//   - VS Code's editor (Monaco, vendor/monaco), loaded the first time a
//     block is opened; until then – or without it – a plain text box
//   - it knows the skill (skill.speak, skill.settings, …) and a short list
//     of good packages (blocks/packages.json): suggestions after a dot, and
//     what a name is when you hover it
//   - Emkay checks the Python as you write, when it runs next to the blocks
//   - the package guide: a few good packages, what they are for, and Use
//     puts one into the block
//
// Uses app.js' page state (t, fmt, $, EmkayBridge) and myblocks.js' inputs.
"use strict";

const PyEditor = (() => {
  let editor = null, loading = null, info = null, params = [], timer = null, checks = 0;

  function loadMonaco() {
    if (loading) return loading;
    loading = new Promise((resolve) => {
      const css = document.createElement("link");
      css.rel = "stylesheet";
      css.href = vurl("vendor/monaco/monaco.css");
      document.head.append(css);
      const s = document.createElement("script");
      s.src = vurl("vendor/monaco/monaco.js");
      s.onload = () => resolve(!!window.monaco);
      s.onerror = () => resolve(false);
      document.head.append(s);
    });
    return loading;
  }

  async function packages() {
    if (!info) info = await (await fetch(vurl("blocks/packages.json"))).json();
    return info;
  }

  // ------------------------------------------------------------ the code
  function getCode() { return editor ? editor.getValue() : $("mb-code").value; }
  function setCode(code) {
    $("mb-code").value = code;
    if (editor && editor.getValue() !== code) editor.setValue(code);
  }

  /** The block's inputs changed: they are the function's parameters. */
  function setParams(p) { params = p; clearTimeout(timer); timer = setTimeout(check, 700); }

  /** The dialog opened with this code; Monaco takes over once it's here. */
  async function open(code, p) {
    params = p;
    setCode(code);
    $("mb-check").textContent = "";
    const [ok] = await Promise.all([loadMonaco(), packages()]);
    if (ok && !editor) create();
    if (editor) {
      editor.setValue(code);
      $("mb-code").hidden = true;
      $("mb-monaco").hidden = false;
      editor.layout();
      editor.focus();
    }
    check();
  }

  function create() {
    monaco.editor.defineTheme("emkay", {
      base: "vs-dark", inherit: true, rules: [],
      colors: { "editor.background": "#0a0d11", "editorGutter.background": "#0a0d11" },
    });
    editor = monaco.editor.create($("mb-monaco"), {
      value: "", language: "python", theme: "emkay",
      minimap: { enabled: false }, fontSize: 13, tabSize: 4, insertSpaces: true,
      scrollBeyondLastLine: false, automaticLayout: true, wordWrap: "on",
      // the hovers and suggestions live inside the dialog, which is on top of everything
      fixedOverflowWidgets: true, overflowWidgetsDomNode: $("mb-overflow"),
    });
    editor.onDidChangeModelContent(() => {
      $("mb-code").value = editor.getValue();
      clearTimeout(timer);
      timer = setTimeout(check, 700);
    });
    teach();
  }

  // ----------------------------------------- what the editor knows
  /** The members after a dot: skill., skill.gui., random., … */
  let vars = [];   // the skill's variables: [{name, attr}]
  function setVars(v) { vars = v || []; }
  const varMember = (v) => [`skill.${v.attr}`, fmt("ui.my.hover_var", { name: v.name })];
  function membersOf(prefix) {
    if (prefix === "skill") return { ...Object.fromEntries(vars.map((v) => [v.attr, varMember(v)])), ...info.skill };
    if (prefix === "skill.gui") return info.gui;
    const p = info.packages.find((x) => x.module === prefix || x.module.split(".").pop() === prefix ||
      (x.id === "datetime" && (prefix === "date" || prefix === "datetime")));
    return p ? p.members : null;
  }

  /** A name brought in with "from … import name" (nice_date, now_local, …). */
  function imported(name) {
    const code = getCode();
    for (const p of info.packages) {
      if (p.members[name] && new RegExp(`from\\s+${p.module.replace(/\./g, "\\.")}\\s+import\\s+[^\\n]*\\b${name}\\b`).test(code)) return p.members[name];
    }
    return null;
  }

  function teach() {
    const K = monaco.languages.CompletionItemKind;
    monaco.languages.registerCompletionItemProvider("python", {
      triggerCharacters: ["."],
      provideCompletionItems(model, pos) {
        const line = model.getLineContent(pos.lineNumber).slice(0, pos.column - 1);
        const w = model.getWordUntilPosition(pos);
        const range = { startLineNumber: pos.lineNumber, endLineNumber: pos.lineNumber, startColumn: w.startColumn, endColumn: w.endColumn };
        const out = [];
        const add = (label, [sig, doc], kind) => out.push({ label, kind, insertText: label, detail: sig, documentation: { value: doc }, range });
        const dot = line.match(/([A-Za-z_][\w.]*)\.\w*$/);
        if (dot) {
          for (const [k, v] of Object.entries(membersOf(dot[1]) || {})) add(k, v, dot[1] === "skill" && vars.some((x) => x.attr === k) ? K.Field : K.Method);
        } else if (/^\s*(import|from)\s+[\w.]*$/.test(line)) {
          for (const p of info.packages) add(p.module, [p.imports[0], t(`pkg.${p.id}.about`)], K.Module);
        } else {
          add("skill", ["skill", t("ui.my.hover_skill")], K.Variable);
          for (const p of params) add(p, [p, t("ui.my.hover_input")], K.Variable);
          for (const p of info.packages) for (const [k, v] of Object.entries(p.members)) if (imported(k)) add(k, v, K.Function);
        }
        return { suggestions: out };
      },
    });
    monaco.languages.registerHoverProvider("python", {
      provideHover(model, pos) {
        const w = model.getWordAtPosition(pos);
        if (!w) return null;
        const before = model.getLineContent(pos.lineNumber).slice(0, w.startColumn - 1);
        const dot = before.match(/([A-Za-z_][\w.]*)\.$/);
        let hit = null;
        if (dot) hit = (membersOf(dot[1]) || {})[w.word];
        else if (w.word === "skill") hit = ["skill", t("ui.my.hover_skill")];
        else if (params.includes(w.word)) hit = [w.word, t("ui.my.hover_input")];
        else {
          const p = info.packages.find((x) => x.module === w.word || x.module.split(".").pop() === w.word);
          hit = p ? [p.imports[0], t(`pkg.${p.id}.about`)] : imported(w.word);
        }
        if (!hit) return null;
        return {
          range: new monaco.Range(pos.lineNumber, w.startColumn, pos.lineNumber, w.endColumn),
          contents: [{ value: "```python\n" + hit[0] + "\n```" }, { value: hit[1] }],
        };
      },
    });
  }

  // ------------------------------------------- Emkay checks the Python
  /** Compiled in Emkay's Python: a mistake is underlined where it is. */
  async function check() {
    const status = $("mb-check");
    if (typeof EmkayBridge === "undefined" || !EmkayBridge.ready) {   // a const: not on window
      status.className = "help";
      status.textContent = t("ui.my.check_off");
      if (editor) monaco.editor.setModelMarkers(editor.getModel(), "emkay", []);
      return;
    }
    const n = ++checks;
    const src = EB.myBlockPython({ name: $("mb-name").value || "my_block", inputs: params.map((name) => ({ name })), code: getCode() });
    let r;
    try {
      r = JSON.parse(await EmkayBridge.python(`
import json
try:
    compile(${JSON.stringify(src)}, "my_blocks.py", "exec")
    _r = {"ok": True}
except SyntaxError as _e:
    _r = {"ok": False, "line": _e.lineno or 1, "col": _e.offset or 1, "msg": _e.msg}
json.dumps(_r)`));
    } catch { return; }
    if (n !== checks) return;   // a newer check is on its way
    const line = Math.max(1, (r.line || 1) - 1);   // line 1 is "def …:", the code starts on line 2
    status.className = r.ok ? "ok" : "err";
    status.textContent = r.ok ? t("ui.my.check_ok") : fmt("ui.my.check_err", { line, msg: r.msg });
    if (editor) {
      monaco.editor.setModelMarkers(editor.getModel(), "emkay", r.ok ? [] : [{
        severity: monaco.MarkerSeverity.Error, message: r.msg,
        startLineNumber: line, endLineNumber: line, startColumn: Math.max(1, r.col - 4), endColumn: 1000,
      }]);
    }
  }

  // ------------------------------------------------------ the package guide
  /** The picker: the packages by group, filtered by what is typed. */
  async function guide() {
    await packages();
    $("pk-search").value = $("pk-own").value = $("pk-owninfo").textContent = "";
    render();
    $("pkgpicker").showModal();
    $("pk-search").focus();
  }
  function render() {
    const box = $("mb-pkglist"), q = $("pk-search").value.trim().toLowerCase();
    box.innerHTML = `<p class="help"></p>`;
    box.firstChild.textContent = t("ui.my.pkgs_lead");
    let shown = 0;
    for (const group of ["python", "ovos", "install"]) {
      const list = info.packages.filter((x) => x.group === group &&
        (!q || `${x.module} ${x.pip || ""} ${t(`pkg.${x.id}.about`)}`.toLowerCase().includes(q)));
      if (!list.length) continue;
      const h = document.createElement("h3");
      h.textContent = t(`ui.my.group_${group}`);
      box.append(h);
      for (const p of list) {
        const row = document.createElement("div");
        row.className = "pkg";
        row.innerHTML = `<div><code></code><p></p></div><button type="button" class="btn"></button>`;
        row.querySelector("code").textContent = p.module + (p.pip && p.group === "install" ? `  (pip: ${p.pip})` : "");
        row.querySelector("p").textContent = t(`pkg.${p.id}.about`);
        row.querySelector("button").textContent = t("ui.my.use");
        row.querySelector("button").onclick = () => { $("pkgpicker").close(); use(p); };
        box.append(row);
        shown++;
      }
    }
    if (!shown) {
      const none = document.createElement("p");
      none.className = "none";
      none.textContent = t("ui.my.pkgs_none");
      box.append(none);
    }
  }
  $("pk-search").addEventListener("input", render);

  // ---------------------------------------------- what pypi.org says a package is
  const pypi = {};   // name -> Promise<{summary, version, url} | null>
  const pipName = (s) => s.trim().split(/[\[<>=!~;\s]/)[0];
  function lookup(name) {
    const key = name.toLowerCase();
    if (!(key in pypi)) {
      pypi[key] = fetch(`https://pypi.org/pypi/${encodeURIComponent(name)}/json`)
        .then((r) => r.status === 404 ? null : r.ok ? r.json() : Promise.reject(r.status))
        .then((j) => j && { name: j.info.name, summary: j.info.summary || "", version: j.info.version, url: j.info.package_url || `https://pypi.org/project/${name}/` })
        .catch(() => { delete pypi[key]; return undefined; });   // offline: unknown, not "missing"
    }
    return pypi[key];
  }
  /** One line about a package: ours from the list, else pypi.org's summary (in English). */
  function aboutLine(box, info) {
    box.innerHTML = `<b></b> – <span></span> <a target="_blank" rel="noopener">pypi.org</a>`;
    box.querySelector("b").textContent = info.name + (info.version ? ` ${info.version}` : "");
    box.querySelector("span").textContent = info.summary || "";
    box.querySelector("a").href = info.url;
  }
  let ownTimer, ownFound;
  $("pk-own").addEventListener("input", () => {
    clearTimeout(ownTimer);
    const name = pipName($("pk-own").value), box = $("pk-owninfo");
    ownFound = undefined;
    if (!name) { box.textContent = ""; return; }
    box.textContent = t("ui.my.pkgs_looking");
    ownTimer = setTimeout(async () => {
      const info = await lookup(name);
      if (pipName($("pk-own").value) !== name) return;
      ownFound = info;
      if (info) aboutLine(box, info);
      else box.textContent = info === null ? t("ui.my.pkgs_notfound") : "";
    }, 400);
  });
  /** The packages the block uses: one card each, what it is, and ✕ to take it out.
   *  They are chosen in the picker (from the list, or one of your own). */
  async function describe() {
    const box = $("mb-pkginfo");
    const names = $("mb-packages").value.split(/[,\s]+/).filter(Boolean);
    box.innerHTML = "";
    if (!names.length) {
      box.append(Object.assign(document.createElement("p"), { className: "none", textContent: t("ui.my.pkgs_empty") }));
      return;
    }
    for (const full of names) {
      const name = pipName(full);
      const chip = document.createElement("div");
      chip.className = "pkchip";
      const p = document.createElement("p");
      const x = Object.assign(document.createElement("button"), { type: "button", textContent: "✕", title: t("ui.my.pkgs_remove") });
      x.setAttribute("aria-label", `${t("ui.my.pkgs_remove")} ${name}`);
      x.onclick = () => {
        $("mb-packages").value = $("mb-packages").value.split(/[,\s]+/).filter((n) => n && n !== full).join(", ");
        describe();
      };
      chip.append(p, x);
      box.append(chip);
      p.append(Object.assign(document.createElement("b"), { textContent: name }));
      const ours = info?.packages.find((y) => y.pip === name);
      if (ours) aboutLine(p, { name, summary: t(`pkg.${ours.id}.about`), url: `https://pypi.org/project/${name}/` });
      else {
        const found = await lookup(name);
        if (found) aboutLine(p, found);
        else if (found === null) p.append(" – " + t("ui.my.pkgs_notfound"));
      }
    }
  }

  /** A package that isn't on the list: its pip name goes into the skill's dependencies. */
  function addOwn() {
    const name = $("pk-own").value.trim();
    if (ownFound === null) { $("pk-own").focus(); return; }   // pypi.org doesn't know it
    if (!/^[A-Za-z0-9][A-Za-z0-9._-]*(\[[A-Za-z0-9,._-]+\])?([<>=!~]=?[A-Za-z0-9.*]+)?$/.test(name)) { $("pk-own").focus(); return; }
    const have = $("mb-packages").value.split(/[,\s]+/).filter(Boolean);
    if (!have.includes(name)) $("mb-packages").value = [...have, name].join(", ");
    describe();
    $("pkgpicker").close();
    editor?.focus();
  }
  $("pk-add").onclick = addOwn;
  $("pk-own").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); addOwn(); } });

  /** Put a package into the block: its imports on top, its example below. */
  function use(p) {
    let code = getCode();
    if (/^\s*skill\.speak\("Hello!"\)\s*$/.test(code)) code = "";   // the new block's placeholder goes
    const lines = code.split("\n");
    const missing = p.imports.filter((i) => !lines.some((l) => l.trim() === i));
    code = [...missing, ...(missing.length && code.trim() ? [""] : []), code.replace(/\s+$/, ""), p.example].filter((x, i, a) => x !== "" || (i > 0 && a[i - 1] !== "")).join("\n").replace(/^\n+/, "");
    setCode(code);
    const pips = [p.pip, ...(p.also || [])].filter(Boolean);   // also: what its example needs as well
    if (pips.length) {
      const have = $("mb-packages").value.split(/[,\s]+/).filter(Boolean);
      $("mb-packages").value = [...have, ...pips.filter((x) => !have.includes(x))].join(", ");
      describe();
    }
    editor?.focus();
    check();
  }

  // Emkay came up while the block was open: check it now
  if (typeof EmkayBridge !== "undefined") EmkayBridge.on("ready", () => { if ($("myblock").open) check(); });

  return { open, getCode, setCode, setParams, setVars, check, guide, describe: () => packages().then(describe) };
})();
