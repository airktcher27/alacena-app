// Código de barras: la cámara lo lee (Chrome en Android trae BarcodeDetector) o lo escribes a mano,
// y Open Food Facts (base abierta y gratuita) dice qué producto es y sus calorías por 100 g.
// A Open Food Facts solo se le manda el número del código.

export const puedeEscanear = () => typeof window !== "undefined" && "BarcodeDetector" in window && !!navigator.mediaDevices?.getUserMedia;

// Abre la cámara en `video` y resuelve con el primer código que lea. `detener()` apaga la cámara.
export async function escanear(video) {
  const formatos = ["ean_13", "ean_8", "upc_a", "upc_e", "code_128"];
  let soportados = formatos;
  try { soportados = (await BarcodeDetector.getSupportedFormats()).filter((f) => formatos.includes(f)); } catch {}
  const detector = new BarcodeDetector({ formats: soportados.length ? soportados : formatos });
  const flujo = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
  video.srcObject = flujo;
  await video.play();
  let parar = false;
  const detener = () => { parar = true; for (const t of flujo.getTracks()) t.stop(); video.srcObject = null; };
  const resultado = new Promise((resolver) => {
    const mirar = async () => {
      if (parar) return resolver(null);
      try {
        const [c] = await detector.detect(video);
        if (c?.rawValue) { detener(); return resolver(c.rawValue); }
      } catch {}
      setTimeout(mirar, 250);
    };
    mirar();
  });
  return { resultado, detener };
}

export const codigoValido = (c) => /^\d{8,14}$/.test(String(c || "").trim());

// Lee lo que trae Open Food Facts. Devuelve null si no lo conoce.
export function deOpenFoodFacts(json) {
  const p = json?.product;
  if (!json || json.status !== 1 || !p) return null;
  const n = p.nutriments || {};
  const kcal = n["energy-kcal_100g"] ?? (n.energy_100g != null ? n.energy_100g / 4.184 : null);
  const cantidad = String(p.quantity || "");
  const ml = /\d\s*(ml|cl|l)\b/i.test(cantidad) && !/\d\s*(g|kg)\b/i.test(cantidad);
  let gramos = Number(p.product_quantity) || null;
  if (!gramos) {
    const m = cantidad.replace(",", ".").match(/([\d.]+)\s*(kg|g|ml|cl|l)\b/i);
    if (m) gramos = Number(m[1]) * ({ kg: 1000, g: 1, ml: 1, cl: 10, l: 1000 }[m[2].toLowerCase()]);
  }
  const nombre = (p.product_name_es || p.product_name || p.generic_name_es || p.generic_name || "").trim();
  const marca = String(p.brands || "").split(",")[0].trim();
  return {
    nombre: nombre || marca || "",
    marca,
    kcal: kcal != null ? Math.round(kcal) : null,
    proteina: n.proteins_100g != null ? Math.round(n.proteins_100g * 10) / 10 : null,
    unidad: ml ? "ml" : "g",
    paquete: gramos ? Math.round(gramos) : null,
  };
}

export async function buscarProducto(codigo, { fetchFn = fetch } = {}) {
  const campos = "product_name,product_name_es,generic_name,generic_name_es,brands,nutriments,quantity,product_quantity";
  const r = await fetchFn(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(codigo)}.json?fields=${campos}`);
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`Open Food Facts respondió ${r.status}`);
  return deOpenFoodFacts(await r.json());
}
