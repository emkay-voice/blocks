// When … in the home: a starter on what happens in the home (ovos.home.event)
// – a door opens, someone moves, a remote's button is pressed, water or
// smoke. With a name, only that device or room; empty is anywhere. Water and
// smoke are already said out loud by Emkay; this is for doing more.
// *The home event's …* tells which device and room it was.
EmkayBlocks.homeEvents = (t) => [
  "contact.opened", "contact.closed", "motion.detected", "button.pressed:press", "button.pressed:double",
  "button.pressed:long", "leak.detected", "smoke.detected", "battery.low", "device.unavailable",
].map((e) => [t(e.replace(/[.:]/g, "_")), e]);

EmkayBlocks.homeEventPython = `def _home_event_is(skill, message, event, name):
    """Whether a home event is this one ("button.pressed:double"), from the device or room a name means (empty: anywhere)."""
    data = (message.data if message else None) or {}
    kind, _, action = event.partition(":")
    if data.get("type") != kind:
        return False
    if action and ((data.get("data") or {}).get("action") or "press") != action:
        return False
    if not str(name or "").strip():
        return True
    what, ident = _home_find(skill, name)
    return ident is not None and ident in (data.get("device"), data.get("room"))`;

EmkayBlocks.block({
  type: "emkay_when_home",
  json: (t) => ({
    message0: `${t("label")} %1 %2`,
    args0: [
      { type: "field_dropdown", name: "EVENT", options: EmkayBlocks.homeEvents(t) },
      { type: "field_home_name", name: "NAME", text: t("default"), names: "devices" },
    ],
    message1: `${t("do")} %1`,
    args1: [{ type: "input_statement", name: "DO" }],
  }),
  python: () => "",
  hat: {
    guard: (block, need) => {
      need("emkay_home", EmkayBlocks.homePython);
      need("emkay_home_event", EmkayBlocks.homeEventPython);
      const name = JSON.stringify(String(block.getFieldValue("NAME") || "").trim());
      return `    if not _home_event_is(self, message, ${JSON.stringify(block.getFieldValue("EVENT"))}, ${name}):\n        return\n`;
    },
    init: (block, method) => [`self.add_event("ovos.home.event", self.${method})   # the home (ovos-PHAL-plugin-home)`],
  },
});
