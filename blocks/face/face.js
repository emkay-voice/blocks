// Emkay's face: another face and colours – a robot, a Mark 1, LED eyes …
// (emkay-voice/blocks#2, #101). It asks the screen itself over the bus
// (ovos-gui-web: ovos.face.set); the face it had is kept, and *own face* puts
// it back. A screen that can't change its face just stays as it is.
EmkayBlocks.block({
  type: "emkay_face",
  json: (t) => ({
    message0: `${t("label")} %1 ${t("colours")} %2`,
    args0: [
      { type: "field_dropdown", name: "FACE", options: ["robot", "mark1", "retro", "scanner", "led", "camera", "pod", "orbit", "buddy", "hybrid", "visage", "emkay"].map((f) => [t(f), f]) },
      { type: "field_dropdown", name: "COLOURS", options: [[t("same"), ""], ...["ember", "mint", "rose", "ice", "visage", "mark1"].map((c) => [t(`c_${c}`), c])] },
    ],
    previousStatement: null,
    nextStatement: null,
  }),
  fn: {
    kind: "do",
    inputs: [{ key: "face", field: "FACE", type: "text" }, { key: "colourway", field: "COLOURS", type: "text" }],
    code: `"""Give Emkay another face (and colours) – on the screen (ovos.face.set). The face it had is kept for *own face*."""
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
change = {"preset": face}
if colourway:
    change["colours"] = colourway
skill.bus.emit(Message("ovos.face.set", change))`,
  },
});
