// The kind they want played (music, radio, a podcast …) – in When someone wants
// something played (#36). Compare it with "something to play"'s kinds: it is
// the media player's guess, "other" when it can't tell.
EmkayBlocks.block({
  type: "emkay_play_kind",
  json: (t) => ({ message0: t("label"), output: null }),
  python: (block, gen, ctx, Order) => ["media_type", Order.ATOMIC],
});
