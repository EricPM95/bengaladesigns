# V120g · La cartera: cada gasto en una línea, los niños y los amigos

## 1. «Presupuesto»: solo lo gastado
- «Cada gasto en una línea…» — ✅ HECHO. Presupuesto (cartera): una tarjeta por gasto, con icono, «Categoría · Concepto» y el importe (`TarjetaDeGasto.tsx`, `PantallaPresupuesto.tsx`, `ExtrasCompartidos.tsx`). Sin cabeceras de bloque ni sumas por bloque (las sumas siguen en la barra de colores de arriba). El vuelo dice «Vuelo Barcelona – Roma»; el coche, «Coche Cicar».
- «Sin "pagó ERIC · 100 € cada uno" ahí» — ✅ HECHO. Fuera «pagó X» y «Para X y Y». En «Mi cuenta» sigue «tu parte» / «solo tuyo» (ver DECISIONES).
- «El detalle de quién pagó y quién debe va en "¿Quién debe a quién?"» — ✅ HECHO. La tarjeta dice «Estáis en paz», «ALI te debe 102,50 €» o «ALI y PEPE te deben 70 € cada uno»; si deben cantidades distintas, «Te deben X» y la lista dentro.

## 2. Los niños no pagan
- «Un niño puede ir en una reserva, pero no cuenta al repartir» — ✅ HECHO. Ya se repartía así desde la V120b en las cuentas; ahora además el total dice «3 adultos», la pantalla de cuentas «A cada adulto», y en «Añadir gasto» el niño sale con «Niño» y no puede ser quien paga («30 € cada adulto»). Probado: coche de 210 € con ERIC, ALI, PEPE y LEO → ALI y PEPE deben 70 € cada uno.
- «Un adulto que va sin la app cuenta como uno más» — ✅ HECHO. Probado con PEPE sin app: paga y debe igual.

## 3. Con amigos: «cada uno lo suyo» aunque sean 2
- «En pareja y En familia → cuenta conjunta» — ✅ HECHO (`lib/cuentaDelViaje.ts`, en todas las hojas y en el presupuesto).
- «Con amigos (2 o 30) → Cada uno lo suyo: lo que se paga por otro se le debe entero» — ✅ HECHO. «Cuenta del grupo» desde 2 amigos; lo pagado por alguien para quien no es crea deuda, aunque sea para una sola persona.
- «Viajes sin respuesta: como ahora» — ✅ HECHO (2 = conjunta, 3 o más = grupo).
- «El 4 por defecto y el 8 de la edad del niño se quedan» — ✅ HECHO (no se han tocado).
- «Si hay que tocar la función de la base: migración sin aplicar y SQL en el informe» — ✅ HECHO (abajo). 👀 sin ver contra Supabase de verdad (probada en PGlite).

## Además (arreglado al probar)
- Un viaje cuya gente aún no había llegado del servidor, con dos personas añadidas sin Jutrip, apuntaba a esas dos como «la cuenta conjunta» y los vuelos desaparecían de tu presupuesto (`CuentaModo.tsx`).

## Cómo se ha probado
Roma y Lanzarote, «nuestra ruta» y «la hago yo» (Chrome de prueba, sin Supabase).
- `tsc` 0 errores · `npm run build` bien.
- `pruebaV120g` (nueva, con la app) 0 fallos · `pruebaDestinos` 215 comprobaciones, 0 fallos · `pruebaJutrip` 130, 0 fallos · `pruebaV113z`, `pruebaV120b`, `c`, `d`, `e` (parte de código) 0 fallos.
- Pruebas viejas tocadas donde cambia lo pedido: `pruebaTanda10N10_cuentas`, `10N7_presupuesto`, `10N3_cuentas`, `10N_presupuesto`. **Siguen con fallos que no son de esta tanda** (nombres en mayúsculas desde la V120b, textos de «¿Quién va?» y «¿Para quién?», textos de avisos de la campana): 10N10 4, 10N7 7, 10N3 4 (parte sin app), 10N 8 (parte sin app). No se han perseguido.
- NO se ha pasado la batería completa ni `pruebaV36_cliente` (van en la V120h). No hay consultas nuevas a Supabase.

## SQL para pegar en Supabase (migración 0105)
`supabase/migrations/0105_cuentas_segun_con_quien.sql`. Comprobación: `docs/dias/COMPROBAR_0105.sql` (debe devolver `cada_uno | conjunta | conjunta | conjunta | cada_uno`). Sin pegarla la app funciona; solo que la base de datos sigue tratando dos amigos como cuenta conjunta.

```sql
-- 0105 · LA FORMA DE LAS CUENTAS LA DECIDE «¿CON QUIÉN VIAJAS?», NO CUÁNTOS SON (V120g, apartado 3). Sustituye a la de la 0067 con `create or replace`. SIN APLICAR: se pega entera en el SQL Editor (se puede repetir).
--   * En pareja y En familia                 -> 'conjunta' (a medias).
--   * Con amigos (sean 2 o 30)               -> 'cada_uno' (Cuenta del grupo: lo que se paga por otro se le debe entero).
--   * Sin respuesta, o «A mi aire» con gente -> como antes: dos personas = 'conjunta'; si no, 'cada_uno'.
-- Espejo en la app: `src/lib/cuentaDelViaje.ts`. No crea tablas: `empezar_de_cero` no cambia. SI NO SE APLICA: la app funciona; solo que, con dos amigos, la base de datos aún trata el viaje como cuenta conjunta.

begin;

create or replace function public.modo_cuentas_del_viaje(p_route jsonb) returns text
language sql immutable as $$
  select case
    when p_route #>> '{answers,companion}' in ('family', 'couple') then 'conjunta'
    when p_route #>> '{answers,companion}' = 'group' then 'cada_uno'
    when nullif(p_route ->> 'cuentasPersonas', '') is not null then
      case when (p_route ->> 'cuentasPersonas')::integer = 2 then 'conjunta' else 'cada_uno' end
    else 'cada_uno'
  end
$$;

-- Limpieza de una vez, igual que en la 0064: (a) en los viajes que ahora son de cuenta conjunta, lo «Solo para mí» del administrador sale de `bookings`;
-- (b) en los que ya no lo son (dos amigos), lo que estaba apartado vuelve a `bookings`.
update public.trips set bookings = bookings where jsonb_typeof(bookings -> 'reservations') = 'array' and public.modo_cuentas_del_viaje(route) = 'conjunta' and exists (
  select 1 from jsonb_array_elements(bookings -> 'reservations') e where public.reserva_es_solo_del_admin(e, traveler_id)
);
update public.trips set route = route where public.modo_cuentas_del_viaje(route) is distinct from 'conjunta' and exists (
  select 1 from public.reservas_privadas_admin p where p.trip_id = trips.id and jsonb_array_length(p.reservas) > 0
);

commit;
```
