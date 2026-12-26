# V124a · Las hojas de reserva: una sola página y las caras nuevas

No hay migración. No se ha usado `PERMITIR_SUPABASE_REAL`.

## Punto por punto

### 1. La hoja de la entrada en una sola página
- ✅ HECHO · Hoy son dos pantallas: ya es una sola (`AddReservationSheet.tsx`).
- ✅ HECHO · Títulos de sección en dorado con su línea fina; arriba solo «ENTRADA» y el nombre.
- ✅ HECHO · 1. Día y hora: chapitas de los días y «Hora de entrada» dentro de la casilla.
- ✅ HECHO · 2. «¿Quién va?», todos marcados.
- ✅ HECHO · 3. Las entradas: un recuadro plegable por persona marcada (cara, QR pequeño, «Toca para ampliar», papelera), «Aún sin entrada» [Subir], «Entradas · N de M» (`LasEntradas.tsx`). 👀 Sin ver en pantalla: la fila desplegada ([Cambiar el archivo]) y el QR ampliado. La prueba sube una imagen sin código real: no se ha visto en pantalla el QR dibujado.
- ✅ HECHO · 4. «Más datos», plegado.
- ✅ HECHO · 5. Precio y «¿Quién la ha pagado?», solo entre los marcados.
- ✅ HECHO · 6. [Guardar] fijo abajo.
- ✅ HECHO · Fuera [Siguiente], «Casi lista», la fecha repetida y «¿A qué cuenta lo sumamos?».
- ✅ HECHO · La línea gris «Si el papel trae un solo QR…» no está. 👀 La pregunta «¿Esta entrada vale para los N?» (solo sale con un QR de verdad) no se ha visto en esta tanda.

### 2. Free tour y excursiones: igual
- ✅ HECHO · La excursión: una sola hoja, con «Día y hora» en dorado y el mismo orden (`pruebaV124a` la abre en Roma y Lanzarote y comprueba las secciones; la imagen no se ha mirado). «¿Qué excursión tienes?» (elegir la excursión) sigue siendo una lista previa.
- 👀 HECHO SIN VER EN PANTALLA · El free tour: es la misma hoja que la de la entrada; en los viajes de prueba no hay free tour en la ruta y no se ha abierto.
- 👀 HECHO SIN VER EN PANTALLA · Las horas siguen saliendo de la web de reservas (solo con plaza) y «Otra hora» se queda: ese código no se ha cambiado.

### 3. El mismo orden en todas las hojas de reserva
- ✅ HECHO · Orden datos → quién → papeles → «Más datos» → precio y quién lo ha pagado → [Guardar].
- ✅ HECHO · Títulos de sección en dorado con su línea, nunca centrados.
- ✅ HECHO · La lista:

| Hoja | ¿Sigue el orden? |
|---|---|
| Vuelo (ida y vuelta, vuelo aparte) | Sí (ya lo seguía, V123f) |
| Tren, autobús y ferry de «Llegada y vuelta» | Sí (es la hoja del vuelo) |
| Tren, autobús, ferry y «otra» de «Otras reservas» | Sí, ahora en una página y con el bloque del papel |
| Alojamiento | Sí |
| Coche | Sí |
| Entrada | Sí |
| Excursión | Sí |
| Free tour | Sí (sin precio: es gratis) |
| Seguro | Sí, con [Guardar] fijo |

- ❓ DUDA · «Los papeles: uno por persona cuando cada uno tiene el suyo (billetes de tren)». En las reservas de tren, autobús y ferry de «Otras reservas» el papel es uno (el mío): su tarjeta no sabe enseñar uno por persona. ¿Se hace en otra tanda? (Los de «Llegada y vuelta» sí son uno por persona.)

### 4. Las caras, con el estilo nuevo, en toda la app
- ✅ HECHO · Marcada: blanco, borde dorado y ✓ dorado (`ui/PersonasCuadradas.tsx`, la pieza de todas las elecciones de personas).
- ✅ HECHO · Sin marcar: blanco, borde fino y círculo vacío.
- 👀 HECHO SIN VER EN PANTALLA · Bloqueada: gris, no se puede elegir.
- ✅ HECHO · Con muchas personas, dos por fila, ninguna cortada (medido con 4 a 390 px).

### Reglas de siempre
- ✅ «Nuestra ruta» y «la hago yo», Roma y Lanzarote: probado en `pruebaV124a`.
- ✅ Los botones flotantes no se han tocado. Sin migración. No se han abierto archivos `.env*`.

## Pruebas
- `npx tsc -p tsconfig.app.json --noEmit`: sin errores. `npm run build`: bien.
- `pruebaV124a` (nueva, Roma y Lanzarote, «nuestra ruta» y «la hago yo»): 74 comprobaciones, 0 fallos.
- `pruebaDestinos` 215 / 0 y `pruebaJutrip` 130 / 0.
- En 0 fallos: V37_textos, V45, V46, V75, V76_b, V81, V106c, V107b, V111c, V113q, V113x, V114b, V114d, V117a, V120b, V120d, V120e, V121b, V123a, V123b, V123c, V123d, V123e, V123f, V123g, 10N, 10N8 y 10N10 (reservas) y 10S7_S.
- **Puestas al día** porque miraban los dos pasos o el título anterior: V45, V46, V75, V81, V107b, V123e, 10N_reservas, 10N10_reservas. V75 dio un fallo en la primera pasada (no llegó a crear el viaje de prueba) y 0 al repetirla.
- **Con fallos que no son de esta tanda** (no se han tocado):
  - V103j, 6 de 114: en Lanzarote no sale la franja «Ver cómo» (apuntado desde informes anteriores).
  - V119a, 9: la prueba busca el botón «Invitar al viaje», que desde la V123b se llama de otra forma.
  - V119b, 1: busca en el código la forma anterior de [Buscar vuelos] en Llegada y vuelta (cambiada en la V123).
- No se ha pasado la batería completa.

## Quitado (detalle en DECISIONES_V124a.md)
Con «¿A qué cuenta lo sumamos?» desaparece poder apuntar como «solo mío» un gasto de varias personas.

## Sección propuesta para CLAUDE.md (no se ha editado)

## V124a (Eric, 26-dic): las hojas de reserva en una sola página y las caras
- **Toda hoja de reserva es UNA sola página** (sin [Siguiente] ni «Casi lista») y con este orden: datos → «¿Quién va?» → los papeles → «Más datos» → precio y «¿Quién lo ha pagado?» → [Guardar] fijo. Los títulos, con `TituloDeSeccionDeHoja` (dorado con su línea); nunca centrados. No se pregunta «¿A qué cuenta?»: sale de quién va.
- **Las entradas, un recuadro por persona** (`LasEntradas.tsx`); un papel de una sola reserva, `BloqueSubirPapel` con `seccion`.
- **Las caras** (`ui/PersonasCuadradas.tsx`): marcada blanca con ✓ dorado, sin marcar con círculo vacío, bloqueada gris; dos por fila. `pruebaV124a` lo vigila.
