// When a setting is changed (#38): someone changed one of the skill's settings
// in the control panel (it comes over the bus, ovos.skills.settings_changed) –
// *setting* already gives the new value. It is the skill's settings_change_callback.
EmkayBlocks.block({
  type: "emkay_when_setting_changed",
  json: (t) => ({
    message0: t("label"),
    message1: `${t("do")} %1`,
    args1: [{ type: "input_statement", name: "DO" }],
  }),
  python: () => "",
  hat: { init: (block, method) => [`self.settings_change_callback = self.${method}`] },
});
