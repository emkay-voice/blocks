// What was said for {name} in a sentence: {city} in "what time is it in {city}".
EmkayBlocks.block({
  type: "emkay_heard",
  json: (t) => ({
    message0: `${t("label")} {%1}`,
    args0: [{ type: "field_input", name: "NAME", text: t("default") }],
    output: "String",
  }),
  python: (block, gen, ctx, Order) =>
    [`message.data.get(${ctx.str(block.getFieldValue("NAME").trim())}, "")`, Order.FUNCTION_CALL],
});
