// The answer is yes to …: ask_yesno, true when the answer is yes.
EmkayBlocks.block({
  type: "emkay_yes",
  text: true,
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "field_input", name: "TEXT", text: t("default") }],
    output: "Boolean",
  }),
  python: (block, gen, ctx, Order) =>
    [`self.ask_yesno(${ctx.str(ctx.dialog(block, "question", [block]))}${ctx.data(block, [block])}) == "yes"`, Order.RELATIONAL],
});
