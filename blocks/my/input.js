// What the own block was given for one of its inputs, inside its Define (#34).
EmkayBlocks.block({
  type: "emkay_input",
  json: (t) => ({ message0: `${t("label")} %1`, args0: [{ type: "field_input", name: "NAME", text: t("default") }], output: null }),
  python: (block, gen, ctx, Order) => [EB.pyName(block.getFieldValue("NAME")), Order.ATOMIC],
});
