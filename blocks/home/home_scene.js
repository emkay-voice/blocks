// Start the scene …: a scene from the hub (an IKEA, Hue or Home Assistant
// scene), by its name.
EmkayBlocks.block({
  type: "emkay_home_scene",
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "field_home_name", name: "NAME", text: t("default"), names: "scenes" }],
    previousStatement: null,
    nextStatement: null,
  }),
  python: (block, gen, ctx) => {
    ctx.need("emkay_home", EmkayBlocks.homePython);
    ctx.need("emkay_home_scene", `def _home_scene(skill, name):
    """Start a scene by its name – True when it went."""
    what, ident = _home_find(skill, name, "scene")
    if what != "scene":
        skill.log.warning(f"The home has no scene {name!r}")
        return False
    return bool(_home(skill, "scene.activate", {"id": ident}).get("ok"))`);
    return `_home_scene(self, ${ctx.str(String(block.getFieldValue("NAME") || "").trim())})\n`;
  },
});
