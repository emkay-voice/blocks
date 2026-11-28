// Days until day/month: 0 on the day itself.
EmkayBlocks.block({
  type: "emkay_days_until",
  json: (t) => ({
    message0: `${t("label")} %1 / %2`,
    args0: [{ type: "input_value", name: "DAY", check: "Number" }, { type: "input_value", name: "MONTH", check: "Number" }],
    inputsInline: true,
    output: "Number",
  }),
  fn: {
    kind: "value",
    inputs: [{ key: "day", input: "DAY", type: "number", default: 24 }, { key: "month", input: "MONTH", type: "number", default: 12 }],
    code: `"""Days from today until the next day/month – 0 on the day itself."""
from datetime import date
today = date.today()
then = date(today.year, int(month), int(day))
if then < today:
    then = date(today.year + 1, int(month), int(day))
return (then - today).days`,
  },
});
