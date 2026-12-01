// A skill as a plan: what it listens for and what it does, as plain data –
// what "Make it by talking" (talk.js) fills in while you answer Emkay, and
// what a small language model is to make from a description later
// (emkay-voice/blocks#12). toWorkspace() makes the blocks from it, so
// whoever made the plan, you get ordinary blocks to see, change and take on.
//
//   { title: "Good night", lang: "en-US",
//     when: [
//       { said: ["good night", "we are going to bed"],        When someone says …
//         do: [ { say: "Sleep well!" },                       say
//               { say_one_of: ["Sleep well!", "Sweet dreams!"] },
//               { ask: "What's your name?", into: "name" },    ask, into a variable –
//                                                             {name} in a later say says it
//               { house: "turn off the lights" },             Home Assistant: …
//               { turn: "on", name: "Living room" },         turn … on / off (the home)
//               { scene: "Evening" },                         start the scene …
//               { show: "Good night" },                       show on the screen
//               { wait: 2 } ] },                              wait (seconds)
//       { asked: ["what is the best pizza"], answer: "Margherita." },
//                                                             When someone asks … the answer is
//       { home: "contact.opened", name: "Front door",         When … in the home
//         do: [ … ] } ] }
//
// Names in the home (a device, a room, a scene) are the house's own names and
// are never translated.
//
// A text can also be {"en-US": "…", "da-DK": "…"} – the same text in more
// languages (what describing it to a model gives, translated on the device).
//
// Runs in the page (window.EmkayPlan) and in Node (tools/check.js).
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.EmkayPlan = api;
})(typeof self !== "undefined" ? self : globalThis, function () {
  "use strict";

  /** The blocks of a plan: {title, langs, workspace} for the page's load(). */
  function toWorkspace(plan) {
    const lang = plan.lang || "en-US";
    let n = 0;
    const id = (p) => `${p}_${(++n).toString(36)}`;
    const vars = new Map();
    const variable = (name) => {
      if (!vars.has(name)) vars.set(name, { name, id: id("v") });
      return vars.get(name).id;
    };
    /** "…" or {"en-US": "…", "da-DK": "…"} -> {lang: text} */
    const langs = (s) => (s && typeof s === "object" ? Object.fromEntries(Object.entries(s).map(([k, v]) => [k, String(v)])) : { [lang]: String(s ?? "") });
    /** the text shown: the plan's language, else the first there is */
    const shown = (s) => { const d = langs(s); return d[lang] ?? Object.values(d)[0] ?? ""; };
    /** a block whose TEXT is said or heard: kept per language in its data, as the page does */
    const texty = (type, s, more = {}) => ({
      type, id: id("b"), data: JSON.stringify(langs(s)), ...more,
      fields: { TEXT: shown(s), ...(more.fields || {}) },
    });
    /** a list of blocks as one chain (each the next of the one before) */
    const chain = (list) => {
      list = list.filter(Boolean);
      for (let i = list.length - 2; i >= 0; i--) list[i].next = { block: list[i + 1] };
      return list[0] || null;
    };
    const statement = (list) => { const first = chain(list); return first ? { block: first } : undefined; };
    const sentence = (s) => texty("emkay_sentence", s);

    function action(a) {
      if (!a || typeof a !== "object") return null;
      if (a.say != null) return texty("emkay_say", a.say);
      if (Array.isArray(a.say_one_of)) {
        return { type: "emkay_say_one_of", id: id("b"), inputs: { VARIANTS: statement(a.say_one_of.map(sentence)) } };
      }
      if (a.ask != null) return texty("emkay_ask", a.ask, { fields: { VAR: { id: variable(a.into || "answer") } } });
      if (a.house != null) return texty("emkay_home_assistant", a.house);
      if (a.show != null) {
        return { type: "emkay_show_text", id: id("b"),
                 inputs: { VALUE: { block: { type: "text", id: id("b"), fields: { TEXT: shown(a.show) } } } } };
      }
      if (a.turn != null) {
        return { type: "emkay_home_turn", id: id("b"),
                 fields: { HOW: a.turn === "off" ? "off" : "on", NAME: String(a.name ?? "") } };
      }
      if (a.scene != null) return { type: "emkay_home_scene", id: id("b"), fields: { NAME: String(a.scene) } };
      if (a.wait != null) {
        return { type: "emkay_wait", id: id("b"),
                 inputs: { SECS: { block: { type: "math_number", id: id("b"), fields: { NUM: Number(a.wait) || 1 } } } } };
      }
      return null;
    }

    const top = [];
    for (const w of plan.when || []) {
      if (Array.isArray(w.said)) {
        top.push({ type: "emkay_when_said", id: id("b"), inputs: {
          ...(w.said.length ? { SENTENCES: statement(w.said.map(sentence)) } : {}),
          ...((w.do || []).length ? { DO: statement(w.do.map(action)) } : {}),
        } });
      } else if (typeof w.home === "string") {
        top.push({ type: "emkay_when_home", id: id("b"), fields: { EVENT: w.home, NAME: String(w.name ?? "") },
                   inputs: (w.do || []).length ? { DO: statement(w.do.map(action)) } : {} });
      } else if (Array.isArray(w.asked)) {
        top.push(texty("emkay_when_asked", w.answer ?? "", {
          inputs: w.asked.length ? { SENTENCES: statement(w.asked.map(sentence)) } : {},
        }));
      }
    }
    // one under the other, the way the page tidies an example
    top.forEach((b, i) => { b.x = 30; b.y = 30 + i * 260; });
    // every language a text is in
    const all = new Set([lang]);
    JSON.stringify(top, (k, v) => { if (k === "data") for (const l of Object.keys(JSON.parse(v))) all.add(l); return v; });
    return {
      title: shown(plan.title || ""),
      langs: [...all],
      // (through JSON: an input left empty goes away)
      workspace: JSON.parse(JSON.stringify({ blocks: { languageVersion: 0, blocks: top }, variables: [...vars.values()] })),
      tidy: true,
    };
  }

  return { toWorkspace };
});
