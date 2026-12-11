// Emkay's face now: the name of the face it has – robot, mark1, led …
// (emkay-voice/blocks#97). From ovos-gui-visage (visage.face.get →
// visage.face.state): "" for a face built from parts that isn't one of the
// named faces, or on a screen without Visage.
EmkayBlocks.block({
  type: "emkay_face_now",
  json: (t) => ({
    message0: t("label"),
    output: null,
  }),
  fn: {
    kind: "value",
    inputs: [],
    code: `"""The name of the face Emkay has now – robot, mark1, led … ("" for one of your own, or without Visage)."""
from ovos_bus_client.message import Message
state = skill.bus.wait_for_response(Message("visage.face.get"), "visage.face.state", timeout=2)
return (state.data.get("preset") or "") if state else ""`,
  },
});
