// Núcleo compartido: versión, estado, utilidades y fechas.

export const VERSION = "0.1.0";
export const ESQUEMA = 1;

export const estado = { datos: null, gym: null };

// app.js conecta estas funciones al arrancar.
export const ganchos = { guardar: () => {}, pintar: () => {}, toast: () => {} };
export const guardar = () => ganchos.guardar();
export const pintar = () => ganchos.pintar();
export const toast = (texto, opciones) => ganchos.toast(texto, opciones);

// ---------- utilidades ----------
export const $ = (sel, raiz = document) => raiz.querySelector(sel);
export const $$ = (sel, raiz = document) => [...raiz.querySelectorAll(sel)];
export const nuevoId = () => (globalThis.crypto?.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
export const clonar = (o) => JSON.parse(JSON.stringify(o));

export function escapar(texto) {
  return String(texto ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}
export const normalizar = (t) => String(t ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

export function preferencia(clave, porDefecto) {
  try {
    const v = localStorage.getItem(`alacena:${clave}`);
    return v === null ? porDefecto : JSON.parse(v);
  } catch {
    return porDefecto;
  }
}
export function guardarPreferencia(clave, valor) {
  try { localStorage.setItem(`alacena:${clave}`, JSON.stringify(valor)); } catch {}
}

// Números: "1,5" o "1.5" → 1.5
export function numero(texto) {
  if (typeof texto === "number") return texto;
  const t = String(texto ?? "").trim().replace(/\s/g, "");
  if (!t) return null;
  // 12.500 (miles) → 12500; 1,5 → 1.5
  const limpio = /^\d{1,3}(\.\d{3})+$/.test(t) ? t.replace(/\./g, "") : t.replace(",", ".");
  const n = Number(limpio);
  return Number.isFinite(n) ? n : null;
}
export const entero = (n) => Math.round(Number(n) || 0).toLocaleString("es-CO");
export function decimal(n, d = 1) {
  const v = Number(n) || 0;
  return v.toLocaleString("es-CO", { maximumFractionDigits: d, minimumFractionDigits: 0 });
}
export const pesos = (n) => `$${Math.round(Number(n) || 0).toLocaleString("es-CO")}`;

// ---------- fechas (hora local) ----------
// ?hoy=2026-12-22 en la dirección simula otro día.
const simulado = (() => {
  try { const h = new URLSearchParams(location.search).get("hoy"); return h ? new Date(h.length <= 10 ? `${h}T09:00` : h) : null; } catch { return null; }
})();
export const ahora = () => (simulado && !isNaN(simulado) ? new Date(simulado) : new Date());

export function hoyISO(d = ahora()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
export function deISO(iso) {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d);
}
export function sumarDias(iso, n) {
  const d = deISO(iso);
  d.setDate(d.getDate() + n);
  return hoyISO(d);
}
export const diasEntre = (a, b) => Math.round((deISO(b) - deISO(a)) / 864e5);
export function inicioSemana(iso) {
  const d = deISO(iso);
  const dia = (d.getDay() + 6) % 7; // lunes = 0
  return sumarDias(iso, -dia);
}
const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
export const nombreDia = (iso) => DIAS[deISO(iso).getDay()];
export function fechaCorta(iso) {
  const d = deISO(iso);
  return `${d.getDate()} ${MESES[d.getMonth()]}`;
}
// "hoy", "mañana", "en 3 días", "ayer", "hace 2 días"
export function cuandoVence(iso, hoy = hoyISO()) {
  const n = diasEntre(hoy, iso);
  if (n === 0) return "vence hoy";
  if (n === 1) return "vence mañana";
  if (n > 1 && n <= 6) return `vence en ${n} días`;
  if (n === -1) return "venció ayer";
  if (n < -1) return `venció hace ${-n} días`;
  return `vence el ${fechaCorta(iso)}`;
}

export function momentoDelDia(d = ahora()) {
  const h = d.getHours();
  if (h < 10) return "desayuno";
  if (h < 15) return "almuerzo";
  if (h < 18) return "merienda";
  return "cena";
}
