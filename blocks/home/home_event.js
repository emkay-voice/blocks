// The home event's …: in "When … in the home", which device or room it was
// (its name), the button, or the battery's % – "" when it isn't there.
EmkayBlocks.block({
  type: "emkay_home_event",
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "field_dropdown", name: "WHAT", options: [[t("device"), "device"], [t("room"), "room"], [t("button"), "button"], [t("battery"), "battery"]] }],
    output: null,
  }),
  python: (block, gen, ctx, Order) => {
    ctx.need("emkay_home", EmkayBlocks.homePython);
    ctx.need("emkay_home_event_info", `def _home_event_info(skill, message, what):
    """The device's or room's name of a home event, its button, or the battery's % ("" when it isn't there)."""
    data = (message.data if message else None) or {}
    if what in ("device", "room"):
        ident = data.get(what)
        if not ident:
            return ""
        found = _home(skill, f"{what}.get", {"id": ident})
        return (found.get(what) or {}).get("name") or ""
    value = (data.get("data") or {}).get(what)
    return "" if value is None else value`);
    return [`_home_event_info(self, message, ${JSON.stringify(block.getFieldValue("WHAT"))})`, Order.FUNCTION_CALL];
  },
});
