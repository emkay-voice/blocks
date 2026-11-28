// 🎸 The jam band plays …: a jam of ovos-skill-jamband – one of its tunes or
// one you saved (emkay-voice/blocks#3). Empty: one of them at random.
EmkayBlocks.block({
  type: "emkay_jam",
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "field_input", name: "JAM", text: "" }],
    previousStatement: null,
    nextStatement: null,
  }),
  fn: {
    kind: "do",
    inputs: [{ key: "jam", field: "JAM", type: "text" }],
    code: `"""The jam band (ovos-skill-jamband) plays a jam by its name – the nearest one – or one at random."""
import random
from difflib import SequenceMatcher
from ovos_bus_client.message import Message
listed = skill.bus.wait_for_response(Message("ovos.jamband.jams.list"), "ovos.jamband.jams.list.response", timeout=5)
jams = (listed.data.get("jams") or []) if listed else []
if not jams:
    skill.log.warning("the jam band didn't answer – is ovos-skill-jamband installed?")
    return
alike = lambda j: SequenceMatcher(None, str(jam).lower(), str(j.get("name", "")).lower()).ratio()
pick = max(jams, key=alike) if str(jam).strip() else random.choice(jams)
skill.bus.emit(Message("ovos.jamband.jams.play", {"id": pick["id"]}))`,
  },
});
