// A setting's value (emkay-voice/blocks#6): what it is now in the control
// panel, or what it starts as.
EmkayBlocks.block({
  type: "emkay_setting_value",
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "field_input", name: "KEY", text: t("default") }],
    output: null,
  }),
  python: (block, gen, ctx, Order) =>
    [`self.settings.get(${ctx.str(EmkayBlocks.pyName(block.getFieldValue("KEY")))})`, Order.FUNCTION_CALL],
});
