// Today's date in words, as it is said in the skill's language:
// "Saturday, November twenty-eighth …" (ovos-date-parser's nice_date).
EmkayBlocks.block({
  type: "emkay_today",
  json: (t) => ({ message0: t("label"), output: "String" }),
  fn: {
    kind: "value", inputs: [], packages: ["ovos-date-parser"],
    code: `"""Today's date in words, in the skill's language."""
from ovos_utils.time import now_local
from ovos_date_parser import nice_date
return nice_date(now_local(), skill.lang)`,
  },
});
