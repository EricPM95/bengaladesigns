# Decisiones de la V115b

1. **«Si se suben varias fotos a la vez, vuela solo la primera»: NO se hace** (Eric, después del prompt). Vuelan tantas como se suben, hasta 6 (`MAXIMO_VUELOS_A_LA_VEZ = 6`).
2. **El nombre al entrar es obligatorio** (Eric, después del prompt): una sola pantalla, con el del perfil puesto, y un solo botón [Seguir]; se quita [Ahora no]. Solo sale si no tiene nombre (con código y cuenta con nombre no se pregunta); la cuenta nueva que viene de una invitación la ve siempre, al final de las preguntas.
3. **Quién ocupa cada sitio** se decide con datos guardados (`trip_members.persona_id` y `route.miembrosColocados`), no con «lo que se vio entrar». Cuentas en `src/lib/quienOcupa.ts`.
4. **Migración 0100 sin aplicar.** Sin ella: [Invitar] da el código general del viaje, no sale «¿Quién eres en este viaje?» y quien entra ocupa solo un sitio genérico sin nada (o el único invitado).
5. **Quitado:** la pregunta «¿De qué parada es?» de la cámara y el aviso «Foto guardada». El aviso de sin ubicación (V113w) se queda, con el título «Sin ubicación», porque habla de las recompensas. «¿De qué sitio es esta foto?» de «Reclamar con tus fotos» (después del viaje) también se queda: es de las recompensas, no de hacer una foto.
6. **Las paradas «detectadas» por HOY** se apuntan en el móvil (no viajan a otros móviles). El Visto sí va con el viaje.
7. **RUTA:** «Tu viaje en el mapa» sale con el viaje acabado (debajo de «Guarda tus recuerdos»). Durante el viaje se llega por Perfil › Mis viajes (en RUTA no hay «Guarda tus recuerdos» durante el viaje).
8. La flecha del bloque del destino se queda después del viaje (abre el destino); se quitan el pase, [Compartir], consejos y recuperar.

## Texto propuesto para CLAUDE.md (no se ha editado)
## V115b (Eric, 23-dic): invitados, álbum, mapa del viaje
- Quién ocupa un sitio sale de `src/lib/quienOcupa.ts`; nunca se empareja por orden. «Añadir solo su nombre» no se puede ocupar.
- Al hacer o subir una foto no se pregunta nada ni se avisa: a menos de 400 m, a su parada; si no, a «Sin lugar» de su día.
- Fotos: 3.500 px / 0,85 la buena, `_vista` de 1.200 px para ver y `_min`. La buena solo se baja al descargar.
- «Tu viaje en el mapa» (`src/lib/mapaDelViaje.ts`, `components/viaje/`): solo lo hecho y solo días acabados.
