// A button on the page (emkay-voice/blocks#101): a tap on it is as if its
// words were said, so a *when someone says* with the same words answers it.
// Buttons next to each other sit in a row.
EmkayBlocks.block({
  type: "emkay_page_button",
  text: true,
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "field_input", name: "TEXT", text: t("default") }],
    previousStatement: null,
    nextStatement: null,
  }),
  python: (block, gen, ctx) => {
    EmkayBlocks.pagePython.need(ctx);
    return `_page_words = ${EmkayBlocks.pagePython.words(block, ctx, "page")}\n` +
      `_page_add(self, {"type": "button", "label": _page_words, "event": "say", "data": {"utterance": _page_words}})\n`;
  },
});
