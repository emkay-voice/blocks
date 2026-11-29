// What was asked: the question, in When someone asks something (#29).
EmkayBlocks.block({
  type: "emkay_asked",
  json: (t) => ({ message0: t("label"), output: "String" }),
  python: (block, gen, ctx, Order) => ["phrase", Order.ATOMIC],
});
