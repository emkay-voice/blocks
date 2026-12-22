// Emkay Blocks: from blocks to a normal OpenVoiceOS skill.
//
//   EmkayGenerator.skill(workspace, project) -> {
//     name, module, className, skillId,
//     files:    {"path/in/repository": text}   the whole repository (download)
//     package:  {"path/in/package": text}      the skill package (Emkay's "load")
//     requirements: ["pkg"]                    what your own blocks need
//     problems: [{key, lang?}]                  what is missing (a text key), for the page to say
//   }
//
// project: {title, author, langs: ["da-DK", "en-US"], lang: the one being edited,
//           myBlocks: the blocks you made (blocks/core.js, defineMyBlocks)}
//
// A "when someone says" block becomes an @intent_handler and its sentences a
// .intent file per language; every "say"/"ask" becomes a .dialog file per
// language. Blocks lying loose (not in a "when someone says") are left out.
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./blocks/core.js"));
  else root.EmkayGenerator = factory(root.EmkayBlocks);
})(typeof self !== "undefined" ? self : this, function (EB) {
  "use strict";

  /** "Dage til jul!" -> "dage-til-jul" (ASCII, for names and files). */
  function slug(s) {
    return String(s || "").toLowerCase()
      .replace(/æ/g, "ae").replace(/ø/g, "oe").replace(/å/g, "aa").replace(/ß/g, "ss")
      .normalize("NFD").replace(/[̀-ͯ]/g, "")
      .replace(/\{[^}]*\}/g, " ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  }

  function names(project) {
    const base = slug(project.title) || "my-skill";
    let name = `ovos-skill-${base.replace(/^ovos-skill-/, "")}`;
    let owner = slug(project.author) || "blocks";
    // a skill opened as blocks keeps its id (#8): in Emkay it takes the place of the installed one
    const kept = String(project.skillId || "").match(/^([a-z0-9_-]+)\.([a-z0-9_-]+)$/i);
    if (kept) [name, owner] = [kept[1].toLowerCase(), kept[2].toLowerCase()];
    const module = name.replace(/-/g, "_");
    const className = base.split("-").filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join("")
      .replace(/^[0-9]/, "S$&") + "Skill";
    return { name, module, className, owner, skillId: `${name}.${owner}` };
  }

  // What OVOSSkill itself has (ovos-workshop): a variable must not take one of these.
  const SKILL_HAS = new Set("acknowledge add_event alphanumeric_skill_id ask_selection ask_yesno audio_service bind bus can_stop cancel_all_repeating_events cancel_scheduled_event core_lang date_format default_shutdown detach dialog_renderer disable_intent enable_intent enclosure event_scheduler events file_system find_resource get_intro_message get_response get_scheduled_event_status gui initialize intent_layers intent_service is_fully_initialized lang lang_detector load_data_files load_dialog_files load_lang load_regex_files load_vocab_files location location_pretty location_timezone log name native_langs network_requirements play_audio private_settings register_entity_file register_homescreen_app register_intent register_intent_file register_intent_layer register_regex register_resting_screen register_vocabulary reload_skill remove_context remove_cross_skill_context remove_event remove_voc res_dir resources root_dir runtime_requirements schedule_event schedule_repeating_event secondary_langs send_stop_signal set_context set_cross_skill_context settings settings_change_callback settings_path shutdown skill_id speak speak_dialog status stop stop_session system_unit time_format translator update_scheduled_event voc_list voc_match voc_match_cache config_core converse message self skill".split(" "));

  /**
   * Variables belong to the skill (emkay-voice/blocks#10): a variable "point"
   * is self.point, there between sentences while the skill runs – what you'd
   * write in Emkay Code too. Your own blocks see it as skill.point.
   * A name the skill has already (lang, name, settings …) gets a "_".
   */
  function varAttr(name) {
    return SKILL_HAS.has(name) || name.startsWith("handle_") || name.startsWith("_") ? name.replace(/^_+/, "") + "_" : name;
  }
  /** Blockly's variable names as the skill's: self.<name>, while fn runs. */
  function withSkillVars(gen, fn) {
    const own = Object.prototype.hasOwnProperty.call(gen, "getVariableName") ? gen.getVariableName : null;
    const plain = gen.getVariableName.bind(gen);
    gen.getVariableName = (id) => `self.${varAttr(plain(id))}`;
    try { return fn(); } finally { if (own) gen.getVariableName = own; else delete gen.getVariableName; }
  }
  /** The workspace's variables: [{name: as in the blocks, attr: on the skill}] – the editor uses them. */
  function variables(python, workspace) {
    const gen = python.pythonGenerator;
    gen.init(workspace);
    return (workspace.getVariableMap ? workspace.getVariableMap().getAllVariables() : workspace.getAllVariables())
      .map((v) => ({ name: v.name, attr: varAttr(gen.getVariableName(v.getId())) }));
  }

  // Where a skill should run (emkay-voice/blocks#66), from its blocks. With
  // the home lent between devices, what is said never leaves the Emkay it was
  // said to, so a skill that answers what you say runs on the Emkays; one
  // that starts by itself is best in the house – always on, and only one of
  // it; and one that shows something or uses the device needs an Emkay.
  const AUTO = new Set(["on_start", "every_day", "every_minutes", "on_date", "on_message", "when_home", "when_home_reading",
    "when_ha", "when_mqtt", "when_setting_changed", "every_sun", "when_plans_changed", "when_online", "when_teacher_done"].map((s) => `emkay_${s}`));
  const VOICE = new Set(["when_said", "when_asked", "when_asked_any", "when_not_understood", "when_not_understood_any",
    "when_talking", "when_play", "read", "station", "featured"].map((s) => `emkay_${s}`));
  const SCREEN = new Set(["show_text", "show_picture", "show_emoji", "own_picture", "show_list", "show_titled", "show_table",
    "show_done", "show_busy", "show_countdown", "show_clock", "attention", "when_attention_tapped", "attention_clear",
    "clear_screen", "face", "own_face", "camera_show", "when_sensor", "sensor", "volume_set", "volume_change", "volume",
    "ask", "ask_choice", "when_emkay", "face_expression", "keep_awake", "when_note_played", "face_parts", "face_colours",
    "face_steps", "face_picker", "face_now", "face_mine", "page", "page_heading", "page_text", "page_big", "page_picture", "page_list",
    "page_button", "page_row"].map((s) => `emkay_${s}`));
  const SPEAKS = new Set(["say", "say_one_of", "spelled", "pause", "sing", "note", "drum", "sound", "own_sound", "jam",
    "say_speed", "background_music", "teacher_start"]
    .map((s) => `emkay_${s}`));
  // home blocks where an empty name is "the room this Emkay stands in"
  const HERE = new Set(["home_turn", "home_set", "home_change", "home_color", "home_is_on", "home_reading"].map((s) => `emkay_${s}`));

  /**
   * What kind of skill the blocks make, for where it should go:
   * {voice: answers what is said, auto: starts by itself, device: shows something or uses the
   *  Emkay's screen, microphone or sensors, speaks: says or plays something, home: uses the home}.
   */
  function place(workspace) {
    const all = workspace.getAllBlocks(false).filter((b) => b.isEnabled());
    const has = (set) => all.some((b) => set.has(b.type));
    return { voice: has(VOICE), auto: has(AUTO), device: has(SCREEN), speaks: has(SPEAKS),
             home: all.some((b) => b.type.startsWith("emkay_home_") || b.type.startsWith("emkay_when_home") || b.type === "emkay_when_ha") };
  }
  /** Advice for sending a skill to "house" or to an "emkay": text keys (ui.place.*), [] when it fits. */
  function advice(p, to) {
    if (to === "house") {
      return [...(p.voice ? ["ui.place.voice_in_house"] : []), ...(p.device ? ["ui.place.device_in_house"] : []),
              ...(p.auto && p.speaks ? ["ui.place.quiet_in_house"] : [])];
    }
    return p.auto && !p.voice && !p.device ? ["ui.place.auto_on_emkay"] : [];
  }

  /** A starter's comment (right-click → Add comment) as the docstring of its method. */
  function docstring(block, gen) {
    const text = String((block.getCommentText && block.getCommentText()) || "").trim();
    if (!text) return "";
    const lines = text.replace(/\\/g, "\\\\").replace(/"""/g, "'''").split("\n");
    return lines.length === 1 ? `${gen.INDENT}"""${lines[0]}"""\n`
      : `${gen.INDENT}"""${lines.map((l, i) => (i ? gen.INDENT + l : l)).join("\n")}\n${gen.INDENT}"""\n`;
  }

  /** @param {object} python Blockly's python module; @param workspace a Blockly workspace */
  function skill(python, workspace, project) {
    return withSkillVars(python.pythonGenerator, () => build(python, workspace, project));
  }
  function build(python, workspace, project) {
    const gen = python.pythonGenerator;
    const langs = project.langs && project.langs.length ? project.langs : ["en-US"];
    const n = names(project);
    const problems = [];
    const dialogs = {};     // name -> {lang: [lines]}
    const intents = [];     // {name, lines: {lang: [lines]}, code}
    const counts = {};

    EB.state.lang = project.lang || langs[0];
    EB.state.langs = langs;
    EB.state.dialog = (block, kind, lineBlocks) => {
      counts[kind] = (counts[kind] || 0) + 1;
      const name = `${kind}_${counts[kind]}`;
      dialogs[name] = {};
      for (const lang of langs) {
        dialogs[name][lang] = lineBlocks.map((b) => (EB.texts(b)[lang] || "").trim()).filter(Boolean);
      }
      return name;
    };

    // methods of the skill that blocks make (a timer's, a starter's): {name, code}
    const methods = [], initLines = [];
    EB.state.method = (base, body) => {
      let name = `_${base}`, i = 1;
      while (methods.some((m) => m.name === name)) name = `_${base}_${++i}`;
      methods.push({ name, code: gen.prefixLines(body.trim() ? body : `${gen.INDENT}pass\n`, gen.INDENT) });
      return name;
    };
    gen.INDENT = "    ";
    gen.init(workspace);
    const used = new Set();
    const hats = workspace.getTopBlocks(true).filter((b) => b.type === "emkay_when_said" && b.isEnabled());
    // blocks that make the skill another kind too (#1): one that answers questions,
    // one for when nobody understood, one with something to play – each type builds its part
    const kinds = new Map();
    for (const b of workspace.getTopBlocks(true)) {
      if (b.isEnabled() && EB.blocks.get(b.type)?.skill) kinds.set(b.type, [...(kinds.get(b.type) || []), b]);
    }
    // the other starters: every day at, every few minutes, when Emkay starts (#1)
    const starters = workspace.getTopBlocks(true).filter((b) => b.isEnabled() && EB.blocks.get(b.type)?.hat);
    if (!hats.length && !starters.length && !kinds.size) problems.push({ key: "ui.problem.no_when" });
    const need = (key, code) => { gen.definitions_[key] = code; };
    // what each top block becomes, for Show its Python on one that has no Python of its own
    const sections = {};
    for (const s of starters) {
      const hat = EB.blocks.get(s.type).hat;
      const guard = hat.guard ? hat.guard(s, need) : "";
      const name = EB.state.method(s.type.replace(/^emkay_/, ""), docstring(s, gen) + guard + gen.statementToCode(s, "DO"));
      const init = hat.init(s, name, need);
      initLines.push(...init);
      const m = methods.find((x) => x.name === name);
      sections[s.id] = ["    def initialize(self):", ...init.map((l) => `        ${l}`), "",
                        `    def ${name}(self, message=None):`, m.code.replace(/\n$/, "")].join("\n");
    }
    // an empty home name is the room the Emkay stands in – a skill that starts by itself stands in no room (#66)
    if (starters.some((s) => AUTO.has(s.type) && s.getDescendants(false).some((b) => HERE.has(b.type) && b.isEnabled() &&
        !String(b.getFieldValue("NAME") || "").trim()))) problems.push({ key: "ui.problem.home_here" });
    for (const hat of hats) {
      const sentences = EB.chain(hat, "SENTENCES");
      const lines = {};
      for (const lang of langs) lines[lang] = sentences.map((b) => (EB.texts(b)[lang] || "").trim()).filter(Boolean);
      // named in English when there is English, as OpenVoiceOS' own skills are
      const first = ["en-US", ...langs].map((l) => lines[l]?.[0]).find(Boolean) || "";
      // at most 32 characters, cut between words
      let name = slug(first).replace(/-/g, "_");
      if (name.length > 32) name = name.slice(0, 33).replace(/_[^_]*$/, "");
      name = name || "intent";
      while (used.has(name)) name += "_2";
      used.add(name);
      if (!sentences.length) problems.push({ key: "ui.problem.no_sentences" });
      let body = docstring(hat, gen) + gen.statementToCode(hat, "DO");
      if (!body.trim()) body = `${gen.INDENT}pass\n`;
      intents.push({ name, lines, code: gen.prefixLines(body, gen.INDENT) });
      sections[hat.id] = [`    @intent_handler("${name}.intent")`, `    def handle_${name}(self, message):`,
                          gen.prefixLines(body, gen.INDENT).replace(/\n$/, "")].join("\n");
    }

    const k = {
      gen, langs, problems, need, slug,
      texts: (b) => EB.texts(b), chain: EB.chain,
      method: (base, body) => EB.state.method(base, body),
      dialog: (b, kind, lines) => EB.state.dialog(b, kind, lines),
      // per language, the texts of these blocks: {lang: [lines]}
      lines: (list) => Object.fromEntries(langs.map((l) => [l, list.map((b) => (EB.texts(b)[l] || "").trim()).filter(Boolean)])),
      // {"name": self.name} for the variables among these blocks' {placeholders}
      vars(list) {
        const ws = workspace;
        const parts = EB.placeholders(list).map((p) => [p, ws.getVariableMap ? ws.getVariableMap().getVariable(p) : ws.getVariable(p)])
          .filter(([, v]) => v).map(([p, v]) => `${JSON.stringify(p)}: ${gen.getVariableName(v.getId())}`);
        return `{${parts.join(", ")}}`;
      },
    };
    const parts = [...kinds].map(([type, list]) => EB.blocks.get(type).skill.build(list, k));
    // two parts that do something as the skill closes (something to read, and "when the skill closes",
    // emkay-voice/blocks#23): one shutdown() with both, OVOSSkill's own (super()) last
    const closing = parts.flatMap((p) => (p.members || []).filter((m) => m.startsWith("    def shutdown(self")).map((m) => [p, m]));
    if (closing.length > 1) {
      const lines = closing.flatMap(([, m]) => m.split("\n").slice(1).filter((l) => !/^\s+"""/.test(l)));
      const merged = ["    def shutdown(self, message=None):", '        """The skill closes: Emkay stops, or the skill is changed or removed."""',
        ...lines.filter((l) => !/super\(\)\.shutdown\(\)/.test(l) && l.trim() !== "pass"),
        ...(lines.some((l) => /super\(\)\.shutdown\(\)/.test(l)) ? ["        super().shutdown()"] : [])].join("\n");
      closing.forEach(([p, m], i) => { p.members = p.members.flatMap((x) => (x !== m ? [x] : i ? [] : [merged])); });
    }
    // two kinds that answer questions (fixed questions, and the skill's own answers – #29): one common
    // query, which asks each and gives the surest answer
    const asking = parts.flatMap((p) => (p.members || []).filter((m) => m.startsWith("    @common_query()")).map((m) => [p, m]));
    if (asking.length > 1) {
      asking.forEach(([p, m], i) => {
        const own = m.replace("    @common_query()\n", "").replace("def match_common_query(", `def _answers_${i + 1}(`);
        p.members = p.members.map((x) => (x === m ? own : x));
      });
      asking[0][0].members.push(`    @common_query()
    def match_common_query(self, phrase, lang):
        """Someone asked something: the surest of our answers, or None if it isn't ours."""
        found = [a for a in (${asking.map((_, i) => `self._answers_${i + 1}(phrase, lang)`).join(", ")}) if a]
        return max(found, key=lambda a: a[1]) if found else None`);
    }
    // parts that both set the skill up (__init__: what kinds of media it plays, #36): the one that takes the
    // most; the same helper at the top only once
    const inits = parts.filter((p) => (p.init || []).some((x) => x.includes("def __init__(")));
    if (inits.length > 1) {
      const keep = inits.reduce((a, b) => (b.init.join("").length > a.init.join("").length ? b : a));
      for (const p of inits) if (p !== keep) p.init = p.init.filter((x) => !x.includes("def __init__("));
    }
    const tops = new Set();
    for (const p of parts) p.top = (p.top || []).filter((x) => !tops.has(x) && tops.add(x));
    [...kinds].forEach(([, list], i) => {
      const p = parts[i];
      const text = [...(p.top || []), ...(p.init || []),
                    ...(p.initialize?.length ? ["    def initialize(self):", ...p.initialize.map((l) => `        ${l}`)] : []),
                    ...(p.members || [])].join("\n\n");
      for (const b of list) sections[b.id] = text;
    });
    const lists = {};   // name -> {lang: [lines]}: a file of lines per language (.voc, .list)
    for (const p of parts) Object.assign(lists, p.lists || {});
    for (const p of parts) initLines.push(...(p.initialize || []));

    // what is missing in which language
    for (const lang of langs) {
      const missing = intents.some((i) => !i.lines[lang].length) ||
        Object.values(dialogs).some((d) => !d[lang].length) ||
        Object.values(lists).some((d) => !d[lang].length);
      if (missing) problems.push({ key: "ui.problem.missing_lang", lang });
    }

    // the variables the blocks use (self.<name>), set up when the skill starts
    const vars = (workspace.getVariableMap ? workspace.getVariableMap().getAllVariables() : workspace.getAllVariables())
      .map((v) => gen.getVariableName(v.getId()))
      .filter((v) => [...intents, ...methods, ...parts.map((p) => ({ code: (p.members || []).join("\n") }))].some((i) => i.code.includes(v)));

    // imports first, then helpers; Blockly's own "x = None" for variables is not wanted at the top
    // a block's package (ctx.need("pip_<name>", "<pip name>")) goes into the requirements, not the Python
    const blockPkgs = Object.entries(gen.definitions_ || {}).filter(([k]) => k.startsWith("pip_")).map(([, v]) => v);
    const defs = Object.entries(gen.definitions_ || {}).filter(([k]) => k !== "variables" && !k.startsWith("pip_")).map(([, v]) => v);
    const imports = defs.filter((d) => /^(import|from) /.test(d));
    const helpers = defs.filter((d) => !/^(import|from) /.test(d));

    // the kind of skill: OVOSSkill, or one that is also a fallback and/or plays things
    const bases = [...new Set(parts.map((p) => p.base).filter(Boolean))];
    const baseImports = { FallbackSkill: "from ovos_workshop.skills.fallback import FallbackSkill",
      OVOSCommonPlaybackSkill: "from ovos_workshop.skills.common_play import OVOSCommonPlaybackSkill",
      ConversationalSkill: EB.CONVERSE_BASE };
    const py = [
      `# ${project.title || n.name} – made with Emkay Blocks (https://blocks.emkay.ai).`,
      "# The blocks are in blocks.json in the repository; open it in Emkay Blocks to change them.",
      ...[...new Set([...imports, ...parts.flatMap((p) => p.imports || [])])].sort(),
      ...(intents.length ? ["from ovos_workshop.decorators import intent_handler"] : []),
      ...(bases.length ? bases.map((b) => baseImports[b]) : ["from ovos_workshop.skills import OVOSSkill"]),
      "",
      ...helpers.flatMap((h) => ["", h, ""]),
      ...parts.flatMap((p) => (p.top || []).flatMap((h) => ["", h, ""])),
      "",
      `class ${n.className}(${bases.length ? bases.join(", ") : "OVOSSkill"}):`,
      ...parts.flatMap((p) => p.init ? [...p.init, ""] : []),
      ...(vars.length || initLines.length ? [
        "    def initialize(self):",
        ...(vars.length ? ["        # the skill's variables: there between sentences while the skill runs",
                           ...vars.map((v) => `        ${v} = None`)] : []),
        ...initLines.map((l) => `        ${l}`),
        "",
      ] : []),
      ...(intents.length || vars.length || initLines.length || methods.length || parts.length ? [] : ["    pass", ""]),
      ...parts.flatMap((p) => (p.members || []).flatMap((m) => [m, ""])),
      ...intents.flatMap((i) => [
        `    @intent_handler("${i.name}.intent")`,
        `    def handle_${i.name}(self, message):`,
        i.code.replace(/\n$/, ""),
        "",
      ]),
      ...methods.flatMap((m) => [
        `    def ${m.name}(self, message=None):`,
        m.code.replace(/\n$/, ""),
        "",
      ]),
    ].join("\n").replace(/\n{4,}/g, "\n\n\n");

    const pkg = { "__init__.py": py };
    // a picture or a sound block names one of yours, or the skill can't find it
    const mediaNames = new Set((project.media || []).map((m) => m.name));
    for (const b of workspace.getAllBlocks(false)) {
      if (["emkay_own_picture", "emkay_own_sound"].includes(b.type) && b.isEnabled() && !mediaNames.has(b.getFieldValue("NAME"))) {
        problems.push({ key: "ui.problem.media_missing" });
        break;
      }
    }
    // *give Emkay my face* names one of the skill's own faces (*my own face*), or it can't be found
    const faces = new Set(workspace.getAllBlocks(false).filter((b) => b.type === "emkay_face_pack" && b.isEnabled())
      .map((b) => EB.facePackSlug(b.getFieldValue("NAME"))));
    if (workspace.getAllBlocks(false).some((b) => b.type === "emkay_face_mine" && b.isEnabled() && !faces.has(EB.facePackSlug(b.getFieldValue("NAME"))))) {
      problems.push({ key: "ui.problem.face_missing" });
    }
    // your own pictures and sounds (#2, #3): text, base64, so every way a skill travels keeps them
    for (const m of project.media || []) {
      if (m.data) pkg[`media/${m.name}.b64`] = String(m.data).replace(/(.{76})/g, "$1\n").replace(/\n?$/, "\n");
    }
    // a part's own files (settingsmeta.json, controlpanel.json …)
    for (const p of parts) Object.assign(pkg, p.files || {});
    // files that came with a skill opened as blocks (#8): what its Python uses, as they were
    for (const [p, text] of Object.entries(project.extraFiles || {})) if (!(p in pkg)) pkg[p] = text;
    // your own blocks made of blocks (their Define, #34): the function is made from the blocks inside –
    // blocks write self., so the skill is self too; what they need imported comes first
    const made = {}, madeHelpers = new Map();
    for (const d of workspace.getTopBlocks(true).filter((b) => b.type === "emkay_define" && b.isEnabled())) {
      let id = null;
      try { id = JSON.parse(d.data || "{}").id; } catch {}
      if (!id) continue;
      const before = new Set(Object.keys(gen.definitions_ || {}));
      const body = gen.statementToCode(d, "DO").split("\n").map((l) => l.replace(/^ {4}/, "")).join("\n").replace(/\s+$/, "");
      // an import another block needed already is in the skill's Python, not in my_blocks.py: when the body uses it, it comes here too
      const names = (v) => v.replace(/^from \S+ import |^import /, "").split(/,\s*/).map((n) => n.split(" as ").pop().trim());
      const imports = Object.entries(gen.definitions_ || {}).map(([k, v]) => [k, String(v)])
        .filter(([k, v]) => /^(import|from) /.test(v) && (!before.has(k) || names(v).some((n) => new RegExp(`(^|[^\\w.])${n}\\b`).test(body))))
        .map(([, v]) => v);
      made[id] = ["self = skill   # the blocks inside write self.", ...imports, body || "pass"].join("\n");
      // Blocks' function blocks inside it (show, wait …) call a function at the top of the skill's Python:
      // my_blocks.py has its own copy (#44)
      for (const [, v] of Object.entries(gen.definitions_ || {})) {
        const m = String(v).match(/^def (_\w+)\(/);
        if (m && new RegExp(`\\b${m[1]}\\(self\\b`).test(body)) madeHelpers.set(m[1], String(v));
      }
      sections[d.id] = made[id];
    }
    // your own blocks (emkay-voice/blocks#6): plain functions in my_blocks.py
    const mine = (project.myBlocks || []).map((b) => (made[b.id] ? { ...b, code: made[b.id] } : b));
    if (mine.length) {
      pkg["my_blocks.py"] = [
        `"""${(project.title || n.name).replace(/"/g, "'")} – your own blocks, made in Emkay Blocks.`,
        "",
        "Each block is a function: `skill` is the skill (skill.speak(...), skill.settings,",
        'skill.gui), the rest are the block\'s inputs. A block that gives a value returns it."""',
        "",
        // one made of blocks calls the others as the skill does: my_blocks.x(self, …)
        ...(Object.keys(made).length ? ["from . import my_blocks", ""] : []),
        // … and what those need imported (_next_time: now_local, timedelta)
        ...Object.values(gen.definitions_ || {}).map(String).filter((d) => /^(import|from) /.test(d) &&
          d.replace(/^from \S+ import |^import /, "").split(/,\s*/).map((n) => n.split(" as ").pop().trim())
            .some((n) => [...madeHelpers.values()].some((h) => new RegExp(`\\b${n}\\b`).test(h)))),
        ...[...madeHelpers.values()].flatMap((h) => ["", h, ""]),
        ...mine.map((b) => "\n" + EB.myBlockPython(b)),
      ].join("\n");
    }
    const requirements = [...new Set([...blockPkgs, ...mine.flatMap((b) => b.packages || [])].map((x) => String(x).trim()).filter(Boolean))];
    // lines that come with Blocks (the home can't be reached …), in every language of the skill
    const ALL = EB.allTexts, en = ALL["en-us"] || {};
    for (const [name, key] of EB.skillDialogs) {
      if (!py.includes(`"${name}"`)) continue;
      dialogs[name] = Object.fromEntries(langs.map((l) => [l, [String(ALL[l.toLowerCase()]?.[key] ?? en[key] ?? "").trim()].filter(Boolean)]));
    }
    const examplesIn = {};   // skill.json's examples per language, for the golden utterances below
    for (const lang of langs) {
      for (const i of intents) if (i.lines[lang].length) pkg[`locale/${lang}/${i.name}.intent`] = i.lines[lang].join("\n") + "\n";
      for (const [name, d] of Object.entries(dialogs)) if (d[lang].length) pkg[`locale/${lang}/${name}.dialog`] = d[lang].join("\n") + "\n";
      for (const [name, d] of Object.entries(lists)) if (d[lang].length) pkg[`locale/${lang}/${name}`] = d[lang].join("\n") + "\n";
      // what the store and the control panel show: About the skill, else made from the blocks
      const about = aboutIn(project, lang);
      const examples = about.examples.length ? about.examples
        : [...intents.map((i) => i.lines[lang][0]), ...parts.flatMap((p) => p.examples?.[lang] || [])].filter(Boolean);
      examplesIn[lang] = examples;
      pkg[`locale/${lang}/skill.json`] = JSON.stringify({
        name: about.name || project.title || n.name, description: about.description || project.description || "", examples,
        icon: "icon.svg",
      }, null, 2) + "\n";
    }

    const files = {};
    for (const [p, text] of Object.entries(pkg)) files[`${n.module}/${p}`] = text;
    files["pyproject.toml"] = pyproject(n, project, requirements);
    // README: your own (About the skill), else one made from the blocks
    const madeReadme = readme(n, project, intents, langs);
    files["README.md"] = String(project.readme || "").trim() ? project.readme.replace(/\s*$/, "\n") : madeReadme;
    // the icon chosen under About the skill (#70) – else a stand-in: the skill's first letter in a dashed frame
    files["icon.svg"] = chosenIcon(project.icon) || standInIcon(project.title || n.name);
    files[".gitignore"] = "__pycache__/\n*.egg-info/\nbuild/\ndist/\n";
    // VS Code (and vscode.dev) offers Emkay Code when the folder is opened
    files[".vscode/extensions.json"] = JSON.stringify({ recommendations: ["emkay-voice.emkay-code"] }, null, 2) + "\n";
    const bus = busYaml(files);
    if (bus) files["docs/bus.yaml"] = bus;
    for (const lang of langs) {
      // golden utterances: the first two sentences of each; one with a {placeholder} can't be one
      let rows = intents.flatMap((i) => i.lines[lang].filter((u) => !/[{}]/.test(u)).slice(0, 2).map((u) =>
        JSON.stringify({ skill_id: n.skillId, utterance: u, lang, intent_label: `${i.name}.intent` })));
      // a skill without intents (answers, a fallback, stories, radio): its
      // examples, with no intent – the row passes when the skill takes it
      // (emkay-voice/design guide/repo.md, emkay#212)
      if (!rows.length) {
        rows = (examplesIn[lang] || []).map((u) => String(u).trim().replace(/\.$/, "")).filter((u) => u && !/[{}]/.test(u))
          .map((u) => JSON.stringify({ skill_id: n.skillId, utterance: u, lang }));
      }
      if (rows.length) files[`test/end2end/golden_utterances_${lang}.jsonl`] = rows.join("\n") + "\n";
    }
    return { ...n, files, package: pkg, requirements, problems, readme: madeReadme, sections, place: place(workspace),
             intents: intents.map((i) => ({ name: i.name, lines: i.lines })) };
  }

  /**
   * docs/bus.yaml (emkay-voice/design guide/bus.md, blocks#105): the bus messages the skill's Python sends
   * and hears, each said with the docstring of the function it is in – the blocks' own words ("""Set the
   * volume, 0 to 100 percent."""). Read from the made Python, so a block of your own counts too; nothing
   * when the skill doesn't use the bus. The technical manual checks it against the code every night.
   */
  const BUS_PROPER = /^(Emkay|OVOS|OpenVoiceOS|Home Assistant|Mycroft|Blocks|My Emkay|GitHub|HiveMind)\b/;
  function busText(doc) {
    let t = String(doc || "").trim().replace(/\.$/, "");
    if (t && !BUS_PROPER.test(t) && !/^[A-Z][A-Z0-9]/.test(t)) t = t[0].toLowerCase() + t.slice(1);
    return t;
  }
  function busYaml(files) {
    const emits = {}, listens = {}, docs = {};
    const pys = Object.entries(files).filter(([p]) => p.endsWith(".py") && !p.startsWith("test/"));
    // every function's docstring, by name (the handlers add_event names)
    for (const [, text] of pys) {
      for (const m of text.matchAll(/def (\w+)\([^)]*\)[^:]*:\s*\n\s*(?:r?"""|''\')([^\n]*?)(?:"""|''\'|\n)/g)) docs[m[1]] = m[2];
    }
    for (const [, text] of pys) {
      const stack = [];   // [indent, docstring] of the functions we are in
      let last = null;    // the message last made, for a wait_for_response(asked, …) of it
      const lines = text.split("\n");
      lines.forEach((line, i) => {
        const indent = line.search(/\S/);
        if (indent < 0) return;
        while (stack.length && indent <= stack[stack.length - 1][0]) stack.pop();
        const def = line.match(/^\s*(?:async\s+)?def (\w+)\(/);
        if (def) { stack.push([indent, docs[def[1]] || ""]); last = null; return; }
        const where = busText([...stack].reverse().map(([, d]) => d).find(Boolean));
        // sent: Message("x"), message.reply("x"), message.forward("x") – an f-string's {…} stays, as a pattern
        for (const m of line.matchAll(/(?:\bMessage|\.reply|\.forward)\(\s*f?"([^"]+)"/g)) {
          emits[m[1]] = emits[m[1]] || { when: where };
          last = m[1];
        }
        // waited for: wait_for_response(<the message>, "y") – y, else <the message>.response
        for (const m of line.matchAll(/wait_for_response\(\s*(?:Message\(\s*f?"([^"]+)"[^)]*\)|\w+)\s*(?:,\s*f?"([^"]+)")?/g)) {
          const asked = m[1] || last;
          const reply = m[2] || (asked && `${asked}.response`);
          if (!reply) continue;
          if (asked && emits[asked]) emits[asked].reply = reply;
          listens[reply] = listens[reply] || { does: asked ? `the answer to ${asked}` : where };
        }
        for (const m of line.matchAll(/(?:add_event|bus\.on|bus\.once)\(\s*f?"([^"]+)"\s*,\s*(?:self\.)?(\w+)?/g)) {
          // a "when …" block's handler has no docstring, but its add_event line says what it is about
          const about = (line.match(/#\s*(.+)$/) || [])[1];
          listens[m[1]] = listens[m[1]] || { does: busText(docs[m[2]]) || (about ? `the skill's "when …" blocks run – ${about.trim()}` : where) };
        }
      });
    }
    const names = [...Object.keys(emits), ...Object.keys(listens)];
    if (!names.length) return null;
    const q = (v) => JSON.stringify(v);
    const side = (all, key, fallback) => Object.keys(all).sort().flatMap((m) => [
      `  ${q(m)}:`, `    ${key}: ${q(all[m][key] || fallback)}`, ...(all[m].reply ? [`    reply: ${q(all[m].reply)}`] : [])]);
    return ["# The bus messages this skill sends and hears – made by Emkay Blocks from the skill's blocks,",
      "# read by the Emkay technical manual (emkay.ai/technical-manual).",
      "# Format: github.com/emkay-voice/design/blob/main/guide/bus.md", "",
      "emits:", ...(Object.keys(emits).length ? side(emits, "when", "a block in the skill sends it") : ["  {}"]), "",
      "listens:", ...(Object.keys(listens).length ? side(listens, "does", "a block in the skill reacts to it") : ["  {}"]), ""]
      .join("\n").replace("emits:\n  {}", "emits: {}").replace("listens:\n  {}", "listens: {}");
  }

  /** About the skill in one language: {name, description, examples: [lines]} (project.about). */
  function aboutIn(project, lang) {
    const a = (project.about || {})[lang] || {};
    return { name: String(a.name || "").trim(), description: String(a.description || "").trim(),
             examples: String(a.examples || "").split("\n").map((s) => s.trim()).filter(Boolean) };
  }
  /** The description: in English if there is one, else the skill's own, else in the first language that has one. */
  function mainDescription(project) {
    return aboutIn(project, "en-US").description || project.description ||
      (project.langs || []).map((l) => aboutIn(project, l).description).find(Boolean) || "";
  }

  function pyproject(n, project, requirements = []) {
    const desc = JSON.stringify(mainDescription(project) || `${project.title || n.name}, made with Emkay Blocks`);
    return `[build-system]
requires = ["setuptools>=64"]
build-backend = "setuptools.build_meta"

[project]
name = "${n.name}"
version = "0.1.0"
description = ${desc}
readme = "README.md"
license = {text = "Apache-2.0"}
authors = [{name = ${JSON.stringify(project.author || "")}}]
requires-python = ">=3.10"
keywords = ["ovos", "openvoiceos", "skill", "emkay", "emkay-blocks"]
dependencies = [
    "ovos-workshop>=0.0.15,<10.0.0",${requirements.map((r) => `\n    ${JSON.stringify(r)},`).join("")}
]

# how OpenVoiceOS finds the skill: "<skill id>" = "<package>:<class>"
[project.entry-points."opm.skill"]
"${n.skillId}" = "${n.module}:${n.className}"

[tool.setuptools]
packages = ["${n.module}"]

[tool.setuptools.package-data]
${n.module} = ["locale/**/*", "media/*", "faces/*", "*.json"]
`;
  }

  /**
   * The icon a new skill starts with: Emkay Dev's blue tile, a dashed frame ("make it yours") and
   * the skill's first letter – the example family of emkay-voice/design (guide/icons.md).
   */
  /** The icons to choose from under About the skill (#70): a symbol on a colour of its own. */
  const ICON_SYMBOLS = ["⭐", "💬", "❓", "🎲", "🎵", "🎸", "📖", "🌙", "☀️", "⏰", "📅", "🛒", "💧", "🏃", "💃", "🍳",
    "🏠", "💡", "🌡️", "🌍", "🧮", "🐱", "🎄", "🎁", "🚀", "🤖", "❤️", "😀"];
  const ICON_COLOURS = ["#22a7f0", "#5b7fe8", "#8f6fd8", "#d4537e", "#e0663f", "#e8a33d", "#3fb47a", "#2f8fa3", "#40454f"];
  /** icon: {symbol, colour} – the SVG, or null when none is chosen. */
  function chosenIcon(icon) {
    if (!icon || !icon.symbol) return null;
    const colour = /^#[0-9a-fA-F]{6}$/.test(icon.colour || "") ? icon.colour : ICON_COLOURS[0];
    const symbol = String(icon.symbol).replace(/[<>&"]/g, "");
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">' +
      `<rect width="512" height="512" rx="96" fill="${colour}"/>` +
      '<text x="256" y="345" font-family="Noto Color Emoji, Apple Color Emoji, Segoe UI Emoji, sans-serif" font-size="270" ' +
      `text-anchor="middle">${symbol}</text></svg>\n`;
  }

  function standInIcon(title) {
    const letter = (String(title).trim().match(/\p{L}|\p{N}/u) || ["?"])[0].toUpperCase()
      .replace(/[<>&]/g, "?");
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">' +
      '<rect width="512" height="512" rx="96" fill="#22a7f0"/>' +
      '<rect x="40" y="40" width="432" height="432" rx="64" fill="none" stroke="#fff" stroke-opacity="0.55" ' +
      'stroke-width="10" stroke-dasharray="28 22"/>' +
      '<text x="256" y="340" font-family="DejaVu Sans, Arial, sans-serif" font-weight="bold" font-size="240" ' +
      `fill="#fff" text-anchor="middle">${letter}</text></svg>\n`;
  }

  function readme(n, project, intents, langs) {
    // in English when the skill speaks it, as the headings are
    const lang = langs.find((l) => l === "en-US") || langs[0];
    const say = intents.map((i) => i.lines[lang][0]).filter(Boolean).map((s) => `- “${s}”`).join("\n");
    const card = (project.icon && /^#[0-9a-fA-F]{6}$/.test(project.icon.colour || "")) ? project.icon.colour : "#22a7f0";
    return `# <img src='icon.svg' card_color='${card}' width='50' height='50' style='vertical-align:bottom'/> ${project.title || n.name}

${mainDescription(project) || "An OpenVoiceOS skill made with blocks."}

${say ? `## Say\n\n${say}\n` : ""}
## Made with Emkay Blocks

This skill was made with [Emkay Blocks](https://blocks.emkay.ai): the blocks
are in \`blocks.json\` – open that file in Emkay Blocks to change them. The
skill itself is a normal OpenVoiceOS skill (\`${n.module}/\`), so it runs on any
OpenVoiceOS, not only on [Emkay](https://emkay.ai).

Want to go further? Open it in [Emkay Code](https://dev.emkay.ai/code) and change
the Python – then the blocks no longer match, and that's fine.

## Make it yours

- **The icon** – \`icon.svg\`${project.icon?.symbol ? ", chosen under *About the skill* in Emkay Blocks. Or" : ', in a blue dashed "make it yours" frame, is a\n  stand-in – choose one under *About the skill* in Emkay Blocks, or'} put your own drawing there (512 × 512, SVG or PNG; a PNG is then
  \`icon.png\`, so change the name here and in \`skill.json\`). The store shows it.
- **This text** – change \`README.md\`, or write it in Emkay Blocks under
  *About the skill*. Tell people what the skill does and what to say.
- **Name, description and examples in the store** – \`${n.module}/locale/<language>/skill.json\`,
  or *About the skill* in Emkay Blocks, in every language the skill speaks.

Want it to look like emkay-voice's own skills? [emkay-voice/design](https://github.com/emkay-voice/design) shows how.

Install: \`pip install git+https://github.com/<you>/${n.name}\`

## License

Apache-2.0 (in \`pyproject.toml\`) – yours to change.
`;
  }

  /**
   * An example (examples/*.json) as a project in the page's language: its
   * title, and its variables named in that language ("days" -> "dage") –
   * with the {placeholders} in every text renamed to match.
   */
  function example(ex, pageLang) {
    const pick = (o) => (typeof o === "string" ? o : (o && (o[pageLang] ?? o[pageLang.split("-")[0]] ?? o.en)) || "");
    let ws = JSON.stringify(ex.workspace);
    const workspace = JSON.parse(ws);
    for (const v of workspace.variables || []) {
      const to = pick(ex.names?.[v.name] && { en: v.name, ...ex.names[v.name] });
      if (to && to !== v.name) {
        const from = v.name;
        v.name = to;
        const walk = (b) => {
          if (!b || typeof b !== "object") return;
          if (typeof b.data === "string") b.data = b.data.split(`{${from}}`).join(`{${to}}`);
          Object.values(b).forEach(walk);
        };
        walk(workspace.blocks);
      }
    }
    // the example's own blocks, in the page's language
    const myBlocks = (ex.myBlocks || []).map((b) => ({
      ...b, name: pick(b.name), code: pick(b.code),
      inputs: (b.inputs || []).map((i) => ({ ...i, name: pick(i.name) })),
    }));
    return { title: pick(ex.title), description: pick(ex.description), langs: ex.langs, workspace, myBlocks, tidy: true,
             ...(ex.skillId ? { skillId: ex.skillId } : {}) };
  }

  return { skill, names, slug, example, variables, withSkillVars, varAttr, aboutIn, place, advice, reserved: () => [...SKILL_HAS],
           ICON_SYMBOLS, ICON_COLOURS, chosenIcon };
});
