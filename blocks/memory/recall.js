// What I remember as [name] [on all my Emkays / only here]: "" when nothing.
EmkayBlocks.block({
  type: "emkay_recall",
  json: (t) => ({
    message0: `${t("label")} %1 %2`,
    args0: [{ type: "field_input", name: "KEY", text: t("default") },
            { type: "field_dropdown", name: "WHERE", options: EmkayBlocks.memoryWhere(t) }],
    output: null,
  }),
  fn: {
    kind: "value",
    inputs: [{ key: "name", field: "KEY", type: "text" }, { key: "where", field: "WHERE", type: "text" }],
    code: `"""What the skill remembers as name – "" when nothing. "__" first: only on this device."""
return skill.settings.get(("__" + name) if where == "here" else name, "")`,
  },
});
