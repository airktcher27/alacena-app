import { test } from "node:test";
import assert from "node:assert/strict";
import * as C from "../js/calculos.js";
import { productosBase, recetasBase, duraDias } from "../js/catalogo.js";

let n = 0;
const nuevoId = () => `id${++n}`;
const hoy = "2026-12-12";
const vacio = () => ({ productos: [], existencias: [], recetas: [], recetasEstado: [], lista: [], plan: [], cocinado: [], mercados: [] });
const poner = (d, productoId, cantidad, extra = {}) => {
  const p = C.productos(d).get(productoId);
  return C.guardarExistencia(d, { productoId, nombre: p.nombre, lugar: p.lugar, cantidad, ...extra }, { hoy, nuevoId });
};

test("catálogo: ids únicos, ingredientes existen y unas 40 recetas", () => {
  const ids = new Set(productosBase().map((p) => p.id));
  assert.equal(ids.size, productosBase().length);
  const recs = recetasBase();
  assert.ok(recs.length >= 40);
  for (const r of recs) for (const i of r.ingredientes) assert.ok(ids.has(i.productoId), `${r.id}: ${i.productoId}`);
});

test("las recetas de plato quedan cerca de tu dieta", () => {
  const d = vacio();
  for (const r of recetasBase().filter((x) => x.momentos.includes("almuerzo") && !x.momentos.includes("desayuno"))) {
    const v = C.nutrientesReceta(d, r);
    assert.ok(v.kcal >= 330 && v.kcal <= 800, `${r.nombre}: ${v.kcal} kcal`);
    assert.ok(v.proteina >= 20, `${r.nombre}: ${v.proteina} g`);
  }
});

test("Gym manda en las calorías de lo que comparten", () => {
  const huevo = C.productos(vacio()).get("p-huevo");
  const gym = new Map([["al-huevo", { id: "al-huevo", modo: "gramos", kcal: 150, proteina: 13 }]]);
  assert.deepEqual(C.valores(huevo, gym), { kcal: 150, proteina: 13, deGym: true });
  const n3 = C.nutrientesDe(huevo, 3, gym);
  assert.equal(Math.round(n3.kcal), 225);
  const porUnidad = new Map([["al-huevo", { modo: "unidad", kcal: 70, proteina: 6 }]]);
  assert.equal(Math.round(C.nutrientesDe(huevo, 2, porUnidad).kcal), 140);
});

test("textos de cantidades", () => {
  const P = C.productos(vacio());
  assert.equal(C.cantidadTexto(P.get("p-huevo"), 6), "6 huevos");
  assert.equal(C.cantidadTexto(P.get("p-huevo"), 1), "1 huevo");
  assert.equal(C.cantidadTexto(P.get("p-limon"), 2), "2 limones");
  assert.equal(C.cantidadTexto(P.get("p-aguacate"), 0.5), "½ aguacate");
  assert.equal(C.cantidadTexto(P.get("p-pollo"), 450), "450 g");
  assert.equal(C.cantidadTexto(P.get("p-arroz"), 2500), "2,5 kg");
  assert.equal(C.cantidadTexto(P.get("p-leche"), 1100), "1,1 l");
});

test("sacar usa primero lo que vence antes", () => {
  const d = vacio();
  poner(d, "p-pollo", 300, { vence: "2026-12-15" });
  poner(d, "p-pollo", 200, { vence: "2026-12-13" });
  assert.equal(C.disponible(d, "p-pollo"), 500);
  assert.equal(C.sacar(d, "p-pollo", 250), 0);
  const quedan = C.existenciasDe(d, "p-pollo");
  assert.equal(quedan.length, 1);
  assert.equal(quedan[0].vence, "2026-12-15");
  assert.equal(quedan[0].cantidad, 250);
  assert.equal(C.sacar(d, "p-pollo", 400), 150);
  assert.equal(C.disponible(d, "p-pollo"), 0);
});

test("misma cosa, mismo lugar y misma fecha se suman", () => {
  const d = vacio();
  poner(d, "p-huevo", 6, { vence: "2026-12-30" });
  poner(d, "p-huevo", 6, { vence: "2026-12-30" });
  assert.equal(d.existencias.length, 1);
  assert.equal(d.existencias[0].cantidad, 12);
});

test("evaluar: tienes todo, te falta 1, básicos no cuentan", () => {
  const d = vacio();
  const r = C.recetaDe(d, "r-pericos");
  assert.equal(C.evaluar(d, r, { hoy }).estado, "faltan");
  poner(d, "p-huevo", 6);
  poner(d, "p-tomate", 200);
  poner(d, "p-cebolla-larga", 100);
  const e1 = C.evaluar(d, r, { hoy });
  assert.equal(e1.estado, "falta1");
  assert.equal(e1.faltan[0].productoId, "p-pan-integral");
  poner(d, "p-pan-integral", 2);
  assert.equal(C.evaluar(d, r, { hoy }).estado, "tienes"); // aceite y sal son básicos
});

test("con el 90 % ya cuenta, y lo opcional no bloquea", () => {
  const d = vacio();
  poner(d, "p-yogur", 185); // pide 200
  poner(d, "p-avena", 30);
  poner(d, "p-fresa", 80);
  const ev = C.evaluar(d, C.recetaDe(d, "r-bowl-yogur"), { hoy });
  assert.equal(ev.estado, "tienes");
});

test("sugerencias: primero lo que puedes cocinar y lo que vence pronto", () => {
  const d = vacio();
  for (const [id, c] of [["p-huevo", 6], ["p-tomate", 200], ["p-cebolla-larga", 100], ["p-pan-integral", 10]]) poner(d, id, c);
  poner(d, "p-yogur", 200, { vence: "2026-12-13" });
  poner(d, "p-mani", 100);
  const s = C.sugerencias(d, { hoy });
  assert.equal(s[0].faltan.length, 0);
  const lista = s.filter((x) => x.faltan.length === 0).map((x) => x.receta.id);
  assert.ok(lista.includes("r-pericos"));
  assert.ok(lista.includes("r-yogur-mani"));
  assert.equal(s[0].receta.id, "r-yogur-mani"); // usa el yogur que vence mañana
  const desayunos = C.sugerencias(d, { hoy, momento: "desayuno" });
  assert.ok(desayunos.every((x) => x.receta.momentos.includes("desayuno")));
});

test("lo que queda hoy según Gym", () => {
  const gym = { ajustes: { metaKcal: 2050, metaProteina: 150 }, comidas: [
    { fecha: hoy, kcal: 500, proteina: 40 }, { fecha: hoy, kcal: 600, proteina: 45 }, { fecha: "2026-12-11", kcal: 900, proteina: 50 }] };
  const r = C.restanteHoy(gym, hoy);
  assert.equal(r.kcal, 950);
  assert.equal(r.proteina, 65);
  assert.equal(C.cabeHoy({ kcal: 980, proteina: 40 }, r).cabe, true);
  assert.equal(C.cabeHoy({ kcal: 1100, proteina: 40 }, r).cabe, false);
  assert.equal(C.restanteHoy({ ajustes: {}, comidas: [] }, hoy), null);
});

test("«Lo cociné»: saca ingredientes, guarda sobras y arma la comida de Gym", () => {
  const d = vacio();
  for (const [id, c] of [["p-lenteja", 500], ["p-papa", 400], ["p-zanahoria", 200], ["p-tomate", 300], ["p-cebolla", 200], ["p-ajo", 30], ["p-arroz", 1000]]) poner(d, id, c);
  const r = C.recetaDe(d, "r-lentejas");
  const res = C.cocinar(d, r, { porciones: 3, comer: 1, momento: "almuerzo", hoy, ahoraISO: "2026-12-12T17:00:00.000Z", nuevoId });
  assert.equal(C.disponible(d, "p-lenteja"), 250);
  assert.equal(C.disponible(d, "p-arroz"), 820);
  assert.deepEqual(res.sinAlcanzar, []);
  assert.equal(res.sobra.cantidad, 2);
  assert.equal(res.sobra.vence, "2026-12-15");
  assert.equal(res.comida.alimentoId, "receta:r-lentejas");
  assert.equal(res.comida.modo, "unidad");
  assert.equal(res.comida.cantidad, 1);
  assert.equal(res.comida.kcal, res.nut.kcal);
  assert.equal(d.recetasEstado[0].veces, 1);
  const c2 = C.comerSobra(d, res.sobra, { momento: "cena", hoy, ahoraISO: "x", nuevoId });
  assert.equal(c2.kcal, res.nut.kcal);
  assert.equal(c2.nombre, "Lentejas con arroz");
  assert.equal(res.sobra.cantidad, 1);
});

test("«Lo cociné» avisa lo que no alcanzó", () => {
  const d = vacio();
  poner(d, "p-huevo", 1);
  const res = C.cocinar(d, C.recetaDe(d, "r-huevos-duros"), { comer: 1, momento: "merienda", hoy, ahoraISO: "x", nuevoId });
  assert.deepEqual(res.sinAlcanzar.map((x) => x.productoId).sort(), ["p-huevo", "p-pan-integral"]);
  assert.equal(C.disponible(d, "p-huevo"), 0);
});

test("lista: bajo el mínimo, sin duplicar y sumando lo de recetas", () => {
  const d = vacio();
  poner(d, "p-huevo", 2); // mínimo 6
  const bajos = C.bajoMinimo(d);
  const huevo = bajos.find((x) => x.producto.id === "p-huevo");
  assert.equal(huevo.cantidad, 10); // hasta 12 (dos veces el mínimo)
  C.agregarALista(d, bajos.map((x) => ({ productoId: x.producto.id, cantidad: x.cantidad })), { origen: "minimo", nuevoId, ahora: 1 });
  assert.equal(C.bajoMinimo(d).length, 0);
  C.agregarALista(d, [{ productoId: "p-huevo", cantidad: 3 }], { origen: "receta", nuevoId, ahora: 2 });
  const enLista = C.listaAbierta(d).filter((x) => x.productoId === "p-huevo");
  assert.equal(enLista.length, 1);
  assert.equal(enLista[0].cantidad, 13);
  C.agregarALista(d, [{ nombre: "Servilletas" }], { nuevoId, ahora: 3 });
  assert.equal(C.listaAbierta(d).find((x) => x.nombre === "Servilletas").seccion, "otros");
});

test("redondeo de compras", () => {
  const P = C.productos(vacio());
  assert.equal(C.redondearCompra(P.get("p-pollo"), 130), 150);
  assert.equal(C.redondearCompra(P.get("p-arroz"), 700), 750);
  assert.equal(C.redondearCompra(P.get("p-huevo"), 3.2), 4);
});

test("plan de la semana: lo que falta descuenta lo que tienes y lo que ya está en la lista", () => {
  const d = vacio();
  d.plan.push({ id: "a", fecha: "2026-12-14", momento: "almuerzo", recetaId: "r-arroz-pollo", porciones: 1 });
  d.plan.push({ id: "b", fecha: "2026-12-15", momento: "cena", recetaId: "r-pollo-papa", porciones: 1 });
  poner(d, "p-pollo", 100);
  poner(d, "p-arroz", 1000);
  C.agregarALista(d, [{ productoId: "p-papa", cantidad: 100 }], { nuevoId, ahora: 1 });
  const f = C.faltantesPlan(d, { desde: "2026-12-14", hasta: "2026-12-20" });
  const de = (id) => f.find((x) => x.producto.id === id);
  assert.equal(de("p-pollo").necesita, 320);
  assert.equal(de("p-pollo").cantidad, 250); // faltan 220 → 250
  assert.equal(de("p-arroz"), undefined);
  assert.equal(de("p-papa").cantidad, 100); // pide 200, 100 ya en la lista
});

test("lista compartida: gana el cambio más reciente y las lápidas se respetan", () => {
  const local = [{ id: "1", nombre: "Leche", hecho: false, mod: 10 }, { id: "2", nombre: "Pan", mod: 5 }];
  const remoto = [{ id: "1", nombre: "Leche", hecho: true, mod: 20 }, { id: "2", nombre: "Pan", borrado: true, mod: 4 }, { id: "3", nombre: "Café", mod: 7 }];
  const { lista, cambio } = C.fusionarLista(local, remoto);
  assert.ok(cambio);
  const de = (id) => lista.find((x) => x.id === id);
  assert.equal(de("1").hecho, true);
  assert.equal(de("2").borrado, undefined);
  assert.equal(de("3").nombre, "Café");
  assert.equal(C.fusionarLista(lista, remoto).cambio, false);
  const viejo = [{ id: "x", borrado: true, mod: 0 }, { id: "y", borrado: true, mod: 40 * 864e5 }];
  assert.deepEqual(C.limpiarLista(viejo, 41 * 864e5).map((x) => x.id), ["y"]);
});

test("modo mercado: lo marcado pasa a la despensa con fecha y suma el total", () => {
  const d = vacio();
  C.agregarALista(d, [{ productoId: "p-pollo", cantidad: 500 }, { productoId: "p-huevo", cantidad: 12 }, { nombre: "Jabón", seccion: "aseo" }, { productoId: "p-leche", cantidad: 1000 }], { nuevoId, ahora: 1 });
  for (const x of d.lista) if (x.productoId !== "p-leche") { x.hecho = true; x.precio = 10000; }
  const res = C.cerrarMercado(d, { hoy, ahora: 2, nuevoId });
  assert.equal(res.total, 30000);
  assert.equal(res.comprados, 3);
  assert.equal(C.disponible(d, "p-pollo"), 500);
  assert.equal(C.existenciasDe(d, "p-pollo")[0].vence, "2026-12-15");
  assert.equal(C.existenciasDe(d, "p-huevo")[0].vence, "2027-01-02");
  assert.equal(C.listaAbierta(d).length, 1); // queda la leche
  assert.equal(d.mercados.length, 1);
});

test("texto para WhatsApp agrupado por sección", () => {
  const d = vacio();
  C.agregarALista(d, [{ productoId: "p-huevo", cantidad: 12 }, { productoId: "p-tomate", cantidad: 500 }, { nombre: "Velas" }], { nuevoId, ahora: 1 });
  const t = C.textoLista(d);
  assert.match(t, /Lista de mercado/);
  assert.match(t, /• Huevo \(12 huevos\)/);
  assert.match(t, /• Tomate \(500 g\)/);
  assert.match(t, /• Velas$/m);
  assert.ok(t.indexOf("Frutas") < t.indexOf("Lácteos"));
});

test("por vencer y fechas sugeridas", () => {
  const d = vacio();
  poner(d, "p-yogur", 200, { vence: "2026-12-13" });
  poner(d, "p-queso", 200, { vence: "2026-12-20" });
  poner(d, "p-leche", 1000, { vence: "2026-12-11" });
  assert.deepEqual(C.porVencer(d, hoy, 2).map((e) => e.productoId), ["p-leche", "p-yogur"]);
  const P = C.productos(d);
  assert.equal(duraDias(P.get("p-pollo"), "congelador"), 90);
  assert.equal(C.venceSugerido(P.get("p-arroz"), "alacena", hoy), "2027-12-12");
});

test("tus cambios a un producto base se respetan", () => {
  const d = vacio();
  d.productos.push({ id: "p-huevo", minimo: 12, kcal: 150 });
  d.productos.push({ id: "p-mani", borrado: true });
  d.productos.push({ id: "x1", nombre: "Kumis", seccion: "lacteos", lugar: "nevera", unidad: "ml", kcal: 70, proteina: 3 });
  const P = C.productos(d);
  assert.equal(P.get("p-huevo").minimo, 12);
  assert.equal(P.get("p-huevo").nombre, "Huevo");
  assert.equal(P.has("p-mani"), false);
  assert.equal(P.get("x1").nombre, "Kumis");
});

test("buscables para Inicio", () => {
  const d = vacio();
  poner(d, "p-huevo", 6);
  const b = C.buscables(d);
  assert.ok(b.some((x) => x.titulo === "Huevo" && x.hash === "#despensa"));
  assert.ok(b.some((x) => x.hash === "#receta=r-pericos" && /Huevo/.test(x.texto)));
});

test("recetas propias: leer líneas de ingredientes y mostrarlas", () => {
  const d = vacio();
  const lista = C.listaProductos(d);
  const id = (n) => lista.find((p) => p.nombre === n).id;
  assert.deepEqual(C.leerIngrediente("150 g pollo", lista), { productoId: "p-pollo", cantidad: 150 });
  assert.equal(C.leerIngrediente("2 huevos", lista).productoId, "p-huevo");
  assert.equal(C.leerIngrediente("½ aguacate", lista).cantidad, 0.5);
  assert.equal(C.leerIngrediente("1,5 kg de arroz", lista).cantidad, 1500);
  assert.equal(C.leerIngrediente("1 l leche", lista).cantidad, 1000);
  assert.equal(C.leerIngrediente("sal", lista).productoId, id("Sal"));
  assert.equal(C.leerIngrediente("30 g queso (opcional)", lista).opcional, true);
  assert.equal(C.leerIngrediente("2 dragones", lista).error, "dragones");
  assert.equal(C.leerIngrediente("   ", lista), null);
  const P = C.productos(d);
  assert.equal(C.ingredienteTexto(P.get("p-huevo"), 2), "2 huevos");
  assert.equal(C.ingredienteTexto(P.get("p-pollo"), 150), "150 g de pechuga de pollo");
  assert.equal(C.ingredienteTexto(P.get(id("Sal")), 1), "sal");
});
