# Informe V122 · Las respuestas a las dudas de la V120d a la V121b

## Resumen
- Botones dorados con el primer tono de Design; el menú y el avatar vuelven a su dorado de antes.
- «¿Quién debe a quién?»: una tarjeta por cada persona que te debe.
- El seguro de quien va invitado entra en el presupuesto y en las cuentas, con su «¿Quién lo ha pagado?».
- Quien salió de un viaje y le deben ve «ERIC te debe 70 €».
- Arreglado el fallo de la papelera: quien no administra ya no borra para todos el hotel ni el coche que no puso.

**Hay una migración que pegar: la 0107** (al final; después de la 0106). Sin ella la app no falla; solo no sale «… te debe» a quien salió.

## Punto por punto
(✅ hecho y visto en la app de pruebas · 👀 hecho sin ver en pantalla)

### 1. V120d (alojamiento y coche)
- ✅ Duda 1 (no se reordenan las paradas por hotel): así estaba; sin cambios.
- ✅ Duda 2 (el localizador lo ven todos los que se alojan): así estaba; sin cambios.
- ✅ Duda 3 (el PDF grande no se guarda): así estaba; sin cambios.
- ✅ Duda 4 (el alojamiento de quien no administra es suyo y los demás ven la línea): así estaba; sin cambios.

### 2. V120e (entradas, seguro y «Útil para el viaje»)
- ✅ El seguro de quien va invitado entra en el presupuesto y en la cartera: sale su línea «Seguro de viaje» (para quien cubre o quien lo pagó) y cuenta en «¿Quién debe a quién?». Su «¿Quién lo ha pagado?» se guarda y se recuerda al editarlo. El precio se cambia desde RESERVAS, no tocando la línea del presupuesto.
- ✅ La tarjeta del coche de alquiler de «Útil para el viaje» se queda. Único cambio: quien no administra ni puso el coche ya no tiene «Quitar» en ella, y cambiar el precio ya no borra las horas ni los lugares del coche (👀).
- ✅ `pruebaV113g` «B1-filas»: ya estaba arreglada; 204 comprobaciones, 0 fallos.

### 3. V120f (botones)
- ✅ Duda 1: primer tono `#F6E7BD`; pruebas al día.
- ✅ Duda 2: el avatar y la pestaña marcada del menú, con su dorado de antes.

### 4. V120g (cartera)
- ✅ Duda 1: sin cambios.
- ✅ Duda 2: una tarjeta por persona que te debe («ALI te debe 70 €», «PEPE te debe 70 €»). Lo que debes tú y «Estáis en paz», como antes.
- ✅ Duda 3: «tu parte» / «solo tuyo» se quedan.

### 5. V121a y V121b
- ✅ V121a: sin cambios.
- ✅ V121b duda 1: sin aviso en la campana; sin cambios.
- ✅ V121b duda 2: a quien salió y le deben le sale «Ya no estás en el viaje a Roma · ERIC te debe 70 €», que abre «¿Quién debe a quién?»; en paz, desaparece. El botón de dentro dice «Ya me lo han pagado» (lo marca quien cobra). Funciona cuando se pegue la 0107, y solo para quien salga a partir de ahora (de quien ya salió no se guardó lo que le debían).
- ✅ V121b duda 3: «Barcelona – Roma»; sin cambios.

## La papelera de quien no administra (pedido aparte)
**Era un fallo.** La papelera del hotel y la del coche borraban la reserva para todo el viaje, la tocara quien la tocara.
- Ahora solo borra para todos quien administra o quien la puso.
- Los demás, con la papelera, solo se quitan a sí mismos (dejan de alojarse ahí / de ir en ese coche); la reserva sigue para el resto. En el coche, si no va nadie más o no tiene «Puede editar», no sale la papelera.
- En la hoja del coche (lápiz) ya no sale «Quitar» ni «Mi coche» para ellos.
- Editar un hotel o coche que puso otra persona ya no te lo apunta como puesto por ti.
- La frase de confirmar es la de siempre («¿Seguro que quieres eliminar tu alojamiento?»).

## Dudas
- ❓ Un seguro pagado por alguien a quien no cubre: para que lo vea se le añade a quién ve el documento. A quién cubre no cambia. ¿Bien?
- ❓ Los hoteles y coches guardados antes, sin apuntar quién los puso, cuentan como del administrador.

## Pruebas pasadas
En 0 fallos: pruebaV122 (nueva: código, la 0107 en una base de pruebas y la app en Roma y Lanzarote, «nuestra ruta» y «la hago yo»), pruebaV120d, pruebaV120e, pruebaV120f, pruebaV120g, pruebaV121b, pruebaV119b, pruebaV113v, pruebaV113g, pruebaV43, pruebaV98, pruebaTandaLZ2b1_B, pruebaJutrip (130) y pruebaDestinos (215). `tsc` y `npm run build`, bien.

- pruebaV113o: 164 comprobaciones, 1 fallo, el que ya estaba apuntado en la V120h (en Lanzarote no hay caso de la franja «Ver cómo»; lo decides tú). Tardó mucho (unos 7 minutos).
- No he pasado las demás pruebas en las que solo cambié el tono dorado esperado (Tanda10N5_pase, Tanda10N6_recuerdos, V100c_a, V103e, V97d_carga, V83, V84, V85, V113h). La batería completa no se ha repetido.
- La 0107 no está aplicada. No se ha usado el Supabase real. Nada se ha mandado a producción.

## Texto propuesto para CLAUDE.md
No lo he editado yo (un agente no cambia CLAUDE.md por encargo de otro agente). Para añadir:

> ## V122 (Eric, 25-dic): respuestas a las dudas de la V120d a la V121b
> - El primer tono del dorado de los botones es `#F6E7BD`; `--dorado-pestana` (menú y avatar) es el de antes de la V120f (no son botones).
> - «¿Quién debe a quién?» en el presupuesto: una tarjeta por cada persona que te debe.
> - El seguro de quien va invitado entra en presupuesto y cartera (`gastosDeSeguros`, `lib/seguros.ts`).
> - Borrar para todos un hotel o un coche es de quien administra o de quien lo puso (`usePuedoBorrarLaReserva`); los demás solo se quitan a sí mismos.
> - Quien salió de un viaje y le deben ve «… te debe N €» (migración 0107).

## SQL para pegar en Supabase (0107)
Comprobación después: `docs/dias/COMPROBAR_0107.sql` (deben salir 2 filas).

```sql
-- V122: quien salió de un viaje y a quien LE DEBEN también ve su tarjeta («ERIC te debe 70 €»).
-- Se apoya en la 0106 (columna `trip_ex_miembros.cuentas`; la foto lleva ahora también `me_deben`). No crea tablas. Se puede pegar más de una vez.

create or replace function public.mis_viajes_donde_me_deben()
returns table (trip_id uuid, destino text, deudor_id uuid, nombre text, centimos bigint)
language sql
security definer
set search_path = public
stable
as $$
  select x.trip_id,
         x.cuentas ->> 'destino',
         (d.v ->> 'deudor')::uuid,
         coalesce(d.v ->> 'nombre', ''),
         (d.v ->> 'centimos')::bigint - coalesce((
           select round(sum((p.importe ->> 'amount')::numeric) * 100)::bigint
           from public.trip_pagos p
           where p.trip_id = x.trip_id and p.acreedor_id = x.user_id and p.deudor_id = (d.v ->> 'deudor')::uuid and p.created_at >= x.salio_en
         ), 0)
  from public.trip_ex_miembros x
  cross join lateral jsonb_array_elements(coalesce(x.cuentas -> 'me_deben', '[]'::jsonb)) as d(v)
  where x.user_id = auth.uid()
    and not exists (select 1 from public.trip_members m where m.trip_id = x.trip_id and m.user_id = x.user_id);
$$;

-- «Ya me lo han pagado»: lo marca quien cobra.
create or replace function public.marcar_cobro_de_viaje_que_deje(p_trip uuid, p_deudor uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_centimos bigint;
begin
  select q.centimos into v_centimos from public.mis_viajes_donde_me_deben() q where q.trip_id = p_trip and q.deudor_id = p_deudor limit 1;
  if v_centimos is null or v_centimos <= 0 then
    return;
  end if;
  insert into public.trip_pagos (trip_id, deudor_id, acreedor_id, importe, marcado_por)
  values (p_trip, p_deudor, auth.uid(), jsonb_build_object('amount', v_centimos::numeric / 100, 'currency', 'EUR'), auth.uid());
end;
$$;

revoke all on function public.mis_viajes_donde_me_deben() from public, anon;
revoke all on function public.marcar_cobro_de_viaje_que_deje(uuid, uuid) from public, anon;
grant execute on function public.mis_viajes_donde_me_deben() to authenticated;
grant execute on function public.marcar_cobro_de_viaje_que_deje(uuid, uuid) to authenticated;
```
