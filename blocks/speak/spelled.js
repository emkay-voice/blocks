// Spelled out (#3): a code, a word or a number one letter at a time –
// "XK7" is said "X, K, 7". Put it in a variable and say {it}. Works with
// every voice.
EmkayBlocks.block({
  type: "emkay_spelled",
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "input_value", name: "TEXT" }],
    output: "String",
  }),
  fn: {
    kind: "value",
    inputs: [{ key: "text", input: "TEXT", type: "text", default: "" }],
    code: `"""A text one letter (or digit) at a time: "XK7" -> "X, K, 7"."""
return ", ".join(c.upper() for c in str(text or "") if not c.isspace())`,
  },
  toolbox: { inputs: { TEXT: { shadow: { type: "text", fields: { TEXT: "XK7" } } } } },
});
