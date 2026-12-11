// Let me choose Emkay's face: ovos-gui-visage's own face picker on the screen
// (emkay-voice/blocks#97, visage.face.picker). What you pick there is your
// face from then on – *own face* doesn't undo it. A screen without Visage
// just doesn't change.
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
    code: `"""Open Visage's face picker on the screen, to choose Emkay's face (visage.face.picker)."""
from ovos_bus_client.message import Message
skill.bus.emit(Message("visage.face.picker"))`,
  },
});
