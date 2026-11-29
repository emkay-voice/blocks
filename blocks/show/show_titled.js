// Show a title and a text (#44): a heading over the text – a recipe's name
// over its steps, a word over what it means.
EmkayBlocks.block({
  type: "emkay_show_titled",
  json: (t) => ({
    message0: `${t("label")} %1 ${t("with")} %2`,
    args0: [{ type: "input_value", name: "TITLE" }, { type: "input_value", name: "TEXT" }],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
  }),
  fn: {
    kind: "do",
    inputs: [{ key: "title", input: "TITLE", type: "text", default: "" }, { key: "text", input: "TEXT", type: "text", default: "" }],
    code: `"""Show a title, and a text under it, on the screen."""
skill.gui.show_text(str(text), title=str(title))`,
  },
  toolbox: { inputs: { TITLE: { shadow: { type: "text", fields: { TEXT: "Pancakes" } } }, TEXT: { shadow: { type: "text", fields: { TEXT: "Eggs, milk, flour" } } } } },
});
