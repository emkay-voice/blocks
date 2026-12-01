// The newest headlines from …: the titles in a news feed (RSS or Atom) – a
// list, newest first, to say one by one or pick from. Most news sites and
// blogs have one.
EmkayBlocks.block({
  type: "emkay_web_headlines",
  json: (t) => ({
    message0: `${t("label")} %1 ${t("from")} %2`,
    args0: [{ type: "input_value", name: "COUNT", check: "Number" }, { type: "input_value", name: "URL" }],
    inputsInline: true,
    output: "Array",
  }),
  fn: {
    kind: "value", packages: ["requests"],
    inputs: [{ key: "count", input: "COUNT", type: "number", default: 3 },
             { key: "url", input: "URL", type: "text", default: "https://feeds.bbci.co.uk/news/rss.xml" }],
    code: `"""The newest headlines in a news feed (RSS or Atom), as a list ([] if there are none)."""
import xml.etree.ElementTree as ET
import requests
try:
    root = ET.fromstring(requests.get(str(url), timeout=15).content)
except Exception as e:
    skill.log.warning(f"Headlines from {url}: {e}")
    return []
items = root.findall(".//item") or root.findall(".//{http://www.w3.org/2005/Atom}entry")
titles = []
for item in items:
    title = item.find("title")
    if title is None:
        title = item.find("{http://www.w3.org/2005/Atom}title")
    if title is not None and (title.text or "").strip():
        titles.append(title.text.strip())
return titles[:max(1, int(count or 1))]`,
  },
});
