// Say …: a .dialog file per language; {name} says a variable, or what was said for {name}.
EmkayBlocks.block({
  type: "emkay_say",
  text: true,
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "field_input", name: "TEXT", text: t("default") }],
    previousStatement: null,
    nextStatement: null,
  }),
  python: (block, gen, ctx) =>
    `self.speak_dialog(${ctx.str(ctx.dialog(block, "say", [block]))}${ctx.data(block, [block])})\n`,
});
