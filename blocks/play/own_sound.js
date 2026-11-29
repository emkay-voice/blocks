// Play one of the skill's own sounds (emkay-voice/blocks#3): uploaded under
// Blocks → + Picture or sound…, and kept in the skill as media/<name>.b64 –
// a recorded sound, not only the synth's.
EmkayBlocks.block({
  type: "emkay_own_sound",
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "field_input", name: "NAME", text: "" }],
    previousStatement: null,
    nextStatement: null,
  }),
  fn: {
    kind: "do",
    inputs: [{ key: "name", field: "NAME", type: "text" }],
    code: `"""Play one of the skill's own sounds (media/ in the skill)."""
import base64
from pathlib import Path
sound = Path(skill.file_system.path) / "media" / name
if not sound.exists():
    sound.parent.mkdir(parents=True, exist_ok=True)
    sound.write_bytes(base64.b64decode((Path(__file__).parent / "media" / f"{name}.b64").read_text()))
skill.play_audio(str(sound))   # in turn with what the skill says, as on any OpenVoiceOS`,
  },
});
