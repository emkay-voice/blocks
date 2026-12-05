// What a rule does: remember a flag (for ways that are shut, and for "only
// if"), show a hidden thing, give the player a thing, take one away (used
// up), or move the player to a room.
EmkayBlocks.block({
  type: "emkay_adventure_do",
  json: (t) => ({
    message0: "%1 %2",
    args0: [
      { type: "field_dropdown", name: "ACTION", options: [[t("remember"), "remember"], [t("show"), "show"], [t("give"), "give"],
                                                          [t("take_away"), "take_away"], [t("go"), "go"]] },
      { type: "field_input", name: "WHAT", text: t("default") },
    ],
    previousStatement: "adv_do",
    nextStatement: "adv_do",
  }),
  python: () => "",
});
