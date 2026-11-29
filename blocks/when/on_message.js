// When a message comes on the bus: a starter (emkay-voice/blocks#1) – for
// what another skill, a plugin or Home Assistant sends. *The message's …*
// gives what came with it.
EmkayBlocks.block({
  type: "emkay_on_message",
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "field_input", name: "TYPE", text: t("default") }],
    message1: `${t("do")} %1`,
    args1: [{ type: "input_statement", name: "DO" }],
  }),
  python: () => "",
  hat: {
    init: (block, method) => [`self.add_event(${JSON.stringify(String(block.getFieldValue("TYPE") || "").trim() || "my.message")}, self.${method})`],
  },
});
