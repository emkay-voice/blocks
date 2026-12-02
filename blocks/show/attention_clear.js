// Take the notification away (emkay-voice/emkay#173): the skill got its
// answer another way – by voice – so the notification from *Get my
// attention* goes again.
EmkayBlocks.block({
  type: "emkay_attention_clear",
  json: (t) => ({ message0: t("label"), previousStatement: null, nextStatement: null }),
  fn: {
    kind: "do",
    inputs: [],
    code: `"""Take this skill's notification away again (ovos.attention.clear)."""
from ovos_bus_client.message import Message
skill.bus.emit(Message("ovos.attention.clear", {"id": f"{skill.skill_id}.attention"}))`,
  },
});
