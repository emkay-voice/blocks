// Now: hour/minute/weekday/…, as a number, in the device's time zone (ovos_utils' now_local).
EmkayBlocks.block({
  type: "emkay_now",
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{
      type: "field_dropdown", name: "WHAT",
      options: ["hour", "minute", "weekday", "day", "month", "year"].map((k) => [t(k), k]),
    }],
    output: "Number",
  }),
  fn: {
    kind: "value",
    inputs: [{ key: "what", field: "WHAT", type: "text" }],
    code: `"""The hour, minute, weekday (1 = Monday), day, month or year now – where the device is."""
from ovos_utils.time import now_local
now = now_local()
return now.isoweekday() if what == "weekday" else getattr(now, what)`,
  },
});
