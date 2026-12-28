# V129h · Borrar es borrar todo, y la papelera igual en todas

## 1. BORRAR ES BORRAR TODO
- ✅ HECHO — Al quitar una reserva se van sus datos, papeles, QR, localizador, quién va y gasto; [Deshacer] lo devuelve. (Hotel y seguro, vistos en la prueba de la app: en pantalla, 34 comprobaciones, 0 fallos.)
- ✅ HECHO — El fallo «La dirección de la reserva no es la que tenías»: al quitar el último hotel, la dirección y el punto del mapa del viaje también se borran.
- 👀 HECHO SIN VER EN PANTALLA — Coche: sus papeles se borran con él.

## 2. La papelera de todas, como la del vuelo
- ✅ HECHO — Fuera la hoja «¿Seguro…?» en todas las reservas y en las fichas: borra al momento, con [Deshacer] abajo. Con más personas, [Solo el mío] / [Para todos].
- 👀 HECHO SIN VER EN PANTALLA — Al quitar para todos una entrada o excursión, los QR que otros subieron solo para sí se borran (12 s después, cuando ya no se puede deshacer). Necesita la migración 0116 (abajo). Sin ella, todo sigue como antes.

## 3. «Útil para el viaje»
- ✅ HECHO — Papelera junto al lápiz en el seguro, y arriba en las demás tarjetas con datos guardados; fuera «Quitar el seguro» y el «quitar» de la hoja del precio.

## 4. En directo
- 👀 HECHO SIN VER EN PANTALLA — Los borrados de papeles no llegaban al otro móvil (Supabase no filtra los borrados): ahora se escuchan aparte. Los cambios de la ruta ya llegaban por `trip_cambios`. No hay consultas en bucle. Con dos móviles de verdad no se puede probar aquí.

## 5. Pruebas
- ❌ NO HECHO — «Borra cada tipo y vuelve a añadirlo, con dos cuentas»: la prueba cubre hotel y seguro con una cuenta.

## SQL para pegar en Supabase (0116)
```sql
-- 0116 (V129h): al quitar PARA TODOS una entrada o una excursión, se van también los QR que cada persona subió solo para sí (quien borra no los ve, así que lo hace una función).
-- NO APLICADA: se pega a mano en el SQL Editor de Supabase (se puede pegar entera y repetir). No crea tablas ni columnas.
begin;

create or replace function public.borrar_papeles_de_reserva(p_trip uuid, p_tipo text, p_ref text) returns integer
language plpgsql security definer set search_path = public as $$
declare v_n integer;
begin
  if p_tipo not in ('entrada', 'excursion') or not public.puede_editar(p_trip) then
    return 0;
  end if;
  delete from public.documentos_de_entrada where trip_id = p_trip and tipo = p_tipo and ref_id = p_ref;
  get diagnostics v_n = row_count;
  return v_n;
end;
$$;

revoke all on function public.borrar_papeles_de_reserva(uuid, text, text) from public, anon;
grant execute on function public.borrar_papeles_de_reserva(uuid, text, text) to authenticated;

commit;
```
Después: docs/dias/COMPROBAR_0116.sql

## Para volver a mirar en el repaso
Papelera de hotel, coche, seguro y entrada con [Deshacer]; con dos cuentas, borrar y ver el otro móvil.

## Arreglo posterior (noche del 27-dic)
- ✅ HECHO — En la hoja abierta del vuelo y de las entradas, [Deshacer] ya devuelve el papel quitado (antes no se veía y al guardar se perdía). Lo encontró la comprobación general.
- Las pruebas que esperaban la pregunta «¿Seguro…?» (V125b papelera, V125d, V123d) están puestas al día.
