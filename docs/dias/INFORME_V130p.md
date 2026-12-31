# Informe V130p · Restaurantes sin ficha y filtros de cada destino (31-dic)

## 1. Restaurantes sin ficha
- ✅ HECHO — Dibujo seguido, solo para restaurantes (EXPLORAR y la lista de una comida). Las demás categorías y sus fichas no cambian.
- ✅ HECHO — Tocar una tarjeta no abre nada; la ficha de restaurante se ha borrado. Cómo llegar abre el mapa del móvil (en coche, en coche).
- ✅ HECHO — Tarjeta con icono de cubiertos (naranja; azul noche para la cena), nombre entero, corazón, cómo llegar y botón. Sin fotos ni línea gris. Solo sale «Cerrado este día» cuando toca.
- ✅ HECHO — [Añadir] en EXPLORAR y desde [Ver restaurantes]; [Elegir] desde [Cambiar de restaurante], con «Comida/Cena cambiada: X en vez de Y · Deshacer».
- ❓ DUDA — El dibujo 4 pone «Elegir» viniendo de [Ver restaurantes] y el texto pone [Añadir]. He seguido el texto. ¿Vale así?
- ✅ HECHO — La pantalla queda como estaba (categorías, subfiltros, mapa, buscador, Recomendados / Cerca de ti y lista).

## 2. Los subfiltros de restaurantes salen de cada destino
- ✅ HECHO — Salen de los datos de cada destino (EXPLORAR y «Comer cerca de ti»). Roma, los suyos; Lanzarote, ninguno hasta la V130q.
- ✅ HECHO — Un subfiltro con menos de 7 restaurantes no se enseña.
- ✅ HECHO — `pruebaDestinos` vigila Trattoria, Pizza, Gelato, Aperitivo y Street Food.

## 3. Nunca notas de trabajo a la vista
- ✅ HECHO — El servidor limpia esas notas de dirección, «qué pedir» y consejo (`shared/viaje/sinNotasDeTrabajo.js`), y se ha quitado la nota de la Fundación César Manrique, que se veía en su ficha. Comprobado en HOY, DÍAS y avisos con la `pruebaV130p`. El arreglo de los datos en origen es de la V130q.

## 4. Pruebas
- ✅ HECHO — `pruebaV130p` (51 comprobaciones, 0 fallos): Roma y Lanzarote, nuestra ruta y «la hago yo», desde EXPLORAR, [Ver restaurantes] y [Cambiar de restaurante]. Puntos R-S1 y R-S2 en `pruebaRepaso`.

## Pruebas pasadas
- `tsc` y `npm run build` bien. `pruebaDestinos` y `pruebaJutrip`, 0 fallos.
- `pruebaRepaso` (80 puntos): en la primera pasada fallaron 22 puntos porque mi servidor de pruebas llevaba abierto desde antes de editar; repetidos con uno nuevo, pasan (el de R-S2 era un fallo al escribir el punto, corregido).
- La miniatura del PDF del hotel (`pruebaV129o`) solo fallaba en la copia de trabajo por cómo estaba configurado mi servidor; con la configuración correcta, 187 y 0 fallos.
- Puestas al día porque esperaban la ficha o el «+» antiguos: `pruebaFase6y10_ficha` y `pruebaTanda10N10_explorar`.
- `pruebaTandaHOY2b_E` no arranca (lee un texto que ya no está en otra prueba); queda para la V130r.
- Sin migración. No se ha usado el Supabase de verdad.

## Para volver a mirar en el repaso
- EXPLORAR › Restaurantes, y [Ver restaurantes] / [Cambiar de restaurante] en DÍAS.
- «Comer cerca de ti» en HOY (los filtros).
- La pestaña de botones flotantes tapa el botón de las tarjetas del medio al deslizar (ya pasaba antes; solo se han estrechado las últimas).
