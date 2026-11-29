// Emkay Blocks: open a skill as blocks (emkay-voice/blocks#8).
//
// From GitHub (owner/repo, or a link) or a file (a zip, or .emkay-blocks.json):
//   - a skill made in Blocks comes back as its blocks (blocks.json), with
//     what was changed in my_blocks.py in Emkay Code;
//   - any other OpenVoiceOS skill: Emkay reads its Python (importer.py, with
//     ast) and each @intent_handler("x.intent") becomes a "when someone says"
//     with x.intent's sentences in every language, each speak_dialog a "say"
//     with the .dialog's lines, and the rest your own blocks – the class's
//     other methods too. What can't be blocks (Adapt intents, events …) is
//     named, and the locale files the Python uses come along as they are.
// Runs after app.js and myblocks.js (project, load, EB, G, t, fmt, $ …).

const Importer = (() => {
  const LANG_DIR = /^[a-z]{2,3}([-_][a-z0-9]{2,4})?$/i;
  const OVOS_PKGS = /^(ovos-workshop|ovos-utils|ovos-bus-client|ovos-core|ovos[-_]plugin[-_]manager|ovos-config|ovos-workshop\[.*\])\b/i;
  let pySource = null;

  // ------------------------------------------------------------ the files
  /** owner/repo, github.com/owner/repo(/tree/branch…) -> {owner, repo, branch?} */
  function parseRepo(s) {
    const m = String(s || "").trim().replace(/\.git$/, "")
      .match(/^(?:https?:\/\/)?(?:www\.)?(?:github\.com\/)?([\w.-]+)\/([\w.-]+)(?:\/tree\/([^?#]+))?\/?$/i);
    return m ? { owner: m[1], repo: m[2], branch: m[3] } : null;
  }

  /** The repository's text files that matter for blocks: {path: text}; its sounds and pictures (#24): {path: base64}. */
  async function fromGitHub(input, progress) {
    const r = parseRepo(input);
    if (!r) throw new Error("ui.import.not_found");
    const api = `https://api.github.com/repos/${r.owner}/${r.repo}`;
    let branch = r.branch, all = null;
    // GitHub answers 60 questions an hour without signing in; then jsDelivr's copy of the repository lists its files
    const jsdelivr = async (b) => {
      const res = await fetch(`https://data.jsdelivr.com/v1/packages/gh/${r.owner}/${r.repo}@${encodeURIComponent(b)}?structure=flat`);
      return res.ok ? (await res.json()).files.map((f) => f.name.replace(/^\//, "")) : null;
    };
    if (!branch) {
      const info = await fetch(api);
      if (info.ok) branch = (await info.json()).default_branch;
      else if (info.status === 404) throw new Error("ui.import.not_found");
      else for (const b of ["main", "master"]) if ((all = await jsdelivr(b))) { branch = b; break; }
      if (!branch) throw new Error("ui.import.rate");
    }
    if (!all) {
      const tree = await fetch(`${api}/git/trees/${encodeURIComponent(branch)}?recursive=1`);
      if (tree.ok) all = (await tree.json()).tree.filter((x) => x.type === "blob").map((x) => x.path);
      else if (tree.status !== 404) all = await jsdelivr(branch);
      if (!all) throw new Error(tree.status === 404 ? "ui.import.not_found" : "ui.import.rate");
    }
    const paths = all.filter(wanted), mediaPaths = all.filter(wantedMedia);
    const files = {}, media = {}, tooBig = [];
    let done = 0, total = 0;
    const n = paths.length + mediaPaths.length;
    progress(fmt("ui.import.fetching", { n }));
    const raw = (p) => fetch(`https://raw.githubusercontent.com/${r.owner}/${r.repo}/${encodeURIComponent(branch)}/${p.split("/").map(encodeURIComponent).join("/")}`);
    for (let i = 0; i < paths.length; i += 12) {
      await Promise.all(paths.slice(i, i + 12).map(async (p) => {
        const res = await raw(p);
        if (res.ok) files[p] = await res.text();
        progress(fmt("ui.import.fetching", { n: n - ++done }));
      }));
    }
    for (let i = 0; i < mediaPaths.length; i += 12) {
      await Promise.all(mediaPaths.slice(i, i + 12).map(async (p) => {
        const res = await raw(p);
        if (res.ok) {
          const bytes = new Uint8Array(await res.arrayBuffer());
          if (bytes.length > MEDIA_MAX || total + bytes.length > MEDIA_TOTAL) tooBig.push(p);
          else { media[p] = toBase64(bytes); total += bytes.length; }
        }
        progress(fmt("ui.import.fetching", { n: n - ++done }));
      }));
    }
    return { files, name: r.repo, owner: r.owner, media: { media, tooBig } };
  }

  /** A sound or a picture the skill has of its own (#24): it comes along as one of the skill's own. */
  const MEDIA_EXT = /\.(mp3|wav|ogg|flac|png|jpe?g|gif|webp|svg)$/i;
  const MEDIA_TOTAL = 8 * 1024 * 1024;   // all of them: a skill made in Blocks carries them in itself
  function wantedMedia(p) {
    return !/(^|\/)(tests?|docs?|\.github|node_modules|build|dist)\//i.test(p) && MEDIA_EXT.test(p);
  }
  function toBase64(bytes) {
    let bin = "";
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  }

  /** A file the blocks need: the Python, the sentences and answers in our languages, the project files. */
  function wanted(p) {
    if (/(^|\/)(tests?|docs?|\.github|node_modules|build|dist)\//i.test(p)) return false;
    if (/(^|\/)(blocks\.json|pyproject\.toml|setup\.py|requirements\.txt|settingsmeta\.json)$/.test(p)) return true;
    if (p.endsWith(".py")) return true;
    if (/(^|\/)media\/[^/]+\.b64$/.test(p)) return true;   // your own pictures and sounds (#2, #3)
    const parts = p.split("/");
    const lang = parts.slice(0, -1).find((s) => LANG_DIR.test(s));
    if (lang) return !!matchLang(lang) && /\.(intent|dialog|voc|entity|rx|value|word|list|json|txt|csv|tsv|ya?ml|xml)$/i.test(p);
    return isData(p);   // the skill's own data next to its Python (data/countries.json …)
  }
  /** A file of data the skill reads itself: it comes along as it is, where it was. */
  const DATA_TOTAL = 4 * 1024 * 1024;
  function isData(p) {
    return /\.(json|txt|csv|tsv|ya?ml|xml)$/i.test(p) &&
      !/(^|\/)(package(-lock)?\.json|tsconfig\.json|[^/]*requirements[^/]*\.txt|skill\.json|blocks\.json|settingsmeta\.json|controlpanel\.json|\.[^/]*)$/i.test(p);
  }

  // ------------------------------------------------------------ helpers
  /** Locale files by kind and name: {intent: {name: {lang: [lines]}}, dialog: …, files: [{path, lang, name, ext, text}]} */
  function locale(files) {
    const out = { intent: {}, dialog: {}, files: [] };
    for (const [path, text] of Object.entries(files)) {
      const parts = path.split("/");
      const langDir = parts.slice(0, -1).reverse().find((s) => LANG_DIR.test(s));
      const page = langDir && matchLang(langDir);
      if (!page) continue;
      const lang = skillTag(page);
      const file = parts[parts.length - 1];
      const m = file.match(/^(.*)\.([a-z]+)$/i);
      if (!m) continue;
      const [, name, ext] = m;
      out.files.push({ path, lang, name, ext, file, text, sub: parts.slice(parts.lastIndexOf(langDir) + 1, -1).join("/") });
      if (ext === "intent" || ext === "dialog") {
        const lines = text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith("#"));
        ((out[ext][name] ||= {})[lang] ||= []).push(...lines);
      }
    }
    return out;
  }

  /** The skill's package: pyproject's opm.skill entry point, else the __init__.py with a …Skill class. */
  function findSkill(files) {
    const pp = files["pyproject.toml"] || "";
    const ep = pp.match(/\[project\.entry-points\.["']?opm\.skill["']?\]\s*\n\s*["']?[^"'=\s]+["']?\s*=\s*["']([^"':]+)/);
    const cands = Object.keys(files).filter((p) => p.endsWith("__init__.py") && /class\s+\w+\s*\([^)]*Skill\b/.test(files[p]));
    if (ep) {
      const want = ep[1].replace(/\./g, "/") + "/__init__.py";
      const hit = cands.find((p) => p === want || p.endsWith("/" + want));
      if (hit) return hit;
    }
    return cands.sort((a, b) => a.split("/").length - b.split("/").length)[0] || null;
  }

  function requirements(files) {
    const out = [];
    const deps = (files["pyproject.toml"] || "").match(/^dependencies\s*=\s*\[([\s\S]*?)\]/m);
    if (deps) out.push(...[...deps[1].matchAll(/["']([^"']+)["']/g)].map((m) => m[1]));
    for (const l of (files["requirements.txt"] || "").split(/\r?\n/)) if (l.trim() && !/^[#-]/.test(l.trim())) out.push(l.trim());
    return [...new Set(out)].filter((r) => !OVOS_PKGS.test(r));
  }

  const blockId = (s, taken) => {
    let id = EB.pyName(s);
    while (taken.has(id)) id += "_2";
    taken.add(id);
    return id;
  };

  // ------------------------------------------- a skill made in Blocks: back
  /** my_blocks.py's functions: {name: body (dedented)} */
  function myBlocksPy(text) {
    const out = {};
    const re = /^def\s+([A-Za-z_]\w*)\s*\(([^)]*)\)\s*:[^\n]*\n((?:(?:[ \t]+[^\n]*|)\n?)*)/gm;
    for (const m of text.matchAll(re)) {
      const body = m[3].replace(/\n+$/, "").split("\n");
      out[m[1]] = body.map((l) => l.replace(/^ {4}/, "")).join("\n").trim() ? body.map((l) => l.replace(/^ {4}/, "")).join("\n") : "";
    }
    return out;
  }

  /**
   * locale/<lang>/skill.json and README.md into About the skill – those that
   * differ from what the blocks make (made(lang), madeReadme). True if any did.
   */
  function takeAbout(files, pkgDir, langs, made = () => null, madeReadme = "") {
    let took = false;
    const loc = locale(Object.fromEntries(Object.entries(files).filter(([path]) => path.startsWith(pkgDir) || !pkgDir)));
    for (const f of loc.files) {
      if (f.file !== "skill.json" || !langs.includes(f.lang) || f.text.trim() === String(made(f.lang) || "").trim()) continue;
      try {
        const j = JSON.parse(f.text);
        project.about ||= {};
        project.about[f.lang] = { name: String(j.name || ""), description: String(j.description || ""),
                                  examples: (Array.isArray(j.examples) ? j.examples : []).join("\n") };
        took = true;
      } catch {}
    }
    const readme = files["README.md"];
    if (readme && readme.trim() !== String(madeReadme || "").trim() && readme.trim() !== String(project.readme || "").trim()) {
      project.readme = readme;
      took = true;
    }
    return took;
  }

  function roundTrip(files, p) {
    const report = { roundTrip: true, updated: 0, initChanged: false };
    const pkgDir = (findSkill(files) || "").replace(/__init__\.py$/, "");
    const mine = files[`${pkgDir}my_blocks.py`];
    if (mine && Array.isArray(p.myBlocks)) {
      const fns = myBlocksPy(mine);
      for (const b of p.myBlocks) {
        let code = fns[EB.pyName(b.name)];
        if (code === undefined) continue;
        // the docstring is the block's description (core.js myBlockPython)
        const doc = code.match(/^"""([^\n]*?)"""\n?/);
        const description = doc ? doc[1].replace(/\\\\/g, "\\") : "";
        if (doc) code = code.slice(doc[0].length);
        if (code.trim() !== String(b.code || "").trim() || description !== (b.description || "")) {
          b.code = code; b.description = description; report.updated++;
        }
      }
    }
    // your own pictures and sounds: blocks.json names them, media/<name>.b64 holds them
    for (const m of Array.isArray(p.media) ? p.media : []) {
      const b64 = files[`${pkgDir}media/${m.name}.b64`];
      if (!m.data && b64) m.data = b64.replace(/\s+/g, "");
    }
    load(p);
    update(false);
    // About the skill, as changed in Emkay Code: skill.json and README.md that aren't what the blocks make
    if (takeAbout(files, pkgDir, project.langs, (lang) => current.package[`locale/${lang}/skill.json`], current.readme)) update(false);
    const init = files[`${pkgDir}__init__.py`];
    if (init && current.package["__init__.py"] && init.trim() !== current.package["__init__.py"].trim()) report.initChanged = true;
    return report;
  }

  // ------------------------------------------------ any other skill: read it
  async function readPython(src) {
    if (!pySource) pySource = await (await fetch(vurl("importer.py"))).text();
    if (!EmkayBridge.started) startEmkay();
    if (!EmkayBridge.ready) await new Promise((res) => EmkayBridge.on("ready", res));
    const reserved = G.reserved();
    const r = await EmkayBridge.python(`
import json as _json
_ns = {"__name__": "emkay_importer"}
exec(${JSON.stringify(pySource)}, _ns)
_json.dumps(_ns["analyze"](${JSON.stringify(src)}, ${JSON.stringify(reserved)}), ensure_ascii=False)`);
    return JSON.parse(r);
  }

  /** A say block for a dialog: "say" for one line, "say one of" for more. */
  function sayBlock(lines, langs, data, ws) {
    const n = Math.max(1, ...langs.map((l) => (lines[l] || []).length));
    const line = (i) => JSON.stringify(Object.fromEntries(langs.map((l) => [l, (lines[l] || [])[i] ?? (lines[l] || [])[0] ?? ""])));
    if (n === 1) return { type: "emkay_say", data: line(0) };
    let chain = null;
    for (let i = n - 1; i >= 0; i--) chain = { type: "emkay_sentence", data: line(i), ...(chain ? { next: { block: chain } } : {}) };
    return { type: "emkay_say_one_of", inputs: { VARIANTS: { block: chain } } };
  }

  /** The Define blocks of own blocks whose Python became blocks (importer.py spec_of, #34). */
  function defineBlocks(specs, myBlocks, blocks) {
    const byFn = new Map(myBlocks.map((b) => [EB.pyName(b.name), b]));
    let count = 0;
    const py = (code) => {
      count++;
      const lines = String(code).split("\n");
      if (lines.length === 1) return { type: "emkay_python", fields: { CODE: code } };
      const shown = `${lines[0]} …`;
      return { type: "emkay_python", fields: { CODE: shown }, data: JSON.stringify({ code, shown }) };
    };
    const val = (v) => {
      count++;
      if (!v) return { type: "logic_null" };
      switch (v.t) {
        case "text": return { type: "text", fields: { TEXT: v.v } };
        case "num": return { type: "math_number", fields: { NUM: v.v } };
        case "bool": return { type: "logic_boolean", fields: { BOOL: v.v ? "TRUE" : "FALSE" } };
        case "none": return { type: "logic_null" };
        case "local": return { type: "emkay_local", fields: { NAME: v.name } };
        case "input": return { type: "emkay_input", fields: { NAME: v.name } };
        case "cmp": return { type: "logic_compare", fields: { OP: v.op }, inputs: { A: { block: val(v.a) }, B: { block: val(v.b) } } };
        case "and": case "or":
          return { type: "logic_operation", fields: { OP: v.t.toUpperCase() }, inputs: { A: { block: cond(v.a) }, B: { block: cond(v.b) } } };
        case "not": return { type: "logic_negate", inputs: { BOOL: { block: cond(v.a) } } };
        case "setting": return { type: "emkay_setting_value", fields: { KEY: v.key } };   // #38
        case "callv": {
          const own = byFn.get(v.fname);
          if (own && own.kind === "value" && v.args.length <= own.inputs.length) return call(own, v.args);
          return { type: "emkay_python_value", fields: { CODE: v.code } };
        }
        default: return { type: "emkay_python_value", fields: { CODE: v.code || "None" } };
      }
    };
    // where Blockly wants true/false (if, while, and/or, not): a text or a number stays the Python it was (#38)
    const cond = (v) => (v && (v.t === "text" || v.t === "num")
      ? (count++, { type: "emkay_python_value", fields: { CODE: v.t === "text" ? JSON.stringify(v.v) : String(v.v) } }) : val(v));
    const call = (own, args) => ({ type: `emkay_my_${own.id}`,
      ...(args.length ? { inputs: Object.fromEntries(args.map((a, i) => [`IN_${i}`, { block: val(a) }])) } : {}) });
    const chain = (list) => {
      let out = null;
      for (let i = list.length - 1; i >= 0; i--) {
        const b = stmt(list[i]);
        if (out) {
          if (b.type === "emkay_give_back") { out = null; }   // nothing comes after giving back
          else b.next = { block: out };
        }
        out = b;
      }
      return out;
    };
    const into = (name, list) => { const c = chain(list || []); return c ? { [name]: { block: c } } : {}; };
    const stmt = (st) => {
      count++;
      switch (st.t) {
        case "if": {
          const inputs = {};
          st.arms.forEach(([test, body], i) => { inputs[`IF${i}`] = { block: cond(test) }; Object.assign(inputs, into(`DO${i}`, body)); });
          if (st.else) Object.assign(inputs, into("ELSE", st.else));
          return { type: "controls_if", extraState: { ...(st.arms.length > 1 ? { elseIfCount: st.arms.length - 1 } : {}), ...(st.else ? { hasElse: true } : {}) }, inputs };
        }
        case "for": return { type: "emkay_for_each", fields: { NAME: st.var }, inputs: { LIST: { block: val(st.iter) }, ...into("DO", st.body) } };
        case "while": return { type: "controls_whileUntil", fields: { MODE: "WHILE" }, inputs: { BOOL: { block: cond(st.test) }, ...into("DO", st.body) } };
        case "set": return { type: "emkay_local_set", fields: { NAME: st.var }, inputs: { VALUE: { block: val(st.value) } } };
        case "block": return { type: st.type, ...(st.fields ? { fields: st.fields } : {}),   // Show's own blocks (#44)
          ...(st.inputs ? { inputs: Object.fromEntries(Object.entries(st.inputs).map(([k, v]) => [k, { block: val(v) }])) } : {}) };
        case "log": return { type: "emkay_log", fields: { LEVEL: st.level }, inputs: { TEXT: { block: val(st.value) } } };   // #38
        case "return": return { type: "emkay_give_back", ...(st.value ? { inputs: { VALUE: { block: val(st.value) } } } : {}) };
        case "call": {
          const own = byFn.get(st.fname);
          if (own && own.kind === "do" && st.args.length <= own.inputs.length) return call(own, st.args);
          return py(st.code);
        }
        default: return py(st.code);
      }
    };
    let y = 30;
    for (const [own, spec] of specs) {
      count = 0;
      const body = chain(spec);
      const label = own.name + own.inputs.map((i) => ` (${i.name})`).join("");
      blocks.push({ type: "emkay_define", x: 900, y, data: JSON.stringify({ id: own.id }), fields: { NAME: label },
                    ...(body ? { inputs: { DO: { block: body } } } : {}) });
      own.blocks = true;
      y += 70 + 32 * count;
    }
  }

  async function analyzeSkill(files, repoName, progress, extra = {}) {
    const initPath = findSkill(files);
    if (!initPath) throw new Error("ui.import.no_skill");
    const pkgDir = initPath.replace(/__init__\.py$/, "");
    const loc = locale(Object.fromEntries(Object.entries(files).filter(([p]) => p.startsWith(pkgDir) || !pkgDir)));
    progress(t("ui.import.reading"));
    const a = await readPython(files[initPath]);
    if (!a.ok) throw new Error("ui.import.no_skill");

    // Adapt intents (keywords, #30): their words become sentences – each line of the keywords the
    // handler doesn't read, in the order the intent needs them, then {slot} for each one it reads
    // ("tell me about {country}"); one_of(…) one at a time; just one keyword: its lines
    const adaptNotes = [];
    for (const h of a.handlers.filter((h) => h.adapt)) {
      const reads = new Set(h.steps.flatMap((st) => [...(st.slots || []), ...Object.values(st.data || {}).map((v) => v.slot).filter(Boolean)])
        .map((x) => x.toLowerCase()));
      const vocLines = (name) => {
        const by = {};
        for (const f of loc.files) if (f.ext === "voc" && f.name.toLowerCase() === name.toLowerCase())
          (by[f.lang] ||= []).push(...f.text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith("#"))
            .flatMap((l) => l.split("|").map((x) => x.trim()).filter(Boolean)));
        return by;
      };
      const groups = (h.adapt.one_of.length ? h.adapt.one_of : [[]]).map((one) => [...h.adapt.require, ...one]);
      const per = {};
      for (const need of groups) {
        const phrases = need.filter((v) => !reads.has(v.toLowerCase())), slots = need.filter((v) => reads.has(v.toLowerCase()));
        const langsHere = new Set(need.flatMap((v) => Object.keys(vocLines(v))));
        for (const l of langsHere) {
          let lines = [""];
          for (const v of phrases) {
            const vs = vocLines(v)[l] || [];
            lines = lines.flatMap((x) => vs.map((w) => `${x} ${w}`)).slice(0, 60);
          }
          const tail = slots.map((v) => `{${v.toLowerCase()}}`).join(" ");
          const sentences = phrases.length ? lines.map((x) => `${x} ${tail}`.trim())
            : slots.length === 1 ? (vocLines(slots[0])[l] || []) : [tail];
          (per[l] ||= []).push(...sentences.map((x) => x.replace(/\s+/g, " ")));
        }
      }
      loc.intent[h.intent] = Object.fromEntries(Object.entries(per).map(([l, v]) => [l, [...new Set(v)]]));
      adaptNotes.push({ name: h.adapt.name, optional: h.adapt.optionally });
    }

    // the languages: those the intents have, and Blocks speaks
    const langs = [...new Set(a.handlers.flatMap((h) => Object.keys(loc.intent[h.intent] || {})))];
    if (!langs.length) langs.push(skillTag(pageLang));
    langs.sort((x, y) => (sameLang(x, "en-US") ? -1 : sameLang(y, "en-US") ? 1 : 0));

    const taken = new Set(), myBlocks = [], variables = new Map();
    const pkgs = requirements(files);
    const varId = (name) => {
      if (!variables.has(name)) variables.set(name, `v_${EB.pyName(name)}`);
      return variables.get(name);
    };
    // the class's other methods and the module's functions: own blocks, called from the Python
    const specs = [];   // [own block, its Python as blocks] (#34)
    for (const h of a.helpers) {
      myBlocks.push({ id: blockId(h.fname, taken), name: h.words, kind: h.value ? "value" : "do", description: h.doc || "",
                      inputs: h.inputs.map((n) => ({ name: n, type: "text", ...(n in (h.defaults || {}) ? { default: h.defaults[n] } : {}) })),
                      code: h.code, packages: [] });
      if (h.blocks) specs.push([myBlocks[myBlocks.length - 1], h.blocks]);
    }
    // its own sounds and pictures (#24): the skill's media (Play and Show), and – when its Python looks
    // next to itself for them – "skill folder", where they are as they were
    const media = [], folderFiles = {};
    for (const [p, data] of Object.entries(extra.media || {})) {
      if (pkgDir && !p.startsWith(pkgDir)) continue;
      const rel = p.slice(pkgDir.length);
      const clean = (x) => x.toLowerCase().replace(/[^a-z0-9._-]+/g, "_").replace(/^[._]+/, "");
      let name = clean(rel.split("/").pop()) || "media";
      if (media.some((m) => m.name === name)) name = clean(rel.replace(/\//g, "_"));
      media.push({ name, data });
      folderFiles[rel] = name;
    }
    const tooBig = (extra.tooBig || []).filter((p) => !pkgDir || p.startsWith(pkgDir)).map((p) => p.slice(pkgDir.length));
    if (a.uses_folder) {
      // the skill's folder: its files as they were next to its Python – data as it is, and its sounds and
      // pictures put back from media/ the first time; where the skill's own folder can't be written to
      // (an install that's read-only), a copy of it under the skill's own files
      myBlocks.push({ id: blockId("skill folder", taken), name: "skill folder", kind: "value", inputs: [], packages: [],
        description: "The skill's own folder, with its files as they were next to its Python – its sounds and pictures put back from media/ the first time.",
        code: [
          "import base64",
          "import shutil",
          "from pathlib import Path",
          `files = ${JSON.stringify(folderFiles)}`,
          "here = Path(__file__).parent",
          'media = here / "media"',
          "",
          "def put_back(folder):",
          "    for path, name in files.items():",
          "        target = folder / path",
          "        if not target.exists():",
          "            target.parent.mkdir(parents=True, exist_ok=True)",
          '            target.write_bytes(base64.b64decode("".join((media / f"{name}.b64").read_text().split())))',
          "",
          "try:",
          "    put_back(here)",
          "except OSError:",
          '    copy = Path(skill.file_system.path) / "files"',
          "    if not copy.exists():",
          "        shutil.copytree(here, copy)",
          "    put_back(copy)",
          "    here = copy",
          "return str(here)",
        ].join("\n") });
    }
    const blocks = [];
    let y = 30;
    const sayUsed = new Set();
    /** A handler's (or a starter's) steps as a chain of blocks: say, say one of, and own blocks with the rest. */
    const stepsChain = (h) => {
      const steps = [];
      let k = 0;
      for (const s of h.steps) {
        if (s.say) {
          sayUsed.add(s.say);
          const lines = loc.dialog[s.say];
          if (lines) steps.push(sayBlock(lines, langs, s.data));
          else steps.push({ type: "emkay_say", data: JSON.stringify(Object.fromEntries(langs.map((l) => [l, s.say]))) });
          for (const [key, v] of Object.entries(s.data || {})) if (v.var) varId(key);
        } else if (s.text) {
          steps.push({ type: "emkay_say", data: JSON.stringify(Object.fromEntries(langs.map((l) => [l, s.text]))) });
        } else if (s.code) {
          const id = blockId(`${h.words}${k ? ` ${k + 1}` : ""}`, taken);
          k++;
          // its function in my_blocks.py has a name of its own: a helper may be called the same (fart() and handle_fart)
          let name = `${h.words}${k > 1 ? ` ${k}` : ""}`;
          while (myBlocks.some((b) => EB.pyName(b.name) === EB.pyName(name))) name += " 2";
          // the handler's variables: skill.<name> – the blocks' own when the blocks have one
          myBlocks.push({ id, name, kind: "do",
                          inputs: s.slots.map((slot) => ({ name: slot, type: "text" })), code: s.code, packages: [] });
          if (s.blocks) specs.push([myBlocks[myBlocks.length - 1], s.blocks]);
          // what was said for {slot} (an Adapt intent's keyword is its sentences' {slot}, lower case – #30)
          const inputs = Object.fromEntries(s.slots.map((slot, i) => [`IN_${i}`, { block: { type: "emkay_heard", fields: { NAME: h.adapt ? slot.toLowerCase() : slot } } }]));
          steps.push({ type: `emkay_my_${id}`, ...(s.slots.length ? { inputs } : {}) });
        }
      }
      let chain = null;
      for (let i = steps.length - 1; i >= 0; i--) chain = { ...steps[i], ...(chain ? { next: { block: chain } } : {}) };
      return { chain, n: steps.length };
    };
    for (const h of a.handlers) {
      const intent = loc.intent[h.intent] || {};
      const n = Math.max(1, ...langs.map((l) => (intent[l] || []).length));
      let sentences = null;
      for (let i = n - 1; i >= 0; i--) {
        const data = JSON.stringify(Object.fromEntries(langs.map((l) => [l, (intent[l] || [])[i] ?? ""])));
        sentences = { type: "emkay_sentence", data, ...(sentences ? { next: { block: sentences } } : {}) };
      }
      const { chain, n: steps } = stepsChain(h);
      blocks.push({ type: "emkay_when_said", x: 30, y, inputs: { SENTENCES: { block: sentences }, ...(chain ? { DO: { block: chain } } : {}) } });
      y += 90 + 34 * (n + steps);
    }
    // what OpenVoiceOS runs (#23): initialize() → when Emkay starts, stop() → when someone says stop
    // (can_stop() its "if", an own block), shutdown() → when the skill closes
    const canStop = myBlocks.find((b, i) => a.helpers[i]?.can_stop);
    const STARTER_BLOCK = { start: "emkay_on_start", stop: "emkay_on_stop", close: "emkay_on_close" };
    for (const s of a.starters || []) {
      const { chain, n } = stepsChain(s);
      const inputs = { ...(chain ? { DO: { block: chain } } : {}) };
      if (s.starter === "stop" && canStop) inputs.IF = { block: { type: `emkay_my_${canStop.id}` } };
      blocks.push({ type: STARTER_BLOCK[s.starter], x: 30, y, inputs });
      y += 90 + 34 * n;
    }
    // what it listens for on the bus (#32): self.add_event("topic", self.handler) in initialize() –
    // "when the message comes on the bus" with the handler's own block
    // – or "when Emkay …" for OpenVoiceOS' own messages: the wake word, listening, talking … (#38)
    const emkayEvent = Object.fromEntries(Object.entries(EB.WHEN_EMKAY || {}).map(([k, topic]) => [topic, k]));
    for (const ev of a.bus || []) {
      const mine = myBlocks.find((b) => EB.pyName(b.name) === ev.fname);
      if (!mine) continue;
      const DO = { DO: { block: { type: `emkay_my_${mine.id}` } } };
      if (emkayEvent[ev.topic]) blocks.push({ type: "emkay_when_emkay", x: 30, y, fields: { EVENT: emkayEvent[ev.topic] }, inputs: DO });
      else blocks.push({ type: "emkay_on_message", x: 30, y, fields: { TYPE: ev.topic }, inputs: DO });
      y += 110;
    }
    // self.settings_change_callback = self.handler (#38): "when a setting is changed" with the handler's own block
    for (const fname of a.settings_changed || []) {
      const mine = myBlocks.find((b) => EB.pyName(b.name) === fname);
      if (!mine) continue;
      blocks.push({ type: "emkay_when_setting_changed", x: 30, y, inputs: { DO: { block: { type: `emkay_my_${mine.id}` } } } });
      y += 110;
    }
    // the other kinds (#1): answers in a .list ("question | answer"), hints in one
    // ("word, word | sentence"), stations in the Python – as the blocks for them
    const kinds = { asked: 0, nobody: 0, play: 0 };
    const listFiles = (pipe) => {
      const by = {};
      for (const f of loc.files) {
        if (f.ext !== "list") continue;
        const rows = f.text.split(/\r?\n/).filter((l) => l.includes("|") && !l.trim().startsWith("#"))
          .map((l) => l.split("|").map((x) => x.trim()));
        if (rows.length && rows.every((r) => r.length === 2 && r[0] && r[1])) (by[f.name] ||= {})[f.lang] = rows;
      }
      const name = Object.keys(by)[0];
      return name ? by[name] : null;
    };
    const kindLangs = (perLang) => {
      for (const l of Object.keys(perLang)) if (!langs.includes(l)) langs.push(l);
      if (!a.handlers.length) langs.splice(0, langs.length, ...Object.keys(perLang).sort((x, y) => (sameLang(x, "en-US") ? -1 : sameLang(y, "en-US") ? 1 : x < y ? -1 : 1)));
    };
    const per = (rows, i, j) => JSON.stringify(Object.fromEntries(langs.map((l) => [l, rows[l]?.[i]?.[j] ?? ""])));
    const sentenceChain = (texts) => {
      let ch = null;
      for (let i = texts.length - 1; i >= 0; i--) ch = { type: "emkay_sentence", data: texts[i], ...(ch ? { next: { block: ch } } : {}) };
      return ch;
    };
    if (a.kinds.includes("asked")) {
      const rows = listFiles();
      if (rows) {
        kindLangs(rows);
        const n = Math.max(...Object.values(rows).map((r) => r.length));
        for (let i = 0; i < n; i++, kinds.asked++) {
          const answer = per(rows, i, 1);
          blocks.push({ type: "emkay_when_asked", x: 30, y, data: answer, fields: { TEXT: JSON.parse(answer)[langs[0]] },
                        inputs: { SENTENCES: { block: sentenceChain([per(rows, i, 0)]) } } });
          y += 140;
        }
      }
    }
    // answers it works out itself (@common_query, #29): its own block in "when someone asks something",
    // given what was asked and the language
    const answers = a.kinds.includes("asked") && !kinds.asked ? myBlocks.find((b, i) => a.helpers[i]?.answers) : null;
    if (answers) {
      const h = a.helpers[myBlocks.indexOf(answers)];
      const inputs = Object.fromEntries(h.inputs.map((n, i) => [`IN_${i}`,
        { block: { type: /^(lang|language|locale)$/i.test(n) ? "emkay_asked_lang" : "emkay_asked" } }]));
      blocks.push({ type: "emkay_when_asked_any", x: 30, y, inputs: { ANSWER: { block: { type: `emkay_my_${answers.id}`, inputs } } } });
      y += 120;
      kinds.askedAny = 1;   // its own Python, in an own block – not "made over" from a list
    }
    // what it finds to play itself (@ocp_search, @ocp_featured_media) and its own fallback (@fallback_handler, #36):
    // its own blocks in "when someone wants something played", "what to show in the media player" and
    // "when nobody understood – try"
    const ownOf = (flag) => myBlocks.filter((b, i) => a.helpers[i]?.[flag]);
    const helperOf = (b) => a.helpers[myBlocks.indexOf(b)];
    const plugged = (b, map) => {
      const h = helperOf(b);
      const inputs = Object.fromEntries(h.inputs.map((n, i) => [`IN_${i}`, { block: { type: map(n) } }]));
      return { type: `emkay_my_${b.id}`, ...(h.inputs.length ? { inputs } : {}) };
    };
    if (!kinds.play) {
      for (const b of ownOf("plays")) {
        blocks.push({ type: "emkay_when_play", x: 30, y, inputs: { FOUND: { block: plugged(b, (n) => (/type|kind/i.test(n) ? "emkay_play_kind" : "emkay_play_asked")) } } });
        y += 120;
        kinds.playAny = 1;
      }
      for (const b of ownOf("featured")) {
        blocks.push({ type: "emkay_featured", x: 30, y, inputs: { FOUND: { block: plugged(b, () => "emkay_play_asked") } } });
        y += 90;
        kinds.playAny = 1;
      }
    }
    if (!listFiles()) {
      for (const b of ownOf("nobody")) {
        blocks.push({ type: "emkay_when_not_understood_any", x: 30, y, inputs: { TRY: { block: plugged(b, () => "emkay_said") } } });
        y += 100;
        kinds.nobodyAny = 1;
      }
    }
    // converse() (#42): "when we're talking and they say something", with the sentence that was said
    // – one that gives whether it was ours is the "if"; one that only does something is what happens,
    // with can_converse() as its "if"
    const canConverse = ownOf("can_converse")[0];
    for (const b of ownOf("converse")) {
      const inputs = b.kind === "value" ? { IF: { block: plugged(b, () => "emkay_said") } }
        : { DO: { block: plugged(b, () => "emkay_said") }, ...(canConverse ? { IF: { block: plugged(canConverse, () => "emkay_said") } } : {}) };
      blocks.push({ type: "emkay_when_talking", x: 30, y, inputs });
      y += 100;
      kinds.converseAny = 1;
    }
    if (a.kinds.includes("nobody")) {
      const rows = listFiles();
      if (rows) {
        kindLangs(rows);
        // "Did you mean: {sentence}?" – the .dialog with a {placeholder} says the sentence
        const say = Object.values(loc.dialog).find((d) => Object.values(d).some((ls) => ls.some((s) => /\{\s*\w+\s*\}/.test(s))));
        const n = Math.max(...Object.values(rows).map((r) => r.length));
        for (let i = 0; i < n; i++, kinds.nobody++) {
          const words = Object.fromEntries(langs.map((l) => [l, (rows[l]?.[i]?.[0] || "").split(",").map((w) => w.trim()).filter(Boolean)]));
          const m = Math.max(1, ...Object.values(words).map((w) => w.length));
          const texts = [];
          for (let j = 0; j < m; j++) texts.push(JSON.stringify(Object.fromEntries(langs.map((l) => [l, words[l][j] || ""]))));
          const line = Object.fromEntries(langs.map((l) => {
            const s = rows[l]?.[i]?.[1] || "";
            const tpl = say?.[l]?.[0];
            return [l, tpl ? tpl.replace(/\{\s*\w+\s*\}/, s) : s];
          }));
          blocks.push({ type: "emkay_when_not_understood", x: 30, y, inputs: {
            SENTENCES: { block: sentenceChain(texts) },
            DO: { block: { type: "emkay_say", data: JSON.stringify(line), fields: { TEXT: line[langs[0]] } } } } });
          y += 120 + 34 * m;
        }
      }
    }
    for (const s of a.stations || []) {
      blocks.push({ type: "emkay_station", x: 30, y, fields: { NAME: s.name, WORDS: s.words.join(", "), URL: s.url, IMAGE: s.image } });
      y += 150;
      kinds.play++;
    }
    // its settings (#6): settingsmeta.json's text, number and yes/no fields as Setting blocks,
    // their labels in each language from controlpanel.json; anything else stays the file it is
    const settingsFile = Object.keys(files).find((p) => p.startsWith(pkgDir) && p.endsWith("settingsmeta.json"));
    let settingsAsBlocks = false;
    if (settingsFile) {
      let fields = [];
      try { fields = JSON.parse(files[settingsFile]).skillMetadata.sections.flatMap((s) => s.fields || []).filter((f) => f.name); } catch { fields = []; }
      if (fields.length && fields.every((f) => ["text", "number", "checkbox"].includes(f.type))) {
        const panel = {};
        for (const f of loc.files) if (f.file === "controlpanel.json") { try { panel[f.lang] = JSON.parse(f.text); } catch {} }
        for (const f of fields) {
          const labels = Object.fromEntries(langs.map((l) => [l, panel[l]?.[`settings.${f.name}`] || (sameLang(l, "en-US") || !Object.keys(panel).length ? f.label || "" : "")]));
          const value = f.type === "checkbox" ? (String(f.value).toLowerCase() === "true" ? "yes" : "no") : String(f.value ?? "");
          blocks.push({ type: "emkay_setting", x: 30, y, data: JSON.stringify(labels),
                        fields: { KEY: f.name, KIND: f.type, DEFAULT: value, TEXT: labels[langs[0]] || f.label || "" } });
          y += 110;
        }
        settingsAsBlocks = true;
        kinds.settings = fields.length;
      }
    }

    // made into blocks, a skill of only these kinds needs none of its Python
    const madeOver = !a.handlers.length && !(a.starters || []).length && !kinds.askedAny && !kinds.playAny && !kinds.nobodyAny && !kinds.converseAny && (kinds.asked || kinds.nobody || kinds.play);
    if (madeOver) myBlocks.length = 0;
    if (myBlocks.length && pkgs.length) myBlocks[0].packages = pkgs;

    // the locale files the Python uses, as they are (the blocks make the rest)
    const extraFiles = {};
    // every dialog the blocks don't say themselves: Python may name one in a variable ("about_country" from a function)
    const allDialogs = [...new Set([...a.dialogs, ...Object.keys(loc.dialog)])];
    const inCode = (d) => [...a.handlers, ...(a.starters || [])].some((h) => h.steps.some((s) => s.code && s.code.includes(d))) ||
      a.helpers.some((h) => h.code.includes(d));
    const used = new Set([...allDialogs.filter((d) => !sayUsed.has(d) || inCode(d)), ...a.vocs]);
    for (const f of madeOver ? [] : loc.files) {
      // also its data per language (country_names.json …), which the Python reads itself
      const data = /^(json|txt|csv|tsv|ya?ml|xml)$/i.test(f.ext) && !/^(skill|controlpanel)\.json$/i.test(f.file);
      if ((used.has(f.name) || data) && f.ext !== "intent") extraFiles[`locale/${f.lang}/${f.sub ? f.sub + "/" : ""}${f.file}`] = f.text;
    }
    // the skill's own other modules (wikisource.py next to __init__.py, #32): my_blocks.py imports them as it did
    for (const [p, text] of madeOver ? [] : Object.entries(files)) {
      const rel = p.slice(pkgDir.length);
      if ((pkgDir && !p.startsWith(pkgDir)) || !rel.endsWith(".py") || p === initPath || !pkgDir && rel.includes("/") ||
          /(^|\/)(setup|version|my_blocks|conftest)\.py$/.test(rel) || /(^|\/)(tests?|tools|docs?)\//.test(rel)) continue;
      extraFiles[rel] = text;
    }
    // the skill's own data next to its Python (data/countries.json …): where it was, so the Python finds it
    let dataBytes = 0;
    for (const [p, text] of madeOver ? [] : Object.entries(files)) {
      if ((pkgDir && !p.startsWith(pkgDir)) || !isData(p) || /(^|\/)locale\//.test(p.slice(pkgDir.length))) continue;
      if ((dataBytes += text.length) > DATA_TOTAL) { tooBig.push(p.slice(pkgDir.length)); continue; }
      extraFiles[p.slice(pkgDir.length)] = text;
    }
    if (settingsFile && !settingsAsBlocks) extraFiles["settingsmeta.json"] = files[settingsFile];

    // own blocks made of blocks (#34): each one's Define, to the right of the starters, with its Python as
    // blocks – if/else, loops, its own values, calls of the other own blocks – and Python where it isn't
    if (!madeOver) defineBlocks(specs, myBlocks, blocks);

    const title = (() => {
      const sj = loc.files.find((f) => f.file === "skill.json" && sameLang(f.lang, "en-US")) || loc.files.find((f) => f.file === "skill.json");
      try { return JSON.parse(sj.text).name; } catch {}
      return repoName.replace(/^ovos-skill-|^skill-/, "").replace(/[-_]/g, " ");
    })().replace(/^./, (c) => c.toUpperCase());
    return {
      project: {
        emkayBlocks: 1, title, author: "", description: "", langs, myBlocks, extraFiles, media,
        workspace: { blocks: { languageVersion: 0, blocks },
                     variables: [...variables].map(([name, id]) => ({ name, id })) },
      },
      report: { handlers: a.handlers.length, mine: myBlocks.length, kinds, kindsSeen: a.kinds,
                skipped: madeOver ? [] : a.skipped.filter((s) => !(s.what === "common_query" && (kinds.asked || kinds.askedAny)) &&
                  !(s.what === "fallback_handler" && (kinds.nobody || kinds.nobodyAny)) && !(s.what === "converse" && kinds.converseAny) && !(/^ocp_/.test(s.what) && (kinds.play || kinds.playAny))), files: Object.keys(extraFiles).length,
                media: media.length, tooBig, adapt: adaptNotes },
    };
  }

  /** The skill's id: pyproject's opm.skill entry point, setup.py's, or <repository>.<owner> as OVOS makes it. */
  function skillIdOf(files, repo, owner) {
    const ep = (files["pyproject.toml"] || "").match(/\[project\.entry-points\.["']?opm\.skill["']?\]\s*\n\s*["']?([^"'=\s]+)["']?\s*=/);
    if (ep) return ep[1];
    const sp = (files["setup.py"] || "").match(/["']([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)\s*=\s*[A-Za-z0-9_.]+\s*:/);
    if (sp) return sp[1];
    return owner && repo ? `${repo}.${owner}`.toLowerCase() : null;
  }

  /** files {path: text} -> the project loaded, and what happened. */
  async function open(files, name, progress, owner = null, extra = {}) {
    if (files["blocks.json"]) {
      try {
        const p = JSON.parse(files["blocks.json"]);
        if (p.emkayBlocks === 1) return roundTrip(files, p);
      } catch {}
    }
    const { project: p, report } = await analyzeSkill(files, name, progress, extra);
    const id = skillIdOf(files, name, owner);
    if (id) p.skillId = id;
    if (owner) p.author = owner;
    load(p);
    // a variable Blockly names otherwise (a Python word: list -> list2): the own blocks say so too
    for (const v of G.variables(python, ws)) {
      const said = G.varAttr(v.name);
      if (said !== v.attr) for (const b of project.myBlocks) b.code = b.code.replace(new RegExp(`\\bskill\\.${said}\\b`, "g"), `skill.${v.attr}`);
    }
    // one under the other, as Blockly lays them out
    Blockly.Events.disable();
    try { ws.cleanUp(); } finally { Blockly.Events.enable(); }
    ws.scrollCenter();
    // its own name, description, examples and README: About the skill
    const pkgDir = (findSkill(files) || "").replace(/__init__\.py$/, "");
    takeAbout(files, pkgDir, project.langs);
    update();
    return report;
  }

  return { open, fromGitHub, parseRepo, wanted, wantedMedia, myBlocksPy, toBase64, MEDIA_TOTAL };
})();
