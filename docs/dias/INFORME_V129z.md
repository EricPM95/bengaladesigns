# Informe V129z · Reservas: lo que quedó de ayer (29-dic)

**Pruebas:** `pruebaV129z` 36 comprobaciones, 0 fallos (Roma y Lanzarote, nuestra ruta y «la hago yo») · `pruebaRepaso` 32 puntos, 0 fallan · `pruebaDestinos` 215, 0 fallos · `tsc` y `npm run build` bien.

**Tienes que pegar la migración 0119 en Supabase** (SQL al final).

## 1. Excursiones de otra persona: «Tu grupo ya las tiene»
- 👀 HECHO SIN VER EN PANTALLA — Excursiones: bloque «Tu grupo ya las tiene» con caras y «Ya salen a las …», con el mismo orden que Entradas. Para que llegue lo que administra el viaje, hay que pegar la 0119. No probado con dos cuentas reales.

## 2. «Quitar el mío»
- ✅ HECHO — Fuera de la hoja del vuelo; el código guardado se quita con una papelera redonda.

## 3. Nunca se nombra a quien lee
- 👀 HECHO SIN VER EN PANTALLA — «Ya estás otra vez en este vuelo» o «Ya vas en el vuelo de ERIC»; en hotel y coche, «Ya compartes alojamiento/coche con ERIC»; «te ha añadido» solo si de verdad te añade otra persona. Vale para tren, bus, ferry, entradas y excursiones.

## 4. «Solo el mío» y los demás
- 👀 HECHO SIN VER EN PANTALLA — Los demás ven «ALI · Aún no tiene vuelo de ida» [Va en este] [Su vuelo]; a ALI no se le pregunta. Si la quita otra persona, sí.

## 5. La tarjeta que es solo la zona
- ✅ HECHO — Tiene papelera (pregunta antes) y no enseña «Tu reserva», papel ni número.

## 6. Códigos de aeropuerto
- 👀 HECHO SIN VER EN PANTALLA — En las filas de tarjetas, «BCN → FCO» cuando se sabe el aeropuerto o la ciudad solo tiene uno. Comprobada la regla en la prueba.

## 7. Caras en blanco
- 👀 HECHO SIN VER EN PANTALLA — La lista «¿De quién es?» enseña la cara o la inicial con su color.

## 8. Icono de la reserva
- ✅ HECHO — Hotel sin papel: gris con «+» y abre el selector directamente; con papel, blanco. Cambia al momento.
- 👀 HECHO SIN VER EN PANTALLA — Coche: el icono gris abre el selector directamente.

## 9. Sin enlaces de salida donde hay ×
- ✅ HECHO — Fuera «Cancelar» de «¿Solo el tuyo o para todos?». Revisadas las demás confirmaciones: las otras tienen botones, no enlaces.
- ❓ DUDA — Las dos ventanas antiguas de transporte y vehículo tienen un «Eliminar» en texto: ¿lo quito? Puede ser la única forma de borrar ahí.

## Para volver a mirar en el repaso
Excursiones en grupo (con dos cuentas), avisos al volver a entrar en un vuelo u hotel, tarjeta de alojamiento solo con zona e icono de reserva de hotel y coche.

## SQL de la migración 0119
```sql
-- V129z §1 y V131a §7: «Tu grupo ya las tiene» y «Va a otra hora» tienen que llegar siempre.
-- Causa: en una cuenta conjunta, lo que quien administra añade «solo para sí» se guarda aparte (0064, `reservas_privadas_admin`) y la función de la 0118 solo miraba lo de las demás personas
-- (`reservas_invitado`) y solo las ENTRADAS. Esta la sustituye: mira los dos sitios, entradas y excursiones, y sigue dando SOLO sitio, día, hora y quién (sin precio, localizador ni código).
-- Vale aunque la 0118 no esté puesta. Se puede pegar entera y repetir.
begin;

create or replace function public.otras_horas_del_grupo(p_trip uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Hace falta una sesión.'; end if;
  if not (public.es_miembro(p_trip) or exists (select 1 from public.trips t where t.id = p_trip and t.traveler_id = auth.uid())) then
    raise exception 'No estás en ese viaje.';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('user_id', f.user_id, 'reservas', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', e -> 'id', 'kind', e -> 'kind', 'refId', e -> 'refId', 'name', e -> 'name', 'placeNames', coalesce(e -> 'placeNames', '[]'::jsonb),
        'time', e -> 'time', 'dateIso', e -> 'dateIso', 'dayNumber', e -> 'dayNumber', 'paraQuien', e -> 'paraQuien')), '[]'::jsonb)
        from jsonb_array_elements(coalesce(f.reservas, '[]'::jsonb)) e
       where e ->> 'kind' in ('entrada', 'excursion') and jsonb_typeof(e -> 'paraQuien') = 'array' and jsonb_array_length(e -> 'paraQuien') > 0
    )))
      from (
        select r.user_id, r.reservas from public.reservas_invitado r where r.trip_id = p_trip
        union all
        select p.user_id, p.reservas from public.reservas_privadas_admin p where p.trip_id = p_trip
      ) f
     where f.user_id <> auth.uid()
  ), '[]'::jsonb);
end $$;
revoke all on function public.otras_horas_del_grupo(uuid) from public, anon;
grant execute on function public.otras_horas_del_grupo(uuid) to authenticated;

commit;
-- Tras pegar la 0119: debe salir 1 fila con «true».
select pg_get_functiondef(oid) like '%reservas_privadas_admin%' as lo_mira_todo from pg_proc where proname = 'otras_horas_del_grupo';
```

Comprobación:
```sql
-- Comprueba la 0119: debe salir UNA fila con lo_mira_todo = true y mira_excursiones = true.
select pg_get_functiondef(oid) like '%reservas_privadas_admin%' as lo_mira_todo,
       pg_get_functiondef(oid) like '%''excursion''%' as mira_excursiones
  from pg_proc where proname = 'otras_horas_del_grupo';
```
