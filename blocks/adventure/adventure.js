// An adventure (ovos-skill-adventure): rooms to explore, things to take and
// use, rules for what happens, hints – with your own pictures and music from
// the jam band. The skill made of these blocks hands its adventure to the
// adventure skill on the bus (ovos.adventure.register), which plays it:
// "let's play <title>". The adventure is data – adventure.json and
// locale/<lang>/adventure.json in the skill (flat keys, for OVOS Localize) – never Python.
//
// Its parts are the other blocks of the category: Room (with its ways out
// and things), When you … (a rule), Hint, and a line of text. A room and a
// thing are named by a short word of your own (kitchen, key); rules and
// conditions name them – and flags – by the same words.
EmkayBlocks.block({
  type: "emkay_adventure",
  text: true,
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "field_input", name: "TEXT", text: t("default") }],
    message1: `${t("also")} %1`,
    args1: [{ type: "input_statement", name: "NAMES", check: "sentence" }],
    message2: `${t("music")} %1 ${t("win_music")} %2`,
    args2: [
      { type: "field_dropdown", name: "MUSIC", options: [[t("none"), "NONE"], ...EmkayBlocks.jamStyles.map((s) => [t(s), s])] },
      { type: "field_dropdown", name: "WIN_MUSIC", options: [[t("none"), "NONE"], ...EmkayBlocks.jamStyles.map((s) => [t(s), s])] },
    ],
    message3: `${t("intro")} %1`,
    args3: [{ type: "input_statement", name: "INTRO", check: "adv_line" }],
    message4: `${t("win")} %1`,
    args4: [{ type: "input_statement", name: "WIN", check: "adv_line" }],
    message5: "%1",
    args5: [{ type: "input_statement", name: "PARTS", check: "adv_part" }],
  }),
  python: () => "",
  toolbox: { inputs: { INTRO: { block: { type: "emkay_adventure_line" } }, WIN: { block: { type: "emkay_adventure_line" } },
                       PARTS: { block: { type: "emkay_adventure_room" } } } },
  skill: {
    build(list, k) {
      if (list.length > 1) k.problems.push({ key: "ui.problem.adventure_one" });
      const data = EmkayBlocks.adventureData(list[0], k);
      const examples = {};
      for (const l of k.langs) {
        const title = data.texts[l]?.title;
        const say = String(EmkayBlocks.allTexts[l.toLowerCase()]?.["blocks.adventure.example"] ??
                           EmkayBlocks.allTexts["en-us"]?.["blocks.adventure.example"] ?? "{title}");
        if (title) examples[l] = [say.replace("{title}", title)];
      }
      k.need("pip_ovos-skill-adventure", "ovos-skill-adventure");
      return {
        imports: ["import base64", "import json", "import mimetypes", "from pathlib import Path",
                  "from ovos_bus_client.message import Message"],
        top: [`def _adventure_picture(name, square):
    """One of the skill's own pictures (media/) as SVG: an SVG as it is, a photo or a drawing inside one."""
    path = Path(__file__).parent / "media" / f"{name}.b64"
    if not path.exists():
        return None
    data = "".join(path.read_text().split())
    kind = mimetypes.guess_type(name)[0] or "image/png"
    if kind == "image/svg+xml":
        return base64.b64decode(data).decode("utf-8")
    w, h = (100, 100) if square else (800, 500)
    fit = "meet" if square else "slice"
    return (f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 {w} {h}">'
            f'<image width="{w}" height="{h}" preserveAspectRatio="xMidYMid {fit}" '
            f'href="data:{kind};base64,{data}" xlink:href="data:{kind};base64,{data}"/></svg>')`],
        initialize: [`self.add_event("ovos.adventure.discover", self._adventure_register)`, "self._adventure_register()"],
        members: [`    def _adventure_register(self, message=None):
        """Hand the adventure to the adventure skill (ovos-skill-adventure), which plays it."""
        folder = Path(__file__).parent
        adventure = json.loads((folder / "adventure.json").read_text(encoding="utf-8"))
        texts = {d.name: json.loads((d / "adventure.json").read_text(encoding="utf-8"))
                 for d in (folder / "locale").iterdir() if (d / "adventure.json").exists()}
        pictures = {}
        for room in adventure["rooms"].values():
            if room.get("picture"):
                pictures[room["picture"]] = _adventure_picture(room["picture"], False)
        for item in adventure["items"].values():
            if item.get("picture"):
                pictures[item["picture"]] = _adventure_picture(item["picture"], True)
        self.bus.emit(Message("ovos.adventure.register", {
            "id": self.skill_id, "adventure": adventure, "texts": texts,
            "pictures": {name: svg for name, svg in pictures.items() if svg}}))`,
          `    def shutdown(self, message=None):
        """Its adventure goes when the skill does."""
        self.bus.emit(Message("ovos.adventure.unregister", {"id": self.skill_id}))
        super().shutdown()`],
        // the texts as every skill keeps its words: locale/<lang>/, where OVOS Localize finds them
        files: { "adventure.json": JSON.stringify(data.adventure, null, 1) + "\n",
                 ...Object.fromEntries(k.langs.map((l) => [`locale/${l}/adventure.json`, JSON.stringify(data.texts[l], null, 1) + "\n"])) },
        examples,
      };
    },
  },
});

/**
 * The adventure's data from its blocks: {adventure: adventure.json, texts: {lang: flat texts}}
 * – the format in ovos-skill-adventure's ADVENTURES.md.
 */
EmkayBlocks.adventureData = function (top, k) {
  const ids = (s) => k.slug(String(s || "").trim()) || "";
  const field = (b, f) => String(b.getFieldValue(f) ?? "").trim();
  const langs = k.langs;
  const missing = new Set();
  /** a text block's text in a language – else in one it has, so the adventure always has words */
  const textIn = (b, lang) => {
    const t = k.texts(b);
    const got = String(t[lang] ?? "").trim();
    const any = String(Object.values(t).find((v) => String(v).trim()) ?? "").trim();
    if (!got && any) missing.add(lang);
    return got || any;
  };
  const linesIn = (list, lang) => list.map((b) => textIn(b, lang)).filter(Boolean);

  const parts = k.chain(top, "PARTS");
  const rooms = parts.filter((b) => b.type === "emkay_adventure_room");
  const roomIds = new Set(rooms.map((r) => ids(field(r, "ID"))));
  const things = rooms.flatMap((r) => k.chain(r, "CONTENTS").filter((b) => b.type === "emkay_adventure_thing"));
  const thingIds = new Set(things.map((b) => ids(field(b, "ID"))));
  /** a condition as the engine has it: a thing you carry, the room you are in, or a flag – "!" first: not */
  const cond = (s) => {
    s = String(s || "").trim();
    if (!s) return null;
    const not = s.startsWith("!");
    const id = ids(not ? s.slice(1) : s);
    if (!id) return null;
    const c = thingIds.has(id) ? `has:${id}` : roomIds.has(id) ? `in:${id}` : id;
    return not ? `!${c}` : c;
  };
  const music = (style, volume) => (style && style !== "NONE" ? { style, volume } : null);

  const adventure = { format: 1, id: ids(textIn(top, langs[0])) || "adventure", start: null, win: null,
                      music: music(field(top, "MUSIC"), 0.3), win_music: music(field(top, "WIN_MUSIC"), 0.4),
                      rooms: {}, items: {}, actions: [], hints: [] };
  const texts = Object.fromEntries(langs.map((l) => [l, {
    title: textIn(top, l), names: [textIn(top, l), ...linesIn(k.chain(top, "NAMES"), l)].filter(Boolean),
    about: "", intro: linesIn(k.chain(top, "INTRO"), l), win: linesIn(k.chain(top, "WIN"), l),
    rooms: {}, items: {}, exits: {}, flags: {}, say: {} }]));
  const say = (key, b) => { for (const l of langs) texts[l].say[key] = textIn(b, l); return key; };
  const sayLines = (key, list) => { for (const l of langs) texts[l].say[key] = linesIn(list, l).join(" "); return key; };
  /** what a room or a thing is called: its names, and its own short word too */
  const named = (b, l) => {
    const names = linesIn(k.chain(b, "NAMES"), l);
    return [...new Set([...names, field(b, "ID")].filter(Boolean))];
  };

  if (!rooms.length) k.problems.push({ key: "ui.problem.adventure_rooms" });
  const exitsTo = {};   // room -> [[from, exit id]]: "use the key on the kitchen" is on the way there
  for (const r of rooms) {
    const id = ids(field(r, "ID"));
    if (!id) continue;
    adventure.start ||= id;
    const room = { exits: {} };
    if (field(r, "PICTURE")) room.picture = field(r, "PICTURE");
    if (r.getFieldValue("DARK") === "TRUE") room.dark = cond(field(r, "DARK_WHILE")) || true;
    if (r.getFieldValue("WIN") === "TRUE") adventure.win = id;
    for (const l of langs) {
      const names = named(r, l);
      texts[l].rooms[id] = { name: names[0], names, description: textIn(r, l) };
    }
    const contents = k.chain(r, "CONTENTS");
    contents.filter((b) => b.type === "emkay_adventure_exit").forEach((e, i) => {
      const to = ids(field(e, "TO"));
      if (!to) return;
      const key = `way${i + 1}`;
      const exit = { to };
      const locked = cond(field(e, "LOCKED"));
      if (locked) {
        exit.locked = locked;
        const lines = k.chain(e, "LOCKED_SAY");
        if (lines.length) exit.locked_say = sayLines(`locked_${id}_${key}`, lines);
      }
      room.exits[key] = exit;
      (exitsTo[to] ||= []).push([id, `${id}.${key}`]);
      for (const l of langs) texts[l].exits[`${id}.${key}`] = { names: linesIn(k.chain(e, "NAMES"), l), here: textIn(e, l) };
    });
    const inRoom = contents.filter((b) => b.type === "emkay_adventure_thing");
    inRoom.forEach((b, i) => {
      const thing = ids(field(b, "ID"));
      if (!thing) return;
      // the things stand along the floor of the room's picture (at: the top left corner, and the size)
      const item = { in: id, at: [Math.round(800 * (i + 1) / (inRoom.length + 1)) - 60, 350, 120] };
      if (b.getFieldValue("TAKE") === "TRUE") item.take = true;
      if (b.getFieldValue("LIGHT") === "TRUE") item.light = true;
      if (b.getFieldValue("HIDDEN") === "TRUE") item.hidden = true;
      if (b.getFieldValue("CARRIED") === "TRUE") (adventure.inventory ||= []).push(thing);
      if (field(b, "PICTURE")) item.picture = field(b, "PICTURE");
      adventure.items[thing] = item;
      for (const l of langs) {
        const names = named(b, l);
        texts[l].items[thing] = { name: names[0], names, here: textIn(b, l),
                                  description: linesIn(k.chain(b, "LOOK"), l).join(" ") || textIn(b, l) };
      }
    });
    adventure.rooms[id] = room;
  }
  if (rooms.length && !adventure.win) k.problems.push({ key: "ui.problem.adventure_win" });

  const DO = { remember: "set", show: "show", give: "give", take_away: "remove", go: "move" };
  let hint = null;
  parts.forEach((b, i) => {
    if (b.type === "emkay_adventure_rule") {
      hint = null;
      const rule = { [field(b, "VERB")]: ids(field(b, "THING")) || "*" };
      const needs = cond(field(b, "NEEDS"));
      if (needs) rule.needs = needs;
      for (const d of k.chain(b, "DO")) {
        const what = ids(field(d, "WHAT"));
        const key = DO[field(d, "ACTION")];
        if (!what || !key) continue;
        if (key === "move") rule.move = what;
        else rule[key] = [...(rule[key] || []), what];
      }
      // what it remembers, it does once: the next time, the thing is just looked at again
      if (rule.set) rule.unless = rule.set.length === 1 ? rule.set[0] : rule.set;
      rule.say = say(`rule_${i + 1}`, b);
      const on = ids(field(b, "ON"));
      if (on && roomIds.has(on) && !thingIds.has(on)) {
        for (const [from, exit] of exitsTo[on] || []) adventure.actions.push({ ...rule, on: exit, room: from });
      } else {
        if (on) rule.on = on;
        adventure.actions.push(rule);
      }
    } else if (b.type === "emkay_adventure_hint") {
      const until = cond(field(b, "UNTIL"));
      if (!hint || hint.unless !== (until || undefined)) {
        hint = { say: [] };
        if (until) hint.unless = until;
        adventure.hints.push(hint);
      }
      hint.say.push(say(`hint_${i + 1}`, b));
    } else {
      hint = null;
    }
  });
  for (const lang of missing) k.problems.push({ key: "ui.problem.missing_lang", lang });
  for (const key of ["music", "win_music"]) if (!adventure[key]) delete adventure[key];
  return { adventure, texts: Object.fromEntries(langs.map((l) => [l, flat(texts[l])])) };
};

/** Texts as flat keys – room.hall.description, exit.hall.way1.names, say.rule_4 – as the adventure skill
 *  keeps them, and OVOS Localize can translate them. */
function flat(texts) {
  const out = {}, one = { rooms: "room", items: "item", exits: "exit", flags: "flag", say: "say" };
  for (const [key, value] of Object.entries(texts)) {
    if (!one[key]) { out[key] = value; continue; }
    for (const [id, v] of Object.entries(value)) {
      if (key === "flags" || key === "say") out[`${one[key]}.${id}`] = v;
      else for (const [field, x] of Object.entries(v)) out[`${one[key]}.${id}.${field}`] = x;
    }
  }
  return out;
}
