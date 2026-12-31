# V131d · DÍAS: el último día con coche y vuelo, y «Cómo llegar»

31 de diciembre de 2026. Sin migración.

## Punto por punto
### 1. El último día: coche y vuelo, siempre juntos y arriba
- ✅ HECHO · El coche que se devuelve sale arriba, unido al billete de vuelta o a «Falta tu vuelo de vuelta» (pastilla «Antes del vuelo»). Era un fallo de dos casos: sin vuelo no se enganchaba a nada, y con otro lugar de devolución se iba abajo.
- ✅ HECHO · «Muy justo» (menos de 1 h): línea y pastilla en naranja con «!», la hora del coche en naranja y «● Cambia la hora»; al tocarlo se abre RESERVAS › Coche.
- ✅ HECHO · «Libre hasta» = lo que llegue antes: salir hacia el aeropuerto o devolver el coche menos el trayecto. Sin vuelo, solo el coche.
- ✅ HECHO · «A tu manera»: con vuelo, solo «Tu vuelo sale de … a las …»; sin vuelo, ninguna frase.
- ✅ HECHO · Cabecera «Lanzarote → Barcelona · Día de viaje». En Lanzarote no salía porque se perdía al titular el día «Vuelves a casa».

### 2. «Cómo llegar» dentro de la caja del lugar
- ✅ HECHO · Arriba a la derecha de LUGAR, en tren, autobús, ferry y «otra». «Otra» no tenía el icono y ahora sí.

### 3. Pruebas
- ✅ HECHO · `pruebaV131d` (111 comprobaciones, 0 fallos): Roma y Lanzarote, nuestra ruta y «la hago yo», con y sin pase. Añadida a `pruebaRepaso`.
- ✅ HECHO · Puestas al día V113o, V103e y 10S11 C (esperaban la frase quitada). V130o y V130d pasan.

Antes de subir: `tsc`, `npm run build`, `pruebaDestinos` (215), `pruebaJutrip` (130) y `pruebaRepaso` (91 puntos): 0 fallos.

## Decisiones para que Eric las mire
- ❓ DUDA · El dibujo pinta dos botones dorados cuando falta el vuelo ([Añadir tu vuelo] y [Añadir lugares]). He dejado uno, [Añadir tu vuelo], por la regla de siempre. ¿Los quieres los dos?
- Si el coche se devuelve después de que salga el vuelo, la pastilla dice «Muy justo · … después del vuelo».
- HOY no se ha tocado: su «libre hasta» sigue contando solo el vuelo.

## Para volver a mirar en el repaso
DÍAS › último día (con y sin vuelo) y una reserva de tren en DÍAS.
