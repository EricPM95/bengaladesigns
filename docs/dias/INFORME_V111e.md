# Informe V111e · Mármol y oro (5 de 6): el menú que flota, DÍAS, RUTA, Explorar e Inicio

Diseño: `design_marmol.zip` (capturas A, C, D, E, I, Q, W y B). Se copia solo el diseño; los textos y datos son los nuestros. Decisiones y dudas: `DECISIONES_V111e.md`. Capturas: `docs/dias/V111e_capturas/` (las de la prueba, Roma y Lanzarote, con y sin pase, «nuestra ruta» y «la hago yo»; las de `_antes` son del estado de antes de la tanda).

## Qué se ha hecho, punto por punto

**0 · El menú de abajo flota de verdad.** El menú se mete encima de lo de abajo (margen negativo igual a su alto, `--alto-menu`); el aire alrededor de la píldora deja pasar los toques y la píldora no. HOY, RUTA, DÍAS, EXPLORAR, RESERVAS, el Perfil, «Mis viajes», un viaje guardado y la ficha de un viaje dejan el hueco justo al final: lo último se ve entero al bajar del todo y, al hacer scroll, lo de debajo pasa por detrás. La caja del menú no cambia: el aviso «Deshacer» la tapa exacta (medido: 0 px de diferencia) y las hojas salen por encima. El [+] del Perfil queda donde estaba (72 px, a 14 px del menú). Los botones flotantes no se han tocado. Excepción: el buscador de alojamientos (web de otro) mantiene su franja.

**1 · DÍAS (D, E, Q).** Día abierto con la cabecera azul noche (cuadrado de la fecha en crema —la misma pieza `CuadradoFecha`, a la inversa—, título, trayecto y las tres cifras en crema y dorado; el «···» y el interruptor [Roma | Excursión] también se ven bien). Sin la tarjeta blanca que lo envolvía. La flecha del mapa ya era azul noche. Títulos de los días: todos del mismo tamaño y sin «…» (se quitó el recorte a 2 líneas). **«+ Añadir»** en las cabeceras de Mañana, Tarde y Noche (antes «+ Añadir parada»), con la misma pieza de todos los huecos; comprobado con tren, autobús, ferry y «otra» en el mismo día.

**2 · EXPLORAR (C).** Tarjetas con esquinas de 26, filo dorado fino y sombra suave, icono algo mayor; los colores de cada categoría no cambian. Baños y Fuentes con candado en la versión sin pase, como en Design.

**3 · Inicio y Perfil (B).** Ya tenían el fondo y las tarjetas; solo cambia que el menú flota debajo. Textos de nivel y puntos sin tocar. El [+] no se toca.

**4 · RUTA · tarjeta del destino (W).** Bandera en medalla redonda con aro dorado, país pequeño arriba (ITALIA / ESPAÑA), destino en grande, flecha azul noche, caja de tres cifras (días · noches · fechas), y abajo los botones nuestros: pase en azul noche con su candado, [Compartir] dorado, bombilla y recuperar en círculos de mármol. Toda la tarjeta se toca y abre lo mismo que la flecha (los botones de dentro no la abren). Sin pastillas de «Empieza mañana».

**5 · Repaso final.** Pantallas que seguían con el fondo viejo y ya van con mármol: Ajustes, Mis pases, Privacidad y condiciones, Créditos, Presupuesto, Cuentas, «Tips del viaje», «Excursiones y actividades» (todas), ficha de restaurante y buscadores de atracciones (2). **No tocadas a propósito:** pantallas de carga (pintan su propio crema/marino), cortina de la primera vez y las pantallas de logros y resúmenes (V111f). `MasTiempo` (el aviso de «más tiempo» de HOY) sigue a la misma altura sobre el menú.

## Pruebas (todas con el Vite de desarrollo y sin Supabase real; un solo Chrome cada vez)

| Prueba | Resultado |
|---|---|
| `pruebaV111e` (nueva: 30 de código + 8 casos de app = Roma/Lanzarote × con/sin pase × nuestra ruta/«la hago yo») | **250 comprobaciones, 0 fallos** |
| `pruebaJutrip` | **130 / 0** |
| `pruebaTanda10G` (actualizada) | 76 / 0 |
| `pruebaTanda10N_cabecera` (actualizada) | 0 fallos |
| `pruebaTanda10O_datos` (actualizada) | 90 / 0 |
| `pruebaV103e` (cabecera del día) | 84 / 0 |
| `pruebaRetoquesTarjetas`, `pruebaRetoquesExplorar` | 52 / 0 y 0 fallos |
| `pruebaV104a`, `pruebaV105d` | 31 / 0 y 61 / 0 |
| `pruebaV111a`, `V111b`, `V111c`, `V111d` | 0 fallos las cuatro (V111d: 92 / 0) |
| `pruebaV97c`, `pruebaV42`, `pruebaV18`, `pruebaTanda10N4_flotantes` | 72 / 0, 57 / 0, 54 / 0, 52 / 0 |
| `tsc -p tsconfig.app.json --noEmit` y `npm run build` | limpios |

**NO pasadas:** `pruebaV45` (3 fallos, los mismos de antes: tarjetas de RESERVAS por los billetes de la V111b; no es de esta tanda) y `pruebaP2b` (conocido, «capa fantasma»; no se ha vuelto a pasar). `pruebaV100_rutas` no hace falta: no se ha tocado el motor. No se pasó la batería completa (según las reglas). No se usó `PERMITIR_SUPABASE_REAL`.

**Pruebas viejas actualizadas** (miraban el estilo anterior): `pruebaTanda10G` (la tarjeta del destino), `pruebaTanda10N_cabecera` y `pruebaTanda10O_datos` (buscaban la tarjeta de EXPLORAR por `rounded-[20px]`, ahora 26).

## Dudas para Eric (no decididas)
1. ¿X pequeñas de avisos y tarjetas en azul noche? (siguen grises).
2. Títulos de las hojas en Geist (V102e) frente a la letra de revista de las capturas.
3. ¿«Por reservar» como billete? · ¿Más de 6 noches = 6 lunas + número? · «Ver cómo» V3 con 4 tarjetas en vez de 5.
4. Nueva, de esta tanda: con «Acceso completo» o «Pase Lanzarote» (nombres largos) la fila de botones de la tarjeta de RUTA pasa a dos líneas en 390 px; Design la pinta en una. Se ha dejado así antes que apretar los botones.

## Migración
Ninguna. Nada nuevo a Supabase.

## Procesos
Se abrió un Vite (puerto 5173, prioridad baja) y un Chrome de prueba cada vez (cerrado al acabar cada prueba): al final, **0 servidores de la tanda y 0 Chrome de prueba abiertos**; el Vite está parado. La API del 8787 (proceso 28188, sin Civitatis) es la de siempre y no se ha tocado ni reiniciado (no se ha cambiado nada de `server/`): **una sola API**. No se apagó el PC.
