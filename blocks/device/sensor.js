// The device's … : a reading of the device's own sensors – battery, screen,
// moving or still, compass … (emkay-voice/blocks#5). In Emkay they come from
// the browser (ovos-phal-plugin-browser); any OVOS with a sensors plugin that
// answers ovos.phal.sensor.get works too. "" when there is no such reading.
EmkayBlocks.sensorOptions = (t) => [
  "battery_percent", "battery_charging", "network_online", "screen_orientation", "motion_moving",
  "phone_position", "compass_direction", "light_illuminance", "microphone_level", "position_location",
  "presence_user_active", "presence_screen_locked",
].map((s) => [t(s), s]);

EmkayBlocks.block({
  type: "emkay_sensor",
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "field_dropdown", name: "SENSOR", options: EmkayBlocks.sensorOptions(t) }],
    output: null,
  }),
  fn: {
    kind: "value",
    inputs: [{ key: "sensor", field: "SENSOR", type: "text" }],
    code: `"""A reading of the device's own sensors (ovos.phal.sensor.get) – "" when there is none."""
from ovos_bus_client.message import Message
answer = skill.bus.wait_for_response(Message("ovos.phal.sensor.get", {"sensor_ids": [sensor]}),
                                     "ovos.phal.sensor.get.response", timeout=2)
reading = (answer.data.get("sensors") or {}).get(sensor) if answer else None
return reading["state"] if reading else ""`,
  },
});
