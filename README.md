# Emkay Blocks

Make an OpenVoiceOS skill from blocks, like Scratch – and hear
[Emkay](https://emkay.ai) answer it a second later. For kids, a school
class, a parent and a kid making a "good morning" skill together, or anyone
who would never open VS Code. Nothing to install.

**Early alpha** – see [emkay-voice/emkay#134](https://github.com/emkay-voice/emkay/issues/134).

- **Blocks** – *When someone says* … *say*, *ask*, *show on the screen*,
  *days until*, *remember* … plus if, repeat, numbers, text and variables.
  Built on [Blockly](https://blockly.com) (Apache-2.0, Raspberry Pi
  Foundation), vendored in `vendor/blockly/` – nothing is loaded from
  anyone else.
- **A normal skill comes out** – not a "blocks runtime": the blocks become
  `__init__.py`, `locale/<lang>/*.intent` and `*.dialog`, `pyproject.toml`
  and golden utterances. It runs on any OpenVoiceOS, and the store can't tell
  it from a hand-written one. The blocks go along as `blocks.json`, so the
  skill can be opened as blocks again.
- **Languages the OVOS way** – what Emkay hears and says is kept per
  language and becomes `.intent`/`.dialog` files, never Python. *Translate
  from English* uses Emkay's own translation, on the device.
- **Emkay next to the blocks** – *Try it* puts the skill into Emkay
  (app.emkay.ai with `?dev`, the same bridge as [Emkay Dev](https://dev.emkay.ai)),
  and it reloads as you change the blocks.
- **The code** – the side's *The code* tab shows the Python as you snap
  blocks together. Want more? Take the skill to Emkay Dev; once you change
  the Python you've graduated, and that's fine.

Emkay Blocks is its own part of the Emkay ecosystem, next to Emkay Dev, and
shares its machinery.

| What | Where |
|---|---|
| The page | `index.html`, `app.js`, `texts.js` (every text by language, English as the fallback) |
| The Emkay blocks and their Python | `blocks.js` |
| Blocks → skill | `generator.js` |
| Emkay next to the blocks | `emkay.js` (Emkay's side: `web/dev.js` in emkay-voice/emkay) |
| Download skill | `zip.js` |
| Examples | `examples/` |
| Checks | `tools/check.js` makes a skill from every example with the same files the page uses; `tools/load_check.py` loads it with ovos-workshop and runs it |

## Run it on your own computer

```sh
python3 -m http.server 8000
```

and open <http://localhost:8000>. Emkay allows a page on `localhost` to
drive it.

## License

Apache-2.0. Blockly: Apache-2.0 (`vendor/blockly/LICENSE`).
