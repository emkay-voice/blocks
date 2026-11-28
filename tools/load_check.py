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

bad = 0
for d in sorted(Path(sys.argv[1] if len(sys.argv) > 1 else "/tmp/emkay-blocks-check").iterdir()):
    skill_id = (d / "skill_id").read_text().strip()
    pkg = next(p for p in d.iterdir() if p.is_dir() and (p / "__init__.py").exists())
    sys.path.insert(0, str(d))
    mod = importlib.import_module(pkg.name)
    cls = next(v for k, v in vars(mod).items() if k.endswith("Skill") and k != "OVOSSkill" and isinstance(v, type))
    bus = FakeBus()
    said, intents = [], []
    bus.on("speak", lambda m: said.append(m.data["utterance"]))
    bus.on("padatious:register_intent", lambda m: intents.append(m.data["name"]))
    skill = cls(skill_id=skill_id, bus=bus)
    time.sleep(0.2)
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
                time.sleep(0.3)
            ok = bool(said) and not any("{" in s for s in said)
            bad += not ok
            print(f"   {'✓' if ok else '✗'} {lang} {intent}: {said}")
    # the starters and timers (#1, #4): their methods, called now instead of waiting
    for name in sorted(n for n in vars(cls) if re.match(r"_(every_day|every_minutes|on_start|in_minutes)", n)):
        said.clear()
        try:
            getattr(skill, name)()
            time.sleep(0.3)
            print(f"   ✓ {name}: {said or '(nothing now – e.g. not a weekday)'}")
        except Exception as e:
            bad += 1
            print(f"   ✗ {name}: {e!r}")
    skill.shutdown()
    sys.path.remove(str(d))
sys.exit(1 if bad else 0)
