// My own face (emkay-voice/blocks#101): a face you make – eyes, mouth and
// colours – kept in the skill as a face pack, faces/<name>.json: ovos-gui-web's
// ovos-face/1, a data pack that runs no code (docs/FACE_PACKS.md). *Give Emkay
// my face …* puts it on Emkay. It sits on the Emkay face's frame, so the eyes
// and mouth are where Emkay's are; Emkay's round eyes keep their expressions.
// Blocks shows it as you build it (facepreview.js).
(function () {
  const EYES = ["lens", "block", "visor", "aperture", "mono", "oval", "pixel", "dot"];
  const MOUTHS = ["outline", "solid", "waveform", "bars", "grille", "orb", "none"];
  const COLOURS = ["red", "orange", "yellow", "green", "turquoise", "blue", "purple", "pink", "white"];
  const HEX = { red: "#FF4040", orange: "#FF9A2E", yellow: "#FFE14A", green: "#4CDB6A", turquoise: "#2EE6D6",
    blue: "#4A9BFF", purple: "#A970FF", pink: "#FF6FC8", white: "#F2F2F2" };
  const slug = (s) => String(s || "").toLowerCase().replace(/æ/g, "ae").replace(/ø/g, "oe").replace(/å/g, "aa").normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "my-face";
  const darker = (hex) => "#" + [1, 3, 5].map((i) => Math.floor(parseInt(hex.slice(i, i + 2), 16) * 2 / 5)
    .toString(16).padStart(2, "0")).join("").toUpperCase();

  /** The face pack (ovos-face/1) of a *my own face* block's choices. */
  EmkayBlocks.facePack = ({ name, eyes, mouth, size, eyeColour, mouthColour }) => {
    const eye = HEX[eyeColour] || HEX.blue, lips = HEX[mouthColour] || HEX.white;
    return {
      format: "ovos-face/1",
      name: slug(name),
      title: String(name || "").trim() || "My face",
      author: "Emkay Blocks",
      eyes: eyes === "lens" ? { style: "lens", expressive: true } : (EYES.includes(eyes) ? eyes : "lens"),
      mouth: mouth === "outline" || !MOUTHS.includes(mouth) ? { style: "outline", stroke: 21, lift: 13 } : mouth,
      layout: { full: {
        eyes: [{ x: 127.5, y: 252.5, r: 87.193 }, { x: 352.5, y: 252.5, r: 87.193 }],
        mouth: { x: 240, y: 461.25, w: size === "large" ? 437.5 : 312.5 },
      } },
      box: { x: 0, y: 130, w: 480, h: 470 },
      badge: { shape: "rounded", centre: [240, 310], radius: 320, corner: 120 },
      palette: { eye, eyeDim: darker(eye), accent: eye, led: eye, mouth: lips, matrix: lips },
    };
  };
  EmkayBlocks.facePackSlug = slug;
  /** A *my own face* block's choices. */
  EmkayBlocks.facePackOf = (b) => ({ name: b.getFieldValue("NAME"), eyes: b.getFieldValue("EYES"), mouth: b.getFieldValue("MOUTH"),
    size: b.getFieldValue("SIZE"), eyeColour: b.getFieldValue("EYE_COLOUR"), mouthColour: b.getFieldValue("MOUTH_COLOUR") });

  EmkayBlocks.block({
    type: "emkay_face_pack",
    json: (t) => {
      const colours = COLOURS.map((c) => [t(`c_${c}`), c]);
      return {
        message0: `${t("label")} %1`,
        args0: [{ type: "field_input", name: "NAME", text: t("default") }],
        message1: `${t("eyes")} %1 ${t("mouth")} %2 %3`,
        args1: [
          { type: "field_dropdown", name: "EYES", options: EYES.map((e) => [t(`e_${e}`), e]) },
          { type: "field_dropdown", name: "MOUTH", options: MOUTHS.map((m) => [t(`m_${m}`), m]) },
          { type: "field_dropdown", name: "SIZE", options: [[t("regular"), "regular"], [t("large"), "large"]] },
        ],
        message2: `${t("colours")} %1 ${t("mouth")} %2`,
        args2: [
          { type: "field_dropdown", name: "EYE_COLOUR", options: [...colours.slice(5), ...colours.slice(0, 5)] },
          { type: "field_dropdown", name: "MOUTH_COLOUR", options: [...colours.slice(-1), ...colours.slice(0, -1)] },
        ],
      };
    },
    // a face is kept in the skill, not run: no code where it lies
    python: () => "",
    skill: {
      build(list) {
        const files = {};
        for (const b of list) {
          const pack = EmkayBlocks.facePack(EmkayBlocks.facePackOf(b));
          files[`faces/${pack.name}.json`] = JSON.stringify(pack, null, 1) + "\n";
        }
        return { files };
      },
    },
  });
})();
