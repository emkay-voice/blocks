// Show one of the skill's own pictures (emkay-voice/blocks#2): uploaded under
// Blocks → + Picture or sound…, and kept in the skill as media/<name>.b64.
// It goes to the screen as a data: URI, so no address is needed.
EmkayBlocks.block({
  type: "emkay_own_picture",
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "field_input", name: "NAME", text: "" }],
    previousStatement: null,
    nextStatement: null,
  }),
  fn: {
    kind: "do",
    inputs: [{ key: "name", field: "NAME", type: "text" }],
    code: `"""Show one of the skill's own pictures (media/ in the skill) on the screen."""
import mimetypes
from pathlib import Path
data = "".join((Path(__file__).parent / "media" / f"{name}.b64").read_text().split())
kind = mimetypes.guess_type(name)[0] or "image/png"
skill.gui.show_image(f"data:{kind};base64,{data}")`,
  },
});
