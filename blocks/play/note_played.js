// The key that was played (emkay-voice/blocks#72): in *when a key is played*,
// its name – "C4", "F#3" – or "" elsewhere.
EmkayBlocks.block({
  type: "emkay_note_played",
  json: (t) => ({
    message0: t("label"),
    output: "String",
  }),
  python: (block, gen, ctx, Order) => {
    ctx.need("emkay_note_name", EmkayBlocks.notePython);
    return ['_note_name((message.data if message else {}).get("note"))', Order.FUNCTION_CALL];
  },
});
