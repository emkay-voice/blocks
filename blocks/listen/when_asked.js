// When someone asks … the answer is …: the skill answers questions (#1) –
// OpenVoiceOS' common query. When someone asks something, OpenVoiceOS asks
// every skill that answers questions whether it knows, and how sure it is,
// and speaks the best answer: yours, Wikipedia's or another skill's. A
// question almost like one of yours finds it too.
//
// Its questions become a .list file per language, its answer a .dialog; all
// of these blocks together become one match_common_query.
EmkayBlocks.block({
  type: "emkay_when_asked",
  text: true,
  json: (t) => ({
    message0: `${t("label")} %1 %2`,
    args0: [{ type: "input_dummy" }, { type: "input_statement", name: "SENTENCES", check: "sentence" }],
    message1: `${t("answer")} %1`,
    args1: [{ type: "field_input", name: "TEXT", text: t("default") }],
  }),
  python: () => "",
  toolbox: { inputs: { SENTENCES: { block: { type: "emkay_sentence" } } } },
  skill: {
    build(list, k) {
      const lists = {}, examples = {}, rows = [];
      list.forEach((b, i) => {
        const questions = k.chain(b, "SENTENCES");
        if (!questions.length) k.problems.push({ key: "ui.problem.no_sentences" });
        const file = `asked_${i + 1}.list`;
        lists[file] = k.lines(questions);
        for (const l of k.langs) (examples[l] = examples[l] || []).push(lists[file][l][0]);
        rows.push(`            (${JSON.stringify(file)}, ${JSON.stringify(k.dialog(b, "answer", [b]))}, ${k.vars([b])}),`);
      });
      return {
        imports: ["from difflib import SequenceMatcher", "from ovos_workshop.decorators import common_query"],
        top: [`def _alike(a, b):
    """How alike two sentences are, 0..1."""
    words = lambda s: " ".join("".join(c if c.isalnum() else " " for c in (s or "").lower()).split())
    return SequenceMatcher(None, words(a), words(b)).ratio()`],
        lists, examples,
        members: [`    @common_query()
    def match_common_query(self, phrase, lang):
        """Someone asked something: (our answer, how sure 0..1), or None if it isn't ours."""
        best, score = None, 0.0
        for questions, answer, data in [
${rows.join("\n")}
        ]:
            path = self.find_resource(questions, lang=lang)
            for question in open(path, encoding="utf-8") if path else []:
                alike = _alike(phrase, question)
                if alike > score:
                    best, score = (answer, data), alike
        if score < 0.75:
            return None
        return self.load_lang(lang=lang).render_dialog(*best), min(score, 0.95)`],
      };
    },
  },
});
