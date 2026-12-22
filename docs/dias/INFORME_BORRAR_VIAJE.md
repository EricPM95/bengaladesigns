# Borrar un viaje compartido (22-dic)

## Causa exacta
Al borrar la fila de `trips`, Postgres borra en cascada sus `trip_members`. Cada fila borrada dispara `recordar_ex_miembro` (migración 0040, antes de borrar), que apunta a esa persona en `trip_ex_miembros` con el id del viaje, y el viaje ya no existe. La clave ajena `trip_ex_miembros_trip_id_fkey` salta (error 23503) y se cancela TODO el borrado. Por eso solo falla un viaje con otra persona dentro; los viajes sin invitados se borran bien.

Reproducido en PGlite con TODAS las migraciones de `supabase/migrations` en orden: falla **igual sin la V113t y con ella aplicada**. Las fotos, `documentos_de_entrada` (con `datos` jsonb), `trip_gastos`, `trip_pagos`, `logro_avisos` y las políticas RLS NO bloquean nada: se borran en cascada sin problema.

## Qué cambia
1. **Migración `supabase/migrations/0098_borrar_viaje_compartido.sql` (SIN aplicar; comprobación `docs/dias/COMPROBAR_0098.sql`).** `recordar_ex_miembro` parte de su ÚLTIMA versión (la 0040 es la única que la define) y solo añade: si el viaje ya no existe, no apunta a nadie. Salir de un viaje sigue apuntando igual. No crea tablas: «Empezar de cero» no cambia.
2. **La app ya lo arregla sin la migración** (`src/lib/eliminarViajeNube.ts › borrarFilaDelViaje`): antes de borrar el viaje, la dueña quita a las demás personas (`trip_members delete`, 0020, lo permite), con el viaje todavía vivo; así el apunte de ex miembro es válido y se va con el viaje. Quitar los miembros: 1 DELETE, ≤ 8 filas, ~0,2 KB, una vez al confirmar (comentado en el código).
3. **«Viaje eliminado» ya no sale antes de tiempo** (`src/lib/eliminarViaje.ts`): `confirmar()` deja el aviso en null; el aviso sale en `rematar()` solo si el servidor contestó bien. Si falla, el viaje vuelve a la lista en silencio y sale solo el error (una sola barra, `AvisoArriba`). Sin [Deshacer] (la hoja «¿Eliminar tu viaje?» ya es la confirmación).
4. **Consola:** el fallo se guarda con `console.error` (`src/lib/errorDeBorrado.ts`): código, restricción y tabla, y el mensaje con correos, ids (uuid) y la clave `Key (…)=(…)` quitados. También las excepciones de red.

## ¿Debe Eric aplicar la 0098?
Recomendado, no imprescindible: con el arreglo de la app ya se borra. La 0098 cubre otros caminos (otro cliente, borrado desde el panel). SQL completo:

```sql
begin;
create or replace function public.recordar_ex_miembro() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.trips where id = old.trip_id) then
    return old;
  end if;
  insert into public.trip_ex_miembros (trip_id, user_id, nombre)
  select old.trip_id, old.user_id, nullif(trim(split_part(coalesce(t.nombre, ''), ' ', 1)), '') from (select 1) x left join public.travelers t on t.id = old.user_id
  on conflict (trip_id, user_id) do update set nombre = coalesce(excluded.nombre, public.trip_ex_miembros.nombre), salio_en = now();
  return old;
end $$;
commit;
```

## Pruebas
- Pasada: `node scripts/destino/pruebaBorrarViaje.mjs` (nueva, PGlite, sin servidor ni Chrome): 34 comprobaciones, 0 fallos. Cubre: con y sin V113t, con 0098; y SIN 0098 (solo el arreglo de la app); quien sale de un viaje sigue como ex miembro; todo queda vacío tras borrar; el texto de consola sin datos personales; el orden del aviso. Sin 0098 y sin el arreglo de la app, falla (comprobado).
- `npx tsc -p tsconfig.app.json --noEmit`: sin errores. `npm run build`: bien.
- NO pasadas (modo rápido): `pruebaTanda10F`, `pruebaV106d`, `pruebaV109a`, `pruebaV112a` (nombran «Viaje eliminado»; con la nube de mentira inmediata el aviso sigue saliendo, pero no se han corrido para no chocar con la batería del otro agente). Sin capturas. `server/` no cambió: no se reinició la API.
- Supabase real: no se usó el interruptor (`PERMITIR_SUPABASE_REAL` no se tocó).
