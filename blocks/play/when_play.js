// When someone wants something played – what there is is …: the skill finds
// it itself (OpenVoiceOS' media player, OCP, emkay-voice/blocks#36). When
// someone says "play …", the media player asks every media skill; this one
// answers with what its block gives – *something to play*, or a list of them
// – for *what they want played*, and the media player plays the best.
EmkayBlocks.block({
  type: "emkay_when_play",
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "input_dummy" }],
    message1: `${t("found")} %1`,
    args1: [{ type: "input_value", name: "FOUND" }],
  }),
  python: () => "",
  toolbox: { inputs: { FOUND: { block: { type: "emkay_media_item" } } } },
  skill: {
    build(list, k) {
      return {
        base: "OVOSCommonPlaybackSkill",
        imports: ["from ovos_utils.ocp import MediaEntry, MediaType, PlaybackType",
                  "from ovos_workshop.decorators.ocp import ocp_search"],
        init: EmkayBlocks.MEDIA_INIT,
        top: [EmkayBlocks.MEDIA_LIST],
        members: list.map((b, i) => `    @ocp_search()
    def search_blocks_${i + 1}(self, phrase, media_type=MediaType.GENERIC):
        """What we have for "play <phrase>": what the block gives – one thing to play, or a list."""
        return _media_list(${k.gen.valueToCode(b, "FOUND", 99) || "None"})`),
      };
    },
  },
});
// shared by "when someone wants something played" and "what to show in the media player"
EmkayBlocks.MEDIA_INIT = [`    def __init__(self, *args, **kwargs):
        super().__init__(*args, supported_media=[MediaType.GENERIC, MediaType.MUSIC, MediaType.RADIO, MediaType.PODCAST,
                                                 MediaType.AUDIOBOOK, MediaType.NEWS, MediaType.VIDEO, MediaType.MOVIE], **kwargs)`];
EmkayBlocks.MEDIA_LIST = `def _media_list(found):
    """One thing to play, a list of them, or nothing -> a list (what the media player wants)."""
    if not found:
        return []
    if isinstance(found, (MediaEntry, dict)):
        return [found]
    return [m for m in found if m]`;
