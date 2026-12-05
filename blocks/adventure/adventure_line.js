// A line of an adventure: something said – the start of the story, what is
// said when you win, how a thing looks, why a way is shut. Several in a row
// are said one after the other.
EmkayBlocks.block({
  type: "emkay_adventure_line",
  text: true,
  json: (t) => ({
    message0: "“%1”",
    args0: [{ type: "field_input", name: "TEXT", text: t("default") }],
    previousStatement: "adv_line",
    nextStatement: "adv_line",
  }),
  python: () => "",
});
