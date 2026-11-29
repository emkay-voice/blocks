// The language it was asked in ("en-US", "da-DK" …), in When someone asks something (#29).
EmkayBlocks.block({
  type: "emkay_asked_lang",
  json: (t) => ({ message0: t("label"), output: "String" }),
  python: (block, gen, ctx, Order) => ["lang", Order.ATOMIC],
});
