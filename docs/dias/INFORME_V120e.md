# INFORME V120e · Entradas, free tour y excursiones; seguro y «Útil para el viaje»

Marcas: ✅ hecho · 👀 hecho sin ver en pantalla · ❌ no hecho · ❓ duda.

## 1. Entradas, free tour y excursiones
- ✅ Con un QR por persona: fila «Entradas · 3 de 4» (✓ solo si están todas) y una fila por persona, TÚ primero, con su ✓ (abre su QR) o «+ Añadir la de ALI». Sin asiento ni tipo. (RESERVAS › Entradas y Excursiones.)
- ✅ Con un papel para todos: «✓ Tu reserva · caras» y un solo desplegable (punto de encuentro, nº de reserva). Se dice «Nº de reserva», no «Localizador» (V115a).
- 👀 En la hoja: «Más datos» con los textos compartidos y, fuera, el bloque «Las entradas» [+ Foto o archivo] con miniatura, [Ver] y [Cambiar]. Visto en la entrada; el free tour y la excursión usan el mismo bloque, sin ver en pantalla.
- ✅ «Quién va» y «qué entradas están subidas» van aparte: puede faltar la de ALI aunque vaya.
- 👀 Un papel con QR se ve como QR (icono arriba del billete y QR grande deslizando): era lo que ya había; no se ha cambiado ni vuelto a mirar.
- 👀 El QR al subir decide: varios, uno por persona; uno solo con varios marcados, «¿Esta entrada vale para los 4? · Solo hemos encontrado un QR» [Sí, para todos] [No, solo la mía]. La hoja de la pregunta no se ha visto en pantalla; el reparto está probado en las cuentas.
- 👀 Free tour sin precio (como estaba). Los niños, con «Niño» en su fila.

## 2. Entradas: los casos raros
- ✅ Quien no va no recibe preguntas: «Por reservar», como siempre; «Solo por fuera» sigue igual.
- ✅ «(caras) Ya entran a las 09:00» dentro de «Por reservar». El botón es el normal ([Reservar entrada]).
- ✅ Quien va a otra hora: bajo tu tarjeta, «Va / Van a otra hora · 12:00».
- 👀 Al poner la suya de las 12:00 sale de la de las 10:00, con «PEPE ya no está en la de las 10:00 · Deshacer» (a quien va invitado). La salida está probada; el aviso no se ha visto en pantalla.
- ✅ «Veré el Panteón por fuera», en una línea más estrecha.

## 3. «Útil para el viaje»
- ✅ «+ Añadir otra reserva» en azul noche.
- ✅ Tarjetas al 72 %, con la siguiente asomando, puntitos y «5 % dto.» en dorado.
- ✅ eSIM y tarjeta son de cada uno, sin «¿Quién va?». (El seguro «Ya tengo seguro», visto; eSIM y tarjeta usan lo mismo, sin ver en pantalla.)

## 4. El seguro
- ✅ Uno por grupo cubierto.
- ✅ Hoja «Tu seguro»: Compañía, Desde, Hasta, Urgencias 24 h, «Más datos» (Nº de póliza), «La póliza» [+ Foto o archivo], «¿A quién cubre?» con todos marcados y su texto, precio y «¿Quién lo ha pagado?». (La subida de la póliza, sin probar.)
- ✅ La tarjeta: compañía, «Seguro de viaje · 24 – 27 dic», la línea verde de urgencias (llama al tocarla) y «✓ Tu seguro · caras · precio». 👀 Al abrirla, Nº de póliza y «La póliza [Ver]».
- ✅ «Ya tengo seguro» es solo de quien lo pulsa: «✓ Ya tienes seguro · Banco».
- ✅ Quien no está cubierto ve la tarjeta sin marcar.
- 👀 El título del progreso no cambia; el ✓ de «Seguro de viaje» va por persona.
- ❓ El precio del seguro de quien va invitado no entra en el presupuesto, ni se guarda quién lo pagó. ¿Quieres que entre? (DECISIONES_V120e.md)

## SQL para pegar en Supabase (DESPUÉS de la 0103)
La app funciona sin él; hasta entonces la póliza y lo de cada invitado se quedan en su móvil.

```sql
-- V120e · Seguro y «Útil para el viaje». Los documentos del viaje admiten también 'seguro' (la póliza y el seguro de quien no puede cambiar el viaje) y 'util' (la eSIM, la tarjeta o
-- «Ya tengo seguro» de quien va invitado). NO hacen falta reglas nuevas: mandan las de la 0095 (los ve quien los subió y las personas de `para`), así que lo de «util» es solo de cada uno.
-- Pegar DESPUÉS de la 0103. No crea tablas: `empezar_de_cero` no cambia. Se puede pegar más de una vez.
begin;

alter table public.documentos_de_entrada drop constraint if exists documentos_de_entrada_tipo_check;
alter table public.documentos_de_entrada add constraint documentos_de_entrada_tipo_check check (tipo in ('entrada', 'excursion', 'vuelo', 'tren', 'bus', 'ferry', 'alojamiento', 'coche', 'seguro', 'util'));

commit;
```

Comprobación:

```sql
-- Debe devolver una fila con 'true'.
select pg_get_constraintdef(oid) like '%seguro%' and pg_get_constraintdef(oid) like '%util%' and pg_get_constraintdef(oid) like '%alojamiento%' as tipos
from pg_constraint where conname = 'documentos_de_entrada_tipo_check';
```

## Pruebas
- `tsc` y `npm run build`: bien.
- `pruebaV120e app` (Roma y Lanzarote, «nuestra ruta» y «la hago yo»): 0 fallos.
- `pruebaDestinos`: 215 comprobaciones, 0 fallos. `pruebaJutrip`: 130, 0 fallos.
- `pruebaV113x` (puesta al día), `V113z`, `V114d`, `V119a`, `V120b`, `V120c`, `V120d`: 0 fallos.
- Fallos en partes que no se han tocado: `pruebaV113g` 6 (hoja «Tu entrada» de DÍAS), `pruebaV75` 4 (datos de tren y ferry), `pruebaV106c` 8 (segundo coche).
- NO se han pasado la batería completa ni `pruebaV36_cliente`: van en la V120h.
