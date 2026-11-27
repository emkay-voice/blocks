// Ask … and put the answer in [variable]: get_response, "" when nobody answers.
EmkayBlocks.block({
  type: "emkay_ask",
  text: true,
  json: (t) => ({
    message0: `${t("label")} %1 ${t("into")} %2`,
    args0: [
      { type: "field_input", name: "TEXT", text: t("default") },
      { type: "field_variable", name: "VAR", variable: t("variable") },
    ],
    previousStatement: null,
    nextStatement: null,
  }),
  python: (block, gen, ctx) => {
    const v = gen.getVariableName(block.getFieldValue("VAR"));
    return `${v} = self.get_response(${ctx.str(ctx.dialog(block, "ask", [block]))}${ctx.data(block, [block])}) or ""\n`;
  },
});
