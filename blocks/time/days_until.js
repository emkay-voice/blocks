// Days until day/month: 0 on the day itself.
EmkayBlocks.block({
  type: "emkay_days_until",
  json: (t) => ({
    message0: `${t("label")} %1 / %2`,
    args0: [
      { type: "field_number", name: "DAY", value: 24, min: 1, max: 31, precision: 1 },
      { type: "field_number", name: "MONTH", value: 12, min: 1, max: 12, precision: 1 },
    ],
    output: "Number",
  }),
  python: (block, gen, ctx, Order) => {
    ctx.need("import_date", "from datetime import date");
    ctx.need("emkay_days_until", [
      "def _days_until(day, month):",
      '    """Days from today until the next day/month – 0 on the day itself."""',
      "    today = date.today()",
      "    then = date(today.year, month, day)",
      "    if then < today:",
      "        then = date(today.year + 1, month, day)",
      "    return (then - today).days",
    ].join("\n"));
    return [`_days_until(${Number(block.getFieldValue("DAY"))}, ${Number(block.getFieldValue("MONTH"))})`, Order.FUNCTION_CALL];
  },
});
