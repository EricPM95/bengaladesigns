# V125d · Borrar un vuelo: «para todos» y «solo el mío»

**Causa:** los billetes de cada persona se guardan aparte del vuelo, y además cada móvil guarda el suyo y lo volvía a subir.

## 1. «Para todos» no borra los billetes de cada persona
- ✅ HECHO · Visto en el código: era eso.
- ✅ HECHO · Caso del 14C: tras borrar y volver a poner la ida, no vuelve nada.
- ✅ HECHO · [Para todos] borra datos, billetes, tarjetas, asientos, localizadores, precio y quién lo pagó, de todos. Los vuelos APARTE de otra persona (otro avión) no se tocan: son suyos.
- ✅ HECHO · [Solo el mío]: fuera mi billete, tarjeta, asiento y mi parte; salgo de ese vuelo.
- ✅ HECHO · Aviso «Ida quitada del viaje» / «Has salido de este vuelo» con [Deshacer], que lo devuelve todo. La hoja ya no dice «no se puede recuperar» en vuelos.
- 👀 HECHO SIN VER EN PANTALLA · Tren, autobús y ferry usan lo mismo (probado solo con avión). Entradas y excursiones «para todos»: ahora borran también lo de cada persona.
- ❓ DUDA · Entradas y excursiones siguen sin [Deshacer] (tienen hoja de confirmar, como decidiste en la V112a). ¿Lo quieres ahí también?
- ✅ HECHO · Lo que ya estaba colgado se limpia solo (de un tramo sin vuelo desde hace más de 10 minutos).
- 👀 HECHO SIN VER EN PANTALLA · «Vuelo fantasma» y «ABUELA te debe 37,50»: venían de filas como estas, que ahora se borran. No tengo tus datos para comprobar esos dos casos concretos.

## 2. Quién puede borrar para todos
- ❌ NO HECHO · «El vuelo del grupo guarda quién lo puso»: con la regla nueva no hace falta (quien tiene «Recomendar» no puede poner el vuelo del grupo).
- ✅ HECHO · Administrador y «Puede editar» ven «Solo el mío / Para todos». **Necesita la migración 0111** para que la base de datos deje a «Puede editar» borrar lo de otros.
- ✅ HECHO · Con «Recomendar», la papelera está siempre que vayas en el vuelo y pregunta «¿Seguro que quieres quitar tu billete (y tu tarjeta de embarque) de la ida?».
- ✅ HECHO · Tren, autobús y ferry: «tu billete del tren de vuelta».
- 👀 HECHO SIN VER EN PANTALLA · Entrada, Free Tour y excursión con «Recomendar»: nunca sale «para todos».
- ❌ NO HECHO · Entrada o excursión con «Recomendar» SIN nada subido a tu nombre: sigue sin papelera (quitarte de la reserva cambia la reserva del grupo).
- ✅ HECHO · Personas del viaje y vuelos aparte de otros: sin cambios.
- ✅ HECHO · [Para todos] del administrador sigue funcionando.

## Migración (pégala en Supabase)
```sql
begin;

drop policy if exists "documentos_de_entrada update editor" on public.documentos_de_entrada;
create policy "documentos_de_entrada update editor" on public.documentos_de_entrada
  for update to authenticated using (
    tipo in ('vuelo', 'tren', 'bus', 'ferry', 'alojamiento', 'coche') and public.puede_editar(trip_id)
  ) with check (public.puede_editar(trip_id));

drop policy if exists "documentos_de_entrada delete editor" on public.documentos_de_entrada;
create policy "documentos_de_entrada delete editor" on public.documentos_de_entrada
  for delete to authenticated using (
    tipo in ('vuelo', 'tren', 'bus', 'ferry', 'alojamiento', 'coche') and public.puede_editar(trip_id)
  );

commit;
```

## Pruebas
`pruebaV125d` (nueva): 41, 0 fallos (Roma y Lanzarote, nuestra ruta y «la hago yo»).
