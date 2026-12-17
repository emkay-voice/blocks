// Let me choose Emkay's face: the screen's own face picker
// (emkay-voice/blocks#97, ovos.face.picker – in Emkay, the faces under ⚙).
// What you pick there is your face from then on – *own face* doesn't undo it.
// A screen without a picker just stays as it is.
EmkayBlocks.block({
  type: "emkay_face_picker",
  json: (t) => ({
    message0: t("label"),
    previousStatement: null,
    nextStatement: null,
  }),
  fn: {
    kind: "do",
    inputs: [],
    code: `"""Open the screen's face picker, to choose Emkay's face (ovos.face.picker)."""
from ovos_bus_client.message import Message
skill.bus.emit(Message("ovos.face.picker"))`,
  },
});
