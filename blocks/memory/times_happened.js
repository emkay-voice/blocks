// How many times … [today / this week / ever] (emkay-voice/blocks#71): what
// *write in the logbook* wrote – on all your Emkays with My Emkay.
EmkayBlocks.block({
  type: "emkay_times_happened",
  json: (t) => ({
    message0: `${t("label")} %1 %2`,
    args0: [{ type: "field_input", name: "KIND", text: t("default") },
            { type: "field_dropdown", name: "WHEN", options: [[t("today"), "today"], [t("week"), "week"], [t("ever"), "ever"]] }],
    output: "Number",
  }),
  python: (block, gen, ctx, Order) => {
    ctx.need("emkay_logbook", EmkayBlocks.logbookPython);
    ctx.need("emkay_times_happened", `def _times_happened(skill, kind, when):
    """How many times something happened today, this week (since Monday) or ever."""
    from datetime import timedelta
    from ovos_bus_client.message import Message
    from ovos_utils.time import now_local
    kind = str(kind or "").strip().lower()
    midnight = now_local().replace(hour=0, minute=0, second=0, microsecond=0)
    since = {"today": midnight, "week": midnight - timedelta(days=midnight.weekday())}.get(when)
    since = since.timestamp() if since else 0
    found = skill.bus.wait_for_response(Message("ovos.sync.events", {"ns": skill.skill_id, "kind": kind, "since": since}),
                                        "ovos.sync.events.response", timeout=2)
    if found:
        return len([e for e in found.data.get("events") or [] if float(e.get("t") or 0) >= since])
    return len([1 for t, k in _logbook_local(skill) if k == kind and t >= since])`);
    return [`_times_happened(self, ${ctx.str(String(block.getFieldValue("KIND") || "").trim())}, ${ctx.str(block.getFieldValue("WHEN"))})`, Order.FUNCTION_CALL];
  },
});
