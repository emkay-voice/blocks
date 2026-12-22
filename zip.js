// A .zip of text files, stored (not compressed) – enough for a skill of a
// few kilobytes, and no library to load. makeZip({"a/b.txt": "text"}) -> Blob
const makeZip = (() => {
  const table = new Uint32Array(256).map((_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc32 = (bytes) => {
    let c = 0xffffffff;
    for (const b of bytes) c = table[(c ^ b) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };

  return (files) => {
    const enc = new TextEncoder();
    const parts = [], central = [];
    let offset = 0;
    const d = new Date();
    const time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
    const date = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    for (const [path, text] of Object.entries(files)) {
      const name = enc.encode(path), data = enc.encode(text), crc = crc32(data);
      const local = new DataView(new ArrayBuffer(30));
      local.setUint32(0, 0x04034b50, true);
      local.setUint16(4, 20, true);
      local.setUint16(6, 0x0800, true);        // names are UTF-8
      local.setUint16(10, time, true);
      local.setUint16(12, date, true);
      local.setUint32(14, crc, true);
      local.setUint32(18, data.length, true);
      local.setUint32(22, data.length, true);
      local.setUint16(26, name.length, true);
      parts.push(local, name, data);
      const c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true);
      c.setUint16(4, 20, true);
      c.setUint16(6, 20, true);
      c.setUint16(8, 0x0800, true);
      c.setUint16(12, time, true);
      c.setUint16(14, date, true);
      c.setUint32(16, crc, true);
      c.setUint32(20, data.length, true);
      c.setUint32(24, data.length, true);
      c.setUint16(28, name.length, true);
      c.setUint32(42, offset, true);
      central.push(c, name);
      offset += 30 + name.length + data.length;
    }
    const size = central.reduce((n, p) => n + p.byteLength, 0);
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true);
    end.setUint16(8, Object.keys(files).length, true);
    end.setUint16(10, Object.keys(files).length, true);
    end.setUint32(12, size, true);
    end.setUint32(16, offset, true);
    return new Blob([...parts, ...central, end], { type: "application/zip" });
  };
})();

// …and reading one: a zip's text files, {path: text} – stored or deflated, as
// Blocks and most zip tools make them (emkay-voice/blocks#8)
/** The zip's text files: {path: text}; with `media`, its sounds and pictures go there too, {path: base64} (#24). */
async function readZip(bytes, media = null) {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let end = bytes.length - 22;
  while (end >= 0 && dv.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new Error("not a zip");
  const count = dv.getUint16(end + 10, true);
  let p = dv.getUint32(end + 16, true);
  const files = {};
  for (let i = 0; i < count; i++) {
    const method = dv.getUint16(p + 10, true), size = dv.getUint32(p + 20, true);
    const nameLen = dv.getUint16(p + 28, true), extra = dv.getUint16(p + 30, true), comment = dv.getUint16(p + 32, true);
    const local = dv.getUint32(p + 42, true);
    const name = new TextDecoder().decode(bytes.subarray(p + 46, p + 46 + nameLen));
    p += 46 + nameLen + extra + comment;
    const isMedia = media && /\.(mp3|wav|ogg|flac|png|jpe?g|gif|webp|svg)$/i.test(name);
    if (name.endsWith("/") || (!isMedia && !/\.(py|json|toml|cfg|txt|csv|tsv|ya?ml|xml|md|intent|dialog|voc|entity|rx|value|word|list|blacklist|qml|jsonl|b64)$/i.test(name))) continue;
    const start = local + 30 + dv.getUint16(local + 26, true) + dv.getUint16(local + 28, true);
    let data = bytes.subarray(start, start + size);
    if (method === 8) data = new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer());
    else if (method !== 0) continue;
    if (isMedia) {
      let bin = "";
      for (let j = 0; j < data.length; j += 0x8000) bin += String.fromCharCode.apply(null, data.subarray(j, j + 0x8000));
      media[name] = btoa(bin);
    } else files[name] = new TextDecoder().decode(data);
  }
  // a repository in one folder (<name>/…, as Blocks and GitHub make them): without it
  const keys = Object.keys(files);
  const tops = new Set(keys.map((f) => f.split("/")[0]));
  if (tops.size === 1 && keys.every((f) => f.includes("/"))) {
    const top = [...tops][0].length + 1;
    if (media) for (const k of Object.keys(media)) {
      if (!k.startsWith([...tops][0] + "/")) continue;
      const v = media[k];
      delete media[k];
      media[k.slice(top)] = v;
    }
    return Object.fromEntries(Object.entries(files).map(([k, v]) => [k.slice(top), v]));
  }
  return files;
}
