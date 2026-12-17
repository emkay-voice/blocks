// Something big on the page (emkay-voice/blocks#101): a number, a time, a
// word – {points} shows a variable big.
EmkayBlocks.block({
  type: "emkay_page_big",
  text: true,
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "field_input", name: "TEXT", text: t("default") }],
    previousStatement: null,
    nextStatement: null,
  }),
  python: (block, gen, ctx) => {
    EmkayBlocks.pagePython.need(ctx);
    return `_page_add(self, {"type": "big", "text": ${EmkayBlocks.pagePython.words(block, ctx, "page")}})\n`;
  },
});
