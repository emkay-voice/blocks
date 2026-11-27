// Now: hour/minute/weekday/…, as a number, in the device's time zone (ovos_utils' now_local).
EmkayBlocks.block({
  type: "emkay_now",
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{
      type: "field_dropdown", name: "WHAT",
      options: ["hour", "minute", "weekday", "day", "month", "year"].map((k) => [t(k), k]),
    }],
    output: "Number",
  }),
  python: (block, gen, ctx, Order) => {
    ctx.need("import_now_local", "from ovos_utils.time import now_local");
    const what = block.getFieldValue("WHAT");
    return [what === "weekday" ? "now_local().isoweekday()" : `now_local().${what}`, Order.FUNCTION_CALL];
  },
});
