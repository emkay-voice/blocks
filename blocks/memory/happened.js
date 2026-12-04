// Write in the logbook: … happened (emkay-voice/blocks#71) – a workout, a
// glass of water, a story read. With My Emkay (ovos-PHAL-plugin-sync,
// ovos.sync.event) it is written on all your Emkays, so *how many times …
// today* counts what the work PC and the bedroom Emkay saw together; a sum
// that never loses one, as two devices adding to a number could. Without the
// sync plugin the skill keeps its own logbook on the device.
EmkayBlocks.logbookPython = `def _logbook_local(skill):
    """The skill's own logbook on this device: [[time, kind]], the last 1000."""
    book = skill.settings.get("__logbook")
    return book if isinstance(book, list) else []`;

EmkayBlocks.block({
  type: "emkay_happened",
  json: (t) => ({
    message0: `${t("label")} %1 ${t("happened")}`,
    args0: [{ type: "field_input", name: "KIND", text: t("default") }],
    previousStatement: null,
    nextStatement: null,
  }),
  python: (block, gen, ctx) => {
    ctx.need("emkay_logbook", EmkayBlocks.logbookPython);
    ctx.need("emkay_happened", `def _happened(skill, kind):
    """Write in the logbook that something happened – on all my Emkays with My Emkay, else here."""
    import time
    from ovos_bus_client.message import Message
    kind = str(kind or "").strip().lower()
    written = skill.bus.wait_for_response(Message("ovos.sync.event", {"ns": skill.skill_id, "kind": kind, "data": {}}),
                                          "ovos.sync.event.response", timeout=2)
    if written:
        return
    book = (_logbook_local(skill) + [[time.time(), kind]])[-1000:]
    skill.settings["__logbook"] = book
    skill.settings.store()`);
    return `_happened(self, ${ctx.str(String(block.getFieldValue("KIND") || "").trim())})\n`;
  },
});
