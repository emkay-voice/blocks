// When Home Assistant says …: a starter (emkay-voice/blocks#1). An automation
// in Home Assistant sends it with the OpenVoiceOS integration's action
// ovos.send_message, type emkay.ha.<word> – the doorbell rang, the washing
// machine is done. *The message's …* gives the data it sent along.
EmkayBlocks.block({
  type: "emkay_when_ha",
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "field_input", name: "WORD", text: t("default") }],
    message1: `${t("do")} %1`,
    args1: [{ type: "input_statement", name: "DO" }],
  }),
  python: () => "",
  hat: {
    init: (block, method) => [`self.add_event("emkay.ha.${EmkayBlocks.pyName(block.getFieldValue("WORD"))}", self.${method})   # Home Assistant: action ovos.send_message`],
  },
});
