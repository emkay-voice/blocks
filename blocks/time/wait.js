// Wait … seconds.
EmkayBlocks.block({
  type: "emkay_wait",
  json: (t) => ({
    message0: `${t("label")} %1 ${t("seconds")}`,
    args0: [{ type: "input_value", name: "SECS", check: "Number" }],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
  }),
  fn: {
    kind: "do",
    inputs: [{ key: "seconds", input: "SECS", type: "number", default: 2 }],
    code: `"""Wait a little before the next block."""
import time
time.sleep(float(seconds or 0))`,
  },
});
