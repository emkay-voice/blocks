// When nobody understood …: the skill is a fallback too (#1). When no skill
// understood a sentence, OpenVoiceOS lets the fallbacks try, one by one,
// before "I don't understand". With words under it, the block only takes a
// sentence with one of them in it (a .voc file per language); with none, it
// takes every sentence nobody understood.
EmkayBlocks.block({
  type: "emkay_when_not_understood",
  json: (t) => ({
    message0: `${t("label")} %1 %2`,
    args0: [{ type: "input_dummy" }, { type: "input_statement", name: "SENTENCES", check: "sentence" }],
    message1: `${t("do")} %1`,
    args1: [{ type: "input_statement", name: "DO" }],
  }),
  python: () => "",
  toolbox: { inputs: { SENTENCES: { block: { type: "emkay_sentence" } } } },
  skill: {
    build(list, k) {
      const lists = {}, members = [], words = [];
      list.forEach((b, i) => {
        const said = k.chain(b, "SENTENCES");
        const voc = said.length ? `nobody_understood_${i + 1}` : null;
        if (voc) lists[`${voc}.voc`] = k.lines(said);
        words.push(voc ? JSON.stringify(voc) : "None");
        const body = k.gen.prefixLines(k.gen.statementToCode(b, "DO"), k.gen.INDENT);
        members.push(`    @fallback_handler(priority=80)
    def handle_not_understood_${i + 1}(self, message):
        """Nobody understood: True when it was ours, False lets the next fallback try."""
        if not self._said(message, ${words[i]}):
            return False
${body.replace(/\n$/, "")}${body.trim() ? "\n" : ""}        return True`);
      });
      members.unshift(`    def can_answer(self, message):
        """Asked before the fallbacks run: is this sentence one for us?"""
        return getattr(self, "_answers_anything", False) or any(self._said(message, words) for words in [${words.join(", ")}])`,
      `    def _said(self, message, words):
        """Was one of the words (a .voc file) in what was said? None: anything."""
        if words is None:
            return True
        lang = SessionManager.get(message).lang or self.lang
        said = message.data.get("utterances") or [message.data.get("utterance", "")]
        return any(self.voc_match(s, words, lang=lang) for s in said)`);
      return {
        base: "FallbackSkill",
        imports: ["from ovos_bus_client.session import SessionManager", "from ovos_workshop.decorators import fallback_handler"],
        lists, members,
      };
    },
  },
});
