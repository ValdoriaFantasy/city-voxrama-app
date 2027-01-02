// City Voxrama — gra zapisana w telefonie (działa bez internetu). Plik składany przy budowie strony — nie poprawiać ręcznie.
"use strict";
const SKROT = "329c7f557552";
const PREFIKS = "voxrama-cache-";
const PAMIEC = PREFIKS + SKROT;
const PLIKI = [
  "./app.js",
  "./ikona-180.png",
  "./ikona-192.png",
  "./ikona-512.png",
  "./ikona.png",
  "./index.html",
  "./licencje.txt",
  "./logo-napis.webp",
  "./logo.webp",
  "./manifest.webmanifest",
  "./miasto.js",
  "./robotnik.js",
  "./strona.js",
  "./styl-dziennik.css",
  "./styl-edytor.css",
  "./styl-hud.css",
  "./styl-kosmos.css",
  "./styl-kreator.css",
  "./styl-logo.css",
  "./styl-menu.css",
  "./styl-panele.css",
  "./styl-pomoc.css",
  "./styl-samouczek.css",
  "./styl.css",
  "./woda.js"
];

// pobranie całej strony; gdy choć jeden plik się nie pobierze, zostaje poprzednia wersja, a telefon spróbuje później
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(PAMIEC).then((p) => Promise.all(PLIKI.map(async (u) => {
    const odp = await fetch(u + "?v=" + SKROT, { cache: "reload" });
    if (!odp.ok) throw new Error(u + ": " + odp.status);
    await p.put(u, odp);
  }))));
});

// strona daje znak, gdy ma już wszystkie swoje pliki (start-strona.ts)
self.addEventListener("message", (e) => { if (e.data === "przejmij") self.skipWaiting(); });

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((k) => Promise.all(k.filter((n) => n.startsWith(PREFIKS) && n !== PAMIEC).map((n) => caches.delete(n))))
    .then(() => self.clients.claim()));
});

/** żądanie kawałka pliku (dźwięki w Safari): wycinek z pamięci jako 206 */
async function kawalek(req, naglowek) {
  const cala = await caches.match(req, { cacheName: PAMIEC });
  if (!cala) return fetch(req);
  const dane = await cala.arrayBuffer(), n = dane.byteLength;
  const m = /^bytes=(\d*)-(\d*)$/.exec(naglowek.trim());
  let od = NaN, ddo = n - 1;
  if (m && m[1] !== "") { od = Number(m[1]); if (m[2] !== "") ddo = Math.min(Number(m[2]), n - 1); }
  else if (m && m[2] !== "") od = Math.max(0, n - Number(m[2]));
  if (!(od <= ddo)) return new Response(null, { status: 416, headers: { "Content-Range": "bytes */" + n } });
  return new Response(dane.slice(od, ddo + 1), { status: 206, headers: {
    "Content-Type": cala.headers.get("Content-Type") || "application/octet-stream",
    "Content-Range": "bytes " + od + "-" + ddo + "/" + n, "Accept-Ranges": "bytes", "Content-Length": String(ddo - od + 1),
  } });
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  if (req.mode === "navigate") {
    const strona = new URL("./index.html", self.registration.scope).href;
    e.respondWith(caches.match(strona, { cacheName: PAMIEC }).then((r) => r || fetch(req)));
    return;
  }
  const zakres = req.headers.get("range");
  e.respondWith(zakres ? kawalek(req, zakres) : caches.match(req, { cacheName: PAMIEC }).then((r) => r || fetch(req)));
});
