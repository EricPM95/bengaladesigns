# Informe V130l · El presupuesto nuevo (Design «Presupuesto · la base»)

**En pocas palabras:** el presupuesto junta los gastos por tipo, se filtran por día, arriba salen «Has pagado» y «Te toca», «¿Quién debe a quién?» dice primero lo tuyo y la hoja de añadir pregunta «¿Cuándo?» y «¿Qué es?».

**Pruebas:** `tsc` sin errores, `npm run build` bien, `pruebaDestinos` 215 · 0, `pruebaJutrip` 130 · 0, `pruebaRepaso` 72 puntos · 0 fallan, `pruebaV130l` 137 · 0, y `pruebaV130i` 121 · 0, `pruebaV130h` 112 · 0 y `pruebaV123a` 0 fallos (las tres puestas al día, porque esperaban «Ruta»/«Extras» y 5 categorías).

## SQL para pegar en Supabase (migración 0121; se puede repetir)

```sql
-- 0121 · EL DÍA DE CADA GASTO Y LA CATEGORÍA «ENTRADAS» (V130l). Va después de la 0120. SIN APLICAR: se pega entera en el SQL Editor (se puede repetir).
--   1) `trip_gastos.dia`: 'antes' o la fecha del día elegido en «¿Cuándo?». Sin él, se calcula por la fecha en que se apuntó.
--   2) `trip_gastos.categoria` admite también 'entradas' (las seis de la app).
-- No crea tablas: `empezar_de_cero` no cambia. SI NO SE APLICA: la app funciona; solo que, en un viaje compartido, el día elegido no se guarda y un gasto a mano marcado «Entradas» sale en «Extras».

begin;

alter table public.trip_gastos add column if not exists categoria text;
alter table public.trip_gastos drop constraint if exists trip_gastos_categoria_check;
alter table public.trip_gastos add constraint trip_gastos_categoria_check check (categoria is null or categoria in ('transporte', 'alojamiento', 'entradas', 'comida', 'compras', 'extras'));

alter table public.trip_gastos add column if not exists dia text;
alter table public.trip_gastos drop constraint if exists trip_gastos_dia_check;
alter table public.trip_gastos add constraint trip_gastos_dia_check check (dia is null or dia = 'antes' or dia ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$');

commit;
```

Sin ella la app funciona: solo que, en un viaje compartido, el día elegido no se guarda y un gasto a mano «Entradas» sale en «Extras». Va después de la 0120.

## Punto por punto
### 1. Fuera «Ruta» y «Extras»: los gastos, juntos por tipo
- ✅ HECHO: sin bloques; cada tipo con su icono, color, cuántos y total (pantalla Presupuesto).
- ✅ HECHO: las seis categorías, las mismas en la lista, «Por categorías» y la hoja; lo de una reserva sale solo en la suya.
- ✅ HECHO: cada gasto con «Pagaste tú» / «Pagó ALI», «para» con caritas, total y «Tu parte».
- ✅ HECHO: tocar una línea de reserva abre su precio y borrar sigue igual (la cruz, en lo apuntado a mano).

### 2. Filtros por día
- ✅ HECHO: «Todo», «Antes» y un cuadrado por día con lo gastado; al tocar, aro dorado y solo ese día.
- ✅ HECHO: el día de cada gasto. El de una reserva se apunta al ponerle el precio durante el viaje; lo anterior sale en «Antes».
- ✅ HECHO: migración 0121 para el día de los gastos compartidos; sin ella la app no falla.

### 3. Arriba: la tarjeta oscura y «¿Quién debe a quién?»
- ✅ HECHO: «Gasto total del viaje», pastilla, «Has pagado», «Te toca», barra de colores y «Por categorías» plegado.
- ✅ HECHO: «Mi cuenta» con «Tu coste del viaje», «Has pagado» y «Pendiente de pagar».
- ✅ HECHO: la fila de deudas con sus seis frases y las caritas. 👀 En pantalla solo he mirado «ALI te debe»; las seis frases están probadas sin pantalla.

### 4. «Mi cuenta» y «Todo junto»
- ✅ HECHO: tu parte y «de X €»; lo privado, con candado y «Solo lo ves tú».
- ✅ HECHO: «Todo junto» con total, pastilla, categorías y cada gasto con su día.
- 👀 HECHO SIN VER EN PANTALLA: «Por parejas» (lo cubre la prueba, sin captura mirada).
- ✅ HECHO: fuera el texto gris de «Todo junto»; queda «Todo lo que pongas aquí solo lo verás tú» (ahora bajo «Gastos»).
- ✅ HECHO: la primera vez, al elegir, se abre «Cuenta común».

### 5. La hoja de añadir un gasto
- ✅ HECHO: el orden pedido, «¿Cuándo?» con «HOY», las seis categorías y «¿Quién lo ha pagado?».
- ✅ HECHO: fuera la etiqueta «Va a la cuenta común».
- ❓ DUDA: el «10 € cada uno» lo he dejado en gris encima del precio, porque dijiste que el reparto se quedara. ¿Lo quito también?

### 6. Pruebas
- ✅ HECHO: `pruebaV130l` (137 · 0): familia en los tres modos, amigos, solo, filtros, categorías, privado, seis frases, Roma y Lanzarote, las dos formas. Puntos P-1 a P-3 en el repaso.

### 7. Batería final del día
- La tabla está en `INFORME_BATERIA_30DIC.md`: 3 fallos de la app, arreglados.

❓ DUDA: en pantallas estrechas la pestaña oscura de los botones tapa a veces el importe de la derecha (se pliega con la flecha). No la he movido, como pediste.

## Para volver a mirar en el repaso
Presupuesto (P-1, P-2, P-3 y lo del presupuesto de antes).
