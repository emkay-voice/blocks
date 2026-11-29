// ⟨name⟩: one of the own block's own values, inside its Define (#34).
EmkayBlocks.block({
  type: "emkay_local",
  json: (t) => ({ message0: "%1", args0: [{ type: "field_input", name: "NAME", text: t("default") }], output: null }),
  python: (block, gen, ctx, Order) => [EB.localName(block.getFieldValue("NAME")), Order.ATOMIC],
});
