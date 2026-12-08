// The Code Teacher's test runner (emkay-voice/blocks#76): a lesson's hidden
// tests, run against the learner's skill. Shared by Emkay Blocks and – later –
// Emkay Code, so it knows nothing of Blockly, nor of how sentences reach a
// skill. Whoever runs it hands it
//
//   ask(text)   → Promise<{spoken: [what Emkay said], yours: bool|null, who: skill id|null}>
//                 a sentence said to Emkay (the dev bridge in the page; a small
//                 Emkay in Python in CI – tools/learn_emkay.py)
//   blocks      the learner's blocks as Blockly saves them (plain JSON), for the
//               checks of the blocks themselves; none (Emkay Code): those are skipped
//   text(key)   the lesson's own texts, in the lesson's language ("@answer" → text("answer"))
//   ui(key)     the Code Teacher's shared texts (nobody answered, another skill answered …)
//   variant     "code" in Emkay Code: a lesson's code_<key> text is used where there is one
//
// listener() is how a page talking to Emkay through the dev bridge turns Emkay's bus and its
// "what happened" into ask() and wait() – the same in Blocks and in Emkay Code.
//
// The lesson format is described in learn/README.md.
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.EmkayLearn = api;
})(typeof self !== "undefined" ? self : globalThis, function () {
  "use strict";

  // -------------------------------------------------------------- texts
  /** "@answer" → the lesson's text "answer"; anything else as it is. */
  const resolve = (v, text) => (typeof v === "string" && v.startsWith("@") ? text(v.slice(1)) : v);

  /** Lowercase, no punctuation, single spaces – how two sentences are compared. */
  const norm = (s) => String(s ?? "").toLowerCase().normalize("NFC").replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();

  /** Fill {said}, {heard}, {who} … into a text. */
  // “Smack!”. → “Smack!” – what was said ends the sentence already
  const fill = (s, vars) => String(s ?? "").replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m))
    .replace(/([.!?…])([”"»])\./gu, "$1$2");

  // --------------------------------------------------- what Emkay said
  /**
   * Whether what was said in one turn matches an expectation:
   *   {contains: "text" | ["one", "of"]}   one of them is in it (whole words, without case and punctuation)
   *   {number: {min, max}}                 a number in it, within min–max (both optional)
   *   {all: ["a", "b"]}                     every one of them is in it
   *   {numbers: [5, 4, 3, 2, 1]}           the numbers in it are these, in this order
   *   {said: true}                         something was said at all
   *   {not: {…}}                           the opposite
   * More than one: all must hold. None: something was said.
   */
  function matches(spoken, expect, text = (k) => k) {
    const all = spoken.join(" ");
    if (!expect) return spoken.length > 0;
    if (expect.not) return !matches(spoken, expect.not, text);
    if (expect.said !== undefined && (spoken.length > 0) !== !!expect.said) return false;
    if (expect.contains !== undefined) {
      const want = [].concat(expect.contains).map((c) => norm(resolve(c, text)));
      if (!want.some((w) => w && ` ${norm(all)} `.includes(` ${w} `))) return false;
    }
    if (expect.all && !expect.all.every((c) => matches(spoken, { contains: c }, text))) return false;
    if (expect.numbers) {
      const got = (all.match(/-?\d+(?:[.,]\d+)?/g) || []).map((n) => Number(n.replace(",", ".")));
      if (got.join(" ") !== expect.numbers.join(" ")) return false;
    }
    if (expect.number) {
      const n = (all.match(/-?\d+(?:[.,]\d+)?/) || [])[0];
      if (n === undefined) return false;
      const x = Number(n.replace(",", "."));
      if (expect.number.min !== undefined && x < expect.number.min) return false;
      if (expect.number.max !== undefined && x > expect.number.max) return false;
    }
    return true;
  }

  // ------------------------------------------------------ the blocks
  /**
   * The blocks as a flat list: {type: without "emkay_", in: [the types it is inside, nearest
   * first], top: the type of the stack it is in, fields}. From Blockly's saved JSON – no Blockly.
   */
  function flatten(saved) {
    const out = [];
    const visit = (node, around, top) => {
      if (!node) return;
      const type = String(node.type || "").replace(/^emkay_/, "");
      out.push({ type, in: around, top: top || type, fields: node.fields || {} });
      for (const input of Object.values(node.inputs || {})) visit(input.block, [type, ...around], top || type);
      // the next block in a stack is beside this one: it is inside what this one is inside
      if (node.next?.block) visit(node.next.block, around, top || type);
    };
    for (const b of saved?.blocks?.blocks || []) visit(b, [], null);
    return out;
  }

  /**
   * Whether the blocks are as a check says (all that is given must hold):
   *   {uses: ["say_one_of", …]}                   each is there
   *   {lacks: ["say_one_of", …]}                  none of them is there
   *   {usesAny: ["controls_repeat_ext", …]}       at least one of them is there
   *   {inside: {block: "say", in: "when_said"}}   there is one, and every one is inside one of those
   *   {outside: {block: "say", in: "when_said"}}  at least one is not (a known mistake)
   *   {has: {block: "say", in: "define"}}         at least one of them is inside one of those
   *   {count: {block: "say", min, max}}           how many there are
   *   {max: n}                                    at most n blocks in all
   *   {variable: true}                            a variable is used
   */
  function blocksAre(list, check) {
    const of = (type) => list.filter((b) => b.type === type);
    if (check.uses && !check.uses.every((t) => of(t).length)) return false;
    if (check.lacks && check.lacks.some((t) => of(t).length)) return false;
    if (check.usesAny && !check.usesAny.some((t) => of(t).length)) return false;
    if (check.inside) {
      const these = of(check.inside.block);
      if (!these.length || !these.every((b) => b.in.includes(check.inside.in))) return false;
    }
    if (check.outside && !of(check.outside.block).some((b) => !b.in.includes(check.outside.in))) return false;
    if (check.has && !of(check.has.block).some((b) => b.in.includes(check.has.in))) return false;
    if (check.count) {
      const n = of(check.count.block).length;
      if ((check.count.min !== undefined && n < check.count.min) || (check.count.max !== undefined && n > check.count.max)) return false;
    }
    if (check.max !== undefined && list.length > check.max) return false;
    if (check.variable && !list.some((b) => b.fields?.VAR)) return false;
    return true;
  }

  // ------------------------------------------------------------- a run
  /**
   * Run a lesson's tests. Returns
   *   {ok, results: [{id, kind, ok, skipped, said, heard, who, feedback, key}], feedback, feedbackKey, mistake}
   * feedback: what to tell the learner – a known mistake first, else the first test that failed.
   * broken: the skill couldn't be made or put in Emkay (why, as text) – the tests that need Emkay
   * are skipped, and that is said.
   */
  async function run(lesson, { ask = null, wait = null, blocks = null, text = (k) => k, ui = (k) => k, broken = null, onTest = null,
                               variant = null } = {}) {
    const list = blocks ? flatten(blocks) : null;
    const results = [];
    // a variant of the lesson's texts – "code": code_<key> in Emkay Code, where there are no blocks to point at
    const pick = (key) => {
      if (variant) { const v = text(`${variant}_${key}`); if (v != null && v !== `${variant}_${key}`) return v; }
      return text(key);
    };
    const t = (key, vars = {}) => fill(pick(key), vars);
    const u = (key, vars = {}) => fill(ui(key), vars);

    for (const test of lesson.tests || []) {
      const r = { id: test.id, kind: kindOf(test), ok: false, skipped: false, feedback: "" };
      onTest?.(r, "start");
      if (r.kind === "blocks") {
        if (!list) r.skipped = true;
        else if (!(r.ok = blocksAre(list, test.blocks))) { r.feedback = t(test.fail); r.key = test.fail; }
      } else if (broken || !ask) {
        r.skipped = true;
      } else {
        await talk(test, r, ask, wait, text, t, u);
      }
      results.push(r);
      onTest?.(r, "done");
    }

    // a known mistake says more than a test that failed
    const mistake = list ? (lesson.mistakes || []).find((m) => blocksAre(list, m.blocks)) || null : null;
    const failed = results.find((r) => !r.ok && !r.skipped);
    const feedback = mistake ? t(mistake.text) : broken ? u("broken", { problems: broken }) : failed ? failed.feedback : "";
    // which text it is – for the checks of the lessons themselves (tools/learn_check.js)
    const feedbackKey = mistake ? mistake.text : broken ? "broken" : failed ? failed.key : null;
    const ok = !mistake && !broken && results.every((r) => r.ok || (r.skipped && r.kind === "blocks" && !blocks));
    return { ok, results, feedback, feedbackKey, mistake: mistake ? mistake.id : null };
  }

  const kindOf = (test) => (test.blocks ? "blocks" : test.conversation ? "conversation" : test.repeat ? "repeat" : "say");

  /** A test that talks to the skill: a sentence, the same sentence again and again, or a conversation. */
  async function talk(test, r, ask, wait, text, t, u) {
    const turns = test.conversation || [{ say: test.say, expect: test.expect }];
    const times = test.repeat || 1;
    const answers = new Set();
    for (let n = 0; n < times; n++) {
      for (const turn of turns) {
        // a turn may be time passing instead: what Emkay says by itself meanwhile (a timer)
        const said = turn.wait ? r.said : resolve(turn.say, text);
        const got = turn.wait ? await wait(turn.wait) : await ask(said);
        const spoken = got.spoken || [];
        Object.assign(r, { said, heard: spoken.join(" "), who: got.who || null });
        // expect: false – only said (an answer to a question), whatever comes back
        if (turn.expect === false) continue;
        // nobody answered, or another skill did
        // nothing said where something should be – e.g. the "else" of an if that isn't there
        if (!spoken.length && (turn.fail_silent || turn.wait)) {
          r.key = turn.fail_silent || turn.fail || test.fail;
          r.feedback = t(r.key, { said, heard: "" });
          return;
        }
        if (got.yours === false || (!spoken.length && got.yours !== true)) {
          const more = test.fail_nobody ? " " + t(test.fail_nobody, { said }) : "";
          r.key = got.yours === false && got.who ? "other" : "nobody";
          r.feedback = u(r.key, { said, who: got.who }) + more;
          return;
        }
        if (!matches(spoken, turn.expect, text)) {
          r.key = turn.fail || test.fail;
          r.feedback = t(r.key, { said, heard: r.heard });
          return;
        }
        answers.add(norm(r.heard));
      }
    }
    // the same again and again: not always the same answer
    if (test.distinct && answers.size < test.distinct) {
      r.key = test.fail_same || test.fail;
      r.feedback = t(r.key, { said: r.said, heard: r.heard, times });
      return;
    }
    r.ok = true;
  }

  // ------------------------------------------------- a lesson's blocks
  /**
   * A lesson's workspace (its start blocks or its model solution) in one language: every "@key"
   * as a block's text is the lesson's text. Plain JSON in, plain JSON out.
   */
  function workspace(saved, lang, text) {
    const copy = JSON.parse(JSON.stringify(saved || { blocks: { languageVersion: 0, blocks: [] } }));
    const walk = (node) => {
      if (!node || typeof node !== "object") return;
      if (typeof node.data === "string" && node.data.startsWith("@")) {
        const value = resolve(node.data, text);
        node.data = JSON.stringify({ [lang]: value });
        node.fields = { ...(node.fields || {}), TEXT: value };
      }
      // any other field written as "@key" (a text, a block's name)
      for (const [k, v] of Object.entries(node.fields || {})) if (typeof v === "string" && v.startsWith("@")) node.fields[k] = resolve(v, text);
      for (const v of Object.values(node)) if (v && typeof v === "object") walk(v);
    };
    walk(copy.blocks);
    // a variable's name in the lesson's language ("@var")
    for (const v of copy.variables || []) v.name = resolve(v.name, text);
    return copy;
  }

  /**
   * Whether a block (its type without "emkay_") is one the lesson's toolbox offers: named in it,
   * or in a category it offers whole – "category:variables" (set, get, change), "category:my"
   * (your own blocks, and what they are made of).
   */
  function inToolbox(lesson, type) {
    const tb = new Set(lesson.toolbox || []);
    return tb.has(type) || (tb.has("category:variables") && /^(variables_|math_change$)/.test(type)) ||
      (tb.has("category:my") && /^(my_|define$|input$|local|give_back$)/.test(type));
  }

  /** A lesson's own blocks (lesson.myBlocks), their names in the lesson's language ("@name"). */
  const myBlocks = (lesson, text) => (lesson.myBlocks || []).map((b) => ({ ...b, name: resolve(b.name, text),
    description: resolve(b.description || "", text), inputs: (b.inputs || []).map((i) => ({ ...i, name: resolve(i.name, text) })) }));

  // --------------------------------------------- a sentence to Emkay
  /**
   * ask() and wait() for a page driving Emkay through the dev bridge (Blocks, Emkay Code). Feed it
   * Emkay's bus messages (onBus) and its "what happened" (onHappened); say(text) sends a sentence,
   * mine(skillId) says whether a skill is the learner's.
   *
   * A turn is over when Emkay's what-happened says so and every line Emkay was given has been said
   * out loud (a question goes through all of Emkay's answering skills first – seconds – and the
   * gap between two lines isn't the end). When the skill asks something back (get_response), the
   * turn is over once Emkay really listens ("<skill>.get_response.waiting"): an answer said before
   * that is taken as a new sentence. Lines the page has Emkay say itself (tagged) aren't the skill's.
   */
  function listener({ say, mine }) {
    const ENDED = new Set(["ovos.audio.output.ended", "recognizer_loop:audio_output_end"]);
    let listening = null;   // the turn going on: {spoken, yours, who, asking, waiting, pending, heardAt, timer, later(ms)}
    const nameOf = (id) => String(id || "").replace(/\.[^.]+$/, "").replace(/^(ovos|neon)-skill-/, "").replace(/[-_]/g, " ");

    function onBus(msg) {
      const said = (msg.type === "speak" || msg.type === "ovos.utterance.speak") && !msg.context?.emkay_dev_tag;
      const l = listening;
      if (!l) return;
      // the lines of this turn given to Emkay and not yet said out loud – what was said before the
      // turn doesn't count (Emkay's own hello may never say it has ended)
      l.heardAt = Date.now();
      if (said && msg.type === "ovos.utterance.speak") l.pending++;
      else if (ENDED.has(msg.type) && !msg.context?.emkay_dev_tag) l.pending = Math.max(0, l.pending - 1);
      if (said) {
        // a line may come as both: once is what was said
        const line = String(msg.data?.utterance ?? "");
        if (l.spoken[l.spoken.length - 1] === line && l.lastType && l.lastType !== msg.type) l.lastType = null;
        else { l.spoken.push(line); l.lastType = msg.type; }
        if (!l.asking) l.later(3000);
      } else if (msg.type === "skill.converse.get_response.enable") {
        l.yours ??= true;   // the skill asks, and waits for the answer: the next sentence is it
        l.asking = true;
        l.later(10000);
      } else if (msg.type.endsWith(".get_response.waiting")) {
        l.later(300);
      } else if (msg.type === "ovos.utterance.handled" && !l.asking && !l.waiting) {
        l.later(500);   // the skill is done – a line still being said is waited for (end)
      }
    }

    function onHappened(q) {
      const l = listening;
      // letting time pass: what happened to the sentence before isn't the end of it
      if (!l || l.waiting) return;
      if (q.outcome === "answered") {
        l.yours = !!mine(q.by?.skill);
        l.who = l.yours ? q.by?.skill : nameOf(q.by?.skill);   // another skill: as people know it
      } else {
        l.yours = false;
        l.who = null;
      }
      if (!l.asking) l.later(800);   // what it says may come a moment after
    }

    /** A turn: resolves with {spoken, yours, who} when it's over (after `limit` ms at most). */
    function turn(waiting, first, limit, start) {
      return new Promise((resolve) => {
        const l = { spoken: [], yours: null, who: null, timer: null, asking: false, waiting, pending: 0, heardAt: Date.now() };
        const end = (force = false) => {
          if (listening !== l) return;
          // still saying it: wait until it's said – unless Emkay has been quiet on the bus for a while
          if (l.pending && !force && Date.now() - l.heardAt < 8000) return l.later(400);
          listening = null;
          clearTimeout(l.timer);
          clearTimeout(cap);
          if (waiting && l.spoken.length) l.yours = true;
          resolve({ spoken: l.spoken, yours: l.yours, who: l.who });
        };
        l.later = (ms) => { clearTimeout(l.timer); l.timer = setTimeout(end, waiting && l.spoken.length ? Math.min(ms, 3000) : ms); };
        const cap = setTimeout(() => end(true), limit);
        listening = l;
        l.later(first);
        Promise.resolve().then(start).catch(() => end(true));
      });
    }

    return {
      onBus, onHappened,
      // a sentence, as if someone said it – nothing at all for a long while: nobody answers
      ask: (text) => turn(false, 25000, 40000, () => say(text)),
      // time passing: what Emkay says by itself meanwhile (a timer going off)
      wait: (seconds) => turn(true, seconds * 1000 + 8000, seconds * 1000 + 30000, () => {}),
    };
  }

  return { run, matches, flatten, blocksAre, workspace, norm, resolve, inToolbox, myBlocks, listener };
});
