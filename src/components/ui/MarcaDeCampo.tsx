/**
 * (V110b, Design «Varios alojamientos» A1) LAS DOS MARCAS DE UN CAMPO de las fichas de añadir a mano (vuelo, alojamiento, tren, coche, entrada, excursión, «otra»):
 * un * rojo en lo que hace falta para que se active [Guardar] y «· opcional» en lo demás. Una sola pieza: nunca otro asterisco ni otro «opcional» escritos a mano.
 */
export function Asterisco() {
  return (
    <span aria-hidden="true" data-obligatorio style={{ color: '#B42348', marginLeft: 4, font: "700 1em 'Geist'" }}>
      *
    </span>
  )
}

export function Opcional() {
  return (
    <span data-opcional style={{ font: "500 12px 'Geist'", color: 'rgba(28,34,48,.5)', marginLeft: 6, textTransform: 'none', letterSpacing: 0 }}>
      · opcional
    </span>
  )
}
