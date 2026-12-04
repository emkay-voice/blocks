// The next appointment's [what / time / days until]: the first one still to
// come in the next 60 days (emkay-voice/blocks#71) – "" (or -1 days) when
// there is none. *Days until* is 0 for today, 1 for tomorrow.
EmkayBlocks.block({
  type: "emkay_calendar_next",
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "field_dropdown", name: "WHAT", options: [[t("title"), "title"], [t("time"), "time"], [t("days"), "days"]] }],
    output: null,
  }),
  python: (block, gen, ctx, Order) => {
    ctx.need("emkay_plans", EmkayBlocks.plansPython);
    ctx.need("emkay_calendar_between", EmkayBlocks.plansEventsPython);
    ctx.need("emkay_calendar_next", `def _calendar_next(skill, what):
    """The next appointment's title, its time ("16:00") or the days until it – "" (or -1) when none."""
    from datetime import datetime, timedelta
    from ovos_utils.time import now_local
    now = now_local()
    for e in _calendar_between(skill, now, now + timedelta(days=60)):
        at = str(e.get("start", ""))
        try:
            when = datetime.fromisoformat(at)
            when = when if when.tzinfo else when.replace(tzinfo=now.tzinfo)
        except ValueError:
            continue
        if when < now and not e.get("all_day"):
            continue
        if what == "time":
            return "" if e.get("all_day") or "T" not in at else at[11:16]
        if what == "days":
            return (when.date() - now.date()).days
        return str(e.get("title", ""))
    return -1 if what == "days" else ""`);
    return [`_calendar_next(self, ${ctx.str(block.getFieldValue("WHAT"))})`, Order.FUNCTION_CALL];
  },
});
