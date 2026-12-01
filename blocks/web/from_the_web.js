// From the web: one value from a JSON address – the temperature from a
// weather service, a joke from a joke API. "current.temperature_2m" walks
// into the answer; a number picks from a list ("results.0.name"). What the
// skill fetches shows in Emkay's network log like everything else (#5).
EmkayBlocks.block({
  type: "emkay_from_the_web",
  json: (t) => ({
    message0: `${t("label")} %1 ${t("field")} %2`,
    args0: [{ type: "input_value", name: "URL" }, { type: "input_value", name: "PATH" }],
    inputsInline: true,
    output: null,
  }),
  fn: {
    kind: "value", packages: ["requests"],
    inputs: [{ key: "url", input: "URL", type: "text", default: "https://" }, { key: "path", input: "PATH", type: "text", default: "" }],
    code: `"""One value from the JSON at url: path "a.b.0.c" walks into it ("" for all of it) – "" if it isn't there."""
import requests
try:
    data = requests.get(str(url), timeout=15).json()
except Exception as e:
    skill.log.warning(f"From the web: {url}: {e}")
    return ""
for part in [p for p in str(path).split(".") if p]:
    if isinstance(data, list):
        data = data[int(part)] if part.isdigit() and int(part) < len(data) else None
    elif isinstance(data, dict):
        data = data.get(part)
    else:
        data = None
    if data is None:
        skill.log.warning(f"From the web: no {path} in the answer from {url}")
        return ""
return data`,
  },
});
