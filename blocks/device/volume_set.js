// Set the volume to … %: mycroft.volume.set, as any OVOS device's volume
// plugin (alsa, and in Emkay ovos-phal-plugin-browser) answers it.
EmkayBlocks.block({
  type: "emkay_volume_set",
  json: (t) => ({
    message0: `${t("label")} %1 ${t("percent")}`,
    args0: [{ type: "input_value", name: "PERCENT", check: "Number" }],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
  }),
  fn: {
    kind: "do",
    inputs: [{ key: "percent", input: "PERCENT", type: "number", default: 50 }],
    code: `"""Set the volume, 0 to 100 percent."""
from ovos_bus_client.message import Message
skill.bus.emit(Message("mycroft.volume.set", {"percent": max(0.0, min(100.0, float(percent or 0))) / 100}))`,
  },
});
