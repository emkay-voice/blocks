// Show the picture …: a picture from the web on Emkay's screen.
EmkayBlocks.block({
  type: "emkay_show_picture",
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "field_input", name: "URL", text: "https://" }],
    previousStatement: null,
    nextStatement: null,
  }),
  fn: {
    kind: "do",
    inputs: [{ key: "address", field: "URL", type: "text" }],
    code: `"""Show a picture from the web on the screen."""
skill.gui.show_image(address)`,
  },
});
