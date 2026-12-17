// Emkay does these expressions, one after the other (emkay-voice/blocks#101):
// an expression of your own, made of steps – look up for half a second, then
// happy, then a wink. Each *Emkay looks … for … seconds* inside is a step; the
// screen plays them in order (ovos.face.expression with "steps"). Put it in a
// block of your own and "proud of you" is just a call.
EmkayBlocks.block({
  type: "emkay_face_steps",
  json: (t) => ({
    message0: t("label"),
    message1: "%1",
    args1: [{ type: "input_statement", name: "STEPS" }],
    previousStatement: null,
    nextStatement: null,
  }),
  python: (block, gen, ctx) => {
    ctx.need("fn_face_steps", `def _face_steps(skill, steps):
    """Play an expression of your own on Emkay's face: its steps one after the other (ovos.face.expression with steps)."""
    from ovos_bus_client.message import Message
    steps = [s for s in (steps or []) if s.get("name")][:20]
    if steps:
        skill.bus.emit(Message("ovos.face.expression", {"steps": steps}))`);
    const inner = (gen.statementToCode(block, "STEPS") || "").replace(new RegExp(`^${gen.INDENT}`, "gm"), "");
    return `self._face_steps_building = []\n${inner}_face_steps(self, self._face_steps_building)\nself._face_steps_building = None\n`;
  },
  toolbox: { inputs: { STEPS: { block: { type: "emkay_face_expression", fields: { NAME: "look-up" },
    inputs: { SECS: { shadow: { type: "math_number", fields: { NUM: 0.5 } } } },
    next: { block: { type: "emkay_face_expression", fields: { NAME: "happy" },
      inputs: { SECS: { shadow: { type: "math_number", fields: { NUM: 1 } } } },
      next: { block: { type: "emkay_face_expression", fields: { NAME: "wink" },
        inputs: { SECS: { shadow: { type: "math_number", fields: { NUM: 1 } } } } } } } } } } } },
});
