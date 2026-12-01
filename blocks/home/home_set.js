// Set … of … to …: a light's brightness (%), the heat (°), a blind (% open).
// A room means its lights, its heating or its blinds.
EmkayBlocks.homeSettable = (t) => [
  [t("brightness"), "brightness"], [t("target_temperature"), "target_temperature"], [t("position"), "position"],
];
EmkayBlocks.homeRoomKind = { brightness: "light", target_temperature: "climate", position: "blind", color: "light", color_temp: "light" };

EmkayBlocks.block({
  type: "emkay_home_set",
  json: (t) => ({
    message0: `${t("label")} %1 ${t("of")} %2 ${t("to")} %3`,
    args0: [
      { type: "field_dropdown", name: "WHAT", options: EmkayBlocks.homeSettable(t) },
      { type: "field_home_name", name: "NAME", text: t("default"), names: "places" },
      { type: "input_value", name: "VALUE", check: "Number" },
    ],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
  }),
  toolbox: { inputs: { VALUE: { shadow: { type: "math_number", fields: { NUM: 50 } } } } },
  python: (block, gen, ctx, Order) => {
    ctx.need("emkay_home", EmkayBlocks.homePython);
    const what = block.getFieldValue("WHAT");
    const value = gen.valueToCode(block, "VALUE", Order.NONE) || "50";
    return `_home_set(self, ${ctx.str(String(block.getFieldValue("NAME") || "").trim())}, {${JSON.stringify(what)}: float(${value})}, ` +
      `room_kind=${JSON.stringify(EmkayBlocks.homeRoomKind[what])})\n`;
  },
});
