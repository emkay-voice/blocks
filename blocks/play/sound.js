// 🔔 A sound from a small library – ding, fanfare, oops … – played by the
// synth, so the skill carries no sound files (emkay-voice/blocks#3).
EmkayBlocks.block({
  type: "emkay_sound",
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "field_dropdown", name: "SOUND", options: ["ding", "fanfare", "oops", "level_up", "magic", "doorbell"].map((s) => [t(s), s]) }],
    previousStatement: null,
    nextStatement: null,
  }),
  fn: {
    kind: "do",
    inputs: [{ key: "sound", field: "SOUND", type: "text" }],
    code: `"""Play a sound from the little library, and wait while it sounds – on Emkay's synth (ovos-phal-plugin-midi)."""
import time
from ovos_bus_client.message import Message
# (instrument, [(seconds after the start, note, length)])
sounds = {
    "ding": (14, [(0, 84, 0.8)]),                                                  # tubular bell
    "fanfare": (56, [(0, 67, 0.15), (0.15, 72, 0.15), (0.3, 76, 0.15), (0.45, 79, 0.6)]),   # trumpet
    "oops": (57, [(0, 60, 0.25), (0.25, 56, 0.5)]),                                # trombone
    "level_up": (80, [(0, 72, 0.1), (0.1, 76, 0.1), (0.2, 79, 0.1), (0.3, 84, 0.3)]),     # square lead
    "magic": (8, [(0, 84, 0.1), (0.08, 88, 0.1), (0.16, 91, 0.1), (0.24, 96, 0.4)]),      # celesta
    "doorbell": (14, [(0, 76, 0.5), (0.5, 72, 0.8)]),
}
program, notes = sounds.get(sound, sounds["ding"])
events = [["program", 0, 1, program]] + [["note", at, 1, note, 100, length] for at, note, length in notes]
skill.bus.emit(Message("ovos.midi.events", {"source": skill.skill_id, "at": time.time() + 0.25, "events": events}))
time.sleep(max(at + length for at, _, length in notes))`,
  },
});
