// Back to the face: what the skill showed goes away (emkay-voice/blocks#2).
EmkayBlocks.block({
  type: "emkay_clear_screen",
  json: (t) => ({
    message0: t("label"),
    previousStatement: null,
    nextStatement: null,
  }),
  fn: {
    kind: "do",
    inputs: [],
    code: `"""Take away what the skill shows on the screen: back to the face."""
skill.gui.release()`,
  },
});
