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
  /** What a plan may hold – the same as plan.js makes blocks of. */
  const SCHEMA = one({
    title: { type: "string", minLength: 1, maxLength: 50 },
    when: { type: "array", minItems: 1, maxItems: 3, items: { anyOf: [
      one({ said: texts(5), do: { type: "array", minItems: 1, maxItems: 6, items: { anyOf: [
        one({ say: text }),
        one({ say_one_of: texts(4) }),
        one({ ask: text, into: { type: "string", pattern: "^[a-z][a-z0-9_]{0,15}$" } }),
        one({ house: text }),
        one({ show: text }),
        one({ wait: { type: "integer", minimum: 1, maximum: 60 } }),
      ] } } }),
      one({ asked: texts(5), answer: text }),
    ] } },
  });

  // The plan is written in English – what a small model is best at – whatever
  // language the description is in; Emkay's own translation, on the device,
  // makes the skill's language from it (describe() below), as "Translate
  // from English" does.
  function messages(description) {
    const system = `You turn a description of a voice assistant skill into a plan, as JSON. The description may be in any language; the plan is always in English.
The assistant is called Emkay. A plan has a title and one or more "when" parts:
- {"said": [sentences someone says to start it], "do": [steps]}
- {"asked": [questions someone asks], "answer": "Emkay's answer"} – for a question with one answer, like a quiz or a fact
Steps: {"say": "…"}, {"say_one_of": ["…", "…"]} (one picked at random), {"ask": "a question", "into": "variable"} (the answer goes into the variable; write {variable} in a later "say" to say it), {"house": "a command for Home Assistant, like turn off the lights in the living room"}, {"show": "text on the screen"}, {"wait": seconds}.
Rules:
- "said" and "asked": 2–4 short, natural ways of saying it, lowercase, without punctuation.
- When the skill asks something, use the answer later with {variable}.
- Use "house" only when the description is about lights or other things in the home.
- Use only what the description asks for. Keep it small and friendly.`;
    const ex1 = { title: "Good night", when: [{ said: ["good night", "we are going to bed", "time for bed"],
      do: [{ house: "turn off the lights in the living room" }, { say_one_of: ["Sleep well!", "Sweet dreams!"] }] }] };
    const ex2 = { title: "Nice to meet you", when: [{ said: ["hello emkay", "hi emkay"],
      do: [{ ask: "Hello! What's your name?", into: "name" }, { say: "Nice to meet you, {name}!" }] }] };
    const ex3 = { title: "Best pizza", when: [{ asked: ["what is the best pizza", "which pizza is best"],
      answer: "Margherita, of course!" }] };
    return [
      { role: "system", content: system },
      { role: "user", content: "Når vi siger godnat, skal den slukke lyset i stuen og ønske os søde drømme." },
      { role: "assistant", content: JSON.stringify(ex1) },
      { role: "user", content: "It should greet me, ask my name and say it's nice to meet me." },
      { role: "assistant", content: JSON.stringify(ex2) },
      { role: "user", content: "Si alguien pregunta cuál es la mejor pizza, debe responder que la margarita." },
      { role: "assistant", content: JSON.stringify(ex3) },
      { role: "user", content: description },
    ];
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
        n_ctx: 2048, n_gpu_layers: gpu ? 99 : 0,
        progressCallback: ({ loaded, total }) => progress?.(total ? loaded / total : 0),
      });
      wllama = w;
      return w;
    })();
    try { return await loading; } finally { loading = null; }
  }

  async function complete(msgs, progress) {
    const s = settings();
    const body = { messages: msgs, temperature: 0.2, max_tokens: 700,
      response_format: { type: "json_schema", json_schema: { name: "plan", schema: SCHEMA, strict: true } } };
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
   * A description -> a plan for plan.js (or null if nothing usable came): in
   * English, and – when Emkay can translate on the device – in `lang` too,
   * each text as {"en-US": …, lang: …}.
   */
  async function describe(description, lang, progress) {
    const raw = await complete(messages(description), progress);
    let plan;
    try { plan = JSON.parse(raw); } catch { return null; }
    if (!plan || !Array.isArray(plan.when) || !plan.when.length) return null;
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

  return { settings, save, on, describe, browser, SCHEMA, MODEL, messages,
           get ready() { return !!wllama; } };
})();
