# Informe V113w (modo rápido)

**Qué se ha hecho** (detalle y dudas en `DECISIONES_V113w.md`):
- Aviso de HOY al abrir durante el viaje sin ubicación («Para ganar tus recompensas, Jutrip necesita saber dónde estás», [Permitir ubicación], «Ahora no», sin casilla; una vez por día de viaje).
- [Visto] sin ubicación rehecho (sin [Hacer foto], con «Ahora no», casilla «No volver a preguntar» y «¿No estás aquí? Desmarcar visto»).
- Foto de la cámara sin ubicación: aviso de arriba con [Activar], casilla y ×.
- Álbum: iconito de «hecha sin ubicación», leyenda y, al abrir la foto, «Foto sin ubicación» con [Subir desde mi galería].
- Ajustes › Ubicación (estado con [Activar] e interruptor «Avisos de ubicación»).
- «Tu cámara de viaje» con las tarjetas «Tus recuerdos» y «Tus recompensas», [Activar ubicación] verde (no abre la cámara), tarjeta de la fecha antes del viaje y [Entendido] que abre la cámara la primera vez durante el viaje.
- Todos los avisos solo con pase o día de prueba; «No volver a preguntar» vale para todos. 0 consultas nuevas a Supabase salvo la del álbum (comentada en `fotosSinUbicacion.ts`).

**Pruebas:** pasadas `tsc` y `npm run build`. No pasadas: batería, `pruebaDestinos`, capturas, prueba en pantalla.
**Migración:** ninguna. **Supabase real:** no se usó.
