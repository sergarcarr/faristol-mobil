// Keeps the page working without a signal. FILES says exactly which bytes make up this version (mobile/test/stamp.mjs writes it):
// a version is installed whole or not at all, so old and new files are never mixed. Nothing else is ever stored.
const VERSION = "ab754f80";
const FILES = {
  "index.html": "2652dca57ed99fc3",
  "app.js": "ad86282eeba2d74c",
  "store.js": "e7a2d2375f378e84",
  "protocol.js": "9109718778b263e2",
  "texts.js": "a87b41667ed45c78",
  "style.css": "e9739da4e6e40da3",
  "manifest.webmanifest": "82b11a3e10d4087b",
  "icon-180.png": "da50eac0da0285d8",
  "icon-192.png": "b9cb14627983ef59",
  "icon-512.png": "271b9bfc99a081e5",
  "icon-maskable.png": "c228817de48339a4",
};
const CACHE = "faristol-" + VERSION, HOME = new URL("./", self.location).href;

async function fetchExact([name, hash]) {
  const reply = await fetch(new Request(new URL(name, HOME), { cache: "reload", credentials: "omit" }));
  if (!reply.ok) throw new Error(name + " " + reply.status);
  const body = await reply.arrayBuffer(), sum = new Uint8Array(await crypto.subtle.digest("SHA-256", body));
  if (!Array.from(sum.subarray(0, 8), b => b.toString(16).padStart(2, "0")).join("").startsWith(hash)) throw new Error(name + " is from another version");
  return [name, new Response(body, { headers: { "Content-Type": reply.headers.get("Content-Type") ?? "" } })];
}

self.addEventListener("install", event => event.waitUntil((async () => {
  const all = await Promise.all(Object.entries(FILES).map(fetchExact)), cache = await caches.open(CACHE);
  await Promise.all(all.map(([name, reply]) => cache.put(new URL(name, HOME), reply)));
})()));

self.addEventListener("activate", event => event.waitUntil((async () => {
  for (const name of await caches.keys()) if (name.startsWith("faristol-") && name !== CACHE) await caches.delete(name);
})()));

// The page asks for this when it opens, with everything of its own version already loaded; then it loads again.
self.addEventListener("message", event => { if (event.data === "now") self.skipWaiting(); });

self.addEventListener("fetch", event => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || !url.href.startsWith(HOME)) return;
  const name = url.pathname.slice(new URL(HOME).pathname.length) || "index.html";
  if (!Object.hasOwn(FILES, name)) return;
  event.respondWith((async () => (await (await caches.open(CACHE)).match(new URL(name, HOME))) ?? fetch(event.request))());
});
