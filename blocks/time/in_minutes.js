// In … minutes, do …: a timer (emkay-voice/blocks#4). The blocks inside run
// later, while Emkay goes on with other things – OVOS' event scheduler.
EmkayBlocks.block({
  type: "emkay_in_minutes",
  json: (t) => ({
    message0: `${t("label")} %1 ${t("minutes")}`,
    args0: [{ type: "input_value", name: "MINUTES", check: "Number" }],
    message1: `${t("do")} %1`,
    args1: [{ type: "input_statement", name: "DO" }],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
  }),
  python: (block, gen, ctx, Order) => {
    const minutes = gen.valueToCode(block, "MINUTES", Order.MULTIPLICATIVE) || "1";
    const method = ctx.method("in_minutes", gen.statementToCode(block, "DO"));
    return `self.schedule_event(self.${method}, float(${minutes}) * 60, name="${method}")\n`;
  },
  toolbox: { inputs: { MINUTES: { shadow: { type: "math_number", fields: { NUM: 5 } } } } },
});
