// A thing in a room: its short word (key), what it is called, what is said
// when you come in, how it looks when you look at it, and a picture of your
// own. It can be taken, give light (for dark rooms), be hidden until a rule
// shows it – or be carried from the start.
EmkayBlocks.block({
  type: "emkay_adventure_thing",
  text: true,
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "field_input", name: "ID", text: t("id") }],
    message1: `${t("called")} %1`,
    args1: [{ type: "input_statement", name: "NAMES", check: "sentence" }],
    message2: `${t("here")} %1`,
    args2: [{ type: "field_input", name: "TEXT", text: t("default") }],
    message3: `${t("looks")} %1`,
    args3: [{ type: "input_statement", name: "LOOK", check: "adv_line" }],
    message4: `${t("picture")} %1 ${t("take")} %2 ${t("light")} %3 ${t("hidden")} %4 ${t("carried")} %5`,
    args4: [{ type: "field_input", name: "PICTURE", text: "" }, { type: "field_checkbox", name: "TAKE", checked: true },
            { type: "field_checkbox", name: "LIGHT", checked: false }, { type: "field_checkbox", name: "HIDDEN", checked: false },
            { type: "field_checkbox", name: "CARRIED", checked: false }],
    previousStatement: "adv_in_room",
    nextStatement: "adv_in_room",
  }),
  python: () => "",
});
