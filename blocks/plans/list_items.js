// What's on the list …: its items not done yet, as a list of texts – to say
// them one by one, or show them (*show the list*). [] when the list is empty.
EmkayBlocks.block({
  type: "emkay_list_items",
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "field_input", name: "LIST", text: t("default") }],
    output: "Array",
  }),
  python: (block, gen, ctx, Order) => {
    ctx.need("emkay_plans", EmkayBlocks.plansPython);
    ctx.need("emkay_list_items", `def _list_items(skill, name):
    """The items on a list that aren't done yet, as texts."""
    found = _plans(skill, "ovos.lists.items.get", {"list": _plans_list(skill, name)})
    return [str(i.get("text", "")) for i in found.get("items") or [] if not i.get("done")]`);
    return [`_list_items(self, ${ctx.str(String(block.getFieldValue("LIST") || "").trim())})`, Order.FUNCTION_CALL];
  },
});
