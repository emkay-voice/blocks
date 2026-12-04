// The background music [faster / slower / softer / louder] (emkay-voice/blocks#71):
// a tempo change comes on the next bar line, without a stop.
EmkayBlocks.block({
  type: "emkay_background_change",
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "field_dropdown", name: "HOW", options: [[t("faster"), "faster"], [t("slower"), "slower"], [t("softer"), "softer"], [t("louder"), "louder"]] }],
    previousStatement: null,
    nextStatement: null,
  }),
  fn: {
    kind: "do",
    inputs: [{ key: "how", field: "HOW", type: "text" }],
    code: `"""The background music a little faster, slower, softer or louder."""
from ovos_bus_client.message import Message
now = skill.bus.wait_for_response(Message("ovos.jamband.background.status"), "ovos.jamband.background.status.response", timeout=3)
if not now or not now.data.get("playing"):
    return
if how in ("faster", "slower"):
    tempo = int(now.data.get("tempo") or 100)
    tempo = round(tempo * (1.12 if how == "faster" else 1 / 1.12))
    skill.bus.emit(Message("ovos.jamband.background.tempo", {"tempo": max(40, min(220, tempo))}))
else:
    # the band doesn't say its volume: the skill keeps the one it asked for
    volume = float(getattr(skill, "_background_volume", 0.45)) + (0.15 if how == "louder" else -0.15)
    skill._background_volume = round(max(0.05, min(1.0, volume)), 2)
    skill.bus.emit(Message("ovos.jamband.background.volume", {"volume": skill._background_volume}))`,
  },
});
