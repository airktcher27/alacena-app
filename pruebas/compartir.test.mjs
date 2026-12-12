import { test } from "node:test";
import assert from "node:assert/strict";
import * as S from "../js/compartir.js";
import { deOpenFoodFacts, codigoValido } from "../js/barras.js";

test("código de enlace", () => {
  const c = S.crearCodigo();
  const l = S.leerCodigo(c);
  assert.ok(l);
  assert.match(l.tema, /^alacena-lista-/);
  assert.equal(S.leerCodigo("umbral1|x|y"), null);
  assert.equal(S.leerCodigo("alacena1|corto|y"), null);
  const enlace = S.enlaceUnirse(c, "https://x.github.io/alacena-app/#lista");
  assert.equal(enlace, `https://x.github.io/alacena-app/#unirse=${encodeURIComponent(c)}`);
  assert.equal(decodeURIComponent(enlace.split("#unirse=")[1]), c);
});

test("cifrar y descifrar con gzip; otra clave no abre", async () => {
  const k = await S.llave("una-clave-larga-de-prueba");
  const items = Array.from({ length: 60 }, (_, i) => ({ id: `i${i}`, nombre: `Cosa ${i}`, cantidad: i, seccion: "otros", hecho: false, mod: 1700000000000 + i }));
  const texto = await S.cifrar({ tipo: "lista", items }, k);
  assert.ok(texto.length < 4096, `ocupa ${texto.length}`); // 60 cosas caben en un mensaje normal de ntfy
  const m = await S.descifrar(texto, k);
  assert.equal(m.items.length, 60);
  assert.equal(await S.descifrar(texto, await S.llave("otra-clave-cualquiera")), null);
});

test("publicar y traer por ntfy (simulado), también como adjunto", async () => {
  const codigo = S.crearCodigo();
  const enviados = [];
  const fetchFn = async (url, op = {}) => {
    if (op.method === "POST") { enviados.push({ url, body: op.body }); return { ok: true, status: 200 }; }
    if (url.includes("/json?poll=1")) {
      const lineas = enviados.map((e, i) => JSON.stringify(i === 0 ? { event: "message", message: e.body } : { event: "message", message: "You received a file", attachment: { url: "https://adjunto/1" } }));
      lineas.unshift(JSON.stringify({ event: "open" }));
      return { ok: true, status: 200, text: async () => lineas.join("\n") };
    }
    if (url === "https://adjunto/1") return { ok: true, status: 200, text: async () => enviados[1].body };
    throw new Error(url);
  };
  await S.publicar(codigo, { de: "a", items: [{ id: "1", nombre: "Leche", mod: 1 }] }, { fetchFn });
  await S.publicar(codigo, { de: "b", items: [{ id: "1", nombre: "Leche", hecho: true, mod: 2 }] }, { fetchFn });
  assert.match(enviados[0].url, /^https:\/\/ntfy\.sh\/alacena-lista-/);
  assert.ok(!enviados[0].body.includes("Leche"));
  const msgs = await S.traer(codigo, { fetchFn });
  assert.equal(msgs.length, 2);
  assert.equal(msgs[1].items[0].hecho, true);
});

test("Open Food Facts", () => {
  const p = deOpenFoodFacts({ status: 1, product: { product_name: "Atún en agua", brands: "Van Camp's, Otra", quantity: "160 g", nutriments: { "energy-kcal_100g": 116.4, proteins_100g: 26.12 } } });
  assert.deepEqual(p, { nombre: "Atún en agua", marca: "Van Camp's", kcal: 116, proteina: 26.1, unidad: "g", paquete: 160 });
  const leche = deOpenFoodFacts({ status: 1, product: { product_name_es: "Leche entera", quantity: "1,1 l", nutriments: { energy_100g: 255 } } });
  assert.equal(leche.unidad, "ml");
  assert.equal(leche.paquete, 1100);
  assert.equal(leche.kcal, 61);
  assert.equal(deOpenFoodFacts({ status: 0 }), null);
  assert.ok(codigoValido("7702001000000"));
  assert.ok(!codigoValido("abc"));
});
