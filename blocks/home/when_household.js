// When [the first one comes home / the last one leaves] (emkay-voice/blocks#74):
// the house waking up and going empty – turn the heat up, the lights off. Of
// the devices followed on the house's page "On the network".
EmkayBlocks.block({
  type: "emkay_when_household",
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "field_dropdown", name: "WHEN", options: [[t("first"), "first"], [t("last"), "last"]] }],
    message1: `${t("do")} %1`,
    args1: [{ type: "input_statement", name: "DO" }],
  }),
  python: () => "",
  hat: {
    guard: (block, need) => {
      need("emkay_netscan", EmkayBlocks.netscanPython);
      // the scanner tells the bus after it has counted the one who came or went
      return block.getFieldValue("WHEN") === "last"
        ? "    if _people_home(self):\n        return\n"
        : "    if len(_people_home(self)) != 1:\n        return\n";
    },
    init: (block, method) => {
      const when = block.getFieldValue("WHEN") === "last" ? "left" : "arrived";
      return [`self.add_event("ovos.presence.${when}", self.${method})   # who comes and goes (ovos-PHAL-plugin-network-scanner)`];
    },
  },
});
