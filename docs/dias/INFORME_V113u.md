# INFORME V113u · Personas del viaje: con Jutrip y sin Jutrip

**Hecho:** «Personas del viaje» con tres partes (CON JUTRIP, POR COMPLETAR, SIN JUTRIP); [Añadir a alguien] con dos opciones directas («Invitar al viaje» y «Añadir solo su nombre»); Renombrar en las dos partes sin cuenta; atajo A (al crear el viaje en familia o con amigos las personas salen «por completar», en nuestra ruta y en «la hago yo»); atajo B (billete de varias personas en un viaje solo: «¿Añadimos a Alicia y Leo?»); invitar después a alguien sin Jutrip y que se lleve sus billetes y entradas. Las personas sin Jutrip cuentan en los billetes (N de M, «Los de cada uno», subir todos a la vez, QR grande).

**Sin migración** (las personas viven en la ruta; las filas de billetes de quien no tiene cuenta llevan `persona_id` vacío). Nada que pegar en Supabase.

**Pruebas:** tsc 0 errores; build ok. NO pasadas (modo rápido): batería, pruebaDestinos, capturas, prueba con dos cuentas. Nada probado en pantalla. Detalle y dudas en `docs/dias/DECISIONES_V113u.md`.

**Procesos:** sin Vite, sin Chrome de prueba, API no tocada.
