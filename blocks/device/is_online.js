// Emkay [is local only / has internet] (emkay-voice/blocks#71): true or
// false. Local only is Guardian's switch (ovos.local_only.status – with it
// on, nothing but the device itself is asked: web blocks get no answer);
// internet is what the device knows (ovos.PHAL.internet_check). A skill with
// web blocks can say something better than nothing with an *if* around them.
EmkayBlocks.block({
  type: "emkay_is_online",
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "field_dropdown", name: "WHAT", options: [[t("local_only"), "local_only"], [t("internet"), "internet"]] }],
    output: "Boolean",
  }),
  fn: {
    kind: "value",
    inputs: [{ key: "what", field: "WHAT", type: "text" }],
    code: `"""Whether Emkay is local only (Guardian's switch), or has the internet."""
from ovos_bus_client.message import Message
if what == "local_only":
    answer = skill.bus.wait_for_response(Message("ovos.local_only.status"), "ovos.local_only.status.response", timeout=2)
    return bool(answer and answer.data.get("enabled"))
answer = skill.bus.wait_for_response(Message("ovos.PHAL.internet_check"), "ovos.PHAL.internet_check.response", timeout=3)
if answer:
    return bool(answer.data.get("internet_connected")) and not _is_online(skill, "local_only")
from ovos_utils.network_utils import is_connected_http
return is_connected_http()`,
  },
});
