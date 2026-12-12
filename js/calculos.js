// Cálculos de Alacena, sin DOM (se prueban con `node --test pruebas/`):
// productos y sus calorías, despensa, qué puedes cocinar, «Lo cociné», lista de compras y modo mercado.
import { productosBase, recetasBase, duraDias, SECCIONES } from "./catalogo.js";

const r1 = (n) => Math.round(n * 10) / 10;
const r2 = (n) => Math.round(n * 100) / 100;
const MARGEN = 0.9; // con el 90 % de lo que pide la receta ya cuenta como «lo tienes»

// ---------- fechas (sin depender de nucleo.js, que toca el navegador) ----------
const deISO = (s) => { const [a, m, d] = s.split("-").map(Number); return new Date(a, m - 1, d); };
const aISO = (f) => `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, "0")}-${String(f.getDate()).padStart(2, "0")}`;
export const sumarDias = (iso, n) => { const f = deISO(iso); f.setDate(f.getDate() + n); return aISO(f); };
export const diasEntre = (a, b) => Math.round((deISO(b) - deISO(a)) / 864e5);

// ---------- productos ----------
// Une los productos base con tus cambios (mismo id) y los que creaste. Los marcados `borrado` desaparecen.
export function productos(d) {
  const mapa = new Map(productosBase().map((p) => [p.id, p]));
  for (const p of d.productos || []) {
    if (p.borrado) { mapa.delete(p.id); continue; }
    mapa.set(p.id, { ...(mapa.get(p.id) || {}), ...p });
  }
  return mapa;
}
export const listaProductos = (d) => [...productos(d).values()].sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));

// Gramos (o ml) que pesa una cantidad en la unidad del producto.
export function gramos(producto, cantidad) {
  if (!producto || !(cantidad > 0)) return 0;
  return producto.unidad === "u" ? cantidad * (producto.gU || 100) : cantidad;
}

// Calorías y proteína por 100 g (o 100 ml). Si el producto está en Gym, mandan los valores de Gym.
export function valores(producto, alimentosGym = null) {
  const g = producto?.gymId && alimentosGym ? alimentosGym.get(producto.gymId) : null;
  if (g) {
    if (g.modo === "unidad") {
      const gU = producto.gU || 100;
      return { kcal: ((g.kcal || 0) * 100) / gU, proteina: ((g.proteina || 0) * 100) / gU, deGym: true };
    }
    return { kcal: g.kcal || 0, proteina: g.proteina || 0, deGym: true };
  }
  return { kcal: producto?.kcal || 0, proteina: producto?.proteina || 0, deGym: false };
}

export function nutrientesDe(producto, cantidad, alimentosGym = null) {
  const v = valores(producto, alimentosGym);
  const f = gramos(producto, cantidad) / 100;
  return { kcal: v.kcal * f, proteina: v.proteina * f };
}

// «300 g», «6 huevos», «1 lata», «1,5 l», «½ aguacate».
export function plural(palabra, n) {
  if (!palabra || Math.abs(n - 1) < 1e-9 || n < 1) return palabra;
  if (/ón$/.test(palabra)) return palabra.replace(/ón$/, "ones");
  if (/[aeiouáéó]$/i.test(palabra)) return `${palabra}s`;
  if (/z$/.test(palabra)) return palabra.replace(/z$/, "ces");
  return `${palabra}es`;
}
const FRACCIONES = [[0.25, "¼"], [0.5, "½"], [0.75, "¾"], [1 / 3, "⅓"]];
function numeroBonito(n) {
  const entero = Math.floor(n + 1e-9);
  const resto = n - entero;
  if (resto < 0.02) return String(entero);
  const fr = FRACCIONES.find(([v]) => Math.abs(resto - v) < 0.03);
  if (fr) return entero ? `${entero} ${fr[1]}` : fr[1];
  return String(r1(n)).replace(".", ",");
}
export function cantidadTexto(producto, cantidad) {
  if (cantidad == null || Number.isNaN(cantidad)) return "";
  const u = producto?.unidad || "g";
  if (u === "u") {
    const nombre = producto?.nombreUnidad || "unidad";
    return `${numeroBonito(cantidad)} ${plural(nombre, cantidad)}`;
  }
  const corto = u === "ml" ? ["ml", "l"] : ["g", "kg"];
  if (cantidad >= 1000) return `${String(r2(cantidad / 1000)).replace(".", ",")} ${corto[1]}`;
  return `${Math.round(cantidad)} ${corto[0]}`;
}

// «2 huevos», «½ plátano maduro», «1 lata de atún», «150 g de pollo», «sal».
export function ingredienteTexto(producto, cantidad) {
  const nombre = producto.nombre.toLowerCase();
  if (producto.basico) return nombre;
  const cant = cantidadTexto(producto, cantidad);
  if (producto.unidad === "u") {
    const u = (producto.nombreUnidad || "").toLowerCase();
    if (u && nombre.startsWith(u)) return `${cant}${nombre.slice(u.length)}`;
  }
  return `${cant} de ${nombre}`;
}

// ---------- despensa ----------
export const existenciasDe = (d, productoId) => (d.existencias || []).filter((e) => e.productoId === productoId && e.cantidad > 0);
export const disponible = (d, productoId) => r2(existenciasDe(d, productoId).reduce((s, e) => s + e.cantidad, 0));

// Primera fecha de «usar antes de» de lo que tienes de un producto.
export function venceAntes(d, productoId) {
  const fechas = existenciasDe(d, productoId).map((e) => e.vence).filter(Boolean).sort();
  return fechas[0] || null;
}

// Lo que vence (o ya venció) dentro de `dias` días, de lo más urgente a lo menos.
export function porVencer(d, hoy, dias = 2) {
  const limite = sumarDias(hoy, dias);
  return (d.existencias || [])
    .filter((e) => e.cantidad > 0 && e.vence && e.vence <= limite)
    .sort((a, b) => a.vence.localeCompare(b.vence) || a.nombre.localeCompare(b.nombre, "es"));
}

// Agrega a la despensa. Si ya hay del mismo producto, en el mismo lugar y con la misma fecha, se suma ahí.
export function guardarExistencia(d, { productoId = null, nombre, lugar, cantidad, vence = null, ...extra }, { hoy, nuevoId }) {
  d.existencias ||= [];
  const igual = productoId && d.existencias.find((e) => e.productoId === productoId && e.lugar === lugar && (e.vence || null) === (vence || null) && !e.sobra);
  if (igual) { igual.cantidad = r2(igual.cantidad + cantidad); return igual; }
  const e = { id: nuevoId(), productoId, nombre, lugar, cantidad: r2(cantidad), vence: vence || null, agregado: hoy, ...extra };
  d.existencias.push(e);
  return e;
}

// Fecha propuesta de «usar antes de» al comprar o guardar algo.
export function venceSugerido(producto, lugar, hoy) {
  const dias = duraDias(producto, lugar);
  return dias == null ? null : sumarDias(hoy, dias);
}

// Saca una cantidad de un producto, primero lo que vence antes. Devuelve lo que no alcanzó.
export function sacar(d, productoId, cantidad) {
  let falta = cantidad;
  const orden = existenciasDe(d, productoId).sort((a, b) => (a.vence || "9999").localeCompare(b.vence || "9999") || (a.agregado || "").localeCompare(b.agregado || ""));
  for (const e of orden) {
    if (falta <= 1e-9) break;
    const usa = Math.min(e.cantidad, falta);
    e.cantidad = r2(e.cantidad - usa);
    falta = r2(falta - usa);
  }
  d.existencias = (d.existencias || []).filter((e) => e.cantidad > 1e-9);
  return Math.max(0, falta);
}

// ---------- recetas ----------
export function recetas(d) {
  const mapa = new Map(recetasBase().map((r) => [r.id, r]));
  for (const r of d.recetas || []) {
    if (r.borrado) { mapa.delete(r.id); continue; }
    mapa.set(r.id, { ...(mapa.get(r.id) || {}), ...r });
  }
  const estados = new Map((d.recetasEstado || []).map((e) => [e.id, e]));
  return [...mapa.values()].map((r) => ({ ...r, estado: estados.get(r.id) || {} }));
}
export const recetaDe = (d, id) => recetas(d).find((r) => r.id === id) || null;

// Calorías y proteína por porción.
export function nutrientesReceta(d, receta, alimentosGym = null, prods = productos(d)) {
  let kcal = 0, proteina = 0;
  for (const i of receta.ingredientes) {
    const p = prods.get(i.productoId);
    if (!p || i.opcional) continue;
    const n = nutrientesDe(p, i.cantidad, alimentosGym);
    kcal += n.kcal;
    proteina += n.proteina;
  }
  const porciones = receta.porciones || 1;
  return { kcal: Math.round(kcal / porciones), proteina: r1(proteina / porciones) };
}

// Qué tienes y qué falta para cocinar `porciones` (por defecto, la receta completa).
export function evaluar(d, receta, { hoy, porciones = receta.porciones || 1, prods = productos(d), diasPronto = 3 } = {}) {
  const factor = porciones / (receta.porciones || 1);
  const faltan = [];
  const opcionalesFaltan = [];
  const usaPronto = [];
  let justo = 0;
  for (const i of receta.ingredientes) {
    const p = prods.get(i.productoId);
    if (!p || p.basico) continue;
    const necesita = r2(i.cantidad * factor);
    const tiene = disponible(d, p.id);
    if (tiene + 1e-9 < necesita * MARGEN) {
      (i.opcional ? opcionalesFaltan : faltan).push({ productoId: p.id, nombre: p.nombre, necesita, tiene, falta: r2(necesita - tiene) });
      continue;
    }
    if (tiene < necesita * 1.2 && p.minimo && tiene - necesita < p.minimo) justo++;
    const vence = venceAntes(d, p.id);
    if (vence && hoy && diasEntre(hoy, vence) <= diasPronto) usaPronto.push({ productoId: p.id, nombre: p.nombre, vence });
  }
  const estado = faltan.length === 0 ? "tienes" : faltan.length === 1 ? "falta1" : "faltan";
  return { estado, faltan, opcionalesFaltan, usaPronto, justo, factor };
}

// Recetas ordenadas: primero las que puedes cocinar ya, luego las que usan lo que vence pronto.
export function sugerencias(d, { hoy, momento = null, alimentosGym = null, restante = null, incluirOcultas = false } = {}) {
  const prods = productos(d);
  return recetas(d)
    .filter((r) => incluirOcultas || !r.estado.oculta)
    .filter((r) => !momento || (r.momentos || []).includes(momento))
    .map((r) => {
      const ev = evaluar(d, r, { hoy, prods });
      const nut = nutrientesReceta(d, r, alimentosGym, prods);
      return { receta: r, ...ev, ...nut, cabe: restante ? cabeHoy(nut, restante) : null };
    })
    .sort((a, b) =>
      a.faltan.length - b.faltan.length
      || b.usaPronto.length - a.usaPronto.length
      || Number(!!b.receta.estado.favorita) - Number(!!a.receta.estado.favorita)
      || a.justo - b.justo
      || a.receta.nombre.localeCompare(b.receta.nombre, "es"));
}

// ---------- Gym: lo que queda hoy ----------
export function restanteHoy(gym, hoy) {
  if (!gym) return null;
  const a = gym.ajustes || {};
  if (!(a.metaKcal > 0)) return null;
  const del = (gym.comidas || []).filter((c) => c.fecha === hoy);
  const kcal = del.reduce((s, c) => s + (c.kcal || 0), 0);
  const proteina = del.reduce((s, c) => s + (c.proteina || 0), 0);
  return { meta: a.metaKcal, metaProteina: a.metaProteina || 0, comido: kcal, proteinaComida: r1(proteina), kcal: a.metaKcal - kcal, proteina: r1((a.metaProteina || 0) - proteina) };
}

// ¿Cabe una porción en lo que te queda hoy? (con 50 kcal de holgura)
export function cabeHoy(nut, restante) {
  if (!restante) return null;
  const sobra = restante.kcal - nut.kcal;
  return { cabe: sobra >= -50, sobra: Math.round(sobra), proteinaQueda: r1(restante.proteina - nut.proteina) };
}

// ---------- «Lo cociné» ----------
// Saca los ingredientes de la despensa, guarda las porciones que no comiste como sobras y
// devuelve la comida para anotar en Gym (una entrada por receta, en porciones).
export function cocinar(d, receta, { porciones = receta.porciones || 1, comer = 1, momento, hoy, ahoraISO, nuevoId, alimentosGym = null }) {
  const prods = productos(d);
  const factor = porciones / (receta.porciones || 1);
  const sinAlcanzar = [];
  for (const i of receta.ingredientes) {
    const p = prods.get(i.productoId);
    if (!p || p.basico) continue;
    if (i.opcional && disponible(d, p.id) <= 0) continue;
    const falta = sacar(d, p.id, r2(i.cantidad * factor));
    if (falta > 0 && !i.opcional) sinAlcanzar.push({ productoId: p.id, nombre: p.nombre, falta });
  }
  const nut = nutrientesReceta(d, receta, alimentosGym, prods);
  const sobran = r2(Math.max(0, porciones - comer));
  let sobra = null;
  if (sobran > 0) {
    sobra = guardarExistencia(d, {
      nombre: `${receta.nombre} (sobra)`, lugar: "nevera", cantidad: sobran, vence: sumarDias(hoy, 3), sobra: true,
      recetaId: receta.id, kcalPorcion: nut.kcal, proteinaPorcion: nut.proteina,
    }, { hoy, nuevoId });
  }
  d.cocinado ||= [];
  d.cocinado.push({ id: nuevoId(), recetaId: receta.id, nombre: receta.nombre, fecha: hoy, momento, porciones, comer, kcal: nut.kcal, proteina: nut.proteina });
  marcarCocinada(d, receta.id, hoy);
  const comida = comer > 0 ? comidaGym({ id: `receta:${receta.id}`, nombre: receta.nombre }, nut, comer, { momento, hoy, ahoraISO, nuevoId }) : null;
  return { comida, sobra, sinAlcanzar, nut };
}

// Comer una sobra guardada: baja la porción y devuelve la comida para Gym.
export function comerSobra(d, existencia, { porciones = 1, momento, hoy, ahoraISO, nuevoId }) {
  const come = Math.min(porciones, existencia.cantidad);
  existencia.cantidad = r2(existencia.cantidad - come);
  d.existencias = d.existencias.filter((e) => e.cantidad > 1e-9);
  const nombre = existencia.nombre.replace(/ \(sobra\)$/, "");
  return comidaGym({ id: `receta:${existencia.recetaId || existencia.id}`, nombre }, { kcal: existencia.kcalPorcion || 0, proteina: existencia.proteinaPorcion || 0 }, come, { momento, hoy, ahoraISO, nuevoId });
}

function marcarCocinada(d, recetaId, hoy) {
  d.recetasEstado ||= [];
  let e = d.recetasEstado.find((x) => x.id === recetaId);
  if (!e) { e = { id: recetaId }; d.recetasEstado.push(e); }
  e.veces = (e.veces || 0) + 1;
  e.ultima = hoy;
}

// Mismo formato que una comida anotada en Gym. Si luego la editas allá, Gym usa estos valores por porción.
export function comidaGym(alimento, nutPorcion, porciones, { momento, hoy, ahoraISO, nuevoId }) {
  return {
    id: nuevoId(), fecha: hoy, momento, alimentoId: alimento.id, nombre: alimento.nombre,
    modo: "unidad", unidad: porciones === 1 ? "porción" : "porciones", cantidad: porciones,
    kcal: Math.round(nutPorcion.kcal * porciones), proteina: r1(nutPorcion.proteina * porciones), creada: ahoraISO,
  };
}

// Alimento nuevo para Gym desde un producto (código de barras o creado a mano).
export function alimentoGym(producto, { nuevoId }) {
  return {
    id: producto.gymId || nuevoId(), nombre: producto.nombre, modo: producto.unidad === "ml" ? "ml" : "gramos",
    kcal: Math.round(producto.kcal || 0), proteina: r1(producto.proteina || 0), unidad: producto.unidad === "ml" ? "ml" : "g",
    porcion: producto.unidad === "u" ? producto.gU || 100 : 100, nota: "Desde Alacena (por 100 g o 100 ml)",
  };
}

// ---------- lista de compras ----------
// Cada cosa lleva `mod` (cuándo se cambió) para fusionar la lista compartida sin pisar cambios.
export const listaAbierta = (d) => (d.lista || []).filter((x) => !x.borrado);

export function objetivo(producto) {
  if (!(producto?.minimo > 0)) return 0;
  return producto.objetivo > 0 ? producto.objetivo : producto.minimo * 2;
}

// Lo que está por debajo de su mínimo y aún no está en la lista.
export function bajoMinimo(d) {
  const enLista = new Set(listaAbierta(d).filter((x) => !x.hecho).map((x) => x.productoId).filter(Boolean));
  return listaProductos(d)
    .filter((p) => p.minimo > 0 && !p.oculto && !enLista.has(p.id))
    .map((p) => ({ producto: p, tiene: disponible(d, p.id) }))
    .filter((x) => x.tiene < x.producto.minimo)
    .map((x) => ({ ...x, cantidad: redondearCompra(x.producto, objetivo(x.producto) - x.tiene) }));
}

// Cantidades de compra razonables: unidades enteras, gramos de 50 en 50 (o de 250 si es mucho).
export function redondearCompra(producto, cantidad) {
  if (!(cantidad > 0)) return 0;
  if (producto?.unidad === "u") return Math.ceil(cantidad - 1e-9);
  const paso = cantidad > 600 ? 250 : 50;
  return Math.ceil(cantidad / paso - 1e-9) * paso;
}

// Agrega cosas a la lista. Si ya hay una pendiente del mismo producto, suma (origen receta/plan) o deja la mayor.
export function agregarALista(d, items, { origen = "manual", nuevoId, ahora, sumar = origen !== "minimo" }) {
  d.lista ||= [];
  const prods = productos(d);
  const cambiados = [];
  for (const it of items) {
    const p = it.productoId ? prods.get(it.productoId) : null;
    const abierta = it.productoId && d.lista.find((x) => !x.borrado && !x.hecho && x.productoId === it.productoId);
    if (abierta) {
      if (it.cantidad > 0) abierta.cantidad = r2(sumar ? (abierta.cantidad || 0) + it.cantidad : Math.max(abierta.cantidad || 0, it.cantidad));
      abierta.mod = ahora;
      cambiados.push(abierta);
      continue;
    }
    const x = {
      id: nuevoId(), productoId: it.productoId || null, nombre: it.nombre || p?.nombre || "?", cantidad: it.cantidad > 0 ? r2(it.cantidad) : null,
      seccion: it.seccion || p?.seccion || "otros", hecho: false, origen, mod: ahora, ...(it.recetaId ? { recetaId: it.recetaId } : {}),
    };
    d.lista.push(x);
    cambiados.push(x);
  }
  return cambiados;
}

// Lo que te falta para las recetas de la semana (lo que ya tienes se descuenta una sola vez).
export function faltantesPlan(d, { desde, hasta }) {
  const prods = productos(d);
  const necesita = new Map();
  for (const pl of d.plan || []) {
    if (pl.fecha < desde || pl.fecha > hasta || pl.hecho) continue;
    const r = recetaDe(d, pl.recetaId);
    if (!r) continue;
    const factor = (pl.porciones || 1) / (r.porciones || 1);
    for (const i of r.ingredientes) {
      const p = prods.get(i.productoId);
      if (!p || p.basico || i.opcional) continue;
      necesita.set(p.id, (necesita.get(p.id) || 0) + i.cantidad * factor);
    }
  }
  const enLista = new Map(listaAbierta(d).filter((x) => !x.hecho && x.productoId).map((x) => [x.productoId, x.cantidad || 0]));
  const r = [];
  for (const [id, cant] of necesita) {
    const p = prods.get(id);
    const falta = cant - disponible(d, id) - (enLista.get(id) || 0);
    if (falta > cant * (1 - MARGEN) && falta > 1e-9) r.push({ producto: p, necesita: r2(cant), cantidad: redondearCompra(p, falta) });
  }
  return r.sort((a, b) => a.producto.nombre.localeCompare(b.producto.nombre, "es"));
}

// Lista agrupada por sección (en el orden en que se recorre el mercado).
export function listaPorSeccion(d, { conHechos = true } = {}) {
  const grupos = new Map();
  for (const x of listaAbierta(d)) {
    if (!conHechos && x.hecho) continue;
    const s = SECCIONES[x.seccion] ? x.seccion : "otros";
    if (!grupos.has(s)) grupos.set(s, []);
    grupos.get(s).push(x);
  }
  return [...grupos.entries()]
    .sort((a, b) => SECCIONES[a[0]].orden - SECCIONES[b[0]].orden)
    .map(([seccion, items]) => ({ seccion, items: items.sort((a, b) => Number(a.hecho) - Number(b.hecho) || a.nombre.localeCompare(b.nombre, "es")) }));
}

// La lista como texto, para mandarla por WhatsApp o copiarla.
export function textoLista(d) {
  const prods = productos(d);
  const partes = [];
  for (const { seccion, items } of listaPorSeccion(d, { conHechos: false })) {
    partes.push(`${SECCIONES[seccion].icono} ${SECCIONES[seccion].nombre}`);
    for (const x of items) {
      const p = x.productoId ? prods.get(x.productoId) : null;
      const cant = x.cantidad ? ` (${cantidadTexto(p || { unidad: x.unidad || "u", nombreUnidad: "unidad" }, x.cantidad)})` : "";
      partes.push(`• ${x.nombre}${cant}`);
    }
    partes.push("");
  }
  return partes.length ? `🛒 Lista de mercado\n\n${partes.join("\n").trim()}` : "";
}

// Fusión de la lista compartida: gana el cambio más reciente de cada cosa; lo borrado queda como lápida.
export function fusionarLista(local, remoto) {
  const mapa = new Map((local || []).map((x) => [x.id, x]));
  let cambio = false;
  for (const x of remoto || []) {
    const y = mapa.get(x.id);
    if (!y || (x.mod || 0) > (y.mod || 0)) { mapa.set(x.id, x); cambio = true; }
  }
  return { lista: [...mapa.values()], cambio };
}

// Las lápidas de más de 30 días ya no hacen falta.
export function limpiarLista(lista, ahora) {
  return (lista || []).filter((x) => !x.borrado || ahora - (x.mod || 0) < 30 * 864e5);
}

// ---------- modo mercado ----------
// Lo marcado pasa a la despensa (con su fecha sugerida) y sale de la lista. Devuelve el total pagado.
export function cerrarMercado(d, { hoy, ahora, nuevoId }) {
  const prods = productos(d);
  const comprados = listaAbierta(d).filter((x) => x.hecho);
  const guardados = [];
  let total = 0;
  for (const x of comprados) {
    total += x.precio > 0 ? x.precio : 0;
    const p = x.productoId ? prods.get(x.productoId) : null;
    if (p && x.cantidad > 0 && p.seccion !== "aseo") {
      const lugar = x.lugar || p.lugar || "alacena";
      guardados.push(guardarExistencia(d, { productoId: p.id, nombre: p.nombre, lugar, cantidad: x.cantidad, vence: venceSugerido(p, lugar, hoy) }, { hoy, nuevoId }));
    }
    x.borrado = true;
    x.mod = ahora;
  }
  const mercado = { id: nuevoId(), fecha: hoy, items: comprados.map((x) => ({ nombre: x.nombre, cantidad: x.cantidad, precio: x.precio || 0 })), total };
  d.mercados ||= [];
  d.mercados.push(mercado);
  return { mercado, guardados, total, comprados: comprados.length };
}

// ---------- plan de la semana ----------
export function planSemana(d, inicio) {
  const fin = sumarDias(inicio, 6);
  return (d.plan || []).filter((p) => p.fecha >= inicio && p.fecha <= fin);
}

// ---------- lo que se busca desde Inicio ----------
export function buscables(d) {
  const prods = productos(d);
  const r = [];
  for (const e of d.existencias || []) {
    const p = e.productoId ? prods.get(e.productoId) : null;
    r.push({ titulo: e.nombre, texto: `${e.nombre} ${e.lugar}`, detalle: `${cantidadTexto(p || { unidad: "u", nombreUnidad: "porción" }, e.cantidad)} · ${e.lugar}`, hash: "#despensa" });
  }
  for (const rec of recetas(d)) {
    if (rec.estado.oculta) continue;
    const ing = rec.ingredientes.map((i) => prods.get(i.productoId)?.nombre || "").join(" ");
    r.push({ titulo: rec.nombre, texto: `${rec.nombre} ${ing}`, detalle: "Receta", hash: `#receta=${rec.id}` });
  }
  return r;
}

// ---------- recetas propias ----------
const norm = (t) => String(t ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
// «150 g pollo», «2 huevos», «½ aguacate», «1 kg arroz», «sal».
export function leerIngrediente(linea, lista) {
  let t = linea.trim();
  if (!t) return null;
  const opcional = /\(opcional\)/i.test(t);
  t = t.replace(/\(opcional\)/i, "").trim();
  const frac = { "½": 0.5, "¼": 0.25, "¾": 0.75, "⅓": 1 / 3 };
  const m = t.match(/^([\d.,]+(?:\s*\/\s*\d+)?|[½¼¾⅓])\s*(kg|kilos?|g|gr|gramos?|ml|l|litros?|u|unidades?|und)?\.?\s+(?:de\s+)?(.+)$/i);
  let cantidad = 1, unidad = null, nombre = t;
  if (m) {
    const c = m[1];
    cantidad = frac[c] ?? (c.includes("/") ? Number(c.split("/")[0]) / Number(c.split("/")[1]) : Number(c.replace(",", ".")));
    unidad = (m[2] || "").toLowerCase();
    nombre = m[3];
  }
  if (/^(kg|kilo)/.test(unidad)) cantidad *= 1000;
  if (/^(l$|litro)/.test(unidad)) cantidad *= 1000;
  const n = norm(nombre).replace(/s$/, "");
  const candidatos = lista.map((p) => ({ p, k: norm(p.nombre) }));
  const p = candidatos.find((x) => x.k === norm(nombre) || x.k === n)?.p
    || candidatos.find((x) => x.k.startsWith(n))?.p
    || candidatos.find((x) => x.k.split(/\s+/).some((w) => w.replace(/s$/, "") === n))?.p
    || candidatos.find((x) => x.k.includes(n) || n.includes(x.k))?.p;
  if (!p) return { error: nombre };
  return { productoId: p.id, cantidad: Math.round(cantidad * 100) / 100, ...(opcional ? { opcional: true } : {}) };
}
