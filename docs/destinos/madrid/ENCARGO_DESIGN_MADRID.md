Hola, Design. Empezamos un destino nuevo: **MADRID**. Necesito sus piezas de logros, con la misma calidad y el mismo estilo que las de **Roma** y **Lanzarote**. No toques nada de Roma ni de Lanzarote: todo lo de Madrid va en archivos y pantallas nuevas.

Los nombres y las líneas de este encargo están **aprobados**: cópialos tal cual.

## Reglas para todo
- **Solo datos reales.** En los textos usa lo que pone aquí. Si añades un dato (una fecha, una medida), pon al lado la web de donde sale; si no la tienes, escribe una frase sin dato.
- **Sin marcas, logotipos ni escudos** (tampoco de clubes de fútbol ni de Telefónica) y **sin dibujar cuadros con derechos** (del Guernica, nada).
- En los textos que ve la gente: **«gema»** (nunca «pedazo») y **«medalla»** (nunca «sello», que es solo el del pasaporte).
- No hay que avisar de obras.
- Con «reducir movimiento», todo se entiende quieto.

## Por entregas

| Entrega | Qué |
|---|---|
| 1 | Medalla, símbolo de Primeras huellas y las 10 insignias |
| 2 | Los 16 emblemas de cristal |
| 3, 4, 5 y 6 | Las películas, de 4 en 4 |
| 7 (más adelante) | Los Dorados. **No la hagas todavía** |

---

## 1. La medalla de Madrid
Como la de Roma (`Medalla Destino`), en sus **4 grados**. En el centro, **el Oso y el Madroño** de la Puerta del Sol, con «MADRID» escrito como «ROMA».

| Grado | Nombre |
|---|---|
| Bronce | Primeros pasos en Madrid |
| Plata | Madrid te atrapa |
| Oro | Madrid en el corazón |
| Diamante | De Madrid al cielo |

El **sello del pasaporte de Madrid ya está hecho** (redondo, granate, con la Puerta de Alcalá): no hay que hacerlo.

## 2. Primeras huellas · Madrid
El emblema exclusivo de los primeros viajeros, como `ExclusivoRomaSiluetas`, con **la silueta de los sitios imprescindibles de Madrid**. Lleva el número (`n`) y el total (`de`), y está siempre vivo (brillo y balanceo).

## 3. Las 10 insignias
En **metal, como las de Roma** (nada de insignias pintadas: eso es solo de Lanzarote). «Los imprescindibles», con su **octógono de colores en relieve**. **Cada insignia tiene tantas gemas como sitios**: es obligatorio, la app las cuenta.

| Colección | Gemas | Idea para el centro |
|---|---|---|
| Los imprescindibles de Madrid | 8 | el octógono de colores |
| El Paisaje de la Luz | 6 | la Puerta de Alcalá con un rayo de luz |
| La Madrid de los Austrias | 5 | los arcos de la Plaza Mayor |
| El Barrio de las Letras | 4 | una pluma de escribir |
| El Triángulo del Arte | 3 | un triángulo con un marco de cuadro |
| La Madrid de Goya | 3 | un pincel |
| Madrid desde arriba | 7 | el sol poniéndose sobre los tejados |
| Plazas y fuentes de Madrid | 6 | la fuente de Cibeles |
| Mercados de Madrid | 4 | un puesto con su toldo |
| La Madrid secreta | 5 | una cerradura |

## 4. Los 16 emblemas ocultos, en cristal
Como `emblemas-cristal.js` de Roma: **un solo archivo** con `EMBLEMAS_CSS` y `EMBLEMAS`, cada emblema un trozo de HTML de **600×600** con su movimiento sutil. Los nombres de animación (`@keyframes`) nuevos, con un nombre que no exista en Roma ni en Lanzarote.

| id | Emblema | Sitio | Dibujo |
|---|---|---|---|
| `kilometro_cero` | El kilómetro cero | Puerta del Sol | la placa del suelo con el mapa de España |
| `las_meninas` | Dentro de Las Meninas | Museo del Prado | el marco con la infanta y el pintor detrás |
| `palacio_real` | Más de 3.000 estancias | Palacio Real | la fachada con muchas ventanas |
| `plaza_mayor` | 237 balcones | Plaza Mayor | balcones en fila |
| `guernica` | Frente al Guernica | Museo Reina Sofía | una sala blanca, una pared enorme y gente mirando en silencio (sin nada del cuadro) |
| `templo_de_debod` | Un templo de Egipto | Templo de Debod | el templo con el sol poniéndose detrás |
| `gran_via` | El primer rascacielos | Gran Vía | el edificio de Telefónica |
| `angel_caido` | El ángel que cayó | Fuente del Ángel Caído | un ala cayendo |
| `palacio_de_cristal` | Un palacio de cristal | Palacio de Cristal (Retiro) | el palacio reflejado en su lago |
| `estanque_retiro` | Batallas en el estanque | Estanque Grande del Retiro | una barca de remos y el monumento a Alfonso XII detrás |
| `tumba_de_goya` | La tumba sin cabeza | Ermita de San Antonio de la Florida | la cúpula con un ojo de luz |
| `estacion_fantasma` | La estación fantasma | Andén 0 (Chamberí) | el cartel antiguo del metro y un andén vacío |
| `cibeles_neptuno` | Cibeles o Neptuno | Fuente de Cibeles | la diosa en su carro, con dos colores |
| `botin` | El restaurante más antiguo | Sobrino de Botín | el horno de leña |
| `md_madrugador` | Madrugador | (momento) | el amanecer sobre los tejados |
| `md_nocturno` | Nocturno | (momento) | la Gran Vía de noche, con sus luces |

## 5. Las 16 películas
Igual que el paquete de Roma y Lanzarote: **por cada emblema, un `.js` que lo dibuja en un `<canvas>` y su `.mp3`**.

**El formato**
- `crearPelicula(canvas, { onHueco })`, con `dibujar(segundo)` y `parar()`; exporta `MOMENTOS`, `AJUSTES`, `FRASES` y `EMBLEMA` (el id de la tabla).
- Sin dependencias. Dibujo de 1080×1920, 30 imágenes por segundo.
- **40 segundos**. Al final no se acaba: el fondo y los rayos siguen moviéndose hasta que la app lo cierre.
- `onHueco` dice dónde va el emblema: lo pinta la app con el de cristal.
- Los textos del final («¡Has descubierto…!», título, frase, lugar y el botón) **no van en la película**.
- Letras: Instrument Serif y Geist Mono.
- Archivos: `kilometro-cero.js` y `kilometro-cero.mp3` (el id con guiones; `md_madrugador` es `madrugador-madrid` y `md_nocturno` es `nocturno-madrid`).
- Que vaya fluida en un móvil y cada `.mp3` no pase mucho de 500 KB.

**Los momentos clave, EXACTAMENTE estos en las 16** (son los de Roma y Lanzarote):

| `espera` | `estalla` | `naceLuz` | `emblema` | `textosApp` | `fin` |
|---|---|---|---|---|---|
| 0 | 5,22 | 28,58 | 30,28 | 30,78 | 40 |

La espera con sus latidos va dentro del `.mp3`. Si un dibujo no cabe en esos tiempos, cambia el dibujo, nunca los tiempos.

**La historia:** cinco frases, como en Roma (una línea pequeña arriba y la frase grande, con lo importante en dorado). La última frase de la tabla es la que la app enseña al final.

| Emblema | Qué se va formando | Línea final |
|---|---|---|
| El kilómetro cero | La Puerta del Sol, el reloj y la placa del suelo | De aquí salen las seis carreteras radiales de España. |
| Dentro de Las Meninas | La sala, el cuadro y el pintor que asoma | Velázquez se pintó a sí mismo dentro del cuadro, en 1656. |
| Más de 3.000 estancias | La fachada del palacio, con las ventanas encendiéndose | El Palacio Real tiene más de 3.000 estancias. |
| 237 balcones | La plaza cerrada, balcón a balcón | 237 balcones miran a esta plaza. |
| Frente al Guernica | La sala que se llena de gente ante una pared enorme, en gris (sin nada del cuadro) | Picasso lo pintó en poco más de un mes, en 1937: casi ocho metros de largo. |
| Un templo de Egipto | El templo, el agua delante y el atardecer | Tiene más de 2.000 años: Egipto se lo regaló a España en 1968. |
| El primer rascacielos | La Gran Vía y el edificio de Telefónica subiendo | El edificio de Telefónica, de 1929, fue el primer rascacielos de España. |
| Un palacio de cristal | El lago, los cipreses y el palacio llenándose de luz | Se levantó en 1887, de hierro y cristal, para una exposición. |
| Batallas en el estanque | El lago, las barcas y el monumento a Alfonso XII | Felipe IV lo mandó hacer en 1634: aquí se celebraban batallas navales de mentira. |
| El ángel que cayó | El Retiro, la fuente y el ángel cayendo | Bellver esculpió a Lucifer justo en el momento de caer del cielo. |
| La tumba sin cabeza | La ermita y la cúpula pintada | Goya pintó esta cúpula en 1798 y aquí descansa… sin su cabeza. |
| La estación fantasma | El andén de azulejos y un tren que pasa sin parar | Ningún tren para aquí desde el 22 de mayo de 1966. |
| Cibeles o Neptuno | Cibeles y, al fondo, Neptuno | Aquí celebra sus títulos el Real Madrid; el Atlético, en Neptuno, un poco más abajo. |
| El restaurante más antiguo | La calle de Cuchilleros y el horno encendido | Para el Guinness, el restaurante más antiguo del mundo: abierto desde 1725. |
| Madrugador | El amanecer sobre Madrid | Madrid antes que nadie. |
| Nocturno | La Gran Vía encendiéndose | Madrid con las luces encendidas. |

Orden de entrega: **3)** kilómetro cero, Las Meninas, Palacio Real y Plaza Mayor · **4)** Guernica, Debod, Gran Vía y Palacio de Cristal · **5)** Estanque, Ángel Caído, Goya y estación fantasma · **6)** Cibeles, Botín, Madrugador y Nocturno.

## 6. Los Dorados (más adelante)
Son 5 hallazgos escondidos de cada destino, con su colección secreta y su **símbolo propio** (Roma, el laurel; Lanzarote, el volcán). Los 5 de Madrid se eligen y se comprueban antes; cuando estén, te los mando. Habrá que dibujar el símbolo y los 5.

## Lo que NO hace falta
El sello del pasaporte, la edición del año, las medallas de logros de viajero y las fechas especiales.

Gracias.
