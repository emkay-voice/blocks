// What I remember as [name]: "" when nothing.
EmkayBlocks.block({
  type: "emkay_recall",
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "field_input", name: "KEY", text: t("default") }],
    output: null,
  }),
  fn: {
    kind: "value",
    inputs: [{ key: "name", field: "KEY", type: "text" }],
    code: `"""What the skill remembers as name – "" when nothing."""
return skill.settings.get(name, "")`,
  },
});
