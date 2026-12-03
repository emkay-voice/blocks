// The home (emkay-voice/blocks#51): lights, heat, blinds, sensors, buttons
// and scenes from any brand – IKEA, Hue, Shelly, Home Assistant … – through
// ovos-PHAL-plugin-home on the bus (ovos.home.*, its SPEC.md). A name is
// what the house calls a device, a room or a scene, as you would say it;
// an empty one is the room the Emkay stands in. These helpers are shared by
// all the home blocks (this file is loaded first).
//
// The home may be on another device – the house, or the Pi by the router –
// lent through ovos-PHAL-plugin-peers (emkay-voice/blocks#66). Then it can
// be asleep or away, or this device may only ask: whoever asked out loud
// hears why (the lines come with the skill, in its languages), and a skill
// that runs by itself writes it in the log.
EmkayBlocks.skillDialog("home_unreachable", "skill.home.unreachable");
EmkayBlocks.skillDialog("home_not_allowed", "skill.home.not_allowed");
EmkayBlocks.homePython = `def _home(skill, what, data, timeout=10):
    """Ask the home (ovos-PHAL-plugin-home, here or lent by another device): its answer, or {} when nobody answers."""
    from ovos_bus_client.message import Message, dig_for_message
    heard = dig_for_message()
    asked = Message(f"ovos.home.{what}", data, dict(heard.context) if heard else {})
    answer = skill.bus.wait_for_response(asked, f"ovos.home.{what}.response", timeout=timeout)
    # peers answers for a lender it can't reach: {"ok": false, "error": {"code", "message", "peer"}}
    error = (answer.data.get("error") or "") if answer else {"code": "no_answer", "message":
             "nobody answered – is ovos-PHAL-plugin-home here, or on a device this one borrows it from?"}
    error = error if isinstance(error, dict) else {"code": str(error)}
    code = error.get("code")
    if code in ("no_answer", "peer_unavailable", "peer_timeout", "not_allowed"):
        skill.log.warning(f"The home: {code} {error.get('peer') or ''} – {error.get('message') or ''}")
        # once per question, and only to someone who asked out loud
        if heard and (heard.data or {}).get("utterance") and getattr(skill, "_home_told", None) is not heard:
            skill._home_told = heard
            skill.speak_dialog("home_not_allowed" if code == "not_allowed" else "home_unreachable")
    return answer.data if answer else {}


def _home_find(skill, name, kind=None):
    """What a name is in the home: ("device" | "room" | "scene", its id), or (None, None).
    An empty name is the room the device stands in."""
    from ovos_bus_client.message import dig_for_message
    from ovos_bus_client.session import SessionManager
    site = SessionManager.get(dig_for_message()).site_id
    found = _home(skill, "find", {"text": str(name or "").strip(), "kind": kind, "site_id": site})
    if found.get("match"):
        return found.get("type"), found["match"]
    skill.log.warning(f"The home has no {name!r}" + (" – more than one fits" if found.get("candidates") else ""))
    return None, None


def _home_set(skill, name, set_=None, change=None, room_kind=None):
    """Set (or change by) values on a device, or on a room's devices (of a kind) – True when it went."""
    what, ident = _home_find(skill, name)
    if what == "scene":
        return bool(_home(skill, "scene.activate", {"id": ident}).get("ok"))
    if what not in ("device", "room"):
        return False
    target = {"devices": [ident]} if what == "device" else {"rooms": [ident], **({"kind": room_kind} if room_kind else {})}
    asked = {"target": target}
    if set_:
        asked["set"] = set_
    if change:
        asked["change"] = change
    answer = _home(skill, "set", asked)
    if not answer.get("ok"):
        skill.log.warning(f"The home couldn't do it for {name!r}: {answer.get('error') or answer.get('results')}")
    return bool(answer.get("ok"))


def _home_devices(skill, name):
    """The devices a name means: the device, or a room's devices ([] for none)."""
    what, ident = _home_find(skill, name)
    if what == "device":
        found = _home(skill, "device.get", {"id": ident})
        return [found["device"]] if found.get("device") else []
    if what == "room":
        return _home(skill, "room.get", {"id": ident}).get("devices") or []
    return []`;

// Turn … on / off: a device, or a room's lights ("the kitchen"); empty is
// the lights in the room the Emkay stands in. A scene's name starts it.
EmkayBlocks.block({
  type: "emkay_home_turn",
  json: (t) => ({
    message0: `${t("label")} %1 %2`,
    args0: [
      { type: "field_dropdown", name: "HOW", options: [[t("on"), "on"], [t("off"), "off"]] },
      { type: "field_home_name", name: "NAME", text: t("default"), names: "places" },
    ],
    previousStatement: null,
    nextStatement: null,
  }),
  python: (block, gen, ctx) => {
    ctx.need("emkay_home", EmkayBlocks.homePython);
    const on = block.getFieldValue("HOW") !== "off" ? "True" : "False";
    const name = ctx.str(String(block.getFieldValue("NAME") || "").trim());
    return `_home_set(self, ${name}, {"on": ${on}}, room_kind="light")\n`;
  },
});
