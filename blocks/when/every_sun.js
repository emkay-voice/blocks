// Every day at [sunrise / sunset] [± minutes]: a starter (emkay-voice/blocks#51)
// – the lights on at sunset, the blinds up at sunrise. The sun's times come
// from where the device is (its location in mycroft.conf), worked out in the
// skill itself (NOAA's sunrise equation): nothing to fetch, nothing to install.
// Far north in summer, a day without a sunset is skipped.
EmkayBlocks.block({
  type: "emkay_every_sun",
  json: (t) => ({
    message0: `${t("label")} %1 %2 ${t("minutes")}`,
    args0: [{ type: "field_dropdown", name: "SUN", options: [[t("sunset"), "sunset"], [t("sunrise"), "sunrise"]] },
            { type: "field_number", name: "OFFSET", value: 0, min: -180, max: 180, precision: 1 }],
    message1: `${t("do")} %1`,
    args1: [{ type: "input_statement", name: "DO" }],
  }),
  python: () => "",
  hat: {
    init: (block, method, need) => {
      need("emkay_sun", `def _sun_time(skill, which, day):
    """Sunrise or sunset on a day where the device is – an aware datetime, or None (the sun doesn't rise or set)."""
    import math
    from datetime import datetime, timedelta, timezone
    coordinate = ((skill.location or {}).get("coordinate") or {})
    lat, lon = float(coordinate.get("latitude") or 0), float(coordinate.get("longitude") or 0)
    n = day.timetuple().tm_yday
    g = 2 * math.pi / 365 * (n - 1)
    decl = (0.006918 - 0.399912 * math.cos(g) + 0.070257 * math.sin(g) - 0.006758 * math.cos(2 * g)
            + 0.000907 * math.sin(2 * g) - 0.002697 * math.cos(3 * g) + 0.00148 * math.sin(3 * g))
    eqtime = 229.18 * (0.000075 + 0.001868 * math.cos(g) - 0.032077 * math.sin(g)
                       - 0.014615 * math.cos(2 * g) - 0.040849 * math.sin(2 * g))
    cos_ha = (math.cos(math.radians(90.833)) / (math.cos(math.radians(lat)) * math.cos(decl))
              - math.tan(math.radians(lat)) * math.tan(decl))
    if abs(cos_ha) > 1:
        return None
    ha = math.degrees(math.acos(cos_ha))
    minutes = 720 - 4 * (lon + (ha if which == "sunrise" else -ha)) - eqtime
    midnight = datetime(day.year, day.month, day.day, tzinfo=timezone.utc)
    return (midnight + timedelta(minutes=minutes)).astimezone(day.tzinfo)


def _sun_next(skill, which, offset):
    """The next sunrise or sunset (with an offset in minutes) from now."""
    from datetime import timedelta
    from ovos_utils.time import now_local
    now = now_local()
    for days in range(0, 400):
        at = _sun_time(skill, which, now + timedelta(days=days))
        if at and at + timedelta(minutes=offset) > now + timedelta(seconds=30):
            return at + timedelta(minutes=offset)
    return None


def _sun_schedule(skill, handler, which, offset):
    """Run handler at the next sunrise or sunset, and after it set the one after."""
    def run(message=None):
        try:
            handler(message)
        finally:
            _sun_schedule(skill, handler, which, offset)
    at = _sun_next(skill, which, offset)
    if at:
        skill.schedule_event(run, at, name=f"{handler.__name__}_{which}")`);
      const sun = block.getFieldValue("SUN");
      const off = Math.max(-180, Math.min(180, Math.round(Number(block.getFieldValue("OFFSET")) || 0)));
      return [`_sun_schedule(self, self.${method}, "${sun}", ${off})   # and again after each time: the sun moves`];
    },
  },
});
