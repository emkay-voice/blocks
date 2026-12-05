#!/usr/bin/env python3
"""Load each skill tools/check.js made with ovos-workshop, as ovos-core would,
and run the intents that need no answer from a person: they must speak.

    python tools/load_check.py /tmp/emkay-blocks-check
"""
import importlib
import json
import re
import sys
import time
from pathlib import Path

from ovos_bus_client.message import Message
from ovos_utils.fakebus import FakeBus

# a skill's waits (wait, a note, a drum) are cut short here: the checks only need what it says
sleep = time.sleep
time.sleep = lambda seconds: sleep(min(float(seconds or 0), 0.01))

bad = 0
for d in sorted(Path(sys.argv[1] if len(sys.argv) > 1 else "/tmp/emkay-blocks-check").iterdir()):
    skill_id = (d / "skill_id").read_text().strip()
    pkg = next(p for p in d.iterdir() if p.is_dir() and (p / "__init__.py").exists())
    sys.path.insert(0, str(d))
    mod = importlib.import_module(pkg.name)
    cls = next(v for k, v in vars(mod).items() if isinstance(v, type) and v.__module__ == mod.__name__ and k.endswith("Skill"))
    bus = FakeBus()
    said, intents = [], []
    bus.on("speak", lambda m: said.append(m.data["utterance"]))
    bus.on("padatious:register_intent", lambda m: intents.append(m.data["name"]))
    # Home Assistant's Assist (Emkay's link / ovos-phal-plugin-ha-link), answered here
    bus.on("ovos.assist.process", lambda m: bus.emit(m.reply("ovos.assist.process.response",
                                                              {"speech": f"HA heard: {m.data['utterance']}"})))
    # the device's sensors (#5), answered here: a full battery, charging
    bus.on("ovos.phal.sensor.get", lambda m: bus.emit(m.response({"sensors": {
        s: {"state": {"battery_percent": 80}.get(s, True), "attributes": {}} for s in (m.data.get("sensor_ids") or [])}})))
    # the camera and the volume, answered here: a tiny picture, the volume at a half
    bus.on("ovos.phal.camera.get", lambda m: bus.emit(m.response({"b64_frame": "/9j/4AAQ"})))
    bus.on("mycroft.volume.get", lambda m: bus.emit(m.response({"percent": 0.5, "muted": False})))
    # the jam band (#3), answered here: one jam
    bus.on("ovos.jamband.jams.list", lambda m: bus.emit(m.response({"jams": [{"id": "skill:blues", "name": "Blues"}]})))
    # the home (ovos-PHAL-plugin-home, #51), answered here: every name is one device, that has every reading
    home_dev = {"id": "demo:thing", "name": "the thing", "kind": "light", "room": "home:hall", "available": True,
                "state": {"on": True, "temperature": 21, "humidity": 50, "co2": 600, "power": 5, "illuminance": 100,
                          "battery": 90, "brightness": 60, "target_temperature": 21, "position": 50}}
    bus.on("ovos.home.find", lambda m: bus.emit(m.response({"ok": True, "candidates": [],
                                                            "match": "demo:scene" if m.data.get("kind") == "scene" else home_dev["id"],
                                                            "type": "scene" if m.data.get("kind") == "scene" else "device"})))
    bus.on("ovos.home.device.get", lambda m: bus.emit(m.response({"ok": True, "device": home_dev})))
    bus.on("ovos.home.room.get", lambda m: bus.emit(m.response({"ok": True, "room": {"id": "home:hall", "name": "the hall"}, "devices": [home_dev]})))
    bus.on("ovos.home.get", lambda m: bus.emit(m.response({"ok": True, "devices": [home_dev], "rooms": [], "scenes": []})))
    bus.on("ovos.home.set", lambda m: bus.emit(m.response({"ok": True, "results": [{"id": home_dev["id"], "ok": True}]})))
    bus.on("ovos.home.scene.activate", lambda m: bus.emit(m.response({"ok": True})))
    vocab = []   # something to read (#11): what it told the reading pipeline when it loaded
    bus.on("ovos.common_reading.vocabulary", lambda m: vocab.append(m.data))
    adventures = []   # an adventure (ovos-skill-adventure): what it hands the adventure skill as it loads
    bus.on("ovos.adventure.register", lambda m: adventures.append(m.data))
    skill = cls(skill_id=skill_id, bus=bus)
    sleep(0.2)
    print(f"{d.name}: {skill_id} – intents {sorted(set(intents))}")
    for lang_dir in sorted((pkg / "locale").iterdir()):
        lang = lang_dir.name
        for intent in sorted(p.name for p in lang_dir.glob("*.intent")):
            # an intent that asks something waits for a person: not run here
            src = (pkg / "__init__.py").read_text()
            handler = src.split(f'@intent_handler("{intent}")')[1].split("@intent_handler")[0]
            if "get_response" in handler or "ask_yesno" in handler or "ask_selection" in handler:
                print(f"   {lang} {intent}: asks – not run")
                continue
            # twice: the skill's variables are there between sentences (emkay-voice/blocks#10)
            said.clear()
            for _ in range(2):
                bus.emit(Message(f"{skill_id}:{intent}", {"utterance": "test", "lang": lang}, {"lang": lang}))
                sleep(0.3)
            ok = bool(said) and not any("{" in s for s in said)
            bad += not ok
            print(f"   {'✓' if ok else '✗'} {lang} {intent}: {said}")
    # the starters and timers (#1, #4): their methods, called now instead of waiting
    # a starter that waits for a message (on the bus, from Home Assistant): the message, sent now
    src = (pkg / "__init__.py").read_text()
    for kind, method in re.findall(r'self\.add_event\("((?:emkay\.ha|[\w.:-]+))", self\.(_(?:on_message|when_ha|when_sensor|when_emkay|when_home)\w*)\)', src):
        said.clear()
        sensor = re.search(r'def %s\(self, message=None\):\n(?:.*\n)*?.*sensor_id"\) != "(\w+)"' % method, src)
        data = {"name": "test", "state": True, "sensor_id": sensor.group(1) if sensor else None}
        # the home's starters: the event they wait for, or a reading far past their line
        event = re.search(r'def %s\(self, message=None\):\n(?:.*\n)*?.*_home_event_is\(self, message, "([\w.:]+)"' % method, src)
        crossed = re.search(r'def %s\(self, message=None\):\n(?:.*\n)*?.*_home_crossed\(self, message, "[^"]*", "(\w+)", "[^"]*", (True|False), ' % method, src)
        if event:
            etype, _, action = event.group(1).partition(":")
            data = {"type": etype, "device": "demo:thing", "room": "home:hall", "data": {"action": action or "press", "battery": 9}}
        elif crossed:
            data = {"devices": [{"id": "demo:thing", "state": {crossed.group(1): 1e9 if crossed.group(2) == "True" else -1e9}}]}
        bus.emit(Message(kind, data))
        sleep(0.3)
        ok = bool(said)
        bad += not ok
        print(f"   {'✓' if ok else '✗'} {kind}: {said}")
    # an adventure: handed over as it loads, and in every language of the skill its first room is there to see
    if "ovos.adventure.register" in src:
        ok = len(adventures) == 1
        try:
            from ovos_skill_adventure.engine import Adventure, Engine
            a = adventures[0]
            for lang_dir in sorted((pkg / "locale").iterdir()):
                adv = Adventure(a["id"], a["adventure"], a["texts"][lang_dir.name], a.get("pictures"))
                seen = Engine(adv, adv.new_game(), {"verbs": {}, "say": {}}).describe()
                ok = ok and bool(seen) and "{" not in seen
                print(f"   {'✓' if seen else '✗'} {lang_dir.name} adventure: {seen[:60]}…")
        except ImportError:
            print("   (ovos-skill-adventure isn't installed: the adventure is only checked as handed over)")
        except Exception as e:
            ok = False
            print(f"   ✗ adventure: {e!r}")
        bad += not ok
        print(f"   {'✓' if ok else '✗'} adventure handed over: {[x['id'] for x in adventures]}")
    # a conversation (#42): converse() takes what is said next when the block says it was ours
    if "def converse(self, message=None)" in src:
        said.clear()
        took = [skill.converse(Message("x", {"utterance": u, "utterances": [u], "lang": "en-US"})) for u in ("and tomorrow", "zzz")]
        sleep(0.3)
        ok = took == [True, False] and bool(said) and skill.can_converse(Message("x", {"utterances": ["zzz"], "lang": "en-US"}))
        bad += not ok
        print(f"   {'✓' if ok else '✗'} in a conversation, took: {took} {said}")
    # a setting changed in the control panel (#38): what OVOS calls then
    if "self.settings_change_callback = self." in src:
        said.clear()
        skill.settings_change_callback()
        sleep(0.3)
        ok = bool(said)
        bad += not ok
        print(f"   {'✓' if ok else '✗'} a setting was changed: {said}")
    for name in sorted(n for n in vars(cls) if re.match(r"_(every_day|every_minutes|on_start|in_minutes|on_date)", n)):
        said.clear()
        try:
            getattr(skill, name)()
            sleep(0.3)
            print(f"   ✓ {name}: {said or '(nothing now – e.g. not a weekday)'}")
        except Exception as e:
            bad += 1
            print(f"   ✗ {name}: {e!r}")
    # when someone says stop (#23): the skill takes the stop, and stops
    if re.search(r"def can_stop\(self", src):
        said.clear()
        try:
            took = skill.can_stop(Message("mycroft.stop"))
            skill.stop()
            sleep(0.3)
            ok = took is True and bool(said)
            print(f"   {'✓' if ok else '✗'} stop: takes it={took} {said}")
        except Exception as e:
            ok = False
            print(f"   ✗ stop: {e!r}")
        bad += not ok
    # a skill that answers questions (#1): its first question in each language finds its answer
    if hasattr(skill, "match_common_query"):
        for lang_dir in sorted((pkg / "locale").iterdir()):
            for q in sorted(lang_dir.glob("asked_*.list")):
                question = q.read_text(encoding="utf-8").splitlines()[0]
                got = skill.match_common_query(question, lang_dir.name)
                ok = bool(got and got[0] and "{" not in got[0])
                bad += not ok
                print(f"   {'✓' if ok else '✗'} {lang_dir.name} asked “{question}”: {got}")
        # answers it works out itself (#29): "what is … backwards" is answered from what was asked
        if re.search(r"_answers_\d|for answer in \(lambda", src):
            got = skill.match_common_query("what is hello backwards", "en-US")
            ok = bool(got and got[0] == "olleh")
            bad += not ok
            print(f"   {'✓' if ok else '✗'} asked something: {got}")
    # found by the skill itself (#36): what it plays for "play anything", what the media player shows, and its fallback
    if re.search(r"def search_blocks_1\(", src):
        from ovos_utils.ocp import MediaType
        found = skill.search_blocks_1("anything", MediaType.GENERIC)
        shown = skill.featured_blocks()
        ok = bool(found) and found[0].title == "Found FM" and bool(shown)
        bad += not ok
        print(f"   {'✓' if ok else '✗'} play: {[m.title for m in found]} shown {[m.title for m in shown]}")
    if re.search(r"def handle_not_understood_try_1\(", src):
        took = [skill.handle_not_understood_try_1(Message("x", {"utterance": u, "utterances": [u], "lang": "en-US"})) for u in ("zzz", "hello")]
        ok = took == [True, False] and skill.can_answer(Message("x", {"utterances": ["qqq"], "lang": "en-US"}))
        bad += not ok
        print(f"   {'✓' if ok else '✗'} nobody understood, tried: {took}")
    # a fallback (#1): a sentence with one of its words is taken and spoken to; one without isn't
    sleep(0.3)
    if getattr(skill, "_fallback_handlers", None):
        for lang_dir in sorted((pkg / "locale").iterdir()):
            lang = lang_dir.name
            for voc in sorted(lang_dir.glob("nobody_understood_*.voc")):
                word = voc.read_text(encoding="utf-8").splitlines()[0]
                for utterance, want in ((f"um the {word} thing", True), ("zzz qqq", False)):
                    said.clear()
                    m = Message("x", {"utterances": [utterance], "lang": lang}, {"session": {"lang": lang}})
                    took = skill.can_answer(m) and any(h(m) for _, h in sorted(skill._fallback_handlers, key=lambda x: x[0]))
                    sleep(0.2)
                    ok = bool(took) == want and (bool(said) == want)
                    bad += not ok
                    print(f"   {'✓' if ok else '✗'} {lang} not understood “{utterance}”: {'taken' if took else 'not ours'} {said}")
    # something to play (#3): "play <its name>" finds it
    for search in getattr(skill, "_search_handlers", []):
        if getattr(search, "__name__", "").startswith("search_blocks"):
            continue   # what the skill finds itself (#36) is checked above
        mod_stations = getattr(mod, "STATIONS", [])
        for name, *_ in mod_stations:
            got = search(name.lower())
            ok = bool(got) and got[0].title == name
            bad += not ok
            print(f"   {'✓' if ok else '✗'} play “{name.lower()}”: {[(e.title, e.match_confidence) for e in got][:2]}")
    # settings (#6): settingsmeta.json is the OVOS standard, and each setting has its value from the start
    meta = pkg / "settingsmeta.json"
    if meta.exists():
        for field in json.loads(meta.read_text())["skillMetadata"]["sections"][0]["fields"]:
            ok = field["name"] in skill.settings
            bad += not ok
            print(f"   {'✓' if ok else '✗'} setting {field['name']} ({field['type']}): {skill.settings.get(field['name'])!r}")
    # something to read (#11): "tell me a story" and "read <title>" find a text, and its paragraphs come
    if hasattr(skill, "_read_search"):
        got = []
        bus.on("ovos.common_reading.search.response", lambda m: got.append(m.data))
        bus.on("ovos.common_reading.fetch_content.response", lambda m: got.append(m.data))
        langs = {v["lang"] for v in vocab}
        for lang_dir in sorted((pkg / "locale").iterdir()):
            lang = lang_dir.name
            texts = sorted(lang_dir.glob("read_*.txt"))
            ok = lang.split("-")[0].lower() in langs
            bad += not ok
            print(f"   {'✓' if ok else '✗'} {lang} vocabulary told to the reading pipeline")
            for phrase in [None] + [t.read_text(encoding="utf-8").splitlines()[0].lower() for t in texts]:
                got.clear()
                bus.emit(Message("ovos.common_reading.search", {"phrase": phrase, "lang": lang.lower(),
                                                                 "content_type": None, "collection_hint": None}))
                sleep(0.1)
                answer = got[0] if got else {}
                got.clear()
                bus.emit(Message(f"ovos.common_reading.fetch_content.{skill_id}",
                                 {"content_id": answer.get("content_id"), "lang": lang.lower()}))
                sleep(0.1)
                paragraphs = (got[0] if got else {}).get("paragraphs") or []
                ok = bool(answer) and bool(paragraphs) and (phrase is None or answer["title"].lower() == phrase)
                bad += not ok
                print(f"   {'✓' if ok else '✗'} {lang} read “{phrase or 'anything'}”: {answer.get('title')} ({answer.get('confidence')}), {len(paragraphs)} paragraphs")
    said.clear()
    skill.shutdown()
    # when the skill closes (#23): its blocks happen as it closes
    if re.search(r'def shutdown\(self[^)]*\):\n\s+"""The skill closes', src):
        sleep(0.3)
        bad += not said
        print(f"   {'✓' if said else '✗'} closes: {said}")
    sys.path.remove(str(d))
sys.exit(1 if bad else 0)
