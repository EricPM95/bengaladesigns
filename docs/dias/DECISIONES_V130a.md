# Decisiones V130a

## Idiomas: algo propio y pequeño, sin librería
- `shared/textos/index.js` (`t`, `numero`, `moneda`, `fecha`) + `shared/textos/idiomas/es.js` (un texto por línea).
- Por qué no `i18next` u otra: lo que hace falta son huecos, plurales y formatos, y eso ya lo da `Intl`. Una librería añade peso al arranque (tope 340 KB; hoy 332,5 KB) y otra forma de escribir las cosas.
- Vale igual en la web, en el servidor (los avisos del móvil) y en las apps de 2027: es JavaScript sin nada del navegador.
- Idioma: el del móvil si existe su archivo; si no, español. El servidor usa español.

## Cambios a propósito
- **Títulos de hojas: 28 px** para todas. Antes iban de 20 a 34. Las que eran más grandes (30, 32, 34) bajan un poco; la mayoría sube. «Ajustes» y las demás pantallas enteras no cambian.
- **Avisos de reservas**: «te ha añadido a su vuelo» pasa a «te ha añadido al vuelo de ida a Roma»; «ha quitado una reserva en la que vas: vuelo» pasa a «te ha quitado del vuelo…»; «el seguro» pasa a «el seguro de viaje».
- Excursiones en los avisos: nombre corto (sin el transporte ni el «+ …»). Si el nombre no empieza por «Excursión», va entre comillas: «la excursión «Dunas de Fuerteventura por libre»».
- `ha añadido tu vuelo` (cuando quien lo pone no va) se mantiene con esa forma.

## Sin tocar (apuntado)
- `reservas/VuelosDelGrupo.tsx` tiene su propio mensaje «ERIC te ha añadido a su vuelo VY400» escrito a mano: era del otro Code.
- Los otros textos de avisos (fechas, ruta, gastos…) siguen en `shared/avisos/textos.js`.

## Al añadir textos nuevos
En una zona ya pasada (hoy, el Perfil) todo texto va a `es.js`; `pruebaV130a` avisa si no. Una línea que no se traduce lleva `// sin-traducir`.

## El español, repartido por apartados
Con todos los textos en un archivo, se cargaban todos al abrir la app (lo cazó `pruebaCuentas3`, y con la app entera se pasaría del tope). Ahora cada apartado es un archivo en `shared/textos/idiomas/es/` y viaja con la pantalla que lo usa. `idiomas/es.js` los junta para el comparador y las pruebas. Tras añadir textos: `node scripts/idiomas/repartir.mjs` (pone solos los `import`; `pruebaV130a` avisa si falta).
