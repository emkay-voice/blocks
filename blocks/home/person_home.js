// [Mum] is home (emkay-voice/blocks#74): true when a followed device with that
// name is home now. Empty: anyone.
EmkayBlocks.block({
  type: "emkay_person_home",
  json: (t) => ({
    message0: `%1 ${t("label")}`,
    args0: [{ type: "field_input", name: "NAME", text: t("default") }],
    output: "Boolean",
  }),
  python: (block, gen, ctx, Order) => {
    ctx.need("emkay_netscan", EmkayBlocks.netscanPython);
    return [`bool(_people_home(self, ${ctx.str(String(block.getFieldValue("NAME") || "").trim())}))`, Order.FUNCTION_CALL];
  },
});
