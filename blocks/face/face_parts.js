// Build Emkay's face from parts: eyes, mouth and how big the mouth is
// (emkay-voice/blocks#97, #101) – set over the bus on the screen
// (ovos-gui-web: ovos.face.set). The face it had is kept for *own face*.
// A screen that can't change its face just stays as it is.
EmkayBlocks.block({
  type: "emkay_face_parts",
  json: (t) => ({
    message0: `${t("label")} %1 ${t("mouth")} %2 %3`,
    args0: [
      { type: "field_dropdown", name: "EYES", options: ["lens", "ring", "block", "visor", "aperture", "mono", "oval", "pixel", "dot"].map((e) => [t(`e_${e}`), e]) },
      { type: "field_dropdown", name: "MOUTH", options: ["outline", "solid", "matrix", "waveform", "bars", "grille", "orb", "none"].map((m) => [t(`m_${m}`), m]) },
      { type: "field_dropdown", name: "SIZE", options: [[t("regular"), "regular"], [t("large"), "large"]] },
    ],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
  }),
  fn: {
    kind: "do",
    inputs: [{ key: "eyes", field: "EYES", type: "text" }, { key: "mouth", field: "MOUTH", type: "text" },
             { key: "size", field: "SIZE", type: "text" }],
    code: `"""Build Emkay's face from parts – eyes, mouth and mouth size (ovos.face.set). The face it had is kept for *own face*."""
import time
from ovos_bus_client.message import Message
if not hasattr(skill, "_face_before"):
    state = skill.bus.wait_for_response(Message("ovos.face.get"), "ovos.face.state", timeout=2)
    current = state.data if state else {}
    skill._face_before = ({"pack": current["pack"]} if current.get("pack") else
                          {k: current[k] for k in ("preset", "eyes", "mouth", "mouthSize", "colours") if current.get(k)})
# Emkay keeps every face change for the next start: at most two a second, so a loop can't wear out its settings
wait = getattr(skill, "_face_at", 0) + 0.5 - time.monotonic()
if wait > 0:
    time.sleep(wait)
skill._face_at = time.monotonic()
# the Mark 1's ring eyes and dot-matrix mouth have the Mark 1's names on the screen
eyes, mouth = {"ring": "mark1-ring"}.get(eyes, eyes), {"matrix": "mark1-matrix"}.get(mouth, mouth)
skill.bus.emit(Message("ovos.face.set", {"eyes": eyes, "mouth": mouth, "mouthSize": size}))`,
  },
});
