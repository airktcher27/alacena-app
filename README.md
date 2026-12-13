# Alacena

Qué cocinar con lo que hay en tu nevera, tu despensa con fechas de «usar antes de» y una lista de mercado que puedes compartir.
Es parte de las apps de Mateo: usa las calorías de **Gym**, anota en Gym lo que cocinas y manda el gasto del mercado a **Finanzas**.

## Qué hace

- **Cocinar**: unas 40 recetas colombianas y de gimnasio, ordenadas por lo que puedes cocinar ya, lo que tiene una sola cosa faltante y lo que usa lo que vence pronto. Cada receta muestra calorías y proteína por porción y si cabe en lo que te queda del día según tus metas de Gym.
- **Lo cociné**: saca los ingredientes de la despensa (primero lo que vence antes), guarda las porciones que sobran en la nevera para 3 días y anota la comida en Gym.
- **Despensa**: nevera, congelador y alacena, en gramos, mililitros o unidades. Cada cosa lleva una fecha sugerida que puedes cambiar. Código de barras con la cámara (Chrome en Android) o escribiendo el número, con los datos de Open Food Facts; un producto nuevo se puede agregar también a Gym.
- **Lista de compras**: lo que está bajo su mínimo, lo que falta para una receta y lo que pide el plan de la semana. Se manda como texto (WhatsApp o copiar) o se comparte con un enlace: quien lo abra ve y edita la lista desde su celular, sin cuenta.
- **Modo mercado**: marcas lo que echas al carrito, anotas precios y al terminar todo pasa a la despensa y el total va a Finanzas en la categoría Mercado.
- **Semana**: planeas comidas por día y pasas a la lista lo que falta.
- **Aviso diario por ntfy** de lo que vence (lo manda un revisor en GitHub Actions a las 7:30 a. m.).
- Los 6 estilos (Sereno, Daylight, Panel, Gatitos, Tinta y Sobrio con sus 12 tonos) en claro, oscuro y Negro, y el ajuste de Movimiento (Según el sistema, Completo, Suave, Apagado), compartidos con las demás apps. Los archivos de `css/temas.css`, `css/movimiento.css`, `css/fuentes-sobrio.css`, `js/apariencia.js`, `js/movimiento.js` y `fuentes/` vienen del repo diseno-apps: no se editan aquí.

## Publicarla

1. Haz público este repo (Settings → General → Danger zone → Change visibility) y activa GitHub Pages desde la rama `main`, carpeta `/` (Settings → Pages). Queda en `https://airktcher27.github.io/alacena-app/`.
2. Deja **privado** `alacena-datos`: ahí van tus datos cifrados.
3. Crea un token *fine-grained* con permiso **Contents: Read and write** solo sobre `alacena-datos` (o agrega ese repo a un token que ya uses) y conéctalo en Ajustes → Sincronización. La contraseña de cifrado que crees ahí es la misma en el PC y en el celular.
4. Abre Gym y Finanzas una vez en cada dispositivo (mismo navegador) para que Alacena pueda leer y escribir en ellas.

## Aviso diario de vencimientos

1. En Alacena → Ajustes → Aviso de lo que vence, escribe o genera un tema de ntfy (puede ser el mismo de Viaje o Vigía) y suscríbete a él en la app de ntfy.
2. En este repo, Settings → Secrets and variables → Actions, crea:
   - `ALACENA_TOKEN`: un token con Contents: Read and write sobre `alacena-datos`.
   - `ALACENA_CLAVE`: tu contraseña de cifrado de Alacena.
3. En Actions → Avisos de Alacena → Run workflow puedes probarlo sin esperar al día siguiente.

El revisor manda un solo aviso al día y solo si algo vence en los próximos días (configurable de 0 a 3). Si hay algo vencido o que vence hoy, el aviso llega con prioridad alta.

## Lista compartida: cómo funciona

El enlace lleva un tema de ntfy al azar y una clave. Cada cambio manda la lista completa, comprimida y cifrada con AES-GCM: ntfy solo ve texto ilegible. ntfy.sh guarda los mensajes unas 12 horas; cada dispositivo vuelve a mandar la lista si pasaron más de 6 horas desde la última vez. Si creas un enlace nuevo, el viejo deja de recibir cambios.

## Desarrollo

Sin compilación: HTML y módulos ES. Las pruebas corren con Node 22:

```
node --test pruebas/*.test.mjs
```

`?hoy=2026-12-20` en la URL simula otra fecha.
