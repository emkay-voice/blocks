// What the house's assistant says to … (emkay-voice/blocks#72): the answer
// of a persona – the house's, lent with peers (ovos-peer-persona-plugin), or
// one on this device – asked out of band (ovos.persona.query → ovos.persona.answer,
// OVOS-PERSONA-1 §8.5): the question goes nowhere else. "" when there is no
// assistant; whoever asked out loud hears that it isn't turned on.
EmkayBlocks.skillDialog("assistant_off", "skill.assistant.off");
EmkayBlocks.block({
  type: "emkay_assistant_says",
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "input_value", name: "QUESTION" }],
    output: null,
  }),
  python: (block, gen, ctx, Order) => {
    ctx.need("emkay_assistant_says", `def _assistant_says(skill, question):
    """The answer of the house's assistant (a persona, ovos-persona) – "" when there is none."""
    from ovos_bus_client.message import Message, dig_for_message
    heard = dig_for_message()
    listed = skill.bus.wait_for_response(Message("ovos.persona.list"), "ovos.persona.list.response", timeout=3)
    personas = [p.get("persona_id") for p in (listed.data.get("personas") or []) if p.get("persona_id")] if listed else []
    # on an Emkay that borrows it, the house's assistant is a persona here (ovos-peer-persona-plugin registers it)
    answer = None
    if personas:
        answer = skill.bus.wait_for_response(Message("ovos.persona.query", {"persona_id": personas[0], "utterance": str(question)}),
                                             "ovos.persona.answer", timeout=60)
    said = str((answer.data.get("response") if answer else None) or "").strip()
    if not said:
        skill.log.warning("no answer from an assistant – is the house's assistant turned on (ovos-persona)?")
        if heard and (heard.data or {}).get("utterance"):
            skill.speak_dialog("assistant_off")
    return said`);
    const q = gen.valueToCode(block, "QUESTION", Order.NONE) || '""';
    return [`_assistant_says(self, ${q})`, Order.FUNCTION_CALL];
  },
  toolbox: (t) => ({ inputs: { QUESTION: { shadow: { type: "text", fields: { TEXT: t("example") } } } } }),
});
