// Productos y recetas con los que arranca Alacena.
//
// - Los productos que también están en Gym llevan `gymId`: sus calorías y proteína salen de tu Gym
//   (los valores que ajustaste con la etiqueta), y aquí quedan solo como respaldo.
// - El resto son valores típicos por 100 g (o 100 ml). Se cambian en Despensa → Productos.
// - Las recetas son de una porción salvo las marcadas «para varios días», pensadas para tu dieta
//   (unos 450–650 kcal y 35–50 g de proteína en almuerzo y cena). El arroz, la pasta, las lentejas y la papa van crudos.
// - Ids fijos: dos dispositivos no los duplican, y si los cambias se guarda tu versión con el mismo id.

export const VERSION_CATALOGO = 1;

export const SECCIONES = {
  "frutas-verduras": { nombre: "Frutas y verduras", icono: "🥬", orden: 1 },
  carnes: { nombre: "Carnes y pescado", icono: "🍗", orden: 2 },
  lacteos: { nombre: "Lácteos y huevos", icono: "🥚", orden: 3 },
  panaderia: { nombre: "Panadería y arepas", icono: "🍞", orden: 4 },
  granos: { nombre: "Granos, arroz y pasta", icono: "🍚", orden: 5 },
  despensa: { nombre: "Despensa", icono: "🥫", orden: 6 },
  congelados: { nombre: "Congelados", icono: "🧊", orden: 7 },
  aseo: { nombre: "Aseo y hogar", icono: "🧼", orden: 8 },
  otros: { nombre: "Otros", icono: "🛒", orden: 9 },
};

export const LUGARES = {
  nevera: { nombre: "Nevera", icono: "🧊" },
  congelador: { nombre: "Congelador", icono: "❄️" },
  alacena: { nombre: "Alacena", icono: "🗄️" },
};

export const MOMENTOS = {
  desayuno: { nombre: "Desayuno", icono: "🌅" },
  almuerzo: { nombre: "Almuerzo", icono: "🍽️" },
  cena: { nombre: "Cena", icono: "🌙" },
  merienda: { nombre: "Merienda", icono: "🥣" },
};

// p(id, nombre, sección, lugar, unidad, kcal, proteína, extra)
// unidad: "g", "ml" o "u" (por unidad; gU = gramos de una unidad, para calcular calorías)
const p = (id, nombre, seccion, lugar, unidad, kcal, proteina, extra = {}) => ({
  id, nombre, seccion, lugar, unidad, kcal, proteina, base: true, ...extra,
});

export function productosBase() {
  return [
    // Los de tu dieta (también en Gym)
    p("p-huevo", "Huevo", "lacteos", "nevera", "u", 143, 12.6, { gymId: "al-huevo", gU: 50, nombreUnidad: "huevo", minimo: 6 }),
    p("p-pan-integral", "Pan integral tajado", "panaderia", "alacena", "u", 250, 12, { gymId: "al-pan-integral", gU: 26, nombreUnidad: "tajada", minimo: 4 }),
    p("p-pollo", "Pechuga de pollo", "carnes", "nevera", "g", 120, 22.5, { gymId: "al-pollo-crudo", nota: "Cruda", minimo: 300 }),
    p("p-carne", "Carne de res magra", "carnes", "nevera", "g", 176, 20, { gymId: "al-carne-cruda", nota: "Cruda" }),
    p("p-atun", "Atún en lata", "despensa", "alacena", "u", 198, 29, { gymId: "al-atun", gU: 120, nombreUnidad: "lata", nota: "Escurrido", minimo: 2 }),
    p("p-aguacate", "Aguacate", "frutas-verduras", "alacena", "u", 160, 2, { gymId: "al-aguacate", gU: 150, nombreUnidad: "aguacate" }),
    p("p-yogur", "Yogur griego", "lacteos", "nevera", "g", 99, 6.4, { gymId: "al-yogur-griego", minimo: 200 }),
    p("p-avena", "Avena en hojuelas", "granos", "alacena", "g", 379, 13.2, { gymId: "al-avena", minimo: 100 }),
    p("p-mani", "Maní", "despensa", "alacena", "g", 585, 24, { gymId: "al-mani" }),
    p("p-banano", "Banano", "frutas-verduras", "alacena", "u", 89, 1.1, { gymId: "al-banano", gU: 120, nombreUnidad: "banano" }),
    p("p-arroz", "Arroz", "granos", "alacena", "g", 360, 6.7, { nota: "Crudo: 60 g dan unos 180 g cocido", minimo: 250 }),
    p("p-pasta", "Pasta", "granos", "alacena", "g", 371, 13, { nota: "Cruda: 70 g dan unos 160 g cocida" }),
    p("p-papa", "Papa", "frutas-verduras", "alacena", "g", 77, 2, { nota: "Cruda, pelada" }),
    // Proteínas y lácteos
    p("p-carne-molida", "Carne molida de res", "carnes", "nevera", "g", 176, 20, { nota: "Magra, cruda" }),
    p("p-queso", "Queso campesino", "lacteos", "nevera", "g", 270, 18),
    p("p-leche", "Leche", "lacteos", "nevera", "ml", 61, 3.2),
    p("p-frijol", "Fríjol rojo cocido", "despensa", "alacena", "g", 127, 8.7, { nota: "De lata o precocido, escurrido" }),
    p("p-lenteja", "Lenteja", "granos", "alacena", "g", 352, 24.6, { nota: "Cruda" }),
    // Panadería
    p("p-arepa", "Arepa de maíz", "panaderia", "nevera", "u", 200, 4.4, { gU: 80, nombreUnidad: "arepa" }),
    p("p-tortilla", "Tortilla de trigo", "panaderia", "alacena", "u", 300, 8, { gU: 40, nombreUnidad: "tortilla" }),
    // Frutas y verduras
    p("p-tomate", "Tomate", "frutas-verduras", "nevera", "g", 18, 0.9),
    p("p-cebolla", "Cebolla cabezona", "frutas-verduras", "alacena", "g", 40, 1.1),
    p("p-cebolla-larga", "Cebolla larga", "frutas-verduras", "nevera", "g", 32, 1.8),
    p("p-ajo", "Ajo", "frutas-verduras", "alacena", "g", 149, 6.4),
    p("p-zanahoria", "Zanahoria", "frutas-verduras", "nevera", "g", 41, 0.9),
    p("p-pimenton", "Pimentón", "frutas-verduras", "nevera", "g", 31, 1),
    p("p-lechuga", "Lechuga", "frutas-verduras", "nevera", "g", 15, 1.4),
    p("p-espinaca", "Espinaca", "frutas-verduras", "nevera", "g", 23, 2.9),
    p("p-brocoli", "Brócoli", "frutas-verduras", "nevera", "g", 34, 2.8),
    p("p-champinon", "Champiñones", "frutas-verduras", "nevera", "g", 22, 3.1),
    p("p-pepino", "Pepino", "frutas-verduras", "nevera", "g", 15, 0.7),
    p("p-limon", "Limón", "frutas-verduras", "nevera", "u", 29, 1.1, { gU: 40, nombreUnidad: "limón" }),
    p("p-cilantro", "Cilantro", "frutas-verduras", "nevera", "g", 23, 2.1),
    p("p-fresa", "Fresas", "frutas-verduras", "nevera", "g", 32, 0.7),
    p("p-platano", "Plátano maduro", "frutas-verduras", "alacena", "u", 122, 1.3, { gU: 180, nombreUnidad: "plátano" }),
    p("p-maiz", "Maíz tierno", "despensa", "alacena", "g", 86, 3.3, { nota: "De lata, escurrido" }),
    p("p-arveja", "Arveja", "congelados", "congelador", "g", 81, 5.4),
    // Básicos: se cuentan como «en casa» y no cambian qué puedes cocinar (sí suman calorías)
    p("p-aceite", "Aceite", "despensa", "alacena", "ml", 884, 0, { basico: true }),
    p("p-sal", "Sal", "despensa", "alacena", "g", 0, 0, { basico: true }),
    p("p-pimienta", "Pimienta", "despensa", "alacena", "g", 0, 0, { basico: true }),
    p("p-comino", "Comino", "despensa", "alacena", "g", 0, 0, { basico: true }),
    p("p-curry", "Curry", "despensa", "alacena", "g", 0, 0, { basico: true }),
    p("p-canela", "Canela", "despensa", "alacena", "g", 0, 0, { basico: true }),
    p("p-soya", "Salsa de soya", "despensa", "alacena", "ml", 53, 8, { basico: true }),
    p("p-miel", "Miel", "despensa", "alacena", "g", 304, 0.3, { basico: true }),
  ];
}

// r(id, nombre, momentos, minutos, porciones, ingredientes, pasos, extra)
// ingrediente: [productoId, cantidad] o [productoId, cantidad, "opcional"]
const r = (id, nombre, momentos, minutos, porciones, ingredientes, pasos, extra = {}) => ({
  id, nombre, momentos, minutos, porciones, base: true,
  ingredientes: ingredientes.map(([productoId, cantidad, op]) => ({ productoId, cantidad, ...(op ? { opcional: true } : {}) })),
  pasos, ...extra,
});
const PLATO = ["almuerzo", "cena"];

export function recetasBase() {
  return [
    // ---------- desayunos ----------
    r("r-pericos", "Huevos pericos con pan integral", ["desayuno"], 10, 1,
      [["p-huevo", 3], ["p-tomate", 60], ["p-cebolla-larga", 20], ["p-pan-integral", 2], ["p-aceite", 5], ["p-sal", 1]],
      ["Sofríe el tomate y la cebolla larga picados en el aceite, 3 minutos.", "Agrega los huevos batidos con sal y revuelve hasta que cuajen.", "Sirve con las tajadas de pan tostadas."]),
    r("r-omelette", "Omelette de espinaca y queso", ["desayuno", "cena"], 10, 1,
      [["p-huevo", 3], ["p-espinaca", 40], ["p-queso", 30], ["p-pan-integral", 1], ["p-aceite", 5], ["p-sal", 1]],
      ["Saltea la espinaca 1 minuto en el aceite.", "Vierte los huevos batidos con sal, deja cuajar a fuego bajo.", "Pon el queso en una mitad, dobla y sirve con el pan."]),
    r("r-arepa-huevo", "Arepa con huevo y queso", ["desayuno"], 10, 1,
      [["p-arepa", 1], ["p-huevo", 2], ["p-queso", 30], ["p-aceite", 3], ["p-sal", 1]],
      ["Asa la arepa en la sartén o la tostadora.", "Haz los huevos fritos o revueltos con el aceite.", "Sirve la arepa con el queso encima y los huevos."]),
    r("r-avena-banano", "Avena cocida con banano y maní", ["desayuno"], 10, 1,
      [["p-avena", 50], ["p-leche", 250], ["p-banano", 1], ["p-mani", 15], ["p-canela", 1]],
      ["Cocina la avena en la leche con canela, 5 minutos revolviendo.", "Sirve con el banano en rodajas y el maní picado."]),
    r("r-bowl-yogur", "Bowl de yogur griego con avena y fresas", ["desayuno", "merienda"], 5, 1,
      [["p-yogur", 200], ["p-avena", 30], ["p-fresa", 80], ["p-miel", 10, "opcional"]],
      ["Pon el yogur en un bowl.", "Agrega la avena, las fresas picadas y, si quieres, la miel."]),
    r("r-tostadas-aguacate", "Tostadas de aguacate con huevo", ["desayuno"], 10, 1,
      [["p-pan-integral", 2], ["p-aguacate", 0.4], ["p-huevo", 2], ["p-limon", 0.5, "opcional"], ["p-sal", 1], ["p-pimienta", 0.5]],
      ["Tuesta el pan y cocina los huevos (fritos, pochados o duros).", "Machaca el aguacate con sal, pimienta y unas gotas de limón.", "Unta el pan y pon los huevos encima."]),
    r("r-calentado", "Calentado con huevo", ["desayuno"], 15, 1,
      [["p-frijol", 100], ["p-arroz", 40], ["p-huevo", 2], ["p-cebolla-larga", 20], ["p-tomate", 40], ["p-aceite", 5], ["p-sal", 1]],
      ["Si no tienes arroz cocido, cocínalo antes (o usa el de ayer: 40 g crudos son unos 120 g cocidos).", "Sofríe tomate y cebolla, agrega fríjol y arroz y calienta revolviendo.", "Sirve con los huevos fritos encima."]),
    r("r-pancakes-avena", "Pancakes de avena y banano", ["desayuno", "merienda"], 15, 1,
      [["p-avena", 50], ["p-banano", 1], ["p-huevo", 2], ["p-canela", 1], ["p-aceite", 3]],
      ["Licúa la avena, el banano, los huevos y la canela.", "Cocina cucharadas de la mezcla en una sartén con un poco de aceite, 2 minutos por lado.", "Sirve con fruta o yogur si tienes."]),

    // ---------- almuerzos y cenas ----------
    r("r-arroz-pollo", "Arroz con pollo", PLATO, 35, 1,
      [["p-pollo", 160], ["p-arroz", 60], ["p-zanahoria", 40], ["p-arveja", 40], ["p-pimenton", 30], ["p-cebolla", 30], ["p-ajo", 5], ["p-aceite", 5], ["p-comino", 1], ["p-sal", 1]],
      ["Corta el pollo en cubos y dóralo con sal y comino en el aceite.", "Agrega cebolla, ajo, pimentón y zanahoria picados; sofríe 3 minutos.", "Echa el arroz, la arveja y el doble de agua que de arroz. Tapa a fuego bajo 18 minutos."]),
    r("r-pollo-papa", "Pechuga a la plancha con papa y ensalada", PLATO, 30, 1,
      [["p-pollo", 160], ["p-papa", 200], ["p-lechuga", 50], ["p-tomate", 60], ["p-limon", 0.5, "opcional"], ["p-aceite", 5], ["p-sal", 1], ["p-pimienta", 0.5]],
      ["Cocina la papa en agua con sal, 20 minutos.", "Mientras tanto, haz la pechuga a la plancha con sal y pimienta, 5 minutos por lado.", "Sirve con lechuga y tomate, aceite y limón."]),
    r("r-carne-asada", "Carne asada con arroz y aguacate", PLATO, 30, 1,
      [["p-carne", 160], ["p-arroz", 60], ["p-aguacate", 0.4], ["p-limon", 0.5, "opcional"], ["p-aceite", 3], ["p-sal", 1]],
      ["Cocina el arroz (60 g con 120 ml de agua, 18 minutos tapado).", "Asa la carne con sal en una sartén muy caliente, 3–4 minutos por lado.", "Sirve con el aguacate y limón."]),
    r("r-bistec-caballo", "Bistec a caballo", PLATO, 25, 1,
      [["p-carne", 150], ["p-huevo", 1], ["p-tomate", 80], ["p-cebolla", 50], ["p-arroz", 50], ["p-aceite", 5], ["p-comino", 1], ["p-sal", 1]],
      ["Asa la carne con sal y comino y apártala.", "En la misma sartén sofríe tomate y cebolla en tiras con un poco de agua, 5 minutos; vuelve a meter la carne.", "Sirve con arroz y un huevo frito encima."]),
    r("r-carne-desmechada", "Carne desmechada", PLATO, 90, 3,
      [["p-carne", 480], ["p-tomate", 300], ["p-cebolla", 150], ["p-pimenton", 100], ["p-ajo", 10], ["p-comino", 2], ["p-aceite", 10], ["p-arroz", 180], ["p-sal", 3]],
      ["Cocina la carne en agua con sal y ajo hasta que se deshaga, unos 60 minutos (20 en olla a presión).", "Desmecha la carne con dos tenedores.", "Haz un hogao con tomate, cebolla, pimentón y comino; mezcla la carne y deja 10 minutos.", "Sirve cada porción con 60 g de arroz (crudo) cocido. Guarda el resto en la nevera hasta 3 días."],
      { lote: true }),
    r("r-arroz-atun", "Arroz salteado con atún y verduras", PLATO, 20, 1,
      [["p-atun", 1], ["p-arroz", 60], ["p-zanahoria", 40], ["p-arveja", 40], ["p-huevo", 1], ["p-cebolla-larga", 20], ["p-soya", 10], ["p-aceite", 5]],
      ["Usa arroz cocido (mejor si es del día anterior).", "Saltea zanahoria, arveja y cebolla en el aceite, 3 minutos; agrega el huevo y revuelve.", "Echa el arroz, el atún escurrido y la soya; saltea 2 minutos más."]),
    r("r-pasta-atun", "Pasta con atún y salsa de tomate", PLATO, 20, 1,
      [["p-pasta", 70], ["p-atun", 1], ["p-tomate", 150], ["p-cebolla", 40], ["p-ajo", 5], ["p-aceite", 5], ["p-sal", 1]],
      ["Cocina la pasta en agua con sal según el paquete.", "Sofríe cebolla y ajo, agrega el tomate picado y cocina 8 minutos.", "Agrega el atún, mezcla con la pasta y sirve."]),
    r("r-pasta-pollo", "Pasta con pollo y champiñones", PLATO, 25, 1,
      [["p-pasta", 70], ["p-pollo", 140], ["p-champinon", 100], ["p-leche", 80], ["p-cebolla", 30], ["p-ajo", 5], ["p-queso", 20], ["p-aceite", 5], ["p-sal", 1]],
      ["Cocina la pasta.", "Dora el pollo en cubos con sal; agrega cebolla, ajo y champiñones y cocina 5 minutos.", "Echa la leche y el queso, deja espesar 2 minutos y mezcla con la pasta."]),
    r("r-bolonesa", "Pasta a la boloñesa", PLATO, 30, 1,
      [["p-pasta", 70], ["p-carne-molida", 150], ["p-tomate", 150], ["p-cebolla", 40], ["p-zanahoria", 30], ["p-ajo", 5], ["p-aceite", 3], ["p-sal", 1]],
      ["Dora la carne molida con sal.", "Agrega cebolla, ajo y zanahoria picados finos; luego el tomate. Cocina tapado 15 minutos.", "Sirve sobre la pasta cocida."]),
    r("r-lentejas", "Lentejas con arroz", PLATO, 45, 3,
      [["p-lenteja", 250], ["p-papa", 200], ["p-zanahoria", 100], ["p-tomate", 150], ["p-cebolla", 80], ["p-ajo", 10], ["p-comino", 2], ["p-aceite", 10], ["p-arroz", 180], ["p-sal", 3]],
      ["Haz un hogao con cebolla, tomate, ajo y comino.", "Agrega las lentejas lavadas, la papa y la zanahoria en cubos y agua que las cubra por 3 dedos. Cocina 30 minutos.", "Sirve cada porción con 60 g de arroz (crudo) cocido. Las otras dos duran 3 días en la nevera."],
      { lote: true }),
    r("r-frijoles-carne", "Fríjoles con carne molida y arroz", PLATO, 25, 1,
      [["p-frijol", 200], ["p-carne-molida", 100], ["p-arroz", 50], ["p-cebolla", 30], ["p-tomate", 50], ["p-aceite", 3], ["p-comino", 1], ["p-sal", 1]],
      ["Dora la carne con sal y comino; agrega cebolla y tomate picados.", "Echa los fríjoles con un poco de agua y cocina 10 minutos.", "Sirve con el arroz cocido."]),
    r("r-pollo-curry", "Pollo al curry con arroz", PLATO, 30, 1,
      [["p-pollo", 160], ["p-leche", 100], ["p-cebolla", 50], ["p-curry", 3], ["p-ajo", 5], ["p-arroz", 60], ["p-aceite", 5], ["p-sal", 1]],
      ["Dora el pollo en cubos; agrega cebolla, ajo y el curry, 2 minutos.", "Echa la leche y cocina a fuego bajo 10 minutos.", "Sirve con el arroz cocido."]),
    r("r-pollo-guisado", "Pollo guisado con papa", PLATO, 40, 1,
      [["p-pollo", 160], ["p-papa", 200], ["p-tomate", 100], ["p-cebolla", 50], ["p-pimenton", 30], ["p-ajo", 5], ["p-comino", 1], ["p-aceite", 5], ["p-sal", 1]],
      ["Dora el pollo con sal y comino.", "Agrega tomate, cebolla, pimentón y ajo picados; sofríe 5 minutos.", "Echa la papa en trozos y un vaso de agua. Tapa y cocina 25 minutos."]),
    r("r-sudado-carne", "Sudado de carne con papa", PLATO, 50, 1,
      [["p-carne", 150], ["p-papa", 200], ["p-tomate", 100], ["p-cebolla", 50], ["p-ajo", 5], ["p-comino", 1], ["p-aceite", 5], ["p-sal", 1]],
      ["Corta la carne en cubos y dórala con sal y comino.", "Agrega tomate, cebolla y ajo y deja soltar el jugo.", "Echa la papa y agua hasta cubrir; cocina tapado 35 minutos."]),
    r("r-ensalada-pollo", "Ensalada de pollo, aguacate y maíz", PLATO, 20, 1,
      [["p-pollo", 150], ["p-lechuga", 80], ["p-tomate", 80], ["p-maiz", 50], ["p-aguacate", 0.3], ["p-pepino", 60], ["p-limon", 0.5, "opcional"], ["p-aceite", 5], ["p-sal", 1]],
      ["Haz el pollo a la plancha con sal y córtalo en tiras.", "Mezcla lechuga, tomate, pepino, maíz y aguacate.", "Pon el pollo encima y aliña con aceite, limón y sal."]),
    r("r-ensalada-atun", "Ensalada de atún con papa y huevo", PLATO, 25, 1,
      [["p-atun", 1], ["p-papa", 150], ["p-huevo", 1], ["p-tomate", 80], ["p-cebolla", 20], ["p-limon", 0.5, "opcional"], ["p-aceite", 5], ["p-sal", 1]],
      ["Cocina la papa en cubos y el huevo (10 minutos para duro).", "Mezcla la papa, el huevo picado, el tomate, la cebolla y el atún escurrido.", "Aliña con aceite, limón y sal."]),
    r("r-wrap-pollo", "Wrap de pollo", PLATO, 15, 1,
      [["p-tortilla", 2], ["p-pollo", 140], ["p-lechuga", 40], ["p-tomate", 50], ["p-yogur", 50], ["p-aguacate", 0.25], ["p-sal", 1]],
      ["Haz el pollo a la plancha con sal y córtalo en tiras.", "Mezcla el yogur con sal y un poco de limón si tienes: es la salsa.", "Calienta las tortillas y rellénalas con todo."]),
    r("r-hamburguesa", "Hamburguesa casera con pan integral", PLATO, 20, 1,
      [["p-carne-molida", 150], ["p-pan-integral", 2], ["p-tomate", 40], ["p-lechuga", 20], ["p-cebolla", 20], ["p-queso", 20], ["p-sal", 1], ["p-pimienta", 0.5]],
      ["Forma una carne con sal y pimienta y ásala 4 minutos por lado; pon el queso encima al final.", "Tuesta el pan.", "Arma con lechuga, tomate y cebolla."]),
    r("r-salteado-pollo", "Salteado de pollo con brócoli y arroz", PLATO, 25, 1,
      [["p-pollo", 160], ["p-brocoli", 120], ["p-zanahoria", 50], ["p-pimenton", 40], ["p-soya", 15], ["p-ajo", 5], ["p-aceite", 5], ["p-arroz", 60]],
      ["Cocina el arroz.", "Saltea el pollo en tiras a fuego alto; aparta.", "Saltea brócoli, zanahoria, pimentón y ajo 4 minutos; vuelve el pollo con la soya y sirve sobre el arroz."]),
    r("r-tortilla-papa", "Tortilla de papa", PLATO, 30, 2,
      [["p-huevo", 6], ["p-papa", 300], ["p-cebolla", 60], ["p-queso", 60], ["p-aceite", 15], ["p-sal", 2]],
      ["Corta la papa y la cebolla en láminas finas y cocínalas a fuego bajo en el aceite hasta que estén blandas, 15 minutos.", "Mézclalas con los huevos batidos, sal y el queso en cubos.", "Cuaja en la sartén 4 minutos por lado (voltéala con un plato)."]),
    r("r-sopa-pollo", "Sopa de pollo con verduras", PLATO, 40, 1,
      [["p-pollo", 150], ["p-papa", 150], ["p-zanahoria", 60], ["p-maiz", 50], ["p-cebolla-larga", 20], ["p-cilantro", 5], ["p-ajo", 5], ["p-sal", 1]],
      ["Hierve el pollo con cebolla larga, ajo y sal en 700 ml de agua, 15 minutos; sácalo y desmenúzalo.", "Echa la papa, la zanahoria y el maíz al caldo y cocina 15 minutos.", "Vuelve el pollo y sirve con cilantro."]),
    r("r-arroz-huevo-maduro", "Arroz con huevo y maduro con queso", PLATO, 20, 1,
      [["p-arroz", 50], ["p-huevo", 3], ["p-platano", 0.5], ["p-queso", 30], ["p-aceite", 5], ["p-sal", 1]],
      ["Cocina el arroz.", "Asa el maduro en tajadas con un poco del aceite y ponle el queso encima para que se derrita.", "Fríe los huevos y sirve todo junto."]),
    r("r-quesadillas", "Quesadillas de pollo y queso", PLATO, 15, 1,
      [["p-tortilla", 2], ["p-pollo", 100], ["p-queso", 40], ["p-pimenton", 30], ["p-cebolla", 20], ["p-sal", 1]],
      ["Saltea el pollo en tiras con pimentón, cebolla y sal.", "Rellena las tortillas con el pollo y el queso, dóblalas.", "Dóralas en la sartén 2 minutos por lado."]),

    r("r-pollo-horno", "Pollo al horno con verduras", PLATO, 45, 2,
      [["p-pollo", 320], ["p-papa", 300], ["p-zanahoria", 120], ["p-pimenton", 80], ["p-cebolla", 80], ["p-ajo", 10], ["p-aceite", 15], ["p-comino", 2], ["p-sal", 2]],
      ["Corta todo en trozos parecidos y mézclalo con aceite, ajo, comino y sal.", "Hornea a 200 °C unos 35 minutos (o en freidora de aire, 20), moviendo a la mitad.", "Guarda la segunda porción en la nevera para mañana."]),
    r("r-atun-arepa", "Arepa rellena de atún y aguacate", PLATO, 10, 1,
      [["p-arepa", 2], ["p-atun", 1], ["p-aguacate", 0.3], ["p-tomate", 50], ["p-cebolla", 15], ["p-limon", 0.5, "opcional"], ["p-sal", 1]],
      ["Asa las arepas y ábrelas por un lado.", "Mezcla el atún con tomate, cebolla, limón y sal.", "Rellena con el atún y el aguacate."]),

    // ---------- meriendas ----------
    r("r-yogur-mani", "Yogur griego con maní", ["merienda"], 2, 1,
      [["p-yogur", 150], ["p-mani", 20]],
      ["Sirve el yogur con el maní encima."]),
    r("r-yogur-avena", "Yogur griego con avena", ["merienda"], 2, 1,
      [["p-yogur", 200], ["p-avena", 20]],
      ["Mezcla el yogur con la avena."]),
    r("r-batido-banano", "Batido de banano, avena y maní", ["merienda", "desayuno"], 5, 1,
      [["p-leche", 300], ["p-banano", 1], ["p-avena", 30], ["p-mani", 10]],
      ["Licúa todo con hielo si quieres."]),
    r("r-huevos-duros", "Huevos duros con pan", ["merienda"], 12, 1,
      [["p-huevo", 2], ["p-pan-integral", 1], ["p-sal", 0.5]],
      ["Cocina los huevos 10 minutos desde que hierve el agua y pásalos a agua fría.", "Sírvelos con el pan y sal."]),
    r("r-sandwich-atun", "Sándwich de atún", ["merienda"], 5, 1,
      [["p-pan-integral", 2], ["p-atun", 0.5], ["p-yogur", 30], ["p-tomate", 30], ["p-lechuga", 15], ["p-sal", 0.5]],
      ["Mezcla el atún escurrido con el yogur y sal.", "Arma el sándwich con lechuga y tomate."]),
    r("r-fresas-yogur", "Fresas con yogur", ["merienda"], 3, 1,
      [["p-fresa", 150], ["p-yogur", 150]],
      ["Pica las fresas y sírvelas con el yogur."]),
    r("r-arepa-queso", "Arepa con queso", ["merienda", "desayuno"], 8, 1,
      [["p-arepa", 1], ["p-queso", 40]],
      ["Asa la arepa y sírvela con el queso."]),
  ];
}

// Cuántos días suele durar algo después de comprarlo, para proponer la fecha de «usar antes de».
// Si el producto trae `dura` se usa ese; si no, el de su lugar y sección. Lo cambias al guardarlo.
const DURA_PRODUCTO = {
  "p-huevo": 21, "p-yogur": 14, "p-leche": 7, "p-queso": 10, "p-banano": 5, "p-aguacate": 4, "p-pan-integral": 7,
  "p-arepa": 7, "p-tortilla": 20, "p-papa": 21, "p-cebolla": 30, "p-ajo": 60, "p-lechuga": 5, "p-espinaca": 4,
  "p-cilantro": 5, "p-fresa": 4, "p-champinon": 5, "p-tomate": 7, "p-limon": 14, "p-zanahoria": 14, "p-platano": 5,
};
const DURA_LUGAR_SECCION = { congelador: 90, carnes: 3, "frutas-verduras": 7, lacteos: 10, panaderia: 7, granos: 365, despensa: 365, aseo: null, otros: null, congelados: 90 };

export function duraDias(producto, lugar = producto?.lugar) {
  if (!producto) return null;
  if (lugar === "congelador") return producto.duraCongelado ?? 90;
  if (producto.dura != null) return producto.dura;
  if (DURA_PRODUCTO[producto.id] != null) return DURA_PRODUCTO[producto.id];
  return DURA_LUGAR_SECCION[producto.seccion] ?? null;
}
