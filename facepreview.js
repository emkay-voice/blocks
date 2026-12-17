// The face you build, as you build it (emkay-voice/blocks#101): while a *my
// own face* block is selected, a small card over the blocks draws it – with
// ovos-gui-web's own face (vendor/ovos-gui-web, the screen Emkay has), so it
// is the real face and not a picture of it. Buttons try it: listen, talk and a
// few expressions. Nothing is sent to Emkay; *give Emkay my face* does that.
window.FacePreview = (() => {
  "use strict";

  let lib = null;          // the ovos-gui-web module, loaded the first time it is needed
  let card = null, canvas = null, view = null, controller = null, shownFor = "";
  const TRY = [["happy", "🙂"], ["laughing", "😆"], ["wink", "😉"], ["surprised", "😮"], ["sad", "🙁"], ["sleepy", "😴"]];

  const load = () => (lib ||= import(new URL(vurl("vendor/ovos-gui-web/ovos-gui-web.js"), location.href).href));

  function button(label, title, onclick) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = label;
    b.title = title;
    b.style.cssText = "background:#1b2430;color:#e6edf3;border:1px solid #2c3a4a;border-radius:8px;padding:2px 6px;cursor:pointer;font-size:15px";
    b.onclick = onclick;
    return b;
  }

  function make() {
    card = document.createElement("div");
    card.id = "face-preview";
    card.style.cssText = "position:absolute;right:16px;bottom:16px;z-index:50;width:188px;padding:8px;border-radius:14px;" +
      "background:#0d1116ee;border:1px solid #2c3a4a;box-shadow:0 6px 24px #0008;color:#c7d0dc;font:13px system-ui;display:none";
    const title = document.createElement("div");
    title.style.cssText = "margin:0 2px 6px;font-weight:600";
    title.className = "fp-title";
    canvas = document.createElement("canvas");
    canvas.style.cssText = "display:block;width:172px;height:172px;border-radius:10px;background:#000";
    const row = document.createElement("div");
    row.style.cssText = "display:flex;flex-wrap:wrap;gap:4px;margin-top:6px";
    row.append(
      button("👂", t("ui.face.listen"), () => { controller?.setMode("listening"); later(() => controller?.setMode("rest"), 2000); }),
      button("🗣️", t("ui.face.talk"), () => {
        if (!controller) return;
        controller.setMode("speaking");
        controller.playVisemes([["0", 0.2], ["2", 0.4], ["4", 0.55], ["1", 0.8], ["3", 1.0], ["0", 1.2], ["2", 1.4], ["4", 1.6]]);
        later(() => controller?.setMode("rest"), 1800);
      }),
      ...TRY.map(([name, icon]) => button(icon, t(`blocks.face_expression.${name}`), () => controller?.express(name, 2))));
    card.append(title, canvas, row);
    document.getElementById("blockly").append(card);
  }

  let timer = 0;
  const later = (fn, ms) => { clearTimeout(timer); timer = setTimeout(fn, ms); };

  /** Show (or redraw) the face of a *my own face* block. */
  async function show(block) {
    const pack = EmkayBlocks.facePack(EmkayBlocks.facePackOf(block));
    const key = JSON.stringify(pack);
    if (!card) make();
    card.querySelector(".fp-title").textContent = `${t("ui.face.preview")}: ${pack.title}`;
    card.style.display = "block";
    if (key === shownFor) return;
    shownFor = key;
    try {
      const m = await load();
      const face = await m.buildFace({ preset: pack.name, pack });
      if (key !== shownFor) return;   // changed again meanwhile
      if (!view) {
        controller = new m.FaceController();
        view = new m.FaceView(canvas, controller, face);
        view.idleLife = false;
      } else {
        view.face = face;
        view.sync();
      }
    } catch (e) {
      console.warn("face preview:", e);
      card.querySelector(".fp-title").textContent = `${t("ui.face.preview")}: ${e.message || e}`;
    }
  }

  function hide() {
    if (card) card.style.display = "none";
  }

  /** Follows the workspace: the selected block, or the one being changed. */
  const attached = new WeakSet();
  function attach(workspace) {
    if (!workspace || attached.has(workspace)) return;
    attached.add(workspace);
    workspace.addChangeListener((e) => {
      if (e.isUiEvent && e.type !== Blockly.Events.SELECTED) return;
      const id = e.type === Blockly.Events.SELECTED ? e.newElementId : e.blockId;
      const b = id && workspace.getBlockById(id);
      if (b && b.type === "emkay_face_pack") show(b);
      else if (e.type === Blockly.Events.SELECTED) hide();
    });
  }

  // the page's workspace, if it is there already (app.js also attaches each one it makes)
  if (typeof ws !== "undefined" && ws) attach(ws);
  return { attach, show, hide };
})();
