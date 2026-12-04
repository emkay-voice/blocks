// When a key is played on the keyboard: a starter (emkay-voice/blocks#72) –
// a MIDI keyboard on the device (ovos-phal-plugin-midi, ovos.midi.input).
// *Any key*, or one note ("C4"); *the key that was played* gives its name.
EmkayBlocks.notePython = `NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]


def _note_name(number):
    """A MIDI note number as a name: 60 is C4."""
    try:
        n = int(number)
    except (TypeError, ValueError):
        return ""
    return f"{NOTE_NAMES[n % 12]}{n // 12 - 1}"`;

EmkayBlocks.block({
  type: "emkay_when_note_played",
  json: (t) => ({
    message0: `${t("label")} %1 ${t("played")}`,
    args0: [{ type: "field_input", name: "NOTE", text: "" }],
    message1: `${t("do")} %1`,
    args1: [{ type: "input_statement", name: "DO" }],
  }),
  python: () => "",
  hat: {
    guard: (block, need) => {
      need("emkay_note_name", EmkayBlocks.notePython);
      const note = String(block.getFieldValue("NOTE") || "").trim().toUpperCase();
      return "    data = message.data if message else {}\n" +
        "    if data.get(\"type\") != \"note_on\" or not data.get(\"velocity\"):\n        return\n" +
        (note ? `    if _note_name(data.get("note")).upper() != ${JSON.stringify(note)}:\n        return\n` : "");
    },
    init: (block, method) => [`self.add_event("ovos.midi.input", self.${method})   # a MIDI keyboard (ovos-phal-plugin-midi)`],
  },
});
