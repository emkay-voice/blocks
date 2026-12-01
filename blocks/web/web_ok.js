// … answers: true when a web address answers – is the site up, is the
// printer's page there, is the internet working.
EmkayBlocks.block({
  type: "emkay_web_ok",
  json: (t) => ({
    message0: `%1 ${t("label")}`,
    args0: [{ type: "input_value", name: "URL" }],
    inputsInline: true,
    output: "Boolean",
  }),
  fn: {
    kind: "value", packages: ["requests"],
    inputs: [{ key: "url", input: "URL", type: "text", default: "https://emkay.ai" }],
    code: `"""Whether a web address answers (with anything but an error) within ten seconds."""
import requests
try:
    return requests.get(str(url), timeout=10).ok
except Exception:
    return False`,
  },
});
