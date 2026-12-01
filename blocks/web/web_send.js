// Send … to …: put a text on the web – a notification on your phone with
// ntfy.sh (the address is ntfy.sh/<a topic of your own>), a webhook in Home
// Assistant, a chat. The text goes as it is, in the body of a POST.
EmkayBlocks.block({
  type: "emkay_web_send",
  json: (t) => ({
    message0: `${t("label")} %1 ${t("to")} %2`,
    args0: [{ type: "input_value", name: "TEXT" }, { type: "input_value", name: "URL" }],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
  }),
  fn: {
    kind: "do", packages: ["requests"],
    inputs: [{ key: "text", input: "TEXT", type: "text", default: "" },
             { key: "url", input: "URL", type: "text", default: "https://ntfy.sh/" }],
    code: `"""Send a text to a web address (a POST with the text as it is) – ntfy.sh, a webhook."""
import requests
try:
    requests.post(str(url), data=str(text).encode("utf-8"), timeout=15,
                  headers={"Content-Type": "text/plain; charset=utf-8"}).raise_for_status()
except Exception as e:
    skill.log.warning(f"Send to {url}: {e}")`,
  },
});
