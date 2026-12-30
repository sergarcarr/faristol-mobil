// The page itself: what is on the screen and what happens when it is touched. Data goes in as text only, never as HTML.
import { BadMessage, DOWN, UP, cleanAnswer, csv, fold, isLocal, readPairing, seal, unseal } from "./protocol.js";
import { Store, countOf, matches, sectionsOf } from "./store.js";
import { LANGUAGES, dayName, isoDay, language, setLanguage, t, tn } from "./texts.js";

const $app = document.getElementById("app"), $toast = document.getElementById("toast");
let store, view = null, dialog = null, reloadWhenFree = false;

// ---- small helpers ----

function h(tag, props, ...inside) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v == null || v === false) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "class") el.className = v;
    else if (k === "value") el.value = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  el.append(...inside.flat().filter(x => x != null && x !== false));
  return el;
}

const ICONS = {
  back: "M15 5l-7 7 7 7", check: "M5 12.5l4.5 4.5L19 7.5", close: "M6 6l12 12M18 6L6 18", plus: "M12 5v14M5 12h14",
  dots: "M12 5.5v.01M12 12v.01M12 18.5v.01", search: "M10.5 17a6.5 6.5 0 100-13 6.5 6.5 0 000 13zM15.5 15.5L20 20",
  trash: "M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 12.5h9l1-12.5M10 10.5v5.5M14 10.5v5.5", share: "M12 15V4M8 7.5L12 3.5l4 4M6 11.5v8.5h12v-8.5",
  computer: "M4 5h16v11H4zM9 20h6M12 16v4", phone: "M8 3h8a1 1 0 011 1v16a1 1 0 01-1 1H8a1 1 0 01-1-1V4a1 1 0 011-1zM11 18h2",
  gear: "M4 7h9M17 7h3M4 17h3M11 17h9M15 9a2 2 0 100-4 2 2 0 000 4zM9 19a2 2 0 100-4 2 2 0 000 4z",
  wifi: "M3.5 9.5a12.5 12.5 0 0117 0M6.5 13a8 8 0 0111 0M9.5 16.3a3.7 3.7 0 015 0M12 19.5v.01",
  star: "M7 4h10v16l-5-4-5 4z", next: "M9 5l7 7-7 7", warn: "M12 8.5v5M12 16.8v.01M12 3.5L2.5 20h19z",
};
function icon(name, size = 24) {
  const ns = "http://www.w3.org/2000/svg", svg = document.createElementNS(ns, "svg"), path = document.createElementNS(ns, "path");
  for (const [k, v] of Object.entries({ viewBox: "0 0 24 24", width: size, height: size, "aria-hidden": "true", class: "icon" })) svg.setAttribute(k, v);
  path.setAttribute("d", ICONS[name]);
  svg.append(path);
  return svg;
}

const button = (kind, text, onclick, ico) => h("button", { type: "button", class: `button ${kind}`, onclick }, ico && icon(ico), h("span", null, text));
const round = (name, label, onclick) => h("button", { type: "button", class: "round", "aria-label": label, onclick }, icon(name));
const buzz = ms => { try { if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(ms); } catch { /* iPhone: no vibration */ } };

let toastTimer;
const quiet = () => { clearTimeout(toastTimer); $toast.replaceChildren(); };
function toast(text, undo) {
  quiet();
  $toast.replaceChildren(h("div", { class: "toast" }, h("span", null, text), undo && h("button", { type: "button", onclick: () => { quiet(); undo(); } }, t("undo"))));
  toastTimer = setTimeout(quiet, undo ? 7000 : 3500);
}

function shut() { const el = dialog; dialog = null; el?.close(); }       // the browser's own "close" event comes later

/** A sheet from the bottom. fill(close) gives what is inside. */
function open(title, fill, { kind = "", onclose } = {}) {
  shut();
  const el = h("dialog", { class: `sheet ${kind}`, "aria-labelledby": "sheet-title" }), close = () => (dialog === el ? shut() : el.close());
  el.append(h("div", { class: "sheet-in" },
    h("header", { class: "sheet-head" }, h("h2", { id: "sheet-title", tabindex: "-1", autofocus: true }, title), round("close", t("close"), close)), ...fill(close)));
  el.addEventListener("click", e => { if (e.target === el) close(); });
  el.addEventListener("close", () => {
    el.remove();
    if (dialog === el) dialog = null;
    onclose?.();
    if (dialog) return;
    if (reloadWhenFree) location.reload(); else if (view?.name === "home") autoSend(true);
  });
  document.body.append(el);
  dialog = el;
  el.showModal();
  return el;
}

const tell = (title, text, kind = "bad") => open(title, close => [h("p", null, text), button("primary", t("understood"), close)], { kind });

/** Every change goes through here: if the phone cannot write, say it at once. */
function saving(action) {
  try { return action(); } catch (error) {
    if (error?.name === "QuotaExceededError" || error?.name === "SecurityError") { tell(t("fullTitle"), t("full")); return null; }
    throw error;
  }
}

const nameOf = l => (l.act ? l.title || t("act") : t("rehearsal"));
const showScreen = (kind, ...inside) => { document.body.className = kind; $app.replaceChildren(...inside.filter(Boolean)); };

// ---- first screens ----

const plainScreen = (title, ...inside) => showScreen("plain-screen", h("div", { class: "plain" }, h("img", { src: "icon-192.png", alt: "Faristol", width: 84, height: 84 }), h("h1", null, title), ...inside));

function languages(after) {
  return h("div", { class: "choice small", role: "group", "aria-label": t("language") }, LANGUAGES.map(([code, name]) =>
    h("button", { type: "button", lang: code, "aria-pressed": String(code === language()), onclick: () => { saving(() => store.pref("lang", code)); setLanguage(code); document.documentElement.lang = code; after(); } }, name)));
}

function scanScreen() {
  view = { name: "scan" };
  plainScreen(t("scanTitle"), h("p", null, t("scan")), h("p", { class: "muted" }, t("scanOnce")), languages(scanScreen));
}

function connectScreen() {
  view = { name: "connect" };
  plainScreen(t("connectTitle"), h("p", null, t("connectText")),
    h("p", { class: "note" }, icon("wifi"), h("span", null, t("wifi"))),
    button("primary huge", t("connect"), () => send()),
    store.data && button("flat", t("notNow"), home), languages(connectScreen));
}

function standaloneScreen() {
  plainScreen(t("homeTitle"), h("p", null, t("homeText")), h("ol", { class: "steps" }, [t("home1"), t("home2"), t("home3")].map(s => h("li", null, s))), languages(standaloneScreen));
}

// ---- home ----

function home() {
  stayAwake(false);
  if (!store.pair) return scanScreen();
  const data = store.data;
  if (!data?.people.length) return connectScreen();
  view = { name: "home" };
  const lists = store.lists(), unsent = store.unsent();
  showScreen("home",
    h("header", { class: "top" }, h("img", { src: "icon-192.png", alt: "", width: 44, height: 44 }), h("div", { class: "grow" }, h("h1", null, t("attendance")), h("p", null, "Faristol")), round("gear", t("settings"), settings)),
    button("primary huge take", t("take"), newList, "check"),
    unsent.length > 0 && sendCard(unsent),
    !store.pref("kept") && lists.length > 0 && h("section", { class: "card tip" }, icon("star"), h("div", { class: "grow" }, h("h2", null, t("keepTitle")), h("p", null, /iPhone|iPad/.test(navigator.userAgent) ? t("keepIos") : t("keepText")),
      button("flat", t("understood"), () => { saving(() => store.pref("kept", true)); home(); }))),
    h("h2", { class: "caption" }, t("recent")),
    lists.length ? h("ul", { class: "lists" }, lists.map(l => {
      const n = countOf(l, data), safe = l.rev === l.ok;
      return h("li", null, h("button", { type: "button", class: "card list", onclick: () => go(l.id) },
        h("span", { class: "grow" }, h("strong", null, nameOf(l)), h("span", { class: "when" }, dayName(l.day)),
          h("span", { class: safe ? "state ok" : "state wait" }, icon(safe ? "check" : "phone", 16), t(safe ? "saved" : "onlyHere"))),
        h("span", { class: "count" }, h("b", null, String(n.came)), h("small", null, t("of", { n: "", total: n.total }).trim())), icon("next", 20)));
    })) : h("p", { class: "empty" }, t("noLists")));
}

function sendCard(unsent) {
  const seen = unsent.filter(l => !l.del), old = seen.some(l => Date.now() - Math.max(l.c, 0) > 4 * 864e5);
  return h("section", { class: "card send" },
    h("p", { class: "lead" }, icon("phone"), h("span", null, seen.length ? tn("unsent", seen.length) : t("unsentGone"))),
    old && h("p", { class: "old" }, t("unsentOld")),
    button("strong", t("send"), () => send(), "computer"),
    h("p", { class: "hint" }, t("wifi")));
}

// ---- a new list ----

function newList() {
  const data = store.data;
  let act = false, who = "";
  const day = h("input", { type: "date", id: "day", value: isoDay(), required: true }), dayText = h("span", { class: "muted" });
  const title = h("input", { type: "text", id: "title", maxlength: 80, placeholder: t("titleHint"), autocomplete: "off", enterkeyhint: "done" });
  const wrong = h("p", { class: "wrong", role: "alert" });
  const onlyAct = h("div", { class: "only-act", hidden: true },
    h("label", { class: "field", for: "title" }, t("title")), title,
    data.groups.length > 0 && h("fieldset", null, h("legend", { class: "field" }, t("who")),
      [["", t("everybody"), data.people.map(p => p[0])], ...data.groups].map(([id, name, ids], i) =>
        h("label", { class: "option" }, h("input", { type: "radio", name: "who", value: id, checked: i === 0, onchange: () => { who = id; } }), h("span", { class: "grow" }, name), h("span", { class: "muted" }, String(ids.length))))));
  const kind = (value, text) => h("button", { type: "button", "aria-pressed": String(act === value), onclick: e => {
    act = value; wrong.textContent = "";
    for (const b of e.currentTarget.parentNode.children) b.setAttribute("aria-pressed", String(b === e.currentTarget));
    onlyAct.hidden = !act;
    if (act) title.focus();
  } }, text);
  const showDay = () => { dayText.textContent = day.value ? dayName(day.value) : ""; wrong.textContent = ""; };
  day.addEventListener("change", showDay);
  showDay();
  let busy = false;
  const begin = async () => {
    if (busy) return;
    if (!day.value) { wrong.textContent = t("dayNeeded"); return day.focus(); }
    if (act && !fold(title.value)) { wrong.textContent = t("titleNeeded"); return title.focus(); }
    busy = true;
    try {
      const got = await store.start(day.value, act, act ? title.value : "", act ? who : "");
      shut();
      go(got.list.id);
      if (!got.fresh) toast(t("goOn"));
    } catch (error) { saving(() => { throw error; }); } finally { busy = false; }
  };
  title.addEventListener("keydown", e => { if (e.key === "Enter") begin(); });
  open(t("take"), () => [
    h("div", { class: "choice", role: "group", "aria-label": t("what") }, kind(false, t("rehearsal")), kind(true, t("act"))),
    h("label", { class: "field", for: "day" }, t("day"), dayText), day, onlyAct, wrong,
    button("primary huge", t("start"), begin)]);
}

// ---- taking attendance ----

/** Opens a list as a new step, so that the phone's own "back" returns home. */
function go(id) {
  history.pushState({ list: id }, "");
  show();
}
function leave() { history.state?.list && history.length > 1 ? history.back() : (history.replaceState(null, ""), show()); }

function show() {
  const id = history.state?.list;
  if (view?.name === "list" && view.id !== id) { quiet(); store.forgetIfEmpty(view.id); setTimeout(() => autoSend(true), 0); }
  const l = id && store.pair && store.data && store.list(id);
  if (l && !l.del) return listScreen(l);
  if (id) history.replaceState(null, "");
  const before = view?.name;
  home();
  if (before !== "home") scrollTo(0, 0);
}

function listScreen(list) {
  const id = list.id, data = store.data, rows = new Map();
  let search = "";
  const $n = h("b"), $total = h("span", { class: "total" }), $more = h("p", { class: "extra" });
  const $input = h("input", { type: "search", placeholder: t("search"), "aria-label": t("search"), autocomplete: "off", autocapitalize: "off", spellcheck: "false", enterkeyhint: "search",
    oninput: () => { search = $input.value; $clear.hidden = !search; draw(); scrollTo(0, 0); }, onfocus: () => $input.select(), onkeydown: e => { if (e.key === "Enter") $input.blur(); } });
  const $clear = h("button", { type: "button", class: "round", hidden: true, "aria-label": t("clear"), onclick: () => { $input.value = search = ""; $clear.hidden = true; draw(); scrollTo(0, 0); } }, icon("close", 20));
  const $head = h("header", { class: "bar" },
    h("div", { class: "bar-row" }, round("back", t("back"), leave),
      h("div", { class: "grow names" }, h("h1", null, nameOf(list)), h("p", null, dayName(list.day))),
      h("div", { class: "counter", role: "status" }, h("p", null, $n, " ", $total), $more), round("dots", t("more"), () => listMenu(id))),
    h("div", { class: "search" }, icon("search", 20), $input, $clear));
  const $list = h("div", { class: "sections" });

  const put = (status, vibration = 12) => {
    const l = saving(() => store.mark(id, status));
    if (!l) return repaint();
    list = l; buzz(vibration); paint();
  };
  const row = (key, name, small, set, faded) => {
    const main = h("button", { type: "button", class: "who", onclick: () => set("p") }, h("span", { class: "tick" }, icon("check", 26)),
      h("span", { class: "grow" }, h("span", { class: "name" }, name), small && h("span", { class: "voice" }, small)));
    const j = h("button", { type: "button", class: "j", "aria-label": `${t("excused")}: ${name}`, onclick: () => set("j") }, h("span", null, t("j")));
    const el = h("li", { class: faded ? "row faded" : "row" }, main, j);
    rows.set(key, { el, main, j, name });
    return el;
  };
  const statusOf = key => (key[0] === "m" ? list.m[key.slice(1)]?.[0] : list.g.find(g => g[0] === key.slice(1))?.[2]) ?? "";
  const marked = s => s === "p" || s === "j";

  function draw() {
    rows.clear();
    const text = fold(search), parts = [];
    if (!text) parts.push(h("p", { class: "legend" }, ...t("help", { j: "\u0001" }).split("\u0001").flatMap((s, i) => (i ? [h("i", null, t("j")), s] : [s]))));
    let found = 0;
    for (const s of sectionsOf(list, data, !!text)) {
      const some = text ? s.rows.filter(r => matches(r, text)) : s.rows;
      if (!some.length) continue;
      found += some.length;
      const $few = h("span", { class: "few" }), name = s.name || t("others");
      const all = !text && h("button", { type: "button", class: "all", "aria-label": t("allOf", { name }), onclick: () => everyone(s.rows, name) }, icon("check", 18), h("span", null, t("all")));
      const el = h("section", null, h("header", { class: "section" }, h("h2", null, name), $few, all), h("ul", null, some.map(r =>
        row("m" + r.id, r.name || t("gone"), [r.voice || (r.extra && !r.voice ? t("gone") : t("noVoice")), r.extra && r.voice && t("outside")].filter(Boolean).join(" · "),
          s2 => put({ [r.id]: statusOf("m" + r.id) === s2 ? "" : s2 }), false))));
      rows.set("s" + name, { few: $few, all, ids: s.rows.map(r => "m" + r.id) });
      parts.push(el);
    }
    const guests = list.g.filter(g => g[2] !== "" || view?.touched?.has(g[0])).filter(g => !text || matches({ name: g[1], voice: "" }, text));
    if (guests.length) parts.push(h("section", null, h("header", { class: "section" }, h("h2", null, t("guests"))), h("ul", null, guests.map(g => row("g" + g[0], g[1], "", s2 => {
      (view.touched ??= new Set()).add(g[0]);
      const l = saving(() => store.guest(id, g[0], g[1], statusOf("g" + g[0]) === s2 ? "" : s2));
      if (l) { list = l; buzz(12); paint(); }
    })))));
    if (text && !found && !guests.length) parts.push(h("p", { class: "empty" }, t("nobody", { text: search.trim() })), button("strong", t("addThis", { name: search.trim() }), () => addGuest(search.trim()), "plus"));
    if (!text) parts.push(button("strong", t("addGuest"), () => addGuest(""), "plus"), button("primary huge", t("done"), leave), h("p", { class: "hint centre" }, t("atOnce")));
    $list.replaceChildren(...parts);
    paint();
  }

  function paint() {
    const n = countOf(list, data);
    $n.textContent = n.came;
    $total.textContent = t("of", { n: "", total: n.total });
    const extra = [n.excused && [`${n.excused} ${t("j")}`, "excused"], n.guests && [`+${n.guests}`, "guests"]].filter(Boolean);
    $more.replaceChildren(...extra.map(([short, key]) => h("span", { role: "img", "aria-label": tn(key, n[key]), "data-k": key }, short)));
    for (const [key, r] of rows) {
      if (r.few) {
        const all = r.ids.map(statusOf), came = all.filter(s => s === "p").length, left = all.some(s => !marked(s));
        r.few.textContent = `${came}/${all.length}`;
        if (r.all) { r.all.disabled = !left; r.all.classList.toggle("full", !left); }
        continue;
      }
      const s = statusOf(key);
      r.el.dataset.s = marked(s) ? s : "";
      r.main.setAttribute("aria-pressed", String(s === "p"));
      r.j.setAttribute("aria-pressed", String(s === "j"));
    }
  }

  function everyone(people, name) {
    const was = Object.fromEntries(people.filter(r => !marked(statusOf("m" + r.id))).map(r => [r.id, statusOf("m" + r.id)]));
    const n = Object.keys(was).length;
    if (!n) return;
    put(Object.fromEntries(Object.keys(was).map(i => [i, "p"])), 25);
    toast(t("allDone", { name, n }), () => {
      const now = store.list(id);                                            // a tap made since then stays
      if (now) { list = now; put(Object.fromEntries(Object.entries(was).filter(([i]) => now.m[i]?.[0] === "p"))); }
    });
  }

  function addGuest(typed) {
    const $name = h("input", { type: "text", id: "guest", maxlength: 80, value: typed, autocomplete: "off", autocapitalize: "words", spellcheck: "false", enterkeyhint: "done" });
    const $same = h("div", { class: "same" });
    const free = () => { $input.value = search = ""; $clear.hidden = true; };
    const add = () => {
      const name = $name.value.replace(/\s+/g, " ").trim();
      if (!name) return $name.focus();
      const again = list.g.find(g => fold(g[1]) === fold(name));
      const l = saving(() => store.guest(id, again?.[0] ?? newId(), name, "p"));
      shut();
      if (!l) return;
      list = l; buzz(12); free(); draw();
      rows.get("g" + (again ?? l.g.at(-1))[0])?.el.scrollIntoView({ block: "center" });
    };
    const look = () => {
      const text = fold($name.value);
      const some = text.length < 3 ? [] : data.people.filter(p => matches({ name: p[1], voice: "" }, text)).slice(0, 3);
      $same.replaceChildren(...(some.length ? [h("p", { class: "muted" }, t("already")), ...some.map(p => button("strong", `${p[1]} · ${p[2]}`, () => {
        shut(); free(); put({ [p[0]]: "p" }); draw();
        rows.get("m" + p[0])?.el.scrollIntoView({ block: "center" });
      }, "check"))] : []));
    };
    $name.addEventListener("input", look);
    $name.addEventListener("keydown", e => { if (e.key === "Enter") add(); });
    open(t("addGuest"), () => [h("p", { class: "muted" }, t("guestText")), h("label", { class: "field", for: "guest" }, t("guestName")), $name, $same, button("primary huge", t("add"), add)]);
    look();
    $name.focus();
  }

  /** Something else changed the lists (another tab, or an answer of the PC). */
  function repaint() {
    const l = store.list(id);
    if (!l || l.del) return show();
    const same = JSON.stringify(store.data) === JSON.stringify(data);
    if (!same) return listScreen(l);
    list = l;
    draw();
  }

  view = { name: "list", id, repaint, touched: view?.id === id ? view.touched : null };
  showScreen("taking", $head, $list);
  new ResizeObserver(() => document.documentElement.style.setProperty("--head", $head.offsetHeight + "px")).observe($head);
  draw();
  scrollTo(0, 0);
  stayAwake(true);
}

const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), b => b.toString(16).padStart(2, "0")).join("");

function listMenu(id) {
  const l = store.list(id);
  open(nameOf(l), close => [
    button("item", t("share"), () => share(id), "share"),
    button("item danger", t("remove"), () => {
      close();
      if (!saving(() => store.remove(id))) return;
      leave();
      setTimeout(toast, 60, t("removed"), () => { saving(() => store.revive(id)); view.name === "home" && home(); });
    }, "trash")]);
}

function share(id) {
  open(t("shareTitle"), close => [h("p", null, t("shareText")), h("p", { class: "note warn" }, icon("warn"), h("span", null, t("shareWarn"))), button("primary huge", t("shareGo"), async () => {
    const l = store.list(id), data = store.data;
    const day = l.day.split("-").reverse().join("/"), what = l.act ? nameOf(l) : t("rehearsal"), word = s => t(s === "p" ? "came" : s === "j" ? "excused" : "absent");
    const rows = [[t("csvDay"), t("csvWhat"), t("guestName"), t("csvVoice"), t("csvSection"), t("attendance")],
      ...sectionsOf(l, data).flatMap(s => s.rows.map(r => [day, what, r.name || t("gone"), r.voice, s.name || t("others"), word(l.m[r.id]?.[0])])),
      ...l.g.filter(g => g[2]).map(g => [day, what, g[1], "", t("guest"), word(g[2])])];
    const file = new File([csv(rows)], `${t("attendance")} ${l.day} ${fold(what)}.csv`.normalize("NFD").replace(/\p{M}/gu, ""), { type: "text/csv" });
    if (navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file] }); close(); return; } catch (error) { if (error.name === "AbortError") return; }
    }
    const url = URL.createObjectURL(file), a = h("a", { href: url, download: file.name });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
    close(); toast(t("downloaded"));
  }, "share")]);
}

// ---- settings ----

function settings() {
  const data = store.data, d = new Date(data.t);
  open(t("settings"), () => [
    h("h3", { class: "field" }, t("musicians")), h("p", { class: "muted" }, t("musiciansAt", { n: data.people.length, day: dayName(isoDay(d), false).split(", ")[1] })),
    button("strong", t("refresh"), () => send(), "computer"), h("p", { class: "hint" }, t("wifi")),
    h("h3", { class: "field" }, t("language")), languages(() => { home(); settings(); }),
    h("h3", { class: "field" }, t("thisPhone")), h("p", { class: "muted" }, t("privacy")),
    button("item danger", t("wipe"), wipe, "trash"), h("p", { class: "hint centre", id: "edition" })]);
  edition().then(v => { const el = document.getElementById("edition"); if (el && v) el.textContent = `Faristol · ${t("edition", { v })}`; });
}

async function edition() {
  try { return (await caches.keys()).find(k => k.startsWith("faristol-"))?.slice(9); } catch { return ""; }
}

function wipe() {
  const lost = store.unsent().filter(l => !l.del).length;
  open(t("wipeTitle"), close => [h("p", null, t("wipeText")), lost > 0 && h("p", { class: "note bad" }, icon("warn"), h("strong", null, tn("wipeLose", lost))),
    button("danger-full huge", t("wipeGo"), () => { store.wipe(); close(); history.replaceState(null, ""); home(); toast(t("wiped")); }), button("plain-button", t("cancel"), close)], { kind: "bad" });
}

// ---- sending to the PC ----
// 1. fetch, where the browser knows "Local Network Access" (it may ask the user for permission).
// 2. Going to the PC's own page with the message after the "#"; it comes back here with the answer after "#r=".

const isHere = address => /^(127\.|localhost)/.test(address);

/** "granted", "prompt", "denied", or "" when this browser cannot do it. */
async function permission() {
  if (!navigator.permissions?.query) return "";
  for (const name of [isHere(store.addresses[0] ?? "") ? "loopback-network" : "local-network", "local-network-access"]) {
    try { return (await navigator.permissions.query({ name })).state; } catch { /* unknown name: the older one, or none */ }
  }
  return "";
}

class Refused extends Error { constructor(status) { super(String(status)); this.status = status; } }

async function byFetch(ms) {
  const { k } = store.pair;
  for (const address of store.addresses) {
    const { body, sent } = store.outgoing(), message = await seal(k, body, UP);
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), ms);
    let text;
    try {
      const reply = await fetch(`http://${address}/sync`, { method: "POST", body: message, targetAddressSpace: isHere(address) ? "loopback" : "local", credentials: "omit", cache: "no-store", redirect: "error", signal: stop.signal });
      if (!reply.ok) throw new Refused(reply.status);
      text = await reply.text();
    } catch (error) {
      if (error instanceof Refused) throw error;
      continue;                                                    // not at this address
    } finally { clearTimeout(timer); }
    const answer = cleanAnswer(await unseal(k, text, DOWN));
    if (store.pair?.k !== k) return null;                          // wiped or paired again meanwhile
    store.pref("last", address);
    return { answer, sent };
  }
  return null;
}

let sending = null, lastAuto = 0;

/** By itself, and only when the browser will not ask anything. Says nothing if the PC is not there. */
async function autoSend(soon = false) {
  if (sending || dialog || !store.pair || !store.data || document.hidden) return;
  const since = Date.now() - lastAuto;
  if (since < (soon ? 3000 : 20_000)) {                             // not on every tap, but the last change does go
    clearTimeout(autoSend.timer);
    if (soon) autoSend.timer = setTimeout(autoSend, 3100 - since, true);
    return;
  }
  if (!store.unsent().length && Date.now() - lastAuto < 36e5 && lastAuto) return;
  if (await permission() !== "granted" || sending) return;
  lastAuto = Date.now();
  sending = byFetch(2500).catch(() => null);
  const got = await sending;
  sending = null;
  if (!got) return;
  const n = saving(() => store.apply(got.answer, got.sent));
  view?.name === "list" ? view.repaint() : view?.name === "home" && !dialog && home();
  if (n) toast(t("okSaved"));
}

async function send(address) {
  waiting();
  await sending;
  const before = address ? "" : await permission();
  if (before === "granted" || before === "prompt") {
    let got = null;
    sending = byFetch(before === "prompt" ? 45_000 : 4000);
    try { got = await sending; } catch (error) {
      sending = null;
      if (error instanceof Refused && error.status !== 403) return tell(t("busyTitle"), t("busyText"));
      if (error instanceof Refused || error.why === "key") return tell(t("keyTitle"), t("keyText"));
      return error.why === "version" ? tell(t("versionTitle"), t("version")) : tell(t("badAnswerTitle"), t("badAnswer"));
    }
    sending = null;
    if (got) return received(got.answer, got.sent);
    if (await permission() === "granted") return failed(true);      // allowed, and nobody there: the other way would not find it either
  }
  await travel(address ?? store.addresses[0]);
}

async function travel(address) {
  const { body, sent } = store.outgoing(), pair = store.pair;
  if (!pair || !isLocal(address)) return;
  const message = await seal(pair.k, body, UP);
  saving(() => store.set("trip", { at: Date.now(), address, sent, seen: false }));
  location.assign(`http://${address}/s#${message}`);
  clearTimeout(travel.timer);
  travel.timer = setTimeout(() => { if (!document.hidden && store.get("trip")?.seen === false) failed(); }, 7000);     // still here: nobody answers
}

function waiting() {
  open(t("sending"), () => [h("div", { class: "spinner", "aria-hidden": "true" }), h("p", { class: "muted centre" }, askable ? t("permission") : t("wifi"))], { kind: "wait" });
}
let askable = false;

/** The browser does not say why, so: what to look at, and the other addresses of the PC. */
function failed(sure = false) {
  const trip = store.get("trip"), all = store.addresses, i = trip ? all.indexOf(trip.address) : -1;
  if (trip) saving(() => store.set("trip", { ...trip, seen: true }));
  const next = all[(i + 1) % all.length] ?? all[0];
  open(t("failTitle"), () => [h("p", null, t("failSafe")), h("p", { class: "field" }, t("check")), h("ul", { class: "steps check" }, [t("check1"), t("check2"), t("check3")].map(s => h("li", null, s))),
    button("primary huge", t("again"), () => (sure ? send() : send(next))),
    h("details", null, h("summary", null, t("otherWay")), h("div", { class: "ways" }, all.map(a => button("strong", a, () => send(a))))),
    h("p", { class: "hint" }, t("notKnown"))]);
}

function received(answer, sent, live = true) {
  const n = saving(() => store.apply(answer, sent, live));
  if (n === null) return;
  shut();
  show();
  if (!answer.people.length) return tell(t("noPeopleTitle"), t("noPeople"));
  const left = store.unsent().length;
  toast(left ? t("okPart") : n || Object.keys(sent).length ? t("okSaved") : t("okFresh"));
  buzz([15, 60, 15]);
  navigator.storage?.persist?.().catch(() => {});                  // ask the browser not to clean this page up
}

/** #r= after a visit to the PC. */
async function arrived(text) {
  const trip = store.get("trip"), live = !!trip && Date.now() - trip.at < 10 * 6e4;
  if (!store.pair) { home(); return tell(t("keyTitle"), t("scan")); }
  try {
    const answer = cleanAnswer(await unseal(store.pair.k, text, DOWN));
    if (trip) { saving(() => store.set("trip", null)); store.pref("last", trip.address); }
    received(answer, trip?.sent, live);
  } catch (error) {
    if (!(error instanceof BadMessage)) throw error;
    if (trip) saving(() => store.set("trip", { ...trip, seen: true }));
    home();
    error.why === "key" ? tell(t("keyTitle"), t("keyText")) : error.why === "version" ? tell(t("versionTitle"), t("version")) : tell(t("badAnswerTitle"), t("badAnswer"));
  }
}

function paired(text) {
  try {
    const isNew = saving(() => store.connect(readPairing(text)));
    setLanguage(store.pref("lang"));
    document.documentElement.lang = language();
    if (isNew || !store.data) return connectScreen();
    home();
    toast(t("known"));
  } catch (error) {
    if (!(error instanceof BadMessage)) throw error;
    home();
    error.why === "version" ? tell(t("versionTitle"), t("version")) : tell(t("badQrTitle"), t("badQr"));
  }
}

/** The hash carries the key or an answer: out of the address bar and the history before anything else. */
async function readHash() {
  const [, what, text] = /^#([pr])=(.*)$/s.exec(location.hash) ?? [];
  if (location.hash) history.replaceState(null, "", location.pathname + location.search);
  if (what === "p") { paired(text); return true; }
  if (what === "r") { await arrived(text); return true; }
  return false;
}

/** Back from the PC's page (or from an error page) without an answer. */
function cameBack() {
  const trip = store.get("trip");
  if (trip?.seen === false) failed();
}

// ---- the screen stays on while taking attendance ----

let lock = null;
async function stayAwake(yes) {
  if (!yes) { lock?.release().catch(() => {}); lock = null; return; }
  if (lock && !lock.released || !navigator.wakeLock) return;
  try { lock = await navigator.wakeLock.request("screen"); if (view?.name !== "list") stayAwake(false); } catch { /* low battery: the phone decides */ }
}

// ---- start ----

async function keepOffline() {
  if (!navigator.serviceWorker) return;
  const had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!had) return;
    if (dialog) reloadWhenFree = true; else location.reload();
  });
  const reg = await navigator.serviceWorker.register("sw.js", { updateViaCache: "none" });
  const change = worker => worker?.addEventListener("statechange", () => { if (worker.state === "installed" && navigator.serviceWorker.controller) worker.postMessage("now"); });
  if (reg.waiting && had) reg.waiting.postMessage("now");
  change(reg.installing);
  reg.addEventListener("updatefound", () => change(reg.installing));
}

async function main() {
  try { localStorage.setItem("faristol.test", "1"); localStorage.removeItem("faristol.test"); store = new Store(); } catch {
    return plainScreen(t("fullTitle"), h("p", null, t("full")));
  }
  setLanguage(store.pref("lang") ?? "ca");
  document.documentElement.lang = language();
  if (!globalThis.crypto?.subtle || !HTMLDialogElement.prototype.showModal) return plainScreen(t("oldTitle"), h("p", null, t("old")));
  if (navigator.standalone === true) return standaloneScreen();
  addEventListener("popstate", () => { shut(); show(); });
  addEventListener("hashchange", readHash);
  addEventListener("storage", e => { if (e.key === null || e.key.startsWith("faristol.")) refresh(); });
  addEventListener("pageshow", e => { if (e.persisted) { refresh(); cameBack(); } });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) return;
    if (view?.name === "list") stayAwake(true);
    refresh(); autoSend();
  });
  let soon;
  const refresh = () => { clearTimeout(soon); soon = setTimeout(() => { if (view?.name === "list") view.repaint(); else if (!dialog && (view?.name === "home" || store.pair && view?.name === "scan" || store.data && view?.name === "connect" && !location.hash)) home(); }, 50); };
  store.tidy();
  if (!await readHash()) { show(); cameBack(); }
  permission().then(p => { askable = p === "prompt"; });
  autoSend(true);
  keepOffline().catch(() => {});                                     // still works, but only with a signal
}

main();
