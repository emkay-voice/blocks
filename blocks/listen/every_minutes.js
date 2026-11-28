// Every … minutes: a starter (emkay-voice/blocks#1) – small reminders and
// checks, while Emkay is running.
EmkayBlocks.block({
  type: "emkay_every_minutes",
  json: (t) => ({
    message0: `${t("label")} %1 ${t("minutes")}`,
    args0: [{ type: "field_number", name: "MINUTES", value: 5, min: 1, max: 1440 }],
    message1: `${t("do")} %1`,
    args1: [{ type: "input_statement", name: "DO" }],
  }),
  python: () => "",
  hat: {
    init: (block, method, need) => {
      need("import_now_local", "from ovos_utils.time import now_local");
      need("import_timedelta", "from datetime import timedelta");
      const n = Math.max(1, Number(block.getFieldValue("MINUTES")) || 1);
      return [`self.schedule_repeating_event(self.${method}, now_local() + timedelta(minutes=${n}), ${n} * 60, name="${method}")`];
    },
  },
});
