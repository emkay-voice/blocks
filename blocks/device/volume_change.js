// The volume up, down, off or on: mycroft.volume.increase / decrease / mute /
// unmute, as any OVOS device's volume plugin answers them.
EmkayBlocks.block({
  type: "emkay_volume_change",
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "field_dropdown", name: "HOW", options: [[t("up"), "up"], [t("down"), "down"], [t("mute"), "mute"], [t("unmute"), "unmute"]] }],
    previousStatement: null,
    nextStatement: null,
  }),
  fn: {
    kind: "do",
    inputs: [{ key: "how", field: "HOW", type: "text" }],
    code: `"""Turn the volume up or down a step, or the sound off and on again."""
from ovos_bus_client.message import Message
messages = {"up": "mycroft.volume.increase", "down": "mycroft.volume.decrease",
            "mute": "mycroft.volume.mute", "unmute": "mycroft.volume.unmute"}
skill.bus.emit(Message(messages.get(how, "mycroft.volume.increase")))`,
  },
});
