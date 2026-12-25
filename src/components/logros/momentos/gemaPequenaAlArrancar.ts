// (V120h) Lo poco de la gema pequeña que hace falta al abrir la app, sin la tarjeta: ella arrastra `pantallas.tsx` y todos los dibujos de logros.

/** Cuánto dura la tarjeta antes de irse sola (ms): 4,5 s con una insignia, 5,5 con dos. */
export const duracionDeLaGemaPequena = (colecciones: number): number => (colecciones >= 2 ? 5500 : 4500)

/**
 * (V112c §2) Los momentos de gemas que se tienen que enseñar en GRANDE aunque no haya emblema: la persona tocó la tarjeta pequeña y se vuelven a meter en la fila para ver la pantalla de siempre.
 * El `Reproductor` los mira antes de decidir entre la tarjeta y la pantalla grande.
 */
export const momentosEnGrande = new WeakSet<object>()
