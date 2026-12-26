# Informe V124g · Presupuesto

Visto en pantalla = en el Chrome de prueba (390 de ancho, Roma y Lanzarote, «nuestra ruta» y «la hago yo», sin Supabase), con un coche de 400 € y un grupo de amigos de 4.
No se ha usado `PERMITIR_SUPABASE_REAL`. Nada ha tocado producción. No se ha abierto ningún `.env`.

**Hay que pegar una migración: la 0110** (abajo). Solo hace falta para el aviso del punto 6.

## 1. Pasar un gasto a «Mi cuenta» (1A–1D)
- Interruptor «Mi cuenta | Cuenta conjunta / del grupo» arriba de la hoja: ✅ HECHO (visto en la hoja de precio de una reserva; `InterruptorMiCuenta`).
- El mismo interruptor en la hoja de un gasto apuntado a mano (sustituye al bloque «Cuenta» de en medio): 👀 HECHO SIN VER EN PANTALLA.
- «Nadie te debe nada por esto.»: ✅ HECHO.
- El gasto sale de la cuenta compartida y suma entero en «Mi cuenta» de quien lo pagó: ✅ HECHO.
- Los que van siguen marcados y ven la reserva: 👀 HECHO SIN VER EN PANTALLA (no se toca «¿Quién va?»).
- Etiqueta «Mi cuenta» en su línea: ✅ HECHO.
- Por defecto, como antes, sin preguntas nuevas: ✅ HECHO.
- Solo lo toca quien lo pagó; a los demás, apagado con «Necesitas permiso para editar»: 👀 HECHO SIN VER EN PANTALLA.
- ❓ DUDA: si lo pagaron dos o más, el interruptor está apagado. ¿Vale?
- ❓ DUDA: un invitado con «Recomendar» que pagó una reserva del viaje no puede pasarla a «Mi cuenta» (no puede escribir en el viaje). ¿Hace falta que pueda? Pediría otra migración.
- ❓ DUDA: un gasto que ya es «solo tuyo» sale marcado y fijo; no se pasa a la común desde ahí. ¿Debería poderse?

## 2. Pago compartido (2A–2D; solo viajes de amigos)
- Bloques en «Personas del viaje» («ALI y ERIC · Pago compartido») y «Paga solo»: ✅ HECHO.
- [Añadir a alguien] abajo: ✅ HECHO (el de siempre).
- Menú de la persona con «Pago compartido» el último antes de «Quitar del viaje»: ✅ HECHO (visto en la persona con cuenta; en la de «sin Jutrip», 👀 sin ver).
- En un viaje de amigos, quien administra puede tocar su propia fila (solo sale «Pago compartido»): 👀 HECHO SIN VER EN PANTALLA.
- Hoja «Pago compartido» con su pregunta, caras, texto gris y [Guardar]: ✅ HECHO. Los que ya comparten con otros, apagados: 👀 sin ver.
- «¿Quién debe a quién?» por grupos, con «Han pagado» y el saldo, sin deudas dentro del grupo: ✅ HECHO.
- Los niños van con su familia: 👀 HECHO SIN VER EN PANTALLA (como antes, los niños no cuentan al repartir).
- Sin cuentas nuevas: ✅ HECHO.
- SQL: no hace falta; se guarda dentro del viaje.

## 3. Pagar una parte (3A–3C)
- Hoja «¿Cuánto te ha pagado?» con el importe entero, las dos iniciales, la moneda, el texto gris y [Guardar]: ✅ HECHO.
- Con 50, queda el resto y en «Pagos hechos» «ALI · 50 €» con [Deshacer]: ✅ HECHO.
- La fecha en «Pagos hechos»: 👀 HECHO SIN VER EN PANTALLA (ya estaba).
- Lo marca quien cobra: ✅ HECHO. **Cambio:** quien debe ya no puede marcarlo. Si quien cobra no tiene la app, lo marca quien puede editar.

## 4. Tu saldo en «Mi cuenta» (4A–4C)
- El número grande se queda: ✅ HECHO.
- Pastilla «Te deben…» en verde, con su flecha, que abre «¿Quién debe a quién?»: ✅ HECHO.
- «Debes…» en rojo y «Estás en paz» en dorado: 👀 HECHO SIN VER EN PANTALLA.
- En la cuenta común, «¿Quién debe a quién?» con todas las deudas, las tuyas primero: 👀 HECHO; la pantalla se ve, pero no la tarjeta de la común con deudas de terceros.

## 5. Comprobaciones
- Quien entra más tarde no carga con lo de antes: 👀 HECHO SIN VER EN PANTALLA (probadas las cuentas). Lo apunta el móvil de quien administra al ver a la persona nueva.
- Cambia un precio estando en paz y sale la diferencia sin borrar pagos: ✅ HECHO (prueba de cuentas; ya funcionaba).
- El Coliseo salía como «Ruta»: ✅ HECHO, ahora hay categoría «Entradas».
- «Billete de ALI» salía en «Mi cuenta» y no en la conjunta: 👀 HECHO SIN VER EN PANTALLA: ahora, si cuenta en tus deudas, tiene su línea también en la común.
- El caso de Eric, línea a línea (4 personas, a partes iguales):

| Gasto | Lo pagó | Cada uno |
|---|---|---|
| Coliseo, Foro y Palatino, 100 € | ERIC | 25 € |
| Billete de ALI, 150 € (deducido de «tu parte 37,50 €») | ALI | 37,50 € |

| Persona | Pagó | Le toca | Saldo |
|---|---|---|---|
| ERIC | 100 € | 62,50 € | +37,50 € |
| ALI | 150 € | 62,50 € | +87,50 € |
| ERICC | 0 € | 62,50 € | −62,50 € |
| ABUELA | 0 € | 62,50 € | −62,50 € |

Para quedar en paz: ERICC paga 62,50 € a ALI; ABUELA paga 25 € a ALI y **37,50 € a ERIC**. Es la frase de la captura. «Mi cuenta» 72,50 € = 37,50 + 25 + 10 de la cena.
La cuenta estaba bien hecha; lo que fallaba es que el billete no se veía en la conjunta.
Sin ese billete, los tres te deben 25 € cada uno.
- ¿Lo deja bien la limpieza de la V123d? ❓ DUDA, no lo puedo asegurar sin los datos reales. La V123d hace que mande el vuelo que puso cada uno y que no se quede en un solo móvil una fila rechazada; no borra una fila que ya esté guardada en la base. Si el billete de 150 € no existe de verdad, ¿lo ves en RESERVAS para borrarlo, entrando como ALI?

## 6. Aviso al quitar a alguien
- «ERIC ha quitado a PEPE del viaje» en la campana de los demás que siguen: 👀 HECHO SIN VER EN PANTALLA. **Sale solo cuando se pegue la 0110** (probada en una base de prueba).
- Sin sonido: ✅ HECHO.
- No va como notificación al móvil (solo van las 6 de siempre).

## Al terminar
- tsc, build y pruebaDestinos antes de subir: ✅ HECHO.
- Commit y push sin `--force`: ✅ HECHO.
- Cerrar servidores y navegadores: ✅ el Vite que abrí está cerrado y no queda ningún Chrome de prueba. ❌ La API del puerto 8787 (PID 11344) ya estaba encendida y no la arranqué: la dejo para que la pare quien coordina.
- Reiniciar el api-server: ❌ NO HECHO (no se deja servidor; `shared/avisos/textos.js` cambia, así que la próxima vez que arranque ya lo lleva).
- No apagar el PC: ✅ no se ha apagado ni programado.

## Pruebas (una a una, 1 Chrome)

| Prueba | Resultado |
|---|---|
| `tsc` y `npm run build` | sin errores |
| `pruebaDestinos` | 215, 0 fallos |
| `pruebaJutrip` | 130, 0 fallos |
| `pruebaV124g` (nueva, con la app) | 0 fallos |
| `pruebaV120c`, `V120d`, `V120e`, `V120g`, `V121b`, `V122` | 0 fallos |
| `pruebaV123a`, `V123b`, `V123c`, `V123d`, `V124b` | 0 fallos |
| `pruebaTanda10N2`, `10N3_cuentas`, `10S4_F` | 0 fallos |
| `pruebaV36_servidor`, `pruebaV36B` | 0 fallos |
| `pruebaV37_textos` | 15, 0 fallos |

`pruebaV36_cliente` no se pasó (ya se sabía que no termina). Sin batería completa.
Puestas al día por el cambio de textos y reglas: `10N2`, `10N3_cuentas`, `10S4_F` y `V123a`.
Después de `pruebaV36*` no se ha tocado nada que pregunte a Supabase salvo la llamada `avisar_persona_quitada` (una vez, al quitar a alguien).

## Migración 0110 (sin aplicar)

```sql
begin;

create or replace function public.avisar_persona_quitada(p_trip uuid, p_nombre text) returns integer
language plpgsql security definer set search_path = public as $$
declare
  v_destino text;
  v_quien text;
  v_nombre text := nullif(left(trim(coalesce(p_nombre, '')), 40), '');
  v_n integer := 0;
begin
  if auth.uid() is null or not public.es_dueno(p_trip) or v_nombre is null then return 0; end if;
  select route ->> 'destination' into v_destino from public.trips where id = p_trip;
  select nullif(trim(split_part(coalesce(nombre, ''), ' ', 1)), '') into v_quien from public.travelers where id = auth.uid();
  insert into public.avisos (user_id, tipo, clave, payload)
  select m.user_id, 'reserva_grupo', 'quitaron:' || p_trip || ':' || m.user_id || ':' || gen_random_uuid(),
         jsonb_build_object('trip_id', p_trip, 'destino', v_destino, 'caso', 'persona_quitada', 'quien', v_quien, 'quien_id', auth.uid(), 'nombre', v_nombre)
    from public.trip_members m
   where m.trip_id = p_trip and m.user_id <> auth.uid();
  get diagnostics v_n = row_count;
  return v_n;
end $$;
revoke all on function public.avisar_persona_quitada(uuid, text) from public, anon;
grant execute on function public.avisar_persona_quitada(uuid, text) to authenticated;

commit;
```

Comprobar (`docs/dias/COMPROBAR_0110.sql`; las tres filas en `true`):

```sql
select 'la función del aviso existe' as que, to_regprocedure('public.avisar_persona_quitada(uuid, text)') is not null as bien
union all select 'la puede usar quien tiene cuenta', has_function_privilege('authenticated', 'public.avisar_persona_quitada(uuid, text)', 'execute')
union all select 'no es pública', not has_function_privilege('anon', 'public.avisar_persona_quitada(uuid, text)', 'execute');
```

No crea tablas, así que «Empezar de cero» no cambia.

## Propuesta para CLAUDE.md

> ## V124g: «Mi cuenta», pago compartido y pagar una parte
> Un gasto pasado a «Mi cuenta» (`route.enMiCuenta`, solo quien lo pagó y si pagó él solo) sale de la cuenta compartida y de las deudas. En viajes de amigos, «Pago compartido» (`route.pagoCompartido`) hace las deudas entre grupos, nunca dentro (`lib/frasesDeCuentas.ts`). Un pago lo marca quien cobra y puede ser parte. Quien entra más tarde no carga con lo de antes (`route.antesDeEntrar`). Todo lo que cuenta en tus deudas tiene su línea en la cuenta común. `pruebaV124g` lo vigila.

Detalle en `docs/dias/DECISIONES_V124g.md`.
