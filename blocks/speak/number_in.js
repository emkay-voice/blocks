// The number in an answer: "seven", "7", "I think 12" – for a guessing game
// (emkay-voice/blocks#4). 0 when there is none.
EmkayBlocks.block({
  type: "emkay_number_in",
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "input_value", name: "TEXT" }],
    output: "Number",
  }),
  fn: {
    kind: "value",
    inputs: [{ key: "text", input: "TEXT", type: "text", default: "" }],
    code: `"""The number in a text – "seven", "7", "I think 12" – in the skill's language; 0 when there is none."""
from ovos_number_parser import extract_number
n = extract_number(str(text or ""), lang=skill.lang)
if n is False or n is None:
    return 0
return int(n) if float(n).is_integer() else n`,
    packages: ["ovos-number-parser"],
  },
});
