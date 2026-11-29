// Every day at … : a starter (emkay-voice/blocks#1). Its blocks run each day
// at that time – only on weekdays if ticked – through OVOS' event scheduler,
// while Emkay is running.
EmkayBlocks.block({
  type: "emkay_every_day",
  json: (t) => ({
    message0: `${t("label")} %1 : %2 %3 ${t("weekdays")}`,
    args0: [
      { type: "field_number", name: "HOUR", value: 7, min: 0, max: 23, precision: 1 },
      { type: "field_number", name: "MINUTE", value: 0, min: 0, max: 59, precision: 1 },
      { type: "field_checkbox", name: "WEEKDAYS", checked: false },
    ],
    message1: `${t("do")} %1`,
    args1: [{ type: "input_statement", name: "DO" }],
  }),
  python: () => "",
  hat: {
    guard: (block, need) => {
      if (block.getFieldValue("WEEKDAYS") !== "TRUE") return "";
      need("import_now_local", "from ovos_utils.time import now_local");
      return "    if now_local().weekday() > 4:   # Saturday or Sunday\n        return\n";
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
      return [`self.schedule_repeating_event(self.${method}, _next_time(${h}, ${m}), 24 * 60 * 60, name="${method}")`];
    },
  },
});
