# Decisiones V130b

## Por qué ALI ocupó el sitio de la niña
Con el código general, si todos los «por completar» eran genéricos y sin nada, la app cogía el primero de la lista que no se llamara «Niño…», y «¿Quién eres?» ofrecía también a los niños. Ahora los niños (17 o menos, o llamados «Niño…»/«Niña…») y quien «va sin la app» no se ofrecen ni se ocupan, ni en la app ni (con la 0116) en la base de datos.

## Cambios a propósito
- **Un solo adulto libre: entra en él sin preguntar**, aunque ya tenga nombre o billetes (antes se preguntaba). Con dos o más, se pregunta siempre (antes, si todos eran genéricos sin nada, se cogía el primero).
- **Fuera «Va sin la app» del menú** de una persona «por completar»: el menú tiene las tres filas del prompt. Un adulto ya no se puede marcar así a mano; quien lo estaba, sigue igual.
- **Fuera «Renombrar»**: va dentro de «Nombre y apellidos». El lápiz de «Adulto 2» sigue y abre el mismo menú.
- **Los colores de las caras** salen de la persona: niño azul, niña rosa; quien administra, azul noche; cada otro adulto, uno fijo (dorado, verde o azul noche) sacado de su id. Los adultos ya no usan azul claro ni rosa.
- **Niño o niña:** la app no lo pregunta al crear el viaje (solo la edad). Solo es «niña» quien se llama o se llamó «Niña…»; se guarda (`genero`) al ponerle su nombre.
