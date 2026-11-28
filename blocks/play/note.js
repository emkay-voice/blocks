// ♪ Play a note on an instrument, and wait while it sounds – one after the
// other they are a tune (emkay-voice/blocks#3). Through ovos-phal-plugin-midi
// (the synth in Emkay) with ovos.midi.events, so the skill carries no sound.
EmkayBlocks.block({
  type: "emkay_note",
  json: (t) => {
    const names = t("names").split(/\s+/);
    return {
      message0: `${t("label")} %1 ${t("for")} %2 ${t("seconds")} ${t("on")} %3`,
      args0: [
        { type: "field_dropdown", name: "NOTE", options: [60, 62, 64, 65, 67, 69, 71, 72, 74, 76].map((n, i) => [names[i] || String(n), String(n)]) },
        { type: "input_value", name: "SECS", check: "Number" },
        { type: "field_dropdown", name: "INSTR", options: [["piano", 0], ["xylophone", 13], ["organ", 19], ["guitar", 24], ["violin", 40], ["trumpet", 56], ["flute", 73], ["music_box", 10]].map(([k, v]) => [t(k), String(v)]) },
      ],
      inputsInline: true,
      previousStatement: null,
      nextStatement: null,
    };
  },
  fn: {
    kind: "do",
    inputs: [{ key: "note", field: "NOTE", type: "number" }, { key: "seconds", input: "SECS", type: "number", default: 0.5 },
             { key: "instrument", field: "INSTR", type: "number" }],
    code: `"""Play a note (60 is middle C) on an instrument, and wait while it sounds – on Emkay's synth (ovos-phal-plugin-midi)."""
import time
from ovos_bus_client.message import Message
seconds = max(0.05, float(seconds or 0.5))
skill.bus.emit(Message("ovos.midi.events", {"source": skill.skill_id, "at": time.time() + 0.25, "events": [
    ["program", 0, 0, int(instrument)], ["note", 0, 0, int(note), 90, seconds * 0.9]]}))
time.sleep(seconds)`,
  },
});
