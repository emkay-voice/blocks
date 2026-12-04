// Calendar and lists (emkay-voice/blocks#71): the household's lists and
// calendars through ovos-PHAL-plugin-calendar on the bus (ovos.lists.*,
// ovos.calendar.*, its SPEC.md) – yours on this device, on all your Emkays
// with My Emkay, or the house's, lent with peers. A list is named as you'd
// say it ("shopping"); the manager finds it, and makes it when it is new.
// These helpers are shared by all the plans blocks (this file is loaded first).
EmkayBlocks.plansPython = `def _plans(skill, what, data, timeout=5):
    """Ask the calendar and lists (ovos-PHAL-plugin-calendar, here or lent by the house): its answer, or {}."""
    from ovos_bus_client.message import Message, dig_for_message
    heard = dig_for_message()
    asked = Message(what, data, dict(heard.context) if heard else {})
    answer = skill.bus.wait_for_response(asked, f"{what}.response", timeout=timeout)
    if not answer:
        skill.log.warning(f"{what}: nobody answered – is ovos-PHAL-plugin-calendar here, or lent by the house?")
        return {}
    if answer.data.get("ok") is False or answer.data.get("error"):
        skill.log.warning(f"{what}: {answer.data.get('error')}")
    return answer.data


def _plans_list(skill, name):
    """The list a name means – made when there is none yet (ovos.lists.add answers the one that is there)."""
    name = str(name or "").strip()
    found = _plans(skill, "ovos.lists.add", {"title": name})
    listed = found.get("list")
    return (listed.get("id") if isinstance(listed, dict) else listed) or name`;

// Put … on the list …: one item on a list – the shopping list, a to-do list.
EmkayBlocks.block({
  type: "emkay_list_add",
  json: (t) => ({
    message0: `${t("label")} %1 ${t("on")} %2`,
    args0: [{ type: "input_value", name: "VALUE" }, { type: "field_input", name: "LIST", text: t("default") }],
    inputsInline: true,
    previousStatement: null,
    nextStatement: null,
  }),
  python: (block, gen, ctx, Order) => {
    ctx.need("emkay_plans", EmkayBlocks.plansPython);
    const value = gen.valueToCode(block, "VALUE", Order.NONE) || '""';
    return `_plans(self, "ovos.lists.item.add", {"list": _plans_list(self, ${ctx.str(String(block.getFieldValue("LIST") || "").trim())}), ` +
      `"text": str(${value})})\n`;
  },
  toolbox: (t) => ({ inputs: { VALUE: { shadow: { type: "text", fields: { TEXT: t("thing") } } } } }),
});
