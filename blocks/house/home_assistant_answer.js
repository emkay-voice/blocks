// What Home Assistant answers to …: the answer as a value – "what is the
// temperature in the living room" -> "It's 21 degrees". The same way to Home
// Assistant as the block above (blocks/house/home_assistant.js, loaded first).
EmkayBlocks.block({
  type: "emkay_home_assistant_answer",
  text: true,
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "field_input", name: "TEXT", text: t("default") }],
    output: "String",
  }),
  python: (block, gen, ctx, Order) => {
    ctx.need("emkay_home_assistant", EmkayBlocks.homeAssistantPython);
    const name = ctx.dialog(block, "home_assistant", [block]);
    const data = ctx.data(block, [block]).replace(/^, /, "") || "None";
    return [`_home_assistant(self, self.load_lang(lang=self.lang).render_dialog(${ctx.str(name)}, ${data}))`, Order.FUNCTION_CALL];
  },
});
