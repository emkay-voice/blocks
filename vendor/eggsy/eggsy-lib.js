var EggsyLib = (() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __commonJS = (cb, mod) => function __require() {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  };
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
  var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

  // blockly-global.cjs
  var require_blockly_global = __commonJS({
    "blockly-global.cjs"(exports, module) {
      module.exports = globalThis.Blockly;
    }
  });

  // entry.ts
  var entry_exports = {};
  __export(entry_exports, {
    EGGSCRIPT_VERSION: () => EGGSCRIPT_VERSION,
    EGGSY_VERSION: () => EGGSY_VERSION,
    EggscriptGenerator: () => EggscriptGenerator,
    GenerationError: () => GenerationError,
    ImportError: () => ImportError,
    LOCALES: () => LOCALES,
    STARTERS: () => STARTERS,
    buildBlockDefs: () => buildBlockDefs,
    defineBlocks: () => defineBlocks,
    eggscriptToState: () => eggscriptToState,
    translator: () => translator
  });

  // eggsy/src/blocks/definitions.ts
  var Blockly = __toESM(require_blockly_global(), 1);

  // eggsy/src/i18n.ts
  var LOCALES = {
    en: {
      "cat.about": "About",
      "cat.when": "When user\u2026",
      "cat.bot": "Bot says",
      "cat.variables": "Variables",
      "cat.layers": "Layers",
      "cat.code": "Code",
      "block.about": "About this skill: name %1 author %2 email %3 license %4",
      "block.when": "When the user says:",
      "block.then": "then do",
      "block.utterance_row": "+ %1",
      "block.bot_say": "Bot says: %1 %2",
      "block.bot_say_sequence": "Bot says in order: %1 %2",
      "block.slot_decl": "slot: name %1 type %2 optional %3",
      "block.slot_ref_label": "say slot:",
      "block.layer_header": "Only available after: %1",
      "block.enable_layer": "Unlock topic: %1",
      "block.disable_layer": "Lock topic: %1",
      "block.code_block": "Run Python: %1",
      "ui.tryit": "Try it",
      "ui.sim_loading": "loading the real eggscript brain...",
      "ui.sim_ready": "the eggscript brain is running in your browser",
      "ui.miss": "I didn't understand that yet - try one of these:",
      "ui.placeholder": "say something...",
      "ui.hello": "Say hello example",
      "ui.export_skill": "Export OVOS skill",
      "ui.export_chatbot": "Export chatbot",
      "ui.download": "Download .eggscript",
      "ui.advanced": "advanced blocks",
      "ui.source": "Eggscript (read-only)",
      "ui.starters": "Starter projects",
      "ui.tour": "Show me around",
      "ui.keyboard": "keyboard mode",
      "ui.theme": "theme",
      "ui.language": "language",
      "ui.open": "Open .eggscript",
      "ui.new": "New",
      "ui.my_project": "my project",
      "ui.notice_restore": "Welcome back - we kept your blocks from last time.",
      "ui.notice_import_failed": "This file has things blocks cannot show.",
      "ui.notice_saved": "Saved.",
      "ui.readaloud": "read aloud",
      "ui.sim_timeout": "Your Python code ran too long - the egg brain went to sleep and woke up fresh. Try simpler code.",
      "slot_type.text": "text",
      "slot_type.number": "number",
      "slot_type.decimal": "decimal",
      "slot_optional": "optional",
      "block.bot_say_alternates": "Bot says one of: %1",
      "block.bot_say_order": "Bot says in order: %1",
      "block.random_number": "Bot says a random number from %1 to %2: %3",
      "menu.add_line": "add another line",
      "menu.remove_line": "remove the last line",
      "menu.add_slot": "add another slot",
      "menu.remove_slot": "remove the last slot"
    },
    pt: {
      "cat.about": "Sobre",
      "cat.when": "Quando disseres\u2026",
      "cat.bot": "O bot diz",
      "cat.variables": "Vari\xE1veis",
      "cat.layers": "T\xF3picos",
      "cat.code": "C\xF3digo",
      "block.about": "Sobre esta skill: nome %1 autora %2 email %3 licen\xE7a %4",
      "block.when": "Quando a pessoa disser:",
      "block.then": "ent\xE3o faz",
      "block.utterance_row": "+ %1",
      "block.bot_say": "O bot diz: %1 %2",
      "block.bot_say_sequence": "O bot diz por ordem: %1 %2",
      "block.slot_decl": "slot: nome %1 tipo %2 opcional %3",
      "block.slot_ref_label": "diz o slot:",
      "block.layer_header": "S\xF3 dispon\xEDvel depois de: %1",
      "block.enable_layer": "Desbloquear t\xF3pico: %1",
      "block.disable_layer": "Bloquear t\xF3pico: %1",
      "block.code_block": "Corre Python: %1",
      "ui.tryit": "Experimenta",
      "ui.sim_loading": "a carregar o c\xE9rebro eggscript verdadeiro...",
      "ui.sim_ready": "o c\xE9rebro eggscript est\xE1 a correr no teu navegador",
      "ui.miss": "Ainda n\xE3o percebi - tenta uma destas:",
      "ui.placeholder": "diz qualquer coisa...",
      "ui.hello": "Exemplo: dizer ol\xE1",
      "ui.export_skill": "Exportar skill OVOS",
      "ui.export_chatbot": "Exportar chatbot",
      "ui.download": "Descarregar .eggscript",
      "ui.advanced": "blocos avan\xE7ados",
      "ui.source": "Eggscript (s\xF3 leitura)",
      "ui.starters": "Projetos iniciais",
      "ui.tour": "Mostra-me como funciona",
      "ui.keyboard": "modo teclado",
      "ui.theme": "tema",
      "ui.language": "l\xEDngua",
      "ui.open": "Abrir .eggscript",
      "ui.new": "Novo",
      "ui.my_project": "o meu projeto",
      "ui.notice_restore": "Bem-vindo de volta - guard\xE1mos os teus blocos da \xFAltima vez.",
      "ui.notice_import_failed": "Este ficheiro tem coisas que os blocos n\xE3o conseguem mostrar.",
      "ui.notice_saved": "Guardado.",
      "ui.readaloud": "ler em voz alta",
      "ui.sim_timeout": "O teu Python demorou demasiado - o c\xE9rebro dormiu e acordou de novo. Tenta c\xF3digo mais simples.",
      "slot_type.text": "texto",
      "slot_type.number": "n\xFAmero",
      "slot_type.decimal": "decimal",
      "slot_optional": "opcional",
      "block.bot_say_alternates": "O bot diz um de: %1",
      "block.bot_say_order": "O bot diz por ordem: %1",
      "block.random_number": "O bot diz um n\xFAmero ao acaso de %1 a %2: %3",
      "menu.add_line": "acrescentar outra linha",
      "menu.remove_line": "tirar a \xFAltima linha",
      "menu.add_slot": "acrescentar outro slot",
      "menu.remove_slot": "tirar o \xFAltimo slot"
    }
  };
  function translator(locale) {
    const dict = LOCALES[locale] ?? LOCALES.en;
    return (key) => dict[key] ?? LOCALES.en[key] ?? key;
  }

  // eggsy/src/blocks/definitions.ts
  var UTTERANCE_ROW = "utterance_row";
  var ACTION = "action";
  function buildBlockDefs(locale = "en") {
    const t = translator(locale);
    return [
      {
        type: "about_skill",
        message0: t("block.about"),
        args0: [
          { type: "field_input", name: "SKILL_NAME", text: "" },
          { type: "field_input", name: "AUTHOR", text: "" },
          { type: "field_input", name: "EMAIL", text: "" },
          { type: "field_input", name: "LICENSE", text: "" }
        ],
        colour: 290,
        tooltip: "About this skill (metadata)"
      },
      {
        type: "when_utterance",
        message0: t("block.when"),
        message1: "%1",
        args1: [{ type: "input_statement", name: "UTTERANCES", check: UTTERANCE_ROW }],
        message2: t("block.then"),
        message3: "%1",
        args3: [{ type: "input_statement", name: "DO", check: ACTION }],
        previousStatement: "section",
        colour: 210,
        tooltip: "What the user can say, and what the bot does then"
      },
      {
        type: "utterance_row",
        message0: t("block.utterance_row"),
        args0: [{ type: "field_input", name: "UTTERANCE", text: "hello" }],
        message1: "%1",
        args1: [{ type: "input_value", name: "SLOT", check: "slot" }],
        mutator: "multi_slot",
        colour: 210,
        previousStatement: UTTERANCE_ROW,
        nextStatement: UTTERANCE_ROW,
        tooltip: "Something the user might say"
      },
      {
        type: "bot_say",
        message0: t("block.bot_say"),
        args0: [
          { type: "field_input", name: "LINE", text: "hello there" },
          { type: "input_value", name: "REF", check: null }
        ],
        colour: 60,
        previousStatement: ACTION,
        nextStatement: ACTION,
        tooltip: 'The bot says this. Two "Bot says" blocks in a row are alternatives.'
      },
      {
        type: "slot_decl",
        message0: t("block.slot_decl"),
        args0: [
          { type: "field_input", name: "NAME", text: "name" },
          {
            type: "field_dropdown",
            name: "TYPE",
            options: [
              [t("slot_type.text"), "str"],
              [t("slot_type.number"), "int"],
              [t("slot_type.decimal"), "float"]
            ]
          },
          { type: "field_checkbox", name: "OPTIONAL", checked: false }
        ],
        colour: 330,
        output: "slot",
        tooltip: "A name the user fills in when they talk"
      },
      {
        type: "random_number",
        message0: t("block.random_number"),
        args0: [
          { type: "field_number", name: "MIN", value: 1, min: 0 },
          { type: "field_number", name: "MAX", value: 10, min: 0 },
          { type: "field_input", name: "PREFIX", text: "your number is" }
        ],
        colour: 60,
        previousStatement: ACTION,
        nextStatement: ACTION,
        tooltip: "The bot picks a random number and says it"
      },
      {
        type: "code_block",
        message0: t("block.code_block"),
        args0: [{ type: "field_input", name: "CODE", text: 'scope["result"] = 1 + 1' }],
        colour: 0,
        previousStatement: "action",
        nextStatement: "action",
        tooltip: "Advanced: run one line of Python"
      },
      {
        type: "layer_header",
        message0: t("block.layer_header"),
        args0: [{ type: "field_input", name: "TOPIC", text: "my topic" }],
        colour: 160,
        nextStatement: "section",
        tooltip: "This part of the skill unlocks after a topic"
      },
      {
        type: "enable_layer",
        message0: t("block.enable_layer"),
        args0: [{ type: "field_input", name: "TOPIC", text: "my topic" }],
        colour: 160,
        previousStatement: "action",
        nextStatement: "action",
        tooltip: "Unlock a topic"
      },
      {
        type: "disable_layer",
        message0: t("block.disable_layer"),
        args0: [{ type: "field_input", name: "TOPIC", text: "my topic" }],
        colour: 160,
        previousStatement: "action",
        nextStatement: "action",
        tooltip: "Lock a topic again"
      },
      {
        type: "bot_say_sequence",
        message0: t("block.bot_say_sequence"),
        args0: [
          { type: "field_input", name: "LINE", text: "hello there" },
          { type: "input_value", name: "REF", check: null }
        ],
        colour: 60,
        previousStatement: ACTION,
        nextStatement: ACTION,
        tooltip: "The bot says this, and any sequence blocks below it follow in order"
      }
    ];
  }
  var SlotRefDropdown = class extends Blockly.FieldDropdown {
    doClassValidation_(newValue) {
      return newValue ?? null;
    }
  };
  function slotOptionsFor(block) {
    const target = block.getParent?.() ?? block;
    const names = namesAvailableAt(target);
    if (names.length === 0) {
      const intent = findEnclosingIntent(block);
      if (!intent) {
        return [['(drop me inside a "Bot says" block)', ""]];
      }
      return [["(declare a slot or run Python first)", ""]];
    }
    return names.map((n) => [n, n]);
  }
  function findEnclosingIntent(block) {
    let current = block;
    while (current) {
      if (current.type === "when_utterance") {
        return current;
      }
      current = current.getParent?.() ?? null;
    }
    return null;
  }
  var SCOPE_WRITE_RE = /scope\s*\[\s*["']([a-z_][a-z0-9_]*)["']\s*\]\s*=/;
  function namesAvailableAt(target) {
    const intent = findEnclosingIntent(target);
    if (!intent) {
      return [];
    }
    const names = [];
    let row = intent.getInputTargetBlock?.("UTTERANCES");
    while (row) {
      const slot = row.getInputTargetBlock?.("SLOT");
      if (slot) {
        const name = String(slot.getFieldValue("NAME") ?? "").trim().toLowerCase();
        if (name && !names.includes(name)) {
          names.push(name);
        }
      }
      row = row.nextConnection?.targetBlock() ?? null;
    }
    let action = intent.getInputTargetBlock?.("DO");
    while (action) {
      if (action === target) {
        break;
      }
      if (action.type === "code_block") {
        const code = String(action.getFieldValue("CODE") ?? "");
        const m = code.match(SCOPE_WRITE_RE);
        if (m && !names.includes(m[1])) {
          names.push(m[1]);
        }
      }
      if (action.type === "random_number" && !names.includes("eggsy_random")) {
        names.push("eggsy_random");
      }
      action = action.nextConnection?.targetBlock() ?? null;
    }
    return names;
  }
  var MAX_SLOTS_PER_ROW = 3;
  function listBlockDef(label, colour, tooltip, maxRows, tr) {
    const def = {
      init() {
        this.setColour(colour);
        this.setTooltip(tooltip);
        this.setPreviousStatement(true, ACTION);
        this.setNextStatement(true, ACTION);
        this.rowCount = 1;
        this.addRow(0);
      },
      addRow(i) {
        const input = this.appendValueInput(`ROW${i}_REF`).setCheck(null);
        if (i === 0) {
          input.appendField(label, "HEAD");
        }
        input.appendField(new Blockly.FieldTextInput("hello there"), `ROW${i}_LINE`);
      },
      rebuildRows(count) {
        for (let i = this.rowCount - 1; i >= 0; i--) {
          this.removeInput(`ROW${i}_REF`);
        }
        this.rowCount = Math.max(1, count);
        for (let i = 0; i < this.rowCount; i++) {
          this.addRow(i);
        }
      },
      saveExtraState() {
        return { rowCount: this.rowCount };
      },
      loadExtraState(state) {
        this.rebuildRows(state?.rowCount ?? 1);
      }
    };
    def["customContextMenu"] = function customContextMenu(options) {
      const self = this;
      options.push({
        text: tr("menu.add_line"),
        enabled: self.rowCount < maxRows,
        callback: () => {
          self.addRow(self.rowCount);
          self.rowCount += 1;
        }
      });
      if (self.rowCount > 1) {
        options.push({
          text: tr("menu.remove_line"),
          enabled: true,
          callback: () => {
            self.rowCount -= 1;
            self.removeInput(`ROW${self.rowCount}_REF`);
          }
        });
      }
    };
    return def;
  }
  function registerMultiSlotMixin(locale) {
    const tr = translator(locale);
    const names = ["SLOT", "SLOT_2", "SLOT_3"];
    Blockly.Extensions.registerMixin("multi_slot", {
      saveExtraState() {
        return { slotCount: this.rowCount };
      },
      loadExtraState(state) {
        const target = Math.min(MAX_SLOTS_PER_ROW, Math.max(1, state?.slotCount ?? 1));
        for (const name of names) {
          if (this.getInput(name)) {
            this.removeInput(name);
          }
        }
        for (let i = 0; i < target; i++) {
          this.appendValueInput(names[i]).setCheck("slot");
        }
        this.rowCount = target;
      },
      customContextMenu(options) {
        const self = this;
        options.push({
          text: tr("menu.add_slot"),
          enabled: self.rowCount < MAX_SLOTS_PER_ROW,
          callback: () => {
            self.appendValueInput(names[self.rowCount]).setCheck("slot");
            self.rowCount += 1;
          }
        });
        if (self.rowCount > 1) {
          options.push({
            text: tr("menu.remove_slot"),
            enabled: true,
            callback: () => {
              self.rowCount -= 1;
              self.removeInput(names[self.rowCount]);
            }
          });
        }
      }
    });
  }
  function defineBlocks(locale = "en") {
    const t = translator(locale);
    Blockly.common.defineBlocksWithJsonArray(buildBlockDefs(locale));
    registerMultiSlotMixin(locale);
    Blockly.Blocks["bot_say_alternates"] = listBlockDef(
      t("block.bot_say_alternates").replace(" %1", ""),
      60,
      "The bot says one of these - a random pick each time",
      8,
      t
    );
    Blockly.Blocks["bot_say_order"] = listBlockDef(
      t("block.bot_say_order").replace(" %1", ""),
      60,
      "The bot says all of these, one after another",
      8,
      t
    );
    Blockly.Blocks["slot_ref"] = {
      init() {
        this.appendDummyInput().appendField(t("block.slot_ref_label")).appendField(
          new SlotRefDropdown(
            () => slotOptionsFor(this)
          ),
          "NAME"
        );
        this.setOutput(true, null);
        this.setColour(330);
        this.setTooltip("Say the name the user gave");
      }
    };
  }

  // eggsy/src/generator/eggscript.ts
  var Blockly2 = __toESM(require_blockly_global(), 1);

  // eggsy/src/generator/slug.ts
  function slugifyIntent(text) {
    const words = text.trim().split(/\s+/).filter(Boolean).slice(0, 3);
    const slug = words.join(" ").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
    return slug || "intent";
  }
  var NamePool = class {
    constructor() {
      __publicField(this, "used", /* @__PURE__ */ new Map());
    }
    allocate(base) {
      const count = this.used.get(base) ?? 0;
      this.used.set(base, count + 1);
      return count === 0 ? base : `${base}_${count + 1}`;
    }
  };
  var TopicMap = class {
    constructor() {
      __publicField(this, "byName", /* @__PURE__ */ new Map());
      __publicField(this, "byInt", /* @__PURE__ */ new Map());
    }
    allocate(topic) {
      const key = topic.trim().toLowerCase() || "topic";
      let n = this.byName.get(key);
      if (n === void 0) {
        n = 1 + Math.max(0, ...this.byInt.keys());
        this.byName.set(key, n);
        this.byInt.set(n, key);
      }
      return n;
    }
    /** importer: bind an existing integer to a topic name */
    seed(n, topic) {
      this.byInt.set(n, topic);
      if (!this.byName.has(topic)) {
        this.byName.set(topic, n);
      }
    }
    topicOf(n) {
      return this.byInt.get(n);
    }
    get size() {
      return this.byName.size;
    }
  };

  // eggsy/src/generator/eggscript.ts
  var ORDER_NONE = 99;
  var SLOT_NAME_RE = /^[a-z_][a-z0-9_]*$/;
  var RESERVED = /* @__PURE__ */ new Set(["scope", "session", "lang", "intent", "layer"]);
  var EGGSY_VERSION = "0.1";
  var EGGSCRIPT_VERSION = "0.2";
  var GenerationError = class extends Error {
  };
  var EggscriptGenerator = class extends Blockly2.Generator {
    constructor(name = "Eggscript") {
      super(name);
      __publicField(this, "topics", new TopicMap());
      this.forBlock["bot_say"] = (block) => {
        return "- " + this.speakLine(block, "-") + "\n";
      };
      this.forBlock["bot_say_sequence"] = (block) => {
        return "> " + this.speakLine(block, ">") + "\n";
      };
      this.forBlock["slot_decl"] = (block) => {
        const name2 = (block.getFieldValue("NAME") ?? "").trim().toLowerCase();
        if (!name2 || !SLOT_NAME_RE.test(name2)) {
          throw new GenerationError(
            `Slot names can only use lowercase letters, numbers and _ - got "${name2}"`
          );
        }
        if (RESERVED.has(name2)) {
          throw new GenerationError(`"${name2}" is a reserved word - pick another slot name`);
        }
        const type = block.getFieldValue("TYPE") ?? "str";
        const optional = block.getFieldValue("OPTIONAL") === true || block.getFieldValue("OPTIONAL") === "TRUE";
        const suffix = type === "str" ? "" : `:${type}`;
        return [optional ? `{${name2}${suffix}?}` : `{${name2}${suffix}}`, ORDER_NONE];
      };
      this.forBlock["bot_say_alternates"] = (block) => {
        const host = block;
        let out = "";
        for (let i = 0; i < host.rowCount; i++) {
          out += "- " + this.lineToCode(block, `ROW${i}_LINE`, `ROW${i}_REF`) + "\n";
        }
        return out;
      };
      this.forBlock["bot_say_order"] = (block) => {
        const host = block;
        let out = "";
        for (let i = 0; i < host.rowCount; i++) {
          out += "> " + this.lineToCode(block, `ROW${i}_LINE`, `ROW${i}_REF`) + "\n";
        }
        return out;
      };
      this.forBlock["random_number"] = (block) => {
        const min = Number(block.getFieldValue("MIN") ?? 1);
        const max = Number(block.getFieldValue("MAX") ?? 10);
        if (!Number.isFinite(min) || !Number.isFinite(max) || min > max) {
          throw new GenerationError(
            "The random number block needs a small number first and a bigger one after it."
          );
        }
        const prefix = noBraces(lineText(block.getFieldValue("PREFIX")), "text the bot says");
        return `\`\`\`
scope["eggsy_random"] = random.randint(${min}, ${max})
\`\`\`
- ${prefix} {eggsy_random}
`;
      };
      this.forBlock["code_block"] = (block) => {
        const code = (block.getFieldValue("CODE") ?? "").replace(/\s+/g, " ").trim();
        if (!code) {
          throw new GenerationError('A "Run Python" block is empty - take it out or write code in it.');
        }
        if (code.includes("`")) {
          throw new GenerationError('A "Run Python" block cannot contain backticks - they would break the code box.');
        }
        return "```\n" + code + "\n```\n";
      };
      this.forBlock["enable_layer"] = (block) => {
        return `@enable ${this.topics.allocate(block.getFieldValue("TOPIC"))}
`;
      };
      this.forBlock["disable_layer"] = (block) => {
        return `@disable ${this.topics.allocate(block.getFieldValue("TOPIC"))}
`;
      };
      this.scrub_ = (block, code, thisOnly) => {
        const next = block.nextConnection?.targetBlock();
        if (!next || thisOnly) {
          return code;
        }
        return code + this.blockToCode(next);
      };
      this.init();
    }
    init() {
      this.INDENT = "";
      this.isInitialized = true;
    }
    /** Visual-editor spec 4.4 header. */
    header() {
      return `// generated by Eggsy ${EGGSY_VERSION} for Eggscript ${EGGSCRIPT_VERSION}
// do not edit this file inside Eggsy \u2014 use the visual editor.
`;
    }
    /** Top-level blocks in spec 4.2 order: top-to-bottom, left-to-right. */
    topBlocksSorted(workspace) {
      return workspace.getTopBlocks(true).slice().sort((a, b) => {
        const pa = a.getRelativeToSurfaceXY();
        const pb = b.getRelativeToSurfaceXY();
        const ya = pa?.y ?? 0;
        const yb = pb?.y ?? 0;
        if (ya !== yb) {
          return ya - yb;
        }
        const xa = pa?.x ?? 0;
        const xb = pb?.x ?? 0;
        if (xa !== xb) {
          return xa - xb;
        }
        return a.id < b.id ? -1 : 1;
      });
    }
    /**
     * The About block emits the @ directives. Spec 3.1 fixes their order and
     * says empty fields are omitted. The first About block in workspace order
     * wins; extra ones are ignored (spec: exactly one per script).
     */
    directives(workspace) {
      const about2 = this.topBlocksSorted(workspace).find((b) => b.type === "about_skill");
      if (!about2) {
        return "";
      }
      const fields = [
        ["SKILL_NAME", "@name"],
        ["AUTHOR", "@author"],
        ["EMAIL", "@email"],
        ["LICENSE", "@license"]
      ];
      const lines = [];
      for (const [field, sigil] of fields) {
        const value = about2.getFieldValue(field).trim();
        if (value) {
          lines.push(`${sigil} ${value}`);
        }
      }
      return lines.length ? lines.join("\n") + "\n" : "";
    }
    /** One - or > line: text plus an optional slot reference (spec 9.2). */
    speakLine(block, sigil) {
      return this.lineToCode(block, "LINE", "REF");
    }
    /** Shared line builder for single blocks and list-block rows. */
    lineToCode(block, lineField, refInput) {
      const text = noBraces(lineText(block.getFieldValue(lineField)), "text the bot says");
      const refBlock = block.getInputTargetBlock?.(refInput);
      if (!refBlock) {
        return text;
      }
      if (refBlock.type !== "slot_ref") {
        throw new GenerationError('Only a slot block can go next to a "Bot says" block');
      }
      const name = lineText(refBlock.getFieldValue("NAME")).toLowerCase();
      const declared = this.declaredSlots(block);
      if (!declared.includes(name)) {
        throw new GenerationError(
          `The slot "${name}" is not available here - declare it in a "the user says" row of this part first`
        );
      }
      return `${text} {${name}}`.trim();
    }
    /** Slot names available here (spec 9.5): declared slots + earlier scope writes. */
    declaredSlots(block) {
      return namesAvailableAt(block);
    }
    /** Intent section including its auto-generated name (dedup across file). */
    intentSection(b, names) {
      const name = names.allocate(slugifyIntent(this.firstEmittedRowText(b)));
      return this.intentBlock(b, name);
    }
    /**
     * Spec 3.2 derives the name from the first utterance - in the editor that
     * is the first row that actually emits a line (an empty first row is
     * skipped on emission, so it must not name the intent either).
     */
    firstEmittedRowText(b) {
      let row = b.getInputTargetBlock?.("UTTERANCES");
      while (row) {
        const text = lineText(row.getFieldValue("UTTERANCE"));
        const slot = row.getInputTargetBlock?.("SLOT");
        const emits = text !== "" || !!slot;
        if (emits) {
          return text;
        }
        row = row.nextConnection?.targetBlock() ?? null;
      }
      return "";
    }
    /** Emit one intent section, e.g. "# hello\n+ hello\n- hello there\n". */
    intentBlock(block, intentName) {
      const rows = [];
      let row = block.getInputTargetBlock?.("UTTERANCES");
      while (row) {
        const text = noBraces(lineText(row.getFieldValue("UTTERANCE")), "text the user says");
        let line = text;
        for (const slotInput of ["SLOT", "SLOT_2", "SLOT_3"]) {
          if (!row.getInput?.(slotInput)) {
            continue;
          }
          const slot = row.getInputTargetBlock?.(slotInput);
          if (slot) {
            const code = this.valueToCode(row, slotInput, ORDER_NONE);
            line = code ? `${line} ${code}`.trim() : line;
          }
        }
        if (line) {
          rows.push(`+ ${line}`);
        }
        row = row.nextConnection?.targetBlock() ?? null;
      }
      if (rows.length === 0) {
        throw new GenerationError(
          `A "When the user says" block is empty - every intent needs at least one "the user says" row (visual-editor spec 9.3).`
        );
      }
      const lines = [`# ${intentName}`, ...rows];
      const doStack = block.getInputTargetBlock?.("DO");
      if (doStack) {
        lines.push(this.statementToCode(block, "DO").replace(/\n+$/, ""));
      }
      return lines.join("\n") + "\n";
    }
    /** Full document, byte-exact per spec section 4. */
    workspaceToEggscript(workspace) {
      const names = new NamePool();
      const sections = [];
      const aboutCount = this.topBlocksSorted(workspace).filter(
        (b) => b.type === "about_skill"
      ).length;
      if (aboutCount > 1) {
        throw new GenerationError(
          'Only one "About this skill" block per skill - remove the extra one.'
        );
      }
      for (const b of this.topBlocksSorted(workspace)) {
        if (b.type === "layer_header") {
          const target = b.nextConnection?.targetBlock();
          if (!target || target.type !== "when_utterance") {
            throw new GenerationError(
              '"Only available after" needs a "When the user says" block under it'
            );
          }
          const n = this.topics.allocate(b.getFieldValue("TOPIC"));
          sections.push(`@layer ${n}
` + this.intentSection(target, names));
        } else if (b.type === "when_utterance") {
          sections.push(this.intentSection(b, names));
        } else if (b.type !== "about_skill") {
          throw new GenerationError(
            'This block needs to go inside a "When the user says" block - it does nothing on its own.'
          );
        }
      }
      const intents = sections;
      const parts = [this.header()];
      const dir = this.directives(workspace);
      if (dir) {
        parts.push("\n", dir);
      }
      if (intents.length) {
        parts.push("\n", intents.join("\n"));
      }
      const doc = parts.join("");
      const clean = doc.split("\n").map((l) => l.replace(/\s+$/, "")).join("\n");
      return clean.endsWith("\n") ? clean : clean + "\n";
    }
  };
  function lineText(value) {
    return value.replace(/[\r\n]+/g, " ").trim();
  }
  function noBraces(value, what) {
    if (value.includes("{") || value.includes("}")) {
      throw new GenerationError(
        `Curly braces are made by slot blocks - take the { } out of the ${what}.`
      );
    }
    return value;
  }

  // eggsy/src/importer/eggscriptToBlocks.ts
  var ImportError = class extends Error {
  };
  var HEADER_LINES = [
    (v) => `// generated by Eggsy ${v} for Eggscript 0.2`,
    () => "// do not edit this file inside Eggsy \u2014 use the visual editor."
  ];
  var KNOWN_DIRECTIVES = /* @__PURE__ */ new Set(["name", "author", "email", "license"]);
  function eggscriptToState(text, generator, eggsyVersion = "0.1") {
    const about2 = {};
    const intents = [];
    let current = null;
    let pendingLayer;
    let sawHeader = false;
    const lines = text.split("\n");
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (line === "") {
        continue;
      }
      if (line.startsWith("//")) {
        const headerIdx = i;
        if (!sawHeader && headerIdx === 0 && line === HEADER_LINES[0](eggsyVersion) && lines[1] === HEADER_LINES[1]()) {
          sawHeader = true;
          i++;
          continue;
        }
        throw new ImportError(
          `Comment on line ${i + 1} cannot be shown as blocks - open it in the text IDE instead.`
        );
      }
      if (line.startsWith("@")) {
        const m = line.match(/^@(\w+)\s*(.*)$/);
        if (!m) {
          throw new ImportError(`Cannot read line ${i + 1}: "${line}"`);
        }
        const [, key, value] = m;
        if (KNOWN_DIRECTIVES.has(key)) {
          if (current) {
            throw new ImportError(`"@${key}" after an intent is not supported (line ${i + 1}).`);
          }
          about2[key] = value.trim();
          continue;
        }
        if (key === "layer") {
          const n = parseInt(value, 10);
          if (!Number.isInteger(n) || n < 1) {
            throw new ImportError(`"@layer ${value}" is not a number Eggsy understands (line ${i + 1}).`);
          }
          pendingLayer = n;
          generator.topics.seed(n, `topic ${n}`);
          current = null;
          continue;
        }
        if (key === "enable" || key === "disable") {
          if (!current) {
            throw new ImportError(`"@${key}" must be inside an intent (line ${i + 1}).`);
          }
          const n = parseInt(value, 10);
          if (!Number.isInteger(n) || n < 1) {
            throw new ImportError(`"@${key} ${value}" is not a number Eggsy understands (line ${i + 1}).`);
          }
          generator.topics.seed(n, `topic ${n}`);
          current.actions.push({ kind: key, n });
          continue;
        }
        throw new ImportError(
          `"@${key}" cannot be shown as blocks - open it in the text IDE instead.`
        );
      }
      if (line.startsWith("```")) {
        throw new ImportError(
          "This skill has Python code, which blocks cannot show - open it in the text IDE instead."
        );
      }
      if (line.startsWith("#")) {
        if (current && current.utterances.length === 0 && current.actions.length === 0) {
          throw new ImportError("Two intent names in a row (line " + (i + 1) + ").");
        }
        current = { name: line.slice(1).trim(), layer: pendingLayer, utterances: [], actions: [] };
        pendingLayer = void 0;
        intents.push(current);
        continue;
      }
      if (line.startsWith("+")) {
        if (!current) {
          throw new ImportError(`A "+" line before any intent name (line ${i + 1}).`);
        }
        let raw = line.slice(1).trim();
        const slots = [];
        for (; ; ) {
          const m = raw.match(/\{([a-z_][a-z0-9_]*)(?::(int|float))?(\?)?\}\s*$/);
          if (!m) {
            break;
          }
          if (m[2] === "str") {
            throw new ImportError(
              `Line ${i + 1} spells out "str" - blocks never write it, so they cannot show this file.`
            );
          }
          slots.unshift({
            name: m[1],
            type: m[2] ?? "str",
            optional: m[0].includes("?")
          });
          raw = raw.slice(0, m.index).trim();
        }
        if (slots.length > 3) {
          throw new ImportError(
            `Line ${i + 1} uses more than three slots - split it into two "the user says" rows.`
          );
        }
        if (raw.includes("{") || raw.includes("}")) {
          throw new ImportError(
            `Line ${i + 1} has a slot in the middle - in blocks the slots come last.`
          );
        }
        current.utterances.push({
          text: raw,
          ...slots.length ? { slots } : {}
        });
        continue;
      }
      if (line.startsWith("-") || line.startsWith(">")) {
        if (!current) {
          throw new ImportError(`A "${line[0]}" line before any intent name (line ${i + 1}).`);
        }
        const sigil = line[0];
        const raw = line.slice(1).trim();
        const refs = [...raw.matchAll(/\{([a-z_][a-z0-9_]*)\}/g)];
        if (refs.length > 1) {
          throw new ImportError(`Line ${i + 1} uses more than one slot name - blocks show one.`);
        }
        if (refs.length === 1) {
          const m = refs[0];
          if (raw.slice(m.index + m[0].length).trim() !== "") {
            throw new ImportError(
              `Line ${i + 1} has words after the slot name - in blocks it comes last.`
            );
          }
          current.actions.push({
            kind: sigil === "-" ? "say" : "sequence",
            text: raw.slice(0, m.index).trim(),
            ref: m[1]
          });
        } else {
          current.actions.push({
            kind: sigil === "-" ? "say" : "sequence",
            text: raw
          });
        }
        continue;
      }
      throw new ImportError(`Cannot read line ${i + 1}: "${line}"`);
    }
    const namePool = new NamePool();
    const blocks = [];
    const aboutFields = Object.fromEntries(
      Object.entries(about2).map(([k, v]) => [k === "name" ? "SKILL_NAME" : k.toUpperCase(), v])
    );
    if (Object.keys(aboutFields).length > 0) {
      blocks.push({ type: "about_skill", id: "about", x: 20, y: 20, fields: aboutFields });
    }
    let y = Object.keys(aboutFields).length > 0 ? 200 : 20;
    for (const intent of intents) {
      if (intent.utterances.length === 0) {
        throw new ImportError(`The intent "${intent.name}" has nothing the user says.`);
      }
      const generated = namePool.allocate(slugifyIntent(intent.utterances[0].text));
      if (intent.name !== generated) {
        throw new ImportError(
          `The intent name "${intent.name}" was written by hand - blocks make their own names.`
        );
      }
      const rows = intent.utterances.map((u, idx) => {
        const slotList = u.slots ?? (u.slot ? [u.slot] : []);
        const slotNames = ["SLOT", "SLOT_2", "SLOT_3"];
        const inputs = {};
        for (let si = 0; si < slotList.length; si++) {
          inputs[slotNames[si]] = {
            block: {
              type: "slot_decl",
              fields: {
                NAME: slotList[si].name,
                TYPE: slotList[si].type,
                ...slotList[si].optional ? { OPTIONAL: true } : {}
              }
            }
          };
        }
        const row = {
          type: "utterance_row",
          id: `utt-${slugifyIntent(intent.utterances[0].text)}-${idx}`,
          fields: { UTTERANCE: u.text }
        };
        if (Object.keys(inputs).length > 0) {
          row["inputs"] = inputs;
          if (slotList.length > 1) {
            row["extraState"] = { slotCount: slotList.length };
          }
        }
        return row;
      });
      for (let i2 = rows.length - 2; i2 >= 0; i2--) {
        rows[i2].next = { block: rows[i2 + 1] };
      }
      const doBlocks = [];
      let i = 0;
      while (i < intent.actions.length) {
        const action = intent.actions[i];
        if (action.kind === "enable" || action.kind === "disable") {
          doBlocks.push({
            type: `${action.kind}_layer`,
            id: `${action.kind}-${slugifyIntent(intent.utterances[0].text)}-${i}`,
            fields: { TOPIC: `topic ${action.n}` }
          });
          i += 1;
          continue;
        }
        const group = [];
        while (i < intent.actions.length && intent.actions[i].kind === action.kind) {
          group.push(intent.actions[i]);
          i += 1;
        }
        const single = group.length === 1 && action.kind === "say" && !group[0].ref;
        const fields = {};
        const inputs = {};
        group.forEach((g, gi) => {
          fields[`ROW${gi}_LINE`] = g.text ?? "";
          if (g.ref) {
            inputs[`ROW${gi}_REF`] = {
              block: { type: "slot_ref", fields: { NAME: g.ref } }
            };
          }
        });
        if (single) {
          doBlocks.push({
            type: "bot_say",
            id: `say-${slugifyIntent(intent.utterances[0].text)}-${doBlocks.length}`,
            fields: { LINE: group[0].text },
            ...group[0].ref ? { inputs: { REF: { block: { type: "slot_ref", fields: { NAME: group[0].ref } } } } } : {}
          });
        } else {
          doBlocks.push({
            type: action.kind === "say" ? "bot_say_alternates" : "bot_say_order",
            id: `${action.kind}-${slugifyIntent(intent.utterances[0].text)}-${doBlocks.length}`,
            extraState: { rowCount: group.length },
            fields,
            ...Object.keys(inputs).length ? { inputs } : {}
          });
        }
      }
      for (let i2 = doBlocks.length - 2; i2 >= 0; i2--) {
        doBlocks[i2].next = { block: doBlocks[i2 + 1] };
      }
      const whenBlock = {
        type: "when_utterance",
        id: `when-${slugifyIntent(intent.utterances[0].text)}`,
        x: 20,
        y,
        inputs: {
          UTTERANCES: { block: rows[0] },
          ...doBlocks.length ? { DO: { block: doBlocks[0] } } : {}
        }
      };
      if (intent.layer !== void 0) {
        blocks.push({
          type: "layer_header",
          id: `layer-${slugifyIntent(intent.utterances[0].text)}`,
          x: 20,
          y,
          fields: { TOPIC: `topic ${intent.layer}` },
          next: { block: whenBlock }
        });
      } else {
        blocks.push(whenBlock);
      }
      y += 250;
    }
    return { blocks: { blocks } };
  }

  // eggsy/src/ui/starters.ts
  var about = (name) => ({
    type: "about_skill",
    id: "about",
    x: 20,
    y: 20,
    fields: { SKILL_NAME: name }
  });
  var when = (id, y, opts) => {
    const w = {
      type: "when_utterance",
      id,
      x: 20,
      y,
      inputs: {
        UTTERANCES: {
          block: {
            type: "utterance_row",
            id: `utt-${id}`,
            fields: { UTTERANCE: opts.utterance },
            ...opts.slot ? {
              inputs: {
                SLOT: {
                  block: {
                    type: "slot_decl",
                    id: `slot-${id}`,
                    fields: {
                      NAME: opts.slot.name,
                      TYPE: opts.slot.type ?? "str",
                      ...opts.slot.optional ? { OPTIONAL: true } : {}
                    }
                  }
                }
              }
            } : {}
          }
        },
        DO: { block: opts.actions[0] }
      }
    };
    if (opts.layer) {
      return {
        type: "layer_header",
        id: `layer-${id}`,
        x: 20,
        y,
        fields: { TOPIC: opts.layer },
        next: { block: w }
      };
    }
    return w;
  };
  var chain = (blocks) => {
    for (let i = blocks.length - 2; i >= 0; i--) {
      blocks[i].next = { block: blocks[i + 1] };
    }
    return blocks;
  };
  var say = (id, line, ref) => ({
    type: "bot_say",
    id,
    fields: { LINE: line },
    ...ref ? { inputs: { REF: { block: { type: "slot_ref", id: `ref-${id}`, fields: { NAME: ref } } } } } : {}
  });
  var STARTERS = [
    {
      id: "say-hello",
      title: { en: "Say hello", pt: "Dizer ol\xE1" },
      state: {
        blocks: {
          blocks: [
            about("say hello"),
            when("when-hello", 200, {
              utterance: "hello",
              actions: [say("say-hello", "hello there")]
            })
          ]
        }
      },
      tour: [
        { blockId: "about", caption: { en: "This block tells everyone whose skill this is.", pt: "Este bloco diz de quem \xE9 esta skill." } },
        { blockId: "when-hello", caption: { en: 'When someone says "hello"...', pt: 'Quando algu\xE9m diz "ol\xE1"...' } },
        { blockId: "utt-when-hello", caption: { en: "...the skill listens for this.", pt: "...a skill ouve isto." } },
        { blockId: "say-hello", caption: { en: "...the bot answers with this block. Try it on the right!", pt: "...o bot responde com este bloco. Experimenta \xE0 direita!" } }
      ]
    },
    {
      id: "echo-my-name",
      title: { en: "Echo my name", pt: "Repetir o meu nome" },
      state: {
        blocks: {
          blocks: [
            about("echo my name"),
            when("when-name", 200, {
              utterance: "my name is",
              slot: { name: "name" },
              actions: [say("say-name", "nice to meet you", "name")]
            })
          ]
        }
      },
      tour: [
        { blockId: "slot-when-name", caption: { en: "This slot catches the name the kid types.", pt: "Este slot apanha o nome que a crian\xE7a disser." } },
        { blockId: "ref-say-name", caption: { en: "And the bot says the name back.", pt: "E o bot diz o nome de volta." } }
      ]
    },
    {
      id: "count-to-five",
      title: { en: "Count to five", pt: "Contar at\xE9 cinco" },
      state: {
        blocks: {
          blocks: [
            about("count to five"),
            when("when-count", 200, {
              utterance: "count to five",
              actions: [{
                type: "bot_say_order",
                id: "order",
                extraState: { rowCount: 5 },
                fields: {
                  ROW0_LINE: "one",
                  ROW1_LINE: "two",
                  ROW2_LINE: "three",
                  ROW3_LINE: "four",
                  ROW4_LINE: "five"
                }
              }]
            })
          ]
        }
      },
      tour: [
        { blockId: "when-count", caption: { en: '"In order" blocks speak one after another.', pt: 'Os blocos "por ordem" falam um depois do outro.' } }
      ]
    },
    {
      id: "about-animals",
      title: { en: "Tell me about animals", pt: "Fala-me de animais" },
      state: {
        blocks: {
          blocks: [
            about("tell me about animals"),
            when("when-dogs", 200, {
              utterance: "tell me about dogs",
              actions: chain([
                say("say-woof", "woof woof"),
                { type: "enable_layer", id: "en1", fields: { TOPIC: "cats" } }
              ])
            }),
            when("when-cats", 420, {
              utterance: "tell me about cats",
              actions: [say("say-meow", "meow")],
              layer: "cats"
            })
          ]
        }
      },
      tour: [
        { blockId: "when-dogs", caption: { en: "The first intent is always unlocked.", pt: "A primeira parte est\xE1 sempre desbloqueada." } },
        { blockId: "en1", caption: { en: "Answering it unlocks a hidden topic...", pt: "Responder desbloqueia um t\xF3pico escondido..." } },
        { blockId: "layer-when-cats", caption: { en: "...the cats question, locked behind it!", pt: "...a pergunta dos gatos, atr\xE1s dele!" } }
      ]
    },
    {
      id: "weather",
      title: { en: "What's the weather?", pt: "Como est\xE1 o tempo?" },
      state: {
        blocks: {
          blocks: [
            about("weather"),
            when("when-weather", 200, {
              utterance: "what is the weather in",
              slot: { name: "days", type: "int", optional: true },
              actions: [say("say-weather", "let me think", "days")]
            })
          ]
        }
      },
      tour: [
        { blockId: "slot-when-weather", caption: { en: 'A "number" slot only catches numbers.', pt: 'Um slot "n\xFAmero" s\xF3 apanha n\xFAmeros.' } }
      ]
    }
  ];
  return __toCommonJS(entry_exports);
})();
