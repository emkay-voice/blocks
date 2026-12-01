// When MQTT topic … gets a message: a starter on a broker's topic (+ and #
// are wildcards: home/+/temperature, zigbee2mqtt/#). *The MQTT message*
// gives what came, *the message's topic* where it came.
EmkayBlocks.block({
  type: "emkay_when_mqtt",
  json: (t) => ({
    message0: `${t("label")} %1 ${t("gets")}`,
    args0: [{ type: "field_input", name: "TOPIC", text: t("default") }],
    message1: `${t("do")} %1`,
    args1: [{ type: "input_statement", name: "DO" }],
  }),
  python: () => "",
  hat: {
    guard: (block) => {
      const topic = JSON.stringify(String(block.getFieldValue("TOPIC") || "").trim());
      return "    import paho.mqtt.client as mqtt\n" +
        `    if not message or not mqtt.topic_matches_sub(${topic}, message.data.get("topic", "")):\n        return\n`;
    },
    init: (block, method, need) => {
      EmkayBlocks.needMqtt(need);
      return [`self.add_event("emkay.blocks.mqtt", self.${method})   # MQTT`,
              `_mqtt_subscribe(self, ${JSON.stringify(String(block.getFieldValue("TOPIC") || "").trim())})`];
    },
  },
});
