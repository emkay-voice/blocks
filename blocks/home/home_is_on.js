// … is on: true when the device is on – for a room, when one of its lights is.
EmkayBlocks.block({
  type: "emkay_home_is_on",
  json: (t) => ({
    message0: `%1 ${t("label")}`,
    args0: [{ type: "field_home_name", name: "NAME", text: t("default"), names: "places" }],
    output: "Boolean",
  }),
  python: (block, gen, ctx, Order) => {
    ctx.need("emkay_home", EmkayBlocks.homePython);
    ctx.need("emkay_home_is_on", `def _home_is_on(skill, name):
    """Whether a device is on – for a room, whether one of its lights is."""
    devices = _home_devices(skill, name)
    lights = [d for d in devices if d.get("kind") == "light"] if len(devices) > 1 else devices
    return any((d.get("state") or {}).get("on") for d in lights)`);
    return [`_home_is_on(self, ${ctx.str(String(block.getFieldValue("NAME") || "").trim())})`, Order.FUNCTION_CALL];
  },
});
