// Show a countdown (#2): a ring that counts down on the screen – the egg
// timer, the days to Christmas. It runs on the screen by itself (OpenVoiceOS'
// SYSTEM_timer page), so the skill goes on; when it reaches zero the screen
// says the time is up.
EmkayBlocks.block({
  type: "emkay_show_countdown",
  json: (t) => ({
    message0: `${t("label")} %1 %2 %3`,
    args0: [{ type: "input_value", name: "AMOUNT", check: "Number" },
            { type: "field_dropdown", name: "UNIT", options: [[t("seconds"), "1"], [t("minutes"), "60"], [t("hours"), "3600"], [t("days"), "86400"]] },
            { type: "input_value", name: "LABEL" }],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
  }),
  fn: {
    kind: "do",
    inputs: [{ key: "amount", input: "AMOUNT", type: "number", default: 5 }, { key: "unit", field: "UNIT", type: "number" },
             { key: "name", input: "LABEL", type: "text", default: "" }],
    code: `"""Show a ring on the screen that counts down from so many seconds, minutes, hours or days."""
import time
seconds = max(0.0, float(amount or 0) * float(unit or 1))
skill.gui["end_time"] = time.time() + seconds
skill.gui["label"] = str(name or "")
skill.gui["count_up"] = False
# on the screen until it is done, and a little after
skill.gui.show_page("SYSTEM_timer", override_idle=int(min(seconds, 86400)) + 30)`,
  },
  toolbox: { fields: { UNIT: "60" }, inputs: { AMOUNT: { shadow: { type: "math_number", fields: { NUM: 5 } } },
    LABEL: { shadow: { type: "text", fields: { TEXT: "Eggs" } } } } },
});
