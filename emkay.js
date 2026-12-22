// Emkay next to the blocks: app.emkay.ai with ?dev in a frame, driven the
// same way as Emkay Code drives it (emkay-voice/emkay web/dev.js):
//
//   to Emkay    {emkayDev: 1, op, id?, ...}   hello, load, say, speak, listen, translate, lang, python
//   from Emkay  {emkayDev: 1, op, ...}        hello, result, bus, log,
//                                            screen (speech bubbles come or go),
//                                            activity (what happened, as it happens),
//                                            happened (a question is done, in short)
//
// Emkay can't write first – it learns who we are from our first message –
// so we say hello until it answers. A dev Emkay in a frame has its own
// storage, apart from the Emkay you use day to day.
/**
 * Blocks served from an Emkay Home (https://<house>/blocks/, beside the
 * house's Emkay at /emkay/): then it runs that Emkay, on the same address as
 * the one you paired – so they share the pairing, and Blocks can ask the
 * house for its rooms, devices and scenes. From blocks.emkay.ai a browser
 * keeps a frame's storage apart from the Emkay you use.
 */
const FROM_HOUSE = /\/blocks\/$/.test(location.pathname.replace(/index\.html$/, "")) && !/(^|\.)emkay\.ai$/.test(location.hostname);

const EmkayBridge = (() => {
  const base = new URLSearchParams(location.search).get("emkay") || (FROM_HOUSE ? new URL("../emkay/", location.href).href : "https://app.emkay.ai/");
  const ORIGIN = new URL(base).origin;

  let frame = null, ready = false, lang = null, asked = null, nextId = 1, hello = null;
  let bubbles = false, inView = false;   // what Emkay says shows in its speech bubble; Emkay is to be seen on the page
  const waiting = new Map(), readyWaiters = [], listeners = { bus: [], ready: [], activity: [], happened: [], screen: [] };
  const screenChanged = () => listeners.screen.forEach((f) => f());

  /** Start Emkay in `box`, speaking `want` ("da-DK") if it can (?dev&lang=, emkay-voice/emkay#135),
   * set up as one of emkay.ai's profiles (?dev&setup=, emkay-voice/code#35). */
  function start(box, want = null, profile = null) {
    if (frame) return;
    const url = new URL(base);
    url.searchParams.set("dev", "");
    if (want) url.searchParams.set("lang", want);
    if (profile) url.searchParams.set("setup", profile);
    asked = want;
    frame = document.createElement("iframe");
    frame.src = url.toString().replace("dev=", "dev");
    frame.allow = "autoplay; microphone; fullscreen; screen-wake-lock";
    frame.title = "Emkay";
    box.append(frame);
    // another tab beside the blocks, or scrolled away on a phone: then its bubble isn't seen either
    seen.disconnect();
    seen.observe(frame);
    hello = setInterval(() => frame.contentWindow.postMessage({ emkayDev: 1, op: "hello" }, ORIGIN), 1000);
  }

  const seen = new IntersectionObserver((entries) => {
    inView = entries[entries.length - 1].intersectionRatio >= 0.5;
    screenChanged();
  }, { threshold: [0, 0.5] });

  addEventListener("message", (e) => {
    if (e.origin !== ORIGIN || !e.data || e.data.emkayDev !== 1) return;
    const m = e.data;
    if (m.op === "hello" && m.ready && !ready) {
      ready = true;
      lang = m.lang;
      bubbles = m.bubbles === true;   // an Emkay from before this says nothing: then the page writes it
      clearInterval(hello);
      readyWaiters.splice(0).forEach((r) => r());
      listeners.ready.forEach((f) => f(m));
    } else if (m.op === "screen") {
      bubbles = m.bubbles === true;
      screenChanged();
    } else if (m.op === "result") {
      const w = waiting.get(m.id);
      waiting.delete(m.id);
      if (w) m.ok ? w.resolve(m.result) : w.reject(new Error(m.error));
    } else if (m.op === "activity") {
      listeners.activity.forEach((f) => f(m.event));
    } else if (m.op === "happened") {
      listeners.happened.forEach((f) => f(m));
    } else if (m.op === "bus") {
      let msg;
      try { msg = JSON.parse(m.raw); } catch { return; }
      listeners.bus.forEach((f) => f(msg));
    }
  });

  const whenReady = () => (ready ? Promise.resolve() : new Promise((r) => readyWaiters.push(r)));

  /** Start Emkay again in another language (its downloads are kept, so it's quicker). */
  function restart(box, want, profile = null) {
    clearInterval(hello);
    for (const w of waiting.values()) w.reject(new Error("Emkay restarted"));
    waiting.clear();
    frame?.remove();
    frame = null;
    ready = false;
    lang = null;
    bubbles = inView = false;
    start(box, want, profile);
  }

  async function op(name, args = {}) {
    await whenReady();
    const id = nextId++;
    return new Promise((resolve, reject) => {
      waiting.set(id, { resolve, reject });
      frame.contentWindow.postMessage({ emkayDev: 1, op: name, id, ...args }, ORIGIN);
    });
  }

  /** text -> base64 of its UTF-8, as Emkay wants files */
  function b64(text) {
    const bytes = new TextEncoder().encode(text);
    let s = "";
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(s);
  }

  return {
    start,
    restart,
    get started() { return !!frame; },
    /** Where Emkay's ready-made profiles are listed (emkay.ai/profiles). */
    profiles: new URL("setups/index.json", base).href,
    /** Whether this Blocks is served from an Emkay Home (and runs its Emkay). */
    fromHouse: FROM_HOUSE,
    /** The language Emkay was asked to speak (start / restart). */
    get asked() { return asked; },
    get ready() { return ready; },
    get lang() { return lang; },
    /** Whether what Emkay says can be read in its own speech bubble now – on, and to be seen beside the blocks. */
    get inBubble() { return ready && bubbles && inView; },
    on: (kind, f) => listeners[kind].push(f),
    /** (Re)load the skill: {path in package: text}. */
    load: (skillId, pkg, requirements = []) => op("load", {
      skillId, kind: "skill", requirements,
      files: Object.fromEntries(Object.entries(pkg).map(([p, t]) => [p, b64(t)])),
    }),
    /** Stop the dev copy of a skill (an installed copy answers again). */
    unload: (skillId) => op("unload", { skillId }),
    say: (text) => op("say", { text }),
    /** The rooms, devices and scenes of the Emkay Home that Emkay is connected to, or null. */
    home: () => op("home"),
    /** Emkay says this itself, in its voice (the teacher, emkay-voice/blocks#12); done: recognizer_loop:audio_output_end. */
    speak: (text, listen = false, tag = "") => op("speak", { text, listen, tag }),
    /** While on, what is said (or typed) in Emkay comes here as the bus message emkay.dev.heard – not to its skills (talk.js). */
    listen: (on) => op("listen", { on: !!on }),
    /** Python in Emkay's OVOS (runPythonAsync); its last value, as text. */
    python: (code) => op("python", { code }),
    /** {lang, files: {name: text}} – the skill's en-US files, translated on the device. */
    translate: (toLang, files) => op("translate", { lang: toLang, files }),
    currentLang: async () => (lang = await op("lang")),
  };
})();
