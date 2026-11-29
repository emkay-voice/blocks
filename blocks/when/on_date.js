// On a date: a starter (emkay-voice/blocks#1) – a birthday, Christmas Eve, the
// first day of school. Its blocks run that day, every year, at that time.
EmkayBlocks.block({
  type: "emkay_on_date",
  json: (t) => ({
    message0: `${t("label")} %1 / %2 ${t("at")} %3 : %4`,
    args0: [
      { type: "field_number", name: "DAY", value: 24, min: 1, max: 31, precision: 1 },
      { type: "field_number", name: "MONTH", value: 12, min: 1, max: 12, precision: 1 },
      { type: "field_number", name: "HOUR", value: 8, min: 0, max: 23, precision: 1 },
      { type: "field_number", name: "MINUTE", value: 0, min: 0, max: 59, precision: 1 },
    ],
    message1: `${t("do")} %1`,
    args1: [{ type: "input_statement", name: "DO" }],
  }),
  python: () => "",
  hat: {
    guard: (block, need) => {
      need("import_now_local", "from ovos_utils.time import now_local");
      const d = Math.max(1, Math.min(31, Math.round(Number(block.getFieldValue("DAY")) || 1)));
      const m = Math.max(1, Math.min(12, Math.round(Number(block.getFieldValue("MONTH")) || 1)));
      return `    if (now_local().day, now_local().month) != (${d}, ${m}):   # not the day\n        return\n`;
    },
    init: (block, method, need) => {
      need("import_now_local", "from ovos_utils.time import now_local");
      need("import_timedelta", "from datetime import timedelta");
      need("next_time", `def _next_time(hour, minute):
    """The next time it is hour:minute, where Emkay is."""
    now = now_local()
    then = now.replace(hour=hour, minute=minute, second=0, microsecond=0)
    return then if then > now else then + timedelta(days=1)`);
      const h = Math.max(0, Math.min(23, Math.round(Number(block.getFieldValue("HOUR")) || 0)));
      const m = Math.max(0, Math.min(59, Math.round(Number(block.getFieldValue("MINUTE")) || 0)));
      return [`self.schedule_repeating_event(self.${method}, _next_time(${h}, ${m}), 24 * 60 * 60, name="${method}")   # each day; it runs on the day`];
    },
  },
});
