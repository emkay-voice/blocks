// Home Assistant: … – say a sentence to Home Assistant's Assist, as if
// someone said it there ("turn on the light in the kitchen"), and Emkay says
// what Home Assistant answers. Through Emkay's own connection to Home
// Assistant (the one set up under "Where should Emkay think?") – or
// ovos-phal-plugin-ha-link on any other OpenVoiceOS: the skill asks over the
// bus (ovos.assist.process), so it has no login or address of its own (#5).
// The sentence is a text in each language, as Home Assistant understands it.
EmkayBlocks.homeAssistantPython = `def _home_assistant(skill, sentence):
    """Home Assistant's answer to a sentence, as if someone said it to Assist – "" if none."""
    from ovos_bus_client.message import Message
    asked = Message("ovos.assist.process", {"utterance": sentence, "lang": skill.lang})
    answer = skill.bus.wait_for_response(asked, "ovos.assist.process.response", timeout=15)
    if answer is None:
        skill.log.warning("Home Assistant didn't answer – is it connected (Emkay: Where should Emkay think?)")
    return ((answer.data.get("speech") if answer else None) or "").strip()`;

EmkayBlocks.block({
  type: "emkay_home_assistant",
  text: true,
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "field_input", name: "TEXT", text: t("default") }],
    previousStatement: null,
    nextStatement: null,
  }),
  python: (block, gen, ctx) => {
    ctx.need("emkay_home_assistant", EmkayBlocks.homeAssistantPython);
    const name = ctx.dialog(block, "home_assistant", [block]);
    const data = ctx.data(block, [block]).replace(/^, /, "") || "None";
    return `answer = _home_assistant(self, self.load_lang(lang=self.lang).render_dialog(${ctx.str(name)}, ${data}))\n` +
      "if answer:\n" + `${gen.INDENT}self.speak(answer)\n`;
  },
});

