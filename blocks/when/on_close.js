// When the skill closes (emkay-voice/blocks#23): Emkay stops, or the skill is
// changed or removed – tidying up: what it started is stopped, what it
// keeps is saved.
EmkayBlocks.block({
  type: "emkay_on_close",
  json: (t) => ({
    message0: t("label"),
    message1: `${t("do")} %1`,
    args1: [{ type: "input_statement", name: "DO" }],
  }),
  python: () => "",
  skill: {
    build(list, k) {
      const body = list.map((b) => k.gen.prefixLines(k.gen.statementToCode(b, "DO"), k.gen.INDENT)).join("").replace(/\n$/, "");
      return {
        members: [`    def shutdown(self, message=None):
        """The skill closes: Emkay stops, or the skill is changed or removed."""
${body || "        pass"}`],
      };
    },
  },
});
