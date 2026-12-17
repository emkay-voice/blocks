// Show a page: a screen of your own, built from blocks – a heading, a text, a
// big number, a picture, a list and buttons (emkay-voice/blocks#101). It goes
// to the screen as data, ovos-gui-web's ovos-page/1 (docs/PAGES.md), in the
// skill's data as SYSTEM_page: no code runs on the screen, so it is safe. A
// screen that doesn't know pages shows its heading and texts.
//
// The blocks inside put their part on the page being made (_page_add); a page
// block outside *show a page* shows a page of its own. A tap on a button is as
// if its words were said, so *when someone says* answers it.
EmkayBlocks.pagePython = {
  add: `def _page_add(skill, node):
    """Put a part on the page being made – or, outside *show a page*, show it on a page of its own."""
    stack = getattr(skill, "_page_stack", None)
    if stack:
        stack[-1].append(node)
    else:
        _page_show(skill, [node])`,
  begin: `def _page_begin(skill):
    """Start a page (or a row on it): the parts after this go on it."""
    if getattr(skill, "_page_stack", None) is None:
        skill._page_stack = []
    skill._page_stack.append([])`,
  end: `def _page_end(skill):
    """The parts put on the page (or the row) since _page_begin."""
    stack = getattr(skill, "_page_stack", None)
    return stack.pop() if stack else []`,
  show: `def _page_show(skill, nodes):
    """Show a page made of blocks on the screen (ovos-page/1, as SYSTEM_page). A tap on one of its buttons is as if its words were said."""
    import time
    from ovos_bus_client.message import Message

    def tidy(parts):
        out = []
        for n in parts:
            if n.get("type") == "row":
                n = {**n, "children": tidy(n.get("children") or [])}
            if n.get("type") == "button":
                if out and out[-1].get("type") == "buttons":
                    out[-1]["children"].append(n)
                    continue
                n = {"type": "buttons", "children": [n]}
            out.append(n)
        return out

    flat = []
    for n in nodes:
        flat += (n.get("children") or []) if n.get("type") == "row" else [n]
    skill.gui["page"] = {"format": "ovos-page/1", "align": "top", "children": tidy(nodes)}
    # for a screen that doesn't know pages: the heading and the texts
    skill.gui["title"] = next((n["text"] for n in flat if n.get("type") == "heading"), "")
    skill.gui["text"] = "\\n".join(n["text"] for n in flat if n.get("type") in ("text", "big", "markdown"))
    if not getattr(skill, "_page_taps", None):
        skill._page_taps = {"words": "", "at": 0.0}

        def tapped(message):
            if message.msg_type == "gui.interaction":
                if message.data.get("namespace") != skill.skill_id or message.data.get("event") != "say":
                    return
                data = message.data.get("data") or {}
            else:
                data = message.data or {}
            words = str(data.get("utterance") or "").strip()
            last = skill._page_taps
            # the same tap can come both ways (ovos-gui and GUI-1): once is enough
            if not words or (words == last["words"] and time.monotonic() - last["at"] < 1.5):
                return
            last["words"], last["at"] = words, time.monotonic()
            skill.bus.emit(Message("recognizer_loop:utterance", {"utterances": [words], "lang": skill.lang}))

        skill.add_event(f"{skill.skill_id}.say", tapped)
        skill.add_event("gui.interaction", tapped)
    skill.gui.show_page("SYSTEM_page")`,
  /** The page helpers a block needs (ctx.need), and its text as Python: a text block's words in the skill's language. */
  need(ctx) {
    for (const k of ["add", "begin", "end", "show"]) ctx.need(`page_${k}`, EmkayBlocks.pagePython[k]);
  },
  words(block, ctx, kind) {
    const data = ctx.data(block, [block]).replace(/^, /, "") || "None";
    return `self.load_lang(lang=self.lang).render_dialog(${ctx.str(ctx.dialog(block, kind, [block]))}, ${data})`;
  },
  /** The blocks inside a page or a row, as the body of a try. */
  inside(block, gen, name) {
    return gen.statementToCode(block, name) || `${gen.INDENT}pass\n`;
  },
};

EmkayBlocks.block({
  type: "emkay_page",
  json: (t) => ({
    message0: t("label"),
    message1: "%1",
    args1: [{ type: "input_statement", name: "PARTS" }],
    previousStatement: null,
    nextStatement: null,
  }),
  python: (block, gen, ctx) => {
    EmkayBlocks.pagePython.need(ctx);
    return `_page_begin(self)\ntry:\n${EmkayBlocks.pagePython.inside(block, gen, "PARTS")}finally:\n` +
      `${gen.INDENT}_page_parts = _page_end(self)\n_page_show(self, _page_parts)\n`;
  },
  toolbox: { inputs: { PARTS: { block: { type: "emkay_page_heading", next: { block: { type: "emkay_page_text" } } } } } },
});
