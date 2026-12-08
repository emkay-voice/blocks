// Describe it freely (emkay-voice/blocks#12, step 3): a small language model
// turns what you tell Emkay into a plan (plan.js) – never into Python. It can
// only answer with a plan that fits the schema below (constrained decoding:
// llama.cpp's JSON schema grammar), so it can't invent blocks, and the plan
// becomes ordinary blocks that the teacher then shows and explains.
//
// Where it thinks – like Emkay's "Where should Emkay think?":
//   off      (the default) – the guided conversation only
//   browser  a small model in this browser (wllama, vendor/wllama/), downloaded
//            from Hugging Face the first time (about 1 GB) and kept by the browser
//   home     an OpenAI-style server you run yourself – Emkay Home's
//            llama-server or Ollama: <address>/v1/chat/completions
// Never silently on anyone else's server.
window.EmkayModel = (() => {
  "use strict";

  const KEY = "emkay-blocks-model";
  /** Qwen2.5 1.5B Instruct (Apache-2.0), Q4_K_M – small, multilingual, good at JSON */
  const MODEL = {
    url: "https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/resolve/main/qwen2.5-1.5b-instruct-q4_k_m.gguf",
    size: 1117320736,
  };

  function settings() {
    try { return { where: "off", home: "", ...JSON.parse(localStorage.getItem(KEY) || "{}") }; }
    catch { return { where: "off", home: "" }; }
  }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} }
  const on = () => settings().where !== "off";

  // ----------------------------------------------------------- the schema
  const text = { type: "string", minLength: 1, maxLength: 160 };
  const texts = (max) => ({ type: "array", items: text, minItems: 1, maxItems: max });
  const one = (props, required = Object.keys(props)) => ({ type: "object", properties: props, required, additionalProperties: false });
  /** What happens in the home (the when-in-the-home block's choices), and what each is in words for the model. */
  const EVENTS = {
    "contact.opened": "a door or window opens", "contact.closed": "a door or window closes",
    "motion.detected": "someone moves", "button.pressed:press": "a button is pressed",
    "button.pressed:double": "a button is pressed twice", "button.pressed:long": "a button is held",
    "leak.detected": "water is found", "smoke.detected": "smoke is found",
    "battery.low": "a battery is low", "device.unavailable": "a device stops answering",
  };
  /** The home's names: {places: rooms and devices, scenes} – what the house Emkay is connected to has. */
  // what can be turned on and off, and what tells that something happened (ui.house.kind.*)
  const TURNS = new Set(["light", "outlet", "switch", "fan", "air_purifier", "other"]);
  const TELLS = new Set(["sensor", "button", "other"]);
  function homeOf(h) {
    const rooms = (h?.rooms || []).map(String), devices = (h?.devices || []).filter((d) => d?.name);
    const names = (kinds) => [...new Set([...rooms, ...devices.filter((d) => !d.kind || kinds.has(d.kind)).map((d) => String(d.name))])];
    const places = names(TURNS), tells = names(TELLS);
    if (!places.length || !tells.length) return null;
    return { rooms, devices, places, tells, scenes: [...new Set((h?.scenes || []).map(String))] };
  }
  /**
   * The home's names that are in a description – "hoveddøren" is Hoveddør,
   * "køkkenlyset" Køkkenlys, "the living room" Living room: a word that
   * starts with the name (Danish and the like put "the" at the end, and words
   * are put together). When some are, a name can only be one of those: a
   * small model can't tell "gangen" is Gang, but it can pick from two.
   */
  function mentioned(description, home) {
    if (!home) return null;
    const norm = (x) => ` ${String(x).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `;
    const said = norm(description);
    const said_ = (n) => { const w = norm(n).trim(); return w.length >= 3 && said.includes(` ${w}`); };
    const only = (list) => { const got = list.filter(said_); return got.length ? got : list; };
    const all = [...new Set([...home.places, ...home.tells, ...home.scenes])].filter(said_);
    // a scene named and nothing to turn on or off: it's the scene that is started
    const turns = home.places.some(said_) || !home.scenes.some(said_);
    return { ...home, places: only(home.places), tells: only(home.tells), scenes: only(home.scenes), named: all, turns };
  }

  /**
   * What a plan may hold – the same as plan.js makes blocks of. With the
   * house's names, the home's own blocks too – and a name can only be one
   * of the house's, so the model can't make one up.
   */
  function schema(home) {
    const steps = [
      one({ say: text }),
      one({ say_one_of: texts(4) }),
      one({ ask: text, into: { type: "string", pattern: "^[a-z][a-z0-9_]{0,15}$" } }),
      one({ show: text }),
      one({ wait: { type: "integer", minimum: 1, maximum: 60 } }),
    ];
    if (home) {
      if (home.turns !== false) steps.push(one({ turn: { enum: ["on", "off"] }, name: { enum: home.places } }));
      if (home.scenes.length) steps.push(one({ scene: { enum: home.scenes } }));
    } else {
      steps.push(one({ house: text }));
    }
    const doing = { type: "array", minItems: 1, maxItems: 6, items: { anyOf: steps } };
    const whens = [one({ said: texts(5), do: doing }), one({ asked: texts(5), answer: text })];
    if (home) whens.push(one({ home: { enum: Object.keys(EVENTS) }, name: { enum: home.tells }, do: doing }));
    return one({
      title: { type: "string", minLength: 1, maxLength: 50 },
      when: { type: "array", minItems: 1, maxItems: 3, items: { anyOf: whens } },
    });
  }
  const SCHEMA = schema(null);

  // The plan is written in English – what a small model is best at – whatever
  // language the description is in; Emkay's own translation, on the device,
  // makes the skill's language from it (describe() below), as "Translate
  // from English" does. The home's names stay as the house has them.
  function messages(description, home = null) {
    const steps = home
      ? `{"turn": "on" or "off", "name": a room or device of the home}, ${home.scenes.length ? '{"scene": a scene of the home}, ' : ""}`
      : '{"house": "a command for Home Assistant, like turn off the lights in the living room"}, ';
    let homeText = "";
    if (home) {
      const devices = home.devices.map((d) => `${d.name} (${[d.kind, d.room].filter(Boolean).join(", ")})`);
      homeText = `
The home Emkay is in has these names – use them exactly as written, never translated:
- rooms: ${home.rooms.join("; ") || "none"}
- devices: ${devices.join("; ")}
${home.scenes.length ? `- scenes: ${home.scenes.join("; ")}\n` : ""}Something that happens in the home starts a skill too:
- {"home": what happens, "name": the device or room, "do": [steps]} – what happens is one of: ${Object.entries(EVENTS).map(([k, v]) => `"${k}" (${v})`).join(", ")}
Use "home" when something happening in the home starts it (a door opens, someone moves, a button is pressed); use "said" when someone saying something starts it.`;
    }
    const system = `You turn a description of a voice assistant skill into a plan, as JSON. The description may be in any language; the plan is always in English.
The assistant is called Emkay. A plan has a title and one or more "when" parts:
- {"said": [sentences someone says to start it], "do": [steps]}
- {"asked": [questions someone asks], "answer": "Emkay's answer"} – for a question with one answer, like a quiz or a fact
Steps: {"say": "…"}, {"say_one_of": ["…", "…"]} (one picked at random), {"ask": "a question", "into": "variable"} (the answer goes into the variable; write {variable} in a later "say" to say it), ${steps}{"show": "text on the screen"}, {"wait": seconds}.${homeText}
Rules:
- "said" and "asked": 2–4 short, natural ways of saying it, lowercase, without punctuation.
- When the skill asks something, use the answer later with {variable}.
- Use ${home ? '"turn" and "scene"' : '"house"'} only when the description is about lights or other things in the home.${home ? `
- Every light the description turns on or off is a "turn" step: the light in a room is turned on by the room's name. Sensors and buttons can't be turned on.
- When the description names one of the home's scenes, start it with "scene".` : ""}
- What Emkay is to say is a "say" step. Use "show" only when the description asks to show something on the screen.
- Everything Emkay says is in English. Use only what the description asks for. Keep it small and friendly.`;
    // the examples use the home's own names when there are some, so the small model sees them in use
    const room = home ? (home.rooms[0] || home.places[0]) : null;
    const door = home ? (home.devices.find((d) => /door|contact|dør|tür|puerta|porta/i.test(`${d.kind} ${d.name}`) && home.tells.includes(String(d.name))) || { name: home.tells[0] }).name : null;
    // with scenes, the good-night example starts one (the door example below turns a light off)
    const scene = home?.scenes?.[0];
    const off = scene ? { scene } : home ? { turn: "off", name: room } : { house: "turn off the lights in the living room" };
    const ex1 = { title: "Good night", when: [{ said: ["good night", "we are going to bed", "time for bed"],
      do: [off, { say_one_of: ["Sleep well!", "Sweet dreams!"] }] }] };
    const ex2 = { title: "Nice to meet you", when: [{ said: ["hello emkay", "hi emkay"],
      do: [{ ask: "Hello! What's your name?", into: "name" }, { say: "Nice to meet you, {name}!" }] }] };
    const ex3 = { title: "Best pizza", when: [{ asked: ["what is the best pizza", "which pizza is best"],
      answer: "Margherita, of course!" }] };
    const msgs = [
      { role: "system", content: system },
      { role: "user", content: scene ? `Når vi siger godnat, skal den starte scenen ${scene} og ønske os søde drømme.\n(The home's names in this: ${scene})`
        : `Når vi siger godnat, skal den slukke lyset i ${home ? room : "stuen"} og ønske os søde drømme.` },
      { role: "assistant", content: JSON.stringify(ex1) },
      { role: "user", content: "It should greet me, ask my name and say it's nice to meet me." },
      { role: "assistant", content: JSON.stringify(ex2) },
      { role: "user", content: "Si alguien pregunta cuál es la mejor pizza, debe responder que la margarita." },
      { role: "assistant", content: JSON.stringify(ex3) },
    ];
    if (home) {
      msgs.push({ role: "user", content: `Når ${door} lukkes, skal den slukke lyset i ${room} og sige farvel.\n(The home's names in this: ${door}, ${room})` },
        { role: "assistant", content: JSON.stringify({ title: "Goodbye", when: [{ home: "contact.closed", name: door,
          do: [{ turn: "off", name: room }, { say: "Goodbye, see you later!" }] }] }) });
    }
    msgs.push({ role: "user", content: home?.named?.length
      ? `${description}\n(The home's names in this: ${home.named.join(", ")})` : description });
    return msgs;
  }

  // ------------------------------------------------------- where it thinks
  let wllama = null, loading = null;
  /** The model in this browser, downloaded (and kept) the first time; progress(0..1). */
  async function browser(progress) {
    if (wllama) return wllama;
    loading ||= (async () => {
      const { Wllama } = await import(new URL(vurl("vendor/wllama/index.js"), location.href).href);
      const w = new Wllama({ default: new URL("vendor/wllama/wasm/wllama.wasm", location.href).href }, { suppressNativeLog: true });
      const gpu = w.isSupportWebGPU?.() ?? false;
      await w.loadModelFromUrl(MODEL.url, {
        n_ctx: 4096, n_gpu_layers: gpu ? 99 : 0,
        progressCallback: ({ loaded, total }) => progress?.(total ? loaded / total : 0),
      });
      wllama = w;
      return w;
    })();
    try { return await loading; } finally { loading = null; }
  }

  async function complete(msgs, plan, progress) {
    const s = settings();
    const body = { messages: msgs, temperature: 0.2, max_tokens: 700,
      response_format: { type: "json_schema", json_schema: { name: "plan", schema: plan, strict: true } } };
    if (s.where === "home") {
      const base = String(s.home || "").replace(/\/+$/, "").replace(/\/v1$/, "");
      const r = await fetch(`${base}/v1/chat/completions`, { method: "POST",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify({ model: s.model || "default", ...body }) });
      if (!r.ok) throw new Error(`${r.status} ${r.statusText}`);
      return (await r.json()).choices?.[0]?.message?.content || "";
    }
    const w = await browser(progress);
    const out = await w.createChatCompletion(body);
    return out.choices?.[0]?.message?.content || "";
  }

  /**
   * What the model would write next after `text`, and how likely each is:
   * its own k best guesses for the next token ([{token, p}], p from 0 to 1,
   * most likely first) – for AI Teacher's "a language model guesses the
   * next word". Free text, no schema, nothing sampled: the model is asked
   * for one token and the probabilities it gave its best candidates. Works
   * where it thinks (browser or home, both llama.cpp's server API); null when
   * it is off or gave no probabilities (a server that can't, like some Ollama).
   */
  async function nextWords(text, k = 5, progress) {
    const s = settings();
    if (s.where === "off" || !text) return null;
    const body = { prompt: String(text), max_tokens: 1, temperature: 0, logprobs: k, n_probs: k };
    let out;
    if (s.where === "home") {
      const base = String(s.home || "").replace(/\/+$/, "").replace(/\/v1$/, "");
      const r = await fetch(`${base}/v1/completions`, { method: "POST",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify({ model: s.model || "default", ...body }) });
      if (!r.ok) throw new Error(`${r.status} ${r.statusText}`);
      out = await r.json();
    } else {
      out = await (await browser(progress)).createCompletion(body);
    }
    return guesses(out, k);
  }

  /** The top tokens and their probabilities, from any of llama.cpp's answers (and OpenAI's). */
  function guesses(out, k) {
    const c = out?.choices?.[0] || out || {};
    let top = c.logprobs?.content?.[0]?.top_logprobs                      // OpenAI chat style
      || (c.logprobs?.top_logprobs?.[0] && Object.entries(c.logprobs.top_logprobs[0])
        .map(([token, logprob]) => ({ token, logprob })))                  // OpenAI completions style
      || out?.completion_probabilities?.[0]?.top_logprobs                 // llama.cpp's own
      || out?.completion_probabilities?.[0]?.probs;                       // llama.cpp, older
    if (!Array.isArray(top) || !top.length) return null;
    top = top.map((t) => ({
      token: t.token ?? t.tok_str ?? "",
      p: t.prob ?? (t.logprob != null ? Math.exp(t.logprob) : 0),
    }));
    return top.sort((a, b) => b.p - a.p).slice(0, k);
  }

  /**
   * A description -> a plan for plan.js (or null if nothing usable came): in
   * English, and – when Emkay can translate on the device – in `lang` too,
   * each text as {"en-US": …, lang: …}.
   */
  async function describe(description, lang, progress) {
    // the names of the house Emkay is connected to, when it is (app.js fetchHouse)
    const home = mentioned(description, homeOf(window.EmkayBlocks?.homeNames?.()));
    const raw = await complete(messages(description, home), schema(home), progress);
    let plan;
    try { plan = JSON.parse(raw); } catch { return null; }
    if (!plan || !Array.isArray(plan.when) || !plan.when.length) return null;
    // a {variable} nothing was asked into is just left out ("Good morning, {name}!" -> "Good morning!")
    for (const w of plan.when) {
      const asked = new Set((w.do || []).filter((d) => d.ask != null).map((d) => d.into));
      const clean = (x) => x.replace(/,?\s*\{\s*([^{}\s]+)\s*\}/g, (all, v) => (asked.has(v) ? all : "")).replace(/\s+([!?.,])/g, "$1").trim() || x;
      for (const d of w.do || []) for (const k of ["say", "show"]) if (typeof d[k] === "string") d[k] = clean(d[k]);
    }
    // an Emkay that isn't up can't translate: the skill is in English then (Translate can do it later)
    if (/^en/i.test(lang) || !EmkayBridge.ready) return { ...plan, lang: "en-US" };
    try {
      return await Promise.race([translated(structuredClone(plan), lang),
        new Promise((_, no) => setTimeout(() => no(new Error("translation took too long")), 90000))]);
    } catch { return { ...plan, lang: "en-US" }; }
  }

  /** Every text of an English plan into `lang` too, by Emkay's translation on this device (its translate op). */
  async function translated(plan, lang) {
    const files = {}, put = [];
    let n = 0;
    // the texts: what is said or heard (.intent keeps {words} as they are) and what Emkay says (.dialog)
    const walk = (o, key, heard) => {
      if (typeof o[key] !== "string") return;
      const name = `t${n++}.${heard ? "intent" : "dialog"}`;
      files[name] = o[key] + "\n";
      put.push([o, key, name]);
    };
    walk(plan, "title", false);
    for (const w of plan.when) {
      (w.said || w.asked || []).forEach((_, i, a) => walk(a, i, true));
      if ("answer" in w) walk(w, "answer", false);
      for (const step of w.do || []) {
        for (const k of ["say", "ask", "house", "show"]) if (k in step) walk(step, k, k === "house");
        (step.say_one_of || []).forEach((_, i, a) => walk(a, i, false));
      }
    }
    const r = await EmkayBridge.translate(lang, files);
    if (!r || !r.ok) throw new Error((r && r.error) || "no translation");
    for (const [o, key, name] of put) {
      const to = String(r.files?.[name] || "").split("\n")[0].trim();
      o[key] = to ? { "en-US": o[key], [lang]: to } : { "en-US": o[key] };
    }
    return { ...plan, lang };
  }

  return { settings, save, on, describe, nextWords, guesses, browser, SCHEMA, schema, homeOf, mentioned, EVENTS, MODEL, messages,
           get ready() { return !!wllama; } };
})();
