// From the web: one value from a JSON address – the temperature from a
// weather service, a joke from a joke API. "current.temperature_2m" walks
// into the answer; a number picks from a list ("results.0.name"). What the
// skill fetches shows in Emkay's network log like everything else (#5).
EmkayBlocks.block({
  type: "emkay_from_the_web",
  json: (t) => ({
    message0: `${t("label")} %1 ${t("field")} %2`,
    args0: [{ type: "field_input", name: "URL", text: "https://" }, { type: "field_input", name: "PATH", text: "" }],
    output: null,
  }),
  python: (block, gen, ctx, Order) => {
    ctx.need("pip_requests", "requests");
    ctx.need("emkay_from_the_web", `def _from_the_web(url, path):
    """One value from the JSON at url: path "a.b.0.c" walks into it ("" for all of it) – "" if it isn't there."""
    import requests
    from ovos_utils.log import LOG
    try:
        data = requests.get(url, timeout=15).json()
    except Exception as e:
        LOG.warning(f"From the web: {url}: {e}")
        return ""
    for part in [p for p in path.split(".") if p]:
        if isinstance(data, list):
            data = data[int(part)] if part.isdigit() and int(part) < len(data) else None
        elif isinstance(data, dict):
            data = data.get(part)
        else:
            data = None
        if data is None:
            LOG.warning(f"From the web: no {path} in the answer from {url}")
            return ""
    return data`);
    return [`_from_the_web(${ctx.str(block.getFieldValue("URL").trim())}, ${ctx.str(block.getFieldValue("PATH").trim())})`, Order.FUNCTION_CALL];
  },
});
