// When the list / the calendar changes: a starter (emkay-voice/blocks#71) –
// something was added or ticked off, here, on another of your Emkays or in
// the house (ovos.lists.changed, ovos.calendar.changed).
EmkayBlocks.block({
  type: "emkay_when_plans_changed",
  json: (t) => ({
    message0: `${t("label")} %1 ${t("changes")}`,
    args0: [{ type: "field_dropdown", name: "WHAT", options: [[t("lists"), "lists"], [t("calendar"), "calendar"]] }],
    message1: `${t("do")} %1`,
    args1: [{ type: "input_statement", name: "DO" }],
  }),
  python: () => "",
  hat: {
    init: (block, method) => [`self.add_event("ovos.${block.getFieldValue("WHAT") === "calendar" ? "calendar" : "lists"}.changed", self.${method})   # ovos-PHAL-plugin-calendar`],
  },
});
