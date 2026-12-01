# REPASO V92 (1-dic) — arreglos del informe V86h-V90: el punto en el mapa, «Cancelada por X», Pompeya en coche y su historia, sonidos del sorteo y de los exclusivos, y las 9 medallas de Design

**SUBIDA A `main`.** Tres pruebas viejas (`pruebaV11`, `pruebaV14`, `pruebaV15`) estaban en rojo desde antes de esta tanda (comprobado en una copia aparte del commit `5ccacd53`); por orden de Eric se pusieron al día SIN tocar la app (solo los tres archivos de prueba; ver «Pruebas» y DECISIONES §1) y ahora pasan en 0. **Sin migración.** Capturas en modo iPhone (390 × 844) en `docs/dias/V92_capturas/` (`app_*.jpg`; los dibujos de Design, `design_*.jpg`). Decisiones con mi propuesta en `DECISIONES_V92.md`. Una línea por punto: ✅ hecho · 🟡 a medias · ❌ no hecho.

- ✅ **0a. Las 9 medallas de «La vuelta al mundo» (tu cambio).** Copiadas de la página Dashboard de Design: etapas 1, 2, 3, 4, 5, 6, 7, 8 y 10 (la Luna es la 10; la V90 le puso la 9), con el metal lila pasada la primera vuelta. Salen igual que en Design (captura de las 9 abajo).
- ✅ **0b. Audios.** Borrados los 4 sueltos (`pedazo_dos_*` y `pedazo_tres_*`). No he generado ninguno (falta `AUDIOS_SECRETO`).
- ✅ **1. El punto en el mapa del pasaporte.** Florencia (visitada en excursión) sale en el mapa con su punto y la bandera de Italia, como cualquier destino. **Sin sello ni página** (todavía no es destino de la app): en el servidor, la página de Italia lleva sus sellos (Roma) y aparte sus `puntos` (Florencia). Sigue contando en el contador, en destinos y en el país.
- ✅ **2. Cancelar una excursión.** Puede cancelarla cualquiera que pueda editar el viaje (administrador o «Puede editar»). Quien solo mira no ve «¿Se ha cancelado la excursión?» y ve «Cancelada por Marta» (el nombre de quien la canceló, apuntado en el viaje). Sin nombre apuntado no se inventa ninguno.
- ✅ **3a. Pompeya en coche.** «¿Cómo vas a Pompeya?» ahora es Tren · Coche · Con una excursión (autobús no). Coche no pide billete: solo [Cómo llegar], que abre el mapa en coche hasta Scavi di Pompei.
- ✅ **3b. La historia de Pompeya.** En su ficha de «Sitios únicos»: «Su historia» (el texto) y [Escuchar] con la voz del móvil, como las demás historias.
- ✅ **4a. Sonido de la hoja de abajo.** La hoja que sube (Visto, cámara) suena una vez al subir. El aviso de abajo con [Deshacer] y el de arriba siguen sin sonido.
- ✅ **4b. Sorteo y exclusivos.** Dos tarjetas nuevas en el estudio (de 41 a 43), cada una con su animación de verdad al lado y su sonido provisional; suenan en la app al abrir la página del sorteo y al abrir la ficha de un exclusivo.
- ✅ **4c. El resto de movimientos pequeños:** sin sonido, como pedías.
- ✅ **5. Pruebas.** pruebaV92 (66), V11 (15), V14 (54), V15 (44) y Jutrip (130) en 0; build sin errores. V11, V14 y V15 se pusieron al día (ya fallaban en `5ccacd53`).

## Pruebas
**En 0 fallos:** `pruebaV92` nueva (66: la geometría del mapa con Florencia, el servidor, Fuerteventura en Lanzarote, el store de «cancelada por», los tres roles al cancelar, Pompeya con Coche y sin billete, la ficha con [Escuchar] leyendo con la voz, las tarjetas del estudio y su animación, el código enchufado y las 9 medallas), `pruebaV85` (102), `pruebaV89` (84), `pruebaV90` (87), `pruebaV86i` (69) y `pruebaJutrip` (130). Además, por lo que toca: `pruebaV38B` (65), `pruebaV83` (92), `pruebaV86b` (61), `pruebaV91` (104) y `pruebaV82` (56), todas en 0. `npm run build` sin errores.

**Puestas al día porque esta tanda cambia lo que miraban:** `pruebaV89` (Pompeya ahora tiene Coche: antes comprobaba que NO lo tenía; 3 líneas), `pruebaV90` (la Luna es la etapa 10) y `pruebaV38B` (43 tarjetas).

**Eran viejas y se pusieron al día (Eric, opción A):** `pruebaV11` («globo»: buscaba `lanzarote: { lat: 29` en `PasaporteScreen.tsx`), `pruebaV14` («portada») y `pruebaV15` («portada»: `ResumenViaje.tsx` sin `usePortadaDeViaje`). Ya fallaban en el commit anterior `5ccacd53` (copia aparte con `git worktree`: V11 con el mismo fallo «globo»; V15 con «portada»; V14 se paró antes de llegar a la comprobación; y en `5ccacd53` no existe `data-resumen-portada`). Esta tanda no toca `PasaporteScreen.tsx` ni `ResumenViaje.tsx`. Qué cambió en cada una: DECISIONES §1.
No he corrido `pruebaV36` ni `pruebaTanda10J`: no hay consultas nuevas a Supabase (los puntos salen de las rutas que el servidor ya carga) ni tabla nueva.

## Cómo queda en Lanzarote
El mismo código. **Mapa:** Fuerteventura (lugar de excursión) sale como punto y bandera de España en la página de España, sin sello (comprobado con el servidor). **Cancelar:** igual en La Graciosa (por tu cuenta, tarjeta compacta): con «Cancelada por X» para quien solo mira. **Pompeya en coche** es de Roma; en Lanzarote las formas de La Graciosa no cambian (Ferry y Con una excursión; lo comprueba la prueba). **Medallas, sonidos y la ficha de un sitio único:** no dependen del destino.

## Qué no he podido comprobar
- Con un móvil real: el sonido de la hoja, del sorteo y de los exclusivos (los he comprobado en el estudio y por código, no oídos), y [Escuchar] de Pompeya con la voz de tu iPhone (en el Chrome de pruebas, con la síntesis de voz vigilada, pidió leer el texto entero).
- Dos personas de verdad en un viaje compartido: «Cancelada por Marta» lo he probado cambiando el permiso a «solo mira» en el mismo navegador, no con dos cuentas.
- El diseño del punto de un destino sin sello: lo dibujé igual que el de un destino con sello (sin pin nuevo): si Design quiere otro, me lo dices.

## Capturas: app al lado de Design
| Dibujo de Design | La app |
|---|---|
| (no hay dibujo del punto sin sello; se ve como el de cualquier destino) | El mapa de Italia con Florencia<br><img src="V92_capturas/app_mapa_italia_con_florencia.jpg" width="240"> |
| EX7 · Pompeya cancelada<br><img src="V92_capturas/design_EX7.jpg" width="300"> | Cancelada vista por quien solo mira («Cancelada por Marta»)<br><img src="V92_capturas/app_cancelada_por_marta_lector.jpg" width="240"> |
| EX14c · Pompeya · Coche<br><img src="V92_capturas/design_EX14c.jpg" width="300"> | «¿Cómo vas a Pompeya?» con Coche<br><img src="V92_capturas/app_pompeya_como_vas_coche.jpg" width="240"> |
| (la ficha de un sitio único no tiene dibujo con historia) | La ficha de Pompeya: arriba<br><img src="V92_capturas/app_ficha_pompeya_arriba.jpg" width="240"> y «Su historia» con [Escuchar]<br><img src="V92_capturas/app_ficha_pompeya_escuchar.jpg" width="240"> |
| Las 9 medallas · Dashboard (De viajero)<br><img src="V92_capturas/design_9_medallas_dashboard.jpg" width="420"> | Las 9 medallas en «La vuelta al mundo» (conseguidas)<br><img src="V92_capturas/app_9_medallas_ampliadas.jpg" width="240"> y la pantalla<br><img src="V92_capturas/app_9_medallas_vuelta_al_mundo.jpg" width="240"> |
| (el estudio de sonidos no tiene dibujo) | «El sorteo»<br><img src="V92_capturas/app_estudio_sorteo.jpg" width="200"> «Exclusivo holográfico»<br><img src="V92_capturas/app_estudio_exclusivo_holo.jpg" width="200"> |
