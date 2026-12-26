# V124e · «Tu viaje en el mapa»: la portada y la animación nueva

## Punto por punto

### 1. La portada del bloque (captura 09)
- ✅ HECHO — En RUTA al acabar el viaje, en la página del viaje (Perfil › Mis viajes › el viaje) y en el resumen del viaje: el mapa ocupa toda la tarjeta, se funde en blanco abajo y encima van «Tu viaje en el mapa», un puntito por día, «N días · N paradas» y [Ver mapa]. En la página del viaje, junto al Álbum, es la versión pequeña.
  - 👀 HECHO SIN VER EN PANTALLA — La versión a media anchura (con fotos en el álbum, al lado de «Álbum»): la prueba V118a la mide, pero no la he mirado en captura.
- ✅ HECHO — Es un dibujo fijo del destino: calles, hasta 4 líneas de colores, fotos nuestras de sus sitios, algún «+1» y un pin en gris con «+2». No es el mapa del viaje.
- ✅ HECHO — Real: «N días · N paradas» y los puntitos. Cuentan TODOS los días del viaje, también llegada y vuelta sin paradas, en el bloque, en el resumen y dentro del mapa.
- ✅ HECHO — Genérico: se compone sola con los sitios y fotos de cada destino y se guarda como imagen en el móvil (30 días). Visto en Roma y Lanzarote. La primera vez tarda un segundo o dos; después sale al momento. No se guarda en nuestro servidor porque las condiciones de Mapbox no lo permiten.
  - 👀 HECHO SIN VER EN PANTALLA — Sin conexión con Mapbox salen calles dibujadas.
- ❓ DUDA — En el resumen del viaje, la cifra de arriba dice «49 paradas» y el bloque de debajo «44 paradas» (viaje de prueba de Roma): la de arriba cuenta también cosas que no son paradas del mapa. Ya pasaba. ¿Las igualo?

### 2. Por dentro: la animación y la pantalla
- ✅ HECHO — A pantalla completa y solo [Saltar]; los pins caen por orden del viaje y la cámara se acerca un poco a cada uno; unos 3,5 s; al acabar, confeti, y entran las pastillas, el resumen y [Crea tu libro de viaje]. Como antes, sale la primera vez que se abre (y con cada día nuevo, solo ese día).
  - ❓ DUDA — ¿La quieres cada vez que se abre?
  - ❓ DUDA — En la carpeta no estaba el dibujo «La animación al abrir · 4 momentos»; la he hecho con tu descripción y el dibujo anterior de 3 momentos. Míralo en el móvil.
- ✅ HECHO — Fuera [▶ Ver otra vez].
- ✅ HECHO — Arriba, pegado al borde, ‹, título, «Roma · 17–20 oct» y las pastillas; abajo, pegado, el resumen y [Crea tu libro de viaje]; el mapa ocupa todo el medio. Al abrir se ven todas las paradas. Visto a 390×844 y 360×640. Al elegir un día, la lista de sus paradas sigue bajo el resumen.
  - 👀 HECHO SIN VER EN PANTALLA — Las zonas seguras de un iPhone de verdad (arriba y abajo).
- ✅ HECHO — Al alejar no desaparece ninguna parada: las que se tocan se juntan en un círculo dorado con el número, sin foto; al tocarlo se acerca. El «+1» oscuro de un pin con foto ahora son las fotos de más de esa parada.
  - 👀 HECHO SIN VER EN PANTALLA — Dos paradas en el mismo punto exacto se abren en abanico muy de cerca; y el «+1» de fotos.
  - ❓ DUDA — En un viaje con muchas paradas (44 en Roma), al abrir casi todo son círculos dorados, porque se tocan. ¿Los quieres así o con pins más pequeños para que se vean más fotos?
- ✅ HECHO — Salen todas las paradas de cada día (regla de la V120a, sin cambios) y, sin foto tuya, la del sitio en color normal. De Design solo la animación y la pantalla.

## Pruebas
- tsc: sin errores. npm run build: correcto.
- Nueva pruebaV124e (Roma y Lanzarote, nuestra ruta y «la hago yo», 390×844 y 360×640): 75 comprobaciones, 0 fallos. En la primera pasada falló 1 (un caso mal escrito en la propia prueba).
- pruebaDestinos 215, 0 fallos. pruebaJutrip 130, 0 fallos.
- pruebaV115b 14/0, V115b_app 36/0, V116a_app 26/0, V117b 33/0, V120a (con app) 118/0 (su caso «1 día · 3 paradas» ahora es «4 días», por el punto 1).
- pruebaV118a: 144; primero 8 fallos porque buscaba el texto viejo «En el mapa»; puesta al día, 0 fallos.
- pruebaV118b: 160, 5 fallos en la ventana de la ubicación: la prueba buscaba el dorado anterior a la V122; puesta al día, esa parte 108 comprobaciones y 0 fallos. No venía de esta tanda.
- No se ha usado `PERMITIR_SUPABASE_REAL`. Nada tocó producción. Sin batería completa.

## Migración
Ninguna.

## Sección propuesta para CLAUDE.md (no editado)
## V124e (Eric): «Tu viaje en el mapa», portada y animación
- **El bloque es una portada FIJA del destino** (`lib/portadaDelMapa.ts`): sale sola de sus sitios y fotos propias, se compone en el móvil y se guarda allí 30 días (las imágenes de Mapbox no se guardan en nuestro servidor). Un destino nuevo no necesita nada.
- **«N días» cuenta TODOS los días del viaje** (`diasDeTodoElViaje`), también sin paradas.
- **Pins que se tocan = círculo dorado con el número** (`juntarPines`); el «+1» oscuro son fotos de más. Animación de 3-4 s, confeti, sin «Ver otra vez».
