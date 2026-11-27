// Emkay Blocks: the Emkay blocks, and the Python each of them becomes.
//
// Runs in the page (script tag: window.EmkayBlocks) and in Node
// (tools/check.mjs: require), so the same file is what the page uses and
// what is tested.
//
// A text the skill says or hears is kept per language in the block's data
// ({"da-DK": "…", "en-US": "…"}); the block's TEXT field shows the language
// being edited. Those texts become .intent and .dialog files – never Python –
// so a skill made of blocks is translated the normal OpenVoiceOS way.
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.EmkayBlocks = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  /** Blocks whose TEXT field is a text in the skill's language. */
  const TEXT_BLOCKS = ["emkay_sentence", "emkay_say", "emkay_ask", "emkay_yes"];

  const COLOUR = {
    when: "#e8a33d",      // the hat: when someone says
    sentence: "#c4841f",
    speak: "#22a7f0",     // Emkay's blue: say, ask, show
    time: "#3fb47a",
    memory: "#8f6fd8",
  };

  /** What the generator is working on (set by generator.js). */
  const state = { lang: "en-US", langs: ["en-US"], dialog: null };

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

  /** Set a text block's text in one language (the field shows it when that language is edited). */
  function setText(block, lang, text) {
    const d = texts(block);
    if (text) d[lang] = text; else delete d[lang];
    block.data = JSON.stringify(d);
  }

  /** The {placeholders} in a block's texts, in every language. */
  function placeholders(blocks) {
    const names = new Set();
    for (const b of blocks) {
      for (const s of Object.values(texts(b))) {
        for (const m of String(s).matchAll(/\{\s*([^{}\s]+)\s*\}/g)) names.add(m[1]);
      }
    }
    return [...names];
  }

  /** The blocks chained under a statement input. */
  function chain(block, input) {
    const out = [];
    for (let b = block.getInputTargetBlock(input); b; b = b.getNextBlock()) if (b.isEnabled()) out.push(b);
    return out;
  }

  /**
   * , {"name": value, …} for a dialog's {placeholders}: a variable of that
   * name, else what was said for it ({city} in a sentence), else "".
   */
  function dataArg(block, lineBlocks, gen) {
    const names = placeholders(lineBlocks);
    if (!names.length) return "";
    const ws = block.workspace;
    const parts = names.map((n) => {
      const v = ws.getVariableMap ? ws.getVariableMap().getVariable(n) : ws.getVariable(n);
      const expr = v ? gen.getVariableName(v.getId()) : `message.data.get(${JSON.stringify(n)}, "")`;
      return `${JSON.stringify(n)}: ${expr}`;
    });
    return `, {${parts.join(", ")}}`;
  }

  /**
   * Define the blocks and their Python. Called again when the page's
   * language changes, with that language's texts.
   * @param {object} Blockly
   * @param {object} python  Blockly's python module ({pythonGenerator, Order})
   * @param {(key: string) => string} t
   */
  function define(Blockly, python, t) {
    // again with new texts: the old definitions go first (no "overwrites" warnings)
    for (const k of Object.keys(Blockly.Blocks)) if (k.startsWith("emkay_")) delete Blockly.Blocks[k];
    Blockly.common.defineBlocksWithJsonArray([
      {
        type: "emkay_when_said",
        message0: t("b_when_said") + " %1 %2",
        args0: [{ type: "input_dummy" }, { type: "input_statement", name: "SENTENCES", check: "sentence" }],
        message1: t("b_do") + " %1",
        args1: [{ type: "input_statement", name: "DO" }],
        colour: COLOUR.when,
        tooltip: t("b_when_said_tip"),
      },
      {
        type: "emkay_sentence",
        message0: "“%1”",
        args0: [{ type: "field_input", name: "TEXT", text: t("b_sentence_default") }],
        previousStatement: "sentence",
        nextStatement: "sentence",
        colour: COLOUR.sentence,
        tooltip: t("b_sentence_tip"),
      },
      {
        type: "emkay_say",
        message0: t("b_say") + " %1",
        args0: [{ type: "field_input", name: "TEXT", text: t("b_say_default") }],
        previousStatement: null,
        nextStatement: null,
        colour: COLOUR.speak,
        tooltip: t("b_say_tip"),
      },
      {
        type: "emkay_say_one_of",
        message0: t("b_say_one_of") + " %1 %2",
        args0: [{ type: "input_dummy" }, { type: "input_statement", name: "VARIANTS", check: "sentence" }],
        previousStatement: null,
        nextStatement: null,
        colour: COLOUR.speak,
        tooltip: t("b_say_one_of_tip"),
      },
      {
        type: "emkay_ask",
        message0: t("b_ask") + " %1 " + t("b_ask_into") + " %2",
        args0: [
          { type: "field_input", name: "TEXT", text: t("b_ask_default") },
          { type: "field_variable", name: "VAR", variable: t("b_answer_var") },
        ],
        previousStatement: null,
        nextStatement: null,
        colour: COLOUR.speak,
        tooltip: t("b_ask_tip"),
      },
      {
        type: "emkay_yes",
        message0: t("b_yes") + " %1",
        args0: [{ type: "field_input", name: "TEXT", text: t("b_yes_default") }],
        output: "Boolean",
        colour: COLOUR.speak,
        tooltip: t("b_yes_tip"),
      },
      {
        type: "emkay_heard",
        message0: t("b_heard") + " {%1}",
        args0: [{ type: "field_input", name: "NAME", text: t("b_heard_default") }],
        output: "String",
        colour: COLOUR.sentence,
        tooltip: t("b_heard_tip"),
      },
      {
        type: "emkay_show_text",
        message0: t("b_show_text") + " %1",
        args0: [{ type: "input_value", name: "VALUE" }],
        previousStatement: null,
        nextStatement: null,
        colour: COLOUR.speak,
        tooltip: t("b_show_text_tip"),
      },
      {
        type: "emkay_show_picture",
        message0: t("b_show_picture") + " %1",
        args0: [{ type: "field_input", name: "URL", text: "https://" }],
        previousStatement: null,
        nextStatement: null,
        colour: COLOUR.speak,
        tooltip: t("b_show_picture_tip"),
      },
      {
        type: "emkay_wait",
        message0: t("b_wait") + " %1 " + t("b_seconds"),
        args0: [{ type: "field_number", name: "SECS", value: 2, min: 0, max: 600 }],
        previousStatement: null,
        nextStatement: null,
        colour: COLOUR.time,
        tooltip: t("b_wait_tip"),
      },
      {
        type: "emkay_days_until",
        message0: t("b_days_until") + " %1 / %2",
        args0: [
          { type: "field_number", name: "DAY", value: 24, min: 1, max: 31, precision: 1 },
          { type: "field_number", name: "MONTH", value: 12, min: 1, max: 12, precision: 1 },
        ],
        output: "Number",
        colour: COLOUR.time,
        tooltip: t("b_days_until_tip"),
      },
      {
        type: "emkay_now",
        message0: t("b_now") + " %1",
        args0: [{
          type: "field_dropdown", name: "WHAT",
          options: [[t("b_now_hour"), "hour"], [t("b_now_minute"), "minute"], [t("b_now_weekday"), "weekday"],
                    [t("b_now_day"), "day"], [t("b_now_month"), "month"], [t("b_now_year"), "year"]],
        }],
        output: "Number",
        colour: COLOUR.time,
        tooltip: t("b_now_tip"),
      },
      {
        type: "emkay_remember",
        message0: t("b_remember") + " %1 " + t("b_remember_as") + " %2",
        args0: [{ type: "input_value", name: "VALUE" }, { type: "field_input", name: "KEY", text: t("b_key_default") }],
        inputsInline: true,
        previousStatement: null,
        nextStatement: null,
        colour: COLOUR.memory,
        tooltip: t("b_remember_tip"),
      },
      {
        type: "emkay_recall",
        message0: t("b_recall") + " %1",
        args0: [{ type: "field_input", name: "KEY", text: t("b_key_default") }],
        output: null,
        colour: COLOUR.memory,
        tooltip: t("b_recall_tip"),
      },
    ]);

    const gen = python.pythonGenerator;
    const Order = python.Order;
    const str = (s) => JSON.stringify(String(s));

    gen.forBlock.emkay_when_said = () => "";   // a handler: written by generator.js
    gen.forBlock.emkay_sentence = () => "";

    gen.forBlock.emkay_say = (block) => {
      const name = state.dialog(block, "say", [block]);
      return `self.speak_dialog(${str(name)}${dataArg(block, [block], gen)})\n`;
    };
    gen.forBlock.emkay_say_one_of = (block) => {
      const lines = chain(block, "VARIANTS");
      if (!lines.length) return "";
      const name = state.dialog(block, "say", lines);
      return `self.speak_dialog(${str(name)}${dataArg(block, lines, gen)})\n`;
    };
    gen.forBlock.emkay_ask = (block) => {
      const name = state.dialog(block, "ask", [block]);
      const v = gen.getVariableName(block.getFieldValue("VAR"));
      return `${v} = self.get_response(${str(name)}${dataArg(block, [block], gen)}) or ""\n`;
    };
    gen.forBlock.emkay_yes = (block) => {
      const name = state.dialog(block, "question", [block]);
      return [`self.ask_yesno(${str(name)}${dataArg(block, [block], gen)}) == "yes"`, Order.RELATIONAL];
    };
    gen.forBlock.emkay_heard = (block) =>
      [`message.data.get(${str(block.getFieldValue("NAME").trim())}, "")`, Order.FUNCTION_CALL];
    gen.forBlock.emkay_show_text = (block) => {
      const v = gen.valueToCode(block, "VALUE", Order.NONE) || '""';
      return `self.gui.show_text(str(${v}))\n`;
    };
    gen.forBlock.emkay_show_picture = (block) => `self.gui.show_image(${str(block.getFieldValue("URL"))})\n`;
    gen.forBlock.emkay_wait = (block) => {
      gen.definitions_.import_time = "import time";
      return `time.sleep(${Number(block.getFieldValue("SECS")) || 0})\n`;
    };
    gen.forBlock.emkay_days_until = (block) => {
      gen.definitions_.import_date = "from datetime import date";
      gen.definitions_.emkay_days_until = [
        "def _days_until(day, month):",
        '    """Days from today until the next day/month – 0 on the day itself."""',
        "    today = date.today()",
        "    then = date(today.year, month, day)",
        "    if then < today:",
        "        then = date(today.year + 1, month, day)",
        "    return (then - today).days",
      ].join("\n");
      return [`_days_until(${Number(block.getFieldValue("DAY"))}, ${Number(block.getFieldValue("MONTH"))})`, Order.FUNCTION_CALL];
    };
    gen.forBlock.emkay_now = (block) => {
      gen.definitions_.import_now_local = "from ovos_utils.time import now_local";
      const what = block.getFieldValue("WHAT");
      return [what === "weekday" ? "now_local().isoweekday()" : `now_local().${what}`, Order.FUNCTION_CALL];
    };
    gen.forBlock.emkay_remember = (block) => {
      const v = gen.valueToCode(block, "VALUE", Order.NONE) || "None";
      return `self.settings[${str(block.getFieldValue("KEY").trim())}] = ${v}\nself.settings.store()\n`;
    };
    gen.forBlock.emkay_recall = (block) =>
      [`self.settings.get(${str(block.getFieldValue("KEY").trim())}, "")`, Order.FUNCTION_CALL];
  }

  return { TEXT_BLOCKS, COLOUR, state, define, texts, setText, chain, placeholders };
});
