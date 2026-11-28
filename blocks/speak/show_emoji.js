// Show a picture from a small built-in gallery – emojis, so nothing to look
// up (emkay-voice/blocks#2). Shown big on the screen, like Show … .
EmkayBlocks.block({
  type: "emkay_show_emoji",
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "field_dropdown", name: "EMOJI", options:
      ["😀", "😂", "😮", "😍", "😢", "😴", "🤔", "👍", "🎉", "❤️", "⭐", "🌙", "☀️", "🌈", "🐶", "🐱", "🦉", "🐢", "🍕", "🎂", "🎄", "🚀"].map((e) => [e, e]) }],
    previousStatement: null,
    nextStatement: null,
  }),
  fn: {
    kind: "do",
    inputs: [{ key: "picture", field: "EMOJI", type: "text" }],
    code: `"""Show an emoji, big, on the screen."""
skill.gui.show_text(picture)`,
  },
});
