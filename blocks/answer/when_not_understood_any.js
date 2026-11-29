// When nobody understood – try …: the skill decides itself whether a
// sentence nobody understood is one for it (emkay-voice/blocks#36). What the
// block in it gives says so: something (yes, a text, a number) – it was
// ours; nothing – the next fallback tries. "the sentence that was said" is
// what nobody understood.
EmkayBlocks.block({
  type: "emkay_when_not_understood_any",
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "input_dummy" }],
    message1: `${t("try")} %1`,
    args1: [{ type: "input_value", name: "TRY" }],
  }),
  python: () => "",
  toolbox: { inputs: { TRY: { block: { type: "logic_boolean" } } } },
  skill: {
    build(list, k) {
      return {
        base: "FallbackSkill",
        imports: ["from ovos_workshop.decorators import fallback_handler"],
        members: [
          `    #: "when nobody understood – try" takes any sentence (can_answer)
    _answers_anything = True`,
          `    def can_answer(self, message):
        """Asked before the fallbacks run: the blocks in "try" decide, so any sentence may be ours."""
        return True`,
          ...list.map((b, i) => `    @fallback_handler(priority=85)
    def handle_not_understood_try_${i + 1}(self, message):
        """Nobody understood: what the block gives says whether it was ours – nothing lets the next fallback try."""
        return bool(${k.gen.valueToCode(b, "TRY", 99) || "False"})`)],
      };
    },
  },
});
