// What to show in the media player: the skill's own things to play, shown
// when the media player shows what this skill has (#36).
EmkayBlocks.block({
  type: "emkay_featured",
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "input_value", name: "FOUND" }],
  }),
  python: () => "",
  toolbox: { inputs: { FOUND: { block: { type: "emkay_media_item" } } } },
  skill: {
    build(list, k) {
      return {
        base: "OVOSCommonPlaybackSkill",
        imports: ["from ovos_utils.ocp import MediaEntry, MediaType, PlaybackType",
                  "from ovos_workshop.decorators.ocp import ocp_featured_media"],
        init: EmkayBlocks.MEDIA_INIT,
        top: [EmkayBlocks.MEDIA_LIST],
        members: [`    @ocp_featured_media()
    def featured_blocks(self):
        """What the media player shows for this skill."""
        found = []
${list.map((b) => `        found += _media_list(${k.gen.valueToCode(b, "FOUND", 99) || "None"})`).join("\n")}
        return found`],
      };
    },
  },
});
