// When someone says stop (emkay-voice/blocks#23): OpenVoiceOS' own "stop",
// which every skill hears – ending a timer, a game or something that keeps
// going. With an "if", the skill only takes the stop while that is true, so
// a "stop" meant for the music isn't taken by a skill that has nothing going.
EmkayBlocks.block({
  type: "emkay_on_stop",
  json: (t) => ({
    message0: `${t("label")} %1 ${t("if")} %2`,
    args0: [{ type: "input_dummy" }, { type: "input_value", name: "IF" }],
    message1: `${t("do")} %1`,
    args1: [{ type: "input_statement", name: "DO" }],
  }),
  python: () => "",
  skill: {
    build(list, k) {
      const conds = [], bodies = [];
      for (const b of list) {
        conds.push(k.gen.valueToCode(b, "IF", 99) || "True");
        bodies.push(k.gen.statementToCode(b, "DO"));
      }
      const body = bodies.map((s) => k.gen.prefixLines(s, k.gen.INDENT)).join("").replace(/\n$/, "");
      return {
        members: [`    def can_stop(self, message=None):
        """Someone said "stop": is something of ours going?"""
        return bool(${conds.length === 1 ? conds[0] : `(${conds.join(") or (")})`})`,
        `    def stop(self, message=None):
        """Someone said "stop" (OpenVoiceOS' stop)."""
${body || "        pass"}`],
      };
    },
  },
});
