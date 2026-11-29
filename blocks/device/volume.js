// The volume (%): mycroft.volume.get, 0 to 100 – "" when no volume plugin answers.
EmkayBlocks.block({
  type: "emkay_volume",
  json: (t) => ({
    message0: t("label"),
    output: null,
  }),
  fn: {
    kind: "value",
    inputs: [],
    code: `"""How loud the device is now, 0 to 100 ("" when nothing answers)."""
from ovos_bus_client.message import Message
answer = skill.bus.wait_for_response(Message("mycroft.volume.get"), "mycroft.volume.get.response", timeout=2)
return round((answer.data.get("percent") or 0) * 100) if answer else ""`,
  },
});
