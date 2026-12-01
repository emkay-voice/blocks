// When the … of … goes above / below …: a starter on the home's readings
// (ovos.home.changed) – the bathroom gets humid, the coffee machine draws
// power, it gets cold in the living room. It starts once as the reading
// crosses the line, not again until it has been back. Empty name: any device.
EmkayBlocks.homeCrossedPython = `def _home_crossed(skill, message, key, reading, name, above, limit):
    """Whether a reading of what a name means just went above (or below) a limit."""
    seen = skill.__dict__.setdefault("_home_seen", {})
    ids, crossed = None, False
    for d in ((message.data if message else None) or {}).get("devices") or []:
        value = (d.get("state") or {}).get(reading)
        if not isinstance(value, (int, float)) or isinstance(value, bool):
            continue
        if ids is None:
            ids = {x["id"] for x in _home_devices(skill, name)} if str(name or "").strip() else None
        if ids is not None and d.get("id") not in ids:
            continue
        before = seen.get((key, d.get("id")))
        seen[(key, d.get("id"))] = value
        over = value > limit if above else value < limit
        was = before is not None and (before > limit if above else before < limit)
        crossed = crossed or (over and not was)
    return crossed`;

EmkayBlocks.block({
  type: "emkay_when_home_reading",
  json: (t) => ({
    message0: `${t("label")} %1 ${t("of")} %2 %3 %4`,
    args0: [
      { type: "field_dropdown", name: "WHAT", options: EmkayBlocks.homeReadings(t) },
      { type: "field_home_name", name: "NAME", text: t("default"), names: "readings" },
      { type: "field_dropdown", name: "HOW", options: [[t("above"), "above"], [t("below"), "below"]] },
      { type: "field_number", name: "LIMIT", value: 25 },
    ],
    message1: `${t("do")} %1`,
    args1: [{ type: "input_statement", name: "DO" }],
  }),
  python: () => "",
  hat: {
    guard: (block, need) => {
      need("emkay_home", EmkayBlocks.homePython);
      need("emkay_home_crossed", EmkayBlocks.homeCrossedPython);
      const name = JSON.stringify(String(block.getFieldValue("NAME") || "").trim());
      const above = block.getFieldValue("HOW") !== "below" ? "True" : "False";
      return `    if not _home_crossed(self, message, ${JSON.stringify([block.getFieldValue("WHAT"), String(block.getFieldValue("NAME") || "").trim(), block.getFieldValue("HOW"), Number(block.getFieldValue("LIMIT")) || 0].join(" "))}, ${JSON.stringify(block.getFieldValue("WHAT"))}, ${name}, ` +
        `${above}, ${Number(block.getFieldValue("LIMIT")) || 0}):\n        return\n`;
    },
    init: (block, method) => [`self.add_event("ovos.home.changed", self.${method})   # the home's readings (ovos-PHAL-plugin-home)`],
  },
});
