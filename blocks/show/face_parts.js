// Build Emkay's face from parts: eyes, mouth, how big the mouth is, and what's
// behind them (emkay-voice/blocks#97) – each a part of ovos-gui-visage's face,
// set over the bus (visage.face.set). The face it had is kept for *own face*.
// A screen without Visage just doesn't change.
EmkayBlocks.block({
  type: "emkay_face_parts",
  json: (t) => ({
    message0: `${t("label")} %1 ${t("mouth")} %2 %3 ${t("on")} %4`,
    args0: [
      { type: "field_dropdown", name: "EYES", options: ["lens", "ring", "block", "visor", "aperture", "mono", "oval", "pixel", "dot"].map((e) => [t(`e_${e}`), e]) },
      { type: "field_dropdown", name: "MOUTH", options: ["outline", "solid", "matrix", "waveform", "bars", "grille", "orb", "none"].map((m) => [t(`m_${m}`), m]) },
      { type: "field_dropdown", name: "SIZE", options: [[t("regular"), "regular"], [t("large"), "large"]] },
      { type: "field_dropdown", name: "BACKDROP", options: [[t("b_none"), "none"], [t("b_mark1"), "mark1"]] },
    ],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
  }),
  fn: {
    kind: "do",
    inputs: [{ key: "eyes", field: "EYES", type: "text" }, { key: "mouth", field: "MOUTH", type: "text" },
             { key: "size", field: "SIZE", type: "text" }, { key: "backdrop", field: "BACKDROP", type: "text" }],
    code: `"""Build Emkay's face from parts – eyes, mouth, mouth size, backdrop (visage.face.set). The face it had is kept for *own face*."""
import time
from ovos_bus_client.message import Message
if not hasattr(skill, "_face_before"):
    state = skill.bus.wait_for_response(Message("visage.face.get"), "visage.face.state", timeout=2)
    current = state.data if state else {}
    skill._face_before = {k: current[k] for k in ("eyes", "mouth", "mouthSize", "backdrop", "colours") if current.get(k)}
# Visage saves every change: at most two a second, so a loop can't wear out its config file
wait = getattr(skill, "_face_at", 0) + 0.5 - time.monotonic()
if wait > 0:
    time.sleep(wait)
skill._face_at = time.monotonic()
skill.bus.emit(Message("visage.face.set", {"eyes": eyes, "mouth": mouth, "mouthSize": size, "backdrop": backdrop}))`,
  },
});
