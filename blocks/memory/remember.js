// Remember … as [name] [on all my Emkays / only here]: in the skill's
// settings, so it's there tomorrow too. With My Emkay (ovos-PHAL-plugin-sync)
// a skill's settings follow you to all your Emkays – the newest wins – so
// *on all my Emkays* is simply a setting; *only here* is one whose name
// starts with "__", which My Emkay keeps on the device (emkay-voice/blocks#71).
EmkayBlocks.memoryWhere = (t) => [[t("everywhere"), "everywhere"], [t("here"), "here"]];
EmkayBlocks.block({
  type: "emkay_remember",
  json: (t) => ({
    message0: `${t("label")} %1 ${t("as")} %2 %3`,
    args0: [{ type: "input_value", name: "VALUE" }, { type: "field_input", name: "KEY", text: t("default") },
            { type: "field_dropdown", name: "WHERE", options: EmkayBlocks.memoryWhere(t) }],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
  }),
  fn: {
    kind: "do",
    inputs: [{ key: "value", input: "VALUE", type: "text", default: "" }, { key: "name", field: "KEY", type: "text" },
             { key: "where", field: "WHERE", type: "text" }],
    code: `"""Remember something as a name – in the skill's settings, so it's there tomorrow too.
With My Emkay the skill's settings follow you to all your Emkays; a name that starts with "__" stays here."""
skill.settings[("__" + name) if where == "here" else name] = value
skill.settings.store()`,
  },
});
