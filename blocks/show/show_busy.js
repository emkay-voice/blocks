// Show that it's working on it (#44): the busy dots with a few words, while
// the skill fetches something that takes a moment.
EmkayBlocks.block({
  type: "emkay_show_busy",
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "input_value", name: "TEXT" }],
    previousStatement: null,
    nextStatement: null,
  }),
  fn: {
    kind: "do",
    inputs: [{ key: "text", input: "TEXT", type: "text", default: "" }],
    code: `"""Show the busy dots on the screen, with a few words, while something takes a moment (until something else is shown, at most half a minute)."""
skill.gui.show_loading_animation(str(text), override_idle=30)`,
  },
  toolbox: { inputs: { TEXT: { shadow: { type: "text", fields: { TEXT: "One moment…" } } } } },
});
