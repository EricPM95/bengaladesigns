# Informe V130b · Personas del viaje: niños, colores y «Nombre y apellidos»

Hecho en una copia aparte (`.claude/worktrees/v130b`). No se ha tocado `reservas/*`. No se ha abierto ningún `.env` y ninguna prueba ha tocado producción.

## Punto por punto

### 1. FALLO IMPORTANTE: al unirse, ALI ocupó el sitio de la niña
- ✅ HECHO · Causa: con el código general la app cogía sola el primer sitio libre fiándose del nombre, y «¿Quién eres?» ofrecía también a los niños. Sin tu viaje delante no sé cuál de las dos vías fue; las dos quedan cerradas.
- ✅ HECHO · Quien entra solo ocupa el sitio de un adulto. Un solo adulto libre: ese, sin preguntar. Varios: «¿Quién eres en este viaje?» solo con adultos y «Ninguno de estos». Ninguno: persona nueva en «CON JUTRIP». Nadie desaparece y nunca por orden.
- ✅ HECHO · Revisados `quienOcupa.ts`, la base de datos y [Invitar]: en un niño no sale el botón ni la fila «Invitar a la app».
- ✅ HECHO · Migración 0117 escrita (antes 0116: la otra sesión usó ese número), **sin aplicar** (abajo, entera). Parte de las últimas versiones (0100 y 0108); la diferencia es solo la comprobación del niño.
- ❓ DUDA · La niña de tu viaje de prueba no vuelve sola: ALI ya se quedó con su sitio. Es un viaje de prueba; si la quieres, añádela de nuevo.

### 2. Los colores de las caras: niño SIEMPRE azul, niña SIEMPRE rosa
- ✅ HECHO · El color sale de la persona, no de la posición. Quitar a otra persona no lo cambia.
- ✅ HECHO · Personas del viaje y cartera. 👀 «¿Quién va?» (círculo azul o rosa en los niños), sin mirar en pantalla.
- ❌ NO HECHO · Las caras que `reservas/*` pinta por su cuenta (filas de billetes y entradas, «TU BILLETE», vuelos aparte) siguen en crema o azul noche: esos archivos son del otro Code. Hace falta que usen `tonoDePersona` (`src/lib/ninos.ts`).
- ❓ DUDA · **La app no sabe si es niño o niña**: al crear el viaje solo se pregunta la edad. Hoy sale rosa quien se llama o se llamó «Niña…»; los demás niños, azul. ¿Añadimos «Niño / Niña» junto a la edad y en «Añadir sin la app»?
- ✅ HECHO · Con su inicial cuando tiene nombre. ❓ Dos niños sin nombre salen como «NIÑ» (la regla de siempre para no repetir letras). ¿Lo dejamos?

### 3. Los textos de «Personas del viaje», iguales en las dos vistas
- ✅ HECHO · «CON JUTRIP» y «POR COMPLETAR» para todos (el «SIN JUTRIP» salía también al administrador). 👀 La vista de ALI es la misma pantalla; no la he mirado con su cuenta.
- ✅ HECHO · Fuera el gris «Niño · 4 años» cuando el nombre ya lo dice. Si el niño ya tiene nombre propio, sigue (si no, no se sabría la edad).
- ✅ HECHO · Se quedan «Va sin la app» y «Sus billetes los lleváis vosotros».

### 4. «Renombrar» y «Nombre y apellidos» en UNA opción
- ✅ HECHO · Menú: «Invitar a la app», «Nombre y apellidos» y «Quitar del viaje». Fuera «Renombrar». En un viaje de amigos sigue además «Pago compartido».
- ❓ DUDA · Para dejar las tres filas he quitado «Va sin la app» del menú de una persona «por completar»: un abuelo que entró como «Persona 2» ya no se puede marcar así. ¿Lo quieres de vuelta?
- ✅ HECHO · Hoja con «Cómo lo llamáis», «Nombre y apellidos», la frase y [Guardar], con «VA SIN LA APP · …» (o «POR COMPLETAR · …») arriba.
- ✅ HECHO · Mismos datos de siempre; ponerle nombre no mueve a nadie de grupo. Pruebas de V113z, V115b y V120b al día (V128b no lo necesitaba).

### 5. Pruebas
- ✅ HECHO · Dos cuentas en una base local (nunca producción): familia 2+2 ocupa «Adulto 2»; 3 adultos pregunta sin niños; todos ocupados, persona nueva; la base rechaza el sitio de un niño.
- ✅ HECHO · En pantalla: Roma y Lanzarote, «nuestra ruta» y «la hago yo» (`pruebaV130b`, con capturas en `V130b_capturas/`).
- ✅ HECHO · Añadidas a `pruebaRepaso` (puntos F1, F2 y F3).

## Pruebas pasadas
- `tsc` y `npm run build`: bien. `pruebaDestinos`: 215 comprobaciones, 0 fallos.
- `pruebaRepaso`: 31 puntos en verde (`pruebaV124b` falló en mi copia por un paquete sin enlazar; enlazado, 0 fallos).
- `pruebaV130b` y su parte en pantalla, `pruebaV115b` (y en pantalla), `pruebaV128b` (y en pantalla) y `pruebaV113z`: 0 fallos.
- ❌ `pruebaV120b app` falla en dos comprobaciones de las hojas de reservas y se para. Falla igual sin mis cambios; no la he tocado, es de las hojas del otro Code. Por eso mis dos líneas nuevas de esa prueba no llegan a ejecutarse.
- No se ha usado el Supabase de producción.

## Para volver a mirar en el repaso
- Personas del viaje (lista, menú y «Nombre y apellidos»).
- Entrar en un viaje con el código desde otra cuenta.
- Las caras en «¿Quién va?», Personas del viaje y la cartera.

## SQL que hay que pegar en Supabase (no aplicado)
Archivo `supabase/migrations/0117_los_ninos_no_se_ocupan.sql`. Sin ella la app ya funciona bien.

```sql
-- 0117 (V130b): nadie ocupa el sitio de un niño. NO APLICADA: se pega a mano en el SQL Editor de Supabase, después de la 0100 y la 0108 (se puede pegar entera y repetir). No crea tablas: «Empezar de cero» no cambia.
-- Qué hace: quien entra con su cuenta (por la invitación de una fila o eligiendo «¿Quién eres?») no puede quedar apuntado en el sitio de un niño (17 años o menos, o llamado «Niño…»/«Niña…»).
-- SI NO SE APLICA: la app ya no ofrece ni ocupa nunca el sitio de un niño; solo falta que la base de datos también lo rechace (una app sin actualizar aún podría).

begin;

create or replace function public.es_sitio_de_nino(p_trip uuid, p_persona text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1
    from public.trips t,
         jsonb_array_elements(case when jsonb_typeof(t.route -> 'personasSinJutrip') = 'array' then t.route -> 'personasSinJutrip' else '[]'::jsonb end) x
    where t.id = p_trip and x ->> 'id' = p_persona
      and case when jsonb_typeof(x -> 'edad') = 'number' then (x ->> 'edad')::numeric <= 17 else coalesce(x ->> 'nombre', '') ~* '^\s*niñ[oa](\s|\(|$)' end
  )
$$;
revoke all on function public.es_sitio_de_nino(uuid, text) from public, anon, authenticated;

-- ocupar_persona: igual que la 0100 (la última), más la comprobación.
create or replace function public.ocupar_persona(p_trip uuid, p_persona text) returns boolean
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v text := nullif(left(trim(p_persona), 80), '');
begin
  if v_uid is null or v is null then return false; end if;
  if v <> 'ninguno' and exists (select 1 from public.trip_members m where m.trip_id = p_trip and m.persona_id = v and m.user_id <> v_uid) then return false; end if;
  -- (0117) El sitio de un niño no se ocupa nunca.
  if v <> 'ninguno' and public.es_sitio_de_nino(p_trip, v) then return false; end if;
  update public.trip_members set persona_id = v where trip_id = p_trip and user_id = v_uid;
  return found;
end $$;
revoke all on function public.ocupar_persona(uuid, text) from public, anon;
grant execute on function public.ocupar_persona(uuid, text) to authenticated;

-- canjear_invitacion: igual que la 0108 (la última), más la comprobación.
create or replace function public.canjear_invitacion(p_codigo text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  inv public.trip_invitations%rowtype;
  v_pase public.passes%rowtype;
  v_filas integer;
  v_plaza boolean := false;
begin
  if v_uid is null then raise exception 'Hace falta una sesión.'; end if;
  if coalesce((auth.jwt() ->> 'is_anonymous')::boolean, true) then raise exception 'Primero crea tu cuenta.'; end if;
  if public.codigo_bloqueado() then raise exception 'Demasiados intentos. Espera unos minutos y vuelve a probar.'; end if;
  select * into inv from public.trip_invitations where codigo = upper(trim(p_codigo)) for update;
  if not found then
    perform public.apuntar_fallo_de_codigo();
    return jsonb_build_object('error', 'no_existe');
  end if;
  if exists (select 1 from public.trips t where t.id = inv.trip_id and t.traveler_id = v_uid)
     or exists (select 1 from public.trip_members m where m.trip_id = inv.trip_id and m.user_id = v_uid) then
    -- (0088) Ya estás en el viaje: si la invitación lleva un pase con plaza libre, la plaza es tuya (antes se perdía aquí).
    if inv.pass_id is not null and inv.anulada_en is null then
      select * into v_pase from public.passes where id = inv.pass_id for update;
      if found and v_pase.estado = 'activo' and v_pase.comprador_id <> v_uid
         and not exists (select 1 from public.pass_members pm where pm.pass_id = inv.pass_id and pm.user_id = v_uid)
         and v_pase.usos_usados < v_pase.usos_max then
        insert into public.pass_members (pass_id, user_id) values (inv.pass_id, v_uid) on conflict do nothing;
        get diagnostics v_filas = row_count;
        if v_filas > 0 then
          update public.passes set usos_usados = usos_usados + 1 where id = inv.pass_id;
          update public.trip_members set pass_id = inv.pass_id where trip_id = inv.trip_id and user_id = v_uid and pass_id is null;
          v_plaza := true;
        end if;
      end if;
    end if;
    return jsonb_build_object('trip_id', inv.trip_id, 'ya_estaba', true, 'plaza_dada', v_plaza, 'con_pase', inv.pass_id is not null);
  end if;
  if inv.anulada_en is not null then raise exception 'Esa invitación se ha anulado.'; end if;
  if inv.pass_id is not null then
    select * into v_pase from public.passes where id = inv.pass_id for update;
    if not found or v_pase.usos_usados >= v_pase.usos_max then raise exception 'Ya no quedan usos en esta invitación.'; end if;
    insert into public.pass_members (pass_id, user_id) values (inv.pass_id, v_uid) on conflict do nothing;
    get diagnostics v_filas = row_count;
    if v_filas > 0 then update public.passes set usos_usados = usos_usados + 1 where id = inv.pass_id; end if;
  elsif inv.usos_usados >= inv.usos_max then
    raise exception 'Ya no quedan usos en esta invitación.';
  end if;
  update public.trip_invitations set usos_usados = usos_usados + 1 where id = inv.id;
  insert into public.travelers (id, is_anonymous) values (v_uid, false) on conflict (id) do nothing;
  -- (0108) Todos entran con «Puede editar» (Eric, 24-dic); el administrador baja a quien quiera.
  insert into public.trip_members (trip_id, user_id, invited_by, permiso, pass_id) values (inv.trip_id, v_uid, inv.creada_por, 'editar', inv.pass_id);
  -- (0100) La invitación de una persona «por completar»: quien entra ocupa su sitio, si nadie lo ha ocupado antes.
  -- (0117) El sitio de un niño no se ocupa nunca.
  if inv.persona_id is not null and not public.es_sitio_de_nino(inv.trip_id, inv.persona_id) and not exists (select 1 from public.trip_members m where m.trip_id = inv.trip_id and m.persona_id = inv.persona_id) then
    update public.trip_members set persona_id = inv.persona_id where trip_id = inv.trip_id and user_id = v_uid;
  end if;
  delete from public.intentos_codigo where user_id = v_uid;
  return jsonb_build_object('trip_id', inv.trip_id, 'ya_estaba', false, 'con_pase', inv.pass_id is not null);
end $$;
revoke all on function public.canjear_invitacion(text) from public, anon;
grant execute on function public.canjear_invitacion(text) to authenticated;

commit;

-- COMPROBAR (debe salir true en las tres columnas):
-- select to_regprocedure('public.es_sitio_de_nino(uuid,text)') is not null as funcion,
--        position('es_sitio_de_nino' in pg_get_functiondef('public.ocupar_persona(uuid,text)'::regprocedure)) > 0 as al_elegir,
--        position('es_sitio_de_nino' in pg_get_functiondef('public.canjear_invitacion(text)'::regprocedure)) > 0 as al_entrar;
```
