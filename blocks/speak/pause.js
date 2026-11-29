// A pause (#3): wait until what was said before is said, then a little
// more – before the punchline of a joke, between the steps of a recipe.
// "Wait" starts counting at once, while Emkay is still talking; this one
// counts from when Emkay is done. Works with every voice.
EmkayBlocks.block({
  type: "emkay_pause",
  json: (t) => ({
    message0: `${t("label")} %1 ${t("seconds")}`,
    args0: [{ type: "input_value", name: "SECS", check: "Number" }],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
  }),
  fn: {
    kind: "do",
    inputs: [{ key: "seconds", input: "SECS", type: "number", default: 1 }],
    code: `"""Wait until what was said before is said, then a little more."""
import time
from ovos_bus_client.session import SessionManager
session = SessionManager.get()
# the sentence before may not have begun yet – its voice is still being made
start = time.time()
while not SessionManager.is_speaking(session) and time.time() - start < 10:
    time.sleep(0.1)
SessionManager.wait_while_speaking(60, session)
time.sleep(float(seconds or 0))`,
  },
  toolbox: { inputs: { SECS: { shadow: { type: "math_number", fields: { NUM: 1 } } } } },
});
