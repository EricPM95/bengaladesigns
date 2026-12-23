# Decisiones V114b
- La rueda de hora y el calendario dentro de la hoja usan un hueco nuevo (`PanelEnLinea`) que se inserta tras el campo o tras su fila (flex en fila o rejilla); se mantienen los atributos `data-hoja-de-hora-*` de antes.
- `HojaDeHora` (la hoja de abajo) se queda solo para las tarjetas de HOY, que no están dentro de una hoja.
- `PickerSheet` ya no lo usa `DateField`; sigue existiendo para otras cosas y para la hoja de pruebas.
- Hueco al final: se quita en vez de medirlo (Eric: «nunca un hueco vacío»). Coste: la pestaña oscura puede rozar el borde de la última tarjeta.
- Billete: se quita `filter: drop-shadow` (probable causa del bloque de fondo en Safari) y se pierde el filo dorado siguiendo el mordisco; queda el del borde exterior. Causa no confirmada en un iPhone.
- Free Tour en la hoja «Tu entrada»: dos opciones, porque «solo por fuera» no aplica a un tour.
- Nota «Llega unos 30 minutos antes…» de entradas normales: se deja (da el motivo).
