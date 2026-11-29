// Write in the log (#38): what the skill is doing, for whoever looks in
// OpenVoiceOS' log (and Emkay's) – info, a warning, an error or debug.
EmkayBlocks.block({
  type: "emkay_log",
  json: (t) => ({
    message0: `${t("label")} %1 %2`,
    args0: [{ type: "field_dropdown", name: "LEVEL", options: [[t("info"), "info"], [t("warning"), "warning"], [t("error"), "error"], [t("debug"), "debug"]] },
            { type: "input_value", name: "TEXT" }],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
  }),
  python: (block, gen, ctx, Order) => {
    const level = ["info", "warning", "error", "debug"].includes(block.getFieldValue("LEVEL")) ? block.getFieldValue("LEVEL") : "info";
    return `self.log.${level}(str(${gen.valueToCode(block, "TEXT", Order.NONE) || '""'}))\n`;
  },
});
