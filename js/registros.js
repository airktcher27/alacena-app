// Documento ↔ registros para el módulo común de sincronización (cada cosa es un registro aparte:
// si cambias cosas distintas en el PC y en el celular, se conservan las dos).
// "avisos" y "revisor" los escribe el revisor de GitHub Actions: la app los conserva tal cual.
export const COLECCIONES = ["productos", "existencias", "recetas", "recetasEstado", "lista", "plan", "cocinado", "mercados", "avisos", "revisor"];

export function aRegistros(d) {
  const regs = [{ col: "ajustes", id: "general", ...d.ajustes }];
  for (const col of COLECCIONES) for (const x of d[col] || []) regs.push({ col, ...x });
  return regs;
}

export function desdeRegistros(regs) {
  const d = { esquema: 1, ajustes: {} };
  for (const col of COLECCIONES) d[col] = [];
  for (const r of regs) {
    const { col, updatedAt, dev, deleted, trash, ...resto } = r;
    if (deleted) continue;
    if (col === "ajustes") {
      const { id, ...campos } = resto;
      d.ajustes = campos;
    } else if (d[col]) d[col].push(resto);
  }
  return d;
}
