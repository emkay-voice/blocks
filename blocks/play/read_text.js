// A text for Something to read: its title (per language), and its
// paragraphs under it.
EmkayBlocks.block({
  type: "emkay_read_text",
  text: true,
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "field_input", name: "TEXT", text: t("default") }],
    message1: "%1",
    args1: [{ type: "input_statement", name: "PARAGRAPHS", check: "paragraph" }],
    previousStatement: "read_text", nextStatement: "read_text",
  }),
  python: () => "",
});
