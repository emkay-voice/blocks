// A setting (emkay-voice/blocks#6): something the person who uses the skill
// can change in the control panel – a name, a number, on or off. It becomes
// settingsmeta.json, the OVOS standard every control panel shows as a form,
// with its label in each language in locale/<lang>/controlpanel.json. The
// skill reads it as self.settings["<name>"]: *setting* gives it, and so does
// *what I remember as*.
EmkayBlocks.block({
  type: "emkay_setting",
  text: true,
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "field_input", name: "KEY", text: t("default") }],
    message1: `${t("kind")} %1 ${t("starts")} %2`,
    args1: [{ type: "field_dropdown", name: "KIND", options: [[t("text"), "text"], [t("number"), "number"], [t("yes_no"), "checkbox"]] },
            { type: "field_input", name: "DEFAULT", text: t("default_value") }],
    message2: `${t("shown")} %1`,
    args2: [{ type: "field_input", name: "TEXT", text: t("shown_default") }],
  }),
  python: () => "",
  skill: {
    build(list, k) {
      const fields = [], init = [], seen = new Set(), panel = {};
      for (const b of list) {
        const key = EmkayBlocks.pyName(b.getFieldValue("KEY"));
        if (seen.has(key)) { k.problems.push({ key: "ui.problem.setting_twice", name: key }); continue; }
        seen.add(key);
        const kind = b.getFieldValue("KIND") || "text";
        const raw = String(b.getFieldValue("DEFAULT") ?? "").trim();
        const yes = /^(true|yes|ja|on|1|sí|si|oui|sim|bai|ja)$/i.test(raw);
        const value = kind === "number" ? (Number(raw.replace(",", ".")) || 0) : kind === "checkbox" ? yes : raw;
        const py = kind === "checkbox" ? (yes ? "True" : "False") : kind === "number" ? String(value) : JSON.stringify(value);
        init.push(`self.settings.setdefault(${JSON.stringify(key)}, ${py})`);
        const labels = k.texts(b);
        const label = (labels["en-US"] || k.langs.map((l) => labels[l]).find(Boolean) || key).trim();
        fields.push({ name: key, type: kind, label, value: kind === "checkbox" ? String(yes).toLowerCase() : String(value) });
        for (const l of k.langs) if ((labels[l] || "").trim()) (panel[l] = panel[l] || {})[`settings.${key}`] = labels[l].trim();
      }
      const files = { "settingsmeta.json": JSON.stringify({ skillMetadata: { sections: [{ name: "Settings", fields }] } }, null, 2) + "\n" };
      const section = { "en-US": "Settings", "da-DK": "Indstillinger", "de-DE": "Einstellungen", "nl-NL": "Instellingen",
        "fr-FR": "Réglages", "es-ES": "Ajustes", "it-IT": "Impostazioni", "pt-BR": "Configurações", "pt-PT": "Definições",
        "ca-ES": "Paràmetres", "gl-ES": "Axustes", "eu-ES": "Ezarpenak",
        "sv-SE": "Inställningar", "nb-NO": "Innstillinger" };
      for (const l of Object.keys(panel)) if (section[l]) panel[l]["settings.section.Settings"] = section[l];
      for (const [l, texts] of Object.entries(panel)) files[`locale/${l}/controlpanel.json`] = JSON.stringify(texts, null, 2) + "\n";
      return {
        files,
        initialize: ["# the settings: what they are until someone changes them in the control panel (settingsmeta.json)", ...init],
      };
    },
  },
});
