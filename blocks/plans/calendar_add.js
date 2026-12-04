// Put … in the calendar in … days at …: an appointment in the default
// calendar (emkay-voice/blocks#71) – 0 days is today. An hour long; the
// calendar skill and the control panel can change it after.
EmkayBlocks.block({
  type: "emkay_calendar_add",
  json: (t) => ({
    message0: `${t("label")} %1 ${t("in")} %2 ${t("days")} %3 : %4`,
    args0: [
      { type: "input_value", name: "TITLE" },
      { type: "input_value", name: "DAYS", check: "Number" },
      { type: "field_number", name: "HOUR", value: 16, min: 0, max: 23, precision: 1 },
      { type: "field_number", name: "MINUTE", value: 0, min: 0, max: 59, precision: 1 },
    ],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
  }),
  python: (block, gen, ctx, Order) => {
    ctx.need("emkay_plans", EmkayBlocks.plansPython);
    ctx.need("emkay_calendar_add", `def _calendar_add(skill, title, days, hour, minute):
    """An appointment in the default calendar, so many days from today at hour:minute – an hour long."""
    from datetime import timedelta
    from ovos_utils.time import now_local
    start = (now_local() + timedelta(days=int(float(days or 0)))).replace(hour=hour, minute=minute, second=0, microsecond=0)
    return _plans(skill, "ovos.calendar.event.add", {"title": str(title), "start": start.isoformat(),
                                                      "end": (start + timedelta(hours=1)).isoformat()})`);
    const title = gen.valueToCode(block, "TITLE", Order.NONE) || '""';
    const days = gen.valueToCode(block, "DAYS", Order.NONE) || "0";
    const h = Math.max(0, Math.min(23, Math.round(Number(block.getFieldValue("HOUR")) || 0)));
    const m = Math.max(0, Math.min(59, Math.round(Number(block.getFieldValue("MINUTE")) || 0)));
    return `_calendar_add(self, ${title}, ${days}, ${h}, ${m})\n`;
  },
  toolbox: (t) => ({ inputs: { TITLE: { shadow: { type: "text", fields: { TEXT: t("example") } } },
                              DAYS: { shadow: { type: "math_number", fields: { NUM: 1 } } } } }),
});
