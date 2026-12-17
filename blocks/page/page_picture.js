// A picture on the page (emkay-voice/blocks#101): an address on the web, or
// the name of one of the skill's own pictures (Blocks → + Picture or sound…).
EmkayBlocks.block({
  type: "emkay_page_picture",
  json: (t) => ({
    message0: `${t("label")} %1`,
    args0: [{ type: "input_value", name: "PICTURE" }],
    previousStatement: null,
    nextStatement: null,
  }),
  python: (block, gen, ctx, Order) => {
    EmkayBlocks.pagePython.need(ctx);
    ctx.need("page_picture", `def _page_picture(skill, picture):
    """A picture for a page: an address as it is, one of the skill's own pictures (media/) as a data: address."""
    import mimetypes
    from pathlib import Path
    picture = str(picture or "").strip()
    if picture.startswith(("http://", "https://", "data:image/")):
        return picture
    own = Path(__file__).parent / "media" / f"{picture}.b64"
    if not picture or not own.exists():
        skill.log.warning(f"no picture {picture!r}: an address (https://…) or one of the skill's own pictures")
        return ""
    kind = mimetypes.guess_type(picture)[0] or "image/png"
    return f"data:{kind};base64," + "".join(own.read_text().split())`);
    const pic = gen.valueToCode(block, "PICTURE", Order.NONE) || '""';
    return `_page_add(self, {"type": "image", "src": _page_picture(self, ${pic}), "fit": "contain"})\n`;
  },
  toolbox: { inputs: { PICTURE: { shadow: { type: "text", fields: { TEXT: "https://" } } } } },
});
