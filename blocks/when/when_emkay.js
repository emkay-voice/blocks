// When Emkay … (#38): what happens around the skill – the wake word is heard,
// it starts or stops listening, someone said something, Emkay starts or stops
// talking, the microphone is muted. A starter on OpenVoiceOS' own messages, so
// you don't need to know their names; *the sentence that was said* gives what
// was said (or what Emkay says).
EmkayBlocks.WHEN_EMKAY = {
  wakeword: "recognizer_loop:wakeword",
  listening: "recognizer_loop:record_begin",
  listened: "recognizer_loop:record_end",
  heard: "recognizer_loop:utterance",
  speaks: "speak",
  talking: "recognizer_loop:audio_output_start",
  quiet: "recognizer_loop:audio_output_end",
  nobody: "complete_intent_failure",
  muted: "mycroft.mic.mute",
  unmuted: "mycroft.mic.unmute",
};
EmkayBlocks.block({
  type: "emkay_when_emkay",
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "field_dropdown", name: "EVENT", options: Object.keys(EmkayBlocks.WHEN_EMKAY).map((k) => [t(k), k]) }],
    message1: `${t("do")} %1`,
    args1: [{ type: "input_statement", name: "DO" }],
  }),
  python: () => "",
  hat: {
    init: (block, method) => [`self.add_event(${JSON.stringify(EmkayBlocks.WHEN_EMKAY[block.getFieldValue("EVENT")] || EmkayBlocks.WHEN_EMKAY.wakeword)}, self.${method})`],
  },
});
