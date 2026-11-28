// Emkay next to the blocks: app.emkay.ai with ?dev in a frame, driven the
// same way as Emkay Dev drives it (emkay-voice/emkay web/dev.js):
//
//   to Emkay    {emkayDev: 1, op, id?, ...}   hello, load, say, translate, lang, python
//   from Emkay  {emkayDev: 1, op, ...}        hello, result, bus, log
//
// Emkay can't write first – it learns who we are from our first message –
// so we say hello until it answers. A dev Emkay in a frame has its own
// storage, apart from the Emkay you use day to day.
const EmkayBridge = (() => {
  const url = new URL(new URLSearchParams(location.search).get("emkay") || "https://app.emkay.ai/");
  url.searchParams.set("dev", "");
  const ORIGIN = url.origin;

  let frame = null, ready = false, lang = null, nextId = 1, hello = null;
  const waiting = new Map(), readyWaiters = [], listeners = { bus: [], ready: [] };

  function start(box) {
    if (frame) return;
    frame = document.createElement("iframe");
    frame.src = url.toString().replace("dev=", "dev");
    frame.allow = "autoplay; microphone; fullscreen; screen-wake-lock";
    frame.title = "Emkay";
    box.append(frame);
    hello = setInterval(() => frame.contentWindow.postMessage({ emkayDev: 1, op: "hello" }, ORIGIN), 1000);
  }

  addEventListener("message", (e) => {
    if (e.origin !== ORIGIN || !e.data || e.data.emkayDev !== 1) return;
    const m = e.data;
    if (m.op === "hello" && m.ready && !ready) {
      ready = true;
      lang = m.lang;
      clearInterval(hello);
      readyWaiters.splice(0).forEach((r) => r());
      listeners.ready.forEach((f) => f(m));
    } else if (m.op === "result") {
      const w = waiting.get(m.id);
      waiting.delete(m.id);
      if (w) m.ok ? w.resolve(m.result) : w.reject(new Error(m.error));
    } else if (m.op === "bus") {
      let msg;
      try { msg = JSON.parse(m.raw); } catch { return; }
      listeners.bus.forEach((f) => f(msg));
    }
  });

  const whenReady = () => (ready ? Promise.resolve() : new Promise((r) => readyWaiters.push(r)));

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
    get started() { return !!frame; },
    get ready() { return ready; },
    get lang() { return lang; },
    on: (kind, f) => listeners[kind].push(f),
    /** (Re)load the skill: {path in package: text}. */
    load: (skillId, pkg) => op("load", {
      skillId, kind: "skill", requirements: [],
      files: Object.fromEntries(Object.entries(pkg).map(([p, t]) => [p, b64(t)])),
    }),
    say: (text) => op("say", { text }),
    /** Python in Emkay's OVOS (runPythonAsync); its last value, as text. */
    python: (code) => op("python", { code }),
    /** {lang, files: {name: text}} – the skill's en-US files, translated on the device. */
    translate: (toLang, files) => op("translate", { lang: toLang, files }),
    currentLang: async () => (lang = await op("lang")),
  };
})();
