// Give Emkay my face … (emkay-voice/blocks#101): one of the skill's own faces
// (*my own face*, faces/<name>.json) on Emkay, sent whole to the screen
// (ovos.face.set with the pack – a data pack, so it runs no code). The face it
// had is kept for *own face*.
EmkayBlocks.block({
  type: "emkay_face_mine",
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "field_input", name: "NAME", text: t("default") }],
    previousStatement: null,
    nextStatement: null,
  }),
  python: (block, gen, ctx) => {
    ctx.need("fn_face_mine", `def _face_mine(skill, name):
    """Give Emkay one of the skill's own faces (faces/<name>.json, an ovos-face/1 pack) – ovos.face.set with the pack. The face it had is kept for *own face*."""
    import json
    import time
    from pathlib import Path
    from ovos_bus_client.message import Message
    path = Path(__file__).parent / "faces" / f"{name}.json"
    if not path.exists():
        skill.log.warning(f"no face {name!r}: make it with a *my own face* block")
        return
    if not hasattr(skill, "_face_before"):
        state = skill.bus.wait_for_response(Message("ovos.face.get"), "ovos.face.state", timeout=2)
        current = state.data if state else {}
        skill._face_before = ({"pack": current["pack"]} if current.get("pack") else
                              {k: current[k] for k in ("preset", "eyes", "mouth", "mouthSize", "colours") if current.get(k)})
    # Emkay keeps every face change for the next start: at most two a second, so a loop can't wear out its settings
    wait = getattr(skill, "_face_at", 0) + 0.5 - time.monotonic()
    if wait > 0:
        time.sleep(wait)
    skill._face_at = time.monotonic()
    skill.bus.emit(Message("ovos.face.set", {"pack": json.loads(path.read_text())}))`);
    return `_face_mine(self, ${ctx.str(EmkayBlocks.facePackSlug(block.getFieldValue("NAME")))})\n`;
  },
});
