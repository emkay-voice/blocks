// Remember … as [name]: in the skill's settings, so it's there tomorrow too.
EmkayBlocks.block({
  type: "emkay_remember",
  json: (t) => ({
    message0: `${t("label")} %1 ${t("as")} %2`,
    args0: [{ type: "input_value", name: "VALUE" }, { type: "field_input", name: "KEY", text: t("default") }],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
  }),
  python: (block, gen, ctx, Order) => {
    const v = gen.valueToCode(block, "VALUE", Order.NONE) || "None";
    return `self.settings[${ctx.str(block.getFieldValue("KEY").trim())}] = ${v}\nself.settings.store()\n`;
  },
  toolbox: { inputs: { VALUE: { shadow: { type: "text", fields: { TEXT: "" } } } } },
});
