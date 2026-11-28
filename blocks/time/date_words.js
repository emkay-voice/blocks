// The weekday, the month or the time now, in words in the skill's language
// ("Saturday", "November", "twenty past eight") – to say (#2).
EmkayBlocks.block({
  type: "emkay_date_words",
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "field_dropdown", name: "WHAT", options: ["weekday", "month", "time"].map((k) => [t(k), k]) }],
    output: "String",
  }),
  fn: {
    kind: "value", inputs: [{ key: "what", field: "WHAT", type: "text" }], packages: ["ovos-date-parser"],
    code: `"""The weekday, the month or the time now, in words in the skill's language."""
from ovos_utils.time import now_local
from ovos_date_parser import nice_month, nice_time, nice_weekday
now, lang = now_local(), skill.lang
if what == "time":
    return nice_time(now, lang, speech=True, use_24hour=skill.time_format == "full")
word = nice_month(now, lang) if what == "month" else nice_weekday(now, lang)
# a weekday or a month is written small, but in English and German
return word if lang[:2] in ("en", "de") else word.lower()`,
  },
});
