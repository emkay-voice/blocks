// When we're talking and they say something (#42): the skill's converse().
// While the skill is in a conversation – it answered a sentence a moment ago,
// or *keep the conversation going* – it hears what is said next before
// anyone else, so "and tomorrow?" can follow "what's the weather". With an
// "if", only what that is true for is the skill's; without, all of it is.
// *The sentence that was said* is what was said.
EmkayBlocks.CONVERSE_BASE = `try:
    from ovos_workshop.skills.converse import ConversationalSkill
except ImportError:   # an older ovos-workshop: every skill can converse
    from ovos_workshop.skills import OVOSSkill as ConversationalSkill`;
EmkayBlocks.block({
  type: "emkay_when_talking",
  json: (t) => ({
    message0: `${t("label")} %1 ${t("if")} %2`,
    args0: [{ type: "input_dummy" }, { type: "input_value", name: "IF" }],
    message1: `${t("do")} %1`,
    args1: [{ type: "input_statement", name: "DO" }],
  }),
  python: () => "",
  skill: {
    build(list, k) {
      const arms = list.map((b) => {
        const body = k.gen.prefixLines(k.gen.prefixLines(k.gen.statementToCode(b, "DO"), k.gen.INDENT), k.gen.INDENT);
        return `        if ${k.gen.valueToCode(b, "IF", 99) || "True"}:\n${body}            return True`;
      });
      return {
        base: "ConversationalSkill",
        members: [
          `    def can_converse(self, message=None):
        """In a conversation: "when we're talking" decides in converse(), so any sentence may be ours."""
        return True`,
          `    def converse(self, message=None):
        """Something was said while we're talking: ours when the "if" is true – then its blocks happen."""
${arms.join("\n")}
        return False`],
      };
    },
  },
});
