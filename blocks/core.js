// Emkay Blocks: what every block shares. The blocks themselves are one file
// each in blocks/<category>/<block>.js, listed in blocks/index.json; each
// registers itself here with EmkayBlocks.block({...}).
//
// Runs in the page (script tag: window.EmkayBlocks) and in Node
// (tools/check.js: require), so the page and the checks use the same files.
//
// A block with `text: true` has a TEXT field that is something the skill
// says or hears. Its text is kept per language in the block's data
// ({"da-DK": "…", "en-US": "…"}) and the field shows the language being
// edited. Those texts become .intent and .dialog files – never Python – so a
// skill made of blocks is translated the normal OpenVoiceOS way.
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.EmkayBlocks = api;
})(typeof self !== "undefined" ? self : globalThis, function () {
  "use strict";

  /** type -> the block's description (see block() below) */
  const blocks = new Map();

  /**
   * Register a block.
   * @param {object} b
   * @param {string} b.type        "emkay_say"; its texts are blocks.say.<part> (blocks.<type without emkay_>)
   * @param {boolean} [b.text]     its TEXT field is a text in the skill's language
   * @param {(t: (part: string) => string) => object} b.json   Blockly's JSON definition, without colour
   * @param {(block, gen, ctx) => string | [string, number]} b.python   the Python it becomes
   * @param {object|function} [b.toolbox]   extra for its toolbox entry (inputs, extraState) – or toolbox(t), in the page's language
   * @param {object} [b.hat]       a block that starts something other than a sentence (emkay-voice/blocks#1):
   *   its DO becomes a method of the skill, and hat.init(block, method, need) the lines that set it
   *   up in initialize(); hat.guard(block, need) optional lines first in the method.
   * @param {object} [b.skill]     a block that makes the skill a kind of its own too (answers
   *   questions, a fallback, something to play): skill.build(blocks, k) gets all the
   *   workspace's blocks of this type and returns its part of the skill –
   *   {base: "FallbackSkill" | "OVOSCommonPlaybackSkill", imports, top: [module code],
   *   init: [class lines first], initialize: [lines in initialize()], members: [methods, indented],
   *   lists: {file: {lang: [lines]}}, files: {path in the package: text},
   *   examples: {lang: [sentences]}}. k: generator.js (gen, langs, lines, vars, dialog, method …).
   */
  /**
   * A function block (b.fn): a small Python function with inputs – the same
   * as a block you make yourself, only it comes with Blocks. In the skill it
   * is a function _<name>(skill, inputs…) at the top, so it reads like
   * my_blocks.py; right-click → Edit the block makes it your own to change.
   *   fn: {kind: "value" | "do", inputs: [{key: python name, input: Blockly input – or
   *        field: a field of the block (a word, a choice), type: "text" | "number", default}],
   *        code: the body, packages: ["pip name"]}
   */
  function fnPython(b) {
    const short = b.type.replace(/^emkay_/, "");
    return (block, gen, ctx, Order) => {
      const f = b.fn;
      const params = ["skill", ...f.inputs.map((i) => i.key)].join(", ");
      const body = f.code.split("\n").map((l) => (l ? `    ${l}` : "")).join("\n");
      ctx.need(`fn_${short}`, `def _${short}(${params}):\n${body}`);
      for (const p of f.packages || []) ctx.need(`pip_${p}`, p);
      const args = f.inputs.map((i) => (i.field
        ? (i.type === "number" ? String(Number(block.getFieldValue(i.field)) || 0) : ctx.str(String(block.getFieldValue(i.field) ?? "").trim()))
        : gen.valueToCode(block, i.input, Order.NONE) ||
          (i.type === "number" ? String(Number(i.default) || 0) : ctx.str(i.default ?? ""))));
      const call = `_${short}(${["self", ...args].join(", ")})`;
      return f.kind === "value" ? [call, Order.FUNCTION_CALL] : `${call}\n`;
    };
  }
  /** A function block's inputs in the toolbox: a number or a text, with its default. */
  const fnToolbox = (f) => ({ inputs: Object.fromEntries(f.inputs.filter((i) => i.input).map((i) => [i.input, { shadow: i.type === "number"
    ? { type: "math_number", fields: { NUM: Number(i.default) || 0 } } : { type: "text", fields: { TEXT: String(i.default ?? "") } } }])) });

  function block(b) {
    if (b.fn) {
      b.python ||= fnPython(b);
      b.toolbox ||= fnToolbox(b.fn);
    }
    blocks.set(b.type, b);
  }

  /** What the generator is working on (set by generator.js). */
  const state = { lang: "en-US", langs: ["en-US"], dialog: null, method: null };

  const textBlocks = () => [...blocks.values()].filter((b) => b.text).map((b) => b.type);
  const isText = (type) => !!blocks.get(type)?.text;

  /**
   * A text block's texts by language. The data holds them (the page keeps
   * it in step with the field); a block with no data yet – just dragged in –
   * has only what its field shows, in the language being edited.
   */
  function texts(block) {
    let d = null;
    try { d = JSON.parse(block.data || "null"); } catch { d = null; }
    if (d && typeof d === "object") return d;
    const now = block.getFieldValue("TEXT");
    return now ? { [state.lang]: now } : {};
  }

  /** Set a text block's text in one language. */
  function setText(block, lang, text) {
    const d = texts(block);
    if (text) d[lang] = text; else delete d[lang];
    block.data = JSON.stringify(d);
  }

  /** The blocks chained under a statement input. */
  function chain(block, input) {
    const out = [];
    for (let b = block.getInputTargetBlock(input); b; b = b.getNextBlock()) if (b.isEnabled()) out.push(b);
    return out;
  }

  /** The {placeholders} in some blocks' texts, in every language. */
  function placeholders(list) {
    const names = new Set();
    for (const b of list) {
      for (const s of Object.values(texts(b))) {
        for (const m of String(s).matchAll(/\{\s*([^{}\s]+)\s*\}/g)) names.add(m[1]);
      }
    }
    return [...names];
  }

  /**
   * The helpers a block's python() gets as ctx:
   *   ctx.dialog(block, kind, lineBlocks)  a .dialog file for these texts -> its name
   *   ctx.data(block, lineBlocks)          ", {"name": value}" for their {placeholders}
   *   ctx.str(s)                           a Python string literal
   *   ctx.need(key, code)                  an import or helper at the top of the skill
   *   ctx.chain(block, input)              the blocks under a statement input
   */
  function ctxFor(gen) {
    return {
      dialog: (b, kind, lines) => state.dialog(b, kind, lines),
      data(b, lines) {
        const names = placeholders(lines);
        if (!names.length) return "";
        const ws = b.workspace;
        const parts = names.map((n) => {
          const v = ws.getVariableMap ? ws.getVariableMap().getVariable(n) : ws.getVariable(n);
          // a variable of that name, else what was said for {name} in a sentence
          const expr = v ? gen.getVariableName(v.getId()) : `message.data.get(${JSON.stringify(n)}, "")`;
          return `${JSON.stringify(n)}: ${expr}`;
        });
        return `, {${parts.join(", ")}}`;
      },
      str: (s) => JSON.stringify(String(s)),
      need: (key, code) => { gen.definitions_[key] = code; },
      /** A method of the skill with this body (statementToCode's): its name, for self.<name>. */
      method: (base, body) => state.method(base, body),
      chain,
    };
  }

  /**
   * Define every registered block with texts in one language, and its Python.
   * Called again when the page's language changes.
   * @param {object} Blockly
   * @param {object} python   Blockly's python module ({pythonGenerator, Order})
   * @param {(key: string) => string} t   the page's texts
   * @param {object} manifest  blocks/index.json (the colour of each block's category)
   */
  // ------------------------------------------------------------ the home's names
  // A name in a home block (a device, a room, a scene) is typed – or picked
  // from the names of the house Emkay is connected to (emkay-voice/blocks#51):
  // field_home_name is a text field that shows them in a list as you type.
  // Its `names`: "places" (rooms and devices), "devices", "scenes", or
  // "readings" (rooms, and the devices that know the block's WHAT).
  let homeNames = { rooms: [], devices: [], scenes: [] };
  let homeT = (key) => key;

  /** The house's names, from Emkay Home's /api/home – or null: none. */
  function setHomeNames(h) {
    homeNames = { rooms: h?.rooms || [], devices: h?.devices || [], scenes: h?.scenes || [] };
  }

  /** [{name, note}] for a field: what fits the block. */
  function homeNamesFor(kind, block) {
    if (kind === "scenes") return homeNames.scenes.map((n) => ({ name: n, note: homeT("ui.house.scene") }));
    const cap = kind === "readings" ? block?.getFieldValue?.("WHAT") : null;
    const devices = homeNames.devices.filter((d) => !cap || (d.capabilities || []).includes(cap))
      .map((d) => {
        const kind = homeT(`ui.house.kind.${d.kind}`);
        const k = kind.startsWith("ui.") ? d.kind : kind;
        return { name: d.name, note: d.room ? `${k} · ${d.room}` : k };
      });
    return kind === "devices" ? devices : [...homeNames.rooms.map((n) => ({ name: n, note: homeT("ui.house.room") })), ...devices];
  }

  function registerHomeName(Blockly) {
    if (Blockly.registry.hasItem(Blockly.registry.Type.FIELD, "field_home_name")) return;
    class HomeName extends Blockly.FieldTextInput {
      constructor(value, validator, config) {
        super(value, validator, config);
        this.names = config?.names || "places";
      }
      static fromJson(o) { return new this(o.text, undefined, o); }
      /** a ▾ when there are names to pick from */
      getDisplayText_() {
        const text = super.getDisplayText_();
        return homeNamesFor(this.names, this.getSourceBlock()).length && !this.isBeingEdited_ ? `${text} ▾` : text;
      }
      showEditor_(e, quiet) {
        super.showEditor_(e, quiet);
        const list = homeNamesFor(this.names, this.getSourceBlock());
        const DD = Blockly.DropDownDiv;
        if (!list.length || !DD || typeof document === "undefined") return;
        const box = document.createElement("div");
        box.className = "home-names";
        const render = (typed) => {
          const q = String(typed || "").trim().toLowerCase();
          const shown = list.filter((n) => !q || n.name.toLowerCase().includes(q));
          box.replaceChildren(...shown.map((n) => {
            const b = document.createElement("button");
            b.type = "button";
            const name = document.createElement("span");
            name.textContent = n.name;
            const note = document.createElement("small");
            note.textContent = n.note;
            b.append(name, note);
            // mousedown: before the text field loses its focus
            b.onmousedown = (ev) => {
              ev.preventDefault();
              this.setValue(n.name);
              Blockly.WidgetDiv.hide();
              DD.hideIfOwner(this, true);
            };
            return b;
          }));
          return shown.length;
        };
        render("");
        const content = DD.getContentDiv();
        content.replaceChildren(box);
        DD.setColour("#141b24", "#232c38");
        DD.showPositionedByField(this, () => {}, undefined, false);   // the text field has the focus
        this.htmlInput_?.addEventListener("input", () => {
          if (!render(this.htmlInput_.value)) DD.hideIfOwner(this, true);
        });
      }
      widgetDispose_() {
        super.widgetDispose_();
        Blockly.DropDownDiv?.hideIfOwner(this, true);
      }
    }
    Blockly.fieldRegistry.register("field_home_name", HomeName);
  }

  function define(Blockly, python, t, manifest) {
    registerHomeName(Blockly);
    homeT = t;
    const colour = {};
    for (const c of manifest.categories) for (const id of c.blocks || []) colour[`emkay_${id}`] = c.colour;
    const gen = python.pythonGenerator;
    const ctx = ctxFor(gen);
    // the old definitions go first, so defining again gives no "overwrites" warnings
    for (const k of Object.keys(Blockly.Blocks)) if (k.startsWith("emkay_")) delete Blockly.Blocks[k];
    const defs = [];
    for (const b of blocks.values()) {
      const short = b.type.replace(/^emkay_/, "");
      const tb = (part) => t(`blocks.${short}.${part}`);
      defs.push({ ...b.json(tb), type: b.type, colour: colour[b.type] || "#22a7f0", tooltip: tb("tip") });
      gen.forBlock[b.type] = (block) => b.python(block, gen, ctx, python.Order);
    }
    Blockly.common.defineBlocksWithJsonArray(defs);
  }

  // ------------------------------------------------------------ your own blocks
  // A block you make yourself (emkay-voice/blocks#6) is a small Python
  // function: {id, name, kind: "do" | "value", inputs: [{name, type: "text" | "number"}],
  // code: the function's body, packages: ["pkg>=1"]}. It becomes the block
  // emkay_my_<id>; in the skill, a function in my_blocks.py that gets the
  // skill and the inputs.

  const MY_COLOUR = "#d4537e";

  /** "Roll a dice!" -> "roll_a_dice": the function's name in my_blocks.py */
  function pyName(s) {
    const n = String(s || "").toLowerCase()
      .replace(/æ/g, "ae").replace(/ø/g, "oe").replace(/å/g, "aa").replace(/ß/g, "ss")
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
    // a Python keyword can't be a function's name: "continue" -> continue_ (emkay-voice/blocks#32)
    return !n ? "my_block" : /^[0-9]/.test(n) ? `block_${n}` : PY_KEYWORDS.has(n) ? `${n}_` : n;
  }
  const PY_KEYWORDS = new Set(("false none true and as assert async await break class continue def del elif else except " +
    "finally for from global if import in is lambda nonlocal not or pass raise return try while with yield").split(" "));

  /** The Python of a block you made: "def roll_dice(skill, sides):" and its body. */
  /** A block whose Python uses `message` (the sentence's message: its session, its data) gets it too. */
  const usesMessage = (b) => /\bmessage\b/.test(String(b.code || "")) && !b.inputs.some((i) => pyName(i.name) === "message");
  /** An input's default (a skill opened as blocks keeps its function's, emkay-voice/blocks#23) – only
   *  when every input after it has one too, as Python wants. */
  const hasDefault = (i) => i.default != null && String(i.default) !== "";
  const withDefault = (b, n) => b.inputs.slice(n).every(hasDefault);
  function myBlockPython(b) {
    const params = ["skill", ...b.inputs.map((i, n) => pyName(i.name) + (withDefault(b, n) ? `=${i.default}` : "")),
                    ...(usesMessage(b) ? ["message=None"] : [])].join(", ");
    const body = String(b.code || "").replace(/\t/g, "    ").split("\n");
    const lines = body.some((l) => l.trim()) ? body : ["pass"];
    // its description is the function's docstring
    const desc = String(b.description || "").trim().replace(/"""/g, "'''").replace(/\\/g, "\\\\");
    if (desc) lines.unshift(`"""${desc}"""`);
    return `def ${pyName(b.name)}(${params}):\n${lines.map((l) => (l ? `    ${l}` : "")).join("\n")}\n`;
  }

  /**
   * Define the blocks you made (again, when they change). Blocks of the
   * workspace that are gone stay as they are until removed.
   * @param {object[]} mine  the project's own blocks
   */
  function defineMyBlocks(Blockly, python, mine) {
    const gen = python.pythonGenerator;
    for (const k of Object.keys(Blockly.Blocks)) if (k.startsWith("emkay_my_")) delete Blockly.Blocks[k];
    const defs = [];
    for (const b of mine || []) {
      const type = `emkay_my_${b.id}`;
      // inputs are IN_0, IN_1, …: renaming one doesn't unplug what's in it
      const args = b.inputs.map((i, n) => ({ type: "input_value", name: `IN_${n}`, check: i.type === "number" ? "Number" : null }));
      let msg = String(b.name || "").replace(/%/g, "%%");
      b.inputs.forEach((i, n) => { msg += ` ${String(i.name).replace(/%/g, "%%")} %${n + 1}`; });
      const def = { type, message0: msg, args0: args, inputsInline: true, colour: MY_COLOUR, tooltip: b.description ? `${b.description}\n\n${myBlockPython(b)}` : myBlockPython(b) };
      if (b.kind === "value") def.output = null;
      else { def.previousStatement = null; def.nextStatement = null; }
      defs.push(def);
      gen.forBlock[type] = (block) => {
        gen.definitions_.emkay_my_blocks = "from . import my_blocks";
        const call = `my_blocks.${pyName(b.name)}(${["self", ...b.inputs.map((i, n) =>
          gen.valueToCode(block, `IN_${n}`, python.Order.NONE) || (withDefault(b, n) ? String(i.default) : i.type === "number" ? "0" : '""')),
          ...(usesMessage(b) ? ["message=message"] : [])].join(", ")})`;
        return b.kind === "value" ? [call, python.Order.FUNCTION_CALL] : `${call}\n`;
      };
    }
    if (defs.length) Blockly.common.defineBlocksWithJsonArray(defs);
  }

  /** A name of an own block's own value (#34), as Python has it: its letters kept, a keyword with _. */
  function localName(s) {
    let n = String(s || "").trim().replace(/[^A-Za-z0-9_]+/g, "_").replace(/^_+(?=[0-9])/, "");
    if (!n) n = "value";
    if (/^[0-9]/.test(n)) n = `v_${n}`;
    return PY_KEYWORDS.has(n.toLowerCase()) && /^[a-z]/.test(n) ? `${n}_` : n;
  }
  /** A Python block's code: one line in the block, or more lines in its data (shown as the first). */
  function pythonOf(block) {
    const shown = block.getFieldValue("CODE") || "";
    try {
      const d = block.data ? JSON.parse(block.data) : null;
      if (d && d.code && d.shown === shown) return d.code;
    } catch {}
    return shown || "pass";
  }

  /**
   * Lines a skill says that come with Blocks, not with a block's text (the
   * home that can't be reached, emkay-voice/blocks#66): a helper that says
   * skill.speak_dialog("<name>") gets locale/<lang>/<name>.dialog in every
   * language of the skill, from Blocks' own text <key> (generator.js).
   */
  const skillDialogs = new Map();
  const skillDialog = (name, key) => skillDialogs.set(name, key);
  /** All of Blocks' texts, {lang: {key: text}} – set by the page and tools/check.js, for skillDialogs. */
  let allTexts = {};

  return { block, blocks, state, define, setHomeNames, homeNamesFor, homeNames: () => homeNames, texts, setText, chain, placeholders, textBlocks, isText,
           defineMyBlocks, myBlockPython, pyName, localName, pythonOf, MY_COLOUR, skillDialog, skillDialogs,
           get allTexts() { return allTexts; }, set allTexts(v) { allTexts = v || {}; } };
});
