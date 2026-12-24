/**
 * (V110b, Design «Varios alojamientos» A1) LA MARCA DE UN CAMPO OBLIGATORIO de las fichas de añadir a mano (vuelo, alojamiento, tren, coche, entrada, excursión, «otra»):
 * un * rojo en lo que hace falta para que se active [Guardar]. (V119b §5) Lo que no lleva * es opcional: nunca se escribe «opcional». Una sola pieza: nunca otro asterisco a mano.
 */
export function Asterisco() {
  return (
    <span aria-hidden="true" data-obligatorio style={{ color: '#B42348', marginLeft: 4, font: "700 1em 'Geist'" }}>
      *
    </span>
  )
}
