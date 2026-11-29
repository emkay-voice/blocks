// Show a table (#44): a title, the columns' names and the rows – a timetable,
// the scores of a game. A row is a list; a row that is one thing is one cell.
EmkayBlocks.block({
  type: "emkay_show_table",
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "input_value", name: "TITLE" }],
    message1: `${t("columns")} %1`,
    args1: [{ type: "input_value", name: "COLUMNS", check: "Array" }],
    message2: `${t("rows")} %1`,
    args2: [{ type: "input_value", name: "ROWS", check: "Array" }],
    previousStatement: null,
    nextStatement: null,
  }),
  fn: {
    kind: "do",
    inputs: [{ key: "title", input: "TITLE", type: "text", default: "" }, { key: "columns", input: "COLUMNS", type: "text", default: "" },
             { key: "rows", input: "ROWS", type: "text", default: "" }],
    code: `"""Show a table on the screen: a title, the columns' names and the rows (each a list)."""
as_list = lambda x: list(x) if isinstance(x, (list, tuple)) else ([] if x in ("", None) else [x])
skill.gui["title"] = str(title)
skill.gui["columns"] = [str(c) for c in as_list(columns)]
skill.gui["rows"] = [[str(c) for c in as_list(r)] for r in as_list(rows)]
skill.gui.show_page("SYSTEM_table")`,
  },
  toolbox: { inputs: {
    TITLE: { shadow: { type: "text", fields: { TEXT: "Scores" } } },
    COLUMNS: { block: { type: "lists_create_with", extraState: { itemCount: 2 },
      inputs: { ADD0: { shadow: { type: "text", fields: { TEXT: "Name" } } }, ADD1: { shadow: { type: "text", fields: { TEXT: "Points" } } } } } },
    ROWS: { block: { type: "lists_create_with", extraState: { itemCount: 1 }, inputs: { ADD0: { block: { type: "lists_create_with", extraState: { itemCount: 2 },
      inputs: { ADD0: { shadow: { type: "text", fields: { TEXT: "Ann" } } }, ADD1: { shadow: { type: "text", fields: { TEXT: "3" } } } } } } } } },
  } },
});
