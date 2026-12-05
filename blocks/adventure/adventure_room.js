// A room of an adventure: its short word (kitchen), what it is called, what
// you see there, a picture of your own (Blocks → + Picture or sound…), and
// in it its ways out and its things. The first room is where you start; in
// the room ticked "you win here", you have won. A dark room can only be
// entered with something that gives light – or, with "while", it is dark
// only while something is so (while you carry the cloak).
EmkayBlocks.block({
  type: "emkay_adventure_room",
  text: true,
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "field_input", name: "ID", text: t("id") }],
    message1: `${t("called")} %1`,
    args1: [{ type: "input_statement", name: "NAMES", check: "sentence" }],
    message2: `${t("looks")} %1`,
    args2: [{ type: "field_input", name: "TEXT", text: t("default") }],
    message3: `${t("picture")} %1 ${t("dark")} %2 ${t("while")} %3 ${t("win")} %4`,
    args3: [{ type: "field_input", name: "PICTURE", text: "" }, { type: "field_checkbox", name: "DARK", checked: false },
            { type: "field_input", name: "DARK_WHILE", text: "" }, { type: "field_checkbox", name: "WIN", checked: false }],
    message4: "%1",
    args4: [{ type: "input_statement", name: "CONTENTS", check: "adv_in_room" }],
    previousStatement: "adv_part",
    nextStatement: "adv_part",
  }),
  python: () => "",
  toolbox: { inputs: { CONTENTS: { block: { type: "emkay_adventure_exit" } } } },
});
