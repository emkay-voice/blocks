// Markdown on the page (emkay-voice/ovos-gui-web#2): a heading with #, a list
// with -, **bold**, *italic*, a table with | – one line a block, in the
// skill's language; {name} puts a variable in a line. ovos-gui-web draws it
// safely: it is never read as HTML. A screen that doesn't know markdown shows
// the lines as they are, and markdown reads fine that way.
EmkayBlocks.block({
  type: "emkay_page_markdown",
  json: (t) => ({
    message0: t("label"),
    message1: "%1",
    args1: [{ type: "input_statement", name: "LINES", check: "markdown_line" }],
    previousStatement: null,
    nextStatement: null,
  }),
  python: (block, gen, ctx) => {
    EmkayBlocks.pagePython.need(ctx);
    // Not a .dialog: a line there that starts with # is a comment, and ( | ) picks one of some words.
    // So each line is its texts per language, and {name} is filled in here.
    ctx.need("page_markdown", `def _md_line(skill, texts, values):
    """A markdown line in the skill's language (else the first there is), with {name} filled in."""
    import re
    lang = str(skill.lang or "")
    text = texts.get(lang) or next((v for k, v in texts.items() if k.split("-")[0] == lang.split("-")[0]), None)
    text = text if text is not None else next(iter(texts.values()), "")
    return re.sub(r"\\{\\s*([^{}\\s]+)\\s*\\}", lambda m: str(values.get(m.group(1), m.group(0))), text)`);
    const lines = ctx.chain(block, "LINES").map((b) => {
      const texts = Object.fromEntries(Object.entries(EmkayBlocks.texts(b)).map(([l, v]) => [l, String(v || "").trim()]));
      const data = ctx.data(b, [b]).replace(/^, /, "") || "{}";
      return `_md_line(self, ${JSON.stringify(texts)}, ${data})`;
    });
    if (!lines.length) return "";
    // each line keeps its own line on the screen (two spaces end a line in markdown); an empty one parts paragraphs
    return `_page_add(self, {"type": "markdown", "text": "  \\n".join([${lines.join(", ")}])})\n`;
  },
  toolbox: (t) => ({ inputs: { LINES: { block: { type: "emkay_markdown_line", fields: { TEXT: `# ${t("first")}` },
    next: { block: { type: "emkay_markdown_line", fields: { TEXT: t("second") },
      next: { block: { type: "emkay_markdown_line", fields: { TEXT: t("third") } } } } } } } } }),
});
