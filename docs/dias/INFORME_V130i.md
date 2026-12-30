# V130i · Informe

## En pocas palabras
Hay una sola «Cuenta común», con tres formas de llevar el dinero (Todo junto, Cada uno lo suyo, Por parejas), categorías al añadir un gasto y «¿Quién lo ha pagado?» a la vista. «Pago compartido» ya no existe: es «Por parejas».

**Falta que pegues el SQL de abajo en Supabase** (migración 0120). Sin él la app funciona, pero la categoría de un gasto de un viaje compartido no se guarda y sale en «Extras». **Después de ella, pega también la 0122** (`supabase/migrations/0122_solo_para_mi_sigue_oculto.sql`): sin la 0122, lo «solo para mí» de una pareja o familia deja de estar oculto.

## Punto por punto

### 1. Una sola «Cuenta común» para todos
- ✅ HECHO — Una sola cuenta, «Cuenta común», en las pestañas, «Añadir a la cuenta común», la ventanita del precio, las reservas y el PDF.
- ✅ HECHO — Viajando solo, como antes.
- ✅ HECHO — `lib/cuentaDelViaje.ts` y la migración nueva 0120 dicen lo mismo, con `docs/dias/COMPROBAR_0120.sql` (probada en una base de prueba).
- ✅ HECHO — Lo ya apuntado no cambia de importe. Lo que no encaja de las cuentas conjuntas antiguas está en DECISIONES, punto 7.

### 2. «¿Cómo lleváis el dinero?»: tres modos
- ✅ HECHO — Todo junto: sin «¿Quién debe a quién?» ni «Pagaste tú»; al añadir, nombre, precio y categoría.
- 👀 HECHO SIN VER EN PANTALLA — En las hojas de las reservas, en «Todo junto» no salen «¿Quién lo ha pagado?» ni «¿Para quién es?» (se hace en la pieza común del dinero).
- ✅ HECHO — Cada uno lo suyo: la cuenta de la V130h. Por parejas: cada pareja cuenta como una.
- ✅ HECHO — La pastilla con las caras y el modo, debajo del total.
- ✅ HECHO — La pregunta sale sola solo en pareja o familia, una vez, sin poder cerrarla: dos tarjetas con 2 adultos, tres con 3 o más y «+N». Con amigos no sale.
- ✅ HECHO — Sin contestar, funciona como «Cada uno lo suyo».
- ✅ HECHO — Cambiar de modo no pierde quién pagó.
- ✅ HECHO — Los niños no entran en la pregunta ni en las parejas.
- ❓ DUDA — En «Todo junto» sigo preguntando «¿Quién va?» en vuelo, hotel y coche, porque decide quién ve la reserva. ¿Te vale?
- 👀 HECHO SIN VER EN PANTALLA — Que el modo elegido lo vean los demás en su móvil (se guarda dentro del viaje; no lo he probado con dos móviles). Quien solo tiene «Recomendar» no puede cambiarlo.

### 2b. «Mi cuenta» según el modo
- ✅ HECHO — Todo junto: solo «Solo lo tuyo», con sus textos grises, sin «tu parte» ni «Te deben».
- ✅ HECHO — Pantallas 13 (con un regalo) y 14 (vacía).
- ✅ HECHO — Por parejas: «Lo que os toca a ti y a ALI», «Os deben / Debéis».
- ✅ HECHO — Cada uno lo suyo: como antes.

### 3. «Por parejas» sustituye a «Pago compartido»
- ✅ HECHO — La hoja con una fila numerada por pareja, «¿Con quién va…?», la casilla «Sin pareja» y [Guardar]. Textos sin género: «Sin pareja», «va sin pareja: paga solo lo suyo».
- ✅ HECHO — «Pago compartido» ya no está en Personas del viaje.
- 👀 HECHO SIN VER EN PANTALLA — Un grupo antiguo de 3 o más sigue funcionando (DECISIONES, punto 5).

### 3b. Dos puertas, un solo dato
- ✅ HECHO — La misma hoja desde la pastilla y desde la fila «El dinero» de Personas del viaje (2 adultos o más).
- ✅ HECHO — El cambio se ve al momento en los dos sitios.
- 👀 HECHO SIN VER EN PANTALLA — Si se elige desde Personas del viaje, la pregunta ya no sale sola.
- ✅ HECHO — «Por parejas · TÚ y ALI, PEPE y MARTA», sin nombrar a quien mira.
- ✅ HECHO — Del resto de Personas del viaje no he cambiado nada más.

### 4. La categoría al añadir un gasto
- ✅ HECHO — Transporte · Alojamiento · Comida · Compras · Extras en las hojas de añadir gasto, también viajando solo (esta última 👀 sin ver en pantalla). Una cena va en «Comida», también en la barra. Lo de antes, en «Extras».

### 5. «¿Quién lo ha pagado?» siempre a la vista
- 👀 HECHO SIN VER EN PANTALLA — Sale en vuelo, tren, autobús, ferry, hotel, coche, excursiones y «otra» aunque no haya precio, con quien añade marcado y los niños en gris. Es la misma pieza de la entrada.

### 6. Pruebas
- ✅ HECHO — `pruebaV130h`, `pruebaV120g` y `pruebaV130g` puestas al día.
- ✅ HECHO — `pruebaV130i` nueva: amigos, pareja, familia con niño y familia de 4 adultos, los tres modos, en Roma y Lanzarote, «nuestra ruta» y «la hago yo».
- ✅ HECHO — `pruebaJutrip`, `pruebaDestinos`, `tsc`, `npm run build` y el repaso (`pruebaRepaso`: 32 puntos, 0 fallan).

## Para volver a mirar en el repaso
- Presupuesto: la pastilla del modo, «Mi cuenta» y «Cuenta común».
- Las hojas de añadir reserva: «¿Quién lo ha pagado?» (ahora sale sin precio).
- Personas del viaje: la fila «El dinero».

## SQL para pegar en Supabase (migración 0120)
```sql
-- 0120 · UNA SOLA «CUENTA COMÚN» Y LA CATEGORÍA DE CADA GASTO (V130i). Parte de la 0105. SIN APLICAR: se pega entera en el SQL Editor (se puede repetir).
--   1) Ya no hay «cuenta conjunta»: `modo_cuentas_del_viaje` contesta 'cada_uno' para todos (pareja, familia o amigos). Espejo en la app: `src/lib/cuentaDelViaje.ts`.
--   2) `trip_gastos.categoria`: transporte, alojamiento, comida, compras o extras. Sin ella (lo de antes), «Extras».
-- No crea tablas: `empezar_de_cero` no cambia. SI NO SE APLICA: la app funciona; solo que la categoría de un gasto de un viaje compartido no se guarda (sale en «Extras»).

begin;

create or replace function public.modo_cuentas_del_viaje(p_route jsonb) returns text
language sql immutable as $$
  select 'cada_uno'::text
$$;

alter table public.trip_gastos add column if not exists categoria text;
alter table public.trip_gastos drop constraint if exists trip_gastos_categoria_check;
alter table public.trip_gastos add constraint trip_gastos_categoria_check check (categoria is null or categoria in ('transporte', 'alojamiento', 'comida', 'compras', 'extras'));

-- Limpieza de una vez, igual que en la 0105 (b): ya no hay viajes de cuenta conjunta, así que lo que estaba apartado del administrador vuelve a `bookings`.
update public.trips set route = route where exists (
  select 1 from public.reservas_privadas_admin p where p.trip_id = trips.id and jsonb_array_length(p.reservas) > 0
);

commit;
```
Para comprobar:
```sql
-- Comprobar la 0120. Las dos primeras columnas deben decir 'cada_uno', la tercera 1 y la cuarta 0.
select
  public.modo_cuentas_del_viaje('{"answers":{"companion":"couple"}}'::jsonb) as pareja,
  public.modo_cuentas_del_viaje('{"answers":{"companion":"group"}}'::jsonb) as amigos,
  (select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'trip_gastos' and column_name = 'categoria') as columna_categoria,
  (select count(*) from public.reservas_privadas_admin where jsonb_array_length(reservas) > 0) as reservas_apartadas;
```

Eric: si ya pegaste la 0119 del otro Code (las horas del grupo), no pasa nada: la 0120 va aparte y se pueden pegar en cualquier orden.
