// The text at …: what a web address answers, as text – a page with its tags
// taken away, or a service that answers in plain words (wttr.in?format=3).
// Long answers are cut, so Emkay doesn't read a whole page aloud.
EmkayBlocks.block({
  type: "emkay_web_text",
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "input_value", name: "URL" }],
    inputsInline: true,
    output: "String",
  }),
  fn: {
    kind: "value", packages: ["requests"],
    inputs: [{ key: "url", input: "URL", type: "text", default: "https://wttr.in/?format=3" }],
    code: `"""The text a web address answers with – tags taken away, at most 2000 characters ("" if it doesn't answer)."""
import html
import re
import requests
try:
    answer = requests.get(str(url), timeout=15, headers={"User-Agent": "curl/8 (Emkay Blocks)"})
    answer.raise_for_status()
except Exception as e:
    skill.log.warning(f"The text at {url}: {e}")
    return ""
text = answer.text
if "html" in answer.headers.get("Content-Type", ""):
    text = re.sub(r"(?is)<(script|style|head).*?</\\1>", " ", text)
    text = html.unescape(re.sub(r"<[^>]+>", " ", text))
return re.sub(r"\\s+", " ", text).strip()[:2000]`,
  },
});
