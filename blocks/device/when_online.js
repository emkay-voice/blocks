// When Emkay [goes local only / goes online again / loses the internet /
// gets the internet]: a starter (emkay-voice/blocks#71) – Guardian's switch
// (ovos.local_only.changed) or the device's connection (mycroft.internet.*).
EmkayBlocks.block({
  type: "emkay_when_online",
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "field_dropdown", name: "WHEN", options: [[t("local_only"), "local_only"], [t("online"), "online"],
                                                             [t("disconnected"), "disconnected"], [t("connected"), "connected"]] }],
    message1: `${t("do")} %1`,
    args1: [{ type: "input_statement", name: "DO" }],
  }),
  python: () => "",
  hat: {
    guard: (block) => {
      const w = block.getFieldValue("WHEN");
      if (w === "local_only") return "    if not message or not message.data.get(\"enabled\"):\n        return\n";
      if (w === "online") return "    if not message or message.data.get(\"enabled\"):\n        return\n";
      return "";
    },
    init: (block, method) => {
      const w = block.getFieldValue("WHEN");
      const msg = { local_only: "ovos.local_only.changed", online: "ovos.local_only.changed",
                    disconnected: "mycroft.internet.disconnected", connected: "mycroft.internet.connected" }[w] || "ovos.local_only.changed";
      return [`self.add_event("${msg}", self.${method})   # Guardian (ovos-PHAL-plugin-netpolicy) or the device`];
    },
  },
});
