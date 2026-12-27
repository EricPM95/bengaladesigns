# Informe V130a · Idiomas (base y Perfil), títulos de las hojas y textos de los avisos

Hecho en una copia aparte (`.claude/worktrees/v130a`) para no pisar al otro Code. No se ha tocado `reservas/*`, `VentanaDelLibro.tsx` ni `DestinationDetailModal.tsx`. No se ha abierto ningún `.env`, no se ha usado `PERMITIR_SUPABASE_REAL` y ninguna prueba ha tocado producción.

## Punto por punto

### 0. Lo que quiere Eric
- ✅ HECHO (la base) · La app sale en español.
- ✅ HECHO · Textos con nombre, un archivo por idioma y herramienta de «nuevos o cambiados».
- ✅ HECHO · No se traduce nada ni hay selector de idioma. ❓ Lo que sí cambia a la vista es lo que pedían los puntos 5 y 6.

### 1. La base de los idiomas
- ✅ HECHO · Algo propio y ligero (`shared/textos`), explicado en `DECISIONES_V130a.md`.
- ✅ HECHO · Español original, nombre por zona, huecos y plurales («1 noche» / «4 noches»).
- ✅ HECHO en el Perfil · Fechas y números con `Intl`. Las demás zonas siguen como estaban hasta que se pasen.
- ✅ HECHO · Idioma del móvil si lo tenemos; si no, español.
- ✅ HECHO (solo propuesta) · Contenido de destinos, abajo.

### 2. El comparador
- ✅ HECHO · `node scripts/idiomas/comparar.mjs` dice lo que FALTA, lo que HA CAMBIADO y lo que SOBRA. Guarda el español de cuando se tradujo.
- ✅ HECHO · `comparar.mjs en --pendiente x.json` saca lo pendiente; `--meter x.json` lo vuelve a meter.
- ✅ HECHO · Probado con un idioma de mentira (no está en el repositorio):

```
[xx] 3 textos pendientes en pend.json.
[xx] metidos 3 textos.
[xx] 3 textos · faltan 0 · han cambiado 0 · sobran 0
--- tras cambiar uno y añadir otro
[xx] 4 textos · faltan 1 · han cambiado 1 · sobran 0
  FALTA      demo.nuevo: "Mis viajes"
  HA CAMBIADO demo.adios: antes "Adiós" · ahora "Hasta luego"
```

### 3. Que no se escape ningún texto
- ✅ HECHO · `scripts/destino/pruebaV130a.mjs` falla si queda una frase suelta en una zona pasada (hoy: Perfil) o si se pide un texto que no existe.
- ✅ HECHO · Zonas y textos que quedan escritos en el código (aproximado):

| Zona | Textos |
|---|---|
| Perfil (pasada) | 0 (en `es.js`: 356) |
| Crear el viaje | 580 |
| Cuenta y compartir | 205 |
| HOY | 1.220 |
| Días y ruta | 600 |
| Explorar y fichas | 165 |
| Logros y resúmenes | 1.740 |
| Pase y libro | 325 |
| Presupuesto | 165 |
| Piezas comunes y avisos | 500 |
| Panel interno (no hace falta traducirlo) | 850 |
| Lo demás de la ruta | 340 |
| Reservas (la última) | 1.480 |

Son trozos de texto que ve el detector; alguna frase partida cuenta dos veces.

### 4. Primera zona: el Perfil
- ✅ HECHO · Cabecera, Mis viajes, página de un viaje, pasaporte y Ajustes están en `es.js`.
- ✅ HECHO · Comparado en el navegador de prueba, antes y después: Perfil, pasaporte y Ajustes dan el mismo texto (solo cambia la hora) y la captura del Perfil es idéntica. 👀 La página de un viaje, el álbum y las hojas de Ajustes no se han comparado en pantalla.

### 5. Los títulos de las hojas
- ✅ HECHO · Instrument Serif, 28 px en todas. El texto gris de debajo, igual (14,5 px).
- ✅ HECHO · En un solo sitio (`src/index.css`). Visto en pantalla: «Elige tu título» y «¿En qué país vives?», 28 px. 👀 El resto, sin ver.
- ✅ HECHO · Hojas que NO usan la pieza común, o quedan fuera:
  - `reservas/UtilParaElViaje.tsx` («ya lo tengo», 26 px): era del otro Code.
  - Ventanas centradas (no suben desde abajo): la del libro, la del regalo, la de ubicación y la de temporada.
  - Pantallas enteras (se quedan como estaban): Ajustes y sus subpantallas, «Tu nombre y apellidos», «¿Quién eres?», la invitación y la respuesta abierta.
  - ❓ DUDA: el texto de debajo solo se iguala cuando va justo debajo del título. Si ves alguno distinto, dime cuál.

### 6. Los textos de los avisos
- ✅ HECHO · «ERIC te ha añadido al vuelo de ida a Roma», «te ha quitado del vuelo de vuelta a Roma», «ha cambiado el precio del hotel …», «a la entrada del Coliseo», «al coche», «a la excursión a Pompeya», «al seguro de viaje». **«De ida / de vuelta», el nombre del hotel y el de la excursión necesitan la migración 0115**; sin ella sale «al vuelo a Roma», «al alojamiento», «a la excursión».
- ✅ HECHO · Campana, franja de arriba y push usan el mismo texto, ya en `es.js`.
- ❓ DUDA · `reservas/VuelosDelGrupo.tsx` tiene un mensaje aparte («te ha añadido a su vuelo VY400») que no he tocado. ¿Lo cambia quien lleva reservas?

### 7. Pruebas
- ✅ HECHO · Comparador y frases sueltas: `pruebaV130a`.
- ✅ HECHO · Perfil igual (ver punto 4).
- ✅ HECHO · Avisos con dos cuentas, en una base local con todas las migraciones: `pruebaV123c` (Roma y Lanzarote, «nuestra ruta» y «la hago yo»).

## Propuesta: traducir el contenido de los destinos
- El español sigue siendo el original en `data/destinos/<id>/`.
- Cada idioma en `data/destinos/<id>/idiomas/<código>.json`, con clave «sitio.campo» y el español de cuando se tradujo. El mismo comparador sirve.
- La app baja solo el idioma que usa y, si falta un texto, enseña el español.
- Los nombres propios no se traducen salvo que tengan nombre asentado («Coliseo» / «Colosseum»).

## SQL que hay que pegar en Supabase (no aplicado)
{{SQL}}

## Pruebas pasadas
{{PRUEBAS}}
