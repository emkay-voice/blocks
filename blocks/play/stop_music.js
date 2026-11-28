// Stop the music: the jam band, a song and the synth's notes stop
// (emkay-voice/blocks#3).
EmkayBlocks.block({
  type: "emkay_stop_music",
  json: (t) => ({
    message0: t("label"),
    previousStatement: null,
    nextStatement: null,
  }),
  fn: {
    kind: "do",
    inputs: [],
    code: `"""Stop the music: the jam band, a song, the synth's notes."""
from ovos_bus_client.message import Message
skill.bus.emit(Message("ovos.jamband.stop"))
skill.bus.emit(Message("ovos.midi.stop"))`,
  },
});
