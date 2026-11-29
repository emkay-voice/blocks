// for each ⟨name⟩ in …: do the blocks inside once for each thing in a list,
// with ⟨name⟩ the thing – one of the own block's own values (#34).
EmkayBlocks.block({
  type: "emkay_for_each",
  json: (t) => ({
    message0: `${t("label")} %1 ${t("in")} %2`,
    args0: [{ type: "field_input", name: "NAME", text: t("default") }, { type: "input_value", name: "LIST" }],
    message1: `${t("do")} %1`,
    args1: [{ type: "input_statement", name: "DO" }],
    inputsInline: true, previousStatement: null, nextStatement: null,
  }),
  python: (block, gen, ctx, Order) =>
    `for ${EB.localName(block.getFieldValue("NAME"))} in ${gen.valueToCode(block, "LIST", Order.NONE) || "[]"}:\n` +
    (gen.statementToCode(block, "DO") || `${gen.INDENT}pass\n`),
});
