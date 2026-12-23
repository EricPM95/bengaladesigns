# INFORME V113z (22-dic): grupo, personas, precios y QR en grande

Modo rápido: sin capturas, sin batería.

## Qué se hizo
- **Personas del viaje:** solo «CON JUTRIP» y «POR COMPLETAR»; renombrar no mueve a nadie; filas como la captura 07 (genéricas con lápiz, todas con [Invitar] y flechita; al tocar: Renombrar / Quitar del viaje); sin textos grises; orden (nombradas primero); en pareja sale «Persona 2».
- **Precio total** en «Más datos» de toda reserva; fuera «Tu parte» y «La compró…». Los gastos del grupo en la cartera los ven solo quien los apuntó, quien los pagó y para quién son.
- **Cada uno ve solo lo suyo:** hoteles, coches, entradas, excursiones y vuelos de otras personas ya no salen. «¿Para quién?» viene marcado con la gente del viaje en vuelos y reservas nuevas.
- **Coche 2:** su dinero entra en el presupuesto y las cuentas (clave `coche:<id>`); al quitar un coche se limpia y se recoloca.
- **QR en grande** azul noche, cuadrado, con solo «de quién es» arriba; vale para vuelo, tren, bus, ferry, entrada y excursión.
- Migración de la V113t pasada a `supabase/migrations/0099_billetes_en_grupo.sql` (ya aplicada en Supabase; se puede volver a pegar).
- «No hay otro día para X en tu viaje.» en «la hago yo». Foto de «Foto sin ubicación» al mismo hueco del álbum. El aviso de ubicación de HOY ya se reintenta la próxima vez que se abre HOY (sin cambio).

## Qué necesita Eric
- Nada que aplicar: **no hay migración nueva** (la 0099 es la de la V113t, ya aplicada).
- Contestar las dudas de `docs/dias/DECISIONES_V113z.md` (sobre todo: ¿la vista «total» del presupuesto también esconde reservas en las que no vas?).

## Pruebas
- Pasan: `npx tsc -p tsconfig.app.json --noEmit` (0 errores), `npm run build`, `pruebaV113z` (nueva, cuentas puras: personas, precio, ve solo lo suyo, reparto 100 € entre 3, claves de coche), `pruebaV113v` (puesta al día: «Precio») y `pruebaV113x`.
- **NO pasadas (modo rápido):** `pruebaDestinos`, `pruebaJutrip`, la batería y las pruebas con navegador de reservas/billetes/QR (V111k, V113n, V113p, V113q, V113t, V107a…). Alguna puede esperar el QR antiguo (fondo blanco, pie con asiento y «Localizador» en dos líneas) o el bloque «Tu parte»; hay que repasarlas en la próxima batería.
- Nada se probó a ojo en pantalla: el QR nuevo y las filas de personas están hechos del dibujo pero sin captura.

## Procesos
- Servidor de la API (8787): lo reinicié (había uno, pid 23328, lo paré y arranqué otro, pid 8640, prioridad baja) porque cambié `server/engine`. Sin Vite, sin Chrome de prueba, nada más abierto.
