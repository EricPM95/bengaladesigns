# DECISIONES V112e · grandes momentos en mármol y el aviso de comer

## Tabla: pantalla -> fondo (lo mira `pruebaV112e` por código, en Roma y Lanzarote)

| Pantalla | Fondo | Archivo |
|---|---|---|
| Medalla que sube (bronce, plata, oro) | **mármol** | `pantallas.tsx` · `PantallaSello` |
| Medalla diamante | **mármol** (antes azul con estrellas; las estrellas son ahora doradas) | `PantallaSello` |
| ¡Colección completa! | **mármol** | `PantallaColeccion` |
| Gema en grande (la que se abre al tocar la tarjeta pequeña) | **mármol** | `PantallaPedazos` |
| Chapas: logros de viajero, Patrimonio, capital y demás | **mármol** | `PantallaChapa` |
| «¡Tu colección crece!» (logros de viajero del fin de viaje) | **mármol** (tarjetas blancas) | `LogrosDeViajero.tsx` |
| [Volver a ver] de todo lo anterior | **mármol**, con la cruz azul noche | `Repeticion` (`claro`) |
| Resumen del día / del viaje, «Tu primer día», «Lo que has ganado en…», Mi colección, Todos mis logros | mármol (ya lo eran) | V111f, V112d |
| Emblema oculto (película y hoja) | azul noche (se queda) | `PantallaEmblema`, `PeliculaDeEmblema` |
| Una maravilla nueva / El final de las 7 | azul noche (se queda) | `PantallaUnaMaravillaNueva`, `PantallaFinal7` |
| Exclusivos (al ganarlos y [Volver a ver]) | azul/holográfico de su ficha (se queda) | `PantallaExclusivo` |
| Dorados (¡Has encontrado un Dorado!) | fondo dorado (se queda) | `PantallasDeDorados.tsx` |
| La vuelta al mundo | su pantalla propia (se queda) | `VueltaDelViaje.tsx` |
| Sello del pasaporte (país nuevo, destino nuevo, continente) | cuero (se queda) | `PantallaSellado` |

## Cómo está hecho
- UNA pieza: `PantallaOscura` tiene la propiedad `marmol`. Pone `bg-marmol`, la tinta `#2A2318` y un contexto (`TonoMarmol`) que hace que `Ojo` (dorado oscuro), `Sub` (gris tinta), `Estrellas` (doradas) y `Rayos` (dorado suave) cambien solos. Pastilla [Saltar] y barra de pasos con colores de mármol. [Seguir] sigue siendo el único dorado.
- Los textos de la medalla («TU MEDALLA DE ROMA · BRONCE») usan un color por grado (bronce, plata, oro, diamante) algo más oscuro para leerse sobre el mármol.

## Dudas para Eric (no inventadas, queda como estaba)
1. **País, destino y continente nuevos** (`PantallaSellado`): el prompt dice «las chapas de… país, destino y capital» pero también «el sello del pasaporte se queda en cuero». Estas tres pantallas SON el sello del pasaporte (cuero), así que las dejé en cuero. La **capital** sí va en mármol. Dime si quieres también estas tres en mármol.
2. **Destino nuevo** (`DestinoNuevo.tsx`, foto grande con degradado azul) y **la tarjeta de EXP / nivel** (`ExpHost`): siguen oscuras (no estaban en la lista). Dime si pasan.
3. **¡Colección completa! de los Dorados** (`PantallaColeccionDeDorados`): sigue con su fondo oscuro cálido (es de los Dorados). Dime si pasa a mármol.
4. Un viejo tono rosa del contador «3 DE 6» de la gema pasó a un granate suave sobre mármol.

## El aviso «Hora de comer» (punto 2)
- **Con la comida puesta** (nuestra ruta: «Comida · Sgarro Bistrot 14:45»): la tarjeta ya NO dice «Es hora de comer»; lleva el nombre del restaurante («Comida · 14:45» debajo) como cualquier parada, y no sale la cabecera «Hora de comer» sino la de parada. El «Pide…» va DENTRO de la tarjeta (`data-hoy-comida-pide`) si el sitio tiene platos conocidos.
- **Sin comida puesta** (día libre, «la hago yo» o la quitó): sale el aviso «Es hora de comer / cenar» con los restaurantes cerca y su «Pide…» (`comidaLibreDeAhora`, en `hoyComer.ts`): comida de 13:00 a 15:30 y cena de 20:00 a 22:00, con una parada por delante y fuera del día de vuelta. Es una comida «virtual», no se guarda en el día.
- Duda: antes, un día «la hago yo» sin comidas NO avisaba nunca; ahora avisa a esas horas (es lo que pide el prompt). Si prefieres otras franjas, se cambia en `comidaLibreDeAhora`.
- Los avisos de arriba (tiempo, cierres, retrasos, atardecer) no se han tocado.

## Pruebas viejas
Ver INFORME_V112e (resultados reales). Ninguna prueba vieja miraba el color del fondo de estas pantallas, salvo lo que se indique allí.
