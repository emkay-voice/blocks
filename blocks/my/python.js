// Python: a piece of Python that isn't a block (yet) – a statement, kept as it
// is in its place among the blocks (#34). One line is shown and edited in the
// block; more lines are in its data, shown as their first line, edited with
// right-click → Edit the Python.
EmkayBlocks.block({
  type: "emkay_python",
  json: (t) => ({ message0: `${t("label")} %1`, args0: [{ type: "field_input", name: "CODE", text: "pass" }],
    previousStatement: null, nextStatement: null }),
  python: (block) => {
    const code = EB.pythonOf(block);
    return code.replace(/\s*$/, "") + "\n";
  },
});
