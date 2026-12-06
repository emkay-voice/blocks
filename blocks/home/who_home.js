// Who is home (emkay-voice/blocks#74): the names of the followed devices that
// are home now, as a text to say – "Mum, Sonia" – or "" when nobody is.
EmkayBlocks.block({
  type: "emkay_who_home",
  json: (t) => ({
    message0: t("label"),
    output: "String",
  }),
  python: (block, gen, ctx, Order) => {
    ctx.need("emkay_netscan", EmkayBlocks.netscanPython);
    return [`", ".join(_people_home(self))`, Order.FUNCTION_CALL];
  },
});
