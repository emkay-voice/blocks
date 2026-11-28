// Something to read: texts Emkay reads aloud (emkay-voice/blocks#11) – a
// provider for ovos-common-reading-pipeline-plugin, as Something to play is
// for OCP. "Tell me a story", "tell me a story from <its name>" or "read
// <a title>": the reading pipeline asks every provider what it has, and
// reads the best one, a sentence at a time, with pause and continue.
//
// Its name (and other names for it, separated by commas) is kept per
// language and becomes collection_<n>.voc; each text becomes read_<n>_<m>.txt
// per language: the title on the first line, then a paragraph a line. The
// skill answers in the languages it has texts in – it never translates.
(function () {
  // the words for each kind of text, per language: what the pipeline listens
  // for ("tell me a poem"); "story" it knows already, in its own languages
  const KINDS = {
    story: {
      en: ["story", "stories", "tale", "tales", "fairy tale", "fairy tales", "bedtime story", "bedtime stories"],
      da: ["historie", "historien", "historier", "eventyr", "eventyret", "godnathistorie", "godnathistorien"],
      de: ["geschichte", "geschichten", "märchen", "gutenachtgeschichte"],
      nl: ["verhaal", "verhalen", "verhaaltje", "sprookje", "sprookjes", "bedverhaaltje"],
      fr: ["histoire", "histoires", "conte", "contes"],
      es: ["historia", "historias", "cuento", "cuentos"],
      it: ["storia", "storie", "favola", "favole", "fiaba", "fiabe"],
      pt: ["história", "histórias", "conto", "contos"],
      ca: ["història", "històries", "conte", "contes"],
      gl: ["historia", "historias", "conto", "contos"],
      eu: ["istorioa", "istorio", "ipuina", "ipuin"],
    },
    poem: {
      en: ["poem", "poems", "rhyme", "rhymes", "verse"],
      da: ["digt", "digtet", "digte", "rim", "remse", "remsen"],
      de: ["gedicht", "gedichte", "reim", "reime"],
      nl: ["gedicht", "gedichten", "versje", "rijmpje"],
      fr: ["poème", "poèmes", "poésie", "comptine"],
      es: ["poema", "poemas", "poesía", "rima"],
      it: ["poesia", "poesie", "filastrocca", "rima"],
      pt: ["poema", "poemas", "poesia", "rima"],
      ca: ["poema", "poemes", "poesia", "rima"],
      gl: ["poema", "poemas", "poesía", "rima"],
      eu: ["poema", "olerkia", "olerki", "bertsoa"],
    },
    article: {
      en: ["article", "articles", "text", "post"],
      da: ["artikel", "artiklen", "artikler", "tekst", "teksten"],
      de: ["artikel", "text", "beitrag"],
      nl: ["artikel", "artikelen", "tekst", "stuk"],
      fr: ["article", "articles", "texte"],
      es: ["artículo", "artículos", "texto"],
      it: ["articolo", "articoli", "testo"],
      pt: ["artigo", "artigos", "texto"],
      ca: ["article", "articles", "text"],
      gl: ["artigo", "artigos", "texto"],
      eu: ["artikulua", "testua"],
    },
  };
  // what to say for one, per language: the skill's example sentences
  const ASK = {
    en: { story: "tell me a story from {c}", poem: "read me a poem from {c}", article: "read me an article from {c}" },
    da: { story: "fortæl mig en historie fra {c}", poem: "læs et digt fra {c}", article: "læs en artikel fra {c}" },
    de: { story: "erzähl mir eine geschichte aus {c}", poem: "lies mir ein gedicht aus {c} vor", article: "lies mir einen artikel aus {c} vor" },
    nl: { story: "vertel me een verhaal uit {c}", poem: "lees me een gedicht uit {c} voor", article: "lees me een artikel uit {c} voor" },
    fr: { story: "raconte-moi une histoire de {c}", poem: "lis-moi un poème de {c}", article: "lis-moi un article de {c}" },
    es: { story: "cuéntame una historia de {c}", poem: "léeme un poema de {c}", article: "léeme un artículo de {c}" },
    it: { story: "raccontami una storia di {c}", poem: "leggimi una poesia di {c}", article: "leggimi un articolo di {c}" },
    pt: { story: "conta-me uma história de {c}", poem: "lê-me um poema de {c}", article: "lê-me um artigo de {c}" },
    ca: { story: "explica'm una història de {c}", poem: "llegeix-me un poema de {c}", article: "llegeix-me un article de {c}" },
    gl: { story: "cóntame unha historia de {c}", poem: "léme un poema de {c}", article: "léme un artigo de {c}" },
    eu: { story: "kontatu {c}-ren istorio bat", poem: "irakurri {c}-ren poema bat", article: "irakurri {c}-ren artikulu bat" },
  };
  const primary = (lang) => String(lang).split("-")[0].toLowerCase();
  const byLang = (table, lang) => table[primary(lang)] || table.en;
  const words = (s) => String(s || "").split(",").map((w) => w.trim()).filter(Boolean);

  EmkayBlocks.block({
    type: "emkay_read",
    text: true,
    json: (t) => ({
      message0: `${t("label")} %1`,
      args0: [{ type: "field_input", name: "TEXT", text: t("default") }],
      message1: `${t("kind")} %1`,
      args1: [{ type: "field_dropdown", name: "KIND", options: [[t("story"), "story"], [t("poem"), "poem"], [t("article"), "article"]] }],
      message2: "%1",
      args2: [{ type: "input_statement", name: "TEXTS", check: "read_text" }],
    }),
    python: () => "",
    toolbox: { inputs: { TEXTS: { block: { type: "emkay_read_text", inputs: { PARAGRAPHS: { block: { type: "emkay_paragraph" } } } } } } },
    skill: {
      build(list, k) {
        const lists = {}, examples = {}, rows = [];
        list.forEach((b, i) => {
          const n = i + 1, kind = b.getFieldValue("KIND") || "story";
          const names = k.texts(b);
          const voc = `collection_${n}.voc`;
          lists[voc] = Object.fromEntries(k.langs.map((l) => [l, words(names[l])]));
          lists[`content_type_${n}.voc`] = Object.fromEntries(k.langs.map((l) => [l, byLang(KINDS[kind], l)]));
          const texts = k.chain(b, "TEXTS");
          if (!texts.length) k.problems.push({ key: "ui.problem.read" });
          const files = texts.map((tb, j) => {
            const file = `read_${n}_${j + 1}.txt`;
            const paragraphs = k.chain(tb, "PARAGRAPHS");
            lists[file] = Object.fromEntries(k.langs.map((l) => {
              const title = (k.texts(tb)[l] || "").trim();
              const lines = paragraphs.map((p) => (k.texts(p)[l] || "").replace(/\s+/g, " ").trim()).filter(Boolean);
              return [l, title && lines.length ? [title, ...lines] : []];
            }));
            return file;
          });
          for (const l of k.langs) {
            const name = words(names[l])[0];
            if (name) (examples[l] = examples[l] || []).push(byLang(ASK, l)[kind].replace("{c}", name));
          }
          rows.push(`    (${JSON.stringify(`collection_${n}`)}, ${JSON.stringify(kind)}, ${JSON.stringify(`content_type_${n}`)}, [${files.map((f) => JSON.stringify(f)).join(", ")}]),`);
        });
        k.need("alike", `def _alike(a, b):
    """How alike two sentences are, 0..1."""
    words = lambda s: " ".join("".join(c if c.isalnum() else " " for c in (s or "").lower()).split())
    return SequenceMatcher(None, words(a), words(b)).ratio()`);
        k.need("import_sequencematcher", "from difflib import SequenceMatcher");
        return {
          imports: ["import random", "from pathlib import Path", "from ovos_bus_client.message import Message"],
          top: [`#: what there is to read: (its names, the kind of text, the words for that kind,
#: the texts) – the files are in locale/<language>/, a text is its title on the
#: first line and then a paragraph a line
READING = [
${rows.join("\n")}
]`],
          lists, examples,
          initialize: [
            "# something to read: the reading pipeline (ovos-common-reading-pipeline-plugin) asks us",
            'self.add_event("ovos.common_reading.search", self._read_search)',
            'self.add_event(f"ovos.common_reading.fetch_content.{self.skill_id}", self._read_fetch)',
            'self.add_event("ovos.common_reading.ping", self._read_ping)',
            'self.add_event("ovos.common_reading.vocabulary.get", self._read_vocabulary)',
            "self._read_vocabulary()",
          ],
          members: [`    def _lines(self, name, lang):
        """The lines of one of our files in a language, or [] when there is none in it."""
        lang = (lang or self.lang).lower().replace("_", "-")
        folders = sorted((Path(__file__).parent / "locale").iterdir(), key=lambda f: f.name.lower() != lang)
        for folder in folders:   # the language itself first, then another of its kind (pt-BR, pt-PT)
            path = folder / name
            if folder.name.split("-")[0].lower() == lang.split("-")[0] and path.exists():
                return [line.strip() for line in path.read_text(encoding="utf-8").splitlines() if line.strip()]
        return []`,
          `    def _readings(self, lang):
        """What we have to read in a language: [(names, kind, words, [(file, title, paragraphs)])]."""
        out = []
        for names, kind, words, files in READING:
            texts = [(f, lines[0], lines[1:]) for f in files for lines in [self._lines(f, lang)] if len(lines) > 1]
            if texts:
                out.append((self._lines(f"{names}.voc", lang), kind, self._lines(f"{words}.voc", lang), texts))
        return out`,
          `    def _read_search(self, message):
        """Someone wants something read: our best text, if we have one in their language."""
        lang = message.data.get("lang") or self.lang
        hint, kind = message.data.get("collection_hint"), message.data.get("content_type")
        phrase = (message.data.get("phrase") or "").strip()
        found = []
        for names, our_kind, _, texts in self._readings(lang):
            if kind and kind != our_kind:
                continue
            if hint and max([_alike(hint, n) for n in names] or [0]) < 0.85:
                continue
            for file, title, _ in texts:
                # a title asked for: how alike; none ("tell me a story"): any of ours
                sure = _alike(phrase, title) if phrase else (1.0 if hint else 0.9)
                if sure >= 0.6:
                    found.append((sure, file, title, names[0] if names else ""))
        if found:
            top = max(f[0] for f in found)
            sure, file, title, collection = random.choice([f for f in found if f[0] == top])
            self.bus.emit(message.reply("ovos.common_reading.search.response", {
                "skill_id": self.skill_id, "content_id": file, "title": title,
                "collection": collection, "confidence": round(sure, 2)}))`,
          `    def _read_fetch(self, message):
        """The text that was picked, a paragraph at a time."""
        lines = self._lines(message.data.get("content_id", ""), message.data.get("lang"))
        self.bus.emit(message.reply("ovos.common_reading.fetch_content.response", {"paragraphs": lines[1:]}))`,
          `    def _read_ping(self, message):
        """Is anyone there to read? Yes, in the languages we have texts in."""
        readings = self._readings(message.data.get("lang") or self.lang)
        if readings:
            self.bus.emit(message.reply("ovos.common_reading.pong", {
                "skill_id": self.skill_id, "collection": (readings[0][0] or [""])[0]}))`,
          `    def _read_vocabulary(self, message=None):
        """Tell the reading pipeline the words for what we have, in each language we have it in."""
        asked = {str(l).lower().split("-")[0] for l in ((message.data.get("langs") if message else None) or [])}
        for folder in sorted((Path(__file__).parent / "locale").iterdir()):
            lang = folder.name.split("-")[0].lower()
            readings = self._readings(folder.name)
            if not readings or (asked and lang not in asked):
                continue
            data = {"skill_id": self.skill_id, "lang": lang,
                    "content_types": {kind: words for _, kind, words, _ in readings},
                    "collections": [n for names, *_ in readings for n in names],
                    "titles": [title for *_, texts in readings for _, title, _ in texts]}
            self.bus.emit(message.reply("ovos.common_reading.vocabulary", data) if message
                          else Message("ovos.common_reading.vocabulary", data))`,
          `    def shutdown(self):
        """The reading pipeline stops asking us."""
        self.bus.emit(Message("ovos.common_reading.vocabulary", {"skill_id": self.skill_id, "remove": True}))
        super().shutdown()`],
        };
      },
    },
  });
})();
