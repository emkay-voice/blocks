// One line of markdown, inside a markdown block on the page. (Its texts are kept
// in the block, never in a .dialog file, where a line that starts with # is a comment.)
EmkayBlocks.block({
  type: "emkay_markdown_line",
  text: true,
  json: (t) => ({
    message0: "│ %1",
    args0: [{ type: "field_input", name: "TEXT", text: t("default") }],
    previousStatement: "markdown_line", nextStatement: "markdown_line",
  }),
  python: () => "",
});
