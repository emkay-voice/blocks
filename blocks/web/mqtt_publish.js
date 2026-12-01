// MQTT: send … to topic …: publish a message – a number, a word, JSON – that
// Home Assistant, Node-RED or a device listens to.
EmkayBlocks.block({
  type: "emkay_mqtt_publish",
  json: (t) => ({
    message0: `${t("label")} %1 ${t("to")} %2`,
    args0: [{ type: "input_value", name: "VALUE" }, { type: "field_input", name: "TOPIC", text: t("default") }],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
  }),
  python: (block, gen, ctx, Order) => {
    EmkayBlocks.needMqtt(ctx.need);
    const value = gen.valueToCode(block, "VALUE", Order.NONE) || '""';
    return `_mqtt(self).publish(${ctx.str(String(block.getFieldValue("TOPIC") || "").trim())}, str(${value}))\n`;
  },
});
