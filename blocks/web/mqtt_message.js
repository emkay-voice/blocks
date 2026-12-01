// The MQTT message: in "When MQTT topic … gets a message", what came – a
// number when it is one, else the text – or the topic it came on.
EmkayBlocks.block({
  type: "emkay_mqtt_message",
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "field_dropdown", name: "WHAT", options: [[t("payload"), "payload"], [t("topic"), "topic"]] }],
    output: null,
  }),
  python: (block, gen, ctx, Order) => {
    EmkayBlocks.needMqtt(ctx.need);
    const what = block.getFieldValue("WHAT") === "topic" ? "topic" : "payload";
    const get = `((message.data if message else {}).get("${what}") or "")`;
    return [what === "topic" ? get : `_mqtt_value(${get})`, Order.FUNCTION_CALL];
  },
});
