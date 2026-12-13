// Alacena · arranque, vistas (Cocinar, Despensa, Lista, Semana), diálogos, Gym, Finanzas, lista compartida y ajustes.
import { crearDocumento, ESTADOS } from "./comun/documento.js";
import { aRegistros, desdeRegistros, COLECCIONES } from "./registros.js";
import * as C from "./calculos.js";
import { SECCIONES, LUGARES, MOMENTOS } from "./catalogo.js";
import * as S from "./compartir.js";
import * as B from "./barras.js";
import { escribir, existe as appExiste, registrosDe, leerGym, textoResultado } from "./escritura.js";
import {
  VERSION, ESQUEMA, estado, ganchos, $, $$, escapar, clonar, nuevoId, normalizar, preferencia, guardarPreferencia,
  numero, entero, decimal, pesos, ahora, hoyISO, sumarDias, diasEntre, inicioSemana, nombreDia, fechaCorta, cuandoVence, momentoDelDia,
} from "./nucleo.js";

// Estilos del sistema de diseño "Apps de Mateo" (los colores están en css/temas.css).
const ESTILOS = [
  { id: "sereno", nombre: "Sereno", muestra: ["#f2ede3", "#33452f", "#dce3d0", "#fbf8f2"], letra: "Fraunces, Georgia, serif", peso: 400,
    fuentes: "family=Fraunces:opsz,wght@9..144,400;9..144,500&family=Manrope:wght@400;500;600;700" },
  { id: "daylight", nombre: "Daylight", muestra: ["#f7f5f0", "#7c84d6", "#f7de7e", "#1d2252"], letra: "Outfit, system-ui, sans-serif", peso: 500,
    fuentes: "family=Outfit:wght@300;400;500;600" },
  { id: "panel", nombre: "Panel", muestra: ["#161714", "#ee6b2f", "#d6d9c2", "#2e2f29"], letra: "'Space Grotesk', system-ui, sans-serif", peso: 600,
    fuentes: "family=Space+Grotesk:wght@400;500;600;700&family=DotGothic16" },
  { id: "gatitos", nombre: "Gatitos", muestra: ["#fbf7f0", "#1e1b33", "#f9c393", "#ffffff"], letra: "Fredoka, Nunito, sans-serif", peso: 600,
    fuentes: "family=Fredoka:wght@400;500;600;700&family=Nunito:wght@400;600;700;800" },
  { id: "tinta", nombre: "Tinta", muestra: ["#ffffff", "#111111", "#e4e3de", "#111111"], letra: "Montserrat, Nunito, sans-serif", peso: 800,
    fuentes: "family=Montserrat:wght@500;600;700;800&family=Nunito:wght@400;600;700;800" },
];
// Sobrio viene de la base común (js/apariencia.js): su letra va dentro de la app, sin Google Fonts.
if (window.Apariencia?.ESTILO_SOBRIO) ESTILOS.push(window.Apariencia.ESTILO_SOBRIO);
const Mov = () => window.Movimiento || null;
function estiloCompartido() {
  try { const e = localStorage.getItem("apps:estilo"); if (ESTILOS.some((x) => x.id === e)) return e; } catch {}
  return "sereno";
}

// ---------- datos ----------
const AJUSTES = () => ({ estilo: estiloCompartido(), ntfyServidor: "https://ntfy.sh", ntfyTema: "", ntfyToken: "", avisos: true, diasAviso: 2, compartir: "" });
function datosIniciales() {
  const d = { esquema: ESQUEMA, ajustes: AJUSTES() };
  for (const c of COLECCIONES) d[c] = [];
  return d;
}
function normalizarDatos(d) {
  if (!d || typeof d !== "object") return datosIniciales();
  d.ajustes = { ...AJUSTES(), ...(d.ajustes || {}) };
  for (const c of COLECCIONES) if (!Array.isArray(d[c])) d[c] = [];
  d.esquema = ESQUEMA;
  return d;
}
const D = () => estado.datos;

let listo = false;
const sync = await crearDocumento({
  app: "alacena",
  version: VERSION,
  inicial: datosIniciales,
  aRegistros,
  desdeRegistros,
  pedirContrasena,
  alCambiar: ({ estado: e, mensaje, datosCambiaron }) => {
    if (!listo) return;
    if (datosCambiaron) {
      estado.datos = normalizarDatos(clonar(sync.datos));
      aplicarApariencia();
      revisarCompartida();
      if (!document.querySelector("dialog[open]")) pintarTodo();
    }
    pintarEstadoSync(e, mensaje);
  },
});
function guardar() {
  sync.guardar(clonar(D()));
  avisarCambioLista();
}

// ---------- apariencia ----------
const K_TEMA = "alacena:tema";
const TEMAS = ["auto", "claro", "oscuro", "negro"];
function temaDispositivo() {
  try { const t = localStorage.getItem(K_TEMA); if (TEMAS.includes(t)) return t; } catch {}
  return "auto";
}
function aplicarApariencia() {
  if (!ESTILOS.some((x) => x.id === D().ajustes.estilo)) D().ajustes.estilo = estiloCompartido();
  const estilo = ESTILOS.find((x) => x.id === D().ajustes.estilo);
  const tema = temaDispositivo();
  const modo = tema !== "auto" ? tema : matchMedia("(prefers-color-scheme: light)").matches ? "claro" : "oscuro";
  const raiz = document.documentElement;
  raiz.dataset.estilo = estilo.id;
  raiz.dataset.modo = modo;
  raiz.dataset.tema = modo === "claro" ? "claro" : "oscuro";
  const enlace = $("#fuentes-estilo");
  if (enlace) {
    if (estilo.fuentes) {
      const href = `https://fonts.googleapis.com/css2?${estilo.fuentes}&display=swap`;
      if (enlace.href !== href) enlace.href = href;
    } else if (enlace.hasAttribute("href")) enlace.removeAttribute("href");
  }
  const fondo = colorBarra();
  try {
    localStorage.setItem("alacena:apariencia", JSON.stringify({ tema, estilo: estilo.id, fondo }));
    localStorage.setItem("apps:estilo", estilo.id);
  } catch {}
}
matchMedia("(prefers-color-scheme: light)").addEventListener("change", () => D() && aplicarApariencia());
// El color de la barra del navegador sigue al fondo (también cuando cambia el tono de Sobrio, aquí o en otra app).
function colorBarra() {
  const fondo = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim() || "#1a1d18";
  $('meta[name="theme-color"]').setAttribute("content", fondo);
  return fondo;
}
document.addEventListener("apariencia:cambio", () => {
  const fondo = colorBarra();
  try {
    const a = JSON.parse(localStorage.getItem("alacena:apariencia") || "{}");
    localStorage.setItem("alacena:apariencia", JSON.stringify({ ...a, fondo }));
  } catch {}
});

// ---------- Gym ----------
async function cargarGym() {
  estado.gym = await leerGym();
  return estado.gym;
}
const alimentosGym = () => estado.gym?.alimentos || null;

// ---------- navegación ----------
const VISTAS = ["cocinar", "despensa", "lista", "semana"];
let vista = VISTAS.includes(location.hash.slice(1)) ? location.hash.slice(1) : preferencia("vista", "cocinar");
let filtroMomento = momentoDelDia();
let filtroLugar = preferencia("lugar", "todo");
let modoDespensa = "cosas"; // o "productos"
let verOcultas = false;
let semana = 0;
let mercado = preferencia("mercado", false);

function irA(v, { guardarVista = true } = {}) {
  const antes = vista;
  vista = VISTAS.includes(v) ? v : "cocinar";
  if (guardarVista) guardarPreferencia("vista", vista);
  history.replaceState(null, "", `#${vista}`);
  const cambiar = () => { pintarTodo(); scrollTo({ top: 0 }); };
  if (Mov() && antes !== vista) Mov().transicion(cambiar, VISTAS.indexOf(vista) < VISTAS.indexOf(antes) ? { direccion: "atras" } : {});
  else cambiar();
}
$("#pestanas").addEventListener("click", (e) => { const b = e.target.closest("[data-vista]"); if (b) { if (b.dataset.vista === "despensa") modoDespensa = "cosas"; irA(b.dataset.vista); } });
window.addEventListener("hashchange", leerHash);

function leerHash() {
  const h = decodeURIComponent(location.hash.slice(1));
  if (h.startsWith("unirse=")) { unirse(h.slice(7)); return; }
  if (h.startsWith("receta=")) {
    const id = h.slice(7);
    history.replaceState(null, "", `#${vista}`);
    if (C.recetaDe(D(), id)) abrirReceta(id);
    return;
  }
  if (VISTAS.includes(h) && h !== vista) irA(h);
}

// La entrada escalonada es solo al abrir la app. Gym y la sincronización repintan en el primer instante,
// así que lo que se pinte en ese primer segundo también entra (si no, saltaría a medio camino).
let primerPintado = 0;
function pintarTodo() {
  document.body.dataset.vista = vista;
  for (const b of $$("#pestanas [data-vista]")) b.setAttribute("aria-current", String(b.dataset.vista === vista));
  const html = { cocinar: vistaCocinar, despensa: vistaDespensa, lista: vistaLista, semana: vistaSemana }[vista]();
  $("#vista").innerHTML = html;
  if (!primerPintado) primerPintado = performance.now();
  const pasado = performance.now() - primerPintado;
  decorarVista(pasado < 1000 ? pasado : null);
}

// ---------- movimiento (base común diseno-apps) ----------
// Filas y tarjetas de las listas: se levantan, aparecen al llegar y se acomodan al cambiar.
const PIEZAS = ".receta-tarjeta, .item-despensa, .lista-compras > li, .filas-sobras > li, .dia-plan, .faltan-semana, .total-mercado";
const TOCABLES = ".receta-tarjeta, .item-despensa, .tarjeta.sobra, .fila-plan";
// `entrada`: milisegundos desde el primer pintado (0 al abrir) o null después del primer segundo.
function decorarVista(entrada) {
  const cont = $("#vista");
  for (const el of cont.querySelectorAll(TOCABLES)) el.classList.add("mv-vivo");
  // En orden: cada bloque suelto de la vista y cada fila de sus listas.
  const piezas = [];
  for (const hijo of cont.children) {
    if (hijo.matches(PIEZAS) || !hijo.querySelector(PIEZAS)) piezas.push(hijo);
    else piezas.push(...hijo.querySelectorAll(PIEZAS));
  }
  // Al abrir la app, lo que se ve entra escalonado (efecto 1); el resto aparece al llegar bajando (S1).
  let i = 0;
  const alto = innerHeight || document.documentElement.clientHeight;
  for (const el of piezas) {
    if (entrada !== null && i <= 10 && el.getBoundingClientRect().top < alto) {
      el.classList.add("mv-entra");
      el.style.setProperty("--i", String(i));
      // Si se repinta a mitad de la entrada, la animación sigue donde iba en vez de empezar de nuevo.
      if (entrada > 0) el.style.animationDelay = `${i * 70 - entrada}ms`;
      i++;
    } else if (el.matches(PIEZAS)) el.classList.add("mv-aparece");
  }
}
// Efecto 9: al marcar, sumar, restar o quitar, las filas se deslizan a su nuevo lugar en vez de saltar.
// La vista se pinta entera de nuevo, así que se comparan las posiciones por data-mv-id.
function pintarVivo() {
  const m = Mov();
  if (!m || m.nivel() !== "completo") { pintarTodo(); return; }
  const antes = new Map();
  for (const el of $$("#vista [data-mv-id]")) antes.set(el.dataset.mvId, el.getBoundingClientRect());
  pintarTodo();
  // Se mide después de que movimiento.js marca como vistas las filas nuevas (sin su corrimiento de entrada).
  Promise.resolve().then(() => deslizar(antes));
}
function deslizar(antes) {
  const suave = { duration: 320, easing: "cubic-bezier(.2,.8,.2,1)" };
  for (const el of $$("#vista [data-mv-id]")) {
    const r0 = antes.get(el.dataset.mvId);
    if (!r0) { el.animate([{ opacity: 0, scale: "0.98" }, { opacity: 1, scale: "1" }], suave); continue; }
    const r1 = el.getBoundingClientRect();
    const dx = r0.left - r1.left, dy = r0.top - r1.top;
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1) continue;
    el.animate([{ translate: `${dx}px ${dy}px` }, { translate: "0 0" }], suave);
  }
}
// Efecto 3: botones, chips y opciones se hunden un poco al tocarlos (también los que se pintan después).
const PRESIONABLES = ".boton, .chip, .pestanas button, .segmentado button, .estilo-opcion, .pildora[data-editar-existencia], .lista-elegir button";
function marcarPresionables(base) {
  if (base.matches?.(PRESIONABLES)) base.classList.add("mv-presiona");
  for (const el of base.querySelectorAll?.(PRESIONABLES) || []) el.classList.add("mv-presiona");
}
marcarPresionables(document.body);
new MutationObserver((cambios) => {
  for (const c of cambios) for (const n of c.addedNodes) if (n.nodeType === 1) marcarPresionables(n);
}).observe(document.body, { childList: true, subtree: true });
// Efecto 5: en el PC los diálogos aparecen en su sitio; en el celular suben desde abajo como hoja.
const celular = matchMedia("(max-width: 760px)");
function claseDialogos() {
  for (const d of $$("dialog")) {
    d.classList.toggle("mv-hoja", celular.matches);
    d.classList.toggle("mv-dialogo", !celular.matches);
  }
}
claseDialogos();
celular.addEventListener("change", claseDialogos);

// ---------- piezas comunes ----------
const tituloVista = (t, extra = "") => `<div class="vista-cabeza"><h1>${t}</h1>${extra ? `<div class="botones-fila">${extra}</div>` : ""}</div>`;
const vacio = (texto, boton = "") => `<div class="vacio-grande"><p>${texto}</p>${boton}</div>`;
const chip = (texto, clase = "") => `<span class="pildora ${clase}">${texto}</span>`;
const prods = () => C.productos(D());
const textoCant = (p, cantidad, e = null) => (p ? C.cantidadTexto(p, cantidad) : e?.sobra ? `${decimal(cantidad)} ${cantidad === 1 ? "porción" : "porciones"}` : decimal(cantidad));
const claseVence = (vence, hoy) => {
  if (!vence) return "";
  const n = diasEntre(hoy, vence);
  return n < 0 ? "vencido" : n <= 1 ? "urgente" : n <= 3 ? "pronto" : "";
};
const nutTexto = (n) => `${entero(n.kcal)} kcal · ${decimal(n.proteina)} g proteína`;

// ---------- Cocinar ----------
function vistaCocinar() {
  const d = D();
  const hoy = hoyISO();
  const restante = C.restanteHoy(estado.gym, hoy);
  const momento = filtroMomento === "todo" ? null : filtroMomento;
  const sug = C.sugerencias(d, { hoy, momento, alimentosGym: alimentosGym(), restante });
  const ya = sug.filter((s) => s.estado === "tienes");
  const casi = sug.filter((s) => s.estado === "falta1");
  const otras = sug.filter((s) => s.estado === "faltan");
  const pronto = C.porVencer(d, hoy, Math.max(d.ajustes.diasAviso ?? 2, 2)).filter((e) => !e.sobra);
  const sobras = d.existencias.filter((e) => e.sobra && e.cantidad > 0).sort((a, b) => (a.vence || "").localeCompare(b.vence || ""));
  const partes = [tituloVista("¿Qué cocino?", `<button class="boton" data-accion-app="nueva-receta">+ Receta</button>`)];

  if (restante) {
    const pasado = restante.kcal < 0;
    partes.push(`<div class="tarjeta franja-gym"><span>🏋️ Hoy te quedan</span> <b>${pasado ? "0" : entero(restante.kcal)} kcal</b> <span>y</span> <b>${decimal(Math.max(0, restante.proteina))} g de proteína</b>
      <span class="sutil">· llevas ${entero(restante.comido)} de ${entero(restante.meta)} kcal en Gym</span></div>`);
  } else if (!estado.gym) {
    partes.push(`<p class="ayuda">Abre Gym una vez en este dispositivo y aquí verás si cada receta cabe en lo que te queda del día.</p>`);
  }

  if (!d.existencias.length) {
    partes.push(`<div class="bienvenida tarjeta-destacada">
      <h1>Empieza por lo que tienes</h1>
      <p>Agrega lo que hay en la nevera, el congelador y la alacena. Con eso te digo qué puedes cocinar, qué usar primero y qué falta comprar.</p>
      <div class="botones-fila">
        <button class="boton primario" data-accion-app="agregar">+ Agregar a mano</button>
        ${B.puedeEscanear() ? `<button class="boton" data-accion-app="barras">📷 Código de barras</button>` : ""}
      </div>
    </div>`);
  }

  partes.push(`<div class="chips momentos">${[["todo", "Todo"], ...Object.entries(MOMENTOS).map(([k, m]) => [k, `${m.icono} ${m.nombre}`])]
    .map(([k, t]) => `<button class="chip" data-momento="${k}" aria-pressed="${filtroMomento === k}">${t}</button>`).join("")}</div>`);

  if (pronto.length) {
    partes.push(`<h2 class="subtitulo">⏳ Usa primero</h2><div class="chips usar-primero">${pronto.map((e) =>
      `<button class="pildora ${claseVence(e.vence, hoy)}" data-editar-existencia="${e.id}">${escapar(e.nombre)} · ${cuandoVence(e.vence, hoy)}</button>`).join("")}</div>`);
  }
  if (sobras.length) {
    partes.push(`<h2 class="subtitulo">🥡 Sobras en la nevera</h2><ul class="filas-sobras">${sobras.map((e) => `<li class="tarjeta sobra ${claseVence(e.vence, hoy)}" data-mv-id="s-${e.id}">
      <div class="sobra-cuerpo"><b>${escapar(e.nombre.replace(/ \(sobra\)$/, ""))}</b>
        <span class="sutil">${textoCant(null, e.cantidad, e)} · ${e.kcalPorcion ? `${entero(e.kcalPorcion)} kcal c/u · ` : ""}${e.vence ? cuandoVence(e.vence, hoy) : ""}</span></div>
      <button class="boton boton-chico primario" data-comer-sobra="${e.id}">Comer 1</button>
    </li>`).join("")}</ul>`);
  }

  if (ya.length) partes.push(`<h2 class="subtitulo">✅ Puedes cocinar ya <span class="contador">${ya.length}</span></h2><div class="recetas">${ya.map(tarjetaReceta).join("")}</div>`);
  if (casi.length) partes.push(`<h2 class="subtitulo">🛒 Te falta una cosa <span class="contador">${casi.length}</span></h2><div class="recetas">${casi.map(tarjetaReceta).join("")}</div>`);
  if (otras.length) {
    const abierto = !ya.length && !casi.length;
    partes.push(`<details class="otras-recetas" ${abierto ? "open" : ""}><summary class="subtitulo">Otras recetas <span class="contador">${otras.length}</span></summary><div class="recetas">${otras.map(tarjetaReceta).join("")}</div></details>`);
  }
  if (!sug.length) partes.push(`<p class="vacio">No hay recetas para esta comida.</p>`);
  if (verOcultas) {
    const ocultas = C.recetas(d).filter((r) => r.estado.oculta);
    partes.push(`<h2 class="subtitulo">Recetas ocultas</h2>${ocultas.length ? `<ul class="lista-simple">${ocultas.map((r) => `<li><span>${escapar(r.nombre)}</span><button class="boton boton-chico" data-mostrar-receta="${r.id}">Mostrar</button></li>`).join("")}</ul>` : `<p class="vacio">No has ocultado ninguna.</p>`}`);
  }
  return partes.join("");
}

function tarjetaReceta(s) {
  const r = s.receta;
  const etiquetas = [];
  if (s.estado === "tienes") etiquetas.push(chip("Tienes todo", "ok"));
  else if (s.estado === "falta1") etiquetas.push(chip(`Falta: ${escapar(s.faltan[0].nombre)}`, "alerta"));
  else etiquetas.push(chip(`Faltan ${s.faltan.length}: ${escapar(s.faltan.slice(0, 2).map((f) => f.nombre).join(", "))}${s.faltan.length > 2 ? "…" : ""}`));
  if (s.usaPronto.length) etiquetas.push(chip(`Usa ${escapar(s.usaPronto[0].nombre.toLowerCase())}`, "pronto"));
  if (s.cabe) etiquetas.push(s.cabe.cabe ? chip("Cabe en tu día", "ok") : chip(`Te pasas ${entero(-s.cabe.sobra)} kcal`, "alerta"));
  return `<article class="receta-tarjeta estado-${s.estado}" data-receta="${r.id}" data-mv-id="r-${r.id}" tabindex="0">
    <div class="rt-cabeza"><span class="rt-nombre">${r.estado.favorita ? "★ " : ""}${escapar(r.nombre)}</span><span class="rt-min">${r.minutos ? `${r.minutos} min` : ""}</span></div>
    <div class="rt-datos">${nutTexto(s)} por porción${r.porciones > 1 ? ` · rinde ${r.porciones}` : ""}</div>
    <div class="ev-acciones">${etiquetas.join("")}</div>
  </article>`;
}

// ---------- receta ----------
let recetaAbierta = null;
function abrirReceta(id, { planId = null, modo = "ver" } = {}) {
  const d = D();
  const r = C.recetaDe(d, id);
  if (!r) return;
  recetaAbierta = { id, planId, modo };
  const hoy = hoyISO();
  const P = prods();
  const ev = C.evaluar(d, r, { hoy });
  const nut = C.nutrientesReceta(d, r, alimentosGym());
  const restante = C.restanteHoy(estado.gym, hoy);
  const cabe = restante ? C.cabeHoy(nut, restante) : null;
  const faltaIds = new Set([...ev.faltan, ...ev.opcionalesFaltan].map((f) => f.productoId));
  const cuerpo = $("#cuerpo-receta");
  if (modo === "planear") {
    const dias = Array.from({ length: 8 }, (_, i) => sumarDias(hoy, i));
    const mom = r.momentos?.includes(momentoDelDia()) ? momentoDelDia() : r.momentos?.[0] || "almuerzo";
    cuerpo.innerHTML = `<h2>Planear: ${escapar(r.nombre)}</h2>
      <form id="form-planear" onsubmit="return false">
        <div class="fila-campos">
          <label class="campo"><span>Día</span><select name="fecha">${dias.map((f, i) => `<option value="${f}">${i === 0 ? "Hoy" : i === 1 ? "Mañana" : `${nombreDia(f)} ${fechaCorta(f)}`}</option>`).join("")}</select></label>
          <label class="campo"><span>Comida</span><select name="momento">${Object.entries(MOMENTOS).map(([k, m]) => `<option value="${k}" ${k === mom ? "selected" : ""}>${m.nombre}</option>`).join("")}</select></label>
        </div>
      </form>`;
    $("#pie-receta").innerHTML = `<button type="button" class="boton" data-receta-accion="volver">Volver</button><button type="button" class="boton primario" data-receta-accion="guardar-plan">Agregar a la semana</button>`;
    if (!$("#dialogo-receta").open) $("#dialogo-receta").showModal();
    return;
  }
  const ingredientes = r.ingredientes.map((i) => {
    const p = P.get(i.productoId);
    if (!p) return "";
    const tiene = C.disponible(d, p.id);
    const icono = p.basico ? "·" : faltaIds.has(p.id) ? "✗" : "✓";
    const clase = p.basico ? "basico" : faltaIds.has(p.id) ? "falta" : "tiene";
    const detalle = p.basico ? "" : faltaIds.has(p.id) ? (tiene > 0 ? `tienes ${C.cantidadTexto(p, tiene)}` : "no tienes") : "";
    return `<li class="${clase}"><span class="ing-icono">${icono}</span><span>${escapar(C.ingredienteTexto(p, i.cantidad))}${i.opcional ? ` <span class="sutil">(opcional)</span>` : ""}${detalle ? ` <span class="sutil">· ${detalle}</span>` : ""}</span></li>`;
  }).join("");
  cuerpo.innerHTML = `<h2>${r.estado.favorita ? "★ " : ""}${escapar(r.nombre)}</h2>
    <p class="sub-vista">${r.minutos ? `${r.minutos} min · ` : ""}${r.porciones > 1 ? `rinde ${r.porciones} porciones · ` : ""}${nutTexto(nut)} por porción</p>
    ${cabe ? `<p class="info-sync">${cabe.cabe ? `Cabe en lo que te queda hoy: después te quedarían ${entero(Math.max(0, cabe.sobra))} kcal y ${decimal(Math.max(0, cabe.proteinaQueda))} g de proteína.` : `Te pasarías ${entero(-cabe.sobra)} kcal de tu meta de hoy.`}</p>` : ""}
    ${ev.faltan.length ? `<p class="info-sync falta-texto">Te falta: ${ev.faltan.map((f) => escapar(f.nombre.toLowerCase())).join(", ")}.</p>` : ""}
    <h3 class="h-seccion">Ingredientes${r.porciones > 1 ? ` (para ${r.porciones})` : ""}</h3>
    <ul class="ingredientes">${ingredientes}</ul>
    ${r.pasos?.length ? `<h3 class="h-seccion">Pasos</h3><ol class="pasos">${r.pasos.map((p) => `<li>${escapar(p)}</li>`).join("")}</ol>` : ""}
    <div class="botones-fila acciones-receta">
      <button type="button" class="boton boton-chico" data-receta-accion="favorita">${r.estado.favorita ? "★ Favorita" : "☆ Favorita"}</button>
      <button type="button" class="boton boton-chico" data-receta-accion="planear">🗓️ Planear</button>
      <button type="button" class="boton boton-chico" data-receta-accion="editar">✎ ${r.base ? "Mi versión" : "Editar"}</button>
      <button type="button" class="boton boton-chico" data-receta-accion="ocultar">Ocultar</button>
      ${planId ? `<button type="button" class="boton boton-chico peligro" data-receta-accion="quitar-plan">Quitar del plan</button>` : ""}
    </div>`;
  $("#pie-receta").innerHTML = `<button type="button" class="boton" data-cerrar>Cerrar</button>
    ${ev.faltan.length || ev.opcionalesFaltan.length ? `<button type="button" class="boton" data-receta-accion="a-lista">🛒 Lo que falta a la lista</button>` : ""}
    <button type="button" class="boton primario" data-receta-accion="cocine">Lo cociné</button>`;
  if (!$("#dialogo-receta").open) $("#dialogo-receta").showModal();
}

$("#dialogo-receta").addEventListener("click", (e) => {
  const b = e.target.closest("[data-receta-accion]");
  if (!b || !recetaAbierta) return;
  const d = D();
  const { id, planId } = recetaAbierta;
  const r = C.recetaDe(d, id);
  const est = () => { let x = d.recetasEstado.find((y) => y.id === id); if (!x) { x = { id }; d.recetasEstado.push(x); } return x; };
  switch (b.dataset.recetaAccion) {
    case "favorita": est().favorita = !est().favorita; guardar(); abrirReceta(id, { planId }); pintarTodo(); break;
    case "ocultar": est().oculta = true; guardar(); $("#dialogo-receta").close(); pintarTodo(); mostrarToast("Receta oculta. La recuperas en Ajustes → Recetas ocultas.", { deshacer: () => { est().oculta = false; guardar(); pintarTodo(); } }); break;
    case "planear": abrirReceta(id, { planId, modo: "planear" }); break;
    case "volver": abrirReceta(id, { planId }); break;
    case "guardar-plan": {
      const f = $("#form-planear");
      d.plan.push({ id: nuevoId(), fecha: f.fecha.value, momento: f.momento.value, recetaId: id, porciones: 1 });
      guardar();
      $("#dialogo-receta").close();
      pintarTodo();
      mostrarToast(`Planeada para ${f.fecha.value === hoyISO() ? "hoy" : `el ${nombreDia(f.fecha.value)}`}`);
      break;
    }
    case "quitar-plan": d.plan = d.plan.filter((p) => p.id !== planId); guardar(); $("#dialogo-receta").close(); pintarTodo(); break;
    case "a-lista": {
      const ev = C.evaluar(d, r, { hoy: hoyISO() });
      const P = prods();
      const items = [...ev.faltan, ...ev.opcionalesFaltan].map((f) => ({ productoId: f.productoId, cantidad: C.redondearCompra(P.get(f.productoId), f.falta), recetaId: id }));
      C.agregarALista(d, items, { origen: "receta", nuevoId, ahora: Date.now() });
      guardar();
      mostrarToast(`${items.length} ${items.length === 1 ? "cosa" : "cosas"} a la lista`);
      break;
    }
    case "editar": $("#dialogo-receta").close(); abrirEditarReceta(id); break;
    case "cocine": $("#dialogo-receta").close(); abrirCocine(id, planId); break;
  }
});

// ---------- Lo cociné ----------
let cocinando = null;
function abrirCocine(id, planId = null) {
  const r = C.recetaDe(D(), id);
  cocinando = { id, planId };
  const f = $("#form-cocine");
  $("#titulo-cocine").textContent = `Lo cociné: ${r.nombre}`;
  f.porciones.value = r.porciones || 1;
  f.comer.value = 1;
  const mom = r.momentos?.includes(momentoDelDia()) ? momentoDelDia() : r.momentos?.[0] || momentoDelDia();
  f.momento.innerHTML = Object.entries(MOMENTOS).map(([k, m]) => `<option value="${k}" ${k === mom ? "selected" : ""}>${m.icono} ${m.nombre}</option>`).join("");
  $("#fila-gym").classList.toggle("oculto", !estado.gym);
  f.gym.checked = !!estado.gym;
  pintarInfoCocine();
  $("#dialogo-cocine").showModal();
}
function pintarInfoCocine() {
  const d = D();
  const f = $("#form-cocine");
  const r = C.recetaDe(d, cocinando.id);
  const porciones = numero(f.porciones.value) || r.porciones || 1;
  const comer = Math.min(numero(f.comer.value) ?? 1, porciones);
  const factor = porciones / (r.porciones || 1);
  const P = prods();
  const sale = r.ingredientes.filter((i) => P.get(i.productoId) && !P.get(i.productoId).basico && !(i.opcional && C.disponible(d, i.productoId) <= 0))
    .map((i) => C.ingredienteTexto(P.get(i.productoId), i.cantidad * factor));
  const nut = C.nutrientesReceta(d, r, alimentosGym());
  const sobran = porciones - comer;
  $("#info-cocine").innerHTML = `Saco de la despensa: ${escapar(sale.join(", "))}.`
    + (sobran > 0 ? `<br>Sobran ${decimal(sobran)} ${sobran === 1 ? "porción" : "porciones"}: quedan en la nevera para los próximos 3 días.` : "")
    + (comer > 0 && estado.gym ? `<br>En Gym: ${entero(nut.kcal * comer)} kcal y ${decimal(nut.proteina * comer)} g de proteína.` : "");
}
$("#form-cocine").addEventListener("input", pintarInfoCocine);
$("#form-cocine").addEventListener("submit", async (e) => {
  e.preventDefault();
  const d = D();
  const f = e.target;
  const r = C.recetaDe(d, cocinando.id);
  const porciones = numero(f.porciones.value) || r.porciones || 1;
  const comer = Math.min(Math.max(0, numero(f.comer.value) ?? 1), porciones);
  const hoy = hoyISO();
  const res = C.cocinar(d, r, { porciones, comer, momento: f.momento.value, hoy, ahoraISO: new Date().toISOString(), nuevoId, alimentosGym: alimentosGym() });
  const plan = d.plan.find((p) => p.id === cocinando.planId) || d.plan.find((p) => p.recetaId === r.id && p.fecha === hoy && !p.hecho);
  if (plan) plan.hecho = true;
  guardar();
  $("#dialogo-cocine").close();
  pintarTodo();
  const partes = ["Listo, saqué los ingredientes"];
  if (res.sinAlcanzar.length) partes.push(`no alcanzó ${res.sinAlcanzar.map((x) => x.nombre.toLowerCase()).join(", ")} (revisa la despensa)`);
  if (res.comida && f.gym.checked && estado.gym) {
    const resultado = await escribir("gym", [{ col: "comidas", ...res.comida }]).catch((err) => ({ subido: false, mensaje: err.message }));
    estado.gym.comidas.push(res.comida);
    partes.push(textoResultado("gym", resultado));
    pintarTodo();
  }
  mostrarToast(partes.join(" · "));
});

async function comerSobra(id) {
  const d = D();
  const e = d.existencias.find((x) => x.id === id);
  if (!e) return;
  const comida = C.comerSobra(d, e, { porciones: 1, momento: momentoDelDia(), hoy: hoyISO(), ahoraISO: new Date().toISOString(), nuevoId });
  guardar();
  pintarVivo();
  if (estado.gym) {
    const res = await escribir("gym", [{ col: "comidas", ...comida }]).catch((err) => ({ subido: false, mensaje: err.message }));
    estado.gym.comidas.push(comida);
    pintarTodo();
    mostrarToast(`Buen provecho · ${textoResultado("gym", res)}`);
  } else mostrarToast("Buen provecho");
}

// ---------- Despensa ----------
function vistaDespensa() {
  if (modoDespensa === "productos") return vistaProductos();
  const d = D();
  const hoy = hoyISO();
  const P = prods();
  const lugares = Object.keys(LUGARES);
  const filtro = lugares.includes(filtroLugar) ? filtroLugar : "todo";
  const cosas = d.existencias.filter((e) => e.cantidad > 0 && (filtro === "todo" || e.lugar === filtro));
  const grupos = lugares.filter((l) => filtro === "todo" || l === filtro).map((l) => {
    const ls = cosas.filter((e) => e.lugar === l).sort((a, b) => (a.vence || "9999").localeCompare(b.vence || "9999") || a.nombre.localeCompare(b.nombre, "es"));
    if (!ls.length) return "";
    return `<h2 class="subtitulo">${LUGARES[l].icono} ${LUGARES[l].nombre} <span class="contador">${ls.length}</span></h2>
      <ul class="despensa">${ls.map((e) => {
        const p = e.productoId ? P.get(e.productoId) : null;
        const cv = claseVence(e.vence, hoy);
        return `<li class="item-despensa ${cv}" data-mv-id="e-${e.id}">
          <button class="item-cuerpo" data-editar-existencia="${e.id}">
            <span class="item-nombre">${escapar(e.nombre)}</span>
            <span class="item-meta">${textoCant(p, e.cantidad, e)}${e.vence ? ` · <span class="vence ${cv}">${cuandoVence(e.vence, hoy)}</span>` : ""}</span>
          </button>
          <div class="mas-menos"><button class="boton boton-chico" data-menos="${e.id}" aria-label="Menos">−</button><button class="boton boton-chico" data-mas="${e.id}" aria-label="Más">+</button></div>
        </li>`;
      }).join("")}</ul>`;
  }).join("");
  const bajos = C.bajoMinimo(d);
  return tituloVista("Despensa", `${B.puedeEscanear() ? `<button class="boton" data-accion-app="barras">📷 Código</button>` : `<button class="boton" data-accion-app="barras">Código de barras</button>`}<button class="boton primario" data-accion-app="agregar">+ Agregar</button>`)
    + `<div class="segmentado filtro-lugar">${[["todo", "Todo"], ...lugares.map((l) => [l, LUGARES[l].nombre])].map(([k, t]) => `<button type="button" data-lugar="${k}" aria-pressed="${filtro === k}">${t}</button>`).join("")}</div>`
    + (bajos.length ? `<div class="aviso mv-aviso"><p>${bajos.length === 1 ? `${escapar(bajos[0].producto.nombre)} está` : `${bajos.length} cosas están`} por debajo de su mínimo.</p><button class="boton" data-accion-app="bajos-a-lista">Agregar a la lista</button></div>` : "")
    + (grupos || vacio(filtro === "todo" ? "La despensa está vacía. Agrega lo que tienes para ver qué puedes cocinar." : `No hay nada en ${LUGARES[filtro].nombre.toLowerCase()}.`, filtro === "todo" ? `<button class="boton primario" data-accion-app="agregar">+ Agregar lo primero</button>` : ""))
    + `<div class="pie-vista"><button class="enlace" data-accion-app="ver-productos">Productos, calorías y mínimos →</button></div>`;
}

function pasoDe(e) {
  if (e.sobra) return 1;
  const p = e.productoId ? prods().get(e.productoId) : null;
  if (!p || p.unidad === "u") return 1;
  return e.cantidad > 600 ? 100 : 50;
}
function cambiarCantidad(id, signo) {
  const d = D();
  const e = d.existencias.find((x) => x.id === id);
  if (!e) return;
  const antes = clonar(e);
  e.cantidad = Math.max(0, Math.round((e.cantidad + signo * pasoDe(e)) * 100) / 100);
  if (e.cantidad <= 0) {
    d.existencias = d.existencias.filter((x) => x.id !== id);
    guardar(); pintarVivo();
    mostrarToast(`Se acabó: ${antes.nombre}`, { deshacer: () => { D().existencias.push(antes); guardar(); pintarVivo(); } });
    return;
  }
  guardar(); pintarVivo();
}

function vistaProductos() {
  const d = D();
  const P = C.listaProductos(d);
  const grupos = Object.entries(SECCIONES).sort((a, b) => a[1].orden - b[1].orden).map(([k, s]) => {
    const ls = P.filter((p) => (p.seccion || "otros") === k);
    if (!ls.length) return "";
    return `<h2 class="subtitulo">${s.icono} ${s.nombre}</h2><ul class="despensa">${ls.map((p) => {
      const v = C.valores(p, alimentosGym());
      const tiene = C.disponible(d, p.id);
      return `<li class="item-despensa ${p.minimo > 0 && tiene < p.minimo ? "pronto" : ""}" data-mv-id="p-${p.id}"><button class="item-cuerpo" data-editar-producto="${p.id}">
        <span class="item-nombre">${escapar(p.nombre)}${p.basico ? ` <span class="sutil">· básico</span>` : ""}</span>
        <span class="item-meta">${p.basico ? "" : `${entero(v.kcal)} kcal · ${decimal(v.proteina)} g prot. por 100 ${p.unidad === "ml" ? "ml" : "g"}${v.deGym ? " (de Gym)" : ""}`}
        ${p.minimo > 0 ? ` · mínimo ${C.cantidadTexto(p, p.minimo)}` : ""}${tiene > 0 ? ` · tienes ${C.cantidadTexto(p, tiene)}` : ""}</span>
      </button></li>`;
    }).join("")}</ul>`;
  }).join("");
  return tituloVista("Productos", `<button class="boton" data-accion-app="volver-despensa">← Despensa</button><button class="boton primario" data-accion-app="nuevo-producto">+ Producto</button>`)
    + `<p class="sub-vista">El mínimo hace que aparezca en la lista cuando te queda menos. Los que también están en Gym usan las calorías de Gym.</p>` + grupos;
}

// ---------- agregar / editar en la despensa ----------
let existenciaEditando = null;
let venceTocado = false;
const opcionesObj = (obj, sel) => Object.entries(obj).map(([k, v]) => `<option value="${k}" ${k === sel ? "selected" : ""}>${v.icono ? `${v.icono} ` : ""}${escapar(v.nombre)}</option>`).join("");
const productoPorNombre = (nombre) => {
  const n = normalizar(nombre);
  if (!n) return null;
  return C.listaProductos(D()).find((p) => normalizar(p.nombre) === n) || null;
};

function abrirExistencia(id = null, previo = {}) {
  const d = D();
  const e = id ? d.existencias.find((x) => x.id === id) : null;
  existenciaEditando = e ? e.id : null;
  venceTocado = !!e;
  const f = $("#form-existencia");
  f.reset();
  $("#lista-productos").innerHTML = C.listaProductos(d).filter((p) => !p.basico).map((p) => `<option value="${escapar(p.nombre)}"></option>`).join("");
  f.lugar.innerHTML = opcionesObj(LUGARES, e?.lugar || previo.lugar || "nevera");
  f.seccion.innerHTML = opcionesObj(SECCIONES, previo.seccion || "otros");
  $("#titulo-existencia").textContent = e ? "Editar" : previo.titulo || "Agregar a la despensa";
  $("#boton-borrar-existencia").classList.toggle("oculto", !e);
  $("#error-existencia").textContent = "";
  f.nombre.value = e?.nombre || previo.nombre || "";
  f.nombre.readOnly = !!e?.sobra;
  f.cantidad.value = e ? String(e.cantidad).replace(".", ",") : previo.cantidad ? String(previo.cantidad) : "";
  f.vence.value = e?.vence || "";
  f.codigo.value = previo.codigo || "";
  f.unidad.value = previo.unidad || "g";
  f.kcal.value = previo.kcal ?? "";
  f.proteina.value = previo.proteina ?? "";
  f.agregarGym.checked = previo.agregarGym ?? false;
  $(".dialogo-pie", $("#dialogo-existencia")).querySelector('[value="otro"]')?.remove();
  if (!e) $("#form-existencia button[type=submit]").insertAdjacentHTML("beforebegin", `<button type="submit" class="boton" value="otro">Guardar y otro</button>`);
  actualizarFormExistencia();
  $("#dialogo-existencia").showModal();
  if (!f.nombre.value) f.nombre.focus();
  else if (!e) f.cantidad.focus();
}

function actualizarFormExistencia() {
  const f = $("#form-existencia");
  const e = existenciaEditando ? D().existencias.find((x) => x.id === existenciaEditando) : null;
  const p = e?.productoId ? prods().get(e.productoId) : productoPorNombre(f.nombre.value);
  const nuevo = !p && !e?.sobra && f.nombre.value.trim().length > 0;
  $("#nuevo-producto").classList.toggle("oculto", !nuevo);
  $("#fila-gu").classList.toggle("oculto", f.unidad.value !== "u");
  $("#fila-gym-nota")?.remove();
  if (e?.sobra) $("#etiqueta-cantidad").textContent = "Porciones";
  else if (p) $("#etiqueta-cantidad").textContent = p.unidad === "u" ? `Cantidad (${C.plural(p.nombreUnidad || "unidad", 2)})` : `Cantidad (${p.unidad})`;
  else $("#etiqueta-cantidad").textContent = f.unidad.value === "u" ? "Cantidad (unidades)" : `Cantidad (${f.unidad.value})`;
  if (p && !e) {
    if (!f.dataset.productoPuesto || f.dataset.productoPuesto !== p.id) {
      f.lugar.value = p.lugar || "alacena";
      f.dataset.productoPuesto = p.id;
    }
  }
  if (!venceTocado && !e) {
    const ref = p || { seccion: f.seccion.value, lugar: f.lugar.value };
    f.vence.value = C.venceSugerido(ref, f.lugar.value, hoyISO()) || "";
  }
}
$("#form-existencia").addEventListener("input", (ev) => {
  if (ev.target.name === "vence") venceTocado = true;
  if (["nombre", "lugar", "unidad", "seccion"].includes(ev.target.name)) actualizarFormExistencia();
});
$("#form-existencia").addEventListener("change", (ev) => { if (ev.target.name === "lugar") actualizarFormExistencia(); });

$("#form-existencia").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const otro = ev.submitter?.value === "otro";
  const d = D();
  const f = ev.target;
  const cantidad = numero(f.cantidad.value);
  if (!(cantidad > 0)) { $("#error-existencia").textContent = "Escribe cuánto hay."; return; }
  const hoy = hoyISO();
  const e = existenciaEditando ? d.existencias.find((x) => x.id === existenciaEditando) : null;
  if (e) {
    Object.assign(e, { cantidad, lugar: f.lugar.value, vence: f.vence.value || null });
    if (!e.sobra && !e.productoId) e.nombre = f.nombre.value.trim();
    guardar(); $("#dialogo-existencia").close(); pintarTodo();
    return;
  }
  let p = productoPorNombre(f.nombre.value);
  let avisoGym = "";
  if (!p) {
    const unidad = f.unidad.value;
    p = {
      id: nuevoId(), nombre: f.nombre.value.trim(), seccion: f.seccion.value, lugar: f.lugar.value, unidad,
      kcal: numero(f.kcal.value) || 0, proteina: numero(f.proteina.value) || 0,
      ...(unidad === "u" ? { gU: numero(f.gU.value) || 100, nombreUnidad: "unidad" } : {}),
      ...(f.codigo.value ? { codigo: f.codigo.value } : {}),
    };
    if (f.agregarGym.checked) {
      if (await appExiste("gym")) {
        const alimento = C.alimentoGym(p, { nuevoId });
        p.gymId = alimento.id;
        const res = await escribir("gym", [{ col: "alimentos", ...alimento }]).catch((err) => ({ subido: false, mensaje: err.message }));
        estado.gym?.alimentos.set(alimento.id, alimento);
        avisoGym = ` · ${textoResultado("gym", res)}`;
      } else avisoGym = " · abre Gym una vez en este dispositivo para agregarlo allá";
    }
    d.productos.push(p);
  } else if (f.codigo.value && !p.codigo) {
    guardarProducto(p.id, { codigo: f.codigo.value });
  }
  C.guardarExistencia(d, { productoId: p.id, nombre: p.nombre, lugar: f.lugar.value, cantidad, vence: f.vence.value || null }, { hoy, nuevoId });
  guardar();
  pintarTodo();
  mostrarToast(`${p.nombre}: ${C.cantidadTexto(p, cantidad)} a la despensa${avisoGym}`);
  if (otro) {
    const lugar = f.lugar.value;
    $("#dialogo-existencia").close();
    abrirExistencia(null, { lugar });
  } else $("#dialogo-existencia").close();
});
$("#boton-borrar-existencia").addEventListener("click", () => {
  const d = D();
  const e = d.existencias.find((x) => x.id === existenciaEditando);
  if (!e) return;
  d.existencias = d.existencias.filter((x) => x.id !== e.id);
  guardar(); $("#dialogo-existencia").close(); pintarTodo();
  mostrarToast(`Quité ${e.nombre}`, { deshacer: () => { D().existencias.push(e); guardar(); pintarTodo(); } });
});

// ---------- productos ----------
function guardarProducto(id, cambios) {
  const d = D();
  const x = d.productos.find((p) => p.id === id);
  if (x) Object.assign(x, cambios);
  else d.productos.push({ id, ...cambios });
}
let productoEditando = null;
function abrirProducto(id = null) {
  const p = id ? prods().get(id) : null;
  productoEditando = id;
  const f = $("#form-producto");
  f.reset();
  $("#titulo-producto").textContent = p ? p.nombre : "Producto nuevo";
  f.seccion.innerHTML = opcionesObj(SECCIONES, p?.seccion || "otros");
  f.lugar.innerHTML = opcionesObj(LUGARES, p?.lugar || "alacena");
  f.nombre.value = p?.nombre || "";
  f.unidad.value = p?.unidad || "g";
  f.nombreUnidad.value = p?.nombreUnidad || "";
  f.minimo.value = p?.minimo ? String(p.minimo).replace(".", ",") : "";
  f.dura.value = p?.dura ?? "";
  f.kcal.value = p ? String(p.kcal ?? "").replace(".", ",") : "";
  f.proteina.value = p ? String(p.proteina ?? "").replace(".", ",") : "";
  f.gU.value = p?.gU || "";
  f.basico.checked = !!p?.basico;
  const g = p?.gymId ? alimentosGym()?.get(p.gymId) : null;
  $("#info-producto").textContent = g ? `Las calorías salen de «${g.nombre}» en Gym (las cambias allá).` : p?.gymId ? "Está enlazado a un alimento de Gym." : "";
  f.kcal.disabled = f.proteina.disabled = !!g;
  $("#boton-borrar-producto").classList.toggle("oculto", !p);
  pintarUnidadProducto();
  $("#dialogo-producto").showModal();
}
function pintarUnidadProducto() {
  const f = $("#form-producto");
  const u = f.unidad.value === "u";
  $("#fila-gu-producto").classList.toggle("oculto", !u);
  f.nombreUnidad.closest(".campo").classList.toggle("oculto", !u);
}
$("#form-producto").addEventListener("change", (e) => { if (e.target.name === "unidad") pintarUnidadProducto(); });
$("#form-producto").addEventListener("submit", (ev) => {
  ev.preventDefault();
  const f = ev.target;
  const cambios = {
    nombre: f.nombre.value.trim(), unidad: f.unidad.value, seccion: f.seccion.value, lugar: f.lugar.value,
    minimo: numero(f.minimo.value) || 0, basico: f.basico.checked,
    ...(f.dura.value.trim() ? { dura: Math.round(numero(f.dura.value)) } : {}),
    ...(f.unidad.value === "u" ? { gU: numero(f.gU.value) || 100, nombreUnidad: f.nombreUnidad.value.trim() || "unidad" } : {}),
    ...(!f.kcal.disabled ? { kcal: numero(f.kcal.value) || 0, proteina: numero(f.proteina.value) || 0 } : {}),
  };
  if (!cambios.nombre) return;
  guardarProducto(productoEditando || nuevoId(), cambios);
  guardar(); $("#dialogo-producto").close(); pintarTodo();
});
$("#boton-borrar-producto").addEventListener("click", () => {
  if (!productoEditando) return;
  const p = prods().get(productoEditando);
  if (!confirm(`¿Borrar «${p.nombre}» de tus productos? Lo que tengas en la despensa se queda.`)) return;
  if (p.base) guardarProducto(p.id, { borrado: true });
  else D().productos = D().productos.filter((x) => x.id !== p.id);
  guardar(); $("#dialogo-producto").close(); pintarTodo();
});

// ---------- código de barras ----------
let camara = null;
async function abrirBarras() {
  const dlg = $("#dialogo-barras");
  $("#form-barras").reset();
  $("#error-barras").textContent = "";
  const video = $("#video-barras");
  dlg.showModal();
  if (!B.puedeEscanear()) {
    video.classList.add("oculto");
    $("#info-barras").textContent = "Este navegador no lee códigos con la cámara (Chrome en Android sí). Escribe el número que sale debajo de las barras.";
    $("#form-barras").codigo.focus();
    return;
  }
  $("#info-barras").textContent = "Apunta la cámara al código de barras.";
  video.classList.remove("oculto");
  try {
    camara = await B.escanear(video);
    const codigo = await camara.resultado;
    camara = null;
    if (codigo && dlg.open) buscarCodigo(codigo);
  } catch {
    video.classList.add("oculto");
    $("#info-barras").textContent = "No pude abrir la cámara. Puedes escribir el número.";
  }
}
$("#dialogo-barras").addEventListener("close", () => { camara?.detener(); camara = null; });
$("#form-barras").addEventListener("submit", (e) => {
  e.preventDefault();
  const c = e.target.codigo.value.replace(/\D/g, "");
  if (!B.codigoValido(c)) { $("#error-barras").textContent = "Escribe los 8 a 14 números del código."; return; }
  camara?.detener();
  buscarCodigo(c);
});
async function buscarCodigo(codigo) {
  const propio = C.listaProductos(D()).find((p) => p.codigo === codigo);
  if (propio) { $("#dialogo-barras").close(); abrirExistencia(null, { nombre: propio.nombre, codigo }); return; }
  $("#info-barras").textContent = `Buscando ${codigo} en Open Food Facts…`;
  $("#video-barras").classList.add("oculto");
  let info = null;
  try { info = await B.buscarProducto(codigo); } catch {
    $("#error-barras").textContent = "No pude consultar Open Food Facts (¿sin internet?). Puedes agregarlo a mano.";
  }
  $("#dialogo-barras").close();
  if (info?.nombre) {
    const nombre = info.marca && !normalizar(info.nombre).includes(normalizar(info.marca)) ? `${info.nombre} ${info.marca}` : info.nombre;
    const existente = productoPorNombre(nombre);
    abrirExistencia(null, existente ? { nombre: existente.nombre, codigo } : {
      titulo: "Producto nuevo", nombre, codigo, unidad: info.unidad, kcal: info.kcal ?? "", proteina: info.proteina ?? "",
      cantidad: info.paquete || "", agregarGym: !!estado.gym && info.kcal != null,
    });
  } else {
    abrirExistencia(null, { titulo: "Producto nuevo", codigo });
    $("#error-existencia").textContent = "Open Food Facts no conoce ese código: escribe el nombre y, si quieres, las calorías de la etiqueta.";
  }
}

// ---------- Lista ----------
function vistaLista() {
  const d = D();
  const P = prods();
  const grupos = C.listaPorSeccion(d);
  const abiertas = C.listaAbierta(d);
  const pendientes = abiertas.filter((x) => !x.hecho);
  const hechos = abiertas.filter((x) => x.hecho);
  const bajos = C.bajoMinimo(d);
  const ini = inicioSemana(hoyISO());
  const deSemana = C.faltantesPlan(d, { desde: hoyISO(), hasta: sumarDias(ini, 13) });
  const total = hechos.reduce((s, x) => s + (x.precio || 0), 0);
  const cod = S.leerCodigo(d.ajustes.compartir);
  const partes = [tituloVista(mercado ? "En el mercado" : "Lista de compras",
    `${abiertas.length ? `<button class="boton" data-accion-app="enviar-texto">📤 Enviar</button>` : ""}
     <button class="boton ${mercado ? "primario" : ""}" data-accion-app="modo-mercado">${mercado ? "Salir del modo mercado" : "🛒 Modo mercado"}</button>`)];
  partes.push(`<p class="sub-vista">${cod ? `👥 Compartida${ultimaRecibida ? ` · último cambio de otro celular ${haceCuanto(ultimaRecibida)}` : ""} · <button class="enlace" data-accion-app="compartir">ver enlace</button>` : `<button class="enlace" data-accion-app="compartir">👥 Compartir esta lista con alguien</button>`}</p>`);
  if (!mercado && (bajos.length || deSemana.length)) {
    partes.push(`<div class="botones-fila sugerir-lista">
      ${bajos.length ? `<button class="boton" data-accion-app="bajos-a-lista">+ Bajo el mínimo (${bajos.length})</button>` : ""}
      ${deSemana.length ? `<button class="boton" data-accion-app="semana-a-lista">+ Lo de la semana (${deSemana.length})</button>` : ""}
    </div>`);
  }
  partes.push(`<form class="agregar-lista" id="form-agregar-lista" autocomplete="off">
    <input type="text" name="nombre" list="lista-productos-lista" placeholder="Agregar a la lista…" aria-label="Qué">
    <input type="text" name="cantidad" inputmode="decimal" placeholder="Cuánto" aria-label="Cuánto">
    <button class="boton primario" type="submit">+</button>
    <datalist id="lista-productos-lista">${C.listaProductos(d).map((p) => `<option value="${escapar(p.nombre)}"></option>`).join("")}</datalist>
  </form>`);
  if (!abiertas.length) partes.push(vacio("La lista está vacía. Agrega cosas a mano, desde una receta o con los botones de arriba."));
  for (const { seccion, items } of grupos) {
    partes.push(`<h2 class="subtitulo">${SECCIONES[seccion].icono} ${SECCIONES[seccion].nombre} <span class="contador">${items.filter((x) => x.hecho).length}/${items.length}</span></h2>
      <ul class="lista-compras ${mercado ? "mercado" : ""}">${items.map((x) => {
        const p = x.productoId ? P.get(x.productoId) : null;
        const receta = x.recetaId ? C.recetaDe(d, x.recetaId) : null;
        return `<li class="${x.hecho ? "hecho" : ""}" data-mv-id="l-${x.id}">
          <label><input type="checkbox" data-marcar="${x.id}" ${x.hecho ? "checked" : ""}>
            <span class="lc-texto"><span class="lc-nombre">${escapar(x.nombre)}</span>${x.cantidad ? ` <span class="lc-cant">${escapar(p ? C.cantidadTexto(p, x.cantidad) : decimal(x.cantidad))}</span>` : ""}
            ${receta && !mercado ? `<span class="sutil lc-origen">para ${escapar(receta.nombre.toLowerCase())}</span>` : ""}</span></label>
          ${mercado && x.hecho ? `<input class="lc-precio" type="text" inputmode="numeric" data-precio="${x.id}" value="${x.precio ? entero(x.precio) : ""}" placeholder="$" aria-label="Precio">` : ""}
          ${!mercado ? `<button class="boton fantasma boton-chico" data-quitar-lista="${x.id}" aria-label="Quitar">×</button>` : ""}
        </li>`;
      }).join("")}</ul>`);
  }
  if (mercado) {
    partes.push(`<div class="total-mercado tarjeta">
      <div><span>${hechos.length} de ${abiertas.length} en el carrito</span><b>${pesos(total)}</b></div>
      <button class="boton primario" data-accion-app="terminar-mercado" ${hechos.length ? "" : "disabled"}>Terminar mercado</button>
    </div>`);
  } else if (hechos.length) {
    partes.push(`<div class="pie-vista"><button class="enlace" data-accion-app="limpiar-hechos">Quitar los ${hechos.length} marcados sin pasarlos a la despensa</button></div>`);
  }
  if (!pendientes.length && hechos.length && !mercado) partes.push(`<p class="ayuda">Todo marcado. Con «Modo mercado» → «Terminar mercado» pasa a la despensa y, si quieres, el gasto a Finanzas.</p>`);
  return partes.join("");
}
const haceCuanto = (t) => {
  const min = Math.round((Date.now() - t) / 60000);
  if (min < 1) return "hace un momento";
  if (min < 60) return `hace ${min} min`;
  const h = Math.round(min / 60);
  return h < 24 ? `hace ${h} h` : `hace ${Math.round(h / 24)} días`;
};

function agregarDesdeFormulario(f) {
  const nombre = f.nombre.value.trim();
  if (!nombre) return;
  const p = productoPorNombre(nombre);
  const cantidad = numero(f.cantidad.value);
  C.agregarALista(D(), [{ productoId: p?.id, nombre: p?.nombre || nombre, cantidad: cantidad > 0 ? cantidad : null }], { nuevoId, ahora: Date.now() });
  guardar();
  pintarTodo();
  $("#form-agregar-lista input[name=nombre]")?.focus();
}

async function abrirTerminarMercado() {
  const d = D();
  const hechos = C.listaAbierta(d).filter((x) => x.hecho);
  const f = $("#form-mercado");
  const total = hechos.reduce((s, x) => s + (x.precio || 0), 0);
  f.total.value = total ? entero(total) : "";
  $("#resumen-mercado").textContent = `${hechos.length} ${hechos.length === 1 ? "cosa pasa" : "cosas pasan"} a la despensa con su fecha de «usar antes de». Lo que no marcaste se queda en la lista.`;
  const hayFinanzas = await appExiste("finanzas");
  let cuentas = [], cats = [];
  if (hayFinanzas) {
    try {
      const regs = await registrosDe("finanzas");
      cuentas = regs.filter((r) => r.col === "cuentas" && !r.archived).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
      cats = regs.filter((r) => r.col === "categorias" && (r.tipo === "gasto" || r.kind === "gasto"));
    } catch {}
  }
  const usable = hayFinanzas && cuentas.length > 0;
  $("#fila-finanzas").classList.toggle("oculto", !usable);
  $("#campos-finanzas").classList.toggle("oculto", !usable);
  f.finanzas.checked = usable && preferencia("anotar-finanzas", true);
  $("#info-finanzas").textContent = !hayFinanzas ? "Abre Finanzas una vez en este dispositivo para anotar el gasto desde aquí." : !cuentas.length ? "Crea una cuenta en Finanzas para anotar el gasto desde aquí." : "";
  if (usable) {
    const nombre = (x) => x.nombre || x.name || "Cuenta";
    const moneda = (x) => x.moneda || x.currency || "COP";
    f.cuenta.innerHTML = cuentas.map((c) => `<option value="${escapar(c.id)}">${escapar(nombre(c))}${moneda(c) !== "COP" ? ` (${moneda(c)})` : ""}</option>`).join("");
    const ultima = preferencia("cuenta-finanzas", null);
    if (ultima && cuentas.some((c) => c.id === ultima)) f.cuenta.value = ultima;
    f.categoria.innerHTML = `<option value="">Sin categoría</option>` + cats.map((c) => `<option value="${escapar(c.id)}">${escapar(c.nombre || c.name)}</option>`).join("");
    const guardada = preferencia("categoria-finanzas", null);
    const mercadoCat = cats.find((c) => c.id === "cat-g-mercado") || cats.find((c) => normalizar(c.nombre || c.name).includes("mercado"));
    f.categoria.value = guardada && cats.some((c) => c.id === guardada) ? guardada : mercadoCat?.id || "";
    f.dataset.cuentas = JSON.stringify(cuentas.map((c) => ({ id: c.id, moneda: moneda(c) })));
  }
  $("#dialogo-mercado").showModal();
}
$("#form-mercado").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const d = D();
  const f = ev.target;
  const total = numero(f.total.value) || 0;
  const res = C.cerrarMercado(d, { hoy: hoyISO(), ahora: Date.now(), nuevoId });
  res.mercado.total = total;
  mercado = false;
  guardarPreferencia("mercado", false);
  let textoFin = "";
  if (f.finanzas.checked && !$("#fila-finanzas").classList.contains("oculto") && total > 0) {
    const cuentas = JSON.parse(f.dataset.cuentas || "[]");
    const cuenta = cuentas.find((c) => c.id === f.cuenta.value);
    const decimales = cuenta?.moneda === "COP" ? 0 : 2;
    const id = crypto.randomUUID();
    guardarPreferencia("cuenta-finanzas", f.cuenta.value);
    guardarPreferencia("categoria-finanzas", f.categoria.value);
    guardarPreferencia("anotar-finanzas", true);
    const mov = { col: "movs", id, kind: "gasto", date: hoyISO(), accountId: f.cuenta.value, amount: Math.round(total * 10 ** decimales), categoryId: f.categoria.value, note: "Mercado (Alacena)", createdAt: Date.now() };
    res.mercado.movId = id;
    guardar();
    $("#dialogo-mercado").close();
    pintarTodo();
    const r = await escribir("finanzas", [mov]).catch((err) => ({ subido: false, mensaje: err.message }));
    textoFin = ` · ${pesos(total)} → ${textoResultado("finanzas", r)}`;
  } else {
    if (!$("#fila-finanzas").classList.contains("oculto")) guardarPreferencia("anotar-finanzas", false);
    guardar();
    $("#dialogo-mercado").close();
    pintarTodo();
  }
  mostrarToast(`${res.guardados.length} ${res.guardados.length === 1 ? "cosa" : "cosas"} a la despensa${textoFin}`);
});

function enviarTexto() {
  const texto = C.textoLista(D());
  if (!texto) { mostrarToast("La lista está vacía."); return; }
  if (navigator.share) navigator.share({ text: texto }).catch(() => {});
  else {
    navigator.clipboard?.writeText(texto).then(() => mostrarToast("Lista copiada: pégala en WhatsApp o donde quieras."), () => {});
    window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, "_blank", "noopener");
  }
}

// ---------- lista compartida ----------
const DISPOSITIVO = (() => {
  let x = preferencia("dispositivo", null);
  if (!x) { x = `web-${Math.random().toString(36).slice(2, 10)}`; guardarPreferencia("dispositivo", x); }
  return x;
})();
let ultimaPublicada = null; // texto de la lista que mandé o recibí por última vez
let ultimaRecibida = preferencia("ultima-recibida", null);
let temporizadorLista = null;
let dejarDeEscuchar = () => {};
let codigoEscuchando = null;
const firmaLista = (lista) => JSON.stringify((lista || []).map((x) => [x.id, x.mod || 0]).sort());
const paraMandar = () => C.limpiarLista(D().lista, Date.now());

function avisarCambioLista() {
  if (!S.leerCodigo(D()?.ajustes.compartir)) return;
  if (firmaLista(D().lista) === ultimaPublicada) return;
  clearTimeout(temporizadorLista);
  temporizadorLista = setTimeout(publicarLista, 1500);
}
async function publicarLista() {
  const cod = D().ajustes.compartir;
  if (!S.leerCodigo(cod) || navigator.onLine === false) return;
  const items = paraMandar();
  try {
    await S.publicar(cod, { de: DISPOSITIVO, items });
    ultimaPublicada = firmaLista(D().lista);
    guardarPreferencia("lista-publicada", Date.now());
  } catch {}
}
function recibirLista(m) {
  if (!m || m.de === DISPOSITIVO) return;
  const d = D();
  const { lista, cambio } = C.fusionarLista(d.lista, m.items);
  ultimaRecibida = Math.max(ultimaRecibida || 0, m.t || Date.now());
  guardarPreferencia("ultima-recibida", ultimaRecibida);
  if (cambio) {
    d.lista = lista;
    const remoto = new Map(m.items.map((x) => [x.id, x.mod || 0]));
    const tengoMas = lista.some((x) => !remoto.has(x.id) || remoto.get(x.id) < (x.mod || 0));
    ultimaPublicada = tengoMas ? null : firmaLista(lista);
    guardar();
    if (!document.querySelector("dialog[open]")) pintarTodo();
  } else if (vista === "lista" && !document.querySelector("dialog[open]")) pintarTodo();
}
async function revisarCompartida({ traerAhora = false } = {}) {
  const cod = D().ajustes.compartir;
  if (!S.leerCodigo(cod)) { dejarDeEscuchar(); codigoEscuchando = null; return; }
  if (cod !== codigoEscuchando) {
    dejarDeEscuchar();
    codigoEscuchando = cod;
    dejarDeEscuchar = S.escuchar(cod, recibirLista);
    traerAhora = true;
  }
  if (!traerAhora || navigator.onLine === false) return;
  try {
    for (const m of await S.traer(cod)) recibirLista(m);
  } catch {}
  // ntfy guarda los mensajes ~12 h: si hace más de 6 h que no mando la lista, la vuelvo a mandar.
  if (Date.now() - (preferencia("lista-publicada", 0) || 0) > 6 * 36e5) publicarLista();
}

function pintarCompartir() {
  const cod = D().ajustes.compartir;
  const c = S.leerCodigo(cod);
  const cuerpo = $("#cuerpo-compartir");
  if (!c) {
    cuerpo.innerHTML = `<h2>Compartir la lista</h2>
      <p class="info-sync">Creo un enlace privado: quien lo abra ve y edita esta misma lista de compras desde su celular, sin cuenta. No ve tu despensa ni tus recetas. Lo que marque en el mercado te aparece en segundos.</p>
      <div class="botones-fila"><button type="button" class="boton primario" data-compartir="crear">Crear enlace</button></div>
      <h3 class="h-seccion">¿Te compartieron una lista?</h3>
      <form id="form-codigo-lista" class="fila-codigo" onsubmit="return false">
        <label class="campo"><span>Pega el enlace o el código</span><input type="text" name="codigo" autocomplete="off" spellcheck="false"></label>
        <button type="submit" class="boton">Unirme</button>
      </form>
      <p class="ayuda">La lista viaja cifrada por ntfy (el mismo servicio de tus avisos): ntfy solo ve texto ilegible.</p>`;
    return;
  }
  const enlace = S.enlaceUnirse(cod, location.href);
  cuerpo.innerHTML = `<h2>Lista compartida</h2>
    <p class="info-sync">Quien abra este enlace ve y edita la lista desde su celular, sin cuenta. Solo la lista: no ve tu despensa ni tus recetas.</p>
    <label class="campo"><span>Enlace</span><input type="text" readonly value="${escapar(enlace)}" id="enlace-lista"></label>
    <div class="botones-fila">
      <button type="button" class="boton primario" data-compartir="copiar">Copiar enlace</button>
      <a class="boton" href="https://wa.me/?text=${encodeURIComponent(`Te comparto la lista del mercado. Ábrela aquí para verla y marcar lo que compres: ${enlace}`)}" target="_blank" rel="noopener">Mandar por WhatsApp</a>
    </div>
    <p class="ayuda">Si alguien tiene el enlace y ya no quieres que vea la lista, crea uno nuevo: el viejo deja de recibir cambios.</p>
    <div class="botones-fila">
      <button type="button" class="boton" data-compartir="nuevo">Crear un enlace nuevo</button>
      <button type="button" class="boton peligro" data-compartir="dejar">Dejar de compartir</button>
    </div>`;
}
$("#dialogo-compartir").addEventListener("click", async (e) => {
  const b = e.target.closest("[data-compartir]");
  if (!b) return;
  const d = D();
  switch (b.dataset.compartir) {
    case "crear": case "nuevo":
      if (b.dataset.compartir === "nuevo" && !confirm("¿Crear un enlace nuevo? Quien tenga el viejo deja de ver tus cambios.")) return;
      d.ajustes.compartir = S.crearCodigo();
      ultimaPublicada = null;
      guardar();
      revisarCompartida();
      publicarLista();
      pintarCompartir();
      break;
    case "copiar":
      navigator.clipboard?.writeText($("#enlace-lista").value).then(() => mostrarToast("Enlace copiado"), () => { $("#enlace-lista").select(); });
      break;
    case "dejar":
      if (!confirm("¿Dejar de compartir la lista? La tuya se queda como está; los demás ya no verán tus cambios.")) return;
      d.ajustes.compartir = "";
      guardar();
      revisarCompartida();
      pintarCompartir();
      pintarTodo();
      break;
  }
});
$("#dialogo-compartir").addEventListener("submit", (e) => {
  if (e.target.id !== "form-codigo-lista") return;
  e.preventDefault();
  const t = e.target.codigo.value.trim();
  const cod = t.includes("#unirse=") ? decodeURIComponent(t.split("#unirse=")[1]) : t;
  if (!S.leerCodigo(cod)) { mostrarToast("Ese enlace o código no es de una lista de Alacena."); return; }
  $("#dialogo-compartir").close();
  unirse(cod);
});
function unirse(cod) {
  history.replaceState(null, "", "#lista");
  const c = S.leerCodigo(cod);
  if (!c) { mostrarToast("Ese enlace no es de una lista de Alacena."); return; }
  const d = D();
  if (d.ajustes.compartir === c.texto) { irA("lista"); return; }
  if (d.ajustes.compartir && !confirm("Ya compartes otra lista. ¿Cambiar a esta?")) return;
  d.ajustes.compartir = c.texto;
  if (!sync.config && !d.existencias.length) guardarPreferencia("invitado", true);
  ultimaPublicada = firmaLista(d.lista);
  guardarPreferencia("lista-publicada", Date.now()); // no mando nada hasta recibir la lista
  guardar();
  irA("lista");
  revisarCompartida({ traerAhora: true });
  mostrarToast("Listo: esta lista se comparte entre los dos.");
}

// ---------- Semana ----------
function vistaSemana() {
  const d = D();
  const hoy = hoyISO();
  const inicio = sumarDias(inicioSemana(hoy), 7 * semana);
  const fin = sumarDias(inicio, 6);
  const plan = C.planSemana(d, inicio);
  const orden = Object.keys(MOMENTOS);
  const dias = Array.from({ length: 7 }, (_, i) => sumarDias(inicio, i)).map((f) => {
    const del = plan.filter((p) => p.fecha === f).sort((a, b) => orden.indexOf(a.momento) - orden.indexOf(b.momento));
    let kcal = 0, prot = 0;
    const filas = del.map((p) => {
      const r = C.recetaDe(d, p.recetaId);
      if (!r) return "";
      const n = C.nutrientesReceta(d, r, alimentosGym());
      kcal += n.kcal * (p.porciones || 1);
      prot += n.proteina * (p.porciones || 1);
      const ev = C.evaluar(d, r, { hoy, porciones: (p.porciones || 1) });
      return `<li class="${p.hecho ? "hecho" : ""}" data-mv-id="pl-${p.id}"><button class="fila-plan" data-plan="${p.id}">
        <span class="fp-momento">${MOMENTOS[p.momento]?.icono || ""}</span>
        <span class="fp-nombre">${escapar(r.nombre)}</span>
        <span class="fp-estado">${p.hecho ? "✓ cocinada" : ev.estado === "tienes" ? "tienes todo" : `falta ${ev.faltan.length}`}</span>
      </button></li>`;
    }).join("");
    return `<section class="dia-plan ${f === hoy ? "hoy" : ""} ${f < hoy ? "pasado" : ""}">
      <header class="dia-cabeza"><h2>${nombreDia(f)} ${fechaCorta(f)}</h2>${f === hoy ? chip("Hoy", "hoy") : ""}
        ${del.length ? `<span class="sutil">≈ ${entero(kcal)} kcal · ${decimal(prot, 0)} g prot.</span>` : ""}
        <button class="boton fantasma boton-chico" data-planear="${f}" aria-label="Planear el ${fechaCorta(f)}">+</button></header>
      ${filas ? `<ul class="filas-plan">${filas}</ul>` : ""}
    </section>`;
  }).join("");
  const faltan = C.faltantesPlan(d, { desde: hoy > inicio ? hoy : inicio, hasta: fin });
  const P = prods();
  return tituloVista("Semana", `<button class="boton boton-chico" data-semana="-1" aria-label="Semana anterior">‹</button><button class="boton boton-chico" data-semana="0">Esta</button><button class="boton boton-chico" data-semana="1" aria-label="Semana siguiente">›</button>`)
    + `<p class="sub-vista">${fechaCorta(inicio)} – ${fechaCorta(fin)} · toca + para planear una comida</p>`
    + dias
    + (faltan.length ? `<div class="tarjeta faltan-semana"><h2 class="subtitulo">Para cocinar esto te falta</h2>
        <p>${faltan.map((x) => escapar(C.ingredienteTexto(P.get(x.producto.id), x.cantidad))).join(", ")}.</p>
        <button class="boton primario" data-accion-app="semana-a-lista" data-desde="${hoy > inicio ? hoy : inicio}" data-hasta="${fin}">Pasar a la lista</button></div>`
      : plan.length ? `<p class="ayuda">Tienes todo lo que piden las recetas de esta semana.</p>` : "");
}

let fechaPlaneando = null;
let momentoPlaneando = "almuerzo";
function abrirElegir(fecha) {
  fechaPlaneando = fecha;
  momentoPlaneando = fecha === hoyISO() ? momentoDelDia() : "almuerzo";
  $("#titulo-elegir").textContent = `Planear el ${nombreDia(fecha)} ${fechaCorta(fecha)}`;
  $("#buscar-receta").value = "";
  pintarOpcionesReceta();
  $("#dialogo-elegir").showModal();
}
function pintarOpcionesReceta() {
  const q = normalizar($("#buscar-receta").value);
  const sug = C.sugerencias(D(), { hoy: hoyISO(), momento: momentoPlaneando, alimentosGym: alimentosGym() })
    .filter((s) => !q || normalizar(s.receta.nombre).includes(q));
  $("#opciones-receta").innerHTML = `<div class="chips">${Object.entries(MOMENTOS).map(([k, m]) => `<button type="button" class="chip" data-momento-plan="${k}" aria-pressed="${k === momentoPlaneando}">${m.icono} ${m.nombre}</button>`).join("")}</div>`
    + (sug.length ? `<ul class="lista-elegir">${sug.map((s) => `<li><button type="button" data-elegir="${s.receta.id}">
      <span class="le-nombre">${s.receta.estado.favorita ? "★ " : ""}${escapar(s.receta.nombre)}</span>
      <span class="sutil">${entero(s.kcal)} kcal · ${s.estado === "tienes" ? "tienes todo" : s.estado === "falta1" ? `falta ${escapar(s.faltan[0].nombre.toLowerCase())}` : `faltan ${s.faltan.length}`}</span></button></li>`).join("")}</ul>` : `<p class="vacio">Nada con ese nombre.</p>`);
}
$("#buscar-receta").addEventListener("input", pintarOpcionesReceta);
$("#dialogo-elegir").addEventListener("click", (e) => {
  const m = e.target.closest("[data-momento-plan]");
  if (m) { momentoPlaneando = m.dataset.momentoPlan; pintarOpcionesReceta(); return; }
  const b = e.target.closest("[data-elegir]");
  if (!b) return;
  D().plan.push({ id: nuevoId(), fecha: fechaPlaneando, momento: momentoPlaneando, recetaId: b.dataset.elegir, porciones: 1 });
  guardar();
  $("#dialogo-elegir").close();
  pintarTodo();
});

// ---------- recetas propias ----------
let recetaEditando = null;
let momentosEditando = new Set();
function abrirEditarReceta(id = null) {
  const r = id ? C.recetaDe(D(), id) : null;
  recetaEditando = id;
  const f = $("#form-receta");
  f.reset();
  const P = prods();
  $("#titulo-editar-receta").textContent = r ? (r.base && !D().recetas.some((x) => x.id === id) ? `Tu versión de ${r.nombre}` : `Editar ${r.nombre}`) : "Receta nueva";
  f.nombre.value = r?.nombre || "";
  f.porciones.value = r?.porciones || 1;
  f.minutos.value = r?.minutos || 20;
  f.ingredientes.value = (r?.ingredientes || []).map((i) => {
    const p = P.get(i.productoId);
    if (!p) return "";
    const u = p.unidad === "u" ? "" : ` ${p.unidad}`;
    return `${String(i.cantidad).replace(".", ",")}${u} ${p.nombre}${i.opcional ? " (opcional)" : ""}`;
  }).filter(Boolean).join("\n");
  f.pasos.value = (r?.pasos || []).join("\n");
  momentosEditando = new Set(r?.momentos || ["almuerzo", "cena"]);
  pintarMomentosReceta();
  const propia = id && D().recetas.some((x) => x.id === id);
  const btn = $("#boton-borrar-receta");
  btn.classList.toggle("oculto", !propia);
  btn.textContent = r?.base ? "Volver a la original" : "Borrar";
  $("#error-receta").textContent = "";
  $("#dialogo-editar-receta").showModal();
}
function pintarMomentosReceta() {
  $("#momentos-receta").innerHTML = Object.entries(MOMENTOS).map(([k, m]) => `<button type="button" class="chip" data-momento-receta="${k}" aria-pressed="${momentosEditando.has(k)}">${m.icono} ${m.nombre}</button>`).join("");
}
$("#momentos-receta").addEventListener("click", (e) => {
  const b = e.target.closest("[data-momento-receta]");
  if (!b) return;
  const k = b.dataset.momentoReceta;
  momentosEditando.has(k) ? momentosEditando.delete(k) : momentosEditando.add(k);
  pintarMomentosReceta();
});

$("#form-receta").addEventListener("submit", (ev) => {
  ev.preventDefault();
  const f = ev.target;
  const lista = C.listaProductos(D());
  const ingredientes = [];
  for (const linea of f.ingredientes.value.split("\n")) {
    const r = C.leerIngrediente(linea, lista);
    if (!r) continue;
    if (r.error) { $("#error-receta").textContent = `No encuentro «${r.error}» en tus productos. Escríbelo como sale en Productos o créalo allá primero.`; return; }
    ingredientes.push(r);
  }
  if (!ingredientes.length) { $("#error-receta").textContent = "Escribe al menos un ingrediente."; return; }
  if (!momentosEditando.size) { $("#error-receta").textContent = "Elige para qué comida es."; return; }
  const datos = {
    nombre: f.nombre.value.trim(), porciones: Math.max(1, Math.round(numero(f.porciones.value) || 1)), minutos: Math.round(numero(f.minutos.value) || 0),
    momentos: [...momentosEditando], ingredientes, pasos: f.pasos.value.split("\n").map((x) => x.trim()).filter(Boolean),
  };
  const d = D();
  const id = recetaEditando || nuevoId();
  const x = d.recetas.find((r) => r.id === id);
  if (x) Object.assign(x, datos);
  else d.recetas.push({ id, ...datos });
  guardar();
  $("#dialogo-editar-receta").close();
  pintarTodo();
  abrirReceta(id);
});
$("#boton-borrar-receta").addEventListener("click", () => {
  const d = D();
  const r = C.recetaDe(d, recetaEditando);
  if (!confirm(r?.base ? "¿Volver a la receta original? Se pierden tus cambios." : "¿Borrar esta receta?")) return;
  d.recetas = d.recetas.filter((x) => x.id !== recetaEditando);
  guardar();
  $("#dialogo-editar-receta").close();
  pintarTodo();
});

// ---------- clics en las vistas ----------
$("#vista").addEventListener("click", (e) => {
  const el = (s) => e.target.closest(s);
  let b;
  if ((b = el("[data-momento]"))) { filtroMomento = b.dataset.momento; pintarTodo(); return; }
  if ((b = el("[data-lugar]"))) { filtroLugar = b.dataset.lugar; guardarPreferencia("lugar", filtroLugar); pintarTodo(); return; }
  if ((b = el("[data-comer-sobra]"))) { comerSobra(b.dataset.comerSobra); return; }
  if ((b = el("[data-editar-existencia]"))) { abrirExistencia(b.dataset.editarExistencia); return; }
  if ((b = el("[data-menos]"))) { cambiarCantidad(b.dataset.menos, -1); return; }
  if ((b = el("[data-mas]"))) { cambiarCantidad(b.dataset.mas, 1); return; }
  if ((b = el("[data-editar-producto]"))) { abrirProducto(b.dataset.editarProducto); return; }
  if ((b = el("[data-mostrar-receta]"))) { const x = D().recetasEstado.find((y) => y.id === b.dataset.mostrarReceta); if (x) x.oculta = false; guardar(); pintarTodo(); return; }
  if ((b = el("[data-quitar-lista]"))) {
    const x = D().lista.find((y) => y.id === b.dataset.quitarLista);
    if (x) { x.borrado = true; x.mod = Date.now(); guardar(); pintarVivo(); mostrarToast(`Quité ${x.nombre}`, { deshacer: () => { x.borrado = false; x.mod = Date.now(); guardar(); pintarVivo(); } }); }
    return;
  }
  if ((b = el("[data-plan]"))) { const p = D().plan.find((x) => x.id === b.dataset.plan); if (p) abrirReceta(p.recetaId, { planId: p.id }); return; }
  if ((b = el("[data-planear]"))) { abrirElegir(b.dataset.planear); return; }
  if ((b = el("[data-semana]"))) { const n = Number(b.dataset.semana); semana = n === 0 ? 0 : semana + n; pintarTodo(); return; }
  if ((b = el("[data-receta]"))) { abrirReceta(b.dataset.receta); return; }
});
$("#vista").addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.matches("[data-receta]")) abrirReceta(e.target.dataset.receta); });
$("#vista").addEventListener("change", (e) => {
  if (e.target.matches("[data-marcar]")) {
    const x = D().lista.find((y) => y.id === e.target.dataset.marcar);
    if (x) { x.hecho = e.target.checked; x.mod = Date.now(); guardar(); pintarVivo(); }
  } else if (e.target.matches("[data-precio]")) {
    const x = D().lista.find((y) => y.id === e.target.dataset.precio);
    if (x) { x.precio = numero(e.target.value.replace(/[$\s]/g, "")) || 0; x.mod = Date.now(); guardar(); pintarTodo(); }
  }
});
$("#vista").addEventListener("submit", (e) => {
  if (e.target.id === "form-agregar-lista") { e.preventDefault(); agregarDesdeFormulario(e.target); }
});

// ---------- estado de la sincronización ----------
const TEXTO_SYNC = {
  [ESTADOS.SIN_CONFIGURAR]: "Sin conectar",
  [ESTADOS.BLOQUEADO]: "Falta contraseña",
  [ESTADOS.SINCRONIZADO]: "Sincronizado",
  [ESTADOS.PENDIENTE]: "Guardando…",
  [ESTADOS.SINCRONIZANDO]: "Sincronizando…",
  [ESTADOS.ERROR]: "Error",
  [ESTADOS.SIN_CONEXION]: "Sin conexión",
};
function pintarEstadoSync(e, mensaje) {
  const b = $("#boton-sync");
  b.dataset.estado = e;
  $(".texto", b).textContent = TEXTO_SYNC[e] || e;
  b.title = mensaje || TEXTO_SYNC[e] || "";
  const avisos = $("#avisos");
  if (e === ESTADOS.ERROR) {
    avisos.innerHTML = `<div class="aviso alerta mv-aviso"><p><b>No se pudo sincronizar.</b> ${escapar(mensaje)} Todo sigue guardado en este dispositivo.</p>
      <button class="boton" data-accion-app="reintentar">Reintentar</button></div>`;
  } else if (e === ESTADOS.BLOQUEADO) {
    avisos.innerHTML = `<div class="aviso alerta mv-aviso"><p>${escapar(mensaje || "Escribe tu contraseña de cifrado para sincronizar en este dispositivo.")}</p>
      <button class="boton primario" data-accion-app="desbloquear">Escribir contraseña</button></div>`;
  } else if (e === ESTADOS.SIN_CONFIGURAR && !preferencia("aviso-sync-oculto", false) && !preferencia("invitado", false) && D()?.existencias.length) {
    avisos.innerHTML = `<div class="aviso mv-aviso"><p>La despensa está guardada solo en este dispositivo. Conecta tu repo privado de GitHub para tenerla también en el PC o el celular.</p>
      <button class="boton primario" data-accion-app="conectar">Conectar</button>
      <button class="boton fantasma" data-accion-app="ocultar-aviso-sync">Después</button></div>`;
  } else avisos.innerHTML = "";
  if ($("#dialogo-ajustes").open) pintarAjustesSync();
}
function pintarRed() { $("#sin-red").classList.toggle("oculto", navigator.onLine); }
window.addEventListener("online", () => { pintarRed(); revisarCompartida({ traerAhora: true }); if (ultimaPublicada === null) publicarLista(); });
window.addEventListener("offline", pintarRed);

// ---------- toast ----------
let temporizadorToast;
function mostrarToast(texto, { deshacer = null } = {}) {
  document.querySelector(".toast")?.remove();
  const t = document.createElement("div");
  t.className = "toast mv-aviso";
  t.setAttribute("role", "status");
  t.innerHTML = `<span>${escapar(texto)}</span>${deshacer ? `<button>Deshacer</button>` : ""}`;
  const irse = () => (Mov() ? Mov().quitar(t) : t.remove());
  if (deshacer) $("button", t).onclick = () => { deshacer(); irse(); };
  (document.querySelector("dialog[open]") || document.body).append(t);
  clearTimeout(temporizadorToast);
  temporizadorToast = setTimeout(irse, deshacer ? 6000 : 4000);
}
ganchos.guardar = guardar;
ganchos.pintar = pintarTodo;
ganchos.toast = mostrarToast;

// ---------- acciones generales ----------
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-accion-app]");
  if (b) {
    const cerrarAjustes = () => $("#dialogo-ajustes").open && $("#dialogo-ajustes").close();
    switch (b.dataset.accionApp) {
      case "conectar": abrirConectar(); break;
      case "desbloquear": sync.sincronizar({ interactivo: true }); break;
      case "reintentar": case "sincronizar-ya": sync.sincronizar({ interactivo: true }); break;
      case "olvidar-clave":
        if (confirm("¿Olvidar la contraseña en este dispositivo? Se pedirá otra vez al sincronizar.")) sync.olvidarContrasena();
        break;
      case "ocultar-aviso-sync": {
        guardarPreferencia("aviso-sync-oculto", true);
        const aviso = $("#avisos .aviso");
        if (aviso && Mov()) Mov().quitar(aviso); else $("#avisos").innerHTML = "";
        break;
      }
      case "desconectar":
        if (confirm("¿Desconectar este dispositivo de GitHub? Todo sigue aquí y en GitHub; solo deja de sincronizar.")) sync.desconectar();
        break;
      case "agregar": abrirExistencia(null, { lugar: filtroLugar !== "todo" ? filtroLugar : "nevera" }); break;
      case "barras": abrirBarras(); break;
      case "ver-productos": cerrarAjustes(); modoDespensa = "productos"; irA("despensa"); break;
      case "volver-despensa": modoDespensa = "cosas"; pintarTodo(); break;
      case "nuevo-producto": abrirProducto(null); break;
      case "nueva-receta": cerrarAjustes(); abrirEditarReceta(null); break;
      case "ver-ocultas": cerrarAjustes(); verOcultas = true; irA("cocinar"); setTimeout(() => scrollTo({ top: document.body.scrollHeight, behavior: "smooth" }), 50); break;
      case "bajos-a-lista": {
        const bajos = C.bajoMinimo(D());
        C.agregarALista(D(), bajos.map((x) => ({ productoId: x.producto.id, cantidad: x.cantidad })), { origen: "minimo", nuevoId, ahora: Date.now() });
        guardar(); pintarTodo();
        mostrarToast(`${bajos.length} ${bajos.length === 1 ? "cosa" : "cosas"} a la lista`);
        break;
      }
      case "semana-a-lista": {
        const ini = inicioSemana(hoyISO());
        const desde = b.dataset.desde || hoyISO();
        const hasta = b.dataset.hasta || sumarDias(ini, 13);
        const f = C.faltantesPlan(D(), { desde, hasta });
        C.agregarALista(D(), f.map((x) => ({ productoId: x.producto.id, cantidad: x.cantidad })), { origen: "plan", nuevoId, ahora: Date.now() });
        guardar(); pintarTodo();
        mostrarToast(`${f.length} ${f.length === 1 ? "cosa" : "cosas"} a la lista`);
        break;
      }
      case "modo-mercado": mercado = !mercado; guardarPreferencia("mercado", mercado); pintarTodo(); break;
      case "terminar-mercado": abrirTerminarMercado(); break;
      case "limpiar-hechos": {
        const ahoraMs = Date.now();
        const hechos = C.listaAbierta(D()).filter((x) => x.hecho);
        for (const x of hechos) { x.borrado = true; x.mod = ahoraMs; }
        guardar(); pintarVivo();
        mostrarToast(`Quité ${hechos.length} de la lista`, { deshacer: () => { for (const x of hechos) { x.borrado = false; x.mod = Date.now(); } guardar(); pintarVivo(); } });
        break;
      }
      case "enviar-texto": enviarTexto(); break;
      case "compartir": cerrarAjustes(); pintarCompartir(); $("#dialogo-compartir").showModal(); break;
    }
  }
  if (e.target.matches("[data-cerrar]")) e.target.closest("dialog").close();
});
document.querySelectorAll("dialog").forEach((d) =>
  d.addEventListener("click", (e) => {
    if (e.target !== d) return;
    const r = d.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close();
  }));

// ---------- ajustes ----------
$("#boton-ajustes").addEventListener("click", abrirAjustes);
$("#boton-sync").addEventListener("click", () => {
  if (sync.estado === ESTADOS.SIN_CONFIGURAR) abrirConectar();
  else sync.sincronizar({ interactivo: true });
});
async function abrirAjustes() {
  $("#version").textContent = VERSION;
  pintarAjustesApariencia();
  pintarAjustesSync();
  pintarAjustesAvisos();
  const c = S.leerCodigo(D().ajustes.compartir);
  $("#info-compartir").textContent = c ? "La lista de compras se comparte con quien tenga el enlace." : "Solo tú ves la lista.";
  $("#dialogo-ajustes").showModal();
  await cargarGym();
  const g = estado.gym;
  const fin = await appExiste("finanzas");
  $("#info-apps").innerHTML = [
    g ? `🏋️ Gym: conectada${g.ajustes?.metaKcal ? ` · tu meta es ${entero(g.ajustes.metaKcal)} kcal y ${entero(g.ajustes.metaProteina || 0)} g de proteína` : ""}. «Lo cociné» anota la comida allá.` : "🏋️ Gym: ábrela una vez en este dispositivo para usar tus calorías y anotar lo que cocinas.",
    fin ? "💰 Finanzas: conectada. Al terminar el mercado puedes anotar el gasto." : "💰 Finanzas: ábrela una vez en este dispositivo para anotar lo del mercado.",
  ].join("<br>");
}
function pintarAjustesApariencia() {
  const a = D().ajustes;
  for (const b of $("#opciones-tema").children) b.setAttribute("aria-pressed", String(b.dataset.tema === temaDispositivo()));
  $("#opciones-estilo").innerHTML = ESTILOS.map((x) => `<button type="button" class="estilo-opcion" data-estilo="${x.id}" aria-pressed="${x.id === a.estilo}">
    <span class="mini" style="background:${x.muestra[0]}" aria-hidden="true"><i style="background:${x.muestra[1]}"></i><i style="background:${x.muestra[2]}"></i><i style="background:${x.muestra[3]}"></i></span>
    <span class="nombre-estilo" style="font-family:${x.letra};font-weight:${x.peso}">${x.nombre}</span></button>`).join("");
  $("#seccion-tono").hidden = a.estilo !== "sobrio";
  if (window.Apariencia) {
    window.Apariencia.pintarTonos($("#opciones-tono"));
    window.Apariencia.pintarMovimiento($("#opciones-movimiento"));
  }
}
// Efecto 11: el estilo o el modo nuevo se extiende en círculo desde el botón tocado.
function conCirculo(evento, cambio) {
  if (Mov()) Mov().cambiarTema(evento, cambio); else cambio();
}
$("#opciones-tema").addEventListener("click", (e) => {
  const b = e.target.closest("[data-tema]");
  if (!b) return;
  try { localStorage.setItem(K_TEMA, b.dataset.tema); } catch {}
  conCirculo(e, () => { aplicarApariencia(); pintarAjustesApariencia(); });
});
$("#opciones-estilo").addEventListener("click", (e) => {
  const b = e.target.closest("[data-estilo]");
  if (!b) return;
  D().ajustes.estilo = b.dataset.estilo;
  conCirculo(e, () => { aplicarApariencia(); pintarAjustesApariencia(); });
  guardar();
});

function pintarAjustesSync() {
  const c = sync.config;
  const info = $("#info-sync");
  const botones = $("#botones-sync");
  if (!c) {
    info.textContent = "No está conectada. La despensa vive solo en este dispositivo.";
    botones.innerHTML = `<button class="boton primario" data-accion-app="conectar">Conectar con GitHub</button>`;
    return;
  }
  const cuandoSync = sync.ultimaSincronizacion ? new Date(sync.ultimaSincronizacion).toLocaleString("es-CO") : "aún no";
  info.innerHTML = `Conectada a <code>${escapar(c.usuario)}/${escapar(c.repo)}</code> · ${escapar(TEXTO_SYNC[sync.estado])} · última revisión: ${escapar(cuandoSync)}`;
  botones.innerHTML = `
    <button class="boton" data-accion-app="sincronizar-ya">Sincronizar ahora</button>
    ${sync.estado === ESTADOS.BLOQUEADO ? `<button class="boton" data-accion-app="desbloquear">Escribir contraseña</button>` : ""}
    <button class="boton" data-accion-app="conectar">Cambiar conexión</button>
    <button class="boton" data-accion-app="olvidar-clave">Olvidar contraseña aquí</button>
    <button class="boton peligro" data-accion-app="desconectar">Desconectar</button>`;
}

function abrirConectar() {
  const f = $("#form-conectar");
  const c = sync.config;
  if (c) { f.usuario.value = c.usuario; f.repo.value = c.repo; }
  else if (!f.usuario.value) f.usuario.value = "airktcher27";
  $("#error-conectar").textContent = "";
  $("#dialogo-ajustes").open && $("#dialogo-ajustes").close();
  $("#dialogo-conectar").showModal();
}
$("#form-conectar").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target;
  const boton = $("#boton-conectar-ok");
  boton.disabled = true;
  boton.textContent = "Probando…";
  $("#error-conectar").textContent = "";
  try {
    $("#dialogo-conectar").close();
    await sync.configurar({ usuario: f.usuario.value, repo: f.repo.value, token: f.token.value });
    f.token.value = "";
    if (sync.estado === ESTADOS.SINCRONIZADO) { guardarPreferencia("invitado", false); mostrarToast("Conectado con GitHub"); }
  } catch (err) {
    $("#error-conectar").textContent = err.message || String(err);
    $("#dialogo-conectar").showModal();
  } finally {
    boton.disabled = false;
    boton.textContent = "Conectar";
  }
});

function pedirContrasena({ isNew }) {
  return new Promise((resolver) => {
    const dlg = $("#dialogo-desbloquear");
    const f = $("#form-desbloquear");
    f.reset();
    $("#titulo-contrasena").textContent = isNew ? "Crea una contraseña de cifrado" : "Escribe tu contraseña de cifrado";
    $("#texto-contrasena").textContent = isNew
      ? "Cifra la despensa, las recetas y la lista antes de subirlas a GitHub. Usa la misma en el PC y en el celular. Si la pierdes, no se pueden recuperar."
      : "Es la contraseña con la que cifraste Alacena en tu otro dispositivo.";
    $("#repetir-contrasena").classList.toggle("oculto", !isNew);
    f.repetir.required = !!isNew;
    $("#error-desbloquear").textContent = "";
    const terminar = (valor) => {
      f.removeEventListener("submit", enviar);
      dlg.removeEventListener("close", cerrar);
      if (dlg.open) dlg.close();
      resolver(valor);
    };
    const enviar = (e) => {
      e.preventDefault();
      if (isNew && f.contrasena.value.length < 8) { $("#error-desbloquear").textContent = "Usa al menos 8 caracteres."; return; }
      if (isNew && f.contrasena.value !== f.repetir.value) { $("#error-desbloquear").textContent = "Las contraseñas no coinciden."; return; }
      terminar(f.contrasena.value);
    };
    const cerrar = () => terminar(null);
    f.addEventListener("submit", enviar);
    dlg.addEventListener("close", cerrar);
    dlg.showModal();
    f.contrasena.focus();
  });
}

// ---------- aviso de vencimientos (ntfy) ----------
function pintarAjustesAvisos() {
  const a = D().ajustes;
  const f = $("#form-ntfy");
  f.servidor.value = a.ntfyServidor || "https://ntfy.sh";
  f.tema.value = a.ntfyTema || "";
  f.token.value = a.ntfyToken || "";
  f.activos.checked = a.avisos !== false;
  f.dias.value = String(a.diasAviso ?? 2);
  const ultimo = (D().revisor || []).find((r) => r.id === "ultimo");
  $("#info-ntfy").innerHTML = !a.ntfyTema
    ? "Sin configurar. Puedes usar el mismo tema de ntfy de Viaje o Vigía."
    : ultimo?.t ? `El revisor de GitHub pasó por última vez el ${new Date(ultimo.t).toLocaleString("es-CO", { dateStyle: "medium", timeStyle: "short" })}.`
    : "Falta activar el revisor en GitHub (ver README: secretos ALACENA_TOKEN y ALACENA_CLAVE).";
}
$("#form-ntfy").addEventListener("change", (e) => {
  const f = e.currentTarget;
  Object.assign(D().ajustes, { ntfyServidor: f.servidor.value.trim() || "https://ntfy.sh", ntfyTema: f.tema.value.trim(), ntfyToken: f.token.value.trim(), avisos: f.activos.checked, diasAviso: Number(f.dias.value) });
  guardar();
});
$("#boton-generar-tema").addEventListener("click", () => {
  const f = $("#form-ntfy");
  f.tema.value = `alacena-${crypto.getRandomValues(new Uint32Array(2)).reduce((s, n) => s + n.toString(36), "")}`;
  f.dispatchEvent(new Event("change"));
});
$("#boton-probar-ntfy").addEventListener("click", async () => {
  const a = D().ajustes;
  if (!a.ntfyTema) { mostrarToast("Primero escribe o genera un tema."); return; }
  try {
    const headers = { "Content-Type": "application/json" };
    if (a.ntfyToken) headers.Authorization = `Bearer ${a.ntfyToken}`;
    const r = await fetch((a.ntfyServidor || "https://ntfy.sh").replace(/\/+$/, "") + "/", { method: "POST", headers,
      body: JSON.stringify({ topic: a.ntfyTema, title: "🍳 Alacena", message: "Así te llegará el aviso de lo que vence.", tags: ["hourglass_flowing_sand"] }) });
    mostrarToast(r.ok ? "Aviso de prueba enviado" : `ntfy respondió ${r.status}`);
  } catch {
    mostrarToast("No pude conectar con ntfy.");
  }
});

// ---------- respaldo ----------
function descargar(nombre, contenido, tipo) {
  const blob = new Blob([contenido], { type: tipo });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = nombre;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
$("#boton-exportar").addEventListener("click", () => {
  descargar(`alacena-respaldo-${hoyISO()}.json`, JSON.stringify({ app: "alacena", version: VERSION, exportado: new Date().toISOString(), datos: D() }, null, 2), "application/json");
});
$("#archivo-importar").addEventListener("change", async (e) => {
  const archivo = e.target.files[0];
  e.target.value = "";
  if (!archivo) return;
  try {
    const json = JSON.parse(await archivo.text());
    if (json.app !== "alacena" || !json.datos?.existencias) throw new Error("formato");
    if (!confirm("Esto reemplaza todos los datos por los del respaldo. ¿Seguir?")) return;
    const antes = clonar(D());
    estado.datos = normalizarDatos(json.datos);
    guardar(); aplicarApariencia(); pintarTodo();
    $("#dialogo-ajustes").close();
    mostrarToast("Respaldo restaurado", { deshacer: () => { estado.datos = antes; guardar(); pintarTodo(); } });
  } catch {
    mostrarToast("Ese archivo no es un respaldo de Alacena.");
  }
});

// ---------- arranque ----------
estado.datos = normalizarDatos(clonar(sync.datos));
if (preferencia("invitado", false) && !location.hash) vista = "lista";
aplicarApariencia();
listo = true;
pintarRed();
ultimaPublicada = firmaLista(D().lista);
pintarTodo();
pintarEstadoSync(sync.estado, sync.mensaje);
sync.iniciar();
leerHash();
revisarCompartida({ traerAhora: true });
cargarGym().then(() => { if (!document.querySelector("dialog[open]")) pintarTodo(); });
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState !== "visible") return;
  cargarGym().then(() => { if (!document.querySelector("dialog[open]")) pintarTodo(); });
  revisarCompartida({ traerAhora: true });
});

if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
