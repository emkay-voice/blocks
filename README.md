# <img src='icon.svg' width='50' height='50' style='vertical-align:bottom'/> Emkay Blocks

**[blocks.emkay.ai](https://blocks.emkay.ai)** – make an OpenVoiceOS skill
from blocks, like Scratch, and hear [Emkay](https://emkay.ai) answer it a
second later. For kids, a school class, a parent and a kid making a "good
morning" skill together, or anyone who would never open VS Code. Nothing to
install.

**Early alpha** – see [emkay-voice/emkay#134](https://github.com/emkay-voice/emkay/issues/134),
and the issues here for the blocks to come.

- **Blocks** – *When someone says* … *say*, *ask*, *show on the screen*,
  *days until*, *remember*, *is right if it is* and *the number in* for
  quizzes and guessing games … plus if, repeat, numbers, text, lists and variables.
  More ways to start: *every day at*, *every few minutes*, *when Emkay starts*,
  *on a date* (a birthday, Christmas Eve), *when a message comes on the bus*,
  *when Home Assistant says* (an automation's `ovos.send_message`), *every day
  at sunset / sunrise* (worked out in the skill from where the device is –
  nothing fetched), and a timer (*in 5 minutes do*).
- **More than sentences** – *When someone asks … the answer is …* makes the
  skill answer questions (common query: a question almost like yours finds it
  too), *When nobody understood* makes it a fallback, and *Something to play*
  a media skill (OCP), and *Something to read* texts Emkay reads aloud – a
  provider for [the reading pipeline](https://github.com/andlo/ovos-common-reading-pipeline-plugin):
  "tell me a story", "read" and a title, pause and continue. They mix: one
  skill can have all of them.
- **The screen, the face and sound** – a picture from a little gallery, a
  list, *back to the face*.
  **Page** builds a screen of your own: *show a page with* a heading, a text,
  something big, a picture, a list, buttons, parts side by side, and
  **markdown** – a line a block: `#` for a heading, `-` for a list, `**bold**`,
  `*italic*`, `|` for a table, drawn safely, never as HTML. It goes to
  the screen as data ([ovos-page/1](https://github.com/emkay-voice/ovos-gui-web/blob/main/docs/PAGES.md),
  `SYSTEM_page`), so no code runs there; a tap on a button is as if its words
  were said, so a *When someone says* answers it. A screen that doesn't know
  pages shows the heading and the texts.
  **Face** has Emkay's expressions – *Emkay looks happy / laughs / winks /
  sings / yawns … for … seconds*, every one the screen
  ([ovos-gui-web](https://github.com/emkay-voice/ovos-gui-web)) draws – and
  *Emkay does these expressions, one after the other* for an expression of
  your own, made of steps (`ovos.face.expression`). *My own face* makes a face of
  your own – eyes, mouth and colours – kept in the skill as a face pack
  (`faces/<name>.json`, [ovos-face/1](https://github.com/emkay-voice/ovos-gui-web/blob/main/docs/FACE_PACKS.md),
  data, not code), and you see it over the blocks while you build it, drawn by
  ovos-gui-web itself (`vendor/ovos-gui-web`, `tools/vendor_gui_web.sh`).
  *Give Emkay my face* puts it on. *Emkay's face* gives Emkay
  another face – a robot, a Mark 1, LED eyes – and puts its own back after
  (`ovos.face.set`). *Emkay's eyes … mouth …* builds a face from parts,
  *colour Emkay's eyes* gives it colours of your own, *let me choose Emkay's
  face* opens the face picker, and *Emkay's face now* says which face it has.
  ♪ notes on an instrument, 🥁 drums and 🔔 sounds play on Emkay's synth
  ([ovos-phal-plugin-midi](https://github.com/emkay-voice/ovos-phal-plugin-midi),
  `ovos.midi.events`), so a skill carries no sound files. 🎤 *sing* asks the
  karaoke skill for a song (`ovos.karaoke.sing`), 🎸 *the jam band plays* starts
  a jam of ovos-skill-jamband, and *stop the music* stops it all.
- **Your own pictures and sounds** – *Blocks → + Picture or sound…* puts a
  picture or a recording (up to 1 MB) into the skill itself, as
  `media/<name>.b64`, with a block for it: *show my picture* (a `data:` URI on
  the screen) and *play my sound*.
- **An adventure** – *Adventure* holds a voice adventure: *Room*s with
  their *Way to* another room and their *Thing*s, *When you* look at / take /
  use / go to … (a rule: say something, remember, show a hidden thing, give,
  take away, move), and *Hint*s for "help". A room or a thing can have a
  picture of your own, and the adventure music from the jam band. The skill
  hands it to [ovos-skill-adventure](https://github.com/emkay-voice/ovos-skill-adventure)
  (`ovos.adventure.register`), which plays it: "let's play" and the title.
  The examples *The elves' workshop* and *Cloak of Darkness* are small ones
  to start from; bigger ones like [Emkay in Space](https://github.com/emkay-voice/ovos-adventure-plugin-emkay-in-space)
  and [Emkay's Quest](https://github.com/emkay-voice/ovos-adventure-plugin-emkays-quest) are played by
  the same engine. The adventure's words go into the skill as
  `locale/<lang>/adventure.json`, flat keys OVOS Localize can translate.
- **The home** – your own little home automations, as a skill: *turn the
  kitchen on/off*, *set the brightness / the heat / the blind*, *turn it up
  by*, colours by name, *start the scene*, and *is on*, *the temperature of*,
  *the lights that are on* to ask. Starters: *when in the home a door opens,
  someone moves, a button is double-pressed, there's water …* and *when the
  humidity of the bathroom goes above 70*. Any brand –
  IKEA, Hue, Shelly or Home Assistant – through
  [ovos-PHAL-plugin-home](https://github.com/emkay-voice/ovos-PHAL-plugin-home)
  on the bus (`ovos.home.*`). A name is what the house calls a device, a room
  or a scene; an empty one is the room the Emkay stands in. Opened from your
  Emkay Home (`https://<your house>/blocks/` – the house serves Blocks next
  to its Emkay, so they share its pairing), a home block's name field also offers that
  house's names as you type: its rooms and devices (with their kind and
  room), its scenes for *start the scene*, and for a reading only what knows
  it (↻ in the category fetches them again). From the house, the names come straight from it
  (signed in on the house page), and tried here the blocks reach the house's
  home too: the Emkay next to the blocks runs your skill in the browser, but
  asks the house for the home – the lights really go on, and *when a door
  opens* hears the house's door.
  The home can also be on another device – the house, or a Pi by the
  router – lent to an Emkay with
  [ovos-PHAL-plugin-peers](https://github.com/emkay-voice/ovos-PHAL-plugin-peers):
  the blocks work the same, wait a little longer for it, and when it can't be
  reached or the Emkay may only ask, whoever asked hears why (the lines come
  with the skill, in its languages). In a skill that starts by itself an
  empty name means nothing – it stands in no room – so Blocks asks for the room.
- **Who is home** – *when Mum comes home / leaves*, *when the first one comes
  home / the last one leaves*, *when the house's internet goes / comes back*,
  and *Mum is home*, *who is home*, *the house has the internet* to ask
  ([#74](https://github.com/emkay-voice/blocks/issues/74)). The people are the
  phones and watches followed on the house's control panel page *On the
  network*, by the names given there –
  [ovos-PHAL-plugin-network-scanner](https://github.com/emkay-voice/ovos-PHAL-plugin-network-scanner)
  in Emkay Home, lent to an Emkay that shares with the house
  (`ovos.netscan.*`, `ovos.presence.*`, `ovos.internet.*`).
- **📲 Install on…** – where the skill should live when you're happy with it:
  - **the house** – from Blocks served from an Emkay Home: the skill goes to
    the house (signed in on the house page), which installs it in its OVOS
    and lists it on its page with *Edit* (back here, from its blocks) and
    *Remove*;
  - **my Emkays** – [My Emkay](https://github.com/emkay-voice/my) opens in
    the sheet (the same site, so already logged in) with the skill as a wheel
    (`wheel.js`); tick the bedroom Emkay or the work PC, and each installs it
    the next time it syncs (the wheel travels sealed, with
    [ovos-PHAL-plugin-sync](https://github.com/emkay-voice/ovos-PHAL-plugin-sync)).

  Next to each, Blocks says when a skill fits better elsewhere: what you say
  to an Emkay stays on it (only Emkays that think with the house are heard
  there), and the house has no screen or microphone – while a skill that
  starts by itself (a door opens, every evening) belongs in the house: always
  on, and only one of it. `?my=` tries another My Emkay (a local one).
- **The web** – fetch and send: *from the web* takes one value from a JSON
  address, *the text at* a page or a plain-words service, *the newest
  headlines* from a news feed (RSS or Atom), *the weather now* where the
  device is (Open-Meteo, no key), *… answers* for a site that is up – and
  *send … to* puts a text on the web (a notification on your phone with
  ntfy.sh), *send to … name = value* for a webhook that wants JSON.
  And MQTT, the smart home's post office: *when MQTT topic … gets a
  message*, *the last MQTT message on …*, *MQTT: send … to topic …*, with
  *MQTT broker* (Home Assistant's Mosquitto, say) – on an OpenVoiceOS like
  Emkay Home, as a browser can't open a connection of its own.
  Home Assistant's own blocks (*Home Assistant: turn on the light in the
  kitchen*, *when Home Assistant says*) sit with the home now.
- **The device** – its own sensors (*the device's battery*, *when the
  device's … changes*, from ovos-phal-plugin-browser), where it is and what
  it is set to, the camera and the volume. *Emkay is local only / has the
  internet* and *when Emkay goes local only / online again* (Guardian,
  `ovos.local_only.*`), so a skill with web blocks can say something better
  than nothing.
- **Calendar and lists** – *put milk on the list shopping*, *take … off the
  list*, *what's on the list*, *put Dentist in the calendar in 2 days at
  16:00*, *the appointments today*, *the next appointment's name / time /
  days until* and *when a list / the calendar changes* – through
  [ovos-PHAL-plugin-calendar](https://github.com/emkay-voice/ovos-PHAL-plugin-calendar)
  (`ovos.lists.*`, `ovos.calendar.*`): yours, on all your Emkays with My
  Emkay, and the house's alongside when it lends them. [#71](https://github.com/emkay-voice/blocks/issues/71)
- **Remember on all my Emkays** – *remember* and *what I remember* choose
  *on all my Emkays* (the skill's settings, which My Emkay carries – the
  newest wins) or *only here*. *Write in the logbook: workout happened* and
  *how many times workout today / this week / in all* count what all your
  Emkays saw together (`ovos.sync.event`, a sum that never loses one); with
  no My Emkay the skill keeps its logbook on the device. [#71](https://github.com/emkay-voice/blocks/issues/71)
- **Emkay's teachers and music under the voice** – *the jam band plays a
  waltz in the background, softly* (`ovos.jamband.background.*`, as the
  exercise coach has it), *faster / slower / softer / louder*, *stop the
  background music*; *start the workout / the dance / the dance lesson / the
  music lesson …* and *when the workout / the dance is done*; *when the key …
  is played* on a MIDI keyboard. *What the house's assistant says to …*
  asks the house's language model (a persona lent with peers). *Say …
  slowly / fast* (SSML `<prosody>`, plain for a voice that can't),
  *keep the screen on*. [#72](https://github.com/emkay-voice/blocks/issues/72)
- **Built on [Blockly](https://blockly.com)** (Apache-2.0, Raspberry Pi
  Foundation), vendored in `vendor/blockly/` – nothing is loaded from
  anyone else.
- **A normal skill comes out** – not a "blocks runtime": the blocks become
  `__init__.py`, `locale/<lang>/*.intent` and `*.dialog`, `pyproject.toml`
  and golden utterances. It runs on any OpenVoiceOS, and the store can't
  tell it from a hand-written one. The blocks go along as `blocks.json`, so
  the skill can be opened as blocks again.
- **Languages the OVOS way** – what Emkay hears and says is kept per
  language and becomes `.intent`/`.dialog` files, never Python. *Translate
  from English* uses Emkay's own translation, on the device.
- **Emkay next to the blocks** – *Try it* puts the skill into Emkay
  (app.emkay.ai with `?dev`, the same bridge as [Emkay Code](https://dev.emkay.ai/code)),
  and it reloads as you change the blocks.
- **Emkay shows how it's made** – *Show me how* (or the Emkay icon next to an
  example) puts the skill's blocks down again one at a time, in the order a
  skill is put together, while Emkay explains each one in its own voice, in
  the skill's language – what it listens for, what it says, the Python inside
  a function block – and the code tab grows along. Every example, a skill
  opened from GitHub or the store, or your own, becomes a lesson
  (`?example=<id>&teach`). [#12](https://github.com/emkay-voice/blocks/issues/12)
- **🎓 Learn to code** – lessons you solve yourself: a problem ("when someone
  says *give me a high five*, answer *High five! Smack!*"), only the blocks
  of the step in the toolbox, and *Check my solution* – Emkay says the
  lesson's sentences to your skill itself, listens for what it answers, and
  says what failed (not the solution). A hint ladder ends in *Show me how* for
  exactly that lesson, after which you get your own blocks back. The lessons
  are data and the runner knows nothing of Blockly, so Emkay Code can use
  them too ([learn/](learn/README.md)). [#76](https://github.com/emkay-voice/blocks/issues/76)
- **Make it by talking** – *🎙️ Make it by talking*: Emkay asks what someone
  should say, what it should answer, and whether it should ask something or
  do something in the house – you answer aloud (Emkay lends Blocks its ears
  meanwhile) or type – and the blocks appear as you go, Emkay saying what
  each new one does before the next question. Your answers fill in a plan
  (`plan.js`), and the plan becomes ordinary blocks. [#12](https://github.com/emkay-voice/blocks/issues/12)
- **✨ Describe it freely** – turn on a small language model on the
  conversation's card, and Emkay begins with "tell me what it should do":
  the model turns your words into the same plan – never into Python, and it
  can only answer with a plan that fits its schema (constrained decoding) –
  and the teacher puts the blocks down and explains them. Off by default;
  *in this browser* is Qwen2.5 1.5B Instruct (Apache-2.0, 1.1 GB from Hugging
  Face the first time, kept by the browser) on [wllama](https://github.com/ngxson/wllama)
  (llama.cpp in WebAssembly, vendored), WebGPU when there is one;
  *Emkay Home* is any OpenAI-style server in your house (llama-server,
  Ollama). The plan is written in English, and Emkay's own translation on
  the device makes the skill's language. A small model makes mistakes –
  that's why you see and can change every block it made.
  `EmkayModel.nextWords(text, k)` asks the same model what it would write
  next – its k best tokens and how likely each is, nothing sampled – for AI
  Teacher's "a language model guesses the next word" (llama.cpp's
  `logprobs`, in the browser and on a home server alike).
- **The code** – the *The code* tab shows the skill's files as the tree
  they are in the repository, the Python first, as you snap blocks
  together. Want more? Take the skill to [Emkay Code](https://dev.emkay.ai/code);
  once you change the Python you've graduated, and that's fine.

- **Every block is a small Python function** – Blocks' own *from the web*,
  *days until*, *today's date*, *remember* … are functions with inputs, the
  same as a block you make yourself: right-click → *Edit the block* opens it
  in the **Block editor** – name, description, inputs, Python, packages – and
  it becomes yours, in its place. When something is advanced, make a new one
  (*Blocks → + New block*). In the skill they are plain functions in
  `my_blocks.py`, with the description as their docstring. When your Python
  grows, it's time for Emkay Code.
- **Share a block** – as a `.emkay-block.json` file (Block editor → *Share*),
  or in the blocks gallery on [dev.emkay.ai](https://dev.emkay.ai/gallery/#blocks):
  a skill made in Blocks with the topic `emkay-skill` shares its blocks by
  itself, and so does a `.emkay-block.json` in a repository with the topic
  `emkay-block` (like [`shared/`](shared/) here). A block from someone else
  shows all of its Python before you use it (`?block=owner/repo/x.emkay-block.json`).
- **About the skill** – a name, what it does and example sentences per
  language (`locale/<lang>/skill.json`), the icon – a symbol on a colour, or
  the stand-in (its first letter in a dashed frame) – and the README, made
  from the blocks until you change them.
- **Python the real way** – the Python of your own blocks is written in VS
  Code's editor (Monaco), which knows the skill (`skill.speak`, `skill.settings`
  …) and a short list of good packages: suggestions after a dot, what a name
  is when you hover it, and Emkay checking the Python as you write. *Python
  packages…* lists a few good ones – in Python already, OpenVoiceOS' own
  helpers, and some to install – and puts one into the block.
- **Every block shows its Python** – right-click any block, Emkay's or
  Blockly's: *Show its Python*. Make your own block from it, and change it.
- **Variables belong to the skill** – a variable `point` is `self.point`,
  there between sentences while the skill runs; your own blocks use it as
  `skill.point`. *Remember* keeps something for good.
- **Settings** – *⚙ Setting* is something the person using the skill can
  change in the control panel: a text, a number, yes or no, with its label
  in each language. It becomes `settingsmeta.json` (the OVOS standard) and
  `locale/<lang>/controlpanel.json`; *setting* gives its value. A skill
  opened as blocks brings its settings along as Setting blocks.
- **On to Emkay Code, and back** – *Emkay Code →* puts the skill on the
  clipboard, and [Emkay Code](https://dev.emkay.ai/code) opens it in an empty
  folder. *Open* takes it back – from GitHub or a zip – with what was
  changed in `my_blocks.py`.
- **Any skill as blocks** – *Open* takes any OpenVoiceOS skill on GitHub (or
  a zip): Emkay reads its Python (`importer.py`, with `ast`), and each
  `@intent_handler("x.intent")` becomes *when someone says* with its
  sentences in every language, each `speak_dialog` a *say* with its lines,
  and the rest your own blocks. Answers in a `.list` (`question | answer`),
  hints (`word, word | sentence`) and a list of stations become *when someone
  asks*, *when nobody understood* and *something to play*. What can't be
  blocks (Adapt intents, events …) is named, and the files the Python uses
  come along as they are. The store has *Open in Emkay Blocks* on every skill.

**Examples** in all twelve of Emkay's languages – a counter, a dice, an egg
timer, good morning, a quiz, guess the number, music, faces and pictures, your own answers, *Did you mean …?*,
your own radio, bedtime stories, the house – most of them with a face and a page of their own – and CI loads every one in ovos-workshop and makes it answer, in
every language, on every push.

Emkay Blocks is one of the two ways of [Emkay Dev](https://dev.emkay.ai) –
making skills for Emkay – next to [Emkay Code](https://github.com/emkay-voice/code),
and shares its machinery. Blocks stays small on purpose: simple blocks, your own
block for the advanced bit, and Emkay Code after that – blocks → a little
Python → all the code, and back.

`https://blocks.emkay.ai/?open=owner/repo` opens a skill on GitHub as blocks,
`?example=<id>` one of the examples, and `?block=…` a shared block.

## How it's made

| What | Where |
|---|---|
| The blocks – one file each | `blocks/<category>/<block>.js` |
| What they share | `blocks/core.js` |
| The toolbox: categories, their order and colours | `blocks/index.json` |
| Every text, by language | `locale/<lang>/<key>.dialog` → `texts.json` (`tools/build.js`) |
| Blocks → skill | `generator.js` |
| The page | `index.html`, `app.js` |
| Your own blocks (editor, share, import, Show its Python) | `myblocks.js`; their Python: `defineMyBlocks` in `blocks/core.js` |
| Opening a skill as blocks | `importer.js` (GitHub, zip, the blocks), `importer.py` (the Python, in Emkay) |
| On to Emkay Code | `toDev` in `app.js`; Emkay Code's side is in [code](https://github.com/emkay-voice/code) |
| The Python editor and the package guide | `pyhelp.js`, `blocks/packages.json`, VS Code's editor in `vendor/monaco/` (`tools/build_monaco.sh`) |
| Emkay next to the blocks | `emkay.js` (Emkay's side: `web/dev.js` in [emkay-voice/emkay](https://github.com/emkay-voice/emkay)) |
| *Show me how* – the teacher; what each block says is `blocks.<block>.teach` (`teach.blockly.<type>` for Blockly's own) | `teacher.js` |
| *Learn to code* – the lessons, their tests and the runner (no Blockly); the page's card | `learn/` ([README](learn/README.md)); `learn.js` |
| *Make it by talking* – the conversation (`talk.*` texts: what Emkay asks, `talk.w.*` the words it listens for) | `talk.js` |
| A skill as a plan → blocks (from the conversation, or a language model) | `plan.js` |
| *Describe it freely* – the model, its schema and prompt, where it thinks | `model.js`; wllama in `vendor/wllama/` (`tools/vendor_wllama.sh`) |
| Download skill | `zip.js` |
| Examples | `examples/` |
| Blocks' function blocks for others (Emkay Code's *Insert a block*) | `tools/library.js` → `blocks.emkay.ai/library.json` |
| Shared blocks (the blocks gallery) | `shared/*.emkay-block.json` |
| Checks | `tools/check.js` makes a skill from every example with the same files the page uses; `tools/load_check.py` loads it with ovos-workshop and runs it; `tools/learn_check.js` checks the lessons (the model solution passes, the start and the wrong ones don't) in a small Emkay in Python, `tools/learn_emkay.py` |

### Adding a block

1. Write `blocks/<category>/<block>.js`. It registers itself:

   ```js
   EmkayBlocks.block({
     type: "emkay_wave",                  // emkay_<file name>
     json: (t) => ({                      // Blockly's JSON, without colour and tooltip
       message0: `${t("label")} %1`,
       args0: [{ type: "field_number", name: "TIMES", value: 3 }],
       previousStatement: null, nextStatement: null,
     }),
     python: (block, gen, ctx, Order) =>  // the Python it becomes
       `self.wave(${Number(block.getFieldValue("TIMES"))})\n`,
   });
   ```

   A block that is a small Python function – most are – gives `fn` instead of
   `python`: `{kind: "value" | "do", inputs: [{key, input | field, type, default}],
   code, packages}` (see `blocks/house/from_the_web.js`). Its Python is then a
   function in the skill, *Edit the block* works on it, and it is in
   `library.json` for Emkay Code.

   `t("label")` is the text `blocks.wave.label`; the tooltip is
   `blocks.wave.tip`. A block whose TEXT field is something Emkay says or
   hears sets `text: true` and uses `ctx.dialog(…)` – see `blocks/speak/say.js`.
   `ctx.need(key, code)` adds an import or a helper at the top of the skill.
2. Add it to its category in `blocks/index.json`.
3. Add its texts: `locale/en-US/blocks.wave.label.dialog` and
   `blocks.wave.tip.dialog`, and in the other languages you can – a missing
   one falls back to English.
4. `node tools/check.js` – it checks every block has its file, its texts and
   valid JSON, and that the examples still make skills that answer.

### Adding a language

Add a folder `locale/<lang>/` (as in Emkay: `da-dk`, `pt-br` …) with the
`.dialog` files; `node tools/build.js` tells what is still missing. Blockly's
own blocks are translated by Blockly (`vendor/blockly/msg/`).

## Run it on your own computer

```sh
node tools/build.js
python3 -m http.server 8000
```

and open <http://localhost:8000>. Emkay allows a page on `localhost` to
drive it, so *Try it* works there too.

## Questions and ideas

Ask, share an idea or show what you made in [Emkay Dev](https://github.com/orgs/emkay-voice/discussions/categories/emkay-dev) in Emkay's discussions – reading needs no account. Something that doesn't work goes in this repo's [issues](https://github.com/emkay-voice/blocks/issues).

## License

Apache-2.0. Blockly: Apache-2.0 (`vendor/blockly/LICENSE`).
