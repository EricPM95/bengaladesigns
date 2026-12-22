# Decisiones V113p (billete por dentro)

- Regla de Eric aplicada: escribir los datos a mano es GRATIS; del pase solo va el DOCUMENTO (subirlo, el QR dorado, las cajas grandes).
- Pieza nueva `FilasDeDatos.tsx` (lista fina con icono, cajas grandes, nombres de documento, fila cerrada «✓ Tarjeta de embarque · Asiento 14C»). Nunca filas ni cajas con «—».
- `BotonAnadirDocumento` con `aMano` abre SIEMPRE la hoja pequeña (Design G): [Subir…] con candado sin pase, [Escribir los datos] sin candado.
- Quitado: botón «Ampliar» / bloque oscuro (solo el QR de arriba abre la tarjeta grande; con varias personas queda el bloque que se desliza), caja discontinua «Falta tu tarjeta de embarque», caja de PRECIO suelta del vuelo (ahora la última fila de la lista del billete principal), «Sube tu entrada» → «Añade tu entrada» (botón de fila con QR).
- Aviso del pase: fuera de la hoja «Tu vuelo»; sin pase va lo último del bloque «Llegada y vuelta» (`AvisoDelPaseEnBloque`). Texto cambiado a «…para que tengas una buena experiencia de viaje.» (también en la página del pase de `avisoPaseTextos.ts`).
- Embarque y puerta: campos nuevos opcionales en el billete (`embarque`, `puerta`, guardado en el móvil, sin migración). Ningún lector los rellena todavía: las cajas grandes enseñan asiento, terminal y, si faltan, la duración.
- DUDA para Eric: «Escribir los datos» abre la hoja de datos que ya existe (en el vuelo, `HojaDatosDelBillete`, con el cursor en el primer campo vacío). La hoja nueva con «Más datos» abierto es la V113q: no se ha hecho aquí.
- Las cajas grandes de entrada, excursión, alojamiento y tren/bus son simples (hora, personas, localizador, asiento/coche); si Design quiere otras, se cambian en `CajasGrandes`.
- NO pasado: batería, pruebaDestinos, pruebaJutrip. NO se ha escrito `pruebaV113p.mjs`. Las pruebas viejas que buscan `data-falta-tarjeta`, `data-billete-ampliar`, `data-precio-vuelo`, `data-extra-codigo`, `data-caja-dato` o «Sube tu entrada» (V107a/b, V108c/d, V75, 10N*, 10S*) probablemente fallen y NO se han puesto al día (modo rápido): quedan pendientes.
- No se ha abierto ningún navegador ni servidor. Sin capturas.
