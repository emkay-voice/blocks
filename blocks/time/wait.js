// Wait … seconds.
EmkayBlocks.block({
  type: "emkay_wait",
  json: (t) => ({
    message0: `${t("label")} %1 ${t("seconds")}`,
    args0: [{ type: "field_number", name: "SECS", value: 2, min: 0, max: 600 }],
    previousStatement: null,
    nextStatement: null,
  }),
  python: (block, gen, ctx) => {
    ctx.need("import_time", "import time");
    return `time.sleep(${Number(block.getFieldValue("SECS")) || 0})\n`;
  },
});
