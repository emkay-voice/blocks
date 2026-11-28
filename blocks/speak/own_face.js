// Emkay's own face again: the face it had before *Emkay's face* changed it
// (emkay-voice/blocks#2).
EmkayBlocks.block({
  type: "emkay_own_face",
  json: (t) => ({
    message0: t("label"),
    previousStatement: null,
    nextStatement: null,
  }),
  fn: {
    kind: "do",
    inputs: [],
    code: `"""Emkay's own face again: the one it had before the skill changed it."""
from ovos_bus_client.message import Message
before = getattr(skill, "_face_before", None)
if before:
    skill.bus.emit(Message("visage.face.set", before))
    del skill._face_before`,
  },
});
