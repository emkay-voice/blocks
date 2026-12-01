// Make … red / warm white …: a light's colour. The colours are words in each
// language here; the home only ever gets hue and saturation, or Kelvin for
// white (SPEC.md: colour is one form only).
EmkayBlocks.homeColors = {
  warm: { color_temp: 2700 }, cold: { color_temp: 5000 },
  red: { color: { h: 0, s: 100 } }, orange: { color: { h: 30, s: 100 } }, yellow: { color: { h: 55, s: 100 } },
  green: { color: { h: 120, s: 100 } }, blue: { color: { h: 230, s: 100 } }, purple: { color: { h: 275, s: 100 } },
  pink: { color: { h: 320, s: 60 } },
};
EmkayBlocks.block({
  type: "emkay_home_color",
  json: (t) => ({
    message0: `${t("label")} %1 %2`,
    args0: [
      { type: "field_home_name", name: "NAME", text: t("default"), names: "places" },
      { type: "field_dropdown", name: "COLOR", options: Object.keys(EmkayBlocks.homeColors).map((c) => [t(c), c]) },
    ],
    previousStatement: null,
    nextStatement: null,
  }),
  python: (block, gen, ctx) => {
    ctx.need("emkay_home", EmkayBlocks.homePython);
    const set = { on: true, ...EmkayBlocks.homeColors[block.getFieldValue("COLOR")] };
    const py = JSON.stringify(set).replace(/\btrue\b/g, "True");
    return `_home_set(self, ${ctx.str(String(block.getFieldValue("NAME") || "").trim())}, ${py}, room_kind="light")\n`;
  },
});
