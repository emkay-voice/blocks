// The lights that are on: their names, "the hallway lamp, the ceiling light"
// – "" when none is on.
EmkayBlocks.block({
  type: "emkay_home_lights_on",
  json: (t) => ({ message0: t("label"), output: null }),
  fn: {
    kind: "value",
    inputs: [],
    code: `"""The names of the lights that are on, with commas ("" for none)."""
from ovos_bus_client.message import Message
answer = skill.bus.wait_for_response(Message("ovos.home.get"), "ovos.home.get.response", timeout=10)
devices = (answer.data.get("devices") or []) if answer else []
return ", ".join(d["name"] for d in devices if d.get("kind") == "light" and (d.get("state") or {}).get("on"))`,
  },
});
