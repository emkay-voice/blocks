// Keep the screen [on / sleeping as usual] (emkay-voice/blocks#72): for a
// recipe, a countdown, a lesson – the screen doesn't go dark meanwhile
// (ovos.kiosk.keep_awake, ovos-phal-plugin-browser: the browser's wake lock).
// A device without it just goes on as before.
EmkayBlocks.block({
  type: "emkay_keep_awake",
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "field_dropdown", name: "ON", options: [[t("on"), "on"], [t("off"), "off"]] }],
    previousStatement: null,
    nextStatement: null,
  }),
  fn: {
    kind: "do",
    inputs: [{ key: "on", field: "ON", type: "text" }],
    code: `"""Keep the screen on – or let it sleep as usual again (ovos.kiosk.keep_awake)."""
from ovos_bus_client.message import Message
skill.bus.emit(Message("ovos.kiosk.keep_awake", {"enabled": on == "on"}))`,
  },
});
