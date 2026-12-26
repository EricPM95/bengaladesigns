# Informe V124c · La ficha de una parada: un solo fondo y entradas siempre completas

Marcas: ✅ hecho y comprobado en pantalla o con prueba · 👀 hecho sin ver en pantalla · ❌ no hecho · ❓ duda.
Sin migración. Probado en Roma y Lanzarote, con «nuestra ruta» y «la hago yo», a 390 px en Chrome (no en un iPhone).

## 1. FALLO: el fondo amarillo de la ficha (captura 03)

- **El bloque amarillo detrás de «TU ENTRADA» y «Otras formas de visitarlo», y la franja de las pestañas.** ✅ HECHO. Eran dos colores pintados a propósito (el crema que se iba tostando y una franja detrás de «Resumen · Entradas · Tips · Logros»). Fuera los dos (`StopDetailSheet.tsx`, `FichaPiezas.tsx`). Si las pestañas se quedan pegadas arriba al bajar, llevan detrás el mismo fondo, en el mismo sitio.
- **Un solo fondo en toda la ficha; lo resaltado, con la tarjeta de «Tus recuerdos».** ✅ HECHO. Todas las tarjetas de la ficha son ahora blancas con borde fino y sombra; también las que eran doradas o de color: consejo, «Por qué te lo recomendamos», avisos de temporada, noche y «por fuera», y la tarjeta del pase en Logros. Lista de lo que no se ha tocado (va dentro de una tarjeta): `DECISIONES_V124c.md`, punto 4.
- **Las cuatro pestañas (Resumen, Entradas, Tips, Logros).** ✅ HECHO. En Logros, con datos de prueba (con y sin pase); las insignias salen vacías porque las colecciones son inventadas.
- **«¿Ya la tienes? Añádela».** ✅ HECHO (queda sobre el fondo de la ficha).
- **Free tour y excursiones.** 👀 HECHO SIN VER EN PANTALLA: el resumen de un free tour («Con este Free Tour verás», «El tour termina en…»), las actividades cercanas de un sitio sin entradas y «No necesitas entrada» (Fontana de Trevi). La prueba del free tour (`pruebaV104b`) pasa, pero no mira colores.

## 2. FALLO: entradas que salen «peladas» (Termas de Caracalla, captura 06)

- **Por qué no le llegaban los datos a Caracalla.** ✅ AVERIGUADO, ❌ no se puede recuperar el dato desde la app: la web de reservas contesta «no encontrada» al pedir la ficha de esa actividad (nº 2020), aunque sigue saliendo en su buscador. Visto en su entorno de pruebas, no en el real. Con el arreglo de abajo la tarjeta sale completa igual.
- **Siempre el mismo bloque, en todos los destinos.** ✅ HECHO (`EntradaDeLaFicha.tsx`, `ActividadesDelSitio.tsx`): sin foto de la actividad, la foto del sitio; nombre, «desde N €» y, al abrirla, foto grande y botón. Nota y opiniones solo si las hay.
- **[Ver horas y reservar] con nuestro enlace (actividad o búsqueda del sitio).** ✅ HECHO (`lib/entradaEnlace.ts`). Los que tienen web oficial siguen diciendo «Comprar en la web oficial». Ahora también tienen botón los que antes no tenían ninguno (Domus Aurea, Villa Farnesina…).
- **La lista de entradas sin datos de Civitatis.** ✅ HECHO (debajo). Todas salen ya con foto, precio y botón.

### Entradas que salen sin datos de Civitatis (con la API encendida, entorno de pruebas)

Botón: **A** = página de la actividad en Civitatis · **B** = búsqueda del sitio · **O** = web oficial.

**Roma**

| Sitio | Entrada | Botón |
|---|---|---|
| Termas de Caracalla | Termas de Caracalla | A |
| Bioparque de Roma | Bioparque de Roma | A |
| Altar de la Patria | Terraza panorámica con ascensor | A |
| Palazzo Doria Pamphilj | Palazzo Doria Pamphilj | A |
| Galería Nacional de Arte Moderno | la suya | B |
| Domus Aurea | la suya | B |
| Villa Farnesina | la suya | B |
| Basílica de San Clemente | Excavaciones de San Clemente | B |
| Mercados de Trajano | la suya | O |
| Ara Pacis | la suya | O |
| Cúpula de San Pedro | la suya (tiene además 1 con datos) | O |
| Catacumbas de San Calixto | la suya (tiene además 2 con datos) | O |

**Lanzarote**

| Sitio | Entradas | Botón |
|---|---|---|
| Fundación César Manrique | la suya y «Fundación + Casa-Museo de Haría» | B |
| Casa-Museo César Manrique | la suya y «Fundación + Casa-Museo de Haría» | B |
| Playas de Papagayo | Acceso con coche (tiene además 1 con datos) | B |
| Timanfaya | Entrada con día y hora (tiene además 2 con datos) | O |
| Jameos del Agua | sus tres entradas | O |
| Cueva de los Verdes, Mirador del Río, Jardín de Cactus, Castillo de San José | la suya | O |
| La Geria | El Grifo y Stratvs | O |

Actividades de `data/civitatis` cuya ficha hoy no contesta (se puede repetir con `node scripts/destino/civitatisRevisarEntradas.mjs`): todas las de Termas de Caracalla, Cueva de los Verdes, Mirador del Río, Jardín de Cactus, Fundación César Manrique y La Geria; alguna de Panteón, Museos Vaticanos, Sant'Angelo, Borghese, Cúpula, Basílica de San Pedro, Timanfaya, Jameos y Papagayo. Si la API está apagada, ninguna entrada lleva datos y todas salen con la foto del sitio.

## Al terminar

- ✅ `tsc` sin errores y `npm run build` correcto.
- ✅ `pruebaDestinos`: 215, 0 fallos. `pruebaJutrip`: 130, 0 fallos.
- ✅ `pruebaV124c` (nueva): 169, 0 fallos.
- ✅ Afectadas, 0 fallos: V23_entradas (16), Civitatis1 (150), V28 (58), V103g (59), V103h (89), V104b (64), V107d (78), V108d (301), V109e (86), V113d (247), V117a, TandaLG1_A (54), TandaHOY2b_D (33), V111f (134). V108c está anulada desde la V113d (no comprueba nada).
- ⚠️ `pruebaV107d` dio 6 fallos la primera vez porque la API estaba sin las actividades encendidas, que ella necesita; con la API encendida así, 0 fallos.
- ✅ Puestas al día con la regla nueva del botón: V23_entradas, V28 y Civitatis1.
- No se ha pasado la batería completa (lo pide el prompt). No se usó `PERMITIR_SUPABASE_REAL`. Para diagnosticar Caracalla se consultó el entorno de PRUEBAS de la web de reservas.

## ❓ Dudas

1. En la ficha se ven dos botones dorados a la vez: «+ Añadir» de «Tus recuerdos» y el de reservar de la entrada abierta. Ya era así. ¿Pasamos «+ Añadir» a blanco?
2. Los que antes no llevaban botón (Domus Aurea, Villa Farnesina…) ahora buscan en Civitatis, donde puede no haber nada de ese sitio. ¿Bien?
3. Las actividades que ya no contestan, ¿quieres que las revisemos con la API real y las quitemos de los datos?

## Sección propuesta para CLAUDE.md

## V124c (Eric, 26-dic): la ficha, un solo fondo y entradas siempre completas
- **La ficha de una parada tiene UN fondo** (el mármol de su panel): ninguna franja, degradado ni caja de color; lo que se resalta va en la tarjeta blanca (`TARJETA_DE_FICHA` / `ESTILO_TARJETA`).
- **Toda entrada es el mismo bloque** en todos los destinos: foto (la de la actividad o, sin ella, la del sitio), nombre, «desde N €» y botón (la actividad; la web oficial; o la búsqueda del sitio en Civitatis, `enlaceDeCompraDeEntrada`). Cambia la V28. `pruebaV124c` lo vigila.
