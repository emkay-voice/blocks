// Side by side on the page (emkay-voice/blocks#101): the parts inside sit in
// a row – two big numbers, a picture beside a text.
EmkayBlocks.block({
  type: "emkay_page_row",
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
      `${gen.INDENT}_page_row = _page_end(self)\n_page_add(self, {"type": "row", "children": _page_row})\n`;
  },
});
