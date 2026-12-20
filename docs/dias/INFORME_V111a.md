# INFORME V111a · Mármol y oro (1 de 6): la base

**Qué se ha hecho (por punto del prompt)**
1. **Colores y fondo.** Fondo de mármol (`public/fondos/marmol-fondo.jpg`, clase `bg-marmol`) en HOY, RUTA, DÍAS, EXPLORAR, RESERVAS, Perfil y las fichas. Los colores están en variables en un solo sitio (`src/index.css`, bloque V111a) y en `src/components/ui/marmol.tsx`. Tarjeta de RESERVAS con el borde y la sombra de Design.
2. **Iconos.** Los iconos de bloques y botones pasan a círculo de mármol con el icono en dorado apagado (RESERVAS, hojas de opciones, descanso). El dorado lleno queda solo en el avatar del perfil y la pestaña marcada. Colores de categoría, de día y etiquetas, sin cambios.
3. **Menú de abajo.** Píldora blanca flotante con la pestaña marcada en pastilla dorada (como A, C y D). El «!» de Reservas, rojo.
4. **Azul noche.** La X de cerrar, la flecha de volver del mapa y el botón de ocultar el mapa pasan a azul noche con detalle dorado. El candado del pase ya lo era y se comprueba. Los botones flotantes (pestaña oscura y [+]) no se han tocado.
5. **Comprobado** en Roma y Lanzarote, con y sin pase (nuestra ruta de prueba; «la hago yo» comparte cabecera, menú y fondo, sin código distinto). Capturas en `docs/dias/V111a_capturas/` (HOY, DÍAS lista y un día, EXPLORAR, RESERVAS, RUTA y Perfil; `roma_pago_*`, `lanza_pago_*`, `lanza_gratis_*`).

**Pruebas (todas 0 fallos, una detrás de otra, 1 Chrome):** `pruebaV111a` (código, Roma y Lanzarote, con y sin pase), `pruebaJutrip` (130), `pruebaTanda10N_cabecera` (58), `pruebaV97c_hojas` (20), `pruebaV93a` (84), `pruebaV42` (57), `pruebaV109a` (72), `pruebaTanda10N4_menus` (64), `pruebaV97c` (72). `npx tsc -p tsconfig.app.json --noEmit` y `npm run build` completos, bien. Sin batería. Pruebas viejas actualizadas: `pruebaJutrip` y `pruebaV97c_hojas` (miraban el estilo de antes; ver DECISIONES).

**Migración:** ninguna. **Supabase real:** no se usó `PERMITIR_SUPABASE_REAL`. **Consultas nuevas:** ninguna.
**Dudas para Eric:** ver `DECISIONES_V111a.md` (las X pequeñas de avisos y el fondo fijo o no).
**Para las siguientes tandas:** sección «V111a» de `CLAUDE.md` (variables, piezas y qué pantallas llevan `bg-marmol`).
