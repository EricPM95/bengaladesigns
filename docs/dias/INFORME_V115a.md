# Informe V115a

Sin migración. Sin consultas nuevas a Supabase. No se ha tocado `server/` ni `data/`.
Marcas: ✅ hecho y comprobado · 👀 hecho, falta verlo en pantalla · ❌ no hecho · ❓ duda.

## 0. Respuestas a tus dudas (V114a-d)
- ✅ V114a, precio en «Datos del vuelo» de DÍAS: se queda, no se ha tocado.
- ✅ V114a, candados: 1, 2, 5 y «Cerca de ti» (baños y fuentes) se quedan. Quitado el botón «Cómo llegar al punto de encuentro» (`ExcursionConBillete.tsx`).
- ✅ V114b, tarjetas de HOY con la hoja de hora de abajo: sin cambios.
- ✅ V114b, pestaña flotante roza la última tarjeta: sin cambios.
- ✅ V114b, Free Tour con 2 opciones: sin cambios.
- ✅ V114b, «Mover antes/después» con entrada: sin cambios.
- ✅ V114b, línea gris de entradas normales: se queda.
- 👀 V114b, fila «Punto de encuentro» en RESERVAS: hecha (ver punto 4).
- 👀 V114b, textos grises repetidos: quitados «Para quién es y cuánto ha costado.» (entrada y alojamiento), la línea parecida de la excursión, «Has decidido no entrar: los verás por fuera.» y «Lo dejas sin contestar» (Ajustes).
- ✅ V114c, prueba de la franja blanca: `pruebaV115a_franja` (Roma 58 y Lanzarote 35 «+ Añadir», 0 con fondo). La batería la coge sola.
- ✅ V114c, cena lejos con [Cambiar]: sin cambios.
- ✅ V114c, frases con plantilla en «Ver cómo»: sin cambios.
- ✅ V114c, no exigir «vas y vuelves»: sin cambios.
- ✅ V114c, caso del viernes 25 contra nuestra API de verdad: `pruebaV115a_vercomo`. En ese caso no sale la franja (no llega a 10 minutos de ahorro).
- 👀 V114d, el documento leído de excursión y alojamiento abre la MISMA hoja con «Más datos» rellenos (código incluido); borradas las hojas viejas. Las comprobaciones del alojamiento de `pruebaV107b` pasan; la excursión leída no se ha probado en pantalla.
- 👀 V114d, «Nº de reserva» en todo menos el vuelo («Localizador»).
- ✅ V114d, «Personas» como número: sin cambios.
- ❌ V114a, «¿Eres Marta?»: no hecho porque va en la V115b, punto 1.

## 1. Pruebas viejas rotas por los cambios de la V114
- ❌ Puestas al día (no todas pasan):
  - Pasan: `ArregloCrearLanzarote`, `V98` (94/0), `10G` (76/0), `V103c` (25/0), `V103i` (89/0), `V107c`, `V111c` (0 fallos), `V113h` (173/0), `V113n`.
  - `V113o`: 125 comprobaciones, 2 fallos (`hay-caso`): no encuentra ningún caso en el que salga «Ver cómo», así que esa pantalla se queda sin medir (ver duda 1).
  - `V108b`: 46 comprobaciones, 1 fallo (`roma·orden-en-pantalla`): necesita las notas de Civitatis, que en pruebas no hay.
  - `V107b`: fallan las comprobaciones del vuelo desde antes (V113q ya la dejó apuntada como no puesta al día). Las del alojamiento pasan.
  - Las del selector de hora de abajo o el botón «Listo» (`10S6_O`, `10S9_C`, `10S9b_B`, `V45`, `V5`, `HOY1_B`): NO pasadas ni puestas al día.
  - Otras que siguen buscando lo quitado en V113p/q (lista en `DECISIONES_V113q.md`): no tocadas. Y `pruebaV45`, `10S7b_V`, `10S9_C`, `7_reservas` leen `ReservaDelAlojamiento.tsx`, donde ya no está la hoja: no pasadas.
- ✅ `pruebaV113k`, el fallo de Lanzarote: era la prueba, no la app (no simulaba estar en el destino y en las fechas, como pide la V113r, y no conocía el 7.º aviso de la V113t). Arreglada: 117/0.
- ✅ La batería completa no se ha pasado.

## 2. DÍAS, el billete de llegada y de vuelta
- ✅ Tocar el billete abre «Cómo llegar» (llegada y vuelta). `pruebaV115a_billete`: 16/0 en Roma y Lanzarote.
- ✅ El icono del código hace lo de antes y no abre la ficha (la misma prueba).
- 👀 Tren, autobús, ferry y coche: es la misma pieza y el mismo toque; solo se ha probado con avión.

## 3. La cámara flotante
- ✅ Fuera de las fechas, la hoja siempre; durante, la primera vez la hoja y después directa (con pase sigue saliendo el menú «Hacer foto / Subir de la galería»). La foto de una parada y la del [Visto] pasan por la misma regla. La regla se mira en el momento del toque.
- ✅ Lo que viste Eric: probado con los viajes del 14 al 17 sep. Con 2026 el botón no sale (han pasado más de 30 días); con 2027 sale la hoja «antes». No hay ninguna otra puerta a la cámara que se salte la regla.
- ✅ Prueba nueva `pruebaV115a_camara`: 28/0 (antes, durante primera y segunda vez, después, fecha simulada guardada).

## 4. Punto de encuentro
- 👀 Primera fila de «Datos de la entrada / reserva», en RESERVAS, DÍAS y la ficha de la parada. No hay prueba de pantalla de esta fila.
- 👀 Campo «Punto de encuentro» en «Más datos», justo antes del precio, relleno con el nuestro; solo se guarda si lo cambias. En la hoja de entrada, «Más datos» ha pasado abajo.

## 5. Hoja «Tu cámara de viaje»
- ✅ «Tus recuerdos»: texto nuevo.
- ✅ En A, la línea encima del botón verde.
- ✅ Lo demás, como en la V114a. (Comprobado con `pruebaV103i`, textos.)

## Comprobaciones
- `tsc` sin errores y `npm run build` bien.
- `pruebaDestinos`: 215/0. `pruebaJutrip`: 130/0.
- Puras: `V113x`, `V113z`, `V114a`, `V114b`, `V114c`, `V114d`: bien.
- CLAUDE.md no se ha cambiado: el texto propuesto está al final de `DECISIONES_V115a.md`.

## Dudas
1. ❓ «Ver cómo» casi no sale: ni el viernes 25 ni ningún caso probado por `pruebaV113o` (Roma e isla) llega a 10 minutos de ahorro con la cuenta de Reorganizar. ¿Lo dejamos así o bajamos el mínimo?
2. ❓ ¿Añado la sección V115a a CLAUDE.md?
