// give back …: the own block is done, and this is its value (#34).
EmkayBlocks.block({
  type: "emkay_give_back",
  json: (t) => ({ message0: `${t("label")} %1`, args0: [{ type: "input_value", name: "VALUE" }], previousStatement: null }),
  python: (block, gen, ctx, Order) => {
    const v = gen.valueToCode(block, "VALUE", Order.NONE);
    return v ? `return ${v}\n` : "return\n";
  },
});
