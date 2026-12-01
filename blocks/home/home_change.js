// Turn … of … up or down by …: brightness or a blind by so many %, the heat
// by so many degrees – a minus is down. The home keeps it within what the
// device can (SPEC.md: change).
EmkayBlocks.block({
  type: "emkay_home_change",
  json: (t) => ({
    message0: `${t("label")} %1 ${t("of")} %2 ${t("by")} %3`,
    args0: [
      { type: "field_dropdown", name: "WHAT", options: EmkayBlocks.homeSettable(t) },
      { type: "field_home_name", name: "NAME", text: t("default"), names: "places" },
      { type: "input_value", name: "VALUE", check: "Number" },
    ],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
  }),
  toolbox: { inputs: { VALUE: { shadow: { type: "math_number", fields: { NUM: 20 } } } } },
  python: (block, gen, ctx, Order) => {
    ctx.need("emkay_home", EmkayBlocks.homePython);
    const what = block.getFieldValue("WHAT");
    const value = gen.valueToCode(block, "VALUE", Order.NONE) || "20";
    return `_home_set(self, ${ctx.str(String(block.getFieldValue("NAME") || "").trim())}, change={${JSON.stringify(what)}: float(${value})}, ` +
      `room_kind=${JSON.stringify(EmkayBlocks.homeRoomKind[what])})\n`;
  },
});
