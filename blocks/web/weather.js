// The weather now: temperature, wind, rain … where the device is (its
// location, as the control panel set it), from Open-Meteo – free, with no
// key. In the device's units (metric or imperial).
EmkayBlocks.block({
  type: "emkay_weather",
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "field_dropdown", name: "WHAT", options: [
      "temperature_2m", "apparent_temperature", "relative_humidity_2m", "wind_speed_10m", "precipitation", "cloud_cover",
    ].map((w) => [t(w), w]) }],
    output: null,
  }),
  fn: {
    kind: "value", packages: ["requests"],
    inputs: [{ key: "what", field: "WHAT", type: "text" }],
    code: `"""The weather now where the device is (Open-Meteo): temperature, feels like, humidity, wind, rain or clouds – "" without a location."""
import requests
from ovos_config import Configuration
where = (skill.location or {}).get("coordinate") or {}
if where.get("latitude") is None:
    skill.log.warning("The weather: the device has no location (set it in the control panel)")
    return ""
imperial = Configuration().get("system_unit") == "imperial"
params = {"latitude": where["latitude"], "longitude": where["longitude"], "current": what}
if imperial:
    params.update(temperature_unit="fahrenheit", wind_speed_unit="mph", precipitation_unit="inch")
try:
    current = requests.get("https://api.open-meteo.com/v1/forecast", params=params, timeout=15).json()["current"]
except Exception as e:
    skill.log.warning(f"The weather: {e}")
    return ""
value = current.get(what)
return "" if value is None else round(value)`,
  },
});
