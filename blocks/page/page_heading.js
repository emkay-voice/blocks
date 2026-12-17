// A heading on the page (emkay-voice/blocks#101): its title, in the skill's
// language – {name} puts a variable in it, as in *say*.
EmkayBlocks.block({
  type: "emkay_page_heading",
  text: true,
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "field_input", name: "TEXT", text: t("default") }],
    previousStatement: null,
    nextStatement: null,
  }),
  python: (block, gen, ctx) => {
    EmkayBlocks.pagePython.need(ctx);
    return `_page_add(self, {"type": "heading", "text": ${EmkayBlocks.pagePython.words(block, ctx, "page")}})\n`;
  },
});
