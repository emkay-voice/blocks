// One paragraph of a text for Something to read: the reading pipeline
// pauses between them.
EmkayBlocks.block({
  type: "emkay_paragraph",
  text: true,
  json: (t) => ({
    message0: "¶ %1",
    args0: [{ type: "field_input", name: "TEXT", text: t("default") }],
    previousStatement: "paragraph", nextStatement: "paragraph",
  }),
  python: () => "",
});
