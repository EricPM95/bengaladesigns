# Informe V124b · Papeles por persona y las dudas de reservas

Marcas: ✅ hecho y comprobado en pantalla o con prueba · 👀 hecho sin ver en pantalla · ❌ no hecho · ❓ duda.
Sin migración nueva. Las pantallas probadas lo están en Roma y Lanzarote, con «nuestra ruta» y «la hago yo».

## 1. Un papel para todos o uno para cada uno (entradas, excursiones, billetes de tren…)

- **Se lee el archivo entero (todas sus páginas).** 👀 HECHO SIN VER EN PANTALLA. Entradas y excursiones (`billeteLeer.ts`, hasta 20 páginas), «Las entradas de cada uno», tarjetas y billetes. La prueba sube una imagen con varios QR, no un PDF de varias páginas.
- **Tantos QR como personas: cada uno a su persona, sin preguntar.** ✅ HECHO en la hoja de la entrada y en «Los billetes» (tren): 4 de 4. Por el nombre si lo lleva; si no, en orden (yo primero). El reparto por nombre está probado en las cuentas, no en pantalla.
- **Más de uno pero menos que personas: se reparten y el resto «Aún sin entrada».** ✅ HECHO en la hoja de la entrada (3 QR para 4). 👀 En excursiones, «Las entradas de cada uno» y tarjetas.
- **Un solo QR y varias personas: «¿Es la misma para todos?».** ✅ HECHO en la entrada y en el billete de tren, con [Sí, para todos] y [No, solo para mí]. Se pregunta al subirlo. 👀 En excursiones y «Las entradas de cada uno».
- **Con una sola persona, nunca se pregunta.** 👀 HECHO SIN VER EN PANTALLA (condición en el código: solo con 2 o más).
- **La papelera quita solo lo de esa persona; subir el propio sustituye solo para él.** ✅ HECHO (`useDocumentosDeLaEntrada.ts`): quitar el de ALI lo dejan los demás; PEPE sube el suyo y solo cambia el suyo. Comprobado sobre lo que se guarda, con los 4 recuadros y sus papeleras en pantalla.

## 2. Respuestas de Eric a las dudas de la V123d y la V123e

- **El coche (y el hotel) de quien «recomienda», como reserva suya.** ✅ HECHO el coche: lo pone, lo cambia y lo quita, no toca el viaje y su precio cuenta solo para él (`CocheMio.tsx`, `lib/cocheMio.ts`). 👀 El precio en la pantalla del presupuesto (probada la cuenta, no la pantalla). 👀 El hotel: ya se guardaba como suyo (V120d); arreglado que se escondía si el viaje no tenía ningún hotel. Sin SQL nuevo (vale la 0103).
- **Viajando solo, «Subir reserva» comprueba también el nombre.** ✅ HECHO («Esta tarjeta es de X, no de Y»; no se guarda).
- **En grupo, un billete de otro vuelo sigue preguntando «¿Vas en otro vuelo?».** ✅ HECHO (no se ha tocado; `pruebaV120c` en 0 fallos).
- **[Añadir mi vuelo] sigue abriendo antes «Subir reserva / Rellenar a mano».** ✅ HECHO (no se ha tocado).
- **«Más datos» sin «opcional»; ERIC/ERICC con «ERI»; «Gratis · 0/1» de las historias.** ✅ HECHO (no se han tocado).

## Al terminar

- ✅ `tsc` sin errores y `npm run build` correcto.
- ✅ `pruebaDestinos`: 215, 0 fallos. `pruebaJutrip`: 130, 0 fallos.
- ✅ `pruebaV124b` (nueva): 0 fallos.
- ✅ Afectadas, 0 fallos: V106c (66/66), V113f (210), V113x, V119a (con `app`), V119b (con `app`), V120c, V120d, V120e, V121b, V123d, V123e, V123f, V123g, V124a.
- ✅ Puestas al día: `pruebaV119a` (el botón se llama «Invitar a JUTRIP» y el código se guarda 5 minutos) y `pruebaV119b` (forma nueva de [Buscar vuelos]).
- No se ha pasado la batería completa (lo pide el prompt). No se usó `PERMITIR_SUPABASE_REAL`.
- Algunas pasadas sueltas (pruebaV124b, V119a, V119b) no se bajaron a prioridad baja; la tanda de pruebas final, sí.

## ❓ Dudas

1. Las tarjetas de embarque de avión no preguntan «¿Es la misma para todos?» (cada tarjeta es de una persona). ¿Está bien?
2. «Otras reservas» sigue con un solo papel por reserva. ¿Quieres un papel por persona también ahí?
3. Quien «recomienda» no puede cambiar un hotel que puso en el viaje cuando aún podía editar, y solo puede tener un hotel propio. ¿Se deja así?
4. A nivel de base de datos, el coche y el hotel propios los puede leer cualquiera del viaje (la app no se los enseña a nadie más). ¿Se cierra con una migración?

## Sección propuesta para CLAUDE.md

```
## V124b (Eric, 26-dic): papeles por persona y lo de quien «recomienda»
- El archivo se lee entero. Varios QR: cada uno a su persona (por nombre; si no, en orden: `repartirDesdeUna`, `lib/entradasPorPersona.ts`), sin preguntar; con menos QR que personas, el resto «Aún sin entrada». Un solo QR y varias personas: «¿Es la misma para todos?» al subirlo (no en tarjetas de avión). Con una persona, nunca.
- El papel de todos se guarda como `comun`; quitar o cambiar el de una persona no toca el de los demás.
- Quien «recomienda» pone, cambia y quita SU coche y SU hotel (documentos suyos, fuera de la ruta: `lib/cocheMio.ts`, `reservas/CocheMio.tsx`).
- Viajando solo, «Subir reserva» también comprueba el nombre de la tarjeta.
```
