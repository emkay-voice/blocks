// The house has the internet (emkay-voice/blocks#74): true when the house's
// network scanner can reach the internet. *Emkay has the internet* is this
// device's own connection.
EmkayBlocks.block({
  type: "emkay_house_internet",
  json: (t) => ({
    message0: t("label"),
    output: "Boolean",
  }),
  python: (block, gen, ctx, Order) => {
    ctx.need("emkay_netscan", EmkayBlocks.netscanPython);
    return [`(_netscan(self, "internet.get", timeout=15).get("online") is True)`, Order.FUNCTION_CALL];
  },
});
