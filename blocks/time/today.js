// Today's date in words, as it is said in the skill's language:
// "Saturday, November twenty-eighth …" (ovos-date-parser's nice_date).
EmkayBlocks.block({
  type: "emkay_today",
  json: (t) => ({
    message0: t("label"),
    output: "String",
  }),
  python: (block, gen, ctx, Order) => {
    ctx.need("import_now_local", "from ovos_utils.time import now_local");
    ctx.need("import_nice_date", "from ovos_date_parser import nice_date");
    ctx.need("pip_ovos_date_parser", "ovos-date-parser");
    return ["nice_date(now_local(), self.lang)", Order.FUNCTION_CALL];
  },
});
