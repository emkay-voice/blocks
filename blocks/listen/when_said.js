// When someone says … do …: what Emkay listens for. Each one becomes an
// @intent_handler, its sentences a .intent file per language (generator.js
// writes the handler; this block itself makes no Python).
EmkayBlocks.block({
  type: "emkay_when_said",
  json: (t) => ({
    message0: `${t("label")} %1 %2`,
    args0: [{ type: "input_dummy" }, { type: "input_statement", name: "SENTENCES", check: "sentence" }],
    message1: `${t("do")} %1`,
    args1: [{ type: "input_statement", name: "DO" }],
  }),
  python: () => "",
  toolbox: { inputs: { SENTENCES: { block: { type: "emkay_sentence" } } } },
});
