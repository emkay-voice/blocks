// Emkay [looks happy / laughs / winks …] for … seconds (emkay-voice/blocks#2,
// #101): an expression on Emkay's face for a moment, then back – the screen's
// ovos.face.expression (ovos-gui-web). The names are the ones on its
// expressions sheet; a face without expressive eyes shows the nearest it has.
// Inside *Emkay does these expressions* it is one step of them.
EmkayBlocks.FACE_EXPRESSIONS = ["happy", "sad", "surprised", "laughing", "proud", "wink", "loving", "singing", "shy",
  "skeptical", "confused", "thinking", "pondering", "working", "almost", "sleepy", "yawning", "tired", "panting",
  "dizzy", "cross-eyed", "eye-roll", "crazy", "evil", "blink", "look-left", "look-right", "look-up", "look-down"];
EmkayBlocks.block({
  type: "emkay_face_expression",
  json: (t) => ({
    message0: `${t("label")} %1 ${t("for")} %2 ${t("seconds")}`,
    args0: [{ type: "field_dropdown", name: "NAME", options: EmkayBlocks.FACE_EXPRESSIONS.map((x) => [t(x.replace(/-/g, "_")), x]) },
            { type: "input_value", name: "SECS", check: "Number" }],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
  }),
  fn: {
    kind: "do",
    inputs: [{ key: "name", field: "NAME", type: "text" }, { key: "seconds", input: "SECS", type: "number", default: 2 }],
    code: `"""An expression on Emkay's face for a moment – happy, laughing, a wink … (ovos.face.expression). Inside *Emkay does these expressions* it is one of the steps."""
from ovos_bus_client.message import Message
step = {"name": name, "seconds": max(0.3, min(30.0, float(seconds or 2)))}
building = getattr(skill, "_face_steps_building", None)
if building is not None:
    building.append(step)
else:
    skill.bus.emit(Message("ovos.face.expression", step))`,
  },
});
