// Keep the conversation going (#42): what is said next comes to the skill's
// *when we're talking …* first, for a few minutes – after a question of its
// own, or a game. Answering a sentence does this too.
EmkayBlocks.block({
  type: "emkay_keep_talking",
  json: (t) => ({ message0: t("label"), previousStatement: null, nextStatement: null }),
  python: () => "self.activate()\n",
});
