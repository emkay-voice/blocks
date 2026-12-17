// A text on the page (emkay-voice/blocks#101): normal, large or small and
// quiet – in the skill's language; {name} puts a variable in it.
EmkayBlocks.block({
  type: "emkay_page_text",
  text: true,
  json: (t) => ({
    message0: `${t("label")} %1 %2`,
    args0: [{ type: "field_input", name: "TEXT", text: t("default") },
            { type: "field_dropdown", name: "SIZE", options: [[t("normal"), "normal"], [t("large"), "large"], [t("small"), "small"]] }],
    previousStatement: null,
    nextStatement: null,
  }),
  python: (block, gen, ctx) => {
    EmkayBlocks.pagePython.need(ctx);
    const size = block.getFieldValue("SIZE");
    const extra = size === "large" ? `, "size": "large"` : size === "small" ? `, "muted": True` : "";
    return `_page_add(self, {"type": "text", "text": ${EmkayBlocks.pagePython.words(block, ctx, "page")}${extra}})\n`;
  },
});
