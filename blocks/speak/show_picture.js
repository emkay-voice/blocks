// Show the picture …: a picture from the web on Emkay's screen.
EmkayBlocks.block({
  type: "emkay_show_picture",
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "field_input", name: "URL", text: "https://" }],
    previousStatement: null,
    nextStatement: null,
  }),
  python: (block, gen, ctx) => `self.gui.show_image(${ctx.str(block.getFieldValue("URL"))})\n`,
});
