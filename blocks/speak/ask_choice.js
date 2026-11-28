// Ask … choose from [list], and put the answer in [variable] – "do you want
// A, B or C?" (ask_selection; "" when nobody chose). emkay-voice/blocks#4
EmkayBlocks.block({
  type: "emkay_ask_choice",
  text: true,
  json: (t) => ({
    message0: `${t("label")} %1 ${t("from")} %2 ${t("into")} %3`,
    args0: [
      { type: "field_input", name: "TEXT", text: t("default") },
      { type: "input_value", name: "LIST", check: "Array" },
      { type: "field_variable", name: "VAR", variable: t("variable") },
    ],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
  }),
  python: (block, gen, ctx, Order) => {
    const v = gen.getVariableName(block.getFieldValue("VAR"));
    const list = gen.valueToCode(block, "LIST", Order.NONE) || "[]";
    return `${v} = self.ask_selection([str(x) for x in ${list}], ${ctx.str(ctx.dialog(block, "ask", [block]))}${ctx.data(block, [block])}) or ""\n`;
  },
  toolbox: { inputs: { LIST: { block: { type: "lists_create_with", extraState: { itemCount: 3 },
    inputs: { ADD0: { shadow: { type: "text", fields: { TEXT: "A" } } }, ADD1: { shadow: { type: "text", fields: { TEXT: "B" } } }, ADD2: { shadow: { type: "text", fields: { TEXT: "C" } } } } } } } },
});
