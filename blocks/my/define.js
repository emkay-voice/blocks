// Define ⟨own block⟩ (emkay-voice/blocks#34): an own block made of blocks, as
// Scratch's "define". What is inside is what the block does – in
// my_blocks.py its function, made from these blocks. Calling the own block
// works as for any other, anywhere. The block's id is in its data; its name
// and inputs are the own block's.
EmkayBlocks.block({
  type: "emkay_define",
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "field_label_serializable", name: "NAME", text: "" }],
    message1: "%1",
    args1: [{ type: "input_statement", name: "DO" }],
  }),
  python: () => "",
});
