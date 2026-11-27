// What I remember as [name]: "" when nothing.
EmkayBlocks.block({
  type: "emkay_recall",
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "field_input", name: "KEY", text: t("default") }],
    output: null,
  }),
  python: (block, gen, ctx, Order) =>
    [`self.settings.get(${ctx.str(block.getFieldValue("KEY").trim())}, "")`, Order.FUNCTION_CALL],
});
