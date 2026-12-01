// MQTT (emkay-voice/blocks#53): read and write a broker's topics – the
// little messages smart-home gear and Home Assistant (the Mosquitto app)
// talk with. The broker is this block's, or the skill's settings mqtt_host,
// mqtt_port, mqtt_user, mqtt_password (make them settings to change them in
// the control panel), or else localhost. MQTT needs a network connection of
// its own (paho-mqtt), so it works on an OpenVoiceOS like Emkay Home, not in
// a browser. These helpers are shared by every MQTT block (this file is
// loaded first).
EmkayBlocks.mqttPython = `def _mqtt(skill, broker=None):
    """The skill's MQTT connection (paho-mqtt): made the first time, or anew for another broker."""
    import paho.mqtt.client as mqtt
    from ovos_bus_client.message import Message
    state = skill.__dict__.setdefault("_mqtt_state", {"client": None, "broker": None, "topics": set(), "last": {}})
    s = skill.settings
    broker = broker or (s.get("mqtt_host") or "localhost", int(s.get("mqtt_port") or 1883),
                        s.get("mqtt_user") or "", s.get("mqtt_password") or "")
    if state["client"] is not None and state["broker"] == broker:
        return state["client"]
    if state["client"] is not None:
        state["client"].loop_stop()
        state["client"].disconnect()

    def connected(client, userdata, flags, reason, properties=None):
        for topic in state["topics"]:
            client.subscribe(topic)

    def received(client, userdata, msg):
        payload = msg.payload.decode("utf-8", "replace")
        state["last"][msg.topic] = payload
        skill.bus.emit(Message("emkay.blocks.mqtt", {"topic": msg.topic, "payload": payload}))

    client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2)
    client.on_connect, client.on_message = connected, received
    host, port, user, password = broker
    if user:
        client.username_pw_set(user, password or None)
    try:
        client.connect_async(host, port)
        client.loop_start()
    except Exception as e:
        skill.log.warning(f"MQTT: can't reach {host}:{port} ({e}) – MQTT needs an OpenVoiceOS with a network of its own, like Emkay Home")
    state["client"], state["broker"] = client, broker
    return client


def _mqtt_subscribe(skill, topic):
    """Listen to a topic (+ and # as wildcards), now and after every reconnect."""
    client = _mqtt(skill)
    state = skill._mqtt_state
    if topic not in state["topics"]:
        state["topics"].add(topic)
        if client.is_connected():
            client.subscribe(topic)


def _mqtt_value(text):
    """A number when the message is one, else the text."""
    try:
        number = float(text)
        return int(number) if number.is_integer() else number
    except (TypeError, ValueError):
        return text`;

/** What every MQTT block needs: the helpers, and paho-mqtt in the requirements. */
EmkayBlocks.needMqtt = (need) => { need("emkay_mqtt", EmkayBlocks.mqttPython); need("pip_paho-mqtt", "paho-mqtt>=2"); };

EmkayBlocks.block({
  type: "emkay_mqtt_broker",
  json: (t) => ({
    message0: `${t("label")} %1 ${t("port")} %2`,
    args0: [{ type: "field_input", name: "HOST", text: "homeassistant.local" }, { type: "field_number", name: "PORT", value: 1883 }],
    message1: `${t("user")} %1 ${t("password")} %2`,
    args1: [{ type: "field_input", name: "USER", text: "" }, { type: "field_input", name: "PASSWORD", text: "" }],
    previousStatement: null,
    nextStatement: null,
  }),
  python: (block, gen, ctx) => {
    EmkayBlocks.needMqtt(ctx.need);
    const f = (n) => ctx.str(String(block.getFieldValue(n) || "").trim());
    return `_mqtt(self, (${f("HOST")}, ${Number(block.getFieldValue("PORT")) || 1883}, ${f("USER")}, ${f("PASSWORD")}))\n`;
  },
});
