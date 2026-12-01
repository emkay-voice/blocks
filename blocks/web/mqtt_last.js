// The last MQTT message on …: what a topic said last – a retained message
// (a sensor's state) comes at once, else what came since the skill started.
// "" when nothing has.
EmkayBlocks.block({
  type: "emkay_mqtt_last",
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "field_input", name: "TOPIC", text: t("default") }],
    output: null,
  }),
  python: (block, gen, ctx, Order) => {
    EmkayBlocks.needMqtt(ctx.need);
    ctx.need("emkay_mqtt_last", `def _mqtt_last(skill, topic):
    """What a topic said last (a retained message comes within a second) – "" when nothing has."""
    import time
    _mqtt_subscribe(skill, topic)
    last = skill._mqtt_state["last"]
    for _ in range(20):
        if topic in last:
            break
        time.sleep(0.1)
    return _mqtt_value(last.get(topic, ""))`);
    return [`_mqtt_last(self, ${ctx.str(String(block.getFieldValue("TOPIC") || "").trim())})`, Order.FUNCTION_CALL];
  },
});
