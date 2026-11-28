// When Emkay starts: a starter (emkay-voice/blocks#1) – a welcome, or setting
// something up. Runs at the end of the skill's initialize().
EmkayBlocks.block({
  type: "emkay_on_start",
  json: (t) => ({
    message0: t("label"),
    message1: `${t("do")} %1`,
    args1: [{ type: "input_statement", name: "DO" }],
  }),
  python: () => "",
  hat: { init: (block, method) => [`self.${method}()`] },
});
