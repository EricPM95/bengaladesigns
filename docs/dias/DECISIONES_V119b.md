# V119b: decisiones y dudas

## Decidido (cámbialo si no es lo que querías)
1. **Entradas y excursiones no tienen asiento:** en la fila de cada persona sale solo el ✓ (o «+ Añadir la de …»). La raya «—» del asiento es para vuelo, tren, autobús y ferry.
2. **Cuándo pregunta la papelera «solo lo mío o para todos»:** cuando hay 2 personas o más Y yo tengo algo mío subido. Si no tengo nada mío, quien administra ve la confirmación de siempre.
3. **Quien no administra y no tiene nada suyo en un vuelo del grupo no ve papelera** (antes la veía). No tiene nada que quitar y «nunca un botón que no hace nada».
4. La hoja de la pregunta dice «Lo que quites no se puede recuperar.». En entradas y excursiones los botones dicen [Solo la mía] / [Para todos].
5. La tarjeta del vuelo **con escalas** conserva su papelera de siempre (ahí no hay billetes en grupo).
6. Sin «Cambiar mi …», subir otro archivo encima ya no tiene fila propia: en el vuelo sigue [Cambiar el archivo] dentro de la hoja «Tu vuelo»; en una entrada se quita la mía (papelera) y se añade de nuevo.
7. **«Cuéntanos»:** al quitar «opcional», los campos obligatorios se marcan con `*` (Nombre, ¿Qué falla?, ¿De qué sitio?, Tu consejo, ¿Qué tocaste y qué pasó?, Tu idea, ¿Qué destino?, ¿Cuándo te gustaría ir?, Tu foto y la casilla del permiso), según la misma regla que activa el botón (`avisoValido`).
8. En «¿En qué país vives?» (primera vez) la nota ya no empieza por «Opcional.».
9. La pieza `Opcional` de `ui/MarcaDeCampo.tsx` se ha borrado (nadie la usaba ya).
10. `EnEsteChips.tsx` se ha borrado (solo lo usaba «En este vuelo»).
11. En el coche y en otras reservas de la tarjeta antigua, «En este coche» y «En este alojamiento» SE QUEDAN: el prompt solo quita el del vuelo.
12. No hay migración ni consultas nuevas a Supabase.

## Sección para CLAUDE.md (NO añadida: falta tu visto bueno)
El encargo de la tanda llegó a través de otro agente, y ese aviso no basta para que yo cambie `CLAUDE.md`. Si te parece bien, pégala al final (o pídemelo):

```
## V119b (Eric, 24-dic): el billete abierto, la papelera en grupo y las hojas sin «opcional»
- **El billete abierto son BLOQUES entre rayas finas doradas** (clase `.bloques-del-billete`, `index.css`): cajas, «Más datos», los de cada uno (o las caras). Una raya nunca se duplica; dentro de un bloque, línea de puntos y la última fila sin ella. Un billete nuevo usa esta clase.
- **No existe «Cambiar mi billete / entrada».** Corregir: el lápiz. Subir: «+ Añade…» / «+ Añadir el de …». Quitar: la papelera, que con 2 personas o más y algo mío pregunta «solo lo mío o para todos» (`PapeleraRoja soloLoMio`); quien no administra solo quita lo suyo.
- La hoja de añadir el billete o la entrada de OTRA persona: solo los dos botones, sin textos pequeños.
- Llegada y vuelta: sin «En este vuelo»; [Buscar vuelos] siempre debajo (en avión) y después el aviso del pase.
- **Ningún título ni campo dice «opcional»** (lo que no lleva * lo es). Todas las preguntas de una hoja, con el mismo tamaño (`ESTILO_PREGUNTA`).
```
