// Start [the workout / the dance / the dance lesson / the music lesson] …
// (emkay-voice/blocks#72): Emkay's teachers as building blocks – the
// exercise coach, the dance teacher, the music teacher – through the bus
// their control-panel pages use. The name is the nearest one ("morning",
// "waltz", "guitar"); empty: one at random – for a music lesson, the next one.
EmkayBlocks.block({
  type: "emkay_teacher_start",
  json: (t) => ({
    message0: `${t("label")} %1 %2`,
    args0: [{ type: "field_dropdown", name: "WHAT", options: [[t("workout"), "workout"], [t("dance"), "dance"],
                                                             [t("dance_lesson"), "dance_lesson"], [t("music_lesson"), "music_lesson"]] },
            { type: "field_input", name: "NAME", text: "" }],
    previousStatement: null,
    nextStatement: null,
  }),
  fn: {
    kind: "do",
    inputs: [{ key: "what", field: "WHAT", type: "text" }, { key: "name", field: "NAME", type: "text" }],
    code: `"""Start a workout (ovos-skill-exercise-coach), a dance or a dance lesson (ovos-skill-dance-teacher),
or a music lesson (ovos-skill-music-teacher) – the nearest name, or one at random (the next lesson)."""
import random
from difflib import SequenceMatcher
from ovos_bus_client.message import Message
bus, listing, start = {"workout": ("ovos.exercise_coach.", "routines", "start"),
                       "dance": ("ovos.dance_teacher.", "dances", "start"),
                       "dance_lesson": ("ovos.dance_teacher.", "dances", "lesson"),
                       "music_lesson": ("ovos.music_teacher.", "lessons", "lesson.start")}[what]
listed = skill.bus.wait_for_response(Message(bus + listing), bus + listing + ".response", timeout=5)
items = (listed.data.get("items") or []) if listed else []
if not items:
    skill.log.warning(f"{bus}{listing}: no answer – is the teacher's skill installed?")
    return
name = str(name or "").strip().lower()
alike = lambda i: max(SequenceMatcher(None, name, str(i.get(k, "")).lower()).ratio() for k in ("name", "id", "course"))
if what == "music_lesson":
    # a course by its name ("guitar"), then its next lesson
    if name:
        course = str(max(items, key=alike)["id"]).split(":")[0]
        items = [i for i in items if str(i["id"]).startswith(course + ":")]
    pick = next((i for i in items if i.get("next")), items[0])
elif name:
    pick = max(items, key=alike)
else:
    pick = random.choice(items)
skill.bus.emit(Message(bus + start, {"id": pick["id"]}))`,
  },
});
