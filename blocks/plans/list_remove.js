// Take … off the list …: an item named as it was said ("milk") – the one
// not done yet first – leaves the list (emkay-voice/blocks#71).
EmkayBlocks.block({
  type: "emkay_list_remove",
  json: (t) => ({
    message0: `${t("label")} %1 ${t("off")} %2`,
    args0: [{ type: "input_value", name: "VALUE" }, { type: "field_input", name: "LIST", text: t("default") }],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
  }),
  python: (block, gen, ctx, Order) => {
    ctx.need("emkay_plans", EmkayBlocks.plansPython);
    const value = gen.valueToCode(block, "VALUE", Order.NONE) || '""';
    return `_plans(self, "ovos.lists.item.remove", {"list": _plans_list(self, ${ctx.str(String(block.getFieldValue("LIST") || "").trim())}), ` +
      `"said": str(${value})})\n`;
  },
  toolbox: (t) => ({ inputs: { VALUE: { shadow: { type: "text", fields: { TEXT: t("thing") } } } } }),
});
