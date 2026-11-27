// Show … on the screen: a text or a number, big, on Emkay's screen (the OVOS GUI).
EmkayBlocks.block({
  type: "emkay_show_text",
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "input_value", name: "VALUE" }],
    previousStatement: null,
    nextStatement: null,
  }),
  python: (block, gen, ctx, Order) =>
    `self.gui.show_text(str(${gen.valueToCode(block, "VALUE", Order.NONE) || '""'}))\n`,
  toolbox: { inputs: { VALUE: { shadow: { type: "text", fields: { TEXT: "" } } } } },
});
