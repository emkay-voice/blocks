// A hint for "help": given until something is so (a flag, a thing you carry,
// "!" first for not). Hints in a row with the same "until" are one problem –
// the first "help" gives the first, small hint, the next "help" the next.
EmkayBlocks.block({
  type: "emkay_adventure_hint",
  text: true,
  json: (t) => ({
    message0: `${t("label")} %1 ${t("until")} %2`,
    args0: [{ type: "field_input", name: "TEXT", text: t("default") }, { type: "field_input", name: "UNTIL", text: "" }],
    previousStatement: "adv_part",
    nextStatement: "adv_part",
  }),
  python: () => "",
});
