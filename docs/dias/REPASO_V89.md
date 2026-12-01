# REPASO V89 (1-dic) — las excursiones en HOY: «¿Cómo vas a…?», el GPS que decide, los pasos de una línea y los billetes unidos

Capturas en modo iPhone (390 de ancho; las largas con el alto estirado para verlas enteras) en `docs/dias/V89_capturas/`, cada una al lado de su dibujo de Design. Sin migración. Decisiones con mi propuesta en `DECISIONES_V89.md`. Una línea por punto: ✅ hecho · 🟡 a medias · ❌ no hecho.

- ✅ **1. Una sola regla.** Reserva guardada → organizada (salvo «solo transporte»); billete unido → por libre; nada guardado → tarjeta «¿Cómo vas a…?» con «Con una excursión» marcada. Fuera `modo_habitual`.
- ✅ **2a. La tarjeta «¿Cómo vas a Pompeya?» (EX14).** Iconos en una fila, solo los que existen para ese lugar (Pompeya: Tren · Con una excursión; La Graciosa: Ferry · Con una excursión; Costa Amalfitana: sin iconos).
- ✅ **2b. Las cajas, solo con datos reales.** Salen los nombres de la estación o el puerto, nunca horas; con «Con una excursión» y sin reserva, ninguna caja.
- 🟡 **2c. [Añadir tu billete].** Abre la hoja de RESERVAS del tren (o autobús o ferry) ya unida, sin la pregunta R5, con el día y la estación puestos; se guarda una vez y sale en HOY y en RESERVAS. 🟡 porque Pompeya tiene dos tramos y Design los dibuja en una sola hoja: yo añado uno cada vez (DECISIONES §4).
- ✅ **2d. Cada forma, lo suyo.** Tren con sus tramos escritos; coche solo [Cómo llegar]; «Con una excursión» [Añadir tu reserva] y debajo los tours del lugar (con foto, «desde X €», [Ver]; ninguno dice el nombre de la empresa).
- ✅ **2e. Se guarda en la cuenta**, dentro del viaje, por lugar. Sin migración.
- ✅ **2f. La visita por libre se guarda** cuando el GPS la ve en el lugar (con la misma función que [He terminado] de la organizada).
- ✅ **3. El GPS decide, sin molestar.** Probado en La Graciosa.
- ✅ **4a. Pasos de una línea (EX11, EX13).** Icono del billete a la derecha y «Falta tu billete» debajo.
- ✅ **4b. Los [Cómo llegar] de «Tu tiempo en…» con el botón claro.**
- ✅ **4c. Venecia (un lugar que aún no está en la app):** sin qué ver ni escuchar y la cámara dentro del bloque.
- ✅ **4d. Organizada (EX10):** «Si tienes tiempo libre» con 3 imprescindibles y [Cómo llegar] claros; [He terminado] debajo.
- ✅ **4e. Nunca el nombre de la compañía de la excursión.**
- ✅ **5. R14, R14b y R15:** los billetes unidos en filas pequeñas (RESERVAS con QR, lápiz y papelera; DÍAS solo con el QR).
- ✅ **6a. Una excursión por lugar** (Florencia es una, con dos tours).
- 🟡 **6b. Formas reales de llegar y la más normal, con su fuente: sí. Horarios: no** (no pude comprobarlos en las webs oficiales; lo que no se sabe seguro no se pone).
- ❌ **6c. Los consejos que faltan** (Nápoles, Ostia, Venecia, Costa Amalfitana, días de playa): sin una fuente que pudiera leer, no se ponen (regla V77).
- ✅ **6d. Las 9 fotos** en `public/fotos/`, 1.400 px y `_p` de 960 px; la foto propia manda sobre la del operador.
- ✅ **6e. «Incluye»** copiado a la reserva al guardar una actividad (sin migración).
- ✅ **7. Pruebas.** `pruebaV89` nueva (84 comprobaciones: 34 puras, 41 en Roma, 9 en Lanzarote), `pruebaV80_a` (54 + 52 + 27), `pruebaV80_b` (108), `pruebaV76_a` (113), `pruebaV76_b` (160), `pruebaV75` (194), `pruebaV75_lectura` (13) y `pruebaJutrip` (130) en 0; `npm run build` sin errores. No hace falta `pruebaV36`: ninguna consulta nueva a Supabase.

## Capturas: app al lado de Design

| Dibujo de Design | La app |
|---|---|
| EX14 · Pompeya, tren elegido<br><img src="V89_capturas/design_EX14.jpg" width="300"> | <br><img src="V89_capturas/app_EX14.jpg" width="300"> |
| EX14d · Con una excursión<br><img src="V89_capturas/design_EX14d.jpg" width="300"> | <br><img src="V89_capturas/app_EX14d.jpg" width="300"> |
| EX14i · La Graciosa, dos opciones<br><img src="V89_capturas/design_EX14i.jpg" width="300"> | <br><img src="V89_capturas/app_EX14i.jpg" width="300"> |
| EX11 · por libre en tren, a media tarde<br><img src="V89_capturas/design_EX11.jpg" width="300"> | <br><img src="V89_capturas/app_EX11.jpg" width="300"> |
| EX13 · Venecia, lugar aún no en la app<br><img src="V89_capturas/design_EX13.jpg" width="300"> | <br><img src="V89_capturas/app_EX13.jpg" width="300"> |
| EX10 · organizada<br><img src="V89_capturas/design_EX10.jpg" width="300"> | <br><img src="V89_capturas/app_EX10.jpg" width="300"> |
| R14 · RESERVAS, los dos con su QR<br><img src="V89_capturas/design_R14.jpg" width="300"> | <br><img src="V89_capturas/app_R14.jpg" width="300"> |
| R14b · RESERVAS, un billete que falta<br><img src="V89_capturas/design_R14b.jpg" width="300"> | <br><img src="V89_capturas/app_R14b.jpg" width="300"> |
| R15 · DÍAS<br><img src="V89_capturas/design_R15.jpg" width="300"> | <br><img src="V89_capturas/app_R15.jpg" width="300"> |

Diferencias que se ven y son a propósito: los textos y los datos son los nuestros (las cajas dicen «Roma Termini», no «8:15»: sin horas inventadas; Pompeya sin Autobús ni Coche); «Con una excursión» enseña los tours reales del lugar; en R14 el nombre cabe en una línea (en el dibujo se parte en dos) y la hora de la vuelta va en la línea de abajo; en R15 el día de excursión no lleva paradas.

## Cómo queda en Lanzarote (regla V53)
Todo es común. Comprobado en La Graciosa: iconos «Ferry · Con una excursión», «Con una excursión» marcada sin GPS, el GPS en Órzola pasa a ferry (y salen los pasos), en la isla ya no pide billete, el ferry de ida se da por hecho y la visita se apunta. Fuerteventura e Isla de Lobos tienen sus datos pero no los probé en el navegador.

## Qué no he podido comprobar
- Los horarios de trenes, autobuses y ferris (no pude abrir las webs oficiales).
- «Casi lista» (cuenta, para quién, quién pagó) al guardar el billete en un viaje de GRUPO: la hoja es la de siempre, pero no la probé con grupo.
- Los iconos de Pompeya con Autobús y Coche (no los puse: no sé si existen).
- Producción (jutrip.app) en modo iPhone: se mira después del push.
