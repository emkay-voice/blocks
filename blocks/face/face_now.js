// Emkay's face now: the name of the face it has – robot, mark1, led …
// (emkay-voice/blocks#97). From the screen (ovos.face.get →
// ovos.face.state): "" for a face built from parts that isn't one of the
// named faces, or on a screen that doesn't answer.
EmkayBlocks.block({
  type: "emkay_face_now",
  json: (t) => ({
    message0: t("label"),
    output: null,
  }),
  fn: {
    kind: "value",
    inputs: [],
    code: `"""The name of the face Emkay has now – robot, mark1, led … ("" for one of your own, or when the screen doesn't say)."""
from ovos_bus_client.message import Message
state = skill.bus.wait_for_response(Message("ovos.face.get"), "ovos.face.state", timeout=2)
if not state:
    return ""
data = state.data
return "" if data.get("eyes") or data.get("mouth") or data.get("colours") else (data.get("preset") or "")`,
  },
});
