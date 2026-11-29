// Show that it worked – or didn't (#44): a big check or cross with a few
// words, when the lights are on or the timer couldn't be set.
EmkayBlocks.block({
  type: "emkay_show_done",
  json: (t) => ({
    message0: `${t("label")} %1 %2`,
    args0: [{ type: "field_dropdown", name: "HOW", options: [[t("done"), "True"], [t("failed"), "False"]] }, { type: "input_value", name: "TEXT" }],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
  }),
  fn: {
    kind: "do",
    inputs: [{ key: "worked", field: "HOW", type: "text" }, { key: "text", input: "TEXT", type: "text", default: "" }],
    code: `"""Show a check (it worked) or a cross (it didn't), with a few words."""
skill.gui.show_status_animation(str(text), str(worked) == "True")`,
  },
  toolbox: { inputs: { TEXT: { shadow: { type: "text", fields: { TEXT: "Done" } } } } },
});
