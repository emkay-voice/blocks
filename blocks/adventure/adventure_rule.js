// A rule of an adventure: when you look at, take, use or go to something
// (on something else: "use the key on the kitchen" – the way there), and
// perhaps only if something is so, it says this and does what is in it:
// remembers a flag, shows a hidden thing, gives one, takes one away, or
// moves you. What it remembers, it does only once.
EmkayBlocks.block({
  type: "emkay_adventure_rule",
  text: true,
  json: (t) => ({
    message0: `${t("label")} %1 %2 ${t("on")} %3`,
    args0: [
      { type: "field_dropdown", name: "VERB", options: [[t("look"), "look"], [t("take"), "take"], [t("use"), "use"], [t("go"), "go"]] },
      { type: "field_input", name: "THING", text: t("thing") },
      { type: "field_input", name: "ON", text: "" },
    ],
    message1: `${t("needs")} %1`,
    args1: [{ type: "field_input", name: "NEEDS", text: "" }],
    message2: `${t("say")} %1`,
    args2: [{ type: "field_input", name: "TEXT", text: t("default") }],
    message3: "%1",
    args3: [{ type: "input_statement", name: "DO", check: "adv_do" }],
    previousStatement: "adv_part",
    nextStatement: "adv_part",
  }),
  python: () => "",
  toolbox: { inputs: { DO: { block: { type: "emkay_adventure_do" } } } },
});
