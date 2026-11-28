// Is the answer right? Close enough counts: the same number ("seven" is 7),
// or almost the same words – for a quiz (emkay-voice/blocks#4).
EmkayBlocks.block({
  type: "emkay_answer_is",
  json: (t) => ({
    message0: `%1 ${t("label")} %2`,
    args0: [{ type: "input_value", name: "ANSWER" }, { type: "input_value", name: "RIGHT" }],
    inputsInline: true,
    output: "Boolean",
  }),
  fn: {
    kind: "value",
    inputs: [{ key: "answer", input: "ANSWER", type: "text", default: "" }, { key: "right", input: "RIGHT", type: "text", default: "7" }],
    code: `"""True when an answer is close enough to the right one: the same number, or almost the same words."""
from difflib import SequenceMatcher
from ovos_number_parser import extract_number
words = lambda s: " ".join("".join(c if c.isalnum() else " " for c in str(s or "").lower()).split())
said, want = words(answer), words(right)
if not said or not want:
    return False
try:
    number = float(str(right).strip().replace(",", "."))
except ValueError:
    number = None
if number is not None:
    got = extract_number(str(answer), lang=skill.lang)
    return got is not False and got is not None and float(got) == number
return f" {want} " in f" {said} " or SequenceMatcher(None, said, want).ratio() >= 0.8`,
    packages: ["ovos-number-parser"],
  },
});
