// Everything the phone remembers. localStorage because it writes at once: a tab killed after a tap loses nothing.
// Always read again before writing: every scan of the QR code opens one more tab.
import { adopt, cleanList, fold, lastMark, listId } from "./protocol.js";

const P = "faristol.", LIST = P + "list.", YEAR = 366 * 864e5;
export const MANY = 300;                    // lists per message, as the PC accepts

export class Store {
  constructor(storage = localStorage, clock = Date.now) { this.box = storage; this.clock = clock; }

  get(name) { try { return JSON.parse(this.box.getItem(P + name)); } catch { return null; } }
  set(name, value) { value == null ? this.box.removeItem(P + name) : this.box.setItem(P + name, JSON.stringify(value)); }
  pref(name, value) {
    const all = this.get("prefs") ?? {};
    if (value === undefined) return all[name];
    this.set("prefs", { ...all, [name]: value });
  }

  now() { return this.clock() + (this.pref("offset") ?? 0); }       // the PC's clock, once we have heard it

  // ---- pairing and people ----
  get pair() { return this.get("pair"); }
  get data() { return this.get("data"); }                           // {t, people, groups, gone}

  /** true when it is a PC this phone did not know. Lists are never touched. */
  connect({ k, u, l }) {
    const old = this.pair;
    this.set("pair", { k, u });
    if (!this.pref("lang") || old?.k !== k) this.pref("lang", l);
    if (old?.k !== k) this.pref("last", "");
    return old?.k !== k;
  }

  /** The one that worked last time first. */
  get addresses() {
    const u = this.pair?.u ?? [], last = this.pref("last");
    return u.includes(last) ? [last, ...u.filter(a => a !== last)] : u;
  }

  // ---- lists ----  the wire format plus rev (own changes) and ok (the rev that the PC has)
  list(id) {
    try {
      const raw = JSON.parse(this.box.getItem(LIST + id)), l = cleanList(raw);
      return l && { ...l, rev: raw.rev | 0, ok: raw.ok | 0 };
    } catch { return null; }
  }
  put(l) { this.box.setItem(LIST + l.id, JSON.stringify(l)); return l; }
  drop(id) { this.box.removeItem(LIST + id); }

  every() {
    const all = [];
    for (let i = 0; i < this.box.length; i++) {
      const key = this.box.key(i), l = key.startsWith(LIST) && this.list(key.slice(LIST.length));
      if (l) all.push(l);
    }
    return all.sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : b.act - a.act || b.c - a.c));
  }
  lists() { return this.every().filter(l => !l.del); }
  unsent() { return this.every().filter(l => l.rev !== l.ok); }

  change(id, edit) {
    const l = this.list(id);
    if (!l) return null;
    edit(l, was => Math.max(this.now(), was + 1));                  // newer than what it replaces, even if the clock jumped back
    l.rev++;
    return this.put(l);
  }

  mark(id, status) {                                                // status: {musician id: "p" | "j" | ""}
    return this.change(id, (l, at) => { for (const [who, s] of Object.entries(status)) l.m[who] = [s, at(l.m[who]?.[1] ?? 0)]; });
  }

  guest(id, guest, name, status) {
    return this.change(id, (l, at) => {
      const old = l.g.find(g => g[0] === guest);
      if (old) { old[2] = status; old[3] = at(old[3]); } else l.g.push([guest, name, status, at(0)]);
    });
  }

  /** Opens the list of that day and title, or starts it. Another phone that starts the same one gets the same id. */
  async start(day, act, title, who) {
    title = Array.from(title.replace(/\s+/g, " ").trim()).slice(0, 80).join("").trim();
    const id = await listId(day, act, title), old = this.list(id);
    if (old && !old.del) return { list: old, fresh: false };
    if (old) return { list: this.revive(id, true), fresh: true };
    return { list: this.put({ id, day, act: act ? 1 : 0, title, who: who || "", c: this.now(), del: 0, m: {}, g: [], rev: 1, ok: 0 }), fresh: true };
  }

  remove(id) { return this.change(id, (l, at) => { l.del = at(lastMark(l)); }); }

  /** Undo of remove, or (empty = true) start again. Only a mark newer than the deletion brings a list back on the PC. */
  revive(id, empty = false) {
    return this.change(id, (l, at) => {
      const when = at(Math.max(l.del, lastMark(l)));
      if (empty) { for (const v of Object.values(l.m)) { v[0] = ""; v[1] = when; } for (const g of l.g) { g[2] = ""; g[3] = when; } }
      const one = Object.keys(l.m)[0] ?? (l.g.length ? null : this.data?.people[0]?.[0]);
      if (one) l.m[one] = [l.m[one]?.[0] ?? "", when];
      else if (l.g.length) l.g[0][3] = when;
      l.del = 0;
    });
  }

  /** Opened by mistake and left untouched: nobody needs to see it. */
  forgetIfEmpty(id) {
    const l = this.list(id);
    if (l && l.rev === 1 && !l.ok && !Object.keys(l.m).length && !l.g.length) this.drop(id);
  }

  tidy() {
    const limit = new Date(this.clock() - YEAR).toISOString().slice(0, 10);
    for (const l of this.every()) if (l.day < limit && l.rev === l.ok) this.drop(l.id);
  }

  wipe() {
    const keys = [];
    for (let i = 0; i < this.box.length; i++) if (this.box.key(i).startsWith(P)) keys.push(this.box.key(i));
    keys.forEach(k => this.box.removeItem(k));
  }

  // ---- the message to the PC and its answer ----
  /** body = what to seal; sent = {id: rev}, to know later what the answer confirms. */
  outgoing() {
    const lists = this.unsent().slice(0, MANY);
    return { body: { v: 1, t: this.now(), s: lists.map(({ rev, ok, ...wire }) => wire) }, sent: Object.fromEntries(lists.map(l => [l.id, l.rev])) };
  }

  /** answer: from cleanAnswer. Returns how many of our lists are now safe on the PC. */
  apply(answer, sent = {}, live = true) {
    const data = this.data, ok = new Set(answer.ok), ids = new Set(answer.people.map(p => p[0]));
    let saved = 0;
    if (live && answer.t) {
      const offset = answer.t - this.clock();
      this.pref("offset", Math.abs(offset) > 30_000 ? offset : 0);
    }
    const copies = new Map(answer.s.map(l => [l.id, l]));
    for (const pc of answer.s) {
      const ours = this.list(pc.id);
      if (!ours) { this.put({ ...pc, rev: 0, ok: 0 }); continue; }
      const { list, whole } = adopt(ours, pc, answer.t, id => ids.has(id));
      if (ours.rev !== ours.ok && ok.has(pc.id) && whole) { list.ok = ours.rev; saved++; }
      this.put(list);
    }
    for (const id of ok) {                                          // older than what the PC sends back: only the number tells
      const ours = !copies.has(id) && this.list(id);
      if (ours && ours.ok !== ours.rev && sent[id] === ours.rev) { this.put({ ...ours, ok: ours.rev }); saved++; }
    }
    if (!data || answer.t >= data.t) {
      const gone = { ...data?.gone };
      for (const [id, name] of data?.people ?? []) gone[id] = name;
      for (const id of ids) delete gone[id];
      this.set("data", { t: answer.t, people: answer.people, groups: answer.groups, gone });
    }
    return saved;
  }
}

// ---- who is in a list ----

/** [{name, rows: [{id, name, voice, extra}]}] in score order. Those not expected appear if they came, or when asked for (all). */
export function sectionsOf(list, data, all = false) {
  const group = list.who && data.groups.find(g => g[0] === list.who), wanted = group && new Set(group[2]);
  const here = id => list.m[id]?.[0] === "p" || list.m[id]?.[0] === "j";
  const found = new Map(), known = new Set();
  const add = (section, row) => { if (!found.has(section)) found.set(section, []); found.get(section).push(row); };
  for (const [id, name, voice, section] of data.people) {
    known.add(id);
    const extra = !!wanted && !wanted.has(id);
    if (!extra || here(id) || all) add(section, { id, name, voice, extra });
  }
  for (const id of Object.keys(list.m)) if (!known.has(id) && here(id)) add("", { id, name: data.gone?.[id] ?? "", voice: "", extra: true });
  return [...found].map(([name, rows]) => ({ name, rows }));
}

export function countOf(list, data) {
  const rows = sectionsOf(list, data).flatMap(s => s.rows), is = s => rows.filter(r => list.m[r.id]?.[0] === s).length;
  return { came: is("p"), excused: is("j"), total: rows.length, guests: list.g.filter(g => g[2] === "p").length };
}

export function matches(row, text) {
  const hay = ` ${fold(row.name)} ${fold(row.voice)}`;
  return fold(text).split(" ").every(w => hay.includes(" " + w));
}
