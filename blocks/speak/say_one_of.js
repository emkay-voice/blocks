// Say one of …: one .dialog file with a line per sentence – OVOS picks one at random.
EmkayBlocks.block({
  type: "emkay_say_one_of",
  json: (t) => ({
    message0: `${t("label")} %1 %2`,
    args0: [{ type: "input_dummy" }, { type: "input_statement", name: "VARIANTS", check: "sentence" }],
    previousStatement: null,
    nextStatement: null,
  }),
  python: (block, gen, ctx) => {
    const lines = ctx.chain(block, "VARIANTS");
    if (!lines.length) return "";
    return `self.speak_dialog(${ctx.str(ctx.dialog(block, "say", lines))}${ctx.data(block, lines)})\n`;
  },
  toolbox: { inputs: { VARIANTS: { block: { type: "emkay_sentence", next: { block: { type: "emkay_sentence" } } } } } },
});
