// What the phone and the PC say to each other: the other half of src/faristol/phone/protocol.py. docs/PHONE.md explains the whole.
// No page, no storage and no texts here, so that Node can test it.

export const UP = "faristol-1:up", DOWN = "faristol-1:down";
export const VERSION = 1, MAX_JSON = 8_000_000;
const utf8 = new TextEncoder();

/** why: "damaged" (not a whole message), "key" (sealed with another key), "version" */
export class BadMessage extends Error {
  constructor(why) { super(why); this.why = why; }
}

export function b64(bytes) {
  let text = "";
  for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(text).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

export function unb64(text) {
  if (!/^[\w-]*$/.test(text) || text.length % 4 === 1) throw new BadMessage("damaged");
  return Uint8Array.from(atob(text.replaceAll("-", "+").replaceAll("_", "/")), c => c.charCodeAt(0));
}

// ---- sealing ----

const importKey = (key, use) => crypto.subtle.importKey("raw", unb64(key), "AES-GCM", false, [use]);
const how = (iv, way) => ({ name: "AES-GCM", iv, additionalData: utf8.encode(way) });

async function through(bytes, stream, limit = Infinity) {
  const parts = [], reader = new Blob([bytes]).stream().pipeThrough(stream).getReader();
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if ((size += value.length) > limit) { reader.cancel().catch(() => {}); throw new BadMessage("damaged"); }
    parts.push(value);
  }
  return new Uint8Array(await new Blob(parts).arrayBuffer());
}

function native(name) {                  // null on phones that cannot (un)pack "deflate-raw"
  try { return new globalThis[name]("deflate-raw"); } catch { return null; }
}

export async function seal(key, body, way, iv = crypto.getRandomValues(new Uint8Array(12))) {
  let raw = utf8.encode(JSON.stringify(body)), flag = 0;
  const packer = native("CompressionStream");
  if (packer) { raw = await through(raw, packer); flag = 1; }
  const plain = new Uint8Array(raw.length + 1);
  plain[0] = flag;
  plain.set(raw, 1);
  const sealed = new Uint8Array(await crypto.subtle.encrypt(how(iv, way), await importKey(key, "encrypt"), plain));
  const out = new Uint8Array(12 + sealed.length);
  out.set(iv);
  out.set(sealed, 12);
  return b64(out);
}

export async function unseal(key, text, way) {
  const data = unb64(text.trim());
  if (data.length < 30) throw new BadMessage("damaged");
  let plain;
  try {
    plain = new Uint8Array(await crypto.subtle.decrypt(how(data.subarray(0, 12), way), await importKey(key, "decrypt"), data.subarray(12)));
  } catch { throw new BadMessage("key"); }
  let raw = plain.subarray(1);
  try {
    if (plain[0] === 1) {
      const unpacker = native("DecompressionStream");
      raw = unpacker ? await through(raw, unpacker, MAX_JSON) : inflate(raw, MAX_JSON);
    }
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(raw));
  } catch { throw new BadMessage("damaged"); }
}

/** Raw inflate (RFC 1951), only for phones without DecompressionStream. */
export function inflate(src, limit = MAX_JSON) {
  let at = 0, hold = 0, held = 0, out = new Uint8Array(Math.max(1024, src.length * 6)), size = 0;
  const bits = n => {
    while (held < n) {
      if (at >= src.length) throw new BadMessage("damaged");
      hold |= src[at++] << held; held += 8;
    }
    const value = hold & ((1 << n) - 1);
    hold >>>= n; held -= n;
    return value;
  };
  const room = n => {
    if (size + n > limit) throw new BadMessage("damaged");
    if (size + n > out.length) { const more = new Uint8Array(Math.max(size + n, out.length * 2)); more.set(out); out = more; }
  };
  const table = lengths => {                                    // canonical Huffman: how many codes of each length, and the symbols in order
    const count = new Uint16Array(16), start = new Uint16Array(16), symbols = new Uint16Array(lengths.length);
    for (const l of lengths) count[l]++;
    count[0] = 0;
    for (let i = 1; i < 16; i++) start[i] = start[i - 1] + count[i - 1];
    lengths.forEach((l, s) => { if (l) symbols[start[l]++] = s; });
    return { count, symbols };
  };
  const symbol = ({ count, symbols }) => {
    let code = 0, first = 0, index = 0;
    for (let l = 1; l < 16; l++) {
      code |= bits(1);
      if (code - count[l] < first) return symbols[index + code - first];
      index += count[l]; first = (first + count[l]) << 1; code <<= 1;
    }
    throw new BadMessage("damaged");
  };
  const LENGTH = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
  const FAR = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
  const lengthBits = i => (i < 8 || i === 28 ? 0 : (i >> 2) - 1), farBits = i => (i < 4 ? 0 : (i >> 1) - 1);
  for (let last = 0; !last;) {
    last = bits(1);
    const kind = bits(2);
    if (kind === 0) {
      hold = held = 0;
      const n = src[at] | src[at + 1] << 8;
      at += 4;
      if (at + n > src.length || at > src.length) throw new BadMessage("damaged");
      room(n); out.set(src.subarray(at, at + n), size); at += n; size += n;
      continue;
    }
    let codes, fars;
    if (kind === 1) {
      codes = table(Array.from({ length: 288 }, (_, i) => (i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8)));
      fars = table(Array(30).fill(5));
    } else if (kind === 2) {
      const nCodes = bits(5) + 257, nFars = bits(5) + 1, nOrder = bits(4) + 4, small = Array(19).fill(0), all = [];
      for (let i = 0; i < nOrder; i++) small[[16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15][i]] = bits(3);
      const lengths = table(small);
      while (all.length < nCodes + nFars) {
        const s = symbol(lengths);
        if (s < 16) all.push(s);
        else {
          const value = s === 16 ? all.at(-1) ?? 0 : 0;
          for (let n = s === 16 ? 3 + bits(2) : s === 17 ? 3 + bits(3) : 11 + bits(7); n; n--) all.push(value);
        }
      }
      codes = table(all.slice(0, nCodes)); fars = table(all.slice(nCodes, nCodes + nFars));
    } else throw new BadMessage("damaged");
    for (;;) {
      const s = symbol(codes);
      if (s === 256) break;
      if (s < 256) { room(1); out[size++] = s; continue; }
      const n = LENGTH[s - 257] + bits(lengthBits(s - 257)), f = symbol(fars), back = FAR[f] + bits(farBits(f));
      if (!(n > 0) || !(back <= size)) throw new BadMessage("damaged");
      room(n);
      for (let i = 0; i < n; i++, size++) out[size] = out[size - back];
    }
  }
  return out.subarray(0, size);
}

// ---- pairing ----

/** Only this network: a code from somewhere else must not send the names out of it. */
export function isLocal(address) {
  const m = /^([a-z0-9.-]{1,80}):(\d{1,5})$/i.exec(address);
  if (!m || +m[2] < 1 || +m[2] > 65535) return false;
  const host = m[1].toLowerCase();
  if (host === "localhost" || /^[a-z0-9-]+\.local$/.test(host)) return true;
  const n = /^\d{1,3}(\.\d{1,3}){3}$/.test(host) ? host.split(".").map(Number) : [];
  return n.length === 4 && n.every(x => x < 256) &&
    (n[0] === 10 || n[0] === 127 || n[0] === 192 && n[1] === 168 || n[0] === 172 && n[1] >= 16 && n[1] <= 31);
}

export function readPairing(text) {
  let body;
  try { body = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(unb64(text))); } catch { throw new BadMessage("damaged"); }
  if (body?.v > VERSION) throw new BadMessage("version");
  const u = Array.isArray(body?.u) ? body.u.filter(a => typeof a === "string" && isLocal(a)).slice(0, 6) : [];
  if (body?.v !== VERSION || typeof body.k !== "string" || !/^[\w-]{22}$/.test(body.k) || !u.length) throw new BadMessage("damaged");
  return { k: body.k, u, l: typeof body.l === "string" ? body.l : "ca" };
}

// ---- lists ----

/** Same rule as core/attendance.py: lower case, no accents, anything but a-z0-9 is one space; "l·l" is "ll". */
export function fold(text) {
  return text.replaceAll("·", "").toLowerCase().replaceAll("ß", "ss").normalize("NFKD").replace(/\p{M}/gu, "").replace(/[^a-z0-9]+/g, " ").trim();
}

export async function listId(day, act, title) {
  const hash = await crypto.subtle.digest("SHA-256", utf8.encode(`${day}|${act ? 1 : 0}|${fold(title)}`));
  return Array.from(new Uint8Array(hash, 0, 6), b => b.toString(16).padStart(2, "0")).join("");
}

export const isDay = d => typeof d === "string" && /^\d{4}-\d\d-\d\d$/.test(d) && !Number.isNaN(Date.parse(d)) && new Date(d).toISOString().slice(0, 10) === d;
const isTime = n => Number.isSafeInteger(n) && n >= 0;
const isStatus = s => s === "p" || s === "j" || s === "a" || s === "";
const string = (v, limit) => (typeof v === "string" ? Array.from(v).slice(0, limit).join("") : "");

/** A list from outside, checked; null if it is not one. */
export function cleanList(x) {
  if (!x || typeof x !== "object" || !/^[0-9a-f]{12}$/.test(x.id) || !isDay(x.day)) return null;
  const m = {};
  for (const [id, v] of Object.entries(x.m ?? {})) if (Array.isArray(v) && isStatus(v[0]) && isTime(v[1]) && id !== "__proto__") m[id] = [v[0], v[1]];
  const g = (Array.isArray(x.g) ? x.g : []).filter(v => Array.isArray(v) && typeof v[0] === "string" && isStatus(v[2]) && isTime(v[3]))
    .map(v => [v[0], string(v[1], 80), v[2], v[3]]);
  return { id: x.id, day: x.day, act: x.act ? 1 : 0, title: string(x.title, 80), who: string(x.who, 40), c: isTime(x.c) ? x.c : 0, del: isTime(x.del) ? x.del : 0, m, g };
}

export function cleanAnswer(x) {
  if (x?.v !== VERSION) throw new BadMessage(x?.v > VERSION ? "version" : "damaged");
  const list = v => (Array.isArray(v) ? v : []);
  return {
    t: isTime(x.t) ? x.t : 0,
    people: list(x.people).filter(p => Array.isArray(p) && typeof p[0] === "string" && p[0]).map(p => [p[0], string(p[1], 120), string(p[2], 60), string(p[3], 60)]),
    groups: list(x.groups).filter(g => Array.isArray(g) && typeof g[0] === "string" && Array.isArray(g[2])).map(g => [g[0], string(g[1], 120), g[2].filter(i => typeof i === "string")]),
    s: list(x.s).map(cleanList).filter(Boolean),
    ok: list(x.ok).filter(i => typeof i === "string"),
  };
}

export const lastMark = l => Math.max(0, ...Object.values(l.m).map(v => v[1]), ...l.g.map(v => v[3]));
const alive = l => { if (l.del && lastMark(l) > l.del) l.del = 0; return l; };       // whoever marks after deleting wants the list back
const first = (a, b) => (a && b ? (a < b ? a : b) : a || b);

/** Per person the newest mark wins. Neither the order nor repeating changes the result. */
export function merge(a, b) {
  const m = { ...a.m }, guests = new Map(a.g.map(v => [v[0], v]));
  for (const [id, v] of Object.entries(b.m)) if (!m[id] || v[1] > m[id][1] || v[1] === m[id][1] && v[0] > m[id][0]) m[id] = v;
  for (const v of b.g) {
    const old = guests.get(v[0]);
    if (!old || v[3] > old[3] || v[3] === old[3] && v[2] + v[1] > old[2] + old[1]) guests.set(v[0], v);
  }
  return alive({
    ...a, title: first(a.title, b.title), who: first(a.who, b.who), c: Math.min(a.c || Infinity, b.c || Infinity) % Infinity || 0,
    del: Math.max(a.del, b.del), m, g: [...guests.values()].sort((x, y) => (x[0] < y[0] ? -1 : 1)),
  });
}

/** Our list after the PC answered with its own copy, and whether everything of ours is in that copy.
 *  t = the PC's clock then: it never stores a mark from the future, so a fast phone adopts the PC's time. */
export function adopt(ours, pc, t, known = () => true) {
  let whole = true;
  const settled = (o, p) => p[1] >= o[1] || p[0] === o[0] && o[1] > t;
  const m = { ...pc.m }, g = new Map(pc.g.map(v => [v[0], v]));
  for (const [id, v] of Object.entries(ours.m)) {
    if (m[id] ? settled(v, m[id]) : !known(id)) { m[id] ??= v; continue; }
    m[id] = v; whole = false;
  }
  for (const v of ours.g) {
    const p = g.get(v[0]);
    if (p && settled([v[2], v[3]], [p[2], p[3]])) continue;
    g.set(v[0], v); whole = false;
  }
  const list = alive({ ...ours, title: pc.title || ours.title, who: pc.who || ours.who, c: first(pc.c, ours.c), del: Math.max(ours.del, pc.del), m, g: [...g.values()] });
  if (!list.del !== !pc.del) whole = false;
  else if (whole) list.del = pc.del;
  return { list, whole };
}

// ---- a file for Excel ----

/** Excel in Spain: semicolons and a BOM for the accents. A cell that starts like a formula must stay text. */
export function csv(rows) {
  const cell = v => {
    let text = String(v ?? "").replace(/[\r\n\t]+/g, " ");
    if (/^\s*[=+\-@|%＝＋－＠]/.test(text)) text = "'" + text;
    return /[";]|^\s|\s$/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
  };
  return "\ufeff" + rows.map(r => r.map(cell).join(";")).join("\r\n") + "\r\n";
}
