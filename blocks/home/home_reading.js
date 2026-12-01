// The … of …: a reading – the temperature in the living room, the power of
// the coffee machine, how open the blind is. For a room, the average of its
// devices that have it. "" when there is none.
EmkayBlocks.homeReadings = (t) => [
  "temperature", "humidity", "co2", "power", "illuminance", "battery", "brightness", "target_temperature", "position",
].map((r) => [t(r), r]);

EmkayBlocks.block({
  type: "emkay_home_reading",
  json: (t) => ({
    message0: `%1 ${t("of")} %2`,
    args0: [
      { type: "field_dropdown", name: "WHAT", options: EmkayBlocks.homeReadings(t) },
      { type: "field_home_name", name: "NAME", text: t("default"), names: "readings" },
    ],
    output: null,
  }),
  python: (block, gen, ctx, Order) => {
    ctx.need("emkay_home", EmkayBlocks.homePython);
    ctx.need("emkay_home_reading", `def _home_reading(skill, reading, name):
    """A device's reading – for a room, the average of its devices that have it ("" for none)."""
    values = [(d.get("state") or {}).get(reading) for d in _home_devices(skill, name)]
    values = [v for v in values if isinstance(v, (int, float)) and not isinstance(v, bool)]
    if not values:
        return ""
    value = round(sum(values) / len(values), 1)
    return int(value) if value == int(value) else value`);
    return [`_home_reading(self, ${JSON.stringify(block.getFieldValue("WHAT"))}, ${ctx.str(String(block.getFieldValue("NAME") || "").trim())})`, Order.FUNCTION_CALL];
  },
});
