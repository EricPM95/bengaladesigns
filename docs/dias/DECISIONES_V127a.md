# Decisiones V127a

- **Una sola regla para las tarjetas** (`lib/asignarTarjetas.ts` + `reservas/SubirTarjetas.tsx`): botón de abajo, fila, tarjeta grande y HOY/DÍAS. Antes cada puerta tenía la suya y por eso el aviso de «era de ALI» no salía.
- **Quitado** (lo pide el encargo): «Guardarla como La reserva», «Usarla para rellenar el vuelo», «Subir otra» y «Rellenar a mano» de esos avisos, y la línea gris suelta de arriba de la hoja.
- **El botón de abajo es gratis** (sin candado): la tarjeta se lee en el móvil.
- **Nombre desconocido subido en una fila concreta** (un apodo como ABUELO): se sigue preguntando «Es de X, no de Y» con «Elegir a alguien del viaje». Por el botón de abajo (sin fila), aviso y [Entendido]. Ver duda en el informe.
- **«No es de tu viaje» en hotel, coche, entradas y otras reservas:** se decide por las fechas (ningún día del papel cae en el viaje, con un día de margen). La ciudad del hotel no se compara (un hotel a las afueras daría falsos avisos). Escribiendo a mano sigue el aviso de siempre, sin prohibir.

## Para CLAUDE.md (propuesta)
- Las tarjetas de embarque se suben SIEMPRE por `useSubirTarjetas`; en su sitio solo entran tarjetas, y cada puerta acepta solo lo suyo.
