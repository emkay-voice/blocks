// What came with a message (emkay-voice/blocks#1): its data – "" when it
// isn't there. In a sentence's blocks it is what was said ({name} …).
EmkayBlocks.block({
  type: "emkay_message_data",
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "field_input", name: "KEY", text: t("default") }],
    output: null,
  }),
  python: (block, gen, ctx, Order) =>
    [`((message.data if message else {}).get(${ctx.str(String(block.getFieldValue("KEY") || "").trim())}) or "")`, Order.FUNCTION_CALL],
});
