#!/usr/bin/env node
// Build what the page loads but nobody should edit by hand:
//
//   texts.json  every text, {"da-dk": {"ui.save": "Gem", …}, …}, gathered
//               from locale/<lang>/<key>.dialog – OVOS' own locale layout,
//               as in Emkay, so OVOS' translation tooling can read it.
//               To add a language, add its folder; a text it lacks falls
//               back to English.
//
//   node tools/build.js        (CI runs it; run it after changing locale/)
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");

/** {lang: {key: text}} from locale/ */
function texts() {
  const out = {};
  const dir = path.join(root, "locale");
  for (const lang of fs.readdirSync(dir).sort()) {
    if (!fs.statSync(path.join(dir, lang)).isDirectory()) continue;
    // the key lower case ("da-dk"), as the page looks a language up; the
    // folder is spelled da-DK (emkay-voice/design#5)
    const key = lang.toLowerCase();
    out[key] = {};
    for (const f of fs.readdirSync(path.join(dir, lang)).sort()) {
      if (!f.endsWith(".dialog")) continue;
      const line = fs.readFileSync(path.join(dir, lang, f), "utf8").split(/\r?\n/).find((l) => l.trim() && !l.startsWith("#"));
      if (line) out[key][f.slice(0, -".dialog".length)] = line.trim();
    }
  }
  return out;
}

if (require.main === module) {
  const t = texts();
  fs.writeFileSync(path.join(root, "texts.json"), JSON.stringify(t) + "\n");
  const en = Object.keys(t["en-us"] || {});
  for (const [lang, d] of Object.entries(t)) {
    const missing = en.filter((k) => !(k in d));
    console.log(`${lang}: ${Object.keys(d).length} texts${missing.length ? `, ${missing.length} in English (${missing.slice(0, 5).join(", ")}${missing.length > 5 ? ", …" : ""})` : ""}`);
  }
}

module.exports = { texts };
