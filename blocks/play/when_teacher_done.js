// When [the workout / the dance] is done: a starter (emkay-voice/blocks#72) –
// a reward, a logbook line, a counter (ovos.exercise_coach.ended,
// ovos.dance_teacher.ended). *What came with the message* "routine" or
// "dance" tells which one it was.
EmkayBlocks.block({
  type: "emkay_when_teacher_done",
  json: (t) => ({
    message0: `${t("label")} %1 ${t("done")}`,
    args0: [{ type: "field_dropdown", name: "WHAT", options: [[t("workout"), "workout"], [t("dance"), "dance"]] }],
    message1: `${t("do")} %1`,
    args1: [{ type: "input_statement", name: "DO" }],
  }),
  python: () => "",
  hat: {
    init: (block, method) => [`self.add_event("${block.getFieldValue("WHAT") === "dance" ? "ovos.dance_teacher.ended" : "ovos.exercise_coach.ended"}", self.${method})`],
  },
});
