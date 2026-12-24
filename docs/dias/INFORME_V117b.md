# Informe V117b: el final del viaje y el libro

Marcas: ✅ hecho (y visto en pantalla o comprobado con prueba) · 👀 hecho sin ver en pantalla (hay que mirarlo) · ❌ no hecho · ❓ duda.

No se ha usado el Supabase de producción ni el interruptor `PERMITIR_SUPABASE_REAL`.

## 1. Después del viaje, fuera el botón de la cámara
- ✅ La cámara flotante desaparece al acabar el viaje (`CamaraDeViajeGlobal.tsx`). Visto en el móvil de prueba.
- 👀 Las fotos de galería subidas desde [Subir mis fotos] o el álbum, con pase y dentro de los 30 días, ganan su recompensa (`BotonFoto.tsx`, `lib/reclamar.ts`). Línea «Aún puedes ganar N recompensas con tus fotos · quedan X días» en «Guarda tus recuerdos», solo con pase (`TarjetaRecuerdos.tsx`).

## 2. Cuándo se da el viaje por terminado
- ✅ Una sola regla (`shared/viaje/finDelViaje.js`): hora de llegada de la vuelta; sin ella, las 00:00 del día siguiente. Comprobada con `pruebaV117b`.
- ✅ La usan HOY, la cámara, RUTA, el resumen y el mapa (la app y el servidor).
- 👀 Notificación «Tu resumen de Roma está listo ✨» 60 min después; si cae de noche, a las 9:00; horas del móvil. La hora está comprobada con `pruebaV117b`; la notificación no se puede ver en el ordenador.
- ✅ La primera vez que se abre la app después, sale la secuencia; la notificación no es pantalla.
  - ✅ Con pase: resumen con el bloque del mapa y [Seguir] (visto). 👀 Las pantallas siguientes (vuelta al mundo y «¡Tu colección crece!») no salen en el modo de prueba sin servidor.
  - ✅ Sin pase: la pantalla de siempre «Resumen de tu viaje a Roma», con su título y su aspecto, sin lo ganado y con el bloque del mapa (visto). 👀 «Hasta N recompensas» sin «Ahora no», con la cruz.
  - El sello se hace en la V117c.
- 👀 Subir de nivel o de rango justo detrás de la pantalla que da la EXP (`NivelDeViaje.tsx`, turnos de `fila.ts`).
- ✅ Bloque «Tu viaje en el mapa» debajo de las fotos en los dos resúmenes (visto). Sin pase cuenta los sitios con foto; sin ninguno dice «Cada día se suma al acabar» (así era en la V115b).
- ✅ El collage no se ha hecho.

### Corrección de Eric a la §2 (la pantalla del resumen)
- ✅ El resumen es el que ya teníamos: no se ha cambiado su título ni su aspecto; solo lleva el bloque «Tu viaje en el mapa» y, dentro de la secuencia, [Seguir] como único dorado ([Compartir] pasa a claro y el pasaporte no sale ahí).
- ✅ Sin pase se había quedado con el título «Roma, ya es tuya»: corregido.
- ❓ Con algo ganado, el título que tiene la app desde la V110c es «Roma, ya es tuya», y lo he dejado. Si también ahí quieres «Resumen de tu viaje a Roma», es una línea.

## 2b. La ventana del libro
- ✅ Va fuera de la secuencia.
- 👀 Sale 24 h después de la hora de la notificación; de noche, a las 9:00 (hora comprobada con `pruebaV117b`). La ventana sí se ha visto al abrir la app pasados dos días.
- 👀 Con la app cerrada, notificación «Tu viaje a Roma merece un libro 📖»; una vez por viaje.
- ✅ Una sola pantalla como la captura 05 (`VentanaDelLibro.tsx`); al tocar, «Te avisaremos ✨» (visto en Roma y Lanzarote).
- 👀 El botón del libro de «Tu viaje en el mapa» abre la misma ventana. ❓ No existían ni el botón ni la pantalla «Próximamente»: he puesto [Crea tu libro de viaje] dentro del mapa, con el viaje terminado. ¿Vale ahí?
- ✅ Imagen de cada destino en WebP (`public/libro/`, `data/libro/libro.json`), con los bordes fundidos; sin imagen propia, la de Roma.

## 3. «Ver el Pase» o «Comprar el Pase»
- 👀 «Hasta N recompensas»: [Comprar el Pase Roma], directo a los precios.
- 👀 [Ver el Pase X] hasta abrir el libro de ese destino; después [Comprar el Pase X] (`lib/botonDelPase.ts`). ❓ Los candados «Ver», la pastilla de RUTA y las tarjetas de una pieza siguen abriendo el libro. ¿Los cambio también?

## 4. Respuestas a tus dudas
- ✅ «Tu viaje en el mapa» en RUTA, solo después del viaje (no se ha cambiado).
- 👀 «+» dorado pequeño en el bloque «Álbum» con fotos; abre [+ Añadir fotos].
- ✅ Texto al invitar: se queda.
- ✅ Ferry PUERTO · BARCO · ASIENTO: se queda.
- ✅ Categoría «Comida»: no se ha añadido.
- ✅ El texto para CLAUDE.md está en `DECISIONES_V117b.md` (lo añade el coordinador).

## Otras dudas
1. ❓ Con solo la hora de salida de la vuelta (sin la de llegada), el viaje acaba a las 00:00 del día siguiente. ¿Vale?
2. ❓ Un viaje terminado hace menos de 30 días cuyo resumen no se vio lo enseñará al abrir la app. A los 30 días ya no salen solos ni el resumen ni el libro.
3. Reclamar desde el álbum solo funciona con ese viaje abierto.
4. El zip del sello y «Sello pasaporte - paquete para Code.zip» son idénticos.

## SQL (migración 0101, sin aplicar)
Sin ella la app funciona: el [Avísame] queda apuntado solo en el móvil. Comprobación: `docs/dias/COMPROBAR_0101.sql`.

```sql
begin;
alter table public.travelers add column if not exists avisar_libro_en timestamptz;
create or replace function public.apuntar_aviso_libro() returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or coalesce((auth.jwt() ->> 'is_anonymous')::boolean, true) then return; end if;
  update public.travelers set avisar_libro_en = coalesce(avisar_libro_en, now()) where id = auth.uid();
end $$;
revoke all on function public.apuntar_aviso_libro() from public, anon;
grant execute on function public.apuntar_aviso_libro() to authenticated;
commit;
```

## Pruebas
- `tsc` y `npm run build`: bien.
- `pruebaV117b`: 33 comprobaciones, 0 fallos.
- En verde: pruebaJutrip, pruebaDestinos, pruebaV100_rutas (70/0), pruebaV36_cliente, pruebaV93c, pruebaV96e, pruebaV97a, pruebaV110a, pruebaV110c, pruebaV110d, pruebaV113m, pruebaV111f, pruebaV84, pruebaV98, pruebaV28b, pruebaV37_sello, pruebaV37_textos, pruebaV11, pruebaV115b, pruebaV113k.

**Fallan, y qué es cada una (la app no la he podido dar por rota en ninguna de las que he mirado):**
- `pruebaV14`: prueba vieja. Espera que el resumen del viaje estampe (ya no, V117c) y el recuento de fotos de antes de la V110c.
- `pruebaV79_a` (11 líneas): prueba vieja del resumen (V110c).
- `pruebaV36C` (1): dos tarjetas del estudio enseñan lo mismo (emblemas). No he tocado el estudio.
- `pruebaV36_servidor` (1): el aviso de `vercel.json` y los cron. No he tocado ese archivo.
- `pruebaV97e` (1): el botón del álbum de «Mis viajes» (cambió en la V116a).
- `pruebaV15` (1): las fechas de la tarjeta de RUTA (cambió con el diseño de la V111e).
- `pruebaV102b` (1): la pantalla de carga de «Presumir de mi colección». No toco esa pantalla, pero **no he comprobado si fallaba antes**.
- `pruebaV86i`: «Tu primer día» espera detrás de la tarjeta de Navidad.

La batería completa no la he pasado.
