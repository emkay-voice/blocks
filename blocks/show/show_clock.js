// Show the clock (#2): the time now, big on the screen, ticking by itself
// (OpenVoiceOS' SYSTEM_clock page).
EmkayBlocks.block({
  type: "emkay_show_clock",
  json: (t) => ({ message0: t("label"), previousStatement: null, nextStatement: null }),
  fn: {
    kind: "do",
    inputs: [],
    code: `"""Show the time now, big on the screen; it ticks by itself."""
skill.gui.show_page("SYSTEM_clock")`,
  },
});
