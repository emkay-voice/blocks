// When the house's internet [goes / comes back] (emkay-voice/blocks#74): what
// the house's network scanner sees (ovos.internet.*) – not this device's own
// connection, which is *When Emkay loses the internet*. Whether it was the
// router or the provider is in the message: *the message's* cause, "router"
// or "provider".
EmkayBlocks.block({
  type: "emkay_when_house_internet",
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "field_dropdown", name: "WHEN", options: [[t("lost"), "lost"], [t("back"), "back"]] }],
    message1: `${t("do")} %1`,
    args1: [{ type: "input_statement", name: "DO" }],
  }),
  python: () => "",
  hat: {
    guard: () => "",
    init: (block, method) => {
      const when = block.getFieldValue("WHEN") === "back" ? "back" : "lost";
      return [`self.add_event("ovos.internet.${when}", self.${method})   # the house's internet (ovos-PHAL-plugin-network-scanner)`];
    },
  },
});
