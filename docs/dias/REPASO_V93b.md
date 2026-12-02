# V93b · Repaso (2-dic)

El final del día, las ideas para esta noche, «Mañana» con los consejos, los avisos del tiempo y el icono de «Cómo llegar». Sin migración.

## Punto por punto

- ✅ §1 Tarjeta de fin del día: cálida, con tus fotos (3, 1 o ninguna), la frase de la guía, el número real, las pastillas y [Ver resumen del día]. Con atardecer, naranja.
- 🟡 §1 [Volver al alojamiento] con la cama: dorado cuando hay dirección guardada; sin dirección sale la fila de siempre con el nombre del hotel.
- 🟡 §1 [Ver resumen del día]: abre el resumen de siempre; si ese día no se ganó nada nuevo, el resumen no sale (tu regla del 30-nov). Tienes que decidir.
- ✅ §1b Icono nuevo en todos los [Cómo llegar], [Ir] y «Cómo ir»; la diana solo en «dónde estoy».
- ✅ §2 «¿Te quedan ganas? Ideas para esta noche»: a las 19:00 sale, a las 23:00 y 23:10 no. Hoja con cena, paseo y mirador. [Añadir a esta noche] con [Deshacer] y HOY las guía.
- 🟡 §2 Lanzarote: sus datos no tienen experiencias nocturnas; solo puede salir la cena.
- ✅ §3 «Mañana»: una frase que no repite el título; con reserva, hora y llegada 30 min antes; sin filas repetidas; [Añadir tu reserva] claro con borde.
- ✅ §3 Consejos (máximo 3): calor, frío, lluvia, kilómetros y sitios; todas las paradas; lo obligatorio primero; dos sitios con lo mismo, en una línea; sin dato, nada.
- 🟡 §3 El documento del Coliseo: la web oficial no dejó abrir el reglamento; leído como extracto del buscador y confirmado con una guía.
- ✅ §4 Avisos de lluvia, nubes y viento con ambiente y animación pequeña, un botón claro y la X; quietos con «reducir movimiento»; tres tarjetas nuevas en el estudio (sonido provisional).
- ✅ §5 `pruebaV93b`.
- ✅ Textos de la guía en un solo archivo (`src/lib/textosCompanero.ts`).

## Capturas (modo iPhone) y su dibujo

Los dibujos están en `docs/diseno/proyecto/`. Debajo, cada dibujo seguido de las capturas de la app.

| Captura (`V93b_capturas/`) | Dibujo |
|---|---|
| `1_fin_del_dia_0_fotos.jpg` | `Hoy Al Acabar.dc.html` |
| `2_fin_del_dia_3_fotos.jpg` | `Hoy Al Acabar.dc.html` |
| `3_ideas_para_esta_noche.jpg` | `Hoy Al Acabar.dc.html` |
| `4_manana_con_reserva.jpg` | `Consejos del dia.dc.html` |
| `5_aviso_lluvia.jpg` | `Avisos del tiempo.dc.html` |
| `5b_aviso_lluvia_lanzarote.jpg` | `Avisos del tiempo.dc.html` |
| `6_aviso_nubes_lanzarote.jpg` | `Avisos del tiempo.dc.html` |
| `7_aviso_viento_lanzarote.jpg` | `Avisos del tiempo.dc.html` |
| `8_fin_del_dia_lanzarote.jpg` | `Hoy Al Acabar.dc.html` |

### El final del día y las ideas

<img src="V93b_capturas/dibujo_hoy_al_acabar.jpg" width="760">

<img src="V93b_capturas/1_fin_del_dia_0_fotos.jpg" width="240"> <img src="V93b_capturas/2_fin_del_dia_3_fotos.jpg" width="240"> <img src="V93b_capturas/3_ideas_para_esta_noche.jpg" width="240"> <img src="V93b_capturas/8_fin_del_dia_lanzarote.jpg" width="240">

### «Mañana» y los consejos

<img src="V93b_capturas/dibujo_consejos.jpg" width="760">

<img src="V93b_capturas/4_manana_con_reserva.jpg" width="240">

### Los avisos del tiempo

<img src="V93b_capturas/dibujo_avisos_tiempo.jpg" width="620">

<img src="V93b_capturas/5_aviso_lluvia.jpg" width="240"> <img src="V93b_capturas/5b_aviso_lluvia_lanzarote.jpg" width="240"> <img src="V93b_capturas/6_aviso_nubes_lanzarote.jpg" width="240"> <img src="V93b_capturas/7_aviso_viento_lanzarote.jpg" width="240">

## Qué dibujos no he copiado, y por qué

- Los textos de los dibujos: mandan los de la guía.
- El botón dorado de [Ver resumen del día]: en esa pantalla el dorado es [Volver al alojamiento] (uno por pantalla).
- Las colinas de la tarjeta naranja del atardecer: queda el naranja con su sol.
- El globo marfil, el icono del compañero fuera de la caja y «Ahora no»: prohibidos en `DISENO_QUE_SE_COPIA`.
- «Ha parado de llover»: lo quita la V94a.
- La tarjeta de la parada no se ha tocado (sigue con sus 3 cajas).
- De «Consejos del día» solo se copia el bloque de consejos; la tarjeta «Mañana» sigue siendo la oscura de «Hoy Al Acabar», sin la foto ni las cajas «Sales» y «Día» de ese otro dibujo.

## Pruebas

- ✅ `pruebaV93b`: 79 comprobaciones, 0 fallos (reglas 34, Roma 31, Lanzarote 14).
- ✅ `pruebaV93a`, `pruebaJutrip` y `pruebaV36` (cliente, servidor, B y C): 0 fallos.
- ✅ `npm run build`: sin errores.
- Batería de la tanda (69 pruebas que tocan HOY al acabar, el resumen, los avisos y el estudio): 55 bien a la primera y 14 en rojo. Las 14 se han repetido solas y están en 0:
  - 2 por carga del ordenador: `V30`, `V36_cliente`; y `V40B` (el momento de un sonido).
  - 9 pruebas antiguas puestas al día porque la app cambió a propósito (lista en `DECISIONES_V93b.md`).
  - 2 fallos míos, arreglados: el sonido del viento repetía un archivo (`V38D`) y la forma de poner fotos de mentira en las pruebas rompía el resumen del viaje en `V12` (solo en desarrollo, nunca en jutrip.app).
- Además, 6 relacionadas fuera de esa lista (`V1b`, `V12`, `V14`, `V15`, `Tanda10N3_perfil`, `Estabilidad`): 0 fallos.
- Nombres completos y resultados: `_bateria_v93b.json` y `_v93b_repeticion.md`.

## Lanzarote

Probado: los tres avisos (lluvia «¿Cambiamos Haría por la Fundación César Manrique?», nubes «el de Guinate», viento), la tarjeta de fin del día con sus 3 imprescindibles, «Mañana» con el consejo del Jardín de Cactus y el icono. Sin ningún nombre de Roma.

## Qué no he comprobado

- Nada en un iPhone de verdad: las animaciones y el sonido de los avisos hay que verlos y oírlos.
- El resumen del día abierto desde el botón con logros de verdad (en la prueba se comprueba que se pide el de ese día).
- Los minutos andando son estimados por distancia, no de un mapa.
- El tiempo real: en las pruebas la previsión es de mentira.
- Los horarios de las experiencias nocturnas.
- La lista de sitios sin consejo está en `DECISIONES_V93b.md`.
