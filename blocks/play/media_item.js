// Something to play: its title, its address (a stream, a file), a picture,
// what kind it is and how sure the skill is (0–100) that it is what was
// asked for (#36) – for "when someone wants something played" and "what to
// show in the media player".
EmkayBlocks.block({
  type: "emkay_media_item",
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "input_value", name: "TITLE" }],
    message1: `${t("address")} %1`,
    args1: [{ type: "input_value", name: "URL" }],
    message2: `${t("picture")} %1`,
    args2: [{ type: "input_value", name: "IMAGE" }],
    message3: `${t("kind")} %1 ${t("sure")} %2`,
    args3: [{ type: "field_dropdown", name: "KIND", options: [
      [t("music"), "MUSIC"], [t("radio"), "RADIO"], [t("podcast"), "PODCAST"], [t("audiobook"), "AUDIOBOOK"],
      [t("news"), "NEWS"], [t("video"), "VIDEO"], [t("movie"), "MOVIE"], [t("other"), "GENERIC"]] },
      { type: "input_value", name: "SURE", check: "Number" }],
    output: null,
  }),
  toolbox: { inputs: { TITLE: { block: { type: "text" } }, URL: { block: { type: "text", fields: { TEXT: "https://" } } },
                       SURE: { block: { type: "math_number", fields: { NUM: 80 } } } } },
  python: (block, gen, ctx, Order) => {
    ctx.need("import_media_entry", "from ovos_utils.ocp import MediaEntry, MediaType, PlaybackType");
    const v = (n, d) => gen.valueToCode(block, n, Order.NONE) || d;
    const kind = block.getFieldValue("KIND") || "GENERIC";
    const video = kind === "VIDEO" || kind === "MOVIE";
    return [`MediaEntry(uri=str(${v("URL", '""')}), title=str(${v("TITLE", '""')}), image=str(${v("IMAGE", '""')} or ""), ` +
      `media_type=MediaType.${kind}, playback=PlaybackType.${video ? "VIDEO" : "AUDIO"}, ` +
      `match_confidence=int(${v("SURE", "80")}), skill_id=self.skill_id)`, Order.FUNCTION_CALL];
  },
});
