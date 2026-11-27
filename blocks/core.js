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
   * @param {object} [b.toolbox]   extra for its toolbox entry (inputs, extraState)
   */
  function block(b) { blocks.set(b.type, b); }

  /** What the generator is working on (set by generator.js). */
  const state = { lang: "en-US", langs: ["en-US"], dialog: null };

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
  function define(Blockly, python, t, manifest) {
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

  return { block, blocks, state, define, texts, setText, chain, placeholders, textBlocks, isText };
});
