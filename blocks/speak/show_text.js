// Show … on the screen: a text or a number, big, on Emkay's screen (the OVOS GUI).
EmkayBlocks.block({
  type: "emkay_show_text",
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "input_value", name: "VALUE" }],
    previousStatement: null,
    nextStatement: null,
  }),
  fn: {
    kind: "do",
    inputs: [{ key: "value", input: "VALUE", type: "text", default: "" }],
    code: `"""Show a text or a number, big, on the screen."""
skill.gui.show_text(str(value))`,
  },
});
