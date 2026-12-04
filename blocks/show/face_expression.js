// Emkay [blinks / looks surprised / looks sleepy] for … seconds
// (emkay-voice/blocks#2): an expression on Emkay's face for a moment, then
// back – ovos-gui-visage's visage.face.expression (OscillateLabsLLC/ovos-gui-visage#54).
// A face that doesn't have expressions yet just stays as it is.
EmkayBlocks.block({
  type: "emkay_face_expression",
  json: (t) => ({
    message0: `${t("label")} %1 ${t("for")} %2 ${t("seconds")}`,
    args0: [{ type: "field_dropdown", name: "NAME", options: [[t("blink"), "blink"], [t("surprised"), "surprised"], [t("sleepy"), "sleepy"]] },
            { type: "input_value", name: "SECS", check: "Number" }],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
  }),
  fn: {
    kind: "do",
    inputs: [{ key: "name", field: "NAME", type: "text" }, { key: "seconds", input: "SECS", type: "number", default: 2 }],
    code: `"""An expression on Emkay's face for a moment – blink, surprised or sleepy (visage.face.expression)."""
from ovos_bus_client.message import Message
skill.bus.emit(Message("visage.face.expression", {"name": name, "seconds": max(0.5, min(30.0, float(seconds or 2)))}))`,
  },
});
