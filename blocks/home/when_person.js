// When [Mum] [comes home / leaves] (emkay-voice/blocks#74): a starter on who
// comes and goes – the devices followed on the house's control panel page
// "On the network" (ovos-PHAL-plugin-network-scanner, in the house; lent to an
// Emkay that shares with it). The name is the one given there; empty is anyone.
EmkayBlocks.netscanPython = `def _netscan(skill, what, timeout=5):
    """Ask the network scanner (ovos-PHAL-plugin-network-scanner, here or lent by the house): its answer, or {}."""
    from ovos_bus_client.message import Message, dig_for_message
    heard = dig_for_message()
    asked = Message(f"ovos.netscan.{what}", {}, dict(heard.context) if heard else {})
    answer = skill.bus.wait_for_response(asked, f"ovos.netscan.{what}.response", timeout=timeout)
    if answer is None or (answer.data or {}).get("ok") is False:
        skill.log.warning("Who is home: nobody answered - is ovos-PHAL-plugin-network-scanner in the house, and is this Emkay sharing with it?")
        return {}
    return answer.data


def _person_is(person, name):
    """Whether a followed device's name is the one meant: "mum" is "Mum" and "Mum's phone". Empty: anyone."""
    name = str(name or "").strip().lower()
    person = str(person or "").strip().lower()
    return not name or person == name or person.startswith(name) or name in person


def _people_home(skill, name=""):
    """The names of the followed devices that are home (those a name means, empty: all)."""
    people = _netscan(skill, "presence.get").get("devices") or []
    return [p.get("name", "") for p in people if p.get("state") == "home" and _person_is(p.get("name"), name)]`;

EmkayBlocks.block({
  type: "emkay_when_person",
  json: (t) => ({
    message0: `${t("label")} %1 %2`,
    args0: [
      { type: "field_input", name: "NAME", text: t("default") },
      { type: "field_dropdown", name: "WHEN", options: [[t("comes"), "arrived"], [t("leaves"), "left"]] },
    ],
    message1: `${t("do")} %1`,
    args1: [{ type: "input_statement", name: "DO" }],
  }),
  python: () => "",
  hat: {
    guard: (block, need) => {
      need("emkay_netscan", EmkayBlocks.netscanPython);
      const name = JSON.stringify(String(block.getFieldValue("NAME") || "").trim());
      return `    if not message or not _person_is((message.data or {}).get("name"), ${name}):\n        return\n`;
    },
    init: (block, method) => {
      const when = block.getFieldValue("WHEN") === "left" ? "left" : "arrived";
      return [`self.add_event("ovos.presence.${when}", self.${method})   # who comes and goes (ovos-PHAL-plugin-network-scanner)`];
    },
  },
});
