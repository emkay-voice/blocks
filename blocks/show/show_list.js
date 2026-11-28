// Show a list on the screen – a shopping list, today's plan – one line each
// (emkay-voice/blocks#2).
EmkayBlocks.block({
  type: "emkay_show_list",
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "input_value", name: "LIST", check: "Array" }],
    previousStatement: null,
    nextStatement: null,
  }),
  fn: {
    kind: "do",
    inputs: [{ key: "items", input: "LIST", type: "text", default: "" }],
    code: `"""Show a list on the screen, a line for each thing in it."""
if not isinstance(items, (list, tuple)):
    items = [items]
skill.gui.show_text("\\n".join(f"• {x}" for x in items if str(x).strip()))`,
  },
  toolbox: { inputs: { LIST: { block: { type: "lists_create_with", extraState: { itemCount: 3 },
    inputs: { ADD0: { shadow: { type: "text", fields: { TEXT: "🥛" } } }, ADD1: { shadow: { type: "text", fields: { TEXT: "🍞" } } }, ADD2: { shadow: { type: "text", fields: { TEXT: "🍎" } } } } } } } },
});
