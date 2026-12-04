// Stop the background music (emkay-voice/blocks#71): a last chord on the
// next bar line – or at once.
EmkayBlocks.block({
  type: "emkay_background_stop",
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "field_dropdown", name: "HOW", options: [[t("finish"), "finish"], [t("now"), "now"]] }],
    previousStatement: null,
    nextStatement: null,
  }),
  fn: {
    kind: "do",
    inputs: [{ key: "how", field: "HOW", type: "text" }],
    code: `"""Stop the jam band's background music – with a last chord, or at once."""
from ovos_bus_client.message import Message
skill.bus.emit(Message("ovos.jamband.background.stop", {"finish": how != "now"}))`,
  },
});
