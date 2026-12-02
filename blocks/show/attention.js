// Get my attention (emkay-voice/emkay#173): the skill needs you now – a
// reminder while Emkay is behind other windows. It sends ovos.attention, and
// the device does what it can: Emkay shows a notification with the buttons
// when it is hidden, and nothing extra when it is in front. The first button
// brings Emkay to the front, the second ("Later") leaves you where you are.
// One notification per skill: a new one replaces the last. *When I tap … on
// the notification* gets the answer.
//
// The text is a text in each language, like Say …; the buttons are chosen
// from a few pairs, with their words in every Emkay language here, so the
// notification is in the skill's language too.
EmkayBlocks.attentionPython = `ATTENTION_BUTTONS = {
    "done": {"en": "Done", "da": "Færdig", "de": "Erledigt", "nl": "Klaar", "fr": "Fait", "es": "Hecho",
             "it": "Fatto", "pt": "Feito", "ca": "Fet", "gl": "Feito", "eu": "Eginda"},
    "start": {"en": "Start", "da": "Start", "de": "Start", "nl": "Start", "fr": "Commencer", "es": "Empezar",
              "it": "Inizia", "pt": "Começar", "ca": "Comença", "gl": "Comezar", "eu": "Hasi"},
    "later": {"en": "Later", "da": "Senere", "de": "Später", "nl": "Later", "fr": "Plus tard", "es": "Luego",
              "it": "Più tardi", "pt": "Mais tarde", "ca": "Més tard", "gl": "Despois", "eu": "Geroago"},
    "yes": {"en": "Yes", "da": "Ja", "de": "Ja", "nl": "Ja", "fr": "Oui", "es": "Sí",
            "it": "Sì", "pt": "Sim", "ca": "Sí", "gl": "Si", "eu": "Bai"},
    "no": {"en": "No", "da": "Nej", "de": "Nein", "nl": "Nee", "fr": "Non", "es": "No",
           "it": "No", "pt": "Não", "ca": "No", "gl": "Non", "eu": "Ez"},
    "ok": {"en": "OK", "da": "OK", "de": "OK", "nl": "OK", "fr": "OK", "es": "Vale",
           "it": "OK", "pt": "OK", "ca": "D'acord", "gl": "Vale", "eu": "Ados"},
}


def _attention(skill, text, buttons):
    """Ask the device to get the user's attention (ovos.attention), with buttons like "done/later"."""
    from ovos_bus_client.message import Message
    lang = (skill.lang or "en").split("-")[0].lower()
    actions = []
    for n, word in enumerate([w for w in buttons.split("/") if w and w != "none"]):
        words = ATTENTION_BUTTONS.get(word, {})
        action = {"id": "first" if n == 0 else "second", "label": words.get(lang) or words.get("en") or word}
        if n:
            action["focus"] = False                  # the second ("Later") leaves you where you are
        actions.append(action)
    skill.bus.emit(Message("ovos.attention", {"id": f"{skill.skill_id}.attention",
                                              "text": text, "actions": actions}))`;

EmkayBlocks.block({
  type: "emkay_attention",
  text: true,
  json: (t) => ({
    message0: `${t("label")} %1 ${t("buttons")} %2`,
    args0: [{ type: "field_input", name: "TEXT", text: t("default") },
            { type: "field_dropdown", name: "BUTTONS", options: [
              [t("done_later"), "done/later"], [t("start_later"), "start/later"],
              [t("yes_no"), "yes/no"], [t("ok"), "ok"], [t("none"), "none"]] }],
    previousStatement: null,
    nextStatement: null,
  }),
  python: (block, gen, ctx) => {
    ctx.need("emkay_attention", EmkayBlocks.attentionPython);
    const name = ctx.dialog(block, "attention", [block]);
    const data = ctx.data(block, [block]).replace(/^, /, "") || "None";
    return `_attention(self, self.load_lang(lang=self.lang).render_dialog(${ctx.str(name)}, ${data}), ` +
      `${ctx.str(String(block.getFieldValue("BUTTONS") || "none"))})\n`;
  },
});
