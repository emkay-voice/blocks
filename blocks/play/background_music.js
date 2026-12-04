// 🎸 The jam band plays … in the background (emkay-voice/blocks#71): music
// under what Emkay says, as the exercise coach and the dance teacher have it
// (ovos-skill-jamband's ovos.jamband.background.*). A tune of the style, a
// little different each time; it isn't turned down while Emkay speaks, and
// goes on until *stop the background music* – or until you start a jam.
EmkayBlocks.jamStyles = ["pop", "rock", "funk", "disco", "swing", "blues", "bossa", "reggae", "country",
  "march", "waltz", "polka", "chacha", "salsa", "rumba", "tango"];

EmkayBlocks.block({
  type: "emkay_background_music",
  json: (t) => ({
    message0: `${t("label")} %1 ${t("in_background")} %2`,
    args0: [
      { type: "field_dropdown", name: "STYLE", options: EmkayBlocks.jamStyles.map((s) => [t(s), s]) },
      { type: "field_dropdown", name: "VOLUME", options: [[t("soft"), "0.3"], [t("normal"), "0.45"], [t("loud"), "0.7"]] },
    ],
    previousStatement: null,
    nextStatement: null,
  }),
  fn: {
    kind: "do",
    inputs: [{ key: "style", field: "STYLE", type: "text" }, { key: "volume", field: "VOLUME", type: "number" }],
    code: `"""The jam band (ovos-skill-jamband) plays a tune of a style in the background, under what Emkay says."""
from ovos_bus_client.message import Message
skill._background_volume = float(volume or 0.45)
answer = skill.bus.wait_for_response(Message("ovos.jamband.background.start", {
    "style": style, "volume": float(volume or 0.45), "tune": "any", "intro": 1, "steady": True, "lang": skill.lang}),
    "ovos.jamband.background.start.response", timeout=5)
if not answer or not answer.data.get("ok"):
    skill.log.warning("no background music: " + (str(answer.data.get("error")) if answer else
                      "the jam band didn't answer – is ovos-skill-jamband installed?"))`,
  },
});
