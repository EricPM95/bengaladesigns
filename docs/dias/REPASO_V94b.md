# V94b · Repaso (3 y 4-dic)

El compañero de viaje (2 de 2): las piezas nuevas. Sin migración nueva.

## Punto por punto

- ✅ §1 Bajo «Parada 2 de 4», la hora y los grados con su icono (sol, luna, nubes o lluvia). Sin dato, solo la hora.
- ✅ §2 Historia al llegar: solo imprescindibles, una vez por sitio y viaje, sobre la foto sin empujar nada; el Vaticano, un solo mensaje; los tres botones siguen; al sonar, el mensaje se va y las ondas se encienden en azul.
- ✅ §2 En coche: «Nos quedan N min de carretera…», desde 15 min, una vez al día.
- ✅ §3 «¿Te ha gustado?» tras [He terminado]; el corazón dice «¡Apuntado!» y se va solo; 3 al día como mucho. Con los «me gusta» de siempre.
- ✅ §4 Calor: con 31 °C sale y con 28 no; en familia, su frase y 3 h; con una entrada en esas horas no sale; «Un descanso» llega relleno y enseña «Así queda tu tarde». Primero se come y luego se descansa.
- ✅ §4b Fuera «Algo brilla cerca de aquí…» y «Más cerca…», a propósito. La hoja del emblema oculto sale al llegar, también fuera de ruta. Al pasar cerca, «Cerca de aquí» sin decir que hay emblema.
- 🟡 §5 Los mensajes que aparecen solos suenan (suave o más notable), cada uno con su tarjeta en el estudio. Amarillo porque son sonidos provisionales y no se han oído en un iPhone.
- 🟡 §6 Notificaciones nuevas, con 100 letras como mucho, solo si no se han visto y nunca dos el mismo día. Probadas con base de datos y envío de mentira; no en un móvil de verdad. No se ha mandado ninguna real.
- ✅ §6 La víspera, HOY dice «Mañana». Tarjeta «Notificación» en el estudio.
- ✅ §7 `pruebaV94b`: 77 comprobaciones, 0 fallos.

## Pruebas pasadas

La batería entera no se ha pasado (queda para el final de la V95b). Todo con un solo Chrome y sin tocar el Supabase de producción.

- `pruebaV94b`: 77 comprobaciones, 0 fallos.
- 46 relacionadas, todas en 0: Jutrip, V36 (cliente, servidor, B y C), V94a, V93a, V93b, V93c, V93d, HOY1 (A, B, C), HOY2 (A, C), HOY2b_E, HOY3, V2Hoy, 10P_hoy, V43, V44, V46, V80_a, V84, V86c, V86e, V86i, V90, V92, V78, V88, V38B, V38C, V40, V39B_maravilla, V37_textos, V19, V20_servidor, V33_servidor, V1b, Estabilidad, LG1_B, 6z6a, Tanda7_mover, 10B y 10N8_avisos.
- 40 salieron en 0 a la primera. 6 hubo que ponerlas al día (solo la prueba) y se repitieron solas, en 0:
  - `HOY1_B` y `V86i`: esperaban «Algo brilla cerca de aquí…», que se ha quitado a propósito.
  - `V92` (y `V38B`): el estudio tiene ahora 55 tarjetas (3 nuevas).
  - `V94a`: el aviso de entrada en peligro lleva ahora su sonido.
  - `HOY3`: el último día sale un aviso más, el resumen del viaje.
  - `HOY2_C`: la prueba no vaciaba entre apartados la cuenta del tope del día y el aviso de lluvia no cabía.
- `npm run build` sin errores. API reiniciada y con peticiones reales: `/api/destination-places` responde y `/api/avisos-viaje/visto` sin sesión devuelve 401.

## Sonidos nuevos (provisionales)

| Tarjeta del estudio | Cuándo suena | Cómo es |
|---|---|---|
| Mensaje suave (`mensaje_suave`) | Calor, atardecer, cerca, historia, reto a punto, ¿cómo vais?, ¿te ha gustado? | Corto y suave |
| Mensaje urgente (`mensaje_urgente`) | Entrada en peligro o pasada, retraso que no cabe, cambio de horario en directo, vuelo sin tiempo, último transporte | Se nota más |
| Notificación (`notificacion`) | Solo en el estudio: en el móvil bloqueado suena el sonido del teléfono | Para escucharla y decidir |

Sin sonido: buenos días, llegada, vuelta, fin del día y «Mañana».

## Capturas (modo iPhone, en `V94b_capturas/`)

- Al lado de su dibujo: `lado_t1_pastilla`, `lado_s1_historia`, `lado_g1_te_ha_gustado`, `lado_calor_1`, `lado_calor_2`, `lado_calor_3`.
- Sueltas: `1_t1_pastilla`, `2_s1_a_pie`, `3_s1_vaticano`, `4_g1_te_ha_gustado`, `5_g1_apuntado`, `6_calor_c1`, `7_calor_un_descanso`, `8_calor_asi_queda`, `9_oculto_cerca`, `10_oculto_al_llegar`, `11_s1_coche` (Lanzarote).

En la captura de «Así queda tu tarde» salen muchos sitios a «Lugares pendientes» porque el viaje de prueba tiene un día muy lleno.

## Dibujos que no se han copiado, y por qué

- T1: el dibujo pone solo los grados al lado de «Parada 2 de 4»; va debajo y con la hora, como dice tu encargo.
- T1: los colores de la pastilla según el cielo; se usa una sola pastilla clara de HOY.
- G1: la línea «Toca el corazón si te ha gustado» y la estrellita del corazón; no están en la guía.
- Historia en coche: no hay dibujo; se copió la tarjeta del compañero (frase grande, cruz y un botón claro).
- «Un descanso» y «Así queda tu tarde»: son las hojas que ya existían (V93a), con sus botones lado a lado.
- La cabecera con la pastilla de grados arriba a la derecha de los dibujos del calor: la cabecera de la app no se cambia.

## Lanzarote

Probado: la pastilla (11:45 · 20 °C), la historia en el coche (25 min sí, 8 no) y el calor (sale con 31 °C).

## Qué no he comprobado

- Las notificaciones en un móvil de verdad ni la tarea diaria de Vercel en producción.
- Los sonidos en un iPhone.
- El «me gusta» guardado con una cuenta real (las pruebas no tocan el Supabase de producción).
- La historia sonando de verdad (el navegador de prueba no tiene voz ni deja sonar el audio; se simula).
- La batería entera (queda para el final de la V95b).
