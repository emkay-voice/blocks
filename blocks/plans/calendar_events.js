// The appointments [today / tomorrow / the next 7 days]: from every calendar
// (yours and the house's alike), as texts – "16:00 Emil's football", or just
// the title for a whole day – in time order (emkay-voice/blocks#71).
EmkayBlocks.plansEventsPython = `def _calendar_between(skill, start, end):
    """The events from start to end (datetimes), in time order."""
    found = _plans(skill, "ovos.calendar.events.get", {"start": start.isoformat(), "end": end.isoformat()})
    return sorted(found.get("events") or [], key=lambda e: str(e.get("start", "")))`;

EmkayBlocks.block({
  type: "emkay_calendar_events",
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "field_dropdown", name: "WHEN", options: [[t("today"), "today"], [t("tomorrow"), "tomorrow"], [t("week"), "week"]] }],
    output: "Array",
  }),
  python: (block, gen, ctx, Order) => {
    ctx.need("emkay_plans", EmkayBlocks.plansPython);
    ctx.need("emkay_calendar_between", EmkayBlocks.plansEventsPython);
    ctx.need("emkay_calendar_events", `def _calendar_events(skill, when):
    """Today's, tomorrow's or the next 7 days' appointments, as texts ("16:00 Football")."""
    from datetime import timedelta
    from ovos_utils.time import now_local
    midnight = now_local().replace(hour=0, minute=0, second=0, microsecond=0)
    start = midnight + timedelta(days=1 if when == "tomorrow" else 0)
    end = start + timedelta(days=7 if when == "week" else 1)
    said = []
    for e in _calendar_between(skill, start, end):
        at = str(e.get("start", ""))
        said.append(str(e.get("title", "")) if e.get("all_day") or "T" not in at else f"{at[11:16]} {e.get('title', '')}")
    return said`);
    return [`_calendar_events(self, ${ctx.str(block.getFieldValue("WHEN"))})`, Order.FUNCTION_CALL];
  },
});
