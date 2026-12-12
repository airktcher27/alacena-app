// Escribir en otras apps tuyas (Gym y Finanzas) desde Alacena, igual que Viaje y las acciones rápidas de Inicio:
// se escriben registros con el mismo formato que produce cada app, en su base de este dispositivo,
// y se suben a SU repo con SU token y la clave que esa app ya guardó aquí. Si no se puede subir,
// el cambio queda guardado y la app lo sube al abrirla.
import { openStore } from "./comun/store.js";
import { createGithub } from "./comun/github.js";
import { runSync } from "./comun/sync.js";

export const APPS = {
  gym: { nombre: "Gym", carpeta: "gym-app", db: "gym", cfg: "gym:sync" },
  finanzas: { nombre: "Finanzas", carpeta: "finanzas-app", db: "finanzas", cfg: "finanzas.cfg" },
};
export const urlApp = (id) => new URL(`../${APPS[id].carpeta}/`, location.href).href;

function leerConfig(id) {
  try {
    const c = JSON.parse(localStorage.getItem(APPS[id].cfg));
    return c && c.owner && c.repo && c.token ? c : null;
  } catch {
    return null;
  }
}

export async function existe(id) {
  if (!indexedDB.databases) return true;
  try { return (await indexedDB.databases()).some((d) => d.name === APPS[id].db); } catch { return true; }
}

const abiertas = {};
async function abrir(id) {
  if (!(await existe(id))) throw Object.assign(new Error(`Abre ${APPS[id].nombre} una vez en este dispositivo.`), { code: "SIN_APP" });
  return (abiertas[id] ||= openStore(APPS[id].db));
}

export async function registrosDe(id) {
  const store = await abrir(id);
  return (await store.getAllRecords()).filter((r) => !r.deleted);
}

// Lo que Alacena necesita de Gym: tus metas, tus alimentos (por id) y lo que anotaste.
export async function leerGym() {
  if (!(await existe("gym"))) return null;
  try {
    const regs = await registrosDe("gym");
    if (!regs.length) return null;
    const limpio = ({ col, updatedAt, dev, deleted, trash, ...r }) => r;
    const ajustes = limpio(regs.find((r) => r.col === "ajustes" && r.id === "general") || {});
    const alimentos = new Map(regs.filter((r) => r.col === "alimentos").map((r) => [r.id, limpio(r)]));
    const comidas = regs.filter((r) => r.col === "comidas").map(limpio);
    return { ajustes, alimentos, comidas };
  } catch {
    return null;
  }
}

export async function escribir(id, registros) {
  const store = await abrir(id);
  const dev = (await store.getMeta("deviceId")) || "alacena";
  const ahora = Date.now();
  await store.putRecords(registros.map((r) => ({ deleted: false, ...r, updatedAt: ahora, dev })));
  await store.setMeta("cambioLocal", ahora);
  return subir(id, store);
}

async function subir(id, store) {
  const cfg = leerConfig(id);
  if (!cfg) return { subido: false, motivo: "sin-conexion-github" };
  const clave = await store.getMeta("syncKey");
  if (!clave) return { subido: false, motivo: "sin-clave" };
  if (navigator.onLine === false) return { subido: false, motivo: "sin-internet" };
  const gh = createGithub({ owner: cfg.owner, repo: cfg.repo, branch: cfg.branch || "main", path: cfg.path || "datos.enc.json", token: cfg.token });
  try {
    const remoto = await gh.get();
    if (remoto) {
      const a = JSON.parse(remoto.text);
      if (!a || a.formato || !a.salt || !a.iv || a.salt !== clave.salt || a.iter !== clave.iter) return { subido: false, motivo: "abre-la-app" };
    }
    await runSync({ store, gh, getPassphrase: async () => { throw Object.assign(new Error("Falta la contraseña"), { code: "NEEDS_PASSPHRASE" }); } });
    return { subido: true };
  } catch (e) {
    return { subido: false, motivo: e.code || (e instanceof TypeError ? "sin-internet" : "error"), mensaje: e.message };
  }
}

export const TEXTO_SUBIDA = {
  "sin-conexion-github": "quedó en este dispositivo (esa app no está conectada a GitHub aquí)",
  "sin-clave": "se subirá cuando abras esa app y escribas la contraseña",
  "sin-internet": "se subirá cuando haya conexión (o al abrir esa app)",
  "abre-la-app": "se subirá cuando abras esa app",
};
export const textoResultado = (app, res) => (res.subido ? `Listo en ${APPS[app].nombre}` : `Guardado en ${APPS[app].nombre}: ${TEXTO_SUBIDA[res.motivo] || res.mensaje || "se subirá al abrirla"}`);
