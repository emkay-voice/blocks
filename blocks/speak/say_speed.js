// Say … [slowly / fast] (emkay-voice/blocks#3): the line as SSML,
// <prosody rate="slow">. A voice that reads it speaks slower or faster –
// Emkay's own Piper voices and the browser's voices do – and any other voice
// gets the plain line: OpenVoiceOS takes the markup away for it. The
// .dialog stays plain, so the skill works on every OVOS and every TTS.
EmkayBlocks.block({
  type: "emkay_say_speed",
  text: true,
  json: (t) => ({
    message0: `${t("label")} %1 %2`,
    args0: [{ type: "field_input", name: "TEXT", text: t("default") },
            { type: "field_dropdown", name: "SPEED", options: [[t("slow"), "slow"], [t("x_slow"), "x-slow"], [t("fast"), "fast"]] }],
    previousStatement: null,
    nextStatement: null,
  }),
  python: (block, gen, ctx) => {
    ctx.need("emkay_say_speed", `def _say_speed(skill, line, speed):
    """Say a line slowly or fast: SSML prosody, for a voice that reads it (any other gets the plain line)."""
    from xml.sax.saxutils import escape
    skill.speak(f'<speak><prosody rate="{speed}">{escape(line)}</prosody></speak>')`);
    const name = ctx.dialog(block, "say", [block]);
    const data = ctx.data(block, [block]).replace(/^, /, "") || "None";
    return `_say_speed(self, self.load_lang(lang=self.lang).render_dialog(${ctx.str(name)}, ${data}), ` +
      `${ctx.str(block.getFieldValue("SPEED") || "slow")})\n`;
  },
});
