// Send to … : name = value: put a value on the web as JSON – for a webhook
// that wants {"message": "…"} (Home Assistant, Discord, Slack …). The value
// can be anything: a text, a number, a list.
EmkayBlocks.block({
  type: "emkay_web_send_json",
  json: (t) => ({
    message0: `${t("label")} %1 : %2 = %3`,
    args0: [{ type: "input_value", name: "URL" },
            { type: "field_input", name: "KEY", text: t("default") },
            { type: "input_value", name: "VALUE" }],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
  }),
  fn: {
    kind: "do", packages: ["requests"],
    inputs: [{ key: "url", input: "URL", type: "text", default: "https://" },
             { key: "name", field: "KEY", type: "text" },
             { key: "value", input: "VALUE", type: "text", default: "" }],
    code: `"""Send {name: value} as JSON to a web address (a POST) – a webhook."""
import requests
try:
    requests.post(str(url), json={str(name or "message"): value}, timeout=15).raise_for_status()
except Exception as e:
    skill.log.warning(f"Send to {url}: {e}")`,
  },
});
