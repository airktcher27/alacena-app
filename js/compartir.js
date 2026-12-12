// Lista de compras compartida por un canal cifrado de ntfy (como el de Umbral, pero propio de Alacena).
//
// - Código de enlace: «alacena1|tema|clave». Quien lo tiene (o abre el enlace #unirse=…) ve y edita la misma lista,
//   sin cuenta de GitHub. Nadie más puede leerla: ntfy solo ve texto cifrado.
// - Cada mensaje es la lista completa: JSON → gzip → AES-256-GCM. Llave = PBKDF2-SHA256(clave, «alacena-lista-v1»,
//   100 000 vueltas). Texto = base64(nonce de 12 bytes + cifrado + etiqueta).
// - Cada cosa lleva `mod` (cuándo cambió): al recibir, gana el cambio más reciente de cada una (calculos.fusionarLista).
// - ntfy.sh guarda los mensajes unas 12 horas; por eso cada dispositivo vuelve a mandar su lista al abrirse
//   si hace más de 6 horas que no la manda. Si nadie la abre en más de 12 horas, cada uno conserva su copia.
const SAL = "alacena-lista-v1";
export const SERVIDOR = "https://ntfy.sh";
const enc = new TextEncoder();
const dec = new TextDecoder();

// ---------- código de enlace ----------
const azar = (n) => {
  const abc = "abcdefghijkmnpqrstuvwxyz23456789";
  return [...crypto.getRandomValues(new Uint8Array(n))].map((b) => abc[b % abc.length]).join("");
};
export const crearCodigo = () => `alacena1|alacena-lista-${azar(12)}|${azar(24)}`;
export function leerCodigo(texto) {
  const p = String(texto || "").trim().split("|");
  return p.length === 3 && p[0] === "alacena1" && /^[\w-]{8,64}$/.test(p[1]) && p[2].length >= 12 ? { tema: p[1], clave: p[2], texto: p.join("|") } : null;
}
export const enlaceUnirse = (codigo, base) => `${base.split("#")[0]}#unirse=${encodeURIComponent(codigo)}`;

// ---------- cifrado ----------
const llaves = new Map();
export async function llave(clave) {
  if (llaves.has(clave)) return llaves.get(clave);
  const base = await crypto.subtle.importKey("raw", enc.encode(clave), "PBKDF2", false, ["deriveKey"]);
  const k = await crypto.subtle.deriveKey({ name: "PBKDF2", salt: enc.encode(SAL), iterations: 100000, hash: "SHA-256" },
    base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  llaves.set(clave, k);
  return k;
}
const aB64 = (b) => { let s = ""; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s); };
const deB64 = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
async function pasar(bytes, flujo) {
  const s = new Blob([bytes]).stream().pipeThrough(flujo);
  return new Uint8Array(await new Response(s).arrayBuffer());
}

export async function cifrar(obj, key) {
  const zip = await pasar(enc.encode(JSON.stringify(obj)), new CompressionStream("gzip"));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, zip));
  const todo = new Uint8Array(12 + ct.length);
  todo.set(iv);
  todo.set(ct, 12);
  return aB64(todo);
}
export async function descifrar(texto, key) {
  try {
    const b = deB64(String(texto).trim());
    const zip = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: b.slice(0, 12) }, key, b.slice(12)));
    return JSON.parse(dec.decode(await pasar(zip, new DecompressionStream("gzip"))));
  } catch {
    return null;
  }
}

// ---------- ntfy ----------
export async function publicar(codigo, { de, items, nombre = "" }, { fetchFn = fetch, servidor = SERVIDOR } = {}) {
  const c = leerCodigo(codigo);
  if (!c) throw new Error("Código de lista no válido.");
  const cuerpo = await cifrar({ v: 1, tipo: "lista", de, nombre, t: Date.now(), items }, await llave(c.clave));
  // Más de 4 KB, ntfy lo guarda como archivo adjunto: se lee igual (ver `leerEvento`).
  const r = await fetchFn(`${servidor}/${encodeURIComponent(c.tema)}`, { method: "POST", body: cuerpo, headers: { "X-Title": "Alacena" } });
  if (!r.ok) throw new Error(`ntfy respondió ${r.status}`);
}

async function leerEvento(ev, key, fetchFn) {
  if (ev.event !== "message") return null;
  let texto = ev.message;
  if (ev.attachment?.url) {
    try { const r = await fetchFn(ev.attachment.url, { cache: "no-store" }); if (r.ok) texto = await r.text(); } catch { return null; }
  }
  const m = await descifrar(texto, key);
  return m && m.tipo === "lista" && Array.isArray(m.items) ? m : null;
}

// Mensajes de las últimas horas, del más viejo al más nuevo.
export async function traer(codigo, { desde = "12h", fetchFn = fetch, servidor = SERVIDOR } = {}) {
  const c = leerCodigo(codigo);
  if (!c) return [];
  const key = await llave(c.clave);
  const r = await fetchFn(`${servidor}/${encodeURIComponent(c.tema)}/json?poll=1&since=${desde}`, { cache: "no-store" });
  if (!r.ok) throw new Error(`ntfy respondió ${r.status}`);
  const out = [];
  for (const linea of (await r.text()).split("\n")) {
    if (!linea.trim()) continue;
    let ev;
    try { ev = JSON.parse(linea); } catch { continue; }
    const m = await leerEvento(ev, key, fetchFn);
    if (m) out.push(m);
  }
  return out.sort((a, b) => (a.t || 0) - (b.t || 0));
}

// Escucha en vivo mientras la app está abierta. Devuelve la función para dejar de escuchar.
export function escuchar(codigo, alRecibir, { servidor = SERVIDOR } = {}) {
  const c = leerCodigo(codigo);
  if (!c || typeof EventSource === "undefined") return () => {};
  const es = new EventSource(`${servidor}/${encodeURIComponent(c.tema)}/sse`);
  es.onmessage = async (e) => {
    try {
      const m = await leerEvento(JSON.parse(e.data), await llave(c.clave), fetch);
      if (m) alRecibir(m);
    } catch {}
  };
  return () => es.close();
}
