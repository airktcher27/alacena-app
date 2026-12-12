import { test } from "node:test";
import assert from "node:assert/strict";
import { avisoDelDia, ejecutar, memoria, hoyBogota } from "../revisor/avisar.mjs";
import { runSync } from "../js/comun/sync.js";
import { aRegistros } from "../js/registros.js";

const hoy = "2026-12-12";
const base = (existencias, ajustes = {}) => ({ ajustes: { ntfyTema: "tema-prueba", avisos: true, diasAviso: 2, ...ajustes }, productos: [], existencias, recetas: [], recetasEstado: [], lista: [], plan: [], cocinado: [], mercados: [], avisos: [], revisor: [] });

test("hora de Bogotá", () => {
  assert.equal(hoyBogota(Date.parse("2026-12-13T04:59:00Z")), "2026-12-12");
  assert.equal(hoyBogota(Date.parse("2026-12-13T05:00:00Z")), "2026-12-13");
});

test("el aviso del día junta lo que vence e ideas para cocinarlo", () => {
  const d = base([
    { id: "1", productoId: "p-yogur", nombre: "Yogur griego", lugar: "nevera", cantidad: 200, vence: "2026-12-13" },
    { id: "2", productoId: "p-mani", nombre: "Maní", lugar: "alacena", cantidad: 100, vence: "2027-06-01" },
    { id: "3", productoId: "p-leche", nombre: "Leche", lugar: "nevera", cantidad: 1000, vence: "2026-12-11" },
    { id: "4", nombre: "Lentejas con arroz (sobra)", lugar: "nevera", cantidad: 2, vence: "2026-12-12", sobra: true },
  ]);
  const a = avisoDelDia(d, hoy);
  assert.equal(a.titulo, "Usa primero: 3 cosas de la despensa");
  assert.match(a.mensaje, /Leche \(1 l\): venció ayer/);
  assert.match(a.mensaje, /Yogur griego \(200 g\): vence mañana/);
  assert.match(a.mensaje, /sobra\) \(2 porciones\): vence hoy/);
  assert.match(a.mensaje, /Yogur griego con maní/);
  assert.equal(a.prioridad, 4);
  assert.equal(avisoDelDia(base([]), hoy), null);
});

// GitHub de mentira: guarda el archivo en memoria.
function ghFalso() {
  let archivo = null, n = 0;
  return { async get() { return archivo; }, async put(text) { archivo = { sha: `s${++n}`, text }; }, leer: () => archivo };
}

test("de punta a punta: descifra, avisa una sola vez por día y lo guarda", async () => {
  const gh = ghFalso();
  const clave = "contraseña-de-prueba";
  const app = memoria();
  const d = base([{ id: "1", productoId: "p-yogur", nombre: "Yogur griego", lugar: "nevera", cantidad: 200, vence: "2026-12-12" }]);
  await app.putRecords(aRegistros(d).map((r) => ({ ...r, updatedAt: 1, dev: "app", deleted: false })));
  await runSync({ store: app, gh, getPassphrase: async () => clave });
  assert.ok(!gh.leer().text.includes("Yogur"));

  const enviados = [];
  const fetchFn = async (url, op) => { enviados.push(JSON.parse(op.body)); return { ok: true }; };
  const ahora = () => Date.parse("2026-12-12T12:30:00Z");
  const r1 = await ejecutar({ gh, clave, fetchFn, ahora, urlApp: "https://x.github.io/alacena-app/" });
  assert.equal(r1.mandado, true);
  assert.equal(enviados.length, 1);
  assert.equal(enviados[0].topic, "tema-prueba");
  assert.equal(enviados[0].click, "https://x.github.io/alacena-app/#cocinar");
  const r2 = await ejecutar({ gh, clave, fetchFn, ahora });
  assert.equal(r2.mandado, false);
  assert.equal(enviados.length, 1);
});
