// When I tap … on the notification (emkay-voice/emkay#173): a starter – the
// answer to *Get my attention*. The first button, the second, or the
// notification itself; only this skill's own notification.
EmkayBlocks.block({
  type: "emkay_when_attention_tapped",
  json: (t) => ({
    message0: `${t("label")} %1 ${t("on")}`,
    args0: [{ type: "field_dropdown", name: "ACTION",
              options: [[t("first"), "first"], [t("second"), "second"], [t("open"), "open"]] }],
    message1: `${t("do")} %1`,
    args1: [{ type: "input_statement", name: "DO" }],
  }),
  python: () => "",
  hat: {
    guard: (block) => `    if not message or message.data.get("id") != f"{self.skill_id}.attention" or message.data.get("action") != ${JSON.stringify(block.getFieldValue("ACTION"))}:\n        return\n`,
    init: (block, method) => [`self.add_event("ovos.attention.action", self.${method})   # a tap on the notification (ovos-phal-plugin-browser)`],
  },
});
