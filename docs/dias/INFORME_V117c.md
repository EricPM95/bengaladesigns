# V117c · Qué es gratis y qué es del pase · informe

**Migración: no hace falta ninguna.** Capturas en `docs/dias/V117c_capturas/`. Decisiones y texto para CLAUDE.md en `DECISIONES_V117c.md`.

## EXP de un viaje a Roma
| | Sin pase | Con pase |
|---|---|---|
| Primer viaje (Barcelona–Roma) | viaje 100 + km 50 + sello 75 = **225** | 225 más todo lo ganado. En la prueba (3 sitios marcados): **1.220** |
| Segundo viaje a Roma | 100 + 50 = **150** | 150 más lo nuevo que gane |

## Sellos por destino
Roma: redondo azul (Coliseo). Madrid: redondo granate (Puerta de Alcalá). Lanzarote: ovalado en lava (volcán). Tenerife: rectangular azul (Teide).

## 1. La regla (Eric, 23-dic)
- ✅ Gratis: sello del pasaporte y país pintado en el mapa.
- ✅ Gratis: los km de la vuelta al mundo se suman y se ven.
- ✅ Solo con pase: HOY, recompensas del destino, logros de viajero (con «país nuevo» y «destino nuevo»), EXP extra de la vuelta al mundo y su experiencia.
- ✅ EXP sin pase en `data/logros/exp.json`: viaje acabado 100; 25 por cada 1.000 km hacia arriba, mínimo 25; sello 75.
- ✅ Con pase: lo de sin pase más todo lo de siempre.
- ✅ Genérico, y los números de Roma arriba.
- 👀 En «la hago yo»: es el mismo código, pero las pantallas del sello no las he mirado ahí.
- ❓ DUDA: los km de la EXP los cuento con ida y vuelta (así sale tu ejemplo de 50). ¿Bien?

## 2. El sello: UNO por destino; se estampa en la secuencia final
- ✅ Un sello por destino para siempre; el segundo viaje no da sello ni EXP (servidor y pasaporte).
- ✅ Forma, tinta y dibujo fijos por destino (arriba).
- ✅ Condición: 3 sitios con ubicación o foto; las fotos de la galería con ubicación cuentan, también sin pase. Las fotos solo se pueden subir en los 30 días; quien ya cumplió puede estampar más tarde.
- ✅ Secuencia: resumen → «Nuevo sello en tu pasaporte» → la vuelta al mundo. Solo si cumple y el destino no tiene sello.
- ✅ Animación de Motion sin cambiar tiempos; Roma redondo y azul; `fechaInicio`; montada y destruida con la pantalla; [Saltar] sigue sin estampar.
- 👀 Sonido del sello de la app en el golpe (la prueba ve que se pide; no lo he oído).
- ✅ Fuente Courier Prime 700 añadida.
- ✅ El mismo sello en la secuencia, el pasaporte y la tarjeta del Perfil.
- 👀 La tarjeta del Perfil con el sello nuevo no la he mirado en pantalla. (Sus dos sellos de ejemplo, sin viajes, siguen como antes.)
- ✅ Italia y España; un destino que no esté en el módulo usa la animación de antes del pasaporte y no tiene pantalla «Nuevo sello».
- ✅ Solo [Estampar mi sello]; al tocarlo, animación y «+75 EXP», y el botón pasa a [Continuar].
- ✅ El resumen ya no estampa: en la secuencia, [Seguir]; desde Mis viajes, [Ver mi pasaporte] solo abre.
- ✅ Sin estampar, el hueco del pasaporte dice «Estampar» en dorado, latiendo; al tocarlo, la animación y «+75 EXP».
- ✅ La EXP se enseña con nuestra tarjeta; la «+EXP» y la barra de Motion, escondidas.
- ✅ La calcula el servidor: se guarda en `sellos_estampados`, una vez, igual en todos los móviles.
- 👀 Subir de nivel o de rango con esos 75 (hecho; no lo he visto en pantalla).
- ✅ Los 75 no entran en la EXP sumada del final.
- ✅ Cae una sola vez, desde donde sea primero.
- ✅ Destino visitado que aún no cumple: hoja «Te falta poco para tu sello de …», 3 circulitos, [Subir mis fotos] y «Tienes N días». Destino nunca visitado, como antes. 👀 El botón [Subir mis fotos] no lo he probado hasta subir una foto.

## 3. Los logros de viajero, guardados 30 días
- ✅ Sin pase no se dan y se guardan; con pase en 30 días se dan todos; el día 31 se pierden (probado en el servidor). El sello y los km se quedan.
- 👀 La portada «Tenías N logros esperándote» antes de sus pantallas: hecha; no la he visto en pantalla.
- 👀 «✓ +N logros de viajero guardados» en «Hasta N recompensas te esperan», encima de «Tienes N días»: hecha; no la he visto en pantalla.
- ❓ DUDA: con el día de prueba, los logros de viajero de ese viaje también se guardan hasta que haya pase. ¿Bien?

## Otras cosas que conviene saber
- Ahora lo marcado sin pase se guarda (marcado como `sin_pase`); antes se descartaba. Lo de viajes anteriores no se puede recuperar.
- Quien ya tenía sellos estampados recibe sus 75 EXP por destino.
- Había dos zips del sello: son idénticos.

## Pruebas
- `tsc` y `npm run build`: bien.
- `pruebaV117c` (servidor): 17 comprobaciones, 0 fallos.
- Pantallas en el navegador de prueba (Roma a 390 px y Lanzarote a 360 px, «nuestra ruta»): la del sello, el golpe con «+75 EXP», [Continuar], «Estampar» en el pasaporte y «Te falta poco». Bien. En «la hago yo» no las he mirado en pantalla.
- En verde: pruebaJutrip, pruebaDestinos, pruebaV100_rutas (70/0), pruebaV36_cliente, pruebaV93c, pruebaV96e, pruebaV97a, pruebaV110a, pruebaV110c, pruebaV110d, pruebaV113m, pruebaV111f, pruebaV84, pruebaV98, pruebaV28b, pruebaV37_sello, pruebaV37_textos, pruebaV11.
- He puesto al día `pruebaV11` (texto nuevo de la hoja) y la lista blanca de `pruebaV37_textos`.

**Fallan, y qué es cada una (la app no la he podido dar por rota en ninguna de las que he mirado):**
- `pruebaV14`: prueba vieja. Espera que el resumen del viaje estampe (ya no, V117c) y el recuento de fotos de antes de la V110c.
- `pruebaV79_a` (11 líneas): prueba vieja del resumen (V110c).
- `pruebaV36C` (1): dos tarjetas del estudio enseñan lo mismo (emblemas). No he tocado el estudio.
- `pruebaV36_servidor` (1): el aviso de `vercel.json` y los cron. No he tocado ese archivo.
- `pruebaV97e` (1): el botón del álbum de «Mis viajes» (cambió en la V116a).
- `pruebaV15` (1): las fechas de la tarjeta de RUTA (cambió con el diseño de la V111e).
- `pruebaV102b` (1): la pantalla de carga de «Presumir de mi colección». No toco esa pantalla, pero **no he comprobado si fallaba antes**.
- `pruebaV86i`: «Tu primer día» espera detrás de la tarjeta de Navidad.

La batería completa no la he pasado.
