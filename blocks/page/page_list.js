// A list on the page (emkay-voice/blocks#101): one line for each thing in it,
// or tiles side by side, or a grid three to a row.
EmkayBlocks.block({
  type: "emkay_page_list",
  json: (t) => ({
    message0: `${t("label")} %1 %2`,
    args0: [{ type: "input_value", name: "LIST", check: "Array" },
            { type: "field_dropdown", name: "STYLE", options: [[t("lines"), "lines"], [t("tiles"), "tiles"], [t("grid"), "grid"]] }],
    previousStatement: null,
    nextStatement: null,
  }),
  python: (block, gen, ctx, Order) => {
    EmkayBlocks.pagePython.need(ctx);
    ctx.need("page_list", `def _page_list(skill, items, style):
    """A list for a page: one entry for each thing in it."""
    if not isinstance(items, (list, tuple)):
        items = [] if items in ("", None) else [items]
    node = {"type": "list", "each": [{"title": str(x)} for x in items if str(x).strip()], "item": {"title": "{{.title}}"}}
    if style in ("tiles", "grid"):
        node["style"] = style
    return node`);
    const list = gen.valueToCode(block, "LIST", Order.NONE) || "[]";
    return `_page_add(self, _page_list(self, ${list}, ${ctx.str(block.getFieldValue("STYLE") || "lines")}))\n`;
  },
  toolbox: { inputs: { LIST: { block: { type: "lists_create_with", extraState: { itemCount: 3 },
    inputs: { ADD0: { shadow: { type: "text", fields: { TEXT: "🥛" } } }, ADD1: { shadow: { type: "text", fields: { TEXT: "🍞" } } }, ADD2: { shadow: { type: "text", fields: { TEXT: "🍎" } } } } } } } },
});
