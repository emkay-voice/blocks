// The date in … days, in words: "Monday, the thirtieth of November" (#2).
EmkayBlocks.block({
  type: "emkay_date_in_days",
  json: (t) => ({
    message0: `${t("label")} %1 ${t("days")}`,
    args0: [{ type: "input_value", name: "DAYS", check: "Number" }],
    inputsInline: true,
    output: "String",
  }),
  fn: {
    kind: "value", inputs: [{ key: "days", input: "DAYS", type: "number", default: 1 }], packages: ["ovos-date-parser"],
    code: `"""The date in so many days (0 is today, -1 yesterday), in words in the skill's language."""
from datetime import timedelta
from ovos_utils.time import now_local
from ovos_date_parser import nice_date
return nice_date(now_local() + timedelta(days=int(days or 0)), skill.lang)`,
  },
});
