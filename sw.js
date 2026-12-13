// Alacena · service worker: la app abre sin internet. Los datos viven en IndexedDB, no aquí.
const VERSION = "alacena-v0.2.0";
const ARCHIVOS = [
  "./", "index.html", "manifest.webmanifest",
  "css/temas.css", "css/estilos.css", "css/gatitos.css", "css/fuentes-sobrio.css", "css/movimiento.css",
  "js/apariencia.js", "js/movimiento.js",
  "fuentes/plus-jakarta-sans-latin-wght-normal.woff2", "fuentes/plus-jakarta-sans-latin-wght-italic.woff2",
  "fuentes/plus-jakarta-sans-latin-ext-wght-normal.woff2", "fuentes/plus-jakarta-sans-latin-ext-wght-italic.woff2",
  "img/icono.svg", "img/icono-192.png", "img/icono-512.png", "img/icono-maskable.png",
  "img/gatos/bolsa-sticker.webp", "img/gatos/frasco-sticker.webp",
  "js/app.js", "js/nucleo.js", "js/catalogo.js", "js/calculos.js", "js/registros.js",
  "js/escritura.js", "js/compartir.js", "js/barras.js",
  "js/comun/documento.js", "js/comun/sync.js", "js/comun/store.js", "js/comun/github.js",
  "js/comun/crypto.js", "js/comun/merge.js", "js/comun/errors.js",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("alacena-") && k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// Primero la red (para estrenar versiones al tiro) y, sin conexión, lo guardado. GitHub, ntfy y Open Food Facts no pasan por aquí.
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request).then((r) => {
      if (r.ok && url.pathname.startsWith(new URL("./", location.href).pathname)) {
        const copia = r.clone();
        caches.open(VERSION).then((c) => c.put(e.request, copia));
      }
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match("index.html"))),
  );
});
