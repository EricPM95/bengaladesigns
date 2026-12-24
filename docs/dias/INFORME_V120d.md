# Informe V120d · Alojamiento y coche compartidos

## En pocas palabras
- Alojamiento y coche se ven como el vuelo: «Tu reserva» con las caras y un solo desplegable. Solo los ve quien va (o quien los puso).
- Quien no tiene hotel sale en una tarjeta, y al cambiar de hotel o de coche la app pregunta si te fuiste (o lo devolviste) antes.
- **Hay SQL que pegar (0103), abajo.** Sin pegarlo la app no falla: eso se queda en el móvil de cada uno.
- No se ha usado el Supabase de verdad. La batería completa y `pruebaV36_cliente` NO se han pasado (van en la V120h).

Las dudas: `docs/dias/DECISIONES_V120d.md`.

## Punto por punto

### 1. Alojamiento: como el vuelo, pero sin nada personal
- ✅ HECHO — Sin habitación ni datos de cada uno; lo de la reserva lo ven todos los que se alojan, también el localizador (`ReservaDelAlojamiento.tsx`, `AlojamientoHost.tsx`).
- ✅ HECHO — «¿Quién se aloja aquí?», precio y «¿Quién lo ha pagado?» (`HojaTuAlojamiento.tsx`). Caso 3: al unirte, «Poner lo que te costó». 👀 La hoja de ese precio en el alojamiento y el caso 4 («¿Lo pagaste tú?») no se han visto en pantalla.
- ✅ HECHO — «✓ Tu reserva» con las caras, sin filas por persona. Fuera «En este alojamiento».
- ✅ HECHO — Un solo desplegable: Dirección, Localizador y «La reserva [Ver]», sin «Más datos» ni «Entrada · salida». Se quedan Zona, Teléfono y Precio. 👀 El archivo se ha visto con un PDF de prueba; subirlo de verdad y abrirlo con [Ver] no se ha probado.
- ✅ HECHO — Solo lo ve quien se aloja o quien lo puso.

### 2. Alojamiento: quien duerme en otro sitio
- ✅ HECHO — «PEPE · Aún no tiene alojamiento» [Se aloja aquí] [+ Su alojamiento]; PEPE ve «¿Te alojas en el mismo sitio que ERIC?» [Sí] [No]; tras [No], nada más. 👀 «Gana el primero» (hacen falta dos móviles).
- ✅ HECHO — Con el suyo puesto, «Se aloja en otro sitio · …» en los dos. 👀 Visto con su hotel puesto a mano o de prueba, no leyendo un documento.
- 👀 HECHO SIN VER EN PANTALLA — Varios hoteles: cada uno con sus caras, y la línea solo si coinciden las noches (la cuenta sí está probada).

### 3. Cambiar de hotel a mitad de viaje
- 👀 HECHO SIN VER EN PANTALLA — Se añade con «+ Añadir otra reserva › Alojamiento» (ya existía; la prueba abre la ficha directamente).
- ✅ HECHO — «¿Te fuiste antes?» [Sí, salí el …] [No, tengo los dos] (`AlojamientoHost.tsx`).
- ✅ HECHO — [Sí] acorta solo el viejo, sin tocar el precio, con «Hotel Nerva acortado al … · Deshacer».
- 👀 HECHO SIN VER EN PANTALLA — En medio del viejo: solo el aviso naranja. Con pase (y sin él), la hora de salir, los minutos y «Volver al alojamiento» de esos días salen del hotel nuevo (`lib/hotelDelDia.ts`). ❓ El orden de las paradas no cambia (duda 1).

### 4. Coche: como el alojamiento
- ✅ HECHO — «¿Quién va en este coche?», texto gris, precio y «¿Quién lo ha pagado?» (`ReservaDelCoche.tsx`).
- ✅ HECHO — «✓ Tu reserva» con las caras y un solo desplegable: Recogida, Devolución, Localizador; sin Compañía ni «En este coche». Se quedan Seguro y Precio. 👀 «La reserva [Ver]» del coche.
- ✅ HECHO — Solo lo ve quien va o quien lo puso. 👀 El título «COCHE DE LUIS, ANA Y MARTA» (comprobado en la cuenta).
- ✅ HECHO — No sale «Aún no tiene coche» ni «¿Vas en el mismo coche…?».
- ✅ HECHO — El segundo coche viene marcado solo con quien no va en ninguno.
- ✅ HECHO — Sin plazas ni conductores.
- ✅ HECHO — Recogida y devolución las que sean; «¿Lo devolviste antes?» [Sí, el …] [No, tengo los dos], con «Cicar acortado al … · Deshacer».

## SQL que hay que pegar (Supabase › SQL Editor)
```sql
-- V120d · Alojamiento y coche compartidos. Los documentos del viaje admiten también 'alojamiento' y 'coche': «La reserva (PDF)», lo que contesta cada persona
-- («¿Te alojas en el mismo sitio?»), lo que le costó aparte y el alojamiento de quien no puede cambiar el viaje. Los ve quien es del viaje; los cambia quien los subió,
-- la persona de la fila o quien administra. No crea tablas: `empezar_de_cero` no cambia. Se puede pegar más de una vez.
begin;

alter table public.documentos_de_entrada drop constraint if exists documentos_de_entrada_tipo_check;
alter table public.documentos_de_entrada add constraint documentos_de_entrada_tipo_check check (tipo in ('entrada', 'excursion', 'vuelo', 'tren', 'bus', 'ferry', 'alojamiento', 'coche'));

drop policy if exists "documentos_de_entrada select transporte" on public.documentos_de_entrada;
create policy "documentos_de_entrada select transporte" on public.documentos_de_entrada
  for select to authenticated using (
    tipo in ('vuelo', 'tren', 'bus', 'ferry', 'alojamiento', 'coche') and (public.es_miembro(trip_id) or exists (select 1 from public.trips t where t.id = trip_id and t.traveler_id = auth.uid()))
  );

drop policy if exists "documentos_de_entrada update transporte" on public.documentos_de_entrada;
create policy "documentos_de_entrada update transporte" on public.documentos_de_entrada
  for update to authenticated using (
    tipo in ('vuelo', 'tren', 'bus', 'ferry', 'alojamiento', 'coche') and (subido_por = auth.uid() or persona_id = auth.uid() or public.es_dueno(trip_id))
  ) with check (
    public.es_miembro(trip_id) or exists (select 1 from public.trips t where t.id = trip_id and t.traveler_id = auth.uid())
  );

drop policy if exists "documentos_de_entrada delete transporte" on public.documentos_de_entrada;
create policy "documentos_de_entrada delete transporte" on public.documentos_de_entrada
  for delete to authenticated using (
    tipo in ('vuelo', 'tren', 'bus', 'ferry', 'alojamiento', 'coche') and (subido_por = auth.uid() or persona_id = auth.uid() or public.es_dueno(trip_id))
  );

commit;
```

Comprobación (`docs/dias/COMPROBAR_0103.sql`), los cuatro a `true`:
```sql
-- Debe devolver una fila con los cuatro valores a `true`.
select
  (select pg_get_constraintdef(oid) like '%alojamiento%' and pg_get_constraintdef(oid) like '%coche%' from pg_constraint where conname = 'documentos_de_entrada_tipo_check') as tipos,
  (select qual like '%alojamiento%' from pg_policies where tablename = 'documentos_de_entrada' and policyname = 'documentos_de_entrada select transporte') as ver,
  (select qual like '%alojamiento%' from pg_policies where tablename = 'documentos_de_entrada' and policyname = 'documentos_de_entrada update transporte') as cambiar,
  (select qual like '%alojamiento%' from pg_policies where tablename = 'documentos_de_entrada' and policyname = 'documentos_de_entrada delete transporte') as quitar;
```

## Pruebas

| Prueba | Resultado |
| --- | --- |
| `tsc` y `npm run build` | bien |
| `pruebaV120d` (cuentas y app: Roma y Lanzarote, «nuestra ruta» y «la hago yo») | 0 fallos |
| `pruebaDestinos` | 215 comprobaciones, 0 fallos |
| `pruebaJutrip` | 130, 0 fallos |
| V109b · V110b · V111b · V113f · V113v · V113x · V113z · V114d · V115a_billete · V119b · V120b · V120c | 0 fallos |
| `pruebaTanda10S7b` | 10 fallos en su parte `10S7b_V`: piden el localizador privado (ahora compartido, lo pide esta tanda) y datos que van dentro del desplegable cerrado. Ya estaba apuntada como vieja en la V115a. No se ha tocado |
| `pruebaTanda10N10_reservas` | 13 fallos: piden «¿Para quién es…?», textos que la V120b cambió, y una línea de entradas. No son de esta tanda. No se ha tocado |

Puestas al día por cambios queridos: `pruebaV113f`, `pruebaV113v`, `pruebaV114d`, `pruebaV119b`.
La batería completa y `pruebaV36_cliente` no se han pasado.
