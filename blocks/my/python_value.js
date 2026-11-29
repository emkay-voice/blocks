// Python: a value written in Python, in its place among the blocks (#34).
EmkayBlocks.block({
  type: "emkay_python_value",
  json: (t) => ({ message0: `${t("label")} %1`, args0: [{ type: "field_input", name: "CODE", text: "None" }], output: null }),
  python: (block, gen, ctx, Order) => [`(${block.getFieldValue("CODE") || "None"})`, Order.ATOMIC],
});
