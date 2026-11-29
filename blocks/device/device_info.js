// The device's city, country, language, clock …: what it is set to, from its
// mycroft.conf – the location the user set in the control panel, or the one
// found from the network (ovos-phal-plugin-ipgeo, in Emkay the browser), which
// a location set by the user always beats.
EmkayBlocks.block({
  type: "emkay_device_info",
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "field_dropdown", name: "WHAT", options: [
      "city", "region", "country", "timezone", "latitude", "longitude",
      "lang", "units", "clock", "date_format", "wake_word",
    ].map((w) => [t(w), w]) }],
    output: null,
  }),
  fn: {
    kind: "value",
    inputs: [{ key: "what", field: "WHAT", type: "text" }],
    code: `"""What the device is set to (mycroft.conf): where it is, its language, units, clock, wake word."""
from ovos_config import Configuration
config = Configuration()
where = skill.location or {}
city = where.get("city") or {}
state = city.get("state") or {}
coordinate = where.get("coordinate") or {}
value = {
    "city": city.get("name"),
    "region": state.get("name"),
    "country": (state.get("country") or {}).get("name"),
    "timezone": (where.get("timezone") or {}).get("code"),
    "latitude": coordinate.get("latitude"),
    "longitude": coordinate.get("longitude"),
    "lang": skill.lang,
    "units": config.get("system_unit"),
    "clock": "12" if config.get("time_format") == "half" else "24",
    "date_format": config.get("date_format"),
    "wake_word": str((config.get("listener") or {}).get("wake_word") or "").replace("_", " "),
}.get(what)
return "" if value is None else value`,
  },
});
