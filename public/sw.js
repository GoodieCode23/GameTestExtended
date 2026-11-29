/* Service Worker der App (registriert in src/main.tsx, nur im fertigen Build).
   Ziel: schneller Start und Spielen ohne Netz (z. B. im Auto oder mit schlechtem WLAN in der Schule) –
   ohne dass nach einem Update alte Spiele hängen bleiben.

   Regeln (nur Dateien der App selbst, nie Supabase oder andere Server):
   - unveränderlich (Name ändert sich bei jeder neuen Fassung): assets/ (Vite, mit Hash im Namen) und
     games/shared/vendor/ (Bibliotheken mit Version im Ordnernamen) → aus dem Speicher, sonst aus dem Netz
   - Vorschaubilder → sofort aus dem Speicher, im Hintergrund aus dem Netz erneuern
   - alles andere (Seiten, Spiele, Kit, Flug-Engine) → immer zuerst aus dem Netz, damit jede neue Fassung
     sofort da ist. Nur ohne Netz oder wenn das Netz länger als NETZ_WARTEN braucht: aus dem Speicher.
   Neue Fassung dieser Datei: VERSION erhöhen, dann werden alte Speicher beim Aktivieren gelöscht. */
const VERSION = 1;
const FEST = `gt-fest-${VERSION}`;
const LAUFEND = `gt-laufend-${VERSION}`;
const NETZ_WARTEN = 4000; // ms
const MAX_EINTRAEGE = 400; // je Speicher, die ältesten fliegen zuerst raus

const SCOPE = new URL(self.registration.scope);
const START = ['./', 'manifest.webmanifest', 'icons/icon-192.png', 'games/shared/zoom-schutz.js', 'games/shared/game-test.js'];

/* Beim Installieren: Startseite, Icons und die App-Dateien, auf die index.html zeigt (assets/…, mit Hash).
   Die erste Seite lädt sie, bevor der Service Worker aktiv ist – ohne das fehlten sie offline. */
self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const laufend = await caches.open(LAUFEND);
    await laufend.addAll(START.map((p) => new URL(p, SCOPE)));
    const html = await (await laufend.match(new URL('./', SCOPE))).text();
    const assets = [...new Set([...html.matchAll(/(?:src|href)="\.?\/?(assets\/[^"]+)"/g)].map((m) => new URL(m[1], SCOPE).href))];
    await (await caches.open(FEST)).addAll(assets);
  })().catch(() => { /* ohne Speicher geht es auch */ }));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) if (name !== FEST && name !== LAUFEND) await caches.delete(name);
    await self.clients.claim();
  })());
});

async function kuerzen(cache) {
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - MAX_EINTRAEGE; i++) await cache.delete(keys[i]);
}

async function merken(name, request, response) {
  if (!response || !response.ok || response.type !== 'basic') return;
  const cache = await caches.open(name);
  await cache.put(request, response);
  await kuerzen(cache);
}

/* unveränderliche Dateien */
async function speicherZuerst(event) {
  const hit = await caches.match(event.request);
  if (hit) return hit;
  const res = await fetch(event.request);
  event.waitUntil(merken(FEST, event.request, res.clone()));
  return res;
}

/* Vorschaubilder */
async function speicherDannNetz(event) {
  const hit = await caches.match(event.request);
  const netz = fetch(event.request).then((res) => { event.waitUntil(merken(LAUFEND, event.request, res.clone())); return res; });
  if (hit) { event.waitUntil(netz.catch(() => {})); return hit; }
  return netz;
}

/* alles andere */
async function netzZuerst(event) {
  const netz = fetch(event.request).then((res) => { event.waitUntil(merken(LAUFEND, event.request, res.clone())); return res; });
  event.waitUntil(netz.catch(() => {}));
  let timer;
  const langsam = new Promise((resolve) => { timer = setTimeout(resolve, NETZ_WARTEN); });
  try {
    const erstes = await Promise.race([netz, langsam]);
    if (erstes) return erstes;
    /* Netz ist langsam: gespeicherte Fassung, wenn es eine gibt, sonst weiter auf das Netz warten */
    return (await caches.match(event.request, { ignoreSearch: event.request.mode === 'navigate' })) || await netz;
  } catch {
    const hit = await caches.match(event.request, { ignoreSearch: event.request.mode === 'navigate' });
    if (hit) return hit;
    if (event.request.mode === 'navigate') {
      const start = await caches.match(new URL('./', SCOPE));
      if (start) return start;
    }
    throw new Error('offline');
  } finally {
    clearTimeout(timer);
  }
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== SCOPE.origin || !url.pathname.startsWith(SCOPE.pathname)) return; // Supabase & Co.: nie anfassen
  if (req.headers.has('range')) return; // Ton/Video in Stücken: dem Browser überlassen
  const rel = url.pathname.slice(SCOPE.pathname.length);
  if (rel.startsWith('assets/') || rel.startsWith('games/shared/vendor/')) event.respondWith(speicherZuerst(event));
  else if (/^games\/[^/]+\/thumbnail\.(webp|jpg)$/.test(rel)) event.respondWith(speicherDannNetz(event));
  else event.respondWith(netzZuerst(event));
});
