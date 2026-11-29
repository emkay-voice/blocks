// What they want played: "play <this>" – in When someone wants something played (#36).
EmkayBlocks.block({
  type: "emkay_play_asked",
  json: (t) => ({ message0: t("label"), output: "String" }),
  python: (block, gen, ctx, Order) => ["phrase", Order.ATOMIC],
});
