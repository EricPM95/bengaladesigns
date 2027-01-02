# Qué necesita el Mapbox de verdad (V136a, 2-ene)

Desde la V136a, el desarrollo y las pruebas no hablan con `*.mapbox.com` salvo con `PERMITIR_MAPBOX_REAL=1`.

## Pruebas que no se pasan sin el interruptor
- `pruebaV41_globo`: mira el globo de verdad (proyección, cuántas veces carga el mapa, si se mueve). Sin Mapbox falla; no es un fallo de la app.

## Aviso
No se ha pasado la batería completa después de este cambio. Si en la próxima batería falla otra prueba que mire un mapa de verdad, se apunta aquí.

## Partes del trabajo que sí lo necesitan
- Mirar en el ordenador un mapa de verdad (globo, mapas de días, «Tu viaje en el mapa»).
- Buscar una ciudad que no esté en `src/dev/lugaresDeDesarrollo.ts`.
- Construir datos: `buildTravelMatrix.mjs`, `construirMatrizCoche.mjs`, `lanzaroteCoordenadasRestaurantes.mjs`, `validar.mjs`.
