// Remember … as [name]: in the skill's settings, so it's there tomorrow too.
EmkayBlocks.block({
  type: "emkay_remember",
  json: (t) => ({
    message0: `${t("label")} %1 ${t("as")} %2`,
    args0: [{ type: "input_value", name: "VALUE" }, { type: "field_input", name: "KEY", text: t("default") }],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
  }),
  fn: {
    kind: "do",
    inputs: [{ key: "value", input: "VALUE", type: "text", default: "" }, { key: "name", field: "KEY", type: "text" }],
    code: `"""Remember something as a name – in the skill's settings, so it's there tomorrow too."""
skill.settings[name] = value
skill.settings.store()`,
  },
});
