// A sentence: something someone could say (in When someone says), or one of
// the things Emkay could say (in Say one of). {name} marks a word that changes.
EmkayBlocks.block({
  type: "emkay_sentence",
  text: true,
  json: (t) => ({
    message0: "“%1”",
    args0: [{ type: "field_input", name: "TEXT", text: t("default") }],
    previousStatement: "sentence",
    nextStatement: "sentence",
  }),
  python: () => "",
});
