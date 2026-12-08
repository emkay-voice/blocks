#!/usr/bin/env python3
"""A small Emkay for the Code Teacher's checks in CI (emkay-voice/blocks#76).

Loads one skill made by Emkay Blocks with ovos-workshop, as tools/load_check.py
does, and answers sentences the way Emkay would, one JSON line at a time:

    in   {"say": "giv mig en high five", "lang": "da-DK"}
    out  {"spoken": ["High five! Klask!"], "yours": true, "who": "<skill id>"}

A sentence goes to the intent of the skill whose .intent lines match it (as
Padatious would for these simple lines), or – while the skill is waiting in
get_response – to that question. learn/runner.js does the rest, the same as in
the page, so a lesson's tests are run here exactly as Emkay runs them.

    python tools/learn_emkay.py <a skill folder from tools/learn_check.js>
"""
import importlib
import os
import json
import re
import sys
import threading
import time
from pathlib import Path

from ovos_bus_client.message import Message
from ovos_utils.fakebus import FakeBus

sleep = time.sleep
time.sleep = lambda seconds: sleep(min(float(seconds or 0), 0.01))   # a skill's waits, cut short


def norm(s):
    return re.sub(r"\s+", " ", re.sub(r"[^\w\s{}]", " ", s.lower())).strip()


def line_pattern(line):
    """An .intent line as a regular expression: (a|b), [maybe] and {name}."""
    out = ""
    line = norm(line.replace("(", " ( ").replace(")", " ) ").replace("[", " [ ").replace("]", " ] ").replace("|", " | "))
    for tok in line.split(" "):
        if tok == "(":
            out += "(?:"
        elif tok == ")":
            out += ")"
        elif tok == "[":
            out += "(?:"
        elif tok == "]":
            out += ")?"
        elif tok == "|":
            out += "|"
        elif tok.startswith("{") and tok.endswith("}"):
            out += rf"(?P<{tok[1:-1]}>.+?) ?"
        else:
            out += re.escape(tok) + " ?"
    return re.compile(rf"^{out.strip()}$")


def main(folder):
    d = Path(folder)
    skill_id = (d / "skill_id").read_text().strip()
    pkg = next(p for p in d.iterdir() if p.is_dir() and (p / "__init__.py").exists())
    sys.path.insert(0, str(d))
    mod = importlib.import_module(pkg.name)
    cls = next(v for k, v in vars(mod).items() if isinstance(v, type) and v.__module__ == mod.__name__ and k.endswith("Skill"))
    bus = FakeBus()
    spoken, done, asking = [], threading.Event(), threading.Event()
    bus.on("speak", lambda m: spoken.append(m.data["utterance"]))
    bus.on("mycroft.skill.handler.complete", lambda m: done.set())
    bus.on("skill.converse.get_response.enable", lambda m: (asking.set(), done.set()))
    bus.on("skill.converse.get_response.disable", lambda m: asking.clear())
    skill = cls(skill_id=skill_id, bus=bus)
    sleep(0.2)

    intents = {}   # lang -> [(intent file, pattern)]
    for lang_dir in (pkg / "locale").iterdir():
        for f in sorted(lang_dir.glob("*.intent")):
            for line in f.read_text(encoding="utf-8").splitlines():
                if line.strip() and not line.startswith("#"):
                    intents.setdefault(lang_dir.name.lower(), []).append((f.name, line_pattern(line)))

    print(json.dumps({"ready": skill_id}), flush=True)
    for raw in sys.stdin:
        if not raw.strip():
            continue
        q = json.loads(raw)
        said, lang = q["say"], q.get("lang", "en-US")
        spoken.clear()
        done.clear()
        ctx = {"lang": lang}
        if asking.is_set():
            # an answer to the skill's question (get_response)
            asking.clear()
            bus.emit(Message(f"{skill_id}.converse.get_response", {"utterances": [said], "lang": lang}, ctx))
            yours = True
        else:
            hit = None
            for name, pat in intents.get(lang.lower(), []):
                m = pat.match(norm(said))
                if m:
                    hit = (name, {k: v for k, v in m.groupdict().items() if v})
                    break
            yours = bool(hit)
            if hit:
                data = {"utterance": said, "lang": lang, **hit[1]}
                # a handler that asks waits for the answer: it runs beside us, as in OVOS
                threading.Thread(target=bus.emit, args=(Message(f"{skill_id}:{hit[0]}", data, ctx),), daemon=True).start()
        if yours:
            done.wait(5)
            sleep(0.1)
        print(json.dumps({"spoken": list(spoken), "yours": yours, "who": skill_id if yours else None}), flush=True)
    os._exit(0)   # no shutdown noise as Python ends


if __name__ == "__main__":
    main(sys.argv[1])
