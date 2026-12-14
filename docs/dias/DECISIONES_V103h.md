# V103h · Decisiones

## Qué se ha copiado
- Design «Ficha de parada»: la tarjeta del Free Tour (misma forma que una tarjeta de entrada), la pestaña «Logros» (título, tarjetas de colección y tarjeta del pase) y las líneas de «Estás aquí».
- La pantalla grande de una colección es LA MISMA que se abre desde el botón de logros (`FichaGrande`), sin copias.
- La página del pase es la actual (`ListaDelPase`); se rediseñará más adelante.
- La barra «Escuchar historia» gastada: el dibujo «YA USASTE LA DE PRUEBA».

## Decidido por mí (lo más prudente)
1. **Fuera la caja vieja del Free Tour** de la pestaña «Entradas»: la sustituye la tarjeta. Con ella se va el texto del punto de encuentro, que el dibujo no enseña.
2. **Lanzarote:** la tarjeta del Free Tour solo en Teguise (villa), con un campo de datos (`en_ficha.se_ve_en`) que no toca el motor.
3. **Idioma del Free Tour:** «español» en Roma y Lanzarote. Las opiniones de Roma (52.607) son las ya guardadas; la web enseña hoy alguna más.
4. **La pestaña «Logros»** ya no despliega la lista de sitios ni abre la ficha de otro sitio encima: al tocar una colección se abre la pantalla grande (lo que pide el encargo).
5. **En la pantalla grande, tocar una fila** solo ilumina su gema, como hasta ahora.
6. **[+ Añadir]** desde la colección cierra la ficha de debajo antes de abrir el flujo de añadir.
7. **Borrada la hoja «Desbloquéalo con el Pase …»** (`AvisoPase.tsx`). Los textos de `avisoPaseTextos.ts` se quedan (los usa la línea gris del pase).
8. **El porqué en el botón:** barra y botón de «Escuchar historia» (con «1/1»), la segunda foto («Una segunda foto, con el Pase …») y «+ Subir tu entrada · con el Pase». Los demás candados ya lo decían en su propio texto o en la línea de al lado.
9. **La página del pase sube de capa** (400 a 9400) para verse encima de las pantallas de logros.
10. **Columnas que se deslizan:** ningún bloque se encoge (`.sin-encoger`) en «Tus logros en…», fichas de logro, «Todos mis logros», «Mi vitrina» y la página de un destino; más hueco al final.

## Cómo queda en Lanzarote
- Entradas: la tarjeta «Free Tour por Teguise» solo en Teguise (villa). No sale «¿Ya la tienes? Añádela»: el viaje de coche no admite hoy añadir un Free Tour (tampoco desde RESERVAS; es la regla de antes).
- Logros: la misma pestaña, con «Pase Lanzarote»; «Tus logros en Lanzarote» se ve entera hasta el final.

## Sitios donde salía la hoja (ahora van directos a la página del pase)
RUTA/DÍAS: línea gris del pase (vuelo, alojamiento…), alojamiento (hoja y bloque del día), [Ir] al alojamiento, segunda foto, «Cerca de ti» (EXPLORAR y fila), Baños y Fuentes. HOY: «Escuchar historia» (botón, línea, pastilla), tarjeta de excursión y de la parada. RESERVAS: todos los botones de documento (entrada, excursión, alojamiento, billetes, entradas de cada uno, «Ver entrada»). Logros: hoja «Tus logros en…», reclamar con tus fotos y «Yo también estaba».

## Pruebas antiguas actualizadas (comprobaban la hoja o la pestaña de antes)
`pruebaTanda10G`, `10H`, `10N6_avisopase`, `10N11_a`, `10N11_b`, `10N12_a`, `10O_datos`, `10R_B`, `10R_C`, `10S7_T`, `10S8_D`, `LG1_A`, `HOY2b_D`, `pruebaV14`, `pruebaV103a`.
`pruebaV93d` («Hoy vuelves a casa») era prueba vieja, no fallo de la app: desde la V103e, sin la hora del vuelo la tarjeta del día de vuelta dice «Falta tu vuelo de vuelta». Ahora comprueba las dos cosas.

## Dudas para Eric
- El Free Tour de Roma: nuestros datos dicen 2 h 30; la web de reserva dice de 1 h 30 a 2 h. ¿Cuál se enseña?
- ¿Quieres conservar el punto de encuentro del Free Tour en la ficha?
- ¿Te vale perder la lista de sitios desplegable dentro de la pestaña «Logros»? (Está a un toque, en la pantalla grande.)
- «+ Subir tu entrada · con el Pase»: ¿te gusta el texto?
- En Lanzarote, ¿quieres que «Añádela» funcione también para el Free Tour de Teguise (solo martes y jueves)?
