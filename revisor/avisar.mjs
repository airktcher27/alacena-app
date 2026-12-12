// Alacena · revisor de vencimientos. Lo corre GitHub Actions una vez al día (7:30 a. m. en Bogotá).
//
// 1. Baja tus datos cifrados de alacena-datos y los descifra con la contraseña (secreto ALACENA_CLAVE).
// 2. Si algo de la despensa vence hoy, ya venció o vence en los próximos días (Ajustes → «Avisar con N días»),
//    manda un solo aviso por ntfy con la lista y qué podrías cocinar con eso.
// 3. Guarda que ya avisó ese día (cifrado, en alacena-datos) para no repetirlo.
//
// Este repositorio es público: el registro de cada ejecución lo puede ver cualquiera, así que aquí
// nunca se imprime nada de tu despensa; solo si se mandó el aviso.
import { createGithub } from "../js/comun/github.js";
import { runSync, CAP_GZ } from "../js/comun/sync.js";
import { desdeRegistros } from "../js/registros.js";
import { porVencer, sugerencias, productos, cantidadTexto, diasEntre } from "../js/calculos.js";
import { pathToFileURL } from "node:url";

export const VERSION = "0.1.0";
const H = 3600 * 1000;

export function memoria() {
  const registros = new Map();
  const meta = new Map();
  return {
    async getAllRecords() { return [...registros.values()].map((r) => ({ ...r })); },
    async putRecords(lista) { for (const r of lista) registros.set(`${r.col}/${r.id}`, { ...r }); },
    async getMeta(k) { return meta.get(k); },
    async setMeta(k, v) { meta.set(k, v); },
    async delMeta(k) { meta.delete(k); },
  };
}

// Fecha de hoy en Bogotá (UTC−5 todo el año).
export const hoyBogota = (ms = Date.now()) => new Date(ms - 5 * H).toISOString().slice(0, 10);

function cuando(vence, hoy) {
  const n = diasEntre(hoy, vence);
  if (n < -1) return `venció hace ${-n} días`;
  if (n === -1) return "venció ayer";
  if (n === 0) return "vence hoy";
  if (n === 1) return "vence mañana";
  return `vence en ${n} días`;
}

// El aviso del día, o null si no hay nada que avisar.
export function avisoDelDia(d, hoy) {
  const dias = Number.isFinite(d.ajustes?.diasAviso) ? d.ajustes.diasAviso : 2;
  const lista = porVencer(d, hoy, dias);
  if (!lista.length) return null;
  const prods = productos(d);
  const lineas = lista.slice(0, 8).map((e) => {
    const p = e.productoId ? prods.get(e.productoId) : null;
    const cant = p ? cantidadTexto(p, e.cantidad) : e.sobra ? `${e.cantidad} ${e.cantidad === 1 ? "porción" : "porciones"}` : "";
    return `• ${e.nombre}${cant ? ` (${cant})` : ""}: ${cuando(e.vence, hoy)}`;
  });
  if (lista.length > 8) lineas.push(`• y ${lista.length - 8} más`);
  const ids = new Set(lista.map((e) => e.productoId).filter(Boolean));
  const ideas = sugerencias(d, { hoy })
    .filter((s) => s.faltan.length === 0 && s.receta.ingredientes.some((i) => ids.has(i.productoId)))
    .slice(0, 2)
    .map((s) => s.receta.nombre);
  if (ideas.length) lineas.push("", `Con eso puedes cocinar: ${ideas.join(" o ")}.`);
  const urgentes = lista.filter((e) => e.vence <= hoy).length;
  return {
    titulo: lista.length === 1 ? `Usa primero: ${lista[0].nombre}` : `Usa primero: ${lista.length} cosas de la despensa`,
    mensaje: lineas.join("\n"),
    prioridad: urgentes ? 4 : 3,
    etiquetas: ["hourglass_flowing_sand"],
  };
}

export async function mandar(ajustes, aviso, { fetchFn = fetch, url = "" } = {}) {
  const servidor = (ajustes.ntfyServidor || "https://ntfy.sh").replace(/\/+$/, "");
  const cuerpo = { topic: ajustes.ntfyTema.trim(), title: aviso.titulo, message: aviso.mensaje, priority: aviso.prioridad, tags: aviso.etiquetas };
  if (url) cuerpo.click = url;
  const headers = { "Content-Type": "application/json" };
  if (ajustes.ntfyToken) headers.Authorization = `Bearer ${ajustes.ntfyToken}`;
  try {
    const r = await fetchFn(servidor + "/", { method: "POST", headers, body: JSON.stringify(cuerpo) });
    return r.ok;
  } catch {
    return false;
  }
}

export async function revisar({ store, ahora = () => Date.now(), fetchFn = fetch, urlApp = "", log = () => {} }) {
  const vivos = (await store.getAllRecords()).filter((r) => !r.deleted);
  const d = desdeRegistros(vivos);
  const marca = (r) => ({ deleted: false, ...r, updatedAt: ahora(), dev: "revisor" });
  const cambios = [marca({ col: "revisor", id: "ultimo", t: ahora(), version: VERSION })];
  let mandado = false;
  const hoy = hoyBogota(ahora());
  const ya = d.avisos.some((a) => a.id === hoy);
  if (d.ajustes.ntfyTema && d.ajustes.avisos !== false && !ya) {
    const aviso = avisoDelDia(d, hoy);
    if (aviso && (await mandar(d.ajustes, aviso, { fetchFn, url: urlApp ? `${urlApp}#cocinar` : "" }))) {
      mandado = true;
      cambios.push(marca({ col: "avisos", id: hoy, t: ahora() }));
    }
  }
  const yo = vivos.find((r) => r.col === "dispositivos" && r.id === "revisor");
  if (!yo || yo.version !== VERSION || ahora() - (yo.seenAt || 0) > 7 * 864e5) {
    cambios.push(marca({ col: "dispositivos", id: "revisor", caps: [CAP_GZ], version: VERSION, name: "GitHub Actions", seenAt: ahora() }));
  }
  log(mandado ? "Aviso mandado." : "Nada que avisar hoy.");
  return { cambios, mandado };
}

export async function ejecutar({ gh, clave, log = () => {}, ...opciones }) {
  if (!(await gh.get())) {
    log("Todavía no hay datos: abre la app y conéctala con GitHub.");
    return { cambios: [], mandado: false };
  }
  const store = memoria();
  const getPassphrase = async () => clave;
  await runSync({ store, gh, getPassphrase });
  const res = await revisar({ store, log, ...opciones });
  await store.putRecords(res.cambios);
  await runSync({ store, gh, getPassphrase });
  return res;
}

export async function principal(env = process.env) {
  const token = env.ALACENA_TOKEN;
  const clave = env.ALACENA_CLAVE;
  if (!token || !clave) {
    console.log("::notice::Falta configurar los secretos ALACENA_TOKEN y ALACENA_CLAVE (ver README). No se revisó nada.");
    return 0;
  }
  const [owner, repo] = (env.ALACENA_DATOS || "").split("/");
  const gh = createGithub({ owner, repo: repo || "alacena-datos", branch: "main", path: "datos.enc.json", token, fetchFn: fetch });
  const urlApp = owner ? `https://${owner.toLowerCase()}.github.io/alacena-app/` : "";
  await ejecutar({ gh, clave, urlApp, log: (m) => console.log(m) });
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  principal().then(
    (c) => process.exit(c),
    (e) => {
      const pistas = {
        WRONG_KEY: "La contraseña (ALACENA_CLAVE) no abre los datos.",
        BAD_TOKEN: "El token (ALACENA_TOKEN) no es válido o venció.",
        REPO_NOT_FOUND: "No encuentro alacena-datos con ese token.",
      };
      console.log(`::error::${pistas[e.code] || `Falló la revisión (${e.code || "error"}).`}`);
      process.exit(1);
    }
  );
}
