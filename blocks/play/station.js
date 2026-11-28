// Something to play: a radio station, a stream (#3). The skill is a media
// skill too: when someone says "play …", OpenVoiceOS' media player (OCP) asks
// every media skill what it has, and plays the best match. "play <its name>",
// or one of its other words, plays this.
EmkayBlocks.block({
  type: "emkay_station",
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "field_input", name: "NAME", text: t("default") }],
    message1: `${t("words")} %1`,
    args1: [{ type: "field_input", name: "WORDS", text: "" }],
    message2: `${t("address")} %1`,
    args2: [{ type: "field_input", name: "URL", text: "https://" }],
    message3: `${t("picture")} %1`,
    args3: [{ type: "field_input", name: "IMAGE", text: "" }],
  }),
  python: () => "",
  skill: {
    build(list, k) {
      const rows = list.map((b) => {
        const f = (n) => String(b.getFieldValue(n) || "").trim();
        const words = f("WORDS").split(",").map((w) => w.trim()).filter(Boolean);
        if (!f("NAME") || !/^https?:\/\/./.test(f("URL"))) k.problems.push({ key: "ui.problem.station" });
        return `    (${JSON.stringify(f("NAME"))}, [${words.map((w) => JSON.stringify(w)).join(", ")}], ${JSON.stringify(f("URL"))}, ${JSON.stringify(f("IMAGE"))}),`;
      });
      return {
        base: "OVOSCommonPlaybackSkill",
        imports: ["from difflib import SequenceMatcher", "from ovos_utils.ocp import MediaEntry, MediaType, PlaybackType",
                  "from ovos_workshop.decorators.ocp import ocp_featured_media, ocp_search"],
        top: [`#: what there is to play: (name, other words for it, the stream, a picture)
STATIONS = [
${rows.join("\n")}
]`, `def _match(phrase, name, others):
    """How sure we are that "play <phrase>" asks for this, 0..100."""
    words = lambda s: " ".join("".join(c if c.isalnum() else " " for c in (s or "").lower()).split())
    p = f" {words(phrase)} "
    if f" {words(name)} " in p:
        return 100
    best = max(SequenceMatcher(None, words(phrase), words(n)).ratio() for n in [name, *others])
    if any(f" {words(o)} " in p for o in others):
        best = max(best, 0.8)
    return int(best * 100) if best >= 0.8 else 0`],
        init: [`    def __init__(self, *args, **kwargs):
        super().__init__(*args, supported_media=[MediaType.RADIO, MediaType.MUSIC, MediaType.GENERIC], **kwargs)`],
        members: [`    def _entry(self, station, confidence, media_type=MediaType.RADIO):
        name, _, stream, picture = station
        return MediaEntry(uri=stream, title=name, image=picture, media_type=media_type,
                          playback=PlaybackType.AUDIO, match_confidence=confidence, skill_id=self.skill_id)`,
        `    @ocp_search()
    def search_stations(self, phrase, media_type=MediaType.GENERIC):
        """What we have for "play <phrase>": each one that matches, and how sure (0..100)."""
        found = sorted(((_match(phrase, s[0], s[1]), s) for s in STATIONS), key=lambda x: -x[0])
        # the media player drops answers of another kind than it guessed: radio plays music
        kind = media_type if media_type in (MediaType.RADIO, MediaType.MUSIC) else MediaType.RADIO
        return [self._entry(s, c, kind) for c, s in found if c]`,
        `    @ocp_featured_media()
    def featured(self):
        """What the media player shows for this skill."""
        return [self._entry(s, 100) for s in STATIONS]`],
      };
    },
  },
});
