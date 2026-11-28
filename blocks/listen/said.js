// The sentence that was said: all of it – in When someone says, or what
// nobody understood.
EmkayBlocks.block({
  type: "emkay_said",
  json: (t) => ({ message0: t("label"), output: "String" }),
  python: (block, gen, ctx, Order) => [
    `(message.data.get("utterance") or (message.data.get("utterances") or [""])[0])`, Order.ATOMIC],
});
