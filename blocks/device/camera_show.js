// Take a picture and show it: the device's camera (ovos.phal.camera.get, as
// ovos-PHAL-plugin-camera answers it; in Emkay ovos-phal-plugin-browser, a JPEG).
// The picture goes to the screen as a data: URI. No camera, or no to the
// browser's question: nothing is shown.
EmkayBlocks.block({
  type: "emkay_camera_show",
  json: (t) => ({
    message0: t("label"),
    previousStatement: null,
    nextStatement: null,
  }),
  fn: {
    kind: "do",
    inputs: [],
    code: `"""Take a picture with the device's camera and show it on the screen."""
from ovos_bus_client.message import Message
answer = skill.bus.wait_for_response(Message("ovos.phal.camera.get"), "ovos.phal.camera.get.response", timeout=15)
frame = answer.data.get("b64_frame") if answer else None
if frame:
    # as gui.show_image does – which only takes a file or an http address, not a data: URI
    skill.gui["image"], skill.gui["title"], skill.gui["caption"] = f"data:image/jpeg;base64,{frame}", None, None
    skill.gui["fill"], skill.gui["background_color"] = "PreserveAspectFit", None
    skill.gui.show_page("SYSTEM_ImageFrame", override_idle=30)`,
  },
});
