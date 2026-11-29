// set ⟨name⟩ to …: a value of the own block's own, inside its Define (#34) –
// it stays inside the block, unlike the skill's variables.
EmkayBlocks.block({
  type: "emkay_local_set",
  json: (t) => ({
    message0: `${t("label")} %1 ${t("to")} %2`,
    args0: [{ type: "field_input", name: "NAME", text: t("default") }, { type: "input_value", name: "VALUE" }],
    inputsInline: true, previousStatement: null, nextStatement: null,
  }),
  python: (block, gen, ctx, Order) =>
    `${EB.localName(block.getFieldValue("NAME"))} = ${gen.valueToCode(block, "VALUE", Order.NONE) || "None"}\n`,
});
