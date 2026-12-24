# Informe V120b · Viajes compartidos: las reglas de base y el vuelo normal

## En pocas palabras
- Todos ven la misma pantalla de RESERVAS; la pantalla vieja del invitado se ha quitado.
- En el vuelo, tren, bus y ferry cada persona tiene su fila: asiento, equipaje y tarjeta de embarque. El QR de la tarjeta se saca gratis en el móvil.
- Quien va sin la app sale marcado así y no se pide invitarlo.
- **Hay una migración que tienes que pegar tú** (abajo): sin ella, quien tiene «Puede editar» no puede cambiar el vuelo ni el alojamiento.
- No se ha usado el Supabase de verdad. Probado con Roma y Lanzarote, «nuestra ruta» y «la hago yo».

## Punto por punto

### 1. Las reglas de base (para TODAS las reservas: vuelo, tren, bus, ferry, alojamiento, coche, entradas, seguro)
- ✅ HECHO — Una reserva = un bloque con las caras de quién va (vuelo, hotel, coche y entradas).
- 👀 HECHO SIN VER EN PANTALLA — La ves si vas en ella o si la pusiste tú; los que van ven todo, también los QR deslizando. El QR de otra persona deslizando sí se ha visto. ❓ DUDA: no se guarda quién puso cada reserva común, así que el administrador las ve todas; el vuelo común se ve aunque no vayas (V120c).
- ✅ HECHO — Lo de cada uno (asiento, equipaje, tarjeta) solo en vuelo, tren, bus y ferry. ❌ NO HECHO el precio propio cuando el billete se compró aparte: es la V120c (vuelos distintos).
- 👀 HECHO SIN VER EN PANTALLA — Suben y cambian el administrador y «Editar»; con «Recomendar», solo lo suyo (esto último sí visto). Para «Editar» falta la migración 0102. Las entradas que añade un invitado siguen en su lista propia (❓ DUDA 2 de DECISIONES).
- ✅ HECHO — Fuera «Solo para mí» en RESERVAS; sigue en los gastos de la cartera.
- ✅ HECHO — Nombres en MAYÚSCULA en toda la app (RESERVAS, billetes y Personas del viaje vistos).

### 2. Todos ven la MISMA pantalla de RESERVAS
- ✅ HECHO — Borrada la pantalla vieja (`LoDeCadaUno`); todos ven los mismos bloques, puntos rojos y barra.
- 👀 HECHO SIN VER EN PANTALLA — El vuelo puesto para ella se ve igual, sin la chapita «Lo ha puesto Eric».
- ✅ HECHO — Su papelera quita solo lo suyo, también con «Editar» (como en la V119b).

### 3. «¿Quién va?», el texto gris, los niños y las caras (en TODAS las hojas de reserva)
- ✅ HECHO — Las preguntas nuevas en vuelo, tren, bus, ferry, alojamiento, coche, entradas, free tour y excursiones (la del vuelo, vista). El seguro no tiene todavía hoja con personas: su texto queda preparado.
- ✅ HECHO — Todos marcados por defecto, con app o sin ella.
- 👀 HECHO SIN VER EN PANTALLA — El texto gris fijo, con sus tres versiones.
- 👀 HECHO SIN VER EN PANTALLA — El dinero lo dice «¿Quién lo ha pagado?»; se reparte entre los adultos que van.
- 👀 HECHO SIN VER EN PANTALLA — «Pagado por ALI · 120 €».
- ✅ HECHO — Niños con la etiqueta «Niño», marcados en «¿Quién va?» (visto). 👀 En «¿Quién lo ha pagado?» en gris y sin contar en el reparto.
- ✅ HECHO — Caras redondas con una o dos letras.

### 4. La hoja del vuelo: lo común y «TU BILLETE»
- ✅ HECHO — «Más datos» solo con terminal, embarque y localizador; debajo «TU BILLETE» con Asiento, Equipaje y «Tarjeta de embarque» [+ Foto o captura], con «Ver la tarjeta».
- ✅ HECHO — «+ Añadir» en la fila de otra persona abre «El billete de ALI»; en la tuya, «Tu billete».
- ✅ HECHO — Una fila por persona, TÚ primero; «Billetes · N de M», con ✓ cuando están todos.
- 👀 HECHO SIN VER EN PANTALLA — Igual en tren, bus y ferry.

### 5. El QR es GRATIS y los dos botones de siempre
- ✅ HECHO — El QR de la tarjeta se saca en el móvil, sin IA (probado con un QR de verdad); verlo en grande y deslizar, gratis.
- 👀 HECHO SIN VER EN PANTALLA — Leer el documento con IA sigue siendo del pase (candado y «Con pase»). En entradas, hotel y coche, guardar el archivo sigue siendo del pase hasta las V120d y V120e.
- ✅ HECHO — Los dos botones ([Subir billete / reserva / entrada] «Se rellena solo» y [Escribir los datos] · Gratis); fuera «Añadir a mano», «Subir foto o archivo» y el «Subir reserva» genérico.
- ✅ HECHO — Coste de cada lectura con IA hoy (modelo Haiku 4.5): tarjeta de embarque unos 0,004 $, entrada 0,003 $, hotel 0,003 $; un PDF de varias entradas, de 0,01 a 0,03 $ (20 páginas, unos 3 céntimos). Tope: 10 lecturas al día por cuenta, con sesión y pase. ❓ Aviso aparte: hay una ruta antigua (`read-booking`, 0,004 a 0,025 $) sin sesión, pase ni tope; no la usa la app, pero convendría cerrarla.

### 6. «Va sin la app»
- 👀 HECHO SIN VER EN PANTALLA — Los niños de menos de 15 salen ya con «Va sin la app» al crear el viaje.
- ✅ HECHO — Adultos y de 15 o más, en «SIN JUTRIP» con [Invitar].
- ✅ HECHO — Solo quita «Aún no está en JUTRIP · Invitar» de sus billetes; debajo, «Sus billetes los lleváis vosotros».
- ✅ HECHO — Al tocarlo, «Invitar a la app» con «Tendrá el viaje en su móvil»; sin etiqueta, «Invitar».
- 👀 HECHO SIN VER EN PANTALLA — Las cuentas cuentan a todos, también a quien va sin la app.
- ✅ HECHO — Textos grises del dibujo copiados.

## La migración (pégala en Supabase; no está aplicada)
Archivo: `supabase/migrations/0102_editar_cambia_reservas.sql`.

```sql
create or replace function public.trips_limites_editor() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null or old.traveler_id = v_uid then return new; end if;
  if new.traveler_id is distinct from old.traveler_id or new.guardado_en is distinct from old.guardado_en or new.generation_state is distinct from old.generation_state then
    raise exception 'Solo el administrador puede hacer eso.';
  end if;
  if (new.route #>> '{answers,dateRange,start}') is distinct from (old.route #>> '{answers,dateRange,start}')
     or ((new.route #>> '{answers,dateRange,end}') is distinct from (old.route #>> '{answers,dateRange,end}')
         and jsonb_array_length(coalesce(new.route -> 'days', '[]'::jsonb)) = jsonb_array_length(coalesce(old.route -> 'days', '[]'::jsonb))) then
    raise exception 'Solo el administrador cambia las fechas del viaje.';
  end if;
  return new;
end $$;
```

Comprobación (`docs/dias/COMPROBAR_0102.sql`), debe dar `true`:

```sql
select position('cambia el vuelo' in pg_get_functiondef('public.trips_limites_editor()'::regprocedure)) = 0 as editor_puede_reservar;
```

## Pruebas
- En verde: `tsc`, `npm run build`, `pruebaDestinos` (215), `pruebaJutrip` (130), `pruebaV120b`, `pruebaV36_cliente` (33), V37_textos, V46, V109b, V110b, V111b, V111c, V111k, V113d, V113f, V113n, V113q, V113v, V113x, V113z, V114d, V115a_billete, V116a, V116a_app, V119a y V119b. La batería completa no (es la V120h).
- Fallan, y ya fallaban antes de esta tanda:
  - `pruebaV114a`: 1 fallo (`BotonFoto.tsx` llama a `pagoActivo()` sin hook; archivo no tocado aquí).
  - `pruebaV75`: 4 fallos (datos de ferry y tren que se buscan con los campos quitados en la V113q).
  - `pruebaV107b`: 32 fallos (la revisión del vuelo leído, con los campos quitados en la V113q).
- Pruebas puestas al día porque cambian textos o reglas: V46 (todos marcados y «¿Quién va?»), V75 y V107b («¿Quién va…?»), V107b («Subir billete»), V119b (filas en mayúscula).
- La tarjeta de embarque compartida ocupa como mucho 200 KB (unos 80 normalmente) y cada móvil la baja una vez.
- Capturas miradas: billetes, los dos botones, «El billete de ALI», código en grande, «Tu vuelo» y «Personas del viaje».
