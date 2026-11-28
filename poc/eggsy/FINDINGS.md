# Emkay Blocks × Eggsy – what the proof of concept showed

Try it: <https://blocks.emkay.ai/poc/eggsy/> · Issue: [emkay-voice/emkay#134](https://github.com/emkay-voice/emkay/issues/134)

[Eggsy](https://github.com/TigreGotico/eggsy)'s blocks on Emkay Blocks' page;
the blocks become `.eggscript`, and Emkay compiles it with the
[eggscript](https://github.com/TigreGotico/eggscript) package in its own
Python (the `?dev` bridge's `python` op) and loads the skill. Nothing in
Emkay, Eggsy or eggscript was changed.

Tested 28 Nov 2026 with Eggsy `1b53e63`, eggscript `1ab1240`, Blockly 13.5,
Emkay (alpha, da-DK), from localhost and from blocks.emkay.ai.

## What works

- **Eggsy's engine comes apart cleanly.** The block definitions, the
  generator, the importer and the starters only need Blockly and Eggsy's
  `i18n.ts`. Bundled on the page's own Blockly they are 47 KB
  (`tools/build_eggsy.sh`). Blockly 13.5 is fine (Eggsy pins 13.3).
- **Round trip.** All five starters generate `.eggscript`, and `.eggscript`
  imports back into blocks.
- **Emkay compiles eggscript itself.** The pure-Python package runs in
  Emkay's Pyodide unchanged, so the page needs no Pyodide of its own – one
  OVOS, one Python.
- **The compiled skill runs in Emkay.** Padatious matches, slots arrive:
  "my name is Andreas" → "nice to meet you andreas". The legacy
  `dialog/<lang>` + `vocab/<lang>` layout is still found by ovos-workshop.

## What it needs (the proposal)

### Eggsy

1. **A library build.** An entry point that exports the blocks, the
   generator, the importer, the starters and the toolbox, with Blockly as a
   peer dependency. Today the toolbox lives in `ui/main.ts`, so the proof of
   concept copies it.

### eggscript

2. **`session` doesn't survive between turns.** The generated handler does
   `session = self.session_data if hasattr(self, 'session_data') else {}`,
   and `OVOSSkill` has no `session_data`, so every turn starts empty.
   `greet_with_name.eggscript`: "call me Andreas", then "what is my name" →
   "you told me your name was None". A small fix in the compiler.
3. **On PyPI** (pure Python), so a browser OVOS can `micropip` it instead of
   shipping the files.
4. **A "compile to files" call.** `compile()` returns dialogs and intents
   without their paths; only `export()` (to disk) knows the layout.
   Something like `to_files() -> {path: text}` would make embedding simple.
5. **Today's layout:** `locale/<lang>/` instead of `dialog/` + `vocab/`, and
   the `opm.skill` entry point instead of `ovos.plugin.skill`.

### The language (spec decisions – Jarbas' call)

6. **One language per script.** `@lang` covers the whole script, so a skill
   in several languages isn't possible. Emkay ships 12 languages.
7. **Names come from text.** Dialog and intent names are slugs of their
   first line, so they change when the text is translated or edited – they
   need stable, language-neutral keys before translations can line up.
8. **`>` sequences become `self.speak("literal")`** in Python, so they
   can't be translated; dialog files would.
9. **Extra blocks.** The visual-editor spec allows no new categories
   without a revision. Emkay's ideas (time, screen and face, sounds,
   remembering, Home Assistant) would fit "extensions" with pre-approved
   dependencies, as in Chatterbox.
10. **"When…" starters** (every day at, on a date, when nobody understood)
    are deferred in the spec, waiting for ovos-triggers-phal.

### Emkay (ours)

11. A `compile eggscript` op on the `?dev` bridge instead of raw `python`,
    once eggscript is on PyPI.
12. Emkay in a frame on a new site has its own storage, so the first start
    on blocks.emkay.ai downloads OVOS again – expected, but worth saying on
    the page.
