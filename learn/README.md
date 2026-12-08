# The Code Teacher – lessons and their tests

*Learn to code* in Emkay Blocks ([#76](https://github.com/emkay-voice/blocks/issues/76)): a problem → you build → Emkay tries it → feedback.
Emkay says the lesson's sentences to *your* skill itself and listens for what it answers – you program the assistant
that teaches you, and hear the result at once.

This folder is the part that isn't Blockly, so Emkay Code can use the same lessons and runner for "let's do the same in code":

| | |
|---|---|
| `index.json` | the lessons, in order |
| `lessons/<id>.json` | a lesson – data, not code |
| `runner.js` | runs a lesson's tests (in the page, in Node, later in Emkay Code) |

In Blocks, `learn.js` is the card, the toolbox of the step and the way a sentence reaches Emkay (the dev bridge);
in CI, `tools/learn_check.js` runs the same runner against a small Emkay in Python (`tools/learn_emkay.py`, ovos-workshop).

## A lesson

```json
{
 "learnLesson": 1,
 "id": "say",
 "icon": "🗣️",
 "langs": ["da-DK", "en-US"],
 "toolbox": ["when_said", "sentence", "say"],
 "start": { …Blockly's saved workspace… },
 "tests": [ … ],
 "mistakes": [ … ],
 "hints": ["hint_1", "hint_2", "hint_3"],
 "model": { …the solution, as blocks… },
 "wrong": [ … ]
}
```

- **toolbox** – only the blocks of this step (blocks/index.json's names), so it isn't overwhelming.
- **start** – the blocks the lesson starts with: empty, or half done ("fix the mistake", "finish it").
- **hints** – the hint ladder: a small nudge → which block → almost the answer. The last rung is always
  *Show me how*: Emkay builds the **model** solution block by block (teacher.js), and then you get your own blocks back.
- **myBlocks** – blocks of your own the lesson starts with (as in a saved skill; `"@name"` for their names).
- **toolbox** may offer a whole category: `"category:variables"`, `"category:my"`.
- **model** – the solution. *Show me how* builds it, and CI checks that it passes the lesson's own tests.
- **wrong** – solutions that must fail, each with the feedback it should give (`{why, feedback, blocks}`) –
  so the tests and the feedback are tested too.

Every text is in `locale/<lang>/learn.<id>.<key>.dialog`, translated like the rest of Blocks. In the lesson,
`"@heard"` is the text `learn.<id>.heard` in the lesson's language – as a block's text, a sentence to say, or
something to listen for. A lesson always has `title`, `goal`, `problem`, `done` and a `test_<id>` per test
(what the test checks, shown with ○ ✓ ✗). Texts may use `*…*` for a block's name, and `{said}`, `{heard}`
for what was said to the skill and what it answered (`{times}` in `fail_same`). A variable's name in the blocks may be `"@var"` too. The Code Teacher's own texts are `learn.ui.*`.

## Tests

Each test checks one thing, and says what failed (`fail`) – never the solution. They are run in order, and the
first that fails is what Emkay says.

| Test | Example |
|---|---|
| a sentence → an answer | `{"id": "answers", "say": "@heard", "expect": {"contains": "@expect"}, "fail": "fail_answers", "fail_nobody": "fail_nobody"}` |
| the same again and again | `{"say": "@roll", "repeat": 6, "expect": {"number": {"min": 1, "max": 6}}, "distinct": 2, "fail_same": "fail_same"}` |
| a conversation | `{"conversation": [{"say": "@start", "expect": {"said": true}}, {"say": "@name", "expect": false}, {"say": "@who", "expect": {"contains": "@name"}}]}` |
| time passing | `{"conversation": [{"say": "@start", "expect": {"said": true}}, {"wait": 65, "expect": {"contains": "@ready"}, "fail": "fail_later"}]}` |
| the clock at a moment | `{"conversation": [{"at": {"time": "08:00", "date": "24-12"}, "expect": {"contains": "@xmas_word"}, "fail_silent": "fail_silent"}]}` |
| the blocks | `{"blocks": {"inside": {"block": "say", "in": "when_said"}}, "fail": "fail_inside"}` |

**What is listened for** (`expect`): `contains` (a text or a list of texts, whole words, without case and
punctuation – a pattern, not one exact answer), `all` (every one of them), `number` (`min`, `max`), `numbers`
(exactly these numbers, in this order), `said` (something, or nothing), `lines` (`min`, `max` – how many things were said), `not`.
`expect: false` in a conversation is only said – an answer to the skill's question. A turn `{"wait": 65, "expect": …}`
lets time pass instead (a timer: in CI the timers due by then go off at once). `fail_silent` on a turn is said when
nothing was said there (the *else* of an *if* that isn't there). A turn `{"at": {"time": "07:00", "date": "24-12"}}`
sets the clock to that moment (*every day at*, *on a date*): what the skill set for then goes off at once, and the skill's
`now_local()` says it's that day – in Emkay through its python op (`clockPython()`), in CI in the small Emkay.
`{"said": false}` expects nothing at all (not on the 23rd).

When nobody answers, or another skill does, Emkay says so (`learn.ui.nobody`, `learn.ui.other`), followed by the
test's `fail_nobody` when it has one ("Does your *When someone says* block say …?").

**The blocks** (from Blockly's saved JSON – no Blockly needed): `uses` (each of these blocks is there), `lacks` (none of them is),
`inside` (every one of them is inside that block), `outside` (at least one isn't), `has` (at least one is), `usesAny`, `count` (`block`, `min`, `max`),
`max` (blocks in all), `variable` (a variable is used). In Emkay Code these are skipped – there the Python is checked instead.

**The Python** (only in Emkay Code; skipped in Blocks):

| Test | Example |
|---|---|
| the code | `{"code": {"file": "{module}/__init__.py", "has": ["^\\s*if\\b"]}, "fail": "fail_if"}` – patterns in a file |
| a hidden check in Python | `{"python": "from {module}.die import roll\ndef check(): …", "fails": {"out": "fail_out"}, "fail": "fail_error"}` – `check()` runs where the skill runs; `"ok"` or a word that picks the feedback |
| your own tests | `{"pytest": {"mutants": [{"file": "{module}/die.py", "text": "…"}], "fail_mutant": "fail_seven"}}` – pytest passes on your code and fails on each mutant |
| golden utterances | `{"golden": {"min": 2, "fail_few": "fail_few", "fail_reach": "fail_reach"}}` – the sentences in `test/end2end/` reach your skill |

A lesson with `"track": "code"` is only in Emkay Code (functions, golden utterances, pytest, dictionaries): it has
`codeFiles` (the start), `codeModel` and `codeWrong` instead of blocks; `{module}`, `{class}`, `{skill_id}` and
`{lang}` in its files are filled in.

A lesson with `"track": "blocks"` is only in Blocks: the projects (`project_*`), where the child decides what is said
and the tests only check what the task asks for (at least three things, three questions, 0 points for *don't know*).

**Known mistakes** (`mistakes`) are checks of the blocks that, when they hold, are what is said instead of the first
failed test: `{"id": "say_outside", "blocks": {"outside": {"block": "say", "in": "when_said"}}, "text": "mistake_outside"}`.
In the page they are checked first – so they're said at once, without waiting for Emkay.

## Running the runner yourself

```js
const result = await EmkayLearn.run(lesson, {
  ask: async (sentence) => ({ spoken: ["…"], yours: true, who: "<skill id>" }),   // a sentence to Emkay
  blocks,               // the blocks, as Blockly saves them (leave out: the checks of the blocks are skipped)
  text: (key) => …,     // the lesson's texts: learn.<id>.<key> in its language
  ui: (key) => …,       // the shared texts: learn.ui.<key>
});
// {ok, results: [{id, kind, ok, skipped, said, heard, who, feedback}], feedback, feedbackKey, mistake}
```

## In Emkay Code

The same lessons are solved in Python in Emkay Code (*Emkay: Learn to code…*, emkay-voice/code#22), with the same
runner (a copy of `runner.js` there). CI puts what it needs on blocks.emkay.ai/learn/ (`tools/learn_skills.js`):

- `skills.json` – each lesson's start and model solution as the skill the blocks make, in each of its languages
  (`codeStart` when a lesson has one: lesson 1 starts from nothing in Blocks, but from a skill that says *Hi!* in Python)
- `texts.json` – the `learn.*` texts

There, the checks of the blocks are skipped (no `blocks` given), and `variant: "code"` makes the runner use a
lesson's `code_<key>` text where there is one – the task, the hints and the feedback in Python terms ("the *.dialog*
file", "*if self.answer == "blue":*"). `listener()` turns what Emkay's dev bridge brings (its bus and *what happened*)
into `ask()` and `wait()` – the same in Blocks and in Emkay Code.

## CI

```
npm i --no-save blockly@$(cat vendor/blockly/VERSION) && pip install ovos-workshop
node tools/build.js && node tools/learn_check.js
```

`pip install pytest` too, for the lessons on your own tests. For each lesson and language: its texts are there, its toolbox is made of real blocks and has all the model's blocks,
the model solution passes, the start blocks don't, and each wrong solution fails with its own feedback – and the same
for Emkay Code (no blocks, the `code_` texts): the model passes, the start doesn't, and each `codeWrong` fails with its own feedback.
