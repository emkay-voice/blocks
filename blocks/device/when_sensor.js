// When the device's … changes: a starter (emkay-voice/blocks#5) – the phone is
// put down, the charger is plugged in, it turns to the side. *The message's
// state* is the new reading.
EmkayBlocks.block({
  type: "emkay_when_sensor",
  json: (t) => ({
    message0: `${t("label")} %1 ${t("changes")}`,
    args0: [{ type: "field_dropdown", name: "SENSOR", options: EmkayBlocks.sensorOptions(t) }],
    message1: `${t("do")} %1`,
    args1: [{ type: "input_statement", name: "DO" }],
  }),
  python: () => "",
  hat: {
    guard: (block) => `    if not message or message.data.get("sensor_id") != ${JSON.stringify(block.getFieldValue("SENSOR"))}:\n        return\n`,
    init: (block, method) => [
      `self.add_event("ovos.phal.sensor", self.${method})   # the device's sensors (ovos-phal-plugin-browser)`,
      `self.add_event("ovos.phal.binary_sensor", self.${method})`,
    ],
  },
});
