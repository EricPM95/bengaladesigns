# V130q · Decisiones
- `tipos` en cada restaurante, sacado de su propio texto. Los que no dicen ninguno de los cuatro se quedan sin filtro (salen en «Todos»).
- Los 6 nuevos van en `solo_lista`: salen en la lista y el mapa, pero el motor no los pone en ningún día.
- Las coordenadas confirmadas pueden hacer que el motor elija otro restaurante cercano en algún día.
- Notas de trabajo: pasan a `_nota`, `telefono` y `coord_fuente`. En los horarios que solo decían «sin confirmar», el horario queda vacío y la tarjeta dice «Revisa el horario».
- Cuando dos fuentes dan horas distintas, se deja la primera y la otra queda en `_nota`.
- Ojo: `scripts/destino/lanzaroteRestaurantes.mjs` es el que creó el archivo; si se vuelve a pasar, borra todo esto.
