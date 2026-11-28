// It is the weekend: Saturday or Sunday, where the device is (#2).
EmkayBlocks.block({
  type: "emkay_is_weekend",
  json: (t) => ({ message0: t("label"), output: "Boolean" }),
  fn: {
    kind: "value", inputs: [],
    code: `"""True on Saturday and Sunday, where the device is."""
from ovos_utils.time import now_local
return now_local().isoweekday() >= 6`,
  },
});
