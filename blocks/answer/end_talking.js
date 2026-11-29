// End the conversation (#42): what is said next goes to whoever understands
// it, not to the skill's *when we're talking …* first.
EmkayBlocks.block({
  type: "emkay_end_talking",
  json: (t) => ({ message0: t("label"), previousStatement: null, nextStatement: null }),
  python: () => "self.deactivate()\n",
});
