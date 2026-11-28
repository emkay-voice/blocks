// 🎤 Sing …: Emkay sings a song (emkay-voice/blocks#3) – ovos-skill-karaoke
// does the singing, asked with ovos.karaoke.sing. Empty: a song of its own choosing.
EmkayBlocks.block({
  type: "emkay_sing",
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "field_input", name: "SONG", text: t("default") }],
    previousStatement: null,
    nextStatement: null,
  }),
  fn: {
    kind: "do",
    inputs: [{ key: "song", field: "SONG", type: "text" }],
    code: `"""Emkay sings a song – by ovos-skill-karaoke; no title: one of its own choosing."""
from ovos_bus_client.message import Message
skill.bus.emit(Message("ovos.karaoke.sing", {"song": song, "mode": "sing"}))`,
  },
});
