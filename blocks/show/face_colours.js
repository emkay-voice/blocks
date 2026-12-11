// Emkay's own colours: a colour for the eyes and one for the mouth
// (emkay-voice/blocks#97) – ovos-gui-visage's colour tokens over the bus
// (visage.face.set with "colours" as #RRGGBB tokens). The face it had is kept
// for *own face*. A screen without Visage just doesn't change.
EmkayBlocks.block({
  type: "emkay_face_colours",
  json: (t) => {
    const colours = ["red", "orange", "yellow", "green", "turquoise", "blue", "purple", "pink", "white"].map((c) => [t(`c_${c}`), c]);
    return {
      message0: `${t("label")} %1 ${t("mouth")} %2`,
      args0: [
        { type: "field_dropdown", name: "EYES", options: colours },
        { type: "field_dropdown", name: "MOUTH", options: [...colours.slice(-1), ...colours.slice(0, -1)] },
      ],
      inputsInline: true,
      previousStatement: null,
      nextStatement: null,
    };
  },
  fn: {
    kind: "do",
    inputs: [{ key: "eyes", field: "EYES", type: "text" }, { key: "mouth", field: "MOUTH", type: "text" }],
    code: `"""Colours of your own for Emkay's eyes and mouth (visage.face.set with colour tokens). The face it had is kept for *own face*."""
import time
from ovos_bus_client.message import Message
hexes = {"red": "#FF4040", "orange": "#FF9A2E", "yellow": "#FFE14A", "green": "#4CDB6A", "turquoise": "#2EE6D6",
         "blue": "#4A9BFF", "purple": "#A970FF", "pink": "#FF6FC8", "white": "#F2F2F2"}
eye, mouth_colour = hexes.get(eyes, hexes["blue"]), hexes.get(mouth, hexes["white"])
dim = "#" + "".join(f"{int(eye[i:i + 2], 16) * 2 // 5:02X}" for i in (1, 3, 5))   # the eye's own colour, darker
if not hasattr(skill, "_face_before"):
    state = skill.bus.wait_for_response(Message("visage.face.get"), "visage.face.state", timeout=2)
    current = state.data if state else {}
    skill._face_before = {k: current[k] for k in ("eyes", "mouth", "mouthSize", "backdrop", "colours") if current.get(k)}
# Visage saves every change: at most two a second, so a loop can't wear out its config file
wait = getattr(skill, "_face_at", 0) + 0.5 - time.monotonic()
if wait > 0:
    time.sleep(wait)
skill._face_at = time.monotonic()
skill.bus.emit(Message("visage.face.set", {"colours": {"eye": eye, "eyeDim": dim, "accent": eye, "led": eye,
                                                        "mouth": mouth_colour, "matrix": mouth_colour}}))`,
  },
});
