// The skill as a wheel – what pip builds from the repository Download gives –
// for Install on… (emkay-voice/blocks#67): through My Emkay it goes to the
// bedroom Emkay as a package, and OVOS' installer puts it in like any other
// skill (ovos-PHAL-plugin-sync hands its path to ovos.pip.install).
//
//   await makeWheel(skill, project) -> {name: "ovos_skill_x-0.1.0+b20261203221500-py3-none-any.whl", bytes: Uint8Array}
//
// skill is EmkayGenerator.skill's result. Pure Python, so one wheel for every
// device. Each install is a new version (+b<time>), so a changed skill
// replaces the one installed before.
async function makeWheel(skill, project) {
  const dist = skill.name.replace(/[-_.]+/g, "_");
  const stamp = new Date().toISOString().replace(/\D/g, "").slice(0, 14);
  const version = `0.1.0+b${stamp}`;
  const info = `${dist}-${version}.dist-info`;
  const requires = ["ovos-workshop>=0.0.15,<10.0.0", ...(skill.requirements || [])];
  const summary = String(project.description || `${project.title || skill.name}, made with Emkay Blocks`).replace(/\s+/g, " ").trim();
  const files = {};
  for (const [p, text] of Object.entries(skill.package)) files[`${skill.module}/${p}`] = text;
  files[`${info}/METADATA`] = ["Metadata-Version: 2.1", `Name: ${skill.name}`, `Version: ${version}`, `Summary: ${summary}`,
    "License: Apache-2.0", "Requires-Python: >=3.10", ...requires.map((r) => `Requires-Dist: ${r}`), ""].join("\n");
  files[`${info}/WHEEL`] = "Wheel-Version: 1.0\nGenerator: emkay-blocks\nRoot-Is-Purelib: true\nTag: py3-none-any\n";
  // how OpenVoiceOS finds the skill, as the repository's pyproject.toml says
  files[`${info}/entry_points.txt`] = `[opm.skill]\n${skill.skillId} = ${skill.module}:${skill.className}\n`;
  // RECORD: every file with its hash and size, so pip (and Emkay's) can uninstall it later
  const enc = new TextEncoder();
  const b64url = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const rows = [];
  for (const [p, text] of Object.entries(files)) {
    const data = enc.encode(text);
    rows.push(`${p},sha256=${b64url(await crypto.subtle.digest("SHA-256", data))},${data.length}`);
  }
  files[`${info}/RECORD`] = [...rows, `${info}/RECORD,,`, ""].join("\n");
  const bytes = new Uint8Array(await makeZip(files).arrayBuffer());
  return { name: `${dist}-${version}-py3-none-any.whl`, bytes };
}
