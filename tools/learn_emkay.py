#!/usr/bin/env python3
"""A small Emkay for the Code Teacher's checks in CI (emkay-voice/blocks#76).

Loads one skill made by Emkay Blocks with ovos-workshop, as tools/load_check.py
does, and answers sentences the way Emkay would, one JSON line at a time:

    in   {"say": "giv mig en high five", "lang": "da-DK"}
    out  {"spoken": ["High five! Klask!"], "yours": true, "who": "<skill id>"}

A sentence goes to the intent of the skill whose .intent lines match it (as
Padatious would for these simple lines) – else to a question it answers
(common query), else to its fallbacks – or, while the skill is waiting in
get_response, to that question. {"wait": seconds} lets time pass: the timers
(schedule_event) due by then go off. learn/runner.js does the rest, the same as in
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
from datetime import datetime, timezone
from pathlib import Path

from ovos_bus_client.message import Message
from ovos_utils.fakebus import FakeBus
from ovos_utils.time import now_local, to_local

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


def not_understood(skill, said, lang, spoken):
    """No intent of the skill took it: as in OVOS, a question the skill answers (common query),
    then its fallbacks ("when nobody understood")."""
    if hasattr(skill, "match_common_query"):
        try:
            got = skill.match_common_query(said, lang)
        except Exception:
            got = None
        if got and got[0]:
            spoken.append(str(got[0]))
            return True
    if getattr(skill, "_fallback_handlers", None):
        m = Message("x", {"utterances": [said], "lang": lang}, {"session": {"lang": lang}})
        if skill.can_answer(m) and any(h(m) for _, h in sorted(skill._fallback_handlers, key=lambda x: x[0])):
            sleep(0.2)
            return True
    return False


class Asking:
    """Whether the skill waits for an answer: questions asked (get_response.enable) less those over
    (.disable) – a question that ends late doesn't end the next one."""
    def __init__(self):
        self.n, self.total, self.lock = 0, 0, threading.Lock()

    def set(self):
        with self.lock:
            self.n += 1
            self.total += 1

    def clear(self):
        with self.lock:
            self.n = max(0, self.n - 1)

    def is_set(self):
        return self.n > 0


def main(folder):
    d = Path(folder)
    skill_id = (d / "skill_id").read_text().strip()
    pkg = next(p for p in d.iterdir() if p.is_dir() and (p / "__init__.py").exists())
    sys.path.insert(0, str(d))
    mod = importlib.import_module(pkg.name)
    cls = next(v for k, v in vars(mod).items() if isinstance(v, type) and v.__module__ == mod.__name__ and k.endswith("Skill"))
    bus = FakeBus()
    spoken, done, asking = [], threading.Event(), Asking()
    bus.on("speak", lambda m: spoken.append(m.data["utterance"]))
    completed = threading.Event()   # the handler is over (not just asking)
    bus.on("mycroft.skill.handler.complete", lambda m: (done.set(), completed.set()))
    bus.on("skill.converse.get_response.enable", lambda m: (asking.set(), done.set()))
    bus.on("skill.converse.get_response.disable", lambda m: asking.clear())   # one question less
    listening = threading.Event()
    bus.on(f"{skill_id}.get_response.waiting", lambda m: listening.set())
    # a timer (schedule_event): kept, and run when the lesson lets time pass ({"wait": seconds})
    scheduled = []
    bus.on("mycroft.scheduler.schedule_event", lambda m: scheduled.append(m.data))
    # … and the newer way (ovos.scheduler.schedule: "in" seconds from now)
    bus.on("ovos.scheduler.schedule", lambda m: scheduled.append({
        "event": m.data["event"], "data": m.data.get("data"),
        "time": time.time() + float((m.data.get("in") or {}).get("seconds") or 0)}))
    skill = cls(skill_id=skill_id, bus=bus)
    sleep(0.2)

    intents = {}   # lang -> [(intent file, pattern)]
    for lang_dir in (pkg / "locale").iterdir():
        for f in sorted(lang_dir.glob("*.intent")):
            for line in f.read_text(encoding="utf-8").splitlines():
                if line.strip() and not line.startswith("#"):
                    intents.setdefault(lang_dir.name.lower(), []).append((f.name, line_pattern(line)))

    last_lang = "en-US"
    print(json.dumps({"ready": skill_id}), flush=True)
    for raw in sys.stdin:
        if not raw.strip():
            continue
        q = json.loads(raw)
        spoken.clear()
        done.clear()
        if "python" in q:
            # Python where the skill runs (the lesson's hidden checks, the learner's pytest): its last line's value
            body, _, last = q["python"].rstrip().rpartition("\n")
            g = {"__name__": "__learn__"}
            try:
                exec(body, g)
                value = str(eval(last, g))
            except Exception as e:
                value = f"error {type(e).__name__}: {e}"
            print(json.dumps({"value": value}), flush=True)
            continue
        if "wait" in q:
            # time passes: the timers due by then go off now, as the event scheduler would
            due = time.time() + float(q["wait"])
            for e in [e for e in scheduled if float(e.get("time") or 0) <= due]:
                scheduled.remove(e)
                # with the context it was set in, else the language last spoken (the scheduler's session)
                bus.emit(Message(e["event"], e.get("data") or {}, e.get("context") or {"lang": last_lang}))
            sleep(0.3)
            print(json.dumps({"spoken": list(spoken), "yours": bool(spoken), "who": skill_id if spoken else None}), flush=True)
            continue
        if "at" in q:
            last_lang = q.get("lang") or last_lang
            # the clock at a moment ({"time": "07:00", "date": "24-12"}): what the skill set for then goes
            # off – each day at that time, or once at that date and time – and the skill's now_local() says so
            h, mi = (int(x) for x in q["at"].get("time", "00:00").split(":"))
            date = tuple(int(x) for x in q["at"]["date"].split("-")) if q["at"].get("date") else None
            hits = []
            for e in scheduled:
                when = to_local(datetime.fromtimestamp(float(e.get("time") or 0), timezone.utc))
                if (when.hour, when.minute) == (h, mi) and (e.get("repeat") or date is None or (when.day, when.month) == date):
                    hits.append(e)
            then = now_local().replace(**({"month": date[1], "day": date[0]} if date else {}), hour=h, minute=mi, second=0, microsecond=0)
            mods = [m for n, m in list(sys.modules.items()) if m and (n == pkg.name or n.startswith(pkg.name + "."))]
            old = {m: m.__dict__["now_local"] for m in mods if "now_local" in m.__dict__}
            for m in old:
                m.now_local = lambda tz=None: then
            try:
                for e in hits:
                    if not e.get("repeat"):
                        scheduled.remove(e)
                    bus.emit(Message(e["event"], e.get("data") or {}, e.get("context") or {"lang": last_lang}))
                sleep(0.3)
            finally:
                for m, f in old.items():
                    m.now_local = f
            print(json.dumps({"spoken": list(spoken), "yours": bool(spoken), "who": skill_id if spoken else None}), flush=True)
            continue
        said, lang = q["say"], q.get("lang", "en-US")
        last_lang = lang
        ctx = {"lang": lang}
        if asking.is_set():
            # an answer to the skill's question (get_response)
            # only once the skill really listens (as Emkay's dev bridge waits for it too)
            listening.wait(3)
            listening.clear()
            sleep(0.05)
            asked, _ = asking.total, completed.clear()
            bus.emit(Message(f"{skill_id}.converse.get_response", {"utterances": [said], "lang": lang}, ctx))
            yours = True
            # the handler goes on in its own thread: until it's over, or asks the next question
            t0 = time.time()
            while not completed.is_set() and not (asking.total > asked and spoken) and time.time() - t0 < 5:
                sleep(0.05)
        else:
            hit = None
            for name, pat in intents.get(lang.lower(), []):
                m = pat.match(norm(said))
                if m:
                    hit = (name, {k: v for k, v in m.groupdict().items() if v})
                    break
            yours = bool(hit)
            if not hit:
                yours = not_understood(skill, said, lang, spoken)
            if hit:
                data = {"utterance": said, "lang": lang, **hit[1]}
                # a handler that asks waits for the answer: it runs beside us, as in OVOS
                threading.Thread(target=bus.emit, args=(Message(f"{skill_id}:{hit[0]}", data, ctx),), daemon=True).start()
        if yours:
            done.wait(5)
            sleep(0.1)
            # a question: get_response says it's listening before the question itself is spoken
            t0 = time.time()
            while asking.is_set() and not spoken and time.time() - t0 < 3:
                sleep(0.05)
        print(json.dumps({"spoken": list(spoken), "yours": yours, "who": skill_id if yours else None}), flush=True)
    os._exit(0)   # no shutdown noise as Python ends


if __name__ == "__main__":
    main(sys.argv[1])
