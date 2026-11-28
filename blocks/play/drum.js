// 🥁 A drum, then a beat's wait – one after the other they are a rhythm
// (emkay-voice/blocks#3). The drum kit of ovos-phal-plugin-midi (channel 10).
EmkayBlocks.block({
  type: "emkay_drum",
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "field_dropdown", name: "DRUM", options: [["kick", 36], ["snare", 38], ["hihat", 42], ["clap", 39], ["tom", 45], ["cymbal", 49], ["cowbell", 56]].map(([k, v]) => [t(k), String(v)]) }],
    previousStatement: null,
    nextStatement: null,
  }),
  fn: {
    kind: "do",
    inputs: [{ key: "drum", field: "DRUM", type: "number" }],
    code: `"""Hit a drum, then wait a beat (a quarter of a second) – on Emkay's synth (ovos-phal-plugin-midi)."""
import time
from ovos_bus_client.message import Message
skill.bus.emit(Message("ovos.midi.events", {"source": skill.skill_id, "at": time.time() + 0.25,
                                            "events": [["note", 0, 9, int(drum), 110, 0.2]]}))
time.sleep(0.25)`,
  },
});
