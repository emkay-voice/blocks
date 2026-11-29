// When someone asks something – the answer is …: the skill works out the
// answer itself (OpenVoiceOS' common query), from what was asked
// (emkay-voice/blocks#29). When someone asks something, OpenVoiceOS asks
// every skill that answers questions; this one answers when its answer
// block gives something – a text, or a text and how sure it is (0..1) – and
// gives the question on when it gives nothing.
EmkayBlocks.block({
  type: "emkay_when_asked_any",
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "input_dummy" }],
    message1: `${t("answer")} %1`,
    args1: [{ type: "input_value", name: "ANSWER" }],
  }),
  python: () => "",
  toolbox: { inputs: { ANSWER: { block: { type: "emkay_asked" } } } },
  skill: {
    build(list, k) {
      const answers = list.map((b) => k.gen.valueToCode(b, "ANSWER", 99) || "None");
      return {
        imports: ["from ovos_workshop.decorators import common_query"],
        members: [`    @common_query()
    def match_common_query(self, phrase, lang):
        """Someone asked something: (our answer, how sure 0..1), or None if it isn't ours."""
        found = []
        for answer in (${answers.map((a) => `lambda: ${a}`).join(", ")},):
            answer = answer()
            if isinstance(answer, (tuple, list)) and answer and answer[0]:
                found.append((str(answer[0]), float(answer[1]) if len(answer) > 1 else 0.8))
            elif answer:
                found.append((str(answer), 0.8))
        return max(found, key=lambda a: a[1]) if found else None`],
      };
    },
  },
});
