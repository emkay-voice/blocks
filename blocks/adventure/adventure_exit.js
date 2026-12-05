// A way out of a room, to another room (by its short word). It can be shut
// until something is so – a flag, a thing you carry ("key"), "!" first for
// not – and then say why. "Go to the kitchen" finds it by the room's names;
// give it names of its own too ("the door", "up").
EmkayBlocks.block({
  type: "emkay_adventure_exit",
  text: true,
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "field_input", name: "TO", text: t("to") }],
    message1: `${t("called")} %1`,
    args1: [{ type: "input_statement", name: "NAMES", check: "sentence" }],
    message2: `${t("here")} %1`,
    args2: [{ type: "field_input", name: "TEXT", text: t("default") }],
    message3: `${t("locked")} %1`,
    args3: [{ type: "field_input", name: "LOCKED", text: "" }],
    message4: `${t("locked_say")} %1`,
    args4: [{ type: "input_statement", name: "LOCKED_SAY", check: "adv_line" }],
    previousStatement: "adv_in_room",
    nextStatement: "adv_in_room",
  }),
  python: () => "",
});
